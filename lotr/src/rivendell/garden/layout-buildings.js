// 图三的建筑与大件（归做建筑的人）：凉亭、凉亭后的台阶、坐像（石台、石盆）、石拱桥、山墙屋、屋下台阶。导出换算好的各项和 keepOut。
// 坐标：米，y 向上，平台的石铺地面 y = 0。世界坐标以"对构图的那一刻"的机位为准：机位在 (0, 0.42, 0)，看向 -z，仰 6.3°（机位很低，约膝盖高）。
// 位置多用"画面锚点"给：[u, v, depth] 是画面上 (u, v)（0..1，左上为 0）那条视线上深度 depth 米的点；{ u, v, y } 是那条视线落到高度 y 的点。
// P(锚点) 把这两种写法都换成世界坐标 [x, y, z]。
import { P } from './layout-shot.js';

/**
 * B8 尖拱凉亭：台基中心 (x, z)、转角 rot（度）、parts/gazebo.js branchGazebo 的参数。
 * 参考图上的柱：左边一对 (76.5%, 69%)、(78%, 70%)，远处两根 (83%, 67%)、(87%, 67%)，右边近处两根 (92.5%, 72%)、(98%, 72%)；台基底边 y≈80%。
 * 平面是这样读出来的：把这六根柱按"左一对中等远、中间两根最远、右边两根最近"反投回去，得到一个约 6.4 米见方、角朝着镜头的方亭（拟合后六根柱的横向位置都在 0.3% 以内），
 * 四个角各是一对柱（共 8 根，右角那一对在画外）；台阶在朝左前的那一边的正中（参考图 82–89%）。原来 3 × 3 的柱网里"前排中柱"并不存在。
 */
// p：x-build-gazebo.js stoneGazebo 的参数（第八轮改成石亭：四角成对的柱束、柱高 6 米——参考图里柱头在画面 y≈30%，比原来的 4 米高出一截；
//   边上的尖拱券带 + 券里的花格，对角两道交叉的尖拱肋，没有穹顶）。
const GAZEBO = { x: 10.44, z: -25.1, rot: -44, p: { side: 5.55, pair: 0.48, colH: 4.14, colR: 0.107, H: 1.23, margin: 0.52, cut: 0.9, steps: 3, tread: 0.42, stepW: 2.15, rise: 2.55, cross: 3.8, band: [0.11, 0.16] } };

/** 凉亭后面右边那一跑往上的台阶（参考图 x 93–100%，y 38–70%）。at：第一级前沿中点的锚点；rot：朝向（度）。 */
const BACK_STAIRS = { at: { u: 0.94, v: 0.71, y: 1.1 }, rot: -24, n: 22, tread: 0.45, riser: 0.28, width: 4 };

/**
 * B9 坐像：基座底面中心的锚点、缩放（相对真人）、朝向（度，0 = 脸朝画面左）；terrace：坐像所在的石台（相对坐像的偏移 dx / dz、宽、深；台面就是坐像的基座底）；basin：前面的石盆。
 * 坐像不在石铺平台上，而在平台左后方高出约 2.5 m 的石台上；参考图里平台边缘在比尔博身后 y≈78% 那条线，就是这座石台的墙脚。
 * 参考图：头顶 (61%, 4%)，人像占 x 55–70%、y 4–42%；座基 y≈38–45%；石盆 (53–58%, 40–45%)。
 */
// figure：parts/sculpt.js seatedFigure 的缩放。它的人体比例偏高大：2.3 倍时从脚到头顶 3.26 米，加上脚下 0.2 米的两级圆台，头顶仍落在参考图的 y≈4%（scale 仍记"约 2.6 倍真人"）。
// pos（at 换算）仍是基座底面中心 = 石台面的高度；像坐在石台面上的两级弧形台阶（dais）上。
// 像的局部坐标：原点在 pos，绕 y 转 CAM.yaw + rot；-x 是脸朝的方向，+z 朝镜头（米，已乘过缩放）。
// dais：像脚下的两级圆台（参考图里坐像脚前那几级弧形台阶，水顺着它们流下），从上到下每级 [圆心 x, 半径, 高]；下面一级往脸朝的方向（-x）挑宽，石盆就坐在它的踏面上。
// tiers：像的基座面（pos）往下的三级圆台（半径从上到下，每级高 tierH 米，圆心在局部 x = tierX）。第八轮起石台的压顶面低 3 × tierH，
//   圆台叠在压顶上（下大上小），从低机位看是一摞挑出的带线脚的石板（参考图坐像脚下那几层）。
// basin：石盆（矮圈足 + 浅碗），local 是盆底中心在像的局部坐标里的位置，r 口沿半径、h 盆高（盆底到口沿）。
//   导出：basin.pos 是盆口中心（世界坐标，水往这里落）；basin.water 是水面：数值上等于"水面比 pos 高多少"（负 = 低于口沿），
//   同时带 { center: 水面中心的世界坐标, r: 水面半径 } 两个字段。
// tray（导出）：托板前缘出水处的世界坐标（seatedFigure 真人尺度里板的前下缘在 (-0.80, 0.50, 0)，见 parts/sculpt.js 里板的位置和倾角）。
const STATUE = { at: [0.631, 0.446, 19.5], scale: 2.6, figure: 2.3, breadth: 1.14, seat: 0.3, rot: 10,
  dais: [[-0.45, 1.37, 0.10], [-1.0, 1.90, 0.10]], tiers: [1.82, 2.0, 2.21], tierH: 0.146, tierX: -1.26,
  terrace: { dx: -1.74, dz: -3.15, w: 6.6, d: 8.2 }, basin: { local: [-2.36, 0.10, 0.12], r: 0.46, h: 0.38 } };
const DAIS_H = STATUE.dais.reduce((h, s) => h + s[2], 0);
/** 像的局部坐标 → 世界坐标（CAM.yaw = 0，所以只转 rot）。 */
const statueWorld = (l) => { const o = P(STATUE.at), a = STATUE.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [o[0] + l[0] * c + l[2] * s, o[1] + l[1], o[2] - l[0] * s + l[2] * c]; };
const BASIN_TOP = [STATUE.basin.local[0], STATUE.basin.local[1] + STATUE.basin.h, STATUE.basin.local[2]];
const TRAY = statueWorld([-0.80 * STATUE.breadth * STATUE.figure, DAIS_H + 0.50 * STATUE.figure, 0]);
const WATER_DY = -0.07, WATER = Object.assign(Object.create({ valueOf() { return WATER_DY; } }), { center: statueWorld([BASIN_TOP[0], BASIN_TOP[1] + WATER_DY, BASIN_TOP[2]]), r: STATUE.basin.r * 0.84 });

/** B10 单孔石拱桥：桥面中线中点的锚点、跨度、桥长、桥面比拱脚高多少、转角。参考图：桥面 y≈49–50%，拱洞 x 22–30%、拱顶 y 52%、拱脚约 y 62%。 */
// archX：拱洞中心沿桥长偏离桥面中点多少米（负 = 画面左）。桥的位置不动；桥中点在画面 x≈29%，正好贴着前景树干的左缘，拱洞居中时一半被树干挡住，
//   所以把拱洞往左挪 1 米（画面 x≈27%，参考图 22–30%）。再多挪，溪水（沟底在桥中点附近）就要穿进右边的桥台。
const BRIDGE = { at: [0.255, 0.525, 50], span: 5.3, length: 14, deck: 2.6, width: 2.6, rot: -6, archX: 0 };

/**
 * B7 山墙屋（溪谷对岸）：正面底边中点的锚点、parts/building.js gableHouse 的参数、转角。
 * 参考图：山尖 (14%, 8%)，两檐 (5%, 27%)、(21.5%, 26%)，挑台 y≈28%，底层到 y≈40%。
 */
const HOUSE = { at: [0.097, 0.405, 72], rot: 14, p: { width: 12, length: 14, wallH: 4.3, roofH: 5.6, balcony: { y: 4.0, depth: 1.6 }, window: { w: 6.4, spring: 5.0, rise: 3.2, kind: 'round', sill: 4.4 }, podium: 0.6 } };
/** 细化后的山墙屋用 parts/building.js gableHall（位置、宽、进深、墙高、屋脊高与上面相同）：蓝灰色的木构山墙，二层是带窗格的大圆弧洞口和挑台。 */
const HOUSE_HALL = { width: 12, length: 14, wallH: 4.9, roofH: 5.6, eave: 1.3, verge: [1.6, 0.4], floors: [0, 4.4], finial: 2.2, crest: 0.5,
  front: { back: 0.55, bay: 3.2, spring: 2.0, deck: 1.5, brace: 1.0, great: { floor: 1, w: 6.6, kind: 'round', spring: 0.9, lattice: true } }, sides: { bay: 3.4, w: 1.2 }, below: 6 };

/** 屋下往溪边去的一段台阶（参考图 x 10–22%，y 47–58%）。 */
const HOUSE_STAIRS = { at: [0.15, 0.575, 62], rot: 25, n: 12, tread: 0.5, riser: 0.3, width: 3 };

export const gazebo = { ...GAZEBO, pos: [GAZEBO.x, 0, GAZEBO.z] };
export const backStairs = { ...BACK_STAIRS, pos: P(BACK_STAIRS.at) };
export const statue = { ...STATUE, pos: P(STATUE.at), daisH: DAIS_H, tray: TRAY,
  basin: { ...STATUE.basin, pos: statueWorld(BASIN_TOP), base: statueWorld(STATUE.basin.local), water: WATER } };
export const bridge = { ...BRIDGE, pos: P(BRIDGE.at) };
export const house = { ...HOUSE, hall: HOUSE_HALL, pos: P(HOUSE.at) };
export const houseStairs = { ...HOUSE_STAIRS, pos: P(HOUSE_STAIRS.at) };
/** 不种树的地方（俯视的圆 { x, z, r }）：建筑的占地。plants.js 读。 */
export const keepOut = [
  { x: P(HOUSE.at)[0], z: P(HOUSE.at)[2] - HOUSE.p.length / 2, r: 11 },
  { x: P(BRIDGE.at)[0], z: P(BRIDGE.at)[2], r: 7.5 },
  { x: P(STATUE.at)[0] + STATUE.terrace.dx, z: P(STATUE.at)[2] + STATUE.terrace.dz, r: 3.2 },
  { x: GAZEBO.x, z: GAZEBO.z, r: 7.5 },
];
