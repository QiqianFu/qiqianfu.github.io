// 噪声：CPU 侧（地形、撒点）用的确定性噪声，以及给着色器读的可平铺 2D / 3D 噪声贴图。
// 所有随机都来自固定种子，同一个 ?t= 每次渲染出同一帧。
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- 2D value noise with derivatives (CPU)
const PERM = new Uint16Array(512), VAL = new Float32Array(256);
{
  const r = rng(1337), p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) VAL[i] = r();
}

/** 结果写在 N 里：v 在 0..1，dx / dz 是对输入坐标的偏导。 */
export const N = { v: 0, dx: 0, dz: 0 };
export function noised(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const dux = 30 * fx * fx * (fx * (fx - 2) + 1), duz = 30 * fz * fz * (fz * (fz - 2) + 1);
  const X = xi & 255, Z = zi & 255;
  const a = VAL[PERM[PERM[X] + Z] & 255], b = VAL[PERM[PERM[X + 1] + Z] & 255];
  const c = VAL[PERM[PERM[X] + Z + 1] & 255], d = VAL[PERM[PERM[X + 1] + Z + 1] & 255];
  const k1 = b - a, k2 = c - a, k4 = a - b - c + d;
  N.v = a + k1 * ux + k2 * uz + k4 * ux * uz;
  N.dx = dux * (k1 + k4 * uz);
  N.dz = duz * (k2 + k4 * ux);
}

/** 普通分形噪声，约 0..1。每个倍频旋转一次，避免轴向条纹。 */
export function fbm(x, z, oct) {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    noised(x, z); s += a * N.v; n += a; a *= 0.5;
    const nx = 1.6 * x - 1.2 * z, nz = 1.2 * x + 1.6 * z; x = nx + 17.3; z = nz - 9.1;
  }
  return s / n;
}

/** 带"侵蚀感"的分形噪声：坡度大的地方压低高频（Quilez 的导数阻尼法），约 0..1。 */
export function fbmEroded(x, z, oct) {
  let a = 0, b = 1, dx = 0, dz = 0;
  for (let i = 0; i < oct; i++) {
    noised(x, z); dx += N.dx; dz += N.dz;
    a += b * N.v / (1 + dx * dx + dz * dz); b *= 0.5;
    const nx = 1.6 * x - 1.2 * z, nz = 1.2 * x + 1.6 * z; x = nx; z = nz;
  }
  return a * 0.62;
}

/** 脊状多重分形：尖锐的山脊，约 0..1。 */
export function ridged(x, z, oct) {
  let a = 0.5, s = 0, n = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    noised(x, z); let r = 1 - Math.abs(2 * N.v - 1); r *= r;
    s += a * r * w; n += a; w = clamp01(r * 1.7); a *= 0.5;
    const nx = 1.6 * x - 1.2 * z, nz = 1.2 * x + 1.6 * z; x = nx + 5.2; z = nz + 1.3;
  }
  return s / n;
}

// ---------------------------------------------------------------- tiling lattice noise for textures
function h3(x, y, z, s) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 1103515245);
  n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
const fade = (t) => t * t * (3 - 2 * t);
function vnoise3(x, y, z, per, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per, y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per, z0 = ((zi % per) + per) % per, z1 = (z0 + 1) % per;
  const a = mix(mix(h3(x0, y0, z0, seed), h3(x1, y0, z0, seed), u), mix(h3(x0, y1, z0, seed), h3(x1, y1, z0, seed), u), v);
  const b = mix(mix(h3(x0, y0, z1, seed), h3(x1, y0, z1, seed), u), mix(h3(x0, y1, z1, seed), h3(x1, y1, z1, seed), u), v);
  return mix(a, b, w);
}
function vfbm3(x, y, z, per, seed, oct) {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise3(x * per, y * per, z * per, per, seed + i); n += a; a *= 0.5; per *= 2; }
  return s / n;
}
/** 可平铺的 Worley 噪声：先把每个格子的特征点算好，查询时只看 27 个邻格。返回 1 - 最近距离。 */
function makeWorley(cells, seed) {
  const pts = new Float32Array(cells * cells * cells * 3);
  for (let z = 0, i = 0; z < cells; z++) for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++, i += 3) {
    pts[i] = x + h3(x, y, z, seed); pts[i + 1] = y + h3(x, y, z, seed + 1); pts[i + 2] = z + h3(x, y, z, seed + 2);
  }
  return (u, v, w) => {
    const px = u * cells, py = v * cells, pz = w * cells, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
    let best = 9;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const gx = cx + dx, gy = cy + dy, gz = cz + dz;
      const wx = ((gx % cells) + cells) % cells, wy = ((gy % cells) + cells) % cells, wz = ((gz % cells) + cells) % cells;
      const i = ((wz * cells + wy) * cells + wx) * 3;
      const ex = pts[i] + (gx - wx) - px, ey = pts[i + 1] + (gy - wy) - py, ez = pts[i + 2] + (gz - wz) - pz;
      const d = ex * ex + ey * ey + ez * ez; if (d < best) best = d;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
}

/** 3D 噪声贴图（云用）：R 低频值噪声（天气/大形），G 低频 Worley（云团），B 高频 Worley（边缘侵蚀），A 中频值噪声。 */
export function makeNoise3D(size = 64) {
  const data = new Uint8Array(size * size * size * 4);
  const w4 = makeWorley(4, 11), w8 = makeWorley(8, 23), w16 = makeWorley(16, 37), w7 = makeWorley(7, 41), w14 = makeWorley(14, 53), w28 = makeWorley(28, 67);
  for (let z = 0, i = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size, w = (z + 0.5) / size;
    data[i] = 255 * clamp01(vfbm3(u, v, w, 4, 101, 4));
    data[i + 1] = 255 * clamp01(w4(u, v, w) * 0.6 + w8(u, v, w) * 0.27 + w16(u, v, w) * 0.13);
    data[i + 2] = 255 * clamp01(w7(u, v, w) * 0.55 + w14(u, v, w) * 0.3 + w28(u, v, w) * 0.15);
    data[i + 3] = 255 * clamp01(vfbm3(u, v, w, 8, 211, 3));
  }
  const tex = new THREE.Data3DTexture(data, size, size, size);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.unpackAlignment = 1; tex.needsUpdate = true;
  return tex;
}

/** 2D 噪声贴图（地表颜色、细节法线、水波、卷云）：四个通道是四种不同频率的分形噪声，可平铺。 */
export function makeNoise2D(size = 512) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size;
    data[i] = 255 * clamp01(vfbm3(u, v, 0.5, 4, 301, 6));
    data[i + 1] = 255 * clamp01(vfbm3(u, v, 0.5, 8, 401, 5));
    data[i + 2] = 255 * clamp01(vfbm3(u, v, 0.5, 16, 501, 4));
    data[i + 3] = 255 * clamp01(vfbm3(u, v, 0.5, 4, 601, 3));
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
  return tex;
}
