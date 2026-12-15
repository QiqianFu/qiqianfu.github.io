// 地形：六块由粗到细的高度网格（远景 128 米一格 → 骑手脚下 0.9 米一格），三张烘焙的"山体阴影 + 遮蔽"贴图，
// 河面，以及按坡度 / 相对高度 / 冲沟给地表上色的材质（枯草、裸土、山腰的树林、碎石坡、粗糙的岩壁、脊线附近沟里的雪），
// 再加上山腰上实例化的低模树（trees.js）。
//
// 细的一块盖在粗的一块上面：粗网格落在细网格内部的顶点被整体下沉，所以不会互相穿插。
//
// 开销：地形覆盖大半个画面、着色又重，所以要让被挡住的地面像素不着色——
//   1. 地形最后画（在白城、草、骑手、树之后），而且从细到粗、每一块里从近到远画；
//   2. 深度在顶点里按对数深度算，片元不写 gl_FragDepth（写了它显卡就不能在着色之前做深度测试）。
//      逐顶点插值的对数深度在三角形中间比真实值略远：0.9 米的格子在 3.5 米处约差 5 厘米，10 米处约 1 厘米，
//      再远可以忽略；只会让埋在地面以下几厘米的东西（草根）多露一点，不会把地面上的东西挡掉。
//      机位落在粗网格的大三角形上时（只有用 demo.view 换机位才会）这个近似不可靠，那时换回逐片元写深度的材质。
import * as THREE from 'three';
import { heightAt, ridePoint, CITY, CITY_DIR, HILL, RIDE_DIR, SHOT1, SUN_DIR, WATER_Y } from './world.js';
import { T } from './timeline.js';
import { RELIEF, EROSION } from './relief.js';
import { clamp01 } from './noise.js';
import { buildTrees, prepareForest, FOREST_GLSL, TERR_LIGHT_GLSL } from './trees.js';
import { preparePlain, PLAIN_GLSL } from './plain.js';
import { prepareSnow, SNOW_GLSL } from './snow.js';
import { VERT_PARS, VERT_END, FRAG_COMMON, FRAG_END, withShared } from './glsl.js';

const FAR = { x0: -33000, z0: -30000, x1: 31000, z1: 34000, step: 128, lod: 0, sink: 700 };
const MID = { x0: -7400, z0: -13000, x1: 6000, z1: 9000, step: 20, lod: 0, sink: 160 };   // 与 relief.js 里山体缓存格子（LAT）对齐：改这里要一起改那里
/** 近处的山（第一个镜头里的山墙、白城背后的主峰与山肩），与 relief.js 里 10 米的山体格子同一范围。 */
const CITYP = { x0: -2400, z0: -4600, x1: 1800, z1: 4400, step: 8, lod: 0, sink: 60 };
const n2c = { x: HILL.x + RIDE_DIR.x * 650, z: HILL.z + RIDE_DIR.z * 650 };
const NEAR2 = { x0: n2c.x - 1300, z0: n2c.z - 1540, x1: n2c.x + 1300, z1: n2c.z + 1300, step: 4, lod: 1, sink: 25 };
const n1c = { x: HILL.x + RIDE_DIR.x * 60, z: HILL.z + RIDE_DIR.z * 60 };
const NEAR1 = { x0: n1c.x - 270, z0: n1c.z - 270, x1: n1c.x + 270, z1: n1c.z + 270, step: 0.9, lod: 2, sink: 0 };
/** 第一个镜头的机位脚下、它前方（向西的大扇面）和骑手在这个镜头里跑过的那段路：草丛长在它上面。 */
const NEARA = { x0: 470, z0: -2440, x1: 1010, z1: -1790, step: 1.5, lod: 2, sink: 0, ref: ridePoint(SHOT1.s, SHOT1.lat) };
/** 每一块以及盖在它上面的更细的块。 */
const PATCHES = [[FAR, [MID]], [MID, [CITYP, NEAR2]], [CITYP, [NEAR2]], [NEAR2, [NEAR1, NEARA]], [NEAR1, []], [NEARA, []]];
/** groundY 的查询顺序：先问最细的。 */
const GROUND_ORDER = [NEAR1, NEARA, NEAR2, CITYP, MID];

const TERRAIN_VERT = /* glsl */`
${VERT_PARS}
attribute vec3 aInfo;
varying vec3 vInfo;
#if defined(FAST_DEPTH) && defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
#endif
void main() {
  vPos = position;
  vNor = normal;
  vInfo = aInfo;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  ${VERT_END}
  // logarithmic depth at the vertex; the fragment shader then leaves gl_FragDepth alone and hidden ground is not shaded
  #if defined(FAST_DEPTH) && defined(USE_LOGARITHMIC_DEPTH_BUFFER)
    gl_Position.z = (log2(max(1e-6, 1.0 + gl_Position.w)) * logDepthBufFC - 1.0) * gl_Position.w;
  #endif
}`;

const TERRAIN_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vPos;
varying vec3 vNor;
varying vec3 vInfo;             // x: gully (-1) .. ridge (+1) of the coarse erosion, y: how much this is mountain, z: height within the mountain (0 foot .. 1 crest)
uniform vec4 uCityPlace;        // city x, z, prow direction x, z
// Take derivatives before diverging at a cliff edge. Implicit mip selection
// inside conditional branches is undefined across mixed fragment quads.
vec3 dpX, dpY;
vec4 groundNoise(vec2 uv, float span) {
  return textureGrad(uNoise2, uv, dpX.xz / span, dpY.xz / span);
}
${TERR_LIGHT_GLSL}
${FOREST_GLSL}
${PLAIN_GLSL}
${SNOW_GLSL}

// one octave of the erosion pattern: stripes that run down the slope, blended from jittered points.
// returns (value, d/dx, d/dz) in cell units; dir is the unit vector across the slope.
// one point per cell within a quarter cell of its centre, weights (1 - d^2/R^2)^2 with R = 1.25 cells:
// every point outside the 3x3 block is further than R, so the pattern has no seams (same as relief.js)
vec3 erodeOct(vec2 p, vec2 dir, float salt) {
  vec2 ip = floor(p);
  vec3 va = vec3(0.0);
  float wt = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = ip + vec2(float(i), float(j));
    float hh = lotrHash(c + salt);
    vec2 q = p - c - 0.25 - 0.5 * vec2(hh, fract(hh * 37.719));
    float w = max(1.0 - dot(q, q) * 0.64, 0.0);
    w *= w;
    float ph = 6.2831853 * dot(q, dir);
    va += vec3(cos(ph), -sin(ph) * dir) * w;
    wt += w;
  }
  return va / wt;
}

void main() {
  vec3 P = vPos;
  vec3 N0 = normalize(vNor);
  vec3 N = N0;
  float dist = distance(cameraPosition, P);
  float mtn = vInfo.y;
  float cd0 = length(P.xz - uCityPlace.xy);
  dpX = dFdx(P);
  dpY = dFdy(P);
  float foot = max(length(abs(dpX) + abs(dpY)), 1e-3);   // one pixel, in metres, here

  float nL = groundNoise(P.xz / 2300.0 + 0.37, 2300.0).a;
  float nA = groundNoise(P.xz / 900.0, 900.0).r;
  float nB = groundNoise(P.xz / 97.0, 97.0).g;
  float nC = groundNoise(P.xz / 11.0, 11.0).b;

  // ---- the finer octaves of the erosion, continued here (gullies narrower than the mesh)
  float gully = vInfo.x;
  vec2 gr = -N0.xz / max(N0.y, 0.2);
  float gl = length(gr);
  if (mtn > 0.02 && gl > 0.04) {
    vec2 de = vec2(0.0);
    float a = ${(EROSION.amp * EROSION.gain ** EROSION.octaves).toFixed(3)}, L = ${(EROSION.L / 2 ** EROSION.octaves).toFixed(3)}, sig = 0.0, ws = 0.0;
    for (int o = 0; o < 1; o++) {
      float lodw = smoothstep(3.0, 7.0, L / foot);
      if (lodw <= 0.0) break;
      vec2 q = gr + de * 0.3;
      float ql = length(q);
      vec2 dir = vec2(-q.y, q.x) / max(ql, 1e-4);
      vec3 e = erodeOct(P.xz / L, dir, float(o) * 7.13);
      float aa = a * mtn * smoothstep(0.04, 0.32, ql) * lodw;
      de += aa * e.yz * 6.2831853 / L * 0.55;
      sig += aa * e.x; ws += a;
      a *= 0.46; L *= 0.5;
    }
    gully = mix(gully, sig / max(ws, 1e-3), 0.40 * smoothstep(0.0, 2.0, ws));
    vec2 g = gr + de;
    N = normalize(vec3(-g.x, 1.0, -g.y));
  }

  // detail normals from the noise (two scales; the fine one only close by)
  float e1 = 2.0, e2 = 0.25;
  float slope0 = 1.0 - N0.y;
  float steep = smoothstep(0.12, 0.42, slope0);
  float fine = 1.0 - smoothstep(60.0, 400.0, dist);
  vec2 g1 = vec2(0.0);
  if (steep < 1.0) g1 = vec2(groundNoise((P.xz + vec2(e1, 0.0)) / 97.0, 97.0).g - nB, groundNoise((P.xz + vec2(0.0, e1)) / 97.0, 97.0).g - nB);
  // rock relief: the gradient of a 3D noise, so that steep faces are not combed into stripes
  vec3 q3 = P / 140.0;
  float nD = 0.5;
  vec3 G = vec3(0.0);
  if (steep > 0.0) {
    nD = texture(uNoise3, q3).g;
    G = vec3(texture(uNoise3, q3 + vec3(0.012, 0.0, 0.0)).g, texture(uNoise3, q3 + vec3(0.0, 0.012, 0.0)).g, texture(uNoise3, q3 + vec3(0.0, 0.0, 0.012)).g) - nD;
    G -= N * dot(G, N);
  }
  vec2 g2 = vec2(0.0);
  if (fine > 0.0) g2 = vec2(groundNoise((P.xz + vec2(e2, 0.0)) / 11.0, 11.0).b - nC, groundNoise((P.xz + vec2(0.0, e2)) / 11.0, 11.0).b - nC);
  N = normalize(N - vec3(g1.x, 0.0, g1.y) * 1.2 * (1.0 - steep) - G * 12.0 * steep * mtn - G * 6.0 * steep * (1.0 - mtn) - vec3(g2.x, 0.0, g2.y) * 0.9 * fine);
  // crags: steps of bedding a few metres high on the steep mountain faces, flat tops tilted up, undercuts in shade
  float crag = smoothstep(0.26, 0.45, slope0) * mtn * (1.0 - smoothstep(4.0, 12.0, foot));
  float ledge = 0.0;
  if (crag > 0.0) {
    float sy = P.y / 6.5 + nD * 3.0 + nB * 2.0;
    float f = fract(sy);
    ledge = smoothstep(0.70, 0.95, f);
    vec3 ov = normalize(vec3(N0.x, 0.0, N0.z) + 1e-4);
    N = normalize(N + (vec3(0.0, 1.2, 0.0) - ov * 0.5) * ledge * crag - ov * (1.0 - smoothstep(0.0, 0.15, f)) * 0.6 * crag);
  }
  float slope = 1.0 - N.y;

  // ---- dry grassland: straw, tawny and dun, never green
  vec3 straw = vec3(0.560, 0.450, 0.220);
  vec3 tawny = vec3(0.440, 0.350, 0.170);
  vec3 pale  = vec3(0.600, 0.490, 0.270);
  vec3 dun   = vec3(0.330, 0.290, 0.160);
  vec3 soil  = vec3(0.300, 0.245, 0.175);
  vec3 grass = mix(tawny, straw, smoothstep(0.30, 0.70, nA));
  grass = mix(grass, pale, smoothstep(0.50, 0.80, nL) * 0.55);
  grass = mix(grass, dun, smoothstep(0.50, 0.78, nB) * 0.55);
  // tussocks: dark tufts a metre or two across, with bare ground between
  float tuft = foot < 1.5 ? groundNoise(P.xz / 4.3 + 0.21, 4.3).g : 0.5;
  float bare = smoothstep(0.66, 0.84, nB * 0.7 + nC * 0.3) * 0.6;
  grass *= mix(1.0, 0.72 + 0.5 * smoothstep(0.35, 0.65, tuft), 1.0 - smoothstep(0.3, 1.5, foot));
  // broad darker swathes, and a field seen at a grazing angle shows the shaded sides of its tussocks
  grass *= 0.82 + 0.3 * smoothstep(0.25, 0.6, nA * 0.6 + nB * 0.4);
  grass *= mix(1.0, 0.88, smoothstep(200.0, 2500.0, dist));
  grass *= 0.86 + 0.28 * nC;
  // scattered dark scrub (matagouri-like bushes), seen from a few metres to a few kilometres
  float scrub = foot < 8.0 && mtn < 0.3 ? smoothstep(0.64, 0.74, groundNoise(P.xz / 29.0 + 0.13, 29.0).b) * smoothstep(0.35, 0.6, nA) : 0.0;
  grass = mix(grass, vec3(0.110, 0.095, 0.055), scrub * 0.75 * (1.0 - smoothstep(3.0, 8.0, foot)) * (1.0 - smoothstep(0.05, 0.3, mtn)));
  grass = mix(grass, soil, bare);
  // close by, between the plants: dry earth, grey lichen crusts, pebbles, a little straw litter
  float nearW = (1.0 - smoothstep(60.0, 420.0, dist)) * 0.8;
  if (nearW > 0.0) {
    vec3 earth = mix(vec3(0.140, 0.124, 0.098), vec3(0.230, 0.205, 0.160), nC * 0.6 + tuft * 0.4);
    earth *= 0.80 + 0.40 * groundNoise(P.xz / 1.7 + 0.71, 1.7).g;   // crumbly, stony at the scale of a hand
    float lich = smoothstep(0.50, 0.74, groundNoise(P.xz / 2.3 + 0.17, 2.3).r);
    earth = mix(earth, vec3(0.330, 0.330, 0.305) * (0.85 + 0.3 * nB), lich * 0.75);
    float peb = smoothstep(0.70, 0.80, groundNoise(P.xz / 0.9 + 0.43, 0.9).b) * (1.0 - smoothstep(0.05, 0.25, foot));
    earth = mix(earth, vec3(0.420, 0.405, 0.370), peb * 0.7);
    earth = mix(earth, grass * 0.75, 0.35 * smoothstep(0.4, 0.7, tuft) + 0.25 * smoothstep(150.0, 420.0, dist));
    grass = mix(grass, earth, nearW);
  }

  // the plain around the city: its colours, patches and the road (src/plain.js)
  plainCover(grass, N, P, dist, foot, mtn);

  // ---- the mountain: rough rock where steep, scree and scrub above the wood, a dark wood on the middle slopes
  float c = vInfo.z;
  vec3 rockA = vec3(0.066, 0.061, 0.045), rockB = vec3(0.145, 0.132, 0.098);
  vec3 rock = mix(rockA, rockB, smoothstep(0.25, 0.75, nD * 0.6 + nB * 0.4)) * (0.70 + 0.55 * nC);
  rock *= 1.0 + 0.25 * ledge * crag;                                  // ledge tops catch light and lichen
  rock = mix(rock, rock * vec3(1.10, 1.02, 0.90), smoothstep(0.4, 0.8, nL));   // warmer, browner bands
  vec3 scree = mix(vec3(0.200, 0.190, 0.172), vec3(0.280, 0.265, 0.238), nC) * (0.9 + 0.2 * nB);
  vec3 tussockSlope = mix(vec3(0.230, 0.185, 0.095), vec3(0.165, 0.140, 0.080), nB) * (0.85 + 0.3 * nC);
  vec3 scrubCol = mix(vec3(0.075, 0.080, 0.042), vec3(0.120, 0.110, 0.060), nC);

  float ridge = smoothstep(0.10, 0.55, gully), gul = smoothstep(-0.28, -0.62, gully);
  // bare rock: steep ground, ridges, and the upper part of the mountain
  float rk = smoothstep(0.26, 0.42, slope0 + (nB - 0.5) * 0.10 + ridge * 0.08) * smoothstep(0.1, 0.4, mtn);
  rk = max(rk, mtn * smoothstep(0.62, 0.85, c + (nA - 0.5) * 0.15) * (0.55 + 0.45 * ridge) * smoothstep(0.12, 0.25, slope0));
  // scree fans below the faces and in the upper gullies; dwarf scrub between, above the wood
  float sc = mtn * smoothstep(0.14, 0.24, slope0) * smoothstep(0.35, 0.65, nA * 0.5 + gul * 0.5 + c * 0.3);
  float upper = mtn * smoothstep(0.45, 0.65, c);
  vec3 low = mix(grass, tussockSlope, smoothstep(0.1, 0.5, mtn) * smoothstep(25.0, 80.0, P.y));
  // higher on the mountain the gentle ground is stony and grey, not straw
  low = mix(low, mix(scree, rock, 0.5), mtn * smoothstep(0.25, 0.5, c) * 0.7);
  low = mix(low, scrubCol, upper * smoothstep(0.45, 0.7, nC * 0.6 + nB * 0.4) * 0.8);
  vec3 alb = mix(low, scree, sc * 0.8);
  alb = mix(alb, rock, rk);

  // the wood (src/trees.js): where it grows, the colour of its canopy, its lumpy surface; returns how much of this pixel it covers
  float fo = woodCover(alb, N, P, c, mtn, slope0, gully, cd0, foot, nB, nC);

  // snow (src/snow.js): where it lies and what it looks like
  float snow = snowCover(alb, N, P, c, mtn, slope, gul, fo, nA, nB, nC);

  // Narrow snow tongues extend below the snowline in sheltered gullies.
  if (uTime < ${T.CUT.toFixed(1)} && mtn > 0.1) {
    float north = smoothstep(-2800.0, -800.0, P.z);
    float seam = smoothstep(0.15, 0.48, gul + 0.32 * (nB - 0.5) + 0.6 * (nC - 0.5));
    float frost = smoothstep(0.99, 1.12, c + 0.32 * seam + 0.07 * nA + north * 0.17);
    frost *= smoothstep(245.0, 365.0, P.y) * (1.0 - smoothstep(0.32, 0.68, slope));
    alb = mix(alb, vec3(0.95, 0.99, 1.0), frost);
    snow = max(snow, frost);
  }
  // ---- light
  vec2 la = terrLight(P.xz);
  float vis = la.r * cloudShadow(P);
  if (cd0 < 1200.0) vis *= shadowPCF(uCityShadow, uCityShadowMat, P + N * 1.5, 0.0015, 1.0 / 4096.0);
  if (dist < 400.0) vis *= shadowPCF(uNearShadow, uNearShadowMat, P + N * 0.05, 0.003, 1.0 / 1024.0);
  float ao = mix(0.40, 1.0, la.g) * (1.0 - 0.25 * gul * mtn) * (1.0 - 0.3 * fo);
  // the sky light is very blue: keep shaded rock and grass a neutral grey-brown, as in the plates
  float lit = max(dot(N, uSunDir), 0.0) * vis;
  alb *= mix(mix(vec3(1.12, 1.02, 0.88), vec3(1.0), fo), vec3(1.0), smoothstep(0.0, 0.3, lit));
  // A bank of cloud over the range. Only the lips of the slate beds catch the sun.
  if (uTime >= ${T.CUT.toFixed(1)}) {
    float mass = max(mtn, smoothstep(0.25, 0.7, slope0)) * smoothstep(800.0, 1220.0, dist);
    float vein = texture(uNoise3, P / vec3(156.0, 210.0, 156.0)).r;
    vec3 slate = vec3(0.084, 0.089, 0.093) * (0.38 + 0.78 * vein + 0.40 * nB);
    alb = mix(alb, slate, mass * (1.0 - snow) * 0.82);
    vis *= mix(1.0, 0.12 + 0.70 * smoothstep(0.38, 0.75, vein) * (0.28 + 0.72 * N.y), mass);
    // Light breaking through across the flats to the left of the mountain.
    float flats = smoothstep(690.0, 1220.0, dist) * (1.0 - mass) * (1.0 - smoothstep(30.0, 80.0, P.y));
    vis = mix(vis, 0.18 + 0.51 * nA, flats * smoothstep(220.0, 680.0, dot(P.xz, vec2(0.923, 0.385))));
    // Striated slate outcrops break through the shadow on the plunging spurs.
    float fissure = texture(uNoise3, vec3(P.x + P.y * 0.34, P.y * 0.5, P.z) / 126.0).a;
    float across = dot(P.xz, vec2(0.923, 0.385));
    float rim = smoothstep(60.0, 235.0, across) * smoothstep(0.47, 0.89, N0.y) * smoothstep(145.0, 208.0, P.y) *
                (1.0 - smoothstep(270.0, 330.0, P.y)) * (1.0 - smoothstep(420.0, 800.0, cd0));
    alb *= 1.0 + mtn * (0.06 + 1.1 * (nC - 0.5) + 1.05 * (fissure - 0.5));
    alb += vec3(0.23,0.228,0.21) * (rim + 0.66 * smoothstep(0.61, 0.87, fissure + 0.23 * (nB - 0.5)) * mtn);
    vis = max(vis, rim * (0.18 + 0.32 * nB));
    // Light in the valley fades under the foot of the walls.
    vis *= 1.0 - 0.62 * (1.0 - smoothstep(330.0, 590.0, cd0)) * (1.0 - smoothstep(16.0, 120.0, P.y));
    vis += 0.36 * smoothstep(175.0, 540.0, across) * smoothstep(420.0, 820.0, dist) *
           (1.0 - smoothstep(12.0, 53.0, P.y)) * nL;
  } else {
    vis *= 1.0 - 0.85 * mtn;
    alb = mix(alb, alb * vec3(0.88, 1.01, 0.79) + vec3(0.032,0.039,0.025), mtn * (1.0 - snow));
    alb += snow * vec3(0.26);
  }
  if (dist < 280.0 && uTime >= ${T.CUT.toFixed(1)}) {
    float mat = groundNoise(P.xz / 5.2, 5.2).a;
    float stubble = groundNoise(P.xz / 1.45, 1.45).b;
    mat = clamp(mat + (stubble - 0.5) * 1.5, 0.0, 1.0);
    alb = mix(alb, vec3(0.35, 0.258, 0.127) * (0.41 + 1.04 * mat), 0.58 * (1.0 - smoothstep(80.0, 260.0, dist)));
    vis = mix(0.22 + 0.74 * vis, vis, smoothstep(80.0, 260.0, dist));
  }
  vec3 col = lotrShade(alb, N, ao, vis);
  col = applyFog(col, cameraPosition, P);
  gl_FragColor = vec4(col, 1.0);
  #ifndef FAST_DEPTH
  ${FRAG_END}
  #endif
}`;

const WATER_VERT = /* glsl */`
${VERT_PARS}
void main() {
  vPos = position;
  vNor = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  ${VERT_END}
}`;

const WATER_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vPos;
varying vec3 vNor;
void main() {
  vec3 P = vPos;
  vec2 w1 = texture2D(uNoise2, P.xz / 60.0 + uTime * vec2(0.010, 0.006)).rg - 0.5;
  vec2 w2 = texture2D(uNoise2, P.xz / 17.0 - uTime * vec2(0.012, 0.017)).gb - 0.5;
  vec3 N = normalize(vec3(w1.x * 0.10 + w2.x * 0.06, 1.0, w1.y * 0.10 + w2.y * 0.06));
  vec3 V = normalize(cameraPosition - P);
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  float vis = cloudShadow(P);
  vec3 deep = vec3(0.020, 0.045, 0.060) * (uSunCol * 0.25 * vis + uSkyAmb);
  vec3 refl = skyColor(R) + uSunCol * pow(max(dot(R, uSunDir), 0.0), 300.0) * 6.0 * vis;
  vec3 col = mix(deep, refl, fres);
  col = applyFog(col, cameraPosition, P);
  gl_FragColor = vec4(col, 1.0);
  ${FRAG_END}
}`;

function buildPatch(def, finer) {
  const { x0, z0, x1, z1, step, lod } = def;
  const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1;
  const hgt = new Float32Array(nx * nz), info = new Float32Array(nx * nz * 3);
  for (let j = 0, k = 0; j < nz; j++) {
    const z = z0 + j * step;
    for (let i = 0; i < nx; i++, k++) { hgt[k] = heightAt(x0 + i * step, z, lod); info[k * 3] = RELIEF.gully; info[k * 3 + 1] = RELIEF.rock; info[k * 3 + 2] = RELIEF.crest; }
  }

  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), sunk = new Uint8Array(nx * nz);
  const margin = 1.5 * step;
  for (let j = 0, k = 0; j < nz; j++) {
    const z = z0 + j * step, jm = j > 0 ? j - 1 : j, jp = j < nz - 1 ? j + 1 : j;
    for (let i = 0; i < nx; i++, k++) {
      const x = x0 + i * step, im = i > 0 ? i - 1 : i, ip = i < nx - 1 ? i + 1 : i;
      const ddx = (hgt[j * nx + ip] - hgt[j * nx + im]) / ((ip - im) * step), ddz = (hgt[jp * nx + i] - hgt[jm * nx + i]) / ((jp - jm) * step);
      const l = 1 / Math.hypot(ddx, 1, ddz);
      nor[k * 3] = -ddx * l; nor[k * 3 + 1] = l; nor[k * 3 + 2] = -ddz * l;
      let y = hgt[k];
      for (const f of finer) if (x > f.x0 + margin && x < f.x1 - margin && z > f.z0 + margin && z < f.z1 - margin) { y -= def.sink; sunk[k] = 1; break; }
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    }
  }
  // 四个角都下沉了的格子不画。其余的格子按离参考点（镜头所在的那一带：勒马的坡顶，或第一个镜头的机位）
  // 由近到远排（按距离分桶的计数排序）：近处的地面先画，远处被它挡住的像素在深度测试时就被丢掉
  const ref = def.ref || HILL, NB = 2048, total = (nx - 1) * (nz - 1);
  const keep = new Uint32Array(total), dk = new Float32Array(total);
  let cells = 0, dmax = 1;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i;
    if (sunk[a] && sunk[a + 1] && sunk[a + nx] && sunk[a + nx + 1]) continue;
    const d = Math.hypot(x0 + (i + 0.5) * step - ref.x, z0 + (j + 0.5) * step - ref.z);
    keep[cells] = a; dk[cells] = d; cells++;
    if (d > dmax) dmax = d;
  }
  const cnt = new Uint32Array(NB + 1), bk = new Uint16Array(cells);
  for (let q = 0; q < cells; q++) { const b = Math.min(NB - 1, (dk[q] / dmax * NB) | 0); bk[q] = b; cnt[b + 1]++; }
  for (let b = 1; b <= NB; b++) cnt[b] += cnt[b - 1];
  const idx = new Uint32Array(cells * 6);
  for (let q = 0; q < cells; q++) {
    const o = cnt[bk[q]]++ * 6, a = keep[q], b = a + 1, c = a + nx, d = c + 1;
    idx[o] = a; idx[o + 1] = c; idx[o + 2] = b; idx[o + 3] = b; idx[o + 4] = c; idx[o + 5] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return { geo, hgt, info, nx, nz, def };
}

/** 一块网格上的地面高度，与画出来的三角形完全一致（对角线从 b 到 c）。出了这一块返回 null。 */
function patchY(p, x, z) {
  const d = p.def, fx = (x - d.x0) / d.step, fz = (z - d.z0) / d.step;
  if (!(fx >= 0 && fz >= 0 && fx < p.nx - 1 && fz < p.nz - 1)) return null;
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * p.nx + i, H = p.hgt;
  const a = H[k], b = H[k + 1], c = H[k + p.nx], e = H[k + p.nx + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v);
}

/**
 * 烘焙：太阳被山挡住的地方（带软边），以及每个点对天空的开阔程度。
 * 直接用网格自己的高度（每 k 个顶点取一个），射线走出这一块时改问更粗的一块。
 */
/** 地形的最高处再高一点：阴影射线升过这个高度就不必再走。 */
const SKY_TOP = 1000;

function bakeLight(p, k, coarse) {
  const d = p.def, st = d.step * k;
  const w = Math.floor((p.nx - 1) / k) + 1, h = Math.floor((p.nz - 1) / k) + 1;
  const hAt = (x, z) => { let y = patchY(p, x, z); if (y === null && coarse) y = patchY(coarse, x, z); return y === null ? 0 : y; };
  const data = new Uint8Array(w * h * 4);
  const RING = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
  const RADII = [Math.max(st * 2, 50), Math.max(st * 5, 160), Math.max(st * 12, 480)];
  for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) {
    const x = d.x0 + i * st, z = d.z0 + j * st, H0 = p.hgt[(j * k) * p.nx + i * k], h0 = H0 + 3;
    let lit = 1;
    for (let t = Math.max(st * 1.5, 30), n = 0; n < 40 && lit > 0; n++, t *= 1.16) {
      const hy = h0 + t * SUN_DIR.y;
      if (hy > SKY_TOP) break;   // above every mountain: nothing further along can shade it
      lit = Math.min(lit, 10 * (hy - hAt(x + SUN_DIR.x * t, z + SUN_DIR.z * t)) / t);
    }
    let occ = 0;
    for (const [a, b] of RING) for (const r of RADII) occ += Math.max(0, (hAt(x + a * r, z + b * r) - H0) / r);
    data[q * 4] = 255 * clamp01(lit); data[q * 4 + 1] = 255 * clamp01(1 - occ / 24 * 1.8); data[q * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
  // 贴图覆盖的范围：第一个和最后一个纹素的中心落在网格的第一个和最后一个顶点上
  const sx = (w - 1) * st, sz = (h - 1) * st;
  const rect = new THREE.Vector4(d.x0 - st * 0.5, d.z0 - st * 0.5, 1 / (sx + st), 1 / (sz + st));
  return { tex, rect };
}

export async function buildTerrain(shared, step) {
  const group = new THREE.Group(); group.name = 'terrain';
  const built = new Map();
  for (const [def, finer] of PATCHES) {
    await step(`生成地形（${def.step} 米一格）`);
    built.set(def, buildPatch(def, finer));
  }
  await step('烘焙山体阴影');
  const far = built.get(FAR), mid = built.get(MID);
  const L1 = bakeLight(far, 2, null), L2 = bakeLight(mid, 2, far), L3 = bakeLight(built.get(CITYP), 2, mid);
  const light = {
    uTerrLight: { value: L1.tex }, uTerrRect: { value: L1.rect },
    uTerrLight2: { value: L2.tex }, uTerrRect2: { value: L2.rect },
    uTerrLight3: { value: L3.tex }, uTerrRect3: { value: L3.rect },
  };
  /** 画出来的地面高度：问覆盖这一点的最细的那一块；都不覆盖就退回高度函数。 */
  const order = GROUND_ORDER.map((d) => built.get(d));
  const groundY = (x, z) => {
    for (const p of order) { const y = patchY(p, x, z); if (y !== null) return y; }
    return heightAt(x, z, 0);
  };
  // 树林和平原各自准备自己的贴图（src/trees.js、src/plain.js），并入地形材质
  await step('烘焙林地、平原与雪');
  const grids = [built.get(CITYP), mid];
  const forest = prepareForest(shared, grids, groundY), plain = preparePlain(shared), snowPrep = prepareSnow(shared, grids, groundY);
  const uniforms = withShared(shared, {
    ...light, ...forest.uniforms, ...plain.uniforms, ...snowPrep.uniforms,
    uCityPlace: { value: new THREE.Vector4(CITY.x, CITY.z, CITY_DIR.x, CITY_DIR.z) },
  });
  // 平时用顶点里算深度的材质（被挡住的像素不着色）；exact 是逐片元写深度的同一个着色器，用到时才编译
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG, defines: { FAST_DEPTH: 1 } });
  let exact = null, isExact = false;
  const patches = [], FINE_FIRST = [NEAR1, NEARA, NEAR2, CITYP, MID, FAR];
  /** 机位不在预定的镜头路线上时（demo.view），换成逐片元写深度的材质：大三角形贴近镜头时顶点深度不可靠。 */
  const exactDepth = (on) => {
    if (on === isExact) return;
    if (on && !exact) exact = new THREE.ShaderMaterial({ uniforms, vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG });
    isExact = on;
    for (const m of patches) m.material = on ? exact : material;
  };
  for (const [def] of PATCHES) {
    // 地形最后画（在白城、草、骑手之后）：被它们挡住的地面像素直接被深度测试丢掉，不必着色
    const mesh = new THREE.Mesh(built.get(def).geo, material); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 10 + 0.05 * FINE_FIRST.indexOf(def);   // 细的（近的）先画
    patches.push(mesh);
    group.add(mesh);
  }

  // 河面：一大片平的水，地形在河道处低于它
  const wg = new THREE.PlaneGeometry(64000, 64000, 1, 1); wg.rotateX(-Math.PI / 2); wg.translate(-1000, WATER_Y, 2000);
  const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: withShared(shared), vertexShader: WATER_VERT, fragmentShader: WATER_FRAG }));
  water.frustumCulled = false; water.matrixAutoUpdate = false; water.renderOrder = 11; group.add(water);

  // 山腰上的树：只种在镜头看得清单棵树的范围里（两处机位周围约 5.6 公里）
  await step('种树');
  const tt = performance.now();
  const trees = buildTrees(shared, light, forest, grids, groundY, { x: 500, z: -1200 }, 5600);
  group.add(trees.mesh);
  console.log(`terrain: ${trees.count} tree crowns (one point each), planted in ${Math.round(performance.now() - tt)} ms`);
  return { group, groundY, material, trees: trees.count, exactDepth, patches };
}
