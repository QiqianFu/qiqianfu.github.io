// 大全景从片段 6.875 s 切入，19.15 s 在运动中切走。
import * as THREE from 'three';
import { ASPECT } from '../stage.js';
import { CAM } from './layout.js';

export const DURATION = CAM.duration, MATCH = CAM.match;
// 骑手在切入时已经上路，山路紧随其后退出。最后仍有约 3.7%/s 的推进。
export const BEATS = {
  cutIn: 0, riderAtEdge: 4.125, riderExit: 5.2, trailExit: 6.6,
  glide: 7.7, match: MATCH, end: DURATION,
};
const deg = Math.PI / 180;

export function forward() {
  const p = CAM.pitch * deg, y = CAM.yaw * deg;
  return new THREE.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}

// 按崖壁、塔尖和瀑布做相似变换拟合。各行是镜头秒数、相对焦距、
// 原构图中心在 768 宽画面上的偏移（右、下为正）。中段略向右下回摆。
const track = [
  [0,      .651, 10.0, 43.2],
  [1.125,  .664, 10.4, 37.0],
  [2.125,  .679, 11.1, 32.1],
  [3.125,  .699, 12.6, 28.8],
  [4.125,  .723, 14.3, 27.9],
  [5.125,  .750, 15.9, 29.6],
  [6.125,  .782, 17.4, 31.4],
  [7.125,  .821, 17.8, 30.7],
  [8.125,  .865, 17.5, 27.9],
  [9.125,  .907, 15.2, 20.4],
  [10.125, .942, 11.3, 10.8],
  [11.125, .976,  7.3,  1.9],
  [MATCH,  .999,  5.6, -1.2],
  [DURATION, 1.011, 5, -1.5],
];

// 非均匀时间间隔的 Hermite 插值。首尾保留斜率，切点不刹停。
export function interpolate(keys, t, k) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], p = keys[i - 1] || a, q = keys[i + 2] || b;
  const dt = b[0] - a[0], s = THREE.MathUtils.clamp((t - a[0]) / dt, 0, 1);
  const da = (b[k] - p[k]) / (b[0] - p[0]), db = (q[k] - a[k]) / (q[0] - a[0]);
  return a[k] + s*s*(3-2*s)*(b[k]-a[k]) + dt*s*(1-s)*((1-s)*da - s*db);
}

export function frameCamera(t, cam) {
  const zoom = interpolate(track, t, 1);
  cam.position.set(...CAM.eye);
  cam.up.set(0, 1, 0);
  cam.lookAt(forward().add(cam.position));
  cam.fov = 2 * Math.atan(Math.tan(CAM.fov * deg / 2) / zoom) / deg;
  cam.near = CAM.near; cam.far = CAM.far;
  // 偏轴投影，保持近林、中景和后壁同比放大。
  const h = 768 / ASPECT;
  cam.setViewOffset(768, h, -interpolate(track, t, 2), -interpolate(track, t, 3), 768, h);
}

export function viewCamera(t = MATCH) {
  const cam = new THREE.PerspectiveCamera(CAM.fov, ASPECT, CAM.near, CAM.far);
  frameCamera(t, cam);
  cam.updateMatrixWorld(true);
  return cam;
}
