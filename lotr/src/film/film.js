// 电影摄影机：把"第 t 秒的场景 + 机位"渲染成像胶片摄影机拍出来的一帧。离线用（导出视频），一帧要画几十遍。
//
// 做法是"累积缓冲"：一帧 = 同一帧里的很多张子画面的平均。每张子画面在这几个维度上各取一个样本：
//   时间     快门开着的那一段（180° 快门：每秒 24 帧时曝光 1/48 秒）里的一个时刻 → 运动模糊（马车、风里的草木、移动的镜头）
//   镜头     光圈圆盘上的一个点：镜头平移到那里、投影矩阵错切，让对焦平面上的点不动 → 真实的景深（虚化的形状是光圈的圆盘）
//   太阳     太阳圆盘（放大到 sunAngle）里的一个方向 → 软阴影（离遮挡物越远越虚）
//   像素     像素内的一个偏移（帐篷形分布，半径略大于一个像素）→ 抗锯齿，边缘像胶片扫描那样柔和、不闪
// 每个维度用低差异序列分层取样，一帧之内彼此错开、每帧整体随机旋转，所以样本少时是细颗粒的噪点而不是规律的花纹。
// 因为场景是 t 的纯函数，这样得到的模糊和虚化是"真的"：和摄影机物理上做的是同一件事。
//
// 光照多做的一件事：天光的遮蔽（屏幕空间 AO）。每张子画面画两遍：完整的一遍，和只有天光（太阳关掉）的一遍；
//   成片 = 完整 − 天光 ×（1 − 遮蔽）。只有天光被遮蔽压暗，太阳直射不受影响（直射的遮挡由阴影图负责），
//   所以墙脚、门洞、石缝、草根、马车底下会暗下去，晒着太阳的地方不会被错误地压暗。雾按 FogExp2 的公式从天光里扣掉再算，远处不会发灰。
//
// 一帧画完后的"冲印"（final）：辉光与胶片的红色光晕（halation）、镜头的横向色差、暗角、白平衡与饱和、ACES 曲线、
//   黑位抬起一点（胶片片基）、亮部偏暖暗部偏冷的分色、随亮度变化的胶片颗粒、轻微的片门晃动（gate weave）。
//
// 用法：const film = createFilm(renderer, { width, height, scene, camera, sun, shot, setTime, ... })
//   shot(t) 返回 { eye, look, fov, focus, fstop, up? }：机位、注视点（THREE.Vector3）、竖直视角（度）、对焦距离（米）、光圈 f 值
//   setTime(t, shot, sunDir) 把场景摆到第 t 秒（会动的东西、太阳方向 sunDir 与阴影图的范围）
//   film.frame(t, { samples }) 画第 t 秒那一帧到画布上；film.plain(t) 用普通的实时渲染画同一时刻（对比用）
import * as THREE from 'three';

const SENSOR_H = 0.01041;   // 画幅高度（米）：Super 35 胶片 2.39:1 的取景高度 24.89 × 10.41 mm

const FULLSCREEN_VS = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// --------------------------------------------------------------------------- 天光遮蔽 + 累加
const COMBINE_FS = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tFull, tAmb, tDepth;
  uniform mat4 uProjInv;
  uniform vec2 uRes, uFocal;          // uFocal: projection[0][0], projection[1][1]
  uniform float uSeed, uWeight, uStrength, uR1, uR2, uFogDensity, uFadeFar;
  uniform vec3 uFogColor;

  vec3 viewPos(vec2 uv) {
    float d = texture2D(tDepth, uv).x;
    vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
    return v.xyz / v.w;
  }
  float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

  // Alchemy AO：半径 R（米）的圆盘里取 n 个点，累加"挡在法线这一侧的程度"
  float alchemy(vec3 p, vec3 n, float R, float rnd, float n0) {
    const int NS = 10;
    float rpx = min(R * uFocal.y * 0.5 * uRes.y / max(-p.z, 0.05), 320.0);   // 半径投到屏幕上是多少像素
    if (rpx < 1.0) return 1.0;
    float sum = 0.0;
    for (int i = 0; i < NS; i++) {
      float fi = float(i);
      float a = (fi + rnd) * 2.39996323 + n0;
      float r = sqrt((fi + fract(rnd * 7.13 + fi * 0.618)) / float(NS));
      vec2 suv = vUv + vec2(cos(a), sin(a)) * r * rpx / uRes;
      if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) continue;
      vec3 v = viewPos(suv) - p;
      float vv = dot(v, v), vn = dot(v, n);
      float fall = clamp(1.0 - vv / (R * R * 4.0), 0.0, 1.0);
      sum += max(0.0, vn - 0.004 * (-p.z)) / (vv + 0.0004 * p.z * p.z + 0.002) * fall;
    }
    return clamp(1.0 - 2.0 * 0.32 * R * sum / float(NS), 0.0, 1.0);
  }

  void main() {
    vec3 full = texture2D(tFull, vUv).rgb, amb = texture2D(tAmb, vUv).rgb;
    float d = texture2D(tDepth, vUv).x;
    vec3 col = full;
    if (d < 1.0) {
      vec3 p = viewPos(vUv);
      vec2 e = 1.0 / uRes;
      vec3 px1 = viewPos(vUv + vec2(e.x, 0.0)), px0 = viewPos(vUv - vec2(e.x, 0.0));
      vec3 py1 = viewPos(vUv + vec2(0.0, e.y)), py0 = viewPos(vUv - vec2(0.0, e.y));
      vec3 dx = abs(px1.z - p.z) < abs(p.z - px0.z) ? px1 - p : p - px0;
      vec3 dy = abs(py1.z - p.z) < abs(p.z - py0.z) ? py1 - p : p - py0;
      vec3 n = normalize(cross(dx, dy));
      if (dot(n, -p) < 0.0) n = -n;
      float rnd = hash(gl_FragCoord.xy + uSeed * 17.31), n0 = uSeed * 2.0944;
      float ao = alchemy(p, n, uR1, rnd, n0) * alchemy(p, n, uR2, fract(rnd + 0.5), n0 + 1.3);
      ao = pow(ao, uStrength);
      ao = mix(ao, 1.0, smoothstep(uFadeFar * 0.6, uFadeFar, -p.z));   // 很远处深度精度不够，不做
      // 天光里先扣掉雾（FogExp2：f = 1 − exp(−(ρ z)²)），只遮蔽被照亮的那部分
      float z = -p.z, f = 1.0 - exp(-uFogDensity * uFogDensity * z * z);
      col = full - max(amb - uFogColor * f, 0.0) * (1.0 - ao);
    }
    gl_FragColor = vec4(max(col, 0.0) * uWeight, 1.0);
  }`;

// --------------------------------------------------------------------------- 辉光：双 Kawase 降采样 / 升采样
const DOWN_FS = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold, uKnee; uniform bool uFirst;
  vec3 pre(vec3 c) {
    if (!uFirst) return c;
    float l = max(c.r, max(c.g, c.b));
    float soft = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee); soft = soft * soft / (4.0 * uKnee + 1e-4);
    return c * max(soft, l - uThreshold) / max(l, 1e-4);
  }
  void main() {
    vec2 o = uTexel;
    vec3 s = pre(texture2D(tSrc, vUv).rgb) * 4.0;
    s += pre(texture2D(tSrc, vUv - o).rgb) + pre(texture2D(tSrc, vUv + o).rgb);
    s += pre(texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb) + pre(texture2D(tSrc, vUv - vec2(o.x, -o.y)).rgb);
    gl_FragColor = vec4(s / 8.0, 1.0);
  }`;
const UP_FS = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tSrc; uniform vec2 uTexel;
  void main() {
    vec2 o = uTexel;
    vec3 s = texture2D(tSrc, vUv + vec2(-2.0 * o.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(2.0 * o.x, 0.0)).rgb
           + texture2D(tSrc, vUv + vec2(0.0, -2.0 * o.y)).rgb + texture2D(tSrc, vUv + vec2(0.0, 2.0 * o.y)).rgb;
    s += 2.0 * (texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb + texture2D(tSrc, vUv + vec2(o.x, o.y)).rgb
              + texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb + texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb);
    gl_FragColor = vec4(s / 12.0, 1.0);
  }`;

// --------------------------------------------------------------------------- 冲印
const FINAL_FS = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tAccum, tBloom, tHal;
  uniform vec2 uRes, uWeave;
  uniform float uExposure, uBloom, uHal, uCA, uVig, uGrain, uGrainSize, uLift, uSat, uSeed, uSplit;
  uniform vec3 uHalTint, uWB;

  vec3 filmRRTODT(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
  vec3 filmAces(vec3 c) {   // 与 three.js 的 ACESFilmicToneMapping 相同（含它的 1/0.6）
    const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
    const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
    c = IN * (c / 0.6); c = filmRRTODT(c); return clamp(OUT * c, 0.0, 1.0);
  }
  vec3 oetf(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
  float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  void main() {
    vec2 uv = vUv + uWeave / uRes;
    vec2 c = uv - 0.5;
    vec2 ca = c * uCA * dot(c, c) * 4.0;          // 横向色差：越靠边越明显
    vec3 col;
    col.r = texture2D(tAccum, uv + ca).r;
    col.g = texture2D(tAccum, uv).g;
    col.b = texture2D(tAccum, uv - ca).b;
    col += texture2D(tBloom, uv).rgb * uBloom;
    col += texture2D(tHal, uv).rgb * uHalTint * uHal;

    col *= uWB;
    float l = luma(col); col = max(mix(vec3(l), col, uSat), 0.0);
    float rr = length(c * vec2(uRes.x / uRes.y, 1.0)) * 0.9;
    col *= mix(1.0, pow(cos(atan(rr)), 4.0), uVig);   // 镜头自然的 cos⁴ 暗角

    col = filmAces(col * uExposure);
    float lt = luma(col);
    col *= mix(vec3(1.0 - 0.6 * uSplit, 1.0, 1.0 + uSplit), vec3(1.0 + uSplit, 1.0, 1.0 - 0.8 * uSplit), smoothstep(0.05, 0.7, lt));
    col = uLift + (1.0 - uLift) * col;
    col = oetf(clamp(col, 0.0, 1.0));

    // 胶片颗粒：中间调最明显、高光和最暗处弱；颗粒比像素略大、形状不规则
    vec2 gp = gl_FragCoord.xy / uGrainSize;
    float g = vnoise(gp + uSeed * 31.7) * 0.55 + vnoise(gp * 2.13 - uSeed * 17.3) * 0.3 + hash(gl_FragCoord.xy + uSeed * 7.1) * 0.15 - 0.5;
    float lg = luma(col);
    col += g * uGrain * (0.35 + 2.6 * lg * (1.0 - lg));
    col += (hash(gl_FragCoord.xy * 1.37 + uSeed) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }`;

const fract = (x) => x - Math.floor(x);
/** 确定性的随机数（0..1），给每帧的整体旋转用 */
const hash1 = (n) => fract(Math.sin(n * 12.9898 + 78.233) * 43758.5453);
/** 单位正方形 → 单位圆盘（同心映射，保持分层） */
function disk(u, v, out) {
  const a = 2 * u - 1, b = 2 * v - 1;
  if (a === 0 && b === 0) { out.x = 0; out.y = 0; return out; }
  let r, phi;
  if (Math.abs(a) > Math.abs(b)) { r = a; phi = (Math.PI / 4) * (b / a); } else { r = b; phi = Math.PI / 2 - (Math.PI / 4) * (a / b); }
  out.x = r * Math.cos(phi); out.y = r * Math.sin(phi); return out;
}
/** Halton 序列的第 i 项（基数 b） */
function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
/** 帐篷形分布的反函数：u ∈ (0,1) → (−1, 1) */
const tent = (u) => (u < 0.5 ? Math.sqrt(2 * u) - 1 : 1 - Math.sqrt(2 - 2 * u));

export const FILM_DEFAULTS = {
  samples: 48, fps: 24, shutter: 180, sunAngle: 0.6,
  pixelFilter: 1.0,                              // 像素滤波（帐篷形）的半径（像素）：比单点取样柔和，像胶片扫描、不闪
  ao: { strength: 1.0, r1: 0.35, r2: 2.2, fadeFar: 260 },
  look: {
    exposure: 1.05, bloom: 0.035, hal: 0.10, halTint: [1.0, 0.30, 0.10], threshold: 1.05, knee: 0.5,
    ca: 0.0016, vig: 0.35, grain: 0.03, grainSize: 1.35, lift: 0.0035, sat: 0.94, split: 0.035,   // lift 是线性值：0.0035 编码后约 10/255
    wb: [1.02, 1.0, 0.975], weave: 0.22,
  },
};

export function createFilm(renderer, o) {
  const W = o.width, H = o.height, { scene, camera, sun } = o;
  const cfg = { ...FILM_DEFAULTS, ...o, ao: { ...FILM_DEFAULTS.ao, ...(o.ao || {}) }, look: { ...FILM_DEFAULTS.look, ...(o.look || {}) } };
  const gl = renderer.getContext();
  const canFloat = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('EXT_float_blend');

  const rt = (w, h, opt = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...opt });
  const rtFull = rt(W, H, { depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) });
  const rtAmb = rt(W, H, { depthBuffer: true });
  const accum = rt(W, H, { type: canFloat ? THREE.FloatType : THREE.HalfFloatType });
  const mips = []; for (let i = 0, w = W >> 1, h = H >> 1; i < 6 && w > 8; i++, w >>= 1, h >>= 1) mips.push(rt(w, h));
  const halRT = rt(W >> 1, H >> 1);

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const pass = (mat, target, clear = true) => {
    quad.material = mat; renderer.setRenderTarget(target);
    if (clear) renderer.clear(true, false, false);
    renderer.render(quadScene, quadCam);
  };
  const add = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true };
  const sm = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...extra });

  const combine = sm(COMBINE_FS, {
    tFull: { value: rtFull.texture }, tAmb: { value: rtAmb.texture }, tDepth: { value: rtFull.depthTexture },
    uProjInv: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(W, H) }, uFocal: { value: new THREE.Vector2() },
    uSeed: { value: 0 }, uWeight: { value: 1 }, uStrength: { value: cfg.ao.strength }, uR1: { value: cfg.ao.r1 }, uR2: { value: cfg.ao.r2 },
    uFogDensity: { value: scene.fog && scene.fog.density ? scene.fog.density : 0 }, uFogColor: { value: scene.fog ? scene.fog.color : new THREE.Color(0, 0, 0) },
    uFadeFar: { value: cfg.ao.fadeFar },
  }, add);
  const down = sm(DOWN_FS, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: cfg.look.threshold }, uKnee: { value: cfg.look.knee }, uFirst: { value: false } });
  const up = sm(UP_FS, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }, add);
  const L = cfg.look;
  const final = sm(FINAL_FS, {
    tAccum: { value: accum.texture }, tBloom: { value: mips[0].texture }, tHal: { value: halRT.texture },
    uRes: { value: new THREE.Vector2(W, H) }, uWeave: { value: new THREE.Vector2() },
    uExposure: { value: L.exposure }, uBloom: { value: L.bloom }, uHal: { value: L.hal }, uHalTint: { value: new THREE.Vector3(...L.halTint) },
    uCA: { value: L.ca }, uVig: { value: L.vig }, uGrain: { value: L.grain }, uGrainSize: { value: L.grainSize }, uLift: { value: L.lift },
    uSat: { value: L.sat }, uSplit: { value: L.split }, uWB: { value: new THREE.Vector3(...L.wb) }, uSeed: { value: 0 },
  });
  const copy = sm(/* glsl */`varying vec2 vUv; uniform sampler2D tSrc; void main() { gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0); }`, { tSrc: { value: null } });

  /** 辉光链：accum → 取亮部、逐级减半 → 逐级放大相加。降采样完的 mips[1]（四分之一分辨率，半径小）另存一份给 halation。 */
  const bloom = () => {
    let src = accum;
    mips.forEach((m, i) => {
      down.uniforms.tSrc.value = src.texture; down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); down.uniforms.uFirst.value = i === 0;
      pass(down, m); src = m;
    });
    copy.uniforms.tSrc.value = mips[1].texture; pass(copy, halRT);   // halation：光晕贴着亮处，只有几个像素宽
    for (let i = mips.length - 1; i > 0; i--) {
      up.uniforms.tSrc.value = mips[i].texture; up.uniforms.uTexel.value.set(1 / mips[i].width, 1 / mips[i].height);
      pass(up, mips[i - 1], false);
    }
  };

  // ------------------------------------------------------------------ 镜头
  const base = { eye: new THREE.Vector3(), look: new THREE.Vector3() };
  const right = new THREE.Vector3(), upv = new THREE.Vector3(), fwd = new THREE.Vector3(), q = new THREE.Quaternion();
  /** 把机位摆到 shot 上，光圈上偏移 (lx, ly)（米），像素偏移 (px, py)（像素）。对焦平面 shot.focus 米处的点不动。 */
  const placeCamera = (sh, lx = 0, ly = 0, px = 0, py = 0) => {
    camera.up.set(...(sh.up || [0, 1, 0]));
    camera.position.copy(sh.eye); camera.lookAt(sh.look); camera.fov = sh.fov;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    q.copy(camera.quaternion); right.set(1, 0, 0).applyQuaternion(q); upv.set(0, 1, 0).applyQuaternion(q); fwd.set(0, 0, -1).applyQuaternion(q);
    camera.position.addScaledVector(right, lx).addScaledVector(upv, ly);
    const e = camera.projectionMatrix.elements, d = Math.max(0.05, sh.focus || 1e6);
    e[8] = -e[0] * lx / d - (2 * px) / W;
    e[9] = -e[5] * ly / d - (2 * py) / H;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);
  };
  /** 光圈直径（米）：焦距 = 画幅高度 / 2 / tan(视角 / 2)，光圈 = 焦距 / f 值 */
  const aperture = (sh) => (sh.fstop > 0 ? (SENSOR_H / 2 / Math.tan((sh.fov * Math.PI) / 360)) / sh.fstop : 0);
  const focalMM = (fov) => (SENSOR_H / 2 / Math.tan((fov * Math.PI) / 360)) * 1000;

  // 太阳圆盘里的方向
  const sunBase = new THREE.Vector3(), sa = new THREE.Vector3(), sb = new THREE.Vector3(), sunDir = new THREE.Vector3();
  const jitterSun = (dir, u, v) => {
    sunBase.set(...dir).normalize();
    sa.set(0, 1, 0).cross(sunBase).normalize(); sb.copy(sunBase).cross(sa);
    const p = disk(u, v, { x: 0, y: 0 }), k = Math.tan((cfg.sunAngle * Math.PI) / 180);
    return sunDir.copy(sunBase).addScaledVector(sa, p.x * k).addScaledVector(sb, p.y * k).normalize().toArray();
  };

  const stats = { lastMs: 0, samples: 0 };
  const lp = { x: 0, y: 0 };

  /**
   * 画第 t 秒的一帧（快门以 t 为中心打开）。frameNo 决定颗粒和片门晃动（同一帧号永远同样）。
   * samples 少时（预览）有噪点；导出用 48–96。
   */
  const frame = (t, { samples = cfg.samples, frameNo = Math.round(t * cfg.fps) } = {}) => {
    const t0 = performance.now(), N = Math.max(1, samples | 0);
    const open = (cfg.shutter / 360) / cfg.fps;
    const keepClear = renderer.getClearColor(new THREE.Color()), keepAlpha = renderer.getClearAlpha(), keepAuto = renderer.autoClear;
    renderer.autoClear = false;   // 累加靠混合，不能让 render() 自己清掉画布；下面每一遍都自己清
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(accum); renderer.clear(true, false, false);
    const rot = [hash1(frameNo * 1.7 + 0.1), hash1(frameNo * 2.3 + 0.2), hash1(frameNo * 3.1 + 0.3), hash1(frameNo * 4.7 + 0.4), hash1(frameNo * 5.3 + 0.5), hash1(frameNo * 6.1 + 0.6), hash1(frameNo * 7.9 + 0.7)];
    const sunI = sun.intensity, shadowAuto = renderer.shadowMap.autoUpdate;
    const g1 = 0.7548776662466927, g2 = 0.5698402909980532;   // 光圈用 R2 序列，像素和太阳用 Halton，彼此不相关
    const P = 7919 % N === 0 ? 1 : 7919;                       // 打乱时间维的顺序，和其他维错开
    for (let s = 0; s < N; s++) {
      const st = (((s * P) % N) + rot[0]) / N;                                  // 时间：分层
      const ts = N === 1 ? t : t + (st - 0.5) * open;
      const sh = o.shot(ts);
      const A = aperture(sh);
      disk(fract(rot[1] + s * g1), fract(rot[2] + s * g2), lp);                  // 光圈
      const lx = lp.x * A / 2, ly = lp.y * A / 2;
      const pf = N === 1 ? 0 : cfg.pixelFilter;
      const px = tent(fract(rot[3] + halton(s + 1, 2))) * pf, py = tent(fract(rot[4] + halton(s + 1, 3))) * pf;            // 像素
      const sd = N === 1 ? o.sunDir : jitterSun(o.sunDir, fract(rot[5] + halton(s + 1, 5)), fract(rot[6] + halton(s + 1, 7)));   // 太阳
      o.setTime(ts, sh, sd);
      placeCamera(sh, lx, ly, px, py);

      renderer.shadowMap.autoUpdate = true; sun.intensity = sunI;
      renderer.setRenderTarget(rtFull); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = false; sun.intensity = 0;
      renderer.setRenderTarget(rtAmb); renderer.clear(); renderer.render(scene, camera);
      sun.intensity = sunI; renderer.shadowMap.autoUpdate = shadowAuto;

      combine.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      combine.uniforms.uFocal.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
      combine.uniforms.uSeed.value = (frameNo * 97 + s) % 4096; combine.uniforms.uWeight.value = 1 / N;
      renderer.setClearColor(0x000000, 0);
      pass(combine, accum, false);
    }
    bloom();
    final.uniforms.uSeed.value = (frameNo * 0.6180339887) % 64;
    const wv = cfg.look.weave;
    final.uniforms.uWeave.value.set((hash1(frameNo + 0.37) - 0.5) * 2 * wv * 0.6, (hash1(frameNo + 0.71) - 0.5) * 2 * wv);
    pass(final, null);
    renderer.setClearColor(keepClear, keepAlpha); renderer.autoClear = keepAuto;
    stats.lastMs = performance.now() - t0; stats.samples = N;
    return stats.lastMs;
  };

  /** 普通的实时渲染（单次、没有后期，和可以走动的页面一样），同一时刻、同一机位，对比用 */
  const plain = (t) => {
    const sh = o.shot(t);
    o.setTime(t, sh, o.sunDir);
    placeCamera(sh);
    renderer.setRenderTarget(null); renderer.render(scene, camera);
  };

  /** 调试：把某个中间结果原样画到画布上（'full' | 'amb' | 'accum' | 'bloom' | 'hal'），不做任何调色 */
  const targets = { full: rtFull, amb: rtAmb, accum, bloom: mips[0], hal: halRT };
  const debugShow = (name) => {
    const keep = renderer.autoClear; renderer.autoClear = false;
    copy.uniforms.tSrc.value = targets[name].texture; pass(copy, null);
    renderer.autoClear = keep;
  };
  return { frame, plain, stats, cfg, final, combine, focalMM, aperture, placeCamera, debugShow, targets };
}
