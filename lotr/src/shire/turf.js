// 近处的细密草：镜头周围 radius 米以内，在粗草（flora.js 的 buildGrass，叶宽约 5 厘米、每平方米 16 丛）之上另铺一层
// 叶片窄得多（约 1 厘米）、密得多（每平方米约 64 丛、320 片叶）的草，两层在 [radius − band, radius] 这条带里交接
// （每丛按自己的随机数决定在哪个距离换层，所以看不出一条线）。
//
// 按需生成：地面切成 cell 米的小块，镜头走到附近才生成那一块（每块的内容只由它的坐标决定，什么时候生成都一样），
// 走远了就扔掉。视野里的块先生成，背后的块用每帧剩下的时间慢慢补上（转过身时已经有了，不会突然冒出来）；
// 每块有包围球，视野外的块 three.js 不会画。
//
// 每块先在约 0.35 米的格子上完整地问一次"这里长什么草"（flora.js 的 makeTuftSampler，比较贵），
// 再在每个格点周围撒 children 丛，高矮、颜色、朝向在格点的基础上随机偏一点——省掉大部分计算，又不会一格一格地重复。
import * as THREE from 'three';
import { grassMaterial, makeTuftSampler, Batch, bladeGeo, GRASS_U } from './flora.js';
import { rng, TAU, smooth } from './kit.js';

export function buildTurf(land, { cell = 4, radius = 34, band = 10, anchors = 8, children = 8, budgetMs = 6 } = {}) {
  const group = new THREE.Group(); group.name = 'turf';
  const mat = grassMaterial(land.uniforms.uTime, { mask:land.uniforms.uMask, turf: true, width: 0.011, widen: [3, radius, 2.2] });
  const geo = bladeGeo(5, [0, 0.35, 0.7, 1]);
  const sample = makeTuftSampler(land), A = {};
  const cells = new Map(), key = (i, j) => `${i},${j}`;
  GRASS_U.uNear.value.set(radius - band, radius);
  const stats = { cells: 0, built: 0, drawn: 0, buildMs: 0 };

  const build = (i, j) => {
    const r = rng(((i + 4096) * 73856093) ^ ((j + 4096) * 19349663));
    const x0 = i * cell, z0 = j * cell, step = 1 / Math.sqrt(anchors), n = Math.ceil(cell / step);
    const B = new Batch(n * n * children * 2 + 8);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const ax = x0 + (a + r()) * step, az = z0 + (b + r()) * step;
      if (sample(ax, az, r, A) < 0) continue;
      const k = children * (sample.bank(ax, az) ? 2 : 1);   // 袋底洞花园下面那道坡更密
      for (let c = 0; c < k; c++) {
        const x = ax + (r() - 0.5) * step * 1.2, z = az + (r() - 0.5) * step * 1.2;
        if (land.pathSdf(x, z) > 0.46 && A.h > 0.16) continue;                     // 别长到路面上
        const v = 0.86 + r() * 0.28;
        B.push(x, land.groundY(x, z) - 0.01, z, r() * TAU, A.h * (0.7 + r() * 0.55), A.lean * (0.75 + r() * 0.5), r() * 0.999,
          A.c[0] * v, A.c[1] * v * (0.97 + r() * 0.06), A.c[2] * v);
      }
    }
    const ch = { i, j, cx: x0 + cell / 2, cz: z0 + cell / 2, cy: 0, n: B.n, mesh: null };
    if (B.n) {
      const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal);
      g.setAttribute('aPos', new THREE.InstancedBufferAttribute(B.pos.slice(0, B.n * 3), 3));
      g.setAttribute('aParm', new THREE.InstancedBufferAttribute(B.parm.slice(0, B.n * 4), 4));
      g.setAttribute('aCol', new THREE.InstancedBufferAttribute(B.col.slice(0, B.n * 3), 3, true));
      g.instanceCount = B.n;
      ch.cy = (B.y0 + B.y1) / 2;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(ch.cx, ch.cy, ch.cz), Math.hypot(cell * 0.71, (B.y1 - B.y0) / 2) + 1.2);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.name = 'turf'; group.add(m);
      ch.mesh = m; ch.g = g;
    }
    cells.set(key(i, j), ch); stats.built++;
    return ch;
  };
  const drop = (k, ch) => { if (ch.mesh) { group.remove(ch.mesh); ch.g.dispose(); } cells.delete(k); };

  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(), tmp = new THREE.Vector3();
  /**
   * 每帧调用：生成该有的块（视野里的、近的优先），扔掉远的，按距离定每块画多少丛。
   * sync = true 时把半径内所有的块一次生成完（导出电影时用，保证每一帧和生成顺序无关）。
   */
  const update = (eye, camera, { sync = false } = {}) => {
    if (camera) { camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); }
    const R = radius + cell, i0 = Math.floor((eye.x - R) / cell), i1 = Math.floor((eye.x + R) / cell), j0 = Math.floor((eye.z - R) / cell), j1 = Math.floor((eye.z + R) / cell);
    const gy = land.groundY(eye.x, eye.z), todo = [];
    if (eye.y - gy < radius) {   // 镜头离地太高时，细草层整个用不上
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (cells.has(key(i, j))) continue;
        const cx = (i + 0.5) * cell, cz = (j + 0.5) * cell, d = Math.hypot(cx - eye.x, land.groundY(cx, cz) - eye.y, cz - eye.z);
        if (d > R) continue;
        sph.center.set(cx, land.groundY(cx, cz), cz); sph.radius = cell * 0.75 + 1;
        todo.push({ i, j, pri: d - (camera && frustum.intersectsSphere(sph) ? 1000 : 0) });
      }
    }
    todo.sort((a, b) => a.pri - b.pri);
    const t0 = performance.now();
    for (const c of todo) { if (!sync && performance.now() - t0 > budgetMs) break; build(c.i, c.j); }
    stats.buildMs = performance.now() - t0;
    let drawn = 0;
    for (const [k, ch] of cells) {
      const d = Math.hypot(ch.cx - eye.x, (ch.cy || gy) - eye.y, ch.cz - eye.z);
      if (d > radius + cell * 3) { drop(k, ch); continue; }
      if (!ch.mesh) continue;
      const f = 1 - 0.45 * smooth(8, radius, d);   // 远处少画一些（叶片在着色器里相应变宽）；减得太多会从草缝里看见地面的纹理，远看是一道道刷痕
      ch.g.instanceCount = Math.max(1, Math.round(ch.n * f));
      if (camera) { tmp.set(ch.cx, ch.cy, ch.cz); sph.center.copy(tmp); sph.radius = ch.g.boundingSphere.radius; if (frustum.intersectsSphere(sph)) drawn += ch.g.instanceCount; }
    }
    stats.cells = cells.size; stats.drawn = drawn;
  };
  return { group, update, stats, cells, material: mat };
}
