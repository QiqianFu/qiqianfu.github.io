// 街道镜头的声音事件表：马的每一次落蹄、跑动的人的每一步，各带那一刻到镜头的距离、左右方位、被城门挡住的程度。
// 画面全部是时间的纯函数，所以事件表在载入时一次算好（同样的输入 → 同样的输出），播放时不需要每帧从画面往声音传状态。
//
//   streetSoundPlan({ set, horse, crowd }) → {
//     duration,                                  街道镜头的长度（秒）
//     hoofs: [{ t, leg, dist, pan, az, occl, v }],     t 是街道镜头自己的秒数；leg 0..3 = 左后、右后、左前、右前；v 马速（米/秒）
//     steps: [{ t, who, kind, foot, dist, pan, az, occl, seed }],   who = crowd.runners 的序号；kind 'guard' | 'boy'；foot 0 左 1 右
//     ms,                                        算这张表花的毫秒数
//   }
//   horse 或 crowd 可以是 null（地址参数关掉时），对应的那一类事件就是空的。
//
// 落地时刻怎么来（都与画面用的是同一份数据，不是另外估的）：
//   马：rider.poseRoute 里腿 i 的计划在步态相位 Φ 越过 k − LEG_PHASE[i] 时从 swing 变成 plant（见 rider.js routeLegPlan）。
//       Φ(t) 是 rider.routeTables(route) 那张 1/240 秒的表（poseRoute 按它线性插值），这里在同一张表上线性反查出 Φ = k − ph 的时刻；
//       落点用 rider.routePlant（画面里蹄子钉住的那一点）。routeTables 有缓存且确定，调用它不改变画面。
//   跑动的人：crowd.js poseRunner 的步态相位 P.phase = S(t)/stride + phaseOff，people.js gaitPose 里右脚在相位越过整数时着地，
//       左脚差半个周期；S(t) 是 crowd 的 60 Hz 路程表（BAKE），同样线性反查。
// 距离与方位按 shot.js 的 camera(t)：方位角 az 是事件点相对视线的水平夹角（右为正），pan 由它映射（画面边缘约 ±0.6）。
// occl：事件点越过城门外墙面多远（0 = 还没到，1 = 穿过门洞后 7 米），声音据此更远更闷。
import * as THREE from 'three';
import { T, camera } from './shot.js';
import { BAKE } from './crowd.js';

const s01 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export function streetSoundPlan({ set, horse = null, crowd = null } = {}) {
  const t0 = performance.now(), DUR = T.DURATION;
  const cam = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 25 };
  const G = set.GATE, gdx = G.dir[0], gdz = G.dir[1], gLen = Math.hypot(gdx, gdz) || 1;
  /** 事件点 (x, y, z) 在第 t 秒相对镜头的距离、方位、遮挡。 */
  const geo = (t, x, y, z) => {
    camera(t, set, cam);
    const e = cam.eye, fx0 = cam.look.x - e.x, fz0 = cam.look.z - e.z, fn = Math.hypot(fx0, fz0) || 1, fx = fx0 / fn, fz = fz0 / fn;
    const rx = x - e.x, ry = y - e.y, rz = z - e.z, dist = Math.hypot(rx, ry, rz);
    const side = rx * -fz + rz * fx, fwd = rx * fx + rz * fz;       // 右 = (−fz, fx)
    const az = Math.atan2(side, fwd);
    const pan = 0.9 * Math.tanh(2.2 * Math.sin(az));
    const past = ((x - G.pos[0]) * gdx + (z - G.pos[2]) * gdz) / gLen;
    const occl = s01(past / (G.deep + 4));
    return { dist: +dist.toFixed(3), pan: +pan.toFixed(4), az: +az.toFixed(4), occl: +occl.toFixed(4) };
  };

  // ---------------- 马
  const hoofs = [];
  if (horse && horse.rider && horse.route) {
    const rider = horse.rider, R = horse.route, Gt = rider.routeTables(R), phi = Gt.phi, n = Gt.n;
    const phiAt = (t) => { const f = Math.min(Math.max((t - Gt.ta) / Gt.dt, 0), n - 1.001), i = f | 0, u = f - i; return phi[i] + (phi[i + 1] - phi[i]) * u; };
    const timeAt = (target) => {        // phi 单调递增：二分找 phi[i] ≤ target < phi[i+1]，再线性插值
      let lo = 0, hi = n - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (phi[m] <= target) lo = m; else hi = m; }
      return Gt.ta + (lo + (target - phi[lo]) / (phi[hi] - phi[lo])) * Gt.dt;
    };
    const p0 = phiAt(0), p1 = phiAt(DUR), LP = rider.phase;
    for (let i = 0; i < 4; i++) {
      const ph = LP[i];
      for (let k = Math.ceil(p0 + ph); k - ph <= p1; k++) {
        const td = k - ph, t = timeAt(td);
        if (t < 0 || t > DUR) continue;
        const pl = rider.routePlant(i, td, Gt, R), q = R.point(pl.a, pl.c), y = R.ground(q.x, q.z);
        hoofs.push({ t: +t.toFixed(5), leg: i, v: +R.V(t).toFixed(3), ...geo(t, q.x, y, q.z) });
      }
    }
    hoofs.sort((a, b) => a.t - b.t || a.leg - b.leg);
  }

  // ---------------- 跑动的人（6 个士兵 + 2 个少年）
  const steps = [];
  if (crowd && Array.isArray(crowd.runners)) {
    crowd.runners.forEach((pp, who) => {
      const r = pp.route, S = r.S, N = S.length, stride = pp.fig.stride.run, off = pp.phaseOff;
      const kind = pp.plan && pp.plan.kind === 'boy' ? 'boy' : 'guard';
      for (let i = 0; i + 1 < N; i++) {
        const ta = i / BAKE, tb = (i + 1) / BAKE;
        if (ta > DUR) break;
        for (const foot of [0, 1]) {
          const sh = off + (foot === 0 ? 0.5 : 0), a = S[i] / stride + sh, b = S[i + 1] / stride + sh;
          const kInt = Math.floor(b);
          if (!(b > a) || Math.floor(a) === kInt) continue;     // 这一格里没有越过整数（1/60 秒里最多越过一个）
          const w = (kInt - a) / (b - a), t = ta + (tb - ta) * w;
          if (t < 0 || t > DUR) continue;
          const x = r.X[i] + (r.X[i + 1] - r.X[i]) * w, z = r.Z[i] + (r.Z[i + 1] - r.Z[i]) * w;
          steps.push({ t: +t.toFixed(5), who, kind, foot, seed: ((pp.seed | 0) * 131 + kInt * 2 + foot) >>> 0, ...geo(t, x, set.groundY(x, z), z) });
        }
      }
    });
    steps.sort((a, b) => a.t - b.t || a.who - b.who);
  }
  return { duration: DUR, hoofs, steps, ms: +(performance.now() - t0).toFixed(1) };
}

/**
 * 校验用（不在播放路径上）：把马摆到 t 附近、每 dt 秒一次，找出腿 leg 从 swing 变成 plant 的时刻，与事件表里的时刻比较。
 * 会把马摆到别的时刻（下一帧画面会重摆）。返回 [{ t, leg, seen, diff }]，diff 以秒计。
 */
export function verifyHoofs(plan, horse, picks, dt = 1 / 960) {
  const out = [];
  for (const e of picks) {
    let prev = null, seen = null;
    for (let t = e.t - 0.05; t <= e.t + 0.05; t += dt) {
      horse.pose(t);
      const kind = horse.rider.legs[e.leg].kind;
      if (prev === 'swing' && kind === 'plant') { seen = t; break; }
      prev = kind;
    }
    out.push({ t: e.t, leg: e.leg, seen: seen === null ? null : +seen.toFixed(5), diff: seen === null ? null : +(seen - e.t).toFixed(5) });
  }
  return out;
}
