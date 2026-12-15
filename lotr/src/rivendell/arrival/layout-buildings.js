// 图二的建筑表和桥表（归做建筑的人）。导出换算好的 buildings、bridges（世界坐标），其余文件经 layout.js 的 LAYOUT 读。
// 坐标：米，y 向上。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 100, 0)，看向 -z，俯 12°。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上角为 0）那条视线上深度 depth 米的点；A(u, v, depth) 换成世界坐标 [x, y, z]。
import { A, CAM } from './layout-shot.js';
import { onY } from '../parts/frame.js';

/**
 * 建筑表。每项：id（调研报告的编号，没有编号的用 B6a 这种派生名）、kind（parts 里的零件：vaultHall / tower / gableHouse / gableBag）、
 * at：锚点（底面中心），rot：绕 y 的转角（度，0 = 正面朝镜头）、p：零件参数（体量：宽、进深、墙高、屋脊高……对过参考图，是合同）、pad：地形在底下压平的半径（米）。
 * look：细化时的做法（buildings.js 读；体量仍取自 p）：wall 墙的材质键（'bluewood' = 蓝灰色木构）、roof 屋面的材质键（'cream' = 浅奶油色）、
 *       roofTint 屋面的顶点色、floors 各层楼面高、great 山墙上的大洞口、balcony 弓形挑台、lunettes 弧顶上的半圆大洞口……
 */
/**
 * 【补光】为补偿光照而硬提亮的地方都集中在这里（第一轮的逆光下这些面发灰；light 改完光之后应当逐项回调到 1）：
 *   lift       buildings.js 里按材质给整个建筑群的顶点色乘的倍数
 *   hallRoof   长屋 B6 屋面的顶点色（朝镜头、背着太阳）
 *   shellRoof  B3a 扇形弧顶的顶点色
 *   ledge      terraces.js 里岩台材质（地形的 groundMaterial）的 tint
 */
export const COMP = {
  // 第五轮：新太阳（更低、更偏左后、更粉橙）下按 light 的建议回调，基本回到 1 附近
  lift: { 'skin:stone': [1.1, 1.08, 1.05], 'skin:stoneW': [1.1, 1.08, 1.05], 'skin:paving': [1.05, 1.03, 1.0], 'plaza:paving': [1, 1, 1], 'skin:bluewood': [1, 1, 1] },
  hallRoof: [1, 1, 1],
  shellRoof: [1, 1, 1],
  ledge: [1.25, 1.2, 1.12],
};

const BUILDINGS = [
  // 中右偏上：弧顶长屋，朝镜头一面两个大半圆拱（参考图 x 54–66%，屋脊 y≈22%，台基 y≈33%）
  { id: 'B6', kind: 'vaultHall', at: [0.622, 0.335, 285], rot: -8, pad: 22,
    p: { length: 30, depth: 13, wallH: 6.5, rise: 5, arches: 2, archSpan: 9, archSpring: 1.0, podium: 1.2 },
    // 参考图里这座厅几乎全是屋面：x 56–69%，檐口 y≈29%、屋脊 y≈17%，墙只是檐下一排细柱廊；屋面是浅奶油色的一大片弓形弧顶，左端往左下斜（半圆后殿），
    // 朝镜头一面两个半圆大洞口（x 59.5–63.5%、64.5–68.5%）从檐口切进屋面，洞里是亮的花格和细柱（不是黑洞）。
    // 所以 look 里改成：长 37、进深 20、墙高 4（檐下 9 个小拱的柱廊）、弓高 9；大洞口半径 5.5、坐在檐口上、洞里是花格（glass）。
    //   第三轮（用户纠正）：它是亭式的——一圈细柱撑起那片大屋面，底下就是平台，没有墙、没有室内；两个大半圆拱是敞开的洞，能看穿到里面的柱和后面的光。
    //   第四轮：屋面放缓——屋脊往后挪 6 米（ridgeZ），朝镜头的前坡长 16 米、约 25°，檐口低（柱高 5）、出檐 2 米，像一对舒展的翅膀；屋面偏粉的浅奶油色。
    look: { length: 30, depth: 20, wallH: 5, rise: 7, ridgeZ: -6, over: 2.0, profile: 'gable', roofTint: COMP.hallRoof, apse: [], hip: [-1], hipSlope: 1.6, open: { bay: 3.4, r: 0.24, rows: 1 },
      lunettes: { xs: [-6.6, 4.0], r: 4.3, out: 0.15, lift: -0.3, cut: true }, roof: 'cream', below: 2, colKey: 'ivory' } },
  // 长屋后上方更高的一段小屋面（参考图 x 57–65%，y 14–22%：长屋背后还有一片浅色的四坡屋面，小钟楼坐在它前沿）
  { id: 'B6-upper', kind: 'vaultHall', at: [0.613, 0.302, 302], rot: -8, pad: 0,
    p: { length: 15, depth: 10, wallH: 8, rise: 4.5, arches: 4, archSpan: 2.2, archSpring: 2.2, podium: 0 },
    look: { profile: 'gable', roofTint: COMP.hallRoof, hip: [-1, 1], hipSlope: 1.3, roof: 'cream', below: 8, colonnade: { n: 4, w: 2.2, spring: 2.2 } } },   // 第五轮：缩短到 15 米，两端不再从长屋屋面两侧露出暗墙
  // B6 背上的小钟楼（圆顶），参考图 (61%, 16–24%)
  { id: 'B6-belfry', kind: 'tower', at: [0.618, 0.335, 296], rot: 0, pad: 0,
    p: { w: 3.4, h: 19, sides: 8, roof: { kind: 'onion', h: 3.6, over: 0.3 }, belfry: 2.2 }, look: { roof: 'cream' } },
  // 长屋右边带大尖窗的山墙厅，参考图 x 65–70%，山尖 y≈19%
  { id: 'B6a', kind: 'gableHouse', at: [0.712, 0.305, 289], rot: -14, pad: 12,
    p: { width: 9, length: 16, wallH: 7.5, roofH: 6.5, window: { w: 4, spring: 4, rise: 2.8, kind: 'pointed', sill: 1.5 } },
    look: { wall: 'bluewood', roofTint: [0.52, 0.60, 0.74], floors: [0, 4.6], great: { floor: 1, w: 5.2, kind: 'pointed', spring: 1.6, lattice: true }, deck: 1.4, dormers: { n: 2, sides: [-1, 1], at: 0.3, w: 2.0, h: 1.7 } } },
  // 尖顶小塔（参考图 x 75–77%，y 2–16%），坐在右上一级高台（岩台 R-belfry，顶高 66 米）上，脚下一栋小山墙屋
  { id: 'B6b', kind: 'tower', on: [0.764, 0.196, 66], rot: 0, pad: 0,
    p: { w: 4.2, h: 15, sides: 4, roof: { kind: 'cone', h: 6, over: 0.5 }, belfry: 2.5 }, look: { stages: 2, roof: 'bud', roofTint: [0.60, 0.66, 0.76] } },
  { id: 'B6c', kind: 'gableHouse', on: [0.757, 0.212, 66], rot: -14, pad: 0,
    p: { width: 8, length: 9, wallH: 4, roofH: 4.5 }, look: { wall: 'bluewood', roofTint: [0.50, 0.57, 0.70], floors: [0, 3.6] } },
  // 右上角带尖饰的高房子，参考图 x 78–88%，y 0–20%（尖饰出画）
  //   参考图里它比原来高一级、偏右（山墙 x 84–91%，山尖 y≈5%，檐口 y≈13%）：坐在岩台 R-B1a（顶高 62 米）上，山尖上一座小尖塔，左边一座方的高烟囱塔
  { id: 'B1', kind: 'gableHouse', on: [0.876, 0.205, 66], rot: -12, pad: 11,
    p: { width: 18.5, length: 20, wallH: 5.5, roofH: 9.5, window: { w: 6, spring: 6, rise: 4, kind: 'pointed', sill: 2 } },
    look: { wall: 'bluewood', roofTint: [0.50, 0.58, 0.72], floors: [0, 4.4], great: { floor: 1, w: 8, kind: 'round', spring: 1.2, lattice: true }, deck: 1.2, dormers: { n: 2, sides: [-1], at: 0.3 },
      apexSpire: { w: 2.4, h: 4.5, roof: 4 } } },
  { id: 'B1-spire-l', kind: 'tower', on: [0.823, 0.200, 66], rot: 0, pad: 0, p: { w: 3.2, h: 19, sides: 4, roof: { kind: 'cone', h: 4, over: 0.3 }, belfry: 2.0 } },
  // 最右边远处的长屋（大半被树挡住），参考图 x 88–100%，y 10–20%
  { id: 'B1a', kind: 'gableBag', at: [0.95, 0.205, 365], rot: -20, pad: 14, p: { w: 24, d: 10, wallH: 8, roofH: 6 }, look: { roofTint: [0.62, 0.66, 0.74] } },
  // 中左：带尖顶小塔的一组（B3 一类），塔尖参考图 (42.5%, 29%)
  { id: 'B3', kind: 'tower', at: [0.446, 0.47, 250], rot: 0, pad: 8,
    p: { w: 4.4, h: 10.5, sides: 8, roof: { kind: 'bell', h: 6.5, over: 0.5 }, belfry: 2.0 }, look: { roofTint: [0.56, 0.62, 0.74] } },
  // 塔左边的浅色大坡屋顶，参考图 x 37–42%，y 36–43%
  //   参考图里它是一大片往前弯下来的浅色弧形屋面（像一把打开的扇子）：弧顶长屋转过来，半圆后殿的那一头朝镜头，屋面提亮
  { id: 'B3a', kind: 'vaultHall', at: [0.404, 0.452, 258], rot: 62, pad: 12, p: { length: 20, depth: 12, wallH: 3.5, rise: 4.5, arches: 0, archSpan: 2, archSpring: 1 },
    look: { profile: 'segment', apse: [1], colonnade: { n: 5, w: 2.0, spring: 1.4 }, over: 1.4, roof: 'cream', roofTint: COMP.shellRoof, below: 3 } },
  // 塔后面的深色屋顶长屋，参考图 x 40–49%，y 29–33%
  { id: 'B3b', kind: 'gableBag', at: [0.452, 0.34, 305], rot: -6, pad: 14, p: { w: 22, d: 8, wallH: 5, roofH: 4 }, look: { wall: 'bluewood', roofTint: [0.42, 0.48, 0.60] } },
  // 塔后面更远的一组尖顶房子（参考图 x 46–52%，y 25–32%）
  { id: 'B3d', kind: 'gableHouse', at: [0.488, 0.318, 318], rot: 20, pad: 8,
    p: { width: 9, length: 12, wallH: 6, roofH: 6 }, look: { wall: 'bluewood', roofTint: [0.46, 0.52, 0.64], floors: [0, 4], apexSpire: { w: 1.6, h: 2.5, roof: 3 } } },
  // 塔下方朝镜头的山墙屋（带挑台），参考图 x 40–47%，y 40–52%
  //   第四轮：原来在桥后面（0.448, 0.535, 238），和拱桥叠在一起读成一栋带大黑拱门的屋；挪到塔边更高更远的岩台上，让位给石拱桥
  { id: 'B3c', kind: 'gableHouse', pos: [-10.4, 52.0, -253.0], rot: 10, pad: 8,   // 第六轮：地基落在岩台 R-mid1 的顶面上（52）
    p: { width: 10, length: 12, wallH: 6, roofH: 5, balcony: { y: 3.5, depth: 1.6 }, window: { w: 3, spring: 4.2, rise: 2, kind: 'ogee', sill: 3.6 } },
    look: { wall: 'bluewood', roofTint: [0.50, 0.57, 0.70], floors: [0, 3.8, 7.4], bay: 2.8, spring: 1.6, balcony: { floor: 1, width: 9, bulge: 1.8 }, deck: 1.0, dormers: { n: 1, sides: [1], at: 0.3, w: 2.2, h: 1.8 } } },
];

/**
 * 只压地形、让树的条目（kind: 'pad'，buildings.js 不出几何）：广场、岩台的顶面下面地形压到台面高、树让开；桥下的沟压低（拱洞下面要空）。
 * pos 直接给世界坐标，或 on: [u, v, y]。
 */
const PADS = [
  { id: 'pad-P1', kind: 'pad', on: [0.49, 0.548, 47.4], pad: 6 },
  // 门楼底下、廊里不长树（第一轮漏了：树从门楼的拱廊里长出来）；y 是那里原来的地面高
  { id: 'pad-gate', kind: 'pad', pos: [-25.6, 41.6, -226.5], pad: 9 },
  { id: 'pad-ravine', kind: 'pad', pos: [-11.8, 39, -221], pad: 3.5 },
  // 岩台下面：地形压在原来的地面高度（不把岩台埋成土包，只让树让开）；y 是那里原来的地面高
  { id: 'pad-R-mid1', kind: 'pad', of: 'R-mid1', y: 48.6, pad: 7 },
  { id: 'pad-R-mid2', kind: 'pad', of: 'R-mid2', y: 50.7, pad: 8 },
  { id: 'pad-R-mid3', kind: 'pad', of: 'R-mid3', y: 56.6, pad: 10 },
  { id: 'pad-R-belfry', kind: 'pad', of: 'R-belfry', y: 52.5, pad: 7 },
  { id: 'pad-R-right', kind: 'pad', of: 'R-right', y: 56.6, pad: 7 },
];
BUILDINGS.push(...PADS);

/**
 * 桥表（拱桥 / 桥廊，parts/bridge.js 的 arcadeBridge）。a、b：两端桥面中线的锚点；p：arcadeBridge 的参数（n 和 bay 由长度推出时只给 n）。
 * 原来的四座（左下的 B4 拱廊、浅色桥 B10a、长屋下的 B4a、右边的 B4b）都换成了下面 COMPLEX 里的连接件（门楼、单跨拱桥、沿坡升高的高架拱廊），表空着留给以后。
 */
const BRIDGES = [];

/** 画面上 (u, v) 那条视线落在高度 y 处的点（台地、广场按"顶面在多高、画面上在哪"给最直观）。 */
export const S = (u, v, y) => onY(CAM, u, v, y);

/**
 * 建筑群的连接件（归做建筑的人；arrival/terraces.js 读）。参考图里建筑群是顺着山坡层层叠起来的一整片：岩台、挡土墙、广场、桥、长廊、小路把房子连在一起。
 * 位置都用 on: [u, v, y]（画面上 (u, v)、世界高度 y 的那一点）给；局部的 [x, z] 是以它为原点、x 朝画面右、z 朝镜头的米数（再绕 y 转 rot 度）。
 *   ledges   岩台：浅色裸岩的台子（顶面平、四周是参差的岩面，一直落到地面以下）。{ on, r: [半宽, 半深], rot, seed, lobes: 轮廓起伏 }
 *   plazas   广场 / 平台（parts/plaza.js）：{ on, pts: [[x, z]…] 局部轮廓 | arc: { r, a0, a1 }, rail, open, stairs }
 *   gate     左下的门楼（parts/gallery.js 的 terraceGallery：下层大拱、上层葱形拱廊、每开间一个尖山花）
 *   bridge   门楼到广场的单跨拱桥（parts/archbridge.js）：from / to 是两端桥面的 on
 *   viaducts 沿坡升高的高架拱廊（parts/viaduct.js）：path 是桥面中线的 on 点列
 *   paths    贴着台面 / 地面的石铺小路（parts/plaza.js 的 pathStrip）：pts 是 on 点列（y 给 null = 贴面）；ramp: true 时按给的 y 做坡道
 *   kiosks   小亭子（parts/gazebo.js 的 domePavilion）和小尖塔
 * pad：这些东西在 buildings 表里另有 kind: 'pad' 的条目（地形在那里压平、树让开），见 PADS。
 */
export const COMPLEX = {
  ledges: [
    // 门楼脚下的岩台（参考图 x 32–43%，y 60–70%：门楼坐在一块浅色的岩头上）
    { id: 'R-gate', on: [0.372, 0.655, 41.5], r: [14, 7], rot: -8, seed: 1 },
    // 第三轮：门楼和桥底下那片光滑的大草坡（参考图 x 40–56%，y 55–70% 是岩石台地、小路和树）：几块低的浅色岩台
    { id: 'R-slope1', on: [0.432, 0.652, 51.8], r: [8, 4], rot: -10, seed: 21, shade: 0.62 },
    { id: 'R-slope2', on: [0.477, 0.632, 55.0], r: [9, 4.5], rot: 8, seed: 22, shade: 0.62 },
    { id: 'R-slope3', on: [0.522, 0.612, 57.3], r: [7, 4], rot: -6, seed: 23, shade: 0.62 },
    { id: 'R-slope4', on: [0.452, 0.688, 54.6], r: [6, 3.5], rot: 14, seed: 24, shade: 0.62, sat: 1 },
    // 中间的浅色岩台：从广场一级级升到长屋左边（参考图 x 46–56%，y 30–47% 的大片裸岩）
    { id: 'R-mid1', c: [-2.6, 52.0, -252.5], on: [0.488, 0.455, 50.5], r: [11, 7], rot: 10, seed: 3 },
    { id: 'R-mid2', on: [0.505, 0.395, 54.0], r: [12, 8], rot: -6, seed: 4, paved: true },
    { id: 'R-mid3', on: [0.515, 0.335, 57.5], r: [15, 10], rot: 4, seed: 5, paved: true },
    { id: 'R-mid4', on: [0.47, 0.335, 56.0], r: [10, 8], rot: 18, seed: 6 },
    // 长屋台基下面的岩壁（参考图 x 57–66%，y 30–44%：长屋坐在一面高高的浅色岩壁上，瀑布从它左边落下）
    { id: 'R-hall', on: [0.632, 0.345, 57.0], r: [17, 6], rot: -8, seed: 12, sat: 1 },
    // 第五轮：长屋基座下又高又亮的浅色岩壁（参考图 x 54–62%，y 30–45%：画面中部最亮的一块，瀑布挂在上面），朝镜头、竖向节理；
    //   R-mid3 和它派生的小岩台不动，这面墙在它右边、长屋正面底下，和 R-hall 接上；sat: 0（不要派生的小台把墙面挡住）
    { id: 'R-wall', on: [0.585, 0.354, 57.2], r: [11, 3.2], rot: -8, seed: 31, sat: 0, ribs: 1, shade: 1.3, lobes: 0.4 },
    // 第六轮：高架拱廊 V1 下端落脚的小岩台（铺石），一条坡道接到 R-mid2
    { id: 'R-v1', c: [17.2, 54.6, -241.9], r: [5, 4], rot: 0, seed: 41, sat: 1, paved: true },
    // 高架拱廊的上端落在 B6a 前的岩台上
    { id: 'R-via', on: [0.712, 0.309, 63.0], r: [7, 5], rot: -10, seed: 7, paved: true },   // 第五轮：往后挪、缩小（原来 0.700, 0.318, r 9×7 把拱廊的上半截吞进去了）
    // 右上：塔楼和大山墙屋下面的台地（参考图 x 74–95%，y 15–30%：一级级的岩台和挡土墙）
    { id: 'R-belfry', on: [0.762, 0.205, 66.0], r: [11, 8], rot: -6, seed: 8, paved: 0.9 },
    { id: 'R-B1a', on: [0.875, 0.218, 66.0], r: [20, 8], rot: -12, seed: 9 },
    { id: 'R-B1b', on: [0.825, 0.272, 60.5], r: [14, 6], rot: -4, seed: 10, paved: true },
    { id: 'R-right', on: [0.94, 0.25, 60.0], r: [14, 8], rot: -20, seed: 11 },
  ],
  // 岩台之间的台阶：from 下一级、to 上一级（岩台的 id），side 横着错开多少米
  stairs: [
    // 第六轮：小广场 P1 → 中间岩台 R-mid1（尖顶小塔龛和带山墙的小屋都在它上面）
    { from: 'P1', to: 'R-mid1', side: 2.5, riser: 0.2 },
    { from: 'P-gl', to: 'gate', side: 0, riser: 0.24, tread: 0.3, width: 2.2 },
    { from: 'R-mid1', to: 'R-mid2', side: -3 },
    { from: 'R-mid2', to: 'R-mid3', side: 4 },
    { from: 'R-B1b', to: 'R-B1a', side: -6 },
  ],
  plazas: [
    // 桥右端的小广场（参考图 x 47–56%，y 50–57%：浅色铺地，路口有两根立柱）
    //   第六轮：抬到 49.8（比门楼露台高 0.3，桥面略升），中心位置不变
    { id: 'P1', c: [-2.0, 47.4, -228.4], rail: false, rot: -10, pts: [[-5, 3], [-3, 6], [3, 6.5], [7, 3], [8, -2], [5, -6], [-2, -6.5], [-5, -2]], open: [7, [4, 0.3, 0.8]] },
    // 第六轮：门楼右端角墩旁一块略低的平台（参考图里石拱桥接在角墩旁、比露台低一截）；gateLocal = [门楼局部 x, z, 比门楼底面高多少]，一道台阶上到露台
    { id: 'P-gl', gateLocal: [10.6, -2.5, 5.6], rot: 0, pts: [[-2.6, 3.0], [2.6, 3.0], [2.6, -3.0], [-2.6, -3.0]], rail: true, open: [0, 1] },
    // （门楼左边那块带栏杆的圆平台 P-arc 第六轮去掉了：换成门楼左端接出去的走道和小亭阁）
    // 长屋左端的圆台（参考图 x 54.5–56.5%，y 28–30%）
    //   第六轮：降到 58.2 = 长屋台基顶（57 + 1.2），和长屋同一个平面
    { id: 'P-hall', c: [11.6, 58.2, -295.9], rot: 0, arc: { r: 4.5, a0: -200, a1: 20 } },
  ],
  // 门楼：on 是挡土墙正面墙脚的中点；curve 是局部的墙线（x 朝右、z 朝镜头）
  //   第三轮（用户纠正）：门楼是亭 / 庙式的装饰建筑，中间是空的——一排各自独立的小亭阁（下层方墩 + 四面尖拱，上层葱形拱框 + 两角上翘的篷），四面看得穿。
  //   参考图里各亭阁从左后往右前错开，左边的略高。
  //   第六轮（用户纠正：地基不平、四座分开、桥没接上）：style 'hall'（parts/gallery.js 的 gateHall）——一整座两层石构建筑：
  //   下层连续的石砌体块（3 个高尖拱门洞、粗石墩、右端方角墩），中间一整块等高的露台（花格石栏杆），上层露台上 4 个同样大小、底面同高、几乎相接的风帽；
  //   左边露台同高接出一条平的、略带弧的走道（矮拱、带尖饰的栏杆）通到左后方的小亭阁（far）；右边露台直接接单跨石拱桥（bridge.fromPlat: 'gate'）。
  //   底面 y = 42.5 正好是岩台 R-gate 的顶面。
  gate: { style: 'hall', on: [0.366, 0.633, 41.5], rot: -52, length: 15, depth: 5.0, baseH: 8.5, arches: 3, hoods: 4, colH: 2.6, hoodH: 4.6, hoodYaw: 20, below: 6,   // 第七轮：风帽重写（gallery.js），开口与拱洞同向
    key: 'stone', trimKey: 'ivory', hood: 'roof', far: { at: [-22, -3], rot: 30, length: 5.5, depth: 4.4, bulge: 2.0 } },
  // 门楼右端到广场的单跨拱桥（参考图 x 41–50%，桥面 y 55–59%，拱洞 y 60–67%）
  //   第六轮：两端都落在平台上——左端是门楼露台的右端、右端是小广场 P1 的边（桥面从左到右略微上升 49.5 → 49.8）；实心石栏板
  bridge: { fromPlat: 'P-gl', toPlat: 'P1', width: 4.2, rise: 3.0, springDrop: 2.0, parapet: 'solid', abut: 0.6 },
  viaducts: [
    // 长屋下斜着往右上升的高架拱廊（参考图 x 60–69%，桥面 y 40 → 31%）
    //   第五轮：换成自己的 arcadeRun（gallery.js）——一长串高而窄、通透的半圆拱（开间 2.5 米、墩 0.55 米），往左下多伸一段；参考图约十几孔
    //   路径用 [u, v, 深度]（depth: true）给：三个点差不多一样远（246–255 米），拱廊几乎正对镜头（斜着看拱洞会互相遮住、读成一道实墙），远端墩子十来米高
    { id: 'V1', style: 'arcade', depth: true, fromPlat: 'R-v1', toPlat: 'R-via', path: [[0.583, 0.432, 246], [0.640, 0.370, 251], [0.690, 0.322, 255]], span: 2.6, pier: 0.45, width: 2.3, deckThick: 0.45 },
    // 长屋左端圆台 → 中间岩台顶的一段带顶长廊（参考图 x 52–55%，y 29–33%：长屋左边一道有顶的廊子接到岩台上）
    { id: 'V3', fromPlat: 'P-hall', toPlat: 'R-mid3', path: [[0.546, 0.300, 58.8], [0.528, 0.318, 58.3], [0.512, 0.333, 57.8]], span: 3.2, rise: 1.6, width: 3.4, kind: 'round',
      gallery: { h: 3.0, colEvery: 2.4, roof: 'cream', pitch: 0.5, eave: 0.6 } },
    // （第一轮的 V4——岩台到右上塔楼高台的带顶长廊——第二轮去掉了：怎么走都挡在 B6a 的山墙前面，参考图里也没有）
    // 右边更高的拱廊（参考图 x 83–88%，桥面 y 29%，墩子一直落到 y 42%）
    { id: 'V2', path: [[0.832, 0.292, 61.0], [0.880, 0.300, 61.0]], span: 2.8, rise: 2.6, width: 3.4, kind: 'round' },
  ],
  paths: [
    // 第三轮：草坡上一条从桥下绕上来的小路
    { id: 'L-slope', width: 2.2, pts: [[0.415, 0.668, null], [0.445, 0.645, null], [0.49, 0.628, null], [0.535, 0.598, null]] },
    // 广场 → 往右上的坡道（带栏杆，参考图 x 49–52%，y 48–55%）→ 中间岩台
    // 第六轮：L1 / L2（贴地的小路和悬空的坡道）换成平台之间的连接（端点落在平台边上、同高）
    { id: '坡道 R-v1→R-mid2', fromPlat: 'R-v1', toPlat: 'R-mid2', width: 2.4 },
  ],
  kiosks: [
    // 岩台上的小尖塔（参考图 x 53–54.5%，y 40–47%）
    { id: 'K-chapel', kind: 'spire', c: [4.0, 52.0, -249.5], w: 3.0, h: 7, roof: 4.5 },
    // 中间岩台顶上的小圆亭
    { id: 'K-mid2', kind: 'dome', on: [0.497, 0.392, 54.05], r: 1.8 },
    // 林子里的圆顶小凉亭（参考图 x 59–62%，y 50–57%）
    { id: 'K-gazebo', kind: 'dome', on: [0.610, 0.548, 59.5], r: 2.4 },
  ],
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len2 = (d) => Math.hypot(d[0], d[2]);
/** 每栋多一个 pos（底面中心的世界坐标）。terrain.js 用 pos 和 pad 压平台基，plants.js 用它们让开房子。 */
const posOf = (b) => {
  if (b.pos) return b.pos;
  if (b.of) { const L = COMPLEX.ledges.find((l) => l.id === b.of), p = S(...L.on); return [p[0], b.y, p[2]]; }
  return b.on ? S(...b.on) : A(...b.at);
};
export const buildings = BUILDINGS.map((b) => ({ ...b, pos: posOf(b) }));
/** 每座桥多 pa / pb（两端）、mid、length、yaw、slope。 */
export const bridges = BRIDGES.map((b) => {
  const a = A(...b.a), c = A(...b.b), d = sub(c, a), L = len2(d);
  return { ...b, pa: a, pb: c, mid: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], length: L,
    yaw: Math.atan2(-d[2], d[0]) * 180 / Math.PI, slope: Math.atan2(d[1], L) * 180 / Math.PI };
});
