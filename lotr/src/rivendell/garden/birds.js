// 图三的飞鸟：一群四只小鸟先后从画面右上方冲进来，从比尔博头顶前方掠过，往左上方爬升，落进左边高处的树梢。
// 导出 lead(t)（领头那只的世界坐标，figures.js 用它算比尔博的注视方向）和 build(stage) → Group（userData.update(t)）。
// 零件在 ../parts/bird.js。路线是时间关键帧（t 的纯函数），整个循环 10 秒：鸟在 2.3–5.5 秒之间在画面里，其余时间收起来。
//
// 关键帧相对比尔博站定处的头（layout-figures.js 的 bilbo 往上 0.93 米）给，单位米：x 朝画面右、y 向上、z 朝镜头。这样"他抬头看鸟的角度"一眼看得出来；
// 每一帧都在画面里（离画面上边留几个百分点），用 figures.js 旁边的检查脚本核过。
import * as THREE from 'three';
import { bilbo } from './layout-figures.js';
import { createBirds, flightPath, flapAngle } from '../parts/bird.js';

/**
 * 领头那只的路线：[t, dx, dy, dz]（相对他的头）。小鸟真实的快（掠过时约 4–5 米 / 秒），一群四只先后经过，他的目光跟着领头那只：
 *   1.6–2.4 秒从画面右上方外面冲进来；3.0 秒在他右前上方（他侧身朝右，仰角约 37°，对参考图二）；
 *   3.6 秒从他头顶前方掠过（仰角约 53°）；随后往左上方爬升、减速，4.3 秒前后从画面左上角出去，5.5 秒落进左边高处的树梢；
 *   6.0 秒他正面朝镜头、仰头朝左上方看着鸟落脚的地方（方位约 -50°、仰角约 44°，对参考图三）。后面三只晚 0.35–1.1 秒经过，所以 5.5 秒前画面里都还有鸟。
 */
const LEAD = [
  [1.6, 8.0, 2.6, -4.0],
  [2.4, 4.4, 2.0, -1.8],
  [3.0, 2.0, 1.5, -0.2],
  [3.6, 0.0, 1.35, 1.0],
  [4.2, -1.8, 1.7, 1.6],
  [4.9, -3.2, 2.5, 2.4],
  [5.5, -3.3, 3.5, 2.6],
  [6.0, -3.05, 3.85, 2.55],
  [7.0, -3.0, 3.9, 2.55],
];
/** 一群四只（第一只是领头的）：相对领头的时间差（秒）、侧向 / 竖向的偏移（米）、扇动的相位与频率。 */
const FOLLOW = [
  { dt: 0, off: [0, 0, 0], phase: 0.00, hz: 6.2 },
  { dt: -0.35, off: [0.35, 0.18, -0.4], phase: 0.37, hz: 6.6 },
  { dt: -0.7, off: [-0.25, -0.12, 0.45], phase: 0.71, hz: 5.9 },
  { dt: -1.1, off: [0.2, 0.3, 0.2], phase: 0.19, hz: 6.4 },
];
const SPAN = 0.30;          // 翼展（米）：画面里约 50 像素宽
const WINDOW = [1.5, 5.6];   // 落进树梢（画面外）之后收起来  // 鸟只在这段时间里出现（之外都在画面外，收起来）

const H = [bilbo[0], bilbo[1] + 0.93, bilbo[2]];
const leadPath = flightPath(LEAD.map(([t, x, y, z]) => [t, H[0] + x, H[1] + y, H[2] + z]));

/** 领头那只鸟在 t 时的世界坐标（新数组）。 */
export function lead(t) { const p = leadPath(t).p; return [p[0], p[1], p[2]]; }

export function build() {
  const flock = createBirds(FOLLOW.length, { span: SPAN });
  const group = new THREE.Group(); group.name = 'birds';
  group.add(flock.mesh);
  const pos = [0, 0, 0];
  group.userData.update = (t) => {
    const u = ((t % 10) + 10) % 10;
    FOLLOW.forEach((f, i) => {
      const tt = u + f.dt;
      if (tt < WINDOW[0] || tt > WINDOW[1]) { flock.set(i, { visible: false }); return; }
      const { p, v, a } = leadPath(tt);
      // 偏移：侧向沿水平的左方、竖向沿 y（随时间慢慢晃，三只不是死的队形）
      const vl = Math.hypot(v[0], v[2]) || 1, lx = -v[2] / vl, lz = v[0] / vl, w = Math.sin(1.7 * tt + i * 2.1);
      pos[0] = p[0] + lx * f.off[0] * (1 + 0.3 * w) + v[0] / vl * f.off[2];
      pos[1] = p[1] + f.off[1] + 0.06 * Math.sin(2.3 * tt + i);
      pos[2] = p[2] + lz * f.off[0] * (1 + 0.3 * w) + v[2] / vl * f.off[2];
      flock.set(i, { pos, vel: v, acc: a, flap: flapAngle(tt, { hz: f.hz, phase: f.phase, burst: 0.8, glide: 0.35 }), fold: 0 });
    });
    flock.commit();
  };
  group.userData.update(0);
  return group;
}
