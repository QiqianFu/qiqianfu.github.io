// 图二的水：远处峭壁上的几条瀑布、弧顶长屋台基下的两级瀑布、右边高拱廊下的溪和瀑布（parts/stream.js）、谷底的河（成股的落水 + 落脚处的水汽 + 流动的水面）。
// 导出 build(stage) → Group（name 'water'）。零件都在 ../falls.js；位置在 layout-water.js（画面锚点）。
// 依赖：layout.js（LAYOUT.falls、CAM、SHOT），terrain.js 的 height（只读，是别人在用的合同）。
//
// 落水怎么贴地形：标了 snap 的瀑布，每股沿程加密后，每个点沿"镜头 → 这个点"的视线落到地形表面前 off 米处——
//   画面上的位置（对过参考图）不变，深度跟着峭壁、岩台走；地形改了水跟着走。视线打不到地形的点（峭壁顶以上）沿用最近一个打到的深度比例。
// 绘制次序：落水 renderOrder 0，各配一遍只写深度的（0.5），排在植被的轮廓过渡（renderOrder 1）之前；水汽排在它之后（2）。
// 受光：全部取自舞台的空气（rvLight / rvSunVis）；另外每个点被地形挡没挡住太阳，载入时在高度场上步进查好。
// 一切随时间动的东西周期都整除 SHOT.duration（12 秒）。
// 溪（layout-water.js 的 streams）：岩床用和岩台同一种岩石材质（rock.js 的 groundMaterial，COMP.ledge 的色），落脚处的水汽合进同一个 mistField。
import * as THREE from 'three';
import { LAYOUT, CAM, SHOT } from './layout.js';
import { WATER, MIST_NEAR, streams, RIVER } from './layout-water.js';
import { COMP } from './layout-buildings.js';
import { height } from './terrain.js';
import { fallMesh, mistField, depthPass, terrainShade, waterLight } from '../falls.js';
import { streamCourse, flowSurface, wetFace } from '../parts/stream.js';
import { groundMaterial } from '../rock.js';
import { A } from './layout-shot.js';

const lerp = (a, b, t) => a + (b - a) * t;
const eye = CAM.eye;

/** 沿镜头到 p 的视线找地形表面：返回"深度比例"（1 = 就在 p），打不到返回 null。from：从哪个比例开始找（上一个点打到的地方稍往回退）。 */
function hitRatio(p, from = 0.75) {
  const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], L = Math.hypot(...d), dt = Math.max(0.002, 5 / L);
  const under = (t) => height(eye[0] + d[0] * t, eye[2] + d[2] * t) > eye[1] + d[1] * t;
  let t = Math.max(0.5, from);
  while (t > 0.5 && under(t)) t -= dt * 4;                 // 起点已经在地下：往回退到地面以上
  for (; t <= 1.6; t += dt) {
    if (!under(t)) continue;
    let a = t - dt, b = t;
    for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; }
    return a;
  }
  return null;
}
/** 一股：沿程加密（每段不超过 seg 米），snap 的逐点落到地形表面前 off 米。返回可以直接交给 fallMesh 的一股。 */
function layStrand(f, s) {
  const P = s.pts, n0 = P.length, seg = Math.max(1, (f.step ?? 2.5) * 1.5);
  const val = (v, k, dflt) => { if (v == null) return dflt; if (!Array.isArray(v)) return v; const i = Math.min(n0 - 2, Math.floor(k)); return lerp(v[i], v[i + 1], k - i); };
  const out = { pts: [], width: [], flow: [], spray: [], foam: [] }, ratios = [];
  let last = null;
  for (let i = 0; i + 1 < n0; i++) {
    const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / seg));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, k = i + t, p = [0, 1, 2].map((c) => lerp(a[c], b[c], t));
      const L = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
      const r = f.snap ? hitRatio(p, last == null ? 0.75 : last - 30 / L) : 1;
      if (r != null) last = r;
      out.pts.push(p); ratios.push(r);
      out.width.push(val(s.width, k, 3)); out.flow.push(val(s.flow, k, 1)); out.spray.push(val(s.spray, k, 0)); out.foam.push(val(s.foam, k, 0));
    }
  }
  // 打不到地形的点：沿用最近一个打到的比例；整股都打不到就留在锚点。
  // 然后把深度沿程理顺（取邻近几点里最靠镜头的，再平滑）：地形上一级级的台阶会让相邻的点前后跳，条带就拧了。
  const known = ratios.map((r, i) => (r == null ? -1 : i)).filter((i) => i >= 0);
  if (known.length) {
    let R = ratios.map((r, i) => (r != null ? r : ratios[known.reduce((q, c) => (Math.abs(c - i) < Math.abs(q - i) ? c : q), known[0])]));
    const n = R.length, at = (A, i) => A[Math.min(n - 1, Math.max(0, i))];
    R = R.map((_, i) => Math.min(at(R, i - 2), at(R, i - 1), at(R, i), at(R, i + 1), at(R, i + 2)));
    for (let k = 0; k < 3; k++) R = R.map((_, i) => (at(R, i - 1) + 2 * at(R, i) + at(R, i + 1)) / 4);
    out.pts = out.pts.map((p, i) => {
      const L = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]), t = R[i] - (f.snap ? (f.off ?? 2) / L : 0);
      return [0, 1, 2].map((c) => eye[c] + (p[c] - eye[c]) * t);
    });
  }
  return { ...s, ...out };
}

export function build(stage) {
  const t0 = performance.now();
  const g = new THREE.Group(); g.name = 'water';
  const light = waterLight(stage, { shade: WATER.shade, sunGain: WATER.sunGain });
  const lit = terrainShade(height, light.sunDir(), { from: 3, steps: 30 });
  const loop = SHOT.duration;
  const stats = { tris: 0, puffs: 0, bakeMs: 0 };
  const puffs = [], near = [];   // near：近处（长屋、右桥）的水汽，单独一套偏暖的受光（逆光里被照成淡金色）
  LAYOUT.falls.forEach((f, fi) => {
    if (f.hidden) return;   // 只给别的文件当锚点用的条目（见 layout-water.js 的 W5），不画
    const strands = f.strands.map((s) => layStrand(f, s));
    const fl = f.light ? waterLight(stage, { ...WATER, ...f.light }) : light;
    const fall = fallMesh(strands, fl, { v0: f.v0, g: f.g, vT: f.vT ?? 13, tile: f.tile, tTile: f.tTile, scale: f.scale, step: f.step, across: f.across,
      speck: f.speck, sway: f.sway, fwd: f.fwd ?? 0.9, push: f.push ?? 2, loop, lit, litStep: Math.max(2, (f.step ?? 2.5) * 3), seed: 40 + fi,
      opacity: f.opacity, sheer: f.sheer, warm: f.warm });
    fall.name = f.id; fall.renderOrder = 0; g.add(fall);
    // 水后面的一层浅色湿岩（parts/stream.js 的 wetFace）：沿各股往视线方向后退 back 米（贴在岩面上）
    if (f.wet) {
      const W = f.wet, list = strands.map((st, si) => ({ si, st })).filter(({ si }) => !W.strands || W.strands.includes(si)).map(({ st }) => ({
        pts: st.pts.map((p) => { const L = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]), k = 1 + (W.back ?? 0.3) / L; return [0, 1, 2].map((c) => eye[c] + (p[c] - eye[c]) * k); }),
        width: st.width.map((w) => w * (W.width ?? 1.6)) }));
      const wf = wetFace(list, W.light ? waterLight(stage, { ...WATER, ...W.light }) : fl, { loop, lit, ...W });
      wf.name = f.id + '-wet'; wf.renderOrder = -1; g.add(wf); stats.tris += wf.userData.tris;
    }
    g.add(depthPass(fall, 0.7));
    fall.userData.strands = strands.map((s) => s.pts);
    stats.tris += fall.userData.tris * 2;
    // 水汽：跟着这条瀑布落到地形上的主股平移（锚点和主股末点差多少，雾就挪多少），再往镜头方向挪一点
    const end0 = f.strands[0].pts[f.strands[0].pts.length - 1], end1 = strands[0].pts[strands[0].pts.length - 1];
    const shift = [0, 1, 2].map((c) => end1[c] - end0[c]);
    const mv = (p, e) => { const q = [0, 1, 2].map((c) => p[c] + shift[c]); const L = Math.hypot(q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]), k = 1 - (e.toward ?? 4) / L; return [0, 1, 2].map((c) => eye[c] + (q[c] - eye[c]) * k); };
    for (const e of f.mist || []) (f.nearMist ? near : puffs).push({ ...e, at: e.at && mv(e.at, e), path: e.path && e.path.map((p) => mv(p, e)) });
  });
  // 溪：岩床（和岩台同一种岩石材质）+ 水面 + 跌水；落脚处的水汽合进下面的雾一起画
  if (streams.length) {
    // 比岩台略亮一点：溪床的岩面是被水洗过的浅色岩
    const rockMat = groundMaterial(stage.renderer, { tint: COMP.ledge.map((c) => c * (WATER.bedLift ?? 1.2)) });
    streams.forEach((c, ci) => {
      const sl = c.light ? waterLight(stage, { ...WATER, ...c.light }) : light;
      // 跌水背后那层湿岩的受光：layout 里给的是倍数，这里换成真正的 waterLight
      if (c.fall?.wet?.light && !c.fall.wet.light.uniforms) c = { ...c, fall: { ...c.fall, wet: { ...c.fall.wet, light: waterLight(stage, { ...WATER, ...c.fall.wet.light }) } } };
      const s = streamCourse(c, sl, { material: rockMat, ground: height, lit, loop, seed: 70 + ci, surface: c.surface || {} });
      s.group.name = c.id;
      s.flow.renderOrder = 0;
      if (s.fall) { s.fall.renderOrder = 0; s.group.add(depthPass(s.fall, 0.7)); }
      if (s.wet) s.wet.renderOrder = -1;
      g.add(s.group);
      stats.tris += s.tris;
      near.push(...s.mist);
    });
  }
  // 谷底的河：锚点沿视线落到地面，水面取横截面上地面最低处 + lift，再沿程略微平滑（比水面高的岸把它挡住）
  if (RIVER) {
    const pts = [];
    for (const [u, v] of RIVER.pts) {
      const far = A(u, v, 1), d = [far[0] - eye[0], far[1] - eye[1], far[2] - eye[2]];
      for (let k = 100; k < 2000; k += 0.5) { const x = eye[0] + d[0] * k, y = eye[1] + d[1] * k, z = eye[2] + d[2] * k; if (height(x, z) > y) { pts.push([x, y, z]); break; } }
    }
    const lo = pts.map((p, i) => {
      const w = RIVER.width[i] / 2, a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1;
      let m = Infinity;
      for (let k = -1; k <= 1; k += 0.25) m = Math.min(m, height(p[0] + tz / l * w * k, p[2] - tx / l * w * k));
      return m + RIVER.lift;
    });
    pts.forEach((p, i) => { p[1] = (lo[Math.max(0, i - 1)] + 2 * lo[i] + lo[Math.min(lo.length - 1, i + 1)]) / 4; });
    const river = flowSurface(pts, RIVER.width, light, { loop, lit, step: RIVER.step, ...RIVER.surface });
    river.name = 'river'; river.renderOrder = 0; g.add(river);
    stats.tris += river.userData.tris;
  }
  if (puffs.length) {
    const m = mistField(puffs, light, { loop, sortFrom: eye, lit, floorAt: height, seed: 5 });
    m.renderOrder = 2; g.add(m);
    stats.puffs = m.userData.count; stats.tris += m.userData.count * 2;
  }
  if (near.length) {
    const m = mistField(near, waterLight(stage, { ...WATER, ...MIST_NEAR }), { loop, sortFrom: eye, lit, floorAt: height, seed: 6 });
    m.name = 'mist-near'; m.renderOrder = 2; g.add(m);
    stats.puffs += m.userData.count; stats.tris += m.userData.count * 2;
  }
  stats.bakeMs = Math.round(performance.now() - t0);
  g.userData.stats = stats;
  return g;
}
