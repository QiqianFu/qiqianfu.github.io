// Rivendell 各场景共用的植被零件：按参数生成的针叶树 / 阔叶树 / 灌木（三维几何），以及把它们烘成"替身"图集、
// 用一张朝镜头的面片画一棵树的办法（远景的大片林子用）。与具体布局无关；图一（valley）现在用的是替身这一档，
// 图二、图三是近景和中景，直接用三维几何那一档（把 detail 调大）加 foliageMaterial。
//
// 做法（调研结论见植被这一轮的回报）：
//   1. 三维树是纯几何的：针叶树 = 树干 + 一圈圈轮生的枝（每根枝是一串向两侧下垂的小三角形"羽片"）+ 里面一个暗色的芯；
//      阔叶树 = 树干、几根大枝 + 若干团叶簇（每团是一个暗色的芯外面贴满朝向各异的小三角形）。
//      每个顶点带"掰过的法线"（往树冠外形上掰，树冠才有整体的明暗面）和 fdata = [亮度, 遮蔽, 色相偏移, 是不是叶]。
//   2. 替身：载入时把每个树形从正侧面正交渲染成一格贴图（2 倍超采样 + 4 倍多重采样），拼成两张图集：
//      A = [亮度, 遮蔽, 色相偏移(0 = 树皮), 覆盖率]，B = [法线]。CPU 上做带权的 mipmap（不让透明处的颜色渗进来）、
//      把透明处填上邻近的颜色、逐格逐级按"保持覆盖率"缩放 alpha（远处的树不会越来越瘦）。
//   3. 画的时候每棵树一张竖直的面片（实例化）。alpha 按屏幕导数锐化成约一个像素宽的过渡：实心部分不透明地画一遍，
//      那一圈过渡再半透明地混合一遍（由远到近），边缘就是平滑的，不受多重采样只有几级覆盖率的限制；
//      光照用图集里的法线现算（three.js 自带的平行光 + 天光 + 阴影 + 雾都照常起作用），所以替身不是"烘死的光"。
//   4. 投影不用面片（面片对着镜头，侧面来的太阳只能投出一条线），用另一批看不见的低面数锥体 / 团块（shadowProxies）。
//
// 接口：
//   FLORA_SET                         缺省的一套树形（8 个针叶 + 10 个阔叶 + 6 个灌木 / 小树）
//   coniferGeometry(opts)             针叶树的三维几何（米，原点在树根，y 向上）
//   broadleafGeometry(opts)           阔叶树 / 灌木的三维几何
//   foliageMaterial(stage, opts)      三维树用的受光材质（读 fdata、tint；带极轻的风）
//   bakeFlora(renderer, set)          烘图集，返回 { texA, texB, tiles: { 名字: {…} }, names, bytes }
//   impostors(stage, atlas, list)     一批替身树（Group：实心部分 + 边缘各一次绘制）。list 的每一项：
//                                     { x, y, z, h 树高, w 胖瘦倍数, tile 树形名, tint [r,g,b], tint2 [r,g,b], shade 0..1 树脚压暗, flip, phase }
//   shadowProxies(list, kind)         只投影、不显示的替身（'cone' 针叶 / 'blob' 阔叶）
// 颜色都是线性的。着色器源码里的注释只能用英文 ASCII。
import * as THREE from 'three';
import { rng } from './stage.js';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------------------------------------------------------------- 三角形堆
function soup() {
  const P = [], N = [], D = [];
  const S = {
    P, N, D,
    tri(a, b, c, na, nb, nc, da, db, dc) { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); N.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]); D.push(...da, ...db, ...dc); },
    /** 一段收分的圆管（树干、大枝）：p0 → p1，半径 r0 → r1。 */
    tube(p0, p1, r0, r1, sides, d0, d1 = d0) {
      const ax = nrm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
      const e1 = nrm(cross(ax, Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), e2 = cross(ax, e1);
      const ring = (p, r, k) => { const a = k / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); const n = [e1[0] * c + e2[0] * s, e1[1] * c + e2[1] * s, e1[2] * c + e2[2] * s]; return [[p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n]; };
      for (let k = 0; k < sides; k++) {
        const [a, na] = ring(p0, r0, k), [b, nb] = ring(p0, r0, k + 1), [c, nc] = ring(p1, r1, k), [d, nd] = ring(p1, r1, k + 1);
        S.tri(a, b, d, na, nb, nd, d0, d0, d1); S.tri(a, d, c, na, nd, nc, d0, d1, d1);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('fdata', new THREE.Float32BufferAttribute(D, 4));
      g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    },
  };
  return S;
}
const BARK = [0.5, 0.75, 0, 0];

// ---------------------------------------------------------------- 针叶树
/**
 * 云杉 / 冷杉一类的塔形针叶树。原点在树根。
 *   height 树高（米）；spread 树冠最宽处半径 / 树高；base 枝下高 / 树高；gap 轮枝间距（米，越往上越密）；perWhorl 每轮几根枝；
 *   droop 下垂程度（1 = 云杉：下部的枝往下耷拉、梢头上翘；0.4 = 冷杉：比较平）；ragged 枝长的参差（0..1）；sparse 缺枝的比例；
 *   taper 树冠轮廓的指数（< 1 鼓、> 1 瘦）；lean 树梢歪出去的距离 / 树高；detail 精细程度（1 = 烘替身用；近景用 2 – 3，羽片更密）。
 */
export function coniferGeometry(o = {}) {
  const { seed = 1, height: H = 25, spread = 0.17, base = 0.12, gap = 0.8, perWhorl = 5, droop = 1, ragged = 0.3, sparse = 0.08, taper = 0.9, lean = 0, detail = 1 } = o;
  const R = rng(seed), S = soup();
  const Rmax = H * spread, y0 = H * base, Hc = H - y0;
  const prof = (t) => Rmax * Math.pow(Math.max(0, 1 - t), taper) * (0.64 + 0.36 * sstep(0, 0.12, t));
  const lx = (y) => lean * H * (y / H) * (y / H);
  // 树干
  const n = 4;
  for (let k = 0; k < n; k++) {
    const ya = H * k / n, yb = H * (k + 1) / n;
    S.tube([lx(ya), ya, 0], [lx(yb), yb, 0], H * (0.013 - 0.011 * k / n), H * (0.013 - 0.011 * (k + 1) / n) + 0.02, 6, BARK);
  }
  // 暗色的芯：枝与枝之间露出来的是它，不是天
  const cn = 6, cs = 7;
  for (let k = 0; k < cn; k++) {
    const ta = k / cn, tb = (k + 1) / cn, ya = y0 + Hc * ta, yb = y0 + Hc * tb, ra = prof(ta) * 0.42, rb = prof(tb) * 0.42;
    for (let i = 0; i < cs; i++) {
      const a0 = i / cs * 6.2832, a1 = (i + 1) / cs * 6.2832;
      const pt = (y, r, a) => [lx(y) + Math.cos(a) * r, y, Math.sin(a) * r], nn = (a) => nrm([Math.cos(a), 0.35, Math.sin(a)]);
      const da = [0.7, 0.10 + 0.08 * ta, 0.5, 1], db = [0.7, 0.10 + 0.08 * tb, 0.5, 1];
      S.tri(pt(ya, ra, a0), pt(yb, rb, a1), pt(ya, ra, a1), nn(a0), nn(a1), nn(a1), da, db, da);
      S.tri(pt(ya, ra, a0), pt(yb, rb, a0), pt(yb, rb, a1), nn(a0), nn(a0), nn(a1), da, db, db);
    }
  }
  // 轮枝
  let y = y0 + 0.15;
  while (y < H - 0.45) {
    const t = (y - y0) / Hc;
    const cnt = Math.max(3, Math.round(perWhorl + (R() * 2 - 1)));
    const az0 = R() * 6.2832;
    for (let i = 0; i < cnt; i++) {
      const r1 = R(), r2 = R(), r3 = R(), r4 = R(), r5 = R();
      if (r1 < sparse) continue;
      const az = az0 + (i + (r2 - 0.5) * 0.6) * 6.2832 / cnt;
      const len = Math.max(0.3, prof(t) * (1 - ragged * r3 * (r4 < 0.25 ? 1.7 : 0.7)) + 0.2);
      const e0 = (-0.5 + 1.2 * Math.pow(t, 1.3)) * droop + (r5 - 0.5) * 0.16 + 0.12 * (1 - droop);
      const upturn = 0.75 * droop * (1 - t);
      const ca = Math.cos(az), sa = Math.sin(az), rad = [ca, 0, sa], tan = [-sa, 0, ca];
      const lum = 0.42 + 0.14 * R(), hue = R();
      const segs = 4, pts = [[lx(y), y, 0]], dirs = [];
      for (let k = 0; k < segs; k++) {
        const e = e0 + upturn * ((k + 0.5) / segs - 0.3);
        const d = [ca * Math.cos(e), Math.sin(e), sa * Math.cos(e)], p = pts[k];
        dirs.push(d); pts.push([p[0] + d[0] * len / segs, p[1] + d[1] * len / segs, p[2] + d[2] * len / segs]);
      }
      const at = (s) => { const f = Math.min(segs - 1e-4, s * segs), k = Math.floor(f), u = f - k, a = pts[k], b = pts[k + 1]; return [[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], dirs[k]]; };
      const m = Math.max(3, Math.round(len / 0.45 * detail)), bw = len / m * 1.3;
      const nBase = nrm([rad[0] * 0.75, 0.5 + 0.35 * t, rad[2] * 0.75]);
      for (let j = 0; j < m; j++) {
        const s = (j + 0.5) / m, [p, d] = at(s);
        const twLen = len * 0.42 * Math.sin(Math.PI * (0.12 + 0.8 * s)) + 0.12;
        const ao = lerp(0.12, 1, sstep(0.05, 0.6, s)) * lerp(0.6, 1, sstep(0, 0.5, t));
        for (const sg of [-1, 1]) {
          const tent = 0.5 + 0.35 * R();
          const tw = nrm([tan[0] * sg * Math.cos(tent) + d[0] * 0.6, d[1] * 0.6 - Math.sin(tent), tan[2] * sg * Math.cos(tent) + d[2] * 0.6]);
          const L = twLen * (0.8 + 0.4 * R());
          const a = [p[0] - d[0] * bw / 2, p[1] - d[1] * bw / 2, p[2] - d[2] * bw / 2], b = [p[0] + d[0] * bw / 2, p[1] + d[1] * bw / 2, p[2] + d[2] * bw / 2];
          const c = [p[0] + d[0] * bw * 0.3 + tw[0] * L, p[1] + d[1] * bw * 0.3 + tw[1] * L, p[2] + d[2] * bw * 0.3 + tw[2] * L];
          const nTip = nrm([rad[0] * 0.7 + tan[0] * sg * 0.5, 0.3 + 0.3 * t, rad[2] * 0.7 + tan[2] * sg * 0.5]);
          const l = lum * (0.88 + 0.24 * R()) * lerp(0.6, 1.05, s), db = [l, ao, hue, 1], dt = [Math.min(1, l * 1.45), Math.min(1, ao + 0.3), hue, 1];
          S.tri(a, b, c, nBase, nBase, nTip, db, db, dt);
        }
      }
      // 梢头
      const [pe, de] = at(1), q = bw * 0.55, nt = nrm([rad[0], 0.4, rad[2]]), dtip = [Math.min(1, lum * 1.3), 1, hue, 1];
      S.tri([pe[0] - tan[0] * q, pe[1], pe[2] - tan[2] * q], [pe[0] + tan[0] * q, pe[1], pe[2] + tan[2] * q], [pe[0] + de[0] * len * 0.2, pe[1] + de[1] * len * 0.2, pe[2] + de[2] * len * 0.2], nt, nt, nt, [lum, 0.8, hue, 1], [lum, 0.8, hue, 1], dtip);
    }
    y += gap * (0.55 + 0.75 * (1 - t)) * (0.85 + 0.3 * R()) / Math.sqrt(detail);
  }
  // 顶梢：三片交叉的尖
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI + 0.3, c = Math.cos(a), s = Math.sin(a), w = 0.22 + H * 0.004, yb = H - 1.3 - H * 0.01;
    const d = [0.6, 0.9, 0.5, 1], nn = nrm([c, 0.6, s]);
    S.tri([lx(yb) - s * w, yb, c * w], [lx(yb) + s * w, yb, -c * w], [lx(H), H + 0.2, 0], nn, nn, [0, 1, 0], d, d, d);
  }
  return S.geometry();
}

// ---------------------------------------------------------------- 阔叶树、灌木
/**
 * 阔叶树：树冠是几团叶簇拼成的不规则形状。原点在树根。
 *   height 树高（米）；spread 树冠半径 / 树高；trunk 枝下高 / 树高（灌木给 0.05）；lobes 几团；oval 树冠竖向拉长的倍数；
 *   clump 一片"叶丛"三角形的大小（米）；density 叶丛密度；open 树冠有多散（团离中心多远）；detail 精细程度（近景调大：叶丛更小更多）。
 */
export function broadleafGeometry(o = {}) {
  const { seed = 1, height: H = 14, spread = 0.4, trunk = 0.3, lobes = 7, oval = 1, clump = 0.7, density = 1, open = 1, detail = 1 } = o;
  const R = rng(seed), S = soup();
  const rx = H * spread, ry = H * (1 - trunk) * 0.5 * oval, cy = H - ry;
  const cl = clump / Math.sqrt(detail);
  // 各团的球心与半径（第一团在中心）
  const L = [{ c: [0, cy, 0], r: Math.min(rx, ry) * 0.62, lum: 0.5, hue: 0.5 }];
  for (let i = 0; i < lobes; i++) {
    const a = (i * 2.39996 + R() * 0.8), dy = -0.3 + 1.25 * ((i + 0.5) / lobes) + (R() - 0.5) * 0.3, h = Math.sqrt(Math.max(0.05, 1 - Math.min(1, dy * dy)));
    const k = (0.42 + 0.26 * R()) * open, r = Math.min(rx, ry) * (0.40 + 0.24 * R());
    L.push({ c: [Math.cos(a) * h * rx * k, cy + Math.min(1, dy) * ry * k * 1.1, Math.sin(a) * h * rx * k], r, lum: 0.42 + 0.16 * R(), hue: R() });
  }
  // 树顶对齐到 height，树冠不许钻到地下
  const top = Math.max(...L.map((l) => l.c[1] + l.r)), shift = H - top;
  for (const l of L) { l.c[1] += shift; const lowest = trunk < 0.1 ? -0.25 * l.r : H * trunk * 0.5; if (l.c[1] - l.r < lowest) l.c[1] = lowest + l.r; }
  const C = [0, cy + shift, 0];
  // 树干、大枝
  const tr = Math.max(0.08, H * 0.02), fork = [0, Math.max(0.3, H * trunk * 1.15), 0];
  S.tube([0, -0.3, 0], fork, tr * 1.25, tr * 0.8, 6, BARK);
  for (const l of L) S.tube(fork, l.c, tr * 0.6, tr * 0.25, 5, BARK, [0.4, 0.3, 0, 0]);
  const ico = new THREE.IcosahedronGeometry(1, 1).attributes.position.array;
  for (let li = 0; li < L.length; li++) {
    const l = L[li];
    // 暗色的芯
    for (let i = 0; i < ico.length; i += 9) {
      const v = [0, 1, 2].map((k) => [ico[i + k * 3], ico[i + k * 3 + 1], ico[i + k * 3 + 2]]);
      const p = v.map((u) => [l.c[0] + u[0] * l.r * 0.74, l.c[1] + u[1] * l.r * 0.74, l.c[2] + u[2] * l.r * 0.74]);
      const d = [0.78, 0.34, l.hue, 1];
      S.tri(p[0], p[1], p[2], v[0], v[1], v[2], d, d, d);
    }
    // 外面一层叶丛
    const count = Math.round(4 * Math.PI * l.r * l.r / (cl * cl * 0.46) * density);
    for (let i = 0; i < count; i++) {
      const uy = R() * 2 - 1, ua = R() * 6.2832, uh = Math.sqrt(1 - uy * uy), u = [Math.cos(ua) * uh, uy, Math.sin(ua) * uh];
      const r1 = R(), r2 = R(), r3 = R(), r4 = R(), r5 = R(), r6 = R(), r7 = R();
      if (uy < -0.5 && r1 < 0.65) continue;
      const rr = l.r * (0.84 + 0.26 * r2), p = [l.c[0] + u[0] * rr, l.c[1] + u[1] * rr, l.c[2] + u[2] * rr];
      let deep = -1;
      for (let k = 0; k < L.length; k++) if (k !== li) deep = Math.max(deep, 1 - Math.hypot(p[0] - L[k].c[0], p[1] - L[k].c[1], p[2] - L[k].c[2]) / L[k].r);
      if (deep > 0.28) continue;
      const crev = sstep(-0.22, 0.2, deep);
      const nc = nrm([(p[0] - C[0]) / rx, (p[1] - C[1]) / ry, (p[2] - C[2]) / rx]);
      const nn = nrm([u[0] * 0.55 + nc[0] * 0.45, u[1] * 0.55 + nc[1] * 0.45 + 0.22, u[2] * 0.55 + nc[2] * 0.45]);
      const f = nrm([u[0] + (r3 - 0.5) * 1.5, u[1] + (r4 - 0.5) * 1.5, u[2] + (r5 - 0.5) * 1.5]);
      const e1 = nrm(cross(f, Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), e2 = cross(f, e1);
      const s = cl * (0.7 + 0.7 * r6), a0 = r7 * 6.2832;
      const v = [0, 1, 2].map((k) => { const a = a0 + k * 2.0944, c = Math.cos(a) * s * (k === 0 ? 1.35 : 0.85), q = Math.sin(a) * s * (k === 0 ? 1.35 : 0.85); return [p[0] + e1[0] * c + e2[0] * q, p[1] + e1[1] * c + e2[1] * q, p[2] + e1[2] * c + e2[2] * q]; });
      const ao = lerp(1, 0.5, crev) * lerp(0.5, 1, sstep(-0.9, 0.5, nc[1]));
      const lum = l.lum * (0.9 + 0.2 * R()), hue = Math.min(1, Math.max(0, l.hue + (R() - 0.5) * 0.35));
      const d = [lum, ao, hue, 1], dt = [Math.min(1, lum * 1.08), ao, hue, 1];
      S.tri(v[0], v[1], v[2], nn, nn, nn, dt, d, d);
    }
  }
  return S.geometry();
}

// ---------------------------------------------------------------- 一套缺省的树形
// cell：'tall' = 图集里 256 × 512 的一格（针叶树），'square' = 256 × 256（阔叶树、灌木）。
export const FLORA_SET = [
  { name: 'spruce1', cell: 'tall', make: () => coniferGeometry({ seed: 101, height: 30, spread: 0.215, base: 0.08, ragged: 0.35 }) },
  { name: 'spruce2', cell: 'tall', make: () => coniferGeometry({ seed: 102, height: 27, spread: 0.24, base: 0.10, ragged: 0.45, perWhorl: 5, lean: 0.015 }) },
  { name: 'spruce3', cell: 'tall', make: () => coniferGeometry({ seed: 103, height: 34, spread: 0.19, base: 0.15, ragged: 0.4, sparse: 0.16, gap: 0.95 }) },
  { name: 'fir1', cell: 'tall', make: () => coniferGeometry({ seed: 104, height: 30, spread: 0.17, base: 0.09, droop: 0.45, ragged: 0.25, taper: 0.8, perWhorl: 6 }) },
  { name: 'fir2', cell: 'tall', make: () => coniferGeometry({ seed: 105, height: 26, spread: 0.19, base: 0.06, droop: 0.5, ragged: 0.3, taper: 1.0, lean: -0.02 }) },
  { name: 'old1', cell: 'tall', make: () => coniferGeometry({ seed: 106, height: 36, spread: 0.20, base: 0.24, ragged: 0.6, sparse: 0.26, gap: 1.05, droop: 1.15 }) },
  { name: 'young1', cell: 'tall', make: () => coniferGeometry({ seed: 107, height: 14, spread: 0.25, base: 0.05, ragged: 0.25, gap: 0.6, taper: 1.0 }) },
  { name: 'spruce4', cell: 'tall', make: () => coniferGeometry({ seed: 108, height: 32, spread: 0.23, base: 0.10, ragged: 0.5, sparse: 0.1, droop: 1.1, taper: 0.85 }) },
  { name: 'round1', cell: 'square', make: () => broadleafGeometry({ seed: 201, height: 15, spread: 0.42, trunk: 0.19, lobes: 8 }) },
  { name: 'round2', cell: 'square', make: () => broadleafGeometry({ seed: 202, height: 14, spread: 0.45, trunk: 0.17, lobes: 9, open: 1.1 }) },
  { name: 'round3', cell: 'square', make: () => broadleafGeometry({ seed: 203, height: 16, spread: 0.40, trunk: 0.20, lobes: 7, oval: 1.1 }) },
  { name: 'oval1', cell: 'square', make: () => broadleafGeometry({ seed: 204, height: 18, spread: 0.30, trunk: 0.18, lobes: 8, oval: 1.25 }) },
  { name: 'oval2', cell: 'square', make: () => broadleafGeometry({ seed: 205, height: 17, spread: 0.33, trunk: 0.20, lobes: 7, oval: 1.2, open: 1.15 }) },
  { name: 'wide1', cell: 'square', make: () => broadleafGeometry({ seed: 206, height: 13, spread: 0.48, trunk: 0.20, lobes: 9, oval: 0.85, open: 1.15 }) },
  { name: 'wide2', cell: 'square', make: () => broadleafGeometry({ seed: 207, height: 12, spread: 0.47, trunk: 0.15, lobes: 8, oval: 0.9 }) },
  { name: 'slim1', cell: 'square', make: () => broadleafGeometry({ seed: 208, height: 18, spread: 0.22, trunk: 0.14, lobes: 7, oval: 1.3, clump: 0.6 }) },
  { name: 'loose1', cell: 'square', make: () => broadleafGeometry({ seed: 209, height: 15, spread: 0.40, trunk: 0.23, lobes: 6, open: 1.35, density: 0.8 }) },
  { name: 'loose2', cell: 'square', make: () => broadleafGeometry({ seed: 210, height: 13, spread: 0.44, trunk: 0.20, lobes: 7, open: 1.3, density: 0.85, oval: 0.95 }) },
  { name: 'shrub1', cell: 'square', make: () => broadleafGeometry({ seed: 301, height: 4.5, spread: 0.62, trunk: 0.05, lobes: 5, clump: 0.42, oval: 0.9 }) },
  { name: 'shrub2', cell: 'square', make: () => broadleafGeometry({ seed: 302, height: 3.6, spread: 0.75, trunk: 0.05, lobes: 6, clump: 0.4, oval: 0.8, open: 1.2 }) },
  { name: 'shrub3', cell: 'square', make: () => broadleafGeometry({ seed: 303, height: 5.5, spread: 0.5, trunk: 0.08, lobes: 5, clump: 0.45 }) },
  { name: 'small1', cell: 'square', make: () => broadleafGeometry({ seed: 304, height: 8, spread: 0.42, trunk: 0.15, lobes: 6, clump: 0.5 }) },
  { name: 'small2', cell: 'square', make: () => broadleafGeometry({ seed: 305, height: 9, spread: 0.36, trunk: 0.17, lobes: 6, clump: 0.5, oval: 1.15 }) },
  { name: 'juniper', cell: 'square', make: () => coniferGeometry({ seed: 306, height: 7, spread: 0.3, base: 0.04, gap: 0.5, ragged: 0.4, taper: 0.75, droop: 0.6 }) },
];

// ---------------------------------------------------------------- 三维树的材质（近景、中景；也是替身光照的同一套公式）
// the custom light model shared by 3D foliage and impostors: wrapped diffuse, a little light leaking through the crown, AO on sky light
const FLORA_LIGHT = /* glsl */`
  varying vec3 vViewPosition;
  struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
  float rvAO = 1.0;
  float flTrans = 0.0;            // 0 = no light through the leaves (the valley default)
  vec3 flTransCol = vec3( 0.0 );  // colour of the light that made it through a leaf
  void RE_Direct_Flora( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    float ndl = dot( geometryNormal, directLight.direction );
    float wrap = max( 0.0, ( ndl + 0.2 ) / 1.2 );
    float leak = max( 0.0, 0.4 - ndl * 0.6 ) * 0.10;
    vec3 irradiance = directLight.color * ( wrap * mix( 0.22, 1.0, rvAO ) + leak * rvAO );
    reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
    if ( flTrans > 0.0 ) {
      // back lighting (after Crysis / Barre-Brisebois): light landing on the far side of the leaf, plus a lobe when looking towards the sun.
      // directLight.color already carries the shadow map, so only the outer leaves of a crown glow.
      float back = max( 0.0, 0.35 - ndl * 0.65 );
      float fwd = pow( max( 0.0, dot( geometryViewDir, - directLight.direction ) ), 4.0 );
      reflectedLight.directDiffuse += directLight.color * flTransCol * ( flTrans * rvAO * ( back * 0.55 + fwd * 0.9 ) ) * RECIPROCAL_PI;
    }
  }
  void RE_IndirectDiffuse_Flora( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ) * rvAO * rvAO;
  }
  #define RE_Direct RE_Direct_Flora
  #define RE_IndirectDiffuse RE_IndirectDiffuse_Flora
`;
// wind: a sum of sines whose periods divide 16 s (the shot loops seamlessly); pure function of time and position
const FLORA_WIND = /* glsl */`
  uniform float uTime;
  uniform float uW;   // 2 * PI / loop seconds: every frequency is a whole multiple of it, so the motion loops exactly
  float rvGust( vec3 p, float ph ) {
    return sin( uTime * uW + p.x * 0.011 + p.z * 0.007 ) * 0.5
         + sin( uTime * uW * 2.0 - p.x * 0.023 + p.z * 0.017 + ph ) * 0.3
         + sin( uTime * uW * 5.0 + ph * 3.0 + p.y * 0.05 ) * 0.2;
  }
`;
export const BARK_COLOR = [0.085, 0.07, 0.055];

/**
 * 三维树的材质：颜色 = 混合(tint, tint2, 色相偏移) × 亮度；树皮用固定的灰褐色。opts.tint / tint2：线性 [r, g, b]。
 * opts.wind：树梢摆幅 / 树高（缺省 0.004）。几何体要有 fdata 属性（coniferGeometry / broadleafGeometry 生成的都有）。
 */
export function foliageMaterial(stage, { tint = [0.06, 0.10, 0.05], tint2 = [0.10, 0.15, 0.06], wind = 0.004, loop = 16 } = {}) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = stage.time; sh.uniforms.uWind = { value: wind }; sh.uniforms.uW = { value: Math.PI * 2 / loop };
    sh.uniforms.uTint = { value: new THREE.Vector3(...tint) }; sh.uniforms.uTint2 = { value: new THREE.Vector3(...tint2) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 fdata; varying vec4 vFdata; uniform float uWind;\n${FLORA_WIND}`)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vFdata = fdata;
        #ifdef USE_INSTANCING
          vec3 rvO = instanceMatrix[3].xyz;
        #else
          vec3 rvO = modelMatrix[3].xyz;
        #endif
        float rvG = rvGust( rvO, rvO.x * 0.37 + rvO.z * 0.71 );
        float rvR = length( position.xz );
        transformed.x += rvG * uWind * position.y * position.y * 0.04;
        transformed.y += sin( uTime * uW * 4.0 + rvR * 1.7 + position.y * 0.6 + rvO.x ) * uWind * rvR * 1.5;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', `${FLORA_LIGHT}\nvarying vec4 vFdata; uniform vec3 uTint; uniform vec3 uTint2;`)
      .replace('#include <map_fragment>', /* glsl */`
        rvAO = vFdata.y;
        diffuseColor.rgb = mix( vec3( ${BARK_COLOR.join(', ')} ), mix( uTint, uTint2, vFdata.z ), vFdata.w ) * vFdata.x * 2.0;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize( vNormal );');   // bent normals: never flip for back faces
  };
  return m;
}

// ---------------------------------------------------------------- 烘替身图集
const CELL = { tall: [256, 512], square: [256, 256] };
const BAKE_VERT = /* glsl */`
  attribute vec4 fdata; varying vec4 vD; varying vec3 vN;
  void main() { vD = fdata; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }
`;
const BAKE_FRAG = /* glsl */`
  uniform float uPass; varying vec4 vD; varying vec3 vN;
  void main() {
    // pass 0: luminance, occlusion, hue shift (0 = bark, leaves use 0.25..1); pass 1: bent normal (x right, y up, z towards the viewer)
    if ( uPass < 0.5 ) gl_FragColor = vec4( vD.x, vD.y, vD.w > 0.5 ? 0.25 + 0.75 * vD.z : 0.0, 1.0 );
    else gl_FragColor = vec4( normalize( vN ) * 0.5 + 0.5, 1.0 );
  }
`;

/** 带权（alpha）的 2×2 缩小；返回各级 { data, width, height }（第 0 级就是传进来的）。wsrc：权重取自哪一组各级贴图的 alpha（缺省取自己）。 */
function weightedMips(data0, W, H, wsrc = null) {
  const levels = [{ data: data0, width: W, height: H }];
  let w = W, h = H, src = data0;
  for (let L = 1; w > 1 || h > 1; L++) {
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), dst = new Uint8Array(nw * nh * 4), ws = wsrc ? wsrc[L - 1].data : src;
    for (let y = 0; y < nh; y++) {
      const y0 = Math.min(h - 1, y * 2), y1 = Math.min(h - 1, y * 2 + 1);
      for (let x = 0; x < nw; x++) {
        const x0 = Math.min(w - 1, x * 2), x1 = Math.min(w - 1, x * 2 + 1);
        const i0 = (y0 * w + x0) * 4, i1 = (y0 * w + x1) * 4, i2 = (y1 * w + x0) * 4, i3 = (y1 * w + x1) * 4, o = (y * nw + x) * 4;
        const a0 = ws[i0 + 3], a1 = ws[i1 + 3], a2 = ws[i2 + 3], a3 = ws[i3 + 3], sum = a0 + a1 + a2 + a3;
        if (sum > 0) {
          dst[o] = (src[i0] * a0 + src[i1] * a1 + src[i2] * a2 + src[i3] * a3) / sum + 0.5;
          dst[o + 1] = (src[i0 + 1] * a0 + src[i1 + 1] * a1 + src[i2 + 1] * a2 + src[i3 + 1] * a3) / sum + 0.5;
          dst[o + 2] = (src[i0 + 2] * a0 + src[i1 + 2] * a1 + src[i2 + 2] * a2 + src[i3 + 2] * a3) / sum + 0.5;
        }
        dst[o + 3] = wsrc ? 255 : (sum + 2) >> 2;
      }
    }
    levels.push({ data: dst, width: nw, height: nh });
    w = nw; h = nh; src = dst;
  }
  return levels;
}
/** 把没有内容（权重为 0）的纹素填成上一级（更粗的）同一位置的颜色：双线性过滤在轮廓外取到的就不是黑的。 */
function fillEmpty(levels, wsrc) {
  for (let L = levels.length - 2; L >= 0; L--) {
    const { data, width: w, height: h } = levels[L], up = levels[L + 1], ws = wsrc[L].data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (ws[i + 3] !== 0) continue;
      const j = (Math.min(up.height - 1, y >> 1) * up.width + Math.min(up.width - 1, x >> 1)) * 4;
      data[i] = up.data[j]; data[i + 1] = up.data[j + 1]; data[i + 2] = up.data[j + 2];
    }
  }
}
/** 逐格逐级缩放 alpha，让"alpha > 0.5 的面积比例"和第 0 级一样（Castaño 的做法）：远处的树不会变瘦、变稀。 */
function keepCoverage(levels, rects) {
  const frac = (lv, r, L, s) => {
    const x0 = r.x >> L, y0 = r.y >> L, w = r.w >> L, h = r.h >> L; let n = 0;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (lv.data[(y * lv.width + x) * 4 + 3] * s > 127.5) n++;
    return n / (w * h);
  };
  for (const r of rects) {
    const c0 = frac(levels[0], r, 0, 1);
    for (let L = 1; L < levels.length && (r.w >> L) >= 4; L++) {
      const lv = levels[L];
      let lo = 0.5, hi = 4;
      for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; if (frac(lv, r, L, mid) < c0) lo = mid; else hi = mid; }
      const s = (lo + hi) / 2, x0 = r.x >> L, y0 = r.y >> L, w = r.w >> L, h = r.h >> L;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = (y * lv.width + x) * 4 + 3; lv.data[i] = Math.min(255, lv.data[i] * s + 0.5); }
    }
  }
}
function dataTexture(levels, renderer) {
  const t = new THREE.DataTexture(levels[0].data, levels[0].width, levels[0].height, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.mipmaps = levels; t.generateMipmaps = false;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  t.colorSpace = THREE.NoColorSpace;   // 存的是数据（亮度、遮蔽、法线），不是颜色
  t.needsUpdate = true;
  return t;
}

let baked = null;
/**
 * 把一套树形烘成替身图集（同一套只烘一次）。返回 { texA, texB, tiles, names, bytes }；
 * tiles[名字] = { u0, v0, du, dv 这一格在图集里的位置；span 这一格竖向覆盖多少米；aspect 格子的宽 / 高；foot 树根在格子里的高度比例；
 *                height 树高；halfW 树冠最宽处的半宽（米）；cell }。
 */
export function bakeFlora(renderer, set = FLORA_SET) {
  if (baked && baked.set === set) return baked;
  const W = 2048, tall = set.filter((s) => s.cell === 'tall'), sq = set.filter((s) => s.cell !== 'tall');
  const rows = Math.ceil(sq.length / 8), H = 1024;
  if (tall.length > 8 || rows > 2) throw new Error('flora: 图集放不下（最多 8 个 tall + 16 个 square）');
  const A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4);
  const SS = 2, FOOT = 0.03;
  const mat = new THREE.ShaderMaterial({ vertexShader: BAKE_VERT, fragmentShader: BAKE_FRAG, uniforms: { uPass: { value: 0 } }, side: THREE.DoubleSide });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  cam.position.set(0, 0, 200); cam.lookAt(0, 0, 0);
  const targets = {}, bufs = {};
  const prevTarget = renderer.getRenderTarget(), prevColor = new THREE.Color(), prevAlpha = renderer.getClearAlpha();
  renderer.getClearColor(prevColor);
  renderer.setClearColor(0x000000, 0);
  const tiles = {}, rects = [];
  const place = (s, x, y) => {
    const [cw, ch] = CELL[s.cell === 'tall' ? 'tall' : 'square'];
    const geo = s.make(), bb = geo.boundingBox;
    const halfW = Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)), top = bb.max.y;
    const span = Math.max(top / (1 - FOOT - 0.03), halfW * 2 / 0.92 * (ch / cw));
    const wspan = span * cw / ch;
    cam.left = -wspan / 2; cam.right = wspan / 2; cam.bottom = -FOOT * span; cam.top = (1 - FOOT) * span; cam.updateProjectionMatrix();
    const key = s.cell === 'tall' ? 'tall' : 'square', sw = cw * SS, sh = ch * SS;
    if (!targets[key]) { targets[key] = new THREE.WebGLRenderTarget(sw, sh, { samples: 4, depthBuffer: true }); bufs[key] = [new Uint8Array(sw * sh * 4), new Uint8Array(sw * sh * 4)]; }
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
    scene.add(mesh);
    for (let pass = 0; pass < 2; pass++) {
      mat.uniforms.uPass.value = pass;
      renderer.setRenderTarget(targets[key]); renderer.clear(); renderer.render(scene, cam);
      renderer.readRenderTargetPixels(targets[key], 0, 0, sw, sh, bufs[key][pass]);
    }
    scene.remove(mesh); geo.dispose();
    // 2×2 合并进图集；多重采样把颜色按覆盖率预乘过了，这里除回去
    const [pa, pb] = bufs[key];
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      let r = 0, g = 0, b = 0, a = 0, nx = 0, ny = 0, nz = 0, na = 0;
      for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) {
        const k = ((j * 2 + dj) * sw + i * 2 + di) * 4;
        r += pa[k]; g += pa[k + 1]; b += pa[k + 2]; a += pa[k + 3];
        nx += pb[k]; ny += pb[k + 1]; nz += pb[k + 2]; na += pb[k + 3];
      }
      const o = ((y + j) * W + x + i) * 4;
      if (a > 0) { const f = 255 / a; A[o] = Math.min(255, r * f); A[o + 1] = Math.min(255, g * f); A[o + 2] = Math.min(255, b * f); }
      A[o + 3] = (a + 2) >> 2;
      if (na > 0) { const f = 255 / na; B[o] = Math.min(255, nx * f); B[o + 1] = Math.min(255, ny * f); B[o + 2] = Math.min(255, nz * f); }
      B[o + 3] = 255;
    }
    tiles[s.name] = { u0: x / W, v0: y / H, du: cw / W, dv: ch / H, span, aspect: cw / ch, foot: FOOT, height: top, halfW, cell: key };
    rects.push({ x, y, w: cw, h: ch });
  };
  tall.forEach((s, i) => place(s, i * 256, 512));
  sq.forEach((s, i) => place(s, (i % 8) * 256, Math.floor(i / 8) * 256));
  renderer.setRenderTarget(prevTarget); renderer.setClearColor(prevColor, prevAlpha);
  for (const t of Object.values(targets)) t.dispose();
  mat.dispose();

  const la = weightedMips(A, W, H), lb = weightedMips(B, W, H, la);
  fillEmpty(la, la); fillEmpty(lb, la);
  keepCoverage(la, rects);
  const bytes = Math.round(W * H * 4 * 4 / 3) * 2;
  baked = { set, texA: dataTexture(la, renderer), texB: dataTexture(lb, renderer), tiles, names: set.map((s) => s.name), bytes };
  return baked;
}

// ---------------------------------------------------------------- 替身树
/**
 * 一批替身树。每棵是一张竖直的面片，绕 y 轴转到正对 eye（缺省取当前镜头的位置）。list 的每一项见文件开头，次序随意（这里按离 eye 的远近排）。
 * 返回 Group，里面两个 InstancedMesh，各一次绘制：
 *   'body'  树的实心部分：不透明、写深度，由近到远画（后面的被深度测试挡掉，省填充）；
 *   'edge'  轮廓上那一圈约一个像素宽的过渡：半透明混合、不写深度，由远到近画（transparent，renderOrder 1；水雾之类请排在它后面）。
 * 这样边缘是 256 级的平滑过渡。只用 alphaToCoverage 的话，4 倍多重采样只有 5 级覆盖率，镜头慢推时满山的树边会一格一格地跳。
 * opts.edges = 'coverage' 时退回单遍的 alphaToCoverage（只有 'body' 一个网格；别的东西要和树的边缘正确地前后遮挡时用）。
 * opts.wind：树梢摆幅 / 树高（缺省 0.005，25 米的树梢左右各摆十几厘米）；opts.bias：取图集时的 mip 偏移；opts.eye：[x, y, z]。
 * opts.loop：风的循环秒数（缺省 16；各频率都是它的整数倍，场景的循环长度填这里）；opts.trans：逆光透叶的强度（缺省 0 = 没有，图一的表现）。
 * 返回的 Group 上 userData.uWind / uBias 是 { value }，可以在运行时改（uWind.value = 0 树就不动）。
 */
export function impostors(stage, atlas, list, { wind = 0.005, eye = null, bias = 0, edges = 'blend', loop = 16, trans = 0 } = {}) {
  const uWind = { value: wind }, uBias = { value: bias, w: Math.PI * 2 / loop, trans };
  const e = eye || stage.camera.position.toArray();
  const d2 = (t) => (t.x - e[0]) ** 2 + (t.y - e[1]) ** 2 + (t.z - e[2]) ** 2;
  const near = [...list].sort((a, b) => d2(a) - d2(b));
  const root = new THREE.Group();
  root.userData.uWind = uWind; root.userData.uBias = uBias;
  if (edges === 'coverage') root.add(impostorLayer(stage, atlas, near, e, uWind, uBias, 'coverage'));
  else root.add(impostorLayer(stage, atlas, near, e, uWind, uBias, 'body'), impostorLayer(stage, atlas, near.reverse(), e, uWind, uBias, 'edge'));
  return root;
}
const IMPOSTOR_ALPHA = {
  coverage: 'if ( al <= 0.0 ) discard;',                 // one pass, alpha-to-coverage
  body: 'if ( al < 1.0 ) discard;',                      // solid interior only
  edge: 'if ( al <= 0.0 || al >= 1.0 ) discard;',        // the one-pixel ramp around it, alpha blended
};
function impostorLayer(stage, atlas, list, e, uWind, uBias, mode) {
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const n = list.length;
  const iTile = new Float32Array(n * 4), iA = new Float32Array(n * 4), iB = new Float32Array(n * 4);
  const mat = new THREE.MeshLambertMaterial(mode === 'coverage' ? { alphaToCoverage: true }
    : mode === 'edge' ? { transparent: true, depthWrite: false, depthFunc: THREE.LessDepth } : {});
  mat.customProgramCacheKey = () => 'flora-impostor-' + mode;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = stage.time; sh.uniforms.uWind = uWind; sh.uniforms.uBias = uBias; sh.uniforms.uW = { value: uBias.w }; sh.uniforms.uTrans = { value: uBias.trans };
    sh.uniforms.tA = { value: atlas.texA }; sh.uniforms.tB = { value: atlas.texB };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', /* glsl */`#include <common>
        attribute vec4 iTile; attribute vec4 iTintA; attribute vec4 iTintB;
        uniform float uWind;
        varying vec2 vTuv; varying vec2 vQuv; varying vec4 vTintA; varying vec4 vTintB; varying vec3 vRight; varying vec3 vFace; varying vec2 vSway; varying vec2 vTs;
        ${FLORA_WIND}`)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vec3 rvX = instanceMatrix[0].xyz; float rvSx = length( rvX );
        vec3 rvO = instanceMatrix[3].xyz; float rvH = length( instanceMatrix[1].xyz );
        float rvPh = iTintA.a * 6.2832;
        float rvG = rvGust( rvO, rvPh );
        float rvA = rvG * uWind * rvH / rvSx;
        transformed.x += uv.y * rvA;
        vSway = vec2( rvA, rvPh ); vTs = iTile.zw;
        vQuv = uv;
        vTuv = iTile.xy + vec2( iTile.z < 0.0 ? 1.0 - uv.x : uv.x, uv.y ) * abs( iTile.zw );
        vTintA = iTintA; vTintB = iTintB;
        vRight = rvX / rvSx * sign( iTile.z ); vFace = normalize( instanceMatrix[2].xyz );`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', /* glsl */`${FLORA_LIGHT}
        uniform sampler2D tA; uniform sampler2D tB; uniform float uTime; uniform float uW; uniform float uWind; uniform float uBias; uniform float uTrans;
        varying vec2 vTuv; varying vec2 vQuv; varying vec4 vTintA; varying vec4 vTintB; varying vec3 vRight; varying vec3 vFace; varying vec2 vSway; varying vec2 vTs;
        vec3 rvNw;`)
      .replace('#include <map_fragment>', /* glsl */`
        // branch-level motion as a tiny, smooth warp in tile space (it is filtered, so it cannot flicker)
        vec2 tuv = vTuv;
        float rvE = vQuv.x - 0.5;
        // the quad only shears (4 vertices); this turns the shear into a bend (the middle of the trunk lags behind the top)
        tuv.x -= ( vQuv.y * vQuv.y - vQuv.y ) * vSway.x * vTs.x;
        tuv.y += sin( uTime * uW * 4.0 + vSway.y + rvE * 9.0 + vQuv.y * 5.0 ) * abs( rvE ) * uWind * 2.0 * vTs.y;
        vec4 ta = texture2D( tA, tuv, uBias );
        // sharpen the alpha edge to a ramp about one pixel wide
        float al = clamp( ( ta.a - 0.5 ) / max( fwidth( ta.a ), 1e-4 ) + 0.5, 0.0, 1.0 );
        ${IMPOSTOR_ALPHA[mode]}
        diffuseColor.a = al;
        vec4 tb = texture2D( tB, tuv, uBias );   // after the discard: most of a quad is empty
        float rvBark = 1.0 - smoothstep( 0.06, 0.2, ta.b );
        float rvHue = clamp( ( ta.b - 0.25 ) / 0.75, 0.0, 1.0 );
        vec3 rvLeaf = mix( vTintA.rgb, vTintB.rgb, rvHue );
        diffuseColor.rgb = mix( rvLeaf, vec3( ${BARK_COLOR.join(', ')} ), rvBark ) * ta.r * 2.0;
        // trees stand in each other's shade: darker towards the foot
        float rvFoot = mix( 1.0 - vTintB.a, 1.0, smoothstep( 0.0, 0.75, vQuv.y ) );
        diffuseColor.rgb *= rvFoot;
        rvAO = ta.g * mix( 0.5, 1.0, rvFoot );
        if ( uTrans > 0.0 ) {
          // thin rims of the crown let more light through: a blurred copy of the alpha is low near the silhouette
          float flRim = 1.0 - smoothstep( 0.45, 0.95, texture2D( tA, tuv, 3.5 ).a );
          flTrans = uTrans * ( 0.45 + 0.9 * flRim ) * ( 1.0 - rvBark );
          flTransCol = pow( rvLeaf, vec3( 0.8 ) ) * vec3( 1.15, 1.0, 0.55 ) * ta.r * 2.0;
          rvAO = mix( rvAO, 1.0, 0.5 * flRim );
        }
        vec3 rvNt = tb.xyz * 2.0 - 1.0;
        rvNw = normalize( rvNt.x * vRight + rvNt.y * vec3( 0.0, 1.0, 0.0 ) + rvNt.z * vFace );`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( rvNw, 0.0 ) ).xyz );');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((t, i) => {
    const T = atlas.tiles[t.tile];
    const sy = t.h * T.span / T.height, sx = sy * T.aspect * (t.w ?? 1);
    q.setFromAxisAngle(up, Math.atan2(e[0] - t.x, e[2] - t.z));
    m.compose(p.set(t.x, t.y - T.foot * sy, t.z), q, s.set(sx, sy, 1));
    mesh.setMatrixAt(i, m);
    iTile.set([T.u0, T.v0, t.flip ? -T.du : T.du, T.dv], i * 4);
    const a = t.tint, b = t.tint2 || t.tint;
    iA.set([a[0], a[1], a[2], t.phase ?? 0], i * 4);
    iB.set([b[0], b[1], b[2], t.shade ?? 0.3], i * 4);
  });
  geo.setAttribute('iTile', new THREE.InstancedBufferAttribute(iTile, 4));
  geo.setAttribute('iTintA', new THREE.InstancedBufferAttribute(iA, 4));
  geo.setAttribute('iTintB', new THREE.InstancedBufferAttribute(iB, 4));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.raycast = () => {};   // 面片的四角是透明的，拾取不算它（要拾取用调用方自己的办法）
  mesh.name = mode === 'edge' ? 'edge' : 'body';
  if (mode === 'edge') mesh.renderOrder = 1;
  return mesh;
}

/**
 * 只投影、不显示的替身。list 的每一项：{ x, y, z, h 树高, r 树冠半径（米） }。kind：'cone'（针叶）、'blob'（阔叶，80 面）或 'low'（灌木、小树，20 面）。
 * 阴影图里画的是它背光的那一面（three.js 对单面材质的缺省做法），所以树自己的面片不会被自己的替身挡黑，只挡后面的树和地面。
 */
export function shadowProxies(list, kind = 'cone') {
  const geo = kind === 'cone'
    ? new THREE.ConeGeometry(1, 0.86, 10, 1, true).translate(0, 0.57, 0)
    : new THREE.IcosahedronGeometry(1, kind === 'low' ? 0 : 1).scale(1, 0.42, 1).translate(0, 0.6, 0);   // 圆一点：近处那张阴影图很细，棱角分明的替身会在邻树上投出三角形的硬影
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((t, i) => { m.compose(p.set(t.x, t.y, t.z), q, s.set(t.r * 0.68, t.h, t.r * 0.68)); mesh.setMatrixAt(i, m); });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
  mesh.raycast = () => {};
  return mesh;
}

// ================================================================ 近景这一档（图二、图三）
// 树近了以后一张朝镜头的面片不够：枝干是真的几何（growTree 生成的一根根收分的管子，贴烘出来的树皮），
// 叶子是一张张带 alpha 的"小枝"面片（sprayAtlas：阔叶小枝、松针丛、细叶小枝、草丛），成簇地长在细枝的梢头（leafCards，实例化）。
// 逆光透叶：见上面 FLORA_LIGHT 里的 flTrans。同一棵 growTree 的树既可以直接画（近处），也可以烘成替身图集的一格（bakeTrees，中远景）。
//   sprayAtlas(renderer)                     小枝面片的图集 { texA, texB, tiles }；tiles 的名字：leaf0/1、needle0/1、fine0/1、grass0/1、puff0/1（修剪团的密叶表面）
//   barkMaterial(stage, opts)                树皮材质（贴图载入时烘：竖向拉长的沟纹）
//   growTree(spec)                           { geo 枝干几何, cards 叶片面片的清单, height, halfW }；spec 见函数前的说明
//   leafCards(stage, sprays, cards, opts)    一批叶片面片（Group：实心 + 边缘两遍，各一次绘制）；opts.loop 风的循环秒数，opts.trans 透光强度
//   placeTree(tree, at, out)                 把一棵 growTree 的树摆到世界里：往 out.cards 里加变换过的面片，返回枝干的变换矩阵
//   bakeTrees(renderer, sprays, items)       把若干棵 growTree 的树烘成替身图集（和 bakeFlora 的结果同样用法，交给 impostors）
//   cloudPuffs(plants, opts)                 修剪成团的灌木：{ cards 交给 leafCards, cores 交给 puffCores, limbs 交给 growTree }
//   puffCores(list)                          叶团里面暗的实心（实例化的椭球），团与团之间的缝里看到的是暗叶而不是背后的墙
const TAU = Math.PI * 2;
const vadd = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const perp = (d) => { const e1 = nrm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [e1, cross(d, e1)]; };

// ---------------------------------------------------------------- 小枝面片
/** 一片叶：从 base 朝 ang 方向长 len，宽 wid；两半各有一点对折（法线朝两边歪），所以叶面有明暗。 */
function leafTris(S, base, ang, len, wid, lum, hue, R) {
  const c = Math.cos(ang), s = Math.sin(ang), z = (R() - 0.5) * 0.02, tilt = (R() - 0.5) * 0.7;
  const P = (a, b) => [base[0] + c * a * len - s * b * wid, base[1] + s * a * len + c * b * wid, z];
  const tip = P(1, 0), b0 = P(0, 0);
  for (const sg of [-1, 1]) {
    const n = nrm([-s * sg * 0.45 + c * tilt, c * sg * 0.45 + s * tilt, 1]);
    const d = [lum * (sg > 0 ? 1.06 : 0.94), 1, hue, 1];
    const p1 = P(0.3, 0.5 * sg), p2 = P(0.66, 0.4 * sg);
    S.tri(b0, p1, p2, n, n, n, d, d, d); S.tri(b0, p2, tip, n, n, n, d, d, d);
  }
}
function twigTris(S, a, b, w) {
  const d = nrm([b[0] - a[0], b[1] - a[1], 0]), px = -d[1] * w, py = d[0] * w, n = [0, 0, 1], dd = [0.5, 0.8, 0, 0];
  S.tri([a[0] - px, a[1] - py, -0.01], [a[0] + px, a[1] + py, -0.01], [b[0] + px * 0.5, b[1] + py * 0.5, -0.01], n, n, n, dd, dd, dd);
  S.tri([a[0] - px, a[1] - py, -0.01], [b[0] + px * 0.5, b[1] + py * 0.5, -0.01], [b[0] - px * 0.5, b[1] - py * 0.5, -0.01], n, n, n, dd, dd, dd);
}
/** 四种小枝，各两个变体。都画在 xy 平面里（从 +z 看），返回 [{ name, span 一格覆盖多少米, geo }]。 */
function sprayModels() {
  const out = [];
  for (let v = 0; v < 2; v++) {
    // 阔叶小枝：一根主枝两根侧枝，叶子互生
    let R = rng(700 + v), S = soup();
    const twigs = [[[0, -0.29], [0.02 * (v ? -1 : 1), 0.2], 22], [[0, -0.12], [-0.2, 0.1], 10], [[0.01, -0.02], [0.21, 0.17], 10]];
    for (const [a, b, n] of twigs) {
      twigTris(S, a, b, 0.006);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let i = 0; i < n; i++) { const t = (i + 0.6) / n, sg = i % 2 ? 1 : -1; leafTris(S, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ang + sg * (0.75 + 0.5 * R()), 0.075 + 0.035 * R(), 0.036 + 0.012 * R(), 0.42 + 0.14 * R(), R(), R); }
      leafTris(S, b, ang, 0.085, 0.04, 0.5, R(), R);
    }
    out.push({ name: 'leaf' + v, span: 0.64, geo: S.geometry() });
    // 松针丛：几簇朝上散开的针
    R = rng(720 + v); S = soup();
    twigTris(S, [0, -0.3], [0.03, 0.05], 0.008);
    for (let k = 0; k < 8; k++) {
      const cx = (R() - 0.5) * 0.42, cy = -0.12 + R() * 0.3, out0 = Math.atan2(cy + 0.22, cx) * 0.6 + Math.PI / 2 * 0.4, hue = R(), lum = 0.4 + 0.14 * R();
      twigTris(S, [cx * 0.3, cy - 0.12], [cx, cy], 0.004);
      for (let i = 0; i < 30; i++) {
        const a = out0 + (R() - 0.5) * 2.4, L = 0.09 + 0.06 * R(), w = 0.0035, c = Math.cos(a), s = Math.sin(a), z = (R() - 0.5) * 0.02;
        const n = nrm([c * 0.4, s * 0.4, 1]), d = [lum * (0.85 + 0.3 * R()), 1, hue, 1], dt = [Math.min(1, lum * 1.3), 1, hue, 1];
        S.tri([cx - s * w, cy + c * w, z], [cx + s * w, cy - c * w, z], [cx + c * L, cy + s * L, z], n, n, n, d, d, dt);
      }
    }
    out.push({ name: 'needle' + v, span: 0.72, geo: S.geometry() });
    // 细叶小枝（修剪的灌木）：很密的小叶
    R = rng(740 + v); S = soup();
    for (let k = 0; k < 5; k++) {
      const a = [(R() - 0.5) * 0.05, -0.17], b = [(k - 2) * 0.07 + (R() - 0.5) * 0.03, 0.06 + 0.09 * R()];
      twigTris(S, a, b, 0.003);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16, sg = i % 2 ? 1 : -1; leafTris(S, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ang + sg * (0.6 + 0.7 * R()), 0.03 + 0.016 * R(), 0.02 + 0.008 * R(), 0.42 + 0.14 * R(), R(), R); }
    }
    out.push({ name: 'fine' + v, span: 0.38, geo: S.geometry() });
    // 草丛：从根部散开的细长叶，略弯
    R = rng(760 + v); S = soup();
    for (let i = 0; i < 26; i++) {
      const bx = (R() - 0.5) * 0.1, a = Math.PI / 2 + (R() - 0.5) * 1.3, L = 0.26 + 0.24 * R(), w = 0.006 + 0.004 * R(), bend = (R() - 0.5) * 0.5, hue = R(), lum = 0.4 + 0.15 * R();
      const m = [bx + Math.cos(a) * L * 0.55, -0.25 + Math.sin(a) * L * 0.55], t = [m[0] + Math.cos(a + bend) * L * 0.45, m[1] + Math.sin(a + bend) * L * 0.45], n = nrm([Math.cos(a) * 0.3, 0.2, 1]);
      const d0 = [lum * 0.7, 0.6, hue, 1], d1 = [lum, 1, hue, 1], d2 = [Math.min(1, lum * 1.25), 1, hue, 1], z = (R() - 0.5) * 0.02;
      S.tri([bx - w, -0.25, z], [bx + w, -0.25, z], [m[0] + w * 0.7, m[1], z], n, n, n, d0, d0, d1);
      S.tri([bx - w, -0.25, z], [m[0] + w * 0.7, m[1], z], [m[0] - w * 0.7, m[1], z], n, n, n, d0, d1, d1);
      S.tri([m[0] - w * 0.7, m[1], z], [m[0] + w * 0.7, m[1], z], [t[0], t[1], z], n, n, n, d1, d1, d2);
    }
    out.push({ name: 'grass' + v, span: 0.54, geo: S.geometry() });
    // 修剪团的一块表面（cloudPuffs 用）：很密的小叶铺满一个边缘参差的圆；法线是穹顶形的（中间朝外、边上朝两侧），往下、往边上越暗
    R = rng(780 + v); S = soup();
    const RR = 0.19, ph0 = R() * TAU, ph1 = R() * TAU, rim = (a) => RR * (1 + 0.1 * Math.sin(5 * a + ph0) + 0.07 * Math.sin(9 * a + ph1));
    for (let i = 0; i < 1100; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * 1.08, rm = rim(a), bx = Math.cos(a) * rr * rm, by = Math.sin(a) * rr * rm, dome = Math.sqrt(Math.max(0, 1 - Math.min(1, rr) ** 2));
      const ang = rr > 0.8 ? a + (R() - 0.5) * 1.6 : R() * TAU, len = 0.022 + 0.014 * R(), wid = len * (0.45 + 0.15 * R());
      const nb = nrm([bx / RR * 0.85 + (R() - 0.5) * 0.5, by / RR * 0.85 + (R() - 0.5) * 0.5, dome + 0.2]);
      const ao = (0.45 + 0.55 * dome) * (0.8 + 0.2 * (by / RR * 0.5 + 0.5)), lum = 0.4 + 0.15 * R(), hue = R(), z = dome * 0.05 + R() * 0.004;
      const c = Math.cos(ang), s = Math.sin(ang), P = (p, q) => [bx + c * p * len - s * q * wid, by + s * p * len + c * q * wid, z + p * 0.003];
      for (const sg of [-1, 1]) {
        const n = nrm([nb[0] - s * sg * 0.3, nb[1] + c * sg * 0.3, nb[2]]), d = [lum * (sg > 0 ? 1.06 : 0.94), ao, hue, 1];
        const b0 = P(-0.5, 0), p1 = P(-0.2, 0.5 * sg), p2 = P(0.16, 0.4 * sg), tip = P(0.5, 0);
        S.tri(b0, p1, p2, n, n, n, d, d, d); S.tri(b0, p2, tip, n, n, n, d, d, d);
      }
    }
    out.push({ name: 'puff' + v, span: 0.5, geo: S.geometry() });
  }
  return out;
}
/** 把一个场景（scene + 正交相机已对好）画进一格：两遍（数据 / 法线）读回，2×2 合并进图集 A、B。 */
function bakeCell(renderer, scene, cam, setPass, A, B, W, x, y, cw, ch, cache) {
  const SS = 2, sw = cw * SS, sh = ch * SS, key = sw + 'x' + sh;
  if (!cache[key]) cache[key] = { rt: new THREE.WebGLRenderTarget(sw, sh, { samples: 4, depthBuffer: true }), buf: [new Uint8Array(sw * sh * 4), new Uint8Array(sw * sh * 4)] };
  const { rt, buf } = cache[key];
  for (let pass = 0; pass < 2; pass++) { setPass(pass); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, sw, sh, buf[pass]); }
  const [pa, pb] = buf;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    let r = 0, g = 0, b = 0, a = 0, nx = 0, ny = 0, nz = 0, na = 0;
    for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) { const k = ((j * 2 + dj) * sw + i * 2 + di) * 4; r += pa[k]; g += pa[k + 1]; b += pa[k + 2]; a += pa[k + 3]; nx += pb[k]; ny += pb[k + 1]; nz += pb[k + 2]; na += pb[k + 3]; }
    const o = ((y + j) * W + x + i) * 4;
    if (a > 0) { const f = 255 / a; A[o] = Math.min(255, r * f); A[o + 1] = Math.min(255, g * f); A[o + 2] = Math.min(255, b * f); }
    A[o + 3] = (a + 2) >> 2;
    if (na > 0) { const f = 255 / na; B[o] = Math.min(255, nx * f); B[o + 1] = Math.min(255, ny * f); B[o + 2] = Math.min(255, nz * f); }
    B[o + 3] = 255;
  }
}
function withBakeState(renderer, fn) {
  const prevTarget = renderer.getRenderTarget(), prevColor = new THREE.Color(), prevAlpha = renderer.getClearAlpha(), cache = {};
  renderer.getClearColor(prevColor); renderer.setClearColor(0x000000, 0);
  fn(cache);
  renderer.setRenderTarget(prevTarget); renderer.setClearColor(prevColor, prevAlpha);
  for (const c of Object.values(cache)) c.rt.dispose();
}
function finishAtlas(renderer, A, B, W, H, rects) {
  const la = weightedMips(A, W, H), lb = weightedMips(B, W, H, la);
  fillEmpty(la, la); fillEmpty(lb, la); keepCoverage(la, rects);
  return { texA: dataTexture(la, renderer), texB: dataTexture(lb, renderer), bytes: Math.round(W * H * 4 * 4 / 3) * 2 };
}
let sprays = null;
export function sprayAtlas(renderer) {
  if (sprays) return sprays;
  const W = 1024, H = 1024, C = 256, A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), tiles = {}, rects = [];
  const mat = new THREE.ShaderMaterial({ vertexShader: BAKE_VERT, fragmentShader: BAKE_FRAG, uniforms: { uPass: { value: 0 } }, side: THREE.DoubleSide });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  cam.position.set(0, 0, 5); cam.lookAt(0, 0, 0);
  withBakeState(renderer, (cache) => {
    sprayModels().forEach((m, i) => {
      const x = (i % 4) * C, y = Math.floor(i / 4) * C, h = m.span / 2;
      cam.left = -h; cam.right = h; cam.bottom = -h; cam.top = h; cam.updateProjectionMatrix();
      const mesh = new THREE.Mesh(m.geo, mat); mesh.frustumCulled = false; scene.add(mesh);
      bakeCell(renderer, scene, cam, (p) => { mat.uniforms.uPass.value = p; }, A, B, W, x, y, C, C, cache);
      scene.remove(mesh); m.geo.dispose();
      tiles[m.name] = { u0: x / W, v0: y / H, du: C / W, dv: C / H, span: m.span };
      rects.push({ x, y, w: C, h: C });
    });
  });
  mat.dispose();
  sprays = { ...finishAtlas(renderer, A, B, W, H, rects), tiles };
  return sprays;
}

// ---------------------------------------------------------------- 树皮
let barkTex = null;
function barkTextures(renderer) {
  if (barkTex) return barkTex;
  const W = 512, H = 1024, hgt = new Float32Array(W * H);
  const hsh = (i, j, pi, pj) => { let h = Math.imul(((i % pi) + pi) % pi, 374761393) + Math.imul(((j % pj) + pj) % pj, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, pi, pj) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hsh(i, j, pi, pj), b = hsh(i + 1, j, pi, pj), c = hsh(i, j + 1, pi, pj), d = hsh(i + 1, j + 1, pi, pj); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    // 竖向拉长的沟纹：横向 9 格、竖向 3 格的脊状噪声，横坐标被低频噪声扭一扭（沟会分叉、合并）；再叠一层细的
    const wu = u * 9 + (vn(u * 4, v * 6, 4, 6) - 0.5) * 1.6, r1 = 1 - Math.abs(2 * vn(wu, v * 3, 9, 3) - 1);
    const r2 = 1 - Math.abs(2 * vn(u * 22 + (vn(u * 8, v * 10, 8, 10) - 0.5) * 2, v * 7, 22, 7) - 1);
    hgt[y * W + x] = Math.pow(r1, 0.7) * 0.66 + r2 * 0.22 + vn(u * 64, v * 40, 64, 40) * 0.08 + vn(u * 160, v * 90, 160, 90) * 0.04;
  }
  const map = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, h = hgt[i], dx = hgt[y * W + (x + 1) % W] - hgt[y * W + (x + W - 1) % W], dy = hgt[((y + 1) % H) * W + x] - hgt[((y + H - 1) % H) * W + x];
    const n = nrm([-dx * 13, -dy * 6.5, 1]), l = 255 * (0.26 + 0.74 * h * h);
    map.set([l, l, l, 255], i * 4); nor.set([n[0] * 127.5 + 127.5, n[1] * 127.5 + 127.5, n[2] * 127.5 + 127.5, 255], i * 4);
  }
  const mk = (d) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  barkTex = { map: mk(map), normalMap: mk(nor) };
  return barkTex;
}
// tiny sway shared by bark and leaf cards: flex 0 at the root, about 1 at the outer twigs; ph = per-tree phase
const NEAR_WIND = /* glsl */`
  uniform float uTime; uniform float uW; uniform float uWind;
  vec3 flSway( vec3 p, float flex, float ph ) {
    float a = sin( uTime * uW + ph * 6.2832 + p.y * 0.21 ) * 0.6 + sin( uTime * uW * 3.0 + ph * 17.0 + p.x * 0.9 + p.z * 0.7 ) * 0.4;
    float b = sin( uTime * uW * 2.0 + ph * 11.0 + p.z * 0.33 );
    return vec3( a, 0.15 * b, 0.6 * b ) * ( uWind * flex * flex );
  }
`;
/** 树皮材质。opts.color 线性底色；opts.wind 梢头的摆幅（米，缺省 0.03）；opts.loop 循环秒数；opts.bump 沟纹的强度。几何体要有 flex 属性（[柔度, 相位]）。 */
export function barkMaterial(stage, { color = [0.11, 0.09, 0.07], wind = 0.03, loop = 16, bump = 1.6 } = {}) {
  const t = barkTextures(stage.renderer);
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(...color), map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(bump, bump) });
  m.customProgramCacheKey = () => 'flora-bark';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = stage.time; sh.uniforms.uW = { value: TAU / loop }; sh.uniforms.uWind = { value: wind };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 flex;\n${NEAR_WIND}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += flSway( position, flex.x, flex.y );');
  };
  return m;
}

// ---------------------------------------------------------------- 长一棵树
/**
 * 按规格长一棵有枝干结构的树。坐标是你给的坐标（摆在世界里就给世界坐标，做原型就让树根在原点）。spec：
 *   seed
 *   limbs: [{ pts: [[x, y, z]…], r: [各点半径] 或 [起, 止], level }]   明确给出的主干和大枝（折线会被磨圆、加一点扭曲）；level 缺省 0
 *   pads: [{ p: [x, y, z], r }]     要有一团叶的地方：从最近的大枝长一根弯曲的枝过去，再在那里分细枝
 *   levels: [{ n 每米几根 或 count 根数, len: [a, b] 米, angle: [a, b] 弧度, up 向上翘, gnarl 扭曲, from 从母枝的哪里开始, thick 半径 / 长度, segs }]
 *           逐级分叉的规则：levels[k] 是第 k 级枝上长出的子枝
 *   leaf: { tile 小枝名（不带序号）, size: [a, b] 面片边长, per 每个梢头几片, spread 散开的半径, squash 叶团压扁, flat 0..1 多平（1 = 全朝上，伞松、老橡树的层状叶团）,
 *           shell 0..1 叶片贴在叶团的表面、朝外（修剪成团的灌木）, droop 面片朝下垂的程度, thin(p) 可选：返回 0..1，这个位置留多少叶（眩光里稀一些）}
 *   twigTubes: false 最末一级细枝不建管子（被叶片挡住的远树省三角形）；
 *   sides 管子的边数（缺省 8，主干按粗细加到 20）；lobes 主干截面的棱（老树干不是圆的）；flare 根部外扩
 * 返回 { geo, cards, height, halfW, tris }。cards 的每一项：{ p, n 面的法线, a 面内朝上的方向, s 边长, tile, hue, ao, flex, puff 往叶团外掰的法线 }。
 */
export function growTree(spec) {
  const R = rng(spec.seed ?? 1), P = [], N = [], UV = [], FX = [], FD = [], IDX = [];
  const levels = spec.levels || [], leaf = spec.leaf || null, tips = [], nodes = [];
  let y0 = 1e9, y1 = -1e9, halfW = 0;
  const smoothLine = (pts, rad, gn) => {   // Catmull-Rom 加密 + 扭曲
    const out = [], rr = [], n = pts.length, at = (i) => pts[Math.max(0, Math.min(n - 1, i))];
    const rAt = (t) => rad.length === n ? (() => { const f = t * (n - 1), i = Math.min(n - 2, Math.floor(f)); return rad[i] + (rad[i + 1] - rad[i]) * (f - i); })() : rad[0] + (rad[1] - rad[0]) * t;
    let len = 0; for (let i = 1; i < n; i++) len += vlen(vsub(pts[i], pts[i - 1]));
    const steps = Math.max(3, Math.ceil(len / Math.max(spec.ringStep || 0.12, rAt(0) * 1.2)));
    for (let k = 0; k <= steps; k++) {
      const f = k / steps * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), q = [0, 0, 0];
      for (let c = 0; c < 3; c++) q[c] = 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t);
      const w = Math.sin(Math.PI * k / steps) * gn * len;
      out.push([q[0] + (vnz(k * 0.37 + len) - 0.5) * w, q[1] + (vnz(k * 0.41 + 7 + len) - 0.5) * w * 0.6, q[2] + (vnz(k * 0.29 + 13 + len) - 0.5) * w]); rr.push(rAt(k / steps));
    }
    return [out, rr, len];
  };
  const vnz = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), h = (k) => { let v = Math.imul(k, 668265263) ^ 0x5bd1e995; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }; return h(i) + (h(i + 1) - h(i)) * u; };
  const base = spec.base || (spec.limbs && spec.limbs[0].pts[0]) || [0, 0, 0];
  const tube = (pts, rr, level) => {
    const sides = Math.max(level >= 2 ? 3 : 5, Math.min(20, Math.round((spec.sides || 8) * (level === 0 ? 1 : level === 1 ? 0.7 : 0.4) + rr[0] * 14))), v0 = P.length / 3;
    let vv = R() * 4, fr = null;
    for (let k = 0; k < pts.length; k++) {
      const d = nrm(vsub(pts[Math.min(pts.length - 1, k + 1)], pts[Math.max(0, k - 1)]));
      let e1 = fr ? nrm(vsub(fr, [d[0] * vdot(fr, d), d[1] * vdot(fr, d), d[2] * vdot(fr, d)])) : perp(d)[0]; fr = e1;
      const e2 = cross(d, e1), r = rr[k];
      if (k) vv += vlen(vsub(pts[k], pts[k - 1])) / Math.max(0.25, rr[0] * 6.3 * 0.5);
      const hgt = Math.max(0, pts[k][1] - base[1]), fl = level === 0 && spec.flare ? 1 + spec.flare * Math.exp(-hgt / (rr[0] * 2.2)) : 1;
      for (let i = 0; i <= sides; i++) {
        const a = i / sides * TAU, lob = level === 0 && spec.lobes ? 1 + 0.07 * Math.sin(a * spec.lobes + hgt * 0.5) + 0.05 * Math.sin(a * 2 + hgt * 0.9 + 1) : 1;
        const c = Math.cos(a), s = Math.sin(a), rad = r * fl * lob, nx = e1[0] * c + e2[0] * s, ny = e1[1] * c + e2[1] * s, nz = e1[2] * c + e2[2] * s;
        P.push(pts[k][0] + nx * rad, pts[k][1] + ny * rad, pts[k][2] + nz * rad); N.push(nx, ny, nz); UV.push(i / sides * Math.max(1, Math.round(rr[0] * 5)), vv);
        FX.push(0, 0); FD.push(0.5, 0.75, 0, 0);
      }
      if (k) for (let i = 0; i < sides; i++) { const a = v0 + (k - 1) * (sides + 1) + i, b = a + sides + 1; IDX.push(a, a + 1, b + 1, a, b + 1, b); }
      y0 = Math.min(y0, pts[k][1]); y1 = Math.max(y1, pts[k][1]); halfW = Math.max(halfW, Math.hypot(pts[k][0] - base[0], pts[k][2] - base[2]));
    }
  };
  const grow = (pts, rr, level, center) => {
    if (!(spec.twigTubes === false && level >= levels.length)) tube(pts, rr, level);
    nodes.push({ pts, rr, level });
    const L = levels[level], n = pts.length, end = pts[n - 1], dirE = nrm(vsub(end, pts[Math.max(0, n - 3)]));
    if (!L) { tips.push({ p: end, d: dirE, c: center || end }); return; }
    let len = 0; for (let i = 1; i < n; i++) len += vlen(vsub(pts[i], pts[i - 1]));
    const count = L.count ?? Math.max(1, Math.round(L.n * len)), from = L.from ?? 0.3;
    let az = R() * TAU;
    for (let i = 0; i < count; i++) {
      const s = from + (1 - from) * (i + R()) / count, f = s * (n - 1), k = Math.min(n - 2, Math.floor(f)), t = f - k;
      const p = vadd(pts[k], vsub(pts[k + 1], pts[k]), t), tan = nrm(vsub(pts[k + 1], pts[k])), [e1, e2] = perp(tan), rp = rr[k];
      az += 2.4; const th = L.angle[0] + (L.angle[1] - L.angle[0]) * R();
      let d = nrm([tan[0] * Math.cos(th) + (e1[0] * Math.cos(az) + e2[0] * Math.sin(az)) * Math.sin(th), tan[1] * Math.cos(th) + (e1[1] * Math.cos(az) + e2[1] * Math.sin(az)) * Math.sin(th) + (L.up || 0), tan[2] * Math.cos(th) + (e1[2] * Math.cos(az) + e2[2] * Math.sin(az)) * Math.sin(th)]);
      const cl = (L.len[0] + (L.len[1] - L.len[0]) * R()) * (1 - 0.35 * s), segs = L.segs || 4, cp = [p];
      for (let j = 0; j < segs; j++) { const g = L.gnarl || 0; d = nrm([d[0] + (R() - 0.5) * g, d[1] + (R() - 0.5) * g + (L.lift || 0), d[2] + (R() - 0.5) * g]); cp.push(vadd(cp[j], d, cl / segs)); }
      const r0 = Math.min(rp * 0.7, cl * (L.thick || 0.035));
      grow(cp, cp.map((_, j) => r0 * (1 - 0.7 * j / segs)), level + 1, level + 1 >= levels.length - 1 ? end : null);
    }
    if (L.tip !== false) tips.push({ p: end, d: dirE, c: center || end });
  };
  for (const l of spec.limbs || []) { const [pts, rr] = smoothLine(l.pts, l.r, l.gnarl ?? 0.02); l._pts = pts; l._rr = rr; grow(pts, rr, l.level ?? 0, null); }
  for (const pad of spec.pads || []) {   // 从最近的大枝长一根枝到叶团
    let best = null;
    for (const nd of nodes) if (nd.level <= 1) for (let k = 0; k < nd.pts.length; k++) { const d = vlen(vsub(nd.pts[k], pad.p)); if (!best || d < best.d) best = { d, p: nd.pts[k], r: nd.rr[k] }; }
    const a = best.p, b = pad.p, mid = [(a[0] + b[0]) / 2 + (R() - 0.5) * best.d * 0.3, (a[1] + b[1]) / 2 - best.d * 0.12, (a[2] + b[2]) / 2 + (R() - 0.5) * best.d * 0.3];
    const r0 = Math.min(best.r * 0.8, 0.02 + best.d * 0.03), [pts, rr] = smoothLine([a, mid, b], [r0, r0 * 0.35], 0.05);
    const lv = levels.length - (spec.padLevels || 1);
    tube(pts, rr, 1); nodes.push({ pts, rr, level: 2 });
    const save = levels[lv]; if (pad.r && save) levels[lv] = { ...save, len: [pad.r * 0.45, pad.r * 1.0] };
    grow(pts.slice(-Math.max(3, Math.ceil(pts.length / 2))), rr.slice(-Math.max(3, Math.ceil(pts.length / 2))), lv, b);
    levels[lv] = save;
  }
  // 柔度：离树根越高、离主干越远越软
  const H = Math.max(1e-3, y1 - y0);
  for (let i = 0; i < P.length / 3; i++) { const t = Math.max(0, (P[i * 3 + 1] - y0) / H), w = Math.hypot(P[i * 3] - base[0], P[i * 3 + 2] - base[2]) / Math.max(1, halfW); FX[i * 2] = Math.min(1.2, t * 0.7 + w * 0.5); }
  // 叶
  const cards = [];
  if (leaf) for (const tp of tips) {
    const keep = leaf.thin ? leaf.thin(tp.p) : 1, per = Math.round(leaf.per * keep + R() - 0.5);
    for (let i = 0; i < per; i++) {
      const u = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], ul = Math.max(0.3, vlen(u)), sh = leaf.shell || 0, q = (Math.cbrt(R()) * (1 - sh) + (0.82 + 0.18 * R()) * sh) * leaf.spread / ul;
      const p = [tp.p[0] + u[0] * q, tp.p[1] + u[1] * q * (leaf.squash ?? 0.6), tp.p[2] + u[2] * q];
      const out = nrm([p[0] - tp.c[0], (p[1] - tp.c[1]) * 2 + leaf.spread * 0.5, p[2] - tp.c[2]]);
      const rn = nrm([R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]), fl = leaf.flat ?? 0.5;
      const ow = 0.3 + 1.6 * sh, n = nrm([rn[0] * (1 - fl) + out[0] * ow, rn[1] * (1 - fl) + fl * 1.2 + out[1] * ow, rn[2] * (1 - fl) + out[2] * ow]);
      // 面内"朝上"的方向：小枝朝外、朝梢头长，再按 droop 往下垂
      let a = [out[0] + tp.d[0] * 0.6 + (R() - 0.5), -(leaf.droop || 0) + (R() - 0.5) * 0.5 + out[1] * 0.3, out[2] + tp.d[2] * 0.6 + (R() - 0.5)];
      const an = vdot(a, n); a = nrm([a[0] - n[0] * an, a[1] - n[1] * an, a[2] - n[2] * an]);
      const dist = vlen(vsub(p, tp.c)) / Math.max(0.1, leaf.spread * 1.6);
      cards.push({ p, n, a, s: leaf.size[0] + (leaf.size[1] - leaf.size[0]) * R(), tile: leaf.tile + (R() < 0.5 ? 0 : 1), hue: R(), ao: Math.min(1, 0.45 + 0.6 * dist) * (0.65 + 0.35 * Math.min(1, Math.max(0, (p[1] - y0) / H))) * (sh ? 0.35 + 0.65 * sstep(-0.35, 0.55, u[1] / ul) : 1),
        flex: Math.min(1.4, (p[1] - y0) / H * 0.7 + 0.6), puff: out });
      halfW = Math.max(halfW, Math.hypot(p[0] - base[0], p[2] - base[2]) + leaf.size[1] * 0.4); y1 = Math.max(y1, p[1] + leaf.size[1] * 0.4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('flex', new THREE.Float32BufferAttribute(FX, 2)); geo.setAttribute('fdata', new THREE.Float32BufferAttribute(FD, 4));
  geo.setIndex(IDX); geo.computeBoundingSphere(); geo.computeBoundingBox();
  return { geo, cards, base, height: y1 - base[1], halfW, tris: IDX.length / 3 };
}

/** 把一棵（原点在树根的）树摆到世界里：at = { x, y, z, s 缩放, rot 绕 y 的转角, tint, tint2, phase }。变换过的面片加进 out；返回枝干用的矩阵。 */
export function placeTree(tree, at, out) {
  const s = at.s ?? 1, c = Math.cos(at.rot || 0), sn = Math.sin(at.rot || 0);
  const rotv = (v) => [v[0] * c + v[2] * sn, v[1], -v[0] * sn + v[2] * c];
  for (const k of tree.cards) { const p = rotv(k.p); out.push({ ...k, p: [at.x + p[0] * s, at.y + p[1] * s, at.z + p[2] * s], n: rotv(k.n), a: rotv(k.a), puff: rotv(k.puff), s: k.s * s, tint: at.tint, tint2: at.tint2, phase: at.phase ?? 0, ao: k.ao * (at.ao ?? 1) }); }
  return new THREE.Matrix4().compose(new THREE.Vector3(at.x, at.y, at.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), at.rot || 0), new THREE.Vector3(s, s, s));
}

// ---------------------------------------------------------------- 叶片面片
const CARD_MODES = { body: 'if ( al < 1.0 ) discard;', edge: 'if ( al <= 0.0 || al >= 1.0 ) discard;' };
function cardAttributes(geo, cards, sp, eye, order) {
  const n = cards.length, iTile = new Float32Array(n * 4), iA = new Float32Array(n * 4), iB = new Float32Array(n * 4), iP = new Float32Array(n * 4), mats = new Float32Array(n * 16);
  for (let j = 0; j < n; j++) {
    const k = cards[order[j]], T = sp.tiles[k.tile], x = cross(k.a, k.n), s = k.s, o = j * 16, t = k.tint || [0.2, 0.25, 0.06], t2 = k.tint2 || t;
    mats.set([x[0] * s, x[1] * s, x[2] * s, 0, k.a[0] * s, k.a[1] * s, k.a[2] * s, 0, k.n[0], k.n[1], k.n[2], 0, k.p[0], k.p[1], k.p[2], 1], o);
    iTile.set([T.u0, T.v0, T.du, T.dv], j * 4); iA.set([t[0], t[1], t[2], k.phase ?? 0], j * 4); iB.set([t2[0], t2[1], t2[2], k.ao ?? 1], j * 4); iP.set([k.puff[0], k.puff[1], k.puff[2], k.flex ?? 1], j * 4);
  }
  geo.setAttribute('iTile', new THREE.InstancedBufferAttribute(iTile, 4)); geo.setAttribute('iTintA', new THREE.InstancedBufferAttribute(iA, 4));
  geo.setAttribute('iTintB', new THREE.InstancedBufferAttribute(iB, 4)); geo.setAttribute('iPuff', new THREE.InstancedBufferAttribute(iP, 4));
  return mats;
}
/**
 * 一批叶片面片（growTree / placeTree 给的清单，也可以自己拼：草丛就是直接拼的）。每片是一张双面的方片，贴小枝图集的一格。
 * 返回 Group：'body'（实心部分，不透明、写深度、由近到远、投影）和 'edge'（轮廓上一像素宽的过渡，混合、由远到近）。
 * opts：eye 排序用的机位；loop 风的循环秒数；wind 梢头的摆幅（米）；trans 透光强度（1 左右；0 = 不透光）；puff 法线往叶团外掰多少（0..1）；
 *       shadow 投不投影（缺省 true）；receive 受不受影（缺省 true；阴影图罩不到的远树关掉，省掉每个像素的阴影采样）。userData.uTrans / uWind 是 { value }，可以在运行时改。
 */
export function leafCards(stage, sp, cards, { eye = null, loop = 16, wind = 0.03, trans = 1, puff = 0.55, shadow = true, receive = true } = {}) {
  const e = eye || stage.camera.position.toArray(), d2 = (k) => (k.p[0] - e[0]) ** 2 + (k.p[1] - e[1]) ** 2 + (k.p[2] - e[2]) ** 2;
  const near = cards.map((_, i) => i).sort((a, b) => d2(cards[a]) - d2(cards[b]));
  const U = { uTime: stage.time, uW: { value: TAU / loop }, uWind: { value: wind }, uTrans: { value: trans }, uPuff: { value: puff }, tA: { value: sp.texA }, tB: { value: sp.texB } };
  const root = new THREE.Group(); root.userData.uTrans = U.uTrans; root.userData.uWind = U.uWind; root.userData.count = cards.length;
  const vertPars = /* glsl */`
    attribute vec4 iTile; attribute vec4 iTintA; attribute vec4 iTintB; attribute vec4 iPuff;
    varying vec2 vTuv; varying vec4 vTintA; varying vec4 vTintB; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz; varying vec3 vPuff;
    ${NEAR_WIND}`;
  for (const mode of ['body', 'edge']) {
    const geo = new THREE.PlaneGeometry(1, 1), order = mode === 'body' ? near : [...near].reverse();
    const mesh = new THREE.InstancedMesh(geo, null, cards.length);
    mesh.instanceMatrix.array.set(cardAttributes(geo, cards, sp, e, order)); mesh.instanceMatrix.needsUpdate = true;
    const mat = new THREE.MeshLambertMaterial(mode === 'edge' ? { side: THREE.DoubleSide, transparent: true, depthWrite: false, depthFunc: THREE.LessDepth } : { side: THREE.DoubleSide });
    mat.customProgramCacheKey = () => 'flora-card-' + mode;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${vertPars}`)
        .replace('#include <project_vertex>', /* glsl */`
          vTuv = iTile.xy + uv * iTile.zw; vTintA = iTintA; vTintB = iTintB; vPuff = iPuff.xyz;
          vAx = normalize( instanceMatrix[0].xyz ); vAy = normalize( instanceMatrix[1].xyz ); vAz = normalize( instanceMatrix[2].xyz );
          vec4 mvPosition = instanceMatrix * vec4( transformed, 1.0 );
          mvPosition.xyz += flSway( instanceMatrix[3].xyz, iPuff.w, iTintA.a ) + vAy * ( ( uv.y - 0.3 ) * sin( uTime * uW * 4.0 + iTintA.a * 40.0 + instanceMatrix[3].x * 3.0 ) * uWind * 0.25 );
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <lights_lambert_pars_fragment>', /* glsl */`${FLORA_LIGHT}
          uniform sampler2D tA; uniform sampler2D tB; uniform float uTrans; uniform float uPuff;
          varying vec2 vTuv; varying vec4 vTintA; varying vec4 vTintB; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz; varying vec3 vPuff;
          vec3 flN;`)
        .replace('#include <map_fragment>', /* glsl */`
          vec4 ta = texture2D( tA, vTuv );
          float al = clamp( ( ta.a - 0.5 ) / max( fwidth( ta.a ), 1e-4 ) + 0.5, 0.0, 1.0 );
          ${CARD_MODES[mode]}
          diffuseColor.a = al;
          vec4 tb = texture2D( tB, vTuv );
          float flBark = 1.0 - smoothstep( 0.06, 0.2, ta.b );
          vec3 flLeaf = mix( vTintA.rgb, vTintB.rgb, clamp( ( ta.b - 0.25 ) / 0.75, 0.0, 1.0 ) );
          diffuseColor.rgb = mix( flLeaf, vec3( ${BARK_COLOR.join(', ')} ), flBark ) * ta.r * 2.0;
          rvAO = ta.g * vTintB.a;
          flTrans = uTrans * ( 1.0 - flBark );
          flTransCol = pow( flLeaf, vec3( 0.8 ) ) * vec3( 1.15, 1.0, 0.55 ) * ta.r * 2.0;
          vec3 flNt = tb.xyz * 2.0 - 1.0;
          flN = flNt.x * vAx + flNt.y * vAy + flNt.z * vAz * ( gl_FrontFacing ? 1.0 : -1.0 );
          flN = normalize( mix( normalize( flN ), normalize( vPuff ), uPuff ) );`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( flN, 0.0 ) ).xyz );');
    };
    mesh.material = mat; mesh.name = mode; mesh.frustumCulled = false; mesh.receiveShadow = receive; mesh.raycast = () => {};
    if (mode === 'edge') mesh.renderOrder = 1;
    else if (shadow) {
      mesh.castShadow = true;
      const dm = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
      dm.customProgramCacheKey = () => 'flora-card-depth';
      dm.onBeforeCompile = (sh) => {
        sh.uniforms.tA = U.tA;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iTile; varying vec2 vTuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vTuv = iTile.xy + uv * iTile.zw;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA; varying vec2 vTuv;').replace('#include <map_fragment>', 'if ( texture2D( tA, vTuv ).a < 0.5 ) discard;');
      };
      mesh.customDepthMaterial = dm;
    }
    root.add(mesh);
  }
  return root;
}

// ---------------------------------------------------------------- 把近景的树烘成替身
const BAKE_CARD_VERT = /* glsl */`
  attribute vec4 iTile; attribute vec4 iTintB; attribute vec4 iPuff; attribute vec4 iTintA;
  varying vec2 vTuv; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz; varying vec3 vPuff; varying vec2 vHa;
  void main() {
    vTuv = iTile.xy + uv * iTile.zw; vPuff = iPuff.xyz; vHa = vec2( iTintA.a, iTintB.a );
    vAx = normalize( instanceMatrix[0].xyz ); vAy = normalize( instanceMatrix[1].xyz ); vAz = normalize( instanceMatrix[2].xyz );
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
  }
`;
const BAKE_CARD_FRAG = /* glsl */`
  uniform float uPass; uniform sampler2D tA; uniform sampler2D tB;
  varying vec2 vTuv; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz; varying vec3 vPuff; varying vec2 vHa;
  void main() {
    vec4 ta = texture2D( tA, vTuv );
    if ( ta.a < 0.5 ) discard;
    if ( uPass < 0.5 ) gl_FragColor = vec4( ta.r, ta.g * vHa.y, ta.b < 0.12 ? 0.0 : 0.25 + 0.75 * fract( ( ta.b - 0.25 ) / 0.75 * 0.5 + vHa.x ), 1.0 );
    else {
      vec3 nt = texture2D( tB, vTuv ).xyz * 2.0 - 1.0;
      vec3 n = nt.x * vAx + nt.y * vAy + nt.z * vAz * ( gl_FrontFacing ? 1.0 : -1.0 );
      gl_FragColor = vec4( normalize( mix( normalize( n ), normalize( vPuff ), 0.6 ) ) * 0.5 + 0.5, 1.0 );
    }
  }
`;
/**
 * 把若干棵 growTree 的树（树根在原点）烘成替身图集。items：[{ name, tree, cell: 512 或 [宽, 高] }]；图集 2048 宽，按行排。
 * 返回值和 bakeFlora 的一样（{ texA, texB, tiles, names, bytes }），交给 impostors() 用。每片叶的"色相"烘进了图集，画的时候仍由每棵树的 tint / tint2 上色。
 */
export function bakeTrees(renderer, sp, items) {
  const W = 2048, FOOT = 0.03, cells = items.map((it) => (Array.isArray(it.cell) ? it.cell : [it.cell || 512, it.cell || 512]));
  let x = 0, y = 0, rowH = 0; const pos = cells.map(([cw, ch]) => { if (x + cw > W) { x = 0; y += rowH; rowH = 0; } const p = [x, y]; x += cw; rowH = Math.max(rowH, ch); return p; });
  const H = 2 ** Math.ceil(Math.log2(y + rowH)), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), tiles = {}, rects = [];
  const mat = new THREE.ShaderMaterial({ vertexShader: BAKE_VERT, fragmentShader: BAKE_FRAG, uniforms: { uPass: { value: 0 } }, side: THREE.DoubleSide });
  const cmat = new THREE.ShaderMaterial({ vertexShader: BAKE_CARD_VERT, fragmentShader: BAKE_CARD_FRAG, uniforms: { uPass: { value: 0 }, tA: { value: sp.texA }, tB: { value: sp.texB } }, side: THREE.DoubleSide });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  cam.position.set(0, 0, 200); cam.lookAt(0, 0, 0);
  withBakeState(renderer, (cache) => {
    items.forEach((it, i) => {
      const [cw, ch] = cells[i], [px, py] = pos[i], t = it.tree;
      const span = Math.max(t.height / (1 - FOOT - 0.03), t.halfW * 2 / 0.94 * (ch / cw)), ws = span * cw / ch;
      cam.left = -ws / 2; cam.right = ws / 2; cam.bottom = -FOOT * span; cam.top = (1 - FOOT) * span; cam.updateProjectionMatrix();
      const tubes = new THREE.Mesh(t.geo, mat); tubes.frustumCulled = false;
      const cg = new THREE.PlaneGeometry(1, 1), cm = new THREE.InstancedMesh(cg, cmat, t.cards.length);
      const cards = t.cards.map((k) => ({ ...k, phase: k.hue }));
      cm.instanceMatrix.array.set(cardAttributes(cg, cards, sp, null, cards.map((_, j) => j))); cm.frustumCulled = false;
      scene.add(tubes, cm);
      bakeCell(renderer, scene, cam, (p) => { mat.uniforms.uPass.value = p; cmat.uniforms.uPass.value = p; }, A, B, W, px, py, cw, ch, cache);
      scene.remove(tubes, cm); cg.dispose();
      tiles[it.name] = { u0: px / W, v0: py / H, du: cw / W, dv: ch / H, span, aspect: cw / ch, foot: FOOT, height: t.height, halfW: t.halfW, cell: cw + 'x' + ch };
      rects.push({ x: px, y: py, w: cw, h: ch });
    });
  });
  mat.dispose(); cmat.dispose();
  return { ...finishAtlas(renderer, A, B, W, H, rects), tiles, names: items.map((it) => it.name) };
}

// ---------------------------------------------------------------- 几种树的规格（原型：树根在原点）
/** 伞松（意大利石松 / 日本松一类）：光杆歪着上去，顶上几根大枝撑开一层平展的针叶团。h 树高，seed，lush 叶的多少（1 = 近景直接画的密度；烘替身时给 2 左右，树冠才实）。 */
export function umbrellaPineSpec(h = 11, seed = 1, lush = 1) {
  const R = rng(seed + 50), lean = (R() - 0.5) * 0.25 * h, lz = (R() - 0.5) * 0.2 * h, top = [lean, h * 0.62, lz], limbs = [{ pts: [[0, -0.4, 0], [lean * 0.3, h * 0.3, lz * 0.4], top], r: [h * 0.03, h * 0.024, h * 0.017], gnarl: 0.03 }];
  const n = 4 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), rr = h * (0.26 + 0.2 * R()), end = [top[0] + Math.cos(a) * rr, h * (0.84 + 0.1 * R()), top[2] + Math.sin(a) * rr]; limbs.push({ pts: [top, [top[0] + Math.cos(a) * rr * 0.5, h * 0.72, top[2] + Math.sin(a) * rr * 0.5], end], r: [h * 0.012, h * 0.005], level: 1, gnarl: 0.06 }); }
  return { seed, limbs, levels: [{ count: 0, len: [1, 1], angle: [0, 0] }, { n: 0.9, len: [h * 0.1, h * 0.2], angle: [0.6, 1.3], up: 0.25, gnarl: 0.5, from: 0.35, segs: 3 }, { count: 3, len: [h * 0.04, h * 0.08], angle: [0.5, 1.2], up: 0.5, gnarl: 0.4, from: 0.4, segs: 2 }],
    leaf: { tile: 'needle', size: [h * 0.095, h * 0.135], per: Math.round(7 * lush), spread: h * 0.08, squash: 0.35, flat: 0.72 }, sides: 7, lobes: 0, twigTubes: false, ringStep: 0.45 };
}
/** 暖色的阔叶树：几根大枝撑起圆浑、略分层的树冠。 */
export function broadTreeSpec(h = 10, seed = 1, lush = 1) {
  const R = rng(seed + 80), fork = [(R() - 0.5) * 0.1 * h, h * 0.3, (R() - 0.5) * 0.1 * h], limbs = [{ pts: [[0, -0.4, 0], [fork[0] * 0.5, h * 0.15, fork[2] * 0.5], fork], r: [h * 0.032, h * 0.026, h * 0.022], gnarl: 0.02 }];
  const n = 4 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), rr = h * (0.16 + 0.16 * R()), yy = h * (0.62 + 0.22 * R()); limbs.push({ pts: [fork, [fork[0] + Math.cos(a) * rr * 0.6, (fork[1] + yy) / 2, fork[2] + Math.sin(a) * rr * 0.6], [fork[0] + Math.cos(a) * rr, yy, fork[2] + Math.sin(a) * rr]], r: [h * 0.016, h * 0.006], level: 1, gnarl: 0.05 }); }
  return { seed, limbs, levels: [{ count: 0, len: [1, 1], angle: [0, 0] }, { n: 1.0, len: [h * 0.12, h * 0.24], angle: [0.5, 1.2], up: 0.15, gnarl: 0.45, from: 0.25, segs: 3 }, { count: 3, len: [h * 0.05, h * 0.1], angle: [0.5, 1.3], up: 0.2, gnarl: 0.4, from: 0.3, segs: 2 }],
    leaf: { tile: 'leaf', size: [h * 0.07, h * 0.1], per: Math.round(8 * lush), spread: h * 0.09, squash: 0.6, flat: 0.4, droop: 0.2 }, sides: 7, twigTubes: false, ringStep: 0.45 };
}
/** 修剪成团的灌木（日本园林里的修剪松、杜鹃）：几根露出来的枝干，各顶着一团圆浑的细叶。h 约 1–2.5 米。 */
export function cloudBushSpec(h = 1.6, seed = 1, tile = 'fine') {
  const R = rng(seed + 120), limbs = [], n = 5 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.8, rr = h * (0.25 + 0.55 * R()), yy = h * (0.5 + 0.45 * R()) * (1 - 0.25 * rr / h); limbs.push({ pts: [[Math.cos(a) * 0.08 * h, -0.2, Math.sin(a) * 0.08 * h], [Math.cos(a) * rr * 0.45, yy * 0.55, Math.sin(a) * rr * 0.45], [Math.cos(a) * rr, yy, Math.sin(a) * rr]], r: [h * 0.035, h * 0.012], gnarl: 0.08 }); }
  return { seed, limbs, levels: [{ count: 3, len: [h * 0.16, h * 0.28], angle: [0.8, 1.5], up: 0.35, gnarl: 0.5, from: 0.6, segs: 2 }],
    leaf: { tile, size: [h * 0.09, h * 0.135], per: 26, spread: h * 0.25, squash: 0.75, flat: 0.1, shell: 0.92 }, sides: 6, twigTubes: false, ringStep: 0.2 };
}

// ---------------------------------------------------------------- 修剪成团的灌木（近景）
/**
 * 修剪成团的灌木（日本园林的修剪松、黄杨团）：每株是一个半球形的外廓，外廓表面排着一个个圆浑密实的叶团，团与团之间露出枝干。
 * 每个叶团 = 贴在椭球面上、朝外的若干张 'puff' 密叶面片 + 里面一个暗色的实心（puffCores），所以团是实的、轮廓是圆的、下半是暗的。
 * plants：[{ x, y, z 树根, w 外廓半径, h 外廓高, seed, tint, tint2, rp 叶团半径（缺省 0.16 + 0.2 w）, n 叶团数（缺省按面积）, phase }]
 * opts：per 每团几片面片；size 面片边长 / 叶团半径；tile 面片名（不带序号）；tilt 面片朝向的乱度；squash 叶团竖向压扁；core 实心的颜色 / 叶色；
 *       eye 机位、face 0..1 面片往机位转多少（轮廓上的面片不再侧着、拉成一道道的）；density 叶团数 = density × 外廓面积 / 叶团截面
 * 返回 { cards（交给 leafCards）, cores（交给 puffCores）, limbs（交给 growTree 的 limbs 做枝干） }。
 */
export function cloudPuffs(plants, { per = 26, size = 1.2, tile = 'puff', tilt = 0.3, squash = 0.78, core = 0.45, eye = null, face = 0.5, density = 1.7 } = {}) {
  const cards = [], cores = [], limbs = [];
  for (const pl of plants) {
    const R = rng(pl.seed ?? 1), rp0 = pl.rp ?? 0.16 + 0.2 * pl.w, t1 = pl.tint, t2 = pl.tint2 || t1;
    const n = pl.n ?? Math.max(3, Math.min(40, Math.round(density * pl.w * Math.max(pl.w, pl.h) / (rp0 * rp0))));
    const ctr = [pl.x, pl.y + pl.h * 0.3, pl.z], coreCol = t1.map((c) => c * core);
    for (let i = 0; i < n; i++) {
      // 半球面上的斐波那契点（加一点乱）：从顶上一直排到贴地的一圈
      const fy = 1 - (i + 0.5) / n * 1.15, ry = fy > 0 ? Math.sqrt(1 - fy * fy) : 1, az = i * 2.39996 + R() * 0.6 + (pl.seed ?? 0);
      const rp = rp0 * (0.8 + 0.4 * R()), wr = Math.max(0, pl.w - rp * 0.7) * (0.85 + 0.15 * R());
      const c = [pl.x + Math.cos(az) * ry * wr, pl.y + rp * 0.5 + Math.max(0, fy) * Math.max(0, pl.h - rp * 1.3) + (R() - 0.5) * rp * 0.3, pl.z + Math.sin(az) * ry * wr];
      const out = nrm([c[0] - ctr[0], (c[1] - ctr[1]) * 1.5 + 0.3 * pl.h, c[2] - ctr[2]]), hf = Math.min(1, Math.max(0, (c[1] - pl.y) / pl.h));
      const k = Math.round(per * (0.85 + 0.3 * R()));
      for (let j = 0; j < k; j++) {
        let u = [0, 1, 0];
        for (let t = 0; t < 8; t++) { const q = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], l = vlen(q); if (l > 0.2 && l <= 1) { u = [q[0] / l, q[1] / l, q[2] / l]; break; } }
        if (u[1] < -0.55) u = nrm([u[0], -0.55, u[2]]);   // 底下看不见，少放
        const rr = rp * (0.74 + 0.16 * R()), p = [c[0] + u[0] * rr, c[1] + u[1] * rr * squash, c[2] + u[2] * rr];
        const o = nrm([u[0], u[1] / squash, u[2]]), ve = eye ? nrm(vsub(eye, p)) : o, f = eye ? face : 0;
        const nn = nrm([o[0] * (1 - f) + ve[0] * f + (R() - 0.5) * tilt * 2, o[1] * (1 - f) + ve[1] * f + (R() - 0.5) * tilt * 2, o[2] * (1 - f) + ve[2] * f + (R() - 0.5) * tilt * 2]);
        let a = [(R() - 0.5) * 0.6, 1, (R() - 0.5) * 0.6]; const an = vdot(a, nn); a = [a[0] - nn[0] * an, a[1] - nn[1] * an, a[2] - nn[2] * an];
        a = vlen(a) < 0.1 ? nrm(cross(nn, [1, 0, 0])) : nrm(a);
        const ao = (0.15 + 0.85 * sstep(-0.55, 0.8, u[1])) * (0.45 + 0.55 * hf);
        cards.push({ p, n: nn, a, s: rp * size * (0.9 + 0.25 * R()), tile: tile + (R() < 0.5 ? 0 : 1), hue: R(), ao, flex: 0.3 + 0.5 * hf,
          puff: nrm([o[0] * 0.7 + out[0] * 0.3, o[1] * 0.7 + out[1] * 0.3, o[2] * 0.7 + out[2] * 0.3]), tint: t1, tint2: t2, phase: pl.phase ?? 0 });
      }
      cores.push({ p: c, r: [rp * 0.7, rp * 0.7 * squash, rp * 0.7], color: coreCol });
      // 枝：从树根附近弯上去，到叶团的下半
      const b0 = [pl.x + (R() - 0.5) * pl.w * 0.3, pl.y - 0.05, pl.z + (R() - 0.5) * pl.w * 0.3], end = [c[0], c[1] - rp * squash * 0.35, c[2]];
      const mid = [b0[0] + (end[0] - b0[0]) * 0.55 + (R() - 0.5) * 0.15, b0[1] + (end[1] - b0[1]) * 0.35, b0[2] + (end[2] - b0[2]) * 0.55 + (R() - 0.5) * 0.15];
      limbs.push({ pts: [b0, mid, end], r: [0.016 + 0.02 * pl.w, 0.01], gnarl: 0.1 });
    }
    // 整株里面一个暗的实心：外廓里面不是空的
    cores.push({ p: [pl.x, pl.y + pl.h * 0.36, pl.z], r: [Math.max(0.05, pl.w - rp0 * 0.9), pl.h * 0.42, Math.max(0.05, pl.w - rp0 * 0.9)], color: coreCol.map((c) => c * 0.8) });
  }
  return { cards, cores, limbs };
}
/** 叶团里面暗的实心：一批椭球（实例化，80 面），受光、受影、投影。list：cloudPuffs 给的 cores（{ p, r: [rx, ry, rz], color }）。 */
export function puffCores(list) {
  const geo = new THREE.IcosahedronGeometry(1, 1), mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  list.forEach((c, i) => { m.compose(p.set(...c.p), q, s.set(...c.r)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, col.setRGB(...c.color)); });
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.name = 'puff-cores';
  return mesh;
}
