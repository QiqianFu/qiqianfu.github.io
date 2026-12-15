// 霍比屯的地：布局（山丘、水塘、路、各家洞府的位置）、高度、地表贴图、地形网格、水面。
//
// 布局是照两张参考图和调研定的（见 docs/shire/notes.md）：
//   小丘（The Hill）在北，袋底洞开在它南坡靠上的位置、朝南；门前是花园台地，再往下是一条东西向的小路（路的下坡一侧是干砌石墙）；
//   小路下方的坡上是袋下路（Bagshot Row）的三户；再往下是集会场和大树，谷底是水塘；
//   主路从东南坡下来（参考图二的机位就在这段路上往西北看），绕过水塘南岸、西岸，沿小丘西翼爬上去，自西向东经过袋底洞门前。
//   其余洞府散在小丘东西两翼、东肩、东南坡、西南缓丘上，各有一条小径接到路上。
// 坐标：米，y 向上，−z 北，+x 东。村子中心在原点附近，细网格覆盖 ±240 米，再往外网格逐渐变粗一直铺到三公里外的远丘。
import * as THREE from 'three';
import { makeNoise, clamp, lerp, smooth, TAU } from './kit.js';

export const SIZE = 480, N = 641, CELL = SIZE / (N - 1), HALF = SIZE / 2;
export const WATER_Y = 0.6;
export const POND = { x: 22, z: 52, rx: 40, rz: 24, rot: -0.25 };
/** 放羊的草场 [x, z, 半径]：草被啃得很短，不长灌木和高草。羊群就放在这些地方（village.js）。 */
export const PASTURES = [[24, 16, 14], [84, 112, 10], [-30, -15, 10], [118, 4, 10]];

const nA = makeNoise(7), nB = makeNoise(31), nC = makeNoise(53);

const HILLS = [
  { x: -10, z: -98, h: 30, rx: 92, rz: 62 },     // 小丘（袋底洞在它南坡）
  { x: -29, z: -65, h: -3.8, rx: 9, rz: 9 },
  { x: -36, z: -83, h: 3.6, rx: 17, rz: 22 },
  { x: -41, z: -68, h: -4.5, rx: 11, rz: 9 },
  { x: -36, z: -74, h: 1.2, rx: 10, rz: 7 },
  { x: -59, z: -63, h: 4.8, rx: 14, rz: 13 },
  { x: -200, z: -90, h: 46, rx: 125, rz: 115 },  // 西边的大草山（图一左上那面山坡）
  { x: 108, z: -72, h: 21, rx: 72, rz: 62 },     // 东肩
  { x: 150, z: 112, h: 27, rx: 92, rz: 88 },     // 东南坡（图二的机位所在）
  { x: -122, z: 122, h: 17, rx: 85, rz: 80 },    // 西南缓丘
  { x: 60, z: -270, h: 38, rx: 190, rz: 120 },   // 北面的远丘
];
const pc = Math.cos(POND.rot), ps = Math.sin(POND.rot);
/** 水塘的归一化半径：< 1 大致在水里。 */
export function pondRho(x, z) { const dx = x - POND.x, dz = z - POND.z, rho = Math.hypot((dx * pc + dz * ps) / POND.rx, (-dx * ps + dz * pc) / POND.rz); return rho > 2.2 ? rho : rho + (nC.fbm(x / 13 + 2, z / 13 + 8, 3) - 0.5) * 0.42; }   // 岸线用噪声搅一下，不要正椭圆

/** 自然地形：山丘 + 起伏 + 远处的大丘陵 + 水塘的洼地。不含洞府的土包、路的整平、门前的台地。 */
export function natural(x, z) {
  let y = 4.2;
  for (let i = 0; i < HILLS.length; i++) { const H = HILLS[i], dx = (x - H.x) / H.rx, dz = (z - H.z) / H.rz; y += H.h * Math.exp(-(dx * dx + dz * dz)); }
  const rinf = Math.max(Math.abs(x), Math.abs(z)), r = Math.hypot(x, z);
  y += (nA.fbm(x / 95 + 3.1, z / 95 + 7.7, 4) - 0.5) * 7.5;
  if (rinf < 232) y += (nA.fbm(x / 24 + 40, z / 24 + 11, 3) - 0.5) * 1.5 * (1 - smooth(170, 232, rinf));
  if (r > 210) y += smooth(210, 620, r) * (nB.fbm(x / 520 + 9, z / 520 + 2, 4) * 95 - 22);
  const rho = pondRho(x, z);
  if (rho < 1.5) { y = lerp(y, WATER_Y - 1.3, 1 - smooth(0.55, 1.5, rho)); if (rho > 0.9) y = Math.max(y, WATER_Y + 0.12 + (rho - 0.9) * 1.6); }
  return y;
}

// ------------------------------------------------------------------ 洞府
// [x, z, { W 立面宽, H 立面高, face 朝向（弧度，0 = 朝南；缺省取下坡方向）, front 门前台地进深, gate 院门在立面坐标里的横向位置 }]
const HOLE_DEFS = [
  [-8, -62, { name: 'bagend', W: 17.6, H: 3.08, face: 0.04, front: 8.45, gate: 2.85 }],
  [-41, -36.5, { name: 'row1', W: 6.6, H: 2.5 }], [-20, -37, { name: 'row2', W: 7.2, H: 2.6 }], [2, -36.5, { name: 'row3', W: 6.4, H: 2.45 }],
  [37, -63, { W: 6.8, H: 2.6 }], [52, -80, { W: 6.0, H: 2.4 }],
  [84, -42, { W: 7.0, H: 2.6 }], [103, -48, { W: 6.2, H: 2.45 }], [121, -43, { W: 6.6, H: 2.5 }], [77, -66, { W: 5.8, H: 2.4 }],
  [-58, -76, { W: 6.4, H: 2.5 }], [-81, -80, { W: 6.0, H: 2.4 }],
  [-72, -8, { W: 6.6, H: 2.5 }], [-80, 16, { W: 6.0, H: 2.4 }],
  [-99, 100, { W: 6.4, H: 2.5 }], [-84, 110, { W: 6.0, H: 2.4 }],
  [107, 82, { W: 6.8, H: 2.55 }], [127, 69, { W: 6.2, H: 2.45 }], [142, 97, { W: 6.0, H: 2.4 }],
  [30, -4, { W: 7.4, H: 2.7, face: 0.5 }], [-4, -9, { W: 6.6, H: 2.55, face: -0.25 }],
  [40, 10, {W: 9.2, H: 3.05, face: .68}],
  [9, 2, {W: 7.5, H: 2.58, face: .59}],
];

// ------------------------------------------------------------------ 路
// lane：马车走的土路（宽 2.5 米，两道车辙中间一条草）；foot：脚踩出来的小径。点是 [x, z]，中间用样条连。
const PATH_DEFS = [
  // 主路：从东南坡下来（图二的机位在这段路上），绕过水塘南岸和西岸，沿小丘西翼爬上去，自西向东经过袋底洞门前（图一里马车朝右），再往东绕下去
  { kind: 'lane', pts: [[215, 208], [170, 170], [140, 142], [118, 118], [98, 96], [74, 85], [46, 86], [18, 86], [-8, 78], [-30, 62], [-48, 40], [-61, 16], [-63, -8], [-66, -29], [-60, -43], [-45, -50.5], [-8, -51.5], [28, -50], [52, -40], [66, -22]] },
  { kind: 'foot', pts: [[46, -43], [24, -35.5], [4, -31.5], [-18, -31], [-40, -31], [-54, -32.5], [-63, -34]] },   // 袋下路
  { kind: 'foot', pts: [[-61, 11], [-44, 12], [-22, 20], [0, 30], [14, 35]] },             // 集会场 → 水塘北岸
  { kind: 'foot', pts: [[66, -22], [82, -34], [98, -40.5], [116, -36], [134, -27]] },      // 东肩
  { kind: 'foot', pts: [[-30, 62], [-50, 74], [-70, 85], [-88, 93]] },                     // 西南缓丘
  { kind: 'foot', pts: [[66, -22], [68, 0], [62, 22], [66, 44], [78, 66], [92, 89]] },     // 水塘东岸，接回主路
  { kind: 'foot', pts: [[-40, -51.4], [-44, -56.1], [-57,-60.5], [-63, -69.5], [-82, -73.5], [-100, -69]] }, // 小丘西翼
];
const KIND = { lane: { hw: 1.3, margin: 2.6, bench: 1, smoothN: 14 }, foot: { hw: 0.5, margin: 1.3, bench: 0.6, smoothN: 4 }, link: { hw: 0.42, margin: 1.0, bench: 0.5, smoothN: 2 } };

function spline(pts, step = 1.4) {
  const out = [], P = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

/**
 * 建地。返回：
 *   group（地形 + 水面）、material（地形材质：洞府的草皮屋顶也用它，颜色按世界坐标取，接得上）、
 *   holes[]（每户的位置、朝向、尺寸、台地高度）、paths[]（采样点与高度）、lane（主路，给马车用）、
 *   groundY(x, z)、groundNormal(x, z, out)、nearestPath(x, z, out)、pathSdf(x, z)、grassColor(x, z, out)、meadow(x, z)、
 *   uniforms（uTime 等）、stats。
 */
export function buildLand({ step = null } = {}) {
  const t0 = performance.now();
  // ---------- 洞府的位置、朝向、台地、土包
  const holes = HOLE_DEFS.map(([x, z, o], i) => {
    const gx = (natural(x + 1.5, z) - natural(x - 1.5, z)) / 3, gz = (natural(x, z + 1.5) - natural(x, z - 1.5)) / 3;
    const face = o.face !== undefined ? o.face : Math.atan2(-gx, -gz);
    const fx = Math.sin(face), fz = Math.cos(face), rx = Math.cos(face), rz = -Math.sin(face);
    const front = o.front || 3.4, W = o.W, H = o.H;
    const level = natural(x + fx * front * 0.45, z + fz * front * 0.45);
    const back = 0.42 * W + 0.6, cx = x - fx * back, cz = z - fz * back;
    return { i, name: o.name || 'hole' + i, x, z, face, fx, fz, rx, rz, W, H, front, level, gate: o.gate || 0, depth: back + 1.0,
      mound: { x: cx, z: cz, A: Math.max(0, level + H + 0.75 - natural(cx, cz)), rd: 0.5 * W + 1.5, rl: 0.62 * W + 1.2 } };
  });
  const base = (x, z) => {
    let y = natural(x, z);
    for (let i = 0; i < holes.length; i++) {
      const h = holes[i], m = h.mound, dx = x - m.x, dz = z - m.z;
      if (m.A <= 0 || Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
      const a = (dx * h.fx + dz * h.fz) / m.rd, b = (dx * h.rx + dz * h.rz) / m.rl;
      y += m.A * Math.exp(-(a * a + b * b));
    }
    return y;
  };

  // ---------- 路：采样、定高度、建空间索引
  const paths = [];
  const addPath = (kind, pts) => {
    const K = KIND[kind], s = spline(pts), lv = s.map((p) => base(p[0], p[1]));
    for (let k = 0; k < K.smoothN; k++) for (let i = 1; i < lv.length - 1; i++) lv[i] = (lv[i - 1] + 2 * lv[i] + lv[i + 1]) / 4;
    // 袋底洞前沿坡向东爬升，台阶脚下有一小段平路。
    if (kind === 'lane') s.forEach(([x,z],i) => {
      if (x>85 && z>85) lv[i] -= 1.17*smooth(208,240,x+z)*(1-smooth(246,279,x+z));
      if (z < -46) lv[i] = lerp(lv[i], 27.64 + Math.max(-16, Math.min(0, x + 6)) * .104,
        smooth(-52, -25, x) * (1 - smooth(-3, 14, x)));
    });
    const len = [0]; for (let i = 1; i < s.length; i++) len.push(len[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
    const p = { kind, ...K, s, lv, len, id: paths.length };
    paths.push(p); return p;
  };
  for (const d of PATH_DEFS) addPath(d.kind, d.pts);
  // 每户的院门接一条小径到最近的路上
  for (const h of holes) {
    const gx = h.x + h.fx * (h.front + 0.5) + h.rx * h.gate, gz = h.z + h.fz * (h.front + 0.5) + h.rz * h.gate;
    h.gateX = gx; h.gateZ = gz;
    let best = 1e9, q = null;
    for (const p of paths) { if (p.kind === 'link') continue; for (const s of p.s) {
      // 支路在路堑外接入，避免横穿两侧挡土墙。
      if (p.kind === 'lane' && s[0] > 94 && s[0] < 125 && s[1] > 90) continue;
      const d = Math.hypot(s[0] - gx, s[1] - gz);
      if (d < best) { best = d; q = s; }
    } }
    if (h.i === 0) {
      h.link = addPath('link', [[-8, -60], [-7.7, -58.4], [-6.1, -56.3], [gx, gz], [gx, -51.5]]);
      continue;
    }
    if (q && best > 1.2 && best < 70) {
      const out = Math.min(3.5, best * 0.4);
      h.link = addPath('link', [[gx - h.fx * 0.6, gz - h.fz * 0.6], [gx + h.fx * out, gz + h.fz * out], [(gx + h.fx * out + q[0]) / 2, (gz + h.fz * out + q[1]) / 2], q]);
    }
  }
  const G = 6, GW = 256, cells = new Map();
  const segs = [];   // 每段：x0 z0 x1 z1 l0 l1（高度）path
  for (const p of paths) for (let i = 0; i < p.s.length - 1; i++) {
    const a = p.s[i], b = p.s[i + 1], id = segs.length, reach = p.hw + p.margin + 0.6;
    segs.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], l0: p.lv[i], l1: p.lv[i + 1], p });
    const i0 = Math.floor((Math.min(a[0], b[0]) - reach) / G), i1 = Math.floor((Math.max(a[0], b[0]) + reach) / G), j0 = Math.floor((Math.min(a[1], b[1]) - reach) / G), j1 = Math.floor((Math.max(a[1], b[1]) + reach) / G);
    for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) { const key = (ii + 512) + (j + 512) * 1024; let c = cells.get(key); if (!c) cells.set(key, c = []); c.push(id); }
  }
  /** 最近的路。写进 out：{ d 到中线的距离, level, hw, margin, bench, kind }；附近没有路返回 false。 */
  const nearestPath = (x, z, out, kind = null) => {
    const c = cells.get((Math.floor(x / G) + 512) + (Math.floor(z / G) + 512) * 1024);
    if (!c) return false;
    let best = 1e9, found = false;
    for (let k = 0; k < c.length; k++) {
      const s = segs[c[k]]; if (kind && s.p.kind !== kind) continue;
      const dx = s.x1 - s.x0, dz = s.z1 - s.z0;
      const t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t), e = d - s.p.hw;
      if (e < best) { best = e; out.d = d; out.level = s.l0 + (s.l1 - s.l0) * t; out.hw = s.p.hw; out.margin = s.p.margin; out.bench = s.p.bench; out.kind = s.p.kind; found = true; }
    }
    return found;
  };
  const _np = {};
  /** 路的有向距离编码：0.5 是路边，越靠中线越大（主路中线约 0.82，小径约 0.6），离路 2 米以外是 0。 */
  const pathSdf = (x, z) => (nearestPath(x, z, _np) ? clamp(0.5 + (_np.hw - _np.d) / 4) : 0);

  /** 成形后的地面高度（解析式，慢；一般用下面烘好的 groundY）。 */
  const shaped = (x, z) => {
    let y = base(x, z);
    if (nearestPath(x, z, _np)) { const w = (1 - smooth(_np.hw, _np.hw + _np.margin, _np.d)) * _np.bench; if (w > 0) y = lerp(y, _np.level, w); }
    // 村口的路切入草坡，两侧石墙上是宽而略有起伏的路肩。
    if (x>84 && z>86 && x<129 && z<130 && nearestPath(x,z,_np) && _np.kind==='lane') {
      const d = _np.d;
      const envelope = smooth(191,208,x+z)*(1-smooth(232,246,x+z));
      const crest = 1.89 + .31 * Math.sin(.54*x-.13*z) + .25 * Math.sin(.57*z);
      y += crest * smooth(2.03,2.94,d) * (1-smooth(3,8,d)) * envelope;
    }
    for (let i = 0; i < holes.length; i++) {
      const h = holes[i], dx = x - h.x, dz = z - h.z;
      if (Math.abs(dx) > 24 || Math.abs(dz) > 24) continue;
      const a = dx * h.fx + dz * h.fz, b = Math.abs(dx * h.rx + dz * h.rz), hw = h.W / 2 + 0.9;
      if (i === 0) {
        const rise = smooth(2.15,8.85,a);
        const ramp = lerp(h.level,27.64 + Math.min(0,x+6)*.104,rise);
        y = lerp(y,ramp,smooth(-1.6,-1,a)*(1-smooth(8.7,9.5,a))*(1-smooth(hw-1,hw+3,b)));
        continue;
      }
      const w = smooth(-1.6, -1.0, a) * (1 - smooth(h.front, h.front + 2.6, a)) * (1 - smooth(hw, hw + 2.2, b));
      if (w > 0) y = lerp(y, h.level, w);
    }
    return y;
  };

  // ---------- 地形网格：中间 ±240 米是均匀细格，往外格距按等比放大
  const K = 44, RATIO = 1.17, axis = [];
  { const out = []; let s = CELL, c = HALF; for (let k = 0; k < K; k++) { s *= RATIO; c += s; out.push(c); }
    for (let k = K - 1; k >= 0; k--) axis.push(-out[k]);
    for (let i = 0; i < N; i++) axis.push(-HALF + i * CELL);
    for (let k = 0; k < K; k++) axis.push(out[k]); }
  const M = axis.length, pos = new Float32Array(M * M * 3), nor = new Float32Array(M * M * 3), Hg = new Float32Array(N * N);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = axis[i], z = axis[j], y = shaped(x, z), o = (j * M + i) * 3;
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    if (i >= K && i < K + N && j >= K && j < K + N) Hg[(j - K) * N + (i - K)] = y;
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(M - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(M - 1, j + 1);
    const nx = -(pos[(j * M + i1) * 3 + 1] - pos[(j * M + i0) * 3 + 1]) / (axis[i1] - axis[i0]), nz = -(pos[(j1 * M + i) * 3 + 1] - pos[(j0 * M + i) * 3 + 1]) / (axis[j1] - axis[j0]);
    const l = Math.hypot(nx, 1, nz), o = (j * M + i) * 3; nor[o] = nx / l; nor[o + 1] = 1 / l; nor[o + 2] = nz / l;
  }
  const idx = new Uint32Array((M - 1) * (M - 1) * 6);
  for (let j = 0, o = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();

  /** 地面高度（细格内是烘好的网格双线性插值）。 */
  const groundY = (x, z) => {
    const u = (x + HALF) / CELL, v = (z + HALF) / CELL;
    if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return shaped(x, z);
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, o = j * N + i;
    return (Hg[o] * (1 - fu) + Hg[o + 1] * fu) * (1 - fv) + (Hg[o + N] * (1 - fu) + Hg[o + N + 1] * fu) * fv;
  };
  const groundNormal = (x, z, out) => { const e = 0.8, nx = groundY(x - e, z) - groundY(x + e, z), nz = groundY(x, z - e) - groundY(x, z + e), l = Math.hypot(nx, 2 * e, nz); out.x = nx / l; out.y = 2 * e / l; out.z = nz / l; return out; };

  // ---------- 地表的颜色
  const C = (hex) => new THREE.Color(hex);
  const cDeep = C(0x465728), cMid = C(0x647836), cSun = C(0x89944f), cDry = C(0xa29d62), cTmp = new THREE.Color();
  /** 草长得多高、多野：0 = 啃短的草场，1 = 没人管的深草。 */
  const grazed = (x, z) => { let g = 0; for (const p of PASTURES) { const d = Math.hypot(x - p[0], z - p[1]); if (d < p[2] + 6) g = Math.max(g, 1 - smooth(p[2], p[2] + 6, d)); } return g; };
  const meadow = (x, z) => clamp((nC.fbm(x / 34 + 5, z / 34 + 9, 3) - 0.3) * 2.5);   // 放羊的地方草也是高的（电影里羊的腿埋在草里）；不长灌木、杂草由 flora 按 grazed 判断
  /** 那一点草的颜色（线性空间）。 */
  const grassColor = (x, z, out) => {
    const a = nA.fbm(x / 58 + 20, z / 58 + 3, 3), b = nC.fbm(x / 11 + 1, z / 11 + 6, 3), m = meadow(x, z);
    out.copy(cDeep).lerp(cMid, smooth(0.25, 0.6, a + (b - 0.5) * 0.5));
    out.lerp(cSun, smooth(0.45, 0.85, b * 0.6 + a * 0.5) * 0.85);
    out.lerp(cDry, smooth(0.55, 1.0, m) * 0.35 * b);
    const rho = pondRho(x, z); if (rho < 1.7) out.lerp(cDeep, (1 - smooth(0.9, 1.7, rho)) * 0.6);
    return out;
  };
  /** 门前踩秃的地（0..0.75）。 */
  const wearAt = (x, z) => {
    let wear = 0;
    for (let k = 0; k < holes.length; k++) {
      const h = holes[k], dx = x - h.x, dz = z - h.z;
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue;
      const a = dx * h.fx + dz * h.fz, b = Math.abs(dx * h.rx + dz * h.rz);
      wear = Math.max(wear, smooth(-0.6, 0.1, a) * (1 - smooth(1.2, 2.6, a)) * (1 - smooth(h.W / 2 - 1.2, h.W / 2 + 0.2, b)) * 0.75);
    }
    return wear;
  };
  if (step) step('land: ground map');
  const GS = 2048, gcol = new Uint8Array(GS * GS * 4), gmask = new Uint8Array(GS * GS * 4);
  const lin2s = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  for (let j = 0; j < GS; j++) for (let i = 0; i < GS; i++) {
    const x = (i + 0.5) / GS * SIZE - HALF, z = (j + 0.5) / GS * SIZE - HALF, o = (j * GS + i) * 4;
    grassColor(x, z, cTmp);
    gcol[o] = lin2s(cTmp.r); gcol[o + 1] = lin2s(cTmp.g); gcol[o + 2] = lin2s(cTmp.b); gcol[o + 3] = 255;
    gmask[o] = Math.round(pathSdf(x, z) * 255);
    gmask[o + 1] = Math.round(wearAt(x, z) * 255);
    const rho = pondRho(x, z);
    gmask[o + 2] = rho < 1.25 ? Math.round(255 * (1 - smooth(WATER_Y + 0.05, WATER_Y + 0.5, groundY(x, z)))) : 0;
    // 草坡上大块云影；遮住直射光，保留天空的漫射光。
    gmask[o + 3] = Math.round(255*(.51+.49*smooth(.32,.62,nA.fbm(x/39+5,z/32+8,3))));
  }
  const mkTex = (data, srgb) => { const t = new THREE.DataTexture(data, GS, GS, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const groundTex = mkTex(gcol, true), maskTex = mkTex(gmask, false);
  // 细节噪声（可平铺）：R 细碎的明暗，G 另一套
  const DS = 512, dd = new Uint8Array(DS * DS * 4);
  for (let j = 0; j < DS; j++) for (let i = 0; i < DS; i++) {
    const o = (j * DS + i) * 4;
    dd[o] = 255 * clamp(nB.tfbm(i / 16, j / 16, 32, 5) * 1.5 - 0.25); dd[o + 1] = 255 * clamp(nC.tfbm(i / 40, j / 40, 12, 5) * 1.5 - 0.25); dd[o + 2] = 255 * nA.tfbm(i / 4, j / 4, 128, 2); dd[o + 3] = 255;
  }
  const detailTex = new THREE.DataTexture(dd, DS, DS, THREE.RGBAFormat); detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping; detailTex.generateMipmaps = true; detailTex.minFilter = THREE.LinearMipmapLinearFilter; detailTex.magFilter = THREE.LinearFilter; detailTex.anisotropy = 8; detailTex.needsUpdate = true;

  const uniforms = { uGround: { value: groundTex }, uMask: { value: maskTex }, uDetail: { value: detailTex }, uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; varying vec3 vWn; uniform sampler2D uGround; uniform sampler2D uMask; uniform sampler2D uDetail;`)
      .replace('#include <map_fragment>', `
      {
        vec2 guv = vWp.xz / ${SIZE.toFixed(1)} + 0.5;
        vec3 grass = texture2D(uGround, guv).rgb;
        vec4 mk = texture2D(uMask, guv);
        // 细节噪声取两次（第二次转一个角度、换一个比例），再用一张大尺度的图在两者之间渐变，看不出 3 米一循环
        vec4 d1a = texture2D(uDetail, vWp.xz * 0.31), d1b = texture2D(uDetail, mat2(0.8, -0.6, 0.6, 0.8) * vWp.xz * 0.23 + 0.53);
        vec4 d1 = mix(d1a, d1b, smoothstep(0.3, 0.7, texture2D(uDetail, vWp.xz * 0.011 + 0.2).g));
        // 陡坡上从上往下投的细节会被拉成竖条：按法线把侧面两个方向的投影混进来
        vec3 tw = pow(abs(normalize(vWn)), vec3(4.0)); tw /= tw.x + tw.y + tw.z;
        if (tw.y < 0.97) d1 = d1 * tw.y + texture2D(uDetail, vWp.xy * 0.31 + 0.17) * tw.z + texture2D(uDetail, vWp.zy * 0.31 + 0.71) * tw.x;
        vec4 d2 = texture2D(uDetail, vWp.xz * 0.043 + 0.37);
        vec4 d3 = texture2D(uDetail, vWp.xz * 0.0061 + 0.11);
        float far = smoothstep(${(HALF - 34).toFixed(1)}, ${(HALF - 3).toFixed(1)}, max(abs(vWp.x), abs(vWp.z)));
        vec3 farGrass = mix(vec3(0.045, 0.085, 0.025), vec3(0.135, 0.190, 0.060), smoothstep(0.25, 0.75, d3.g * 0.7 + d2.g * 0.3));
        grass = mix(grass, farGrass, far);
        grass *= mix(0.72, 1.2, d1.r * 0.55 + d2.g * 0.45);
        grass *= mix(0.67, 1.0, smoothstep(20.0, 120.0, length(vViewPosition)));   // 近处地面在高草底下，是暗的
        grass *= mix(1.0, mix(0.72, 1.16, d2.r), smoothstep(60.0, 160.0, length(vViewPosition)));   // 中远处：一丛丛高草的明暗
        float sdf = mk.r + (d1.g - 0.5) * 0.11;
        float edge = smoothstep(0.47, 0.53, sdf) * (1.0 - far);
        float strip = smoothstep(0.745, 0.775, sdf + (d1.r - 0.5) * 0.06);
        vec3 dirt = vec3(0.245, 0.204, 0.154) * mix(0.72, 1.22, d1.r) * mix(0.85, 1.1, d2.r);
        // 车辙和墙根留湿土，背阴的路面不泛白。
        float rut = 1.0-smoothstep(.0,.09,abs(mk.r-.638));
        dirt *= .93 - .16*rut + .17*d1.b;
        dirt *= 1.0-.53*smoothstep(91.0,102.0,vWp.z)*(1.0-smoothstep(.49,.6,mk.r));
        float amt = max(edge * (1.0 - 0.22 * strip), mk.g * (0.25 + 0.9 * d1.g) * (1.0 - far));
        vec3 col = mix(grass, dirt, clamp(amt, 0.0, 1.0));
        col = mix(col, vec3(0.085, 0.075, 0.050), mk.b * (1.0 - far));
        diffuseColor.rgb = col * mix(1.,mk.a,1.-far);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 p = vWp.xz;
        float h0 = texture2D(uDetail, p * 0.31).r, hx = texture2D(uDetail, (p + vec2(0.07, 0.0)) * 0.31).r, hz = texture2D(uDetail, (p + vec2(0.0, 0.07)) * 0.31).r;
        float g0 = texture2D(uDetail, p * 0.043 + 0.37).g, gx = texture2D(uDetail, (p + vec2(0.6, 0.0)) * 0.043 + 0.37).g, gz = texture2D(uDetail, (p + vec2(0.0, 0.6)) * 0.043 + 0.37).g;
        vec3 wn = vec3((h0 - hx) * 0.55 + (g0 - gx) * 0.6, 0.0, (h0 - hz) * 0.55 + (g0 - gz) * 0.6);   // 太强的话，太阳低时草缝里的地面是一道道刷痕
        float fade = 1.0 - smoothstep(50.0, 260.0, length(vViewPosition));
        normal = normalize(normal + (viewMatrix * vec4(wn, 0.0)).xyz * fade);
      }`);
  };

  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'terrain';
  const group = new THREE.Group(); group.add(mesh);

  // ---------- 水面
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.030, 0.050, 0.040), roughness: 0.08, metalness: 0.0, envMapIntensity: 1.0 }));
  water.scale.set(POND.rx * 1.3, 1, POND.rz * 1.3); water.rotation.y = -POND.rot; water.position.set(POND.x, WATER_Y, POND.z); water.receiveShadow = true; water.name = 'water';
  group.add(water);

  const lane = paths[0];
  /** 主路上里程 l 处的位置和朝向。 */
  const lanePoint = (l, out = {}) => {
    const L = lane.len; l = clamp(l, 0, L[L.length - 1] - 0.01);
    let i = 0, j = L.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (L[m] <= l) i = m; else j = m; }
    const t = (l - L[i]) / (L[i + 1] - L[i]), a = lane.s[i], b = lane.s[i + 1];
    out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.y = groundY(out.x, out.z); out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return out;
  };

  return { group, mesh, water, material, uniforms, holes, paths, lane, lanePoint, natural, groundY, groundNormal, nearestPath, pathSdf, wearAt, grassColor, meadow, grazed,
    stats: { ms: Math.round(performance.now() - t0), verts: M * M, tris: idx.length / 3 } };
}
