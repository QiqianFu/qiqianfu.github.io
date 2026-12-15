// 可复用的草丛 / 杂草素材：成簇的长草、枯草、挂在崖沿上垂下去的草（实例化的三维叶片），和矮灌木（flora.js 的叶片面片）。
// 与具体布局无关：调用方给"在哪些点上长"，这里负责成簇、高矮、朝向、颜色和风。单位米，y 向上。一切随时间的东西是 stage.time 的纯函数。
//
// 做法：
//   - 一丛草 = 十几到二十几片细长的叶（每片一条 4 段的三角带，叶尖收成一点），从一个小圆里长出来，外圈的叶往外倒得多、短一些，中间的高而直。
//     这样的"丛形"先做几种（variants），每丛是其中一种的一个实例（位置、朝向、大小、颜色、垂度各不同）。
//   - 叶片的弯垂在顶点着色器里做（droop：叶往外、往下弯，0 = 直立，1 = 从崖沿上整个垂下去），风也是（周期整除 loop 的正弦和）。
//     投影用同样的形变（自定义的深度材质），挂草的影子跟着垂下去。
//   - 颜色：每丛给根部和叶尖两个颜色（线性），叶片之间再有一点深浅；根部被丛自己挡着，环境光和直射光都压暗。
//   - 逆光：光照在 three.js 的 Lambert 上改：正面的漫射 + 透光（只在叶的上半截、越近叶尖越强，朝着太阳看时更强）；
//     阴影图照常起作用，所以只有晒得到的草尖有一线亮边，草丛的主体是暗的、和坡面融在一起（不要整丛发亮，那样像自发光）。
//
// 接口：
//   grassTufts(stage, points, opts) → THREE.Group（一次绘制；userData.count 丛数、userData.tris 三角形数）
//     points 的每一项：{ p: [x, y, z] 根部的位置,
//                       h 草高（米，缺省 opts.h）, up [x, y, z] 丛的轴（缺省竖直；崖面上可以给法线和竖直之间的方向）,
//                       droop 0..1 垂度（缺省 opts.droop）, out [x, z] 垂向哪边（缺省丛自己的各个方向；挂在崖沿上给朝外的水平方向）,
//                       dry 0..1 枯黄的程度（缺省 opts.dry）, w 丛宽的倍数, k 明暗的倍数, root / tip 颜色（线性，盖掉 palette） }
//     opts：{ h: 0.6, droop: 0.15, dry: 0.8, per: [1, 3] 每个点长几丛（成簇：主丛 + 周围矮一些的小丛）, spread: 0.35 小丛离主丛多远（× 草高）,
//            comb: 0.35 没给 out 的丛往随机一边梳的程度, blades: 14 每丛几片叶, segs: 3 每片叶几段（三角形数 = 叶数 × (2 × 段数 − 1)）, variants: 3, width: 0.035 叶宽（× 草高）, seed, loop: 12 风的循环秒数（要整除镜头的循环）, wind: 0.05 叶尖摆幅（× 草高）,
//            trans: 1 透光强度, palette: { dry: [根, 尖], green: [根, 尖] }, shadow: true, cull: null 可选的 (x, y, z) => boolean，返回 true 的点不长 }
//   shrubs(stage, points, opts) → THREE.Group（矮灌木：几根枝 + 一团团叶片面片；flora.js 的 growTree / leafCards）
//     points 的每一项：{ p: [x, y, z], h 高（米）, w 胖瘦倍数, tint / tint2（线性）, rot }
//     opts：{ seed, loop, wind, trans, kinds: 2 几种原型, tile: 'leaf' 叶片面片名, per: 9 每个梢头几片, size: [0.2, 0.32] 叶片面片边长（× 株高）, eye 叶片排序用的机位,
//            trunk: false 画不画枝干（叶团密时看不见，缺省不画） }
//     开销：每株约 28 × per 张面片（两遍绘制，各 2 个三角形）（trunk 时另加约 470 个三角形的枝干），株数多时把 per 调小、size 调大。
// 着色器源码里的注释只用英文 ASCII（和 flora.js 一致）。
import * as THREE from 'three';
import { rng } from '../stage.js';
import { sprayAtlas, growTree, placeTree, leafCards, barkMaterial, cloudBushSpec } from '../flora.js';

const TAU = Math.PI * 2;
/** 缺省的颜色（线性）：枯草的根是暗褐、叶尖是浅麦色；青草偏暗的橄榄绿。 */
// 第二轮改暗、去黄：原来叶尖 [0.52, 0.45, 0.26] 在逆光里成了一丛丛柠檬黄。参考图里的枯草是灰的麦秆色，大部分融在坡面里，只有草尖一线亮。
export const TUFT_PALETTE = {
  dry: [[0.040, 0.034, 0.024], [0.25, 0.20, 0.13]],
  green: [[0.020, 0.026, 0.015], [0.085, 0.10, 0.048]],
};

/**
 * 一种丛形（单位草高 1，根在原点，y 向上）。属性：position、normal、tuft（[叶上的位置 t 0..1, 叶的随机数, 叶长, 横向偏移]）、
 * tuftOut（叶往外倒的水平方向 xz）、tuftRoot（叶根的 xz）。
 */
export function tuftGeometry({ blades = 20, segs = 4, seed = 1, width = 0.035, radius = 0.07 } = {}) {
  const R = rng(seed * 7 + 3), pos = [], nrm = [], dat = [], out = [], root = [], idx = [];
  for (let b = 0; b < blades; b++) {
    const a = R() * TAU, rr = radius * Math.sqrt(R()), edge = rr / radius;
    const ox = Math.cos(a + (R() - 0.5) * 0.6), oz = Math.sin(a + (R() - 0.5) * 0.6);
    // 外圈的叶倒得多、短一些；中间的高而直。每片叶越往梢头越弯（重力）
    const lean = 0.05 + 0.4 * edge * (0.4 + 0.6 * R()) + 0.1 * R(), len = (0.6 + 0.4 * R()) * (1 - 0.3 * edge * R()), curl = 0.15 + 0.7 * R();
    const w0 = width * (0.7 + 0.6 * R()), rnd = R(), tw = (R() - 0.5) * 1.2;   // 叶面绕自身的扭转
    const base = pos.length / 3;
    let x = Math.cos(a) * rr, y = 0, z = Math.sin(a) * rr, ang = lean;
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, w = w0 * Math.pow(1 - t, 0.6) * (k === segs ? 0 : 1);
      // 叶面的横向：大致垂直于倒向，带一点扭转
      const sx = -oz * Math.cos(tw * t) + ox * Math.sin(tw * t) * 0.3, sz = ox * Math.cos(tw * t) + oz * Math.sin(tw * t) * 0.3;
      const tx = ox * Math.sin(ang), ty = Math.cos(ang), tz = oz * Math.sin(ang);
      // 法线：叶面的法线和竖直方向各一半（草丛整体像一团，不要每片叶各明各暗）
      let nx = -sz * ty, ny = sz * tx - sx * tz, nz = sx * ty;   // 叶面法线 = 横向 × 切向
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      nx *= 0.5; ny = ny * 0.5 + 0.5; nz *= 0.5;
      if (k < segs) {
        pos.push(x - sx * w / 2, y, z - sz * w / 2, x + sx * w / 2, y, z + sz * w / 2);
        for (let q = 0; q < 2; q++) { nrm.push(nx, ny, nz); dat.push(t, rnd, len, (q * 2 - 1) * w / 2); out.push(ox, oz); root.push(Math.cos(a) * rr, Math.sin(a) * rr); }
      } else {
        pos.push(x, y, z); nrm.push(nx, ny, nz); dat.push(t, rnd, len, 0); out.push(ox, oz); root.push(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      const step = len / segs;
      x += tx * step; y += ty * step; z += tz * step; ang += curl * step * (0.6 + t);
    }
    for (let k = 0; k < segs; k++) {
      const a0 = base + k * 2, a1 = a0 + 1;
      if (k < segs - 1) idx.push(a0, a1, a0 + 3, a0, a0 + 3, a0 + 2);
      else idx.push(a0, a1, base + segs * 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('tuft', new THREE.Float32BufferAttribute(dat, 4));
  g.setAttribute('tuftOut', new THREE.Float32BufferAttribute(out, 2));
  g.setAttribute('tuftRoot', new THREE.Float32BufferAttribute(root, 2));
  g.setIndex(idx);
  return g;
}

// droop + wind, in the tuft's local space (unit height); iTuft = [droop, phase, outX, outZ] (out = 0,0: each blade droops its own way)
const TUFT_VERT = /* glsl */`
  attribute vec4 tuft; attribute vec2 tuftOut; attribute vec2 tuftRoot;
  attribute vec4 iTuft; attribute vec3 iRoot; attribute vec3 iTip;
  uniform float uTime; uniform float uW; uniform float uWind;
  varying vec3 vTuftCol; varying float vTuftT;
  vec3 tuftBend( vec3 p ) {
    float t = tuft.x, L = tuft.z;
    float ow = length( iTuft.zw );
    vec2 o = ow > 0.01 ? normalize( mix( tuftOut, iTuft.zw / ow, 0.8 * min( ow, 1.0 ) ) ) : tuftOut;
    // droop: blend the blade towards a hanging curve (out a little, then straight down like hair); the blade keeps its width sideways
    vec2 sd = vec2( -o.y, o.x ) * tuft.w;
    vec3 hang = vec3( tuftRoot.x + sd.x, 0.0, tuftRoot.y + sd.y ) + vec3( o.x, 0.0, o.y ) * L * ( 0.5 * t - 0.18 * t * t ) + vec3( 0.0, L * ( 0.18 * t - 1.05 * t * t ), 0.0 );
    float k = iTuft.x * iTuft.x;
    p = mix( p, hang, k );
    float d = ( iTuft.x - k ) * t * t * L;
    p.xz += o * d * 0.5;
    p.y -= d * 0.6;
    float ph = iTuft.y * 6.2832 + tuft.y * 2.0;
    float s = sin( uTime * uW * 2.0 + ph ) * 0.6 + sin( uTime * uW * 5.0 + ph * 1.7 ) * 0.3 + sin( uTime * uW * 11.0 + ph * 3.1 ) * 0.1;
    p.x += s * uWind * t * t;
    p.z += 0.5 * s * uWind * t * t * cos( ph );
    return p;
  }
`;
// Lambert with a light-through-the-blade term (the sun behind the grass) and a forward lobe (looking towards the sun)
const TUFT_LIGHT = /* glsl */`
  varying vec3 vViewPosition;
  struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
  float tuftAO = 1.0;
  uniform float uTrans;
  varying vec3 vTuftCol; varying float vTuftT;
  void RE_Direct_Tuft( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    float ndl = dot( geometryNormal, directLight.direction );
    vec3 irr = directLight.color * max( 0.0, ( ndl + 0.15 ) / 1.15 ) * tuftAO;
    reflectedLight.directDiffuse += irr * BRDF_Lambert( material.diffuseColor );
    // thin blades let light through; only the thin upper part of the blade glows (a rim along the tips),
    // and mostly when looking towards the sun
    float fwd = pow( max( 0.0, dot( geometryViewDir, - directLight.direction ) ), 1.5 );
    vec3 tc = material.diffuseColor * vec3( 1.1, 1.0, 0.8 );
    float tip = smoothstep( 0.45, 1.0, vTuftT );
    reflectedLight.directDiffuse += directLight.color * tc * uTrans * ( 0.15 + 1.2 * fwd ) * tip * tip * tuftAO * RECIPROCAL_PI;
  }
  void RE_IndirectDiffuse_Tuft( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ) * tuftAO;
  }
  #define RE_Direct RE_Direct_Tuft
  #define RE_IndirectDiffuse RE_IndirectDiffuse_Tuft
`;

function tuftMaterial(stage, { loop, wind, trans }) {
  const U = { uTime: stage.time, uW: { value: TAU / loop }, uWind: { value: wind }, uTrans: { value: trans } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'rv-tuft';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${TUFT_VERT}`)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        transformed = tuftBend( transformed );
        vTuftT = tuft.x;
        vTuftCol = mix( iRoot, iTip, smoothstep( 0.0, 0.85, tuft.x ) ) * ( 0.8 + 0.4 * tuft.y );`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', TUFT_LIGHT)
      .replace('#include <map_fragment>', /* glsl */`
        diffuseColor.rgb = vTuftCol;
        tuftAO = mix( 0.3, 1.0, smoothstep( 0.0, 0.6, vTuftT ) );`)
      // both faces of a blade use the same normal (the blade normal is already half way to "up")
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );');
  };
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.customProgramCacheKey = () => 'rv-tuft-depth';
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${TUFT_VERT}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = tuftBend( transformed );');
  };
  return { m, depth, U };
}

/** 在一串点上撒草丛（见文件开头的接口说明）。 */
export function grassTufts(stage, points, opts = {}) {
  const o = { h: 0.6, droop: 0.15, dry: 0.8, per: [1, 3], spread: 0.35, blades: 14, segs: 3, variants: 3, width: 0.035, seed: 1, comb: 0.35, loop: 12, wind: 0.05, trans: 1, palette: TUFT_PALETTE, shadow: true, cull: null, ...opts };
  const R = rng(o.seed * 13 + 1), list = [];
  for (const pt of points) {
    const n = o.per[0] + Math.floor(R() * (o.per[1] - o.per[0] + 1)), h0 = pt.h ?? o.h;
    for (let c = 0; c < n; c++) {
      // 主丛在点上；旁边的小丛矮一些
      const a = R() * TAU, r = c === 0 ? 0 : h0 * o.spread * (0.4 + 0.6 * R()), hk = c === 0 ? 1 : 0.45 + 0.4 * R();
      const p = [pt.p[0] + Math.cos(a) * r, pt.p[1], pt.p[2] + Math.sin(a) * r];
      if (c > 0 && o.cull && o.cull(p[0], p[1], p[2])) continue;
      list.push({ ...pt, p, h: h0 * hk * (0.85 + 0.3 * R()), yaw: R() * TAU, v: Math.floor(R() * o.variants), ph: R(), kk: 0.6 + 0.6 * R() });
    }
  }
  const geos = [];
  for (let v = 0; v < o.variants; v++) geos.push(tuftGeometry({ blades: o.blades, segs: o.segs, seed: o.seed * 31 + v, width: o.width }));
  // 各种丛形并成一个几何体，按丛形分组画（每组一个 InstancedMesh）
  const { m, depth } = tuftMaterial(stage, o);
  const g = new THREE.Group(); g.name = 'tufts';
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3();
  let tris = 0;
  for (let v = 0; v < o.variants; v++) {
    const mine = list.filter((t) => t.v === v);
    if (!mine.length) continue;
    const geo = geos[v].clone(), n = mine.length;
    const iT = new Float32Array(n * 4), iR = new Float32Array(n * 3), iP = new Float32Array(n * 3);
    const mesh = new THREE.InstancedMesh(geo, m, n);
    mine.forEach((t, i) => {
      const up = t.up ? U.set(...t.up).normalize() : U.copy(Y);
      q.setFromUnitVectors(Y, up); qy.setFromAxisAngle(Y, t.yaw); q.multiply(qy);
      const w = t.w ?? 1;
      M.compose(P.set(...t.p), q, S.set(t.h * w, t.h, t.h * w)); mesh.setMatrixAt(i, M);
      // 垂向（世界的水平方向）换到这一丛自己的局部坐标里
      // 没给垂向的丛也有一个自己的倒向（整丛的叶往同一边梳），只是弱一些（comb）
      const wo = t.out ? t.out : [Math.cos(t.ph * TAU) * o.comb, Math.sin(t.ph * TAU) * o.comb], c = Math.cos(t.yaw), s = Math.sin(t.yaw);
      const ox = wo[0] * c - wo[1] * s, oz = wo[0] * s + wo[1] * c;
      iT.set([t.droop ?? o.droop, t.ph, ox, oz], i * 4);
      const dry = t.dry ?? o.dry, pd = o.palette.dry, pg = o.palette.green, k = (t.k ?? 1) * t.kk;
      const root = t.root || pd[0].map((c, j) => (c * dry + pg[0][j] * (1 - dry)) * k), tip = t.tip || pd[1].map((c, j) => (c * dry + pg[1][j] * (1 - dry)) * k);
      iR.set(root, i * 3); iP.set(tip, i * 3);
    });
    geo.setAttribute('iTuft', new THREE.InstancedBufferAttribute(iT, 4));
    geo.setAttribute('iRoot', new THREE.InstancedBufferAttribute(iR, 3));
    geo.setAttribute('iTip', new THREE.InstancedBufferAttribute(iP, 3));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = o.shadow; mesh.receiveShadow = true; mesh.customDepthMaterial = depth; mesh.frustumCulled = false;
    g.add(mesh);
    tris += n * geo.index.count / 3;
  }
  for (const geo of geos) geo.dispose();
  g.userData.count = list.length; g.userData.tris = tris;
  return g;
}

/** 矮灌木（见文件开头的接口说明）。 */
export function shrubs(stage, points, opts = {}) {
  const o = { seed: 1, loop: 12, wind: 0.02, trans: 0.8, kinds: 2, tile: 'leaf', per: 9, size: [0.2, 0.32], eye: null, trunk: false, ...opts };
  const sp = sprayAtlas(stage.renderer), R = rng(o.seed * 17 + 5);
  const protos = [];
  for (let i = 0; i < o.kinds; i++) {
    const spec = cloudBushSpec(1.0, o.seed * 10 + i + 20, o.tile);
    spec.leaf = { ...spec.leaf, per: o.per, size: o.size, shell: 0.55 };
    protos.push(growTree(spec));
  }
  const cards = [], mats = protos.map(() => []);
  for (const pt of points) {
    const k = Math.floor(R() * protos.length), pr = protos[k], h = pt.h ?? 0.8;
    mats[k].push(placeTree(pr, { x: pt.p[0], y: pt.p[1] - 0.05, z: pt.p[2], s: h / pr.height, rot: pt.rot ?? R() * TAU, tint: pt.tint, tint2: pt.tint2 || pt.tint, phase: R() }, cards));
  }
  const g = new THREE.Group(); g.name = 'shrubs';
  const bark = barkMaterial(stage, { loop: o.loop, wind: o.wind });
  protos.forEach((p, i) => {
    if (!o.trunk || !mats[i].length) return;   // 枝干藏在叶团里看不见：缺省不画（每株省约 470 个三角形）
    const im = new THREE.InstancedMesh(p.geo, bark, mats[i].length);
    mats[i].forEach((mm, j) => im.setMatrixAt(j, mm)); im.instanceMatrix.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  });
  const lc = leafCards(stage, sp, cards, { eye: o.eye, loop: o.loop, wind: o.wind, trans: o.trans, puff: 0.7 });
  g.add(lc);
  g.userData.count = points.length; g.userData.cards = cards.length;
  return g;
}
