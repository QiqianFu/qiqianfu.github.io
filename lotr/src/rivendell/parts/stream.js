// 可复用的"溪流 / 河面"素材：沿一条点列的流动水面带、它底下的岩床（两岸的岩坎、架高时一直落到地面的岩壁）、
// 点列里的陡坎自动变成跌水（../falls.js 的 fallMesh），落脚处给出白沫和水汽的发生器。与具体场景无关：arrival 的桥下溪、garden 的小溪都用它。
// 一切随时间动的东西只依赖 light.uniforms.uTime（stage.time），是 t 的纯函数；纹理滚动按 loop 秒取整数格（可无缝循环）。
//
// 接口（坐标一律世界坐标，米，y 向上；pts 都是水面中线、上游在前，y 是水面高度）：
//   flowSurface(pts, widths, light, opts) → Mesh：流动的水面带。流动纹理按"流到这里用了多少秒"滚动（快处被拉长、慢处细碎），
//       反天光（菲涅尔 + 天空颜色）、逆光时太阳在水面上的碎闪、急处 / 跌水落脚处的白水拖尾、岸边一圈碎沫，两岸带噪声淡出。
//       opts：{ speed = [0.8, 3.5]（平缓 / 陡处的流速 m/s）, steepAt = [0.03, 0.25]（坡度从多少到多少算由缓到急）, foam 数或数组（逐点额外的白水 0..1）,
//               trail = 12（跌水落脚处的白水往下游拖多少米）, shore = 0.5（岸边碎沫）, sky = 1（看得到多少天：峡谷里取小）, skyTint = [1, 1, 1]（倒影里天空颜色的倍数：远处的河水面比雾里的天更冷、更亮一点）, glint = 1（太阳碎闪）,
//               deep = [0.020, 0.030, 0.032] 水体颜色, envLow 低处倒映的岸的颜色, ripple = 0.5 波纹强度, scale = 1（纹理尺度倍数；远处的大河取 4–8）,
//               opacity = 0.95, step = 1, across = 6, lit(x, y, z) → 0..1, loop = 16, drops（跌水的下标，flowSurface 在这些段断开，见 streamCourse） }
//   rockBed(pts, widths, opts) → Mesh：水面底下的岩床。横截面：埋进地里的坡脚 — 岸顶 — 内沿 — 水线 — 床底，左右对称；岸顶比水面高 bankH，
//       水面比地面高的地方，外壁一直落到地面以下（架高的一段就是一条岩坎 / 岩舌），陡坎处是跌水背后的岩面。用地形的岩石材质（../rock.js 的 groundMaterial）。
//       opts：{ material（要给：groundMaterial(renderer, …)）, ground(x, z) → 地面高（缺省很低）, bank = 1.2（岸宽，数或数组）, bankH = 0.6（数或数组）, depth = 0.5,
//               step = 0.8, rough = 0.35（岸线进出的幅度）, seed = 1 }
//   wetFace(list, light, opts) → Mesh：跌水背后的一层浅色湿岩（带往下滑的水痕和一点天光），给逆光里发暗的岩面"刷湿"。
//   streamCourse(course, light, opts) → { group, flow, fall, wet, mist, drops, tris }：一整条溪：岩床 + 水面 + 每个陡坎一条跌水；mist 是落脚处水汽的发生器（交给调用者
//       合进一个 mistField 一起排序绘制），drops 是 [{ lip, foot, width }]。
//       course：{ pts, width（数或数组）, bank, bankH, depth（给岩床；bed: false 不要岩床）, dropSlope = 1.5（两点之间 落差 / 水平距离 超过它算陡坎）,
//                 fall: { 交给 fallMesh 的 opts（tile、scale、step、across、speck、push、fwd、sway、opacity、sheer、warm…）, spread = 1.6（落到底宽多少倍）, flow, spray, overhang = 0.35,
//                         split = 1（>1：坎沿上分成这么多股，粗细、流量、长短各不相同，股间露出岩面；这时 flow 是 [最大, 最小]）, short = 0.3（半路就散成雾的股的比例）,
//                         wet: { width = 1.4（占水宽的倍数）, rock, opacity, light } | 不给（水后面贴一层浅色湿岩，见 wetFace） },
//                 mist: { n, r, life, vel, opacity, spread, minDrop = 4（落差不到这么多的跌水不起水汽） } | false }
//       opts：{ material（岩床的材质）, ground, lit, loop, seed, surface: {…交给 flowSurface 的 opts} }
// 绘制次序由调用者定（renderOrder）：水面、跌水都是半透明、不写深度的；岩床是普通的不透明网格。
// 着色器源码里的注释只能用英文 ASCII。
import * as THREE from 'three';
import { fallMesh, WATER_LIGHT_GLSL, waterMaterial, cloudTexture, valueAt } from '../falls.js';
import { hash2, vnoise2 } from '../rock.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** 折线按 3D 弧长每 step 米取一点（线性插值，陡坎的棱角保留）。返回 [{ p: [x, y, z], k 控制点下标（带小数）, s 水平弧长, seg 所在段 }]。 */
function polySample(pts, step, cut = null) {
  const out = [];
  let sH = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const n = Math.max(1, Math.ceil(L / step));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n;
      out.push({ p: [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], k: i + t, s: sH + h * t, seg: Math.min(i, pts.length - 2) });
    }
    sH += h;
  }
  return out;
}
/** 每个样点的水平切向（单位，[x, z]）：取前后两点；陡坎上前后几乎重合时沿用整段的走向。 */
function tangents(sam, pts) {
  return sam.map((q, i) => {
    const a = sam[Math.max(0, i - 1)].p, b = sam[Math.min(sam.length - 1, i + 1)].p;
    let dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
    if (l < 0.2) {   // 竖直的一段：用这一段在控制点上的前后走向
      const s = q.seg, p0 = pts[Math.max(0, s - 1)], p1 = pts[Math.min(pts.length - 1, s + 2)];
      dx = p1[0] - p0[0]; dz = p1[2] - p0[2]; l = Math.hypot(dx, dz) || 1;
    }
    return [dx / l, dz / l];
  });
}
/** 陡坎：落差 / 水平距离 > slope 的段的下标。 */
export function findDrops(pts, slope = 1.5) {
  const d = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dy = a[1] - b[1], h = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (dy > 0.8 && dy > slope * h) d.push(i);
  }
  return d;
}

// ---------------------------------------------------------------- 水面
const FLOW_VERT = /* glsl */`
  attribute vec4 aUS;     // u (-1..1 across), s (m along), tau (s of flow time), half width (m)
  attribute vec4 aFx;     // foam, steep (0..1), lit, end fade
  varying vec4 vUS; varying vec4 vFx; varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vUS = aUS; vFx = aFx; vWorld = w.xyz;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
// uRates: tiles per second of the two flow layers, whole tiles per loop
const FLOW_FRAG = /* glsl */`
  uniform sampler2D tCloud; uniform float uTime; uniform vec2 uRates;
  uniform vec3 uDeep; uniform vec3 uEnvLow; uniform float uOpacity; uniform float uRipple; uniform float uScale;
  uniform float uSkyOpen; uniform float uGlint; uniform float uShore; uniform vec3 uSkyTint;
  varying vec4 vUS; varying vec4 vFx; varying vec3 vWorld;
  #include <fog_pars_fragment>
  ${WATER_LIGHT_GLSL}
  void main() {
    float u = vUS.x, x = u * vUS.w, tau = vUS.z;
    float foamIn = vFx.x, steep = vFx.y, lit = vFx.z;
    // flow-time coordinates: the pattern is carried downstream at the local speed, stretched where the water is fast
    vec2 c1 = vec2(x / (7.0 * uScale), tau / (2.0 * uScale) - uTime * uRates.x);
    vec2 c2 = vec2(x / (3.1 * uScale) + 0.37, tau / (1.3 * uScale) + 0.21 - uTime * uRates.y);
    vec4 n1 = texture2D(tCloud, c1), n2 = texture2D(tCloud, c2);
    vec4 n3 = texture2D(tCloud, vec2(x / (11.0 * uScale) + 0.6, vUS.y / (23.0 * uScale)));   // fixed: rocks under the water, eddies along the banks
    vec2 g = (n1.gb - 0.5) * 1.3 + (n2.gb - 0.5) * 0.9;
    float rip = uRipple * (1.0 + 1.5 * steep);
    vec3 N = normalize(vec3(g.x * rip, 1.0, g.y * rip));
    vec3 V = normalize(cameraPosition - vWorld);
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    vec3 Rd = reflect(-V, N);
    // at grazing angles the ripples would tip half the reflected rays under the horizon (dark blotches): only a share of their tilt counts
    float ry = mix(reflect(-V, vec3(0.0, 1.0, 0.0)).y, Rd.y, 0.3);
    vec3 env = uEnvLow;
    #ifdef USE_FOG
      // how much of the sky the water sees: an open valley reflects it down to the horizon, a gorge only steep rays
      env = mix(uEnvLow, wtSky(normalize(vec3(Rd.x, max(ry, 0.02), Rd.z))) * uSkyTint, smoothstep(-0.02, 0.2, ry) * uSkyOpen);
      env = wtEnv(normalize(vec3(Rd.x, max(ry, 0.02), Rd.z)), 2.5, env, smoothstep(0.02, 0.3, ry) * uSkyOpen);
    #endif
    vec3 light = wtLight(vWorld, vec3(0.0, 1.0, 0.0), -V, lit, 0.0, 0.0, 0.0);
    vec3 col = uDeep * light * 3.14159 + env * F;
    // glints of the low sun on the ripples (back light)
    float sg = pow(max(dot(Rd, WT_SUN), 0.0), 60.0) * smoothstep(0.45, 0.75, n2.r * 0.6 + n1.r * 0.4);
    col += wtSun(vWorld, lit) * sg * uGlint;
    // white water: under the falls and in the rapids, dragged out downstream; a lace of foam along the banks
    float fn = n1.r * 0.45 + n2.a * 0.35 + n3.r * 0.2;
    float want = clamp(foamIn + steep * 0.7, 0.0, 1.0);
    float foam = smoothstep(0.70 - 0.62 * want, 0.98 - 0.55 * want, fn) * smoothstep(0.02, 0.25, want);
    float rim = smoothstep(0.55, 0.95, abs(u) + (n3.a - 0.5) * 0.5) * smoothstep(0.45, 0.75, n2.r * 0.7 + n3.r * 0.3) * uShore;
    foam = max(foam, rim);
    vec3 white = vec3(0.86, 0.88, 0.88) * wtLight(vWorld, normalize(vec3(0.0, 1.0, 0.0) + V * 0.5), -V, lit, 0.6, 0.4, 0.6);
    col = mix(col, white, foam);
    float edge = smoothstep(0.0, 0.35, (1.0 - abs(u)) + (n3.r - 0.5) * 0.4);
    float a = max(edge * uOpacity, foam * edge) * vFx.w;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/**
 * 流动的水面带（参数见文件开头）。返回 Mesh（name 'flow'；半透明、不写深度、不投影）。userData.tris。
 */
export function flowSurface(pts, widths, light, opts = {}) {
  const { speed = [0.8, 3.5], steepAt = [0.03, 0.25], foam = 0, trail = 12, shore = 0.5, sky = 1, glint = 1,
    deep = [0.020, 0.030, 0.032], envLow = [0.035, 0.038, 0.030], ripple = 0.5, scale = 1, opacity = 0.95,
    step = 1, across = 6, lit = null, loop = 16, drops = [], fadeIn = 2, fadeOut = 3, skyTint = [1, 1, 1] } = opts;
  const pos = [], us = [], fx = [], idx = [];
  // 在陡坎处断开：每一段是一个水面（跌水另画）
  const cuts = [-1, ...drops, pts.length - 1], runs = [];
  for (let r = 0; r + 1 < cuts.length; r++) {
    const a = cuts[r] + 1, b = cuts[r + 1];
    if (b > a) runs.push({ from: a, to: b, afterDrop: r > 0 });
  }
  let tau0 = 0, sAll = 0;
  for (const run of runs) {
    const P = pts.slice(run.from, run.to + 1), W = Array.isArray(widths) ? widths.slice(run.from, run.to + 1) : widths;
    const F = Array.isArray(foam) ? foam.slice(run.from, run.to + 1) : foam;
    const sam = polySample(P, step), T = tangents(sam, P), n = sam.length, L = sam[n - 1].s;
    let tau = tau0;
    const base = pos.length / 3;
    sam.forEach((q, i) => {
      // 坡度：前后两点的落差 / 水平距离
      const a = sam[Math.max(0, i - 1)], b = sam[Math.min(n - 1, i + 1)];
      const sl = Math.max(0, (a.p[1] - b.p[1]) / Math.max(0.3, b.s - a.s)), st = sstep(steepAt[0], steepAt[1], sl);
      const v = lerp(speed[0], speed[1], st);
      if (i > 0) tau += (q.s - sam[i - 1].s) / v;
      const hw = valueAt(W, q.k, 3) / 2;
      const fm = Math.max(valueAt(F, q.k, 0), run.afterDrop ? Math.exp(-q.s / Math.max(0.1, trail)) : 0);
      const fade = sstep(0, fadeIn, q.s) * sstep(0, fadeOut, L - q.s);
      const lx = T[i][1], lz = -T[i][0];   // 横向（水平，垂直于流向）
      for (let c = 0; c <= across; c++) {
        const u = c / across * 2 - 1, x = q.p[0] + lx * u * hw, z = q.p[2] + lz * u * hw;
        pos.push(x, q.p[1], z); us.push(u, sAll + q.s, tau, hw); fx.push(fm, st, lit ? lit(x, q.p[1] + 0.5, z) : 1, fade);
      }
    });
    for (let i = 0; i + 1 < n; i++) for (let c = 0; c < across; c++) {
      const a = base + i * (across + 1) + c, b = a + 1, d = a + across + 1, e = d + 1;
      idx.push(a, d, e, a, e, b);
    }
    tau0 = tau + 3; sAll += L + 5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aUS', new THREE.Float32BufferAttribute(us, 4));
  geo.setAttribute('aFx', new THREE.Float32BufferAttribute(fx, 4));
  geo.setIndex(idx); geo.computeBoundingSphere(); geo.computeBoundingBox();
  const rate = (r) => Math.max(1, Math.round(r / scale * loop)) / loop;   // 纵向一格 = 2·scale 秒的流程：大尺度时滚得慢
  const mat = waterMaterial(light, { tCloud: { value: cloudTexture() }, uRates: { value: new THREE.Vector2(rate(0.5), rate(0.77)) },
    uDeep: { value: new THREE.Color(...deep) }, uEnvLow: { value: new THREE.Color(...envLow) }, uOpacity: { value: opacity }, uRipple: { value: ripple },
    uScale: { value: scale }, uSkyOpen: { value: sky }, uSkyTint: { value: new THREE.Color(...skyTint) }, uGlint: { value: glint }, uShore: { value: shore } }, FLOW_VERT, FLOW_FRAG);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'flow'; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.tris = idx.length / 3;
  return mesh;
}

// ---------------------------------------------------------------- 岩床
/**
 * 水面底下的岩床（参数见文件开头）。返回 Mesh（name 'bed'；投影、受影）。userData.tris。
 */
export function rockBed(pts, widths, opts = {}) {
  const { material, ground = () => -1e4, bank = 1.2, bankH: bankHv = 0.6, depth = 0.5, step = 0.6, rough = 0.35, seed = 1 } = opts;
  const sam = polySample(pts, step), T = tangents(sam, pts), n = sam.length;
  const pos = [], rock = [], col = [], idx = [];
  const nz = (s, k) => vnoise2(s * 0.45 + seed * 3.1, k * 1.7 + seed) - 0.5;
  let M = 0;
  sam.forEach((q, i) => {
    const [cx, yw, cz] = q.p, lx = T[i][1], lz = -T[i][0];
    const hw = valueAt(widths, q.k, 3) / 2, bk = valueAt(bank, q.k, 1.2), bankH = valueAt(bankHv, q.k, 0.6), s = q.s + q.p[1] * 0.3;
    // 半边的截面（从外到内）：u（横向，米）、y、湿、遮蔽、覆盖
    const half = (side) => {
      const j = (k) => nz(s, k + (side > 0 ? 10 : 0));
      const at = (u) => ground(cx + lx * u * side, cz + lz * u * side);
      const uTop = hw + bk * (1 + rough * j(1)), yTop = yw + bankH * (1 + 0.8 * j(2));
      const H = Math.max(0, yTop - at(uTop)), flare = 0.18 * H + 0.3;
      const uFoot = uTop + flare * (1 + 0.6 * j(3));
      const yFoot = Math.min(at(uFoot), yw - depth) - 1.5;
      // 外壁：几圈参差的岩坎（每圈进出不一、高低不一），像岩台的侧面那样一层层往下
      const wall = [];
      for (let r = 4; r >= 1; r--) {
        const f = [0.16, 0.4, 0.66, 0.88][r - 1], y = lerp(yTop, Math.max(yFoot + 0.8, at(uTop + flare * f) - 0.4), f + 0.06 * j(20 + r));
        const jag = (0.25 + 0.06 * H) * (vnoise2(s * 0.7 + r * 3.3 + side * 11, y * 0.5 + seed) - 0.5) * 2 + (r % 2 ? 0.22 : -0.08);
        wall.push([uTop + flare * f + jag, y, 0, 0.72 + 0.06 * r, 0.04]);
      }
      return [
        [uFoot, yFoot, 0, 0.7, 0.05],
        ...wall,
        [uTop, yTop, 0, 1, 0.3],
        [hw + bk * 0.25 * (1 + rough * j(4)), yw + bankH * 0.35, 0.35, 0.95, 0.15],
        [hw * 0.9, yw - 0.12, 1, 0.85, 0],
        [hw * 0.45, yw - depth, 1, 0.7, 0],
      ];
    };
    const L = half(-1), R = half(1);
    const prof = [...L.map(([u, ...r]) => [-u, ...r]), [0, yw - depth * 1.05, 1, 0.7, 0], ...R.slice().reverse()];
    M = prof.length;
    const tone = 0.92 + 0.16 * hash2(seed, 77);
    prof.forEach(([u, y, wet, ao, cover], c) => {
      pos.push(cx + lx * u, y, cz + lz * u);
      rock.push(ao, wet, cover, 0);
      const v = tone * (0.9 + 0.2 * hash2(i * 13 + c, seed * 7));
      col.push(v * 1.02, v, v * 0.95);
    });
  });
  for (let i = 0; i + 1 < n; i++) for (let c = 0; c + 1 < M; c++) {
    const a = i * M + c, b = a + 1, d = a + M, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  // 两头封口（截面多边形的扇形三角化；底边闭合在地下）
  const cap = (i, out) => {
    const v0 = pos.length / 3, P = [], V = (j) => new THREE.Vector3(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
    for (let c = 0; c < M; c++) {
      const k = (i * M + c) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); rock.push(0.8, 0, 0.05, 0); col.push(...col.slice(k, k + 3));
      P.push(new THREE.Vector2(c * 0.5, pos[k + 1]));   // 截面在 (横向序号, y) 平面里三角化（横向是单调的）
    }
    const O = new THREE.Vector3(out[0], 0, out[1]), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P, [])) {
      // 绕向：让法线朝外（首端朝上游、末端朝下游）
      e1.subVectors(V(v0 + b), V(v0 + a)); e2.subVectors(V(v0 + c), V(v0 + a));
      if (e1.cross(e2).dot(O) >= 0) idx.push(v0 + a, v0 + b, v0 + c); else idx.push(v0 + a, v0 + c, v0 + b);
    }
  };
  cap(0, [-T[0][0], -T[0][1]]); cap(n - 1, T[n - 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aRock', new THREE.Float32BufferAttribute(rock, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'bed'; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.tris = idx.length / 3;
  return mesh;
}

// ---------------------------------------------------------------- 一整条溪
/**
 * 岩床 + 水面 + 跌水 + 落脚处的水汽（参数见文件开头）。
 */
export function streamCourse(course, light, opts = {}) {
  const { material = null, ground = () => -1e4, lit = null, loop = 16, seed = 1, surface = {} } = opts;
  const P = course.pts, W = course.width ?? 3, drops = findDrops(P, course.dropSlope ?? 1.5);
  const group = new THREE.Group(); group.name = 'stream';
  let tris = 0;
  if (course.bed !== false && material) {
    const bed = rockBed(P, W, { material, ground, bank: course.bank ?? 1.2, bankH: course.bankH ?? 0.6, depth: course.depth ?? 0.5, seed, rough: course.rough ?? 0.35 });
    group.add(bed); tris += bed.userData.tris;
  }
  const flow = flowSurface(P, W, light, { loop, lit, drops, ...surface });
  group.add(flow); tris += flow.userData.tris;
  const fo = course.fall || {}, mistOut = [], dropInfo = [], wets = [];
  const strands = [];
  drops.forEach((i, di) => {
    const lip = P[i], foot = P[i + 1], w = valueAt(W, i, 3), wf = valueAt(W, i + 1, w);
    // 水离开坎沿时还有水平速度：落水的中线先往前冲一点再垂下（横向是 √ 的形，竖向线性），总在坎下岩面的前面
    const h = [foot[0] - lip[0], foot[2] - lip[2]], hl = Math.hypot(...h) || 1, over = fo.overhang ?? 0.35;
    const fwd = [h[0] / hl, h[1] / hl], lat = [fwd[1], -fwd[0]], m = 7;
    const path = (off, grow, cut = 1) => {
      const pts = [];
      for (let k = 0; k <= m; k++) {
        const t = k / m * cut, f = Math.sqrt(t), o = off * (1 + grow * t), ov = over * Math.sin(Math.PI * Math.min(1, t * 1.3));
        pts.push([lip[0] + h[0] * f + fwd[0] * ov + lat[0] * o, lerp(lip[1] + 0.05, foot[1] - 0.2, t), lip[2] + h[1] * f + fwd[1] * ov + lat[1] * o]);
      }
      return pts;
    };
    dropInfo.push({ lip, foot, width: w });
    const sp = fo.spread ?? 1.6, split = fo.split ?? 1;
    if (split <= 1) {
      strands.push({ pts: path(0, 0), width: [w * 0.95, w * 1.05, w * 1.15, w * 1.25, w * 1.35, w * (sp * 0.9), w * sp, Math.max(wf * 0.8, w * sp)],
        flow: fo.flow ?? [0.95, 0.92, 0.88, 0.85, 0.8, 0.75, 0.7, 0.6], spray: fo.spray ?? [0, 0, 0.02, 0.05, 0.1, 0.18, 0.3, 0.5],
        foam: fo.foam ?? [0, 0, 0, 0, 0.1, 0.25, 0.5, 0.8], wander: fo.wander ?? 0.08, breaks: fo.breaks ?? 0.1, fadeIn: 0.3, fadeOut: fo.fadeOut ?? 0.8, seed: seed * 7 + di });
    } else {
      // 分成 split 股：坎沿上各占一段（位置、粗细、流量、长短都不一），往下各自散开；有的半路就散成雾（cut < 1），股与股之间露出岩面
      const fl = fo.flow ?? [0.75, 0.5], R = (k, j) => hash2(seed * 31 + di * 7 + k, j);
      for (let k = 0; k < split; k++) {
        const u = ((k + 0.5) / split * 2 - 1 + (R(k, 1) - 0.5) * (fo.jitter ?? 0.9) / split) * w / 2;   // jitter：各股在坎沿上的位置错开多少（占一股的宽）
        const wk = w / split * (0.45 + 0.45 * R(k, 2)), fk = lerp(fl[1], fl[0], R(k, 3)), cut = R(k, 4) < (fo.short ?? 0.3) ? 0.55 + 0.3 * R(k, 5) : 1;
        const g = (sp - 1) * (0.6 + 0.8 * R(k, 6));
        strands.push({ pts: path(u, g * 0.6, cut), width: [wk * 0.6, wk * 0.85, wk, wk * 1.15, wk * 1.3, wk * (1 + g * 0.7), wk * (1 + g), wk * (1 + g * 1.2)],
          flow: [fk, fk, fk * 0.95, fk * 0.9, fk * 0.85, fk * 0.75, fk * 0.62, fk * 0.45], spray: fo.spray ?? [0, 0, 0.03, 0.08, 0.16, 0.3, 0.5, 0.75],
          foam: fo.foam ?? [0, 0, 0, 0, 0.05, 0.12, 0.25, 0.4], wander: (fo.wander ?? 0.15) * (0.6 + 0.8 * R(k, 7)), breaks: (fo.breaks ?? 0.3) * (0.5 + R(k, 8)),
          fadeIn: 0.3 + 0.4 * R(k, 9), fadeOut: (fo.fadeOut ?? 2) * (cut < 1 ? 1.5 : 1), seed: seed * 7 + di * 13 + k });
      }
    }
    // 水后面的一层湿岩（浅色、带水痕）：跌水背后的岩面在逆光里是暗的，参考图里却是亮的湿岩
    //   贴在坎沿 → 落脚的连线（岩面）前 0.1 米，下端在落脚前淡出（那里落水在它后面）
    if (fo.wet) {
      const ww = w * (fo.wet.width ?? 1.4), pts = [];
      for (let k = 0; k <= 4; k++) { const t = k / 4 * 0.92; pts.push([lerp(lip[0], foot[0], t) + fwd[0] * 0.1, lerp(lip[1], foot[1], t), lerp(lip[2], foot[2], t) + fwd[1] * 0.1]); }
      wets.push({ pts, width: [ww, ww * (1 + (sp - 1) * 0.5)] });
    }
    if (course.mist !== false && lip[1] - foot[1] >= (course.mist?.minDrop ?? 4)) {   // 矮的跌水（缺省不到 4 米）不起水汽
      const M = course.mist || {};
      // 水汽的多少按落差算（M 里的数是对 7 米左右的落差给的）：矮的跌水只有一小团
      const k = Math.min(1.3, Math.max(0.25, (lip[1] - foot[1]) / 7)), vel = M.vel || [0, 0.5, 0];
      mistOut.push({ at: [foot[0] + fwd[0] * 0.8, foot[1] + (M.lift ?? 0.6), foot[2] + fwd[1] * 0.8], spread: (M.spread || [w * 0.6, 0.4, w * 0.5]).map((c) => c * Math.sqrt(k)),
        n: Math.round((M.n ?? 14) * k), r: (M.r || [w * 0.35, w * 1.1]).map((c) => c * Math.sqrt(k)), squash: M.squash ?? 0.8, life: M.life ?? 6,
        vel: vel.map((c) => c * k), opacity: M.opacity ?? 0.12, floor: false });
    }
  });
  let fall = null, wet = null;
  if (wets.length) {
    wet = wetFace(wets, fo.wet.light || light, { loop, lit, ...fo.wet });
    wet.name = 'stream-wet'; group.add(wet); tris += wet.userData.tris;
  }
  if (strands.length) {
    const { flow: _f, spray: _s, foam: _o, spread: _p, overhang: _v, wander: _w, breaks: _b, fadeOut: _d, split: _q, short: _h, wet: _e, ...fopts } = fo;
    fall = fallMesh(strands, light, { v0: 1.5, g: 9.8, vT: 9, tile: 4, tTile: 1.2, scale: 0.15, step: 0.35, across: 8, speck: 0.4, push: 0.3, sway: 0.01, fwd: 1, loop, lit, litStep: 2, seed, ...fopts });
    fall.name = 'stream-fall'; group.add(fall); tris += fall.userData.tris;
  }
  return { group, flow, fall, wet, mist: mistOut, drops: dropInfo, tris };
}

// ---------------------------------------------------------------- 跌水背后的湿岩
const WET_VERT = /* glsl */`
  attribute vec4 aUS;     // u (-1..1 across), s (m along), half width, end fade
  attribute float aLit;
  varying vec4 vUS; varying float vLit; varying vec3 vWorld; varying vec3 vN;
  #include <fog_pars_vertex>
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vUS = aUS; vLit = aLit; vWorld = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const WET_FRAG = /* glsl */`
  uniform sampler2D tCloud; uniform float uTime; uniform vec3 uRock; uniform float uOpacity; uniform float uRate;
  varying vec4 vUS; varying float vLit; varying vec3 vWorld; varying vec3 vN;
  #include <fog_pars_fragment>
  ${WATER_LIGHT_GLSL}
  void main() {
    float u = vUS.x, x = u * vUS.z, s = vUS.y;
    vec4 n1 = texture2D(tCloud, vec2(x / 3.0, s / 5.0));                         // the rock: blotches, ledges
    vec4 n2 = texture2D(tCloud, vec2(x / 0.9 + 0.3, s / 9.0 - uTime * uRate));   // trickles sliding down
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
    N = normalize(N + vec3((n1.g - 0.5) * 0.8, 0.0, (n1.b - 0.5) * 0.8));
    vec3 alb = uRock * (0.6 + 0.8 * n1.r) * (0.8 + 0.4 * n2.a);
    vec3 col = alb * wtLight(vWorld, N, -V, vLit, 0.4, 0.2, 0.0);
    // wet sheen: a little sky in the film of water
    float F = 0.04 + 0.5 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
    col += wtSky(reflect(-V, N)) * F * smoothstep(0.45, 0.8, n2.r) * 0.6;
    float edge = smoothstep(0.0, 0.7, (1.0 - abs(u)) + (n1.a - 0.5) * 0.9);
    // patchy: wet streaks and dry blotches, so it reads as rock, not as a pale sheet
    float a = uOpacity * edge * vUS.w * (0.35 + 0.65 * smoothstep(0.3, 0.7, n1.r * 0.55 + n2.a * 0.45));
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;
/**
 * 跌水背后的一层湿岩：沿每条路径（从上到下）铺开的竖直条带（横向取水平方向、垂直于路径的水平走向），浅色、带往下滑的水痕和一点天光的反光，边缘带噪声淡出。
 * list：[{ pts: [[x, y, z]…], width: 数或数组 }]；opts：{ rock = [0.62, 0.58, 0.50] 湿岩反照率, opacity = 0.85, lit, loop, step = 0.5, across = 6 }。
 * 用法：画在落水之前（renderOrder 小一点）、贴在岩面前 0.2 米上下：股与股之间、水幕变薄的地方透出来的就是它。返回 Mesh（name 'wet'）。
 */
export function wetFace(list, light, opts = {}) {
  const { rock = [0.62, 0.58, 0.50], opacity = 0.85, lit = null, loop = 16, step = 0.5, across = 6 } = opts;
  const pos = [], us = [], li = [], idx = [];
  for (const it of list) {
    const sam = polySample(it.pts, step), n = sam.length, base = pos.length / 3;
    const a0 = it.pts[0], a1 = it.pts[it.pts.length - 1];
    let dx = a1[0] - a0[0], dz = a1[2] - a0[2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const L = sam.reduce((acc, q, i) => (i ? acc + Math.hypot(q.p[0] - sam[i - 1].p[0], q.p[1] - sam[i - 1].p[1], q.p[2] - sam[i - 1].p[2]) : 0), 0);
    let s = 0;
    sam.forEach((q, i) => {
      if (i) s += Math.hypot(q.p[0] - sam[i - 1].p[0], q.p[1] - sam[i - 1].p[1], q.p[2] - sam[i - 1].p[2]);
      const W2 = Array.isArray(it.width) ? it.width : [it.width, it.width], hw = lerp(W2[0], W2[W2.length - 1], s / Math.max(1e-3, L)) / 2;
      const fade = sstep(0, 0.6, s) * sstep(0, 1.5, L - s);
      for (let c = 0; c <= across; c++) {
        const u = c / across * 2 - 1, x = q.p[0] + dz * u * hw, z = q.p[2] - dx * u * hw;
        pos.push(x, q.p[1], z); us.push(u, s, hw, fade); li.push(lit ? lit(x, q.p[1], z) : 1);
      }
    });
    for (let i = 0; i + 1 < n; i++) for (let c = 0; c < across; c++) {
      const a = base + i * (across + 1) + c, b = a + 1, d = a + across + 1, e = d + 1;
      idx.push(a, d, e, a, e, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aUS', new THREE.Float32BufferAttribute(us, 4));
  geo.setAttribute('aLit', new THREE.Float32BufferAttribute(li, 1));
  geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const mat = waterMaterial(light, { tCloud: { value: cloudTexture() }, uRock: { value: new THREE.Color(...rock) }, uOpacity: { value: opacity },
    uRate: { value: Math.max(1, Math.round(0.3 * loop)) / loop } }, WET_VERT, WET_FRAG);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wet'; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.tris = idx.length / 3;
  return mesh;
}
