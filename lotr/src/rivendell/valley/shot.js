// 图一的镜头：山谷大全景的建立镜头。机位从对岸高处往前下方滑向幽谷、越走越慢（16 秒，放完硬切回开头；match 时机位正好在 CAM.eye）。
//
// 接口：
//   DURATION, MATCH     镜头长度、对构图的那一刻（秒）
//   BEATS               运镜的关键时刻（秒），给配乐对点
//   frameCamera(t, cam) 设好机位、朝向、视角、近远裁剪面。纯函数：只依赖 t 和 layout.js 的 CAM。
//   viewCamera(t)       新建一个已经设好的 PerspectiveCamera（植被用来剔除画框外的树，scene.js 用来投影地标）。
import * as THREE from 'three';
import { ASPECT } from '../stage.js';
import { CAM } from './layout.js';

export const DURATION = CAM.duration, MATCH = CAM.match;
const deg = Math.PI / 180;

/** 视线方向（单位向量）。 */
export function forward() {
  const p = CAM.pitch * deg, y = CAM.yaw * deg;
  return new THREE.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}

/** 运镜的关键时刻（秒）：hold 静观（几乎不动，只缓缓起步）；match 对构图；glide 推进最快；settle 明显放慢；end 停住（随后硬切回开头）。 */
export const BEATS = { hold: 0, match: MATCH, glide: 8, settle: 12.5, end: DURATION };

// 运镜：长摇臂 / 直升机式的建立镜头，"先静观、再滑进去、最后停稳"。朝向、视角始终不变（不摇），机位沿视线往前推、推进去以后再略往下沉：
//   近处两道暗坡、中景屋群和远处崖壁、瀑布之间拉出视差，画面收紧到屋群。推进量见 pushAt，
//   前 4 秒几乎不动（静观）、之后加速，中间最快，末尾停住；MATCH 时 push 恰好为 0（见 pushAt）。放完硬切回开头（这个镜头不首尾相接）。
// 约束（别改坏）：
//   1. t = 0 的机位必须和原来逐位一致（CAM.eye 沿视线后退 4 米）：植被按 viewCamera(0) 的视锥剔除画框外的树（plants.js），
//      剔除的结果一变，连 match 那一帧的树都会变（试过从更后、更高处起步，match 帧一半像素变了）。
//   2. 之后机位相对 t = 0 机位的位移（前 push + 4、下 sink）必须落在 t = 0 的视锥里（sink / (push + 4) < tan 11°），朝向、视角不变，
//      这样之后每一帧的视锥都包在 t = 0 的视锥里，看不到被剔掉的地方。SINK = 0.16 留了余量。
const PUSH_END = 196, SINK = 0.16, V_MATCH = 3;   // 末尾推进量（米）、下沉系数、MATCH 时的推进速度（米 / 秒）
/** 推进量（米，沿视线）：0 → MATCH 是 -4 + 4·(t / MATCH)³（从静止缓缓起步，MATCH 时恰好 0、速度 V_MATCH = 3·4 / MATCH）；
 *  MATCH → DURATION 是三次 Hermite（起点 0、速度 V_MATCH，终点 PUSH_END、速度 0）：中段最快（约 25 米 / 秒），末尾停住。 */
function pushAt(t) {
  if (t <= MATCH) { const x = Math.max(0, t) / MATCH; return -4 + 4 * x * x * x; }
  const h = DURATION - MATCH, s = Math.min(1, (t - MATCH) / h);
  return (s * s * s - 2 * s * s + s) * h * V_MATCH + (-2 * s * s * s + 3 * s * s) * PUSH_END;
}
const sinkAt = (p) => (p > 0 ? SINK * p * p / (p + 20) : 0);       // 推过原机位以后才开始下沉，起点处速度为 0

export function frameCamera(t, cam) {
  const f = forward();
  const eye = new THREE.Vector3(...CAM.eye);
  if (t !== MATCH) {
    const p = pushAt(t);
    eye.addScaledVector(f, p);
    const s = sinkAt(p);
    if (s > 0) eye.addScaledVector(new THREE.Vector3(0, 1, 0).sub(f.clone().multiplyScalar(f.y)).normalize(), -s);
  }
  cam.position.copy(eye);
  cam.up.set(0, 1, 0);
  cam.lookAt(eye.clone().add(f));
  cam.fov = CAM.fov; cam.near = CAM.near; cam.far = CAM.far;
}

export function viewCamera(t = MATCH) {
  const cam = new THREE.PerspectiveCamera(CAM.fov, ASPECT, CAM.near, CAM.far);
  frameCamera(t, cam);
  cam.aspect = ASPECT; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  return cam;
}
