// Rivendell 的人物（与场景无关）：按参数生成的人形——体型、服装的体块、骨架、姿势、蒙皮合批、动作用的小工具。
// 图三的比尔博（近景档）和图二的一行 15 人（中景档）用同一套代码，只是格子粗细和零件多少不同。
//
// 做法（每一步都在载入时现算，不用外部模型和动作数据）：
//   1. 身体是"隐式曲面"：一批沿骨架摆放的圆台 / 压扁的球（带符号距离），用平滑并集融成一个连贯的体，没有零件之间的缝。
//      衣服是另外几层同样的体（比身体鼓出一圈、在下摆处切开、里面掏空），一层一个网格，所以下摆、袖口、领口是真的边。
//   2. 取等值面：稀疏的两级格子（先按 4×4×4 的块看块心离表面多远，只在表面附近的块里逐点求值）+ naive surface nets
//      （每个跨表面的格子放一个顶点、每条跨表面的格边出一个四边形），得到均匀、光滑的网格。
//   3. 蒙皮权重直接来自同一批体块：每个体块属于一根骨，顶点到各体块的距离经指数衰减后就是权重（关节处自然过渡）。
//      绑定姿势是 A 字站姿（手臂外展 40°、两腿略分），这样手臂和躯干、两腿之间不会被平滑并集粘在一起。
//   4. 姿势是纯函数：骨盆、脊柱、头用局部转角；手臂给方向或给腕的目标点（两段骨的解析逆解）；
//      腿永远是逆解——前脚掌钉在给定的落脚点上，骨盆怎么动脚都不滑。骨骼矩阵由这里直接写进 Skeleton 的贴图。
//   5. 合批：一组人的网格并成一个 SkinnedMesh、共用一副拼起来的骨架（每人 NB 根），一次绘制（加阴影那一遍共两次）。
//
// 人自身的坐标：米，y 向上，脸朝 +z，左手侧是 +x，原点在两脚之间的地面。
// 转角约定（弧度）：yaw 向左转为正，pitch 前俯为正（抬头 / 后仰为负），roll 向右歪为正。
// 导出见各段的注释；用法看 garden/figures.js（近景）和 arrival/figures.js（中景）。
import * as THREE from 'three';

const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function hash3(i, j, k) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** 三维值噪声（0..1），确定的。 */
export function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash3(i, j, k), hash3(i + 1, j, k), u), l(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v),
    l(l(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), l(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w);
}
/** 固定种子的随机数（0..1）。 */
export function seeded(seed) { let s = (seed * 2654435761 + 1013904223) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// =====================================================================================================
// 一、骨架
// =====================================================================================================

/** 每个人的骨头（编号）。prop / prop2 是手里或背上的硬东西，矩阵由姿势直接给。 */
export const B = {
  pelvis: 0, spine: 1, chest: 2, neck: 3, head: 4,
  armL: 5, foreL: 6, handL: 7, armR: 8, foreR: 9, handR: 10,
  thighL: 11, calfL: 12, footL: 13, thighR: 14, calfR: 15, footR: 16,
  skirt: 17, cloak: 18, beard: 19, prop: 20, fingL: 21, fingR: 22, toesL: 23, toesR: 24, prop2: 25,
};
export const NB = 26;
const ARM = { 1: [B.armL, B.foreL, B.handL, B.fingL], [-1]: [B.armR, B.foreR, B.handR, B.fingR] };
const LEG = { 1: [B.thighL, B.calfL, B.footL, B.toesL], [-1]: [B.thighR, B.calfR, B.footR, B.toesR] };
export const arm = (s) => ARM[s], leg = (s) => LEG[s];

/** 体型（都是身高的倍数；depth 是躯干厚 / 宽，limb 是四肢粗细的倍数）。 */
export const KINDS = {
  human: { head: 0.130, neck: 0.045, leg: 0.530, sh: 0.115, hip: 0.050, arm: 0.335, hand: 0.105, foot: 0.150, ankle: 0.042, chest: 0.088, waist: 0.074, hips: 0.090, depth: 0.70, limb: 1.0 },
  wizard: { head: 0.122, neck: 0.045, leg: 0.535, sh: 0.108, hip: 0.048, arm: 0.335, hand: 0.105, foot: 0.150, ankle: 0.042, chest: 0.080, waist: 0.070, hips: 0.082, depth: 0.70, limb: 0.92 },
  hobbit: { head: 0.172, neck: 0.034, leg: 0.470, sh: 0.122, hip: 0.058, arm: 0.335, hand: 0.108, foot: 0.185, ankle: 0.046, chest: 0.100, waist: 0.094, hips: 0.104, depth: 0.76, limb: 1.12 },
  dwarf: { head: 0.200, neck: 0.018, leg: 0.400, sh: 0.160, hip: 0.075, arm: 0.365, hand: 0.125, foot: 0.180, ankle: 0.050, chest: 0.140, waist: 0.132, hips: 0.135, depth: 0.82, limb: 1.45 },
};
const ARM_A = 40 * D2R, LEG_A = 5 * D2R;

/**
 * 一副骨架（绑定姿势：A 字站姿）。kind：KINDS 的名字；H：头顶（不算头发、帽子）离地的高度；o：盖掉体型表里的同名项（仍是身高的倍数）。
 * 返回 rig：{ H, P（各尺寸，米）, J[骨] 关节的绑定位置, dir[骨] 肢体的绑定方向, 各段长度, hipY / chinY / shY / T（躯干长）, R（四肢半径） }。
 */
export function makeRig(kind, H, o = {}) {
  const k = { ...KINDS[kind], ...o }, P = {};
  for (const key of Object.keys(k)) P[key] = (key === 'depth' || key === 'limb') ? k[key] : k[key] * H;
  const hipY = P.leg, chinY = H - P.head, shY = chinY - P.neck, T = shY - hipY, L = P.limb;
  const J = Array.from({ length: NB }, () => [0, 0, 0]), dir = Array.from({ length: NB }, () => [0, -1, 0]);
  J[B.pelvis] = [0, hipY + 0.10 * T, 0];
  J[B.spine] = [0, hipY + 0.34 * T, 0];
  J[B.chest] = [0, hipY + 0.62 * T, 0];
  J[B.neck] = [0, shY + 0.02 * T, -0.012 * H];
  J[B.head] = [0, chinY + 0.30 * P.head, -0.05 * P.head];
  J[B.skirt] = [0, hipY + 0.05 * T, 0];
  J[B.cloak] = [0, shY - 0.10 * T, -P.chest * P.depth];
  J[B.beard] = [0, chinY + 0.10 * P.head, 0.28 * P.head];
  const ua = P.arm * 0.52, fa = P.arm * 0.48, legLen = (hipY - P.ankle) / Math.cos(LEG_A), th = legLen * 0.51, cf = legLen * 0.49;
  for (const s of [1, -1]) {
    const [a, f, h, g] = ARM[s], [t, c, ft, to] = LEG[s];
    const d = [s * Math.sin(ARM_A), -Math.cos(ARM_A), 0], ld = [s * Math.sin(LEG_A), -Math.cos(LEG_A), 0];
    J[a] = [s * P.sh, shY - 0.05 * T, 0];
    J[f] = add(J[a], d, ua); J[h] = add(J[f], d, fa); J[g] = add(J[h], d, 0.47 * P.hand);
    dir[a] = d; dir[f] = d; dir[h] = d; dir[g] = d;
    J[t] = [s * P.hip, hipY, 0];
    J[c] = add(J[t], ld, th); J[ft] = add(J[t], ld, legLen); J[to] = [J[ft][0], 0.075 * P.foot, 0.50 * P.foot];
    dir[t] = ld; dir[c] = ld;
  }
  const R = {
    thigh: [0.052 * H * L, 0.036 * H * L], calf: [0.034 * H * L, 0.022 * H * L], calfBulge: 0.036 * H * L,
    upper: [0.029 * H * L, 0.024 * H * L], fore: [0.024 * H * L, 0.0175 * H * L], neck: 0.031 * H * Math.sqrt(L),
  };
  return { kind, H, P, J, dir, ua, fa, th, cf, legLen, hipY, chinY, shY, T, R, armA: ARM_A };
}

// =====================================================================================================
// 二、体块（带符号距离）与取等值面
// =====================================================================================================
// 体块 prim：{ a: [x, y, z], b: [x, y, z]（没有就是球）, r: 半径 或 [a 端, b 端],
//             flat: [nx, ny, nz, f] 或两条这样的（沿 n 方向的厚度乘 f：压扁 / 拉长，n 之间应互相垂直）,
//             bone: 骨编号, bone2 + ramp: [h0, h1]（沿 a→b 从 bone 过渡到 bone2）, col: 线性 [r, g, b],
//             cut: 只留这个高度以上的部分（下摆切平）,
//             k: 这一块的融合宽度（米，缺省用层的 k）, kw: 蒙皮权重的过渡宽度（缺省用层的 kw）, occ: false = 不参与环境遮蔽 }
const STR = 26;
let _h = 0;   // primDist 顺带算出的：最近点在 a→b 上的位置（0..1）

function compile(list, defK, defKw) {
  const n = list.length, D = new Float64Array(n * STR), bone = new Int16Array(n * 2), ramp = new Float32Array(n * 2), col = new Float32Array(n * 3), kw = new Float32Array(n);
  list.forEach((p, i) => {
    const o = i * STR;
    let r1 = Array.isArray(p.r) ? p.r[0] : p.r, r2 = Array.isArray(p.r) ? p.r[1] : p.r, a = p.a, ba = p.b ? [p.b[0] - a[0], p.b[1] - a[1], p.b[2] - a[2]] : null;
    const flats = p.flat ? (Array.isArray(p.flat[0]) ? p.flat : [p.flat]) : [];
    flats.slice(0, 2).forEach((f, q) => {
      const nn = norm(f), oo = o + 13 + q * 5;
      D[oo] = nn[0]; D[oo + 1] = nn[1]; D[oo + 2] = nn[2]; D[oo + 3] = 1 / f[3] - 1; D[oo + 4] = 1 / (f[3] * f[3]) - 1;
      if (ba) { const t = (ba[0] * nn[0] + ba[1] * nn[1] + ba[2] * nn[2]) * D[oo + 3]; ba = [ba[0] + nn[0] * t, ba[1] + nn[1] * t, ba[2] + nn[2] * t]; }
    });
    D[o + 24] = Math.min(2, flats.length);
    let type = 0;
    if (ba) {
      const l2 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2], rr = r1 - r2, a2 = l2 - rr * rr;
      if (a2 > 1e-10) { type = 1; D[o + 4] = ba[0]; D[o + 5] = ba[1]; D[o + 6] = ba[2]; D[o + 9] = l2; D[o + 10] = rr; D[o + 11] = a2; D[o + 12] = 1 / l2; }
      else if (r2 > r1) { a = p.b; r1 = r2; }
    }
    D[o + 25] = p.cut ?? -1e9;
    D[o] = type; D[o + 1] = a[0]; D[o + 2] = a[1]; D[o + 3] = a[2]; D[o + 7] = r1; D[o + 8] = r2; D[o + 23] = p.k ?? defK;
    bone[i * 2] = p.bone ?? 0; bone[i * 2 + 1] = p.bone2 ?? -1;
    ramp[i * 2] = p.ramp ? p.ramp[0] : 0; ramp[i * 2 + 1] = p.ramp ? p.ramp[1] : 1;
    const c = p.col || [0.5, 0.5, 0.5]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    kw[i] = p.kw ?? defKw;
  });
  return { n, D, bone, ramp, col, kw };
}

function primDist(D, o, x, y, z) {
  let px = x - D[o + 1], py = y - D[o + 2], pz = z - D[o + 3];
  const fl = D[o + 24];
  if (fl > 0) {
    let t = (px * D[o + 13] + py * D[o + 14] + pz * D[o + 15]) * D[o + 16];
    px += D[o + 13] * t; py += D[o + 14] * t; pz += D[o + 15] * t;
    if (fl > 1) { t = (px * D[o + 18] + py * D[o + 19] + pz * D[o + 20]) * D[o + 21]; px += D[o + 18] * t; py += D[o + 19] * t; pz += D[o + 20] * t; }
  }
  let ds, gx = px, gy = py, gz = pz;
  if (D[o] === 0) { ds = Math.sqrt(px * px + py * py + pz * pz) - D[o + 7]; _h = 0; }
  else {
    const bx = D[o + 4], by = D[o + 5], bz = D[o + 6], l2 = D[o + 9], rr = D[o + 10], a2 = D[o + 11], il2 = D[o + 12];
    const yy = px * bx + py * by + pz * bz, zz = yy - l2;
    const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) ds = Math.sqrt(x2 + z2) * il2 - D[o + 8];
    else if (Math.sign(yy) * a2 * y2 < k) ds = Math.sqrt(x2 + y2) * il2 - D[o + 7];
    else ds = (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - D[o + 7];
    let h = yy * il2; h = h < 0 ? 0 : h > 1 ? 1 : h; _h = h;
    gx = px - bx * h; gy = py - by * h; gz = pz - bz * h;
  }
  if (fl > 0) {
    // 压扁之后的距离按梯度的长度修正（一阶近似）：表面附近是对的，远处略有出入
    const gg = gx * gx + gy * gy + gz * gz;
    if (gg > 1e-14) {
      let t = gx * D[o + 13] + gy * D[o + 14] + gz * D[o + 15], s = t * t * D[o + 17];
      if (fl > 1) { t = gx * D[o + 18] + gy * D[o + 19] + gz * D[o + 20]; s += t * t * D[o + 22]; }
      ds /= Math.sqrt(Math.max(0.05, 1 + s / gg));
    }
  }
  const cut = D[o + 25] - y;   // cut: only the part above this height is kept (flat hems)
  return cut > ds ? cut : ds;
}
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

/** 网格的收集器：几层、几个人的顶点都往里放，最后 toGeometry()。 */
export class Sink {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.si = []; this.sw = []; this.idx = []; }
  get count() { return this.pos.length / 3; }
  get triangles() { return this.idx.length / 3; }
  /** 放一个现成的几何体（硬的道具：武器、帽檐……）：全部顶点跟一根骨，一个颜色。 */
  addRigid(geo, bone, col, boneOffset = 0, matrix = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array, nn = g.attributes.normal.array, base = this.count, n = g.attributes.position.count;
    for (let i = 0; i < n; i++) {
      this.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); this.nor.push(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]);
      this.col.push(col[0], col[1], col[2]); this.si.push(bone + boneOffset, 0, 0, 0); this.sw.push(1, 0, 0, 0); this.idx.push(base + i);
    }
  }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}

/**
 * 环境遮蔽用的粗距离场：把一个人所有层的体块（occ !== false 的）取硬的最小值，存在一张粗格子上。
 * 返回 ao(x, y, z, nx, ny, nz) → 0.3..1：沿法线往外走几步，看离别的体块有多近（腋下、下摆里面、颈窝会暗下来）。
 */
export function makeOccluder(prims, cell, scale = 1) {
  const list = prims.filter((p) => p.occ !== false), P = compile(list, 0.01, 0.01), n = P.n;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of list) { const r = Math.max(...[p.r].flat()) + cell * 2; for (const e of [p.a, p.b || p.a]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], e[i] - r); hi[i] = Math.max(hi[i], e[i] + r); } }
  const nn = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1), g = new Float32Array(nn[0] * nn[1] * nn[2]);
  // 分块：4×4×4 格一块。块心离表面比"半个对角线 + 遮蔽查得到的最远距离"还远，整块都不会遮到任何东西，直接填一个够大的值；
  // 否则只在"块心处的距离比最近的那块多不到一个对角线"的体块里取最小值（别的体块在这一块里不可能是最近的）。求值次数省一大半，结果不变。
  const far = 0.12 * scale, BK = 4, hd = cell * BK * 0.866, dc = new Float64Array(n), cand = new Int32Array(n);
  for (let k0 = 0; k0 < nn[2]; k0 += BK) for (let j0 = 0; j0 < nn[1]; j0 += BK) for (let i0 = 0; i0 < nn[0]; i0 += BK) {
    const i1 = Math.min(nn[0], i0 + BK), j1 = Math.min(nn[1], j0 + BK), k1 = Math.min(nn[2], k0 + BK);
    const cx = lo[0] + (i0 + (i1 - i0 - 1) / 2) * cell, cy = lo[1] + (j0 + (j1 - j0 - 1) / 2) * cell, cz = lo[2] + (k0 + (k1 - k0 - 1) / 2) * cell;
    let d0 = 1e9; for (let c = 0; c < n; c++) { dc[c] = primDist(P.D, c * STR, cx, cy, cz); if (dc[c] < d0) d0 = dc[c]; }
    const skip = d0 > hd + far + 0.02;
    let m = 0; if (!skip) for (let c = 0; c < n; c++) if (dc[c] < d0 + 2.2 * hd) cand[m++] = c;
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      let d = d0 - hd;
      if (!skip) { const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell; d = 1e9; for (let c = 0; c < m; c++) { const v = primDist(P.D, cand[c] * STR, x, y, z); if (v < d) d = v; } }
      g[i + j * nn[0] + k * nn[0] * nn[1]] = d;
    }
  }
  const at = (x, y, z) => {
    const fx = clamp((x - lo[0]) / cell, 0, nn[0] - 1.001), fy = clamp((y - lo[1]) / cell, 0, nn[1] - 1.001), fz = clamp((z - lo[2]) / cell, 0, nn[2] - 1.001);
    const i = fx | 0, j = fy | 0, k = fz | 0, u = fx - i, v = fy - j, w = fz - k, o = i + j * nn[0] + k * nn[0] * nn[1], sx = 1, sy = nn[0], sz = nn[0] * nn[1];
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(g[o], g[o + sx], u), l(g[o + sy], g[o + sy + sx], u), v), l(l(g[o + sz], g[o + sz + sx], u), l(g[o + sz + sy], g[o + sz + sy + sx], u), v), w);
  };
  const steps = [0.02 * scale, 0.05 * scale, 0.11 * scale], wts = [0.5, 0.3, 0.2];
  return (x, y, z, nx, ny, nz) => {
    let o = 0;
    for (let s = 0; s < 3; s++) { const r = steps[s]; o += wts[s] * clamp((r - at(x + nx * r, y + ny * r, z + nz * r)) / r, 0, 1); }
    return clamp(1 - 0.85 * o, 0.3, 1);
  };
}

/**
 * 把一层体块取成网格，放进 sink。layer：
 *   prims   体块（平滑并集）        h      格子边长（米）：细节做到多细
 *   k       融合宽度（米）          kw     蒙皮权重的过渡宽度（米）      kcol 颜色的过渡宽度（缺省 h / 2：颜色之间是清楚的边）
 *   carve   要挖掉的体块（下摆里面的空腔）       kc  挖、切的圆角（米）
 *   clip    半空间 [[nx, ny, nz, d], …]：只留 n·p + d < 0 的一侧（下摆、裤脚的切口）
 *   disp(x, y, z) → 米   表面的起伏（衣褶）；dispAmp 是它的最大幅度
 *   paint(p, n, col)     逐顶点改颜色（col 是 [r, g, b]，就地改）
 * opts：boneOffset（这个人的骨在合批骨架里的起始编号）、ao（makeOccluder 返回的函数）。
 */
export function meshLayer(L, sink, { boneOffset = 0, ao = null } = {}) {
  const k0 = L.k ?? 0.01, P = compile(L.prims, k0, L.kw ?? 0.03), n = P.n, h = L.h, BS = 4;
  const C = L.carve && L.carve.length ? compile(L.carve, k0, 0.03) : null, kc = L.kc ?? h * 0.8, clips = L.clip || [];
  const amp = L.dispAmp || 0, pad = h * 2 + amp + k0 * 2;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of L.prims) { const r = Math.max(...[p.r].flat()) + pad; for (const e of [p.a, p.b || p.a]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], e[i] - r); hi[i] = Math.max(hi[i], e[i] + r); } }
  if (L.box) for (let i = 0; i < 3; i++) { lo[i] = Math.max(lo[i], L.box[0][i]); hi[i] = Math.min(hi[i], L.box[1][i]); }
  const nb = [0, 1, 2].map((i) => Math.max(1, Math.ceil((hi[i] - lo[i]) / (h * BS)))), nc = nb.map((v) => v * BS), nn = nc.map((v) => v + 1);
  const NX = nn[0], NXY = nn[0] * nn[1], CX = nc[0], CXY = nc[0] * nc[1];
  const val = new Float32Array(nn[0] * nn[1] * nn[2]).fill(NaN);
  const dist = new Float64Array(n), hpar = new Float64Array(n), all = new Int16Array(n); for (let i = 0; i < n; i++) all[i] = i;
  const Rb = h * BS * 0.866, reach = Rb * 1.5 + amp + kc * 0.3;
  const field = (x, y, z, cand, m) => {
    let dmin = 1e9;
    for (let c = 0; c < m; c++) { const i = cand[c], d = primDist(P.D, i * STR, x, y, z); dist[i] = d; hpar[i] = _h; if (d < dmin) dmin = d; }
    let s = 0, sk = 0;
    for (let c = 0; c < m; c++) { const i = cand[c], ki = P.D[i * STR + 23], e = (dist[i] - dmin) / ki; if (e < 9) { const w = Math.exp(-e); s += w; sk += w * ki; } }
    let f = dmin - (sk / s) * Math.log(s);
    if (C) for (let i = 0; i < C.n; i++) f = smax(f, -primDist(C.D, i * STR, x, y, z), kc);
    for (let i = 0; i < clips.length; i++) { const c = clips[i]; f = smax(f, c[0] * x + c[1] * y + c[2] * z + c[3], kc); }
    if (amp && f > -3 * amp - h && f < 3 * amp + h) f += L.disp(x, y, z);
    return f;
  };
  // 1. 块：块心离表面够近的才逐点求值；顺便记下这一块里可能起作用的体块
  const blocks = [], SBK = 4, Rs = Rb * SBK, reachS = Rs * 1.5 + amp + kc * 0.3;
  const reach2 = h * 1.732 * 1.35 + amp + kc * 0.3;
  const sub = new Int16Array(n);
  for (let sz = 0; sz < nb[2]; sz += SBK) for (let sy = 0; sy < nb[1]; sy += SBK) for (let sx = 0; sx < nb[0]; sx += SBK) {
    // 先看 4×4×4 块的大块：离表面远的整块跳过，近的记下可能起作用的体块，小块只在这些里找
    const fs = field(lo[0] + (sx + SBK / 2) * BS * h, lo[1] + (sy + SBK / 2) * BS * h, lo[2] + (sz + SBK / 2) * BS * h, all, n);
    if (Math.abs(fs) > reachS) continue;
    let dm = 1e9; for (let i = 0; i < n; i++) if (dist[i] < dm) dm = dist[i];
    const sl = []; for (let i = 0; i < n; i++) if (dist[i] - dm < 2.6 * Rs + 9 * P.D[i * STR + 23]) sl.push(i);
    const S = Int16Array.from(sl), ms = S.length;
    for (let bz = sz; bz < Math.min(nb[2], sz + SBK); bz++) for (let by = sy; by < Math.min(nb[1], sy + SBK); by++) for (let bx = sx; bx < Math.min(nb[0], sx + SBK); bx++) {
      const f = field(lo[0] + (bx + 0.5) * BS * h, lo[1] + (by + 0.5) * BS * h, lo[2] + (bz + 0.5) * BS * h, S, ms);
      if (Math.abs(f) > reach) continue;
      let dmin = 1e9; for (let c = 0; c < ms; c++) if (dist[S[c]] < dmin) dmin = dist[S[c]];
      const cand = []; for (let c = 0; c < ms; c++) { const i = S[c]; if (dist[i] - dmin < 2.2 * Rb + 7 * P.D[i * STR + 23]) cand.push(i); }
      const cd = Int16Array.from(cand), m = cd.length;
      // 再分成 2×2×2 格的小块：只有块心离表面不到一个小块那么远的，才把它的 27 个格点求出来
      let any = false;
      for (let c = 0; c < 8; c++) {
        const i0 = bx * BS + (c & 1) * 2, j0 = by * BS + ((c >> 1) & 1) * 2, k0b = bz * BS + (c >> 2) * 2;
        if (Math.abs(field(lo[0] + (i0 + 1) * h, lo[1] + (j0 + 1) * h, lo[2] + (k0b + 1) * h, cd, m)) > reach2) continue;
        any = true;
        let d2 = 1e9, m2 = 0; for (let e = 0; e < m; e++) if (dist[cd[e]] < d2) d2 = dist[cd[e]];
        for (let e = 0; e < m; e++) { const i = cd[e]; if (dist[i] - d2 < 3.6 * h + 4.5 * P.D[i * STR + 23]) sub[m2++] = i; }
        for (let k = k0b; k <= k0b + 2; k++) for (let j = j0; j <= j0 + 2; j++) for (let i = i0; i <= i0 + 2; i++) {
          const q = i + j * NX + k * NXY;
          if (val[q] !== val[q]) val[q] = field(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, sub, m2);
        }
      }
      if (any) blocks.push([bx, by, bz, cd]);
    }
  }
  // 2. 顶点：每个跨表面的格子一个，放在各条跨表面的格边交点的平均处
  const cellV = new Int32Array(nc[0] * nc[1] * nc[2]).fill(-1), vp = [], vb = [];
  const EA = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3], EB = [1, 3, 0, 2, 5, 7, 4, 6, 4, 5, 6, 7], cv = new Float64Array(8);
  for (let bi = 0; bi < blocks.length; bi++) {
    const [bx, by, bz] = blocks[bi];
    for (let k = bz * BS; k < bz * BS + BS; k++) for (let j = by * BS; j < by * BS + BS; j++) for (let i = bx * BS; i < bx * BS + BS; i++) {
      const q = i + j * NX + k * NXY; let mask = 0;
      let known = true;
      for (let c = 0; c < 8; c++) { const v = val[q + (c & 1) + ((c >> 1) & 1) * NX + (c >> 2) * NXY]; cv[c] = v; if (v < 0) mask |= 1 << c; else if (v !== v) known = false; }
      if (mask === 0 || mask === 255 || !known) continue;
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (let e = 0; e < 12; e++) {
        const a = EA[e], b = EB[e], va = cv[a], vbv = cv[b];
        if ((va < 0) === (vbv < 0)) continue;
        const t = va / (va - vbv);
        sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cnt++;
      }
      cellV[i + j * CX + k * CXY] = vp.length / 3;
      vp.push(lo[0] + (i + sx / cnt) * h, lo[1] + (j + sy / cnt) * h, lo[2] + (k + sz / cnt) * h); vb.push(bi);
    }
  }
  // 3. 四边形：每条跨表面的格边一个，连它周围的四个格子
  const tri = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d); };
  for (let bi = 0; bi < blocks.length; bi++) {
    const [bx, by, bz] = blocks[bi];
    for (let k = bz * BS; k < bz * BS + BS; k++) for (let j = by * BS; j < by * BS + BS; j++) for (let i = bx * BS; i < bx * BS + BS; i++) {
      const q = i + j * NX + k * NXY, c = i + j * CX + k * CXY, v0 = val[q] < 0;
      if (j > 0 && k > 0 && (val[q + 1] < 0) !== v0) quad(cellV[c], cellV[c - CX], cellV[c - CX - CXY], cellV[c - CXY], !v0);
      if (i > 0 && k > 0 && (val[q + NX] < 0) !== v0) quad(cellV[c], cellV[c - CXY], cellV[c - 1 - CXY], cellV[c - 1], !v0);
      if (i > 0 && j > 0 && (val[q + NXY] < 0) !== v0) quad(cellV[c], cellV[c - 1], cellV[c - 1 - CX], cellV[c - CX], !v0);
    }
  }
  // 4. 法线（按面积加权的面法线）
  const nv = vp.length / 3, vn = new Float64Array(nv * 3);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = vp[b] - vp[a], uy = vp[b + 1] - vp[a + 1], uz = vp[b + 2] - vp[a + 2], wx = vp[c] - vp[a], wy = vp[c + 1] - vp[a + 1], wz = vp[c + 2] - vp[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const o of [a, b, c]) { vn[o] += nx; vn[o + 1] += ny; vn[o + 2] += nz; }
  }
  // 5. 逐顶点：蒙皮权重、颜色、遮蔽
  const base = sink.count, wb = new Float64Array(NB), kcol = L.kcol ?? h * 0.5, col = [0, 0, 0], pp = [0, 0, 0], nrm = [0, 0, 0];
  for (let v = 0; v < nv; v++) {
    const x = vp[v * 3], y = vp[v * 3 + 1], z = vp[v * 3 + 2], cd = blocks[vb[v]][3], m = cd.length;
    const l = Math.hypot(vn[v * 3], vn[v * 3 + 1], vn[v * 3 + 2]) || 1; nrm[0] = vn[v * 3] / l; nrm[1] = vn[v * 3 + 1] / l; nrm[2] = vn[v * 3 + 2] / l;
    field(x, y, z, cd, m);
    let dmin = 1e9; for (let c = 0; c < m; c++) if (dist[cd[c]] < dmin) dmin = dist[cd[c]];
    wb.fill(0); col[0] = col[1] = col[2] = 0; let cs = 0;
    for (let c = 0; c < m; c++) {
      const i = cd[c], e = dist[i] - dmin, w = Math.exp(-e / P.kw[i]), wc = Math.exp(-e / kcol);
      const b2 = P.bone[i * 2 + 1];
      if (b2 >= 0) { const t = sstep(P.ramp[i * 2], P.ramp[i * 2 + 1], hpar[i]); wb[P.bone[i * 2]] += w * (1 - t); wb[b2] += w * t; } else wb[P.bone[i * 2]] += w;
      col[0] += P.col[i * 3] * wc; col[1] += P.col[i * 3 + 1] * wc; col[2] += P.col[i * 3 + 2] * wc; cs += wc;
    }
    col[0] /= cs; col[1] /= cs; col[2] /= cs;
    pp[0] = x; pp[1] = y; pp[2] = z;
    if (L.paint) L.paint(pp, nrm, col);
    if (ao) { const o = ao(x, y, z, nrm[0], nrm[1], nrm[2]); col[0] *= o; col[1] *= o; col[2] *= o; }
    // 取最大的 4 根骨
    let ws = 0; const bi = [0, 0, 0, 0], bw = [0, 0, 0, 0];
    for (let q = 0; q < 4; q++) { let best = -1, bv = 1e-4; for (let b = 0; b < NB; b++) if (wb[b] > bv) { bv = wb[b]; best = b; } if (best < 0) break; bi[q] = best; bw[q] = bv; ws += bv; wb[best] = 0; }
    if (ws === 0) { bw[0] = 1; ws = 1; bi[0] = P.bone[cd[0] * 2]; }
    sink.pos.push(x, y, z); sink.nor.push(nrm[0], nrm[1], nrm[2]); sink.col.push(col[0], col[1], col[2]);
    sink.si.push(bi[0] + boneOffset, bi[1] + boneOffset, bi[2] + boneOffset, bi[3] + boneOffset); sink.sw.push(bw[0] / ws, bw[1] / ws, bw[2] / ws, bw[3] / ws);
  }
  for (let t = 0; t < tri.length; t++) sink.idx.push(base + tri[t]);
  return { vertices: nv, triangles: tri.length / 3, blocks: blocks.length };
}

// =====================================================================================================
// 三、身体和衣服的体块（都在绑定姿势里；d 是比身体鼓出多少米）
// =====================================================================================================
export const SKIN = [0.60, 0.40, 0.29];
const tag = (list, o) => { for (const p of list) Object.assign(p, o); return list; };
export { tag };

/** 躯干：髋、腰腹、胸廓、肩。belly：肚子往前鼓多少（米）。 */
export function torsoPrims(rig, d = 0, { belly = 0, shoulders = true } = {}) {
  const { P, hipY, shY, T, H } = rig, dz = [0, 0, 1, P.depth];
  const out = [
    { a: [0, hipY, -0.004 * H], b: [0, hipY + 0.22 * T, 0], r: [P.hips + d, P.hips * 0.96 + d], flat: dz, bone: B.pelvis },
    { a: [0, hipY + 0.22 * T, 0.004 * H], b: [0, hipY + 0.50 * T, 0.004 * H], r: [P.waist + d, P.waist * 1.03 + d], flat: dz, bone: B.spine },
    { a: [0, hipY + 0.52 * T, 0], b: [0, hipY + 0.80 * T, -0.006 * H], r: [P.chest + d, P.chest * 0.90 + d], flat: dz, bone: B.chest },
  ];
  if (shoulders) {
    const sr = 0.036 * H * Math.sqrt(P.limb) + d;
    out.push({ a: [-P.sh * 0.92, shY - 0.055 * T, -0.008 * H], b: [P.sh * 0.92, shY - 0.055 * T, -0.008 * H], r: sr, bone: B.chest });
    for (const s of [1, -1]) out.push({ a: [0, shY + 0.03 * T, -0.012 * H], b: [s * P.sh * 0.85, shY - 0.03 * T, -0.004 * H], r: [sr * 0.95, sr * 0.8], bone: B.chest });
  }
  if (belly > 0) out.push({ a: [0, hipY + 0.30 * T, belly * 0.6], r: P.waist * 0.9 + belly * 0.5 + d, flat: [0, 1, 0, 1.1], bone: B.spine });
  return out;
}

/** 一条手臂（上臂 + 前臂），到前臂的 to（0..1）为止；cuff：袖口处再放大多少。 */
export function armPrims(rig, s, d = 0, { to = 1, cuff = 0 } = {}) {
  const [a, f] = ARM[s], J = rig.J, R = rig.R, e = mix3(J[f], J[ARM[s][2]], to), re = R.fore[0] + (R.fore[1] - R.fore[0]) * to;
  return [
    { a: J[a], b: J[f], r: [R.upper[0] + d, R.upper[1] + d], bone: a },
    { a: J[f], b: e, r: [R.fore[0] + d, re + d + cuff], bone: f },
  ];
}

/** 一条腿（大腿 + 小腿），小腿到 to（0..1）为止；bulge：要不要腿肚子。 */
export function legPrims(rig, s, d = 0, { to = 1, bulge = true, cuff = 0 } = {}) {
  const [t, c, ft] = LEG[s], J = rig.J, R = rig.R, e = mix3(J[c], J[ft], to), re = R.calf[0] + (R.calf[1] - R.calf[0]) * to;
  const out = [
    { a: J[t], b: J[c], r: [R.thigh[0] + d, R.thigh[1] + d], bone: t },
    { a: J[c], b: e, r: [R.thigh[1] * 0.95 + d, re + d + cuff], bone: c },
  ];
  if (bulge && to > 0.5) out.push({ a: add(mix3(J[c], J[ft], 0.18), [0, 0, -R.calfBulge * 0.22]), b: add(mix3(J[c], J[ft], 0.5), [0, 0, -R.calfBulge * 0.15]), r: [R.calfBulge + d, R.calfBulge * 0.8 + d], bone: c });
  return out;
}

/** 头和脖子。near：加耳、眉弓、鼻、唇；ears：'pointed'（霍比特人略尖）。wide：脸宽的倍数。 */
export function headPrims(rig, { near = false, ears = 'round', wide = 1, col = SKIN } = {}) {
  const s = rig.P.head, y0 = rig.chinY, hb = B.head, J = rig.J;
  const out = [
    { a: [0, y0 + 0.615 * s, -0.035 * s], r: 0.40 * s, flat: [[1, 0, 0, 0.80 * wide], [0, 1, 0, 0.95]], bone: hb },
    { a: [0, y0 + 0.46 * s, 0.11 * s], b: [0, y0 + 0.14 * s, 0.185 * s], r: [0.27 * s, 0.12 * s], flat: [1, 0, 0, 0.86 * wide], bone: hb },
    { a: [0, y0 + 0.27 * s, 0.01 * s], r: 0.23 * s, flat: [[1, 0, 0, 0.98 * wide], [0, 1, 0, 0.72]], bone: hb },
    { a: [J[B.neck][0], J[B.neck][1] - 0.02 * rig.H, J[B.neck][2]], b: [0, y0 + 0.32 * s, -0.07 * s], r: [rig.R.neck * 1.12, rig.R.neck], bone: B.neck, bone2: hb, ramp: [0.35, 0.95] },
    { a: [0, y0 + 0.53 * s, 0.365 * s], b: [0, y0 + 0.385 * s, 0.465 * s], r: [0.038 * s, 0.058 * s], bone: hb, k: 0.004 },
  ];
  if (near) {
    out.push({ a: [-0.15 * s, y0 + 0.575 * s, 0.30 * s], b: [0.15 * s, y0 + 0.575 * s, 0.30 * s], r: 0.06 * s, bone: hb });
    out.push({ a: [0, y0 + 0.255 * s, 0.325 * s], r: 0.085 * s, flat: [0, 1, 0, 0.6], bone: hb });
    out.push({ a: [0, y0 + 0.10 * s, 0.255 * s], r: 0.082 * s, bone: hb });
    for (const q of [1, -1]) {
      out.push({ a: [q * 0.17 * s, y0 + 0.38 * s, 0.25 * s], r: 0.10 * s, bone: hb });   // 颧
      if (ears === 'pointed') out.push({ a: [q * 0.325 * s, y0 + 0.43 * s, -0.03 * s], b: [q * 0.375 * s, y0 + 0.62 * s, -0.10 * s], r: [0.085 * s, 0.028 * s], flat: [1, 0, 0, 0.32], bone: hb, k: 0.003 });
      else out.push({ a: [q * 0.33 * s, y0 + 0.47 * s, -0.04 * s], r: 0.10 * s, flat: [[1, 0, 0, 0.3], [0, 0, 1, 0.7]], bone: hb, k: 0.003 });
    }
  }
  return tag(out, { col });
}

/**
 * 一头卷发：一绺绺的发卷贴在头皮上（近景；发卷之间融合得很少，所以轮廓是一卷一卷的）。thick：发层厚度；r：发卷的半径范围（都是头高的倍数）。
 * lock：发卷拉成短的圆台（长 lock × 2r、沿头皮的一个随机切向，一头略翘起），缝更深、更碎；0 = 圆球（中景、老的做法）。
 * stray：轮廓上散出来的发卷有几段；nape：后脑的发际线（-1 在下巴高度 … 1 在头顶；前额的发际线 front 另给）。
 */
export function curlPrims(rig, { seed = 7, n = 190, r = [0.070, 0.105], thick = 0.085, col = [0.20, 0.085, 0.03], tip = [0.42, 0.20, 0.07], stray = 0, nape = -0.62, front: frontLine = 0.30, lock = 0 } = {}) {
  const s = rig.P.head, y0 = rig.chinY, R = seeded(seed), out = [], c = [0, y0 + 0.615 * s, -0.035 * s], rad = [0.40 * 0.80 * s, 0.40 * 0.95 * s, 0.40 * s];
  // 发际线：前额以上；两侧盖到耳朵上半；脑后一直到后颈
  const hairLine = (dx, dz) => { const f = sstep(-0.1, 0.75, dz); return nape + (frontLine - nape) * f + 0.22 * Math.max(dz, 0) * Math.abs(dx); };
  // 法向 (dx, dy, dz) 处、按角度 a 取的一个切向
  const tangent = (dx, dy, dz, a) => {
    let ux = -dz, uy = 0, uz = dx; if (Math.abs(dy) > 0.95) { ux = 1; uz = 0; }
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uz /= ul;
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    return [ux * Math.cos(a) + vx * Math.sin(a), uy * Math.cos(a) + vy * Math.sin(a), uz * Math.cos(a) + vz * Math.sin(a)];
  };
  // 垫底的一层（发卷之间不露头皮）
  out.push(lock ? { a: c, r: 0.41 * s, flat: [[1, 0, 0, 0.84], [0, 1, 0, 0.97]], bone: B.head, col, occ: true }   // 发卷式：垫层只比头皮大一点，发卷才露得出来
    : { a: [0, y0 + 0.66 * s, -0.07 * s], r: 0.415 * s, flat: [[1, 0, 0, 0.84], [0, 1, 0, 0.92]], bone: B.head, col, occ: true });
  let tries = 0;
  while (out.length < n + 1 && tries++ < n * 30) {
    // 球面上均匀取方向
    const u = R() * 2 - 1, ph = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), dx = q * Math.cos(ph), dy = u, dz = q * Math.sin(ph);
    if (dy < hairLine(dx, dz)) continue;
    const t = thick * s * (lock ? 0.5 + 1.0 * R() : 0.75 + 0.5 * R()) * (0.8 + 0.35 * sstep(0.2, 1, dy)), rr = s * (r[0] + (r[1] - r[0]) * R());
    const p = [c[0] + dx * (rad[0] + t), c[1] + dy * (rad[1] + t), c[2] + dz * (rad[2] + t)];
    const shade = 0.25 + 0.75 * R(), cc = mix3(col, tip, shade * shade), kk = 0.0022 * (rig.H / 1.07);
    if (!lock) { out.push({ a: p, r: rr, bone: B.head, col: cc, k: kk, occ: false }); continue; }
    // 短圆台：沿一个随机切向摆，外端略往外翘
    const tg = tangent(dx, dy, dz, R() * Math.PI * 2), L = rr * lock, lift = rr * 0.35 * R();
    out.push({ a: [p[0] - tg[0] * L - dx * lift * 0.3, p[1] - tg[1] * L - dy * lift * 0.3, p[2] - tg[2] * L - dz * lift * 0.3],
      b: [p[0] + tg[0] * L + dx * lift, p[1] + tg[1] * L + dy * lift, p[2] + tg[2] * L + dz * lift], r: [rr * 0.56, rr * 0.44], bone: B.head, col: cc, k: kk * 0.8, occ: false });
  }
  // 散出来的发卷：贴在发层外面的一小段弯弧（三粒越来越小的球），轮廓上一卷卷翘出来，不是光滑的球面
  const nStray = stray || 0;
  let made = 0; tries = 0;
  while (made < nStray && tries++ < nStray * 40) {
    const u = R() * 2 - 1, ph = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), dx = q * Math.cos(ph), dy = u, dz = q * Math.sin(ph);
    if (dy < hairLine(dx, dz) + 0.15) continue;
    const t0 = thick * s * (1.05 + 0.3 * R()), base = [c[0] + dx * (rad[0] + t0), c[1] + dy * (rad[1] + t0), c[2] + dz * (rad[2] + t0)];
    // 弯的方向：垂直于法向的一个随机切向，弧往外翘
    let tx = -dz, ty = 0, tz = dx; if (Math.abs(dy) > 0.9) { tx = 1; tz = 0; }
    const tl = Math.hypot(tx, ty, tz) || 1, sw = R() < 0.5 ? 1 : -1; tx *= sw / tl; tz *= sw / tl;
    const r0 = s * (0.032 + 0.014 * R()), shade = 0.4 + 0.6 * R();
    let p = base;
    for (let j = 0; j < 3; j++) {
      // 一个 C 形：先顺着切向出去、再往外、再折回来
      const a = 0.35 + j * 1.15, step = r0 * 1.5;
      const np = [p[0] + (tx * Math.cos(a) + dx * Math.sin(a)) * step, p[1] + (ty * Math.cos(a) + dy * Math.sin(a)) * step, p[2] + (tz * Math.cos(a) + dz * Math.sin(a)) * step];
      out.push({ a: p, b: np, r: [r0 * (1 - 0.06 * j), r0 * (0.94 - 0.06 * j)], bone: B.head, col: mix3(col, tip, shade), k: 0.0016 * (rig.H / 1.07), occ: false });
      p = np;
    }
    made++;
  }
  return out;
}

/** 一只手。near：有分开的四指和拇指（放松、微屈）；否则是一只合拢的手（中景够了）。 */
export function handPrims(rig, s, { near = false, col = SKIN } = {}) {
  const [, f, hb, fb] = ARM[s], J = rig.J, hl = rig.P.hand, d = rig.dir[hb], w = J[hb], R = rig.R;
  const nrm = [-s * Math.cos(ARM_A), -Math.sin(ARM_A), 0], t = [0, 0, 1], out = [];
  const pt = (along, across, lift = 0) => [w[0] + (d[0] * along + t[0] * across + nrm[0] * lift) * hl, w[1] + (d[1] * along + t[1] * across + nrm[1] * lift) * hl, w[2] + (d[2] * along + t[2] * across + nrm[2] * lift) * hl];
  out.push({ a: mix3(J[f], w, 0.72), b: pt(0.10, 0), r: [R.fore[0] + (R.fore[1] - R.fore[0]) * 0.72, R.fore[1] * 0.98], bone: f, bone2: hb, ramp: [0.6, 1] });
  if (!near) {
    out.push({ a: pt(0.18, 0.02), b: pt(0.62, 0.0, 0.08), r: [0.25 * hl, 0.21 * hl], flat: [...nrm, 0.55], bone: hb });
    out.push({ a: pt(0.2, 0.2), b: pt(0.5, 0.32, 0.05), r: [0.09 * hl, 0.07 * hl], bone: hb });
    return tag(out, { col });
  }
  out.push({ a: pt(0.14, 0.0), b: pt(0.47, -0.01), r: [0.19 * hl, 0.235 * hl], flat: [...nrm, 0.40], bone: hb, k: 0.003 });
  const len = [0.40, 0.45, 0.42, 0.33];
  for (let i = 0; i < 4; i++) {
    const across = 0.175 - i * 0.113, c1 = (18 + 5 * i) * D2R, c2 = c1 + (26 + 4 * i) * D2R, c3 = c2 + 22 * D2R, L = len[i], rf = (0.060 - 0.004 * i) * hl;
    const p0 = pt(0.48, across), p1 = add(p0, [d[0] * Math.cos(c1) + nrm[0] * Math.sin(c1), d[1] * Math.cos(c1) + nrm[1] * Math.sin(c1), d[2]], L * 0.45 * hl);
    const p2 = add(p1, [d[0] * Math.cos(c2) + nrm[0] * Math.sin(c2), d[1] * Math.cos(c2) + nrm[1] * Math.sin(c2), 0], L * 0.30 * hl);
    const p3 = add(p2, [d[0] * Math.cos(c3) + nrm[0] * Math.sin(c3), d[1] * Math.cos(c3) + nrm[1] * Math.sin(c3), 0], L * 0.25 * hl);
    out.push({ a: p0, b: p1, r: [rf * 1.05, rf], bone: hb, bone2: fb, ramp: [0.0, 0.5], k: 0.0016 });
    out.push({ a: p1, b: p2, r: [rf, rf * 0.9], bone: fb, k: 0.0016 });
    out.push({ a: p2, b: p3, r: [rf * 0.9, rf * 0.78], bone: fb, k: 0.0016 });
  }
  const td = norm([d[0] * 0.62 + nrm[0] * 0.30, d[1] * 0.62 + nrm[1] * 0.30, 0.72]), tb = pt(0.17, 0.17, 0.02), t1 = add(tb, td, 0.25 * hl), t2 = add(t1, norm([td[0] + d[0] * 0.5, td[1] + d[1] * 0.5, td[2] * 0.6]), 0.2 * hl);
  out.push({ a: tb, b: t1, r: [0.085 * hl, 0.068 * hl], bone: hb, k: 0.003 });
  out.push({ a: t1, b: t2, r: [0.066 * hl, 0.052 * hl], bone: hb, k: 0.002 });
  return tag(out, { col });
}

/**
 * 一只脚。bare：赤脚（近景有脚趾；fur 给脚背的毛的颜色就加一层小卷）；否则是靴子 / 鞋的整体。wide：脚宽的倍数。
 */
export function footPrims(rig, s, { near = false, bare = true, wide = 1, col = SKIN, fur = null, seed = 3 } = {}) {
  const [, c, fb, tb] = LEG[s], J = rig.J, fl = rig.P.foot, A = J[fb], x = A[0], out = [], fy = [0, 1, 0, 0.78];
  // 踝（接小腿）、跟、足弓、前掌
  out.push({ a: mix3(J[c], A, 0.75), b: [x, A[1] * 0.9, 0.01 * fl], r: [rig.R.calf[0] + (rig.R.calf[1] - rig.R.calf[0]) * 0.75, rig.R.calf[1] * 1.02], bone: c, bone2: fb, ramp: [0.5, 1] });
  out.push({ a: [x, 0.155 * fl, -0.10 * fl], r: 0.155 * fl, flat: [1, 0, 0, 0.9 * wide], bone: fb });
  out.push({ a: [x, A[1] * 0.62, 0.03 * fl], b: [x + s * 0.01 * fl, 0.105 * fl, 0.47 * fl], r: [0.175 * fl, 0.125 * fl], flat: [[1, 0, 0, 1.05 * wide], fy], bone: fb, bone2: tb, ramp: [0.75, 1] });
  out.push({ a: [x - s * 0.085 * fl * wide, 0.082 * fl, 0.50 * fl], b: [x + s * 0.115 * fl * wide, 0.078 * fl, 0.455 * fl], r: [0.10 * fl, 0.085 * fl], flat: fy, bone: fb, bone2: tb, ramp: [0, 1] });
  if (bare && near) {
    const rt = [0.066, 0.05, 0.047, 0.043, 0.038], ln = [0.20, 0.19, 0.17, 0.145, 0.115];
    for (let i = 0; i < 5; i++) {
      const tx = x + s * (-0.115 + i * 0.066) * fl * wide, z0 = (0.555 - i * 0.022) * fl;
      out.push({ a: [tx, rt[i] * fl * 0.95, z0], b: [tx + s * 0.006 * i * fl, rt[i] * fl * 0.85, z0 + ln[i] * fl], r: [rt[i] * fl, rt[i] * fl * 0.88], bone: tb, k: 0.002 });
    }
  } else out.push({ a: [x, 0.082 * fl, 0.52 * fl], b: [x, 0.075 * fl, 0.70 * fl], r: [0.115 * fl, 0.09 * fl], flat: [[1, 0, 0, 1.25 * wide], fy], bone: tb });
  tag(out, { col });
  if (fur && near) {
    const R = seeded(seed + (s > 0 ? 0 : 11));
    for (let i = 0; i < 26; i++) {
      const u = R(), v = R() * 2 - 1, z = (0.08 + 0.40 * u) * fl, top = A[1] * 0.62 + (0.105 * fl - A[1] * 0.62) * (z / (0.47 * fl)) + (0.175 - 0.05 * u) * fl * 0.78 * Math.sqrt(Math.max(0, 1 - v * v * 0.8));
      out.push({ a: [x + s * 0.01 * fl + v * 0.12 * fl * wide, top - 0.012 * fl, z], r: (0.030 + 0.022 * R()) * fl, bone: fb, col: mix3(fur, [fur[0] * 1.8, fur[1] * 1.8, fur[2] * 1.8], R()), k: 0.002, occ: false });
    }
  }
  return out;
}

/**
 * 下摆（外套、袍子、斗篷腰以下的那一圈）：从腰到 hemY 的一个压扁的圆台。flare：下摆处比髋宽出多少米。
 * 返回 { prims, carve, clip }：carve 把里面掏空（thick 是布的厚度），clip 在 hemY 处切平。
 */
export function skirtPrims(rig, d, hemY, { flare = 0.03, thick = 0.016, bone = B.pelvis, bone2 = B.skirt, top = 0.30, back = 0 } = {}) {
  const { P, hipY, T } = rig, dz = [0, 0, 1, P.depth], y1 = hipY + top * T;
  return {
    prims: [{ a: [0, y1, 0], b: [0, hemY - 0.01, -back], r: [P.waist + d, P.hips + d + flare], flat: dz, bone, bone2, ramp: [0.25, 0.95] }],
    carve: [{ a: [0, hipY - 0.01 * rig.H, 0], b: [0, hemY - 0.08 * rig.H, -back], r: [P.hips + d - thick + flare * 0.3, P.hips + d + flare * 1.1 - thick], flat: dz }],
    clip: [[0, -1, 0, hemY]],
  };
}

// =====================================================================================================
// 四、姿势 → 骨骼矩阵
// =====================================================================================================
const _Q = Array.from({ length: NB }, () => new THREE.Quaternion()), _JW = Array.from({ length: NB }, () => new THREE.Vector3());
const _SC = Array.from({ length: NB }, () => null);
const _e = new THREE.Euler(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _m = new THREE.Matrix4(), _root = new THREE.Matrix4(), _s = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _ms = new THREE.Matrix4();
const ZERO = [0, 0, 0];
const setEuler = (q, r) => { _e.set(r[1] || 0, r[0] || 0, r[2] || 0, 'YXZ'); return q.setFromEuler(_e); };

function child(rig, b, parent, rot) {
  setEuler(_q1, rot || ZERO);
  _Q[b].copy(_Q[parent]).multiply(_q1);
  const J = rig.J;
  _JW[b].set(J[b][0] - J[parent][0], J[b][1] - J[parent][1], J[b][2] - J[parent][2]).applyQuaternion(_Q[parent]).add(_JW[parent]);
}
/** 让骨 b 的绑定方向（先跟着 parent 转）转到 dirFig。 */
function aim(rig, b, parent, dirFig, twist = 0) {
  const d = rig.dir[b];
  _v1.set(d[0], d[1], d[2]).applyQuaternion(_Q[parent]);
  _q1.setFromUnitVectors(_v1, dirFig);
  _Q[b].copy(_q1).multiply(_Q[parent]);
  if (twist) { _q2.setFromAxisAngle(dirFig, twist); _Q[b].premultiply(_q2); }
}
/** 两段骨的逆解：root → target，两段长 l1、l2，pole 指中间关节鼓出的方向。结果（中间关节的位置）写进 out。 */
function ik2(root, target, l1, l2, pole, out) {
  _v1.subVectors(target, root);
  let L = _v1.length(); const n = _v1.multiplyScalar(1 / (L || 1));
  L = clamp(L, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.9995);
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  _v2.copy(pole).addScaledVector(n, -pole.dot(n));
  if (_v2.lengthSq() < 1e-8) _v2.set(0, 0, 1); _v2.normalize();
  return out.copy(root).addScaledVector(n, a).addScaledVector(_v2, hh);
}
/** 一个"跟着某根骨走的点"（绑定姿势里的坐标 p，space 是骨名；'fig' = 人自身坐标不跟骨）。 */
function attached(rig, p, space, out) {
  if (!space || space === 'fig') return out.set(p[0], p[1], p[2]);
  const b = B[space], J = rig.J[b];
  return out.set(p[0] - J[0], p[1] - J[1], p[2] - J[2]).applyQuaternion(_Q[b]).add(_JW[b]);
}
const _up = new THREE.Vector3(), _fo = new THREE.Vector3(), _up2 = new THREE.Vector3(), _fo2 = new THREE.Vector3(), _el = new THREE.Vector3(), _tg = new THREE.Vector3(), _pl = new THREE.Vector3();
/** 把一个手臂姿势解成（上臂方向, 前臂方向），人自身坐标。 */
function armDirs(rig, s, A, up, fo) {
  const [a] = ARM[s];
  if (A.hand) {
    attached(rig, A.hand, A.space, _tg);
    const pole = A.pole || [s * 0.5, -0.3, -0.8];
    _pl.set(pole[0], pole[1], pole[2]);
    ik2(_JW[a], _tg, rig.ua, rig.fa, _pl, _el);
    up.subVectors(_el, _JW[a]).normalize(); fo.subVectors(_tg, _el).normalize();
  } else {
    up.set(A.up[0], A.up[1], A.up[2]).normalize().applyQuaternion(_Q[B.chest]);
    fo.set(A.fore[0], A.fore[1], A.fore[2]).normalize().applyQuaternion(_Q[B.chest]);
  }
}

/** 手臂自然下垂的姿势（方向在胸的坐标里）。out：外展；back：往后摆；bend：肘弯。 */
export const armHang = (s, out = 0.12, back = 0.0, bend = 0.12) => ({ up: [s * out, -1, -back], fore: [s * out * 0.8, -1, -back + bend] });

/**
 * 解一个姿势，把 NB 个骨骼矩阵写进 out（从 off 开始，每个 16 个数）。pose 的各项都可省略：
 *   root   { pos: [x, y, z]（世界坐标，脚下的地面）, yaw }
 *   pelvis { d: [dx, dy, dz]（相对绑定位置的平移，米）, rot: [yaw, pitch, roll] }
 *   spine / chest / neck / head / skirt / cloak / beard   [yaw, pitch, roll]（相对父骨）
 *   armL / armR   { up: [方向], fore: [方向] }（胸的坐标）或 { hand: [x, y, z], space: 'fig' | 骨名, pole: [方向] }（腕的目标点）；
 *                 另有 twist（前臂绕自身的转角）、wrist: [yaw, pitch, roll]（手相对前臂）、curl（手指再屈多少，弧度）
 *   armL2 / armR2 + armLw / armRw   第二个手臂姿势和它的权重（0..1）：做手势时在两者之间过渡
 *   footL / footR { p: [x, z]（前脚掌的落点，人自身坐标）, y（那里的地面相对 root 的高度）, yaw, heel（脚跟抬起的角度）, lift（整只脚离地）, pole: [方向]（膝朝哪）}
 *   breath 0..1   吸气的程度（胸廓和腹略鼓）
 *   prop / prop2  { base: [x, y, z]（人自身坐标）, dir: [方向]（道具的 +y 轴指向）, spin } 或 { bone: 骨名 }（跟着那根骨）
 */
export function solve(rig, pose, out, off = 0) {
  const J = rig.J, pv = pose.pelvis || {}, pd = pv.d || ZERO;
  setEuler(_Q[B.pelvis], pv.rot || ZERO);
  _JW[B.pelvis].set(J[B.pelvis][0] + pd[0], J[B.pelvis][1] + pd[1], J[B.pelvis][2] + pd[2]);
  // 脚：前脚掌钉在落点上
  for (const s of [1, -1]) {
    const [, , fb, tb] = LEG[s], F = pose[s > 0 ? 'footL' : 'footR'] || {}, p = F.p || [J[tb][0], J[tb][2]], yaw = F.yaw || 0;
    _JW[tb].set(p[0], J[tb][1] + (F.y || 0) + (F.lift || 0), p[1]);
    _Q[tb].setFromAxisAngle(_Y, yaw);
    setEuler(_Q[fb], [yaw, F.heel || 0, 0]);
    _JW[fb].set(J[fb][0] - J[tb][0], J[fb][1] - J[tb][1], J[fb][2] - J[tb][2]).applyQuaternion(_Q[fb]).add(_JW[tb]);
  }
  // 腿伸不到就把骨盆放低一点（脚不能离开落点）
  for (let it = 0; it < 2; it++) for (const s of [1, -1]) {
    const [tb, , fb] = LEG[s];
    _v3.set(J[tb][0] - J[B.pelvis][0], J[tb][1] - J[B.pelvis][1], J[tb][2] - J[B.pelvis][2]).applyQuaternion(_Q[B.pelvis]).add(_JW[B.pelvis]);
    const dd = _v3.distanceTo(_JW[fb]), lim = (rig.th + rig.cf) * 0.997;
    if (dd > lim) _JW[B.pelvis].y -= (dd - lim) * dd / Math.max(0.2 * dd, _v3.y - _JW[fb].y);
  }
  child(rig, B.spine, B.pelvis, pose.spine); child(rig, B.chest, B.spine, pose.chest);
  child(rig, B.neck, B.chest, pose.neck); child(rig, B.head, B.neck, pose.head);
  child(rig, B.skirt, B.pelvis, pose.skirt); child(rig, B.cloak, B.chest, pose.cloak); child(rig, B.beard, B.head, pose.beard);
  // 手里拄着的东西（杖、矛、斧）：底端钉在地上，杆身指向一个跟着胸走的点，握它的手用逆解放到杆上
  let heldArm = 0, heldPose = null;
  for (const key of ['prop', 'prop2']) {
    const pr = pose[key];
    if (!pr || !pr.toward) continue;
    attached(rig, pr.toward, pr.space || 'chest', _v5);
    _v5.x -= pr.base[0]; _v5.y -= pr.base[1]; _v5.z -= pr.base[2]; _v5.normalize();
    pr.dir = pr.dir || [0, 1, 0]; pr.dir[0] = _v5.x; pr.dir[1] = _v5.y; pr.dir[2] = _v5.z;
    if (pr.arm) {
      heldArm = pr.arm; heldPose = pr._arm || (pr._arm = { hand: [0, 0, 0], space: 'fig', pole: pr.pole || [pr.arm * 0.6, -0.6, -0.5], wrist: pr.wrist || [0, 0, 0], curl: 1.0, twist: pr.twist || 0 });
      heldPose.hand[0] = pr.base[0] + _v5.x * pr.grip; heldPose.hand[1] = pr.base[1] + _v5.y * pr.grip; heldPose.hand[2] = pr.base[2] + _v5.z * pr.grip;
    }
  }
  for (const s of [1, -1]) {
    // 腿
    const [tb, cb, fb] = LEG[s], F = pose[s > 0 ? 'footL' : 'footR'] || {}, yaw = F.yaw || 0;
    child(rig, tb, B.pelvis, null);
    const pole = F.pole || [Math.sin(yaw * 0.7) + s * 0.08, 0, Math.cos(yaw * 0.7)];
    _pl.set(pole[0], pole[1], pole[2]);
    ik2(_JW[tb], _JW[fb], rig.th, rig.cf, _pl, _JW[cb]);
    _Q[tb].setFromAxisAngle(_Y, yaw * 0.4); _Q[cb].setFromAxisAngle(_Y, yaw * 0.8);
    const d = rig.dir[tb];
    _v4.subVectors(_JW[cb], _JW[tb]).normalize(); _v1.set(d[0], d[1], d[2]).applyQuaternion(_Q[tb]); _q1.setFromUnitVectors(_v1, _v4); _Q[tb].premultiply(_q1);
    _v4.subVectors(_JW[fb], _JW[cb]).normalize(); _v1.set(d[0], d[1], d[2]).applyQuaternion(_Q[cb]); _q1.setFromUnitVectors(_v1, _v4); _Q[cb].premultiply(_q1);
    // 手臂
    const [ab, fob, hb, gb] = ARM[s], key = s > 0 ? 'armL' : 'armR', A = (heldArm === s ? heldPose : pose[key]) || armHang(s), A2 = pose[key + '2'], w = A2 ? (pose[key + 'w'] || 0) : 0;
    child(rig, ab, B.chest, null);
    armDirs(rig, s, A, _up, _fo);
    let twist = A.twist || 0, wr = A.wrist || ZERO, curl = A.curl || 0;
    if (w > 0) {
      armDirs(rig, s, A2, _up2, _fo2);
      _up.lerp(_up2, w).normalize(); _fo.lerp(_fo2, w).normalize();
      twist += ((A2.twist || 0) - twist) * w; const w2 = A2.wrist || ZERO; wr = [wr[0] + (w2[0] - wr[0]) * w, wr[1] + (w2[1] - wr[1]) * w, wr[2] + (w2[2] - wr[2]) * w]; curl += ((A2.curl || 0) - curl) * w;
    }
    aim(rig, ab, B.chest, _up);
    _JW[fob].copy(_JW[ab]).addScaledVector(_up, rig.ua);
    aim(rig, fob, B.chest, _fo, twist);
    _JW[hb].copy(_JW[fob]).addScaledVector(_fo, rig.fa);
    setEuler(_q1, wr); _Q[hb].copy(_Q[fob]).multiply(_q1);
    _JW[gb].set(J[gb][0] - J[hb][0], J[gb][1] - J[hb][1], J[gb][2] - J[hb][2]).applyQuaternion(_Q[hb]).add(_JW[hb]);
    // 手指：绕指根的轴（绑定姿势里是 +z × 手臂方向 的那根）屈
    _q1.setFromAxisAngle(_v1.set(0, 0, -s), curl); _Q[gb].copy(_Q[hb]).multiply(_q1);
  }
  for (const key of ['prop', 'prop2']) {
    const b = B[key], pr = pose[key];
    if (!pr) { _Q[b].identity(); _JW[b].set(0, 0, 0); continue; }
    if (pr.bone) { _Q[b].copy(_Q[B[pr.bone]]); const jb = J[B[pr.bone]]; _JW[b].set(-jb[0], -jb[1], -jb[2]).applyQuaternion(_Q[b]).add(_JW[B[pr.bone]]); continue; }
    _v1.set(pr.dir[0], pr.dir[1], pr.dir[2]).normalize(); _Q[b].setFromUnitVectors(_Y, _v1);
    if (pr.spin) { _q1.setFromAxisAngle(_v1, pr.spin); _Q[b].premultiply(_q1); }
    _JW[b].set(pr.base[0], pr.base[1], pr.base[2]);
  }
  // 写矩阵：M = 根 · T(关节) · R · [S] · T(-绑定关节)
  const rt = pose.root || {}, rp = rt.pos || ZERO;
  _root.makeRotationY(rt.yaw || 0).setPosition(rp[0], rp[1], rp[2]);
  const br = pose.breath || 0;
  for (let b = 0; b < NB; b++) {
    _m.makeRotationFromQuaternion(_Q[b]);
    if (br && (b === B.chest || b === B.spine)) { _ms.makeScale(1 + (b === B.chest ? 0.012 : 0.004) * br, 1, 1 + (b === B.chest ? 0.022 : 0.016) * br); _m.multiply(_ms); }
    const j = (b === B.prop || b === B.prop2) ? ZERO : J[b], e = _m.elements;
    e[12] = _JW[b].x - (e[0] * j[0] + e[4] * j[1] + e[8] * j[2]);
    e[13] = _JW[b].y - (e[1] * j[0] + e[5] * j[1] + e[9] * j[2]);
    e[14] = _JW[b].z - (e[2] * j[0] + e[6] * j[1] + e[10] * j[2]);
    _m.premultiply(_root);
    _m.toArray(out, off + b * 16);
  }
}
/** solve 之后查某根骨的关节在人自身坐标里的位置（调姿势、摆道具时用）。 */
export const jointAfterSolve = (b) => _JW[b];

// =====================================================================================================
// 五、合批
// =====================================================================================================
/** 人物的缺省材质：哑光，颜色在顶点色里。 */
export function figureMaterial(o = {}) {
  // MeshPhysicalMaterial 是 MeshStandardMaterial 的超集；只多用了 sheen（布和头发表面的绒毛在逆光下的那圈亮边），照常受光、受影、起雾
  const { wrap = 0, trans = 0, rim = 0, ...rest } = o;
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.20, 0.16, 0.12), ...rest });
  if (wrap > 0 || trans > 0 || rim > 0) scatterPatch(m, wrap, trans, rim);
  return m;
}

/**
 * 布和头发的"透光"：仍然只用场景里那盏太阳（已经乘过阴影），不加自发光、不另设光。
 *   wrap   包裹漫反射：明暗交界线往背光面推一点（布、皮肤里的次表面散射让交界线是软的，暗面不死）。0 = 关。
 *   trans  逆光透射：迎着光看过去时，薄的边缘（法线和视线越垂直越薄）透出被照亮的颜色——头发被照透的那圈红金色。0 = 关。
 *   rim    绒边：布面、发丝的细毛在掠射角下把受光的一侧勾出一圈亮边（比 three.js 的 sheen 窄而亮；只在受光的一侧，阴影里没有）。0 = 关。
 * 写法是改 three.js 的 RE_Direct_Physical：在原来的受光之外，多加一项漫反射。
 */
function scatterPatch(m, wrap, trans, rim) {
  const W = wrap.toFixed(4), Tr = trans.toFixed(4), Rm = rim.toFixed(4);
  m.onBeforeCompile = (sh) => {
    const src = THREE.ShaderChunk.lights_physical_pars_fragment, find = 'vec3 irradiance = dotNL * directLight.color;';
    if (!src.includes(find)) return;
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', src.replace(find, `${find}
	{
		// figure scatter: wrapped diffuse past the terminator + thin-edge back transmission (sun only, already shadowed)
		float fsNL = dot( geometryNormal, directLight.direction );
		float fsWrap = saturate( ( fsNL + ${W} ) / ( 1.0 + ${W} ) ) - saturate( fsNL );
		float fsNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float fsBack = saturate( dot( geometryViewDir, - directLight.direction ) * 0.5 + 0.5 );
		float fsThin = ( 1.0 - fsNV ) * ( 1.0 - fsNV ) * ( 0.4 + 0.6 * ( 1.0 - fsNV ) );
		float fsT = ${Tr} * fsBack * fsBack * fsThin * saturate( fsNL * 0.5 + 0.75 );
		reflectedLight.directDiffuse += directLight.color * ( fsWrap + fsT ) * BRDF_Lambert( material.diffuseColor );
		float fsEdge = 1.0 - fsNV, fsR = ${Rm} * fsEdge * fsEdge * fsEdge * saturate( ( fsNL + 0.2 ) / 1.2 );
		reflectedLight.directSpecular += directLight.color * fsR * ( 0.08 + 1.6 * material.diffuseColor );
	}`));
  };
  m.customProgramCacheKey = function () { return THREE.Material.prototype.customProgramCacheKey.call(this) + `|fs${W}|${Tr}|${Rm}`; };
}

/**
 * 把一组人并成一个 SkinnedMesh。sink：所有人的网格（第 i 个人的骨编号已经加过 i × NB）；rigs：每人的骨架。
 * 返回 { mesh, pose(i, 姿势), commit() }：每帧给每个人 pose 一次，最后 commit。骨骼矩阵直接写进骨架的贴图，不经过 Bone 对象。
 */
export function makeBatch(sink, rigs, material = figureMaterial()) {
  const n = rigs.length * NB, bones = Array.from({ length: n }, () => new THREE.Bone());
  const sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
  sk.update = () => {};
  sk.computeBoneTexture();
  const mesh = new THREE.SkinnedMesh(sink.toGeometry(), material);
  mesh.bind(sk, new THREE.Matrix4());
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'people';
  return {
    mesh, skeleton: sk,
    pose(i, p) { solve(rigs[i], p, sk.boneMatrices, i * NB * 16); },
    commit() { sk.boneTexture.needsUpdate = true; },
  };
}

// =====================================================================================================
// 六、动作的小工具（都是 t 的纯函数，周期性的）
// =====================================================================================================
/**
 * 把一条目标曲线过一遍二阶弹簧（有质量、有阻尼：重心先动、上身滞后、到位后轻轻回一下），载入时按固定步长演完存成表，之后只插值。
 * target(t)：周期为 period 的目标；f：固有频率（赫兹，越低越慢越沉）；z：阻尼比（1 = 不过冲）。返回 (t) => 值。
 */
export function bakeSpring(target, period, { f = 1, z = 1, rate = 30 } = {}) {
  const n = Math.round(period * rate), sub = 4, dt = period / (n * sub), tab = new Float32Array(n + 3), w = 2 * Math.PI * f;
  let x = target(0), v = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n * sub; i++) {
    if (pass === 1 && i % sub === 0) tab[i / sub + 1] = x;
    v += (w * w * (target(i * dt) - x) - 2 * z * w * v) * dt; x += v * dt;
  }
  tab[0] = tab[n]; tab[n + 1] = tab[1]; tab[n + 2] = tab[2];
  return (t) => {
    let u = (t / period) % 1; if (u < 0) u += 1; u *= n;
    const i = Math.floor(u), q = u - i, a = tab[i], b = tab[i + 1], c = tab[i + 2], d = tab[i + 3];
    return b + 0.5 * q * (c - a + q * (2 * a - 5 * b + 4 * c - d + q * (3 * (b - c) + d - a)));
  };
}
/** 周期性的"事件"目标：平时是 0，在 [t0, t1) 之间是 v（可以给多段，值相加）。配合 bakeSpring 用。 */
export function steps(period, list) {
  return (t) => { let u = t % period; if (u < 0) u += period; let s = 0; for (const [t0, t1, v] of list) if ((u >= t0 && u < t1) || (t1 > period && u < t1 - period)) s += v; return s; };
}
/** 缓慢的无规则漂移（-1..1 左右）：几个整数倍频的正弦，周期正好是 period，首尾相接。 */
export function drift(period, seed, harmonics = [1, 2, 3]) {
  const R = seeded(seed), ph = harmonics.map(() => R() * Math.PI * 2), am = harmonics.map((h) => (0.6 + 0.8 * R()) / h), sum = am.reduce((a, b) => a + b, 0);
  return (t) => { let s = 0; for (let i = 0; i < harmonics.length; i++) s += am[i] * Math.sin(2 * Math.PI * harmonics[i] * t / period + ph[i]); return s / sum; };
}
/** 呼吸（0..1）：吸气约占四成、呼气六成。 */
export function breath(t, period, phase = 0) {
  let u = (t / period + phase) % 1; if (u < 0) u += 1;
  const q = u < 0.4 ? u / 0.4 * 0.5 : 0.5 + (u - 0.4) / 0.6 * 0.5;
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * q);
}

// =====================================================================================================
// 七、中景档的人（图二的一行人：逆光的剪影，轮廓就是一切）
// =====================================================================================================
const xf = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
/** 一根杆：底在原点、沿 +y，底端半径 r0、顶端 r1。 */
export const rod = (len, r0, r1 = r0, sides = 6) => new THREE.CylinderGeometry(r1, r0, len, sides).translate(0, len / 2, 0);
const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/**
 * 硬的道具（都以"杆"为准：底在原点、沿 +y、全长 len），返回 [{ geo, col }]。
 * kind：'axe' 单刃斧 | 'axe2' 双刃斧 | 'hammer' 战锤 | 'sword' 带鞘的剑（柄在上）| 'staff' 杖（顶上一个结）| 'spear' 猎矛 | 'mattock' 鹤嘴锄 | 'bow' 弓 | 'quiver' 箭袋 | 'stick' 手杖
 */
export function propGeo(kind, len, o = {}) {
  const wood = o.wood || [0.10, 0.07, 0.045], iron = o.iron || [0.13, 0.13, 0.14], out = [];
  const put = (geo, col) => out.push({ geo, col });
  if (kind === 'axe' || kind === 'axe2') {
    put(rod(len, 0.017, 0.015), wood);
    for (const q of (kind === 'axe2' ? [1, -1] : [1])) {
      const sh = new THREE.Shape(); sh.moveTo(0, -0.03); sh.lineTo(0.13, -0.11); sh.quadraticCurveTo(0.19, 0, 0.13, 0.11); sh.lineTo(0, 0.03); sh.closePath();
      put(new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: false }).translate(0.012, len - 0.13, -0.008).scale(q, 1, 1), iron);
    }
  } else if (kind === 'hammer') { put(rod(len, 0.019, 0.017), wood); put(boxAt(0.26, 0.11, 0.11, 0, len - 0.07, 0), iron); }
  else if (kind === 'sword') {
    put(boxAt(0.055, len * 0.74, 0.022, 0, len * 0.37, 0), o.scabbard || [0.07, 0.05, 0.04]); put(boxAt(0.17, 0.025, 0.035, 0, len * 0.75, 0), iron);
    put(rod(len * 0.2, 0.016).translate(0, len * 0.76, 0), wood); put(new THREE.IcosahedronGeometry(0.028, 0).translate(0, len * 0.975, 0), iron);
  } else if (kind === 'staff') {
    put(rod(len, 0.021, 0.017), wood);
    if (o.knob !== false) { put(new THREE.IcosahedronGeometry(0.05, 1).scale(1, 1.25, 1).translate(0.012, len + 0.03, 0), wood); put(rod(0.13, 0.014, 0.008).rotateZ(-0.7).translate(0, len - 0.07, 0), wood); put(rod(0.11, 0.013, 0.007).rotateZ(0.8).translate(0, len - 0.02, 0), wood); }
  } else if (kind === 'spear') { put(rod(len - 0.26, 0.019, 0.016), wood); put(new THREE.ConeGeometry(0.042, 0.30, 4).scale(1, 1, 0.35).translate(0, len - 0.13, 0), iron); put(boxAt(0.20, 0.022, 0.022, 0, len - 0.30, 0), iron); }
  else if (kind === 'mattock') { put(rod(len, 0.019, 0.017), wood); put(boxAt(0.40, 0.05, 0.045, 0.03, len - 0.04, 0), iron); put(boxAt(0.06, 0.09, 0.05, -0.15, len - 0.06, 0), iron); }
  else if (kind === 'bow') {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.30, len / 2, 0), new THREE.Vector3(0, len, 0));
    put(new THREE.TubeGeometry(c, 10, 0.014, 5, false), wood);
  } else if (kind === 'quiver') { put(new THREE.CylinderGeometry(0.055, 0.04, len, 7).translate(0, len / 2, 0), o.leather || [0.09, 0.06, 0.04]); put(new THREE.ConeGeometry(0.06, 0.13, 6).translate(0, len + 0.05, 0), [0.30, 0.28, 0.24]); }
  else if (kind === 'stick') put(rod(len, 0.014, 0.012), wood);
  return out;
}

/**
 * 中景档的一个人：身体 + 衣服 + 头发胡子 + 背包并成一层隐式曲面（颜色按体块分），武器等硬东西另给。c：
 *   kind, H, prop（改体型表）, belly, cell（格子边长，缺省按身高）
 *   col: { skin, coat, sleeve, legs, boots, cloak, hair, beard, hood, pack, hat, fur }（线性颜色）
 *   hem（外套 / 袍子下摆在髋以下多少，身高的倍数；0.47 左右就到脚踝）, flare
 *   hair: 'short' | 'long' | 'bald' | 'star' | 'bowl' | 'wild' | 'bun'      beard: { len, wide, fork, loop }（都是头高的倍数）
 *   hood: 'up' | 'down'     hat: 'wizard' | 'flaps'      cloak: { len, wide }      fur: 肩上的毛皮     scarf: 围巾
 *   pack: { size, roll（铺盖卷）, pot（背上的锅）}
 *   back: [{ kind, len, lean（斜背的角度，弧度；正 = 上端偏向左肩）, x, y, opts }]      hip: { kind, len, side }
 *   held: { kind, len, opts }（手里拄着的，跟 B.prop 走；怎么拄由姿势给）
 * 返回 { rig, layer, rigid: [{ geo, bone, col, m }] }。
 */
export function midFigure(c) {
  const rig = makeRig(c.kind, c.H, c.prop || {}), { P, J, hipY, shY, T, H, chinY } = rig, s = P.head, col = c.col, sc = H / 1.35;
  const skin = col.skin || SKIN, d = (c.thick ?? 0.02) * Math.sqrt(sc), dz = [0, 0, 1, P.depth], back = P.chest * P.depth + d, prims = [], rigid = [];
  // 身体和衣服
  prims.push(...tag(torsoPrims(rig, d, { belly: c.belly || 0 }), { col: col.coat }));
  for (const q of [1, -1]) {
    prims.push(...tag(armPrims(rig, q, d * 0.8), { col: col.sleeve || col.coat }), ...handPrims(rig, q, { col: skin }));
    const lp = legPrims(rig, q, d * 0.6, { bulge: false });
    lp[0].col = col.legs; lp[1].col = c.bare ? col.legs : col.boots; if (!c.bare) lp[1].r = [lp[1].r[0] + 0.010 * sc, lp[1].r[1] + 0.022 * sc];
    prims.push(...lp, ...footPrims(rig, q, { bare: false, wide: c.bare ? 1.1 : 1.4, col: c.bare ? skin : col.boots }));
  }
  if (c.hem != null) {
    const hemY = Math.max(0.06 * H, hipY - c.hem * H), y1 = hipY + 0.30 * T, r1 = P.waist + d, rh = P.hips + d + (c.flare ?? 0.03) * sc, ext = 0.12 * H, rb = rh + (rh - r1) * ext / (y1 - hemY);
    prims.push({ a: [0, y1, 0], b: [0, hemY - ext, 0], r: [r1, rb], flat: dz, cut: hemY, bone: B.pelvis, bone2: B.skirt, ramp: [0.2, 0.75], col: col.coat });
  }
  if (c.belt !== false) { const rr = P.waist + d + (c.belly || 0) * 0.45 + 0.013 * sc;   // 腰带：一张压扁的圆盘，露出外套一圈
    prims.push({ a: [0, hipY + 0.27 * T, (c.belly || 0) * 0.45], r: rr, flat: [[0, 1, 0, 0.026 * sc / rr], [0, 0, 1, P.depth]], bone: B.spine, col: col.belt || [0.035, 0.026, 0.02], k: 0.004 }); }
  prims.push(...headPrims(rig, { near: false, col: skin, wide: c.kind === 'dwarf' ? 1.06 : 1 }));
  if (c.kind === 'dwarf') prims.push({ a: [0, chinY + 0.50 * s, 0.37 * s], b: [0, chinY + 0.37 * s, 0.47 * s], r: [0.05 * s, 0.075 * s], bone: B.head, col: skin });
  // 头发
  const hc = col.hair || [0.05, 0.04, 0.03], hb = B.head, top = chinY + s;
  const cap = (r, y = 0.66, z = -0.07, fy = 0.9) => prims.push({ a: [0, chinY + y * s, z * s], r: r * s, flat: [[1, 0, 0, 0.86], [0, 1, 0, fy]], bone: hb, col: hc });
  if (c.hair === 'short') cap(0.47);
  else if (c.hair === 'bowl') { cap(0.50, 0.64, -0.04, 0.80); }
  else if (c.hair === 'long') { cap(0.48); prims.push({ a: [0, chinY + 0.55 * s, -0.22 * s], b: [0, shY - 0.22 * T, -back - 0.03], r: [0.36 * s, 0.26 * s], flat: [0, 0, 1, 0.55], bone: hb, bone2: B.chest, ramp: [0.25, 0.7], col: hc }); }
  else if (c.hair === 'bald') { for (const q of [1, -1]) prims.push({ a: [q * 0.26 * s, chinY + 0.45 * s, -0.16 * s], b: [q * 0.10 * s, chinY + 0.30 * s, -0.36 * s], r: [0.15 * s, 0.17 * s], bone: hb, col: hc }); }
  else if (c.hair === 'star') { cap(0.47); for (const [dx, dy] of [[0, 1], [0.92, 0.42], [-0.92, 0.42]]) prims.push({ a: [dx * 0.2 * s, chinY + (0.66 + dy * 0.2) * s, -0.06 * s], b: [dx * 0.68 * s, chinY + (0.66 + dy * 0.72) * s, -0.08 * s], r: [0.22 * s, 0.05 * s], flat: [0, 0, 1, 0.6], bone: hb, col: hc, k: 0.006 }); }
  else if (c.hair === 'wild') { cap(0.49); const R = seeded(c.seed || 3); for (let i = 0; i < 9; i++) { const a = R() * 6.283, u = 0.2 + 0.8 * R(); prims.push({ a: [Math.cos(a) * 0.3 * s, chinY + (0.62 + 0.3 * u) * s, (Math.sin(a) * 0.3 - 0.08) * s], b: [Math.cos(a) * 0.52 * s, chinY + (0.60 + 0.55 * u) * s, (Math.sin(a) * 0.5 - 0.10) * s], r: [0.13 * s, 0.05 * s], bone: hb, col: hc, k: 0.005 }); } }
  else if (c.hair === 'bun') { cap(0.47); prims.push({ a: [0, chinY + 1.02 * s, -0.16 * s], r: 0.19 * s, bone: hb, col: hc }); for (const q of [1, -1]) prims.push({ a: [q * 0.30 * s, chinY + 0.5 * s, -0.12 * s], b: [q * 0.26 * s, chinY - 0.15 * s, 0.05 * s], r: [0.09 * s, 0.05 * s], bone: hb, col: hc }); }
  // 胡子
  if (c.beard) {
    const bd = c.beard, bc = col.beard || hc, w = bd.wide ?? 1, y1 = chinY + 0.16 * s, z1 = 0.27 * s, y2 = chinY - bd.len * s, z2 = 0.27 * s + Math.min(0.5, bd.len) * 0.22 * s + (c.belly || 0);
    const piece = (x1, x2, r1, r2) => prims.push({ a: [x1, y1, z1], b: [x2, y2, z2], r: [r1 * s, r2 * s], flat: [0, 0, 1, 0.62], bone: hb, bone2: B.beard, ramp: [0.1, 0.8], col: bc, k: 0.006 });
    prims.push({ a: [0, chinY + 0.24 * s, 0.17 * s], r: 0.34 * s * w, flat: [[0, 1, 0, 0.75], [0, 0, 1, 0.9]], bone: hb, col: bc });
    if (bd.loop) { for (const q of [1, -1]) { piece(q * 0.2 * s, q * 0.40 * s * w, 0.15, 0.14); prims.push({ a: [q * 0.40 * s * w, y2, z2], b: [0, y2 - 0.22 * s, z2 + 0.04], r: 0.14 * s, bone: B.beard, col: bc, k: 0.006 }); } }
    else if (bd.fork) for (const q of [1, -1]) piece(q * 0.08 * s, q * (0.16 + 0.25 * bd.fork) * s, 0.2 * w, 0.07);
    else piece(0, 0, 0.30 * w, 0.10 * w);
  }
  // 兜帽、帽子、围巾、毛皮、斗篷
  if (c.hood === 'up') { prims.push({ a: [0, chinY + 0.60 * s, -0.06 * s], r: 0.50 * s, flat: [1, 0, 0, 0.88], bone: hb, col: col.hood || col.cloak }); prims.push({ a: [0, chinY + 0.75 * s, -0.25 * s], b: [0, chinY + 0.95 * s, -0.66 * s], r: [0.30 * s, 0.06 * s], bone: hb, col: col.hood || col.cloak }); prims.push({ a: [0, chinY + 0.3 * s, -0.1 * s], b: [0, shY - 0.02 * T, -0.02], r: [0.42 * s, 0.5 * P.sh + 0.07 * sc], flat: [0, 0, 1, 0.8], bone: hb, bone2: B.chest, ramp: [0.2, 0.8], col: col.hood || col.cloak }); }
  if (c.hood === 'down') prims.push({ a: [0, shY + 0.01 * T, -back * 0.75], b: [0, shY - 0.16 * T, -back - 0.05 * sc], r: [0.105 * sc, 0.06 * sc], flat: [0, 0, 1, 0.7], bone: B.chest, col: col.hood || col.cloak });
  if (c.hat === 'wizard') {
    const hcol = col.hat || [0.10, 0.10, 0.12];
    prims.push({ a: [0, top - 0.10 * s, -0.03 * s], b: [0, top + 0.55 * s, -0.10 * s], r: [0.44 * s, 0.20 * s], bone: hb, col: hcol, k: 0.006 });
    prims.push({ a: [0, top + 0.55 * s, -0.10 * s], b: [0.03 * s, top + 1.45 * s, -0.42 * s], r: [0.20 * s, 0.035 * s], bone: hb, col: hcol, k: 0.006 });
    rigid.push({ geo: new THREE.CylinderGeometry(0.42 * s, 1.18 * s, 0.14 * s, 18).translate(0, top - 0.06 * s, -0.04 * s), bone: hb, col: hcol });
  }
  if (c.hat === 'flaps') {
    const hcol = col.hat || [0.14, 0.10, 0.06];
    prims.push({ a: [0, chinY + 0.72 * s, -0.04 * s], r: 0.47 * s, flat: [[1, 0, 0, 0.9], [0, 1, 0, 0.8]], bone: hb, col: hcol });
    for (const q of [1, -1]) prims.push({ a: [q * 0.36 * s, chinY + 0.62 * s, -0.04 * s], b: [q * 0.92 * s, chinY + 0.92 * s, -0.10 * s], r: [0.17 * s, 0.085 * s], flat: [0, 1, 0, 0.55], bone: hb, col: hcol, k: 0.005 });
  }
  if (c.scarf) { const rr = rig.R.neck + 0.075 * sc; prims.push({ a: [0, shY + 0.035 * T, -0.012], r: rr, flat: [0, 1, 0, 0.045 * sc / rr], bone: B.chest, col: col.scarf || col.cloak, k: 0.005 }); }
  if (c.fur) prims.push({ a: [-P.sh * 1.02, shY - 0.03 * T, -0.02], b: [P.sh * 1.02, shY - 0.03 * T, -0.02], r: 0.075 * sc, flat: [0, 1, 0, 0.8], bone: B.chest, col: col.fur || [0.09, 0.07, 0.05] });
  if (c.cloak) {
    const hemY = Math.max(0.10 * H, shY - c.cloak.len * H), w = c.cloak.wide ?? 1;
    prims.push({ a: [0, shY - 0.06 * T, -back * 0.55], b: [0, hemY - 0.12 * H, -back - 0.08 * sc], r: [P.sh * 0.98 * w, (P.sh * 1.08 + 0.07 * sc) * w], flat: [0, 0, 1, 0.42], cut: hemY, bone: B.chest, bone2: B.cloak, ramp: [0.15, 0.75], col: col.cloak });
    prims.push({ a: [-P.sh, shY - 0.045 * T, -0.01], b: [P.sh, shY - 0.045 * T, -0.01], r: 0.048 * sc + d, bone: B.chest, col: col.cloak });
  }
  // 背包、铺盖卷、锅
  if (c.pack) {
    const pk = c.pack, ps = pk.size * sc, pc = col.pack || [0.11, 0.085, 0.055], py = hipY + 0.62 * T, pz = -back - ps * 0.55 - (c.cloak ? 0.03 : 0);
    prims.push({ a: [0, py - ps * 0.35, pz], b: [0, py + ps * 0.4, pz], r: ps, flat: [[0, 0, 1, 0.62], [1, 0, 0, 0.9]], bone: B.chest, col: pc, k: 0.006 });
    if (pk.roll) prims.push({ a: [-ps * 1.25, py + ps * 1.45, pz + 0.01], b: [ps * 1.25, py + ps * 1.45, pz + 0.01], r: 0.062 * sc, bone: B.chest, col: pk.rollCol || [0.16, 0.13, 0.09], k: 0.004 });
    if (pk.pot) prims.push({ a: [0, py - ps * 0.1, pz - ps * 0.75], r: pk.pot * sc, flat: [0, 0, 1, 0.75], bone: B.chest, col: [0.07, 0.07, 0.075], k: 0.004 });
  }
  // 硬的东西
  for (const it of (c.back || [])) {
    const len = it.len, m = xf(it.x || 0, it.y ?? (hipY + 0.60 * T), -back - (c.pack ? c.pack.size * sc * 1.25 : 0.04) - (it.z || 0), it.tilt || 0, it.ry || 0, it.lean || 0).multiply(xf(0, -len * (it.pivot ?? 0.5), 0));
    for (const g of propGeo(it.kind, len, it.opts)) rigid.push({ geo: g.geo, col: g.col, bone: B.chest, m });
  }
  if (c.hip) { const q = c.hip.side || 1, len = c.hip.len, m = xf(q * (P.hips + d + 0.02), hipY + 0.14 * T, 0.02, 62 * D2R, 0, -q * 0.12).multiply(xf(0, -len * 0.74, 0)); for (const g of propGeo(c.hip.kind, len, c.hip.opts)) rigid.push({ geo: g.geo, col: g.col, bone: B.pelvis, m }); }
  if (c.held) for (const g of propGeo(c.held.kind, c.held.len, c.held.opts)) rigid.push({ geo: g.geo, col: g.col, bone: B.prop, m: null });
  const layer = { name: c.name || 'figure', h: c.cell ?? 0.030 * Math.sqrt(sc), k: 0.009 * sc, kw: 0.045 * sc, kcol: 0.004, prims,
    paint(p, n, cc) { const k = 0.85 + 0.3 * vnoise(p[0] * 30 + 3.1, p[1] * 30, p[2] * 30 + (c.seed || 0)); cc[0] *= k; cc[1] *= k; cc[2] *= k; } };
  return { rig, layer, rigid, spec: c };
}

/**
 * 站定的人的动作（t 的纯函数，周期 period）。o 的各项都可省略：
 *   seed, period, breathN（一个周期里呼吸几次）, breathAmp
 *   stance { wide（每只脚再往外多少米）, sideL, sideR（单只脚再往外多少米）, fwdL, fwdR（前后错开）, toeL, toeR（脚尖外撇，弧度）, w（重心：+1 全在左脚 … -1 全在右脚）}
 *   base   { pelvis: [yaw, pitch, roll], spine: [..], chest: [..], head: [yaw, pitch], drop（骨盆放低多少米）}
 *   shifts [[t0, t1, 量]]          重心在 t0–t1 之间挪这么多（过弹簧）
 *   looks  [[t0, t1, yaw, pitch]]  头在 t0–t1 之间转到这里（相对 base；肩会跟一点）
 *   turns  [[t0, t1, yaw]]         上身（腰 + 胸）在 t0–t1 之间转这么多
 *   armL / armR 手臂的常态姿势；gestL / gestR { pose, times: [[t0, t1], …], f, z } 手势（过弹簧在常态和它之间过渡）
 *   stepsEv [{ foot: 1 | -1, t0, t1, d: [dx, dz] }]  这只脚在 t0 挪出去、t1 挪回来（挪之前重心自动先让到另一只脚上）；没有净位移
 *   tiptoe [[t0, t1, 量]]          踮脚（两只脚跟一起抬）
 *   held   { base: [x, z], toward: [绑定姿势里的点], space, grip, arm, pole, wrist }   手里拄着的东西
 *   ground (x, z) => y            人自身坐标里的地面高度（相对 root）
 *   wind                           斗篷、胡子、下摆轻微摆动的幅度（弧度）
 * 返回 (t, root) => pose。
 */
export function standMotion(rig, o = {}) {
  const period = o.period ?? 12, seed = o.seed ?? 1, J = rig.J, R = seeded(seed * 7 + 3), D = D2R;
  const st = { wide: 0, fwdL: 0, fwdR: 0, sideL: 0, sideR: 0, toeL: 0.2, toeR: 0.2, w: 0, ...(o.stance || {}) }, base = { pelvis: ZERO, spine: ZERO, chest: ZERO, head: ZERO, drop: 0, ...(o.base || {}) };
  const ground = o.ground || (() => 0), evs = o.stepsEv || [], DUR = 0.55;
  const foot = {};
  for (const s of [1, -1]) { const tb = LEG[s][3], p = [J[tb][0] + s * (st.wide + (s > 0 ? st.sideL : st.sideR)), J[tb][2] + (s > 0 ? st.fwdL : st.fwdR)]; foot[s] = { p, y: ground(p[0], p[1]), toe: s * (s > 0 ? st.toeL : st.toeR), ev: [] }; }
  for (const e of evs) { const f = foot[e.foot], p2 = [f.p[0] + e.d[0], f.p[1] + e.d[1]]; f.ev.push({ ...e, p2, y2: ground(p2[0], p2[1]) }); }
  const wrap = (t) => { let u = t % period; if (u < 0) u += period; return u; };
  const shifts = steps(period, o.shifts || []);
  const wT = (t) => { const u = wrap(t); for (const e of evs) for (const q of [e.t0, e.t1]) if (u > q - 0.5 && u < q + DUR + 0.25) return -e.foot * 0.95; return st.w + shifts(t); };
  const w = bakeSpring(wT, period, { f: 0.75, z: 0.9 }), w2 = bakeSpring(w, period, { f: 1.0, z: 0.7 }), w3 = bakeSpring(w2, period, { f: 0.85, z: 0.5 });
  const lookY = bakeSpring(steps(period, (o.looks || []).map((l) => [l[0], l[1], l[2]])), period, { f: 0.5, z: 1 });
  const lookP = bakeSpring(steps(period, (o.looks || []).map((l) => [l[0], l[1], l[3] || 0])), period, { f: 0.5, z: 1 });
  const turn = bakeSpring(steps(period, o.turns || []), period, { f: 0.42, z: 1 });
  const tip = o.tiptoe ? bakeSpring(steps(period, o.tiptoe), period, { f: 0.8, z: 0.9 }) : null;
  const gest = {}; for (const s of [1, -1]) { const g = o[s > 0 ? 'gestL' : 'gestR']; if (g) gest[s] = bakeSpring(steps(period, g.times.map((q) => [q[0], q[1], 1])), period, { f: g.f ?? 0.7, z: g.z ?? 0.9 }); }
  const sx = drift(period, seed + 1), sz = drift(period, seed + 2), hy = drift(period, seed + 3, [1, 2, 4]), hp = drift(period, seed + 4, [2, 3]), wd = drift(period, seed + 5, [2, 3, 5]), wd2 = drift(period, seed + 6, [1, 3, 4]);
  const bN = o.breathN ?? 3, bPh = R(), bAmp = o.breathAmp ?? 1, wind = (o.wind ?? 1.5) * D, swayA = o.sway ?? 0.004;
  const half = Math.abs(J[LEG[1][0]][0]) + st.wide, ballLen = Math.hypot(J[LEG[1][2]][2] - J[LEG[1][3]][2], J[LEG[1][2]][1] - J[LEG[1][3]][1]);
  const armRest = { 1: o.armL || armHang(1, 0.14, 0.02, 0.14), [-1]: o.armR || armHang(-1, 0.14, 0.02, 0.14) };
  const pose = {
    root: null, pelvis: { d: [0, 0, 0], rot: [0, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], skirt: [0, 0, 0], cloak: [0, 0, 0], beard: [0, 0, 0],
    armL: armRest[1], armR: armRest[-1], armL2: o.gestL ? o.gestL.pose : null, armR2: o.gestR ? o.gestR.pose : null, armLw: 0, armRw: 0,
    footL: { p: [0, 0], y: 0, yaw: 0, heel: 0, lift: 0 }, footR: { p: [0, 0], y: 0, yaw: 0, heel: 0, lift: 0 }, breath: 0, prop: null,
  };
  if (o.held) { const hb = o.held.base; pose.prop = { base: [hb[0], ground(hb[0], hb[1]) + (o.held.sink || 0), hb[1]], toward: o.held.toward, space: o.held.space || 'chest', grip: o.held.grip, arm: o.held.arm, pole: o.held.pole, wrist: o.held.wrist, twist: o.held.twist }; }
  if (o.prop2) pose.prop2 = o.prop2;
  const ease = (x) => x * x * (3 - 2 * x);
  return (t, root) => {
    const u = wrap(t), W = w(t), W2 = w2(t), W3 = w3(t), LY = lookY(t), LP = lookP(t), TN = turn(t), br = breath(t, period / bN, bPh) * bAmp, TT = tip ? tip(t) : 0;
    pose.root = root;
    let yMin = 1e9;
    for (const s of [1, -1]) {
      const f = foot[s], F = s > 0 ? pose.footL : pose.footR;
      let px = f.p[0], pz = f.p[1], y = f.y, lift = 0, heel = 0;
      for (const e of f.ev) {
        let a = 0, arc = 0;
        if (u >= e.t0 && u < e.t0 + DUR) { const q = (u - e.t0) / DUR; a = ease(q); arc = Math.sin(Math.PI * q); }
        else if (u >= e.t0 + DUR && u < e.t1) a = 1;
        else if (u >= e.t1 && u < e.t1 + DUR) { const q = (u - e.t1) / DUR; a = 1 - ease(q); arc = Math.sin(Math.PI * q); }
        px += (e.p2[0] - f.p[0]) * a; pz += (e.p2[1] - f.p[1]) * a; y += (e.y2 - f.y) * a; lift += 0.045 * arc; heel += 0.28 * arc * (1 - arc * 0.5);
      }
      F.p[0] = px; F.p[1] = pz; F.y = y; F.lift = lift; F.yaw = f.toe; F.heel = heel + TT * 0.42;
      if (y < yMin) yMin = y;
    }
    // 骨盆：朝承重的那只脚挪，另一侧的髋落下一点；整体跟着低的那只脚
    const pv = pose.pelvis, yMean = (pose.footL.y + pose.footR.y) * 0.5, zMean = (pose.footL.p[1] + pose.footR.p[1]) * 0.5 - J[LEG[1][3]][2];
    pv.d[0] = W * half * 0.62 + swayA * 0.6 * sx(t); pv.d[1] = yMean * 0.6 + yMin * 0.4 - base.drop - 0.006 * Math.abs(W) + 0.0015 * br + TT * 0.42 * ballLen * 0.9; pv.d[2] = zMean * 0.8 + swayA * sz(t);
    pv.rot[0] = base.pelvis[0] + TN * 0.25; pv.rot[1] = base.pelvis[1]; pv.rot[2] = base.pelvis[2] + W * 3.2 * D;
    pose.spine[0] = base.spine[0] + TN * 0.35 + LY * 0.08; pose.spine[1] = base.spine[1] - 0.006 * br; pose.spine[2] = base.spine[2] - W2 * 2.6 * D;
    pose.chest[0] = base.chest[0] + TN * 0.40 + LY * 0.17; pose.chest[1] = base.chest[1] - 0.012 * br; pose.chest[2] = base.chest[2] - W2 * 1.6 * D;
    pose.neck[0] = (base.head[0] + LY) * 0.3 + 0.012 * hy(t); pose.neck[1] = (base.head[1] + LP) * 0.4 + 0.006 * br; pose.neck[2] = W2 * 0.6 * D;
    pose.head[0] = (base.head[0] + LY) * 0.45 + 0.022 * hy(t); pose.head[1] = (base.head[1] + LP) * 0.6 + 0.014 * hp(t); pose.head[2] = W2 * 0.8 * D;
    pose.armLw = gest[1] ? clamp(gest[1](t), 0, 1) : 0; pose.armRw = gest[-1] ? clamp(gest[-1](t), 0, 1) : 0;
    const lag = W2 - W3;
    pose.skirt[1] = wind * 0.4 * wd(t); pose.skirt[2] = 2.2 * D * (W - W2) + wind * 0.3 * wd2(t);
    pose.cloak[1] = -wind * (0.5 + 0.5 * wd(t)) - 0.6 * (base.spine[1] + base.chest[1]); pose.cloak[2] = wind * 0.6 * wd2(t) + 3 * D * lag; pose.cloak[0] = wind * 0.3 * wd(t + 2);
    pose.beard[1] = wind * 0.5 * wd2(t + 1) - (base.head[1] + LP) * 0.35; pose.beard[2] = wind * 0.5 * wd(t + 3) - LY * 0.2;
    pose.breath = br;
    return pose;
  };
}
