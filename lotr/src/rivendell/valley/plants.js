// 图一的植被：按 layout-plants.js 的 FOREST 表撒树，全部画成 flora.js 的"替身"（每棵树一张朝镜头的面片，整片林子一次绘制）。
// 树形原型是 x-trees-protos.js 的一套（约 45 种：普通 / 瘦高 / 老树 / 枯梢 / 断头烛台 / 歪 / 稀疏的针叶，小树群，赤松和虬曲老松，
// 圆冠 / 伞形 / 柱形 / 偏冠 / 多干成丛 / 疏散的阔叶，灌木），烘成一张图集；树冠用 parts/gnarled.js 的 goldenFoliage 加体积（冠顶受光偏暖、冠心和下半暗而偏冷）。
// 外圈和两侧林坡以针叶树为主，成片成团：百米尺度的林分（密林 / 稀林 / 林间空地）、林龄（老林高大稀疏、幼林矮密）、二三十米的树团，
// 沟里走阔叶林带、空地边上是先锋阔叶；建筑周围是形状和秋色都有层次的阔叶树（一棵里金、橙、锈红、绿相间），夹着深色针叶和虬曲老松，
// 林下和林缘有小树、灌木，崖面和后壁的岩台、岩缝里有成丛的小树、灌木，丛间留裸岩。
//
// 接口：
//   buildPlants(stage)   返回 THREE.Group（name 'plants'），里面是：
//     'trees'                         所有树的替身（flora.impostors 返回的 Group：实心部分 + 边缘，各一次绘制）；userData.count = 棵数
//     'shadow-cone' / 'shadow-blob' / 'shadow-low'   只投影、不显示的低面数替身（只有受光的那几片林子有；low 是灌木和小树用的 20 面的）
//     'left-ray' / 'right-ray' / 'mid-ray'   不显示、只给拾取用（scene.js 的 silhouettes() 靠名字的前缀认它是哪道林坡上的树）
//   userData.stats = { trees, cast, byForest: { id: 棵数 }, bakeMs, placeMs, buildMs, atlasBytes }
// 只留镜头看得见的树（用 shot.js 推近起点那一刻的镜头、外扩一圈余量来剔除），所以俯视、侧视图里林子只有画框里那一片。
// 分布的成因（都在载入时在 CPU 上看邻域算好）：坡越陡越稀、沟里密而高、岩鼻稀而矮、低频噪声开出林分 / 林窗 / 树团、林窗边上是矮树；
// 山脊一带保持成林、不冒巨树（两侧暗坡的轮廓线是构图的画框）；挡建筑、挡瀑布的树不种或压矮。
// 读 layout-plants.js、terrain.js 的 height / heightOwner / slopeAt / massifCrest / wallZ、buildings.js 的 footprints、shot.js 的 viewCamera。
import * as THREE from 'three';
import { rng } from '../stage.js';
import { impostors, shadowProxies } from '../flora.js';
import { goldenFoliage } from '../parts/gnarled.js';
import { valleyAtlas, TREES, CONE } from './x-trees-protos.js';
import { FOREST, TINTS, RAMPS, WALL_PLANTS, WALL_GROVES, HEROES, LOW_ZONES, WATER_TOPS, KEEP_FALLS, LEDGES, LOOK } from './layout-plants.js';
import { TERRAIN } from './layout-terrain.js';
import { heightOwner, massifCrest, wallZ, height, riverAt } from './terrain.js';
import { FALLS } from './layout-water.js';
import { fallPoints } from './water.js';
import { footprints } from './buildings.js';
import { ridge } from './skyline.js';
import { viewCamera, MATCH } from './shot.js';

const MARGIN = 0.07;
const K = TREES;
const SMALLS = K.brSmall, SHRUBS = K.shrub;

// ---------------------------------------------------------------- 噪声（确定性）
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** 两层叠加，再拉开成大致均匀的 0..1（好按比例取阈值）。 */
const field = (x, z, s, o = 0) => Math.min(1, Math.max(0, ((vnoise(x / s + o, z / s - o * 1.7) * 0.65 + vnoise(x / s * 2.3 - o, z / s * 2.3 + o * 0.6) * 0.35) - 0.5) * 2.1 + 0.5));
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 沿色带取色：t 0..1。返回 [主色, 副色]（已在相邻两档之间插值）。 */
function rampTint(name, t) {
  const r = RAMPS[name], f = Math.min(0.9999, Math.max(0, t)) * (r.length - 1), i = Math.floor(f), u = sstep(0.25, 0.75, f - i);
  const a = TINTS[r[i]], b = TINTS[r[i + 1]];
  return [0, 1].map((k) => [0, 1, 2].map((c) => a[k][c] + (b[k][c] - a[k][c]) * u));
}

/** 阔叶的两种颜色：主色取色带上 t 处，副色取 t ± k 处（r 定方向和远近）——一棵树的叶团在两者之间变，
 *  所以秋色树是"半树金黄半树橙"、"绿里透出锈红"这样有层次的，不是一棵一个纯色的球。k = 0 退回 rampTint。 */
function vary(name, t, k, r) {
  if (!k) return rampTint(name, t);
  const a = rampTint(name, t), b = rampTint(name, t + (r - 0.5) * 2 * k);
  return [a[0], b[1]];
}

export function buildPlants(stage) {
  const cam = viewCamera(0);   // 推近起点：视野最宽
  const eye = viewCamera(MATCH).position.toArray();
  const v = new THREE.Vector3();
  const visible = (x, y, z, h) => {
    for (const yy of [y, y + h]) {
      v.set(x, yy, z).project(cam);
      if (v.z < 1 && Math.abs(v.x) < 1 + MARGIN * 2 && Math.abs(v.y) < 1 + MARGIN * 2) return true;
    }
    return false;
  };
  const fps = footprints();
  // 镜头里每栋房子占的屏幕框（只取上部 75%，下沿允许被树挡一点）和它离镜头的距离：protect 的那批树不许挡住它们
  const shield = fps.map((f) => {
    const box = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
    for (const dx of [-f.r, f.r]) for (const dz of [-f.r, f.r]) for (const dy of [0, f.top]) {
      v.set(f.x + dx, f.y + dy, f.z + dz).project(cam);
      box.x0 = Math.min(box.x0, v.x); box.x1 = Math.max(box.x1, v.x); box.y0 = Math.min(box.y0, v.y); box.y1 = Math.max(box.y1, v.y);
    }
    return { box, d: cam.position.distanceTo(v.set(f.x, f.y, f.z)) - f.r };
  });
  const hides = (x, y, z, h, r, frac = 0.25) => {   // frac：房子屏幕框下面这么多允许被挡
    const d = cam.position.distanceTo(v.set(x, y, z));
    v.set(x, y + h, z).project(cam); const tx = v.x, ty = v.y;
    v.set(x, y + h * 0.35, z).project(cam); const by = v.y;
    const rw = r / d / Math.tan(cam.fov * Math.PI / 360) / cam.aspect;   // 树冠半宽（NDC）
    return shield.some((s) => d < s.d && tx + rw > s.box.x0 && tx - rw < s.box.x1 && ty > s.box.y0 + (s.box.y1 - s.box.y0) * frac && by < s.box.y1);
  };
  // 不许被高树挡住的瀑布：沿每股水取样，记下屏幕位置、半宽（NDC）和离镜头的距离
  const fallPts = [];
  for (const f of FALLS) {
    if (!KEEP_FALLS.includes(f.id)) continue;
    fallPoints(f).forEach((pts, si) => {
      const wd = f.strands[si].width;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 4));
        for (let k = 0; k <= n; k++) {
          const t = k / n, p = [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * t);
          const w = Array.isArray(wd) ? wd[i] + (wd[i + 1] - wd[i]) * t : (wd ?? 4);
          const d = cam.position.distanceTo(v.set(p[0], p[1], p[2]));
          v.project(cam);
          fallPts.push({ x: v.x, y: v.y, d, w: (w / 2 + 1.5) / d / Math.tan(cam.fov * Math.PI / 360) / cam.aspect });
        }
      }
    });
  }
  const hidesFall = (x, y, z, h, r) => {
    const d = cam.position.distanceTo(v.set(x, y, z));
    v.set(x, y + h, z).project(cam); const tx = v.x, ty = v.y;
    v.set(x, y + h * 0.1, z).project(cam); const by = v.y;
    const rw = r / d / Math.tan(cam.fov * Math.PI / 360) / cam.aspect;
    return fallPts.some((s) => d < s.d - 2 && Math.abs(s.x - tx) < rw + s.w && s.y < ty && s.y > by);
  };
  const waterTop = (id, y) => WATER_TOPS.some(([m, y0]) => m === id && y > y0);
  const inRiver = (x, z) => { const r = riverAt(x, z); return !!r && r.d < r.hw * 1.5 + 2; };
  const lowCap = (x, z) => { let m = 1e9; for (const [x0, x1, z0, z1, hh] of LOW_ZONES) if (x > x0 && x < x1 && z > z0 && z < z1) m = Math.min(m, hh); return m; };
  const onBuilding = (x, z, pad) => fps.some((f) => (f.rx != null
    ? Math.abs(x - f.x) < f.rx + pad && Math.abs(z - f.z) < f.rz + pad
    : Math.hypot(x - f.x, z - f.z) < f.r + pad));

  const t0 = performance.now();
  const atlas = valleyAtlas(stage.renderer);
  const t1 = performance.now();
  const all = [], cast = { cone: [], blob: [], low: [] }, rays = { left: [], right: [], mid: [] }, byForest = {};
  const pick = (arr, r) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
  const E = new THREE.Vector3(...eye);
  /** 登记一棵树。kind：'c' 针叶 / 'b' 阔叶（只影响胖瘦的抽签）；tints：[主色, 副色]。
   *  远处的树颜色往"被空气洗过的蓝灰"拉一点（LOOK.aerial），近处保持深绿。 */
  const add = (F, x, y, z, h, kind, tile, tints, R, shade, wide = 1) => {
    const T = atlas.tiles[tile], w = ((kind === 'c' ? 0.92 : 0.85) + 0.32 * R()) * wide, r = T.halfW * h / T.height * w;
    const k = (1 + (R() * 2 - 1) * LOOK.jitter) * (1 + (F.tone ?? 0) * (field(x, z, 70, 41) * 2 - 1));   // 每棵的明暗 × 一片一片的明暗（暗坡里也有层次）
    const d = E.distanceTo(v.set(x, y, z)), aer = F.aerial ? LOOK.aerial[2] * sstep(LOOK.aerial[0], LOOK.aerial[1], d) : 0;   // 只有外圈的林坡；建筑群周围的秋色不洗
    // 背阴的树冠只接冷天光。阳光从左侧山肩上方掠过。
    const left = F.id.startsWith('left');
    const sunlit = sstep(-40,103,y + 36*field(x,z,56,17) - 18);
    const side = left ? (.10 + 1.34*sstep(-305,-189,x)) * (.38+.62*sunlit)
      : F.massif === 'right' ? .32 : 1;
    const cover = (F.id.startsWith('wall') || F.id === 'rim') ? .37 : 1;
    const tint = side*cover*(.61+.55*sstep(-61,20,y)) * (F.id==='bench-forest' ? .52 : 1);
    const wash = (c) => { const l = (c[0] + c[1] + c[2]) / 3; return c.map((x, i) => (left && i === 2 ? 1.3 : 1) * tint * ((x * k) * (1 - aer) + l * LOOK.aerialTint[i] * aer)); };
    const t = { x, y, z, h, w, tile, tint: wash(tints[0]), tint2: wash(tints[1]), shade, flip: R() < 0.5, phase: R(), r, cone: CONE.has(tile) };
    // 陡坡边缘只留有完整主干的树，避免丛生的侧冠伸进瀑布。
    const u = x / (800-z);
    if (kind==='b' && ((F.massif==='left' && u>-.285 && y>38) ||
        (F.massif==='right' && u<.245 && y<16))) return;
    all.push(t);
    if (F.shadow) cast[t.cone ? 'cone' : (h < 7 || F.massif) ? 'low' : 'blob'].push(r > h * 0.55 ? { ...t, r: h * 0.55 } : t);   // 灌木、小树和外圈林坡上的大冠用最省的替身（20 面）；成丛的宽原型投影按一棵算，不投一大块
    rays[F.id.startsWith('left') ? 'left' : F.id.startsWith('right') ? 'right' : 'mid'].push(t);
    byForest[F.id] = (byForest[F.id] || 0) + 1;
  };
  /** 针叶挑哪个原型：小树 / 幼林里的小树群；老林里多老树、枯梢、断头；其余是普通的高针叶，夹一点瘦高的。 */
  const pickConifer = (h, F, age, dense, r1, r2) => {
    if (h < F.h[0] * 0.75) return dense > 0.6 && r1 < 0.35 ? pick(['youngGrp', 'thicket'], r2) : 'youngA';
    if (r1 < (F.pine ?? 0.04) && h < 22) return pick(F.gnarl ? K.pine : ['pineA'], r2);
    const old = 0.1 + 0.5 * sstep(0.45, 0.85, age);
    if (r1 > 1 - old) return pick(K.conOld, r2);
    if (r1 > 1 - old - 0.12) return pick(K.conNarrow, r2);
    return pick(K.conTall, r2);
  };
  /** 阔叶挑哪个原型：同一片里的"树种"由低频噪声定（一片山杨、一片圆冠、一片丛生），不是逐棵抽签。 */
  const pickBroad = (h, sp, r, slope = false, cloud = 0, rc = 1) => {
    if (h < 8) return pick(SMALLS, r);
    if (rc < cloud) return pick(K.cloud, r);                     // 大团的云朵树冠
    if (slope) sp = sp * 0.68;                                   // 外圈林坡上没有伞形的宽冠（远看像稀树草原），只有柱形、圆冠、成丛
    const s = sp + (r - 0.5) * 0.25;
    return pick(s < 0.25 ? K.brColumn : s < 0.5 ? K.brRound : s < 0.68 ? (h < 16 ? K.brClump : ['lopA', 'lopB']) : s < 0.85 ? K.brWide : [...K.brRound, ...K.brWide], r);   // 成丛的几棵是小树，不放大成一大团
  };

  for (const F of FOREST) {
    const R = rng(F.seed), o = F.seed * 3.1, S = F.stands || {};
    const nx = Math.ceil((F.box[1] - F.box[0]) / F.cell), nz = Math.ceil((F.box[3] - F.box[2]) / F.cell);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      // 陡坡上按"坡面的面积"撒：正对镜头的陡坡在平面上只占一条窄带，一格一个候选点会显得稀稀拉拉、一棵棵等距地立着
      let reps = 1;
      if (F.surface) {
        const cx = F.box[0] + (i + 0.5) * F.cell, cz = F.box[2] + (j + 0.5) * F.cell, e = 7;
        const s0 = Math.min(F.surfaceSlope ?? 4, Math.hypot(height(cx + e, cz) - height(cx - e, cz), height(cx, cz + e) - height(cx, cz - e)) / (2 * e));
        reps = Math.min(F.surface, Math.max(1, Math.floor(Math.sqrt(1 + s0 * s0) * 0.75 + R())));
      }
      for (let rep = 0; rep < reps; rep++) {
      const a = R(), b = R(), keep = R(), hr = R(), sp = R(), cj = R(), ur = R(), tr = R(), r5 = R(), r6 = R();
      const x = F.box[0] + (i + a) * F.cell, z = F.box[2] + (j + b) * F.cell;
      if (F.ring) { const d = Math.hypot(x - F.ring[0], z - F.ring[1]); if (d < F.ring[2] || d > F.ring[3] * (0.7 + 0.3 * tr)) continue; }
      const { h: y, id } = heightOwner(x, z);
      if (F.massif && id !== F.massif) continue;
      let crestD = 1e9;
      if (F.massif) {
        const k = massifCrest(F.massif, x, z);
        crestD = k.d;
        if (F.crestBand != null && k.d > F.crestBand) continue;
        if (k.side === 'inner' && k.d > (F.innerBand ?? 6)) continue;   // 朝山谷的背坡不种树（镜头看不见，种了反而把轮廓线往里推）
      }
      if (F.yRange && (y < F.yRange[0] || y > F.yRange[1])) continue;
      if (waterTop(id, y) || inRiver(x, z)) continue;
      if (onBuilding(x, z, F.avoid ?? 3)) continue;
      if (F.clear && F.clear.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
      if (!visible(x, y, z, F.h[1] * 1.4)) continue;
      // 邻域：坡度和沟脊（四个邻点比中心高 = 沟，低 = 岩鼻）
      const e = 7, hx0 = height(x - e, z), hx1 = height(x + e, z), hz0 = height(x, z - e), hz1 = height(x, z + e);
      // 林坡是几块解析曲面拼的，接缝处高度有跳变（坡度算出来几十）：林坡上不按坡度剔除，只按 3.2 封顶来减密度
      const slope = Math.hypot(hx1 - hx0, hz1 - hz0) / (2 * e), maxS = F.massif ? 3.2 : (F.maxSlope ?? 3.2);
      if (slope > (F.maxSlope ?? (F.massif ? 1e9 : 3.2))) continue;
      const gully = slope > 6 ? 0 : Math.max(F.massif ? -0.35 : -1, Math.min(1, (hx0 + hx1 + hz0 + hz1 - 4 * y) / e * 0.6));
      // ---- 林分结构（几百米的山坡上，树是一片一片的，不是均匀的一层）：
      //   stand：百米尺度的林分——密林 / 稀林 / 林间空地（露出地面和岩坎）；age：林龄（老林高大稀疏、幼林矮而密）；
      //   grove：二三十米尺度的树团——团心密而高，团与团之间有缝；沟里（gully > 0）更密更高，岩鼻稀而矮。
      const stand = field(x, z, S.scale ?? 120, o + 50), age = field(x, z, S.age ?? 85, o + 60), grove = field(x, z, S.grove ?? 24, o + 5);
      const openK = S.open ?? 0.2;
      const fl = (S.floor ?? 0.08) * sstep(0.5, 0.75, grove);                                       // 空地里零星的树也是一小丛一小丛的
      let standD = fl + (1 - fl) * sstep(openK - 0.05, openK + 0.16, stand);
      if (crestD < (S.crestKeep ?? 20)) standD = Math.max(standD, 0.85);                           // 山脊一带保持成林：轮廓线是构图的一部分
      const gap = sstep(F.gaps - 0.14, F.gaps + 0.10, field(x, z, 46, o));                          // 小林窗
      const clump = (S.clumpMin ?? 0.35) + (1 - (S.clumpMin ?? 0.35)) * sstep(0.25, 0.7, grove);
      const thin = 1.15 - 0.45 * sstep(0.45, 0.95, age);                                           // 老林稀
      const dens = F.density * (1 - (F.steep ?? 0.75) * sstep(maxS * 0.45, maxS, slope)) * (1 + 0.45 * gully) * gap * clump * standD * thin;
      const big = keep < dens;
      // 林下、林缘的小树和灌木：密林里少，林窗、空地边上多
      if (!big && ur > F.under * (0.4 + 1.2 * (1 - gap) + (S.glade ?? 0.8) * (1 - standD) + 0.4 * (dens > 0.2 ? 1 : 0))) continue;
      if (!big && standD < 0.5 && grove < 0.42) continue;   // 空地里的灌木、小树也成丛，不是均匀撒的一个个点
      // 阔叶的比例：底数 + 沟里的阔叶林带 + 空地边上的先锋树（山杨、桦）；成片出现
      let share = F.broad;
      if (F.broadUp) share += (F.broadUp[2] - share) * sstep(F.broadUp[0], F.broadUp[1], y);
      if (F.broadFade) share += (F.broadFade[2] - share) * sstep(F.broadFade[0], F.broadFade[1], Math.hypot(x - F.ring[0], (z - F.ring[1]) * (z < F.ring[1] ? 2 : 1)));
      if (F.crestBroad != null && crestD < 45) share = Math.max(share, F.crestBroad);
      if (F.crestConifer != null && crestD < 40) share = Math.min(share, 1 - F.crestConifer);   // 左坡山脊：高的深色针叶站成轮廓（参考图左中那几棵）   // 山脊一带全是圆冠：轮廓线是一团团的，不是一排尖塔
      if (share < 1) share += (S.gullyBroad ?? 0) * sstep(0.1, 0.5, gully) + (S.edgeBroad ?? 0) * (1 - sstep(openK, openK + 0.3, stand));
      const broad = field(x, z, F.patch * 1.3, o + 9) + (sp - 0.5) * (F.scatter ?? 0.22) < share + (share >= 1 ? 1 : 0);
      const ct = field(x, z, F.patch, o + 21) + (cj - 0.5) * (F.tintJitter ?? 0.16);
      let h, kind, tile, tints, wide = 1;
      if (big) {
        // 高度 = 范围 × 林龄 × 团心高团边矮 × 沟里高 × 陡处矮；少数老树高出林冠一截
        const ageK = (S.ageLo ?? 0.6) + ((S.ageHi ?? 1.3) - (S.ageLo ?? 0.6)) * age, groveK = 0.72 + 0.4 * sstep(0.3, 0.85, grove);
        h = (F.h[0] + (F.h[1] - F.h[0]) * Math.pow(hr, 1.5)) * (crestD < 45 ? Math.max(0.92, ageK * groveK) : ageK * groveK) * (0.7 + 0.3 * gap) * (1 + 0.16 * gully) * (1 - 0.3 * sstep(maxS * 0.5, maxS, slope));
        const vet = tr > 1 - (S.veteran ?? 0.03);
        if (vet) h *= 1.3 + 0.25 * r5;
        h = Math.min(h, F.h[1] * 1.35);                                                              // 老树高出林冠一截，但不成巨树（投影会把一片坡压黑）
        if (crestD < 30) h = Math.min(h, F.h[1] * 1.05);
        if (F.ring) h = Math.min(h, F.h[1] * 1.1);                                                   // 建筑群周围：不许冒出一棵巨树挡房子                                             // 山脊上不冒尖：轮廓线是对过的
        kind = broad ? 'b' : 'c';
        if (broad) { h = F.broadH ? Math.min(h * F.broadH, F.h[1]) : F.broad >= 0.8 ? h : Math.min(h * (0.35 + 0.25 * sstep(0.2, 0.7, standD)), 24); tile = pickBroad(h, field(x, z, F.patch * 0.8, o + 70), r6, !!F.massif, F.cloud || 0, (r5 * 7.3) % 1); tints = vary(F.ramp, ct, F.variegate, cj); }
        else { if (F.emergent) h = Math.min(h * F.emergent, F.h[1] * 1.35); tile = vet ? pick(K.conOld, r6) : pickConifer(crestD < 60 ? Math.max(h, 23) : h, F, age, clump * standD, r5, r6); tints = rampTint(F.coniferRamp || 'conifer', ct + (age - 0.5) * 0.25); }
        wide = 0.9 + 0.3 * age;
      } else {
        const shrub = hr < 0.55;
        h = shrub ? 2.2 + 3.2 * tr : F.h[0] * (0.32 + 0.45 * tr);
        kind = (!broad && !shrub) ? 'c' : 'b';
        tile = shrub ? pick(SHRUBS, sp) : (kind === 'c' ? (r5 < 0.4 ? 'youngGrp' : 'youngA') : pick(SMALLS, sp));
        tints = kind === 'c' ? rampTint(F.coniferRamp || 'conifer', ct) : vary(F.ramp, ct, F.variegate, cj);
      }
      if (F.capTop && x > F.capTop[0] && x < F.capTop[1] && z > F.capTop[2] && y + h > F.capTop[3]) {
        h = F.capTop[3] - y;
        if (h < 2.5) continue;
        if (kind === 'b') tile = h < 6 ? pick(SHRUBS, sp) : h < 9 ? pick(SMALLS, sp) : tile; else if (h < 15) tile = 'youngA';
      }
      if (h > lowCap(x, z)) continue;
      if (!visible(x, y, z, h)) continue;
      const T = atlas.tiles[tile];
      if (F.protect && hides(x, y, z, h, T.halfW * h / T.height)) continue;
      if (h > 6 && hidesFall(x, y, z, h, T.halfW * h / T.height)) continue;
      add(F, x, y - (big ? 0.6 : 0.2), z, h, kind, tile, tints, R, F.shade * (big ? 1 : 0.6) * (0.5 + 0.5 * gap), wide);
      }
    }
  }

  // 崖面上的岩台（见 layout-plants.js 的 LEDGES）
  // 陡崖的程度：±4 米内的高差 / 4（一级 30 米的直崖约 8；7 米尺度的坡度会把它平均成 2 出头，分不出崖和陡坡）
  const relief = (x, z) => { const hs = [height(x, z), height(x - 4, z), height(x + 4, z), height(x, z - 4), height(x, z + 4)]; return (Math.max(...hs) - Math.min(...hs)) / 4; };
  const slopeE = (x, z, e) => Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
  for (const L of LEDGES) {
    const R = rng(L.seed), F = { id: L.id, shadow: L.shadow }, o = L.seed * 2.7, pond = TERRAIN.pond;
    const nx = Math.ceil((L.box[1] - L.box[0]) / L.cell), nz = Math.ceil((L.box[3] - L.box[2]) / L.cell);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      // 陡面在平面上只占一条窄带，按"面的面积"而不是平面面积撒：一格里撒 sqrt(1 + 坡度²) × fill 棵（封顶 8）
      const cx = L.box[0] + (i + 0.5) * L.cell, cz = L.box[2] + (j + 0.5) * L.cell, s7 = relief(cx, cz);
      if (s7 < L.minSlope) { R(); continue; }                   // 不在陡崖里：FOREST 那一遍已经种过
      const reps = Math.min(8, Math.floor(Math.sqrt(1 + s7 * s7) * L.fill + R()));
      for (let k = 0; k < reps; k++) {
        const a = R(), b = R(), pk = R(), sp = R(), cj = R(), tr = R(), hr = R(), gr = R();
        const x = L.box[0] + (i + a) * L.cell, z = L.box[2] + (j + b) * L.cell;
        const { h: y, id } = heightOwner(x, z);
        if (L.owners && !L.owners.includes(id)) continue;
        if (L.notOwners && L.notOwners.includes(id)) continue;
        if (pond && id === pond.mesa && x > pond.box[0] - 1.5 && x < pond.box[1] + 1.5 && z > pond.box[2] - 1.5 && z < pond.box[3] + 1.5) continue;   // 水面
        if (inRiver(x, z) || onBuilding(x, z, 1.5)) continue;
        if (!visible(x, y, z, 6)) continue;
        const cl = L.clump || [0.5, 0.5];
        if (pk > cl[0] + cl[1] * sstep(0.2, 0.8, field(x, z, 13, o))) continue;       // 成丛，留些裸岩
        const s1 = slopeE(x, z, 1.25), ledge = s1 < L.flat, sheer = s1 > 3.5, roomy = ledge && slopeE(x, z, 3.5) < 1.3, conif = sp < L.conifer;
        if (sheer && gr > 0.8) continue;                            // 直立的岩面上稀一些
        const tints = conif ? rampTint('conifer', cj) : vary((gr * 7) % 1 < L.green ? L.greenRamp : L.ramp, field(x, z, 26, o + 21) + (cj - 0.5) * (L.tintJitter ?? 0.2), L.variegate, (gr * 13) % 1);
        // 三档：岩台够宽才种树，窄岩台和缓一点的岩面种小树，直立的岩面只挂灌木；被规则挡住就降一档
        for (let tier = (roomy && tr < L.tree) || (!sheer && (tr * 3.7) % 1 < (L.faceTree ?? 0)) ? 0 : tr < (sheer ? 0.22 : L.tree + L.small) ? 1 : 2; tier < 3; tier++) {   // faceTree：不够宽的岩面上也长成树（参考图建筑下的崖面长满大树冠）
          const h = (tier === 0 ? 9 + 11 * hr * hr : tier === 1 ? 5.5 + 4 * hr : 2.4 + 3.4 * hr) * (tier < 2 ? L.scale ?? 1 : 1);
          if (h > lowCap(x, z)) continue;
          if (L.capTop && x > L.capTop[0] && x < L.capTop[1] && z > L.capTop[2] && y + h > L.capTop[3]) continue;
          const tile = conif ? (tier === 0 ? pick([...K.conTall, ...K.conOld, ...K.pine], hr) : tier === 1 ? pick(['youngA', 'youngA', 'pineA', 'gnarl1'], hr) : 'juniper') : tier === 0 ? pick([...K.brRound, ...K.brClump, ...K.brColumn, ...(L.cloud ? K.cloud : [])], hr) : tier === 1 ? pick(SMALLS, hr) : pick(SHRUBS, hr);
          const T = atlas.tiles[tile], r = T.halfW * h / T.height;
          if (L.protect != null && hides(x, y, z, h, r, L.protect)) continue;
          if (hidesFall(x, y, z, h, r)) continue;
          if (visible(x, y, z, h)) add(F, x, y - (ledge ? 0.3 : 0.22 * h), z, h, conif ? 'c' : 'b', tile, tints, R, 0.3);
          break;
        }
      }
    }
  }

  // 后壁：岩台和岩缝里成丛的小树、灌木
  {
    const W = WALL_PLANTS, R = rng(W.seed), F = { id: 'wall', shadow: false };
    for (let c = 0; c < W.clusters; c++) {
      const cx = W.box[0] + (W.box[1] - W.box[0]) * R(), cy = W.box[2] + (W.box[3] - W.box[2]) * R(), r1 = R(), r2 = R(), r3 = R();
      const z0 = wallZ(cx, cy);
      const ledge = sstep(0.2, 1.0, (wallZ(cx, cy - 3) - wallZ(cx, cy + 3)) / 6);         // 壁面随高度后退得快 = 岩台
      const crack = sstep(0.4, 3.0, wallZ(cx - 6, cy) + wallZ(cx + 6, cy) - 2 * z0);      // 横向上凹进去 = 岩缝
      if (r1 > 0.16 + ledge * 0.84 + crack * 0.5) continue;
      const along = crack > ledge && crack > 0.3;   // 沿岩缝竖着排，否则沿岩台横着排
      const n = 5 + Math.floor(r2 * r2 * 18), ct = field(cx, cy, 60, 3) + (r3 - 0.5) * 0.2;
      for (let k = 0; k < n; k++) {
        const u = (R() - 0.5) * 2, w = (R() - 0.5) * 2, t1 = R(), t2 = R();
        const x = cx + (along ? u * 2.2 : u * (1 + n * 0.5)), y = cy + (along ? w * (2 + n * 0.8) : w * 1.3 - Math.abs(u) * 1.0);
        if (y > ridge(x) - 9) continue;
        const wz = wallZ(x, y), z = wz + 0.8;
        if (Math.abs(wallZ(x - 1.25, y) - wz) > 1 || Math.abs(wallZ(x + 1.25, y) - wz) > 1) continue;   // 岩柱边、缝口的陡坎：网格和 wallZ 差得多，会被埋或悬空
        if (height(x, z) > y - 2) continue;
        // 岩台上树多（挂在台沿上的虬曲小松、小冷杉、小阔叶），岩缝里多是灌木
        const tree = t1 < W.tree[0] + W.tree[1] * ledge, conif = tree && t2 < 0.6;
        const h = tree ? 4 + 7 * R() * R() : 1.4 + 3.2 * R() * R();
        if (!visible(x, y, z, h)) continue;
        add(F, x, y - (tree ? 0.4 : 0.25 * h), z, h, conif ? 'c' : 'b', conif ? (t2 < 0.42 ? pick(['gnarl1', 'gnarl2', 'gnarl3', 'pineA', 'youngA'], R()) : 'juniper') : tree ? pick([...SMALLS, 'colA', 'clumpB'], t2) : pick(SHRUBS, t2),
          conif ? rampTint('conifer', ct) : vary(W.ramp, ct + (R() - 0.5) * 0.3, 0.15, R()), R, 0.25);
      }
    }
  }
  // 后壁中段的林带（参考图建筑群后上方：一条斜着往右上走的岩台 / 斜坡上成排站着深色的针叶树和灌木丛）。
  // 沿 WALL_GROVES 的折线撒：离折线越远越稀，低频噪声分丛；树根贴在壁面外 2.5 米（取上方几米里最靠外的壁面）。
  for (const G of WALL_GROVES) {
    const R = rng(G.seed), F = { id: G.id, shadow: false }, half = G.width / 2;
    for (let i = 0; i + 1 < G.pts.length; i++) {
      const [x0, y0] = G.pts[i], [x1, y1] = G.pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / G.step);
      for (let k = 0; k < n * G.per; k++) {
        const t = (k / G.per + R()) / n, d = (R() + R() + R() - 1.5) / 1.5, hr = R(), sp = R(), cj = R(), tr = R();
        const x = x0 + (x1 - x0) * t + (R() - 0.5) * G.step, y = y0 + (y1 - y0) * t + d * half;
        if (R() > (1 - 0.75 * Math.abs(d)) * (0.35 + 0.65 * sstep(0.3, 0.6, field(x, y, 18, G.seed)))) continue;   // 边上稀、成丛
        const z = Math.max(wallZ(x, y), wallZ(x, y + 4), wallZ(x, y + 9)) + 2.5;   // 壁面有外探的岩台、鼓包：取上方几米里最靠外的面，树才不会被岩面吃掉
        if (height(x, z) > y - 1) continue;
        const conif = sp < G.conifer, edge = Math.abs(d) > 0.6;
        const h = edge ? 3 + 4 * hr : G.h[0] + (G.h[1] - G.h[0]) * hr * hr;
        const tile = conif ? (h < 8 ? pick(['youngA', 'juniper', 'youngGrp'], tr) : pick([...K.conTall, ...K.conNarrow, 'oldA', 'snagA', 'gnarl1'], tr)) : h < 6 ? pick(SHRUBS, tr) : pick([...K.brRound, ...K.cloud, ...SMALLS], tr);
        if (!visible(x, y, z, h)) continue;
        const T = atlas.tiles[tile], r = T.halfW * h / T.height;
        if (hides(x, y, z, h, r, 0.3) || hidesFall(x, y, z, h, r)) continue;
        const tints = conif ? rampTint('coniferWarm', cj) : vary((tr * 5.1) % 1 < G.autumn ? 'autumnWarm' : G.ramp, field(x, y, 30, 7) + (cj - 0.5) * 0.4, 0.15, R());
        add(F, x, y - 0.3, z, h, conif ? 'c' : 'b', tile, tints, R, 0.3);
      }
    }
  }

  // 崖顶背光的冷杉林，山口两边矮，山脊上密。
  const crestRand = rng(541);
  for (let i = 0; i < 1900; i++) {
    const R = crestRand;
    const x = -315 + R()*740, y = ridge(x) - 5 - R()*26;
    if (x>209 && x<259) continue;
    const h = (11 + 25*R()) * (1-.51*sstep(42,174,x)*(1-sstep(250,338,x)));
    const z = wallZ(x,y) + R()*14;
    add({ id:'rim', shadow:false }, x,y,z,h,'c',pick(K.conTall,R()),rampTint('coniferDark',R()),R,.5);
  }

  // 跃过两道陡坎的针叶林。从谷底看是狭长的岛，打碎裸露的岩沿。
  const bankRand = rng(640);
  for (let i=0; i<1750; i++) {
    const R=bankRand, right=i%3===0;
    const x=right ? 145+R()*84 : -380+R()*308;
    const z=right ? 135+R()*153 : 126+R()*231;
    const y=height(x,z), h=7+18*R();
    if ((right && x/(800-z)<.243) || (!right && x/(800-z)>-.265) || y < -110 || !visible(x,y,z,h)) continue;
    const conifer=right || x/(800-z)>-.30 || R()<.21;
    add({id:right?'right-bank':'left-bank',massif:right?'right':'left'},x,y-.6,z,h,conifer?'c':'b',
      pick(conifer?K.conTall:K.brClump,R()),rampTint(conifer?'conifer':'slopeWarm',R()),R,.48);
  }

  // 近岸林冠中露出几棵高杉，梢头透光，树根埋在暗坡里。
  for(let i=0;i<74;i++){
    const R=bankRand, x=-216+R()*143, z=207+R()*77;
    const y=height(x,z), h=15+R()*31;
    if (y< -93 || x/(800-z)>-.147) continue;
    add({id:'left-fir'},x,y-1,z,h,'c',pick(K.conOld,R()),rampTint('conifer',R()),R,.44);
  }
  // 深谷里只有零星树梢伸入瀑布下方的雾气。
  for (let i=0;i<85;i++) {
    const R=bankRand, x=137+R()*48, z=122+R()*138;
    const y=height(x,z);
    if(y> -65 || x/(800-z)<.211) continue;
    add({id:'right-fir',massif:'right'},x,y-1,z,10+R()*23,'c',pick(K.conTall,R()),rampTint('coniferDark',R()),R,.4);
  }
  // 穿破阴影边缘的一列细杉，遮住近岸整齐的林冠。
  for (let i=0;i<69;i++) {
    const R=bankRand, x=-176+R()*126, z=248+R()*62;
    const y=height(x,z);
    if(y< -105 || y>44) continue;
    add({id:'left-shade'},x,y-.7,z,13+R()**2*41,'c',pick(K.conOld,R()),TINTS.coniferBlue,R,.46);
  }
  // 倒石坡的石缝里长的矮松。
  const scrubRand = rng(334);
  for(let i=0;i<660;i++){
    const R=scrubRand, x=-63+R()*136, z=-190+R()*42, y=height(x,z);
    if (y < 12 || z < wallZ(x,y)) continue;
    add({id:'talus-firs'},x,y-.6,z,5+R()*16,'c',pick(K.conTall,R()),rampTint('coniferWarm',R()),R,.45);
  }
  // 点名的大树
  for (const [i, hch] of HEROES.entries()) {
    const R = rng(900 + i), y = height(hch.x, hch.z);
    add({ id: hch.id || 'left-hero', shadow: true }, hch.x, y - 0.8, hch.z, hch.h, 'c', hch.tile || 'sprA', rampTint('conifer', hch.tint ?? 0.1), R, 0.35);
  }

  // 林冠继续向左延伸至开场画框以外，围住两处出露的岩石。
  for (let i=0;i<980;i++){
    const R=bankRand, x=-410+R()*184, z=142+R()*116;
    const y=height(x,z);
    if (y<45 || !visible(x,y,z,24)) continue;
    add({id:'left-brush',massif:'left'},x,y-.5,z,9+R()*21,'b',
      pick(K.brRound,R()),rampTint('leftWarm',R()),R,.42);
  }
  const tPlace = performance.now();

  const root = new THREE.Group(); root.name = 'plants';
  // 树冠的体积：受光的冠顶偏暖、冠心和下半暗而偏冷（parts/gnarled.js 的 goldenFoliage；这个镜头是侧逆光，金边压得很弱）
  const trees = goldenFoliage(impostors(stage, atlas, all, { eye, bias: -.75 }), 'impostor', LOOK.gold);
  trees.name = 'trees'; trees.userData.count = all.length;
  // 图集在远处缩小时丢失小枝形成的明暗。用树自身的 UV 补回斑驳的细节。
  const size = 128, data = new Uint8Array(size*size);
  const R = rng(177);
  for (let i=0;i<data.length;i++) data[i]=255*R();
  const flecks = new THREE.DataTexture(data,size,size,THREE.RedFormat);
  flecks.wrapS = flecks.wrapT = THREE.RepeatWrapping;
  flecks.magFilter = THREE.LinearFilter;
  flecks.minFilter = THREE.LinearMipmapLinearFilter;
  flecks.generateMipmaps = true;
  flecks.needsUpdate = true;
  for (const mesh of trees.children) {
    const mat = mesh.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '-canopy';
    mat.onBeforeCompile = (sh, renderer) => {
      compile.call(mat, sh, renderer);
      sh.uniforms.uFlecks = {value:flecks};
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {','uniform sampler2D uFlecks;\nvoid main() {')
        .replace('#include <opaque_fragment>',`
          vec2 p = vQuv + vTintA.a;
          float leaf = texture2D(uFlecks,p*.49).r + .78 * texture2D(uFlecks,p*.156).r;
          outgoingLight *= clamp(.85 + 1.6*(leaf-.89),.18,2.3);
          #include <opaque_fragment>`);
    };
  }
  root.add(trees);
  for (const kind of ['cone', 'blob', 'low']) {
    if (!cast[kind].length) continue;
    const m = shadowProxies(cast[kind], kind); m.name = 'shadow-' + kind; root.add(m);
  }
  for (const [side, list] of Object.entries(rays)) root.add(rayTarget(side + '-ray', list));
  root.userData.stats = { bakeMs: Math.round(t1 - t0), placeMs: Math.round(tPlace - t1), buildMs: Math.round(performance.now() - tPlace), trees: all.length, cast: cast.cone.length + cast.blob.length + cast.low.length, byForest, atlasBytes: atlas.bytes };
  return root;
}

/**
 * 只给拾取用的对象（不显示）：对每棵树，把射线和"过树根、正对射线起点的竖直面"求交，看交点落不落在树的轮廓里
 * （针叶 = 三角形，阔叶 = 椭圆）。和画出来的替身是同一个形状，比拿面片的矩形去挡准，也比逐三角形求交快得多。
 */
function rayTarget(name, list) {
  const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 0);
  mesh.name = name; mesh.visible = false; mesh.frustumCulled = false;
  const n = list.length, D = new Float32Array(n * 6);
  list.forEach((t, i) => D.set([t.x, t.y, t.z, t.h, t.r, t.cone ? 1 : 0], i * 6));
  mesh.raycast = (raycaster, intersects) => {
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      const k = i * 6, x = D[k], y = D[k + 1], z = D[k + 2], h = D[k + 3], r = D[k + 4];
      let nx = o.x - x, nz = o.z - z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const den = d.x * nx + d.z * nz;
      if (den > -1e-6) continue;
      const t = ((x - o.x) * nx + (z - o.z) * nz) / den;
      if (t <= raycaster.near || t >= best || t > raycaster.far) continue;
      const qy = o.y + d.y * t - y;
      if (qy < h * 0.08 || qy > h) continue;
      const qu = (o.x + d.x * t - x) * nz - (o.z + d.z * t - z) * nx;
      if (D[k + 5]) { if (Math.abs(qu) > r * (1 - qy / h) * 1.05 + 0.25) continue; }
      else { const a = qu / r, b = (qy - 0.62 * h) / (0.42 * h); if (a * a + b * b > 1) continue; }
      best = t;
    }
    if (best < Infinity) intersects.push({ distance: best, point: o.clone().addScaledVector(d, best), object: mesh });
  };
  return mesh;
}
