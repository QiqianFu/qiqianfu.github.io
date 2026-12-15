// 图一的植被分布（归做植被的人）。plants.js 读。
// 坐标（米）：原点在主台地（建筑群）中心的台地面；+x 指向画面右侧，+z 指向镜头，+y 向上。
//   主台地面 y = 0；谷底 y ≈ -110；后壁脚在 z ≈ -190。镜头在对岸 (0, 110, 800)，朝 -z 看、略俯视。

// ---------------------------------------------------------------- 颜色（线性反照率）
// 每种颜色是 [主色, 副色]：一棵树里各根枝、各团叶在两者之间变（flora.js 图集里的"色相偏移"）。
export const TINTS = {
  conifer: [[0.060, 0.085, 0.036], [0.130, 0.160, 0.055]],        // 云杉、冷杉：很深的绿
  coniferOlive: [[0.110, 0.130, 0.040], [0.210, 0.230, 0.065]],   // 偏橄榄的一档（受光多的坡上）
  coniferBlue: [[0.050, 0.080, 0.050], [0.100, 0.140, 0.075]],
  green: [[0.070, 0.115, 0.040], [0.120, 0.170, 0.050]],
  olive: [[0.085, 0.100, 0.030], [0.135, 0.140, 0.040]],
  yellowGreen: [[0.150, 0.160, 0.040], [0.230, 0.215, 0.050]],
  gold: [[0.270, 0.170, 0.032], [0.380, 0.250, 0.045]],               // 秋色都压在屋面（约 0.42）以下：受光时不能比建筑亮
  orange: [[0.270, 0.105, 0.024], [0.370, 0.160, 0.034]],
  red: [[0.200, 0.048, 0.022], [0.300, 0.082, 0.030]],
  rust: [[0.150, 0.072, 0.032], [0.225, 0.115, 0.046]],
  brown: [[0.085, 0.050, 0.028], [0.130, 0.078, 0.036]],
  darkOlive: [[0.055, 0.062, 0.026], [0.090, 0.090, 0.032]],
  coniferDark: [[0.036, 0.054, 0.030], [0.066, 0.090, 0.040]],     // 背阴的林坡：接近剪影
  // 参考图两侧山坡的阔叶大树冠：暖的深橄榄、褐绿，受光处偏金绿（不鲜绿）
  oliveWarm: [[0.092, 0.078, 0.028], [0.160, 0.128, 0.038]],
  brownGreen: [[0.072, 0.056, 0.026], [0.120, 0.092, 0.034]],
  oliveDeep: [[0.064, 0.060, 0.024], [0.110, 0.098, 0.032]],
  goldGreen: [[0.135, 0.110, 0.030], [0.215, 0.165, 0.040]],
};
/** 秋色不是逐棵抽签：一张低频噪声（patch 米一个起伏）沿着色带取色，所以是"这一片偏金、那一片偏红"。 */
export const RAMPS = {
  autumnWarm: ['rust', 'brown', 'orange', 'darkOlive', 'rust', 'gold', 'brown', 'red', 'oliveWarm', 'rust', 'orange', 'brown'],   // 参考图建筑周围：橙红、锈红、金黄为主，夹暗橄榄
  autumn: ['olive', 'gold', 'rust', 'orange', 'yellowGreen', 'red', 'brown', 'gold', 'rust', 'green', 'orange', 'darkOlive'],   // 金、橙、锈红、褐，夹着没变色的绿和橄榄
  leftWarm: ['darkOlive', 'green', 'olive', 'darkOlive', 'green', 'rust', 'darkOlive'],
  leftGold: ['rust', 'orange', 'gold', 'rust', 'olive'],
  rightRust: ['brown', 'darkOlive', 'brown', 'rust', 'darkOlive', 'brown'],
  coniferDark: ['coniferDark', 'conifer', 'coniferDark', 'coniferBlue', 'coniferDark'],
  benchMix: ['darkOlive', 'olive', 'rust', 'green', 'orange', 'darkOlive', 'rust'],
  wall: ['conifer', 'darkOlive', 'green', 'conifer', 'darkOlive', 'green'],
  wallMix: ['darkOlive', 'green', 'rust', 'olive', 'gold', 'darkOlive', 'brown', 'green'],   // 后壁岩台上的灌木：大多是暗绿，夹几丛变色的
  conifer: ['conifer', 'coniferOlive', 'conifer', 'coniferBlue', 'coniferOlive', 'conifer'],
  slopeWarm: ['oliveDeep', 'oliveWarm', 'brownGreen', 'olive', 'oliveDeep', 'oliveWarm', 'goldGreen', 'brownGreen', 'rust', 'oliveDeep', 'oliveWarm'],   // 两侧山坡的阔叶大冠
  slopeDark: ['brownGreen', 'oliveDeep', 'brownGreen', 'rust', 'oliveWarm', 'brownGreen', 'oliveDeep'],                                // 右侧暗坡
  coniferWarm: ['coniferDark', 'darkOlive', 'conifer', 'oliveDeep', 'coniferDark', 'darkOlive'],                                       // 冒出林冠的深色针叶
};

// ---------------------------------------------------------------- 林子
// 每一项是一片林子。撒点用抖动过的方格（cell 米一格），每格一个候选点，按"密度"决定留不留：
//   密度 = density × 坡度项（越陡越稀，超过 maxSlope 没有；steep 是陡处最多减掉多少，缺省 0.75）× 沟脊项（沟里密、岩鼻稀）× 林窗项（低频噪声，gaps 越大林窗越多）
// box [x0, x1, z0, z1]；h [最矮, 最高]（沟里、密处的树高，林缘和稀处的矮）；
// broad：阔叶树占多少（成片出现，不是逐棵抽签；scatter 越大越零散，缺省 0.22）；ramp / coniferRamp：阔叶 / 针叶的色带（RAMPS 里的名字）；patch：色带噪声的尺度（米）；
// grove：树的大小成片地变（0.3 = 一片比平均大三成、一片小三成，宽度跟着变），林子才有大而成团的树冠，不是一样细的一层；
// under：另外再撒多少比例的林下小树和灌木；shade：树脚压暗的程度（密林大，孤树小）；
// massif：只在这道林坡上；innerBand：朝山谷的背坡离山脊多远以内还种；crestBand：只在山脊附近这么宽的一带；
// broadUp：[y0, y1, 比例] 地面高度 y0 → y1 米，阔叶树的比例从 broad 升到这个比例（左坡上半段受光处阔叶树多）；
// ring：[cx, cz, r0, r1] 只留在这个环里；broadFade：[d0, d1, 比例] 离环心 d0 → d1 米，阔叶树的比例从 broad 降到这个比例（往外渐渐让给针叶树）；yRange：只留在这个高度范围里；avoid：离建筑多远以内不种；
// capTop：[x0, x1, z0, y]：这块里的树顶压到 y 以下（免得挡住建筑）；clear：[[x0, x1, z0, z1]…] 这些矩形里不种（瀑布 W6、W7 流过的岩缝）；
// protect：从镜头看会挡住建筑（房子屏幕框的上 3/4）的树不种；shadow：这片树投不投影（背阴的坡不用投）。
export const FOREST = [
  { id: 'left-forest', aerial: true, surface: 5, tone: 0.2, seed: 11, box: [-480, 60, 40, 520], cell: 7.5, density: 1.5, steep: 0.3, gaps: 0.1, pine: 0.03, stands: { scale: 110, open: 0.06, clumpMin: 0.55, crestKeep: 30, veteran: 0.03 }, h: [22, 42], grove: 0.34, broad: 0.78, crestConifer: 0.7, scatter: 0.7, broadH: 0.72, cloud: 0.85, emergent: 1.25, ramp: 'slopeWarm', coniferRamp: 'coniferWarm', patch: 55,
    massif: 'left', innerBand: 40, under: 0.1, shade: 0.75, shadow: true },
  { id: 'left-autumn', seed: 16, box: [-200, 20, 120, 330], cell: 4.0, density: 0.75, gaps: 0.35, h: [8, 20], stands: { scale: 70, open: 0.05, clumpMin: 0.6 }, broad: 1, ramp: 'leftGold', patch: 45, variegate: 0.25,
    massif: 'left', crestBand: 42, under: 0.3, shade: 0.4, shadow: true },
  { id: 'right-forest', aerial: true, surface: 9, surfaceSlope: 10, tone: 0.3, seed: 12, box: [90, 520, 0, 480], cell: 7.0, density: 1.9, gaps: 0.1, pine: 0.03, stands: { scale: 100, open: 0.06, clumpMin: 0.55, crestKeep: 30 }, h: [20, 38], grove: 0.25, broad: 0.78, crestBroad: 1.1, scatter: 0.7, broadH: 0.75, cloud: 0.9, emergent: 1.05, ramp: 'slopeDark', coniferRamp: 'coniferDark', patch: 60,
    massif: 'right', innerBand: 34, steep: 0.15, under: 0.1, shade: 0.72, shadow: false },
  { id: 'bench-forest', aerial: true, tone: 0.15, seed: 23, box: [-300, 260, -230, 60], cell: 3.8, density: 1.2, gaps: 0.2, pine: 0.03, stands: { scale: 90, open: -0.2, gullyBroad: 0.25, edgeBroad: 0.35 }, h: [14, 34], broad: 0.16, ramp: 'benchMix', coniferRamp: 'conifer', patch: 50,
    maxSlope: 2.5, avoid: 30, under: 0.3, shade: 0.65, shadow: true, protect: true },
  { id: 'floor-forest', aerial: true, seed: 14, box: [-80, 200, 0, 330], cell: 4.0, density: 1.0, gaps: 0.3, stands: { scale: 80, open: 0.2 }, h: [11, 24], broad: 0.12, ramp: 'rightRust', coniferRamp: 'conifer', patch: 60,
    maxSlope: 1.5, yRange: [-130, -40], under: 0.2, shade: 0.5, shadow: false },
  { id: 'autumn', seed: 15, box: [-120, 150, -100, 70], cell: 3.6, density: 1.3, gaps: 0.06, steep: 0.25, h: [11, 28], pine: 0.12, gnarl: true, cloud: 0.55, stands: { scale: 60, open: 0.12, clumpMin: 0.5, ageLo: 0.55, ageHi: 1.15 }, broad: 0.82, scatter: 0.55, ramp: 'autumnWarm', coniferRamp: 'coniferWarm', patch: 30, variegate: 0.2, tintJitter: 0.35,
    maxSlope: 3.6, ring: [5, -15, 0, 125], broadFade: [45, 90, 0.2], avoid: 2, capTop: [-75, 105, 22, -22], under: 0.85, shade: 0.45, shadow: true, protect: true,
    clear: [[8, 30, 0, 80], [-50, -41, 0, 80], [53, 62, 0, 80]] },
];
// stands：林分结构（plants.js 里的说明）——scale 林分的尺度（米）；open 低于这个值的是林间空地（0..1，越大空地越多）；floor 空地里还剩几成；
//   crestKeep 离山脊多近保持成林；grove 树团的尺度；clumpMin 团与团之间还剩几成；age 林龄噪声的尺度；ageLo / ageHi 幼林 / 老林的高度倍数；
//   veteran 高出林冠一截的老树的比例；gullyBroad 沟里多出来的阔叶比例（沿沟走的阔叶林带）；edgeBroad 空地边上多出来的阔叶（先锋树）。
// crestBroad：离山脊 45 米以内阔叶的比例至少这么多（≥ 1 = 全是阔叶）；crestConifer：离山脊 40 米以内针叶的比例至少这么多。
// broadH：阔叶树高 = 林子的树高 × broadH（缺省按林分压矮到 0.35–0.6）；cloud：阔叶里用大团云朵树冠的比例；emergent：针叶的树高倍数（少数针叶冒出林冠）。
// pine：针叶里松的比例（22 米以下的才换；缺省只用欧洲赤松一类的 pineA，gnarl: true 时也用 gnarled.js 的虬曲老松）。
// variegate：阔叶一棵树里主色、副色在色带上差多远（0 = 一棵一个色）；tintJitter：相邻的树在色带上的随机差；aerial：远处往蓝灰洗（LOOK.aerial）。
// tone：一片一片的明暗起伏（70 米尺度，±这么多；暗坡里靠它分出层次）。
// surface：陡坡上一格最多撒几个候选点（按坡面面积 √(1 + 坡度²) 算；正对镜头的陡坡才不会稀稀拉拉）。
// glade：林间空地里撒多少灌木和小树（缺省 0.8）。
/** 崖面上的岩台：FOREST 那一遍按 7 米尺度的坡度撒树，分级的陡崖整片被当成"太陡"跳过；这一遍专找陡崖里局部是平的小岩台
 *  （1.25 米尺度的坡度 < flat，而 ±4 米内的高差 / 4 > minSlope）种树，岩台之间的岩面上挂小树和灌木（直立的面只挂灌木，稀一些）。
 *  数量按面的面积算（fill：每平方米平面 × 面积放大倍数撒几棵）。分三档：树（11–17 米）、小树（6–9.5 米）、灌木（2–5 米）；
 *  高的那档会挡住建筑（屏幕框上部 1 − protect）、瀑布或超出 LOW_ZONES / capTop 时自动降一档，三档都不行才不种。
 *  tree / small：有条件时种树、小树的比例（其余是灌木）；conifer：针叶的比例；green：阔叶里不用 ramp、改用 greenRamp 的比例；
 *  faceTree：不够宽的岩面上也长成树的比例；scale：树和小树两档的高度倍数；cloud：树那档也用大团云朵树冠。
 *  clump [a, b]：成丛的程度——留下的比例 = a + b × 低频噪声（a 小、b 大：一丛一丛的，丛间是裸岩；缺省 [0.5, 0.5]）；
 *  owners / notOwners：只在 / 不在这些平台上；雾潭台自动避开水面（layout-terrain.js 的 pond.box）。 */
export const LEDGES = [
  { id: 'ledge-autumn', seed: 31, box: [-128, 152, -100, 78], cell: 2.5, fill: 1.1, clump: [0.3, 0.7], minSlope: 2.4, flat: 1.0, tree: 0.45, faceTree: 0.35, scale: 1.25, cloud: true, small: 0.4, conifer: 0.15, green: 0.3, greenRamp: 'slopeWarm', ramp: 'autumnWarm', variegate: 0.2, tintJitter: 0.35,
    notOwners: ['pool', 'pooltier', 'floor'], protect: 0.4, capTop: [-75, 105, 22, -17], shadow: true },
  { id: 'pool-rim', seed: 32, box: [96, 282, -216, -56], cell: 3.0, fill: 0.5, minSlope: 0, flat: 1.1, tree: 0.5, small: 0.3, conifer: 0.7, green: 0.75, greenRamp: 'wall', ramp: 'benchMix',
    owners: ['pool', 'pooltier'], shadow: true },
];
/** 这些矩形里不许有高树：[x0, x1, z0, z1, 最高几米]。
 *  长廊 B4 右翼以东 30 米（它是受光的，不能被树挡在影子里）；穹顶亭 B5 周围和它朝镜头的一侧；W5 所在的雾潭台前沿。 */
export const LOW_ZONES = [[28, 66, -8, 45, 5], [-79, -45, -6, 62, 4], [112, 208, -112, -40, 5]];
/** 这些平台的顶面是水面，不种：[平台 id, 高于多少米算顶面]。 */
export const WATER_TOPS = [['pool', 12]];
/** 从镜头看不许被高树（超过 6 米）挡住的瀑布（water.js 的 fallPoints 给出它们的位置，瀑布挪了这里跟着走）。 */
export const KEEP_FALLS = ['W5', 'W6', 'W7', 'W8'];
/** 后壁上的小树和灌木：长在岩台（壁面随高度快速后退的地方）和竖向的岩缝（壁面在横向上凹进去的地方）里，成丛出现。 */
export const WALL_PLANTS = { seed: 17, clusters: 700, box: [-330, 330, 30, 175], ramp: 'wallMix', tree: [0.06, 0.3] };   // tree：成树的比例 = tree[0] + tree[1] × 岩台程度
/** 后壁中段的林带：pts 折线 [x, y]（壁面上的位置，z 由 wallZ 给），width 林带的竖向宽度（米），step 沿线多少米一段，per 每段几个候选点，
 *  h [最矮, 最高]，conifer 针叶的比例，ramp 阔叶的色带，autumn 阔叶里用秋色的比例。参考图建筑群后上方 u 0.35–0.60、v 0.12–0.32 那一带。 */
export const WALL_GROVES = [
  { id: 'wall-grove', seed: 41, pts: [[-80, 46], [-35, 60], [10, 74], [55, 90], [100, 106], [140, 118]], width: 46, step: 2, per: 9, h: [12, 26], conifer: 0.7, ramp: 'slopeWarm', autumn: 0.2 },
  { id: 'wall-grove-hi', seed: 42, pts: [[-150, 96], [-110, 108], [-70, 122], [-20, 134]], width: 22, step: 2.5, per: 6, h: [9, 20], conifer: 0.75, ramp: 'slopeWarm', autumn: 0.1 },
];
/** 画面左侧最近的几棵大针叶树（构图的一部分）：x、z 是位置，h 树高，tile 树形。 */
export const HEROES = [
  { x: -177, z: 188, h: 50, tile: 'oldB' }, { x: -173, z: 192, h: 52, tile: 'oldA' }, { x: -168, z: 197, h: 46, tile: 'sprA' }, { x: -152, z: 214, h: 33, tile: 'sprA' }, { x: -132, z: 227, h: 27, tile: 'column' },
  { x: -121, z: 232, h: 30, tile: 'firA' }, { x: -110, z: 238, h: 35, tile: 'oldA' }, { x: -100, z: 243, h: 45, tile: 'sprA' },
  { x: -90, z: 247, h: 36, tile: 'snagA' }, { x: -76, z: 254, h: 38, tile: 'oldB' }, { x: -60, z: 264, h: 34, tile: 'firA' },
];

/** 整体的观感：jitter 每棵树明暗的随机幅度；aerial [近, 远, 最多几成]：远处的树颜色往 aerialTint（相对亮度的倍数，偏蓝灰）拉；
 *  gold：parts/gnarled.js 的 goldenFoliage 参数（glow 冠缘金边，self 冠心和下半的自遮蔽）。 */
export const LOOK = { jitter: 0.16, aerial: [500, 1300, 0.12], aerialTint: [0.95, 0.97, 1.0], gold: { glow: 0.22, self: 0.55 } };
