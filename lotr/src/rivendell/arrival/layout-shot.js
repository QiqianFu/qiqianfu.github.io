// 幽谷初见，机位、镜头和山路。
// 坐标：米，y 向上。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 100, 0)，看向 -z，俯 12°。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上角为 0）那条视线上深度 depth 米的点；A(u, v, depth) 换成世界坐标 [x, y, z]。
import { at } from '../parts/frame.js';

export const CAM = { eye: [0, 100, 0], yaw: 0, pitch: -12, fov: 20, aspect: 2.39 };

// period 只用于风、水和人物呼吸等周期性动作，运镜与行走不循环。
export const SHOT = { duration: 8.51, match: 4.57, period: 12, near: 1, far: 4000 };

/** 画面锚点 → 世界坐标 [x, y, z]。 */
export const A = (u, v, depth) => at(CAM, u, v, depth);

/**
 * 进谷的山路（前景岩脊的脊线），从左（下坡、靠山谷）到右（出画）。每点是锚点 [u, v, depth]：参考图上人的脚底连线。
 * 人沿着它从右往左慢慢走。
 */
const PATH = [
  [0.36, 0.79, 64], [0.40, 0.753, 61], [0.46, 0.705, 58], [0.52, 0.68, 56], [0.57, 0.69, 54.5], [0.625, 0.68, 53.5], [0.665, 0.64, 52.5],
  [0.70, 0.598, 51.5], [0.74, 0.56, 50.5], [0.78, 0.531, 49.2], [0.845, 0.518, 47.85], [0.925, 0.488, 46.8], [1.0, 0.469, 45.6],
  [1.08, 0.446, 44.5], [1.18, 0.4, 43.6],
];
/** 山路的世界坐标点列，和各点的弧长（米，从第一点算起）。前景的岩脊就是沿着它做的；人站在它上面。 */
export const PATH_ANCHORS = PATH;
export const path = PATH.map((p) => A(...p));
export const pathS = [0];
for (let i = 1; i < path.length; i++) pathS.push(pathS[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]));
