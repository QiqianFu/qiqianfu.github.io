// 图二的机位、镜头和山路（归主会话，做各部分的人只读）。构图已经对过参考图，不要动。
// 坐标：米，y 向上。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 100, 0)，看向 -z，俯 12°。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上角为 0）那条视线上深度 depth 米的点；A(u, v, depth) 换成世界坐标 [x, y, z]。
import { at } from '../parts/frame.js';

export const CAM = { eye: [0, 100, 0], yaw: 0, pitch: -12, fov: 20, aspect: 2.39 };

/** 镜头：duration 秒一个循环；match 是机位正好在 CAM.eye 的那一刻（必须是 duration / 4，见 shot.js）。push：沿视线前后移动的总距离（米）；rise：同时升降的总量（米）。 */
// 行程从 7 / 1.2 米减到 4.5 / 0.8 米（余弦来回在 match 那一刻速度最大）。
export const SHOT = { duration: 12, match: 3, push: 4.5, rise: -0.8, near: 1, far: 4000 };

/** 画面锚点 → 世界坐标 [x, y, z]。 */
export const A = (u, v, depth) => at(CAM, u, v, depth);

/**
 * 进谷的山路（前景岩脊的脊线），从左（下坡、靠山谷）到右（出画）。每点是锚点 [u, v, depth]：参考图上人的脚底连线。
 * 人沿着它从右往左慢慢走。
 */
const PATH = [
  [0.40, 0.735, 61], [0.46, 0.705, 58], [0.52, 0.68, 56], [0.57, 0.68, 54.5], [0.625, 0.66, 53.5], [0.665, 0.62, 52.5],
  [0.70, 0.58, 51.5], [0.74, 0.54, 50.5], [0.78, 0.51, 49.5], [0.845, 0.49, 48.5], [0.925, 0.46, 47.5], [1.0, 0.435, 46.5],
  [1.08, 0.41, 45.5], [1.18, 0.39, 44.5],
];
/** 山路的世界坐标点列，和各点的弧长（米，从第一点算起）。前景的岩脊就是沿着它做的；人站在它上面。 */
export const PATH_ANCHORS = PATH;
export const path = PATH.map((p) => A(...p));
export const pathS = [0];
for (let i = 1; i < path.length; i++) pathS.push(pathS[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]));
