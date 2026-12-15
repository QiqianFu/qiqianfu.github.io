// 图二的人物：甘道夫领头，比尔博和十三个矮人排成一列，沿前景岩脊的山路从右上往左下慢慢走下坡。
// 步态在 ../parts/walk.js（沿路走：脚掌着地后钉住、下坡屈膝、骨盆和肩反着扭、手臂反着摆、拄杖的杖尖跟着步子落地）；
// 各人的衣着和走法在 figures-cast.js；谁在什么时候走到哪（"传送带"上的槽位）和循环怎么接上，见 layout-figures.js 的 FLOW。
// 导出 build(stage) → { group, update(t) }。依赖：layout.js（LAYOUT.path、SHOT）、layout-figures.js（walkers、sAt）、terrain.js（height：脚各自落在脚下的地面上）、
//   figures-cast.js、../people.js、../parts/walk.js。
// 合批：所有人的网格并成一个 SkinnedMesh（每人 26 根骨，骨骼矩阵每帧直接写进骨架的贴图），一次绘制，阴影那一遍再一次。
// 循环的接缝（t = 12 → 0）：位置首尾相接，但每个槽位上的人换了（见 FLOW）。接缝前后各 FADE 秒里多画一套"另一边"的人
//   （同一份网格、另一副骨架），两套用互补的屏幕空间抖动交叉溶解：一个像素要么属于这一套、要么属于那一套，合起来不透也不叠。
import * as THREE from 'three';
import { LAYOUT, SHOT } from './layout.js';
import { walkers, sAt } from './layout-figures.js';
import { height } from './terrain.js';
import { CAST } from './figures-cast.js';
import * as PP from '../people.js';
import { polyRoute, makeWalk, walkPose } from '../parts/walk.js';

/** 接缝处交叉溶解的半宽（秒）；SEAM：接缝放在循环的哪一秒（避开 t = 0 / 3 / 6 / 9 这些常看的时刻，也避开对构图的 match 和第二张参考图的 6 秒）。 */
const FADE = 0.75, SEAM = 10.5;

/**
 * 给材质加上"交叉溶解"的抖动：side 0 留下抖动值 < uFade 的像素，side 1 留下 ≥ 1 − uFade 的。两套的 uFade 互补（相加为 1）时，
 * 每个像素正好归其中一套。抖动值是屏幕像素上的交错梯度噪声（不随时间变）。
 */
function fadeable(m, side, uni) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uFade = uni;
    sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
	{ float fdH = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) );
	  if ( ${side ? 'fdH < 1.0 - uFade' : 'fdH >= uFade'} ) discard; }`);
  };
  m.customProgramCacheKey = function () { return key.call(this) + '|fade' + side; };
  return m;
}

/** 腰间的剑：挂在 side 那一侧的髋外，柄朝前上、鞘尖朝后下斜约 25°（绑定姿势里的矩阵，跟骨盆走）。 */
function hipSword(rig, { len, side = 1 }) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(25 * Math.PI / 180, 0, -side * 0.10, 'YXZ'))
    .setPosition(side * (rig.P.hips + 0.035), rig.hipY + 0.12 * rig.T, 0.03).multiply(new THREE.Matrix4().makeTranslation(0, -len * 0.74, 0));
  return PP.propGeo('sword', len).map((g) => ({ ...g, m }));
}

export function build() {
  const t0 = performance.now(), sink = new PP.Sink(), route = polyRoute(LAYOUT.path), P = SHOT.duration, people = [];
  const span = [SEAM - P - FADE - 0.2, SEAM + FADE + 0.2];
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
    people.push({ name: w.name, rig: f.rig, W, o, lookY, lookP, hy, hp, bPh, poses: [null, null] });
  });
  const rigs = people.map((p) => p.rig), geo = sink.toGeometry();
  // 材质：只受场景里的太阳和天光。包裹漫反射让背光面不死；迎着太阳的薄边透光、掠射角一圈绒边（逆光下的轮廓亮边）
  const mk = (side) => {
    const uni = { value: 1 };
    const mat = fadeable(PP.figureMaterial({ wrap: 0.45, trans: 0.55, rim: 1.3, sheenColor: new THREE.Color(0.40, 0.30, 0.20), sheenRoughness: 0.5 }), side, uni);
    const depth = fadeable(new THREE.MeshDepthMaterial(), side, uni);
    const n = rigs.length * PP.NB, bones = Array.from({ length: n }, () => new THREE.Bone());
    const sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
    sk.update = () => {}; sk.computeBoneTexture();
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.bind(sk, new THREE.Matrix4()); mesh.customDepthMaterial = depth;
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = side ? 'people-seam' : 'people';
    return { mesh, sk, uni, side };
  };
  const A = mk(0), Bm = mk(1);
  const poseAll = (b, tau) => {
    for (let i = 0; i < people.length; i++) {
      const p = people[i], G = p.W.at(tau);
      p.o.look[0] = p.lookY(tau) + 0.05 * p.hy(tau); p.o.look[1] = p.lookP(tau) + 0.03 * p.hp(tau);
      p.o.breath = PP.breath(tau, P / 4, p.bPh);
      p.poses[b.side] = walkPose(p.rig, G, p.o, p.poses[b.side]);
      PP.solve(p.rig, p.poses[b.side], b.sk.boneMatrices, i * PP.NB * 16);
    }
    b.sk.boneTexture.needsUpdate = true;
  };
  const group = new THREE.Group(); group.name = 'figures';
  group.add(A.mesh, Bm.mesh);
  // 人走的时间 τ 取在 [SEAM − 12, SEAM) 里（这一段里各人连续地走）；这一套人在 τ 的可见度：接缝前后 FADE 秒里从 0 过渡到 1 / 从 1 过渡到 0，两边互补
  const vis = (tau) => tau < SEAM - P / 2 ? PP.sstep(SEAM - P - FADE, SEAM - P + FADE, tau) : 1 - PP.sstep(SEAM - FADE, SEAM + FADE, tau);
  const update = (t) => {
    let u = ((t % P) + P) % P; if (u >= SEAM) u -= P;
    poseAll(A, u); A.uni.value = vis(u);
    const other = u < SEAM - P + FADE ? u + P : u > SEAM - FADE ? u - P : null;
    Bm.mesh.visible = other !== null;
    if (other !== null) { poseAll(Bm, other); Bm.uni.value = vis(other); }
  };
  update(SHOT.match);
  group.userData.stats = { ms: Math.round(performance.now() - t0), triangles: sink.triangles, vertices: sink.count, bones: rigs.length * PP.NB, people: people.length };
  group.userData.people = people;
  return { group, update };
}
