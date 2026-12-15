// 图三的水：坐像背后的细长瀑布、坐像托盘到石盆的一线细水、穿过石拱桥流到左下的溪流（近景：流动的水面、白水、水汽）。
// 导出 build(stage) → Group（name 'water'）。零件都在 ../falls.js；位置在 layout-water.js。
// 依赖：layout.js（LAYOUT.falls、LAYOUT.stream、CAM、SHOT），terrain.js 的 height（溪床；只读，是别人在用的合同）。
//
// 溪流贴着地形：水面取 LAYOUT.stream 的中线和高度，溪床取 terrain.js 的 height——水深在载入时烘成一张图，
//   浅处透出水下的暗色、露头的石头和浅滩后面拖白水、岸边淡出。地形改了溪床，水跟着变，不用改这里。
// 绘制次序：溪流和落水 renderOrder 0，各配一遍只写深度的（0.5），都排在植被的轮廓过渡（renderOrder 1）之前；水汽排在它之后（2 起）。
// 受光：全部取自舞台的空气（rvLight / rvSunVis）；另外每个点被地形挡没挡住太阳，载入时在高度场上步进查好。
// 一切随时间动的东西周期都整除 SHOT.duration（4.5 秒）。
import * as THREE from 'three';
import { LAYOUT, CAM, SHOT } from './layout.js';
import { WATER, STREAM_LOOK } from './layout-water.js';
import { height } from './terrain.js';
import { fallMesh, mistField, streamSurface, depthPass, terrainShade, waterLight } from '../falls.js';
import { rng } from '../stage.js';

export function build(stage) {
  const t0 = performance.now();
  const g = new THREE.Group(); g.name = 'water';
  const light = waterLight(stage, WATER);
  const lit = terrainShade(height, light.sunDir(), { from: 0.5, steps: 30 });
  const loop = SHOT.duration, eye = CAM.eye;
  const stats = { tris: 0, puffs: 0, bakeMs: 0 };
  const add = (m, order) => { m.renderOrder = order; g.add(m); return m; };

  // 溪流
  const S = LAYOUT.stream;
  // 调试用（地址加 ?waterTest）：在溪里摆几块试验用的圆石头，看白水和尾迹对不对。正式的石头归做地形的人，溪床只认 terrain.js 的 height。
  let bed = height;
  if (stage.params && stage.params.has('waterTest')) bed = testBed(g, S, height);
  const SL = STREAM_LOOK;
  const sl = SL.light ? waterLight(stage, { ...WATER, ...SL.light }) : light;
  const stream = add(streamSurface(S.points, S.width, sl, { bed, loop, lit, speed: SL.speed, margin: SL.margin, glint: SL.glint, wave: SL.wave, seed: 3,
    level: SL.level, white: SL.white, steepFoam: SL.steepFoam, trail: SL.trail, foamSoft: SL.foamSoft, lace: SL.lace, foamColor: SL.foamColor, aerate: SL.aerate, farFoam: SL.farFoam,
    deep: SL.deep, bedColor: SL.bedColor, envLow: SL.envLow }), 0);
  add(depthPass(stream, 0.7), 0.5);
  stats.tris += stream.userData.tris * 2;
  // 跌坎上翻滚的白水（g-nature）：水面在坎上只是一道斜坡，从低机位看是一级级整齐的白台阶；
  //   每道坎上再挂几股短的落水（../falls.js 的 fallMesh：朝镜头展开、丝状、下端散开起沫），各股在坎上的位置、宽窄、长短都不一样，坎沿因此是破碎的。
  const tumble = SL.tumble && [...tumbleStrands(stream.userData.drops, S, SL.tumble), ...(SL.crests ? crestStrands(stream, bed, SL.crests) : [])];
  if (tumble && tumble.length) {
    const T = SL.tumble;
    const tm = add(fallMesh(tumble, sl, { v0: 1.6, g: 9.8, vT: 6, tile: T.tile, tTile: 0.6, scale: 0.05, step: 0.08, across: 6, speck: 0.8, sway: 0.004, fwd: 0.8, push: 0.15,
      loop, lit, litStep: 1, seed: 61, sheer: T.sheer, opacity: T.opacity, warm: T.warm }), 0);
    tm.name = 'stream-tumble';
    add(depthPass(tm, 0.7), 0.5);
    stats.tris += tm.userData.tris * 2;
  }
  // 陡坎上溅起的水汽
  const sp = STREAM_LOOK.spray;
  const sprays = stream.userData.drops.map((d) => ({ at: [d.p[0], d.p[1] + 0.25, d.p[2]], spread: [0.9, 0.2, 0.6], n: Math.round(sp.n * d.k), r: sp.r, squash: 0.8, life: sp.life,
    vel: [0, 0.35, 0], opacity: sp.opacity, floor: false }));

  // 落水
  const puffs = [...sprays];
  // 托盘到石盆的那一线水：从托盘出水口落进石盆（见 trickleFrom）。
  const trickle = trickleFrom(LAYOUT.statue);
  LAYOUT.falls.forEach((f0, fi) => {
    const f = f0.id === 'W-tray' && trickle ? { ...f0, strands: [{ ...f0.strands[0], pts: trickle, width: [0.03, 0.032, 0.036, 0.042, 0.05], flow: [0.9, 0.85, 0.8, 0.75, 0.7] }] } : f0;
    const fl = f.light ? waterLight(stage, { ...WATER, ...f.light }) : light;
    const fall = add(fallMesh(f.strands, fl, { v0: f.v0, g: f.g, vT: f.vT, tile: f.tile, tTile: f.tTile, scale: f.scale, step: f.step, across: f.across,
      speck: f.speck, sway: f.sway, fwd: f.fwd, push: f.push, loop, lit, litStep: 1.5, seed: 20 + fi }), 0);
    fall.name = f.id;
    add(depthPass(fall, 0.7), 0.5);
    stats.tris += fall.userData.tris * 2;
    puffs.push(...(f.mist || []));
  });
  if (puffs.length) {
    const m = add(mistField(puffs, light, { loop, sortFrom: eye, lit, floorAt: height, push: 0.5, seed: 7 }), 2);
    stats.puffs = m.userData.count; stats.tris += m.userData.count * 2;
  }
  stats.bakeMs = Math.round(performance.now() - t0);
  g.userData.stats = stats;
  return g;
}

/**
 * 跌坎上的短落水：drops 是 streamSurface 给的陡坎（{ p, k }），S 是溪流中线（LAYOUT.stream）。每道坎按陡的程度挂 n 股，
 * 每股从坎沿（坎上游 0.3 米、高 h/2）落到坎下（下游 0.5 米、低 h/2），宽是水宽的 w 倍（随机），横向随机错开。确定性的。
 */
function tumbleStrands(drops, S, T) {
  const R = rng(T.seed ?? 5), out = [];
  const P = S.points, W = S.width;
  for (const d of drops) {
    if (d.k < (T.minK ?? 0.5)) continue;
    // 最近的一段：切向和水宽
    let best = 1e9, tx = 0, tz = -1, w = 3;
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], ex = b[0] - a[0], ez = b[2] - a[2], L2 = ex * ex + ez * ez;
      const t = Math.max(0, Math.min(1, ((d.p[0] - a[0]) * ex + (d.p[2] - a[2]) * ez) / L2));
      const dd = Math.hypot(d.p[0] - a[0] - ex * t, d.p[2] - a[2] - ez * t);
      if (dd < best) { best = dd; const L = Math.sqrt(L2); tx = ex / L; tz = ez / L; w = W[i] + (W[i + 1] - W[i]) * t; }
    }
    // 每道坎挂的股数随机（0–n）：有的坎整道是光滑的水舌，有的只在一边翻白，坎和坎之间不成整齐的台阶
    const lx = -tz, lz = tx, n = Math.floor((T.n ?? 3) * (0.3 + d.k * 0.5) * (0.4 + 1.2 * R()) + 0.5);
    const h = (T.h ?? 0.5) * (0.6 + 0.6 * d.k);
    for (let k = 0; k < n; k++) {
      const u = (R() - 0.5) * w * 0.8, ww = w * (T.w[0] + (T.w[1] - T.w[0]) * R()), hh = h * (0.7 + 0.6 * R()), fw = 0.3 + 0.4 * R();
      const o = [d.p[0] + lx * u, d.p[1], d.p[2] + lz * u];
      const pts = [0, 0.25, 0.55, 1].map((t) => [o[0] + tx * (-0.3 + (0.3 + fw) * Math.sqrt(t)), o[1] + hh * (0.5 - t), o[2] + tz * (-0.3 + (0.3 + fw) * Math.sqrt(t))]);
      const fl = (T.flow ?? 0.8) * (0.7 + 0.3 * R());
      out.push({ pts, width: [ww * 0.8, ww, ww * 1.15, ww * 1.4], flow: [fl, fl, fl * 0.9, fl * 0.7], foam: [0, 0.2, 0.6, 1], spray: [0, 0.05, 0.25, 0.6],
        wander: 0.05, breaks: 0.35, fadeIn: 0.08, fadeOut: 0.15 + 0.1 * R(), seed: 300 + out.length });
    }
  }
  return out;
}

/**
 * 急流里的浪头：在水面网格上随机取点（只取水深够的地方、下游段多），每处一小股贴着水面往下游翻的短落水——从低机位看是一团团白浪，
 * 浪与浪之间露出青灰的水（参考图左下）。C：{ n 个数, from 从沿程的哪个比例开始, h 浪高, w [窄, 宽] 米, seed }。
 */
function crestStrands(stream, bed, C) {
  const R = rng(C.seed ?? 9), pos = stream.geometry.attributes.position.array, us = stream.geometry.attributes.aUS.array;
  const NV = pos.length / 3, L = stream.userData.length, out = [];
  // 每排的顶点数：aUS.y（沿程）相同的连续顶点
  let across = 1; while (across < NV && Math.abs(us[across * 4 + 1] - us[1]) < 1e-6) across++;
  const rows = NV / across;
  for (let tries = 0; out.length < C.n && tries < C.n * 20; tries++) {
    const f = (C.from ?? 0.3) + (1 - (C.from ?? 0.3)) * Math.sqrt(R()), r = Math.min(rows - 2, Math.max(1, Math.floor(f * rows)));
    const c = Math.floor(across * (0.12 + 0.76 * R())), i = r * across + c, j = (r + 1) * across + c;
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (y - bed(x, z) < (C.minDepth ?? 0.06)) continue;
    let tx = pos[j * 3] - x, tz = pos[j * 3 + 2] - z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const h = C.h * (0.5 + R()), ww = C.w[0] + (C.w[1] - C.w[0]) * R() ** 1.5, len = 0.25 + 0.4 * R();
    const pts = [0, 0.3, 0.65, 1].map((t) => [x + tx * len * (t - 0.3), y + 0.02 + h * (0.6 - t) * (t < 0.3 ? 0.4 : 1), z + tz * len * (t - 0.3)]);
    const fl = 0.55 + 0.35 * R();
    out.push({ pts, width: [ww * 0.6, ww, ww * 1.1, ww * 0.9], flow: [fl * 0.6, fl, fl * 0.85, fl * 0.5], foam: [0.3, 0.6, 0.9, 1], spray: [0, 0.1, 0.3, 0.6],
      wander: 0.03, breaks: 0.5, fadeIn: 0.05, fadeOut: 0.12, seed: 700 + out.length });
  }
  return out;
}

// 坐像膝上长板的前端下沿：parts/sculpt.js seatedFigure 的局部坐标（真人尺度；板中心 (-0.545, 0.665)，前端朝下倾 31°，半长 0.29、半厚 0.02；z 取板上偏镜头一侧）。
// 只在 LAYOUT.statue 没给 tray 时用；坐像挪了、缩放改了跟着走（按 statue.pos / rot / figure 换算）。
const TRAY_LIP = [-0.783, 0.495, 0.10];
/**
 * 托盘到石盆的一线细水：返回从上到下的世界坐标点列（没有坐像 / 石盆时返回 null，退回 layout-water.js 里的锚点）。
 * 出水口：LAYOUT.statue.tray（做建筑的人给的世界坐标 [x, y, z]）；没给就按坐像的摆放从 TRAY_LIP 算。
 * 落点：出水口正下方，夹到石盆里（离盆心不超过 0.7 个半径）；高度是盆里的水面——statue.basin.water：世界高度 y，或（|值| < 0.5 时）相对盆口 basin.pos.y 的偏移；
 * 没给就取盆口下 3 厘米。轨迹是抛物线（水平匀速、竖直匀加速）：细水从板沿滴下几乎是直落。
 */
function trickleFrom(st) {
  const bp = st && st.basin && st.basin.pos;
  if (!bp) return null;
  let tray = st.tray;
  if (!tray) {
    const S = st.figure ?? st.scale, a = (CAM.yaw + (st.rot || 0)) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const [lx, ly, lz] = TRAY_LIP.map((v) => v * S);
    tray = [st.pos[0] + lx * c + lz * s, st.pos[1] + ly, st.pos[2] - lx * s + lz * c];
  }
  const w = st.basin.water, r = (st.basin.r ?? 0.9) * 0.7;
  const yw = w == null ? bp[1] - 0.03 : Math.abs(w) < 0.5 ? bp[1] + w : w;
  let dx = tray[0] - bp[0], dz = tray[2] - bp[2];
  const d = Math.hypot(dx, dz); if (d > r) { dx *= r / d; dz *= r / d; }
  const land = [bp[0] + dx, yw, bp[2] + dz], h = Math.max(0.05, tray[1] - 0.01 - yw);
  return [0, 0.12, 0.35, 0.65, 1].map((t) => [tray[0] + (land[0] - tray[0]) * t, tray[1] - 0.01 - h * t * t, tray[2] + (land[2] - tray[2]) * t]);
}

/**
 * 调试用（地址加 ?waterTest）：一条假想的溪床——一潭一跌（每 3.2 米一级，潭在跌水下最深、到下一道坎沿变浅），两岸陡起，坎沿和潭里摆几块露头的圆石；
 * 和地形取低（地形照常盖住，看的时候把 demo.shot.parts.terrain.visible 关掉），再画一张暗色的溪床网格。返回溪床函数 bed(x, z)。
 * 正式的溪床归做地形的人：水只认 terrain.js 的 height，这里只是自查"溪床有落差、有石头时"白水和跌水的样子。
 */
function testBed(g, S, height) {
  const cl = []; let acc = 0;
  for (let i = 0; i + 1 < S.points.length; i++) {
    const a = S.points[i], b = S.points[i + 1];
    for (let j = i ? 1 : 0; j <= 40; j++) {
      const t = j / 40, p = [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * t);
      if (cl.length) { const q = cl[cl.length - 1]; acc += Math.hypot(p[0] - q.x, p[2] - q.z); }
      cl.push({ x: p[0], y: p[1], z: p[2], s: acc, w: S.width[i] + (S.width[i + 1] - S.width[i]) * t });
    }
  }
  const L = acc, PITCH = 3.2;
  const yAt = (s) => { let i = 0; while (i < cl.length - 2 && cl[i + 1].s < s) i++; const a = cl[i], b = cl[i + 1], t = Math.min(1, Math.max(0, (s - a.s) / Math.max(1e-6, b.s - a.s))); return a.y + (b.y - a.y) * t; };
  const near = (x, z) => { let k = 0, bd = Infinity; for (let i = 0; i < cl.length; i++) { const d = (x - cl[i].x) ** 2 + (z - cl[i].z) ** 2; if (d < bd) { bd = d; k = i; } } const c = cl[k]; return { c, d: Math.sqrt(bd) }; };
  const pool = (s) => { const m = Math.floor(s / PITCH), f = s / PITCH - m; return yAt(Math.min(L, (m + 1) * PITCH)) - 0.12 - 0.55 * Math.pow(1 - f, 1.5); };
  const R = rng(97), rocks = [];
  for (let s = PITCH * 0.97; s < L - 1; s += PITCH) for (let k = 0; k < 2; k++) {   // 坎沿上的石头
    const c = cl.find((q) => q.s >= s) || cl[cl.length - 1], i = cl.indexOf(c), o = cl[Math.min(cl.length - 1, i + 1)];
    const tx = o.x - c.x, tz = o.z - c.z, tl = Math.hypot(tx, tz) || 1, off = (R() * 2 - 1) * c.w * 0.38;
    rocks.push({ x: c.x - tz / tl * off, z: c.z + tx / tl * off, y: yAt(s) - 0.15 - R() * 0.15, r: 0.35 + R() * 0.35 });
  }
  const chan = (x, z) => { const { c, d } = near(x, z), e = Math.max(0, d / (c.w / 2) - 0.6); return pool(c.s) + 2.2 * Math.pow(e, 1.5); };
  const bed = (x, z) => {
    let h = Math.min(height(x, z), chan(x, z));
    for (const q of rocks) { const d2 = (x - q.x) ** 2 + (z - q.z) ** 2; if (d2 < q.r * q.r) h = Math.max(h, q.y + Math.sqrt(q.r * q.r - d2)); }
    return h;
  };
  // 看得见的溪床：沿中线每 0.25 米一排，横向 ±(半宽 + 1.5 米) 24 格
  const pos = [], idx = [], step = 0.25, NC = 24;
  let rowsN = 0;
  for (let s = 0; s <= L; s += step, rowsN++) {
    const i = cl.findIndex((q) => q.s >= s), c = cl[Math.max(0, i)], o = cl[Math.min(cl.length - 1, Math.max(0, i) + 1)], p = cl[Math.max(0, i - 1)];
    const tx = o.x - p.x, tz = o.z - p.z, tl = Math.hypot(tx, tz) || 1, hw = c.w / 2 + 1.5;
    for (let j = 0; j <= NC; j++) { const u = (j / NC * 2 - 1) * hw, x = c.x - tz / tl * u, z = c.z + tx / tl * u; pos.push(x, bed(x, z), z); }
  }
  for (let r = 0; r + 1 < rowsN; r++) for (let j = 0; j < NC; j++) { const a = r * (NC + 1) + j, b = a + 1, d = a + NC + 1, e = d + 1; idx.push(a, d, e, a, e, b); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5a554c, roughness: 0.95, side: THREE.DoubleSide }));
  m.name = 'waterTest'; m.receiveShadow = true; g.add(m);
  return bed;
}
