// 细柱与束柱。原点在柱础底面中心，y 向上。返回 Bag（'stone'）。
// 比例按调研：直径约 0.25 m，高径比 1:15 – 1:20；柱础是坐在方墩上的圆盘；柱头向外张开（以后由做细节的人换成叶形）。
import { Bag, box, cyl } from './util.js';
import { DIM } from '../stage.js';

/**
 * 一根细柱。h：总高（方墩底到柱头顶）；r：柱身半径；plinth：方墩高；capital：柱头高；flare：柱头顶的半径倍数。
 */
export function column({ h = DIM.columnH, r = DIM.column / 2, plinth = 0.45, capital = 0.45, flare = 2.0, sides = 8 } = {}) {
  const bag = new Bag();
  bag.add('stone', box(r * 3.2, plinth, r * 3.2));
  bag.add('stone', cyl(r * 1.5, r * 1.7, 0.12, sides).translate(0, plinth, 0));
  bag.add('stone', cyl(r, r * 1.1, h - plinth - capital - 0.12, sides).translate(0, plinth + 0.12, 0));
  bag.add('stone', cyl(r * flare, r, capital, sides).translate(0, h - capital, 0));
  return bag;
}

/**
 * 束柱：n 根细柱身围成一圈（间距 gap），共用方墩和柱头。参数同 column。
 */
export function clusterColumn({ h = DIM.columnH, r = 0.07, n = 4, gap = 0.1, plinth = 0.5, capital = 0.5, sides = 6 } = {}) {
  const bag = new Bag(), R = r + gap;
  bag.add('stone', box(R * 2 + r * 3, plinth, R * 2 + r * 3));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 4;
    bag.add('stone', cyl(r, r, h - plinth - capital, sides).translate(Math.cos(a) * R, plinth, Math.sin(a) * R));
  }
  bag.add('stone', cyl(R + r * 2.2, R + r * 0.6, capital, sides + 2).translate(0, h - capital, 0));
  return bag;
}
