// 图二的植被：
//   - 左侧前景的几棵虬曲老松（layout-plants.js 的 FORE_GNARLED，19–33 米外）：parts/gnarled.js 的近景档——干经过布局给的点蜿蜒上来，
//     低处 Y 形分叉、大枝再多次分叉，枝梢平伸，一层层扁平的云片叶团；下面两棵更暗的是画面下部那层暗林；叶片投影、逆光透叶；
//   - 中景和远处的树（LAYOUT.trees，100–500 米）：老松（gnarled.js 的远景档）、阔叶树的原型先长成三维的，载入时烘成替身图集，每棵一张朝镜头的面片（flora.impostors）；
//   （岩脊上的草丛现在是 parts/tuft.js，归做地面的人；这里不再画旧的交叉面片草和矮灌木。）
//   - 叶子的"逆光金叶"着色：parts/gnarled.js 的 goldenFoliage（受光面偏金、暗面偏冷、树冠外缘一圈金边），替身和前景叶片都有。
// 导出 build(stage) → Group（name 'plants'）。子物体：'trees'（替身）、'foreTree'（枝干）、'fore-cards'（各含 body / edge）。
// 规则：不长在台基、峭壁、山路上；外形落进 CLEAR 的画面框、又比框里的建筑近的树不种；镜头一侧会挡住山路上的人的树压矮。
// 依赖：layout.js（LAYOUT、CAM、SHOT、CLEAR、FLOOR）、layout-plants.js（TINTS、DETAIL、FORE_GNARLED）、layout-shot.js（A）、terrain.js（height、ridgeSide）、parts/frame.js、parts/gnarled.js、flora.js。
import * as THREE from 'three';
import { rng, mergeGeometries } from '../stage.js';
import { CAM, LAYOUT, CLEAR, FLOOR, SHOT } from './layout.js';
import { TINTS, DETAIL, FORE_GNARLED } from './layout-plants.js';
import { A } from './layout-shot.js';
import { gnarledTree, gnarledProtos, goldenFoliage } from '../parts/gnarled.js';
import { height, ridgeSide } from './terrain.js';
import { project } from '../parts/frame.js';
import { sprayAtlas, growTree, leafCards, barkMaterial, bakeTrees, impostors, broadTreeSpec } from '../flora.js';

const tv = Math.tan(CAM.fov * Math.PI / 360), th = tv * CAM.aspect;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pads = LAYOUT.buildings.filter((b) => b.pad > 0);
// 山路在画面上的那条线（u → v），用来判断前景的树会不会挡住人
const ridgeScreen = LAYOUT.path.map((p) => project(CAM, p));
const ridgeV = (u) => {
  for (let i = 0; i + 1 < ridgeScreen.length; i++) { const [a, b] = [ridgeScreen[i], ridgeScreen[i + 1]]; if (u >= a[0] && u <= b[0]) return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); }
  return 2;
};

// 低频的值噪声（世界坐标，米）：树团在哪里密、哪里空
const hsh = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hsh(i, j, k), b = hsh(i + 1, j, k), c = hsh(i, j + 1, k), d = hsh(i + 1, j + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, z, k) => vnoise(x, z, k) * 0.6 + vnoise(x * 2.1, z * 2.1, k + 7) * 0.28 + vnoise(x * 4.3, z * 4.3, k + 13) * 0.12;
const gauss = (R) => Math.sqrt(-2 * Math.log(Math.max(1e-6, R()))) * Math.cos(Math.PI * 2 * R());

/**
 * 撒树：不是均匀随机，而是成团成簇（参考图里是密的树团、露出岩石和建筑的空隙、孤立高出来的大树，沿台地边缘和沟谷走）。
 *   1. 每个区先撒若干"树团"的中心：低频噪声低的地方不放（留出空地），坡度适中的地方（台沿、沟边）更容易放；
 *   2. 树按高斯分布围着团心长；团心的树高、团边的矮（树冠轮廓参差）；每团有自己的高度倍数和色相（偏金 / 偏绿）；
 *   3. 一成左右是散落的单棵；树高分三类：约两成矮的灌木状、多数中等、约 5% 高出一截的老树。
 * 其余规则照旧（不长在台基、峭壁、山路上；CLEAR 框；镜头一侧压矮）。
 */
function scatter(atlas, names) {
  const out = [], count = {};
  LAYOUT.trees.forEach((zone, zi) => {
    const R = rng(101 + zi * 17), mix = Object.entries(zone.mix), tot = mix.reduce((a, [, v]) => a + v, 0);
    const ok = (x, z) => {
      if (z > -12) return null;
      const y = height(x, z), sl = Math.hypot(height(x + 2, z) - y, height(x, z + 2) - y) / 2;
      if (sl > 1.7) return null;   // 峭壁上不长（岩台上能长）
      if (pads.some((p) => Math.hypot(x - p.pos[0], z - p.pos[2]) < p.pad + 1.5)) return null;
      if (Math.abs(ridgeSide(x, z)) < 4.5) return null;
      if (zone.maxU != null && project(CAM, [x, y, z])[0] > zone.maxU) return null;
      return { y, sl };
    };
    // 树团
    const nC = Math.max(2, Math.round(zone.n / (zone.per ?? 11))), clusters = [];
    for (let k = 0; k < nC * 30 && clusters.length < nC; k++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * zone.r, x = zone.x + Math.cos(a) * r, z = zone.z + Math.sin(a) * r * 1.3, q = ok(x, z);
      if (!q) continue;
      const dens = fbm(x / 70, z / 70, zi), edge = sstep(0.15, 0.7, q.sl);
      if (R() > (zone.even ? 1 : sstep(0.3, 0.62, dens)) * (0.55 + 0.45 * edge) + 0.08) continue;   // even：小块的区不留噪声空地
      const big = R();
      clusters.push({ x, z, r: (3 + Math.min(zone.r, 60) * (0.05 + 0.1 * R())) * (big < 0.2 ? 1.5 : 1), w: 0.5 + R() + (big < 0.2 ? 1 : 0),
        hf: Math.exp(gauss(R) * 0.22), gold: R() * 2 - 1, kk: 0.72 + 0.45 * R() });
    }
    if (!clusters.length) clusters.push({ x: zone.x, z: zone.z, r: zone.r * 0.3, w: 1, hf: 1, gold: 0, kk: 1 });
    const wsum = clusters.reduce((a, c) => a + c.w, 0);
    let placed = 0;
    for (let k = 0; k < zone.n * 10 && placed < zone.n; k++) {
      const loose = R() < 0.1;
      let c = clusters[0], pick = R() * wsum;
      for (const cc of clusters) { pick -= cc.w; if (pick <= 0) { c = cc; break; } }
      let x, z, d = 1;
      if (loose) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * zone.r; x = zone.x + Math.cos(a) * r; z = zone.z + Math.sin(a) * r * 1.3; }
      else { const gx = gauss(R) * 0.5, gz = gauss(R) * 0.5; d = Math.hypot(gx, gz); x = c.x + gx * c.r; z = c.z + gz * c.r * 1.15; }
      const q = ok(x, z);
      if (!q) continue;
      const y = q.y, hr = R(), cls = R(), pr = R(), wr = R(), tj = R();
      // 高度：区的范围 × 团的倍数 × 团心高团边矮 × 三类（灌木 / 中等 / 高出一截的老树）
      let h = (zone.h[0] + hr * (zone.h[1] - zone.h[0])) * (loose ? Math.exp(gauss(R) * 0.25) : c.hf * (1.18 - 0.3 * Math.min(1.5, d)));
      h *= cls < 0.2 ? 0.35 + 0.25 * R() : cls > 0.92 ? 1.3 + 0.35 * R() : 1;
      h = Math.min(h, zone.h[1] * 1.45);
      if (h < 2) continue;
      let pick2 = pr * tot, name = mix[0][0];
      for (const [nm, v] of mix) { pick2 -= v; if (pick2 <= 0) { name = nm; break; } }
      const [kind, tint] = name.split('_'), list = names[kind] || names.broadleaf, tile = list[Math.floor(wr * list.length) % list.length], T = atlas.tiles[tile];
      const top = project(CAM, [x, y + h, z]), base = project(CAM, [x, y, z]);
      // 外形在画面上的框落进 CLEAR、又比框里那栋楼近：不种
      const ru = T.halfW * h / T.height / (top[2] * 2 * th), v1 = top[1] + (base[1] - top[1]) * 0.75;
      if (CLEAR.some((cl) => top[2] < cl[4] && top[0] + ru > cl[0] && top[0] - ru < cl[1] && v1 > cl[2] && top[1] < cl[3])) continue;
      const rv = ridgeV(top[0]);
      if (top[2] < 58 && ridgeSide(x, z) > 0 && top[1] < rv + 0.02) {   // 镜头一侧（沟里）的树：压矮到不挡山路
        const want = rv + 0.03;
        if (base[1] <= want) continue;
        h *= (base[1] - want) / (base[1] - top[1]);
        if (h < 3) continue;
      }
      // 色：团的冷暖（偏金 / 偏绿）+ 每棵的明暗
      const C = TINTS[tint] || TINTS.yellowGreen, g = Math.max(-1, Math.min(1, (loose ? 0 : c.gold) + (tj - 0.5) * 0.6)), kk = (loose ? 1 : c.kk) * (0.88 + 0.24 * R());
      const hue = [1 + 0.22 * g, 1 + 0.04 * g, 1 - 0.3 * g], col = (v) => v.map((x, i) => x * kk * hue[i]);
      out.push({ x, y: y - 0.3, z, h, w: 0.85 + 0.35 * R(), tile, tint: col(C[0]), tint2: col(C[1]), shade: 0.35, flip: R() < 0.5, phase: R() });
      placed++;
    }
    count[zi] = placed;
  });
  return out;
}

export function build(stage) {
  const g = new THREE.Group(); g.name = 'plants';
  const t0 = performance.now(), sp = sprayAtlas(stage.renderer), loop = SHOT.duration, eye = CAM.eye;
  // 中景、远处：原型 → 替身图集
  const protos = [
    ...gnarledProtos(4, { h: 11, seed: 40 }).map((p, i) => ({ name: 'pine' + (i + 1), tree: p.tree })),
    ...[1, 2, 3].map((i) => ({ name: 'broad' + i, tree: growTree(broadTreeSpec(10, i + 3, 2.4)) })),
    { name: 'broad7', tree: growTree(broadTreeSpec(12, 9, 2.4)) },
  ];
  const atlas = bakeTrees(stage.renderer, sp, protos.map((p) => ({ ...p, cell: 512 })));
  for (const p of protos) p.tree.geo.dispose();
  const names = { pine: ['pine1', 'pine2', 'pine3', 'pine4'], broadleaf: ['broad1', 'broad2', 'broad3', 'broad7'], conifer: ['pine2', 'pine4'] };
  const list = scatter(atlas, names);
  const trees = goldenFoliage(impostors(stage, atlas, list, { eye, loop, trans: DETAIL.trans * 0.8, wind: 0.004 }), 'impostor', { glow: DETAIL.glow, self: DETAIL.self });
  trees.name = 'trees'; g.add(trees);

  // 前景的虬曲老松（parts/gnarled.js）：枝干合成一个网格，叶片面片一批
  const G = DETAIL.glare, foreBark = barkMaterial(stage, { loop, wind: DETAIL.wind, color: [0.12, 0.10, 0.08] });
  const thin = (p) => { const q = project(CAM, p); return q[0] > G[0] && q[0] < G[1] && q[1] > G[2] && q[1] < G[3] ? G[4] : 1; };
  const fores = FORE_GNARLED.map((t) => {
    const b = A(t.base[0], 1.0, t.base[1]), base = [b[0], height(b[0], b[2]), b[2]];
    return gnarledTree({ ...t, base, via: (t.via || []).map((a) => A(...a)), fork: A(...t.fork), aims: t.aims.map((a) => A(...a)), lowAims: (t.lowAims || []).map((a) => A(...a)), h: 14, eye, thin });
  });
  const foreGeo = mergeGeometries(fores.map((f) => f.geo));
  const trunk = new THREE.Mesh(foreGeo, foreBark); trunk.name = 'foreTree'; trunk.castShadow = true; trunk.receiveShadow = true; trunk.frustumCulled = false; g.add(trunk);
  const foreCards = fores.flatMap((f, i) => { const C = FORE_GNARLED[i].under ? TINTS.under : TINTS.gnarl; return f.cards.map((k) => ({ ...k, tint: C[0], tint2: C[1], phase: 0.2 + i * 0.3 })); });
  const fc = goldenFoliage(leafCards(stage, sp, foreCards, { eye, loop, wind: DETAIL.wind, trans: DETAIL.trans }), 'cards', { glow: DETAIL.foreGlow });
  fc.name = 'fore-cards'; g.add(fc);
  const fore = { cards: foreCards, tris: fores.reduce((a, f) => a + f.tris, 0) };

  g.userData.counts = { trees: list.length, foreCards: fore.cards.length, foreTris: fore.tris, atlasBytes: atlas.bytes + sp.bytes, ms: Math.round(performance.now() - t0) };
  return g;
}
