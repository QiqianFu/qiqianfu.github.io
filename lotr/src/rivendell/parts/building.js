// 房屋类零件。全部返回 Bag（材质键：'stone' 墙、'roof' 屋面、'dark' 门窗洞深处……见 util.js 开头）。
//   白模阶段的（图二、图三在用，接口不变）：spire 塔顶、tower 塔、vaultHall 弧顶长屋、gableHouse 山墙屋、gableBag 双坡体块
//   第二轮细化的（图一在用）：plate 厚板、gableRoof 有厚度有挑檐的双坡屋面、dormer 老虎窗、gableHall 带敞廊的山墙大屋、
//                              capRoof 花苞 / 钟形塔顶、spireTower 带小亭子的细高塔；vaultHall 加了 lunettes（弧顶上的半圆大洞口）和 roofTint
// 局部坐标：原点在建筑底面中心（地面高度），正面朝 +z，长度沿 x，y 向上。摆进世界用 bag.addBag(part, place(x, y, z, rotY))。
import * as THREE from 'three';
import { Bag, box, cyl, tube, bezier } from './util.js';
import { archCurve, openingPath, extrude, notchedOutline } from './arch.js';
import { gableBlock } from '../kit.js';
import { bagFromGroup } from './util.js';
import { DIM } from '../stage.js';
import { facade, gableOutline, gableHalfWidth, railPanel, bowBalcony, openingFrame } from './facade.js';

/**
 * 塔顶。r：底半径；h：高；kind：'cone' 尖锥、'bell' 钟形（下沿外撇再收尖）、'onion' 葱头、'dome' 半球；sides：边数（4 就是四棱锥）。
 * 原点在塔顶底面中心。返回 BufferGeometry（用 'roof' 材质）。
 */
export function spire({ r = 2, h = 6, kind = 'cone', sides = 8, n = 10 } = {}) {
  const prof = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let x;
    if (kind === 'bell') x = r * (1 - t) * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t)) ;
    else if (kind === 'onion') x = r * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.85)) * (1 - t * 0.4) * (t < 0.8 ? 1 : (1 - t) * 5);
    else if (kind === 'dome') x = r * Math.cos(t * Math.PI / 2);
    else x = r * (1 - t);
    const y = kind === 'dome' ? h * Math.sin(t * Math.PI / 2) : h * t;
    prof.push(new THREE.Vector2(Math.max(0.001, x), y));
  }
  prof.unshift(new THREE.Vector2(0.001, 0));
  return new THREE.LatheGeometry(prof, sides, Math.PI / sides);
}

/**
 * 塔：w 见方（sides > 4 时为外接圆直径的多边形）、墙高 h，顶上一个塔顶。
 * roof = { kind, h, over }：over 是塔顶比墙身外扩的量。belfry：顶层开敞的钟层高度（做成深色的一圈洞）。
 */
export function tower({ w = 4, h = 15, sides = 4, roof = { kind: 'cone', h: 7, over: 0.4 }, belfry = 0, finial = 1.2 } = {}) {
  const bag = new Bag(), r = w / 2;
  const body = sides === 4 ? box(w, h, w) : cyl(r, r, h, sides);
  bag.add('stone', body);
  if (belfry > 0) {
    const ring = sides === 4 ? box(w * 1.02, belfry * 0.7, w * 1.02) : cyl(r * 1.02, r * 1.02, belfry * 0.7, sides);
    bag.add('dark', ring, new THREE.Matrix4().makeTranslation(0, h - belfry * 0.85, 0));
  }
  bag.add('stone', (sides === 4 ? box(w + 0.4, 0.4, w + 0.4) : cyl(r + 0.2, r + 0.2, 0.4, sides)).translate(0, h, 0));
  const rr = (sides === 4 ? r * Math.SQRT2 : r) + (roof.over ?? 0.3);
  bag.add('roof', spire({ r: rr, h: roof.h, kind: roof.kind, sides: sides === 4 ? 4 : sides }).translate(0, h + 0.4, 0));
  if (finial > 0) bag.add('stone', cyl(0.02, 0.08, finial, 4).translate(0, h + 0.4 + roof.h * 0.97, 0));
  return bag;
}

/**
 * 弧顶长屋（B6 一类）：长 length（沿 x）、进深 depth（沿 z）、墙高 wallH，上面是跨 depth 的筒形弧顶（拱高 rise，屋脊沿 x）。
 * 正面（+z）开 arches 个巨大的半圆拱洞：archSpan 宽，拱脚高 archSpring；洞里是深色。两端是半圆的端墙。
 * podium：底下的台基高（台基比屋子各边宽出 0.8 m）。
 * profile：弧顶的剖面。'ellipse'（缺省，图一在用）半椭圆，檐口处竖直；'segment' 弓形（一段圆弧，rise < depth/2 时更扁），
 *   屋面大部分朝上——逆光的机位下，半椭圆朝镜头的那半边大多背着太阳，弓形的则大半受光。出檐沿同一段圆弧往下延伸。
 * apse：[-1] / [1] / [-1, 1]，那一端做成半圆的后殿（半圆墙 + 半个穹顶的屋面），筒拱缩短 depth/2；缺省 [] 是两头平的端墙。
 * ridgeZ：双坡顶 'gable' 的屋脊位置（缺省 0 居中；负值把屋脊往后挪，前坡变长变缓）。
 * hip：[-1] / [1]，那一端做成四坡（屋面从端头檐口起坡，配双坡顶 'gable' 用；缺省 [] 不起作用）；hipSlope：端头那片坡比正面陡几倍（缺省 1）。
 * open：缺省 null；给 { bay, r, rows } 时是敞开的亭式大厅——没有墙和室内，一圈细柱（加 rows 排内柱）+ 额枋撑起屋面，端头只留山花，大洞口只是洞。
 * profile 'gable'：两片直坡（略外鼓）的双坡顶，端墙是三角形（缺省不起作用）。
 * trim：缺省 null；给 { crest } 时加柱廊的壁柱、券脸、檐口、勒脚、廊内暗地面和顶棚（crest：双坡顶屋脊脊饰高）。
 * lunettes.glass：'dark' 时洞里是暗的室内 + 几根柱子；true（或一个顶点色）时大洞口里不是暗面，而是浅色衬板 + 窗棂薄片 + 几根竖棂（缺省不起作用）。
 */
export function vaultHall({ length = 30, depth = 12, wallH = 6, rise = 5, arches = 2, archSpan = 8, archSpring = 1.2, over = 0.6, podium = 0, lunettes = null, roofTint = null, profile = 'ellipse', apse = [], trim = null, open = null, hip = [], hipSlope = 1, ridgeZ = 0 } = {}) {
  const bag = new Bag(), L = length / 2, D = depth / 2, y0 = podium;
  // apse 里列出的那一端（-1 = -x 端，1 = +x 端）不是平的端墙，而是半圆的后殿：筒拱在离端头 D 处收住，屋面绕竖轴转半圈成半个穹顶
  const xL = apse.includes(-1) ? -L + D : -L, xR = apse.includes(1) ? L - D : L, wl = xR - xL, xc = (xL + xR) / 2;
  if (podium > 0) bag.add('stone', box(length + 1.6, podium, depth + 1.6));
  // 正面墙：大拱洞
  const ops = [], bay = length / arches;
  for (let i = 0; i < arches; i++) ops.push({ x: (i - (arches - 1) / 2) * bay - xc, w: archSpan, spring: archSpring, rise: Math.min(archSpan / 2, wallH - archSpring - 0.3), kind: 'round' });
  if (open) {
    // 敞开的亭式大厅（open = { bay 柱距, r 柱半径, rows 中间再加几排柱 }）：没有墙，屋面由一圈细柱 + 柱顶的额枋撑着，底下就是平台
    const cb = open.bay ?? 3.2, cr = open.r ?? 0.32, T = [1.07, 1.05, 1.0], ck = open.key || 'stone';   // open.key：柱子的材质键（缺省 'stone'）
    const colAt = (x, z) => {
      bag.add('stone', box(cr * 3, 0.5, cr * 3).translate(x, y0, z), null, T);
      bag.add(ck, cyl(cr, cr * 1.12, wallH - 0.9, 10).translate(x, y0 + 0.5, z), null, T);
      bag.add(ck, cyl(cr * 1.9, cr, 0.45, 10).translate(x, y0 + wallH - 0.4, z), null, T);
    };
    const nx = Math.max(1, Math.round(wl / cb)), rows = [D - 0.5, -D + 0.5];
    for (let k = 1; k <= (open.rows ?? 1); k++) rows.push(D - 0.5 - (depth - 1) * k / ((open.rows ?? 1) + 1));
    for (const z of rows) {
      for (let i = 0; i <= nx; i++) {
        const x = xL + wl * i / nx;
        if (apse.includes(-1) && i === 0 && Math.abs(z) < D - 1) continue; if (apse.includes(1) && i === nx && Math.abs(z) < D - 1) continue;
        if (z === rows[0] && lunettes && (lunettes.xs || [0]).some((lx) => Math.abs(x - lx) < (lunettes.r ?? 4) - 0.4)) continue;   // 大拱洞下面不立前排柱
        colAt(x, z);
      }
      // 额枋；正面那一排在大拱洞的位置断开（拱洞一直通到平台，洞口里没有横梁）
      const cuts = z === rows[0] && lunettes ? (lunettes.xs || [0]).map((x) => [x - (lunettes.r ?? 4), x + (lunettes.r ?? 4)]).sort((p, q) => p[0] - q[0]) : [];
      let xa = xL - 0.3;
      for (const [c0, c1] of [...cuts, [xR + 0.3, xR + 0.3]]) {
        if (c0 - xa > 0.2) bag.add('stone', box(c0 - xa, 0.55, 0.6).translate((xa + c0) / 2, y0 + wallH - 0.05, z), null, T);
        xa = Math.max(xa, c1);
      }
    }
    // 平的端头：端上的一排柱 + 额枋；半圆后殿：沿半圆一圈柱
    for (const sd of [-1, 1]) {
      const xe = sd > 0 ? xR : xL;
      if (apse.includes(sd)) {
        const m = Math.max(3, Math.round(Math.PI * (D - 0.5) / cb));
        for (let k = 1; k < m; k++) { const a = Math.PI * k / m; colAt(xe + sd * Math.sin(a) * (D - 0.5), Math.cos(a) * (D - 0.5)); }
        for (let k = 0; k < 16; k++) {
          const a0 = Math.PI * k / 16, a1 = Math.PI * (k + 1) / 16, R = D - 0.5, p0 = [xe + sd * Math.sin(a0) * R, Math.cos(a0) * R], p1 = [xe + sd * Math.sin(a1) * R, Math.cos(a1) * R];
          const Lk = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          bag.add('stone', box(Lk + 0.1, 0.55, 0.6).translate(0, y0 + wallH - 0.05, 0), new THREE.Matrix4().makeRotationY(Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0])).setPosition((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2), T);
        }
      } else {
        const nz = Math.max(1, Math.round(depth / cb));
        for (let k = 1; k < nz; k++) colAt(xe, -D + 0.5 + (depth - 1) * k / nz);
        bag.add('stone', box(0.6, 0.55, depth).translate(xe, y0 + wallH - 0.05, 0), null, T);
      }
    }
    // 平台前沿的栏杆
    if (podium > 0) bag.add('rail', railPanel(xL - (apse.includes(-1) ? D * 0.6 : 0.5), xR + 0.5, y0, D + 0.7));
    if (trim && trim.crest && profile === 'gable') bag.add('rail', railPanel(xL + 0.5, xR - 0.5, y0 + wallH + rise - 0.1, ridgeZ, trim.crest));
  } else {
  bag.add('stone', extrude(notchedOutline({ width: wl, bottom: 0, top: wallH, openings: ops }), 0.8), new THREE.Matrix4().makeTranslation(xc, y0, D - 0.4));
  bag.add('dark', box(wl - 1.2, wallH - 0.2, 0.3), new THREE.Matrix4().makeTranslation(xc, y0, D - 3.2));
  // 线脚（trim = { crest 屋脊脊饰高 }；缺省 null = 不加）：柱廊拱之间的壁柱、拱的券脸、檐口、勒脚、廊里的暗地面和顶棚
  if (trim) {
    const T = [1.07, 1.05, 1.0];
    for (const o of ops) bag.add('stone', openingFrame({ ...o, x: o.x + xc, sill: 0 }, 0.28), new THREE.Matrix4().makeTranslation(0, y0, D));
    for (let i = 0; i <= ops.length; i++) {
      const xa = i === 0 ? xL + 0.4 : i === ops.length ? xR - 0.4 : (ops[i - 1].x + ops[i].x) / 2 + xc;
      bag.add('stone', box(0.7, wallH, 0.35).translate(xa, y0, D + 0.15), null, T);
    }
    bag.add('stone', box(wl + 0.3, 0.55, 0.7).translate(xc, y0 + wallH - 0.55, D + 0.25), null, T);                    // 檐口
    bag.add('stone', box(wl + 0.4, 0.7, 0.5).translate(xc, y0, D + 0.2), null, [0.88, 0.86, 0.83]);                     // 勒脚
    bag.add('dark', box(wl - 1.2, 0.05, 2.4).translate(xc, y0 + 0.02, D - 2.0));                                        // 廊里的地面
    bag.add('dark', box(wl - 1.2, 0.1, 2.4).translate(xc, y0 + wallH - 0.15, D - 2.0));                                 // 顶棚
    if (trim.crest && profile === 'gable') bag.add('rail', railPanel(xL + 0.5, xR - 0.5, y0 + wallH + rise - 0.1, ridgeZ, trim.crest));
  }
  // 背墙、端墙（端墙上沿是弧）
  bag.add('stone', box(wl, wallH, 0.8), new THREE.Matrix4().makeTranslation(xc, y0, -D + 0.4));
  }
  const seg = profile === 'segment' && rise < D, gab = profile === 'gable';
  const arc = gab ? [[-D, wallH], [ridgeZ, wallH + rise], [D, wallH]] : archCurve(seg ? 'segment' : 'round', depth, rise, 12).map(([z, y]) => [z, y + wallH]);
  const endOutline = [[-D, 0], [D, 0], ...arc.reverse()];
  if (open) {
    // 敞开时端头只留山花（檐口以上的三角 / 弧形那一片），下面是柱子
    const gableOnly = extrude([[-D, wallH], [D, wallH], ...arc.slice(1, -1)], 0.5);   // arc 在上面已被 reverse 成从 +D 到 -D
    for (const s of [-1, 1]) if (!apse.includes(s) && !hip.includes(s)) bag.add('stone', gableOnly, new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(s * (L - 0.4), y0, 0)));
  } else {
    const end = extrude(endOutline, 0.8);
    for (const s of [-1, 1]) if (!apse.includes(s)) bag.add('stone', end, new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(s * (L - 0.4), y0, 0)));
  }
  // 筒形屋面（带出檐）
  const cut = !!(lunettes && lunettes.cut);   // lunettes.cut：屋面在大洞口处真的挖开（屋面沿长度细分，落在洞口里的小块不出）
  const n = cut ? (open ? 44 : 28) : 16, pos = [], ax = L + over, sp = D + over, rr = rise * (sp / D), nxs = cut ? Math.ceil(2 * ax / (open ? 0.25 : 0.45)) : 1;   // 敞开的大厅屋面浅、切口长，细分得更密（切口边不出锯齿）
  // 弓形：与端墙同一个圆（半径 SR、圆心高 sc），从 -st 到 st 的角度铺到出檐 sp 处
  const SR = seg ? (D * D + rise * rise) / (2 * rise) : 0, sc = y0 + wallH + rise - SR, st = seg ? Math.asin(Math.min(1, sp / SR)) : 0;
  // 'gable'：两片直坡（坡面略微外鼓一点，k = 0.9 次方），出檐顺坡往下
  const prof = (a) => {
    if (gab) {
      // 屋脊在 z = ridgeZ（缺省 0 = 居中；负的 = 往后挪，朝镜头的前坡变长变缓）；a 从 0 到 π/2 是前坡（檐口 → 屋脊），π/2 到 π 是后坡
      const t = a / (Math.PI / 2), z = t <= 1 ? sp + (ridgeZ - sp) * t : ridgeZ + (-sp - ridgeZ) * (t - 1);
      const f = z >= ridgeZ ? 1 - (z - ridgeZ) / (D - ridgeZ) : 1 - (ridgeZ - z) / (D + ridgeZ);
      return [z, y0 + wallH + rise * Math.sign(f) * Math.pow(Math.abs(f), 0.9)];
    }
    return seg ? [SR * Math.sin(st * (1 - 2 * a / Math.PI)), sc + SR * Math.cos(st * (1 - 2 * a / Math.PI))] : [sp * Math.cos(a), y0 + wallH - over * 0.5 + rr * Math.sin(a)];
  };
  const rx0 = apse.includes(-1) ? xL : -ax, rx1 = apse.includes(1) ? xR : ax;   // 筒拱屋面的两头（后殿那头不出檐）
  const yEave = prof(0)[1];   // 檐口（出檐最外沿）的高度，四坡用
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n;
    const [z0, y0a] = prof(a0), [z1, y1] = prof(a1);
    for (let j = 0; j < nxs; j++) {
      const xa = rx0 + (rx1 - rx0) * j / nxs, xb = rx0 + (rx1 - rx0) * (j + 1) / nxs;
      if (cut && z0 + z1 > 0) {
        const xm = (xa + xb) / 2, ym = (y0a + y1) / 2, yb = y0 + wallH + (lunettes.lift ?? 0.3), r = (lunettes.r ?? 4) + 0.2;
        if ((lunettes.xs || [0]).some((x) => (xm - x) * (xm - x) + (ym - yb) * (ym - yb) < r * r)) continue;
      }
      if (hip.length) {
        // 四坡（hip：[-1] / [1]）：那一端的屋面高度不超过一片从端头檐口起坡、坡度和正面一样的斜面
        const H = (x, y) => { let m = y; for (const sd of hip) { const d = sd < 0 ? x - (-L - over) : (L + over) - x; m = Math.min(m, yEave + Math.max(0, d) * (rise / (D - ridgeZ)) * hipSlope); } return m; };
        pos.push(xa, H(xa, y0a), z0, xb, H(xb, y0a), z0, xb, H(xb, y1), z1, xa, H(xa, y0a), z0, xb, H(xb, y1), z1, xa, H(xa, y1), z1);
      } else
      pos.push(xa, y0a, z0, xb, y0a, z0, xb, y1, z1, xa, y0a, z0, xb, y1, z1, xa, y1, z1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  bag.add('roof', g, null, roofTint);
  // 后殿：半圆的墙 + 屋面的前半个剖面绕竖轴从背面转到正面（半个穹顶，和筒拱接缝处的剖面相同）
  for (const s of apse) {
    const xe = s > 0 ? xR : xL, hp = [], m = 16, h = Math.round(n / 2);
    if (!open) bag.add('stone', new THREE.CylinderGeometry(D, D, wallH, 24, 1, true, s > 0 ? 0 : Math.PI, Math.PI).translate(xe, y0 + wallH / 2, 0));
    const ring = (i) => prof(Math.PI / 2 * i / h);
    for (let k = 0; k < m; k++) {
      const b0 = -Math.PI / 2 + Math.PI * k / m, b1 = -Math.PI / 2 + Math.PI * (k + 1) / m;
      const P = (i, b) => { const [rz, y] = ring(i); return [xe + s * Math.cos(b) * rz, y, Math.sin(b) * rz]; };
      for (let i = 0; i < h; i++) {
        const A = P(i, b0), B = P(i + 1, b0), C = P(i + 1, b1), E = P(i, b1);
        // 绕向要让法线朝外（朝里时阴影的法线偏移把查影的点推进面里，整片自遮成暗的条纹）；最顶上一圈退化成一点，只出一个三角
        const out = (u, v, w) => {
          const e1 = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], e2 = [w[0] - u[0], w[1] - u[1], w[2] - u[2]];
          const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
          const ox = (u[0] + v[0] + w[0]) / 3 - xe, oz = (u[2] + v[2] + w[2]) / 3;
          if (nx * ox + nz * oz + ny * 0.5 * Math.hypot(ox, oz) >= 0) hp.push(...u, ...v, ...w); else hp.push(...u, ...w, ...v);
        };
        if (i < h - 1) out(A, B, C);
        out(A, C, E);
      }
    }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); ag.computeVertexNormals();
    bag.add('roof', ag, null, roofTint);
  }
  // 弧顶正面的半圆大洞口（像一只"眼眉"）：一段朝前伸出的小筒拱 + 暗的洞面 + 一圈拱边。lunettes = { xs: [沿长度的位置…], r: 半径, out: 伸出多少 }
  if (lunettes) for (const x of lunettes.xs || [0]) {
    const r = lunettes.r ?? 4, out = lunettes.out ?? 1.2, yb = y0 + wallH + (lunettes.lift ?? 0.3), z1 = D + out, m = 12, hood = [], ringPts = [];
    for (let i = 0; i < m; i++) {
      const a0 = Math.PI * i / m, a1 = Math.PI * (i + 1) / m, r2 = r + 0.5;
      const p0 = [x + r2 * Math.cos(a0), yb + r2 * Math.sin(a0)], p1 = [x + r2 * Math.cos(a1), yb + r2 * Math.sin(a1)];
      hood.push(p0[0], p0[1], z1, p0[0], p0[1], 0, p1[0], p1[1], 0, p0[0], p0[1], z1, p1[0], p1[1], 0, p1[0], p1[1], z1);
    }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hood, 3)); hg.computeVertexNormals();
    if (!open) bag.add('roof', hg, null, roofTint);   // 敞开的大厅不要伸出来的眉檐筒拱（屋面浅了以后它会在屋面上鼓出一个包），只留拱的边圈
    for (let i = 0; i <= m; i++) { const a = Math.PI * i / m; ringPts.push([x + (r + 0.5) * Math.cos(a), yb + (r + 0.5) * Math.sin(a)]); }
    for (let i = m; i >= 0; i--) { const a = Math.PI * i / m; ringPts.push([x + r * Math.cos(a), yb + r * Math.sin(a)]); }
    if (open && gab) {
      // 敞开的大厅：拱的边圈贴着屋面走（拱线和前坡的交线），不是立在檐口外的一圈竖的券
      const rim = [];
      for (let i = 0; i <= 24; i++) {
        const a = Math.PI * i / 24, xx = x + (r + 0.15) * Math.cos(a), yy = yb + (r + 0.15) * Math.sin(a), f = Math.max(0, (yy - y0 - wallH) / rise);
        rim.push([xx, yy + 0.12, f <= 0 ? D + over * 0.5 : ridgeZ + (1 - Math.pow(f, 1 / 0.9)) * (D - ridgeZ)]);
      }
      bag.add('stone', tube(rim, 0.22, 6), null, [1.1, 1.06, 1.0]);
    } else bag.add('stone', extrude(ringPts, 0.5), new THREE.Matrix4().makeTranslation(0, 0, z1 - 0.2));
    if (open) continue;   // 敞开的大厅：大半圆洞就是洞，没有窗台、衬板、窗棂
    bag.add('stone', box(2 * r + 1.6, 0.5, out + 0.6).translate(x, yb - 0.5, D + out / 2));
    const face = new THREE.Shape(); face.absarc(x, yb, r + 0.1, 0, Math.PI, false);
    if (lunettes.glass) {
      // 玻璃 / 花格的大窗（图二 B6：洞里看见的是亮的花格和细柱，不是黑洞）：一片浅色的衬板 + 前面一层窗棂薄片 + 几根竖棂
      // glass = 'dark'：衬板换成暗的室内（洞里看见的是暗而暖的厅），再加几根室内的柱子
      if (lunettes.glass === 'dark') {
        // 衬板是中等明度的暖石色（参考图里洞里透出来的是受光的花格和柱子，不是黑的），地面和柱子之间是暗的室内
        bag.add('stone', new THREE.ShapeGeometry(face, 12).translate(0, 0, z1 - 3.2), null, [0.42, 0.38, 0.33]);
        for (let k = -1; k <= 1; k++) bag.add('stone', box(0.45, r * 0.85, 0.45).translate(x + k * r * 0.55, yb - 0.2, z1 - 2.2), null, [0.55, 0.5, 0.45]);
        bag.add('dark', box(2 * r, 0.1, 3).translate(x, yb - 0.05, z1 - 1.7));
      } else bag.add('stone', new THREE.ShapeGeometry(face, 12).translate(0, 0, z1 - 1.6), null, lunettes.glass === true ? [0.62, 0.60, 0.56] : lunettes.glass);
      const lat = new THREE.ShapeGeometry(face, 12), uv = lat.attributes.uv, P = lat.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) - x) / 1.2, (P.getY(i) - yb) / 1.2);
      bag.add('lattice', lat.translate(0, 0, z1 - 0.5));
      for (let k = -2; k <= 2; k++) { const xx = x + k * r * 0.38, hh = Math.sqrt(Math.max(0, r * r - (xx - x) ** 2)); bag.add('stone', box(0.22, hh, 0.22).translate(xx, yb, z1 - 0.45)); }
    } else bag.add('dark', new THREE.ShapeGeometry(face, 12).translate(0, 0, z1 - 0.7));
  }
  return bag;
}

/**
 * 山墙屋：山墙朝正面（+z）。width：正面宽（沿 x）；length：进深（沿 z）；wallH：墙高；roofH：屋脊比墙顶高多少（缺省按 DIM.roofPitch）。
 * window = { w, spring, rise, kind, sill }：山墙正面的大窗（深色）；balcony = { y, depth }：正面的挑台（板 + 矮墙）。
 * podium：台基高。
 */
export function gableHouse({ width = 10, length = 14, wallH = 7, roofH = null, over = 0.6, window = null, balcony = null, podium = 0, finials = true } = {}) {
  const rh = roofH ?? (width / 2) * Math.tan(DIM.roofPitch * Math.PI / 180);
  const g = gableBlock(length, width, wallH, rh, { over });
  g.rotation.y = Math.PI / 2; g.position.y = podium;
  const bag = bagFromGroup(g);
  if (podium > 0) bag.add('stone', box(width + 1.2, podium, length + 1.2));
  const front = length / 2 + 0.03;
  if (window) {
    const outline = openingPath({ x: 0, sill: window.sill ?? 1, w: window.w, spring: window.spring, rise: window.rise ?? window.w / 2, kind: window.kind || 'round' });
    bag.add('dark', extrude(outline, 0.1), new THREE.Matrix4().makeTranslation(0, podium, front));
  }
  if (balcony) {
    const bd = balcony.depth ?? 1.5;
    bag.add('stone', box(width + 0.4, 0.3, bd).translate(0, podium + balcony.y - 0.3, front + bd / 2));
    bag.add('stone', box(width + 0.4, DIM.rail, 0.12).translate(0, podium + balcony.y, front + bd - 0.06));
  }
  if (finials) bag.add('stone', cyl(0.03, 0.12, 2.2, 4).translate(0, podium + wallH + rh - 0.2, front - 0.2));
  return bag;
}

/** 普通的双坡体块（屋脊沿 x），kit.gableBlock 的袋子版。 */
export function gableBag(w, d, wallH, roofH, over = 0.5) {
  return bagFromGroup(gableBlock(w, d, wallH, roofH, { over }));
}

// ================================================================ 第二轮：带真洞口、宽挑檐、敞廊的细化零件
// 下面这些零件除了 'stone' / 'roof' / 'dark' 还会用到 'rail'（栏杆薄片）、'lattice'（窗棂薄片）、'metal'：
// 这三种键要配 skin.js 的材质（bag.build({ materials: skin(), … })）。局部坐标的约定同上：原点在底面中心，正面朝 +z。

const DEG = Math.PI / 180;
const rotY = (deg, x = 0, y = 0, z = 0) => new THREE.Matrix4().makeRotationY(deg * DEG).setPosition(x, y, z);

/**
 * 平面里的一块厚板：outline 是板面上的二维轮廓 [[u, v]…]（可以是凹的），origin 是 (u, v) = (0, 0) 的位置，
 * U、V 是板面里互相垂直的两个单位向量；板从板面往 -N 方向厚 t（N = U × V，是板的正面法向）。返回 BufferGeometry。
 */
export function plate(outline, t, origin, U, V) {
  const s = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t);
  const u = new THREE.Vector3(...U), v = new THREE.Vector3(...V), n = new THREE.Vector3().crossVectors(u, v);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, n).setPosition(...origin));
}

/**
 * 陡坡双坡屋面（有厚度的两块板，屋脊沿 z，山墙在 ±z）。span：两道檐墙之间的跨度；length：屋长；wallH：檐墙顶高；
 * pitch（度）或 roofH：坡度 / 屋脊高出墙顶多少；eave：檐口挑出（水平距离）；verge：[前, 后] 山墙处挑出；
 * teeth = { n, depth }：前山墙处屋面边缘做成 n 个齿（参考图里受光屋面的锯齿形边），depth 是齿深；
 * finial：屋脊两端尖饰的高度（0 = 不要）；crest：屋脊上镂空脊饰的高度（0 = 不要）；tint：屋面的顶点色。返回 Bag：'roof'、'stone'（尖饰）、'rail'（脊饰）。
 */
export function gableRoof({ span = 10, length = 14, wallH = 7, pitch = DIM.roofPitch, roofH = null, eave = 1.2, verge = [1.2, 0.6], thick = 0.4, teeth = null, finial = 2.4, ridge = true, tint = null, crest = 0 } = {}) {
  const hw = span / 2, rh = roofH ?? hw * Math.tan(pitch * DEG), p = Math.atan2(rh, hw);
  const S = (hw + eave) / Math.cos(p), top = wallH + rh, [vf, vb] = verge, L = length / 2;
  const bag = new Bag();
  for (const s of [1, -1]) {
    // u 沿屋脊（s = 1 时 u = z，s = -1 时 u = -z），v 顺坡向下
    const uF = s * (L + vf), uB = -s * (L + vb);
    const pts = [[uB, 0], [uF, 0]];
    if (teeth && teeth.n > 0) {
      for (let k = 0; k < teeth.n; k++) pts.push([uF - s * teeth.depth, S * (k + 0.55) / teeth.n], [uF, S * (k + 1) / teeth.n]);
    } else pts.push([uF, S]);
    pts.push([uB, S]);
    bag.add('roof', plate(pts, thick, [0, top, 0], [0, 0, s], [s * Math.cos(p), -Math.sin(p), 0]), null, tint);
  }
  if (ridge) bag.add('roof', new THREE.BoxGeometry(0.5, 0.45, length + vf + vb).translate(0, top + 0.05, (vf - vb) / 2), null, (tint || [1, 1, 1]).map((c) => c * 0.8));
  // 屋脊上的一道镂空脊饰（带 alpha 的薄片，高 crest 米）
  if (crest > 0) bag.add('rail', railPanel(-L - vb + 0.5, L + vf - 0.5, top + 0.25, 0, crest), new THREE.Matrix4().makeRotationY(-Math.PI / 2));
  if (finial > 0) for (const z of [L + vf - 0.25, -L - vb + 0.25]) {
    bag.add('stone', cyl(0.03, 0.2, finial, 6).translate(0, top, z));
    bag.add('stone', new THREE.SphereGeometry(0.3, 8, 6).translate(0, top + finial * 0.3, z));
  }
  return bag;
}

/** 屋面上的老虎窗（小山墙，朝 +z）：宽 w、墙高 h、进深 d。原点在它正面的底边中点。 */
export function dormer({ w = 2.6, h = 2.0, d = 3.4, pitch = 55 } = {}) {
  const bag = new Bag(), rh = (w / 2) * Math.tan(pitch * DEG);
  const f = facade({ outline: gableOutline(w, h, rh), thick: 0.3, back: 0.6, rows: [{ y: 0.35, n: 1, bay: w, w: w * 0.5, spring: h * 0.5, kind: 'pointed' }] });
  bag.addBag(f.bag);
  for (const s of [-1, 1]) bag.add('stone', box(0.3, h, d).translate(s * (w / 2 - 0.15), 0, -d / 2));
  bag.addBag(gableRoof({ span: w, length: d, wallH: h, roofH: rh, eave: 0.35, verge: [0.5, 0], thick: 0.25, finial: 1.0, ridge: false }), new THREE.Matrix4().makeTranslation(0, 0, -d / 2));
  return bag;
}

/**
 * 山墙朝前的大屋（第二轮的细化版；老的 gableHouse 保留不动）。width：山墙宽（沿 x）；length：进深（沿 z）；wallH：檐墙高；
 * pitch / roofH：屋顶；eave / verge / teeth / finial：见 gableRoof。
 * floors：各层楼面的高度（缺省从 0 起每 DIM.storey 一层，一直排到山墙尖下）。
 * front：山墙面的做法 { back: 敞廊进深, bay, w, kind, balcony: { floor: 第几层, bulge, width } 弓形大挑台, deck: 各层挑出多少,
 *        great: { floor, w, kind } 在第 floor 层开一个大洞口（它以上不再排小洞） }；front = null 时山墙是实墙。
 * sides：两侧檐墙的窗 { bay, w, kind, lattice }；dormers：{ n, sides: [1, -1] 哪几侧, at: 在坡面上的高度比例 } 屋面上的老虎窗；below：基座往下埋多深。
 * front.brace：山墙前（挑檐下、离墙这么远）加一道弯的博风拱券；pinnacles：前山墙两角的小尖塔；roofTint：屋面的顶点色；crest：屋脊脊饰的高度。
 * 返回 Bag。
 */
export function gableHall({ width = 22, length = 30, wallH = 11, pitch = DIM.roofPitch, roofH = null, eave = 1.6, verge = [2.2, 0.6], teeth = null, finial = 2.8,
  floors = null, front = {}, rear = null, sides = {}, dormers = null, below = 0, thick = 0.5, roofTint = null, pinnacles = null, crest = 0, frame = 0, trim = null } = {}) {
  const bag = new Bag(), hw = width / 2, L = length / 2, rh = roofH ?? hw * Math.tan(pitch * DEG), apex = wallH + rh;
  const levels = floors || Array.from({ length: Math.floor((apex - 3) / DIM.storey) + 1 }, (_, i) => i * DIM.storey);
  // 山墙面（前、后）
  const gable = (cfg, zSign) => {
    const M = rotY(zSign > 0 ? 0 : 180, 0, 0, zSign * L);
    if (!cfg) { bag.addBag(facade({ outline: gableOutline(width, wallH, rh), thick }).bag, M); return thick + 0.3; }
    const { back = 2.6, bay = 3.3, kind = 'ogee', balcony = null, deck = 1.0, great = null, brace = 0 } = cfg;
    const w = cfg.w ?? bay * 0.82, spring = cfg.spring ?? 2.3, rise = kind === 'round' ? w / 2 : Math.min(w * 0.85, 1.7);
    const rows = [], openings = [], slabs = [];
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i], roomTop = (levels[i + 1] ?? apex - 0.8) - 0.45;
      if (great && i === great.floor) {
        const gw = great.w, gr = great.kind === 'pointed' ? gw * 0.8 : gw / 2, gs = Math.max(0.6, Math.min(great.spring ?? 1.2, apex - 1.6 - y - gr));
        openings.push({ x: 0, w: gw, sill: y + 0.2, spring: y + 0.2 + gs, rise: gr, kind: great.kind || 'round', rail: true, lattice: !!great.lattice });
        slabs.push({ y, half: gw / 2 + 0.8 });
        break;
      }
      const top = y + spring + rise;
      const avail = gableHalfWidth(width, wallH, rh, top + 0.3) - 0.7;
      const n = Math.floor((2 * avail + (bay - w)) / bay);
      if (n >= 1 && top < roomTop + 0.3) {
        rows.push({ y: y + 0.15, n, bay, w, spring, rise, kind, rail: i > 0 });
        if (i > 0) slabs.push({ y, half: n * bay / 2 + 0.3 });
      } else {
        // 山墙尖下：一个小的葱形洞
        const hw2 = gableHalfWidth(width, wallH, rh, y + 2.6) - 0.5;
        if (hw2 > 0.7 && y + 3.2 < apex) openings.push({ x: 0, w: Math.min(2.2, hw2 * 1.5), sill: y + 0.3, spring: y + 1.2, rise: Math.min(1.6, apex - y - 2.4), kind: 'ogee' });
        break;
      }
    }
    bag.addBag(facade({ outline: gableOutline(width, wallH, rh), thick, rows, openings, frame }).bag, M);
    // 各层的楼板：从暗的内芯一直挑出墙外（挑台），前沿是栏杆
    for (const s of slabs) {
      const isBow = balcony && levels[balcony.floor] === s.y;
      bag.add('stone', box(s.half * 2, 0.3, back + (isBow ? 0.2 : deck)).translate(0, s.y - 0.3, -back / 2 + (isBow ? 0.1 : deck / 2) - 0.0), M);
      if (isBow) bag.addBag(bowBalcony({ width: balcony.width ?? Math.min(width, s.half * 2 + 2), bulge: balcony.bulge ?? 3 }), new THREE.Matrix4().makeTranslation(0, s.y, 0).premultiply(M));
      else if (deck > 0.3) bag.add('rail', railPanel(-s.half, s.half, s.y, deck - 0.06), M);
    }
    // 山墙前的大拱券（挑檐下、离墙 brace 米）：沿两道斜檐的一片薄板，里边是一道尖拱——新艺术运动式的弯曲博风板，把敞廊框在里面
    if (brace > 0) {
      const y0 = wallH - 0.6, ax = -(hw - 0.9), by = apex - 2.4, cl = Math.hypot(ax, by - y0), nx = -(by - y0) / cl, ny = -ax / cl, left = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10, k = 0.95 * Math.sin(Math.PI * t); left.push([ax * (1 - t) + nx * k, y0 + (by - y0) * t + ny * k]); }
      const inner = [...left, ...left.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
      const outline = [[-hw, y0], ...inner, [hw, y0], [hw + 0.3, y0], [0, apex + 0.2], [-hw - 0.3, y0]];
      bag.add('stone', plate(outline, 0.35, [0, 0, brace], [1, 0, 0], [0, 1, 0]), M, [1.05, 1.03, 0.98]);
    }
    return back;
  };
  const backF = gable(front, 1), backR = gable(rear, -1);
  // 檐墙（两侧）：每层一排尖拱窗
  const { bay: sb = 4.2, kind: sk = 'pointed', lattice: sl = true } = sides || {};
  const sw = (sides && sides.w) ?? 1.4;
  const rows = [];
  if (sides) for (const y of levels) {
    if (y + 1.0 + 1.9 + sw * 0.85 > wallH - 0.3) break;
    rows.push({ y: y + 1.0, n: Math.max(1, Math.floor((length - 2.5) / sb)), bay: sb, w: sw, spring: 1.9, kind: sk, lattice: sl });
  }
  for (const s of [1, -1]) bag.addBag(facade({ width: length, height: wallH, thick, rows, frame: frame * 0.8 }).bag, rotY(s * 90, s * hw, 0, 0));
  // 线脚（trim = { pilaster 角上壁柱宽, course 层间腰线高, plinth 勒脚高, cornice 檐口线脚高, horns 翘角长 }；缺省 null = 不加，图三的调用不受影响）
  if (trim) {
    const pw = trim.pilaster ?? 0.8, ch = trim.course ?? 0.32, ph = trim.plinth ?? 0.9, kh = trim.cornice ?? 0.5, T = [1.06, 1.04, 1.0];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bag.add('stone', box(pw, wallH + 0.2, pw).translate(sx * (hw - pw / 2 + 0.25), 0, sz * (L - pw / 2 + 0.25)), null, T);
    for (const y of levels) if (y > 0.5 && y < wallH - 1) {
      for (const sx of [-1, 1]) bag.add('stone', box(0.3, ch, length + 0.3).translate(sx * (hw + 0.12), y - ch, 0), null, T);
    }
    for (const sx of [-1, 1]) {
      bag.add('stone', box(0.6, kh, length + 0.4).translate(sx * (hw + 0.2), wallH - kh, 0), null, T);              // 檐口
      bag.add('stone', box(0.4, ph, length + 0.6).translate(sx * (hw + 0.15), 0, 0), null, [0.9, 0.88, 0.85]);     // 勒脚
    }
    for (const sz of [-1, 1]) bag.add('stone', box(width + 0.6, ph, 0.4).translate(0, 0, sz * (L + 0.15)), null, [0.9, 0.88, 0.85]);
  }
  // 暗的内芯：所有洞口后面看到的都是它（不会看穿到屋外）
  const cw = width - 2 * (thick + 0.35), ch = wallH - 0.4, crh = rh * (cw / width) - 0.3, cz0 = -L + backR, cz1 = L - backF;
  bag.add('dark', extrude(gableOutline(cw, ch, crh), cz1 - cz0).translate(0, 0.02, (cz0 + cz1) / 2));
  // 屋面、老虎窗
  bag.addBag(gableRoof({ span: width, length, wallH, roofH: rh, eave, verge, teeth, finial, tint: roofTint, crest }));
  // 翘角（trim.horns = 长度）：前后山墙处四个檐角各伸出一根往外、往上弯的角（参考图的屋檐角是翘起来的）
  if (trim && trim.horns) {
    const hz = trim.horns, ey = wallH - eave * (rh / hw) - 0.1, ex = hw + eave;
    for (const sx of [-1, 1]) for (const [zz, sz] of [[L + verge[0], 1], [-L - verge[1], -1]]) {
      const a = [sx * (ex - 0.3), ey, zz], c = [sx * (ex + hz * 0.5), ey - 0.05, zz + sz * hz * 0.3], b = [sx * (ex + hz * 0.75), ey + hz * 0.45, zz + sz * hz * 0.55];
      bag.add('roof', tube(bezier(a, c, b, 6), [0.2, 0.18, 0.15, 0.12, 0.09, 0.06, 0.02], 5), null, roofTint);
    }
  }
  if (dormers && dormers.n > 0) {
    const f = dormers.at ?? 0.2, dw = dormers.w ?? 2.6, dh = dormers.h ?? 2.2, x = hw * (1 - f) + 0.5, y = wallH + rh * f - 0.4;
    for (const s of dormers.sides || [1, -1]) for (let i = 0; i < dormers.n; i++) {
      const z = (i - (dormers.n - 1) / 2) * (length * 0.8 / dormers.n);
      bag.addBag(dormer({ w: dw, h: dh, d: (dh + 1.2) / Math.tan(Math.atan2(rh, hw)) + 1.0 }), rotY(s * 90, s * x, y, z));
    }
  }
  if (below > 0) bag.add('stone', box(width + 1.4, below + 0.4, length + 1.4).translate(0, -below, 0), null, [0.85, 0.85, 0.85]);
  // 前山墙两角的小尖塔（细的八角墩，顶上一个尖帽，高出檐口）：pinnacles = { w 墩宽, over 高出檐口多少, cap 尖帽高 }
  if (pinnacles) {
    const pw = pinnacles.w ?? 1.5, ph = wallH + (pinnacles.over ?? 2.5), ch = pinnacles.cap ?? 3;
    for (const s of [-1, 1]) {
      const x = s * (hw + pw * 0.15), z = L + pw * 0.15;
      bag.add('stone', new THREE.CylinderGeometry(pw / 2, pw / 2 * 1.08, ph, 8).translate(x, ph / 2, z));
      bag.add('stone', new THREE.CylinderGeometry(pw / 2 + 0.25, pw / 2 + 0.1, 0.4, 8).translate(x, ph, z));
      bag.add('roof', capRoof({ r: pw / 2 + 0.25, h: ch, kind: 'bell', sides: 8 }).translate(x, ph + 0.2, z), null, roofTint);
      bag.add('metal', cyl(0.02, 0.09, 1.4, 5).translate(x, ph + ch - 0.1, z));
    }
  }
  return bag;
}

/** 花苞形 / 钟形塔顶的剖面（半径随高度）：返回 [[r, y]…]。kind：'bud' 先外鼓再收成尖；'bell' 下沿外撇；'cone'。 */
function capProfile(kind, r, h, n = 14) {
  const key = kind === 'bud' ? [[0, 1.0], [0.07, 1.13], [0.18, 1.06], [0.36, 0.62], [0.58, 0.30], [0.80, 0.12], [1, 0.02]]
    : kind === 'bell' ? [[0, 1.0], [0.06, 0.80], [0.2, 0.56], [0.45, 0.33], [0.7, 0.17], [1, 0.02]]
      : [[0, 1], [1, 0.02]];
  const curve = new THREE.SplineCurve(key.map(([t, x]) => new THREE.Vector2(x, t)));
  return kind === 'cone' ? key.map(([t, x]) => [x * r, t * h]) : curve.getPoints(n).map((q) => [Math.max(0.01, q.x) * r, q.y * h]);
}
/** 塔顶（多边形的旋转面，平的棱面）。r：底面外接圆半径；sides：边数。'roof' 材质用。原点在底面中心。 */
export function capRoof({ r = 2, h = 6, kind = 'bud', sides = 8 } = {}) {
  const prof = capProfile(kind, r, h).map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(prof, sides, Math.PI / sides).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/**
 * 细高的塔：若干段逐段收进的塔身（每段每面一排尖拱窗）+ 顶上一个开敞的小亭子（每面一个大拱洞，带栏杆）+ 塔顶 + 针尖。
 * sides：4 或 8；stages：[{ w 对边宽, h 高, windows: 每面几个（0 = 实墙）}]；
 * pinnacles：塔顶脚下一圈小尖塔的高（缺省 0 = 不加）。core：缺省 null；给一个材质键（如 'dark'）时小亭子里是一个几乎一样粗的暗芯（看不穿）。frame：塔身窗洞的窗框宽（缺省 0 = 不加）。
 * lantern：{ w, h, kind 拱形 }（null = 没有小亭子）；roof：{ kind: 'bud' | 'bell' | 'cone', h, over }；needle：针尖高；below：往下埋多深。
 * 返回 Bag。
 */
export function spireTower({ sides = 8, stages = [{ w: 5, h: 14, windows: 1 }, { w: 4.4, h: 10, windows: 1 }], lantern = { h: 5 }, roof = { kind: 'bud', h: 8, over: 0.5 }, needle = 6, below = 0, thick = 0.45, core = null, frame = 0, pinnacles = 0 } = {}) {
  const bag = new Bag(), half = Math.PI / sides;
  const ring = (w, h, y, key = 'stone', tint = null) => bag.add(key, new THREE.CylinderGeometry(w / 2 / Math.cos(half), w / 2 / Math.cos(half), h, sides, 1).rotateY(half).translate(0, y + h / 2, 0), null, tint);
  const wallRing = (w, h, y, mk) => {
    const side = w * Math.tan(half);
    for (let k = 0; k < sides; k++) bag.addBag(mk(side, k).bag, rotY(k * 360 / sides, Math.sin(k * 2 * half) * w / 2, y, Math.cos(k * 2 * half) * w / 2));
  };
  let y = 0;
  if (below > 0) ring(stages[0].w + 0.8, below, -below, 'stone', [0.85, 0.85, 0.85]);
  if (frame > 0) { ring(stages[0].w + 0.7, 1.1, 0, 'stone', [0.9, 0.88, 0.85]); ring(stages[0].w + 0.9, 0.25, 1.1, 'stone', [1.05, 1.03, 1.0]); }   // 勒脚 + 一道线脚
  stages.forEach((st, i) => {
    const nWin = st.windows ?? 1, rowsN = Math.max(1, Math.floor(st.h / 6.5));
    wallRing(st.w, st.h, y, (side) => {
      const rows = [];
      if (nWin > 0) for (let r = 0; r < rowsN; r++) {
        const ww = Math.min(1.3, side * 0.42 / nWin);
        rows.push({ y: (r + 0.42) * st.h / rowsN, n: nWin, bay: side / nWin, w: ww, spring: Math.min(2.4, st.h / rowsN * 0.3), kind: 'pointed', lattice: true });
      }
      return facade({ width: side + 0.02, height: st.h, thick, rows, frame });
    });
    ring(st.w - 2 * thick - 0.3, st.h, y, 'dark');
    y += st.h;
    ring(st.w + 0.6, 0.45, y - 0.2);                                   // 每段顶上的腰线
  });
  let w = stages[stages.length - 1].w;
  if (lantern) {
    const lw = lantern.w ?? w + 0.5, lh = lantern.h ?? 5, side = lw * Math.tan(half);
    ring(lw + 0.7, 0.4, y);                                            // 挑出的楼板
    y += 0.4;
    wallRing(lw, lh, y, () => facade({ width: side + 0.02, height: lh, thick: 0.35,
      openings: [{ x: 0, w: side * 0.66, sill: 0.05, spring: lh * 0.5, rise: Math.min(lh * 0.36, side * 0.66 * 0.95), kind: lantern.kind || 'ogee', rail: true }] }));
    // 中间的芯柱（挡一点对穿的光）；core = 'dark' 时换成一个几乎和亭子一样粗的暗芯（钟室里是暗的，不会看穿到天）
    if (core) ring(lw - 1.4, lh - 0.3, y, core);
    else ring(lw * 0.3, lh, y, 'stone', [0.55, 0.55, 0.55]);
    y += lh;
    ring(lw + 0.9, 0.4, y);
    y += 0.4; w = lw;
  }
  // 塔顶脚下一圈小尖塔（在小亭子的顶上，塔顶外面）（pinnacles = 高，缺省 0 = 不加）：隔一个角一根，细的四棱锥 + 小球
  if (pinnacles > 0) for (let k = 0; k < sides; k += 2) {
    const a = (k + 0.5) * 2 * half, r = w / 2 / Math.cos(half) + (roof.over ?? 0.4) + 0.25, x = Math.sin(a) * r, z = Math.cos(a) * r;
    bag.add('stone', cyl(0.02, 0.22, pinnacles, 4).translate(x, y, z), null, [1.05, 1.03, 1.0]);
    bag.add('metal', new THREE.SphereGeometry(0.12, 6, 4).translate(x, y + pinnacles * 0.55, z));
  }
  const rr = w / 2 / Math.cos(half) + (roof.over ?? 0.4);
  bag.add('roof', capRoof({ r: rr, h: roof.h, kind: roof.kind, sides }).translate(0, y, 0));
  y += roof.h;
  if (needle > 0) {
    bag.add('metal', cyl(0.03, 0.16, needle, 6).translate(0, y - 0.4, 0));
    bag.add('metal', new THREE.SphereGeometry(0.34, 8, 6).translate(0, y + needle * 0.18, 0));
  }
  return bag;
}
