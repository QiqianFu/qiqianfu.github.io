// 石材纹理：路面的小石砖、建筑的大石砖、破败的痕迹。对外接口（street-page.js 只用这些）：
//   STONE_READY                    做好之前是 false：页面仍用素模的纯色材质
//   applyStone(ctx) → { info, tiles(name), swap(on) }
//                                  ctx = { stage, set, facade, CLAY }；把布景和立面上的石头材质换成带纹理的。
//                                  地址里带 ?clay=1 时页面不调用它（看素模）。人和马不归它管。
//     info          烘焙耗时、贴图尺寸与显存、每像素采样次数
//     tiles(name)   把烘好的贴图画成一张图存到 docs/stills/<name>.png（看贴图本身）
//     swap(on)      false 换回素模材质、true 换回石材（同一页面里交替量开销用）
//   _bake.bakeWall() / _bake.bakePave()   调试用：单独烘贴图、量烘焙耗时
//
// 做法（“贴图优先于实时计算”）：
//   1. 载入时在 CPU 上烘三组贴图，片元里只采样：
//      墙（大石砖）2048×1024，覆盖 10.24 × 5.12 米（每米 200 像素）：
//        wallA = 反照率（sRGB）+ 粗糙度（A）；wallN = 法线 xy + 遮蔽（B）+ 每块石头的随机键（A）。
//      路面（小石砖）1024×1024，覆盖 2.56 × 2.56 米（每米 400 像素）：
//        paveA = 反照率 + 粗糙度；paveN = 法线 xy + 随机键（B）+ 干草覆盖（A）。
//      大尺度（世界坐标，俯视 512×512 覆盖 104 × 104 米，每格 0.2 米）：
//        macroWall（半浮点、最近邻）= 墙脚路面高度、窗台下流痕的起点高度、两道腰线下流痕的起点高度；
//        macroGround（8 位、mipmap）= 踩亮（路中间）、脏（墙脚与角落、成片的土渍）、干草的多少、墙脚的遮蔽。
//      砌体图案按 Substance Designer 的 tile sampler → 高度 → 法线 / 遮蔽 的流程在 CPU 上复现：
//        先排皮（同一皮等高、皮与皮不等高）、每皮排块（错缝），再逐像素求“到本块四边的距离”，
//        由它得出灰缝、倒角、缺角、崩边；石面加低幅噪声起伏、大理石斜纹、细裂纹；高度 → 法线、模糊高度 → 遮蔽。
//   2. 石缝按世界坐标排：竖直面 u = 沿墙方向（由面法线转 90°）的世界坐标、v = 世界高度，
//      所以墙和塞进去的构件的水平灰缝连续，也不依赖模型 uv。这个“石材坐标”在 applyStone 里按三角形算好，
//      作为顶点属性 sUV / sTan 加到网格上（不动任何顶点位置）；弯曲面（柱身、拱腹、圆线脚）改用构件自带的米制 uv。
//      路面在片元里由世界 xz 转到“沿街 / 横街”的坐标（A、B 两段各一套，在 V 字的分角线上分界），一排排横着铺。
//   3. 消除重复：同一张砌体图每次平铺时，按“平铺格 + 每块的随机键”重新洗每块石头的明暗（每皮的接缝选在灰缝上，
//      不会把一块石头切成两半）；再叠上世界坐标的大尺度变化（脏、流痕、踩亮），它们不随贴图重复。
//   渲染质感（fx，见 street/fx.js）：环境反射探针、粗糙度变化、回潮与积水、雨痕、裂缝、剥落、苔与积灰；?fxoff=all 关掉后与原来逐像素相同。
//   开着时墙每像素多 5–6 次采样（噪声贴图 ×4–5、墙头高度、背阴图），路面多 3 次。
//   每个像素 3 次贴图采样（两张砌体图 + 一张大尺度图）。不改几何；路面网格按三角形拆成“路面”和“台阶 / 平台”两个网格（+1 个网格）。
import * as THREE from 'three';
import { rng } from './stage.js';
import { fbm } from '../noise.js';
import { FX, FXK, fxOn, fxAny, fxDefines, fxKey, FX_PARS, FX_WALL_PARS, FX_WALL, FX_ROAD, FX_SPEC_AA, createStreetEnv } from './fx.js';

export const STONE_READY = true;

// ---------------------------------------------------------------- 关键数字
/** 墙的砌体贴图：像素与覆盖的米数、皮高与块长的范围（米）、灰缝半宽、倒角。 */
const WALL = {
  W: 2048, H: 1024, PW: 10.24, PH: 5.12,
  course: [0.26, 0.66],        // 一皮的高度
  block: [0.42, 1.45],         // 一块的长度
  stagger: 0.14,               // 上下两皮的竖缝至少错开这么多
  joint: [0.0035, 0.0065],     // 灰缝半宽（整条缝 0.7–1.3 厘米）
  bevel: [0.016, 0.042],       // 石块边上的圆角宽度（磨圆的棱）
  groutDepth: 0.02,            // 灰缝比石面低多少
  albedo: [0.630, 0.618, 0.590], // 石面的颜色（线性）
  mean: 0.635,                 // 烘好后整张图的平均亮度缩放到这个值（着色器里的墙脚、流痕再压低一点，屏幕上约 0.6）；暗处的材质按 CLAY 的比例乘下去
  grout: [0.45, 0.43, 0.40],
  normal: 0.7,                 // 法线强度（高度差 → 斜率的倍数）
  cracks: 22,                  // 每张图的细裂纹条数
};
/** 路面的小石砖贴图。 */
const PAVE = {
  W: 1024, H: 1024, P: 2.56,
  row: [0.095, 0.130],         // 一排的宽（沿街方向）
  sett: [0.090, 0.165],        // 一块的长（横街方向）
  stagger: 0.03,
  joint: [0.004, 0.009],       // 缝的半宽（另外每块四边各自再缩进 0–1.2 厘米，缝宽不匀）
  round: [0.012, 0.032],       // 石块四角、四边的圆角（每块不同）
  dome: 0.008,                 // 石面中间鼓起（被踩磨圆）
  groutDepth: 0.016,
  albedo: [0.385, 0.372, 0.350],
  mean: 0.37,                  // 整张图的平均亮度（线性）
  dirt: [0.165, 0.145, 0.115], // 缝里的土
  straws: 3600,                // 干草的根数（成团撒）
};
/** 大尺度贴图：覆盖的世界范围（米）与分辨率。 */
const MACRO = { x0: -48, z0: -82, size: 104, N: 512 };
/** 材质：每种素模材质换成带纹理的之后，反照率相对墙的贴图乘多少；各种痕迹的强度。 */
const LOOK = {
  stone: { tint: 1.0, shuffle: 0.28, drip: 1.0, foot: 1.0, rough: 1.0 },
  stoneDark: { tint: 0.42 / 0.60, shuffle: 0.16, drip: 0.0, foot: 0.6, rough: 1.0 },
  shade: { tint: 0.12 / 0.60, shuffle: 0.10, drip: 0.0, foot: 0.3, rough: 1.05 },
  steps: { tint: 0.44 / 0.60, shuffle: 0.18, drip: 0.0, foot: 0.4, rough: 1.0 },
  road: { tint: 1.0, shuffle: 0.22, rough: 1.0 },
};
const ANISO = 8;
/**
 * 对着电影截图（cvloop/refs/white-city/street-*.png）校过的"白城"观感，?fxoff=film 关掉（回到校对前）：
 * 电影里的街道是晒得发白的石灰石——墙和路面几乎一样亮（路面是磨光、落了一层白灰的石板，不是深色的碎石路），
 * 背阴的墙被对面受光的白墙和路面照亮，是浅灰而不是深灰；石块之间的明暗差很小，看到的主要是细缝和竖向的水渍。
 *   tint     各材质反照率的倍数（石头 0.60 → 约 0.75；路面 0.37 → 约 0.62）
 *   shuffle  每块石头明暗差的倍数
 *   hemi     天光：强度与上下两半的颜色（下半球 = 被照亮的白石反上来的光，调亮、偏暖）
 *   sun      太阳的强度；exposure 曝光
 */
const FILM = fxOn('film') ? {
  tint: { stone: 1.31, stoneDark: 1.03, shade: 0.80, steps: 1.55, road: 1.91 },
  shuffle: 0.39,
  hemi: { k: 1.39, sky: [0.79, 0.89, 0.96], ground: [0.83, 0.80, 0.71] },
  sun: 4.45, exposure: 0.81,
} : null;
/**
 * 部位的砌法（stage.js 的 PART；尺寸是米）。缝由着色器按部位的 (s, t) 解析地画（带抗锯齿），石面用 bakeWall 顺带烘的不分缝石面贴图。
 *   shaft     柱身：一节节鼓石，只有横缝；鼓石高 ≈ 柱径 × drum；柱径 < mono 的细柱是一整根
 *   archFace  拱石：放射状的缝（s = 常数），块数取奇数、拱顶正中一块拱心石（宽度按圈随机，相邻几圈的缝不会在拱顶对齐）；
 *             每块沿内沿弧长约 voussoir；起拱点以下的直腿改成竖直叠砌，每块高 leg[0]..leg[0]+leg[1]
 *   soffit    拱腹：与正面同一套拱石缝；进深方向每 depth[0]..+depth[1] 一道缝，相邻两条拱石错开半块
 *   moulding  线脚：顺走向的长条石，只有横断的缝；直的每 mould[0]、沿拱弯的每 mould[1]
 *   roof      披檐：石板，一排排顺坡往下（排宽 slate[0]），每块宽 slate[1]，上下排错开
 *   block     整块石头：无缝，按它的随机数定明暗
 *   pier      方墩：一皮一块整石叠起来，皮高 pier[0] ×（1 ± pier[1] / 2），绕墩四面同一高度；约 pier[2] 的皮是两块拼的（一条竖缝，上下皮错开）
 *   thinRing  共面的拱石圈若宽不到这么多（小拱廊约 0.10 米），画成一圈连续的细券、不分块
 */
const PARTS = { drum: 1.3, mono: 0.22, voussoir: 0.55, minVoussoirs: 5, thinRing: 0.12, leg: [0.36, 0.10], depth: [0.55, 0.15], mould: [1.6, 0.5], slate: [0.42, 0.48], pier: [0.43, 0.22, 0.28] };
/** 不分缝石面上的大理石纹走向（整张图里的周期数，保证可平铺）。 */
const PART_FACE = { veinX: 12, veinY: 7 };
/**
 * 直射光按"几何法线 · 太阳方向"在这个区间里平滑淡出（余弦低于下限不受直射光，高于上限照常）。
 * 两个作用：法线贴图让背光面个别像素转向太阳时不冒亮斑；阳光几乎贴着墙面照时（A 段左墙余弦约 0.11）
 * 阴影图的走样（竖向毛刺）被压掉——这样的面本来直射光就很弱，拿掉它整体明暗几乎不变，主要靠天光。
 */
const GRAZE = [0.06, 0.28];

// ---------------------------------------------------------------- 烘焙用的小工具
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/** 可平铺的值噪声：整张图 W×H 上 cx × cy 个格子（首尾相接），结果乘 amp 加到 out 上。 */
function pnoise(W, H, cx, cy, seed, out, amp = 1) {
  const R = rng(seed), g = new Float32Array(cx * cy);
  for (let i = 0; i < g.length; i++) g[i] = R();
  const xa = new Int32Array(W), xb = new Int32Array(W), xw = new Float32Array(W);
  for (let i = 0; i < W; i++) {
    const f = ((i + 0.5) * cx) / W, k = Math.floor(f), t = f - k;
    xa[i] = k % cx; xb[i] = (k + 1) % cx; xw[i] = t * t * t * (t * (t * 6 - 15) + 10);
  }
  for (let j = 0; j < H; j++) {
    const f = ((j + 0.5) * cy) / H, k = Math.floor(f), t = f - k, yw = t * t * t * (t * (t * 6 - 15) + 10);
    const r0 = (k % cy) * cx, r1 = ((k + 1) % cy) * cx, o = j * W;
    for (let i = 0; i < W; i++) {
      const a = g[r0 + xa[i]], b = g[r0 + xb[i]], c = g[r1 + xa[i]], d = g[r1 + xb[i]], w = xw[i];
      const top = a + (b - a) * w, bot = c + (d - c) * w;
      out[o + i] += amp * (top + (bot - top) * yw);
    }
  }
  return out;
}
/** 可平铺的分形噪声，约 0..1（倍频格子数翻倍）。 */
function pfbm(W, H, cx, cy, oct, seed) {
  const out = new Float32Array(W * H);
  let a = 0.5, n = 0;
  for (let k = 0; k < oct; k++) { pnoise(W, H, cx << k, cy << k, seed + k * 977, out, a); n += a; a *= 0.5; }
  for (let i = 0; i < out.length; i++) out[i] /= n;
  return out;
}
/** 可平铺的盒式模糊（横竖各一遍，半径 r 像素）。 */
function blurWrap(src, W, H, r) {
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H), k = 1 / (2 * r + 1);
  for (let j = 0; j < H; j++) {
    const o = j * W; let s = 0;
    for (let i = -r; i <= r; i++) s += src[o + ((i + W) % W)];
    for (let i = 0; i < W; i++) { tmp[o + i] = s * k; s += src[o + ((i + r + 1) % W)] - src[o + ((i - r + W) % W)]; }
  }
  for (let i = 0; i < W; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += tmp[((j + H) % H) * W + i];
    for (let j = 0; j < H; j++) { out[j * W + i] = s * k; s += tmp[((j + r + 1) % H) * W + i] - tmp[((j - r + H) % H) * W + i]; }
  }
  return out;
}
/** 在可平铺的遮罩上画一段粗 wd 像素的线（端点是像素坐标，可越界，按平铺折回）：mask = max(mask, val)。 */
function drawSeg(mask, W, H, x0, y0, x1, y1, wd, val) {
  const r = wd / 2 + 1, lx = Math.floor(Math.min(x0, x1) - r), hx = Math.ceil(Math.max(x0, x1) + r);
  const ly = Math.floor(Math.min(y0, y1) - r), hy = Math.ceil(Math.max(y0, y1) + r);
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9;
  for (let y = ly; y <= hy; y++) for (let x = lx; x <= hx; x++) {
    const px = x + 0.5, py = y + 0.5, t = clamp(((px - x0) * dx + (py - y0) * dy) / L2, 0, 1);
    const d = Math.sqrt((px - x0 - dx * t) ** 2 + (py - y0 - dy * t) ** 2), c = clamp(wd / 2 + 0.5 - d, 0, 1);
    if (c <= 0) continue;
    const o = (((y % H) + H) % H) * W + (((x % W) + W) % W), v = val * c;
    if (v > mask[o]) mask[o] = v;
  }
}
/** 一行（周期 P）里排块：n 块，长度在 [lo, hi] 里随机、总长正好是 P，整体错开一个随机量。返回排好序的接缝位置。 */
function lineJoints(R, P, lo, hi, avoid, minGap) {
  const n = Math.max(3, Math.round(P / ((lo + hi) / 2)));
  let best = null, bestBad = Infinity;
  for (let tries = 0; tries < 300; tries++) {
    const len = []; let s = 0;
    for (let i = 0; i < n; i++) { const l = lo + (hi - lo) * Math.pow(R(), 1.15); len.push(l); s += l; }
    const k = P / s;
    if (len.some((l) => l * k < lo * 0.9 || l * k > hi * 1.08)) continue;
    const off = R() * P, js = []; let c = off;
    for (const l of len) { js.push(c % P); c += l * k; }
    js.sort((a, b) => a - b);
    // 和上下皮离得太近的竖缝数：取最少的那一组（小石砖排得密，不可能全部错开）
    const bad = js.filter((x) => avoid.some((y) => { const d = Math.abs(x - y) % P; return Math.min(d, P - d) < minGap; })).length;
    if (bad < bestBad) { best = js; bestBad = bad; }
    if (bad === 0) break;
  }
  return best;
}
/** 把一行的接缝位置展开成逐列的表：每个像素列属于哪一块、离左缝和右缝各多少米。 */
function columnTable(js, W, P) {
  const px = P / W, bi = new Int32Array(W), dl = new Float32Array(W), dr = new Float32Array(W), n = js.length;
  for (let i = 0; i < W; i++) {
    const x = (i + 0.5) * px;
    let k = n - 1;
    for (let m = 0; m < n; m++) if (js[m] <= x) k = m;
    const a = js[k], b = k + 1 < n ? js[k + 1] : js[0] + P;
    const xa = x >= a ? x : x + P;
    bi[i] = k; dl[i] = xa - a; dr[i] = b - xa;
  }
  return { bi, dl, dr };
}
/** 圆角矩形的“到边距离”：四条边的距离 l r b t，四角按半径 rc 磨圆。 */
function rrDist(l, r, b, t, rc) {
  const cx = Math.min(l, r), cy = Math.min(b, t);
  if (cx < rc && cy < rc) return rc - Math.sqrt((rc - cx) * (rc - cx) + (rc - cy) * (rc - cy));
  return Math.min(cx, cy);
}
const toByte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
const lin2srgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
/** 线性 → sRGB 的查表（0..1.2 的线性值，4096 级）。 */
const SRGB_LUT = (() => { const t = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) t[i] = toByte(lin2srgb(i / 4096)); return t; })();
const srgbByte = (v) => SRGB_LUT[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096) | 0];

/** 由高度图算法线（可平铺），写进 RG。sx、sy：每像素多少米。 */
function normalsInto(h, W, H, px, k, out) {
  for (let j = 0; j < H; j++) {
    const jm = ((j - 1 + H) % H) * W, jp = ((j + 1) % H) * W, o = j * W;
    for (let i = 0; i < W; i++) {
      const im = (i - 1 + W) % W, ip = (i + 1) % W;
      const nx = (-(h[o + ip] - h[o + im]) / (2 * px)) * k, ny = (-(h[jp + i] - h[jm + i]) / (2 * px)) * k;
      const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      out[(o + i) * 4] = toByte(0.5 + 0.5 * nx * l); out[(o + i) * 4 + 1] = toByte(0.5 + 0.5 * ny * l);
    }
  }
}

/** 反照率 × 遮蔽 → sRGB 字节写进 A 的 RGB；整体缩放到平均亮度（线性）正好是 target。返回缩放后的平均值。 */
function packAlbedo(alb, mul, target, A) {
  const n = mul.length; let sum = 0;
  for (let o = 0; o < n; o++) sum += (0.2126 * alb[o * 3] + 0.7152 * alb[o * 3 + 1] + 0.0722 * alb[o * 3 + 2]) * mul[o];
  const k = target / (sum / n); let s2 = 0;
  for (let o = 0; o < n; o++) {
    const m = mul[o] * k, r = Math.min(1, alb[o * 3] * m), g = Math.min(1, alb[o * 3 + 1] * m), b = Math.min(1, alb[o * 3 + 2] * m);
    s2 += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    A[o * 4] = srgbByte(r); A[o * 4 + 1] = srgbByte(g); A[o * 4 + 2] = srgbByte(b);
  }
  return s2 / n;
}

// ---------------------------------------------------------------- 墙：大石砖
/**
 * 烘墙的砌体贴图。返回 { A, N, courses: [{ top, seam }] }。
 * 皮：高度在 WALL.course 里随机、总高正好一张图；每皮的块长在 WALL.block 里随机、与上下皮的竖缝错开。
 * 每块石头：色调（偏暖 / 偏冷）、明暗、倒角宽、石面鼓起、大理石纹的方向与疏密、四个角各自缺多少；
 * 约 9% 是风化得更暗更糙的，约 5% 是后来补的（颜色干净偏暖、边角利落）。
 */
function bakeWall(seed = 11) {
  const { W, H, PW, PH } = WALL, px = PW / W, R = rng(seed);
  // 排皮
  const hs = []; let s = 0;
  while (s < PH - 0.2) { const h = lerp(WALL.course[0], WALL.course[1], R() < 0.25 ? R() * 0.25 : Math.pow(R(), 0.8)); hs.push(h); s += h; }
  const k = PH / s, courses = []; let y = 0;
  for (const h of hs) { courses.push({ y0: y, y1: y + h * k }); y += h * k; }
  courses[courses.length - 1].y1 = PH;
  let prev = [];
  for (let c = 0; c < courses.length; c++) {
    const avoid = c === courses.length - 1 ? prev.concat(courses[0].js) : prev;
    courses[c].js = lineJoints(R, PW, WALL.block[0], WALL.block[1], avoid, WALL.stagger);
    prev = courses[c].js;
  }
  // 每块的属性
  const blocks = [];
  for (const C of courses) {
    C.tab = columnTable(C.js, W, PW); C.b0 = blocks.length;
    C.seam = C.js[Math.floor(R() * C.js.length)];
    for (let i = 0; i < C.js.length; i++) {
      const kind = R() < 0.14 ? 1 : R() < 0.08 ? 2 : 0;          // 1 风化（14%）、2 补过（约 7%）
      const warm = (R() - 0.5) * 0.08, bright = 1 + (R() - 0.5) * 0.12;
      // 大的缺损：约 6% 的石块整条棱崩掉（哪条边、崩进去多深），约 8% 的石块表面剥落一层（中心在块里的位置、半径）
      const edge = kind !== 2 && R() < 0.06 ? { side: Math.floor(R() * 4), depth: lerp(0.03, 0.075, R()) } : null;
      const flake = kind !== 2 && R() < 0.08 ? { u: R(), v: R(), r: lerp(0.12, 0.32, R()), depth: lerp(0.006, 0.013, R()) } : null;
      const chip = [0, 1, 2, 3].map(() => (kind !== 2 && R() < 0.34 ? lerp(0.02, 0.085, Math.pow(R(), 1.6)) : 0));
      blocks.push({
        kind, key: R(),
        tint: kind === 2 ? [1.10, 1.06, 0.95] : [bright * (1 + warm), bright, bright * (1 - warm * 1.4)],
        bevel: kind === 2 ? 0.006 : lerp(WALL.bevel[0], WALL.bevel[1], R()),
        joint: lerp(WALL.joint[0], WALL.joint[1], R()),
        bulge: (R() - 0.3) * 0.006, chip, edge, flake,
        spall: kind === 2 ? 0 : lerp(0.008, 0.035, R() * R()),
        vang: (R() < 0.5 ? 1 : -1) * lerp(0.35, 1.05, R()), vfreq: lerp(1.6, 4.5, R()), vph: R() * 100, vamt: R() < 0.55 ? lerp(0.3, 1, R()) : 0.1,
        weather: kind === 1 ? 1 : R() * 0.35,
      });
    }
  }
  const rowC = new Int32Array(H);
  for (let j = 0; j < H; j++) { const yy = (j + 0.5) * px; rowC[j] = courses.findIndex((C) => yy >= C.y0 && yy < C.y1); }

  // 噪声场（都可平铺；格子数按 10.24 × 5.12 米的 2:1 给）
  const nEdge = pfbm(W, H, 256, 128, 2, seed + 1);     // 4 厘米：灰缝与石块边缘的不规则
  const nBite = pfbm(W, H, 96, 48, 2, seed + 2);       // 10 厘米：边上的崩口
  const nFace = pfbm(W, H, 40, 20, 3, seed + 3);       // 25 厘米起：石面的起伏、色斑
  const nFine = pfbm(W, H, 512, 256, 1, seed + 4);     // 2 厘米：细麻点
  const nWarp = pfbm(W, H, 24, 12, 2, seed + 5);       // 大理石纹的扭曲
  const nCol = pfbm(W, H, 320, 4, 2, seed + 6);        // 竖向拉长：灰缝下面的细流痕
  const nGrime = pfbm(W, H, 14, 7, 3, seed + 7);       // 0.7 米起：跨几块石头的污渍
  // 细裂纹：从某块石头的边上起，折线往里走 8–40 厘米
  const crack = new Float32Array(W * H);
  for (let c = 0; c < WALL.cracks; c++) {
    let x = R() * W, yy = R() * H, a = R() * Math.PI * 2;
    const steps = 4 + Math.floor(R() * 9), st = (0.015 + R() * 0.025) / px, wd = 0.9 + R() * 0.8, v = 0.5 + R() * 0.5;
    for (let i = 0; i < steps; i++) {
      a += (R() - 0.5) * 0.55;
      const nx = x + Math.cos(a) * st, ny = yy + Math.sin(a) * st;
      drawSeg(crack, W, H, x, yy, nx, ny, wd * (1 - (0.6 * i) / steps), v);
      x = nx; yy = ny;
    }
  }

  // 逐像素：高度、反照率、粗糙度、键
  const h = new Float32Array(W * H), alb = new Float32Array(W * H * 3), rough = new Float32Array(W * H), keyA = new Uint8Array(W * H);
  const GD = WALL.groutDepth;
  for (let j = 0; j < H; j++) {
    const C = courses[rowC[j]], yy = (j + 0.5) * px, db = yy - C.y0, dt = C.y1 - yy, ch = C.y1 - C.y0;
    for (let i = 0; i < W; i++) {
      const o = j * W + i, B = blocks[C.b0 + C.tab.bi[i]], dl = C.tab.dl[i], dr = C.tab.dr[i];
      const ne = nEdge[o], nb = nBite[o];
      // 到本块边的距离（扣掉灰缝半宽、边上的不规则）；崩口和缺角不是灰缝，是石头边上低下去的一块
      const e = Math.min(dl, dr, db, dt) - B.joint - 0.002 * (ne - 0.5) * 2;
      const sp = B.spall * sstep(0.62, 0.84, nb);
      const ci = (dl < dr ? 0 : 1) + (db < dt ? 0 : 2), cr = B.chip[ci];
      let chipM = sp > 0 ? sstep(-0.008, 0.008, sp - e) : 0;
      if (cr > 0) { const dc = Math.sqrt(Math.min(dl, dr) ** 2 + Math.min(db, dt) ** 2); chipM = Math.max(chipM, sstep(-0.01, 0.01, cr * (0.7 + 0.6 * ne) - dc)); }
      if (B.edge) { const de = [dl, dr, db, dt][B.edge.side]; chipM = Math.max(chipM, sstep(-0.01, 0.01, B.edge.depth * (0.45 + 1.1 * nb) - de)); }
      let flakeM = 0;
      if (B.flake) {
        const fx = dl - B.flake.u * (dl + dr), fy = db - B.flake.v * ch, fd = Math.sqrt(fx * fx + fy * fy);
        flakeM = sstep(-0.012, 0.012, B.flake.r * (0.55 + 0.9 * nBite[o] * nFace[o] * 2) - fd);
      }
      let hh, a0, a1, a2, rg;
      if (e <= 0) {
        // 灰缝
        hh = -GD + 0.004 * (nFine[o] - 0.5);
        const g = 0.85 + 0.3 * nFace[o];
        a0 = WALL.grout[0] * g; a1 = WALL.grout[1] * g; a2 = WALL.grout[2] * g; rg = 0.97;
      } else {
        const sb = clamp(e / B.bevel, 0, 1), arr = (1 - sb) * (1 - sb);
        // 石面：轻微鼓起 + 起伏 + 麻点
        const lu = (dl / (dl + dr)) * 2 - 1, lv = (db / ch) * 2 - 1;
        hh = -GD * 0.35 * arr + B.bulge * (1 - 0.5 * (lu * lu + lv * lv)) + 0.0016 * (nFace[o] - 0.5) + 0.0009 * (nFine[o] - 0.5) * (1 + B.weather);
        hh -= chipM * (0.006 + 0.006 * nb + 0.004 * nFine[o]);
        hh -= crack[o] * 0.004;
        hh -= flakeM * (B.flake ? B.flake.depth : 0) * (0.8 + 0.5 * nFine[o]) + flakeM * 0.0015 * (nEdge[o] - 0.5);   // 剥落：低下去一层、石心更粗
        // 颜色：石色 × 每块的色调 × 色斑 × 大理石纹 × 裂纹 × 边上的脏 × 跨块的污渍
        const mott = 1 + 0.12 * (nFace[o] - 0.5) * 2 + 0.04 * (nFine[o] - 0.5);
        const lx = dl, ly = db, ca = Math.cos(B.vang), sa = Math.sin(B.vang);
        const vv = Math.sin((lx * ca + ly * sa) * B.vfreq * 6.283 + B.vph + nWarp[o] * 3.5);
        // 大理石纹：斜向、宽而淡、断断续续的云状纹（不是细线，细线像等高线）
        const vein = (1 - sstep(0.0, 0.45, Math.abs(vv))) * B.vamt * sstep(0.35, 0.7, nWarp[o]);
        const grime = sstep(0.42, 0.8, nGrime[o]);
        let f = mott * (1 - 0.20 * vein) * (1 - 0.32 * crack[o]) * (1 - 0.12 * arr) * (1 - 0.26 * grime);
        if (B.kind === 1) f *= 0.76 + 0.12 * nFine[o];
        f *= 1 - flakeM * (0.10 + 0.08 * nFine[o]);              // 剥落处：粗、略暗
        // 灰缝下面挂下来的细流痕（从上边往下 8–20 厘米）
        f *= 1 - 0.10 * sstep(0.55, 0.85, nCol[o]) * Math.exp(-dt / 0.16);
        f *= 1 - 0.08 * chipM;                                   // 崩口里积了灰，略暗
        const cool = 0.035 * vein + 0.05 * grime - 0.04 * flakeM; // 纹理和污渍偏冷灰，剥落露出的石心偏暖
        a0 = WALL.albedo[0] * B.tint[0] * f * (1 - cool); a1 = WALL.albedo[1] * B.tint[1] * f; a2 = WALL.albedo[2] * B.tint[2] * f * (1 + cool * 0.6);
        rg = 0.86 + 0.08 * (nFace[o] - 0.5) + 0.06 * B.weather + 0.05 * arr + 0.05 * chipM + 0.05 * grime + 0.08 * flakeM - (B.kind === 2 ? 0.06 : 0);
      }
      h[o] = hh; alb[o * 3] = a0; alb[o * 3 + 1] = a1; alb[o * 3 + 2] = a2; rough[o] = rg; keyA[o] = Math.round(B.key * 255);
    }
  }
  // 遮蔽：比周围（半径约 3 厘米、10 厘米两档）低多少
  const b1 = blurWrap(h, W, H, 6), b2 = blurWrap(h, W, H, 20);
  const A = new Uint8Array(W * H * 4), N = new Uint8Array(W * H * 4);
  const mul = new Float32Array(W * H);
  for (let o = 0; o < W * H; o++) {
    const cav = Math.max(0, b1[o] - h[o]) * 22 + Math.max(0, b2[o] - h[o]) * 8, ao = clamp(1 - cav, 0.35, 1);
    mul[o] = 0.72 + 0.28 * ao;                                 // 一部分遮蔽烘进反照率
    A[o * 4 + 3] = toByte(rough[o]); N[o * 4 + 2] = toByte(ao); N[o * 4 + 3] = keyA[o];
  }
  const mean = packAlbedo(alb, mul, WALL.mean, A);
  normalsInto(h, W, H, px, WALL.normal, N);

  // 构件（部位）用的石面：同一套噪声、同样的颜色与质感，但不分缝（缝由着色器按部位画）。
  // PA = 反照率 + 粗糙度；PN = 法线 xy + 崩口噪声（B，着色器拿它把缝边啃得不齐）+ 污渍噪声（A，披檐的苔斑、柱身的脏）。
  const PA = new Uint8Array(W * H * 4), PN = new Uint8Array(W * H * 4), ph = new Float32Array(W * H), palb = new Float32Array(W * H * 3), pmul = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    const yy = (j + 0.5) * px;
    for (let i = 0; i < W; i++) {
      const o = j * W + i, x = (i + 0.5) * px;
      // 斜向的大理石纹：频率取整数周期，保证可平铺
      const vv = Math.sin(6.2832 * ((PART_FACE.veinX * x) / PW + (PART_FACE.veinY * yy) / PH) + nWarp[o] * 3.5);
      const vein = (1 - sstep(0.0, 0.45, Math.abs(vv))) * sstep(0.4, 0.75, nWarp[o]) * 0.8;
      const grime = sstep(0.45, 0.8, nGrime[o]);
      const f = (1 + 0.20 * (nFace[o] - 0.5) + 0.04 * (nFine[o] - 0.5)) * (1 - 0.16 * vein) * (1 - 0.22 * grime) * (1 - 0.3 * crack[o]);
      const cool = 0.03 * vein + 0.045 * grime;
      palb[o * 3] = WALL.albedo[0] * f * (1 - cool); palb[o * 3 + 1] = WALL.albedo[1] * f; palb[o * 3 + 2] = WALL.albedo[2] * f * (1 + cool * 0.6);
      ph[o] = 0.0016 * (nFace[o] - 0.5) + 0.0010 * (nFine[o] - 0.5) - crack[o] * 0.003;
      pmul[o] = 1;
      PA[o * 4 + 3] = toByte(0.84 + 0.07 * (nFace[o] - 0.5) + 0.05 * grime);
      PN[o * 4 + 2] = toByte(nBite[o]); PN[o * 4 + 3] = toByte(nGrime[o]);
    }
  }
  packAlbedo(palb, pmul, WALL.mean, PA);
  normalsInto(ph, W, H, px, WALL.normal, PN);
  return { A, N, PA, PN, mean, courses: courses.map((C) => ({ top: C.y1, seam: C.seam })) };
}

// ---------------------------------------------------------------- 路面：小石砖
/**
 * 烘路面的贴图。u 横街、v 沿街：一排排横着铺（排宽 PAVE.row），每排的块长 PAVE.sett、与前一排错缝。
 * 石块四角磨圆、中间被踩得微微鼓起；缝里是土；每块的色调和明暗不同（少数偏暗、少数偏暖黄）；
 * A 通道是散落的干草（一根根细线，成团分布），着色器里再乘世界坐标的“干草多少”。
 */
function bakePave(seed = 23) {
  const { W, H, P } = PAVE, px = P / W, R = rng(seed);
  const rows = []; let s = 0;
  while (s < P - 0.06) { const h = lerp(PAVE.row[0], PAVE.row[1], R()); rows.push(h); s += h; }
  const k = P / s; let v = 0, prev = [];
  const R2 = rows.map((h) => { const r = { y0: v, y1: v + h * k }; v += h * k; return r; });
  R2[R2.length - 1].y1 = P;
  const setts = [];
  for (let r = 0; r < R2.length; r++) {
    const avoid = r === R2.length - 1 ? prev.concat(R2[0].js) : prev;
    R2[r].js = lineJoints(R, P, PAVE.sett[0], PAVE.sett[1], avoid, PAVE.stagger);
    prev = R2[r].js; R2[r].tab = columnTable(R2[r].js, W, P); R2[r].b0 = setts.length;
    for (let i = 0; i < R2[r].js.length; i++) {
      const t = R();
      const kind = t < 0.07 ? 1 : t < 0.12 ? 2 : 0;               // 1 偏暗、2 偏暖黄
      const b = kind === 1 ? lerp(0.66, 0.8, R()) : lerp(0.86, 1.12, R()), w = (R() - 0.5) * 0.06;
      setts.push({ key: R(), tint: kind === 2 ? [1.08 * b, 1.02 * b, 0.90 * b] : [b * (1 + w), b, b * (1 - w)], joint: lerp(PAVE.joint[0], PAVE.joint[1], R()), inset: [0, 1, 2, 3].map(() => R() * R() * 0.012), round: lerp(PAVE.round[0], PAVE.round[1], R()), dome: PAVE.dome * lerp(0.4, 1.3, R()), tilt: [(R() - 0.5) * 0.03, (R() - 0.5) * 0.03], lift: (R() - 0.5) * 0.006 });
    }
  }
  const rowOf = new Int32Array(H);
  for (let j = 0; j < H; j++) { const yy = (j + 0.5) * px; rowOf[j] = R2.findIndex((r) => yy >= r.y0 && yy < r.y1); }
  const nEdge = pfbm(W, H, 160, 160, 2, seed + 1);
  const nFace = pfbm(W, H, 24, 24, 4, seed + 2);
  const nFine = pfbm(W, H, 512, 512, 1, seed + 3);
  const nStain = pfbm(W, H, 8, 8, 4, seed + 4);
  // 干草：成团（团的位置由低频噪声定），每根 3–12 厘米
  const hay = new Float32Array(W * H), nClump = pfbm(256, 256, 6, 6, 3, seed + 5);
  for (let i = 0; i < PAVE.straws; i++) {
    let x = R() * W, y = R() * H;
    const c = nClump[Math.floor((y / H) * 256) * 256 + Math.floor((x / W) * 256)];
    if (R() > sstep(0.45, 0.62, c) * 0.9 + 0.1) continue;
    const a = R() * Math.PI, L = (0.03 + 0.09 * R() * R()) / px, wd = 0.8 + R() * 0.9;
    const cu = (R() - 0.5) * 0.5;
    const mx = x + Math.cos(a) * L * 0.5 + Math.cos(a + 1.57) * L * cu * 0.2, my = y + Math.sin(a) * L * 0.5 + Math.sin(a + 1.57) * L * cu * 0.2;
    const val = 0.45 + 0.55 * R();
    drawSeg(hay, W, H, x, y, mx, my, wd, val);
    drawSeg(hay, W, H, mx, my, x + Math.cos(a) * L, y + Math.sin(a) * L, wd, val);
  }
  const h = new Float32Array(W * H), A = new Uint8Array(W * H * 4), N = new Uint8Array(W * H * 4), alb = new Float32Array(W * H * 3), rough = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    const Rw = R2[rowOf[j]], yy = (j + 0.5) * px, db = yy - Rw.y0, dt = Rw.y1 - yy, rh = Rw.y1 - Rw.y0;
    for (let i = 0; i < W; i++) {
      const o = j * W + i, S = setts[Rw.b0 + Rw.tab.bi[i]], dl = Rw.tab.dl[i], dr = Rw.tab.dr[i];
      const e = rrDist(dl - S.joint - S.inset[0], dr - S.joint - S.inset[1], db - S.joint - S.inset[2], dt - S.joint - S.inset[3], S.round) - 0.006 * (nEdge[o] - 0.5) * 2;
      let hh, a0, a1, a2, rg;
      if (e <= 0) {
        hh = -PAVE.groutDepth + 0.004 * (nFine[o] - 0.5);
        const g = 0.8 + 0.4 * nFace[o];
        a0 = PAVE.dirt[0] * g; a1 = PAVE.dirt[1] * g; a2 = PAVE.dirt[2] * g; rg = 0.96;
      } else {
        const lu = (dl / (dl + dr)) * 2 - 1, lv = (db / rh) * 2 - 1, sb = clamp(e / S.round, 0, 1);
        hh = -PAVE.groutDepth * 0.8 * (1 - sb) * (1 - sb) + S.dome * (1 - 0.5 * (lu * lu + lv * lv)) + S.tilt[0] * lu * 0.1 + S.tilt[1] * lv * 0.1 + S.lift * sb + 0.0012 * (nFace[o] - 0.5) + 0.0006 * (nFine[o] - 0.5);
        const edgeDirt = 1 - sb;                                   // 边上沾着缝里的土
        const f = (1 + 0.12 * (nFace[o] - 0.5) + 0.10 * (nFine[o] - 0.5)) * (1 - 0.26 * sstep(0.5, 0.78, nStain[o]));
        a0 = lerp(PAVE.albedo[0] * S.tint[0] * f, PAVE.dirt[0], edgeDirt * 0.45);
        a1 = lerp(PAVE.albedo[1] * S.tint[1] * f, PAVE.dirt[1], edgeDirt * 0.45);
        a2 = lerp(PAVE.albedo[2] * S.tint[2] * f, PAVE.dirt[2], edgeDirt * 0.45);
        rg = 0.80 + 0.08 * (nFace[o] - 0.5) + 0.1 * edgeDirt - 0.04 * (1 - 0.5 * (lu * lu + lv * lv));
      }
      h[o] = hh; alb[o * 3] = a0; alb[o * 3 + 1] = a1; alb[o * 3 + 2] = a2; rough[o] = rg;
      N[o * 4 + 2] = Math.round(S.key * 255); N[o * 4 + 3] = toByte(hay[o]);
    }
  }
  const b1 = blurWrap(h, W, H, 4);
  const mul = new Float32Array(W * H);
  for (let o = 0; o < W * H; o++) {
    const ao = clamp(1 - Math.max(0, b1[o] - h[o]) * 30, 0.4, 1);
    mul[o] = 0.5 + 0.5 * ao; A[o * 4 + 3] = toByte(rough[o]);
  }
  const mean = packAlbedo(alb, mul, PAVE.mean, A);
  normalsInto(h, W, H, px, 1.0, N);
  return { A, N, mean };
}

// ---------------------------------------------------------------- 大尺度（世界坐标的俯视图）
/** 两遍倒角距离变换（8 邻域），seed 里 > 0 的格子距离为 0。返回每格到最近种子的距离（格）。 */
function distField(seedMask, N) {
  const D = new Float32Array(N * N), INF = 1e9, d2 = Math.SQRT2;
  for (let i = 0; i < N * N; i++) D[i] = seedMask[i] ? 0 : INF;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i; let v = D[o];
    if (i > 0) v = Math.min(v, D[o - 1] + 1);
    if (j > 0) { v = Math.min(v, D[o - N] + 1); if (i > 0) v = Math.min(v, D[o - N - 1] + d2); if (i < N - 1) v = Math.min(v, D[o - N + 1] + d2); }
    D[o] = v;
  }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) {
    const o = j * N + i; let v = D[o];
    if (i < N - 1) v = Math.min(v, D[o + 1] + 1);
    if (j < N - 1) { v = Math.min(v, D[o + N] + 1); if (i < N - 1) v = Math.min(v, D[o + N + 1] + d2); if (i > 0) v = Math.min(v, D[o + N - 1] + d2); }
    D[o] = v;
  }
  return D;
}

/**
 * macroWall：每格 RGBA（半浮点）= 路面高度、窗 / 敞廊 / 小拱廊下沿流痕的起点高度、两道腰线下沿的起点高度（没有的给 -1000）。
 * macroGround：每格 RGBA（8 位）= 踩亮、脏、干草、墙脚遮蔽。
 * 墙的位置：从布景和立面的石头网格里取“竖直、跨过路面”的三角形，把它们在 xz 上的那条边画进去，再做距离变换。
 */
function bakeMacro(set, meshes) {
  const { x0, z0, size, N } = MACRO, cell = size / N, NONE = -1000;
  const wx = (i) => x0 + (i + 0.5) * cell, wz = (j) => z0 + (j + 0.5) * cell;
  const ground = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) ground[j * N + i] = set.roadY(wx(i), wz(j));
  // 流痕的起点：按 SLOTS 的位置和朝向画进 macroWall
  const win = new Float32Array(N * N).fill(NONE), band0 = new Float32Array(N * N).fill(NONE), band1 = new Float32Array(N * N).fill(NONE);
  const put = (s, y, w, into) => {
    const n = [Math.sin(s.yaw), Math.cos(s.yaw)], t = [n[1], -n[0]], half = w / 2, reach = 0.45;
    const xs = [s.pos[0] - t[0] * half, s.pos[0] + t[0] * half], zs = [s.pos[2] - t[1] * half, s.pos[2] + t[1] * half];
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - reach - x0) / cell)), i1 = Math.min(N - 1, Math.ceil((Math.max(...xs) + reach - x0) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(...zs) - reach - z0) / cell)), j1 = Math.min(N - 1, Math.ceil((Math.max(...zs) + reach - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = wx(i) - s.pos[0], dz = wz(j) - s.pos[2];
      if (Math.abs(dx * n[0] + dz * n[1]) > reach || Math.abs(dx * t[0] + dz * t[1]) > half) continue;
      const o = j * N + i;
      if (into === 'win') win[o] = Math.max(win[o], y);
      else if (band0[o] === NONE || Math.abs(band0[o] - y) < 0.01) band0[o] = y;
      else { const a = Math.min(band0[o], y), b = Math.max(band0[o], y); band0[o] = a; band1[o] = Math.max(band1[o], b); }
    }
  };
  for (const s of set.SLOTS) {
    const y = s.pos[1];
    if (s.kind === 'window') put(s, y + 0.182 * s.h - 0.14, 0.43 * s.w + 0.3, 'win');
    else if (s.kind === 'loggia') put(s, y, s.w, 'win');
    else if (s.kind === 'gallery') put(s, y + 0.3, s.w, 'win');
    else if (s.kind === 'arcade') put(s, y + s.h * 0.78, s.w, 'win');
    else if (s.kind === 'door') put(s, y + s.h, s.w * 0.8, 'win');
    else if (s.kind === 'band') put(s, y, s.w, 'band');
  }
  const wall = new Uint16Array(N * N * 4), H2 = THREE.DataUtils.toHalfFloat;
  for (let o = 0; o < N * N; o++) { wall[o * 4] = H2(ground[o]); wall[o * 4 + 1] = H2(win[o]); wall[o * 4 + 2] = H2(band0[o]); wall[o * 4 + 3] = H2(band1[o]); }

  // 墙脚：竖直、跨过路面的三角形在 xz 上的边
  const wallMask = new Uint8Array(N * N), wallTop = new Float32Array(N * N).fill(NONE);   // wallTop（fx）：这一格里竖直墙面的最高点 = 墙头
  for (const m of meshes) {
    const p = m.geometry.attributes.position.array;
    for (let t = 0; t < p.length; t += 9) {
      const ax = p[t], ay = p[t + 1], az = p[t + 2], bx = p[t + 3], by = p[t + 4], bz = p[t + 5], cx = p[t + 6], cy = p[t + 7], cz = p[t + 8];
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-9 || Math.abs(ny / nl) > 0.15) continue;
      const ylo = Math.min(ay, by, cy), yhi = Math.max(ay, by, cy);
      // xz 上最远的两点
      const P3 = [[ax, az], [bx, bz], [cx, cz]];
      let A0 = P3[0], A1 = P3[1], best = -1;
      for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) { const d = Math.hypot(P3[a][0] - P3[b][0], P3[a][1] - P3[b][1]); if (d > best) { best = d; A0 = P3[a]; A1 = P3[b]; } }
      const steps = Math.max(1, Math.ceil(best / (cell * 0.5)));
      for (let k = 0; k <= steps; k++) {
        const x = lerp(A0[0], A1[0], k / steps), z = lerp(A0[1], A1[1], k / steps);
        const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const g = ground[j * N + i];
        if (ylo < g + 0.6 && yhi > g + 0.05) wallMask[j * N + i] = 1;
        if (yhi > wallTop[j * N + i]) wallTop[j * N + i] = yhi;
      }
    }
  }
  // 门口平台、台阶的边也算"墙脚"：积土和遮蔽沿着台阶边走
  for (const r of set.RAISED || []) {
    const per = 2 * (r.len + r.dep), steps = Math.ceil(per / (cell * 0.5));
    for (let k = 0; k < steps; k++) {
      let s = (k / steps) * per, x, d;
      if (s < r.len) { x = s; d = 0; } else if ((s -= r.len) < r.dep) { x = r.len; d = s; } else if ((s -= r.dep) < r.len) { x = r.len - s; d = r.dep; } else { x = 0; d = r.dep - (s - r.len); }
      const px = r.o[0] + r.t[0] * x + r.n[0] * d, pz = r.o[1] + r.t[1] * x + r.n[1] * d;
      const i = Math.floor((px - x0) / cell), j = Math.floor((pz - z0) / cell);
      if (i >= 0 && j >= 0 && i < N && j < N && r.top - ground[j * N + i] > 0.05) wallMask[j * N + i] = 1;
    }
  }
  const dWall = distField(wallMask, N);
  // 马的路线（街的中线）：画进去再做距离变换
  const pathMask = new Uint8Array(N * N);
  for (let l = -70; l <= 60; l += cell * 0.5) {
    const p = set.path(l), i = Math.floor((p.x - x0) / cell), j = Math.floor((p.z - z0) / cell);
    if (i >= 0 && j >= 0 && i < N && j < N) pathMask[j * N + i] = 1;
  }
  const dPath = distField(pathMask, N);
  const G = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, x = wx(i), z = wz(j), dw = dWall[o] * cell, dp = dPath[o] * cell;
    const n1 = fbm(x * 0.35 + 3.1, z * 0.35 - 7.7, 4), n2 = fbm(x * 0.9 - 11.3, z * 0.9 + 5.2, 3), n3 = fbm(x * 1.6 + 40.1, z * 1.6 + 2.9, 3);
    // 踩亮：路中间一条（宽约 3 米），被噪声打散
    const wear = clamp(Math.exp(-((dp / 2.0) ** 2)) * (0.65 + 0.7 * (n2 - 0.5)) * sstep(0.5, 1.6, dw), 0, 1);
    // 脏：墙脚一条 + 成片的土渍（只在不常踩的地方）
    const nearW = 1 - sstep(0.15, 1.8 + 1.0 * n2, dw);
    const patch = sstep(0.5, 0.7, n1) * 0.9;
    const dirt = clamp(nearW * 0.85 + patch * (1 - 0.6 * wear) + 0.2 * (n2 - 0.4), 0, 1);
    // 干草：成团，墙脚和路两边多、路中间少
    const hay = clamp(sstep(0.38, 0.6, n3) * (0.5 + 0.5 * sstep(0.6, 2.4, dp)) + 0.5 * nearW * sstep(0.35, 0.5, n3), 0, 1);
    const occ = 1 - sstep(0.0, 0.7, dw);
    G[o * 4] = toByte(wear); G[o * 4 + 1] = toByte(dirt); G[o * 4 + 2] = toByte(hay); G[o * 4 + 3] = toByte(occ);
  }
  return { wall, ground: G, top: wallTop, groundY: ground };
}

/**
 * fx：路面上"太阳常年照不到"的地方（0..1，256² 覆盖大尺度图的范围）。从每个路面格子朝太阳走，看有没有被墙头挡住
 *（只算布景的墙，不算人）。积水、苔、回潮都偏向这些地方——它们固定在世界里，不跟着人的影子动。
 */
function bakeShade(M, sunDir) {
  const { x0, z0, size, N } = MACRO, n = N / 2, cell = size / n, c0 = size / N;
  const hl = Math.hypot(sunDir.x, sunDir.z) || 1e-6, sx = sunDir.x / hl, sz = sunDir.z / hl, tanE = sunDir.y / hl, step = 0.15, reach = Math.min(30, 16 / Math.max(tanE, 0.2));
  const raw = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell, g = M.groundY[Math.min(N - 1, j * 2) * N + Math.min(N - 1, i * 2)] + 0.05;
    let sh = 0;
    for (let d = 0.35; d < reach; d += step) {
      const ii = Math.floor((x + sx * d - x0) / c0), jj = Math.floor((z + sz * d - z0) / c0);
      if (ii < 0 || jj < 0 || ii >= N || jj >= N) break;
      if (M.top[jj * N + ii] > g + d * tanE) { sh = 1; break; }
    }
    raw[j * n + i] = sh;
  }
  const out = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let a = 0, c = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < n && jj < n) { a += raw[jj * n + ii]; c++; } }
    out[(j * n + i) * 4] = toByte(a / c); out[(j * n + i) * 4 + 3] = 255;
  }
  return { data: out, n };
}

/** fx 用的可平铺噪声：256² 四个互不相关的通道（R、G：6 格起 4 个倍频；B：24 格起 3 个；A：48 格起 2 个），各自归一到均值 0.5、标准差 0.15。 */
function bakeFxNoise(seed = 301) {
  const S = 256, ch = [pfbm(S, S, 6, 6, 4, seed), pfbm(S, S, 6, 6, 4, seed + 31), pfbm(S, S, 24, 24, 3, seed + 67), pfbm(S, S, 48, 48, 2, seed + 97)];
  const out = new Uint8Array(S * S * 4);
  ch.forEach((c, k) => {
    let m = 0, v = 0;
    for (let i = 0; i < c.length; i++) m += c[i];
    m /= c.length;
    for (let i = 0; i < c.length; i++) v += (c[i] - m) ** 2;
    const sd = Math.sqrt(v / c.length) || 1;
    for (let i = 0; i < c.length; i++) out[i * 4 + k] = toByte(0.5 + ((c[i] - m) / sd) * 0.15);
  });
  return { data: out, S };
}

// ---------------------------------------------------------------- 石材坐标（顶点属性）
const hash1 = (x) => { const v = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
/**
 * 给一个不带索引的网格算三个顶点属性：
 *   sUV（米）、sTan（xyz = +u 的世界方向，w = 副切线的手性）、sP = (部位, a, b, c)（部位的砌法参数，见 PARTS 与着色器）。
 * part = wall（或网格没有部位标记）：和上一轮完全一样——平面三角形按世界坐标砌大方石（竖直面 u 沿墙、v = 世界高度；
 *   朝上 / 朝下的面顺盒子的边铺）；弯曲的三角形用网格自带的米制 uv。sP = 0。
 * 其它部位：sUV = 构件给的 (s, t)，切线由三角形上 (s, t) 的变化求；sP 按部位：
 *   shaft (1, 鼓石高 | 0 = 整根, 0, 这根柱子的种子)；archFace / soffit (3|4, 拱石块数 N, 拱心石半宽, L)；
 *   moulding (5, 接缝间距, 0, L)；roof (6, 0, 0, L)；block (2, 0, 0, L)。
 * 返回 { curvedWall: 仍走"弯曲 + 墙贴图"的三角形数, parts: {部位: 三角形数} }。
 */
function stoneCoords(geo, curvedOK) {
  const p = geo.attributes.position.array, nr = geo.attributes.normal.array, uv0 = geo.attributes.uv ? geo.attributes.uv.array : null;
  const pt = geo.attributes.part ? geo.attributes.part.array : null, pc = geo.attributes.pc ? geo.attributes.pc.array : null;
  const n = p.length / 3, UV = new Float32Array(n * 2), TA = new Float32Array(n * 4), SP = new Float32Array(n * 4);
  let curved = 0;
  const parts = [0, 0, 0, 0, 0, 0, 0, 0];
  // 拱（正面 + 拱腹）和方墩按共用的顶点连成"一个构件"，每个构件一个种子（同样大小的窗拱明暗排列就不再相同）；
  // 拱还记下正面这一圈的宽（t 的最大值），过窄的圈不分块
  const comp = pt && pc ? components(p, pt, n) : null;
  if (comp) for (let t = 0; t < n; t += 3) if (Math.round(pt[t]) === 3) {
    const c = comp.of[t / 3];
    for (let k = 0; k < 3; k++) if (Math.abs(pc[(t + k) * 3]) <= pc[(t + k) * 3 + 2] * 0.5) c.ring = Math.max(c.ring, pc[(t + k) * 3 + 1]);
  }
  // 线脚：同一根（按 L 归组）里只要有沿拱弯的段，整根都按弯的分缝
  const bentL = new Set();
  if (pt && pc) for (let t = 0; t < n; t += 3) {
    if (Math.round(pt[t]) !== 5) continue;
    const T = triTangent(p, pc, t, 3);
    if (T && Math.abs(T[1]) > 0.3) bentL.add(Math.round(pc[t * 3 + 2] * 1000));
  }
  for (let t = 0; t < n; t += 3) {
    const a = t * 3, ux = p[a + 3] - p[a], uy = p[a + 4] - p[a + 1], uz = p[a + 5] - p[a + 2], vx = p[a + 6] - p[a], vy = p[a + 7] - p[a + 1], vz = p[a + 8] - p[a + 2];
    let fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    if (fx * nr[a] + fy * nr[a + 1] + fz * nr[a + 2] < 0) { fx = -fx; fy = -fy; fz = -fz; }
    const part = pt ? Math.round(pt[t]) : 0;
    parts[part] = (parts[part] || 0) + 1;
    let T, Bv;
    if (part !== 0 && pc) {
      // ---- 部位：(s, t) 来自构件
      for (let k = 0; k < 3; k++) { UV[(t + k) * 2] = pc[(t + k) * 3]; UV[(t + k) * 2 + 1] = pc[(t + k) * 3 + 1]; }
      [T, Bv] = triFrame(p, pc, t, 3);
      const L = pc[t * 3 + 2];
      let sp;
      if (part === 1) {
        // 柱身：由三角形上两个顶点的水平法线夹角和弦长估半径（同一根柱子每一面都一样），定鼓石高
        const r = shaftRadius(p, nr, a);
        const D = 2 * r, nd = D < PARTS.mono ? 0 : Math.max(1, Math.round(L / (PARTS.drum * D)));
        // 柱子的种子：柱轴的位置（法线反方向走半径）
        const cx = p[a] - (nr[a] / (Math.hypot(nr[a], nr[a + 2]) || 1)) * r, cz = p[a + 2] - (nr[a + 2] / (Math.hypot(nr[a], nr[a + 2]) || 1)) * r;
        sp = [1, nd ? L / nd : 0, 0, Math.round(cx * 5) * 0.37 + Math.round(cz * 5) * 0.11];
      } else if (part === 3 || part === 4) {
        const N0 = Math.max(PARTS.minVoussoirs, Math.round(L / PARTS.voussoir)), N = N0 % 2 ? N0 : N0 + 1;
        const c = comp.of[t / 3], kh = 0.5 * (L / N) * (0.8 + 0.7 * hash1(L * 3.7 + c.seed * 17.1));
        sp = [part + 0.9 * c.seed, part === 3 && c.ring < PARTS.thinRing ? 0 : N, kh, L];
      } else if (part === 7) {
        sp = [7 + 0.9 * comp.of[t / 3].seed, 0, 0, L];
      } else if (part === 5) {
        sp = [5, bentL.has(Math.round(L * 1000)) ? PARTS.mould[1] : PARTS.mould[0], 0, L];
      } else sp = [part, 0, 0, L];
      for (let k = 0; k < 3; k++) SP.set(sp, (t + k) * 4);
    } else {
      let flat = true;
      for (let k = 0; k < 3; k++) if (fx * nr[a + k * 3] + fy * nr[a + k * 3 + 1] + fz * nr[a + k * 3 + 2] < 0.9995) flat = false;
      if (!flat && curvedOK && uv0) {
        curved++;
        for (let k = 0; k < 3; k++) { UV[(t + k) * 2] = uv0[(t + k) * 2]; UV[(t + k) * 2 + 1] = uv0[(t + k) * 2 + 1]; }
        [T, Bv] = triFrame(p, uv0, t, 2);
      } else {
        if (Math.abs(fy) < 0.7) {
          const hl = Math.hypot(fx, fz);
          T = [-fz / hl, 0, fx / hl];
          Bv = [-fx * fy, 1 - fy * fy, -fz * fy]; const bl = Math.hypot(...Bv); Bv = Bv.map((c) => c / bl);
        } else {
          // 朝上 / 朝下的面：石板顺着盒子的边铺（盒子的面拆成两个直角三角形，取两条直角边里偏 x 的那条），台阶、平台的石板就和墙平行
          const E = [[ux, uz], [vx, vz], [vx - ux, vz - uz]].map(([x, z]) => [x, z, Math.hypot(x, z)]).sort((a, b) => a[2] - b[2]);
          let [ex, ez, el] = Math.abs(E[0][0]) / (E[0][2] || 1) >= Math.abs(E[1][0]) / (E[1][2] || 1) ? E[0] : E[1];
          if (el < 1e-6) { ex = 1; ez = 0; el = 1; }
          if (ex < 0) { ex = -ex; ez = -ez; }
          T = [ex / el, 0, ez / el]; Bv = [-T[2], 0, T[0]];
        }
        for (let k = 0; k < 3; k++) {
          const q = (t + k) * 3, px = p[q], py = p[q + 1], pz = p[q + 2];
          UV[(t + k) * 2] = px * T[0] + py * T[1] + pz * T[2];
          UV[(t + k) * 2 + 1] = px * Bv[0] + py * Bv[1] + pz * Bv[2];
        }
      }
    }
    const tl = Math.hypot(...T) || 1; T = T.map((c) => c / tl);
    // 手性：cross(N, T) 与 B 同向为 +1
    const cx = fy * T[2] - fz * T[1], cy = fz * T[0] - fx * T[2], cz = fx * T[1] - fy * T[0];
    const w = cx * Bv[0] + cy * Bv[1] + cz * Bv[2] >= 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) { const q = (t + k) * 4; TA[q] = T[0]; TA[q + 1] = T[1]; TA[q + 2] = T[2]; TA[q + 3] = w; }
  }
  geo.setAttribute('sUV', new THREE.BufferAttribute(UV, 2));
  geo.setAttribute('sTan', new THREE.BufferAttribute(TA, 4));
  geo.setAttribute('sP', new THREE.BufferAttribute(SP, 4));
  return { curvedWall: curved, parts };
}
/**
 * 把拱（部位 3、4）和方墩（部位 7）的三角形按共用的顶点位置（取整到毫米）连成构件（并查集）。
 * 返回 { of: 每个三角形 → { seed: 0..1, ring: 这个拱正面一圈的宽 } }（不是这些部位的三角形为 undefined）。
 */
function components(p, pt, n) {
  const nt = n / 3, parent = new Int32Array(nt).map((_, i) => i), first = new Map();
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const group = (part) => (part === 3 || part === 4 ? 1 : part === 7 ? 2 : 0);
  for (let t = 0; t < nt; t++) {
    const g = group(Math.round(pt[t * 3]));
    if (!g) continue;
    for (let k = 0; k < 3; k++) {
      const q = (t * 3 + k) * 3, key = g + ':' + Math.round(p[q] * 1000) + ',' + Math.round(p[q + 1] * 1000) + ',' + Math.round(p[q + 2] * 1000);
      const o = first.get(key);
      if (o === undefined) first.set(key, t); else { const a = find(o), b = find(t); if (a !== b) parent[a] = b; }
    }
  }
  const info = new Map(), of = new Array(nt);
  for (let t = 0; t < nt; t++) {
    if (!group(Math.round(pt[t * 3]))) continue;
    const r = find(t);
    if (!info.has(r)) info.set(r, { key: Infinity, ring: 0, seed: 0 });
    const c = info.get(r), q = t * 9;
    c.key = Math.min(c.key, p[q] * 1.37 + p[q + 1] * 0.71 + p[q + 2] * 2.13);
    of[t] = c;
  }
  for (const c of info.values()) c.seed = hash1(c.key * 0.917);
  return { of, info };
}

/** 三角形 t（第一个顶点的序号）上，坐标 c（每顶点 stride 个分量，取前两个）对位置的切线 / 副切线。退化时给缺省。 */
function triFrame(p, c, t, stride) {
  const a = t * 3, ux = p[a + 3] - p[a], uy = p[a + 4] - p[a + 1], uz = p[a + 5] - p[a + 2], vx = p[a + 6] - p[a], vy = p[a + 7] - p[a + 1], vz = p[a + 8] - p[a + 2];
  const du1 = c[(t + 1) * stride] - c[t * stride], dv1 = c[(t + 1) * stride + 1] - c[t * stride + 1], du2 = c[(t + 2) * stride] - c[t * stride], dv2 = c[(t + 2) * stride + 1] - c[t * stride + 1];
  const det = du1 * dv2 - du2 * dv1, r = Math.abs(det) > 1e-12 ? 1 / det : 0;
  let T = [(ux * dv2 - vx * dv1) * r, (uy * dv2 - vy * dv1) * r, (uz * dv2 - vz * dv1) * r];
  let B = [(vx * du1 - ux * du2) * r, (vy * du1 - uy * du2) * r, (vz * du1 - uz * du2) * r];
  if (Math.hypot(...T) < 1e-9) { T = [1, 0, 0]; B = [0, 1, 0]; }
  if (Math.hypot(...B) < 1e-9) B = [0, 1, 0];
  return [T, B];
}
const triTangent = (p, c, t, stride) => { const [T] = triFrame(p, c, t, stride); const l = Math.hypot(...T); return l > 1e-9 ? T.map((v) => v / l) : null; };
/** 柱身三角形的半径：三个顶点里水平法线夹角最大的一对，弦长 / 夹角。 */
function shaftRadius(p, nr, a) {
  let best = 0, r = 0.25;
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    const ni = [nr[a + i * 3], nr[a + i * 3 + 2]], nj = [nr[a + j * 3], nr[a + j * 3 + 2]], li = Math.hypot(...ni) || 1, lj = Math.hypot(...nj) || 1;
    const ang = Math.acos(clamp((ni[0] * nj[0] + ni[1] * nj[1]) / (li * lj), -1, 1));
    if (ang > best) { best = ang; r = Math.hypot(p[a + i * 3] - p[a + j * 3], p[a + i * 3 + 2] - p[a + j * 3 + 2]) / ang; }
  }
  return best > 1e-3 ? Math.round(r * 50) / 50 : 0.25;
}

/** 把路面网格按三角形拆成“路面”（顶点都在 roadY 上）和“台阶、平台”两份。 */
function splitPaving(geo, roadY) {
  const p = geo.attributes.position.array, nr = geo.attributes.normal.array, n = p.length / 9;
  const road = [], step = [];
  for (let t = 0; t < n; t++) {
    let on = true;
    for (let k = 0; k < 3; k++) { const q = t * 9 + k * 3; if (Math.abs(p[q + 1] - roadY(p[q], p[q + 2])) > 2e-3) { on = false; break; } }
    (on ? road : step).push(t);
  }
  const make = (list) => {
    const P = new Float32Array(list.length * 9), Nn = new Float32Array(list.length * 9);
    list.forEach((t, i) => { P.set(p.subarray(t * 9, t * 9 + 9), i * 9); Nn.set(nr.subarray(t * 9, t * 9 + 9), i * 9); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  return { road: make(road), steps: make(step) };
}

// ---------------------------------------------------------------- 着色器（注释只用英文 ASCII）
const GLSL_COMMON = /* glsl */ `
uniform sampler2D sAlb;
uniform sampler2D sNrm;
uniform vec2 sPeriod;
uniform vec4 sMacBox;
uniform vec4 sLook;      // x: per-block shuffle amount, y: drip amount, z: wall-foot grime amount, w: roughness scale
varying vec3 vSPos;
varying vec3 vSNor;
float sHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sNoise1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(sHash(vec2(i, 7.13)), sHash(vec2(i + 1.0, 7.13)), f); }
float sNoise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;
const GLSL_WALL = /* glsl */ `
#define PIER_H ${PARTS.pier[0].toFixed(3)}
#define PIER_J ${PARTS.pier[1].toFixed(3)}
#define PIER_SPLIT ${PARTS.pier[2].toFixed(3)}
uniform highp sampler2D sMac;
uniform float sCourseTop[24];
uniform float sCourseSeam[24];
uniform int sCourses;
uniform sampler2D sPAlb;
uniform vec4 sGate;       // station, depth, street half width and height at springing
uniform vec2 sV0;
uniform vec4 sFrameA;
uniform vec4 sFrameB;
uniform sampler2D sPNrm;
varying vec2 vSUV;
varying vec4 vSTan;
varying vec4 vSP;
`;
const GLSL_ROAD = /* glsl */ `
uniform sampler2D sMac;
uniform vec2 sV0;
uniform vec2 sSplit;
uniform vec4 sFrameA;    // xy: along-street dir, zw: across-street dir (street A)
uniform vec4 sFrameB;
`;

// Wall fragment: sample masonry (2 fetches) + macro (1 fetch); shuffle block brightness per tile; foot grime; drip streaks.
const FRAG_WALL = /* glsl */ `
  vec2 sst = vSUV / sPeriod;
  vec2 sgx = dFdx(sst), sgy = dFdy(sst);
  vec2 fw = fwidth(vSUV);
  float pid = floor(vSP.x + 0.001);
  vec4 sa, sn;
  vec3 alb;
  vec2 jN = vec2(0.0);
  float jAO = 1.0, jRough = 0.0;
  if (pid < 0.5) {
    // ---- wall: world-space ashlar (unchanged)
    sa = textureGrad(sAlb, sst, sgx, sgy);
    sn = textureGrad(sNrm, sst, sgx, sgy);
    // shuffle block brightness per tile repetition; the u-seam of each course sits on a joint
    float vt = floor(sst.y);
    float yl = vSUV.y - vt * sPeriod.y;
    int ci = 0;
    for (int i = 0; i < 24; i++) { if (i >= sCourses - 1) break; if (yl >= sCourseTop[i]) ci = i + 1; }
    float ut = floor((vSUV.x - sCourseSeam[ci]) / sPeriod.x);
    float tri = abs(2.0 * fract(sn.a + sHash(vec2(ut, vt) + 0.37)) - 1.0);
    float far = smoothstep(0.025, 0.07, max(fw.x, fw.y));
    alb = sa.rgb * (1.0 + sLook.x * (1.0 - far) * (tri - 0.5));
    jAO = sn.b;
  } else {
    // ---- architectural parts: jointless stone face + analytic joints laid out per part in (s, t)
    sa = textureGrad(sPAlb, sst, sgx, sgy);
    sn = textureGrad(sPNrm, sst, sgx, sgy);
    float s = vSUV.x, t = vSUV.y, L = vSP.w;
    float seed = fract(sin(vSP.w * 12.9898 + 4.1 + fract(vSP.x) * 101.3) * 43758.5453);
    float dS = 1e3, dT = 1e3, sideS = 0.0, sideT = 0.0;
    vec2 bid = vec2(0.0);
    if (pid == 1.0) {
      // shaft: drums, horizontal joints only (h = 0: monolith)
      float h = vSP.y;
      if (h > 0.0) { float q = t / h; float k = floor(q); float f = q - k; dT = min(f, 1.0 - f) * h; sideT = f < 0.5 ? 1.0 : -1.0; bid = vec2(k, 1.0); }
    } else if (pid == 3.0 || pid == 4.0) {
      // voussoirs: odd count, keystone centred on the crown; legs below the springing are stacked blocks
      float N = vSP.y, kh = vSP.z, hl = 0.5 * L, as = abs(s), sg = s < 0.0 ? -1.0 : 1.0, k;
      if (as <= hl) {
        float w = (hl - kh) / max(1.0, (N - 1.0) * 0.5);
        if (N < 0.5) { k = 0.0; }
        else if (as < kh) { k = 0.0; dS = kh - as; sideS = -sg; }
        else { float q = (as - kh) / w; float kk = floor(q); float f = q - kk; k = kk + 1.0; dS = min(f, 1.0 - f) * w; sideS = (f < 0.5 ? 1.0 : -1.0) * sg; }
      } else {
        float hl2 = 0.36 + 0.10 * fract(seed * 13.7);
        float q = (as - hl) / hl2; float kk = floor(q); float f = q - kk; k = 100.0 + kk; dS = min(f, 1.0 - f) * hl2; sideS = (f < 0.5 ? 1.0 : -1.0) * sg;
      }
      bid = vec2(k * sg, 3.0);
      if (pid == 4.0) {
        // soffit: courses along the depth, staggered by half a stone between neighbouring voussoirs
        float pd = 0.55 + 0.15 * fract(seed * 5.3);
        float tt = t + mod(abs(k), 2.0) * 0.5 * pd + seed * 0.3;
        float q = tt / pd; float kk = floor(q); float f = q - kk; dT = min(f, 1.0 - f) * pd; sideT = f < 0.5 ? 1.0 : -1.0; bid.y = 10.0 + kk;
      }
    } else if (pid == 5.0) {
      // moulding: long stones, butt joints across the run only (a stone centred on s = 0)
      float pm = vSP.y * (0.85 + 0.3 * fract(seed * 3.3));
      float q = s / pm + 0.5; float kk = floor(q); float f = q - kk; dS = min(f, 1.0 - f) * pm; sideS = f < 0.5 ? 1.0 : -1.0; bid = vec2(kk, 5.0);
    } else if (pid == 6.0) {
      // roof: stone slates in courses down the slope, staggered; one-sided lap line at the lower edge of each course
      float rh = 0.42;
      float q = t / rh; float row = floor(q); float f = q - row; dT = (1.0 - f) * rh; sideT = -1.0;
      float pw = 0.48; float qs = (s + row * 0.27 + seed) / pw; float kk = floor(qs); float fs = qs - kk; dS = min(fs, 1.0 - fs) * pw; sideS = fs < 0.5 ? 1.0 : -1.0;
      bid = vec2(kk, row);
    } else if (pid == 7.0) {
      // pier: one whole stone per course, the same course heights on all four faces; some courses are two stones
      float h0 = PIER_H, jit = PIER_J;
      float k = floor(t / h0);
      float b0 = (k + (sHash(vec2(k, seed * 53.0)) - 0.5) * jit) * h0;
      float b1 = (k + 1.0 + (sHash(vec2(k + 1.0, seed * 53.0)) - 0.5) * jit) * h0;
      if (t < b0) { k -= 1.0; b1 = b0; b0 = (k + (sHash(vec2(k, seed * 53.0)) - 0.5) * jit) * h0; }
      else if (t >= b1) { k += 1.0; b0 = b1; b1 = (k + 1.0 + (sHash(vec2(k + 1.0, seed * 53.0)) - 0.5) * jit) * h0; }
      dT = min(t - b0, b1 - t); sideT = (t - b0 < b1 - t) ? 1.0 : -1.0;
      bid = vec2(k, 7.0);
      float hv = sHash(vec2(k, seed * 17.0 + 5.0));
      if (hv < PIER_SPLIT) { float sj = 0.2 + 1.1 * fract(hv * 9.7 + seed); dS = abs(s - sj); sideS = s > sj ? 1.0 : -1.0; bid.x += s > sj ? 0.5 : 0.0; }
    } else {
      // block: one stone, no joints
      bid = vec2(floor(L * 997.0), 2.0);
    }
    // per-stone tone: most vary a little, some are weathered darker, a few are cleaner replacements
    float hb = sHash(bid + seed * 37.0), hb2 = sHash(bid.yx * 1.7 + seed * 11.0 + 3.0);
    if (pid == 2.0) { hb = L; hb2 = fract(L * 7.31); }
    alb = sa.rgb * (1.0 + (0.12 + sLook.x * 0.3) * (hb - 0.5));
    if (hb2 < 0.13) alb *= 0.80;
    else if (hb2 > 0.93) alb *= vec3(1.08, 1.05, 0.96);
    // joints: width chewed by the bite noise, prefiltered against the pixel footprint
    float faint = (pid == 5.0 && vSP.y > 1.0) ? 0.45 : 1.0;   // straight string courses: barely visible joints
    float jw = (0.003 + 0.008 * smoothstep(0.62, 0.9, sn.b)) * mix(0.6, 1.0, faint);
    float fws = max(fw.x, 1e-4), fwt = max(fw.y, 1e-4);
    float jS = (1.0 - smoothstep(jw - 0.5 * fws, jw + 0.5 * fws, dS)) * clamp(2.0 * jw / fws, 0.0, 1.0);
    float jT = (1.0 - smoothstep(jw - 0.5 * fwt, jw + 0.5 * fwt, dT)) * clamp(2.0 * jw / fwt, 0.0, 1.0);
    float joint = max(jS, jT) * faint;
    // rounded arris beside each joint (normal tilts into the joint); faded out when sub-pixel
    float bw = 0.024;
    float bS = (1.0 - smoothstep(jw, jw + bw, dS)) * clamp(bw / fws - 0.5, 0.0, 1.0);
    float bT = (1.0 - smoothstep(jw, jw + bw, dT)) * clamp(bw / fwt - 0.5, 0.0, 1.0);
    jN = vec2(-sideS * bS, -sideT * bT) * 0.5 * faint;
    alb *= mix(1.0, 0.52, joint) * (1.0 - 0.08 * max(bS, bT));
    jAO = 1.0 - 0.45 * joint - 0.12 * max(bS, bT);
    if (pid == 7.0) {
      // pier: scuffed and splashed towards the foot, worn darker on the stone faces near the bottom
      alb *= mix(0.78, 1.0, smoothstep(0.0, 1.3, t));
      jRough = 0.03;
    } else if (pid == 1.0) {
      // shaft: vertical tooling, dirtier towards the foot
      float tool = sNoise1(s * 38.0 + seed * 50.0) - 0.5;
      alb *= (1.0 + 0.05 * tool) * mix(0.84, 1.0, smoothstep(0.0, 1.0, t));
      jN.x += 0.10 * tool;
    } else if (pid == 5.0) {
      jRough = -0.05;
    } else if (pid == 6.0) {
      // roof faces the sky: dirtier, dark lichen patches, each slate tilted a little
      alb *= 0.84;
      alb = mix(alb, alb * vec3(0.60, 0.64, 0.50), smoothstep(0.5, 0.8, sn.a) * 0.75);
      jN += (vec2(hb, hb2) - 0.5) * 0.10;
      jRough = 0.05;
    }
  }
  // large-scale variation (one octave of value noise, 3 m)
  alb *= 0.92 + 0.16 * sNoise2(vec2(vSUV.x, vSPos.y) * 0.33 + 17.0);
  // macro: ground height, drip sources
  vec4 mac = texture(sMac, (vSPos.xz - sMacBox.xy) * sMacBox.zw);
  float hg = vSPos.y - mac.r;
  float fn = sNoise1(vSUV.x * 1.7) * 0.6 + sNoise1(vSUV.x * 6.1 + 3.0) * 0.4;
  float foot = (1.0 - smoothstep(0.0, 0.7 + 1.3 * fn, hg)) * sLook.z;
  float soil = (1.0 - smoothstep(0.0, 0.25 + 0.3 * fn, hg)) * sLook.z;
  alb *= mix(vec3(1.0), vec3(0.72, 0.67, 0.60), foot);
  alb *= mix(vec3(1.0), vec3(0.72, 0.66, 0.58), soil * 0.7);
  // drip streaks: thin vertical lines of varying length and strength over a faint veil, so the
  // blocky lateral ends of the macro cells do not read as solid columns
  float col = sNoise1(vSUV.x * 5.0) * 0.65 + sNoise1(vSUV.x * 17.0 + 5.0) * 0.35;
  float thin = smoothstep(0.55, 0.92, sNoise1(vSUV.x * 9.0 + 1.7)) * (0.45 + 0.55 * sNoise1(vSUV.x * 31.0));
  float L = 0.8 + 2.2 * col * col, Lb = 0.3 + 1.4 * col * col;
  float d1 = mac.g - vSPos.y, d2 = mac.b - vSPos.y, d3 = mac.a - vSPos.y;
  float e1 = step(0.0, d1) * smoothstep(0.0, 0.04, d1) * exp(-max(d1, 0.0) / L);
  float e2 = step(0.0, d2) * smoothstep(0.0, 0.04, d2) * exp(-max(d2, 0.0) / Lb);
  float e3 = step(0.0, d3) * smoothstep(0.0, 0.04, d3) * exp(-max(d3, 0.0) / Lb);
  // sills / doors / arcades: a faint veil plus streak lines; string courses: sparse streak lines only
  float drip = e1 * (0.16 + 1.1 * thin) + (e2 + e3) * 0.9 * thin * smoothstep(0.3, 0.65, col);
  drip = min(drip, 1.0) * sLook.y * (1.0 - smoothstep(0.15, 0.4, abs(vSNor.y)));
  alb *= mix(vec3(1.0), vec3(0.50, 0.51, 0.49), drip);
${FX_WALL}
  diffuseColor.rgb *= alb;
  float sRough = clamp(sa.a * sLook.w + 0.05 * foot + 0.04 * drip + jRough + fxRough, 0.3, 1.0);
  // The sky is lost quickly within the recessed colonnades and the barrel vault.
  vec2 fromCorner = vSPos.xz - sV0;
  vec2 aLane = vec2(dot(fromCorner, sFrameA.xy), dot(fromCorner, sFrameA.zw));
  vec2 bLane = vec2(dot(fromCorner, sFrameB.xy), dot(fromCorner, sFrameB.zw));
  float recess = min(abs(aLane.y), abs(bLane.y)) - sGate.z;
  float archDepth = bLane.x - sGate.x;
  float vault = smoothstep(-0.10, 1.26, archDepth) * (1.0 - smoothstep(sGate.y - 0.56, sGate.y + 0.32, archDepth));
  float arcades = smoothstep(0.0, 1.45, recess) * smoothstep(13.3, 15.0, bLane.x)
                 * (1.0 - smoothstep(26.5, 28.0, bLane.x)) * (1.0 - smoothstep(4.1, 4.7, abs(bLane.y) - 2.0));
  float cavity = max(vault * (1.0 - smoothstep(4.0, 6.2, vSPos.y - sGate.w)), arcades);
  float shade = mix(1.0, 0.29, cavity) * mix(0.72, 1.0, smoothstep(-0.95, 0.0, vSNor.y));
  // Occlusion along the base of a tall wall and beneath the projecting sills.
  shade *= mix(0.69, 1.0, smoothstep(-0.2, 3.8, hg));
  shade *= 1.0 - 0.26 * max(e1, max(e2, e3));
  diffuseColor.rgb *= shade;
  float sAO = jAO * fxAO * shade;
  // tangent-space normal -> world
  vec2 nxy = (sn.rg * 2.0 - 1.0 + jN) * (1.0 - fxFlat) + fxN;
  vec3 sNw0 = normalize(vSNor);
  vec3 sT = normalize(vSTan.xyz - sNw0 * dot(sNw0, vSTan.xyz));
  vec3 sB = cross(sNw0, sT) * vSTan.w;
  vec3 sNW = normalize(sT * nxy.x + sB * nxy.y + sNw0 * sqrt(max(0.05, 1.0 - dot(nxy, nxy))));
${FX_SPEC_AA}
`;

// Road fragment: street frame chosen per pixel (A / B split on the bisector), textureGrad with analytic gradients.
const FRAG_ROAD = /* glsl */ `
  bool useB = dot(vSPos.xz - sV0, sSplit) > 0.0;
  vec4 fr = useB ? sFrameB : sFrameA;
  vec2 suv = vec2(dot(vSPos.xz, fr.zw), dot(vSPos.xz, fr.xy));
  vec2 sst = suv / sPeriod;
  vec2 dx = dFdx(vSPos.xz), dy = dFdy(vSPos.xz);
  vec2 gx = vec2(dot(dx, fr.zw), dot(dx, fr.xy)) / sPeriod, gy = vec2(dot(dy, fr.zw), dot(dy, fr.xy)) / sPeriod;
  vec4 sa = textureGrad(sAlb, sst, gx, gy);
  vec4 sn = textureGrad(sNrm, sst, gx, gy);
  float vt = floor(sst.y) + (useB ? 101.0 : 0.0);
  float tri = abs(2.0 * fract(sn.b + sHash(vec2(vt, 3.7))) - 1.0);
  float far = smoothstep(0.012, 0.035, max(length(dx), length(dy)));
  vec3 alb = sa.rgb * (1.0 + sLook.x * (1.0 - far) * (tri - 0.5));
  vec4 mac = texture(sMac, (vSPos.xz - sMacBox.xy) * sMacBox.zw);
  float wear = mac.r, dirt = mac.g, hayM = mac.b, occ = mac.a;
  alb *= 1.0 + 0.16 * wear;
  alb = mix(alb, alb * vec3(0.66, 0.57, 0.45), dirt * 0.75);
  alb *= 1.0 - 0.22 * occ;
  float hay = smoothstep(0.08, 0.35, sn.a) * clamp(hayM * 3.5, 0.0, 1.0);
  vec3 hayCol = vec3(0.50, 0.40, 0.19) * (0.65 + 0.6 * sn.a);
  alb = mix(alb, hayCol, hay);
  alb = mix(alb, vec3(0.46, 0.37, 0.19), hayM * 0.22);   // straw dust and chaff: reads as a yellowish haze at distance
  float sRough = clamp((sa.a - 0.14 * wear + 0.05 * dirt) * sLook.w, 0.3, 1.0);
  sRough = mix(sRough, 0.9, hay);
  float sAO = 1.0 - 0.55 * occ;
  vec2 nxy = (sn.rg * 2.0 - 1.0) * (1.0 - 0.4 * wear) * (1.0 - hay);
${FX_ROAD}
  sRough = clamp(sRough, 0.06, 1.0);
  diffuseColor.rgb *= alb;
  vec3 sNw0 = normalize(vSNor);
  vec3 tA = vec3(fr.z, 0.0, fr.w);
  vec3 sT = normalize(tA - sNw0 * dot(sNw0, tA));
  vec3 sB = cross(sNw0, sT);
  vec3 sNW = normalize(sT * nxy.x + sB * nxy.y + sNw0 * sqrt(max(0.05, 1.0 - dot(nxy, nxy))));
${FX_SPEC_AA}
`;

/** 由一个素模材质克隆出带纹理的材质。kind = 'wall' | 'road'；uniforms 是这个材质自己的。 */
function stoneMaterial(base, kind, uniforms) {
  const m = base.clone();
  m.name = base.name + '-stone-' + kind;
  m.userData.uniforms = uniforms;
  // fx（street/fx.js）：开着的几项编进程序；全关（?fxoff=all）时着色器与原来逐字相同
  if (fxAny()) m.defines = { ...(m.defines || {}), ...fxDefines(), SPALL_TH: FXK.spallTh.toFixed(3), CRACK_SHARE: FXK.crackShare.toFixed(3) };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    const wall = kind === 'wall';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSPos;\nvarying vec3 vSNor;\n' + (wall ? 'attribute vec2 sUV;\nattribute vec4 sTan;\nattribute vec4 sP;\nvarying vec2 vSUV;\nvarying vec4 vSTan;\nvarying vec4 vSP;\n' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvSNor = normalize(mat3(modelMatrix) * objectNormal);\n' + (wall ? 'vSUV = sUV;\nvSTan = vec4(normalize(mat3(modelMatrix) * sTan.xyz), sTan.w);\nvSP = sP;\n' : ''));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON + (wall ? GLSL_WALL : GLSL_ROAD) + (fxAny() ? FX_PARS + (wall ? FX_WALL_PARS : '') : ''))
      .replace('#include <map_fragment>', wall ? FRAG_WALL : FRAG_ROAD)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(sNW, 0.0)).xyz);')
      // 法线贴图会让背光面上的个别像素"转向"太阳，而背光面上的阴影图本来就不可靠（自遮挡的走样），于是冒出亮斑。
      // 直射光再乘一个按几何法线算的淡出（几何上背光就不受直射光），这是法线贴图的常规处理。
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'directLight.color *= smoothstep(' + GRAZE[0].toFixed(3) + ', ' + GRAZE[1].toFixed(3) + ', dot(nonPerturbedNormal, directLight.direction));\n\t\tRE_Direct( directLight,'))
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(1.0, sAO, 0.8);\nreflectedLight.indirectSpecular *= sAO;');
    if (FX.env) {
      // 环境反射只要"镜面"那一半：IBL 的漫反射拿掉（漫反射的环境光仍是半球天光，明暗布局不变）
      const maps = THREE.ShaderChunk.lights_fragment_maps, irr = 'iblIrradiance += getIBLIrradiance( geometryNormal );';
      if (!maps.includes(irr)) console.warn('street fx: lights_fragment_maps changed, IBL diffuse not removed');
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', maps.replace(irr, ''));
    }
    if (FX.wet) {
      // 水膜的 F0 比石头低（0.02 对 0.04）：湿处的反光来自更平滑的表面和斜看时的菲涅耳
      const phys = THREE.ShaderChunk.lights_physical_fragment, f0 = 'material.specularColor = vec3( 0.04 );';
      if (phys.includes(f0)) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', phys.replace(f0, 'material.specularColor = vec3( mix( 0.04, 0.02, fxWet ) );'));
    }
  };
  m.customProgramCacheKey = () => 'street-stone-' + kind + '|' + fxKey();
  return m;
}

/** 烘好的数组 → DataTexture（带 mipmap 与各向异性过滤）。 */
function tex(data, W, H, srgb, opt = {}) {
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, opt.type || THREE.UnsignedByteType);
  t.wrapS = t.wrapT = opt.wrap ?? THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (opt.nearest) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = opt.aniso ?? ANISO; }
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- 接到布景上
export function applyStone(ctx) {
  const { stage, set, facade, CLAY } = ctx;
  if (FILM) {
    stage.hemi.intensity = FILM.hemi.k; stage.hemi.color.setRGB(...FILM.hemi.sky); stage.hemi.groundColor.setRGB(...FILM.hemi.ground);
    stage.sun.intensity = FILM.sun; stage.renderer.toneMappingExposure = FILM.exposure;
  }
  const fk = (k) => (FILM ? FILM.tint[k] : 1), fs = FILM ? FILM.shuffle : 1;
  const T0 = performance.now(), times = {};
  const lap = (k, t) => { times[k] = +(performance.now() - t).toFixed(0); return performance.now(); };
  let t = performance.now();
  const W = bakeWall(); t = lap('wall', t);
  const P = bakePave(); t = lap('pave', t);

  // 找网格
  const meshes = {};
  set.group.traverse((o) => { if (o.isMesh) meshes[o.name] = o; });
  if (facade) facade.group.traverse((o) => { if (o.isMesh) meshes[o.name] = o; });
  const wallMeshes = ['set-stone', 'set-stoneDark', 'facade-stone', 'facade-stoneDark', 'facade-shade'].filter((k) => meshes[k]);
  const M = bakeMacro(set, wallMeshes.filter((k) => k.endsWith('stone')).map((k) => meshes[k])); t = lap('macro', t);

  const maxA = Math.min(ANISO, stage.renderer.capabilities.getMaxAnisotropy());
  const tx = {
    wallA: tex(W.A, WALL.W, WALL.H, true, { aniso: maxA }), wallN: tex(W.N, WALL.W, WALL.H, false, { aniso: maxA }),
    partA: tex(W.PA, WALL.W, WALL.H, true, { aniso: maxA }), partN: tex(W.PN, WALL.W, WALL.H, false, { aniso: maxA }),
    paveA: tex(P.A, PAVE.W, PAVE.H, true, { aniso: maxA }), paveN: tex(P.N, PAVE.W, PAVE.H, false, { aniso: maxA }),
    macWall: tex(M.wall, MACRO.N, MACRO.N, false, { type: THREE.HalfFloatType, nearest: true, wrap: THREE.ClampToEdgeWrapping }),
    macGround: tex(M.ground, MACRO.N, MACRO.N, false, { wrap: THREE.ClampToEdgeWrapping, aniso: maxA }),
  };
  const macBox = new THREE.Vector4(MACRO.x0, MACRO.z0, 1 / MACRO.size, 1 / MACRO.size);
  // fx：噪声贴图、墙头高度图、太阳方向（背阴面多长苔、多回潮）
  const fxU = {};
  if (fxAny()) {
    const FN = bakeFxNoise();
    tx.fxN = tex(FN.data, FN.S, FN.S, false, { aniso: maxA });
    const top = new Uint16Array(MACRO.N * MACRO.N * 4);
    for (let o = 0; o < MACRO.N * MACRO.N; o++) top[o * 4] = THREE.DataUtils.toHalfFloat(M.top[o]);
    tx.fxM = tex(top, MACRO.N, MACRO.N, false, { type: THREE.HalfFloatType, nearest: true, wrap: THREE.ClampToEdgeWrapping });
    const sunDir0 = stage.sun.position.clone().sub(stage.sun.target.position).normalize(), SH = bakeShade(M, sunDir0);
    tx.fxS = tex(SH.data, SH.n, SH.n, false, { wrap: THREE.ClampToEdgeWrapping, aniso: 1 });
    fxU.sFxN = { value: tx.fxN }; fxU.sFxM = { value: tx.fxM }; fxU.sFxS = { value: tx.fxS };
    fxU.sSunDir = { value: stage.sun.position.clone().sub(stage.sun.target.position).normalize() };
    t = lap('fx', t);
  }
  const tops = new Array(24).fill(1e9), seams = new Array(24).fill(0);
  W.courses.forEach((c, i) => { tops[i] = c.top; seams[i] = c.seam; });

  // 墙的材质（stone / stoneDark / shade / 台阶）
  const fr = (S) => new THREE.Vector4(...S.d, ...S.r);
  const wallU = (look) => ({
    sGate: { value: new THREE.Vector4(set.GATE.u, set.GATE.deep, set.ROAD.half, set.GATE.pos[1] + set.GATE.spring) },
    sV0: { value: new THREE.Vector2(...set.V0) }, sFrameA: { value: fr(set.ST.A) }, sFrameB: { value: fr(set.ST.B) },
    sAlb: { value: tx.wallA }, sNrm: { value: tx.wallN }, sMac: { value: tx.macWall }, sPAlb: { value: tx.partA }, sPNrm: { value: tx.partN },
    sPeriod: { value: new THREE.Vector2(WALL.PW, WALL.PH) }, sMacBox: { value: macBox },
    sLook: { value: new THREE.Vector4(look.shuffle * fs, look.drip, look.foot, look.rough) },
    sCourseTop: { value: tops }, sCourseSeam: { value: seams }, sCourses: { value: W.courses.length }, ...fxU,
  });
  const tinted = (base, look, k) => { const m = stoneMaterial(base, 'wall', wallU(look)); m.color.setScalar(look.tint * fk(k)); return m; };
  const mats = {
    stone: tinted(CLAY.stone, LOOK.stone, 'stone'), stoneDark: tinted(CLAY.stoneDark, LOOK.stoneDark, 'stoneDark'), shade: tinted(CLAY.shade, LOOK.shade, 'shade'),
    steps: tinted(CLAY.paving, LOOK.steps, 'steps'),
  };
  // 路面
  const split = (() => { const x = set.ST.B.d[0] - set.ST.A.d[0], z = set.ST.B.d[1] - set.ST.A.d[1], l = Math.hypot(x, z); return new THREE.Vector2(x / l, z / l); })();
  mats.road = stoneMaterial(CLAY.paving, 'road', {
    sAlb: { value: tx.paveA }, sNrm: { value: tx.paveN }, sMac: { value: tx.macGround },
    sPeriod: { value: new THREE.Vector2(PAVE.P, PAVE.P) }, sMacBox: { value: macBox },
    sLook: { value: new THREE.Vector4(LOOK.road.shuffle * fs, 0, 0, LOOK.road.rough) },
    sV0: { value: new THREE.Vector2(set.V0[0], set.V0[1]) }, sSplit: { value: split }, sFrameA: { value: fr(set.ST.A) }, sFrameB: { value: fr(set.ST.B) },
    ...(fxU.sFxN ? { sFxN: fxU.sFxN, sFxS: fxU.sFxS, sSunDir: fxU.sSunDir } : {}),
  });
  mats.road.color.setScalar(fk('road'));

  // 顶点属性：石材坐标
  let curved = 0;
  const partTris = { wall: 0, shaft: 0, block: 0, archFace: 0, soffit: 0, moulding: 0, roof: 0, pier: 0 }, PN = Object.keys(partTris);
  for (const k of wallMeshes) {
    const r = stoneCoords(meshes[k].geometry, k.startsWith('facade'));
    curved += r.curvedWall; r.parts.forEach((c, i) => { partTris[PN[i]] += c; });
  }
  const swaps = [];
  const assign = (mesh, mat) => { swaps.push({ mesh, clay: mesh.material, stone: mat }); mesh.material = mat; };
  for (const k of wallMeshes) assign(meshes[k], mats[k.replace(/^(set|facade)-/, '')]);
  // 路面拆成两份：路（小石砖）、台阶与平台（墙的贴图当石板）
  let stepsMesh = null;
  const pav = meshes['set-paving'];
  if (pav) {
    const clayGeo = pav.geometry, parts = splitPaving(clayGeo, set.roadY);
    stoneCoords(parts.steps, false);
    stepsMesh = new THREE.Mesh(parts.steps, mats.steps); stepsMesh.name = 'set-steps'; stepsMesh.castShadow = stepsMesh.receiveShadow = true;
    set.group.add(stepsMesh);
    swaps.push({ mesh: pav, clay: CLAY.paving, stone: mats.road, clayGeo, stoneGeo: parts.road });
    pav.geometry = parts.road; pav.material = mats.road;
  }
  t = lap('attach', t);

  const swap = (on) => {
    for (const s of swaps) { s.mesh.material = on ? s.stone : s.clay; if (s.clayGeo) s.mesh.geometry = on ? s.stoneGeo : s.clayGeo; }
    if (stepsMesh) stepsMesh.visible = on;
  };
  const mb = (w, h, bpp, mip = true) => (w * h * bpp * (mip ? 4 / 3 : 1)) / 1048576;
  const info = {
    bakeMs: +(performance.now() - T0).toFixed(0), times,
    textures: { wall: `${WALL.W}×${WALL.H} ×2（${WALL.PW}×${WALL.PH} 米）`, pave: `${PAVE.W}×${PAVE.H} ×2（${PAVE.P} 米）`, macro: `${MACRO.N}² ×2（${MACRO.size} 米）` },
    gpuMB: +(mb(WALL.W, WALL.H, 4) * 4 + mb(PAVE.W, PAVE.H, 4) * 2 + mb(MACRO.N, MACRO.N, 8, false) + mb(MACRO.N, MACRO.N, 4)).toFixed(1),
    samplesPerPixel: 3, meanAlbedo: { wall: +W.mean.toFixed(3), pave: +P.mean.toFixed(3) }, courses: W.courses.length, curvedWallTris: curved, partTris,
  };

  /** 把贴图画成一张图存下来：上排墙（反照率、法线、遮蔽），中排路面（反照率、法线、干草）与大尺度图，再下是两块 1:1 的细节，最下是构件用的不分缝石面。 */
  const tiles = async (name = 'stone-tiles') => {
    const c = document.createElement('canvas'), S = 512;
    c.width = S * 4; c.height = S * 3 + 256;
    const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
    const img = (src, w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const id = cv.getContext('2d').createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((h - 1 - j) * w + i) * 4, q = (j * w + i) * 4; const [r, gg, b] = f(src, q); id.data[o] = r; id.data[o + 1] = gg; id.data[o + 2] = b; id.data[o + 3] = 255; } cv.getContext('2d').putImageData(id, 0, 0); return cv; };
    const rgb = (s, q) => [s[q], s[q + 1], s[q + 2]], nrm = (s, q) => [s[q], s[q + 1], 255], ch = (k) => (s, q) => [s[q + k], s[q + k], s[q + k]];
    g.drawImage(img(W.A, WALL.W, WALL.H, rgb), 0, 0, S * 2, S);
    g.drawImage(img(W.N, WALL.W, WALL.H, nrm), S * 2, 0, S, S / 2);
    g.drawImage(img(W.N, WALL.W, WALL.H, ch(2)), S * 3, 0, S, S / 2);
    g.drawImage(img(W.A, WALL.W, WALL.H, ch(3)), S * 2, S / 2, S, S / 2);
    g.drawImage(img(W.N, WALL.W, WALL.H, ch(3)), S * 3, S / 2, S, S / 2);
    g.drawImage(img(P.A, PAVE.W, PAVE.H, rgb), 0, S, S, S);
    g.drawImage(img(P.N, PAVE.W, PAVE.H, nrm), S, S, S, S);
    g.drawImage(img(P.N, PAVE.W, PAVE.H, ch(3)), S * 2, S, S, S);
    g.drawImage(img(M.ground, MACRO.N, MACRO.N, rgb), S * 3, S, S, S);
    // 墙的反照率 1:1 的一角（看细节）
    const crop = img(W.A, WALL.W, WALL.H, rgb);
    g.drawImage(crop, 0, WALL.H - 256, 1024, 256, 0, S * 2, 1024, 256);
    const crop2 = img(P.A, PAVE.W, PAVE.H, rgb);
    g.drawImage(crop2, 0, 0, 1024, 256, 1024, S * 2, 1024, 256);
    // 最下一排：构件用的不分缝石面（反照率、法线）
    g.drawImage(img(W.PA, WALL.W, WALL.H, rgb), 0, S * 2 + 256, S * 2, S);
    g.drawImage(img(W.PN, WALL.W, WALL.H, nrm), S * 2, S * 2 + 256, S * 2, S);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    return (await fetch('/__shot/' + name + '.png', { method: 'POST', body: blob })).status;
  };
  // fx：环境反射探针。太阳定好之后（street-shot.js）调一次 fx.capture(要藏起来的物体)：拍立方体贴图、预滤波、挂到石材上。
  const fx = { on: { ...FX }, env: null, capture: () => null };
  if (fxAny()) {
    const at = [set.V0[0], set.roadY(set.V0[0], set.V0[1]) + FXK.env.height, set.V0[1]];
    fx.env = FX.env ? createStreetEnv(stage, at) : null;
    fx.capture = (skip = []) => {
      // 太阳换了方向（street-shot.js 在 applyStone 之后才定太阳）：重算"照不到太阳的地方"
      const d = stage.sun.position.clone().sub(stage.sun.target.position).normalize();
      if (d.distanceTo(fxU.sSunDir.value) > 1e-4) {
        fxU.sSunDir.value.copy(d);
        tx.fxS.image.data.set(bakeShade(M, d).data); tx.fxS.needsUpdate = true;
      }
      if (!fx.env) return null;
      const t0 = performance.now(), envTex = fx.env.capture(skip);
      for (const k in mats) { const m = mats[k]; m.envMap = envTex; m.envMapIntensity = FXK.env.intensity[k] ?? 1; m.needsUpdate = true; }
      info.envMs = +(performance.now() - t0).toFixed(0);
      return envTex;
    };
  }
  return { info, tiles, swap, materials: mats, textures: tx, fx };
}

/** 调试用：单独烘贴图（不接到布景上）。 */
export const _bake = { bakeWall, bakePave };
