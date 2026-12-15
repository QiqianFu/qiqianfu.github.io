// 弧形的长廊平台（图一 B4 一类）：下面是高的挡土墙（每开间一个拱洞、开间之间是扶壁），墙顶挑出一道平台板和栏杆，
// 平台上是一排连续的拱廊，每个拱上顶着一个尖的小山花（"一串尖拱篷"），后面是单坡的廊顶。中间可以有一段更高、往前凸的亭阁。
// 按"开间"这个模块沿一段圆弧重复摆出来（立面语法的 repeat）。返回 Bag。
// 局部坐标：原点在弧的中点、挡土墙正面的墙脚（平台以下 deck 米）；弧朝 +z 凸出，长度沿 x。
import * as THREE from 'three';
import { Bag, box, cyl, tube } from './util.js';
import { archCurve, notchedOutline, extrude, openingPath } from './arch.js';
import { facade, panel, railPanel, openingFrame } from './facade.js';
import { plate } from './building.js';

/** 一个开间（直的，正面在 z = 0）。o 见 terraceGallery。 */
function bayModule(b, o, { tall = 1, niche = 'stone', leftPier = true, rightPier = false } = {}) {
  const bag = new Bag(), { deck, below, depth, pier } = o, aH = o.arcadeH * tall, w = b + 0.04;
  // 挡土墙 + 拱洞
  const nw = b * 0.52, sill = 1.4, spring = Math.max(sill + 1, deck - 1.4 - nw / 2);
  const plain = niche === 'none', pd = plain ? 0.45 : 1.3;   // 实墙的开间：不开拱洞，扶壁换成浅的壁柱（大片平的受光面）
  bag.addBag(facade({ width: w, height: deck + below, thick: 0.9, openings: plain ? [] : [{ x: 0, w: nw, sill: below + sill, spring: below + spring, rise: nw / 2, kind: 'round' }] }).bag, new THREE.Matrix4().makeTranslation(0, -below, 0));
  if (niche === 'dark') bag.add('dark', panel(-nw / 2 - 0.2, nw / 2 + 0.2, sill - 0.2, deck - 0.6, -0.9));
  if (o.interior && !plain) bag.add('stone', openingFrame({ x: 0, w: nw, sill, spring, rise: nw / 2, kind: 'round' }, 0.32), null, [1.06, 1.04, 1.0]);
  else if (!plain) bag.add('stone', panel(-nw / 2 - 0.2, nw / 2 + 0.2, sill - 0.2, deck - 0.6, -0.9), null, [0.42, 0.40, 0.38]);
  // 扶壁：下大上小两段
  for (const [on, x] of [[leftPier, -b / 2], [rightPier, b / 2]]) if (on) {
    bag.add('stone', box(pier, deck * 0.62 + below, pd).translate(x, -below, pd / 2));
    bag.add('stone', box(pier * 0.8, deck * 0.38 - 0.5, pd * 0.7).translate(x, deck * 0.62, pd * 0.35));
  }
  if (plain) bag.add('stone', box(w, 0.4, 0.3).translate(0, deck * 0.62, 0.15));   // 实墙上的一道腰线
  // 平台板（挑出）+ 栏杆
  bag.add('stone', box(w, 0.5, depth + 1.5).translate(0, deck - 0.5, (1.5 - depth) / 2));
  bag.add('stone', box(w, 0.25, 0.5).translate(0, deck - 0.85, 1.2), null, [0.8, 0.8, 0.8]);
  bag.add('rail', railPanel(-w / 2, w / 2, deck, 1.42));
  // 拱廊：一道开葱形拱的薄墙（洞与洞之间剩下的就是柱）
  const ow = b - o.column, rise = Math.min(aH * 0.36, ow * 0.9);
  bag.addBag(facade({ width: w, height: aH, thick: 0.4, openings: [{ x: 0, w: ow, sill: 0.02, spring: aH - rise - 0.55, rise, kind: o.kind }], frame: o.interior ? 0.3 : 0 }).bag, new THREE.Matrix4().makeTranslation(0, deck, 0.2));
  // 拱上的尖山花 + 小尖饰
  const a = b * 0.46, g = o.gablet * tall;
  if (o.hood) {
    // 翘角的尖篷（图二左下门楼）：两边先往外、往上翘出一对角，再沿内凹的弧线收到尖顶；是一块有厚度的篷，往前挑出
    const pts = [[-a * 1.12, -0.25], [-a * 1.2, g * 0.22], [-a * 0.92, g * 0.12]];
    for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push([-a * 0.92 * (1 - t), g * 0.12 + (g - g * 0.12) * Math.pow(t, 1.8)]); }
    const full = pts.concat(pts.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
    bag.add(o.hood === true ? 'roof' : o.hood, plate(full, 1.6, [0, deck + aH - 0.25, 1.0], [1, 0, 0], [0, 1, 0]), null, o.hoodTint || null);
    bag.add('stone', cyl(0.03, 0.12, g * 0.4, 5).translate(0, deck + aH + g - 0.4, 0.3));
  } else
  bag.add('stone', plate([[-a, 0], [a, 0], [a * 0.36, g * 0.42], [0, g], [-a * 0.36, g * 0.42]], 0.3, [0, deck + aH - 0.05, 0.2], [1, 0, 0], [0, 1, 0]));
  bag.add('stone', cyl(0.03, 0.12, g * 0.5, 5).translate(0, deck + aH + g - 0.15, 0.05));
  // 后墙（压暗）、廊内地面以上的暗、单坡廊顶
  if (o.interior) {
    // 开间之间的壁柱：从平台一直升到尖篷的腰上，顶上一根小尖（每个开间读成一座独立的小亭阁，参考图的门楼）
    for (const [on, x] of [[leftPier, -b / 2], [rightPier, b / 2]]) if (on) {
      const ph = aH + (o.gablet || 2) * 0.45;
      bag.add('stone', box(0.65, ph, 0.7).translate(x, deck, 0.45), null, [1.06, 1.04, 1.0]);
      bag.add('stone', cyl(0.03, 0.3, 1.6, 4).translate(x, deck + ph, 0.45), null, [1.06, 1.04, 1.0]);
    }
    // 室内（interior = true）：暗的后墙、顶棚、廊里的地面，中间一排柱子
    bag.add('dark', box(w, aH, 0.4).translate(0, deck, -depth + 0.2));
    bag.add('dark', box(w, 0.15, depth).translate(0, deck + aH - 0.15, -depth / 2));
    bag.add('dark', box(w, 0.04, depth - 0.6).translate(0, deck + 0.01, -depth / 2 - 0.1));
    bag.add('stone', box(0.42, aH - 0.2, 0.42).translate(0, deck, -depth * 0.55), null, [0.62, 0.58, 0.54]);
  } else bag.add('stone', box(w, aH, 0.4).translate(0, deck, -depth + 0.2), null, [0.5, 0.48, 0.46]);
  const S = Math.hypot(depth + 0.9, 1.9), vy = -1.9 / S, vz = (depth + 0.9) / S;
  bag.add('roof', plate([[-w / 2, 0], [w / 2, 0], [w / 2, S], [-w / 2, S]], 0.3, [0, deck + aH + 2.0, -depth], [-1, 0, 0], [0, vy, vz]));
  return bag;
}

/**
 * 走向：给 radius 就是一段圆弧（length 弧长，弧朝 +z 凸出，原点在弧的中点）；给 curve（[[x, z]…]，局部坐标，从左到右）就沿这条光滑曲线走，
 *   曲线是挡土墙的正面，正面朝曲线的右手侧（从左往右走时朝 +z 那一侧）。
 * bays：开间数；deck：平台面比墙脚高多少；below：墙脚以下再往下砌多深（插进岩体）；
 * depth：廊的进深；arcadeH：拱廊的高；gablet：尖山花的高；pier：扶壁宽；column：拱与拱之间柱的宽；kind：拱形；
 * pavilion：{ from 起始开间, n 开间数, wide 几个开间并成一个大开间, tall 高度倍数, out 往前凸多少 } 中间那段更高的亭阁（null = 没有）；
 * outlets：这些开间的拱洞是出水口（洞里是暗的）；plain：这些开间的挡土墙是实墙（不开拱洞，扶壁换成浅壁柱）。
 * interior：缺省 false；true 时拱廊里是暗的室内（后墙、顶棚、地面换成 'dark'，加一排内柱），拱洞加券脸。
 * hood：缺省 null（尖山花，图一在用）；给 true 或一个材质键时，每个拱上换成两角上翘、内凹收尖的厚篷（往前挑出 1.6 米），hoodTint 是它的顶点色。
 * 返回 { bag, at(i) }：at(i) 给出第 i 个开间中心（i 可以是小数）的 { x, z, rot（度）}（局部坐标，摆别的东西用）。
 */
export function terraceGallery({ length = 76, radius = 70, curve = null, bays = 20, deck = 8, below = 10, depth = 5.5, arcadeH = 5, gablet = 2.2, pier = 1.3, column = 0.7, kind = 'ogee',
  pavilion = null, outlets = [], plain = [], hood = null, hoodTint = null, interior = false } = {}) {
  const bag = new Bag(), o = { deck, below, depth, arcadeH, gablet, pier, column, kind, hood, hoodTint, interior }, rad = Math.PI / 180;
  let pointAt;   // s（0..1，沿走向）→ { x, z, rot }
  if (curve) {
    const c = new THREE.CatmullRomCurve3(curve.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    c.arcLengthDivisions = 400;
    pointAt = (s) => { const u = Math.min(1, Math.max(0, s)), p = c.getPointAt(u), t = c.getTangentAt(u); return { x: p.x, z: p.z, rot: Math.atan2(-t.z, t.x) / rad }; };
  } else {
    pointAt = (s) => { const th = (s - 0.5) * length / radius; return { x: radius * Math.sin(th), z: radius * Math.cos(th) - radius, rot: th / rad }; };
  }
  const at = (i) => pointAt((i + 0.5) / bays);
  const widthOf = (i, k = 1) => { const a = pointAt(i / bays), b = pointAt((i + k) / bays); return Math.hypot(b.x - a.x, b.z - a.z) + 0.14; };   // 略放宽，相邻模块互相咬住
  const M4 = (p, out = 0) => new THREE.Matrix4().makeRotationY(p.rot * rad).setPosition(p.x + Math.sin(p.rot * rad) * out, 0, p.z + Math.cos(p.rot * rad) * out);
  for (let i = 0; i < bays; i++) {
    const inPav = pavilion && i >= pavilion.from && i < pavilion.from + pavilion.n;
    if (!inPav) {
      bag.addBag(bayModule(widthOf(i), o, { niche: outlets.includes(i) ? 'dark' : plain.includes(i) ? 'none' : 'stone', rightPier: i === bays - 1 || (pavilion && i === pavilion.from - 1) }), M4(at(i)));
      continue;
    }
    // 亭阁：wide 个开间并成一个大开间，整体加高、往前凸
    const wide = pavilion.wide ?? 1, k = i - pavilion.from;
    if (k % wide !== 0) continue;
    const out = pavilion.out ?? 1.6, tall = pavilion.tall ?? 1.35, cw = widthOf(i, wide), M = M4(at(i + (wide - 1) / 2), out);
    const first = k === 0, last = k + wide >= pavilion.n;
    bag.addBag(bayModule(cw, { ...o, pier: pier * 1.6, column: column * 1.5 }, { tall, niche: outlets.some((q) => q >= i && q < i + wide) ? 'dark' : plain.some((q) => q >= i && q < i + wide) ? 'none' : 'stone', rightPier: true }), M);
    for (const [on, sgn] of [[first, -1], [last, 1]]) if (on) {   // 亭阁两头的侧墙
      bag.add('stone', box(0.7, deck + below + arcadeH * tall, depth + out + 0.4).translate(sgn * (cw / 2 - 0.35), -below, -(depth + out) / 2 + 0.2), M);
    }
  }
  // 两头的收束：实心的端墩
  for (const i of [0, bays - 1]) {
    const s = i === 0 ? -1 : 1;
    bag.add('stone', box(1.6, deck + below + arcadeH + 1.2, depth + 1.8).translate(s * (widthOf(i) / 2 + 0.6), -below, -depth / 2 + 0.7), M4(at(i)));
  }
  return { bag, at };
}

/**
 * 亭阁式的门楼（图二左下，第三轮）：一排各自独立的小亭阁，没有实墙、没有室内——四面都是尖拱，从拱洞之间看得穿。
 * 每个开间：下层四根方墩 + 四面的尖拱券（薄的券板，拱洞一直通到地面），墩顶一块挑出的平台板 + 前后栏杆；
 * 上层四面是葱形拱的薄券框（拱脚落到平台上，两边剩下的就是细柱），顶上一个往上张开、两角上翘的冠形篷（正面开尖拱洞、前后通透），镶亮边。
 * 走向：curve（[[x, z]…]，局部坐标，从左到右）是各开间正面的连线；正面朝曲线的右手侧（从左往右走时朝 +z 那一侧）。
 * bays：开间数；baseH：下层高（平台面）；upperH：上层亭子高（到篷檐）；depth：进深；hood：篷高；pier：下层方墩宽；below：墩子往下埋多深；
 * lift：[每开间平台额外升高多少…]（可以一级级高起来）；gap：上层亭阁比开间窄多少（> 0 时亭阁各自独立、细柱 + 镂空尖拱肋，缺省 0 = 第三轮的券框）；
 *   colKey：上层柱和拱的材质键；crescent（0..1）：篷顶的月牙 / 船形程度；hoodKey / hoodTint：篷的材质键和顶点色。
 * 材质键：'stone'、'roof'（或 hoodKey）、'rail'、'metal'。原点在曲线中点的墙脚。返回 { bag, at(i) }。
 */
export function pavilionGate({ curve, bays = 4, baseH = 7.5, upperH = 5, depth = 4.2, hood = 3.6, pier = 0.75, below = 6, lift = [], hoodKey = 'roof', hoodTint = null, gap = 0, colKey = 'stone', crescent = 0 } = {}) {
  const bag = new Bag(), rad = Math.PI / 180, T = [1.06, 1.04, 1.0];
  const c = new THREE.CatmullRomCurve3(curve.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  c.arcLengthDivisions = 200;
  const pointAt = (s) => { const u = Math.min(1, Math.max(0, s)), p = c.getPointAt(u), t = c.getTangentAt(u); return { x: p.x, z: p.z, rot: Math.atan2(-t.z, t.x) / rad }; };
  const at = (i) => pointAt((i + 0.5) / bays);
  // 一面尖拱券板：宽 w、高 h，拱洞宽 ow（通到底边），拱脚 spring、拱高 rise，厚 t；返回几何（正面在 z = 0 附近，居中）
  const archPlate = (w, h, ow, spring, rise, kind, t) => extrude(notchedOutline({ width: w, bottom: 0, top: h, openings: [{ x: 0, w: ow, spring, rise, kind }] }), t);
  for (let i = 0; i < bays; i++) {
    const a = pointAt(i / bays), e = pointAt((i + 1) / bays), b = Math.hypot(e.x - a.x, e.z - a.z) - 0.15, p = at(i), y0 = lift[i] || 0;
    const M = new THREE.Matrix4().makeRotationY(p.rot * rad).setPosition(p.x, y0, p.z);
    const B = new Bag(), hb = b / 2, D = depth;
    // 下层：四根方墩（一直插到地下）+ 四面的尖拱券
    for (const sx of [-1, 1]) for (const z of [-pier / 2, -D + pier / 2]) B.add('stone', box(pier, baseH + below, pier).translate(sx * (hb - pier / 2), -below, z), null, T);
    const ow = b - 2 * pier, owz = D - 2 * pier;
    for (const z of [-0.2, -D + 0.2]) B.add('stone', archPlate(b, baseH - 0.4, ow, baseH * 0.55, Math.max(ow * 0.55, Math.min(ow * 0.95, baseH * 0.45 - 1.0)), 'pointed', 0.35), new THREE.Matrix4().makeTranslation(0, 0, z));
    for (const sx of [-1, 1]) B.add('stone', archPlate(D, baseH - 0.4, owz, baseH * 0.5, Math.min(owz * 0.8, baseH * 0.38), 'pointed', 0.3), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(sx * (hb - pier / 2), 0, -D / 2));
    // 平台板（挑出）+ 板下一道线脚 + 前后和两侧的栏杆
    B.add('stone', box(b + 0.5, 0.42, D + 1.2).translate(0, baseH - 0.42, -D / 2 + 0.3), null, T);
    B.add('stone', box(b + 0.2, 0.25, D + 0.9).translate(0, baseH - 0.65, -D / 2 + 0.25), null, [0.85, 0.83, 0.8]);
    B.add('rail', railPanel(-hb - 0.2, hb + 0.2, baseH, 0.85, 1.0));
    B.add('rail', railPanel(-hb - 0.2, hb + 0.2, baseH, -D - 0.25, 1.0));
    // 上层：四面葱形拱的薄券框（拱脚落到平台上，券框两边剩下的窄条就是细柱）+ 角上的圆柱
    const uw = b - gap - 0.6, uz = D - 0.6;
    if (gap > 0) {
      // 各自独立的小亭阁（gap > 0）：四根细长的柱子，柱顶前后两面各一道镂空的尖拱肋（不是开洞的板），两侧一道细梁；亭阁之间留出 gap 的空隙
      const cx = uw / 2 - 0.1, ar = Math.min(upperH * 0.4, uw * 0.75);
      for (const sx of [-1, 1]) for (const z of [-0.3, -D + 0.3]) {
        B.add(colKey, cyl(0.15, 0.19, upperH - 0.2, 8).translate(sx * cx, baseH, z), null, T);
        B.add(colKey, cyl(0.3, 0.17, 0.3, 8).translate(sx * cx, baseH + upperH - ar - 0.3, z), null, T);
      }
      for (const z of [-0.3, -D + 0.3]) {
        const rib = archCurve('pointed', 2 * cx, ar, 8).map(([x, y]) => [x, baseH + upperH - ar + y - 0.15, z]);
        B.add(colKey, tube(rib, 0.14, 5), null, T);
        const inner = archCurve('pointed', cx, ar * 0.7, 6);
        for (const sx of [-1, 1]) B.add(colKey, tube(inner.map(([x, y]) => [x + sx * cx / 2, baseH + upperH - ar + y - 0.5, z]), 0.07, 4), null, T);   // 尖拱里的两道小尖拱（镂空的花格）
      }
      for (const sx of [-1, 1]) B.add(colKey, box(0.25, 0.3, D - 0.6).translate(sx * cx, baseH + upperH - ar - 0.3, -D / 2), null, T);
    } else {
    for (const z of [-0.3, -D + 0.3]) B.add('stone', archPlate(uw, upperH, uw - 0.7, upperH * 0.42, upperH * 0.42, 'ogee', 0.22), new THREE.Matrix4().makeTranslation(0, baseH, z), T);
    for (const sx of [-1, 1]) B.add('stone', archPlate(uz, upperH, uz - 0.7, upperH * 0.42, upperH * 0.42, 'ogee', 0.2), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(sx * (uw / 2 - 0.1), baseH, -D / 2), T);
    for (const sx of [-1, 1]) for (const z of [-0.3, -D + 0.3]) B.add('stone', cyl(0.2, 0.24, upperH, 8).translate(sx * (uw / 2 - 0.1), baseH, z), null, T);
    }
    // 篷顶（参考图的样子）：一个往上张开的"冠"——从上层亭子的檐口往上、往外弧出去，顶边中间微凹、两角上翘；
    // 正面开一个尖拱洞，整个沿进深挤出，所以它是一段前后通透的尖拱筒，不是实心块。篷的上沿和两侧镶一道亮的边。
    const yH = baseH + upperH, w0 = uw / 2 + 0.15, w1 = uw / 2 + 0.85 + crescent * 0.6, H = hood, z0 = 0.7, z1 = -D - 0.7, n = 8, out = [];
    const dip = 0.45 + crescent * H * 0.35, horn = 0.15 + crescent * H * 0.45, Ht = H + horn;
    const side = (t) => { const u = 1 - t; return [-(u * u * w0 + 2 * u * t * w0 + t * t * w1), Ht * (2 * u * t * 0.62 + t * t)]; };   // 二次贝塞尔：底 (w0, 0) → 控制 (w0, 0.62H) → 顶 (w1, H)
    for (let k = 0; k <= n; k++) out.push(side(k / n));
    // 顶边：中间下凹、两角上翘；crescent（0..1）越大越像月牙 / 船形——中间凹得深，两角高高翘起
    for (let k = 1; k < n; k++) { const t = k / n, x = -w1 + 2 * w1 * t; out.push([x, H - dip * Math.sin(Math.PI * t) + horn * Math.pow(Math.abs(2 * t - 1), 4)]); }   // 两端正好接到 Ht
    for (let k = n; k >= 0; k--) { const [x, y] = side(k / n); out.push([-x, y]); }
    // 尖拱洞从底边挖进去（轮廓沿底边走到洞口、绕拱线回来），洞口通到篷的底沿
    const hole = openingPath({ x: 0, w: 2 * w0 - 1.8, sill: 0, spring: H * 0.22, rise: Math.max(0.6, Math.min(H * 0.5, H - dip - H * 0.22 - 0.4)), kind: 'pointed' }).reverse();
    const shape = new THREE.Shape(out.concat(hole).map(([x, y]) => new THREE.Vector2(x, y)));
    // 前后两片冠形的山面（前厚后薄，中间是空的），顶上沿冠的上沿铺一条薄的屋面——从上往下看不是一整块实心的板
    B.add(hoodKey, new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: false, curveSegments: 4 }).translate(0, yH, z0 - 1.0), null, hoodTint);
    B.add(hoodKey, new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false, curveSegments: 4 }).translate(0, yH, z1), null, hoodTint);
    {
      const topE = out.slice(n, 2 * n + 1), tr = [];
      for (let k = 0; k + 1 < topE.length; k++) {
        const [xa, ya] = topE[k], [xb, yb] = topE[k + 1];
        tr.push(xa, yH + ya, z0 - 0.5, xb, yH + yb, z0 - 0.5, xb, yH + yb, z1 + 0.25, xa, yH + ya, z0 - 0.5, xb, yH + yb, z1 + 0.25, xa, yH + ya, z1 + 0.25);
      }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(tr, 3)); rg.computeVertexNormals();
      B.add('roof', rg, null, [0.72, 0.78, 0.9]);
    }
    const rim = out.map(([x, y]) => [x, yH + y + 0.06, z0 + 0.05]);
    B.add('stone', tube(rim, 0.12, 5), null, [1.18, 1.12, 1.02]);
    const top = out.slice(n, 2 * n + 1).map(([x, y]) => [x, yH + y + 0.08, z1 - 0.05]);
    B.add('stone', tube(top, 0.1, 5), null, [1.12, 1.08, 1.0]);
    B.add('metal', cyl(0.03, 0.12, 1.4, 5).translate(0, yH + H - dip - 0.1, z0 - 0.3));
    bag.addBag(B, M);
  }
  return { bag, at };
}

/**
 * 第五轮的门楼（参考图：三四座紧挨着、各自独立的亭阁，每座三段——下面带拱洞的石墩台 → 中间带栏杆的平台 → 上面成组的柱 + 厚实的船形篷）。
 * 和 pavilionGate 的区别：每座亭阁有自己的墩台（墩台之间退进去一截、矮一截）；篷是一整块有进深、有体积的"帽檐"——
 * 正面轮廓上缘两角翘起、中间下凹，正面开尖拱洞，沿进深整个挤出（从上往下看是蓝灰的篷面，正面是一圈浅色的镶边板），约占上段的一半高。
 * 参数同 pavilionGate，另有：podGap 墩台之间退进的宽度；colH 柱高（篷下）；hood 篷高；baseKey / colKey / hoodKey / trimKey 各段的材质键。
 * 原点、走向同 pavilionGate。返回 { bag, at(i) }。
 */
export function hoodPavilionGate({ curve, bays = 4, baseH = 6, colH = 3.4, hood = 3.4, depth = 4.6, pier = 0.8, below = 6, lift = [], podGap = 1.4,
  baseKey = 'stone', colKey = 'ivory', hoodKey = 'roof', trimKey = 'ivory', hoodTint = null, crescent = 0.7 } = {}) {
  const bag = new Bag(), rad = Math.PI / 180, T = [1.04, 1.03, 1.0];
  const c = new THREE.CatmullRomCurve3(curve.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  c.arcLengthDivisions = 200;
  const pointAt = (s) => { const u = Math.min(1, Math.max(0, s)), p = c.getPointAt(u), t = c.getTangentAt(u); return { x: p.x, z: p.z, rot: Math.atan2(-t.z, t.x) / rad }; };
  const at = (i) => pointAt((i + 0.5) / bays);
  const archPlate = (w, h, ow, spring, rise, kind, t) => extrude(notchedOutline({ width: w, bottom: 0, top: h, openings: [{ x: 0, w: ow, spring, rise, kind }] }), t);
  for (let i = 0; i < bays; i++) {
    const a = pointAt(i / bays), e = pointAt((i + 1) / bays), b = Math.hypot(e.x - a.x, e.z - a.z), p = at(i), y0 = lift[i] || 0;
    const M = new THREE.Matrix4().makeRotationY(p.rot * rad).setPosition(p.x, y0, p.z);
    const B = new Bag(), bw = b - podGap, hb = bw / 2, D = depth;
    // ---- 墩台：自己的四根墩 + 前后两面尖拱 + 两侧尖拱；和下一座之间是一道退进去、矮一截的连墙
    for (const sx of [-1, 1]) for (const z of [-pier / 2, -D + pier / 2]) B.add(baseKey, box(pier, baseH + below, pier).translate(sx * (hb - pier / 2), -below, z), null, T);
    const ow = bw - 2 * pier, owz = D - 2 * pier;
    for (const z of [-0.2, -D + 0.2]) B.add(baseKey, archPlate(bw, baseH - 0.4, ow, baseH * 0.5, Math.min(ow * 0.9, baseH * 0.42), 'pointed', 0.4), new THREE.Matrix4().makeTranslation(0, 0, z));
    for (const sx of [-1, 1]) B.add(baseKey, archPlate(D, baseH - 0.4, owz, baseH * 0.5, Math.min(owz * 0.8, baseH * 0.38), 'pointed', 0.3), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(sx * (hb - pier / 2), 0, -D / 2));
    if (i < bays - 1) B.add(baseKey, box(podGap + 0.4, baseH * 0.62 + below, 0.6).translate(hb + podGap / 2, -below, -D * 0.55), null, [0.9, 0.88, 0.85]);
    // ---- 平台：挑出的板 + 线脚 + 四面栏杆
    B.add(trimKey, box(bw + 0.7, 0.42, D + 1.3).translate(0, baseH - 0.42, -D / 2 + 0.3), null, T);
    B.add(baseKey, box(bw + 0.3, 0.3, D + 0.9).translate(0, baseH - 0.72, -D / 2 + 0.25), null, [0.86, 0.84, 0.8]);
    B.add('rail', railPanel(-hb - 0.3, hb + 0.3, baseH, 0.9, 1.0));
    B.add('rail', railPanel(-hb - 0.3, hb + 0.3, baseH, -D - 0.3, 1.0));
    // ---- 上段的柱：四个角上各一对细柱（成组的柱），柱顶前后一道尖拱 + 里面两道小尖拱的花格
    const cx = hb - 0.35, ar = Math.min(colH * 0.45, bw * 0.6);
    for (const sx of [-1, 1]) for (const z of [-0.35, -D + 0.35]) for (const dx of [-0.2, 0.2]) {
      B.add(colKey, cyl(0.12, 0.15, colH, 8).translate(sx * cx + dx, baseH, z), null, T);
    }
    for (const sx of [-1, 1]) for (const z of [-0.35, -D + 0.35]) B.add(colKey, box(0.75, 0.25, 0.45).translate(sx * cx, baseH + colH - 0.1, z), null, T);   // 柱头
    for (const z of [-0.35, -D + 0.35]) {
      B.add(colKey, tube(archCurve('pointed', 2 * cx, ar, 8).map(([x, y]) => [x, baseH + colH - ar + y, z]), 0.13, 5), null, T);
      for (const sx of [-1, 1]) B.add(colKey, tube(archCurve('pointed', cx, ar * 0.7, 6).map(([x, y]) => [x + sx * cx / 2, baseH + colH - ar + y - 0.35, z]), 0.06, 4), null, T);
    }
    // ---- 船形篷：正面轮廓（下沿一道尖拱洞、两侧往外弧、上缘两角翘起中间下凹）沿进深整个挤出
    const yH = baseH + colH + 0.15, w0 = hb + 0.15, w1 = hb + 0.35 + crescent * 0.45, H = hood, n = 10, out = [];
    const dip = H * (0.15 + 0.2 * crescent), horn = H * (0.1 + 0.35 * crescent), Ht = H + horn;
    const side = (t) => { const u = 1 - t; return [-(u * u * w0 + 2 * u * t * (w0 + 0.1) + t * t * w1), Ht * (2 * u * t * 0.55 + t * t)]; };
    for (let k = 0; k <= n; k++) out.push(side(k / n));
    for (let k = 1; k < n; k++) { const t = k / n, x = -w1 + 2 * w1 * t; out.push([x, H - dip * Math.sin(Math.PI * t) + horn * Math.pow(Math.abs(2 * t - 1), 3)]); }
    for (let k = n; k >= 0; k--) { const [x, y] = side(k / n); out.push([-x, y]); }
    const holeW = 2 * hb - 1.2, holeRise = Math.max(0.8, Math.min(H * 0.55, H - dip - 0.9));
    const hole = openingPath({ x: 0, w: holeW, sill: 0, spring: H * 0.12, rise: holeRise, kind: 'pointed' }).reverse();
    const shape = new THREE.Shape(out.concat(hole).map(([x, y]) => new THREE.Vector2(x, y)));
    const z0 = 0.8, z1 = -D - 0.8;
    B.add(hoodKey, new THREE.ExtrudeGeometry(shape, { depth: z0 - z1, bevelEnabled: false, curveSegments: 4 }).translate(0, yH, z1), null, hoodTint);
    // 正面一圈浅色的镶边板（比篷身略大、略往前），外沿和拱洞各一道亮的线脚
    const face = new THREE.Shape(out.concat(hole).map(([x, y]) => new THREE.Vector2(x * 1.02, y * 1.01)));
    B.add(trimKey, new THREE.ExtrudeGeometry(face, { depth: 0.22, bevelEnabled: false, curveSegments: 4 }).translate(0, yH - 0.02, z0), null, T);
    B.add(trimKey, tube(out.map(([x, y]) => [x * 1.03, yH + y * 1.01 + 0.04, z0 + 0.2]), 0.14, 5), null, [1.08, 1.06, 1.02]);
    B.add(trimKey, tube(hole.map(([x, y]) => [x, yH + y, z0 + 0.24]), 0.09, 4), null, [1.08, 1.06, 1.02]);
    // 两个翘角和正中的金色小尖饰
    for (const sx of [-1, 1]) B.add('metal', cyl(0.02, 0.1, 0.9, 5).translate(sx * w1 * 1.02, yH + Ht - 0.1, z0 + 0.1));
    B.add('metal', cyl(0.02, 0.12, 1.3, 5).translate(0, yH + H - dip, z0 + 0.1));
    B.add('metal', new THREE.SphereGeometry(0.16, 8, 6).translate(0, yH + H - dip + 0.45, z0 + 0.1));
    bag.addBag(B, M);
  }
  return { bag, at };
}

/**
 * 沿坡升高的高架拱廊（第五轮，图二长屋右下那一道）：一长串高而窄、通透的半圆拱券，墩子细，桥面两侧栏杆，墩头带一道浅色的壁柱。
 * path：桥面中线的世界坐标点列 [[x, y, z]…]（y 是桥面高，可以一路升高）；groundY(x, z)：地面；span：开间（墩中到墩中）；pier：墩宽；
 * width：桥宽；deckThick：拱顶以上到桥面的厚；key / trimKey：拱身和压顶 / 壁柱的材质键；finials：栏杆上加带小尖的立柱。拱洞净空不够（< 1.2 米）的那一跨做成实墙。
 * 返回 Bag（世界坐标，直接并进袋子）。
 */
export function arcadeRun({ path, groundY, span = 2.6, pier = 0.6, width = 3.2, deckThick = 0.6, key = 'stone', trimKey = 'ivory', rail = 1.0, finials = false } = {}) {
  const bag = new Bag();
  // 按开间重新取点（折线上等距）
  const seg = [];
  let total = 0;
  for (let i = 0; i + 1 < path.length; i++) { const L = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][2] - path[i][2]); seg.push(L); total += L; }
  const n = Math.max(1, Math.round(total / span)), pts = [];
  for (let k = 0; k <= n; k++) {
    let d = total * k / n, i = 0;
    while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
    const t = Math.min(1, d / seg[i]), A = path[i], B = path[i + 1];
    pts.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
  }
  const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
  for (let k = 0; k < n; k++) {
    const A = pts[k], B = pts[k + 1], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, sx = -uz, sz = ux;
    const mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2;
    const g0 = Math.min(groundY(A[0], A[2]), groundY(B[0], B[2]), groundY(mx, mz), groundY(mx + sx * width / 2, mz + sz * width / 2), groundY(mx - sx * width / 2, mz - sz * width / 2)) - 1.2 - A[1];
    const hA = 0, hB = B[1] - A[1], ow = L - pier, r = ow / 2, top = Math.min(hA, hB) - deckThick, spring = top - r;
    const outline = [[0, g0]];
    if (spring - g0 > 1.2) {
      outline.push([pier / 2, g0], [pier / 2, spring]);
      for (let j = 1; j < 12; j++) { const a = Math.PI - Math.PI * j / 12; outline.push([L / 2 + r * Math.cos(a), spring + r * Math.sin(a)]); }
      outline.push([L - pier / 2, spring], [L - pier / 2, g0]);
    }
    outline.push([L, g0], [L, hB], [0, hA]);
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth: width, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -width / 2);
    const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(sx, 0, sz)).setPosition(A[0], A[1], A[2]);
    bag.add(key, geo, M);
    // 压顶（桥面边上挑出的一道浅色线脚）和两侧的栏杆
    for (const sd of [-1, 1]) {
      const o = sd * (width / 2 + 0.12), p0 = [A[0] + sx * o, A[1], A[2] + sz * o], p1 = [B[0] + sx * o, B[1], B[2] + sz * o];
      bag.add(trimKey, quad([p0[0], p0[1] - 0.3, p0[2]], [p1[0], p1[1] - 0.3, p1[2]], [p1[0], p1[1] + 0.05, p1[2]], [p0[0], p0[1] + 0.05, p0[2]]), null, [1.05, 1.03, 1.0]);
      if (rail > 0) {
        const q0 = [A[0] + sx * sd * (width / 2 - 0.1), A[1], A[2] + sz * sd * (width / 2 - 0.1)], q1 = [B[0] + sx * sd * (width / 2 - 0.1), B[1], B[2] + sz * sd * (width / 2 - 0.1)];
        const g = quad(q0, q1, [q1[0], q1[1] + rail, q1[2]], [q0[0], q0[1] + rail, q0[2]]);
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, Math.round(L), 0, Math.round(L), 1, 0, 0, Math.round(L), 1, 0, 1], 2));
        bag.add('rail', g);
        // finials：栏杆上每隔一段一根带小尖的立柱（参考图里那条发亮的、带小尖顶的栏杆线）
        if (finials) for (const tt of [0, 0.5]) { const fx = q0[0] + (q1[0] - q0[0]) * tt, fy = q0[1] + (q1[1] - q0[1]) * tt, fz = q0[2] + (q1[2] - q0[2]) * tt;
          bag.add(trimKey, box(0.22, rail + 0.15, 0.22).translate(fx, fy, fz), null, [1.06, 1.04, 1.0]); bag.add('metal', cyl(0.01, 0.07, 0.45, 5).translate(fx, fy + rail + 0.15, fz)); }
      }
    }
    // 墩头的浅色壁柱（每个墩的正面一道，节奏清楚）
    if (k > 0) {
      const gp = groundY(A[0], A[2]) - 1, hp = A[1] - deckThick * 0.5 - gp;
      if (hp > 1) for (const sd of [-1, 1]) bag.add(trimKey, box(pier * 0.7, hp, 0.25).translate(0, 0, 0), new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(sx, 0, sz)).setPosition(A[0] + sx * sd * (width / 2 + 0.1), gp, A[2] + sz * sd * (width / 2 + 0.1)), [1.0, 0.98, 0.95]);
    }
  }
  return bag;
}

/**
 * 第六轮的门楼（对着参考图逐项拆的）：**一整座**两层的石构建筑。
 *   下层：连续厚重的石砌体块，正面 arches 个高的尖拱门洞（前后贯通），由粗石墩分隔；最右端是一个更粗的方角墩（扶壁），墩身有竖向线脚和凹槽，直落到岩石上。
 *   中间：一整块水平、等高的露台盖在下层上，四周一圈花格石栏杆（open 里列出的边段不装栏杆，给走道和桥接进来）。
 *   上层：露台上并排 hoods 个同样大小、底面同高、几乎相接的"风帽"——一块厚的、向前上方弧形翘起的篷板（侧面看像横放的 C），
 *     前缘高高翘起、略往外挑，后部落低；篷顶蓝灰、前缘和上缘一道浅色镶边；两侧各一片随篷弧度的侧板；篷下细柱 + 带花格的尖拱。
 *     篷整体绕竖轴转 hoodYaw 度（参考图里开口朝镜头的右前方）。
 * 局部坐标：长度沿 x（-length/2 .. length/2），正面在 z = 0、朝 +z，进深到 -depth；y = 0 是下层底面（站在岩台上）。
 * 返回 { bag, deckY, deck: [[x, z]…]（露台的外轮廓，局部）, ends: { left: [x, y, z], right: [x, y, z] }（露台两端正中的点，接走道 / 桥用） }。
 * 材质键：key（石）、trimKey（栏杆压顶、镶边、柱）、hoodKey（篷）、'rail'、'metal'。
 */
export function gateHall({ length = 19, depth = 5.2, baseH = 7, arches = 3, pier = 1.3, cornerPier = 2.2, below = 6, hoods = 4, colH = 2.8, hoodH = 3.2, hoodYaw = 18,
  key = 'stone', trimKey = 'ivory', hoodKey = 'roof', hoodTint = null, open = [] } = {}) {
  const bag = new Bag(), L = length / 2, D = depth, T = [1.03, 1.03, 1.05];
  // ---- 下层：前后两面带尖拱门洞的厚墙 + 两端的端墙 + 石墩（墩比墙凸出），右端是更粗的角墩
  const bayW = (length - cornerPier - pier * (arches - 1) - pier * 0.8) / arches;
  const ops = [];
  let x = -L + pier * 0.8;
  for (let i = 0; i < arches; i++) { ops.push({ x: x + bayW / 2, w: bayW * 0.8, spring: baseH * 0.5, rise: Math.min(bayW * 0.8 * 1.1, baseH * 0.4), kind: 'pointed' }); x += bayW + pier; }
  const wall = extrude(notchedOutline({ width: length, bottom: -below, top: baseH, openings: ops }), 0.9);   // 拱洞一直通到底边（-below，埋在岩台里）
  for (const z of [-0.45, -D + 0.45]) bag.add(key, wall, new THREE.Matrix4().makeTranslation(0, 0, z));
  for (const sx of [-1, 1]) bag.add(key, box(0.9, baseH + below, D).translate(sx * (L - 0.45), -below, -D / 2), null, [0.95, 0.95, 0.97]);
  // 墩：拱洞之间（凸出墙面 0.4 米），右端角墩更粗、带竖槽
  x = -L + pier * 0.8;
  const pierXs = [-L + pier * 0.4];
  for (let i = 0; i < arches - 1; i++) { x += bayW; pierXs.push(x + pier / 2); x += pier; }
  for (const px of pierXs) for (const z of [0.2, -D - 0.2]) bag.add(key, box(pier, baseH + below - 0.3, 0.5).translate(px, -below, z), null, [0.97, 0.97, 1.0]);
  const cx = L - cornerPier / 2 + 0.3;
  bag.add(key, box(cornerPier, baseH + below + 0.6, D + 1.4).translate(cx, -below, -D / 2), null, [0.92, 0.93, 0.96]);
  for (const dx of [-0.55, 0, 0.55]) bag.add(key, box(0.18, baseH + below - 0.4, 0.2).translate(cx + dx, -below, 0.75), null, [0.7, 0.72, 0.76]);   // 角墩正面的竖槽（深色的细条）
  for (const dz of [-1.2, -2.6, -4.0]) bag.add(key, box(0.2, baseH + below - 0.4, 0.18).translate(cx + cornerPier / 2 + 0.05, -below, dz), null, [0.7, 0.72, 0.76]);
  // 拱洞里暗一点（洞里是暗的，但前后贯通，能看穿到后面）：洞顶的拱腹压暗
  for (const o of ops) bag.add(key, box(o.w, 0.3, D - 1.6).translate(o.x, o.spring + o.rise - 0.25, -D / 2), null, [0.45, 0.45, 0.48]);
  // ---- 露台：一整块等高的板，挑出 0.6 米；下面一道线脚；四周栏杆（open 的边段除外）
  const deckY = baseH, ox = 0.6;
  bag.add(trimKey, box(length + 2 * ox, 0.45, D + 2 * ox).translate(0, deckY - 0.45, -D / 2), null, T);
  bag.add(key, box(length + 2 * ox - 0.4, 0.3, D + 2 * ox - 0.4).translate(0, deckY - 0.75, -D / 2), null, [0.85, 0.86, 0.9]);
  const deck = [[-L - ox, ox], [L + ox, ox], [L + ox, -D - ox], [-L - ox, -D - ox]];
  const railSide = (a, b, side) => {   // a、b：[x, z]；side 用来查 open
    if (open.includes(side)) return;
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx);
    const M = new THREE.Matrix4().makeRotationY(ang).setPosition(a[0], deckY, a[1]);
    bag.add(trimKey, box(l, 0.22, 0.3).translate(l / 2, 0, 0), M, T);
    bag.add('rail', railPanel(0, l, 0.22, 0, 0.85), M);
    bag.add(trimKey, box(l, 0.12, 0.34).translate(l / 2, 1.07, 0), M, [1.08, 1.06, 1.02]);
    const np = Math.max(1, Math.round(l / 3));
    for (let k = 0; k <= np; k++) bag.add(trimKey, box(0.32, 1.25, 0.32).translate(0, 0, 0), new THREE.Matrix4().makeRotationY(ang).setPosition(a[0] + dx * k / np, deckY, a[1] + dz * k / np), T);
  };
  railSide(deck[0], deck[1], 'front'); railSide(deck[2], deck[3], 'back'); railSide(deck[3], deck[0], 'left'); railSide(deck[1], deck[2], 'right');
  // ---- 上层：hoods 个风帽，等宽、底面同高、几乎相接
  // 第七轮（主会话重写，对着参考图放大后的结构）：每个风帽 = 一块**厚的前脸板** + 从前脸板顶缘往后下方凹弧落下的**篷面** + 两侧随篷弧度的**封板**，是一个有体积的楔形：
  //   前脸板：宽 w、从柱腰（colH * 0.5）到顶（colH + hoodH），略往前倾；下部开一个带花格的尖拱洞；顶缘中间下凹、两角往外上方翘起（船形 / 帽檐）；顶缘一道金色镶边。
  //   篷面：前高后低的凹弧（滑雪跳台形），后缘落在后排柱顶；两层（有厚度）。封板把两侧封住，所以从斜前方看是一个实心的风帽，不是薄片。
  //   篷下四根细柱。hoodYaw：风帽相对建筑正面的转角（0 = 开口和下层拱洞同一朝向）。
  const hw = (length - 0.4) / hoods;
  for (let i = 0; i < hoods; i++) {
    const hx = -L + 0.2 + hw * (i + 0.5), w = hw - 0.55, hd = D - 0.5, top = colH + hoodH, pb = colH * 0.5, lean = 0.55, horn = 0.15 * hoodH, dip = 0.09 * hoodH;
    const H = new Bag();
    for (const sx of [-1, 1]) for (const z of [-0.25, -hd + 0.25]) H.add(trimKey, cyl(0.14, 0.18, colH + 0.3, 8).translate(sx * (w / 2 - 0.22), 0, z), null, T);
    // 顶缘曲线（x → y）：中间下凹 dip，两角翘起 horn，角尖略往外挑
    const topY = (u) => top - dip * (1 - u * u) + horn * Math.pow(Math.abs(u), 3);   // u = -1..1
    const topX = (u) => u * (w / 2) * (1 + 0.10 * Math.pow(Math.abs(u), 4));
    // 前脸板的外轮廓（局部 x-y）：左下 → 尖拱洞 → 右下 → 右角尖 → 顶缘（下凹）→ 左角尖
    const aw = w * 0.62, as = pb + (top - pb) * 0.18, ar = Math.min((top - pb) * 0.42, aw * 0.95);
    const out = [[-w / 2, pb], [-aw / 2, pb], [-aw / 2, as]];
    for (const [ax, ay] of archCurve('pointed', aw, ar, 8)) out.push([ax, as + ay]);
    out.push([aw / 2, as], [aw / 2, pb], [w / 2, pb]);
    for (let k = 12; k >= -12; k--) out.push([topX(k / 12), topY(k / 12)]);
    const face = extrude(out, 0.34);
    // 前倾：越高越往前（y → z 的错切），板的正面在 z = 0 一线
    const shear = (g) => { const a = g.attributes.position; for (let k = 0; k < a.count; k++) a.setZ(k, a.getZ(k) + lean * (a.getY(k) - pb) / (top - pb)); g.computeVertexNormals(); return g; };
    H.add(hoodKey, shear(face), null, hoodTint ? hoodTint.map((c) => c * 1.12) : [1.0, 1.0, 1.03]);
    // 拱洞里的花格：中竖棂 + 两个小尖拱
    H.add(trimKey, shear(tube([[0, pb, 0], [0, as + ar * 0.55, 0]], 0.06, 4)), null, T);
    for (const sx of [-1, 1]) H.add(trimKey, shear(tube(archCurve('pointed', aw / 2, ar * 0.5, 6).map(([ax, ay]) => [ax + sx * aw / 4, as + ay, 0]), 0.055, 4)), null, T);
    H.add(trimKey, shear(tube(archCurve('pointed', aw, ar, 8).map(([ax, ay]) => [ax, as + ay, 0.2]), 0.09, 5)), null, T);
    // 篷面：从前脸板顶缘（x 方向 13 个点）往后下方落到后缘（y = colH + 0.35, z = -hd）；剖面是凹弧（前陡后平）
    const NX = 12, NK = 8, back = colH + 0.35;
    const P = (a, k, off) => { const u = -1 + 2 * a / NX, t = k / NK, e = 1 - Math.pow(1 - t, 2.2);   // e：0（前缘）→ 1（后缘），前段下落快
      const x = topX(u) * (1 - 0.06 * t), y0 = topY(u), y = y0 + (back + 0.25 * u * u - y0) * e, z = lean * (y0 - pb) / (top - pb) * (1 - t) - hd * t;
      return [x, y + off, z]; };
    const skin = (off, flip) => { const tri = [];
      for (let a = 0; a < NX; a++) for (let k = 0; k < NK; k++) { const A = P(a, k, off), B = P(a + 1, k, off), C = P(a + 1, k + 1, off), Dq = P(a, k + 1, off);
        if (flip) tri.push(...A, ...C, ...B, ...A, ...Dq, ...C); else tri.push(...A, ...B, ...C, ...A, ...C, ...Dq); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g; };
    H.add(hoodKey, skin(0, true), null, hoodTint);                                                   // 篷顶（朝上、朝后）
    H.add(hoodKey, skin(-0.3, false), null, hoodTint ? hoodTint.map((c) => c * 0.6) : [0.6, 0.6, 0.64]);   // 篷底（暗）
    // 两侧封板：篷的侧缘 → 往下到柱腰 pb 的一片（前高后低的三角形曲边板）
    for (const sx of [-1, 1]) { const a = sx > 0 ? NX : 0, tri = [];
      for (let k = 0; k < NK; k++) { const A = P(a, k, 0), B = P(a, k + 1, 0), A0 = [A[0], Math.min(A[1], pb + (back - pb) * (k / NK)), A[2]], B0 = [B[0], Math.min(B[1], pb + (back - pb) * ((k + 1) / NK)), B[2]];
        tri.push(...A, ...B, ...B0, ...A, ...B0, ...A0, ...A, ...B0, ...B, ...A, ...A0, ...B0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals();
      H.add(hoodKey, g, null, hoodTint ? hoodTint.map((c) => c * 0.9) : [0.9, 0.9, 0.93]); }
    // 顶缘的金色镶边（逆光里被勾亮的那一道）+ 两个角尖的小尖饰；前脸板下沿一道浅色线脚
    const lip = []; for (let k = -12; k <= 12; k++) { const u = k / 12; lip.push([topX(u), topY(u) + 0.06, lean * (topY(u) - pb) / (top - pb) + 0.1]); }
    H.add(trimKey, tube(lip.map(([x, y, z]) => [x, y - 0.12, z]), 0.2, 6), null, [1.5, 1.42, 1.25]);   // 顶缘的浅色压顶（逆光里一道亮边）
    H.add('metal', tube(lip, 0.11, 5));
    for (const sx of [-1, 1]) H.add('metal', cyl(0.02, 0.08, 0.7, 5).translate(topX(sx), topY(sx), lean * (topY(sx) - pb) / (top - pb) + 0.1));
    H.add(trimKey, box(w + 0.1, 0.16, 0.5).translate(0, pb - 0.16, 0.05), null, [1.08, 1.05, 1.0]);
    const Mh = new THREE.Matrix4().makeRotationY(hoodYaw * Math.PI / 180).setPosition(hx, deckY, -0.15);
    bag.addBag(H, Mh);
  }
  return { bag, deckY, deck, ends: { left: [-L - ox, deckY, -D / 2], right: [L + ox, deckY, -D / 2] } };
}
