// parts 的底层工具：几何"袋子"（按材质收集、最后每种材质合成一个网格，省绘制次数）、摆放矩阵、沿路径的锥管、通用实例化。
// 与具体布局无关；单位米，y 向上。
//
// 用法约定（parts 里所有零件都遵守）：
//   零件函数返回 Bag（不是 Mesh），里面按材质名（MAT 的键，如 'stone'、'roof'、'dark'）放好已摆在零件局部坐标里的几何体；
//   场景再用 bag.addBag(零件, place(...)) 把零件摆进世界，最后 bag.build() 得到 Group（每种材质一个网格）。
//   这样一个场景所有建筑加起来也只有几次绘制。
//
// 材质键（零件里只写键，不写具体材质）：
//   'stone' 墙、柱、桥   'roof' 屋面   'dark' 门窗洞深处   'paving' 铺地、台阶   'wood' 木作   'metal' 金属件
//   'rail' 栏杆薄片、'lattice' 窗棂薄片、'cage' 镂空穹顶的壳（这三种带 alpha，要用 skin.js 的材质）
//   bag.build() 缺省把键换成 stage.js 的白模材质 MAT[键]；传 { materials: skin() }（见 skin.js）就换成带贴图的那一套。
// 明暗的手工修正：bag.add(键, 几何, 矩阵, [r, g, b]) 的第四个参数给这块几何一个顶点色（乘在反照率上，只有 skin.js 的材质认它），
//   用来压暗廊洞里面、檐下这些阴影图分辨率照顾不到的地方。
import * as THREE from 'three';
import { MAT, mergeGeometries } from '../stage.js';

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** 摆放矩阵：平移 (x, y, z)，绕 y 转 rotY 度（从上往下看逆时针为正），统一缩放 scale（或 [sx, sy, sz]）。 */
export function place(x = 0, y = 0, z = 0, rotY = 0, scale = 1, rotX = 0, rotZ = 0) {
  _e.set(rotX * Math.PI / 180, rotY * Math.PI / 180, rotZ * Math.PI / 180, 'YXZ');
  _q.setFromEuler(_e);
  if (Array.isArray(scale)) _s.set(...scale); else _s.setScalar(scale);
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s);
}

/** 给几何体一个统一的顶点色（线性 [r, g, b]）。 */
export function tintGeometry(g, rgb) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = rgb[0]; c[i * 3 + 1] = rgb[1]; c[i * 3 + 2] = rgb[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** 合并（都已是非索引的）几何体，保留 position / normal / uv / color（没有 color 的补白色）。 */
export function mergeColored(list) {
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1);
  let o = 0;
  for (const g of list) {
    const c = g.attributes.position.count, a = g.attributes;
    pos.set(a.position.array.subarray(0, c * 3), o * 3);
    if (a.normal) nor.set(a.normal.array.subarray(0, c * 3), o * 3);
    if (a.uv) uv.set(a.uv.array.subarray(0, c * 2), o * 2);
    if (a.color) col.set(a.color.array.subarray(0, c * 3), o * 3);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

/**
 * 按面的朝向把世界坐标投成贴图坐标（非索引几何体）：每米 scale 个贴图单位。
 * 竖直的面：u 沿水平方向、v = 高度（砌体的层缝是水平的）；斜面（屋面）：u 沿水平、v 沿坡向上；接近水平的面：u = x、v = z。
 * 这样所有墙、屋面的纹理都是同一个真实尺度，零件不用自己摆 uv。
 */
export function boxProjectUV(g, scale = 1) {
  const p = g.attributes.position.array, n = g.attributes.position.count, uv = new Float32Array(n * 2);
  for (let i = 0; i + 2 < n; i += 3) {
    const o = i * 3;
    const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2];
    const bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const h = Math.hypot(nx, nz);
    for (let k = 0; k < 3; k++) {
      const x = p[o + k * 3], y = p[o + k * 3 + 1], z = p[o + k * 3 + 2];
      let u, v;
      if (h < 0.3) { u = x; v = z; }
      else {
        const tx = nz / h, tz = -nx / h;                    // 水平切向
        u = x * tx + z * tz;
        v = (y * h * h - ny * (x * nx + z * nz)) / h;       // 沿坡向上：b = n × t
      }
      uv[(i + k) * 2] = u * scale; uv[(i + k) * 2 + 1] = v * scale;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** 按材质收集几何体的袋子。键是 MAT 的名字（字符串），也可以直接给一个 Material 对象当键。 */
export class Bag {
  constructor() { this.parts = new Map(); }
  /** 放一个几何体进来；matrix 给了就先变换（几何体会被复制，原件不动）；tint 给了就带上顶点色（线性 [r, g, b]）。 */
  add(mat, geo, matrix = null, tint = null) {
    let g = geo.index ? geo.toNonIndexed() : ((matrix || tint) ? geo.clone() : geo);
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (tint) tintGeometry(g, tint);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  /** 把另一个袋子整个摆进来。 */
  addBag(bag, matrix = null) {
    for (const [mat, list] of bag.parts) for (const g of list) this.add(mat, g, matrix || new THREE.Matrix4());
    return this;
  }
  /** 把材质键换掉（比如把一栋房子的 'stone' 墙换成 'bluewood'）：map = { 旧键: 新键 }。返回自己。 */
  rekey(map) {
    for (const [from, to] of Object.entries(map)) {
      if (!this.parts.has(from)) continue;
      const list = this.parts.get(from); this.parts.delete(from);
      this.parts.set(to, (this.parts.get(to) || []).concat(list));
    }
    return this;
  }
  /** 三角形总数（查预算用）。 */
  get triangles() { let n = 0; for (const list of this.parts.values()) for (const g of list) n += g.attributes.position.count / 3; return n; }
  /**
   * 合成：每种材质一个网格。shadow 决定是否投影。返回 Group。
   * materials：{ 键: Material } 把材质键换成另一套材质（缺省 MAT[键]；见 skin.js）；
   * project：{ 键: 每米多少个贴图单位 } 这些键的几何体按面的朝向重新投 uv（boxProjectUV）；
   * noShadow：这些键的网格不投影（带 alpha 的薄片）。
   */
  build({ shadow = true, receive = true, name = '', materials = null, project = null, noShadow = [] } = {}) {
    const group = new THREE.Group(); group.name = name;
    for (const [mat, list] of this.parts) {
      if (!list.length) continue;
      const key = typeof mat === 'string' ? mat : null;
      const material = key ? ((materials && materials[key]) || MAT[key]) : mat;
      if (!material) { console.warn('parts：没有这个材质键', key); continue; }
      const colored = list.some((g) => g.attributes.color) || !!materials;
      const geo = colored ? mergeColored(list) : mergeGeometries(list);
      if (project && key && project[key]) boxProjectUV(geo, project[key]);
      const m = new THREE.Mesh(geo, material);
      m.castShadow = shadow && !noShadow.includes(key); m.receiveShadow = receive; m.name = (name ? name + ':' : '') + (key || 'custom');
      group.add(m);
    }
    return group;
  }
}

/** 底面中心在原点的盒子（w 沿 x、h 沿 y、d 沿 z）。 */
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
/** 底面中心在原点的圆柱 / 圆台。 */
export const cyl = (rTop, rBot, h, sides = 8) => new THREE.CylinderGeometry(rTop, rBot, h, sides).translate(0, h / 2, 0);

/**
 * 沿折线的锥管（树枝、拱肋、扶手）。points：[[x, y, z], …]；radii：一个数，或与 points 等长的数组；sides：截面边数。
 * 两端不封口（埋进别的东西里即可）；cap = true 时末端封一个尖。返回带平滑法线的 BufferGeometry。
 */
export function tube(points, radii, sides = 6, { cap = false } = {}) {
  const n = points.length, P = points.map((p) => new THREE.Vector3(...p));
  const pos = [], idx = [];
  let normal = new THREE.Vector3();
  const tan = new THREE.Vector3(), bin = new THREE.Vector3(), prevT = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    tan.subVectors(b, a).normalize();
    if (i === 0) {
      const ref = Math.abs(tan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      normal.crossVectors(tan, ref).normalize();
    } else {
      // 平行移动：把上一个法向转到新的切向上，截面不会拧
      const axis = new THREE.Vector3().crossVectors(prevT, tan);
      const s = axis.length();
      if (s > 1e-6) normal.applyAxisAngle(axis.normalize(), Math.atan2(s, prevT.dot(tan)));
      normal.sub(tan.clone().multiplyScalar(normal.dot(tan))).normalize();
    }
    prevT.copy(tan);
    bin.crossVectors(tan, normal);
    const r = Array.isArray(radii) ? radii[i] : radii;
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2, c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      pos.push(P[i].x + normal.x * c + bin.x * s, P[i].y + normal.y * c + bin.y * s, P[i].z + normal.z * c + bin.z * s);
    }
  }
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + (k + 1) % sides, c = a + sides, d = b + sides;
    idx.push(a, c, b, b, c, d);
  }
  if (cap) {
    const tip = pos.length / 3, last = P[n - 1], t2 = new THREE.Vector3().subVectors(P[n - 1], P[n - 2]).normalize();
    const rr = Array.isArray(radii) ? radii[n - 1] : radii;
    pos.push(last.x + t2.x * rr * 2, last.y + t2.y * rr * 2, last.z + t2.z * rr * 2);
    for (let k = 0; k < sides; k++) idx.push((n - 1) * sides + k, tip, (n - 1) * sides + (k + 1) % sides);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** 二次贝塞尔折线：从 a 经控制点 c 到 b，n 段。用来给树枝、拱肋生成弯曲的路径。 */
export function bezier(a, c, b, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]));
  }
  return out;
}

/** 把 kit.js 返回的 Group（如 gableBlock）拆进袋子：按网格的材质找回 MAT 的名字。 */
export function bagFromGroup(group, bag = new Bag(), matrix = null) {
  const names = new Map(Object.entries(MAT).map(([k, v]) => [v, k]));
  group.updateMatrixWorld(true);
  group.traverse((m) => {
    if (!m.isMesh) return;
    const mm = m.matrixWorld.clone();
    if (matrix) mm.premultiply(matrix);
    bag.add(names.get(m.material) || m.material, m.geometry, mm);
  });
  return bag;
}

/**
 * 通用实例化（kit.trees 的推广：任意单位几何体）。list 的每一项 { x, y, z, h, w, tint, rot, lean }：
 *   (x, y, z) 原点位置；h 竖向缩放；w 水平缩放（缺省等于 h，是 h 的倍数时写 wk）；wk 胖瘦倍数；tint：TINT 名或 [r, g, b]；
 *   rot：绕 y 的转角（弧度，缺省由 seed 随机）；lean：向随机方向倾斜的角度（弧度）。
 * 返回 InstancedMesh（材质缺省 MAT.tree，颜色由实例给）。
 */
export function instances(list, geometry, { seed = 1, shadow = true, jitter = 0.12, material = MAT.tree, tints = {} } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, list.length));
  mesh.count = list.length;
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  const R = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  list.forEach((t, i) => {
    const h = t.h ?? 1, w = t.w ?? h * (t.wk ?? 1);
    const rot = t.rot ?? R() * Math.PI * 2, la = R() * Math.PI * 2;
    _e.set((t.lean || 0) * Math.cos(la), rot, (t.lean || 0) * Math.sin(la), 'YXZ');
    q.setFromEuler(_e);
    m.compose(p.set(t.x, t.y, t.z), q, sc.set(w, h, w));
    mesh.setMatrixAt(i, m);
    const rgb = Array.isArray(t.tint) ? t.tint : (tints[t.tint] || [0.3, 0.3, 0.2]);
    const k = 1 + (R() * 2 - 1) * jitter;
    mesh.setColorAt(i, c.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}
