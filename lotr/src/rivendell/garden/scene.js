// 图三：比尔博在 Rivendell 养伤时闲逛的弧形平台、坐像、尖拱凉亭。只负责装配，接口见 ../page.js。
//
// 文件分工（各自可以独立改）：
//   layout.js     汇总（主会话）；各领域的数据在 layout-shot / -air / -terrain / -buildings / -plants / -water / -figures.js
//   （下面这一行是拆分前的说明）纯数据：机位、太阳与雾、平台、凉亭 / 坐像 / 石拱桥 / 山墙屋 / 台阶、瀑布与溪流、岩石、地形控制点、树和灌木的分布、前景大树
//   terrain.js    地形网格 + 石铺平台 + height(x, z)
//   buildings.js  凉亭、坐像、石拱桥、山墙屋、台阶（parts 的零件）
//   plants.js     树、灌木、前景大树
//   water.js      瀑布、溪流、水雾
//   figures.js    比尔博（踱步、看鸟）
//   birds.js      飞过的鸟（../parts/bird.js）
//   shot.js       镜头（t 的纯函数）
import { SUN, AIR, SHOT } from './layout.js';
import * as terrain from './terrain.js';
import * as buildings from './buildings.js';
import * as plants from './plants.js';
import * as water from './water.js';
import * as figures from './figures.js';
import * as birds from './birds.js';
import { camera, BEATS } from './shot.js';
import { gardenLight } from './light.js';

export function build(stage) {
  stage.setSun(SUN.dir, SUN.center, SUN.radius, SUN.intensity);
  stage.setAir(AIR);
  gardenLight(stage);
  // 各部分的 build 都收到舞台（自写着色器要用 stage.time、stage.airGLSL()、stage.sunDir 等）。
  // 要每帧在 JS 里更新的：在返回的 Group 上挂 userData.update = (t) => {…}；figures.build 仍返回 { group, update(t) }。一切须是 t 的纯函数。
  const people = figures.build(stage);
  const parts = { terrain: terrain.build(stage), buildings: buildings.build(stage), plants: plants.build(stage), water: water.build(stage), figures: people.group, birds: birds.build(stage) };
  stage.scene.add(...Object.values(parts));
  const updaters = Object.values(parts).map((g) => g.userData.update).filter(Boolean);
  return {
    duration: SHOT.duration,
    match: SHOT.match,
    update(t) { people.update(t); for (const u of updaters) u(t); },
    camera,
    beats: BEATS,   // 运镜的关键时刻（秒，见 shot.js），给配乐对点
    parts,   // demo.shot.parts.terrain / buildings / plants / water / figures：调试时可以把某一部分的 visible 关掉
  };
}
