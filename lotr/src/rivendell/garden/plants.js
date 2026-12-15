// 图三的植被（近景）：
//   - 前景的虬曲老树（layout-plants.js 的 FORE_GNARLED，parts/gnarled.js 的近景档）：近乎黑的粗干从画面底伸到顶，略弯扭，
//     低处往左上分出粗枝，枝上稀疏的、逆光透亮的叶团；右上角另一棵画外的树伸进来一根深色大枝；
//   - 灌木：平台左前方那一大丛金黄的（FRONT）、石台墙脚一溜矮的（BED）、溪边的（BANK）：都是 gnarled.js 的小号老树——
//     几根弯扭的枝撑起一层层叶团，团与团之间是暗缝；外缘的叶团有垂下来的枝条（x-plants-hang.js 的 droopFrom）；
//   - 石台墙面上的藤（IVY，x-plants-hang.js 的 ivyCurtain）：从压顶边垂下来，一股股长短不一、成片成团；
//   - 石台前那棵小树（SMALL）：暗橄榄的薄冠、细的暗枝；
//   - 背景的树（LAYOUT.trees）：成团成簇地撒（团心高、团边矮，每团自己的冷暖明暗），伞松、阔叶、虬曲老松、细干小树几种原型；
//     DETAIL.nearTree 米以内三维，更远的烘成替身。
//   - 所有叶都加 parts/gnarled.js 的 goldenFoliage：受光面暖金、暗面偏冷，冠缘一圈逆光的金边；替身另有冠内自遮蔽（冠芯和下半暗：体积）。
// 导出 build(stage) → Group（name 'plants'）。子物体：'trees-far'（替身）、'cards-near'（背景近树的叶）、每个原型一个实例化的枝干、
//   'foreTree'（前景老树和小树的枝干）、'cards-fore'、'shrubs'（灌木的枝干）、'cards-shrub'（灌木、垂枝、藤）。
// 规则：背景的树不种在平台上、建筑占地上（LAYOUT.keepOut）、大石头旁、溪里；外形落进 CLEAR 框又比框里的东西近的不种。
// 依赖：layout.js（LAYOUT、CAM、SHOT）、layout-plants.js、layout-shot.js（A）、terrain.js（height、onPlatform，只读）、parts/frame.js、parts/gnarled.js、flora.js、x-plants-hang.js。
import * as THREE from 'three';
import { rng, mergeGeometries } from '../stage.js';
import { CAM, LAYOUT, SHOT } from './layout.js';
import { A } from './layout-shot.js';
import { TINTS, CLEAR, DETAIL, FRONT, BED, BANK, FORE_GNARLED, SMALL, IVY } from './layout-plants.js';
import { height, onPlatform } from './terrain.js';
import { project } from '../parts/frame.js';
import { gnarledTree, gnarledProtos, goldenFoliage } from '../parts/gnarled.js';
import { sprayAtlas, growTree, placeTree, leafCards, barkMaterial, bakeTrees, impostors, umbrellaPineSpec, broadTreeSpec } from '../flora.js';
import { ivyCurtain, droopFrom } from './x-plants-hang.js';

const tv = Math.tan(CAM.fov * Math.PI / 360), th = tv * CAM.aspect;
const gauss = (R) => Math.sqrt(-2 * Math.log(Math.max(1e-6, R()))) * Math.cos(Math.PI * 2 * R());
const streamD = (x, z) => {
  const p = LAYOUT.stream.points; let best = 1e9;
  for (let i = 0; i + 1 < p.length; i++) { const ex = p[i + 1][0] - p[i][0], ez = p[i + 1][2] - p[i][2]; let t = ((x - p[i][0]) * ex + (z - p[i][2]) * ez) / (ex * ex + ez * ez); t = Math.min(1, Math.max(0, t)); best = Math.min(best, Math.hypot(x - p[i][0] - ex * t, z - p[i][2] - ez * t) - LAYOUT.stream.width[i] / 2); }
  return best;
};
const T2 = (name, k = 1) => { const T = TINTS[name] || TINTS.olive; return [T[0].map((c) => c * k), T[1].map((c) => c * k)]; };

// ---------------------------------------------------------------- 原型
/** flora 的树规格换成更细的叶：面片边长乘 k、每个梢头的片数乘 m（参考图的树冠是细密的小叶簇，旧的大叶片远看是一块块的剪纸）。 */
const fine = (spec, k, m) => ({ ...spec, leaf: { ...spec.leaf, size: spec.leaf.size.map((x) => x * k), per: Math.round(spec.leaf.per * m) } });
/** 小号的老树做灌木：几根弯扭的枝从根部散开，一层层叶团（外壳是细叶，里面是密叶，团是实的），团间暗缝。h 高、w 冠半径（米）。 */
function shrubTree({ seed, base = [0, 0, 0], h = 1.5, w = 0.8, eye = null, tile = 'fine', far = false }) {
  return gnarledTree({ seed, base, h, r: Math.max(0.03, h * 0.035), twist: 0.85, forkAt: 0.12, limbs: 5, split: 3, low: 1, spread: w / h * 0.5, depth: 1, kids: [1, 2], ratio: [0.45, 0.65], flat: 0.55,
    eye, face: 0.45, twigs: 1, detail: far ? 'far' : 'near',
    pad: { r: Math.max(0.18, w * 0.36), th: 0.5, per: 44, size: 0.5, tile, core: 'puff', layers: 2, tiers: 0.7, along: 0.6, lift: 0.1 } });
}
/** 枝干纤细的小树（参考图左中那几棵，像日本枫）：细干、高处分枝，伞形的薄冠。 */
const mapleSpec = (seed, far) => ({ seed, h: 5, r: 0.09, twist: 0.6, forkAt: 0.5, limbs: 4, split: 3, low: 0, spread: 0.55, depth: 2, kids: [2, 2], ratio: [0.45, 0.6], flat: 0.85,
  detail: far ? 'far' : 'near', lush: 2.2, pad: { r: 0.85, th: 0.35, per: 34, size: 0.62, tile: 'leaf', layers: 1, tiers: 0.6, along: 0.5 } });
/** 背景近处的虬曲老松（层状云片）：近景档。 */
const gnarlSpec = (seed) => ({ seed, h: 10, r: 0.45, twist: 0.75, forkAt: 0.38, limbs: 4, split: 2, low: 2, spread: 0.32, ratio: [0.4, 0.55], depth: 1, kids: [2, 3], flat: 0.8,
  pad: { r: 1.5, th: 0.45, per: 34, size: 0.7, layers: 1, tiers: 0.9, along: 1.0, tile: 'leaf' } });

// ---------------------------------------------------------------- 背景的树：成团成簇地撒
function scatter(zones, seed0, protos) {
  const out = [];
  const ok = (x, z) => !(z > -2.5 || onPlatform(x, z) || LAYOUT.keepOut.some((q) => Math.hypot(x - q.x, z - q.z) < q.r)
    || LAYOUT.rocks.some((q) => Math.hypot(x - q.x, z - q.z) < q.r * 1.3) || streamD(x, z) < 0.8);
  zones.forEach((zone, zi) => {
    const R = rng(seed0 + zi * 13), mix = Object.entries(zone.mix), tot = mix.reduce((a, [, v]) => a + v, 0);
    // 树团：每团自己的高度倍数、冷暖、明暗
    const nC = Math.max(1, Math.round(zone.n / (zone.per ?? 7))), clusters = [];
    for (let k = 0; k < nC * 30 && clusters.length < nC; k++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * zone.r, x = zone.x + Math.cos(a) * r, z = zone.z + Math.sin(a) * r;
      if (!ok(x, z)) continue;
      clusters.push({ x, z, r: 1.5 + zone.r * (0.12 + 0.18 * R()), w: 0.5 + R(), hf: Math.exp(gauss(R) * 0.22), g: R() * 2 - 1, kk: 0.7 + 0.5 * R() });
    }
    if (!clusters.length) clusters.push({ x: zone.x, z: zone.z, r: zone.r * 0.4, w: 1, hf: 1, g: 0, kk: 1 });
    const wsum = clusters.reduce((a, c) => a + c.w, 0);
    let placed = 0;
    for (let k = 0; k < zone.n * 12 && placed < zone.n; k++) {
      const loose = R() < 0.12;
      let c = clusters[0], pick = R() * wsum;
      for (const cc of clusters) { pick -= cc.w; if (pick <= 0) { c = cc; break; } }
      let x, z, d = 1;
      if (zone.pts) { const q = zone.pts[k % zone.pts.length]; x = q[0]; z = q[1]; }
      else if (loose) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * zone.r; x = zone.x + Math.cos(a) * r; z = zone.z + Math.sin(a) * r; }
      else { const gx = gauss(R) * 0.5, gz = gauss(R) * 0.5; d = Math.hypot(gx, gz); x = c.x + gx * c.r; z = c.z + gz * c.r; }
      const hr = R(), cls = R(), pr = R(), wr = R(), tj = R(), rot = R() * Math.PI * 2, ph = R(), kb = R();
      if (zone.ok && !zone.ok(x, z)) continue;
      if (!ok(x, z)) continue;
      const y = height(x, z);
      let h = (zone.h[0] + hr * (zone.h[1] - zone.h[0])) * (loose || zone.pts ? 1 : c.hf * (1.15 - 0.3 * Math.min(1.5, d)));
      h *= cls < 0.15 ? 0.55 + 0.2 * R() : cls > 0.93 ? 1.25 + 0.2 * R() : 1;
      if (zone.hide && zone.hide(x, y, z, h)) continue;
      let pick2 = pr * tot, name = mix[0][0];
      for (const [nm, v] of mix) { pick2 -= v; if (pick2 <= 0) { name = nm; break; } }
      const [kind, tint] = name.split('_'), list = protos[kind], proto = list[Math.floor(wr * list.length) % list.length], s = h / proto.height;
      const mid = project(CAM, [x, y + h * 0.6, z]);
      if (mid[2] < 0.5) continue;
      const ru = proto.halfW * s / (mid[2] * 2 * th), rv = h * 0.4 / (mid[2] * 2 * tv);
      const mu = SHOT.truck / (mid[2] * 2 * th) + 0.14;
      if (mid[0] + ru < -mu || mid[0] - ru > 1 + mu || mid[1] - rv * 2 > 1.02) continue;
      if (CLEAR.some((cl, ci) => !(zone.skipClear || []).includes(ci) && mid[2] < cl[4] && mid[0] + ru > cl[0] && mid[0] - ru < cl[1] && mid[1] + rv > cl[2] && mid[1] - rv < cl[3])) continue;
      // 色：团的冷暖（偏金 / 偏绿）+ 每棵的明暗
      const g = Math.max(-1, Math.min(1, (loose ? 0 : c.g) + (tj - 0.5) * 0.6)), kk = (loose ? 1 : c.kk) * (0.85 + 0.3 * kb);
      const hue = [1 + 0.2 * g, 1 + 0.04 * g, 1 - 0.3 * g], T = TINTS[tint] || TINTS.olive, col = (v) => v.map((q, i) => q * kk * hue[i]);
      out.push({ kind, proto, x, y: y - 0.1, z, s, rot, tint: col(T[0]), tint2: col(T[1]), phase: ph, d: mid[2] });
      placed++;
    }
  });
  return out;
}

/** 溪面在画面上的一些采样点 [u, v, 深度]：溪边的树挡不挡水面用它判断。 */
const streamScreen = () => {
  const p = LAYOUT.stream.points, out = [];
  for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < 8; k++) {
    const t = k / 8, q = [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t, p[i][2] + (p[i + 1][2] - p[i][2]) * t];
    for (const s of [-0.35, 0, 0.35]) { const w = LAYOUT.stream.width[i] * s, dx = p[i + 1][2] - p[i][2], dz = -(p[i + 1][0] - p[i][0]), L = Math.hypot(dx, dz); out.push(project(CAM, [q[0] + dx / L * w, q[1], q[2] + dz / L * w])); }
  }
  return out.filter((q) => q[2] > 0.5 && q[0] > -0.05 && q[0] < 1.05 && q[1] < 1.05);
};
/** 溪边两岸的撒点区域（给 scatter 用）：沿溪离水边 off 米、深度在 BANK.depth 里；挡住水面的不种。 */
function bankZone(n, h, mix, sseed) {
  const R = rng(sseed), p = LAYOUT.stream.points, pts = [];
  for (let k = 0; k < n * 8; k++) {
    const i = Math.floor(R() * (p.length - 1)), t = R(), sg = R() < 0.5 ? -1 : 1, off = BANK.off[0] + R() * (BANK.off[1] - BANK.off[0]);
    const a = p[i], b = p[i + 1], dx = b[2] - a[2], dz = -(b[0] - a[0]), L = Math.hypot(dx, dz), w = LAYOUT.stream.width[i] / 2 + off;
    pts.push([a[0] + (b[0] - a[0]) * t + dx / L * w * sg, a[2] + (b[2] - a[2]) * t + dz / L * w * sg]);
  }
  const water = streamScreen();
  return { x: 0, z: 0, r: 0, n, h, mix, pts, skipClear: [6], per: 3,
    ok: (x, z) => { const d = project(CAM, [x, height(x, z), z])[2]; return d > BANK.depth[0] && d < BANK.depth[1]; },
    hide: (x, y, z, hh) => {
      const a = project(CAM, [x, y + hh, z]), b = project(CAM, [x, y, z]), ru = hh * 0.5 / (b[2] * 2 * th);
      return water.some((q) => q[2] > b[2] && q[0] > a[0] - ru && q[0] < a[0] + ru && q[1] > a[1] && q[1] < b[1] + 0.01);
    } };
}

/** 坐像石台的局部坐标 → 世界坐标 [x, z]，和它的几个量。 */
function terraceFrame() {
  const st = LAYOUT.statue, T = st.terrace, sp = st.pos, yaw = (CAM.yaw + st.rot) * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw);
  return { T, top: sp[1] - st.tiers.length * st.tierH, W: (lx, lz) => [sp[0] + lx * c + lz * s, sp[2] - lx * s + lz * c], fwd: [s, 0, c], left: [-c, 0, s] };
}
/** 石台墙脚的一溜矮灌木：位置同旧版（沿墙排），顶不高过画面的 BED.topV。 */
function bedPlants(R) {
  const { T, W } = terraceFrame(), out = [];
  for (let i = 0; i < BED.n; i++) {
    const f = (i + 0.2 + 0.6 * R()) / BED.n, lx = T.dx - T.w / 2 - BED.side + f * (T.w + 2 * BED.side), off = BED.off[0] + R() * (BED.off[1] - BED.off[0]);
    const w = BED.w[0] + R() * (BED.w[1] - BED.w[0]), [x, z] = W(lx, T.dz + T.d / 2 + 0.25 + off * 0.5 + w * 0.5), y = height(x, z);
    let h = BED.h[0] + R() * (BED.h[1] - BED.h[0]);
    const q = project(CAM, [x, y + h, z]);
    if (q[1] < BED.topV) { const y1 = A(q[0], BED.topV, q[2])[1]; h = Math.max(0.5, y1 - y); }
    out.push({ x, y: y - 0.04, z, w, h, seed: 950 + i * 11, tint: BED.tints[i % BED.tints.length], k: 0.75 + 0.25 * R() });
  }
  return out;
}

export function build(stage) {
  const g = new THREE.Group(); g.name = 'plants';
  const t0 = performance.now(), sp = sprayAtlas(stage.renderer), loop = SHOT.duration, eye = CAM.eye;
  const twig = barkMaterial(stage, { loop, wind: DETAIL.wind, color: [0.07, 0.06, 0.045] });
  // ---- 背景的树
  const protos = {
    pine: [1, 2, 3].map((i) => growTree(fine(umbrellaPineSpec(10, i, 1.2), 0.72, 1.4))),
    broadleaf: [1, 2, 3].map((i) => growTree(fine(broadTreeSpec(10, i, 1.2), 0.7, 1.45))),
    gnarl: [0, 1, 2].map((i) => gnarledTree(gnarlSpec(41 + i * 3))),
    maple: [0, 1].map((i) => gnarledTree(mapleSpec(61 + i * 5, false))),
    bush: [0, 1, 2, 3].map((i) => { const t = shrubTree({ seed: 70 + i * 3, h: 1.5, w: 0.8 }); t.cards.push(...droopFrom(t.pads, { seed: 80 + i, prob: 0.4, len: [1.2, 3.0], size: [0.12, 0.2], tile: 'fine' })); return t; }),
  };
  const near = [], tubes = new Map(), farList = [];
  const put = (it) => {
    const m = placeTree(it.proto, it, near);
    if (!tubes.has(it.proto)) tubes.set(it.proto, []);
    tubes.get(it.proto).push(m);
  };
  const trees = scatter(LAYOUT.trees, 301, protos), bushes = scatter(LAYOUT.bushes, 401, protos);
  const bank = [...scatter([bankZone(BANK.bushes, BANK.h, { bush_shrubGold: 0.45, bush_shrubLime: 0.3, bush_olive: 0.25 }, 501)], 511, protos),
    ...scatter([bankZone(BANK.trees, BANK.treeH, { maple_gold: 0.4, broadleaf_gold: 0.3, broadleaf_olive: 0.3 }, 521)], 531, protos)];
  // 瀑布边缘的金枫、坐像背后的树冠和水汽前的阴面小树。
  // 用树冠顶点定位，树根藏在陡坡和石台背后。沿用林地的枝叶实例。
  const crowns = [
    [0.564, -0.09, 32, 6.4, 'broadleaf', 'gold', 2.05],
    [0.566, 0.055, 27, 4.6, 'broadleaf', 'gold', 2.05],
    [0.376, 0.23, 31, 2.53, 'maple', 'gold', 1.7],
    [0.358, 0.12, 34, 4.6, 'gnarl', 'gold', 1.2],
    [0.491, 0.425, 15, 2.28, 'bush', 'ivyGold', 0.62],
    [0.523, 0.457, 14.8, 2.03, 'bush', 'ivy', 0.75],
    [0.542, 0.427, 15, 2.15, 'bush', 'ivyGold', 0.85],
  ];
  crowns.forEach(([u, v, depth, h, kind, tint, k], i) => {
    const [x, y, z] = A(u, v, depth), list = protos[kind], proto = list[i % list.length];
    const [one, two] = T2(tint, k);
    put({ proto, x, y: y - h, z, s: h / proto.height, rot: i * 2.4, tint: one, tint2: two, phase: i * 0.13 });
  });
  // 画外树荫从右侧横过铺地。枝梢放在人物影子的右面。
  for (const [i, proto] of protos.maple.entries()) {
    const [tint, tint2] = T2('olive');
    put({ proto, x: 11.55 + i * 1.22, y: 0, z: -7.2 - i * 1.65,
      s: 0.9, rot: i * 2.2, tint, tint2, phase: 0.6 * i });
  }
  const farTrees = trees.filter((it) => it.d >= DETAIL.nearTree);
  trees.filter((it) => it.d < DETAIL.nearTree).forEach(put); bushes.forEach(put); bank.forEach(put);
  for (const [proto, mats] of tubes) {
    const im = new THREE.InstancedMesh(proto.geo, twig, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true;
    im.castShadow = !protos.bush.includes(proto); im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  }
  if (farTrees.length) {
    const items = [
      ...[1, 2, 3].map((i) => ({ name: 'pine' + i, tree: growTree(fine(umbrellaPineSpec(10, i, 2.2), 0.6, 2.4)), cell: 512 })),
      ...[1, 2, 3].map((i) => ({ name: 'broad' + i, tree: growTree(fine(broadTreeSpec(10, i, 2.4), 0.55, 2.8)), cell: 512 })),
      ...gnarledProtos(3, { h: 10, seed: 41, prefix: 'gnarl', pad: { size: 0.5, per: 64 } }),
      ...[0, 1].map((i) => ({ name: 'maple' + (i + 1), tree: gnarledTree(mapleSpec(61 + i * 5, true)), cell: 512 })),
    ];
    const atlas = bakeTrees(stage.renderer, sp, items);
    items.forEach((it) => it.tree.geo.dispose());
    const names = { pine: 'pine', broadleaf: 'broad', gnarl: 'gnarl', maple: 'maple', bush: 'broad' };
    for (const it of farTrees) {
      const idx = protos[it.kind].indexOf(it.proto), tile = names[it.kind] + (idx + 1);
      farList.push({ x: it.x, y: it.y, z: it.z, h: it.proto.height * it.s, w: 0.9 + 0.25 * ((it.phase * 7.3) % 1), tile, tint: it.tint, tint2: it.tint2, shade: 0.35, flip: it.rot > Math.PI, phase: it.phase });
    }
    // 用同一套程序生成的树冠填满背阴岩壁，留出两道落水之间的亮隙。
    const ridge = [
      [0.706, -0.035, 27, 6.7, 'broad2', 'olive', 0.36],
      [0.68, 0.16, 28, 4.15, 'gnarl1', 'olive', 0.48],
      [0.667, 0.263, 23, 3.7, 'broad1', 'green', 0.51],


      [0.812, 0.45, 26.5, 2.9, 'broad3', 'olive', 0.47],
      [0.821, 0.33, 30.5, 4.3, 'broad1', 'green', 0.61],
      [0.813, 0.57, 26.5, 1.52, 'broad2', 'gold', 1.15],
      [0.856, 0.425, 32, 4.0, 'broad2', 'orange', 0.65],
      [0.527, 0.09, 29, 3.8, 'broad1', 'gold', 1.9],
      [0.573, -0.13, 32, 7.4, 'broad3', 'gold', 1.75],
      [0.246, 0.185, 54, 8.25, 'maple1', 'gold', 1.55],
      [0.184, 0.29, 44, 4.7, 'maple2', 'gold', 1.85],
    ];
    ridge.forEach(([u, v, d, h, tile, name, k], i) => {
      const [x, y, z] = A(u, v, d), [tint, tint2] = T2(name, k);
      farList.push({ x, y: y - h, z, h, w: 0.96, tile, tint, tint2, shade: 0.3, flip: !!(i % 2), phase: i * 0.23 });
    });
    const tf = goldenFoliage(impostors(stage, atlas, farList, { eye, loop, trans: DETAIL.farTrans, wind: 0.003 }), 'impostor', { glow: DETAIL.glow, self: DETAIL.self, warm: [1.1, 1.0, 0.8], cool: DETAIL.cool });
    tf.name = 'trees-far'; g.add(tf); g.userData.farAtlasBytes = atlas.bytes;
  }
  const cn = goldenFoliage(leafCards(stage, sp, near, { eye, loop, wind: DETAIL.wind, trans: DETAIL.trans }), 'cards', { glow: DETAIL.nearGlow, warm: [1.1, 1.0, 0.8], cool: DETAIL.cool });
  cn.name = 'cards-near'; g.add(cn);

  // ---- 前景的虬曲老树 + 石台前的小树
  const foreBark = barkMaterial(stage, { loop, wind: DETAIL.wind, color: [0.015, 0.012, 0.009] });
  const foreCards = [], foreGeos = [];
  FORE_GNARLED.forEach((t, i) => {
    const b = A(t.base[0], 1.0, t.base[1]), base = [b[0], height(b[0], b[2]), b[2]];
    const tr = gnarledTree({ ...t, base, via: (t.via || []).map((a) => A(...a)), fork: A(...t.fork), aims: t.aims.map((a) => A(...a)), lowAims: (t.lowAims || []).map((a) => A(...a)), eye });
    const [c1, c2] = T2(t.leaf), parts = [tr];
    // 从干上长出去的粗枝：当成一棵"干很短"的树，根在干上的锚点（藏在干里）
    for (const l of t.branches || []) parts.push(gnarledTree({ ...t, seed: l.seed, base: A(...l.from), via: [], fork: A(...l.fork), r: l.r, aims: l.aims.map((a) => A(...a)), lowAims: [], depth: l.depth ?? 1, split: Math.min(2, l.aims.length), eye }));
    for (const p of parts) { foreGeos.push(p.geo); for (const k of p.cards) foreCards.push({ ...k, tint: c1, tint2: c2, phase: 0.2 + i * 0.3 }); }
  });
  for (const t of SMALL) {
    const b = A(t.at[0], 1.0, t.at[1]), base = [b[0], height(b[0], b[2]), b[2]];
    const tr = gnarledTree({ seed: t.seed, base, h: t.h, r: 0.09, twist: 0.7, fork: A(t.at[0], 0.6, t.at[1]), aims: t.aims.map((a) => A(...a)), lowAims: [], depth: 2, kids: [1, 2], flat: 0.7, eye, face: 0.4,
      pad: { r: 0.53, th: 0.42, per: 53, size: 0.52, tile: 'leaf', layers: 1, tiers: 0.5, along: 0.5 } });
    foreGeos.push(tr.geo);
    const [c1, c2] = T2(t.tint);
    for (const k of tr.cards) foreCards.push({ ...k, tint: c1, tint2: c2, phase: 0.77 });
  }
  const trunk = new THREE.Mesh(mergeGeometries(foreGeos), foreBark); trunk.name = 'foreTree'; trunk.castShadow = true; trunk.receiveShadow = true; trunk.frustumCulled = false; g.add(trunk);
  const fc = goldenFoliage(leafCards(stage, sp, foreCards, { eye, loop, wind: DETAIL.wind * 1.5, trans: DETAIL.trans }), 'cards', { glow: DETAIL.foreGlow });
  fc.name = 'cards-fore'; g.add(fc);

  // ---- 灌木：前面那一大丛 + 石台墙脚 + 藤
  const R = rng(611), shrubCards = [], shrubGeos = [];
  const shrub = (pl, prob) => {
    const tr = shrubTree({ seed: pl.seed, base: [pl.x, pl.y, pl.z], h: pl.h, w: pl.w, eye });
    shrubGeos.push(tr.geo);
    const [c1, c2] = T2(pl.tint, pl.k ?? 1);
    for (const k of tr.cards) shrubCards.push({ ...k, tint: c1, tint2: c2, phase: R() });
    for (const k of droopFrom(tr.pads, { seed: pl.seed + 5, prob, len: [1.0, 2.6], size: [0.1, 0.17], tile: 'fine' })) shrubCards.push({ ...k, tint: c1, tint2: c2 });
  };
  FRONT.forEach(([u, d, h, w, seed, tint]) => {
    let [x, , z] = A(u - (d < 8 ? 0.006 : 0.009), 0.9, d);
    for (let k = 0; k < 40 && onPlatform(x, z); k++) x -= 0.05;
    shrub({ x, y: height(x, z) - 0.055, z, h, w, seed: 900 + seed * 7, tint, k: 0.92 + 0.16 * R() }, 0.3);
  });
  // 柱间低矮的秋灌木，打断后面石阶的直线。
  for (let i = 0; i < 6; i++) {
    const x = 8.7 + i * 0.68, z = -28.1 + 0.3 * Math.sin(i);
    shrub({ x, y: 1.1, z, h: 0.45 + 0.22 * (i % 3), w: 0.53, seed: 152 + i, tint: i % 2 ? 'olive' : 'shrubGold' }, 0.23);
  }
  bedPlants(R).forEach((pl) => shrub(pl, 0.5));
  // 藤：石台朝镜头的那面和左面，从压顶外沿垂下来
  const tf2 = terraceFrame(), { T } = tf2, ivyT = IVY.tints.map((n) => T2(n));
  const faces = {
    front: { a: tf2.W(T.dx - T.w / 2, T.dz + T.d / 2 + 0.2), b: tf2.W(T.dx + T.w / 2, T.dz + T.d / 2 + 0.2), out: tf2.fwd },
    left: { a: tf2.W(T.dx - T.w / 2 - 0.2, T.dz - T.d / 2), b: tf2.W(T.dx - T.w / 2 - 0.2, T.dz + T.d / 2), out: tf2.left },
  };
  IVY.faces.forEach((f, i) => {
    const F = faces[f], ya = tf2.top - 0.1, ga = height(F.a[0], F.a[1]);
    shrubCards.push(...ivyCurtain({ a: [F.a[0], ya, F.a[1]], b: [F.b[0], ya, F.b[1]], out: F.out, h: ya - ga },
      { seed: 717 + i * 9, cover: IVY.cover, drop: IVY.drop, strands: IVY.per, size: IVY.size, tile: 'fine', tints: ivyT, step: 0.1, per: 4, jitter: 1.0, cushion: 0.72 }));
  });
  const sw = new THREE.Mesh(mergeGeometries(shrubGeos), twig); sw.name = 'shrubs'; sw.castShadow = true; sw.receiveShadow = true; sw.frustumCulled = false; g.add(sw);
  const sc = goldenFoliage(leafCards(stage, sp, shrubCards, { eye, loop, wind: DETAIL.wind * 0.6, trans: DETAIL.shrubTrans, puff: 0.5 }), 'cards', { glow: DETAIL.shrubGlow });
  sc.name = 'cards-shrub'; g.add(sc);

  g.userData.counts = { trees: trees.length, farTrees: farList.length, bank: bank.length, cardsNear: near.length, foreCards: foreCards.length, shrubCards: shrubCards.length,
    foreTris: foreGeos.reduce((a, q) => a + (q.index ? q.index.count / 3 : 0), 0), shrubTris: shrubGeos.reduce((a, q) => a + (q.index ? q.index.count / 3 : 0), 0), ms: Math.round(performance.now() - t0) };
  return g;
}
