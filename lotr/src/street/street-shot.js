// 街道镜头本身：搭舞台，把布景（set.js）、拱门构件（facade.js）、人（crowd.js）、马（horse.js）装到一起，接上时间线与机位（shot.js）。
// 两个地方用它：street.html（street-page.js，单独看、调试、存图）和 white-city.html（main.js，接在远景镜头后面）。
// 这个文件归主会话；各部分只通过文件头写明的接口相连。
//
//   createStreetShot(canvas, { embedded })
//     embedded = false（默认）：自己跑时钟、认地址参数、挂 window.demo（见 stage.js）与 demo.profile。
//     embedded = true：不跑时钟、不挂 window.demo、不认 ?t= ?eye=；由外面每帧调 draw(t)（t 是街道镜头自己的秒数，0 – duration）。
//   返回 { stage, duration, draw(t), warm(), set, facade, crowd, horse, stone, T }
//
// 地址参数（除 stage.js 的 ?t= ?px= ?eye= ?look= ?fov= 之外）：
//   ?blockout=1  素模：占位板 + 临时城门，不装拱门构件      ?crowd=0  不放人      ?horse=0  不放马
//   ?spots=1     在站人的位置立 1.75 米高的方块      ?clay=1  不上石材纹理（看素模的纯色）
import * as THREE from 'three';
import { createStage, CLAY } from './stage.js';
import { buildSet } from './set.js';
import { FACADE_READY, buildFacade } from './facade.js';
import { buildCrowd } from './crowd.js';
import { createHorse } from './horse.js';
import { T, camera, horseL, horseV } from './shot.js';
import { STONE_READY, applyStone } from './stone.js';
import { attachProfiler } from './profile.js';

export function createStreetShot(canvas, { embedded = false } = {}) {
  const stage = createStage(canvas);
  const P = stage.params, off = (k) => P.get(k) === '0';
  const pieces = FACADE_READY && P.get('blockout') !== '1';
  const set = buildSet({ pieces });
  stage.scene.add(set.group);
  const facade = pieces ? buildFacade(set) : null;
  if (facade) stage.scene.add(facade.group);
  if (P.get('spots') === '1') stage.scene.add(set.spotMarkers());
  const stone = STONE_READY && P.get('clay') !== '1' ? applyStone({ stage, set, facade, CLAY }) : null;

  // 太阳：晴天的高太阳，从 A 段远端偏右的上方照下来（仰角约 64°）。A 段的路面大半在阳光里，人的影子短；
  // 朝镜头的墙（楔形楼的削角面、城门的外墙面）背光，是冷灰色。阴影图只罩住布景（半径 44 米），影子才清楚。
  stage.setSun([0.28, 0.96, -0.23], [4, 0, -22], 44);
  stage.scene.background = new THREE.Color(0.50, 0.62, 0.78);
  // 渲染质感（street/fx.js）：太阳定好、人和马还没放进来时拍环境反射探针（静态的，不随 t 变）。?fxoff=env 关。
  if (stone && stone.fx) stone.fx.capture();

  const crowd = off('crowd') ? null : buildCrowd(set);
  if (crowd) stage.scene.add(crowd.group);
  const horse = off('horse') ? null : createHorse(set);
  if (horse) stage.scene.add(horse.root);

  const cam = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 25 };
  const rider = { x: 0, y: 0, z: 0, l: 0, v: 0 };
  const draw = stage.run({
    duration: T.DURATION,
    external: embedded,
    update: (t) => {
      if (horse) horse.pose(t);
      if (crowd) {
        const l = horseL(t), p = set.path(l);
        rider.x = p.x; rider.y = p.y + 2.3; rider.z = p.z; rider.l = l; rider.v = horseV(t);
        crowd.update(t, rider);
      }
    },
    frameCamera: (t, c) => { camera(t, set, cam); c.position.copy(cam.eye); c.up.set(0, 1, 0); c.lookAt(cam.look); c.fov = cam.fov; },
  });

  const out = { stage, duration: T.DURATION, draw, set, facade, crowd, horse, stone, T };
  /**
   * 预热：把镜头里几个有代表性的时刻各画一遍并读回一个像素，逼显卡把着色器编译完、贴图和阴影图传完。
   * 接在别的镜头后面时，切过来的第一帧才不会卡。返回花掉的毫秒数。
   */
  out.warm = (times = [0, 1.0, 3.7, 5.2, T.DURATION - 0.05]) => {
    const t0 = performance.now(), gl = stage.renderer.getContext(), px = new Uint8Array(4);
    for (const t of times) draw(t);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return performance.now() - t0;
  };
  if (!embedded) {
    Object.assign(window.demo, { set, facade, crowd, horse, stone, T });
    attachProfiler({ stage, set, facade, crowd, horse, demo: window.demo });
  }
  return out;
}
