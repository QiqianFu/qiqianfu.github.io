// 人物：胶囊替身（只为给尺度，不做四肢和动作）和坐像（B9 一类）的粗体块。
// 单位米，y 向上，原点在脚底中心。
import * as THREE from 'three';
import { MAT, mergeGeometries } from '../stage.js';
import { Bag, box, tube } from './util.js';

let capsule = null, hatGeo = null;
/** 高 1 的胶囊（半径 0.17），原点在底部。 */
export function capsuleGeometry() {
  if (!capsule) capsule = new THREE.CapsuleGeometry(0.17, 1 - 0.34, 3, 8).translate(0, 0.5, 0);
  return capsule;
}
/** 尖帽（甘道夫）：高 1 的锥，原点在帽檐。用时按人高缩放后放在头顶。 */
export function hatGeometry() {
  if (!hatGeo) hatGeo = mergeGeometries([new THREE.ConeGeometry(0.16, 0.22, 8).translate(0, 0.11, 0), new THREE.CylinderGeometry(0.26, 0.26, 0.015, 10)]);
  return hatGeo;
}

/**
 * 一组替身，一次实例化绘制。list：[{ x, y, z, h, w（胖瘦倍数，矮人约 1.3）, hat（true 就戴尖帽） }]，(x, y, z) 是脚底。
 * 返回 { mesh（胶囊）, hats（尖帽，没有就是 null）, set(i, x, y, z) 更新第 i 个的位置 }。
 */
export function figures(list) {
  const mesh = new THREE.InstancedMesh(capsuleGeometry(), MAT.figure, list.length);
  const hatIdx = list.map((f, i) => (f.hat ? i : -1)).filter((i) => i >= 0);
  const hats = hatIdx.length ? new THREE.InstancedMesh(hatGeometry(), MAT.figure, hatIdx.length) : null;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const set = (i, x, y, z) => {
    const f = list[i], body = f.hat ? f.h * 0.86 : f.h;
    mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q, s.set(body * (f.w ?? 1), body, body * (f.w ?? 1))));
    mesh.instanceMatrix.needsUpdate = true;
    const k = hatIdx.indexOf(i);
    if (k >= 0) { hats.setMatrixAt(k, m.compose(p.set(x, y + body * 0.96, z), q, s.setScalar(f.h * 0.75))); hats.instanceMatrix.needsUpdate = true; }
  };
  list.forEach((f, i) => set(i, f.x ?? 0, f.y ?? 0, f.z ?? 0));
  for (const o of [mesh, hats]) if (o) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
  return { mesh, hats, set };
}

/**
 * 坐像（侧坐、低头、膝上捧着东西的长发女性），几个粗体块拼出坐姿与轮廓，不做脸和衣纹。
 * scale：相对真人的倍数（真人按 1.75 m）。朝向：脸朝 -x（画面左），身体侧对 +z（镜头）；原点在座面以下的基座底面中心。
 * seat：座基（石块）的高（真人尺度，会乘 scale）。返回 Bag（'stone'）。
 */
export function seatedStatue({ scale = 2, seat = 0.45, bow = 28 } = {}) {
  const S = scale, bag = new Bag(), D = Math.PI / 180;
  const add = (geo, x, y, z, rz = 0) => bag.add('stone', geo, new THREE.Matrix4().makeRotationZ(rz * D).setPosition(x * S, y * S, z * S));
  const ell = (rx, ry, rz) => new THREE.IcosahedronGeometry(1, 2).scale(rx * S, ry * S, rz * S);
  const limb = (pts, r) => bag.add('stone', tube(pts.map((p) => p.map((v) => v * S)), r.map((v) => v * S), 7, { cap: true }));
  const y0 = seat;
  // 座基（石块）
  add(box(0.78 * S, seat * S, 0.62 * S), 0.12, 0, 0);
  // 大腿（水平朝 -x）和从膝盖垂到脚的裙摆
  add(ell(0.30, 0.13, 0.22), -0.16, y0 + 0.10, 0);
  add(ell(0.20, (y0 + 0.16) / 2 + 0.04, 0.24), -0.40, (y0 + 0.16) / 2, 0, -6);
  // 躯干：从臀部向前（-x）倾
  add(ell(0.19, 0.36, 0.21), 0.02, y0 + 0.44, 0, bow * 0.55);
  // 头：向前低下
  add(ell(0.11, 0.13, 0.105), -0.15, y0 + 0.86, 0, bow);
  // 长发：头顶 + 从头后一直垂到背下
  add(ell(0.13, 0.12, 0.12), -0.11, y0 + 0.90, 0, bow);
  add(ell(0.10, 0.38, 0.15), 0.13, y0 + 0.56, 0, -8);
  // 两臂：从肩到膝上
  for (const z of [0.17, -0.17]) limb([[-0.04, y0 + 0.66, z], [-0.17, y0 + 0.42, z * 1.05], [-0.38, y0 + 0.26, z * 0.45]], [0.055, 0.05, 0.042]);
  // 膝上捧着的书
  add(box(0.24 * S, 0.05 * S, 0.30 * S), -0.36, y0 + 0.24, 0, -12);
  return bag;
}
