// 图一的水：按 layout-water.js 的 FALLS / SURFACES 表生成每条瀑布（成股的落水）、它的水雾（面片粒子）和水面（雾潭、谷底的河）。
// 零件（几何、材质、贴图）都在 ../falls.js，这里只管把表里的坐标落到地形上、算好哪里晒得到太阳、定好绘制次序。
//
// 接口：
//   fallPoints(f)      这条瀑布每一股的世界坐标控制点 [[[x, y, z]…]…]（'wall' 贴到后壁面上，'face' 贴到地形的陡面上）。纯函数。
//   buildWater(stage)  返回 THREE.Group（name 'water'）；每条瀑布一个子 Group，name = 编号（'W1'…），里面是落水（name 'fall'）和水雾（name 'mist'）；
//                      userData.strands = fallPoints 的结果（scene.js 对构图用）。另有一个子 Group 'surfaces'：水面。
//                      userData.update(t) 每帧把太阳、天光的现值抄进水的材质；userData.stats = { tris, puffs, bakeMs }。
//                      另有 MISTS 表里每片独立的雾一个 Mesh（name = 它的 id：'band' 瀑布群上方的雾带、'rivermist' 河上的雾）。
//   FALLS 条目里的 look = { sheer, opacity, warm, push, fwd… }（交给 fallMesh，缺省取 WATER.veil）、light / mistLight = { shade, sunGain, sunTint }
//   （落水 / 雾各自的受光微调：只调天光份额和对太阳的倍数，光本身仍取自舞台的空气）。
// 读 layout-water.js，terrain.js 的 wallZ / height（只读，是别人在用的合同），layout-terrain.js 的 TERRAIN.river（河面高度与河道），
//   layout.js 的 CAM（排半透明的绘制次序用）。
// 落水怎么贴地形：'face' 的每一股按高度加密、逐点落到岩面上（hugFace）；'wall' 的宽幕逐顶点落到墙面外（drapeWall）。地形改了水跟着走。
//
// 绘制次序：水面 renderOrder 5；瀑布按离镜头由远到近取 10、12、14…（落水），各自的雾 +1。都是半透明、不写深度。
// 受光：全部取自舞台的空气（air.js 的 rvLight / rvSunVis：太阳 × 画外山影 + 天光 + 反弹光），不另设光。
//   另外每个点被近处的地形挡没挡住太阳，载入时沿太阳方向在地形高度场和后壁上步进查出来，烘进顶点 / 实例属性
//   （不查阴影图：雾是一团体积，逐像素的硬影子落在面片上反而假）。
import * as THREE from 'three';
import { fallMesh, mistField, waterSurface, waterLight } from '../falls.js';
import { FALLS, SURFACES, RIVER, WATER, MISTS } from './layout-water.js';
import { TERRAIN } from './layout-terrain.js';
import { CAM } from './layout.js';
import { wallZ, height } from './terrain.js';

/** 'face'：从 z0 起往镜头方向（+z）挪，直到这一点离地面至少 off 米（贴着陡坡往下淌）。 */
function onFace(x, y, z0, off) {
  let z = z0;
  for (let i = 0; i < 160 && height(x, z) > y - off; i++) z += 0.5;   // 最多挪 80 m
  return z;
}
export function fallPoints(f) {
  const off = f.off ?? 4;
  return f.strands.map((s) => s.pts.map((p) => {
    if (f.on === 'wall') return [p[0], p[1], wallZ(p[0], p[1]) + off];
    if (f.on === 'face') return [p[0], p[1], onFace(p[0], p[1], p[2] ?? f.z0 ?? 0, off)];
    return p;
  }));
}

const lerp = (a, b, t) => a + (b - a) * t;
/**
 * 贴着岩面的一股（'face'）：把控制点之间按高度每 1.5 米加密，逐点落到岩面上——水顺着崖面往下、在岩台上往外淌、再从台沿落下，
 * 不悬空也不穿岩。水砸到岩台上的地方自动加白水。s.wander 在这里就用掉（先游走再落到岩面）。
 * 返回可以直接交给 fallMesh 的一股：{ ...s, pts, width, flow, spray, foam }（都与加密后的点等长）。
 */
function hugFace(f, s, seed) {
  const off = f.off ?? 2, P = s.pts, n0 = P.length, zStart = P[0][2] ?? f.z0 ?? 0, wander = s.wander ?? 0;
  const val = (v, k, d) => { if (v == null) return d; if (!Array.isArray(v)) return v; const i = Math.min(n0 - 2, Math.floor(k)); return lerp(v[i], v[i + 1], k - i); };
  const out = { pts: [], width: [], flow: [], spray: [], foam: [] };
  const push = (p, k, foam) => { out.pts.push(p); out.width.push(val(s.width, k, 4)); out.flow.push(val(s.flow, k, 1)); out.spray.push(val(s.spray, k, 0)); out.foam.push(Math.max(foam, val(s.foam, k, 0))); };
  const yTop = P[0][1], yBot = P[n0 - 1][1];
  let z = zStart, prev = null;
  for (let i = 0; i + 1 < n0; i++) {
    const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.abs(a[1] - b[1]) / 1.5));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, k = i + t, y = lerp(a[1], b[1], t);
      const env = Math.min(1, (yTop - y) / 8, (y - yBot) / 8);                                   // 两端不游走：落点是对过构图的
      const x = lerp(a[0], b[0], t) + wander * Math.max(0, env) * (Math.sin(y * 0.31 + seed * 1.7) * 0.6 + Math.sin(y * 0.83 + seed * 4.1) * 0.4);
      z = Math.max(z - 4, zStart);                                                                // 从上一点稍往回退一点再找（崖面基本是单调的）
      for (let q = 0; q < 240 && height(x, z) > y - off; q++) z += 0.5;
      if (prev && z - prev[2] > 3) {                                                              // 走上了一级岩台：补上"砸在台面上"和"台沿"两点，水是贴着台面出去的
        const za = prev[2] + 1, ya = height(x, za) + off, zb = z - 1, yb = height(x, zb) + off;
        if (ya < prev[1] && ya > y) push([x, ya, za], k, 0.75);
        if (yb > y && yb <= Math.max(ya, y + 0.01) + 1 && zb > za + 1) push([x, yb, zb], k, 0.3);
      }
      prev = [x, y, z]; push(prev, k, 0);
    }
  }
  return { ...s, ...out, wander: 0 };
}

/** 贴着后壁的宽幕（'wall'）：条带沿 x 展开，每个顶点各自落到它面前的墙面外 off 米（墙面斜着、凸出来的地方都跟着走）；散成雾的部分再往外鼓一点。 */
function drapeWall(off) {
  const X = new THREE.Vector3(1, 0, 0);
  const front = (x, y) => Math.max(wallZ(x, y), wallZ(x - 3, y), wallZ(x + 3, y), wallZ(x, y - 3), wallZ(x, y + 3));
  return { sideAt: () => X, project: (v, u, spray) => { v.z = front(v.x, v.y) + off + spray * 6; } };
}

/** 从 (x, y, z) 朝太阳走，被地形或后壁挡住就是 0，否则 1。步长按距离等比放大（近处细、远处粗）。 */
function sunVisibility(L) {
  const B = WATER.sunBox;
  return (x, y, z) => {
    for (let d = 5, i = 0; i < 44; i++, d = d * 1.14 + 1) {
      const qx = x + L.x * d, qy = y + L.y * d, qz = z + L.z * d;
      if (qy > 800 || qx < B.x[0] || qx > B.x[1] || qz > B.z[1]) break;   // 出了地形网格：没有东西挡了
      if (qz > B.z[0] && height(qx, qz) > qy) return 0;
      if (qy < B.wallTop && qz < wallZ(qx, qy)) return 0;
    }
    return 1;
  };
}

export function buildWater(stage) {
  const t0 = performance.now();
  const root = new THREE.Group(); root.name = 'water';
  const light = waterLight(stage, { shade: WATER.shade, sunGain: WATER.sunGain });
  // 单条瀑布 / 单片雾自己的受光微调（只调天光份额和对太阳的倍数，光本身仍取自舞台的空气）；没给就用总的
  const lightOf = (o) => (o ? waterLight(stage, { shade: o.shade ?? WATER.shade, sunGain: o.sunGain ?? WATER.sunGain, sunTint: o.sunTint }) : light);
  const lit = sunVisibility(light.sunDir());
  const eye = CAM.eye;
  const stats = { tris: 0, puffs: 0, bakeMs: 0 };

  // 水面
  const surfaces = new THREE.Group(); surfaces.name = 'surfaces';
  // 谷底的河：水面高度和河道中线取自地形（TERRAIN.river），这里只定宽度的余量和白水
  const river = TERRAIN.river ? TERRAIN.river.reaches.map((r, i) => ({ id: 'river' + (i || ''), pts: r.map(([x, z]) => [x, TERRAIN.river.level, z]),
    width: r.map((q) => q[2] * 2 * RIVER.widen), foam: RIVER.foam[i] ?? 0.1, ripple: RIVER.ripple })) : [];
  for (const s of [...SURFACES, ...river]) {
    const m = waterSurface(s.pts, s.width, light, { foam: s.foam, ripple: s.ripple, lit });
    m.name = s.id; m.renderOrder = 5; stats.tris += m.userData.tris;
    surfaces.add(m);
  }
  root.add(surfaces);

  // 瀑布：由远到近排绘制次序
  const built = FALLS.map((f) => {
    const strands = fallPoints(f);
    const all = strands.length ? strands.flat() : (f.mist || []).flatMap((e) => (e.path || [e.at]).filter((p) => p[2] != null));   // 只有雾的条目：按雾的位置排次序
    const c = all.reduce((a, p) => [a[0] + p[0] / all.length, a[1] + p[1] / all.length, a[2] + p[2] / all.length], [0, 0, 0]);
    return { f, strands, dist: Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) };
  });
  [...built].sort((a, b) => b.dist - a.dist).forEach((b, i) => { b.order = 10 + i * 2; });
  built.forEach(({ f, strands, order }, fi) => {
    const g = new THREE.Group(); g.name = f.id; g.userData.info = f; g.userData.strands = strands;
    if (strands.length) {
      const list = f.strands.map((s, i) => (f.on === 'face' ? hugFace(f, s, fi * 10 + i + 1) : { fadeIn: f.id === 'W1' ? 125 : f.id === 'W4' ? 65 : 23, ...s, pts: strands[i] }));
      // 质感：缺省取 WATER.veil（薄处透出岩面、偏暖的白），条目里可以逐项覆盖
      const V = { ...WATER.veil, ...(f.look || {}) };
      const fall = fallMesh(list, lightOf(f.light), { v0: f.v0, g: f.g, vT: f.vT, rate: f.rate ?? 1, lit, seed: fi + 1, ...V,
        ...(f.on === 'wall' ? drapeWall(f.off ?? 4) : { step: 1.5 }) });
      fall.renderOrder = order; stats.tris += fall.userData.tris;
      g.add(fall);
    }
    if (f.mist && f.mist.length) {
      // z 写 null 的：'wall' 取后壁面前 dz 米，'face' 取贴着陡面再往镜头方向 dz 米（地形改了，雾跟着走）
      const fix = (p, dz) => {
        if (p[2] != null) return p;
        return [p[0], p[1], (f.on === 'face' ? onFace(p[0], p[1], f.z0 ?? 0, f.off ?? 4) : wallZ(p[0], p[1])) + dz];
      };
      const em = f.mist.map((e) => { const dz = e.dz ?? (f.on === 'face' ? 8 : 20); return { ...e, at: e.at && fix(e.at, dz), path: e.path && e.path.map((p) => fix(p, dz)) }; });
      const m = mistField(em, lightOf(f.mistLight || WATER.mistLight), { loop: WATER.loop, sortFrom: eye, lit, floorAt: height, seed: fi + 1 });
      m.renderOrder = order + 1; stats.puffs += m.userData.count; stats.tris += m.userData.count * 2;
      g.add(m);
    }
    root.add(g);
  });

  // 不属于哪一条瀑布的雾（瀑布上方横铺的雾带、谷底河上的水雾）：坐标都是世界坐标，绘制次序按离镜头的远近插在瀑布之间
  MISTS.forEach((M, i) => {
    const c = M.emit.flatMap((e) => e.path || [e.at]), m0 = c.reduce((a, p) => a.map((v, k) => v + p[k] / c.length), [0, 0, 0]);
    const d = Math.hypot(m0[0] - eye[0], m0[1] - eye[1], m0[2] - eye[2]);
    const near = built.filter((b) => b.dist > d).map((b) => b.order);   // 比它远的瀑布画完以后再画它
    const m = mistField(M.emit, lightOf(M.light || WATER.mistLight), { loop: WATER.loop, sortFrom: eye, lit, floorAt: M.floor === false ? null : height, seed: 50 + i });
    m.name = M.id; m.renderOrder = (near.length ? Math.max(...near) : 8) + 1.5;
    stats.puffs += m.userData.count; stats.tris += m.userData.count * 2;
    root.add(m);
  });

  root.userData.update = () => light.update();
  stats.bakeMs = Math.round(performance.now() - t0);
  root.userData.stats = stats;
  return root;
}
