// Rivendell 各场景共用的白模零件：树（实例化）、双坡顶的房屋体块、瀑布条带、水雾团。
// 这里只放三个场景都用得上、与具体布局无关的东西；各场景自己的零件放在各自目录里。
// 单位米，y 向上。几何体一律朝外的面为正面；屋面、水是双面材质。
import * as THREE from 'three';
import { MAT, TINT, mergeGeometries, rng } from './stage.js';

/** 把一串三角形顶点（[x, y, z, x, y, z, …]，每 9 个数一个三角形，逆时针为正面）做成带平面法线的几何体。 */
export function triGeometry(tris) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  return g;
}
const quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d);

/**
 * 双坡顶的房屋体块。底面 w（沿 x）× d（沿 z），墙高 wallH，屋脊再高出 roofH、沿 x 方向；原点在底面中心。
 * over：屋檐和山墙外挑的距离。返回 Group（墙体一个网格，屋面一个网格），已设好投影和受影。
 * 屋脊要沿 z 就把返回的 Group 绕 y 转 90 度。roofH 按坡度取：roofH = (d / 2) * tan(坡度)。
 */
export function gableBlock(w, d, wallH, roofH, { wall = MAT.stone, roof = MAT.roof, over = 0.5 } = {}) {
  const x = w / 2, z = d / 2, top = wallH + roofH;
  const box = new THREE.BoxGeometry(w, wallH, d).translate(0, wallH / 2, 0);
  const gables = triGeometry([
    x, wallH, z, x, wallH, -z, x, top, 0,
    -x, wallH, -z, -x, wallH, z, -x, top, 0,
  ]);
  const W = x + over, ze = z + over, ye = wallH - over * (roofH / z);
  const slopes = [];
  quad(slopes, [-W, top, 0], [-W, ye, ze], [W, ye, ze], [W, top, 0]);
  quad(slopes, [W, top, 0], [W, ye, -ze], [-W, ye, -ze], [-W, top, 0]);
  const g = new THREE.Group();
  const body = new THREE.Mesh(mergeGeometries([box, gables]), wall), lid = new THREE.Mesh(triGeometry(slopes), roof);
  for (const m of [body, lid]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
}

let coniferGeo = null, broadleafGeo = null;
/** 针叶树的单位几何体：高 1，底部最宽处半径约 0.2，三层收分的塔形树冠，原点在树根。 */
export function coniferGeometry() {
  if (!coniferGeo) {
    coniferGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.02, 0.03, 0.2, 5).translate(0, 0.1, 0),
      new THREE.ConeGeometry(0.20, 0.50, 7).translate(0, 0.37, 0),
      new THREE.ConeGeometry(0.15, 0.42, 7).translate(0, 0.60, 0),
      new THREE.ConeGeometry(0.10, 0.36, 7).translate(0, 0.82, 0),
    ]);
  }
  return coniferGeo;
}
/** 阔叶树的单位几何体：高 1，圆团状的树冠（半径约 0.42）加一小段树干，原点在树根。 */
export function broadleafGeometry() {
  if (!broadleafGeo) {
    broadleafGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.035, 0.05, 0.36, 5).translate(0, 0.18, 0),
      new THREE.IcosahedronGeometry(0.42, 1).scale(1, 0.86, 1).translate(0, 0.62, 0),
    ]);
  }
  return broadleafGeo;
}

/**
 * 一批树，一次实例化绘制。list 的每一项：{ x, y, z, h, w, tint }
 *   (x, y, z) 树根的位置；h 树高（米）；w 胖瘦（缺省 1，树冠宽度的倍数）；tint 是 TINT 里的名字或线性 [r, g, b]。
 * kind：'conifer' 或 'broadleaf'；seed 决定每棵树绕 y 的转角和明暗的细微差别（每次载入相同）。
 * opts.shadow = false 时这批树不投影（很远的林子可以关掉）。返回 InstancedMesh。
 */
export function trees(list, kind = 'conifer', { seed = 1, shadow = true, jitter = 0.12 } = {}) {
  const geo = kind === 'conifer' ? coniferGeometry() : broadleafGeometry();
  const mesh = new THREE.InstancedMesh(geo, MAT.tree, list.length);
  const R = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((t, i) => {
    const h = t.h ?? 10, w = (t.w ?? 1) * h;
    q.setFromAxisAngle(up, R() * Math.PI * 2);
    m.compose(p.set(t.x, t.y, t.z), q, s.set(w, h, w));
    mesh.setMatrixAt(i, m);
    const rgb = Array.isArray(t.tint) ? t.tint : (TINT[t.tint] || (kind === 'conifer' ? TINT.conifer : TINT.green));
    const k = 1 + (R() * 2 - 1) * jitter;
    mesh.setColorAt(i, c.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  mesh.frustumCulled = false;   // 实例散在很大的范围里，整体不做剔除
  return mesh;
}

/**
 * 瀑布条带。points：从上到下的一串点 [[x, y, z], …]；width：宽度（米），可以是一个数，也可以是和 points 等长的数组；
 * facing：水面大致朝哪个方向（缺省朝 +z）。返回 Mesh（MAT.water，不受光、双面、不投影）。
 */
export function fallRibbon(points, width = 4, { facing = [0, 0, 1], material = MAT.water } = {}) {
  const f = new THREE.Vector3(...facing).normalize(), tan = new THREE.Vector3(), side = new THREE.Vector3();
  const L = [], Rt = [];
  points.forEach((pt, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    tan.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    side.crossVectors(f, tan);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize().multiplyScalar((Array.isArray(width) ? width[i] : width) / 2);
    L.push([pt[0] - side.x, pt[1] - side.y, pt[2] - side.z]); Rt.push([pt[0] + side.x, pt[1] + side.y, pt[2] + side.z]);
  });
  const tris = [];
  for (let i = 0; i + 1 < points.length; i++) quad(tris, L[i], L[i + 1], Rt[i + 1], Rt[i]);
  return new THREE.Mesh(triGeometry(tris), material);
}

/**
 * 水雾团。list 的每一项：{ x, y, z, r, sy }，r 半径（米），sy 竖向压扁的比例（缺省 0.6）。
 * 每团是一个半透明的球，叠起来就是一片雾；返回 InstancedMesh（MAT.mist，不投影）。
 */
export function mist(list, { material = MAT.mist } = {}) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), material, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((t, i) => { m.compose(p.set(t.x, t.y, t.z), q, s.set(t.r, t.r * (t.sy ?? 0.6), t.r)); mesh.setMatrixAt(i, m); });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false; mesh.renderOrder = 10;
  return mesh;
}
