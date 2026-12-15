// 霍比屯的草木：草（草场的短草、高草丛、芦苇、野花的茎）、树（橡树、高树、果树、山楂、柳树、杨树、松树）、
// 灌木与成片的灌丛、田间树篱、杂草（酸模、蕨、毛地黄、峨参、蓟）、花。
//
// 树：先长枝干骨架（主干 → 主枝 → 逐级分叉，每一级变细变短、略带弯曲和向上的趋势），叶子成簇地长在枝梢和末级枝条上，
//     簇与簇之间留着空隙，看得见枝干和天；没有实心的"底球"。叶簇是带透明的小卡片（贴图集的一格是一根带叶的小枝），
//     卡片的光照法线取"从叶簇中心向外"和"从树冠中心向外"的混合，所以每一簇有自己的明暗，整棵树又有大的明暗。
// 草：每个实例是三片叶子的一丛，顶点着色器里随风摆、离镜头越远叶片越宽（数量按距离减少，覆盖不变）。
//     高草丛、芦苇、野花的茎也是这种实例，只是更高、更直或更细（实例参数里带一个"种类"）。
// 长在哪：路边、栅栏和石墙脚下、陡坡、水边、没人管的荒草斑块长高草和杂草；放羊的草场啃得很短、什么都不长。
// 一切位置由固定种子决定；风是时间的函数。
import * as THREE from 'three';
import { Kit, T, rng, makeNoise, clamp, lerp, smooth, TAU, cylG, sphG, barkTex, foliageAtlas, CELLS, weather } from './kit.js';
import { WATER_Y, POND, pondRho, SIZE } from './land.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
/** 双面材质默认会把背面的法线翻过来；草叶和叶卡片的法线是我们指定的，不要翻。 */
const noFlip = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;'); };
const lerpCol = (a, b, t) => { const c = new THREE.Color(a).lerp(new THREE.Color(b), t); return [c.r, c.g, c.b]; };
const hexRGB = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/** 额外的草丛（高草、芦苇、花茎）：每个 10 个数 —— x y z 偏航 高 倾 种类+随机 r g b。种类：0 草，1 芦苇（直、硬），2 茎（细、只有一根）。 */
export class Tufts {
  constructor() { this.a = []; }
  add(x, y, z, h, lean, col, kind, r) { this.a.push(x, y, z, r() * TAU, h, lean, kind + r() * 0.999, col[0], col[1], col[2]); }
}

// ------------------------------------------------------------------ 哪里长什么
export function makeZones(land, plan) {
  const gy = land.groundY, n = 240, grid = new Uint8Array(n * n), nP = makeNoise(77), be = land.holes[0];
  const mark = (pts, rad) => { for (let s = 0; s < pts.length - 1; s++) { const a = pts[s], b = pts[s + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l)); for (let k = 0; k <= m; k++) { const x = a[0] + (b[0] - a[0]) * k / m, z = a[1] + (b[1] - a[1]) * k / m; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = Math.floor((x + 240 + di * rad) / 2), j = Math.floor((z + 240 + dj * rad) / 2); if (i >= 0 && j >= 0 && i < n && j < n) grid[j * n + i] = 1; } } } };
  for (const p of [...plan.rails, ...plan.walls, ...plan.wattles]) mark(p, 1.2);
  const line = (x, z) => { const i = Math.floor((x + 240) / 2), j = Math.floor((z + 240) / 2); return i >= 0 && j >= 0 && i < n && j < n && grid[j * n + i] === 1; };
  const slope = (x, z) => Math.hypot(gy(x + 1.5, z) - gy(x - 1.5, z), gy(x, z + 1.5) - gy(x, z - 1.5)) / 3;
  const patch = (x, z) => nP.fbm(x / 30 + 3, z / 30 + 8, 3);
  const bank = (x, z) => { const dx = x - be.x, dz = z - be.z, a = dx * be.fx + dz * be.fz, b = Math.abs(dx * be.rx + dz * be.rz); return a > be.front + 0.4 && a < be.front + 5.4 && b < 11; };
  const nearHole = (x, z, d) => land.holes.some((h) => Math.hypot(h.x - x, h.z - z) < d + h.W / 2);
  /** 那一点有多"荒"（0..1），以及是哪一类地方。 */
  const rough = (x, z, out) => {
    out.verge = out.line = out.shore = out.steep = false; let v = 0;
    if (land.wearAt(x, z) > 0.05) return 0;
    const sdf = land.pathSdf(x, z); if (sdf > 0.46) return 0;
    if (sdf > 0.1) { out.verge = true; v = 0.62; }
    if (line(x, z)) { out.line = true; v = Math.max(v, 0.9); }
    const sl = slope(x, z); if (sl > 0.4) { out.steep = true; v = Math.max(v, Math.min(0.85, (sl - 0.4) * 3.5 + 0.2)); }
    const rho = pondRho(x, z); if (rho > 0.9 && rho < 1.3) { out.shore = true; v = Math.max(v, 0.8); }
    const p = patch(x, z); if (p > 0.56) v = Math.max(v, Math.min(0.8, (p - 0.56) * 5) * (0.4 + 0.6 * land.meadow(x, z)));
    if (bank(x, z)) v = Math.max(v, 0.9);
    return v * (1 - land.grazed(x, z));
  };
  const clear = (x, z, d = 7) => !(x>-30 && x<4 && z>-55 && z<-46) && land.pathSdf(x, z) < 0.22 && pondRho(x, z) > 1.3 && land.grazed(x, z) < 0.05 && !nearHole(x, z, d) && Math.hypot(x - 121, z - 122) > 17;   // 最后一项：图二的机位周围不自动种东西
  return { rough, clear, slope, line, patch, nearHole };
}

// ------------------------------------------------------------------ 草
const GRASS_SP = [0x55703a, 0x4a6640, 0x67703e, 0x3a5230, 0x5e7a34].map((h) => new THREE.Color(h));   // 嫩绿、蓝绿（羊茅）、橄榄、深绿、黄绿
const STRAW = new THREE.Color(0x958c58), YELLOWISH = new THREE.Color(0x76803a), BLUISH = new THREE.Color(0x3f5a44);
/** 草叶几何：nb 片，每片沿高度分 levels 段、最后收成尖。x = ±1 是左右边（宽度在着色器里按种类定），y = 高度比例，z = 第几片。 */
export function bladeGeo(nb, levels) {
  const P = [], I = [], L = levels.length;
  for (let b = 0; b < nb; b++) {
    const o = P.length / 3;
    for (let i = 0; i < L - 1; i++) P.push(-1, levels[i], b, 1, levels[i], b);
    P.push(0, 1, b);
    for (let i = 0; i < L - 2; i++) { const a = o + 2 * i; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const a = o + 2 * (L - 2); I.push(a, a + 1, a + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));   // 没有法线属性的话 three 会改用平面着色
  return g;
}
/**
 * 草的材质（所有草丛共用）。每个实例：aPos 根的位置，aParm = (偏航, 高, 倾, 种类 + 随机数)，aCol 颜色。
 * 种类：0 草，1 芦苇（直、硬），2 花茎（细、只有一根），3 抽穗的草（两根带穗的秆 + 一片叶），4 宽叶的草（叶宽、弯得厉害）。
 */
/**
 * 草共用的几个 uniform（两层草、所有页面共用）：
 *   uNear  近处的细密草（turf.js）接管的距离带 (r0, r1)：粗草在这条带里按每丛的随机数逐渐消失、细草逐渐出现；(0, 0) = 没有细草层
 *   uSunDir、uGlow  逆光时草叶透光的亮度（看向太阳那一侧的草叶边发亮；0 = 关）
 */
export const GRASS_U = { uNear: { value: new THREE.Vector2(0, 0) }, uSunDir: { value: new V3(0, 1, 0) }, uGlow: { value: 0 } };
/** opts.turf = true：细密草层的材质（叶片窄、在 uNear 带以外消失）；width 叶宽（米），widen = [从多远开始变宽, 到多远变宽完, 最多宽几倍]。 */
export function grassMaterial(uTime, { mask, turf = false, width = 0.048, widen = [14, 170, 2.6] } = {}) {
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
  mat.customProgramCacheKey = () => 'grass' + (turf ? 'T' : 'C') + width + widen.join(',');
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uMeadow = mask; Object.assign(sh.uniforms, GRASS_U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      ${turf ? '#define TURF' : ''}
      #define BLADE_W ${f(width)}
      #define WIDEN_A ${f(widen[0])}
      #define WIDEN_B ${f(widen[1])}
      #define WIDEN_K ${f(widen[2])}
      uniform sampler2D uMeadow; attribute vec3 aPos; attribute vec4 aParm; attribute vec3 aCol; uniform float uTime; uniform vec2 uNear; uniform vec3 uSunDir; uniform float uGlow; varying vec3 vTint; varying float vGlow;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `
        float bid = position.z, tt = position.y, sx = position.x, kind = floor(aParm.w), rnd = fract(aParm.w);
        float yaw = aParm.x + bid * 2.3 + rnd * 6.0;
        float bh = aParm.y * (1.0 - 0.16 * bid) * (0.82 + 0.36 * fract(rnd * 5.0 + bid * 0.31));
        float lean = aParm.z * (0.7 + 0.5 * fract(rnd * 7.0 + bid * 0.37));
        float dCam = distance(cameraPosition, aPos);
        float wide = BLADE_W * (1.0 + smoothstep(WIDEN_A, WIDEN_B, dCam) * WIDEN_K) * (0.7 + 0.8 * min(bh, 0.6));
        float cut = mix(uNear.x, uNear.y, fract(rnd * 17.0 + 0.3));   // 两层草交接的地方，每丛在哪个距离换层
        #ifdef TURF
          bool gone = dCam > cut;
        #else
          bool gone = uNear.y > 0.0 && dCam < cut;
        #endif
        float hw = 0.5 * (1.0 - 0.45 * tt), stiff = 1.0, headAmt = 0.0;
        vec3 headCol = vec3(0.0);
        if (kind > 4.5) { hw = .142*(1.0-.68*tt); stiff=.52; }
        else if (kind > 3.5) { hw = 0.95 * (1.0 - 0.5 * tt); bh *= 0.85; lean = lean * 1.5 + 0.3; }
        else if (kind > 2.5) {
          if (bid < 1.5) { hw = tt < 0.62 ? 0.09 : (tt < 0.9 ? 0.6 : 0.0); bh *= 1.22; stiff = 0.5; lean *= 0.5; headAmt = smoothstep(0.58, 0.66, tt); headCol = mix(aCol * 0.95, vec3(0.24, 0.205, 0.11), fract(rnd * 11.0) < 0.25 ? 0.75 : 0.25); }   // 穗多半还是绿的，四分之一已经发黄
          else bh *= 0.55;
        }
        else if (kind > 1.5) { hw = bid < 0.5 ? 0.14 : 0.0; stiff = 0.12; }
        else if (kind > 0.5) { hw = 0.36; stiff = 0.35; }
        lean = min(lean, 1.35);
        float gust = sin(uTime * 1.6 + aPos.x * 0.21 + aPos.z * 0.17) * 0.6 + sin(uTime * 2.9 + aPos.x * 0.53 - aPos.z * 0.41 + rnd * 6.28) * 0.4;
        float bend = (lean + gust * 0.13 * stiff) * tt * tt * bh;
        vec2 dir = vec2(sin(yaw), cos(yaw)), sd = vec2(dir.y, -dir.x);
        float taper = sx * hw * wide;
        vec3 transformed = aPos + vec3(sd.x * taper + dir.x * bend, tt * bh * (1.0 - 0.3 * lean * lean * tt), sd.y * taper + dir.y * bend);
        transformed.xz += vec2(sin(bid * 2.1 + rnd * 40.0), cos(bid * 1.7 + rnd * 23.0)) * BLADE_W * 1.35 * bid;
        if (gone && kind < 0.5) transformed = aPos;   // 退化成一个点：不画
        vGlow = uGlow * (0.28 + 0.68 * max(dot(normalize(aPos - cameraPosition), uSunDir), 0.0)) * tt * tt;
        float dry = (kind < 0.5 || kind > 3.5) && fract(rnd * 3.0) < 0.1 ? smoothstep(0.6, 1.0, tt) * smoothstep(0.25, 0.65, bh) * 0.6 : 0.0;   // 只有一成的草丛叶尖发黄
        vec3 body = mix(aCol * mix(0.48, 1.21, tt), vec3(0.27, 0.25, 0.12), dry);
        float shade = textureLod(uMeadow,aPos.xz/${SIZE.toFixed(1)}+.5,0.).a;
        float distant=smoothstep(45.,160.,dCam);
        vTint = mix(body, headCol, headAmt) * (0.86 + 0.28 * fract(rnd * 13.0)) * shade;
        vGlow *= 1.-.72*distant;
        // 小丘西侧的低草顺着坡面受光，草茎在山脊上透出暖色。
        float ridge=1.-smoothstep(7.,23.,length(aPos.xz-vec2(-42.,-65.)));
        vTint *= 1.+ridge*.54;
        vGlow += ridge*tt*.6;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying float vGlow;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vTint;')
      .replace('#include <opaque_fragment>', 'outgoingLight += reflectedLight.directDiffuse * vec3(1.22,1.0,0.63) * vGlow;   // 透光：只在晒着太阳的叶片上（阴影里的 directDiffuse 是 0）\n#include <opaque_fragment>');
    noFlip(sh);
  };
  return mat;
}
/**
 * 地上一丛草长什么样（粗草层 buildGrass 和近处的细密草层 turf.js 共用）：sample(x, z, r, out) 用随机数 r 填 out，
 * 返回那一点的坡度；那一点不长草时返回 −1。out = { y, yaw, h, lean, kr（种类 + 随机数）, c: [r, g, b] }。
 */
export function makeTuftSampler(land) {
  const be = land.holes[0], nH = makeNoise(611), nS = makeNoise(612), nY = makeNoise(613), sc = new THREE.Color(), gc = new THREE.Color();
  const bank = (x, z) => { const dx = x - be.x, dz = z - be.z, a = dx * be.fx + dz * be.fz, b = Math.abs(dx * be.rx + dz * be.rz); return a > be.front + 0.4 && a < be.front + 5.4 && b < 11; };
  const sample = (x, z, r, out) => {
    const y = land.groundY(x, z); if (y < WATER_Y + 0.05) return -1;
    const sdf = land.pathSdf(x, z); if (sdf > 0.46 && (sdf < 0.775 || z > 88 || z < -45)) return -1;
    const wear = land.wearAt(x, z); if (wear > 0.1 && r() < wear * 0.7) return -1;
    const m = land.meadow(x, z), hp = nH.fbm(x / 2.6, z / 2.6, 2), hq = nH.fbm(x / 9 + 40, z / 9 - 7, 3);
    let h = lerp(0.18, 0.67, smooth(0.3, 0.72, hq * 0.55 + hp * 0.5 + (m - 0.5) * 0.3 - 0.02)) * (0.72 + 0.56 * r());
    if (bank(x, z)) h *= 0.73;
    if (sdf > 0.2 && sdf <= 0.46) h *= 1.1; else if (sdf >= 0.775) h = 0.07 + r() * 0.08;
    if (pondRho(x, z) < 1.2) h *= 1.25;
    h *= (1 - 0.1 * land.grazed(x, z)) * (1 - 0.75 * wear);
    const s1 = nS.fbm(x / 3.1 + 9, z / 3.1, 2), s2 = nS.fbm(x / 7 - 3, z / 7 + 5, 2);
    const i = s1 < 0.42 ? 1 : s1 < 0.5 ? 2 : s1 < 0.6 ? 0 : s1 < 0.66 ? 4 : 3;
    sc.copy(GRASS_SP[i]).lerp(GRASS_SP[(i + 1) % 5], s2 * 0.5);
    land.grassColor(x, z, gc); sc.lerp(gc, 0.35);
    if (r() < 0.015 + 0.03 * smooth(0.6, 0.9, s2)) sc.lerp(STRAW, 0.35 + r() * 0.35);   // 极少的发黄草丛
    // 颜色的变化：几米大小的偏黄绿的斑块（晒得多、长得老）和偏蓝绿的斑块，再加每丛自己的一点偏差——真实的草地远看是花的，不是一种绿
    const yv = nY.fbm(x / 5.5 + 2, z / 5.5 - 4, 3), bv = nY.fbm(x / 13 - 6, z / 13 + 1, 2);
    sc.lerp(YELLOWISH, smooth(0.45, 0.8, yv) * 0.45).lerp(BLUISH, smooth(0.5, 0.85, bv) * 0.3);
    const v = 0.82 + r() * 0.34, hj = (r() - 0.5) * 0.12;
    out.y = y - 0.01; out.h = h; out.yaw = r() * TAU; out.lean = 0.1 + r() * 0.4 + h * 0.45; out.kr = r() * 0.999;
    out.c = [sc.r * v * (1 + hj), sc.g * v, sc.b * v * (1 - hj)];
    return Math.hypot(land.groundY(x + 0.5, z) - land.groundY(x - 0.5, z), land.groundY(x, z + 0.5) - land.groundY(x, z - 0.5));   // 坡度
  };
  sample.bank = bank;
  return sample;
}
/** 一批草丛的实例数据。 */
export class Batch {
  constructor(cap) { this.pos = new Float32Array(cap * 3); this.parm = new Float32Array(cap * 4); this.col = new Uint8Array(cap * 3); this.n = 0; this.cap = cap; this.y0 = 1e9; this.y1 = -1e9; }
  push(x, y, z, yaw, h, lean, kr, cr, cg, cb) {
    if (this.n >= this.cap) return; const n = this.n++;
    this.pos[n * 3] = x; this.pos[n * 3 + 1] = y; this.pos[n * 3 + 2] = z;
    this.parm[n * 4] = yaw; this.parm[n * 4 + 1] = h; this.parm[n * 4 + 2] = lean; this.parm[n * 4 + 3] = kr;
    this.col[n * 3] = Math.min(255, cr * 255); this.col[n * 3 + 1] = Math.min(255, cg * 255); this.col[n * 3 + 2] = Math.min(255, cb * 255);
    if (y < this.y0) this.y0 = y; if (y + h > this.y1) this.y1 = y + h;
  }
}

/**
 * 草。底下一层是满地的草丛（每丛四片叶）；上面一层是 tufts（flora 给的高草丛、抽穗的草、宽叶草、芦苇、花茎）和屋顶上的草，用分段更细的叶子。
 * 高矮：两层噪声（约 3 米和 10 米）叠出来，所以几步之外的两片草高矮就不一样；荒地、路边、塘边更高，门前踩过的地方矮。
 */
export function buildGrass(land, roof = [], tufts = null, { density = 16, radius = 205, center = [10, -5] } = {}) {
  const CH = 24, group = new THREE.Group(); group.name = 'grass';
  const mat = grassMaterial(land.uniforms.uTime,{mask:land.uniforms.uMask}), baseGeo = bladeGeo(5, [0, 0.5, 1]), richGeo = bladeGeo(3, [0, 0.3, 0.6, 0.8, 1]);
  const mk = (geo, B, cx, cz) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal);
    g.setAttribute('aPos', new THREE.InstancedBufferAttribute(B.pos.subarray(0, B.n * 3), 3)); g.setAttribute('aParm', new THREE.InstancedBufferAttribute(B.parm.subarray(0, B.n * 4), 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(B.col.subarray(0, B.n * 3), 3, true));
    g.instanceCount = B.n; g.boundingSphere = new THREE.Sphere(new V3(cx, (B.y0 + B.y1) / 2, cz), Math.hypot(CH * 0.71, (B.y1 - B.y0) / 2) + 1.5);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; group.add(m);
    return { m, g, n: B.n };
  };
  const r = rng(101), sc = new THREE.Color(), gc = new THREE.Color();
  const sample = makeTuftSampler(land), bank = sample.bank, T0 = {};
  const baseTuft = (x, z, B) => {
    const sl = sample(x, z, r, T0); if (sl < 0) return;
    B.push(x, T0.y, z, T0.yaw, T0.h, T0.lean, T0.kr, T0.c[0], T0.c[1], T0.c[2]);
    return sl;
  };
  // tufts 按块分好
  const buckets = new Map(), key = (i, j) => (i + 512) + (j + 512) * 4096;
  if (tufts) { const a = tufts.a; for (let k = 0; k < a.length; k += 10) { const kk = key(Math.floor(a[k] / CH), Math.floor(a[k + 2] / CH)); let b = buckets.get(kk); if (!b) buckets.set(kk, b = []); b.push(k); } }
  const per = Math.round(CH * CH * density), i0 = Math.floor((center[0] - radius) / CH), i1 = Math.ceil((center[0] + radius) / CH), j0 = Math.floor((center[1] - radius) / CH), j1 = Math.ceil((center[1] + radius) / CH);
  const chunks = []; let total = 0, totalRich = 0;
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const cx = (i + 0.5) * CH, cz = (j + 0.5) * CH;
    if (Math.hypot(cx - center[0], cz - center[1]) > radius + CH * 0.71) continue;
    const B = new Batch(Math.round(per * 2.2));
    for (let k = 0; k < per; k++) {
      const x = i * CH + r() * CH, z = j * CH + r() * CH; if (Math.hypot(x - center[0], z - center[1]) > radius) continue;
      const sl = baseTuft(x, z, B);
      if (sl > 0.3 && r() < (sl - 0.3) * 2.5) baseTuft(x + (r() - 0.5) * 0.5, z + (r() - 0.5) * 0.5, B);   // 陡坡上从侧面看得见草根之间的地，多种一些
      if (bank(x, z)) for (let q = 0; q < 2; q++) baseTuft(x + (r() - 0.5) * 0.6, z + (r() - 0.5) * 0.6, B);   // 袋底洞花园下面那道坡（图一的主体）再密一倍
    }
    const ex = buckets.get(key(i, j)) || [], R = new Batch(ex.length);
    for (const k of ex) { const a = tufts.a; R.push(a[k], a[k + 1], a[k + 2], a[k + 3], a[k + 4], a[k + 5], a[k + 6], a[k + 7], a[k + 8], a[k + 9]); }
    if (!B.n && !R.n) continue;
    const ch = { base: B.n ? mk(baseGeo, B, cx, cz) : null, rich: R.n ? mk(richGeo, R, cx, cz) : null, cx, cz, cy: (Math.min(B.y0, R.y0) + Math.max(B.y1, R.y1)) / 2 };
    total += B.n; totalRich += R.n; chunks.push(ch);
  }
  // 屋顶上的草：每个 (x, y, z, 高度倍数)。一直全量画
  const nr = roof.length / 4;
  if (nr) {
    const B = new Batch(nr);
    for (let k = 0; k < nr; k++) {
      const x = roof[k * 4], y = roof[k * 4 + 1], z = roof[k * 4 + 2], hm = roof[k * 4 + 3]; land.grassColor(x, z, gc); sc.copy(GRASS_SP[(r() * 5) | 0]).lerp(gc, 0.4); if (r() < 0.03) sc.lerp(STRAW, 0.4); const v = 0.8 + r() * 0.3;
      B.push(x, y, z, r() * TAU, 0.21 * hm, 0.45 + r() * 0.75, (r() < 0.08 ? 3 : 1) + r() * 0.999, sc.r * v, sc.g * v, sc.b * v);
    }
    const e = mk(richGeo, B, 0, 0); e.m.frustumCulled = false; totalRich += nr;
  }
  /** 按离镜头的远近定每块画多少丛。上面一层减得慢一些。 */
  const update = (t, eye) => {
    let drawn = 0;
    for (const ch of chunks) {
      const d = Math.hypot(eye.x - ch.cx, eye.y - ch.cy, eye.z - ch.cz) - 17;
      const f = d < 45 ? 1 : d < 110 ? 1 - 0.5 * (d - 45) / 65 : d < 230 ? 0.5 - 0.36 * (d - 110) / 120 : 0.14;
      if (ch.base) { ch.base.g.instanceCount = Math.max(1, (ch.base.n * f) | 0); drawn += ch.base.g.instanceCount; }
      if (ch.rich) { ch.rich.g.instanceCount = Math.max(1, (ch.rich.n * Math.min(1, f * 1.3)) | 0); drawn += ch.rich.g.instanceCount; }
    }
    update.drawn = drawn;
  };
  return { group, update, total, totalRich, chunks: chunks.length };
}

// ------------------------------------------------------------------ 叶片卡片
class Canopy {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.S = []; this.n = 0; }
  /** 一个四边形（a b c d 逆时针，uv 的 v 从 v0 到 v1），用贴图集的第 cell 格。 */
  quad(a, b, c, d, nx, ny, nz, col, sway, cell, v0 = 0, v1 = 1) {
    const q = CELLS[cell], ya = q[1] + (q[3] - q[1]) * v0, yb = q[1] + (q[3] - q[1]) * v1;
    this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    const cr = Math.min(255, col[0] * 255), cg = Math.min(255, col[1] * 255), cb = Math.min(255, col[2] * 255);
    for (let i = 0; i < 4; i++) { this.N.push(nx, ny, nz); this.C.push(cr, cg, cb); this.S.push(sway); }
    this.U.push(q[0], ya, q[2], ya, q[2], yb, q[0], yb); this.n++;
  }
  /** 一张朝向随机（略偏向光照法线）的卡片。 */
  /** 一张贴着表面的卡片：卡片平面垂直于 (nx, ny, nz)，在平面里随机转一个角度（爬藤的叶子用）。 */
  flat(cx, cy, cz, size, nx, ny, nz, col, sway, r, cell = 0) {
    let tx = nz, ty = 0, tz = -nx, l = Math.hypot(tx, tz); if (l < 0.1) { tx = 1; tz = 0; l = 1; } tx /= l; tz /= l;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    const a = r() * TAU, ca = Math.cos(a) * size / 2, sa = Math.sin(a) * size / 2;
    const ux = tx * ca + bx * sa, uy = ty * ca + by * sa, uz = tz * ca + bz * sa, vx = -tx * sa + bx * ca, vy = -ty * sa + by * ca, vz = -tz * sa + bz * ca;
    let lx = nx, ly = ny + 0.3, lz = nz; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
    this.quad([cx - ux - vx, cy - uy - vy, cz - uz - vz], [cx + ux - vx, cy + uy - vy, cz + uz - vz], [cx + ux + vx, cy + uy + vy, cz + uz + vz], [cx - ux + vx, cy - uy + vy, cz - uz + vz], lx, ly, lz, col, sway, cell);
  }
  card(cx, cy, cz, size, nx, ny, nz, col, sway, r, cell = 0) {
    let qx = r() * 2 - 1 + nx * 0.7, qy = r() * 2 - 1 + ny * 0.7, qz = r() * 2 - 1 + nz * 0.7, l = Math.hypot(qx, qy, qz) || 1; qx /= l; qy /= l; qz /= l;
    let tx = -qz, tz = qx; l = Math.hypot(tx, tz); if (l < 0.05) { tx = 1; tz = 0; l = 1; } tx /= l; tz /= l;
    const bx = qy * tz, by = qz * tx - qx * tz, bz = -qy * tx;
    const a = r() * TAU, ca = Math.cos(a) * size / 2, sa = Math.sin(a) * size / 2;
    const ux = tx * ca + bx * sa, uy = by * sa, uz = tz * ca + bz * sa, vx = -tx * sa + bx * ca, vy = by * ca, vz = -tz * sa + bz * ca;
    this.quad([cx - ux - vx, cy - uy - vy, cz - uz - vz], [cx + ux - vx, cy + uy - vy, cz + uz - vz], [cx + ux + vx, cy + uy + vy, cz + uz + vz], [cx - ux + vx, cy - uy + vy, cz - uz + vz], nx, ny, nz, col, sway, cell);
  }
  /** 一片从 base 伸出去的长叶（两段，先陡后缓地拱出去）：方位 az，起始仰角 t0、末段仰角 t1，长 len、宽 wid。 */
  strip(bx, by, bz, az, t0, t1, len, wid, col, sway, cell) {
    const ca = Math.cos(az), sa = Math.sin(az), sx = -sa * wid / 2, sz = ca * wid / 2, h = len / 2;
    const mx = bx + ca * Math.cos(t0) * h, my = by + Math.sin(t0) * h, mz = bz + sa * Math.cos(t0) * h, ex = mx + ca * Math.cos(t1) * h, ey = my + Math.sin(t1) * h, ez = mz + sa * Math.cos(t1) * h;
    const tm = (t0 + t1) / 2; let nx = -ca * Math.sin(tm), ny = Math.cos(tm) + 0.6, nz = -sa * Math.sin(tm); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.quad([bx - sx * 0.5, by, bz - sz * 0.5], [bx + sx * 0.5, by, bz + sz * 0.5], [mx + sx, my, mz + sz], [mx - sx, my, mz - sz], nx, ny, nz, col, sway * 0.4, cell, 0, 0.5);
    this.quad([mx - sx, my, mz - sz], [mx + sx, my, mz + sz], [ex + sx * 0.6, ey, ez + sz * 0.6], [ex - sx * 0.6, ey, ez - sz * 0.6], nx, ny, nz, col, sway, cell, 0.5, 1);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(), idx = new Uint32Array(this.n * 6);
    for (let i = 0; i < this.n; i++) { const o = i * 4; idx.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.C), 3, true)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.S, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.P = this.N = this.U = this.C = this.S = null;
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.name = 'foliage'; return m;
  }
}
const leafMat = (tex, uTime) => {
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += sin(uTime * 1.3 + position.x * 0.6 + position.y * 0.9) * 0.05 * sway;
        transformed.z += cos(uTime * 1.1 + position.z * 0.5 + position.y * 0.7) * 0.05 * sway;
        transformed.y += sin(uTime * 1.9 + position.x * 1.3 + position.z * 1.7) * 0.02 * sway;`);
    // far away the mip levels thin the leaves out; boost alpha with distance so crowns keep their coverage
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= 1.0 + smoothstep(25.0, 170.0, length(vViewPosition)) * 1.8;\n#include <alphatest_fragment>')
      // light coming through the leaves from behind
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * max(dot(-normal, directionalLights[0].direction), 0.0) * 0.075;\n#endif\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.14;');
    noFlip(sh);
  };
  return m;
};

// ------------------------------------------------------------------ 枝干
const _a = new V3(), _q = new THREE.Quaternion(), _u = new V3(), _v = new V3();
/** 一段枝干：从 a 到 b 的锥台。 */
function limb(kit, a, b, r0, r1, color, seg = 6) {
  _a.subVectors(b, a); const len = _a.length(); if (len < 0.01) return;
  _q.setFromUnitVectors(UP, _a.divideScalar(len));
  const g = cylG(r1, r0, len, seg, true), uv = g.attributes.uv, circ = Math.PI * (r0 + r1);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * len);   // uv 用米：树皮不随枝的粗细、长短拉伸
  kit.add('bark', g, new THREE.Matrix4().compose(a, _q, new V3(1, 1, 1)), color, { uv: 'keep', uvScale: 1 });
}
/** 把单位向量 d 朝方位 az 的方向偏转 ang 弧度。 */
function swing(d, ang, az) {
  _u.set(0, 1, 0).cross(d); if (_u.lengthSq() < 1e-4) _u.set(1, 0, 0); _u.normalize(); _v.crossVectors(d, _u);
  const s = Math.sin(ang), c = Math.cos(ang), ca = Math.cos(az) * s, sa = Math.sin(az) * s;
  return new V3(d.x * c + _u.x * ca + _v.x * sa, d.y * c + _u.y * ca + _v.y * sa, d.z * c + _u.z * ca + _v.z * sa).normalize();
}
/**
 * 逐级分叉的生长器。o：{ depth 分叉几级, split 每次分几枝（可带小数）, ang 分枝角 [小, 大], lenK 子枝长度比 [小, 大],
 * radK 侧枝粗细比, up 向上的趋势, bark, minR, lop 朝这个方向的枝多半不长（偏冠） }。枝梢记在 tips 里。
 */
function brancher(F, o, r, tips) {
  const branch = (p, d, len, rad, depth) => {
    const seg = depth <= 1 ? 7 : depth <= 2 ? 5 : 4, mid = p.clone().addScaledVector(d, len * 0.5);
    const d2 = swing(d, 0.08 + r() * 0.24, r() * TAU); d2.y += o.up * (0.5 + r()); d2.normalize();
    const end = mid.clone().addScaledVector(d2, len * 0.5);
    limb(F.kit, p, mid, rad, rad * 0.88, o.bark, seg); limb(F.kit, mid, end, rad * 0.88, rad * 0.74, o.bark, seg);
    if (depth >= o.depth || rad * 0.74 < o.minR) { tips.push({ p: end, d: d2, k: 1 }); return; }
    if (depth >= o.depth - 1) tips.push({ p: mid, d: d2, k: 0.7 }); else if (depth >= o.depth - 2) tips.push({ p: end, d: d2, k: 0.6 });
    const n = Math.floor(o.split) + (r() < o.split % 1 ? 1 : 0), az0 = r() * TAU;
    for (let k = 0; k < n; k++) {
      const lead = k === 0, cd = swing(d2, lead ? o.ang[0] * (0.25 + r() * 0.5) : lerp(o.ang[0], o.ang[1], r()), az0 + k * TAU / n + (r() - 0.5) * 0.9);
      if (o.lop && !lead && cd.x * o.lop[0] + cd.z * o.lop[1] > 0.3 && r() < 0.7) continue;
      branch(end, cd, len * lerp(o.lenK[0], o.lenK[1], r()) * (lead ? 1 : 0.88), rad * 0.74 * (lead ? 0.86 : o.radK), depth + 1);
    }
  };
  return branch;
}
/** 一簇叶子：在一个扁椭球里撒卡片。cc / cr 是整个树冠的中心和半径（定大的明暗和里面的暗）。 */
function cluster(F, c, R, flat, n, size, col, r, cc, cr, { cell = 0, sway = 1, ground = 0, tone = 1, dots = null } = {}) {
  for (let i = 0; i < n; i++) {
    let x, y, z, l2; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; l2 = x * x + y * y + z * z; } while (l2 > 1 || l2 < 0.02);
    const l = Math.sqrt(l2), k = 0.3 + 0.7 * Math.sqrt(l), px = c.x + x / l * R * k, py = c.y + y / l * R * flat * k, pz = c.z + z / l * R * k;
    let gx = px - cc.x, gy = py - cc.y, gz = pz - cc.z; const gl = Math.hypot(gx, gy, gz) || 1;
    let nx = x / l * 0.6 + gx / gl * 0.45, ny = y / l * 0.6 + gy / gl * 0.45 + 0.35, nz = z / l * 0.6 + gz / gl * 0.45; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const f = tone * (0.86 + 0.5 * (0.5 + 0.5 * y / l)) * (0.86 + 0.28 * r()), warm = r() * 0.16;
    F.can.card(px, py, pz, size * (0.75 + 0.55 * r()), nx, ny, nz, [col[0] * f * (1 + warm), col[1] * f, col[2] * f * (1 - warm)], sway * clamp((py - ground) / 9, 0.08, 1), r, cell);
    if (dots && r() < dots.p) F.dot(px + nx * size * 0.3, py + ny * size * 0.3, pz + nz * size * 0.3, dots.s * (0.8 + 0.5 * r()), 0.7, dots.col);
  }
}

// ------------------------------------------------------------------ 树
const SP = {
  oak: { aspect: 1.15, trunk: [0.2, 0.3], girth: 0.036, limbs: [4, 6], limbAng: [0.8, 1.35], split: 2.4, ang: [0.4, 0.85], lenK: [0.66, 0.8], radK: 0.66, depth: 4, up: 0.07, leafR: 0.105, leafN: 34, card: 0.058, flat: 0.72, colA: 0x45682c, colB: 0x5e8034, bark: 0xb8a890 },
  tall: { aspect: 0.6, trunk: [0.3, 0.42], girth: 0.024, limbs: [3, 5], limbAng: [0.35, 0.7], split: 2.3, ang: [0.3, 0.6], lenK: [0.68, 0.82], radK: 0.62, depth: 4, up: 0.14, leafR: 0.082, leafN: 28, card: 0.048, flat: 0.8, colA: 0x4f7232, colB: 0x688a3c, bark: 0xc8c0b0 },
  fruit: { aspect: 0.95, trunk: [0.28, 0.4], girth: 0.03, limbs: [3, 4], limbAng: [0.6, 1.1], split: 2.3, ang: [0.45, 0.9], lenK: [0.66, 0.8], radK: 0.66, depth: 3, up: 0.05, leafR: 0.15, leafN: 26, card: 0.09, flat: 0.75, colA: 0x527a30, colB: 0x6a9038, bark: 0xb0a088 },
  hawthorn: { aspect: 1.05, trunk: [0.2, 0.3], girth: 0.034, limbs: [3, 5], limbAng: [0.7, 1.3], split: 2.5, ang: [0.5, 1.0], lenK: [0.64, 0.78], radK: 0.68, depth: 3, up: 0.0, leafR: 0.14, leafN: 26, card: 0.08, flat: 0.7, colA: 0x3a5a28, colB: 0x4f7030, bark: 0x9a8a78 },
  willow: { aspect: 1.1, trunk: [0.22, 0.3], girth: 0.04, limbs: [4, 6], limbAng: [0.6, 1.1], split: 2.3, ang: [0.4, 0.8], lenK: [0.68, 0.82], radK: 0.64, depth: 3, up: 0.02, leafR: 0.09, leafN: 14, card: 0.055, flat: 0.8, colA: 0x6a8a40, colB: 0x84a050, bark: 0xa89878, droop: true },
};
function makeTree(F, s, r) {
  const sp = SP[s.kind] || SP.oak, x = s.x, z = s.z, y0 = F.gy(x, z) - 0.3, h = s.h, spread = s.spread || h * sp.aspect, S = Math.max(h, spread * 0.85), lod = s.lod || 0;
  const col = lerpCol(sp.colA, sp.colB, r()), th = h * (s.trunk || lerp(sp.trunk[0], sp.trunk[1], r())), R0 = S * sp.girth;
  const lean = new V3((r() - 0.5) * 0.18, 1, (r() - 0.5) * 0.18).normalize(), base = new V3(x, y0, z), flare = base.clone().addScaledVector(lean, th * 0.2), top = base.clone().addScaledVector(lean, th);
  limb(F.kit, base, flare, R0 * 1.65, R0 * 1.05, sp.bark, 9); limb(F.kit, flare, top, R0 * 1.05, R0 * 0.86, sp.bark, 8);
  const crownR = Math.max(spread / 2, (h - th) / 2), cc = new V3(x, y0 + th + (h - th) * 0.5, z), tips = [];
  const lop = r() < 0.35 ? (() => { const a = r() * TAU; return [Math.cos(a), Math.sin(a)]; })() : null;
  const B = brancher(F, { depth: sp.depth - lod, split: sp.split, ang: sp.ang, lenK: sp.lenK, radK: sp.radK, up: sp.up, bark: sp.bark, minR: 0.012, lop }, r, tips);
  const nl = sp.limbs[0] + ((r() * (sp.limbs[1] - sp.limbs[0] + 1)) | 0), az0 = r() * TAU, len0 = (spread / 2) / 2.05;
  for (let i = 0; i < nl; i++) B(top, swing(lean, lerp(sp.limbAng[0], sp.limbAng[1], r()), az0 + i * TAU / nl + (r() - 0.5) * 0.7), len0 * (0.85 + r() * 0.35), R0 * 0.86 * sp.radK * (0.85 + r() * 0.3), 1);
  B(top, swing(lean, 0.05 + r() * 0.2, r() * TAU), (h - th) / 2.25, R0 * 0.62, 1);
  const leafR = S * sp.leafR * (lod ? 1.35 : 1), size = clamp(S * sp.card, 0.36, 0.82) * (lod ? 1.3 : 1), nCards = Math.round(sp.leafN * (s.dens || 1) * (lod ? 0.8 : 1));
  const dots = s.blossom ? { p: 0.3, s: 0.04, col: r() > 0.5 ? 0xf7eef0 : 0xf2b8c8 } : null;
  for (const t of tips) {
    const R = leafR * t.k * (0.8 + r() * 0.45), c = t.p.clone().addScaledVector(t.d, R * 0.35);
    const ao = 0.62 + 0.4 * clamp(c.distanceTo(cc) / crownR) + 0.1 * clamp((c.y - cc.y) / crownR, -1, 1);
    if (sp.droop) {   // 柳树：枝梢垂下几缕细长的叶帘
      for (let k = 0; k < 5; k++) {
        const sx = c.x + (r() - 0.5) * R * 1.6, sz = c.z + (r() - 0.5) * R * 1.6, L = h * (0.16 + r() * 0.2), ox = sx - x, oz = sz - z, ol = Math.hypot(ox, oz) || 1, tone = ao * (0.85 + 0.3 * r());
        for (let d = 0; d < L; d += 0.34) { const py = c.y - d, sw = d * 0.03; if (py < y0 + 0.9) break; const f = tone * (1 - 0.25 * d / L); F.can.card(sx + ox / ol * sw + (r() - 0.5) * 0.15, py, sz + oz / ol * sw + (r() - 0.5) * 0.15, size * (0.8 + 0.4 * r()), ox / ol * 0.7, 0.6, oz / ol * 0.7, [col[0] * f, col[1] * f, col[2] * f], clamp(0.5 + d / L, 0, 1.5), r, 0); }
      }
    }
    cluster(F, c, R, sp.flat, Math.round(nCards * t.k), size, col, r, cc, crownR, { ground: y0, tone: ao * (0.86 + 0.28 * r()), dots });
  }
  F.treeAt.push([x, z, spread / 2]);
}
function makePine(F, s, r) {
  const h = s.h, x = s.x, z = s.z, y0 = F.gy(x, z) - 0.3, R0 = h * 0.021, bark = 0xb08a6c, col = lerpCol(0x2c5230, 0x3f6a40, r()), lod = s.lod || 0;
  const pts = [new V3(x, y0, z)], lx = (r() - 0.5) * 0.12, lz = (r() - 0.5) * 0.12;
  for (let i = 1; i <= 4; i++) pts.push(new V3(x + lx * h * i / 4 + (r() - 0.5) * 0.3, y0 + h * i / 4, z + lz * h * i / 4 + (r() - 0.5) * 0.3));
  for (let i = 0; i < 4; i++) limb(F.kit, pts[i], pts[i + 1], R0 * (1.4 - i * 0.32) + 0.03, R0 * (1.4 - (i + 1) * 0.32) + 0.03, bark, 8);
  const at = (f) => { const u = clamp(f) * 4, i = Math.min(3, u | 0); return new V3().lerpVectors(pts[i], pts[i + 1], u - i); };
  const tips = [], cc = at(0.72), cr = h * 0.27;
  const B = brancher(F, { depth: Math.max(1, 2 - lod), split: 2.3, ang: [0.35, 0.8], lenK: [0.55, 0.72], radK: 0.6, up: 0.1, bark, minR: 0.012 }, r, tips);
  const nw = 7 + ((r() * 4) | 0);
  for (let w = 0; w < nw; w++) {
    const f = 0.4 + 0.56 * w / (nw - 1), p = at(f), nb = 2 + ((r() * 2.4) | 0), az0 = r() * TAU;
    for (let k = 0; k < nb; k++) { if (r() < 0.14) continue; B(p, swing(UP, 1.2 + r() * 0.42, az0 + k * TAU / nb + (r() - 0.5) * 0.8), h * 0.115 * (1 - 0.74 * (f - 0.4) / 0.56) * (0.55 + 0.7 * r()) + 0.45, R0 * 0.42 * (1 - 0.5 * f) + 0.02, 1); }
  }
  for (let k = 0; k < 3; k++) { const p = at(0.16 + r() * 0.22); limb(F.kit, p, p.clone().addScaledVector(swing(UP, 1.25 + r() * 0.3, r() * TAU), 0.5 + r() * 1.0), R0 * 0.26, 0.02, bark, 4); }   // 下面几根枯枝
  tips.push({ p: at(1), d: UP, k: 0.8 });
  for (const t of tips) { const R = h * 0.075 * t.k * (0.8 + r() * 0.5), c = t.p.clone().addScaledVector(t.d, R * 0.3); cluster(F, c, R, 0.42, Math.round(24 * t.k), clamp(h * 0.036, 0.45, 0.85) * (lod ? 1.3 : 1), col, r, cc, cr, { cell: 1, ground: y0, tone: (0.7 + 0.35 * clamp(c.distanceTo(cc) / cr)) * (0.86 + 0.28 * r()) }); }
  F.treeAt.push([x, z, h * 0.2]);
}
function makePoplar(F, s, r) {
  const h = s.h, x = s.x, z = s.z, y0 = F.gy(x, z) - 0.3, R0 = h * 0.016, bark = 0xb0a890, col = lerpCol(0x3d6028, 0x557a30, r()), top = new V3(x + (r() - 0.5) * 0.4, y0 + h, z + (r() - 0.5) * 0.4), base = new V3(x, y0, z);
  limb(F.kit, base, new V3().lerpVectors(base, top, 0.5), R0 * 1.5, R0, bark, 7); limb(F.kit, new V3().lerpVectors(base, top, 0.5), top, R0, 0.04, bark, 6);
  const tips = [], cc = new V3().lerpVectors(base, top, 0.55), cr = h * 0.45;
  const B = brancher(F, { depth: 2, split: 2.2, ang: [0.15, 0.35], lenK: [0.6, 0.75], radK: 0.6, up: 0.25, bark, minR: 0.01 }, r, tips);
  const n = 15 + ((r() * 6) | 0);
  for (let i = 0; i < n; i++) { const f = 0.1 + 0.86 * i / (n - 1); B(new V3().lerpVectors(base, top, f), swing(UP, 0.3 + r() * 0.18, i * 2.4 + r()), h * 0.17 * (1 - 0.55 * f) * (0.7 + 0.5 * r()), R0 * 0.4 * (1 - 0.6 * f) + 0.015, 1); }
  for (const t of tips) { const R = h * 0.045 * t.k * (0.8 + r() * 0.4), c = t.p.clone().addScaledVector(t.d, R * 0.3); cluster(F, c, R, 1.25, Math.round(15 * t.k), 0.42, col, r, cc, cr, { ground: y0, tone: (0.72 + 0.3 * r()) }); }
  F.treeAt.push([x, z, h * 0.1]);
}
const TREE = { oak: makeTree, tall: makeTree, fruit: makeTree, hawthorn: makeTree, willow: makeTree, pine: makePine, poplar: makePoplar };

// ------------------------------------------------------------------ 灌木
/**
 * 一丛灌木：几根从地面斜着长出来的枝，枝梢和中段各一簇叶子，中间再填一簇。
 * o：{ style: 'normal' | 'dark'（深绿、密，像冬青、黄杨、悬钩子）| 'sparse'（稀、发黄、看得见枝，像干了一半的灌丛）, col, wide 越大越趴, lod, dots 开花 }。
 */
function shrub(F, p, rad, r, o = {}) {
  const st = o.style || 'normal';
  const col = o.col || (st === 'dark' ? lerpCol(0x1f3318, 0x2c4422, r()) : st === 'sparse' ? lerpCol(0x707238, 0x938a46, r()) : lerpCol(0x3d5c28, 0x56743a, r()));
  const dens = st === 'dark' ? 1.4 : st === 'sparse' ? 0.38 : 1, wide = o.wide || 0, cc = new V3(p[0], p[1] + rad * 0.4, p[2]), base = new V3(p[0], p[1] - 0.05, p[2]);
  const n = (o.lod ? 3 + ((r() * 2) | 0) : 4 + ((r() * 4) | 0)) + (st === 'sparse' ? 3 : 0), stem = st === 'sparse' ? 0x9a9080 : 0x8a7a66;
  const size = clamp(rad * 0.5, 0.22, 0.6) * (o.lod ? 1.25 : 1) * (st === 'sparse' ? 0.8 : 1), nc = Math.max(4, Math.round((o.lod ? 13 : 17) * dens)), az0 = r() * TAU;
  for (let i = 0; i < n; i++) {
    const d = swing(UP, clamp((0.25 + r() * 0.75) * (1 + wide * 0.6), 0, 1.4), az0 + i * TAU / n + (r() - 0.5)), len = rad * (0.75 + r() * 0.6) * (st === 'sparse' ? 1.15 : 1), mid = base.clone().addScaledVector(d, len * 0.55);
    const d2 = d.clone(); d2.y -= 0.18 * wide + (r() - 0.5) * 0.3; d2.normalize(); const end = mid.clone().addScaledVector(d2, len * 0.45);
    limb(F.kit, base, mid, 0.018 + rad * 0.03, 0.014 + rad * 0.015, stem, 4); limb(F.kit, mid, end, 0.014 + rad * 0.015, 0.01, stem, 4);
    const c2 = st === 'sparse' && r() < 0.35 ? lerpCol(0x8a7a40, 0x9a7034, r()) : col;   // 稀的那种：有的枝上的叶子已经发黄发褐
    cluster(F, end, rad * (0.42 + r() * 0.14) * (st === 'sparse' ? 0.8 : 1), 0.8, nc, size, c2, r, cc, rad, { sway: 0.5, ground: p[1], tone: st === 'dark' ? 0.75 + 0.2 * r() : 0.9 + 0.3 * r(), dots: o.dots });
    if (!o.lod && st !== 'sparse') cluster(F, mid, rad * 0.36, 0.8, Math.round(11 * dens), size, col, r, cc, rad, { sway: 0.4, ground: p[1], tone: 0.75 + 0.2 * r() });
  }
  if (st !== 'sparse') cluster(F, cc, rad * 0.58, 0.75, Math.round((o.lod ? 12 : 16) * dens), size, col, r, cc, rad, { sway: 0.4, ground: p[1], tone: st === 'dark' ? 0.62 : 0.78 });
}
const pickStyle = (r, pDark = 0.38, pSparse = 0.24) => { const k = r(); return k < pDark ? 'dark' : k < pDark + pSparse ? 'sparse' : 'normal'; };

/**
 * 按形态分的灌木（第四版，照调研的建议：包络体 + 少量枝 + 叶片撒在包络体的外壳和枝端）。
 * 包络体是旋转体：高 H、宽 W，半径随高度的比例由 prof 给出；lean 是整体往一侧歪；airy 的叶子成小簇、簇间留空、看得见枝。
 * 花：spike 一串小穗（hebe）、lav 细长的紫色花穗（薰衣草）、ball 球形花序（绣球）、rose 零散的单朵。
 */
const PROF = {
  dome: (t) => Math.sqrt(Math.max(0, 1 - t * t)) * (0.85 + 0.15 * (1 - t)),
  ball: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  egg: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (0.75 + 0.35 * t),
  vase: (t) => (0.22 + 0.78 * Math.pow(t, 0.7)) * (t > 0.8 ? Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2)) : 1),
};
const ARCH = {
  mound: { H: [0.45, 0.75], W: [0.8, 1.3], prof: 'dome', cards: 130, size: 0.28, stems: 6, col: [0x34522a, 0x4c6c34], core: 0.62 },
  vase: { H: [1.2, 1.8], W: [0.8, 1.2], prof: 'vase', cards: 150, size: 0.32, stems: 6, col: [0x3c5e2e, 0x587a36], upper: true },
  sprawl: { H: [0.55, 0.9], W: [1.3, 2.0], prof: 'dome', lean: 0.45, cards: 140, size: 0.3, stems: 5, col: [0x42622c, 0x5c7834] },
  airy: { H: [1.5, 2.2], W: [1.0, 1.5], prof: 'egg', cards: 90, size: 0.34, stems: 7, airy: true, col: [0x4a6a32, 0x66863c] },
  clipped: { H: [0.75, 1.05], W: [0.75, 1.05], prof: 'ball', cards: 210, size: 0.22, stems: 0, col: [0x23391b, 0x314c26], core: 0.82, shell: true },
  hebe: { H: [0.55, 0.95], W: [0.75, 1.1], prof: 'dome', cards: 130, size: 0.2, stems: 7, col: [0x3a5c32, 0x4e6e3a], core: 0.6, flowers: { n: [16, 36], kind: 'spike', col: [0xf4f0f4, 0xd8c0e8, 0xb880d0] } },
  lavender: { H: [0.4, 0.6], W: [0.5, 0.75], prof: 'dome', cards: 50, size: 0.16, stems: 0, col: [0x76866a, 0x8c9c7e], low: true, flowers: { n: [22, 40], kind: 'lav', col: [0x8466c4, 0x7458b0, 0x9a7ad0] } },
  hydrangea: { H: [0.85, 1.25], W: [0.95, 1.35], prof: 'dome', cards: 100, size: 0.36, stems: 7, cell: 2, col: [0x3a6028, 0x527a32], core: 0.55, flowers: { n: [8, 18], kind: 'ball', col: [0x8aa4e4, 0xe4a4c4, 0xf2f0f4, 0xb49ade] } },
  rose: { H: [0.85, 1.2], W: [0.75, 1.1], prof: 'egg', cards: 95, size: 0.28, stems: 6, col: [0x2c4e24, 0x3e642c], flowers: { n: [8, 18], kind: 'rose', col: [0xc4263a, 0xf08aa8, 0xf4efe6, 0xe89e40] } },
};
function bush2(F, p, type, sc, r) {
  const A = ARCH[type], H = lerp(A.H[0], A.H[1], r()) * sc, R = lerp(A.W[0], A.W[1], r()) * sc / 2, prof = PROF[A.prof];
  const base = new V3(p[0], p[1] - 0.03, p[2]), az = r() * TAU, lean = (A.lean || 0.06) * (0.6 + 0.8 * r()), lx = Math.cos(az), lz = Math.sin(az);
  const sq = 0.8 + 0.4 * r(), col = lerpCol(A.col[0], A.col[1], r()), stemC = 0x8a7a66;
  const at = (t, th, k) => { const rr = prof(t) * R * k, off = lean * R * t; return new V3(base.x + Math.cos(th) * rr * sq + lx * off, base.y + t * H, base.z + Math.sin(th) * rr / sq + lz * off); };
  const cc = new V3(base.x + lx * lean * R * 0.5, base.y + H * 0.42, base.z + lz * lean * R * 0.5);
  const sampleT = () => { for (let i = 0; i < 12; i++) { const t = A.low ? r() * 0.55 : A.upper ? 0.25 + r() * 0.75 : r(); if (r() < prof(t) + 0.1) return t; } return 0.5; };
  // 枝
  for (let i = 0; i < A.stems; i++) {
    const th = az + i * TAU / A.stems + (r() - 0.5) * 0.8, end = at(lerp(0.45, 0.9, r()), th, 0.5 + 0.35 * r());
    const st = base.clone().add(new V3((r() - 0.5) * R * 0.25, 0, (r() - 0.5) * R * 0.25)), mid = st.clone().lerp(end, 0.5).add(new V3((r() - 0.5) * 0.12, (r() - 0.3) * 0.1, (r() - 0.5) * 0.12));
    const rad = 0.01 + 0.012 * sc;
    limb(F.kit, st, mid, rad, rad * 0.8, stemC, 4); limb(F.kit, mid, end, rad * 0.8, rad * 0.45, stemC, 4);
    if (A.airy || r() < 0.4) { const e2 = at(lerp(0.55, 0.95, r()), th + (r() - 0.5) * 1.2, 0.85); limb(F.kit, mid, e2, rad * 0.6, rad * 0.3, stemC, 3); }
  }
  // 叶
  const n = Math.round(A.cards * (0.8 + 0.4 * r()) * Math.min(1.3, sc)), size = A.size * (0.85 + 0.3 * sc);
  const card = (pos, k, t) => {
    let nx = pos.x - cc.x, ny = pos.y - cc.y + 0.35 * H, nz = pos.z - cc.z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const f = (0.6 + 0.48 * t) * (0.78 + 0.28 * k) * (0.86 + 0.28 * r()), w = r() * 0.12;
    F.can.card(pos.x, pos.y, pos.z, size * (0.75 + 0.5 * r()), nx, ny, nz, [col[0] * f * (1 + w), col[1] * f, col[2] * f * (1 - w)], 0.45 * clamp(t * 1.5, 0.15, 1), r, A.cell || 0);
  };
  if (A.airy) {   // 叶子成小簇长在外壳上，簇之间是空的
    const ncl = 8 + ((r() * 6) | 0);
    for (let c = 0; c < ncl; c++) {
      const t = 0.3 + r() * 0.7, th = r() * TAU, ctr = at(t, th, 0.88 + 0.12 * r());
      limb(F.kit, base, ctr.clone().lerp(cc, 0.25), 0.012 * sc, 0.006, stemC, 3);
      for (let i = 0; i < n / ncl; i++) { const q = ctr.clone().add(new V3((r() - 0.5) * 0.45 * R, (r() - 0.5) * 0.3 * R, (r() - 0.5) * 0.45 * R)); card(q, 0.9, t); }
    }
  } else {
    for (let i = 0; i < n; i++) { const t = sampleT(), k = A.shell ? 0.9 + 0.12 * r() : 0.62 + 0.42 * Math.sqrt(r()); card(at(t, r() * TAU, k), k, t); }
  }
  if (A.core) F.kit.add('core', sphG(1, 8, 6), T(cc.x, base.y + H * (A.prof === 'ball' ? 0.5 : 0.3), cc.z, az, 0, 0, [R * sq * A.core, H * (A.prof === 'ball' ? 0.42 : 0.32), R / sq * A.core]), new THREE.Color(col[0] * 0.32, col[1] * 0.36, col[2] * 0.3));
  // 花
  if (A.flowers) {
    const fl = A.flowers, nf = Math.round(lerp(fl.n[0], fl.n[1], r()) * sc), c0 = fl.col[(r() * fl.col.length) | 0];
    for (let i = 0; i < nf; i++) {
      const t = A.low ? 0.6 : 0.4 + 0.6 * Math.sqrt(r()), q = at(t, r() * TAU, 1.0 + 0.06 * r()), cc2 = r() < 0.15 ? fl.col[(r() * fl.col.length) | 0] : c0;
      if (fl.kind === 'spike') for (let j = 0; j < 4; j++) F.dot(q.x, q.y + j * 0.02, q.z, 0.016 - j * 0.002, 1.3, cc2);
      else if (fl.kind === 'lav') {
        const a = r() * TAU, d = Math.sqrt(r()) * R * 0.8, x = base.x + Math.cos(a) * d, z = base.z + Math.sin(a) * d, hh = H * (1.15 + 0.4 * r());
        F.G.add(x, base.y + 0.03, z, hh, 0.04 + r() * 0.1, [0.16, 0.22, 0.12], 2, r);
        for (let j = 0; j < 6; j++) F.dot(x, base.y + hh * (0.76 + 0.04 * j), z, 0.014, 1.6, cc2);
      } else if (fl.kind === 'ball') { for (let j = 0; j < 16; j++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), rr = 0.075 * sc; F.dot(q.x + Math.sin(b) * Math.cos(a) * rr, q.y + Math.cos(b) * rr * 0.8, q.z + Math.sin(b) * Math.sin(a) * rr, 0.022, 0.8, cc2); } }
      else { F.dot(q.x, q.y, q.z, 0.032, 0.8, cc2); F.dot(q.x + 0.02, q.y + 0.01, q.z, 0.022, 0.8, cc2); }
    }
  }
}
const pickW = (mix, r) => { let tot = 0; for (const m of mix) tot += m[1]; let k = r() * tot; for (const m of mix) { k -= m[1]; if (k <= 0) return m[0]; } return mix[0][0]; };
const MIX = {
  garden: [['hebe', 3], ['lavender', 2], ['hydrangea', 2], ['rose', 2], ['clipped', 1.5], ['mound', 1]],
  tall: [['vase', 2], ['airy', 2], ['mound', 1], ['sprawl', 1]],
  edge: [['mound', 3], ['sprawl', 2], ['vase', 2], ['airy', 1], ['hebe', 1], ['rose', 1], ['clipped', 0.5], ['dark', 1.2], ['sparse', 1]],
  wall: [['sprawl', 3], ['mound', 3], ['airy', 1], ['vase', 1], ['hebe', 1], ['dark', 1]],
  slope: [['airy', 3], ['mound', 3], ['vase', 2], ['sprawl', 1], ['dark', 1.5], ['sparse', 1.5]],
  bank: [['mound', 2], ['hebe', 2], ['rose', 1.5], ['sprawl', 1.5], ['vase', 1], ['hydrangea', 1], ['dark', 1]],
};
/** 修剪过的矮树篱（花园里的）：一串紧挨着的叶簇。a、b 是 [x, y, z]。 */
function hedge(F, a, b, h, r) {
  const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 0.5)), g = hexRGB(0x2f4f22);
  for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, z = a[2] + dz * i / n, y = F.gy(x, z), hh = h * (0.9 + r() * 0.2), c = new V3(x, y + hh * 0.5, z); cluster(F, c, 0.42, hh * 0.6 / 0.42, 15, 0.36, g, r, new V3(x, y, z), 0.8, { sway: 0.3, ground: y, tone: 0.8 + 0.25 * r() }); }
}

// ------------------------------------------------------------------ 杂草
const DOCK = [0x4a7a2a, 0x5c8a30, 0x40702a], FERN = [0x466e30, 0x527a36, 0x3e642c];
function dock(F, x, y, z, r, s = 1) {
  const col = hexRGB(DOCK[(r() * 3) | 0]), n = 5 + ((r() * 4) | 0), a0 = r() * TAU;
  for (let i = 0; i < n; i++) { const len = (0.24 + r() * 0.26) * s, v = 0.8 + r() * 0.35; F.can.strip(x, y, z, a0 + i * TAU / n + (r() - 0.5) * 0.6, 0.8 + r() * 0.5, -0.1 + r() * 0.5, len, len * (0.36 + r() * 0.12), [col[0] * v, col[1] * v, col[2] * v], 0.4, 2); }
  if (r() < 0.4) { const h = (0.5 + r() * 0.45) * s; F.G.add(x, y, z, h, 0, [0.20, 0.10, 0.05], 2, r); for (let k = 0; k < 7; k++) F.dot(x + (r() - 0.5) * 0.04, y + h * (0.55 + 0.45 * k / 7), z + (r() - 0.5) * 0.04, 0.022, 1.3, 0x7a3a22); }   // 一根锈红色的籽穗
}
function fern(F, x, y, z, r, s = 1) {
  const col = hexRGB(FERN[(r() * 3) | 0]), n = 6 + ((r() * 4) | 0), a0 = r() * TAU;
  for (let i = 0; i < n; i++) { const len = (0.5 + r() * 0.45) * s, v = 0.8 + r() * 0.35; F.can.strip(x, y, z, a0 + i * TAU / n + (r() - 0.5) * 0.5, 0.95 + r() * 0.35, -0.25 + r() * 0.45, len, len * 0.36, [col[0] * v, col[1] * v, col[2] * v], 0.6, 3); }
}
function foxglove(F, x, y, z, r) {
  const h = 0.75 + r() * 0.55, col = [0xd0589a, 0xb656b0, 0xd0589a, 0xf0e8ee][(r() * 4) | 0], n = 9 + ((r() * 6) | 0), g = hexRGB(0x4a7a2c);
  F.G.add(x, y, z, h, 0, [0.16, 0.26, 0.08], 2, r);
  for (let k = 0; k < n; k++) { const a = k * 2.4; F.dot(x + Math.cos(a) * 0.03, y + h * (0.45 + 0.55 * k / n), z + Math.sin(a) * 0.03, 0.03 * (1.15 - 0.5 * k / n), 1.5, col); }
  for (let i = 0; i < 4; i++) F.can.strip(x, y, z, r() * TAU, 0.7 + r() * 0.4, 0.1, 0.24, 0.1, g, 0.3, 2);
}
function parsley(F, x, y, z, r) {
  for (let s = 0; s < 2 + ((r() * 2) | 0); s++) {
    const px = x + (r() - 0.5) * 0.25, pz = z + (r() - 0.5) * 0.25, h = 0.55 + r() * 0.5;
    F.G.add(px, y, pz, h, 0, [0.20, 0.30, 0.10], 2, r);
    for (let u = 0; u < 1 + ((r() * 3) | 0); u++) { const ux = px + (r() - 0.5) * 0.16, uz = pz + (r() - 0.5) * 0.16, uy = y + h - r() * 0.1, R = 0.05 + r() * 0.04; for (let k = 0; k < 8; k++) { const a = r() * TAU, d = Math.sqrt(r()) * R; F.dot(ux + Math.cos(a) * d, uy, uz + Math.sin(a) * d, 0.016, 0.5, 0xf4f2e8); } }
  }
  F.can.strip(x, y, z, r() * TAU, 0.9, 0.2, 0.3, 0.14, hexRGB(0x4a8030), 0.4, 3);
}
function thistle(F, x, y, z, r) {
  const h = 0.45 + r() * 0.45, g = hexRGB(0x5f7f52);
  F.G.add(x, y, z, h, 0, [0.18, 0.26, 0.14], 2, r); F.dot(x, y + h + 0.02, z, 0.034, 1.1, 0x9a5ab8); F.dot(x, y + h - 0.02, z, 0.03, 0.9, 0x55703a);
  for (let i = 0; i < 5; i++) F.can.strip(x, y + r() * h * 0.4, z, r() * TAU, 0.5 + r() * 0.5, -0.2, 0.26, 0.1, g, 0.3, 3);
}

/**
 * 种树、灌木、树篱、杂草、花。spots 来自 holes.js（各家院子里要种的东西），plan 来自 village.js（墙和栅栏的走向）。
 * 返回 { group, tufts（交给 buildGrass 的高草、芦苇、花茎）, zones, stats }。
 */
export function buildFlora(land, spots = {}, plan = { rails: [], walls: [], wattles: [] }) {
  const r = rng(909), kit = new Kit(), G = new Tufts(), FL = [], FW = [], fc = new THREE.Color();
  const put = (arr) => (x, y, z, s, sy, col) => { fc.set(col); const v = 0.85 + r() * 0.3; arr.push(x, y, z, s, sy, fc.r * v, fc.g * v, fc.b * v); };
  const F = { kit, can: new Canopy(), gy: land.groundY, G, dot: put(FW), treeAt: [] }, flower = put(FL);
  const zones = makeZones(land, plan), { clear, rough } = zones, gy = land.groundY, gc = new THREE.Color(), Z = {};

  // ---------- 树
  const trees = [...(spots.trees || []),
    { kind: 'oak', x: -46, z: -46.54, h: 14, spread: 15, seed: 17, trunk: .32, dens: 1.6 },
    { kind: 'oak', x: -36, z: -86, h: 5.2, spread: 5.6, seed: 14 },
    { kind: 'oak', x: 94, z: 106, h: 9, spread: 9, seed: 37 },
    { kind: 'oak', x: 115, z: 97, h: 10, spread: 12, seed: 1 },
    { kind: 'oak', x: -30, z: 7, h: 19, spread: 24, seed: 1, trunk: 0.2 },                                                // 集会场的大树
    { kind: 'oak', x: -13, z: -92, h: 11.5, spread: 12, seed: 255, trunk: .32 },
    { kind: 'pine', x: -196, z: -92, h: 25 }, { kind: 'pine', x: 66, z: -128, h: 21 }, { kind: 'pine', x: -72, z: -119, h: 18 }, { kind: 'pine', x: 170, z: 92, h: 22 }, { kind: 'pine', x: -130, z: 128, h: 17 }, { kind: 'pine', x: 118, z: -86, h: 16 },
    { kind: 'oak', x: 99.5, z: 121, h: 11.5, spread: 13, seed: 7 }, { kind: 'tall', x: 125, z: 99.5, h: 13, seed: 8 },   // 图二机位两侧的近景树：树冠各探进画面一点
    { kind: 'willow', x: 64, z: 58, h: 9, spread: 10 }, { kind: 'willow', x: -22, z: 60, h: 8, spread: 9 }, { kind: 'tall', x: 36, z: 82, h: 13 }, { kind: 'oak', x: -52, z: 31, h: 11, spread: 13 }, { kind: 'hawthorn', x: 82, z: 5, h: 6, spread: 6.5 },
    { kind: 'oak', x: -112, z: -52, h: 11, spread: 13 }, { kind: 'tall', x: 62, z: -106, h: 13 }, { kind: 'hawthorn', x: -30, z: -116, h: 6, spread: 6 }, { kind: 'oak', x: 150, z: 20, h: 11, spread: 13 }, { kind: 'tall', x: -128, z: 40, h: 12 },
    { kind: 'poplar', x: -92, z: 62, h: 15 }, { kind: 'poplar', x: -96, z: 67, h: 13 }, { kind: 'poplar', x: -99, z: 73, h: 14.5 }, { kind: 'poplar', x: 160, z: -8, h: 14 }, { kind: 'poplar', x: 165, z: -3, h: 15.5 },
  ];
  trees.push({kind:'oak', x:-28.8, z:-58.5, h:6.3, spread:7.8, trunk:.24, seed:177},
    {kind:'hawthorn',x:-35.8,z:-54,h:3.7,seed:111});
  trees.push({kind:'pine',x:-49,z:-48,h:14.8, seed:95},
    {kind:'hawthorn',x:-51,z:-45.5,h:5.4,spread:6,seed:201});
  // 村子外围的小树林（细节少一档）
  for (const [cx, cz, n, rad] of [[-158, 48, 9, 24], [188, -48, 9, 24], [-58, 176, 9, 22], [72, 198, 8, 22], [206, 66, 8, 22], [-192, 162, 8, 24], [152, -152, 9, 26], [-122, -174, 9, 26], [4, -196, 8, 24], [215, 150, 7, 20], [-215, -10, 8, 24]]) {
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, k = r(); trees.push(k < 0.45 ? { kind: 'oak', x, z, h: 8 + r() * 5, spread: 9 + r() * 5, lod: 1 } : k < 0.7 ? { kind: 'tall', x, z, h: 10 + r() * 6, lod: 1 } : k < 0.82 ? { kind: 'hawthorn', x, z, h: 5 + r() * 2, lod: 1 } : { kind: 'pine', x, z, h: 13 + r() * 8, lod: 1 }); }
  }
  // ---------- 田间树篱：沿等高线或顺坡的一道道灌木，隔一段一棵树
  const hedgerows = [], rh = rng(3131);
  for (let k = 0; k < 13; k++) {
    const a = k * TAU / 13 + rh() * 0.3, d = 120 + rh() * 95, steps = 16 + ((rh() * 18) | 0), down = rh() > 0.55, sgn = rh() > 0.5 ? 1 : -1, pts = [];
    let x = 10 + Math.cos(a) * d, z = -5 + Math.sin(a) * d;
    for (let i = 0; i < steps; i++) {
      pts.push([x, z]);
      let gx = gy(x + 2, z) - gy(x - 2, z), gz = gy(x, z + 2) - gy(x, z - 2); const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l;
      if (down) { x += gx * 4 * sgn + (rh() - 0.5); z += gz * 4 * sgn + (rh() - 0.5); } else { x += -gz * 4 * sgn + (rh() - 0.5); z += gx * 4 * sgn + (rh() - 0.5); }
      if (Math.abs(x) > 232 || Math.abs(z) > 232) break;
    }
    hedgerows.push(pts);
  }
  let hedgeShrubs = 0;
  for (const pts of hedgerows) {
    let next = 6 + rh() * 10, run = 0;
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s], b = pts[s + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = rh() * 0.5; t < l; t += 1.25 + rh() * 0.6) {
        const x = a[0] + (b[0] - a[0]) * t / l + (rh() - 0.5) * 0.6, z = a[1] + (b[1] - a[1]) * t / l + (rh() - 0.5) * 0.6; run += 1.5;
        if (!clear(x, z, 5) || rh() < 0.07) continue;
        if (run > next) { run = 0; next = 14 + rh() * 16; const k = rh(); trees.push(k < 0.55 ? { kind: 'hawthorn', x, z, h: 4.5 + rh() * 2.5, lod: 1 } : k < 0.8 ? { kind: 'tall', x, z, h: 9 + rh() * 4, lod: 1 } : { kind: 'oak', x, z, h: 8 + rh() * 3, spread: 9 + rh() * 3, lod: 1 }); continue; }
        shrub(F, [x, gy(x, z), z], 0.85 + rh() * 0.6, rh, { lod: 1, style: pickStyle(rh, 0.5, 0.1), dots: rh() < 0.12 ? { p: 0.25, s: 0.03, col: 0xf4f0e6 } : null }); hedgeShrubs++;
        if (rh() < 0.5) fern(F, x + (rh() - 0.5) * 2, gy(x, z), z + (rh() - 0.5) * 2, rh);
      }
    }
  }
  for (const s of trees) {
    if (!s.seed) { let k = 0; while (!clear(s.x, s.z, 5) && k++ < 8) { s.x += 2.5; s.z += 1.5; } }
    const rr = rng((s.seed || 0) * 31 + Math.round(s.x * 7 + s.z * 13));
    (TREE[s.kind] || makeTree)(F, s, rr);
  }
  // 把远处树木与洞府在草坡上的软阴影烘到已有遮罩的第四通道。
  // 近景的动态阴影在片元着色时另算。
  const mask=land.uniforms.uMask.value;
  const {width,data}=mask.image;
  const scale=width/SIZE;
  const shadeOval=(x,z,w,d,amount)=>{
    const cx=width*.5+x*scale,cz=width*.5+z*scale;
    const a=w*scale,b=d*scale;
    for(let j=Math.max(0,Math.floor(cz-b));j<=Math.min(width-1,cz+b);j++)
      for(let i=Math.max(0,Math.floor(cx-a));i<=Math.min(width-1,cx+a);i++) {
        const t=((i-cx)/a)**2+((j-cz)/b)**2;
        if(t>=1) continue;
        const o=4*(j*width+i)+3;
        data[o]=Math.max(48,data[o]*(1-amount*(1-smooth(.1,1,t))));
      }
  };
  for(const [x,z,w] of F.treeAt){
    shadeOval(x,z,w*.92,w*.8,.3);
    shadeOval(x+w*.68,z+w*1.73,w*1.39,w*2.24,.54);
  }
  for(const h of land.holes) shadeOval(h.x+h.fx,h.z+h.fz,h.W*.86,h.H*1.72,.54);
  mask.needsUpdate=true;
  // ---------- 灌木：各家院子里的、沿路的、散在坡上的、成片的灌丛
  // 灌木的形态和摆放（第四版）：位置沿用原来的（用户说位置不错），形态从几种原型里按地方挑；再沿路边、墙脚、栅栏、小径成簇地加
  const rs = rng(5150); let nShrub = 0;
  const placeShrub = (x, z, type, sc) => { if(z>-53.4 && z<-47 && x>-28 && x<2) return; const y = gy(x, z); if (y < WATER_Y + 0.1) return; if (type === 'dark' || type === 'sparse' || type === 'normal') shrub(F, [x, y, z], (0.55 + rs() * 0.6) * sc, rs, { style: type }); else bush2(F, [x, y, z], type, sc, rs); nShrub++; };
  /** 一簇：沿 (dx, dz) 方向拉长的高斯分布，主种占六成。 */
  const clump = (cx, cz, mix, n, rad, dx = 1, dz = 0, test = (x, z) => clear(x, z, 4)) => {
    const main = pickW(mix, rs), px = -dz, pz = dx;
    for (let k = 0; k < n; k++) {
      const g1 = (rs() + rs() + rs() - 1.5) * rad * 1.3, g2 = (rs() + rs() + rs() - 1.5) * rad * 0.45, x = cx + dx * g1 + px * g2, z = cz + dz * g1 + pz * g2;
      if (!test(x, z)) continue;
      placeShrub(x, z, k === 0 || rs() < 0.6 ? main : pickW(mix, rs), 0.7 + rs() * 0.6);
    }
  };
  for (const b of spots.bushes || []) placeShrub(b.p[0], b.p[2], pickW(MIX.bank, rs), clamp(b.r * 1.1, 0.6, 1.3));
  for (const g of spots.garden || []) placeShrub(g.p[0], g.p[2], pickW(g.k === 'tall' ? MIX.tall : MIX.garden, rs), g.s);
  for (let l = 6; l < land.lane.len[land.lane.len.length - 1] - 6; l += 9 + r() * 12) {
    const p = land.lanePoint(l), side = r() > 0.5 ? 1 : -1, o = 3.2 + r() * 2.4, x = p.x + Math.cos(p.yaw) * o * side, z = p.z - Math.sin(p.yaw) * o * side;
    if (clear(x, z, 6)) clump(x, z, MIX.edge, 1 + ((rs() * 3) | 0), 1.1, Math.sin(p.yaw), Math.cos(p.yaw));
  }
  for (let i = 0; i < 170; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 225, x = 10 + Math.cos(a) * d, z = -5 + Math.sin(a) * d; if (clear(x, z, 8) && land.meadow(x, z) > 0.42) placeShrub(x, z, pickW(MIX.slope, rs), 0.7 + rs() * 0.6); }
  for (let i = 0; i < 180; i++) { const a = rs() * TAU, d = Math.sqrt(rs()) * 215, x = 10 + Math.cos(a) * d, z = -5 + Math.sin(a) * d; if (clear(x, z, 8) && land.meadow(x, z) > 0.3) placeShrub(x, z, pickW(MIX.slope, rs), 0.7 + rs() * 0.6); }   // 坡上再加一些，单株
  // 主路边：再沿路加一轮小簇（在离路边 0.2–1.5 米的带里）
  for (let l = 10; l < land.lane.len[land.lane.len.length - 1] - 6; l += 6 + rs() * 9) {
    const q = land.lanePoint(l), side = rs() > 0.5 ? 1 : -1, o = 2.6 + rs() * 1.3, x = q.x + Math.cos(q.yaw) * o * side, z = q.z - Math.sin(q.yaw) * o * side;
    if (clear(x, z, 5)) clump(x, z, MIX.edge, 1 + ((rs() * 3) | 0), 1.0, Math.sin(q.yaw), Math.cos(q.yaw));
  }
  // 小径边
  for (const pth of land.paths) {
    if (pth.kind !== 'foot') continue;
    for (let i = 4; i < pth.s.length - 4; i += 5 + ((rs() * 6) | 0)) {
      const a = pth.s[i], b = pth.s[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1, side = rs() > 0.5 ? 1 : -1, o = 1.8 + rs() * 0.9;
      const x = a[0] - tz / tl * o * side, z = a[1] + tx / tl * o * side;
      if (clear(x, z, 4)) clump(x, z, MIX.edge, 1 + ((rs() * 2) | 0), 0.8, tx / tl, tz / tl);
    }
  }
  // 墙脚、栅栏边
  for (const pts of [...plan.walls, ...plan.rails]) {
    for (let i = 1; i < pts.length - 1; i += 3 + ((rs() * 4) | 0)) {
      const a = pts[i], b = pts[i + 1], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1, side = rs() > 0.5 ? 1 : -1, o = 0.7 + rs() * 0.5;
      const x = a[0] - tz / tl * o * side, z = a[1] + tx / tl * o * side;
      if (clear(x, z, 4)) clump(x, z, MIX.wall, 1 + ((rs() * 3) | 0), 0.9, tx / tl, tz / tl);
    }
  }
  // 灌丛：十几丛挤在一起；一半是开黄花的荆豆，趴得低；另一半是深色的悬钩子
  let thickets = 0; const thicketAt = [];
  for (let i = 0; i < 400 && thickets < 26; i++) {
    const a = r() * TAU, d = 25 + Math.sqrt(r()) * 195, cx = 10 + Math.cos(a) * d, cz = -5 + Math.sin(a) * d;
    if (!clear(cx, cz, 10) || (zones.patch(cx, cz) < 0.52 && zones.slope(cx, cz) < 0.3)) continue;
    thickets++; thicketAt.push([Math.round(cx), Math.round(cz)]);
    const kind = r(), gorse = kind < 0.4, scrub = kind > 0.72, R = 2.5 + r() * 4, n = Math.round(R * R * 0.75);   // 荆豆（深绿、开黄花）、悬钩子（深绿）、干灌丛（稀、发黄）
    for (let k = 0; k < n; k++) {
      const aa = r() * TAU, dd = Math.sqrt(r()) * R, x = cx + Math.cos(aa) * dd * (1 + 0.6 * Math.cos(a)), z = cz + Math.sin(aa) * dd; if (!clear(x, z, 6)) continue;
      shrub(F, [x, gy(x, z), z], (0.55 + r() * 0.75) * (1 - 0.35 * dd / R), r, { wide: scrub ? 0.3 : 0.8, style: scrub ? 'sparse' : 'dark', col: gorse ? lerpCol(0x2c4424, 0x3a5228, r()) : undefined, dots: gorse ? { p: 0.4, s: 0.03, col: 0xe8c22a } : null });
    }
    for (let k = 0; k < n; k++) { const aa = r() * TAU, dd = R * (0.8 + r() * 0.6), x = cx + Math.cos(aa) * dd, z = cz + Math.sin(aa) * dd; if (clear(x, z, 5)) (r() > 0.5 ? fern : dock)(F, x, gy(x, z), z, r); }
  }
  for (const h of spots.hedges || []) hedge(F, h.pts[0], h.pts[1], h.h, r);
  // 爬藤：叶子贴着墙（holes.js 给的位置和朝向），藤是细的枝
  const iv = spots.ivy || [], ri = rng(777), ivA = hexRGB(0x355a26), ivB = hexRGB(0x5a8034);
  for (let k = 0; k < iv.length; k += 8) {
    const t = ri(), tone = iv[k + 7], c = [lerp(ivA[0], ivB[0], t) * tone, lerp(ivA[1], ivB[1], t) * tone, lerp(ivA[2], ivB[2], t) * tone];
    F.can.flat(iv[k], iv[k + 1], iv[k + 2], iv[k + 6], iv[k + 3], iv[k + 4], iv[k + 5], c, 0.15, ri, 0);
  }
  for (const st of spots.ivyStems || []) for (let i = 0; i < st.length - 1; i++) limb(kit, new V3(...st[i]), new V3(...st[i + 1]), i < 3 ? 0.02 : 0.012, i < 3 ? 0.016 : 0.009, 0x6a5440, 3);

  // ---------- 高草丛和杂草：按"荒"的程度撒
  const tussock = (x, y, z, k = 1) => { land.grassColor(x, z, gc); const n = 3 + ((r() * 3) | 0); for (let i = 0; i < n; i++) { const v = 0.8 + r() * 0.3, kind = r() < 0.1 ? 3 : r() < 0.28 ? 4 : 0; G.add(x + (r() - 0.5) * 0.14, y, z + (r() - 0.5) * 0.14, (0.4 + r() * 0.4) * k, 0.4 + r() * 0.65, [gc.r * v * 1.05, gc.g * v, gc.b * v * 0.85], kind, r); } };
  let nT = 0, nW = 0;
  for (let i = 0; i < 230000; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 202, x = 10 + Math.cos(a) * d, z = -5 + Math.sin(a) * d, ro = rough(x, z, Z);
    if (ro <= 0 || r() > ro * ro * 0.5) continue;
    const y = gy(x, z); if (y < WATER_Y + 0.08) continue;
    const k = r();
    if (k < 0.72) { const m = 2 + ((r() * 4) | 0); for (let j = 0; j < m; j++) { const tx = x + (r() - 0.5) * 1.1, tz = z + (r() - 0.5) * 1.1; if (land.pathSdf(tx, tz) < 0.46) { tussock(tx, gy(tx, tz), tz, Z.shore ? 1.3 : 1); nT++; } } continue; }
    nW++;
    if (k < 0.82) dock(F, x, y, z, r, Z.line ? 1.25 : 1);
    else if (k < 0.89) (Z.steep || Z.line || Z.shore ? fern : dock)(F, x, y, z, r);
    else if (k < 0.95) (Z.verge || Z.line ? parsley : thistle)(F, x, y, z, r);
    else (Z.steep || Z.line ? foxglove : thistle)(F, x, y, z, r);
  }
  // 满坡的抽穗的草：成片地长（种子穗发黄发褐，高出一般的草一截），放羊的地方少
  const nSeed = makeNoise(515); let nSH = 0;
  for (let i = 0; i < 150000; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 200, x = 10 + Math.cos(a) * d, z = -5 + Math.sin(a) * d, q = nSeed.fbm(x / 8, z / 8, 3);
    if (q < 0.62 || r() > (q - 0.62) * 3 || land.pathSdf(x, z) > 0.3 || land.wearAt(x, z) > 0.05 || r() < land.grazed(x, z) * 0.8) continue;
    const y = gy(x, z); if (y < WATER_Y + 0.1) continue;
    land.grassColor(x, z, gc); const m = 1 + ((r() * 3) | 0);
    for (let j = 0; j < m; j++) { const v = 0.8 + r() * 0.3; G.add(x + (r() - 0.5) * 0.4, y, z + (r() - 0.5) * 0.4, 0.4 + r() * 0.33, 0.15 + r() * 0.35, [gc.r * v * 1.15, gc.g * v, gc.b * v * 0.7], 3, r); nSH++; }
  }
  // 树底下的蕨
  for (const [tx, tz, tr] of F.treeAt) { const n = Math.round(tr * 1.6); for (let k = 0; k < n; k++) { const a = r() * TAU, d = 0.6 + r() * tr * 0.75, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (land.pathSdf(x, z) < 0.3 && land.grazed(x, z) < 0.3 && gy(x, z) > WATER_Y + 0.1) (r() > 0.3 ? fern : dock)(F, x, gy(x, z), z, r); } }
  // 水边的芦苇和香蒲
  const reedC = [0.085, 0.19, 0.05]; let nR = 0;
  for (let i = 0; i < 9000; i++) {
    const a = r() * TAU, k = 0.7 + r() * 0.75, x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k, y = gy(x, z);
    if (y < WATER_Y - 0.22 || y > WATER_Y + 0.4 || land.pathSdf(x, z) > 0.4 || zones.patch(x * 3, z * 3) < 0.42) continue;
    const h = 0.8 + r() * 0.9, v = 0.8 + r() * 0.5; nR++;
    for (let j = 0; j < 2; j++) G.add(x + (r() - 0.5) * 0.1, Math.max(y, WATER_Y - 0.05), z + (r() - 0.5) * 0.1, h * (0.75 + 0.3 * r()), 0.05 + r() * 0.16, [reedC[0] * v, reedC[1] * v, reedC[2] * v], 1, r);
    if (r() < 0.22) { G.add(x, Math.max(y, WATER_Y - 0.05), z, h * 1.05, 0, [0.14, 0.2, 0.07], 2, r); F.dot(x, Math.max(y, WATER_Y - 0.05) + h * 1.0, z, 0.02, 4.5, 0x4a2c18); }
  }

  // ---------- 花
  const leafG = hexRGB(0x4c8a2a);
  for (const f of spots.flowers || []) {
    const [x, y, z] = f.p;
    if (f.leaf) { const nl = Math.max(3, Math.round(f.r * f.r * 80 * f.leaf)); for (let i = 0; i < nl; i++) { const a = r() * TAU, d = Math.sqrt(r()) * f.r, v = 0.7 + r() * 0.5; F.can.card(x + Math.cos(a) * d, y + f.h * (0.2 + r() * 0.55), z + Math.sin(a) * d, 0.17 + r() * 0.13, (r() - 0.5) * 0.5, 0.9, (r() - 0.5) * 0.5, [leafG[0] * v, leafG[1] * v, leafG[2] * v], 0.25, r, 0); } }
    for (let i = 0; i < f.n * 2; i++) { const a = r() * TAU, d = Math.sqrt(r()) * f.r; flower(x + Math.cos(a) * d, y + f.h * (0.7 + r() * 0.5), z + Math.sin(a) * d, 0.017 + r() * 0.016, 0.6, r() > 0.86 ? 0xf5f2ea : f.col); }
  }
  // 草场里的野花：成片的，黄的毛茛、白的雏菊，荒草斑块里有红的罂粟，树下有蓝的
  const nF = makeNoise(88);
  for (let i = 0; i < 46000; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 200, x = 10 + Math.cos(a) * d, z = -5 + Math.sin(a) * d, p = nF.fbm(x / 14, z / 14, 2);
    if (p < 0.55 || land.pathSdf(x, z) > 0.4 || land.grazed(x, z) > 0.5) continue;
    const y = gy(x, z); if (y < WATER_Y + 0.1) continue;
    const q = nF.n2(x / 23 + 50, z / 23), col = q > 0.72 ? 0xd03a2a : q > 0.45 ? 0xf2dc4a : q > 0.18 ? 0xf6f3ea : 0x6a82d8;
    const hh = 0.2 + land.meadow(x, z) * 0.3 + r() * 0.35;
    fc.set(col).multiplyScalar(0.62);   // 花不要比阳光下的草亮太多，否则在暗处像一个个光点
    G.add(x, y, z, hh, 0.04 + r() * 0.08, [0.20, 0.30, 0.12], 2, r);   // 花茎：没有茎的花看起来是飘在草上的小球
    F.dot(x, y + hh, z, 0.017 + r() * 0.013, 0.6, fc.getHex());
  }
  const inst = (arr, geo, name) => {
    const n = arr.length / 8, m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) { const o = i * 8, s = arr[o + 3]; m4.compose(new V3(arr[o], arr[o + 1], arr[o + 2]), q, new V3(s, s * arr[o + 4], s)); m.setMatrixAt(i, m4); m.setColorAt(i, fc.setRGB(arr[o + 5], arr[o + 6], arr[o + 7])); }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.name = name; return m;
  };

  // 漫过墙顶的野草、蕨、白花
  const rv = rng(445), start=(plan.lStart ?? 141)-9;
  for (let i = 0; i < 1600; i++) {
    const t = start - 4 + rv()*29, a = land.lanePoint(t);
    const d = (rv()<.5?-1:1) * (1.58 + rv()*.65);
    const x = a.x + Math.cos(a.yaw)*d, z = a.z - Math.sin(a.yaw)*d;
    const y = gy(x,z), size = .45+rv()*.62;
    if (i%15 === 0) fern(F,x,y,z,rv,size);
    if (i%26 === 0) parsley(F,x,y,z,rv);
    if (i%14 === 0) dock(F,x,y,z,rv,size*.72);
    for (let j=0;j<3;j++) G.add(x,y,z,size*.65,.62+rv()*.75,[.175,.212,.073],0,rv);
  }
  // 路堑上长出墙外的草，根在砌石背后，风吹向路中。
  for(let i=0;i<27500;i++){
    const p=land.lanePoint(start-4+rv()*29);
    const side=rv()<.5?-1:1,d=side*(1.47+rv()*1.21);
    const x=p.x+Math.cos(p.yaw)*d,z=p.z-Math.sin(p.yaw)*d;
    const y=Math.max(gy(x,z),p.y+.91);
    const v=(.64+rv()*.76)*(.82+.25*Math.sin(z*1.3+x*2.4));
    const color=[.134*v,.174*v,.068*v];
    G.add(x,y-.07,z,.51+rv()*.58,.24+rv()*.95,color,5,rv);
  }
  for(let i=0;i<1560;i++) {
    const p=land.lanePoint(start-4+rv()*29),side=rv()<.5?-1:1;
    const a=1.21+rv()*.34,x=p.x+side*a*Math.cos(p.yaw),z=p.z-side*a*Math.sin(p.yaw);
    if(Math.sin(x*1.61-z*2.33)>.39) continue;
    const v=.54+rv()*.41;
    F.can.card(x,p.y+.93+rv()*.26,z,.21+rv()*.38,0,.9,.12,[.091*v,.133*v,.036*v],.26,rv);
  }
  // 墙脚背阴处的碎叶，挡住路肩与石块之间的缝隙。
  for(let i=0;i<2700;i++) {
    const p=land.lanePoint(start-4+rv()*29);
    const d=(rv()<.5?-1:1)*(1.046+rv()*.26);
    const x=p.x+Math.cos(p.yaw)*d,z=p.z-Math.sin(p.yaw)*d;
    if(i%24===0) fern(F,x,gy(x,z),z,rv,.31);
    G.add(x,gy(x,z)-.02,z,.044+rv()*.19,.4+rv()*.9,[.046,.067,.016],5,rv);
  }
  // ---------- 远处山上的树：近一些的是"一个深色的团 + 十几张大叶片"，再远就只有团
  const rd = rng(404), farCol = hexRGB(0x355a26);
  for (let i = 0; i < 900; i++) {
    const a = rd() * TAU, d = 250 + rd() * rd() * 1500, cx = Math.cos(a) * d, cz = Math.sin(a) * d, n = 1 + ((rd() * 6) | 0), line = rd() > 0.6, la = rd() * TAU;
    for (let k = 0; k < n; k++) {
      const x = cx + (line ? Math.cos(la) * k * 9 : (rd() - 0.5) * 40), z = cz + (line ? Math.sin(la) * k * 9 : (rd() - 0.5) * 40), s = 3 + rd() * 3.5 + d * 0.003, y = land.groundY(x, z), v = 0.75 + rd() * 0.45, sy = s * (0.8 + rd() * 0.6);
      kit.add('core', sphG(1, 8, 6), T(x, y + sy * 0.75, z, rd() * 3, 0, 0, [s * 0.8, sy * 0.8, s * 0.8]), new THREE.Color(0.036 * v, 0.085 * v, 0.03 * v));
      if (d < 700) { const c = new V3(x, y + sy * 0.8, z); cluster(F, c, s, sy / s, 16, s * 0.85, [farCol[0] * v, farCol[1] * v, farCol[2] * v], rd, c, s, { sway: 0, ground: y, tone: 0.8 }); }
    }
  }
  const uTime = land.uniforms.uTime, group = new THREE.Group(); group.name = 'flora';
  const bt = barkTex(); bt.repeat.set(2, 1);   // limb 给的 uv 是米：一张树皮图对应绕树 0.5 米、沿树 1 米
  const mats = { bark: weather(new THREE.MeshStandardMaterial({ map: bt, vertexColors: true, roughness: 1 }), { mottle: 0.2, grain: 0.1, streak: 0.12, lichen: 0.2, moss: 0.4, scale: 1.8 }), core: new THREE.MeshLambertMaterial({ vertexColors: true }) };
  const stats = { trees: trees.length, cards: F.can.n, hedgerows: hedgerows.length, hedgeShrubs, thickets, shrubs: nShrub, ivyLeaves: iv.length / 8, tussocks: nT, seedHeads: nSH, weeds: nW, reeds: nR, tufts: G.a.length / 10, flowers: FL.length / 8, wild: FW.length / 8 };
  group.add(kit.build(mats), F.can.mesh(leafMat(foliageAtlas(), uTime)), inst(FL, new THREE.SphereGeometry(1, 6, 4), 'flowers'), inst(FW, new THREE.OctahedronGeometry(1, 0), 'wildflowers'));
  return { group, tufts: G, zones, stats, thicketAt, hedgerows, treeAt: F.treeAt };
}
