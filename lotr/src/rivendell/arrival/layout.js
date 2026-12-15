// 图二（矮人初到时俯瞰的那一面）的布局汇总（归主会话）。各领域的数据在各自的文件里，这里只把它们拼成 LAYOUT 并转出常量，
// 所以别的文件仍然可以 `import { LAYOUT, CAM, … } from './layout.js'`。
//   layout-shot.js       CAM、SHOT、山路 path / pathS（主会话，只读）
//   layout-air.js        SUN、AIR
//   layout-terrain.js    cliff、terrainCtl、CLIFF_H、FLOOR、CAMHILL、SHADE
//   layout-buildings.js  buildings、bridges
//   layout-plants.js     trees、foreTree、CLEAR
//   layout-water.js      falls
//   layout-figures.js    figures、WALK
// LAYOUT 的各字段是别的文件在读的合同：字段名和已有属性的含义不要变（可以加属性）。
import { path, pathS } from './layout-shot.js';
import { buildings, bridges } from './layout-buildings.js';
import { figures } from './layout-figures.js';
import { falls } from './layout-water.js';
import { cliff, terrainCtl } from './layout-terrain.js';
import { trees, foreTree } from './layout-plants.js';

export { CAM, SHOT } from './layout-shot.js';
export { SUN, AIR } from './layout-air.js';
export { WALK } from './layout-figures.js';
export { CLIFF_H, FLOOR, CAMHILL, SHADE } from './layout-terrain.js';
export { CLEAR } from './layout-plants.js';

export const LAYOUT = { buildings, bridges, path, pathS, figures, falls, cliff, terrainCtl, trees, foreTree };
