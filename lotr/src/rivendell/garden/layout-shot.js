// 图三的机位和镜头（归主会话，做各部分的人只读）。构图已经对过参考图，不要动。
// 坐标：米，y 向上，平台的石铺地面 y = 0。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 0.42, 0)，看向 -z，仰 6.3°（机位很低，约膝盖高）。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上为 0）那条视线上深度 depth 米的点；{ u, v, y } 是那条视线落到高度 y 的点。
// P(锚点) 把这两种写法都换成世界坐标 [x, y, z]。
import { at, onY } from '../parts/frame.js';

export const CAM = { eye: [0, 0.42, 0], yaw: 0, pitch: 6.3, fov: 24, aspect: 2.39 };

/** 镜头：duration 秒一个循环；match 是机位正好在 CAM.eye 的那一刻（必须是 duration / 4，见 shot.js）。truck：左右横移的总距离（米）；push：同时前后移动的总距离。 */
// 行程从 1.6 / 0.3 米减到 0.9 / 0.2 米：余弦来回在 match 那一刻速度最大，原来的行程下近处的叶子每帧移动近两个像素，偏快。
export const SHOT = { duration: 10, match: 2.5, truck: 0.9, push: 0.2, near: 0.1, far: 1500 };

export const A = (u, v, d) => at(CAM, u, v, d);
export const G = (u, v, y) => onY(CAM, u, v, y);
/** 画面锚点 → 世界坐标 [x, y, z]。 */
export const P = (a) => (Array.isArray(a) ? A(...a) : G(a.u, a.v, a.y));
export const toXYZ = (q) => ({ x: q[0], y: q[1], z: q[2] });
