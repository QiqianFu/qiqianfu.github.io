// 图三地面上的点缀（归做地形的人）：岸边、石缝、林下的草丛（../parts/tuft.js）。
// 导出 natureExtras(stage, { height, onPlatform, streamAt, waterLen }) → Group | null。确定性的；风是 stage.time 的纯函数（周期整除 SHOT.duration）。
import * as THREE from 'three';
import { rng } from '../stage.js';
import { LAYOUT, PLATFORM, SHOT } from './layout.js';
import { grassTufts } from '../parts/tuft.js';
import { pavingMaterial } from '../rock.js';

/**
 * 弧形石铺地面（rock.js 的 pavingMaterial 外面再包一层老化）：参考图里是大块浅色石板，板与板之间明暗冷暖差得开，
 * 还有几米大小的磨损 / 水渍 / 发暗的斑，缝边一圈略深。参数同 pavingMaterial；另有 weather = 1 老化的强度。
 */
export function pavingWeathered(renderer, opts = {}) {
  const mat = pavingMaterial(renderer, opts), base = mat.onBeforeCompile, wx = opts.weather ?? 1, baseKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh) => {
    base(sh);
    sh.uniforms.uPavWeather = { value: wx };
    sh.fragmentShader = sh.fragmentShader
      // 弧形边石以内是偏斜的长条板。纵缝趋直，横缝沿斜线错开。
      .replace('float rr = uPavA.z - r,', 'float rr = max(uPavA.z - r, vPavPos.x + 0.018*vPavPos.z + 0.12),')
      .replace('th / 6.2831853 * n + pavHash(vec2(ringId, 3.0))', '(-vPavPos.z - 2.43*vPavPos.x) / slabLen + pavHash(vec2(ringId, 3.0))')
      .replace('2.0 * a / pitch', '1.15 * a / pitch')
      .replace('sqrt(c)', 'c')
      .replace('uniform vec4 uPavA, uPavB;', 'uniform vec4 uPavA, uPavB;\n        uniform float uPavWeather;')
      .replace('diffuseColor.rgb *= albedo;', /* glsl */`
          {
            // slab to slab: some replaced / less worn slabs are clearly lighter or darker, warmer or greyer
            float hv = pavHash(id + 71.0), hw = pavHash(id + 113.0);
            albedo *= mix(1.0, 0.89 + 0.19 * hv, uPavWeather);
            albedo *= mix(vec3(1.0), mix(vec3(1.05, 1.0, 0.92), vec3(0.95, 0.98, 1.02), hw), uPavWeather);
            // stains and wear a few metres across (rain marks, the trodden path is paler)
            float s1 = texture2D(tPavSoil, vPavPos.xz / 19.0 + 0.31).a, s2 = texture2D(tPavStone, vPavPos.xz / 11.0 + 0.57).a;
            albedo *= mix(1.0, 0.89 + 0.23 * smoothstep(0.25, 0.75, s1 * 0.6 + s2 * 0.4), uPavWeather);
            // a warmer, pinkish sandstone than the grey base texture
            albedo *= mix(vec3(1.0), vec3(1.23, 1.0, 0.97), uPavWeather);
            // the radial joints are filled with pale mortar (the reference shows them as thin light lines), the ring joints stay dark
            float jt = pavLine(dT, jw * 1.6, fwT, slabLen) * step(0.0, ringId);
            albedo = mix(albedo, vec3(1.3, 1.1, 0.79), jt * uPavWeather);
            // the rim of each slab is a little darker (dirt held along the joints)
            albedo *= 1.0 - 0.10 * uPavWeather * (1.0 - smoothstep(0.0, 0.25, min(dR, dT)));
          }
          diffuseColor.rgb *= albedo;`);
  };
  mat.customProgramCacheKey = () => baseKey + '-weathered';
  return mat;
}

export function natureExtras(stage, { height, onPlatform, streamAt, waterLen }) {
  const g = new THREE.Group(); g.name = 'nature-extras';
  const R = rng(611), pts = [];
  // 岸边：离水边 0.2–1.5 米、坡不太陡的地方，成簇
  for (let k = 0; k < 420; k++) {
    const x = -22 + 22 * R(), z = -64 + 52 * R();
    const q = streamAt(x, z), off = q.d - q.w / 2;
    if (q.s > waterLen + 4 || off < 0.15 || off > 3.5) continue;
    if (onPlatform(x, z) || Math.hypot(x - PLATFORM.x, z - PLATFORM.z) - PLATFORM.r < 0.4) continue;
    if (LAYOUT.keepOut.some((o) => Math.hypot(x - o.x, z - o.z) < o.r * 0.7)) continue;
    const y = height(x, z), e = 0.3, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
    if (sl > 1.6) continue;
    pts.push({ p: [x, y - 0.03, z], h: 0.35 + 0.5 * R(), dry: 0.4 + 0.5 * R(), droop: off < 0.8 ? 0.45 : 0.2 });
  }
  // 平台外沿（临溪一侧）的石缝和林下：镜头左前方
  for (let k = 0; k < 70; k++) {
    const a = Math.PI * (0.62 + 0.5 * R()), r = PLATFORM.r + 0.25 + 2.5 * R() ** 2;
    const x = PLATFORM.x + Math.cos(a) * r, z = PLATFORM.z + Math.sin(a) * r;
    if (z > -1.5) continue;
    const q = streamAt(x, z); if (q.d < q.w / 2 + 0.3) continue;
    pts.push({ p: [x, height(x, z) - 0.03, z], h: 0.08 + 0.16 * R(), dry: 0.5 + 0.4 * R() });
  }
  if (!pts.length) return null;
  const t = grassTufts(stage, pts, { seed: 9, loop: SHOT.duration, h: 0.5, per: [1, 3], spread: 0.4, blades: 12, segs: 3, trans: 1.0 });
  t.name = 'bank-tufts';
  g.add(t);
  g.userData.tufts = t.userData;
  return g;
}
