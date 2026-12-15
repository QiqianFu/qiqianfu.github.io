// 建筑的"皮"：载入时用代码烘的贴图（都带 mipmap、sRGB、各向异性过滤）和一套与材质键对应的材质。
// 与布局无关，三个场景都可以用：bag.build({ materials: skin(), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW })。
//
// 尺度的考虑（远景）：砌体的层缝、瓦片、窗棂、栏杆都在 0.5 米以下，不做几何，全在贴图里；
//   贴图缩到很小时会平滑地淡成平均色（靠 mipmap），所以反差故意做得不大，远看不闪。
//   栏杆、窗棂、镂空穹顶是带 alpha 的薄片：远处 alpha 被 mipmap 平均成一个分数，画出来是平滑的"半透"，
//   不会像 alphaTest 那样忽有忽无（画法的取舍见下面 skin() 里的注释）。
//   这些贴图在透明的地方颜色和不透明处相同（只有 alpha 变），缩小后边上不会发黑。
// 材质只输出线性的受光颜色（色调映射在 air.js 的合成里做）。颜色的数值都是线性的。
import * as THREE from 'three';
import { fxOff } from '../fx/env.js';

// ================= 第二轮新增：程序化表面纹理（只增不改）=================
// 调用：skin({ rich: true })（可与 alpha / near 同用）返回另一套材质（单独缓存），键和 skin() 完全一样，只是 stone / roof / cream / paving / bluewood
//   换成了更细的程序贴图 + 法线贴图；其余键（dark / wood / metal / ivory / statue / rail / lattice / cage）原样沿用。不传 rich 时一切和以前相同。
//   用法不变：bag.build({ materials: skin({ rich: true }), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW })（rich 的贴图尺度和 SKIN_PROJECT 一致，不用换 project）。
// rich 版的内容（贴图 1024，每米 80 个纹素，同时生成法线贴图；缩小时 mipmap 把细缝、凹凸平均掉，远看只剩层线和明暗斑，不闪）：
//   stone    砌体：层高 0.3–0.52 米不等、错缝的石块（块长 0.5–1.4 米）、凹进去的灰缝、每块深浅/微暖冷不同、凿面麻点、竖向水渍、成片苔斑、少量裂纹
//   roof     石板 / 木瓦：0.32 米一行、错缝、每行下沿有挑出的厚边（带阴影）、个别瓦色不同、顺坡雨痕、苔斑
//   cream    同 roof，奶油色
//   paving   铺地：1.6 米的大石板（有的横分成两半）、灰缝里带苔、板面磨损深浅；颜色比旧 paving 浅一档，plaza.js / pathStrip 已改用它
//   bluewood 蓝灰色木作：竖向木板（0.2 米宽）、顺纹的木纹、板缝、深色节疤
// ================= 第四轮新增：更多材料 + 随高度的风化（只增不改）=================
// 新材料键（只在 skin({ rich: true }) 这套里；用法同 rich：bag.build({ materials: skin({ rich: true }), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW })）：
//   marble     亭阁的柱 / 拱 / 栏杆：很浅的暖白光洁石（几乎无缝，淡纹、轻污渍），略带光泽，逆光时边缘有一点暖色透光
//   ashlar     大块规整石材（基座、挡土墙）：层高 0.5–0.8 米、块长 1.0–2.2 米、缝细、暖灰、风化和明度差明显
//   oldstone   风化重、带苔的老石（墙脚、基座下部）：不规则的碎石块、深缝、苔斑；rubble 是它的别名（同一材质）
//   plaster    抹灰墙：浅米色，细裂纹、雨痕、局部剥落露出底下的石头
//   roofCream  偏粉的浅奶油色光洁屋面：板片很大（1.0 × 0.7 米）、缝很淡（长屋那片大屋面）
//   roofSlate  蓝灰色的板瓦（0.26 米一行的矩形石板，色差大）；roofDark 青灰 / 墨绿的尖顶屋面（同款更细、更深）
//   copper     带铜绿的金属屋面 / 尖饰（竖向咬口缝 + 铜绿流痕）
//   gilt       暖金色金属：屋脊饰、尖饰、栏杆顶（有高光；无贴图，颜色可再用顶点色调）
//   timber     青灰色木构（竖向板 + 顺纹，比 bluewood 灰一点）；timberLattice 它的浅色花格（带 alpha，窗棂图案，同 lattice，不投影）
//   stoneW     和 stone 同一张砌石贴图，只是多了下面说的风化（stone 本身不变）
//   mossy / 带风化的键（stoneW、ashlar、oldstone、plaster、marble）都会按下面的机制加墙脚苔带和檐下水渍。
// 新键的贴图尺度已加进 SKIN_PROJECT / SKIN_PROJECT_NEAR（marble / copper / timber / timberLattice 3.2 米一铺；roofCream / roofSlate / roofDark / plaster / oldstone 6.4 米；ashlar / stoneW 12.8 米），照常传 project 即可。
// SKIN_NO_SHADOW 也加了 timberLattice。
//
// ---- 同一材料在不同建筑之间的差异（"变化"的机制之一）----
// 顶点色（Bag.add(mat, geo, matrix, tint)，tint = [r, g, b]（线性））与贴图是**逐分量相乘**：最终反照率 = 贴图 × 材质 color × 顶点色。
// 所以给整栋楼一个 tint 不会破坏砌缝、纹理，只是整体偏色 / 偏亮暗。建议范围 0.8–1.2：暖一点 [1.06, 1.0, 0.9]，冷灰 [0.92, 0.97, 1.04]，旧一点 [0.85, 0.85, 0.85]。
// 也可以 tintBuilding(group, [r, g, b]) 事后整体乘一次（见下，会改几何体的顶点色）。
//
// ---- 随高度的风化（机制之二，重点）----
// 带风化的键（上面列的）在着色器里加两样东西：
//   墙脚苔带：离建筑底面 0 – 约 1.5 米，深绿褐色 + 受潮变暗，上沿参差、断续（不是一条直线）
//   檐下水渍：离檐口 0 – 约 4 米，竖向的深色流痕（成条、粗细不一、上深下淡）
// 位置信息来源（有就用，没有就回退）：
//   a) 顶点属性 aW（vec2）：x = (离建筑底面的高度，米，≥0) + 1；y = (离檐口的垂直距离，米，檐口以下为正，≥0) + 1。**0 表示"没设"。**
//      不用自己填：建好 Group 以后调一次 weatherize(group, { baseY = 0, eaveY = null })：baseY 是建筑底面在 group 局部坐标里的 y，
//      eaveY 是檐口（墙顶）高度（数字，或 (x, y, z) => 数字，给 null / 不给就没有檐下水渍），它遍历所有 mesh 的 position 写 aW。
//      （bag.build 合并时会丢掉自定义属性，所以只能事后写；不要在 build 之前调。）
//   b) 回退（没调 weatherize、或这个 mesh 没有 aW）：墙脚带用 世界 y − weatherUniforms.uGround.value，檐下水渍不画。
//      setGroundY(y) 改这个全局值（一个场景里建筑高度差很大时，建议每栋都调 weatherize，不要靠回退）。
// 强度：weatherUniforms.uMoss / uStain（全局 0..1，缺省 1）。
// 远看不闪：着色器里的噪声按屏幕导数淡出（频率超过像素就退回平均值），所以 300 米外只剩一条淡淡的深色脚带和水渍的整体明暗。

// ================= 第六轮新增：宏观不均匀（让建筑"不干净、不统一"）=================
// 问题：前几轮的纹理尺度太细（砌缝、麻点、细裂纹），200–350 米外被 mipmap 平均成一个均匀的颜色，每栋楼远看都是"一整片干净统一的色 + 一样的反光"。
// 做法：给**所有 rich 键**（stone、roof、cream、paving、bluewood 和第四轮的新键）的着色器加一层世界空间的宏观变化（只在 skin({ rich: true }) 这套里；
//   非 rich 的旧材质、valley / garden 用的 skin() / skin({ near: true }) 一概不变）。全部用世界坐标的三维噪声，所以跨相邻的面连续、不同建筑自然不同，
//   不需要每栋楼的种子；每一层噪声按屏幕导数淡出（波长 < 约 3 像素就退回平均），低频部分（1–13 米）远看稳定不闪。
//   1. 明度的成片起伏（1 / 2.2 / 5.5 / 13 米四档噪声叠加）+ 1.4 × 0.7 × 1.4 米的格子里约一成"换过的石头"（明显偏深或偏浅）
//   2. 色相偏移：成片偏暖黄 / 偏冷灰，另有偏粉的斑，"换过的石头"再偏黄
//   3. 老化斑：受潮发暗发冷（更滑）、日晒发白（更糙）的大片区域，水平的矿物色带
//   4. 竖向长雨痕（宽 0.2–1 米、长 2–6 米，只在近竖直面上）
//   5. 苔藓和地衣斑（灰绿 / 黄绿 / 橙色，墙脚偏多；苔藓处完全不反光）
//   6. 粗糙度和法线强度跟着上面的图变：受潮 / 雨痕处更亮滑，日晒和风化处更糙更哑，法线强度块间 0.3–1.4 倍
// 调节（weatherUniforms，全局，运行时可改；详见下面它的注释）：uMacro 总开关（缺省 1，0 = 回到上一轮外观），分项 uTone / uHue / uAge / uRain / uLichen / uRough / uNormal。
//   调试：任何页面地址加 ?macro=0 / ?macro=1.5。
// 每类表面的幅度在 KINDS 里：wall / roof / paving / wood / metal。

// 调试：任何页面地址加 ?rich=1 即让 skin() 缺省返回 rich 版（不改代码就能 A/B，如 rivendell.html?scene=arrival&rich=1；valley / garden 不加就不变）。
// 局限：贴图坐标是世界尺度的三向投影，没有"墙脚在哪"的信息，所以墙脚的深色苔痕 / 檐下水渍只能是随机分布的竖向流痕，不是真的从檐口流下来。

// ---------------------------------------------------------------- 确定性的噪声
const hash = (i, j, s = 0) => {
  let h = Math.imul(i + s * 7919, 374761393) + Math.imul(j - s * 104729, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** 可平铺的值噪声：格点周期 (px, py)。 */
function tnoise(x, y, px, py, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const m = (a, n) => ((a % n) + n) % n;
  const a = hash(m(i, px), m(j, py), seed), b = hash(m(i + 1, px), m(j, py), seed), c = hash(m(i, px), m(j + 1, py), seed), d = hash(m(i + 1, px), m(j + 1, py), seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const toByte = (c) => { const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };

/** 用 fill(x, y) → [r, g, b, a]（线性颜色，a 为 0..1）填一张 RGBA 贴图。y = 0 是贴图的下边（v = 0）。 */
function bake(w, h, fill, { repeat = true, clampV = false } = {}) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = fill(x, y), o = (y * w + x) * 4;
    data[o] = toByte(c[0]); data[o + 1] = toByte(c[1]); data[o + 2] = toByte(c[2]); data[o + 3] = Math.round(Math.max(0, Math.min(1, c[3] ?? 1)) * 255);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.wrapT = repeat && !clampV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- 贴图
/** 贴图的真实尺度：石墙、屋面的一张贴图铺 TILE 米见方。 */
export const TILE = 12.8;
const N = 512, PX = N / TILE;   // 每米 40 个纹素，一个纹素 2.5 厘米

/**
 * 琢石墙：水平的层（0.4 米一层）、错缝的石块、细的灰缝、每块石头深浅略有不同、大片的水渍和竖向的流痕。
 * n：贴图边长（纹素）；tile：铺多少米见方。缺省是远景那一档（512、12.8 米，一个纹素 2.5 厘米）；
 * 近景用 1024、6.4 米（一个纹素 6 毫米），多一层石面的麻点。
 */
function stoneTexture(base = [0.66, 0.60, 0.50], n = N, tile = TILE) {
  const ppm = n / tile, CH = Math.round(0.4 * ppm), rows = Math.round(n / CH), mw = Math.max(1, Math.round(0.012 * ppm)), near = ppm > 80;
  const blockOf = [], edge = [];
  for (let r = 0; r < rows; r++) {
    const id = new Int16Array(n), e = new Uint8Array(n);
    let x = Math.floor(hash(r, 1, 3) * ppm), k = 0;
    const start = x;
    while (x < start + n) {
      let len = Math.floor(0.65 * ppm) + Math.floor(hash(r, k, 5) * 0.85 * ppm);
      if (start + n - (x + len) < 0.55 * ppm) len = start + n - x;
      for (let i = 0; i < len; i++) { id[(x + i) % n] = k; if (i < mw) e[(x + i) % n] = 1; }
      x += len; k++;
    }
    blockOf.push(id); edge.push(e);
  }
  const P = n / 512;   // 大尺度噪声的周期按贴图边长缩放，保持可平铺
  return bake(n, n, (x, y) => {
    const r = Math.min(rows - 1, Math.floor(y / CH)), ly = y - r * CH, k = blockOf[r][x];
    let tone = 0.92 + 0.14 * hash(k, r, 11);
    const warm = (hash(k, r, 12) - 0.5) * 0.07;
    const mortar = ly < mw || edge[r][x];
    if (mortar) tone *= 0.70;
    else if (ly < 2 * mw || ly >= CH - mw || edge[r][(x + n - mw) % n] || edge[r][(x + mw) % n]) tone *= 0.93;
    // 大尺度的旧化（远景里真正看得见的是这一层）：成片的深浅、竖向的雨水流痕
    const blot = tnoise(x / (64 * P), y / (64 * P), 8, 8, 21) * 0.65 + tnoise(x / (128 * P), y / (128 * P), 4, 4, 24) * 0.35, streak = tnoise(x / (16 * P), y / (256 * P), 32, 2, 22);
    tone *= 0.84 + 0.28 * blot;
    tone *= 0.90 + 0.16 * streak * streak;
    if (near) {   // 近景：凿面的麻点、细的色差
      tone *= 0.93 + 0.10 * tnoise(x / 6, y / 6, Math.round(n / 6), Math.round(n / 6), 25) + 0.05 * tnoise(x / 2, y / 2, n / 2, n / 2, 26);
      if (!mortar && hash(x >> 1, y >> 1, 27) > 0.985) tone *= 0.82;
    }
    tone *= 0.97 + 0.06 * hash(x, y, 23);
    return [base[0] * tone * (1 + warm), base[1] * tone, base[2] * tone * (1 - warm), 1];
  });
}

/** 石面的细纹（各向同性，没有砌缝）：雕像、整块的白石柱用。平均亮度约为 1，颜色由材质的 color 或顶点色给。tile 见 SKIN_PROJECT。 */
function grainTexture(n = 512, vein = 0) {
  return bake(n, n, (x, y) => {
    let t = 0.90 + 0.12 * tnoise(x / 32, y / 32, n / 32, n / 32, 61) + 0.08 * tnoise(x / 8, y / 8, n / 8, n / 8, 62) + 0.06 * tnoise(x / 2, y / 2, n / 2, n / 2, 63);
    if (hash(x >> 1, y >> 1, 64) > 0.988) t *= 0.80;                                          // 小坑
    if (vein > 0) { const v = Math.abs(tnoise(x / 64 + 3 * tnoise(x / 90, y / 90, 6, 6, 65), y / 32, 8, 16, 66) - 0.5); if (v < 0.02) t *= 1 - vein * (1 - v / 0.02); }
    return [t, t, t, 1];
  });
}

/** 屋面：鱼鳞形的薄石板（0.4 米一行、错半块），每片下沿一道细影，个别石板偏深偏浅，顺坡的雨痕。v 沿坡向上。 */
function roofTexture(base = [0.76, 0.74, 0.68]) {
  const S = 16, rows = N / S;
  return bake(N, N, (x, y) => {
    let r = Math.floor(y / S), ly = y % S;
    let sx = (x + (r % 2) * (S / 2)) % N, k = Math.floor(sx / S), lx = sx % S;
    // 鱼鳞的圆下沿：下沿两角属于下面那一行
    const dip = 5.5 * Math.pow(Math.abs(lx - (S - 1) / 2) / (S / 2), 2.2);
    if (ly < dip) { r = (r + rows - 1) % rows; ly += S; sx = (x + (r % 2) * (S / 2)) % N; k = Math.floor(sx / S); lx = sx % S; }
    let tone = 0.90 + 0.17 * hash(k, r, 31);
    const odd = hash(k, r, 32);
    if (odd < 0.05) tone *= 0.78; else if (odd > 0.96) tone *= 1.10;
    const warm = (hash(k, r, 33) - 0.5) * 0.08;
    const dip2 = 5.5 * Math.pow(Math.abs(lx - (S - 1) / 2) / (S / 2), 2.2);
    const d = (ly >= S ? ly - S : ly) - (ly >= S ? 0 : dip2);   // 离本片下沿的距离
    if (ly >= S || d < 1.6) tone *= ly >= S ? 0.86 : 0.66;       // 被上一片压住的部分 / 下沿的影
    else if (lx === 0) tone *= 0.84;
    tone *= 0.84 + 0.24 * tnoise(x / 16, y / 256, 32, 2, 41);     // 顺坡的雨痕
    tone *= 0.90 + 0.16 * tnoise(x / 128, y / 128, 4, 4, 42);
    const lichen = tnoise(x / 32, y / 32, 16, 16, 43);            // 成片的苔痕：偏暗偏暖
    if (lichen > 0.60) { const k = Math.min(1, (lichen - 0.60) / 0.12); tone *= 1 - 0.16 * k; }
    return [base[0] * tone * (1 + warm), base[1] * tone, base[2] * tone * (1 - warm), 1];
  });
}

/** 栏杆（1 米高的一条，u 方向每米重复一次）：上下扶手 + 细立杆 + 立杆之间的尖拱。只有 alpha 在变。 */
function railTexture(color = [0.70, 0.65, 0.55]) {
  const W = 64, H = 64;
  return bake(W, H, (x, y) => {
    const v = y / H, bx = x % 16;
    let a = 0;
    if (v > 0.84 || v < 0.09) a = 1;                                  // 扶手、地袱
    else if (bx < 3) a = 1;                                           // 立杆
    else {
      const t = (bx - 3) / 13 - 0.5, arch = 0.80 - 2.2 * t * t * (0.6 + Math.abs(t));   // 立杆之间的尖拱
      if (Math.abs(v - arch) < 0.035) a = 1;
    }
    return [color[0], color[1], color[2], a];
  }, { clampV: true });
}

/** 窗棂（铺满一个窗洞的包围盒，不重复）：边框、中梃、横档、上部的尖拱分格。 */
function latticeTexture(color = [0.58, 0.53, 0.45]) {
  const W = 64, H = 128;
  return bake(W, H, (x, y) => {
    const u = (x + 0.5) / W, v = (y + 0.5) / H;
    let a = 0;
    if (Math.abs(u - 0.5) < 0.05) a = 1;                               // 中梃
    if (v < 0.62 && (Math.abs(v - 0.22) < 0.014 || Math.abs(v - 0.44) < 0.014)) a = 1;   // 横档
    if (v < 0.66 && (Math.abs(u - 0.25) < 0.022 || Math.abs(u - 0.75) < 0.022)) a = 1;   // 细竖棂
    // 上部：两个小尖拱 + 中间一个圆
    for (const cx of [0.25, 0.75]) {
      const dx = Math.abs(u - cx) / 0.25, top = 0.66 + 0.16 * Math.sqrt(Math.max(0, 1 - dx * dx));
      if (v >= 0.66 && Math.abs(v - top) < 0.016 && dx < 1) a = 1;
    }
    const rr = Math.hypot((u - 0.5) * 1.0, (v - 0.88) * 2.0);
    if (Math.abs(rr - 0.15) < 0.022) a = 1;
    return [color[0], color[1], color[2], a];
  }, { repeat: false });
}

/** 镂空穹顶的壳（u 绕一圈、v 从檐到顶，都重复）：斜交的花格，下密上疏。 */
function cageTexture(color = [0.74, 0.66, 0.46]) {
  const W = 64, H = 64;
  return bake(W, H, (x, y) => {
    const u = x / W, v = y / H;
    const d1 = Math.abs(((u + v) % 0.5) - 0.25), d2 = Math.abs(((u - v + 1) % 0.5) - 0.25);
    let a = 0;
    if (d1 > 0.19 || d2 > 0.19) a = 1;                                 // 斜交的两组条
    if (Math.abs((v % 0.5) - 0.25) > 0.215) a = 1;                     // 水平箍
    const tone = 0.92 + 0.12 * hash(x >> 2, y >> 2, 51);
    return [color[0] * tone, color[1] * tone, color[2] * tone, a];
  });
}


// ---------------------------------------------------------------- 第二轮：rich 贴图（颜色 + 高度 → 法线）
/** 用 fill(x, y) → [r, g, b, h]（线性颜色；h 是高度，单位米）填一张颜色贴图和一张法线贴图。 */
function bakeRich(n, tile, fill, { normalStrength = 1 } = {}) {
  const col = new Uint8Array(n * n * 4), hgt = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = fill(x, y), o = (y * n + x) * 4;
    col[o] = toByte(c[0]); col[o + 1] = toByte(c[1]); col[o + 2] = toByte(c[2]); col[o + 3] = 255;
    hgt[y * n + x] = c[3];
  }
  const nor = new Uint8Array(n * n * 4), px = tile / n;
  const H = (x, y) => hgt[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) / (2 * px) * normalStrength, dy = (H(x, y + 1) - H(x, y - 1)) / (2 * px) * normalStrength;
    const l = Math.hypot(dx, dy, 1), o = (y * n + x) * 4;
    nor[o] = Math.round((-dx / l * 0.5 + 0.5) * 255); nor[o + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255); nor[o + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); nor[o + 3] = 255;
  }
  const mk = (data, srgb) => {
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = 16; t.needsUpdate = true; return t;
  };
  return { map: mk(col, true), normalMap: mk(nor, false) };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** 把 0..tile 米切成若干行，行高在 heights 里循环随机；返回每行的 [起, 止) 纹素。 */
function courses(n, ppm, heights, seed) {
  const rows = []; let y = 0, k = 0;
  while (y < n) { let h = Math.round(heights[Math.floor(hash(k, 7, seed) * heights.length)] * ppm); if (n - (y + h) < 0.25 * ppm) h = n - y; rows.push([y, y + h]); y += h; k++; }
  return rows;
}
/** 一行里的石块：[起, 止) 列表（环绕）。 */
function blocksOf(n, ppm, row, lo, hi, seed) {
  const list = []; let x = Math.floor(hash(row, 3, seed) * ppm), k = 0; const start = x;
  while (x < start + n) { let len = Math.round((lo + hash(row, k, seed + 1) * (hi - lo)) * ppm); if (start + n - (x + len) < 0.4 * ppm) len = start + n - x; list.push([x, x + len]); x += len; k++; }
  return list;
}

function stoneRich(base = [0.66, 0.60, 0.50]) {
  const n = 1024, ppm = n / TILE, P = n / 512;
  const rowsList = courses(n, ppm, [0.30, 0.40, 0.40, 0.52], 71);
  const rowOf = new Int16Array(n), blk = rowsList.map((r, i) => { for (let y = r[0]; y < r[1]; y++) rowOf[y] = i; return blocksOf(n, ppm, i, 0.5, 1.4, 73); });
  const blockId = rowsList.map((_, i) => { const a = new Int16Array(n), b = blk[i]; b.forEach(([s, e], k) => { for (let x = s; x < e; x++) a[x % n] = k; }); return a; });
  const bounds = blk.map((b) => b.map(([s, e]) => [s % n, e - s]));
  const mw = 0.014 * ppm;
  return bakeRich(n, TILE, (x, y) => {
    const r = rowOf[y], [y0, y1] = rowsList[r], k = blockId[r][x];
    const [bs, bl] = bounds[r][k];
    const dxe = Math.min(((x - bs + n) % n), bl - ((x - bs + n) % n)), dye = Math.min(y - y0, y1 - 1 - y);
    const d = Math.min(dxe, dye);   // 离块边的纹素距离
    let tone = 1.0 + 0.16 * hash(k, r, 81) + (hash(r, 0, 82) - 0.5) * 0.06;
    const warm = (hash(k, r, 83) - 0.5) * 0.09;
    let h = 0;
    if (d < mw) { tone *= 0.66; h = -0.035; }
    else if (d < mw + 3) { const t = (d - mw) / 3; tone *= 0.80 + 0.2 * t; h = -0.035 * (1 - t) * (1 - t); }
    // 凿面：块内的凹凸（每块一个倾向）和麻点
    const chisel = tnoise(x / 5, y / 5, n / 5, n / 5, 84) - 0.5, bump = tnoise(x / 18 + k * 3.1, y / 18 + r * 1.7, n / 18, n / 18, 85) - 0.5;
    h += 0.010 * chisel + 0.014 * bump; tone *= 0.97 + 0.08 * chisel;
    if (d >= mw && hash(x >> 1, y >> 1, 86) > 0.985) { tone *= 0.78; h -= 0.008; }
    // 大尺度旧化：成片明暗、竖向水渍、苔斑、裂纹
    const blot = tnoise(x / (70 * P), y / (70 * P), 8, 8, 87) * 0.6 + tnoise(x / (150 * P), y / (150 * P), 4, 4, 88) * 0.4;
    tone *= 0.90 + 0.26 * blot;
    const st = tnoise(x / 7, y / 230, 146, 4, 89), streak = clamp01((st - 0.55) * 4);
    tone *= 1 - 0.14 * streak;
    const moss = tnoise(x / 40, y / 40, 25, 25, 90); let g = 1;
    if (moss > 0.62) { const m = clamp01((moss - 0.62) / 0.1); tone *= 1 - 0.10 * m; g = 1 + 0.04 * m; }
    if (hash(k, r, 91) > 0.93 && d > mw) { const cr = Math.abs(tnoise(x / 9 + k, y / 9, 114, 114, 92) - 0.5); if (cr < 0.012) { tone *= 0.55; h -= 0.01; } }
    return [base[0] * tone * (1 + warm), base[1] * tone * g, base[2] * tone * (1 - warm) * (g > 1 ? 0.97 : 1), h];
  }, { normalStrength: 1 });
}

function roofRich(base = [0.76, 0.74, 0.68]) {
  const n = 1024, ppm = n / TILE, P = n / 512;
  const RH = Math.round(0.32 * ppm), rows = Math.floor(n / RH), rh = n / rows;
  return bakeRich(n, TILE, (x, y) => {
    const r = Math.min(rows - 1, Math.floor(y / rh)), ly = y - r * rh;
    const off = hash(r, 1, 101) * 0.6 * ppm, sl = 0.55 * ppm, sx = (x + off) % n, k = Math.floor(sx / sl), lx = sx - k * sl;
    let tone = 0.90 + 0.17 * hash(k, r, 102), warm = (hash(k, r, 103) - 0.5) * 0.08;
    const odd = hash(k, r, 104);
    if (odd < 0.05) tone *= 0.76; else if (odd > 0.95) { tone *= 1.10; warm += 0.03; }
    let h = 0;
    const lip = 0.16 * rh;   // 下沿：瓦片厚边 + 其下的阴影
    if (ly < lip + 3) { tone *= 0.52 + 0.2 * (ly / (lip + 3)); h = -0.02; }
    else h = 0.025 * ((ly - lip) / rh);                              // 每片从下往上略微翘起
    if (lx < 1.5) { tone *= 0.72; h -= 0.012; }
    tone *= 0.94 + 0.10 * hash(x >> 1, y >> 1, 105) + 0.05 * (tnoise(x / 4, y / 14, n / 4, n / 14, 106) - 0.5);
    tone *= 0.82 + 0.26 * tnoise(x / 14, y / (220 * P), 74, 4, 107);              // 顺坡雨痕
    tone *= 0.88 + 0.20 * tnoise(x / (110 * P), y / (110 * P), 5, 5, 108);
    const lichen = tnoise(x / 30, y / 30, 34, 34, 109);
    if (lichen > 0.60) tone *= 1 - 0.18 * clamp01((lichen - 0.60) / 0.12);
    return [base[0] * tone * (1 + warm), base[1] * tone, base[2] * tone * (1 - warm), h];
  });
}

function pavingRich(base = [0.62, 0.59, 0.53]) {
  const n = 1024, ppm = n / TILE, cell = Math.round(1.6 * ppm), cells = Math.round(n / cell), jw = 0.03 * ppm;
  return bakeRich(n, TILE, (x, y) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), lx = x - cx * cell, ly = y - cy * cell;
    // 有的石板横分成两半
    const split = hash(cx, cy, 111) > 0.55; let sy = ly, sub = 0;
    if (split) { const half = cell / 2; sub = ly >= half ? 1 : 0; sy = ly - sub * half; }
    const ch = split ? cell / 2 : cell, d = Math.min(lx, cell - 1 - lx, sy, ch - 1 - sy);
    const id = cx * 17 + cy * 3 + sub;
    let tone = 0.92 + 0.14 * hash(id, cy, 112), warm = (hash(id, 1, 113) - 0.5) * 0.07, h = 0, g = 1;
    if (d < jw) { tone *= 0.50; h = -0.03; const m = tnoise(x / 6, y / 6, n / 6, n / 6, 114); if (m > 0.5) g = 1.08; }
    else if (d < jw + 3) { const t = (d - jw) / 3; tone *= 0.85 + 0.15 * t; h = -0.02 * (1 - t); }
    tone *= 0.88 + 0.22 * tnoise(x / 60, y / 60, 17, 17, 115);                                   // 磨损深浅
    tone *= 0.95 + 0.07 * hash(x >> 1, y >> 1, 116);
    h += 0.008 * (tnoise(x / 7, y / 7, n / 7, n / 7, 117) - 0.5);
    return [base[0] * tone * (1 + warm), base[1] * tone * g, base[2] * tone * (1 - warm), h];
  });
}

function woodRich() {
  const n = 512, ppm = n / 3.2, pw = Math.round(0.2 * ppm);
  return bakeRich(n, 3.2, (x, y) => {
    const p = Math.floor(x / pw), lx = x - p * pw;
    let tone = 0.92 + 0.14 * hash(p, 0, 121), h = 0;
    if (lx < 1.5) { tone *= 0.55; h = -0.012; }
    const warp = 6 * tnoise(x / 40 + p * 7, y / 90, 13, 6, 122);
    const grain = tnoise((x + warp) / 2.2, y / 70 + p * 5.3, Math.round(n / 2.2), 7, 123);
    tone *= 0.84 + 0.32 * grain; h += 0.004 * (grain - 0.5);
    const kn = tnoise(x / 18, (y + p * 91) / 18, 28, 28, 124);                                   // 节疤
    if (kn > 0.78) { const m = clamp01((kn - 0.78) / 0.08); tone *= 1 - 0.35 * m; h -= 0.004 * m; }
    tone *= 0.90 + 0.18 * tnoise(x / 120, y / 200, 4, 3, 125);
    const t = tone * (0.98 + 0.04 * hash(x, y, 126));
    return [t, t, t, h];
  }, { normalStrength: 1 });
}

// ---------------------------------------------------------------- 第四轮：新材料的贴图
function ashlarRich(base = [0.66, 0.62, 0.55]) {
  const n = 1024, ppm = n / TILE, P = n / 512;
  const rowsList = courses(n, ppm, [0.5, 0.6, 0.7, 0.8], 201);
  const rowOf = new Int16Array(n), blk = rowsList.map((r, i) => { for (let y = r[0]; y < r[1]; y++) rowOf[y] = i; return blocksOf(n, ppm, i, 1.0, 2.2, 203); });
  const blockId = rowsList.map((_, i) => { const a = new Int16Array(n); blk[i].forEach(([s, e], k) => { for (let x = s; x < e; x++) a[x % n] = k; }); return a; });
  const mw = 0.006 * ppm + 0.6;
  return bakeRich(n, TILE, (x, y) => {
    const r = rowOf[y], [y0, y1] = rowsList[r], k = blockId[r][x], [bs, e0] = blk[r][k], bl = e0 - bs;
    const dxe = Math.min((x - bs + n) % n, bl - ((x - bs + n) % n)), dye = Math.min(y - y0, y1 - 1 - y), d = Math.min(dxe, dye);
    let tone = 0.92 + 0.20 * hash(k, r, 211), warm = (hash(k, r, 212) - 0.5) * 0.08, h = 0;
    if (d < mw) { tone *= 0.72; h = -0.012; } else if (d < mw + 2) { tone *= 0.9 + 0.1 * (d - mw) / 2; h = -0.006 * (1 - (d - mw) / 2); }
    // 每块自己的缓坡（块面略鼓）
    const bx = ((x - bs + n) % n) / bl - 0.5, by = (y - y0) / (y1 - y0) - 0.5;
    h += 0.01 * (1 - 4 * (bx * bx + by * by) * 0.5);
    h += 0.006 * (tnoise(x / 9, y / 9, n / 9, n / 9, 213) - 0.5);
    tone *= 0.97 + 0.07 * (tnoise(x / 4, y / 4, n / 4, n / 4, 214) - 0.5) * 2;
    tone *= 0.86 + 0.28 * (tnoise(x / (80 * P), y / (80 * P), 6, 6, 215) * 0.6 + tnoise(x / (160 * P), y / (160 * P), 3, 3, 216) * 0.4);
    const st = clamp01((tnoise(x / 9, y / 260, 114, 4, 217) - 0.55) * 4); tone *= 1 - 0.12 * st;
    return [base[0] * tone * (1 + warm), base[1] * tone, base[2] * tone * (1 - warm), h];
  });
}

/** 老石：不规则碎石块（抖动格点的 Voronoi），深缝，每块深浅不一，苔斑。 */
function oldRich(base = [0.50, 0.48, 0.43]) {
  const n = 512, tile = 6.4, ppm = n / tile, cs = 0.42 * ppm, g = Math.round(n / cs), csz = n / g;
  const px = [], py = [];
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) { px.push((i + 0.15 + 0.7 * hash(i, j, 221)) * csz); py.push((j + 0.15 + 0.7 * hash(i, j, 222)) * csz); }
  return bakeRich(n, tile, (x, y) => {
    const ci = Math.floor(x / csz), cj = Math.floor(y / csz);
    let f1 = 1e9, f2 = 1e9, id = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = (ci + di + g) % g, b = (cj + dj + g) % g, cx = px[b * g + a] + (ci + di - a) * csz, cy = py[b * g + a] + (cj + dj - b) * csz;
      const d = Math.hypot((x - cx) * 1, (y - cy) * 1.25);
      if (d < f1) { f2 = f1; f1 = d; id = b * g + a; } else if (d < f2) f2 = d;
    }
    const edge = f2 - f1;   // 越小越靠近缝
    let tone = 0.80 + 0.40 * hash(id, 1, 223), warm = (hash(id, 2, 224) - 0.5) * 0.12, h = 0, gr = 1;
    const jw = 0.018 * ppm;
    if (edge < jw) { tone *= 0.45; h = -0.03; } else if (edge < jw + 4) { const t = (edge - jw) / 4; tone *= 0.7 + 0.3 * t; h = -0.03 * (1 - t) * (1 - t); } else h = 0.02 * clamp01((edge - jw - 4) / 20);
    h += 0.012 * (tnoise(x / 6, y / 6, n / 6, n / 6, 225) - 0.5);
    tone *= 0.88 + 0.24 * tnoise(x / 50, y / 50, 10, 10, 226);
    const moss = tnoise(x / 24, y / 24, 21, 21, 228);
    if (moss > 0.52) { const m = clamp01((moss - 0.52) / 0.14); tone *= 1 - 0.26 * m; gr = 1 + 0.07 * m; warm -= 0.03 * m; }
    return [base[0] * tone * (1 + warm), base[1] * tone * gr, base[2] * tone * (1 - warm) * (gr > 1 ? 0.9 : 1), h];
  });
}

function plasterRich(base = [0.78, 0.72, 0.60]) {
  const n = 512, tile = 6.4, P = n / 512;
  return bakeRich(n, tile, (x, y) => {
    let tone = 0.93 + 0.08 * tnoise(x / 3, y / 3, n / 3, n / 3, 231);
    tone *= 0.88 + 0.24 * (tnoise(x / (60 * P), y / (60 * P), 8, 8, 232) * 0.6 + tnoise(x / (140 * P), y / (140 * P), 3, 3, 233) * 0.4);
    const st = clamp01((tnoise(x / 6, y / 200, 85, 3, 234) - 0.52) * 3.5); tone *= 1 - 0.16 * st;
    let h = 0.004 * (tnoise(x / 5, y / 5, n / 5, n / 5, 235) - 0.5);
    // 细裂纹：噪声等值线
    const c = Math.abs(tnoise(x / 40 + tnoise(x / 17, y / 17, 30, 30, 237) * 1.4, y / 40, 13, 13, 236) - 0.5);
    if (c < 0.0035) { tone *= 0.72; h -= 0.002; }
    // 剥落：露出底下的石头（偏灰、偏暗）
    const fl = tnoise(x / 28, y / 28, 18, 18, 238);
    let r = base[0], g = base[1], b = base[2];
    if (fl > 0.84) { const k = clamp01((fl - 0.84) / 0.03); r = r * (1 - k) + 0.56 * k; g = g * (1 - k) + 0.52 * k; b = b * (1 - k) + 0.46 * k; h -= 0.006 * k; tone *= 0.92 + 0.2 * hash(x >> 2, y >> 2, 239) * k; }
    return [r * tone, g * tone, b * tone, h];
  });
}

function marbleRich(base = [0.84, 0.81, 0.74]) {
  const n = 512, tile = 3.2;
  return bakeRich(n, tile, (x, y) => {
    let tone = 0.96 + 0.05 * tnoise(x / 40, y / 40, 13, 13, 241);
    // 淡淡的斜向纹路
    const w = tnoise(x / 70 + 2 * tnoise(x / 45, y / 45, 11, 11, 242), y / 26, 7, 20, 243), v = Math.abs(w - 0.5);
    if (v < 0.05) tone *= 1 - 0.07 * (1 - v / 0.05);
    const vein = Math.abs(tnoise((x + 0.6 * y) / 90, (y - 0.3 * x) / 55, 6, 9, 244) - 0.5);
    if (vein < 0.012) tone *= 0.90;
    tone *= 0.97 + 0.035 * hash(x, y, 245);
    const stain = tnoise(x / 120, y / 90, 4, 5, 246); if (stain > 0.6) tone *= 1 - 0.06 * clamp01((stain - 0.6) / 0.15);
    return [base[0] * tone, base[1] * tone, base[2] * tone * 0.99, 0.001 * (tnoise(x / 8, y / 8, n / 8, n / 8, 247) - 0.5)];
  }, { normalStrength: 0.5 });
}

/** 大板片屋面：每片 pw × ph 米，错缝，缝很淡；tone 的块间差异由 var 控制。 */
function bigRoofRich({ base, pw, ph, seam = 0.9, vari = 0.06, warmVar = 0.02, seed = 251, wear = 0.1 }) {
  const n = 512, tile = 6.4, ppm = n / tile, rows = Math.max(1, Math.round(tile / ph)), rh = n / rows, sl = pw * ppm;
  return bakeRich(n, tile, (x, y) => {
    const r = Math.min(rows - 1, Math.floor(y / rh)), ly = y - r * rh, off = hash(r, 1, seed) * sl, sx = (x + off) % n, k = Math.floor(sx / sl), lx = sx - k * sl;
    let tone = 1 - vari + 2 * vari * hash(k, r, seed + 1), warm = (hash(k, r, seed + 2) - 0.5) * warmVar, h = 0;
    if (ly < 2) { tone *= seam * 0.95; h = -0.01; } else h = 0.01 * ly / rh;
    if (lx < 1) { tone *= seam; h -= 0.005; }
    tone *= 1 - wear + wear * 2 * tnoise(x / 60, y / 60, 9, 9, seed + 3);
    tone *= 0.97 + 0.04 * hash(x >> 1, y >> 1, seed + 4);
    return [base[0] * tone * (1 + warm), base[1] * tone, base[2] * tone * (1 - warm), h];
  });
}
const roofCreamRich = () => bigRoofRich({ base: [0.84, 0.72, 0.62], pw: 1.0, ph: 0.7, seam: 0.93, vari: 0.05, warmVar: 0.04, seed: 251, wear: 0.08 });
function slateRich(base, fine) {
  const n = 512, tile = 6.4, ppm = n / tile, rh0 = (fine ? 0.20 : 0.26) * ppm, rows = Math.round(n / rh0), rh = n / rows;
  return bakeRich(n, tile, (x, y) => {
    const r = Math.min(rows - 1, Math.floor(y / rh)), ly = y - r * rh, sl = (fine ? 0.30 : 0.42) * ppm * (0.85 + 0.3 * hash(r, 3, 261));
    const off = hash(r, 1, 262) * sl, sx = (x + off) % n, k = Math.floor(sx / sl), lx = sx - k * sl;
    let tone = 0.84 + 0.30 * hash(k, r, 263), warm = (hash(k, r, 264) - 0.5) * 0.10, h = 0;
    if (hash(k, r, 265) > 0.93) tone *= 0.75;
    if (ly < 2.5) { tone *= 0.55; h = -0.015; } else h = 0.02 * (ly / rh);
    if (lx < 1.2) { tone *= 0.7; h -= 0.008; }
    tone *= 0.88 + 0.22 * tnoise(x / 9, y / 120, 57, 4, 266);
    tone *= 0.90 + 0.18 * tnoise(x / 50, y / 50, 10, 10, 267);
    return [base[0] * tone * (1 - warm * 0.5), base[1] * tone, base[2] * tone * (1 + warm), h];
  });
}
function copperRich() {
  const n = 256, tile = 3.2, ppm = n / tile, sw = 0.55 * ppm;
  return bakeRich(n, tile, (x, y) => {
    const k = Math.floor(x / sw), lx = x - k * sw;
    let tone = 0.92 + 0.16 * hash(k, 0, 271), h = 0;
    if (lx < 2.5) { tone *= 1.18; h = 0.02; } else if (lx > sw - 1.5) { tone *= 0.7; h = -0.01; }
    // 铜绿（偏青）和裸铜（偏褐）：竖向的流痕
    const pat = tnoise(x / 8 + k * 3, y / 70, 32, 4, 272) * 0.6 + tnoise(x / 30, y / 30, 8, 8, 273) * 0.4;
    const g = clamp01((pat - 0.28) / 0.22);
    const cu = [0.42, 0.24, 0.14], ve = [0.28, 0.50, 0.44];
    return [(cu[0] * (1 - g) + ve[0] * g) * tone, (cu[1] * (1 - g) + ve[1] * g) * tone, (cu[2] * (1 - g) + ve[2] * g) * tone, h];
  });
}

// ---------------------------------------------------------------- 第四轮：随高度的风化（着色器补丁）
/**
 * 全局的风化 / 宏观不均匀参数（所有带补丁的材质共用，运行时可改）：
 *   uGround  回退用的地面高度（世界 y）；uMoss / uStain  墙脚苔带、檐下水渍的强度（0..1，只对 base = true 的键）
 *   uMacro   【总开关】宏观不均匀（0.5–10 米尺度的色斑、老化斑、雨痕、苔藓、反光变化）的总强度，缺省 1，0 = 关（回到上一轮的外观）
 *   下面是各分项的系数（乘在 uMacro 上，缺省都是 1）：
 *   uTone    明度的成片起伏 + "换过的石头"（1.4 米 × 0.7 米的格子里约一成跳色）的幅度
 *   uHue     色相偏移（偏暖黄 / 偏冷灰 / 偏粉）的幅度
 *   uAge     大片受潮发暗（更滑）/ 日晒发白（更糙）的斑块，矿物色带
 *   uRain    竖向的长雨痕（宽 0.2–1 米、长 2–6 米）
 *   uLichen  苔藓和地衣（灰绿、黄绿、橙色）斑块；苔藓处完全不反光
 *   uRough   粗糙度跟着上面的图变的幅度（0 = 反光处处一样）；uNormal 法线强度的块间差异
 */
export const weatherUniforms = {
  uGround: { value: 0 }, uMoss: { value: 1 }, uStain: { value: 1 },
  uMacro: { value: 1 }, uTone: { value: 1 }, uHue: { value: 1 }, uAge: { value: 1 }, uRain: { value: 1 }, uLichen: { value: 1 }, uRough: { value: 1 }, uNormal: { value: 1 },
};
// 调试：地址加 ?macro=0（关）/ ?macro=1.5（加强）直接设 uMacro，不改代码就能前后对比
if (typeof location !== 'undefined') { const mm = /[?&]macro=([\d.]+)/.exec(location.search); if (mm) weatherUniforms.uMacro.value = +mm[1]; }
export const setGroundY = (y) => { weatherUniforms.uGround.value = y; };

const KINDS = {   // 各类表面的宏观参数：[明度幅度, 色相幅度, 雨痕, 苔藓, 老化斑]
  wall: [0.95, 1.7, 1.0, 1.0, 1.4],
  roof: [0.5, 0.7, 0.6, 0.7, 0.6],   // 第七轮（主会话）：屋面的斑驳调低——参考图里大屋面比较均匀，脏的主要是石墙、基座和岩台
  paving: [0.8, 1.4, 0.0, 1.0, 1.5],
  wood: [0.34, 0.6, 1.0, 0.5, 0.9],
  metal: [0.22, 0.5, 0.8, 0.0, 0.6],
};

/**
 * 给材质打补丁（onBeforeCompile）。warm：逆光边缘的暖色透光（marble）；base = true：墙脚苔带 + 檐下水渍（见头部"随高度的风化"）；
 * kind：'wall' | 'roof' | 'paving' | 'wood' | 'metal'，决定宏观不均匀的各项幅度（KINDS）；macro = false 则不加宏观层。
 */
function weathered(mat, { warm = 0, moss = 1, stain = 1, base = true, kind = 'wall', macro = true, detail = null } = {}) {
  const K = KINDS[kind];
  // fx（第八轮）：近看的"残缺"——裂缝、剥落 / 崩缺的浅坑、朝上的面和凹处的积灰与苔；都同时改颜色、粗糙度和法线（从高度求导的凹凸），
  //   只在一个像素小于约 2–3 厘米时出现（远景的 arrival / valley 里自动没有，不花样、不闪）。detail = 强度（石墙 / 铺地缺省 1，屋面 0.5，木 / 金属 0）。?fxoff=crack 关掉。
  const D = fxOff('crack') ? 0 : (detail ?? ({ wall: 1, paving: 1, roof: 0.5 }[kind] || 0));
  const key = `skinW8:${warm}:${moss}:${stain}:${base ? 1 : 0}:${kind}:${macro ? 1 : 0}:${D}`;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, weatherUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aW;\nvarying vec2 vW;\nvarying vec3 vWPos;\nvarying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * normal);');
    const bandCode = base ? `
  {
    float c = dot(vWPos.xz, vec2(0.7071));
    float fw = fwidth(c);
    float f1 = 1.0 - smoothstep(0.25, 0.9, fw * 3.0), f2 = 1.0 - smoothstep(0.25, 0.9, fw * 9.0);
    float bh = vW.x > 0.5 ? vW.x - 1.0 : vWPos.y - uGround;
    float edge = 1.4 + 1.1 * mix(0.5, swN(vec2(c * 1.1, 3.7)), f1);
    float band = (1.0 - smoothstep(0.15, edge, bh));
    float broken = mix(0.6, 0.45 + 0.55 * swN(vec2(c * 3.0, bh * 3.0)), f2);
    float m = band * broken * uMoss * ${moss.toFixed(2)};
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.55, 0.36), clamp(m, 0.0, 0.85));
    swMoss = max(swMoss, clamp(m, 0.0, 1.0));
    if (vW.y > 0.5) {
      float e = vW.y - 1.0;
      float s1 = mix(0.5, swN(vec2(c * 1.3, 1.1)), f1) * 0.6 + mix(0.5, swN(vec2(c * 4.1, vWPos.y * 0.12)), f2) * 0.4;
      float streak = smoothstep(0.50, 0.80, s1);
      float sb = (1.0 - smoothstep(0.3, 4.2, e)) * smoothstep(0.0, 0.25, e + 0.2);
      float k = sb * streak * uStain * ${stain.toFixed(2)};
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.70, 0.66, 0.58), clamp(k, 0.0, 0.8));
      swWet = max(swWet, clamp(k, 0.0, 1.0) * 0.5);
    }
  }` : '';
    const macroCode = macro ? `
  {
    vec3 P = vWPos;
    float fw = length(fwidth(P));
    vec3 wn = normalize(vWN);
    float vert = 1.0 - smoothstep(0.55, 0.95, abs(wn.y));
    float M = uMacro;
    // ---- 明度：1–13 米的成片起伏 + 小块"换过的石头"
    float a1 = swO(P, 2.2, fw), a2 = swO(P + vec3(7.3, 1.7, 3.1), 5.5, fw), a3 = swO(P + vec3(2.1, 9.4, 5.2), 13.0, fw), a4 = swO(P + vec3(5.0, 3.0, 8.0), 1.0, fw);
    float lum = (a1 - 0.5) * 0.7 + (a2 - 0.5) * 1.4 + (a3 - 0.5) * 1.2 + (a4 - 0.5) * 0.3;
    vec3 cell = floor(P / vec3(1.4, 0.7, 1.4));
    float hs = swH3(cell), hs2 = swH3(cell + 17.3);
    float cellFade = 1.0 - smoothstep(0.15, 0.5, fw / 0.7);
    float swap = step(0.92, hs) * cellFade;
    lum += swap * (hs2 - 0.5) * 0.8;
    diffuseColor.rgb *= max(0.2, 1.0 + lum * ${K[0].toFixed(2)} * uTone * M);
    // ---- 色相：偏暖黄 / 偏冷灰 / 偏粉
    float h1 = (swO(P + vec3(11.0, 4.0, 2.0), 6.5, fw) - 0.5) * 2.0, h2 = swO(P + vec3(3.0, 8.0, 12.0), 3.5, fw);
    vec3 hue = h1 > 0.0 ? mix(vec3(1.0), vec3(1.14, 1.0, 0.80), h1) : mix(vec3(1.0), vec3(0.88, 0.98, 1.10), -h1);
    hue = mix(hue, hue * vec3(1.10, 0.93, 0.95), smoothstep(0.62, 0.80, h2) * 0.8);
    hue = mix(hue, hue * vec3(1.04, 1.0, 0.92), swap * 0.5);
    diffuseColor.rgb *= mix(vec3(1.0), hue, clamp(uHue * M * ${K[1].toFixed(2)}, 0.0, 1.5));
    // ---- 老化斑：受潮发暗（更滑）、日晒发白（更糙）、矿物色带
    float w1 = swO(P + vec3(1.0, 6.0, 9.0), 4.5, fw) * 0.65 + swO(P + vec3(9.0, 2.0, 4.0), 11.0, fw) * 0.35;
    float wet = smoothstep(0.56, 0.72, w1);
    float bl = smoothstep(0.64, 0.80, swO(P + vec3(4.0, 13.0, 1.0), 8.0, fw) * 0.7 + swO(P + vec3(6.0, 5.0, 14.0), 3.0, fw) * 0.3);
    float strata = (swN3(vec3(P.y * 1.7, (P.x + P.z) * 0.05, 0.3)) - 0.5) * mix(0.0, 1.0, smoothstep(fw, 3.0 * fw, 0.6));
    float ageK = uAge * M * ${K[4].toFixed(2)};
    diffuseColor.rgb *= 1.0 - 0.30 * wet * ageK;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.95, 0.98, 1.03), wet * ageK);
    diffuseColor.rgb *= 1.0 + 0.16 * bl * ageK;
    diffuseColor.rgb *= 1.0 + 0.16 * strata * ageK;
    // ---- 竖向长雨痕（宽 0.2–1 米，长 2–6 米）
    float c2 = dot(P.xz, vec2(0.7071));
    float rn = swN3(vec3(c2 / 0.9, P.y / 5.0, 3.3)) * 0.6 + swN3(vec3(c2 / 0.28, P.y / 3.0, 7.1)) * mix(0.0, 0.4, smoothstep(fw, 3.0 * fw, 0.28)) + 0.2 * (1.0 - mix(0.0, 1.0, smoothstep(fw, 3.0 * fw, 0.28)));
    float rain = smoothstep(0.52, 0.78, rn) * vert * smoothstep(0.0, 0.3, a2 + 0.2);
    float rainK = rain * uRain * M * ${K[2].toFixed(2)};
    diffuseColor.rgb *= 1.0 - 0.30 * rainK;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.96, 0.92, 0.84), rainK);
    // ---- 苔藓和地衣：灰绿 / 黄绿 / 橙色
    float low = 1.0 - 0.5 * smoothstep(0.0, 6.0, vW.x > 0.5 ? vW.x - 1.0 : P.y - uGround);
    float l1 = swO(P + vec3(13.0, 2.0, 6.0), 1.6, fw) * 0.5 + swO(P + vec3(5.0, 11.0, 3.0), 4.5, fw) * 0.5;
    float lm = smoothstep(0.60 - 0.06 * low, 0.72 - 0.04 * low, l1) * (0.4 + 0.6 * vert);
    float lk = swH3(floor(P / 2.0) + 5.0);
    vec3 lc = lk < 0.5 ? vec3(0.50, 0.58, 0.40) : (lk < 0.92 ? vec3(0.74, 0.76, 0.36) : vec3(0.95, 0.62, 0.28));
    float mossK = clamp(lm * uLichen * M * ${K[3].toFixed(2)}, 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * lc * 1.15, mossK * 0.55);
    swMoss = max(swMoss, mossK);
    swWet = max(swWet, max(wet * ageK * 0.6, rainK * 0.5));
    swBleach = bl * ageK;
    swNk = clamp(1.0 + (swN3(P / 1.7 + 4.0) - 0.5) * 1.2 * uNormal * M, 0.3, 1.4);
  }` : '';
    const detailCode = D > 0 ? `
  {
    // ---- fx: surface damage that only reads up close (fades out when a pixel is coarser than a few cm)
    vec3 P = vWPos; vec3 wn = normalize(vWN);
    float fw = max(length(dFdx(P)), length(dFdy(P)));                    // the longer side of the pixel's footprint: at grazing angles detail goes early
    float nearK = (1.0 - smoothstep(0.006, 0.022, fw)) * ${D.toFixed(2)};
    if (nearK > 0.001) {
      // a 2D coordinate in the plane of the face (walls: along the wall + height; floors / ledges: xz)
      float up = smoothstep(0.55, 0.85, abs(wn.y));
      // (walls use c = 0.92 x + 0.38 z so that faces along either axis get a non-degenerate coordinate)
      vec2 q = mix(vec2(0.92 * P.x + 0.38 * P.z, P.y), P.xz, up);
      float region = swN(q * 0.33 + 7.0);                                  // damage comes in patches, large areas stay sound
      // cracks: long, thin, mostly following the height of the wall (floors: any direction), with small kinks; only inside the damaged regions.
      // a crack is the zero line of a stretched, slightly warped noise; its distance in pixels = |value| / fwidth(value), so the line keeps a
      // real width (about 2.5 mm) and simply fades by coverage when that is thinner than a pixel
      vec2 cq = q * mix(vec2(0.55, 0.16), vec2(0.4, 0.4), up) + (vec2(swN(q * 2.1 + 3.0), swN(q * 2.1 + 19.0)) - 0.5) * 0.22 + (vec2(swN(q * 13.0), swN(q * 13.0 + 7.0)) - 0.5) * 0.02;
      float nv = swN(cq + 40.0) - 0.5, nv2 = swN(cq * 2.7 + 80.0) - 0.5;
      // distance to the zero line in metres (the noise changes by about 0.8 per metre across a crack); the drawn line is never thinner than a
      // pixel, it gets fainter instead (coverage), so it cannot break up into dashes
      float d1 = abs(nv) / 0.8, d2 = abs(nv2) / 2.2, lw = max(0.0013, 0.75 * fw);
      float l1 = (1.0 - smoothstep(lw * 0.5, lw, d1)) * min(1.0, 0.0026 / lw);
      float l2 = (1.0 - smoothstep(lw * 0.5, lw, d2)) * min(1.0, 0.0016 / lw);
      float crack = max(l1 * smoothstep(0.50, 0.62, region), l2 * smoothstep(0.62, 0.74, region) * smoothstep(0.08, 0.0, abs(nv))) * nearK;
      // spalls: shallow ragged hollows where the face has flaked off - paler fresh stone inside, a dark rim on the upper edge
      // (the hollow's depth is evaluated at three points: the normal comes from finite differences in the plane of the face, in world space)
      #define SW_SP(p) smoothstep(0.60, 0.70, swN((p) * 2.3 + 60.0) * 0.62 + swN((p) * 6.1 + 5.0) * 0.38 + 0.16 * (region - 0.5))
      float e8 = max(0.006, fw * 1.5);
      float spall = SW_SP(q), spx = SW_SP(q + vec2(e8, 0.0)), spy = SW_SP(q + vec2(0.0, e8));
      vec2 sg = vec2(spx - spall, spy - spall) / e8 * (-0.006) * nearK;      // gradient of the height (hollows are 6 mm deep)
      swGrad = mix(vec3(0.92, 0.0, 0.38) * sg.x + vec3(0.0, 1.0, 0.0) * sg.y, vec3(sg.x, 0.0, sg.y), up);
      spall *= nearK;
      float pits = smoothstep(0.70, 0.85, swN(q * 17.0 + 9.0) * 0.6 + swN(q * 41.0) * 0.4) * nearK * (1.0 - smoothstep(0.003, 0.008, fw)) * 0.6;   // only very close
      float fresh = 0.90 + 0.30 * swN(q * 19.0 + 2.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 1.07, 1.0) * fresh, spall * 0.7);
      diffuseColor.rgb *= 1.0 - 0.30 * pits;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.25, crack * 0.9);
      // dust and litter settle on faces that look up and stay in the hollows; moss follows the cracks low down
      float dust = up * step(0.0, wn.y) * smoothstep(0.35, 0.75, swN(P.xz * 1.3 + 2.0) * 0.6 + swN(P.xz * 6.0) * 0.4) * nearK;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.26, 0.19) * (0.7 + 0.6 * swN(P.xz * 31.0)), dust * 0.45);
      float bh8 = vW.x > 0.5 ? vW.x - 1.0 : P.y - uGround;
      float mossC = max(crack, spall * 0.35) * (1.0 - smoothstep(0.5, 3.5, bh8)) * smoothstep(0.35, 0.6, swN(q * 0.8 + 13.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.11, 0.045), mossC * 0.8);
      swDust = max(dust, mossC);
      swRuf = max(max(spall, crack), max(pits, dust));
    }
  }` : '';
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vW;
varying vec3 vWPos;
varying vec3 vWN;
uniform float uGround, uMoss, uStain, uMacro, uTone, uHue, uAge, uRain, uLichen, uRough, uNormal;
float swMoss = 0.0, swWet = 0.0, swBleach = 0.0, swNk = 1.0, swDust = 0.0, swRuf = 0.0;
vec3 swGrad = vec3(0.0);
float swH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float swN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(swH(i), swH(i + vec2(1.0, 0.0)), f.x), mix(swH(i + vec2(0.0, 1.0)), swH(i + vec2(1.0, 1.0)), f.x), f.y); }
float swH3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float swN3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(swH3(i), swH3(i + vec3(1,0,0)), f.x), mix(swH3(i + vec3(0,1,0)), swH3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(swH3(i + vec3(0,0,1)), swH3(i + vec3(1,0,1)), f.x), mix(swH3(i + vec3(0,1,1)), swH3(i + vec3(1,1,1)), f.x), f.y), f.z); }
// 波长 wl 米的噪声；波长小于约 3 个像素时淡成平均值 0.5（远看不闪）
float swO(vec3 p, float wl, float fw) { return mix(0.5, swN3(p / wl), smoothstep(fw, 3.0 * fw, wl)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + bandCode + macroCode + detailCode)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + uRough * uMacro * (0.16 * swBleach - 0.30 * swWet + 0.45 * swMoss * (1.0 - roughnessFactor + 0.1)), 0.18, 1.0);
roughnessFactor = mix(roughnessFactor, 1.0, swMoss * 0.8);
roughnessFactor = mix(roughnessFactor, 0.98, swRuf * 0.85);`)
      .replace('#include <normal_fragment_maps>', `vec3 swN0 = normal;
#include <normal_fragment_maps>
normal = normalize(mix(swN0, normal, swNk));
${D > 0 ? `{
  // bump of the spalled hollows: tilt the normal against the world-space gradient of the height (only its part in the plane of the face)
  vec3 gv = mat3(viewMatrix) * swGrad;
  gv -= normal * dot(gv, normal);
  normal = normalize(normal - gv);
}` : ''}`);
    if (warm > 0) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += vec3(1.0, 0.82, 0.55) * ${warm.toFixed(3)} * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0) * diffuseColor.r;\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

/**
 * 给建好的 Group 写风化用的顶点属性 aW（见头部注释）。baseY：建筑底面的 y（group 局部坐标，缺省 0）；
 * eaveY：檐口高度（数字，或 (x, y, z) => 数字；缺省 null = 不画檐下水渍）。返回 group。
 */
export function weatherize(group, { baseY = 0, eaveY = null } = {}) {
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position, a = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ev = typeof eaveY === 'function' ? eaveY(x, y, z) : eaveY;
      a[i * 2] = Math.max(0, y - baseY) + 1; a[i * 2 + 1] = ev == null ? 0 : Math.max(0, ev - y) + 1;
    }
    o.geometry.setAttribute('aW', new THREE.BufferAttribute(a, 2));
  });
  return group;
}
/** 事后给整栋楼的顶点色乘一个 [r, g, b]（没有顶点色的补成白色再乘）。返回 group。 */
export function tintBuilding(group, rgb) {
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const g = o.geometry, n = g.attributes.position.count;
    let c = g.attributes.color;
    if (!c) { c = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3); g.setAttribute('color', c); }
    for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * rgb[0], c.getY(i) * rgb[1], c.getZ(i) * rgb[2]);
    c.needsUpdate = true;
  });
  return group;
}

// ---------------------------------------------------------------- 材质
const cache = {};
/**
 * 带贴图的一套建筑材质（整个页面共用一份）。键与 parts 里零件用的材质键一一对应。
 * stone / roof / paving 等的贴图坐标由 bag.build 的 project 选项按世界尺度投（见 SKIN_PROJECT / SKIN_PROJECT_NEAR）；它们都认顶点色。
 * near = true：近景那一档（图三）——石墙贴图换成 1024、6.4 米一铺的，配 SKIN_PROJECT_NEAR。
 * 除了图一用的那些键，还有：
 *   'ivory'   整块的白石（凉亭的柱、拱肋）：偏暖的象牙白 + 细石纹      'statue' 雕像：颜色全在顶点色里 + 细石纹
 *   'bluewood' 蓝灰色的木作（图二、图三的山墙屋）                      'cream' 浅奶油色的屋面（图二的弧顶）
 */
export function skin({ alpha = 'blend', near = false, rich = false } = {}) {
  if (!rich && typeof location !== 'undefined' && /[?&]rich=1\b/.test(location.search)) rich = true;   // 调试开关：任何页面加 ?rich=1 就换成 rich 版（A/B 对比用）
  const key = alpha + (near ? ':near' : '') + (rich ? ':rich' : '');
  if (cache[key]) return cache[key];
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, vertexColors: true, ...o });
  const stoneMap = near ? stoneTexture([0.66, 0.60, 0.50], 1024, TILE_NEAR) : stoneTexture(), roofMap = shared.roof || (shared.roof = roofTexture());
  const grain = shared.grain || (shared.grain = grainTexture(512, 0)), veined = shared.veined || (shared.veined = grainTexture(512, 0.10));
  // 带 alpha 的薄片。两种画法：
  //   'blend'（缺省）普通的 alpha 混合、不写深度：细于一个像素的栏杆、窗棂被 mipmap 平均成一个分数，混合出来是平滑稳定的"半透"；
  //   'coverage' alphaToCoverage：边缘由多重采样抗锯齿、能写深度，但 4 个采样只有 5 档覆盖率，细密的花格在镜头推近时会一格一格地跳。
  // 实测（相隔 0.2 秒的两帧相减）远景里 'blend' 更稳，所以用它；近景的场景想要写深度时可以传 skin({ alpha: 'coverage' })。
  const a2c = (map, o = {}) => (alpha === 'coverage'
    ? std({ map, alphaToCoverage: true, side: THREE.DoubleSide, ...o })
    : std({ map, transparent: true, depthWrite: false, alphaTest: 0.01, side: THREE.DoubleSide, ...o }));
  const sheets = shared.sheets || (shared.sheets = { rail: railTexture(), lattice: latticeTexture(), cage: cageTexture() });
  const set = {
    stone: std({ map: stoneMap }),
    roof: std({ map: roofMap, roughness: 0.86, side: THREE.DoubleSide }),
    // 贴图平均约 (0.62, 0.61, 0.56)，乘上这个颜色后反照率约 (0.68, 0.63, 0.49)、亮度约 0.63（线性）：浅奶油色。只有图二用。
    cream: std({ map: roofMap, roughness: 0.86, side: THREE.DoubleSide, color: new THREE.Color(1.10, 1.04, 0.88) }),
    paving: std({ map: stoneMap, color: new THREE.Color(0.80, 0.80, 0.82) }),
    dark: std({ color: new THREE.Color(0.050, 0.040, 0.030), roughness: 1 }),      // 洞口深处：暗的暖褐，不是纯黑
    wood: std({ color: new THREE.Color(0.34, 0.24, 0.15) }),
    bluewood: std({ map: grain, color: new THREE.Color(0.27, 0.34, 0.41) }),       // 蓝灰色的木作
    metal: std({ color: new THREE.Color(0.30, 0.40, 0.37), roughness: 0.7 }),      // 铜绿
    ivory: std({ map: veined, color: new THREE.Color(0.80, 0.76, 0.66), roughness: 0.80 }),
    statue: std({ map: grain, roughness: 0.90 }),
    rail: a2c(sheets.rail),
    lattice: a2c(sheets.lattice),
    cage: a2c(sheets.cage),
  };
  if (rich) {
    const R = shared.rich || (shared.rich = { stone: stoneRich(), roof: roofRich(), paving: pavingRich(), wood: woodRich() });
    const withN = (t, o = {}) => std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1, 1), ...o });
    set.stone = weathered(withN(R.stone), { base: false, kind: 'wall' });
    set.roof = withN(R.roof, { roughness: 0.86, side: THREE.DoubleSide, color: new THREE.Color(0.88, 0.97, 1.08) });   // 偏蓝灰的板瓦（门楼、山墙屋）
    weathered(set.roof, { base: false, kind: 'roof' });
    set.cream = withN(R.roof, { roughness: 0.86, side: THREE.DoubleSide, color: new THREE.Color(1.22, 1.04, 0.76) });   // 暖奶油的木瓦（弧顶长屋）
    weathered(set.cream, { base: false, kind: 'roof' });
    set.paving = weathered(withN(R.paving), { base: false, kind: 'paving' });
    set.bluewood = weathered(withN(R.wood, { color: new THREE.Color(0.27, 0.34, 0.41) }), { base: false, kind: 'wood' });

    // ---- 第四轮的新材料 ----
    const X = shared.rich2 || (shared.rich2 = { ashlar: ashlarRich(), old: oldRich(), plaster: plasterRich(), marble: marbleRich(), roofCream: roofCreamRich(),
      slate: slateRich([0.62, 0.68, 0.74], false), dark: slateRich([0.38, 0.52, 0.48], true), copper: copperRich() });
    set.marble = weathered(withN(X.marble, { roughness: 0.40 }), { warm: 0.10, moss: 0.4, stain: 0.5, kind: 'wall' });
    set.ashlar = weathered(withN(X.ashlar), { kind: 'wall' });
    set.oldstone = weathered(withN(X.old, { roughness: 0.97 }), { moss: 1.2, stain: 1.0 });
    set.rubble = set.oldstone;
    set.plaster = weathered(withN(X.plaster, { roughness: 0.95 }), { moss: 0.8, stain: 1.2 });
    set.stoneW = weathered(withN(R.stone), { kind: 'wall' });
    set.roofCream = weathered(withN(X.roofCream, { roughness: 0.55, side: THREE.DoubleSide }), { base: false, kind: 'roof' });
    set.roofSlate = weathered(withN(X.slate, { roughness: 0.78, side: THREE.DoubleSide }), { base: false, kind: 'roof' });
    set.roofDark = weathered(withN(X.dark, { roughness: 0.72, side: THREE.DoubleSide }), { base: false, kind: 'roof' });
    set.copper = weathered(withN(X.copper, { roughness: 0.42, metalness: 0.30, side: THREE.DoubleSide }), { base: false, kind: 'metal' });
    set.gilt = std({ color: new THREE.Color(1.25, 0.88, 0.36), roughness: 0.28, metalness: 0.45 });
    set.timber = weathered(withN(R.wood, { color: new THREE.Color(0.31, 0.35, 0.37) }), { base: false, kind: 'wood' });
    set.timberLattice = a2c(latticeTexture([0.80, 0.84, 0.86]));
  }
  for (const [k, m] of Object.entries(set)) m.name = 'skin:' + k;
  cache[key] = set;
  return set;
}
const shared = {};
/** 近景那一档石墙贴图铺多少米见方。 */
export const TILE_NEAR = 6.4;
/** bag.build 的 project 选项：这些键按世界尺度重新投贴图坐标。 */
export const SKIN_PROJECT = { stone: 1 / TILE, roof: 1 / TILE, cream: 1 / TILE, paving: 1 / TILE, ivory: 1 / 3.2, statue: 1 / 3.2, bluewood: 1 / 3.2,
  marble: 1 / 3.2, copper: 1 / 3.2, timber: 1 / 3.2, ashlar: 1 / TILE, stoneW: 1 / TILE, oldstone: 1 / 6.4, rubble: 1 / 6.4, plaster: 1 / 6.4, roofCream: 1 / 6.4, roofSlate: 1 / 6.4, roofDark: 1 / 6.4 };
/** 近景那一档（配 skin({ near: true })）：石墙 6.4 米一铺，白石和雕像的细纹 1.6 米一铺。 */
export const SKIN_PROJECT_NEAR = { stone: 1 / TILE_NEAR, roof: 1 / TILE, cream: 1 / TILE, paving: 1 / TILE_NEAR, ivory: 1 / 1.6, statue: 1 / 1.6, bluewood: 1 / 1.6,
  marble: 1 / 3.2, copper: 1 / 3.2, timber: 1 / 3.2, ashlar: 1 / TILE, stoneW: 1 / TILE, oldstone: 1 / 6.4, rubble: 1 / 6.4, plaster: 1 / 6.4, roofCream: 1 / 6.4, roofSlate: 1 / 6.4, roofDark: 1 / 6.4 };
/** bag.build 的 noShadow 选项：带 alpha 的薄片不投影。 */
export const SKIN_NO_SHADOW = ['rail', 'lattice', 'cage', 'timberLattice'];
