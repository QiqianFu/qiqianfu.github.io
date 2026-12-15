// 沿路径行走的通用步态（与场景无关）：给一条路（平面上的折线）、"t 时刻走到路上哪儿"（弧长随时间的函数）、身材和步态参数，
// 算出每一刻根的位置和朝向、两只脚的落点（支撑时前脚掌钉死在地上不滑，摆动时沿弧线挪到下一个落点）、拄杖的杖尖落点，
// 再按这些摆出 ../people.js 的姿势（骨盆的起伏、侧移、扭转和侧倾，肩反着转，手臂反着摆，下坡时屈膝、重心靠后、步子变短）。
//
// 做法：载入时把 [t0, t1] 这一段按 1/60 秒的步长演一遍——速度 → 步长（随速度、腿长、坡度变）→ 步频 → 累计的步相位 φ，
// 每过一个整数 φ 就是一只脚着地（偶数左脚、奇数右脚），落点取"这只脚支撑到一半时身体在哪"（那时脚正好在髋下）。
// 之后 at(t) 只查表插值：同一个 t 永远是同一个姿势（t 的纯函数），可以随意跳着看。
//
// 用法（见 arrival/figures.js）：
//   const route = polyRoute(LAYOUT.path);                                     // 折线 → 可以按弧长查点和方向的路
//   const W = makeWalk({ route, sAt: (t) => …, span: [-1, 13], off: 0.1, ground: height, rig, gait: { … }, stick: { … } });
//   const G = W.at(t);                                                        // 这一刻的步态（世界坐标）
//   const pose = walkPose(rig, G, { … }, pose);                                // 摆成 people.js 的姿势，交给 PP.solve / batch.pose
// 坐标：米，y 向上。人自身的坐标同 people.js：脸朝 +z，左手侧是 +x；yaw 向左转为正：人的 +z 转到世界的 (sin yaw, 0, cos yaw)。
import * as PP from '../people.js';

const D = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const mj = (x) => { const t = clamp(x, 0, 1); return t * t * t * (10 - 15 * t + 6 * t * t); };   // 最小加加速度的过渡
const frac = (x) => x - Math.floor(x);
const wrapPi = (a) => { a %= 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };

/**
 * 折线 → 路。pts：[[x, y, z], …]（或 [[x, z], …]），只用平面位置。smooth：拐角处按这么长（米）抹圆（位置偏离折线不超过几厘米）。
 * 返回 { len, S（各点的弧长）, at(s, off, out) → { x, z, hx, hz }（弧长 s 处、往 +s 方向看左手侧 off 米的点，和 +s 方向的单位向量） }。
 * s 超出 [0, len] 时按两端那一段的方向外推。
 */
export function polyRoute(pts, { smooth = 0.6 } = {}) {
  const P = pts.map((p) => (p.length > 2 ? [p[0], p[2]] : [p[0], p[1]])), S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const len = S[S.length - 1], n = P.length;
  const raw = (s, o) => {
    let i = 0;
    if (s >= len) i = n - 2; else if (s > 0) while (i + 2 < n && S[i + 1] < s) i++;
    const q = (s - S[i]) / (S[i + 1] - S[i] || 1);
    o[0] = P[i][0] + (P[i + 1][0] - P[i][0]) * q; o[1] = P[i][1] + (P[i + 1][1] - P[i][1]) * q;
    return o;
  };
  const W = [1, 2, 3, 2, 1], tmp = [0, 0];
  const pos = (s, o) => {   // 三角权重的滑动平均：拐角抹圆，直段不变
    let x = 0, z = 0, w = 0;
    for (let k = 0; k < 5; k++) { raw(s + (k - 2) * smooth / 2, tmp); x += W[k] * tmp[0]; z += W[k] * tmp[1]; w += W[k]; }
    o[0] = x / w; o[1] = z / w; return o;
  };
  const a = [0, 0], b = [0, 0], c = [0, 0];
  const at = (s, off = 0, out = {}) => {
    pos(s, c); pos(s - 0.35, a); pos(s + 0.35, b);
    let hx = b[0] - a[0], hz = b[1] - a[1]; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
    out.x = c[0] + hz * off; out.z = c[1] - hx * off; out.hx = hx; out.hz = hz;   // 往 +s 看的左手侧 = (hz, −hx)
    return out;
  };
  return { len, S, at };
}

/**
 * 一个人沿路走。o：
 *   route        polyRoute 的返回值
 *   sAt(t)       t 时刻在路上的弧长（米），随 t 单调（增或减都行，方向自动判断）；速度就是它的导数
 *   span         [t0, t1]：要用到的时间段（前后各自动多算 2 秒）
 *   off          离路中线的侧向距离（米，正 = 行进方向的左手侧）
 *   ground(x, z) 地面高度（世界坐标）
 *   rig          people.js 的骨架（用腿长、髋宽、脚长）
 *   gait         { step（步长的倍数，1 = 按腿长和速度算的常规步长）, width（两脚横距的倍数）, duty（支撑占一个步态周期的比例，0.6–0.66）,
 *                  lift（摆动时抬脚，腿长的倍数）, toe（脚尖外撇，度）, land（着地时脚尖翘起，度）, push（蹬地时脚跟抬起，度）,
 *                  down（下坡时步子缩短的程度）, phase（起始的步相位：错开各人的步子）, minRate / maxRate（步频的下限 / 上限，步 / 秒） }
 *   stick        拄杖：{ hand: 1 | -1（哪只手）, reach（杖尖落在根前方多少米）, out（落在手那一侧多远）, duty（杖尖着地占周期的比例）, lift }
 *                杖尖在对侧脚着地时落下（右手拄杖 → 左脚着地时），支撑一阵再提起往前挪。不给就没有。
 * 返回 { at(t) → 步态 G, rate(t)（步频）, steps（落脚表）, legLen }。G（世界坐标，at 每次返回同一个对象，要留着就拷贝）：
 *   { t, s, v（速度，米 / 秒）, x, y（根下的地面）, z, yaw, grade（沿行进方向的坡度：下坡为负）, phi（步相位）, cyc（步态周期 0..1，0 = 左脚着地）,
 *     feet: { 1: 左, -1: 右 }，每只 { x, y（脚下地面）, z（前脚掌）, yaw, heel（脚跟抬起的角度，含坡度）, lift（离地）, w（承重 0..1） },
 *     stick: { x, y, z（杖尖）, w（着地 0..1） } 或 null }
 */
export function makeWalk(o) {
  const { route, sAt, ground, rig } = o, off = o.off || 0;
  const g = { step: 1, width: 1, duty: 0.62, lift: 0.075, toe: 6, land: 12, push: 22, down: 0.5, phase: 0, minRate: 0.8, maxRate: 2.6, ...(o.gait || {}) };
  const legLen = rig.th + rig.cf, ball = Math.abs(rig.J[PP.leg(1)[3]][2] - rig.J[PP.leg(1)[2]][2]), heelL = ball + 0.42 * rig.P.foot;
  const halfW = (Math.abs(rig.J[PP.leg(1)[0]][0]) * 0.8 + 0.02) * g.width;
  const t0 = o.span[0] - 2, t1 = o.span[1] + 2, dt = 1 / 60, N = Math.ceil((t1 - t0) / dt) + 1;
  const dir = Math.sign(sAt(o.span[0]) - sAt(o.span[1])) || 1;   // 往 −s 走 → 1
  // ---- 根的轨迹：每个采样点 [s, x, z, yaw, y, v, grade, phi]
  const TS = new Float64Array(N * 8), q = {};
  let prevYaw = 0;
  for (let k = 0; k < N; k++) {
    const t = t0 + k * dt, s = sAt(t);
    route.at(s, -dir * off, q);   // 往 −s 走（dir = 1）：行进方向的左手侧是往 +s 看的右手侧，所以侧距取反
    const hx = -dir * q.hx, hz = -dir * q.hz;
    let yaw = Math.atan2(hx, hz); if (k) yaw = prevYaw + wrapPi(yaw - prevYaw); prevYaw = yaw;
    const y = ground(q.x, q.z), e = 0.45, ga = ground(q.x + hx * e, q.z + hz * e), gb = ground(q.x - hx * e, q.z - hz * e);
    const b = k * 8; TS[b] = s; TS[b + 1] = q.x; TS[b + 2] = q.z; TS[b + 3] = yaw; TS[b + 4] = y; TS[b + 6] = (ga - gb) / (2 * e);
  }
  // 速度（中心差分）、步长、步频、步相位
  const stepLen = (v, gr) => legLen * g.step * clamp(1.1 * Math.sqrt(Math.max(0, v) / Math.sqrt(9.81 * legLen)), 0.32, 0.95) * (1 - g.down * clamp(-gr, 0, 0.45));
  let phi = g.phase;
  for (let k = 0; k < N; k++) {
    const a = Math.max(0, k - 1), b = Math.min(N - 1, k + 1), v = Math.abs(TS[b * 8] - TS[a * 8]) / ((b - a) * dt);
    TS[k * 8 + 5] = v;
  }
  for (let k = 0; k < N; k++) {
    TS[k * 8 + 7] = phi;
    const v = TS[k * 8 + 5], L = stepLen(v, TS[k * 8 + 6]);
    phi += clamp(v / Math.max(0.05, L), g.minRate, g.maxRate * (1 + 0.6 * clamp(-TS[k * 8 + 6], 0, 0.6))) * dt;   // 步频封顶（陡下坡可以碎一点）：再快就把步子迈大
  }
  // 线性插值查表
  const idx = (t) => { const u = clamp((t - t0) / dt, 0, N - 1.0001), i = Math.floor(u); return [i, u - i]; };
  const lerpCol = (t, c) => { const [i, f] = idx(t); return TS[i * 8 + c] + (TS[(i + 1) * 8 + c] - TS[i * 8 + c]) * f; };
  const tOfPhi = (p) => {   // φ 单调增：二分
    let lo = 0, hi = N - 1;
    if (p <= TS[7]) return t0; if (p >= TS[(N - 1) * 8 + 7]) return t0 + (N - 1) * dt;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TS[m * 8 + 7] <= p) lo = m; else hi = m; }
    const a = TS[lo * 8 + 7], b = TS[hi * 8 + 7];
    return t0 + (lo + (p - a) / (b - a || 1)) * dt;
  };
  const rootAt = (t, r = {}) => {
    r.s = lerpCol(t, 0); r.x = lerpCol(t, 1); r.z = lerpCol(t, 2); r.yaw = lerpCol(t, 3); r.y = lerpCol(t, 4); r.v = lerpCol(t, 5); r.grade = lerpCol(t, 6); r.phi = lerpCol(t, 7);
    return r;
  };
  // ---- 落脚表：第 n 步（偶数左脚、奇数右脚）在 φ = n 着地，φ = n + 2·duty 离地；落点 = φ = n + duty（支撑到一半）时根的位置往外让半个横距
  const dutyS = 2 * g.duty, steps = { 1: [], [-1]: [] }, r = {};
  const n0 = Math.floor(TS[7]) - 2, n1 = Math.ceil(TS[(N - 1) * 8 + 7]) + 2;
  for (let n = n0; n <= n1; n++) {
    const side = (n & 1) ? -1 : 1, tl = tOfPhi(n), tm = tOfPhi(n + g.duty), tu = tOfPhi(n + dutyS);
    rootAt(tm, r);
    const lx = Math.cos(r.yaw), lz = -Math.sin(r.yaw), fy = r.yaw + side * g.toe * D;
    const ax = r.x + lx * side * halfW, az = r.z + lz * side * halfW;
    const bx = ax + Math.sin(fy) * ball, bz = az + Math.cos(fy) * ball;
    const by = ground(bx, bz), hy = ground(bx - Math.sin(fy) * heelL, bz - Math.cos(fy) * heelL);
    const slope = clamp(Math.atan2(hy - by, heelL), -0.5, 0.5);   // 顺着脚的坡：脚跟那头高（下坡）为正 = 脚放平时脚跟"抬起"的角度
    const down = clamp(-r.grade, 0, 0.6);
    steps[side].push({ n, side, tl, tu, x: bx, z: bz, y: by, yaw: fy, slope, land: g.land * D * (1 - 1.4 * down), push: g.push * D * (1 - 0.6 * down) });
  }
  const st = { 1: {}, [-1]: {} };
  const footAt = (side, t, F) => {
    const L = steps[side];
    let i = 0; while (i + 1 < L.length && L[i + 1].tl <= t) i++;
    const P = L[i], Q = L[Math.min(L.length - 1, i + 1)];
    if (t < P.tu || P === Q) {
      // 支撑：脚跟先着地（脚尖翘起），绕脚跟放平；最后一段绕前脚掌抬起脚跟（蹬地）
      const tau = t - P.tl, sd = Math.max(0.2, P.tu - P.tl), a = -P.land * (1 - ss(tau / (0.2 * sd)));
      const back = heelL * (1 - Math.cos(a));
      F.x = P.x - Math.sin(P.yaw) * back; F.z = P.z - Math.cos(P.yaw) * back; F.yaw = P.yaw; F.y = P.y;
      F.lift = -heelL * Math.sin(a); F.heel = P.slope + a;
      const hoS = P.tu - 0.38 * sd;
      if (t > hoS) { const k = ss((t - hoS) / (0.38 * sd)); F.heel = P.slope + P.push * k * (0.6 + 0.4 * k); F.lift = 0; }
      F.w = Math.min(ss(tau / (0.16 * sd)), ss((P.tu - t) / (0.22 * sd)));
    } else {
      // 摆动：前脚掌沿弧线挪过去，脚的仰俯从蹬地的抬起变成落地的翘起；抬脚的高度另外保证不低于沿途的地面
      const qn = clamp((t - P.tu) / Math.max(0.05, Q.tl - P.tu), 0, 1), h = mj(qn), a1 = -Q.land;
      const back = heelL * (1 - Math.cos(a1)), ex = Q.x - Math.sin(Q.yaw) * back, ez = Q.z - Math.cos(Q.yaw) * back;
      F.x = P.x + (ex - P.x) * h; F.z = P.z + (ez - P.z) * h; F.yaw = P.yaw + wrapPi(Q.yaw - P.yaw) * h;
      const yl = P.y + (Q.y - P.y) * h, yg = ground(F.x, F.z);
      F.y = Math.max(yl, yg - 0.01);
      F.heel = (P.slope + P.push) * (1 - ss(qn / 0.55)) + (Q.slope + a1) * ss((qn - 0.3) / 0.7);
      F.lift = g.lift * legLen * Math.pow(Math.sin(Math.PI * Math.min(1, qn * 1.06)), 0.8) + (-heelL * Math.sin(a1)) * ss((qn - 0.5) / 0.5);
      F.w = 0;
    }
    return F;
  };
  // ---- 杖尖：对侧脚着地时落下，落在根的前方、手那一侧；支撑 duty 个周期，再提起往前挪
  let sticks = null;
  const sk = o.stick ? { reach: 0.55, out: 0.32, duty: 0.5, lift: 0.10, ...o.stick } : null;
  if (sk) {
    sticks = [];
    for (const P of steps[-sk.hand]) {
      rootAt(P.tl, r);
      const lx = Math.cos(r.yaw), lz = -Math.sin(r.yaw), fx = Math.sin(r.yaw), fz = Math.cos(r.yaw);
      const x = r.x + fx * sk.reach + lx * sk.hand * sk.out, z = r.z + fz * sk.reach + lz * sk.hand * sk.out;
      sticks.push({ tl: P.tl, tu: tOfPhi(P.n + 2 * sk.duty), x, z, y: ground(x, z) });
    }
  }
  const S = {};
  const stickAt = (t) => {
    let i = 0; while (i + 1 < sticks.length && sticks[i + 1].tl <= t) i++;
    const P = sticks[i], Q = sticks[Math.min(sticks.length - 1, i + 1)];
    if (t < P.tu || P === Q) { S.x = P.x; S.y = P.y; S.z = P.z; S.w = 1; return S; }
    const qn = clamp((t - P.tu) / Math.max(0.05, Q.tl - P.tu), 0, 1), h = mj(qn);
    S.x = P.x + (Q.x - P.x) * h; S.z = P.z + (Q.z - P.z) * h;
    S.y = Math.max(P.y + (Q.y - P.y) * h, ground(S.x, S.z)) + sk.lift * Math.sin(Math.PI * qn); S.w = 0;
    return S;
  };
  const G = { feet: { 1: st[1], [-1]: st[-1] }, stick: null };
  const at = (t) => {
    rootAt(t, G); G.t = t;
    G.cyc = frac(G.phi / 2);
    footAt(1, t, st[1]); footAt(-1, t, st[-1]);
    G.stick = sticks ? stickAt(t) : null;
    return G;
  };
  const rate = (t) => { const a = lerpCol(t - 0.01, 7), b = lerpCol(t + 0.01, 7); return (b - a) / 0.02; };
  return { at, rate, steps, legLen, halfW, rootAt: (t) => rootAt(t, {}) };
}

/**
 * 把步态 G 摆成 people.js 的姿势（写进 pose 并返回它；pose 可以是上一次的同一个对象）。o 的各项都可省略：
 *   bob        骨盆上下起伏（腿长的倍数，单脚支撑的中点最高、双脚着地时最低）     sway  骨盆往承重脚那边挪（米）
 *   hipYaw     骨盆随跨步扭转（度）    hipRoll  摆动腿那侧的髋落下（度）    chestYaw  肩反着转（度）
 *   crouch     平地上屈膝让骨盆放低多少（腿长的倍数）；下坡另按坡度再低（downCrouch）
 *   lean       上身前倾（度）；下坡时按坡度往后仰（downLean，度 / 100% 坡度）
 *   swing      手臂前后摆（弧度级的量，0.3 左右）、armOut 外展、bend 肘弯；armL / armR 给了就不摆这只（people.js 的手臂姿势）
 *   look       [yaw, pitch]：头（和一点肩）转向哪（弧度，相对身体）；headDown 平时低头看路多少（弧度）
 *   held       { hand, grip, toward, space, pole }：拄着的杖（G.stick 是杖尖）；或 carry: { base: [x, y, z]（人自身坐标）, swing } 扛着 / 提着的东西
 *   breath     0..1；cloth  下摆、斗篷随步子甩的幅度（倍数）
 */
export function walkPose(rig, G, o = {}, pose = null) {
  const J = rig.J, legLen = rig.th + rig.cf, c = G.cyc, w2 = 2 * Math.PI * c, down = clamp(-G.grade, 0, 0.6), vN = clamp(G.v / Math.sqrt(9.81 * legLen) / 0.3, 0.3, 1.6);
  if (!pose) pose = {
    root: { pos: [0, 0, 0], yaw: 0 }, pelvis: { d: [0, 0, 0], rot: [0, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], skirt: [0, 0, 0], cloak: [0, 0, 0], beard: [0, 0, 0],
    armL: null, armR: null, footL: { p: [0, 0], y: 0, yaw: 0, heel: 0, lift: 0 }, footR: { p: [0, 0], y: 0, yaw: 0, heel: 0, lift: 0 }, breath: 0, prop: null,
  };
  const cy = Math.cos(G.yaw), sy = Math.sin(G.yaw);
  pose.root.pos[0] = G.x; pose.root.pos[1] = G.y; pose.root.pos[2] = G.z; pose.root.yaw = G.yaw;
  // ---- 脚：世界 → 人自身坐标
  let yW = 0, wS = 0, yMin = 1e9;
  for (const s of [1, -1]) {
    const f = G.feet[s], F = s > 0 ? pose.footL : pose.footR, dx = f.x - G.x, dz = f.z - G.z;
    F.p[0] = dx * cy - dz * sy; F.p[1] = dx * sy + dz * cy; F.y = f.y - G.y; F.lift = f.lift; F.heel = f.heel; F.yaw = wrapPi(f.yaw - G.yaw);
    const w = 0.05 + f.w; yW += w * F.y; wS += w; if (F.y < yMin) yMin = F.y;
  }
  // ---- 骨盆：高度跟着承重的脚（低的那只多算一点）；单脚支撑的中点最高；下坡屈膝放低、往后坐一点
  const bob = (o.bob ?? 0.022) * legLen * (0.6 + 0.4 * vN) * (1 - 0.5 * down) * Math.cos(4 * Math.PI * (c - 0.31));
  const crouch = legLen * ((o.crouch ?? 0.03) + (o.downCrouch ?? 0.08) * down);
  const sway = (o.sway ?? 0.025) * Math.cos(w2 - 2 * Math.PI * 0.31);
  const pv = pose.pelvis;
  pv.d[0] = sway; pv.d[1] = 0.9 * yW / wS + 0.1 * yMin - crouch + bob;   // 前脚够不着时 solve 会自己再把骨盆放低 pv.d[2] = -legLen * 0.05 * down;
  const pYaw = -(o.hipYaw ?? 5) * D * Math.cos(w2) * (0.5 + 0.5 * vN), pRoll = (o.hipRoll ?? 3.5) * D * Math.cos(w2 - 2 * Math.PI * 0.31);
  pv.rot[0] = pYaw; pv.rot[1] = ((o.lean ?? 3) * 0.5 - (o.downLean ?? 14) * down * 0.4) * D; pv.rot[2] = pRoll;
  // ---- 上身：肩反着转；下坡往后仰；侧倾抵消骨盆的倾斜
  const cYaw = (o.chestYaw ?? 6) * D * Math.cos(w2 - 0.25) * (0.5 + 0.5 * vN), look = o.look || [0, 0];
  pose.spine[0] = -pYaw * 0.55 + look[0] * 0.08; pose.spine[1] = ((o.lean ?? 3) * 0.5 - (o.downLean ?? 14) * down * 0.6) * D; pose.spine[2] = -pRoll * 0.6;
  pose.chest[0] = -pYaw * 0.45 + cYaw + look[0] * 0.15; pose.chest[1] = -0.01 * (o.breath || 0); pose.chest[2] = -pRoll * 0.3;
  // ---- 头：稳住（抵消肩的扭转和起伏），再转向注视的方向；平时略低头看路
  const hd = (o.headDown ?? 0.12) + 0.25 * down;
  pose.neck[0] = (look[0] * 0.75 - cYaw) * 0.45; pose.neck[1] = (hd + look[1]) * 0.4 - pose.spine[1] * 0.5; pose.neck[2] = pRoll * 0.3;
  pose.head[0] = (look[0] * 0.75 - cYaw) * 0.55; pose.head[1] = (hd + look[1]) * 0.6; pose.head[2] = pRoll * 0.2 - look[0] * 0.06;
  // ---- 手臂：和同侧的腿反着摆（左脚在前时右臂在前），往前时肘弯得多一点
  const sw = (o.swing ?? 0.32) * (0.5 + 0.5 * vN), out = o.armOut ?? 0.14, bend = o.bend ?? 0.16;
  for (const s of [1, -1]) {
    const key = s > 0 ? 'armL' : 'armR', given = o[key];
    if (given) { pose[key] = given; continue; }
    const a = (pose['_' + key] = pose['_' + key] || { up: [0, -1, 0], fore: [0, -1, 0] });
    const f = -s * sw * Math.cos(w2 - 0.35);   // 正 = 往前
    a.up[0] = s * out; a.up[1] = -1; a.up[2] = f;
    a.fore[0] = s * out * 0.7; a.fore[1] = -1; a.fore[2] = f * 1.25 + bend + 0.6 * Math.max(0, f);
    pose[key] = a;
  }
  // ---- 拄杖 / 扛着的东西
  const h = o.held;
  if (h && G.stick && !h.carry) {
    const p = pose.prop = pose.prop || { base: [0, 0, 0], toward: h.toward, space: h.space || 'chest', grip: h.grip, arm: h.hand, pole: h.pole };
    const dx = G.stick.x - G.x, dz = G.stick.z - G.z;
    p.base[0] = dx * cy - dz * sy; p.base[1] = G.stick.y - G.y; p.base[2] = dx * sy + dz * cy;
  } else if (h && h.carry) {
    const p = pose.prop = pose.prop || { base: [0, 0, 0], toward: h.toward, space: h.space || 'chest', grip: h.grip, arm: h.hand, pole: h.pole };
    const b = h.carry.base, f = -h.hand * (h.carry.swing ?? 0.05) * Math.cos(w2 - 0.35);
    p.base[0] = b[0] + sway * 0.5; p.base[1] = b[1] + pv.d[1] + bob * 0.5; p.base[2] = b[2] + f;
  } else pose.prop = null;
  // ---- 下摆和斗篷：随骨盆扭、随跨步甩（摆动的那条腿把下摆往前带）
  const cl = o.cloth ?? 1;
  pose.skirt[0] = -pYaw * 0.6 * cl; pose.skirt[1] = (2.5 * vN - 1.5) * D * cl + 0.03 * Math.sin(w2 * 2 - 0.6) * cl; pose.skirt[2] = 2.2 * D * Math.cos(w2 - 2 * Math.PI * 0.31 - 0.7) * cl;
  pose.cloak[0] = -cYaw * 0.5 * cl; pose.cloak[1] = -(3 + 3 * vN) * D * cl - 0.6 * (pose.spine[1] + pose.chest[1]); pose.cloak[2] = 2.5 * D * Math.cos(w2 - 2.0) * cl;
  pose.beard[0] = -look[0] * 0.15; pose.beard[1] = -(hd + look[1]) * 0.3 + 0.012 * Math.cos(4 * Math.PI * c - 1.2); pose.beard[2] = 1.5 * D * Math.cos(w2 - 1.6);
  pose.breath = o.breath || 0;
  return pose;
}
