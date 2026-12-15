// 图三的人物：比尔博（近景档），在弧形石铺平台上背着手踱步，看见鸟飞过，仰头目送。
// 导出 build(stage) → { group, update(t) }、bilboMotion、makeRoute、TIMELINE。依赖：layout.js（LAYOUT.bilbo、SHOT）、layout-figures.js（bilboRoute）、
// birds.js（lead：鸟的位置，注视的目标）、terrain.js（height、onPlatform）、../people.js。
//
// 身体怎么来的（见 ../people.js 的说明）：每一层是一批沿骨架摆的圆台 / 压扁的球融成的隐式曲面，取等值面成网格——
//   头颈（5.5 mm 的格子）、卷发（约 160 绺短发卷贴在头皮上，外加几段翘出来的）、外套（躯干 + 两袖 + 掏空的下摆 + 领子，带衣褶）、裤子（到小腿中间，裤脚掏空）、
//   两条小腿和赤脚（有脚趾，脚背一层小卷的毛）、两只手（分开的四指和拇指）。层与层互相套着，下摆、袖口、裤脚都是真的边。
// 动作（都是 t 的纯函数，周期 10 秒，首尾相接；时间线见下面的 TIMELINE）：
//   路线是两段"匀着拐弯"的曲线（出去、回来），根沿路线按速度曲线走；落脚点由"着地后单脚支撑中点时身体在哪"算出，支撑时前脚掌钉死（腿是逆解），
//   摆动时沿弧线挪，脚跟先着地再放平、离地前蹬起脚跟。骨盆往承重的脚挪（弹簧）、双脚着地时最低、随跨步扭转和侧倾，肩反着转；双手一直背在身后（腕的逆解目标跟着腰）。
//   注视：鸟的位置（birds.js）换到胸的坐标里直接解出颈、头的转角，头真的对着鸟（误差几度，来自 0.06 秒的反应滞后）；颈有极限，超出的由肩（弹簧，慢一拍）、再由脚下碾转补。
// 材质两份（头发一份、其余一份），都只受场景里的太阳和天光：包裹漫反射让背光面不死、掠射角的绒边、头发迎光的薄边透出红金色（见 ../people.js 的 figureMaterial）。
import * as THREE from 'three';
import { LAYOUT, SHOT } from './layout.js';
import { height, onPlatform } from './terrain.js';
import * as PP from '../people.js';
import { bilboRoute } from './layout-figures.js';
import { lead as birdAt } from './birds.js';

const B = PP.B, D = Math.PI / 180;
// 反照率（线性）。外套是看得出颜色的酒红（参考图背光面也读得出红），头发是红褐、卷尖偏金
const COAT = [0.20, 0.028, 0.026], COAT_DARK = [0.09, 0.011, 0.012], TROUSERS = [0.30, 0.135, 0.028], WAISTCOAT = [0.07, 0.065, 0.028], SHIRT = [0.36, 0.31, 0.22];
const HAIR = [0.22, 0.085, 0.032], HAIR_TIP = [0.46, 0.22, 0.08], SKIN = [0.50, 0.315, 0.22], FOOT_FUR = [0.16, 0.08, 0.035];

/** 比尔博的体型：盖掉 KINDS.hobbit 的几项（身高的倍数）。 */
export const BILBO_BODY = { leg: 0.495, foot: 0.165, head: 0.168 };

/** 比尔博的各层（近景档）。返回 { rig, layers, occ（环境遮蔽用的体块） }。 */
export function bilboLayers() {
  // 比例：在霍比特人体型表上把腿放长一点、脚收小一点（原来腿短、脚大，躯干显得长；参考图里他腿是直的、步子大）
  const rig = PP.makeRig('hobbit', 1.045, BILBO_BODY), { P, J, hipY, shY, T, H } = rig, sc = H / 1.045;
  const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const noise = (p, f) => PP.vnoise(p[0] * f + 7.3, p[1] * f + 1.9, p[2] * f + 4.1);
  const layers = [];

  // ---- 头、颈
  const head = PP.headPrims(rig, { near: true, ears: 'pointed', col: SKIN });
  layers.push({ name: 'head', h: 0.0055, k: 0.007, kw: 0.03, prims: head,
    paint(p, n, c) {
      const s = P.head, y = (p[1] - rig.chinY) / s, k = 0.94 + 0.12 * noise(p, 90);
      // 脸颊、鼻尖、耳朵略红；眼窝和唇缝压暗一点（看不清五官，只要侧面的明暗关系）
      const blush = Math.exp(-(((y - 0.36) / 0.10) ** 2)) * PP.sstep(0.05, 0.2, p[2] / s) * 0.35 + (Math.abs(p[0]) > 0.3 * s ? 0.3 : 0);
      c[0] *= k * (1 + 0.10 * blush); c[1] *= k * (1 - 0.16 * blush); c[2] *= k * (1 - 0.18 * blush);
      const eye = Math.exp(-(((y - 0.50) / 0.035) ** 2) - (((Math.abs(p[0]) - 0.13 * s) / (0.07 * s)) ** 2)) * PP.sstep(0.22, 0.3, p[2] / s);
      const mouth = Math.exp(-(((y - 0.235) / 0.012) ** 2)) * PP.sstep(0.26, 0.33, p[2] / s) * PP.sstep(0.10, 0.06, Math.abs(p[0]) / s);
      const d = 1 - 0.38 * eye - 0.18 * mouth; c[0] *= d; c[1] *= d * d; c[2] *= d * d;
    } });

  // ---- 卷发
  // 卷发：约 160 绺短的发卷（粗约 12–17 毫米、长约 3 厘米，沿头皮随机的方向，高低错开），比上一版的圆球碎、缝深；轮廓上再散出几段翘起的发卷；
  // 后颈的发际线提高一点（脖子露出来），前额压低一点。格子 5 毫米：再细载入就超了（见 build 里的计时）
  layers.push({ name: 'hair', h: 0.005, k: 0.0035, kw: 0.03, kcol: 0.004, hair: true,
    prims: PP.curlPrims(rig, { seed: 7, n: 160, r: [0.065, 0.095], thick: 0.06, lock: 1.0, col: HAIR, tip: HAIR_TIP, stray: 8, nape: -0.5, front: 0.08 }),
    paint(p, n, c) {
      // 发卷的缝里暗、卷尖亮：按离头皮的远近分层
      const s = P.head, ex = p[0] / (0.32 * s), ey = (p[1] - rig.chinY - 0.615 * s) / (0.38 * s), ez = (p[2] + 0.035 * s) / (0.40 * s), out = (Math.hypot(ex, ey, ez) - 1) * 0.36 * s;
      const k = (0.62 + 0.66 * PP.sstep(0.006 * sc, 0.034 * sc, out)) * (0.82 + 0.36 * noise(p, 220)); c[0] *= k; c[1] *= k; c[2] *= k;
    } });

  // ---- 外套：躯干 + 袖 + 下摆 + 领
  const d = 0.011 * sc, hemY = hipY - 0.105 * H, waistY = hipY + 0.30 * T;
  const coat = PP.torsoPrims(rig, d), carve = [];
  for (const s of [1, -1]) {
    coat.push(...PP.armPrims(rig, s, d + 0.001 * sc, { to: 0.90, cuff: 0.005 * sc }));
    const [, f, hb] = PP.arm(s), w = J[hb], dir = rig.dir[hb];
    carve.push({ a: add(J[f], dir, rig.fa * 0.80), b: add(w, dir, 0.03), r: rig.R.fore[1] + 0.006 * sc });   // 袖口掏开
  }
  const skirt = PP.skirtPrims(rig, d, hemY, { flare: 0.046 * sc, thick: 0.017 * sc });
  coat.push(...skirt.prims); carve.push(...skirt.carve);
  const cn = J[B.neck], cr = rig.R.neck + 0.016 * sc;
  for (let i = 0; i < 10; i++) {   // 领子：绕脖子一圈，后面高、前面低并敞开
    const a0 = (i / 10) * Math.PI * 2 + 0.5, a1 = ((i + 1) / 10) * Math.PI * 2 + 0.5;
    if (Math.cos(a0 + 0.3) > 0.82) continue;
    const pt = (a) => [cn[0] + Math.sin(a) * cr * 1.05, cn[1] + 0.012 * sc - 0.022 * sc * Math.cos(a), cn[2] + 0.004 + Math.cos(a) * cr];
    coat.push({ a: pt(a0), b: pt(a1), r: 0.0105 * sc, bone: B.chest, k: 0.004 });
  }
  PP.tag(coat, { col: COAT });
  const elbows = [1, -1].map((s) => ({ c: J[PP.arm(s)[1]], d: rig.dir[PP.arm(s)[1]] }));
  layers.push({ name: 'coat', h: 0.0085, k: 0.011, kw: 0.035, prims: coat, carve, kc: 0.006, clip: skirt.clip, dispAmp: 0.006,
    disp(x, y, z) {
      // 下摆的竖褶（越往下越深）+ 肘弯处的横褶 + 布面很轻的起伏
      let v = 0;
      if (y < waistY) { const a = Math.atan2(x, z), g = PP.sstep(waistY, hemY, y); v += 0.0042 * g * Math.sin(a * 8 + 1.9 * Math.sin(a * 3 + 0.6) + 2.5 * (y - hemY)); }
      for (const e of elbows) {
        const px = x - e.c[0], py = y - e.c[1], pz = z - e.c[2], t = px * e.d[0] + py * e.d[1] + pz * e.d[2], r2 = px * px + py * py + pz * pz - t * t;
        if (r2 < 0.0036 && Math.abs(t) < 0.09) v += 0.0020 * Math.exp(-((t / 0.045) ** 2)) * Math.sin(t * 150 + pz * 40);
      }
      return v;
    },
    paint(p, n, c) {
      const y = p[1], k = 0.86 + 0.28 * noise(p, 55), f = n[2] > 0.25 && p[2] > 0 ? 1 : 0;
      c[0] *= k; c[1] *= k; c[2] *= k;
      if (f && y > hemY && y < shY - 0.012) {
        // 前襟：敞开的一道缝，胸口露出马甲和衬衫的 V 形
        const v = (y - (hipY + 0.50 * T)) / (0.40 * T), half = 0.004 + (v > 0 ? 0.034 * Math.min(1, v) : 0), ax = Math.abs(p[0]);
        if (ax < half) { const q = v > 0.8 ? SHIRT : WAISTCOAT, m = v > 0 ? 1 : 0.6; c[0] += (q[0] - c[0]) * m; c[1] += (q[1] - c[1]) * m; c[2] += (q[2] - c[2]) * m; if (v <= 0) { c[0] = COAT_DARK[0]; c[1] = COAT_DARK[1]; c[2] = COAT_DARK[2]; } }
      }
      const edge = PP.sstep(hemY + 0.012, hemY, y) * 0.25; c[0] *= 1 - edge; c[1] *= 1 - edge; c[2] *= 1 - edge;
    } });

  // ---- 裤子：到小腿中间
  const dt = 0.012 * sc, calfTo = 0.44, cuffW = 0.014 * sc, trs = [{ a: [0, hipY, -0.004 * H], b: [0, hipY + 0.2 * T, 0], r: P.hips + 0.006, flat: [0, 0, 1, P.depth], bone: B.pelvis }], tcarve = [];
  let cuffY = 0;
  for (const s of [1, -1]) {
    const [, c, ft] = PP.leg(s);
    trs.push(...PP.legPrims(rig, s, dt, { to: calfTo + 0.06, bulge: false, cuff: cuffW }));
    const e = [0, 1, 2].map((i) => J[c][i] + (J[ft][i] - J[c][i]) * calfTo); cuffY = e[1];
    tcarve.push({ a: add(e, rig.dir[c], -0.025), b: add(e, rig.dir[c], 0.08), r: rig.R.calf[0] + (rig.R.calf[1] - rig.R.calf[0]) * calfTo + dt + cuffW - 0.021 * sc });
  }
  PP.tag(trs, { col: TROUSERS });
  layers.push({ name: 'trousers', h: 0.009, k: 0.010, kw: 0.04, prims: trs, carve: tcarve, kc: 0.005, clip: [[0, -1, 0, cuffY]], dispAmp: 0.0025,
    disp(x, y, z) { const a = Math.atan2(x - Math.sign(x) * P.hip, z); return 0.0022 * Math.sin(a * 5 + y * 46 + 3 * Math.sin(y * 31)) * PP.sstep(hipY, hipY - 0.1, y); },
    paint(p, n, c) { const k = 0.82 + 0.36 * noise(p, 48), e = 1 - 0.3 * PP.sstep(cuffY + 0.012, cuffY, p[1]); c[0] *= k * e; c[1] *= k * e; c[2] *= k * e; } });

  // ---- 小腿和赤脚（一条腿一层）、手（一只一层）
  for (const s of [1, -1]) {
    const [, c, ft] = PP.leg(s), legp = PP.legPrims(rig, s, 0, { to: 1, bulge: true }).slice(1);
    PP.tag(legp, { col: SKIN });
    const foot = PP.footPrims(rig, s, { near: true, bare: true, wide: 1.12, col: SKIN, fur: FOOT_FUR, seed: 5 });
    layers.push({ name: 'leg' + s, h: 0.0062, k: 0.006, kw: 0.03, kcol: 0.003, prims: [...legp, ...foot], box: [[-1, -1, -1], [1, J[c][1] - 0.37 * rig.cf, 1]],
      paint(p, n, cc) {
        const k = 0.9 + 0.2 * noise(p, 80), sole = PP.sstep(0.02, 0.0, p[1]) * 0.45, hairy = PP.sstep(J[ft][1] * 1.4, J[c][1], p[1]) * 0.12 * noise(p, 300);
        cc[0] *= k * (1 - sole) * (1 - hairy); cc[1] *= k * (1 - sole * 1.1) * (1 - hairy * 1.3); cc[2] *= k * (1 - sole * 1.2) * (1 - hairy * 1.5);
      } });
    layers.push({ name: 'hand' + s, h: 0.0037, k: 0.004, kw: 0.012, prims: PP.handPrims(rig, s, { near: true, col: SKIN }),
      paint(p, n, cc) { const k = 0.92 + 0.16 * noise(p, 120); cc[0] *= k; cc[1] *= k * 0.98; cc[2] *= k * 0.96; } });
  }
  // 环境遮蔽：衣服和身体的大体块（卷发、手指、脚趾这些小东西不算）
  const occ = [...coat.filter((p) => !p.k), ...trs, ...head.slice(0, 4), { a: [0, rig.chinY + 0.66 * P.head, -0.07 * P.head], r: 0.47 * P.head }];
  for (const s of [1, -1]) occ.push(...PP.legPrims(rig, s, 0), ...PP.footPrims(rig, s, { near: false, bare: true }));
  return { rig, layers, occ, hemY };
}

// =====================================================================================================
// 动作：踱步 → 看见鸟、猛一抬头 → 站住、目光跟着鸟从右上转到左上（头、肩、整个身子依次转过来）→ 低头、往回绕一圈走回起点
// =====================================================================================================
/**
 * 时间线（秒，循环 10 秒）：
 *   0.0–2.55  双手背在身后，平视前方，悠闲地走（约 0.55 米 / 秒，每步 0.55 秒）：0.5 秒正背对镜头往里走（参考图一），边走边往右拐，2 秒起侧身朝右
 *   2.3       鸟从画面右上方进来；2.55 他猛一抬头（快、略冲过头再回一点），身子随即往后一仰；2.62 起脚步放慢
 *   3.05, 3.6 两步收住（第二步是并步），3.7 站定；3.0 前后侧身朝右、迈着步仰头看右上方的鸟（参考图二）
 *   3.3–5.0   鸟从他头顶前方掠过、往左边兜一圈：头先跟、肩随后、3.7 起整个身子跟着转（4.0 右脚、4.6 左脚、5.2 右脚三小步碾转），5.3 正面朝镜头
 *   5.3–6.5   正面朝镜头、仰头朝左上看着鸟（6.0 对参考图三）；6.0 后鸟一冲往左飞出画面，6.5 起步，目光还追着鸟
 *   6.7–7.3   低下头、平视；往镜头这边、往左绕一个弯走回起点，9.5–10 拐成背对镜头，接上下一圈
 */
export const TIMELINE = { notice: 2.55, stop: 3.7, turn: [3.6, 4.9], release: [6.7, 7.3], go: 6.5, accel: 0.7, period: 10 };
/** 落脚：[着地时刻, 哪只脚（1 左 / -1 右）, 类型]。w 走、c 并步收住、p 原地碾转（q 是碾转的最后一步）、s 起步。脚不着地的那段（摆动）在着地之前 swing 秒。 */
const STEPS = [
  [0.3, 1, 'w'], [0.85, -1, 'w'], [1.4, 1, 'w'], [1.95, -1, 'w'], [2.5, 1, 'w'], [3.05, -1, 'w'], [3.6, 1, 'c'],
  [3.95, -1, 'p'], [4.45, 1, 'p'], [4.85, -1, 'q', 4.9],
  [7.0, 1, 's'], [7.55, -1, 'w'], [8.1, 1, 'w'], [8.65, -1, 'w'], [9.2, 1, 'w'], [9.75, -1, 'w'],
];
/** 各类步子的参数：swing 摆动时长；lift 抬脚高度（米）；off 蹬地时脚跟抬起的角度（度）；land 落地时脚尖翘起的角度；
 *  place 落脚点取"着地后多少秒"时身体所在处（单脚支撑的中点，脚正好在骨盆下）；lat 两脚间距的一半（米）；toe 脚尖外撇（度）。 */
const KIND = {
  w: { swing: 0.42, lift: 0.032, off: 26, land: -13, place: 0.34, lat: 0.070, toe: 5, ho: 0.24 },
  c: { swing: 0.42, lift: 0.026, off: 22, land: -7, place: 0.34, lat: 0.085, toe: 9, ho: 0.22 },
  p: { swing: 0.42, lift: 0.022, off: 10, land: -3, place: 0.35, lat: 0.088, toe: 10, ho: 0.18 },
  q: { swing: 0.42, lift: 0.020, off: 8, land: -3, place: 0.35, lat: 0.062, toe: 13, ho: 0.18 },   // 碾转的最后一步：两脚收拢、脚尖外撇（站定仰望，参考图三）
  s: { swing: 0.45, lift: 0.030, off: 14, land: -11, place: 0.34, lat: 0.074, toe: 6, ho: 0.2 },
};
let HEEL = 0.125;   // 前脚掌（逆解的钉点）到脚跟着地点的水平距离（米）；bilboMotion 按骨架的脚长重设
let BALL = 0.097;   // 踝到前脚掌（绑定姿势里）

const ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mj = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (10 - 15 * t + 6 * t * t); };   // 最小加加速度的过渡
const wrapPi = (a) => { a %= 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };

/**
 * 两点之间的一段走路的路线（xz 平面）：从 P0 朝 d0（度）出发，到 P1 时朝 d1。朝向沿弧长 s 平滑地变：
 *   θ(s) = d0 + (d1 − d0)·s/L + a·sin(π s/L) + b·sin(2π s/L)，b 给定（弯的分布），L 和 a 由"终点要落在 P1"解出（牛顿法）。
 * 这样弯是匀着拐的（人踱步转弯时转得均匀），不像三次曲线那样把弯都挤到两头。按弧长查表：at(弧长) → { p: [x, z], head（弧度） }。
 */
function walkLeg(P0, P1, d0, d1, b = 0) {
  const N = 240, t0 = d0 * D, dT = (d1 - d0) * D, B = b * D;
  const end = (L, a) => {
    let x = P0[0], z = P0[2]; const h = L / N;
    for (let i = 0; i < N; i++) { const q = (i + 0.5) / N, th = t0 + dT * q + a * Math.sin(Math.PI * q) + B * Math.sin(2 * Math.PI * q); x += Math.sin(th) * h; z += Math.cos(th) * h; }
    return [x - P1[0], z - P1[2]];
  };
  let L = Math.hypot(P1[0] - P0[0], P1[2] - P0[2]) * 1.2, a = 0;
  for (let it = 0; it < 40; it++) {
    const e = end(L, a), eL = end(L + 1e-4, a), eA = end(L, a + 1e-4);
    const j11 = (eL[0] - e[0]) / 1e-4, j21 = (eL[1] - e[1]) / 1e-4, j12 = (eA[0] - e[0]) / 1e-4, j22 = (eA[1] - e[1]) / 1e-4, det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-12) break;
    const dL = (e[0] * j22 - e[1] * j12) / det, dA = (j11 * e[1] - j21 * e[0]) / det;
    L = Math.max(0.05, L - Math.max(-0.5, Math.min(0.5, dL))); a -= Math.max(-0.5, Math.min(0.5, dA));
    if (Math.hypot(e[0], e[1]) < 1e-7) break;
  }
  const pts = [[P0[0], P0[2]]], hs = [t0], h = L / N;
  for (let i = 0; i < N; i++) {
    const q = (i + 0.5) / N, th = t0 + dT * q + a * Math.sin(Math.PI * q) + B * Math.sin(2 * Math.PI * q);
    pts.push([pts[i][0] + Math.sin(th) * h, pts[i][1] + Math.cos(th) * h]);
    hs.push(t0 + dT * ((i + 1) / N) + a * Math.sin(Math.PI * (i + 1) / N) + B * Math.sin(2 * Math.PI * (i + 1) / N));
  }
  const at = (dist) => {
    const x = Math.min(N, Math.max(0, dist / h)), i = Math.min(N - 1, Math.floor(x)), q = x - i;
    return { p: [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q], head: hs[i] + (hs[i + 1] - hs[i]) * q };
  };
  return { len: L, at, bend: a / D };
}

/**
 * 根（脚下地面上、两脚之间的那一点）的位置和朝向：t 的纯函数。返回 rootAt(t) → { x, z, yaw, v（速度，米 / 秒） }，另有 v0、tDecel、legs。
 * 出去的一段 0 → stop：匀速 v0，从 tDecel 起余弦减速到 0；回来的一段 go → 10：余弦加速到 v0 再匀速。v0 和 tDecel 由两段的长度定，首尾速度相同。
 */
export function makeRoute(R, TL) {
  const out = walkLeg(R.start, R.stop, R.headStart, R.headStop, R.bOut), back = walkLeg(R.stop, R.start, R.headGo ?? R.headFace, R.headStart - 360, R.bBack);
  const v0 = back.len / (TL.accel / 2 + TL.period - TL.go - TL.accel), tDecel = 2 * out.len / v0 - TL.stop, Dd = TL.stop - tDecel;
  const distOut = (t) => t <= tDecel ? v0 * t : t >= TL.stop ? out.len : v0 * (tDecel + (t - tDecel) / 2 + Dd / (2 * Math.PI) * Math.sin(Math.PI * (t - tDecel) / Dd));
  const distBack = (t) => { const a = TL.accel, s = t - TL.go; return s <= 0 ? 0 : s >= a ? v0 * (a / 2 + s - a) : v0 * (s / 2 - a / (2 * Math.PI) * Math.sin(Math.PI * s / a)); };
  const unwrapNear = (a, ref) => a + 2 * Math.PI * Math.round((ref - a) / (2 * Math.PI));
  const r = { x: 0, z: 0, yaw: 0, v: 0 };
  const rootAt = (t) => {
    const u = ((t % TL.period) + TL.period) % TL.period;
    if (u < TL.stop) {
      const q = out.at(distOut(u)); r.x = q.p[0]; r.z = q.p[1]; r.yaw = unwrapNear(q.head, R.headStart * D);
      r.v = u <= tDecel ? v0 : v0 * (0.5 + 0.5 * Math.cos(Math.PI * (u - tDecel) / Dd));
      if (u > TL.stop - 0.5) r.yaw = q.head + (R.headStop * D - q.head) * ss((u - TL.stop + 0.5) / 0.5);   // 停下时切线不稳，收到 headStop
    } else if (u < TL.go) {
      r.x = R.stop[0]; r.z = R.stop[2]; r.v = 0;
      r.yaw = (R.headStop + (R.headFace - R.headStop) * mj((u - TL.turn[0]) / (TL.turn[1] - TL.turn[0]))) * D;
    } else {
      const q = back.at(distBack(u)); r.x = q.p[0]; r.z = q.p[1];
      const g = (u - TL.go) / (TL.period - TL.go);
      r.yaw = unwrapNear(q.head, (R.headFace + (R.headStart - 360 - R.headFace) * g) * D);
      if (u < TL.go + 0.6) r.yaw = R.headFace * D + (r.yaw - R.headFace * D) * ss((u - TL.go) / 0.6);   // 起步时边走边转过去
      r.v = u - TL.go < TL.accel ? v0 * (0.5 - 0.5 * Math.cos(Math.PI * (u - TL.go) / TL.accel)) : v0;
    }
    return r;
  };
  return { rootAt, v0, tDecel, legs: [out.len, back.len], bends: [out.bend, back.bend] };
}

/**
 * 脚：每只脚的一串落脚点（世界坐标的前脚掌位置、朝向），支撑时钉死不动，摆动时沿弧线挪到下一个落脚点。
 * 着地时脚跟先着地、脚尖翘起，再以脚跟为轴放平；离地前以前脚掌为轴抬脚跟（蹬地）。返回 footAt(s, t) → { x, z, yaw, heel, lift, w（承重 0..1）, ax, az（踝）}。
 */
function makeFeet(route, TL) {
  const P = TL.period, feet = { 1: [], [-1]: [] };
  for (const [tc, s, kind, atT] of STEPS) {
    const K = KIND[kind], r = route.rootAt(atT ?? tc + K.place), yaw = r.yaw, fy = yaw + s * K.toe * D;
    const ax = r.x + Math.cos(yaw) * s * K.lat, az = r.z - Math.sin(yaw) * s * K.lat;   // 根的左方 = (cos, -sin)
    feet[s].push({ t: tc, K, yaw: fy, x: ax + Math.sin(fy) * BALL, z: az + Math.cos(fy) * BALL });
  }
  const st = { x: 0, z: 0, yaw: 0, heel: 0, lift: 0, w: 1, ax: 0, az: 0 };
  const footAt = (s, t) => {
    const u = ((t % P) + P) % P, L = feet[s], n = L.length;
    let i = n - 1; for (let k = 0; k < n; k++) if (L[k].t <= u) i = k;
    const prev = L[i], next = L[(i + 1) % n], tPrev = prev.t <= u ? prev.t : prev.t - P, tNext = next.t > u ? next.t : next.t + P;
    const lift0 = tNext - next.K.swing;
    if (u < lift0) {
      // 支撑：先以脚跟为轴放平，最后以前脚掌为轴抬脚跟
      const tau = u - tPrev, a = prev.K.land * D * (1 - ss(tau / 0.13)), hoS = lift0 - next.K.ho;
      const back = HEEL * (1 - Math.cos(a));
      st.x = prev.x - Math.sin(prev.yaw) * back; st.z = prev.z - Math.cos(prev.yaw) * back; st.yaw = prev.yaw;
      st.lift = -HEEL * Math.sin(a); st.heel = a;
      if (u > hoS) st.heel = next.K.off * D * ss((u - hoS) / next.K.ho) * (0.6 + 0.4 * ss((u - hoS) / next.K.ho));
      st.w = Math.min(ss(tau / 0.1), ss((lift0 - u) / 0.14));
    } else {
      // 摆动：前脚掌沿弧线挪过去，脚跟的角度从蹬地的抬起变成落地的翘起
      const q = (u - lift0) / next.K.swing, h = mj(q), a1 = next.K.land * D;
      const back = HEEL * (1 - Math.cos(a1)), ex = next.x - Math.sin(next.yaw) * back, ez = next.z - Math.cos(next.yaw) * back;
      st.x = prev.x + (ex - prev.x) * h; st.z = prev.z + (ez - prev.z) * h;
      st.yaw = prev.yaw + wrapPi(next.yaw - prev.yaw) * h;
      st.heel = next.K.off * D * (1 - ss(q / 0.55)) + a1 * ss((q - 0.35) / 0.65);
      st.lift = next.K.lift * Math.pow(Math.sin(Math.PI * Math.min(1, q * 1.08)), 0.8) + (-HEEL * Math.sin(a1)) * ss((q - 0.5) / 0.5);
      st.w = 0;
    }
    st.ax = st.x - Math.sin(st.yaw) * BALL; st.az = st.z - Math.cos(st.yaw) * BALL;
    return st;
  };
  return { footAt, feet };
}

/** 比尔博的动作（t 的纯函数，周期 10 秒）。birdAt(t) → 鸟的世界坐标（注视的目标）。返回 { pose(t), rootAt, footAt }。 */
export function bilboMotion(rig, route, birdAt, ground = 0) {
  const TL = TIMELINE, P = TL.period, J = rig.J;
  BALL = J[PP.B.toesL][2] - J[PP.B.footL][2]; HEEL = 0.65 * rig.P.foot;
  const R = makeRoute(route, TL), F = makeFeet(R, TL), rootAt = R.rootAt, footAt = F.footAt;
  // 承重的中心（两只脚的踝按承重加权）在根的局部坐标里的左右偏移：骨盆往承重的那只脚挪
  const supportX = (t) => {
    const r = rootAt(t), rx = r.x, rz = r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    let sw = 0, sx = 0;
    for (const f of [1, -1]) { const q = footAt(f, t), w = 0.02 + q.w; sw += w; sx += w * ((q.ax - rx) * c - (q.az - rz) * s); }
    return sx / sw;
  };
  const sway = PP.bakeSpring((t) => supportX(t + 0.12), P, { f: 1.5, z: 0.75, rate: 60 });
  const speed = (t) => rootAt(t).v;
  const spLag = PP.bakeSpring(speed, P, { f: 1.2, z: 0.6, rate: 60 });
  // 注视：鸟相对身体（根）的方位和仰角（近似：头在根的正上方 0.93 米）
  const birdRel = (t) => {
    const r = rootAt(t), b = birdAt(t - 0.06), dx = b[0] - r.x, dy = b[1] - (ground + 0.93), dz = b[2] - r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    return { yaw: Math.atan2(lx, lz), pitch: -Math.atan2(dy, Math.hypot(lx, lz)), lx, ly: dy, lz };
  };
  // 注意力：看见鸟的那一刻猛地拉满（弹簧欠阻尼：略冲过头再回来），鸟飞远后慢慢放下
  const attT = (t) => { const u = ((t % P) + P) % P; return u < TL.notice ? 0 : u < TL.release[0] ? 1 : 1 - ss((u - TL.release[0]) / (TL.release[1] - TL.release[0])); };
  const att = PP.bakeSpring(attT, P, { f: 2.6, z: 0.55, rate: 60 });
  const att2 = PP.bakeSpring(att, P, { f: 2.0, z: 0.75, rate: 60 });   // 全身"一顿"的反应（比头慢一拍）
  // 肩（脊柱 + 胸）跟着转：取鸟方位超出 ±25° 的部分的六成（头先转，转不过来了肩才跟），限制在 ±38°；比头慢（弹簧）
  const torsoT = (t) => { const a = Math.min(1.2, Math.max(0, attT(t))); const y = birdRel(t).yaw, ex = Math.sign(y) * Math.max(0, Math.abs(y) - 0.44); return a * Math.max(-0.66, Math.min(0.66, 0.6 * ex + 0.1 * y)); };
  const torso = PP.bakeSpring(torsoT, P, { f: 1.0, z: 0.85, rate: 60 });
  const lean = PP.bakeSpring((t) => attT(t) * Math.max(0, -birdRel(t).pitch), P, { f: 1.8, z: 0.85, rate: 60 });
  const hy = PP.drift(P, 13, [2, 3, 5]), hp = PP.drift(P, 14, [1, 2, 4]), wind = PP.drift(P, 17, [2, 3, 5]), fl = PP.drift(P, 15, [2, 3]);
  // 双手背在身后：左手握着右手腕（腕的目标点跟着腰，绑定姿势里的坐标）
  const hipY = rig.hipY;
  const HAND = { 1: [0.045, hipY + 0.035, -0.135], [-1]: [-0.040, hipY + 0.022, -0.147] };
  const pose = {
    root: { pos: [0, 0, 0], yaw: 0 }, pelvis: { d: [0, 0, 0], rot: [0, 0, 0] }, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], skirt: [0, 0, 0],
    armL: { hand: [0, 0, 0], space: 'spine', pole: [1.0, -0.35, -0.3], wrist: [0, 0, 0], curl: 0.5, twist: 0 },
    armR: { hand: [0, 0, 0], space: 'spine', pole: [-1.0, -0.35, -0.3], wrist: [0, 0, 0], curl: 0.5, twist: 0 },
    footL: { p: [0, 0], y: 0, yaw: 0, heel: 0, lift: 0 }, footR: { p: [0, 0], y: 0, yaw: 0, heel: 0, lift: 0 }, breath: 0,
  };
  const qc = new THREE.Quaternion(), q1 = new THREE.Quaternion(), eu = new THREE.Euler(), dv = new THREE.Vector3();
  const rotE = (q, r) => q.setFromEuler(eu.set(r[1], r[0], r[2], 'YXZ'));
  const BOB = STEPS.filter((s) => s[2] !== 'p' && s[2] !== 'q').map((s) => s[0]);
  const fn = (t) => {
    const u = ((t % P) + P) % P, r = rootAt(u), c = Math.cos(r.yaw), s = Math.sin(r.yaw), br = PP.breath(t, P / 3, 0.15);
    const A = att(u), A2 = att2(u), V = r.v / R.v0;
    pose.root.pos[0] = r.x; pose.root.pos[1] = ground; pose.root.pos[2] = r.z; pose.root.yaw = r.yaw;
    // ---- 脚：世界坐标 → 根的局部坐标
    const zs = {};
    for (const f of [1, -1]) {
      const q = footAt(f, u), Fp = f > 0 ? pose.footL : pose.footR, dx = q.x - r.x, dz = q.z - r.z;
      Fp.p[0] = dx * c - dz * s; Fp.p[1] = dx * s + dz * c; Fp.yaw = wrapPi(q.yaw - r.yaw); Fp.heel = q.heel; Fp.lift = q.lift; Fp.y = 0;
      zs[f] = (q.ax - r.x) * s + (q.az - r.z) * c;
    }
    // ---- 骨盆：往承重的脚挪；脚步交替时上下起伏（双脚着地时最低）；跨步时骨盆随前伸的腿转一点、摆动腿那侧的髋落下一点
    let bob = 0; for (const tc of BOB) { let d = u - tc - 0.05; d -= P * Math.round(d / P); bob += Math.exp(-((d / 0.11) ** 2)); }
    const sw = sway(u);
    pose.pelvis.d[0] = 0.55 * sw + 0.002 * hy(t);
    pose.pelvis.d[1] = -0.005 * Math.min(1, V * 1.5) - 0.012 * bob * Math.min(1, V * 1.3 + 0.2) + 0.0012 * br - 0.004 * A2;
    pose.pelvis.d[2] = 0.010 * A2 + 0.004 * V;   // 仰头时胯往前送、身子往后仰（重心不往后掉）
    const pyaw = Math.max(-0.1, Math.min(0.1, 0.24 * (zs[-1] - zs[1])));
    pose.pelvis.rot[0] = pyaw; pose.pelvis.rot[1] = (2.0 * V + 1.0 - 5 * A2) * D; pose.pelvis.rot[2] = 1.4 * sw;
    // ---- 上身：走路时略前倾、胸挺着（手背在身后），肩和骨盆反着转；看鸟时肩跟着转、身子往后仰
    const TY = torso(u), LN = lean(u);
    pose.spine[0] = -0.35 * pyaw + 0.4 * TY; pose.spine[1] = (1.5 * V - 1.5 - 0.08 * LN / D) * D + (-0.004 * br); pose.spine[2] = 0.4 * sw;
    pose.chest[0] = -0.45 * pyaw + 0.6 * TY; pose.chest[1] = (-4.5 - 3.5 * A2 + 1.5 * (A2 - A)) * D - 0.14 * LN - 0.008 * br; pose.chest[2] = 0.3 * sw;
    // ---- 头：算出胸的朝向，把注视方向换到胸的坐标里，直接解出颈、头的转角（真的对着鸟；超出颈的极限的部分由上面的肩补）
    rotE(qc, pose.pelvis.rot); qc.multiply(rotE(q1, pose.spine)); qc.multiply(rotE(q1, pose.chest));
    const bR = birdRel(u);
    dv.set(bR.lx, bR.ly - (pose.pelvis.d[1] + 0.0), bR.lz).applyQuaternion(qc.clone().invert());
    const bYaw = Math.atan2(dv.x, dv.z), bPitch = -Math.atan2(dv.y, Math.hypot(dv.x, dv.z));
    // 平视：朝走的方向、略往下（换到胸的坐标里，这样走路时肩扭来扭去，头仍然稳稳地朝前）
    dv.set(0.03 * hy(t), -0.06 + 0.03 * hp(t), 1).applyQuaternion(qc.clone().invert());
    const nYaw = Math.atan2(dv.x, dv.z), nPitch = -Math.atan2(dv.y, Math.hypot(dv.x, dv.z));
    const yawH = Math.max(-1.35, Math.min(1.35, nYaw + (bYaw - nYaw) * A)), pitchH = Math.max(-0.95, Math.min(0.5, nPitch + (bPitch - nPitch) * A));   // 颈往左右 ±77°、往后仰到 54°（再往上靠眼睛）
    // 仰头时颈根略往前送、仰的角度都放在头（寰枕）上：头留在肩的正上方，不往后倒到背后去（总的俯仰不变，所以仍对准鸟）
    const nk = Math.max(0, -pitchH) * 0.5 * A;
    pose.neck[0] = yawH; pose.neck[1] = nk; pose.neck[2] = -0.12 * yawH * A;
    pose.head[0] = 0; pose.head[1] = pitchH - nk; pose.head[2] = -0.16 * yawH * A + 0.01 * hy(t);   // 仰头侧看时头往那边歪一点
    // ---- 手：背在身后，腕跟着腰；呼吸和身子起伏时手指、手腕有一点小动作
    for (const f of [1, -1]) {
      const Ar = f > 0 ? pose.armL : pose.armR, h = HAND[f];
      Ar.hand[0] = h[0] + 0.004 * fl(t + f); Ar.hand[1] = h[1] + 0.006 * A2 + 0.003 * br; Ar.hand[2] = h[2] - 0.006 * A2;
      Ar.wrist[0] = f * 0.25; Ar.wrist[1] = 0.15; Ar.wrist[2] = f * 0.6; Ar.twist = f * -0.9; Ar.curl = (f > 0 ? 0.85 : 0.55) + 0.1 * fl(t);
    }
    // ---- 下摆：速度变了往前 / 往后甩（慢一拍），走路时随骨盆的扭转晃
    pose.skirt[0] = -0.5 * pyaw; pose.skirt[1] = (0.35 * (r.v - spLag(u)) + 0.4 * D * wind(t)); pose.skirt[2] = -0.9 * (sw - sway(u - 0.15)) + 0.3 * D * wind(t + 1.3);
    pose.breath = br;
    return pose;
  };
  return { pose: fn, rootAt, footAt, route: R, birdRel, att };
}

export function build() {
  const t0 = performance.now();
  const { rig, layers, occ } = bilboLayers(), sink = new PP.Sink(), t1 = performance.now(), ao = PP.makeOccluder(occ, 0.03, rig.H / 1.05), stats = { layers: {}, aoMs: 0 };
  stats.aoMs = Math.round(performance.now() - t1);
  const groups = [];   // [起始索引, 个数, 材质]：头发一个材质，其余一个
  for (const L of layers) {
    const a = performance.now(), i0 = sink.idx.length, r = PP.meshLayer(L, sink, { ao });
    stats.layers[L.name] = { ...r, ms: Math.round(performance.now() - a) };
    const mi = L.hair ? 1 : 0, g = groups[groups.length - 1];
    if (g && g[2] === mi) g[1] += sink.idx.length - i0; else groups.push([i0, sink.idx.length - i0, mi]);
  }
  // 材质：都只受场景里那盏太阳和天光。布和皮肤：包裹漫反射让背光面不死、逆光边上一圈暖的绒边（sheen）；
  // 头发：绒边更亮更金，另加逆光透射——迎着太阳的薄边透出红金色（"被照透"）
  const body = PP.figureMaterial({ wrap: 0.45, trans: 0.35, rim: 1.0, sheenColor: new THREE.Color(0.55, 0.36, 0.22), sheenRoughness: 0.45 });
  const hair = PP.figureMaterial({ wrap: 0.5, trans: 1.2, rim: 1.4, roughness: 0.8, sheenColor: new THREE.Color(0.75, 0.50, 0.28), sheenRoughness: 0.38 });
  const batch = PP.makeBatch(sink, [rig], [body, hair]);
  for (const [s, n, mi] of groups) batch.mesh.geometry.addGroup(s, n, mi);
  const [x, , z] = LAYOUT.bilbo, y = onPlatform(x, z) ? 0 : Math.max(0, height(x, z));
  const motion = bilboMotion(rig, bilboRoute, birdAt, y);
  const group = new THREE.Group(); group.name = 'figures';
  group.add(batch.mesh);
  const update = (t) => { batch.pose(0, motion.pose(t)); batch.commit(); };
  update(SHOT.match);
  stats.ms = Math.round(performance.now() - t0); stats.triangles = sink.triangles; stats.vertices = sink.count;
  group.userData.stats = stats; group.userData.rig = rig; group.userData.motion = motion;
  return { group, update };
}
