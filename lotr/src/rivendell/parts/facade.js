// 立面语法：一面墙上按"行 → 开间"排真的洞口（墙有厚度，洞是穿透的），再配上栏杆、窗棂的薄片和挑台。
// 做法是程序化建筑里常见的"按立面语法切分"（split grammar：立面 → 层 → 开间 → 洞口）的最小版本。
// 局部坐标：墙面在 xy 平面里，宽度沿 x、原点在墙底边中点，**正面在 z = 0、朝 +z，墙体往 -z 方向厚 thick**。单位米。
// 材质键：'stone' 墙；'rail' 栏杆薄片；'lattice' 窗棂薄片；'dark' 洞后的暗面（只在给了 back 时）。
import * as THREE from 'three';
import { Bag, box } from './util.js';
import { openingPath } from './arch.js';
import { DIM } from '../stage.js';

/** 一个朝 +z 的矩形薄片：x0..x1、y0..y1，在 z 处；uv 从 (u0, v0) 到 (u1, v1)。 */
export function panel(x0, x1, y0, y1, z, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
}
/** 一段栏杆薄片（高 DIM.rail，贴图每米重复一次），从 x0 到 x1，底在 y，位于 z。 */
export const railPanel = (x0, x1, y, z, h = DIM.rail) => panel(x0, x1, y, y + h, z, 0, Math.max(1, Math.round(Math.abs(x1 - x0))), 0, 1);

/** 山墙的外轮廓（五边形）：宽 width、墙高 wallH、尖顶再高 roofH。 */
export const gableOutline = (width, wallH, roofH) => { const w = width / 2; return [[-w, 0], [w, 0], [w, wallH], [0, wallH + roofH], [-w, wallH]]; };

/** 山墙在高度 y 处还剩多宽（半宽）。 */
export const gableHalfWidth = (width, wallH, roofH, y) => (y <= wallH ? width / 2 : (width / 2) * Math.max(0, 1 - (y - wallH) / roofH));

/**
 * 一行洞口的展开：row = { y 洞底高, n 个数, bay 开间（中到中）, w 洞宽（缺省 0.62 × bay）, spring 拱脚比洞底高多少, rise 拱高, kind 拱形,
 *                         x 这一行的中心（缺省 0）, rail 洞底要不要栏杆, lattice 要不要窗棂, skip: [下标…] 不开的开间 }。
 * 返回 [{ x, w, sill, spring（绝对高度）, rise, kind, rail, lattice }]。
 */
export function rowOpenings(row) {
  const { y = 0, n = 1, bay = 3, kind = 'pointed', x = 0, rail = false, lattice = false, skip = [] } = row;
  const w = row.w ?? bay * 0.62, spring = row.spring ?? 2.2;
  const rise = row.rise ?? (kind === 'round' ? w / 2 : kind === 'ogee' ? w * 0.95 : w * 0.85);
  const out = [];
  for (let i = 0; i < n; i++) if (!skip.includes(i)) out.push({ x: x + (i - (n - 1) / 2) * bay, w, sill: y, spring: y + spring, rise, kind, rail, lattice });
  return out;
}

/**
 * 立面。width × height 的墙（或 outline 给外轮廓，逆时针 [[x, y]…]），厚 thick；rows 见 rowOpenings；
 * openings：直接给的洞口（格式同 rowOpenings 的返回值），和 rows 合在一起。
 * back > 0：洞后 back 米处放一面暗的衬板（外轮廓同墙）；房子另有暗的内芯时不用给。
 * frame > 0：每个洞口外再加一圈券脸 / 窗框（宽 frame 米、凸出墙面 0.12 米，两侧落到洞底，带一个窗台），frameTint 是它的顶点色；缺省 0 = 不加。
 * 返回 { bag, openings }：openings 是全部洞口的列表（调用的人可以据此加挑台、柱子）。
 */
export function facade({ width = 10, height = 6, outline = null, thick = 0.5, rows = [], openings = [], back = 0, tint = null, frame = 0, frameTint = [1.08, 1.06, 1.02] } = {}) {
  const w = width / 2;
  const pts = outline || [[-w, 0], [w, 0], [w, height], [-w, height]];
  const all = [...openings];
  for (const r of rows) all.push(...rowOpenings(r));
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of all) shape.holes.push(new THREE.Path(openingPath({ x: o.x, w: o.w, sill: o.sill, spring: o.spring, rise: o.rise, kind: o.kind }).map(([x, y]) => new THREE.Vector2(x, y))));
  const bag = new Bag();
  bag.add('stone', new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -thick), null, tint);
  if (back > 0) bag.add('dark', new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, -back));
  for (const o of all) {
    if (o.lattice) bag.add('lattice', panel(o.x - o.w / 2, o.x + o.w / 2, o.sill, o.spring + o.rise, -thick * 0.5));
    if (o.rail) bag.add('rail', railPanel(o.x - o.w / 2, o.x + o.w / 2, o.sill, -0.06));
    if (frame > 0) bag.add('stone', openingFrame(o, frame), null, frameTint);
  }
  return { bag, openings: all };
}

/**
 * 洞口的券脸 / 窗框：沿洞口的两边和拱线外面一圈宽 f 的条（U 字形，底下开口），凸出墙面 0.12 米；外加一条略宽的窗台。
 * o：洞口（同 rowOpenings 的返回值）。返回 BufferGeometry（墙面在 z = 0，朝 +z）。
 */
export function openingFrame(o, f = 0.25, out = 0.12) {
  const inner = openingPath({ x: o.x, w: o.w, sill: o.sill, spring: o.spring, rise: o.rise, kind: o.kind });
  const outer = openingPath({ x: o.x, w: o.w + 2 * f, sill: o.sill, spring: o.spring, rise: o.rise + f, kind: o.kind });
  const ring = outer.concat(inner.slice().reverse());
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y))), { depth: out + 0.05, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.05);
  const sill = box(o.w + 2 * f + 0.2, 0.16, out + 0.18).translate(o.x, o.sill - 0.16, (out + 0.18) / 2 - 0.05);
  return mergeTwo(g, sill);
}
function mergeTwo(a, b) {
  const A = a.index ? a.toNonIndexed() : a, B = b.index ? b.toNonIndexed() : b, g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal']) {
    const x = A.attributes[k].array, y = B.attributes[k].array, z = new Float32Array(x.length + y.length); z.set(x); z.set(y, x.length);
    g.setAttribute(k, new THREE.BufferAttribute(z, 3));
  }
  return g;
}

/**
 * 直的挑台：板 + 栏杆（正面一段、两侧各一段）。宽 width（沿 x）、挑出 depth（沿 +z）、板厚 thick；原点在板面的后沿中点（贴墙处）。
 */
export function balcony({ width = 6, depth = 1.4, thick = 0.3, rail = DIM.rail } = {}) {
  const bag = new Bag(), w = width / 2;
  bag.add('stone', box(width, thick, depth).translate(0, -thick, depth / 2));
  if (rail > 0) {
    bag.add('rail', railPanel(-w, w, 0, depth - 0.06, rail));
    for (const s of [-1, 1]) bag.add('rail', railPanel(0, depth, 0, 0, rail), new THREE.Matrix4().makeRotationY(s * Math.PI / 2).setPosition(s * (w - 0.06), 0, s > 0 ? depth : 0));
  }
  return bag;
}

/**
 * 弓形（弧形外凸）的挑台：弦长 width、外凸 bulge，板厚 thick，栏杆沿弧。原点在弦的中点、板面高度；弧朝 +z 凸出。
 * 下面带一圈逐级收进的线脚（托座的体量）。
 */
export function bowBalcony({ width = 12, bulge = 3, thick = 0.35, rail = DIM.rail, seg = 14, corbel = 1.2 } = {}) {
  const bag = new Bag(), w = width / 2;
  const arc = [];
  for (let i = 0; i <= seg; i++) { const a = Math.PI * (i / seg); arc.push([-w * Math.cos(a), bulge * Math.sin(a)]); }   // 半椭圆，从左到右
  const slab = (k, y0, h) => {
    const s = new THREE.Shape(arc.map(([x, z]) => new THREE.Vector2(x * k, -z * k)));   // Shape 在 xy 里，y → -z（下面转到水平面）
    return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0);
  };
  // rotateX(-90°)：(x, y, z) → (x, z, -y)，Shape 的 y = -z世界 ⇒ 世界 z = +z；挤出方向 → 世界 +y
  bag.add('stone', slab(1, -thick, thick));
  if (corbel > 0) { bag.add('stone', slab(0.88, -thick - corbel * 0.45, corbel * 0.45), null, [0.8, 0.8, 0.8]); bag.add('stone', slab(0.70, -thick - corbel, corbel * 0.55), null, [0.65, 0.65, 0.65]); }
  if (rail > 0) {
    for (let i = 0; i < seg; i++) {
      const [x0, z0] = arc[i], [x1, z1] = arc[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(-(z1 - z0), x1 - x0);
      const k = 1 - 0.08 / Math.max(w, bulge);
      bag.add('rail', panel(0, L, 0, rail, 0, i * L, (i + 1) * L, 0, 1), new THREE.Matrix4().makeRotationY(ang).setPosition(x0 * k, 0, z0 * k));
    }
  }
  return bag;
}
