// 图一的后壁：一面几百米高的近垂直石灰岩墙。是"位移的平面"：z = 基面（弧 + 后仰）+ 起伏 D(x, y)，镜头几乎正对着它，
// 所以悬挑、岩台底面这些高度场做不了的东西在这里都能做（z 是 x、y 的函数，对 y 不必单调）。
//
// 分三层做：
//   1. 体量（CPU，wallRelief，也就是 wallZ 用的那个纯函数）：几百米的缓起伏 → 岩柱（不等宽，正面略朝太阳一侧偏，之间是时宽时窄的深缝）
//      → 十几米宽的大块碎面 → 岩台（每根岩柱各自分层，断断续续）和斜的岩带 → 每层里的次级柱状体块 → 少数塌落的壁龛
//      → 瀑布冲出的光滑水槽。网格按它建（镜头看得见的窗口里 1.25 米一格）。
//   2. 细节（显卡，载入时烘一次）：把 1 的结果当贴图传上去，双三次放大，叠上碎裂的岩面（rock.js 的 rvRockH）、七米宽的立板、
//      竖向的肋、零星的层面台阶、岩台和缝里的灌丛，得到 0.22 米一个纹素的"细高度场"。这一层只进贴图（法线、阴影、颜色），不进网格：
//      所以网格和 wallZ 完全一致，画出来的"表面"比它多出 ±1.5 米以内看得见摸不着的起伏。
//   3. 从细高度场烘两张贴图（4096 × 1024，带 mipmap）：反照率（干岩的暖灰、竖向的水痕苔痕、岩台和缝里的暗绿、近水处湿黑、凹处暗）+ 环境遮蔽；
//      物体空间法线 + 太阳可见度。太阳可见度是沿太阳方向在细高度场上步进算出来的：太阳几乎贴着岩面照过来（夹角 7 度左右），
//      阴影图的一个纹素投到墙上有近 3 米长，细的自阴影只能这样烘。所以后壁自己不往阴影图里投影（它面朝太阳，影子本来也只落在自己身上），
//      别的东西（两侧的山、树）投到它上面的影子照常来自阴影图。太阳方向读 layout-air.js 的 SUN，改了太阳这里自动跟着变。
//
// 接口：wallZ(x, y)（纯函数）、buildWall(stage)（返回 THREE.Mesh，name 'wall'）。
import * as THREE from 'three';
import { ridge } from './skyline.js';
import { TERRAIN } from './layout-terrain.js';
import { FALLS } from './layout-water.js';
import { SUN } from './layout-air.js';
import { hash2, vnoise2, fbm2, cell1, facet2, smooth, bakeTexture } from '../rock.js';

const W = TERRAIN.wall;
const baseZ = (x, y) => W.z0 + (x > 0 && W.curveR != null ? W.curveR : W.curve) * x * x - W.lean * y;

// ---------------------------------------------------------------- 贴着后壁的瀑布：沿线刻一道光滑的水槽
const chutes = FALLS.filter((f) => f.on === 'wall').flatMap((f) => f.strands.map((s) => ({ pts: s.pts, width: s.width })));
/** 这一点离最近一条瀑布中线的横向距离（米）和那里的水宽；没有就返回 null。结果写进 out。 */
function nearestFall(x, y, out) {
  let best = 1e9;
  for (const c of chutes) {
    const p = c.pts, n = p.length;
    let fx, fw, fade = 1;
    if (y >= p[0][1]) { const k = (p[1][0] - p[0][0]) / (p[1][1] - p[0][1]); fx = p[0][0] + k * (y - p[0][1]); fw = c.width[0]; }
    else if (y <= p[n - 1][1]) { fx = p[n - 1][0]; fw = c.width[n - 1]; fade = 1 - smooth(0, 30, p[n - 1][1] - y); }
    else {
      let i = 0; while (i + 2 < n && y < p[i + 1][1]) i++;
      const t = (y - p[i][1]) / (p[i + 1][1] - p[i][1]);
      fx = p[i][0] + (p[i + 1][0] - p[i][0]) * t; fw = c.width[i] + (c.width[i + 1] - c.width[i]) * t;
    }
    const d = Math.abs(x - fx);
    if (d - fw < best) { best = d - fw; out.d = d; out.w = fw; out.fade = fade; }
  }
  return best < 1e8 ? out : null;
}

// ---------------------------------------------------------------- 体量
const cP = {}, cL = {}, cC = {}, cA = {}, cB = {}, cF = {}, cQ = {}, nf = {};
/**
 * 后壁的起伏 D（米，正值朝镜头）。info（可选）带回烘贴图要的东西：tint 体块的随机色调 0..1、cleft 在岩柱之间的缝里有多深 0..1、
 * wet 离瀑布多近 0..1。
 */
export function wallRelief(x, y, info = null) {
  const R = W.relief;
  // 节理随高度慢慢游走，不是笔直的
  const wx = x + (vnoise2(y / 80, x / 400 + 3) - 0.5) * 28 + (vnoise2(y / 27 + 5, x / 120) - 0.5) * 8;
  const swell = fbm2(x / 260 + 7, y / 900, 2) * R.swell;
  let d = swell + fbm2(x / 24 + 3, y / 60, 3) * R.lump;
  // 岩柱：大多数相邻的几乎齐平（太阳贴着墙照，错开 1 米就拖 6 米长的影子），少数错开好几米
  const P = cell1(wx / R.pillar, 11, 0.85, cP);
  const pr = (P.r - 0.5) * 2;
  // 每根岩柱的正面略微朝右偏（锯齿形）：右边来的太阳贴着墙照，偏过去的那一半亮，柱的左缘是一道背光的陡坎，影子落在左邻的柱面上。
  // （贴着墙照进来的光总量是定的，起伏只决定它怎么分：这样分出来是'亮的岩柱 + 暗的凹槽'，而不是匀匀的一片灰。）
  d += pr * pr * pr * R.pillarStep + (0.5 - P.t) * (P.hi - P.lo) * R.pillar * R.pillarSaw * (0.35 + hash2(P.id, 29));
  const bi = P.t > 0.5 ? P.id + 1 : P.id;                      // 最近的那条缝的编号
  const cv = 0.25 + 1.5 * vnoise2(y / 45 + bi * 3.7, bi * 1.3);  // 同一条缝沿高度时宽时窄，有的地方收没了
  const cw = R.cleft[0] * (0.45 + 1.1 * hash2(bi, 31)) * cv, cd = R.cleft[1] * (0.35 + 0.9 * hash2(bi, 37)) * Math.min(1, cv * 1.3);
  const cleft = 1 - smooth(0, cw, P.e * R.pillar);
  d -= cd * cleft;
  // 大块的碎面：十几米宽、三四十米高，各自略微朝不同方向（贴着墙照的太阳下各面明暗不一），面与面之间是裂缝
  const F = facet2(wx / R.facet[0], y / R.facet[1], 5, 0.9, cF);
  d += F.h * R.facet[2] - R.facet[3] * (1 - smooth(0, 0.07, F.e));
  // 岩台：每根岩柱各自分层，层位沿横向起伏，断断续续（有的地方只是一道小台阶）
  const yl = y + fbm2(x / 70 + P.id * 3.1, y / 200, 2) * R.bandWarp + (hash2(P.id, 41) - 0.5) * R.bandShift;
  const L = cell1(yl / R.band, 13, 0.85, cL);
  const key = (Math.imul(P.id, 31) + L.id) | 0;
  const on = smooth(0.32, 0.62, vnoise2(x / 30 + L.id * 5.3, P.id * 1.7 + L.id * 0.9));
  d += (hash2(key, 43) - 0.5) * R.bandStep + (L.t - 0.5) * R.overhang * (0.3 + 1.4 * hash2(key, 47)) * on;
  // 斜的岩带：隔几十米一道、斜着往右上走的坡台（错动的层面），台面下那一段岩石鼓出来，台上能长东西
  const yr = (y - R.ramp[0] * x + fbm2(x / 90 + 11, y / 90, 2) * 9) / R.ramp[1];
  const Q = cell1(yr, 23, 0.6, cQ);
  const rampOn = smooth(0.35, 0.6, vnoise2(x / 85 + Q.id * 7.1, Q.id * 3.3));
  d += R.ramp[2] * (0.5 + Q.r) * (1 - smooth(0, 16 / R.ramp[1], Q.hi - yr)) * rampOn;
  // 次级柱状体块：每层里重新分
  const C = cell1(wx / R.column + hash2(key, 51) * 7, 17 + (key & 1023), 0.9, cC);
  d += (C.r - 0.5) * R.columnStep - R.columnGroove * (1 - smooth(0, 1.6, C.e * R.column)) * (0.3 + 0.7 * C.r);
  // 塌落的壁龛：少数地方整块掉了，留下上缘尖、往里凹的龛
  const A = cell1(wx / R.alcove[0] + 0.37, 61, 0.6, cA), B = cell1(y / R.alcove[1] + A.r * 5, 63 + (A.id & 255), 0.6, cB);
  const ar = hash2(Math.imul(A.id, 131) + B.id | 0, 67);
  if (ar < R.alcove[3]) {
    const ex = (A.t - 0.5) / (0.22 + 0.2 * hash2(A.id, 71 + B.id)), ey = (B.t - 0.45) / 0.38;
    const rho = Math.sqrt(ex * ex + ey * ey * (ey > 0 ? 1.6 : 0.8));
    d -= R.alcove[2] * (0.6 + 0.8 * ar / R.alcove[3]) * (1 - smooth(0.55, 1.0, rho));
  }
  // 瀑布的水槽：把上面这些抹平，再往里刻一道浅的弧槽
  let wet = 0;
  const f = nearestFall(x, y, nf);
  if (f) {
    const c = (1 - smooth(0.5 * f.w + 1, 1.5 * f.w + 8, f.d)) * f.fade;
    if (c > 0) {
      const q = f.d / (0.9 * f.w + 3), bowl = Math.max(0, 1 - q * q);
      d += (swell - Math.min(R.chute, 0.25 * f.w + 0.5) * bowl - d) * c;
    }
    wet = (1 - smooth(0.4 * f.w, 2.2 * f.w + 10, f.d)) * f.fade;
  }
  if (info) { info.tint = F.r * 0.6 + 0.4 * hash2(key + C.id * 7 | 0, 91); info.cleft = cleft * Math.min(1, cd / 5); info.wet = wet; }
  return d;
}
/** 后壁面在 (x, y) 处的 z。纯函数。 */
export function wallZ(x, y) { return baseZ(x, y) + wallRelief(x, y); }

// ---------------------------------------------------------------- 烘贴图的着色器
const COMMON = /* glsl */`
  uniform sampler2D tD, tM, tH;
  uniform vec4 uWin;            // x0, y0, width, height (meters)
  uniform vec2 uGrid;           // size of tD / tM (texels)
  uniform vec4 uBase;           // z0, curve (x < 0), curveR (x > 0), lean
  uniform vec3 uSun;
  float baseZ(vec2 p) { return uBase.x + (p.x > 0.0 ? uBase.z : uBase.y) * p.x * p.x - uBase.w * p.y; }
  // bicubic B-spline of the coarse relief (4 bilinear taps)
  float macroD(vec2 uv) {
    vec2 st = uv * uGrid - 0.5, i = floor(st), f = st - i;
    vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
    vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3;
    vec2 h0 = (i - 0.5 + w1 / g0) / uGrid, h1 = (i + 1.5 + w3 / g1) / uGrid;
    return (texture2D(tD, vec2(h0.x, h0.y)).r * g0.x + texture2D(tD, vec2(h1.x, h0.y)).r * g1.x) * g0.y
         + (texture2D(tD, vec2(h0.x, h1.y)).r * g0.x + texture2D(tD, vec2(h1.x, h1.y)).r * g1.x) * g1.y;
  }
`;
// pass 1：细高度场。r = 起伏（米，含细节）；g = 灌丛 0..1；b = 缝 0..1；a = 体块色调 0..1
const FINE_FRAG = /* glsl */`
  ${COMMON}
  const vec2 BIG = vec2(4096.0);
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uWin.xy + uv * uWin.zw;
    vec4 dm = texture2D(tD, uv), mk = texture2D(tM, uv);
    float d = macroD(uv);
    vec3 ri; d += rvRockH(p, 768.0, 8.0, 0.0, ri) * 0.9;
    float g = ri.x;
    d += (rvFbm(p / 9.0, BIG, 3) - 0.5) * 0.8;
    // plates: standing slabs about 7 m wide, each tilted a little towards +x with a sharp riser on its -x edge
    // (wavy but never closing into loops); strong in some stretches of the wall, absent in others
    float pu = p.x / 7.0 + (rvFbm(p / vec2(20.0, 45.0) + 31.0, BIG, 2) - 0.5) * 3.0 + (rvFbm(p / vec2(6.0, 14.0) + 3.0, BIG, 2) - 0.5) * 0.4;
    float pf = fract(pu), pid = rvHash(vec2(floor(pu), 77.0));
    float pon = smoothstep(0.35, 0.6, rvFbm(p / vec2(50.0, 70.0) + 60.0, BIG, 2)) * (0.4 + 0.6 * pid);
    d += (0.5 - pf) * 0.75 * pon * smoothstep(0.0, 0.06, pf);
    // vertical ribbing (2 - 6 m apart) and small bedding steps (every 8 m or so, broken)
    float rib = 1.0 - abs(2.0 * rvFbm(vec2(p.x / 4.2 + rvFbm(p / 40.0, BIG, 2) * 3.0, p.y / 46.0), BIG, 2) - 1.0);
    d -= rib * rib * rib * 0.55;
    vec4 bed = rvCell((p.y + (rvFbm(p / vec2(60.0, 25.0) + 4.0, BIG, 3) - 0.5) * 40.0 + (rvFbm(p / vec2(13.0, 9.0) + 8.0, BIG, 2) - 0.5) * 9.0) / 12.0, 4096.0, 9.0, 0.95);
    float bon = smoothstep(0.6, 0.78, rvNoise(vec2(p.x / 27.0, bed.z * 0.37), BIG));
    d += (bed.y - 0.5) * 0.6 * bon;
    g = max(g, (1.0 - smoothstep(0.0, 0.035, bed.x)) * bon * 0.8);
    // vegetation: on the ledges (and a few meters up from them), in the clefts, in patches where it is damp
    float soil = 0.0;
    for (int k = 0; k < 6; k++) soil = max(soil, texture2D(tM, uv - vec2(0.0, float(k) * 1.1 / uWin.w)).r * (1.0 - float(k) / 6.5));
    float patchy = rvFbm(p / vec2(19.0, 30.0) + 3.0, BIG, 4);
    float low = 1.0 - smoothstep(15.0, 95.0, p.y);                         // the foot of the wall is greener
    float where = smoothstep(0.26, 0.48, rvFbm(p / vec2(55.0, 38.0) + 13.0, BIG, 3) + 0.30 * low);   // only some stretches grow anything
    float top = smoothstep(125.0, 160.0, p.y + (rvFbm(p / 30.0 + 7.0, BIG, 3) - 0.5) * 40.0);          // growth hangs over from the top as well
    // (v-light) growth only along the ledges and in the clefts, plus the damp foot: no free-floating moss patches on the faces
    float pot = (soil * 1.25 + dm.b * (0.7 + 0.6 * low)) * (0.35 + 0.65 * where)
              + smoothstep(0.55, 0.72, patchy) * 0.25 * low * where + mk.b * 0.15 + low * low * 0.45 + top * 0.25;
    vec3 wv = rvWorley(p / 3.1 + (rvFbm(p / 5.0, BIG, 2) - 0.5) * 1.5, BIG);
    float clump = 1.0 - smoothstep(0.0, 0.8, wv.x);
    float veg = smoothstep(0.31, 0.49, pot * (0.5 + 0.8 * rvFbm(p / 4.3 + 20.0, BIG, 3)) + clump * 0.10) * (1.0 - 0.9 * smoothstep(0.5, 0.9, mk.b));
    d += veg * (0.5 + 1.0 * clump * clump + (rvFbm(p / 1.1, BIG, 2) - 0.5) * 0.5);
    gl_FragColor = vec4(d, veg, max(g, dm.b * 0.6) * (1.0 - veg), dm.g * 0.6 + ri.y * 0.25 + ri.z * 0.15);
  }
`;
// pass 2：uPass 0 = 反照率 + 环境遮蔽；1 = 物体空间法线 + 太阳可见度
const FINAL_FRAG = /* glsl */`
  ${COMMON}
  uniform int uPass;
  const vec2 BIG = vec2(4096.0);
  float Z(vec2 p, float lod) { vec2 uv = (p - uWin.xy) / uWin.zw; return baseZ(p) + textureLod(tH, uv, lod).r; }
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uWin.xy + uv * uWin.zw;
    vec2 tx = uWin.zw / uSize;                         // meters per texel
    vec4 h = textureLod(tH, uv, 0.0), mk = texture2D(tM, uv);
    float z0 = baseZ(p) + h.r;
    float zx = (Z(p + vec2(tx.x, 0.0), 0.0) - Z(p - vec2(tx.x, 0.0), 0.0)) / (2.0 * tx.x);
    float zy = (Z(p + vec2(0.0, tx.y), 0.0) - Z(p - vec2(0.0, tx.y), 0.0)) / (2.0 * tx.y);
    vec3 n = normalize(vec3(-zx, -zy, 1.0));
    if (uPass == 1) {
      // sun visibility: march the fine height field towards the sun
      float vis = 1.0;
      float lxy = length(uSun.xy);
      if (uSun.z <= 0.0 || lxy < 1e-4) vis = uSun.z > 0.0 ? 1.0 : 0.0;
      else {
        vec2 dir = uSun.xy / lxy; float rise = uSun.z / lxy;
        float zs = Z(p, 2.0), t = 0.9;
        for (int i = 0; i < 64; i++) {
          float lod = clamp(log2(t * 0.09 / tx.x), 2.0, 5.5);
          float hgt = zs + rise * t + 0.08 - Z(p + dir * t, lod);
          vis = min(vis, 0.5 + hgt * 22.0 / (t + 4.0));
          if (vis <= 0.0) break;
          t *= 1.075; t += 0.25;
        }
        vis = smoothstep(0.0, 1.0, vis);
      }
      gl_FragColor = vec4(n * 0.5 + 0.5, vis);
      return;
    }
    // ambient occlusion: horizon in 8 directions
    float ao = 0.0;
    for (int k = 0; k < 8; k++) {
      float a = (float(k) + 0.5) * 0.7853982; vec2 dir = vec2(cos(a), sin(a));
      float tn = 0.0, t = 0.5;
      for (int i = 0; i < 6; i++) {
        float lod = clamp(log2(t * 0.35 / tx.x), 0.0, 6.0);
        tn = max(tn, (Z(p + dir * t, lod) - z0) / t);
        t *= 2.3;
      }
      ao += 1.0 - tn / sqrt(1.0 + tn * tn);
    }
    ao = mix(0.5, 1.0, clamp(ao / 8.0, 0.0, 1.0));           // the clefts stay dark grey, not black
    // concavity at two scales: gullies and niches collect dirt
    float cav = clamp((textureLod(tH, uv, 4.5).r - h.r) * 0.35, 0.0, 1.0) + clamp((textureLod(tH, uv, 7.0).r - h.r) * 0.10, 0.0, 1.0);
    // rock: warm light grey, block to block variation, long warped beds of slightly different colour
    float bedc = rvNoise(vec2(p.x / 300.0, (p.y + (rvFbm(p / 90.0, BIG, 3) - 0.5) * 30.0) / 6.5), BIG);
    float mott = rvFbm(p / 11.0 + 3.0, BIG, 4), fine = rvFbm(p / 0.8, BIG, 3);
    // (v-light) warm rock: golden-buff, ochre and grey-brown in tall vertical bands (whole pillars differ), not a uniform light grey
    float band = rvFbm(vec2(p.x / 38.0 + rvFbm(p / 90.0, BIG, 2) * 2.0, p.y / 260.0) + 23.0, BIG, 3);
    vec3 c = mix(vec3(0.52, 0.47, 0.40), vec3(0.71, 0.645, 0.555), h.a * 0.6 + bedc * 0.4);          // buff limestone
    c = mix(c, vec3(0.62, 0.48, 0.33), smoothstep(0.52, 0.78, band) * 0.5);                           // ochre pillars
    c = mix(c, vec3(0.45, 0.44, 0.42), smoothstep(0.48, 0.22, band) * 0.6);                           // grey-brown pillars
    float pale = rvFbm(vec2(p.x / 22.0 + 7.0, p.y / 140.0) + 41.0, BIG, 3);
    c = mix(c, vec3(0.80, 0.76, 0.68), smoothstep(0.60, 0.80, pale) * 0.45);                          // pale, freshly broken columns
    c *= 0.86 + 0.26 * rvFbm(p / vec2(45.0, 80.0) + 17.0, BIG, 3);                                   // whole faces weathered darker or lighter
    c = mix(c, c * vec3(0.86, 0.85, 0.86), smoothstep(0.5, 0.78, mott) * 0.6);
    c = mix(c, vec3(0.48, 0.34, 0.20), smoothstep(0.60, 0.88, rvFbm(p / vec2(26.0, 60.0) + 40.0, BIG, 3)) * 0.45);      // rusty stains
    // the right half of the wall (behind the W3 / W4 spray) is greyer and duller
    float rightG = smoothstep(60.0, 260.0, p.x);
    c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(1.0, 0.97, 0.93), rightG * 0.45) * (1.0 - 0.18 * rightG);
    c *= 0.90 + 0.20 * fine;
    // dark streaks hanging from the ledges and from the top: water stains, lichen, moss
    float sx = rvFbm(vec2(p.x / 1.3, p.y / 55.0), BIG, 3), sx2 = rvFbm(vec2(p.x / 4.5 + 9.0, p.y / 120.0), BIG, 2);
    float streak = mk.g * 1.3 * (0.45 + 0.55 * smoothstep(0.30, 0.62, sx)) + smoothstep(0.50, 0.68, sx2) * 0.85 * smoothstep(0.28, 0.5, rvFbm(p / 70.0 + 5.0, BIG, 2));
    streak = clamp(streak, 0.0, 1.0);
    c = mix(c, c * vec3(0.34, 0.32, 0.30), streak * 0.9);
    c = mix(c, vec3(0.075, 0.068, 0.045), streak * smoothstep(0.5, 0.8, rvFbm(p / vec2(6.0, 25.0) + 70.0, BIG, 3)) * 0.35);   // dark stains
    // (v-light) vertical furrows in the colour as well (same ribbing as the fine height field): dirt and shade collect in them,
    // so the columnar jointing reads from far away even where the grazing sun does not pick it out
    float ribc = 1.0 - abs(2.0 * rvFbm(vec2(p.x / 4.2 + rvFbm(p / 40.0, BIG, 2) * 3.0, p.y / 46.0), BIG, 2) - 1.0);
    float furrow = 1.0 - abs(2.0 * rvFbm(vec2(p.x / 11.0 + rvFbm(p / 70.0 + 9.0, BIG, 2) * 2.5, p.y / 120.0) + 51.0, BIG, 2) - 1.0);
    c *= 1.0 - 0.30 * ribc * ribc * ribc - 0.40 * pow(furrow, 6.0);
    c *= 0.92;
    c *= 1.0 - 0.45 * h.b;                                   // joints
    c *= 1.0 - 0.38 * cav;                                   // gullies and niches: darker, so the vertical furrows read
    // vegetation
    vec3 wv = rvWorley(p / 3.1 + (rvFbm(p / 5.0, BIG, 2) - 0.5) * 1.5, BIG);
    // (v-light) dark understorey tint only (the real trees on the ledges are v-trees'): deep olive-brown, not bright green
    vec3 green = mix(vec3(0.040, 0.042, 0.022), vec3(0.085, 0.080, 0.040), wv.z * 0.6 + 0.4 * fine);
    vec3 lf = rvWorley(p / 0.9 + 5.0, BIG);                                                      // leaf clumps
    c = mix(c, green * (0.7 + 0.4 * smoothstep(0.8, 0.0, wv.x)) * (0.8 + 0.4 * lf.z * smoothstep(0.6, 0.1, lf.x)), h.g * 0.85);
    // wet near the falls, damp and darker at the foot
    c *= mix(1.0, 0.40, mk.b);
    c *= mix(0.80, 1.0, smoothstep(5.0, 45.0, p.y));
    // 阳光从林隙照亮两道石灰岩扶壁，崖顶及瀑布两侧落在山影里。
    vec2 q = p + 16. * (rvFbm(p / 32., BIG, 4) - .5);
    float light = exp(-pow(abs(q.x+167.)/21., 2.)) + exp(-pow(abs(q.x+42.)/21., 2.));
    light *= smoothstep(-8.,85.,q.y)*(1.-smoothstep(142.,268.,q.y));
    c *= .39 + 2.5 * light;
    c *= 1. - .6* smoothstep(204.,260.,q.y) * (1.-smoothstep(-160.,-112.,q.x));
    c *= 1. - .69*(1.-smoothstep(-235.,-185.,q.x));
    c *= 1. - .59*smoothstep(225.,295.,q.y);
    gl_FragColor = vec4(c, ao);
  }
`;

// ---------------------------------------------------------------- 网格与材质
function axis(a0, a1, c0, c1, fine, coarse) {
  const out = [];
  for (let v = c0; v > a0; v -= coarse) out.unshift(Math.max(a0, v - coarse));
  const n = Math.round((c1 - c0) / fine);
  for (let i = 0; i <= n; i++) out.push(c0 + (c1 - c0) * i / n);
  for (let v = c1; v < a1; v += coarse) out.push(Math.min(a1, v + coarse));
  return { v: out, i0: out.indexOf(c0), n };
}

export function buildWall(stage) {
  const win = W.window, x0 = win.x[0], y0 = win.y[0], ww = win.x[1] - x0, wh = win.y[1] - y0;
  const ax = axis(W.x[0], W.x[1], win.x[0], win.x[1], W.fine, W.coarse), ay = axis(W.y[0], W.y[1], win.y[0], win.y[1], W.fine, W.coarse);
  const xs = ax.v, ys = ay.v, nx = xs.length, ny = ys.length;
  const gx = ax.n + 1, gy = ay.n + 1;                       // 窗口里的格点数 = 传给显卡的贴图尺寸
  const pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2);
  const D = new Float32Array(gx * gy * 4), M = new Uint8Array(gx * gy * 4), info = {};
  for (let j = 0, k = 0; j < ny; j++) {
    const y = ys[j], gj = j - ay.i0;
    for (let i = 0; i < nx; i++, k++) {
      const x = xs[i], gi = i - ax.i0, d = wallRelief(x, y, info);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = baseZ(x, y) + d;
      // 贴图的纹素中心对着格点：uv = (格点号 + 0.5) / 格点数
      uv[k * 2] = (Math.min(gx - 1, Math.max(0, gi)) + 0.5) / gx; uv[k * 2 + 1] = (Math.min(gy - 1, Math.max(0, gj)) + 0.5) / gy;
      if (gi >= 0 && gi < gx && gj >= 0 && gj < gy) {
        const q = (gj * gx + gi) * 4;
        D[q] = d; D[q + 1] = info.tint; D[q + 2] = info.cleft; D[q + 3] = 1;
        M[q + 2] = Math.round(info.wet * 255); M[q + 3] = 255;
      }
    }
  }
  // 岩台顶面（朝天的面）积土：看上下邻格的 z 差；水痕：每一列从上往下流，岩台边和墙顶上零星的渗水点是源头，往下慢慢淡掉
  const dy = wh / (gy - 1);
  for (let gi = 0; gi < gx; gi++) {
    const xw = gi * (ww / (gx - 1));
    const seep = vnoise2(xw / 2.6, 7.7);
    let flow = seep > 0.48 ? Math.min(1, (seep - 0.48) * 4) : 0, keep = 0.994;
    for (let gj = gy - 1; gj >= 0; gj--) {
      const q = (gj * gx + gi) * 4;
      const up = D[(Math.min(gy - 1, gj + 1) * gx + gi) * 4], dn = D[(Math.max(0, gj - 1) * gx + gi) * 4];
      const zy = (up - dn) / (2 * dy) - W.lean;
      const soil = smooth(0.5, 1.6, -zy);
      M[q] = Math.round(soil * 255);
      // 只有零星的几处往下渗（每隔几米一道），不是整条岩台边都流
      const src = soil * smooth(0.42, 0.60, vnoise2(xw / 2.2 + 31, (gj >> 4) * 1.7));
      if (src > flow) { flow = src; keep = 0.975 + 0.02 * hash2(gi, gj >> 4); }
      else flow *= keep;
      M[q + 1] = Math.round(Math.min(1, flow) * 255);
    }
  }
  const idx = new Uint32Array((nx - 1) * (ny - 1) * 6);
  const tops = xs.map(ridge);
  let k = 0;
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (ys[j] > tops[i]) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = c;   // 朝 +z（朝镜头）为正面
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx.subarray(0, k), 1));
  geo.computeVertexNormals();

  // ---- 烘贴图
  const tD = new THREE.DataTexture(D, gx, gy, THREE.RGBAFormat, THREE.FloatType);
  const tM = new THREE.DataTexture(M, gx, gy, THREE.RGBAFormat, THREE.UnsignedByteType);
  for (const t of [tD, tM]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
  // 纹素中心对着格点，所以贴图盖住的范围比窗口四周各多半格
  const hx = ww / (gx - 1) / 2, hy = wh / (gy - 1) / 2;
  const sun = new THREE.Vector3(...SUN.dir).normalize();
  const uniforms = {
    tD: { value: tD }, tM: { value: tM }, tH: { value: null },
    uWin: { value: new THREE.Vector4(x0 - hx, y0 - hy, ww + 2 * hx, wh + 2 * hy) }, uGrid: { value: new THREE.Vector2(gx, gy) },
    uBase: { value: new THREE.Vector4(W.z0, W.curve, W.curveR ?? W.curve, W.lean) }, uSun: { value: sun }, uPass: { value: 0 },
  };
  const [tw, th] = W.texture;
  const fine = bakeTexture(stage.renderer, { width: tw, height: th, fragment: FINE_FRAG, uniforms, type: THREE.HalfFloatType, anisotropy: 1 });
  uniforms.tH.value = fine;
  const albedo = bakeTexture(stage.renderer, { width: tw, height: th, fragment: FINAL_FRAG, uniforms, srgb: true });
  uniforms.uPass = { value: 1 };
  const normal = bakeTexture(stage.renderer, { width: tw, height: th, fragment: FINAL_FRAG, uniforms });
  fine.userData.target.dispose(); tD.dispose(); tM.dispose();

  const mat = new THREE.MeshStandardMaterial({ map: albedo, normalMap: normal, normalMapType: THREE.ObjectSpaceNormalMap, roughness: 0.96, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nfloat wallAO = 1.0;\nfloat wallSun = 1.0;')
      .replace('#include <map_fragment>', 'vec4 wallA = texture2D(map, vMapUv);\n  diffuseColor.rgb *= wallA.rgb;\n  wallAO = wallA.a;')
      .replace('#include <normal_fragment_maps>', 'vec4 wallNT = texture2D(normalMap, vNormalMapUv);\n  normal = normalize(normalMatrix * (wallNT.xyz * 2.0 - 1.0));\n  wallSun = wallNT.a;')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= wallSun;'))
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= wallAO;');
  };
  mat.customProgramCacheKey = () => 'wall-rock';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wall'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.pickable = true;
  // 拾取：沿射线找 z = wallZ(x, y) 的交点（三十万个三角形逐个求交太慢）
  mesh.raycast = (rc, hits) => {
    const o = rc.ray.origin, d = rc.ray.direction;
    if (d.z > -1e-3) return;
    let t = Math.max(rc.near, (W.z0 + 260 - o.z) / d.z), prev = t;
    const tEnd = Math.min(rc.far, (W.z0 - 80 - o.z) / d.z);
    const f = (s) => o.z + d.z * s - wallZ(o.x + d.x * s, o.y + d.y * s);
    if (f(t) < 0) return;
    for (; t < tEnd; prev = t, t += 2) if (f(t) < 0) break;
    if (t >= tEnd) return;
    let a = prev, b = t;
    for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(m) < 0) b = m; else a = m; }
    const p = rc.ray.at(b, new THREE.Vector3());
    if (p.x < W.x[0] || p.x > W.x[1] || p.y < W.y[0] || p.y > W.y[1]) return;
    hits.push({ distance: b, point: p, object: mesh });
  };
  return mesh;
}
