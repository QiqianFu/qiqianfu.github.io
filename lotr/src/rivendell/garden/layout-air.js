// 低角度金色侧逆光，阴影偏蓝。两处局部水汽分别位于瀑布底和坐像石台前。
// 太阳和大气交给舞台，石面反光及焦外柔化见 light.js。
import { SHOT } from './layout-shot.js';

export const SUN = { dir: [0.801, 0.48, -0.36], center: [2, 2, -24], radius: 34, intensity: 7.0 };

export const AIR = {
  // ---- 天空与雾：薄的金色雾。背阴的空气偏冷偏暗，受光的空气由光柱那一遍加上金色
  horizon: [0.62, 0.50, 0.30], zenith: [0.30, 0.36, 0.46],
  fogColor: [0.06, 0.07, 0.085],              // 背阴空气的颜色（远处阴影里的东西淡向它）
  density: 0.0011, fogBase: 0, fogFalloff: 60, fogMax: 0.9,   // 第三代试过 0.004：光柱把整幅洗亮洗灰（树干 10 → 39），退回   // 很薄：参考图是清透的，70 米外的山墙屋只淡掉一点
  // ---- 光：暖的太阳，冷的天光
  sunColor: [1.0, 0.80, 0.50],
  skyLight: [0.44, 0.58, 0.84], groundLight: [0.30, 0.25, 0.15], ambient: 0.7,   // 天光偏蓝：阴影是冷的灰蓝；从地面反上来的光是暖的
  bounce: [0.24, 0.17, 0.08], bounceUp: -0.45,
  nearShade: { eye: [0, 0.42, 0], near: 13, far: 28, min: 0.72 },   // 前景（树干、灌木）被画外的树冠挡掉一部分天光：老树干近乎黑，灌木团间的缝是暗的                                 // 受光的石铺地面反到背光面上的暖光
  penumbra: [1.0, 1.15, 1.45],                // 阴影边缘偏暖橙
  // ---- 阴影：近景
  shadowSize: 4096, shadowSoft: 1.2, shadowBias: [1.2, 1.5],
  shadowPenumbra: 0.025, shadowPenumbraMax: 12,   // 脚下的影子是硬的，离投影物每远 1 米半影宽约 2.5 厘米（真太阳约 1 厘米，这里放大了些）
  // ---- 光柱（受光的金色空气；树冠之间柔和的光束）。逆光时前向散射强，sunFog 要比侧光时小，不然整幅蒙一层灰
  shafts: {
    sunFog: [0.13, 0.16, 0.16], g: 0.5, steps: 32, maxDist: 110, scale: 0.5, maxWidth: 1100,
    volumes: [{ c: [-1, 7, -38], r: [9, 10, 7], d: 0.008 }, { c: [3.5, 0.22, -15], r: [3.3, 1.56, 3.4], d: 0.052 }],   // 坐像背后瀑布落脚处的水汽
    mistSun: [0.18, 0.26, 0.32], mistAmb: [0.13, 0.20, 0.205],
    drift: 0, loop: SHOT.duration,
  },
  // ---- 接触阴影
  ao: { radius: 0.6, intensity: 1.6, bias: 0.004, strength: 0.65, lumFade: [0.3, 0.9], scale: 0.5, maxWidth: 1300 },
  // ---- 合成
  exposure: 0.57, curve: 'gt',
  gt: { P: 1.0, a: 1.0, m: 0.22, l: 0.38, c: 1.0, b: 0.0 },     // c = 1：暗部不额外压黑（参考图的暗部是通透的）
  grade: { wb: [1.02, 0.98, 0.94], shadows: [0.75, 1.0, 1.27], highlights: [1.04, 0.93, 0.89], pivot: 0.16, range: 2.5, contrast: 1.0, saturation: 1.12 },
  // 第一代：暗部偏冷的灰蓝（石像、凉亭、水），黑位抬一点（不死黑）；坐像背后瀑布一带一层暖空气（haze：只抬暗处，不冲白）
  lift: [0.012, 0.02, 0.028],
  haze: { color: [1.0, 0.66, 0.3], amount: 0.013, size: 0.45, power: 1.3, at: [0.5, 0.05] },
  bloom: { strength: 0.4, threshold: 1.0, knee: 0.4, levels: 3 },   // 克制：只有被照透的树冠边上一点
  vignette: 0.1, dither: 1, hdrMax: 2.0,
  // ---- 环境反射探针（fx）：平台上方、镜头和坐像之间的开阔处拍一张四周的立方体贴图，石材 / 铺地 / 岩石 / 水面的环境镜面反射都取自它（见 ../fx/env.js）
  env: { at: [7, 2.2, -13], size: 256, intensity: 1 },
};
