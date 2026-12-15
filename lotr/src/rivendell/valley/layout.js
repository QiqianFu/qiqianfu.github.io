// 图一（《护戒使者》山谷全景）的公共布局：镜头和对构图用的地标。这个文件归主会话，做各部分的人只读。
// 各领域的数据在各自的文件里：layout-air.js（SUN、AIR）、layout-terrain.js（TERRAIN）、layout-buildings.js（BUILDINGS）、
// layout-water.js（FALLS）、layout-plants.js（FOREST）。
//
// 坐标（米）：原点在主台地（建筑群）中心的台地面；+x 指向画面右侧，+z 指向镜头，+y 向上。
//   主台地面 y = 0；谷底 y ≈ -110；后壁脚在 z ≈ -190。镜头在对岸 (0, 110, 800)，朝 -z 看、略俯视。
//
// 接口：
//   REF        参考图的像素尺寸
//   CAM        镜头（shot.js 读）。构图已经对过参考图，不要动。
//   LANDMARKS  对构图用的地标：参考图上的像素位置（1686×711）和对应的世界坐标或取法（scene.js 的 landmarks() 读）
//   SILHOUETTES 两道暗坡的轮廓线（scene.js 的 silhouettes() 读）

export const REF = { w: 1686, h: 711 };

/** 镜头。eye 是 match 那一刻的机位；pitch / yaw 度（pitch 负 = 俯视，yaw 正 = 向左转）；fov 竖直视角（度）。
 *  整段沿视线方向前后共移动 dolly 米（推近再退回，循环无缝）。 */
export const CAM = {
  eye: [0, 110, 800], pitch: -8.3, yaw: 0, fov: 22,
  near: 5, far: 4000,
  duration: 16, match: 4, dolly: 8,   // match 必须是 duration / 4（见 shot.js：余弦来回，这一刻机位正好在 eye）
};

// ---------------------------------------------------------------- 对构图的地标（参考图像素，1686 × 711）
// at：直接给世界坐标；或 building / fall 引用（取那栋建筑的锚点；瀑布第 strand 股的首点 first / 末点 last，
// 或 row：这股水在参考图第 ref[1] 行的横向位置——用于伸出画框的瀑布，只比横向）。
export const LANDMARKS = [
  { id: 'B2 尖塔顶', ref: [822, 215], building: 'B2', point: 'top' },
  { id: 'B1 中央大屋山墙顶', ref: [890, 272], building: 'B1', point: 'top' },
  { id: 'B1b 西屋山墙顶', ref: [778, 296], building: 'B1b', point: 'top' },   // 原来标的 (780, 280) 落在一座白色小角塔上
  { id: 'B4 拱廊长厅中点（檐口）', ref: [850, 345], building: 'B4', point: 'eave' },
  { id: 'B5 穹顶亭', ref: [700, 362], building: 'B5', point: 'center' },
  { id: 'B6 右岩体屋顶', ref: [1035, 303], building: 'B6', point: 'top' },
  { id: 'B10 石拱桥', ref: [978, 393], building: 'B10', point: 'mid' },
  { id: 'B10b 谷底小桥', ref: [1200, 583], building: 'B10b', point: 'mid' },
  { id: 'W1 （v=40 行）', ref: [345, 40], fall: 'W1', point: 'row' },
  { id: 'W1 （v=200 行）', ref: [395, 200], fall: 'W1', point: 'row' },
  { id: 'W1 底', ref: [450, 300], fall: 'W1', point: 'last' },
  { id: 'W3 （v=40 行）', ref: [1285, 40], fall: 'W3', point: 'row' },
  { id: 'W3 潭', ref: [1240, 255], fall: 'W3', point: 'last' },
  { id: 'W5 顶', ref: [1180, 295], fall: 'W5', point: 'first', strand: 2 },
  { id: 'W5 底', ref: [1210, 515], fall: 'W5', point: 'last', strand: 3 },
  { id: 'W6 底', ref: [950, 520], fall: 'W6', point: 'last' },
  { id: 'W8 顶', ref: [725, 540], fall: 'W8', point: 'first' },
  { id: 'W8 （v=690 行）', ref: [748, 690], fall: 'W8', point: 'row' },
  { id: 'W4 （v=60 行）', ref: [1462, 60], fall: 'W4', point: 'row' },
  { id: 'W4 底', ref: [1420, 195], fall: 'W4', point: 'last' },
];
/** 两道暗坡的轮廓线（参考图像素）：每行 [v 像素, 轮廓的 u 像素]。scene.js 的 silhouettes() 在这些行上扫描比对。 */
export const SILHOUETTES = {
  left: [[30, 340], [140, 355], [284, 510], [370, 607], [427, 674], [500, 690], [600, 705]],
  right: [[100, 1517], [200, 1450], [270, 1350], [320, 1298], [430, 1280], [530, 1273], [640, 1230]],
};
