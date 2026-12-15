// 街道两侧建筑上的拱门构件库（素模阶段）：门洞、小拱窗、敞廊、一排小拱的廊、底层拱廊、盲拱、腰线 / 檐口、城门。
// 本轮只做真实的进深与体量（洞口真凹、柱子真立、线脚真凸），石缝、拱石分缝、雕花以后用贴图 / 着色器做。
//
// 坐标（"墙板"约定，见 stage.js 的 DIM）：米；原点在墙板底边中点、墙的外表面上；+x 沿墙向右，+y 向上，+z 指向街道。
//   墙板占 x ∈ [-w/2, w/2]、y ∈ [0, h]，外表面在 z = 0；z ≤ 0 的东西不出这个矩形（落地构件的墙脚往下多做 0.3 米，城门 0.6 米）；
//   z > 0 的凸出物（线脚、披水、窗台、挑檐）最多超出墙板边 0.15 米。建筑的墙留一个同样大小的矩形洞，构件原样塞进去。
//   洞口里面全部封住：侧壁 / 顶 / 底是石头，门窗最深处是 CLAY.dark，敞廊 / 拱廊的背墙与顶棚是 CLAY.stoneDark。
//   所有顶点带 uv（米制）：正面 u = x、v = y；洞口侧壁、拱腹沿表面展开（u = 沿轮廓的弧长，v = 进深）；腰线 u = x。
//
// 对外接口（每个函数返回 { group, w, h, depth, out, tris }；group 里每种材质合并成一个网格（敞廊 4 个，其余不超过 3 个），全部投影受影）：
//   敞廊、小拱廊、底层拱廊另有 interior：缺省 'shade'——里间的背墙和顶棚用 CLAY.shade（暗而不黑）；可选 'dark'、'stoneDark'。
//   两侧墙仍是 stoneDark；门洞、窗洞、背墙上暗门的最深处仍是 CLAY.dark。
//   makeDoor({ w=2.4 [1.8–3.0], h=3.6 [3.0–4.2], seed=1, hood=false, openW, openH, deep=0.5 [0.3–0.8], band })
//       圆拱门洞（缺省洞口 1.4 × 2.6），门扇退进墙里 deep；拱券平带 + 拱墩石；hood 带凸出的拱形披水。墙脚到 y = -0.3。
//       seed 变体：有无拱心石、拱墩石的样式（厚块 / 薄板）、拱券平带是否顺门框落到地面。
//   makeWindow({ w=1.4 [1.0–1.8], h=2.2 [1.8–2.6], seed=1, openW, openH, deep=0.65 [0.3–0.85] })
//       窄而深的小拱窗（缺省洞口 0.6 × 1.4）。seed 变体：有无拱券平带、窗台、拱心石。
//   makeLoggia({ bays=2 [1–4], bay=3.0 [2.2–3.8], h=3.6 [3.0–4.5], seed=1, deep=2.0 [1.2–3.0] })
//       楼上的敞廊：圆拱落在粗短圆柱上（方柱础、斗形 / 钟形柱头），柱间菱格铁栏杆，下面一道凸出的挑台托着，
//       里面是暗的（背墙上开暗的小门）。seed 变体：柱头样式、拱券平带有无、栏杆格子疏密与高度。
//   makeGallery({ bays=7 [4–10], bay=1.1 [0.8–1.5], h=2.6 [2.0–3.4], seed=1, deep=1.0 [0.6–2.0] })
//       一排小拱的廊：细柱、小圆拱，上面压一道檐口。seed 变体：柱头样式、拱券平带有无、窗台高度。
//   makeArcade({ bays=3 [2–5], bay=3.2 [2.6–4.0], h=4.2 [3.6–5.0], deep=2.6 [1.8–3.5], seed=1, roof=1.0 [0–1.6] })
//       底层拱廊：圆拱落在矮墩上，拱后面是能走人的廊子（z ∈ [-deep, 0]，背墙开暗门）。上面一面斜的披檐（30°）：
//       从拱顶上方往街上挑出 roof 米，向上斜着接到墙板顶边（y = h、z = 0）的主墙上（roof = 0 不要披檐）。
//       地面 y = 0，正面墙脚到 -0.3。floors = [每间地面比底边高多少]（缺省全 0，随坡一间一间往上走），entry = 入口那一间（缺省正中），
//       parapet = true 时入口以外各间都有 0.5 米矮栏墙（缺省按 seed）。seed 变体：矮栏墙、拱券平带、披檐下的托石。
//   makeBlindArch({ w=5 [3–8], h=6 [3–9], seed=1, out })
//       墙面上凸出（out 缺省 12–20 厘米）的大拱形，拱脚顺两侧落到底边。seed 变体：拱内墙面凹进 15 厘米、拱墩石、拱心石。
//   makeBand({ length=10, h=0.45, out=0.25, profile='string' | 'cornice' | 'plain' })
//       腰线 / 檐口：沿 x 的一根线脚，占 x ∈ [-length/2, length/2]、y ∈ [0, h]、z ∈ [0, out]（贴在墙面上，不占洞）。
//   makeGate({ w, spring, deep, wallH, panelW 缺省取 DIM.gate, seed=1, orders, cornice=true })  cornice=false：不做墙顶檐口（装到城墙上时由压顶线脚代替）
//       城门：一整段墙（宽 panelW、高 wallH、厚 deep，前后两面都看得见），贯通的筒拱门洞（不封）。
//       正面：orders（缺省 3 或 4，随 seed）圈向里一级级收进去的平带拱圈（每圈 0.3–0.4 米宽、退 0.22–0.35 米，平带内沿一道圆线脚），
//       最外一圈凸出的大券（外沿也有圆线脚）+ 方框，起拱点的拱墩线脚，
//       两侧宽而浅的壁柱，顶上檐口；背面：一圈凸出 15 厘米的券和通长的拱墩线。墙脚、门洞两侧、壁柱都往地面以下做到 y = -0.6。
import * as THREE from 'three';
import { DIM, CLAY, shadowed, rng, PART } from './stage.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- 几何收集器

const _v = new THREE.Vector3();
/**
 * 一种材质的三角形收集器（不带索引）。三角形的绕向按给的法线自动摆正，所以拼几何时只管把法线给对。
 * 部位标记：B.f = (p, n, uv, c, cn) → [part, s, t, L]（p / n / uv 是这个顶点，c / cn 是三角形的重心与面法线，全在变换前的局部坐标里）；
 * 每个三角形的三个顶点各调一次（部位只应当由 c / cn 决定，三个顶点相同）。B.f = null 时是 wall，pc = 0。
 */
class Buf {
  constructor() { this.p = []; this.n = []; this.uv = []; this.pt = []; this.pc = []; this.m = null; this.nm = null; this.f = null; }
  /** 之后加进来的顶点先经过矩阵 m（null = 不变换）。 */
  xf(m) { this.m = m; this.nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null; }
  tri(a, b, c, na, nb, nc, ua, ub, uc) {
    let P = [a, b, c], N = [na, nb, nc];
    const U = [ua, ub, uc], PL = P, NL = N;
    if (this.m) {
      P = P.map((p) => _v.set(p[0], p[1], p[2]).applyMatrix4(this.m).toArray());
      N = N.map((n) => _v.set(n[0], n[1], n[2]).applyMatrix3(this.nm).normalize().toArray());
    }
    const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], e2 = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (Math.hypot(g[0], g[1], g[2]) < 1e-9) return;
    const s = g[0] * (N[0][0] + N[1][0] + N[2][0]) + g[1] * (N[0][1] + N[1][1] + N[2][1]) + g[2] * (N[0][2] + N[1][2] + N[2][2]);
    const o = s < 0 ? [0, 2, 1] : [0, 1, 2];
    let tags = null;
    if (this.f) {
      const c = [0, 1, 2].map((k) => (PL[0][k] + PL[1][k] + PL[2][k]) / 3);
      const l1 = [PL[1][0] - PL[0][0], PL[1][1] - PL[0][1], PL[1][2] - PL[0][2]], l2 = [PL[2][0] - PL[0][0], PL[2][1] - PL[0][1], PL[2][2] - PL[0][2]];
      let cn = [l1[1] * l2[2] - l1[2] * l2[1], l1[2] * l2[0] - l1[0] * l2[2], l1[0] * l2[1] - l1[1] * l2[0]];
      const sn = [0, 1, 2].map((k) => NL[0][k] + NL[1][k] + NL[2][k]), cl = Math.hypot(...cn) || 1;
      cn = cn.map((v) => v / cl * (cn[0] * sn[0] + cn[1] * sn[1] + cn[2] * sn[2] < 0 ? -1 : 1));
      tags = [0, 1, 2].map((i) => this.f(PL[i], NL[i], U[i], c, cn));
    }
    for (const i of o) {
      this.p.push(...P[i]); this.n.push(...N[i]); this.uv.push(...U[i]);
      const t = tags ? tags[i] : null;
      this.pt.push(t ? t[0] : 0); this.pc.push(t ? t[1] : 0, t ? t[2] : 0, t ? t[3] : 0);
    }
  }
  quad(a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) { this.tri(a, b, c, na, nb, nc, ua, ub, uc); this.tri(a, c, d, na, nc, nd, ua, uc, ud); }
  get count() { return this.p.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('part', new THREE.Float32BufferAttribute(this.pt, 1));
    g.setAttribute('pc', new THREE.Float32BufferAttribute(this.pc, 3));
    return g;
  }
}

/** 去掉相邻的重复点（closed 时也去掉和首点重合的末点）。 */
function dedupe(pts, closed) {
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.abs(q[0] - p[0]) > 1e-6 || Math.abs(q[1] - p[1]) > 1e-6) out.push(p); }
  if (closed && out.length > 1) { const a = out[0], b = out[out.length - 1]; if (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6) out.pop(); }
  return out;
}
const area2 = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
/** 把闭合轮廓摆成逆时针（从 +z 看）。 */
const ccw = (pts) => (area2(pts) < 0 ? pts.slice().reverse() : pts);

/** 按法线方向取米制 uv：正对 z 的面 (x, y)，正对 x 的面 (z, y)，正对 y 的面 (x, z)。 */
function uvOf(p, n) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  if (az >= ax && az >= ay) return [p[0], p[1]];
  return ax >= ay ? [p[2], p[1]] : [p[0], p[2]];
}
/** 一个平的四边形（四个角按顺序给），法线 n。 */
function rect(B, a, b, c, d, n) { B.quad(a, b, c, d, n, n, n, n, uvOf(a, n), uvOf(b, n), uvOf(c, n), uvOf(d, n)); }

/** z = 常数的平面多边形（可带洞），face = 1 朝 +z、-1 朝 -z；uv = (x, y)。 */
function flat(B, contour, holes, z, face = 1) {
  const c = ccw(dedupe(contour, true));
  const hs = holes.map((h) => { const d = dedupe(h, true); return area2(d) > 0 ? d.slice().reverse() : d; });
  const faces = THREE.ShapeUtils.triangulateShape(c.map((p) => new THREE.Vector2(p[0], p[1])), hs.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const all = c.concat(...hs), n = [0, 0, face];
  for (const f of faces) {
    const [a, b, d] = f.map((i) => all[i]);
    B.tri([a[0], a[1], z], [b[0], b[1], z], [d[0], d[1], z], n, n, n, a, b, d);
  }
}

/**
 * 把一条平面折线沿 z 从 z0 拉到 z1，成一圈侧壁。side = 1：法线在前进方向的左手，-1：右手（逆时针轮廓的左手是里面）。
 * 相邻两段夹角小于 smooth 度时法线取平均（圆弧是光滑的，直角是硬的）。uv = (沿折线的弧长, z)，swapUV 时对调。
 * skip(a, b) 返回 true 的那一段不做（贴在墙上看不见的面）。
 */
function strip(B, pts, z0, z1, side, closed = false, o = {}) {
  pts = dedupe(pts, closed);
  const m = pts.length, ns = closed ? m : m - 1, N = [], L = [0];
  for (let i = 0; i < ns; i++) {
    const a = pts[i], b = pts[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    N.push([(-dy / l) * side, (dx / l) * side, 0]); L.push(L[i] + l);
  }
  const cosT = Math.cos(((o.smooth ?? 40) * PI) / 180);
  const vn = (i, end) => {
    const j = end ? i + 1 : i - 1;
    if (!closed && (j < 0 || j >= ns)) return N[i];
    const a = N[i], b = N[(j + ns) % ns];
    if (a[0] * b[0] + a[1] * b[1] < cosT) return a;
    const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
    return [x / l, y / l, 0];
  };
  const uv = (u, z) => (o.swapUV ? [z, u] : [u, z]);
  for (let i = 0; i < ns; i++) {
    const a = pts[i], b = pts[(i + 1) % m];
    if (o.skip && o.skip(a, b)) continue;
    const n0 = vn(i, 0), n1 = vn(i, 1);
    B.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], n0, n1, n1, n0, uv(L[i], z0), uv(L[i + 1], z0), uv(L[i + 1], z1), uv(L[i], z1));
  }
}

/** 棱柱：闭合轮廓从 z0 拉到 z1（z1 > z0），外侧壁 + 前盖（z1，朝 +z）；back 时加后盖（z0，朝 -z）。 */
function prism(B, contour, z0, z1, o = {}) {
  const c = ccw(dedupe(contour, true));
  strip(B, c, z0, z1, -1, true, o);
  if (o.front !== false) flat(B, c, [], z1, 1);
  if (o.back) flat(B, c, [], z0, -1);
}
/** 方块。缺省不做朝 -z 的背面（贴墙）。 */
function box(B, x0, x1, y0, y1, z0, z1, o = {}) { prism(B, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, { smooth: 0, ...o }); }
/** 左右对称的一对方块（给右边那个的 x 范围）。 */
function box2(B, x0, x1, y0, y1, z0, z1, o) { box(B, x0, x1, y0, y1, z0, z1, o); box(B, -x1, -x0, y0, y1, z0, z1, o); }
/** 墙面平面里从 p 到 q 的一根扁条（宽 wd、厚 th，中心在 z = zc）。栏杆用。 */
function bar(B, p, q, wd, zc, th) {
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = (-dy / l) * wd / 2, ny = (dx / l) * wd / 2;
  prism(B, [[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [p[0] - nx, p[1] - ny]], zc - th / 2, zc + th / 2, { back: true, smooth: 0 });
}

/** 绕竖直轴 (cx, cz) 旋转的回转体。prof = [[半径, y], …] 自下而上；flat 时每一面是平的（segs = 4 + phase π/4 就是方的斗形）。 */
function lathe(B, prof, segs, cx, cz, o = {}) {
  const ph = o.phase ?? 0, k = o.flat ? Math.cos(PI / segs) : 1;
  let v = 0;
  for (let j = 0; j < prof.length - 1; j++) {
    const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], dr = (r1 - r0) * k, dy = y1 - y0, l = Math.hypot(dr, dy);
    if (l < 1e-9) continue;
    const nr = dy / l, ny = -dr / l, ru = (r0 + r1) / 2;
    const P = (r, t, y) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)], Nn = (t) => [nr * Math.cos(t), ny, nr * Math.sin(t)];
    for (let s = 0; s < segs; s++) {
      const t0 = ph + (s * 2 * PI) / segs, t1 = ph + ((s + 1) * 2 * PI) / segs, tm = (t0 + t1) / 2;
      const n0 = o.flat ? Nn(tm) : Nn(t0), n1 = o.flat ? Nn(tm) : Nn(t1);
      B.quad(P(r0, t0, y0), P(r0, t1, y0), P(r1, t1, y1), P(r1, t0, y1), n0, n1, n1, n0, [t0 * ru, v], [t1 * ru, v], [t1 * ru, v + l], [t0 * ru, v + l]);
    }
    v += Math.hypot(r1 - r0, dy);
  }
}

/**
 * 沿一条平面折线（在 z = zc 的平面里）扫一个圆断面：圆线脚。折线按"左脚 → 拱顶 → 右脚"走，side 同 strip（-1：右手是拱心）。
 * 断面圆半径 rr、segs 段；uv = (沿折线的弧长, 沿断面的弧长)。
 */
function roll(B, pts, zc, rr, side, segs = 8) {
  pts = dedupe(pts, false);
  const m = pts.length, N = [];
  for (let i = 0; i < m - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); N.push([(-dy / l) * side, (dx / l) * side]); }
  const VN = pts.map((_, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(m - 2, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; });
  let u = 0, tot = 0;
  for (let i = 0; i < m - 1; i++) tot += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  const f0 = B.f;
  B.f = (p, n, uv) => [PART.moulding, uv[0] - tot / 2, uv[1], tot];      // 圆线脚：s 从中点（拱顶）量起，t 绕断面
  for (let i = 0; i < m - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    for (let j = 0; j < segs; j++) {
      const a0 = (j / segs) * 2 * PI, a1 = ((j + 1) / segs) * 2 * PI;
      const P = (k, f) => [pts[k][0] + VN[k][0] * Math.cos(f) * rr, pts[k][1] + VN[k][1] * Math.cos(f) * rr, zc + Math.sin(f) * rr];
      const Nn = (k, f) => [VN[k][0] * Math.cos(f), VN[k][1] * Math.cos(f), Math.sin(f)];
      B.quad(P(i, a0), P(i + 1, a0), P(i + 1, a1), P(i, a1), Nn(i, a0), Nn(i + 1, a0), Nn(i + 1, a1), Nn(i, a1), [u, a0 * rr], [u + l, a0 * rr], [u + l, a1 * rr], [u, a1 * rr]);
    }
    u += l;
  }
  B.f = f0;
}

// ---------------------------------------------------------------- 拱的轮廓

/** 圆弧上的点：圆心 (cx, cy)、半径 r，角度 a0 → a1，segs 段（含两端）。 */
function arc(cx, cy, r, a0, a1, segs) { const o = []; for (let i = 0; i <= segs; i++) { const a = a0 + ((a1 - a0) * i) / segs; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
/** 圆拱洞口的闭合轮廓（逆时针）：底 yb、起拱点 spring、半径 r。 */
const archHole = (cx, yb, spring, r, segs) => [[cx + r, yb], ...arc(cx, spring, r, 0, PI, segs), [cx - r, yb]];
/** 圆拱的开口折线：左脚 → 拱顶 → 右脚（城门的拱圈、门洞用）。 */
const archLine = (cx, yb, spring, r, segs) => [[cx - r, yb], ...arc(cx, spring, r, PI, 0, segs), [cx + r, yb]];
/** 拱圈（马蹄形的平带）：内半径 r0、外半径 r1，两脚落到 legB（缺省在起拱点，不带脚）。 */
const ringPoly = (cx, spring, r0, r1, segs, legB = spring) => [
  [cx + r1, legB], ...arc(cx, spring, r1, 0, PI, segs), [cx - r1, legB], [cx - r0, legB], ...arc(cx, spring, r0, PI, 0, segs), [cx + r0, legB],
];
/** 一排并排的圆拱（落在柱 / 墩上）合成的一个洞口轮廓（逆时针）：底 yb，开间中心 cxs，半径 r。 */
function arcadeHole(cxs, yb, spring, r, segs) {
  const right = cxs[cxs.length - 1] + r, left = cxs[0] - r, pts = [[right, yb]];
  for (let i = cxs.length - 1; i >= 0; i--) pts.push(...arc(cxs[i], spring, r, 0, PI, segs));
  pts.push([left, yb]);
  return pts;
}
/** 圆弧分段数：小拱 ≥ 10，中等 ≥ 16，大拱 ≥ 24。 */
const segsFor = (r) => (r >= 2 ? 40 : r >= 1.6 ? 24 : r >= 0.6 ? 16 : 10);

// ---------------------------------------------------------------- 部位标记（PART，见 stage.js）

const W0 = [PART.wall, 0, 0, 0];
/** 在 fn 执行期间给 B 挂上部位函数 f。 */
function tagged(B, f, fn) { const f0 = B.f; B.f = f; fn(); B.f = f0; }
/**
 * 拱上一点的 s：从拱顶量起的弧长（按半径 r0 算），面对墙时左负右正；起拱点以下（顺着门框直着落下去的部分）接着往下量，
 * |s| = π r0 / 2 + 离起拱点的高度。
 */
const archS = (cx, spring, r0, x, y) => (y > spring + 1e-6 ? (PI / 2 - Math.atan2(y - spring, x - cx)) * r0 : (x < cx ? -1 : 1) * ((PI / 2) * r0 + (spring - y)));
/** 离拱心的径向距离（起拱点以下是水平距离）。 */
const archRad = (cx, spring, x, y) => (y > spring + 1e-6 ? Math.hypot(x - cx, y - spring) : Math.abs(x - cx));
/**
 * 拱圈（马蹄形平带的棱柱，内沿半径 r0、外沿 r1，朝外的面在 z = zFace）：
 *   正面 / 背面、端面 → archFace（t = 离内沿的径向距离）；外沿侧面 → archFace（t 接着绕过外棱：r1 − r0 + 离正面的距离）；
 *   内沿侧面：起拱点以上 → soffit（t = −z，与后面的拱腹连续），以下（门框的直侧壁）→ wall。
 */
const tagRing = (cx, spring, r0, r1, zFace) => (p, n, uv, c, cn) => {
  const s = archS(cx, spring, r0, p[0], p[1]), L = PI * r0;
  if (Math.abs(cn[2]) > 0.5 || (cn[1] < -0.9 && c[1] <= spring + 1e-6)) return [PART.archFace, s, archRad(cx, spring, p[0], p[1]) - r0, L];   // 正面 / 背面、拱脚的端面
  const above = c[1] > spring + 1e-6, rx = c[0] - cx, ry = above ? c[1] - spring : 0;
  if (cn[0] * rx + cn[1] * ry > 0) return [PART.archFace, s, r1 - r0 + Math.abs(p[2] - zFace), L];
  return above ? [PART.soffit, s, -p[2], L] : W0;
};
/** 洞口的侧壁（沿洞口轮廓拉出来的一圈）：拱的部分 → soffit（s 同正面拱圈，t = −z = 从墙外表面往里的进深），直侧壁和底 → wall。cxs：一排拱的各个拱心。 */
const tagReveal = (cxs, spring, r) => (p, n, uv, c) => {
  if (c[1] <= spring + 1e-6) return W0;
  const cx = cxs.reduce((m, x) => (Math.abs(x - c[0]) < Math.abs(m - c[0]) ? x : m), cxs[0]);
  return [PART.soffit, archS(cx, spring, r, p[0], p[1]), -p[2], PI * r];
};
/** 拱形的披水（沿拱弯的线脚，断面是矩形）：s = 按中线半径从拱顶量起的弧长，t 绕断面（正面从内沿起，外侧面接着往后，内侧面为负）。 */
const tagHood = (cx, spring, h0, h1, zFace) => (p, n, uv, c, cn) => {
  const rm = (h0 + h1) / 2, s = archS(cx, spring, rm, p[0], p[1]), L = PI * rm;
  if (Math.abs(cn[2]) > 0.5 || (cn[1] < -0.9 && c[1] <= spring + 1e-6)) return [PART.moulding, s, archRad(cx, spring, p[0], p[1]) - h0, L];
  const above = c[1] > spring + 1e-6, rx = c[0] - cx, ry = above ? c[1] - spring : 0;
  return cn[0] * rx + cn[1] * ry > 0 ? [PART.moulding, s, h1 - h0 + Math.abs(p[2] - zFace), L] : [PART.moulding, s, -Math.abs(p[2] - zFace), L];
};
/** 整块的石头：s, t = 面上的局部坐标（现有的米制 uv），L = 这一块的随机数。 */
const tagBlock = (L) => (p, n, uv) => [PART.block, uv[0], uv[1], L];
/** 沿 x 的方条线脚（挑台、窗台线）：s = x − 中点，t 绕断面：底面从墙根往外 → 正面往上 → 顶面往回。 */
const tagBarX = (x0, x1, y0, y1, z0, z1) => (p, n, uv, c, cn) => {
  const d = z1 - z0, h = y1 - y0;
  const t = cn[1] < -0.5 ? p[2] - z0 : cn[2] > 0.5 ? d + (p[1] - y0) : cn[1] > 0.5 ? d + h + (z1 - p[2]) : p[1] - y0;
  return [PART.moulding, p[0] - (x0 + x1) / 2, t, x1 - x0];
};
/** 沿 z 的方条线脚（城门洞里的拱墩线）：s = z − 中点，t = 离内棱（x = xi、y = y0）的折线距离。 */
const tagBarZ = (xi, y0, z0, z1) => (p) => [PART.moulding, p[2] - (z0 + z1) / 2, (p[1] - y0) + Math.abs(p[0] - xi), Math.abs(z1 - z0)];
/** 一对左右对称的整块石头（各自一个随机数）。 */
function blocks2(B, SR, x0, x1, y0, y1, z0, z1, o) {
  tagged(B, tagBlock(SR()), () => box(B, x0, x1, y0, y1, z0, z1, o));
  tagged(B, tagBlock(SR()), () => box(B, -x1, -x0, y0, y1, z0, z1, o));
}
/** 每个构件给自己的整块石头取随机数的发生器：o.stones（整条街上用 slot 的 id 派生）缺省由 seed 派生。 */
const stoneRng = (o) => rng(o.stones ?? (o.seed ?? 1) * 7919 + 17);
/**
 * 独立方墩的墩身（pier）：朝街的面在 z = 0，墩身 x ∈ [xa, xb]、往里到 z = −d，墩身底 base、高 L。
 * s 绕墩一周：正面从左棱起 0..pw，右侧面接着往里 pw..pw+d，（背面 pw+d..2pw+d，看不见、没做），左侧面从里往外 2pw+d..2pw+2d；
 * 回到起点（正面左棱）的接缝两侧各有各的值。t = 离墩身底的高度（墙脚往地面以下的部分为负）。顶面、底面 → wall。
 */
const tagPier = (xa, xb, d, base, L) => (p, n, uv, c, cn) => {
  const pw = xb - xa, t = p[1] - base;
  if (cn[2] > 0.5) return [PART.pier, p[0] - xa, t, L];
  if (cn[0] > 0.5) return [PART.pier, pw - p[2], t, L];
  if (cn[0] < -0.5) return [PART.pier, 2 * pw + 2 * d + p[2], t, L];
  if (cn[2] < -0.5) return [PART.pier, pw + d + (xb - p[0]), t, L];
  return W0;
};
/** 多边形里落在 y = yl 的水平边上补进 xs 里的点（与相邻面共用顶点，免得 T 形接缝漏缝）。 */
function withPts(poly, xs, yl) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    out.push(a);
    if (Math.abs(a[1] - yl) < 1e-9 && Math.abs(b[1] - yl) < 1e-9) {
      const lo = Math.min(a[0], b[0]) + 1e-7, hi = Math.max(a[0], b[0]) - 1e-7;
      const mid = xs.filter((x) => x > lo && x < hi).sort((p, q) => (b[0] > a[0] ? p - q : q - p));
      for (const x of mid) out.push([x, yl]);
    }
  }
  return out;
}
/**
 * 一排圆拱（拱心 cxs、半径 r、起拱点 spring）洞口外沿的"拱头轮廓"：从最左一拱的左拱脚、沿每一拱的外沿（cw > 0 时是外加一圈的外沿）
 * 走到最右一拱的右拱脚，拱与拱之间沿起拱线走（两拱的圈相碰时在中线处切开，只到交点）。cw > 0 时顺手把每一圈共面的拱石面
 * （archFace，宽 cw，s / t / L 与凸出的拱券平带同一套：内沿半径 = r，所以和拱腹对得上）画进 B。
 * 返回 { path, xs }：path 给调用者拼墙面（墙面 = 墙板矩形减去"洞口 + 拱石圈"），xs 是起拱线上的所有顶点 x（起拱线以下的面补顶点用，
 * 免得 T 形接缝）。墙板两端不切：调用者保证最外两拱的圈不碰到墙板边，这样墙板四边的顶点和以前一样，和周围的墙对得上。
 */
function archHead(B, spring, cxs, r, cw, seg) {
  const n = cxs.length, R2 = r + cw, xs = new Set(), path = [];
  for (let i = 0; i < n; i++) {
    const cx = cxs[i], lo = i === 0 ? -Infinity : (cxs[i - 1] + cx) / 2, hi = i === n - 1 ? Infinity : (cx + cxs[i + 1]) / 2;
    xs.add(cx - r); xs.add(cx + r);
    if (cw <= 0) { path.push(...arc(cx, spring, r, PI, 0, seg)); continue; }
    const yAt = (x) => spring + Math.sqrt(Math.max(0, R2 * R2 - (x - cx) * (x - cx)));
    const clipL = cx - R2 < lo - 1e-9, clipR = cx + R2 > hi + 1e-9, outer = [];
    if (clipL) outer.push([lo, spring], [lo, yAt(lo)]);
    for (const q of arc(cx, spring, R2, PI, 0, seg)) if ((!clipL || q[0] > lo + 1e-9) && (!clipR || q[0] < hi - 1e-9)) outer.push(q);
    if (clipR) outer.push([hi, yAt(hi)], [hi, spring]);
    tagged(B, tagRing(cx, spring, r, R2, 0), () => flat(B, [...outer, [cx + r, spring], ...arc(cx, spring, r, 0, PI, seg), [cx - r, spring]], [], 0, 1));
    for (const q of outer) {
      if (Math.abs(q[1] - spring) < 1e-9) xs.add(q[0]);
      if (Math.abs(q[1] - spring) < 1e-9 && ((clipL && q[0] === lo) || (clipR && q[0] === hi))) continue;   // 两拱的圈在中线处相碰：墙面只到交点
      path.push(q);
    }
  }
  return { path, xs: [...xs].sort((p, q) => p - q) };
}
/** 无拱券平带时补在墙面上的那一圈共面拱石的宽度：随拱的大小 0.15–0.4 米，不超过拱顶到墙板顶的余量。 */
const flushRing = (r, room) => Math.max(0, Math.min(clamp(0.28 * r, 0.15, 0.4), room));

// ---------------------------------------------------------------- 共用的零件

/** 圆柱：方柱础 + 圆盘柱基 + 柱身 + 柱头（'cube' 斗形 / 'bell' 钟形）+ 方顶板。立在 (x, z)，y0 到 y1（顶板上沿），柱身半径 rad，顶板宽 a。 */
function column(B, x, z, y0, y1, rad, a, style, segs, SR) {
  // 部位：方柱础 + 柱基的圆盘是一块（block），柱身 shaft（s = 绕柱的弧长，t = 离柱身底的高度），颈环 + 柱头 + 顶板是一块（block）
  const Lb = SR(), Lc = SR();
  const pb = Math.max(rad * 1.45, a * 0.4), ph = clamp(rad * 0.75, 0.05, 0.15);
  tagged(B, tagBlock(Lb), () => box(B, x - pb, x + pb, y0, y0 + ph, z - pb, z + pb, { back: true }));
  const abH = clamp(rad * 0.45, 0.035, 0.09), capH = clamp(rad * 1.5, 0.1, 0.32);
  const yb = y0 + ph, yc = y1 - abH - capH, ys0 = yb + rad * 0.62, ys1 = yc - rad * 0.3;
  tagged(B, (p, n, uv, c) => (c[1] > ys0 + 1e-6 && c[1] < ys1 - 1e-6 ? [PART.shaft, uv[0], p[1] - ys0, ys1 - ys0] : [PART.block, uv[0], uv[1], c[1] < ys0 ? Lb : Lc]), () =>
    lathe(B, [[rad * 1.32, yb], [rad * 1.32, yb + rad * 0.22], [rad * 1.12, yb + rad * 0.42], [rad, ys0], [rad, ys1], [rad * 1.12, yc - rad * 0.25], [rad * 1.12, yc]], segs, x, z));
  tagged(B, tagBlock(Lc), () => {
    if (style === 'bell') lathe(B, [[rad * 1.12, yc], [rad * 0.98, yc], [rad * 1.15, yc + capH * 0.45], [a * 0.47, y1 - abH]], segs, x, z);
    else lathe(B, [[rad * 1.12 * Math.SQRT2, yc], [a * 0.46 * Math.SQRT2, y1 - abH]], 4, x, z, { phase: PI / 4, flat: true });
    box(B, x - a / 2, x + a / 2, y1 - abH, y1, z - a / 2, z + a / 2, { back: true });
  });
}

/** 菱格铁栏杆：x0..x1、y0..y1，中心在 z = zc；cell 是菱格的宽。上下两道扶手 + 两个方向交叉的细扁条。 */
function railing(B, x0, x1, y0, y1, zc, cell) {
  if (x1 - x0 < 0.15) return;
  const rw = 0.05;
  bar(B, [x0, y1 - rw / 2], [x1, y1 - rw / 2], rw, zc, 0.05);
  bar(B, [x0, y0 + rw / 2], [x1, y0 + rw / 2], rw * 0.8, zc, 0.04);
  const yb = y0 + rw * 0.8, yt = y1 - rw, hh = yt - yb, ch = cell * 0.78, m = cell / ch, mid = (x0 + x1) / 2;
  for (const s of [1, -1]) {
    for (let c = mid - Math.ceil((hh * m + (x1 - x0)) / cell + 1) * cell; c <= x1 + hh * m + cell; c += cell) {
      const lo = s > 0 ? yb + (x0 - c) / m : yb + (c - x1) / m, hi = s > 0 ? yb + (x1 - c) / m : yb + (c - x0) / m;
      const ya = Math.max(yb, lo), yz = Math.min(yt, hi);
      if (yz - ya < 0.03) continue;
      bar(B, [c + s * (ya - yb) * m, ya], [c + s * (yz - yb) * m, yz], 0.022, zc, 0.012);
    }
  }
}

/** 腰线 / 檐口的断面（z 朝外、y 朝上），贴墙的一边在 z = 0。 */
function bandProfile(kind, h, o) {
  if (kind === 'plain') return [[0, 0], [o, 0], [o, h], [0, h]];
  if (kind === 'cornice') {
    const pts = [[0, 0], [0.32 * o, 0], [0.32 * o, 0.24 * h], [0.42 * o, 0.24 * h]];
    for (let i = 0; i <= 5; i++) { const t = PI - (i / 5) * (PI / 2); pts.push([0.92 * o + 0.5 * o * Math.cos(t), 0.3 * h + 0.42 * h * Math.sin(t)]); }
    pts.push([o, 0.72 * h], [o, h], [0, h]);
    return pts;
  }
  return [[0, 0], [0.35 * o, 0], [o, 0.45 * h], [o, 0.82 * h], [0.78 * o, h], [0, h]];
}
const SWAP_XZ = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
/** 沿 x 拉一根线脚（cx 处，长 L，断面底在 y0；kind 是断面名或直接给断面点列 [[z, y], …]）。贴墙的那一面不做。 */
function band(B, cx, L, y0, h, o, kind, tag = null) {
  const prof = (Array.isArray(kind) ? kind : bandProfile(kind, h, o)).map(([z, y]) => [z, y + y0]);
  const m0 = B.m, local = new THREE.Matrix4().makeTranslation(cx, 0, 0).multiply(SWAP_XZ), f0 = B.f;
  const ylo = Math.min(...prof.map((q) => q[1]));
  // 部位：缺省是线脚——局部坐标里 z 是沿走向（从中点量起），侧面 uv = (z, 沿断面的弧长)；两端的端面 t 取高度
  B.f = tag || ((p, n, uv, c, cn) => (Math.abs(cn[2]) > 0.5 ? [PART.moulding, p[2], p[1] - ylo, L] : [PART.moulding, uv[0], uv[1], L]));
  B.xf(m0 ? m0.clone().multiply(local) : local);
  prism(B, prof, -L / 2, L / 2, { back: true, swapUV: true, skip: (a, b) => Math.abs(a[0]) < 1e-6 && Math.abs(b[0]) < 1e-6 });
  B.xf(m0); B.f = f0;
}

/** 背墙上的暗门形：在 z = zb 的墙面上挖一个小圆拱洞，进深 dd，最深处用 D 的材质。返回洞口轮廓（给背墙当洞）。 */
function backDoor(K, D, cx, yb, dw, dh, zb, dd) {
  const r = dw / 2, hole = archHole(cx, yb, yb + dh - r, r, 10);
  tagged(K, tagReveal([cx], yb + dh - r, r), () => strip(K, hole, zb, zb - dd, 1, true));
  flat(D, hole, [], zb - dd, 1);
  return hole;
}

/** 里间（背墙与顶棚）的材质。 */
const interiorMat = (o) => ({ shade: CLAY.shade, dark: CLAY.dark, stoneDark: CLAY.stoneDark })[o.interior || 'shade'] || CLAY.shade;

/** 把收集器装成 Group，算出墙板的进深、凸出和三角形数。 */
function finish(parts, w, h) {
  const group = new THREE.Group(), bb = new THREE.Box3();
  let tris = 0;
  for (const [B, mat] of parts) {
    if (!B.count) continue;
    const g = B.geometry(); g.computeBoundingBox(); bb.union(g.boundingBox);
    group.add(new THREE.Mesh(g, mat)); tris += B.count;
  }
  shadowed(group);
  return { group, w, h, depth: +Math.max(0, -bb.min.z).toFixed(3), out: +Math.max(0, bb.max.z).toFixed(3), tris };
}

// ---------------------------------------------------------------- 构件

/** 圆拱门洞：拱券平带、拱墩石，可带拱形披水；门扇退进墙里，里面是暗的。 */
export function makeDoor(o = {}) {
  const P = DIM.panel.door, R = rng(o.seed ?? 1);
  const w = clamp(o.w ?? P.w, 1.8, 3.0), h = clamp(o.h ?? P.h, 3.0, 4.2), hood = !!o.hood;
  const keystone = R() < 0.5, legs = R() < 0.4, impost = R() < 0.6 ? 'block' : 'slab';
  const bw = clamp(o.band ?? 0.1 * w, 0.18, 0.3), bOut = 0.06, hg = 0.06, hw = hood ? 0.16 : 0, hOut = 0.15;
  const ow = Math.min(o.openW ?? clamp((w * P.open.w) / P.w, 1.0, 1.8), w - 2 * (bw + 0.1)), r = ow / 2;
  const oh = Math.min(o.openH ?? clamp((h * P.open.h) / P.h, r + 1.5, 3.2), h - 0.12 - bw - (hood ? hg + hw : 0));
  const spring = oh - r, dd = clamp(o.deep ?? 0.5, 0.3, 0.8), seg = segsFor(r);
  const S = new Buf(), K = new Buf(), SR = stoneRng(o);
  const hole = archHole(0, 0, spring, r, seg);
  flat(S, [[-w / 2, -0.3], [w / 2, -0.3], [w / 2, h], [-w / 2, h]], [hole], 0, 1);
  tagged(S, tagReveal([0], spring, r), () => strip(S, hole, 0, -dd, 1, true));
  flat(K, hole, [], -dd, 1);
  tagged(S, tagRing(0, spring, r, r + bw, bOut), () => prism(S, ringPoly(0, spring, r, r + bw, seg, legs ? 0 : spring), 0, bOut));
  if (impost === 'block') blocks2(S, SR, r, r + bw + 0.1, spring - 0.22, spring, 0, bOut + 0.05);
  else blocks2(S, SR, r, r + bw + 0.06, spring - 0.1, spring, 0, bOut + 0.03);
  if (keystone) tagged(S, tagBlock(SR()), () => box(S, -0.13, 0.13, spring + r - 0.05, spring + r + bw + 0.04, 0, bOut + 0.05));
  if (hood) {
    const h0 = r + bw + hg, h1 = h0 + hw;
    tagged(S, tagHood(0, spring, h0, h1, hOut), () => prism(S, ringPoly(0, spring, h0, h1, seg), 0, hOut));
    blocks2(S, SR, h0, Math.max(h1, Math.min(h1 + 0.12, w / 2 + 0.14)), spring - 0.14, spring, 0, hOut);
  }
  return finish([[S, CLAY.stone], [K, CLAY.dark]], w, h);
}

/** 窄而深的小圆拱窗（像射孔），里面是暗的。 */
export function makeWindow(o = {}) {
  const P = DIM.panel.window, R = rng(o.seed ?? 1);
  const w = clamp(o.w ?? P.w, 1.0, 1.8), h = clamp(o.h ?? P.h, 1.8, 2.6);
  const ring = R() < 0.6, sill = R() < 0.7, keystone = ring && R() < 0.4;
  const ow = Math.min(o.openW ?? clamp((w * P.open.w) / P.w, 0.4, 0.8), w - 0.4), r = ow / 2, rw = ring ? clamp(0.1 * w, 0.1, 0.16) : 0;
  const oh = Math.min(o.openH ?? clamp((h * P.open.h) / P.h, r + 0.6, 1.8), h - 0.35 - rw);
  const ys = clamp((h - oh) / 2 - 0.05, 0.2, h - oh - 0.15 - rw), spring = ys + oh - r, dd = clamp(o.deep ?? 0.65, 0.3, 0.85), seg = segsFor(r);
  const S = new Buf(), K = new Buf(), SR = stoneRng(o);
  const hole = archHole(0, ys, spring, r, seg);
  if (ring) flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [hole], 0, 1);
  else {   // 无拱券平带：墙面上补一圈共面的拱石
    const { path } = archHead(S, spring, [0], r, flushRing(r, Math.min(h - spring - r - 0.03, w / 2 - r - 0.03)), seg);
    flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [[[r, ys], [r, spring], ...path.slice().reverse(), [-r, spring], [-r, ys]]], 0, 1);
  }
  tagged(S, tagReveal([0], spring, r), () => strip(S, hole, 0, -dd, 1, true));
  flat(K, hole, [], -dd, 1);
  if (ring) tagged(S, tagRing(0, spring, r, r + rw, 0.045), () => prism(S, ringPoly(0, spring, r, r + rw, seg), 0, 0.045));
  if (ring) blocks2(S, SR, r, r + rw + 0.04, spring - 0.08, spring, 0, 0.07);
  if (keystone) tagged(S, tagBlock(SR()), () => box(S, -0.08, 0.08, spring + r - 0.03, spring + r + rw + 0.03, 0, 0.08));
  if (sill) tagged(S, tagBlock(SR()), () => box(S, -(r + 0.1), r + 0.1, ys - 0.09, ys, 0, 0.09));
  return finish([[S, CLAY.stone], [K, CLAY.dark]], w, h);
}

/** 楼上的敞廊：圆拱落在粗短圆柱上，柱间菱格栏杆，挑台托着，里面是一间暗的廊子。 */
export function makeLoggia(o = {}) {
  const P = DIM.panel.loggia, R = rng(o.seed ?? 1);
  const n = Math.round(clamp(o.bays ?? 2, 1, 4)), bay = clamp(o.bay ?? P.bay, 2.2, 3.8), h = clamp(o.h ?? P.h, 3.0, 4.5);
  const w = n * bay, D = clamp(o.deep ?? 2.0, 1.2, 3.0);
  const cap = R() < 0.5 ? 'cube' : 'bell', hasRing = R() < 0.65, cell = 0.24 + R() * 0.12;
  const yf = 0.22, rad = clamp(0.07 * bay, 0.15, 0.25);
  let a = clamp(0.18 * bay, 0.42, 0.6);
  let rw = hasRing ? clamp(0.06 * bay, 0.14, 0.2) : 0;
  const minSpring = yf + 1.35;
  const r = Math.min((bay - a) / 2, h - 0.22 - rw - minSpring);
  a = bay - 2 * r;                                   // 墙板太矮时拱变小、柱距不变：多出来的宽度给柱头（或改成墩）
  rw = Math.min(rw, a / 2 - 0.03);
  const pier = a > 0.85, t = Math.min(a, 0.55);
  const spring = Math.min(yf + 2.35, h - 0.22 - rw - r), railH = Math.min(0.95 + R() * 0.15, spring - yf - 0.4);
  const cxs = Array.from({ length: n }, (_, i) => -w / 2 + bay * (i + 0.5)), seg = segsFor(r);
  const xL = cxs[0] - r, xR = cxs[n - 1] + r, yc = Math.min(h - 0.05, spring + r + 0.15);
  const S = new Buf(), K = new Buf(), I = new Buf(), DK = new Buf(), SR = stoneRng(o);
  const hole = arcadeHole(cxs, yf, spring, r, seg);
  if (rw > 0) flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [hole], 0, 1);
  else {   // 无拱券平带：墙面上补一圈共面的拱石
    const { path } = archHead(S, spring, cxs, r, flushRing(r, Math.min(h - spring - r - 0.03, xL + w / 2 - 0.03)), seg);
    flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [[[xR, yf], [xR, spring], ...path.slice().reverse(), [xL, spring], [xL, yf]]], 0, 1);
  }
  tagged(S, tagReveal(cxs, spring, r), () => strip(S, hole, 0, -t, 1, true));
  if (rw > 0) for (const cx of cxs) tagged(S, tagRing(cx, spring, r, r + rw, 0.05), () => prism(S, ringPoly(cx, spring, r, r + rw, seg), 0, 0.05));
  // 两头的拱脚落在墙上的拱墩石上
  tagged(S, tagBlock(SR()), () => box(S, xL - 0.12, xL + 0.1, spring - 0.22, spring, -t - 0.02, 0.05));
  tagged(S, tagBlock(SR()), () => box(S, xR - 0.1, xR + 0.12, spring - 0.22, spring, -t - 0.02, 0.05));
  // 柱子（太矮太宽时改成方墩）与柱间栏杆
  const posts = [];
  for (let k = 1; k < n; k++) {
    const x = -w / 2 + k * bay;
    if (pier) { tagged(S, tagPier(x - a / 2 + 0.04, x + a / 2 - 0.04, t, yf, spring - 0.2 - yf), () => box(S, x - a / 2 + 0.04, x + a / 2 - 0.04, yf, spring - 0.2, -t, 0.0, { front: true })); tagged(S, tagBlock(SR()), () => box(S, x - a / 2 - 0.02, x + a / 2 + 0.02, spring - 0.2, spring, -t - 0.02, 0.05)); posts.push([x - a / 2 + 0.04, x + a / 2 - 0.04]); }
    else { column(S, x, -t / 2, yf, spring, rad, a, cap, 12, SR); posts.push([x - rad, x + rad]); }
  }
  const xs = [xL, ...posts.flat(), xR];
  for (let i = 0; i < xs.length; i += 2) railing(I, xs[i], xs[i + 1], yf, yf + railH, -t / 2, cell);
  // 挑台
  tagged(S, tagBarX(-w / 2 - 0.06, w / 2 + 0.06, 0, yf, 0, 0.14), () => box(S, -w / 2 - 0.06, w / 2 + 0.06, 0, yf, 0, 0.14));
  // 里面的廊子：地面、顶棚、两侧墙、背墙（开一两个暗门）
  rect(S, [xL, yf, -t], [xR, yf, -t], [xR, yf, -D], [xL, yf, -D], [0, 1, 0]);
  const dim = DK;                                       // 里间的顶棚与背墙（材质见 interior）
  rect(dim, [xL, yc, -t], [xR, yc, -t], [xR, yc, -D], [xL, yc, -D], [0, -1, 0]);
  rect(K, [xL, yf, -t], [xL, yc, -t], [xL, yc, -D], [xL, yf, -D], [1, 0, 0]);
  rect(K, [xR, yf, -t], [xR, yc, -t], [xR, yc, -D], [xR, yf, -D], [-1, 0, 0]);
  const dh = Math.min(2.1, yc - yf - 0.2), doors = [];
  for (const i of n === 1 ? [0] : n === 2 ? [0] : [0, n - 1]) doors.push(backDoor(K, I, cxs[i] + (n === 2 ? bay / 2 : 0), yf, 0.95, dh, -D, 0.3));
  flat(dim, [[xL, yf], [xR, yf], [xR, yc], [xL, yc]], doors, -D, 1);
  return finish([[S, CLAY.stone], [K, CLAY.stoneDark], [DK, interiorMat(o)], [I, CLAY.iron]], w, h);
}

/** 一排小拱的廊：细柱上的小圆拱，后面一条暗的窄廊，上面压一道檐口。 */
export function makeGallery(o = {}) {
  const P = DIM.panel.gallery, R = rng(o.seed ?? 1);
  const n = Math.round(clamp(o.bays ?? 7, 4, 10)), bay = clamp(o.bay ?? P.bay, 0.8, 1.5), h = clamp(o.h ?? P.h, 2.0, 3.4);
  const w = n * bay, D = clamp(o.deep ?? 1.0, 0.6, 2.0);
  const cap = R() < 0.5 ? 'cube' : 'bell', hasRing = R() < 0.5, ys = R() < 0.5 ? 0.3 : 0.45;
  const a = clamp(0.22 * bay, 0.2, 0.32), t = a, rad = clamp(0.08 * bay, 0.075, 0.12), rw = hasRing ? clamp(0.09 * bay, 0.08, 0.12) : 0;
  const ch = clamp(h * 0.1, 0.2, 0.32), cOut = clamp(h * 0.055, 0.12, 0.18);
  const r = (bay - a) / 2, spring = Math.max(ys + 0.7, h - ch - 0.08 - rw - r), seg = segsFor(r);
  const cxs = Array.from({ length: n }, (_, i) => -w / 2 + bay * (i + 0.5)), xL = cxs[0] - r, xR = cxs[n - 1] + r, yc = Math.min(h - 0.05, spring + r + 0.1);
  const S = new Buf(), K = new Buf(), SR = stoneRng(o);
  const hole = arcadeHole(cxs, ys, spring, r, seg);
  if (rw > 0) flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [hole], 0, 1);
  else {   // 无拱券平带：墙面上补一圈共面的拱石（拱顶处的上沿藏在檐口后面）
    const { path } = archHead(S, spring, cxs, r, Math.min(0.15, Math.max(0, Math.min(h - spring - r - 0.03, xL + w / 2 - 0.02))), seg);
    flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [[[xR, ys], [xR, spring], ...path.slice().reverse(), [xL, spring], [xL, ys]]], 0, 1);
  }
  tagged(S, tagReveal(cxs, spring, r), () => strip(S, hole, 0, -t, 1, true));
  if (rw > 0) for (const cx of cxs) tagged(S, tagRing(cx, spring, r, r + rw, 0.035), () => prism(S, ringPoly(cx, spring, r, r + rw, seg), 0, 0.035));
  tagged(S, tagBlock(SR()), () => box(S, xL - 0.06, xL + 0.05, spring - 0.1, spring, -t - 0.02, 0.03));
  tagged(S, tagBlock(SR()), () => box(S, xR - 0.05, xR + 0.06, spring - 0.1, spring, -t - 0.02, 0.03));
  for (let k = 1; k < n; k++) column(S, -w / 2 + k * bay, -t / 2, ys, spring, rad, a, cap, 8, SR);
  tagged(S, tagBarX(-w / 2 - 0.04, w / 2 + 0.04, ys - 0.08, ys, 0, 0.07), () => box(S, -w / 2 - 0.04, w / 2 + 0.04, ys - 0.08, ys, 0, 0.07));
  band(S, 0, w + 0.1, h - ch, ch, cOut, 'cornice');
  rect(S, [xL, ys, -t], [xR, ys, -t], [xR, ys, -D], [xL, ys, -D], [0, 1, 0]);
  const DK = new Buf(), dim = DK;
  rect(dim, [xL, yc, -t], [xR, yc, -t], [xR, yc, -D], [xL, yc, -D], [0, -1, 0]);
  rect(K, [xL, ys, -t], [xL, yc, -t], [xL, yc, -D], [xL, ys, -D], [1, 0, 0]);
  rect(K, [xR, ys, -t], [xR, yc, -t], [xR, yc, -D], [xR, ys, -D], [-1, 0, 0]);
  rect(dim, [xL, ys, -D], [xR, ys, -D], [xR, yc, -D], [xL, yc, -D], [0, 0, 1]);
  return finish([[S, CLAY.stone], [K, CLAY.stoneDark], [DK, interiorMat(o)]], w, h);
}

/**
 * 底层拱廊：矮墩上的圆拱，后面能走人的廊子（背墙开暗门），上面一面斜的披檐从拱顶上方挑出、向上接到墙板顶的主墙上。
 * 地面可以逐间不同（o.floors：每间地面比墙板底边高多少，≥ 0，用来贴着坡道一间一间往上走，间与间之间一级踏步）。
 * 入口 o.entry 那一间敞开到地面，其余各间：o.parapet = true 时一律有 0.5 米的矮栏墙；缺省按 seed 决定有没有。
 */
export function makeArcade(o = {}) {
  const P = DIM.panel.arcade, R = rng(o.seed ?? 1);
  const n = Math.round(clamp(o.bays ?? 3, 2, 5)), bay = clamp(o.bay ?? P.bay, 2.6, 4.0), h = clamp(o.h ?? P.h, 3.6, 5.0), deep = clamp(o.deep ?? P.deep, 1.8, 3.5);
  const seedPar = R() < 0.5, ring = R() < 0.5, brackets = R() < 0.6, parapet = o.parapet ?? seedPar;
  const w = n * bay, t = 0.6, rw = ring ? 0.2 : 0;
  const fl = Array.from({ length: n }, (_, i) => Math.max(0, (o.floors && o.floors[i]) || 0));
  const run = clamp(o.roof ?? 1.0, 0, 1.6), rise = run * Math.tan((30 * PI) / 180), thick = 0.14;
  const yC = run > 0 ? h - rise - thick : h - 0.3;          // 披檐底面（挑出部分的平顶）的高度
  const r = Math.min((bay - clamp(bay * 0.22, 0.6, 0.85)) / 2, yC - 0.25 - rw - 1.0 - Math.max(...fl) * 0.5), pw = bay - 2 * r;
  const spring = yC - 0.25 - rw - r, seg = segsFor(r);
  const cxs = Array.from({ length: n }, (_, i) => -w / 2 + bay * (i + 0.5)), entry = clamp(o.entry ?? Math.floor(n / 2), 0, n - 1);
  const xL = -w / 2 + pw / 2, xR = -xL, yc = Math.min(h - 0.05, spring + r + 0.25);
  const xb = (i) => (i === 0 ? xL : -w / 2 + i * bay);       // 第 i 间地面的左边界（间与间以墩子中线分）
  const S = new Buf(), K = new Buf(), D = new Buf(), SH = new Buf(), SR = stoneRng(o);
  const ys = cxs.map((cx, i) => fl[i] + (parapet && i !== entry ? Math.min(0.5, spring - fl[i] - 0.5) : 0));
  const holes = cxs.map((cx, i) => archHole(cx, ys[i], spring, r, seg));
  // 正面：起拱线以上（无拱券平带时每拱外沿补一圈共面的拱石，圈宽 cw；拱顶处的上沿藏在披檐后面）；
  // 墙面是一整块（含两端贴墙的半墩——它读起来是墙的一段）；起拱线以下另画：两拱之间的方墩正面（pier）、各间洞口下面的矮栏墙 / 墙脚（wall）
  const cw = rw > 0 ? 0 : flushRing(r, Math.min(h - spring - r - 0.03, pw / 2 - 0.02));
  const { path, xs } = archHead(S, spring, cxs, r, cw, seg);
  const cl = cxs[0] - r, cr = cxs[n - 1] + r;
  flat(S, [[-w / 2, -0.3], [cl, -0.3], [cl, ys[0]], [cl, spring], ...path, [cr, spring], [cr, ys[n - 1]], [cr, -0.3], [w / 2, -0.3], [w / 2, h], [-w / 2, h]], [], 0, 1);
  const pierTag = (k) => tagPier(cxs[k - 1] + r, cxs[k] - r, t, Math.min(fl[k - 1], fl[k]), spring - Math.min(fl[k - 1], fl[k]));
  for (let i = 0; i < n; i++) flat(S, [[cxs[i] - r, -0.3], [cxs[i] + r, -0.3], [cxs[i] + r, ys[i]], [cxs[i] - r, ys[i]]], [], 0, 1);
  for (let k = 1; k < n; k++) {
    const xa = cxs[k - 1] + r, xb = cxs[k] - r;
    tagged(S, pierTag(k), () => flat(S, withPts([[xa, -0.3], [xb, -0.3], [xb, ys[k]], [xb, spring], [xa, spring], [xa, ys[k - 1]]], xs, spring), [], 0, 1));
  }
  // 洞口侧壁：拱的部分是拱腹；直侧壁里属于两拱之间方墩的那两面是 pier（接着墩子正面绕），两端的和矮栏墙顶是 wall
  holes.forEach((hole, i) => tagged(S, (p, nn, uv, c, cn) => {
    if (c[1] > spring + 1e-6) return [PART.soffit, archS(cxs[i], spring, r, p[0], p[1]), -p[2], PI * r];
    if (cn[0] < -0.5 && c[0] > cxs[i] && i < n - 1) return pierTag(i + 1)(p, nn, uv, c, cn);
    if (cn[0] > 0.5 && c[0] < cxs[i] && i > 0) return pierTag(i)(p, nn, uv, c, cn);
    return W0;
  }, () => strip(S, hole, 0, -t, 1, true)));
  if (rw > 0) for (const cx of cxs) tagged(S, tagRing(cx, spring, r, r + rw, 0.05), () => prism(S, ringPoly(cx, spring, r, r + rw, seg), 0, 0.05));
  for (let k = 0; k <= n; k++) {
    const x = -w / 2 + k * bay, x0 = Math.max(-w / 2, x - pw / 2 - 0.07), x1 = Math.min(w / 2, x + pw / 2 + 0.07);
    tagged(S, tagBlock(SR()), () => box(S, x0, x1, spring - 0.22, spring, -t - 0.04, 0.07));
  }
  // 廊子：逐间的地面与间之间的踏步、两侧墙、顶棚、背墙（暗门）
  for (let i = 0; i < n; i++) {
    const a = xb(i), b = i === n - 1 ? xR : xb(i + 1);
    rect(S, [a, fl[i], -t], [b, fl[i], -t], [b, fl[i], -deep], [a, fl[i], -deep], [0, 1, 0]);
    if (i > 0 && Math.abs(fl[i] - fl[i - 1]) > 1e-3) {
      const lo = Math.min(fl[i], fl[i - 1]), hi = Math.max(fl[i], fl[i - 1]), s = fl[i] > fl[i - 1] ? -1 : 1;
      rect(S, [a, lo, -t], [a, hi, -t], [a, hi, -deep], [a, lo, -deep], [s, 0, 0]);
    }
  }
  rect(K, [xL, fl[0], -t], [xL, yc, -t], [xL, yc, -deep], [xL, fl[0], -deep], [1, 0, 0]);
  rect(K, [xR, fl[n - 1], -t], [xR, yc, -t], [xR, yc, -deep], [xR, fl[n - 1], -deep], [-1, 0, 0]);
  rect(SH, [xL, yc, -t], [xR, yc, -t], [xR, yc, -deep], [xL, yc, -deep], [0, -1, 0]);
  const doors = (n >= 3 ? [0, n - 1] : [0]).map((i) => backDoor(K, D, cxs[i], fl[i], 1.1, Math.min(2.3, yc - fl[i] - 0.3), -deep, 0.3));
  const backOutline = [];
  for (let i = 0; i < n; i++) backOutline.push([xb(i), fl[i]], [i === n - 1 ? xR : xb(i + 1), fl[i]]);
  flat(SH, [...backOutline, [xR, yc], [xL, yc]], doors, -deep, 1);
  // 披檐：断面是一块楔形（贴墙的一边不做），墩子上方各一个托石
  if (run > 0) {
    // 部位：朝上的斜面 roof（s = 沿檐口从中点量起，t = 从上沿接墙处顺坡往下，L = 坡长），檐口的立面接着往下量（t > L）；底面、两端 wall
    const Ls = Math.hypot(run, h - yC - thick);
    band(S, 0, w, 0, h, run, [[0, yC], [run, yC], [run, yC + thick], [0, h]], (p, nn, uv, c, cn) =>
      cn[1] > 0.3 ? [PART.roof, p[2], Math.hypot(p[0], h - p[1]), Ls] : cn[0] > 0.9 ? [PART.roof, p[2], Ls + (yC + thick - p[1]), Ls] : W0);
    if (brackets) for (let k = 0; k <= n; k++) {
      const x = clamp(-w / 2 + k * bay, -w / 2 + 0.12, w / 2 - 0.12);
      band(S, x, 0.18, 0, 0, 0, [[0, yC - 0.4], [0.14, yC - 0.36], [run * 0.55, yC], [0, yC]], tagBlock(SR()));
    }
  }
  return finish([[S, CLAY.stone], [K, CLAY.stoneDark], [SH, interiorMat(o)], [D, CLAY.dark]], w, h);
}

/** 盲拱：墙面上浅浅凸出的大拱形，拱脚落到底边；可带凹进的拱内墙面。 */
export function makeBlindArch(o = {}) {
  const P = DIM.panel.blind, R = rng(o.seed ?? 1);
  const w = clamp(o.w ?? P.w, 3, 8), h = clamp(o.h ?? P.h, 3, 9);
  const field = R() < 0.5, impost = R() < 0.6, keystone = R() < 0.4, out = o.out ?? 0.12 + R() * 0.08, fd = 0.15;
  const lw = clamp(0.08 * w, 0.28, 0.5), R1 = Math.min(w / 2 - 0.12, h - 0.15 - 0.5), R0 = R1 - lw, spring = h - 0.15 - R1, seg = Math.max(20, segsFor(R1) / 2);
  const S = new Buf(), SR = stoneRng(o);
  const hole = field ? archHole(0, 0.3, spring, R0, seg) : null;
  flat(S, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], hole ? [hole] : [], 0, 1);
  if (hole) { tagged(S, tagReveal([0], spring, R0), () => strip(S, hole, 0, -fd, 1, true)); flat(S, hole, [], -fd, 1); }
  tagged(S, tagRing(0, spring, R0, R1, out), () => prism(S, ringPoly(0, spring, R0, R1, seg, 0), 0, out));
  if (impost) blocks2(S, SR, R0 - 0.05, R1 + 0.06, spring - 0.2, spring, 0, out + 0.04);
  if (keystone) tagged(S, tagBlock(SR()), () => box(S, -0.2, 0.2, spring + R0 - 0.06, spring + R1 + 0.06, 0, out + 0.04));
  return finish([[S, CLAY.stone]], w, h);
}

/** 腰线 / 檐口：一根沿 x 的线脚。 */
export function makeBand(o = {}) {
  const L = o.length ?? 10, h = o.h ?? DIM.panel.band.h, out = o.out ?? 0.25, S = new Buf();
  band(S, 0, L, 0, h, out, o.profile ?? 'string');
  return finish([[S, CLAY.stone]], L, h);
}

/** 城门：厚墙上的大圆拱门洞，正面层层收进的拱圈 + 凸出的大券与方框 + 拱墩线脚 + 两侧壁柱；筒拱贯通，背面简单。 */
export function makeGate(o = {}) {
  const G = DIM.gate, R = rng(o.seed ?? 1);
  const w = o.w ?? G.w, spring = o.spring ?? G.spring, deep = o.deep ?? G.deep, H = o.wallH ?? G.wallH, W = o.panelW ?? G.panelW;
  const n = o.orders ?? (R() < 0.5 ? 3 : 4), keystone = R() < 0.5;
  const yb = -0.6, r = w / 2, seg = 40;
  const pilW = clamp(W * 0.075, 0.7, 1.2), pilOut = 0.2, ringW = clamp(w * 0.1, 0.4, 0.6), ringOut = 0.14, frameW = 0.3, frameOut = 0.08;
  const bw = clamp((W / 2 - pilW - 0.2 - frameW - ringW - r) / n, 0.3, 0.4), st = clamp((deep * 0.4) / n, 0.22, 0.35), rr = 0.09;
  const Rk = (k) => r + (n - k) * bw, R0 = Rk(0), ih = 0.34;
  const S = new Buf(), SR = stoneRng(o);
  // 正面墙
  flat(S, [[-W / 2, yb], ...archLine(0, yb, spring, R0, seg), [W / 2, yb], [W / 2, H], [-W / 2, H]], [], 0, 1);
  // 层层收进的拱圈：每圈一段侧壁 + 一条朝前的平带 + 平带内沿一道圆线脚（背光时靠它的上下明暗读出层次）+ 起拱点的拱墩
  for (let k = 1; k <= n; k++) {
    const z0 = -(k - 1) * st, z1 = -k * st;
    tagged(S, tagReveal([0], spring, Rk(k - 1)), () => strip(S, archLine(0, yb, spring, Rk(k - 1), seg), z0, z1, -1));
    tagged(S, tagRing(0, spring, Rk(k), Rk(k - 1), z1), () => flat(S, ringPoly(0, spring, Rk(k), Rk(k - 1), seg, yb), [], z1, 1));
    roll(S, archLine(0, yb, spring, Rk(k) + rr * 0.6, seg), z1 + rr * 0.35, rr, -1);
    blocks2(S, SR, Rk(k) - 0.06, Rk(k - 1), spring - ih, spring, z1, z0 + 0.06);
  }
  roll(S, archLine(0, yb, spring, R0 + rr * 0.6, seg), rr * 0.35, rr, -1);
  // 门洞（筒拱，贯通）及洞里的拱墩线
  tagged(S, tagReveal([0], spring, r), () => strip(S, archLine(0, yb, spring, r, seg), -n * st, -deep, -1));
  tagged(S, tagBarZ(r - 0.07, spring - ih, -deep, -n * st), () => box(S, r - 0.07, r, spring - ih, spring, -deep, -n * st, { back: true }));
  tagged(S, tagBarZ(-(r - 0.07), spring - ih, -deep, -n * st), () => box(S, -r, -(r - 0.07), spring - ih, spring, -deep, -n * st, { back: true }));
  // 背面墙、顶、两侧
  flat(S, [[-W / 2, yb], ...archLine(0, yb, spring, r, seg), [W / 2, yb], [W / 2, H], [-W / 2, H]], [], -deep, -1);
  rect(S, [-W / 2, H, 0], [W / 2, H, 0], [W / 2, H, -deep], [-W / 2, H, -deep], [0, 1, 0]);
  for (const s of [-1, 1]) rect(S, [s * W / 2, yb, 0], [s * W / 2, H, 0], [s * W / 2, H, -deep], [s * W / 2, yb, -deep], [s, 0, 0]);
  // 正面：凸出的大券、方框、拱墩线脚、拱心石
  tagged(S, tagRing(0, spring, R0, R0 + ringW, ringOut), () => prism(S, ringPoly(0, spring, R0, R0 + ringW, seg), 0, ringOut));
  roll(S, arc(0, spring, R0 + ringW - rr * 0.6, PI, 0, seg), ringOut - rr * 0.35, rr, 1);
  const fx = R0 + ringW, ft = spring + R0 + ringW;
  prism(S, [[fx, spring], [fx + frameW, spring], [fx + frameW, ft + frameW], [-(fx + frameW), ft + frameW], [-(fx + frameW), spring], [-fx, spring], [-fx, ft], [fx, ft]], 0, frameOut, { smooth: 0 });
  for (const sx of [-1, 1]) band(S, sx * (R0 + W / 2 - pilW) / 2, W / 2 - pilW - R0, spring - ih, ih, 0.2, 'string');
  if (keystone) tagged(S, tagBlock(SR()), () => box(S, -0.3, 0.3, spring + R0 - 0.1, ft + 0.16, 0, ringOut + 0.1));
  // 两侧宽而浅的壁柱（柱础、柱头）与顶上的檐口（o.cornice = false 时不做：装到城墙上时由压顶的线脚代替）
  const pTop = H - 1.3;
  box2(S, W / 2 - pilW, W / 2, yb, pTop, 0, pilOut);
  blocks2(S, SR, W / 2 - pilW - 0.08, W / 2, yb, 0.45, 0, pilOut + 0.08);
  blocks2(S, SR, W / 2 - pilW - 0.1, W / 2, pTop, pTop + 0.3, 0, pilOut + 0.1);
  if (o.cornice !== false) band(S, 0, W, H - 0.7, 0.7, 0.4, 'cornice');
  band(S, 0, W - 2 * pilW, ft + frameW + 0.6, 0.3, 0.12, 'string');
  // 背面：一圈凸出的券、通长的拱墩线
  tagged(S, tagRing(0, spring, r, r + 0.55, -deep - 0.15), () => prism(S, ringPoly(0, spring, r, r + 0.55, seg), -deep - 0.15, -deep, { front: false, back: true }));
  B_back(S, W, r, spring, deep);
  return finish([[S, CLAY.stone]], W, H);
}
/** 城门背面的拱墩线（朝 -z 的一道腰线，从门洞边通到墙板边）。 */
function B_back(S, W, r, spring, deep) {
  S.xf(new THREE.Matrix4().makeRotationY(PI).multiply(new THREE.Matrix4().makeTranslation(0, 0, deep)));
  band(S, -(r + W / 2) / 2, W / 2 - r, spring - 0.3, 0.3, 0.14, 'string');
  band(S, (r + W / 2) / 2, W / 2 - r, spring - 0.3, 0.3, 0.14, 'string');
  S.xf(null);
}
