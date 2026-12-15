// 白城街道的"渲染质感"（fx）：环境反射探针 + 石面的老化、残缺与随粗糙度变化的反光。
// 由 stone.js 接进石材的着色器（墙 / 构件 / 台阶 / 路面），不改几何、不改光、不改机位；一切仍是 t 的纯函数
// （探针载入时拍一次，不拍人和马；其余都是固定在世界 / 墙面坐标上的程序化遮罩）。
//
// 依据（用户给的三份文档）：
//   env    环境反射：Afterlight-02 §6.4（局部镜面探针，按粗糙度取预滤波级）、vibe-notes §3.3（环境光照与反射来自环境贴图；别把所有东西都做成高光泽）。
//          只加"镜面"那一半——漫反射的环境光仍是原来的半球天光（three 的 IBL 漫反射那一行拿掉了），明暗布局不变。
//   gloss  粗糙度不再是一个值：每块石头的打磨程度不同、人手和肩膀蹭亮的墙裙、路中间被踩亮的石砖顶面；
//          Afterlight-02 §5.2 的高光抗闪烁（把像素足迹里的法线方差折成更宽的 GGX）。
//   wet    墙脚回潮与路面的积水（Afterlight-02 §2.3 墙脚：湿处不仅更深，粗糙度还下降，每单位湿度约 −0.19，夹在 0.46 以上；
//          §5.3：水膜的 F0 反而更低（0.02），靠更平滑 + 斜看时的菲涅耳映出天空和亮墙，不是把颜色调白、金属度拉高）。
//   weep   雨痕：§2.3 的 weep——噪声沿竖直方向拉长约十倍就像重力造成的流痕；由低频的 climate 决定成片的轻重，墙头往下更重（"有来由"）。
//   crack  结构裂缝：§2.3——按约 3.5 × 4.32 米的开间定位、区域哈希决定有没有，不随石砖贴图重复；用到缝的距离做抗锯齿，缝两侧法线向缝里倾。
//   spall  面层剥落：§3.1 的做法——低频的 island 决定成片受损，每块石头的编号微调阈值（整块一起掉，边界落在石缝上），
//          阈值 smoothstep 取硬边；"缺口"是材质替换（颜色、法线、粗糙度、遮蔽一起换），墙的轮廓不变。
//   moss   朝上面的积灰与苔：§5.1（噪声 × max(0, normal.y)）；墙脚背阴面的青黑水藻先从石缝里长；路面石缝里的苔。
// 没用上的：烘焙光照图 / 六向探针 / 接触数据（§6.1–6.2，要离线烘焙器）、平面镜像（§6.4，街上没有成片的平静水面）、
//   盒投影（V 字形街道不是一个盒子）、贴花图集与断口几何（§1、§3.2，本项目不用外部贴图、不改几何）、体积光与时域积累（§4，属后处理，街道管线没有）。
//
// 调试：地址加 ?fxoff=env,wet,…（或 all）逐项关掉；?fxonly=env 只开某几项。
import * as THREE from 'three';

export const FX_NAMES = ['env', 'gloss', 'wet', 'weep', 'crack', 'spall', 'moss'];

/** 哪些 fx 开着（由地址参数决定，载入时定死）。 */
export const FX = (() => {
  const out = {};
  const q = typeof location === 'undefined' ? '' : location.search;
  const off = /[?&]fxoff=([\w,]+)/.exec(q), only = /[?&]fxonly=([\w,]+)/.exec(q);
  const offL = off ? off[1].split(',') : [], onlyL = only ? only[1].split(',') : null;
  for (const k of FX_NAMES) out[k] = !(offL.includes('all') || offL.includes(k)) && (!onlyL || onlyL.includes(k));
  return out;
})();
/** 任意一项 fx 是否开着（远景白城的 cityspec / cityage 也用这个查；地址参数同上）。 */
export const fxOn = (name) => {
  const q = typeof location === 'undefined' ? '' : location.search;
  const off = /[?&]fxoff=([\w,]+)/.exec(q), only = /[?&]fxonly=([\w,]+)/.exec(q);
  const offL = off ? off[1].split(',') : [];
  return !(offL.includes('all') || offL.includes(name)) && (!only || only[1].split(',').includes(name));
};
export const fxAny = () => FX_NAMES.some((k) => FX[k]);
/** 着色器里的开关（编进程序：关掉的那几项连代码都不在）。 */
export const fxDefines = () => {
  const d = {};
  for (const k of FX_NAMES) if (FX[k]) d['FX_' + k.toUpperCase()] = '';
  if (fxAny()) d.FX_ANY = '';
  return d;
};
export const fxKey = () => FX_NAMES.filter((k) => FX[k]).join('+');

/** 各项的强度（改这里调轻重）。 */
export const FXK = {
  env: { size: 256, height: 3.0, intensity: { stone: 1.0, stoneDark: 0.7, shade: 0.0, steps: 1.0, road: 1.0 } },
  spallTh: 0.640,      // 剥落的阈值（噪声已归一到均值 0.5、标准差 0.15）：越低剥落越多
  crackShare: 0.36,    // 多少开间有裂缝
};

// ---------------------------------------------------------------- GLSL（注释只用英文 ASCII）
export const FX_PARS = /* glsl */ `
uniform sampler2D sFxN;      // tileable noise, 4 independent channels (mean 0.5, sd 0.15), mip-mapped
uniform sampler2D sFxS;      // r = ground the sun never reaches (static: the set only, not the people)
uniform vec3 sSunDir;
`;
export const FX_WALL_PARS = /* glsl */ `
uniform highp sampler2D sFxM;  // macro: r = head of the wall above this point (m), nearest
`;

// Inserted in the wall fragment after the base albedo, wall-foot grime and drips are known.
// In: alb, pid, sa, sn, jAO, hg, foot, vSUV, vSP, vSPos, vSNor, fw, sLook.  Out: alb, fxRough, fxAO, fxN, fxFlat, fxWet.
export const FX_WALL = /* glsl */ `
  float fxRough = 0.0, fxAO = 1.0, fxFlat = 0.0, fxWet = 0.0;
  vec2 fxN = vec2(0.0);
#ifdef FX_ANY
  vec3 gN = normalize(vSNor);
  float wallF = 1.0 - smoothstep(0.15, 0.4, abs(gN.y));
  float ledge = smoothstep(0.55, 0.9, gN.y);
  // faces the sun never reaches: turned away from it, or standing over ground that is always in the shadow of the set
  float shadeSide = 1.0 - smoothstep(-0.05, 0.30, dot(gN, sSunDir));
  shadeSide = max(shadeSide, texture(sFxS, (vSPos.xz + gN.xz * 0.5 - sMacBox.xy) * sMacBox.zw).r * (1.0 - smoothstep(0.5, 3.0, hg)));
  // face coordinates in metres: walls = (along the wall, world height); parts = their own (s, t), offset per part
  vec2 fq = vSUV + (pid < 0.5 ? vec2(0.0) : vec2(fract(vSP.w * 7.7) * 37.0, fract(vSP.w * 3.1) * 23.0));
  float fxKeyB = pid < 0.5 ? sn.a : fract(vSP.w * 91.7 + floor(vSUV.x * 1.3) * 0.37);
  vec4 fxA = texture(sFxN, fq * 0.045 + vec2(0.77, 0.13));   // 22 m tile: patches of several metres
  vec4 fxB = texture(sFxN, fq * 0.31);                        // 3.2 m tile: decimetre detail
  float climate = fxA.r;
#endif
#ifdef FX_WEEP
  {
    // rain streaks: noise stretched ~10x along gravity, heavier in damp 'climate' patches and below the head of the wall
    float vert = wallF * sLook.y * ((pid < 0.5 || pid == 1.0 || pid == 7.0) ? 1.0 : 0.0);
    float w1 = texture(sFxN, vec2(fq.x * 0.20, fq.y * 0.020) + 0.41).g;
    float w2 = texture(sFxN, vec2(fq.x * 0.66, fq.y * 0.039) + 0.83).b;
    float top = texture(sFxM, (vSPos.xz - sMacBox.xy) * sMacBox.zw).r;
    float src = top > -500.0 ? exp(-max(top - vSPos.y, 0.0) / (1.2 + 5.0 * w1)) : 0.0;
    float wv = w1 * 0.65 + w2 * 0.35 + 0.30 * (climate - 0.5) + 0.20 * src;
    float weep = smoothstep(0.52, 0.72, wv) * vert;
    float leach = smoothstep(0.56, 0.76, 1.0 - wv + 0.12 * src) * vert * smoothstep(0.40, 0.65, climate);
    alb *= mix(vec3(1.0), vec3(0.60, 0.61, 0.585), 0.58 * weep);
    alb *= 1.0 + 0.10 * leach;
    fxRough += 0.07 * weep - 0.05 * leach;
  }
#endif
#ifdef FX_SPALL
  {
    // spalling: low-frequency islands pick the hurt stretches of wall; inside them a hash of the block decides which
    // stones have lost part of their dressed face (so patches end on joints), and a decimetre noise shapes the loss.
    // A material swap (colour, normal, roughness, occlusion): the paler, rougher core shows, with a shadow under the
    // lip of the surviving face along the top of each patch.
    float isl = smoothstep(SPALL_TH - 0.08, SPALL_TH + 0.10, fxA.g + 0.05 * (1.0 - smoothstep(0.0, 1.6, hg)));
    float pick = 1.0 - smoothstep(0.0, 0.03, abs(2.0 * fract(fxKeyB * 3.7 + 0.61) - 1.0) - 0.42 * isl);
    vec4 fxU = texture(sFxN, (fq + vec2(0.0, 0.025)) * 0.31);
    float e = 0.010 + 0.5 * max(fw.x, fw.y);
    float gate = (pid == 6.0 ? 0.0 : 1.0) * (1.0 - smoothstep(0.03, 0.09, max(fw.x, fw.y))) * pick * step(0.001, isl);
    float th = mix(0.62, 0.47, isl);
    float sp = smoothstep(th - e, th + e, fxB.g) * gate;
    float lip = sp * (1.0 - smoothstep(th - e, th + e, fxU.g));
    alb = mix(alb, alb * vec3(0.90, 0.86, 0.80) * (0.84 + 0.32 * fxB.a), sp);
    alb *= 1.0 - 0.45 * lip;
    fxAO *= 1.0 - 0.18 * sp;
    fxRough += 0.10 * sp;
    fxN += sp * vec2((fxB.a - 0.5) * 0.5, (fxB.b - fxU.b) * 3.0);
  }
#endif
#ifdef FX_CRACK
  if (pid < 0.5 && wallF > 0.5) {
    // structural cracks: placed per bay (3.5 x 4.32 m), a hash decides which bays have one; not tied to the masonry tile
    vec2 cq = vSUV / vec2(3.5, 4.32);
    vec2 ci = floor(cq);
    float ch = sHash(ci + 71.3);
    if (ch < CRACK_SHARE) {
      float ch2 = sHash(ci + 13.7), ch3 = sHash(ci * 1.3 + 5.1);
      float xx = (cq.x - ci.x) * 3.5, yy = (cq.y - ci.y) * 4.32;
      float xc = mix(1.0, 2.5, ch2) + (ch3 - 0.5) * 0.5 * (yy - 2.16)
        + (sNoise1(vSUV.y * 2.3 + ch * 40.0) - 0.5) * 0.5 + (sNoise1(vSUV.y * 11.0 + ch2 * 17.0) - 0.5) * 0.10;
      float y0 = mix(0.15, 1.3, ch3), y1 = mix(2.8, 4.2, ch2);
      float taper = smoothstep(y0, y0 + 0.7, yy) * (1.0 - smoothstep(y1 - 1.1, y1, yy));
      float cw = 0.006 * taper * (0.6 + 0.8 * ch / CRACK_SHARE);
      float d = abs(xx - xc), aa = max(fw.x, 1e-4);
      float line = (1.0 - smoothstep(cw - 0.5 * aa, cw + 0.5 * aa, d)) * clamp(2.0 * cw / aa, 0.0, 1.0) * step(0.02, taper);
      float sh = (1.0 - smoothstep(cw, cw + 0.022, d)) * clamp(0.022 / aa - 0.5, 0.0, 1.0) * taper;
      alb *= (1.0 - 0.82 * line) * (1.0 - 0.12 * sh);
      fxAO *= 1.0 - 0.6 * line;
      fxN.x -= sign(xx - xc) * sh * 0.45;
      fxRough += 0.1 * line;
    }
  }
#endif
#ifdef FX_MOSS
  {
    float mN = fxA.b * 0.5 + fxB.r * 0.5;
    // algae creeping up the foot of the wall, mostly on faces the sun never reaches, in the joints and cavities first
    float rise = 1.0 - smoothstep(0.0, 0.25 + 2.4 * climate * mN, hg);
    float alg = rise * wallF * (0.15 + 0.85 * shadeSide) * smoothstep(0.40, 0.58, mN + 0.6 * (1.0 - jAO)) * sLook.z;
    alb = mix(alb, vec3(0.085, 0.10, 0.06) + alb * 0.22, 0.70 * alg);
    // up-facing stone: dust settles on it (noise x max(0, n.y)); moss in patches, more of it low down
    float dust = ledge * smoothstep(0.34, 0.66, fxB.b * 0.6 + fxA.r * 0.4);
    alb = mix(alb, vec3(0.36, 0.33, 0.28), 0.34 * dust);
    float mossL = ledge * smoothstep(0.60, 0.76, fxA.g * 0.5 + fxB.r * 0.5 + 0.08 * (1.0 - smoothstep(0.0, 3.0, hg)));
    alb = mix(alb, vec3(0.10, 0.125, 0.05) * (0.7 + 0.6 * fxB.a), 0.78 * mossL);
    fxRough += 0.10 * (alg + mossL) + 0.06 * dust;
  }
#endif
#ifdef FX_WET
  {
    // rising damp: a ragged line a few decimetres up, only along some stretches; damp stone is darker AND smoother,
    // with a pale salt line where it dries out
    float lineH = 0.10 + 1.2 * smoothstep(0.42, 0.75, climate) * (0.5 + fxB.r);
    float on = wallF * (0.15 + 0.85 * shadeSide) * smoothstep(0.40, 0.55, climate) * sLook.z;
    float damp = (1.0 - smoothstep(lineH * 0.55, lineH, hg)) * on;
    float tide = smoothstep(lineH * 0.8, lineH, hg) * (1.0 - smoothstep(lineH, lineH * 1.3 + 0.04, hg)) * on;
    alb *= mix(vec3(1.0), vec3(0.62, 0.64, 0.67), damp);
    alb *= 1.0 + 0.10 * tide;
    fxRough -= 0.19 * damp;
    fxWet = damp;
  }
#endif
#ifdef FX_GLOSS
  {
    // dressed stone is not uniformly matte: each block took its own finish, and hands and shoulders have polished
    // the dado; joints, cavities and broken faces stay rough
    float fin = abs(2.0 * fract(fxKeyB * 5.3 + 0.21) - 1.0);
    float touch = (1.0 - smoothstep(0.7, 1.9, hg)) * smoothstep(0.1, 0.6, hg) * wallF;
    float face = smoothstep(0.75, 0.95, jAO);
    fxRough -= (0.30 * fin * fin + 0.10 * touch + 0.25 * (fxA.a - 0.5)) * face;
  }
#endif
`;

// Road fragment. In: alb, sa, sn, mac (wear, dirt, hayM, occ), hay, sRough, nxy, vSPos. Out: alb, sRough, nxy, fxWet.
export const FX_ROAD = /* glsl */ `
  float fxWet = 0.0;
#ifdef FX_ANY
  vec4 fxA = texture(sFxN, vSPos.xz * 0.045 + vec2(0.21, 0.63));
  vec4 fxB = texture(sFxN, vSPos.xz * 0.31 + 0.5);
  float jm = 1.0 - smoothstep(0.20, 0.30, dot(sa.rgb, vec3(0.3333)));   // the earth between the setts
  float shadeG = texture(sFxS, (vSPos.xz - sMacBox.xy) * sMacBox.zw).r;  // ground the sun never reaches
#endif
#ifdef FX_GLOSS
  {
    // feet and hooves polish the crowns of the setts along the middle of the street; edges and joints stay rough
    float crown = (1.0 - jm) * (1.0 - smoothstep(0.02, 0.22, dot(nxy, nxy)));
    sRough -= (0.14 + 0.24 * wear) * crown * (0.5 + sn.b) * (1.0 - hay);
  }
#endif
#ifdef FX_MOSS
  {
    // moss in the joints where nobody walks: along the walls and in the corners
    float mz = smoothstep(0.50, 0.85, dirt * 0.6 + occ * 0.4 + 0.35 * shadeG + (fxA.g - 0.5) * 0.9) * (1.0 - wear);
    float moss = mz * mix(0.12, 1.0, jm) * smoothstep(0.40, 0.60, fxB.r) * (1.0 - hay);
    alb = mix(alb, vec3(0.075, 0.10, 0.04) * (0.7 + 0.6 * fxB.a), 0.75 * moss);
    sRough += 0.10 * moss;
  }
#endif
#ifdef FX_WET
  {
    // water left in the low places: it stands in the joints first (flat, smooth), the stones around are only damp;
    // where the patch is deepest it covers the stones too. Darker, much smoother, F0 of water - not whiter, not metallic.
    float pool = fxA.r * 0.7 + fxB.g * 0.3 + 0.10 * occ - 0.16 * wear - 0.20 * hayM + 0.17 * (shadeG - 0.6);
    float wet = smoothstep(0.585, 0.68, pool) * (1.0 - hay);
    float deep = smoothstep(0.70, 0.76, pool) * (1.0 - hay);
    float film = max(wet * jm, deep);
    alb *= mix(vec3(1.0), vec3(0.60, 0.62, 0.65), wet);
    sRough = mix(sRough, mix(0.46, 0.10, film), wet);
    nxy *= 1.0 - 0.92 * film;
    fxWet = wet;
  }
#endif
`;

/** Specular anti-aliasing (after the world normal sNW is known): fold the normal variance inside the pixel footprint into a wider GGX lobe. */
export const FX_SPEC_AA = /* glsl */ `
#ifdef FX_GLOSS
  {
    vec3 fxDx = dFdx(sNW), fxDy = dFdy(sNW);
    float fxVar = min(0.5 * (dot(fxDx, fxDx) + dot(fxDy, fxDy)), 0.18);
    sRough = min(1.0, pow(sRough * sRough * sRough * sRough + fxVar, 0.25));
  }
#endif
`;

// ---------------------------------------------------------------- 环境反射探针
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
// 探针用的天空（只在拍探针时出现；画面里的背景仍是原来的纯色，镜头里本来也看不到天）：
// 天顶深、地平线亮、朝太阳一侧暖一点，加几团柔和的云让反射里有东西可看。太阳本身不画进去（太阳的高光由直射光算，不重复）。
// 亮度与半球天光一致：平均辐亮度 ≈ 天光辐照度 / π。
const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uSun;
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec3 d = normalize(vDir);
  float y = max(d.y, 0.0), hz = pow(1.0 - y, 3.0);
  vec3 c = mix(vec3(0.15, 0.23, 0.42), vec3(0.42, 0.48, 0.56), hz);
  float sd = max(dot(d, uSun), 0.0);
  c += vec3(0.30, 0.24, 0.14) * pow(sd, 6.0);
  vec2 q = d.xz / (y + 0.25) * 1.6;
  float cl = n2(q) * 0.55 + n2(q * 2.3 + 7.1) * 0.30 + n2(q * 5.1 + 3.3) * 0.15;
  c = mix(c, vec3(0.70, 0.70, 0.68) + vec3(0.22, 0.18, 0.10) * sd, smoothstep(0.52, 0.78, cl) * smoothstep(0.02, 0.25, d.y) * 0.85);
  if (d.y < 0.0) c = mix(c, vec3(0.20, 0.19, 0.17), smoothstep(0.0, -0.15, d.y));
  gl_FragColor = vec4(c, 1.0);
}
`;

/**
 * 环境反射探针：在 at 这一点把四周（街道布景 + 上面那片天空）拍成立方体贴图，PMREM 预滤波后给石材当 envMap。
 * capture(skip) 拍一次；skip 里的物体（人、马）拍的时候藏起来。返回的 texture 是 PMREM 贴图。
 */
export function createStreetEnv(stage, at) {
  const { renderer, scene, sun } = stage;
  const cubeRT = new THREE.WebGLCubeRenderTarget(FXK.env.size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(0.1, 800, cubeRT);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: new THREE.Vector3() } },
  }));
  sky.name = 'fx-probe-sky'; sky.frustumCulled = false;
  const out = { texture: null, cube: cubeRT, at, captured: false };
  out.capture = (skip = []) => {
    const hidden = skip.filter((o) => o && o.visible);
    for (const o of hidden) o.visible = false;
    sky.material.uniforms.uSun.value.copy(sun.position).sub(sun.target.position).normalize();
    sky.position.set(...at); scene.add(sky);
    const rt = renderer.getRenderTarget(), bg = scene.background;
    scene.background = null;
    cam.position.set(...at); cam.updateMatrixWorld(true);
    cam.update(renderer, scene);
    scene.remove(sky); scene.background = bg;
    for (const o of hidden) o.visible = true;
    const pm = pmrem.fromCubemap(cubeRT.texture, out.pm);
    renderer.setRenderTarget(rt);
    out.pm = pm; out.texture = pm.texture; out.captured = true;
    return out.texture;
  };
  return out;
}
