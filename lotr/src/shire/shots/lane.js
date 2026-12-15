// 镜头一（成片 0 – CUT1）：跟在马车后面的低机位，马车沿东南坡的土路往村里走远，镜头升起、慢慢跟进，
// 越过路边的草坡和石墙露出对面整面山坡上的洞府和坡顶的树（电影里马车走在两道草坡夹着的小路上、镜头升起看见山坡上的洞府那一个镜头）。
// 机位只慢慢跟一点：马车往前走、镜头往上走，马车在画面里越来越小、越来越靠下（"送它进村"）。
import { ease, lerp, mix3, drift } from './ease.js';
import { SHOTS, BEATS } from './timeline.js';

const S = SHOTS[0], LEN = S.to - S.from, B = BEATS.lane;

export function makeLane(world) {
  const { land, plan } = world, gy = land.groundY, P = {};
  const distance = u => plan.lStart + 1.9*(S.clock+u-30);
  // 马车在镜头开始时所在的路段：机位放在它身后 11.2 米、离地 .85 米（低于路边的草坡）
  land.lanePoint(distance(0), P);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  const e0 = [P.x - fx * 11.2, 0, P.z - fz * 11.2]; e0[1] = gy(e0[0], e0[2]) + .85;
  const l0 = [P.x + fx * 30, 0, P.z + fz * 30]; l0[1] = gy(l0[0], l0[2]) + 2.2;
  // 升起后的机位：沿路往前跟 F 米（比马车慢得多）、往左（西南）让开 0.62 米，离地 H 米，看向对面山坡的洞府群（视线压低一点，马车留在画面下方）
  const F = 2.4, H = 4.04;
  const e1 = [e0[0] + fx * F + fz * .62, 0, e0[2] + fz * F - fx * .62]; e1[1] = gy(e1[0], e1[2]) + H;
  const l1 = [-18, 12, -38];
  const yawOf = (e, l) => Math.atan2(l[0] - e[0], l[2] - e[2]), pitchOf = (e, l) => Math.atan2(l[1] - e[1], Math.hypot(l[0] - e[0], l[2] - e[2]));
  const C = {};
  const pose = (u) => {
    const k = ease(B.rise - S.from, B.settle - S.from, u);   // 升降：0.8 秒起，6.4 秒收住
    const kl = ease(B.rise - S.from - 0.4, B.settle - S.from + 0.4, u);   // 视线略早起、略晚收
    const eye = mix3(e0, e1, k), fov = lerp(24, 25.5, ease(0, LEN, u));
    eye[1] += drift(u, 0.025);
    // 横向：从顺着路看 → 转向对面山坡的洞府群；俯仰：始终把马车放在画面下部（NDC y 从 −0.25 慢慢落到 −0.66），镜头升起时自然往下压
    land.lanePoint(distance(u), C);
    const cart = [C.x, C.y + 1.2, C.z], tv = Math.tan(fov * Math.PI / 360);
    const yaw = lerp(yawOf(eye, l0), yawOf(eye, l1), kl) + drift(u, 0.002, 1.3);
    const pitch = pitchOf(eye, cart) + Math.atan(lerp(0.25, 0.66, kl) * tv) + drift(u, 0.001, 2.6);
    const look = [eye[0] + Math.sin(yaw) * Math.cos(pitch) * 50, eye[1] + Math.sin(pitch) * 50, eye[2] + Math.cos(yaw) * Math.cos(pitch) * 50];
    return { eye, look, fov, near: 0.25, focus: 10 + u * 1.4, aperture: .0025, shadow: [105,25,105], sun:[-.31,.55,-.83] };
  };
  return { LEN, pose };
}
