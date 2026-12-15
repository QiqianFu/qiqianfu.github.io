// 山上的雪。
// 地形着色器（terrain.js）把山坡的地表、岩石、林冠画好之后调用这里的 snowCover，由它决定哪里有雪、雪是什么样。
//
// 哪里有雪，载入时在 CPU 上烘焙成一张"雪图"（prepareSnow），用的都是着色器逐像素做不到的量：
//   雪线：基准 690 米，按 9 公里（一个个山块约两公里）与 1.1 公里两层噪声让每个山块各自上下浮动约两百米（有的山头整个在雪线以上，有的够不着）；
//   朝向：太阳在西北，背阴的东、东南坡雪线低一百多米，向阳坡高；
//   风：盛行风从西南来（各处偏转二三十度）。顺着上风方向看 40–400 米内比自己高多少（遮蔽度），
//       背风、有遮挡处雪线低、积得厚；迎风又凸出的山梁被吹秃；
//   凹凸：40 / 120 / 320 米三个尺度上比周围低多少，凹窝留雪、凸处少；雪线以下一两百米，只有一部分小凹窝里剩几块残雪；
//   坡度：太陡挂不住（约 50 度以上只剩薄雪和岩带），平缓的肩和台地上是整片的；
//   冲沟：从有雪的地方顺着最陡的下坡方向往下"流"，只流在沟里，每条沟能拖多长由噪声定（150–800 米），
//         所以有的沟只在顶上有一点，有的一条长雪沟拖到半山；沟口坡度变缓处堆开一小片（雪崩堆）。
// 三个通道：r 雪量，g 厚度（厚处整片、薄处斑驳露石），b 沟里拖下来的雪（着色器里让它顺坡成条）。
// 着色器只采样这张图一次（近 / 远两块的交界处两次），再用已有的噪声把下缘打碎成一块块；
// 网格范围之外的远山用一个同样思路的解析规则兜底（雪线噪声、朝向、沟），交界处渐变过去。
//
// 接口（terrain.js 依赖，不要改名）：
//   prepareSnow(shared, grids, groundY)  → { uniforms }   载入时调用一次；需要的贴图在这里烘焙好，放进 uniforms（最多两个采样器）
//   SNOW_GLSL                            → 声明自己的 uniform，并定义 snowCover(...)
import * as THREE from 'three';
import { smoothstep, clamp01 } from './noise.js';
import { SUN_DIR } from './world.js';

/** 雪线：基准高度（米）与两层噪声的起伏幅度、尺度。着色器里的兜底规则用同样的数。 */
const LINE = { base: 690, amp1: 230, scale1: 9000, mid1: 0.58, amp2: 90, scale2: 1100 };
/** 盛行风吹去的方向（从西南吹向东北）。 */
const WIND = { x: 0.707, z: -0.707 };

/** 求和面积表（(nx+1) × (nz+1)），之后任意方框的均值 O(1)。 */
function sat(src, nx, nz) {
  const W = nx + 1, S = new Float64Array(W * (nz + 1));
  for (let j = 0; j < nz; j++) {
    let row = 0;
    for (let i = 0; i < nx; i++) { row += src[j * nx + i]; S[(j + 1) * W + i + 1] = S[j * W + i + 1] + row; }
  }
  return S;
}
function boxMean(S, nx, nz, i, j, r) {
  const W = nx + 1;
  const i0 = i - r < 0 ? 0 : i - r, i1 = i + r + 1 > nx ? nx : i + r + 1;
  const j0 = j - r < 0 ? 0 : j - r, j1 = j + r + 1 > nz ? nz : j + r + 1;
  return (S[j1 * W + i1] - S[j0 * W + i1] - S[j1 * W + i0] + S[j0 * W + i0]) / ((i1 - i0) * (j1 - j0));
}
/** uNoise2 的一个通道，双线性取样（与着色器 texture2D(uNoise2, xz / scale + off) 对应）。 */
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

/** 一块网格上的雪。返回每格 [雪量, 厚度, 沟雪]（0..1）。 */
function bakeGrid(p, nA, nD) {
  const { nx, nz, hgt: H, info } = p, st = p.def.step, x0 = p.def.x0, z0 = p.def.z0, n = nx * nz;
  const SH = sat(H, nx, nz);
  const r1 = Math.max(1, Math.round(40 / st)), r2 = Math.round(120 / st), r3 = Math.round(320 / st);
  const snow = new Float32Array(n), depth = new Float32Array(n), chan = new Float32Array(n), hold = new Float32Array(n);
  const UP = [40, 100, 200, 400];
  const cand = new Uint32Array(n);
  let nc = 0;
  for (let j = 1, k0 = nx; j < nz - 1; j++, k0 += nx) {
    const z = z0 + j * st;
    for (let i = 1; i < nx - 1; i++) {
      const k = k0 + i, h = H[k], m = info[k * 3 + 1];
      if (h < 140 || m < 0.25) continue;
      const x = x0 + i * st;
      const ddx = (H[k + 1] - H[k - 1]) / (2 * st), ddz = (H[k + nx] - H[k - nx]) / (2 * st);
      const il = 1 / Math.sqrt(1 + ddx * ddx + ddz * ddz), s0 = 1 - il;
      const Nx = -ddx * il, Ny = il, Nz = -ddz * il;
      const K1 = (boxMean(SH, nx, nz, i, j, r1) - h) / (r1 * st), K2 = (boxMean(SH, nx, nz, i, j, r2) - h) / (r2 * st);
      chan[k] = smoothstep(0.01, 0.05, 0.6 * K1 + 0.4 * K2 - 0.03 * info[k * 3]);
      cand[nc++] = k;
      // 每个山块自己的雪线（先只算噪声部分：远低于它的格子不会有雪，只需要能接住沟里拖下来的雪）
      const m1 = (nA(x, z, LINE.scale1, 0.11) - LINE.mid1) * 2.5;
      let line = LINE.base + LINE.amp1 * (m1 < 0 ? m1 * 0.75 : m1) + LINE.amp2 * (nA(x, z, LINE.scale2, 0.53) - 0.5) * 2;
      if (h < line - 380) { hold[k] = 1 - smoothstep(0.24, 0.44, s0); continue; }
      // 凹凸：沟底、凹窝为正，山梁为负
      const K3 = (boxMean(SH, nx, nz, i, j, r3) - h) / (r3 * st);
      const conc = 0.5 * K1 + 0.3 * K2 + 0.2 * K3 - 0.04 * info[k * 3];
      const hollow = smoothstep(0.0, 0.08, conc), convex = smoothstep(0.0, 0.08, -conc);
      // 风：风向各处偏转一点；顺着上风方向看，周围比自己高多少（遮蔽度，正为背风、有遮挡）
      const ang = (nD(x, z, 3100, 0.71) - 0.5) * 1.0, ca = Math.cos(ang), sa = Math.sin(ang);
      const wx = WIND.x * ca - WIND.z * sa, wz = WIND.x * sa + WIND.z * ca;
      let sx = -1;
      for (const d of UP) {
        const ui = Math.round(i - wx * d / st), uj = Math.round(j - wz * d / st);
        const hu = (ui >= 0 && uj >= 0 && ui < nx && uj < nz) ? H[uj * nx + ui] : h;
        const t = (hu - h) / d;
        if (t > sx) sx = t;
      }
      const lee = smoothstep(0.0, 0.25, sx), exposed = smoothstep(0.0, -0.15, sx);
      // 朝向：照到的阳光（西北的太阳），背阴面雪线低
      const sun = Nx * SUN_DIR.x + Ny * SUN_DIR.y + Nz * SUN_DIR.z;
      const shade = smoothstep(0.55, 0.15, sun), sunny = smoothstep(0.62, 0.85, sun);
      // 雪线随朝向、风、凹凸上下移
      line += -70 * shade + 80 * sunny - 40 * lee + 80 * exposed * convex - 60 * hollow;
      const E = smoothstep(line - 70, line + 170, h);
      // 太陡挂不住；凹处略陡也挂得住
      const hd = 1 - smoothstep(0.24, 0.44, s0 - 0.08 * hollow);
      // 迎风又凸出的山梁被吹秃
      const scour = convex * exposed;
      // 残雪：雪线以下一两百米，背阴、背风的凹窝里还留着几块（所以雪线高的山块也不是一点雪都没有）
      const pock = smoothstep(0.02, 0.10, 0.7 * K1 + 0.3 * K2) * smoothstep(0.45, 0.7, nD(x, z, 420, 0.83));
      const resid = smoothstep(line - 200, line - 40, h) * pock * shade * (0.3 + 0.7 * lee) * smoothstep(0.65, 0.85, info[k * 3 + 2]) * 0.6;
      const local = Math.max(E, resid) * hd * (1 - 0.75 * scour) * smoothstep(0.25, 0.55, m);
      snow[k] = local; hold[k] = hd;
      depth[k] = clamp01(E * (1 - smoothstep(0.12, 0.40, s0)) * (0.5 + 0.5 * lee + 0.3 * hollow) * (1 - scour));
    }
  }
  // 冲沟里的雪顺着最陡的下坡方向往下拖，只拖在沟里；每条沟能拖多长由噪声定（150–800 米）
  // 按高度排序（0.25 米一档的计数排序），由高到低处理
  const B = 4, bmax = 1200 * B, cnt = new Uint32Array(bmax + 2);
  for (let q = 0; q < nc; q++) { const b = Math.min(bmax, (H[cand[q]] * B) | 0); cnt[b + 1]++; }
  for (let b = 1; b <= bmax + 1; b++) cnt[b] += cnt[b - 1];
  const keys = new Uint32Array(nc);
  for (let q = 0; q < nc; q++) { const k = cand[q], b = Math.min(bmax, (H[k] * B) | 0); keys[cnt[b]++] = k; }
  const run = new Float32Array(n);
  const NB = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1], ND = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];
  for (let q = keys.length - 1; q >= 0; q--) {
    const k = keys[q], h = H[k];
    const sup = Math.max(chan[k] > 0.3 ? snow[k] : 0, run[k]);
    if (sup < 0.05) continue;
    let best = -1, bd = 0, bs = 0;
    for (let a = 0; a < 8; a++) { const kk = k + NB[a], dh = (h - H[kk]) / ND[a]; if (dh > bs) { bs = dh; best = kk; bd = ND[a]; } }
    if (best < 0 || chan[best] < 0.3) continue;
    const i = k % nx, j = (k / nx) | 0, x = x0 + i * st, z = z0 + j * st;
    const len = 150 + 650 * smoothstep(0.42, 0.66, nD(x, z, 1300, 0.37));
    const v = sup - bd * st / len;
    if (v > run[best]) run[best] = v;
  }
  // 沟里的雪条只有一格宽，远看不到：向两侧各扩一两格（约 16–20 米），成为一条看得见的雪沟
  const rd = Math.max(1, Math.round(16 / st)), runW = new Float32Array(n);
  for (let q = 0; q < keys.length; q++) {
    const k = keys[q], v = run[k];
    if (v <= 0) continue;
    const i = k % nx, j = (k / nx) | 0;
    for (let b = -rd; b <= rd; b++) for (let a = -rd; a <= rd; a++) {
      const ii = i + a, jj = j + b;
      if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const kk = jj * nx + ii, w = v * (1 - 0.25 * (Math.abs(a) + Math.abs(b)) / rd);
      if (w > runW[kk]) runW[kk] = w;
    }
  }
  run.set(runW);
  // 沟口：拖下来的雪在坡度变缓处堆开一小片（雪崩堆）；最后平滑一次
  const S2 = sat(run, nx, nz), rc = Math.max(1, Math.round(24 / st));
  const comb = new Float32Array(n);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    if (snow[k] === 0 && run[k] === 0 && H[k] < 140) continue;
    const ddx = i > 0 && i < nx - 1 ? (H[k + 1] - H[k - 1]) / (2 * st) : 0, ddz = j > 0 && j < nz - 1 ? (H[k + nx] - H[k - nx]) / (2 * st) : 0;
    const s0 = 1 - 1 / Math.sqrt(1 + ddx * ddx + ddz * ddz);
    const fan = boxMean(S2, nx, nz, i, j, rc) * (1 - smoothstep(0.10, 0.30, s0)) * 1.6;
    const g = Math.max(run[k] * (0.55 + 0.45 * hold[k]), fan);
    comb[k] = Math.max(snow[k], g);
    run[k] = g;
  }
  const SC = sat(comb, nx, nz), SD = sat(depth, nx, nz);
  const out = new Uint8Array(n * 3);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    if (H[k] < 120) continue;
    const v = boxMean(SC, nx, nz, i, j, 1);
    if (v <= 0) continue;
    out[k * 3] = Math.round(255 * clamp01(v));
    out[k * 3 + 1] = Math.round(255 * clamp01(boxMean(SD, nx, nz, i, j, 1)));
    out[k * 3 + 2] = Math.round(255 * clamp01(run[k] * 1.3));
  }
  return out;
}

/**
 * 载入时为雪做准备（地形材质创建之前调用一次）。grids：由细到粗的地形网格（各带 hgt / info / nx / nz / def；
 * info 每个顶点三个数：粗侵蚀的沟(-1)..梁(+1)、山体程度、山体里的相对高度 0 山脚..1 山脊）；groundY：画出来的地面高度。
 */
export function prepareSnow(shared, grids, groundY) {
  const t0 = performance.now();
  const tex2 = shared.uNoise2.value;
  const nA = noiseChannel(tex2, 3), nD = noiseChannel(tex2, 0);
  const [pn, pf] = grids;
  const dn = bakeGrid(pn, nA, nD), df = bakeGrid(pf, nA, nD);
  // 拼图：近处（8 米格）在左，中间空 16 列（mipmap 不串色），中景（20 米格）在右
  const colF = pn.nx + 16, W = colF + pf.nx, Hh = Math.max(pn.nz, pf.nz);
  const data = new Uint8Array(W * Hh * 4);
  const put = (src, nx, nz, col) => {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const s = (j * nx + i) * 3, d = (j * W + col + i) * 4;
      data[d] = src[s]; data[d + 1] = src[s + 1]; data[d + 2] = src[s + 2]; data[d + 3] = 255;
    }
  };
  put(dn, pn.nx, pn.nz, 0); put(df, pf.nx, pf.nz, colF);
  const tex = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat, THREE.UnsignedByteType);
  // 带 mipmap：远处的山一个像素跨好几个纹素，没有 mipmap 时取样跳来跳去、缓存命中差，也会闪
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  const ms = performance.now() - t0;
  tex.userData.bakeMs = ms;
  console.log(`snow: map ${W}×${Hh}, baked in ${Math.round(ms)} ms`);
  return {
    uniforms: {
      uSnow: { value: tex },
      uSnowNear: { value: new THREE.Vector4(pn.def.x0, pn.def.z0, 1 / pn.def.step, 0) },
      uSnowFar: { value: new THREE.Vector4(pf.def.x0, pf.def.z0, 1 / pf.def.step, colF) },
      uSnowSize: { value: new THREE.Vector4(pn.nx, pn.nz, pf.nx, pf.nz) },
      uSnowInv: { value: new THREE.Vector2(1 / W, 1 / Hh) },
    },
    bakeMs: ms,
  };
}

/**
 * GLSL：雪。改 alb（和 N），返回这个像素上雪的多少 0..1。
 * P：世界坐标；c：山体里的相对高度（0 山脚 .. 1 山脊）；mtn：山体程度；slope：1 - 着色法线的 y；
 * gul：冲沟的程度（0..1，沟里为 1）；fo：林冠覆盖率（有林的地方不积雪）；nA / nB / nC：地形在 900 / 97 / 11 米尺度的噪声。
 */
export const SNOW_GLSL = /* glsl */`
uniform sampler2D uSnow;    // r: how much snow, g: how deep (solid .. patchy), b: snow carried down a gully
uniform vec4 uSnowNear;     // fine grid: x0, z0, 1 / step, first column in the atlas
uniform vec4 uSnowFar;      // coarse grid: the same
uniform vec4 uSnowSize;     // fine nx, nz, coarse nx, nz
uniform vec2 uSnowInv;      // 1 / atlas width, 1 / atlas height
// the baked snow where the grids reach; .a says how much of it is the map (the rest is the fallback rule)
vec4 snowMap(vec2 xz) {
  vec2 gn = (xz - uSnowNear.xy) * uSnowNear.z;
  float en = min(min(gn.x, uSnowSize.x - 1.0 - gn.x), min(gn.y, uSnowSize.y - 1.0 - gn.y));
  float wn = smoothstep(4.0, 40.0, en);
  vec4 v = vec4(0.0);
  if (wn < 1.0) {
    vec2 gf = (xz - uSnowFar.xy) * uSnowFar.z;
    float ef = min(min(gf.x, uSnowSize.z - 1.0 - gf.x), min(gf.y, uSnowSize.w - 1.0 - gf.y));
    float wf = smoothstep(1.0, 12.0, ef);
    if (wf > 0.0) v = vec4(texture2D(uSnow, (gf + vec2(uSnowFar.w + 0.5, 0.5)) * uSnowInv).rgb, 1.0) * wf;
  }
  if (wn > 0.0) v = mix(v, vec4(texture2D(uSnow, (gn + vec2(uSnowNear.w + 0.5, 0.5)) * uSnowInv).rgb, 1.0), wn);
  return v;
}
float snowCover(inout vec3 alb, inout vec3 N, vec3 P, float c, float mtn, float slope, float gul, float fo, float nA, float nB, float nC) {
  if (mtn < 0.2 || P.y < 140.0 || fo > 0.98) return 0.0;
  vec4 sm = snowMap(P.xz);
  if (sm.a < 1.0) {
    // beyond the grids: the same idea in a few lines (a snow line that wanders per massif, shaded faces and gullies lower)
    float m1 = (groundNoise(P.xz / ${LINE.scale1.toFixed(1)} + 0.11, ${LINE.scale1.toFixed(1)}).a - ${LINE.mid1.toFixed(2)}) * 2.5;
    float ln = ${LINE.base.toFixed(1)} + ${LINE.amp1.toFixed(1)} * (m1 < 0.0 ? m1 * 0.75 : m1) + ${LINE.amp2.toFixed(1)} * (nA * 2.0 - 1.0);
    float sun = dot(N, uSunDir);
    ln += -70.0 * smoothstep(0.55, 0.15, sun) + 80.0 * smoothstep(0.62, 0.85, sun) - 80.0 * gul;
    float a = smoothstep(ln - 70.0, ln + 170.0, P.y) * (1.0 - smoothstep(0.24, 0.44, slope)) * smoothstep(0.25, 0.55, mtn);
    sm = mix(vec4(a, a * 0.6, gul * a, 0.0), sm, sm.a);
  }
  if (sm.r < 0.01) return 0.0;
  // ragged lower edge in patches; thin snow breaks up more and lets the rock through
  float brk = nB * 0.45 + nC * 0.35 + groundNoise(P.xz / 31.0 + 0.27, 31.0).g * 0.20;
  float s = smoothstep(0.28, 0.62, sm.r + (brk - 0.5) * mix(1.3, 0.5, sm.g));
  // streaks down the gullies follow the slope: a little finer noise across them
  s = max(s, smoothstep(0.15, 0.45, sm.b + (nC - 0.5) * 0.5));
  // steep rock bands stand out of the snow (the shading normal has the ledges); deep snow buries more of them
  s *= 1.0 - smoothstep(0.38, 0.62, slope) * (1.0 - 0.5 * sm.g);
  s = clamp(s * (1.0 - fo), 0.0, 1.0);
  // thin snow is grey with the ground showing through; deep snow is white, faintly blue
  vec3 col = mix(vec3(0.70, 0.72, 0.75), vec3(0.86, 0.89, 0.94), sm.g);
  alb = mix(alb, col, s * mix(0.75, 1.0, sm.g));
  return s;
}
`;
