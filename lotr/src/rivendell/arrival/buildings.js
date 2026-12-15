// 图二的建筑与桥：按 layout-buildings.js 的 BUILDINGS / BRIDGES 表，用 parts 里细化的零件摆出来，全部合进一个袋子（每种材质一次绘制）。
// 导出 build() → Group。依赖：layout.js（LAYOUT.buildings、LAYOUT.bridges、CAM），parts/building.js、parts/bridge.js、parts/skin.js。
// 表里每一条的 p 是体量（对过参考图，地形和植被也在读 pos / pad），look 是细化的做法；这里把白模的 kind 换成细化的零件：
//   vaultHall  → 弧顶长屋：墙 + 一整片浅奶油色的弓形大弧顶（左端是半圆后殿），朝镜头一面是两个半圆的大洞口（洞里有栏杆），坐在高石台上
//   gableHouse → gableHall：山墙面是逐层的敞廊 / 带窗格的大洞口 / 弓形挑台，宽挑檐，屋脊尖饰；蓝灰色的木构用 wall: 'bluewood'
//   gableBag   → gableHall 转 90°（屋脊横着的长屋）
//   tower      → spireTower：分段的塔身（每面尖拱窗）+ 顶上开敞的小亭子 + 花苞 / 钟形的顶 + 针尖
// 桥：arcadeBridge（连续拱 + 栏杆薄片 + 桥面边上的压条；B4 桥面上是蓝灰色的廊，每开间顶上一道弧形小筒拱）。
// 桥按 terrain.js 的 height() 自适应：埋进地里时沿视线往镜头拉（见 settle），画面上的位置和大小不变。
import * as THREE from 'three';
import { CAM, LAYOUT } from './layout.js';
import { Bag, place, box, cyl } from '../parts/util.js';
import { vaultHall, gableHall, spireTower } from '../parts/building.js';
import { arcadeBridge } from '../parts/bridge.js';
import { railPanel } from '../parts/facade.js';
import { skin, SKIN_PROJECT, SKIN_NO_SHADOW, weatherUniforms } from '../parts/skin.js';
import { COMP } from './layout-buildings.js';

/**
 * 材质：kit 第二轮的 skin({ rich: true })（砌缝、风化水渍、瓦片、木纹 + 法线贴图），再加一个 'interior'：
 * 洞口、敞廊、大窗里面的室内——暗而暖（参考图里洞口里面是深色、带一点暖光的），不受阴影图影响也不会发黑。零件里的 'dark' 在这里统一换成它。
 */
let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const interior = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.075, 0.055, 0.038), emissive: new THREE.Color(0.022, 0.013, 0.006), roughness: 1, metalness: 0, vertexColors: true });
  interior.name = 'buildings:interior';
  MATS = { ...skin({ rich: true }), interior };
  return MATS;
}
import { height } from './terrain.js';
import { addComplex } from './terraces.js';
import { capRoof } from '../parts/building.js';

const BASE = [0.90, 0.90, 0.92];   // 台基：比墙略灰的白石

const MAKE = {
  vaultHall(p, k = {}) {
    // colonnade：檐下正面墙上的一排小拱洞（有大洞口时也可以开）；length / depth 可以在 look 里改（体量仍以 p 为准给地形、植被）
    const col = k.colonnade;
    const q = { ...p, length: k.length ?? p.length, depth: k.depth ?? p.depth, wallH: k.wallH ?? p.wallH, rise: k.rise ?? p.rise,
      arches: col ? col.n : k.lunettes ? 0 : p.arches, archSpan: col ? col.w : p.archSpan, archSpring: col ? col.spring : p.archSpring,
      lunettes: k.lunettes || null, over: k.over ?? 1.2, profile: k.profile || 'ellipse', apse: k.apse || [], roofTint: k.roofTint || null, trim: k.trim ?? { crest: 0.9 }, open: k.open ? { ...k.open, key: k.colKey || 'stone' } : null, hip: k.hip || [], hipSlope: k.hipSlope ?? 1, ridgeZ: k.ridgeZ ?? 0 };
    const bag = vaultHall(q), D = q.depth / 2;
    // 大洞口里的栏杆、洞口两侧墙上的一排小窗（暗的薄片略凸出墙面）
    if (k.lunettes && !k.open) for (const x of k.lunettes.xs) {
      const r = k.lunettes.r, y = (q.podium || 0) + q.wallH + (k.lunettes.lift ?? 0.3);
      bag.add('rail', railPanel(x - r + 0.2, x + r - 0.2, y, D + (k.lunettes.out ?? 1) - 0.25, 1.1));
    }
    if (k.roof) bag.rekey({ roof: k.roof });
    // 第五轮：屋脊上一排金色的小尖饰（逆光里一串亮点），四坡那一端的尖上一个金球
    if (k.open && q.profile === 'gable') {
      const yR = (q.podium || 0) + q.wallH + q.rise, zR = k.ridgeZ ?? 0, L = q.length / 2, x0 = (q.hip || []).includes(-1) ? -L + 3 : -L, x1 = (q.hip || []).includes(1) ? L - 3 : L;
      for (let x = x0; x <= x1 + 0.01; x += 3) bag.add('metal', cyl(0.03, 0.12, 1.2, 5).translate(x, yR, zR));
      for (const x of [x0, x1]) bag.add('metal', new THREE.SphereGeometry(0.35, 8, 6).translate(x, yR + 0.4, zR));
    }
    if (k.below) bag.add('stone', box(q.length + 2.2, k.below, q.depth + 2.2).translate(0, -k.below, 0), null, BASE);
    if (q.podium) bag.add('stone', box(q.length + 2.0, 0.3, q.depth + 2.0).translate(0, q.podium - 0.3, 0), null, [1.06, 1.06, 1.06]);   // 台基的压顶
    return bag;
  },
  gableHouse(p, k = {}) {
    const apex = p.wallH + p.roofH, floors = k.floors || Array.from({ length: Math.max(1, Math.floor((apex - 3) / 4.2) + 1) }, (_, i) => i * 4.2);
    const bag = gableHall({ width: p.width, length: p.length, wallH: p.wallH, roofH: p.roofH, eave: k.eave ?? 1.2, verge: [1.8, 0.4], finial: Math.min(4, 1.6 + p.roofH * 0.2), crest: 0.5, floors,
      roofTint: k.roofTint || null, front: { back: 2.2, bay: k.bay ?? Math.min(3.6, p.width / 3), spring: k.spring ?? 2.1, deck: k.deck ?? 0.9, brace: 1.1, great: k.great || null, balcony: k.balcony || null },
      sides: { bay: 3.8, w: 1.2 }, dormers: k.dormers || null, below: 6, frame: 0.28, trim: k.trim ?? { horns: 1.0 } });
    if (k.wall) bag.rekey({ stone: k.wall });
    if (k.roof) bag.rekey({ roof: k.roof });
    // 第五轮：有色的点缀——敞廊后面正中一扇暖色的木门（带一圈白石门框）
    bag.add('wood', box(1.5, 2.6, 0.12).translate(0, 0, p.length / 2 - 2.35), null, [1.15, 0.95, 0.75]);
    bag.add('ivory', box(1.9, 2.9, 0.1).translate(0, 0, p.length / 2 - 2.42));
    // 山尖上的小尖塔（B1）：apexSpire = { w, h, roof }，坐在前山墙的山尖上
    if (k.apexSpire) {
      const s = k.apexSpire, y = apex - 0.6, z = p.length / 2 - 1.2;
      bag.add('stone', new THREE.CylinderGeometry(s.w / 2, s.w / 2, s.h, 8).translate(0, y + s.h / 2, z));
      bag.add('stone', new THREE.CylinderGeometry(s.w / 2 + 0.3, s.w / 2 + 0.3, 0.35, 8).translate(0, y + s.h, z));
      bag.add('roof', capRoof({ r: s.w / 2 + 0.35, h: s.roof, kind: 'bud', sides: 8 }).translate(0, y + s.h + 0.3, z), null, k.roofTint || null);
    }
    return bag;
  },
  pad() { return null; },   // 只压地形、让树的条目
  gableBag(p, k = {}) {   // 屋脊沿局部 x 的长屋：gableHall 转 90°
    const bag = gableHall({ width: p.d, length: p.w, wallH: p.wallH, roofH: p.roofH, eave: 1.0, verge: [1.2, 1.2], finial: 2.0, crest: 0.5, floors: [0, 4.2],
      roofTint: k.roofTint || null, front: { back: 1.8, bay: 3.0, deck: 0.8 }, rear: { back: 1.8, bay: 3.0, deck: 0.8 }, sides: { bay: 3.6, w: 1.3 }, dormers: { n: Math.round(p.w / 7), sides: [-1], at: 0.25 }, below: 6, frame: 0.25, trim: {} });
    if (k.wall) bag.rekey({ stone: k.wall });
    const out = new Bag(); out.addBag(bag, new THREE.Matrix4().makeRotationY(Math.PI / 2));
    return out;
  },
  tower(p, k = {}) {
    const lh = p.belfry ? Math.max(3, p.belfry * 1.5) : 0, body = p.h - (lh ? lh + 0.8 : 0), n = k.stages || (body > 14 ? 2 : 1), stages = [];
    for (let i = 0; i < n; i++) stages.push({ w: p.w * (1 - 0.08 * i), h: body / n, windows: p.w > 2.8 ? 1 : 0 });
    const kind = k.roof && k.roof !== 'cream' ? k.roof : ({ onion: 'bud', bell: 'bell', cone: 'cone' })[p.roof.kind] || 'cone';
    const bag = spireTower({ sides: p.sides, stages, lantern: lh ? { h: lh, w: stages[n - 1].w + 0.3 } : null, roof: { kind, h: p.roof.h, over: p.roof.over }, needle: Math.max(1.2, p.roof.h * 0.3), below: 4, core: 'dark', frame: 0.2, pinnacles: Math.min(2.4, 0.5 * p.w) });
    if (k.roof === 'cream') bag.rekey({ roof: 'cream' });
    return bag;
  },
};

/**
 * 桥面离地够不够：桥面中线（两端各让 10%）上每处 桥面高 - height() 的最小值 ≥ need 时取 k = 1；
 * 否则从 1 往下每次减 0.02 试（到 0.78 为止），取第一个够的 k，都不够就取最好的那个。k 是"沿视线往镜头拉"的比例（桥上每一点 p → eye + (p - eye)·k）。
 * 地形是别人的：建筑台基压平的地面常常比表里的桥面高（合并后 B10a、B4a、B4b 大半埋在地里），所以按 height() 自适应，不写死。
 */
function settle(br, need) {
  const E = CAM.eye;
  let best = 1, bestC = -1e9;
  // height() 不便宜（约 0.4 毫秒一次），所以只试 12 个 k、每个 k 查 5 处：最多 240 次
  for (let k = 1; k >= 0.78 - 1e-9; k -= 0.02) {
    let c = 1e9;
    for (let t = 0.1; t <= 0.9 + 1e-9; t += 0.2) {
      const q = [0, 1, 2].map((i) => E[i] + (br.pa[i] + (br.pb[i] - br.pa[i]) * t - E[i]) * k);
      c = Math.min(c, q[1] - height(q[0], q[2]));
    }
    if (c >= need) return k;
    if (c > bestC) { bestC = c; best = k; }
  }
  return best;
}

/**
 * 第四轮：材料和颜色的变化。参考图里：石基座、挡土墙是带风化的灰白 / 暖灰石（ashlar、stoneW），亭阁和长屋的柱、拱是更白更光洁的石（marble），
 * 木构山墙是青灰的木（timber）带浅色花格（timberLattice），屋面有偏粉的浅奶油大屋面（roofCream）、蓝灰板瓦（roofSlate）、深一些的青灰尖顶（roofDark），
 * 尖饰和屋脊饰是金属（gilt / copper），有的墙是抹灰（plaster）。下表按建筑的种类给缺省的材料，look.mat 可以逐栋改；
 * 同一种材料在不同建筑之间再乘一个顶点色（PALETTE，按 id 取），所以每栋楼的明度、冷暖都略有不同。
 */
const MATS_BY_KIND = {
  vaultHall: { stone: 'ashlar', ivory: 'marble', cream: 'roofCream', roof: 'roofCream', metal: 'gilt' },
  gableHouse: { bluewood: 'timber', stone: 'ashlar', roof: 'roofSlate', lattice: 'timberLattice', metal: 'gilt' },
  gableBag: { bluewood: 'timber', stone: 'plaster', roof: 'roofSlate', lattice: 'timberLattice', metal: 'gilt' },
  tower: { stone: 'stoneW', roof: 'roofDark', cream: 'roofCream', metal: 'copper' },
};
const PALETTE = [[1.05, 1.0, 0.91], [0.93, 0.96, 1.0], [1.0, 0.98, 0.95], [0.88, 0.88, 0.89], [1.07, 1.03, 0.95], [0.97, 0.94, 0.9]];
const hashId = (id) => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
/** 给袋子里这些键的几何体都乘一个顶点色（没有顶点色的补白色）。 */
function tintKeys(bag, keys, rgb) {
  for (const k of keys) for (const g of bag.parts.get(k) || []) {
    const n = g.attributes.position.count;
    let c = g.attributes.color;
    if (!c) { c = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3); g.setAttribute('color', c); }
    for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * rgb[0], c.getY(i) * rgb[1], c.getZ(i) * rgb[2]);
  }
}

export function build(stage) {
  const bag = new Bag(), zones = [];
  for (const b of LAYOUT.buildings) {
    const part = MAKE[b.kind](b.p, b.look || {});
    if (!part) continue;
    const look = b.look || {}, mat = { ...(MATS_BY_KIND[b.kind] || {}), ...(look.mat || {}) }, h = hashId(b.id);
    part.rekey(mat);
    // 同一材料在不同建筑之间的明度 / 冷暖差：墙体按 id 取一个调色，屋面另取一个更小的明度差
    tintKeys(part, ['ashlar', 'stoneW', 'plaster', 'timber', 'marble'], PALETTE[h % PALETTE.length]);
    // 木构山墙：参考图里是浅的青灰木（不是深色），整体提一档
    tintKeys(part, ['timber'], [1.5, 1.5, 1.55]);
    const rv = 0.9 + 0.2 * ((h >>> 8) % 7) / 6;
    tintKeys(part, ['roofSlate', 'roofDark'], [rv, rv, rv * 1.02]);
    bag.addBag(part, place(b.pos[0], b.pos[1], b.pos[2], CAM.yaw + (b.rot || 0)));
    // 风化用的"这栋楼的范围"：底面高、檐口高（墙脚苔带、檐下水渍按它算）
    const p = b.p || {}, size = Math.max(p.length || 0, p.depth || 0, p.width || 0, p.w || 0, p.d || 0, look.length || 0, look.depth || 0, 4);
    zones.push({ x: b.pos[0], z: b.pos[2], r: size / 2 + 2, base: b.pos[1], eave: b.pos[1] + (look.wallH ?? p.wallH ?? p.h ?? 6) });
  }
  for (const br of LAYOUT.bridges) {
    const p = { pier: 1.0, deckThick: 0.7, below: 14, ...br.p };
    const n = p.n, bay = (br.length + 2) / (n + 0.25);
    p.bay = bay; p.pier = Math.min(p.pier, bay * 0.3);
    const w = bay - p.pier, rise = p.rise ?? (p.kind === 'round' ? w / 2 : w * 0.8);
    const top = p.spring + rise + p.deckThick;
    // 桥在地面以上要露出拱洞：按 height() 查，不够就沿视线把整座桥往镜头拉（缩放 k）——画面上的位置和大小不变，只是实际尺寸乘 k
    //   要求：桥面以下至少露出 桥面厚 + 半个多拱高（拱顶那一段弧看得见，才读得出是拱桥）
    const k = settle(br, p.deckThick + 0.55 * rise + 0.6);
    const E = CAM.eye, mid = br.mid.map((v, i) => E[i] + (v - E[i]) * k);
    // 局部原点在底边中点；把桥面中线中点对到 mid
    const m = place(0, 0, 0, br.yaw, k, 0, br.slope);
    const off = new THREE.Vector3(0, top, 0).applyMatrix4(m);
    m.setPosition(mid[0] - off.x, mid[1] - off.y, mid[2] - off.z);
    bag.addBag(arcadeBridge(p), m);
  }
  // 连接件：岩台、广场、门楼、拱桥、高架拱廊、小路、小亭子（terraces.js）
  const complex = addComplex(bag, stage);
  zones.push(...(complex.zones || []));
  // 剩下的通用键：石（挡土墙、广场、桥、门楼的基座）→ 带风化的砌石；白石 → 大理石；金属 → 金；没换过的屋面 → 蓝灰板瓦
  bag.rekey({ dark: 'interior', stone: 'stoneW', ivory: 'marble', metal: 'gilt', roof: 'roofSlate', cream: 'roofCream' });
  const root = bag.build({ name: 'buildings', materials: materials(), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW });
  root.add(...complex.meshes);
  // 整体提亮：参考图里建筑群的石材是偏暖的浅灰白、受光面很亮（逆光的机位下这些面多半只吃天光，看上去发灰），按材质给顶点色乘一个倍数
  // 【补光】这个倍数是为了补偿光照（见 layout-buildings.js 的 COMP），light 调完光以后回调
  const LIFT = COMP.lift;
  // 风化（kit 的 weatherize 的做法，但按每个顶点落在哪栋楼的范围里取那栋楼的底面 / 檐口高——所有楼合在一个网格里）
  for (const m of root.children) {
    if (!m.isMesh) continue;
    const P = m.geometry.attributes.position, aW = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      let best = null, bd = 1e9;
      for (const q of zones) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r && d < bd && y > q.base - 12) { bd = d; best = q; } }
      if (best) { aW[i * 2] = Math.max(0, y - best.base) + 1; aW[i * 2 + 1] = Math.max(0, best.eave - y) + 1; }
    }
    m.geometry.setAttribute('aW', new THREE.BufferAttribute(aW, 2));
  }
  for (const m of root.children) {
    const k = m.isMesh && LIFT[m.material.name], c = k && m.geometry.attributes.color;
    if (!c) continue;
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]);
  }
  // 第五轮：材料的基色拉开（这是反照率的设计，不是补光）：亭阁的白石更白、基座暖灰、木构青蓝灰、三种屋面分别偏粉 / 蓝灰 / 墨绿青、金饰更暖
  const BASE_TINT = { 'skin:marble': [1.2, 1.18, 1.14], 'skin:ashlar': [1.06, 0.98, 0.86], 'skin:plaster': [1.05, 1.0, 0.9], 'skin:timber': [0.8, 1.0, 1.32],
    'skin:roofSlate': [0.76, 0.92, 1.18], 'skin:roofDark': [0.52, 0.82, 0.74], 'skin:roofCream': [1.16, 0.97, 0.9], 'skin:gilt': [1.15, 1.02, 0.7] };
  for (const m of root.children) {
    const k = m.isMesh && BASE_TINT[m.material.name], c = k && m.geometry.attributes.color;
    if (!c) continue;
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]);
  }
  // 第六轮：同一栋楼内部也不要是一个颜色——按 2.5 米见方的格子（每个三角形取它重心落在哪一格）给一点随机的明度 / 冷暖偏差：
  // 不同的墩、墙段、平台、台阶各不相同（远看是一块块的深浅），拼缝处不必对齐
  const VAR = new Set(['skin:stoneW', 'skin:ashlar', 'skin:marble', 'skin:plaster', 'skin:paving', 'skin:timber', 'skin:roofSlate', 'skin:roofCream', 'skin:roofDark']);
  const h3 = (a, b, c) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (const m of root.children) {
    if (!m.isMesh || !VAR.has(m.material.name)) continue;
    const P = m.geometry.attributes.position, c = m.geometry.attributes.color, amp = m.material.name.includes('roof') ? 0.12 : 0.2;
    if (!c) continue;
    for (let i = 0; i + 2 < P.count; i += 3) {
      const cx = Math.floor((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 7.5), cy = Math.floor((P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 7.5), cz = Math.floor((P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 7.5);
      const r = h3(cx, cy, cz), r2 = h3(cx + 17, cy - 5, cz + 3), k = 1 + amp * (r - 0.5), warm = 0.05 * (r2 - 0.5);
      for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k * (1 + warm), c.getY(j) * k, c.getZ(j) * k * (1 - warm));
    }
  }
  // 墙脚苔痕、檐下水渍加强到远看也读得出（kit 的风化着色器的全局强度）
  weatherUniforms.uMoss.value = 1.8; weatherUniforms.uStain.value = 1.8;
  for (const m of root.children) if (m.isMesh && m.material.transparent) m.renderOrder = -1;
  root.userData.triangles = bag.triangles;
  // 调试：?hide=plants,water,figures 把这些部分藏起来，看清建筑群本身（只在给了这个参数时起作用）
  const hide = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hide') : null;
  if (hide) root.userData.update = () => { for (const n of hide.split(',')) { const o = stage.scene.getObjectByName(n); if (o) o.visible = false; } };
  return root;
}
