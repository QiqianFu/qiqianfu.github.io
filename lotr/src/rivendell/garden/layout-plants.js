// 图三的植被分布（归做植被的人）：背景的树、前景的虬曲老树、灌木、石墙上的藤。导出换算好的 trees、bushes、foreTree（旧合同）和下面各表。
// 坐标：米，y 向上，平台的石铺地面 y = 0。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 0.42, 0)，看向 -z，仰 6.3°（机位很低，约膝盖高）。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上为 0）那条视线上深度 depth 米的点；{ u, v, y } 是那条视线落到高度 y 的点。
// P(锚点) 把这两种写法都换成世界坐标 [x, y, z]。
// 锚点都以 CAM 为基准。摇摄和轻微平移由 shot.js 叠加。
import { A, P, toXYZ } from './layout-shot.js';

/**
 * 背景的树（plants.js 用）。zones：{ at, r（米）, n, h: [矮, 高], mix: { 名: 比例 }, per（可省：每个树团平均几棵，缺省 7） }。
 * plants.js 在区里先撒"树团"、树按高斯分布围着团心长（团心高、团边矮），约一成散株；每团有自己的冷暖（偏金 / 偏绿）和明暗。
 * mix 的名字：<种>_<TINT 名>；种：broadleaf 阔叶、pine 伞松、gnarl 虬曲老松（层状云片）、maple 枝干纤细的小树（像日本枫，伞形的薄冠）。
 * 参考图：坐像左后、瀑布两边是金黄（受光，饱和的金），坐像右后、凉亭后面是暗的橄榄绿，看得见枝干；左上是黄绿；左中溪谷对岸有几棵细干的金黄小树。
 * 整体比旧版暗得多：最亮的只是逆光的冠缘和少数几团。
 */
const TREE_ZONES = [
  // 0 坐像后面的大坡（中间）：金、黄绿、橄榄混着，层层叠叠
  { at: [0.56, 0.15, 48], r: 22, n: 120, h: [6, 12], mix: { broadleaf_gold: 0.3, gnarl_gold: 0.12, broadleaf_yellowGreen: 0.2, gnarl_olive: 0.2, pine_olive: 0.18 } },
  // 1 左上（山墙屋后面）：黄绿和金
  { at: [0.22, 0.30, 68], r: 25, n: 80, h: [6, 12], mix: { broadleaf_yellowGreen: 0.35, gnarl_gold: 0.2, broadleaf_gold: 0.2, pine_olive: 0.25 } },
  // 2 右后（凉亭后面远处）：暗的橄榄绿
  { at: [0.85, 0.20, 70], r: 18, n: 90, h: [7, 13], mix: { broadleaf_olive: 0.4, gnarl_green: 0.25, broadleaf_yellowGreen: 0.15, pine_green: 0.2 } },
  // 3 左中，溪谷对岸的台地：几棵细干的金黄小树（参考图 x 5–25%、y 28–50%）
  { at: [0.27, 0.42, 44], r: 9, n: 9, per: 3, h: [3.5, 6], mix: { maple_gold: 0.75, maple_yellowGreen: 0.25 } },
  // 4 溪沟左岸（受光的岩石和金黄的小树）
  { at: [0.08, 0.60, 38], r: 12, n: 30, h: [3, 7], mix: { maple_gold: 0.4, broadleaf_gold: 0.3, broadleaf_yellowGreen: 0.3 } },
  // 5 坐像右后的坡：暗的橄榄（参考图坐像右边是暗绿的树冠、看得见枝）
  { at: [0.66, 0.22, 34], r: 9, n: 32, h: [5, 9], mix: { gnarl_olive: 0.4, broadleaf_olive: 0.35, broadleaf_green: 0.25 } },
  // 6 坐像正后方高处：金
  { at: [0.56, 0.08, 62], r: 16, n: 60, h: [8, 13], mix: { broadleaf_gold: 0.45, gnarl_gold: 0.2, broadleaf_yellowGreen: 0.2, broadleaf_orange: 0.15 } },
  // 7–10 瀑布两边、坐像左边的坡：小一些的树（金）
  { at: [0.585, 0.26, 28], r: 3, n: 8, h: [3.5, 5.5], mix: { broadleaf_gold: 0.5, broadleaf_olive: 0.5 } },
  { at: [0.575, 0.22, 36], r: 6, n: 22, h: [4, 7], mix: { broadleaf_gold: 0.55, gnarl_gold: 0.25, broadleaf_yellowGreen: 0.2 } },
  { at: [0.42, 0.22, 36], r: 6, n: 22, h: [4, 7], mix: { broadleaf_gold: 0.5, gnarl_gold: 0.3, broadleaf_yellowGreen: 0.2 } },
  { at: [0.40, 0.20, 40], r: 6, n: 18, h: [5, 9], mix: { broadleaf_gold: 0.5, gnarl_yellowGreen: 0.3, broadleaf_orange: 0.2 } },
  // 瀑布脚下两边的坡（参考图这里全被金黄的叶盖住，只露出一块受光的岩台）：矮树
  { at: [0.43, 0.32, 34], r: 5, n: 22, per: 5, h: [2.5, 5], mix: { broadleaf_gold: 0.5, gnarl_gold: 0.2, broadleaf_olive: 0.3 } },
  { at: [0.525, 0.33, 33], r: 4, n: 14, per: 5, h: [2.5, 4.5], mix: { broadleaf_gold: 0.4, broadleaf_olive: 0.4, gnarl_olive: 0.2 } },
  // 11 凉亭后面：橄榄、暗绿，少量金
  { at: [0.88, 0.32, 44], r: 10, n: 46, h: [6, 10], mix: { broadleaf_olive: 0.4, gnarl_olive: 0.25, broadleaf_gold: 0.15, broadleaf_green: 0.2 } },
];
const BUSH_ZONES = [];

/**
 * 前景的虬曲老树（parts/gnarled.js 的 gnarledTree）。参考图（garden-3）：近乎黑的粗干从画面底一直伸到顶，略弯扭（下段往左、上段往右）；
 * 约 y 27% 处往左上分出一根粗枝（到 x≈5%、y≈4%），y 24% 有一根细枝往左；顶上一根往右上（x 33%、y 0）；枝上是稀疏的、逆光透亮的叶团。
 * 右上角另有一根从画外伸进来的深色大枝（参考图 x 82–100%、y 0–25%）：画面右边外面的一棵树，干在画外。
 * 每棵：base [u, depth]（树根在 v = 1 那条视线上、落到 terrain.height）；via、fork、aims、lowAims 是锚点 [u, v, depth]；其余参数照传给 gnarledTree。
 * leaf：叶团的 TINT 名。
 */
export const FORE_GNARLED = [
  // 主树：干经过 via 弯上来，在画面顶以上才分叉（分叉处的粗细跳变不入画）；往左的粗枝、细枝是单独的 branches（从干上的锚点长出去）
  { seed: 5, base: [0.324, 12], via: [[0.312, 0.69, 12], [0.335, 0.45, 12], [0.338, 0.32, 12], [0.350, 0.05, 12]], fork: [0.346, -0.25, 12.2], r: 0.46, twist: 0.75, depth: 2, h: 12,
    aims: [[0.36, -0.75, 12.6], [0.44, -0.45, 13], [0.30, -0.6, 11.8]], lowAims: [], split: 2, kids: [[2, 3], [1, 2]], ratio: [0.4, 0.6], flat: 0.6, face: 0.4,
    pad: { r: 0.55, th: 0.42, per: 22, size: 0.62, tile: 'leaf', layers: 1, tiers: 0.4, along: 0.35 }, leaf: 'foreLeaf',
    branches: [
      // 往左上的粗枝（参考图从 y≈27% 出、到 x≈5%、y≈4%）
      { seed: 6, from: [0.336, 0.30, 12], fork: [0.289, 0.20, 11.9], r: 0.22, aims: [[0.175, 0.0, 11.5], [0.22, 0.06, 11.7], [0.26, -0.05, 11.8]], depth: 2 },
      // 往左的细枝（y≈24%）
      { seed: 7, from: [0.327, 0.25, 12], fork: [0.30, 0.24, 12.1], r: 0.07, aims: [[0.21, 0.25, 12.4], [0.24, 0.2, 12.3]], depth: 1 },
      // 往右上的枝（参考图顶上 x≈33%）
      { seed: 9, from: [0.335, 0.1, 12], fork: [0.36, 0.04, 12.1], r: 0.13, aims: [[0.41, -0.1, 12.6], [0.385, -0.2, 12.4]], depth: 1 },
    ] },
  // 右上角从画外伸进来的大枝：树在画面右边外面
  { seed: 11, base: [1.2, 15], via: [[1.025, 0.28, 15]], fork: [0.959, 0.125, 15], r: 0.32, twist: 0.6, depth: 2, h: 10,
    aims: [[0.809, 0.023, 15], [0.92, -0.25, 14.5], [0.96, -0.02, 14.5]], lowAims: [], kids: [[1, 2], [1, 2]], flat: 0.5, face: 0.4,
    pad: { r: 0.5, th: 0.4, per: 18, size: 0.6, tile: 'leaf', layers: 1, tiers: 0.3, along: 0.3 }, leaf: 'foreLeaf' },
  // 画外右上的一棵大树（不入画）：只为了在平台右半投下斑驳的树影（参考图平台上有清楚的、从右上斜下来的树影）。
  // 太阳从右后上方来，冠在 (11–16, 6–9, -18…-26) 一带，影子落在比尔博右边、凉亭前的平台上。
  { seed: 17, base: [1.25, 23], fork: [1.16, 0.25, 22], r: 0.4, twist: 0.6, depth: 2, h: 10, offscreen: true,
    aims: [[1.12, -0.1, 20], [1.15, 0.05, 23], [1.1, 0.12, 25]], lowAims: [], kids: [[1, 2], [1, 2]], flat: 0.7,
    pad: { r: 0.7, th: 0.35, per: 9, size: 0.7, tile: 'leaf', layers: 1, tiers: 0.3, along: 0.25 }, leaf: 'olive' },   // 稀：只要几道斑驳的影，平台大半仍受光
];

/**
 * 灌木（parts/gnarled.js 的小号老树：几根弯扭的枝撑起一层层叶团，团与团之间是暗缝，外缘的叶团有垂下来的枝条）。
 * FRONT：平台左前方那一大丛金黄的灌木（参考图 x 25–55%、y 50–100%，很亮、逆光透亮，是画面下方的亮点）：
 *   每株 [u, 深度, 高, 冠半径, 种子, TINT 名]，树根在第 u 列、离镜头"深度"米的地面上（踩到平台上的往左挪到平台外）。
 */
export const FRONT = [
  [0.439, 4.15, 0.28, 0.25, 30, 'olive'], [0.432, 3.52, 0.31, 0.20, 31, 'shrubLime'],
  [0.396, 10.9, 1.22, 0.58, 11, 'shrubGold'], [0.405, 11.4, 1.32, 0.64, 9, 'shrubGold'],
  [0.421, 13.2, 1.12, 0.8, 14, 'shrubGold'], [0.49, 13.2, 0.94, 0.6, 25, 'shrubGold'],
  [0.441, 4.7, 0.25, 0.18, 26, 'olive'], [0.361, 4.7, 0.38, 0.38, 27, 'shrubLime'],
  [0.366, 13.4, 1.22, 0.85, 1, 'shrubGold'], [0.42, 14.5, 1.26, 0.66, 3, 'shrubGold'],
  [0.446, 12.8, 0.97, 0.8, 7, 'shrubGold'], [0.482, 12.4, 0.68, 0.6, 10, 'shrubLime'],
  [0.375, 10.7, 0.8, 0.78, 5, 'shrubLime'], [0.404, 8.9, 0.68, 0.62, 4, 'shrubGold'],
  [0.452, 9.8, 0.55, 0.56, 6, 'shrubGold'], [0.381, 7.9, 0.66, 0.52, 16, 'shrubGold'],
  [0.408, 6.2, 0.38, 0.32, 13, 'shrubLime'], [0.44, 6.1, 0.35, 0.34, 18, 'shrubGold'],
  [0.423, 4.7, 0.32, 0.3, 19, 'olive'], [0.399, 5.3, 0.47, 0.4, 20, 'shrubGold'],
  [0.39, 4.2, 0.29, 0.28, 22, 'shrubLime'],
];
/** 坐像石台墙脚（参考图这里是暗的石墙和藤，没有大灌木）：沿墙排 n 株矮的、垂枝的灌木，离墙 off 米；高 h、冠半径 w；顶不高过画面的 topV。 */
export const BED = { n: 4, off: [0.3, 1.2], w: [0.4, 0.7], h: [0.6, 1.3], topV: 0.56, side: 0.4, tints: ['olive', 'yellowGreen', 'olive', 'green'] };
/** 溪边（两岸）的灌木和小树：离水边 off 米；depth 只在这段深度里种；挡住水面的不种。灌木朝水面的那一侧垂枝。 */
export const BANK = { bushes: 26, trees: 10, off: [0.4, 3.2], h: [0.8, 1.8], treeH: [2.5, 5], depth: [16, 55] };
/** 石台前面那棵小树（参考图 x 59–71%、y 32–55%：暗橄榄的薄冠，看得见细的暗枝）：[u, 深度, 高]。 */
export const SMALL = [{ at: [0.619, 16.4], h: 4.2, seed: 31, tint: 'olive', aims: [[0.63, 0.415, 16.5], [0.663, 0.394, 16.6], [0.652, 0.494, 16], [0.62, 0.51, 16.4]] }];
/**
 * 石墙上的藤（x-plants-hang.js 的 ivyCurtain）：坐像石台朝镜头的那面和左面，从压顶边垂下来，一股股长短不一、成片成团（黄绿到金）。
 * faces：石台局部坐标里的哪两面（front / left）；cover 每面盖住多少（0..1，按噪声留空）；drop 垂下的长度 [短, 长]（米）。
 */
export const IVY = { faces: ['front', 'left'], cover: 0.75, drop: [0.4, 2.3], per: 8, size: [0.2, 0.32], tints: ['ivy', 'ivyGold'] };

/**
 * （旧）左侧前景的粗树干：现在不画了（换成了 FORE_GNARLED），留着是因为 LAYOUT.foreTree 是 layout.js 的合同字段。
 */
const FORE_TREE = {
  trunk: { pts: [[0.32, 1.45, 12], [0.322, 1.0, 12], [0.31, 0.6, 12], [0.325, 0.3, 12], [0.335, 0.1, 12.2]], r: [0.46, 0.4, 0.36, 0.33, 0.3] },
  branches: [{ from: [0.335, 0.12, 12.2], ctrl: [0.42, -0.35, 13.5], to: [0.62, -0.5, 16], r: [0.26, 0.2] }],
  crowns: [[0.10, -0.02, 14, 1.0]],
  tint: 'gold',
};

/**
 * 叶色（线性反照率）[主色, 副色]。参考图的金是饱和的（蓝很少），橄榄和暗绿占背景的一半；比旧版整体暗约四成。
 * 受光面的暖金、冠缘的金边由 parts/gnarled.js 的 goldenFoliage 加，这里不要把底色调亮去补。
 */
export const TINTS = {
  gold: [[0.30, 0.162, 0.025], [0.46, 0.32, 0.045]],
  yellowGreen: [[0.13, 0.13, 0.035], [0.22, 0.20, 0.045]],
  olive: [[0.06, 0.065, 0.03], [0.115, 0.11, 0.042]],
  green: [[0.045, 0.065, 0.032], [0.09, 0.11, 0.045]],
  orange: [[0.28, 0.12, 0.02], [0.38, 0.18, 0.03]],
  rust: [[0.20, 0.09, 0.03], [0.30, 0.15, 0.04]],
  foreLeaf: [[0.11, 0.105, 0.03], [0.24, 0.19, 0.035]],    // 前景老树的叶：逆光里黄绿到金
  shrubGold: [[0.36, 0.18, 0.014], [0.55, 0.32, 0.03]],   // 前面那丛灌木：亮的金黄（它是画面下方的亮点）
  shrubLime: [[0.21, 0.124, 0.023], [0.34, 0.22, 0.04]],
  ivy: [[0.12, 0.13, 0.035], [0.26, 0.24, 0.045]],
  ivyGold: [[0.24, 0.18, 0.03], [0.42, 0.31, 0.04]],
};
/** 要露出来的画面框 [u0, u1, v0, v1, depth]：比这个深度近、树的外形落在框里的不种。 */
export const CLEAR = [
  [0.53, 0.72, 0.0, 0.47, 20],     // 坐像
  [0.714, 1.0, 0.0, 0.87, 41],      // 凉亭
  [0.63, 0.73, 0.50, 0.94, 9.5],   // 比尔博
  [0.45, 0.484, 0.0, 0.46, 60],   // 瀑布（参考图 x 46–50%）：从画面顶一直看得见
  [0.02, 0.17, 0.05, 0.20, 72],    // 山墙屋
  [0.167, 0.32, 0.52, 0.64, 50],    // 石拱桥
  [0.17, 0.29, 0.62, 1.0, 35],     // 受光的岩石和左下的白水
];
/**
 * nearTree：离镜头这么多米以内的树是三维的（枝干 + 叶片，投影）；更远的烘成替身。wind 风的摆幅（米）；trans 透光。
 * glow / foreGlow / shrubGlow：goldenFoliage 的冠缘金边（背景 / 前景老树 / 灌木）；self 替身的冠内自遮蔽（冠芯、下半暗：体积）。
 */
// farTrans 替身的透光；cool 只吃天光的暗面乘的颜色（偏冷蓝）。第八代试过透光 1.2–1.6、暗面不偏冷：金树更饱和，但坐像右后的暗树也跟着亮成金色（参考图那里是暗橄榄），整图掉分，退回。
export const DETAIL = { nearTree: 34, wind: 0.02, trans: 1.0, farTrans: 0.85, cool: [0.86, 0.98, 1.08], glow: 0.25, nearGlow: 0.35, foreGlow: 1.0, shrubGlow: 0.43, self: 0.6, shrubTrans: 1.06 };

export const trees = TREE_ZONES.map((z) => ({ ...z, ...toXYZ(P(z.at)) }));
export const bushes = BUSH_ZONES.map((z) => ({ ...z, ...toXYZ(P(z.at)) }));
export const foreTree = {
  trunk: { path: FORE_TREE.trunk.pts.map(P), r: FORE_TREE.trunk.r },
  branches: FORE_TREE.branches.map((b) => ({ from: P(b.from), ctrl: P(b.ctrl), to: P(b.to), r: b.r })),
  crowns: FORE_TREE.crowns.map(([u, v, d, r]) => ({ ...toXYZ(A(u, v, d)), r, sy: 0.6 })),
  tint: FORE_TREE.tint,
};
