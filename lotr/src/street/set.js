// 街道布景（素模）：发卡弯（V 字）的两段上坡路、尖端的小空场、两侧的建筑体块、门口的平台与侧向台阶、
// 临时的城门、城门后面的墙和四周更高处的体量。只有体块与占位板，没有细节、没有贴图。
//
// 坐标（米，y 向上）：原点在马的路线过弯的顶点（尖端小空场的路面中心）。镜头在 +z 一侧，朝 −z 看进 V 字里；
// 面朝 −z 时 +x 在右手边。A 段（马来的路）从小空场伸向右前方（+x、−z），B 段（马去的路）伸向左前方（−x、−z）。
// 两段街道的中心线（马在直道上就跑在中心线上）相交于 V0（镜头脚下附近），V0 就是"V 字的尖"。
//
// 每段街道有自己的坐标：站距 u（从 V0 沿街道方向的距离）、横距 v（面朝街道远端时向右为正）。
//   A 段：v > 0 是外侧（高平台那一侧），v < 0 是楔形楼；B 段：v > 0 是楔形楼，v < 0 是外侧。
// 路面高度只随站距变（横向水平），A 段沿 u 下坡、B 段沿 u 上坡；小空场里两者按方位平滑过渡。
//
// 对外接口：buildSet() → {
//   group,                 整个布景（静态几何按材质合并）
//   groundY(x, z),         任意一点的地面高度：门口平台、台阶、高平台的顶面，否则是路面
//   roadY(x, z),           只算路面（不含平台）
//   path(l),               马的路线：l 是弧长，0 在过弯顶点，A 段为负、B 段为正 → { x, y, z, dir:[dx,dz], yaw, grade, curv }
//   SLOTS, SPOTS, GATE,    以后放拱门构件的位置、以后放人的位置、城门（见各自的说明）
//   V0, ROAD, ST, streetPt(st, u, v), spotMarkers()  （spotMarkers：?spots=1 时立的 1.75 米方块）
// }
import * as THREE from 'three';
import { CLAY, DIM, mergeGeometries, shadowed, rng } from './stage.js';
import { buildPlants } from './plants.js';
import { fxOn } from './fx.js';

const D2R = Math.PI / 180;

/** 道路的关键数字。 */
export const ROAD = {
  angA: 28, angB: 30,        // A、B 两段的轴线偏离 −z 的角度（A 向右、B 向左）：V 的开口角 58°
  rMin: 4.5,                 // 过弯的最小转弯半径（曲率连续的转弯，弯道全长 2·LH）
  half: DIM.street / 2,      // 半个街宽（墙面到中心线）
  gradeA: 0.09,              // A 段坡度（沿马前进方向上坡，即沿 u 下坡）
  gradeB: 0.08,              // B 段坡度（沿 u 上坡）
  gradeP: 0.03,              // 小空场的坡度（|u| < FLAT）
  flat: 9, ramp: 16,         // |u| 在 flat..ramp 之间坡度从 gradeP 平滑过渡到 gradeA / gradeB
  endA: 55,                  // A 段尽头那栋楼的墙面站距
  gateU: 31,                 // 城门外墙面的站距（B 段）
  backU: 48,                 // 城门后面那面墙的站距
  chamferZ: -7.2,            // 楔形楼朝镜头那一面（削掉的尖角）的 z
};

// ---------------------------------------------------------------- 马的路线：两段直线 + 曲率连续的转弯
// 航向角 a（在 x-z 平面里，方向 = (cos a, sin a)）从进弯的 aIn 平滑地转到出弯的 aOut（五次多项式，曲率连续、两端为零）。
const sA = Math.sin(ROAD.angA * D2R), cA = Math.cos(ROAD.angA * D2R), sB = Math.sin(ROAD.angB * D2R), cB = Math.cos(ROAD.angB * D2R);
const DIR_A = [sA, -cA], DIR_B = [-sB, -cB];                      // 两段街道从 V0 往远处的方向
const A_IN = Math.atan2(cA, -sA), A_OUT = Math.atan2(-cB, -sB) + Math.PI * 2;
const TURN = A_OUT - A_IN, A_MID = (A_IN + A_OUT) / 2;
/** 弯道的半长：最小半径 rMin 处曲率最大（五次多项式的最大斜率是 1.875）。 */
export const LH = (TURN / 2) * 1.875 * ROAD.rMin;
const s5 = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
const ds5 = (u) => (u <= 0 || u >= 1 ? 0 : 30 * u * u * (1 - u) * (1 - u));
const headAt = (l) => A_MID + (TURN / 2) * (2 * s5((l / LH + 1) / 2) - 1);
const curvAt = (l) => (TURN / 2) * ds5((l / LH + 1) / 2) / LH;
// 弯道的位置表（只算一次）：从顶点向两边积分
const NT = 600, DT = LH / NT, TAB = new Float64Array((2 * NT + 1) * 2);
{
  for (const sgn of [1, -1]) {
    let x = 0, z = 0;
    for (let i = 1; i <= NT; i++) {
      for (let k = 0; k < 4; k++) { const a = headAt(sgn * (i - 1 + (k + 0.5) / 4) * DT); x += sgn * Math.cos(a) * DT / 4; z += sgn * Math.sin(a) * DT / 4; }
      const j = NT + sgn * i; TAB[j * 2] = x; TAB[j * 2 + 1] = z;
    }
  }
}
function pathXZ(l) {
  if (l <= -LH) { const j = 0, a = A_IN; return [TAB[j] + Math.cos(a) * (l + LH), TAB[j + 1] + Math.sin(a) * (l + LH)]; }
  if (l >= LH) { const j = 2 * NT * 2, a = A_OUT; return [TAB[j] + Math.cos(a) * (l - LH), TAB[j + 1] + Math.sin(a) * (l - LH)]; }
  const f = (l + LH) / DT, i = Math.min(2 * NT - 1, Math.floor(f)), u = f - i;
  return [TAB[i * 2] + (TAB[i * 2 + 2] - TAB[i * 2]) * u, TAB[i * 2 + 1] + (TAB[i * 2 + 3] - TAB[i * 2 + 1]) * u];
}

/** V0：两段街道中心线的交点（"V 字的尖"），镜头就架在它附近。 */
export const V0 = (() => {
  const pA = pathXZ(-LH), pB = pathXZ(LH), hA = [Math.cos(A_IN), Math.sin(A_IN)], hB = [Math.cos(A_OUT), Math.sin(A_OUT)];
  const det = hA[0] * -hB[1] + hA[1] * hB[0], bx = pB[0] - pA[0], bz = pB[1] - pA[1];
  const s = (bx * -hB[1] + bz * hB[0]) / det;
  return [pA[0] + s * hA[0], pA[1] + s * hA[1]];
})();

/** 两段街道的坐标架：d 沿街道往远处，r 是面朝远处时的右手方向。 */
export const ST = {
  A: { d: DIR_A, r: [-DIR_A[1], DIR_A[0]], grade: ROAD.gradeA, sgn: -1 },
  B: { d: DIR_B, r: [-DIR_B[1], DIR_B[0]], grade: ROAD.gradeB, sgn: 1 },
};
/** 街道 st 上站距 u、横距 v 处的平面坐标 [x, z]。 */
export const streetPt = (st, u, v = 0) => { const S = ST[st]; return [V0[0] + S.d[0] * u + S.r[0] * v, V0[1] + S.d[1] * u + S.r[1] * v]; };

// ---------------------------------------------------------------- 路面高度
const I5 = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * u * u * (u * (u - 3) + 2.5); };   // ∫ s5
/** 沿街道的纵断面：站距 u（≥ 0）处比 V0 高出多少（未乘方向）。 */
function climb(u, g) {
  const { gradeP: gp, flat: a, ramp: b } = ROAD;
  return gp * u + (g - gp) * ((b - a) * I5((u - a) / (b - a)) + Math.max(0, u - b));
}
const E_AB = (() => { const x = DIR_B[0] - DIR_A[0], z = DIR_B[1] - DIR_A[1], n = Math.hypot(x, z); return [x / n, z / n]; })();
/** 路面高度（不含门口平台等）。A 段：−climb(uA)，B 段：+climb(uB)；在两段之间按方位平滑过渡。 */
export function roadY(x, z) {
  const rx = x - V0[0], rz = z - V0[1], r = Math.hypot(rx, rz) + 1e-6;
  const uA = Math.max(0, rx * DIR_A[0] + rz * DIR_A[1]), uB = Math.max(0, rx * DIR_B[0] + rz * DIR_B[1]);
  const q = (rx * E_AB[0] + rz * E_AB[1]) / r;
  const w = s5((q + 0.22) / 0.44);
  return -(1 - w) * climb(uA, ROAD.gradeA) + w * climb(uB, ROAD.gradeB);
}

/** 马的路线：弧长 l 处的位置、方向、航向（rider 的 yaw 约定：+x 朝前时 yaw = atan2(−dz, dx)）、坡度、曲率（右转为正）。 */
export function path(l) {
  const [x, z] = pathXZ(l), a = headAt(l), dx = Math.cos(a), dz = Math.sin(a);
  const y = roadY(x, z), p1 = pathXZ(l + 0.5), p0 = pathXZ(l - 0.5);
  const grade = (roadY(p1[0], p1[1]) - roadY(p0[0], p0[1])) / Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  return { x, y, z, dir: [dx, dz], yaw: Math.atan2(-dz, dx), grade, curv: curvAt(l) };
}

// ---------------------------------------------------------------- 砌墙的工具
// 一段墙由外表面上的两点 a → b 定义：站在街上面对墙时 a 在左、b 在右；t = 沿墙向右，n = 从墙面指向街道（与 DIM 的墙板约定一致）。
const frame = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), t = [dx / len, dz / len]; return { a, len, t, n: [-t[1], t[0]] }; };
const at = (F, x, d = 0) => [F.a[0] + F.t[0] * x + F.n[0] * d, F.a[1] + F.t[1] * x + F.n[1] * d];
const yawOf = (n) => Math.atan2(n[0], n[1]);   // 把局部 +z 转到 n 的 y 轴转角

/** 在墙的坐标里放一个盒子：沿墙 x0..x1、高 y0..y1、离墙面 d0..d1（负数在墙里面）。 */
function box(list, F, x0, x1, y0, y1, d0, d1) {
  if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || d1 - d0 < 1e-3) return;
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, d1 - d0);
  const c = at(F, (x0 + x1) / 2, (d0 + d1) / 2);
  g.rotateY(Math.atan2(-F.t[1], F.t[0])); g.translate(c[0], (y0 + y1) / 2, c[1]);
  list.push(g);
}

/**
 * 砌一段墙：外表面从 a 到 b，墙底 y0、墙顶 y1、厚 thick（向墙里），墙上留矩形洞 holes: [{x0, x1, y0, y1}]（x 从 a 量起，y 是绝对高度）。
 * 做法：把墙面按所有洞的边切成格子，去掉洞所在的格子，同一行里相邻的实心格子合成一个盒子。
 */
export function wall(list, a, b, y0, y1, thick, holes = []) {
  const F = frame(a, b);
  const xs = [0, F.len], ys = [y0, y1];
  for (const h of holes) { xs.push(Math.max(0, Math.min(F.len, h.x0)), Math.max(0, Math.min(F.len, h.x1))); ys.push(Math.max(y0, Math.min(y1, h.y0)), Math.max(y0, Math.min(y1, h.y1))); }
  const X = [...new Set(xs)].sort((p, q) => p - q), Y = [...new Set(ys)].sort((p, q) => p - q);
  const inHole = (x, y) => holes.some((h) => x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1);
  for (let j = 0; j < Y.length - 1; j++) {
    const ym = (Y[j] + Y[j + 1]) / 2;
    let run = -1;
    for (let i = 0; i <= X.length - 1; i++) {
      const solid = i < X.length - 1 && !inHole((X[i] + X[i + 1]) / 2, ym);
      if (solid && run < 0) run = i;
      if (!solid && run >= 0) { box(list, F, X[run], X[i], Y[j], Y[j + 1], -thick, 0); run = -1; }
    }
  }
  return F;
}

// ---------------------------------------------------------------- 布景
const PANEL = DIM.panel;
const RECESS = 0.08;      // 占位板比墙面凹进去的深度
const PLAT = { deep: 1.3, riser: 0.15, tread: 0.32, margin: 0.45, stepDeep: 1.15 };   // 门口平台的进深、台阶的踏步
/**
 * 正式构件模式（pieces）下，进深超过墙厚的构件要在墙后的实心体量里挖出的空腔深度（从墙外表面量起）。
 * 与 arches.js 各构件的 depth 对应（敞廊 2.3、底层拱廊 2.9、小拱廊 1.0），各留 5 厘米余量。门窗不超过墙厚，不用挖。
 */
const CAVITY = { loggia: 2.35, arcade: 2.95, gallery: 1.05 };
const FOOT = { door: 0.3, arcade: 0.3 };   // 落地构件的墙脚往下多做的部分：pieces 模式下墙洞也往下多留这么多，免得墙面和构件正面共面闪烁
/** 多边形（x-z 平面）向内平移 d 米（每条边沿内法线移 d，相邻两条移过的边求交点）。 */
function offsetPoly(pts, d) {
  const n = pts.length, c = pts.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]);
  const L = pts.map((p, i) => {
    const q = pts[(i + 1) % n], tx = q[0] - p[0], tz = q[1] - p[1], l = Math.hypot(tx, tz);
    let nx = -tz / l, nz = tx / l;
    if ((c[0] - p[0]) * nx + (c[1] - p[1]) * nz < 0) { nx = -nx; nz = -nz; }
    return { p: [p[0] + nx * d, p[1] + nz * d], t: [tx / l, tz / l] };
  });
  return L.map((A, i) => {
    const B = L[(i + n - 1) % n], det = A.t[0] * -B.t[1] + A.t[1] * B.t[0];
    if (Math.abs(det) < 1e-9) return A.p;
    const bx = B.p[0] - A.p[0], bz = B.p[1] - A.p[1], s = (bx * -B.t[1] + bz * B.t[0]) / det;
    return [A.p[0] + A.t[0] * s, A.p[1] + A.t[1] * s];
  });
}

/** 每种墙板的默认宽高（带 bay 的按开间数算宽）。 */
function panelSize(s) {
  const P = PANEL[s.kind];
  if (s.kind === 'loggia' || s.kind === 'gallery' || s.kind === 'arcade') return [s.w ?? P.bay * (s.bays || 2), s.h ?? P.h];
  if (s.kind === 'band') return [s.w, s.h ?? P.h];
  return [s.w ?? P.w, s.h ?? P.h];
}

/**
 * opts.pieces = true：正式构件模式——洞里不塞占位板、不建临时城门（由 facade.js 把 arches.js 的构件和正式城门放进去）。
 * 缺省（false）是素模：每个洞塞一块凹进去的占位板，城门是临时版。
 */
export function buildSet(opts = {}) {
  const PIECES = !!opts.pieces;
  const acc = { stone: [], stoneDark: [], paving: [], dark: [] };
  const SLOTS = [], SPOTS = [], RAISED = [];

  /** 门口平台、台阶、高平台：groundY 先问它们。 */
  const raise = (F, x0, x1, d0, d1, top) => RAISED.push({ o: at(F, x0, d0), t: F.t, n: F.n, len: x1 - x0, dep: d1 - d0, top });
  function groundY(x, z) {
    let y = roadY(x, z);
    for (const r of RAISED) {
      const px = x - r.o[0], pz = z - r.o[1], lx = px * r.t[0] + pz * r.t[1], ln = px * r.n[0] + pz * r.n[1];
      if (lx >= 0 && lx <= r.len && ln >= 0 && ln <= r.dep && r.top > y) y = r.top;
    }
    return y;
  }

  /**
   * 一栋楼临街的立面：外表面 a → b，楼板标高 base（缺省 = 墙脚路面的最高点），高 H，墙后面的实心体量进深 depth。
   * slots: [{kind, x（墙板中心离 a 的距离）, y（墙板底边离 base 的高度；门不用给，由门口平台定）, w?, h?, bays?, steps?}]
   * 每个 slot：墙上开同样大小的洞，洞里塞一块凹进 RECESS 的深色占位板；门前加平台与沿墙的台阶。
   */
  function facade(id, a, b, H, slots = [], opt = {}) {
    const F = frame(a, b);
    const road = (x) => { const p = at(F, x, 0.35); return Math.max(roadY(p[0], p[1]), opt.floor ?? -Infinity); };   // opt.floor：墙脚是平台而不是路面
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 12; i++) { const y = road(F.len * i / 12); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const base = opt.base ?? hi, yb = lo - 1.2, top = base + H, holes = [], cavs = [];
    for (const s of slots) {
      const [w, h] = panelSize(s);
      let y0 = base + (s.y || 0);
      if (s.kind === 'door') y0 = doorstep(F, s.x, w, road, s);
      // 底层拱廊（两种模式都这样算）：逐间的地面 = 那一间墙脚路面的最高点 + 2 厘米，随坡一间一间往上走；墙板底边 = 最低那一间。
      // 这样坡下一端不再高出路面，坡上一端路面也不会冒到廊子地面上来（路面网格在楼里面也有）。
      let floors = null;
      if (s.kind === 'arcade') {
        const n = s.bays || 3, bw = w / n, xa = s.x - w / 2;
        floors = [];
        for (let i = 0; i < n; i++) { let m = -Infinity; for (let k = 0; k <= 8; k++) m = Math.max(m, road(xa + bw * (i + k / 8))); floors.push(m + 0.02); }
        y0 = Math.min(...floors);
      }
      const x0 = s.kind === 'band' ? 0.05 : s.x - w / 2, x1 = s.kind === 'band' ? F.len - 0.05 : s.x + w / 2;
      if (!PIECES) holes.push({ x0, x1, y0, y1: y0 + h });
      else if (s.kind !== 'band') {                       // pieces：腰线贴在墙面上不开洞；落地构件的洞往下多留墙脚
        holes.push({ x0, x1, y0: y0 - (FOOT[s.kind] || 0), y1: y0 + h });
        if (CAVITY[s.kind]) cavs.push({ x0, x1, y0: y0 - (FOOT[s.kind] || 0), y1: y0 + h, deep: CAVITY[s.kind] });
        if (s.kind === 'arcade') arcadeFloor(F, s, x0, x1, floors, road);
      }
      if (!PIECES) box(acc.stoneDark, F, x0, x1, y0, y0 + h, -DIM.wall, -RECESS);
      const p = at(F, (x0 + x1) / 2);
      SLOTS.push({ id: `${id}.${s.kind}${SLOTS.filter((q) => q.id.startsWith(id + '.' + s.kind)).length}`, kind: s.kind, pos: [+p[0].toFixed(3), +y0.toFixed(3), +p[1].toFixed(3)], yaw: +yawOf(F.n).toFixed(4), w: +(x1 - x0).toFixed(2), h, ...(s.bays ? { bays: s.bays } : {}), ...(floors ? { floors: floors.map((f) => +(f - y0).toFixed(3)), entry: Math.floor((s.bays || 3) / 2) } : {}) });
    }
    wall(acc.stone, a, b, yb, top, DIM.wall, holes);
    if (opt.depth !== 0) {
      // pieces：楔形楼两条临街面的体量在削角那一端让开 skip0 / skip1 米（否则斜着插到削角面敞廊的里间里），那里由削角面自己的体量和实心核封住；
      // 深构件背后挖空腔（四周、上下都还是实心的，空腔不通天、不漏光），空腔后面仍是实心
      const dep = opt.depth ?? 8, x0 = PIECES ? opt.skip0 || 0 : 0, x1 = F.len - (PIECES ? opt.skip1 || 0 : 0);
      if (cavs.length) {
        const dc = Math.min(dep - 0.05, Math.max(...cavs.map((c) => c.deep))), w0 = DIM.wall - 0.01;
        wall(acc.stone, at(F, x0, -w0), at(F, x1, -w0), yb, top, dc - w0, cavs.map((c) => ({ ...c, x0: c.x0 - x0, x1: c.x1 - x0 })));
        box(acc.stone, F, x0, x1, yb, top, -dep, -dc);
      } else box(acc.stone, F, x0, x1, yb, top, -dep, -DIM.wall + 0.01);
    }
    if (opt.upper) box(acc.stone, F, 0.6, F.len - 0.6, top - 0.01, top + opt.upper, -(opt.depth ?? 8), -2.2);   // 退进去的上层体量
    return { F, base, top, road };
  }

  /** 门口：贴墙一块找平的平台，沿墙向坡下一侧走下去的台阶。返回门槛（平台顶面）的高度。 */
  function doorstep(F, xc, w, road, s) {
    const half = w / 2 + PLAT.margin, xa = xc - half, xb = xc + half;
    const ya = road(xa), yb = road(xb), down = ya > yb ? 1 : -1;                 // down：沿 +x 是坡下（1）还是坡上（-1）
    const thr = Math.max(ya, yb) + PLAT.riser + (s.lift || 0);                 // 坡上那一端只有一级
    const lo = Math.min(ya, yb) - 0.4;
    box(acc.paving, F, xa, xb, lo, thr, 0, PLAT.deep);
    raise(F, xa, xb, 0, PLAT.deep, thr);
    // 台阶：从平台坡下的一端起，沿墙一级一级往下走，直到与路面齐平
    let xe = down > 0 ? xb : xa, k = 1;
    for (; k <= 8; k++) {
      const top = thr - k * PLAT.riser, x2 = xe + down * PLAT.tread;
      if (top < road(x2) + 0.04) break;
      box(acc.paving, F, Math.min(xe, x2), Math.max(xe, x2), Math.min(road(x2), road(xe)) - 0.4, top, 0, PLAT.stepDeep);
      raise(F, Math.min(xe, x2), Math.max(xe, x2), 0, PLAT.stepDeep, top);
      xe = x2;
    }
    const p = at(F, xc, PLAT.deep * 0.5);
    const ps = at(F, xe - down * PLAT.tread * 0.5, PLAT.stepDeep * 0.5);
    SPOTS.push({ kind: 'citizen', action: 'stand', pos: [p[0], thr, p[1]], yaw: yawOf(F.n), note: `门口平台（${s.note || ''}）` });
    if (k > 2) SPOTS.push({ kind: 'citizen', action: 'stand', pos: [ps[0], thr - (k - 1.5) * PLAT.riser, ps[1]], yaw: yawOf(F.n), note: '门口台阶上', _step: true });
    return thr;
  }

  /**
   * pieces 模式下底层拱廊的地面：逐间水平（floors，绝对高度），入口那一间（正中，与 slot.entry 一致）敞开，其余各间是矮栏墙。
   * 墙本身往下砌到路面以下就是基座；入口以外各间再贴一道凸出 12 厘米的基座线脚，顶面跟着那一间的地面走。
   * 入口前一块平台（顶面 = 入口那一间的地面），两头沿墙一级一级下到路面。各间地面、平台、台阶都登记进 RAISED。
   */
  function arcadeFloor(F, s, x0, x1, floors, road) {
    const n = s.bays || 3, bay = (x1 - x0) / n, e = Math.floor(n / 2), xm = x0 + bay * (e + 0.5), fe = floors[e];
    for (let i = 0; i < n; i++) raise(F, x0 + bay * i, x0 + bay * (i + 1), -CAVITY.arcade, 0, floors[i]);
    const pa = xm - bay / 2 + 0.25, pb = xm + bay / 2 - 0.25, dp = PLAT.stepDeep;
    const low = (xa, xb) => Math.min(road(xa), road(xb)) - 0.4;
    for (let i = 0; i < n; i++) {
      if (i === e) continue;
      const a = i === e + 1 ? pb : i === 0 ? x0 - 0.1 : x0 + bay * i, b = i === e - 1 ? pa : i === n - 1 ? x1 + 0.1 : x0 + bay * (i + 1);
      if (floors[i] - 0.02 > low(a, b) + 0.45) box(acc.stone, F, a, b, low(a, b), floors[i] - 0.02, 0, 0.12);
    }
    if (fe - Math.min(road(pa), road(pb)) < 0.06) return;          // 入口的地面本来就贴着路面：不用平台
    box(acc.paving, F, pa, pb, low(pa, pb), fe, 0, dp);
    raise(F, pa, pb, 0, dp, fe);
    for (const dir of [-1, 1]) {
      let xe = dir < 0 ? pa : pb;
      for (let k = 1; k <= 14; k++) {
        const top = fe - k * PLAT.riser, x2 = xe + dir * PLAT.tread;
        if (top < road(x2) + 0.04) break;
        box(acc.paving, F, Math.min(xe, x2), Math.max(xe, x2), low(xe, x2), top, 0, dp);
        raise(F, Math.min(xe, x2), Math.max(xe, x2), 0, dp, top);
        xe = x2;
      }
    }
  }

  // 一段街道一侧的立面：u0..u1；side = +1 在右手（v = +half），-1 在左手
  const H2 = ROAD.half;
  function side(id, st, sideSgn, u0, u1, H, slots, opt = {}) {
    const v = sideSgn * (H2 + (opt.inset || 0));
    // 面对墙时 a 在左：右侧的墙面对时左手是远端（u1），左侧的墙左手是近端（u0）
    const a = sideSgn > 0 ? streetPt(st, u1, v) : streetPt(st, u0, v), b = sideSgn > 0 ? streetPt(st, u0, v) : streetPt(st, u1, v);
    const xOf = (u) => (sideSgn > 0 ? u1 - u : u - u0);
    return facade(id, a, b, H, slots.map((s) => ({ ...s, x: xOf(s.u) })), opt);
  }

  // ---------------- 楔形楼（V 字中间那栋）：朝镜头的削角面 + A 段左侧 + B 段右侧
  const uCh = (st, v) => (ROAD.chamferZ - V0[1] - ST[st].r[1] * v) / ST[st].d[1];
  const uChA = uCh('A', -H2), uChB = uCh('B', H2);
  const chA = streetPt('A', uChA, -H2), chB = streetPt('B', uChB, H2);
  {
    // 削角面：面对它（朝 −z 看）时 B 端在左、A 端在右。地面向 A 一侧低，门口的台阶朝 A 一侧走下去
    const len = Math.hypot(chA[0] - chB[0], chA[1] - chB[1]);
    facade('wedge.tip', chB, chA, 12.6, [
      { kind: 'door', x: len * 0.36, note: '楔形楼尖角' },
      { kind: 'window', x: len * 0.80, y: 1.1 },
      { kind: 'band', y: 4.2 },
      { kind: 'loggia', bays: 2, x: len / 2, y: 4.65 },
      { kind: 'band', y: 8.6 },
      { kind: 'window', x: len * 0.3, y: 9.3, h: 2.0 }, { kind: 'window', x: len * 0.7, y: 9.3, h: 2.0 },
    ], { depth: 3 });
    // 楔形楼的实心体量：削角面、两条临街面围成的多边形，拉高
    const far = (st, u, v) => streetPt(st, u, v);
    const poly = [chB, chA, far('A', ROAD.endA - 0.5, -H2 - 0.6), far('A', ROAD.endA + 8, -H2 - 14), far('B', ROAD.gateU + 6, H2 + 14), far('B', ROAD.gateU + 0.5, H2 + 0.6)];
    const core = (y0, y1, s) => { const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); acc.stone.push(g); };
    const inner = (pts, k) => { const c = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length], [0, 0]); return pts.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]); };
    // pieces：实心核从临街的墙面往里让出 3 米（素模时离墙面只有一米左右，会挡住敞廊、拱廊的里间）
    const innerPoly = PIECES ? offsetPoly(poly, 3.0) : inner(poly, 0.97);
    core(-6, 12.2, new THREE.Shape(innerPoly.map(([x, z]) => new THREE.Vector2(x, -z))));
    // 楔形楼背后更高的一层（上一层台地上的房子）：从镜头看过去在楔形楼屋顶后面露出来，挡住天
    const back = inner(poly.slice(2), 0.75);
    core(-6, 21, new THREE.Shape(back.map(([x, z]) => new THREE.Vector2(x, -z))));
  }
  // A 段左侧（楔形楼临 A 段的一面）：随坡一栋一栋往下错落
  side('wedge.A1', 'A', -1, uChA, 26, 12.4, [
    { kind: 'door', u: 18.6, note: 'A 左 1' }, { kind: 'window', u: 23.2, y: 1.2 },
    { kind: 'band', y: 4.2 }, { kind: 'loggia', bays: 3, u: 20.5, y: 4.7 },
    { kind: 'band', y: 8.5 },
  ], { depth: 4, skip0: 4.5 });
  side('wedge.A2', 'A', -1, 26, 40, 12.0, [
    { kind: 'door', u: 30.5, note: 'A 左 2' }, { kind: 'window', u: 35.0, y: 1.2 }, { kind: 'window', u: 38.0, y: 1.2 },
    { kind: 'band', y: 4.2 }, { kind: 'loggia', bays: 3, u: 33.0, y: 4.6 }, { kind: 'band', y: 8.4 },
  ], { depth: 4 });
  side('wedge.A3', 'A', -1, 40, ROAD.endA, 11.0, [
    { kind: 'door', u: 45.5, note: 'A 左 3' }, { kind: 'window', u: 50.5, y: 1.2 },
    { kind: 'band', y: 4.0 }, { kind: 'gallery', bays: 6, u: 47.5, y: 4.8 },
  ], { depth: 4 });
  // B 段右侧（楔形楼临 B 段的一面）：底层拱廊、楼上一排窗
  side('wedge.B1', 'B', 1, uChB, ROAD.gateU, 12.0, [
    { kind: 'arcade', bays: 4, u: 20.0, y: 0, h: 4.85 },
    { kind: 'door', u: 28.3, note: 'B 右' },
    { kind: 'band', y: 4.7 }, { kind: 'loggia', bays: 4, u: 20.5, y: 5.2, h: 3.4 },
    { kind: 'band', y: 8.6 },
  ], { depth: 4, skip1: 4.5 });

  // ---------------- A 段右侧（外侧）：靠近镜头的高平台和它背后的高楼；再往下是带盲拱和腰线的大墙
  {
    const u0 = -4, u1 = 16.5, deck = 3.4;                      // 平台进深 3.4 米
    const topY = -climb(4, ROAD.gradeA) + 3.0;                 // 平台顶面（水平），比 u = 4 处的路面高 3 米
    const pf = side('A.podium', 'A', 1, u0, u1, 0, [{ kind: 'band', y: -0.45 }], { base: topY, depth: deck - 0.01 });
    // 平台面（groundY 用）：墙面往里 0..deck
    raise(pf.F, 0, pf.F.len, -deck, 0.0, topY);
    // 平台背后的高楼（立面退后 deck）
    const a = streetPt('A', u1 + 2, H2 + deck), b = streetPt('A', u0, H2 + deck);
    const len = Math.hypot(a[0] - b[0], a[1] - b[1]);
    facade('A.podiumHouse', a, b, 13.5, [
      { kind: 'door', x: len - (11.2 - u0), w: 2.6, h: 3.8, note: '高平台上的门' },
      { kind: 'window', x: len - (5.0 - u0), y: 1.0 },
      { kind: 'band', y: 4.6 }, { kind: 'window', x: len - (2.0 - u0), y: 5.6 }, { kind: 'window', x: len - (8.0 - u0), y: 5.6 }, { kind: 'window', x: len - (14.5 - u0), y: 5.6 },
      { kind: 'band', y: 9.2 },
    ], { base: topY, floor: topY, depth: 6 });
    // 平台上一排扶矛的士兵：沿平台临街的边，面朝街道
    for (let i = 0; i < 6; i++) {
      const u = 1.6 + i * 2.2, p = streetPt('A', u, H2 + 0.55);
      SPOTS.push({ kind: 'guard', action: 'stand', pos: [p[0], topY, p[1]], yaw: yawOf([-ST.A.r[0], -ST.A.r[1]]), note: '高平台上扶矛的士兵' });
    }
  }
  side('A.bigwall', 'A', 1, 16.5, 33, 16.0, [
    { kind: 'blind', u: 20.8, y: 0.6, w: 5.0, h: 6.0 }, { kind: 'blind', u: 28.6, y: 0.6, w: 5.0, h: 6.0 },
    { kind: 'band', y: 7.2 }, { kind: 'window', u: 19.0, y: 9.0 }, { kind: 'window', u: 24.7, y: 9.0 }, { kind: 'window', u: 30.4, y: 9.0 },
    { kind: 'band', y: 12.6 },
  ], { depth: 8 });
  side('A.R2', 'A', 1, 33, 44, 11.5, [
    { kind: 'door', u: 38.4, note: 'A 右 2' }, { kind: 'window', u: 35.0, y: 1.1 },
    { kind: 'band', y: 4.2 }, { kind: 'window', u: 35.5, y: 5.2 }, { kind: 'window', u: 41.0, y: 5.2 },
  ], { depth: 8 });
  side('A.R3', 'A', 1, 44, ROAD.endA, 12.5, [
    { kind: 'door', u: 49.0, note: 'A 右 3' },
    { kind: 'band', y: 4.3 }, { kind: 'gallery', bays: 5, u: 49.5, y: 5.2 },
  ], { depth: 8 });
  // A 段尽头横着的一栋：楼上一排小拱廊、楼下一个拱门（参考图 1 远处的花园拱门）
  {
    const a = streetPt('A', ROAD.endA, -H2 - 8), b = streetPt('A', ROAD.endA, H2 + 8), len = Math.hypot(a[0] - b[0], a[1] - b[1]);
    facade('A.end', a, b, 11.5, [
      { kind: 'arcade', bays: 3, x: len / 2 + 0.4, h: 4.8 },
      { kind: 'band', y: 4.6 }, { kind: 'gallery', bays: 8, x: len / 2 - 0.6, y: 5.2 },
    ], { depth: 8 });
  }

  // ---------------- B 段左侧（外侧）：较矮的楼
  side('B.L1', 'B', -1, -4, 12.5, 8.4, [
    { kind: 'door', u: 7.6, note: 'B 左 1（镜头左下）' }, { kind: 'window', u: 3.0, y: 1.2 },
    { kind: 'band', y: 4.0 }, { kind: 'loggia', bays: 3, u: 7.0, y: 4.6 },
  ], { depth: 8, upper: 4 });
  side('B.L2', 'B', -1, 12.5, ROAD.gateU, 8.8, [
    { kind: 'arcade', bays: 3, u: 17.8, h: 4.85 },
    { kind: 'door', u: 25.0, note: 'B 左 2' },
    { kind: 'band', y: 4.4 }, { kind: 'gallery', bays: 7, u: 22.5, y: 5.0 },
  ], { depth: 8, upper: 5 });

  // ---------------- 城门（临时版）：一堵厚墙上开一个圆拱洞，尺寸严格按 DIM.gate；以后整个换成正式构件
  const G = { ...DIM.gate, w: 4.55, spring: 4.05 };
  const gc = streetPt('B', ROAD.gateU, 0), gateY = roadY(gc[0], gc[1]);
  const gn = [-ST.B.d[0], -ST.B.d[1]];                      // 城门外墙面的法线：朝镜头（朝坡下）
  const GATE = { pos: [gc[0], gateY, gc[1]], yaw: yawOf(gn), dir: ST.B.d.slice(), u: ROAD.gateU, ...G, note: 'pos = 门洞外墙面底边中点（路面高度）；yaw 把墙板局部 +z（朝街）转到朝镜头一侧；dir 是穿过门洞的方向' };
  {
    const hw = G.panelW / 2, r = G.w / 2, bot = -2.5;
    const s = new THREE.Shape();
    s.moveTo(-hw, bot); s.lineTo(-r, bot); s.lineTo(-r, G.spring);
    s.absarc(0, G.spring, r, Math.PI, 0, true);
    s.lineTo(r, bot); s.lineTo(hw, bot); s.lineTo(hw, G.wallH); s.lineTo(-hw, G.wallH); s.lineTo(-hw, bot);
    const g = new THREE.ExtrudeGeometry(s, { depth: G.deep, bevelEnabled: false, curveSegments: 20 });
    g.translate(0, 0, -G.deep);                                 // 外墙面在 z = 0，墙体在 z < 0
    g.rotateY(GATE.yaw); g.translate(gc[0], gateY, gc[1]);
    if (!PIECES) acc.stone.push(g);
    // 门洞两侧的城墙
    const F = frame(streetPt('B', ROAD.gateU, -H2 - 12), streetPt('B', ROAD.gateU, H2 + 12));
    const mid = F.len / 2;
    box(acc.stone, F, 0, mid - hw, gateY - 6, gateY + G.wallH, -G.deep, 0);
    box(acc.stone, F, mid + hw, F.len, gateY - 6, gateY + G.wallH, -G.deep, 0);
    box(acc.stone, F, 0, F.len, gateY + G.wallH, gateY + G.wallH + 1.0, -G.deep, PIECES ? 0 : 0.25);   // 墙顶的压顶（pieces：挑出的部分由 gate.band0 的檐口线脚给）
    SLOTS.push({ id: 'gate.band0', kind: 'band', pos: [gc[0], gateY + G.wallH, gc[1]], yaw: GATE.yaw, w: F.len, h: 1.0 });
  }
  // The next terrace steps up above the gate and closes the view up the lane.
  const upperGate = ROAD.gateU + G.deep + 1.8;
  facade('B.watch', streetPt('B', upperGate, -9), streetPt('B', upperGate, 9), 10.8, [
    { kind: 'gallery', bays: 8, x: 9, y: 0.8 },
    { kind: 'band', y: 3.48 },
    { kind: 'window', x: 7.6, y: 4.2 }, { kind: 'window', x: 10.4, y: 4.2 },
    { kind: 'band', y: 7.7 },
  ], { base: gateY + G.wallH + 0.38, floor: gateY + G.wallH + 0.38, depth: 4 });
  for (const v of [-5.6, 5.6]) {
    const [x, z] = streetPt('B', upperGate - 0.5, v);
    const tur = new THREE.LatheGeometry([[1.7, 10], [1.7, 15], [1.82, 15.12], [1.82, 15.4],
      [1.64, 15.52], [1.5, 21.6], [1.77, 21.9], [1.77, 22.35], [0, 22.35]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
    tur.translate(x, gateY, z);
    acc.stone.push(tur);
  }
  // 城门后面：两侧的墙、尽头一面带拱廊与小拱廊的墙（穿过门洞看到的）
  side('B.yardL', 'B', -1, ROAD.gateU + G.deep, ROAD.backU, 9, [{ kind: 'band', y: 4.4 }], { inset: 2.5, depth: 6 });
  side('B.yardR', 'B', 1, ROAD.gateU + G.deep, ROAD.backU, 9, [{ kind: 'band', y: 4.4 }], { inset: 2.5, depth: 6 });
  {
    const a = streetPt('B', ROAD.backU, -H2 - 6), b = streetPt('B', ROAD.backU, H2 + 6), len = Math.hypot(a[0] - b[0], a[1] - b[1]);
    facade('B.back', a, b, 12, [
      { kind: 'arcade', bays: 4, x: len / 2, y: 0 },
      { kind: 'band', y: 4.8 }, { kind: 'gallery', bays: 9, x: len / 2, y: 5.4 },
    ], { depth: 6, base: roadY(...streetPt('B', ROAD.backU - 1, 0)) + 0.2 });
  }

  // Extend the gate piers above the adjoining roofs. Each pier has a broad
  // plinth and paired courses at the springing of the main arch.
  const pier = (st, u, v, w, h, projection) => {
    const f = frame(streetPt(st, u, v), streetPt(st, u + (v < 0 ? 1 : -1), v));
    const y = roadY(...f.a);
    for (const [lo, hi, extra] of [[-0.6, 0.54, 0.12], [0.54, 0.7, 0.07], [0.7, 3.7, 0], [3.7, 3.84, 0.06], [3.84, 4.04, 0.115], [4.04, h, 0], [h, h + 0.28, 0.095]]) {
      box(acc.stone, f, -w / 2 - extra, w / 2 + extra, y + lo, y + hi, -0.26, projection + extra);
    }
  };
  for (const sign of [-1, 1]) {
    pier('B', 30.25, sign * H2, 1.44, 12, 0.38);
    pier('B', 12.98, sign * H2, 0.74, 8.3, 0.31);
  }
  // The two engaged columns frame the near corner seen at the end of the turn.
  const corner = frame(chB, chA);
  for (const x of [0.28, corner.len - 0.28]) {
    const [px, pz] = at(corner, x, 0.045);
    const shaft = new THREE.LatheGeometry([[0.31, -0.6], [0.31, 0.6], [0.265, 0.67], [0.265, 0.8],
      [0.23, 0.84], [0.213, 3.5], [0.25, 3.53], [0.25, 3.6], [0.32, 3.75], [0.32, 3.91],
      [0.27, 3.96], [0.25, 4.6]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
    shaft.translate(px, 0, pz);
    acc.stone.push(shaft);
  }
  pier('A', 15.95, -H2, 0.62, 12.6, 0.36);
  pier('A', 25.95, -H2, 0.95, 11.9, 0.29);
  pier('A', 17.15, H2, 1.26, 14.5, 0.42);
  pier('A', 24.65, H2, 1.25, 14.5, 0.42);

  // ---------------- 四周更高处的体量（上一层台地的挡土墙、更高处的房子）：保证三个参考机位里几乎看不到天
  const mass = (st, u0, u1, v0, v1, top) => {
    const a = streetPt(st, u0, v0), b = streetPt(st, u1, v0), F = frame(a, b);
    // 盒子：沿街 u0..u1，横向 v0..v1（v 增加的方向不一定是 n，取绝对值处理）
    const sgn = (ST[st].r[0] * F.n[0] + ST[st].r[1] * F.n[1]) > 0 ? 1 : -1;
    box(acc.stone, F, 0, F.len, -8, top, Math.min(0, sgn * (v1 - v0)), Math.max(0, sgn * (v1 - v0)));
  };
  mass('A', -6, 62, H2 + 11, H2 + 22, 19);           // A 段右侧楼群背后
  mass('A', ROAD.endA + 7, ROAD.endA + 16, -30, 26, 16);   // A 段尽头背后（上一层台地）
  mass('B', -6, ROAD.gateU + 2, -H2 - 12, -H2 - 22, 15);   // B 段左侧背后
  mass('B', ROAD.backU + 5, ROAD.backU + 14, -26, 30, 24); // 城门后面更高的一层
  mass('B', ROAD.gateU + G.deep, ROAD.backU + 5, H2 + 8, H2 + 20, 20);
  mass('B', ROAD.gateU + G.deep, ROAD.backU + 5, -H2 - 8, -H2 - 20, 17);
  // 镜头背后、V 字外侧尖端的房子（画面里看不到，只为影子和反光完整）
  mass('A', -14, -3.5, -6, 8, 12);

  // ---------------- 路面：一张按 roadY 起伏的网格（楼里面的部分被楼挡住）
  {
    const x0 = -42, x1 = 46, z0 = -78, z1 = 16, step = 1.0;
    const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * step, z = z0 + j * step, k = (j * (nx + 1) + i) * 3;
      pos[k] = x; pos[k + 1] = roadY(x, z); pos[k + 2] = z;
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    acc.paving.push(g);
  }

  // ---------------- 以后放人的位置（本轮不放人）
  const sp = (kind, action, st, u, v, yawDir, note, extra = {}) => {
    const p = streetPt(st, u, v);
    SPOTS.push({ kind, action, pos: [p[0], groundY(p[0], p[1]), p[1]], yaw: yawOf(yawDir), note, ...extra });
  };
  const faceStreet = (st, s) => [-ST[st].r[0] * s, -ST[st].r[1] * s];   // 站在 v 符号为 s 的一侧，面朝街心
  // 高平台下面、街边驻足的士兵（参考图 1 右下、图 2 右侧）
  sp('guard', 'stand', 'A', 9.5, 2.6, faceStreet('A', 1), '高平台下的士兵');
  sp('guard', 'stand', 'A', 11.5, 2.5, faceStreet('A', 1), '高平台下的士兵');
  sp('guard', 'stand', 'A', 13.6, 2.7, faceStreet('A', 1), '高平台下的士兵');
  sp('guard', 'stand', 'B', 3.5, 2.4, faceStreet('B', 1), '镜头右下、B 段口上的士兵');
  // 街边的居民（参考图 1 左侧沿楔形楼一排人、图 3 左侧推车边）
  sp('citizen', 'stand', 'A', 21.5, -2.4, faceStreet('A', -1), 'A 段左侧街边');
  sp('citizen', 'stand', 'A', 24.0, -2.2, faceStreet('A', -1), 'A 段左侧街边');
  sp('citizen', 'stand', 'A', 27.5, -2.5, faceStreet('A', -1), 'A 段左侧街边');
  sp('citizen', 'stand', 'A', 34.0, 2.3, faceStreet('A', 1), 'A 段右侧街边');
  sp('citizen', 'stand', 'A', 42.0, -2.3, faceStreet('A', -1), 'A 段远处街边');
  sp('citizen', 'stand', 'A', 47.0, 2.4, faceStreet('A', 1), 'A 段远处街边');
  sp('citizen', 'stand', 'B', 14.5, -2.4, faceStreet('B', -1), 'B 段左侧（拱廊前）');
  sp('citizen', 'stand', 'B', 19.5, -2.5, faceStreet('B', -1), 'B 段左侧（推车边）');
  sp('citizen', 'stand', 'B', 23.0, 2.3, faceStreet('B', 1), 'B 段右侧（拱廊前）');
  sp('citizen', 'stand', 'B', 8.5, 2.2, faceStreet('B', 1), '镜头右前、楔形楼尖角旁');
  sp('citizen', 'stand', 'B', 1.6, 1.0, ST.B.d, '镜头正下方附近（参考图 3 右下、图 1 下方）');
  // 拱廊里（坐着 / 站着的居民）、楼上敞廊栏杆后面
  sp('citizen', 'sit', 'B', 19.0, H2 + 1.2, faceStreet('B', 1), '楔形楼拱廊里');
  sp('citizen', 'sit', 'B', 22.2, H2 + 1.2, faceStreet('B', 1), '楔形楼拱廊里');
  {
    const tip = SLOTS.find((s) => s.id.startsWith('wedge.tip.loggia'));
    for (const k of [-0.8, 0.9]) {
      const n = [Math.sin(tip.yaw), Math.cos(tip.yaw)], t = [n[1], -n[0]];
      SPOTS.push({ kind: 'citizen', action: 'lean', pos: [tip.pos[0] + t[0] * k - n[0] * 0.7, tip.pos[1], tip.pos[2] + t[1] * k - n[1] * 0.7], yaw: tip.yaw, note: '楔形楼敞廊栏杆后面（参考图 3 右上）' });
    }
  }
  // 追着马跑的士兵和少年：from → to，t0..t1 是建议的时间段（秒，与 shot.js 的时间线一致）
  const run = (kind, st, u0, v0, st1, u1, v1, t0, t1, note) => {
    const a = streetPt(st, u0, v0), b = streetPt(st1, u1, v1);
    SPOTS.push({ kind, action: 'run', pos: [a[0], groundY(a[0], a[1]), a[1]], to: [b[0], groundY(b[0], b[1]), b[1]], t0, t1, yaw: yawOf([b[0] - a[0], b[1] - a[1]]), note });
  };
  run('guard', 'A', 30, 0.8, 'A', 12, 1.2, 1.2, 5.8, '跟着马从 A 段跑下来的士兵（参考图 1、2）');
  run('guard', 'A', 33, -0.9, 'A', 14, -0.6, 1.4, 6.2, '跟着马从 A 段跑下来的士兵');
  run('boy', 'A', 26, -1.6, 'B', 7, 1.0, 1.0, 6.4, '追着马跑的少年（参考图 2）');
  run('boy', 'A', 28, 0.2, 'B', 5, -0.6, 1.3, 6.8, '追着马跑的少年');
  run('guard', 'B', 6, -1.0, 'B', 16, -1.4, 4.6, 7.6, '马过去之后跟进 B 段的士兵');

  // ---------------- 合并
  const group = new THREE.Group(); group.name = 'street-set';
  for (const [k, list] of Object.entries(acc)) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list), CLAY[k]); m.name = 'set-' + k;
    group.add(shadowed(m));
  }

  // ---------------- 街边的盆栽（plants.js；对照电影截图：靠墙的成盆灌木和月桂）。只放在路面上、离站人的位置和门洞都有距离的墙脚。
  if (fxOn('plants')) {
    const R = rng(4127), list = [], taken = [];
    const clear = (x, z, d) => SPOTS.every((s) => Math.hypot(s.pos[0] - x, s.pos[2] - z) > d && (!s.to || Math.hypot(s.to[0] - x, s.to[2] - z) > d))
      && SLOTS.every((s) => !/door|arcade|gate/.test(s.kind + s.id) || Math.hypot(s.pos[0] - x, s.pos[2] - z) > (s.w || 2) / 2 + 1.0)
      && taken.every((q) => Math.hypot(q[0] - x, q[1] - z) > 4.5);
    for (const [st, u0, u1] of [['A', 13, 50], ['B', 11, 29]]) for (const side of [-1, 1]) {
      for (let u = u0 + R() * 3; u < u1; u += 1.1 + R() * 1.6) {
        const v = side * (ROAD.half - 0.52 - R() * 0.12), [x, z] = streetPt(st, u, v);
        // 只放在平的路面上：这一点和它周围半米都不是平台 / 台阶
        const y = roadY(x, z), flat = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => Math.abs(groundY(x + a, z + b) - roadY(x + a, z + b)) < 0.01);
        if (!flat || !clear(x, z, 1.32) || R() < 0.25) continue;
        const kind = (R() < 0.4 || (st === 'B' && side > 0 && u < 16)) ? 1 : 0;
        list.push({ x, y, z, kind, h: kind ? 2.5 + R() * 1.0 : 1.25 + R() * 0.7, r: kind ? 0.42 + R() * 0.12 : 0.55 + R() * 0.22, seed: list.length + 1 });
        taken.push([x, z]);
      }
    }
    group.add(buildPlants(list));
  }

  /** ?spots=1：在每个站人的位置立一个 1.75 米高的细长方块（跑动的在起点、终点各立一个，终点的矮一些）。 */
  function spotMarkers() {
    const g = new THREE.Group(); g.name = 'spot-markers';
    const mat = { guard: CLAY.armor, citizen: CLAY.cloth, boy: CLAY.clothLight };
    const geo = new THREE.BoxGeometry(0.4, DIM.human, 0.28).translate(0, DIM.human / 2, 0);
    const geoTo = new THREE.BoxGeometry(0.4, DIM.human * 0.6, 0.28).translate(0, DIM.human * 0.3, 0);
    for (const s of SPOTS) {
      const m = new THREE.Mesh(geo, mat[s.kind] || CLAY.cloth); m.position.set(...s.pos); m.rotation.y = s.yaw; g.add(m);
      if (s.to) { const e = new THREE.Mesh(geoTo, mat[s.kind] || CLAY.cloth); e.position.set(...s.to); e.rotation.y = s.yaw; g.add(e); }
    }
    return shadowed(g);
  }

  for (const s of SPOTS) { s.pos = s.pos.map((v) => +v.toFixed(3)); if (s.to) s.to = s.to.map((v) => +v.toFixed(3)); s.yaw = +s.yaw.toFixed(4); delete s._step; }
  return { group, groundY, roadY, path, SLOTS, SPOTS, GATE, V0, ROAD, ST, LH, streetPt, spotMarkers, RAISED };
}
