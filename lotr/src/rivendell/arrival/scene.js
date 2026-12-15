// 图二：《霍比特人》里矮人初到 Rivendell 时俯瞰的那一面。只负责装配，接口见 ../page.js。
//
// 文件分工（各自可以独立改）：
//   layout.js     汇总（主会话）；各领域的数据在 layout-shot / -air / -terrain / -buildings / -plants / -water / -figures.js
//   （下面这一行是拆分前的说明）纯数据：机位、太阳与雾、建筑 / 桥 / 山路 / 人 / 瀑布 / 峭壁 / 地形控制点 / 树的分布 / 前景老树（多用画面锚点给位置）
//   terrain.js    地形网格 + height(x, z)（其余文件用它落地）
//   buildings.js  建筑与桥（parts/building.js、parts/bridge.js）
//   plants.js     撒树 + 前景老树（parts/tree.js）
//   water.js      瀑布与水雾（kit.js 的 fallRibbon、mist）
//   figures.js    沿山路走的一行人（parts/figure.js）
//   shot.js       镜头（t 的纯函数）
import { SUN, AIR, SHOT } from './layout.js';
import * as terrain from './terrain.js';
import * as buildings from './buildings.js';
import * as plants from './plants.js';
import * as water from './water.js';
import * as figures from './figures.js';
import { camera, BEATS } from './shot.js';

/** 成片取 12 秒内部时钟里的哪一段（秒）。 */
export const PLAY = { from: 0.5, length: 5 };

export function build(stage) {
  stage.setSun(SUN.dir, SUN.center, SUN.radius, SUN.intensity);
  stage.setAir(AIR);
  // 各部分的 build 都收到舞台（自写着色器要用 stage.time、stage.airGLSL()、stage.sunDir 等）。
  // 要每帧在 JS 里更新的：在返回的 Group 上挂 userData.update = (t) => {…}；figures.build 仍返回 { group, update(t) }。一切须是 t 的纯函数。
  const people = figures.build(stage);
  const parts = { terrain: terrain.build(stage), buildings: buildings.build(stage), plants: plants.build(stage), water: water.build(stage), figures: people.group };
  stage.scene.add(...Object.values(parts));
  const updaters = Object.values(parts).map((g) => g.userData.update).filter(Boolean);
  // 成片只放 PLAY.length 秒（用户定的：这个镜头约 5 秒，不需要无缝循环，放完硬切回开头）。内部各部分仍按 SHOT 的 12 秒时钟写，
  // 这里只取其中 [PLAY.from, PLAY.from + PLAY.length] 这一段：对构图的那一刻（SHOT.match = 3）落在片中，人物换班的叠化（10.5 秒）在片外。
  const T0 = PLAY.from;
  return {
    duration: PLAY.length,
    match: SHOT.match - T0,
    update(t) { people.update(t + T0); for (const u of updaters) u(t + T0); },
    camera: (t, cam) => camera(t + T0, cam),
    beats: BEATS,   // 运镜的关键时刻（成片秒，见 shot.js），给配乐对点
    parts,   // demo.shot.parts.terrain / buildings / plants / water / figures：调试时可以把某一部分的 visible 关掉
  };
}
