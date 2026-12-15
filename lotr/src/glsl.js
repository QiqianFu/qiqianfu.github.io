// 所有材质共用的 GLSL 片段与一组共享 uniform。
// 没有用 three.js 的灯光系统：太阳、天光、云影、两张阴影图、空气透视全部在这里，一处改动处处生效。
// （着色器里的注释保持英文 ASCII。）
//
// 光的设计：破碎的风暴云，阳光从云缝里漏下来。太阳在西北、仰角约 35 度，从最后一个镜头看是从画面右侧照来，
// 岩脊朝镜头的一面最亮，各层城墙右半边受光、左半边背光。云的分布是两种尺度的"天气"噪声：
// 山上、平原上都有大小不一的光斑和云影；白城和勒马的山头上各有一个云缝（uSunHole / uSunHole2），
// 它们只是把那里的天气值压低一点，轮廓跟别处的云缝一样不规则。
import * as THREE from 'three';
import { SUN_DIR, CITY, HILL, heightAt } from './world.js';

/**
 * 云层的几何参数（米）：y0 是步进的下限，y1 是云顶。云本身的底在 y0 往上一段（atmosphere.js 的 cloudShape）：
 * 最下面是半透明的雾（罩住 450–760 米的山头，细看还能分辨），往上才是浓云。
 */
export const CLOUD = { y0: 300, y1: 2200 };
/** 云影取样的高度：地面上的光斑与云影按这个平面投下来（与降云之前的 640 + 30% × 1560 相同，光斑格局不变）。 */
const SHADOW_Y = 1108;

/**
 * 云洞：沿太阳方向把白城中部（离地约 150 米）投到云影取样高度上，那一点周围的云被挖掉；
 * 另一个小一些的云洞落在勒马的山头上，让骑手也站在光里。
 * 云洞固定在世界里（不随 uWeather 漂移），所以从勒马到定格白城和骑手一直在光里。
 */
function sunHole(x, y, z, r, k) {
  const t = (SHADOW_Y - y) / SUN_DIR.y;
  return new THREE.Vector4(x + SUN_DIR.x * t, z + SUN_DIR.z * t, 1 / r, k);
}

export function makeShared() {
  return {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(SUN_DIR.x, SUN_DIR.y, SUN_DIR.z) },
    uSunCol: { value: new THREE.Vector3(1.0, 0.88, 0.72).multiplyScalar(3.9) },
    uSkyAmb: { value: new THREE.Vector3(0.40, 0.46, 0.56).multiplyScalar(0.47) },
    uGroundAmb: { value: new THREE.Vector3(0.30, 0.27, 0.21).multiplyScalar(0.26) },
    uNoise3: { value: null },
    uNoise2: { value: null },
    uCityShadow: { value: null }, uCityShadowMat: { value: new THREE.Matrix4() },
    uNearShadow: { value: null }, uNearShadowMat: { value: new THREE.Matrix4() },
    uCloud: { value: new THREE.Vector4(CLOUD.y0, CLOUD.y1, 0.40, 0.51) },
    uCloudShadowY: { value: SHADOW_Y },
    uWeather: { value: new THREE.Vector3(0.13, 0.85, 1 / 30000) },
    uSunHole: { value: sunHole(CITY.x, CITY.y + 150, CITY.z, 520, 0.16) },
    uSunHole2: { value: sunHole(HILL.x, heightAt(HILL.x, HILL.z) + 2, HILL.z, 260, 0.16) },
    uStorm: { value: new THREE.Vector3(-900, 700, 0.05) },
    uFog: { value: new THREE.Vector3(3.4e-5, 1 / 1300, 9.0) },
    // 烘焙好的云影（atmosphere.js 的 Post 每 1/6 秒更新一次）：云影平面上每一点透过多少阳光。
    // uShadowRect = (x0, z0, 1/宽, 1/深)；z 分量为 0 表示没有烘焙，着色器退回直接算。
    uShadowMap: { value: null },
    uShadowRect: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
}

/** Vertex side: world position and normal out, logarithmic depth. */
export const VERT_PARS = /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vPos;
varying vec3 vNor;
`;
export const VERT_END = /* glsl */`
#include <logdepthbuf_vertex>
`;

export const FRAG_COMMON = /* glsl */`
#include <logdepthbuf_pars_fragment>
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyAmb;
uniform vec3 uGroundAmb;
uniform highp sampler3D uNoise3;
uniform sampler2D uNoise2;
uniform sampler2D uCityShadow;
uniform mat4 uCityShadowMat;
uniform sampler2D uNearShadow;
uniform mat4 uNearShadowMat;
uniform vec4 uCloud;    // slab bottom y, slab top y, coverage lo, coverage hi
uniform float uCloudShadowY; // height of the plane the cloud shadows are cast from
uniform vec3 uWeather;  // offset x, offset z, 1 / size of the weather pattern (m)
uniform vec4 uSunHole;  // a break in the cloud: centre x, z (world, on the cloud-shadow plane), 1 / radius, how far it lowers the weather
uniform vec4 uSunHole2; // a second, smaller gap (over the crest where the rider halts)
uniform vec3 uStorm;    // the weather value rises by z from world z = x to z = y
uniform vec3 uFog;      // density at y = 0, 1 / scale height, most optical depth
uniform sampler2D uShadowMap; // baked cloud shadow on the cloud-shadow plane
uniform vec4 uShadowRect;     // x0, z0, 1 / width, 1 / depth of the baked area; z = 0: not baked

float lotrHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// ---- the sky as a function of direction (also the colour of the haze in that direction)
// A storm sky: deep, slightly grey blue overhead in the gaps, a cold grey horizon, warmer toward the sun.
vec3 skyColor(vec3 rd) {
  float y = rd.y;
  float sd = max(dot(rd, uSunDir), 0.0);
  float hz = pow(1.0 - clamp(y, 0.0, 1.0), 4.0);
  vec3 zen = vec3(0.060, 0.130, 0.330);
  vec3 hor = vec3(0.40, 0.46, 0.54);
  vec3 c = mix(zen, hor, hz);
  vec2 rh = normalize(rd.xz + vec2(1e-5)), sh = normalize(uSunDir.xz);
  float sdH = max(dot(rh, sh), 0.0);
  c += vec3(0.50, 0.36, 0.18) * hz * sdH * sdH * sdH * 0.45;
  c += vec3(1.0, 0.82, 0.60) * (pow(sd, 8.0) * 0.10 + pow(sd, 160.0) * 0.9);
  if (y < 0.0) c = mix(c, hor * 0.90, smoothstep(0.0, -0.2, y));
  return c * 1.30;
}

// ---- weather: where clouds are, seen from above (shared by the cloud pass and by cloud shadows)
float cloudCover(vec2 xz) {
  // two scales of weather: big storm cells, and ragged breaks of a few hundred metres to a couple of km inside them
  vec2 uv = xz * uWeather.z + uWeather.xy;
  float w = texture(uNoise3, vec3(uv, 0.21)).r * 0.60 + texture(uNoise3, vec3(uv * 3.7 + vec2(0.37, 0.11), 0.57)).g * 0.40;
  // the storm thickens toward the city and the mountain behind it; out over the plains to the north it breaks up more
  w += uStorm.z * smoothstep(uStorm.x, uStorm.y, xz.y);
  // breaks that keep the sun on the city and on the crest: they lower the weather value instead of cutting a disc,
  // so their outline follows the same noise as every other break in the cloud
  vec2 h = (xz - uSunHole.xy) * uSunHole.z * vec2(1.0, 0.8);
  vec2 h2 = (xz - uSunHole2.xy) * uSunHole2.z;
  w -= uSunHole.w * exp(-dot(h, h)) + uSunHole2.w * exp(-dot(h2, h2));
  return smoothstep(uCloud.z, uCloud.w, w);
}
// how much sun gets through at point q of the cloud-shadow plane
float cloudShadowQ(vec2 q) {
  float c = cloudCover(q);
  float d = texture(uNoise3, vec3(q / 4200.0, 0.4)).g;
  // thick cloud lets little through, thin cloud a good part; the edge is soft and frayed
  return 1.0 - 0.80 * smoothstep(0.28, 0.62, c * (0.45 + 0.85 * d));
}
float cloudShadow(vec3 P) {
  float t = (uCloudShadowY - P.y) / uSunDir.y;
  vec2 q = P.xz + uSunDir.xz * t;
  // the baked map where there is one (one 2D sample instead of three 3D ones)
  if (uShadowRect.z > 0.0) {
    vec2 uv = (q - uShadowRect.xy) * uShadowRect.zw;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) return texture(uShadowMap, uv).r;
  }
  return cloudShadowQ(q);
}

// ---- shadow maps (orthographic, plain depth)
float shadowPCF(sampler2D map, mat4 M, vec3 P, float bias, float texel) {
  vec4 sc = M * vec4(P, 1.0);
  vec3 uv = sc.xyz * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || uv.z > 1.0 || uv.z < 0.0) return 1.0;
  float s = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    float d = texture2D(map, uv.xy + vec2(float(i), float(j)) * texel).r;
    s += step(uv.z - bias, d);
  }
  return s / 9.0;
}

// ---- light: the sun (times how much of it arrives) and the sky
// The sky light is not uniform: the half of the sky toward the sun (lit cloud edges, the gap) is brighter
// and warmer than the dark storm cloud opposite, and sunlit ground throws a little warm light back up.
vec3 lotrShade(vec3 albedo, vec3 N, float ao, float sunVis) {
  float ndl = max(dot(N, uSunDir), 0.0);
  float up = N.y * 0.5 + 0.5;
  vec2 sh = normalize(uSunDir.xz);
  float side = dot(N.xz, sh);
  vec3 sky = uSkyAmb * (1.0 + 0.30 * side) * mix(0.55, 1.0, up);
  vec3 grd = uGroundAmb * (1.0 - up) * 2.0;
  vec3 amb = (sky + grd) * ao;
  return albedo * (uSunCol * ndl * sunVis + amb);
}

// ---- the air between the eye and a point: exponential in height, bluer light scattered out first
vec3 applyFog(vec3 col, vec3 ro, vec3 P) {
  vec3 v = P - ro;
  float t = length(v);
  vec3 rd = v / max(t, 1e-3);
  float k = rd.y * uFog.y * t;
  float f = abs(k) < 1e-3 ? 1.0 : (1.0 - exp(-k)) / k;
  float od = min(uFog.x * exp(-ro.y * uFog.y) * t * f, uFog.z);
  vec3 T = exp(-od * vec3(0.70, 0.92, 1.22));
  vec3 haze = skyColor(normalize(vec3(rd.x, 0.05 + max(rd.y, 0.0) * 0.3, rd.z)));
  return col * T + haze * (1.0 - T);
}
`;

export const FRAG_END = /* glsl */`
#include <logdepthbuf_fragment>
`;

/** 把共享 uniform 和材质自己的 uniform 合在一起（共享的是同一批对象，改一次全部更新）。 */
export const withShared = (shared, own = {}) => Object.assign({}, shared, own);
