// 连接件之二：广场 / 平台 plaza(opts) 和 贴地的石铺小路 pathStrip(opts)。
// 平台：浅色石铺面（带分缝）、四周挡土墙一直落到地面、压顶、栏杆（可指定哪几条边开口）、可选台阶（从平台边下到地面）。
// 小路：沿点列的一条铺石带，贴着地面起伏（或给定高度当坡道），两侧有路缘。
//
// 用法：
//   import { plaza, pathStrip, arcOutline } from './parts/plaza.js';
//   const p = plaza({ points: [[x,z], …], y: 52, groundY: (x, z) => h(x, z), open: [2], stairs: [{ edge: 2, at: 0.5, width: 4 }] });
//   const r = pathStrip({ points: [[x,z], …] 或 [[x,y,z], …], width: 2.4, groundY });
//   scene.add(p, r);     // 都返回 THREE.Group（已上好 skin() 的材质）；放在世界原点，不要再移动
//
// ---------------- plaza(opts) ----------------
//   points     [[x, z], …]   平台轮廓（俯视，顺逆时针都行；不用重复首点）。边 i = 第 i 点到第 i+1 点（最后一条回到首点）。
//                             弧形边用 arcOutline(cx, cz, r, a0, a1, n) 生成点列（弧 + 弦封口，弦是最后一条边）。
//   y          平台面高度（世界）
//   groundY    (x, z) => y   地面函数；挡土墙从 y 落到它下面 skirt 米；缺省 () => y - 6
//   skirt      0.8           墙脚埋进地面多深
//   rail       true          是否有栏杆（沿边，除 open 之外）
//   open       []            栏杆开口：边号（整条边无栏杆），或 [边号, t0, t1]（该边 t0..t1 之间无栏杆，t 为 0..1）
//   stairs     []            台阶：{ edge, at: 0..1 沿该边的位置, width: 3, tread: 0.42, riser: 0.15 }；从平台边向外（背离平台）一级级下到地面，
//                            台阶宽度范围内的栏杆、压顶自动断开。台阶是实心的，级数按边外 groundY 迭代算
//   buttress   7             挡土墙每隔多少米一个扶垛（0 = 不要）
//   paving     'light'       铺面：'light' 浅色带缝石板 | 'skin' 用 skin 的 paving
//   inset      0.5           铺面外圈一条深一点的边（压顶内侧的镶边），0 = 不要
//   name       'plaza'
// 返回的 group.userData = { y, edges: [{ a: [x,z], b: [x,z], out: [x,z] 外法线 }], area }。
//
// ---------------- pathStrip(opts) ----------------
//   points     [[x, z], …]（贴地，高度 = groundY + lift）或 [[x, y, z], …]（给了 y 就是坡道，下面落墙到地面，两端的 y 可以接平台 / 门楼）
//   width      2.4          路面宽
//   groundY    (x, z) => y  地面函数（贴地的路必须给）
//   lift       0.06         贴地时比地面高多少
//   curb       0.14         路缘高度（0 = 无）；curbW 路缘宽 0.25
//   step       2.0          沿路取样间距（米）；smooth = true 时点列先过 Catmull-Rom 曲线
//   smooth     true
//   side       'stone'      坡道（给了 y）两侧的墙的材质键
//   name       'path'
// 返回 THREE.Group；userData.centerline = 取样后的 [[x, y, z], …]。

import * as THREE from 'three';
import { Bag, box } from './util.js';
import { skin, SKIN_PROJECT, SKIN_NO_SHADOW } from './skin.js';
import { quad, trisGeo, resample, polyLength, frames, sweep } from './viaduct.js';
import { railPanel } from './facade.js';

/** 圆弧轮廓：圆心 (cx, cz)，半径 r，从角度 a0 到 a1（度，从 +x 起，向 +z 为正），n 段。返回 [[x, z], …]（弦封口由 plaza 自己补，最后一条边是弦）。 */
export function arcOutline(cx, cz, r, a0, a1, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  return pts;
}

// ---------------------------------------------------------------- 浅色铺地材质（带缝、少量明暗变化）
let _pave = null;
function pavingMaterial() {
  if (_pave) return _pave;
  const N = 256, data = new Uint8Array(N * N * 4), cells = 4;   // 4×4 块石板，一张贴图铺 6.4 米（每块 1.6 米）
  const h = (i, j) => { let k = Math.imul(i * 73856093 ^ j * 19349663, 2654435761); k ^= k >>> 15; return ((k >>> 0) % 1000) / 1000; };
  const lin = (c) => Math.max(0, Math.min(255, Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = Math.floor(x / (N / cells)), cy = Math.floor(y / (N / cells));
    const fx = (x % (N / cells)) / (N / cells), fy = (y % (N / cells)) / (N / cells);
    const joint = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.028;
    const base = 0.66 + (h(cx, cy) - 0.5) * 0.16 + (h(x >> 2, y >> 2) - 0.5) * 0.05;
    const v = joint ? base * 0.62 : base;
    const o = (y * N + x) * 4;
    data[o] = lin(v * 0.94); data[o + 1] = lin(v * 0.90); data[o + 2] = lin(v * 0.80); data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  _pave = new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(1.0, 1.0, 1.0), roughness: 0.9, metalness: 0, vertexColors: true });
  _pave.name = 'plaza:paving';
  return _pave;
}
const PAVE_SCALE = 1 / 6.4;

/** 水平的、法线朝上的三角形列表 → 带 uv（x, z 每 6.4 米一铺）的几何体。 */
function flatGeo(tris) {
  const g = trisGeo(tris), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * PAVE_SCALE; uv[i * 2 + 1] = p.getZ(i) * PAVE_SCALE; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** 多边形（x, z）三角化，返回朝上的三角形顶点数组，高度 yAt(x, z)。 */
function topTris(pts2, yAt) {
  const v = pts2.map((p) => new THREE.Vector2(p[0], p[1]));
  const idx = THREE.ShapeUtils.triangulateShape(v, []);
  const out = [];
  for (const [a, b, c] of idx) {
    const A = [v[a].x, yAt(v[a].x, v[a].y), v[a].y], B = [v[b].x, yAt(v[b].x, v[b].y), v[b].y], C = [v[c].x, yAt(v[c].x, v[c].y), v[c].y];
    const r = []; quad(r, A, B, C, C, [0, 1, 0]); out.push(...r.slice(0, 9));
  }
  return out;
}
const signedArea = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

// ---------------------------------------------------------------- plaza
export function plaza(opts = {}) {
  const { points, y, skirt = 0.8, rail = true, open = [], stairs = [], buttress = 7, paving = 'light', inset = 0.5, name = 'plaza' } = opts;
  const groundY = opts.groundY || (() => y - 6);
  const n = points.length, sa = signedArea(points);
  const bag = new Bag();
  const tint = [1, 1, 1];

  // 边：外法线（水平）
  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const sg = sa >= 0 ? 1 : -1;
    edges.push({ a, b, L, t: [dx / L, dz / L], out: [dz / L * sg, -dx / L * sg] });
  }
  // 每条边上要断开的区间（栏杆和压顶）
  const gaps = edges.map(() => []);
  for (const o of open) { if (Array.isArray(o)) gaps[o[0]].push([o[1], o[2]]); else gaps[o].push([0, 1]); }
  for (const s of stairs) { const e = edges[s.edge], w = (s.width ?? 3) / 2 + 0.2; gaps[s.edge].push([Math.max(0, s.at - w / e.L), Math.min(1, s.at + w / e.L)]); }
  const segsOf = (i) => {   // 该边上保留栏杆的区间 [[t0, t1], …]
    let segs = [[0, 1]];
    for (const [g0, g1] of gaps[i]) {
      const next = [];
      for (const [s0, s1] of segs) { if (g1 <= s0 || g0 >= s1) next.push([s0, s1]); else { if (g0 > s0) next.push([s0, g0]); if (g1 < s1) next.push([g1, s1]); } }
      segs = next;
    }
    return segs.filter(([s0, s1]) => (s1 - s0) * edges[i].L > 0.3);
  };
  const P = (e, t, dOut = 0) => [e.a[0] + (e.b[0] - e.a[0]) * t + e.out[0] * dOut, e.a[1] + (e.b[1] - e.a[1]) * t + e.out[1] * dOut];

  // 铺面
  const flat = (x, z) => y;
  const topGeo = flatGeo(topTris(points, flat));
  bag.add('paving', topGeo);   // 第二轮起统一用 skin({ rich: true }) 的 paving（1.6 米石板 + 灰缝 + 法线）；paving 参数保留但不再区分
  // 镶边：沿内缘一圈深一点的窄带（压顶内侧）
  if (inset > 0) {
    const ring = [];
    for (let i = 0; i < n; i++) {
      const e = edges[i], ep = edges[(i - 1 + n) % n];
      // 内缩点：沿两条边内法线的平均
      const nx = -(e.out[0] + ep.out[0]), nz = -(e.out[1] + ep.out[1]), nl = Math.hypot(nx, nz) || 1;
      const k = 1 / Math.max(0.35, (nx * -e.out[0] + nz * -e.out[1]) / nl);
      ring.push([points[i][0] + nx / nl * inset * k, points[i][1] + nz / nl * inset * k]);
    }
    const tr = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(tr, [points[i][0], y + 0.015, points[i][1]], [points[j][0], y + 0.015, points[j][1]], [ring[j][0], y + 0.015, ring[j][1]], [ring[i][0], y + 0.015, ring[i][1]], [0, 1, 0]); }
    bag.add('stone', trisGeo(tr), null, [0.93, 0.9, 0.86]);
  }

  // 挡土墙：每条边细分，墙脚随地面
  const wall = [], cope = [];
  const kerbH = 0.22, copeW = 0.3;
  for (let i = 0; i < n; i++) {
    const e = edges[i], m = Math.max(1, Math.ceil(e.L / 2.5));
    for (let k = 0; k < m; k++) {
      const p0 = P(e, k / m), p1 = P(e, (k + 1) / m);
      const b0 = Math.min(groundY(p0[0], p0[1]), groundY(p1[0], p1[1])) - skirt, b1 = b0;
      const bb = Math.min(b0, b1, y - 0.4);
      quad(wall, [p0[0], bb, p0[1]], [p1[0], bb, p1[1]], [p1[0], y, p1[1]], [p0[0], y, p0[1]], [e.out[0], 0, e.out[1]]);
    }
    // 扶垛
    if (buttress > 0) {
      const nb = Math.floor(e.L / buttress);
      for (let k = 1; k <= nb; k++) {
        const t = k / (nb + 1), c = P(e, t), g = groundY(c[0], c[1]) - skirt, hgt = y - g;
        if (hgt < 1.5) continue;
        const ang = Math.atan2(-e.t[1], e.t[0]);
        const zs = (e.out[0] * -e.t[1] + e.out[1] * e.t[0]) >= 0 ? 1 : -1;
        bag.add('stone', box(1.0, hgt - 0.1, 0.9).translate(0, g, 0.45 * zs), new THREE.Matrix4().makeRotationY(ang).setPosition(c[0], 0, c[1]), [0.96, 0.94, 0.9]);
      }
    }
  }
  bag.add('stone', trisGeo(wall));
  // 压顶：平台边外挑一圈（整圈，台阶处也留着，台阶从压顶下面出来）
  for (let i = 0; i < n; i++) {
    const e = edges[i], ep = edges[(i - 1 + n) % n];
    const a = points[i], b = points[(i + 1) % n], en = edges[(i + 1) % n];
    const o0 = [(e.out[0] + ep.out[0]), (e.out[1] + ep.out[1])], o1 = [(e.out[0] + en.out[0]), (e.out[1] + en.out[1])];
    const l0 = Math.hypot(...o0) || 1, l1 = Math.hypot(...o1) || 1;
    const out0 = [o0[0] / l0 * 0.18, o0[1] / l0 * 0.18], out1 = [o1[0] / l1 * 0.18, o1[1] / l1 * 0.18];
    quad(cope, [a[0] + out0[0], y, a[1] + out0[1]], [b[0] + out1[0], y, b[1] + out1[1]], [b[0] + out1[0], y - 0.3, b[1] + out1[1]], [a[0] + out0[0], y - 0.3, a[1] + out0[1]], [e.out[0], 0, e.out[1]]);
  }
  bag.add('stone', trisGeo(cope), null, [1.05, 1.03, 1.0]);

  // 栏杆：低矮压座 + 栏杆薄片 + 端柱
  if (rail) {
    for (let i = 0; i < n; i++) {
      const e = edges[i], ang = Math.atan2(-e.t[1], e.t[0]);
      for (const [t0, t1] of segsOf(i)) {
        const p0 = P(e, t0, -0.18), p1 = P(e, t1, -0.18), Ls = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        const mat = new THREE.Matrix4().makeRotationY(ang).setPosition(p0[0], y, p0[1]);
        bag.add('stone', box(Ls, kerbH, 0.28).translate(Ls / 2, 0, 0), mat, [1.04, 1.02, 1.0]);
        bag.add('rail', railPanel(0, Ls, kerbH, 0.0, 0.85), mat.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0)));
        const np = Math.max(1, Math.round(Ls / 4.5));
        for (let k = 0; k <= np; k++) bag.add('stone', box(0.34, 1.1, 0.34).translate(0, 0, 0), new THREE.Matrix4().makeRotationY(ang).setPosition(p0[0] + (p1[0] - p0[0]) * k / np, y, p0[1] + (p1[1] - p0[1]) * k / np), [1.06, 1.04, 1.0]);
      }
    }
  }

  // 台阶
  for (const s of stairs) {
    const e = edges[s.edge], width = s.width ?? 3, tread = s.tread ?? 0.42, riser0 = s.riser ?? 0.15;
    const c = P(e, s.at, 0.18);
    let nst = Math.max(2, Math.round((y - groundY(c[0], c[1])) / riser0));
    for (let it = 0; it < 4; it++) { const f = [c[0] + e.out[0] * nst * tread, c[1] + e.out[1] * nst * tread]; nst = Math.max(2, Math.round((y - groundY(f[0], f[1])) / riser0)); }
    const ang = Math.atan2(-e.out[1], e.out[0]);   // 局部 +x → 外法线方向
    const foot = [c[0] + e.out[0] * nst * tread, c[1] + e.out[1] * nst * tread], gF = groundY(foot[0], foot[1]);
    const riser = (y - gF) / nst;
    for (let i = 0; i < nst; i++) {
      const d = (i + 0.5) * tread, ctr = [c[0] + e.out[0] * d, c[1] + e.out[1] * d];
      const g0 = Math.min(groundY(ctr[0], ctr[1]), gF) - 0.6;
      bag.add('paving', box(tread, Math.max(0.2, y - (i + 1) * riser - g0), width).translate(0, g0, 0), new THREE.Matrix4().makeRotationY(ang).setPosition(ctr[0], 0, ctr[1]), null);
    }
    // 两侧的矮墙（挡土 + 扶手墙）
    for (const sd of [-1, 1]) {
      const run = nst * tread, mid = [c[0] + e.out[0] * run / 2 + e.t[0] * sd * (width / 2 + 0.15), c[1] + e.out[1] * run / 2 + e.t[1] * sd * (width / 2 + 0.15)];
      const gm = Math.min(groundY(mid[0], mid[1]), gF) - 0.6;
      const shape = new THREE.Shape([new THREE.Vector2(-run / 2, gm - 0), new THREE.Vector2(run / 2, gm), new THREE.Vector2(run / 2, gF + 0.7), new THREE.Vector2(-run / 2, y + 0.7)]);
      bag.add('stone', new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15), new THREE.Matrix4().makeRotationY(ang).setPosition(mid[0], 0, mid[1]), [1.02, 1.0, 0.96]);
    }
  }

  const g = bag.build({ name, materials: skin({ rich: true }), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW });
  g.userData = { y, edges: edges.map((e) => ({ a: e.a, b: e.b, out: e.out })), area: Math.abs(sa) };
  return g;
}

// ---------------------------------------------------------------- pathStrip
export function pathStrip(opts = {}) {
  const { points, width = 2.4, lift = 0.06, curb = 0.14, curbW = 0.25, step = 2.0, smooth = true, side = 'stone', name = 'path' } = opts;
  const fixedY = points[0].length >= 3;
  const groundY = opts.groundY || (() => (fixedY ? Math.min(...points.map((p) => p[1])) - 3 : 0));
  const p3 = points.map((p) => (fixedY ? [p[0], p[1], p[2]] : [p[0], 0, p[1]]));
  const n = Math.max(1, Math.round(polyLength(p3.map((p) => [p[0], 0, p[2]])) / step));
  const pts = resample(p3, n, smooth).map((p) => (fixedY ? p : [p[0], groundY(p[0], p[2]) + lift, p[2]]));
  const fr = frames(pts);
  const bag = new Bag();
  // 每个断面上的点：横向 offset → 世界点。贴地时每个点各自取地面高度
  const at = (f, o, up = 0) => {
    const x = f.p[0] + f.s[0] * o * f.miter, z = f.p[2] + f.s[1] * o * f.miter;
    return [x, (fixedY ? f.p[1] : groundY(x, z) + lift) + up, z];
  };
  const top = [], kerb = [], wall = [];
  const hw = width / 2, ch = curb;
  for (let i = 0; i + 1 < fr.length; i++) {
    const A = fr[i], B = fr[i + 1];
    // 路面（拆成 3 条横向小块，让横坡贴地）
    const os = [-hw, -hw / 3, hw / 3, hw];
    for (let k = 0; k < 3; k++) quad(top, at(A, os[k]), at(A, os[k + 1]), at(B, os[k + 1]), at(B, os[k]), [0, 1, 0]);
    if (curb > 0) for (const sd of [-1, 1]) {
      const o0 = sd * hw, o1 = sd * (hw + curbW);
      quad(kerb, at(A, o0, ch), at(A, o1, ch), at(B, o1, ch), at(B, o0, ch), [0, 1, 0]);         // 顶
      quad(kerb, at(A, o1, ch), at(A, o1, -0.25), at(B, o1, -0.25), at(B, o1, ch), [sd * A.s[0], 0, sd * A.s[1]]);   // 外侧
      quad(kerb, at(A, o0, ch), at(A, o0, 0), at(B, o0, 0), at(B, o0, ch), [-sd * A.s[0], 0, -sd * A.s[1]]);       // 内侧
    }
    if (fixedY) for (const sd of [-1, 1]) {
      const o = sd * (hw + curbW);
      const a0 = at(A, o), b0 = at(B, o);
      const ga = groundY(a0[0], a0[2]) - 0.5, gb = groundY(b0[0], b0[2]) - 0.5;
      quad(wall, [a0[0], Math.min(ga, a0[1] - 0.3), a0[2]], [b0[0], Math.min(gb, b0[1] - 0.3), b0[2]], [b0[0], b0[1], b0[2]], [a0[0], a0[1], a0[2]], [sd * A.s[0], 0, sd * A.s[1]]);
    }
  }
  const pave = trisGeo(top), pp = pave.attributes.position, uv = new Float32Array(pp.count * 2);
  for (let i = 0; i < pp.count; i++) { uv[i * 2] = pp.getX(i) * PAVE_SCALE; uv[i * 2 + 1] = pp.getZ(i) * PAVE_SCALE; }
  pave.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  bag.add('paving', pave);
  if (kerb.length) bag.add('stone', trisGeo(kerb), null, [1.0, 0.97, 0.92]);
  if (wall.length) bag.add(side, trisGeo(wall));
  const g = bag.build({ name, materials: skin({ rich: true }), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW });
  g.userData = { centerline: pts };
  return g;
}
