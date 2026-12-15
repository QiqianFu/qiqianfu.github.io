// 90.63–99.14，整段一次横移升机，切入和切出都保持运动。
// 用 95.20 的画面作原点，联立追踪双拱屋、左塔、桥、近处树冠和崖沿。
// 在 CAM 的局部坐标里拟合平滑的行程（米）和摇俯角（度），保持焦距不变。
import { CAM, SHOT } from './layout-shot.js';
import { basis } from '../parts/frame.js';

const B = basis(CAM);
export const BEATS = {
  start: 0,          // 切入，队首已在崖路中段
  glance: 1.6,       // 甘道夫转头望向山谷
  bridge: 2.57,      // 树后露出桥头的拱廊
  match: SHOT.match, // 双拱屋与甘道夫上下错开
  descent: 6.07,     // 队首下到转折处
  final: 8.32,       // 双拱屋到上缘，队首走到转弯前
  end: SHOT.duration,
};

export function pose(t) {
  const s = t - SHOT.match;
  const truck = s * (1.155 + 0.031 * s);
  const crane = s * (0.963 + 0.014 * s);
  const push = s * (1.345 - 0.056 * s);
  const eye = CAM.eye.map((v, i) => v + B.r[i] * truck + B.u[i] * crane + B.f[i] * push);
  const yaw = CAM.yaw + s * (1.254 + 0.011 * s);
  const pitch = CAM.pitch - s * (0.859 + 0.008 * s + 0.0025 * s * s);
  return { eye, yaw, pitch };
}

export function camera(t, cam) {
  const { eye, yaw, pitch } = pose(t);
  const { f } = basis({ ...CAM, yaw, pitch });
  cam.position.set(...eye);
  cam.up.set(0, 1, 0);
  cam.lookAt(eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]);
  cam.fov = CAM.fov;
  cam.near = SHOT.near;
  cam.far = SHOT.far;
}
