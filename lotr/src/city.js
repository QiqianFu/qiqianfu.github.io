// 白城：全部由代码生成的几何体，合并成一个带索引的网格（一次绘制，约 12 万个三角形，建模几十毫秒）。
//   七层：第一层是外城墙和墙内与地面齐平的城区；第二到第七层是六级台地，各由一道高耸的挡土墙托着；
//   白塔与王城建在第七层上。一道岩脊像船的龙骨：顶面与第七层齐平，从王城一路水平伸到城门内小广场的上方，
//   迎面的棱近乎直立地落到第一层的地面；它把第二到第七层全部劈成两半，街道从岩脊上的隧道口穿过去。
//   这是一座古老、打过仗、但还立着的城：
//   · 没有哪一段墙和旁边那段是一个模子刻的——每道墙分成长短不一的许多段，一段一个做法（尖拱盲券、两层圆拱、光墙、
//     大墩子、更老更矮的一段、凸出的棱堡……），开间宽窄不等，扶壁和塔有粗有细、有高有矮、有缺的；房屋的宽窄、高矮、
//     进退也各不相同，街上留着院子和空地。
//   · 墙头有伤（见 HERO_DMG 和 damage()）：缺了的垛口、塌掉的女墙、崩出缺口的墙头（露出深色的墙芯）、崩坏的塔顶、
//     墙脚的碎石堆；这些是几何体。剥落的面层、裂缝、补过的石头、缺口下面的污迹在片元着色器里画。
//   几何体负责体量；窗、拱、石缝、腰线、岩层、剥落与裂缝由着色器按"墙面自己的坐标"画（每个顶点带着墙面上的米制坐标
//   和样式号），小于一个像素的细节会自己淡出。光照用 glsl.js 里全场景共用的那一套。全部随机来自固定种子，每次加载相同。
// 坐标是白城自己的：+x 是岩脊指向的方向，y = 0 是外城墙内的地面。尺寸全部按 layout.js 里的 CITY 包络来：
//   外墙半径 = CITY.radius，第七层高度 = CITY.top，白塔塔尖 = CITY.spire。
import * as THREE from 'three';
import { CITY, SUN_DIR, heightAt } from './world.js';
import { rng, fbm, smoothstep } from './noise.js';
import { VERT_PARS, VERT_END, FRAG_COMMON, FRAG_END, withShared } from './glsl.js';
import { fxOn } from './street/fx.js';

/** 每层外墙的半径（第一个是外城墙），以及每层地面的高度（最后一个是王城所在的第七层）。 */
export const RING = [1, 0.755, 0.628, 0.515, 0.405, 0.293, 0.185].map((k) => Math.round(k * CITY.radius));
export const TERRACE = [0, 0.231, 0.406, 0.565, 0.718, 0.854, 1].map((k) => Math.round(k * CITY.top));
export const CITY_LAYER = 2;

// 墙面样式号（写在顶点属性 aMat.x 里，着色器按它决定画什么）
const S_PLAIN = 0, S_WIN = 1, S_ARCH = 2, S_ARCADE = 3, S_WALL = 4, S_ROCK = 5, S_ROOF = 6, S_PAVE = 7, S_GATE = 8, S_SLIT = 9;

const CITY_VERT = /* glsl */`
${VERT_PARS}
attribute vec4 aCol;
attribute vec2 aUv;
attribute vec4 aMat;
varying vec4 vCol;
varying vec2 vUv;
varying vec4 vMat;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPos = wp.xyz;
  vNor = normalize(mat3(modelMatrix) * normal);
  vCol = aCol; vUv = aUv; vMat = aMat;
  gl_Position = projectionMatrix * viewMatrix * wp;
  ${VERT_END}
}`;
const CITY_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vPos;
varying vec3 vNor;
varying vec4 vCol;   // rgb: stone tint, a: baked occlusion
varying vec2 vUv;    // metres along the face, metres up the face (walls); see each style
varying vec4 vMat;   // style, seed, two style parameters

// signed distance (m) to an opening standing on y = 0: half width hw, height h
float sdRound(vec2 p, float hw, float h) {
  p.x = abs(p.x);
  float yc = h - hw;
  if (p.y > yc) return length(vec2(p.x, p.y - yc)) - hw;
  return max(p.x - hw, -p.y);
}
float sdPoint(vec2 p, float hw, float h) {
  p.x = abs(p.x);
  float yc = h - 1.732 * hw;
  if (p.y > yc) return length(vec2(p.x + hw, p.y - yc)) - 2.0 * hw;
  return max(p.x - hw, -p.y);
}
float sdRect(vec2 p, float hw, float h) { return max(abs(p.x) - hw, max(-p.y, p.y - h)); }
float cover(float d, float px) { return clamp(0.5 - d / px, 0.0, 1.0); }
// a projecting course: lit top edge, shadow underneath. s = height above its lower edge
float course(float s, float px) {
  float e = 0.5 * px + 0.05;
  float lit = smoothstep(-e, e, s) * (1.0 - smoothstep(0.8 - e, 0.8 + e, s));
  float sh = smoothstep(-0.9 - e, -0.9 + e, s) * (1.0 - smoothstep(-e, e, s));
  return 1.0 + 0.07 * lit - 0.24 * sh;
}
// ashlar blocks: tone per block and joints, faded out before they get smaller than a pixel
float masonry(vec2 m, float px, vec2 size) {
  vec2 b = m / size;
  b.x += 0.5 * mod(floor(b.y), 2.0);
  vec2 f = fract(b);
  float tone = lotrHash(floor(b)) - 0.5;
  float j = min(min(f.x, 1.0 - f.x) * size.x, min(f.y, 1.0 - f.y) * size.y);
  float joint = 1.0 - smoothstep(0.0, 0.05 + px, j);
  float fade = 1.0 - smoothstep(0.15, 0.75, px / size.y);
  return 1.0 + (tone * 0.13 - joint * 0.10) * fade;
}

// relief of the bare rock: fissures running down the face, and lumps
float rockBed(vec3 p) { return (p.y + 16.0 * texture(uNoise3, p / 70.0).r + 5.0 * texture(uNoise3, p / 33.0).g + 0.12 * (p.x + p.z)) / 6.5; }
// metre-scale relief of the rock face (metres), a field in 3D: its gradient bends the normal on any face, steep or not
float rockF(vec3 p) {
  return 1.5 * texture(uNoise3, p / 31.0).a + 1.1 * texture(uNoise3, p / 53.0).r + 0.6 * texture(uNoise3, vec3(p.x, p.y * 1.8, p.z) / 40.0).b;
}
const float CITY_Y = ${CITY.y.toFixed(1)};

void main() {
  vec3 N = normalize(vNor);
  float style = floor(vMat.x + 0.5), seed = vMat.y;
  vec3 alb = vCol.rgb;
  float ao = vCol.a;
  float wallness = 1.0 - abs(N.y);
  float px = max(length(dFdx(vUv)), length(dFdy(vUv)));
  float dark = 0.0, tint = 1.0, dmg = 0.0, spj = 0.0, mason = 0.0, work = 0.0, fxSp = 0.0;

  // weathering shared by everything: streaks running down the walls, blotches, grain
  // (the 3D noise has no mip levels: keep every lookup at half a metre per texel or coarser, or it shimmers)
  float streak = texture(uNoise3, vec3(vPos.x / 31.0, vPos.y / 230.0, vPos.z / 31.0)).r;
  float fine = texture(uNoise3, vec3(vPos.x / 30.0, vPos.y / 110.0, vPos.z / 30.0)).a;
  float blotch = texture(uNoise3, vPos / 83.0).a;

  if (style > 0.5 && (style < 3.5 || style > 8.5)) {
    // ---- a house front: one opening per bay per storey
    vec2 cs = max(vMat.zw * 0.1, vec2(0.6));
    vec2 cell = floor(vUv / cs);
    vec2 f = vUv - cell * cs;
    vec2 p = vec2(f.x - 0.5 * cs.x, f.y);
    float h1 = lotrHash(cell * 1.7 + seed * 0.37);
    // each front has its own window size and its own share of blank bays; ground floors are mostly closed
    float hr = lotrHash(vec2(cell.y, seed + 0.5));
    float ws = mix(0.72, 1.05, lotrHash(vec2(seed, 3.7))) * mix(0.62, 1.0, hr);
    float skip = mix(0.10, 0.48, lotrHash(vec2(seed, 9.1))) + 0.45 * step(cell.y, 0.5) + step(hr, 0.10);
    float d;
    if (style > 8.5) d = sdRect(p - vec2(0.0, 0.30 * cs.y), 0.30, 0.40 * cs.y) + step(h1, 0.5) * 9.0;
    else if (style < 1.5) d = sdRect(p - vec2(0.0, 0.28 * cs.y), min(0.19 * cs.x, 0.75) * ws, 0.44 * cs.y * ws) + step(h1, skip) * 9.0;
    else if (style > 2.5 && cell.y < 0.5) d = sdRound(p, 0.34 * cs.x, 0.80 * cs.y);
    else d = sdRound(p - vec2(0.0, 0.24 * cs.y), min(0.20 * cs.x, 1.7) * ws, 0.56 * cs.y * ws) + step(h1, skip) * 9.0;
    dark = cover(d, px) * (1.0 - smoothstep(1.0, 2.4, px));
    // sill / storey line, the foot of the wall
    float line = 1.0 - smoothstep(0.0, 0.16 + px, abs(f.y - 0.12));
    tint *= 1.0 - 0.10 * line * (1.0 - smoothstep(0.4, 1.2, px)) * step(0.5, cell.y);
    tint *= masonry(vUv, px, vec2(1.7, 0.85));
    ao *= mix(0.36, 1.0, smoothstep(0.0, 8.0, vUv.y));
    tint *= mix(0.58, 1.0, smoothstep(0.0, 10.0, vUv.y + 7.0 * streak));
  } else if (style > 3.5 && style < 4.5) {
    // ---- a great wall. vUv.x = 32 * stretch + bay + fraction across the bay, vUv.y = metres above its foot;
    //      vMat.z = bay width (0.1 m), vMat.w = wall height (m); seed = treatment + 8 * damage + 32 * flags.
    //      Every stretch has its own treatment and its own heights, so no two stretches look stamped alike.
    float bw = vMat.z * 0.1, H = vMat.w, y = vUv.y;
    float var = mod(seed, 8.0), flags = floor(seed / 32.0 + 0.01);
    dmg = mod(floor(seed / 8.0 + 0.01), 4.0);
    float f1 = mod(flags, 2.0), f2 = mod(floor(flags / 2.0), 2.0), f4 = floor(flags / 4.0);
    vec2 m = vec2(vUv.x * bw, y);
    px = max(length(dFdx(m)), length(dFdy(m)));
    float fx = fract(vUv.x), bay = floor(vUv.x), sid = floor(vUv.x / 32.0);
    float hs = lotrHash(vec2(sid, H)), hs2 = lotrHash(vec2(sid + 7.0, H)), hb = lotrHash(vec2(bay, H + 1.0));
    vec2 p = vec2((fx - 0.5) * bw, y);
    vec2 blk = vec2(2.8, 1.4);
    if (var < 0.5) {
      // tall blind lancets with a few windows inside them
      float foot = mix(5.0, 13.0, hs2), top = H - mix(15.0, 30.0, hs) - 6.0 * step(0.8, hb);
      float dA = sdPoint(vec2(p.x, y - foot), min(0.5 * bw - 2.0, 3.8), top - foot);
      float rec = cover(dA, px);
      float rim = rec * (1.0 - smoothstep(0.0, 1.4, -dA));
      tint *= 1.0 - 0.20 * rec - 0.30 * rim;
      vec2 wc = vec2(floor(fx * 2.0), floor(y / 6.5));
      vec2 wp = vec2((fract(fx * 2.0) - 0.5) * bw * 0.5, y - wc.y * 6.5 - 2.0);
      dark = cover(sdRound(wp, 0.55, 2.4) + step(lotrHash(wc + bay * 3.1 + H), 0.35 + 0.5 * hs2) * 9.0 + step(-1.8, dA) * 9.0, px);
    } else if (var < 1.5) {
      // the outer wall: arrow loops, not in every bay and not all at one height
      float sh = fx * 2.0 + hb;
      vec2 gp = vec2((fract(sh) - 0.5) * bw * 0.5, y - (H - mix(8.5, 13.5, hs)));
      dark = cover(sdRect(gp, 0.32, 2.4), px) * f1 * step(0.3, lotrHash(vec2(bay, floor(sh))));
      blk = vec2(3.2, 1.6);
    } else if (var < 2.5) {
      blk = vec2(2.8, 1.4);
    } else if (var < 3.5) {
      // bare battered wall: big blocks, a slit here and there
      blk = vec2(3.6, 1.8);
      vec2 gp = vec2(p.x - (hb - 0.5) * bw * 0.5, y - H * mix(0.45, 0.8, hs2));
      dark = cover(sdRect(gp, 0.35, 2.6), px) * step(0.6, lotrHash(vec2(bay, 3.0)));
    } else if (var < 4.5) {
      // two tiers of round-headed blind arches, two to a bay
      float mid = H * mix(0.40, 0.52, hs);
      float qx = (fract(fx * 2.0) - 0.5) * bw * 0.5, hwA = 0.25 * bw - 1.1;
      float dA = min(sdRound(vec2(qx, y - 6.0), hwA, mid - 8.5), sdRound(vec2(qx, y - mid - 2.0), hwA, H - mid - mix(14.0, 21.0, hs2)));
      float rec = cover(dA, px);
      tint *= 1.0 - 0.18 * rec - 0.28 * rec * (1.0 - smoothstep(0.0, 1.2, -dA));
      tint *= course(y - mid, px);
    } else {
      // an older stretch: smaller, rougher, darker stone
      blk = vec2(1.9, 0.95);
      tint *= 0.90 + 0.25 * (lotrHash(floor(m / vec2(5.7, 2.85))) - 0.5) * (1.0 - smoothstep(0.6, 1.6, px));
    }
    // a gallery of arched openings under the parapet, string courses: here and there, never all the way round
    if (f1 > 0.5 && (var < 0.5 || var > 2.5)) {
      float gn = max(1.0, floor(bw / 3.1 + 0.5));
      vec2 gp = vec2((fract(fx * gn) - 0.5) * bw / gn, y - (H - mix(8.6, 11.5, hs2)));
      dark = max(dark, cover(sdRound(gp, 0.62, 2.7), px) * step(0.3, lotrHash(vec2(floor(fx * gn), bay) + H)));
    }
    if (f2 > 0.5) tint *= course(y - (H - mix(3.8, 6.5, hs)), px);
    if (f4 > 0.5) tint *= course(y - H * mix(0.30, 0.62, hs2), px);
    tint *= masonry(m, px, blk);
    // (whole blocks fall together: each block nudges the spalling threshold, so patches end on joints)
    vec2 bb = m / blk;
    bb.x += 0.5 * mod(floor(bb.y), 2.0);
    spj = (lotrHash(floor(bb) + 3.7) - 0.5) * 0.07 * (1.0 - smoothstep(0.5, 1.4, px));
    // repairs: panels of newer (paler) or older (darker) stone let into the face
    vec2 pc = vec2(9.8, 7.0), pi = floor(m / pc), pf = m - pi * pc;
    vec2 plo = floor(vec2(lotrHash(pi + 1.3), lotrHash(pi + 2.9)) * vec2(2.9, 2.2)) * blk * vec2(0.5, 1.0);
    vec2 psz = (vec2(1.0, 2.0) + floor(vec2(lotrHash(pi + 4.1), lotrHash(pi + 5.7)) * vec2(2.9, 2.9))) * blk;
    float pin = cover(max(max(plo.x - pf.x, pf.x - plo.x - psz.x), max(plo.y - pf.y, pf.y - plo.y - psz.y)), px);
    tint *= 1.0 + pin * step(lotrHash(pi + H * 0.37), 0.10 + 0.07 * dmg) * (lotrHash(pi + 8.8) < 0.55 ? 0.17 : -0.20) * (1.0 - smoothstep(0.8, 2.2, px));
    // cracks running down from the head of the wall where it is hurt
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      float hk = lotrHash(vec2(bay + fk * 17.0, H + 3.0));
      float len = (0.3 + 0.7 * lotrHash(vec2(bay, fk + 5.0))) * min(H, 40.0) * (0.10 + 0.17 * dmg);
      float wob = texture2D(uNoise2, vec2(y / 47.0, hk)).g - 0.5, wob2 = texture2D(uNoise2, vec2(y / 9.0, hk + 0.31)).b - 0.5;
      float dx = abs(p.x - (hk - 0.5) * bw * 0.8 - wob * 3.0 - wob2 * 0.8);
      float wdt = 0.05 + 0.17 * smoothstep(H - len, H - 2.0, y);
      dark = max(dark, 0.8 * cover(dx - wdt, px) * step(H - len, y) * step(fk + 1.5, dmg) * step(0.35, lotrHash(vec2(bay + fk, 9.0))));
    }
    dark *= 1.0 - smoothstep(1.0, 2.4, px);
    ao *= mix(0.50, 1.0, smoothstep(0.0, 8.0, y));
    tint *= mix(0.55, 1.0, smoothstep(0.0, 28.0, y + 18.0 * streak));
    tint *= 0.94 + 0.12 * hb;
    tint *= 1.0 - 0.30 * step(2.5, dmg) * smoothstep(H - 30.0, H - 6.0, y + 16.0 * (fine - 0.5)) * (0.5 + 0.5 * streak);
    // stains running down from the parapet, heavier under a damaged coping
    tint *= 1.0 - (0.40 + 0.10 * dmg) * smoothstep(0.45 - 0.05 * dmg, 0.80, fine) * smoothstep(H - 34.0, H - 3.0, y);
  } else if (style > 4.5 && style < 5.5) {
    // ---- the rock spur: bare rock below, dressed masonry on top. The geometry carries the big relief.
    //      vUv.x: metres along the face from the edge; vUv.y: metres above the foot of the masonry, plus 210
    //      (that line steps up and down along the ridge, so it comes from the geometry)
    float yA = vPos.y - CITY_Y;
    float wpx = max(length(dFdx(vPos)), length(dFdy(vPos)));
    // the masonry ends block by block, not on a ruled line
    vec2 mb = vec2(vUv.x / 2.6 + 0.5 * mod(floor(yA / 1.3), 2.0), yA / 1.3);
    mason = smoothstep(-0.25, 0.25, vUv.y - 210.0 + (lotrHash(floor(mb) + 17.0) - 0.5) * 2.6 * (1.0 - smoothstep(0.6, 1.5, px)));
    float w1 = texture(uNoise3, vPos / 150.0).r, w2 = texture(uNoise3, vPos / 41.0).a;
    float st = yA + 0.08 * abs(vUv.x) + 30.0 * w1 + 7.0 * w2;
    float b1 = texture2D(uNoise2, vec2(st / 47.0, 0.37)).g, b2 = texture2D(uNoise2, vec2(st / 9.0, 0.71)).b;
    float crk = texture(uNoise3, vec3(vPos.x / 36.0, vPos.y / 150.0, vPos.z / 36.0)).b;
    // metre-scale relief: the 3D gradient of rockF, kept in the tangent plane, faded before it would alias
    float h0 = rockF(vPos);
    vec3 g = (vec3(rockF(vPos + vec3(0.8, 0.0, 0.0)), rockF(vPos + vec3(0.0, 0.8, 0.0)), rockF(vPos + vec3(0.0, 0.0, 0.8))) - h0) / 0.8;
    g -= N * dot(g, N);
    // work: 1 on faces the masons cut flat (from the geometry), 0 on the natural rock
    work = clamp(vMat.z / 250.0, 0.0, 1.0) * (1.0 - mason);
    N = normalize(N - g * 0.9 * (1.0 - mason) * (1.0 - 0.8 * work) * (1.0 - smoothstep(1.2, 3.5, wpx)));
    float cav = smoothstep(0.9, 2.3, h0);
    float rock = (0.84 + 0.24 * b1) * (0.92 + 0.16 * b2) * (1.0 - 0.26 * smoothstep(0.40, 0.18, crk)) * (0.88 + 0.22 * lotrHash(vec2(floor(rockBed(vPos)), 7.0)))
               * mix(0.82, 1.04, cav) * mix(0.84, 1.0, smoothstep(10.0, 170.0, yA));
    float mas = masonry(vec2(vUv.x, yA), px, vec2(2.6, 1.3)) * course(yA - 239.0, px) * 1.02;
    // a cut face: cleaner and paler than the weathered rock, worked in lifts about 1.4 m high, each lift dressed
    // with rows of slanting chisel strokes and, here and there, the half-round grooves of a drill line
    float lift = fract(yA / 1.4 + 0.15 * lotrHash(vec2(floor(vUv.x / 6.0), 5.0)));
    float lf = 1.0 - smoothstep(0.5, 1.6, px);
    float liftLine = (1.0 - smoothstep(0.0, 0.06 + 0.5 * px, min(lift, 1.0 - lift) * 1.4)) * lf;
    float hatch = abs(fract((vUv.x * 0.8 + yA * (mod(floor(yA / 1.4), 2.0) > 0.5 ? 1.0 : -1.0)) / 0.42) - 0.5) * 2.0;
    float strokes = (1.0 - smoothstep(0.25, 0.8, px)) * (smoothstep(0.55, 0.95, hatch) - 0.4);
    float drill = (1.0 - smoothstep(0.0, 0.08 + 0.4 * px, abs(fract(vUv.x / 1.7) - 0.5) * 1.7)) * step(0.72, lotrHash(vec2(floor(vUv.x / 1.7), floor(yA / 9.0)))) * lf;
    float cut = (0.98 + 0.08 * b2) * (1.0 - 0.10 * liftLine) * (1.0 - 0.06 * strokes) * (1.0 - 0.18 * drill) * mix(0.90, 1.0, cav);
    // Diagonal cleavage and deep fractures down the exposed nose of the spur.
    float joint = vUv.x - 9.0 * w1 - 6.0 * w2 - 0.16 * (${CITY.top.toFixed(1)} - yA);
    float split = abs(sin(joint * 0.15 + crk * 2.3));
    float lip = 1.0 - smoothstep(0.08, 0.38, split);
    float worn = (1.0 - smoothstep(0.0, 117.0, vUv.x)) * smoothstep(0.27, 0.57, w1);
    tint *= mix(mix(rock, cut, work), mas, mason) * (1.0 - 0.86 * lip * worn);
    N = normalize(N + worn * (crk - 0.5) * vec3(2.7, 1.3, -4.0));
    alb = mix(alb, vec3(dot(alb, vec3(0.3333))), 0.30 * (1.0 - mason) * (1.0 - 0.6 * work));
    dark = mason * cover(sdRound(vec2(mod(vUv.x, 5.2) - 2.6, yA - 231.0), 0.6, 2.6), px) * step(0.45, lotrHash(vec2(floor(vUv.x / 5.2), 3.0))) * (1.0 - smoothstep(1.0, 2.4, px));
  } else if (style > 5.5 && style < 6.5) {
    // ---- roofs: courses of slates
    vec2 q = vUv / vec2(1.3, 0.8);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    float fade = 1.0 - smoothstep(0.2, 0.8, px);
    tint *= 1.0 + (lotrHash(floor(q) + seed) - 0.5) * 0.22 * fade;
    tint *= 0.90 + 0.20 * fine;
  } else if (style > 6.5 && style < 7.5) {
    tint *= 0.88 + 0.24 * blotch;
  } else if (style > 7.5 && style < 8.5) {
    // ---- a gate: one great pointed arch (vUv.x from the centre line; vMat.zw: half width, height, in 0.1 m)
    float d = sdPoint(vUv, vMat.z * 0.1, vMat.w * 0.1);
    dark = cover(d, px);
    float ring = cover(d - 1.1, px) - dark;
    tint *= 1.0 + 0.08 * ring - 0.20 * (cover(d - 1.5, px) - cover(d - 1.1, px));
    float ah = vMat.w * 0.1;
    vec2 gc = vec2(3.4, 5.6);
    vec2 gq = vec2(vUv.x + 0.5 * gc.x, vUv.y);
    vec2 gf = gq - floor(gq / gc) * gc;
    dark = max(dark, cover(sdRound(vec2(gf.x - 0.5 * gc.x, gf.y - 1.5), 0.6, 2.9) + step(vUv.y, ah + 4.5) * 9.0 + step(ah + 10.1, vUv.y) * step(vUv.y, seed * 0.5 - 13.0) * 9.0, px) * (1.0 - smoothstep(1.0, 2.4, px)));
    tint *= course(vUv.y - (ah + 3.2), px);
    tint *= masonry(vUv, px, vec2(2.4, 1.2));
    ao *= mix(0.60, 1.0, smoothstep(0.0, 5.0, vUv.y));
  }

  float stain = smoothstep(0.38, 0.70, streak);
  // (the dressed top of the spur keeps its stains light; the bare rock below it takes heavier streaks and blotches)
  float keel = step(4.5, style) * step(style, 5.5), bare = keel * (1.0 - mason) * (1.0 - 0.75 * work);
  float wx = mix(1.0, mix(1.10, mix(0.46, mix(0.80, 0.66, bare), keel), stain), wallness) * mix(0.66 + 0.62 * blotch, mix(0.86 + 0.24 * blotch, 0.76 + 0.40 * blotch, bare), keel) * (0.88 + 0.24 * fine);
  alb *= tint * wx;
  // the stone drifts a little warm or cool across the city
  alb *= mix(vec3(1.035, 1.0, 0.95), vec3(0.955, 1.0, 1.045), texture(uNoise3, vPos / 210.0).g);
  // spalling: patches where the facing stone has fallen away and the rougher, darker core shows, with the shadow of the
  // surviving facing along the top of each patch. More of it where the wall is damaged, and in the hurt quarters of the city
  if (style < 4.5 || style > 7.5) {
    float wpx = max(length(dFdx(vPos)), length(dFdy(vPos)));
    float zone = texture(uNoise3, vPos / 270.0).g;
    float lvl = clamp(dmg * 0.30 + (zone - 0.56) * 2.0, 0.0, 1.0);
    float th = mix(0.700, 0.605, lvl), e = 0.008 + 0.016 * wpx;
    float n0 = texture(uNoise3, vPos / 31.0).r + spj;
    float n1 = texture(uNoise3, (vPos + vec3(0.0, 0.9, 0.0)) / 31.0).r + spj;
    float sp = smoothstep(th - e, th + e, n0) * smoothstep(0.3, 0.6, wallness) * (1.0 - smoothstep(1.5, 4.0, wpx));
    float lip = sp * (1.0 - smoothstep(th - e, th + e, n1));
    alb = mix(alb, alb * vec3(0.70, 0.65, 0.59) * (0.80 + 0.4 * fine), sp);
    alb *= 1.0 - 0.38 * lip;
    ao *= 1.0 - 0.2 * sp;
    fxSp = sp;
  }
  // ---- fx (see street/fx.js for the sources; ?fxoff=cityage,cityspec)
  vec2 fxSunH = normalize(uSunDir.xz);
  float fxAway = max(0.0, -dot(N.xz, fxSunH)) * wallness;       // walls turned away from the sun
#ifdef FX_CITYAGE
  {
    // the rings did not age alike: the lower ones are older and greyer, the citadel is kept white
    float yT = clamp((vPos.y - CITY_Y) / ${CITY.top.toFixed(1)}, 0.0, 1.2);
    alb *= mix(vec3(0.925, 0.915, 0.90), vec3(1.045, 1.045, 1.05), smoothstep(0.08, 0.95, yT));
    // faces the sun never reaches: grey-green algae and lichen in blotches, heavier where the streaks run
    float lich = fxAway * smoothstep(0.40, 0.64, blotch * 0.6 + streak * 0.4);
    alb = mix(alb, alb * vec3(0.66, 0.73, 0.62), 0.60 * lich);
    // up-facing stone in the sun (roofs, wall heads, terraces): a warm ochre lichen crust in patches, dust in the rest
    float upF = smoothstep(0.45, 0.9, N.y);
    alb = mix(alb, alb * vec3(1.03, 0.92, 0.72), 0.55 * upF * smoothstep(0.50, 0.68, fine));
    alb *= 1.0 - 0.10 * upF * smoothstep(0.35, 0.65, blotch);
  }
#endif
  alb = mix(alb, vec3(0.035, 0.04, 0.05), dark * 0.95);
  ao *= 1.0 - 0.5 * dark;

  // Slanting edge of the cloud over the lower wards.
  float east = dot(vPos.xz, vec2(-0.923, -0.385));
  float light = smoothstep(122.0, 269.0, vPos.y + 0.47 * east + 20.0 * blotch);
  light = mix(light, smoothstep(139.0, 196.0, vPos.y + 0.26 * east + 16.0 * blotch), keel);
  float vis = mix(0.071, 1.0, light) * mix(0.68, 1.0, cloudShadow(vPos)) * shadowPCF(uCityShadow, uCityShadowMat, vPos + N * 0.7, 0.0006, 1.0 / 4096.0);
  vec3 col = lotrShade(alb, N, ao, vis * mix(0.65, 1.0, ao));
  // light thrown back up by sunlit stone and ground
  col += alb * uSunCol * 0.018 * ao * (1.0 - N.y * 0.5);
#ifdef FX_CITYAGE
  // a wall turned away from the sun faces sunlit stone across the street: warm light comes back onto it, more of it
  // low down (near the lit pavement), while its head keeps the cool sky - the shaded side is no longer one flat grey
  col += alb * uSunCol * vec3(1.0, 0.90, 0.74) * 0.020 * fxAway * cloudShadow(vPos) * mix(0.45, 1.0, ao);
#endif
#ifdef FX_CITYSPEC
  {
    // dressed white stone is not a perfect diffuser: a broad sun lobe whose width follows the weathering (clean ashlar
    // smoother; stained, spalled and bare rock rough), and the sky mirrored at grazing angles (Fresnel)
    vec3 V = normalize(cameraPosition - vPos);
    float clean = clamp(tint * wx, 0.0, 1.0);
    float rough = clamp(mix(0.95, 0.50, smoothstep(0.50, 0.98, clean)) + 0.25 * fxSp + 0.3 * step(4.5, style) * step(style, 5.5), 0.45, 1.0);
    vec3 H = normalize(V + uSunDir);
    float nh = max(dot(N, H), 0.0), nv = max(dot(N, V), 1e-3), nl = max(dot(N, uSunDir), 0.0), vh = max(dot(V, H), 0.0);
    float a = rough * rough, a2 = a * a, dd = nh * nh * (a2 - 1.0) + 1.0;
    float D = a2 / (3.14159 * dd * dd), k = a * 0.5;
    float G = 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
    float F = 0.04 + 0.96 * pow(1.0 - vh, 5.0);
    vec3 spec = uSunCol * (vis * mix(0.65, 1.0, ao)) * nl * D * G * F;
    vec3 R = reflect(-V, N);
    float Fe = 0.04 + (max(1.0 - rough, 0.04) - 0.04) * pow(1.0 - nv, 5.0);
    vec3 env = skyColor(normalize(vec3(R.x, max(R.y, 0.03), R.z))) * Fe * ao * (1.0 - 0.6 * rough);
    col += (spec + env) * (1.0 - dark);
  }
#endif
  col *= mix(0.73, 1.09, light);
  col += alb * vec3(0.21, 0.205, 0.192) * smoothstep(-90.0, 228.0, east) * ao;
  // Warm sunlight grazes the outer battlement and picks up the moulding.
  float curtain = smoothstep(${(CITY.radius-28).toFixed(1)}, ${(CITY.radius-3).toFixed(1)}, length(vPos.xz));
  col += curtain * alb * ao * vec3(0.45,0.43,0.39) * (0.18 + 0.82 * smoothstep(-97.0, 223.0, east));
  col = applyFog(col, cameraPosition, vPos);
  gl_FragColor = vec4(col, 1.0);
  ${FRAG_END}
}`;

const TAU = Math.PI * 2, NO = {};
const sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const UP = [0, 1, 0];

/** 局部坐标系：原点 (x, y, z)，绕 y 轴转 yaw；返回"局部坐标 → 白城坐标"的函数。局部 +z 是建筑的正面。 */
const frame = (x, y, z, yaw) => { const cs = Math.cos(yaw), sn = Math.sin(yaw); return (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs]; };
/** 极坐标 (r, a) 处、正面朝外的坐标系。 */
const polarFrame = (r, a, y, twist = 0) => frame(Math.cos(a) * r, y, Math.sin(a) * r, Math.PI / 2 - a + twist);
const sub = (F, ox, oy, oz) => (lx, ly, lz) => F(lx + ox, ly + oy, lz + oz);
/** 再转 90 度：新坐标系的 x 是原来的 z。 */
const turn = (F) => (lx, ly, lz) => F(-lz, ly, lx);

// ---------------------------------------------------------------- 几何体收集器
// 顶点：位置（float32×3）、法线（int8×4）、颜色+遮蔽（uint8×4）、墙面坐标（float32×2）、样式（uint8×4）；四边形共用顶点，带索引。
class Builder {
  constructor(cap = 1 << 19) {
    this.cap = cap; this.icap = cap * 2; this.nv = 0; this.ni = 0;
    this.P = new Float32Array(cap * 3); this.N = new Int8Array(cap * 4); this.C = new Uint8Array(cap * 4); this.U = new Float32Array(cap * 2); this.M = new Uint8Array(cap * 4);
    this.I = new Uint32Array(this.icap);
    this.m0 = 0; this.m1 = 0; this.m2 = 10; this.m3 = 10;
    /** 设了 ref 之后，quad / tri 会自动把面翻到背对 ref 的一侧（凸体不用再操心顶点顺序）。 */
    this.ref = null;
  }
  room(v, i) {
    if (this.nv + v > this.cap) {
      this.cap *= 2;
      for (const [k, n] of [['P', 3], ['N', 4], ['C', 4], ['U', 2], ['M', 4]]) { const a = new this[k].constructor(this.cap * n); a.set(this[k]); this[k] = a; }
    }
    if (this.ni + i > this.icap) { this.icap *= 2; const a = new Uint32Array(this.icap); a.set(this.I); this.I = a; }
  }
  /** 之后的面用这个样式。a、b 是样式自己的两个参数（0..255）。 */
  mat(style = 0, seed = 0, a = 10, b = 10) {
    this.m0 = style; this.m1 = seed & 255; this.m2 = Math.max(0, Math.min(255, Math.round(a))); this.m3 = Math.max(0, Math.min(255, Math.round(b)));
    return this;
  }
  vert(p, nx, ny, nz, col, ao, u, v) {
    const i = this.nv++, i3 = i * 3, i4 = i * 4;
    this.P[i3] = p[0]; this.P[i3 + 1] = p[1]; this.P[i3 + 2] = p[2];
    this.N[i4] = Math.round(nx * 127); this.N[i4 + 1] = Math.round(ny * 127); this.N[i4 + 2] = Math.round(nz * 127);
    this.C[i4] = Math.min(255, col[0] * 255); this.C[i4 + 1] = Math.min(255, col[1] * 255); this.C[i4 + 2] = Math.min(255, col[2] * 255); this.C[i4 + 3] = Math.max(0, Math.min(255, ao * 255));
    this.U[i * 2] = u; this.U[i * 2 + 1] = v;
    this.M[i4] = this.m0; this.M[i4 + 1] = this.m1; this.M[i4 + 2] = this.m2; this.M[i4 + 3] = this.m3;
    return i;
  }
  /** 平面四边形：a b 是下边，c d 是上边（从外面看逆时针）；ao0 / ao1 是下边 / 上边的遮蔽；(u0,v0)-(u1,v1) 是墙面坐标。 */
  quad(a, b, c, d, col, ao0 = 1, ao1 = ao0, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    let nx = (c[1] - a[1]) * (d[2] - b[2]) - (c[2] - a[2]) * (d[1] - b[1]);
    let ny = (c[2] - a[2]) * (d[0] - b[0]) - (c[0] - a[0]) * (d[2] - b[2]);
    let nz = (c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0]);
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const r = this.ref;
    if (r && ((a[0] + c[0]) / 2 - r[0]) * nx + ((a[1] + c[1]) / 2 - r[1]) * ny + ((a[2] + c[2]) / 2 - r[2]) * nz < 0) {
      let t = a; a = b; b = t; t = c; c = d; d = t; t = u0; u0 = u1; u1 = t; nx = -nx; ny = -ny; nz = -nz;
    }
    this.room(4, 6);
    const i = this.vert(a, nx, ny, nz, col, ao0, u0, v0);
    this.vert(b, nx, ny, nz, col, ao0, u1, v0); this.vert(c, nx, ny, nz, col, ao1, u1, v1); this.vert(d, nx, ny, nz, col, ao1, u0, v1);
    const I = this.I, k = this.ni; I[k] = i; I[k + 1] = i + 1; I[k + 2] = i + 2; I[k + 3] = i; I[k + 4] = i + 2; I[k + 5] = i + 3; this.ni += 6;
  }
  /** 给定法线的四边形（曲面用）：顶点顺序会自动调到与法线一致。uv 给了的话是四个顶点各自的墙面坐标。 */
  quadN(a, b, c, d, na, nb, nc, nd, col, ao0 = 1, ao1 = ao0, u0 = 0, v0 = 0, u1 = 1, v1 = 1, uv = null) {
    const gx = (c[1] - a[1]) * (d[2] - b[2]) - (c[2] - a[2]) * (d[1] - b[1]);
    const gy = (c[2] - a[2]) * (d[0] - b[0]) - (c[0] - a[0]) * (d[2] - b[2]);
    const gz = (c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0]);
    if (gx * (na[0] + nc[0]) + gy * (na[1] + nc[1]) + gz * (na[2] + nc[2]) < 0) {
      let t = a; a = b; b = t; t = c; c = d; d = t; t = na; na = nb; nb = t; t = nc; nc = nd; nd = t; t = u0; u0 = u1; u1 = t;
      if (uv) uv = [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]];
    }
    this.room(4, 6);
    if (!uv) uv = [u0, v0, u1, v0, u1, v1, u0, v1];
    const i = this.vert(a, na[0], na[1], na[2], col, ao0, uv[0], uv[1]);
    this.vert(b, nb[0], nb[1], nb[2], col, ao0, uv[2], uv[3]); this.vert(c, nc[0], nc[1], nc[2], col, ao1, uv[4], uv[5]); this.vert(d, nd[0], nd[1], nd[2], col, ao1, uv[6], uv[7]);
    const I = this.I, k = this.ni; I[k] = i; I[k + 1] = i + 1; I[k + 2] = i + 2; I[k + 3] = i; I[k + 4] = i + 2; I[k + 5] = i + 3; this.ni += 6;
  }
  /** 三角形（平面法线）。 */
  tri(a, b, c, col, aoA = 1, aoB = aoA, aoC = aoB) {
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const r = this.ref;
    if (r && ((a[0] + b[0] + c[0]) / 3 - r[0]) * nx + ((a[1] + b[1] + c[1]) / 3 - r[1]) * ny + ((a[2] + b[2] + c[2]) / 3 - r[2]) * nz < 0) {
      let t = a; a = b; b = t; t = aoA; aoA = aoB; aoB = t; nx = -nx; ny = -ny; nz = -nz;
    }
    this.room(3, 3);
    const i = this.vert(a, nx, ny, nz, col, aoA, 0, 0); this.vert(b, nx, ny, nz, col, aoB, 1, 0); this.vert(c, nx, ny, nz, col, aoC, 0.5, 1);
    const I = this.I, k = this.ni; I[k] = i; I[k + 1] = i + 1; I[k + 2] = i + 2; this.ni += 3;
  }
  /** 圆弧墙的一格（法线取径向）：底半径 r0、顶半径 r1，角度 a0..a1；out = -1 则朝内。 */
  arc(r0, r1, y0, y1, a0, a1, col, ao0, ao1, u0, v0, u1, v1, out = 1) {
    const ca = Math.cos(a0), sa = Math.sin(a0), cb = Math.cos(a1), sb = Math.sin(a1), nA = [ca * out, 0, sa * out], nB = [cb * out, 0, sb * out];
    this.quadN([cb * r0, y0, sb * r0], [ca * r0, y0, sa * r0], [ca * r1, y1, sa * r1], [cb * r1, y1, sb * r1], nB, nA, nA, nB, col, ao0, ao1, u0, v0, u1, v1);
  }
  /** 水平扇环的一格（朝上）：内半径 ri、外半径 ro；aoi / aoo 是内外缘的遮蔽。 */
  flat(ri, ro, y, a0, a1, col, aoi = 1, aoo = aoi) {
    const ca = Math.cos(a0), sa = Math.sin(a0), cb = Math.cos(a1), sb = Math.sin(a1);
    this.quadN([ca * ri, y, sa * ri], [cb * ri, y, sb * ri], [cb * ro, y, sb * ro], [ca * ro, y, sa * ro], UP, UP, UP, UP, col, aoi, aoo, 0, 0, 1, 1);
  }
  /**
   * 方盒子，在坐标系 F 里：x0..x1, y0..y1, z0..z1。o.style 给四面墙的样式（窗按 o.bay / o.storey 的开间与层高排）；
   * o.style 为 S_WALL 时四面是和城墙一样的砌石（o.v0 是底面离墙脚的高度，o.wallH 是那道墙的高度）；
   * o.top === false 不要顶面；o.bottom 加底面；o.noFront 不要正面（+z）；o.ao0 / o.ao1 是墙脚 / 墙顶的遮蔽，o.aoSide 是两侧山墙的。
   */
  box(F, x0, x1, y0, y1, z0, z1, col, o = NO) {
    const st = o.style || 0, seed = o.seed || 0, h = y1 - y0, w = x1 - x0, d = z1 - z0;
    const nv = Math.max(1, Math.round(h / (o.storey || 3.9))), sh = Math.round(h / nv * 10) / 10;
    const A = F(x0, y0, z0), Bq = F(x1, y0, z0), C = F(x1, y0, z1), D = F(x0, y0, z1), E = F(x0, y1, z0), G = F(x1, y1, z0), H = F(x1, y1, z1), I = F(x0, y1, z1);
    this.ref = F((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const ao0 = o.ao0 ?? 1, ao1 = o.ao1 ?? 1, aoS = o.aoSide ?? 1;
    const face = (a, b, c, d2, len, k, ao) => {
      if (st === S_WALL) {
        // 与城墙同一种砌石（着色器里墙的"素面"做法）：u 以 10 米为一格，v 是离墙脚的米数
        const v0 = o.v0 || 0; this.mat(S_WALL, 2, 100, o.wallH || 40); this.quad(a, b, c, d2, col, ao0 * ao, ao1 * ao, k * 0.37, v0, k * 0.37 + len / 10, v0 + h);
      } else if (st) {
        const nu = Math.max(1, Math.round(len / (o.bay || 3.4))), bw = Math.round(len / nu * 10) / 10;
        this.mat(st, seed + k * 37, bw * 10, sh * 10); this.quad(a, b, c, d2, col, ao0 * ao, ao1 * ao, 0, 0, nu * bw, nv * sh);
      } else { this.mat(S_PLAIN); this.quad(a, b, c, d2, col, ao0 * ao, ao1 * ao, 0, 0, len, h); }
    };
    if (!o.noFront) face(D, C, H, I, w, 0, 1);
    if (!o.noBack) face(Bq, A, E, G, w, 1, 1);
    face(C, Bq, G, H, d, 2, aoS); face(A, D, I, E, d, 3, aoS);
    this.mat(S_PLAIN);
    if (o.top !== false) this.quad(I, H, G, E, o.topCol || col, o.aoTop ?? 1);
    if (o.bottom) this.quad(A, Bq, C, D, col, 0.55);
    this.ref = null;
  }
  /**
   * 回转体：prof = [[半径, 高度], ...] 自下而上，n 条边。n 大时法线取径向（圆塔），否则一面一个法线（多边形塔）。
   * 近乎竖直的段用 o.style 开窗；第 o.roofFrom 段起算屋顶（颜色 o.roofCol）。
   */
  lathe(cx, cz, prof, n, col, o = NO) {
    const rot = o.rot || 0, smooth = o.smooth ?? n >= 10, st = o.style || 0, seed = o.seed || 0, sto = Math.round((o.storey || 3.9) * 10);
    const yb = prof[0][1], roofFrom = o.roofFrom ?? 99;
    for (let s = 0; s < prof.length - 1; s++) {
      const r0 = prof[s][0], y0 = prof[s][1], r1 = prof[s + 1][0], y1 = prof[s + 1][1];
      const dr = r1 - r0, dy = y1 - y0, L = Math.hypot(dr, dy) || 1, nr = dy / L, ny = -dr / L;
      const roof = s >= roofFrom, c = roof ? (o.roofCol || col) : col;
      const bw = Math.max(0.6, Math.round(2 * Math.max(r0, r1) * Math.sin(Math.PI / n) * 10) / 10);
      if (roof) this.mat(S_ROOF, seed); else if (st && Math.abs(dr) < 0.3 * Math.abs(dy)) this.mat(st, seed, bw * 10, sto); else this.mat(S_PLAIN);
      const v0 = roof ? 0 : y0 - yb, v1 = roof ? L : y1 - yb, under = ny < -0.3 ? 0.7 : 1;
      for (let k = 0; k < n; k++) {
        const A = rot + TAU * k / n, Bb = rot + TAU * (k + 1) / n, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(Bb), sb = Math.sin(Bb);
        let na, nb;
        if (smooth) { na = [ca * nr, ny, sa * nr]; nb = [cb * nr, ny, sb * nr]; }
        else { const M = (A + Bb) / 2; na = nb = [Math.cos(M) * nr, ny, Math.sin(M) * nr]; }
        this.quadN([cx + cb * r0, y0, cz + sb * r0], [cx + ca * r0, y0, cz + sa * r0], [cx + ca * r1, y1, cz + sa * r1], [cx + cb * r1, y1, cz + sb * r1], nb, na, na, nb, c, under, under, 0, v0, bw, v1);
      }
    }
    this.mat(S_PLAIN);
  }
  /** 水平圆盘（朝上）。 */
  disc(cx, y, cz, r, n, col, ao = 1, rot = 0) {
    const saveRef = this.ref; this.ref = [cx, y - 5, cz];
    for (let k = 0; k < n; k++) {
      const A = rot + TAU * k / n, Bb = rot + TAU * (k + 1) / n;
      this.tri([cx, y, cz], [cx + Math.cos(A) * r, y, cz + Math.sin(A) * r], [cx + Math.cos(Bb) * r, y, cz + Math.sin(Bb) * r], col, ao);
    }
    this.ref = saveRef;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.nv;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.U.slice(0, n * 2), 2));
    g.setAttribute('aMat', new THREE.BufferAttribute(this.M.slice(0, n * 4), 4, false));
    g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1));
    return g;
  }
}

export function buildCity(shared) {
  const B = new Builder(), rnd = rng(2025);
  const R = (a, b) => a + (b - a) * rnd();
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const STONE = [0.60, 0.595, 0.57], PAVE = [0.30, 0.29, 0.27], WHITE = [0.84, 0.84, 0.82];
  const ROOFS = [[0.20, 0.18, 0.16], [0.24, 0.22, 0.19], [0.17, 0.16, 0.15], [0.27, 0.24, 0.20], [0.21, 0.20, 0.19]];
  let bright = false, stoneK = 1;   // bright：王城用更白的石头；stoneK：临时把石头压暗（老房子）
  const stone = (k = 1) => { const t = (bright ? R(0.62, 0.80) : R(0.28, 0.62)) * k * stoneK, w = R(-0.035, 0.03); return [t + w, t, t - w * 1.6]; };
  const ccs = Math.cos(CITY.yaw), csn = Math.sin(CITY.yaw);
  /** 白城坐标处的自然地面，相对第一层地面的高度。 */
  const terrainAbove = (lx, lz) => heightAt(CITY.x + lx * ccs + lz * csn, CITY.z - lx * csn + lz * ccs, 0) - CITY.y;
  const LAST = RING.length - 1, TOP = TERRACE[LAST], R0 = RING[0];

  // ---------------------------------------------------------------- 岩脊的外形（别的东西要避开它，所以先定义）
  // 刃口略向前探，近乎平直的两侧面一直伸进王城。脚下略宽，给道路和门洞留出净空。
  const PA = 0.143;
  const prowTip = (y) => R0 * 0.83 - 6 * (1 - y / TOP) + 9 * Math.exp(-Math.max(0, y) / 32);
  const prowHalf = (d, y) => Math.max(0, PA * d + Math.min(1, d / 14) * (2 + 0.032 * (TOP - y)));
  const inProw = (x, z, y, m = 0) => { const yy = Math.min(y, TOP), d = prowTip(yy) - x + m; return d > 0 && Math.abs(z) < prowHalf(d, yy) + m; };
  /** 岩脊侧面（s = ±1 哪一侧）上、离城心 rr 米、高度 y 处的点，以及那里朝外的坐标系的转角。 */
  const flankAt = (rr, y, s) => {
    let lo = 0, hi = prowTip(y);
    for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2; if (Math.hypot(prowTip(y) - d, prowHalf(d, y)) > rr) lo = d; else hi = d; }
    const n = [PA / Math.hypot(PA, 1), s / Math.hypot(PA, 1)];
    return { x: prowTip(y) - lo, z: s * prowHalf(lo, y), yaw: Math.atan2(n[0], n[1]) };
  };
  const portals = [];   // 岩脊上的隧道口 [层, x, z]：房子给它让开

  // ---------------------------------------------------------------- 小构件
  /** 一圈雉堞：圆心 (cx, cz)、半径 r（垛口外缘）、底面高度 y。 */
  const merlonRing = (cx, cz, r, y, count, w, h, t, col, rot = 0) => {
    for (let k = 0; k < count; k++) {
      const a = rot + TAU * (k + 0.5) / count;
      B.box(frame(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, Math.PI / 2 - a), -w / 2, w / 2, 0, h, -t, 0, col);
    }
  };
  /** 沿坐标系 F 里一个矩形（x0..x1, z0..z1）四边的雉堞；miss 是每个垛口缺失的概率。 */
  const merlonRect = (F, x0, x1, z0, z1, y, col, pitch = 3.0, h = 1.3, t = 0.7, miss = 0.04) => {
    const nx = Math.max(2, Math.round((x1 - x0) / pitch)), nz = Math.max(2, Math.round((z1 - z0) / pitch));
    for (let k = 0; k < nx; k++) {
      const c = x0 + (x1 - x0) * (k + 0.5) / nx, w = (x1 - x0) / nx * 0.56;
      if (rnd() >= miss) B.box(F, c - w / 2, c + w / 2, y, y + h, z1 - t, z1, col);
      if (rnd() >= miss) B.box(F, c - w / 2, c + w / 2, y, y + h, z0, z0 + t, col);
    }
    for (let k = 0; k < nz; k++) {
      const c = z0 + (z1 - z0) * (k + 0.5) / nz, w = (z1 - z0) / nz * 0.56;
      if (rnd() >= miss) B.box(F, x1 - t, x1, y, y + h, c - w / 2, c + w / 2, col);
      if (rnd() >= miss) B.box(F, x0, x0 + t, y, y + h, c - w / 2, c + w / 2, col);
    }
  };
  /**
   * 塔：n 边形（或圆）塔身，略收分。cap：'cone' 尖顶，'crown' 出挑的垛口平台，'crowncone' 平台中间再起一个尖顶，'dome' 穹顶，'flat' 平顶。
   */
  const tower = (x, y, z, r, h, o = NO) => {
    const n = o.n || 8, col = o.col || stone(), top = y + h, r1 = r * (o.taper ?? 0.93), rot = o.rot ?? rnd() * TAU, cap = o.cap || 'cone';
    const roofCol = o.roofCol || pick(ROOFS), capH = o.capH || r * R(1.5, 2.6), seed = (rnd() * 256) | 0;
    const prof = [[r * 1.1, y], [r, y + Math.min(5, h * 0.15)], [r1, top]];
    const opt = { rot, style: o.style ?? S_SLIT, seed, storey: o.storey || 4.4, smooth: o.smooth };
    if (cap === 'ruin') {
      // 塔顶崩坏：没有平台，只剩半圈高低不齐的残墙，里面露着墙芯
      B.lathe(x, z, prof, n, col, opt); B.disc(x, top - 0.3, z, r1, n, CORE, 0.5, rot);
      const cw = 2 * r1 * Math.sin(Math.PI / n) + 0.15, ri = r1 * Math.cos(Math.PI / n), ph = R(0, TAU);
      for (let k = 0; k < n; k++) {
        const am = rot + TAU * (k + 0.5) / n, hh = 4.5 * Math.sin(k * TAU / n + ph) + R(-2.5, 3.5);
        if (hh > 0.8) B.box(frame(x + Math.cos(am) * ri, top - 0.3, z + Math.sin(am) * ri, Math.PI / 2 - am), -cw / 2, cw / 2, 0, hh, -1.0, 0.02, col, { aoTop: 0.7, topCol: CORE });
      }
      return;
    }
    if (cap === 'crown' || cap === 'crowncone') {
      const rc = r1 + Math.max(0.6, r * 0.14);
      prof.push([rc, top + 1.1], [rc, top + 3.0]);
      B.lathe(x, z, prof, n, col, opt);
      B.disc(x, top + 2.0, z, rc, n, sc(col, 0.8), 0.7, rot);
      if (r1 >= 2.6) merlonRing(x, z, rc, top + 3.0, Math.max(6, Math.round(TAU * rc / 3.0)), 1.5, 1.3, 0.7, col, rot);
      if (cap === 'crowncone') B.lathe(x, z, [[r1 * 0.8, top + 2.0], [r1 * 0.74, top + 5.0], [r1 * 0.92, top + 5.6], [0.05, top + 5.6 + capH]], n, col, { rot, roofFrom: 2, roofCol, seed });
    } else if (cap === 'dome') {
      prof.push([r1 + 0.5, top + 0.5], [r1 + 0.5, top + 1.2]);
      B.lathe(x, z, prof, n, col, opt);
      const dp = []; for (let k = 0; k <= 5; k++) { const t = k / 5 * Math.PI / 2; dp.push([Math.max(0.05, r1 * Math.cos(t)), top + 1.2 + r1 * 0.95 * Math.sin(t)]); }
      B.lathe(x, z, dp, Math.max(n, 10), roofCol, { rot, roofFrom: 0, roofCol, seed, smooth: true });
      B.lathe(x, z, [[r1 * 0.14, top + 1.0 + r1 * 0.95], [r1 * 0.12, top + 1.2 + r1 * 1.25], [0.03, top + 1.2 + r1 * 1.8]], 6, col, { rot });
    } else if (cap === 'flat') {
      B.lathe(x, z, prof, n, col, opt); B.disc(x, top, z, r1, n, sc(col, 0.85), 0.8, rot);
    } else {
      prof.push([r1 + 0.45, top + 0.5], [r1 + 0.45, top + 1.2]);
      B.lathe(x, z, prof, n, col, opt);
      B.lathe(x, z, [[r1 + 0.8, top + 1.2], [r1 * 0.34, top + 1.2 + capH * 0.62], [0.04, top + 1.2 + capH]], n, col, { rot, roofFrom: 0, roofCol, seed });
    }
  };
  const gable = (F, x0, x1, y, z0, z1, rise, rc, wc) => {
    const ov = 0.45, zc = (z0 + z1) / 2, hd = (z1 - z0) / 2, sl = Math.hypot(hd + ov, rise), ye = y - ov * rise / hd, len = x1 - x0 + 2 * ov;
    B.ref = F((x0 + x1) / 2, y - 4, zc); B.mat(S_ROOF, (rnd() * 256) | 0);
    B.quad(F(x0 - ov, ye, z1 + ov), F(x1 + ov, ye, z1 + ov), F(x1 + ov, y + rise, zc), F(x0 - ov, y + rise, zc), rc, 0.82, 1, 0, 0, len, sl);
    B.quad(F(x1 + ov, ye, z0 - ov), F(x0 - ov, ye, z0 - ov), F(x0 - ov, y + rise, zc), F(x1 + ov, y + rise, zc), rc, 0.82, 1, 0, 0, len, sl);
    B.mat(S_PLAIN);
    B.tri(F(x0, y, z0), F(x0, y, z1), F(x0, y + rise, zc), wc, 0.85, 0.85, 0.95); B.tri(F(x1, y, z1), F(x1, y, z0), F(x1, y + rise, zc), wc, 0.85, 0.85, 0.95);
    B.ref = null;
  };
  const hip = (F, x0, x1, y, z0, z1, rise, rc) => {
    const ov = 0.4; x0 -= ov; x1 += ov; z0 -= ov; z1 += ov;
    const w = x1 - x0, d = z1 - z0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, e = Math.max(0, (w - d) / 2), g = Math.max(0, (d - w) / 2), yr = y + rise;
    const r0 = F(xc - e, yr, zc - g), r1 = F(xc + e, yr, zc - g), r2 = F(xc + e, yr, zc + g), r3 = F(xc - e, yr, zc + g), sl = Math.hypot(Math.min(w, d) / 2, rise);
    B.ref = F(xc, y - 4, zc); B.mat(S_ROOF, (rnd() * 256) | 0);
    B.quad(F(x0, y, z1), F(x1, y, z1), r2, r3, rc, 0.82, 1, 0, 0, w, sl); B.quad(F(x1, y, z0), F(x0, y, z0), r0, r1, rc, 0.82, 1, 0, 0, w, sl);
    B.quad(F(x1, y, z1), F(x1, y, z0), r1, r2, rc, 0.82, 1, 0, 0, d, sl); B.quad(F(x0, y, z0), F(x0, y, z1), r3, r0, rc, 0.82, 1, 0, 0, d, sl);
    B.mat(S_PLAIN); B.ref = null;
  };
  /** 一道挑檐 / 腰线：比墙面出挑 out 的一圈薄板。 */
  const cornice = (F, x0, x1, y, z0, z1, col, out = 0.45, hh = 0.6) => B.box(F, x0 - out, x1 + out, y, y + hh, z0 - out, z1 + out, col, { bottom: true, ao0: 0.8 });
  /**
   * 扶壁：贴在墙面（局部 z = 0）外的一根墩子。kind 0：两级，下粗上细；1：一根细壁柱；2：三级的大墩子；3：断了的，顶上是平的碴口。
   */
  let wallHQ = 40;   // 正在砌的那道墙的高度（扶壁的砌石和污迹跟着墙走）
  const buttress = (F, w, depth, h, col, kind = 0, wallH = wallHQ) => {
    const st = kind === 2 ? [[R(0.25, 0.36), 1.6, 2.6], [R(0.55, 0.72), 0.8, 1.2], [1, 0, 0]] : kind === 0 ? [[R(0.3, 0.5), 1.0, 1.1], [1, 0, 0]] : [[1, 0, 0]];
    let yb = 0;
    for (let k = 0; k < st.length; k++) {
      const yt = h * st[k][0], hw = w / 2 + st[k][1] / 2, zf = depth + st[k][2], last = k === st.length - 1;
      B.box(F, -hw, hw, yb, yt, -1.5, zf, col, { top: false, style: S_WALL, v0: yb, wallH });
      B.mat(S_PLAIN); B.ref = F(0, yt - 3, 0);
      if (kind === 3) B.quad(F(-hw, yt, zf), F(hw, yt, zf), F(hw, yt + R(0, 1.2), -1.5), F(-hw, yt + R(0, 1.2), -1.5), CORE, 0.7);
      else { const rise = last ? zf * R(0.8, 1.3) : 1.6; B.quad(F(-hw, yt, zf), F(hw, yt, zf), F(hw, yt + rise, -1.5), F(-hw, yt + rise, -1.5), col, 0.92); }
      B.ref = null; yb = yt;
    }
  };
  /**
   * 方塔（贴墙或骑墙）：F 里 x∈[-hw, hw]、z∈[z0, z1]，高 th。cap：'crown' 垛口平台，'crownhip' 平台上再起四坡顶，
   * 'hip' 四坡顶，'shed' 朝墙斜上去的单坡（矮于墙头的那种），'ruin' 塔顶崩坏、只剩几段高低不齐的残墙。
   */
  const squareTower = (F, hw, z0, z1, th, col, cap) => {
    B.box(F, -hw, hw, 0, th, z0, z1, col, { style: S_SLIT, seed: (rnd() * 256) | 0, storey: R(4.6, 6), top: false, bay: R(2.8, 3.8), ao0: 0.9 });
    if (cap === 'ruin') {
      B.mat(S_PLAIN); B.quad(F(-hw, th - 0.2, z1), F(hw, th - 0.2, z1), F(hw, th - 0.2, z0), F(-hw, th - 0.2, z0), CORE, 0.5);
      const ph = R(0, TAU), seg = (xa, xb, za, zb, k) => { const hh = 4.5 * Math.sin(k * 0.8 + ph) + R(-2.5, 3.5); if (hh > 0.8) B.box(F, xa, xb, th - 0.2, th + hh, za, zb, col, { aoTop: 0.7, topCol: CORE }); };
      const nx = Math.max(2, Math.round(2 * hw / 2.2)), nz = Math.max(2, Math.round((z1 - z0) / 2.2));
      for (let k = 0; k < nx; k++) { const xa = -hw + 2 * hw * k / nx, xb = -hw + 2 * hw * (k + 1) / nx; seg(xa, xb, z1 - 0.9, z1, k); seg(xa, xb, z0, z0 + 0.9, 2 * nx + nz - k); }
      for (let k = 0; k < nz; k++) { const za = z0 + (z1 - z0) * k / nz, zb = z0 + (z1 - z0) * (k + 1) / nz; seg(hw - 0.9, hw, za, zb, nx + nz - k); seg(-hw, -hw + 0.9, za, zb, 2 * nx + nz + k); }
      return;
    }
    if (cap === 'hip') { cornice(F, -hw, hw, th, z0, z1, col, 0.4, 0.7); hip(F, -hw, hw, th + 0.7, z0, z1, R(0.5, 1.1) * Math.min(2 * hw, z1 - z0), pick(ROOFS)); return; }
    if (cap === 'shed') {
      const rise = (z1 - z0) * R(0.5, 0.9), rc = pick(ROOFS);
      B.ref = F(0, th - 3, (z0 + z1) / 2); B.mat(S_ROOF, (rnd() * 256) | 0);
      B.quad(F(-hw - 0.3, th, z1 + 0.3), F(hw + 0.3, th, z1 + 0.3), F(hw + 0.3, th + rise, z0), F(-hw - 0.3, th + rise, z0), rc, 0.85, 1, 0, 0, 2 * hw, Math.hypot(rise, z1 - z0));
      B.mat(S_PLAIN);
      B.tri(F(-hw, th, z1), F(-hw, th, z0), F(-hw, th + rise, z0), col, 0.9); B.tri(F(hw, th, z1), F(hw, th, z0), F(hw, th + rise, z0), col, 0.9);
      B.ref = null; return;
    }
    cornice(F, -hw, hw, th, z0, z1, col, 0.8, 2.6);
    B.mat(S_PAVE); B.quad(F(-hw - 0.8, th + 1.7, z1 + 0.8), F(hw + 0.8, th + 1.7, z1 + 0.8), F(hw + 0.8, th + 1.7, z0 - 0.8), F(-hw - 0.8, th + 1.7, z0 - 0.8), PAVE, 0.7);
    merlonRect(F, -hw - 0.8, hw + 0.8, z0 - 0.8, z1 + 0.8, th + 2.6, col, R(2.5, 3.2), 1.25, 0.65, R(0.03, 0.3));
    if (cap === 'crownhip' && hw > 2.6) hip(F, -hw + 1.6, hw - 1.6, th + 1.7, z0 + 1.6, z1 - 1.6, R(3.5, 7), pick(ROOFS));
  };

  // ---------------------------------------------------------------- 房屋
  const FACADES = [S_WIN, S_WIN, S_ARCH, S_ARCH, S_ARCADE];
  let houses = 0, roofTone = null;   // roofTone：给定时所有屋顶用这个颜色（王城的屋顶是浅色的）
  /**
   * 一栋房子，占地 w × d（x 沿街，+z 朝外），墙高 h。kind：
   * gable 人字顶 / hip 四坡顶 / flat 平顶带女墙（上面可能再退一层）/ tower 塔楼 / hall 带扶壁与高窗的大厅 /
   * rotunda 穹顶圆厅 / stack 叠在挡土墙前、一层层往后退的高楼。
   */
  const house = (F, w, d, h, kind, depth = 0) => {
    const col = stone(), seed = (rnd() * 256) | 0, st = pick(FACADES), rc = roofTone || pick(ROOFS);
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
    const wallOpt = { style: st, seed, top: false, bay: R(2.9, 3.8), storey: R(3.5, 4.4), aoSide: depth ? 1 : 0.85 };
    if (kind === 'rotunda') {
      const r = Math.min(w, d) / 2, p = F(0, 0, 0);
      tower(p[0], p[1], p[2], r, h * 0.7, { n: r > 8 ? 16 : 12, cap: 'dome', col, style: S_ARCH, storey: 4.6, taper: 1, roofCol: rc });
      return;
    }
    if (kind === 'tower') {
      B.box(F, x0, x1, 0, h, z0, z1, col, { ...wallOpt, style: rnd() < 0.7 ? S_SLIT : S_ARCH, storey: R(4.6, 5.6) });
      if (rnd() < 0.5) {
        cornice(F, x0, x1, h, z0, z1, col, 0.8, 2.6);
        B.mat(S_PLAIN); B.quad(F(x0, h + 1.6, z1), F(x1, h + 1.6, z1), F(x1, h + 1.6, z0), F(x0, h + 1.6, z0), sc(col, 0.8), 0.7);
        if (w >= 6) merlonRect(F, x0 - 0.8, x1 + 0.8, z0 - 0.8, z1 + 0.8, h + 2.6, col, 2.6, 1.2, 0.6);
        if (rnd() < 0.5) hip(F, x0 + 1.4, x1 - 1.4, h + 1.6, z0 + 1.4, z1 - 1.4, R(4, 8), rc);
      } else { cornice(F, x0, x1, h, z0, z1, col, 0.4, 0.7); hip(F, x0, x1, h + 0.7, z0, z1, R(0.6, 1.2) * w, rc); }
      return;
    }
    if (kind === 'hall') {
      const nb = Math.max(3, Math.round(w / 4.4));
      B.box(F, x0, x1, 0, h, z0, z1, col, { style: S_ARCH, seed, top: false, bay: w / nb, storey: h, aoSide: 0.9 });
      for (let k = 0; k <= nb; k++) for (const s of [1, -1]) {
        const xb = x0 + w * k / nb, Fb = s > 0 ? sub(F, xb, 0, z1) : (lx, ly, lz) => F(xb - lx, ly, z0 - lz);
        B.box(Fb, -0.55, 0.55, 0, h * 0.86, -0.3, 1.4, col, { top: false, ao0: 0.7 });
        B.ref = Fb(0, h * 0.86 - 2, 0); B.quad(Fb(-0.55, h * 0.86, 1.4), Fb(0.55, h * 0.86, 1.4), Fb(0.55, h * 0.86 + 1.8, -0.3), Fb(-0.55, h * 0.86 + 1.8, -0.3), col); B.ref = null;
      }
      cornice(F, x0, x1, h, z0, z1, col, 0.5, 0.7);
      gable(F, x0, x1, h + 0.7, z0, z1, d * R(0.5, 0.7), rc, col);
      for (const s of [x0, x1]) { const p = F(s, 0, z1); tower(p[0], p[1], p[2], 1.7, h + R(4, 9), { n: 6, col, cap: 'cone' }); }
      return;
    }
    if (kind === 'stack') {
      const h1 = h * R(0.42, 0.66);
      B.box(F, x0, x1, 0, h1 + 1.0, z0, z1, col, wallOpt);
      cornice(F, x0, x1, h1 - 0.3, z0, z1, col, 0.4, 0.5);
      B.mat(S_PAVE); B.quad(F(x0, h1, z1), F(x1, h1, z1), F(x1, h1, z0), F(x0, h1, z0), sc(col, 0.72), 0.7);
      if (w >= 8 && rnd() < 0.5) merlonRect(F, x0, x1, z0, z1, h1 + 1.0, col, 2.6, 1.1, 0.5);
      const w2 = w * R(0.55, 0.9), d2 = d * R(0.5, 0.68), ox = (w - w2) * R(-0.5, 0.5);
      house(sub(F, ox, h1, z0 + d2 / 2), w2, d2, h - h1, pick(['flat', 'gable', 'hip', 'flat', 'tower']), depth + 1);
      if (rnd() < 0.4) { const p = F(rnd() < 0.5 ? x0 + 1 : x1 - 1, 0, z1 - 1); tower(p[0], p[1], p[2], R(1.5, 2.3), h1 + R(5, 12), { n: 6, col }); }
      return;
    }
    if (kind === 'flat') {
      B.box(F, x0, x1, 0, h + 1.0, z0, z1, col, wallOpt);
      cornice(F, x0, x1, h - 0.3, z0, z1, col, 0.4, 0.5);
      B.mat(S_PAVE); B.quad(F(x0, h, z1), F(x1, h, z1), F(x1, h, z0), F(x0, h, z0), sc(col, 0.72), 0.7);
      if (w >= 8 && rnd() < 0.35) merlonRect(F, x0, x1, z0, z1, h + 1.0, col, 2.6, 1.1, 0.5);
      if (depth < 2 && w > 7 && rnd() < 0.55) house(sub(F, w * R(-0.12, 0.12), h, -d * R(0.05, 0.16)), w * R(0.45, 0.7), d * R(0.5, 0.7), R(4, 9), pick(['gable', 'hip', 'flat', 'hip']), depth + 1);
      else if (rnd() < 0.3) { const p = F(rnd() < 0.5 ? x0 + 1.2 : x1 - 1.2, 0, z1 - 1.2); tower(p[0], p[1], p[2], R(1.5, 2.2), h + R(5, 10), { n: 6, col }); }
      return;
    }
    // gable / hip
    B.box(F, x0, x1, 0, h, z0, z1, col, wallOpt);
    cornice(F, x0, x1, h, z0, z1, col, 0.4, 0.55);
    if (kind === 'hip') hip(F, x0, x1, h + 0.55, z0, z1, Math.min(w, d) * R(0.35, 0.6), rc);
    else if (w < d * 1.25 && rnd() < 0.7) gable(turn(F), z0, z1, h + 0.55, -x1, -x0, w * R(0.38, 0.6), rc, col);
    else gable(F, x0, x1, h + 0.55, z0, z1, d * R(0.38, 0.6), rc, col);
    if (!depth && rnd() < 0.22) { const p = F(rnd() < 0.5 ? x0 : x1, 0, z1); tower(p[0], p[1], p[2], R(1.5, 2.2), h + R(4, 9), { n: 6, col }); }
    else if (rnd() < 0.3) B.box(F, x0 + w * 0.2, x0 + w * 0.2 + 1.3, h, h + R(4, 6.5), -0.6, 0.7, sc(col, 0.9));   // 烟囱
  };

  // ---------------------------------------------------------------- 城墙的公共部分：断面、破损、开间
  const WT = 9, PAR = 1.5, DEEP = 14, CORE = [0.33, 0.29, 0.25];
  const GATE_A = [0, -0.40, 0.30, -0.38, 0.54, -0.79, 1.35];   // 每道墙上门的方位（一层在岩脊这边、下一层在那边）
  const angDist = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };
  const hsh = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lump = (x, b) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hsh(i, b) * (1 - u) + hsh(i + 1, b) * u; };
  const P3 = (a, rr, y) => [Math.cos(a) * rr, y, Math.sin(a) * rr];
  /** 这个方位上的自然地面是否已经高过 y（被山埋住，就不再做细部）。 */
  const buried = (a, r, y) => terrainAbove(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)) > y;
  /**
   * 镜头看得见的那一侧，手工点的几处伤（每道墙一组：方位、半宽（米）、缺口深（米，0 = 只塌了女墙）、轻重 1..3）；
   * 其余的随机撒。轻重 1：只掉了些垛口；2：一段女墙塌了；3：墙头崩掉一个缺口，墙脚有碎石。
   */
  const HERO_DMG = [
    [], [[-0.68, 10, 0, 2], [0.48, 8, 0, 1]], [[-1.00, 10, 0, 2]],
    [[-0.46, 7, 5, 3]], [[0.36, 4.5, 0, 2]], [], [],
  ];
  /** 一圈墙头的破损：cut(a) 墙头被啃掉多深，par(a) 女墙还剩几成，sev(a0, a1) 这一段伤得多重。 */
  const damage = (i, r, extra) => {
    const ev = HERO_DMG[i].map(([a, w, d, sev]) => ({ a, w, d, sev }));
    for (let k = 0; k < extra; k++) {
      const a = R(0, TAU), t = rnd();
      ev.push(t < 0.28 ? { a, w: R(3, 7.5), d: R(2.5, 8), sev: 3 } : t < 0.62 ? { a, w: R(4, 15), d: 0, sev: 2 } : { a, w: R(6, 22), d: 0, sev: 1 });
    }
    // 门楼和岩脊跟前不动
    const keep = ev.filter((e) => angDist(e.a, GATE_A[i]) * r > e.w + (i ? 16 : 40) && !inProw(Math.cos(e.a) * (r + 3), Math.sin(e.a) * (r + 3), TERRACE[Math.max(0, i - 1)] + 8, e.w + 4));
    return {
      ev: keep,
      cut(a) {
        const ci = Math.floor(a * r / 1.5); let c = 0;
        for (const e of keep) if (e.d > 0) { const x = angDist(a, e.a) * r / e.w; if (x < 1) c = Math.max(c, e.d * (1 - Math.pow(x, 1.25)) * (0.55 + 0.75 * lump(ci / 3.3, e.a) + 0.22 * (hsh(ci, e.a) - 0.5))); }
        return c < 1.0 ? 0 : Math.max(1.4, Math.round(c / 0.7) * 0.7);
      },
      par(a) {
        const ci = Math.floor(a * r / 1.5); let p = 1;
        for (const e of keep) if (e.sev > 1) { const x = angDist(a, e.a) * r / (e.w + (e.d > 0 ? 3 : 0)); if (x < 1) p = Math.min(p, hsh(ci, e.a + 1) < 0.28 ? 0.4 : 0); }
        return p;
      },
      sev(a0, a1) { let s = 0; const am = (a0 + a1) / 2, half = (a1 - a0) / 2; for (const e of keep) if (angDist(am, e.a) < half + (e.w + 3) / r) s = Math.max(s, e.sev); return s; },
    };
  };
  /**
   * 墙的一个开间（角度 a0..a1）。W 是这道墙的断面：r 墙顶外缘半径，y0 墙脚，bat 墙脚比墙顶多出的收分，
   * back 墙厚（独立的墙）或缺口往里啃的深度（挡土墙），parT 女墙厚，corbel 女墙出挑，free 是否独立的墙（有内侧面），
   * HQ 给着色器的墙高，dm 破损。yW 是墙顶走道（或台地）的高度；u0、seed 是给着色器的开间编号和样式。
   * 完好的开间就是一格；有伤的切成 1.5 米宽的竖条，各有各的高度，露出的断面是深色的墙芯。返回每根竖条的状态（放垛口用）。
   */
  const wallBay = (W, a0, a1, yW, u0, seed, col, plain) => {
    const { r, y0, bat, back, parT, corbel, free, HQ, dm } = W, yTop = yW + PAR, yC = yW - 1.4, bw = (a1 - a0) * r * 10;
    const vAt = (y) => HQ - (yTop - y), uAt = (a) => u0 + (a1 - a) / (a1 - a0);
    const rO = (y) => (y >= yW - 0.4 ? r + corbel : y >= yC ? r + corbel * (y - yC) : r + bat * (yC - y) / (yC - y0));
    const cols = [];
    if (plain || dm.sev(a0, a1) < 2) cols.push({ a: a0, b: a1, h: yW, p: plain === 2 ? 0 : 1 });   // plain === 2：连女墙也不要（岩脊甲板与第七层相接处）
    else for (let a = a0; a < a1 - 1e-7;) {
      const b = Math.min(a1, (Math.floor(a * r / 1.5 + 1e-4) + 1) * 1.5 / r), am = (a + b) / 2, c = Math.min(dm.cut(am), yW - y0 - DEEP - 7);
      cols.push({ a, b, h: yW - c, p: c > 0 ? 0 : dm.par(am) }); a = b;
    }
    let yLow = yC; for (const c of cols) yLow = Math.min(yLow, c.h);
    B.mat(S_WALL, seed, bw, HQ); B.arc(r + bat, rO(yLow), y0, yLow, a0, a1, col, 1, 1, u0, vAt(y0), u0 + 1, vAt(yLow));
    const inner = (c, h) => { B.mat(S_WALL, 2, bw, Math.round(yW)); B.arc(r - back, r - back, 0, h, c.a, c.b, sc(col, 0.92), 1, 1, 0, 0, 1, h, -1); };
    for (let k = 0; k < cols.length; k++) {
      const c = cols[k], ua = uAt(c.b), ub = uAt(c.a);
      if (c.h < yW) {
        // 崩掉的一条：墙面只到 h，上面是墙芯
        if (c.h > yLow + 0.01) { B.mat(S_WALL, seed, bw, HQ); B.arc(rO(yLow), rO(c.h), yLow, c.h, c.a, c.b, col, 1, 1, ua, vAt(yLow), ub, vAt(c.h)); }
        B.mat(S_PLAIN); B.flat(r - back, rO(c.h), c.h, c.a, c.b, CORE, 0.6, 0.9);
        if (free) inner(c, c.h); else { B.mat(S_WALL, 5, 100, HQ); B.arc(r - back, r - back, c.h, yW, c.a, c.b, sc(CORE, 1.5), 0.45, 0.8, c.b * r / 10, vAt(c.h), c.a * r / 10, vAt(yW)); }
      } else {
        const yp = yW + c.p * PAR;
        B.mat(S_WALL, seed, bw, HQ);
        if (yLow < yC - 0.01) B.arc(rO(yLow), r, yLow, yC, c.a, c.b, col, 1, 1, ua, vAt(yLow), ub, vAt(yC));
        if (corbel > 0) {
          B.mat(S_PLAIN); B.arc(r, r + corbel, yC, yW - 0.4, c.a, c.b, col, 0.5, 0.62, 0, 0, 1, 1);
          B.arc(r + corbel, r + corbel, yW - 0.4, yp, c.a, c.b, col, 0.95, 1, 0, 0, 1, 1);
        } else B.arc(r, r, yC, yp, c.a, c.b, col, 1, 1, ua, vAt(yC), ub, vAt(yp));
        B.mat(S_PLAIN); B.flat(r - parT, r + corbel, yp, c.a, c.b, c.p < 1 ? sc(col, 0.7) : col);
        if (c.p > 0) B.arc(r - parT, r - parT, yW, yp, c.a, c.b, col, 0.7, 0.9, 0, 0, 1, 1, -1);
        B.mat(S_PAVE); B.flat(r - back, r - parT, yW, c.a, c.b, PAVE, 0.85, 0.75);
        if (free) inner(c, yW);
      }
      // 与上一条高度不同的地方，把露出来的断面封上
      const q = k ? cols[k - 1] : (W.prev && Math.abs(W.prevA - a0) < 1e-9 && W.prevY === yW ? W.prev : null);
      if (!q || (q.h === c.h && q.p === c.p)) continue;
      const tallIsC = c.h > q.h || (c.h === q.h && c.p > q.p), lo = Math.min(q.h, c.h), hi = Math.max(q.h, c.h);
      B.ref = P3(c.a + (tallIsC ? 0.6 : -0.6) / r, r - 1, yW); B.mat(S_PLAIN);
      if (hi > lo) {
        const pts = [[rO(lo), lo]];
        if (lo < yC && yC < hi) pts.push([r, yC]);
        if (corbel > 0 && lo < yW - 0.4 && yW - 0.4 < hi) pts.push([r + corbel, yW - 0.4]);
        pts.push([rO(hi), hi], [r - back, hi]);
        const V = P3(c.a, r - back, lo);
        for (let j = 0; j + 1 < pts.length; j++) B.tri(V, P3(c.a, pts[j][0], pts[j][1]), P3(c.a, pts[j + 1][0], pts[j + 1][1]), CORE, 0.65);
      }
      const pq = q.h === yW ? q.p : 0, pc = c.h === yW ? c.p : 0;
      if (hi === yW && pq !== pc) {
        const ya = yW + Math.min(pq, pc) * PAR, yb = yW + Math.max(pq, pc) * PAR;
        B.quad(P3(c.a, r - parT, ya), P3(c.a, r + corbel, ya), P3(c.a, r + corbel, yb), P3(c.a, r - parT, yb), sc(col, 0.7), 0.8);
      }
      B.ref = null;
    }
    W.prev = cols[cols.length - 1]; W.prevA = a1; W.prevY = yW;
    return cols;
  };
  /** 一个开间墙头的垛口：伤得越重缺得越多，有的只剩半截。 */
  const merlons = (W, a0, a1, yW, cols, sev, col) => {
    const n = Math.max(1, Math.round((a1 - a0) * W.r / 3.0)), miss = [0.06, 0.34, 0.6, 0.8][sev];
    for (let j = 0; j < n; j++) {
      const am = a0 + (a1 - a0) * (j + 0.5) / n, c = cols.find((q) => am >= q.a && am <= q.b) || cols[0];
      if (c.h < yW || c.p < 1 || rnd() < miss) continue;
      B.box(polarFrame(W.r + W.corbel, am, yW + PAR), -0.95, 0.95, 0, rnd() < 0.1 + 0.14 * sev ? R(0.4, 0.9) : 1.4, -W.parT, 0, col);
    }
  };
  /** 墙脚下的一堆碎石：贴着墙面（F 的 z = 0），沿墙宽 2w、堆高 h、往外铺 d 米；上面散着几块大石头。 */
  const rubble = (F, w, h, d) => {
    const NA = 12, NR = 3, hm = h * 0.55, apex = F(R(-0.25, 0.25) * w, hm, -0.6), ring = [];
    for (let j = 1; j <= NR; j++) for (let i = 0; i <= NA; i++) {
      const f = Math.PI * i / NA, q = j / NR, k = j === NR ? R(0.85, 1.15) : R(0.75, 1.25);
      ring.push(F(Math.cos(f) * w * q * k, j === NR ? -1.5 : hm * Math.pow(1 - q, 1.5) * R(0.6, 1.2), Math.sin(f) * d * q * k - (i === 0 || i === NA ? 0.6 : 0)));
    }
    const tone = (a = 0.34, b = 0.62) => { const t = R(a, b); return [STONE[0] * t, STONE[1] * t * 0.97, STONE[2] * t * 0.93]; };
    B.ref = F(0, -4, 0); B.mat(S_PLAIN);
    for (let i = 0; i < NA; i++) {
      B.tri(apex, ring[i], ring[i + 1], tone(), 0.85, 0.7, 0.7);
      for (let j = 0; j + 1 < NR; j++) {
        const a = ring[j * (NA + 1) + i], b = ring[j * (NA + 1) + i + 1], c = ring[(j + 1) * (NA + 1) + i + 1], e = ring[(j + 1) * (NA + 1) + i];
        B.tri(a, b, c, tone(), 0.75, 0.75, 0.6); B.tri(a, c, e, tone(), 0.75, 0.6, 0.6);
      }
    }
    B.ref = null;
    // 滚落的石块：越靠墙越密、越高，各自歪着
    for (let k = Math.round(14 + w * d * 0.16); k > 0; k--) {
      const f = R(0.05, Math.PI - 0.05), q = Math.pow(rnd(), 0.8) * 1.2, s = R(0.8, 2.7) * (1.15 - 0.4 * Math.min(1, q));
      const p = F(Math.cos(f) * w * q, Math.max(0, h * Math.pow(Math.max(0, 1 - q), 1.3)) * R(0.55, 1) - 0.35 * s, Math.sin(f) * d * q);
      const cy = Math.cos(R(0, TAU)), sy = Math.sqrt(1 - cy * cy), tl = R(-0.5, 0.5), ct = Math.cos(tl), st = Math.sin(tl);
      const Fb = (lx, ly, lz) => { const y2 = ly * ct - lz * st, z2 = ly * st + lz * ct; return [p[0] + lx * cy + z2 * sy, p[1] + y2, p[2] - lx * sy + z2 * cy]; };
      B.box(Fb, -s / 2, s / 2, 0, s * R(0.45, 0.9), -s * R(0.3, 0.55), s * R(0.3, 0.55), tone(0.42, 0.86), { style: S_WALL, wallH: 40, v0: 12 });
    }
  };
  const heaps = [];   // 碎石堆占的地方 [层, 方位, 半宽]：贴墙那排房子给它让开

  // ---------------------------------------------------------------- 第一层：外城墙
  // 外墙保持统一的标高，矮方塔之间是长段的素墙，局部有扶壁。
  {
    const r = R0, G0 = 26 / r;
    const W = { r, y0: -DEEP, bat: 3.2, back: WT, parT: 0.8, corbel: 0, free: true, HQ: 40, dm: damage(0, r, 0), prev: null };
    /** 一段墙的端头：封上断面（塔没挡住的时候也不露馅）。side = +1 表示墙在角度更大的一侧。 */
    const closeEnd = (a, side, yW, col) => {
      B.ref = P3(a + side * 1.5 / r, r - 4, yW / 2); B.mat(S_PLAIN);
      B.quad(P3(a, r - WT, -DEEP), P3(a, r + W.bat, -DEEP), P3(a, r, yW), P3(a, r - WT, yW), sc(col, 0.8), 0.6, 0.9);
      B.quad(P3(a, r - 0.8, yW), P3(a, r, yW), P3(a, r, yW + PAR), P3(a, r - 0.8, yW + PAR), sc(col, 0.8), 0.9);
      B.ref = null;
    };
    const wallTower = (a) => {
      if (buried(a, r, 30)) return;
      squareTower(polarFrame(r + 1.5, a, -DEEP), 5.2, -8, 4.8, DEEP + R(26, 30), sc(STONE, 0.76), 'crown');
    };
    let a = G0, si = 0; const end = TAU - G0;
    while (a < end - 1e-6) {
      let b = Math.min(end, a + R(85, 112) / r); if (end - b < 24 / r) b = end;
      const type = pick(['plain', 'plain', 'massive']), len = (b - a) * r;
      const yW = 20.5, col = sc(STONE, R(0.56, 0.65));
      const wMin = 17, wMax = 23, variant = 1, flags = 2;
      const ws = []; let sum = 0; while (sum < len - wMin * 0.6) { const w = R(wMin, wMax); ws.push(w); sum += w; }
      if (!ws.length) { ws.push(len); sum = len; }
      W.HQ = wallHQ = Math.round(yW + PAR + DEEP); W.prev = null;
      closeEnd(a, 1, yW, col); closeEnd(b, -1, yW, col);
      let a0 = a;
      for (let bi = 0; bi < ws.length; bi++) {
        const a1 = bi === ws.length - 1 ? b : a0 + ws[bi] * len / sum / r, am = (a0 + a1) / 2, hid = buried(am, r, yW + 4);
        const sev = hid ? 0 : W.dm.sev(a0, a1), dmg = Math.max(sev, rnd() < 0.15 ? 1 : 0);
        const cols = wallBay(W, a0, a1, yW, si * 32 + bi, variant + 8 * dmg + 32 * flags, col, hid);
        if (!hid) {
          merlons(W, a0, a1, yW, cols, sev, col);
          // 开间之间的壁柱 / 墩子：每段各有各的规矩，也有缺的
          const F = polarFrame(r + 1.5, a0, -DEEP), hw = DEEP + yW;
          if (bi && type === 'massive') buttress(F, 2.4, 1.9, hw - 2, col, 1);
        }
        a0 = a1;
      }
      if (b < end && rnd() < 0.9) wallTower(b);
      a = b; si++;
    }
    for (let k = 0; k < 96; k++) { B.mat(S_PAVE); B.flat(RING[1], r - WT, 0, k * TAU / 96, (k + 1) * TAU / 96, PAVE, 0.6, 0.8); }
  }

  // ---- 城门：外墙正对岩脊的方向。门楼、尖拱门洞、两侧的圆塔、楼顶的小阁
  {
    const F = polarFrame(R0, 0, 0), gh = 28;
    B.box(F, -15, 15, -DEEP, gh, -13, 7, STONE, { noFront: true, top: false, style: S_SLIT, storey: 5, seed: 5 });
    B.mat(S_GATE, gh * 2, 52, 165); B.quad(F(-15, -DEEP, 7), F(15, -DEEP, 7), F(15, gh, 7), F(-15, gh, 7), STONE, 1, 1, -15, -DEEP, 15, gh);
    cornice(F, -15, 15, gh - 7.5, -13, 7, STONE, 0.6, 0.9);
    cornice(F, -15, 15, gh, -13, 7, STONE, 1.0, 2.8);
    B.mat(S_PAVE); B.quad(F(-16, gh + 1.8, 8), F(16, gh + 1.8, 8), F(16, gh + 1.8, -14), F(-16, gh + 1.8, -14), PAVE, 0.7);
    merlonRect(F, -16, 16, -14, 8, gh + 2.8, STONE);
    house(sub(F, 0, gh + 1.8, -3), 16, 11, 9, 'hip', 1);
    for (const s of [-1, 1]) {
      const p = F(s * 21.5, 0, 3);
      tower(p[0], -DEEP, p[2], 9.2, DEEP + 34, { n: 16, col: STONE, cap: 'crown', taper: 0.94, storey: 5.2, rot: 0 });
      const q = F(s * 13, 0, 9.5);
      tower(q[0], -DEEP, q[2], 2.3, DEEP + 33, { n: 8, col: STONE, cap: 'cone' });
    }
  }

  // ---------------------------------------------------------------- 第二到第七层：六道挡土墙
  // 每道墙分成长短不一的许多段，一段一个做法：尖拱盲券、两层圆拱、光墙、几根大墩子、更老的一段、一座凸出的棱堡……
  // 开间宽窄不等，扶壁有粗有细、有高有矮、有缺的，塔式扶壁只在段与段之间和零星几处。
  /** 塔式扶壁：贴墙而上的塔。圆的、方的、矮的只到半腰的，顶上各不相同，伤重处塔顶崩坏。 */
  const towerButt = (F, a, yBase, H, col, hurt) => {
    const t = rnd(), ruin = (hurt >= 2 && rnd() < 0.7) || rnd() < 0.05;
    if (t < 0.27) {
      const rr = R(2.6, 4.8), p = F(0, 0, rr * 0.45);
      tower(p[0], yBase, p[2], rr, H + R(-3, 9), { n: pick([8, 10, 12]), col, cap: ruin ? 'ruin' : pick(['crown', 'crown', 'cone', 'crowncone', 'flat']), taper: R(0.9, 0.97), storey: R(4.8, 6), rot: a });
    } else if (t < 0.42) squareTower(F, R(2.4, 4.2), -2.5, R(3.4, 6), H * R(0.42, 0.8), col, 'shed');
    else squareTower(F, R(2.2, 4.8), -2.5, R(3.2, 6.6), H + R(1, 9), col, ruin ? 'ruin' : pick(['crown', 'crown', 'hip', 'hip', 'crownhip']));
  };
  for (let i = 1; i <= LAST; i++) {
    const r = RING[i], y0 = TERRACE[i - 1], y1 = TERRACE[i], H = y1 - y0 + PAR, bat = 2.4, C = TAU * r;
    const W = { r, y0, bat, back: 3.0, parT: 0.7, corbel: 0.9, free: false, HQ: Math.round(H), dm: damage(i, r, Math.round(C / 360)), prev: null };
    wallHQ = W.HQ;
    const st = []; let tot = 0;
    while (tot < C - 30) {
      const type = pick(['lancet', 'lancet', 'bare', 'piers', 'piers', 'piers', 'tiers', 'bastion']);
      const len = type === 'bastion' ? R(17, 22) : type === 'bare' ? R(22, 55) : R(18, 70);
      st.push({ type, len }); tot += len;
    }
    let a = Math.PI;   // 从背后（山里）起头
    st.forEach((s, si) => {
      const len = s.len * C / tot, type = s.type;
      const [wMin, wMax] = { lancet: [12, 19], tiers: [8, 12.5], bare: [12, 20], piers: [15, 24], bastion: [len, len] }[type];
      const variant = { lancet: 0, tiers: 4, bare: 3, piers: rnd() < 0.5 ? 0 : 3, bastion: 3 }[type];
      const flags = (rnd() < (type === 'bare' ? 0.25 : 0.6) ? 1 : 0) + (rnd() < 0.6 ? 2 : 0) + (rnd() < 0.4 ? 4 : 0);
      const col = sc(STONE, R(0.92, 1.06));
      const ws = []; let sum = 0; while (sum < len - wMin * 0.6) { const w = R(wMin, wMax); ws.push(w); sum += w; }
      if (!ws.length) { ws.push(len); sum = len; }
      const aEnd = a + len / r;
      for (let bi = 0; bi < ws.length; bi++) {
        const a0 = a, a1 = bi === ws.length - 1 ? aEnd : a + ws[bi] * len / sum / r, am = (a0 + a1) / 2; a = a1;
        const hid = buried(am, r, y1 + 3) || inProw(Math.cos(a0) * (r + 3), Math.sin(a0) * (r + 3), y0 + 8, 2) || inProw(Math.cos(a1) * (r + 3), Math.sin(a1) * (r + 3), y0 + 8, 2);
        const sev = hid ? 0 : W.dm.sev(a0, a1), dmg = Math.max(sev, rnd() < 0.12 ? 1 : 0);
        const onDeck = i === LAST && inProw(Math.cos(am) * r, Math.sin(am) * r, TOP - 2, -1.5);
        const cols = wallBay(W, a0, a1, y1, si * 32 + bi, variant + 8 * dmg + 32 * flags, col, onDeck ? 2 : hid);
        if (hid) continue;
        merlons(W, a0, a1, y1, cols, sev, col);
        const F = polarFrame(r + bat * 0.5, a0, y0), nearGate = angDist(a0, GATE_A[i]) * r < 14;
        if (type === 'bastion') {
          // 一座凸出墙外的棱堡
          const hw = (a1 - a0) * r / 2 - R(2, 4.5);
          squareTower(polarFrame(r + bat * 0.5, am, y0), hw, -2.5, R(6, 10.5), H + R(-9, 5), col, sev >= 2 ? 'ruin' : 'crown');
          continue;
        }
        // 偶尔一座悬在墙面上的小楼（凸窗）
        if (sev < 2 && rnd() < 0.07) {
          const oy = H * R(0.40, 0.66), Fo = polarFrame(r + bat * (1 - oy / H), am, y0 + oy), hh = R(7, 11), oc = stone(1.1), ow = R(2.0, 3.0);
          B.box(Fo, -ow, ow, 0, hh, -1.5, 3.2, oc, { style: S_ARCH, seed: bi, top: false, bay: 2.6, storey: 3.6 });
          B.ref = Fo(0, 2, 0); B.mat(S_PLAIN);
          B.quad(Fo(-ow, 0, 3.2), Fo(ow, 0, 3.2), Fo(1.0, -4.5, -0.5), Fo(-1.0, -4.5, -0.5), oc, 0.55);
          B.quad(Fo(-ow, 0, 3.2), Fo(-ow, 0, -1.5), Fo(-1.0, -4.5, -0.5), Fo(-1.0, -4.5, -0.5), oc, 0.55);
          B.quad(Fo(ow, 0, 3.2), Fo(ow, 0, -1.5), Fo(1.0, -4.5, -0.5), Fo(1.0, -4.5, -0.5), oc, 0.55);
          B.ref = null;
          cornice(Fo, -ow, ow, hh, -1.5, 3.2, oc, 0.35, 0.5); hip(Fo, -ow, ow, hh + 0.5, -1.5, 3.2, R(2.5, 5), pick(ROOFS));
        }
        if (nearGate) continue;
        // 每个墙段以大扶壁收头，连续的细肋支撑墙顶挑廊。
        const gone = W.dm.cut(a0);
        if (bi === 0 && rnd() < 0.46) towerButt(F, a0, y0, H, col, sev);
        else if (type !== 'bare' || bi === 0) {
          const heavy = bi === 0 || type === 'piers';
          buttress(F, heavy ? 4.1 : 2.3, heavy ? 4 : 2, H - gone - R(2, 5), col, heavy ? 2 : 0);
        }
      }
    });
    // 缺口底下的碎石（堆在下一层台地上，贴墙那排房子给它让开）
    for (const e of W.dm.ev) if (e.sev === 3 && !buried(e.a, r, y1 + 3)) {
      const hw = e.w * R(1.4, 1.9);
      rubble(polarFrame(r + bat - 0.6, e.a, y0 - 0.3), hw, Math.min(7.5, e.d * R(0.6, 0.9) + 1.5), R(6, 10));
      heaps.push([i - 1, e.a, hw + 2]);
    }
    // 台地的铺地（墙脚一侧压暗）；靠墙头的那一条由各个开间自己铺
    const rin = i < LAST ? RING[i + 1] : 0;
    for (let k = 0; k < 96; k++) { B.mat(S_PAVE); B.flat(rin, r - 3.0, y1, k * TAU / 96, (k + 1) * TAU / 96, PAVE, i < LAST ? 0.6 : 0.9, 0.85); }
    // 这道墙上的门：一座凸出的门楼，尖拱门洞，两侧小塔
    {
      const F = polarFrame(r + bat, GATE_A[i], y0), gh = 22, col = sc(STONE, 0.98);
      B.box(F, -9, 9, 0, gh, -5, 6, col, { noFront: true, top: false, style: S_ARCH, storey: 6, seed: i });
      B.mat(S_GATE, gh * 2, 42, 160); B.quad(F(-9, 0, 6), F(9, 0, 6), F(9, gh, 6), F(-9, gh, 6), col, 1, 1, -9, 0, 9, gh);
      cornice(F, -9, 9, gh, -5, 6, col, 0.8, 2.6);
      merlonRect(F, -9.8, 9.8, -5.8, 6.8, gh + 2.6, col);
      hip(F, -7, 7, gh + 1.6, -4, 4.5, 7, pick(ROOFS));
      for (const s of [-1, 1]) { const p = F(s * 10.6, 0, 5); tower(p[0], y0, p[2], 3.2, gh + 7, { n: 8, col, cap: 'cone' }); }
    }
  }

  // ---------------------------------------------------------------- 岩脊
  // 大片石灰岩的裂隙集中在刃口，顶面留出一整条平直的城垛。
  {
    const NI0 = 84, NJ = 72, D = prowTip(TOP) - 18;
    const grid = {};
    for (const s of [-1, 1]) {
      const edge = (i, j) => {
        const y = TOP * j / NJ, d = D * i / NI0;
        const fissure = fbm((d + y * 0.24) / 27, y / 39, 4) - 0.5;
        const amp = 1 - smoothstep(TOP - 14, TOP, y);
        const rough = amp * (7.8 + 32 * Math.exp(-d / 54)) * fissure;
        return [prowTip(y) - d + rough, y, s * (prowHalf(d, y) + rough * Math.min(1, d / 9))];
      };
      grid[s] = (i) => edge(i, NJ);
      B.ref = [0, TOP / 2, 0];
      for (let j = 0; j < NJ; j++) {
        const y = TOP * j / NJ;
        let a = edge(0, j), e = edge(0, j + 1);
        for (let i = 0; i < NI0; i++) {
          const d = D * i / NI0, b = edge(i + 1, j), c = edge(i + 1, j + 1);
          B.mat(S_ROCK, 0, 160 * smoothstep(0, 40, d));
          B.quad(a, b, c, e, [0.75, 0.72, 0.64], 0.92, 0.92, d, y - TOP + 217, d + D / NI0, y - TOP + 217 + TOP / NJ);
          a = b; e = c;
        }
      }
      B.ref = null;
    }
    // 顶面：从王城一直铺到尖端的甲板（比第七层高一级台阶），两舷是女墙与雉堞
    const run = { '-1': 0, 1: 0 };
    for (let i = 0; i < NI0; i++) {
      const a = grid[-1](i), b = grid[-1](i + 1), c = grid[1](i + 1), d = grid[1](i), yc = TOP + 0.3;
      B.mat(S_PAVE); B.quadN([a[0], yc, a[2]], [b[0], yc, b[2]], [c[0], yc, c[2]], [d[0], yc, d[2]], UP, UP, UP, UP, PAVE, 0.9, 0.9);
      for (const s of [-1, 1]) {
        const p = grid[s](i), q = grid[s](i + 1);
        if (Math.hypot(q[0], q[2]) < RING[LAST] - 3) continue;
        const dx = q[0] - p[0], dz = q[2] - p[2], len = Math.hypot(dx, dz), F = frame(p[0], TOP, p[2], Math.atan2(-dz, dx));
        const zo = s < 0 ? -0.5 : -0.3, zi = s < 0 ? 0.3 : 0.5;     // 女墙略微出挑在岩面之外
        B.box(F, 0, len, -0.6, 1.7, zo, zi, WHITE, { bottom: true });
        // 垛口按沿舷的里程排（每 3.2 米一个），不跟网格走
        for (let k = Math.ceil(run[s] / 3.2); k * 3.2 < run[s] + len; k++) { const c0 = k * 3.2 - run[s]; if (rnd() > 0.12) B.box(F, c0 - 0.85, c0 + 0.85, 1.7, rnd() < 0.12 ? R(2.1, 2.6) : 3.0, zo, zi, WHITE); }
        run[s] += len;
      }
    }
    // 尖端的望台：从刀刃上挑出去的一座小圆台，站在上面正好俯视城门
    {
      const tx = prowTip(TOP) - 2.4, n = 12;
      B.lathe(tx, 0, [[0.5, TOP - 19], [4.0, TOP - 8], [4.0, TOP + 0.3], [4.5, TOP + 0.9], [4.5, TOP + 2.0]], n, WHITE, { smooth: true });
      B.disc(tx, TOP + 0.35, 0, 4.5, n, PAVE, 0.8);
      merlonRing(tx, 0, 4.5, TOP + 2.0, 8, 1.5, 1.3, 0.6, WHITE, 0.2);
    }
    // 隧道口：第二到第六层的街道在这里钻进山岩（两侧各一个），深色的尖拱门洞，外面一圈砌石的门脸
    for (let lv = 1; lv < LAST; lv++) for (const s of [-1, 1]) {
      const y = TERRACE[lv], f = flankAt((RING[lv + 1] + RING[lv]) / 2 + 1.5, y + 5, s), F = frame(f.x, y, f.z, f.yaw), ph = 13.5;
      B.box(F, -5.6, 5.6, 0, ph, -7, 2.4, STONE, { noFront: true, top: false, style: S_WALL, wallH: 40, v0: 14 });
      B.mat(S_GATE, ph * 2, 30, 88); B.quad(F(-5.6, 0, 2.4), F(5.6, 0, 2.4), F(5.6, ph, 2.4), F(-5.6, ph, 2.4), STONE, 1, 1, -5.6, 0, 5.6, ph);
      cornice(F, -5.6, 5.6, ph, -7, 2.4, STONE, 0.5, 0.8);
      B.ref = F(0, ph - 3, 0); B.mat(S_ROOF, lv);
      B.quad(F(-6.1, ph + 0.8, 2.9), F(6.1, ph + 0.8, 2.9), F(6.1, ph + 5.5, -7), F(-6.1, ph + 5.5, -7), ROOFS[1], 0.85, 1, 0, 0, 12, 11);
      B.mat(S_PLAIN); B.tri(F(-5.6, ph + 0.8, 2.4), F(-5.6, ph + 0.8, -7), F(-5.6, ph + 5.3, -7), STONE, 0.9); B.tri(F(5.6, ph + 0.8, 2.4), F(5.6, ph + 0.8, -7), F(5.6, ph + 5.3, -7), STONE, 0.9);
      B.ref = null;
      portals.push([lv, f.x, f.z]);
    }
  }

  // ---------------------------------------------------------------- 各层的房屋：沿同心街道一圈圈排开
  // 几座大建筑（层、方位、类型、宽、深、高），放在中间那排的位置上，周围的房子给它让地方
  const LANDMARKS = [[0, -0.66, 'rotunda', 21, 21, 32], [0, -1.02, 'hall', 34, 14, 24], [0, 0.44, 'hall', 30, 13, 22], [1, -0.72, 'hall', 30, 13, 21], [1, 0.58, 'rotunda', 17, 17, 26], [2, -0.72, 'rotunda', 16, 16, 25], [2, 0.44, 'hall', 24, 11, 18]];
  const placeRow = (lv, r, d, hMin, hMax, kinds, wMin, wMax, gapP, isStack) => {
    const y = TERRACE[lv], ph = R(0, 100);
    let a = R(0, 0.04);
    while (a < TAU - 0.05) {
      // 沿街的疏密：密处房子挤、高，疏处留出院子和空地（墙脚、墙头就露出来）
      const dens = fbm(a * r / 80 + ph, lv * 7.3 + 1.7, 2);
      if (dens < 0.29) { a += R(5, 11) / r; continue; }
      let kind = pick(kinds);
      const old = !isStack && rnd() < 0.05, u = rnd();   // 偶尔一座又宽又矮、石头发暗的老房子
      let w = kind === 'tower' ? R(5.5, 9.5) : kind === 'hall' ? R(20, 30) : kind === 'rotunda' ? R(11, 15) : wMin + (wMax - wMin) * u * u * 1.3;
      if (old) { kind = 'hip'; w = R(15, 24); }
      const da = w / r, am = a + da / 2;
      a += da + (rnd() < gapP ? R(3, 9) : R(0, 0.6)) / r;
      const rr = r + (isStack ? 0 : R(-1.3, 1.3)), x = Math.cos(am) * rr, z = Math.sin(am) * rr;
      const h = Math.min(R(hMin, hMax) * (0.6 + 0.8 * dens) * (old ? 0.55 : 1) * (kind === 'tower' ? R(1.25, 1.8) : 1), (TERRACE[lv + 1] - y) * 0.82);
      const dd = d * R(0.75, 1), tw = rnd() < 0.25 ? R(-0.16, 0.16) : R(-0.04, 0.04);
      const m = Math.max(w, dd) / 2 + 1.5;
      if (inProw(x, z, y + 4, m) || inProw(x + Math.sin(am) * w / 2, z - Math.cos(am) * w / 2, y + 4, 2) || inProw(x - Math.sin(am) * w / 2, z + Math.cos(am) * w / 2, y + 4, 2)) continue;
      if (lv === 0 && x > 0 && Math.abs(z) < (x > prowTip(0) - 8 ? 26 : 11)) continue;   // 城门内的小广场（岩脊的尖端就悬在它后沿上方）和大道
      if (portals.some((q) => q[0] === lv && Math.hypot(x - q[1], z - q[2]) < w / 2 + 9)) continue;   // 隧道口
      if (angDist(am, GATE_A[lv + 1]) * r < w / 2 + (isStack ? 13 : 5.5)) continue;   // 上一层的门前，以及通向它的街
      if (terrainAbove(x, z) > y + 2.5) continue;                                  // 被山盖住
      if (LANDMARKS.some((L) => L[0] === lv && Math.abs(r - L[6]) < (dd + L[4]) / 2 + 1 && angDist(am, L[1]) * r < (w + L[3]) / 2 + 1.5)) continue;
      if (isStack && heaps.some((q) => q[0] === lv && angDist(am, q[1]) * r < w / 2 + q[2])) continue;   // 碎石堆
      stoneK = old ? 0.72 : 1;
      house(polarFrame(rr, am, y, tw), w - 0.2, dd, h, kind); houses++;
      stoneK = 1;
    }
  };
  for (let lv = 0; lv < LAST; lv++) {
    const wallH = TERRACE[lv + 1] - TERRACE[lv];
    const rIn = RING[lv + 1] + 2.6, rOut = lv === 0 ? R0 - WT : RING[lv] - 0.7, width = rOut - rIn;
    const sD = 11, eD = 9, walk = lv === 0 ? 3.5 : 2.5, mD = Math.min(12, width - sD - eD - walk - 6);
    const rMid = (rIn + sD + rOut - walk - eD) / 2;
    for (const L of LANDMARKS) if (L[0] === lv) {
      L[6] = rMid;
      if (terrainAbove(Math.cos(L[1]) * rMid, Math.sin(L[1]) * rMid) < TERRACE[lv] + 2) { house(polarFrame(rMid, L[1], TERRACE[lv]), L[3], L[4], L[5], L[2]); houses++; }
    }
    // 城脚屋舍退入外墙，越高的台地越空，错开墙头的视线。
    if (lv === 0) placeRow(lv, rMid + 22, 14, 16, 29, ['hip', 'flat', 'gable', 'hall'], 10, 17, 0.30, false);
    if (mD >= 6) placeRow(lv, rMid, mD, lv === 0 ? 15 : 5, lv === 0 ? 26 : 12, ['gable', 'hip', 'flat', 'flat', 'hall'], 8, 16, 0.55, false);
    placeRow(lv, rIn + sD / 2, sD, wallH * 0.12, wallH * 0.30, ['stack', 'flat', 'gable'], 8, 14, 0.7, true);
  }

  // ---------------------------------------------------------------- 第七层：王城与白塔
  {
    const y = TOP, tip = CITY.spire, HH = tip - y;
    // 白塔：方形的基座楼、四角的小塔、八角塔身两层收进、灯笼亭与尖顶
    const cx = -16, cz = -14, F = frame(cx, y, cz, 0), kh = Math.round(HH * 0.24);
    B.box(F, -11, 11, 0, kh, -11, 11, sc(WHITE, 0.95), { style: S_ARCH, seed: 3, bay: 4.4, storey: 7.5, top: false });
    for (let k = 0; k < 4; k++) for (const j of [-0.5, 0.5]) {
      const Fb = (lx, ly, lz) => { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2); return F((lx + j * 11) * c + (lz + 11) * s, ly, -(lx + j * 11) * s + (lz + 11) * c); };
      buttress(Fb, 1.6, 1.4, kh * 0.8, WHITE);
    }
    cornice(F, -11, 11, kh, -11, 11, WHITE, 0.9, 2.6);
    B.mat(S_PAVE); B.quad(F(-11.9, kh + 1.6, 11.9), F(11.9, kh + 1.6, 11.9), F(11.9, kh + 1.6, -11.9), F(-11.9, kh + 1.6, -11.9), PAVE, 0.7);
    merlonRect(F, -11.9, 11.9, -11.9, 11.9, kh + 2.6, WHITE);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(cx + sx * 11, y, cz + sz * 11, 3.0, kh + 11, { n: 8, col: WHITE, cap: 'cone', capH: 11, roofCol: [0.78, 0.80, 0.84], storey: 6 });
    let yy = y + kh + 1.6;
    const t1 = HH * 0.33, t2 = HH * 0.17, t3 = HH * 0.07, shaft = { style: S_ARCH, storey: 6.8, rot: Math.PI / 8, seed: 11 };
    B.lathe(cx, cz, [[7.4, yy], [6.7, yy + 3], [6.0, yy + t1 - 2.6], [7.0, yy + t1 - 1.2], [7.0, yy + t1 + 1.2]], 8, WHITE, shaft);
    B.lathe(cx, cz, [[6.4, yy + t1 * 0.5], [6.9, yy + t1 * 0.5 + 0.5], [6.9, yy + t1 * 0.5 + 1.2], [6.35, yy + t1 * 0.5 + 1.6]], 8, WHITE, { rot: Math.PI / 8 });
    B.disc(cx, yy + t1, cz, 7.0, 8, PAVE, 0.7, Math.PI / 8); merlonRing(cx, cz, 7.0, yy + t1 + 1.2, 16, 1.4, 1.3, 0.6, WHITE, Math.PI / 8);
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; tower(cx + Math.cos(a) * 8.6, yy, cz + Math.sin(a) * 8.6, 1.7, t1 * 0.62, { n: 6, col: WHITE, cap: 'cone', capH: 9, roofCol: [0.78, 0.80, 0.84] }); }
    yy += t1;
    B.lathe(cx, cz, [[4.7, yy], [4.2, yy + t2 - 2.2], [5.1, yy + t2 - 1.0], [5.1, yy + t2 + 1.0]], 8, WHITE, shaft);
    B.disc(cx, yy + t2, cz, 5.1, 8, PAVE, 0.7, Math.PI / 8); merlonRing(cx, cz, 5.1, yy + t2 + 1.0, 8, 1.5, 1.2, 0.6, WHITE, Math.PI / 8);
    yy += t2;
    B.lathe(cx, cz, [[3.0, yy], [2.8, yy + t3], [3.6, yy + t3 + 0.8], [3.6, yy + t3 + 1.6]], 8, WHITE, { ...shaft, storey: t3 });
    yy += t3 + 1.6;
    B.lathe(cx, cz, [[3.8, yy], [1.3, yy + (tip - yy) * 0.5], [0.3, yy + (tip - yy) * 0.86], [0.03, tip]], 8, WHITE, { rot: Math.PI / 8, roofFrom: 0, roofCol: [0.80, 0.82, 0.86] });

    // 殿宇：朝镜头一侧的大殿、岩脊根上的王宫、另外几座厅堂和一座穹顶
    roofTone = [0.46, 0.47, 0.50]; bright = true;
    const cit = (r, a, w, d, h, kind) => { if (terrainAbove(Math.cos(a) * r, Math.sin(a) * r) < y + 2) { house(polarFrame(r, a, y), w, d, h, kind); houses++; } };
    cit(42, -1.35, 42, 17, 17, 'hall');
    cit(42, 1.35, 38, 15, 14, 'hall');
    cit(41, 3.14, 42, 21, 24, 'hall');
    cit(53, -0.88, 13, 12, 13, 'rotunda');
    roofTone = null; bright = false;
  }

  const geo = B.geometry();
  // fx：远景白城的老化（cityage）与反光（cityspec），地址加 ?fxoff=cityage,cityspec（或 all）关掉
  const defines = {};
  if (fxOn('cityage')) defines.FX_CITYAGE = '';
  if (fxOn('cityspec')) defines.FX_CITYSPEC = '';
  const mat = new THREE.ShaderMaterial({ uniforms: withShared(shared), defines, vertexShader: CITY_VERT, fragmentShader: CITY_FRAG });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'city'; mesh.frustumCulled = false;
  mesh.position.set(CITY.x, CITY.y, CITY.z); mesh.rotation.y = CITY.yaw; mesh.updateMatrixWorld(true);
  mesh.layers.enable(CITY_LAYER);
  return { mesh, houses, triangles: B.ni / 3 };
}

const DEPTH_MAT = new THREE.ShaderMaterial({
  vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide,
});

/** 一张正交阴影图：从太阳方向看一个以 center 为中心、半径 radius 的球；只画某一层的物体。 */
export class ShadowMap {
  constructor(size, layer) {
    this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10); this.cam.layers.set(layer);
    this.matrix = new THREE.Matrix4();
  }
  render(renderer, scene, center, radius) {
    const c = this.cam;
    c.left = -radius; c.right = radius; c.top = radius; c.bottom = -radius; c.near = 1; c.far = radius * 4; c.updateProjectionMatrix();
    c.position.set(center.x + SUN_DIR.x * radius * 2, center.y + SUN_DIR.y * radius * 2, center.z + SUN_DIR.z * radius * 2);
    c.lookAt(center.x, center.y, center.z); c.updateMatrixWorld(true);
    this.matrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const prev = scene.overrideMaterial;
    scene.overrideMaterial = DEPTH_MAT;
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c);
    scene.overrideMaterial = prev; renderer.setRenderTarget(null);
  }
}
