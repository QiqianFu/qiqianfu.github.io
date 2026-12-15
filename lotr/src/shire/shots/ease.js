// 运镜用的缓动（纯函数）。
/** a → b 之间的五次缓入缓出：t ≤ a 为 0，t ≥ b 为 1，两端速度、加速度都为零。 */
export const ease = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** 手持般的细微浮动（米 / 度级别的小量）：几个不可约频率的正弦和，确定性的。 */
export const drift = (t, s = 1, ph = 0) => s * (0.6 * Math.sin(0.71 * t + ph) + 0.3 * Math.sin(1.37 * t + 2.1 + ph) + 0.1 * Math.sin(2.93 * t + 0.7 + ph));
