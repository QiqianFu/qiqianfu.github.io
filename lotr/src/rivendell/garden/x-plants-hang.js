// 垂下来的叶：石墙上的藤（ivyCurtain）和灌木外缘的垂枝（droopFrom）。只出叶片面片清单（flora.leafCards 的格式），不建网格。
// 坐标：米，y 向上。全部由种子决定（同一组参数永远长出同样的）。
//
// 接口：
//   hangStrands(starts, o)  一股股往下垂的叶串：starts = [{ p 起点, out 朝外的水平方向（单位向量）, len 长度（米） }]；
//                           o = { seed, size: [小, 大] 面片边长, step 每隔多少米一簇, per 每簇几片, tile 小枝名（不带序号）, sway 往外 / 左右摆的幅度, tint, tint2 }
//                           每股从起点先往外拱一点再往下垂（重力），越往下越细、越稀、越暗；返回 cards。
//   ivyCurtain(edge, o)     一面墙的藤：edge = { a, b 压顶外沿的两端（世界坐标）, out 墙面朝外的方向, h 墙高（压顶到地面） }；
//                           o 同上，另加 cover（0..1 盖住多少，按低频噪声留出空的墙面）、drop: [短, 长]、strands（每米几股）、jitter（每簇面片横向散开多少）、cushion（压顶上那一层团状的叶，0..1）。
//   droopFrom(pads, o)      灌木 / 小树叶团外缘的垂枝：pads 是 gnarledTree 返回的 pads；o = { seed, prob 每团多大几率垂, len: [短, 长] / 叶团半径, toward(p) 可选：返回偏好的水平方向（溪边的灌木朝水） }。
import { rng } from '../stage.js';

const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hsh = (i, k) => { let h = Math.imul(i, 374761393) + Math.imul(k, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn1 = (x, k) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hsh(i, k) + (hsh(i + 1, k) - hsh(i, k)) * u; };

export function hangStrands(starts, o = {}) {
  const R = rng(o.seed ?? 7), size = o.size || [0.18, 0.3], step = o.step ?? 0.13, per = o.per ?? 2, tile = o.tile || 'fine', sway = o.sway ?? 0.12, cards = [];
  for (const st of starts) {
    const out = nrm([st.out[0], 0, st.out[2]]), side = cross([0, 1, 0], out), n = Math.max(2, Math.round(st.len / step));
    const arch = (0.05 + 0.12 * R()) * Math.min(1, st.len), wob = R() * 6.28, lean = (R() - 0.5) * sway;
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = -st.len * t;
      // 先往外拱、再贴回来往下垂；左右轻轻摆
      const o1 = arch * Math.sin(Math.PI * Math.min(1, t * 1.4)) + 0.04, o2 = lean * t + Math.sin(wob + t * 5) * sway * 0.3 * t;
      const c = [st.p[0] + out[0] * o1 + side[0] * o2, st.p[1] + y, st.p[2] + out[2] * o1 + side[2] * o2];
      const k = Math.max(1, Math.round(per * (1 - 0.45 * t) + R() - 0.3));
      for (let j = 0; j < k; j++) {
        const s = (size[0] + (size[1] - size[0]) * R()) * (1 - 0.35 * t);
        const jw = o.jitter ?? 0.6, p = [c[0] + (R() - 0.5) * s * jw * (side[0] * 2 + out[0] * 0.5) + out[0] * R() * s * 0.3, c[1] + (R() - 0.5) * s * 0.4, c[2] + (R() - 0.5) * s * jw * (side[2] * 2 + out[2] * 0.5) + out[2] * R() * s * 0.3];
        // 面大体朝外（略朝上：受天光），面内的"上"朝下：叶串是垂下来的
        const nn = nrm([out[0] + (R() - 0.5) * 1.1, 0.35 + (R() - 0.5) * 0.8, out[2] + (R() - 0.5) * 1.1]);
        let a = [side[0] * (R() - 0.5) * 0.8, -1, side[2] * (R() - 0.5) * 0.8]; const an = a[0] * nn[0] + a[1] * nn[1] + a[2] * nn[2];
        a = nrm([a[0] - nn[0] * an, a[1] - nn[1] * an, a[2] - nn[2] * an]);
        cards.push({ p, n: nn, a, s, tile: tile + (R() < 0.5 ? 0 : 1), hue: R(), ao: (0.95 - 0.5 * t) * (st.ao ?? 1), flex: 0.5 + 0.6 * t, puff: nrm([out[0], 0.5, out[2]]),
          tint: st.tint || o.tint, tint2: st.tint2 || o.tint2, phase: st.phase ?? R() });
      }
    }
  }
  return cards;
}

export function ivyCurtain(edge, o = {}) {
  const R = rng(o.seed ?? 11), L = Math.hypot(edge.b[0] - edge.a[0], edge.b[2] - edge.a[2]), cover = o.cover ?? 0.7, drop = o.drop || [0.4, 2.0];
  const nS = Math.round(L * (o.strands ?? 5)), starts = [], cushion = [], out = nrm([edge.out[0], 0, edge.out[2]]), seedK = (o.seed ?? 11) * 3;
  const tints = o.tints || [[o.tint, o.tint2]];
  for (let i = 0; i < nS; i++) {
    const f = (i + R()) / nS, x = f * L;
    // 低频噪声：成片地盖、成片地空；盖住的地方垂得长
    const m = vn1(x / 1.6, seedK) * 0.7 + vn1(x / 0.6, seedK + 1) * 0.3;
    if (m > cover + 0.15) continue;
    const deep = Math.max(0, Math.min(1, (cover + 0.15 - m) / 0.45));
    const len = Math.min(edge.h * 0.95, drop[0] + (drop[1] - drop[0]) * deep * (0.2 + 0.8 * R() * R()) + (R() < 0.15 ? (drop[1] - drop[0]) * 0.4 : 0));
    const p = [edge.a[0] + (edge.b[0] - edge.a[0]) * f, edge.a[1] + (R() - 0.3) * 0.08, edge.a[2] + (edge.b[2] - edge.a[2]) * f];
    const T = tints[Math.floor(vn1(x / 2.2, seedK + 5) * tints.length * 0.999 + R() * 0.6) % tints.length];
    starts.push({ p, out, len, tint: T[0], tint2: T[1], ao: 0.75 + 0.25 * R() });
    if (R() < (o.cushion ?? 0.6) * deep) cushion.push({ p: [p[0] - out[0] * 0.1, p[1] + 0.05, p[2] - out[2] * 0.1], tint: T[0], tint2: T[1] });
  }
  const cards = hangStrands(starts, { ...o, seed: (o.seed ?? 11) + 1 });
  // 压顶上那一层：几片朝上、朝外的叶团（藤从墙顶上翻过来）
  const size = o.size || [0.18, 0.3];
  for (const c of cushion) for (let j = 0; j < 7; j++) {
    const s = (size[0] + (size[1] - size[0]) * R()) * 1.4, p = [c.p[0] + (R() - 0.5) * 0.3 - out[0] * R() * 0.25, c.p[1] + R() * 0.12, c.p[2] + (R() - 0.5) * 0.3 - out[2] * R() * 0.25];
    const nn = nrm([out[0] * 0.6 + (R() - 0.5) * 0.6, 1, out[2] * 0.6 + (R() - 0.5) * 0.6]);
    let a = [out[0], 0.2, out[2]]; const an = a[0] * nn[0] + a[1] * nn[1] + a[2] * nn[2]; a = nrm([a[0] - nn[0] * an, a[1] - nn[1] * an, a[2] - nn[2] * an]);
    cards.push({ p, n: nn, a, s, tile: (o.tile || 'fine') + (R() < 0.5 ? 0 : 1), hue: R(), ao: 1, flex: 0.4, puff: nrm([out[0], 1, out[2]]), tint: c.tint, tint2: c.tint2, phase: R() });
  }
  return cards;
}

export function droopFrom(pads, o = {}) {
  const R = rng(o.seed ?? 3), len = o.len || [1.0, 2.6], starts = [];
  for (const p of pads) {
    if (R() > (o.prob ?? 0.35)) continue;
    let d = p.dir || [1, 0, 0];
    if (o.toward) { const t = o.toward(p.c); if (t) d = nrm([d[0] * 0.3 + t[0], 0, d[2] * 0.3 + t[2]]); }
    const az = (R() - 0.5) * 1.2, c = Math.cos(az), s = Math.sin(az), dd = [d[0] * c - d[2] * s, 0, d[0] * s + d[2] * c];
    const r = p.r * (0.85 + 0.25 * R());
    starts.push({ p: [p.c[0] + dd[0] * r, p.c[1] - p.r * (p.th ?? 0.4) * 0.3, p.c[2] + dd[2] * r], out: dd, len: p.r * (len[0] + (len[1] - len[0]) * R()), ao: 0.8 });
  }
  return hangStrands(starts, { ...o, seed: (o.seed ?? 3) + 1 });
}
