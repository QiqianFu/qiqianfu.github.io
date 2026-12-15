// 图二建筑群的"连接件"：岩台、广场 / 平台、门楼、单跨拱桥、高架拱廊、石铺小路、小亭子。
// 参考图里远处的建筑不是孤零零地杵在山坡上，而是顺着山坡层层叠起的一整片：浅色的裸岩台地、挡土墙、广场、桥、长廊、小路把房子连在一起。
// 数据在 layout-buildings.js 的 COMPLEX（多用 on: [u, v, y] 给位置：画面上 (u, v)、世界高度 y 的那一点）。
// 导出 addComplex(bag, stage) → { meshes, surface }：
//   建筑类的几何（石、铺地、栏杆……）都放进 buildings.js 的同一个袋子（每种材质一次绘制）；岩台另成一个网格（地形的岩石材质 groundMaterial）。
//   surface(x, z)：地面、岩台顶、广场面里最高的那个（小路、亭子落在它上面）。
// 依赖：layout-buildings.js（COMPLEX、S）、layout.js（CAM）、terrain.js（height）、rock.js（groundMaterial、hash2）、
//       parts/plaza.js、parts/viaduct.js、parts/archbridge.js（连接件素材，kit 做的，原样拷来用）、parts/gallery.js、parts/gazebo.js、parts/building.js、parts/skin.js。
import * as THREE from 'three';
import { COMPLEX, S, COMP } from './layout-buildings.js';
import { CAM } from './layout.js';
import { A } from './layout-shot.js';
import { height } from './terrain.js';
import { groundMaterial, hash2 } from '../rock.js';
import { place } from '../parts/util.js';
import { plaza, pathStrip, arcOutline } from '../parts/plaza.js';
import { viaduct } from '../parts/viaduct.js';
import { archbridge } from '../parts/archbridge.js';
import { terraceGallery, pavilionGate, hoodPavilionGate, arcadeRun, gateHall } from '../parts/gallery.js';
import { domePavilion } from '../parts/gazebo.js';
import { spireTower } from '../parts/building.js';
import { skin } from '../parts/skin.js';

const DEG = Math.PI / 180;

/** 局部 [x, z]（x 朝画面右、z 朝镜头，绕 y 转 rot 度）→ 世界 [x, z]，原点在 o（世界 [x, y, z]）。 */
function local(o, rot = 0) {
  const a = (CAM.yaw + rot) * DEG, c = Math.cos(a), s = Math.sin(a);
  return ([x, z]) => [o[0] + x * c + z * s, o[2] - x * s + z * c];
}

/** 点在多边形（[[x, z]…]）里？ */
function inside(pts, x, z) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < xi + (xj - xi) * (z - zi) / (zj - zi)) c = !c;
  }
  return c;
}

/**
 * 一块岩台的轮廓：起伏的椭圆（几个低频的正弦叠加，不对称），n 个点，世界 [x, z]。
 */
function ledgeOutline(L, n = L.ribs ? 64 : 24) {
  const o = L.c || S(...L.on), to = local(o, L.rot || 0), [rx, rz] = L.r, k = L.seed || 1, lob = L.lobes ?? 1;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    let rr = 1 + lob * (0.13 * Math.sin(3 * t + k * 1.7) + 0.07 * Math.sin(5 * t + k * 2.9) + 0.05 * Math.sin(8 * t + k * 0.6)) + 0.06 * (hash2(i, k * 13) - 0.5);
    // ribs：竖向节理——轮廓上每隔几个点往里收一道缝（一直通到底，岩面上是一条条竖的棱和沟）
    if (L.ribs) rr *= 1 + L.ribs * (i % 3 === 0 ? -0.06 : 0.02 * (hash2(i, k) - 0.5));
    pts.push(to([rx * rr * Math.cos(t), rz * rr * Math.sin(t)]));
  }
  return { o, pts };
}

/**
 * 岩台的几何：平的顶面 + 四周一圈圈往下的岩面（每圈往外扩一点、各点进出不一，像一层层的岩坎），落到轮廓上最低的地面以下 2 米。
 * 带 aRock（遮蔽、湿、覆盖、0）和 color，给地形的岩石材质用。
 */
function ledgeGeometry(L) {
  const { o, pts } = ledgeOutline(L), n = pts.length, top = o[1], k = L.seed || 1;
  let lo = Infinity;
  for (const [x, z] of pts) lo = Math.min(lo, height(x, z));
  const bottom = Math.min(lo, top - 1) - 2;
  // 各圈的高度：顶沿、顶沿下 0.5 米，然后约 2.2 米一圈
  const ys = [top, top - 0.5];
  for (let y = top - 2.4; y > bottom; y -= 2.2) ys.push(y);
  ys.push(bottom);
  // 外法线（俯视）：相邻两点连线的法向平均
  const nrm = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const c = [p[0] - o[0], p[1] - o[2]], s = (dz * c[0] - dx * c[1]) >= 0 ? 1 : -1;
    return [s * dz / l, -s * dx / l];
  });
  const pos = [], rock = [], col = [], idx = [];
  const shade = (0.92 + 0.16 * hash2(k, 77)) * (L.shade ?? 1);   // L.shade：这块岩台整体的明暗（背阴、湿的岩石给 < 1）
  ys.forEach((y, r) => {
    for (let i = 0; i < n; i++) {
      // 往外的量：顶沿以下先挑出一点（岩坎），往下逐圈参差地外扩（坡脚的碎石坡）
      const jit = L.ribs ? 0.25 : 1;   // 有竖向节理的岩壁：各圈的进出小一些，棱和沟才是竖直连贯的
      const off = r === 0 ? 0 : jit * (0.25 + 0.55 * (hash2(i * 7 + r, k) - 0.5) + (r % 2 ? 0.35 : -0.1)) + 0.10 * (top - y) * (L.ribs ? 0.3 : 1);
      const [x, z] = pts[i];
      pos.push(x + nrm[i][0] * off, y + (r > 0 && r < ys.length - 1 ? 0.5 * (hash2(i, r * 31 + k) - 0.5) : 0), z + nrm[i][1] * off);
      const depth = top - y;
      rock.push(0.95 - 0.35 * Math.min(1, depth / 12), 0, 0, 0);
      const v = shade * (0.9 + 0.2 * hash2(i, r + 5 * k));
      col.push(v * 1.02, v, v * 0.95);
    }
  });
  // 绕向：轮廓在 (x, z) 里的有向面积 > 0 时 (a, b, c) 的法线朝外（(c - a) × (b - a) 朝里）
  let area = 0;
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
  for (let r = 0; r + 1 < ys.length; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n;
    if (area > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  // 顶面：另起一套顶点（和侧面之间是硬棱）
  const t0 = pos.length / 3;
  for (const [x, z] of pts) { pos.push(x, top, z); rock.push(1, 0, 0.1, 0); col.push(shade * 1.04, shade, shade * 0.93); }
  const tri = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  for (const [a, b, c] of tri) {
    // 让法线朝上：(b - a) × (c - a) 的 y 分量要 > 0
    const ax = pts[a][0], az = pts[a][1], bx = pts[b][0], bz = pts[b][1], cx = pts[c][0], cz = pts[c][1];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (ny > 0) idx.push(t0 + a, t0 + b, t0 + c); else idx.push(t0 + a, t0 + c, t0 + b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aRock', new THREE.Float32BufferAttribute(rock, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, top, pts };
}

/** 把 kit 素材返回的 Group（已在世界坐标、已上 skin 材质）倒进袋子：材质换回键名（同一种材质只画一次）。 */
function absorb(bag, group) {
  const rev = new Map([...Object.entries(skin()), ...Object.entries(skin({ rich: true }))].map(([k, m]) => [m, k]));
  group.updateMatrixWorld(true);
  group.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    bag.add(rev.get(m.material) || m.material, g);
  });
}

export function addComplex(bag, stage) {
  const C = COMPLEX, surfaces = [];
  // 门楼的摆放矩阵（第六轮：有的平台用"门楼局部坐标"给位置，比如门楼右端角墩旁那块略低的平台）
  const gateO = C.gate ? (C.gate.c || S(...C.gate.on)) : [0, 0, 0], gateM = place(gateO[0], gateO[1], gateO[2], CAM.yaw + ((C.gate && C.gate.rot) || 0));
  // ---- 岩台
  const ledgeGeos = [];
  // 每块岩台再配两三块矮一些的小岩台（往镜头、往两边错开），一级级的，不是一块孤零零的"蛋糕"
  const blocks = [];
  for (const L of C.ledges) {
    const o = L.c || S(...L.on), to = local(o, L.rot || 0), k = L.seed || 1;
    blocks.push({ ...L, c: o });
    const sat = L.sat ?? 2;
    for (let j = 0; j < sat; j++) {
      const a = (j ? -1 : 1) * (0.55 + 0.3 * hash2(k, j + 3)), f = 0.35 + 0.2 * hash2(k, j + 9);
      const [x, z] = to([a * L.r[0] * 0.75, L.r[1] * (0.45 + 0.3 * hash2(k, j + 17))]);
      blocks.push({ c: [x, o[1] - 1.6 - 2.2 * hash2(k, j + 23), z], r: [L.r[0] * f * 1.3, L.r[1] * f * 1.1], rot: (L.rot || 0) + 25 * (hash2(k, j) - 0.5), seed: k * 10 + j + 1, lobes: 1.4, shade: L.shade });
    }
  }
  const byId = {};
  for (const L of blocks) {
    const { geo, top, pts } = ledgeGeometry(L);
    ledgeGeos.push(geo);
    surfaces.push({ pts, y: top });
    if (L.id) byId[L.id] = { L, c: L.c, top, pts };
  }
  // ---- 广场 / 平台
  const plazaShape = (P) => {
    const o = P.gateLocal ? (() => { const w = new THREE.Vector3(P.gateLocal[0], 0, P.gateLocal[1]).applyMatrix4(gateM); return [w.x, gateO[1] + P.gateLocal[2], w.z]; })() : (P.c || S(...P.on));
    const to = local(o, (P.rot || 0) + (P.gateLocal ? (C.gate.rot || 0) : 0));
    const pts = P.arc ? arcOutline(0, 0, P.arc.r, P.arc.a0, P.arc.a1, P.arc.n || 14).map(([x, z]) => to([x, z])) : P.pts.map(to);
    return { o, pts };
  };
  for (const P of C.plazas) {
    const { o, pts } = plazaShape(P);
    surfaces.push({ pts, y: o[1] });
  }
  // ---- 平台登记表（第六轮）：所有连接件的端点都落到这些平台的边上、和平台同高；最后做一遍连通性检查
  const PLAT = {};
  for (const id in byId) { const b = byId[id]; PLAT[id] = { pts: b.pts, y: b.top + (b.L.paved ? 0.05 : 0), c: b.c }; }
  for (const P of C.plazas) { const { o, pts } = plazaShape(P); PLAT[P.id] = { pts, y: o[1], c: o }; }
  const links = [];   // { name, p: [x, y, z], plat }
  /** 平台 id 的轮廓上、朝着 (tx, tz) 那个方向的边上一点（从中心往外找第一次出轮廓的地方，再往里收 inset 米），y = 平台高。 */
  const edgePoint = (id, tx, tz, inset = 0.3) => {
    const P = PLAT[id], dx = tx - P.c[0], dz = tz - P.c[2], dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
    let e = 0; while (e < 60 && inside(P.pts, P.c[0] + ux * e, P.c[2] + uz * e)) e += 0.1;
    return [P.c[0] + ux * (e - inset), P.y, P.c[2] + uz * (e - inset)];
  };
  const surface = (x, z) => {
    let y = height(x, z);
    for (const s of surfaces) if (s.y > y && inside(s.pts, x, z)) y = s.y;
    return y;
  };
  for (const P of C.plazas) {
    const { o, pts } = plazaShape(P);
    absorb(bag, plaza({ points: pts, y: o[1], groundY: height, open: P.open || [], stairs: (P.stairs || []), rail: P.rail ?? true, buttress: P.buttress ?? 6 }));
  }
  // ---- 岩台顶上铺石、围栏杆（paved: true）：轮廓往里缩一圈，铺地比岩面高 5 厘米
  for (const id in byId) {
    const { L, c, top, pts } = byId[id];
    if (!L.paved) continue;
    const k = L.paved === true ? 0.82 : L.paved;
    const inner = pts.filter((_, i) => i % 2 === 0).map(([x, z]) => [c[0] + (x - c[0]) * k, c[2] + (z - c[2]) * k]);
    absorb(bag, plaza({ points: inner, y: top + 0.05, groundY: () => top - 0.3, skirt: 0, buttress: 0, inset: 0.4, open: L.open || [] }));
  }
  // ---- 门楼（第六轮：一整座两层石构建筑 gateHall；左边一条平的走道通到远处的小亭阁，右边露台直接接单跨石拱桥）
  let gateZone = null;
  if (C.gate && C.gate.style === 'hall') {
    const G = C.gate, o = G.c || S(...G.on), Mg = place(o[0], o[1], o[2], CAM.yaw + (G.rot || 0));
    const W = (q, M = Mg) => new THREE.Vector3(...q).applyMatrix4(M).toArray();
    const gh = gateHall({ length: G.length, depth: G.depth, baseH: G.baseH, arches: G.arches, hoods: G.hoods, colH: G.colH, hoodH: G.hoodH, hoodYaw: G.hoodYaw, below: G.below,
      key: G.key || 'stone', trimKey: G.trimKey || 'ivory', hoodKey: G.hood || 'roof', open: ['left', 'right'] });
    // 整座门楼的石材偏冷的浅灰白（参考图里它在半阴影里），乘一个冷一点的顶点色
    for (const k of ['stone', 'ivory']) for (const g of gh.bag.parts.get(k) || []) {
      const c = g.attributes.color; if (!c) continue;
      for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.98, c.getY(i) * 1.05, c.getZ(i) * 1.17);   // 第七轮：更冷、更浅的灰白
    }
    bag.addBag(gh.bag, Mg);
    PLAT.gate = { pts: gh.deck.map(([x, z]) => { const w = W([x, 0, z]); return [w[0], w[2]]; }), y: o[1] + gh.deckY, c: W([0, gh.deckY, -G.depth / 2]) };
    gateZone = { x: o[0], z: o[2], r: G.length / 2 + 3, base: o[1], eave: o[1] + gh.deckY };
    // 远处的小亭阁（同类，单个风帽），和门楼同一个基面高、露台同高
    if (G.far) {
      const F = G.far, fo = W([F.at[0], 0, F.at[1]]), Mf = place(fo[0], o[1], fo[2], CAM.yaw + (G.rot || 0) + (F.rot || 0));
      const fh = gateHall({ length: F.length, depth: F.depth ?? G.depth, baseH: G.baseH, arches: 1, hoods: 1, colH: G.colH, hoodH: G.hoodH, hoodYaw: G.hoodYaw, below: G.below + 4, cornerPier: 1.4,
        key: G.key || 'stone', trimKey: G.trimKey || 'ivory', hoodKey: G.hood || 'roof', open: ['right'] });
      bag.addBag(fh.bag, Mf);
      PLAT.far = { pts: fh.deck.map(([x, z]) => { const w = W([x, 0, z], Mf); return [w[0], w[2]]; }), y: o[1] + fh.deckY, c: W([0, fh.deckY, -(F.depth ?? G.depth) / 2], Mf) };
      // 走道：门楼露台左端 → 小亭阁露台右端，平的、略带弧（中点往镜头一侧鼓出 bulge 米），下面矮拱、两侧带尖饰的栏杆
      const a = W(gh.ends.left), b = W(fh.ends.right, Mf), mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
      const bul = F.bulge ?? 2.5, nx = dz / l, nz = -dx / l, sg = (nx * (CAM.eye[0] - mx) + nz * (CAM.eye[2] - mz)) > 0 ? 1 : -1;
      const path = [a, [mx + nx * sg * bul, a[1], mz + nz * sg * bul], b];
      bag.addBag(arcadeRun({ path: [a, ...[0.25, 0.5, 0.75].map((t) => { const u = 1 - t; return [0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * path[1][k] + t * t * b[k]); }), b], groundY: height, span: 3.4, pier: 0.9, width: 2.8, deckThick: 0.7, finials: true }));
      links.push({ name: '走道 左端（门楼露台）', p: a, plat: 'gate' }, { name: '走道 右端…小亭阁露台', p: b, plat: 'far' });
    }
  } else if (C.gate) {
    const G = C.gate, o = S(...G.on);
    // 第三—五轮的做法（保留以便对比）：亭阁式（pavilionGate）/ 风帽亭阁（hoodPavilionGate）/ 厚重两层楼（terraceGallery）
    const gal = G.style === 'hood'
      ? hoodPavilionGate({ curve: G.curve, bays: G.bays, baseH: G.baseH, colH: G.colH, hood: G.hoodH, depth: G.depth, below: G.below, lift: G.lift || [], podGap: G.podGap,
        baseKey: G.baseKey || 'stone', colKey: G.colKey || 'ivory', hoodKey: G.hood || 'roof', trimKey: G.trimKey || 'ivory', crescent: G.crescent ?? 0.7 })
      : G.kind === 'gallery'
      ? terraceGallery({ curve: G.curve, bays: G.bays, deck: G.deck, below: G.below, depth: G.depth, arcadeH: G.arcadeH, gablet: G.gablet, kind: 'ogee', outlets: G.outlets || [1, 2], hood: G.hood ?? null, hoodTint: G.hoodTint || null, interior: true })
      : pavilionGate({ curve: G.curve, bays: G.bays, baseH: G.baseH, upperH: G.upperH, depth: G.depth, hood: G.hoodH, below: G.below, lift: G.lift || [], hoodKey: G.hood || 'roof', hoodTint: G.hoodTint || null, gap: G.gap || 0, colKey: G.colKey || 'stone', crescent: G.crescent || 0 });
    bag.addBag(gal.bag, place(o[0], o[1], o[2], CAM.yaw + (G.rot || 0)));
    gateZone = { x: o[0], z: o[2], r: 14, base: o[1], eave: o[1] + (G.baseH || 6) + (G.upperH || 4) };
  }
  // ---- 单跨拱桥：两端都落在平台上（from / to 是平台 id：门楼露台的右端 → 小广场的边）
  if (C.bridge) {
    const B = C.bridge;
    let f, t;
    if (B.fromPlat) {
      const P2 = PLAT[B.toPlat];
      f = B.fromPlat === 'gate' && C.gate.style === 'hall' ? (() => { const G = C.gate, o = G.c || S(...G.on); return new THREE.Vector3(G.length / 2 + 0.6 - 0.3, G.baseH, -G.depth / 2).applyMatrix4(place(o[0], o[1], o[2], CAM.yaw + (G.rot || 0))).toArray(); })() : edgePoint(B.fromPlat, P2.c[0], P2.c[2]);
      t = edgePoint(B.toPlat, f[0], f[2]);
    } else { f = S(...B.from); t = S(...B.to); }
    // 桥头（广场那一端）两侧各一根带小像的立柱（参考图里桥头有一对）
    { const dx = t[0] - f[0], dz = t[2] - f[2], L = Math.hypot(dx, dz), sx = -dz / L, sz = dx / L, hw = (B.width || 3.2) / 2 + 0.2;
      for (const sd of [-1, 1]) {
        const x = t[0] + sx * sd * hw, z = t[2] + sz * sd * hw;
        bag.add('stone', new THREE.BoxGeometry(0.7, 1.4, 0.7).translate(x, t[1] + 0.7, z), null, [1.04, 1.02, 0.98]);
        bag.add('stone', new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8).translate(x, t[1] + 2.3, z), null, [0.9, 0.88, 0.84]);
        bag.add('stone', new THREE.SphereGeometry(0.28, 8, 6).translate(x, t[1] + 3.4, z), null, [0.9, 0.88, 0.84]);
      } }
    absorb(bag, archbridge({ from: f, to: t, groundY: height, width: B.width, rise: B.rise, springDrop: B.springDrop ?? 1.2, kind: B.kind || 'round', parapet: B.parapet || 'rail', abut: B.abut ?? 0.6 }));
    if (B.fromPlat) links.push({ name: '石拱桥 左端', p: f, plat: B.fromPlat }, { name: '石拱桥 右端', p: t, plat: B.toPlat });
  }
  // ---- 岩台之间的台阶：从下一级的顶面朝上一级的中心走，顶端落在上一级的边上（踏步是实心的，从下一级顶面砌起）
  for (const T of C.stairs || []) {
    const lo0 = PLAT[T.from], hi0 = PLAT[T.to], lo = { c: lo0.c, top: lo0.y, pts: lo0.pts }, hi = { c: hi0.c, top: hi0.y, pts: hi0.pts };
    const dx = hi.c[0] - lo.c[0], dz = hi.c[2] - lo.c[2], dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl;
    // 上一级的轮廓沿这条线的交点（从中心往回找，第一次出了轮廓的地方）
    let e = 0; while (e < 40 && inside(hi.pts, hi.c[0] - ux * e, hi.c[2] - uz * e)) e += 0.25;
    const side = T.side || 0, sx = -uz * side, sz = ux * side;
    const rise = hi.top - lo.top, riser = T.riser ?? 0.22, tread = T.tread ?? 0.38, n = Math.max(2, Math.round(rise / riser)), w = T.width ?? 2.6;
    const tx = hi.c[0] - ux * (e - 0.4) + sx, tz = hi.c[2] - uz * (e - 0.4) + sz, ang = Math.atan2(-uz, ux) * 180 / Math.PI;
    for (let i = 0; i < n; i++) {
      const d = (n - i - 0.5) * tread, x = tx - ux * d, z = tz - uz * d, h = (i + 1) * rise / n;
      const g = new THREE.BoxGeometry(tread, h + 2, w).translate(0, lo.top - 2 + (h + 2) / 2, 0);
      bag.add('paving', g, place(x, 0, z, ang));
    }
    // 台阶脚到下一级平台边之间要是还有空（台阶比两级平台的间距短），补一段平的石铺平台（第六轮：不能有缝）
    {
      const bx = tx - ux * n * tread, bz = tz - uz * n * tread;
      if (!inside(lo.pts, bx, bz)) {
        const le = edgePoint(T.from, bx, bz, 0.4), gl = Math.hypot(bx - le[0], bz - le[2]) + 0.2;
        bag.add('paving', new THREE.BoxGeometry(gl, 2.2, w).translate(gl / 2 - 0.1, lo.top - 2.2 + 1.1, 0), place(le[0], 0, le[2], Math.atan2(-(bz - le[2]), bx - le[0]) * 180 / Math.PI));
      }
      links.push({ name: '台阶 ' + T.from + '→' + T.to + ' 顶', p: [tx, hi.top, tz], plat: T.to }, { name: '台阶 ' + T.from + '→' + T.to + ' 脚', p: inside(lo.pts, bx, bz) ? [bx, lo.top, bz] : edgePoint(T.from, bx, bz, 0.4), plat: T.from });
    }
    // 两侧的矮墙（斜的压顶）
    for (const sd of [-1, 1]) {
      const run = n * tread, ox = -uz * sd * (w / 2 + 0.15), oz = ux * sd * (w / 2 + 0.15);
      const shape = new THREE.Shape([new THREE.Vector2(-run, -2), new THREE.Vector2(0.3, -2), new THREE.Vector2(0.3, rise + 0.8), new THREE.Vector2(-run, 0.8)]);
      bag.add('stone', new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15), place(tx + ox, lo.top, tz + oz, ang), [1.04, 1.02, 0.98]);
    }
  }
  // ---- 高架拱廊
  for (const V of C.viaducts) {
    let vp = V.world ? V.path.map((p) => [...p]) : V.path.map((p) => (V.depth ? A(...p) : S(...p)));
    // 端点落到平台上（fromPlat / toPlat）：首尾两点换成平台边上的点、高度等于平台高
    if (V.fromPlat) { const n = vp[1]; vp[0] = edgePoint(V.fromPlat, n[0], n[2]); links.push({ name: V.id + ' 下端', p: vp[0], plat: V.fromPlat }); }
    if (V.toPlat) { const n = vp[vp.length - 2]; vp[vp.length - 1] = edgePoint(V.toPlat, n[0], n[2]); links.push({ name: V.id + ' 上端', p: vp[vp.length - 1], plat: V.toPlat }); }
    if (V.style === 'arcade') { bag.addBag(arcadeRun({ path: vp, groundY: height, span: V.span, pier: V.pier ?? 0.6, width: V.width, deckThick: V.deckThick ?? 0.6 })); continue; }
    const g = viaduct({ path: vp, groundY: height, span: V.span, width: V.width, kind: V.kind || 'round', rise: V.rise, gallery: V.gallery || null, smooth: V.smooth ?? true });
    absorb(bag, g);
    // 带顶的长廊：背着镜头的那一侧加一道实墙（里面是暗的室内色、外面是石墙），透过柱子看到的是廊里，不再直接看穿到天和树
    if (V.gallery) {
      const fr = g.userData.frames, gh = V.gallery.h ?? 3.6, hw = V.width / 2 - 0.3;
      for (let i = 0; i + 1 < fr.length; i++) {
        const a = fr[i], b = fr[i + 1], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2], L = Math.hypot(dx, dz);
        const sx = -dz / L, sz = dx / L, mx = (a.p[0] + b.p[0]) / 2, mz = (a.p[2] + b.p[2]) / 2;
        const sd = (sx * (CAM.eye[0] - mx) + sz * (CAM.eye[2] - mz)) > 0 ? -1 : 1;   // 远离镜头的一侧
        const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(dx / L, dy / L, dz / L), new THREE.Vector3(0, 1, 0), new THREE.Vector3(sx, 0, sz))
          .setPosition(mx + sx * sd * hw, (a.p[1] + b.p[1]) / 2, mz + sz * sd * hw);
        bag.add('dark', new THREE.BoxGeometry(L + 0.1, gh, 0.12).translate(0, gh / 2 + 0.1, -sd * 0.1), m);
        bag.add('stone', new THREE.BoxGeometry(L + 0.1, gh + 0.3, 0.25).translate(0, gh / 2, sd * 0.1), m);
        bag.add('dark', new THREE.BoxGeometry(L + 0.1, 0.08, 2 * hw).translate(0, gh + 0.25, -sd * hw), m);   // 顶棚
      }
    }
  }
  // ---- 小路：y 给 null 的点沿视线落到台面 / 地面（二分），坡道按给的 y
  const snap = (u, v) => {
    // 沿视线从近往远走，找第一次落到 surface 以下的地方
    let prev = null;
    for (let d = 120; d < 520; d += 2) {
      const p = S(u, v, 100), dir = [p[0] - CAM.eye[0], p[1] - CAM.eye[1], p[2] - CAM.eye[2]], L = Math.hypot(...dir);
      const q = [CAM.eye[0] + dir[0] / L * d, CAM.eye[1] + dir[1] / L * d, CAM.eye[2] + dir[2] / L * d];
      if (surface(q[0], q[2]) >= q[1]) return [q[0], surface(q[0], q[2]), q[2]];
      prev = q;
    }
    return prev;
  };
  for (const R of C.paths) {
    if (R.fromPlat) {
      // 平台之间的坡道：两端落在平台边上（同高），中间是直的坡道（两侧带实心的矮墙）
      const P2 = PLAT[R.toPlat], a = edgePoint(R.fromPlat, P2.c[0], P2.c[2]), b = edgePoint(R.toPlat, a[0], a[2]);
      absorb(bag, pathStrip({ points: [a, b], width: R.width || 2.6, groundY: height, curb: 0.9, smooth: false }));
      links.push({ name: R.id + ' 起点', p: a, plat: R.fromPlat }, { name: R.id + ' 终点', p: b, plat: R.toPlat });
      continue;
    }
    if (R.ramp) absorb(bag, pathStrip({ points: R.pts.map((p) => S(...p)), width: R.width || 3, groundY: height, curb: 0.9, smooth: false }));
    else absorb(bag, pathStrip({ points: R.pts.map(([u, v]) => { const q = snap(u, v); return [q[0], q[2]]; }), width: R.width || 2.6, groundY: (x, z) => surface(x, z) + 0.02 }));
  }
  // ---- 小亭子、小尖塔
  for (const K of C.kiosks) {
    const o = K.c || S(...K.on);
    if (K.kind === 'dome') bag.addBag(domePavilion({ r: K.r, base: 1.0, below: 5, colH: K.r * 1.15, n: 8, domeH: K.r * 1.5, needle: 1.0 }), place(o[0], o[1], o[2], CAM.yaw));
    else bag.addBag(spireTower({ sides: 8, stages: [{ w: K.w, h: K.h, windows: 1 }], lantern: null, roof: { kind: 'bud', h: K.roof, over: 0.3 }, needle: 1.4, below: 8 }), place(o[0], o[1], o[2], CAM.yaw));
  }
  // ---- 岩台成一个网格（地形的岩石材质，调得更浅：参考图里是受光的浅灰白裸岩）
  const meshes = [];
  if (ledgeGeos.length) {
    const merged = mergeIndexed(ledgeGeos);
    const mat = groundMaterial(stage.renderer, { tint: COMP.ledge,   // 【补光】见 layout-buildings.js 的 COMP
      scale: 2.2, relief: 0.6, cover: [1.4, 1.4, 0.8] });
    const m = new THREE.Mesh(merged, mat);
    m.name = 'buildings:ledges'; m.castShadow = true; m.receiveShadow = true;
    meshes.push(m);
  }
  // 风化用的范围：门楼（底面在墙脚、檐口在上层亭子的篷下）
  const zones = gateZone ? [gateZone] : [];
  // ---- 连通性检查（?links 时打印）：每个连接件端点到它所连平台边缘的水平距离（在平台里面算 0）和高度差
  const distToPoly = (pts, x, z) => {
    if (inside(pts, x, z)) return 0;
    let d = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
      d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
    }
    return d;
  };
  const report = links.map((L) => ({ 连接: L.name, 平台: L.plat, 水平距离: +distToPoly(PLAT[L.plat].pts, L.p[0], L.p[2]).toFixed(2), 高度差: +(L.p[1] - PLAT[L.plat].y).toFixed(2) }));
  if (typeof location !== 'undefined' && /[?&]links\b/.test(location.search)) console.error('LINKS ' + JSON.stringify(report));
  return { meshes, surface, zones, links: report };
}

/** 合并带索引的几何体（属性相同）。 */
function mergeIndexed(list) {
  const names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(), idx = [];
  let base = 0;
  for (const name of names) {
    const size = list[0].attributes[name].itemSize, total = list.reduce((a, g) => a + g.attributes[name].count, 0), arr = new Float32Array(total * size);
    let o = 0;
    for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  for (const g of list) { for (const i of g.index.array) idx.push(i + base); base += g.attributes.position.count; }
  out.setIndex(idx);
  return out;
}
