// 图三（比尔博闲逛的弧形平台、坐像、凉亭）的布局汇总（归主会话）。各领域的数据在各自的文件里，这里只把它们拼成 LAYOUT 并转出常量，
// 所以别的文件仍然可以 `import { LAYOUT, CAM, … } from './layout.js'`。
//   layout-shot.js       CAM、SHOT、锚点换算（主会话，只读）
//   layout-air.js        SUN、AIR
//   layout-terrain.js    PLATFORM、BASE、rocks、terrainCtl
//   layout-buildings.js  gazebo、backStairs、statue、bridge、house、houseStairs、keepOut
//   layout-plants.js     trees、bushes、foreTree
//   layout-water.js      falls、stream
//   layout-figures.js    bilbo
// LAYOUT 的各字段是别的文件在读的合同：字段名和已有属性的含义不要变（可以加属性）。
import { gazebo, backStairs, statue, bridge, house, houseStairs, keepOut } from './layout-buildings.js';
import { bilbo } from './layout-figures.js';
import { falls, stream } from './layout-water.js';
import { rocks, terrainCtl } from './layout-terrain.js';
import { trees, bushes, foreTree } from './layout-plants.js';

export { CAM, SHOT } from './layout-shot.js';
export { SUN, AIR } from './layout-air.js';
export { PLATFORM, BASE } from './layout-terrain.js';

export const LAYOUT = { bilbo, gazebo, backStairs, statue, bridge, house, houseStairs, falls, stream, rocks, terrainCtl, trees, bushes, keepOut, foreTree };
