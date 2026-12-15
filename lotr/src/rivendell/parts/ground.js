// 地形网格：给一个高度函数 height(x, z)，在一张不均匀的矩形网格上取样，按坡度把三角形分给两种材质（缓坡 → 土 / 草，陡坡 → 岩）。
// 与布局无关；各场景的 terrain.js 提供高度函数和网格的取样点。单位米，y 向上。
import * as THREE from 'three';
import { MAT } from '../stage.js';

/**
 * 一条轴上的不均匀取样点：从 a 到 b；在 focus 附近间距为 near，离 focus 每远 1 米间距增加 grow 米，最大 far。
 * 用来让镜头附近的网格密、远处疏。
 */
export function axis(a, b, focus, near = 1, grow = 0.02, far = 20) {
  const out = [];
  const step = (x) => Math.min(far, near + Math.abs(x - focus) * grow);
  for (let x = Math.max(a, Math.min(b, focus)); x <= b; x += step(x)) out.push(x);
  for (let x = Math.max(a, Math.min(b, focus)) - step(focus); x >= a; x -= step(x)) out.unshift(x);
  if (out[0] > a) out.unshift(a);
  if (out[out.length - 1] < b) out.push(b);
  return out;
}

/**
 * 高度场网格。xs、zs：取样点（递增）；height(x, z)：高度；steep：法线 y 分量低于它的三角形算陡坡。
 * mats：{ flat, steep } 材质（MAT 的键或 Material）；skip(x, z)：返回 true 的格子不出三角形（比如被建筑台基盖住、或在镜头背后）。
 * classify(x, y, z, ny)：可选，按三角形中心和法线的 y 分量自己决定材质（返回 MAT 的键）；给了它就不用 steep / mats。
 * 返回 Group（每种材质一个网格，受影；cast 决定是否投影）。
 */
export function heightfield({ xs, zs, height, steep = 0.62, mats = { flat: 'ground', steep: 'rock' }, skip = null, cast = true, classify = null }) {
  const nx = xs.length, nz = zs.length, H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = height(xs[i], zs[j]);
  const lists = new Map();
  const pick = classify || ((x, y, z, ny) => (ny < steep ? mats.steep : mats.flat));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const tri = (p, q, r) => {
    a.set(...p); b.set(...q); c.set(...r);
    e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2).normalize();
    const key = pick((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3, e1.y);
    if (!lists.has(key)) lists.set(key, []);
    lists.get(key).push(...p, ...q, ...r);
  };
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    if (skip && skip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue;
    const P = (ii, jj) => [xs[ii], H[jj * nx + ii], zs[jj]];
    // 逆时针（从上往下看）为正面：x 向右、z 向前（朝观者）
    tri(P(i, j), P(i, j + 1), P(i + 1, j + 1));
    tri(P(i, j), P(i + 1, j + 1), P(i + 1, j));
  }
  const g = new THREE.Group();
  for (const [key, list] of lists) {
    if (!list.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, typeof key === 'string' ? MAT[key] : key);
    m.receiveShadow = true; m.castShadow = cast;
    g.add(m);
  }
  return g;
}

/** 平滑插值：x 从 a 到 b 时由 0 平滑变到 1。 */
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 点 (x, z) 到折线 path（[[x, z], …]）的最近距离和那一点在折线上的弧长参数 s（米）与带符号的侧向距离（左正右负，以行进方向为准）。 */
export function nearestOnPath(path, x, z) {
  let best = { d: Infinity, s: 0, side: 0, t: 0, i: 0 }, acc = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-6;
    let t = ((x - ax) * dx + (z - az) * dz) / (L * L); t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: acc + t * L, side: Math.sign(dx * (z - az) - dz * (x - ax)) * d, t, i };
    acc += L;
  }
  return best;
}
