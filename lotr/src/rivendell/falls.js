// Rivendell 各场景共用的水：瀑布（成股的落水条带）、水雾（无状态的面片粒子）、水面（河、潭）。与具体布局无关。
// 全部几何和贴图在载入时由代码现算；随时间动的东西只依赖 stage.time（t 的纯函数，可按 loop 秒无缝循环）。
//
// 接口：
//   waterLight(stage, { shade, sunGain }) → { uniforms, update(), sunDir() }：太阳和天光的 uniform（每帧从 stage.sun / stage.hemi 取，不另设光）。
//                                        一个场景建一个，传给下面三个零件；在 Group 的 userData.update 里调 update()。
//   fallMesh(strands, light, opts)    → Mesh：一条瀑布（可以有多股）。strand = { pts, width, flow, spray, foam, wander, breaks, fadeIn, fadeOut, v0, g, vT, seed }
//   mistField(emitters, light, opts)  → Mesh（实例化的面片）：雾团 / 雾带。emitter = { at | path, spread, n, r, squash, life, vel, velJit, opacity, turb }
//   waterSurface(pts, widths, light, opts) → Mesh：沿一条水平路径铺开的水面（河、潭），带流动的波纹和白水。（远景用）
//   streamSurface(pts, widths, light, opts) → Mesh：近景的山溪。水深由调用者给的溪床函数在载入时烘成图：浅处透底、石头后拖白水、岸边淡出。
//   depthPass(mesh, cut)              → Mesh：给近景的落水 / 溪流配的"只写深度"的一遍（和植被的轮廓过渡配合，见函数说明）。
//   terrainShade(height, sunDir, opts) → (x, y, z) => 0 | 1：载入时查某一点被地形挡没挡住太阳（给上面几样的 lit 用）。
//   随时间动的东西周期都取成 opts.loop（场景循环的秒数，缺省 16）的约数。
// 这三样都是半透明、不写深度、不投影。绘制次序由调用者用 renderOrder 定（远的先画；同一条瀑布先画条带再画雾）。
//
// 做法（调研见回报）：
//   瀑布  条带在顶点着色器里绕自身切线转向镜头；贴图的纵坐标不是"沿程多少米"而是"落到这里用了多少秒"（τ），
//         图案按 τ − t 滚动：水越落越快，纹理自然被拉长成丝，速度是物理量（v0、g、vT），不会像匀速滚动的贴图。
//         覆盖度 = 流量 × 横向剖面 + 成股噪声 − 阈值：流量大的地方是整片白，流量小的地方只剩最强的几股，边缘自然参差。
//         spray（0..1）把这一段从"成股的水"换成"被风吹散的雾幕"（软、慢、低对比）。
//   水雾  每个粒子的位置、大小、透明度都是 fract(t / life + phase) 的函数（无状态）；面片朝向镜头，深度往镜头方向推一个半径、
//         贴近地面的部分按高度淡出（场景深度在同一帧不能采样，做不了常规的软粒子）；形状由平铺噪声侵蚀，法线 = 球面 + 噪声梯度，按太阳方向受光。
//   受光  太阳被山挡没挡住，由调用者在载入时在 CPU 上算好（lit 回调），烘成顶点 / 实例属性；着色器里不查阴影图。
// 着色器源码里的注释只能用英文 ASCII。
import * as THREE from 'three';
import { rng } from './stage.js';

const U_TILE = 32;      // 条纹贴图横向一格 = 多少米
const T_TILE = 2;       // 条纹贴图纵向一格 = 多少秒的下落时间

// ---------------------------------------------------------------- 平铺噪声贴图（载入时烘，带 mipmap）
/** 平铺的噪声叠加（梯度噪声 + 一点值噪声：单用值噪声，取阈值后会露出方格）。octs：[[横向格数, 纵向格数, 幅度]…]。返回归一到 0..1 的 Float32Array(W × H)。 */
function bakeField(W, H, octs, seed) {
  const R = rng(seed), out = new Float32Array(W * H);
  const ix0 = new Int32Array(W), ix1 = new Int32Array(W), sx = new Float32Array(W), tx = new Float32Array(W);
  for (const [nx, ny, amp] of octs) {
    const lat = new Float32Array(nx * ny), gx = new Float32Array(nx * ny), gy = new Float32Array(nx * ny);
    for (let i = 0; i < lat.length; i++) { const a = R() * 6.2832; lat[i] = R(); gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    for (let x = 0; x < W; x++) { const f = x / W * nx, i = Math.floor(f), t = f - i; ix0[x] = i % nx; ix1[x] = (i + 1) % nx; tx[x] = t; sx[x] = t * t * t * (t * (t * 6 - 15) + 10); }
    for (let y = 0; y < H; y++) {
      const f = y / H * ny, j = Math.floor(f), ty = f - j, sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10), r0 = (j % ny) * nx, r1 = ((j + 1) % ny) * nx;
      for (let x = 0, k = y * W; x < W; x++, k++) {
        const i00 = r0 + ix0[x], i10 = r0 + ix1[x], i01 = r1 + ix0[x], i11 = r1 + ix1[x], u = tx[x], s = sx[x];
        const a = gx[i00] * u + gy[i00] * ty + 0.35 * lat[i00], b = gx[i10] * (u - 1) + gy[i10] * ty + 0.35 * lat[i10];
        const c = gx[i01] * u + gy[i01] * (ty - 1) + 0.35 * lat[i01], d = gx[i11] * (u - 1) + gy[i11] * (ty - 1) + 0.35 * lat[i11];
        out[k] += amp * (a + (b - a) * s + (c - a) * sy + (a - b - c + d) * s * sy);
      }
    }
  }
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < out.length; i++) { if (out[i] < lo) lo = out[i]; if (out[i] > hi) hi = out[i]; }
  const s = 1 / Math.max(1e-6, hi - lo);
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) * s;
  return out;
}
function dataTexture(W, H, channels, aniso) {
  const px = new Uint8Array(W * H * 4);
  for (let c = 0; c < 4; c++) { const f = channels[c]; for (let i = 0; i < W * H; i++) px[i * 4 + c] = Math.max(0, Math.min(255, Math.round(f[i] * 255))); }
  const tex = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = aniso; tex.colorSpace = THREE.NoColorSpace;   // 存的是遮罩和法线，不是颜色
  tex.needsUpdate = true;
  return tex;
}
let streakTex = null, cloudTex = null;
/** 条纹贴图 512²：R 细丝（横向细、纵向长）、G 团块（水头）、B 细碎的沫、A 云状（雾幕用）。 */
function streakTexture() {
  if (!streakTex) {
    const N = 512;
    streakTex = dataTexture(N, N, [
      bakeField(N, N, [[10, 1, 0.30], [22, 2, 0.28], [46, 3, 0.22], [96, 5, 0.20]], 11),
      bakeField(N, N, [[4, 3, 0.40], [8, 6, 0.30], [16, 12, 0.20], [32, 24, 0.10]], 23),
      bakeField(N, N, [[64, 24, 0.5], [128, 48, 0.5]], 37),
      bakeField(N, N, [[3, 3, 0.50], [6, 6, 0.25], [12, 12, 0.13], [24, 24, 0.07], [48, 48, 0.05]], 41),
    ], 8);
  }
  return streakTex;
}
/** 云团贴图 256²：R 密度、GB 密度的梯度（法线用，0.5 为零）、A 另一组频率的密度（侵蚀边缘用）。 */
function cloudTexture() {
  if (!cloudTex) {
    const N = 256;
    const d = bakeField(N, N, [[3, 3, 0.50], [6, 6, 0.25], [12, 12, 0.13], [24, 24, 0.07], [48, 48, 0.05]], 53);
    const e = bakeField(N, N, [[5, 5, 0.45], [10, 10, 0.28], [20, 20, 0.17], [40, 40, 0.10]], 67);
    // 梯度只取低频：高频的梯度当法线用会在雾面上打出一层细砂
    const dl = bakeField(N, N, [[3, 3, 0.55], [6, 6, 0.30], [12, 12, 0.15]], 53);
    const gx = new Float32Array(N * N), gy = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const xm = (x + N - 3) % N, xp = (x + 3) % N, ym = (y + N - 3) % N, yp = (y + 3) % N;
      gx[y * N + x] = 0.5 + (dl[y * N + xp] - dl[y * N + xm]) * 4.0;
      gy[y * N + x] = 0.5 + (dl[yp * N + x] - dl[ym * N + x]) * 4.0;
    }
    cloudTex = dataTexture(N, N, [d, gx, gy, e], 4);
  }
  return cloudTex;
}

// ---------------------------------------------------------------- 光
/** 水的受光。光本身全部取自舞台的空气（air.js 的 rvLight / rvSunVis：太阳 × 画外山影 + 天光 + 反弹光），这里只带两个微调的系数：
 *  sunGain 水和雾对太阳光的倍数、shade 对天光和反弹光的倍数（线性 rgb）。缺省都是 1：和周围的岩石、树用同一套光。 */
//  sunTint（线性 rgb，缺省 [1, 1, 1] = 不调）：水对阳光的颜色偏向——近景的白水在逆光里该是冷的青白，不该把金色的阳光原样反出来。
export function waterLight(stage, { shade = [1, 1, 1], sunGain = 1, sunTint = [1, 1, 1] } = {}) {
  const E = stage.env ? stage.env.uniforms : { tRvEnv: { value: null }, uRvEnv: { value: 0 } };   // 环境反射探针（fx/env.js）：水面的倒影取自它
  const uniforms = { tRvEnv: E.tRvEnv, uRvEnv: E.uRvEnv, uTime: stage.time, uShade: { value: new THREE.Color(...shade) }, uSunGain: { value: sunGain }, uSunTint: { value: new THREE.Color(...sunTint) } };
  const sunDir = () => (stage.sunDir ? stage.sunDir.clone() : stage.sun.position.clone().sub(stage.sun.target.position)).normalize();
  return { uniforms, update: () => {}, sunDir };
}
// goes AFTER #include <fog_pars_fragment>: rvLight / rvSunVis / RV_SUN come in with the air GLSL
const LIGHT_GLSL = /* glsl */`
  uniform vec3 uShade; uniform float uSunGain; uniform vec3 uSunTint;
  uniform samplerCube tRvEnv; uniform float uRvEnv;
  // what the water mirrors: the scene's own environment probe (fx/env.js; sky, lit trees, cliffs), blurred by lod; 'fallback' is the
  // analytic colour used before (and while the probe itself is being captured). k = how much of the probe to use (0..1).
  vec3 wtEnv(vec3 dir, float lod, vec3 fallback, float k) {
    if (uRvEnv * k < 0.001) return fallback;
    return mix(fallback, textureLod(tRvEnv, dir, lod).rgb, uRvEnv * k);
  }
  // GGX highlight of the sun on a rippled surface (N.H lobe, alpha = roughness^2), normalised so a mirror-smooth facet is very bright
  float wtGGX(vec3 N, vec3 V, vec3 L, float alpha) {
    vec3 H = normalize(V + L);
    float nh = max(dot(N, H), 0.0), a2 = alpha * alpha, d = nh * nh * (a2 - 1.0) + 1.0;
    return a2 / (3.14159 * d * d) * max(dot(N, L), 0.0);
  }
  #ifdef USE_FOG
  #define WT_SUN RV_SUN
  // water and mist are volumes of droplets: part of the sun light is scattered regardless of the facing (iso), the rest is wrapped lambert.
  // lit: sun visibility baked on the CPU (terrain); the air adds its own off-screen mountain shadow (rvSunVis).
  // fwd: extra forward scattering when looking toward the sun through the water (V = from the eye to the point)
  vec3 wtLight(vec3 P, vec3 N, vec3 V, float lit, float wrap, float iso, float fwd) {
    float vis = rvSunVis(P);
    float nl = dot(N, RV_SUN);
    float d = clamp((nl + wrap) / (1.0 + wrap), 0.0, 1.0);
    float f = max(dot(V, RV_SUN), 0.0); f *= f * f;
    vec3 amb = rvLight(P, N) - RV_SUN_COLOR * (max(nl, 0.0) * vis * 0.3183099);
    return RV_SUN_COLOR * uSunTint * (uSunGain * vis * lit * (mix(d, 1.0, iso) + fwd * f) * 0.3183099) + amb * uShade;
  }
  // the sun as seen from P (colour * visibility), for highlights
  vec3 wtSun(vec3 P, float lit) { return RV_SUN_COLOR * uSunTint * (uSunGain * rvSunVis(P) * lit); }
  vec3 wtSky(vec3 dir) { return rvSky(dir); }
  #else
  #define WT_SUN vec3(0.0, 1.0, 0.0)
  vec3 wtLight(vec3 P, vec3 N, vec3 V, float lit, float wrap, float iso, float fwd) { return vec3(0.3) * (0.4 + 0.6 * lit); }
  vec3 wtSun(vec3 P, float lit) { return vec3(lit); }
  vec3 wtSky(vec3 dir) { return vec3(0.5); }
  #endif
`;
const baseMaterial = (light, extra, vertexShader, fragmentShader) => new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...light.uniforms, ...extra },
  vertexShader, fragmentShader,
  transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
});

/**
 * 给一条瀑布 / 一段溪流（fallMesh、streamSurface 的返回值）配一遍"只写深度"的网格：不透明度超过 cut 的地方把深度写上。
 * 用在近景：水本身 renderOrder 排在植被的轮廓过渡（flora.js 的 'edge'，renderOrder 1）之前，这一遍排在水和它之间——
 * 水前面的枝叶边缘照常混合在水上，水后面的枝叶边缘被深度挡掉，不会透过水露出来。返回新的 Mesh（与原网格共用几何和 uniform）。
 */
export function depthPass(mesh, cut = 0.6) {
  const m = mesh.material;
  const mat = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, defines: { WT_DEPTH: cut.toFixed(3) },
    transparent: true, depthWrite: true, colorWrite: false, side: THREE.DoubleSide, fog: true });
  const d = new THREE.Mesh(mesh.geometry, mat);
  d.name = mesh.name + '-depth'; d.castShadow = false; d.receiveShadow = false; d.renderOrder = mesh.renderOrder + 0.5;
  return d;
}

/** 沿太阳方向在地面高度场上步进：(x, y, z) 被地形挡住返回 0，否则 1。height(x, z) 是地面高度；from / grow / steps 是起步距离、步长的放大率、步数。 */
export function terrainShade(height, sunDir, { from = 0.6, grow = 1.18, steps = 34, top = 1e4 } = {}) {
  const L = sunDir;
  return (x, y, z) => {
    for (let d = from, i = 0; i < steps; i++, d = d * grow + from * 0.25) {
      const qy = y + L.y * d;
      if (qy > top) break;
      if (height(x + L.x * d, z + L.z * d) > qy) return 0;
    }
    return 1;
  };
}

// ---------------------------------------------------------------- 路径重采样
const lerp = (a, b, t) => a + (b - a) * t;
/** 数组或常数在"控制点下标"k（可带小数）处的值。 */
const at = (v, k, dflt) => {
  if (v == null) return dflt;
  if (!Array.isArray(v)) return v;
  const i = Math.max(0, Math.min(v.length - 1, Math.floor(k))), j = Math.min(v.length - 1, i + 1);
  return lerp(v[i], v[j], Math.max(0, Math.min(1, k - i)));
};
/** 把控制点连成光滑曲线，按弧长每 step 米取一点。返回 [{ p: Vector3, tan: Vector3, s 弧长, k 控制点下标（带小数） }…]。 */
function resample(pts, step) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const M = Math.max(16, pts.length * 24), fine = [], acc = [0];
  for (let i = 0; i <= M; i++) fine.push(curve.getPoint(i / M));
  for (let i = 1; i <= M; i++) acc.push(acc[i - 1] + fine[i].distanceTo(fine[i - 1]));
  const L = acc[M], n = Math.max(2, Math.ceil(L / step)), out = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = L * i / n;
    while (j < M - 1 && acc[j + 1] < s) j++;
    const f = (s - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]), t = (j + f) / M;
    out.push({ p: fine[j].clone().lerp(fine[j + 1], f), tan: curve.getTangent(t).normalize(), s, k: t * (pts.length - 1) });
  }
  return out;
}
/** 一维的平滑噪声（确定性），约 -1..1。 */
function noise1(seed) {
  const R = rng(seed), v = Array.from({ length: 64 }, () => R() * 2 - 1);
  return (x) => { const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t); return lerp(v[((i % 64) + 64) % 64], v[(((i + 1) % 64) + 64) % 64], s); };
}

// ---------------------------------------------------------------- 瀑布
const FALL_VERT = /* glsl */`
  attribute vec3 aTan;
  attribute vec4 aUS;     // u (-1..1 across), s (m along), tau (s of fall time), half width (m)
  attribute vec4 aFx;     // flow, spray, foam, lit
  attribute vec4 aRnd;    // u scale, u offset, v offset, end fade
  attribute vec3 aSide;   // zero: the ribbon turns to face the camera; unit vector: fixed across direction, position already spread on the CPU
  uniform float uTTile; uniform float uPush;
  varying vec4 vUS; varying vec4 vFx; varying vec3 vTex; varying vec3 vSide; varying vec3 vToCam; varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 toCam = normalize(cameraPosition - wp);
    vec3 side = cross(toCam, aTan);
    side = dot(side, side) < 1e-5 ? vec3(1.0, 0.0, 0.0) : normalize(side);
    float fixedSide = step(0.25, dot(aSide, aSide));
    side = mix(side, aSide, fixedSide);
    wp += side * (aUS.x * aUS.w * (1.0 - fixedSide));
    vUS = aUS; vFx = aFx; vSide = side; vToCam = toCam; vWorld = wp;
    vTex = vec3(aUS.x * aRnd.x + aRnd.y, aUS.z / uTTile + aRnd.z, aRnd.w);
    vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    // a wide veil of spray is a volume, not a sheet: test its depth at its front so the rock behind does not cut through it
    vec4 pushed = projectionMatrix * viewMatrix * vec4(wp + toCam * (uPush + aFx.y * aUS.w * 0.7), 1.0);
    gl_Position.z = pushed.z / pushed.w * gl_Position.w;
    #include <fog_vertex>
  }
`;
// uRates: scroll rates of the three layers (tiles per second), each a whole number of tiles per loop so the loop is seamless
const FALL_FRAG = /* glsl */`
  uniform sampler2D tStreak; uniform float uTime; uniform vec3 uRates; uniform float uFwd; uniform float uSpeck; uniform float uSway;
  uniform float uOpacity; uniform float uSheer; uniform vec3 uWarm;
  varying vec4 vUS; varying vec4 vFx; varying vec3 vTex; varying vec3 vSide; varying vec3 vToCam; varying vec3 vWorld;
  #include <fog_pars_fragment>
  ${LIGHT_GLSL}
  void main() {
    float u = vUS.x;
    float flow = vFx.x, spray = vFx.y, foam = vFx.z, lit = vFx.w;
    vec4 c = texture2D(tStreak, vec2(vTex.x * 0.53 + 0.11, vTex.y * 0.45 - uTime * uRates.z));
    float ux = vTex.x + (c.g - 0.5) * uSway;      // the strands sway a little instead of running ruler straight
    vec4 a = texture2D(tStreak, vec2(ux, vTex.y - uTime * uRates.x));
    vec4 b = texture2D(tStreak, vec2(ux * 1.37 + 0.31, vTex.y * 0.81 + 0.17 - uTime * uRates.y));
    float cl = c.a;
    float strand = a.r * 0.6 + b.r * 0.4;
    float clump = a.g * 0.55 + b.g * 0.45;
    float cloud = cl * 0.65 + b.a * 0.35;
    float prof = 1.0 - u * u;
    float D = flow * prof * (0.55 + 0.45 * prof);
    // coherent water: where the flow is thin only the strongest strands survive, so the edges come out ragged
    float bodyW = D * 1.35 + (strand - 0.5) * 1.7 + (clump - 0.5) * 1.1 - 0.25;
    float aW = smoothstep(0.0, 0.55, bodyW);
    // wind-blown spray: soft, low contrast
    float bodyS = D * 1.5 + (cloud - 0.5) * 1.3 + (strand - 0.5) * 0.3 - 0.2;
    float aS = smoothstep(0.0, 1.0, bodyS) * 0.92;
    float alpha = mix(aW, aS, spray);
    // white water where the fall hits a ledge
    float fo = foam * prof * smoothstep(0.25, 0.65, cloud * 0.7 + a.b * 0.5);
    alpha = max(alpha, fo);
    // close up: loose drops and threads torn off the thin rim of the sheet
    alpha = max(alpha, uSpeck * smoothstep(0.62, 0.80, a.b * 0.55 + b.b * 0.45 + (clump - 0.5) * 0.3) * smoothstep(0.0, 0.25, D) * (1.0 - smoothstep(0.25, 0.6, D)));
    alpha *= smoothstep(0.0, 0.08, prof) * vTex.z;
    if (alpha < 0.004) discard;
    float thick = max(smoothstep(0.15, 1.3, mix(bodyW, bodyS, spray)), fo);
    // optional (defaults change nothing): overall opacity; sheer = thin water lets the rock behind show through; warm tint of the white
    alpha *= uOpacity * mix(1.0, 0.25 + 0.75 * smoothstep(0.1, 0.9, thick), uSheer);
    vec3 albedo = mix(vec3(0.58, 0.66, 0.70), vec3(0.90, 0.91, 0.90), thick) * uWarm;
    float silk = mix(0.60, 1.0, smoothstep(0.32, 0.68, a.r * 0.5 + b.r * 0.5)) * (0.80 + 0.36 * clump) * (0.94 + 0.12 * a.b);
    albedo *= mix(silk, 1.0, max(spray, fo) * 0.8);
    // the fall as a rounded column: the flank turned to the sun is brighter
    vec3 N = normalize(vToCam * sqrt(max(0.0, 1.0 - 0.8 * u * u)) + vSide * (u * 0.9));
    vec3 col = albedo * wtLight(vWorld, N, -vToCam, lit, 0.6, 0.35, uFwd);
    gl_FragColor = vec4(col, alpha);
    #ifdef WT_DEPTH
      if (alpha < WT_DEPTH) discard;
    #endif
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/**
 * 一条瀑布（可以有多股），一次绘制。strands 的每一项：
 *   pts      从上到下的控制点 [[x, y, z]…]（世界坐标）
 *   width    宽度（米）；数或与 pts 等长的数组（下同）
 *   flow     流量 0..1（缺省 1）：1 是整片白水，0.5 是分得开的几股，0.25 只剩几根丝
 *   spray    0..1（缺省 0）：这一段有多少已经散成雾幕（软、慢、低对比）
 *   foam     0..1（缺省 0）：砸在岩石上的白水（更实、更白，水在这里减速）
 *   wander   中心线左右游走的幅度（米，缺省 0）：细瀑沿岩缝拐来拐去
 *   breaks   0..1（缺省 0）：沿程断续的程度（流量被一条静态噪声调制；细丝瀑时断时续）
 *   fadeIn / fadeOut  顶端 / 底端多少米内淡出（缺省 3 / 6；是变透明，不是变细）
 *   v0, g, vT  出口流速（米 / 秒）、加速度、终速（缺省取 opts 里的）
 *   seed     这一股的随机种子
 * opts：{ v0 = 3, g = 9.8, vT = 16, step = 2.5（沿程多少米一段）, across = 8（横向几格）, facing = [0, 0, 1]（游走时"横向"取与它垂直的方向）,
 *         sideAt(p, tan) → 单位向量：给了就不再转向镜头，条带沿这个方向展开（贴着一面墙的宽幕）；project(v, u, spray)：把展开后的每个顶点就地挪到岩面前（改 v）,
 *         lit(x, y, z) → 0..1 这一点晒不晒得到太阳（缺省全晒到）, litStep = 10, rate = 1（纹理滚动的倍数）, seed,
 *         loop = 16（场景循环的秒数：三层纹理的滚动速度各取成"每个循环整数格"，循环处不跳）,
 *         近景用的：tile = 32（条纹贴图横向一格多少米；近处的小瀑布取 3–6）, tTile = 2（纵向一格是多少秒的下落时间）,
 *           scale = 1（游走、断续这些沿程花样的尺度倍数；十来米高的小瀑布取 0.1–0.2）, fwd = 0.5（逆光时透过水的前向散射）,
 *           speck = 0（0..1：薄边上甩出去的碎水）, sway = 0.04（各股左右摆的幅度，以贴图格为单位；tile 小的时候按比例减小）, push = 1（深度往镜头方向推多少米；紧贴着别的东西的细水取 0.05–0.2）,
 *         后加的（缺省都不改变原来的样子）：opacity = 1 整体不透明度, sheer = 0（0..1：薄处变透明，透出后面的岩面）, warm = [1, 1, 1] 水色的倍数（逆光里偏暖的白） }
 * 返回 Mesh（name 'fall'）。userData.tris 三角形数。
 */
export function fallMesh(strands, light, opts = {}) {
  const { step = 2.5, across = 8, facing = [0, 0, 1], lit = null, litStep = 10, rate = 1, seed = 1, sideAt = null, project = null,
    loop = 16, tile = U_TILE, tTile = T_TILE, scale = 1, fwd = 0.5, speck = 0, push = 1, sway = 0.04,
    opacity = 1, sheer = 0, warm = [1, 1, 1] } = opts;
  const rates = [0.5, 0.375, 0.125].map((r) => Math.max(1, Math.round(r * rate * loop)) / loop);   // 每层每个循环滚过整数格
  const R = rng(seed * 7919 + 13), F = new THREE.Vector3(...facing).normalize(), lat = new THREE.Vector3(), vtx = new THREE.Vector3();
  const pos = [], tan = [], us = [], fx = [], rnd = [], sides = [], idx = [];
  const box = new THREE.Box3();
  let maxW = 0;
  strands.forEach((S, si) => {
    const sd = (S.seed ?? si + 1) * 131 + seed * 17;
    const sam = resample(S.pts, step), n = sam.length, L = sam[n - 1].s;
    const nz = noise1(sd), nb = noise1(sd + 5);
    const v0 = S.v0 ?? opts.v0 ?? 3, g = S.g ?? opts.g ?? 9.8, vT = S.vT ?? opts.vT ?? 16;
    const fadeIn = S.fadeIn ?? 3, fadeOut = S.fadeOut ?? 6, wander = S.wander ?? 0, breaks = S.breaks ?? 0;
    const widths = sam.map((q) => at(S.width, q.k, 4));
    const meanHW = widths.reduce((a, b) => a + b, 0) / n / 2;
    const uScale = Math.max(0.03, meanHW / tile), uOff = R(), vOff = R();
    // 太阳：每 litStep 米算一次，线性插值
    const nl = Math.max(2, Math.ceil(L / litStep) + 1);
    const lits = lit ? Array.from({ length: nl }, (_, i) => { const q = sam[Math.min(n - 1, Math.round(i / (nl - 1) * (n - 1)))].p; return lit(q.x, q.y, q.z); }) : null;
    let tau = 0, v2 = v0 * v0;
    const base = pos.length / 3;
    sam.forEach((q, i) => {
      const spray = at(S.spray, q.k, 0), foam = at(S.foam, q.k, 0);
      if (i > 0) {
        const ds = q.s - sam[i - 1].s, dy = Math.max(0, sam[i - 1].p.y - q.p.y);
        v2 = Math.min(vT * vT, v2 + 2 * g * dy);
        v2 *= Math.pow(1 - 0.75 * foam, ds / 4);                       // 砸在岩石上：减速
        v2 = Math.max(v2, 1.5 * 1.5);
        tau += ds / (Math.sqrt(v2) * (1 - 0.6 * spray));                // 散成雾之后被空气托住，慢下来
      }
      // 中心线的游走（两端不动）
      if (wander > 0) {
        lat.crossVectors(q.tan, F); if (lat.lengthSq() < 1e-6) lat.set(1, 0, 0); lat.normalize();
        const env = Math.min(1, q.s / (12 * scale)) * Math.min(1, (L - q.s) / (12 * scale));
        q.p.addScaledVector(lat, wander * env * (nz(q.s / (23 * scale)) * 0.6 + nz(q.s / (7 * scale) + 9) * 0.4));
      }
      let flow = at(S.flow, q.k, 1);
      const fade = THREE.MathUtils.smoothstep(q.s / Math.max(0.01, fadeIn), 0, 1) * THREE.MathUtils.smoothstep((L - q.s) / Math.max(0.01, fadeOut), 0, 1);
      if (breaks > 0) flow *= 1 - breaks * THREE.MathUtils.smoothstep(nb(q.s / (18 * scale)) * 0.7 + nb(q.s / (7 * scale) + 3) * 0.3, -0.1, 0.5);
      const hw = widths[i] / 2, li = lits ? at(lits, i / (n - 1) * (nl - 1), 1) : 1;
      maxW = Math.max(maxW, hw); box.expandByPoint(q.p);
      const sd = sideAt ? sideAt(q.p, q.tan) : null;
      for (let c = 0; c <= across; c++) {
        const u = c / across * 2 - 1;
        if (sd) {   // 固定朝向：在这里就把宽度展开，再让调用者把每个顶点贴到岩面上
          vtx.copy(q.p).addScaledVector(sd, u * hw);
          if (project) project(vtx, u, spray);
          pos.push(vtx.x, vtx.y, vtx.z); sides.push(sd.x, sd.y, sd.z); box.expandByPoint(vtx);
        } else { pos.push(q.p.x, q.p.y, q.p.z); sides.push(0, 0, 0); }
        tan.push(q.tan.x, q.tan.y, q.tan.z);
        us.push(u, q.s, tau, hw); fx.push(flow, spray, foam, li); rnd.push(uScale, uOff, vOff, fade);
      }
    });
    for (let i = 0; i + 1 < n; i++) for (let c = 0; c < across; c++) {
      const a = base + i * (across + 1) + c, b = a + 1, d = a + across + 1, e = d + 1;
      idx.push(a, d, e, a, e, b);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 3));
  geo.setAttribute('aUS', new THREE.Float32BufferAttribute(us, 4));
  geo.setAttribute('aFx', new THREE.Float32BufferAttribute(fx, 4));
  geo.setAttribute('aRnd', new THREE.Float32BufferAttribute(rnd, 4));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(sides, 3));
  geo.setIndex(idx);
  geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); geo.boundingSphere.radius += maxW + 1;   // 宽度是在着色器里展开的
  geo.boundingBox = box.clone().expandByScalar(maxW + 1);
  const mat = baseMaterial(light, { tStreak: { value: streakTexture() }, uRates: { value: new THREE.Vector3(...rates) }, uTTile: { value: tTile },
    uFwd: { value: fwd }, uSpeck: { value: speck }, uPush: { value: push }, uSway: { value: sway },
    uOpacity: { value: opacity }, uSheer: { value: sheer }, uWarm: { value: new THREE.Color(...warm) } }, FALL_VERT, FALL_FRAG);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'fall'; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.tris = idx.length / 3;
  return mesh;
}

// ---------------------------------------------------------------- 水雾
const MIST_VERT = /* glsl */`
  attribute vec4 aP0;     // origin xyz, phase
  attribute vec4 aVel;    // velocity xyz (m/s), life (s)
  attribute vec4 aSize;   // r0, r1, squash, rot0
  attribute vec4 aMisc;   // opacity, rot speed (rad per life), lit0, lit1
  attribute vec4 aExt;    // floor y, seed, turbulence (m), depth push (in radii)
  uniform float uTime;
  varying vec2 vQ; varying vec4 vA; varying vec4 vUv; varying vec3 vWorld; varying float vFloor;
  #include <fog_pars_vertex>
  void main() {
    float age = fract(uTime / aVel.w + aP0.w);
    float T = age * aVel.w, seed = aExt.y;
    vec3 c = aP0.xyz + aVel.xyz * T;
    c += aExt.z * vec3(sin(6.2832 * (age + seed)), 0.6 * sin(6.2832 * (age * 2.0 + seed * 3.7)), cos(6.2832 * (age + seed * 1.9)));
    float r = mix(aSize.x, aSize.y, sqrt(age));
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 wp = c + (right * position.x + up * (position.y * aSize.z)) * r;
    vQ = position.xy;
    float rot = aSize.w + aMisc.y * age, cs = cos(rot), sn = sin(rot);
    vec2 q = vec2(cs * position.x - sn * position.y, sn * position.x + cs * position.y);
    // two noise layers that slide against each other as the puff ages: the inside slowly turns over
    vUv = vec4(q * 0.34 + vec2(seed * 7.3, seed * 3.1) + vec2(0.0, -0.10 * age), q * 0.61 + vec2(seed * 1.7, seed * 9.2) + vec2(0.13 * age, 0.05 * age));
    float fade = smoothstep(0.0, 0.22, age) * (1.0 - smoothstep(0.55, 1.0, age));
    vA = vec4(aMisc.x * fade, mix(aMisc.z, aMisc.w, age), r, 0.55 * r * aSize.z + 1.0);
    vWorld = wp; vFloor = aExt.x;
    vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    // draw the flat card at the depth of the front of the sphere it stands for, so it does not cut into the rock behind it
    vec4 pushed = projectionMatrix * viewMatrix * vec4(wp + normalize(cameraPosition - wp) * (aExt.w * r), 1.0);
    gl_Position.z = pushed.z / pushed.w * gl_Position.w;
    #include <fog_vertex>
  }
`;
const MIST_FRAG = /* glsl */`
  uniform sampler2D tCloud;
  varying vec2 vQ; varying vec4 vA; varying vec4 vUv; varying vec3 vWorld; varying float vFloor;
  #include <fog_pars_fragment>
  ${LIGHT_GLSL}
  void main() {
    float r2 = dot(vQ, vQ);
    if (r2 >= 1.0) discard;
    float fall = 1.0 - r2; fall *= fall;
    vec4 n1 = texture2D(tCloud, vUv.xy), n2 = texture2D(tCloud, vUv.zw);
    float dens = n1.r * 0.6 + n2.a * 0.4;
    // a soft bell eaten by the noise from the rim inward: the outline is ragged, never a disc
    float a = smoothstep(0.0, 0.62, fall * (0.30 + 1.40 * dens) - 0.10);
    // fade toward the ground under the puff (no scene depth to do soft particles with)
    a *= smoothstep(0.0, 1.0, (vWorld.y - vFloor) / vA.w);
    float alpha = a * vA.x;
    if (alpha < 0.003) discard;
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 fwd = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
    vec2 g = (n1.gb - 0.5) * 1.6 + (n2.gb - 0.5) * 0.8 + vQ * 0.9;
    vec3 N = normalize(right * g.x + up * g.y + fwd * sqrt(max(0.05, 1.0 - r2)));
    // the side of the puff away from the sun sits in the puff's own shadow
    float self = mix(0.40, 1.0, smoothstep(-0.9, 0.6, dot(right * vQ.x + up * vQ.y, WT_SUN) + (dens - 0.5) * 1.2));
    vec3 col = vec3(0.80, 0.81, 0.81) * wtLight(vWorld, N, normalize(vWorld - cameraPosition), vA.y * self, 0.5, 0.25, 1.2) * (0.88 + 0.24 * n1.r);
    gl_FragColor = vec4(col, alpha);
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/**
 * 水雾：一批无状态的面片粒子，一次实例化绘制。emitters 的每一项：
 *   at | path   发生点 [x, y, z]，或一条折线 [[x, y, z]…]（沿线均匀撒：雾带）
 *   spread      发生点周围的散布半径 [sx, sy, sz]（米，缺省 [0, 0, 0]）
 *   n           粒子数
 *   r           半径（米）：[出生时, 消散时]
 *   squash      竖向压扁（缺省 0.7；> 1 是竖高的）
 *   life        寿命（秒，缺省 16）。给了 opts.loop 时取成 loop / 整数，循环才无缝
 *   vel         漂移速度 [vx, vy, vz]（米 / 秒，缺省 [0, 0, 0]）；velJit 每个粒子速度的随机幅度（0..1，缺省 0.35）
 *   opacity     单个粒子最浓时的不透明度（缺省 0.25）
 *   turb        沿途打转的幅度（米，缺省 r 的 8%）
 *   floor       false = 不做贴地淡出（悬在陡面前的小团水汽；贴地淡出会把它削成平底的圆盘）
 * opts：{ loop（秒）, sortFrom [x, y, z]（按离它的距离由远到近排好绘制顺序；镜头基本不动的场景给镜头位置）,
 *         lit(x, y, z) → 0..1, floorAt(x, z) → 地面高度（贴地的部分淡出）, push = 0.8（深度往镜头方向推多少个半径）, seed }
 * 返回 Mesh（name 'mist'）。userData.count 粒子数。
 */
export function mistField(emitters, light, opts = {}) {
  const { loop = 0, sortFrom = null, lit = null, floorAt = null, push = 0.8, seed = 1 } = opts;
  const R = rng(seed * 104729 + 7), tri = () => R() + R() - 1;
  const P = [];
  for (const E of emitters) {
    const sp = E.spread || [0, 0, 0], vel = E.vel || [0, 0, 0], jit = E.velJit ?? 0.35, r = E.r || [10, 16];
    let life = E.life ?? 16;
    if (loop > 0) life = loop / Math.max(1, Math.round(loop / life));
    const speed = Math.hypot(...vel);
    for (let i = 0; i < E.n; i++) {
      let o = E.at;
      if (E.path) { const k = R() * (E.path.length - 1), a = Math.min(E.path.length - 2, Math.floor(k)), f = k - a; o = E.path[a].map((v, c) => lerp(v, E.path[a + 1][c], f)); }
      const p0 = [o[0] + tri() * sp[0], o[1] + tri() * sp[1], o[2] + tri() * sp[2]];
      const v = vel.map((c) => c * (1 + tri() * jit) + tri() * speed * jit * 0.35);
      const k = 0.75 + R() * 0.55, r0 = r[0] * k, r1 = r[1] * k;
      const p1 = p0.map((c, a) => c + v[a] * life), pm = p0.map((c, a) => c + v[a] * life * 0.45);
      P.push({
        p0, v, life, phase: R(), r0, r1, squash: (E.squash ?? 0.7) * (0.85 + R() * 0.3), rot0: R() * 6.2832, rotV: tri() * 0.9,
        opacity: (E.opacity ?? 0.25) * (0.75 + R() * 0.5), turb: E.turb ?? r1 * 0.08, seed: R(),
        lit0: lit ? lit(...p0) : 1, lit1: lit ? lit(...p1) : 1,
        floor: floorAt && E.floor !== false ? Math.min(Math.max(floorAt(pm[0], pm[2]), floorAt(p0[0], p0[2])), Math.min(p0[1], pm[1]) - 0.3 * r0) : -1e5,   // 陡坡上地面可能比雾心还高：最多只削掉下沿
        d: sortFrom ? Math.hypot(pm[0] - sortFrom[0], pm[1] - sortFrom[1], pm[2] - sortFrom[2]) : 0, pm, rm: Math.max(r0, r1),
      });
    }
  }
  P.sort((a, b) => b.d - a.d);
  const n = P.length, f4 = () => new Float32Array(n * 4);
  const aP0 = f4(), aVel = f4(), aSize = f4(), aMisc = f4(), aExt = f4();
  const box = new THREE.Box3();
  P.forEach((q, i) => {
    aP0.set([...q.p0, q.phase], i * 4); aVel.set([...q.v, q.life], i * 4); aSize.set([q.r0, q.r1, q.squash, q.rot0], i * 4);
    aMisc.set([q.opacity, q.rotV, q.lit0, q.lit1], i * 4); aExt.set([q.floor + (q.seed - 0.5) * 0.4 * q.r0, q.seed, q.turb, push], i * 4);
    for (const e of [q.p0, q.p0.map((c, a) => c + q.v[a] * q.life)]) box.expandByPoint(new THREE.Vector3(...e).addScalar(q.rm)).expandByPoint(new THREE.Vector3(...e).addScalar(-q.rm));
  });
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const inst = (name, arr) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, 4));
  inst('aP0', aP0); inst('aVel', aVel); inst('aSize', aSize); inst('aMisc', aMisc); inst('aExt', aExt);
  geo.instanceCount = n;
  if (n) { geo.boundingBox = box; geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); }
  const mesh = new THREE.Mesh(geo, baseMaterial(light, { tCloud: { value: cloudTexture() } }, MIST_VERT, MIST_FRAG));
  mesh.name = 'mist'; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.count = n;
  return mesh;
}

// ---------------------------------------------------------------- 水面
const SURF_VERT = /* glsl */`
  attribute vec4 aUS;     // u (-1..1 across), s (m along), half width (m), foam
  attribute float aLit;
  varying vec4 vUS; varying float vLit; varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vUS = aUS; vLit = aLit; vWorld = w.xyz;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const SURF_FRAG = /* glsl */`
  uniform sampler2D tCloud; uniform float uTime; uniform vec3 uDeep; uniform vec3 uEnvLow; uniform float uOpacity; uniform float uRipple; uniform vec2 uRates;
  varying vec4 vUS; varying float vLit; varying vec3 vWorld;
  #include <fog_pars_fragment>
  ${LIGHT_GLSL}
  void main() {
    float u = vUS.x, s = vUS.y, x = u * vUS.z;
    // ripples drift downstream; each rate is a whole number of tiles per loop
    vec4 n1 = texture2D(tCloud, vec2(x / 90.0, s / 96.0 - uTime * uRates.x));
    vec4 n2 = texture2D(tCloud, vec2(x / 41.0 + 0.4, s / 47.0 - uTime * uRates.y));
    vec2 g = (n1.gb - 0.5) * 1.2 + (n2.gb - 0.5) * 0.8;
    vec3 N = normalize(vec3(g.x * uRipple, 1.0, g.y * uRipple));
    vec3 V = normalize(cameraPosition - vWorld);
    float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    vec3 Rd = reflect(-V, N);
    vec3 env = uEnvLow;
    #ifdef USE_FOG
      env = mix(uEnvLow, rvSky(Rd), smoothstep(0.30, 0.75, Rd.y));   // in a gorge only steep rays reach the sky
      env = wtEnv(Rd, 2.0, env, smoothstep(0.05, 0.35, Rd.y));
    #endif
    vec3 light = wtLight(vWorld, vec3(0.0, 1.0, 0.0), -V, vLit, 0.0, 0.0, 0.0);
    vec3 col = uDeep * light * 3.14159 + env * F;
    // white water: under the falls, drawn out into streaks downstream
    float fm = vUS.w;
    vec4 n3 = texture2D(tCloud, vec2(x / 64.0 + 0.7, s / 150.0 - uTime * uRates.x));
    float fn = n3.r * 0.5 + n2.a * 0.3 + n1.r * 0.2;
    float foam = smoothstep(0.62 - 0.55 * fm, 1.02 - 0.55 * fm, fn) * smoothstep(0.03, 0.30, fm);
    col = mix(col, vec3(0.86, 0.88, 0.88) * light, foam);
    float edge = smoothstep(0.0, 0.30, (1.0 - abs(u)) + (n1.r - 0.5) * 0.35);
    gl_FragColor = vec4(col, edge * uOpacity);
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;
/**
 * 水面（河、潭）：沿一条路径铺开的水平条带，上游在前。pts [[x, y, z]…]（y 是水面高度），widths 宽度（数或数组）。
 * opts：{ foam 数或数组（0..1：白水有多少；瀑布落脚处给 1）, deep = [0.020, 0.032, 0.036] 水体本身的颜色, envLow = [0.03, 0.035, 0.03] 低处倒映的岸壁的颜色,
 *         ripple = 0.5 波纹强度, opacity = 0.92, step = 6, across = 8, lit(x, y, z) → 0..1, loop = 16（场景循环的秒数） }
 * 边缘自己带噪声淡出；水面比地形低的地方自然被岸挡住。返回 Mesh（name 'surface'）。
 */
export function waterSurface(pts, widths, light, opts = {}) {
  const { foam = 0, deep = [0.020, 0.032, 0.036], envLow = [0.03, 0.035, 0.03], ripple = 0.5, opacity = 0.92, step = 6, across = 8, lit = null, loop = 16 } = opts;
  const sam = resample(pts, step), n = sam.length, up = new THREE.Vector3(0, 1, 0), lat = new THREE.Vector3();
  const pos = [], us = [], li = [], idx = [];
  sam.forEach((q) => {
    lat.crossVectors(up, q.tan); if (lat.lengthSq() < 1e-6) lat.set(1, 0, 0); lat.normalize();
    const hw = at(widths, q.k, 20) / 2, fm = at(foam, q.k, 0);
    for (let c = 0; c <= across; c++) {
      const u = c / across * 2 - 1, x = q.p.x + lat.x * u * hw, z = q.p.z + lat.z * u * hw;
      pos.push(x, q.p.y, z); us.push(u, q.s, hw, fm); li.push(lit ? lit(x, q.p.y + 1, z) : 1);
    }
  });
  for (let i = 0; i + 1 < n; i++) for (let c = 0; c < across; c++) {
    const a = i * (across + 1) + c, b = a + 1, d = a + across + 1, e = d + 1;
    idx.push(a, d, e, a, e, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aUS', new THREE.Float32BufferAttribute(us, 4));
  geo.setAttribute('aLit', new THREE.Float32BufferAttribute(li, 1));
  geo.setIndex(idx); geo.computeBoundingSphere(); geo.computeBoundingBox();
  const mat = baseMaterial(light, { tCloud: { value: cloudTexture() }, uDeep: { value: new THREE.Color(...deep) }, uEnvLow: { value: new THREE.Color(...envLow) },
    uOpacity: { value: opacity }, uRipple: { value: ripple },
    uRates: { value: new THREE.Vector2(Math.max(1, Math.round(0.0625 * loop)) / loop, Math.max(1, Math.round(0.125 * loop)) / loop) } }, SURF_VERT, SURF_FRAG);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'surface'; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.tris = idx.length / 3;
  return mesh;
}

// ---------------------------------------------------------------- 近景的山溪
const STREAM_VERT = /* glsl */`
  attribute vec4 aUS;     // u (-1..1 across), s (m along), tau (s of travel time), half width (m)
  attribute vec3 aLat; attribute vec3 aTan; attribute float aLit;
  varying vec4 vUS; varying vec3 vWorld; varying vec3 vN; varying vec3 vLat; varying vec3 vTan; varying float vLit;
  #include <fog_pars_vertex>
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vUS = aUS; vWorld = w.xyz; vN = normal; vLat = aLat; vTan = aTan; vLit = aLit;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
// tMap (baked on the CPU from the stream bed): r = depth / uDepthMax, g = how much white water, b = roughness, a = wet (0 on the bank)
// every pattern is carried by the flow: its coordinate along the stream is the travel time tau, scrolled by time (rates = whole tiles per loop)
const STREAM_FRAG = /* glsl */`
  uniform sampler2D tCloud; uniform sampler2D tStreak; uniform sampler2D tMap; uniform float uTime; uniform float uLen; uniform float uDepthMax;
  uniform vec4 uRates; uniform vec3 uDeep; uniform vec3 uBed; uniform vec3 uEnvLow; uniform float uGlint;
  uniform vec3 uFoamCol; uniform float uFoamSoft; uniform float uLace; uniform float uAerate; uniform float uFarFoam;
  varying vec4 vUS; varying vec3 vWorld; varying vec3 vN; varying vec3 vLat; varying vec3 vTan; varying float vLit;
  #include <fog_pars_fragment>
  ${LIGHT_GLSL}
  void main() {
    float u = vUS.x, s = vUS.y, tau = vUS.z, x = u * vUS.w;
    vec4 M = texture2D(tMap, vec2(u * 0.5 + 0.5, s / uLen));
    float depth = M.r * uDepthMax, fp = M.g, rough = M.b, wet = M.a;
    if (wet < 0.004) discard;
    // ripples
    vec4 n1 = texture2D(tCloud, vec2(x / 1.7, (tau - uTime) * uRates.x));
    vec4 n2 = texture2D(tCloud, vec2(x / 0.62 + 0.37, tau * uRates.y * 1.3 - uTime * uRates.y));
    vec2 g = ((n1.gb - 0.5) * 1.1 + (n2.gb - 0.5) * 0.45) * (0.22 + 0.75 * rough);
    vec3 Ng = normalize(vN);
    vec3 N = normalize(Ng + vLat * g.x + vTan * g.y);
    vec3 V = normalize(cameraPosition - vWorld);
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    vec3 Rd = reflect(-V, N);
    Rd.y = abs(Rd.y);
    vec3 env = mix(uEnvLow, wtSky(Rd), smoothstep(0.30, 0.90, Rd.y));
    // the probe: rougher water mirrors a blurrier environment; rays near the horizon still see the dark banks of the gully
    env = wtEnv(Rd, 2.5 + 3.5 * rough, env, smoothstep(0.04, 0.30, Rd.y));
    vec3 irr = wtLight(vWorld, vec3(0.0, 1.0, 0.0), -V, vLit, 0.0, 0.0, 0.0);
    // what shows through the water: the dark wet bed, dimmer and greener with depth (the bed pattern wobbles with the ripples)
    vec3 tr = exp(-depth * vec3(3.2, 1.7, 1.4));
    float bedTex = texture2D(tCloud, vWorld.xz * 0.45 + g * 0.06).a;
    vec3 body = mix(uDeep, uBed * (0.75 + 0.5 * bedTex), tr) * irr;
    // churned water is full of air: milky and pale between the foam patches, so the foam does not sit as hard strokes on black water
    float air = uAerate * smoothstep(0.05, 0.75, fp) * (0.7 + 0.6 * n1.r);
    body = mix(body, vec3(0.30, 0.37, 0.39) * wtLight(vWorld, vec3(0.0, 1.0, 0.0), -V, vLit, 0.5, 0.4, 0.4), clamp(air, 0.0, 1.0));
    float sp = pow(max(dot(Rd, WT_SUN), 0.0), 180.0);
    vec3 col = body * (1.0 - F) + env * F + wtSun(vWorld, vLit) * (sp * uGlint);
    // white water: streaks and clumps torn along the flow, more of them where the baked map says so
    vec4 f1 = texture2D(tStreak, vec2(x / 1.3 + 0.21, (tau - uTime) * uRates.z));
    vec4 f2 = texture2D(tStreak, vec2(x / 0.55 + 0.63, tau * uRates.w * 1.2 - uTime * uRates.w));
    float fn = 0.5 + (f1.g - 0.5) * 1.1 + (f2.g - 0.5) * 0.5 + (f1.r - 0.5) * 0.4 + (n1.a - 0.5) * 0.3;
    float lo = 0.78 - 0.52 * fp;
    // soft-edged patches, broken up inside into lace
    float gate = smoothstep(0.02, 0.12, fp);
    float foam = smoothstep(lo, lo + uFoamSoft, fn) * gate;
    foam *= mix(1.0, smoothstep(0.30, 0.62, f2.g * 0.6 + f2.b * 0.4), uLace * (1.0 - foam));
    // far away the mipmapped noise flattens toward its mean and a threshold on it loses all the foam: fade toward the expected coverage instead
    float lod = log2(max(1.0, 512.0 * max(length(fwidth(vec2(x / 1.3, tau * uRates.z))), length(fwidth(vec2(x / 0.55, tau * uRates.w * 1.2))) * 0.4)));
    foam = mix(foam, (1.0 - smoothstep(0.22, 0.80, lo)) * (1.0 - 0.4 * uLace) * gate, uFarFoam * smoothstep(1.5, 4.5, lod));
    vec3 Nf = normalize(Ng + (vLat * g.x + vTan * g.y) * 0.5 + vec3(0.0, 0.6, 0.0));
    vec3 fc = uFoamCol * (0.74 + 0.34 * f2.b) * (0.75 + 0.30 * foam) * wtLight(vWorld, Nf, -V, vLit, 0.6, 0.3, 0.6);
    float aw = clamp(0.30 + depth * 4.0 + F * 1.5 + sp * uGlint + air, 0.0, 1.0);
    col = mix(col, fc, foam);
    gl_FragColor = vec4(col, max(aw, foam) * wet);
    #ifdef WT_DEPTH
      if (gl_FragColor.a < WT_DEPTH) discard;
    #endif
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;
/**
 * 近景的山溪（湍急、有白水）：沿水面中线铺开，贴着溪床。pts [[x, y, z]…] 水面中线（上游在前，y 是水面高度），widths 水面宽（数或数组）。
 * opts：{ bed(x, z) → 溪床高度（要给：水深 = 水面 − 溪床，载入时烘成一张图——浅处透出水下的暗色，露头的石头和浅滩后面拖出白水，岸边淡出）,
 *         loop = 16（场景循环的秒数）, lit(x, y, z) → 0..1, speed = [1.2, 4.5]（平缓处 / 陡处的流速，米 / 秒）,
 *         margin = 1（网格比 widths 每边再宽多少米：岸线由溪床决定）, step = 0.25, across = 28, cell = 0.15（烘那张图的格子，米）, depthMax = 0.8,
 *         steepAt = [0.03, 0.22]（水面坡度从多少到多少算由缓到急：急处流得快、白水多）,
 *         deep 深水的颜色, bedColor 水下溪床的颜色, envLow 水面倒映的低处（岸、树）的颜色, glint = 3 太阳在水面上的闪光, wave = 0.07 驻波的幅度（米）, seed,
 *         以下缺省都是"不改变原来的样子"：
 *         level = null | { min = 0.08, max = 0.6, probe = 0.4, rise = 0.35 }：水面高度跟着溪床自适应——每一排取中线的高度，夹在"溪床最低处 + min"和"+ max"之间，
 *           再从下游往上游取累计最大（水面只能往下游降）：溪床一潭一跌时，潭里的水面停在下游坎沿的高度，过坎处水面陡降（急、白）。
 *           最后不高过中线 rise 米（地形没挖沟的地方水埋在地下，不漫上岸）。probe：在中段多宽（占半宽的比例）里找溪床最低处。
 *           给了 level 时，陡缓由真实水面的坡度定（不再由中线点的高度定）。
 *         white = 0 整段的底子白水（急流）, steepFoam = 0.62 陡处起白水的强度, trail = 0.9 石头 / 跌水后面白水尾迹的半衰距离（米）,
 *         foamSoft = 0.30 白水边缘的软硬（越大越软）, lace = 0.75 白水内部碎成网的程度, foamColor = [0.72, 0.75, 0.76], aerate = 0 白水之间的水掺了气、发白发浑的程度,
 *         farFoam = 0（0..1）：远处花样被 mipmap 抹平时，白水渐变成"应有的覆盖率"（不然对抹平的噪声取阈值，远处的白水整片消失） }
 * 返回 Mesh（name 'stream'；半透明、不写深度）。userData.drops：陡坎的位置 [{ p: [x, y, z], k 0..1 }]（调用者可以在那里放水汽）。
 */
export function streamSurface(pts, widths, light, opts = {}) {
  const { bed, loop = 16, lit = null, speed = [1.2, 4.5], margin = 1, step = 0.25, across = 28, cell = 0.15, depthMax = 0.8,
    deep = [0.012, 0.030, 0.030], bedColor = [0.050, 0.052, 0.040], envLow = [0.05, 0.05, 0.035], glint = 3, wave = 0.07, steepAt = [0.03, 0.22], seed = 1,
    level = null, white = 0, steepFoam = 0.62, trail = 0.9, foamSoft = 0.30, lace = 0.75, foamColor = [0.72, 0.75, 0.76], aerate = 0, farFoam = 0 } = opts;
  const sm = THREE.MathUtils.smoothstep, up = new THREE.Vector3(0, 1, 0);
  const sam = resample(pts, step), n = sam.length, L = sam[n - 1].s;
  let tau = 0, maxHW = 0;
  const rows = sam.map((q, i) => {
    const lat = new THREE.Vector3().crossVectors(up, q.tan); if (lat.lengthSq() < 1e-6) lat.set(1, 0, 0); lat.normalize();
    const slope = Math.max(0, -q.tan.y) / Math.max(0.05, Math.hypot(q.tan.x, q.tan.z));
    const steep = sm(slope, steepAt[0], steepAt[1]), v = lerp(speed[0], speed[1], steep);
    if (i > 0) tau += (q.s - sam[i - 1].s) / v;
    const hw = at(widths, q.k, 4) / 2 + margin; maxHW = Math.max(maxHW, hw);
    return { p: q.p, tan: q.tan, lat, hw, steep, tau, s: q.s };
  });
  if (level && bed) {
    // 水面跟着溪床：每排取中段溪床的最低处（露头的石头不抬高水面），把中线高度夹在 [最低处 + min, 最低处 + max]，再从下游往上游取累计最大
    const { min = 0.08, max = 0.6, probe = 0.4, rise = 0.35 } = level;
    const nominal = rows.map((r) => r.p.y);
    const lv = rows.map((r) => {
      const hw0 = Math.max(0.2, r.hw - margin); let b = Infinity;
      for (let c = -3; c <= 3; c++) { const u = c / 3 * probe; b = Math.min(b, bed(r.p.x + r.lat.x * u * hw0, r.p.z + r.lat.z * u * hw0)); }
      r.bedMin = b;
      return Math.min(Math.max(r.p.y, b + min), b + max);
    });
    for (let i = n - 2; i >= 0; i--) lv[i] = Math.max(lv[i], lv[i + 1]);
    // 轻轻抹平（约 0.5 米）：坎沿不留台阶；抹完再保证单调、不露底
    let S = lv;
    for (let k = 0; k < 2; k++) S = S.map((_, i) => (S[Math.max(0, i - 1)] + 2 * S[i] + S[Math.min(n - 1, i + 1)]) / 4);
    for (let i = n - 2; i >= 0; i--) S[i] = Math.max(S[i], S[i + 1]);
    S = S.map((y, i) => Math.max(y, rows[i].bedMin + min * 0.5));
    for (let i = n - 2; i >= 0; i--) S[i] = Math.max(S[i], S[i + 1]);
    // 最多比中线高 rise：地形哪里没挖出沟，水宁可埋在地下（被岸挡住），也不漫到岸上
    S = S.map((y, i) => Math.min(y, nominal[i] + rise));
    rows.forEach((r, i) => { r.p.y = S[i]; });
    // 陡缓、流速、行程时间都按真实水面重算（约 1 米的窗口）
    const K = Math.max(1, Math.round(0.5 / step));
    tau = 0;
    rows.forEach((r, i) => {
      const a = rows[Math.max(0, i - K)], b = rows[Math.min(n - 1, i + K)];
      const slope = Math.max(0, a.p.y - b.p.y) / Math.max(0.05, b.s - a.s);
      r.steep = sm(slope, steepAt[0], steepAt[1]);
      if (i > 0) tau += (r.s - rows[i - 1].s) / lerp(speed[0], speed[1], r.steep);
      r.tau = tau;
    });
  }
  const rowAt = (s) => { const f = Math.min(n - 1.001, Math.max(0, s / L * (n - 1))), i = Math.floor(f), t = f - i, a = rows[i], b = rows[i + 1];
    return { x: lerp(a.p.x, b.p.x, t), y: lerp(a.p.y, b.p.y, t), z: lerp(a.p.z, b.p.z, t), lx: lerp(a.lat.x, b.lat.x, t), lz: lerp(a.lat.z, b.lat.z, t), hw: lerp(a.hw, b.hw, t), steep: lerp(a.steep, b.steep, t) }; };
  // ---- 烘水深图：NX × NS 格
  const NX = Math.min(96, Math.max(8, Math.ceil(maxHW * 2 / cell))), NS = Math.min(1024, Math.max(8, Math.ceil(L / cell)));
  const depth = new Float32Array(NX * NS), fp = new Float32Array(NX * NS), steepJ = new Float32Array(NS);
  for (let j = 0; j < NS; j++) {
    const r = rowAt((j + 0.5) / NS * L); steepJ[j] = r.steep;
    for (let i = 0; i < NX; i++) { const u = (i + 0.5) / NX * 2 - 1; depth[j * NX + i] = bed ? r.y - bed(r.x + r.lx * u * r.hw, r.z + r.lz * u * r.hw) : 0.4; }
  }
  // 白水：陡坎上、浅滩上起；露头的石头后面拖一条尾迹，顺流衰减；石头迎水的一面有一小圈
  const decay = Math.pow(0.5, cell / trail);
  for (let j = 0; j < NS; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, d = depth[k];
    if (d <= 0) { fp[k] = 0; continue; }
    let f = Math.max(steepJ[j] * steepFoam, (1 - sm(d, 0.03, 0.22)) * 0.7, white);
    if (j > 0) {
      const val = (ii) => { const q = (j - 1) * NX + Math.min(NX - 1, Math.max(0, ii)); return depth[q] <= 0 ? (ii < 0 || ii >= NX ? 0 : 1) : fp[q]; };
      f = Math.max(f, decay * Math.max(val(i), 0.5 * (val(i - 1) + val(i + 1))));
    }
    if (j + 1 < NS && depth[k + NX] <= 0) f = Math.max(f, 0.75);
    if (j + 2 < NS && depth[k + 2 * NX] <= 0) f = Math.max(f, 0.4);
    fp[k] = Math.min(1, f);
  }
  const px = new Uint8Array(NX * NS * 4);
  for (let k = 0; k < NX * NS; k++) {
    const d = depth[k], j = Math.floor(k / NX), b = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    px[k * 4] = b(d / depthMax); px[k * 4 + 1] = b(fp[k]); px[k * 4 + 2] = b(steepJ[j] * 0.7 + fp[k] * 0.45 + (1 - sm(d, 0.05, 0.3)) * 0.2); px[k * 4 + 3] = b(sm(d, 0.0, 0.07));
  }
  const map = new THREE.DataTexture(px, NX, NS, THREE.RGBAFormat, THREE.UnsignedByteType);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true;
  map.colorSpace = THREE.NoColorSpace; map.needsUpdate = true;
  const mapAt = (c, u, s) => px[(Math.min(NS - 1, Math.max(0, Math.floor(s / L * NS))) * NX + Math.min(NX - 1, Math.max(0, Math.floor((u * 0.5 + 0.5) * NX)))) * 4 + c] / 255;
  // ---- 网格：水面上压一层驻波（急流里的鼓包是不动的：水在流，波形停在原地）
  const pos = [], us = [], lats = [], tans = [], li = [], idx = [];
  const ph = seed * 1.7;
  rows.forEach((r) => {
    for (let c = 0; c <= across; c++) {
      const u = c / across * 2 - 1, x = r.p.x + r.lat.x * u * r.hw, z = r.p.z + r.lat.z * u * r.hw, xw = u * r.hw;
      const amp = wave * (0.25 + mapAt(2, u, r.s)) * mapAt(3, u, r.s);
      const y = r.p.y + amp * (Math.sin(r.s * 2.3 + xw * 1.9 + ph) * 0.5 + Math.sin(r.s * 4.1 - xw * 3.3 + ph * 2.1) * 0.3 + Math.sin(r.s * 7.7 + xw * 6.1 + ph * 0.7) * 0.2);
      pos.push(x, y, z); us.push(u, r.s, r.tau, r.hw); lats.push(r.lat.x, 0, r.lat.z); tans.push(r.tan.x, r.tan.y, r.tan.z); li.push(lit ? lit(x, y + 0.3, z) : 1);
    }
  });
  for (let i = 0; i + 1 < n; i++) for (let c = 0; c < across; c++) {
    const a = i * (across + 1) + c, b = a + 1, d = a + across + 1, e = d + 1;
    idx.push(a, d, e, a, e, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aUS', new THREE.Float32BufferAttribute(us, 4));
  geo.setAttribute('aLat', new THREE.Float32BufferAttribute(lats, 3));
  geo.setAttribute('aTan', new THREE.Float32BufferAttribute(tans, 3));
  geo.setAttribute('aLit', new THREE.Float32BufferAttribute(li, 1));
  geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  // 四层花样每秒滚过多少格（各取成每个循环整数格）。取得小 = 沿流向拉得长：水流得快，短促的花样在没有运动模糊的画面里会跳
  const k = (r) => Math.max(1, Math.round(r * loop)) / loop;
  const mat = baseMaterial(light, { tCloud: { value: cloudTexture() }, tStreak: { value: streakTexture() }, tMap: { value: map }, uLen: { value: L }, uDepthMax: { value: depthMax },
    uRates: { value: new THREE.Vector4(k(0.4), k(0.3), k(0.3), k(0.2)) }, uDeep: { value: new THREE.Color(...deep) }, uBed: { value: new THREE.Color(...bedColor) },
    uEnvLow: { value: new THREE.Color(...envLow) }, uGlint: { value: glint },
    uFoamCol: { value: new THREE.Color(...foamColor) }, uFoamSoft: { value: foamSoft }, uLace: { value: lace }, uAerate: { value: aerate }, uFarFoam: { value: farFoam } }, STREAM_VERT, STREAM_FRAG);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'stream'; mesh.castShadow = false; mesh.receiveShadow = false;
  // 陡坎：steep 的局部峰
  const drops = [];
  for (let i = 2; i + 2 < n; i++) if (rows[i].steep > 0.45 && rows[i].steep >= rows[i - 1].steep && rows[i].steep > rows[i + 1].steep) drops.push({ p: rows[i].p.toArray(), k: rows[i].steep });
  mesh.userData = { tris: idx.length / 3, drops, map: [NX, NS], length: L };
  return mesh;
}

// ---------------------------------------------------------------- 给别的水素材（parts/stream.js）用的内部件
// 只是把上面已有的东西按名字导出，不改变这里任何零件的结果：受光的 GLSL（须放在 #include <fog_pars_fragment> 之后）、材质的公共设置、
// 两张噪声贴图、控制点曲线的重采样、"数或数组在控制点下标 k 处的值"、一维平滑噪声。
export { LIGHT_GLSL as WATER_LIGHT_GLSL, baseMaterial as waterMaterial, cloudTexture, streakTexture, resample as resampleCurve, at as valueAt, noise1 };
