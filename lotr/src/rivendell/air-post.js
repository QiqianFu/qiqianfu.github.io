// Rivendell 的后期：光柱（半分辨率的体积光）、辉光、最后的合成（曝光、调色、色调映射、sRGB）。air.js 的 createAir 用它。
//
// 每一遍都是一个铺满屏幕的三角形：
//   光柱   shaft    1 遍，半分辨率：每个像素沿视线走 steps 步，每一步查阴影图和 flag，累加"晒到太阳的雾"散射来的光；
//                   起点按 4×4 的有序抖动错开，
//          blur     1 遍，半分辨率：5×5、按深度加权的模糊，正好把 4×4 的抖动图案抹平（规则抖动不模糊会出条纹，白噪声会出颗粒）；
//   辉光   down     levels 遍，每遍尺寸减半（第一遍顺带取阈值）；up levels − 1 遍，逐级放大相加；
//   遮蔽   ao       1 遍 + blur 1 遍（只在 AIR.ao 给了的场景）：只用深度算的环境遮蔽，给近景的接触处（柱脚、灌木根、脚下）压一点暗；
//   合成   final    1 遍，全分辨率：场景 + 光柱（按深度加权放大回全分辨率，免得光晕漏到前景的边缘上）+ 辉光 → 调色 → 色调映射 → sRGB
//                   →（可选）haze：显示空间里"滤色"叠一层亮空气 →（可选）lift：抬黑位（带颜色，暗部因此偏冷 / 偏暖）。
// 全部是当前帧的纯函数：没有跨帧的累积，同一秒画出来的图永远相同。
// 着色器源码里的注释只能用英文 ASCII。
import * as THREE from 'three';

const f1 = (x) => (+x).toFixed(7);
const f3 = (v) => `vec3(${v.map((x) => (+x).toFixed(5)).join(', ')})`;

const VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// ---------------------------------------------------------------- light shafts
function shaftFrag(air, glsl) {
  const S = air.shafts, F_DIST = air.flag ? air.flag.dist : 800;
  const vols = S.volumes.map((v) => `{ vec3 q = (p - ${f3(v.c)}) / ${f3(v.r)}; float k = max(0.0, 1.0 - dot(q, q)); m += ${f1(v.d)} * k * k; }`).join('\n      ');
  return /* glsl */`
  precision highp float;
  precision highp sampler2DShadow;
  uniform sampler2D tDepth;
  uniform sampler2DShadow tShadow;
  uniform mat4 uShadowMatrix, uInvProj, uCamWorld;
  uniform vec3 uCamPos, uSunFog, uSunMist, uAmbMist;
  uniform vec4 uP;   // max distance, phase g, time, drift amount
  uniform vec2 uFar; // camera far, drift rate (cycles per second)
  uniform vec2 uRes; // size of this buffer
  ${glsl}
  float rvMist(vec3 p) {
    float m = 0.0;
    ${vols}
    return m;
  }
  float bayer4(ivec2 p) {
    const int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(m[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0;
  }
  void main() {
    ivec2 hp = ivec2(gl_FragCoord.xy), full = textureSize(tDepth, 0);
    vec2 uv = gl_FragCoord.xy / uRes;
    // four depth taps spread over this pixel's footprint in the full-res buffer; checkerboard min / max keeps
    // both near and far surfaces represented for the upsample
    vec2 c = uv * vec2(full);
    float fr = 0.25 * float(full.x) / uRes.x;
    ivec2 mx = full - 1;
    float d0 = texelFetch(tDepth, clamp(ivec2(c + vec2(-fr, -fr)), ivec2(0), mx), 0).r, d1 = texelFetch(tDepth, clamp(ivec2(c + vec2(fr, -fr)), ivec2(0), mx), 0).r;
    float d2 = texelFetch(tDepth, clamp(ivec2(c + vec2(-fr, fr)), ivec2(0), mx), 0).r, d3 = texelFetch(tDepth, clamp(ivec2(c + vec2(fr, fr)), ivec2(0), mx), 0).r;
    float d = ((hp.x + hp.y) & 1) == 0 ? max(max(d0, d1), max(d2, d3)) : min(min(d0, d1), min(d2, d3));
    vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); v /= v.w;
    vec3 wp = (uCamWorld * vec4(v.xyz, 1.0)).xyz;
    vec3 ray = wp - uCamPos;
    float dist = length(ray);
    vec3 dir = ray / dist;
    float tEnd = min(dist, uP.x);
    float dt = tEnd / float(${S.steps | 0});
    float t = dt * bayer4(hp);
    vec4 sc0 = uShadowMatrix * vec4(uCamPos, 1.0), scd = uShadowMatrix * vec4(dir, 0.0);
    float cosT = dot(dir, RV_SUN), g = uP.y;
    float phase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * cosT, 1.5);
    ${S.g2 != null ? `{ float g2 = ${f1(S.g2)}; phase = mix(phase, (1.0 - g2 * g2) / pow(1.0 + g2 * g2 - 2.0 * g2 * cosT, 1.5), ${f1(S.g2Mix ?? 0.5)}); }` : ''}
    float tau = 0.0;
    vec3 sum = vec3(0.0);
    // the beam noise depends on the view ray only (s is constant along it, b changes it slowly): once per pixel
    #ifndef RV_NO_FLAG
    vec3 fq = uCamPos + dir * ${f1(F_DIST)} - RV_FLAG_E;
    float fb = max(dot(fq, RV_FLAG_B), 1.0);
    vec2 fn = rvFlagNoise(dot(fq, RV_FLAG_A) / max(fb, 60.0) * ${f1(F_DIST)}, fb);
    #endif
    for (int i = 0; i < ${S.steps | 0}; i++) {
      vec3 p = uCamPos + dir * t;
      float sigma = rvFogSigmaT(p.y, t), mist = rvMist(p);
      float trans = exp(-tau);
      tau += sigma * dt;
      #ifndef RV_NO_FLAG
      float vis = rvFlagVis(rvFlagEdge(p, 0.0), fn, 1.0);
      #else
      float vis = 1.0;
      #endif
      if (vis > 0.0) {
        vec3 c = (sc0 + scd * t).xyz;
        if (c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0 && c.z < 1.0) vis *= texture(tShadow, c);
      }
      sum += trans * dt * (vis * (sigma * uSunFog + mist * uSunMist) * phase + mist * uAmbMist);
      t += dt;
    }
    // life: every beam slowly breathes on its own (noise across the beams, sliding through time); the beams
    // themselves stay where they are, so they keep matching the light patches on the ground
    #ifndef RV_NO_FLAG
    {
      // two noise values per beam: its phase and how strongly it breathes; uFar.y = cycles per second
      float bx = dot(fq, RV_FLAG_A) / max(fb, 60.0) * ${f1(F_DIST)} / 30.0;
      float ph = rvNoise(vec2(bx, 3.7)) * 3.0, am = 0.5 + rvNoise(vec2(bx * 0.7, 11.3));
      sum *= 1.0 + uP.w * am * sin(6.2831853 * (uP.z * uFar.y + ph));
    }
    #endif
    gl_FragColor = vec4(sum, -v.z / uFar.x);
  }`;
}
const BLUR_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D tSrc;
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), mx = textureSize(tSrc, 0) - 1;
    vec4 c = texelFetch(tSrc, p, 0);
    vec3 s = vec3(0.0); float w = 0.0;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec4 q = texelFetch(tSrc, clamp(p + ivec2(x, y), ivec2(0), mx), 0);
      float k = (abs(x) == 2 ? 0.5 : 1.0) * (abs(y) == 2 ? 0.5 : 1.0);
      float r = (q.a - c.a) / max(c.a, 1e-5) * 14.0;
      k *= exp(-r * r);
      s += q.rgb * k; w += k;
    }
    gl_FragColor = vec4(s / w, c.a);
  }`;

// ---------------------------------------------------------------- ambient occlusion
// Scalable ambient obscurance (McGuire et al. 2012) from the depth buffer alone: the normal comes from depth
// differences, the taps sit on a spiral whose rotation follows a 4x4 ordered pattern, and the same 5x5
// depth-aware blur as the shafts removes that pattern.
const AO_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D tDepth;
  uniform mat4 uInvProj;
  uniform vec2 uRes, uNearFar;
  uniform vec4 uAO;   // radius (m), bias (per metre of depth), intensity, projection scale (pixels of this buffer per metre at 1 m)
  float bayer4(ivec2 p) {
    const int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(m[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0;
  }
  vec3 vpos(vec2 uv) { vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).r * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
  void main() {
    vec2 uv = gl_FragCoord.xy / uRes, px = 1.0 / vec2(textureSize(tDepth, 0));
    vec3 P = vpos(uv);
    float zn = -P.z / uNearFar.y;
    if (zn > 0.999) { gl_FragColor = vec4(1.0, 1.0, 1.0, zn); return; }
    vec3 Pl = vpos(uv - vec2(px.x, 0.0)), Pr = vpos(uv + vec2(px.x, 0.0)), Pd = vpos(uv - vec2(0.0, px.y)), Pu = vpos(uv + vec2(0.0, px.y));
    vec3 dx = abs(Pr.z - P.z) < abs(P.z - Pl.z) ? Pr - P : P - Pl;
    vec3 dy = abs(Pu.z - P.z) < abs(P.z - Pd.z) ? Pu - P : P - Pd;
    vec3 N = normalize(cross(dx, dy));
    float R = uAO.x, rpx = clamp(R * uAO.w / -P.z, 3.0, 0.2 * uRes.y);
    float rot = bayer4(ivec2(gl_FragCoord.xy)) * 6.2831853, bias = uAO.y * -P.z;
    float sum = 0.0;
    for (int i = 0; i < 10; i++) {
      float a = (float(i) + 0.5) / 10.0, ang = a * 15.7 + rot;
      vec3 v = vpos(uv + a * rpx * vec2(cos(ang), sin(ang)) / uRes) - P;
      float vv = dot(v, v), f = max(R * R - vv, 0.0);
      sum += f * f * f * max((dot(v, N) - bias) / (vv + 1e-4), 0.0);
    }
    float ao = max(0.0, 1.0 - sum * uAO.z * 0.5 / (R * R * R * R * R * R));
    gl_FragColor = vec4(ao, ao, ao, zn);
  }`;

// ---------------------------------------------------------------- bloom
// 13-tap downsample / 3x3 tent upsample (Jimenez 2014). The first downsample applies the soft threshold and a
// partial Karis average so that single very bright pixels cannot flicker.
const DOWN_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D tSrc;
  uniform vec2 uTexel;
  uniform vec4 uThreshold;   // threshold, knee, exposure, first pass (1 / 0)
  varying vec2 vUv;
  vec3 pre(vec3 c) {
    if (uThreshold.w < 0.5) return c;
    c = min(c * uThreshold.z, vec3(64.0));
    float br = max(c.r, max(c.g, c.b));
    float rq = clamp(br - uThreshold.x + uThreshold.y, 0.0, 2.0 * uThreshold.y);
    rq = rq * rq / (4.0 * uThreshold.y + 1e-5);
    return c * max(rq, br - uThreshold.x) / max(br, 1e-5);
  }
  float kw(vec3 c) { return uThreshold.w < 0.5 ? 1.0 : 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
  void main() {
    vec2 t = uTexel;
    vec3 a = pre(texture2D(tSrc, vUv + t * vec2(-2.0, 2.0)).rgb), b = pre(texture2D(tSrc, vUv + t * vec2(0.0, 2.0)).rgb), c = pre(texture2D(tSrc, vUv + t * vec2(2.0, 2.0)).rgb);
    vec3 d = pre(texture2D(tSrc, vUv + t * vec2(-2.0, 0.0)).rgb), e = pre(texture2D(tSrc, vUv).rgb), f = pre(texture2D(tSrc, vUv + t * vec2(2.0, 0.0)).rgb);
    vec3 g = pre(texture2D(tSrc, vUv + t * vec2(-2.0, -2.0)).rgb), h = pre(texture2D(tSrc, vUv + t * vec2(0.0, -2.0)).rgb), i = pre(texture2D(tSrc, vUv + t * vec2(2.0, -2.0)).rgb);
    vec3 j = pre(texture2D(tSrc, vUv + t * vec2(-1.0, 1.0)).rgb), k = pre(texture2D(tSrc, vUv + t * vec2(1.0, 1.0)).rgb);
    vec3 l = pre(texture2D(tSrc, vUv + t * vec2(-1.0, -1.0)).rgb), m = pre(texture2D(tSrc, vUv + t * vec2(1.0, -1.0)).rgb);
    vec3 g0 = (j + k + l + m) * 0.25, g1 = (a + b + d + e) * 0.25, g2 = (b + c + e + f) * 0.25, g3 = (d + e + g + h) * 0.25, g4 = (e + f + h + i) * 0.25;
    float w0 = 0.5 * kw(g0), w1 = 0.125 * kw(g1), w2 = 0.125 * kw(g2), w3 = 0.125 * kw(g3), w4 = 0.125 * kw(g4);
    gl_FragColor = vec4((g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.0);
  }`;
const UP_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D tSrc, tAdd;
  uniform vec2 uTexel;
  varying vec2 vUv;
  void main() {
    vec2 t = uTexel;
    vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
    s += (texture2D(tSrc, vUv + vec2(t.x, 0.0)).rgb + texture2D(tSrc, vUv - vec2(t.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, t.y)).rgb + texture2D(tSrc, vUv - vec2(0.0, t.y)).rgb) * 2.0;
    s += texture2D(tSrc, vUv + t).rgb + texture2D(tSrc, vUv - t).rgb + texture2D(tSrc, vUv + vec2(t.x, -t.y)).rgb + texture2D(tSrc, vUv + vec2(-t.x, t.y)).rgb;
    gl_FragColor = vec4(s / 16.0 + texture2D(tAdd, vUv).rgb, 1.0);
  }`;

// ---------------------------------------------------------------- final composite
function finalFrag(air) {
  return /* glsl */`
  precision highp float;
  uniform sampler2D tScene, tDepth, tShaft, tBloom, tAO;
  uniform vec4 uVeil;      // sun position on screen (uv), size (in frame heights), power
  uniform vec4 uVeilColor; // rgb, aspect
  uniform vec3 uAOK;       // strength, luminance where it starts to fade, luminance where it is gone
  uniform float uExposure, uBloom, uVignette, uDither, uShaft, uDebug;
  uniform vec2 uNearFar;
  uniform vec3 uWB, uShadows, uHighlights;
  uniform vec4 uGrade;   // pivot, range (stops), contrast, saturation
  uniform vec3 uGT0, uGT1; // P a m / l c b
  uniform vec3 uLift;      // display-space black lift (its colour tints the shadows)
  uniform vec4 uHaze;      // screen-space haze: centre (uv), radius (frame heights), power
  uniform vec4 uHazeColor; // rgb (display space), amount at the centre
  varying vec2 vUv;
  vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
  vec3 aces(vec3 color) {
    const mat3 ACESInputMat = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
    const mat3 ACESOutputMat = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
    color = ACESInputMat * (color / 0.6); color = RRTAndODTFit(color); color = ACESOutputMat * color;
    return clamp(color, 0.0, 1.0);
  }
  // Uchimura 2017, "HDR theory and practice" (Gran Turismo): power toe, linear mid, exponential shoulder
  vec3 gt(vec3 x) {
    float P = uGT0.x, a = uGT0.y, m = uGT0.z, l = uGT1.x, c = uGT1.y, b = uGT1.z;
    float l0 = ((P - m) * l) / a;
    float S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P;
    vec3 w0 = 1.0 - smoothstep(0.0, m, x), w2 = step(m + l0, x), w1 = 1.0 - w0 - w2;
    vec3 T = m * pow(max(x, 0.0) / m, vec3(c)) + b;
    vec3 S = P - (P - S1) * exp(CP * (x - S0));
    vec3 Lin = m + a * (x - m);
    return clamp(T * w0 + Lin * w1 + S * w2, 0.0, 1.0);
  }
  vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float viewZ(float d) { float n = uNearFar.x, f = uNearFar.y; return n * f / (f - d * (f - n)); }
  // depth-aware upsample of the low-res shafts for a surface at normalised view depth z:
  // bilinear weights times depth similarity
  vec3 lowAt(sampler2D tLow, float z) {
    ivec2 sz = textureSize(tLow, 0);
    vec2 h = vUv * vec2(sz) - 0.5;
    ivec2 i0 = ivec2(floor(h)); vec2 f = h - floor(h);
    vec3 s = vec3(0.0); float w = 0.0;
    for (int k = 0; k < 4; k++) {
      ivec2 o = ivec2(k & 1, k >> 1);
      vec4 q = texelFetch(tLow, clamp(i0 + o, ivec2(0), sz - 1), 0);
      float bw = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y);
      float r = (q.a - z) / max(z, 1e-5) * 20.0;
      float dw = bw * exp(-r * r) + 1e-5;
      s += q.rgb * dw; w += dw;
    }
    return s / w;
  }
  void main() {
    vec3 c = texture2D(tScene, vUv).rgb;
    #ifdef AO
    {
      // contact shadows: darken by the obscurance, but leave sunlit pixels alone (it should only eat ambient light)
      float ao = lowAt(tAO, viewZ(texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r) / uNearFar.y).r;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)) * uExposure;
      c *= mix(1.0, ao, uAOK.x * (1.0 - smoothstep(uAOK.y, uAOK.z, lum)));
      if (uDebug > 1.5) c = vec3(ao) / uExposure;   // debug 2: obscurance only
    }
    #endif
    if (uDebug > 0.5 && uDebug < 1.5) c = vec3(0.0);   // debug 1: shafts + bloom only
    #ifdef SHAFTS
    {
      // The shafts are low-res and a pixel's resolved depth is one sample's, so at silhouettes the layer would
      // step from pixel to pixel. Look at the depth of the 4 neighbours: where they disagree (an edge), take
      // the shafts for the near and the far surface and blend by how many neighbours belong to each.
      ivec2 p = ivec2(gl_FragCoord.xy), mx = textureSize(tDepth, 0) - 1;
      float zc = viewZ(texelFetch(tDepth, p, 0).r), zl = viewZ(texelFetch(tDepth, max(p - ivec2(1, 0), ivec2(0)), 0).r), zr = viewZ(texelFetch(tDepth, min(p + ivec2(1, 0), mx), 0).r);
      float zd = viewZ(texelFetch(tDepth, max(p - ivec2(0, 1), ivec2(0)), 0).r), zu = viewZ(texelFetch(tDepth, min(p + ivec2(0, 1), mx), 0).r);
      float zn = min(zc, min(min(zl, zr), min(zd, zu))), zf = max(zc, max(max(zl, zr), max(zd, zu)));
      vec3 sh;
      if (zf - zn > 0.04 * zf) {
        float mid = 0.5 * (zn + zf);
        float wf = (2.0 * step(mid, zc) + step(mid, zl) + step(mid, zr) + step(mid, zd) + step(mid, zu)) / 6.0;
        sh = mix(lowAt(tShaft, zn / uNearFar.y), lowAt(tShaft, zf / uNearFar.y), wf);
      } else sh = lowAt(tShaft, zc / uNearFar.y);
      c += sh * uShaft;
    }
    #endif
    #ifdef BLOOM
    c += texture2D(tBloom, vUv).rgb * (uBloom / uExposure);
    #endif
    #ifdef VEIL
    {
      // lens veiling glare around the sun (which may be outside the frame): additive, not occluded by anything
      vec2 dv = (vUv - uVeil.xy) * vec2(uVeilColor.a, 1.0);
      c += uVeilColor.rgb * pow(1.0 / (1.0 + dot(dv, dv) / (uVeil.z * uVeil.z)), uVeil.w);
    }
    #endif
    c *= uExposure * uWB;
    // grade: split tone around the pivot, contrast in log space, saturation
    float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-5);
    float k = clamp(log2(l / uGrade.x) / uGrade.y * 0.5 + 0.5, 0.0, 1.0);
    c *= mix(uShadows, uHighlights, k * k * (3.0 - 2.0 * k));
    c = uGrade.x * pow(max(c, 0.0) / uGrade.x, vec3(uGrade.z));
    l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = max(mix(vec3(l), c, uGrade.w), 0.0);
    vec2 q = vUv - 0.5;
    c *= 1.0 - uVignette * smoothstep(0.25, 1.0, dot(q, q) * 2.0);
    c = ${air.curve === 'gt' ? 'gt(c)' : 'aces(c)'};
    c = toSRGB(c);
    #ifdef HAZE
    {
      // soft veil of lit air over the frame, screen blended in display space (never clips, lifts the darks most)
      vec2 dv = (vUv - uHaze.xy) * vec2(uVeilColor.a, 1.0);
      float h = uHazeColor.a * pow(1.0 / (1.0 + dot(dv, dv) / (uHaze.z * uHaze.z)), uHaze.w);
      c = 1.0 - (1.0 - c) * (1.0 - uHazeColor.rgb * h);
    }
    #endif
    #ifdef LIFT
    c = uLift + c * (1.0 - uLift);
    #endif
    c += (ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + vec2(31.7, 17.3)) - 1.0) * uDither / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }`;
}

export function createPost(renderer, target, time) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(tri, null); mesh.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mk = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, fog: false });
  const rt = (filter) => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: filter, magFilter: filter });
  const pass = (material, to) => { mesh.material = material; renderer.setRenderTarget(to); renderer.render(scene, camera); };

  const U = {
    tScene: { value: target.texture }, tDepth: { value: target.depthTexture }, tShaft: { value: null }, tBloom: { value: null }, tAO: { value: null },
    uVeil: { value: new THREE.Vector4(0, 0, 1, 1) }, uVeilColor: { value: new THREE.Vector4(0, 0, 0, 1) }, uAOK: { value: new THREE.Vector3(1, 0.3, 0.8) },
    uExposure: { value: 0.9 }, uDebug: { value: 0 }, uBloom: { value: 0 }, uVignette: { value: 0 }, uDither: { value: 1 }, uShaft: { value: 1 },
    uNearFar: { value: new THREE.Vector2(1, 1000) },
    uWB: { value: new THREE.Vector3(1, 1, 1) }, uShadows: { value: new THREE.Vector3(1, 1, 1) }, uHighlights: { value: new THREE.Vector3(1, 1, 1) },
    uGrade: { value: new THREE.Vector4(0.18, 2.5, 1, 1) }, uLift: { value: new THREE.Vector3() },
    uHaze: { value: new THREE.Vector4(0, 1, 1, 1) }, uHazeColor: { value: new THREE.Vector4() }, uGT0: { value: new THREE.Vector3(1, 1, 0.22) }, uGT1: { value: new THREE.Vector3(0.4, 1.33, 0) },
  };
  const out = { material: mk(finalFrag({ curve: 'aces' }), U), scene, camera };

  // 光柱
  const shaftA = rt(THREE.NearestFilter), shaftB = rt(THREE.NearestFilter);
  const SU = {
    tDepth: { value: target.depthTexture }, tShadow: { value: null },
    uShadowMatrix: { value: new THREE.Matrix4() }, uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() }, uSunFog: { value: new THREE.Vector3() }, uSunMist: { value: new THREE.Vector3() }, uAmbMist: { value: new THREE.Vector3() },
    uP: { value: new THREE.Vector4() }, uFar: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(2, 2) },
  };
  let shaftMat = null, shaftScale = 0.5, shaftMaxW = 1100;
  const blurMat = mk(BLUR_FRAG, { tSrc: { value: shaftA.texture } });

  // 环境遮蔽（接触阴影）
  const aoA = rt(THREE.NearestFilter), aoB = rt(THREE.NearestFilter);
  const AU = { tDepth: { value: target.depthTexture }, uInvProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(2, 2) }, uNearFar: { value: new THREE.Vector2(1, 1000) }, uAO: { value: new THREE.Vector4() } };
  const aoMat = mk(AO_FRAG, AU);
  let aoScale = 0.5, aoMaxW = 1300;
  const sunDirV = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector4();

  // 辉光
  const MAXL = 6;
  const down = [], up = [];
  for (let i = 0; i < MAXL; i++) { down.push(rt(THREE.LinearFilter)); up.push(rt(THREE.LinearFilter)); }
  const downMat = mk(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: new THREE.Vector4() } });
  const upMat = mk(UP_FRAG, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() } });

  let air = null, W = 4, H = 4;
  const resize = () => {
    const k = Math.min(shaftScale, shaftMaxW / Math.max(1, W));   // 画面很大时光柱那一遍不跟着变大（光柱本身是柔的）
    const sw = Math.max(1, Math.round(W * k)), sh = Math.max(1, Math.round(H * k));
    shaftA.setSize(sw, sh); shaftB.setSize(sw, sh);
    const ka = Math.min(aoScale, aoMaxW / Math.max(1, W));
    aoA.setSize(Math.max(1, Math.round(W * ka)), Math.max(1, Math.round(H * ka))); aoB.setSize(aoA.width, aoA.height);
    for (let i = 0; i < MAXL; i++) { const w = Math.max(1, W >> (i + 1)), h = Math.max(1, H >> (i + 1)); down[i].setSize(w, h); up[i].setSize(w, h); }
  };
  out.setSize = (w, h) => { W = w; H = h; resize(); };

  /** air.js 在参数变了之后调：重建着色器文本、填 uniform。 */
  out.configure = (a, glsl, sunDir) => {
    air = a;
    const g = a.grade || {}, t = a.gt || {};
    U.uVignette.value = a.vignette || 0; U.uDither.value = a.dither ?? 1;
    U.uWB.value.set(...(g.wb || [1, 1, 1])); U.uShadows.value.set(...(g.shadows || [1, 1, 1])); U.uHighlights.value.set(...(g.highlights || [1, 1, 1]));
    U.uGrade.value.set(g.pivot ?? 0.18, g.range ?? 2.5, g.contrast ?? 1, g.saturation ?? 1);
    U.uGT0.value.set(t.P ?? 1, t.a ?? 1, t.m ?? 0.22); U.uGT1.value.set(t.l ?? 0.4, t.c ?? 1.33, t.b ?? 0);
    U.uBloom.value = a.bloom ? a.bloom.strength : 0;
    out.material.fragmentShader = finalFrag(a);
    if (a.lift) U.uLift.value.set(...a.lift);
    if (a.haze) { const Hz = a.haze; U.uHaze.value.set(Hz.at[0], 1 - Hz.at[1], Hz.size, Hz.power); U.uHazeColor.value.set(...Hz.color, Hz.amount); }
    out.material.defines = { ...(a.shafts ? { SHAFTS: 1 } : {}), ...(a.bloom ? { BLOOM: 1 } : {}), ...(a.ao ? { AO: 1 } : {}), ...(a.veil ? { VEIL: 1 } : {}),
      ...(a.lift ? { LIFT: 1 } : {}), ...(a.haze ? { HAZE: 1 } : {}) };
    sunDirV.copy(sunDir);
    if (a.ao) {
      U.uAOK.value.set(a.ao.strength, a.ao.lumFade[0], a.ao.lumFade[1]);
      if (a.ao.scale !== aoScale || a.ao.maxWidth !== aoMaxW) { aoScale = a.ao.scale; aoMaxW = a.ao.maxWidth; resize(); }
    }
    out.material.needsUpdate = true;
    if (a.shafts) {
      const S = a.shafts;
      const frag = shaftFrag(a, glsl);
      if (shaftMat) shaftMat.dispose();
      shaftMat = mk(frag, SU);
      SU.uSunFog.value.set(...S.sunFog); SU.uSunMist.value.set(...S.mistSun); SU.uAmbMist.value.set(...S.mistAmb);
      if (S.scale !== shaftScale || S.maxWidth !== shaftMaxW) { shaftScale = S.scale; shaftMaxW = S.maxWidth; resize(); }
    }
  };

  /** 场景已经画进 target 之后调：光柱、辉光、合成到画布。 */
  out.render = (cam, sun) => {
    U.uNearFar.value.set(cam.near, cam.far);
    if (air.shafts && sun.shadow.map) {
      const S = air.shafts;
      SU.tShadow.value = sun.shadow.map.depthTexture;
      SU.uShadowMatrix.value.copy(sun.shadow.matrix);
      SU.uInvProj.value.copy(cam.projectionMatrixInverse); SU.uCamWorld.value.copy(cam.matrixWorld);
      SU.uCamPos.value.setFromMatrixPosition(cam.matrixWorld);
      // 起伏的频率：有 loop 时取最接近 driftSpeed 的"每个循环整数个周期"
      const rate = S.loop > 0 ? Math.max(1, Math.round(S.driftSpeed * S.loop)) / S.loop : S.driftSpeed;
      SU.uP.value.set(S.maxDist, S.g, S.loop > 0 ? time.value % S.loop : time.value, S.drift); SU.uFar.value.set(cam.far, rate);
      SU.uRes.value.set(shaftA.width, shaftA.height);
      pass(shaftMat, shaftA);
      blurMat.uniforms.tSrc.value = shaftA.texture;
      pass(blurMat, shaftB);
      U.tShaft.value = shaftB.texture; U.uShaft.value = 1;
    } else { U.tShaft.value = null; U.uShaft.value = 0; }
    if (air.ao) {
      const O = air.ao;
      AU.uInvProj.value.copy(cam.projectionMatrixInverse); AU.uNearFar.value.set(cam.near, cam.far); AU.uRes.value.set(aoA.width, aoA.height);
      AU.uAO.value.set(O.radius, O.bias, O.intensity, aoA.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
      pass(aoMat, aoA);
      blurMat.uniforms.tSrc.value = aoA.texture;
      pass(blurMat, aoB);
      U.tAO.value = aoB.texture;
    }
    if (air.veil) {
      // 太阳在画面上的位置（可以在画框外）；太阳在镜头后面时不加
      const V = air.veil;
      tmp.set(sunDirV.x, sunDirV.y, sunDirV.z, 0).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
      const front = tmp.w > 1e-4, k = front ? 1 : 0;
      if (V.at) U.uVeil.value.set(V.at[0], 1 - V.at[1], V.size, V.power);
      else U.uVeil.value.set(front ? tmp.x / tmp.w * 0.5 + 0.5 : 0, front ? tmp.y / tmp.w * 0.5 + 0.5 : 0, V.size, V.power);
      U.uVeilColor.value.set(V.color[0] * (V.at ? 1 : k), V.color[1] * (V.at ? 1 : k), V.color[2] * (V.at ? 1 : k), cam.aspect);
    }
    U.uVeilColor.value.w = cam.aspect;   // 光晕和 haze 都用它把画面坐标还原成正方
    if (air.bloom) {
      const B = air.bloom, n = Math.max(2, Math.min(MAXL, B.levels | 0));
      for (let i = 0; i < n; i++) {
        const src = i === 0 ? target : down[i - 1];
        downMat.uniforms.tSrc.value = src.texture; downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        downMat.uniforms.uThreshold.value.set(B.threshold, B.knee, U.uExposure.value, i === 0 ? 1 : 0);
        pass(downMat, down[i]);
      }
      let prev = down[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        upMat.uniforms.tSrc.value = prev.texture; upMat.uniforms.tAdd.value = down[i].texture; upMat.uniforms.uTexel.value.set(1 / prev.width, 1 / prev.height);
        pass(upMat, up[i]); prev = up[i];
      }
      U.tBloom.value = prev.texture; U.uBloom.value = B.strength / n;
    }
    pass(out.material, null);
  };
  return out;
}
