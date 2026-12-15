// 天空与后处理：
//   - 天空球：画在场景里（先于一切），所以多重采样的轮廓边是对着真实天空颜色做的；
//   - 体积云：半分辨率的光线步进，读场景深度，被山体正确遮挡，也能绕在山腰上；云底压到山顶的高度，
//     下缘是一层半透明的雾，把山头罩住（细看还能分辨），白城周围没有雾；
//   - 合成：场景 × 云的透过率 + 云的散射光 → 曝光、胶片曲线、调色、暗角、颗粒。
//   - 省时：云影烘焙成一张 1024² 的二维图（所有材质和光柱都查它）；云这一趟用的时间按 1/6 秒取整；镜头和画布不变、场景时间也不变时直接沿用上一张云图（cloudCache），
//     云影图每秒只重算 6 次。步进本身：光照取样 3 次且隔一步取一次、步长放大（雾里和晴空里再放大）、透过率低于 5% 即停。
// 空气透视（远处发蓝发白）不在这里，在每个材质自己的着色器里（glsl.js 的 applyFog）。
import * as THREE from 'three';
import { FRAG_COMMON, withShared } from './glsl.js';
import { CITY, SUN_DIR } from './world.js';
import { T } from './timeline.js';
import { fxOn } from './street/fx.js';

/**
 * 对着电影截图（cvloop/refs/white-city/）校过的两套"配光 + 调色"，按镜头切换（T.CUT 是硬切，所以两边可以不同）。?fxoff=filmfar 关掉（回到校对前）。
 *   ride   （0 – CUT，对照 ride-a-far / ride-b-plain）：晴天里的碎积云——云缝里是蓝天，云堤压在山脊上；山是受光的灰绿色，不是剪影。
 *   reveal （CUT 之后，对照 reveal-b-city / reveal-c-wide）：阴沉的风暴天，整个画面偏冷、偏灰；只有白城的上半截（岩脊和王城）在云缝的阳光里，
 *           下面几层和背后的山都在云影里；远山罩在蓝灰的雾气里；前景的枯草是暗一档的褐金色，不是亮黄。
 * 各项：fog = 雾的浓度（uFog.x）；sun = 太阳颜色（× 3.9）；hole = 白城上方云缝 [对准的高度（相对城脚）, 半径, 压低天气值多少]；
 *       hole2 = 勒马山头上那个云缝的强度；cover = 云量阈值（uCloud.zw，越高云越少）；amb = 天光倍数；cloudAmb = 云底受的天光倍数；
 *       grade = [r, g, b 色调, 饱和度]；tone = [S 曲线强度, 暗部抬起]；exposure = 曝光。
 */
const FILM = fxOn('filmfar') ? {
  ride: { fog: 5.3e-5, sun: [0.96, 0.94, 0.90], hole: [150, 520, 0.16], hole2: 0.16, cover: [0.525, 0.64], amb: 1.25, cloudAmb: 1.0, grade: [0.995, 1.005, 0.955, 0.82], tone: [0.38, 0], exposure: 0.42 },
  reveal: { fog: 4.6e-5, sun: [1.0, 0.92, 0.80], hole: [290, 250, 0.20], hole2: 0.145, cover: [0.40, 0.51], amb: 1.0, cloudAmb: 1.1, grade: [0.983, 1.015, 1.002, 0.69], tone: [0.38, 0.015], exposure: 0.37 },
} : null;
const SHADOW_Y = 1108;   // glsl.js 里云影取样的高度（那边没有导出）

const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
}`;
const SKY_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vDir;
void main() {
  vec3 rd = normalize(vDir);
  vec3 c = skyColor(rd);
  if (uTime < ${T.CUT.toFixed(1)}) c = mix(vec3(0.56,0.64,0.70), vec3(0.063,0.134,0.190), smoothstep(0.09, 0.43, rd.y));
  float sd = dot(rd, uSunDir);
  c += uSunCol * 14.0 * smoothstep(0.99990, 0.99996, sd);
  // high thin cloud, far above the weather
  if (rd.y > 0.015) {
    vec2 cp = cameraPosition.xz + rd.xz * ((9500.0 - cameraPosition.y) / rd.y);
    float n = texture2D(uNoise2, cp / vec2(61000.0, 19000.0) + 0.31).r * 0.62 + texture2D(uNoise2, cp / vec2(17000.0, 6100.0) + uTime * 0.0006).g * 0.38;
    float ci = smoothstep(0.50, 0.74, n) * smoothstep(0.015, 0.22, rd.y);
    c = mix(c, vec3(0.95, 0.94, 0.92) * (0.70 + 0.6 * max(sd, 0.0)), ci * 0.34);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

const POST_VERT = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// the cloud shadow baked into a 2D map over the cloud-shadow plane
const BAKE_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec2 vUv;
uniform vec4 uBakeRect;   // x0, z0, 1 / width, 1 / depth
void main() {
  gl_FragColor = vec4(cloudShadowQ(uBakeRect.xy + vUv / uBakeRect.zw), 0.0, 0.0, 1.0);
}`;

const CLOUD_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec2 vUv;
uniform sampler2D tDepth;
uniform vec3 uCamPos;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCamFwd;
uniform vec2 uProj;      // tan(half fov) * aspect, tan(half fov)
uniform float uDepthK;   // log2(far + 1): the scene was drawn with a logarithmic depth buffer
uniform float uShafts;   // strength of the light shafts in the haze
uniform float uCloudAmb; // sky light on the cloud (1 = as designed; lower = a darker, heavier deck)
const float SIGMA = 0.017;
const float MIST = 0.20;                        // density of the mist under the cloud, relative to the cloud
const vec2 CITY_XZ = vec2(${CITY.x.toFixed(1)}, ${CITY.z.toFixed(1)});
const vec2 CITY_CLEAR = vec2(${(CITY.radius * 1.7).toFixed(1)}, ${(CITY.radius * 3.2).toFixed(1)});   // no mist within this distance of the city

// where a cloud may be and how full it is there: weather times a profile over height
float cloudBase(vec3 p, out float hf) {
  hf = (p.y - uCloud.x) / (uCloud.y - uCloud.x);
  if (hf < 0.0 || hf > 1.0) return 0.0;
  float cov = cloudCover(p.xz);
  if (uTime < ${T.CUT.toFixed(1)}) {
    // Low cumulus bank pressed against the crest, with breaks overhead.
    float range = length(p.xz - vec2(910.0, -2050.0));
    float bank = smoothstep(1650.0, 2450.0, range) * (1.0 - smoothstep(605.0, 935.0, p.y));
    cov = max(cov * smoothstep(1860.0, 3800.0, range), 0.94 * bank);
  }
  float top = 0.30 + 0.70 * cov;
  return cov * (1.0 - smoothstep(top * 0.55, top, hf));
}
// the shape inside the envelope. The underside is not flat: where the shape noise is thin the base lifts,
// so a low storm deck shows lumps and rolls instead of a grey lid
float gDeck;   // set by cloudShape: the density of the body of the cloud alone (without the mist)
float cloudShape(vec3 p, float b, float hf, float detail) {
  vec3 q = p + vec3(uTime * 5.0, 0.0, uTime * 2.0);
  vec4 n = texture(uNoise3, q * vec3(1.0 / 3400.0, 1.0 / 2500.0, 1.0 / 3400.0));
  float shape = n.g * 0.62 + n.r * 0.38;
  float bb = b * 0.92;
  float d = clamp((shape - (1.0 - bb)) / max(bb, 1e-3), 0.0, 1.0);
  // the underside, in metres above the bottom of the slab (300 m). A see-through mist starts 60-210 m up (lower
  // where the shape noise is full) and thickens over ~200 m, so the 450-760 m summits fade upward into it and can
  // still be made out; the body of the cloud follows from about 150 m above the start of the mist. The mist is
  // patchy with the shape noise, much thinner where the weather is thin and absent where it is clear (the gaps stay open), and kept off the city. It casts no shadow
  // on the ground (cloudShadow follows the weather only), so the sun patches on the land stay as they were.
  float h = p.y - uCloud.x;
  float base = (uTime < ${T.CUT.toFixed(1)} ? 48.0 : 60.0) + 150.0 * (1.0 - n.r);
  d *= smoothstep(base + 150.0, base + 380.0, h);
  if (uTime < ${T.CUT.toFixed(1)}) {
    float level = p.y + (n.r-0.5)*214.0 + (n.a-0.5)*139.0;
    float bank = smoothstep(416.0, 647.0, level) * (1.0 - smoothstep(675.0, 981.0, level));
    d = max(d, bank * smoothstep(0.456, 0.69, shape + 0.102 * n.a - 0.08 * (n.b - 0.5)) * b);
  }
  float mist = MIST * smoothstep(base - 40.0, base + 170.0, h) * (1.0 - smoothstep(base + 380.0, base + 650.0, h))
             * smoothstep(0.30, 0.80, n.g * 0.7 + n.b * 0.3) * (0.15 + 0.85 * min(b * 1.6, 1.0))
             * smoothstep(CITY_CLEAR.x, CITY_CLEAR.y, length(p.xz - CITY_XZ));
  // the small-scale erosion frays the body of the cloud; on the faint mist it only varies the density (it would wipe it out)
  if (detail > 0.5 && (d > 0.0 || mist > 0.0)) {
    float e = texture(uNoise3, q / 760.0 + vec3(0.0, uTime * 0.004, 0.0)).b;
    d = clamp(d - (1.0 - e) * 0.48 * (1.0 - d), 0.0, 1.0);
    mist *= 0.45 + 0.9 * e;
  }
  gDeck = d;
  return max(d, mist);
}
float cloudAt(vec3 p) { float hf; float b = cloudBase(p, hf); return b > 0.02 ? cloudShape(p, b, hf, 0.0) : 0.0; }
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5); }

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uCamFwd + uCamRight * ndc.x * uProj.x + uCamUp * ndc.y * uProj.y);
  float dep = texture2D(tDepth, vUv).r;
  float tScene = dep >= 0.99999 ? 1e9 : (exp2(dep * uDepthK) - 1.0) / max(dot(rd, uCamFwd), 1e-4);

  vec3 sc = vec3(0.0);
  float T = 1.0;
  float jit0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  // shafts: the air below the cloud is lit only where the cloud lets the sun through. A short march of the same
  // cloud shadow the ground uses, from the eye to the scene (or the cloud base), adds the light scattered by the
  // sunlit columns of haze; the shaded columns between them stay as they are.
  {
    float tEnd = min(tScene, 9000.0);
    if (rd.y > 0.0) tEnd = min(tEnd, max((uCloud.x - uCamPos.y) / rd.y, 0.0));
    float cosT = dot(rd, uSunDir);
    float ph = hg(cosT, 0.55) * 0.7 + 0.3 * 0.0796;
    float acc = 0.0;
    for (int i = 0; i < 16; i++) {
      float u = (float(i) + jit0) / 16.0;
      float tt = tEnd * u * u;
      vec3 p = uCamPos + rd * tt;
      float dens = uFog.x * exp(-max(p.y, 0.0) * uFog.y);
      float seg = tEnd * (2.0 * u) / 16.0;
      acc += smoothstep(0.55, 0.95, cloudShadow(p)) * dens * seg * exp(-uFog.x * tt * 0.8);
    }
    sc += uSunCol * ph * acc * uShafts * (uTime < ${T.CUT.toFixed(1)} ? 0.45 : 1.0);
  }

  // Forward scattering in the column of sunlit air over the citadel. Integrate
  // only as far as the first solid surface, leaving the foreground clear.
  if (uTime >= ${T.CUT.toFixed(1)}) {
    vec3 p = uCamPos + rd * (1700.0 / max(0.3, dot(rd.xz, vec2(-0.385, 0.923))));
    float across = dot(p.xz, vec2(-0.923, -0.385));
    vec2 q = vec2((across - 201.0 - 0.32 * (p.y - 250.0)) / 208.0, (p.y - 329.0) / 242.0);
    q.y *= 0.76;
    float eddy = texture(uNoise3, p / 810.0).b;
    float mist = exp(-dot(q,q)) * smoothstep(1150.0, 2030.0, tScene) * (0.59 + 0.47 * eddy);
    sc += vec3(0.49, 0.44, 0.376) * mist;
  }
  if (abs(rd.y) > 1e-5) {
    float ta = (uCloud.x - uCamPos.y) / rd.y, tb = (uCloud.y - uCamPos.y) / rd.y;
    float t0 = max(min(ta, tb), 0.0), t1 = min(max(ta, tb), min(tScene, 75000.0));
    if (t1 > t0) {
      float jit = jit0;
      float cosT = dot(rd, uSunDir);
      float phase = mix(hg(cosT, 0.62), hg(cosT, -0.28), 0.42);
      float t = t0, odKeep = 0.0;
      bool fresh = true;
      for (int i = 0; i < 110; i++) {
        float dt = max(90.0, t * 0.020);
        float tt = t + dt * jit;
        if (tt >= t1) break;
        vec3 p = uCamPos + rd * tt;
        float hf;
        float b = cloudBase(p, hf);
        gDeck = 0.0;
        if (b > 0.02) {
          float dens = cloudShape(p, b, hf, 1.0);
          if (dens > 0.004) {
            // light toward the sun: three samples (the near one stands for the first 250 m), taken at every other
            // step inside the cloud and reused for the step after (it changes slowly along the ray)
            vec3 L;
            if (gDeck > 0.004) {
              if (fresh) odKeep = cloudAt(p + uSunDir * 110.0) * 250.0 + cloudAt(p + uSunDir * 400.0) * 300.0 + cloudAt(p + uSunDir * 800.0) * 500.0;
              fresh = !fresh;
              float od = odKeep * SIGMA;
              L = uSunCol * (exp(-od) * phase + 0.30 * exp(-od * 0.15)) * 0.92;
            } else {
              // the thin mist under the cloud: lit by whatever sun the cloud above lets through (the same cloud
              // shadow the ground gets, one lookup in the baked map)
              float sv = cloudShadow(p);
              L = uSunCol * sv * (phase * 0.55 + 0.15) * 0.92;
            }
            // sky light: darker under the thick parts, lighter where the cloud is shallow
            L += uCloudAmb * mix(vec3(0.27, 0.30, 0.36), vec3(0.54, 0.60, 0.70), smoothstep(0.0, 0.8, hf)) * (0.50 + 0.50 * exp(-odKeep * SIGMA * 0.5 * step(0.004, gDeck)));
            if (uTime < ${T.CUT.toFixed(1)}) L = min(L, vec3(1.28)) * vec3(0.76,0.78,0.79);
            else L *= vec3(0.96, 0.99, 1.06) * (0.59 + 0.84 * texture(uNoise3, p / 3700.0).a);
            L = applyFog(L, uCamPos, p);
            float a = 1.0 - exp(-dens * SIGMA * dt);
            sc += T * a * L;
            T *= 1.0 - a;
            // nearly opaque: stop, and let the cloud already seen stand for the little that is left
            if (T < 0.05) { sc /= 1.0 - T; T = 0.0; break; }
          }
        }
        // in the thin mist or in clear air (no body of cloud) nothing changes quickly: longer steps
        t += gDeck > 0.004 ? dt : dt * 1.7;
      }
    }
  }
  gl_FragColor = vec4(sc, T);
}`;

const FINAL_FRAG = /* glsl */`
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tCloud;
uniform float uExposure;
uniform float uFade;
uniform float uSeed;
uniform vec2 uBloom;   // threshold (scene radiance), strength
uniform vec4 uGrade;   // rgb: tint (after the film curve), a: saturation
uniform vec2 uTone;    // contrast of the S curve, lift of the blacks
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// a little light spilling around the brightest stone: 12 taps on two rings, only what is over a threshold
vec3 bloom(vec2 uv) {
  vec2 px = 1.0 / vec2(textureSize(tScene, 0));
  vec3 s = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472;
    vec2 d1 = vec2(cos(a), sin(a)), d2 = vec2(cos(a + 0.5236), sin(a + 0.5236));
    s += max(texture2D(tScene, uv + d1 * px * 5.0).rgb - uBloom.x, 0.0) * 0.6;
    s += max(texture2D(tScene, uv + d2 * px * 13.0).rgb - uBloom.x, 0.0) * 0.4;
  }
  return s / 6.0 * uBloom.y;
}
void main() {
  vec3 c = texture2D(tScene, vUv).rgb;
  // Slight lens softness keeps specular edges and fine grass from buzzing in motion.
  vec2 texel = 0.82 / vec2(textureSize(tScene, 0));
  vec2 other = vec2(texel.x, -texel.y);
  c = c * 0.74 + 0.065 * (texture2D(tScene, vUv + texel).rgb + texture2D(tScene, vUv - texel).rgb
                          + texture2D(tScene, vUv + other).rgb + texture2D(tScene, vUv - other).rgb);
  c += bloom(vUv);
  // the clouds were marched at half size with a jittered start: a small blur takes the pattern out
  vec2 px = 0.85 / vec2(textureSize(tCloud, 0));
  vec4 cl = texture2D(tCloud, vUv) * 0.36 + (texture2D(tCloud, vUv + px) + texture2D(tCloud, vUv - px) + texture2D(tCloud, vUv + vec2(px.x, -px.y)) + texture2D(tCloud, vUv + vec2(-px.x, px.y))) * 0.16;
  c = c * cl.a + cl.rgb;
  c = aces(c * uExposure);
  c = pow(c, vec3(1.0 / 2.2));
  // grade: muted, a gentle S, cool shadows and warm light
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uGrade.a);
  c = mix(c, c * c * (3.0 - 2.0 * c), uTone.x);
  c *= mix(vec3(0.945, 1.0, 1.016), vec3(1.035, 1.00, 0.968), smoothstep(0.10, 0.80, l));
  c = c * uGrade.rgb + uTone.y * (1.0 - c);
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q, q) * 0.62;
  c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * 0.014;
  gl_FragColor = vec4(c * uFade, 1.0);
}`;

/** 云影图覆盖的范围（米）和分辨率：约 27 米一个纹素。 */
const BAKE = { x0: -18000, z0: -16000, size: 28000, res: 1024 };
/** 云这一趟每秒重算几次（镜头不动时）。 */
const CLOUD_HZ = 6;
/** 天气每秒漂移多少（与 main.js 里 uWeather.x 的 t * 0.00022 一致；那边改了这里要一起改）。 */
const WEATHER_RATE = 0.00022;

export function makeSky(shared) {
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const mat = new THREE.ShaderMaterial({ uniforms: withShared(shared), vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.name = 'sky';
  return mesh;
}

export class Post {
  constructor(renderer, shared) {
    this.renderer = renderer;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.mesh = new THREE.Mesh(tri, null); this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.Camera();
    const off = { depthTest: false, depthWrite: false };
    this.cloudMat = new THREE.ShaderMaterial({ ...off, vertexShader: POST_VERT, fragmentShader: CLOUD_FRAG, uniforms: withShared(shared, {
      tDepth: { value: null }, uCamPos: { value: new THREE.Vector3() }, uCamRight: { value: new THREE.Vector3() }, uCamUp: { value: new THREE.Vector3() },
      uCamFwd: { value: new THREE.Vector3() }, uProj: { value: new THREE.Vector2() }, uDepthK: { value: 1 }, uShafts: { value: 1.2 }, uCloudAmb: { value: 1 } }) });
    this.finalMat = new THREE.ShaderMaterial({ ...off, vertexShader: POST_VERT, fragmentShader: FINAL_FRAG, uniforms: {
      tScene: { value: null }, tCloud: { value: null }, uExposure: { value: 0.42 }, uFade: { value: 1 }, uSeed: { value: 0 }, uBloom: { value: new THREE.Vector2(2.2, 0.35) }, uGrade: { value: new THREE.Vector4(1, 1, 1, 0.86) }, uTone: { value: new THREE.Vector2(0.38, 0) } } });
    this.sceneRT = null; this.cloudRT = null;

    this.shared = shared;
    // 云影图：覆盖地形中景、白城一带，以及光柱取样会投到的地方
    this.bakeRect = new THREE.Vector4(BAKE.x0, BAKE.z0, 1 / BAKE.size, 1 / BAKE.size);
    this.bakeRT = new THREE.WebGLRenderTarget(BAKE.res, BAKE.res, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false });
    this.bakeMat = new THREE.ShaderMaterial({ ...off, vertexShader: POST_VERT, fragmentShader: BAKE_FRAG, uniforms: withShared(shared, {
      uWeather: { value: new THREE.Vector3() }, uShadowRect: { value: new THREE.Vector4(0, 0, 0, 0) }, uShadowMap: { value: null }, uBakeRect: { value: this.bakeRect } }) });
    shared.uShadowMap.value = this.bakeRT.texture;
    this.bakeKey = '';
    // 云这一趟用自己的时间和天气（取整到 1/6 秒），不跟着每一帧走
    const cu = this.cloudMat.uniforms;
    cu.uTime = { value: 0 }; cu.uWeather = { value: new THREE.Vector3() };
    /** 为 false 时每一帧都完整重画云影图和云，不沿用上一张。 */
    this.cloudCache = true;
    this.cloudKey = '';
  }

  setSize(w, h) {
    if (this.sceneRT) { this.sceneRT.dispose(); this.cloudRT.dispose(); }
    const depth = new THREE.DepthTexture(w, h);
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.cloudRT = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.cloudKey = '';
  }

  /**
   * 云这一趟看到的时间：取整到 1/6 秒。天气的漂移量按取整后的时间倒推回去（main.js 里每秒 WEATHER_RATE）。
   * 这样云图只是"取整后的时间 + 镜头"的函数：同一秒不管之前画过什么，结果都一样。
   */
  cloudClock() {
    const sh = this.shared, t = sh.uTime.value, tq = Math.floor(t * CLOUD_HZ + 1e-6) / CLOUD_HZ;
    // 倒推出来的天气偏移有浮点误差，取整到 1e-9（约 0.03 毫米），这样同一个取整时间得到的值逐位相同、缓存才认得出
    return { tq, wx: Math.round((sh.uWeather.value.x - (t - tq) * WEATHER_RATE) * 1e9) / 1e9 };
  }

  render(scene, camera, fade, frame) {
    const r = this.renderer, sh = this.shared;
    if (FILM) {
      // 这个镜头的配光与调色（只由 t 决定；main.js 每帧先把 uSkyAmb 设回自己的值，这里再乘倍数，不会累积）
      const L = sh.uTime.value < T.CUT ? FILM.ride : FILM.reveal, f = this.finalMat.uniforms, tt = (SHADOW_Y - (CITY.y + L.hole[0])) / SUN_DIR.y;
      sh.uFog.value.x = L.fog; sh.uSunCol.value.set(...L.sun).multiplyScalar(3.9);
      sh.uSunHole.value.set(CITY.x + SUN_DIR.x * tt, CITY.z + SUN_DIR.z * tt, 1 / L.hole[1], L.hole[2]); sh.uSunHole2.value.w = L.hole2;
      sh.uCloud.value.z = L.cover[0]; sh.uCloud.value.w = L.cover[1]; sh.uSkyAmb.value.multiplyScalar(L.amb);
      this.cloudMat.uniforms.uCloudAmb.value = L.cloudAmb;
      f.uGrade.value.set(...L.grade); f.uTone.value.set(...L.tone); f.uExposure.value = L.exposure;
    }
    const { tq, wx } = this.cloudClock();
    // 影响云的共享量：有人现场改了它们，缓存也要失效
    const look = [sh.uCloud.value, sh.uStorm.value, sh.uSunHole.value, sh.uSunHole2.value, sh.uSunDir.value, sh.uSunCol.value, sh.uFog.value].map((v) => v.toArray().join(',')).join(';') + ';' + sh.uCloudShadowY.value
      + ';' + wx + ',' + sh.uWeather.value.y + ',' + sh.uWeather.value.z;
    const reuse = this.cloudCache && frame !== 0;

    // 云影图（场景里所有材质的云影和云这一趟的光柱都查它，所以在画场景之前）
    const bakeKey = tq + '|' + look;
    if (!reuse || bakeKey !== this.bakeKey) {
      this.bakeMat.uniforms.uWeather.value.set(wx, sh.uWeather.value.y, sh.uWeather.value.z);
      this.mesh.material = this.bakeMat;
      r.setRenderTarget(this.bakeRT); r.render(this.scene, this.cam);
      this.bakeKey = bakeKey;
    }
    sh.uShadowRect.value.copy(this.bakeRect);

    r.setRenderTarget(this.sceneRT); r.clear(); r.render(scene, camera);

    // 云：镜头、投影、画布尺寸、场景时间、影响云的共享量都没变就沿用上一张
    const u = this.cloudMat.uniforms, e = camera.matrixWorld.elements, th = Math.tan(camera.fov * Math.PI / 360);
    // The depth input also sees the moving rider and grass when the camera is locked.
    const cloudKey = sh.uTime.value + '|' + look + '|' + e.join(',') + '|' + camera.fov + ',' + camera.aspect + ',' + camera.far + '|' + this.cloudRT.width + 'x' + this.cloudRT.height + '|' + u.uShafts.value + ',' + u.uCloudAmb.value;
    if (!reuse || cloudKey !== this.cloudKey) {
      u.tDepth.value = this.sceneRT.depthTexture;
      u.uTime.value = tq; u.uWeather.value.set(wx, sh.uWeather.value.y, sh.uWeather.value.z);
      u.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
      u.uCamRight.value.set(e[0], e[1], e[2]); u.uCamUp.value.set(e[4], e[5], e[6]); u.uCamFwd.value.set(-e[8], -e[9], -e[10]);
      u.uProj.value.set(th * camera.aspect, th); u.uDepthK.value = Math.log2(camera.far + 1);
      this.mesh.material = this.cloudMat;
      r.setRenderTarget(this.cloudRT); r.render(this.scene, this.cam);
      this.cloudKey = cloudKey;
    }

    const f = this.finalMat.uniforms;
    f.tScene.value = this.sceneRT.texture; f.tCloud.value = this.cloudRT.texture; f.uFade.value = fade; f.uSeed.value = Math.floor(sh.uTime.value * 24 + 1e-6) % 61;
    this.mesh.material = this.finalMat;
    r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
}
