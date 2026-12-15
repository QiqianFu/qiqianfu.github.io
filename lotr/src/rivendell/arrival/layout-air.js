import { A } from './layout-shot.js';
// 夕阳从山谷左后方掠过树冠。近处用山影和天光压暗，远处叠加照亮的水汽。
// 远景静态阴影和近景动态阴影分开，人物在路面上的投影每帧更新。
export const SUN = { dir: [-0.55, 0.55, -0.63], center: [0, 40, -300], radius: 340, intensity: 8.6 };

export const AIR = {
  // ---- 天空与雾
  horizon: [0.38, 0.21, 0.095], zenith: [0.42, 0.38, 0.26],
  fogColor: [0.030, 0.049, 0.056],
  density: 0.00048, fogBase: 20, fogFalloff: 400, fogMax: 0.95,
  density2: 0.00068, fogBase2: 0, fogFalloff2: 1e6, fogStart2: 380, fogColor2: [0.056, 0.082, 0.119],
  glow: [0.56, 0.32, 0.19], glowTight: 3, fogGlow: 1.0,
  // ---- 光
  sunColor: [1.0, 0.72, 0.50],
  skyLight: [0.42, 0.55, 0.66], groundLight: [0.20, 0.18, 0.10], ambient: 0.7,
  skySun: 0.5,
  bounce: [0.245, 0.193, 0.177], bounceUp: -0.3,
  bounceShade: 0.5, skyShade: 0.42,
  nearShade: { eye: [0, 100, 0], near: 80, far: 150, min: 0.39 },
  penumbra: [1.0, 1.12, 1.35],
  // ---- 画外左边的山影（见 ../air.js 的 FLAG_DEFAULT）：画面左下那片林子和谷底在它的影子里；交界从左上角的眩光斜着划到底边，
  // 交界上的锯齿在空气里是一道道从眩光里放射出来的光束。stage.flagCoords 查点（按现在的太阳）：老树 b≈21、s≈-0.27；
  // 左下的林子 b≈150–300、s≈-0.26…-0.43；左边那组多拱廊 b≈195、s≈-0.14（要受光）；中景的树 s≈0。b > 420 不受它影响。
  flag: {
    eye: [0, 100, 0], view: [0, -0.208, -0.978], dist: 250,
    edge: [[0, -0.22], [80, -0.22], [110, -0.15], [170, -0.2], [260, -0.18], [330, -0.22], [420, -1.5]],
    soft: 5, jag: 6, wave: 60, band: 80, depth: 0.38, stripe: [9, 300], gap: [0.34, 0.56], surface: 0.4, floor: 0.0,
  },
  // ---- 阴影
  shadowStatic: 'far', shadowSize: 4096, shadowSoft: 1.2, shadowBias: [1.2, 1.5],
  shadowNear: { center: [10, 82, -52], radius: 42 },
  // ---- 光柱：被逆光照亮的金色雾气
  shafts: {
    sunFog: [0.405, 0.243, 0.163], g: 0.55, g2: 0.88, g2Mix: 0.35, steps: 40, maxDist: 620, scale: 0.5, maxWidth: 1100,
    // 斜光穿过桥头、瀑脚和树林。中心在世界空间，近树和屋檐会遮挡雾。
    volumes: [
      { c: A(0.4, 0.445, 238), r: [17, 4.5, 24], d: 0.0041 },
      { c: A(0.49, 0.38, 232), r: [54, 24, 48], d: 0.0011 },
      { c: A(0.60, 0.36, 230), r: [28, 21, 54], d: 0.0010 },
      { c: A(0.33, 0.15, 390), r: [65, 70, 96], d: 0.00049 },
    ], mistSun: [1.7, 0.87, 0.44], mistAmb: [0.33, 0.16, 0.08],
    drift: 0.10, driftSpeed: 0.17, loop: 12,
  },
  // ---- 镜头眩光：左上角
  veil: { color: [1.35, 0.56, 0.21], size: 0.315, power: 2.4, at: [0.10, -0.10] },
  // ---- 合成
  exposure: 1.0, curve: 'gt',
  gt: { P: 1.0, a: 1.0, m: 0.22, l: 0.30, c: 1.05, b: 0.0 },
  grade: { wb: [1.088, 0.921, 0.927], shadows: [0.69, 0.98, 1.19], highlights: [1.1, 0.94, 0.94], pivot: 0.125, range: 2.4, contrast: 1.0, saturation: 1.08 },
  haze: { color: [1.0, 0.56, 0.32], amount: 0.10, size: 0.48, power: 1.6, at: [0.02, -0.05] },
  lift: [0.027, 0.044, 0.047],
  bloom: { strength: 0.72, threshold: 0.62, knee: 0.44, levels: 5 },
  ao: { radius: 1.6, intensity: 1.2, bias: 0.003, strength: 0.75, lumFade: [0.35, 1.0] },
  vignette: 0.1, dither: 1, hdrMax: 2.0,
  // ---- 环境反射探针（fx，见 ../fx/env.js）：建筑群上方的开阔处拍一张四周的立方体贴图，屋面 / 石材 / 岩石 / 水面的环境镜面反射取自它
  env: { at: [0, 78, -300], size: 256, intensity: 1 },
};
