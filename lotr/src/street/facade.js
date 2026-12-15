// 把 arches.js 的拱门构件和正式城门装到布景上（set.js 的 SLOTS 与 GATE）。对外接口（street-page.js 只用这些）：
//   FACADE_READY          做好之前是 false：页面仍用素模的占位板和临时城门
//   buildFacade(set) → { group, check(), stats }   set 是 buildSet({ pieces: true }) 的返回值
//     group    所有构件按材质烘到世界坐标后合并：最多 5 个网格（stone / stoneDark / shade / dark / iron）
//     check()  自检：构件离马的路线（骑手包络：路面以上 0..2.65 米、左右各 0.6 米）、离机位（camera(t, set) 的眼睛）的最近距离
//     stats    { meshes, tris, kinds: {种类: 个数}, pieces: [{ id, kind, seed, tris }], parts: {部位: 石头面的三角形数}, attrBytes }
//
// 每个 slot 用对应的 makeXxx 造一个构件，按 slot.pos（墙板底边中点、墙外表面）与 slot.yaw（把局部 +z 转到朝街）摆好。
// 变体：种子由"楼"（slot.id 去掉最后一段，如 'wedge.A2'）和构件种类派生——同一栋楼上的同类构件是一套，楼与楼之间不同；
//   门是否带披水也按楼定（大约一半的楼）。城门用 makeGate 放到 set.GATE（不做墙顶檐口，由 gate.band0 的檐口线脚代替）。
// 底层拱廊：逐间地面（slot.floors）、入口（slot.entry）由 set.js 按坡算好，入口以外各间一律有矮栏墙。
// 部位标记：每个顶点的 part / pc（见 stage.js 的 PART）随几何体一起烘到世界坐标、合并（pc 是构件局部的量，不随矩阵变换）；
//   整块石头（block）的随机数 L 用 slot 的 id 派生（makeXxx 的 stones 参数），整条街上各不相同。
// 腰线（band）贴在墙面上：普通的是 'string' 断面，高平台的边、城墙压顶是 'cornice'。
import * as THREE from 'three';
import { CLAY, DIM, mergeGeometries, shadowed } from './stage.js';
import { makeDoor, makeWindow, makeLoggia, makeGallery, makeArcade, makeBlindArch, makeBand, makeGate } from './arches.js';
import { camera, horseL, T } from './shot.js';

export const FACADE_READY = true;

/** 字符串 → 正整数种子（FNV-1a）。 */
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000 + 1; }
const houseOf = (id) => id.slice(0, id.lastIndexOf('.'));

/** 按 slot 造一个构件。返回 makeXxx 的结果（含 group）与用的种子。 */
function makePiece(s) {
  const house = houseOf(s.id), seed = hash(house + '/' + s.kind), bays = s.bays || 1, stones = hash(s.id + '/stones');
  switch (s.kind) {
    case 'door': return { seed, p: makeDoor({ w: s.w, h: s.h, seed, stones, hood: hash(house + '/hood') % 2 === 0 }) };
    case 'window': return { seed, p: makeWindow({ w: s.w, h: s.h, seed, stones }) };
    case 'loggia': return { seed, p: makeLoggia({ bays, bay: s.w / bays, h: s.h, seed, stones }) };
    case 'gallery': return { seed, p: makeGallery({ bays, bay: s.w / bays, h: s.h, seed, stones }) };
    case 'arcade': return { seed, p: makeArcade({ bays, bay: s.w / bays, h: s.h, seed, stones, roof: 0.25, floors: s.floors, entry: s.entry, parapet: true }) };
    case 'blind': return { seed, p: makeBlindArch({ w: s.w, h: s.h, seed, stones }) };
    case 'band': {
      const top = s.id === 'gate.band0' || s.id.startsWith('A.podium.');
      return { seed, p: makeBand({ length: s.w, h: s.h, out: top ? 0.4 : 0.2, profile: top ? 'cornice' : 'string' }) };
    }
    default: return null;
  }
}

export function buildFacade(set) {
  const lists = new Map();                   // 材质 → 世界坐标几何体列表
  const pieces = [], kinds = {};
  const put = (part, pos, yaw, id, kind, seed) => {
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(pos[0], pos[1], pos[2]);
    part.group.updateMatrixWorld(true);
    for (const mesh of part.group.children) {
      const g = mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, mesh.matrix));
      if (!lists.has(mesh.material)) lists.set(mesh.material, []);
      lists.get(mesh.material).push(g);
      mesh.geometry.dispose();
    }
    pieces.push({ id, kind, seed, tris: part.tris, w: part.w, h: part.h });
    kinds[kind] = (kinds[kind] || 0) + 1;
  };
  for (const s of set.SLOTS) {
    const r = makePiece(s);
    if (r) put(r.p, s.pos, s.yaw, s.id, s.kind, r.seed);
  }
  const G = set.GATE, gseed = 7;
  put(makeGate({ ...G, seed: gseed, orders: 4, cornice: false, stones: hash('gate/stones') }), G.pos, G.yaw, 'gate', 'gate', gseed);

  const group = new THREE.Group(); group.name = 'facade';
  let tris = 0;
  for (const mat of [CLAY.stone, CLAY.stoneDark, CLAY.shade, CLAY.dark, CLAY.iron]) {
    const list = lists.get(mat);
    if (!list || !list.length) continue;
    const g = mergeGeometries(list);
    g.computeBoundingSphere(); g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, mat); mesh.name = 'facade-' + Object.keys(CLAY).find((k) => CLAY[k] === mat);
    group.add(shadowed(mesh));
    tris += g.attributes.position.count / 3;
  }
  // 各部位的三角形数（按每个三角形第一个顶点的 part 计）、part / pc 两个属性占的显存（每顶点 16 字节）
  const names = ['wall', 'shaft', 'block', 'archFace', 'soffit', 'moulding', 'roof', 'pier'], parts = Object.fromEntries(names.map((k) => [k, 0]));
  let verts = 0;
  for (const m of group.children) {
    const pt = m.geometry.attributes.part, nv = m.geometry.attributes.position.count;
    verts += nv;
    if (m.material === CLAY.stone || m.material === CLAY.stoneDark || m.material === CLAY.shade) for (let i = 0; i < nv; i += 3) parts[names[pt ? pt.array[i] : 0]]++;
  }
  const stats = { meshes: group.children.length, tris, kinds, pieces, parts, attrBytes: verts * 16 };
  return { group, stats, check: () => check(group, set) };
}

/**
 * 自检。骑手包络：路线 set.path(l) 上每 0.5 米取一处，路面以上 0..2.65 米的竖直线段，左右各宽 0.6 米
 * （距离 = 三角形到竖直线段的最近距离 − 0.6，所以是"离马身侧面"的净距）。机位：t = 0..DURATION 每 0.1 秒的眼睛位置。
 * 返回 { rider: { min, at }, camera: { min, at } }（米；at 是最近处的里程 / 时刻和那个三角形的中心）。
 */
function check(group, set) {
  const tri = new THREE.Triangle(), q = new THREE.Vector3(), c = new THREE.Vector3();
  const T3 = [];
  for (const m of group.children) {
    const p = m.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) {
      T3.push(p.slice(i, i + 9));
    }
  }
  const boxes = T3.map((a) => [Math.min(a[0], a[3], a[6]), Math.max(a[0], a[3], a[6]), Math.min(a[1], a[4], a[7]), Math.max(a[1], a[4], a[7]), Math.min(a[2], a[5], a[8]), Math.max(a[2], a[5], a[8])]);
  /** 点集（一条竖直线段上的几个点）到所有三角形的最近距离。 */
  const near = (pts, reach) => {
    let best = Infinity, where = null;
    const x = pts[0].x, z = pts[0].z, y0 = pts[0].y, y1 = pts[pts.length - 1].y;
    for (let i = 0; i < T3.length; i++) {
      const b = boxes[i];
      if (b[0] > x + reach || b[1] < x - reach || b[4] > z + reach || b[5] < z - reach || b[2] > y1 + reach || b[3] < y0 - reach) continue;
      const a = T3[i];
      tri.set(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(a[3], a[4], a[5]), new THREE.Vector3(a[6], a[7], a[8]));
      for (const p of pts) {
        tri.closestPointToPoint(p, q);
        // 竖直线段：只算水平距离（在线段高度范围内），超出范围再加上竖直差
        const dy = q.y < y0 ? y0 - q.y : q.y > y1 ? q.y - y1 : 0;
        const d = Math.hypot(q.x - p.x, q.z - p.z, dy);
        if (d < best) { best = d; tri.getMidpoint(c); where = c.toArray().map((v) => +v.toFixed(2)); }
      }
    }
    return { d: best, where };
  };
  const rider = { min: Infinity, at: null };
  for (let l = horseL(0); l <= horseL(T.DURATION) + 1e-6; l += 0.5) {
    const p = set.path(l), pts = [0, 0.66, 1.33, 2.0, 2.65].map((h) => new THREE.Vector3(p.x, p.y + h, p.z));
    const r = near(pts, 4);
    if (r.d - 0.6 < rider.min) { rider.min = +(r.d - 0.6).toFixed(3); rider.at = { l: +l.toFixed(1), tri: r.where }; }
  }
  const cam = { min: Infinity, at: null }, o = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 25 };
  for (let t = 0; t <= T.DURATION + 1e-6; t += 0.1) {
    camera(t, set, o);
    const r = near([o.eye.clone()], 3);
    if (r.d < cam.min) { cam.min = +r.d.toFixed(3); cam.at = { t: +t.toFixed(1), tri: r.where }; }
  }
  return { rider, camera: cam, note: '米。rider = 构件离马身侧面（路面以上 0..2.65 米、半宽 0.6 米）的净距；camera = 构件离镜头眼睛的距离（3 米以外的不计，为 Infinity 表示 3 米内没有构件）' };
}
