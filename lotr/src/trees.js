// 山上的树林。
// 哪里长树、长多密，载入时在 CPU 上烘焙成一张"林地密度图"（prepareForest）：由地形网格的高度算出
// 坡度、相对高度、山体程度、粗侵蚀的沟 / 梁信号，再加上着色器逐像素做不到的邻域量——
// 40 / 120 / 320 米三个尺度上"比周围低多少"（沟底为正、山梁为负）、300 米内有多"山"（到山脚的远近）、
// 200 米内的沟有多湿（让冲沟出口的林子漫到山脚的洪积扇上）——合成后加成片的噪声、平滑一次。
// 结果：冲沟里最密，顺着沟爬得比两侧山梁高；沟壁陡也长，只有大岩壁露岩；山梁上稀、脊线附近没有；
// 林带一直连到山脚，往平原方向稀成树丛和孤树。
//
// 画法分两层，都按同一张密度图：
//   远处：地形着色器（woodCover）采样一次密度图，再贴一张代码生成的可平铺"树冠"贴图（几百个大小不一的圆树冠，
//         带高度、坡度和每个树冠的色调，有 mipmap）：密度高处树冠连成片，林缘只剩一颗颗分开的树冠；
//   近处（离两个镜头的机位约 2.4 公里内）以及更远处朝镜头的坡面轮廓上：每棵树一个点精灵（THREE.Points，一个顶点），
//         画成软边的圆树冠，朝太阳的一侧亮、下沿暗；不透明（圆外直接丢弃），没有混合。
// 一个点在画面里不到约两个像素时就不画了（每棵树的门槛略有不同，渐渐稀掉）：远处只剩地形上的林色，不闪烁。
import * as THREE from 'three';
import { smoothstep, clamp01 } from './noise.js';
import { CITY, HILL, RIDE_DIR, ridePoint, SHOT1, WATER_Y } from './world.js';
import { VERT_PARS, VERT_END, FRAG_COMMON, FRAG_END, withShared } from './glsl.js';

/** 林地噪声的尺度（米）：成片的林子大约这么大。 */
export const FOREST_SCALE = 700;
/** 树冠贴图每多少米铺一次（另一层按 CANOPY_B 米、转一个角度再铺一次，两层交替，看不出重复）。 */
const CANOPY_A = 64, CANOPY_B = 83;

/**
 * GLSL：林地。密度图是一张拼图：左边是 8 米格的近处山体（CITYP），右边是 20 米格的中景（MID）；
 * r 密度，g 树冠大小，b 湿度（沟里为 1，山梁为 0）。
 */
export const FOREST_GLSL = /* glsl */`
uniform sampler2D uForest;   // r: density, g: crown size, b: wetness (gully 1 .. ridge 0)
uniform vec4 uForNear;       // fine grid: x0, z0, 1 / step, first column in the atlas
uniform vec4 uForFar;        // coarse grid: the same
uniform vec4 uForSize;       // fine nx, nz, coarse nx, nz
uniform vec2 uForInv;        // 1 / atlas width, 1 / atlas height
uniform sampler2D uCanopy;   // tileable crowns: r dome height 0..1, g / b slope x / z (0.5 = flat), a per-crown tint
vec3 forestAt(vec2 xz) {
  vec2 gn = (xz - uForNear.xy) * uForNear.z;
  float en = min(min(gn.x, uForSize.x - 1.0 - gn.x), min(gn.y, uForSize.y - 1.0 - gn.y));
  float wn = smoothstep(4.0, 40.0, en);
  vec3 v = vec3(0.0);
  if (wn < 1.0) {
    vec2 gf = (xz - uForFar.xy) * uForFar.z;
    float ef = min(min(gf.x, uForSize.z - 1.0 - gf.x), min(gf.y, uForSize.w - 1.0 - gf.y));
    float wf = smoothstep(0.5, 4.0, ef);
    if (wf > 0.0) v = texture2D(uForest, (gf + vec2(uForFar.w + 0.5, 0.5)) * uForInv).rgb * wf;
  }
  if (wn > 0.0) v = mix(v, texture2D(uForest, (gn + vec2(uForNear.w + 0.5, 0.5)) * uForInv).rgb, wn);
  return v;
}
// The wood as the terrain shader draws it, from the baked density: dense crowns that merge into a lumpy dark canopy,
// thinning at the edges into single crowns. Changes alb and N in place; returns how much of this pixel the wood covers (0..1).
// c, mtn, slope0, gully, cityD: unused here (they are baked into the density); foot: one pixel in metres here,
// nB / nC: the terrain's noise at 97 m and 11 m.
float woodCover(inout vec3 alb, inout vec3 N, vec3 P, float c, float mtn, float slope0, float gully, float cityD, float foot, float nB, float nC) {
  vec3 fd = forestAt(P.xz);
  float dens = fd.r;
  if (dens < 0.01) return 0.0;
  // crowns, projected three ways (trees stand upright: on a steep wall they are seen as round blobs, not stretched discs).
  // (Weights below 0.12 are dropped, so most pixels take one or two taps; none at all when a pixel spans several crowns.)
  float far = smoothstep(1.2, 4.0, foot);   // a pixel spans several crowns: the mipmapped crowns are only an average
  vec3 w = abs(N); w *= w; w *= w; w /= w.x + w.y + w.z;
  w *= step(0.12, w); w /= max(w.x + w.y + w.z, 1e-3);
  vec4 cr = vec4(0.35, 0.5, 0.5, 0.5);
  vec3 bump = vec3(0.0);
  if (far < 1.0) {
    cr = vec4(0.0);
    if (w.y > 0.0) {
      vec4 ca = textureGrad(uCanopy, P.xz / ${CANOPY_A.toFixed(1)}, dpX.xz / ${CANOPY_A.toFixed(1)}, dpY.xz / ${CANOPY_A.toFixed(1)});
      cr += ca * w.y; bump += vec3(ca.g - 0.5, 0.0, ca.b - 0.5) * w.y;
    }
    if (w.x > 0.0) {
      vec4 cs = textureGrad(uCanopy, vec2(P.z, -P.y) / ${CANOPY_B.toFixed(1)} + 0.19, vec2(dpX.z, -dpX.y) / ${CANOPY_B.toFixed(1)}, vec2(dpY.z, -dpY.y) / ${CANOPY_B.toFixed(1)});
      cr += cs * w.x; bump += vec3(0.0, 0.5 - cs.b, cs.g - 0.5) * w.x;
    }
    if (w.z > 0.0) {
      vec4 cs = textureGrad(uCanopy, vec2(P.x, -P.y) / ${CANOPY_B.toFixed(1)} + 0.53, vec2(dpX.x, -dpX.y) / ${CANOPY_B.toFixed(1)}, vec2(dpY.x, -dpY.y) / ${CANOPY_B.toFixed(1)});
      cr += cs * w.z; bump += vec3(cs.g - 0.5, 0.5 - cs.b, 0.0) * w.z;
    }
  }
  // where the wood is dense the crowns close up; toward its edge only the larger crowns are left
  float thr = 1.0 - dens * 1.35 + (nC - 0.5) * 0.25;
  float covNear = smoothstep(thr - 0.06, thr + 0.06, cr.r);
  float fo = mix(covNear, smoothstep(0.02, 0.65, dens + (nC - 0.5) * 0.15), far);
  // canopy: deep green in the gullies, drier olive on the spurs; each crown its own shade, lit tops, dark gaps
  vec3 canopy = mix(vec3(0.042, 0.048, 0.026), vec3(0.024, 0.040, 0.020), fd.b);
  canopy *= mix(vec3(0.82, 0.86, 0.84), vec3(1.18, 1.12, 1.02), cr.a) * (0.85 + 0.30 * nB);
  canopy = mix(canopy, vec3(0.085, 0.076, 0.038), step(0.965, cr.a) * (1.0 - far));   // a few yellowing crowns
  canopy *= mix(mix(0.55, 1.10, cr.r), 0.82, far);
  alb = mix(alb, canopy, fo);
  // crowns: a lumpy surface at the scale of single trees (the mipmaps flatten it with distance)
  N = normalize(N - bump * 3.2 * fo * (1.0 - smoothstep(3.0, 9.0, foot)));
  return fo;
}
`;

// ---------------------------------------------------------------- 烘焙用的小工具
/** 求和面积表（(nx+1) × (nz+1)），之后任意方框的均值 O(1)。 */
function sat(src, nx, nz) {
  const W = nx + 1, S = new Float64Array(W * (nz + 1));
  for (let j = 0; j < nz; j++) {
    let row = 0;
    for (let i = 0; i < nx; i++) { row += src[j * nx + i]; S[(j + 1) * W + i + 1] = S[j * W + i + 1] + row; }
  }
  return S;
}
/** 以 (i, j) 为中心、半径 r 格的方框均值（出了网格的部分不计）。 */
function boxMean(S, nx, nz, i, j, r) {
  const W = nx + 1;
  const i0 = i - r < 0 ? 0 : i - r, i1 = i + r + 1 > nx ? nx : i + r + 1;
  const j0 = j - r < 0 ? 0 : j - r, j1 = j + r + 1 > nz ? nz : j + r + 1;
  return (S[j1 * W + i1] - S[j0 * W + i1] - S[j1 * W + i0] + S[j0 * W + i0]) / ((i1 - i0) * (j1 - j0));
}
/** uNoise2 的一个通道取出来做成浮点数组，双线性取样（与着色器 texture2D(uNoise2, xz / scale + off) 对应）。 */
function noiseChannel(tex, ch) {
  const img = tex.image, n = img.width, d = img.data, out = new Float32Array(n * n);
  for (let k = 0; k < n * n; k++) out[k] = d[k * 4 + ch] / 255;
  return (x, z, scale, off) => {
    let u = (x / scale + off) * n - 0.5, v = (z / scale + off) * n - 0.5;
    const i = Math.floor(u), j = Math.floor(v); u -= i; v -= j;
    const i0 = i & (n - 1), i1 = (i + 1) & (n - 1), j0 = (j & (n - 1)) * n, j1 = ((j + 1) & (n - 1)) * n;
    return (out[j0 + i0] * (1 - u) + out[j0 + i1] * u) * (1 - v) + (out[j1 + i0] * (1 - u) + out[j1 + i1] * u) * v;
  };
}

/** 骑行路线（里程 -250 … 720，两个镜头的机位都在它旁边）上离 (x, z) 最近的距离。 */
const R0 = ridePoint(-250), R1 = ridePoint(720);
function routeDist(x, z) {
  const dx = R1.x - R0.x, dz = R1.z - R0.z, px = x - R0.x, pz = z - R0.z;
  let t = (px * dx + pz * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - dx * t, ez = pz - dz * t;
  return Math.sqrt(ex * ex + ez * ez);
}

/**
 * 一块网格上的林地密度。返回每格的 [密度, 树冠大小, 湿度]（0..1）。
 * 量纲：凹凸 K = (方框均值 - 高度) / 半径，沟底为正、山梁为负；V 形沟沟壁坡度 s 时沟底约 s / 2。
 */
function bakeGrid(p, nF, nE) {
  const { nx, nz, hgt: H, info } = p, st = p.def.step, x0 = p.def.x0, z0 = p.def.z0, n = nx * nz;
  const mt = new Float32Array(n);
  for (let k = 0; k < n; k++) mt[k] = info[k * 3 + 1];
  const SH = sat(H, nx, nz), SM = sat(mt, nx, nz);
  const r1 = Math.max(1, Math.round(40 / st)), r2 = Math.round(120 / st), r3 = Math.round(320 / st), rm = Math.round(300 / st);
  const wet = new Float32Array(n), conc = new Float32Array(n), mBa = new Float32Array(n);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const mB = mBa[k] = boxMean(SM, nx, nz, i, j, rm);
    if (mB < 0.015) continue;   // 平原：没有沟，也不长树
    const h = H[k];
    const K1 = (boxMean(SH, nx, nz, i, j, r1) - h) / (r1 * st), K2 = (boxMean(SH, nx, nz, i, j, r2) - h) / (r2 * st), K3 = (boxMean(SH, nx, nz, i, j, r3) - h) / (r3 * st);
    conc[k] = 0.45 * K1 + 0.35 * K2 + 0.20 * K3 - 0.05 * info[k * 3];
    wet[k] = smoothstep(-0.01, 0.07, conc[k]);
  }
  const SW = sat(wet, nx, nz), rw = Math.round(200 / st);
  const dens = new Float32Array(n), size = new Float32Array(n);
  for (let j = 0, k = 0; j < nz; j++) {
    const z = z0 + j * st, jm = j > 0 ? j - 1 : j, jp = j < nz - 1 ? j + 1 : j;
    for (let i = 0; i < nx; i++, k++) {
      const x = x0 + i * st, h = H[k];
      if (h < WATER_Y + 4) continue;
      const mB = mBa[k];
      if (mB < 0.02) continue;
      const cityD = Math.sqrt((x - CITY.x) * (x - CITY.x) + (z - CITY.z) * (z - CITY.z)), hillD = Math.sqrt((x - HILL.x) * (x - HILL.x) + (z - HILL.z) * (z - HILL.z));
      const away = smoothstep(1440, 2250, cityD) * smoothstep(300, 450, routeDist(x, z)) * smoothstep(400, 560, hillD);
      if (away <= 0) continue;
      const im = i > 0 ? i - 1 : i, ip = i < nx - 1 ? i + 1 : i;
      const ddx = (H[j * nx + ip] - H[j * nx + im]) / ((ip - im) * st), ddz = (H[jp * nx + i] - H[jm * nx + i]) / ((jp - jm) * st);
      const s0 = 1 - 1 / Math.sqrt(1 + ddx * ddx + ddz * ddz);
      const c = info[k * 3 + 2], m = mt[k];
      const G = wet[k], R = smoothstep(0.0, 0.08, -conc[k]);
      const nP = nF(x, z, FOREST_SCALE, 0), nQ = nE(x, z, 160, 0.29);
      // 高处让给灌丛和岩石：沟里的林子爬得比山梁高得多
      const top = 0.50 + 0.26 * G - 0.14 * R + (nQ - 0.5) * 0.14;
      const up = 1 - smoothstep(top - 0.14, top + 0.04, c);
      // 大岩壁露岩；沟壁略陡也挂得住树
      const rockCut = 1 - smoothstep(0.46, 0.60, s0 - 0.05 * G);
      // 沟里最密，平常的坡中等，山梁稀
      const base = (0.42 + 0.58 * G) * (1 - 0.78 * R);
      // 成片：大尺度噪声，沟里更连续
      const patch = smoothstep(0.24, 0.52, nP + 0.30 * G - 0.08 * R);
      // 山脚：300 米内的山体程度决定林子往平原伸多远；冲沟出口（200 米内的沟湿度）伸得更远；树丛般参差
      const wB = boxMean(SW, nx, nz, i, j, rw);
      const foot = smoothstep(0.04, 0.50, mB + 0.35 * wB * (1 - m) + (nQ - 0.5) * 0.40);
      // 山脚的缓坡上林子不连成一条带：按 90 米的噪声裂成一簇一簇，越往平原越碎（沟口除外）
      const low = 1 - smoothstep(0.10, 0.30, c);
      const clump = smoothstep(0.36, 0.62, nE(x, z, 90, 0.47) + 0.35 * G * smoothstep(0.1, 0.5, mB) + 0.25 * (mB - 0.5));
      // 平原边上零星的树丛和孤树
      const grove = smoothstep(0.66, 0.80, nE(x, z, 37, 0.71)) * smoothstep(0.02, 0.12, mB) * (1 - foot) * 0.75;
      let d = Math.max(base * patch * foot * (1 - low + low * clump), grove) * up * rockCut * away;
      dens[k] = d;
      // 树冠：沟里、低处大，山梁、高处小
      size[k] = clamp01(0.45 + 0.45 * G - 0.30 * R - 0.35 * smoothstep(0.3, 0.7, c) + (nQ - 0.5) * 0.3);
    }
  }
  // 平滑一次（约 16–20 米），林缘参差但不碎
  const SD = sat(dens, nx, nz), rs = st < 12 ? 1 : 1;
  const out = new Uint8Array(n * 3);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    out[k * 3] = Math.round(255 * clamp01(boxMean(SD, nx, nz, i, j, rs)));
    out[k * 3 + 1] = Math.round(255 * size[k]);
    out[k * 3 + 2] = Math.round(255 * wet[k]);
  }
  return out;
}

/** 可平铺的树冠贴图：几百个大小不一的圆树冠（球冠），r 高度、g / b 坡度、a 每个树冠的色调。 */
function bakeCanopy() {
  const S = 256, ppm = S / CANOPY_A;   // 每米几个像素
  let seed = 4421;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const hgt = new Float32Array(S * S), tint = new Float32Array(S * S), dome = new Float32Array(S * S);
  // 抖动的格点上撒树冠，格距约 4.6 米，直径 3.5–9 米，互相挤着
  const G = 14, cell = S / G;
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const cx = (gx + 0.15 + 0.7 * rnd()) * cell, cy = (gy + 0.15 + 0.7 * rnd()) * cell;
    const rm = (1.75 + 2.8 * rnd() * rnd() + 0.9 * rnd()), r = rm * ppm, tn = rnd(), lift = 0.75 + 0.25 * (rm / 5.4);
    const R = Math.ceil(r);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d2 = (x * x + y * y) / (r * r);
      if (d2 >= 1) continue;
      const px = ((Math.floor(cx) + x) % S + S) % S, py = ((Math.floor(cy) + y) % S + S) % S, q = py * S + px;
      const hm = rm * 0.8 * Math.sqrt(1 - d2);   // 树冠表面离地多高（米）
      if (hm > hgt[q]) { hgt[q] = hm; tint[q] = tn; dome[q] = lift * Math.sqrt(1 - d2); }
    }
  }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = y * S + x, xm = (x + S - 1) % S, xp = (x + 1) % S, ym = (y + S - 1) % S, yp = (y + 1) % S;
    const gx = (hgt[y * S + xp] - hgt[y * S + xm]) * ppm / 2, gz = (hgt[yp * S + x] - hgt[ym * S + x]) * ppm / 2;
    data[q * 4] = 255 * clamp01(dome[q]);
    data[q * 4 + 1] = 255 * clamp01(0.5 + gx / 4); data[q * 4 + 2] = 255 * clamp01(0.5 + gz / 4);
    data[q * 4 + 3] = 255 * tint[q];
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

/**
 * 载入时为林地做准备（地形材质创建之前调用一次）。grids：[近处 8 米格, 中景 20 米格]（各带 hgt / info / nx / nz / def），
 * groundY：画出来的地面高度。返回的 uniforms 并入地形材质；整个返回值随后原样交给 buildTrees 的第三个参数，
 * 其中 densAt(x, z) 与着色器里的 forestAt 逐项相同（同一张图、同样的双线性和边缘渐变）。
 */
export function prepareForest(shared, grids, groundY) {
  const t0 = performance.now();
  const tex2 = shared.uNoise2.value;
  const nF = noiseChannel(tex2, 3), nE = noiseChannel(tex2, 2);
  const [pn, pf] = grids;
  const dn = bakeGrid(pn, nF, nE), df = bakeGrid(pf, nF, nE);
  // 拼图：近处在左，中间空两列，中景在右
  const colF = pn.nx + 2, W = colF + pf.nx, Hh = Math.max(pn.nz, pf.nz);
  const data = new Uint8Array(W * Hh * 4);
  const put = (src, nx, nz, col) => {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const s = (j * nx + i) * 3, d = (j * W + col + i) * 4;
      data[d] = src[s]; data[d + 1] = src[s + 1]; data[d + 2] = src[s + 2]; data[d + 3] = 255;
    }
  };
  put(dn, pn.nx, pn.nz, 0); put(df, pf.nx, pf.nz, colF);
  const tex = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  const canopy = bakeCanopy();
  const near = new THREE.Vector4(pn.def.x0, pn.def.z0, 1 / pn.def.step, 0), far = new THREE.Vector4(pf.def.x0, pf.def.z0, 1 / pf.def.step, colF);
  const sizeV = new THREE.Vector4(pn.nx, pn.nz, pf.nx, pf.nz);

  // JS 版的 forestAt：texture2D 的双线性（纹素中心在 +0.5），出了拼图按边缘夹住
  const tap = (u, v, ch) => {
    u -= 0.5; v -= 0.5;
    let i = Math.floor(u), j = Math.floor(v); const a = u - i, b = v - j;
    const cl = (q, m) => (q < 0 ? 0 : q > m ? m : q);
    const i0 = cl(i, W - 1), i1 = cl(i + 1, W - 1), j0 = cl(j, Hh - 1), j1 = cl(j + 1, Hh - 1);
    const at = (x, y) => data[(y * W + x) * 4 + ch] / 255;
    return (at(i0, j0) * (1 - a) + at(i1, j0) * a) * (1 - b) + (at(i0, j1) * (1 - a) + at(i1, j1) * a) * b;
  };
  const densAt = (x, z, ch = 0) => {
    const gnx = (x - near.x) * near.z, gnz = (z - near.y) * near.z;
    const en = Math.min(gnx, sizeV.x - 1 - gnx, gnz, sizeV.y - 1 - gnz), wn = smoothstep(4, 40, en);
    let v = 0;
    if (wn < 1) {
      const gfx = (x - far.x) * far.z, gfz = (z - far.y) * far.z;
      const ef = Math.min(gfx, sizeV.z - 1 - gfx, gfz, sizeV.w - 1 - gfz), wf = smoothstep(0.5, 4, ef);
      if (wf > 0) v = tap(gfx + far.w + 0.5, gfz + 0.5, ch) * wf;
    }
    if (wn > 0) v += (tap(gnx + 0.5, gnz + 0.5, ch) - v) * wn;
    return v;
  };
  const ms = performance.now() - t0;
  console.log(`forest: density atlas ${W}×${Hh}, canopy 256², baked in ${Math.round(ms)} ms`);
  tex.userData.bakeMs = ms; tex.userData.densAt = densAt;   // 调试用：控制台里查某一点的密度
  return {
    uniforms: {
      uForest: { value: tex }, uForNear: { value: near }, uForFar: { value: far }, uForSize: { value: sizeV },
      uForInv: { value: new THREE.Vector2(1 / W, 1 / Hh) }, uCanopy: { value: canopy },
    },
    densAt, bakeMs: ms,
  };
}

/** GLSL：烘焙的"山体阴影 + 开阔度"，三张由粗到细，取覆盖这一点的最细的一张（边上渐变）。 */
export const TERR_LIGHT_GLSL = /* glsl */`
uniform sampler2D uTerrLight;   // r: the sun reaches this place (mountain shadows), g: how open it is to the sky
uniform vec4 uTerrRect;         // x0, z0, 1 / size x, 1 / size z
uniform sampler2D uTerrLight2;  // the same, finer, over the middle of the world
uniform vec4 uTerrRect2;
uniform sampler2D uTerrLight3;  // and finer again, over the near mountains
uniform vec4 uTerrRect3;
vec2 terrLight(vec2 xz) {
  vec2 la = texture2D(uTerrLight, (xz - uTerrRect.xy) * uTerrRect.zw).rg;
  vec2 u2 = (xz - uTerrRect2.xy) * uTerrRect2.zw;
  float in2 = smoothstep(0.0, 0.01, min(min(u2.x, 1.0 - u2.x), min(u2.y, 1.0 - u2.y)));
  if (in2 > 0.0) la = mix(la, texture2D(uTerrLight2, u2).rg, in2);
  vec2 u3 = (xz - uTerrRect3.xy) * uTerrRect3.zw;
  float in3 = smoothstep(0.0, 0.02, min(min(u3.x, 1.0 - u3.x), min(u3.y, 1.0 - u3.y)));
  if (in3 > 0.0) la = mix(la, texture2D(uTerrLight3, u3).rg, in3);
  return la;
}
`;

const TREE_VERT = /* glsl */`
${VERT_PARS}
attribute vec3 aDot;    // crown diameter (m), tint, thinning threshold (0..1)
uniform float uViewH;   // height of the drawing buffer in pixels
varying float vTint;
varying float vPx;
void main() {
  vec4 vp = viewMatrix * vec4(position, 1.0);
  float px = aDot.x * projectionMatrix[1][1] * 0.5 * uViewH / max(-vp.z, 1.0);
  // fade by thinning: each crown has its own threshold between ~1.6 and ~3.4 pixels, below it the dot is not drawn
  float keep = step(1.6 + 1.8 * aDot.z, px);
  gl_PointSize = keep * clamp(px, 2.0, 48.0);
  vPos = position; vNor = vec3(0.0, 1.0, 0.0);
  vTint = aDot.y; vPx = px;
  gl_Position = projectionMatrix * vp;
  ${VERT_END}
}`;
const TREE_FRAG = /* glsl */`
${FRAG_COMMON}
${TERR_LIGHT_GLSL}
varying vec3 vPos;
varying vec3 vNor;
varying float vTint;
varying float vPx;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  c.y = -c.y;
  // a crown is a little lumpy, not a perfect disc
  float r2 = dot(c, c) * (1.0 + 0.18 * sin(atan(c.y, c.x) * 5.0 + vTint * 40.0) * smoothstep(5.0, 12.0, vPx));
  if (r2 > 1.0) discard;
  // a sphere seen from the eye: its normal in view space, turned into the world
  vec3 nv = vec3(c, sqrt(max(1.0 - r2, 0.0)));
  vec3 N = normalize(transpose(mat3(viewMatrix)) * nv);
  vec3 alb = vTint < 0.06 ? vec3(0.110, 0.095, 0.040)                                  // a few yellowing or dead crowns
           : mix(vec3(0.032, 0.054, 0.024), vec3(0.080, 0.102, 0.040), smoothstep(0.06, 1.0, vTint));
  vec2 la = terrLight(vPos.xz);
  float vis = la.r * cloudShadow(vPos) * 0.21;
  float ao = mix(0.45, 1.0, c.y * 0.5 + 0.5) * mix(0.6, 1.0, la.g);   // darker toward the bottom of the crown
  vec3 col = lotrShade(alb, N, ao, vis);
  col = applyFog(col, cameraPosition, vPos);
  gl_FragColor = vec4(col, 1.0);
  ${FRAG_END}
}`;

/** 从 uNoise2 的某个通道双线性取样（与着色器里 texture2D(uNoise2, xz / scale + off).ch 对应）。 */
export function noiseTex(tex, x, z, scale, off, ch) {
  const img = tex.image, n = img.width, d = img.data;
  let u = (x / scale + off) * n - 0.5, v = (z / scale + off) * n - 0.5;
  const i = Math.floor(u), j = Math.floor(v); u -= i; v -= j;
  const at = (a, b) => d[((((b % n) + n) % n) * n + (((a % n) + n) % n)) * 4 + ch] / 255;
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}

/** 两个镜头的机位（地面上的位置）：点精灵只在它们附近铺满。 */
const CAMS = [ridePoint(SHOT1.s, SHOT1.lat), { x: 657.5, z: -1591 }];
const NEAR_FULL = 2000, NEAR_END = 2700;

/**
 * 种树。forest：prepareForest 的返回值（densAt 与地形着色器读同一张密度图）；grids：按由细到粗排好的地形网格，
 * 用来取高度和坡向；groundY：画出来的地面高度；center / radius：只在这个圆里种。
 * 离机位 NEAR_FULL 米内按密度种满（林中约每 18 平方米一棵），到 NEAR_END 米渐稀；更远只种在朝镜头的坡面轮廓上
 * （视线贴着坡面掠过的地方，树冠会立在轮廓线上），其余交给地形着色器的树冠贴图。
 */
export function buildTrees(shared, lightUniforms, forest, grids, groundY, center, radius) {
  let seed = 9127;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const normalAt = (x, z) => {
    for (const p of grids) {
      const d = p.def, fx = (x - d.x0) / d.step, fz = (z - d.z0) / d.step;
      if (!(fx >= 1 && fz >= 1 && fx < p.nx - 2 && fz < p.nz - 2)) continue;
      const i = Math.round(fx), j = Math.round(fz), k = j * p.nx + i, H = p.hgt;
      const ddx = (H[k + 1] - H[k - 1]) / (2 * d.step), ddz = (H[k + p.nx] - H[k - p.nx]) / (2 * d.step), l = 1 / Math.sqrt(1 + ddx * ddx + ddz * ddz);
      return { y: H[k], nx: -ddx * l, ny: l, nz: -ddz * l };
    }
    return null;
  };
  const MAX = 700000, pos = new Float32Array(MAX * 3), dot = new Float32Array(MAX * 3);
  let n = 0;
  const CELL = 10;
  for (let z = center.z - radius; z < center.z + radius && n < MAX; z += CELL) {
    for (let x = center.x - radius; x < center.x + radius && n < MAX; x += CELL) {
      const dx = x - center.x, dz = z - center.z;
      if (dx * dx + dz * dz > radius * radius) continue;
      const cx = x + CELL / 2, cz = z + CELL / 2;
      const f = forest.densAt(cx, cz);
      if (f < 0.04) continue;
      // 离最近的机位多远；远处只留朝镜头的坡面轮廓
      let dc = 1e9, cam = CAMS[0];
      for (const q of CAMS) { const d = Math.hypot(cx - q.x, cz - q.z); if (d < dc) { dc = d; cam = q; } }
      let keep = 1 - smoothstep(NEAR_FULL, NEAR_END, dc);
      if (keep < 1) {
        const s = normalAt(cx, cz);
        if (s) {
          const vx = cx - cam.x, vy = s.y - 100, vz = cz - cam.z, vl = Math.hypot(vx, vy, vz);
          const graze = 1 - smoothstep(0.08, 0.22, Math.abs((vx * s.nx + vy * s.ny + vz * s.nz) / vl));
          keep = Math.max(keep, graze * 0.6);
        }
      }
      if (keep <= 0) continue;
      // 与地形着色器同一个密度：林色画到哪，树就种到哪。林中约每 18 平方米一棵，林缘稀、树冠小
      const size = forest.densAt(cx, cz, 1);
      let cnt = (Math.pow(f, 1.4) * 5.5 + rnd() * Math.min(1, f * 3)) * keep;
      while (cnt >= 1 && n < MAX) {
        cnt -= 1;
        const tx = x + rnd() * CELL, tz = z + rnd() * CELL;
        const d = (3.8 + 4.5 * size + 4.0 * rnd() * rnd() + 2.0 * rnd()) * (0.7 + 0.3 * Math.min(1, f * 1.4));
        pos[n * 3] = tx; pos[n * 3 + 1] = groundY(tx, tz) + d * 0.55; pos[n * 3 + 2] = tz;
        dot[n * 3] = d; dot[n * 3 + 1] = rnd(); dot[n * 3 + 2] = rnd();
        n++;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, n * 3), 3));
  geo.setAttribute('aDot', new THREE.BufferAttribute(dot.slice(0, n * 3), 3));
  const uViewH = { value: 857 };
  const mat = new THREE.ShaderMaterial({ uniforms: withShared(shared, { ...lightUniforms, uViewH }), vertexShader: TREE_VERT, fragmentShader: TREE_FRAG });
  const points = new THREE.Points(geo, mat);
  const vp = new THREE.Vector4();
  points.onBeforeRender = (renderer) => { renderer.getCurrentViewport(vp); uViewH.value = vp.w; };
  points.frustumCulled = false; points.matrixAutoUpdate = false; points.renderOrder = 5; points.name = 'trees';
  return { mesh: points, count: n, triangles: 0 };
}
