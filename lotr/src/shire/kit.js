// 霍比屯场景的公共工具：随机数、噪声、几何体合并器（Kit）、常用几何体、用画布现画的贴图。
// 和项目里别的部分一样：没有外部资产，一切在载入时由代码生成；固定种子，每次载入相同。
// 坐标：米，y 向上，−z 是北，+x 是东。
import * as THREE from 'three';

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;

/** 固定种子的随机数（0..1）。 */
export function rng(seed) {
  let s = (Math.imul(seed | 0, 2654435761) + 1013904223) >>> 0;
  const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  f(); f(); f();
  return f;
}

/** 值噪声。n2(x, y) ∈ [0, 1]；fbm 是分形叠加；tfbm 是可平铺的（per 是基频下的整数周期）。 */
export function makeNoise(seed = 1) {
  const r = rng(seed), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; }
  const P = new Uint8Array(512); for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const G = new Float32Array(256); for (let i = 0; i < 256; i++) G[i] = r();
  const lat = (xi, yi) => G[P[P[xi & 255] + (yi & 255)]];
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = lat(xi, yi), b = lat(xi + 1, yi), c = lat(xi, yi + 1), d = lat(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, oct = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * n2(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= 0.5; f *= 2.03; } return s / n; };
  const tn2 = (x, y, per) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const m = (k) => ((k % per) + per) % per;
    const a = lat(m(xi), m(yi)), b = lat(m(xi + 1), m(yi)), c = lat(m(xi), m(yi + 1)), d = lat(m(xi + 1), m(yi + 1));
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const tfbm = (x, y, per, oct = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * tn2(x * f, y * f, per * f); n += a; a *= 0.5; f *= 2; } return s / n; };
  return { n2, fbm, tfbm };
}

/** 平移 + 绕 y / x / z 旋转 + 缩放（顺序：先缩放，再 z、x、y 旋转，最后平移）。 */
export function T(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  return m.compose(new THREE.Vector3(x, y, z), q, sc);
}

const _nm = new THREE.Matrix3(), _c = new THREE.Color();
/**
 * 几何体合并器。往里加带颜色的几何体（按材质名分桶），最后每个桶合成一个网格。
 * add(key, geo, local, color, { uv, uvScale })
 *   geo 按真实尺寸建；local 是它在当前坐标系里的摆放矩阵（可为 null）；push / pop 是坐标系栈。
 *   color：十六进制 sRGB 数、THREE.Color，或 (x, y, z, out) => void（按变换前的局部坐标给每个顶点上色，写进 out）。
 *   uv：'box'（按变换前的局部坐标做盒式投影，1 个贴图单位 = uvScale 米）、'world'（按变换后的坐标）、'keep'（用几何体自带的 uv × 1/uvScale）。
 */
export class Kit {
  constructor(seed = 7) { this.b = new Map(); this.stack = [new THREE.Matrix4()]; this.jr = rng(seed); }
  get m() { return this.stack[this.stack.length - 1]; }
  push(mat) { this.stack.push(this.m.clone().multiply(mat)); return this; }
  pop() { this.stack.pop(); return this; }
  add(key, geo, local = null, color = 0xffffff, { uv = 'box', uvScale = 1, jitter = key !== 'sign' && key !== 'glass' } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.attributes.position.array, n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    const nor = g.attributes.normal.array, suv = g.attributes.uv ? g.attributes.uv.array : null;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
    const mat = local ? this.m.clone().multiply(local) : this.m, e = mat.elements;
    _nm.getNormalMatrix(mat); const ne = _nm.elements;
    const fn = typeof color === 'function' ? color : null;
    if (!fn) { if (color && color.isColor) _c.copy(color); else _c.set(color); }
    const k = 1 / uvScale;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      P[i * 3] = wx; P[i * 3 + 1] = wy; P[i * 3 + 2] = wz;
      const nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      let ax = ne[0] * nx + ne[3] * ny + ne[6] * nz, ay = ne[1] * nx + ne[4] * ny + ne[7] * nz, az = ne[2] * nx + ne[5] * ny + ne[8] * nz;
      const l = Math.hypot(ax, ay, az) || 1; N[i * 3] = ax / l; N[i * 3 + 1] = ay / l; N[i * 3 + 2] = az / l;
      if (fn) { fn(x, y, z, _c); }
      C[i * 3] = _c.r; C[i * 3 + 1] = _c.g; C[i * 3 + 2] = _c.b;
      if (uv === 'keep' && suv) { U[i * 2] = suv[i * 2] * k; U[i * 2 + 1] = suv[i * 2 + 1] * k; }
    }
    if (uv !== 'keep') {
      const S = uv === 'world' ? P : pos, SN = uv === 'world' ? N : nor;
      // 贴图的 v 方向顺着这一件东西最长的那条边（木条的纹顺着木条走）；差不多一样长时取竖直方向
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < n; i++) { const x = S[i * 3], y = S[i * 3 + 1], z = S[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const ex = x1 - x0, ey = y1 - y0, ez = z1 - z0, mx = Math.max(ex, ey, ez), long = ey >= 0.9 * mx ? 1 : ex >= ez ? 0 : 2;
      for (let t = 0; t < n; t += 3) {
        // 按这个三角形的平均法线选投影面
        const fx = Math.abs(SN[t * 3] + SN[t * 3 + 3] + SN[t * 3 + 6]), fy = Math.abs(SN[t * 3 + 1] + SN[t * 3 + 4] + SN[t * 3 + 7]), fz = Math.abs(SN[t * 3 + 2] + SN[t * 3 + 5] + SN[t * 3 + 8]);
        const ax = fy >= fx && fy >= fz ? [0, 2] : fx >= fz ? [2, 1] : [0, 1];
        if (ax[0] === long) ax.reverse();
        for (let j = 0; j < 3; j++) { const i = t + j; U[i * 2] = S[i * 3 + ax[0]] * k; U[i * 2 + 1] = S[i * 3 + ax[1]] * k; }
      }
    }
    if (jitter) {   // 每一件的贴图都错开一个随机的位置，相邻的两块木板、两面墙不会是同一段花纹
      const ju = this.jr() * 13.7, jv = this.jr() * 9.3;
      for (let i = 0; i < n; i++) { U[i * 2] += ju; U[i * 2 + 1] += jv; }
    }
    if (!this.b.has(key)) this.b.set(key, []);
    this.b.get(key).push({ P, N, U, C, n });
    return this;
  }
  /** 每个桶合成一个网格。mats[key] 是材质；opts[key] = { cast, receive }（缺省都为真）。 */
  build(mats, opts = {}) {
    const group = new THREE.Group();
    for (const [key, parts] of this.b) {
      if (!mats[key]) throw new Error('Kit: no material for bucket "' + key + '"');
      const n = parts.reduce((a, p) => a + p.n, 0);
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
      let o = 0;
      for (const p of parts) { P.set(p.P, o * 3); N.set(p.N, o * 3); U.set(p.U, o * 2); C.set(p.C, o * 3); o += p.n; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      const mesh = new THREE.Mesh(g, mats[key]);
      const f = opts[key] || {};
      mesh.castShadow = f.cast !== false; mesh.receiveShadow = f.receive !== false;
      mesh.name = key;
      group.add(mesh);
    }
    return group;
  }
}

// ------------------------------------------------------------------ 常用几何体（都按真实尺寸，底面在 y = 0）
export const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
export const cylG = (rTop, rBot, h, seg = 10, open = false) => new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open).translate(0, h / 2, 0);
export const sphG = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
export const discG = (r, seg = 32) => new THREE.CircleGeometry(r, seg);

/** 不带索引的三角形网格的小工具：往数组里推一个四边形（a b c d 逆时针）和它的法线、uv。 */
function quad(P, N, U, a, b, c, d, n, ua, ub, uc, ud) {
  P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < 6; i++) N.push(...n);
  U.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
}
function finish(P, N, U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/**
 * 圆环板：xy 平面里内径 rIn、外径 rOut 的圆环（a0..a1 弧度，缺省整圈），沿 z 从 0 拉到 depth。
 * 有正面（+z）、外壁、内壁；uv = (径向距离, 沿弧的距离)，砖贴图横着的砖就成了放射状的券砖。
 */
export function ringG(rIn, rOut, depth, seg = 32, a0 = 0, a1 = TAU) {
  const P = [], N = [], U = [], rm = (rIn + rOut) / 2;
  for (let i = 0; i < seg; i++) {
    const t0 = a0 + (a1 - a0) * i / seg, t1 = a0 + (a1 - a0) * (i + 1) / seg;
    const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
    // 正面
    quad(P, N, U, [rIn * c0, rIn * s0, depth], [rOut * c0, rOut * s0, depth], [rOut * c1, rOut * s1, depth], [rIn * c1, rIn * s1, depth], [0, 0, 1],
      [0, t0 * rm], [rOut - rIn, t0 * rm], [rOut - rIn, t1 * rm], [0, t1 * rm]);
    // 外壁
    P.push(rOut * c0, rOut * s0, 0, rOut * c1, rOut * s1, 0, rOut * c1, rOut * s1, depth, rOut * c0, rOut * s0, 0, rOut * c1, rOut * s1, depth, rOut * c0, rOut * s0, depth);
    N.push(c0, s0, 0, c1, s1, 0, c1, s1, 0, c0, s0, 0, c1, s1, 0, c0, s0, 0);
    U.push(0, t0 * rm, 0, t1 * rm, depth, t1 * rm, 0, t0 * rm, depth, t1 * rm, depth, t0 * rm);
    // 内壁
    P.push(rIn * c1, rIn * s1, 0, rIn * c0, rIn * s0, 0, rIn * c0, rIn * s0, depth, rIn * c1, rIn * s1, 0, rIn * c0, rIn * s0, depth, rIn * c1, rIn * s1, depth);
    N.push(-c1, -s1, 0, -c0, -s0, 0, -c0, -s0, 0, -c1, -s1, 0, -c0, -s0, 0, -c1, -s1, 0);
    U.push(0, t1 * rm, 0, t0 * rm, depth, t0 * rm, 0, t1 * rm, depth, t0 * rm, depth, t1 * rm);
  }
  return finish(P, N, U);
}

/** 拱形轮廓（超椭圆）：从左脚 (−W/2, 0) 经拱顶 (0, H) 到右脚 (W/2, 0) 的一串点。p 越大肩越方。 */
export function archProfile(W, H, p = 2.4, n = 28) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const th = Math.PI * (1 - i / n), c = Math.cos(th), s = Math.sin(th);
    pts.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / p) * W / 2, Math.pow(Math.abs(s), 2 / p) * H]);
  }
  return pts;
}
/** 轮廓上横坐标 u 处的高度（超椭圆的解析式）。 */
export const archY = (W, H, p, u) => { const a = Math.abs(2 * u / W); return a >= 1 ? 0 : H * Math.pow(1 - Math.pow(a, p), 1 / p); };

/**
 * 两条拱形轮廓之间的"拱带"：内轮廓 inner、外轮廓 outer（点数相同），沿 z 从 z0 拉到 z1。
 * 有正面（z1 处两条轮廓之间的那一圈）、外表面（朝外）、内表面（朝里）。用来做草皮屋檐、木拱梁。
 */
export function archBandG(inner, outer, z0, z1, { front = true, outside = true, inside = true } = {}) {
  const P = [], N = [], U = [], n = inner.length;
  const nrm = (pts, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [ty / l, -tx / l]; };
  let s = 0;
  for (let i = 0; i < n - 1; i++) {
    const a = inner[i], b = inner[i + 1], c = outer[i], d = outer[i + 1];
    const ds = Math.hypot(d[0] - c[0], d[1] - c[1]), s1 = s + ds;
    if (front) quad(P, N, U, [a[0], a[1], z1], [b[0], b[1], z1], [d[0], d[1], z1], [c[0], c[1], z1], [0, 0, 1], [s, 0], [s1, 0], [s1, 0.3], [s, 0.3]);
    if (outside) {
      const n0 = nrm(outer, i), n1 = nrm(outer, i + 1);
      P.push(c[0], c[1], z1, d[0], d[1], z0, c[0], c[1], z0, c[0], c[1], z1, d[0], d[1], z1, d[0], d[1], z0);
      N.push(-n0[0], -n0[1], 0, -n1[0], -n1[1], 0, -n0[0], -n0[1], 0, -n0[0], -n0[1], 0, -n1[0], -n1[1], 0, -n1[0], -n1[1], 0);
      U.push(s, z1, s1, z0, s, z0, s, z1, s1, z1, s1, z0);
    }
    if (inside) {
      const n0 = nrm(inner, i), n1 = nrm(inner, i + 1);
      P.push(a[0], a[1], z0, b[0], b[1], z1, a[0], a[1], z1, a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1);
      N.push(n0[0], n0[1], 0, n1[0], n1[1], 0, n0[0], n0[1], 0, n0[0], n0[1], 0, n1[0], n1[1], 0, n1[0], n1[1], 0);
      U.push(s, z0, s1, z1, s, z1, s, z0, s1, z0, s1, z1);
    }
    s = s1;
  }
  return finish(P, N, U);
}

/** 拱形墙面（xy 平面，朝 +z），上面可以开圆洞：holes = [{ x, y, r }]。 */
export function archFaceG(profile, holes = []) {
  const sh = new THREE.Shape();
  sh.moveTo(profile[0][0], profile[0][1]);
  for (let i = 1; i < profile.length; i++) sh.lineTo(profile[i][0], profile[i][1]);
  sh.closePath();
  for (const h of holes) { const p = new THREE.Path(); p.absarc(h.x, h.y, h.r, 0, TAU, true); sh.holes.push(p); }
  return new THREE.ShapeGeometry(sh, 28);
}

/** 一块石头：棱角磨圆、顶点略微错动的方块（单位大小，用缩放定尺寸）。 */
export function rockG(seed = 1, round = 0.5, jitter = 0.07) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, v = new THREE.Vector3();
  const h = (x, y, z, k) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + k * 4.137 + seed * 9.31) * 43758.5453; return s - Math.floor(s) - 0.5; };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const x = v.x, y = v.y, z = v.z, l = v.length() || 1;
    v.lerp(new THREE.Vector3(x / l * 0.62, y / l * 0.62, z / l * 0.62), round);
    v.x += h(x, y, z, 1) * jitter * 2; v.y += h(x, y, z, 2) * jitter * 2; v.z += h(x, y, z, 3) * jitter * 2;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ 贴图（画布现画）
export function canvasTex(w, h, draw, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/**
 * 木板：四块竖向的板，每块的底色、纹路、节疤、裂缝、风化的灰白都不同。灰阶（乘顶点色得到各种漆色 / 木色）。
 * 一张图 256 × 1024；材质里设 repeat 让它对应 1 米宽、4 米长，板宽 0.25 米。着色器里每块板再沿长度错开一个随机量（weather 的 board 选项）。
 * 返回 { map, bump }。
 */
export function woodTex(seed = 3) {
  const W = 256, H = 1024, BW = W / 4, r = rng(seed), boards = [];
  for (let k = 0; k < 4; k++) {
    const b = { tone: 0.72 + r() * 0.36, grain: [], knots: [], cracks: [], grey: [] };
    for (let i = 0; i < 26; i++) b.grain.push({ x: r() * BW, w: 0.5 + r() * 1.6, a: 2 + r() * 7, f: 0.002 + r() * 0.006, ph: r() * 6.3, v: r() });
    for (let i = 0; i < 1 + ((r() * 3) | 0); i++) b.knots.push({ x: 10 + r() * (BW - 20), y: r() * H, s: 3 + r() * 6 });
    for (let i = 0; i < 2 + ((r() * 4) | 0); i++) b.cracks.push({ x: 6 + r() * (BW - 12), y: r() * H, l: 40 + r() * 260 });
    for (let i = 0; i < 3; i++) b.grey.push({ y: r() * H, l: 80 + r() * 300, a: 0.15 + r() * 0.3 });
    boards.push(b);
  }
  const paint = (g, bump) => {
    g.fillStyle = bump ? '#202020' : '#2a2016'; g.fillRect(0, 0, W, H);
    boards.forEach((b, k) => {
      const x0 = k * BW + 2, v = Math.round(255 * b.tone * (bump ? 0.62 : 0.82));
      g.fillStyle = bump ? rgb(150, 150, 150) : rgb(v, v * 0.95, v * 0.88); g.fillRect(x0, 0, BW - 4, H);
      g.save(); g.beginPath(); g.rect(x0, 0, BW - 4, H); g.clip();
      for (const q of b.grain) {   // 纹：微微摆动的竖线
        const c = bump ? 70 + q.v * 120 : 90 + q.v * 120;
        g.strokeStyle = rgb(c, c * 0.93, c * 0.84, 0.35 + q.v * 0.3); g.lineWidth = q.w; g.beginPath();
        for (let y = -8; y <= H + 8; y += 8) { const x = x0 + q.x + Math.sin(y * q.f * 6.283 + q.ph) * q.a; y < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke();
      }
      for (const kn of b.knots) {   // 节疤：纹在它周围绕开
        for (let i = 4; i >= 0; i--) { const c = bump ? 40 + i * 25 : 50 + i * 18; g.fillStyle = rgb(c, c * 0.86, c * 0.7, 0.75); g.beginPath(); g.ellipse(x0 + kn.x, kn.y, kn.s * (0.5 + i * 0.35), kn.s * (1.2 + i * 0.9), 0, 0, TAU); g.fill(); }
      }
      for (const c of b.cracks) { g.strokeStyle = bump ? 'rgba(0,0,0,0.85)' : 'rgba(25,18,10,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 + c.x, c.y); let x = x0 + c.x; for (let y = c.y; y < c.y + c.l; y += 6) { x += (r() - 0.5) * 1.6; g.lineTo(x, y); } g.stroke(); }
      if (!bump) for (const q of b.grey) { const gr = g.createLinearGradient(0, q.y, 0, q.y + q.l); gr.addColorStop(0, 'rgba(170,170,165,0)'); gr.addColorStop(0.5, `rgba(170,170,165,${q.a})`); gr.addColorStop(1, 'rgba(170,170,165,0)'); g.fillStyle = gr; g.fillRect(x0, q.y, BW - 4, q.l); }
      g.restore();
    });
    const q = rng(seed + 5);
    for (let i = 0; i < 5000; i++) { const c = q() * 255; g.fillStyle = rgb(c, c * 0.95, c * 0.85, 0.06); g.fillRect(q() * W, q() * H, 1, 1 + q() * 5); }
  };
  return { map: canvasTex(W, H, (g) => paint(g, false)), bump: canvasTex(W, H, (g) => paint(g, true), { srgb: false }) };
}

/** 砖：顺砌，一张图 = 0.9 米见方（12 皮 × 4 块）。返回 { map, bump }。 */
export function brickTex(seed = 5) {
  const S = 256, rows = 12, cols = 4, bh = S / rows, bw = S / cols;
  const lay = []; const r = rng(seed);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) lay.push({ x: i * bw + (j % 2) * bw / 2, y: j * bh, t: r(), u: r(), v: r() });
  const paint = (g, bump) => {
    g.fillStyle = bump ? '#303030' : '#8d8274'; g.fillRect(0, 0, S, S);
    for (const b of lay) {
      const col = bump ? rgb(150 + b.u * 60, 150 + b.u * 60, 150 + b.u * 60)
        : rgb(lerp(128, 176, b.t) + b.u * 18, lerp(66, 98, b.t) + b.u * 10, lerp(48, 70, b.t) + b.v * 14);
      g.fillStyle = col;
      for (const dx of [0, -S]) g.fillRect(b.x + dx + 1.5, b.y + 1.5, bw - 3, bh - 3);
      if (!bump && b.v > 0.72) { g.fillStyle = rgb(70, 52, 44, 0.45); for (const dx of [0, -S]) g.fillRect(b.x + dx + 1.5, b.y + 1.5, bw - 3, bh - 3); }
    }
    const q = rng(seed + 9);
    for (let i = 0; i < 2600; i++) { const v = q() * 255; g.fillStyle = bump ? rgb(v, v, v, 0.10) : rgb(v * 0.5, v * 0.45, v * 0.35, 0.07); g.fillRect(q() * S, q() * S, 1 + q() * 2, 1 + q() * 2); }
    if (!bump) for (let i = 0; i < 26; i++) { g.fillStyle = rgb(70, 96, 40, 0.10 + q() * 0.12); g.beginPath(); g.ellipse(q() * S, q() * S, 6 + q() * 16, 4 + q() * 9, q() * 3, 0, TAU); g.fill(); }
  };
  return { map: canvasTex(S, S, (g) => paint(g, false)), bump: canvasTex(S, S, (g) => paint(g, true), { srgb: false }) };
}

/** 毛石墙：一皮皮长短不一的石块，一张图 = 1.2 米见方。返回 { map, bump }。 */
export function stoneTex(seed = 8) {
  const S = 256, r = rng(seed), stones = [];
  let y = 0;
  while (y < S) {
    const h = Math.min(S - y, 18 + r() * 16 | 0); let x = -(r() * 30 | 0);
    while (x < S) { const w = 22 + r() * 44 | 0; stones.push({ x, y, w, h, t: r(), u: r() }); x += w; }
    y += h;
  }
  const rr = (g, x, y, w, h, rad) => { g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  const paint = (g, bump) => {
    g.fillStyle = bump ? '#202020' : '#4c463c'; g.fillRect(0, 0, S, S);
    for (const s of stones) {
      const v = 120 + s.t * 70;
      g.fillStyle = bump ? rgb(130 + s.u * 100, 130 + s.u * 100, 130 + s.u * 100) : rgb(v + s.u * 12, v * 0.97, v * 0.9 - s.u * 10);
      for (const dx of [0, S]) rr(g, s.x + dx + 2, s.y + 2, s.w - 4, s.h - 4, 5);
    }
    const q = rng(seed + 3);
    for (let i = 0; i < 3200; i++) { const v = q() * 255; g.fillStyle = bump ? rgb(v, v, v, 0.12) : rgb(v, v * 0.96, v * 0.88, 0.07); g.fillRect(q() * S, q() * S, 1 + q() * 3, 1 + q() * 3); }
    if (!bump) for (let i = 0; i < 40; i++) { g.fillStyle = q() > 0.5 ? rgb(84, 110, 48, 0.16) : rgb(190, 190, 160, 0.12); g.beginPath(); g.ellipse(q() * S, q() * S, 5 + q() * 14, 3 + q() * 8, q() * 3, 0, TAU); g.fill(); }
  };
  return { map: canvasTex(S, S, (g) => paint(g, false)), bump: canvasTex(S, S, (g) => paint(g, true), { srgb: false }) };
}

/** 灰泥 / 一般涂装面：很淡的斑驳。灰阶。 */
export function plasterTex(seed = 11) {
  const S = 256, n = makeNoise(seed);
  return canvasTex(S, S, (g) => {
    const im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = 205 + 50 * n.tfbm(x / 32, y / 32, 8, 4) - 14 * (n.tfbm(x / 6, y / 6, 43, 2) > 0.62 ? 1 : 0);
      const i = (y * S + x) * 4; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}

/**
 * 树皮：竖向的深沟把树皮分成一块块长条的鳞片，沟会分叉、合拢，鳞片上有横向的裂纹。
 * 一张图 256 × 512，材质里设 repeat 让它对应绕树 0.5 米、沿树 1 米（limb 给的 uv 是米）。
 */
export function barkTex(seed = 13) {
  const W = 256, H = 512, r = rng(seed);
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#5e5042'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {   // 鳞片：长条、两头尖
      const x = r() * W, y = r() * H, w = 6 + r() * 14, h = 30 + r() * 110, v = 95 + r() * 80;
      for (const dx of [0, -W, W]) for (const dy of [0, -H, H]) {
        g.fillStyle = rgb(v, v * 0.9, v * 0.78, 0.9); g.beginPath(); g.ellipse(x + dx, y + dy, w / 2, h / 2, (r() - 0.5) * 0.15, 0, TAU); g.fill();
      }
    }
    for (let i = 0; i < 34; i++) {   // 沟：顺着树长的、摆动的深线
      let x = r() * W; const lw = 1.5 + r() * 3.5;
      g.strokeStyle = 'rgba(28,22,16,0.85)'; g.lineWidth = lw; g.beginPath(); g.moveTo(x, -10);
      for (let y = -10; y <= H + 10; y += 10) { x += (r() - 0.5) * 5; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H; g.strokeStyle = 'rgba(35,28,20,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + r() * 9, y + (r() - 0.5) * 3); g.stroke(); }   // 横裂
    for (let i = 0; i < 4000; i++) { const c = r() * 255; g.fillStyle = rgb(c, c * 0.92, c * 0.8, 0.07); g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
  });
}

/**
 * 叶簇：一张带透明的图，上面是一小枝叶子（十几片）。树冠由很多张这样的小卡片拼成。
 * kind = 'broad'（阔叶：橡树、果树、灌木）或 'needle'（松针簇）。灰绿色，具体的绿由顶点色定。
 */
export function leafTex(kind = 'broad', seed = 17) {
  const S = 256, r = rng(seed);
  const t = canvasTex(S, S, (g) => {
    g.clearRect(0, 0, S, S);
    if (kind === 'needle') {
      for (let k = 0; k < 13; k++) {
        const cx = S / 2 + (r() - 0.5) * S * 0.56, cy = S / 2 + (r() - 0.5) * S * 0.56;
        for (let i = 0; i < 46; i++) {
          const a = r() * TAU, l = 18 + r() * 26, v = 150 + r() * 100;
          g.strokeStyle = rgb(v * 0.8, v, v * 0.62); g.lineWidth = 2.6 + r() * 1.6;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke();
        }
      }
    } else {
      for (let i = 0; i < 46; i++) {
        const cx = S / 2 + (r() - 0.5) * S * 0.74, cy = S / 2 + (r() - 0.5) * S * 0.74, a = r() * TAU, l = 19 + r() * 13, w = l * (0.42 + r() * 0.2), v = 150 + r() * 105;
        if (Math.hypot(cx - S / 2, cy - S / 2) > S * 0.42) continue;
        g.save(); g.translate(cx, cy); g.rotate(a);
        g.fillStyle = rgb(v * 0.82, v, v * 0.6);
        g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, TAU); g.fill();
        g.strokeStyle = rgb(v * 0.55, v * 0.72, v * 0.4, 0.8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke();
        g.restore();
      }
    }
  }, { repeat: false, aniso: 4 });
  return t;
}

/** 宽笔尖书写告示。每个字的笔画是中线，斜向平移形成粗细变化。 */
export function signTex(lines) {
  const letters = {
    N:[41,'M5 4Q10 15 5 45 M2 4Q10 1 17 16L36 44Q32 23 37 1'],
    a:[29,'M26 18C-2 12 -2 55 21 39M24 17Q18 38 25 44'],
    b:[28,'M6 1Q1 32 6 43C25 50 34 12 12 18L5 23'],
    c:[25,'M22 21C7 7 -8 49 20 43L24 40'],
    d:[30,'M8 4C28 4 34 46 11 44C-3 43 3 12 23 19'],
    e:[26,'M5 33C34 25 21 11 10 19C-2 28 2 53 23 41'],
    i:[13,'M4 16Q8 19 5 32Q4 40 9 44M7 6L6 10'],
    m:[45,'M3 17Q8 23 4 44M5 26C13 11 26 14 21 31L20 44M22 24C30 12 41 15 38 30Q35 40 41 44'],
    n:[29,'M3 17Q8 23 4 44M5 26C13 11 27 14 22 31Q20 40 25 44'],
    o:[28,'M17 17C-1 15 -2 48 13 44C28 42 27 18 15 17'],
    p:[29,'M3 16Q8 25 3 56M6 23C32 1 30 51 6 42'],
    r:[22,'M3 17Q8 25 4 44M6 26Q13 14 20 19'],
    s:[23,'M20 19C10 11 -5 25 12 30C31 36 13 51 3 41'],
    t:[21,'M10 6Q-2 52 18 42M0 18Q10 15 19 17'],
    u:[30,'M5 17C5 24 -6 55 20 40M24 17Q18 39 26 44'],
    x:[27,'M2 18C9 15 18 45 24 44M22 16Q22 25 2 45'],
    y:[28,'M3 17Q3 36 17 40M24 17Q20 54 5 55'],
    ' ':[17,''],
  };
  return canvasTex(1536, 656, (g,w,h) => {
    const r=rng(673), grain=makeNoise(642);
    const im=g.createImageData(w,h);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const edge=Math.min(i,j,w-i,h-j);
      const v=198+35*grain.fbm(i/160,j/150,4)+24*(r()-.5)-
        48*Math.exp(-edge/26)*grain.n2(i/22,j/14)+7*grain.n2(i/4,j/1.5);
      const k=(i+j*w)*4;
      im.data[k]=v+14; im.data[k+1]=v; im.data[k+2]=v-39; im.data[k+3]=255;
    }
    g.putImageData(im,0,0);
    lines.forEach((line,i) => {
      const advance=c=>letters[c][0]+5;
      const scale=(w-170)/[...line].reduce((s,c)=>s+advance(c),0);
      g.save(); g.translate(88,i?395:95); g.scale(scale,scale*1.08);
      for (const c of line) {
        g.save(); g.translate(0,r()*2-1); g.transform(1,.04*r()-.02,-.08,1,3,0);
        const stroke=new Path2D(letters[c][1]);
        g.lineWidth=1.15; g.lineJoin='round'; g.strokeStyle='#27190e';
        for(let k=0;k<13;k++){g.stroke(stroke);g.translate(.3,-.145);}
        g.restore(); g.translate(advance(c),0);
      }
      g.restore();
    });
  }, { repeat: false });
}

/**
 * 植物贴图集（1024²，2×2 四格，带透明）。树冠、灌木、杂草的卡片都用这一张图，一次绘制：
 *   0 阔叶小枝（几根细枝，每根两侧互生着叶子，叶间留空）   1 松针簇
 *   2 一片大叶子（酸模、牛蒡之类，叶柄在下）               3 一片蕨叶（叶柄在下）
 * 灰绿色，具体的绿由顶点色定。CELLS 是各格的 uv 范围 [u0, v0, u1, v1]。
 */
export const CELLS = [[0.008, 0.508, 0.492, 0.992], [0.508, 0.508, 0.992, 0.992], [0.008, 0.008, 0.492, 0.492], [0.508, 0.008, 0.992, 0.492]];
export function foliageAtlas(seed = 17) {
  const S = 1024, C = 512, r = rng(seed);
  return canvasTex(S, S, (g) => {
    g.clearRect(0, 0, S, S);
    const leaf = (l, w) => { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.25, -w * 1.3, l, 0); g.quadraticCurveTo(-l * 0.25, w * 1.3, -l, 0); g.fill(); };
    const cell = (cx, cy, fn) => { g.save(); g.beginPath(); g.rect(cx * C + 10, cy * C + 10, C - 20, C - 20); g.clip(); g.translate(cx * C, cy * C); fn(); g.restore(); };
    // 0 阔叶小枝
    cell(0, 0, () => {
      g.translate(C / 2, C / 2);
      for (let t = 0; t < 5; t++) {
        const a = t * TAU / 5 + r() * 0.8, L = 120 + r() * 95;
        g.strokeStyle = 'rgb(86,70,50)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke();
        const n = 8 + ((r() * 3) | 0);
        for (let i = 0; i <= n; i++) {
          const f = 0.12 + 0.88 * i / n, px = Math.cos(a) * L * f, py = Math.sin(a) * L * f, la = i === n ? a : a + (i % 2 ? 1 : -1) * (0.55 + r() * 0.55), l = 36 + r() * 17, v = 175 + r() * 80;
          g.save(); g.translate(px + Math.cos(la) * l * 0.92, py + Math.sin(la) * l * 0.92); g.rotate(la);
          g.fillStyle = rgb(v * 0.76, v, v * 0.52); leaf(l, l * 0.44);
          g.strokeStyle = rgb(v * 0.5, v * 0.68, v * 0.34, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.85, 0); g.stroke();
          g.restore();
        }
      }
    });
    // 1 松针簇
    cell(1, 0, () => {
      for (let k = 0; k < 11; k++) {
        const cx = C / 2 + (r() - 0.5) * C * 0.56, cy = C / 2 + (r() - 0.5) * C * 0.56;
        for (let i = 0; i < 44; i++) { const a = r() * TAU, l = 40 + r() * 52, v = 150 + r() * 100; g.strokeStyle = rgb(v * 0.8, v, v * 0.62); g.lineWidth = 4.5 + r() * 2.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke(); }
      }
    });
    // 2 大叶子
    cell(0, 1, () => {
      const x = C / 2, y0 = C - 16, y1 = 26, w = C * 0.3;
      g.strokeStyle = 'rgb(150,170,110)'; g.lineWidth = 11; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - 90); g.stroke();
      const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgb(150,200,105)'); gr.addColorStop(1, 'rgb(190,235,130)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, y0 - 70);
      g.bezierCurveTo(x - w * 1.5, y0 - 150, x - w * 1.1, y1 + 120, x, y1); g.bezierCurveTo(x + w * 1.1, y1 + 120, x + w * 1.5, y0 - 150, x, y0 - 70); g.fill();
      g.strokeStyle = 'rgba(225,245,180,0.9)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y0 - 80); g.lineTo(x, y1 + 18); g.stroke();
      g.lineWidth = 3; for (let i = 0; i < 7; i++) { const yy = y0 - 110 - i * 44; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * w * (0.95 - i * 0.1), yy - 50); g.stroke(); } }
    });
    // 3 蕨叶
    cell(1, 1, () => {
      const x = C / 2, y0 = C - 14, y1 = 20, n = 20;
      g.strokeStyle = 'rgb(130,160,90)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1), yy = y0 - 50 - f * (y0 - 50 - y1 - 8), l = (C * 0.21) * Math.pow(Math.sin(Math.PI * Math.min(1, f * 0.82 + 0.18)), 0.8) + 8, v = 170 + r() * 70;
        for (const s of [-1, 1]) { g.save(); g.translate(x, yy); g.rotate(s > 0 ? -0.5 : Math.PI + 0.5); g.translate(l, 0); g.fillStyle = rgb(v * 0.74, v, v * 0.5); leaf(l, 11); g.restore(); }
      }
    });
  }, { repeat: false, aniso: 4 });
}

// ------------------------------------------------------------------ 风化
// 给一个材质加上按世界坐标算的、不循环的花纹：大块的明暗、细的颗粒、雨水冲出的竖向污痕、地衣的斑点、背阴处的青苔。
// 都是三维噪声，不用贴图，所以相邻两根栅栏、两块石头、两段树干上的花纹都不一样，也不会出现循环。
// board：木板（贴图是 woodTex）每块沿长度错开一个随机量；brick：砖（贴图是 brickTex）每块砖的明暗、色相各不相同。
const WX_NOISE = `
varying vec3 vWPos; varying vec3 vWNrm;
float wh1(float n) { return fract(sin(n * 127.1 + 0.37) * 43758.5453); }
float wh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wh3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wn3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wh3(i), wh3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(wh3(i + vec3(0.0, 1.0, 0.0)), wh3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(wh3(i + vec3(0.0, 0.0, 1.0)), wh3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(wh3(i + vec3(0.0, 1.0, 1.0)), wh3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
float wf3(vec3 p) { return wn3(p) * 0.5 + wn3(p * 2.03 + 7.1) * 0.27 + wn3(p * 4.07 + 3.3) * 0.15 + wn3(p * 8.13 + 1.7) * 0.08; }
`;
export function weather(mat, o = {}) {
  const P = { mottle: 0.2, grain: 0.1, streak: 0.2, lichen: 0.2, moss: 0.15, scale: 1, board: false, brick: false, ...o };
  const f = (v) => Number(v).toFixed(3);
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, rr) => {
    if (prev) prev.call(mat, sh, rr);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
        #else
          vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * objectNormal);
        #endif`);
    let fs = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + WX_NOISE);
    if (P.board) fs = fs.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 muv = vMapUv; float bdi = floor(muv.x * 4.0);
        muv.y += wh1(bdi) * 7.31;
        vec4 sampledDiffuseColor = textureGrad(map, muv, dFdx(vMapUv), dFdy(vMapUv));
        diffuseColor *= sampledDiffuseColor;
        diffuseColor.rgb *= 0.8 + 0.4 * wh1(bdi + 17.0);
      #endif`);
    if (P.brick) fs = fs.replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
      {
        float rowG = floor(vMapUv.y * 12.0), odd = mod(11.0 - mod(rowG, 12.0), 2.0), colG = floor(vMapUv.x * 4.0 - odd * 0.5);
        float hb = wh2(vec2(colG, rowG) + 0.5);
        diffuseColor.rgb *= 0.78 + 0.42 * hb;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.85, 0.9, 1.08), step(0.82, wh2(vec2(rowG, colG) + 3.3)));
      }
      #endif`);
    fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 wq = vWPos * ${f(P.scale)};
        float vert = 1.0 - abs(vWNrm.y);
        diffuseColor.rgb *= mix(1.0 - ${f(P.mottle)}, 1.0 + ${f(P.mottle)} * 0.45, wf3(wq * 1.3));
        diffuseColor.rgb *= 1.0 + ${f(P.grain)} * (wn3(wq * 31.0) * 2.0 - 1.0);
        float sk = wf3(vec3(wq.x * 7.0, wq.y * 0.55, wq.z * 7.0));
        diffuseColor.rgb *= 1.0 - ${f(P.streak)} * smoothstep(0.5, 0.8, sk) * vert;
        float li = wf3(wq * 5.0 + 11.0) + (wn3(wq * 23.0) - 0.5) * 0.14;
        vec3 lc = mix(vec3(0.40, 0.42, 0.32), vec3(0.50, 0.42, 0.14), step(0.62, wn3(wq * 0.9 + 5.0)));
        diffuseColor.rgb = mix(diffuseColor.rgb, lc, smoothstep(0.6, 0.67, li) * ${f(P.lichen)} * 0.9);
        float mo = smoothstep(0.45, 0.72, wf3(wq * 2.1 + 23.0) + vWNrm.y * 0.2 - vWNrm.z * 0.15) * ${f(P.moss)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.068, 0.016) * (0.7 + 0.6 * wn3(wq * 13.0)), mo * 0.8);
      }`);
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'wx' + JSON.stringify(P) + prevKey;
  return mat;
}
