// 台阶与台基。返回 Bag（材质缺省 'paving'）。
// 局部坐标：y 向上；一跑台阶朝 -z 方向上升，原点在第一级踏步的前沿、地面高度、宽度中点。
import * as THREE from 'three';
import { Bag, box } from './util.js';
import { DIM } from '../stage.js';

/** 一跑直台阶：n 级，踏面 tread，踢面 riser，宽 width。每一级是实心的（从地面砌上去）。 */
export function stairs({ n = 5, tread = DIM.tread, riser = DIM.riser, width = 3, mat = 'paving' } = {}) {
  const bag = new Bag();
  for (let i = 0; i < n; i++) bag.add(mat, box(width, (i + 1) * riser, tread).translate(0, 0, -(i + 0.5) * tread));
  return bag;
}

/**
 * 台基：w × d、高 h 的实心台子，原点在底面中心；steps 是若干跑台阶，每跑 { side: 'front' | 'back' | 'left' | 'right', width, at（沿那条边的偏移）, n }，
 * 级数缺省按 h / riser 取整，踢面会微调到正好走到台面。
 */
export function podium({ w = 8, d = 8, h = 0.6, steps = [], tread = DIM.tread, riser = DIM.riser, mat = 'paving' } = {}) {
  const bag = new Bag();
  bag.add(mat, box(w, h, d));
  for (const s of steps) {
    const n = s.n ?? Math.max(1, Math.round(h / riser)), run = stairs({ n, tread: s.tread ?? tread, riser: h / n, width: s.width ?? 3, mat });
    const at = s.at ?? 0, L = n * (s.tread ?? tread);
    const [x, z, a] = { front: [at, d / 2 + L, 0], back: [at, -d / 2 - L, 180], right: [w / 2 + L, at, 90], left: [-w / 2 - L, at, -90] }[s.side || 'front'];
    bag.addBag(run, new THREE.Matrix4().makeRotationY(a * Math.PI / 180).premultiply(new THREE.Matrix4().makeTranslation(x, 0, z)));
  }
  return bag;
}
