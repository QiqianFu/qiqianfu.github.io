// 一只浅色小鸟掠过坐像，越过瀑布后从画顶飞出。
import * as THREE from 'three';
import { bilbo } from './layout-figures.js';
import { createBirds, flightPath, flapAngle } from '../parts/bird.js';

const flight = flightPath([
  [1.15, 6.6, 2.15, -10.6],
  [1.85, 3.6, 2.12, -8.8],
  [2.25, 1.73, 2.08, -7.37],
  [2.6, 0.82, 2.11, -6.72],
  [2.95, -0.05, 2.23, -6.38],
  [3.42, -0.46, 2.39, -6.1],
  [4.5, -1.53, 3.75, -5.33],
]);

// 目光先往来鸟的方向抬起。鸟横过头顶时眼睛先行，头颈稍后跟上。
const gaze = flightPath([
  // 用方位、仰角控制头的跟随，避开掠顶时的急转。
  [1.8, 84, 19, 0], [2.25, 69, 32, 0], [2.6, 48, 43, 0],
  [2.92, -4, 38, 0], [3.42, -36, 31, 0], [4.5, -46, 30, 0],
]);
export function gazeTarget(t) {
  const [yaw, pitch] = gaze(Math.max(1.8, t)).p, d = Math.PI / 180;
  return [bilbo[0] + Math.sin(yaw * d), 0.93 + Math.tan(pitch * d), bilbo[2] + Math.cos(yaw * d)];
}

export function build() {
  const bird = createBirds(1, {
    span: 0.16, body: [0.8, 0.52, 0.42], wing: [0.95, 0.76, 0.62],
    belly: [1, 0.86, 0.78], castShadow: false,
  });
  bird.mesh.material.emissive.setRGB(0.50, 0.33, 0.29);
  const group = new THREE.Group(); group.name = 'birds';
  group.add(bird.mesh);
  group.userData.update = (t) => {
    const { p, v, a } = flight(t);
    bird.set(0, { pos: p, vel: v, acc: a, flap: flapAngle(t, { hz: 7, burst: 0.68, glide: 0.21 }), fold: 0 });
    bird.commit();
  };
  group.userData.update(0);
  return group;
}
