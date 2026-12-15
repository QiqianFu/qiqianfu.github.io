// 霍比屯的成片页面（hobbiton.html）：打开就按 shots/timeline.js 的时间线播放三个硬切的镜头（END 秒循环），有运镜、有配乐（♪ Sound）。
// 自由浏览保留为调试入口：hobbiton.html?free（就是原来的 shire-page.js，?view= 等参数照旧）。
//
// 地址参数（除 stage.js 的 ?t= ?px= ?eye= ?look= ?fov= 之外）：
//   ?t=秒       定格在成片的第几秒（cv.py shoot 用）
//   ?shot=lane|pan|gate   从那个镜头的开头播
//   ?light=noon           换回自由浏览的正午顺光（缺省 golden：照电影的下午侧逆光，见 light()）
//   ?grass=0 ?trees=0 ?holes=0 ?props=0   关掉某一部分（调试用）
// 控制台：demo.at(t)（t 秒是哪个镜头、场景时钟多少）、demo.pose(t)（机位）、demo.SHOTS、demo.BEATS，其余见 stage.js。
import { develop } from './negative.js';
import * as THREE from 'three';
import { createStage } from '../street/stage.js';
import { buildShire, SUN } from './world.js';
import { buildTurf } from './turf.js';
import { GRASS_U } from './flora.js';
import { SHOTS, BEATS, END, shotAt } from './shots/timeline.js';
import { makeLane } from './shots/lane.js';
import { makePan } from './shots/pan.js';
import { makeGate } from './shots/gate.js';

const params = new URLSearchParams(location.search);

async function film() {
  const canvas = document.getElementById('view'), status = document.getElementById('status');
  const t0 = performance.now();
  // 载入界面（hobbiton.html 的 #status）：阶段之间换一行字，转动的指示是纯 CSS，主线程忙时也在动
  const msg = status.querySelector('.ld-msg');
  const say = async (text) => { msg.textContent = text; await Promise.race([new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))), new Promise((r) => setTimeout(r, 100))]); };   // 后台标签页里 rAF 不触发，不能只等它
  await say('Preparing the renderer…');
  const stage = createStage(canvas, { exposure: 0.98, sun: SUN });
  const { camera } = stage;
  const off = (k) => params.get(k) === '0';
  // 镜头附近的细密草（turf.js）每个镜头各一份：开场时一次生成完，硬切时不用临时现做（否则每次硬切卡 0.2–0.4 秒）。
  // world 自己那一份关掉（turf=0），由这里按镜头切换。
  await say('Terrain, village and trees…');
  const world = await buildShire(stage, (k) => k === 'turf' || off(k));
  const cams = [makeLane(world), makePan(world), makeGate(world)];
  const sunDir = light(stage, world, params.get('light') || 'golden');
  await say('Grass…');
  const turfs = off('grass') || off('turf') ? [] : SHOTS.map(() => { const tf = buildTurf(world.land, { radius: 34, band: 9 }); stage.scene.add(tf.group); return tf; });

  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  let cur = { eye: [0, 0, 0], look: [0, 0, -1], fov: 30, near: 0.3 };
  const poseAt = (t) => { const a = shotAt(t); return { ...a, pose: cams[a.index].pose(a.u) }; };
  const update = (t) => {
    const a = poseAt(t); cur = a.pose; eye.set(...cur.eye); look.set(...cur.look);
    camera.position.copy(eye); camera.lookAt(look); camera.fov = cur.fov; camera.aspect = stage.renderer.domElement.width / stage.renderer.domElement.height; camera.updateProjectionMatrix();
    world.update(a.scene, eye, camera);
    turfs.forEach((tf, i) => { tf.group.visible = i === a.index; });
    // 不依赖上一帧的位置或本帧 CPU 剩余时间。三条路径上的草已在播放前生成。
    turfs[a.index]?.update(eye, camera, { sync: true });
  };
  const frameCamera = (t, c) => {
    c.position.copy(eye); c.up.set(0, 1, 0); c.lookAt(look); c.fov = cur.fov; c.near = cur.near || 0.3; c.far = 5000;
    const dir = params.get('light') === 'noon' ? SUN : cur.sun || sunDir;
    GRASS_U.uSunDir.value.set(...dir).normalize();
    world.sky.material.uniforms.uSun.value.copy(GRASS_U.uSunDir.value);
    world.aimSun(cur.shadow ? new THREE.Vector3(...cur.shadow) : look, cur.radius || 36, dir);
  };
  // 每个镜头的细草按镜头的起点、中点、终点各补一遍（机位在一个镜头里只走几米，之后基本不用再生成）
  if (turfs.length) for (const s of SHOTS) {
    for (const f of [0, .5, .999]) update(s.from + (s.to - s.from) * f);
  }
  await say('Compiling shaders…');
  stage.renderer.compile(stage.scene, camera);
  develop(stage, () => cur);
  stage.run({ duration: END, update, frameCamera });
  const shot = params.get('shot'), start = SHOTS.find((s) => s.name === shot);
  if (start && !params.has('t')) { window.demo.time(start.from); window.demo.play(); }
  Object.assign(window.demo, {
    world, parts: world.parts, turfs, SHOTS, BEATS, END,
    at: (t) => shotAt(t), pose: (t) => poseAt(t).pose,
    /** 第 t 秒马车（车斗、马头）在画面里的位置（NDC，−1..1；|x|、|y| > 1 就出画了）。 */
    cartNDC: (t) => { window.demo.time(t); const g = world.parts.village.cart.group, v = new THREE.Vector3(), out = {};
      for (const [k, z, y] of [['cart', -0.5, 1.2], ['horse', 3.7, 1.7]]) { v.set(0, y, z); g.localToWorld(v); v.project(camera); out[k] = [+v.x.toFixed(2), +v.y.toFixed(2)]; } return out; },
    loadMs: Math.round(performance.now() - t0),
  });
  status.classList.add('hide');
  import('./music/index.js').then(({ attachMusic }) => attachMusic(document.getElementById('sound')))
    .catch((err) => console.warn('Shire music unavailable', err));
  console.debug('[shire] film loaded in', window.demo.loadMs, 'ms');
}

/**
 * 光。noon：和自由浏览一样（正午偏西南的顺光，袋底洞门脸受光）。
 * golden（缺省）：照电影那一段——下午的侧逆光，太阳在小丘左后方，村口则顺着小路打逆光：
 *   袋底洞的门脸和南坡在阴影里，草尖、树冠的边、小路被照亮，大橡树的影子落在坡上；谷底带薄雾，天光偏蓝、阳光偏暖。
 */
function light(stage, world, kind) {
  if (kind === 'noon') return SUN;
  const be = world.land.holes[0], d = new THREE.Vector3(be.rx * -0.68 + be.fx * -0.46, 0.63, be.rz * -0.68 + be.fz * -0.46).normalize();
  stage.sun.color.setRGB(1.0, 0.93, 0.73); stage.sun.intensity = 5.35;
  stage.hemi.color.setRGB(0.81, 0.89, 1.0); stage.hemi.groundColor.setRGB(0.53, 0.52, 0.32); stage.hemi.intensity = 1.32;
  world.sky.material.uniforms.uSun.value.copy(d);
  stage.scene.fog.density = 0.00105; stage.scene.fog.color.setRGB(0.78, 0.79, 0.66);
  GRASS_U.uSunDir.value.copy(d); GRASS_U.uGlow.value = 1.8;
  return d.toArray();
}

if (params.has('free')) {
  document.getElementById('view').style.cursor = 'grab';
  import('./shire-page.js');
} else {
  film().catch((e) => { console.error(e); window.__error = String(e && e.stack || e); { const st = document.getElementById('status'); st.classList.add('err'); (st.querySelector('.ld-msg') || st).textContent = 'Error: ' + e.message; } });
}
