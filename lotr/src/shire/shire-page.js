// 霍比屯可以自由走动的调试页面（hobbiton.html?free；不带 ?free 时是成片，见 page.js）。场景本身在 world.js（导出电影效果的 film-page.js 也用它）。
// 舞台（渲染器、太阳与阴影、存图工具 window.demo）沿用街道镜头的 src/street/stage.js，只读不改。
//
// 地址参数（除 stage.js 的 ?t= ?px= ?eye= ?look= ?fov= 之外）：
//   ?view=bagend|village|door|row|aerial|field   起始机位（缺省 bagend）
//   ?grass=0 ?trees=0 ?holes=0 ?props=0          关掉某一部分（调试用）
// 控制台：demo.preset('village')、demo.cam()（当前机位）、await demo.still('名字')（存到 docs/stills/）、demo.land / demo.holes …
import * as THREE from 'three';
import { createStage } from '../street/stage.js';
import { buildShire, SUN } from './world.js';

async function main() {
  const canvas = document.getElementById('view'), status = document.getElementById('status'), hud = document.getElementById('hud');
  const t0 = performance.now();
  const stage = createStage(canvas, { exposure: 0.98, sun: SUN });
  const { camera, params: P } = stage;
  const off = (k) => P.get(k) === '0';
  const world = await buildShire(stage, off);
  const { land, parts, rel, gy, VT } = world;

  // ---------------------------------------------------------------- 机位
  const PRESETS = {
    bagend: { eye: rel(-6.5, -1.5, 23.0), look: rel(-2.4, -0.3, 0), fov: 30, t: 0 },   // 图一：隔着小路仰看袋底洞，马车正从左边过来
    village: { eye: gy(121, 122, 3.2), look: [2, 20, -40], fov: 33, t: VT },          // 图二：东南坡的路上往西北看全村，马车正往村里走
    door: { eye: rel(3.2, 1.25, 7.2), look: rel(0, 1.05, 0), fov: 32 },
    row: { eye: gy(-12, -6, 2.0), look: [-18, 24, -46], fov: 36 },
    aerial: { eye: [150, 135, 210], look: [0, 8, -20], fov: 34 },
    field: { eye: gy(30, 34, 9), look: [-30, land.groundY(-30, 7) + 7, 0], fov: 42 },   // 集会场的大树，背后是袋下路和小丘
  };
  const cam = { target: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10, fov: 30 };
  const setView = (eye, look, fov) => {
    const e = new THREE.Vector3(...eye), l = new THREE.Vector3(...look), d = e.clone().sub(l);
    cam.target.copy(l); cam.dist = d.length(); cam.yaw = Math.atan2(d.x, d.z); cam.pitch = Math.asin(d.y / cam.dist); cam.fov = fov;
  };
  // 换机位；jump = true 时顺便把时间跳到那个机位该看的时刻（马车在画面里）
  const preset = (name, jump = false) => { const p = PRESETS[name]; if (!p) return; setView(p.eye, p.look, p.fov); if (jump && p.t !== undefined && window.demo) { window.demo.time(p.t); window.demo.play(); } };
  const view0 = PRESETS[P.get('view')] ? P.get('view') : 'bagend';
  preset(view0);
  const eyeOf = (out) => out.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist).add(cam.target);

  // 鼠标与键盘
  let drag = null; const keys = new Set();
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 2 }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointerup', () => { drag = null; canvas.style.cursor = 'grab'; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) {
      const k = cam.dist * 0.0016, sx = Math.cos(cam.yaw), sz = -Math.sin(cam.yaw);
      cam.target.x -= sx * dx * k; cam.target.z -= sz * dx * k; cam.target.y += dy * k;
    } else { cam.yaw -= dx * 0.005; cam.pitch = Math.min(1.5, Math.max(-1.2, cam.pitch + dy * 0.005)); }
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = Math.min(900, Math.max(1.5, cam.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
  const names = Object.keys(PRESETS);
  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= String(names.length)) preset(names[+e.key - 1], true);
    else if (e.key === 'h' || e.key === 'H') hud.classList.toggle('hide');
    else keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  // ---------------------------------------------------------------- 每一帧
  const eye = new THREE.Vector3(); let lastNow = performance.now();
  const update = (t) => {
    const now = performance.now(), dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
    if (keys.size) {   // W A S D：贴着地面平移注视点
      const sp = Math.max(4, cam.dist * 0.6) * dt, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
      const f = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), r = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
      if (f || r) { const y0 = land.groundY(cam.target.x, cam.target.z); cam.target.x += (fx * f - fz * r) * sp; cam.target.z += (fz * f + fx * r) * sp; cam.target.y += land.groundY(cam.target.x, cam.target.z) - y0; }
    }
    world.update(t, eye, camera);
  };
  const frameCamera = (t, c) => {
    eyeOf(eye);
    const g = land.groundY(eye.x, eye.z) + 0.35; if (eye.y < g) eye.y = g;   // 别钻到地下
    c.position.copy(eye); c.up.set(0, 1, 0); c.lookAt(cam.target); c.fov = cam.fov;
    world.aimSun(cam.target, cam.dist);   // 阴影图跟着看的地方走
  };
  eyeOf(eye); if (world.turf) world.turf.update(eye, null, { sync: true });   // 起始机位周围的细草先一次生成好，免得开场时近处是空的
  stage.run({ duration: 3600, update, frameCamera });
  Object.assign(window.demo, {
    ...parts, parts, turf: world.turf, preset, PRESETS, setView,
    cam: () => { eyeOf(eye); return { eye: eye.toArray().map((v) => +v.toFixed(2)), look: cam.target.toArray().map((v) => +v.toFixed(2)), fov: cam.fov }; },
    shot: async (name, view, t) => { if (view) preset(view); return window.demo.still(name, t !== undefined ? t : view && PRESETS[view].t !== undefined ? PRESETS[view].t : window.demo.t); },
    loadMs: Math.round(performance.now() - t0),
  });
  if (!P.has('t') && PRESETS[view0].t) { window.demo.time(PRESETS[view0].t); window.demo.play(); }
  status.classList.add('hide'); if (!P.has('px')) hud.classList.remove('hide');
  console.debug('[shire] loaded in', window.demo.loadMs, 'ms', land.stats);
}
main().catch((e) => { console.error(e); window.__error = String(e && e.stack || e); document.getElementById('status').textContent = 'Error: ' + e.message; });
