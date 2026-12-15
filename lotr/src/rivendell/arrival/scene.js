// 片内时间直接驱动相机、行走和大气，放映端在片尾硬切。
import { SUN, AIR, SHOT } from './layout.js';
import * as terrain from './terrain.js';
import * as buildings from './buildings.js';
import * as plants from './plants.js';
import * as water from './water.js';
import * as figures from './figures.js';
import { camera, BEATS } from './shot.js';

export function build(stage) {
  stage.setSun(SUN.dir, SUN.center, SUN.radius, SUN.intensity);
  // 随机位左摇、下俯，左上方谷口的逆光逐渐移出画框。
  const glare = [0, 0];
  stage.setAir({ ...AIR, veil: { ...AIR.veil, at: glare } });
  const people = figures.build(stage);
  const parts = { terrain: terrain.build(stage), buildings: buildings.build(stage), plants: plants.build(stage), water: water.build(stage), figures: people.group };
  stage.scene.add(...Object.values(parts));
  const updaters = Object.values(parts).map((g) => g.userData.update).filter(Boolean);
  return {
    duration: SHOT.duration,
    match: SHOT.match,
    update(t) {
      glare[0] = 0.065 + 0.026 * t;
      glare[1] = -0.008 - 0.038 * t - 0.002 * t * t;
      stage.post.material.uniforms.uHaze.value.set(glare[0], 1 - glare[1], AIR.haze.size, AIR.haze.power);
      people.update(t);
      for (const u of updaters) u(t);
    },
    camera,
    beats: BEATS,   // 运镜的关键时刻（成片秒，见 shot.js），给配乐对点
    parts,   // demo.shot.parts.terrain / buildings / plants / water / figures：调试时可以把某一部分的 visible 关掉
  };
}
