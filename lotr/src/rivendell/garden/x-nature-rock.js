// 有棱角的岩块（图三的溪边、岸壁、坐像背后的岩壁）：取代 rock.js 的圆浑石头（用户："石头很丑"——土豆一样的圆球）。
// 与具体布局无关，别的场景也能用。配 rock.js 的 groundMaterial（三向投影岩石材质，要 aRock + color 两个顶点属性）。
//
// 接口：
//   cragGeometry(seed, opts) → 索引 BufferGeometry（单位大小，约 -1..1；底部埋进地里的部分往下伸），带 position / normal 和 aGroove（缝里 0..1）。
//       形状：一组随机切面围成的凸多面体（大的平面、硬的棱）+ 有倾角的层理（一层层往里收，层与层之间一道缝）+ 一两道竖向节理（深缝）+ 一点细的凹凸 + 崩掉的角。
//       opts：{ seg = 28（球面细分）, planes = 11（切面数）, layers = 4（单位高度里的层数）, inset = 0.10（层与层进出的幅度）, joints = 2,
//               groove = 0.07（缝深）, rough = 0.035, flatTop = 0.35（顶面多平：0 圆、1 平）, tilt = 0.18（层理倾角，弧度） }
//   cragMesh(list, material, opts) → Mesh：把一批岩块摆好、按世界坐标算好 aRock（遮蔽 / 湿 / 苔）和 color，合成一个网格（一次绘制）。
//       list 每项：{ x, y, z（底部中心附近；岩块单位几何的原点）, sx, sy, sz（半尺寸，米）, rot（绕 y）, lean = 0（绕水平轴倾斜，弧度）, seed, tone = 1（明暗倍数）, warm = 0（-1..1 冷暖）,
//                    geo: 可选，已经做好的 cragGeometry（同一 seed 的复用） , seg / layers / … 交给 cragGeometry }
//       opts：{ water(x, z) → 那里的水面高（没有水返回 -Infinity）, moss = 0.6（顶面和缝里长苔的程度）, ground(x, z) → 地面高（贴地一圈暗、有土） }
import * as THREE from 'three';
import { hash2, fbm2, vnoise2, smooth } from '../rock.js';

const geoCache = new Map();

/** 有棱角的岩块（单位大小）。见文件开头。 */
export function cragGeometry(seed = 1, opts = {}) {
  const { seg = 28, planes: nP = 11, layers = 4, inset = 0.10, joints = 2, groove = 0.07, rough = 0.035, flatTop = 0.35, tilt = 0.18 } = opts;
  const key = JSON.stringify([seed, seg, nP, layers, inset, joints, groove, rough, flatTop, tilt]);
  if (geoCache.has(key)) return geoCache.get(key);
  const R = (k) => hash2(seed * 131 + 7, k);
  // 切面：法线大致均匀地朝四周（略偏水平：岩块是立着的），离心距 0.72–1.0；顶上一块大平面、底下一块（埋进土里，看不见）
  const P = [];
  for (let k = 0; k < nP; k++) {
    const a = (k + 0.6 * R(k)) / nP * Math.PI * 2, e = (R(k + 40) - 0.45) * 1.1;
    P.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), 0.74 + 0.26 * R(k + 80)]);
  }
  const ta = R(200) * 6.28, tt = 0.12 + 0.25 * R(201);
  P.push([Math.cos(ta) * tt, 1, Math.sin(ta) * tt, 0.62 + 0.3 * (1 - flatTop) + 0.1 * R(202)]);
  P.push([0, -1, 0, 1.3]);
  for (const p of P) { const l = Math.hypot(p[0], p[1], p[2]); p[0] /= l; p[1] /= l; p[2] /= l; }
  // 层理：沿倾斜的法线 bn 分层；每层自己的进出量
  const ba = R(300) * 6.28, bn = [Math.sin(tilt) * Math.cos(ba), Math.cos(tilt), Math.sin(tilt) * Math.sin(ba)];
  const layerOff = R(301);
  // 节理：竖直的平面（过岩块内部某处），缝两边略错开
  const J = [];
  for (let k = 0; k < joints; k++) { const a = R(400 + k) * 3.14; J.push([Math.cos(a), 0, Math.sin(a), (R(410 + k) - 0.5) * 0.9, 0.6 + 0.8 * R(420 + k)]); }
  // 崩角：几个球形的缺口
  const C = [];
  for (let k = 0; k < 3; k++) { const a = R(500 + k) * 6.28, e = (R(510 + k) - 0.2) * 1.2; C.push([Math.cos(a) * Math.cos(e) * 0.95, Math.sin(e) * 0.8, Math.sin(a) * Math.cos(e) * 0.95, 0.25 + 0.2 * R(520 + k)]); }

  const g = new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.72)));
  const pos = g.attributes.position, n = pos.count, gr = new Float32Array(n);
  const v = new THREE.Vector3();
  const s = seed * 7.31;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    // 1. 射线打到凸多面体：r = min(d_k / (n_k · v))；用软的取小，棱稍微倒一点角
    let acc = 0, rMin = 9;
    const rs = [];
    for (const p of P) { const c = v.x * p[0] + v.y * p[1] + v.z * p[2]; if (c > 0.02) { const r = p[3] / c; rs.push(r); rMin = Math.min(rMin, r); } }
    const k = 0.045;
    for (const r of rs) acc += Math.exp(-(r - rMin) / k);
    let r = rMin - k * Math.log(acc);
    r = Math.min(r, 1.6);
    let px = v.x * r, py = v.y * r, pz = v.z * r;
    // 2. 层理：沿 bn 的坐标 h 分层；每层往里收一点（参差），层缝处再凹一道
    const h = px * bn[0] + py * bn[1] + pz * bn[2];
    const lu = (h + 1) * layers / 2 + layerOff + 0.25 * fbm2(px * 1.3 + s, pz * 1.3, 2), li = Math.floor(lu), lf = lu - li;
    const lin = inset * (hash2(li + 50, seed) - 0.3) * (1 - 0.6 * smooth(0.5, 1, v.y));
    const lg = groove * (1 - smooth(0, 0.16, Math.min(lf, 1 - lf))) * (0.5 + 0.8 * hash2(li + 90, seed));
    // 3. 节理（竖向深缝）
    let jg = 0;
    for (const j of J) { const d = px * j[0] + pz * j[2] - j[3]; jg = Math.max(jg, groove * 1.4 * j[4] * (1 - smooth(0, 0.07 + 0.05 * vnoise2(py * 3 + s, j[3] * 9), Math.abs(d)))); }
    // 4. 崩角
    let ch = 0;
    for (const c of C) { const d = Math.hypot(px - c[0], py - c[1], pz - c[2]); if (d < c[3]) ch = Math.max(ch, (c[3] - d) * 0.6); }
    // 5. 细的凹凸（有方向的：沿层理拉长）
    const nz = rough * (fbm2(px * 2.6 + s, py * 5.5 + pz * 1.7, 3) + 0.5 * fbm2(pz * 6.1 - s, py * 9.3 + px, 2));
    const horiz = Math.hypot(v.x, v.z);
    const dr = -lin * horiz - (lg + jg) - ch + nz;
    r = Math.max(0.25, r + dr);
    gr[i] = Math.min(1, (lg + jg) / (groove * 0.9) + ch * 1.5);
    pos.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  g.computeVertexNormals();
  // 两极处的退化三角形会给出零长度的法线：退回到径向
  const N = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(N.getX(i), N.getY(i), N.getZ(i));
    if (!(l > 1e-4)) { v.fromBufferAttribute(pos, i).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  }
  g.setAttribute('aGroove', new THREE.BufferAttribute(gr, 1));
  geoCache.set(key, g);
  return g;
}

/** 把一批岩块并成一个网格，aRock / color 按世界坐标算。见文件开头。 */
export function cragMesh(list, material, opts = {}) {
  const { water = () => -Infinity, moss = 0.6, ground = null } = opts;
  const geos = list.map((b) => b.geo || cragGeometry(b.seed ?? 1, b));
  let nv = 0, ni = 0;
  for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), rock = new Float32Array(nv * 4), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), NM = new THREE.Matrix3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  let vo = 0, io = 0;
  list.forEach((b, bi) => {
    const g = geos[bi], P = g.attributes.position, N = g.attributes.normal, G = g.attributes.aGroove, n = P.count;
    M.compose(p.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.lean || 0, b.rot || 0, (b.lean2 || 0), 'YXZ')), q.set(b.sx, b.sy, b.sz));
    NM.getNormalMatrix(M);
    const tone = b.tone ?? 1, warm = b.warm ?? 0, wetBias = b.wet ?? 0;
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(M);
      q.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
      const k = vo + i;
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
      nrm[k * 3] = q.x; nrm[k * 3 + 1] = q.y; nrm[k * 3 + 2] = q.z;
      const groove = G.getX(i), ly = P.getY(i);
      // 遮蔽：缝里、岩块的下半截（贴地处）暗
      const ao = (1 - 0.55 * groove) * (0.55 + 0.45 * smooth(-0.6, 0.4, ly));
      // 湿：水面附近（水线以上 0.35 米内溅湿）、水下
      const wy = water(p.x, p.z), wet = Number.isFinite(wy) ? Math.min(1, Math.max(wetBias, 1 - smooth(wy - 0.05, wy + 0.45 + 0.25 * vnoise2(p.x * 3, p.z * 3), p.y))) : wetBias;
      // 苔：朝上的面、缝里，背阴（朝北 / 朝镜头这一侧的面）多一点；湿的岩面上没有
      const mn = fbm2(p.x * 0.9 + 3, p.z * 0.9 - p.y * 0.7, 3);
      let cover = moss * (smooth(0.45, 0.85, q.y) * smooth(-0.25, 0.25, mn) + 0.55 * groove * smooth(-0.3, 0.3, mn + 0.2) + 0.25 * smooth(0.1, -0.5, ly) * smooth(-0.2, 0.3, mn));
      if (ground) { const gy = ground(p.x, p.z); cover = Math.max(cover, 0.8 * (1 - smooth(gy - 0.05, gy + 0.3, p.y))); }
      cover *= 1 - wet * 0.85;
      rock[k * 4] = ao; rock[k * 4 + 1] = wet * 0.85; rock[k * 4 + 2] = Math.min(1, cover); rock[k * 4 + 3] = 0;
      // 色调：每块的明暗冷暖 + 岩块内部大块的色斑（锈色、灰白的风化面）
      const blot = vnoise2(p.x * 0.6 + bi, p.y * 0.8 - p.z * 0.6), v0 = tone * (0.86 + 0.28 * blot);
      const w = warm + 0.35 * (vnoise2(p.x * 0.35 + 11, p.y * 0.5 + p.z * 0.35) - 0.5);
      col[k * 3] = v0 * (1 + 0.07 * w); col[k * 3 + 1] = v0 * (1 + 0.01 * w); col[k * 3 + 2] = v0 * (1 - 0.09 * w);
    }
    const I = g.index.array; for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo;
    vo += n; io += I.length;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('aRock', new THREE.BufferAttribute(rock, 4)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  const mesh = new THREE.Mesh(out, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.tris = ni / 3;
  return mesh;
}
