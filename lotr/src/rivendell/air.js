// Rivendell 的光与大气：太阳 + 天光 + 阴影图、天空、分层的雾、光柱、HDR 画面的合成（辉光、调色、色调映射）。
// stage.js 的 createStage 调 createAir(stage)，把 sun / hemi / sky / setSun / setAir / render 等挂到舞台上。
//
// 一帧怎么画（render）：
//   1. 场景画进一张 HDR（半浮点、4 倍多重采样、线性颜色）的渲染目标（阴影图在 shadowStatic 时只在载入后画一次）；
//   2. 光柱：半分辨率，沿视线对阴影图步进，算"被太阳照到的那部分空气"散射过来的光（air-post.js）；
//   3. 辉光：只取最亮的部分，逐级缩小再放大；
//   4. 合成：场景 + 光柱 + 辉光 → 曝光、调色 → 色调映射 → sRGB → 送到画布。
// 所以各材质只管输出线性的受光颜色：不要自己做色调映射，不要自己转 sRGB。
//
// 天空与雾：天空颜色是视线方向的函数 rvSky(dir)（地平线色 → 天顶色，朝太阳的方向加一团暖色的光晕）；
//   雾把远处的物体淡向"背阴空气的颜色"（fogColor；没给就是那个方向上的天空色），浓度随高度指数衰减，可以有两层（薄霾 + 贴谷底的浓雾）。
//   "被太阳照到的空气"更亮更暖的那一部分不在材质里，由光柱那一遍按阴影图逐点加上——所以阴影里的空气自然是冷的、暗的。
//   这些是用改写 three.js 自带的 fog 着色器片段实现的：
//   - 所有 three.js 自带材质（MeshStandardMaterial 等，fog 缺省为 true）自动带上，不用做任何事；
//   - 自写的 ShaderMaterial：设 fog: true、uniforms 里并入 THREE.UniformsLib.fog，顶点着色器里（算出 mvPosition 之后）
//     #include <fog_pars_vertex> / <fog_vertex>，片元着色器里 #include <fog_pars_fragment> / <fog_fragment>（写完 gl_FragColor 之后）；
//   - 想在自己的着色器里直接取天空色或手动加雾：把 stage.airGLSL() 返回的那段 GLSL 拼进片元着色器，里面有
//       vec3  rvSky(vec3 dir)                              天空色
//       vec3  rvFog(vec3 color, vec3 worldPos, vec3 camPos) 给颜色加雾
//       float rvFogAmount(vec3 worldPos, vec3 camPos)       雾盖住多少（0..1）
//       float rvSunVis(vec3 worldPos)                       这一点晒不晒得到太阳（0..1；只算"画外的山"那道解析的明暗交界，不含阴影图）
//       vec3  rvLight(vec3 worldPos, vec3 worldNormal)      这一点的漫反射受光（太阳 × rvSunVis + 天光 + 反弹光，已除以 π；不含阴影图）：
//                                                           不受光的自写材质（白水、雾团）用 颜色 × rvLight 就能和周围的明暗一致
//       常量 RV_SUN（指向太阳的单位向量）、RV_SUN_COLOR（太阳颜色 × 强度）
//
// 光照：three.js 自带的平行光 + 半球天光，另外改写了 lights 着色器片段，给所有受光材质加上：
//   - "画外的山"（flag）：一道解析的明暗交界，太阳只照到交界的一侧；边缘带锯齿，光柱就是从这些锯齿里漏出来的；
//   - 第二张近处的阴影图（shadowNear）：建筑群一带单独一张更清楚的，边缘和远处那张平滑过渡；
//   - 半影随距离变软（shadowPenumbra）：近景用，柱脚的影子硬、树冠的影子软；
//   - 天光按高度遮挡（skyOcc）：谷底看到的天少，环境光更暗；
//   - 反弹光（bounce）：从背着太阳的方向、略从下往上来的一层暖色补光，近似被照亮的岩壁和地面反过来的光。
//
// 雾和光照的参数是烘进着色器文本里的常量，所以 setAir 应当在建材质、画第一帧之前调用（scene.js 的 build 一开头）。
//   之后再调也行（调参用）：会让场景里所有材质重新编译，卡一下。
// 抗锯齿：WebGL2 里多重采样的缓冲不能逐样本读，只能整体 blit 解析（先平均、后色调映射）。很亮的样本会压过同一像素里的其他样本，
//   边缘就又成了锯齿。这里的办法是在每个片元输出时把亮度限制在 hdrMax 以内（fog 片段的最后），色调映射的白点也定在这附近，
//   这样四档覆盖率在色调映射之后仍然是四档可分辨的灰度。（不走 fog 片段的自写材质不受这个限制，自己别输出远大于 1 的值。）
// 着色器源码里的注释只能用英文 ASCII。
import * as THREE from 'three';
import { createPost } from './air-post.js';
import { createEnv, ENV_DEFAULT, fxOff } from './fx/env.js';

const f3 = (v) => `vec3(${v.map((x) => (+x).toFixed(5)).join(', ')})`;
const f1 = (x) => { const s = (+x).toFixed(7); return s; };

/** 缺省的空气参数（setAir 传进来的会盖掉同名的；flag / shafts / bloom / grade / gt 这几个对象按字段合并）。颜色都是线性 [r, g, b]。 */
export const AIR_DEFAULT = {
  // ---- 天空与雾
  horizon: [0.78, 0.80, 0.80],   // 地平线附近的天空色；没给 fogColor 时也是雾的基色
  zenith: [0.42, 0.55, 0.75],    // 天顶的天空色
  fogColor: null,                // 背阴空气的颜色（雾把远处淡向它）。null = 用那个方向的天空色（horizon / zenith）
  density: 0.0008,               // 雾在 fogBase 高度处的浓度（每米）；600 米外淡掉一半大约是 0.0012
  fogBase: 0,                    // 雾浓度的基准高度（米）
  fogFalloff: 1e6,               // 雾随高度衰减的尺度（米）：每升高这么多，浓度降到 1/e；很大 = 不随高度变（均匀雾）
  density2: 0,                   // 第二层雾（贴谷底的浓雾）在 fogBase2 高度处的浓度；0 = 没有
  fogBase2: 0, fogFalloff2: 40,  // 第二层的基准高度与衰减尺度
  fogColor2: null,               // 第二层自己的颜色（谷底的水雾在阴影里是灰白的）；null = 和第一层一样
  fogStart2: 0,                  // 第二层从离镜头多远（米）才开始有：> 0 时它是一层"远处的霾"，近处、中景清透，远处被洗淡（图二的峭壁）；0 = 从镜头起就有
  fogMax: 1.0,                   // 雾最多盖住多少（0..1）
  glow: [0, 0, 0],               // 朝太阳方向叠加的光晕颜色（线性，可以大于 1）；[0,0,0] = 没有
  glowTight: 8,                  // 光晕的集中程度：越大越小越集中
  fogGlow: 1.0,                  // 光晕有多少也染进雾里（0..1）：逆光一侧的雾更亮更暖
  // ---- 光
  sunColor: null, skyLight: null, groundLight: null, ambient: null,   // 太阳的颜色；天光的上 / 下颜色与强度
  bounce: [0, 0, 0],             // 反弹光的颜色 × 强度（和天光同一个量纲：辐照度）；[0,0,0] = 没有
  bounceUp: -0.35,               // 反弹光来的方向的竖直分量（负 = 从下往上）；水平方向固定为背着太阳
  bounceShade: 1.0,              // 离受光区很远的阴影深处（见 flag）反弹光还剩多少（0..1）
  skyShade: 1.0,                 // 同上，天光还剩多少（0..1）：画外的山不只挡太阳，也挡掉那一侧的天（图二左下的林子几乎是黑的）
  skySun: 0,                     // 天光的方向性（0..1）：朝着太阳那一侧（水平方向）的面天光多这么多倍，背着的少这么多（太阳周围的天更亮）
  skyOcc: null,                  // 天光按高度遮挡 [y0, y1, min]：y0 以下天光乘 min，y1 以上不遮，中间平滑过渡
  nearShade: null,               // 近处的环境光遮挡 { eye: [x, y, z], near: 米, far: 米, min }：离 eye 不到 near 米的点，天光和反弹光乘 min，far 米以外不遮，
                                 //   中间平滑过渡。图二用：前景（岩脊、老树、人）被画外的林子和山挡掉大半天光，是暗的；中景照常（直射光不受影响）
  penumbra: null,                // 半影的染色 [r, g, b] 指数（如 [1, 1.15, 1.4]：阴影边缘偏暖橙）；null = 不染
  flag: null,                    // "画外的山"：见 FLAG_DEFAULT
  // ---- 阴影
  shadowStatic: false,           // true = 阴影图只在载入后（和场景里物体的显隐变化时）画一次，按 t = 0 的状态画；
                                 //   'far' = 只有远处那张这样，近处那张（shadowNear）每帧重画——人在动的场景用
  shadowSize: 4096,              // 阴影图边长（像素）
  shadowSoft: 1.0,               // 阴影边缘的柔化半径（阴影图纹素）
  shadowBias: [1.2, 1.5],        // 防自阴影条纹的偏移：[沿光线, 沿法线]，单位是阴影图纹素。条纹（痤疮）多就调大，影子和物体脱开就调小
  shadowNear: null,              // 近处第二张阴影图 { center: [x, y, z], radius: 米, bias: [沿光线, 沿法线]（可省，缺省同 shadowBias） }：罩住最需要清楚影子的那一块
  shadowPenumbra: 0,             // 半影随距离变软（接触处硬、离投影物越远越软）：光源的角半径的正切（太阳实际约 0.005，画面上常用 0.01–0.02）；0 = 关，用固定的 shadowSoft
  shadowPenumbraMax: 8,          // 半影半径的上限（阴影图纹素）：越大远处的影子越软，但取样更稀、可能出颗粒
  hdrMax: 6,                     // 每个片元输出亮度的上限（线性，乘过曝光之后的值；最亮的通道超过它就整体压回来）。见文件开头"抗锯齿"：
                                 //   定在色调映射曲线快到白的地方（gt 曲线约 2）最干净；太低会削掉高光和辉光的来源
  // ---- 光柱（被太阳照到的空气）
  shafts: null,                  // 见 SHAFTS_DEFAULT；null = 没有这一遍
  // ---- 合成
  exposure: null,                // 曝光
  curve: 'aces',                 // 色调映射曲线：'aces'（three.js 的那条）或 'gt'（Uchimura / Gran Turismo，趾部和肩部可调）
  gt: null,                      // 见 GT_DEFAULT
  grade: null,                   // 调色，见 GRADE_DEFAULT
  bloom: null,                   // 辉光，见 BLOOM_DEFAULT；null = 没有
  ao: null,                      // 环境遮蔽（近景的接触阴影），见 AO_DEFAULT；null = 没有这两遍
  veil: null,                    // 镜头眩光（逆光时太阳一带的一大片光晕），见 VEIL_DEFAULT；null = 没有（不占绘制遍数）
  env: null,                     // 环境反射探针（石材 / 地面 / 岩石的环境镜面反射 + 水面的倒影来源），见 fx/env.js 的 ENV_DEFAULT；null = 没有
  haze: null,                    // 显示空间里的一层亮空气（电影里逆光时整幅画面被雾"洗"过的那种感觉），见 HAZE_DEFAULT；null = 没有
  lift: null,                    // 抬黑位 [r, g, b]（显示空间 0..1，色调映射之后）：纯黑变成这个颜色，其余按 c = lift + c × (1 − lift)；
                                 //   给偏冷的灰绿就是"暗部不死黑、偏冷"的电影调色。null = 不抬
  vignette: 0,                   // 暗角：画面四角压暗的比例（0 = 没有）
  dither: 1,                     // 输出时加的抖动（1 = ±半个 8 位色阶，肉眼看不见；防止暗部的渐变出色带）
};
/** "画外的山"：一道解析的明暗交界，太阳只照到交界的一侧。
 *  坐标取在垂直于阳光的平面里、从镜头量起：b 顺着视线往里（米），s 横跨光柱（a / b，无量纲）。
 *  同一条视线上 s 不变，所以 s 就是画面上的一个坐标：s 相同的点在画面上连成一条指向"反日点"的斜线（光柱的方向），往画面左上 s 增大。
 *  规则只有一条：点 (b, s) 在 s > s0(b) 时受光。edge 给出 s0(b)。所以
 *    - s0 很大的一段 b：那个深度上全在阴影里（例如前景：b 小于某个值的都不受光）；
 *    - s0 不随 b 变的一段：交界是画面上一条固定的斜线，它在空气里的锯齿就是一道道清楚的光柱。
 *  调的时候用 stage.flagCoords([x, y, z]) 查某个世界坐标点的 { b, s }。 */
export const FLAG_DEFAULT = {
  eye: [0, 0, 0],                // 镜头的位置（对构图那一刻的）
  view: [0, -0.15, -0.99],       // 镜头大致的朝向（决定"顺着视线"是哪个方向；镜头转了很多才需要改）
  dist: 800,                     // 镜头到主体的大致距离（米）：stripe / wave 的宽度是在这个距离上量的
  edge: [[0, -10]],              // s0(b)：[[b, s0], …] 按 b 升序，中间线性插值，两端外面取端点的值。缺省 = 处处受光
  soft: 12,                      // 半影宽度（米）：越大交界越柔
  jag: 30,                       // 交界线本身慢起伏的幅度（米）；0 = 一条光滑的线
  wave: 150,                     // 慢起伏的宽度（米，在 dist 那么远处）
  band: 250,                     // 交界往受光一侧这么宽（米）的带子里，阳光被切成一道道光柱（越靠近交界切得越深）
  depth: 0.8,                    // 光柱之间的暗缝有多暗（0 = 没有光柱，1 = 缝里全黑）
  stripe: [20, 700],             // 光柱的宽度（米，在 dist 那么远处）、沿视线方向的相干长度（米）
  gap: [0.38, 0.58],             // 光柱的疏密：噪声（0..1，多在 0.5 附近）低于 gap[0] 是暗缝，高于 gap[1] 是全亮；两个数一起调高 = 缝更宽、光柱更细
  surface: 0.5,                  // 物体表面上暗缝深浅的倍数（空气里是 1）：小一点，落在地上的光斑不那么花
  floor: 0.0,                    // 阴影一侧还剩多少阳光（0..1）
};
/** 光柱那一遍：沿视线步进，逐点问"这里晒不晒得到太阳"（阴影图 × flag），把晒得到的那部分雾的散射光加到画面上。 */
export const SHAFTS_DEFAULT = {
  sunFog: [1.0, 0.85, 0.6],      // 晒到太阳的雾的颜色 × 亮度（雾厚到不透明、全程晒到、相位为 1 时的辐亮度）
  g: 0.35,                       // 散射的方向性（Henyey-Greenstein 的 g）：0 = 各向同性；越大朝太阳看越亮、背着太阳看越暗
  g2: null, g2Mix: 0.5,          // 第二个更尖的散射瓣（逆光场景：g 管大范围的亮雾，g2 ≈ 0.8–0.9 管太阳附近那一团）和它占的比例；null = 只有一个瓣
  steps: 40,                     // 每条视线走多少步（烘进着色器）
  maxDist: 1800,                 // 走多远（米）
  scale: 0.5,                    // 这一遍的分辨率是画面的多少倍
  maxWidth: 1100,                // 这一遍最宽多少像素（4K 时不跟着变大；光柱本身是柔的，放大回去按深度加权）
  volumes: [],                   // 局部的水雾：[{ c: [x, y, z], r: [rx, ry, rz], d: 浓度（每米） }]，椭球，中心最浓、边缘为 0；只发光不遮挡
  mistSun: [1.0, 0.9, 0.75],     // 局部水雾晒到太阳时的颜色 × 亮度
  mistAmb: [0.10, 0.12, 0.13],   // 局部水雾在阴影里的颜色 × 亮度（天光照的）
  drift: 0.12,                   // 每道光柱的亮度随时间起伏的幅度（0 = 完全不动）；光柱的位置不动
  driftSpeed: 0.15,              // 起伏的快慢（每秒多少个周期；每道光柱的相位各不相同）
  loop: 0,                       // 镜头循环的长度（秒）：给了就把起伏的周期凑成它的整数分之一，第 0 秒和最后一秒严格相同；0 = 不管
};
/** 辉光：只取亮度超过 threshold 的部分，模糊后加回画面。 */
export const BLOOM_DEFAULT = {
  strength: 0.25,                // 加回去多少
  threshold: 0.9,                // 曝光之后亮度超过这个值的部分才发晕
  knee: 0.4,                     // 阈值附近的软过渡宽度
  levels: 4,                     // 模糊的级数（每级范围翻倍）：3 很紧，5 很散
};
/** 环境遮蔽：只用深度算（半分辨率 + 模糊，共两遍），合成时乘到画面上；受光亮的像素不乘（它只该吃掉环境光）。 */
export const AO_DEFAULT = {
  radius: 0.4,                   // 遮蔽的范围（米）：柱脚、灌木根这类接触处用 0.3–0.6；远景场景要放大很多才看得见
  intensity: 1.0,                // 遮蔽算出来有多重（乘在求和上）
  bias: 0.004,                   // 防自遮蔽的偏移（每米深度多少米）：平地上出脏斑就调大
  strength: 0.8,                 // 乘到画面上的比例（0..1）
  lumFade: [0.25, 0.8],          // 曝光之后亮度从 lumFade[0] 到 lumFade[1]，遮蔽逐渐不起作用（阳光直射处不该变暗）
  scale: 0.5, maxWidth: 1300,    // 这一遍的分辨率是画面的多少倍、最宽多少像素
};
/** 镜头眩光：以太阳在画面上的位置（可以在画框外）为中心的一片加色光晕，不被任何东西遮挡（它是镜头里的光）。 */
export const VEIL_DEFAULT = {
  color: [1.0, 0.8, 0.5],        // 中心的颜色 × 亮度（线性，曝光之前；可以远大于 1）
  size: 0.3,                     // 光晕的大小（以画面高度为 1）
  power: 1.5,                    // 往外衰减的快慢：越大越集中
  at: null,                      // 光晕中心在画面上的位置 [u, v]（0..1，左上为 0，可以出界）；null = 太阳实际所在的位置
};
/** haze：色调映射之后按"滤色"（1 − (1 − c)(1 − color × h)）叠上去，h 从中心往外按 1 / (1 + r² / size²)^power 衰减。
 *  和 veil 的区别：veil 是线性空间里的加法（会把亮处推过肩部、发白），haze 在显示空间里滤色，只把暗处往上抬、亮处几乎不动，
 *  所以能在不发白的前提下让背光的东西"融进"暖色的空气里。 */
export const HAZE_DEFAULT = {
  color: [1.0, 0.72, 0.48],      // 空气的颜色（显示空间 0..1）
  amount: 0.3,                   // 中心处的强度（0..1）
  size: 0.6,                     // 衰减的半径（画面高度为 1）
  power: 1.0,                    // 往外衰减的快慢
  at: [0.0, 0.0],                // 中心在画面上的位置 [u, v]（0..1，左上为 0，可以出界）
};
/** 调色（在色调映射之前、线性空间里做）。 */
export const GRADE_DEFAULT = {
  wb: [1, 1, 1],                 // 白平衡：整体乘的颜色
  shadows: [1, 1, 1],            // 暗部乘的颜色（如偏冷绿 [0.92, 1.0, 1.02]）
  highlights: [1, 1, 1],         // 亮部乘的颜色（如偏暖 [1.04, 1.0, 0.92]）
  pivot: 0.18,                   // 暗部 / 亮部的分界亮度（曝光之后的线性值）；对比度也绕着它转
  range: 2.5,                    // 分界两侧各多少档（2 的幂）之内从暗部色过渡到亮部色
  contrast: 1.0,                 // 对比度（对数空间里绕 pivot 的斜率）：> 1 暗的更暗、亮的更亮
  saturation: 1.0,               // 饱和度
};
/** Uchimura（Gran Turismo）曲线的参数。 */
export const GT_DEFAULT = {
  P: 1.0,                        // 最大显示亮度
  a: 1.0,                        // 中段的对比度（斜率）
  m: 0.22,                       // 直线段从哪里开始（以下是趾部）
  l: 0.4,                        // 直线段有多长（0..1）：越短肩部越早开始、高光越柔
  c: 1.33,                       // 趾部的收紧程度：越大暗部压得越黑
  b: 0.0,                        // 黑位抬高
};

// ---------------------------------------------------------------- GLSL
/** 分段线性函数 y(x) 的 GLSL 表达式；pts 是按 x 升序的 [[x, y]…]，两端外面取端点的值。 */
function piecewise(pts, x) {
  let s = f1(pts[0][1]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x1 - x0 < 1e-3) continue;
    s += ` + ${f1(y1 - y0)} * clamp((${x} - ${f1(x0)}) / ${f1(x1 - x0)}, 0.0, 1.0)`;
  }
  return s;
}
/** flag 用的两条轴：A 横跨光柱（在画面上垂直于光柱的方向，朝上为正），B 顺着视线（在垂直于阳光的平面里）。 */
function flagAxes(sunDir, view) {
  const S = new THREE.Vector3(...sunDir).normalize(), v = new THREE.Vector3(...view).normalize();
  const B = v.clone().addScaledVector(S, -v.dot(S));
  if (B.lengthSq() < 1e-6) B.set(0, 0, -1).addScaledVector(S, S.z);
  B.normalize();
  const A = new THREE.Vector3().crossVectors(S, B).normalize();
  if (A.y < 0) A.negate();
  return { A, B };
}

function airGLSL(a, sunDir, L) {
  const layer = (d, base, fall, out, start = 0) => (start > 0 ? `{
      // only the part of the segment beyond 'start' metres from the eye: tau(L) - tau(min(L, start))
      float k = max(d.y / ${f1(fall)}, -60.0);
      float h = exp(clamp(-(camPos.y - ${f1(base)}) / ${f1(fall)}, -60.0, 60.0));
      float t = abs(k) > 1e-4 ? (1.0 - exp(-k)) / k : 1.0 - 0.5 * k;
      float s = min(L, ${f1(start)}), ks = k * s / max(L, 1e-4);
      float ts = abs(ks) > 1e-4 ? (1.0 - exp(-ks)) / ks : 1.0 - 0.5 * ks;
      tau.${out} = ${f1(d)} * h * max(L * t - s * ts, 0.0);
    }` : `{
      float k = max(d.y / ${f1(fall)}, -60.0);
      float h = exp(clamp(-(camPos.y - ${f1(base)}) / ${f1(fall)}, -60.0, 60.0));
      float t = abs(k) > 1e-4 ? (1.0 - exp(-k)) / k : 1.0 - 0.5 * k;
      tau.${out} = ${f1(d)} * h * L * t;
    }`);
  const sigma = (d, base, fall) => `${f1(d)} * exp(clamp(-(y - ${f1(base)}) / ${f1(fall)}, -60.0, 60.0))`;
  const fogBase = a.fogColor ? f3(a.fogColor) : `mix(${f3(a.horizon)}, ${f3(a.zenith)}, smoothstep(-0.05, 0.60, dir.y) * 0.35)`;
  const F = a.flag;
  let flag = `
  float rvFlagEdge(vec3 p, float jag) { return 1e4; }
  vec2 rvFlagNoise(float sm, float b) { return vec2(0.0, 1.0); }
  float rvFlagVis(float d, vec2 n, float k) { return 1.0; }
  float rvSunVisK(vec3 p, float k) { return 1.0; }
  #define RV_NO_FLAG`;
  if (F) {
    const { A, B } = flagAxes(sunDir, F.view);
    const s0 = piecewise(F.edge, 'b');
    flag = `
  const vec3 RV_FLAG_E = ${f3(F.eye)};
  const vec3 RV_FLAG_A = ${f3(A.toArray())};
  const vec3 RV_FLAG_B = ${f3(B.toArray())};
  // Analytic off-screen occluder, in the plane perpendicular to the sun, measured from the eye:
  // b runs along the view, a across the beams, s = a / b. A view ray has constant s, so s is a screen
  // coordinate (lines of constant s are the beam directions, all pointing at the antisolar point).
  // A point is lit when s > s0(b). Signed distance (m) to that boundary, no noise:
  float rvFlagEdge(vec3 p, float jag) {
    vec3 q = p - RV_FLAG_E;
    float b = max(dot(q, RV_FLAG_B), 1.0);
    return dot(q, RV_FLAG_A) - (${s0}) * b;
  }
  // Sun visibility. The boundary itself wobbles slowly; on its lit side, within 'band' metres, the light is
  // cut into beams by noise that runs in s (plus a slow change with b): in the air they read as separate
  // shafts, each one a crisp line on screen.
  // rvFlagNoise: x = boundary wobble (-0.5..0.5), y = beam mask (0 = gap, 1 = open), for s (in metres at 'dist') and b.
  vec2 rvFlagNoise(float sm, float b) {
    float sb = b / ${f1(F.stripe[1])};
    vec2 u = vec2(sm / ${f1(F.stripe[0])}, sb);
    float g = rvNoise(u) * 0.6 + rvNoise(u * vec2(2.7, 1.0) + vec2(5.2, 3.1)) * 0.4;
    return vec2(rvNoise(vec2(sm / ${f1(F.wave)}, sb + 9.4)) - 0.5, smoothstep(${f1(F.gap[0])}, ${f1(F.gap[1])}, g));
  }
  // d = signed distance to the boundary (m), n = rvFlagNoise, k scales the depth of the gaps between beams
  float rvFlagVis(float d, vec2 n, float k) {
    float v = smoothstep(-${f1(F.soft)}, ${f1(F.soft)}, d + ${f1(F.jag * 2)} * n.x);
    float w = (1.0 - smoothstep(0.0, ${f1(F.band)}, d)) * ${f1(F.depth)} * k;
    return mix(${f1(F.floor)}, 1.0, v * (1.0 - w * (1.0 - n.y)));
  }
  float rvSunVisK(vec3 p, float k) {
    vec3 q = p - RV_FLAG_E;
    float b = max(dot(q, RV_FLAG_B), 1.0), a = dot(q, RV_FLAG_A);
    return rvFlagVis(a - (${s0}) * b, rvFlagNoise(a / max(b, 60.0) * ${f1(F.dist)}, b), k);
  }`;
  }
  const occ = a.skyOcc ? `mix(${f1(a.skyOcc[2])}, 1.0, smoothstep(${f1(a.skyOcc[0])}, ${f1(a.skyOcc[1])}, P.y))` : '1.0';
  const hasBounce = a.bounce.some((x) => x > 0);
  const bdir = new THREE.Vector3(-sunDir[0], 0, -sunDir[2]);
  if (bdir.lengthSq() < 1e-6) bdir.set(0, 0, 1);
  bdir.normalize().setY(a.bounceUp).normalize();
  const sh = new THREE.Vector3(sunDir[0], 0, sunDir[2]);
  if (sh.lengthSq() < 1e-6) sh.set(1, 0, 0);
  sh.normalize();
  return /* glsl */`
  #ifndef RV_AIR
  #define RV_AIR
  const vec3 RV_SUN = ${f3(sunDir)};
  const vec3 RV_SUN_COLOR = ${f3(L.sun)};
  const vec3 RV_SKY_LIGHT = ${f3(L.sky)};
  const vec3 RV_GROUND_LIGHT = ${f3(L.ground)};
  float rvHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float rvNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rvHash(i), rvHash(i + vec2(1.0, 0.0)), f.x), mix(rvHash(i + vec2(0.0, 1.0)), rvHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  vec3 rvSky(vec3 dir) {
    float k = smoothstep(-0.05, 0.60, dir.y);
    vec3 c = mix(${f3(a.horizon)}, ${f3(a.zenith)}, k);
    float s = max(dot(dir, RV_SUN), 0.0);
    return c + ${f3(a.glow)} * pow(s, ${f1(a.glowTight)});
  }
  // fog density (per metre) at height y
  float rvFogSigma(float y) { return ${sigma(a.density, a.fogBase, a.fogFalloff)}${a.density2 > 0 ? ' + ' + sigma(a.density2, a.fogBase2, a.fogFalloff2) : ''}; }
  // the same at distance t from the eye (the far haze layer only starts at fogStart2)
  float rvFogSigmaT(float y, float t) { return ${a.density2 > 0 && a.fogStart2 > 0
    ? `${sigma(a.density, a.fogBase, a.fogFalloff)} + step(${f1(a.fogStart2)}, t) * ${sigma(a.density2, a.fogBase2, a.fogFalloff2)}` : 'rvFogSigma(y)'}; }
  // optical depth of the two exponential height fog layers along the segment camPos -> worldPos
  vec2 rvFogTau2(vec3 worldPos, vec3 camPos) {
    vec3 d = worldPos - camPos;
    float L = length(d);
    vec2 tau = vec2(0.0);
    ${layer(a.density, a.fogBase, a.fogFalloff, 'x')}
    ${a.density2 > 0 ? layer(a.density2, a.fogBase2, a.fogFalloff2, 'y', a.fogStart2) : ''}
    return tau;
  }
  float rvFogTau(vec3 worldPos, vec3 camPos) { vec2 t = rvFogTau2(worldPos, camPos); return t.x + t.y; }
  float rvFogAmount(vec3 worldPos, vec3 camPos) { return min(${f1(a.fogMax)}, 1.0 - exp(-rvFogTau(worldPos, camPos))); }
  vec3 rvFogColor(vec3 dir) {
    vec3 c = ${fogBase};
    float s = max(dot(dir, RV_SUN), 0.0);
    return c + ${f3(a.glow)} * pow(s, ${f1(a.glowTight)}) * ${f1(a.fogGlow)};
  }
  vec3 rvFog(vec3 color, vec3 worldPos, vec3 camPos) {
    vec2 t = rvFogTau2(worldPos, camPos);
    vec3 c = rvFogColor(normalize(worldPos - camPos));
    ${a.density2 > 0 && a.fogColor2 ? `c = mix(c, ${f3(a.fogColor2)}, t.y / max(t.x + t.y, 1e-6));` : ''}
    return mix(color, c, min(${f1(a.fogMax)}, 1.0 - exp(-t.x - t.y)));
  }
  ${flag}
  float rvSunVis(vec3 p) { return rvSunVisK(p, ${f1(F ? F.surface : 1)}); }
  // sky light occlusion by height + warm bounce fill; irradiance in, irradiance out
  vec3 rvAmbient(vec3 irradiance, vec3 P, vec3 N) {
    irradiance *= ${occ};
    ${a.skySun ? `irradiance *= 1.0 + ${f1(a.skySun)} * dot(N, ${f3(sh.toArray())});` : ''}
    ${a.skyShade < 1 ? `irradiance *= mix(${f1(a.skyShade)}, 1.0, smoothstep(-150.0, 30.0, rvFlagEdge(P, 0.0)));` : ''}
    ${hasBounce ? `float w = 0.5 + 0.5 * dot(N, ${f3(bdir.toArray())});
    irradiance += ${f3(a.bounce)} * (w * w) * mix(${f1(a.bounceShade)}, 1.0, smoothstep(-150.0, 30.0, rvFlagEdge(P, 0.0)));` : ''}
    ${a.nearShade ? `irradiance *= mix(${f1(a.nearShade.min)}, 1.0, smoothstep(${f1(a.nearShade.near)}, ${f1(a.nearShade.far)}, length(P - ${f3(a.nearShade.eye)})));` : ''}
    return irradiance;
  }
  // how much of the environment a point still sees (same occluders as the sky light): scales the environment reflection
  float rvSpecOcc(vec3 P) {
    float o = ${occ};
    ${a.skyShade < 1 ? `o *= mix(${f1(a.skyShade)}, 1.0, smoothstep(-150.0, 30.0, rvFlagEdge(P, 0.0)));` : ''}
    ${a.nearShade ? `o *= mix(${f1(a.nearShade.min)}, 1.0, smoothstep(${f1(a.nearShade.near)}, ${f1(a.nearShade.far)}, length(P - ${f3(a.nearShade.eye)})));` : ''}
    return o;
  }
  // diffuse light arriving at a point (sun * analytic visibility + sky + bounce), already divided by PI; no shadow map
  vec3 rvLight(vec3 P, vec3 N) {
    vec3 irr = RV_SUN_COLOR * max(dot(N, RV_SUN), 0.0) * rvSunVis(P);
    irr += rvAmbient(mix(RV_GROUND_LIGHT, RV_SKY_LIGHT, 0.5 + 0.5 * N.y), P, N);
    return irr * 0.3183099;
  }
  #endif
  `;
}

// three.js 原来的片段（改写都从原文出发，重复调用才不会叠加）
const ORIG = { lights_pars_begin: THREE.ShaderChunk.lights_pars_begin, lights_fragment_begin: THREE.ShaderChunk.lights_fragment_begin, lights_fragment_maps: THREE.ShaderChunk.lights_fragment_maps };
const must = (src, find, to) => { if (!src.includes(find)) throw new Error('air.js: three.js 的着色器片段变了，找不到：' + find.slice(0, 60)); return src.replace(find, to); };

/** 改写 lights 片段：flag、近处阴影图、半影染色、天光遮挡、反弹光。 */
function patchLights(a, glsl, cascade, box) {
  // 半影随距离变软（PCSS 的思路）。阴影图是带比较的深度纹理，读不到原始深度，所以"遮挡物有多远"是这样估的：
  // 把受光点假想成离光源近 D 米再比一次，D 取几档（0.06 … 4 米）；哪一档开始比得过，遮挡物就大约在那么远。
  const pen = a.shadowPenumbra > 0, dz = (m) => f1(m / box.depth);
  const soft = pen ? `
#define RV_PCSS
float rvIgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
float rvSoftShadow( sampler2DShadow map, vec2 mapSize, float bias, vec4 coord, float texel ) {
	vec3 c = coord.xyz / coord.w;
	c.z += bias;
	if ( c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z > 1.0 ) return 1.0;
	vec2 ts = 1.0 / mapSize;
	// receiver plane depth bias: how the reference depth changes across the map, from screen-space derivatives
	vec3 dx = dFdx( c ), dy = dFdy( c );
	float det = dx.x * dy.y - dx.y * dy.x;
	vec2 grad = abs( det ) > 1e-12 ? vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det : vec2( 0.0 );
	float gmax = 15.0 * texel * mapSize.x * ${dz(1)};   // at most a 15 : 1 slope
	grad = clamp( grad, vec2( - gmax ), vec2( gmax ) );
	vec2 sr = ts * ${f1(a.shadowPenumbraMax)};
	vec2 o0 = vec2( 0.7, 0.3 ) * sr, o1 = vec2( -0.3, 0.7 ) * sr, o2 = vec2( -0.7, -0.3 ) * sr, o3 = vec2( 0.3, -0.7 ) * sr;
	#define RV_S( d ) ( ( texture( map, vec3( c.xy + o0, c.z + dot( grad, o0 ) - d ) ) + texture( map, vec3( c.xy + o1, c.z + dot( grad, o1 ) - d ) ) + texture( map, vec3( c.xy + o2, c.z + dot( grad, o2 ) - d ) ) + texture( map, vec3( c.xy + o3, c.z + dot( grad, o3 ) - d ) ) + texture( map, vec3( c.xy, c.z - d ) ) ) * 0.2 )
	float s0 = RV_S( 0.0 );
	if ( s0 > 0.999 ) return 1.0;
	if ( s0 < 0.001 ) return 0.0;   // every search tap is occluded: deep inside the shadow
	float s1 = RV_S( ${dz(0.06)} ), s2 = RV_S( ${dz(0.25)} ), s3 = RV_S( ${dz(1.0)} ), s4 = RV_S( ${dz(4.0)} );
	float dist = ( ( s1 - s0 ) * 0.03 + ( s2 - s1 ) * 0.13 + ( s3 - s2 ) * 0.5 + ( s4 - s3 ) * 2.0 + ( 1.0 - s4 ) * 7.0 ) / max( 1.0 - s0, 1e-3 );
	float r = clamp( ${f1(a.shadowPenumbra)} * dist / texel, 1.0, ${f1(a.shadowPenumbraMax)} );
	float phi = rvIgn( gl_FragCoord.xy ) * 6.2831853, sh = 0.0;
	for ( int i = 0; i < 16; i ++ ) {
		float th = float( i ) * 2.39996323 + phi;
		vec2 o = vec2( cos( th ), sin( th ) ) * sqrt( ( float( i ) + 0.5 ) / 16.0 ) * r * ts;
		sh += texture( map, vec3( c.xy + o, c.z + dot( grad, o ) ) );
	}
	return sh / 16.0;
}` : '';
  THREE.ShaderChunk.lights_pars_begin = `${ORIG.lights_pars_begin}\n${glsl}\n${cascade ? '#define RV_CASCADE' : ''}\n${soft}\n`;
  let s = ORIG.lights_fragment_begin;
  s = must(s, 'IncidentLight directLight;', `IncidentLight directLight;
vec3 rvP = cameraPosition + geometryPosition * mat3( viewMatrix );
vec3 rvN = normalize( geometryNormal * mat3( viewMatrix ) );
float rvSh = 1.0;`);
  const hard = (i) => `getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowIntensity, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] )`;
  const softCall = (i, texel) => `rvSoftShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowBias, vDirectionalShadowCoord[ ${i} ], ${f1(texel)} )`;
  const shadowCall = (i) => (pen ? softCall(i, i === 1 ? box.texelNear : box.texel) : hard(i));
  const tint = a.penumbra ? `pow( vec3( max( rvSh, 1e-4 ) ), ${f3(a.penumbra)} ) * step( 1e-4, rvSh )` : 'rvSh';
  // 平行光循环：第 0 盏是太阳（带 flag 和两级阴影图）；有近处阴影图时第 1 盏只是它的载体，不参与受光
  s = must(s, `directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`,
  `#if !( defined( RV_CASCADE ) && UNROLLED_LOOP_INDEX == 1 )
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		rvSh = 1.0;
		#if UNROLLED_LOOP_INDEX == 0
		rvSh = rvSunVis( rvP );
		#endif
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		if ( directLight.visible && receiveShadow && rvSh > 0.0 ) {
			#if defined( RV_CASCADE ) && UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
			vec3 rvC = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w;
			vec2 rvE = min( rvC.xy, 1.0 - rvC.xy );
			float rvW = smoothstep( 0.0, 0.07, min( rvE.x, rvE.y ) );
			float rvFar = 1.0;
			if ( rvW < 1.0 ) rvFar = ${shadowCall(0)};
			if ( rvW > 0.0 ) rvFar = mix( rvFar, ${shadowCall(1)}, rvW );
			rvSh *= rvFar;
			#else
			${pen ? `#if UNROLLED_LOOP_INDEX == 0
			rvSh *= ${softCall(0, box.texel)};
			#else
			rvSh *= ${hard('i')};
			#endif` : `rvSh *= ${hard('i')};`}
			#endif
		}
		#endif
		directLight.color *= ${tint};
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#endif`);
  s = must(s, '#if NUM_LIGHT_PROBE_GRIDS > 0', 'irradiance = rvAmbient( irradiance, rvP, rvN );\n\t#if NUM_LIGHT_PROBE_GRIDS > 0');
  THREE.ShaderChunk.lights_fragment_begin = s;
  // 环境贴图（fx/env.js 的探针）只用它的镜面反射：漫反射的环境光仍是上面的半球天光 + 反弹光（不然整体亮度布局会变）；
  // 反射按"这一点还看得到多少环境"压暗（和天光同一套遮挡）。
  // 很粗糙的干石面（粗糙度 > 0.9）只留四分之一：它们的环境光已经由调好的天光给足了，全量再加一层会把阴影整体抬灰（实测）；
  // 光滑 / 潮湿的面（屋面、白石、湿石、积水）全量——反光的差别正是要让这些地方显出来。
  let m = ORIG.lights_fragment_maps;
  m = must(m, 'iblIrradiance += getIBLIrradiance( geometryNormal );', '');
  m = must(m, 'radiance += iblRadiance;', 'radiance += iblRadiance * rvSpecOcc( rvP ) * mix( 1.0, 0.25, smoothstep( 0.55, 0.92, material.roughness ) );');
  THREE.ShaderChunk.lights_fragment_maps = m;
}

// 让 setAir 在画过第一帧之后再调也能生效：把一个版本号并进所有材质的程序缓存键里，版本一变就都重新编译。
let airVersion = 0;
if (!THREE.Material.prototype.rvCacheKeyPatched) {
  const base = THREE.Material.prototype.customProgramCacheKey;
  THREE.Material.prototype.customProgramCacheKey = function () { return base.call(this) + '|rv' + airVersion; };
  THREE.Material.prototype.rvCacheKeyPatched = true;
}

const merged = (def, v) => (v ? { ...def, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)) } : null);

/**
 * 建光与大气。返回并挂到 stage 上：
 *   sun, hemi, sky            平行光、天光、天空球
 *   setSun(dir, center, radius, intensity)   太阳方向（指向太阳）、阴影图覆盖的中心与半径（米）、强度
 *   setAir({...})             见 AIR_DEFAULT；应当在建材质之前调用。每次调用都从缺省值重新开始（不是在上一次的基础上改）
 *   tuneAir({...})            调参用：在当前参数的基础上改几项（对象型的参数按字段合并），所有材质重新编译
 *   airGLSL()                 当前的 rvSky / rvFog / rvSunVis / rvLight 等 GLSL 文本（自写着色器用）
 *   render(scene, camera)     画一帧：场景 → HDR 目标 → 光柱、辉光 → 合成到画布
 *   flagCoords([x, y, z])     调 flag 用：这个世界坐标点的 { b, s }
 *   refreshShadows()          shadowStatic 时手动要求重画一次阴影图（场景里物体的显隐变化会自动重画，挪了位置的要手动）
 *   target                    HDR 渲染目标（带 depthTexture）
 *   post                      合成那几遍（air-post.js）；post.material 是最后合成的材质
 *   time                      { value: 秒 }：当前这一帧的时间，自写着色器里要随时间动的东西用它当 uniform（stage 每帧更新）
 *   air, sunDir               当前的参数、太阳方向（只读）
 */
export function createAir(stage, opts = {}) {
  const { renderer, scene } = stage;
  renderer.toneMapping = THREE.NoToneMapping;      // 色调映射在合成那一步做
  renderer.info.autoReset = false;                 // 一帧画好几遍，统计只算场景那一遍
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;    // r187 已没有 PCFSoftShadowMap，显式写这个

  const samples = opts.samples ?? 4;
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: true });
  target.depthTexture = new THREE.DepthTexture(4, 4);
  target.depthTexture.type = THREE.UnsignedIntType;
  const time = { value: 0 };
  const post = createPost(renderer, target, time);
  post.material.uniforms.uExposure.value = opts.exposure ?? 0.9;

  // three.js 的雾要求 scene.fog 存在才会给材质开 USE_FOG；它自己的颜色和浓度不再用（见下面改写的片段）。
  scene.fog = new THREE.FogExp2(0xffffff, 0.001);

  const hemi = new THREE.HemisphereLight(new THREE.Color(0.70, 0.80, 1.0), new THREE.Color(0.40, 0.38, 0.30), 0.85);
  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.92, 0.80), 3.6);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.name = 'sun';
  // 近处那张阴影图的载体：一盏不发光的平行光，只在 shadowNear 给了之后才加进场景（必须紧跟在 sun 后面，着色器按序号认它）
  const sunNear = new THREE.DirectionalLight(new THREE.Color(0, 0, 0), 0);
  sunNear.castShadow = true; sunNear.name = 'sunNear';
  scene.add(hemi, sun, sun.target, sunNear.target);

  const sunDir = new THREE.Vector3(0.5, 0.6, -0.4).normalize();
  const sunBox = { center: new THREE.Vector3(), radius: 300 };
  let air = { ...AIR_DEFAULT }, glsl = '', rendered = false, shadowKey = '', envKey = '';

  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMat);
  sky.renderOrder = -1000; sky.frustumCulled = false; sky.name = 'sky';
  scene.add(sky);

  // 一盏平行光的阴影相机：罩住以 c 为中心、半径 r 的范围；沿光线方向的深度范围两张图共用（要装得下画外很高的遮挡物）
  const fitShadow = (light, c, r, biasK = air.shadowBias) => {
    const depth = sunBox.radius * 2.5, size = air.shadowSize;
    light.target.position.copy(c); light.position.copy(c).addScaledVector(sunDir, depth);
    light.shadow.mapSize.set(size, size);
    const s = light.shadow.camera;
    s.left = -r; s.right = r; s.top = r; s.bottom = -r; s.near = 1; s.far = depth * 2; s.updateProjectionMatrix();
    const texel = r * 2 / size;                                    // 一个阴影纹素有多大（米）
    light.shadow.bias = -Math.max(0.05, texel * biasK[0]) / (depth * 2);   // 深度偏移（纹素数 → 0..1 的深度）
    light.shadow.normalBias = Math.max(0.02, texel * biasK[1]);            // 沿法线的偏移（米）
    light.shadow.radius = air.shadowSoft;
    light.target.updateMatrixWorld(); light.updateMatrixWorld();
  };
  const placeLights = () => {
    fitShadow(sun, sunBox.center, sunBox.radius);
    const n = air.shadowNear;
    if (n) { fitShadow(sunNear, new THREE.Vector3(...n.center), n.radius, n.bias || air.shadowBias); if (!sunNear.parent) scene.add(sunNear); }
    else if (sunNear.parent) scene.remove(sunNear);
    shadowKey = '';   // 阴影图要重画
  };

  const rebuild = () => {
    const L = { sun: sun.color.clone().multiplyScalar(sun.intensity).toArray(), sky: hemi.color.clone().multiplyScalar(hemi.intensity).toArray(),
      ground: hemi.groundColor.clone().multiplyScalar(hemi.intensity).toArray() };
    glsl = airGLSL(air, sunDir.toArray(), L);
    // 改写 three.js 的雾片段：顶点里传视空间位置，片元里还原世界坐标，再调 rvFog；最后把亮度限制在 hdrMax 以内。
    THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vRvView;\n#endif';
    THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vRvView = mvPosition.xyz;\n#endif';
    THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vRvView;\n${glsl}\n#endif`;
    THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
      vec3 rvRel = vRvView * mat3(viewMatrix);
      gl_FragColor.rgb = rvFog(gl_FragColor.rgb, cameraPosition + rvRel, cameraPosition);
      gl_FragColor.rgb *= min(1.0, ${f1(air.hdrMax / Math.max(0.05, post.material.uniforms.uExposure.value))} / max(max(gl_FragColor.r, gl_FragColor.g), max(gl_FragColor.b, 1e-4)));
    #endif`;
    patchLights(air, glsl, !!air.shadowNear, { depth: sunBox.radius * 5, texel: sunBox.radius * 2 / air.shadowSize, texelNear: air.shadowNear ? air.shadowNear.radius * 2 / air.shadowSize : 1 });
    skyMat.fragmentShader = `varying vec3 vDir;\n${glsl}\nvoid main() { gl_FragColor = vec4(rvSky(normalize(vDir)), 1.0); }`;
    skyMat.needsUpdate = true;
    post.configure(air, glsl, sunDir);
    if (rendered) {   // 已经画过：让所有材质重新编译
      airVersion++;
      // 自己定义了 customProgramCacheKey 的材质（岩石、植被）不经过原型上那一层，要单独包一层，不然调参时它们沿用旧的程序
      const wrap = (m) => {
        if (!m || m.rvKeyWrapped || !Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) return;
        const own = m.customProgramCacheKey;
        m.customProgramCacheKey = function () { return own.call(this) + '|rv' + airVersion; };
        m.rvKeyWrapped = true;
      };
      scene.traverse((o) => {
        if (o.material) for (const m of [].concat(o.material)) { wrap(m); m.needsUpdate = true; }
        wrap(o.customDepthMaterial); wrap(o.customDistanceMaterial);
        if (o.customDepthMaterial) o.customDepthMaterial.needsUpdate = true;
      });
    }
  };

  const setSun = (dir, center = [0, 0, 0], radius = 300, intensity = null) => {
    sunDir.set(...dir).normalize();
    sunBox.center.set(...center); sunBox.radius = radius;
    if (intensity != null) sun.intensity = intensity;
    placeLights();
    rebuild();
  };
  const applyAir = () => {
    if (air.sunColor) sun.color.setRGB(...air.sunColor);
    if (air.skyLight) hemi.color.setRGB(...air.skyLight);
    if (air.groundLight) hemi.groundColor.setRGB(...air.groundLight);
    if (air.ambient != null) hemi.intensity = air.ambient;
    if (air.exposure != null) post.material.uniforms.uExposure.value = air.exposure;
    renderer.shadowMap.autoUpdate = air.shadowStatic !== true;
    sun.shadow.autoUpdate = !air.shadowStatic;   // 'far'：远处那张不自动重画
    placeLights();
    rebuild();
  };
  const NESTED = { env: ENV_DEFAULT, flag: FLAG_DEFAULT, shafts: SHAFTS_DEFAULT, bloom: BLOOM_DEFAULT, grade: GRADE_DEFAULT, gt: GT_DEFAULT, ao: AO_DEFAULT, veil: VEIL_DEFAULT, haze: HAZE_DEFAULT };
  const setAir = (a = {}) => {
    air = { ...AIR_DEFAULT, ...Object.fromEntries(Object.entries(a).filter(([, v]) => v != null)) };
    for (const [k, def] of Object.entries(NESTED)) air[k] = merged(def, air[k]);
    applyAir();
  };
  const tuneAir = (a = {}) => {
    for (const [k, v] of Object.entries(a)) air[k] = NESTED[k] ? (v ? { ...(air[k] || NESTED[k]), ...v } : null) : v;
    applyAir();
  };
  sunDir.set(...(opts.sun || [0.5, 0.6, -0.4])).normalize();
  if (opts.center) sunBox.center.set(...opts.center);
  if (opts.radius) sunBox.radius = opts.radius;
  setAir();

  // shadowStatic：场景里"谁在、谁显示"的签名变了就重画一次阴影图
  const signature = (sc) => {
    let h = 0, n = 0;
    const walk = (o) => {
      if (!o.visible) return;
      h = (Math.imul(h, 31) + o.id) | 0; n++;
      for (const c of o.children) walk(c);
    };
    walk(sc);
    return n + ':' + h;
  };
  const tiny = new THREE.WebGLRenderTarget(1, 1);
  const env = createEnv(renderer, sky);
  const envOn = () => !!air.env && !fxOff('env');
  const size = new THREE.Vector2();
  const render = (sc, camera) => {
    renderer.getDrawingBufferSize(size);
    if (target.width !== size.x || target.height !== size.y) { target.setSize(size.x, size.y); post.setSize(size.x, size.y); }
    sky.position.copy(camera.position); sky.scale.setScalar((camera.near + camera.far) / 2); sky.updateMatrixWorld();
    if (air.shadowStatic) {
      const key = signature(sc);
      if (key !== shadowKey) {
        // 阴影图按 t = 0 的状态画（随时间摆动的顶点不然会让阴影取决于"第一次画的是哪一秒"）
        shadowKey = key;
        const t = time.value; time.value = 0;
        renderer.shadowMap.needsUpdate = true; sun.shadow.needsUpdate = true;
        renderer.setRenderTarget(tiny); renderer.render(sc, camera);
        sun.shadow.needsUpdate = false;
        time.value = t;
      }
    }
    if (envOn()) {
      // 环境探针：场景建好后拍一次（按 t = 0 的状态；场景里物体的增减、显隐变了就重拍）
      const key = signature(sc) + '|' + JSON.stringify(air.env) + '|' + sunDir.toArray().join(',');
      if (key !== envKey) {
        envKey = key;
        const t = time.value; time.value = 0;
        const at = air.env.at || [sunBox.center.x, sunBox.center.y + Math.max(3, sunBox.radius * 0.1), sunBox.center.z];
        env.capture(sc, air.env, at);
        time.value = t;
        sky.position.copy(camera.position); sky.scale.setScalar((camera.near + camera.far) / 2); sky.updateMatrixWorld();
      }
    } else if (env.state.captured) { env.off(sc); envKey = ''; }
    renderer.info.reset();
    renderer.setRenderTarget(target); renderer.render(sc, camera);
    const calls = renderer.info.render.calls, tris = renderer.info.render.triangles;
    post.render(camera, sun);
    renderer.info.render.calls = calls; renderer.info.render.triangles = tris;
    rendered = true;
  };

  // 调 flag 用：世界坐标点在 flag 坐标里的 { b, s }（见 FLAG_DEFAULT）
  const flagCoords = (p) => {
    const F = air.flag || FLAG_DEFAULT, { A, B } = flagAxes(sunDir.toArray(), F.view);
    const q = new THREE.Vector3(...p).sub(new THREE.Vector3(...F.eye)), b = q.dot(B);
    return { b: +b.toFixed(1), s: +(q.dot(A) / b).toFixed(3) };
  };
  const out = { sun, hemi, sky, setSun, setAir, tuneAir, airGLSL: () => glsl, render, target, post, time, flagCoords, env,
    refreshShadows: () => { shadowKey = ''; } };
  for (const o of [out, stage]) {   // air / sunDir 是随时取当前值的属性
    Object.defineProperty(o, 'air', { get: () => air, enumerable: true, configurable: true });
    Object.defineProperty(o, 'sunDir', { get: () => sunDir.clone(), enumerable: true, configurable: true });
  }
  Object.assign(stage, { sun, hemi, sky, setSun, setAir, tuneAir, airGLSL: out.airGLSL, render, target, post, time, flagCoords, env, refreshShadows: out.refreshShadows });
  return out;
}
