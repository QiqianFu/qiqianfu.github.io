// 搭建白城场景（white-city.html）、镜头时间线、每一帧的渲染顺序。片头和选场景在启动页 index.html（src/launch.js），这里没有。
//
// 整条片子是两个镜头硬切：0 – 25 秒远景（这个文件里的 shot()），25 – 32.7 秒街道穿行（src/street/street-shot.js），
// 时间表在 src/timeline.js 的 SEQ。两个镜头各有自己的画布和渲染器（#view 与 #view2，光照管线不同），
// 载入时都建好并预热，播放时每帧只画其中一个、只显示其中一个；配乐（audio.js）跟着全片时钟走，跨过切点不断。
//
// 远景的一帧：摆好骑手和镜头 → 画骑手的阴影图 → 把场景画进 HDR 多重采样目标 → 半分辨率的云 → 合成到屏幕。
// 地址参数：?t=18 停在第 18 秒（方便截图对比；25 以后是街道镜头）；?dev 显示帧率；?px=2048 固定画布像素宽度；
//           ?eye=x,y,z&look=x,y,z&fov=30 用自定义机位看远景；?ride=600 把骑手摆在路线里程 600 米处。
import * as THREE from 'three';
import { makeNoise2D, makeNoise3D, smoothstep } from './noise.js';
import { makeShared } from './glsl.js';
import { CITY, RIDE_DIR, SHOT1, ridePoint } from './world.js';
import { buildTerrain } from './terrain.js';
import { buildCity, ShadowMap, CITY_LAYER } from './city.js';
import { buildGround } from './ground.js';
import { Rider, RIDER_LAYER } from './rider.js';
import { T, SEQ } from './timeline.js';
import { ride, STRIDE } from './motion.js';
import { makeSky, Post } from './atmosphere.js';
import { resolutionCap, onSettingsChange } from './settings.js';
import { createStreetShot } from './street/street-shot.js';

const params = new URLSearchParams(location.search);
const ASPECT = 2.39, PIXELS = 2.3e6;
// 时间线在 src/timeline.js，骑手的里程与速度在 src/motion.js。
const TOTAL = SEQ.END;                // 整条片子的长度
const STREET_FADE = 0.7;              // 街道镜头最后这么多秒淡出到黑（那时马已穿过城门、镜头已静止）
const $ = (id) => document.getElementById(id);

async function main() {
  const canvas = $('view'), canvas2 = $('view2');
  // 载入界面（white-city.html 的 #status）：纯 CSS 动画，这里只在各阶段之间换一行字（构建时主线程被占满，换完让出一帧才画得出来）
  const msgEl = document.querySelector('#status .ld-msg');
  const LABELS = [[/噪声/, 'Noise textures…'], [/地形/, 'Terrain…'], [/山体/, 'Mountain shading…'], [/林地/, 'Forests, plains and snow…'], [/种树/, 'Trees…'],
    [/白城/, 'The white city…'], [/铺草/, 'Grass…'], [/预热/, 'Warming up shaders…'], [/街道/, 'The street…']];
  const step = async (text) => {
    const hit = LABELS.find(([re]) => re.test(text)); if (msgEl && hit) msgEl.textContent = hit[1];
    console.debug('[load]', text);
    await Promise.race([new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))), new Promise((r) => setTimeout(r, 100))]);   // 后台标签页里 rAF 不触发，不能只等它
  };
  let audio = null;
  const t0 = performance.now();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 1);
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    const log = (gl.getShaderInfoLog(vs) || '') + (gl.getShaderInfoLog(fs) || '') + (gl.getProgramInfoLog(program) || '');
    console.error('SHADER ERROR\n' + log); window.__shaderError = log;
  };

  const shared = makeShared();
  await step('生成噪声贴图');
  shared.uNoise3.value = makeNoise3D(64);
  shared.uNoise2.value = makeNoise2D(512);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, ASPECT, 0.3, 90000);
  scene.add(makeSky(shared));

  const terrain = await buildTerrain(shared, step);
  scene.add(terrain.group);

  await step('建造白城');
  const city = buildCity(shared);
  scene.add(city.mesh);
  const cityShadow = new ShadowMap(4096, CITY_LAYER), nearShadow = new ShadowMap(1024, RIDER_LAYER);
  shared.uCityShadow.value = cityShadow.rt.depthTexture; shared.uNearShadow.value = nearShadow.rt.depthTexture;
  cityShadow.render(renderer, scene, { x: CITY.x, y: CITY.y + CITY.spire * 0.5, z: CITY.z }, Math.max(CITY.radius * 1.5, CITY.spire * 0.75));
  shared.uCityShadowMat.value.copy(cityShadow.matrix);

  await step('铺草');
  const ground = buildGround(shared, terrain.groundY);
  scene.add(ground.group);
  // Bounce off the lit grass keeps the tiny silhouette readable in backlight.
  const bounce = new THREE.Vector3();
  const rider = new Rider({ ...shared, uGroundAmb: { value: bounce } });
  scene.add(rider.root);

  const post = new Post(renderer, shared);
  const resize = () => {
    let w = Math.max(window.innerWidth, 320), h = w / ASPECT;
    if (h > Math.max(window.innerHeight, 134)) { h = Math.max(window.innerHeight, 134); w = h * ASPECT; }
    const pr = Math.min(window.devicePixelRatio || 1, Math.sqrt(PIXELS / (w * h)), resolutionCap(w, h));   // 清晰度档位见 settings.js
    if (params.has('px')) {
      // 固定画布的像素尺寸（存剧照时用，与窗口大小无关）；显示上仍缩放到窗口里
      const pw = +params.get('px') || 2048, ph = Math.round(pw / ASPECT);
      renderer.setPixelRatio(1); renderer.setSize(pw, ph, false);
      canvas.style.width = Math.round(w) + 'px'; canvas.style.height = Math.round(h) + 'px';
    } else { renderer.setPixelRatio(pr); renderer.setSize(Math.round(w), Math.round(h), true); }
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    post.setSize(s.x, s.y);
  };
  window.addEventListener('resize', resize); onSettingsChange(resize); resize();

  // 第二个镜头（街道）：自己的画布和渲染器，由这里的时钟驱动。载入时就建好并预热，切过去的第一帧才不卡。
  await step('搭街道');
  const street = createStreetShot(canvas2, { embedded: true });
  if (Math.abs(street.duration - SEQ.STREET) > 1e-6) console.warn(`timeline.js 的 SEQ.STREET (${SEQ.STREET}) 与街道镜头的长度 (${street.duration}) 不一致`);
  await step('预热街道');
  const warmMs = street.warm();
  let showing = 1;
  /** 显示哪个镜头的画布（1 远景，2 街道）。画完再换，同一帧里完成。 */
  const show = (k) => {
    if (showing === k) return;
    showing = k;
    canvas.style.display = k === 1 ? 'block' : 'none'; canvas2.style.display = k === 2 ? 'block' : 'none';
  };

  // ---------------------------------------------------------------- the shot
  const groundY = terrain.groundY;
  const yaw = Math.atan2(-RIDE_DIR.z, RIDE_DIR.x);
  const eye = new THREE.Vector3(), dirR = new THREE.Vector3(), dirC = new THREE.Vector3(), aim = new THREE.Vector3();
  let rideS = params.has('ride') ? +params.get('ride') : null;
  let override = params.has('eye') ? { eye: params.get('eye').split(',').map(Number), look: (params.get('look') || '0,150,0').split(',').map(Number), fov: +(params.get('fov') || 30) } : null;
  const state = { t: 0, playing: false, speed: 0, phase: 0, camDist: 100 };

  // 第二个镜头用的两种缓动（输入 t 落在 [a, b] 之外时取 0 或 1，t ≥ b 时严格等于 1）。
  // ease5：五次多项式，起止处速度、加速度都为零。
  // easeRise：速度剖面 ∝ x²(1−x)³，起步比收尾快（速度峰值在 40% 处），收尾长而柔；起止处速度、加速度也为零。
  const unit = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease5 = (a, b, t) => { const x = unit(a, b, t); return x * x * x * (x * (x * 6 - 15) + 10); };
  const easeRise = (a, b, t) => { const x = unit(a, b, t); return x * x * x * (20 + x * (-45 + x * (36 - 10 * x))); };
  // 俯看外墙，白塔落在画面的右三分之一处。向左看给山脚和平原留空间。
  const END = { back: 24, lat: 7.25, h: 7.16, fov: 18.35, aimLat: -230, aimY: 146 };
  const FOV_END = END.fov;
  // 视角按 ln tan(视角/2) 插值：放大倍数匀速变化（按度数线性插值会在视角变窄后显得越推越猛）
  const LT0 = Math.log(Math.tan(19 * Math.PI / 180)), LT1 = Math.log(Math.tan(FOV_END / 2 * Math.PI / 180));
  const zoomFov = (z) => z >= 1 ? FOV_END : z <= 0 ? 38 : 2 * Math.atan(Math.exp(LT0 + (LT1 - LT0) * z)) * 180 / Math.PI;

  /** 第 t 秒的画面：骑手在哪、镜头在哪、看向哪、视角多宽。全部是 t 的函数，没有状态。返回淡入淡出的系数。 */
  function shot(t) {
    // 骑手：贴着地面，身体随坡度俯仰；速度降下来时四条腿收成站姿
    const r = ride(t), sR = rideS !== null ? rideS : r.s, rp = ridePoint(sR), a = ridePoint(sR + 1.6), b = ridePoint(sR - 1.6);
    const ya = groundY(a.x, a.z), yb = groundY(b.x, b.z), ry = (ya + yb) / 2, phase = rideS !== null ? (sR / STRIDE) % 1 : r.phase;
    rider.pose(rp.x, ry, rp.z, yaw, Math.atan2(ya - yb, 3.2), phase, r.gallop, t, r);

    if (t < T.CUT) {
      // 第一个镜头：站在路线东侧朝西看，镜头跟着骑手横摇。瞄在骑手前方十几米、略微抬高：
      // 骑手落在画面下三分之一、前方留出空间，背后是山
      const cp = ridePoint(SHOT1.s, SHOT1.lat), ap = ridePoint(sR + 12);
      eye.set(cp.x, groundY(cp.x, cp.z) + SHOT1.eyeHeight, cp.z);
      const dx = ap.x - eye.x, dz = ap.z - eye.z, dist = Math.hypot(dx, dz);
      aim.set(dx, groundY(ap.x, ap.z) + 1.4 + dist * (0.149 - 0.028 * ease5(5, 8.8, t)) - eye.y, dz).normalize();
      camera.fov = SHOT1.fov;
    } else {
      // 第二个镜头，一气呵成的三拍：
      // 1. 上坡（RISE 起，马还在全速跑）：镜头贴在骑手右后方边跟边抬高、后退，白城随镜头升高从坡顶后面露出来；
      //    抬高用 easeRise，速度峰值约在 SLOW 前 1 秒，大头在 SLOW 之前完成。
      // 2. 勒马（SLOW 前 1.8 秒起）：抬高减速收尾，同时视角收窄、视线从骑手转向白城（ease5，起步时速度为零，没有折角）。
      // 3. 马停（HALT = FULL）：所有曲线同时软着陆（速度、加速度为零），之后机位、朝向、视角严格不变。
      //    镜头沿路线的位置 = 骑手里程 − back；骑手的减速是 v = SPEED·(1 − smoothstep)，在 HALT 处速度、加速度为零，
      //    所以镜头跟着骑手停也不会"一脚刹死"。
      const p = easeRise(T.RISE, T.FULL, t);                                  // 抬高、后退、侧移
      const zoom = ease5(T.SLOW - 1.8, T.FULL, t), turn = zoom;               // 收窄视角与视线转向白城同步
      const shake = 1 - ease5(T.SLOW - 0.5, T.HALT - 0.5, t);                 // 手持晃动在马停前半秒归零
      const back = 10 + (END.back - 10) * p, lat = 2.8 + (END.lat - 2.8) * p;  // 跟拍时逐渐后退并侧移
      const cp = ridePoint(sR - back, lat);
      // 坡顶挡住视线时先升高，骑手翻上坡后收回额外的高度。
      const lift = 4.68 * ease5(T.RISE, 14.53, t) * (1 - ease5(14.53, 17.32, t));
      const rise = 1.04 + (END.h - 1.04) * p + lift + 1.06 * Math.sin(Math.PI * zoom);
      eye.set(cp.x, groundY(cp.x, cp.z) + rise + 0.05 * Math.sin(t * 9.4) * shake, cp.z);
      const ap = ridePoint(sR + 5);
      dirR.set(ap.x - eye.x, groundY(ap.x, ap.z) + 2.35 + 0.15 * lift - eye.y, ap.z - eye.z).normalize();
      dirC.set(CITY.x - RIDE_DIR.z * END.aimLat - eye.x, END.aimY - eye.y, CITY.z + RIDE_DIR.x * END.aimLat - eye.z).normalize();
      aim.copy(dirR).lerp(dirC, turn).normalize();
      aim.x += 0.004 * Math.sin(t * 6.1) * shake; aim.y += 0.003 * Math.sin(t * 7.7 + 1) * shake;
      camera.fov = zoomFov(zoom);                                             // 38° → 18.35°（zoom = 1 时严格等于 FOV_END）
    }
    if (override) { eye.set(...override.eye); aim.set(...override.look).sub(eye).normalize(); camera.fov = override.fov; }
    terrain.exactDepth(!!override);   // 自定义机位可能落在粗网格上：那时地形换回逐片元写深度
    camera.position.copy(eye); camera.up.set(0, 1, 0);
    camera.lookAt(eye.x + aim.x, eye.y + aim.y, eye.z + aim.z);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);

    nearShadow.render(renderer, scene, { x: rp.x, y: ry + 1.2, z: rp.z }, 7);
    shared.uNearShadowMat.value.copy(nearShadow.matrix);
    shared.uTime.value = t;
    // 两个镜头分开"配光"：第一个镜头朝西、逆光，山的受光面全在背后，天光补得足一些，林带和岩面才看得见；
    // 第二个镜头要的是白城亮、其余暗，天光保持原样。
    const fill = t < T.CUT ? 2.6 : 1;
    shared.uSkyAmb.value.copy(SKY_AMB).multiplyScalar(fill); shared.uGroundAmb.value.copy(GROUND_AMB).multiplyScalar(t < T.CUT ? 1.8 : 1);
    bounce.copy(GROUND_AMB).multiplyScalar(t < T.CUT ? 21.0 : 1.8);
    shared.uWeather.value.x = WEATHER_X + t * 0.00022;
    state.t = t; state.speed = r.v; state.rate = r.rate; state.phase = phase; state.camDist = Math.hypot(eye.x - rp.x, eye.y - ry - 1.3, eye.z - rp.z);
    return smoothstep(0, 0.8, t);   // 开头淡入；结尾不淡出——硬切到街道镜头
  }
  const WEATHER_X = shared.uWeather.value.x, SKY_AMB = shared.uSkyAmb.value.clone(), GROUND_AMB = shared.uGroundAmb.value.clone();

  /**
   * 画全片时钟第 t 秒的那一帧，并把对应的画布显示出来。live = 正在播放（才做淡入淡出；暂停、存图时不淡）。
   * t < CUT2：远景；t ≥ CUT2：街道镜头的第 (t − CUT2) 秒，最后 STREET_FADE 秒用画布的不透明度淡到黑（页面底色是黑）。
   */
  function frameAt(t, live, frameNo) {
    if (t < SEQ.CUT2) {
      const fade = shot(t);
      post.render(scene, camera, live ? fade : 1, frameNo);
      show(1);
    } else {
      const ts = Math.min(t - SEQ.CUT2, street.duration);
      street.draw(ts);
      canvas2.style.opacity = live ? String(1 - smoothstep(street.duration - STREET_FADE, street.duration, ts)) : '1';
      show(2);
      state.t = t; state.speed = 0; state.rate = 0;   // 给声音：街道段没有远景的马蹄和风
    }
  }

  // ---------------------------------------------------------------- the clock and the controls
  const scrub = $('scrub'), hud = $('hud');
  // 打开就播（?t= 或自定义机位时定格）；声音要用户点右上角 ♪ Sound（浏览器要求手势）
  let time = params.has('t') ? +params.get('t') : 0, playing = !params.has('t') && !override, last = performance.now(), frame = 0, fpsT = last, fpsN = 0;
  const setTime = (t) => { time = ((t % TOTAL) + TOTAL) % TOTAL; };
  scrub.max = TOTAL; scrub.addEventListener('input', () => { playing = false; setTime(+scrub.value); });
  // 底栏：◀ 后退 3 秒、⏸ / ▶ 暂停与播放、▶ 前进 3 秒（跳转不改变播放 / 暂停状态；夹在开头和结尾之间，不绕回）
  const JUMP = 3;
  const jump = (d) => { time = Math.min(TOTAL - 0.01, Math.max(0, time + d)); };
  const playBtn = $('cPlay');
  const ICON_PAUSE = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="0.8"/><rect x="13.8" y="5" width="4.2" height="14" rx="0.8"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M7.5 5.2v13.6L18.4 12z"/></svg>';
  let shown = null;
  const paintPlay = () => {
    if (shown === playing) return;
    shown = playing;
    playBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    playBtn.setAttribute('aria-label', playing ? '暂停' : '播放');
  };
  $('cBack').addEventListener('click', (e) => { e.stopPropagation(); jump(-JUMP); });
  $('cFwd').addEventListener('click', (e) => { e.stopPropagation(); jump(JUMP); });
  playBtn.addEventListener('click', (e) => { e.stopPropagation(); playing = !playing; paintPlay(); });
  for (const b of document.querySelectorAll('#bar button')) b.addEventListener('keydown', (e) => { if (e.code === 'Space') e.preventDefault(); });

  // 声音：整段配乐与马蹄声由 src/audio.js 现场合成，跟着全片时钟走（配乐跨过 CUT2 不断，远景的风和马蹄到 CUT2 为止）。浏览器要求先有一次点击或按键才允许出声——
  // 和 Rivendell、霍比屯一致：右上角 ♪ Sound 就是这次点击，同一个事件里建 AudioContext；再点一下静音（M 键同）。音量固定 50%。
  let soundOn = false;
  const soundBtn = $('sound');
  try {
    const m = await import('./audio.js');
    // 街道音效的事件表（马的每次落蹄、跑动的人的每一步）：从街道画面一次算好；马或人被地址参数关掉时对应的那类就是空的
    let streetPlan = null;
    try { streetPlan = (await import('./street/sound-plan.js')).streetSoundPlan({ set: street.set, horse: street.horse, crowd: street.crowd }); }
    catch (e) { console.warn('street sound plan unavailable', e); }
    audio = m.createShotAudio({ legPhase: rider.phase, timeline: T, sequence: SEQ, plan: () => rider.getPlan(), streetPlan, volume: 0.5 });
    audio.setMuted(true);
  } catch (e) { console.warn('audio unavailable', e); }
  const paintSound = () => { soundBtn.textContent = soundOn ? '♪ On' : '♪ Sound'; soundBtn.setAttribute('aria-pressed', String(soundOn)); };
  const toggleSound = () => {
    if (!audio) return;
    soundOn = !soundOn;
    if (soundOn) { audio.setMuted(false); if (!audio.started) audio.start().catch((e) => console.warn('audio', e)); } else audio.setMuted(true);
    paintSound();
  };
  if (audio) { soundBtn.hidden = false; soundBtn.addEventListener('click', toggleSound); }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { playing = !playing; e.preventDefault(); }
    // ← → 与底栏按钮一样跳 3 秒；按住 Shift 是逐帧（0.1 秒，并暂停），存图对比时用
    if (e.code === 'ArrowRight') { if (e.shiftKey) { playing = false; setTime(time + 0.1); } else jump(JUMP); }
    if (e.code === 'ArrowLeft') { if (e.shiftKey) { playing = false; setTime(time - 0.1); } else jump(-JUMP); }
    if (e.code === 'KeyM') toggleSound();
  });
  let hideT = 0;
  window.addEventListener('mousemove', () => { document.body.classList.add('ui'); clearTimeout(hideT); hideT = setTimeout(() => document.body.classList.remove('ui'), 2200); });
  window.demo = {
    setTime: (t) => { playing = false; setTime(t); }, play: () => { playing = true; },
    view: (e, l, f) => { override = e ? { eye: e, look: l, fov: f } : null; }, ride: (s) => { rideS = s; },
    renderer, scene, camera, shared, post, terrain, city, ground, rider, T, SEQ, street,
    get audio() { return audio; }, get state() { return state; },
  };
  /** 把全片第 t 秒的画面存成 docs/stills/<name>.png（由 tools/serve.py 接收）。t ≥ 25 是街道镜头。 */
  window.demo.still = async (name, t) => {
    playing = false; setTime(t);
    frameAt(time, false, 0);
    const blob = await new Promise((r) => (showing === 2 ? canvas2 : canvas).toBlob(r, 'image/png'));
    const res = await fetch('/__shot/' + name + '.png', { method: 'POST', body: blob });
    return res.status;
  };

  /**
   * 量全片第 t 秒这一帧画一次要多少毫秒：连画 n 帧，最后读一个像素逼显卡把活干完再停表。
   * 面板隐藏时也能用；同时有别的页面在渲染时数字会虚高，只能做相对比较。
   */
  window.demo.bench = (t, n = 40, cached = false) => {
    playing = false; setTime(t);
    const keep = post.cloudCache; post.cloudCache = cached;   // 默认关掉云的缓存来量（同一秒连画会一直命中缓存，量不出运动镜头的真实开销）
    const gl = (time < SEQ.CUT2 ? renderer : street.stage.renderer).getContext(), px = new Uint8Array(4);
    const run = (k) => { for (let i = 0; i < k; i++) frameAt(time, false, i); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    run(3);
    const t0 = performance.now(); run(n);
    const ms = +((performance.now() - t0) / n).toFixed(2);
    post.cloudCache = keep;
    return ms;
  };

  document.getElementById('status').classList.add('hide');   // 就绪：载入界面淡出
  console.log(`ready in ${((performance.now() - t0) / 1000).toFixed(1)} s: ${city.houses} houses, ${city.triangles} city triangles, ${ground.blades} blades of grass; street warm-up ${warmMs.toFixed(0)} ms`);

  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (playing) setTime(time + dt);
    frameAt(time, playing, frame++);
    state.playing = playing;
    if (audio) audio.update(state);
    scrub.value = time;
    paintPlay();
    fpsN++;
    if (now - fpsT > 500) {
      if (params.has('dev')) hud.textContent = `${(fpsN * 1000 / (now - fpsT)).toFixed(0)} fps · t ${time.toFixed(1)} s`;
      fpsT = now; fpsN = 0;
    }
    window.__frames = frame;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

main().catch((err) => {
  console.error(err);
  const st = document.getElementById('status');
  if (st) { st.classList.add('err'); const m = st.querySelector('.ld-msg'); if (m) m.textContent = 'Failed to load: ' + (err && err.message ? err.message : err); }
});
