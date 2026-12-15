// 图一的建筑：按 layout-buildings.js 的 BUILDINGS 表逐条用 parts/ 里的零件生成（山墙大屋、细高的塔、穹顶亭、弧形长廊平台、石拱桥、栈道）。
// 全部建筑合进一个袋子：每种材质一个网格（石、屋面、洞里的暗、栏杆 / 窗棂 / 花格的薄片……），所以整组建筑只有几次绘制。
//
// 接口：
//   buildBuildings()   返回 THREE.Group。子物体里：每栋建筑一个（空的）子 Group，name = 编号（'B1'、'B2'…），
//                      userData.anchors = { top, center, eave, mid }（世界坐标 THREE.Vector3，对构图的地标用），userData.info = 表里那一条；
//                      另有若干网格（name 'buildings:stone' 等），是所有建筑按材质合并后的几何。
//   footprints()       建筑占地的圆 [{ id, x, z, y 底面高, top 总高, r, rx, rz }]（植被用来让开房子、不挡房子）。不建几何。
//                      长条形的建筑（长屋、长廊）拆成沿长度方向的几个圆，id 相同。
//   baseY(b)           这栋建筑的底面高度：b.y，缺省取地面高度。
// 读 layout-buildings.js 的 BUILDINGS 和 terrain.js 的 height。零件、贴图、材质都在 ../parts/（三个场景共用）。
// 换某一类建筑的做法：改下面 MAKERS 里对应的函数或 parts 里的零件；数据表不用动。
import * as THREE from 'three';
import { Bag, place, tube } from '../parts/util.js';
import { gableHall, spireTower, vaultHall } from '../parts/building.js';
import { domePavilion } from '../parts/gazebo.js';
import { terraceGallery } from '../parts/gallery.js';
import { leafBridge } from '../parts/bridge.js';
import { extrude } from '../parts/arch.js';
import { SKIN_PROJECT, SKIN_NO_SHADOW, weatherUniforms } from '../parts/skin.js';
import { rimWall, forecourt } from './x-build-terrace.js';
import { materials, splitStone, tintKeys, jitterPieces, cellVariation, zoneWeather, hashId } from './x-build-skin.js';
import { BUILDINGS } from './layout-buildings.js';
import { height } from './terrain.js';

export const baseY = (b) => (b.y != null ? b.y : height(b.x, b.z));

const towerTop = (p) => p.stages.reduce((a, s) => a + s.h, 0) + (p.lantern ? (p.lantern.h ?? 5) + 0.8 : 0) + p.roof.h + Math.max(0, (p.needle || 0) - 0.4);

/**
 * 细部（第三代起）：这个距离上读得出的轮廓——檐口的出挑、角上的壁柱、层间腰线、勒脚、檐角翘起、洞口的券脸 / 窗框、塔身每段的线脚和尖饰、
 * 长廊拱洞里的暗室内。全部是 parts 里零件已有的参数（只读调用），体量不变；look.detail 可以逐栋覆盖。
 */
const DETAIL = {
  hall: { trim: { pilaster: 0.9, course: 0.4, plinth: 1.2, cornice: 0.7, horns: 1.1 }, frame: 0.34 },
  vault: { trim: { crest: 0.9 } },
  tower: (p) => ({ frame: 0.26, core: 'dark', pinnacles: Math.min(2.4, 0.45 * p.stages[p.stages.length - 1].w) }),
  gallery: { interior: true },
};

// 每种 type 返回 { bag, anchors: { top, center, eave, mid }（局部坐标）, top: 总高 }。占地另见下面的 footShape。
// 局部坐标原点在底面中心（bridge / walk 例外：直接用世界坐标）。
const MAKERS = {
  hall(b) {
    const p = { ...b.p, roofTint: b.look ? null : b.p.roofTint }, apex = p.wallH + p.roofH, L = p.length / 2;
    // 第二轮：参考图里屋檐出挑很大、檐下一道深影，是远看读出轮廓的主要原因——出檐放大到 1.5 倍（屋面本身的体量不变）
    return { bag: gableHall({ ...p, ...DETAIL.hall, eave: (p.eave ?? 1.2) * 1.5, ...(b.look?.detail || {}) }), top: apex,
      anchors: { top: b.top === 'mid' ? [0, apex, 0] : [0, apex, L], center: [0, apex / 2, L], eave: [0, p.wallH, L], mid: [0, apex / 2, 0] } };
  },
  vault(b) {
    const p = b.p, top = p.wallH + p.rise;
    const bag = vaultHall({ ...p, lunettes: b.lunettes || null, ...DETAIL.vault, ...(b.look?.detail || {}) });
    // 弧顶上的横肋（look.ribs = 根数）：沿筒拱的剖面（和 vaultHall 的椭圆剖面同一条：z = sp·cos a，y = wallH − over/2 + rise·sp/D·sin a）略浮出屋面，
    // 远看是一道道受光的亮线和它们的影子，大片光滑的屋面才不像一块平板
    if (b.look?.ribs) {
      const D = p.depth / 2, ov = p.over ?? 0.6, sp = D + ov + 0.05, rr = p.rise * sp / D, L = p.length / 2 + ov, n = b.look.ribs;
      for (let i = 0; i < n; i++) {
        const x = -L + 0.6 + (2 * L - 1.2) * i / (n - 1), pts = [];
        for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; pts.push([x, p.wallH - ov * 0.5 + (rr + 0.12) * Math.sin(a), (sp + 0.12) * Math.cos(a)]); }
        bag.add('marble', tube(pts, 0.22, 5));
      }
    }
    return { bag, top,
      anchors: { top: [0, top, 0], center: [0, top / 2, p.depth / 2], eave: [0, p.wallH, p.depth / 2], mid: [0, top / 2, 0] } };
  },
  tower(b) {
    const p = b.p, top = towerTop(p), w = p.stages[0].w, h = p.stages.reduce((a, s) => a + s.h, 0);
    return { bag: spireTower({ ...p, ...DETAIL.tower(p), ...(b.look?.detail || {}) }), top,
      anchors: { top: [0, top, 0], center: [0, h / 2, w / 2], eave: [0, h, w / 2], mid: [0, top / 2, 0] } };
  },
  dome(b) {
    const p = b.p, spring = p.base + 0.35 + p.colH + 0.5, top = spring + p.domeH;
    return { bag: domePavilion(p), top,
      anchors: { top: [0, top, 0], center: [0, spring, 0], eave: [0, spring, p.r], mid: [0, top / 2, 0] } };
  },
  gallery(b) {
    const p = b.p, g = terraceGallery({ ...p, ...DETAIL.gallery, ...(b.look?.detail || {}) }), top = p.deck + p.arcadeH + p.gablet;
    const P = (i, y, out = 0) => { const q = g.at(i), a = q.rot * Math.PI / 180; return [q.x + Math.sin(a) * out, y, q.z + Math.cos(a) * out]; };
    const mid = (p.bays - 1) / 2, e = b.eaveAt || [mid, p.deck + p.arcadeH, 0.2];
    return { bag: g.bag, top, anchors: { top: P(mid, top), center: P(mid, p.deck / 2), eave: P(e[0], e[1], e[2]), mid: P(mid, p.deck, -p.depth / 2) } };
  },
};

/** 桥：把 leafBridge 摆到两个桥头之间（桥面两头的高度取两个桥头的平均）。 */
function bridge(b) {
  const [ax, ay, az] = b.a, [bx, by, bz] = b.b, span = Math.hypot(bx - ax, bz - az), y = (ay + by) / 2;
  const M = place((ax + bx) / 2, y, (az + bz) / 2, -Math.atan2(bz - az, bx - ax) * 180 / Math.PI);
  const crown = [0, b.p.rise, 0];
  return { bag: leafBridge({ ...b.p, span }), M, anchors: { top: crown, center: [0, b.p.rise - 1, 0], eave: crown, mid: crown } };
}
/** 栈道：贴着岩壁的一条窄路，路面 + 外侧栏杆 + 往下砌的挡墙。pts 是路面中线；y 为 null 的点贴着地面（坡度限制在 1:3 以内，从最后一个点往回推）。 */
function walk(b) {
  const bag = new Bag(), w = b.w ?? 2.4, pts = b.pts.map(([x, y, z]) => [x, y ?? height(x, z) + 0.3, z]);
  for (let i = pts.length - 2; i >= 0; i--) if (b.pts[i][1] == null) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]) / 3;
    pts[i][1] = Math.min(pts[i + 1][1] + d, Math.max(pts[i + 1][1] - d, pts[i][1]));
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), yaw = -Math.atan2(z1 - z0, x1 - x0) * 180 / Math.PI;
    const M = place(x0, 0, z0, yaw), lo = Math.min(y0, y1) - 7;
    // 竖直的墙体，顶面顺着坡（侧面轮廓沿路宽挤出）
    bag.add('stone', extrude([[-0.15, y0], [L + 0.15, y1], [L + 0.15, lo], [-0.15, lo]], w), M);
    const g = new THREE.BufferGeometry(), zr = w / 2 - 0.08;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, y0, zr, L, y1, zr, L, y1 + 1, zr, 0, y0, zr, L, y1 + 1, zr, 0, y0 + 1, zr], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, Math.round(L), 0, Math.round(L), 1, 0, 0, Math.round(L), 1, 0, 1], 2));
    g.computeVertexNormals();
    bag.add('rail', g, M);
  }
  const a = pts[Math.floor(pts.length / 2)];
  return { bag, M: new THREE.Matrix4(), anchors: { top: a, center: a, eave: a, mid: a } };
}

/**
 * 材料（第一代起）：skin({ rich: true }) + x-build-skin.js 的远景宏观层。零件里的 'stone' 按形状拆成 墙 / 线脚 / 基座（splitStone），
 * 各栋按 look.mat（layout-buildings.js）换成不同的材料，再乘整栋楼的调色 look.tint 和每块墙段的随机偏差。
 * 缺省做法按 type（下表），look.mat 逐项覆盖：{ wall, trim, base, slab, roof, metal }。
 */
const MAT_BY_TYPE = {
  // 第二轮（对过参考图）：全部暖色系——墙是米金 / 浅赭的抹灰和大块石，屋面是浅奶油（roofCream）和金褐的木瓦（cream），没有冷灰、灰蓝、铜绿
  hall: { wall: 'plaster', trim: 'marble', base: 'ashlar', roof: 'roofCream', metal: 'gilt' },
  vault: { wall: 'plaster', trim: 'marble', base: 'ashlar', roof: 'roofCream', metal: 'gilt' },
  tower: { wall: 'ashlar', trim: 'marble', base: 'ashlar', roof: 'roofCream', metal: 'gilt' },
  dome: { wall: 'marble', trim: 'marble', base: 'ashlar', roof: 'cream', metal: 'gilt' },
  gallery: { wall: 'ashlar', trim: 'marble', base: 'oldstone', roof: 'roofCream', metal: 'gilt' },
  bridge: { wall: 'ashlar', trim: 'ashlar', base: 'oldstone' },
  walk: { wall: 'oldstone', trim: 'ashlar', base: 'oldstone' },
};
const WALLS = ['plaster', 'ashlar', 'stoneW', 'oldstone', 'marble', 'timber'], ROOFS = ['roofSlate', 'roofDark', 'roofCream', 'copper', 'cream'];

function dress(b, bag) {
  const look = b.look || {}, m = { ...MAT_BY_TYPE[b.type], ...(look.mat || {}) }, h = hashId(b.id);
  splitStone(bag, { wall: m.wall, trim: m.trim, base: m.base, slab: m.slab || null });
  bag.rekey({ cream: 'roofCream' });   // 零件自带的 cream 先归到 roofCream，再把 roof 换成这栋的屋面（可能就是 'cream'）
  bag.rekey({ roof: m.roof || 'roofCream', metal: m.metal || 'gilt', dark: 'interior', ivory: 'marble' });
  // 整栋楼的调色（look.tint 缺省按 id 取一个），屋面另一个（look.roofTint）
  // 反照率的设计（不是补光）：rich 的贴图平均偏暗，象牙色的墙、白石线脚要比岩体明显亮
  const LIFT = { plaster: [1.4, 1.33, 1.18], ashlar: [1.3, 1.23, 1.11], stoneW: [1.28, 1.23, 1.15], marble: [1.3, 1.27, 1.19], oldstone: [1.05, 1.03, 1.0] };
  for (const [k, v] of Object.entries(LIFT)) tintKeys(bag, [k], v);
  const PAL = [[1.06, 1.0, 0.9], [0.94, 0.96, 1.0], [1.02, 0.98, 0.93], [0.88, 0.87, 0.86], [1.08, 1.02, 0.92], [0.97, 0.93, 0.88]];
  tintKeys(bag, [m.wall], look.tint || PAL[h % PAL.length]);
  const rv = 0.86 + 0.28 * ((h >>> 7) % 9) / 8;
  tintKeys(bag, ROOFS, look.roofTint || [rv, rv * 0.99, rv * 0.97]);
  // 两翼的瓦面压入侧影，长廊和朝阳的石线脚保留金色高光。
  tintKeys(bag, ROOFS, b.id.startsWith('B6') ? [.59,.62,.64] : [.81,.72,.65]);
  tintKeys(bag, WALLS, b.type === 'gallery' ? [1.41,1.1,.93] : [1.14,1.0,.92]);
  // 墙段级：每一块墙、塔段、屋面片各自略深略浅、略冷略暖
  jitterPieces(bag, WALLS, h, look.jitter ?? 0.14, 0.06);
  jitterPieces(bag, ROOFS, h + 1, 0.10, 0.04);
  jitterPieces(bag, ['marble'], h + 2, 0.06, 0.03);
}

export function buildBuildings() {
  const all = new Bag(), groups = [], zones = [];
  for (const b of BUILDINGS) {
    let made, M;
    if (b.type === 'bridge') { made = bridge(b); M = made.M; }
    else if (b.type === 'walk') { made = walk(b); M = made.M; }
    else {
      const make = MAKERS[b.type];
      if (!make) { console.warn('未知的建筑类型', b.type, b.id); continue; }
      made = make(b); M = place(b.x, baseY(b), b.z, b.rot || 0);
    }
    dress(b, made.bag);
    all.addBag(made.bag, M);
    const g = new THREE.Group(); g.name = b.id; g.userData.info = b;
    g.userData.anchors = Object.fromEntries(Object.entries(made.anchors).map(([k, p]) => [k, new THREE.Vector3(...p).applyMatrix4(M)]));
    groups.push(g);
    if (b.type !== 'bridge' && b.type !== 'walk') {
      const fs = footShape(b), y = baseY(b), r = Math.max(...fs.foot.map((f) => Math.hypot(f.x, f.z) + f.r)) + 3;
      const eave = b.type === 'hall' ? b.p.wallH : b.type === 'vault' ? b.p.wallH : b.type === 'gallery' ? b.p.deck + b.p.arcadeH : b.type === 'tower' ? b.p.stages.reduce((a, s) => a + s.h, 0) : b.p.base;
      zones.push({ id: h32(b.id), x: b.x, z: b.z, r, base: y, eave: y + eave });
    }
  }
  // 岩台边上的人工石边（胸墙 + 压顶 + 墩子 + 砌石裙）、山墙大屋前的铺地前庭：建筑和岩台连成一体（x-build-terrace.js）
  const site = new Bag();
  for (const r of SITE.rims) rimWall(site, r);
  for (const id of SITE.forecourts) { const b = BUILDINGS.find((q) => q.id === id); if (b) forecourt(site, b); }
  jitterPieces(site, ['ashlar', 'oldstone'], 77, 0.12, 0.05);
  tintKeys(site, ['ashlar'], [1.1, 1.0, 0.86]); tintKeys(site, ['marble'], [1.1, 1.02, 0.9]);
  all.addBag(site);
  const root = all.build({ name: 'buildings', materials: materials(), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW });
  root.userData.triangles = all.triangles;
  // 风化：每个顶点按落在哪栋楼的范围里取那栋楼的底面 / 檐口高（skin 的墙脚苔带、檐下水渍 + x-build-skin 的大水渍、泛潮带都读它）
  zoneWeather(root, zones);
  // 格子级（合并后，世界坐标）：4 米和 9 米两档格子，墙面一块块深浅、屋面补过的大片
  // 第二轮：格子级的偏差是按三角形算的，大三角形上会变成矩形补丁——屋面不再用（斑驳全交给着色器里的连续噪声），墙面只留很小的幅度
  cellVariation(root, {
    'skin:plaster': [[6, 0.05, 0.03]], 'skin:ashlar': [[6, 0.05, 0.03]], 'skin:rubble': [[6, 0.06, 0.03]], 'skin:marble': [[6, 0.03, 0.02]],
  });

  // 墙脚苔痕、檐下水渍加强到远看也读得出（skin 的全局强度；这个页面只有这个场景）
  weatherUniforms.uMoss.value = 1.2; weatherUniforms.uStain.value = 1.2;   // 第二轮第三代：参考图里建筑整体是亮的，脏而不黑，从 1.8 收回
  // 第九代：暗面里的墙偏绿发脏（天光本来就偏灰绿），地衣苔斑收一点
  weatherUniforms.uLichen.value = 0.3;
  // 第二轮：skin 自己的色相斑有一半是偏冷灰的，收一半；暖色的斑交给 x-build-skin 的远景层
  weatherUniforms.uHue.value = 0.5;
  // 带 alpha 的薄片（栏杆、窗棂、花格）不写深度：让它们在半透明的那一遍里最先画，后面的水雾才能正确地盖在它们上面
  for (const m of root.children) if (m.isMesh && m.material.transparent) m.renderOrder = -1;
  for (const g of groups) root.add(g);
  return root;
}
/** 人工石构的位置（岩台的中心、台面高、扫哪一段边）。边本身按 height() 找，地形改了跟着改。 */
const SITE = {
  rims: [
    // 第二轮：参考图里主台地边上没有一圈白墙（建筑直接坐在长满树的岩台上），去掉；右边那栋楼下面看得到一段砌石的基座，保留，但不要白压顶和墩子、颜色接近岩石
    // 第三代：右台那段石裙在画面上读成一条横带（参考图里那栋楼下面是它自己的基座 + 岩石和树），也去掉；rimWall 留着备用

  ],
  forecourts: ['B1', 'B1b', 'B1e', 'B1f'],
};
const h32 = (id) => hashId(id) % 9973;

export function footprints() {
  const out = [];
  for (const b of BUILDINGS) {
    const make = MAKERS[b.type];
    if (!make) continue;                                 // 桥、栈道不占地
    const made = footShape(b), y = baseY(b), a = (b.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    for (const f of made.foot) out.push({ id: b.id, x: b.x + f.x * c + f.z * s, z: b.z - f.x * s + f.z * c, y, top: made.top, r: f.r + 1.5, rx: null, rz: null });
  }
  return out;
}
/** 只算占地和总高，不建几何（footprints 用；植被可能在建筑之前调）。 */
function footShape(b) {
  const p = b.p;
  if (b.type === 'hall') {
    const n = Math.max(1, Math.round(p.length / p.width)), foot = [];
    for (let i = 0; i < n; i++) foot.push({ x: 0, z: (i + 0.5) / n * p.length - p.length / 2, r: Math.hypot(p.width, p.length / n) / 2 });
    return { foot, top: p.wallH + p.roofH };
  }
  if (b.type === 'vault') return { top: p.wallH + p.rise, foot: [-1, 1].map((s) => ({ x: s * p.length / 4, z: 0, r: Math.hypot(p.length / 2, p.depth) / 2 })) };
  if (b.type === 'tower') return { top: towerTop(p), foot: [{ x: 0, z: 0, r: p.stages[0].w * 0.75 }] };
  if (b.type === 'dome') return { top: p.base + 0.85 + p.colH + p.domeH, foot: [{ x: 0, z: 0, r: p.r * 1.25 }] };
  // gallery：沿走向每两个开间一个圆
  const foot = [], pts = p.curve || null;
  if (pts) {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.ceil(p.bays / 2), bay = c.getLength() / p.bays;
    for (let i = 0; i < n; i++) { const q = c.getPointAt((i + 0.5) / n), t = c.getTangentAt((i + 0.5) / n); foot.push({ x: q.x - t.z * (-p.depth / 2 + 1), z: q.z + t.x * (-p.depth / 2 + 1), r: bay + p.depth / 2 }); }
  } else {
    const bay = p.length / p.bays;
    for (let i = 0; i < p.bays; i += 2) {
      const th = (i + 0.5 - (p.bays - 1) / 2) * bay / p.radius;
      foot.push({ x: p.radius * Math.sin(th), z: p.radius * Math.cos(th) - p.radius - p.depth / 2 + 1, r: bay + p.depth / 2 });
    }
  }
  return { foot, top: p.deck + p.arcadeH + p.gablet };
}
