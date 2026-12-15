// 图一的建筑表（归做建筑的人）。buildings.js 读；编号沿用 docs/rivendell/research-design.md 第 3 节（B1…B12），
// 同一编号下的附属体块用 B1a、B1b…；y 缺省时取地面高度。
// 坐标（米）：原点在主台地（建筑群）中心的台地面；+x 指向画面右侧，+z 指向镜头，+y 向上。
//   主台地面 y = 0；谷底 y ≈ -110；后壁脚在 z ≈ -190。镜头在对岸 (0, 110, 800)，朝 -z 看、略俯视。
//
// 每一条：id、name、type、位置 x / z（/ y）、rot（绕 y 的转角，度；正值让正面转向 +x，也就是转向太阳）、p（交给 parts 里那个零件的参数）。
// 位置、体量是对着参考图放大后逐栋量的（把参考图上的像素沿视线反投到假定的进深上），所以高度都是"参考图里看到的高度"。
// type（零件在 src/rivendell/parts/）：
//   hall    山墙朝正面的大屋（building.js gableHall）：x、z 是屋子底面中心；p.width 山墙宽、p.length 进深、p.wallH 檐墙高、p.roofH 屋脊再高多少……
//           top：对构图的"顶"取哪里，'front'（前山墙尖，缺省）或 'mid'（屋脊中点）
//   vault   弧顶长屋（building.js vaultHall，长度沿局部 x，正面 +z）
//   tower   细高的塔（building.js spireTower）：p.sides 4 / 8、p.stages 各段、p.lantern 顶上的小亭子、p.roof 塔顶、p.needle 针尖
//   dome    带肋的镂空穹顶亭（gazebo.js domePavilion）
//   gallery 弧形的长廊平台（gallery.js terraceGallery）：x、z、y 是弧的中点、挡土墙正面的墙脚
//   bridge  细长的单孔石拱桥（bridge.js leafBridge）：a、b 两个桥头 [x, y, z]（桥面），p.rise 桥面中点比两头高多少
//   walk    贴着岩壁的栈道：pts 一串 [x, y, z]（路面中线；y 写 null = 贴着地面），w 宽
// look（第二轮细化，只管外观，不动体量和位置）：mat = { wall 墙面, trim 线脚 / 券脸 / 檐口, base 基座, slab 挑台楼板, roof 屋面, metal 尖饰 }（skin rich 的材料键），
//   tint 整栋墙面的顶点色、roofTint 屋面的顶点色、jitter 墙段之间的明度差；其余细部参数见 buildings.js 的 DETAIL。
export const BUILDINGS = [
  // ---- 主台地：后面一道长屋，往前伸出两翼山墙屋（山墙略朝左前，受光的东坡屋面朝着镜头）
  { id: 'B1', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [1.12, 0.99, 0.80], roofTint: [1.0, 0.92, 0.80] }, name: '主厅（Elrond 宅邸）东翼大屋', type: 'hall', x: 23.7, z: -41, rot: -15,
    p: { width: 17, length: 38, wallH: 14.6, roofH: 11.8, eave: 1.5, verge: [2.4, 0.4], teeth: { n: 4, depth: 1.5 }, floors: [0, 5.2, 10.4, 15.6, 20.4],
      front: { back: 2.8, bay: 4.3, spring: 3.0, balcony: { floor: 2, width: 20, bulge: 3.6 }, deck: 0.9, brace: 1.5 }, sides: { bay: 4.6, w: 1.5 }, dormers: { n: 3, sides: [1], at: 0.3 }, below: 4, pinnacles: { w: 1.6, over: 3, cap: 3.4 }, crest: 0.8 } },
  { id: 'B1a', look: { mat: { wall: 'ashlar', roof: 'roofSlate' }, tint: [1.04, 0.96, 0.84], roofTint: [0.66, 0.55, 0.43] }, name: '主厅后翼长屋', type: 'hall', x: 9, z: -60, rot: 88, top: 'mid',
    p: { width: 22, length: 72, wallH: 12.3, roofH: 11.7, eave: 1.3, verge: [1.6, 1.6], floors: [0, 4.4, 8.6, 13.5, 18],
      front: { back: 2.0, bay: 3.6, deck: 0.8 }, rear: { back: 2.0, bay: 3.6, deck: 0.8 }, sides: { bay: 4.5, w: 1.6 }, dormers: { n: 7, sides: [-1], at: 0.22 }, below: 4, roofTint: [0.42, 0.43, 0.48], crest: 0.8 } },
  { id: 'B1b', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [1.06, 0.94, 0.76], roofTint: [0.92, 0.82, 0.68] }, name: '主厅西翼大屋', type: 'hall', x: -24, z: -34.5, rot: -14.5,
    p: { width: 16, length: 42, wallH: 8.6, roofH: 10.6, eave: 1.5, verge: [2.2, 0.4], teeth: { n: 4, depth: 1.4 }, floors: [0, 4.3, 8.6, 13],
      front: { back: 2.6, bay: 4.0, spring: 2.3, balcony: { floor: 1, width: 15, bulge: 2.6 }, deck: 0.9, brace: 1.4 }, sides: { bay: 4.6, w: 1.4 }, dormers: { n: 3, sides: [1], at: 0.3 }, below: 4, pinnacles: { w: 1.4, over: 2.4, cap: 3 }, crest: 0.8 } },
  { id: 'B1e', look: { mat: { wall: 'ashlar', roof: 'cream' }, tint: [1.06, 0.98, 0.85], roofTint: [0.80, 0.72, 0.62] }, name: '东翼东侧的小屋', type: 'hall', x: 40.5, z: -27, rot: -15,
    p: { width: 9, length: 13, wallH: 7.5, roofH: 6.4, eave: 1.0, verge: [1.4, 0.3], teeth: { n: 2, depth: 0.9 }, floors: [0, 4.2, 8.2],
      front: { back: 1.8, bay: 3.2, spring: 2.0, deck: 0.8 }, sides: { bay: 3.6, w: 1.2 }, below: 3 } },
  { id: 'B1f', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [1.0, 0.93, 0.82], roofTint: [0.88, 0.78, 0.64] }, name: '西翼西侧的门廊小屋', type: 'hall', x: -40, z: -19, rot: -14.5,
    p: { width: 8, length: 12, wallH: 5.6, roofH: 5.4, eave: 1.0, verge: [1.4, 0.3], teeth: { n: 2, depth: 0.9 }, floors: [0, 4.6],
      front: { back: 1.8, bay: 3.0, spring: 2.2, deck: 0.8 }, sides: { bay: 3.4, w: 1.2 }, below: 3 } },
  { id: 'B1c', look: { mat: { wall: 'ashlar', roof: 'roofCream' }, tint: [1.08, 0.98, 0.84], roofTint: [0.86, 0.78, 0.66] }, name: '后翼前的八角楼梯塔', type: 'tower', x: 6.6, z: -46,
    p: { sides: 8, stages: [{ w: 5.2, h: 20.4, windows: 1 }], lantern: { w: 3.6, h: 3.4 }, roof: { kind: 'bell', h: 3.6, over: 0.3 }, needle: 1.6, below: 2 } },
  { id: 'B1d', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [0.98, 0.92, 0.82], roofTint: [0.90, 0.80, 0.66] }, name: '后翼西端的小角塔', type: 'tower', x: -29.6, z: -50,
    p: { sides: 8, stages: [{ w: 3.2, h: 20, windows: 1 }], lantern: { w: 3.2, h: 3.4 }, roof: { kind: 'bud', h: 3.6, over: 0.3 }, needle: 1.6, below: 2 } },
  { id: 'B2', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [1.06, 1.0, 0.88], roofTint: [0.92, 0.84, 0.72] }, name: '细高尖塔', type: 'tower', x: -10, z: -68,
    p: { sides: 8, stages: [{ w: 5.2, h: 16, windows: 1 }, { w: 4.5, h: 12, windows: 1 }, { w: 2.9, h: 7, windows: 1 }], lantern: { w: 3.3, h: 4.6 }, roof: { kind: 'bud', h: 6.2, over: 0.3 }, needle: 5.6, below: 2 } },
  { id: 'B3', look: { mat: { wall: 'ashlar', roof: 'roofCream' }, tint: [1.02, 0.93, 0.80], roofTint: [0.80, 0.70, 0.58] }, name: '蓝灰方塔', type: 'tower', x: 38.6, z: -68,
    p: { sides: 4, stages: [{ w: 5.6, h: 14, windows: 1 }, { w: 5.2, h: 12, windows: 1 }], lantern: { w: 5.2, h: 4.6 }, roof: { kind: 'bell', h: 5, over: 0.5 }, needle: 2.2, below: 2 } },
  // ---- 前缘低一级：弧形的长廊平台（中间偏右一座高出来的双拱亭阁），左前角的穹顶亭
  { id: 'B4', look: { mat: { wall: 'ashlar', base: 'oldstone', roof: 'roofCream' }, tint: [1.10, 0.98, 0.80], roofTint: [1.0, 0.92, 0.80] }, name: '前缘弧形长廊平台', type: 'gallery', x: 0, y: -16, z: 0, rot: 0,
    // curve：挡土墙正面的走向（世界 x、z）。最凸处在偏右的亭阁；左翼朝左前（背光），右翼折向右（受光）——是把参考图里那道平台线按"平台面是平的"反推出来的
    p: { curve: [[-41.8, 10], [-31.8, 15.9], [-18.6, 21.6], [-7, 26], [0, 27.4], [8, 26.2], [16, 22.6], [24, 17.6], [31.5, 12]], bays: 20, deck: 8.5, below: 13, depth: 5.5, arcadeH: 4.5, gablet: 1.7,
      pavilion: { from: 11, n: 4, wide: 2, tall: 2.15, out: 1.8 }, outlets: [0, 1, 13], plain: [11, 12, 15, 16, 17, 18, 19] },
    eaveAt: [11.6, 17.2, 2.0] },   // 对构图的"檐口中点"：第 11.6 个开间处、墙脚以上 17.2 米、墙面往外 2 米（亭阁左拱的拱肩）
  { id: 'B5', look: { mat: { wall: 'marble', base: 'ashlar' }, tint: [1.04, 0.98, 0.88] }, name: '镂空穹顶亭', type: 'dome', x: -61.5, y: -16, z: 12, p: { r: 4.5, base: 3.8, below: 6, colH: 4, n: 10, domeH: 7.2, needle: 2 } },
  // ---- 右岩体：弧顶长屋（露出弧形屋面和一个大半圆洞口）、它前面朝前的山墙屋、带尖顶的小塔
  { id: 'B6', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [1.06, 0.99, 0.86], roofTint: [1.06, 0.97, 0.84] }, name: '右岩体弧顶长屋', type: 'vault', x: 80.5, y: -4, z: -4, rot: -6, top: 'mid', lunettes: { xs: [-4.5], r: 4.4, out: 1.0, lift: 0.6 },
    p: { length: 22, depth: 16, wallH: 5.5, rise: 11, arches: 0, over: 0.9, roofTint: [0.54, 0.55, 0.62] } },
  { id: 'B6b', look: { mat: { wall: 'plaster', roof: 'roofCream' }, tint: [1.04, 0.96, 0.83], roofTint: [0.95, 0.86, 0.72] }, name: '右岩体山墙屋', type: 'hall', x: 84.6, y: -6.6, z: 5, rot: -9,
    p: { width: 22, length: 18, wallH: 4.6, roofH: 10.2, eave: 1.6, verge: [2.2, 0.4], teeth: { n: 3, depth: 1.3 }, floors: [0, 5.0, 9.6],
      front: { back: 2.6, bay: 3.6, spring: 2.0, deck: 1.6, brace: 1.4 }, sides: null, below: 9 } },
  { id: 'B6a', look: { mat: { wall: 'ashlar', roof: 'roofCream' }, tint: [1.02, 0.95, 0.84], roofTint: [0.86, 0.76, 0.62] }, name: '右岩体小钟楼', type: 'tower', x: 96.5, y: -5, z: 8,
    p: { sides: 4, stages: [{ w: 5.4, h: 9, windows: 1 }, { w: 5.0, h: 8, windows: 1 }], lantern: { w: 5.0, h: 4.6 }, roof: { kind: 'bell', h: 3.6, over: 0.4 }, needle: 1.6, below: 8 } },
  // ---- 桥
  // 桥面两头落在两块岩体朝镜头那一面的坡上（z ≈ 20 处，两边的地面正好在桥面高度）
  { id: 'B10', look: { mat: { wall: 'ashlar' }, tint: [1.0, 0.92, 0.80] }, name: '单孔石拱桥（两岩体之间）', type: 'bridge', a: [44.5, -22.3, 20.5], b: [73, -22.3, 19.5], p: { rise: 2.0, crown: 0.7, haunch: 3.4, width: 2.8, abut: 6 } },
  { id: 'B10b', look: { mat: { wall: 'oldstone' }, tint: [1.0, 0.92, 0.80] }, name: '谷底小桥', type: 'bridge', a: [132.5, -103.8, 36], b: [178.5, -103.8, 28], p: { rise: 2.4, crown: 0.9, haunch: 3, width: 4, abut: 4 } },
  // 栈道：pts 里 y 写 null 的点贴着地面走（地形改了它跟着改）
  { id: 'B10c', look: { mat: { wall: 'oldstone' }, tint: [1.0, 0.92, 0.80] }, name: '长廊右端到石拱桥的栈道', type: 'walk', w: 2.6, pts: [[12, null, 30], [22, null, 29], [31, null, 27.5], [38.5, null, 24.5], [44.5, -22.3, 20.5]] },
];
