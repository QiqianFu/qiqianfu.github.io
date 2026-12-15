// 图二的人物（归做人物的人）：13 个矮人、比尔博、甘道夫沿前景岩脊的山路从右上往左下慢慢走。导出 figures（对构图那一刻的站位）、walkers（循环里走的每个人）、sAt、WALK。
// 坐标：米，y 向上。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 100, 0)，看向 -z，俯 12°。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上角为 0）那条视线上深度 depth 米的点；A(u, v, depth) 换成世界坐标 [x, y, z]。
import { PATH_ANCHORS, pathS, SHOT } from './layout-shot.js';

/**
 * 一行人：13 个矮人、比尔博、甘道夫。at：参考图上脚的横向位置（按它在山路上找弧长 s）；h：身高（甘道夫的含帽子）；w：胖瘦（白模时用，现在体型在 figures-cast.js）；
 * off：离山路中线的侧向距离（米，正 = 靠镜头一侧；路面中间 1.4 米是平的，别超过 ±0.5）。各人的衣着和动作见 figures-cast.js。
 * 参考图上的脚位（从左到右）大约在 x 52%（甘道夫）、57、62、66、70、72、74、77、84、88、92、100%。
 */
const FIGURES = [
  { name: 'Gandalf', h: 2.05, w: 0.9, hat: true, at: 0.52, off: -0.15 },
  { name: 'Thorin', h: 1.4, w: 1.25, at: 0.568, off: -0.3 },
  { name: 'Balin', h: 1.32, w: 1.3, at: 0.623, off: 0.1 },
  { name: 'Dwalin', h: 1.42, w: 1.4, at: 0.662, off: 0.3 },
  { name: 'Bilbo', h: 1.07, w: 1.0, at: 0.697, off: -0.35 },
  { name: 'Kili', h: 1.38, w: 1.1, at: 0.722, off: 0.1 },
  { name: 'Fili', h: 1.37, w: 1.15, at: 0.745, off: -0.05 },
  { name: 'Dori', h: 1.33, w: 1.3, at: 0.776, off: 0.25 },
  { name: 'Nori', h: 1.3, w: 1.25, at: 0.815, off: -0.3 },
  { name: 'Ori', h: 1.28, w: 1.15, at: 0.845, off: 0.2 },
  { name: 'Oin', h: 1.3, w: 1.3, at: 0.88, off: -0.2 },
  { name: 'Gloin', h: 1.33, w: 1.35, at: 0.918, off: 0.15 },
  { name: 'Bifur', h: 1.32, w: 1.3, at: 0.953, off: -0.25 },
  { name: 'Bofur', h: 1.34, w: 1.3, at: 0.984, off: 0.2 },
  { name: 'Bombur', h: 1.3, w: 1.6, at: 1.015, off: -0.05 },
];
/** 每人多一个 s：对构图那一刻在山路上的弧长位置（米）。按参考图上的 u 在山路上找。 */
export const figures = FIGURES.map((f) => {
  const PATH = PATH_ANCHORS;
  let i = 0; while (i + 2 < PATH.length && PATH[i + 1][0] < f.at) i++;
  const t = Math.max(0, Math.min(1, (f.at - PATH[i][0]) / (PATH[i + 1][0] - PATH[i][0])));
  return { ...f, s: pathS[i] + t * (pathS[i + 1] - pathS[i]) };
});

/**
 * 怎么走、循环怎么接上（12 秒一个循环，人却一直往前走，t = 12 不可能和 t = 0 完全一样）：
 *   队伍是一条"传送带"：每人占一个"槽位"，槽位 x 在山路上的弧长是 slotS(x)——在 0..14 上穿过参考图上 15 个人的站位（对构图那一刻，
 *   第 i 个人正好在槽位 i 上），往前（x < 0，下坡、出画的方向）和往后（x > 14，画面右边外）按 lead / tail 米一格外推。
 *   所有人在槽位上匀速往前挪：t 时刻第 i 个人在槽位 i − (t − match)·k / 12 上，12 秒正好挪 k 格。
 *   于是 t = 12 时每个槽位上站的人，正好落在 t = 0 时"往前 k 个"那人的位置上——位置首尾相接，只有"这个位置上是谁"换了：
 *   接缝处整张角色表往前轮换 k 个（figures.js 在接缝前后各 FADE 秒里把两套人交叉溶解，同一个位置上一个人淡出、另一个淡入）。
 *   最前面 k 个人（甘道夫起）在接缝时走到了画面最左边的下坡处，在那里淡出；队尾从画面右边外进来的 extras 个人是第 15 − k … 个的复本，
 *   接缝后正好接上他们本人的位置（复本只在画面右边缘露一会儿）。
 *   速度：人在槽位上匀速，所以在山路上的速度和当地的间距成正比——前面间距大（平缓、下坡的头）走得快，中段陡坡上挤在一起走得慢，
 *   和真实的队伍在陡坡上压缩、坡缓处拉开一样。
 *   挪格子的快慢再按槽位做一点周期为 k 的调制（ease：槽位 easeAt 附近——参考图上队头间距最大的那段——挪得慢、其余略快；
 *   周期正好是 k，所以每人 12 秒仍正好挪 k 格，接缝不受影响），把队头的速度压下来。结果约 0.45–1.15 米 / 秒，平均约 0.75，12 秒走 7–11 米。
 */
export const FLOW = { k: 6, lead: 1.5, tail: 1.25, extras: 6, ease: 0.25, easeAt: 1 };

// 槽位 → 弧长：单调的三次插值（Fritsch–Carlson），间距平滑过渡、不会倒着走
const SX = [], SY = [];
for (let x = -9; x < 0; x++) { SX.push(x); SY.push(figures[0].s + x * FLOW.lead); }
figures.forEach((f, i) => { SX.push(i); SY.push(f.s); });
const nF = figures.length;
for (let x = nF; x < nF + 12; x++) { SX.push(x); SY.push(figures[nF - 1].s + (x - nF + 1) * FLOW.tail); }
const SM = (() => {
  const n = SX.length, d = [], m = [];
  for (let i = 0; i + 1 < n; i++) d.push((SY[i + 1] - SY[i]) / (SX[i + 1] - SX[i]));
  m.push(d[0]); for (let i = 1; i + 1 < n; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(d[n - 2]);
  return m;
})();
/** 槽位 x（可以是小数）在山路上的弧长（米）。 */
export function slotS(x) {
  const n = SX.length;
  if (x <= SX[0]) return SY[0] + (x - SX[0]) * SM[0];
  if (x >= SX[n - 1]) return SY[n - 1] + (x - SX[n - 1]) * SM[n - 1];
  const i = Math.min(n - 2, Math.floor(x - SX[0])), h = SX[i + 1] - SX[i], t = (x - SX[i]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * SY[i] + (t3 - 2 * t2 + t) * h * SM[i] + (-2 * t3 + 3 * t2) * SY[i + 1] + (t3 - t2) * h * SM[i + 1];
}

/** 循环里走的每个人：参考图上的 15 个，加上队尾的 extras 个复本（src：复本照着谁做）。slot：对构图那一刻的槽位。 */
export const walkers = [
  ...figures.map((f, i) => ({ name: f.name, off: f.off, slot: i, src: i })),
  ...Array.from({ length: FLOW.extras }, (_, j) => { const src = nF - FLOW.k + j; return { name: figures[src].name, off: figures[src].off, slot: nF + j, src, copy: true }; }),
];
// "格子时间" θ(x) = x + ease·k/(2π)·sin(2π(x − easeAt)/k)：单调（ease < 1），θ(x − k) = θ(x) − k；人在 θ 上匀速走
const theta = (x) => x + FLOW.ease * FLOW.k / (2 * Math.PI) * Math.sin(2 * Math.PI * (x - FLOW.easeAt) / FLOW.k);
const thetaInv = (y) => { let x = y; for (let i = 0; i < 8; i++) x -= (theta(x) - y) / (1 + FLOW.ease * Math.cos(2 * Math.PI * (x - FLOW.easeAt) / FLOW.k)); return x; };
/** 第 w 个人 t 时刻在山路上的弧长（t 可以超出 0..12：接缝处交叉溶解要用到前后各一点）。 */
export const sAt = (w, t) => slotS(thetaInv(theta(w.slot) - (t - SHOT.match) * FLOW.k / SHOT.duration));
/** 平均行走速度（米 / 秒）：参考图上那一段队伍的平均间距 × 每秒挪的格数。 */
export const WALK = (figures[nF - 1].s - figures[0].s) / (nF - 1) * FLOW.k / SHOT.duration;
