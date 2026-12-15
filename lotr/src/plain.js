// 白城周围的平原：地表的颜色变化（草色的深浅、成片的过渡、干河滩、通向城门的路）。
// 地形着色器（terrain.js）算完枯草的底色之后调用这里的 plainCover，由它决定平原上最终是什么颜色。
// 这一带离镜头一两公里以上，没有草的几何体：看到的全部来自这里。
//
// 做法：载入时在 CPU 上烘焙两张贴图，着色器里只采样、混合，不再逐像素堆噪声。
//   1. 平原地表图（1024²，RGBA，覆盖以坡顶—白城为中心的 4.8 公里见方，约 4.7 米一个纹素）：
//      四个通道是四种地表的权重——R 橄榄绿 / 褐绿的草地，G 深黄、赭黄的草甸，B 浅色的裸地（干河滩、碎石扇、路），
//      A 压暗（湿地、城墙脚下、踩秃的地、山脚）。权重由 heightAt 推出的低洼度、汇水量（D8 流向累积）、
//      山体程度、到城门和大路的距离，加上成片的噪声决定；边界在纹素尺度上用细噪声打碎。
//   2. 草丛纹理（256²，可平铺，24 米一个周期）：草丛的明暗颗粒和顺风的条纹，再带一份坡度（给法线一点起伏），
//      给中、远距离的地面加质感。均值为 1，远处靠 mipmap 自然淡掉。
// 骑手脚下那块细网格（NEAR1）、坡顶以北（第二个镜头）和第一个镜头看得见的西侧，权重全是 0：那里保持原样。
//
// 接口（terrain.js 依赖，不要改名）：
//   preparePlain(shared)  → { uniforms }   载入时调用一次；需要的贴图在这里烘焙好，放进 uniforms（最多两个采样器）
//   PLAIN_GLSL            → 声明自己的 uniform，并定义 plainCover(...)
import * as THREE from 'three';
import { heightAt, CITY, CITY_DIR, HILL, RIDE_DIR, WATER_Y } from './world.js';
import { RELIEF } from './relief.js';
import { fbm, rng, smoothstep, clamp01 } from './noise.js';

/** 地表图覆盖的范围（世界 x、z 的起点和边长，米）与分辨率。 */
const RECT = { x0: -2200, z0: -2000, size: 4800 };
const MAP_N = 1024;
/** 粗格子：问 heightAt 的间距（米）。细节由细噪声补。 */
const CG = 24, CN = RECT.size / CG + 1;
/** 草丛纹理：边长（纹素）与一个周期在地面上的长度（米）。 */
const TUFT_N = 256, TUFT_M = 24;
/** 平原上（坡脚以外）橄榄绿草地大约占的比例。 */
const OLIVE_Q = 0.6;
/** 骑手脚下那块细网格（terrain.js 的 NEAR1）：中心在坡顶往前 60 米，半边长 270 米。这里的地表一点不动。 */
const N1 = { x: HILL.x + RIDE_DIR.x * 60, z: HILL.z + RIDE_DIR.z * 60, r: 270 };
/** 草叶几何铺到坡顶往前 240 米（ground.js 的 S1 − CREST_S），草丛纹理从这之后淡入。 */
const DETAIL_A0 = 220, DETAIL_A1 = 340;
/** 风向（与 ground.js 草叶的风一致），草丛纹理的条纹顺着它。 */
const WIND = (() => { const l = Math.hypot(-0.8, 0.6); return { x: -0.8 / l, z: 0.6 / l }; })();

// ---------------------------------------------------------------- 小工具
/** 可分离的盒式模糊（半径 r 个格子），原地写回 src。 */
function boxBlur(src, n, r, passes) {
  const tmp = new Float32Array(n * n);
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[j * n + Math.min(n - 1, Math.max(0, i))];
      for (let i = 0; i < n; i++) {
        tmp[j * n + i] = s / (2 * r + 1);
        s += src[j * n + Math.min(n - 1, i + r + 1)] - src[j * n + Math.max(0, i - r)];
      }
    }
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = -r; j <= r; j++) s += tmp[Math.min(n - 1, Math.max(0, j)) * n + i];
      for (let j = 0; j < n; j++) {
        src[j * n + i] = s / (2 * r + 1);
        s += tmp[Math.min(n - 1, j + r + 1) * n + i] - tmp[Math.max(0, j - r) * n + i];
      }
    }
  }
  return src;
}

/** 便宜的格子值噪声（256×256 的随机表，平滑插值），约 0..1；period 给了就按它回绕（可平铺）。 */
function makeLattice(seed) {
  const r = rng(seed), T = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) T[i] = r();
  return (x, z, px = 256, pz = px) => {
    const xi = Math.floor(x), zi = Math.floor(z);
    let fx = x - xi, fz = z - zi;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    const x0 = ((xi % px) + px) % px, z0 = ((zi % pz) + pz) % pz;
    const x1 = (x0 + 1) % px, z1 = (z0 + 1) % pz;
    const a = T[z0 * 256 + x0], b = T[z0 * 256 + x1], c = T[z1 * 256 + x0], d = T[z1 * 256 + x1];
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  };
}

/** 地表图用的快速格子值噪声：256×256 随机表，按 256 回绕。 */
function latticeTable(seed) { const r = rng(seed), T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = r(); return T; }
function lat(T, x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  let fx = x - xi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const x0 = xi & 255, z0 = zi & 255, x1 = (x0 + 1) & 255, z1 = (z0 + 1) & 255;
  const a = T[(z0 << 8) | x0], b = T[(z0 << 8) | x1], c = T[(z1 << 8) | x0], d = T[(z1 << 8) | x1];
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

// ---------------------------------------------------------------- 平原地表图
/**
 * 烘焙平原地表图。返回 RGBA 字节（MAP_N × MAP_N）：R 橄榄绿草地，G 深黄草甸，B 浅色裸地，A 压暗。
 * 纯函数，不碰显卡（node 里也能跑，方便看图）。
 */
export function bakePlainMap() {
  // 1. 粗格子：高度、山体程度
  const n = CN, H = new Float32Array(n * n), M = new Float32Array(n * n);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    H[k] = heightAt(RECT.x0 + i * CG, RECT.z0 + j * CG, 0);
    M[k] = RELIEF.rock;
  }
  // 2. 低洼度：周围约 250 米的平均高度减去这里的高度（正 = 洼地、汇水处；负 = 隆起、排水好）
  const low = boxBlur(Float32Array.from(H), n, 6, 3);
  for (let k = 0; k < n * n; k++) low[k] -= H[k];
  // 3. 汇水量：D8 流向，从高往低把每格的面积传给最陡的下游邻格
  const order = new Uint32Array(n * n).map((_, k) => k).sort((a, b) => H[b] - H[a]);
  const acc = new Float32Array(n * n).fill(1);
  for (const k of order) {
    const i = k % n, j = (k / n) | 0;
    let best = -1, bd = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
      const kk = jj * n + ii, d = (H[k] - H[kk]) / (di && dj ? 1.414 : 1);
      if (d > bd) { bd = d; best = kk; }
    }
    if (best >= 0) acc[best] += acc[k];
  }
  // 汇水线：平原上较大的流路两侧更湿、更绿（展宽到几十米）；山脚冲沟出口的碎石扇
  const wet = new Float32Array(n * n), fan = new Float32Array(n * n);
  for (let k = 0; k < n * n; k++) {
    const la = Math.log2(acc[k]), m = M[k];
    wet[k] = smoothstep(5, 10, la) * (1 - smoothstep(0.25, 0.5, m));
    fan[k] = smoothstep(7.5, 11, la) * smoothstep(0.02, 0.12, m) * (1 - smoothstep(0.3, 0.55, m));
  }
  boxBlur(wet, n, 2, 2); boxBlur(fan, n, 3, 2);
  for (let k = 0; k < n * n; k++) { wet[k] = clamp01(wet[k] * 2.2); fan[k] = clamp01(fan[k] * 3.0); }
  // 4. 成片的噪声（粗格子上算 fbm，顺着骑行方向——也就是从坡顶看过去的视线方向——拉长约 1.8 倍），
  //    以及不需要细分辨率的那部分权重，交错存成每个粗格点 8 个数，逐纹素只做一次双线性
  const F = new Float32Array(n * n * 8), T1 = latticeTable(9101), T2 = latticeTable(9202);
  const hist = new Uint32Array(256);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const hx = RECT.x0 + i * CG - HILL.x, hz = RECT.z0 + j * CG - HILL.z;
    const a = hx * RIDE_DIR.x + hz * RIDE_DIR.z, c = -hx * RIDE_DIR.z + hz * RIDE_DIR.x;
    const pP = fbm(a / 1500 + 3.3, c / 830 - 1.9, 4), pP2 = fbm(a / 700 - 7.1, c / 420 + 4.4, 3);
    const m = M[k], lw = low[k], wt = wet[k];
    const plainF = 1 - smoothstep(0.25, 0.7, m);
    const footF = smoothstep(0.0, 0.1, m) * (1 - smoothstep(0.35, 0.7, m));
    const lowN = Math.max(-1, Math.min(1, lw / 1.2)) + (15 - H[k]) / 14;   // 洼地 + 整体偏低的平原
    const score = 0.62 * pP + 0.30 * pP2 + 0.13 * lowN + 0.22 * wt + 0.15 * footF - 0.10 * smoothstep(0, -1.0, lw) + 0.20 * smoothstep(700, 1600, a);   // 越靠近城、越低越绿
    const o = k * 8;
    F[o] = score; F[o + 1] = pP2; F[o + 2] = smoothstep(0, -1.2, lw); F[o + 3] = footF;
    F[o + 4] = plainF; F[o + 5] = fan[k]; F[o + 6] = clamp01(0.25 + 0.6 * wt + 0.3 * Math.max(0, lowN));
    F[o + 7] = lat(T1, (RECT.x0 + i * CG) / 70, (RECT.z0 + j * CG) / 70);   // 约 70 米的细噪声，粗格子上取样就够
    if (a > 700 && plainF > 0.9 && i > 8 && j > 8 && i < n - 9 && j < n - 9) hist[Math.max(0, Math.min(255, Math.round(score * 255)))]++;
  }
  // 绿草占平原的比例按分位数定（不随噪声的具体取值漂移）：约四成
  let tot = 0; for (let b = 0; b < 256; b++) tot += hist[b];
  let cum = 0, th = 0.6;
  for (let b = 0; b < 256; b++) { cum += hist[b]; if (cum >= tot * OLIVE_Q) { th = b / 255; break; } }

  // 5. 逐纹素：插值粗场 + 细噪声打碎边界，算出四个权重
  const out = new Uint8Array(MAP_N * MAP_N * 4), tx = RECT.size / MAP_N;
  const nx0 = N1.x - N1.r, nx1 = N1.x + N1.r, nz0 = N1.z - N1.r, nz1 = N1.z + N1.r;
  const gx0 = CITY.x + CITY_DIR.x * CITY.radius, gz0 = CITY.z + CITY_DIR.z * CITY.radius;
  const RX = RIDE_DIR.x, RZ = RIDE_DIR.z, DX = CITY_DIR.x, DZ = CITY_DIR.z;
  const ss = (e0, e1, v) => { let t = (v - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  for (let j = 0, q = 0; j < MAP_N; j++) {
    const z = RECT.z0 + (j + 0.5) * tx;
    const fz = (z - RECT.z0) / CG, cj = Math.min(n - 2, fz | 0), v = fz - cj;
    for (let i = 0; i < MAP_N; i++, q += 4) {
      const x = RECT.x0 + (i + 0.5) * tx;
      // 坡顶为原点的坐标：a 沿骑行方向（朝白城），c 向西（靠山一侧）
      const hx = x - HILL.x, hz = z - HILL.z;
      const a = hx * RX + hz * RZ, c = -hx * RZ + hz * RX;
      // 粗场的双线性（8 个交错的数）
      const fx = (x - RECT.x0) / CG, ci = Math.min(n - 2, fx | 0), u = fx - ci;
      const k00 = (cj * n + ci) * 8, k10 = k00 + 8, k01 = k00 + n * 8, k11 = k01 + 8;
      const w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v;
      const f1 = F[k00 + 7] * w00 + F[k10 + 7] * w10 + F[k01 + 7] * w01 + F[k11 + 7] * w11;

      // ---- 不动的地方：NEAR1 那块、坡顶以北、第一个镜头看得见的西侧，以及贴图的边
      const bx = Math.max(nx0 - x, 0, x - nx1), bz = Math.max(nz0 - z, 0, z - nz1), fm = f1 - 0.5;
      let mask = ss(10, 200, Math.sqrt(bx * bx + bz * bz) + fm * 80);
      if (mask > 0) mask *= ss(140, 420, a + fm * 110);
      if (mask > 0) mask *= 1 - (1 - ss(150, 500, a)) * ss(400, 800, c);
      const edge = Math.min(x - RECT.x0, RECT.x0 + RECT.size - x, z - RECT.z0, RECT.z0 + RECT.size - z);
      if (mask > 0) mask *= ss(30, 380, edge + fm * 110);
      // 山体上（terrain.js 会盖上山坡的地表）不必算
      const plainF = F[k00 + 4] * w00 + F[k10 + 4] * w10 + F[k01 + 4] * w01 + F[k11 + 4] * w11;
      const footF = F[k00 + 3] * w00 + F[k10 + 3] * w10 + F[k01 + 3] * w01 + F[k11 + 3] * w11;
      if (mask <= 0 || plainF + footF < 0.004) { out[q] = out[q + 1] = out[q + 2] = out[q + 3] = 0; continue; }
      const f2 = lat(T2, x / 19 + 0.5, z / 19 + 0.5), f3 = lat(T1, x / 7.5 + 31.7, z / 7.5 - 12.3);
      const fine = f1 * 0.5 + f2 * 0.32 + f3 * 0.18 - 0.5;   // 约 −0.4..0.4

      const S = F[k00] * w00 + F[k10] * w10 + F[k01] * w01 + F[k11] * w11;
      const pP2 = F[k00 + 1] * w00 + F[k10 + 1] * w10 + F[k01 + 1] * w01 + F[k11 + 1] * w11;
      const rise = F[k00 + 2] * w00 + F[k10 + 2] * w10 + F[k01 + 2] * w01 + F[k11 + 2] * w11;
      const fn = F[k00 + 5] * w00 + F[k10 + 5] * w10 + F[k01 + 5] * w01 + F[k11 + 5] * w11;
      const dk = F[k00 + 6] * w00 + F[k10 + 6] * w10 + F[k01 + 6] * w01 + F[k11 + 6] * w11;
      const descent = ss(260, 900, a);   // 从坡上到坡脚

      // ---- 干河滩：一条从西边山脚流出、横穿坡顶与白城之间、向东去大河的季节性河道（视线方向上横着的一条浅带）
      let wash = 0, washBank = 0;
      if (a > 700 && a < 1500 && c > -1800) {
        const s1 = c * 0.0019 + 0.7, s2 = c * 0.0063 + 2.0;
        const aw = 1080 + 110 * Math.sin(s1) + 45 * Math.sin(s2);
        const sl = 0.209 * Math.cos(s1) + 0.2835 * Math.cos(s2);
        const dw = Math.abs(a - aw) / Math.sqrt(1 + sl * sl);
        // 河床宽 20–60 米，边缘参差；床里是碎石和长了草的沙洲交错（辫状），两岸一百来米更绿更暗
        const reach = lat(T2, c / 260 + 77.7, 13.1);
        const bedW = 12 + 50 * reach + fine * 30, side = ss(-1700, -1200, c), dj = dw + (f2 - 0.5) * bedW * 1.1;
        const gravel = ss(0.42, 0.62, f3 * 0.6 + f2 * 0.4 + (1 - dj / bedW) * 0.3);
        // 顺着河道一段段地变：有的河段满是碎石，有的长满了草、几乎看不出河床
        wash = (1 - ss(bedW * 0.5, bedW, dj)) * (0.25 + 0.75 * gravel) * ss(0.15, 0.55, reach) * side;
        washBank = (1 - ss(bedW * 0.8, bedW + 110 + 100 * f1, dw)) * side;
      }
      // ---- 通向城门的大路（与着色器里那条解析的路同一条线）：两侧被踩得发暗发秃；城门前一大片秃地；城墙脚下更暗
      const cx = x - CITY.x, cz = z - CITY.z, cr = Math.sqrt(cx * cx + cz * cz);
      const xl = cx * DX + cz * DZ, zl = -cx * DZ + cz * DX;
      let roadSide = 0, apron = 0, wallFoot = 0;
      if (xl > 290 && Math.abs(zl) < 200) roadSide = (1 - ss(10, 55 + 30 * f1, Math.abs(zl + Math.sin((xl - CITY.radius) * 0.0016) * 60))) * ss(290, 330, xl) * (1 - ss(4200, 5200, xl));
      if (cr < 720) {
        const gx = x - gx0, gz = z - gz0;
        apron = (1 - ss(120, 300, Math.sqrt(gx * gx + gz * gz) + fine * 120)) * ss(250, 320, cr);
        wallFoot = (1 - ss(330, 600, cr + fine * 260)) * ss(280, 310, cr);
      }
      // ---- 坡脚一条踩出来的小路：从大路岔出来，绕过坡脚往西去
      let track = 0;
      if (a > 500 && a < 780 && c > -650 && c < 1100) {
        const at = 640 + 70 * Math.sin(c * 0.0023 - 0.4) + 25 * Math.sin(c * 0.009);
        track = (1 - ss(2.5, 6.5, Math.abs(a - at))) * ss(-650, -250, c) * (1 - ss(700, 1100, c)) * (0.6 + 0.4 * ss(0.3, 0.55, f2));
      }

      // ---- 橄榄绿 / 褐绿的草地：洼地、汇水线、山脚、河岸、城墙脚下；隆起的地方让给黄草
      const score = S + 0.35 * washBank + 0.16 * wallFoot + 0.22 * fine;
      let olive = ss(th - 0.03, th + 0.05, score) * ss(420, 900, a + fine * 200);
      olive = Math.max(olive, footF * 0.55 * ss(0.4, 0.6, pP2 + fine * 0.5));
      olive *= plainF + footF * 0.6;
      // ---- 深黄、赭黄的草甸：坡上往坡下越来越深；平原上是黄的主调（绿的地方被盖住）；隆起处留一些金黄
      const ochre = (0.30 + 0.70 * descent) * (0.62 + 0.38 * ss(0.30, 0.65, pP2 + fine * 0.6)) * (1 - 0.35 * rise * (1 - descent * 0.5));
      // ---- 浅色裸地：干河滩、碎石扇、小路、城门前的秃地
      const fanW = fn * (0.5 + 0.5 * ss(0.35, 0.6, f2 + f1 * 0.4));
      const pale = Math.max(wash * 0.95, fanW * 0.75, track * 0.45, apron * 0.35);
      // ---- 压暗：湿的深绿（河岸、汇水线、洼地）、城墙脚下、路边、山脚
      const dark = Math.max(
        olive * Math.min(1, dk + 0.6 * washBank) * (0.75 + 0.5 * f2),
        wallFoot * 0.7, roadSide * 0.55, apron * 0.5, footF * 0.35,
      );

      out[q] = 255 * clamp01(olive * mask);
      out[q + 1] = 255 * clamp01(ochre * mask);
      out[q + 2] = 255 * clamp01(pale * mask);
      out[q + 3] = 255 * clamp01(dark * mask);
    }
  }
  return out;
}

// ---------------------------------------------------------------- 草丛纹理
/**
 * 可平铺的草丛纹理：R 草丛的明暗颗粒（0.5 为均值），G 顺风的条纹，B、A 草丛"高度"的坡度（0.5 为 0），给法线用。
 * u 轴顺着风向。
 */
export function bakeTuft() {
  const S = TUFT_N, out = new Uint8Array(S * S * 4), hgt = new Float32Array(S * S);
  const v = makeLattice(4401), w = makeLattice(4402);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    // 草丛：约 1 米一丛（256 纹素 / 24 米，约 10 纹素一米），丛间发暗；周期必须整除 256 才能平铺
    const clump = v(i / 8, j / 8, S / 8) * 0.6 + v(i / 4 + 50, j / 4 + 50, S / 4) * 0.4;
    // 几米一片的疏密（远处 mipmap 之后还剩下的那一层）
    const patchy = w(i / 32, j / 32, S / 32) * 0.7 + w(i / 16 + 9, j / 16 + 9, S / 16) * 0.3;
    hgt[j * S + i] = smoothstep(0.35, 0.75, clump) * (0.35 + 0.65 * smoothstep(0.25, 0.75, patchy));
  }
  let mean = 0; for (let k = 0; k < S * S; k++) mean += hgt[k];
  mean /= S * S;   // 明暗以均值为中心：远处 mipmap 平均掉之后不改变底色
  for (let j = 0, q = 0; j < S; j++) for (let i = 0; i < S; i++, q += 4) {
    const k = j * S + i, h = hgt[k];
    // 条纹：顺风拉长（u 方向 16 纹素、v 方向 2 纹素一个格），被风压倒的草顺着一个方向反光
    const streak = w(i / 16 + 7, j / 2 + 3, S / 16, S / 2);
    const gx = hgt[j * S + ((i + 1) % S)] - hgt[j * S + ((i + S - 1) % S)];
    const gz = hgt[((j + 1) % S) * S + i] - hgt[((j + S - 1) % S) * S + i];
    out[q] = 255 * clamp01(0.5 + (h - mean) * 1.0);
    out[q + 1] = 255 * clamp01(streak);
    out[q + 2] = 255 * clamp01(0.5 + gx * 1.5);
    out[q + 3] = 255 * clamp01(0.5 + gz * 1.5);
  }
  return out;
}

function dataTex(data, size, aniso) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = aniso; tex.needsUpdate = true;
  return tex;
}

/** 载入时准备平原要用的贴图等。返回的 uniforms 会并入地形材质。 */
export function preparePlain(shared) {
  const t0 = performance.now();
  const map = dataTex(bakePlainMap(), MAP_N, 8);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const tuft = dataTex(bakeTuft(), TUFT_N, 8);
  tuft.wrapS = tuft.wrapT = THREE.RepeatWrapping;
  console.log(`plain: ground map ${MAP_N}² + tuft ${TUFT_N}² baked in ${Math.round(performance.now() - t0)} ms`);
  return {
    uniforms: {
      uPlainMap: { value: map },
      uPlainTuft: { value: tuft },
      uPlainRect: { value: new THREE.Vector4(RECT.x0, RECT.z0, 1 / RECT.size, 1 / RECT.size) },
      uPlainFrame: { value: new THREE.Vector4(HILL.x, HILL.z, RIDE_DIR.x, RIDE_DIR.z) },
      // 坡顶那道坎下面的平原高度（heightAt 里坡顶加的两项是 62 米的缓坡和 HILL.h 的坎，在坡顶处都取满）：
      // 着色器用它粗算"视线是否被坡顶挡住"
      uPlainCrestY: { value: heightAt(HILL.x, HILL.z, 0) - 62 - HILL.h },
    },
  };
}

/**
 * GLSL：平原的地表。
 * grass：terrain.js 算好的枯草底色（进、出）；N：着色用的法线（进、出，可以加一点起伏）；
 * P：世界坐标；dist：到镜头的距离；foot：这个像素在地面上约几米宽；mtn：山体程度（0 平原 .. 1 山）。
 * 可用的全局量：uCityPlace（城心 x, z，岩脊方向 x, z）、uNoise2、uNoise3、uTime。
 * 两次贴图采样：地表图一次（四种地表的权重），草丛纹理一次。
 */
export const PLAIN_GLSL = /* glsl */`
uniform sampler2D uPlainMap;    // r olive grass, g deep ochre meadow, b pale bare ground, a darkening
uniform sampler2D uPlainTuft;   // r tussock light/dark, g wind streaks, b a slope of the tussock relief
uniform vec4 uPlainRect;        // x0, z0, 1 / size x, 1 / size z of the ground map
uniform vec4 uPlainFrame;       // crest x, z, ride direction x, z
uniform float uPlainCrestY;     // the plain under the crest (its height without the crest's own rise)

void plainCover(inout vec3 grass, inout vec3 N, vec3 P, float dist, float foot, float mtn) {
  vec2 cl = P.xz - uCityPlace.xy;
  float xl = dot(cl, uCityPlace.zw), zl = dot(cl, vec2(-uCityPlace.w, uCityPlace.z));
  float plain = (1.0 - smoothstep(22.0, 55.0, P.y)) * smoothstep(1.0, 4.5, P.y - ${WATER_Y.toFixed(1)});
  float roadD = abs(zl + sin((xl - ${CITY.radius.toFixed(1)}) * 0.0016) * 60.0);
  vec2 rel = P.xz - uPlainFrame.xy;
  float a = dot(rel, uPlainFrame.zw);                         // along the ride, from the crest toward the city
  float onPlain = 1.0 - smoothstep(0.30, 0.75, mtn);
  vec2 uv = (P.xz - uPlainRect.xy) * uPlainRect.zw;
  // seen from behind the crest (the second shot, the climb), the plain is hidden by it; but the terrain writes its own depth,
  // so hidden fragments are shaded all the same: skip them when the line of sight passes below the crest
  vec2 rc = cameraPosition.xz - uPlainFrame.xy;
  float ac = dot(rc, uPlainFrame.zw);
  bool hidden = false;
  if (ac < 0.0 && a > 0.0) {
    float k = -ac / (a - ac);
    float cc = mix(dot(rc, vec2(-uPlainFrame.w, uPlainFrame.z)), dot(rel, vec2(-uPlainFrame.w, uPlainFrame.z)), k);
    float crest = uPlainCrestY + ${(62).toFixed(1)} * exp(-0.5 * cc * cc / ${(900 * 900).toFixed(1)}) + ${HILL.h.toFixed(1)} * exp(-0.5 * cc * cc / ${(420 * 420).toFixed(1)});
    hidden = mix(cameraPosition.y, P.y, k) < crest - 8.0;
  }
  if (hidden || onPlain <= 0.0 || a < ${DETAIL_A0.toFixed(1)} || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) {
    // outside the baked plain (and outside the map: the far plain, where tussock grain would be filtered away anyway): only the old road, as it was
    float road = (1.0 - smoothstep(5.0, 12.0, roadD)) * step(600.0, xl) * (1.0 - smoothstep(4200.0, 5200.0, xl)) * plain;
    grass = mix(grass, vec3(0.40, 0.35, 0.26), road * 0.75);
    return;
  }
  // Use derivatives from before the coverage test, also along the grassland boundary.
  vec2 dPx = dpX.xz, dPy = dpY.xz;
  float lum = dot(grass, vec3(0.30, 0.59, 0.11)) * 2.4;      // the terrain's own straw variation, carried into the new colours

  // the ground map: four kinds of ground
  vec4 w = textureGrad(uPlainMap, uv, dPx * uPlainRect.zw, dPy * uPlainRect.zw) * onPlain;
  vec3 ochre = vec3(0.400, 0.285, 0.115) * lum;
  vec3 olive = mix(vec3(0.225, 0.200, 0.092), vec3(0.170, 0.160, 0.078), w.a) * lum;
  vec3 pale  = vec3(0.480, 0.440, 0.350) * mix(1.0, lum, 0.5);
  grass = mix(grass, ochre, w.g);
  grass = mix(grass, olive, w.r);
  grass = mix(grass, pale, w.b);
  grass *= 1.0 - 0.42 * w.a;

  // the road, all the way to the gate
  float road = (1.0 - smoothstep(4.0, 10.0, roadD)) * smoothstep(290.0, 330.0, xl) * (1.0 - smoothstep(4200.0, 5200.0, xl)) * plain;
  grass = mix(grass, vec3(0.400, 0.360, 0.280) * mix(1.0, lum, 0.5), road * 0.55);

  // tussock grain and wind streaks, from where the grass blades end; away from the first shot's side of the crest
  float c = dot(rel, vec2(-uPlainFrame.w, uPlainFrame.z));    // across the ride, + is west
  // (beyond ~2 km the grain is below a pixel even across the line of sight: not sampled at all)
  float dm = smoothstep(${DETAIL_A0.toFixed(1)}, ${DETAIL_A1.toFixed(1)}, a) * (1.0 - (1.0 - smoothstep(150.0, 500.0, a)) * smoothstep(400.0, 800.0, c)) * onPlain * (1.0 - smoothstep(1500.0, 2200.0, dist));
  if (dm <= 0.0) return;
  const vec2 wd = vec2(${WIND.x.toFixed(4)}, ${WIND.z.toFixed(4)});
  const mat2 rot = mat2(wd.x, -wd.y, wd.y, wd.x) / ${TUFT_M.toFixed(1)};   // world xz -> (along the wind, across it), in tiles
  vec4 t = textureGrad(uPlainTuft, rot * P.xz, rot * dPx, rot * dPy);
  grass *= 1.0 + ((t.r - 0.5) * 0.70 + (t.g - 0.5) * 0.30) * dm;
  vec2 tg = (t.ba - 0.5) * 0.8 * dm;
  N = normalize(N - vec3(tg.x * wd.x - tg.y * wd.y, 0.0, tg.x * wd.y + tg.y * wd.x));
}
`;
