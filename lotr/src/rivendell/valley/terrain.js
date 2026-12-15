// 图一的地形：谷底与河床、后壁脚下的林台、岩岬（主台地 + 前缘 + 右岩体 + 前崖）、W3 雾潭台、左右两道林坡、后壁峭壁（terrain-wall.js）。
//
// 接口（别的部分在用，含义不变）：
//   height(x, z)        地面高度（米），不含后壁。树和房子都靠它落地。纯函数。
//   heightOwner(x, z)   { h, id }：高度和它来自哪一块（'floor'、TERRAIN.mesas / massifs 的 id）。
//   slopeAt(x, z)       地面坡度（高差 / 水平距离）。
//   massifCrest(id, x, z)  到某道林坡山脊线的 { d 水平距离, side 'inner'|'outer', y 山脊高 }（植被用来挑山脊附近的点）。
//   wallZ(x, y)         后壁面在 (x, y) 处的 z。纯函数。
//   buildTerrain(stage) 返回 THREE.Group：子网格的 name 是 'ground'（整张高度场）、'wall'（后壁）、'boulders'（散石）；userData.pickable = true。
// 新增：
//   riverAt(x, z)       谷底河道：{ d 到最近一段中线的距离, hw 那里的半宽 }，离河很远时返回 null。河面高度是 TERRAIN.river.level。
//
// 怎么做的（先体量，再有成因的结构，最后才是表面）：
//   - 平台（岩岬各层、雾潭台、岩包）仍是"圆角矩形 + 四周下降"，顶面高度没动。四周的崖从一道匀坡改成分级的：
//     近垂直的崖面和岩台交替（岩层面），级高和岩台宽度随位置变；平面轮廓叠上岩鼻（脊状噪声）和窄而深的裂隙（噪声的零线），
//     再加 layout 里指定的几道槽（瀑布从里面流下来）。每栋房子脚下（layout-buildings.js 的占地外扩 2.5 米）强制并回平台顶面。
//   - 高度场表现不了真正的垂直面和悬挑，这里不硬做：崖面坡度到 6–8、网格 1.25 米，细于此的岩层、节理在三向投影的贴图里（../rock.js）；
//     后壁是另一回事，见 terrain-wall.js。
//   - 凹处暗、哪里湿、哪里盖着土和苔，是建网格时在 CPU 上看邻域算好、存进顶点属性的（rock.js 的 groundMaterial 只采样）。
//
// 调研（2026-11，都只用于定做法，没有下载任何东西）：
//   - Weiss 等，Triplanar Displacement Mapping for Terrain Rendering（EG 2020，只读了摘要页）：高度场陡面上沿法线再挤出几何体。
//     我们的镜头固定、离得远，后壁直接用"朝镜头位移的平面"就够，岩岬用分级的高度场，没有上曲面细分。
//   - Catlike Coding，Triplanar Mapping（全文）：混合权重先减偏移再取幂、法线用 whiteout 混合。rock.js 的 groundMaterial 照此做。
//   - Unreal 论坛"Cliff displacement/extrusion for more realistic cliffs"（全文）：业内的常规做法是陡坡上另摆崖壁网格；
//     我们没有外部模型，所以把"另一张网格"做成程序化的后壁。
//   - Ghost Recon Wildlands 的地形材质（80.lv 的转述，搜索摘录）：材质由坡度、高度、水流、曲率驱动。这里的顶点属性就是这几样。
//   - Inigo Quilez，voronoi edges（搜索摘录）：F2 − F1 当裂缝线宽度不匀。节理改用一维的不等宽格子，缝宽可控。
import * as THREE from 'three';
import { rng } from '../stage.js';
import { TERRAIN } from './layout-terrain.js';
import { BUILDINGS } from './layout-buildings.js';
import { FALLS } from './layout-water.js';
import { hash2, vnoise2, fbm2, facet2, smooth, groundMaterial, heightfieldAO, boulderGeometry } from '../rock.js';
import { shadeSlabs } from './x-light-shade.js';

const cF = {};
import { wallZ, buildWall } from './terrain-wall.js';

export { wallZ };

// ---------------------------------------------------------------- 噪声（林坡和平台的大弯沿用白模阶段的这一个，轮廓才不变）
function vnoise(x, z) { return vnoise2(x, z); }
/** 三层叠加，约 -0.5 … 0.5。 */
export function fbm(x, z) { return vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 17, z * 2.1 - 9) * 0.3 + vnoise(x * 4.3 - 5, z * 4.3 + 3) * 0.15 - 0.5; }

// ---------------------------------------------------------------- 高度场
const T = TERRAIN;
function sdRoundBox(x, z, m) {
  const dx = Math.abs(x - m.c[0]) - m.h[0] + m.r, dz = Math.abs(z - m.c[1]) - m.h[1] + m.r;
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - m.r;
}
/** 点 (x, z) 是否在多边形 poly（[[x, z]…]）里。 */
function inPoly(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
// 林坡的外侧区域 = 山脊线 + close 里的远点围成的多边形；在里面算外侧，否则算朝山谷的内侧。
const outerPolys = Object.fromEntries(T.massifs.map((m) => [m.id, [...m.crest.map((p) => [p[0], p[2]]), ...m.close]]));
function crestInfo(m, x, z) {
  let best = null;
  const c = m.crest;
  for (let i = 0; i + 1 < c.length; i++) {
    const a = c[i], b = c[i + 1];
    const ex = b[0] - a[0], ez = b[2] - a[2], L2 = ex * ex + ez * ez;
    let t = ((x - a[0]) * ex + (z - a[2]) * ez) / L2; t = Math.min(1, Math.max(0, t));
    const px = a[0] + ex * t, pz = a[2] + ez * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, y: a[1] + (b[1] - a[1]) * t };
  }
  best.side = inPoly(outerPolys[m.id], x, z) ? 'outer' : 'inner';
  return best;
}
const massifById = Object.fromEntries(T.massifs.map((m) => [m.id, m]));
export function massifCrest(id, x, z) { return crestInfo(massifById[id], x, z); }

const segD = new Float64Array(32), segY = new Float64Array(32), SEAM = 14;
/** 林坡在 (x, z) 的高度（不含起伏 lump）；肯定高不过 hBest 时直接返回 -1e9（省掉判断内外侧那一步）。 */
function massifHeight(m, x, z, hBest = -1e9) {
  const c = m.crest;
  let bd = 1e18, by = 0, end = 0;                    // end：最近点是山脊线的起点（-1）/ 终点（1）/ 中间（0）
  for (let i = 0; i + 1 < c.length; i++) {
    const a = c[i], b = c[i + 1];
    const ex = b[0] - a[0], ez = b[2] - a[2];
    let t = ((x - a[0]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = x - a[0] - ex * t, pz = z - a[2] - ez * t, d2 = px * px + pz * pz;
    segD[i] = d2; segY[i] = a[1] + (b[1] - a[1]) * t;
    if (d2 < bd) { bd = d2; by = segY[i]; end = i === 0 && t === 0 ? -1 : i + 2 === c.length && t === 1 ? 1 : 0; }
  }
  bd = Math.sqrt(bd);
  // 山脊线拐弯的凹侧有一条"离两段山脊一样近"的线，两段的脊高不同，只取最近一段的话高度在那里会跳几十米（一道假崖）。
  // 所以脊高按"比最近的远多少"加权平均：离某一段明显更近时和原来一样，只在那条线两侧十几米里过渡。
  if (bd > 6) {
    let sw = 0, sy = 0;
    for (let i = 0; i + 1 < c.length; i++) { const w = Math.exp(-(Math.sqrt(segD[i]) - bd) / SEAM); sw += w; sy += w * segY[i]; }
    by += (sy / sw - by) * smooth(6, 24, bd);                 // 山脊线上和紧挨着它的地方不动（轮廓线不变）
  }
  // 山脊处圆一点：d 小于 round 时按抛物线过渡
  const r = m.round || 12, d = bd < r ? (bd * bd) / (2 * r) + 0 : bd - r / 2;
  if (by - Math.min(m.inner, m.outer) * d <= hBest) return -1e9;
  const out = inPoly(outerPolys[m.id], x, z);
  const hOut = by - m.outer * d - (m.outerCurve || 0) * d * d, hIn = by - m.inner * d;   // 外侧越往下越陡（凸的山坡）
  if (end === 0) return out ? hOut : hIn;
  // 山脊线两头以外，内外侧的分界是"外侧多边形"的那条封口边，不是山脊：两套坡度在那里差几十上百米。
  // 按到封口边的距离在 ±25 米里过渡，免得拉出一道几十米高的假崖（山脊线本身两侧不受影响）。
  const a = end < 0 ? m.close[m.close.length - 1] : c[c.length - 1], b = end < 0 ? c[0] : m.close[0];
  const ax = a[0], az = end < 0 ? a[1] : a[2], bx = b[0], bz = end < 0 ? b[2] : b[1], ex = bx - ax, ez = bz - az;
  let t = ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const sdist = Math.hypot(x - ax - ex * t, z - az - ez * t) * (out ? 1 : -1);
  return hIn + (hOut - hIn) * smooth(-25, 25, sdist);
}

// ---- 谷底的河
const RV = T.river;
const riverBox = (() => {
  const b = [1e9, -1e9, 1e9, -1e9];
  for (const r of RV.reaches) for (const [x, z, w] of r) { b[0] = Math.min(b[0], x - w * 4 - 20); b[1] = Math.max(b[1], x + w * 4 + 20); b[2] = Math.min(b[2], z - w * 4 - 20); b[3] = Math.max(b[3], z + w * 4 + 20); }
  return b;
})();
/** 谷底河道：到最近一段中线的距离 d 和那里的半宽 hw；离河很远（包围盒外）返回 null。 */
export function riverAt(x, z) {
  if (x < riverBox[0] || x > riverBox[1] || z < riverBox[2] || z > riverBox[3]) return null;
  let best = 1e9, d = 0, hw = 0;
  for (const r of RV.reaches) for (let i = 0; i + 1 < r.length; i++) {
    const a = r[i], b = r[i + 1], ex = b[0] - a[0], ez = b[1] - a[1];
    let t = ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez); t = Math.min(1, Math.max(0, t));
    const dd = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t), w = a[2] + (b[2] - a[2]) * t;
    if (dd / w < best) { best = dd / w; d = dd; hw = w; }
  }
  return { d, hw };
}
function floorHeight(x, z) {
  let h = T.floorY + fbm(x / 60, z / 60) * 6;
  const r = riverAt(x, z);
  if (r) {
    const wob = r.hw * (1 + 0.35 * fbm(x / 14 + 3, z / 14));                         // 岸线不是等宽的
    h += (RV.level + 0.9 - h) * (1 - smooth(wob, wob * 2.2 + 8, r.d));              // 河滩：压平到比水面高一点
    h -= (RV.depth + 0.9) * (1 - smooth(wob * 0.5, wob, r.d));                      // 河床
  }
  return h;
}

// ---- 平台
// 每栋房子的占地（外扩 PAD 米）：所在平台在这里强制是平的，轮廓怎么打碎都不会切到房子脚下。
const PAD = 2.5, deg = Math.PI / 180;
// 建筑表（合并后的格式）：hall 山墙宽 p.width × 进深 p.length，vault 长 p.length × 进深 p.depth，tower 取底段的边长，dome 取 p.r。
// 自己写了 y、又和所在平台顶面不一样高的（右岩体那几栋）不在这里管，由 layout-terrain.js 的 platforms 给地方。
const pads = BUILDINGS.map((b) => {
  const q = b.p || {};
  let hx, hz, round = 0;
  if (b.type === 'hall') { hx = q.width / 2; hz = q.length / 2; }
  else if (b.type === 'vault') { hx = q.length / 2; hz = q.depth / 2; }
  else if (b.type === 'tower') hx = hz = ((q.stages && q.stages[0] && q.stages[0].w) || 5) / 2;
  else if (b.type === 'dome') { hx = hz = 0; round = (q.r || 5) * 1.25; }
  else return null;
  const a = (b.rot || 0) * deg;
  return { id: b.id, x: b.x, z: b.z, y: b.y, hx, hz, round: round + PAD, cos: Math.cos(a), sin: Math.sin(a), R: Math.hypot(hx, hz) + round + PAD, mesa: null };
}).filter(Boolean);
// 弧形长廊平台：挡土墙正面那条线（p.curve）往里 p.depth 米的一条带子是它的地面
const galleries = BUILDINGS.filter((b) => b.type === 'gallery' && b.p && b.p.curve).map((b) => ({ curve: b.p.curve, y: b.y, depth: (b.p.depth || 5) + 1.5 }));
function galleryAt(g, x, z) {
  const c = g.curve;
  if (x < c[0][0] - 2 || x > c[c.length - 1][0] + 2) return false;
  let best = 1e9, behind = false;
  for (let i = 0; i + 1 < c.length; i++) {
    const a = c[i], b = c[i + 1], ex = b[0] - a[0], ez = b[1] - a[1];
    let t = ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
    if (d < best) { best = d; behind = (x - a[0]) * ez - (z - a[1]) * ex > 0; }     // 曲线从左往右走，里侧（-z）在它的右手边
  }
  return behind && best <= g.depth;
}
function padSd(p, x, z) {
  const dx = x - p.x, dz = z - p.z, lx = dx * p.cos - dz * p.sin, lz = dx * p.sin + dz * p.cos;
  const qx = Math.abs(lx) - p.hx, qz = Math.abs(lz) - p.hz;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - p.round;
}
const mesasByTop = [...T.mesas].sort((a, b) => b.top - a.top);
// 贴着岩面直着往下落的瀑布（layout-water.js，只读）各自冲出一道浅槽，股与股之间就留下岩肋；已有指定槽的地方不重复。
const fallGullies = [];
for (const f of FALLS) if (f.on === 'face') for (const st of f.strands) {
  const xs = st.pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), xm = (x0 + x1) / 2, z0 = st.pts[0][2] ?? f.z0 ?? 0;   // 合并后：'face' 瀑布的点是 [x, y]，z0 在瀑布条目上
  if (x1 - x0 > 6 || (T.gullies || []).some((g) => Math.abs((g.a[0] + g.b[0]) / 2 - xm) < 8)) continue;
  fallGullies.push({ a: [xm, z0 - 6], b: [xm, z0 + 90], w: Math.max(...st.width) * 0.55 + 1, depth: T.fallGully ?? 3.5 });
}
for (const m of T.mesas) {
  m.pads = [];
  m.gullies = (T.gullies || []).filter((g) => g.mesas.includes(m.id));
  if ((m.rock || 0) >= 0.6) m.gullies.push(...fallGullies);
}
for (const p of pads) {   // 房子归它中心下面最高的那个平台
  let best = null;
  for (const m of T.mesas) if (sdRoundBox(p.x, p.z, m) <= 2 && (!best || m.top > best.top)) best = m;
  if (best && (p.y == null || Math.abs(p.y - best.top) < 0.5)) { best.pads.push(p); p.mesa = best; }
}
/** 平台边缘往里（正）/ 往外（负）挪多少米：白模阶段的大弯 + 岩鼻 + 裂隙 + 指定的槽。 */
function mesaEdge(m, x, z) {
  let e = fbm(x / 22 + 11, z / 22 - 4) * (m.wob ?? T.mesaWobble ?? 0);
  const k = m.rock || 0;
  if (k > 0) {
    const r = 1 - Math.abs(vnoise2(x / 17 + 3.1, z / 17 + 8.7) * 2 - 1);            // 脊 = 1：岩鼻往外顶
    e += (0.45 - r * r) * 4.5 * k;
    const c = Math.abs(vnoise2(x / 31 - 5.3, z / 31 + 2.9) - 0.5) * 2;              // 零线：裂隙，窄而深
    if (c < 0.11) { const q = 1 - c / 0.11; e += q * q * 9 * k; }
    const F = facet2(x / 11, z / 11, 9, 0.5, cF);                                 // 崩落的棱角：平面上一块块折线形的进出
    e += F.h * 3.4 * k + fbm2(x / 5.5, z / 5.5, 2) * 0.9 * k;
  }
  for (const g of m.gullies) {
    const ex = g.b[0] - g.a[0], ez = g.b[1] - g.a[1];
    let t = ((x - g.a[0]) * ex + (z - g.a[1]) * ez) / (ex * ex + ez * ez); t = Math.min(1, Math.max(0, t));
    const d = Math.hypot(x - g.a[0] - ex * t, z - g.a[1] - ez * t);
    if (d < g.w) e += g.depth * (1 - smooth(0, g.w, d));
  }
  return e;
}
/** 离平台边 sd 米处比顶面低多少：崖面和岩台交替；平均坡度仍是 m.slope。 */
function mesaDrop(m, sd, x, z) {
  const lin = m.slope * sd;
  if (!m.step) return lin;
  const Tm = m.step * (0.7 + 0.6 * vnoise2(x / 41 + m.c[0], z / 41 + m.c[1]));     // 这里的级高
  const a = Math.min(0.8, (m.ledge ?? 0.5) * (0.45 + 1.1 * vnoise2(x / 29 + 7.3, z / 29 - m.c[0])));   // 岩台占多宽
  const b = 0.07;                                                                    // 岩台本身略往外倾
  const u = lin / Tm + a, kf = Math.floor(u), f = u - kf;                            // 从崖面开始（平台边就是崖顶）
  const g = f < a ? f / a * b : b + (1 - b) * (f - a) / (1 - a);
  return Tm * (kf + g - b);
}
function mesaHeight(m, x, z, hBest) {
  const sd0 = sdRoundBox(x, z, m);
  if (m.slope * (sd0 - 16) - 1.3 * (m.step || 0) > m.top - hBest) return -1e9;      // 离得太远，肯定高不过已有的
  let sd = sd0 + mesaEdge(m, x, z);
  for (const p of m.pads) { const q = padSd(p, x, z); if (q < sd) sd = q; }
  if (sd <= 0) return m.top;
  return m.top - mesaDrop(m, sd, x, z);
}

/** 地面高度与它来自哪一块（'floor'、某个平台或林坡的 id）。 */
export function heightOwner(x, z) {
  let h = floorHeight(x, z), id = 'floor';
  for (const m of mesasByTop) { if (m.top <= h) break; const v = mesaHeight(m, x, z, h); if (v > h) { h = v; id = m.id; } }
  const lump = fbm(x / 90 + 40, z / 90) * 26;
  for (const m of T.massifs) { const v = massifHeight(m, x, z, h - lump) + lump; if (v > h) { h = v; id = m.id; } }
  // 房子脚下一律是它那个平台的顶面：高一级的平台的崖脚伸过来的地方也削平（等于房后开凿出的一道直壁）
  for (const p of pads) {
    if (!p.mesa || x - p.x > p.R || p.x - x > p.R || z - p.z > p.R || p.z - z > p.R) continue;
    if (padSd(p, x, z) <= 0) return { h: p.mesa.top, id: p.mesa.id };
  }
  for (const g of galleries) if (galleryAt(g, x, z)) return { h: g.y, id: 'front' };
  // 指定的平台（给建筑、桥头让出来的平地）和削低的范围（这一块里不许有高过 max 的岩体）
  for (const q of T.platforms || []) { const b = q.box; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) return { h: q.y, id: q.id || id }; }
  for (const q of T.cuts || []) { const b = q.box; if (h > q.max && x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) h = q.max; }
  // W3 的雾潭：台面中间是一个比水面低的浅盆，朝镜头的沿口略低于水面（水从这里漫出去成 W5），两侧是高出水面的岩沿
  const P = T.pond;
  if (P && id === P.mesa && h > P.lip - 3) {
    const b = P.box, dx = Math.min(x - b[0], b[1] - x), dz = Math.min(z - b[2], b[3] - z), din = Math.min(dx, dz);
    if (din >= 0) h = P.lip + (P.bed - P.lip) * smooth(0, 5, din);
    else if (z > b[3] && x > P.spill[0] && x < P.spill[1]) h = Math.min(h, P.lip);
    else if (h >= P.top - 0.01) h = P.lip + (P.rim - P.lip) * smooth(0, 3, -din);
  }
  return { h, id };
}
export function height(x, z) { return heightOwner(x, z).h; }
export function slopeAt(x, z) {
  const e = 2;
  return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
}

// ---------------------------------------------------------------- 哪里湿：贴着岩面的瀑布（layout-water.js，只读）和水雾
/** 和 water.js 的 onFace 同一个规则：从 z0 往镜头方向挪，直到离地面至少 off 米。 */
function onFace(x, y, z0, off) { let z = z0; for (let i = 0; i < 160 && height(x, z) > y - off; i++) z += 0.5; return z; }
function wetSources() {
  const segs = [], blobs = [];
  for (const f of FALLS) {
    if (f.on === 'face') {
      for (const s of f.strands) {
        const pts = s.pts.map((p) => [p[0], p[1], onFace(p[0], p[1], p[2] ?? f.z0 ?? 0, f.off ?? 4)]);
        const w = s.width.slice();
        const l = pts[pts.length - 1];                                  // 落到底以后水还要顺着坡往下淌一段
        const z2 = l[2] + 22; pts.push([l[0], height(l[0], z2), z2]); w.push(w[w.length - 1]);
        for (let i = 0; i + 1 < pts.length; i++) segs.push({ a: pts[i], b: pts[i + 1], w: (w[i] + w[i + 1]) / 2 });
      }
    }
    // 合并后：雾是发生器 { at 或 path, dz, r: [出生, 消散] }，z 写 null 的按 water.js 的规则落到地形上
    for (const m of f.mist || []) {
      if (Array.isArray(m)) { blobs.push({ x: m[0], y: m[1], z: m[2], r: m[3] }); continue; }
      for (const q of m.path || (m.at ? [m.at] : [])) {
        const z = q[2] != null ? q[2] : f.on === 'wall' ? wallZ(q[0], q[1]) + (m.dz ?? 20) : onFace(q[0], q[1], f.z0 ?? 0, f.off ?? 4) + (m.dz ?? 8);
        blobs.push({ x: q[0], y: q[1], z, r: (m.r ? m.r[1] : 20) });
      }
    }
  }
  return { segs, blobs };
}
function wetAt(src, x, y, z) {
  let wet = 0;
  for (const s of src.segs) {
    const a = s.a, b = s.b, R = s.w + 12;
    if (x < Math.min(a[0], b[0]) - R || x > Math.max(a[0], b[0]) + R || z < Math.min(a[2], b[2]) - R || z > Math.max(a[2], b[2]) + R) continue;
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2];
    let t = ((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez); t = Math.min(1, Math.max(0, t));
    const d = Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t, z - a[2] - ez * t);
    wet = Math.max(wet, 1 - smooth(s.w * 0.7 + 1, s.w + 11, d));
  }
  for (const m of src.blobs) {
    const d = Math.hypot(x - m.x, (y - m.y) * 0.6, z - m.z);
    if (d < m.r * 1.3) wet = Math.max(wet, 0.75 * (1 - smooth(m.r * 0.5, m.r * 1.3, d)));
  }
  return wet;
}

// ---------------------------------------------------------------- 网格
function axis([a0, a1], fineRanges, fine, coarse) {
  const out = [a0];
  let v = a0;
  for (const [c0, c1] of fineRanges) {
    const n0 = Math.max(1, Math.round((c0 - v) / coarse));
    for (let i = 1; i <= n0; i++) out.push(v + (c0 - v) * i / n0);
    const n1 = Math.round((c1 - c0) / fine);
    for (let i = 1; i <= n1; i++) out.push(c0 + (c1 - c0) * i / n1);
    v = c1;
  }
  const n2 = Math.max(1, Math.round((a1 - v) / coarse));
  for (let i = 1; i <= n2; i++) out.push(v + (a1 - v) * i / n2);
  return out;
}

function buildGround(stage, src) {
  const G = T.grid;
  const xs = axis(G.x, G.fineX, G.fine, G.coarse), zs = axis(G.z, G.fineZ, G.fine, G.coarse), nx = xs.length, nz = zs.length;
  const kindOf = { floor: 0 };
  for (const m of T.mesas) kindOf[m.id] = (m.rock || 0) >= 0.6 ? 1 : 2;
  for (const m of T.massifs) kindOf[m.id] = 3;
  const wetRock = new Set(T.wetRock || []);
  const tm = [performance.now()];
  const H = [], K = new Uint8Array(nx * nz), Wr = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    const row = new Float32Array(nx);
    for (let i = 0; i < nx; i++) { const o = heightOwner(xs[i], zs[j]); row[i] = o.h; K[j * nx + i] = kindOf[o.id]; Wr[j * nx + i] = wetRock.has(o.id) ? 1 : 0; }
    H.push(row);
  }
  tm.push(performance.now());
  const ao = heightfieldAO(H, xs, zs);
  tm.push(performance.now());
  const pos = new Float32Array(nx * nz * 3), nrm = new Float32Array(nx * nz * 3), rock = new Float32Array(nx * nz * 4), col = new Float32Array(nx * nz * 3);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = xs[i], z = zs[j], h = H[j][i];
    const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
    const hx = (H[j][i1] - H[j][i0]) / (xs[i1] - xs[i0]), hz = (H[j1][i] - H[j0][i]) / (zs[j1] - zs[j0]);
    const slope = Math.hypot(hx, hz), inv = 1 / Math.sqrt(1 + slope * slope);
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    nrm[k * 3] = -hx * inv; nrm[k * 3 + 1] = inv; nrm[k * 3 + 2] = -hz * inv;
    // 环境遮蔽：除掉"一面斜坡本来就挡掉半边天"的那部分，只留凹处（沟里、崖脚、岩台内角）
    const plane = 1 - 0.5 * slope / Math.sqrt(slope * slope + 2.5);
    const open = Math.min(1, ao[k] / plane), occ = open * open;
    const kind = K[k], n1 = fbm2(x / 9, z / 9, 3), n2 = fbm2(x / 37 + 5, z / 37, 3);
    let cover, gravel = 0, wet = wetAt(src, x, h, z);
    let tr = 1, tg = 1, tb = 1;
    if (kind === 3) cover = 0.95 - 0.55 * smooth(1.3, 2.5, slope) * (0.5 + 0.5 * n1);          // 林坡：林下土，陡处露石头
    else if (kind === 0) {                                                                        // 谷底：林下土；河滩是卵石，河床湿
      cover = 0.9;
      const r = riverAt(x, z);
      if (r) { gravel = 1 - smooth(r.hw * 1.1, r.hw * 2.1 + 6, r.d + n1 * 4); wet = Math.max(wet, 1 - smooth(r.hw * 0.6, r.hw * 1.05, r.d)); }
    } else {                                                                                      // 平台：平处积土长草，陡处裸岩，凹处和背阴处挂苔
      const flat = 1 - smooth(0.7, 1.9, slope);
      // 苔：凹处、背着太阳的面（朝左）、靠近谷底的潮湿处多
      const moss = 0.10 + 0.5 * (1 - occ) + 0.45 * Math.max(0, n2) + 0.15 * Math.max(0, n1) + 0.14 * smooth(0.2, 0.8, hx * inv) + 0.16 * smooth(-55, -95, h) + (kind === 2 ? 0.35 : 0);
      cover = flat * 0.95 + (1 - flat) * Math.min(0.8, moss);
      if (kind === 1) { tr = 0.92; tg = 0.78; tb = 0.60; }                                        // 岩岬的岩石比后壁暗而暖（v-light：再暖一点，赭褐）
      if (Wr[k]) { tr *= 0.13; tg *= 0.15; tb *= 0.18; wet = Math.min(wet, 0.16); cover *= 0.6; gravel = flat; }
    }
    const v = (1 + 0.16 * n2 + 0.07 * n1) * (0.82 + 0.18 * smooth(T.floorY, T.floorY + 45, h));   // 大范围的深浅；越靠谷底越潮越暗
    // （v-light）林下：林坡、林台、倒石坡、谷底的土是暗的褐绿色（落叶、苔、树影），别让亮的黄褐色从树缝里透出来；河滩卵石不压
    if (kind !== 1) {
      const fl = T.forestFloor[kind === 3 ? 'massif' : kind === 2 ? 'bench' : 'floor'], k2 = (1 - gravel) * cover;
      tr *= 1 + (fl[0] - 1) * k2; tg *= 1 + (fl[1] - 1) * k2; tb *= 1 + (fl[2] - 1) * k2;
    }
    rock[k * 4] = occ; rock[k * 4 + 1] = wet; rock[k * 4 + 2] = cover; rock[k * 4 + 3] = gravel;
    col[k * 3] = tr * v; col[k * 3 + 1] = tg * v; col[k * 3 + 2] = tb * v;
  }
  tm.push(performance.now());
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, k = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    // 对角线顺着等高线切（两条对角线里高差小的那条），崖面上的三角形才不出锯齿
    if (Math.abs(H[j][i] - H[j + 1][i + 1]) <= Math.abs(H[j][i + 1] - H[j + 1][i])) { idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; }
    else { idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('aRock', new THREE.BufferAttribute(rock, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  tm.push(performance.now());
  const mesh = new THREE.Mesh(geo, groundMaterial(stage.renderer));
  tm.push(performance.now());
  mesh.userData.ms = tm.slice(1).map((t, i) => Math.round(t - tm[i]));   // 高度、遮蔽、顶点属性、索引、贴图 各花的毫秒数
  mesh.name = 'ground'; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.pickable = true;
  // 拾取：沿射线找 y = height(x, z) 的交点（比逐个三角形求交快得多，也和 height() 完全一致）
  mesh.raycast = (rc, hits) => {
    const o = rc.ray.origin, d = rc.ray.direction;
    const f = (s) => o.y + d.y * s - height(o.x + d.x * s, o.z + d.z * s);
    let t = Math.max(rc.near, 0), prev = t;
    const far = Math.min(rc.far, 2600);
    if (f(t) < 0) return;
    for (t += 2.5; t < far; prev = t, t += 2.5) if (f(t) < 0) break;
    if (t >= far) return;
    let a = prev, b = t;
    for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(m) < 0) b = m; else a = m; }
    const p = rc.ray.at(b, new THREE.Vector3());
    if (p.x < G.x[0] || p.x > G.x[1] || p.z < G.z[0] || p.z > G.z[1]) return;
    hits.push({ distance: b, point: p, object: mesh });
  };
  return mesh;
}

/** 散石：河滩和河床里、瀑布脚下、崖脚的倒石。一种几何体实例化；不投影（都在谷底的阴影里）。 */
function buildBoulders(stage, src, material) {
  const B = T.boulders;
  if (!B || !B.count) return null;
  const R = rng(B.seed), list = [];
  const add = (x, z, big, wet) => {
    const o = heightOwner(x, z);
    if (massifById[o.id] || slopeAt(x, z) > 1.6) return;
    const r = R(), s = B.size[0] + (B.size[1] - B.size[0]) * r * r * r * big;
    list.push({ x, y: o.h, z, s, wet });
  };
  const bases = src.segs.filter((s, i) => i + 1 === src.segs.length || src.segs[i + 1].a !== s.b).map((s) => s.b);
  for (let i = 0; i < B.count * 3 && list.length < B.count; i++) {
    const pick = R();
    if (pick < 0.5) {                                                      // 河滩与河床
      const reach = RV.reaches[R() < 0.8 ? 0 : RV.reaches.length - 1], k = Math.floor(R() * (reach.length - 1)), t = R();
      const a = reach[k], b = reach[k + 1], hw = a[2] + (b[2] - a[2]) * t, off = (R() * 2 - 1) * hw * 1.9;
      const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
      add(a[0] + ex * t - ez / L * off, a[1] + ez * t + ex / L * off, Math.abs(off) < hw ? 0.5 : 1, Math.abs(off) < hw * 1.1 ? 0.8 : 0.1);
    } else if (pick < 0.68 && bases.length) {                              // 瀑布脚下
      const b = bases[Math.floor(R() * bases.length)], a = R() * Math.PI * 2, d = 3 + R() * 20;
      add(b[0] + Math.cos(a) * d, b[2] + Math.sin(a) * d * 0.7 + 4, 1, 0.7);
    } else {                                                               // 崖脚：旁边十米内有比它高出一大截的地方
      const x = -130 + R() * 400, z = -100 + R() * 330, h = height(x, z);
      if (h > -55) continue;
      let cliff = 0;
      for (const [dx, dz] of [[9, 0], [-9, 0], [0, -9], [6, -6], [-6, -6]]) cliff = Math.max(cliff, height(x + dx, z + dz) - h);
      if (cliff > 9) add(x, z, 1, 0);
    }
  }
  // 从左上林冠露出的受光岩头，位置在原有窄画幅之外。
  const spurs = [
    [-304,157,101,63,196,56], [-282,155,107,43,201,50],
    [-385,76,186,36,95,46], [-404,92,161,41,127,48],
  ];
  for (const [x,y,z,w,h,d] of spurs) list.push({x,y,z,s:0,wet:0,scale:[w,h,d]});
  const geo = boulderGeometry(B.seed), n = list.length;
  const rockA = new Float32Array(n * 4), colA = new Float32Array(n * 3);
  const mesh = new THREE.InstancedMesh(geo, material, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((b, i) => {
    e.set((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5);
    m.compose(p.set(b.x, b.y - b.s * 0.22, b.z), q.setFromEuler(e), s.set(b.s * (0.8 + 0.5 * R()), b.s * (0.55 + 0.4 * R()), b.s * (0.8 + 0.5 * R())));
    if (b.scale) m.compose(p, q.setFromEuler(e.set(.014,-.52,.05)), s.set(...b.scale));
    mesh.setMatrixAt(i, m);
    const v = b.scale ? (b.x < -330 ? .32 : .95) : 0.75 + 0.4 * R();
    rockA.set([0.85, b.wet, 0.12 + 0.3 * R() * (1 - b.wet), 0], i * 4); colA.set([v, v * 0.95, v * 0.86], i * 3);
  });
  geo.setAttribute('aRock', new THREE.InstancedBufferAttribute(rockA, 4));
  geo.setAttribute('color', new THREE.InstancedBufferAttribute(colA, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.name = 'boulders'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.raycast = () => {};
  return mesh;
}

export function buildTerrain(stage) {
  const g = new THREE.Group(); g.name = 'terrain';
  const t0 = performance.now();
  const src = wetSources();
  const ground = buildGround(stage, src);
  g.add(ground);
  const t1 = performance.now();
  g.add(buildWall(stage));
  const t2 = performance.now();
  const boulders = buildBoulders(stage, src, ground.material);
  if (boulders) g.add(boulders);
  if (T.shadeSlabs) g.add(shadeSlabs(T.shadeSlabs));   // 只投影的遮挡板（x-light-shade.js）
  g.userData.ms = { ground: Math.round(t1 - t0), wall: Math.round(t2 - t1), boulders: Math.round(performance.now() - t2) };   // 载入各步花的毫秒数
  return g;
}
