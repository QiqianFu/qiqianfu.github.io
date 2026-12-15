// 骑手沿路线的行进：第 t 秒走到了哪（里程 s，米）、多快（v，米/秒）、奔跑循环的相位、奔跑的程度。
// 全部是 t 的函数，没有状态。main.js 把返回的对象原样交给 rider.pose 的最后一个参数，
// 所以这里可以添加字段给 rider.js 用，不需要改 main.js。
//
// 步态相位 Φ（展开、不取模）：奔跑时 Φ = s / STRIDE；勒马时步频只降一点、步幅越收越短（Φ 不再等于 s / STRIDE），
// 并且安排成右后蹄最后一次落地时 Φ 正好是"整数 + LAST"：两只后蹄在那一刻踩定，之后 Φ 几乎不再走（前身扬起由 rider.js 编排）。
// 腿 i 在 Φ + LEG_PHASE[i] 越过整数时落地（声音按这个敲马蹄）。
import { T } from './timeline.js';

export const SPEED = 16, STRIDE = 6.4;
/** 勒马后停住的里程（坡顶是 600）。构图按它定的，不要改。 */
export const S_HALT = 604;
/** 四条腿的相位偏移，顺序左后、右后、左前、右前。落地顺序：左后（Φ≡0）、右后（0.14）、左前（0.36）、右前（0.50），然后腾空。 */
export const LEG_PHASE = [0.00, 0.86, 0.64, 0.50];
/** 每条腿一个周期里着地的比例（奔跑的支撑期）。 */
export const DUTY = 0.16;

const RATE = SPEED / STRIDE;                      // 全速时每秒的步态周期数
const LAST = 1 - LEG_PHASE[1];                    // 右后蹄落地时 Φ 的小数部分
const sm = (u) => u * u * (3 - 2 * u);
const G = (u) => u * u * u - u * u * u * u / 2;   // ∫ sm
const F = (u) => u - G(u);                        // ∫ (1 - sm)：减速段的里程（F(1) = 1/2，与旧的匀减速一样长）

/** 勒马的计划：由时间线推出来，模块载入时算一次。 */
export const GAIT = (() => {
  const B = T.HALT - T.SLOW;
  const sSlow = S_HALT - SPEED * B * F(1);
  const s0 = sSlow - SPEED * (T.SLOW - T.CUT);           // 第二个镜头起点的里程（由减速段的积分倒推）
  const phiSlow = sSlow / STRIDE;
  const tHP = T.HALT - Math.min(0.45, 0.2 * B), uHP = (tHP - T.SLOW) / B;   // 两只后蹄踩定（右后蹄落地）的时刻
  const cyc = (a) => RATE * B * (uHP - a * G(uHP));
  // 步频降低约三成（alpha），取整数个周期使得 tHP 那一刻右后蹄正好落地
  const K = Math.round(phiSlow + cyc(0.33) - LAST);
  const alpha = (uHP - (K + LAST - phiSlow) / (RATE * B)) / G(uHP);
  const phiEnd = K + LAST, rateHP = RATE * (1 - alpha * sm(uHP));
  const settle = 0.06, tau = settle / rateHP;            // tHP 之后 Φ 再平滑地走 0.06 就停
  return { B, s0, sSlow, phiSlow, tHP, uHP, K, alpha, phiEnd, rateHP, tau, settle };
})();

function sAt(t) {
  const g = GAIT;
  if (t < T.CUT) return SPEED * t;
  if (t < T.SLOW) return g.s0 + SPEED * (t - T.CUT);
  if (t < T.HALT) return g.sSlow + SPEED * g.B * F((t - T.SLOW) / g.B);
  return S_HALT;
}
function vAt(t) {
  if (t < T.SLOW) return SPEED;
  if (t < T.HALT) return SPEED * (1 - sm((t - T.SLOW) / GAIT.B));
  return 0;
}
function phiAt(t) {
  const g = GAIT;
  if (t < T.SLOW) return sAt(t) / STRIDE;
  if (t < g.tHP) { const u = (t - T.SLOW) / g.B; return g.phiSlow + RATE * g.B * (u - g.alpha * G(u)); }
  return g.phiEnd + g.rateHP * g.tau * (1 - Math.exp(-(t - g.tHP) / g.tau));
}
function rateAt(t) {
  const g = GAIT;
  if (t < T.SLOW) return RATE;
  if (t < g.tHP) return RATE * (1 - g.alpha * sm((t - T.SLOW) / g.B));
  return g.rateHP * Math.exp(-(t - g.tHP) / g.tau);
}

/** 第二个镜头里，步态相位 Φ 到达给定值的时刻（Φ 在这一段单调）。 */
export function gaitTime(phi) {
  const g = GAIT;
  if (phi <= g.phiSlow) return T.CUT + (phi * STRIDE - g.s0) / SPEED;
  if (phi <= g.phiEnd) {
    let a = T.SLOW, b = g.tHP;
    for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (phiAt(m) < phi) a = m; else b = m; }
    return (a + b) / 2;
  }
  const q = 1 - (phi - g.phiEnd) / (g.rateHP * g.tau);
  return q > 1e-9 ? g.tHP - g.tau * Math.log(q) : T.HALT + 10;
}
/** 步态相位为 Φ 时马走到的里程。奔跑段 s = Φ·STRIDE（两个镜头都成立），勒马段按时间反查。 */
export function sAtGait(phi) {
  return phi <= GAIT.phiSlow ? phi * STRIDE : sAt(gaitTime(phi));
}

/** 第一个镜头从 0 起跑；第二个镜头的起点倒推出来，使他正好在 T.HALT 停在 S_HALT。 */
export function ride(t) {
  const s = sAt(t), v = vAt(t), gait = phiAt(t);
  // phase、gallop 的含义不变；gait 是展开的步态相位，rate 是它每秒走多少（勒马时不再等于 v / STRIDE）
  return { s, v, phase: ((gait % 1) + 1) % 1, gallop: v / SPEED, gait, rate: rateAt(t) };
}
