// 图三的机位和镜头。CAM 是搭景的基准机位，运动轨迹见 shot.js。
// 坐标：米，y 向上，平台的石铺地面 y = 0。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 0.42, 0)，看向 -z，仰 6.3°（机位很低，约膝盖高）。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上为 0）那条视线上深度 depth 米的点；{ u, v, y } 是那条视线落到高度 y 的点。
// P(锚点) 把这两种写法都换成世界坐标 [x, y, z]。
import { at, onY } from '../parts/frame.js';

export const CAM = { eye: [0, 0.42, 0], yaw: 0, pitch: 6.3, fov: 24, aspect: 2.39 };

// 一次连续的摇摄，首尾是剪辑点。match 对应片源 60.83 s。
export const SHOT = { duration: 4.5, match: 2.25, truck: 0.22, near: 0.1, far: 1500 };

export const A = (u, v, d) => at(CAM, u, v, d);
export const G = (u, v, y) => onY(CAM, u, v, y);
/** 画面锚点 → 世界坐标 [x, y, z]。 */
export const P = (a) => (Array.isArray(a) ? A(...a) : G(a.u, a.v, a.y));
export const toXYZ = (q) => ({ x: q[0], y: q[1], z: q[2] });
