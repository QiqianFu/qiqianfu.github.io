// 图二的人物：甘道夫领头，比尔博和十三个矮人排成一列，沿前景岩脊的山路从右上往左下慢慢走下坡。
// 步态在 ../parts/walk.js（沿路走：脚掌着地后钉住、下坡屈膝、骨盆和肩反着扭、手臂反着摆、拄杖的杖尖跟着步子落地）；
// 每人沿山路的行程见 layout-figures.js，合为一个 SkinnedMesh。
import * as THREE from 'three';
import { LAYOUT, SHOT } from './layout.js';
import { walkers, sAt } from './layout-figures.js';
import { height } from './terrain.js';
import { CAST } from './figures-cast.js';
import * as PP from '../people.js';
import { polyRoute, makeWalk, walkPose } from '../parts/walk.js';

/** 腰间的剑：挂在 side 那一侧的髋外，柄朝前上、鞘尖朝后下斜约 25°（绑定姿势里的矩阵，跟骨盆走）。 */
function hipSword(rig, { len, side = 1 }) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(25 * Math.PI / 180, 0, -side * 0.10, 'YXZ'))
    .setPosition(side * (rig.P.hips + 0.035), rig.hipY + 0.12 * rig.T, 0.03).multiply(new THREE.Matrix4().makeTranslation(0, -len * 0.74, 0));
  return PP.propGeo('sword', len).map((g) => ({ ...g, m }));
}

export function build() {
  const t0 = performance.now(), sink = new PP.Sink(), route = polyRoute(LAYOUT.path), P = SHOT.period, people = [];
  const span = [0, SHOT.duration];
  walkers.forEach((w, i) => {
    const c = CAST[w.name]; if (!c) return;
    const k = people.length, f = PP.midFigure({ name: w.name, seed: w.src + 1, ...c.spec });
    PP.meshLayer(f.layer, sink, { boneOffset: k * PP.NB });
    for (const r of f.rigid) sink.addRigid(r.geo, r.bone, r.col, k * PP.NB, r.m);
    if (c.spec.sword) for (const r of hipSword(f.rig, c.spec.sword)) sink.addRigid(r.geo, PP.B.pelvis, r.col, k * PP.NB, r.m);
    const R = PP.seeded(i * 13 + 5), wk = c.walk(f.rig);
    const W = makeWalk({ route, sAt: (t) => sAt(w, t), span, off: w.off || 0, ground: height, rig: f.rig, gait: { phase: R() * 2, ...wk.gait }, stick: wk.stick });
    // 注视：各人自己的时间表（12 秒一圈），过弹簧（头先转、慢慢回来）；外加一点无规则的晃动
    const looks = wk.looks || [];
    const lookY = PP.bakeSpring(PP.steps(P, looks.map((l) => [l[0], l[1], l[2]])), P, { f: 0.55, z: 0.95 });
    const lookP = PP.bakeSpring(PP.steps(P, looks.map((l) => [l[0], l[1], l[3] || 0])), P, { f: 0.55, z: 0.95 });
    const hy = PP.drift(P, i * 7 + 3, [1, 2, 4]), hp = PP.drift(P, i * 7 + 4, [2, 3]), bPh = R();
    const o = { ...(wk.pose || {}), held: wk.held || null, look: [0, 0] };
    people.push({ name: w.name, rig: f.rig, W, o, lookY, lookP, hy, hp, bPh, pose: null });
  });
  const rigs = people.map((p) => p.rig), geo = sink.toGeometry();
  // 材质：只受场景里的太阳和天光。包裹漫反射让背光面不死；迎着太阳的薄边透光、掠射角一圈绒边（逆光下的轮廓亮边）
  const mat = PP.figureMaterial({ wrap: 0.15, trans: 0.085, rim: 0.11, color: 0xbdbfc3, emissive: 0x13161b, sheenColor: new THREE.Color(0.14, 0.13, 0.12), sheenRoughness: 0.6 });
  const bones = Array.from({ length: rigs.length * PP.NB }, () => new THREE.Bone());
  const sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
  sk.update = () => {};
  sk.computeBoneTexture();
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.bind(sk, new THREE.Matrix4());
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'people';
  const group = new THREE.Group(); group.name = 'figures';
  group.add(mesh);
  const update = (tau) => {
    for (let i = 0; i < people.length; i++) {
      const p = people[i], G = p.W.at(tau);
      p.o.look[0] = p.lookY(tau) + 0.05 * p.hy(tau); p.o.look[1] = p.lookP(tau) + 0.03 * p.hp(tau);
      p.o.breath = PP.breath(tau, P / 4, p.bPh);
      p.pose = walkPose(p.rig, G, p.o, p.pose);
      PP.solve(p.rig, p.pose, sk.boneMatrices, i * PP.NB * 16);
    }
    sk.boneTexture.needsUpdate = true;
  };
  update(SHOT.match);
  group.userData.stats = { ms: Math.round(performance.now() - t0), triangles: sink.triangles, vertices: sink.count, bones: rigs.length * PP.NB, people: people.length };
  group.userData.people = people;
  return { group, update };
}
