// 桥：单孔石拱桥（B10 一类）和多孔拱桥 / 桥廊（B4 一类）。返回 Bag（'stone'）。
// 局部坐标：桥沿 x 方向，原点在桥面中线、拱脚高度（单孔桥）或底边（多孔桥）的中点；桥宽沿 z；y 向上。
import * as THREE from 'three';
import { Bag, box } from './util.js';
import { notchedOutline, extrude, archCurve } from './arch.js';
import { DIM } from '../stage.js';
import { railPanel } from './facade.js';

/**
 * 单孔石拱桥。span：拱跨；rise：拱高（缺省半圆）；kind：拱形；length：桥身总长（含两端的桥台）；width：桥宽；
 * deck：桥面比拱脚高多少（缺省 rise + 0.7）；footing：拱脚以下桥台往下埋多深；curb：桥面两侧矮边的高度（0 = 无护栏，原著写的就是无护栏的窄石桥）。
 * archX：拱洞中心沿桥长偏离桥中心多少（缺省 0 = 居中）。
 * 原点：拱脚高度、桥中心。
 */
export function archBridge({ span = 8, rise = null, kind = 'round', length = null, width = 2.4, deck = null, footing = 3, curb = 0.25, archX = 0 } = {}) {
  const r = rise ?? span / 2, top = deck ?? r + 0.7, L = length ?? span + 6;
  const bag = new Bag();
  const outline = notchedOutline({ width: L, bottom: -footing, top, openings: [{ x: archX, w: span, spring: 0, rise: r, kind }] });
  bag.add('stone', extrude(outline, width));
  if (curb > 0) for (const s of [-1, 1]) bag.add('stone', box(L, curb, 0.25).translate(0, top, s * (width / 2 - 0.125)));
  return bag;
}

/**
 * 多孔拱桥 / 桥廊（高架）。n 个拱，bay 开间，pier 墩宽，spring 拱脚高（从底边算），rise 拱高，kind 拱形，width 桥宽，
 * deckThick：拱顶以上的厚度；rail：两侧护墙高（缺省 DIM.rail）；below：底边以下再延伸的深度（插进地形里）；
 * gallery：桥面上加一道有顶的拱廊的高度（0 = 不加；B4 的"廊顶是一串葱形拱"以后细化）。
 * 以下几项缺省都不起作用（图一的桥不受影响）：
 * tint：桥身（'stone'）的顶点色；canopy：廊顶上每一开间加一道横跨桥宽的弓形小筒拱（拱高，米）——两端朝外是一排"︵︵︵"的弧形山花，
 *   图二 B4 蓝灰色多拱廊的样子；canopyKey / canopyTint：它的材质键和顶点色。
 * 原点：底边中点。
 */
export function arcadeBridge({ n = 5, bay = 5, pier = 1.2, spring = 4, rise = null, kind = 'round', width = 4, deckThick = 0.8, rail = DIM.rail, below = 6, gallery = 0, galleryKind = 'ogee', railSheet = false, galleryKey = 'stone', galleryRoof = 'roof', cornice = 0,
  tint = null, canopy = 0, canopyKey = 'roof', canopyTint = null } = {}) {
  const w = bay - pier, r = rise ?? (kind === 'round' ? w / 2 : w * 0.8);
  const L = n * bay + pier, top = spring + r + deckThick;
  const ops = [];
  for (let i = 0; i < n; i++) ops.push({ x: (i - (n - 1) / 2) * bay, w, spring, rise: r, kind });
  const bag = new Bag();
  // 洞口一直通到底边 -below（墩子插进地形里），拱脚仍在 spring
  bag.add('stone', extrude(notchedOutline({ width: L, bottom: -below, top, openings: ops }), width), null, tint);
  // 护栏：缺省是实心的矮墙；railSheet = true 换成带 alpha 的栏杆薄片（要配 skin.js 的材质）
  if (rail > 0) for (const s of [-1, 1]) {
    if (railSheet) bag.add('rail', railPanel(-L / 2, L / 2, top, s * (width / 2 - 0.08), rail));
    else bag.add('stone', box(L, rail, 0.2).translate(0, top, s * (width / 2 - 0.1)));
  }
  // cornice > 0：桥面边上一道挑出的压条（一条亮线）
  if (cornice > 0) bag.add('stone', box(L + 0.2, cornice, width + 0.5).translate(0, top - cornice, 0), null, [1.08, 1.08, 1.08]);
  if (gallery > 0) {
    // 有顶的廊：两排细墩 + 平顶（白模阶段只给体量）
    const g2 = notchedOutline({ width: L, bottom: 0, top: gallery, openings: ops.map((o) => ({ ...o, w: bay * 0.78, spring: gallery * 0.55, rise: gallery * 0.35, kind: galleryKind })) });
    for (const s of [-1, 1]) bag.add(galleryKey, extrude(g2, 0.3), new THREE.Matrix4().makeTranslation(0, top, s * (width / 2 - 0.15)));
    bag.add(galleryRoof, box(L + 0.6, 0.35, width + 0.8).translate(0, top + gallery, 0));
    if (canopy > 0) {
      // 每开间一道弓形薄壳（外弧 - 内弧的月牙沿桥宽挤出），坐在平顶上
      const s = bay * 0.96, outer = archCurve('segment', s, canopy, 8), inner = archCurve('segment', s - 0.5, canopy - 0.22, 8).reverse();
      const shell = extrude([...outer, ...inner], width + 1.2);
      for (let i = 0; i < n; i++) bag.add(canopyKey, shell.clone().translate((i - (n - 1) / 2) * bay, top + gallery + 0.3, 0), null, canopyTint);
    }
  }
  return bag;
}

/**
 * 细长的单孔石拱桥（图一 B10 一类）：桥面本身就是一道很平的弧，拱顶处很薄、两头的拱脚处厚，没有护栏。
 * span：跨度；rise：桥面中点比两头高多少；crown：拱顶处的厚度；haunch：两头拱脚处的厚度；width：桥宽；
 * abut：两头各再往外伸多长的桥台（插进岩体）。原点：两头桥面的高度、桥的中点；桥沿 x。返回 Bag（'stone'）。
 */
export function leafBridge({ span = 30, rise = 2.2, crown = 0.7, haunch = 3.2, width = 2.6, abut = 5, n = 16 } = {}) {
  const h = span / 2, top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 - 1, k = 1 - t * t;
    top.push([t * h, rise * k]);
    bot.push([t * h, rise - crown - (rise - crown + haunch) * (1 - Math.sqrt(Math.max(0, k))) ]);
  }
  const outline = [[-h - abut, 0], ...top, [h + abut, 0], [h + abut, -haunch - 2], [h, -haunch - 2], ...bot.reverse(), [-h, -haunch - 2], [-h - abut, -haunch - 2]];
  return new Bag().add('stone', extrude(outline, width));
}
