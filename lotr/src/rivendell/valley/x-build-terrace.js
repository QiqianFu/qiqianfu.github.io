// 图一：把建筑和它们所在的岩台连成一体的人工石构（第四代起）。buildings.js 调；只读 terrain.js 的 height()，不改地形。
//
// 接口：
//   rimWall(bag, { c: [x, z], level, a0, a1, step, r0, r1, drop, inset, pierEvery, seed })
//       沿岩台的边砌一圈：压顶的矮墙（胸墙）+ 白石压顶 + 隔几段一个高出来的墩子 + 往下 drop 米的砌石"裙"（砌在岩顶上，远看是岩台边上一道人工的石边）。
//       边在哪里不写死：从中心 c 沿 a0..a1（度；0 = +x，90 = +z 朝镜头）每 step 度打一条射线，按 height() 找地面第一次低于 level − 1.5 的地方。
//       coping / piers = false：不要白石压顶、线脚和墩子；tone：整段的调色（第二轮：接近岩石的暖色）。
//       射线到 r1 还没掉下去 / 一开始就不在台面上的，那里断开。材质键：ashlar（墙、裙；裙的下半压暗）、marble（压顶、线脚）、gilt（墩顶的小球）。
//   forecourt(bag, b, { depth, extra })
//       山墙大屋正面（局部 +z）的铺地前庭：一块略高出地面的石铺地 + 外沿一道路缘石，跟着屋子的 rot 转。材质键 paving、ashlar。
//   返回值都是加进 bag 的三角形数（粗算预算用）。
import * as THREE from 'three';
import { box, place } from '../parts/util.js';
import { height } from './terrain.js';
import { h3 } from './x-build-skin.js';

export function rimWall(bag, { c, level = 0, a0 = -20, a1 = 200, step = 4, r0 = 8, r1 = 110, drop = 4, inset = 0.7, pierEvery = 3, seed = 1, wallH = 1.05, coping = true, piers = true, tone = [1, 1, 1] } = {}) {
  // 1) 找边
  const pts = [];
  for (let a = a0; a <= a1 + 1e-6; a += step) {
    const dx = Math.cos(a * Math.PI / 180), dz = Math.sin(a * Math.PI / 180);
    if (height(c[0] + dx * r0, c[1] + dz * r0) < level - 1.5) { pts.push(null); continue; }
    let lo = r0, hi = null;
    for (let r = r0 + 2; r <= r1; r += 2) { if (height(c[0] + dx * r, c[1] + dz * r) < level - 1.5) { hi = r; break; } lo = r; }
    if (hi == null) { pts.push(null); continue; }
    for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (height(c[0] + dx * m, c[1] + dz * m) < level - 1.5) hi = m; else lo = m; }
    pts.push({ r: lo - inset, dx, dz });
  }
  // 2) 半径做一次滑动平均（岩边是碎的，墙要顺），但不跨过断口；跳变太大（> 6 米）的地方也断开
  const runs = [];
  let cur = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], prev = cur[cur.length - 1];
    if (!p || (prev && Math.abs(p.r - prev.r) > 6)) { if (cur.length > 1) runs.push(cur); cur = p ? [p] : []; continue; }
    cur.push(p);
  }
  if (cur.length > 1) runs.push(cur);
  let tris = 0, seg = 0;
  for (const run of runs) {
    const rs = run.map((p, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 1); j <= Math.min(run.length - 1, i + 1); j++) { s += run[j].r; n++; } return s / n; });
    // 只留真的落在台面上的点（平滑以后可能挪到边外）：往里收到台面上
    const P = run.map((p, i) => {
      let r = rs[i];
      for (let k = 0; k < 6 && height(c[0] + p.dx * r, c[1] + p.dz * r) < level - 0.5; k++) r -= 0.6;
      return [c[0] + p.dx * r, c[1] + p.dz * r];
    });
    for (let i = 0; i + 1 < P.length; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
      if (L < 0.3) continue;
      const yaw = -Math.atan2(z1 - z0, x1 - x0) * 180 / Math.PI, M = place((x0 + x1) / 2, level, (z0 + z1) / 2, yaw);
      // 外侧（离中心远的一侧）在局部的哪一边：局部 +z 是 (sin yaw', cos yaw') 方向；看它是不是背离中心
      const nx = -(z1 - z0) / L, nz = (x1 - x0) / L, mx = (x0 + x1) / 2 - c[0], mz = (z0 + z1) / 2 - c[1];
      const zo = Math.sign(nx * mx + nz * mz) || 1;    // 法线 (nx, nz) 正是局部的 +z（place 的转角约定）；zo = 外侧在局部 z 的哪一边
      const r = h3(seed, seg++, 3), tint = [(0.95 + 0.12 * r) * tone[0], (0.93 + 0.1 * r) * tone[1], (0.88 + 0.1 * r) * tone[2]];
      bag.add('ashlar', box(L + 0.12, wallH, 0.55).translate(0, 0, 0), M, tint);                               // 胸墙
      if (coping) bag.add('marble', box(L + 0.2, 0.2, 0.8).translate(0, wallH, 0.05 * zo), M);                               // 压顶
      bag.add('ashlar', box(L + 0.3, drop * 0.55, 0.9).translate(0, -drop * 0.55, zo * 0.5), M, tint);           // 裙（上半，规整石）
      bag.add('ashlar', box(L + 0.4, drop * 0.5, 1.1).translate(0, -drop, zo * 0.6), M, [tint[0] * 0.78, tint[1] * 0.76, tint[2] * 0.74]);                       // 裙（下半，老石，往外略鼓）
      if (coping) bag.add('marble', box(L + 0.3, 0.28, 0.35).translate(0, -0.5, zo * 0.95), M);                              // 台边的一道线脚（压在裙顶）
      tris += 60;
      if (piers && i % pierEvery === 0) {
        const Mp = place(x0, level, z0, yaw);
        bag.add('ashlar', box(1.0, wallH + 0.55, 1.0), Mp, [1.04, 1.02, 0.97]);
        bag.add('marble', box(1.2, 0.22, 1.2).translate(0, wallH + 0.55, 0), Mp);
        bag.add('gilt', new THREE.SphereGeometry(0.22, 6, 4).translate(0, wallH + 1.0, 0), Mp);
        tris += 60;
      }
    }
  }
  return tris;
}

export function forecourt(bag, b, { depth = 9, extra = 4, y = null } = {}) {
  const p = b.p, w = p.width + extra, L = p.length / 2, y0 = y ?? (b.y ?? height(b.x, b.z));
  const M = place(b.x, y0, b.z, b.rot || 0);
  bag.add('paving', box(w, 0.35, depth).translate(0, -0.25, L + depth / 2 - 0.2), M);
  bag.add('ashlar', box(w + 0.4, 0.45, 0.5).translate(0, -0.3, L + depth), M, [1.02, 1.0, 0.95]);
  for (const s of [-1, 1]) bag.add('ashlar', box(0.5, 0.45, depth).translate(s * (w / 2 + 0.2), -0.3, L + depth / 2), M, [1.02, 1.0, 0.95]);
  return 40;
}
