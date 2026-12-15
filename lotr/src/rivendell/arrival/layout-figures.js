import { PATH_ANCHORS, pathS, SHOT } from './layout-shot.js';

/**
 * 一行人：13 个矮人、比尔博、甘道夫。at：参考图上脚的横向位置（按它在山路上找弧长 s）；h：身高（甘道夫的含帽子）；w：胖瘦（白模时用，现在体型在 figures-cast.js）；
 * off：离山路中线的侧向距离（米，正 = 靠镜头一侧；路面中间 1.4 米是平的，别超过 ±0.5）。各人的衣着和动作见 figures-cast.js。
 * 对图时队首在画宽的 50.75%，队尾几人仍在画外。
 */
const FIGURES = [
  { name: 'Gandalf', h: 2.05, w: 0.9, hat: true, at: 0.5075, off: -0.15 },
  { name: 'Thorin', h: 1.4, w: 1.25, at: 0.556, off: -0.3 },
  { name: 'Balin', h: 1.32, w: 1.3, at: 0.61, off: 0.1 },
  { name: 'Dwalin', h: 1.42, w: 1.4, at: 0.65, off: 0.3 },
  { name: 'Bilbo', h: 1.07, w: 1.0, at: 0.685, off: -0.35 },
  { name: 'Kili', h: 1.38, w: 1.1, at: 0.717, off: 0.1 },
  { name: 'Fili', h: 1.37, w: 1.15, at: 0.739, off: -0.05 },
  { name: 'Dori', h: 1.33, w: 1.3, at: 0.77, off: 0.25 },
  { name: 'Nori', h: 1.3, w: 1.25, at: 0.837, off: -0.3 },
  { name: 'Ori', h: 1.28, w: 1.15, at: 0.884, off: 0.2 },
  { name: 'Oin', h: 1.3, w: 1.3, at: 0.928, off: -0.2 },
  { name: 'Gloin', h: 1.33, w: 1.35, at: 1.0, off: 0.15 },
  { name: 'Bifur', h: 1.32, w: 1.3, at: 1.055, off: -0.25 },
  { name: 'Bofur', h: 1.34, w: 1.3, at: 1.107, off: 0.2 },
  { name: 'Bombur', h: 1.3, w: 1.6, at: 1.16, off: -0.05 },
];
/** 每人多一个 s：对构图那一刻在山路上的弧长位置（米）。按参考图上的 u 在山路上找。 */
export const figures = FIGURES.map((f) => {
  const PATH = PATH_ANCHORS;
  let i = 0; while (i + 2 < PATH.length && PATH[i + 1][0] < f.at) i++;
  const t = Math.max(0, Math.min(1, (f.at - PATH[i][0]) / (PATH[i + 1][0] - PATH[i][0])));
  return { ...f, s: pathS[i] + t * (pathS[i + 1] - pathS[i]) };
});

// 按起、中、落三幅的脚位反算每人沿路的速度。队首先迈大步，抵达弯道时缩步，
// 队尾在缓坡上逐渐跟上。位置积分后交给 makeWalk，让步频与坡度、速度相符。
const pace = [
  // 对图时的速度 (m/s)、加速度 (m/s²)
  [0.804, -0.052], [0.617, -0.021], [0.61, -0.035], [0.69, -0.018],
  [0.75, 0.021], [0.65, -0.003], [0.59, 0.006], [0.58, 0.004],
  [0.59, 0.018], [0.492, 0.048], [0.35, -0.03], [0.352, -0.027],
  [0.44, 0.013], [0.49, 0.012], [0.52, 0.01],
];
export const walkers = figures.map((f, src) => ({ ...f, src }));
export function sAt(w, t) {
  const dt = t - SHOT.match, [v, a] = pace[w.src];
  return w.s - dt * (v + 0.5 * a * dt);
}
