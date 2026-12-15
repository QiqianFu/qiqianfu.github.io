// 大地形：平原、西侧的山脉、白城背后的主峰与山肩、东边的大河。
// 只回答"这里的自然地面有多高"；骑手那个山头、白城脚下的推平、近处的小起伏在 world.js 里另加。
//
// 山不高（主峰约 880 米，西边山脉的脊线 450–760 米，比白塔高一半左右），但离得近、坡陡、多岩。
// 先沿一条主脊线（在骑行路线以西约 2.5 公里由北向南，折向白城背后约 1.2 公里处的主峰，再向东南绕去）
// 搭出山体的大形——脊线处陡、山脚处缓；再在上面做一遍"解析侵蚀"：
// 沿着坡向的下坡方向铺一组组余弦条纹，每一层更细的条纹都顺着上一层刻出的新坡向走，
// 于是冲沟一级级分叉、沟与沟之间留下锋利的山梁（思路来自 Fewes / clayjohn 的侵蚀噪声）。
// 冲沟 / 山梁、离本地脊线有多近，这些信息顺带留给地形材质与树：山腰长林子，陡处露岩，脊线附近的沟里有雪。
import { fbm, fbmEroded, ridged, noised, N, smoothstep, clamp01, mix } from './noise.js';
import { CITY, CITY_DIR, HILL } from './layout.js';

/** 主峰，在白城背后（西南偏西）。 */
export const PEAK = { x: -800, z: 950 };

/**
 * 侧通道：最近一次 reliefAt() 顺带算出的东西（地形网格建顶点时读，用来上色、种树）。
 * gully：-1 是冲沟沟底，+1 是山梁；rock：这里有多"山"（0 平原 … 1 山体）；
 * crest：在本地山体里的相对高度（0 山脚 … 1 脊线）。
 */
export const RELIEF = { gully: 0, rock: 0, crest: 0 };

// ---------------------------------------------------------------- 主脊线
// 每个点：x, z, 脊线高度, 东侧（朝平原一侧）半宽, 西侧半宽。从北到南。
const CREST = [
  [2600, -16000, 760, 1500, 1700],
  [1400, -10000, 740, 1450, 1700],
  [502, -7700, 680, 1450, 1650],
  [-461, -5393, 660, 1450, 1600],
  [-1231, -3547, 530, 1400, 1600],
  [-1654, -2531, 480, 1350, 1550],
  [-1700, -1050, 550, 1150, 1400],
  [PEAK.x, PEAK.z, 880, 1100, 1300],
  [-300, 2300, 570, 1050, 1300],
  [900, 3700, 430, 1000, 1200],
  [2300, 4600, 250, 900, 1100],
  [3400, 5200, 60, 700, 900],
]
const SEG = [];
for (let i = 0; i < CREST.length - 1; i++) {
  const a = CREST[i], b = CREST[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
  SEG.push({ ax: a[0], az: a[1], dx, dz, l2: dx * dx + dz * dz, H0: a[2], H1: b[2], E0: a[3], E1: b[3], W0: a[4], W1: b[4] });
}
const EXP = 1.8;   // 山体剖面 (1 - u)^EXP：脊线处陡，山脚处缓
/** 粗判：离每一段脊线都远于 1.6 倍半宽（再加上扭动的余量）的点，山脉和山前丘陵都够不着。 */
function nearRange(x, z) {
  for (let i = 0; i < SEG.length; i++) {
    const S = SEG[i], px = x - S.ax, pz = z - S.az;
    let t = (px * S.dx + pz * S.dz) / S.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - S.dx * t, ez = pz - S.dz * t, W = Math.max(S.E0, S.E1, S.W0, S.W1) * 1.4 + 450;
    if (ex * ex + ez * ez < W * W) return true;
  }
  return false;
}

// 山肩：从白城背后伸向主峰（靠城的一段与旧版一致，白城就靠在它上面；往主峰去按新高度缩小）
const BACK = CITY.radius * 0.35;
const SH_A = { x: CITY.x - CITY_DIR.x * BACK, z: CITY.z - CITY_DIR.z * BACK };
const SH_B = { x: PEAK.x - SH_A.x, z: PEAK.z - SH_A.z };
const smax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k * k));

// ---------------------------------------------------------------- 带导数的分形噪声（只要大形的坡向）
let FD = { v: 0, dx: 0, dz: 0 };
function fbmd(x, z, oct, f) {
  // f：输入坐标的缩放（导数要乘它）
  let a = 0.5, s = 0, n = 0, gx = 0, gz = 0, j00 = f, j01 = 0, j10 = 0, j11 = f;
  x *= f; z *= f;
  for (let i = 0; i < oct; i++) {
    noised(x, z);
    s += a * N.v; n += a;
    gx += a * (N.dx * j00 + N.dz * j10); gz += a * (N.dx * j01 + N.dz * j11);
    a *= 0.5;
    const nx = 1.6 * x - 1.2 * z, nz = 1.2 * x + 1.6 * z; x = nx + 17.3; z = nz - 9.1;
    const a00 = 1.6 * j00 - 1.2 * j10, a01 = 1.6 * j01 - 1.2 * j11, a10 = 1.2 * j00 + 1.6 * j10, a11 = 1.2 * j01 + 1.6 * j11;
    j00 = a00; j01 = a01; j10 = a10; j11 = a11;
  }
  FD.v = s / n; FD.dx = gx / n; FD.dz = gz / n;
  return FD.v;
}

// ---------------------------------------------------------------- 解析侵蚀
// 每格一个抖动点（落在格子中央 ±1/4 格内），权重 (1 - d²/R²)²、R = 1.25 格：
// 3×3 个格子之外的点离得都比 R 远，权重恰好为零，所以没有接缝；最近的点总在 R 以内。
const JIT = new Float32Array(65536 * 2);
{
  let a = 0x9e3779b9;
  for (let i = 0; i < JIT.length; i++) { a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d); a = Math.imul(a ^ (a >>> 12), 0x297a2d39); a ^= a >>> 15; JIT[i] = 0.25 + 0.5 * ((a >>> 0) / 4294967296); }
}
// sin / cos(2πt) 的多项式近似（够画条纹用，比 Math.sin 快得多）
let SC_S = 0, SC_C = 0;
function sincos(t) {
  t -= Math.round(t);
  let s = 8 * t - 16 * t * Math.abs(t); s += 0.225 * (s * Math.abs(s) - s);
  let u = t + 0.25; u -= Math.round(u);
  let c = 8 * u - 16 * u * Math.abs(u); c += 0.225 * (c * Math.abs(c) - c);
  SC_S = s; SC_C = c;
}
const TAU = 6.283185307;
const ER = { h: 0, g: 0 };
/** 粗的四层（460 → 58 米）在这里算进高度；更细的一层在地形着色器里接着算。 */
export const EROSION = { amp: 95, L: 460, gain: 0.46, octaves: 4 };
/**
 * 在 (x, z) 处、坡度为 (gx, gz) 的山坡上刻冲沟。返回高度增量写进 ER.h，冲沟 / 山梁信号写进 ER.g。
 * 每一层：以 L 米为一格撒一组抖动的点，每个点发出一条顺坡走的余弦条纹（波峰是山梁，波谷是沟），
 * 按距离加权混合；下一层的坡向加上这一层刻出的坡度，于是细沟汇入粗沟。
 */
function erode(x, z, gx, gz, amp) {
  let h = 0, sig = 0, ws = 0, ex = 0, ez = 0, a = amp, L = EROSION.L;
  for (let o = 0; o < EROSION.octaves; o++) {
    const qx0 = gx + ex * 0.9, qz0 = gz + ez * 0.9, len = Math.sqrt(qx0 * qx0 + qz0 * qz0);
    if (len < 1e-5) break;
    const fade = smoothstep(0.04, 0.32, len);
    const px = -qz0 / len, pz = qx0 / len;   // 横过山坡的方向
    const u = x / L, v = z / L, iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
    let c = 0, s = 0, wt = 0;
    for (let j = -1; j <= 1; j++) {
      const row = ((iv + j + o * 91) & 255) * 256;
      for (let i = -1; i <= 1; i++) {
        const k = (row + ((iu + i + o * 37) & 255)) * 2;
        const qx = fu - i - JIT[k], qz = fv - j - JIT[k + 1], d2 = (qx * qx + qz * qz) * 0.64;
        if (d2 >= 1) continue;
        const w = (1 - d2) * (1 - d2);
        sincos(qx * px + qz * pz);
        c += SC_C * w; s += SC_S * w; wt += w;
      }
    }
    c /= wt; s /= wt;
    const aa = a * fade;
    h += aa * c;
    sig += aa * c; ws += aa;
    const k = -aa * s * TAU / L;
    ex += k * px; ez += k * pz;
    a *= EROSION.gain; L *= 0.5;
  }
  ER.h = h; ER.g = ws > 0 ? sig / ws : 0;
}

// ---------------------------------------------------------------- 山体（山脉 + 山前丘陵 + 山肩 + 侵蚀）
const MT = { m: 0, g: 0, r: 0, c: 0 };
function mountainAt(x, z) {
  const dCity = Math.hypot(x - CITY.x, z - CITY.z), dHill = Math.hypot(x - HILL.x, z - HILL.z);
  // ---- 山脉：到主脊线的距离（脊线本身被扭一扭，不是直线）
  const near = nearRange(x, z);
  const wx = !near ? x : x + (fbm(x * 0.0005 + 11.3, z * 0.0005 + 4.2, 3) - 0.5) * 420;
  const wz = !near ? z : z + (fbm(x * 0.0005 - 7.1, z * 0.0005 + 15.2, 3) - 0.5) * 420;
  let rng = 0, rgx = 0, rgz = 0, uEast = 9, uMin = 9, uBest = 1;
  if (near) for (let i = 0; i < SEG.length; i++) {
    const S = SEG[i], px = wx - S.ax, pz = wz - S.az;
    let t = (px * S.dx + pz * S.dz) / S.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - S.dx * t, ez = pz - S.dz * t, d = Math.sqrt(ex * ex + ez * ez) + 1e-3;
    const east = S.dx * pz - S.dz * px < 0;
    const W = east ? S.E0 + (S.E1 - S.E0) * t : S.W0 + (S.W1 - S.W0) * t;
    const u = d / W;
    if (east && u < uEast) uEast = u;
    if (u < uMin) uMin = u;
    if (u >= 1) continue;
    const ts = t * t * (3 - 2 * t), H = S.H0 + (S.H1 - S.H0) * ts, om = 1 - u;
    const v = H * Math.pow(om, EXP);
    if (v > rng) { rng = v; uBest = u; const k = -H * EXP * Math.pow(om, EXP - 1) / (W * d); rgx = k * ex; rgz = k * ez; }
  }
  // 脊线高度沿山脉起伏（一座座峰与垭口），近脊处再加一层锯齿
  const hv = rng > 0 ? 0.88 + 0.24 * fbm(wx * 0.0009 + 1.7, wz * 0.0009 + 8.3, 3) : 1;
  rng *= hv; rgx *= hv; rgz *= hv;
  const crestH = rng;   // 不带锯齿的本地高度，用来算相对高度
  if (uMin < 0.35) {
    const fc = Math.pow(1 - uMin / 0.35, 2);
    rng += fc * 44 * (ridged(x * 0.0085 + 4.4, z * 0.0085 + 2.2, 4) - 0.42);
  }

  // ---- 山前的丘陵（草坡），白城附近让开
  let foot = 0;
  if (uEast < 1.4 && rng < 300) {
    const fw = smoothstep(1.4, 0.95, uEast) * smoothstep(800, 1600, dCity) * smoothstep(500, 1000, dHill);
    if (fw > 0) {
      fbmd(x + 5.5e3, z + 9.1e3, 4, 0.0018);
      foot = fw * (8 + 75 * FD.v * FD.v);
      rgx += fw * 150 * FD.v * FD.dx; rgz += fw * 150 * FD.v * FD.dz;
    }
  }
  let m = Math.max(rng, foot), mtnOnly = rng;
  // 相对高度：山脉里是 (1-u)^EXP；山肩下面再取大的
  let crest = rng > 0 ? Math.pow(1 - uBest, EXP) : 0;

  // ---- 山肩：从主峰伸向白城背后
  const px = x - SH_A.x, pz = z - SH_A.z;
  let t = clamp01((px * SH_B.x + pz * SH_B.z) / (SH_B.x * SH_B.x + SH_B.z * SH_B.z));
  const ex = px - SH_B.x * t, ez = pz - SH_B.z * t, wdt = 235 + 320 * t, g2 = (ex * ex + ez * ez) / (wdt * wdt);
  if (g2 < 9) {
    const e2 = fbmEroded(x * 0.0011 + 2.9, z * 0.0011 + 6.1, 5);
    const sh0 = (CITY.top + 515 * Math.pow(t, 1.37)) * (0.72 + 0.3 * e2 + 0.15);
    const sh = sh0 * Math.exp(-g2);
    if (sh > 1) {
      const k = smoothstep(1, 40, sh), mm = smax(m, 12 + sh, 40);
      if (12 + sh > m) { const gk = -2 * sh / (wdt * wdt); rgx = mix(rgx, gk * ex, k); rgz = mix(rgz, gk * ez, k); }
      m = mix(m, mm, k);
      mtnOnly = Math.max(mtnOnly, sh);
      crest = Math.max(crest, Math.exp(-g2) * (0.55 + 0.45 * smoothstep(0.0, 0.6, t)));   // 山肩是一道石脊：从城背后起就算"山上"
    }
  }

  // ---- 侵蚀：只刻在山上，白城跟前不动（白城建在山肩上）
  const rock = smoothstep(30, 220, m);
  let gully = 0;
  if (rock > 0) {
    // 冲沟在脊线处浅、往下越刻越深，脊线保持连续；白城跟前不刻（白城建在山肩上）
    const amp = EROSION.amp * (0.43 + 0.31 * smoothstep(500, -900, z)) * rock * (0.3 + 0.7 * smoothstep(0.02, 0.3, uBest)) * smoothstep(330, 650, dCity);
    if (amp > 0.5) {
      erode(x, z, rgx, rgz, amp); m += ER.h; gully = ER.g;
      // 陡处的岩脊与岩坎：几十米尺度的粗糙起伏，只长在大坡上
      const sl = Math.sqrt(rgx * rgx + rgz * rgz), st = smoothstep(0.45, 0.9, sl) * (amp / EROSION.amp);
      if (st > 0) m += st * 14 * (ridged(x * 0.021 + 7.7, z * 0.021 - 3.1, 3) - 0.45);
    }
  }
  MT.m = m; MT.g = gully; MT.r = Math.max(smoothstep(25, 160, mtnOnly), rock); MT.c = crest;
}

// 近处的山体在一张 10 米的格子上算一次（用到哪一格算哪一格），格点之间用 Catmull-Rom 插值：
// 更细的网格、白城、草、骑手、树问到的高度都与它一致，又不必每点重算侵蚀。
// 格子与地形的中景网格（20 米）对齐，中景的顶点正好落在格点上。格子外直接算，边上 120 米渐变过去。
const LAT = { x0: -2400, z0: -4600, s: 10, nx: 421, nz: 901 };
const LV = new Float32Array(LAT.nx * LAT.nz * 4), LDONE = new Uint8Array(LAT.nx * LAT.nz);
function lat(i, j) {
  const k = j * LAT.nx + i;
  if (!LDONE[k]) { mountainAt(LAT.x0 + i * LAT.s, LAT.z0 + j * LAT.s); LV[k * 4] = MT.m; LV[k * 4 + 1] = MT.g; LV[k * 4 + 2] = MT.r; LV[k * 4 + 3] = MT.c; LDONE[k] = 1; }
  return k * 4;
}
const WX = [0, 0, 0, 0], WZ = [0, 0, 0, 0];
const LX1 = LAT.x0 + (LAT.nx - 1) * LAT.s, LZ1 = LAT.z0 + (LAT.nz - 1) * LAT.s, EDGE = 120;
function mountainCached(x, z) {
  const fx = (x - LAT.x0) / LAT.s, fz = (z - LAT.z0) / LAT.s;
  const i = Math.floor(fx), j = Math.floor(fz);
  if (i < 1 || j < 1 || i > LAT.nx - 3 || j > LAT.nz - 3) { mountainAt(x, z); return; }
  const u = fx - i, v = fz - j;
  let m, g, r, c;
  if (u < 1e-6 && v < 1e-6) { const k = lat(i, j); m = LV[k]; g = LV[k + 1]; r = LV[k + 2]; c = LV[k + 3]; }
  else {
    const u2 = u * u, u3 = u2 * u, v2 = v * v, v3 = v2 * v;
    WX[0] = 0.5 * (-u3 + 2 * u2 - u); WX[1] = 0.5 * (3 * u3 - 5 * u2 + 2); WX[2] = 0.5 * (-3 * u3 + 4 * u2 + u); WX[3] = 0.5 * (u3 - u2);
    WZ[0] = 0.5 * (-v3 + 2 * v2 - v); WZ[1] = 0.5 * (3 * v3 - 5 * v2 + 2); WZ[2] = 0.5 * (-3 * v3 + 4 * v2 + v); WZ[3] = 0.5 * (v3 - v2);
    m = 0; g = 0; r = 0; c = 0;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
      const k = lat(i - 1 + a, j - 1 + b), w = WX[a] * WZ[b];
      m += LV[k] * w; g += LV[k + 1] * w; r += LV[k + 2] * w; c += LV[k + 3] * w;
    }
  }
  // 靠近格子边缘：与直接算的结果渐变，没有台阶
  const e = Math.min(x - LAT.x0, LX1 - x, z - LAT.z0, LZ1 - z);
  if (e < EDGE) {
    const k = smoothstep(LAT.s * 2, EDGE, e);
    mountainAt(x, z);
    m = MT.m + (m - MT.m) * k; g = MT.g + (g - MT.g) * k; r = MT.r + (r - MT.r) * k; c = MT.c + (c - MT.c) * k;
  }
  MT.m = m; MT.g = g; MT.r = r < 0 ? 0 : r > 1 ? 1 : r; MT.c = c < 0 ? 0 : c > 1 ? 1 : c;
}

// ---------------------------------------------------------------- 高度
export function reliefAt(x, z) {
  // 平原：缓缓起伏
  let h = 9 + 12 * fbm(x * 0.00031 + 3.1, z * 0.00031 - 1.7, 3);
  const dcx = x - CITY.x, dcz = z - CITY.z, dCity = Math.sqrt(dcx * dcx + dcz * dcz);
  const dHill = Math.hypot(x - HILL.x, z - HILL.z);
  // 北面草原上的土丘（白城附近和骑手的山顶附近保持平缓）
  const und = smoothstep(1900, 2800, dCity) * smoothstep(250, 700, dHill);
  if (und > 0) h += und * 4.5 * (fbm(x * 0.0042 + 2.3, z * 0.0042 - 6.1, 3) - 0.5) * 2;

  // 第一个镜头：骑手身后（路线以西 150–900 米）几道起伏的枯草丘，半掩山脚。骑手的山头和白城附近让开
  {
    const px = x - 885, pz = z + 2123;   // 相对路线起点
    const along = px * -0.385 + pz * 0.923, lat = px * -0.923 + pz * -0.385;   // 沿路线的里程、向西的偏移
    const band = smoothstep(120, 320, lat) * (1 - smoothstep(700, 1000, lat)) * smoothstep(-1400, -700, along) * (1 - smoothstep(350, 650, along)) * smoothstep(300, 600, dHill);
    if (band > 0.01) h += band * 46 * (0.25 + 0.95 * fbm(x * 0.004 + 3.7, z * 0.004 - 2.9, 3));
  }

  mountainCached(x, z);
  const m = MT.m, gully = MT.g;
  h += m;

  // 大河：在东边，向南逐渐弯向白城一侧
  const xr = 7000 - 4300 * smoothstep(-2500, 9500, z) + 420 * Math.sin(z * 0.0011);
  const dr = Math.abs(x - xr);
  if (dr < 900) h = mix(-9, h, smoothstep(220, 900, dr));

  RELIEF.gully = gully; RELIEF.rock = MT.r; RELIEF.crest = MT.c;
  return h;
}
