// 近景的地面：贫瘠、被风吹秃的干草坡——实例化的草叶，混着四种植株，和散落的石头。
//   0 长叶草丛（稀、蓬乱，夹着灰白的枯叶，有的被风压倒）
//   1 低矮发黑的灌丛垫
//   2 贴地的短草茬（8–20 厘米，浅色、硬，几乎不随风动）
//   3 细硬的草茎，顶上一个穗子，高出周围，稀稀落落
// 哪一种占上风由一张大尺度噪声决定（一片一片的），其余几种零星夹杂；植株之间露出土、碎石和灰色的地衣。
// 铺在两处：骑行路线最后一段两侧的走廊（第二个镜头和结尾），以及第一个镜头机位前方的一个扇形。
// 其余地方是地形材质自己的枯草色，颜色对得上。
//
// 开销上的三件事（草叶是近景里最贵的一项）：
//   1. 草叶按 40 米的格子分成一块块，各有包围球：视野外的块（包括另一个镜头用的那一片）整块不提交。
//   2. 深度在顶点着色器里按对数深度算好，片元里不再写 gl_FragDepth：写了它显卡就不能在着色之前做深度测试，
//      被前面的草挡住的草也要完整着色。草叶的三角形很小，逐顶点算与逐片元算的差别在毫米量级。
//   3. 每一块里的草叶按"从镜头往远处"的顺序排好（走廊按里程，扇形按离第一个镜头机位的距离），块与块之间
//      three.js 也按远近排：近的先画，远处被挡住的草叶在深度测试时就被丢掉。
import * as THREE from 'three';
import { ridePoint, SHOT1 } from './world.js';
import { rng, fbm, smoothstep } from './noise.js';
import { VERT_PARS, VERT_END, FRAG_COMMON, FRAG_END, withShared } from './glsl.js';

const GRASS_VERT = /* glsl */`
${VERT_PARS}
uniform float uTime;
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
uniform float logDepthBufFC;
#endif
attribute vec3 iPos;
attribute vec4 iPar;   // facing angle, height, width, tint
attribute vec3 iLean;  // lean (x, z) away from the middle of the plant, kind (0 tussock, 1 dark scrub, 2 short turf, 3 seed stalk)
varying float vH;
varying float vTint;
varying float vKind;
varying float vGust;
void main() {
  float h = position.y;
  float kind = iLean.z;
  float stalk = step(2.5, kind);
  // a seed stalk: a thin stem for three quarters of its height, then a spindle-shaped head
  float hs = mix(h, h < 0.4 ? h * 2.14 : 0.75 + (h - 0.35) * 0.385, stalk);
  float wk = mix(1.0, h < 0.4 ? 1.0 : 3.2, stalk);
  vec2 face = vec2(cos(iPar.x), sin(iPar.x));
  float dist = distance(cameraPosition, iPos);
  float width = iPar.z * wk * (1.0 + dist * 0.045);
  // how much each kind gives to the wind: turf and scrub hardly move, stalks nod
  float stiff = kind < 0.5 ? 1.0 : kind < 1.5 ? 0.15 : kind < 2.5 ? 0.25 : 1.3;
  // wind: gusts that travel over the slope, and each blade's own flutter
  vec2 wdir = normalize(vec2(-0.8, 0.6));
  float gust = sin(dot(iPos.xz, wdir) * 0.09 - uTime * 2.3) * 0.5 + sin(dot(iPos.xz, vec2(0.031, 0.047)) - uTime * 0.9) * 0.5;
  float flut = sin(uTime * 6.0 + iPos.x * 3.1 + iPos.z * 1.7) * 0.10;
  vec2 bend = iLean.xy + wdir * (0.16 + gust * 0.18 + flut) * stiff;
  float lean = length(bend);
  vec3 p = iPos + vec3(face.x, 0.0, face.y) * position.x * width * mix(1.0 - h * 0.86, 1.0, stalk);
  // the blade arcs over: it travels out along the bend and droops by the same amount
  p.y += hs * iPar.y * (1.0 - 0.45 * lean * lean * hs);
  p.xz += bend * hs * hs * iPar.y;
  vPos = p;
  vNor = normalize(vec3(-bend.x * 0.6, 1.0, -bend.y * 0.6));
  vH = hs; vTint = iPar.w; vKind = kind; vGust = gust;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  ${VERT_END}
  // logarithmic depth at the vertex (the same value the other materials write per fragment); the fragment shader
  // leaves gl_FragDepth alone, so the depth test can reject hidden blades before they are shaded
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
    gl_Position.z = (log2(max(1e-6, 1.0 + gl_Position.w)) * logDepthBufFC - 1.0) * gl_Position.w;
  #endif
}`;
const GRASS_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vPos;
varying vec3 vNor;
varying float vH;
varying float vTint;
varying float vKind;
varying float vGust;
void main() {
  // dry tussock: dark, a little olive at the root, straw to bleached at the tips; some blades long dead and grey
  vec3 root = vec3(0.070, 0.058, 0.028);
  vec3 base = vec3(0.190, 0.170, 0.070);
  vec3 tip = mix(vec3(0.640, 0.490, 0.210), vec3(0.760, 0.640, 0.360), smoothstep(0.2, 0.9, vTint));
  tip = mix(tip, vec3(0.440, 0.410, 0.350), smoothstep(0.93, 1.0, vTint));
  vec3 alb = mix(root, base, smoothstep(0.0, 0.12, vH));
  alb = mix(alb, tip, smoothstep(0.08, 0.55, vH));
  // far off, a tussock shows its sunlit tips and hides its dark base
  alb = mix(alb, tip, smoothstep(40.0, 260.0, distance(cameraPosition, vPos)) * 0.55);
  if (vKind > 0.5) {
    if (vKind < 1.5) alb = mix(vec3(0.050, 0.045, 0.025), vec3(0.150, 0.125, 0.070), vH);           // dark scrub
    else if (vKind < 2.5) alb = mix(vec3(0.110, 0.100, 0.070), mix(vec3(0.600, 0.560, 0.420), vec3(0.480, 0.440, 0.320), vTint), smoothstep(0.0, 0.6, vH));   // pale stubble
    else alb = mix(mix(vec3(0.200, 0.160, 0.080), vec3(0.480, 0.390, 0.210), smoothstep(0.0, 0.5, vH)), mix(vec3(0.300, 0.200, 0.100), vec3(0.420, 0.330, 0.180), vTint), smoothstep(0.72, 0.8, vH));   // stem, rusty seed head
  }
  float hay = texture2D(uNoise2, vPos.xz / 23.0).r;
  alb *= vec3(0.87, 0.75, 0.71) * (0.46 + 0.76 * hay + vGust * 0.12 * vH);
  float vis = (0.22 + 0.74 * cloudShadow(vPos)) * shadowPCF(uNearShadow, uNearShadowMat, vPos, 0.004, 1.0 / 1024.0);
  vec3 col = lotrShade(alb, normalize(vNor), mix(0.40, 1.0, vH), vis);
  // sunlight through the blades
  vec3 V = normalize(cameraPosition - vPos);
  col += alb * uSunCol * vis * 0.35 * pow(max(dot(-V, uSunDir), 0.0), 3.0) * vH;
  col = applyFog(col, cameraPosition, vPos);
  gl_FragColor = vec4(col, 1.0);
  // no FRAG_END here: depth comes from the vertex shader (see above)
}`;

const ROCK_VERT = /* glsl */`
${VERT_PARS}
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vPos = wp.xyz;
  vNor = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
  ${VERT_END}
}`;
const ROCK_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vPos;
varying vec3 vNor;
void main() {
  vec3 N = normalize(vNor);
  float n = texture2D(uNoise2, vPos.xz / 3.1 + vPos.y / 2.3).g, m = texture2D(uNoise2, vPos.xz / 0.7).b;
  vec3 alb = mix(vec3(0.069, 0.062, 0.048), vec3(0.23, 0.216, 0.19), n) * (0.8 + 0.4 * m);
  alb = mix(alb, vec3(0.42, 0.41, 0.36), smoothstep(0.55, 0.9, N.y) * smoothstep(0.5, 0.75, m) * 0.6);   // pale lichen on top
  float bed = fract((vPos.y + 0.21 * vPos.x + 0.12 * vPos.z + 0.07 * n) * 5.2);
  alb *= 0.64 + 0.36 * smoothstep(0.0, 0.24, bed);
  float vis = (0.22 + 0.74 * cloudShadow(vPos)) * shadowPCF(uNearShadow, uNearShadowMat, vPos + N * 0.05, 0.004, 1.0 / 1024.0);
  vec3 col = lotrShade(alb, N, 0.55 + 0.45 * smoothstep(-0.2, 0.6, N.y), vis);
  col = applyFog(col, cameraPosition, vPos);
  gl_FragColor = vec4(col, 1.0);
  ${FRAG_END}
}`;

/** 走廊：沿路线 s 从 S0 到 S1，左右各 LAT 米。 */
const S0 = 422, S1 = 648, LAT = 29;
/**
 * 第一个镜头机位前方的扇形：半径 WR0..WR1 米，朝向两侧各 WSPAN 弧度。
 * 镜头跟着骑手从西北偏北横摇到西南（视线左右各约 44 度），再加上画面半宽约 33 度。
 * 骑手在这个镜头里跑的那段路（离镜头 65–120 米）也在扇形里。
 */
const WR0 = 4, WR1 = 360, WSPAN = 1.36;
const MAX = 1430000;
/** 草叶分块的格子边长（米）。 */
const CELL = 40;

export function buildGround(shared, groundY) {
  const group = new THREE.Group(); group.name = 'ground';
  const rnd = rng(77);
  const cam = ridePoint(SHOT1.s, SHOT1.lat), RS = ridePoint(0), RD = { x: ridePoint(1).x - RS.x, z: ridePoint(1).z - RS.z };
  // 第一个镜头朝西看（看向山）：扇形的中线
  const wa = (Math.atan2(-0.875, -0.479) + Math.atan2(0.446, -0.882) - 2 * Math.PI) / 2;

  // ---- 石头：路线两侧不挡路；扇形里也撒一些
  const rocks = [];
  // Weathered outcrops at the near edge of the first pan.
  for (let i = 0; i < 9; i++) {
    const p = ridePoint(71 + 1.5 * Math.cos(4 * i) - i * 0.64, -45 + 2.1 * Math.sin(7 * i));
    rocks.push({ x: p.x, z: p.z, size: 1.53 + 0.48 * Math.sin(i * 3.5) });
  }
  for (let i = 0; i < 46; i++) {
    const s = S0 + rnd() * (S1 - S0), side = rnd() < 0.5 ? -1 : 1, lat = side * (5 + rnd() * rnd() * 40), size = 0.25 + rnd() * rnd() * 1.5;
    const p = ridePoint(s, lat); rocks.push({ x: p.x, z: p.z, size: s > 550 && Math.abs(lat) < 16 ? size * 0.22 : size });
  }
  // 小石头：一窝一窝的，路上也有（小得不碍马蹄）
  for (let i = 0; i < 260; i++) {
    const s = S0 + rnd() * (S1 - S0), lat = (rnd() * 2 - 1) * 30, p = ridePoint(s, lat);
    if (fbm(p.x * 0.05 + 1.1, p.z * 0.05 - 4.2, 2) < 0.48) continue;
    rocks.push({ x: p.x, z: p.z, size: 0.07 + 0.25 * rnd() * rnd() });
  }
  for (let i = 0; i < 24; i++) {
    const r = 12 + rnd() * 200, a = wa + (rnd() * 2 - 1) * WSPAN, size = (0.3 + rnd() * rnd() * 1.4) * (1 + r / 200);
    const x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r;
    if (Math.abs((x - RS.x) * -RD.z + (z - RS.z) * RD.x) < 8) continue;   // 不放在骑手跑的路上
    rocks.push({ x, z, size });
  }
  {
    const g = new THREE.IcosahedronGeometry(1, 2), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = 0.72 + 0.55 * fbm(x * 1.3 + 4.1 + y * 0.7, z * 1.3 + y * 0.9, 3);
      // Flat, dipping beds and chipped edges in the exposed shale.
      const cap = Math.min(y * k, 0.73 + x * 0.25 + z * 0.08);
      pos.setXYZ(i, x * k * 1.16, cap * 0.77, z * k * 0.86);
    }
    g.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: withShared(shared), vertexShader: ROCK_VERT, fragmentShader: ROCK_FRAG }), rocks.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    rocks.forEach((r, i) => {
      e.set(rnd() * 0.5, rnd() * 6.28, rnd() * 0.5); q.setFromEuler(e);
      sv.set(r.size * (0.8 + rnd() * 0.6), r.size * (0.6 + rnd() * 0.5), r.size * (0.8 + rnd() * 0.6));
      pv.set(r.x, groundY(r.x, r.z) + r.size * 0.12, r.z); m.compose(pv, q, sv); mesh.setMatrixAt(i, m);
    });
    mesh.frustumCulled = false; group.add(mesh);
  }
  const inRock = (x, z) => {
    for (const r of rocks) { const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz < r.size * r.size * 0.7) return true; }
    return false;
  };

  // ---- 草
  const iPos = new Float32Array(MAX * 3), iPar = new Float32Array(MAX * 4), iLean = new Float32Array(MAX * 3), iReg = new Uint8Array(MAX);
  let n = 0, region = 0;   // region：0 走廊和坡顶（第二个镜头），1 扇形（第一个镜头）
  const blade = (x, z, face, hgt, wid, tint, lx, lz, kind) => {
    if (n >= MAX) return;
    iReg[n] = region;
    iPos[n * 3] = x; iPos[n * 3 + 1] = groundY(x, z) - 0.03; iPos[n * 3 + 2] = z;
    iPar[n * 4] = face; iPar[n * 4 + 1] = hgt; iPar[n * 4 + 2] = wid; iPar[n * 4 + 3] = tint;
    iLean[n * 3] = lx; iLean[n * 3 + 1] = lz; iLean[n * 3 + 2] = kind;
    n++;
  };
  /** 一丛长叶草：根部挤在一个小圆里，草叶从中心向外弯出去；稀、蓬乱，不少枯叶，有的被风压倒。 */
  const tussock = (x, z, scale, budget) => {
    const cover = fbm(x * 0.045 + 9.3, z * 0.045 + 2.1, 3), dry = fbm(x * 0.013, z * 0.013 + 5.5, 2);
    const flat = rnd() < 0.18;
    const size = (0.45 + 0.9 * cover) * (0.6 + 0.7 * rnd());
    const rad = (0.07 + 0.14 * size) * scale, ht = (0.21 + 0.32 * size) * (flat ? 0.55 : 1);
    const nb = Math.max(3, Math.round(budget * (0.4 + 0.7 * size * rnd())));
    const tint0 = (dry - 0.35) * 2.2;
    for (let b = 0; b < nb; b++) {
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd()) * rad, ox = Math.cos(a) * rr, oz = Math.sin(a) * rr;
      const out = 0.35 + 0.65 * rr / rad, lk = (flat ? 0.9 + 0.5 * rnd() : 0.25 + 0.75 * rnd()) * out;
      const la = a + (rnd() - 0.5) * (flat ? 0.5 : 1.2);
      const tint = rnd() < 0.22 ? 0.97 : Math.min(0.92, Math.max(0, tint0 + (rnd() - 0.5) * 0.8));
      blade(x + ox, z + oz, rnd() * 6.2832, ht * (0.4 + 0.75 * rnd()), 0.015 + rnd() * 0.020, tint, Math.cos(la) * lk, Math.sin(la) * lk, 0);
    }
  };
  /** 低矮发黑的灌丛垫：许多短而宽的叶片挤成一个圆垫。 */
  const scrub = (x, z, scale) => {
    const rad = (0.15 + 0.2 * rnd()) * scale, ht = 0.2 + 0.18 * rnd(), nb = 14 + Math.floor(rnd() * 10);
    for (let b = 0; b < nb; b++) {
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd()) * rad, lk = 0.2 + 0.6 * rr / rad;
      blade(x + Math.cos(a) * rr, z + Math.sin(a) * rr, rnd() * 6.2832, ht * (0.6 + 0.5 * rnd()), 0.03 + rnd() * 0.03, rnd(), Math.cos(a) * lk, Math.sin(a) * lk, 1);
    }
  };
  /** 贴地的短草茬：一小撮又短又硬的浅色草。 */
  const turf = (x, z, scale) => {
    const rad = (0.04 + 0.08 * rnd()) * scale, ht = 0.08 + 0.12 * rnd(), nb = 7 + Math.floor(rnd() * 8), tint = rnd();
    for (let b = 0; b < nb; b++) {
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd()) * rad, lk = 0.1 + 0.45 * rnd();
      blade(x + Math.cos(a) * rr, z + Math.sin(a) * rr, rnd() * 6.2832, ht * (0.6 + 0.6 * rnd()), (0.012 + rnd() * 0.012) * Math.sqrt(scale), tint, Math.cos(a) * lk, Math.sin(a) * lk, 2);
    }
  };
  /** 几根细硬的草茎，顶上带穗，高出周围的草。 */
  const stalks = (x, z, scale) => {
    const nb = 1 + Math.floor(rnd() * 4), ht = 0.45 + 0.5 * rnd();
    for (let b = 0; b < nb; b++) {
      const a = rnd() * 6.2832, rr = rnd() * 0.1, la = rnd() * 6.2832, lk = 0.04 + 0.22 * rnd();
      blade(x + Math.cos(a) * rr, z + Math.sin(a) * rr, rnd() * 6.2832, ht * (0.75 + 0.4 * rnd()), (0.0035 + rnd() * 0.0025) * Math.sqrt(scale), rnd(), Math.cos(la) * lk, Math.sin(la) * lk, 3);
    }
  };
  /** 草茎之间零星倒伏的枯草。 */
  const stray = (x, z) => {
    const dry = fbm(x * 0.013, z * 0.013 + 5.5, 2), a = rnd() * 6.2832, lk = 0.5 + 0.6 * rnd();
    blade(x, z, rnd() * 6.2832, 0.10 + 0.2 * rnd(), 0.010 + rnd() * 0.010, Math.min(0.97, Math.max(0, (dry - 0.3) * 2 + (rnd() - 0.5) * 0.8)), Math.cos(a) * lk, Math.sin(a) * lk, 0);
  };
  /**
   * 一处植株：先看这里有没有东西长（一张不均匀的"疏密"噪声：有的地方一簇簇挤着，有的地方几乎全秃），
   * 再看哪一种占上风（一片一片的），七成长占上风的那种，三成是别的。
   */
  const plant = (x, z, scale, budget) => {
    const dens = fbm(x * 0.028 + 3.3, z * 0.028 - 7.7, 3) + (fbm(x * 0.2, z * 0.2 + 9.9, 2) - 0.5) * 0.25;
    if (rnd() > 0.49 + 0.51 * smoothstep(0.32, 0.62, dens)) return;
    if (inRock(x, z)) return;
    const m = fbm(x * 0.045 - 5.1, z * 0.045 + 12.7, 3);
    const dom = m < 0.36 ? 2 : m < 0.61 ? 0 : (m < 0.70 ? 3 : 1);
    let k = dom;
    if (rnd() < 0.32) { const r = rnd(); k = r < 0.38 ? 2 : r < 0.68 ? 0 : r < 0.9 ? 3 : 1; }
    if (k === 0) tussock(x, z, scale, budget);
    else if (k === 1) scrub(x, z, scale);
    else if (k === 2) { turf(x, z, scale); if (rnd() < 0.75) turf(x + (rnd() - 0.5) * 0.4, z + (rnd() - 0.5) * 0.4, scale); }
    else { stalks(x, z, scale); if (rnd() < 0.5) turf(x, z, scale); }
  };

  // 走廊：靠近路线处稍密，往两侧变疏
  {
    const area = (S1 - S0) * LAT * 2, tries = Math.floor(area * 8.7);
    for (let i = 0; i < tries && n < MAX - 300000; i++) {
      const s = S0 + rnd() * (S1 - S0), lat = (rnd() * 2 - 1) * LAT, al = Math.abs(lat - 1.5);
      const keep = smoothstep(29, 6, al);
      const p = ridePoint(s, lat);
      if (rnd() < keep * 0.35) stray(p.x, p.z);
      if (rnd() > keep) continue;
      plant(p.x, p.z, 1, 6 + 9 * keep);
    }
  }
  // 勒马处（坡顶前后）离镜头最近，多种一些：一簇簇的草与秃地相间，而不是一片光秃
  {
    for (let i = 0; i < 43000 && n < MAX - 300000; i++) {
      const s = 545 + rnd() * 90, lat = (rnd() * 2 - 1) * 22, p = ridePoint(s, lat);
      if (rnd() < 0.3) stray(p.x, p.z);
      plant(p.x, p.z, 1, 10);
    }
  }
  // 扇形：越远越疏，植株放大一点，屏幕上的密度大致不变
  region = 1;
  {
    for (let r = WR0; r < WR1;) {
      const sp = 0.48 * Math.max(1, r / 28), da = sp / r;
      for (let a = wa - WSPAN; a < wa + WSPAN; a += da) {
        const rr = r + (rnd() - 0.5) * sp, aa = a + (rnd() - 0.5) * da;
        const x = cam.x + Math.cos(aa) * rr, z = cam.z + Math.sin(aa) * rr;
        if (rr < 12 && rnd() < 0.4) stray(x, z);
        const fade = 1 - Math.max(0, (rr - WR1 * 0.8) / (WR1 * 0.2));   // 外缘渐渐变稀，与地面接上
        if (rnd() > fade) continue;
        plant(x, z, Math.sqrt(Math.max(1, rr / 28)), 10);
      }
      r += sp;
    }
  }

  // ---- 分块、排序、建网格
  // 排序用的"远近"：走廊按沿路线的里程（第二个镜头始终从后往前看），扇形按离第一个镜头机位的距离
  const rl = Math.hypot(RD.x, RD.z), far = new Float32Array(n), cells = new Map();
  for (let i = 0; i < n; i++) {
    const x = iPos[i * 3], z = iPos[i * 3 + 2];
    far[i] = iReg[i] ? Math.hypot(x - cam.x, z - cam.z) : ((x - RS.x) * RD.x + (z - RS.z) * RD.z) / rl;
    const key = iReg[i] * 1e8 + (Math.floor(x / CELL) + 5000) * 10000 + (Math.floor(z / CELL) + 5000);
    let c = cells.get(key);
    if (!c) cells.set(key, c = []);
    c.push(i);
  }
  // 一片草叶：三段，七个顶点（x 是横向 -0.5..0.5，y 是沿叶片 0..1）；所有的块共用
  const bladePos = new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0.35, 0, 0.5, 0.35, 0, -0.5, 0.7, 0, 0.5, 0.7, 0, 0, 1, 0]), 3);
  const bladeIdx = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]), 1);
  const material = new THREE.ShaderMaterial({ uniforms: withShared(shared), vertexShader: GRASS_VERT, fragmentShader: GRASS_FRAG, side: THREE.DoubleSide });
  let chunks = 0;
  for (const list of cells.values()) {
    const ids = Uint32Array.from(list).sort((a, b) => far[a] - far[b]), m = ids.length;
    const cp = new Float32Array(m * 3), cr = new Float32Array(m * 4), cl = new Float32Array(m * 3);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let q = 0; q < m; q++) {
      const i = ids[q], x = iPos[i * 3], y = iPos[i * 3 + 1], z = iPos[i * 3 + 2];
      cp[q * 3] = x; cp[q * 3 + 1] = y; cp[q * 3 + 2] = z;
      cr[q * 4] = iPar[i * 4]; cr[q * 4 + 1] = iPar[i * 4 + 1]; cr[q * 4 + 2] = iPar[i * 4 + 2]; cr[q * 4 + 3] = iPar[i * 4 + 3];
      cl[q * 3] = iLean[i * 3]; cl[q * 3 + 1] = iLean[i * 3 + 1]; cl[q * 3 + 2] = iLean[i * 3 + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', bladePos); geo.setIndex(bladeIdx);
    geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(cp, 3));
    geo.setAttribute('iPar', new THREE.InstancedBufferAttribute(cr, 4));
    geo.setAttribute('iLean', new THREE.InstancedBufferAttribute(cl, 3));
    geo.instanceCount = m;
    // 包围球：这一块的草根加上草叶的高度和被风吹弯的余量
    const c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2 + 0.5, (z0 + z1) / 2);
    geo.boundingSphere = new THREE.Sphere(c, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 2.5);
    const grass = new THREE.Mesh(geo, material);
    grass.matrixAutoUpdate = false; grass.name = 'grass'; group.add(grass);
    chunks++;
  }
  return { group, blades: n, chunks };
}
