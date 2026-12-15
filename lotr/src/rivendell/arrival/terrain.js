// 图二的地形：谷底 + 建筑下的岩台 + 后壁峭壁 + 前景的岩脊（矮人走的山路）和镜头脚下的暗坡。
// 导出：
//   height(x, z)      地面高度（米）。figures.js、plants.js、water.js 都用它让东西落在地上。
//   ridgeSide(x, z)   相对山路的侧向距离（米，> 0 在镜头一侧），plants.js 用来避开山路。
//   build(stage)      Group：'near'（镜头前 140 米以内的高度场）、'far'（更远的）、'ridge'（岩脊那一块 0.15 米一格的细网格）、
//                     'face'（岩脊朝镜头的崖面：沿山路展开的独立网格）、'ridge-tufts' / 'face-tufts'（草丛，../parts/tuft.js）、
//                     'face-shrubs'（崖面和崖脚的灌丛）、'ridge-rocks'（路边露出的石头）、'cliff'（后壁峭壁：沿墙脚线展开的细网格）。
//                     材质都是 ../rock.js 的三向投影岩石 / 土。userData.face 里是崖面和草的数量（三角形数、丛数）。
// 依赖 layout.js 的 LAYOUT.terrainCtl（控制点）、buildings（台基压平）、path（脊线）、figures（人脚前的草压矮）、cliff（峭壁墙脚线）、FLOOR、CLIFF_H。
//
// 怎么做的：
//   - 岩脊：脊顶中间 1.4 米宽是踩平的路（人站在上面，高度和原来一样）：浅色的土石小路，路边一圈露出的岩板和石头，再往外是枯草。
//     朝山谷的一面是高低不平的草坡边。朝镜头的一面是崖面（见下）。脊线是画面里的一条主线，所以这一块单独用细网格。
//   - 崖面（参考图里矮人脚下那面深色的岩壁）：高度场做不出竖直的岩块和凸出的岩柱，所以单独一张网格，按 (s 沿山路, D 路面以下多深) 展开：
//     离路中线的水平距离 = faceP（剖面：土沿 + 陡坡 + 几道断续的岩台）+ faceB（岩块往外凸：不规则的多边形块、节理缝、断续的层理、
//     几米大的鼓包、右边一根带竖向沟槽的岩柱）。height() 的镜头一侧按 faceP 反算并往里收，所以高度场总藏在它后面，落地照旧用 height()。
//     崖面材质另加一份很小的补光（withFill；第二轮全局光照提亮暗部之后从 0.11–0.145 减到 0.02–0.028，只是让缝里不死黑）。
//   - 草和灌木：崖沿一片片的长枯草垫、翻过崖沿垂下去的草、岩台上的草丛、崖脚成片的暗绿灌丛（../parts/tuft.js）。
//   - 建筑下面的谷地：控制点插值出来的缓坡切成一级级的岩台（台面缓、台沿陡），台基照旧压平。
//   - 后壁：仍然在 height() 里（别人落地用），但形状从一道匀坡改成有竖向冲沟、有几层岩台的墙；网格沿墙脚线单独展开，竖向 4 米一格。
//     大片盖着黄绿的植被，露出来的是浅色岩面。
import { riverZ } from './layout-water.js';
import * as THREE from 'three';
import { LAYOUT, FLOOR, CLIFF_H, CAM, CAMHILL, SHADE, SHOT } from './layout.js';
import { axis, smooth, nearestOnPath } from '../parts/ground.js';
import { vnoise2, fbm2, facet2, cell1, groundMaterial, fieldMesh, roundBoulderGeometry, mergeRocks } from '../rock.js';
import { project } from '../parts/frame.js';
import { grassTufts, shrubs } from '../parts/tuft.js';
import { rng } from '../stage.js';

const pads = LAYOUT.buildings.filter((b) => b.pad > 0).map((b) => ({ x: b.pos[0], y: b.pos[1], z: b.pos[2], r: b.pad }));
const ctl = LAYOUT.terrainCtl.concat(pads.map((p) => ({ ...p, r: p.r * 1.6 })));
const pathPlan = LAYOUT.path.map((p) => [p[0], p[2]]);
const pathY = LAYOUT.path.map((p) => p[1]);
const pathLen = LAYOUT.pathS[LAYOUT.pathS.length - 1];
// 山路的高度沿路方向用单调三次插值（Fritsch–Carlson）：过每个控制点的高度不变，但坡度在控制点处连续，
// 不再是一段段折线（折点处坡度从 0.25 跳到 0.6，人一脚踩在折点前、一脚踩在折点后，腿就屈得很高）。
const pathM = (() => {
  const S = LAYOUT.pathS, Y = pathY, n = Y.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) d.push((Y[i + 1] - Y[i]) / (S[i + 1] - S[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i + 1 < n; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i + 1 < n; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], r = a * a + b * b;
    if (r > 9) { const t = 3 / Math.sqrt(r); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return m;
})();
/** 山路在第 i 段、段内参数 t（0..1）处的高度。 */
function pathYAt(i, t) {
  const h = LAYOUT.pathS[i + 1] - LAYOUT.pathS[i], t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * pathY[i] + (t3 - 2 * t2 + t) * h * pathM[i] + (-2 * t3 + 3 * t2) * pathY[i + 1] + (t3 - t2) * h * pathM[i + 1];
}
const cF = {};
// 快速排除用的范围：山路两边 90 米的外框；墙脚线最靠镜头的 z
const PATH_BOX = [Math.min(...pathPlan.map((p) => p[0])) - 90, Math.max(...pathPlan.map((p) => p[0])) + 90, Math.min(...pathPlan.map((p) => p[1])) - 90, Math.max(...pathPlan.map((p) => p[1])) + 90];
const CLIFF_FRONT = Math.max(...LAYOUT.cliff.map((p) => p[1]));
let cliffLen = 0;
for (let i = 1; i < LAYOUT.cliff.length; i++) cliffLen += Math.hypot(LAYOUT.cliff[i][0] - LAYOUT.cliff[i - 1][0], LAYOUT.cliff[i][1] - LAYOUT.cliff[i - 1][1]);

// B6 台基前那面岩壁的位置：壁顶沿 W5 各股的出水口（取它们的平均深度往镜头方向挪 0.6 米），宽度盖住各股再各加 4.5 米；壁顶就是台基面；
// 壁脚往镜头方向是一道往下的缓坡（不是坑）
const LEDGE = (() => {
  const w5 = (LAYOUT.falls || []).find((f) => f.id === 'W5'), b6 = LAYOUT.buildings.find((b) => b.id === 'B6');
  if (!w5 || !b6) return { x: 0, z: 1e9, w: 0, y: 0, drop: 0 };
  const tops = w5.strands.map((st) => st.pts[0]), xs = tops.map((p) => p[0]), zs = tops.map((p) => p[2]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  return { x: (x0 + x1) / 2, w: (x1 - x0) / 2 + 4.5, z: zs.reduce((a, b) => a + b, 0) / zs.length + 0.6, y: b6.pos[1] - 0.15, drop: 7.5 };
})();

// 很低频的起伏（确定的三角函数和，不用随机数）
const undulate = (x, z) => 2.2 * Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 1.1 * Math.sin(x * 0.083 + z * 0.061);
/** 把高度切成一级级：每级 step 米，其中 ledge（0..1）是缓的台面，其余是陡的台沿。 */
function terrace(h, step, ledge) {
  const u = h / step, k = Math.floor(u), f = u - k;
  return step * (k + (f < ledge ? f / ledge * 0.15 : 0.15 + 0.85 * (f - ledge) / (1 - ledge)));
}

export function ridgeSide(x, z) { return nearestOnPath(pathPlan, x, z).side; }

/** 后壁的岩肋：周期 P 米、深 A 米，ramp 是朝左那一面占一个周期的比例。 */
const RIB = { P: 38, A: 15, ramp: 0.62, slant: 0.47 };   // slant：往墙后每 1 米，沿墙错开多少米（山脊的斜度）
/** 后壁：这一点在墙脚线后面多远（米，已经算上冲沟的进出）、沿墙脚线的位置 s。 */
function cliffAt(x, z) {
  const c = nearestOnPath(LAYOUT.cliff, x, z);
  // 第四轮：山脊和沟谷是斜的（参考图里后壁的山脊线斜着往下走，不是一排竖直的岩柱）：沿墙的位置按"在墙后多远"（≈ 多高）错开，
  // sb 相同的点连成一条斜线；大形（95 米的进出）仍按 s，不斜
  const b0 = -c.side, sb = c.s + RIB.slant * Math.max(0, b0);
  const gv = vnoise2(sb / 46 + 3.7, 0.5) * 2 - 1, g = 1 - Math.sqrt(gv * gv + 0.04);   // 沟底圆一点（|x| 的尖底会出一排尖刺）
  // 不对称的山脊：沿墙往右，墙面一段段缓缓往前凸（这一面朝左，迎着左后方来的太阳），再陡地退回去（朝右的窄面，背光）
  const f = sb / RIB.P + 0.6 * fbm2(sb / 70 + 2, 3.3, 2) + 0.25 * fbm2(sb / 23, 5.1, 2), fr = f - Math.floor(f), A = RIB.A * (0.5 + vnoise2(sb / 80 + 6, 1.7));
  // 圆滑的不对称波形（不要锯齿：斜的山脊在按 s 取样的网格上，锯齿的陡边会出一排尖刺）
  const tri = fr < RIB.ramp ? fr / RIB.ramp : (1 - fr) / (1 - RIB.ramp), rib = A * tri * tri * (3 - 2 * tri);
  const behind = b0 + 22 * fbm2(c.s / 95 + 1.3, 0.7, 3) + 9 * fbm2(sb / 27, 4.1, 2) - 16 * g * g * g + 2.5 * fbm2(sb / 15, 2.3, 2) + rib;
  return { behind, s: c.s };
}


// ---------------------------------------------------------------- 岩脊朝镜头的崖面
// 参考图里脊线下面是一面有体块的深色岩壁：一级级的层理（岩台上长草、挂草），竖向的节理把它切成一块块，
// 越往右块越大、越陡，右边有一根突出的岩柱。崖面用沿山路展开的网格（s 沿路、D 是路面以下多深）单独做：
//   离路中线的水平距离 = faceP(s, D)（剖面：路边的土沿 + 陡坡 + 几道岩台，随 D 单调增）+ faceB(s, D)（岩块往外凸，≥ 0）。
// height() 的镜头一侧按 faceP 反算、再往里收一点（FACE.inset），所以高度场总藏在崖面网格后面；落地、种树仍然用 height()。
const FACE = {
  lip: 0.35,          // 路边土沿的深度（米）：这以上是高度场，以下是崖面网格
  inset: 0.85,        // 高度场的退后量相对崖面剖面的比例
  pillarU: 0.879,     // 岩柱在参考图上的横向位置（画面 u）
  pillarW: 0.58,      // 岩柱半宽（米）
  pillarOut: 1.32,     // 岩柱比崖面多凸出多少（米）
  pillarTop: 0.8,    // 岩柱顶在路面以下多深（米）
  fill: [0.02, 0.026, 0.028],   // 崖面的补光（见 withFill）；第二轮从 [0.11, 0.135, 0.145] 减下来：全局光照的暗部已经抬起来了
};
// 岩柱在山路上的弧长位置：沿山路找投影到画面上 u = pillarU 的那一点
FACE.pillarS = (() => {
  let best = 0, bd = 9;
  for (let s = 0; s < pathLen; s += 0.05) { const p = pathPoint(s), u = project(CAM, [p.x, p.y, p.z])[0]; if (Math.abs(u - FACE.pillarU) < bd) { bd = Math.abs(u - FACE.pillarU); best = s; } }
  return best;
})();
/** 山路上弧长 s 处的点（世界坐标）和水平的切向。 */
function pathPoint(s) {
  const S = LAYOUT.pathS; let i = 0;
  while (i + 2 < S.length && s > S[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (s - S[i]) / (S[i + 1] - S[i]))), a = pathPlan[i], b = pathPlan[i + 1];
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: pathYAt(i, t) };
}
const faceSteep = (s) => 2.3 + 1.9 * smooth(0.4, 0.8, s / pathLen) + 0.7 * vnoise2(s / 7 + 3, 2.2);   // 陡坡段的坡度（竖 / 横）
/** 崖面剖面：路面以下 D 米处离路中线的水平距离（米），对 D 单调增。 */
function faceP(s, D) {
  const lipW = 0.45 + 0.5 * vnoise2(s / 5 + 1, 7.7);
  let p = 1.4 + 0.59 * smooth(20, 28, s) + lipW * Math.sqrt(Math.min(D / FACE.lip, 1));
  const e = Math.max(0, D - FACE.lip);
  p += e / faceSteep(s);
  // 岩台：每 sp 米一级，台面宽 lw 米（在 D 方向只占约 0.25 米，所以台面几乎是平的）；级距和相位沿路变，台沿不是平行线
  const sp = 2.3 + 1.0 * vnoise2(s / 11, 4.4), lw = 0.9 * Math.max(0, vnoise2(s / 3.5 + 8, 1.1) - 0.45) + 0.6 * Math.max(0, vnoise2(s / 1.6 + 2, 6.1) - 0.6), ph = 0.5 + 0.45 * fbm2(s / 9, 3.3, 2);
  const lg = (u) => Math.floor(u) + smooth(0.84, 0.94, u - Math.floor(u));
  p += lw * (lg(e / sp + ph) - lg(ph));
  return p;
}
/** faceP 的反函数：离路中线 d 米处在路面以下多深（二分）。 */
function faceDepth(s, d) {
  if (d <= 1.4) return 0;
  let lo = 0, hi = 4;
  while (faceP(s, hi) < d && hi < 400) { lo = hi; hi *= 2; }
  for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (faceP(s, m) < d) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const cR = {}, cC = {}, cF2 = {};
/**
 * 崖面的岩块：往外凸多少（米，≥ 0）。层理切出一行行（行高沿路变），每行再被竖向的节理切成块；每块一个随机的凸出量和倾斜，
 * 节理处凹成缝。out（可选）拿到这一块的随机数 r、到缝的距离 e（米）。
 */
function faceB(s, D, out = null) {
  const along = s / pathLen, big = smooth(0.4, 0.85, along), soft = 1 - smooth(0.15, 0.35, along);
  // 岩块：不规则的多边形块（各向异性的 Voronoi：越往右越竖长，像竖向节理切出来的岩柱），每块一个随机的凸出量和倾斜，块与块之间凹成缝；
  // 再叠一组断续的层理缝（只在一部分地方明显）
  const cw = 0.8 + 0.55 * big, rh = (1.0 + 1.8 * big) * (0.8 + 0.4 * vnoise2(s / 9 + 1, 3.1));
  const F = facet2(s / cw + 0.4 * fbm2(D / 3, s / 7, 2), D / rh + 0.6 * fbm2(s / 6, 2.2, 2), 17, 0.9, cC);
  const r = F.r, eB = F.e * Math.min(cw, rh);
  let b = (0.1 + 0.7 * r * r) * (0.55 + 0.9 * big) * (1 - 0.55 * soft) + 0.3 * F.h * (0.6 + 0.6 * big);
  const row = cell1(D / 1.6 + 1.3 * fbm2(s / 11, 1.7, 2), 11, 0.75, cR), bed = smooth(0.1, 0.5, vnoise2(s / 4 + row.id * 3.7, row.id));
  const e = Math.min(eB, row.e * 1.6 + 0.3 * (1 - bed));
  b = Math.max(0.03, b) * (0.2 + 0.8 * smooth(0.02, 0.16 + 0.1 * big, e));
  // 大的鼓包和凹进（几米大小）：崖面不是一堵平墙
  b += 0.9 * Math.max(0, fbm2(s / 5 + 2, D / 4, 3) + 0.3) * (0.5 + 0.7 * big);
  // 小的碎面和更细的起伏
  b += 0.13 * (facet2(s / 0.75, D / 0.6, 9, 0.8, cF2).h + 0.5) + 0.05 * fbm2(s / 0.22, D / 0.22, 2);
  // 岩柱：比崖面多凸出 pillarOut，左边有一道深缝
  const ps = s - FACE.pillarS;
  const pil = smooth(FACE.pillarW + 0.25, FACE.pillarW - 0.1, Math.abs(ps + 0.27 * fbm2(D / 2.2, 5.5, 2) + 0.035 * D)) * smooth(FACE.pillarTop - 0.1, FACE.pillarTop + 0.5, D) * smooth(11, 7, D);
  // 岩柱的正面有竖向的沟槽（参考图里那根柱子是一条条竖纹的），往上收窄一点
  if (pil > 0) b = b * (1 - 0.67 * pil) + pil * (FACE.pillarOut * (0.85 + 0.15 * smooth(FACE.pillarTop, FACE.pillarTop + 3, D)) + 0.25 * fbm2(D / 1.1, s / 0.9, 2) + 0.1 * (facet2(s / 0.5, D / 0.9, 3, 0.9, cF2).h) - 0.13 * Math.abs(Math.sin(s * 9 + 1.5 * fbm2(D / 2, 7.7, 2))));
  const gap = smooth(0.7, 0.2, Math.abs(ps + FACE.pillarW + 0.3)) * smooth(FACE.pillarTop, FACE.pillarTop + 1, D);
  b *= 1 - 0.85 * gap;
  b = Math.max(0, b) * smooth(FACE.lip, FACE.lip + 0.7, D);
  if (out) { out.r = r; out.e = e; out.pil = pil; out.gap = gap; }
  return b;
}

// 小路在岩脊左端绕向谷底，被近处的树遮住一半。
function bend(x, z) {
  const s = -z - 61;
  const dx = x + 7.15 + 0.128 * s + 0.002 * s * s + 0.46 * Math.sin(0.44 * s);
  return { s, dx };
}

export function height(x, z) {
  // 1. 控制点之间的平滑插值（高斯权重），远处回到谷底 FLOOR
  let ws = 0.02, hs = 0.02 * FLOOR;
  for (const c of ctl) {
    const d2 = ((x - c.x) ** 2 + (z - c.z) ** 2) / (c.r * c.r);
    if (d2 > 9) continue;
    const w = Math.exp(-d2);
    ws += w; hs += w * c.y;
  }
  let h = hs / ws + undulate(x, z) * smooth(40, 120, -z);
  // 1b. 建筑一带的谷地是一级级的岩台（台沿不是直线：级高和相位随位置变）
  const tw = smooth(160, 210, -z);
  if (tw > 0) {
    const st = 5.5 * (0.75 + 0.5 * vnoise2(x / 60 + 2, z / 60));
    h += (terrace(h + 2.5 * fbm2(x / 28, z / 28, 2), st, 0.86) - h) * tw;
  }
  // 2. 建筑台基：压平
  for (const p of pads) {
    const d = Math.hypot(x - p.x, z - p.z);
    h += (p.y - 0.15 - h) * smooth(p.r + 10, p.r, d);
  }
  // 门楼下方切入溪床，留出桥洞。在岩唇上叠不连续的节理。
  if (z < -130 && z > -227 && x > -62 && x < 7) {
    const edge = smooth(7, -13, x) * smooth(-62, -42, x) * smooth(-130, -155, z) * smooth(-227, -205, z);
    h += edge * (3.4 * fbm2(x / 7, z / 10, 3) + fbm2(x / 2, z / 3, 3) - 5.6);
  }
  // 2b. 弧顶长屋（B6）台基前、小瀑布 W5 落下的地方：露出一面约 10 米高的岩壁（瀑布从壁顶落下，而不是落在草坡上）
  if (Math.abs(x - LEDGE.x) < LEDGE.w && z > LEDGE.z - 3 && z < LEDGE.z + 40) {
    const e = z - LEDGE.z + 0.8 * fbm2(x / 3.2, z / 3.2 + 5, 2), taper = smooth(LEDGE.w, LEDGE.w - 5, Math.abs(x - LEDGE.x));
    const cut = LEDGE.y - taper * (LEDGE.drop * smooth(0, 2.6, e) + 0.3 * Math.max(0, e - 2.6)) + 0.6 * fbm2(x / 1.7 + 3, z / 1.7, 2) * smooth(0.5, 2.5, e);
    h = Math.min(h, cut);
  }
  // 3. 后壁峭壁：墙脚线以后（远离镜头一侧）陡升；几层岩台（上面长东西），台沿之间近乎垂直
  // （墙前 90 米以外 behind 不可能 > -5：先用墙脚线的最前点挡掉，省去求最近点和一串噪声）
  const c = z > CLIFF_FRONT + 90 ? null : cliffAt(x, z);
  if (c && c.behind > -5) {
    // 六层：每层的崖面各在自己的位置（往上逐层后退几米，进出随位置变），所以层与层之间是岩台，上下层的岩肋不连成一根柱子
    let rise = 0;
    for (let k = 0; k < 6; k++) {
      const bk = 4 + 13 * k + 9 * fbm2(c.s / 45 + k * 3.1, k * 7.7, 2);   // 第四轮：层距 6.5 → 13 米，整面后壁从一堵直墙变成很陡的山坡
      // 每层的台沿有的是陡壁（±2.4 米里升完）、有的是陡坡（±9 米）：陡坡上长林子，陡壁露岩
      const wk = 6 + 10 * smooth(0.3, 0.6, vnoise2(c.s / 60 + k * 4.1, k * 3.3 + 1));
      rise += CLIFF_H / 6 * (0.8 + 0.4 * vnoise2(c.s / 70 + k * 5.3, k * 2.1)) * smooth(bk - wk, bk + wk, c.behind);
    }
    rise = rise * (0.9 + 0.1 * Math.sin(x * 0.02)) + 18 * smooth(30, 120, c.behind);
    // 左上方的 V 形谷口。缺口的两侧沿谷壁渐高。
    rise *= 0.23 + 0.77 * smooth(19, 72, Math.abs(x - 0.266 * z - 10) + 10 * fbm2(x / 19, z / 33, 4));
    h = Math.max(h, FLOOR + rise + 5 * fbm2(c.s / 40, 8.3, 2) * smooth(0, 20, c.behind));
  }
  // 夕阳下方，谷口以外还有一重较低的远山。
  if (z < -840 && x < -160) {
    const skyline = 101 + 0.24 * (x + 260) + 7 * fbm2(x / 24, z / 51, 4);
    h = Math.max(h, skyline - Math.abs(z + 946) * 0.45);
  }
  // 谷底的河滩比主河槽高，横过河道时渐降到水面以下。
  if (z < -405 && x < -25 && x > -200) {
    const bed = riverZ(x);
    const k = smooth(24, 7, Math.abs(z - bed) + 2.5 * fbm2(x / 11, z / 7, 2)) * smooth(-198, -173, x) * smooth(-25, -48, x);
    const bank = 24.5 + 1.8 * fbm2(x / 7, z / 6, 3);
    // 河床只切低地；山脊在河道前面的部分会自然挡住水。
    const low = 1 - smooth(26, 43, h);
    h += low * ((19 - h) * k + (1 - k) * Math.max(0, bank - h));
  }
  // 远处一条斜向入谷的林脊，遮住谷底平地与后壁的接缝。
  if (x < -17 && x > -138 && z < -510 && z > -677) {
    const crest = -580 + 0.37 * (x + 65) + 8 * fbm2(x / 15, z / 58, 3);
    const r = smooth(59, 4, Math.abs(crest - z));
    const reach = smooth(-138, -48, x) * smooth(-17, -34, x);
    h = Math.max(h, FLOOR + r * reach * (95 + 28 * fbm2(x / 21, z / 26, 4)));
  }
  // 4. 前景岩脊：沿山路的一道脊。镜头一侧往下落进暗沟（越往右越陡，右边是岩壁），山谷一侧缓一些
  const q = x > PATH_BOX[0] && x < PATH_BOX[1] && z > PATH_BOX[2] && z < PATH_BOX[3] ? nearestOnPath(pathPlan, x, z) : null;
  if (q && q.d < 90) {
    const yp = pathYAt(q.i, q.t);
    const d = Math.max(0, Math.abs(q.side) - 1.4 - (q.side < 0 ? 1.12 * smooth(20, 28, q.s) : 0));
    let ridge;
    if (q.side > 0) {
      // 镜头一侧：按崖面的剖面 faceP 反算（比崖面网格略往里收：崖面网格的岩块只往外凸，这一面藏在它后面）
      const m = 0.15 * smooth(0.3, 1.0, d);
      ridge = yp - 0.12 - faceDepth(q.s, 1.4 + (d + m) / FACE.inset);
      if (d < 1.0) ridge += 0.05 * fbm2(x / 0.7 + 3, z / 0.7, 2) * smooth(0, 0.5, d);
    } else {
      ridge = yp - 0.12 - 0.42 * d ** 1.25;
      // 朝山谷一面：高低不平的草坡边和零星的石头（路中间 1.4 米不动）
      const w = smooth(0, 1.2, d);
      if (w > 0) {
        const F = facet2(x / 1.9 + 5, z / 1.9, 6, 0.6, cF), stone = Math.max(0, F.r - 0.62) * 2.6 * Math.max(0, F.h + 0.35);
        ridge += w * (0.38 * fbm2(x / 1.3 + 3, z / 1.3, 3) + 0.14 * fbm2(x / 0.4, z / 0.4, 2) + stone * 1.5) * (1 - smooth(6, 14, d));
      }
    }
    h = Math.max(h, ridge);
  }
  if (z < -59 && z > -111 && x < 1 && x > -36) {
    const { s, dx } = bend(x, z);
    const d = Math.abs(dx), verge = smooth(0.8, 2.1, d);
    const edge = Math.max(0, d - 3.5 + 1.15 * fbm2(x / 5, z / 6, 3));
    const shelf = 80.3 - 0.177 * s - 0.92 * edge ** 1.35 - 0.14 * Math.max(0, s - 29) ** 1.85;
    const crags = 1.9 * fbm2(x / 3.8, z / 4, 4) + 0.47 * fbm2(x, z, 2);
    h = Math.max(h, shelf + verge * (0.35 + crags) - 3 * Math.max(0, 1.5 - s) ** 2);
  }
  // 5. 镜头脚下的小山
  const rc = Math.hypot(x - CAM.eye[0], z - CAM.eye[2]);
  h = Math.max(h, Math.min(87, CAMHILL.y - CAMHILL.k * Math.max(0, rc - CAMHILL.flat)));
  // 6. 画外左边投影子的山
  for (const m of SHADE) {
    const dd = Math.hypot(x - m.x, z - m.z) / m.r;
    if (dd < 1.5) h = Math.max(h, m.y - (m.y - FLOOR) * 0.45 * dd * dd);
  }
  return h;
}

// 岩脊的细网格盖住的范围（世界 x、z）：脊线在画面里的那一段，加上朝镜头那一面往下十几米
const RIDGE = { x: [-21, 30], z: [-99, -34], cell: 0.17 };
const inRidge = (x, z, m = 0) => x > RIDGE.x[0] + m && x < RIDGE.x[1] - m && z > RIDGE.z[0] + m && z < RIDGE.z[1] - m;
const linspace = (a, b, step) => { const n = Math.round((b - a) / step), out = []; for (let i = 0; i <= n; i++) out.push(a + (b - a) * i / n); return out; };


/**
 * 给 groundMaterial 加一份"补光"：fill × 反照率 × 遮蔽，朝上、朝左（朝着太阳那边的天）的面多一些。
 * 这个镜头的前景天光被压暗（见 layout-air.js 的 nearShade）、又逆光；参考图里它虽暗，块面、裂隙、苔是读得出的
 * （被前面整片受光的山谷反照）。补光只加在崖面上，不改舞台的光。
 */
function withFill(mat, fill, shaded = false) {
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.uniforms.uFill = { value: new THREE.Vector3(...fill) };
    sh.fragmentShader = sh.fragmentShader
      .replace('uniform float uGndRelief, uGndFacets;', 'uniform float uGndRelief, uGndFacets;\nuniform vec3 uFill;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uFill * diffuseColor.rgb * gndAO * clamp(0.45 + 0.45 * gndN.y + 0.35 * max(0.0, -gndN.x) + 0.15 * gndN.z, 0.1, 1.2);`);
    // 崖下在山影里，只在突出的岩柱和最上方的土沿留下一点斜射光。
    if (shaded) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float pillar = smoothstep(1.15, 1.7, vColor.r);
      outgoingLight *= mix(vec3(0.044, 0.062, 0.068), vec3(0.32, 0.30, 0.31), pillar);
      outgoingLight += diffuseColor.rgb * vec3(0.008, 0.016, 0.017) * gndAO;
      outgoingLight += pillar * diffuseColor.rgb * vec3(0.051, 0.044, 0.047) * gndAO;
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => shaded ? 'arrival-shadow-face' : 'ground-rock-fill';
  return mat;
}

/**
 * 后壁的树林（第四轮，取代第二轮的 withCanopy）：给 groundMaterial 叠一层"林冠"。
 * 参考图里后壁大半盖着树林：一团团的树冠，沿斜的山脊和沟谷成片；树林之间露出浅色的竖向岩面。
 * 这里不用几何体：在着色器里按世界坐标（沿墙方向 × 高度）算一张多尺度的"树冠高度"噪声（4 米、2.3 米、1.25 米三种大小的圆顶，排在扰动过的抖动网格上，再乘一层 7 米的成群变化），
 *   - 哪里是林子：逐像素算（斜向的林带噪声 + 越缓越多），边缘再被树冠高度扰成一团团的（不是平滑的线，也不是竖条）；
 *     不用顶点属性：后壁的三角形又高又窄，逐顶点的遮罩插值出来是一排锯齿；
 *   - 林冠的颜色：树冠顶是受光的金绿，树冠之间的缝是暗的；三层噪声里最大的一层让一片片林子各自偏黄或偏绿；
 *   - 林冠的法线：在"朝上 + 朝外"的基础上按树冠高度的梯度起伏，所以每一团的左上（朝太阳）亮、右下暗——逆光里读得出团块；
 *   - 不是林子的地方用纯岩面（不用地面材质的土 / 苔覆盖层：那一层在竖直面上按 xz 投影，会被拉成竖向的"油漆流痕"）。
 * o：{ k 法线起伏的强度, scale 树冠的尺度倍数, slant 林带的斜度（沿墙每升高 1 米错开几米）, cover 林子的多少（加到 0.5 附近的阈值上：0 约一半，0.12 约六七成）,
 *      lit / dark 树冠顶 / 缝的反照率（线性）, warm 偏黄那一片的反照率 }
 */
function withForest(mat, o = {}) {
  const { k = 2.5, scale = 0.7, slant = 0.75, cover = -0.05, lit = [0.36, 0.35, 0.10], dark = [0.06, 0.075, 0.03], warm = [0.38, 0.29, 0.075] } = o;
  const v3 = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `
      // nearest crown on a jittered grid: x = dome height 0..1, yz = its gradient (per cell)
      vec3 rvCrownCell(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        float best = 9.0, br = 1.0; vec2 bd = vec2(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)), c = i + g;
          vec2 d = g + vec2(rvHash(c), rvHash(c + 19.7)) - f;
          float r = 0.75 + 0.4 * rvHash(c + 7.3), dd = dot(d, d) / (r * r);
          if (dd < best) { best = dd; bd = d; br = r; }
        }
        return vec3(max(0.0, 1.0 - best), 2.0 * bd / (br * br) * step(best, 1.0));
      }
      // two sizes of crowns on a warped grid: x = height 0..1, yz = its slope (per unit of p)
      vec3 rvCrowns(vec2 q) {
        vec2 qw = q + 1.6 * vec2(rvNoise(q / 5.0 + 3.1), rvNoise(q / 5.0 + 8.4));
        vec3 c0 = rvCrownCell(qw / 4.0 + 3.3), c1 = rvCrownCell(qw / 2.3), c2 = rvCrownCell(qw / 1.25 + 7.7);
        float slow = 0.45 + 0.55 * smoothstep(0.2, 0.75, rvNoise(q / 7.0 + 5.0));   // crowns gather in groups; the gaps between groups are deep
        // three sizes (big old trees, the usual, young ones): the tallest dome at this point wins
        vec3 r = vec3(0.9 * c0.x, 0.9 * c0.yz / 4.0);
        if (c1.x > r.x) r = vec3(c1.x, c1.yz / 2.3);
        if (0.85 * c2.x > r.x) r = vec3(0.85 * c2.x, 0.85 * c2.yz / 1.25);
        return r * slow;
      }
      void main() {`).replace('gndN = normalize(n);', `gndN = normalize(n);
          {
            // forest canopy. Crowns, projected two ways and blended by the surface orientation (walls: x-y plane, ledges: x-z plane),
            // so they stay round on both; gr = world-space slope of the crown surface (per metre)
            vec2 qa = wp.xy / ${scale.toFixed(3)}, qb = wp.xz / ${scale.toFixed(3)};
            vec3 ca = rvCrowns(qa), cb = rvCrowns(qb + 31.0);
            float wa = wn.z * wn.z + 0.5 * wn.x * wn.x, wb = wn.y * wn.y, ws = wa + wb + 1e-4;
            float hc = (ca.x * wa + cb.x * wb) / ws;
            vec3 grW = (vec3(ca.y, ca.z, 0.0) * wa + vec3(cb.y, 0.0, cb.z) * wb) / ws;
            vec2 q = qa;
            float big = rvNoise(q / 38.0 + 2.3);
            // where the forest is: computed per pixel (a per-vertex mask on these tall wall triangles comes out as saw teeth).
            // Bands follow a slanted coordinate (along the wall, shifted with height), so the forest runs in diagonal belts
            // like the spurs and gullies; flatter ground is mostly forest; the crown height field ragged the edge into clumps.
            float sl = -q.x * ${scale.toFixed(3)} + ${slant.toFixed(3)} * wp.y;
            float belt = 0.65 * rvNoise(vec2(sl / 70.0, wp.y / 110.0) + 4.1) + 0.35 * rvNoise(vec2(sl / 24.0, wp.y / 40.0) + 9.3);
            float grove = smoothstep(0.08, 0.6, rvNoise(vec2(wp.x * 0.018, wp.y * 0.022)));
            float forest = smoothstep(0.46, 0.56, belt + 0.12 * (1.0 - smoothstep(-80.0, -25.0, wp.x)) + 0.145 * (grove - 0.26) + ${cover.toFixed(3)} + 0.25 * smoothstep(0.3, 0.75, wn.y) + 0.45 * (hc - 0.5));
            vec3 n0 = normalize(wn * 0.55 + vec3(0.0, 0.85, 0.0));
            vec3 cn = normalize(n0 - ${k.toFixed(3)} * grW);
            float tone = rvNoise(qa / 2.1 + 13.0);   // crown-to-crown colour: some greener, some more golden
            vec3 crown = mix(mix(${v3(dark)}, ${v3(lit)}, smoothstep(0.25, 0.75, hc)), ${v3(warm)}, smoothstep(0.45, 0.85, 0.6 * big + 0.4 * tone) * smoothstep(0.4, 0.7, hc));
            crown *= 0.8 + 0.4 * tone;
            crown *= 0.5 + 0.5 * smoothstep(0.3, 0.62, hc);   // darker gaps between the crowns (kept soft: the far wall is low-contrast)
            // 峡谷深处的背光沟壑，山脊上的断续暖光。
            float shade = smoothstep(0.27, 0.8, belt + 0.34 * big - 0.12);
            albedo = mix(rockAll * vec3(0.74, 0.84, 1.03), crown * vec3(0.86, 0.76, 0.27), forest);
            float gullies = rvNoise(vec2(wp.x + wp.y * 0.35, wp.y * 0.45) / 30.0);
            // 向右进入大山的投影，石缝冷灰，脊线仍吃到余晖。
            float shadow = smoothstep(0.15, 0.96, sin(wp.x * 0.041 + wp.y * 0.008) * 0.5 + 0.42 + 0.27 * (gullies - 0.5));
            albedo *= mix(vec3(1.0), vec3(0.068,0.18,0.33), shadow);
            albedo *= (0.28 + 0.72 * shade) * (0.24 + 1.22 * gullies);
            // 竖向的浅色劈理与林间背阴处。
            float flutes = rvNoise(vec2(wp.x * 0.17 + 0.012 * wp.y, wp.y / 28.0 + 0.5 * tone));
            albedo *= 0.58 + 0.88 * flutes;
            gndN = normalize(mix(gndN, cn, forest));
          }`);
  };
  mat.customProgramCacheKey = () => 'ground-rock-forest';
  return mat;
}

/** 崖面的取样：s 沿山路（米）、D 路面以下的深度（米）。 */
const FACE_GRID = { ds: 0.2, D: [[FACE.lip, 9, 0.15], [9, 22, 0.4]] };   // 第二轮放粗（0.1 → 0.2 / 0.15）：三角形约 8.5 万 → 3 万，块面和缝仍读得出
/**
 * 崖面网格（三向投影的岩石材质）。每个顶点：位置 = 山路上 s 处的点 + 朝镜头的水平法线 × (faceP + faceB)，高度 = 路面 − D。
 * aRock：x 缝里和岩台下面暗、越深越暗；z 朝上的面（岩台、块顶）和下半截长苔和草；color：每块岩石自己的深浅、竖向的水渍。
 * userData 里留着取样的结果（ledges：岩台上的点，edges：台沿 / 块顶外沿的点），种草用。
 */
function faceMesh(renderer) {
  const S1 = Math.min(pathLen, FACE.pillarS + 9);
  const ss = linspace(0, S1, FACE_GRID.ds), Ds = [];
  for (const [a, b, st] of FACE_GRID.D) for (let D = a; D < b - 1e-6; D += st) Ds.push(D);
  Ds.push(FACE_GRID.D[FACE_GRID.D.length - 1][1]);
  const nS = ss.length, nD = Ds.length, N = nS * nD;
  const pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3), rock = new Float32Array(N * 4), col = new Float32Array(N * 3);
  const Bv = new Float32Array(N), Rv = new Float32Array(N), Ev = new Float32Array(N), Pv = new Float32Array(N), info = {};
  // 每一列：路上的点、平滑过的切向（左右各 2.5 米）→ 朝镜头的水平法线
  const cols = ss.map((s) => {
    const p = pathPoint(s), a = pathPoint(Math.max(0, s - 2.5)), b = pathPoint(Math.min(pathLen, s + 2.5)), L = Math.hypot(b.x - a.x, b.z - a.z);
    return { ...p, nx: -(b.z - a.z) / L, nz: (b.x - a.x) / L };
  });
  for (let j = 0; j < nD; j++) for (let i = 0; i < nS; i++) {
    const k = j * nS + i, c = cols[i], s = ss[i], D = Ds[j];
    const B = faceB(s, D, info), off = faceP(s, D) + B;
    pos[k * 3] = c.x + c.nx * off; pos[k * 3 + 1] = c.y - 0.12 - D; pos[k * 3 + 2] = c.z + c.nz * off;
    Bv[k] = B; Rv[k] = info.r; Ev[k] = info.e; Pv[k] = info.pil;
  }
  // 法线（网格上的差分）
  const P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
  for (let j = 0; j < nD; j++) for (let i = 0; i < nS; i++) {
    const k = j * nS + i, a = P(j * nS + Math.max(0, i - 1)), b = P(j * nS + Math.min(nS - 1, i + 1)), c = P(Math.max(0, j - 1) * nS + i), d = P(Math.min(nD - 1, j + 1) * nS + i);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cc = cols[i]; if (nx * cc.nx + nz * cc.nz < 0) { nx = -nx; ny = -ny; nz = -nz; }   // 朝外（朝镜头）
    const l = Math.hypot(nx, ny, nz) || 1; nrm[k * 3] = nx / l; nrm[k * 3 + 1] = ny / l; nrm[k * 3 + 2] = nz / l;
  }
  // 凹处：比周围（约 ±0.4 米）的平均凸出量低多少
  const blur = (src, r) => {
    const tmp = new Float32Array(N), out = new Float32Array(N);
    for (let j = 0; j < nD; j++) for (let i = 0; i < nS; i++) { let a = 0, n = 0; for (let q = -r; q <= r; q++) { const ii = i + q; if (ii >= 0 && ii < nS) { a += src[j * nS + ii]; n++; } } tmp[j * nS + i] = a / n; }
    for (let j = 0; j < nD; j++) for (let i = 0; i < nS; i++) { let a = 0, n = 0; for (let q = -r; q <= r; q++) { const jj = j + q; if (jj >= 0 && jj < nD) { a += tmp[jj * nS + i]; n++; } } out[j * nS + i] = a / n; }
    return out;
  };
  const Bm = blur(Bv, 4), Bw = blur(Bv, 12);
  const ledges = [], edges = [];
  for (let j = 0; j < nD; j++) for (let i = 0; i < nS; i++) {
    const k = j * nS + i, s = ss[i], D = Ds[j], ny = nrm[k * 3 + 1], x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
    const cav = Bv[k] - Bm[k], cav2 = Bv[k] - Bw[k];
    // 缝里、凹处暗；岩块的上半截比下半截敞开（天光从上来），土沿底下那一条暗；越往下（沟里）越暗
    let occ = (0.85 + 0.9 * Math.max(-0.35, Math.min(0.3, cav)) + 0.4 * Math.max(-0.4, Math.min(0.35, cav2))) * (0.7 + 0.3 * smooth(FACE.lip, FACE.lip + 1.2, D)) * (1 - 0.1 * smooth(4, 14, D));
    occ = Math.min(1, Math.max(0.08, occ + 0.25 * Math.max(0, ny)));
    // 长东西：朝上的面（岩台、块顶）、缝里和下半截；岩柱和大块的正面是裸岩
    const n1 = fbm2(s / 2.3 + 4, D / 1.7, 3), n2 = fbm2(s / 0.7, D / 0.5 + 9, 2);
    // 苔和草：朝上的面（岩台、块顶）盖土和草（材质的覆盖层）；陡面上的苔只用顶点色染（软的过渡——覆盖层在陡面上会被贴图的高度切成迷彩一样的碎斑）
    const moss = Math.min(1, Math.max(0, 0.6 * smooth(0.0, -0.25, cav) * smooth(0.5, 2.0, D) + 0.7 * smooth(3, 8, D) * smooth(-0.3, 0.4, n1) + 0.35 * smooth(0.2, 0.7, n1 + 0.3 * n2))) * (1 - 0.7 * Pv[k]);
    const cover = smooth(0.5, 0.8, ny) * (1 - 0.7 * Pv[k]);
    // 每块的深浅、竖向的水渍（暗的竖条）、岩柱略亮
    const streak = smooth(0.1, 0.5, fbm2(s / 0.55 + 7, D / 6, 2));
    const v = (0.78 + 0.5 * Rv[k]) * (1 - 0.3 * streak * smooth(0.5, 2, D)) * (1 + 0.25 * Pv[k]) * (1 - 0.35 * moss);
    const warm = 0.04 * fbm2(s / 4, D / 3 + 2, 2);
    rock[k * 4] = occ; rock[k * 4 + 1] = 0.25 * streak * smooth(2, 6, D); rock[k * 4 + 2] = cover; rock[k * 4 + 3] = 0;
    // 岩柱是暖的浅褐色（受光的那面在参考图里是整块崖面最亮的岩石）
    const pw = Pv[k];
    col[k * 3] = v * (1 + warm) * (1 - 0.35 * moss) * (1 + 0.75 * pw); col[k * 3 + 1] = v * (1 + 0.1 * moss) * (1 + 0.45 * pw); col[k * 3 + 2] = v * (0.97 - warm) * (1 - 0.3 * moss) * (1 + 0.15 * pw);
    // 种草的点：岩台 / 块顶（朝上），和朝上的面往下翻过去的外沿（挂草）
    if (j % 2 === 0 && D < 14) {
      const below = j + 2 < nD ? nrm[((j + 2) * nS + i) * 3 + 1] : ny;
      if (ny > 0.55) ledges.push({ p: [x, y, z], s, D, n: [nrm[k * 3], ny, nrm[k * 3 + 2]], cover: Math.max(cover, moss) });
      if (ny > 0.35 && below < 0.15) edges.push({ p: [x, y, z], s, D, out: [cols[i].nx, cols[i].nz], cover: Math.max(cover, moss) });
    }
  }
  const idx = [];
  for (let j = 0; j < nD - 1; j++) for (let i = 0; i < nS - 1; i++) { const a = j * nS + i, b = a + 1, c = a + nS, d = c + 1; idx.push(a, d, b, a, c, d); }   // 从镜头看逆时针
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('aRock', new THREE.BufferAttribute(rock, 4)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  // 崖面在逆光里：近看要读得出块面，所以贴图比高度场密、法线强度也大一些；苔和草的颜色偏暗绿
  const mat = withFill(groundMaterial(renderer, { scale: 6, cover: [0.55, 0.66, 0.50], tint: [0.52, 0.54, 0.54], relief: 0.8 }), FACE.fill, true);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'face'; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData = { ledges, edges, tris: idx.length / 3 };
  return mesh;
}

/** 山路上 s 处朝镜头的水平法线（切向左右各取 2.5 米平滑）。 */
function pathNormal(s) {
  const a = pathPoint(Math.max(0, s - 2.5)), b = pathPoint(Math.min(pathLen, s + 2.5)), L = Math.hypot(b.x - a.x, b.z - a.z);
  return [-(b.z - a.z) / L, (b.x - a.x) / L];
}
/**
 * 岩脊上和崖面上的草（parts/tuft.js）：
 *   - 崖沿（镜头一侧的土沿）：一溜成簇的长枯草，越靠沿越高、越往外垂；人脚前压矮（不挡脚）；
 *   - 崖沿下面挂下去的草；崖面的岩台和块顶上的草丛，台沿 / 块顶外沿挂下去的草；
 *   - 朝山谷那一侧的草坡边：高的枯草丛（逆光里发亮的剪影）；路两边零星的矮草；
 *   - 崖面下半截的矮灌木。
 *   - 脊顶路两边露出的石头。
 * 返回 [草（一组 InstancedMesh）, 崖面上的草, 灌木, 石头]。
 */
function ridgeGrowth(stage, fd) {
  const R = rng(4242), S1 = Math.min(pathLen, FACE.pillarS + 9), figS = (LAYOUT.figures || []).map((f) => f.s);
  const nearFig = (s, r) => figS.some((fs) => Math.abs(fs - s) < r);
  const top = [], cliffT = [], bush = [];
  // 崖沿和路两边
  for (let s = 0.1; s < S1; s += 0.12 + 0.16 * R()) {
    const c = pathPoint(s), [nx, nz] = pathNormal(s);
    // 崖沿：土沿往下 0–0.3 米的地方（faceP 给的离路距离）
    const D = 0.35 * R() * R(), off = faceP(s, D) - 0.05, x = c.x + nx * off, z = c.z + nz * off;
    // 一片片的：厚的草垫和稀的地方相间（patch 沿路变）
    const edge = smooth(0.05, 0.3, D), patch = smooth(0.2, 0.75, vnoise2(s / 2.2 + 1.5, 0.3));
    let h = (0.55 + 0.8 * Math.pow(R(), 0.8)) * (0.6 + 0.55 * patch) * (0.7 + 0.3 * edge);
    if (nearFig(s, 0.9)) h = Math.min(h, 0.68);
    if (R() < 0.3 + 0.7 * patch) top.push({ p: [x, height(x, z) - 0.03, z], h, droop: 0.2 + 0.7 * edge * R(), out: [nx, nz], dry: 0.75 + 0.25 * R() });
    // 翻过崖沿垂下去的一圈（草垫厚的地方才有）
    if (R() < 0.3 * patch * patch) {
      const D2 = FACE.lip + 0.05 + 0.5 * R(), o2 = faceP(s, D2) + faceB(s, D2) - 0.06;
      cliffT.push({ p: [c.x + nx * o2, c.y - 0.12 - D2, c.z + nz * o2], h: 0.7 + 0.7 * R(), up: [nx * 0.25, 1, nz * 0.25], droop: 0.7 + 0.3 * R(), out: [nx, nz], dry: 0.5 + 0.5 * R(), k: 0.45 + 0.3 * R() });
    }
    // 土沿上满铺的一层矮些的草（不分片，土沿不露成一条亮带）
    // 第二轮：崖沿是全场草最密的地方（参考图里一圈连续的草边，草尖逆光一线亮），这一层每步两丛
    for (let q = 0; q < 2; q++) {
      const D3 = 0.3 * R(), o3 = faceP(s, D3) - 0.08, x3 = c.x + nx * o3, z3 = c.z + nz * o3;
      top.push({ p: [x3, height(x3, z3) - 0.03, z3], h: nearFig(s, 0.9) ? 0.52 : 0.55 + 0.6 * R(), droop: 0.1 + 0.35 * R(), out: [nx, nz], dry: 0.7 + 0.3 * R(), k: 0.7 + 0.3 * R() });
    }
    // 朝山谷那一侧：离路 1.5–3.6 米
    if (R() < 0.35 + 0.3 * patch) {
      const o2 = 1.5 + 2.1 * Math.pow(R(), 0.7), x2 = c.x - nx * o2, z2 = c.z - nz * o2;
      top.push({ p: [x2, height(x2, z2) - 0.04, z2], h: 0.45 + 0.7 * R() * smooth(1.4, 2.6, o2), droop: 0.15 + 0.3 * R(), dry: 0.7 + 0.3 * R() });
    }
    // 路两边（离路中线 0.95–1.4 米）零星的矮草
    if (R() < 0.3) {
      const sg = R() < 0.5 ? 1 : -1, o3 = 0.95 + 0.45 * R(), x3 = c.x + sg * nx * o3, z3 = c.z + sg * nz * o3;
      top.push({ p: [x3, height(x3, z3) - 0.02, z3], h: 0.18 + 0.2 * R(), droop: 0.1, dry: 0.85 });
    }
  }
  // 崖沿下面挂下去的草：崖面最上面一米多
  for (let s = 0.2; s < S1; s += 0.2 + 0.3 * R()) {
    if (R() > 0.08 + 0.4 * smooth(0.45, 0.75, vnoise2(s / 3 + 7, 2.5))) continue;   // 一片一片地挂，大部分地方不挂
    const c = pathPoint(s), [nx, nz] = pathNormal(s), D = FACE.lip + 0.1 + 1.2 * R() * R(), off = faceP(s, D) + faceB(s, D) - 0.05;
    cliffT.push({ p: [c.x + nx * off, c.y - 0.12 - D, c.z + nz * off], h: 0.6 + 0.6 * R(), up: [nx * 0.25, 1, nz * 0.25], droop: 0.75 + 0.25 * R(), out: [nx, nz], dry: 0.4 + 0.6 * R(), k: 0.4 + 0.3 * R() });
  }
  // 崖面：岩台 / 块顶上的草丛，外沿挂下去的草（越往下越绿、越暗）
  for (const L of fd.ledges) {
    if (L.D > 7 || R() > 0.02 + 0.06 * L.cover + 0.2 * smooth(2.0, 0.8, L.D)) continue;   // 崖面上的草很少：只有最上面一两米的块顶多一些
    const dry = Math.max(0, 0.85 - 0.08 * L.D - 0.3 * R());
    cliffT.push({ p: [L.p[0], L.p[1] - 0.03, L.p[2]], h: 0.3 + 0.4 * R(), up: [L.n[0] * 0.4, 1, L.n[2] * 0.4], droop: 0.25 + 0.3 * R(), dry, k: 0.75 - 0.05 * L.D });
  }
  for (const E of fd.edges) {
    if (E.D > 7 || R() > 0.06) continue;
    cliffT.push({ p: [E.p[0], E.p[1] - 0.02, E.p[2]], h: 0.6 + 0.7 * R(), up: [E.out[0] * 0.25, 1, E.out[1] * 0.25], droop: 0.8 + 0.2 * R(), out: E.out, dry: Math.max(0, 0.8 - 0.07 * E.D - 0.3 * R()), k: 0.6 - 0.04 * E.D });
  }
  // 矮灌木：崖面下半截的岩台上；再往下（沟里、崖脚）是成片的灌丛，越靠左越多（参考图左下那片是长满东西的缓坡）
  const bushTint = (k) => ({ tint: [0.023 * k, 0.038 * k, 0.026 * k], tint2: [0.035 * k, 0.051 * k, 0.04 * k] });   // 暗、偏冷、叶与叶之间反差小（参考图里崖脚那片是软的暗绿）
  for (const L of fd.ledges) {
    if (L.D < 2.5 || L.D > 13 || R() > 0.03 + 0.05 * L.cover) continue;
    bush.push({ p: L.p, h: 0.6 + 0.9 * R(), ...bushTint(0.7 + 0.5 * R()) });
  }
  for (let k = 0; k < 170; k++) {   // 第二轮：100 → 170（参考图里崖面下半截几乎被暗绿的灌丛盖满）
    const s = R() * S1, along = s / pathLen, D = 3.0 + 8 * Math.sqrt(R());
    if (R() > 0.45 + 0.55 * smooth(0.5, 0.15, along) + 0.3 * smooth(5, 8, D)) continue;
    if (Math.abs(s - FACE.pillarS) < FACE.pillarW + 0.4 && D < 9) continue;
    const c = pathPoint(s), [nx, nz] = pathNormal(s), off = faceP(s, D) + faceB(s, D) - 0.15;
    bush.push({ p: [c.x + nx * off, c.y - 0.12 - D, c.z + nz * off], h: (2.2 + 2.0 * R()) * (0.8 + 0.4 * smooth(5, 9, D)), ...bushTint(0.45 + 0.5 * R()) });
  }
  // 脊顶的石头：路两边露出来的浅色岩块（参考图里人脚边一块块受光的石头），朝山谷一侧多、大
  const rocks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0);
  const rockGeo = [1, 2, 3, 4].map((k) => roundBoulderGeometry(k + 40, { flat: 0.55, seg: 12, under: 0.9 }));
  for (let k = 0; k < 46; k++) {
    const s = 0.5 + R() * (S1 - 0.5), c = pathPoint(s), [nx, nz] = pathNormal(s), sg = R() < 0.7 ? -1 : 1, off = sg < 0 ? 0.85 + 1.4 * R() : 0.9 + 0.4 * R();
    if (sg > 0 && nearFig(s, 1.0)) continue;
    const x = c.x + sg * nx * off, z = c.z + sg * nz * off, r = (sg < 0 ? 0.3 + 0.6 * R() * R() : 0.2 + 0.2 * R()) * (0.7 + 0.6 * smooth(0.3, 0.8, s / pathLen));
    Q.setFromAxisAngle(Yv, R() * 6.28);
    M.compose(V.set(x, height(x, z) - r * 0.25, z), Q, Sc.set(r * (1 + 0.5 * R()), r * (0.6 + 0.4 * R()), r));
    rocks.push({ geometry: rockGeo[k % 4], matrix: M.clone() });
  }
  // 切入时，右上方的岩角遮住队尾。沿山路外侧叠一组风化的竖向岩块。
  for (let i = 0; i < 18; i++) {
    const x = 21.75 + R() * 3.8, z = -42.9 + R() * 2.5;
    Q.setFromEuler(new THREE.Euler(0.03, R() * 6.28, -0.2));
    M.compose(V.set(x, 91.5 + R() * 4, z), Q, Sc.set(1.7 + R(), 8 + R() * 5, 1.1 + R()));
    rocks.push({ geometry: rockGeo[i % 4], matrix: M.clone() });
  }
  for (let i = 0; i < 165; i++) {
    const z = -64 - R() * 29, x = -bend(0, z).dx + (R() > 0.5 ? 1 : -1) * (1.1 + 4 * R());
    const y = height(x, z), r = 0.15 + R() ** 2 * 1.4;
    Q.setFromAxisAngle(Yv, R() * 6.28);
    M.compose(V.set(x, y - 0.33 * r, z), Q, Sc.set(1.35 * r, r, r));
    rocks.push({ geometry: rockGeo[i % 4], matrix: M.clone() });
    top.push({ p: [x, y, z], h: 0.65 + 0.7 * R(), dry: 0.46, k: 0.55 });
  }
  // 砂土层的草往山谷那边倒伏，顶端透光。
  for (let i = 0; i < 145; i++) {
    const s = 0.2 + R() * (S1 - 0.2), c = pathPoint(s), [nx, nz] = pathNormal(s);
    const d = 1.08 + 0.68 * R(), x = c.x + d * nx, z = c.z + d * nz;
    top.push({ p: [x, height(x, z) - 0.04, z], h: 0.36 + 0.35 * R(),
      out: [0.84, -0.35], w: 1.18, droop: 0.34, dry: 0.96, k: 1.4 });
  }
  const rockBatch = mergeRocks(rocks);
  const rp = rockBatch.attributes.position, rc = rockBatch.attributes.color;
  for (let j = 0; j < rc.count; j++) {
    const k = smooth(-62, -74, rp.getZ(j));
    rc.setXYZ(j, 1 - 0.94 * k, 1 - 0.91 * k, 1 - 0.84 * k);
  }
  const rockMesh = new THREE.Mesh(rockBatch, withFill(groundMaterial(stage.renderer, { scale: 5, tint: [1.15, 1.08, 0.98], relief: 0.8 }), [0.03, 0.035, 0.035]));
  rockMesh.castShadow = true; rockMesh.receiveShadow = true; rockMesh.name = 'ridge-rocks';
  for (const gq of rockGeo) gq.dispose();

  const loop = SHOT.period;
  const a = grassTufts(stage, top, { seed: 3, loop, h: 0.74, per: [2, 3], spread: 0.39, blades: 14, segs: 3, trans: 2.8 });
  const b = grassTufts(stage, cliffT, { seed: 5, loop, h: 0.5, per: [1, 2], spread: 0.35, blades: 10, segs: 3, trans: 0.6 });
  const sh = shrubs(stage, bush, { seed: 2, loop, eye: CAM.eye, per: 6, size: [0.28, 0.46], trans: 0.11 });
  a.name = 'ridge-tufts'; b.name = 'face-tufts'; sh.name = 'face-shrubs';
  return [a, b, sh, rockMesh];
}

export function build(stage) {
  const g = new THREE.Group(); g.name = 'terrain';
  const R = stage.renderer;
  // 前景（剪影为主）：岩石偏暗；土是干草和踩实的土路的颜色
  // 岩脊朝镜头一面在逆光里：要的是轮廓和大块的明暗（岩带、草坡），不是表面花纹——贴图放大、法线和缝的强度减弱
  const nearMat = groundMaterial(R, { scale: 2.6, cover: [1.6, 1.32, 0.78], tint: [0.86, 0.83, 0.76], relief: 0.4 });
  const farMat = groundMaterial(R, { scale: 1.6, cover: [1.5, 1.5, 0.8] });
  const cliffMat = groundMaterial(R, { scale: 1, cover: [2.7, 2.8, 0.95], tint: [1.6, 1.55, 1.45], facets: 0.25 });   // facets 小：大三角面不再一块块地亮暗分明      // 远处的峭壁：浅色岩面 + 黄绿的植被

  const nearMask = (o, x, y, z, slope, occ) => {
    const q = nearestOnPath(pathPlan, x, z), n = fbm2(x / 2.1, z / 2.1, 3), n2 = fbm2(x / 0.8 + 5, z / 0.8, 2);
    // 路面：踩出来的浅色土石小路（卵石贴图，不染草色），中间最亮；路边一圈露出的岩板；再往外是土和枯草
    const { s, dx } = bend(x, z);
    const trail = smooth(-1, 3, s) * smooth(36, 28, s) * (1 - smooth(0.68, 1.65, Math.abs(dx) + 0.3 * n2));
    const road = Math.max(trail, 1 - smooth(0.75 + 0.25 * n2, 1.5 + 0.3 * n, q.d));
    const slab = smooth(0.25, 0.55, n2 + 0.3 * n) * smooth(0.5, 0.9, q.d) * (1 - smooth(1.6, 2.2, q.d));
    // 朝镜头一面：草坡（岩带之间缓一些的地方）盖满草和土，岩带是裸岩
    const grass = q.side > 0 ? 1 - smooth(1.2, 2.2, slope) : 1 - smooth(0.6, 1.5, slope);
    o.cover = Math.max(road, Math.min(1, grass + 0.3 * (1 - occ) + 0.15 * Math.max(0, n))) * (1 - 0.85 * slab);
    o.gravel = road * (0.75 + 0.25 * smooth(-0.2, 0.3, n2));
    const v = 0.88 + 0.34 * fbm2(x / 5 + 1, z / 4, 3), lit = 1 + 0.58 * road + 0.24 * slab;
    // 路以外：枯草和土，不要太饱和的黄
    o.r = v * lit * (1 - 0.06 * (1 - road)); o.g = v * lit * (1 - 0.02 * road); o.b = v * lit * (1 + 0.25 * (1 - road) + 0.2 * road);
    // 镜头一侧的土沿（路边到崖沿）：长满草的暗土，草根底下（参考图里这一条被草盖住，不是一条亮的土带）
    const shade = smooth(0, 12, s) * (1 - 0.28 * trail);
    o.r *= 1 - 0.955 * shade; o.g *= 1 - 0.94 * shade; o.b *= 1 - 0.85 * shade;
    const lip = q.side > 0 ? smooth(1.3, 1.8, q.d) : 0;
    if (lip > 0) { o.cover = Math.max(o.cover, lip); o.gravel *= 1 - lip; const kd = 1 - 0.7 * lip; o.r *= kd * 0.95; o.g *= kd * 0.9; o.b *= kd * 0.85; }
  };
  const farMask = (o, x, y, z, slope, occ) => {
    const n = fbm2(x / 23, z / 23, 3);
    o.cover = Math.min(1, (1 - smooth(0.7, 1.7, slope)) + 0.5 * (1 - occ) + 0.25 * Math.max(0, n));
    let v = 0.9 + 0.2 * n;
    // B6 台基前的岩壁：浅色的岩面（参考图里瀑布后面是一片发亮的浅色岩石），不长东西
    const inL = smooth(LEDGE.w, LEDGE.w - 3, Math.abs(x - LEDGE.x)) * smooth(-2, 0, z - LEDGE.z) * smooth(14, 8, z - LEDGE.z) * smooth(0.9, 1.6, slope);
    o.cover *= 1 - 0.9 * inL; v *= 1 + 0.75 * inL;
    const bank = Math.max(smooth(280, 405, -z), 0.93 * smooth(8, -11, x) * smooth(-265, -210, z));
    o.cover *= 1 - bank * 0.67;
    o.r = v * (1.04 - bank); o.g = v * (1 - 0.915 * bank); o.b = v * (0.92 - 0.81 * bank);
  };

  // ---- 高度场：近处密、远处疏；岩脊那一块和后壁另有细网格，这里跳过
  const xs = axis(-520, 520, 6, 0.9, 0.009, 14);
  // B6 台基前那面岩壁一带的行加密到 0.7 米（壁面只有两三米的进深，粗网格会把它抹成坡）
  const zAll = axis(-980, 12, -50, 0.8, 0.009, 12).filter((z) => z < LEDGE.z - 6 || z > LEDGE.z + 12);
  for (let z = LEDGE.z - 6; z <= LEDGE.z + 12; z += 0.7) zAll.push(z);
  zAll.sort((a, b) => a - b);
  const split = zAll.findIndex((z) => z > -140);
  const skipCliff = (x, z) => { const c = nearestOnPath(LAYOUT.cliff, x, z); return -c.side > -52 && -c.side < 122 && c.s > 2 && c.s < cliffLen - 2; };
  const near = fieldMesh(nearMat, { xs, zs: zAll.slice(split - 1), height, mask: nearMask, skip: (x, z) => inRidge(x, z, 1.0) });
  near.name = 'near';
  const far = fieldMesh(farMat, { xs, zs: zAll.slice(0, split), height, mask: farMask, skip: skipCliff });
  far.name = 'far';
  g.add(near, far);

  // ---- 岩脊：细网格。最外一圈顶点往下沉一点，藏在粗网格下面，接缝不露
  const rx = linspace(RIDGE.x[0], RIDGE.x[1], RIDGE.cell), rz = linspace(RIDGE.z[0], RIDGE.z[1], RIDGE.cell);
  const ridge = fieldMesh(nearMat, { xs: rx, zs: rz, height, mask: nearMask });
  const rp = ridge.geometry.attributes.position;
  for (let j = 0; j < rz.length; j++) for (let i = 0; i < rx.length; i++) {
    if (i === 0 || j === 0 || i === rx.length - 1 || j === rz.length - 1) rp.setY(j * rx.length + i, rp.getY(j * rx.length + i) - 0.5);
  }
  ridge.name = 'ridge';
  g.add(ridge);

  // ---- 岩脊朝镜头的崖面（见 faceP / faceB）
  const face = faceMesh(R);
  g.add(face);
  const veg = ridgeGrowth(stage, face.userData);
  g.add(...veg);
  g.userData.face = { tris: face.userData.tris, tufts: veg[0].userData.count, tuftTris: veg[0].userData.tris + veg[1].userData.tris, shrubs: veg[2].userData.count };

  // ---- 后壁：沿墙脚线展开（s 沿线、b 往墙后），镜头看得见的那一段密
  const cl = LAYOUT.cliff, cs = [0];
  for (let i = 1; i < cl.length; i++) cs.push(cs[i - 1] + Math.hypot(cl[i][0] - cl[i - 1][0], cl[i][1] - cl[i - 1][1]));
  const at = (s) => { let i = 0; while (i + 2 < cl.length && s > cs[i + 1]) i++; const t = (s - cs[i]) / (cs[i + 1] - cs[i]); return [cl[i][0] + (cl[i + 1][0] - cl[i][0]) * t, cl[i][1] + (cl[i + 1][1] - cl[i][1]) * t]; };
  const ss = [];
  for (let s = 0; s <= cs[cs.length - 1];) { ss.push(s); const p = at(s); s += Math.abs(p[0]) < 330 ? 2.5 : 14; }
  // 每一列从墙前 60 米走到墙后 130 米，按"走过的路程"（水平 + 竖直）等分取 nB 个点：陡的地方点自然就密（竖向约 4 米一格），
  // 墙面被冲沟和大弯推前推后也不要紧
  // 第四轮：每一行在所有列上取同一个 b（离墙脚线多远）。原来每列各按自己的剖面长度等分，山脊变成斜的以后，
  // 相邻两列的第 j 个点高低差很多，三角形被拉成一排排尖刺。现在按"所有列平均的剖面长度"等分 b：陡的那一段行仍然密。
  const nS = ss.length, nB = 150, H = [], PX = new Float32Array(nS * nB), PZ = new Float32Array(nS * nB);
  for (let j = 0; j < nB; j++) H.push(new Float32Array(nS));
  const B0 = -60, B1 = 130, DB = 0.9, nM = Math.round((B1 - B0) / DB) + 1, ML = new Float64Array(nM);
  const colFrame = ss.map((s) => {
    const a = at(Math.max(0, s - 6)), b = at(Math.min(cs[cs.length - 1], s + 6)), p = at(s);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { p, nxp: (b[1] - a[1]) / L, nzp: -(b[0] - a[0]) / L };   // 指向墙后（远离镜头）的单位法线
  });
  for (const { p, nxp, nzp } of colFrame) {
    let prev = 0, acc = 0;
    for (let m = 0; m < nM; m++) { const bb = B0 + m * DB, hh = height(p[0] + nxp * bb, p[1] + nzp * bb); if (m) acc += Math.hypot(DB, hh - prev); prev = hh; ML[m] += acc / nS; }
  }
  const bRow = [];
  for (let j = 0, m = 0; j < nB; j++) {
    const target = ML[nM - 1] * j / (nB - 1);
    while (m + 2 < nM && ML[m + 1] < target) m++;
    bRow.push(B0 + (m + Math.min(1, Math.max(0, (target - ML[m]) / Math.max(1e-9, ML[m + 1] - ML[m])))) * DB);
  }
  for (let i = 0; i < nS; i++) {
    const { p, nxp, nzp } = colFrame[i];
    for (let j = 0; j < nB; j++) {
      const bb = bRow[j], k = j * nS + i;
      PX[k] = p[0] + nxp * bb; PZ[k] = p[1] + nzp * bb; H[j][i] = height(PX[k], PZ[k]);
    }
  }
  const pos = new Float32Array(nS * nB * 3), nrm = new Float32Array(nS * nB * 3), rock = new Float32Array(nS * nB * 4), col = new Float32Array(nS * nB * 3);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  for (let j = 0; j < nB; j++) for (let i = 0; i < nS; i++) {
    const k = j * nS + i, i0 = Math.max(0, i - 1), i1 = Math.min(nS - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nB - 1, j + 1);
    pos[k * 3] = PX[k]; pos[k * 3 + 1] = H[j][i]; pos[k * 3 + 2] = PZ[k];
    A.set(PX[j * nS + i1] - PX[j * nS + i0], H[j][i1] - H[j][i0], PZ[j * nS + i1] - PZ[j * nS + i0]);
    B.set(PX[j1 * nS + i] - PX[j0 * nS + i], H[j1][i] - H[j0][i], PZ[j1 * nS + i] - PZ[j0 * nS + i]);
    N.crossVectors(A, B).normalize(); if (N.y < 0) N.negate();
    nrm[k * 3] = N.x; nrm[k * 3 + 1] = N.y; nrm[k * 3 + 2] = N.z;
    // 岩台和缓处、沟里长满东西；陡的岩面零星挂着一片片；越往上越稀
    const x = PX[k], z = PZ[k], y = H[j][i], n2 = fbm2(x / 9, y / 13 + z / 40, 2);
    rock[k * 4] = 0.75 + 0.25 * N.y; rock[k * 4 + 1] = 0;
    // 林子在着色器里逐像素算（见 withForest）；地面材质自己的土 / 苔覆盖层不用（它在陡壁上会被拉成竖条）
    rock[k * 4 + 2] = 0;
    rock[k * 4 + 3] = 0;
    const v = 0.92 + 0.16 * n2; col[k * 3] = v; col[k * 3 + 1] = v; col[k * 3 + 2] = v;
  }
  const idx = [];
  for (let j = 0; j < nB - 1; j++) for (let i = 0; i < nS - 1; i++) { const a = j * nS + i, b = a + 1, c = a + nS, d = c + 1; idx.push(a, b, d, a, d, c); }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  cg.setAttribute('aRock', new THREE.BufferAttribute(rock, 4)); cg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  cg.setIndex(idx);
  const cliff = new THREE.Mesh(cg, withForest(cliffMat, { cover: -0.028, scale: 0.56, k: 1.65 }));
  cliff.material.side = THREE.DoubleSide;
  cliff.name = 'cliff'; cliff.castShadow = false; cliff.receiveShadow = true;
  g.add(cliff);
  return g;
}
