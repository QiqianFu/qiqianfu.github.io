// 街道布景的公共舞台：渲染器、光、素模材质、尺寸约定、存图与换机位的工具。
// street.html（道路与运镜）、people.html（人）、arches.html（拱门）三个页面都用它，
// 这样各自做的东西以后放到一起，尺寸对得上、明暗是一致的。
//
// 现阶段是"素模"：不上色、不贴图，只有下面 CLAY 里的几档灰；特征全靠形状。
// 光照用 three.js 自带的平行光 + 天光 + 阴影图（远景那套自写的光照以后再决定要不要搬过来）。
// 坐标：米，y 向上。人和马的自身坐标与 rider.js 相同：+x 朝前，+z 是右手侧，原点在脚下的地面。
import * as THREE from 'three';
import { resolutionCap, onSettingsChange } from '../settings.js';

export const ASPECT = 2.39;

/**
 * 尺寸约定（米）。道路、拱门、人三方都按这张表来，改它要三方一起改。
 *
 * 拱门构件一律做成"墙板"（panel）：一块 w × h 的矩形墙面，洞口开在它上面。构件自身坐标：
 *   原点在墙板底边的中点、墙的外表面上；+x 沿墙向右（站在街上面对墙时的右手边），+y 向上，+z 从墙面指向街道。
 *   墙板占 x ∈ [-w/2, w/2]、y ∈ [0, h]，外表面在 z = 0；洞口的进深、背后的暗处在 z < 0（不超过 -depth）；
 *   凸出墙面的东西（线脚、柱子、栏杆、挑台）在 z > 0（不超过 out）。
 * 建筑的墙在对应位置留一个同样大小的矩形洞，构件原样塞进去，这就是以后"拱门合到建筑上"的全部工作。
 */
export const DIM = {
  human: 1.75,                 // 成年人的身高（士兵戴盔约 1.95）
  riderTop: 2.65,              // 骑在马上的人的头顶离地
  storey: 3.6,                 // 层高
  wall: 0.9,                   // 普通房屋外墙的厚度
  street: 6.5,                 // 街道的净宽（转弯处会放宽）
  // 各种墙板的尺寸：[w, h] 是常用值，括号里是允许的范围；带 bay 的是每一开间的宽度，开间数由用的人定
  panel: {
    door: { w: 2.4, h: 3.6, open: { w: 1.4, h: 2.6 } },          // 圆拱门洞；w 1.8–3.0，h 3.0–4.2
    window: { w: 1.4, h: 2.2, open: { w: 0.6, h: 1.4 } },        // 窄而深的小拱窗；w 1.0–1.8，h 1.8–2.6
    loggia: { bay: 3.0, h: 3.6 },                                // 楼上的敞廊：圆拱 + 圆柱 + 菱格栏杆；1–4 间
    gallery: { bay: 1.1, h: 2.6 },                               // 一排小拱的廊：4–10 间
    arcade: { bay: 3.2, h: 4.2, deep: 2.6 },                     // 底层的拱廊（后面有走道）：2–5 间；披檐往街上挑出约 1 米（3.3 米以上）
    blind: { w: 5.0, h: 6.0 },                                   // 盲拱（墙面上浅浅凸出的拱形）：w 3–8，h 3–9
    band: { h: 0.45 },                                           // 腰线 / 檐口，长度任意
  },
  // 街道尽头马穿过去的城门：洞口宽 w，起拱点高 spring（拱顶 = spring + w / 2），所在的墙厚 deep、高 wallH，墙板宽 panelW
  gate: { w: 5.2, spring: 4.4, deep: 3.0, wallH: 12, panelW: 12.5 },
};

const clay = (v, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(v, v * 0.985, v * 0.95), roughness: 0.92, metalness: 0, ...o });
/** 素模材质（线性反照率）。不要另造颜色：三方只用这几档，放到一起才统一。 */
export const CLAY = {
  stone: clay(0.60),                                    // 墙、拱、柱
  stoneDark: clay(0.42),                                // 敞廊、拱廊里面的墙与顶（背光处）
  paving: clay(0.33),                                   // 路面、台阶
  dark: clay(0.03, { roughness: 1 }),                   // 门洞、窗洞深处
  shade: clay(0.12, { roughness: 1 }),                  // 敞廊、拱廊里间的背墙与顶棚：暗而不黑
  iron: clay(0.10, { roughness: 0.6, metalness: 0.3 }), // 栏杆的铁花、矛头
  cloth: clay(0.24),                                    // 长袍、斗篷
  clothLight: clay(0.50),                               // 浅色的衣物（头巾、内衫）
  armor: clay(0.15, { roughness: 0.5, metalness: 0.35 }), // 盔甲
  body: clay(0.40),                                     // 头、手（不做脸）
};

/**
 * 构件的"部位"标记。拱门构件（arches.js）给每个顶点带两个属性，石材（stone.js）按它们选砌法：
 *   part（1 个浮点）：下面的编号。没有这个属性的几何体一律当作 wall。
 *   pc（3 个浮点）= (s, t, L)，单位米，含义随部位而定：
 *     wall      不用（石材按世界坐标砌大方石：平的墙面、洞口的直侧壁、方墩、矮栏墙）
 *     shaft     圆柱 / 细柱的柱身：s = 绕柱一周的弧长，t = 离柱身底的高度，L = 柱身高
 *     block     整块的石头（柱头、柱础、拱墩石、拱心石、托石、窗台石）：s, t = 这个面上的局部坐标，L = 0..1 的随机数（每块一个，定它的明暗）
 *     archFace  拱圈朝外的那个面（门窗的拱券平带、盲拱的券、城门的各圈）：s = 从拱顶量起的弧长（按这一圈的内沿半径算，
 *               左负右正；拱脚以下的直段接着往下量），t = 离这一圈内沿的径向距离，L = 这一圈内沿的弧线全长
 *     soffit    拱腹、筒拱的顶、各圈拱圈之间退台的弧面：s 同 archFace（与正面那一圈的拱石对得上），
 *               t = 从墙外表面（构件的 z = 0）往里的进深（拱券平带凸出墙面的那一小段为负），L 同 archFace
 *     moulding  沿一个方向延伸的线脚（腰线、檐口、披水、圆线脚；直的或沿拱弯的）：s = 沿走向的距离（从中点量起），t = 沿断面的距离，L = 全长
 *     roof      披檐的斜顶面：s = 沿檐口方向的距离（从中点量起），t = 从上沿顺坡往下的距离，L = 坡长
 *     pier      独立的方墩（底层拱廊的墩子、敞廊的墩子变体）的墩身四面：s = 绕墩一周的距离（从朝街那一面的左棱量起），
 *               t = 离墩身底的高度，L = 墩身高。石材把它砌成一皮一块（或两块）整石叠起来的墩子，而不是墙的错缝大方石
 */
export const PART = { wall: 0, shaft: 1, block: 2, archFace: 3, soffit: 4, moulding: 5, roof: 6, pier: 7 };

/**
 * 把几个几何体合成一个（保留 position / normal / uv；只要有一个带 part / pc 属性，合并后就带上，没有的填 0。
 * 全部转成不带索引的）。vendor 里没有 BufferGeometryUtils。
 */
export function mergeGeometries(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const tagged = parts.some((g) => g.attributes.part || g.attributes.pc);
  const part = tagged ? new Float32Array(n) : null, pc = tagged ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const g of parts) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
    if (tagged && g.attributes.part) part.set(g.attributes.part.array.subarray(0, c), o);
    if (tagged && g.attributes.pc) pc.set(g.attributes.pc.array.subarray(0, c * 3), o * 3);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (tagged) { out.setAttribute('part', new THREE.BufferAttribute(part, 1)); out.setAttribute('pc', new THREE.BufferAttribute(pc, 3)); }
  return out;
}

/** 让一个物体和它的所有子物体都投影、受影。 */
export function shadowed(obj) { obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return obj; }

/** 固定种子的随机数（0..1）。不要用 Math.random：每次加载必须相同。 */
export function rng(seed) { let s = (seed * 2654435761 + 1013904223) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/**
 * 建舞台。地址参数：?t=秒 定格；?px=1600 固定画布像素宽度（存图用）；?eye=x,y,z&look=x,y,z&fov=30 自定义机位。
 * 返回 { renderer, scene, camera, sun, hemi, params, setSun(dir, center, radius), run({ duration, update, frameCamera }) }。
 * run 之后控制台有 window.demo：
 *   await demo.still('名字', 秒)            把那一秒的画面存成 docs/stills/<名字>.png
 *   await demo.sheet('名字', [秒…], 列数)   把若干时刻拼成一张图存下来（看运镜是否连贯）
 *   demo.view(eye, look, fov) / demo.view(null)   换机位 / 换回
 *   demo.time(秒)、demo.play()、demo.t、demo.info()（上一帧的绘制次数与三角形数）、demo.bench(秒, 帧数)（一帧多少毫秒）
 * 空格播放 / 暂停，← → 逐帧。一切必须是时间 t 的函数（无状态）：同一秒无论怎么跳过去，画出来的图要相同。
 */
export function createStage(canvas, opts = {}) {
  const params = new URLSearchParams(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // r187 已没有 PCFSoftShadowMap（会自动换成这个并报警告），显式写上
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    const log = (gl.getShaderInfoLog(vs) || '') + (gl.getShaderInfoLog(fs) || '') + (gl.getProgramInfoLog(program) || '');
    console.error('SHADER ERROR\n' + log); window.__shaderError = log;
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.50, 0.62, 0.78);
  const camera = new THREE.PerspectiveCamera(30, ASPECT, 0.2, 2000);

  // 天光（上面是天、下面是被照亮的石头反上来的光）+ 太阳。强度按"白石头在太阳下不过曝成纸白"调的。
  const hemi = new THREE.HemisphereLight(new THREE.Color(0.70, 0.80, 1.0), new THREE.Color(0.55, 0.50, 0.44), 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.94, 0.84), 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  /** 太阳的方向（指向太阳的向量）、阴影图覆盖的中心与半径（米）。半径越小阴影越清楚。 */
  const setSun = (dir, center = [0, 0, 0], radius = 60) => {
    const d = new THREE.Vector3(...dir).normalize(), c = new THREE.Vector3(...center);
    sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, radius * 2.5);
    const s = sun.shadow.camera;
    s.left = -radius; s.right = radius; s.top = radius; s.bottom = -radius; s.near = 1; s.far = radius * 5; s.updateProjectionMatrix();
    sun.target.updateMatrixWorld();
  };
  setSun(opts.sun || [0.70, 0.62, 0.36], opts.center, opts.radius);

  const resize = () => {
    let w = Math.max(window.innerWidth, 320), h = w / ASPECT;
    if (h > Math.max(window.innerHeight, 134)) { h = Math.max(window.innerHeight, 134); w = h * ASPECT; }
    if (opts.size) {   // 固定的像素尺寸（导出电影用）：不跟窗口、不受清晰度设置影响，显示上缩放到窗口里
      const [pw, ph] = opts.size, k = Math.min(1, window.innerWidth / pw, window.innerHeight / ph);
      renderer.setPixelRatio(1); renderer.setSize(pw, ph, false);
      canvas.style.width = Math.round(pw * k) + 'px'; canvas.style.height = Math.round(ph * k) + 'px';
    } else if (params.has('px')) {
      const pw = +params.get('px') || 1600, ph = Math.round(pw / ASPECT);
      renderer.setPixelRatio(1); renderer.setSize(pw, ph, false);
      canvas.style.width = Math.round(w) + 'px'; canvas.style.height = Math.round(h) + 'px';
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, resolutionCap(w, h))); renderer.setSize(Math.round(w), Math.round(h), true);
    }
  };
  resize(); window.addEventListener('resize', resize); onSettingsChange(resize);   // 清晰度档位见 src/settings.js

  const stage = { renderer, scene, camera, sun, hemi, params, setSun };

  // external = true：只返回 draw(t)，不跑自己的时钟、不挂 window.demo 和键盘、不认 ?t= ?eye=（别的页面把这个镜头接进自己的时间线时用）。
  stage.run = ({ duration = 0, update = null, frameCamera = null, external = false } = {}) => {
    let override = !external && params.has('eye') ? { eye: params.get('eye').split(',').map(Number), look: (params.get('look') || '0,1,0').split(',').map(Number), fov: +(params.get('fov') || 30) } : null;
    let time = params.has('t') ? +params.get('t') : 0, playing = duration > 0 && !params.has('t') && !override, last = performance.now();
    const eye = new THREE.Vector3(), look = new THREE.Vector3();
    const draw = (t) => {
      if (update) update(t);
      if (override) { eye.set(...override.eye); look.set(...override.look); camera.position.copy(eye); camera.lookAt(look); camera.fov = override.fov; }
      else if (frameCamera) frameCamera(t, camera);
      camera.aspect = ASPECT; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      renderer.render(scene, camera);
    };
    if (external) return draw;
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (playing) { time += dt; if (duration > 0 && time >= duration) time = 0; }
      draw(time);
      requestAnimationFrame(loop);
    };
    const post = async (name, source) => {
      const blob = await new Promise((r) => source.toBlob(r, 'image/png'));
      return (await fetch('/__shot/' + name + '.png', { method: 'POST', body: blob })).status;
    };
    window.demo = {
      stage,
      get t() { return time; },
      time: (t) => { playing = false; time = t; draw(time); },
      play: () => { playing = true; },
      view: (e, l, f = 30) => { override = e ? { eye: e, look: l, fov: f } : null; draw(time); },
      info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
      still: async (name, t = time) => { playing = false; time = t; draw(time); return post(name, canvas); },
      sheet: async (name, times, cols = 4) => {
        playing = false;
        const w = Math.round(canvas.width / 2), h = Math.round(canvas.height / 2), rows = Math.ceil(times.length / cols);
        const c2 = document.createElement('canvas'); c2.width = w * cols; c2.height = h * rows;
        const g = c2.getContext('2d'); g.font = '20px ui-monospace, Menlo, monospace';
        times.forEach((t, i) => {
          time = t; draw(t);
          const x = (i % cols) * w, y = Math.floor(i / cols) * h;
          g.drawImage(canvas, x, y, w, h);
          g.fillStyle = '#000'; g.fillText(t.toFixed(2) + ' s', x + 9, y + 25); g.fillStyle = '#fff'; g.fillText(t.toFixed(2) + ' s', x + 8, y + 24);
        });
        return post(name, c2);
      },
      bench: (t = time, n = 40) => {
        playing = false; time = t;
        const gl = renderer.getContext(), px = new Uint8Array(4);
        const go = (k) => { for (let i = 0; i < k; i++) draw(t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
        go(3); const t0 = performance.now(); go(n);
        return +((performance.now() - t0) / n).toFixed(2);
      },
    };
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { playing = !playing; e.preventDefault(); }
      else if (e.code === 'ArrowRight') { playing = false; time += 1 / 24; }
      else if (e.code === 'ArrowLeft') { playing = false; time = Math.max(0, time - 1 / 24); }
    });
    draw(time);
    requestAnimationFrame(loop);
    return draw;
  };
  return stage;
}
