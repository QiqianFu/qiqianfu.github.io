// 图一（山谷全景）的一套远景树形原型：比 flora.js 的缺省 FLORA_SET 多得多的形状变化，烘成一张替身图集（flora.bakeTrees）。
// 只在 valley 用；flora.js、parts/gnarled.js 只读，这里 import 它们的几何生成函数再拼装、裁剪。
//
// 为什么要这一套：用户嫌"树木分布太均匀，形状太一致"。缺省那套 8 种针叶都是饱满的塔形，远看一模一样；阔叶是一团团圆球。
// 真实的山地针叶林里：老树高大、树冠参差，有枯梢、断头、双头（烛台形）、歪的、稀疏病弱的；小树成群；夹着树冠平展的松。
// 阔叶树有圆冠、伞形、瘦高的柱形（杨、桦一类）、偏冠、多干成丛、疏散的。
//
// 接口：
//   valleyAtlas(renderer)   烘图集（同一页面只烘一次），返回 flora.bakeTrees 的结果 { texA, texB, tiles, names, bytes }，
//                            tiles[名字] 和 bakeFlora 的一样（height、halfW 等），直接交给 flora.impostors。
//   TREES                   按用途分好的原型名单（plants.js 按这个挑）：
//     conTall 普通的高针叶；conOld 老树（宽、参差、枯梢、断头、烛台、歪、稀）；conYoung 小树和小树群；conNarrow 瘦高的；
//     pine 平顶 / 云片状的松（含 gnarled.js 的远景老松）；
//     cloud 大团的云朵 / 西兰花树冠（含两三团连成一片的）；brRound 圆冠；brWide 伞形 / 宽展；brColumn 柱形（瘦高）；brClump 偏冠、多干成丛；brOpen 疏散；brSmall 小树；shrub 灌木
//   CONE                    哪些原型是"锥形"（投影替身用锥体、拾取按三角形）——其余按椭圆树冠算
// 原型的坐标：米，树根在原点，y 向上；烘的时候从 +z 方向正交看。
import * as THREE from 'three';
import { coniferGeometry, broadleafGeometry, growTree, broadTreeSpec, bakeTrees, sprayAtlas } from '../flora.js';

const TAU = Math.PI * 2;
import { gnarledProtos } from '../parts/gnarled.js';
import { rng } from '../stage.js';

const BARK = [0.5, 0.75, 0, 0], DEAD = [0.62, 0.7, 0, 0];   // fdata：[亮度, 遮蔽, 色相, 是不是叶]；枯枝略亮（灰白的枯梢）

// ---------------------------------------------------------------- 几何的拼装工具（position / normal / fdata 三个属性，非索引）
function merge(list) {
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), D = new Float32Array(n * 4);
  let o = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); D.set(g.attributes.fdata.array, o * 4);
    o += c; g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('fdata', new THREE.BufferAttribute(D, 4));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
/** 一段收分的圆管（枯梢、断枝），带 fdata。 */
function tube(p0, p1, r0, r1, fd = BARK, sides = 5) {
  const P = [], N = [], D = [];
  const ax = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
  const e1 = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(ax, e1);
  const ring = (p, r, k) => { const a = k / sides * Math.PI * 2, n = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); return [[p[0] + n.x * r, p[1] + n.y * r, p[2] + n.z * r], [n.x, n.y, n.z]]; };
  for (let k = 0; k < sides; k++) {
    const [a, na] = ring(p0, r0, k), [b, nb] = ring(p0, r0, k + 1), [c, nc] = ring(p1, r1, k), [d, nd] = ring(p1, r1, k + 1);
    for (const [p, nn] of [[a, na], [b, nb], [d, nd], [a, na], [d, nd], [c, nc]]) { P.push(...p); N.push(...nn); D.push(...fd); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('fdata', new THREE.Float32BufferAttribute(D, 4));
  return g;
}
/** 去掉高于 ymax 的三角形（断头）。 */
function clip(g, ymax) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, d = g.attributes.fdata.array, keep = [];
  for (let t = 0; t < p.length / 9; t++) if (Math.max(p[t * 9 + 1], p[t * 9 + 4], p[t * 9 + 7]) <= ymax) keep.push(t);
  const P = new Float32Array(keep.length * 9), N = new Float32Array(keep.length * 9), D = new Float32Array(keep.length * 12);
  keep.forEach((t, i) => { P.set(p.subarray(t * 9, t * 9 + 9), i * 9); N.set(n.subarray(t * 9, t * 9 + 9), i * 9); D.set(d.subarray(t * 12, t * 12 + 12), i * 12); });
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('fdata', new THREE.BufferAttribute(D, 4));
  g.dispose();
  return o;
}
const at = (g, x, z = 0, rot = 0) => { if (rot) g.rotateZ(rot); g.translate(x, 0, z); return g; };
/** 交给 bakeTrees 的一项：没有叶片面片，树形全在 geo 里。 */
function item(name, geo, cell) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  return { name, cell, tree: { geo, cards: [], height: bb.max.y, halfW: Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)) } };
}
const TALL = [256, 512], SQ = [256, 256], NARROW = [128, 256];

// ---------------------------------------------------------------- 针叶
const con = (o) => coniferGeometry({ detail: 1, ...o });
/** 枯梢：冠只到 crown × H，上面一截光秃的灰白主干，再横出几根短的枯枝。 */
function snag(seed, H, crown, o = {}) {
  const R = rng(seed + 77), g = con({ seed, height: H * crown, ...o }), top = H * crown, parts = [g, tube([0, top * 0.8, 0], [0.15 * (R() - 0.5) * H * 0.1, H, 0], H * 0.008, H * 0.002, DEAD)];
  for (let i = 0; i < 5; i++) {
    const y = top * 0.92 + (H - top) * 0.75 * (i / 5) + R() * 0.5, a = R() * Math.PI * 2, L = H * (0.035 + 0.05 * R()) * (1 - i / 7);
    parts.push(tube([0, y, 0], [Math.cos(a) * L, y - L * (0.2 + 0.4 * R()), Math.sin(a) * L], H * 0.0035, H * 0.0012, DEAD, 3));
  }
  return merge(parts);
}
/** 断头 / 烛台：主冠在 cut × H 处断掉，侧枝翻上来长出 2–3 个小树梢。 */
function candelabra(seed, H, cut, tops, o = {}) {
  const R = rng(seed + 91), parts = [clip(con({ seed, height: H, ...o }), H * cut)];
  for (let i = 0; i < tops; i++) {
    const dx = (i - (tops - 1) / 2) * H * 0.09 + (R() - 0.5) * H * 0.03, h = H * (0.26 + 0.14 * R());
    parts.push(at(con({ seed: seed * 7 + i, height: h, spread: 0.2, base: 0.05, ragged: 0.45, sparse: 0.12 }), dx, (R() - 0.5) * H * 0.05).translate(0, H * cut - h * 0.35, 0));
    parts.push(tube([0, H * cut * 0.92, 0], [dx, H * cut - h * 0.3, 0], H * 0.006, H * 0.004));
  }
  return merge(parts);
}
/** 几棵挤在一起的树：[[dx, dz, 高度比例, 种子增量, 额外参数]…]。 */
const group = (seed, H, list, make) => merge(list.map(([dx, dz, k, ds, o]) => at(make(seed + ds, H * k, o || {}), dx * H, dz * H)));

function conifers() {
  return [
    // 普通的高针叶：瘦、中、略胖，参差程度不同
    item('sprA', con({ seed: 501, height: 30, spread: 0.17, base: 0.10, ragged: 0.45, sparse: 0.1 }), TALL),
    item('sprB', con({ seed: 502, height: 28, spread: 0.21, base: 0.06, ragged: 0.55, sparse: 0.14, lean: 0.02, taper: 0.8 }), TALL),
    item('firA', con({ seed: 503, height: 30, spread: 0.15, base: 0.12, droop: 0.4, ragged: 0.3, taper: 0.75, perWhorl: 6 }), TALL),
    item('column', con({ seed: 504, height: 32, spread: 0.11, base: 0.08, droop: 0.7, ragged: 0.6, sparse: 0.18, taper: 0.6, gap: 0.85 }), TALL),   // 亚高山冷杉：很瘦的尖塔
    // 老树：宽、参差、缺枝、枝下高
    item('oldA', con({ seed: 505, height: 38, spread: 0.24, base: 0.28, ragged: 0.75, sparse: 0.32, gap: 1.2, droop: 1.2, taper: 0.7 }), TALL),
    item('oldB', con({ seed: 506, height: 36, spread: 0.27, base: 0.22, ragged: 0.8, sparse: 0.25, gap: 1.1, droop: 1.0, taper: 0.65, lean: 0.03 }), TALL),
    item('snagA', snag(507, 36, 0.78, { spread: 0.2, base: 0.18, ragged: 0.6, sparse: 0.22 }), TALL),                  // 枯梢
    item('snagB', snag(508, 32, 0.62, { spread: 0.23, base: 0.12, ragged: 0.7, sparse: 0.3, droop: 1.2 }), TALL),
    item('candel', candelabra(509, 34, 0.7, 3, { spread: 0.24, base: 0.2, ragged: 0.6, sparse: 0.2 }), TALL),           // 断头后翻上来几个梢
    item('broken', candelabra(510, 30, 0.8, 1, { spread: 0.22, base: 0.15, ragged: 0.55, sparse: 0.18 }), TALL),
    item('lean', con({ seed: 511, height: 30, spread: 0.18, base: 0.15, ragged: 0.55, sparse: 0.2, lean: 0.09 }), TALL),
    item('sickly', con({ seed: 512, height: 28, spread: 0.15, base: 0.25, ragged: 0.85, sparse: 0.45, gap: 1.3, droop: 0.9 }), TALL),   // 稀疏、病弱
    // 两棵挤在一起（一高一矮）、小树群
    item('pair', group(513, 30, [[-0.06, 0, 1, 0, { spread: 0.17, ragged: 0.5, sparse: 0.15 }], [0.08, 0.05, 0.68, 3, { spread: 0.2, ragged: 0.4 }]],
      (s, h, o) => con({ seed: s, height: h, base: 0.1, ...o })), TALL),
    item('youngA', con({ seed: 514, height: 12, spread: 0.27, base: 0.04, ragged: 0.4, gap: 0.55, taper: 0.95 }), TALL),
    item('youngGrp', group(515, 14, [[0, 0, 1, 0], [-0.32, 0.1, 0.72, 1], [0.3, -0.15, 0.62, 2], [0.15, 0.25, 0.45, 3], [-0.15, -0.2, 0.5, 4]],
      (s, h) => con({ seed: s, height: h, spread: 0.24, base: 0.05, ragged: 0.4, gap: 0.55 })), SQ),
    item('thicket', group(516, 18, [[0, 0, 1, 0], [-0.22, 0.1, 0.85, 1], [0.24, -0.1, 0.78, 2], [-0.45, -0.1, 0.55, 3], [0.46, 0.12, 0.6, 4], [0.05, 0.3, 0.5, 5]],
      (s, h) => con({ seed: s, height: h, spread: 0.18, base: 0.08, ragged: 0.45, sparse: 0.12 })), SQ),
  ];
}

// ---------------------------------------------------------------- 大团的"云朵"树冠（参考图两侧山坡的主体）
/** 一团西兰花 / 云朵状的大树冠：n 个圆球形的小冠（各有自己的枝）围着中心挤在一起，冠顶起伏、冠缘一团一团地鼓出来。
 *  H 树高；W 冠幅 / H；flat：冠的上下厚度（< 1 扁）；lift：小冠坐得多高（枝下高 / H）。 */
function cloud(seed, H, W, n, { flat = 0.8, lift = 0.26, lobe = 0.42 } = {}) {
  const R = rng(seed + 333), parts = [brd({ seed, height: H, spread: W * 0.32, trunk: lift, lobes: 9, oval: flat, clump: 0.75, open: 1.0 })];
  n = Math.round(n * 1.8);                                      // 小冠多而小：冠面一团团的起伏更碎，远看是蓬松的而不是光溜的球
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R() * 0.7, rr = H * W * (0.12 + 0.32 * Math.sqrt(R())), h = H * (0.6 + 0.35 * R()) * (1 - 0.25 * rr / (H * W * 0.44));
    parts.push(at(brd({ seed: seed * 13 + i, height: h, spread: lobe * (0.38 + 0.1 * R()), trunk: lift + 0.12 * R(), lobes: 5 + Math.floor(R() * 4), oval: flat * (0.8 + 0.35 * R()), clump: 0.85, open: 1.15 }),
      Math.cos(a) * rr, Math.sin(a) * rr));
  }
  return merge(parts);
}

/** 用小枝面片长出来的大团树冠（flora.growTree）：七八根大枝从低处的分叉撑开成一个宽的穹顶，梢头密密地挂叶片，
 *  冠面是细碎的叶簇——远看是"蓬松的一团"，比几何小球拼的冠多了高频的明暗。W 冠幅 / 树高，lush 叶的多少。 */
function cardCloud(h, seed, W = 0.8, lush = 2.6) {
  const R = rng(seed + 90), fork = [(R() - 0.5) * 0.08 * h, h * 0.24, (R() - 0.5) * 0.08 * h];
  const limbs = [{ pts: [[0, -0.4, 0], [fork[0] * 0.5, h * 0.12, fork[2] * 0.5], fork], r: [h * 0.03, h * 0.025, h * 0.02], gnarl: 0.03 }];
  const n = 7 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * 0.6, rr = h * W * (0.16 + 0.3 * R()), yy = h * (0.5 + 0.32 * R()) * (1 - 0.3 * rr / (h * W * 0.46)) + h * 0.12;
    limbs.push({ pts: [fork, [fork[0] + Math.cos(a) * rr * 0.55, (fork[1] + yy) / 2, fork[2] + Math.sin(a) * rr * 0.55], [fork[0] + Math.cos(a) * rr, yy, fork[2] + Math.sin(a) * rr]], r: [h * 0.014, h * 0.005], level: 1, gnarl: 0.06 });
  }
  return { seed, limbs, levels: [{ count: 0, len: [1, 1], angle: [0, 0] }, { n: 1.1, len: [h * 0.12, h * 0.22], angle: [0.5, 1.3], up: 0.2, gnarl: 0.45, from: 0.3, segs: 3 }, { count: 3, len: [h * 0.05, h * 0.1], angle: [0.5, 1.3], up: 0.25, gnarl: 0.4, from: 0.3, segs: 2 }],
    leaf: { tile: 'leaf', size: [h * 0.075, h * 0.11], per: Math.round(8 * lush), spread: h * 0.1, squash: 0.65, flat: 0.35, droop: 0.15 }, sides: 6, twigTubes: false, ringStep: 0.6 };
}

// ---------------------------------------------------------------- 阔叶、松、灌木
const brd = (o) => broadleafGeometry(o);
function broads(sp) {
  const card = (name, h, seed, lush) => { const t = growTree(broadTreeSpec(h, seed, lush)); return { name, cell: SQ, tree: t }; };
  return [
    item('roundA', brd({ seed: 601, height: 15, spread: 0.40, trunk: 0.2, lobes: 9, clump: 0.65 }), SQ),
    item('roundB', brd({ seed: 602, height: 14, spread: 0.44, trunk: 0.16, lobes: 11, clump: 0.55, open: 1.15 }), SQ),
    card('cardA', 12, 21, 2.4), card('cardB', 13, 23, 2.6),                                                                 // 用小枝面片长的，叶面质感不同
    item('umbA', brd({ seed: 603, height: 13, spread: 0.58, trunk: 0.42, lobes: 10, oval: 0.55, open: 1.35, clump: 0.6 }), SQ),   // 伞形、宽展
    item('openA', brd({ seed: 606, height: 15, spread: 0.42, trunk: 0.25, lobes: 6, open: 1.65, density: 0.6, clump: 0.6 }), SQ),   // 疏散、透光
    item('cloudA', cloud(701, 24, 0.85, 6), SQ),
    item('cloudB', cloud(702, 26, 0.75, 5, { flat: 0.95 }), SQ),
    item('cloudC', cloud(703, 22, 0.95, 7, { flat: 0.7, lift: 0.28 }), SQ),
    item('cloudE', cloud(705, 20, 1.0, 8, { flat: 0.75, lift: 0.24, lobe: 0.46 }), SQ),
    item('cloudF', merge([cloud(706, 25, 0.8, 5), at(cloud(707, 18, 0.8, 4, { flat: 0.75 }), 10, 2)]), SQ),            // 一大一小两团挨着
    item('cloudG', merge([cloud(708, 22, 0.8, 5), at(cloud(709, 26, 0.7, 5, { flat: 0.95 }), -9, -2), at(cloud(710, 16, 0.85, 4), 9, 3)]), SQ),   // 三团连成一片林冠
    { name: 'ccA', cell: SQ, tree: growTree(cardCloud(22, 31, 0.85)) },
    { name: 'ccB', cell: SQ, tree: growTree(cardCloud(25, 32, 0.75, 2.8)) },
    { name: 'ccC', cell: SQ, tree: growTree(cardCloud(20, 33, 0.95, 2.4)) },
    { name: 'ccD', cell: SQ, tree: growTree(cardCloud(24, 34, 0.8, 3.0)) },
    item('colA', brd({ seed: 608, height: 19, spread: 0.13, trunk: 0.1, lobes: 9, oval: 1.75, clump: 0.45 }), NARROW),        // 柱形：杨、山杨（秋天金黄）
    item('colB', group(609, 17, [[0, 0, 1, 0], [-0.13, 0.05, 0.8, 1], [0.14, -0.05, 0.66, 2]], (s, h) => brd({ seed: s, height: h, spread: 0.12, trunk: 0.12, lobes: 7, oval: 1.7, clump: 0.42 })), SQ),
    item('lopA', merge([brd({ seed: 610, height: 15, spread: 0.36, trunk: 0.22, lobes: 8 }), at(brd({ seed: 611, height: 10, spread: 0.4, trunk: 0.18, lobes: 6 }), 5.0, -1)]), SQ),   // 偏冠：一大一小两团
    item('lopB', merge([brd({ seed: 612, height: 14, spread: 0.3, trunk: 0.2, lobes: 7, oval: 1.2 }), at(brd({ seed: 613, height: 11, spread: 0.36, trunk: 0.3, lobes: 6, oval: 0.8 }), -4.5, 1)]), SQ),
    item('clumpA', group(614, 12, [[0, 0, 1, 0], [-0.42, 0.1, 0.75, 1], [0.4, -0.1, 0.82, 2], [0.1, 0.3, 0.55, 3]], (s, h) => brd({ seed: s, height: h, spread: 0.36, trunk: 0.15, lobes: 6, clump: 0.5 })), SQ),   // 多干成丛
    item('clumpB', group(615, 10, [[0, 0, 1, 0], [-0.5, 0, 0.6, 1], [0.45, 0.1, 0.7, 2], [0.9, -0.1, 0.45, 3], [-0.9, 0.1, 0.4, 4]], (s, h) => brd({ seed: s, height: h, spread: 0.34, trunk: 0.12, lobes: 5, clump: 0.45, oval: 1.1 })), SQ),
    item('smallA', brd({ seed: 616, height: 8, spread: 0.42, trunk: 0.15, lobes: 6, clump: 0.45 }), SQ),
    item('smallB', brd({ seed: 617, height: 9, spread: 0.3, trunk: 0.2, lobes: 6, clump: 0.45, oval: 1.3, open: 1.2 }), SQ),
    item('shrubA', brd({ seed: 619, height: 4.5, spread: 0.65, trunk: 0.05, lobes: 6, clump: 0.42, oval: 0.85 }), SQ),
    item('shrubB', group(620, 4, [[0, 0, 1, 0], [-0.6, 0.1, 0.7, 1], [0.6, -0.1, 0.8, 2]], (s, h) => brd({ seed: s, height: h, spread: 0.55, trunk: 0.05, lobes: 5, clump: 0.38, oval: 0.8 })), SQ),
    item('juniper', con({ seed: 622, height: 6, spread: 0.36, base: 0.03, gap: 0.45, ragged: 0.55, taper: 0.7, droop: 0.5, sparse: 0.1 }), SQ),
    // 松：光杆上去、冠平而成块（远看是一片片的），和针叶塔形放在一起，林冠线才参差
    item('pineA', merge([tube([0, -0.3, 0], [0.4, 9, 0], 0.3, 0.17, BARK, 6), at(brd({ seed: 624, height: 20, spread: 0.2, trunk: 0.42, lobes: 9, oval: 0.85, open: 1.25, clump: 0.55, density: 0.85 }), 0.4)]), SQ),   // 欧洲赤松一类：光杆、冠高而不规则
    ...gnarledProtos(3, { h: 11, seed: 60 }).map((p, i) => ({ name: 'gnarl' + (i + 1), tree: p.tree, cell: SQ })),
  ];
}

export const TREES = {
  conTall: ['sprA', 'sprB', 'firA', 'pair', 'sprA', 'sprB'],
  conNarrow: ['column', 'firA'],
  conOld: ['oldA', 'oldB', 'snagA', 'snagB', 'candel', 'broken', 'lean', 'sickly'],
  conYoung: ['youngA', 'youngGrp', 'thicket'],
  pine: ['pineA', 'gnarl1', 'gnarl2', 'gnarl3'],
  brRound: ['roundA', 'roundB', 'cardA', 'cardB'],
  brWide: ['umbA', 'openA', 'cloudC', 'cloudE'],
  cloud: ['ccA', 'ccB', 'ccC', 'ccD', 'ccA', 'ccB', 'ccC', 'ccD', 'cloudF', 'cloudG', 'cloudA', 'cloudE'],   // 大团的云朵树冠（两侧山坡、建筑周围的主体）
  brColumn: ['colA', 'colB', 'openA'],
  brClump: ['lopA', 'lopB', 'clumpA', 'clumpB'],
  brSmall: ['smallA', 'smallB'],
  shrub: ['shrubA', 'shrubB', 'juniper'],
};
export const CONE = new Set(['sprA', 'sprB', 'firA', 'column', 'oldA', 'oldB', 'snagA', 'snagB', 'candel', 'broken', 'lean', 'sickly', 'pair', 'youngA', 'youngGrp', 'thicket', 'juniper']);

let cached = null;
export function valleyAtlas(renderer) {
  if (cached) return cached;
  const sp = sprayAtlas(renderer);
  const items = [...conifers(), ...broads(sp)];
  // 高的格子排在前面（一行 8 个 256 × 512），其余 256 × 256 / 128 × 256 往后排
  items.sort((a, b) => b.cell[1] - a.cell[1]);
  cached = bakeTrees(renderer, sp, items);
  for (const it of items) it.tree.geo.dispose();
  return cached;
}
