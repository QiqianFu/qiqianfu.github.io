// 可复用的"虬曲老树"（黄山松 / 老松一类）：树干粗而扭、蜿蜒着向上，低处就分成几根同样弯扭的大枝，大枝再多次分叉，
// 枝梢平伸、梢头微翘；每个梢头顶着一片扁平、水平伸展的云片状叶团，一层层叠起来（不是一个球，也不是阔叶树的伞形）。
// 全部程序化生成，同一组参数 + 种子永远长出同一棵树。坐标：米，y 向上。
//
// 接口：
//   gnarledSkeleton(o)   只出骨架：{ limbs: [{ pts, r, level }]（flora.growTree 的 limbs 格式）, pads: [{ c 中心, r 半径, th 厚 / 宽, dir 伸展方向, h 高度比例 }], base }
//   gnarledTree(o)       长成一棵：{ geo 枝干（树皮管子，配 flora.barkMaterial）, cards 叶片面片（配 flora.leafCards / placeTree / bakeTrees）,
//                        pads, base, height 树高, halfW 树冠半宽, tris 枝干三角形数 }。返回值和 flora.growTree 的一样，flora 里吃 growTree 结果的函数都能直接用。
//   gnarledProtos(n, o)  远景一档的一组原型（树根在原点、各用不同种子）：[{ name, tree, cell }]，直接交给 flora.bakeTrees 烘成替身，
//                        再用 flora.impostors 成片撒（每棵一张面片、整片林子一次绘制）。
//
// 参数 o（都可省）：
//   seed                 种子
//   base [x, y, z]       树根（世界坐标；做原型就是原点）
//   h                    树高（米；给了 aims 时只用来定缺省的粗细、叶团大小）
//   r                    树根处主干半径（缺省 h × 0.045）
//   twist 0..1           扭曲程度：干和枝侧向蜿蜒的幅度、折角的多少（0 = 顺直，1 = 盘曲）
//   lean [dx, dz]        分叉点相对树根的水平偏移 / h（缺省随机一点）
//   forkAt 0..1          主干在多高（/ h）分成大枝；越小分得越低
//   fork [x, y, z]       显式给分叉点（世界坐标；给了就不用 forkAt / lean）
//   via [[x, y, z]…]     干在分叉点之前要经过的点（世界坐标；构图要求干在画面上怎么弯时用）
//   limbs                一共几根大枝（缺省 3）；split 其中几根直接从分叉点出（缺省 2，其余从这几根的前半段再分出去）；low：分叉点以下、从干上另出几根平伸的低枝（缺省 1）
//   aims [[x, y, z]…]    显式给大枝的梢头（世界坐标；给了就按它走，数量取它的长度；构图要求树冠落在画面某处时用）
//   lowAims              同上，给低枝的梢头
//   spread               树冠的水平半径 / h（没给 aims 时用）
//   depth                每根大枝再分几次叉（分叉次数；缺省 3）；kids [a, b] 每次分几根（也可以按级给：[[a, b]（大枝上）, [a, b]（下一级）, …]）；ratio [a, b] 子枝长 / 母枝长
//   flat 0..1            枝梢多平（1 = 水平伸出，0 = 顺着母枝）
//   pad { r 叶团半径（米）, th 厚 / 宽, per 一团几片面片, size 面片边长 / 叶团半径, tile 小枝图集里的名字（不带序号）, core 叶团里面那部分换用的小枝（如 'puff' 密叶，团更实；缺省同 tile）, tiers 0..1 分叉处的子枝中段也挂叶团的比例, along 枝的外段每米朝侧面挂几片小叶团,
//         layers 每个梢头叠几层（1–3，云片一层层的）, lift 叶团中心比梢头高多少 / r }
//   detail 'near' | 'far'  近景：管子细分多、梢头有 twigs 根（缺省 1–2）细枝伸进叶团；远景：管子边数少、段长，没有细枝，面片乘 lush（缺省 1.6；烘替身时树冠才实）
//   eye [x, y, z], face 0..1   近景：面片往机位转多少（轮廓上的面片不会侧着、拉成一道道的）
//   thin(p) → 0..1       可选：这个位置的叶团留多少面片（眩光里稀一些）
//   ao                   整棵的遮蔽倍数（缺省 1）
//
// 用法：
//   近景一棵（摆在世界里）：const t = gnarledTree({ seed: 3, base: [x, height(x, z), z], h: 9 });
//     new THREE.Mesh(t.geo, barkMaterial(stage)) + leafCards(stage, sprayAtlas(renderer), t.cards.map((k) => ({ ...k, tint, tint2 })), { eye, trans: 1 })
//   构图要求树冠落在画面某处：再给 fork / via / aims（世界坐标，可以用场景的画面锚点 A(u, v, depth) 换算），见 arrival/layout-plants.js 的 FORE_GNARLED。
//   同一棵原型摆很多份（中景三维）：t = gnarledTree({ seed, h: 1 }) 树根在原点，flora.placeTree(t, { x, y, z, s, rot, tint, tint2 }, cards) + InstancedMesh(t.geo, bark)。
//   远景成片：bakeTrees(renderer, sp, gnarledProtos(4, { h: 11 }))，再 impostors(stage, atlas, list)。
import { rng } from '../stage.js';
import { growTree } from '../flora.js';

const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vadd = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
const nrm = (v) => { const l = vlen(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const perp = (d) => { const e1 = nrm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [e1, cross(d, e1)]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const plen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += vlen(vsub(pts[i], pts[i - 1])); return L; };
/** 折线上弧长比例 t 处的点和切向。 */
function along(pts, t) {
  const L = plen(pts) * t; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const s = vlen(vsub(pts[i], pts[i - 1]));
    if (acc + s >= L || i === pts.length - 1) { const f = s > 0 ? Math.min(1, (L - acc) / s) : 0; return { p: lerp3(pts[i - 1], pts[i], f), d: nrm(vsub(pts[i], pts[i - 1])), i: i - 1, f }; }
    acc += s;
  }
  return { p: pts[0], d: [0, 1, 0], i: 0, f: 0 };
}

/**
 * 蜿蜒的一段：经过 ctl（2 或 3 个控制点，二次贝塞尔）从头走到尾，横向叠两组正弦的摆动（两头为 0，所以端点不动）和小的折角。
 * amp：摆动幅度 / 长度；n：分几段。
 */
function snake(R, ctl, n, amp) {
  const [a, m, b] = ctl.length === 3 ? ctl : [ctl[0], lerp3(ctl[0], ctl[1], 0.5), ctl[1]];
  const len = vlen(vsub(b, a)) + 1e-6, [e1, e2] = perp(nrm(vsub(b, a)));
  const f1 = 0.7 + 0.8 * R(), f2 = 0.6 + 0.9 * R(), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, A1 = (R() < 0.5 ? -1 : 1) * (0.7 + 0.3 * R()), A2 = (R() < 0.5 ? -1 : 1) * (0.5 + 0.5 * R());
  const out = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, u = 1 - t, env = Math.pow(Math.sin(Math.PI * t), 0.75);
    const q = [0, 1, 2].map((c) => u * u * a[c] + 2 * u * t * m[c] + t * t * b[c]);
    const s1 = Math.sin(TAU * f1 * t + p1) * 0.75 + Math.sin(TAU * 2.3 * f1 * t + p3) * 0.25, s2 = Math.sin(TAU * f2 * t + p2);
    const kink = k > 0 && k < n ? (R() - 0.5) * 0.35 : 0;
    const o1 = (s1 * A1 + kink) * amp * len * env, o2 = (s2 * A2 + kink * 0.7) * amp * len * env * 0.8;
    out.push([q[0] + e1[0] * o1 + e2[0] * o2, q[1] + e1[1] * o1 + e2[1] * o2, q[2] + e1[2] * o1 + e2[2] * o2]);
  }
  return out;
}
const taper = (pts, r0, r1, bulge = 0, R = null) => { const L = plen(pts); let acc = 0; return pts.map((p, k) => { if (k) acc += vlen(vsub(p, pts[k - 1])); const t = acc / (L || 1); return (r0 + (r1 - r0) * Math.pow(t, 0.8)) * (1 + bulge * (R ? R() - 0.5 : 0)); }); };

const DEF = { h: 10, twist: 0.6, forkAt: 0.4, limbs: 3, low: 1, spread: 0.4, depth: 3, kids: [2, 3], ratio: [0.42, 0.6], flat: 0.7, detail: 'near', face: 0.35, ao: 1 };
const PAD = { th: 0.32, per: 50, size: 0.6, tile: 'needle', core: null, tiers: 0.5, along: 0.4, layers: 2, lift: 0.25 };

/** 骨架：干、大枝、逐级的子枝，和每个梢头的叶团。 */
export function gnarledSkeleton(opts = {}) {
  const o = { ...DEF, ...opts }, R = rng((o.seed ?? 1) * 7 + 13), far = o.detail === 'far';
  const h = o.h, base = o.base || [0, 0, 0], r0 = o.r ?? h * 0.045, tw = o.twist;
  const pad = { r: h * 0.09, ...PAD, ...(o.pad || {}) };
  const limbs = [], pads = [];
  const seg = (L, k) => Math.max(far ? 2 : 3, Math.min(far ? 6 : 14, Math.round(L / (far ? 1.6 : 0.6) * k)));
  // 干
  const lean = o.lean || [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3];
  const F = o.fork || [base[0] + lean[0] * h, base[1] + o.forkAt * h, base[2] + lean[1] * h];
  // 干经过 via（可省）到分叉点：每两点之间一段蜿蜒的线，接起来
  const ctl = [base, ...(o.via || []), F], trunk = [];
  for (let i = 0; i + 1 < ctl.length; i++) {
    const a = ctl[i], b = ctl[i + 1], L = vlen(vsub(a, b)), m = vadd(lerp3(a, b, 0.5), [(R() - 0.5) * L * 0.25 * tw, 0, (R() - 0.5) * L * 0.25 * tw]);
    const part = snake(R, [a, m, b], seg(L, 1.3), 0.09 * tw);
    trunk.push(...(i ? part.slice(1) : part));
  }
  trunk.unshift(vadd(base, [0, -Math.max(0.6, r0 * 3), 0]));   // 往地下多伸一点：落在坡上不露底
  const rF = r0 * 0.72, trR = taper(trunk, r0, rF, 0.08, R);
  limbs.push({ pts: trunk, r: trR, level: 0 });
  // 树冠顶：缺省是树高；给了梢头就按最高的梢头再加一点（子枝不会冲得比这还高）
  const yTop = Math.max(base[1] + h, ...[...(o.aims || []), ...(o.lowAims || [])].map((p) => p[1] + vlen(vsub(p, F)) * 0.12));

  // 每根枝用自己的随机数流（由母枝派生）：改某一处的参数（比如沿途挂叶）不会把整棵树的其余部分全部打乱
  const sub = (Rx) => rng(Math.floor(Rx() * 1e9) + 1);
  // 一根枝（及其子枝）：从 a 经 m 到 b，半径 ra → rb，第 lev 级
  const branch = (a, m, b, ra, lev, amp, Rb) => {
    const Ra = sub(Rb), Rk = sub(Rb);
    const L = vlen(vsub(b, a)), pts = snake(Rb, [a, m, b], seg(L, lev <= 1 ? 1.2 : 0.9), amp), rb = Math.max(far ? 0.03 : 0.012, ra * 0.38);
    const rr = taper(pts, ra, rb, lev <= 1 ? 0.1 : 0, Rb);
    limbs.push({ pts, r: rr, level: Math.min(2, lev) });
    const dEnd = nrm(vsub(pts[pts.length - 1], pts[pts.length - 2]));
    // 枝的外段每隔一段朝侧面伸一根短枝、顶一片小叶团（老松的枝从中段起就一层层挂着叶，不是只在梢头有一团）
    if (pad.along > 0) {
      const nA = Math.floor(L * 0.55 * pad.along + Ra());
      for (let i = 0; i < nA; i++) {
        const t = 0.4 + 0.5 * (i + Ra()) / Math.max(1, nA), at = along(pts, t), [e1, e2] = perp(at.d), az = Ra() * TAU;
        let d = nrm(vadd(vadd(at.d, e1, Math.cos(az) * 1.6), e2, Math.sin(az) * 1.6)); d = nrm([d[0], d[1] * 0.25 + 0.1, d[2]]);
        const ln = pad.r * (0.8 + 0.7 * Ra()), e = vadd(at.p, d, ln), rAt = rr[Math.min(rr.length - 1, at.i + 1)];
        limbs.push({ pts: [at.p, vadd(lerp3(at.p, e, 0.5), [0, ln * 0.08, 0]), e], r: [Math.max(0.012, rAt * 0.45), 0.01], level: 2 });
        addPad(e, d, lev + 1, 0.6 + 0.25 * Ra(), Ra);
      }
    }
    if (lev > o.depth) { addPad(b, dEnd, lev, 1, Rk); return { pts, rr }; }
    const kr = Array.isArray(o.kids[0]) ? o.kids[Math.min(lev - 1, o.kids.length - 1)] : o.kids, nk = kr[0] + Math.floor(Rk() * (kr[1] - kr[0] + 1));
    let az = Rk() * TAU;
    for (let j = 0; j < nk; j++) {
      // 第一根在梢头接着走（略偏），其余从后段的侧面出
      const t = j === 0 ? 1 : Math.max(0.35, 1 - (j * 0.24 + Rk() * 0.12)), at = along(pts, t), rAt = rr[Math.min(rr.length - 1, at.i + 1)];
      const [e1, e2] = perp(at.d); az += 2.39 + (Rk() - 0.5) * 0.6;
      const ang = j === 0 ? 0.25 + Rk() * 0.3 : 0.55 + Rk() * 0.55;
      let d = nrm(vadd(vadd([0, 0, 0], at.d, Math.cos(ang)), vadd(vadd([0, 0, 0], e1, Math.cos(az)), e2, Math.sin(az)), Math.sin(ang)));
      // 往水平压（枝梢平伸），梢头略翘
      d = nrm([d[0], d[1] * (1 - o.flat) + 0.12 + (Rk() - 0.5) * 0.1, d[2]]);
      const cl = L * (o.ratio[0] + (o.ratio[1] - o.ratio[0]) * Rk()) * (j === 0 ? 1 : 0.85);
      const e = vadd(at.p, d, cl);
      if (e[1] > yTop) e[1] = yTop - Rk() * cl * 0.15;
      const mm = vadd(lerp3(at.p, e, 0.5), [0, cl * (0.06 + 0.1 * Rk()), 0]);
      const Rc = sub(Rk), tier = Rk();
      branch(at.p, mm, e, Math.min(rAt * 0.85, ra * (j === 0 ? 0.72 : 0.6)), lev + 1, amp * 0.8, Rc);
      // 中段挂一层叶团（老松的枝上一层层的）
      if (lev >= o.depth - 1 && tier < pad.tiers && j > 0) addPad(lerp3(at.p, e, 0.55), d, lev + 1, 0.75, Rc);
    }
    return { pts, rr };
  };
  const addPad = (p, d, lev, k, Rp) => {
    const hd = nrm([d[0], 0, d[2]]), r = pad.r * k * (0.75 + 0.5 * Rp());
    const nl = Math.max(1, Math.min(3, pad.layers - (Rp() < 0.4 ? 1 : 0)));
    for (let l = 0; l < nl; l++) {
      // 叠的那几层：往上、往外错开一点，越上越小
      const rl = r * (1 - 0.22 * l), c = vadd(vadd(p, [0, r * pad.lift + l * r * pad.th * 1.5, 0]), [hd[0] * l * r * 0.25 + (Rp() - 0.5) * r * 0.4 * l, 0, hd[2] * l * r * 0.25 + (Rp() - 0.5) * r * 0.4 * l]);
      pads.push({ c, r: rl, th: pad.th * (0.85 + 0.3 * Rp()), dir: hd[0] || hd[2] ? hd : [1, 0, 0], h: Math.max(0, Math.min(1, (c[1] - base[1]) / Math.max(1, h))), tip: p, lev });
    }
  };

  // 大枝：显式给的梢头，或按 spread 均匀撒方位
  const nL = o.aims ? o.aims.length : o.limbs, crownH = base[1] + h - F[1];
  const aims = o.aims || Array.from({ length: nL }, (_, i) => { const a = i / nL * TAU + R() * 1.2, rr = h * o.spread * (0.55 + 0.45 * R()); return [F[0] + Math.cos(a) * rr, F[1] + crownH * (0.45 + 0.4 * R()), F[2] + Math.sin(a) * rr]; });
  // 分叉点只分 split 根（缺省 2，Y 形）；其余的大枝从这几根的前半段再分出去（"低处就开始分成好几根同样弯扭的大枝"）
  const split = Math.min(nL, o.split ?? 2), prim = [], rL = rF * Math.pow(1 / Math.max(1, split), 0.4);
  const limbRng = (i) => rng((o.seed ?? 1) * 131 + i * 17 + 3);
  const major = (a, e, ra, amp, Rm) => {
    const L = vlen(vsub(e, a));
    // 先陡后平：往上冲一段再拐出去（老松的大枝），拐点有随机的折
    const up = Math.max(0, e[1] - a[1]), m = [a[0] + (e[0] - a[0]) * 0.3 + (Rm() - 0.5) * L * 0.2 * tw, a[1] + up * 0.8 + L * 0.1, a[2] + (e[2] - a[2]) * 0.3 + (Rm() - 0.5) * L * 0.2 * tw];
    return branch(a, m, e, ra, 1, amp, Rm);
  };
  aims.forEach((e, i) => {
    const Rm = limbRng(i);
    if (i < split) { prim.push({ ...major(F, e, rL * (0.9 + 0.2 * Rm()), 0.12 * tw, Rm), e }); return; }
    // 挂到梢头方向最近的那根主枝上
    let best = prim[0], bd = 1e9;
    for (const p of prim) { const d = vlen(vsub(p.e, e)); if (d < bd) { bd = d; best = p; } }
    const at = along(best.pts, 0.25 + 0.3 * Rm()), rA = best.rr[Math.min(best.rr.length - 1, at.i + 1)];
    major(at.p, e, rA * 0.78, 0.12 * tw, Rm);
  });
  // 低枝：从分叉点以下的干上平伸出去，再往上翘
  const nLow = o.lowAims ? o.lowAims.length : o.low;
  for (let i = 0; i < nLow; i++) {
    const Rm = limbRng(100 + i), t = 0.6 + 0.3 * Rm(), at = along(trunk.slice(1), t), a0 = Rm() * TAU;
    const e = o.lowAims ? o.lowAims[i] : [at.p[0] + Math.cos(a0) * h * o.spread * 0.9, at.p[1] + h * (0.08 + 0.12 * Rm()), at.p[2] + Math.sin(a0) * h * o.spread * 0.9];
    const L = vlen(vsub(e, at.p)), m = [at.p[0] + (e[0] - at.p[0]) * 0.5, Math.min(at.p[1], e[1]) - L * 0.06, at.p[2] + (e[2] - at.p[2]) * 0.5];
    branch(at.p, m, e, rL * 0.75, 1, 0.14 * tw, Rm);
  }
  return { limbs, pads, base };
}

/** 一棵树：枝干几何（经 flora.growTree 磨圆、出管子）+ 叶团的面片。 */
export function gnarledTree(opts = {}) {
  const o = { ...DEF, ...opts }, far = o.detail === 'far', R = rng((o.seed ?? 1) * 31 + 5);
  const pad = { r: o.h * 0.09, ...PAD, ...(o.pad || {}) };
  const sk = gnarledSkeleton(o), base = sk.base;
  const limbs = sk.limbs.map((l) => ({ pts: l.pts, r: l.r, level: l.level, gnarl: 0 }));
  // 近景：梢头几根细枝伸进叶团（叶团底下看得见的枝杈）
  if (!far) for (const p of sk.pads) {
    if (p.tip[1] > p.c[1]) continue;
    const n = o.twigs ?? 1 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, e = [p.c[0] + Math.cos(a) * p.r * (0.5 + 0.35 * R()), p.c[1] - p.r * p.th * 0.2, p.c[2] + Math.sin(a) * p.r * (0.5 + 0.35 * R())];
      limbs.push({ pts: [p.tip, lerp3(p.tip, e, 0.5), e], r: [0.02 + p.r * 0.012, 0.008], level: 3, gnarl: 0.15 });
    }
  }
  const wood = growTree({ seed: o.seed ?? 1, limbs, levels: [], sides: far ? 6 : 9, lobes: far ? 0 : 5, flare: far ? 0.3 : 0.5, ringStep: far ? 0.5 : 0.2 });
  // 叶团：每团是一片扁平的椭球，面片多在上半、朝外，底下暗
  const cards = [], eye = o.eye;
  let y1 = wood.height + base[1], halfW = wood.halfW;
  for (const p of sk.pads) {
    const keep = o.thin ? o.thin(p.c) : 1, n = Math.round(pad.per * keep * (p.r / pad.r) ** 2 * (far ? (o.lush ?? 1.6) : 1) + R() - 0.5);
    const dz = [-p.dir[2], 0, p.dir[0]];
    for (let i = 0; i < n; i++) {
      let u = [0, 1, 0];
      for (let t = 0; t < 8; t++) { const q = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], l = vlen(q); if (l <= 1 && l > 0.05) { u = q; break; } }
      // 往外壳推一点、往上半推一点：团的轮廓清楚，顶上厚
      const ul = vlen(u), sh = (0.45 + 0.55 * Math.cbrt(ul)) / Math.max(0.05, ul); u = [u[0] * sh, u[1] * sh, u[2] * sh];
      if (u[1] < -0.6) u[1] = -0.6 + (u[1] + 0.6) * 0.3;
      const ax = 1.15, az = 0.9, P = [p.c[0] + (p.dir[0] * u[0] * ax + dz[0] * u[2] * az) * p.r, p.c[1] + u[1] * p.r * p.th, p.c[2] + (p.dir[2] * u[0] * ax + dz[2] * u[2] * az) * p.r];
      const wu = [p.dir[0] * u[0] + dz[0] * u[2], u[1], p.dir[2] * u[0] + dz[2] * u[2]];
      const dome = nrm([wu[0] * 0.8, wu[1] / Math.max(0.2, p.th) * 0.5 + 0.55, wu[2] * 0.8]);
      const rn = nrm([R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]), ve = eye ? nrm(vsub(eye, P)) : dome, f = eye ? o.face : 0;
      const nn = nrm([rn[0] * 0.55 + dome[0] * 0.6 + ve[0] * f, rn[1] * 0.55 + dome[1] * 0.4 + ve[1] * f, rn[2] * 0.55 + dome[2] * 0.6 + ve[2] * f]);
      // 面内朝上：针叶丛往上、往外长
      let a = [wu[0] * 0.5 + (R() - 0.5) * 0.6, 1, wu[2] * 0.5 + (R() - 0.5) * 0.6]; const an = a[0] * nn[0] + a[1] * nn[1] + a[2] * nn[2];
      a = [a[0] - nn[0] * an, a[1] - nn[1] * an, a[2] - nn[2] * an]; a = vlen(a) < 0.1 ? nrm(cross(nn, [1, 0, 0])) : nrm(a);
      const ao = (0.28 + 0.72 * sstep(-0.75, 0.55, u[1])) * (0.6 + 0.4 * p.h) * o.ao;
      const s = p.r * pad.size * (0.8 + 0.4 * R());
      const inner = pad.core && ul < 0.75;
      cards.push({ p: P, n: nn, a, s: inner ? s * 1.1 : s, tile: (inner ? pad.core : pad.tile) + (R() < 0.5 ? 0 : 1), hue: R(), ao, flex: Math.min(1.4, 0.6 + 0.7 * p.h), puff: dome });
      y1 = Math.max(y1, P[1] + s * 0.4); halfW = Math.max(halfW, Math.hypot(P[0] - base[0], P[2] - base[2]) + s * 0.4);
    }
  }
  return { geo: wood.geo, cards, pads: sk.pads, base, height: y1 - base[1], halfW, tris: wood.tris };
}

/**
 * 远景一档的一组原型（树根在原点）：[{ name, tree, cell }] 交给 flora.bakeTrees。n 棵、种子从 o.seed 起；o 里的参数同 gnarledTree（缺省是 10 米高、平顶的老松）。
 * 用法：const atlas = bakeTrees(renderer, sprayAtlas(renderer), gnarledProtos(4, { h: 10 })); impostors(stage, atlas, list, …)（list 的 tile 填 'gnarl1' … 'gnarlN'）。
 */
export function gnarledProtos(n = 4, o = {}) {
  return Array.from({ length: n }, (_, i) => {
    const seed = (o.seed ?? 40) + i * 3, R = rng(seed + 900), h = o.h ?? 10;
    // 远景要读成"一棵有层次的平顶老松"而不是一道横线：树冠收窄、叶团厚、枝上多挂几层
    // 树冠从中段就开始一层层挂叶（枝沿途都有叶团），不会是"光杆顶一片平顶"的金合欢
    const tree = gnarledTree({ h, r: h * 0.05, twist: 0.75, forkAt: 0.32 + 0.12 * R(), limbs: 3 + Math.floor(R() * 2), split: 2, low: 2 + Math.floor(R() * 2), spread: 0.26 + 0.1 * R(), ratio: [0.4, 0.55], depth: 1, kids: [2, 3], flat: 0.8, lush: 2.4,
      ...o, seed, detail: 'far', pad: { r: h * 0.16, th: 0.45, per: 36, size: 0.7, layers: 1, tiers: 0.9, along: 1.1, ...(o.pad || {}) } });
    return { name: (o.prefix || 'gnarl') + (i + 1), tree, cell: o.cell ?? 512 };
  });
}

// ---------------------------------------------------------------- 逆光里的金色叶
const GOLD_RIM = {
  // 替身：图集 alpha 的模糊版在轮廓附近低 → 树冠外缘那一圈；树皮不发光
  impostor: /* glsl */`
    float glBlur = texture2D( tA, tuv, 3.0 ).a;
    float glRim = ( 1.0 - smoothstep( 0.35, 0.92, glBlur ) ) * ( 1.0 - rvBark );
    float glCore = smoothstep( 0.8, 1.0, glBlur );   // deep inside the crown: the sky reaches less of it
    float glLow = 1.0 - smoothstep( 0.3, 0.85, vQuv.y );   // lower part of the quad: in the shade of the crown above
    float glSeed = fract( vTintA.a * 7.31 );`,
  // 叶片面片：叶团法线和视线接近垂直的地方是叶团的边
  cards: /* glsl */`
    vec3 glPn = normalize( ( viewMatrix * vec4( vPuff, 0.0 ) ).xyz );
    float glRim = pow( 1.0 - abs( dot( glPn, normalize( vViewPosition ) ) ), 2.0 ) * ( 1.0 - flBark );
    float glCore = 0.0, glLow = 0.0;
    float glSeed = fract( vTintA.a * 7.31 );`,
};
/**
 * 给 flora.impostors / flora.leafCards 返回的 Group 加上"逆光金叶"的着色（不改 flora.js 本身，只在这几个材质的着色器里再改一处）：
 *   - 受直射的部分偏暖、偏金，只吃天光的暗面偏冷一点的深绿（色相差，不是整体提亮）；
 *   - 树冠 / 叶团的外缘一圈亮金边：只在这一处真的照得到太阳时才有（在影子里的树不发光），朝着太阳看时最强（前向散射）；
 *   - 每棵树（每批面片）的金边强弱、冷暖有一点随机差异。
 * kind：'impostor'（替身）或 'cards'（叶片面片）。opts：glow 金边强度、self 冠内自遮蔽（替身：冠芯和冠的下半少吃光，0 = 没有）、warm 受光面的暖色倍数、cool 暗面的冷色倍数、gold 金边的颜色。
 * 返回同一个 Group；userData.uGlow 是 { value }，运行时可调。
 */
export function goldenFoliage(root, kind = 'impostor', { glow = 1.0, self = 1.0, warm = [1.05, 1.0, 0.9], cool = [0.86, 0.98, 1.08], gold = [1.4, 0.85, 0.4] } = {}) {
  const uGlow = { value: glow }, uSelf = { value: self }, f3 = (v) => `vec3( ${v.map((x) => x.toFixed(3)).join(', ')} )`;
  root.traverse((m) => {
    if (!m.isMesh || !m.material || !m.material.onBeforeCompile) return;
    const mat = m.material, prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () => key + '-gold-' + kind;
    mat.onBeforeCompile = (sh, r) => {
      prev.call(mat, sh, r);
      sh.uniforms.uGlow = uGlow; sh.uniforms.uSelf = uSelf;
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', 'uniform float uGlow; uniform float uSelf;\nvoid main() {')
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', /* glsl */`
          ${GOLD_RIM[kind]}
          // how much sun this fragment really gets (shadow map and the off-screen ridge already applied): direct light over albedo
          float glSun = clamp( dot( reflectedLight.directDiffuse, vec3( 0.333 ) ) / max( dot( diffuseColor.rgb, vec3( 0.333 ) ), 1e-3 ), 0.0, 3.0 );
          float glFwd = 0.0;
          #if NUM_DIR_LIGHTS > 0
            glFwd = max( 0.0, dot( - normalize( vViewPosition ), directionalLights[ 0 ].direction ) );
          #endif
          vec3 glWarm = mix( vec3( 1.0 ), ${f3(warm)}, 0.6 + 0.4 * glSeed );
          vec3 outgoingLight = reflectedLight.directDiffuse * glWarm * ( 1.0 - uSelf * ( 0.3 * glCore + 0.45 * glLow ) ) + reflectedLight.indirectDiffuse * ${f3(cool)} * ( 1.0 - uSelf * ( 0.55 * glCore + 0.35 * glLow ) ) + totalEmissiveRadiance;
          vec3 glAlb = pow( max( diffuseColor.rgb, vec3( 1e-4 ) ), vec3( 0.75 ) );
          vec3 glCol = mix( vec3( dot( glAlb, vec3( 0.333 ) ) ), glAlb, 0.6 ) * ${f3(gold)};   // the rim is gold whatever the leaf colour: less saturated than the leaf
          outgoingLight += glCol * glSun * glRim * ( 0.35 + 1.4 * glFwd * glFwd ) * uGlow * ( 0.7 + 0.6 * glSeed );`);
    };
    mat.needsUpdate = true;
  });
  root.userData.uGlow = uGlow; root.userData.uSelf = uSelf;
  return root;
}
