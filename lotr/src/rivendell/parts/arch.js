// 拱：拱线（半圆 / 尖拱 / 葱形拱）、开拱洞的墙、拱廊。
// 局部坐标：墙在 xy 平面里，宽度沿 x、原点在墙底边中点，厚度沿 z 居中（正面朝 +z）。单位米。
import * as THREE from 'three';
import { Bag } from './util.js';

/**
 * 拱线：从左拱脚 (-span/2, 0) 经拱顶 (0, rise) 到右拱脚 (span/2, 0) 的一串二维点 [[x, y], …]。
 * kind：'round' 半圆（rise ≠ span/2 时是半椭圆）；'pointed' 尖拱（两段圆弧，rise 须 ≥ span/2，否则按 span/2）；
 *       'ogee' 葱形拱（下段外凸、上段反曲，拱顶处收成尖）；'segment' 弓形拱（一段圆弧，rise < span/2 时比半圆扁，拱脚处不是竖直的）。n：每半边的段数。
 */
export function archCurve(kind, span, rise, n = 10) {
  const s = span / 2, left = [];
  if (kind === 'segment' && rise < s) {
    const R = (s * s + rise * rise) / (2 * rise), t0 = Math.asin(s / R);
    for (let i = 0; i <= n; i++) { const t = t0 * (1 - i / n); left.push([-R * Math.sin(t), R * Math.cos(t) + rise - R]); }
  } else if (kind === 'pointed') {
    const h = Math.max(rise, s * 1.001), d = (h * h - s * s) / span, r = d + s;   // 左半弧的圆心在 (d, 0)
    const a1 = Math.acos(-d / r);
    for (let i = 0; i <= n; i++) { const a = Math.PI + (a1 - Math.PI) * (i / n); left.push([d + r * Math.cos(a), r * Math.sin(a)]); }
  } else if (kind === 'ogee') {
    // 三次贝塞尔：(-s,0) → (-s,0.62h) → (0,0.42h) → (0,h)；终点切向竖直，形成反曲的尖
    const P = [[-s, 0], [-s, rise * 0.62], [-s * 0.02, rise * 0.42], [0, rise]];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      left.push([0, 1].map((k) => w[0] * P[0][k] + w[1] * P[1][k] + w[2] * P[2][k] + w[3] * P[3][k]));
    }
  } else {
    for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI / 2) * (i / n); left.push([s * Math.cos(a), rise * Math.sin(a)]); }
  }
  const right = left.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  return left.concat(right);
}

/**
 * 一个拱形洞口的闭合轮廓：底边在 sill，竖边到 spring，然后是拱。
 * o = { x: 中心, w: 宽, spring: 拱脚高, rise: 拱高, kind, sill: 洞底高（缺省 0） }。
 */
export function openingPath(o) {
  const { x = 0, w, spring, rise = w / 2, kind = 'round', sill = 0 } = o;
  const pts = [[x - w / 2, sill], [x - w / 2, spring]];
  for (const [ax, ay] of archCurve(kind, w, rise, 10).slice(1, -1)) pts.push([x + ax, spring + ay]);
  pts.push([x + w / 2, spring], [x + w / 2, sill]);
  return pts;
}

/**
 * 开拱洞的墙。width × height，厚 thick；openings 见 openingPath。
 * outline 可以替换外轮廓（[[x, y], …]，逆时针），用来做山墙、弧顶的端墙。
 * 返回 BufferGeometry（不是袋子，调用的人决定材质）。
 */
export function archWall({ width, height, thick = 0.6, openings = [], outline = null }) {
  const w = width / 2;
  const shape = new THREE.Shape((outline || [[-w, 0], [w, 0], [w, height], [-w, height]]).map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of openings) shape.holes.push(new THREE.Path(openingPath(o).map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -thick / 2);
  return g;
}

/**
 * 拱廊 / 拱桥的立面：n 个等宽的拱洞落到地上（墩子就是洞与洞之间的墙）。
 * bay：开间（中到中），pier：墩宽，spring：拱脚高，rise：拱高，kind：拱形，height：墙顶高，thick：厚。
 * 原点在立面底边中点。返回 BufferGeometry。
 */
export function arcadeWall({ n = 5, bay = 4, pier = 0.8, spring = 3, rise = null, kind = 'round', height = null, thick = 0.6, endPier = null, below = 0 }) {
  const w = bay - pier, r = rise ?? (kind === 'round' ? w / 2 : w * 0.8);
  const ep = endPier ?? pier;
  const width = n * bay - pier + 2 * ep, top = height ?? spring + r + 0.6;
  const openings = [];
  for (let i = 0; i < n; i++) openings.push({ x: (i - (n - 1) / 2) * bay, w, spring, rise: r, kind });
  return extrude(notchedOutline({ width, bottom: -below, top, openings }), thick);
}

/**
 * 从底边"挖"出拱洞的外轮廓（拱洞一直通到底边，所以不用 holes）：用于拱廊、拱桥、高架。
 * width：总宽；bottom / top：底、顶的高度；openings：[{ x, w, spring, rise, kind }]（从左到右，互不重叠）。
 */
export function notchedOutline({ width, bottom = 0, top, openings }) {
  const W = width / 2, pts = [[-W, bottom]];
  for (const o of [...openings].sort((a, b) => a.x - b.x)) {
    const path = openingPath({ ...o, sill: bottom });
    for (const p of path) pts.push(p);
  }
  pts.push([W, bottom], [W, top], [-W, top]);
  return pts;
}

/** 二维轮廓沿 z 挤出 thick（居中）。 */
export function extrude(outline, thick) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 6 });
  return g.translate(0, 0, -thick / 2);
}

/**
 * 拱廊（两道拱墙 + 顶板）。深 depth（沿 z），其余参数同 arcadeWall。返回 Bag：'stone'。
 * 用作有顶的廊、或者"桥廊"的一段。
 */
export function arcade(o) {
  const { depth = 4, thick = 0.5 } = o;
  const bag = new Bag();
  const wall = arcadeWall({ ...o, thick });
  const p = wall.boundingBox || (wall.computeBoundingBox(), wall.boundingBox);
  const width = p.max.x - p.min.x, top = p.max.y;
  bag.add('stone', wall, new THREE.Matrix4().makeTranslation(0, 0, depth / 2 - thick / 2));
  bag.add('stone', wall, new THREE.Matrix4().makeTranslation(0, 0, -depth / 2 + thick / 2));
  bag.add('stone', new THREE.BoxGeometry(width, 0.5, depth).translate(0, top + 0.25, 0));
  return bag;
}
