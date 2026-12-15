// 图一（山谷全景）建筑的"皮"：在 parts/skin.js 的 skin({ rich: true }) 上包一层，专门对付这个镜头的距离（600–900 米，1 像素约 0.4–0.6 米）。
// 只 import 共用文件的导出，不改它们。buildings.js 用。
//
// 这个距离上 skin.js 的宏观层还剩多少：它的噪声在波长 < 约 3 像素（≈ 1.5 米）时淡成平均值，所以 1 米的"换过的石头"、细雨痕看不见，
//   2.2 / 5.5 / 13 米那几档还在，但幅度是按 200–350 米调的，到这里只剩很淡的一层。所以这里另外按"整栋楼 → 墙段（零件的每一块）→ 4 / 9 米的格子"
//   三级在顶点色上加更大尺度、更大幅度的偏差，再把墙脚苔带、檐下水渍的全局强度调高。
//
// 接口：
//   materials()                          skin({ rich: true }) + 'interior'（洞口、窗洞、廊里的暗而暖的室内，不受阴影影响）。缓存。
//   splitStone(bag, { wall, trim, base, slab })
//                                        把零件里统统叫 'stone' 的每一块几何按形状分成 墙面 / 线脚（细长的：檐口、腰线、壁柱、券脸、窗框、尖塔墩）/
//                                        水平薄板（挑台、楼板、腰线环）/ 基座（顶面不高于底面 0.6 米的：勒脚、往下埋的基座），各换成给定的材料键。
//                                        零件是只读的，所以只能事后按形状分。返回 bag。
//   tintKeys(bag, keys, rgb)             给这些键的几何体都乘一个顶点色（没有的补白色）。
//   jitterPieces(bag, keys, seed, amp, warm)
//                                        "墙段级"的差异：袋子里每一块几何（一面墙、一个塔段、一片屋面）各乘一个随机的明度 / 冷暖。
//   cellVariation(root, spec)            合并后按世界坐标的格子给三角形加明度 / 冷暖偏差：spec = { 材质名: [格子米数, 幅度, 冷暖幅度], … }，
//                                        每种材质可以给两档格子（数组的数组），远看是一块块深浅不一的墙面、补过的屋面。
//   zoneWeather(root, zones)             写 skin.js 风化用的 aW（每个顶点按落在哪栋楼的范围里取那栋楼的底面 / 檐口高）。zones = [{ x, z, r, base, eave }]。
//   farUniforms                          远景宏观层（着色器，见 farLayer）的全局强度；materials() 里所有带风化的键都换成加了这一层的副本。
import * as THREE from 'three';
import { skin } from '../parts/skin.js';

/**
 * 远景的宏观层（这个文件自己的，叠在 skin.js 的宏观层上）：全局强度，运行时可调（控制台 demo.farUniforms）。
 *   uFar    总开关（0 = 只剩 skin.js 本身）
 *   uFarL   3–22 米的明度斑块幅度；uFarH 色相（偏暖黄 / 偏冷灰）幅度
 *   uFarS   从檐口、挑台往下拖的大水渍（宽 1–3 米、长 3–15 米）；uFarG 墙脚 2–4.5 米高的泛潮带
 *   uFarR   屋面：补过的瓦片块（2.4 × 1.2 米格子）、地衣 / 苔斑
 */
export const farUniforms = { uFar: { value: 1 }, uFarL: { value: 1 }, uFarH: { value: 1 }, uFarS: { value: 1 }, uFarG: { value: 1 }, uFarR: { value: 1 } };
if (typeof window !== 'undefined') window.farUniforms = farUniforms;
const FAR_KIND = {   // [明度, 色相, 水渍, 墙脚, 屋面块]
  wall: [0.42, 0.9, 0.7, 0.7, 0], trimW: [0.3, 0.5, 0.6, 0.7, 0], roof: [0.6, 0.8, 0, 0, 1.3], wood: [0.35, 0.5, 0.6, 0.5, 0],
};
/** 给一个 skin.js 的 weathered 材质做一个副本，onBeforeCompile 先跑原来的再加远景层（用到 skin 注入的 vWPos / vWN / vW 和噪声函数）。 */
function farLayer(base, kind) {
  const m = base.clone(), orig = base.onBeforeCompile, origKey = base.customProgramCacheKey(), K = FAR_KIND[kind];
  m.name = base.name;
  m.onBeforeCompile = (sh, r) => {
    orig(sh, r);
    Object.assign(sh.uniforms, farUniforms);
    const f = (v) => v.toFixed(3);
    const code = `
  {
    vec3 P = vWPos; vec3 wn = normalize(vWN);
    float vert = 1.0 - smoothstep(0.5, 0.9, abs(wn.y));
    float b1 = swN3(P / 3.2 + vec3(3.1, 0.0, 7.0)), b2 = swN3(P / 8.5 + vec3(1.0, 5.0, 2.0)), b3 = swN3(P / 22.0 + vec3(4.0, 1.0, 9.0));
    float lum = (b1 - 0.5) * 0.7 + (b2 - 0.5) * 1.0 + (b3 - 0.5) * 0.8;
    diffuseColor.rgb *= max(0.35, 1.0 + lum * ${f(K[0])} * uFarL * uFar);
    float hh = (swN3(P / 11.0 + vec3(9.0, 2.0, 4.0)) - 0.5) * 2.0;
    vec3 hue = hh > 0.0 ? vec3(1.10, 1.0, 0.80) : vec3(0.92, 0.82, 0.68);   // 第二轮：两头都是暖的——晒白的奶油 / 深一点的赭褐
    diffuseColor.rgb *= mix(vec3(1.0), hue, clamp(abs(hh) * ${f(K[1])} * uFarH * uFar, 0.0, 1.0));
    vec2 tg = normalize(vec2(-wn.z, wn.x) + 1e-4);
    float t = dot(P.xz, tg);
    ${K[2] > 0 ? `if (vW.y > 0.5) {
      float e = vW.y - 1.0;
      float len = 3.0 + 12.0 * swN(vec2(t / 3.1, 7.0));
      float s = smoothstep(0.52, 0.72, swN(vec2(t / 1.7, 2.0)) * 0.7 + swN(vec2(t / 0.7, 5.0)) * 0.3);
      s *= (1.0 - smoothstep(0.0, len, e)) * smoothstep(-0.2, 0.4, e) * vert;
      float k = clamp(s * ${f(K[2])} * uFarS * uFar, 0.0, 1.0);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.52, 0.40), k);
    }` : ''}
    ${K[3] > 0 ? `if (vW.x > 0.5) {
      float g = vW.x - 1.0;
      float edge = 1.8 + 2.7 * swN(vec2(t / 4.0, 1.0));
      float d = (1.0 - smoothstep(0.0, edge, g)) * (0.55 + 0.45 * swN(vec2(t / 1.5, 8.0)));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.64, 0.54, 0.42), clamp(d * ${f(K[3])} * uFarG * uFar, 0.0, 0.9));
    }` : ''}
    ${K[4] > 0 ? `{
      vec3 cell = floor(P / vec3(2.4, 1.2, 2.4));
      float hs = swH3(cell + 3.7), hs2 = swH3(cell + 11.3);
      float patchK = step(0.80, hs) * uFarR * uFar;
      diffuseColor.rgb *= 1.0 + patchK * (hs2 - 0.5) * 0.9;
      float l = swN3(P / 2.6 + 4.0) * 0.55 + swN3(P / 7.0 + 1.0) * 0.45;
      float lm = smoothstep(0.58, 0.72, l) * uFarR * uFar;
      vec3 lc = swH3(floor(P / 6.0)) < 0.6 ? vec3(0.90, 0.78, 0.58) : vec3(1.06, 0.84, 0.56);   // 第二轮：赭黄 / 橙褐的地衣，不要灰绿
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * lc, lm * 0.6);
      // 顺坡往下的深浅条（雨水和苔顺着瓦垄流下来的痕迹，宽 0.8–2.5 米），跨度大的屋面远看不再是一整片匀的灰
      float sl = swN(vec2(t / 1.4, 3.0 + floor(P.y / 6.0))) * 0.65 + swN(vec2(t / 0.6, 9.0)) * 0.35;
      float rs = smoothstep(0.55, 0.78, sl) * smoothstep(0.15, 0.5, wn.y) * uFarR * uFar;
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.64, 0.52), rs * 0.8);
      float lt = smoothstep(0.62, 0.8, 1.0 - sl) * smoothstep(0.15, 0.5, wn.y) * uFarR * uFar;
      diffuseColor.rgb *= 1.0 + 0.14 * lt;
    }` : ''}
  }`;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFar, uFarL, uFarH, uFarS, uFarG, uFarR;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
  };
  m.customProgramCacheKey = () => origKey + ':far:' + kind;
  return m;
}
const FAR_KEYS = { stone: 'wall', stoneW: 'wall', ashlar: 'wall', oldstone: 'wall', rubble: 'wall', plaster: 'wall', marble: 'trimW', paving: 'wall',
  roof: 'roof', cream: 'roof', roofCream: 'roof', roofSlate: 'roof', roofDark: 'roof', copper: 'roof', timber: 'wood', bluewood: 'wood' };

let MATS = null;
export function materials() {
  if (MATS) return MATS;
  // 洞口里的室内：暗的暖褐，略自发光（远处不至于死黑；参考了 arrival/buildings.js 的做法）
  const interior = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.07, 0.05, 0.036), emissive: new THREE.Color(0.02, 0.012, 0.006), roughness: 1, metalness: 0, vertexColors: true });
  interior.name = 'buildings:interior';
  const S = skin({ rich: true }), out = { ...S, interior };
  for (const [k, kind] of Object.entries(FAR_KEYS)) if (S[k] && S[k].onBeforeCompile && S[k].customProgramCacheKey) out[k] = farLayer(S[k], kind);
  out.rubble = out.oldstone;
  MATS = out;
  return MATS;
}

const box3 = new THREE.Box3(), size = new THREE.Vector3();
/** 按形状把 'stone' 分成墙 / 线脚 / 薄板 / 基座。 */
export function splitStone(bag, { wall = 'ashlar', trim = 'marble', base = 'oldstone', slab = null } = {}) {
  const list = bag.parts.get('stone');
  if (!list) return bag;
  bag.parts.delete('stone');
  const put = (k, g) => { if (!bag.parts.has(k)) bag.parts.set(k, []); bag.parts.get(k).push(g); };
  for (const g of list) {
    box3.setFromBufferAttribute(g.attributes.position); box3.getSize(size);
    const d = [size.x, size.y, size.z].sort((a, b) => a - b);
    if (box3.max.y <= 0.6) put(base, g);                                  // 埋在地里的基座、勒脚
    else if (size.y < 0.7 && d[2] > 1.5) put(slab || trim, g);            // 水平薄板：挑台、楼板、塔身每段顶上的腰线环
    else if (d[1] < 1.8) put(trim, g);                                    // 细长：檐口、腰线、壁柱、券脸、窗框、尖塔墩、柱子
    else put(wall, g);
  }
  return bag;
}

export function tintKeys(bag, keys, rgb) {
  for (const k of keys) for (const g of bag.parts.get(k) || []) mulColor(g, () => rgb);
  return bag;
}
function mulColor(g, f) {
  const n = g.attributes.position.count;
  let c = g.attributes.color;
  if (!c) { c = new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3); g.setAttribute('color', c); }
  const rgb = f();
  for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * rgb[0], c.getY(i) * rgb[1], c.getZ(i) * rgb[2]);
}

// 确定性的哈希（0..1）
export const h3 = (a, b, c) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const hashId = (id) => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

export function jitterPieces(bag, keys, seed, amp = 0.16, warm = 0.06) {
  let i = 0;
  for (const k of keys) for (const g of bag.parts.get(k) || []) {
    const r = h3(seed, i, 11), r2 = h3(seed, i++, 29), m = 1 + amp * (r - 0.5) * 2, w = warm * (r2 - 0.5) * 2;
    mulColor(g, () => [m * (1 + w), m, m * (1 - w)]);
  }
  return bag;
}

export function cellVariation(root, spec) {
  for (const m of root.children) {
    const s = m.isMesh && spec[m.material.name];
    if (!s) continue;
    const P = m.geometry.attributes.position, c = m.geometry.attributes.color;
    if (!c) continue;
    const levels = Array.isArray(s[0]) ? s : [s];
    for (let i = 0; i + 2 < P.count; i += 3) {
      const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
      let k = 1, w = 0;
      levels.forEach(([cell, amp, warm = 0.04], L) => {
        const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
        k *= 1 + amp * (h3(cx + 31 * L, cy, cz) - 0.5) * 2;
        w += warm * (h3(cx + 17, cy - 5 + 7 * L, cz + 3) - 0.5) * 2;
      });
      for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k * (1 + w), c.getY(j) * k, c.getZ(j) * k * (1 - w * 1.2));
    }
    c.needsUpdate = true;
  }
}

export function zoneWeather(root, zones) {
  for (const m of root.children) {
    if (!m.isMesh) continue;
    const P = m.geometry.attributes.position, aW = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      let best = null, bd = 1e9;
      for (const q of zones) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r && d < bd && y > q.base - 14) { bd = d; best = q; } }
      if (best) { aW[i * 2] = Math.max(0, y - best.base) + 1; aW[i * 2 + 1] = Math.max(0, best.eave - y) + 1; }
    }
    m.geometry.setAttribute('aW', new THREE.BufferAttribute(aW, 2));
  }
}
