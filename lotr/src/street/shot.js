// 街道镜头：时间线、马的行进（里程与速度）、机位。马和骑手本身在 horse.js。
// 一切是时间 t 的纯函数（无状态）：demo.still 跳到任意一秒画出来的都一样。镜头的平滑也是闭式的
// （在 t 附近取若干时刻的值做固定权重的加权平均），不用"上一帧的值"。
//
// 镜头（对照 .cache/reference/street-ref-1/2/3.png）：机位架在 V 字的尖上（跟着转弯向前探出），
// 马从 A 段远处正对镜头跑上来 → 在镜头下方的小空场上向画面左侧急转 → 沿 B 段背对镜头跑向城门、穿过去。
// 镜头的高度从 6.1 米连续降到 0.86 米（"下沉"），俯仰先跟着马越来越往下看、马远去时抬起到略仰（"抬起"），
// 左摇贯穿始终（约 60 度）；三者同时、连续地变化，马穿过城门时一起软着陆，之后完全静止。
import * as THREE from 'three';

/**
 * 时间线（秒）。
 *   0           马在 A 段远处（离过弯顶点 42 米），全速（V1）正对镜头跑来
 *   SLOW0–SLOW1 收速到过弯的速度 V2（速度曲线是五次多项式，加速度连续）
 *   SLOW1–FAST0 过弯（弯道 |l| < LH ≈ 9 米 全在这一段里）
 *   FAST0–FAST1 出弯加速回 V1，沿 B 段背对镜头上坡
 *   GATE        马头进城门的时刻（约）；镜头的所有运动在 STILL 软着陆完毕，之后完全静止
 *   DURATION    结束（马穿过城门后再停留不到 1 秒）
 * 参考图对应的时刻：REF1（图 1：马在 A 段远处）、REF2（图 2：马在镜头下方转弯）、REF3（图 3：马沿 B 段远去）。
 */
export const T = {
  L0: -42, V1: 11.5, V2: 8.0,
  SLOW0: 1.9, SLOW1: 2.7, FAST0: 3.9, FAST1: 4.7,
  GATE: 6.75, STILL: 7.0, DURATION: 7.7,
  REF1: 1.0, REF2: 3.7, REF3: 5.2,
};

// ---------------------------------------------------------------- 马的里程
const clamp01 = (u) => Math.min(1, Math.max(0, u));
const s5 = (u) => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const I5 = (u) => { u = clamp01(u); return u * u * u * u * (u * (u - 3) + 2.5); };   // ∫₀ᵘ s5
/** 减速的程度 0..1（过弯时为 1） */
const slowW = (t) => s5((t - T.SLOW0) / (T.SLOW1 - T.SLOW0)) - s5((t - T.FAST0) / (T.FAST1 - T.FAST0));
/** ∫₀ᵗ slowW */
function slowI(t) {
  const a = T.SLOW1 - T.SLOW0, b = T.FAST1 - T.FAST0;
  const up = t <= T.SLOW0 ? 0 : a * I5((t - T.SLOW0) / a) + Math.max(0, t - T.SLOW1);
  const dn = t <= T.FAST0 ? 0 : b * I5((t - T.FAST0) / b) + Math.max(0, t - T.FAST1);
  return up - dn;
}
/** 第 t 秒马走到路线的哪里（弧长 l，米；0 在过弯顶点）、速度（米/秒）。 */
export const horseL = (t) => T.L0 + T.V1 * t - (T.V1 - T.V2) * slowI(t);
export const horseV = (t) => T.V1 - (T.V1 - T.V2) * slowW(t);

// ---------------------------------------------------------------- 机位
/**
 * 机位的常量。EYE：平面位置（V 字的尖，略靠小空场一侧）。高度 H0 → H1（离脚下路面），在 DOWN0..DOWN1 之间用 ease5 下沉。
 * 朝向：看向"马前方 LEAD 米、离地 AIM_Y 米"的点，方向在 ±2.5σ 的时间窗里做高斯加权平均（σ = SMOOTH 秒），
 * 于是摇镜头对马略有滞后 / 超前，转得最快的那一段也是圆的；从 TURN0 起再用 ease5 渐渐转向城门方向的定点 END_LOOK，
 * 在 STILL 时完全转过去、停住。视角 FOV（竖直）转弯时略微放宽。
 */
export const CAM = {
  EYE: [-1.35, 6.65], H0: 6.1, H1: 0.86, DOWN0: 1.6, DOWN1: 6.2,
  LEAD: 1.5, AIM_Y: 1.45, SMOOTH: 0.30,
  TURN0: 4.15, END_U: 31, END_V: 1.05, END_Y: 6.20,
  FOV: 24,
};
const ease5 = (a, b, t) => s5((t - a) / (b - a));

/**
 * 第 t 秒的机位：{ eye: Vector3, look: Vector3（视线上的一点）, fov }。set 是 buildSet() 的返回值。
 */
export function camera(t, set, out = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: CAM.FOV }) {
  const ex = CAM.EYE[0], ez = CAM.EYE[1] - 2.34 * ease5(4.5, 6.65, t);
  const ey = set.roadY(ex, ez) + CAM.H0 + (CAM.H1 - CAM.H0) * ease5(CAM.DOWN0, CAM.DOWN1, t);
  // 跟马：在 t 附近取 13 个时刻，各自"从镜头指向马前方那一点"的单位向量，高斯加权平均（各时刻的眼睛高度也按那一刻算）
  let dx = 0, dy = 0, dz = 0;
  for (let k = -6; k <= 6; k++) {
    const tk = Math.min(t, CAM_T_HOLD) + k * CAM.SMOOTH * 0.4, w = Math.exp(-0.5 * (k * 0.4) ** 2);
    const p = set.path(horseL(tk) + CAM.LEAD);
    const eyk = set.roadY(ex, ez) + CAM.H0 + (CAM.H1 - CAM.H0) * ease5(CAM.DOWN0, CAM.DOWN1, tk);
    const vx = p.x - ex, vy = p.y + CAM.AIM_Y - eyk, vz = p.z - ez, n = Math.hypot(vx, vy, vz);
    dx += w * vx / n; dy += w * vy / n; dz += w * vz / n;
  }
  let n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
  // 转向城门方向的定点
  const [gx, gz] = set.streetPt('B', CAM.END_U, CAM.END_V), gy = set.roadY(gx, gz) + CAM.END_Y;
  let fx = gx - ex, fy = gy - ey, fz = gz - ez; n = Math.hypot(fx, fy, fz); fx /= n; fy /= n; fz /= n;
  const k = ease5(CAM.TURN0, T.STILL, t);
  dx += (fx - dx) * k; dy += (fy - dy) * k; dz += (fz - dz) * k;
  out.fov = CAM.FOV + 8.5 * ease5(1.55, 3.45, t);
  out.eye.set(ex, ey, ez);
  out.look.set(ex + dx * 10, ey + dy * 10, ez + dz * 10);
  return out;
}
// 跟马的平均窗口在 STILL 之后不再往前走（之后 k = 1，跟马的部分本来也不起作用了，这样只是让函数在结尾处严格不变）
const CAM_T_HOLD = T.STILL;
