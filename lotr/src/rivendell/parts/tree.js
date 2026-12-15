// 植物零件：有枝干的大树（构图里的前景树单独做形）、伞状老松和团状灌木的单位几何体（配合 util.instances 实例化）。
// 单位米，y 向上，原点在树根。
import * as THREE from 'three';
import { mergeGeometries } from '../stage.js';
import { Bag, tube, bezier } from './util.js';

/**
 * 有枝干的大树。spec：
 *   trunk:    { path: [[x, y, z], …]（从树根往上）, r: [根部半径, …, 顶端半径] 或 [r0, r1] }
 *   branches: [{ path: [[x, y, z], …] 或 { from, ctrl, to }（二次贝塞尔）, r: [r0, r1] }]
 *   crowns:   [{ x, y, z, r, sy, tint }]  树冠团（球，sy 竖向压扁），由调用的人用 util.instances 画（这样树冠能有颜色）
 * 返回 { bag（'wood'：干和枝）, crowns }。
 */
export function bigTree({ trunk, branches = [], crowns = [], sides = 8 }) {
  const bag = new Bag();
  const lerpR = (r, n) => Array.from({ length: n }, (_, i) => (r.length === 2 ? r[0] + (r[1] - r[0]) * (i / (n - 1)) : r[Math.min(r.length - 1, i)]));
  bag.add('wood', tube(trunk.path, lerpR(trunk.r, trunk.path.length), sides));
  for (const b of branches) {
    const path = Array.isArray(b.path) ? b.path : bezier(b.from, b.ctrl, b.to, b.n ?? 8);
    bag.add('wood', tube(path, lerpR(b.r, path.length), Math.max(5, sides - 2), { cap: true }));
  }
  return { bag, crowns };
}

let pineGeo = null, bushGeo = null, blobGeo = null;
/** 伞状老松（意大利石松 / 日本松）：高 1，一段略弯的干，顶上两三层扁平的伞盖（最宽处半径约 0.45）。 */
export function umbrellaPineGeometry() {
  if (!pineGeo) {
    const trunk = tube([[0, 0, 0], [0.03, 0.35, 0], [0.0, 0.62, 0.02], [-0.02, 0.78, 0]], [0.035, 0.028, 0.022, 0.016], 5);
    const pad = (r, y, x = 0, z = 0) => new THREE.IcosahedronGeometry(1, 1).scale(r, r * 0.28, r).translate(x, y, z);
    pineGeo = mergeGeometries([trunk.toNonIndexed(), pad(0.45, 0.82), pad(0.30, 0.93, 0.12, -0.05), pad(0.28, 0.76, -0.22, 0.10)]);
  }
  return pineGeo;
}
/** 团状灌木（修剪成团的松 / 黄杨）：高 1，三四个扁圆团叠在一起，最宽处半径约 0.6，几乎贴地。 */
export function cloudBushGeometry() {
  if (!bushGeo) {
    const b = (r, sy, x, y, z) => new THREE.IcosahedronGeometry(1, 1).scale(r, r * sy, r).translate(x, y, z);
    bushGeo = mergeGeometries([b(0.6, 0.6, 0, 0.36, 0), b(0.42, 0.7, 0.3, 0.55, 0.15), b(0.38, 0.7, -0.28, 0.62, -0.1), b(0.3, 0.8, 0.02, 0.8, 0.05)]);
  }
  return bushGeo;
}
/** 树冠团：半径 1 的球（细分 1 级），配合 instances 摆成大树的树冠或成片的林冠。 */
export function blobGeometry() {
  if (!blobGeo) blobGeo = new THREE.IcosahedronGeometry(1, 1);
  return blobGeo;
}
