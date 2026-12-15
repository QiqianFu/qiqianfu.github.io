// 加长版 58.58–63.08 s，平台全景。剪辑点之间不变焦。
import { CAM, SHOT } from './layout-shot.js';
import { basis } from '../parts/frame.js';
import { flightPath } from '../parts/bird.js';

export const BEATS = {
  follow: 0, walk: 0.84, look: 1.85, crest: 2.05, match: SHOT.match,
  turn: 2.4, stop: 2.6, cross: 2.92, settle: 3.42, cut: SHOT.duration,
};

// 相对侧面仰头一帧的背景位移（640 × 360 中央取景框，右、下为正），
// 第三列位移是机位横移（米）。近树在起幅时比石像少移约 8 像素。
// 复用非等距 Hermite 插值。切入时已有速度，回摇在切出前仍在继续。
const move = flightPath([
  [0, -103, -71, -0.18],
  [0.84, -57, -45, -0.10],
  [1.42, -20, -19, -0.04],
  [1.85, 0, -2, -0.012],
  [2.05, 2.3, 0.4, -0.005],
  [2.25, 0, 0, 0],
  [2.92, -20, -3, 0.02],
  [3.42, -30, -4.5, 0.028],
  [3.92, -38, -5.5, 0.034],
  [4.5, -45.5, -6, 0.04],
]);
const focal = 180 / Math.tan(CAM.fov * Math.PI / 360);
const angle = pixels => Math.atan(pixels / focal) * 180 / Math.PI;

export function pose(t) {
  const [dx, dy, x] = move(Math.max(0, Math.min(SHOT.duration, t))).p;
  return {
    eye: [x, CAM.eye[1] - 0.72 * x, 0],
    yaw: CAM.yaw + angle(12 + dx + focal * x / 22),
    pitch: CAM.pitch + angle(dy),
  };
}

export function eyeAt(t) { return pose(t).eye; }

export function camera(t, cam) {
  const view = pose(t), e = view.eye, f = basis({ ...CAM, ...view }).f;
  cam.position.set(...e);
  cam.up.set(0, 1, 0);
  cam.lookAt(e[0] + f[0], e[1] + f[1], e[2] + f[2]);
  cam.fov = CAM.fov; cam.near = SHOT.near; cam.far = SHOT.far;
}
