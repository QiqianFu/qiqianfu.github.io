// 尖拱凉亭（B8 一类）：台基 + 一圈细束柱 + 柱头上长出的尖拱肋（边上的拱 + 对角交叉的肋），没有实顶。返回 Bag。
// 局部坐标：原点在台基底面中心；正面朝 +z；宽 w 沿 x、深 d 沿 z。
import * as THREE from 'three';
import { Bag, tube } from './util.js';
import { clusterColumn } from './column.js';
import { archCurve } from './arch.js';
import { podium } from './stairs.js';

/**
 * w × d：柱网外沿尺寸（柱中到柱中）；nx / nz：每条边上的开间数（柱子数 = 开间数 + 1）；colH：柱高；
 * ribRise：边拱的拱高（尖拱，缺省 = 0.75 × 开间）；crossRise：对角交叉肋的拱高；ribR：肋的半径；
 * base：台基 { h, margin（比柱网宽出多少）, steps: [{ side, width, at }] }。
 * 返回 { bag, columns: [[x, z], …]（柱位，局部坐标）, top: 柱头顶高（台基面以上） }。
 */
export function gazebo({ w = 7, d = 7, nx = 2, nz = 2, colH = 4.5, ribRise = null, crossRise = null, ribR = 0.07, base = { h: 0.45, margin: 0.8, steps: [] }, shafts = 3 } = {}) {
  const bag = new Bag(), H = base.h ?? 0.45, m = base.margin ?? 0.8;
  bag.addBag(podium({ w: w + 2 * m, d: d + 2 * m, h: H, steps: base.steps || [] }));
  const cols = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    if (i > 0 && i < nx && j > 0 && j < nz) continue;              // 只要外圈
    cols.push([-w / 2 + (w * i) / nx, -d / 2 + (d * j) / nz]);
  }
  const col = clusterColumn({ h: colH, n: shafts });
  for (const [x, z] of cols) bag.addBag(col, new THREE.Matrix4().makeTranslation(x, H, z));
  const top = H + colH;
  // 一道尖拱肋：从 a 到 b（[x, z]），拱高 rise
  const rib = (a, b, rise) => {
    const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const pts = archCurve('pointed', span, rise, 8).map(([s, y]) => {
      const t = (s + span / 2) / span;
      return [a[0] + (b[0] - a[0]) * t, top + y, a[1] + (b[1] - a[1]) * t];
    });
    bag.add('stone', tube(pts, ribR, 5));
  };
  const bx = w / nx, bz = d / nz;
  // 四条边上的拱
  for (let i = 0; i < nx; i++) for (const z of [-d / 2, d / 2]) rib([-w / 2 + bx * i, z], [-w / 2 + bx * (i + 1), z], ribRise ?? bx * 0.75);
  for (let j = 0; j < nz; j++) for (const x of [-w / 2, w / 2]) rib([x, -d / 2 + bz * j], [x, -d / 2 + bz * (j + 1)], ribRise ?? bz * 0.75);
  // 对角交叉肋，再加两道从对边中柱到对边中柱的肋
  const cr = crossRise ?? Math.hypot(w, d) * 0.5;
  rib([-w / 2, -d / 2], [w / 2, d / 2], cr);
  rib([w / 2, -d / 2], [-w / 2, d / 2], cr);
  if (nx % 2 === 0) rib([0, -d / 2], [0, d / 2], cr * 0.92);
  if (nz % 2 === 0) rib([-w / 2, 0], [w / 2, 0], cr * 0.92);
  return { bag, columns: cols, top };
}

/**
 * 带肋的镂空穹顶亭（图一 B5 一类）：圆的台基（高，像一个圆堡）+ 一圈细柱 + 柱头之间的葱形拱 + 洋葱形的镂空穹顶（实的肋 + 带 alpha 的花格壳）+ 顶上的针尖。
 * r：穹顶底的半径；base：台基高；below：台基往下埋多深；colH：柱高；n：柱子（也是肋）的根数；domeH：穹顶高；needle：针尖高。
 * 材质键：'stone'、'cage'（花格壳，要配 skin.js 的材质）、'rail'、'metal'。原点在台基底面中心。返回 Bag。
 */
export function domePavilion({ r = 5.5, base = 4, below = 6, colH = 4, n = 10, domeH = 8, needle = 2.5 } = {}) {
  const bag = new Bag(), R = r * 0.94;
  bag.add('stone', new THREE.CylinderGeometry(r * 1.10, r * 1.22, base + below, 24).translate(0, (base - below) / 2, 0));
  bag.add('stone', new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.45, 24).translate(0, base - 0.1, 0));
  bag.add('stone', new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.3, 16).translate(0, base + 0.3, 0), null, [0.6, 0.6, 0.6]);
  // 台基边上的一圈栏杆
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2, rr = r * 1.14;
    const x0 = Math.sin(a0) * rr, z0 = Math.cos(a0) * rr, x1 = Math.sin(a1) * rr, z1 = Math.cos(a1) * rr, L = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x0, base + 0.35, z0, x1, base + 0.35, z1, x1, base + 1.3, z1, x0, base + 0.35, z0, x1, base + 1.3, z1, x0, base + 1.3, z0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, 1, 0, 0, L, 1, 0, 1], 2));
    g.computeVertexNormals();
    bag.add('rail', g);
  }
  const y0 = base + 0.35, top = y0 + colH;
  // 穹顶的剖面（洋葱形：先略鼓出、再收成尖）
  const key = [[1.0, 0], [1.07, 0.16], [1.02, 0.36], [0.82, 0.58], [0.52, 0.78], [0.22, 0.92], [0.03, 1.0]];
  const prof = new THREE.SplineCurve(key.map(([x, y]) => new THREE.Vector2(x * r, y * domeH))).getPoints(16);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    bag.add('stone', new THREE.CylinderGeometry(0.2, 0.24, colH, 8).translate(R * s, y0 + colH / 2, R * c));
    bag.add('stone', new THREE.CylinderGeometry(0.42, 0.22, 0.5, 8).translate(R * s, top - 0.25, R * c));
    bag.add('stone', tube(prof.map((q) => [q.x * s, top + 0.5 + q.y, q.x * c]), 0.17, 5));           // 肋
    // 柱与柱之间的葱形拱（一片开了洞的薄板）
    const a2 = ((i + 0.5) / n) * Math.PI * 2, chord = 2 * R * Math.sin(Math.PI / n), ap = R * Math.cos(Math.PI / n);
    const arch = archCurve('ogee', chord - 0.5, 1.5, 8).map(([x, y]) => [x, y]);
    const outline = [[-chord / 2, 0], ...arch, [chord / 2, 0], [chord / 2, 1.9], [-chord / 2, 1.9]];
    const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    bag.add('stone', new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15),
      new THREE.Matrix4().makeRotationY(a2).setPosition(ap * Math.sin(a2), top - 1.4, ap * Math.cos(a2)));
  }
  bag.add('stone', new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.4, 24, 1, true).translate(0, top + 0.5, 0));
  // 花格壳：u 绕一圈重复 2n 次，v 从檐到顶 3 次
  const shell = new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(q.x * 0.985, q.y)), 2 * n).translate(0, top + 0.5, 0);
  const uv = shell.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * n, uv.getY(i) * 3);
  bag.add('cage', shell);
  bag.add('metal', new THREE.CylinderGeometry(0.03, 0.14, needle, 6).translate(0, top + 0.4 + domeH + needle / 2, 0));
  return bag;
}

/**
 * 白石细柱：八角的高柱墩 + 带线脚的柱础 + 略收分的圆柱身（下部一道箍、柱头下一道颈线）+ 向外张开的花苞形柱头（四片外翻的叶尖）。
 * h：总高；r：柱身下端的半径。原点在柱墩底面中心。返回 Bag（'ivory'）。近景用：线脚都是真的几何（旋转面）。
 */
export function eleganColumn({ h = 4, r = 0.15, pedestal = 0.9, seg = 18 } = {}) {
  const bag = new Bag(), V = (x, y) => new THREE.Vector2(x, y);
  // 柱墩：八角，上下各一道线脚
  const pw = r * 1.95, ped = [V(0.001, 0), V(pw * 1.22, 0), V(pw * 1.22, 0.10), V(pw * 1.08, 0.16), V(pw, 0.20), V(pw, pedestal - 0.16), V(pw * 1.10, pedestal - 0.10), V(pw * 1.16, pedestal - 0.04), V(pw * 1.16, pedestal), V(0.001, pedestal)];
  const pg = new THREE.LatheGeometry(ped, 8, Math.PI / 8).toNonIndexed(); pg.computeVertexNormals();
  bag.add('ivory', pg);
  // 柱础（两道圆线脚夹一道凹线）、柱身、箍、颈线、柱头
  const y0 = pedestal, capH = Math.min(0.62, h * 0.16), yc = h - capH, sh = yc - y0, rt = r * 0.86, prof = [V(0.001, y0)];
  const ring = (y, rr, bulge, hh) => { for (let i = 0; i <= 6; i++) { const a = Math.PI * (i / 6); prof.push(V(rr + bulge * Math.sin(a), y + hh * (i / 6))); } };
  ring(y0, r * 1.30, r * 0.30, 0.11); prof.push(V(r * 1.12, y0 + 0.13), V(r * 1.12, y0 + 0.17)); ring(y0 + 0.17, r * 1.10, r * 0.20, 0.08);
  const shaftR = (t) => r + (rt - r) * t - r * 0.02 * Math.sin(Math.PI * t) * -1;   // 略鼓的收分
  prof.push(V(shaftR(0), y0 + 0.27));
  for (let i = 1; i <= 3; i++) prof.push(V(shaftR(0.16 * i / 3), y0 + 0.27 + sh * 0.16 * i / 3));
  ring(y0 + 0.27 + sh * 0.16, shaftR(0.17), r * 0.16, 0.07);                                                    // 柱身下部的箍
  for (let i = 1; i <= 6; i++) { const t = 0.2 + 0.72 * i / 6; prof.push(V(shaftR(t), y0 + 0.27 + (sh - 0.27) * t)); }
  ring(yc - 0.10, rt * 1.02, r * 0.20, 0.07);                                                                    // 颈线
  for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push(V(rt * (1.0 + 0.95 * t * t * (1.25 - 0.25 * t)), yc + capH * 0.9 * t)); }   // 花苞形柱头：先直后张
  prof.push(V(rt * 2.05, yc + capH * 0.96), V(rt * 1.7, yc + capH), V(0.001, yc + capH));
  bag.add('ivory', new THREE.LatheGeometry(prof, seg));
  for (let k = 0; k < 4; k++) {   // 四片外翻的叶尖
    const a = k * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), R = rt * 1.75;
    bag.add('ivory', tube([[c * R * 0.55, yc + capH * 0.35, s * R * 0.55], [c * R * 0.95, yc + capH * 0.75, s * R * 0.95], [c * R * 1.32, yc + capH * 1.02, s * R * 1.32], [c * R * 1.42, yc + capH * 1.22, s * R * 1.42]], [rt * 0.42, rt * 0.36, rt * 0.22, rt * 0.05], 5));
  }
  return bag;
}

/**
 * 尖拱凉亭，近景细化版（图三 B8）：方的平面、四角各切去一小段，每个角上是一对细柱（共 8 根）；柱头往上像树枝一样分叉——
 * 相邻的柱之间是尖拱肋（长边高、切角处是窄的尖拱），每根柱再有一道大弧肋升到亭心汇成一个尖，肋与肋之间有斜的细枝相连；没有实顶。
 * 坐在带线脚的石台基上，正面（+z）中间三级台阶。
 * side：方形的边长（柱心到柱心）；inset：柱离角多远；colH：柱高；base：{ h 台基高, margin 台基比柱网宽出多少, stepW 台阶宽, steps 级数, tread }。
 * 返回 { bag, columns: [[x, z]…], top: 柱顶高 }。材质键：'ivory'（柱、肋）、'stone' / 'paving'（台基）。原点在台基底面中心。
 */
export function branchGazebo({ side = 5.6, inset = 0.85, colH = 4.0, colR = 0.15, base = {}, archRise = 2.5, crownRise = 3.6, ribR = 0.075 } = {}) {
  const bag = new Bag(), { h: H = 1.15, margin = 0.75, stepW = 3.0, steps = 3, tread = 0.45 } = base, hs = side / 2, q = hs - inset;
  // 台基：切角的方形，下面一道勒脚、上面一道挑出的压顶（两层线脚）
  const oct = (half, cut) => [[-half + cut, -half], [half - cut, -half], [half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut]];
  const slab = (half, cut, y, hh, key, tint = null) => {
    const sh = new THREE.Shape(oct(half, cut).map(([x, z]) => new THREE.Vector2(x, -z)));
    bag.add(key, new THREE.ExtrudeGeometry(sh, { depth: hh, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), null, tint);
  };
  const half = hs + margin, cut = inset * 1.15 + margin * 0.42;
  slab(half + 0.10, cut, 0, 0.26, 'stone', [0.82, 0.85, 0.92]);
  slab(half, cut, 0.26, H - 0.26 - 0.20, 'stone', [0.86, 0.89, 0.96]);
  slab(half + 0.05, cut, H - 0.20, 0.07, 'stone', [0.95, 0.97, 1.02]);
  slab(half + 0.11, cut, H - 0.13, 0.13, 'paving', [1.05, 1.05, 1.05]);
  // 正面的台阶（每级从地面砌起）
  const rz = H / (steps + 1);
  for (let i = 0; i < steps; i++) {
    bag.add('paving', new THREE.BoxGeometry(stepW, (i + 1) * rz, tread + 0.02).translate(0, (i + 1) * rz / 2, half + (steps - i - 0.5) * tread), null, [0.98, 0.99, 1.03]);
    bag.add('paving', new THREE.BoxGeometry(stepW + 0.06, 0.05, tread + 0.05).translate(0, (i + 1) * rz - 0.025, half + (steps - i - 0.5) * tread + 0.015));   // 踏面略挑出的一道边
  }
  // 八根柱：按绕亭心的角度排一圈
  const cols = [[q, hs], [hs, q], [hs, -q], [q, -hs], [-q, -hs], [-hs, -q], [-hs, q], [-q, hs]];
  const col = eleganColumn({ h: colH, r: colR });
  for (const [x, z] of cols) bag.addBag(col, new THREE.Matrix4().makeTranslation(x, H, z));
  const top = H + colH + 0.05, crown = [0, top + crownRise, 0];
  const bez3 = (a, b, c, n = 10) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k])); } return o; };
  const taper = (n, r0, r1) => Array.from({ length: n + 1 }, (_, i) => r0 + (r1 - r0) * i / n);
  const domeRib = (x, z) => bez3([x, top - 0.1, z], [x * 0.92, top + crownRise * 0.86, z * 0.92], crown, 14);
  cols.forEach(([x, z], i) => {
    // 升到亭心的大弧肋
    const dr = domeRib(x, z);
    bag.add('ivory', tube(dr, taper(14, ribR * 1.15, ribR * 0.5), 6));
    for (const j of [(i + 1) % 8, (i + 7) % 8]) {
      const [nx, nz] = cols[j], span = Math.hypot(nx - x, nz - z), rise = span > side * 0.4 ? archRise : archRise * 0.62;
      const apex = [(x + nx) / 2, top + rise, (z + nz) / 2];
      // 到相邻柱的半个尖拱：先几乎竖直地升起，再弯向拱尖
      bag.add('ivory', tube(bez3([x, top - 0.1, z], [x + (nx - x) * 0.06, top + rise * 0.78, z + (nz - z) * 0.06], apex, 10), taper(10, ribR, ribR * 0.55), 6));
      // 斜的细枝：从这道拱肋的腰上伸到相邻那根大弧肋上
      const nr = domeRib(nx, nz), tgt = nr[8], from = [x + (nx - x) * 0.05, top + rise * 0.42, z + (nz - z) * 0.05];
      bag.add('ivory', tube(bez3(from, [(from[0] + tgt[0]) / 2, tgt[1] * 0.5 + from[1] * 0.5 + 0.5, (from[2] + tgt[2]) / 2], tgt, 8), taper(8, ribR * 0.6, ribR * 0.35), 5));
    }
  });
  bag.add('ivory', tube([[0, top + crownRise - 0.25, 0], [0, top + crownRise + 0.3, 0], [0, top + crownRise + 1.0, 0]], [ribR * 1.3, ribR * 0.9, 0.01], 6));   // 亭心的尖
  return { bag, columns: cols, top };
}
