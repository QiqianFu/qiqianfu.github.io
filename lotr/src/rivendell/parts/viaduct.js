// 连接件之一：高架拱廊 / 栈桥 viaduct(opts)。沿一条世界坐标的折线 / 曲线，生成"一串拱券托着一条走道"，
// 墩子落到地上（传入 groundY(x, z)），可以逐渐升高、弯曲；可选上层廊柱 + 屋顶（带顶的长廊）。
// 本文件也导出几个共用的小工具（resample、sweep、quad），plaza.js / archbridge.js 用。
//
// 用法：
//   import { viaduct } from './parts/viaduct.js';
//   const g = viaduct({ path: [[x,y,z], …], groundY: (x, z) => terrain.height(x, z), width: 3.2, span: 8, kind: 'pointed' });
//   scene.add(g);      // 返回 THREE.Group，已经上好 skin() 的材质；约 3–6 个 mesh（stone / rail / roof / dark）
//
// 参数（opts，全部有缺省）：
//   path       [[x, y, z], …]  **走道面中线**的世界坐标点列（至少 2 点；y 是桥面高度，所以可以升降）。不要求等距。
//   groundY    (x, z) => y     地面高度函数，墩子落到它下面 0.8 米；缺省 () => path 最低点 - 10
//   smooth     true            点列过 Catmull-Rom 曲线（弯得圆）；false = 折线
//   width      3.0             走道（含两侧护墙）总宽
//   span       8               目标拱跨（墩中心到墩中心）；实际会把总长等分成整数个，所以略有变化
//   pier       0.2 * span      墩宽（沿路方向）
//   kind       'pointed'       拱形：'pointed' 尖拱 | 'round' 半圆 | 'segment' 弓形 | 'ogee' 葱形
//   rise       自动            拱高（缺省：尖拱 0.8×净跨，圆拱 0.5×净跨）。adapt 时会按地面净空缩小
//   adapt      true            拱下净空不够（地面升上来）时把拱压矮，矮到不足 1 米就改成实心墙（山坡里的那几跨）
//   deckThick  0.9             拱顶以上到桥面的厚度
//   parapet    'rail'          护栏：'rail' 矮墙 + 栏杆薄片 | 'solid' 实心矮墙 | 'none'
//   parapetH   1.0             护栏总高（'solid' 时是墙高）
//   gallery    null            给一个对象就在桥面上加一道有顶的长廊：
//                              { h: 3.6 廊柱高, colEvery: 2.6 柱距, roof: 'roof' | 'cream' 屋面材质键, pitch: 0.42 屋面起坡高/半宽,
//                                eave: 0.7 出檐, open: true 两侧开敞（false = 再加一道矮窗台墙）, kind: 'stone' 柱的材质键 }
//   pierInset  0.82           墩身横向宽度 = 桥宽 × 这个数（墩比桥面窄一圈，拱洞里看得到墩的侧面）
//   below      0.8             墩子比地面再往下埋多深
//   tint       null            桥身顶点色 [r, g, b]（线性），略调明暗用
//   name       'viaduct'
// 返回 THREE.Group；group.userData = { frames（各墩处的 {p, t} ）, length, spans }，供 complex 在端头接台阶、门楼。
//
// 约定：返回的几何体已经是世界坐标，不要再给 Group 设置位置（放在原点）；path 的方向无所谓。

import * as THREE from 'three';
import { Bag, box } from './util.js';
import { archCurve } from './arch.js';
import { panel } from './facade.js';
import { skin, SKIN_PROJECT, SKIN_NO_SHADOW } from './skin.js';

// ---------------------------------------------------------------- 共用工具
/** 按弧长把点列重新采成 n+1 个点（等距）。smooth = Catmull-Rom。返回 [[x, y, z], …]。 */
export function resample(points, n, smooth = true) {
  const v = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  if (smooth && v.length > 2) return new THREE.CatmullRomCurve3(v, false, 'centripetal').getSpacedPoints(n).map((p) => [p.x, p.y, p.z]);
  const S = [0];
  for (let i = 1; i < v.length; i++) S.push(S[i - 1] + v[i].distanceTo(v[i - 1]));
  const out = [];
  for (let k = 0; k <= n; k++) {
    const s = S[S.length - 1] * k / n; let i = 1;
    while (i < S.length - 1 && S[i] < s) i++;
    const f = (s - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]);
    const p = v[i - 1].clone().lerp(v[i], f); out.push([p.x, p.y, p.z]);
  }
  return out;
}
export const polyLength = (points) => { let L = 0; for (let i = 1; i < points.length; i++) L += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]); return L; };

/** 点列每点的水平切向和侧向（侧向 = 切向绕 y 转 -90°，即前进方向的右手边）。返回 [{ p, t: [tx, tz], s: [sx, sz], miter }]。 */
export function frames(pts) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[2] - a[2]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
    // 折角处把宽度放大 1/cos(半角)，让沿路扫出来的带子不变窄
    const a2 = pts[Math.max(0, i - 1)], b2 = pts[i];
    let ux = b2[0] - a2[0], uz = b2[2] - a2[2]; const Lu = Math.hypot(ux, uz);
    let vx = (pts[Math.min(pts.length - 1, i + 1)][0] - p[0]), vz = (pts[Math.min(pts.length - 1, i + 1)][2] - p[2]); const Lv = Math.hypot(vx, vz);
    let miter = 1;
    if (Lu > 1e-6 && Lv > 1e-6) { const c = (ux * vx + uz * vz) / (Lu * Lv); miter = 1 / Math.max(0.6, Math.sqrt((1 + c) / 2)); }
    return { p, t: [tx, tz], s: [-tz, tx], miter };
  });
}

/** 往 arr 里推一个四边形（a b c d 顺序成环），自动翻面使法线朝 want（[x, y, z]）。 */
export function quad(arr, a, b, c, d, want) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * want[0] + ny * want[1] + nz * want[2] >= 0) arr.push(...a, ...b, ...c, ...a, ...c, ...d);
  else arr.push(...a, ...c, ...b, ...a, ...d, ...c);
}
/** 三角形列表 → 平面法线的几何体（uv 留给 bag.build 的 project 去投）。 */
export function trisGeo(tris) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * 沿 frames 扫一个截面。profile：[[offset, dy], …] 的**封闭**多边形（offset 沿侧向，dy 沿 y，相对 frame.p）。
 * 返回三角形数组（不含两端的封口）。ends = true 时在两端各封一块盖（凸多边形的截面才对）。
 */
export function sweep(fr, profile, { ends = false } = {}) {
  const tris = [], n = profile.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = profile[i], b = profile[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area >= 0 ? 1 : -1;   // 截面是逆时针（在 offset-dy 平面）时外法线 = (dd, -de)
  const at = (f, k) => { const [o, dy] = profile[k % n]; return [f.p[0] + f.s[0] * o * f.miter, f.p[1] + dy, f.p[2] + f.s[1] * o * f.miter]; };
  for (let i = 0; i + 1 < fr.length; i++) {
    for (let k = 0; k < n; k++) {
      const a = profile[k], b = profile[(k + 1) % n];
      const de = b[0] - a[0], dd = b[1] - a[1];
      const oe = dd * sg, oy = -de * sg;   // 截面平面里的外法线
      const f = fr[i];
      const want = [f.s[0] * oe, oy, f.s[1] * oe];
      quad(tris, at(fr[i], k), at(fr[i], k + 1), at(fr[i + 1], k + 1), at(fr[i + 1], k), want);
    }
  }
  if (ends) {
    for (const [f, dir] of [[fr[0], [-fr[0].t[0], 0, -fr[0].t[1]]], [fr[fr.length - 1], [fr[fr.length - 1].t[0], 0, fr[fr.length - 1].t[1]]]]) {
      for (let k = 1; k + 1 < n; k++) {
        const a = at(f, 0), b = at(f, k), c = at(f, k + 1), r = [];
        quad(r, a, b, c, c, dir); tris.push(...r.slice(0, 9));
      }
    }
  }
  return tris;
}

// ---------------------------------------------------------------- 主函数
export function viaduct(opts = {}) {
  const {
    path, smooth = true, width = 3.0, span = 8, kind = 'pointed', adapt = true, deckThick = 0.7, parapet = 'rail', parapetH = 1.0,
    gallery = null, pierInset = 0.82, below = 0.8, tint = null, name = 'viaduct',
  } = opts;
  const lowest = Math.min(...path.map((p) => p[1]));
  const groundY = opts.groundY || (() => lowest - 10);
  const pierW = opts.pier ?? span * 0.2;
  const L = polyLength(path), nSpan = Math.max(1, Math.round(L / span));
  const pts = resample(path, nSpan, smooth);
  const fr = frames(pts);
  const bag = new Bag();
  const T = (arr, mat, t = tint) => { if (arr.length) bag.add(mat, trisGeo(arr), null, t); };

  // --- 墩子（竖直）。端头的墩子也有，作为桥台
  // --- 每一跨：沿弦线的拱墙
  const spans = [];
  for (let i = 0; i < nSpan; i++) {
    const A = pts[i], B = pts[i + 1];
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], Lc = Math.hypot(dx, dy, dz);
    const X = new THREE.Vector3(dx, dy, dz).normalize(), Zs = new THREE.Vector3(-dz, 0, dx).normalize();   // 侧向
    const Y = new THREE.Vector3().crossVectors(Zs, X).normalize();
    const Zr = new THREE.Vector3().crossVectors(X, Y).normalize();
    const mat = new THREE.Matrix4().makeBasis(X, Y, Zr).setPosition(A[0], A[1], A[2]);
    // 净空：弦线中点下面的地面
    const mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, my = (A[1] + B[1]) / 2;
    const clear = my - groundY(mx, mz);
    const ow = Lc - pierW;
    let rise = opts.rise ?? (kind === 'round' ? ow / 2 : kind === 'segment' ? ow * 0.3 : ow * 0.95);
    const crown = 0.4;
    const avail = clear - deckThick - crown + 0.4;   // 拱脚落在地面之上时的最大拱高（含半径内的竖直段）
    let springDrop = deckThick + crown + rise;       // 拱脚在桥面下多深
    let open = true;
    if (adapt && springDrop > clear - 0.2) {
      const r2 = Math.min(rise, avail * 0.75);
      if (r2 < 1.0) open = false; else { rise = r2; springDrop = deckThick + crown + rise; }
    }
    const bottom = -springDrop - 0.01;
    let shapePts;
    if (open) {
      shapePts = [[0, bottom], [pierW / 2, bottom]];
      for (const [ax, ay] of archCurve(kind, ow, rise, 8)) shapePts.push([pierW / 2 + ow / 2 + ax, bottom + 0.01 + ay]);
      shapePts.push([Lc - pierW / 2, bottom], [Lc, bottom], [Lc, 0], [0, 0]);
    } else {
      // 实心跨（山坡里的）：一整块墙，底边落到地面以下
      const low = Math.min(groundY(A[0], A[2]), groundY(B[0], B[2]), groundY(mx, mz)) - below - Math.min(A[1], B[1]) - 0.3;
      const lo2 = Math.min(low, -deckThick - 1.0);
      shapePts = [[0, lo2], [Lc, lo2], [Lc, 0], [0, 0]];
    }
    const shape = new THREE.Shape(shapePts.map(([x, y]) => new THREE.Vector2(x, y)));
    bag.add('stone', new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -width / 2), mat, tint);
    spans.push({ A, B, open, rise, springDrop });
  }
  // --- 墩：在每个节点，顶到相邻两跨拱脚的最浅处
  for (let i = 0; i <= nSpan; i++) {
    const f = fr[i], p = f.p;
    const sd = Math.max(...[spans[i - 1], spans[i]].filter(Boolean).filter((s) => s.open).map((s) => s.springDrop), deckThick + 0.5);
    const top = p[1] - sd - 0.02, g = groundY(p[0], p[2]) - below;
    // 在墩脚下也取两侧角点的最低地面，免得斜坡上悬空
    let lo = g;
    for (const so of [-1, 1]) for (const to of [-1, 1]) lo = Math.min(lo, groundY(p[0] + f.s[0] * so * width / 2 + f.t[0] * to * pierW / 2, p[2] + f.s[1] * so * width / 2 + f.t[1] * to * pierW / 2) - below);
    if (top - lo < 0.2) continue;
    const ang = Math.atan2(-f.t[1], f.t[0]);
    // 墩身收分：底比顶宽（梯形截面沿桥宽挤出），横向比桥面窄一圈
    const pw = (i === 0 || i === nSpan) ? pierW * 0.8 : pierW, bat = Math.min(0.9, (top - lo) * 0.04);
    const tr = new THREE.Shape([new THREE.Vector2(-pw / 2 - bat, lo), new THREE.Vector2(pw / 2 + bat, lo), new THREE.Vector2(pw / 2, top), new THREE.Vector2(-pw / 2, top)]);
    const pw2 = width * pierInset;
    bag.add('stone', new THREE.ExtrudeGeometry(tr, { depth: pw2, bevelEnabled: false }).translate(0, 0, -pw2 / 2), new THREE.Matrix4().makeRotationY(ang).setPosition(p[0], 0, p[2]), tint ? tint.map((c) => c * 0.94) : [0.94, 0.94, 0.94]);
  }

  // --- 桥面板（挑出一点的压顶）和护栏
  const topT = [];
  const ov = 0.18, slab = 0.28;
  topT.push(...sweep(fr, [[-width / 2 - ov, 0], [-width / 2 - ov, -slab], [width / 2 + ov, -slab], [width / 2 + ov, 0]], { ends: true }));
  T(topT, 'stone', tint ? tint.map((c) => c * 1.06) : [1.06, 1.06, 1.06]);
  // 走道铺面：单独一条浅色带（'paving'），盖在桥面上，让走道和两侧护墙分出来
  if (parapet !== 'none') bag.add('paving', trisGeo(sweep(fr, [[-width / 2 + 0.25, 0.015], [-width / 2 + 0.25, 0.0], [width / 2 - 0.25, 0.0], [width / 2 - 0.25, 0.015]], {})), null, null);
  if (parapet === 'solid') {
    for (const sd of [-1, 1]) T(sweep(fr, [[sd * (width / 2 + ov), 0], [sd * (width / 2 + ov), parapetH], [sd * (width / 2 - 0.3), parapetH], [sd * (width / 2 - 0.3), 0]], { ends: true }), 'stone', tint ? tint.map((c) => c * 1.05) : [1.05, 1.05, 1.05]);
  } else if (parapet === 'rail') {
    const kerb = 0.32;
    for (const sd of [-1, 1]) T(sweep(fr, [[sd * (width / 2 + ov), 0], [sd * (width / 2 + ov), kerb], [sd * (width / 2 - 0.25), kerb], [sd * (width / 2 - 0.25), 0]], { ends: true }), 'stone', tint ? tint.map((c) => c * 1.05) : [1.05, 1.05, 1.05]);
    // 栏杆薄片：每一跨一块，沿弦线
    for (let i = 0; i < nSpan; i++) {
      const A = fr[i], B = fr[i + 1];
      for (const sd of [-1, 1]) {
        const o = sd * (width / 2 - 0.1);
        const a = [A.p[0] + A.s[0] * o * A.miter, A.p[1] + kerb, A.p[2] + A.s[1] * o * A.miter], b = [B.p[0] + B.s[0] * o * B.miter, B.p[1] + kerb, B.p[2] + B.s[1] * o * B.miter];
        const Lh = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.max(0.3, parapetH - kerb);
        const g = panel(0, 1, 0, h, 0, 0, Math.max(1, Math.round(Lh)), 0, 1);
        // 把 x∈[0,1] 拉成弦线（含坡度）：直接改顶点
        const pos = g.attributes.position;
        for (let k = 0; k < pos.count; k++) { const u = pos.getX(k), y = pos.getY(k); pos.setXYZ(k, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + y, a[2] + (b[2] - a[2]) * u); }
        g.computeVertexNormals();
        bag.add('rail', g);
      }
    }
  }

  // --- 长廊：两排柱 + 梁 + 双坡屋面
  if (gallery) {
    const gh = gallery.h ?? 3.6, every = gallery.colEvery ?? 2.6, pitch = gallery.pitch ?? 0.42, eave = gallery.eave ?? 0.7;
    const roofKey = gallery.roof ?? 'roof', colKey = gallery.kind ?? 'stone', openG = gallery.open ?? true;
    const hw = width / 2 - 0.3, cr = 0.16;
    // 柱：沿各跨弦线按 colEvery 等分
    for (let i = 0; i < nSpan; i++) {
      const A = fr[i], B = fr[i + 1], Lh = Math.hypot(B.p[0] - A.p[0], B.p[2] - A.p[2]), m = Math.max(1, Math.round(Lh / every));
      for (let k = 0; k < m + (i === nSpan - 1 ? 1 : 0); k++) {
        const u = k / m;
        const px = A.p[0] + (B.p[0] - A.p[0]) * u, py = A.p[1] + (B.p[1] - A.p[1]) * u, pz = A.p[2] + (B.p[2] - A.p[2]) * u;
        const sx = A.s[0] + (B.s[0] - A.s[0]) * u, sz = A.s[1] + (B.s[1] - A.s[1]) * u, sl = Math.hypot(sx, sz) || 1;
        for (const sd of [-1, 1]) {
          const cx = px + sx / sl * sd * hw, cz = pz + sz / sl * sd * hw;
          const col = new THREE.CylinderGeometry(cr * 0.85, cr, gh - 0.35, 6).translate(0, (gh - 0.35) / 2 + 0.3, 0);
          bag.add(colKey, col, new THREE.Matrix4().makeTranslation(cx, py, cz), tint);
          bag.add(colKey, box(cr * 3, 0.3, cr * 3), new THREE.Matrix4().makeTranslation(cx, py, cz), tint);
          bag.add(colKey, new THREE.CylinderGeometry(cr * 1.7, cr * 0.9, 0.3, 6).translate(0, gh - 0.15, 0), new THREE.Matrix4().makeTranslation(cx, py, cz), tint);
        }
      }
    }
    // 梁（沿路连续）
    for (const sd of [-1, 1]) T(sweep(fr, [[sd * (hw + 0.2), gh], [sd * (hw + 0.2), gh + 0.4], [sd * (hw - 0.2), gh + 0.4], [sd * (hw - 0.2), gh]], { ends: true }), colKey);
    if (!openG) for (const sd of [-1, 1]) T(sweep(fr, [[sd * (hw + 0.1), 0], [sd * (hw + 0.1), 0.9], [sd * (hw - 0.1), 0.9], [sd * (hw - 0.1), 0]], { ends: true }), colKey);
    // 双坡屋面：脊在中线，檐向两侧挑出；屋面是一层带厚度的壳（上下两面 + 两侧封边）
    const hr = hw + eave, ridge = gh + 0.4 + hr * pitch, th = 0.18;
    T(sweep(fr, [[-hr, gh + 0.4], [0, ridge], [hr, gh + 0.4], [hr, gh + 0.4 - th], [0, ridge - th * 1.4], [-hr, gh + 0.4 - th]], { ends: false }), roofKey, null);
  }

  const g = bag.build({ name, materials: skin({ rich: true }), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW });
  g.userData = { frames: fr.map((f) => ({ p: f.p, t: f.t })), length: L, spans: nSpan };
  return g;
}
