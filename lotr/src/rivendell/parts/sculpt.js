// 雕塑：用隐式曲面（有向距离场）拼出形体，载入时在 CPU 上多边形化成网格。坐像（B9 一类）在这里。
//
// 做法（业内做有机形体的常规路子）：形体 = 一堆简单的距离场（椭球、粗细渐变的胶囊、圆角盒）用"平滑并"揉在一起，
//   关节处自然圆滑；衣褶、发丝是加在距离上的小位移（沿布料垂落方向的波）；发辫是一串略微错开的小球。
//   再用 surface nets（对偶的等值面提取：每个跨过表面的格子出一个顶点、每条跨过表面的棱出一个四边形，不需要 marching cubes 的大表）
//   变成网格；法线直接取距离场的梯度（比网格本身细，褶子小于格子也有明暗）；凹处的暗（缝里、腋下、褶沟）也从距离场量出来烘成顶点色。
// 与布局无关；单位米，y 向上。
import * as THREE from 'three';
import { Bag } from './util.js';

// ---------------------------------------------------------------- 距离场的小零件
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sdEll = (x, y, z, rx, ry, rz) => {
  const ax = x / rx, ay = y / ry, az = z / rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / rx, by = ay / ry, bz = az / rz, k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
};
/** 粗细渐变的胶囊：a → b，半径 ra → rb。 */
const sdCap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
  const px = x - ax, py = y - ay, pz = z - az, ex = bx - ax, ey = by - ay, ez = bz - az;
  let h = (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez); h = h < 0 ? 0 : h > 1 ? 1 : h;
  const dx = px - ex * h, dy = py - ey * h, dz = pz - ez * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
};
const sdBox = (x, y, z, bx, by, bz, r) => {
  const qx = Math.abs(x) - bx + r, qy = Math.abs(y) - by + r, qz = Math.abs(z) - bz + r;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
const hash3 = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 三维值噪声，0..1。 */
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(i, j, k), hash3(i + 1, j, k), u), L(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v),
    L(L(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), L(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w);
}

// ---------------------------------------------------------------- 等值面提取（surface nets）
/**
 * 把距离场 sdf(x, y, z)（负 = 内部）在盒子 [min, max] 里按 cell 的格子多边形化。
 * 先按 4 × 4 × 4 个格子一块粗查一遍，只在贴近表面的块里细算（距离场须大致是"每走 1 米变化不超过 1 米"的）。
 * 返回带索引的 BufferGeometry：position、normal（距离场的梯度）、attribute 'ao'（0 = 深缝里，1 = 敞开）。
 */
export function polygonize(sdf, min, max, cell, { coarse = 4, aoDist = 0.1 } = {}) {
  const nx = Math.ceil((max[0] - min[0]) / cell), ny = Math.ceil((max[1] - min[1]) / cell), nz = Math.ceil((max[2] - min[2]) / cell);
  const sx = nx + 1, sy = ny + 1, sxy = sx * sy, val = new Float32Array(sx * sy * (nz + 1)).fill(NaN);
  const bx = Math.ceil(nx / coarse), by = Math.ceil(ny / coarse), bz = Math.ceil(nz / coarse), active = new Uint8Array(bx * by * bz);
  const half = coarse * cell * 0.5, reach = half * 1.7321 * 1.25 + cell;
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    if (Math.abs(sdf(min[0] + (i * coarse) * cell + half, min[1] + (j * coarse) * cell + half, min[2] + (k * coarse) * cell + half)) < reach) active[(k * by + j) * bx + i] = 1;
  }
  const at = (i, j, k) => {
    const o = k * sxy + j * sx + i; let v = val[o];
    if (v !== v) { v = sdf(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell); val[o] = v; }
    return v;
  };
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], c = new Float32Array(8);
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!active[(Math.floor(k / coarse) * by + Math.floor(j / coarse)) * bx + Math.floor(i / coarse)]) continue;
    let mask = 0;
    for (let q = 0; q < 8; q++) { const v = at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)); c[q] = v; if (v < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of EDGES) {
      if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
      const t = c[a] / (c[a] - c[b]);
      px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    vid[(k * ny + j) * nx + i] = pos.length / 3;
    pos.push(min[0] + (i + px / n) * cell, min[1] + (j + py / n) * cell, min[2] + (k + pz / n) * cell);
  }
  const idx = [], V = (i, j, k) => vid[(k * ny + j) * nx + i];
  const quad = (a, b, cc, d, flip) => { if (a < 0 || b < 0 || cc < 0 || d < 0) return; if (flip) idx.push(a, cc, b, a, d, cc); else idx.push(a, b, cc, a, cc, d); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const v0 = val[k * sxy + j * sx + i];
    if (v0 !== v0) continue;
    const vx = val[k * sxy + j * sx + i + 1], vy = val[k * sxy + (j + 1) * sx + i], vz = val[(k + 1) * sxy + j * sx + i];
    if (vx === vx && (v0 < 0) !== (vx < 0)) quad(V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k), v0 > 0);
    if (vy === vy && (v0 < 0) !== (vy < 0)) quad(V(i - 1, j, k - 1), V(i - 1, j, k), V(i, j, k), V(i, j, k - 1), v0 > 0);
    if (vz === vz && (v0 < 0) !== (vz < 0)) quad(V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k), v0 > 0);
  }
  // 法线 = 梯度；凹处的暗：沿法线往外走一小段，看离表面有没有走出那么远
  const nV = pos.length / 3, nor = new Float32Array(nV * 3), ao = new Float32Array(nV), e = cell * 0.5;
  for (let q = 0; q < nV; q++) {
    const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
    const c0 = sdf(x, y, z);
    let gx = sdf(x + e, y, z) - c0, gy = sdf(x, y + e, z) - c0, gz = sdf(x, y, z + e) - c0;
    const L = Math.hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L;
    nor[q * 3] = gx; nor[q * 3 + 1] = gy; nor[q * 3 + 2] = gz;
    ao[q] = Math.max(0, Math.min(1, sdf(x + gx * aoDist, y + gy * aoDist, z + gz * aoDist) / aoDist));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- 坐像
/**
 * 坐像的距离场（真人尺度：身高约 1.7 米的人坐着；y = 0 是脚踩的台面，座面在 y = seatY；脸朝 -x，身体侧对 ±z）。
 * 姿态照图三：侧坐、上身前倾、低头，两臂前伸，双手托着一块斜搁在膝上的长板；长发编成一股股辫子垂到腰后，一股搭在肩前；
 * 无袖的长袍，从膝盖垂到脚面的裙摆有一道道竖褶。
 */
function seatedFigureSDF(seatY = 0.44) {
  const s = seatY - 0.44, D = Math.PI / 180;
  // 发辫：一串小球（相邻的略微左右错开，像编出来的股）
  const beads = [], strand = (pts, r, n) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, m = pts.length - 1, f = Math.min(m - 1e-6, t * m), a = Math.floor(f), u = f - a, p = pts[a], q = pts[a + 1];
      const w = (i % 2 ? 1 : -1) * r * 0.32;
      beads.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u + s, p[2] + (q[2] - p[2]) * u + w, r * (1 - 0.25 * t)]);
    }
  };
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.034, wob = (i * 7919 % 5) * 0.004;
    strand([[-0.16, 1.30 - Math.abs(i) * 0.012, z * 1.9], [-0.07, 1.16, z * 2.3], [0.045 + wob, 0.99, z * 2.9], [0.105, 0.82, z * 3.1 + wob], [0.135 + wob, 0.62 + Math.abs(i) * 0.02, z * 3.0]], 0.026, 30);
  }
  strand([[-0.21, 1.31, 0.085], [-0.19, 1.17, 0.125], [-0.17, 1.02, 0.165], [-0.20, 0.86, 0.165]], 0.024, 16);      // 搭在肩前的一股（朝镜头这一侧）
  strand([[-0.21, 1.31, -0.085], [-0.19, 1.17, -0.125], [-0.17, 1.02, -0.165], [-0.20, 0.86, -0.165]], 0.024, 16);
  // 小球按 6 厘米的格子分桶：每个格子记下可能影响到它的那些球，求值时只查一个格子
  const BC = 0.06, bx0 = -0.36, by0 = 0.48 + s, bz0 = -0.36, bnx = 11, bny = 17, bnz = 12, buckets = Array.from({ length: bnx * bny * bnz }, () => []);
  beads.forEach((b, bi) => {
    const R = 0.1 + BC * 0.9;
    for (let k = Math.max(0, Math.floor((b[2] - R - bz0) / BC)); k <= Math.min(bnz - 1, Math.floor((b[2] + R - bz0) / BC)); k++)
      for (let j = Math.max(0, Math.floor((b[1] - R - by0) / BC)); j <= Math.min(bny - 1, Math.floor((b[1] + R - by0) / BC)); j++)
        for (let i = Math.max(0, Math.floor((b[0] - R - bx0) / BC)); i <= Math.min(bnx - 1, Math.floor((b[0] + R - bx0) / BC)); i++) buckets[(k * bny + j) * bnx + i].push(bi);
  });
  const hc = Math.cos(34 * D), hs = Math.sin(34 * D);       // 头向前低 34°
  const tc = Math.cos(31 * D), ts = Math.sin(31 * D);       // 板：前端（-x）朝下倾 31°
  // 省时：smin(d, b, k) 在 b ≥ d + k 时就是 d，所以一块形体的距离下界已经 ≥ d + k 时整块跳过（结果逐位相同，只是少算）。
  return (x, y0, z) => {
    const y = y0 - s, az = Math.abs(z);
    // 骨盆、腿（裙子包着）
    let d = sdEll(x - 0.07, y - 0.53, z, 0.21, 0.155, 0.215);
    d = smin(d, sdCap(x, y, az, 0.02, 0.555, 0.10, -0.43, 0.565, 0.105, 0.098, 0.082), 0.07);
    // 裙摆：从膝盖垂到脚面，截面是椭圆，越往下越宽；竖褶越往下越深（褶的幅度 ≤ 0.03）
    {
      const zz = z * 0.60;
      let ds = sdCap(x, y, zz, -0.455, 0.53, 0, -0.485, 0.07, 0, 0.125, 0.21);
      if (ds - 0.03 < d + 0.05) {
        const t = Math.max(0, Math.min(1, (0.56 - y) / 0.50)), cx = -0.455 - 0.03 * t, th = Math.atan2(zz, x - cx + 0.06);
        ds += (0.004 + 0.020 * t) * Math.cos(th * 9 + 2.2 * Math.sin(y * 7 + th)) + 0.006 * t * Math.cos(th * 23 + y * 11);
        d = smin(d, ds, 0.05);
      }
    }
    // 垂在座两侧和身后的衣摆
    {   // 从座上一直垂到台面的衣摆（把座整个罩住），带竖褶（幅度 ≤ 0.025）
      let dc = sdCap(x, y, z * 0.86, 0.085, 0.47, 0, 0.125, 0.07, 0, 0.215, 0.275);
      if (dc - 0.025 < d + 0.05) {
        const t = Math.max(0, Math.min(1, (0.5 - y) / 0.46)), th = Math.atan2(z, x - 0.10);
        dc += (0.004 + 0.016 * t) * Math.cos(th * 11 + 1.7 * Math.sin(y * 8 + th * 2)) + 0.005 * t * Math.cos(th * 27 - y * 9);
        d = smin(d, dc, 0.05);
      }
    }
    // 躯干（前倾）、胸、肩：上身和肩比上一版略宽厚（石像的体量，不是真人的纤细）
    {
      let dt = sdCap(x, y, z / 1.22, 0.05, 0.57, 0, -0.085, 0.97, 0, 0.152, 0.145);
      dt += 0.0045 * Math.sin(38 * (y - 0.55 * x) + 3 * Math.sin(z * 11));          // 上衣斜向的细褶
      d = smin(d, dt, 0.06);
    }
    d = smin(d, sdEll(x + 0.165, y - 0.925, az - 0.068, 0.072, 0.078, 0.072), 0.035);
    d = smin(d, sdCap(x, y, z, -0.075, 1.035, -0.175, -0.075, 1.035, 0.175, 0.078, 0.078), 0.055);
    d = smin(d, sdEll(x + 0.08, y - 1.02, az - 0.19, 0.075, 0.07, 0.072), 0.04);   // 三角肌：肩头的圆
    // 颈、头（低着）、脸
    d = smin(d, sdCap(x, y, z, -0.10, 1.07, 0, -0.185, 1.18, 0, 0.052, 0.046), 0.035);
    // 头：包围球（半径 0.2，再留 0.05 的余量）已经比 d + 0.03 远就跳过
    if (Math.hypot(x + 0.255, y - 1.265, z) - 0.25 < d + 0.03) {
      const lx = (x + 0.255) * hc + (y - 1.265) * hs, ly = -(x + 0.255) * hs + (y - 1.265) * hc;    // 头的局部坐标（y 沿头顶方向）
      let dh = sdEll(lx, ly, z, 0.098, 0.118, 0.086);
      dh = smin(dh, sdEll(lx + 0.045, ly + 0.065, z, 0.058, 0.07, 0.062), 0.03);     // 下半张脸、下巴
      dh = smin(dh, sdEll(lx + 0.098, ly + 0.035, z, 0.018, 0.034, 0.016), 0.012);   // 鼻
      dh = Math.max(dh, -sdEll(lx + 0.094, ly - 0.012, az - 0.04, 0.02, 0.014, 0.026));   // 眼窝
      // 头发：罩住头顶和后脑，带发丝的细沟；额前一道发箍
      let hair = sdEll(lx - 0.022, ly - 0.022, z, 0.112, 0.118, 0.104) + 0.0035 * Math.cos(Math.atan2(z, ly + 0.02) * 26 + lx * 30);
      hair = Math.max(hair, -(lx + 0.062 - 0.6 * Math.max(0, -ly)));               // 脸露在外面
      dh = smin(dh, hair, 0.012);
      d = smin(d, dh, 0.03);
    }
    // 发辫
    {
      const bi = Math.floor((x - bx0) / BC), bj = Math.floor((y0 - by0) / BC), bk = Math.floor((z - bz0) / BC);
      if (bi >= 0 && bi < bnx && bj >= 0 && bj < bny && bk >= 0 && bk < bnz) {
        const list = buckets[(bk * bny + bj) * bnx + bi];
        let db = 1e9;
        for (let i = 0; i < list.length; i++) {
          const b = beads[list[i]], dx = x - b[0], dy = y0 - b[1], dz = z - b[2], q = dx * dx + dy * dy + dz * dz;
          if (q < 0.01) { const dd = Math.sqrt(q) - b[3]; db = db > 1e8 ? dd : smin(db, dd, 0.014); }
        }
        if (db < 1e8) d = smin(d, db, 0.012);
      }
    }
    // 两臂：上臂垂下略向前，前臂前伸；手托在板的两侧
    // （上臂、前臂比上一版粗约 15%：原来在 2.4 倍下像真人的细胳膊）
    d = smin(d, sdCap(x, y, az, -0.075, 1.02, 0.195, -0.175, 0.745, 0.23, 0.070, 0.057), 0.035);
    d = smin(d, sdCap(x, y, az, -0.175, 0.745, 0.23, -0.455, 0.635, 0.19, 0.055, 0.041), 0.025);
    d = smin(d, sdEll(x + 0.515, y - 0.625, az - 0.185, 0.062, 0.027, 0.044), 0.02);
    // 脚尖
    d = smin(d, sdEll(x + 0.62, y - 0.035, az - 0.08, 0.075, 0.036, 0.042), 0.03);
    // 膝上的长板（硬边，不揉）和板上的几块碎片
    {
      const px = x + 0.545, py = y - 0.665, lx = px * tc + py * ts, ly = -px * ts + py * tc;
      d = Math.min(d, sdBox(lx, ly, z, 0.29, 0.02, 0.215, 0.006));
      d = Math.min(d, sdBox(lx - 0.06, ly - 0.035, z - 0.03, 0.05, 0.014, 0.035, 0.004), sdBox(lx - 0.13, ly - 0.03, z + 0.06, 0.03, 0.012, 0.045, 0.004), sdBox(lx + 0.01, ly - 0.03, z + 0.10, 0.028, 0.01, 0.022, 0.004));
    }
    // 风化：只在贴近表面处加（离表面远的地方不影响形体，也省得算）——成片的浅剥蚀 + 细的麻坑（真人尺度 6 厘米、1.5 厘米两档）
    if (d < 0.03 && d > -0.03) d += 0.006 * (noise3(x * 17, y0 * 17, z * 17) - 0.5) + 0.0032 * (noise3(x * 66 + 7, y0 * 66, z * 66) - 0.5);
    return d;
  };
}

/**
 * 坐像（B9）：一位长发编辫的女性侧坐、低头，双手托着斜搁在膝上的一块长板。风化的石质：偏冷的灰蓝底色，凹处发暗，朝上的面有浅色的苔和灰，
 * 顺着身体往下有雨水的流痕（都烘在顶点色里；细的石纹在 'statue' 材质的贴图里）。
 * scale：相对真人的倍数；seatY：座面比脚踩的台面高多少（真人尺度）；cell：多边形化的格子（真人尺度，越小越细、越慢）。
 * 朝向：脸朝 -x，身体侧对 ±z；原点在脚踩的台面、座的正下方。返回 Bag（'statue'，要配 skin.js 的材质）。
 */
export function seatedFigure({ scale = 2.6, seatY = 0.44, cell = 0.0135, color = [0.33, 0.43, 0.54] } = {}) {
  const sdf = seatedFigureSDF(seatY);
  const g = polygonize(sdf, [-0.86, -0.02, -0.44], [0.42, seatY + 1.02, 0.44], cell, { aoDist: 0.06 });
  const p = g.attributes.position, n = g.attributes.normal, ao = g.attributes.ao, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i), a = ao.getX(i);
    let tone = 0.42 + 0.58 * a * a;                                                         // 缝里、褶沟里发暗
    tone *= 0.80 + 0.36 * noise3(x * 6, y * 6, z * 6);                                      // 成片的深浅
    tone *= 0.90 + 0.16 * noise3(x * 55, y * 55, z * 55);                                   // 细的麻点
    if (noise3(x * 90 + 3, y * 90, z * 90) > 0.78) tone *= 0.78;                            // 小坑（坑底积灰发暗）
    const streak = noise3(x * 30, y * 2.2, z * 30);                                         // 竖向的雨水流痕（朝上的面没有）
    tone *= 1 - 0.75 * Math.max(0, streak - 0.50) * (1 - Math.max(0, ny));
    const up = Math.max(0, ny), moss = Math.max(0, noise3(x * 9 + 5, y * 9, z * 9) - 0.45) * 2;   // 朝上的面：浅色的灰和一块块的苔
    const lit = 1 + 0.22 * up;
    let r = color[0] * tone * lit, gg = color[1] * tone * lit, b = color[2] * tone * lit;
    const k = Math.min(1, up * moss * 2.2 + 0.45 * moss * (1 - a));
    r += (0.36 * tone - r) * k * 0.6; gg += (0.43 * tone - gg) * k * 0.6; b += (0.30 * tone - b) * k * 0.6;   // 苔：偏黄绿
    const rust = Math.max(0, noise3(x * 4 + 9, y * 5, z * 4) - 0.62) * 2.2;                 // 少量铜绿 / 水渍：偏青
    gg += 0.05 * rust * tone; b += 0.03 * rust * tone; r -= 0.03 * rust * tone;
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('ao');
  g.scale(scale, scale, scale);
  return new Bag().add('statue', g);
}
