// 霍比屯的整个场景：把地（land.js）、洞府（holes.js）、草木（flora.js）、道具与马车（village.js、props.js）、天空（sky.js）装进一个舞台。
// 可以自由走动的页面（shire-page.js）和导出电影效果的页面（film-page.js）都用它。
import * as THREE from 'three';
import { buildLand } from './land.js';
import { makeSky, HORIZON } from './sky.js';
import { buildHoles } from './holes.js';
import { buildFlora, buildGrass } from './flora.js';
import { planVillage, buildVillage } from './village.js';
import { buildTurf } from './turf.js';

export const SUN = [-0.55, 0.70, 0.46];   // 指向太阳：西南方、仰角约 44°。袋底洞朝南，门脸受光；从东南坡往西北看时是侧光
export const FOG_DENSITY = 0.0011;

/**
 * 在 stage（src/street/stage.js 建的舞台，createStage(canvas, { exposure: 0.98, sun: SUN })）里搭霍比屯。
 * off(k) 为真时跳过那一部分（'holes' | 'trees' | 'grass' | 'turf' | 'props'）；turfRadius 是细密草层的半径（米）。
 * 返回 { land, sky, parts, turf, plan, rel, gy, BE, VT, update(t, eye, camera, { sync }), aimSun(target, dist) }：
 *   rel(dx, dy, dz)  袋底洞门口的局部坐标（右、上、朝外）→ 世界坐标；gy(x, z, h) 地面上方 h 米的点
 *   update           摆好第 t 秒会动的东西（马车、风里的草木、云）；eye 是镜头位置（草的疏密按它定）
 *   aimSun           让阴影图罩住镜头看的地方：看得近就罩得小、影子清楚
 */
export async function buildShire(stage, off = () => false, { turfRadius = 40 } = {}) {
  const { scene, camera, renderer } = stage;
  const tick = () => new Promise((r) => setTimeout(r, 0));
  camera.near = 0.3; camera.far = 5000;
  scene.background = HORIZON.clone();
  scene.fog = new THREE.FogExp2(HORIZON.clone().multiplyScalar(1.02), FOG_DENSITY);
  stage.hemi.color.setRGB(0.62, 0.74, 0.95); stage.hemi.groundColor.setRGB(0.34, 0.38, 0.22); stage.hemi.intensity = 0.95;
  stage.sun.color.setRGB(1.0, 0.94, 0.82); stage.sun.intensity = 3.15;
  const sky = makeSky(SUN); scene.add(sky);

  await tick();
  const land = buildLand();
  scene.add(land.group);
  const parts = { land };

  // 水面和玻璃的反光：把天空烘成一张环境图（只给它们用，别的材质仍然只受太阳和天光）
  { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(makeSky(SUN));
    const env = pm.fromScene(es, 0, 0.1, 100).texture; land.water.material.envMap = env; parts.env = env; pm.dispose(); }

  await tick();
  if (!off('holes')) { parts.holes = buildHoles(land, parts.env); scene.add(parts.holes.group); }
  await tick();
  const plan = planVillage(land);
  if (!off('trees')) { parts.flora = buildFlora(land, parts.holes || {}, plan); scene.add(parts.flora.group); }
  await tick();
  if (!off('grass')) { parts.grass = buildGrass(land, parts.holes ? parts.holes.roofGrass : [], parts.flora ? parts.flora.tufts : null); scene.add(parts.grass.group); }
  const turf = !off('grass') && !off('turf') ? buildTurf(land, { radius: turfRadius, band: Math.round(turfRadius * 0.3) }) : null;   // 镜头附近的细密草，按需生成（turf.js）
  if (turf) scene.add(turf.group);
  await tick();
  if (!off('props') && parts.holes) { parts.village = buildVillage(land, parts.holes.mats, plan); scene.add(parts.village.group); }
  const VT = parts.village ? parts.village.villageT : 0;

  const be = land.holes[0], BE = new THREE.Vector3(be.x, be.level, be.z);
  const rel = (dx, dy, dz) => [be.x + be.rx * dx + be.fx * dz, be.level + dy, be.z + be.rz * dx + be.fz * dz];
  const gy = (x, z, h = 0) => [x, land.groundY(x, z) + h, z];

  /** sync = true：细草层把镜头周围该有的块一次生成完（导出电影时用）；否则每帧只花几毫秒、视野里的先生成。 */
  const update = (t, eye, cam = camera, { sync = false } = {}) => {
    land.uniforms.uTime.value = t; sky.material.uniforms.uTime.value = t;
    for (const k in parts) if (parts[k] && parts[k].update) parts[k].update(t, eye, cam);
    if (turf) turf.update(eye, cam, { sync });
  };
  const aimSun = (target, dist, dir = SUN) => {
    const rad = Math.min(230, Math.max(26, dist * 0.85));
    stage.setSun(dir, [target.x, target.y, target.z], rad);
    stage.sun.shadow.normalBias = 0.02 + rad * 0.0009; stage.sun.shadow.bias = -0.0004;
  };
  return { land, sky, parts, turf, plan, rel, gy, BE, VT, update, aimSun };
}
