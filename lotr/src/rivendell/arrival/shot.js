// 图二的镜头（成片 5 秒，不循环，放完硬切回开头）：跟着下坡的队伍横移 + 降机位。
//   镜头切进来时机位在右上方、稍远，正往左下方滑、往前推，镜头随队伍略往左摇，越走越慢，到片尾恰好停住（"落下来、收住"）：
//   近处的岩脊和人、左边的前景树和远处的幽谷建筑群之间拉出视差（近的走得快、远的几乎不动），动机是"跟着往下走的人，落到他们身边"。
//   对构图的那一刻（内部时钟 SHOT.match = 3，成片 2.5 秒）机位、朝向、视角、裁剪面和原来逐位一致。
// 时间：camera(t) 收的是内部 12 秒时钟（scene.js 传 t + PLAY.from）；下面的关键时刻和 BEATS 都写成片时间（0..5 秒）。
// 导出 camera(t, cam)：纯函数，设位置、朝向、视角、裁剪面；BEATS：运镜的关键时刻（成片秒），给配乐对点。
// 依赖：layout.js（CAM、SHOT）、parts/frame.js。
import { CAM, SHOT } from './layout.js';
import { basis } from '../parts/frame.js';

const B = basis(CAM);
const T0 = 0.5;            // 成片 0 秒 = 内部时钟 0.5 秒（scene.js 的 PLAY.from）
const LEN = 5;             // 成片长度（秒）
const MATCH = SHOT.match - T0;   // 2.5

/** 运镜的关键时刻（成片秒）：start 切入（机位在右上方、运动最快）；match 对构图（正经过原机位，速度约为开头一半）；settle 明显放慢；end 停住。 */
export const BEATS = { start: 0, match: MATCH, settle: 4.4, end: LEN };

// 形状：每个分量都是一条"收住"的曲线 S(x) = 1 - (1 - x)^n（x = 成片时间 / 5），减去它在 match（x = 0.5）的值，使 match 时严格为 0。
// 镜头切进来时已经在动（最快），越走越慢，5 秒时恰好停住。横移、推、摇用 n = 2（match 时走完 3/4）；
// 升降用 n = 3（match 时走完 7/8）：match 之后机位几乎不再往下降——再低就从左边那几棵近树的树冠底下看进暗沟，看得见光秃的树干和没做细的坡面。
// MOVE 是整段的总行程（米，CAM 的右 / 上 / 前坐标；角度为度，yaw 正 = 往左摇，pitch 正 = 抬头）。
const MOVE = { truck: -2.6, crane: -4.0, push: 4.0, yaw: 0.9, pitch: 0.4 };
const settle = (n) => (p) => {
  const x = Math.min(1, Math.max(0, p / LEN));
  return (1 - (1 - x) ** n) - (1 - 0.5 ** n);
};
const ease2 = settle(2), ease3 = settle(3);
/** 手持般的细微浮动（度）：几个不可约频率的正弦和，match 前后 0.4 秒内淡到 0（match 那一刻严格为 0）。 */
function float(p) {
  const w = 1 - Math.exp(-(((p - MATCH) / 0.4) ** 2));
  return [
    w * (0.05 * Math.sin(1.31 * p + 0.4) + 0.025 * Math.sin(2.97 * p + 1.7)),
    w * (0.035 * Math.sin(1.73 * p + 2.1) + 0.02 * Math.sin(3.41 * p + 0.3)),
  ];
}

/** t（内部时钟）时刻的机位和朝向：{ eye, yaw, pitch }。 */
export function pose(t) {
  const p = t - T0;
  if (p === MATCH) return { eye: CAM.eye.slice(), yaw: CAM.yaw, pitch: CAM.pitch };
  const k = ease2(p), kc = ease3(p), [fy, fp] = float(p);
  const d = [MOVE.truck * k, MOVE.crane * kc, MOVE.push * k];
  const eye = [0, 1, 2].map((i) => CAM.eye[i] + B.r[i] * d[0] + B.u[i] * d[1] + B.f[i] * d[2]);
  return { eye, yaw: CAM.yaw + MOVE.yaw * k + fy, pitch: CAM.pitch + MOVE.pitch * k + fp };
}

/** 兼容旧接口：t 时刻的机位（世界坐标）。 */
export function eyeAt(t) { return pose(t).eye; }

export function camera(t, cam) {
  const { eye: e, yaw, pitch } = pose(t);
  const f = yaw === CAM.yaw && pitch === CAM.pitch ? B.f : basis({ ...CAM, yaw, pitch }).f;
  cam.position.set(e[0], e[1], e[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(e[0] + f[0] * 100, e[1] + f[1] * 100, e[2] + f[2] * 100);
  cam.fov = CAM.fov; cam.near = SHOT.near; cam.far = SHOT.far;
}
