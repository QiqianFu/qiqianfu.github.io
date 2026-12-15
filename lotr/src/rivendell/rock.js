// Rivendell 各场景共用的岩石：确定性噪声（JS，给地形函数用）、载入时在显卡上烘贴图的工具、可平铺的岩石 / 林下土 / 卵石贴图、
// 三向投影的地面材质。与具体布局无关；图一的地形（valley/terrain*.js）在用，图二、图三的岩壁和地面以后也用它。
//
// 做法（调研见 valley/terrain.js 开头）：
//   - 细于一米的东西全在贴图里：贴图在载入时用片元着色器画进渲染目标（一次），带 mipmap、各向异性过滤；运行时的着色器只采样，不算噪声。
//   - 陡面按世界坐标做三向投影（侧面两个方向用"岩壁"贴图：水平岩层 + 竖向节理；朝上的面用"林下土"或"卵石"贴图），
//     法线用 whiteout 混合：贴图里的梯度本来就是世界方向上的梯度，直接加到世界法线对应的两个分量上，不需要切线。
//   - 凹处变暗、哪里湿、哪里长东西，是载入时在 CPU 上看邻域算好、存在顶点属性里的（aRock），着色器不做判断。
//
// 接口：
//   hash2 / vnoise2 / fbm2 / cell1 / facet2  确定性噪声（纯函数）
//   ROCK_GLSL                              烘贴图用的 GLSL 噪声（周期性的，可平铺）
//   bakeTexture(renderer, {...})           用一个片元着色器把一张贴图画出来，返回 THREE.Texture
//   rockTextures(renderer)                 { cliff, cliffN, soil, soilN, gravel, gravelN }（只烘一次，之后取缓存）
//   groundMaterial(renderer, opts)         三向投影的地面 / 岩石材质（MeshStandardMaterial 改写），要求几何体带 aRock（vec4）和 color
//   heightfieldAO(H, xs, zs)               规则网格高度场的环境遮蔽（每个顶点 0..1）
//   boulderGeometry(seed)                  一块低面数的石头（单位大小）
//   fieldMesh(material, {...})             高度函数 → 带平滑法线和顶点属性的网格（图二、图三用）
//   roundBoulderGeometry(seed)             一块圆浑的大石头（近景，溪边）
//   mergeRocks(parts)                      把几块石头并成一个网格
//   stoneTextures / pavingMaterial         近景的石板面贴图、弧形石铺地面的材质
import * as THREE from 'three';
import { fxOff } from './fx/env.js';

// ---------------------------------------------------------------- 噪声（JS，确定性）
export function hash2(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** 二维值噪声，0..1。 */
export function vnoise2(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** 多层叠加，-1..1。 */
export function fbm2(x, z, oct = 4) {
  let a = 0.5, s = 0, n = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise2(x + o * 17.3, z - o * 9.1); n += a; a *= 0.5; x *= 2.07; z *= 2.07; }
  return s / n * 2 - 1;
}
const jb = (i, seed, jit) => i + (hash2(i, seed) - 0.5) * jit;
/**
 * 一维的不等宽格子（岩柱、岩层、节理都是它）：边界在整数附近抖动 jit。结果写进 out 并返回：
 *   id 格子编号；lo / hi 格子两端；e 到最近边界的距离；t 在格子里的位置 0..1；r 这个格子的随机数 0..1。
 */
export function cell1(x, seed = 0, jit = 0.7, out = {}) {
  const i = Math.floor(x), b0 = jb(i, seed, jit), b1 = jb(i + 1, seed, jit);
  let lo, hi, id;
  if (x < b0) { lo = jb(i - 1, seed, jit); hi = b0; id = i - 1; }
  else if (x >= b1) { lo = b1; hi = jb(i + 2, seed, jit); id = i + 1; }
  else { lo = b0; hi = b1; id = i; }
  out.id = id; out.lo = lo; out.hi = hi; out.e = Math.min(x - lo, hi - x); out.t = (x - lo) / (hi - lo); out.r = hash2(id, seed + 101);
  return out;
}
/**
 * 带倾角的碎面（二维 Voronoi，每个格子是一块斜的平面）：h 高度（约 -1..1）、e 到格子边的距离（F2 − F1）、r 这一格的随机数。
 * 岩壁上大块的"面"用它：各面朝向略有不同，贴着墙照过来的太阳下各面明暗不一。结果写进 out。
 */
export function facet2(x, y, seed = 0, tilt = 0.8, out = {}) {
  const i = Math.floor(x), j = Math.floor(y), s = seed * 131;
  let f1 = 99, f2 = 99, dx = 0, dy = 0, ci = 0, cj = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const cx = i + a, cy = j + b, rx = cx + hash2(cx + s, cy) - x, ry = cy + hash2(cx + s + 7919, cy + 13) - y, d = rx * rx + ry * ry;
    if (d < f1) { f2 = f1; f1 = d; dx = -rx; dy = -ry; ci = cx; cj = cy; } else if (d < f2) f2 = d;
  }
  const r = hash2(ci + s + 71, cj + 5);
  out.h = (hash2(ci + s + 91, cj) - 0.5) * 2 * tilt * dx + (hash2(ci + s + 53, cj + 3) - 0.5) * 2 * tilt * dy + r - 0.5;
  out.e = Math.sqrt(f2) - Math.sqrt(f1); out.r = r;
  return out;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- 烘贴图
/** 烘贴图的着色器里用的噪声。per 是周期（格点数）：贴图要能平铺时，所有噪声都按它取模。 */
export const ROCK_GLSL = /* glsl */`
  uint rvHashU(uvec2 q) { q = q * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; return n ^ (n >> 15); }
  float rvHash(vec2 p) { ivec2 i = ivec2(floor(p + 0.5)); return float(rvHashU(uvec2(i)) >> 8) * (1.0 / 16777216.0); }
  float rvNoise(vec2 p, vec2 per) {
    vec2 i = floor(p), f = p - i; vec2 u = f * f * (3.0 - 2.0 * f);
    vec2 i0 = mod(i, per), i1 = mod(i + 1.0, per);
    float a = rvHash(i0), b = rvHash(vec2(i1.x, i0.y)), c = rvHash(vec2(i0.x, i1.y)), d = rvHash(i1);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  // 0..1
  float rvFbm(vec2 p, vec2 per, int oct) {
    float s = 0.0, a = 0.5, n = 0.0;
    for (int o = 0; o < oct; o++) { s += a * rvNoise(p + float(o) * 17.0, per); n += a; a *= 0.5; p *= 2.0; per *= 2.0; }
    return s / n;
  }
  float rvB(float k, float per, float seed, float jit) { return k + (rvHash(vec2(mod(k, per), seed)) - 0.5) * jit; }
  // 1D jittered cells: x = distance to the nearest boundary, y = position in the cell 0..1, z = cell id (wrapped), w = random of the cell
  vec4 rvCell(float x, float per, float seed, float jit) {
    float i = floor(x), b0 = rvB(i, per, seed, jit), b1 = rvB(i + 1.0, per, seed, jit), lo, hi, id;
    if (x < b0) { lo = rvB(i - 1.0, per, seed, jit); hi = b0; id = i - 1.0; }
    else if (x >= b1) { lo = b1; hi = rvB(i + 2.0, per, seed, jit); id = i + 1.0; }
    else { lo = b0; hi = b1; id = i; }
    id = mod(id, per);
    return vec4(min(x - lo, hi - x), (x - lo) / (hi - lo), id, rvHash(vec2(id, seed + 101.0)));
  }
  // 2D cellular (periodic): x = F1, y = F2 - F1, z = random of the nearest cell
  vec3 rvWorley(vec2 p, vec2 per) {
    vec2 i = floor(p), f = p - i; float f1 = 9.0, f2 = 9.0, id = 0.0;
    for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
      vec2 g = vec2(float(a), float(b)), c = mod(i + g, per);
      vec2 o = vec2(rvHash(c), rvHash(c + 37.0));
      float d = length(g + o - f);
      if (d < f1) { f2 = f1; f1 = d; id = rvHash(c + 71.0); } else if (d < f2) f2 = d;
    }
    return vec3(f1, f2 - f1, id);
  }
  // faceted cells: every cell is a tilted plane. x = height (about -1 .. 1), y = distance to the cell edge (F2 - F1), z = random of the cell
  vec3 rvFacet(vec2 p, vec2 per, float tilt) {
    vec2 i = floor(p), f = p - i, dl = vec2(0.0), cc = vec2(0.0); float f1 = 9.0, f2 = 9.0;
    for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
      vec2 g = vec2(float(a), float(b)), c = mod(i + g, per);
      vec2 r = g + vec2(rvHash(c), rvHash(c + 37.0)) - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; dl = -r; cc = c; } else if (d < f2) f2 = d;
    }
    vec2 gr = (vec2(rvHash(cc + 91.0), rvHash(cc + 53.0)) - 0.5) * 2.0 * tilt;
    float off = rvHash(cc + 71.0);
    return vec3(dot(gr, dl) + off - 0.5, sqrt(f2) - sqrt(f1), off);
  }
  // Fractured rock face, v = up. Height in meters (about -1 .. 1). Periodic in "tile" meters; k scales the cell counts (k = 1 for a 96 m tile);
  // beds = strength of the bedding cracks (0..1).
  // info: x = cracks 0..1, y = tint of the big facet, z = tint of the small facet
  float rvRockH(vec2 p, float tile, float k, float beds, out vec3 info) {
    vec2 q = p / tile;
    vec2 w = vec2(rvFbm(q * 6.0 * k + 3.0, vec2(6.0 * k), 3), rvFbm(q * 6.0 * k + 11.0, vec2(6.0 * k), 3)) - 0.5;
    vec2 pa = (p + w * 7.0) / tile, pb = (p + w * 2.5) / tile;
    vec3 A = rvFacet(pa * vec2(17.0, 8.0) * k, vec2(17.0, 8.0) * k, 0.8);          // big facets: about 5.6 x 12 m
    vec3 B = rvFacet(pb * vec2(53.0, 29.0) * k, vec2(53.0, 29.0) * k, 0.9);        // small ones: about 1.8 x 3.3 m
    // some of the face is broken into blocks, the rest is massive rock with runnels
    float zone = smoothstep(0.42, 0.62, rvFbm(q * 5.0 * k + 21.0, vec2(5.0 * k), 3));
    float h = A.x * mix(0.30, 0.85, zone) + B.x * 0.26 * zone;
    float g = max((1.0 - smoothstep(0.0, 0.03 + 0.05 * A.z, A.y)) * mix(0.08, 0.55, zone) * step(0.45, A.z), (1.0 - smoothstep(0.0, 0.07, B.y)) * 0.4 * zone * step(0.6, B.z));
    // vertical cracks: the ridges of a noise stretched along the fall line (they start and stop, they do not close into cells)
    float r1 = 1.0 - abs(2.0 * rvFbm(pa * vec2(26.0, 3.0) * k, vec2(26.0, 3.0) * k, 2) - 1.0);
    float r2 = 1.0 - abs(2.0 * rvFbm(pb * vec2(9.0, 2.0) * k + 7.0, vec2(9.0, 2.0) * k, 2) - 1.0);
    float cr = smoothstep(0.92, 0.99, r1) * 0.4 + smoothstep(0.95, 0.995, r2) * 0.6;
    h -= (r1 * r1 * 0.13 + r2 * r2 * 0.20);
    // solution runnels on the massive parts: parallel grooves under a meter wide
    float ru = 1.0 - abs(2.0 * rvNoise(pb * vec2(104.0, 6.0) * k + 3.0, vec2(104.0, 6.0) * k) - 1.0);
    h -= ru * ru * 0.11 * (1.0 - zone);
    // bedding planes: a crack every 7 m or so, broken along its length
    vec4 bed = rvCell((p.y + w.y * 9.0) / tile * 14.0 * k, 14.0 * k, 3.0, 0.95);
    float on = smoothstep(0.42, 0.58, rvNoise(vec2(q.x * 10.0 * k, q.y * 14.0 * k) + 5.0, vec2(10.0, 14.0) * k));
    float bg = (1.0 - smoothstep(0.0, 0.035, bed.x)) * on * beds;
    g = max(g, max(clamp(cr, 0.0, 1.0), bg));
    h -= g * 0.42;
    h += (rvFbm(q * 28.0 * k, vec2(28.0 * k), 4) - 0.5) * 0.60;                    // lumps, 3 m and smaller
    h += (rvFbm(q * 210.0 * k, vec2(210.0 * k), 3) - 0.5) * 0.09;                  // roughness
    info = vec3(g, A.z, B.z);
    return h;
  }
`;

const BAKE_VERT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
let bakeScene = null, bakeCam = null, bakeMesh = null;
const bakeMats = new Map();
/**
 * 用一个片元着色器把一张贴图画出来（载入时一次）。fragment 里写 void main()，输出 gl_FragColor；
 * 自动带 uniform vec2 uSize（像素）和上面的 ROCK_GLSL。返回 THREE.Texture（已带 mipmap、各向异性）。
 *   srgb：反照率贴图给 true（显卡写入时自动把线性值转成 sRGB，采样时再转回来）；repeat：可平铺；
 *   type：缺省 8 位，中间结果可给 THREE.HalfFloatType；mip：要不要 mipmap。
 * 返回的贴图的 userData.target 是渲染目标：中间结果用完后调 texture.userData.target.dispose()。
 */
export function bakeTexture(renderer, { width, height, fragment, uniforms = {}, srgb = false, repeat = false, type = THREE.UnsignedByteType, mip = true, anisotropy = 8 }) {
  if (!bakeScene) {
    bakeScene = new THREE.Scene(); bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    bakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh);
  }
  const wrap = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  const rt = new THREE.WebGLRenderTarget(width, height, {
    type, depthBuffer: false, stencilBuffer: false, samples: 0, generateMipmaps: mip,
    minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap,
    colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, anisotropy,
  });
  // 同一段着色器（只是 uniform 不同的几遍）只编译一次
  let mat = bakeMats.get(fragment);
  if (!mat) {
    mat = new THREE.ShaderMaterial({ vertexShader: BAKE_VERT, depthTest: false, depthWrite: false, fog: false,
      fragmentShader: `precision highp float;\nprecision highp int;\nuniform vec2 uSize;\n${ROCK_GLSL}\n${fragment}` });
    bakeMats.set(fragment, mat);
  }
  // 渲染器记住的是第一次的那个 uniforms 对象，所以之后只往里改值
  const all = { uSize: { value: new THREE.Vector2(width, height) }, ...uniforms };
  for (const k in all) { if (mat.uniforms[k]) mat.uniforms[k].value = all[k].value; else mat.uniforms[k] = { value: all[k].value }; }
  bakeMesh.material = mat;
  const prev = renderer.getRenderTarget(), shadow = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt); renderer.render(bakeScene, bakeCam); renderer.setRenderTarget(prev);
  renderer.shadowMap.autoUpdate = shadow;
  rt.texture.userData.target = rt;
  return rt.texture;
}

// 可平铺的"岩壁"贴图：碎裂的岩面（大小两层带倾角的碎面）+ 顺着落水方向的竖向裂隙和水槽 + 断断续续的层面缝 + 表面起伏。
// pass 0：反照率（rgb）+ 高度（a，0..1）；pass 1：切线空间法线的 xy（rg）+ 凹处（b：1 = 平，0 = 缝里）。
const CLIFF_FRAG = /* glsl */`
  uniform float uTile; uniform int uPass;
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uv * uTile;
    vec3 info, i2; float h = rvRockH(p, uTile, 1.0, 0.7, info);
    float e = uTile / uSize.x;
    float hx = rvRockH(p + vec2(e, 0.0), uTile, 1.0, 0.7, i2) - rvRockH(p - vec2(e, 0.0), uTile, 1.0, 0.7, i2);
    float hy = rvRockH(p + vec2(0.0, e), uTile, 1.0, 0.7, i2) - rvRockH(p - vec2(0.0, e), uTile, 1.0, 0.7, i2);
    if (uPass == 0) {
      vec2 q = p / uTile;
      float mott = rvFbm(q * 9.0 + 3.0, vec2(9.0), 4), fine = rvFbm(q * 120.0, vec2(120.0), 3);
      vec3 c = mix(vec3(0.42, 0.39, 0.345), vec3(0.52, 0.475, 0.40), info.y * 0.7 + info.z * 0.3);      // warm grey, facet to facet
      c = mix(c, vec3(0.37, 0.37, 0.36), smoothstep(0.45, 0.75, mott) * 0.6);                           // cooler grey patches
      c = mix(c, vec3(0.25, 0.245, 0.225), smoothstep(0.6, 0.85, rvFbm(q * vec2(31.0, 5.0) + 8.0, vec2(31.0, 5.0), 3)) * 0.55);   // dark runs down the face
      c = mix(c, vec3(0.215, 0.20, 0.17), smoothstep(0.55, 0.8, rvFbm(q * 17.0 + 30.0, vec2(17.0), 4)) * 0.5);                      // dark lichen blotches
      c = mix(c, vec3(0.56, 0.54, 0.47), smoothstep(0.62, 0.85, rvFbm(q * 23.0 + 50.0, vec2(23.0), 3)) * 0.35);                    // pale fresh scars
      c *= 0.80 + 0.40 * fine;
      c *= 1.0 - 0.38 * info.x;                                                                         // cracks
      gl_FragColor = vec4(c, clamp(h * 0.5 + 0.5, 0.0, 1.0));
    } else {
      vec3 n = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));
      gl_FragColor = vec4(n.xy * 0.5 + 0.5, 1.0 - info.x, 1.0);
    }
  }
`;
// 可平铺的"林下土"：暗褐的土和落叶、苔的斑块、零星露头的石头。
const SOIL_FRAG = /* glsl */`
  uniform float uTile; uniform int uPass;
  float soilH(vec2 p, out vec3 info) {
    vec2 q = p / uTile;
    float h = (rvFbm(q * 10.0, vec2(10.0), 5) - 0.5) * 0.9;
    vec3 w = rvWorley(q * 22.0, vec2(22.0));                                  // stones about 2 m apart, only some of them show
    float stone = 0.0;
    h += stone * 0.5;
    h += (rvFbm(q * 150.0, vec2(150.0), 3) - 0.5) * 0.08;
    info = vec3(stone, rvFbm(q * 7.0 + 4.0, vec2(7.0), 4), rvFbm(q * 60.0 + 1.0, vec2(60.0), 3));
    return h;
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uv * uTile;
    vec3 info; float h = soilH(p, info);
    float e = uTile / uSize.x; vec3 i2;
    float hx = soilH(p + vec2(e, 0.0), i2) - soilH(p - vec2(e, 0.0), i2), hy = soilH(p + vec2(0.0, e), i2) - soilH(p - vec2(0.0, e), i2);
    if (uPass == 0) {
      vec3 c = mix(vec3(0.085, 0.066, 0.040), vec3(0.135, 0.105, 0.058), info.z);          // litter and soil
      c = mix(c, vec3(0.060, 0.090, 0.034), smoothstep(0.48, 0.66, info.y) * 0.85);       // moss / low green
      c = mix(c, vec3(0.15, 0.14, 0.125), info.x);                                        // a few stones
      c *= 0.75 + 0.5 * smoothstep(-0.4, 0.4, h);
      gl_FragColor = vec4(c, clamp(h * 0.8 + 0.5, 0.0, 1.0));
    } else {
      vec3 n = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));
      gl_FragColor = vec4(n.xy * 0.5 + 0.5, 1.0, 1.0);
    }
  }
`;
// 可平铺的"卵石滩"：大小不一的卵石（两层），缝里暗。河床、岩台顶、倒石堆用。
const GRAVEL_FRAG = /* glsl */`
  uniform float uTile; uniform int uPass;
  float gravelH(vec2 p, out vec3 info) {
    vec2 q = p / uTile;
    vec3 a = rvWorley(q * 16.0 + (rvFbm(q * 6.0, vec2(6.0), 2) - 0.5) * 0.8, vec2(16.0));   // cobbles about 2 m
    vec3 b = rvWorley(q * 47.0, vec2(47.0));                                                // pebbles about 0.7 m
    float big = smoothstep(0.0, 0.22, a.y), small = smoothstep(0.0, 0.25, b.y);
    float h = big * (0.35 + 0.5 * a.z) + small * 0.12 + (rvFbm(q * 90.0, vec2(90.0), 3) - 0.5) * 0.06;
    info = vec3(min(big, 0.4 + 0.6 * small), a.z, b.z);
    return h;
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uv * uTile;
    vec3 info; float h = gravelH(p, info);
    float e = uTile / uSize.x; vec3 i2;
    float hx = gravelH(p + vec2(e, 0.0), i2) - gravelH(p - vec2(e, 0.0), i2), hy = gravelH(p + vec2(0.0, e), i2) - gravelH(p - vec2(0.0, e), i2);
    if (uPass == 0) {
      vec3 c = mix(vec3(0.27, 0.26, 0.24), vec3(0.42, 0.40, 0.36), info.y);
      c = mix(c, vec3(0.33, 0.30, 0.25), info.z * 0.5);
      c *= 0.45 + 0.55 * info.x;
      c *= 0.75 + 0.5 * rvFbm(p / uTile * 9.0 + 2.0, vec2(9.0), 3);
      gl_FragColor = vec4(c, clamp(h, 0.0, 1.0));
    } else {
      vec3 n = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));
      gl_FragColor = vec4(n.xy * 0.5 + 0.5, info.x, 1.0);
    }
  }
`;

// 可平铺的"层理岩块"：被水磨圆的砂岩 / 片麻岩大石头。水平的层理（每层厚薄、色调不同，层缝断断续续），少数几道大的裂隙，表面光滑、细颗粒。
// 不是均匀的网状碎面（那样看上去像大象皮）。通道和 CLIFF_FRAG 一样，可以直接替换 tCliff / tCliffN。一格按 96 个单位算（近景 scale 8 时一格 12 米）。
const BEDDED_FRAG = /* glsl */`
  uniform float uTile; uniform int uPass;
  float bedH(vec2 p, out vec3 info) {
    vec2 q = p / uTile;
    // beds: horizontal, gently warped, about 0.25 units of 96 apart (at scale 8: 3 cm .. 40 cm)
    float warp = (rvFbm(q * vec2(3.0, 5.0) + 2.0, vec2(3.0, 5.0), 3) - 0.5) * 0.06 + (rvFbm(q * vec2(9.0, 4.0) + 7.0, vec2(9.0, 4.0), 2) - 0.5) * 0.02;
    vec4 bed = rvCell((q.y + warp) * 52.0, 52.0, 9.0, 0.9);
    vec4 thin = rvCell((q.y + warp * 1.3) * 170.0, 170.0, 4.0, 0.8);
    float run = smoothstep(0.35, 0.6, rvNoise(vec2(q.x * 14.0, bed.z * 3.7), vec2(14.0, 999.0)));     // a bed joint opens along part of its length
    float seam = (1.0 - smoothstep(0.0, 0.04 + 0.04 * bed.w, bed.x)) * mix(0.0, 0.8, run) * step(0.45, bed.w);
    float fine = (1.0 - smoothstep(0.0, 0.08, thin.x)) * 0.25;
    // each bed stands a little proud of or back from its neighbours (differential weathering)
    float h = (bed.w - 0.5) * 0.10 + smoothstep(0.0, 0.25, bed.x) * 0.05;
    // a few big fractures: steep, long, rare; and a cross joint set that stops at the beds
    float r1 = 1.0 - abs(2.0 * rvFbm(q * vec2(5.0, 1.5) + 3.0, vec2(5.0, 1.5), 3) - 1.0);
    float big = smoothstep(0.965, 0.995, r1);
    vec4 cj = rvCell(q.x * 22.0 + bed.z * 0.37, 22.0, 12.0, 0.9);
    float cross = (1.0 - smoothstep(0.0, 0.03, cj.x)) * step(0.93, rvHash(vec2(cj.z, bed.z))) * smoothstep(0.05, 0.2, bed.x);
    float crack = max(max(seam, big), cross * 0.6);
    h -= crack * 0.16 + fine * 0.02;
    // water-worn: broad smooth swells, very little fine roughness
    h += (rvFbm(q * 7.0, vec2(7.0), 4) - 0.5) * 0.35 + (rvFbm(q * 160.0, vec2(160.0), 3) - 0.5) * 0.03;
    info = vec3(crack, bed.w, thin.w);
    return h;
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uv * uTile, q = uv;
    vec3 info, i2; float h = bedH(p, info);
    float e = uTile / uSize.x;
    float hx = bedH(p + vec2(e, 0.0), i2) - bedH(p - vec2(e, 0.0), i2), hy = bedH(p + vec2(0.0, e), i2) - bedH(p - vec2(0.0, e), i2);
    if (uPass == 0) {
      vec3 c = mix(vec3(0.46, 0.41, 0.33), vec3(0.58, 0.52, 0.42), info.y);                            // warm buff, bed to bed
      c = mix(c, c * vec3(0.92, 0.95, 1.02), info.z * 0.5);                                            // thin laminae
      c = mix(c, vec3(0.36, 0.33, 0.28), smoothstep(0.55, 0.8, rvFbm(q * 6.0 + 30.0, vec2(6.0), 4)) * 0.45);     // weathering stains
      c = mix(c, vec3(0.62, 0.58, 0.50), smoothstep(0.6, 0.85, rvFbm(q * 11.0 + 50.0, vec2(11.0), 3)) * 0.3);   // pale patches
      c *= 0.92 + 0.16 * rvFbm(q * 300.0, vec2(300.0), 2);
      c *= 1.0 - 0.5 * info.x;
      gl_FragColor = vec4(c, clamp(h * 0.9 + 0.5, 0.0, 1.0));
    } else {
      vec3 n = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));
      gl_FragColor = vec4(n.xy * 0.5 + 0.5, 1.0 - info.x * 0.8, 1.0);
    }
  }
`;
let beddedCache = null;
/** 层理岩块的贴图（只烘一次）：{ cliff, cliffN }，可以交给 groundMaterial 的 rock: 'bedded'。 */
export function beddedTextures(renderer) {
  if (!beddedCache) {
    const [cliff, cliffN] = [0, 1].map((pass) => bakeTexture(renderer, { width: 1024, height: 1024, fragment: BEDDED_FRAG, srgb: pass === 0, repeat: true,
      uniforms: { uTile: { value: ROCK_TILE.cliff }, uPass: { value: pass } } }));
    beddedCache = { cliff, cliffN };
  }
  return beddedCache;
}

/** 每张贴图一格的边长（米）。 */
export const ROCK_TILE = { cliff: 96, soil: 48, gravel: 32 };
let cache = null;
/** 可平铺的岩石贴图（只烘一次）：{ cliff, cliffN, soil, soilN, gravel, gravelN }。反照率是 sRGB、alpha 里是高度；*N 是法线 xy + 凹处。 */
export function rockTextures(renderer) {
  if (cache) return cache;
  const pair = (fragment, size, tile) => [0, 1].map((pass) => bakeTexture(renderer, {
    width: size, height: size, fragment, srgb: pass === 0, repeat: true, uniforms: { uTile: { value: tile }, uPass: { value: pass } },
  }));
  const [cliff, cliffN] = pair(CLIFF_FRAG, 1024, ROCK_TILE.cliff);
  const [soil, soilN] = pair(SOIL_FRAG, 512, ROCK_TILE.soil);
  const [gravel, gravelN] = pair(GRAVEL_FRAG, 512, ROCK_TILE.gravel);
  cache = { cliff, cliffN, soil, soilN, gravel, gravelN };
  return cache;
}

// ---------------------------------------------------------------- 地面 / 岩石材质
/**
 * 三向投影的地面材质。几何体要带：
 *   aRock（vec4）：x 环境遮蔽 0..1（1 = 敞开）；y 湿 0..1；z 覆盖 0..1（0 = 裸岩，1 = 土和苔盖住了）；w 朝上的面用哪种（0 = 林下土，1 = 卵石）
 *   color（vec3）：大范围的色调变化（乘在反照率上）
 * 陡面是岩壁贴图，缓面按 aRock.z / w 是裸岩顶、土、卵石；覆盖的边缘用贴图里的高度做参差的边（不是平滑过渡）。
 * 可选：scale 贴图密度的倍数（图一是 1，按 0.2 米一个像素做的；近景给 4–8）；cover 覆盖层（土、苔）颜色的倍数，
 *   远处被植被盖住的峭壁可以调成黄绿。
 *   rock：陡面用哪种岩石贴图（'cliff' 碎裂的岩壁，缺省；'bedded' 层理岩块，溪边被水磨圆的大石头用）；
 *   relief：陡面贴图法线和凹处的强度倍数（缺省 1；逆光里只看轮廓和大块明暗的地方给小于 1）；
 *   facets：陡面保留三角面棱角的程度（缺省 1；圆浑的石头给 0）。
 */
export function groundMaterial(renderer, { tint = [1, 1, 1], scale = 1, cover = [1, 1, 1], rock = 'cliff', relief = 1, facets = 1 } = {}) {
  const tex = rock === 'bedded' ? { ...rockTextures(renderer), ...beddedTextures(renderer) } : rockTextures(renderer);
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...tint), roughness: 0.95, metalness: 0, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      tCliff: { value: tex.cliff }, tCliffN: { value: tex.cliffN }, tSoil: { value: tex.soil }, tSoilN: { value: tex.soilN },
      tGravel: { value: tex.gravel }, tGravelN: { value: tex.gravelN },
      uTiles: { value: new THREE.Vector3(scale / ROCK_TILE.cliff, scale / ROCK_TILE.soil, scale / ROCK_TILE.gravel) },
      uGndCover: { value: new THREE.Vector3(...cover) },
      uGndRelief: { value: relief }, uGndFacets: { value: facets },
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRock;\nvarying vec4 vGndRock;\nvarying vec3 vGndPos;\nvarying vec3 vGndNrm;')
      .replace('#include <fog_vertex>', /* glsl */`#include <fog_vertex>
        vGndRock = aRock;
        vec4 gndW = vec4(transformed, 1.0); vec3 gndNv = objectNormal;
        #ifdef USE_INSTANCING
          gndW = instanceMatrix * gndW; gndNv = mat3(instanceMatrix) * gndNv;
        #endif
        vGndPos = (modelMatrix * gndW).xyz;
        vGndNrm = normalize(mat3(modelMatrix) * gndNv);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
        uniform sampler2D tCliff, tCliffN, tSoil, tSoilN, tGravel, tGravelN;
        uniform vec3 uTiles;
        uniform vec3 uGndCover;
        uniform float uGndRelief, uGndFacets;
        varying vec4 vGndRock; varying vec3 vGndPos; varying vec3 vGndNrm;
        vec3 gndN; float gndAO; float gndWet;`)
      .replace('#include <map_fragment>', /* glsl */`
        {
          vec3 wn = normalize(vGndNrm), wp = vGndPos;
          // the cliffs keep some of the triangle facets: crisper crags than fully smoothed normals
          vec3 fn = normalize(cross(dFdx(wp), dFdy(wp)));
          if (dot(fn, wn) < 0.0) fn = -fn;
          wn = normalize(mix(wn, fn, 0.85 * uGndFacets * smoothstep(0.85, 0.5, wn.y) * (1.0 - 0.6 * vGndRock.z)));
          vec3 bw = abs(wn); bw = max(bw - 0.18, 0.0); bw *= bw; bw /= (bw.x + bw.y + bw.z);
          // sides: cliff texture; a second, larger sampling breaks the repetition
          vec2 ux = wp.zy * uTiles.x + vec2(0.37, 0.0), uz = wp.xy * uTiles.x;
          vec4 cx = texture2D(tCliff, ux), cz = texture2D(tCliff, uz);
          vec4 nx = texture2D(tCliffN, ux), nz = texture2D(tCliffN, uz);
          float macro = mix(texture2D(tCliff, wp.zy * uTiles.x * 0.23).a, texture2D(tCliff, wp.xy * uTiles.x * 0.23 + 0.5).a, bw.z / max(bw.x + bw.z, 1e-3));
          // top: soil or gravel
          vec2 us = wp.xz * uTiles.y, ug = wp.xz * uTiles.z;
          vec4 cs = texture2D(tSoil, us), ns = texture2D(tSoilN, us);
          cs.rgb *= uGndCover;
          vec4 cg = texture2D(tGravel, ug), ng = texture2D(tGravelN, ug);
          float side = bw.x + bw.z;
          vec4 cSide = (cx * bw.x + cz * bw.z) / max(side, 1e-3);
          // cover: soil / moss creeps over rock where it is flat enough; ragged edge from the texture heights
          float cover = clamp(vGndRock.z * 1.6 - 0.3 + (cs.a - cSide.a) * 0.9, 0.0, 1.0);
          cover = smoothstep(0.35, 0.65, cover);
          vec4 cTop = mix(cs, cg, vGndRock.w), nTop = mix(ns, ng, vGndRock.w);
          // beds a few meters thick, each a little lighter or darker, tilted slightly; and a finer copy of the relief on top
          float strata = texture2D(tCliff, vec2(dot(wp.xz, vec2(0.0031, 0.0023)), (wp.y + dot(wp.xz, vec2(0.06, 0.04))) * 0.021)).a;
          vec4 nx2 = texture2D(tCliffN, ux * 3.3 + 0.13), nz2 = texture2D(tCliffN, uz * 3.3 + 0.41);
          nx.xy += (nx2.xy - 0.5) * 0.8; nz.xy += (nz2.xy - 0.5) * 0.8;
          vec3 rock = mix(cSide.rgb, cSide.rgb * vec3(0.78, 0.80, 0.84), smoothstep(0.55, 0.3, macro)) * (0.70 + 0.60 * macro) * (0.74 + 0.52 * strata) * (0.9 + 0.2 * mix(nx2.z, nz2.z, bw.z / max(bw.x + bw.z, 1e-3)));
          // bare rock seen from above: the same rock, sampled flat
          vec4 cyR = texture2D(tCliff, wp.xz * uTiles.x + 0.21), nyR = texture2D(tCliffN, wp.xz * uTiles.x + 0.21);
          vec3 topRock = cyR.rgb * (0.70 + 0.60 * macro);
          float topMix = max(cover, vGndRock.w);
          vec3 albedo = rock * side + mix(topRock, cTop.rgb, topMix) * bw.y;
          // soil and moss cling to the steep rock too: there the top texture would smear, so use its colour only
          vec3 cling = mix(vec3(0.060, 0.072, 0.030), vec3(0.105, 0.085, 0.045), cSide.a) * (0.7 + 0.6 * macro) * uGndCover;
          vec3 rockAll = rock * side + topRock * bw.y;
          vec3 soilAll = mix(cling, mix(cs.rgb, cTop.rgb, vGndRock.w), smoothstep(0.2, 0.55, bw.y));
          albedo = mix(mix(rockAll, albedo, bw.y), soilAll, cover * mix(0.92, 1.0, bw.y));
          vec2 tY = mix(nyR.xy, nTop.xy, topMix) * 2.0 - 1.0;
          vec2 tX = (nx.xy * 2.0 - 1.0) * (1.0 - 0.7 * cover) * uGndRelief, tZ = (nz.xy * 2.0 - 1.0) * (1.0 - 0.7 * cover) * uGndRelief;
          float cav = mix(1.0, (nx.z * bw.x + nz.z * bw.z) / max(side, 1e-3), side * (1.0 - cover) * min(uGndRelief, 1.0));
          // whiteout blend: the texture gradients are already world-space gradients along the two projected axes
          vec3 n = vec3(0.0);
          n += bw.x * vec3(wn.x * sqrt(max(1.0 - dot(tX, tX), 0.0)), wn.y + tX.y, wn.z + tX.x);
          n += bw.z * vec3(wn.x + tZ.x, wn.y + tZ.y, wn.z * sqrt(max(1.0 - dot(tZ, tZ), 0.0)));
          n += bw.y * vec3(wn.x + tY.x, wn.y * sqrt(max(1.0 - dot(tY, tY), 0.0)), wn.z + tY.y);
          gndN = normalize(n);
          gndWet = vGndRock.y;
          albedo *= mix(1.0, 0.42, gndWet);
          gndAO = vGndRock.x * (0.55 + 0.45 * cav);
          diffuseColor.rgb *= albedo * (0.62 + 0.38 * gndAO);
        }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, ${fxOff('wet') ? '0.55' : '0.30'}, gndWet);`)   // fx：湿岩更光滑（水膜），配合环境反射探针才有湿的高光
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gndN, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gndAO; reflectedLight.indirectSpecular *= gndAO * gndAO;');   // 凹处、被盖住的地方也看不到环境：环境反射一并压暗
  };
  mat.customProgramCacheKey = () => 'ground-rock';
  return mat;
}

// ---------------------------------------------------------------- 高度场的环境遮蔽
/**
 * 规则（可以不等距）网格高度场的环境遮蔽：H[j][i] 是 (xs[i], zs[j]) 处的高度。每个顶点朝 8 个方向各看几步，
 * 取最高的仰角当地平线，敞开的天空比例就是遮蔽值。返回 Float32Array（行优先，0..1，1 = 完全敞开）。
 */
export function heightfieldAO(H, xs, zs, steps = [1, 2, 4, 7, 12]) {
  const nx = xs.length, nz = zs.length, out = new Float32Array(nx * nz), ns = steps.length;
  const dirs = [1, 0, 1, 1, 0, 1, -1, 1, -1, 0, -1, -1, 0, -1, 1, -1];
  for (let j = 0; j < nz; j++) {
    const row = H[j], zj = zs[j];
    for (let i = 0; i < nx; i++) {
      const h0 = row[i], xi = xs[i];
      let sum = 0;
      for (let k = 0; k < 16; k += 2) {
        const dx = dirs[k], dz = dirs[k + 1];
        let tan = 0;
        for (let q = 0; q < ns; q++) {
          const ii = i + dx * steps[q], jj = j + dz * steps[q];
          if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) break;
          const dh = H[jj][ii] - h0;
          if (dh <= 0) continue;
          const ex = xs[ii] - xi, ez = zs[jj] - zj, d2 = ex * ex + ez * ez;
          if (d2 > 3600) break;
          const t = dh / Math.sqrt(d2);
          if (t > tan) tan = t;
        }
        sum += 1 - tan / Math.sqrt(1 + tan * tan);       // 1 - sin(地平线仰角)
      }
      out[j * nx + i] = sum / 8;
    }
  }
  return out;
}

// ---------------------------------------------------------------- 石头
/** 一块低面数的石头：压扁、切过几刀的二十面体，约 1 米大小，原点在底部略靠里（埋进地面一点）。 */
export function boulderGeometry(seed = 1) {
  const g = new THREE.IcosahedronGeometry(0.5, 1).toNonIndexed();
  const p = g.attributes.position, v = new THREE.Vector3();
  const planes = [];
  for (let k = 0; k < 5; k++) {
    const a = hash2(k, seed) * Math.PI * 2, e = (hash2(k, seed + 5) - 0.3) * 1.2;
    planes.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), 0.30 + 0.14 * hash2(k, seed + 9)]);
  }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const [nx, ny, nz, d] of planes) { const s = v.x * nx + v.y * ny + v.z * nz - d; if (s > 0) v.addScaledVector({ x: nx, y: ny, z: nz }, -s); }
    p.setXYZ(i, v.x * 1.25, v.y * 0.8 + 0.28, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- 高度场网格（图二、图三用；图一的在 valley/terrain.js 里）
/**
 * 把高度函数做成一张带平滑法线的网格，配 groundMaterial 用。xs、zs：取样点（递增，可以不等距）；height(x, z)：高度。
 * mask(o, x, y, z, slope, occ, nx, nz)：给这个顶点填 o.cover / o.wet / o.gravel（0..1）和 o.r / o.g / o.b（色调，缺省 1）；
 *   slope 坡度，occ 0..1 凹处小，nx / nz 法线的水平分量。skip(x, z)：返回 true 的格子不出三角形。
 * 返回 THREE.Mesh（投影、受影）；mesh.userData.H 是高度数组（行优先）。
 */
export function fieldMesh(material, { xs, zs, height, mask = null, skip = null, cast = true, aoSteps = undefined }) {
  const nx = xs.length, nz = zs.length, H = [];
  for (let j = 0; j < nz; j++) { const row = new Float32Array(nx); for (let i = 0; i < nx; i++) row[i] = height(xs[i], zs[j]); H.push(row); }
  const ao = heightfieldAO(H, xs, zs, aoSteps);
  const pos = new Float32Array(nx * nz * 3), nrm = new Float32Array(nx * nz * 3), rock = new Float32Array(nx * nz * 4), col = new Float32Array(nx * nz * 3);
  const o = {};
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = xs[i], z = zs[j], h = H[j][i];
    const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
    const hx = (H[j][i1] - H[j][i0]) / (xs[i1] - xs[i0]), hz = (H[j1][i] - H[j0][i]) / (zs[j1] - zs[j0]);
    const slope = Math.hypot(hx, hz), inv = 1 / Math.sqrt(1 + slope * slope);
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    nrm[k * 3] = -hx * inv; nrm[k * 3 + 1] = inv; nrm[k * 3 + 2] = -hz * inv;
    const plane = 1 - 0.5 * slope / Math.sqrt(slope * slope + 2.5), open = Math.min(1, ao[k] / plane), occ = open * open;
    o.cover = 1 - smooth(0.7, 1.9, slope); o.wet = 0; o.gravel = 0; o.r = o.g = o.b = 1;
    if (mask) mask(o, x, h, z, slope, occ, -hx * inv, -hz * inv);
    rock[k * 4] = occ; rock[k * 4 + 1] = o.wet; rock[k * 4 + 2] = o.cover; rock[k * 4 + 3] = o.gravel;
    col[k * 3] = o.r; col[k * 3 + 1] = o.g; col[k * 3 + 2] = o.b;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (skip && skip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    if (Math.abs(H[j][i] - H[j + 1][i + 1]) <= Math.abs(H[j][i + 1] - H[j + 1][i])) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('aRock', new THREE.BufferAttribute(rock, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = cast; mesh.receiveShadow = true; mesh.userData.H = H;
  return mesh;
}

/**
 * 一块圆浑的大石头（溪边被水磨过的那种）：球面按低频噪声鼓凹、底部压平，半径约 1。带 aRock（裸岩）和 color，配 groundMaterial 用。
 * seed 决定形状；flat：压扁的程度；under：赤道以下那一半的深度（相对 flat，缺省 0.45；埋进地里的大石头给大一点，免得架空）。
 */
export function roundBoulderGeometry(seed = 1, { flat = 0.75, seg = 28, under = 0.45 } = {}) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position, v = new THREE.Vector3(), s = seed * 17.3;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // 三个方向上各取一张二维噪声相乘相加，接缝处连续
    const n = fbm2(v.x * 1.3 + s, v.y * 1.3 - s, 3) * 0.5 + fbm2(v.y * 1.3 + s * 0.7, v.z * 1.3 + 3, 3) * 0.5 + fbm2(v.z * 1.3 - s, v.x * 1.3 + 9, 3) * 0.5;
    const f = facet2(v.x * 2.1 + s, v.z * 2.1 + v.y * 1.7, seed, 0.5);
    const r = 1 + n * 0.22 + f.h * 0.07;
    v.multiplyScalar(r);
    v.y = v.y > 0 ? v.y * flat : v.y * flat * under;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const n = p.count, rock = new Float32Array(n * 4), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = p.getY(i);
    rock.set([0.55 + 0.45 * smooth(-0.3, 0.35, y), 0, 0.12 * smooth(0.1, -0.3, y), 0], i * 4);       // 贴地的一圈暗一点、略有苔
    col.set([1, 1, 1], i * 3);
  }
  g.setAttribute('aRock', new THREE.BufferAttribute(rock, 4));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** 把几块带 aRock / color 的索引几何体各按自己的矩阵摆好、并成一个（一次绘制）。parts：[{ geometry, matrix }]。 */
export function mergeRocks(parts) {
  let nv = 0, ni = 0;
  for (const p of parts) { nv += p.geometry.attributes.position.count; ni += p.geometry.index.count; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), rock = new Float32Array(nv * 4), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const p of parts) {
    const g = p.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count;
    nm.getNormalMatrix(p.matrix);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(p.matrix); pos.set([v.x, v.y, v.z], (vo + i) * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nrm.set([v.x, v.y, v.z], (vo + i) * 3);
    }
    rock.set(g.attributes.aRock.array, vo * 4); col.set(g.attributes.color.array, vo * 3);
    const I = g.index.array; for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo;
    vo += n; io += I.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('aRock', new THREE.BufferAttribute(rock, 4)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

// ---------------------------------------------------------------- 石铺地面（近景）
// 可平铺的"石板面"：细颗粒、麻点、淡淡的云斑。pass 0：反照率 + 高度；pass 1：法线 xy（rg）、落叶（b）、落叶的随机数（a）。
const STONE_FRAG = /* glsl */`
  uniform float uTile; uniform int uPass;
  float stoneH(vec2 p, out vec3 info) {
    vec2 q = p / uTile;
    float h = (rvFbm(q * 6.0, vec2(6.0), 4) - 0.5) * 0.010;                   // gentle waviness of a sawn / worn face
    vec3 pit = rvWorley(q * 70.0, vec2(70.0));
    float pits = (1.0 - smoothstep(0.05, 0.22, pit.x)) * step(0.90, pit.z);   // small pits
    h -= pits * 0.004;
    h += (rvFbm(q * 180.0, vec2(180.0), 3) - 0.5) * 0.0022;                   // grain
    float chip = smoothstep(0.62, 0.70, rvFbm(q * 14.0 + 7.0, vec2(14.0), 3));   // shallow flaked patches
    h -= chip * 0.0025;
    info = vec3(pits, chip, rvFbm(q * 5.0 + 3.0, vec2(5.0), 4));
    return h;
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / uSize, p = uv * uTile, q = p / uTile;
    vec3 info, i2; float h = stoneH(p, info);
    float e = uTile / uSize.x;
    float hx = stoneH(p + vec2(e, 0.0), i2) - stoneH(p - vec2(e, 0.0), i2), hy = stoneH(p + vec2(0.0, e), i2) - stoneH(p - vec2(0.0, e), i2);
    if (uPass == 0) {
      float speck = rvFbm(q * 260.0, vec2(260.0), 2), dark = smoothstep(0.62, 0.75, rvFbm(q * 95.0 + 5.0, vec2(95.0), 2));
      vec3 c = mix(vec3(0.43, 0.42, 0.40), vec3(0.54, 0.525, 0.49), info.z);                 // light grey, slightly warm
      c = mix(c, vec3(0.50, 0.47, 0.41), smoothstep(0.5, 0.8, rvFbm(q * 9.0 + 11.0, vec2(9.0), 3)) * 0.5);   // faint ochre clouds
      c *= 0.90 + 0.20 * speck;
      c *= 1.0 - 0.10 * dark - 0.12 * info.x - 0.08 * info.y;
      gl_FragColor = vec4(c, clamp(h * 40.0 + 0.5, 0.0, 1.0));
    } else {
      vec3 n = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0));
      // fallen leaves: pointed blades (wider towards the stalk) with a stalk and a midrib, each with its own size and turn; about half the cells have one
      vec2 lq = q * 11.0, li = floor(lq), lfr = lq - li;
      float leaf = 0.0, lid = 0.0, aa = 11.0 / uSize.x * 1.5;
      for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
        vec2 g = vec2(float(a), float(b)), c = mod(li + g, 11.0);
        float r0 = rvHash(c + 3.0);
        if (r0 < 0.45) continue;
        vec2 d = lfr - g - (vec2(rvHash(c), rvHash(c + 37.0)) * 0.6 + 0.2);
        float an = rvHash(c + 91.0) * 6.2831853, ca = cos(an), sa = sin(an);
        vec2 l = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
        float L = 0.24 + 0.22 * rvHash(c + 53.0), W = L * (0.36 + 0.16 * rvHash(c + 17.0));
        l.y += 0.18 * L * (l.x / L) * (l.x / L) * (rvHash(c + 29.0) - 0.5);          // a slight curl
        float t = l.x / L, hw = W * max(0.0, 1.0 - t * t) * (1.0 - 0.3 * t);
        float blade = smoothstep(-aa, aa, hw - abs(l.y)) * step(abs(t), 1.0);
        float stalk = smoothstep(-aa, aa, 0.012 - abs(l.y)) * step(1.0, -t) * step(-t, 1.25);
        float rib = (1.0 - smoothstep(0.0, aa * 1.5, abs(l.y))) * step(abs(t), 0.9);
        float cov = max(blade * (1.0 - 0.35 * rib), stalk * 0.8);
        if (cov > leaf) { leaf = cov; lid = r0; }
      }
      gl_FragColor = vec4(n.xy * 0.5 + 0.5, leaf, lid);
    }
  }
`;
let stoneCache = null;
/** 石板面的贴图（只烘一次）：{ stone, stoneN }，一格 1.8 米。 */
export function stoneTextures(renderer) {
  if (!stoneCache) {
    const [stone, stoneN] = [0, 1].map((pass) => bakeTexture(renderer, { width: 1024, height: 1024, fragment: STONE_FRAG, srgb: pass === 0, repeat: true, anisotropy: 16,
      uniforms: { uTile: { value: 1.8 }, uPass: { value: pass } } }));
    stoneCache = { stone, stoneN };
  }
  return stoneCache;
}

/**
 * 弧形石铺地面的材质（朝上的平面用）：同心的环 + 每环放射状的拼缝，最外一圈是路缘石。
 *   center [x, z]、radius：圆心和外半径；ring：每环的宽度（米）；slab：每块石板沿环的长度；kerb：路缘石的宽度；joint：缝宽。
 * 拼缝是在片元里按像素盖住多少解析地算的（远处、掠射角下缝比像素细，按盖住的比例淡掉，不闪）；缝边有一道倒角的法线；
 * 每块石板的明暗、冷暖、朝向都略有差别，石面的颗粒来自平铺贴图（每块石板各取一处）；缝里、靠外沿是苔和泥，零星有落叶。
 */
export function pavingMaterial(renderer, { center = [0, 0], radius = 30, ring = 2.4, slab = 3.1, kerb = 0.5, joint = 0.04, leaves = 1, aged = true, damp = 0.22, pool = 0.35 } = {}) {
  const st = stoneTextures(renderer), rt = rockTextures(renderer);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 });
  // fx：aged = 老化改变表面本身（裂缝、崩边、麻坑、磨光 / 潮湿处的粗糙度）；damp 潮湿斑的多少（0 = 没有）、pool 最湿处积水的程度。地址加 ?fxoff=crack 关掉
  const AGED = aged && !fxOff('crack');
  mat.onBeforeCompile = (sh) => {
    if (AGED) sh.fragmentShader = '#define PAV_AGED\n' + sh.fragmentShader;
    Object.assign(sh.uniforms, {
      tPavStone: { value: st.stone }, tPavStoneN: { value: st.stoneN }, tPavSoil: { value: rt.soil },
      uPavA: { value: new THREE.Vector4(center[0], center[1], radius, kerb) }, uPavB: { value: new THREE.Vector4(ring, slab, joint / 2, leaves) },
      uPavAge: { value: new THREE.Vector2(damp, pool) },
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPavPos;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n  vPavPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
        uniform sampler2D tPavStone, tPavStoneN, tPavSoil;
        uniform vec4 uPavA, uPavB;
        varying vec3 vPavPos;
        vec3 pavN; float pavRough; float pavWet = 0.0;
        uniform vec2 uPavAge;
        float pavHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float pavNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(pavHash(i), pavHash(i + vec2(1.0, 0.0)), f.x), mix(pavHash(i + vec2(0.0, 1.0)), pavHash(i + vec2(1.0, 1.0)), f.x), f.y); }
        // how much of a pixel of width fw a line of half-width a covers, d = distance from the line's centre; pitch = spacing of the lines
        float pavLine(float d, float a, float fw, float pitch) {
          float h = max(fw * 0.5, 1e-5);
          float c = clamp((min(d + h, a) - max(d - h, -a)) / (2.0 * h), 0.0, 1.0);
          // a joint is a recess: seen at a grazing angle it reads darker than the area it covers
          return max(sqrt(c), 2.0 * a / pitch * smoothstep(0.5 * pitch, 1.5 * pitch, fw));
        }`)
      .replace('#include <map_fragment>', /* glsl */`
        {
          vec2 pp = vPavPos.xz - uPavA.xy; float r = length(pp), th = atan(pp.y, pp.x);
          vec2 er = pp / max(r, 1e-4), et = vec2(-er.y, er.x);
          vec2 dx = dFdx(vPavPos.xz), dy = dFdy(vPavPos.xz);
          float fwR = abs(dot(dx, er)) + abs(dot(dy, er)), fwT = abs(dot(dx, et)) + abs(dot(dy, et));
          float rr = uPavA.z - r, ringId, f, ringW, slabLen, rc;
          if (rr < uPavA.w) { ringId = -1.0; ringW = uPavA.w; f = rr / ringW; slabLen = 1.25; rc = uPavA.z - 0.5 * uPavA.w; }
          else { float u = (rr - uPavA.w) / uPavB.x; ringId = floor(u); f = u - ringId; ringW = uPavB.x; slabLen = uPavB.y * (0.8 + 0.5 * pavHash(vec2(ringId, 7.0))); rc = uPavA.z - uPavA.w - (ringId + 0.5) * ringW; }
          float dR = min(f, 1.0 - f) * ringW;
          float n = max(3.0, floor(6.2831853 * max(rc, 0.5) / slabLen + 0.5));
          float a = th / 6.2831853 * n + pavHash(vec2(ringId, 3.0)), sid = floor(a), fa = a - sid;
          float dT = min(fa, 1.0 - fa) * 6.2831853 * r / n;
          vec2 id = vec2(mod(sid, n), ringId);
          float h1 = pavHash(id), h2 = pavHash(id + 17.0), h3 = pavHash(id + 41.0);
          float jw = uPavB.z * (0.7 + 0.8 * h3);
          float joint = max(pavLine(dR, jw, fwR, ringW), pavLine(dT, jw, fwT, slabLen));
          // stone face: every slab takes its own patch of the tiling texture
          vec2 uv = vPavPos.xz / 1.8, off = vec2(h1, h2) * 7.0;
          vec2 gx = dFdx(uv), gy = dFdy(uv);
          vec4 sc = textureGrad(tPavStone, uv + off, gx, gy), sn = textureGrad(tPavStoneN, uv + off, gx, gy);
          vec4 big = texture2D(tPavStone, vPavPos.xz / 7.3 + 0.37);
          vec3 albedo = sc.rgb * (0.80 + 0.40 * big.a) * (0.78 + 0.44 * h1 * h1);
          albedo *= mix(vec3(1.03, 1.0, 0.95), vec3(0.96, 1.0, 1.05), h2);                  // a little warmer or cooler, slab to slab
          // dirt and moss: in the joints, around them, and towards the outer edge
          vec4 soil = texture2D(tPavSoil, vPavPos.xz / 5.1);
          float nearJ = 1.0 - smoothstep(0.0, 0.16, min(dR, dT));
          float edge = 1.0 - smoothstep(0.3, 2.6, rr);
          float dirt = smoothstep(0.50, 0.75, soil.a * 0.9 + nearJ * 0.35 + edge * 0.45 + (big.a - 0.5) * 0.3 - 0.18);
          albedo = mix(albedo, mix(vec3(0.095, 0.085, 0.050), vec3(0.075, 0.095, 0.040), soil.g * 4.0), dirt * 0.8);
          albedo = mix(albedo, vec3(0.040, 0.038, 0.030), joint * 0.95);
          // the worn, slightly dished middle of a slab is paler than its edges
          albedo *= 0.90 + 0.10 * smoothstep(0.0, 0.35, min(dR, dT));
          // fallen leaves, more of them near the edge and where the dirt is
          float lf = sn.b * step(1.0 - uPavB.w * (0.14 + 0.45 * edge + 0.3 * dirt), sn.a) * (1.0 - joint);
          // leaves are 5..13 cm long: fade them only when the narrow side of a pixel is coarser than that
          lf *= 1.0 - smoothstep(0.035, 0.09, min(fwR, fwT));
          float lc = fract(sn.a * 7.0);
          albedo = mix(albedo, lc < 0.5 ? mix(vec3(0.30, 0.15, 0.035), vec3(0.42, 0.22, 0.05), lc * 2.0) : mix(vec3(0.46, 0.33, 0.07), vec3(0.36, 0.30, 0.10), lc * 2.0 - 1.0), lf * 0.95);
          diffuseColor.rgb *= albedo;
          // normal: grain from the texture, a small tilt per slab, a chamfer along the joints (it fades when the joint goes sub-pixel)
          vec2 g = (sn.xy * 2.0 - 1.0) * 1.4 + (vec2(h2, h3) - 0.5) * 0.02;
          float bevR = (1.0 - smoothstep(jw, jw + 0.03, dR)) * clamp(1.0 - fwR / 0.06, 0.0, 1.0);
          float bevT = (1.0 - smoothstep(jw, jw + 0.03, dT)) * clamp(1.0 - fwT / 0.06, 0.0, 1.0);
          g += er * bevR * (f < 0.5 ? -0.55 : 0.55) + et * bevT * (fa < 0.5 ? 0.55 : -0.55);
          pavRough = mix(0.86, 0.97, max(dirt, joint));
          #ifdef PAV_AGED
          {
            // ---- fx: age that changes the surface, not only its colour (cracks, chipped edges, worn / damp patches)
            vec2 P2 = vPavPos.xz; float fwm = max(fwR, fwT), dj = min(dR, dT);
            float nearFade = 1.0 - smoothstep(0.012, 0.05, fwm);           // fine detail only where a pixel is finer than ~1-5 cm
            // chipped slab edges: the arris is broken away in ragged bites (some slabs much more than others), freshly exposed stone is paler, the hollow holds dirt
            float cn = pavNoise(P2 * 9.0 + id * 3.7) * 0.6 + pavNoise(P2 * 27.0) * 0.4;
            float chipW = (0.012 + 0.07 * step(0.78, h2) + 0.03 * h1) * smoothstep(0.42, 0.75, cn);
            float chip = (1.0 - smoothstep(jw + chipW * 0.35, jw + chipW, dj)) * step(1e-4, chipW) * nearFade;
            diffuseColor.rgb *= mix(1.0, 0.62 + 0.55 * pavNoise(P2 * 41.0), chip * 0.85);
            g += (er * (f < 0.5 ? -1.0 : 1.0) * step(dR, dT) + et * (fa < 0.5 ? 1.0 : -1.0) * step(dT, dR)) * chip * 0.5;
            // cracks: about a quarter of the slabs carry one, running across the slab with a wobble; a few have a second, branching one
            float su = (fa - 0.5), sv = (f - 0.5);                           // slab-local, -0.5..0.5 along / across the ring
            float lenT = 6.2831853 * r / n;
            float c1 = step(0.74, pavHash(id + 5.3)), c2 = step(0.93, pavHash(id + 9.1));
            float wob = (pavNoise(vec2(su * 5.0 + h1 * 9.0, h2 * 7.0)) - 0.5) * 0.30 + (pavNoise(vec2(su * 19.0, h3 * 5.0)) - 0.5) * 0.07;
            float path1 = (h3 - 0.5) * 0.5 + (h1 - 0.5) * 0.9 * su + wob;
            float d1 = abs(sv - path1) * ringW;
            float wob2 = (pavNoise(vec2(sv * 6.0 + h2 * 4.0, h1 * 3.0)) - 0.5) * 0.25;
            float d2 = abs(su - ((h2 - 0.5) * 0.4 + wob2)) * lenT + 1e3 * step(sv, path1);   // the branch starts at the first crack and runs to one side only
            float cw = 0.0016 + 0.0022 * h2;
            float crack = max(c1 * pavLine(d1, cw, fwR, ringW), c2 * pavLine(d2, cw * 0.8, fwT, lenT)) * (1.0 - joint);
            crack *= 1.0 - smoothstep(0.02, 0.07, fwm);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.032, 0.026), crack * 0.9);
            float lip1 = c1 * (1.0 - smoothstep(cw, cw + 0.02, d1)) * nearFade;                   // the stone dips toward the crack
            g += er * lip1 * sign(sv - path1) * 0.35;
            diffuseColor.rgb *= 1.0 - 0.18 * c1 * (1.0 - smoothstep(0.0, 0.07, d1)) * nearFade;      // dirt held along it
            // shallow pits where the face has spalled
            float pit = smoothstep(0.80, 0.86, pavNoise(P2 * 31.0 + 4.0) * 0.7 + pavNoise(P2 * 7.0) * 0.3) * nearFade * (1.0 - joint);
            diffuseColor.rgb *= 1.0 - 0.35 * pit;
            // roughness is not uniform: the trodden middle of a slab is polished, slab to slab it differs, dirt and broken stone are matt
            float worn = smoothstep(0.05, 0.5, dj) * (0.5 + 0.5 * big.a);
            pavRough = mix(0.90, 0.64, worn * (0.35 + 0.65 * h3));
            pavRough = mix(pavRough, 0.97, max(max(dirt, joint), max(chip, max(crack, pit))));
            // damp: low places stay wet after the mist from the falls - darker, and a film of water fills the grain (smooth, mirror-like at grazing angles)
            float dn = pavNoise(P2 / 2.7 + 11.0) * 0.55 + pavNoise(P2 / 0.9 + 3.0) * 0.30 + pavNoise(P2 / 0.23) * 0.15;
            float dampAmt = uPavAge.x;
            float damp = smoothstep(0.60 - 0.10 * dampAmt, 0.72 - 0.10 * dampAmt, dn + 0.10 * nearJ - 0.06 * worn) * step(0.001, dampAmt);
            float pool = smoothstep(0.74, 0.80, dn + 0.12 * nearJ) * uPavAge.y;   // the wettest spots hold a little standing water
            damp *= 1.0 - 0.8 * lf;
            diffuseColor.rgb *= mix(1.0, 0.72, damp);
            pavRough = mix(pavRough, mix(0.40, 0.12, pool), damp * (1.0 - 0.7 * max(dirt, chip)));
            g *= 1.0 - 0.75 * damp * max(pool, 0.4);
            pavWet = damp;
          }
          #endif
          pavN = normalize(vec3(-g.x, 1.0, -g.y));
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pavRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(pavN, 0.0)).xyz);');
  };
  mat.customProgramCacheKey = () => 'paving-arc' + (AGED ? '-aged' : '');
  return mat;
}
