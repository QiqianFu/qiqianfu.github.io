// 图三的镜头（10 秒循环，首尾严格相接）：贴地的低机位跟着比尔博，像轨道车上的摄影机。
//   0 → 3 秒   他背对镜头往右踱步：机位跟着往右横移（前景树干、灌木和远处的坐像、凉亭之间有视差）。
//   3 → 6 秒   他突然抬头、目光跟着鸟从右扫到左：机位继续往右滑并慢慢往前推近他（"发现"的那一刻推近人物），6 秒时停稳。
//   6 → 10 秒  他转身朝镜头这边、往左绕回去：机位往左后方退、让开，在 8.9 秒左右到最左最远处，再缓缓往右起步接回开头。
// t = 0.5、3、6 三个时刻的机位和原来的余弦横移基本一致（对三张参考图），match（2.5 秒）机位逐位一致。
// 路径是周期的三次 Hermite 样条（Catmull-Rom 斜率），位置和速度在 10 秒处首尾连续；另加极小的"手扶"浮动（周期 10 秒，match 处为 0）。
// 导出 camera(t, cam)：纯函数；pose(t)；BEATS：运镜的关键时刻（秒），给配乐对点。依赖：layout.js（CAM、SHOT）、parts/frame.js。
import { CAM, SHOT } from './layout.js';
import { basis } from '../parts/frame.js';

const B = basis(CAM);
const P = SHOT.duration;   // 10

/** 运镜的关键时刻（秒）：follow 跟着他往右；look 他抬头（推近开始）；settle 推近停稳（对参考图三）；retreat 机位往左后退开始；turn 最左最远处、转向往右；loop 接回开头。 */
export const BEATS = { follow: 0, match: SHOT.match, look: 3.0, settle: 6.0, retreat: 6.6, turn: 8.9, loop: P };

// 关键帧：[t, 右, 上, 前]（米，CAM 的坐标），角度另列。0.5 / 3 / 6 秒的右、前和原来的余弦横移（0.9 / 0.2 米）相同或只多推近一点。
const KEYS = [
  [0.5, -0.43, 0, -0.10],
  [2.5, 0, 0, 0],            // match：严格为 0
  [3.0, 0.14, 0, 0.035],
  [4.6, 0.30, 0.02, 0.20],
  [6.0, 0.36, 0.03, 0.30],
  [7.6, -0.30, 0.03, -0.25],
  [8.9, -1.10, 0.05, -0.60],
];

/** 周期三次 Hermite 样条：keys[i] = [t, v0, v1, …]，斜率用非均匀 Catmull-Rom；返回 t → [v0, v1, …]。在关键帧上严格等于关键帧的值。 */
function periodicSpline(keys, period) {
  const n = keys.length, dim = keys[0].length - 1;
  const at = (i) => { const k = keys[((i % n) + n) % n], wrap = Math.floor(i / n) * period; return [k[0] + wrap, ...k.slice(1)]; };
  const slope = (i) => { const a = at(i - 1), b = at(i + 1); return a.slice(1).map((_, d) => (b[d + 1] - a[d + 1]) / (b[0] - a[0])); };
  const M = keys.map((_, i) => slope(i));
  return (t) => {
    const u0 = ((t - keys[0][0]) % period + period) % period + keys[0][0];
    let i = n - 1;
    for (let j = 0; j < n; j++) if (keys[j][0] <= u0) i = j;
    const a = at(i), b = at(i + 1), h = b[0] - a[0], s = (u0 - a[0]) / h;
    const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
    const ma = M[i], mb = M[(i + 1) % n];
    const out = [];
    for (let d = 0; d < dim; d++) out.push(h00 * a[d + 1] + h10 * h * ma[d] + h01 * b[d + 1] + h11 * h * mb[d]);
    return out;
  };
}
const path = periodicSpline(KEYS, P);

/** 手扶的细微浮动（度）：周期 10 秒的几个谐波，match 前后 0.4 秒内淡到 0。 */
function float(t) {
  let dm = Math.abs(((t - SHOT.match) % P + P) % P); dm = Math.min(dm, P - dm);
  const w = 1 - Math.exp(-((dm / 0.4) ** 2)), q = (2 * Math.PI * t) / P;
  return [
    w * (0.035 * Math.sin(3 * q + 0.7) + 0.018 * Math.sin(7 * q + 2.2)),
    w * (0.025 * Math.sin(4 * q + 1.9) + 0.012 * Math.sin(9 * q + 0.4)),
  ];
}

/** t 时刻的机位和朝向：{ eye, yaw, pitch }。 */
export function pose(t) {
  if (t === SHOT.match) return { eye: CAM.eye.slice(), yaw: CAM.yaw, pitch: CAM.pitch };
  const [r, u, f] = path(t), [fy, fp] = float(t);
  const eye = [0, 1, 2].map((i) => CAM.eye[i] + B.r[i] * r + B.u[i] * u + B.f[i] * f);
  return { eye, yaw: CAM.yaw + fy, pitch: CAM.pitch + fp };
}

/** 兼容旧接口：t 时刻的机位（世界坐标）。 */
export function eyeAt(t) { return pose(t).eye; }

export function camera(t, cam) {
  const { eye: e, yaw, pitch } = pose(t);
  const f = yaw === CAM.yaw && pitch === CAM.pitch ? B.f : basis({ ...CAM, yaw, pitch }).f;
  cam.position.set(e[0], e[1], e[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(e[0] + f[0] * 50, e[1] + f[1] * 50, e[2] + f[2] * 50);
  cam.fov = CAM.fov; cam.near = SHOT.near; cam.far = SHOT.far;
}
