// 骑手与马：没有外部模型，也没有骨骼动画库。用基本体拼成，动作全部是 t 的函数（无状态）。
// 自身坐标：+x 朝前，y 向上，+z 是骑手的右手侧，原点在马身正下方的地面。
//
// 马的腿是分段的：前腿 = 肩胛 → 上臂 → 前臂 → 管骨 → 系部 + 蹄；后腿 = 大腿 → 小腿 → 管骨（飞节处折角）→ 系部 + 蹄。
// 腿不是摆角度摆出来的，而是先定蹄在地面上的落点（世界坐标），再用解析的两段反向运动学解关节角：
//   膝 / 飞节、球节的弯曲由步态给定（够不着时自动伸直），剩下的"上段 + 其余各段合成的一根虚拟骨"按两段 IK 解；
//   腿根绕身体前后轴的外展角让腿所在的平面对准蹄，所以身体左右挪、扭、侧倾时着地的蹄子钉在原地。
// 着地的蹄底按画出来的地形网格取高度（复刻 terrain.js 最细两块网格的插值），不按坡度平面近似。
//
// 时间表（只读 T.SLOW、T.HALT 和 motion.js 的勒马计划 GAIT）：
//   T.SLOW 起  收缰：骑手后仰、双手向后上方收、腿前蹬；马步幅越来越短、后躯下沉、头被拉起、下巴内收
//   tHP 前后   两只后蹄先后踩到身体下面，从此钉住；两只前蹄在这之前已离地、屈膝收起
//   → T.HALT   前身扬起（半立），躯干仰起约 23 度，前蹄离地 0.5–0.9 米，头甩到骑手头顶上方，前腿刨两下
//   T.HALT+0.55 / +0.78  左前、右前蹄先后落地，落地下沉回弹，头点一下
//   之后       站立：重心挪动，四蹄轮流抬起几厘米、落在旁边（一次一只），臀与肩随之起伏，
//              脖子与头起伏、偶尔甩头，耳朵动，尾巴甩，喘气；头几秒躁动，之后渐渐平静但不僵住
import * as THREE from 'three';
import { VERT_PARS, VERT_END, FRAG_COMMON, FRAG_END, withShared } from './glsl.js';
import { heightAt, ridePoint, HILL, RIDE_DIR, RIDE_START } from './world.js';
import { ride, sAtGait, gaitTime, GAIT, LEG_PHASE, DUTY, S_HALT, STRIDE } from './motion.js';
import { T } from './timeline.js';

export const RIDER_LAYER = 1;

const LIT_VERT = /* glsl */`
${VERT_PARS}
uniform float uTime;
uniform vec4 uFlow;   // amplitude, waves along the length, speed, droop (all grow with uv.x: 0 where it is attached)
void main() {
  vec3 p = position;
  #ifdef FLOW
    float u = uv.x;
    float ph = u * uFlow.y - uTime * uFlow.z + uv.y * 2.1;
    p.y += (sin(ph) * 0.7 + sin(ph * 1.9 + 1.3) * 0.3) * uFlow.x * u - uFlow.w * u * u;
    p.z += cos(ph * 0.8 + uv.y * 3.0) * uFlow.x * 0.35 * u;
  #endif
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vPos = wp.xyz;
  vNor = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
  ${VERT_END}
}`;
const LIT_FRAG = /* glsl */`
${FRAG_COMMON}
varying vec3 vPos;
varying vec3 vNor;
uniform vec3 uColor;
void main() {
  vec3 N = normalize(vNor);
  #ifdef FLOW
    N = normalize(cross(dFdx(vPos), dFdy(vPos)));
    if (dot(N, cameraPosition - vPos) < 0.0) N = -N;
    N = normalize(N + vec3(0.0, 0.35, 0.0));
  #endif
  float vis = cloudShadow(vPos) * shadowPCF(uNearShadow, uNearShadowMat, vPos + N * 0.07, 0.006, 1.0 / 1024.0);
  vec3 col = lotrShade(uColor, N, 0.6 + 0.4 * smoothstep(-0.6, 0.5, N.y), vis);
  col += uColor * uSunCol * 0.05;
  col = applyFog(col, cameraPosition, vPos);
  gl_FragColor = vec4(col, 1.0);
  ${FRAG_END}
}`;

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const win = (t, a, b) => sm((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
/** 确定性的"随机数"：整数 → [0, 1) */
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** 从 0 起、在 tp 秒到峰值 1、再衰减的冲击形状（落地的下沉、头的点动） */
const kick = (dt, tp) => (dt <= 0 ? 0 : (dt / tp) * Math.exp(1 - dt / tp));

// ---------------------------------------------------------------- 惯性：二阶欠阻尼系统的闭式响应（无状态）
// 站立时身体的每个自由度 = 若干"原因"（卸重、抬蹄、落蹄、蹄位改变）各自的斜坡输入，经过质量-弹簧-阻尼系统后的响应之和。
// 斜坡输入（τ<0 为 0，0..dur 线性升到 1，之后保持 1）的响应 = (S(τ) − S(τ − dur)) / dur，S 是二阶系统单位斜坡响应：
//   S(τ) = τ − 2ζ/ω + e^{−ζωτ}/ω · (2ζ cos ω_d τ + (2ζ² − 1)/√(1−ζ²) · sin ω_d τ)
// 起步有滞后（加速度有限），过冲一点再衰减；固有频率 f、阻尼比 ζ 见 SYS。
const sys = (f, z) => { const w = TAU * f, q = Math.sqrt(1 - z * z); return { w, z, wd: w * q, c: (2 * z * z - 1) / q }; };
const SYS = {
  lat: sys(1.2, 0.5),     // 左右、偏航、侧倾：五百公斤的身体架在四条腿上，约 1.2 赫兹，过冲约 16%
  lon: sys(1.0, 0.55),    // 前后
  ver: sys(2.2, 0.42),    // 上下、俯仰
  head: sys(0.75, 0.32),  // 长脖子上的头：更慢、过冲更多
  man: sys(0.95, 0.4),    // 骑手上身
  tail: sys(0.6, 0.25),   // 尾巴、斗篷
  land: sys(1.5, 0.6),    // 扬蹄后前蹄落地：前躯被腿吸收，回弹小而慢
};
function rampS(tau, S) { if (tau <= 0) return 0; const e = Math.exp(-S.z * S.w * tau); return tau - 2 * S.z / S.w + e / S.w * (2 * S.z * Math.cos(S.wd * tau) + S.c * Math.sin(S.wd * tau)); }
/** 从 t0 开始、历时 dur 的斜坡输入（0 → 1）经过系统 S 的响应 */
const rampR = (tau, dur, S) => (rampS(tau, S) - rampS(tau - dur, S)) / dur;

// ---------------------------------------------------------------- 地面：与画出来的网格一致
// terrain.js 最细的两块网格（NEAR1：坡顶周围 540 米见方、0.9 米一格；NEARA：第一个镜头的路段、1.5 米一格）都是 heightAt(…, 2)
// 在格点上取值、按固定对角线切成三角形。这里复刻同样的插值，蹄底才能正好落在画出来的地面上。改 terrain.js 那两块要一起改这里。
const N1C = { x: HILL.x + RIDE_DIR.x * 60, z: HILL.z + RIDE_DIR.z * 60 };
const GRIDS = [
  { x0: N1C.x - 270, z0: N1C.z - 270, x1: N1C.x + 270, z1: N1C.z + 270, step: 0.9 },
  { x0: 470, z0: -2440, x1: 1010, z1: -1790, step: 1.5 },
].map((g, id) => ({ ...g, id, nx: Math.round((g.x1 - g.x0) / g.step) + 1, nz: Math.round((g.z1 - g.z0) / g.step) + 1 }));
const vcache = new Map();
function gridH(g, i, j) {
  const key = g.id * 1e7 + j * 2000 + i;
  let h = vcache.get(key);
  if (h === undefined) {
    if (vcache.size > 4000) vcache.clear();
    h = Math.fround(heightAt(g.x0 + i * g.step, g.z0 + j * g.step, 2)); vcache.set(key, h);
  }
  return h;
}
function groundAt(x, z) {
  for (const g of GRIDS) {
    const fx = (x - g.x0) / g.step, fz = (z - g.z0) / g.step;
    if (!(fx >= 0 && fz >= 0 && fx < g.nx - 1 && fz < g.nz - 1)) continue;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j;
    const a = gridH(g, i, j), b = gridH(g, i + 1, j), c = gridH(g, i, j + 1), e = gridH(g, i + 1, j + 1);
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v);
  }
  return heightAt(x, z, 1);
}

// ---------------------------------------------------------------- 马的尺寸（米）。身体组的原点在躯干重心，站立时离地 BODY_Y
const BODY_Y = 1.25;
const FORE = { sc: 0.40, L: [0.34, 0.40, 0.27, 0.12], hoof: 0.085, sigma0: 0.55 };
const HIND = { L: [0.40, 0.43, 0.34, 0.12], hoof: 0.085 };
// 腿根（相对重心）：前腿是肩胛骨的上端，后腿是髋关节
const LEG_ROOT = [[-0.60, -0.06, -0.15], [-0.60, -0.06, 0.15], [0.36, 0.24, -0.12], [0.36, 0.24, 0.12]];
// 站立时蹄的位置（相对重心，x 前后、z 左右）；奔跑时蹄扫过的中心与左右间距
const STAND = [[-0.58, -0.17], [-0.58, 0.17], [0.56, -0.16], [0.56, 0.16]];
const RUN = [[-0.62, -0.15], [-0.62, 0.15], [0.42, -0.13], [0.42, 0.13]];
// 勒马时两只后蹄最后踩定的位置（相对 S_HALT，踩在身体下面）、前蹄放下来的位置
const HALT_PLANT = [[-0.62, -0.17], [-0.58, 0.17], [0.50, -0.15], [0.53, 0.15]];
const FORE_DOWN = [null, null, 0.55, 0.78];    // 前蹄在 T.HALT 之后多少秒落地
const PEAK = 0.40;                              // 半立时躯干仰起的角度（弧度，约 23 度）

/** 平面两段 IK：根在原点，第一段长 L1、第二段长 L2，目标 (tx, ty)。bend = +1 关节在前（后腿的膝），-1 关节在后（前腿的肘）。
 *  角度 θ 的含义：骨从根部指向 (sin θ, -cos θ)。返回两段的绝对角度，以及没够着的距离。 */
function ik2(L1, L2, tx, ty, bend) {
  const d = Math.hypot(tx, ty), dc = clamp(d, Math.abs(L1 - L2) + 1e-4, (L1 + L2) * 0.9995);
  const psi = Math.atan2(tx, -ty), a = Math.acos(clamp((L1 * L1 + dc * dc - L2 * L2) / (2 * L1 * dc), -1, 1));
  const th1 = psi + bend * a, jx = L1 * Math.sin(th1), jy = -L1 * Math.cos(th1);
  const ex = Math.sin(psi) * dc, ey = -Math.cos(psi) * dc;
  return { th1, th2: Math.atan2(ex - jx, -(ey - jy)), miss: d - dc };
}
/** 下段链（第 2、3、4 段，相对转角 r3、r4）合成的虚拟骨：长度与相对第 2 段的方向角 */
function chain(L, r3, r4) {
  const x = L[2] * Math.sin(r3) + L[3] * Math.sin(r3 + r4), y = -L[1] - L[2] * Math.cos(r3) - L[3] * Math.cos(r3 + r4);
  return { len: Math.hypot(x, y), gamma: Math.atan2(x, -y) };
}

export class Rider {
  /**
   * shared：远景的公共 uniform（glsl.js 的 makeShared）。opts（可选，缺省时与原来完全一样）：
   *   material({ color, flow, side, uniforms }) → 材质。缺省是远景那套自写光照的 ShaderMaterial；
   *     街道里传入基于 MeshStandardMaterial 的版本（见 street/horse.js）。返回的材质必须带 .uniforms.uFlow（飘动参数）。
   */
  constructor(shared, opts = {}) {
    this.shared = shared;
    this.matFactory = opts.material || null;
    this._route = null;
    const root = this.root = new THREE.Group(); root.name = 'rider'; root.rotation.order = 'YZX';
    const body = this.body = new THREE.Group(); body.rotation.order = 'YZX'; root.add(body);
    const WHITE = [0.33, 0.325, 0.31], MANE = [0.40, 0.40, 0.39], HOOF = [0.08, 0.07, 0.06], ROBE = [0.38, 0.38, 0.37], CLOAK = [0.43, 0.43, 0.42], SKIN = [0.34, 0.25, 0.20];
    const LEATHER = [0.10, 0.075, 0.06], DARK = [0.05, 0.045, 0.04];
    const cyl = (r1, r2, h, n = 8) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); g.translate(0, -h / 2, 0); return g; };   // 从原点沿 -y 伸出
    const S = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);

    // ---- 马的躯干（相对重心）
    this.barrel = this.add(body, new THREE.CapsuleGeometry(0.33, 0.92, 6, 14), WHITE, [-0.02, 0.02, 0], [0, 0, -Math.PI / 2], [1, 1, 0.86]);
    this.chest = this.add(body, S(0.40, 14, 10), WHITE, [0.50, 0.05, 0], null, [1.0, 1.04, 0.82]);
    this.add(body, S(0.23), WHITE, [0.76, -0.10, 0], null, [0.85, 1.15, 1.05]);            // 前胸
    for (const s of [-1, 1]) this.add(body, S(0.31, 14, 10), WHITE, [-0.56, 0.09, s * 0.10], null, [1.25, 0.95, 0.70]);   // 臀（左右两瓣）
    this.add(body, S(0.22), WHITE, [-0.62, 0.22, 0], null, [1.5, 0.75, 0.9]);              // 尻
    this.add(body, S(0.17), WHITE, [0.34, 0.29, 0], null, [1.7, 0.75, 0.62]);               // 鬐甲
    this.add(body, S(0.20), WHITE, [-0.30, 0.25, 0], null, [1.9, 0.55, 1.0]);              // 腰背
    for (const s of [-1, 1]) {
      this.add(body, S(0.23), WHITE, [-0.60, -0.06, s * 0.15], null, [1.05, 1.2, 0.72]);    // 大腿肌肉
      this.add(body, S(0.19), WHITE, [0.52, -0.08, s * 0.17], null, [1.1, 1.35, 0.6]);     // 肩
    }

    // ---- 颈（两节）与头
    const neck = this.neck = new THREE.Group(); neck.position.set(0.62, 0.18, 0); body.add(neck);
    const n1 = new THREE.CylinderGeometry(0.19, 0.25, 0.52, 12); n1.translate(0, 0.26, 0);
    this.add(neck, n1, WHITE, [0, 0, 0], null, [1, 1, 0.66]);
    const neck2 = this.neck2 = new THREE.Group(); neck2.position.set(0, 0.48, 0); neck.add(neck2);
    const n2 = new THREE.CylinderGeometry(0.13, 0.19, 0.46, 12); n2.translate(0, 0.23, 0);
    this.add(neck2, n2, WHITE, [0, 0, 0], null, [1, 1, 0.62]);
    this.add(neck2, S(0.15), WHITE, [0.0, 0.0, 0], null, [1.25, 0.9, 0.78]);               // 两节之间的过渡
    // 鬃毛：沿颈的后上沿一串薄片
    this.mane = [];
    for (let i = 0; i < 6; i++) {
      const grp = i < 3 ? neck : neck2, y = (i % 3) * 0.16 + 0.06, r = i < 3 ? 0.20 - i * 0.012 : 0.15 - (i - 3) * 0.01;
      const mg = new THREE.BoxGeometry(0.07, 0.20, 0.035); mg.translate(-0.02, 0, 0);
      const mm = this.add(grp, mg, MANE, [-r * 0.9, y + 0.07, (i % 2 ? 0.025 : -0.02)], [0.15 * (i % 2 ? 1 : -1), 0, 0.12]);
      this.mane.push({ mesh: mm, rx: mm.rotation.x, rz: mm.rotation.z });
    }
    const head = this.head = new THREE.Group(); head.position.set(0, 0.46, 0); neck2.add(head);
    // 头：+y 指向口鼻，-x 是额头一侧（上），+x 是下颌一侧
    this.add(head, S(0.13), WHITE, [0.02, 0.05, 0], null, [1.0, 1.05, 0.72]);              // 头顶与腮
    this.add(head, S(0.12), WHITE, [0.07, 0.13, 0], null, [0.9, 1.4, 0.62]);               // 下颌
    const hg = new THREE.CylinderGeometry(0.075, 0.115, 0.46, 10); hg.translate(0, 0.30, 0);
    this.add(head, hg, WHITE, [0, 0, 0], null, [1, 1, 0.80]);
    this.add(head, S(0.085), WHITE, [0.01, 0.53, 0], null, [1.05, 0.85, 0.88]);            // 口鼻
    for (const s of [-1, 1]) this.add(head, S(0.022, 6, 5), DARK, [-0.03, 0.18, s * 0.083]); // 眼
    this.ears = [];
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); ear.position.set(-0.10, 0.04, s * 0.055); head.add(ear);
      const eg = new THREE.ConeGeometry(0.034, 0.15, 6); eg.translate(0, 0.075, 0);
      this.add(ear, eg, WHITE, null, null, [1, 1, 0.6]);
      this.ears.push(ear);
    }
    const fl = new THREE.BoxGeometry(0.03, 0.13, 0.08); fl.translate(0, -0.065, 0);
    this.add(head, fl, MANE, [-0.12, 0.10, 0], [0, 0, 0.5]);                                  // 额发
    // 笼头：鼻革、颊带、项革（细皮带），衔铁两侧的环接缰绳
    const nb = new THREE.TorusGeometry(0.088, 0.009, 4, 16); nb.rotateX(Math.PI / 2);
    this.add(head, nb, LEATHER, [0.005, 0.40, 0], null, [1.0, 1, 0.92]);
    const hp = new THREE.TorusGeometry(0.115, 0.009, 4, 16); hp.rotateX(Math.PI / 2);
    this.add(head, hp, LEATHER, [0.0, 0.05, 0], [0, 0, 0.25], [1.0, 1, 0.72]);
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(-0.02, 0.07, s * 0.085), b = new THREE.Vector3(0.05, 0.45, s * 0.07);
      const st = this.add(head, new THREE.CylinderGeometry(0.008, 0.008, 1, 4), LEATHER);
      st.position.copy(a).add(b).multiplyScalar(0.5); st.scale.set(1, a.distanceTo(b), 1);
      st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    this.bits = [-1, 1].map((s) => { const o = new THREE.Object3D(); o.position.set(0.055, 0.46, s * 0.08); head.add(o); return o; });

    // ---- 尾：尾根一小段，接一条随风飘的带子
    const tail = this.tail = new THREE.Group(); tail.position.set(-0.96, 0.24, 0); body.add(tail);
    const dock = cyl(0.065, 0.045, 0.26, 8); dock.rotateZ(-Math.PI / 2 - 0.0);
    this.add(tail, dock, WHITE, null, null, [1, 1, 0.9]);
    // 尾毛：三条错开的带子，根部窄、末端散开
    this.flows = [];
    for (let k = -1; k <= 1; k++) {
      const len = 0.95 - 0.08 * Math.abs(k), tg = new THREE.PlaneGeometry(len, 0.13, 10, 2); tg.rotateX(-Math.PI / 2); tg.translate(len / 2, 0, 0);
      const p = tg.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / len; p.setZ(i, p.getZ(i) * (0.55 + 0.7 * u) + k * 0.035 * u); }
      const m = this.add(tail, tg, MANE, [-0.20, 0.0, k * 0.015], [k * 0.35, Math.PI + k * 0.06, 0], null, [0.10, 7.0, 16.0, 0.22]);
      this.flows.push({ mesh: m, amp: 0.10 - 0.015 * Math.abs(k), speed: 16.0 + 2 * k, droop: 0.20, fall: 0.18 });
    }

    // ---- 四条腿：顺序与 LEG_PHASE 一致（左后、右后、左前、右前）
    this.legs = [];
    for (let i = 0; i < 4; i++) {
      const hind = i < 2, D = hind ? HIND : FORE, L = D.L;
      const top = new THREE.Group(); top.position.set(...LEG_ROOT[i]); body.add(top);   // 绕 x 轴外展
      let base = top, scap = null;
      if (!hind) {
        scap = new THREE.Group(); top.add(scap);
        this.add(scap, cyl(0.07, 0.10, FORE.sc, 8), WHITE, null, null, [1.5, 1, 0.55]);
        base = new THREE.Group(); base.position.set(0, -FORE.sc, 0); scap.add(base);
      }
      const seg = [];
      let parent = base;
      for (let k = 0; k < 4; k++) {
        const g = new THREE.Group(); if (k > 0) g.position.set(0, -L[k - 1], 0); parent.add(g); seg.push(g); parent = g;
      }
      if (hind) {
        this.add(seg[0], new THREE.CapsuleGeometry(0.12, 0.26, 4, 10), WHITE, [0.02, -0.21, 0], null, [1.15, 1, 0.8]);   // 大腿
        this.add(seg[1], cyl(0.10, 0.055, L[1], 9), WHITE, [0, 0, 0], null, [1.25, 1, 0.75]);                           // 小腿
        this.add(seg[1], S(0.085), WHITE, [-0.02, -0.12, 0], null, [1.0, 1.5, 0.75]);                                   // 小腿肌
        this.add(seg[2], S(0.058, 8, 6), WHITE, [-0.01, 0, 0], null, [1.25, 1, 0.8]);                                   // 飞节
        const pt = new THREE.ConeGeometry(0.03, 0.08, 6); pt.rotateZ(Math.PI / 2);
        this.add(seg[2], pt, WHITE, [-0.065, 0.02, 0]);                                                              // 飞节后突
        this.add(seg[2], cyl(0.045, 0.04, L[2], 7), WHITE, null, null, [1.2, 1, 0.8]);                                  // 管骨
      } else {
        this.add(seg[0], new THREE.CapsuleGeometry(0.095, 0.2, 4, 10), WHITE, [0, -0.17, 0], null, [1.1, 1, 0.8]);      // 上臂
        this.add(seg[1], cyl(0.085, 0.05, L[1], 9), WHITE, null, null, [1.15, 1, 0.82]);                                // 前臂
        this.add(seg[2], S(0.052, 8, 6), WHITE, null, null, [1.1, 1.2, 0.85]);                                          // 腕（"膝"）
        this.add(seg[2], cyl(0.04, 0.038, L[2], 7), WHITE, null, null, [1.15, 1, 0.8]);                                 // 管骨
      }
      this.add(seg[3], S(0.048, 8, 6), WHITE, null, null, [1.1, 1.1, 0.85]);                                            // 球节
      this.add(seg[3], cyl(0.036, 0.042, L[3], 7), WHITE);                                                             // 系部
      const hoof = new THREE.Group(); hoof.position.set(0, -L[3], 0); seg[3].add(hoof);
      this.add(hoof, cyl(0.046, 0.058, D.hoof, 9), HOOF, [0.008, 0, 0]);
      const sole = new THREE.Object3D(); sole.position.set(0, -D.hoof, 0); hoof.add(sole);
      this.legs.push({ hind, top, scap, seg, hoof, sole, L, hoofH: D.hoof, root: new THREE.Vector3(...LEG_ROOT[i]), up: hind ? 0.12 : 0.13, miss: 0, planted: 0 });
    }
    this.phase = LEG_PHASE.slice();

    // ---- 骑手
    const man = this.man = new THREE.Group(); man.position.set(-0.04, 0.37, 0); man.rotation.order = 'YXZ'; body.add(man);
    this.add(man, new THREE.CapsuleGeometry(0.20, 0.40, 5, 10), ROBE, [0, 0.36, 0], null, [0.85, 1, 1.05]);
    const mhead = this.mhead = new THREE.Group(); mhead.position.set(0.02, 0.70, 0); man.add(mhead);
    this.add(mhead, S(0.115, 10, 8), SKIN, [0.03, 0.10, 0]);
    this.add(mhead, S(0.135, 10, 8), MANE, [-0.05, 0.06, 0], null, [1.0, 1.35, 1.05]);   // 白发
    const bd = new THREE.ConeGeometry(0.07, 0.26, 7); bd.rotateZ(Math.PI); this.add(mhead, bd, MANE, [0.10, -0.02, 0], [0, 0, 0.35]);   // 胡子
    // 手臂：上臂 + 前臂（袖子）+ 手，按手的目标位置解 IK
    this.arms = [-1, 1].map((s) => {
      const up = new THREE.Group(); up.position.set(0.04, 0.60, s * 0.21); man.add(up);
      this.add(up, cyl(0.06, 0.05, 0.29, 7), ROBE);
      const lo = new THREE.Group(); lo.position.set(0, -0.29, 0); up.add(lo);
      this.add(lo, cyl(0.055, 0.065, 0.26, 7), ROBE);
      this.add(lo, S(0.042, 7, 6), SKIN, [0, -0.29, 0]);
      const hand = new THREE.Object3D(); hand.position.set(0, -0.29, 0); lo.add(hand);
      return { s, up, lo, hand, sh: new THREE.Vector3(0.04, 0.60, s * 0.21) };
    });
    // 腿：大腿 + 小腿，挂在马身上
    this.mlegs = [-1, 1].map((s) => {
      const th = new THREE.Group(); th.position.set(-0.04, 0.39, s * 0.24); body.add(th);
      this.add(th, cyl(0.09, 0.07, 0.48, 6), ROBE);
      const sh = new THREE.Group(); sh.position.set(0, -0.48, 0); th.add(sh);
      this.add(sh, cyl(0.065, 0.05, 0.44, 6), ROBE);
      this.add(sh, new THREE.BoxGeometry(0.17, 0.06, 0.08), DARK, [0.04, -0.46, 0]);
      return { s, th, sh };
    });
    // 斗篷：钉在肩上，向后飘
    const cg = new THREE.PlaneGeometry(1.7, 1.0, 16, 8); cg.rotateX(-Math.PI / 2); cg.translate(0.85, 0, 0);
    {
      // 肩部窄、下摆宽，中间拱起一点，披在背上而不是一块平板
      const p = cg.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 1.7, z = p.getZ(i); p.setZ(i, z * (0.42 + 0.75 * u)); p.setY(i, -Math.abs(z) * 0.55 * (1 - 0.5 * u) + 0.10 * Math.sin(u * 3.0)); }
      cg.computeVertexNormals();
    }
    const cloak = this.cloak = this.add(man, cg, CLOAK, [-0.14, 0.64, 0], [0, Math.PI, 0], null, [0.13, 5.0, 12.0, 0.30]);
    cloak.rotation.z = -0.62;
    this.flows.push({ mesh: cloak, amp: 0.13, speed: 12.0, droop: 0.30, fall: 0.30 });
    // 手杖：握在右手里
    this.staff = this.add(man, new THREE.CylinderGeometry(0.016, 0.02, 1.9, 5), [0.85, 0.84, 0.80], [0.42, 0.42, 0.26], [0.2, 0, -0.9]);
    this.staffAxis = new THREE.Vector3(0, 1, 0).applyEuler(this.staff.rotation);

    // ---- 缰绳：两根，各 8 小段，从衔铁环连到手；绷紧时是直线，松时下垂
    this.reins = [0, 1].map(() => Array.from({ length: 8 }, () => this.add(root, new THREE.CylinderGeometry(0.011, 0.011, 1, 5), LEATHER)));

    root.traverse((o) => { if (o.isMesh) { o.layers.enable(RIDER_LAYER); o.frustumCulled = false; } });

    // 工作用的临时对象
    this._m = new THREE.Matrix4(); this._mi = new THREE.Matrix4(); this._bi = new THREE.Matrix4();
    this._v = new THREE.Vector3(); this._w = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion();
    this._e = new THREE.Euler(0, 0, 0, 'YZX');
    this.plan = null;
  }

  add(parent, geo, color, pos = null, rot = null, scale = null, flow = null) {
    const mat = this.matFactory ? this.matFactory({ color, flow, side: flow ? THREE.DoubleSide : THREE.FrontSide, uniforms: { uFlow: { value: new THREE.Vector4(...(flow || [0, 0, 0, 0])) } } }) : new THREE.ShaderMaterial({
      uniforms: withShared(this.shared, { uColor: { value: new THREE.Vector3(...color) }, uFlow: { value: new THREE.Vector4(...(flow || [0, 0, 0, 0])) } }),
      vertexShader: LIT_VERT, fragmentShader: LIT_FRAG, defines: flow ? { FLOW: 1 } : {}, side: flow ? THREE.DoubleSide : THREE.FrontSide,
    });
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    parent.add(m); return m;
  }

  // ================================================================ 编排（只算一次的确定性数据）
  /** 勒马与站立的时间表。全部由 T.SLOW、T.HALT 和 GAIT 推出来，与播放历史无关。 */
  getPlan() {
    if (this.plan) return this.plan;
    const tH = T.HALT, K = GAIT.K;
    const lastTd = LEG_PHASE.map((ph) => Math.floor(GAIT.phiEnd + ph + 1e-6) - ph);   // 每条腿最后一次按步态落地的相位
    const tLH = gaitTime(lastTd[0]), tHP = GAIT.tHP;
    const lift = lastTd.map((td) => gaitTime(td + DUTY));                                // 前蹄最后一次离地的时刻
    const land = FORE_DOWN.map((d) => (d === null ? null : tH + d));
    const plant0 = HALT_PLANT.map(([x, c]) => ({ a: S_HALT + x, c }));
    // 站立时的踏步：刚被勒住的马重心还没找稳，隔一会儿就倒一下脚（一次只动一只，其余三只钉住）。
    // 每一步：先用约 0.5 秒把重量从那只腿上移开 → 较快地抬蹄、挪 3–10 厘米（约 0.4 秒）→ 踩实（小的冲击下沉）→ 身体慢慢回正。
    // "想站的位置"（wander）在停住点周围慢慢变，每一步把蹄放到这个位置下的标准站姿上，于是重心是一次次转移过去的。
    const steps = [[], [], [], []], pos = plant0.map((p) => ({ ...p }));
    const agit = (t) => 0.8 + 0.2 * Math.exp(-Math.max(0, t - tH - 1) / 4);
    const wander = (t) => {
      const u = t - tH;
      return {
        x: 0.05 * Math.sin(TAU * 0.071 * u + 1.0) + 0.025 * Math.sin(TAU * 0.19 * u + 2.2),
        z: 0.06 * Math.sin(TAU * 0.057 * u + 2.0) + 0.03 * Math.sin(TAU * 0.16 * u + 0.4),
        yaw: 0.025 * Math.sin(TAU * 0.046 * u + 0.5) + 0.012 * Math.sin(TAU * 0.13 * u + 1.7),
      };
    };
    const target = (i, t) => {
      const W = wander(t), cs = Math.cos(W.yaw), sn = Math.sin(W.yaw), [x0, z0] = STAND[i];
      return { a: S_HALT + W.x + x0 * cs + z0 * sn, c: W.z - x0 * sn + z0 * cs };
    };
    const ev = [];   // 身体的"原因"：{t, dur, x, z, y, yaw, roll, pitch}（斜坡输入的幅度）
    let t = tH + 1.25, last = 2, prev = 3, n = 0; const lastT = [tH, tH + 0.1, tH + 0.6, tH + 0.8];
    while (t < tH + 16) {
      const A = agit(t), d = 0.38 + 0.08 * hash(n * 3 + 1);
      let best = -1, bs = -1;
      for (let i = 0; i < 4; i++) {
        if (i === last || i === prev) continue;
        const g = target(i, t + d), dd = Math.hypot(pos[i].a - g.a, pos[i].c - g.c);
        const sc = dd * 2 + hash(n * 7 + i) * 0.15 + 1.0 * (t - lastT[i]) + (i < 2 ? 0.05 : 0);   // 四条腿轮着来：越久没动越优先
        if (sc > bs) { bs = sc; best = i; }
      }
      const i = best, g = target(i, t + d), side = i % 2 ? 1 : -1, hind = i < 2;
      let ta = g.a + (hash(n * 5 + 2) - 0.5) * 0.04, tc = g.c + (hash(n * 5 + 3) - 0.5) * 0.025;
      const paw = !hind && hash(n * 13 + 9) > 0.9;           // 偶尔前蹄刨一下：抬高、往前一伸、落回附近
      if (paw) { ta = pos[i].a + 0.03; tc = pos[i].c; }
      const dd = Math.hypot(ta - pos[i].a, tc - pos[i].c);
      if (!paw && dd < 0.03) { const k = 0.03 / Math.max(dd, 1e-3); ta = pos[i].a + (ta - pos[i].a) * k; tc = pos[i].c + (tc - pos[i].c) * k; if (dd < 1e-3) ta = pos[i].a + 0.03 * (hash(n) > 0.5 ? 1 : -1); }
      if (dd > 0.10) { const k = 0.10 / dd; ta = pos[i].a + (ta - pos[i].a) * k; tc = pos[i].c + (tc - pos[i].c) * k; }
      const dur = paw ? d + 0.15 : d, t1 = t + dur;
      const h = paw ? 0.09 : (hind ? 0.035 : 0.045) + 0.015 * hash(n * 5 + 4);
      steps[i].push({ t0: t, t1, from: { ...pos[i] }, to: { a: ta, c: tc }, lift: h, paw });
      // 身体的原因：
      const wsh = 0.6 + 0.4 * A, pre = 0.5;
      // 1) 抬蹄前把重量移开（重心横移离开那只腿、身体扭一下），踩实后放回来
      const W = { x: (hind ? 0.018 : -0.022) * wsh, z: -side * 0.022 * wsh, yaw: (hind ? -side * 0.022 : side * 0.014) * wsh, roll: 0, y: 0, pitch: 0 };
      ev.push({ t: t - pre, dur: pre, sys: 'lat', ...W });
      ev.push({ t: t1 + 0.02, dur: 0.45, sys: 'lat', x: -W.x, z: -W.z, yaw: -W.yaw, roll: 0, y: 0, pitch: 0 });
      // 2) 抬蹄：后腿那一侧臀部下沉、后躯低一点；前腿那一侧肩下沉。落蹄时恢复
      const D = hind ? { roll: side * 0.022, y: -0.010, pitch: 0.016 } : { roll: side * 0.010, y: -0.006, pitch: -0.012 };
      ev.push({ t: t - 0.12, dur: 0.25, sys: 'ver', x: 0, z: 0, yaw: 0, ...D });
      ev.push({ t: t1 - 0.04, dur: 0.12, sys: 'ver', x: 0, z: 0, yaw: 0, roll: -D.roll, y: -D.y, pitch: -D.pitch });
      // 3) 踩实：一个短促的下沉冲击（脉冲 = 两个反向的斜坡）
      const imp = hind ? { y: -0.010, pitch: 0.008, roll: side * 0.008 } : { y: -0.008, pitch: -0.008, roll: side * 0.005 };
      ev.push({ t: t1, dur: 0.05, sys: 'ver', x: 0, z: 0, yaw: 0, ...imp });
      ev.push({ t: t1 + 0.09, dur: 0.05, sys: 'ver', x: 0, z: 0, yaw: 0, y: -imp.y, pitch: -imp.pitch, roll: -imp.roll });
      // 4) 蹄位变了，支撑面的中点跟着变：身体在蹄挪动的过程中慢慢移过去
      const da = ta - pos[i].a, dc = tc - pos[i].c;
      ev.push({ t, dur: dur + 0.2, sys: 'lat', x: 0, z: dc / 4, yaw: (hind ? -1 : 1) * dc / 2 / 1.15, roll: 0, y: 0, pitch: 0 });
      ev.push({ t, dur: dur + 0.2, sys: 'lon', x: da / 4, z: 0, yaw: 0, roll: 0, y: 0, pitch: 0 });
      pos[i] = { a: ta, c: tc }; prev = last; last = i; lastT[i] = t; n++;
      // 步与步之间平均约 1.2 秒，不规则；间隔里身体还在余波里晃、在喘气
      const r = hash(n * 11 + 5);
      t = t1 + (r < 0.2 ? 0.45 : r < 0.85 ? 0.6 + 0.4 * hash(n * 17 + 3) : 1.1 + 0.3 * hash(n * 19 + 1)) / A;
    }
    // 站立开始时（前蹄刚落地）蹄的中点 → 身体的初始位置
    const base = (() => {
      const nx = (STAND[0][0] + STAND[2][0]) / 2;
      const cx = plant0.reduce((a, p) => a + p.a - S_HALT, 0) / 4, cz = plant0.reduce((a, p) => a + p.c, 0) / 4;
      return { x: cx - nx, z: cz, yaw: ((plant0[2].c + plant0[3].c) - (plant0[0].c + plant0[1].c)) / 2 / 1.15 };
    })();
    // 甩头、耳朵、尾巴的事件：时间格子 + 哈希
    const tosses = [tH + 1.9, tH + 4.3, tH + 7.4, tH + 11.1].map((x, k) => ({ t: x, amp: [0.75, 0.55, 0.45, 0.4][k], dir: k % 2 ? 1 : -1 }));
    const swishes = [], ears = [];
    for (let k = 0, x = tH + 0.9; x < tH + 16; k++) { swishes.push({ t: x, dir: hash(k + 40) > 0.5 ? 1 : -1, amp: 0.5 + 0.4 * hash(k + 41) }); x += 1.1 + 2.6 * hash(k + 42) + 0.12 * (x - tH); }
    for (let k = 0, x = tH + 0.4; x < tH + 16; k++) { ears.push({ t: x, side: k % 2 ? 1 : -1, both: hash(k + 60) > 0.6, amp: 0.4 + 0.5 * hash(k + 61) }); x += 0.6 + 1.6 * hash(k + 62); }
    this.plan = { tH, K, lastTd, tLH, tHP, sHold: ride(tLH).s, lift, land, plant0, steps, agit, wander, ev, base, tosses, swishes, ears };
    return this.plan;
  }

  // ================================================================ 每条腿：蹄的目标（路线坐标 a 里程, c 横向）
  /** 按步态第 td 次落地时蹄踩的位置（路线坐标）。 */
  gaitPlant(i, td) {
    const P = this.getPlan();
    if (i < 2 && Math.abs(td - P.lastTd[i]) < 1e-6) return { ...P.plant0[i], w: 0 };
    const s1 = sAtGait(td), s2 = sAtGait(td + DUTY), half = (s2 - s1) / 2, lam = clamp(2 * half / (DUTY * STRIDE), 0, 1);
    const cx = mix(STAND[i][0], RUN[i][0], lam), cc = mix(STAND[i][1], RUN[i][1], lam);
    return { a: s1 + cx + half, c: cc, w: lam };
  }

  /**
   * 第 t 秒腿 i 的蹄该在哪：返回 {kind, a, c}（落在路线坐标上，'plant'）或 {kind:'swing', A, B, v, lift, ...}，
   * 或者 'body'（前身扬起时蹄跟着身体，位置在身体坐标里给出，见 pose）。
   */
  legPlan(i, t, r) {
    const P = this.getPlan(), hind = i < 2, ph = LEG_PHASE[i];
    // 站立段：踏步事件
    if (hind ? t >= P.tHP : t >= P.land[i]) {
      const ev = P.steps[i];
      let cur = hind ? P.plant0[i] : P.plant0[i];
      for (const e of ev) {
        if (t < e.t0) break;
        if (t < e.t1) return { kind: 'swing', A: e.from, B: e.to, v: (t - e.t0) / (e.t1 - e.t0), lift: e.lift, lam: 0, step: true };
        cur = e.to;
      }
      return { kind: 'plant', a: cur.a, c: cur.c };
    }
    // 前蹄：最后一次离地之后，收起、刨、放下
    if (!hind && t >= P.lift[i]) return { kind: 'rear' };
    // 步态段
    const phi = r.gait, k = Math.floor(phi + ph + 1e-9), td = k - ph, u = phi - td;
    if (u < DUTY) { const p = this.gaitPlant(i, td); return { kind: 'plant', a: p.a, c: p.c, u: u / DUTY, lam: p.w }; }
    const A = this.gaitPlant(i, td), B = this.gaitPlant(i, td + 1);
    return { kind: 'swing', A, B, v: (u - DUTY) / (1 - DUTY), lam: Math.max(A.w, 0.25) };
  }

  /** 路线坐标 → 根坐标（root 的局部坐标），y 取画出来的地面 */
  toRoot(a, c, out) {
    if (this._route) { const R = this._route, q = R.point(a, c); return out.set(q.x, R.ground(q.x, q.z), q.z).applyMatrix4(this._mi); }
    const p = ridePoint(a + this._sOff, c);
    return out.set(p.x, groundAt(p.x, p.z), p.z).applyMatrix4(this._mi);
  }

  // ================================================================ 摆姿势
  /**
   * 摆到位：位置、朝向（yaw）、坡度（pitch，抬头为正）、奔跑循环的相位 0..1、奔跑程度 gallop、时间 t，
   * 以及 motion.js 的 ride(t) 返回的对象 r（里程、步态相位等）。
   */
  pose(x, y, z, yaw, pitch, phi, gallop = 1, t = 0, r = null) {
    if (!r) r = ride(t);
    this._route = null;
    const P = this.getPlan(), root = this.root, body = this.body, tS = T.SLOW, tH = T.HALT;
    root.position.set(x, y, z); root.rotation.set(0, yaw, pitch); root.updateMatrix();
    this._m.copy(root.matrix); this._mi.copy(this._m).invert();
    // main.js 用 ?ride= 把马摆到别处时，路线坐标跟着平移（腿的动作照旧）
    const sRoot = (x - RIDE_START.x) * RIDE_DIR.x + (z - RIDE_START.z) * RIDE_DIR.z;
    this._sOff = Math.abs(sRoot - r.s) > 0.5 ? sRoot - r.s : 0;
    const g = clamp(r.gallop, 0, 1), Phi = r.gait, w = Phi * TAU;

    // ---------------- 各段的权重
    const fadeG = 1 - win(t, P.tLH - 0.3, P.tHP);                 // 奔跑的起伏（后蹄踩定后消失）
    const kG = sm(clamp(g * 1.5, 0, 1)) * fadeG;
    const pull = win(t, tS, tS + 1.1) * (1 - win(t, tH + 0.9, tH + 2.4));   // 收缰
    const coll = win(t, tS + 0.2, tH - 0.5) * (1 - win(t, tH + 0.5, tH + 1.6)); // 马"收拢"：后躯下沉、头抬起、下巴内收
    const up = win(t, P.tLH - 0.08, tH + 0.02), down = win(t, tH + 0.14, tH + FORE_DOWN[2] + 0.08);
    const rear = up * (1 - down);                                              // 扬起的程度 0..1
    const stand = win(t, tH + 0.45, tH + 1.6);
    const A = P.agit(t);
    const dL1 = t - P.land[2], dL2 = t - P.land[3];
    // 前蹄落地：前躯下沉被腿吸收（脉冲经过 SYS.land），头颈晚一点点下去再抬起（SYS.head）
    const pulse = (dt, S) => rampR(dt, 0.06, S) - rampR(dt - 0.16, 0.06, S);
    const impact = 0.075 * pulse(dL1, SYS.land) + 0.055 * pulse(dL2, SYS.land);
    const nodS = 0.16 * pulse(dL1 - 0.04, SYS.head) + 0.11 * pulse(dL2 - 0.04, SYS.head);

    // ---------------- 腿的计划；站立时身体按蹄的位置找重心（standPose），并取 0.18 秒前的值给骑手、斗篷、尾巴做滞后
    const plans = [0, 1, 2, 3].map((i) => this.legPlan(i, t, r));
    const swayT = t - tH;
    let sp = null, spl = null;
    let spH = null, spM = null, spT = null;
    if (stand > 0) { sp = this.standPose(t); spH = this.standPose(t, SYS.head); spM = this.standPose(t, SYS.man); spT = this.standPose(t, SYS.tail); spl = spM; }

    // ---------------- 身体（根坐标里的重心位置与姿态）
    // 奔跑：腾空时最高，前蹄支撑时最低；后蹄支撑时抬头、前蹄支撑时低头
    let bx = 0, by = BODY_Y + kG * (0.05 * Math.cos(w - TAU * 0.86) - 0.08) - 0.07 * coll;
    let bpitch = kG * 0.05 * Math.cos(w - TAU * 0.12) + 0.06 * coll, broll = 0, byaw = 0, bz = 0;
    // 扬起：后蹄踩定后身体在世界里不再前移（根还在往前滑那最后十几厘米），绕后蹄上方一点转起来，后躯坐低
    bx = -(r.s - P.sHold) * win(t, P.tLH - 0.12, P.tHP + 0.1);
    {
      const q = rear * PEAK, hx = (HALT_PLANT[0][0] + HALT_PLANT[1][0]) / 2 + (S_HALT - r.s) + 0.32, hy = 0.78;
      const dx = bx - hx, dy = by - 0.04 * up - hy;
      bx = hx + dx * Math.cos(q) - dy * Math.sin(q); by = hy + dx * Math.sin(q) + dy * Math.cos(q);
      bpitch += q;
    }
    by -= impact;
    bpitch -= 0.5 * impact;
    // 站立
    if (stand > 0) {
      bx = mix(bx, sp.x, stand); by = mix(by, sp.y - impact, stand); bz = mix(bz, sp.z, stand);
      bpitch = mix(bpitch, sp.pitch - 0.5 * impact, stand);
      broll = mix(broll, sp.roll, stand);
      byaw = mix(byaw, sp.yaw, stand);
    }
    body.position.set(bx, by, bz); body.rotation.set(broll, byaw, bpitch); body.updateMatrix();
    this._bi.copy(body.matrix).invert();
    const upB = this._w.set(0, 1, 0).applyQuaternion(this._q.copy(body.quaternion).invert()).clone();   // 根的"上"在身体坐标里

    // ---------------- 腿
    for (let i = 0; i < 4; i++) this.solveLeg(i, plans[i], t, r, upB, rear, A);

    // ---------------- 颈、头
    const breathPh = this.breath(t, r);
    let n1 = -0.62 + kG * 0.08 * Math.cos(w - TAU * 0.55), n2 = -0.12 + kG * 0.05 * Math.cos(w - TAU * 0.7), hz = -1.38 + kG * 0.06 * Math.cos(w - TAU * 0.2);
    n1 = mix(n1, -0.36, coll); n2 = mix(n2, 0.06, coll); hz = mix(hz, -1.95, coll);
    // 扬起：脖子竖直、头抬高并甩
    const tossR = rear * Math.sin(TAU * 1.6 * (t - P.tLH)) * win(t, P.tLH, tH);
    n1 = mix(n1, -0.20, rear); n2 = mix(n2, 0.12, rear); hz = mix(hz, -1.62, rear);
    hz += 0.22 * tossR; n2 -= 0.08 * tossR;
    let ny = 0, nrx = 0, hrx = 0;
    // 落地点头
    const nod = nodS;
    n1 -= nod; hz -= 0.6 * nod;
    if (stand > 0) {
      const amp = 0.4 + 0.6 * A;
      let sn1 = -0.60 + amp * 0.05 * Math.sin(TAU * 0.11 * swayT + 1.0) + 0.02 * Math.sin(TAU * breathPh);
      let sn2 = -0.08 + amp * 0.04 * Math.sin(TAU * 0.17 * swayT + 2.0), shz = -1.40 + amp * 0.06 * Math.sin(TAU * 0.23 * swayT + 0.4);
      let sy = amp * (0.08 * Math.sin(TAU * 0.06 * swayT + 0.5) + 0.03 * Math.sin(TAU * 0.15 * swayT)), srx = 0, shx = 0;
      for (const e of P.tosses) {
        const d = t - e.t; if (d < -0.2 || d > 1.4) continue;
        const env = win(d, -0.15, 0.08) * (1 - win(d, 0.6, 1.3));
        sn1 += e.amp * (0.18 * kick(d, 0.14) - 0.12 * kick(d - 0.3, 0.2));   // 猛地抬头、再低下去
        shz += e.amp * 0.25 * kick(d, 0.12);
        srx += e.amp * env * 0.16 * Math.sin(TAU * 2.6 * d) * e.dir;          // 左右甩
        shx += e.amp * env * 0.22 * Math.sin(TAU * 2.6 * d - 0.6) * e.dir;
      }
      // 头颈的滞后：头比躯干慢（SYS.head），身体动了头还在原处，于是脖子相对身体反向弯一点、随后过冲
      sn1 += 4.0 * (spH.y - sp.y) - 1.5 * (spH.pitch - sp.pitch); sy += 1.6 * (spH.yaw - sp.yaw) + 2.5 * (spH.z - sp.z);
      n1 = mix(n1, sn1 - nod, stand); n2 = mix(n2, sn2, stand); hz = mix(hz, shz - 0.6 * nod, stand);
      ny = sy * stand; nrx = srx * stand; hrx = shx * stand;
    }
    this.neck.rotation.set(nrx * 0.5, ny * 0.6, n1);
    this.neck2.rotation.set(nrx, ny * 0.4, n2);
    this.head.rotation.set(hrx, 0, hz);
    // 耳朵：跑时向后贴，收缰时竖起，站着时来回转
    for (let s = 0; s < 2; s++) {
      const ear = this.ears[s], sd = s ? 1 : -1;
      let back = mix(0.55, 0.15, Math.max(coll, stand)), turn = 0;
      for (const e of P.ears) {
        const d = t - e.t; if (d < 0 || d > 1.2) continue;
        if (!e.both && (e.side > 0) !== (s > 0)) continue;
        const env = Math.sin(Math.PI * clamp(d / 1.2, 0, 1)) ** 2;
        turn += env * e.amp; back += env * e.amp * 0.4;
      }
      ear.rotation.set(sd * (0.18 + 0.1 * turn), sd * 0.6 * turn * stand, 1.25 + back);
    }
    // 尾巴：跑时向后飘，停下后垂下、左右甩
    let tz = mix(0.18, 1.22, Math.max(1 - g, stand)) - 0.3 * rear, ty = 0;
    if (stand > 0) {
      for (const e of P.swishes) {
        const d = t - e.t; if (d < 0 || d > 1.3) continue;
        ty += e.dir * e.amp * Math.sin(Math.PI * d / 1.3) * Math.sin(TAU * 0.8 * d + 0.3);
      }
      // 尾巴被身体的扭动和横移甩起来（滞后）
      ty += 0.06 * Math.sin(TAU * 0.13 * swayT) + 4.0 * (spT.yaw - sp.yaw) - 6.0 * (spT.z - sp.z);
    }
    this.tail.rotation.set(0, ty * stand, tz);
    // 喘气：胸腹起伏（跑时与步子同拍）
    const bAmp = mix(0.018, 0.012 + 0.03 * A, stand);
    const bs = 1 + bAmp * Math.sin(TAU * breathPh);
    this.barrel.scale.set(1 + bAmp * 0.6 * Math.sin(TAU * breathPh), bs, 0.86 * bs);
    this.chest.scale.set(1.0, 1.04 * (1 + 0.5 * (bs - 1)), 0.82 * (1 + 0.6 * (bs - 1)));

    // ---------------- 骑手
    const man = this.man;
    let lean = -0.36 + kG * 0.05 * Math.sin(w + 3.6);
    lean = mix(lean, 0.16, pull);
    lean -= 0.85 * rear * PEAK;                          // 马扬起时上身跟着前倾，在世界里仍略后仰
    lean += 0.6 * impact;
    let mroll = 0, myaw = 0;
    if (stand > 0) {
      // 骑手被动地跟着晃：上身滞后于马身的侧倾、横移和前后挪动
      const dz = sp.z - spl.z, dx = sp.x - spl.x;
      lean = mix(lean, -0.06 - 0.6 * sp.pitch - 0.5 * (sp.pitch - spl.pitch) - 0.9 * dx + 0.015 * Math.sin(TAU * 0.13 * swayT), stand * (1 - pull));
      mroll = stand * (-0.45 * sp.roll - 0.8 * (sp.roll - spl.roll) + 1.6 * dz);
      myaw = stand * (0.06 * Math.sin(TAU * 0.05 * swayT + 1) - 0.4 * sp.yaw);
    }
    man.rotation.set(mroll, myaw, lean);
    man.position.y = 0.37 + kG * 0.025 * Math.sin(w + 4.0);
    this.mhead.rotation.set(0, stand * 0.15 * Math.sin(TAU * 0.04 * swayT + 2), -0.25 * lean + 0.06 * rear);
    // 手：奔跑时在马肩上方，收缰时向后上方拉到腰前，站着时放松
    for (const arm of this.arms) {
      const s = arm.s;
      const hx = mix(mix(0.38, 0.12, pull), 0.30, stand * (1 - pull)), hy = mix(mix(0.12, 0.40, pull), 0.20, stand * (1 - pull)) + 0.05 * rear;
      const hz = s * mix(mix(0.11, 0.15, pull), 0.12, stand);
      // 站立时马转过去，骑手那一侧的手把缰绳收回来一点
      const take = sp ? stand * clamp(s * sp.yaw * 1.2 + 0.25 * Math.abs(sp.yaw), 0, 0.12) : 0;
      this.armIK(arm, this._v.set(hx + 0.02 * Math.sin(w) * kG - take, hy + 0.5 * take, hz));
    }
    // 腿：收缰时向前蹬
    const brace = Math.max(pull, rear);
    for (const l of this.mlegs) {
      l.th.rotation.set(-l.s * 0.24, 0, 0.52 + 0.14 * brace);
      l.sh.rotation.set(l.s * 0.05, 0, -0.80 + 0.40 * brace + kG * 0.08 * Math.sin(w + 1));
    }
    // 手杖跟着右手
    {
      const ra = this.arms[1];
      ra.up.updateMatrix(); ra.lo.updateMatrix(); ra.hand.updateMatrix();
      const hp = this._w.set(0, 0, 0).applyMatrix4(ra.hand.matrix).applyMatrix4(ra.lo.matrix).applyMatrix4(ra.up.matrix);
      this.staff.position.copy(hp).addScaledVector(this.staffAxis, 0.32);
    }
    // 斗篷：在世界里的下垂角 = 斗篷相对上身的角 + 上身的俯仰
    const worldLean = lean + bpitch;
    const hang = mix(0.62, 1.05, Math.max(1 - g, stand));
    this.cloak.rotation.z = -clamp(hang + worldLean * (1 - g) * 0.8, 0.3, 1.5);
    // 斗篷下摆随马身的横移、扭动滞后甩开
    this.cloak.rotation.x = sp ? stand * clamp(3.0 * (spT.z - sp.z) + 1.2 * (spT.yaw - sp.yaw) - 0.8 * (sp.roll - spT.roll), -0.25, 0.25) : 0;

    // ---------------- 蹄底放平、缰绳
    root.updateMatrixWorld(true);
    const qRoot = root.quaternion;
    for (const L of this.legs) {
      L.seg[3].getWorldQuaternion(this._q);
      this._q2.copy(this._q).invert().multiply(qRoot);
      L.hoof.quaternion.identity().slerp(this._q2, L.planted);
      L.hoof.rotateZ((1 - L.planted) * L.toe);
      L.hoof.updateMatrixWorld(true);
    }
    const slack = mix(mix(0.035, 0.0, pull), 0.11 + 0.01 * Math.sin(TAU * 0.3 * swayT) - (sp ? 0.5 * Math.abs(sp.yaw) : 0), stand * (1 - pull));
    for (let k = 0; k < 2; k++) this.rein(this.reins[k], this.bits[k], this.arms[k].hand, slack);

    // 斗篷和马尾：跑起来向后飘，停下后垂落，只剩风吹的一点摆动
    const kk = sm(g);
    for (const f of this.flows) {
      const u = f.mesh.material.uniforms.uFlow.value;
      const gust = 0.75 + 0.25 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
      u.x = f.amp * (0.32 * gust + 0.68 * kk); u.z = f.speed * (0.35 + 0.65 * kk); u.w = f.droop + f.fall * (1 - kk);
    }
  }

  /**
   * 站立时身体的位置与姿态（根坐标，未与勒马段混合）：初始位置 + 每个"原因"经过二阶系统后的响应之和。
   * over 给出时，所有原因都改用同一个系统 over（用来求头、骑手、尾巴这些更慢的部分"该在哪"，与身体之差就是它们的滞后）。
   */
  standPose(t, over = null) {
    const P = this.getPlan(), sw = t - T.HALT, o = { x: P.base.x, z: P.base.z, yaw: P.base.yaw, y: 0, roll: 0, pitch: 0 };
    for (const e of P.ev) {
      if (e.t >= t) continue;
      const S = over || SYS[e.sys], k = rampR(t - e.t, e.dur, S);
      if (e.sys === 'ver' && !over) { o.y += e.y * k; o.roll += e.roll * k; o.pitch += e.pitch * k; }
      else if (e.sys === 'ver') { o.y += e.y * k; o.roll += e.roll * k; o.pitch += e.pitch * k; }
      else { o.x += e.x * k; o.z += e.z * k; o.yaw += e.yaw * k; }
    }
    // 不会完全静止：慢慢的重心晃动与喘气
    const breath = 0.004 * Math.sin(TAU * this.breath(t, null));
    o.x += 0.006 * Math.sin(TAU * 0.11 * sw + 1.9);
    o.z += 0.008 * Math.sin(TAU * 0.13 * sw + 0.7) + 0.004 * Math.sin(TAU * 0.29 * sw + 2.1);
    o.yaw += 0.006 * Math.sin(TAU * 0.09 * sw + 0.3);
    o.y += BODY_Y - 0.02 + breath + 0.003 * Math.sin(TAU * 0.21 * sw);
    o.pitch += 0.004 * Math.sin(TAU * 0.17 * sw + 1);
    return o;
  }

  /** 喘气的相位（周期数）：跑时与步子同拍，停下后由快到慢。 */
  breath(t, r) {
    const P = this.getPlan();
    if (t < P.tHP) return r ? r.gait : 0;
    const d = t - P.tHP;
    return GAIT.phiEnd + 0.45 * d + 0.75 * 5 * (1 - Math.exp(-d / 5));
  }

  // ================================================================ 沿任意路线奔跑（街道镜头用；远景不走这里）
  /**
   * 沿路线 R 奔跑，摆到第 t 秒。R（由调用方给，见 street/horse.js）：
   *   L(t)、V(t)        第 t 秒的里程（弧长，米）与速度（米/秒）
   *   frame(l)          路线上 l 处 → { x, y, z, yaw, grade, curv }（yaw 与 rider 的约定相同；curv 右转为正）
   *   point(l, c)       路线坐标（里程 l、向右的横距 c）→ { x, z }
   *   ground(x, z)      地面高度
   *   t0, t1            要用到的时间范围（建表用）
   * 蹄子的落点按路线坐标钉住（弯道里也不打滑），蹄底落在 ground 上。步态相位由速度积分得到（步频随速度变）。
   * 过弯与变速时身体的反应（侧倾、头颈转向弯内、重心前后移、骑手与斗篷的滞后）是"目标信号"经过二阶系统的响应，
   * 在第一次调用时对整段时间建表（确定性的，与播放历史无关），之后按 t 插值。
   */
  poseRoute(t, R) {
    const G = this.routeTables(R), root = this.root, body = this.body;
    this._route = R;
    const at = (arr) => { const f = clamp((t - G.ta) / G.dt, 0, G.n - 1.001), i = f | 0, u = f - i; return arr[i] + (arr[i + 1] - arr[i]) * u; };
    const l = R.L(t), v = R.V(t), F = R.frame(l), Phi = at(G.phi), w = Phi * TAU;
    const pitch0 = Math.atan(F.grade);
    root.position.set(F.x, R.ground(F.x, F.z), F.z); root.rotation.set(0, F.yaw, pitch0); root.updateMatrix();
    this._m.copy(root.matrix); this._mi.copy(this._m).invert();
    const kv = clamp((v - 6) / 5.5, 0, 1);               // 奔跑的力度：8 米/秒约 0.36，11.5 米/秒为 1
    const up = clamp(F.grade / 0.09, -1, 1.5);            // 上坡的程度（9% 为 1）
    // 惯性：各目标信号经过二阶系统后的值（建好的表）
    const lean = at(G.leanB), leanM = at(G.leanM), leanT = at(G.leanT), yawIn = at(G.yawB), neckIn = at(G.neckH);
    const acc = at(G.accB), accH = at(G.accH), accM = at(G.accM), turn = at(G.turnB), side = at(G.sideT);

    // ---------------- 腿的计划：按步态相位，落点在路线坐标里
    const plans = [0, 1, 2, 3].map((i) => this.routeLegPlan(i, Phi, G, R, up));

    // ---------------- 身体
    const amp = 0.75 + 0.25 * kv;
    let bx = 0.035 * acc, by = BODY_Y + amp * (0.05 * Math.cos(w - TAU * 0.86) - 0.07) - 0.012 * Math.abs(acc) - 0.02 * up;
    let bpitch = amp * 0.05 * Math.cos(w - TAU * 0.12) - 0.035 * acc + 0.02 * up;
    body.position.set(bx, by, 0); body.rotation.set(lean, yawIn, bpitch); body.updateMatrix();
    this._bi.copy(body.matrix).invert();
    const upB = this._w.set(0, 1, 0).applyQuaternion(this._q.copy(body.quaternion).invert()).clone();
    for (let i = 0; i < 4; i++) this.solveLeg(i, plans[i], t, null, upB, 0, 1);

    // ---------------- 颈、头：先转向弯内（看前方的弯），比身体慢；减速时抬头、加速时前伸
    const n1 = -0.62 + amp * 0.08 * Math.cos(w - TAU * 0.55) - 0.10 * accH + 0.04 * (lean - at(G.leanH)) * 0;
    const n2 = -0.12 + amp * 0.05 * Math.cos(w - TAU * 0.7) - 0.04 * accH;
    const hz = -1.38 + amp * 0.06 * Math.cos(w - TAU * 0.2) - 0.06 * accH;
    this.neck.rotation.set(-0.5 * (lean - at(G.leanH)), 0.6 * neckIn, n1);
    this.neck2.rotation.set(-0.8 * (lean - at(G.leanH)), 0.4 * neckIn, n2);
    this.head.rotation.set(0, 0, hz);
    for (let s = 0; s < 2; s++) { const sd = s ? 1 : -1; this.ears[s].rotation.set(sd * 0.18, sd * 0.25 * turn * (s ? 1 : 0.4), 1.25 + 0.5 - 0.15 * turn); }
    // 尾巴：向后飘，过弯时被甩向弯外（滞后）
    this.tail.rotation.set(0, -0.6 * side, 0.18 - 0.08 * kv);
    const bs = 1 + 0.018 * Math.sin(w);
    this.barrel.scale.set(1 + 0.011 * Math.sin(w), bs, 0.86 * bs);
    this.chest.scale.set(1.0, 1.04 * (1 + 0.5 * (bs - 1)), 0.82 * (1 + 0.6 * (bs - 1)));
    // 鬃毛：随风抖
    for (let k = 0; k < this.mane.length; k++) {
      const m = this.mane[k], ph = TAU * (2.7 + 0.4 * k) * t + k * 1.7;
      m.mesh.rotation.x = m.rx + (0.10 + 0.12 * kv) * Math.sin(ph) - 0.5 * side;
      m.mesh.rotation.z = m.rz + 0.25 + 0.12 * kv + 0.08 * Math.sin(ph * 1.3 + 0.5);
    }

    // ---------------- 骑手：随马的起伏前倾；过弯时比马慢半拍（侧倾的滞后）、略前倾、收一点缰；减速时坐后一点
    const man = this.man;
    const lean0 = -0.36 + amp * 0.05 * Math.sin(w + 3.6) - 0.06 * turn - 0.05 * accM;
    man.rotation.set(-(lean - leanM) * 1.1, -0.3 * yawIn, lean0);
    man.position.y = 0.37 + amp * 0.025 * Math.sin(w + 4.0);
    this.mhead.rotation.set(0.3 * (lean - leanM), 0.15 * neckIn, -0.25 * lean0);
    for (const arm of this.arms) {
      const s = arm.s, take = 0.07 * turn + 0.05 * clamp(-accM, 0, 1);
      this.armIK(arm, this._v.set(0.38 + 0.02 * Math.sin(w) - take, 0.12 + 0.6 * take, s * (0.11 + 0.01 * turn)));
    }
    for (const lg of this.mlegs) {
      lg.th.rotation.set(-lg.s * 0.24, 0, 0.52 + 0.08 * clamp(-acc, 0, 1));
      lg.sh.rotation.set(lg.s * 0.05, 0, -0.80 + 0.2 * clamp(-acc, 0, 1) + amp * 0.08 * Math.sin(w + 1));
    }
    {
      const ra = this.arms[1];
      ra.up.updateMatrix(); ra.lo.updateMatrix(); ra.hand.updateMatrix();
      const hp = this._w.set(0, 0, 0).applyMatrix4(ra.hand.matrix).applyMatrix4(ra.lo.matrix).applyMatrix4(ra.up.matrix);
      this.staff.position.copy(hp).addScaledVector(this.staffAxis, 0.32);
    }
    // 斗篷：向后飘；过弯时滞后地甩向弯外，出弯后荡回来
    this.cloak.rotation.z = -clamp(0.95 - 0.18 * kv, 0.3, 1.5);
    this.cloak.rotation.x = clamp(0.9 * side - 0.6 * (lean - leanT), -0.35, 0.35);

    // ---------------- 蹄底放平、缰绳、飘动
    root.updateMatrixWorld(true);
    const qRoot = root.quaternion;
    for (const L of this.legs) {
      L.seg[3].getWorldQuaternion(this._q);
      this._q2.copy(this._q).invert().multiply(qRoot);
      L.hoof.quaternion.identity().slerp(this._q2, L.planted);
      L.hoof.rotateZ((1 - L.planted) * L.toe);
      L.hoof.updateMatrixWorld(true);
    }
    for (let k = 0; k < 2; k++) this.rein(this.reins[k], this.bits[k], this.arms[k].hand, 0.03 - 0.025 * turn);
    for (const f of this.flows) {
      const u = f.mesh.material.uniforms.uFlow.value;
      u.x = f.amp * (0.55 + 0.6 * kv); u.z = f.speed * (0.55 + 0.45 * kv); u.w = f.droop + f.fall * 0.5;
      if (f.mesh.material.uniforms.uTime) f.mesh.material.uniforms.uTime.value = t;
    }
    return { l, v, lean, Phi };
  }

  /** 路线奔跑时腿 i 的计划（与 legPlan 的返回格式相同）。 */
  routeLegPlan(i, Phi, G, R, up) {
    const ph = LEG_PHASE[i], k = Math.floor(Phi + ph + 1e-9), td = k - ph, u = Phi - td, D = G.duty;
    if (u < D) { const p = this.routePlant(i, td, G, R); return { kind: 'plant', a: p.a, c: p.c, u: u / D, lam: p.w }; }
    const A = this.routePlant(i, td, G, R), B = this.routePlant(i, td + 1, G, R);
    // 上坡：前腿抬得更高一点
    return { kind: 'swing', A, B, v: (u - D) / (1 - D), lam: Math.max(A.w, 0.25), lx: i >= 2 ? 0.05 * clamp(up, 0, 1.5) : 0 };
  }
  /** 第 td 次落地时蹄踩的位置（路线坐标）：落地那一刻身体的里程 + 蹄扫过的中心 + 半个支撑期走过的路。 */
  routePlant(i, td, G, R) {
    const l1 = this.lAtPhi(td, G, R), l2 = this.lAtPhi(td + G.duty, G, R), half = (l2 - l1) / 2;
    const lam = clamp(2 * half / (0.16 * STRIDE), 0, 1);
    return { a: l1 + mix(STAND[i][0], RUN[i][0], lam) + half, c: mix(STAND[i][1], RUN[i][1], lam), w: lam };
  }
  lAtPhi(phi, G, R) {
    const a = G.phi; let lo = 0, hi = G.n - 1;
    if (phi <= a[0]) return R.L(G.ta);
    if (phi >= a[hi]) return R.L(G.ta + hi * G.dt);
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] < phi) lo = m; else hi = m; }
    const tt = G.ta + (lo + (phi - a[lo]) / (a[hi] - a[lo])) * G.dt;
    return R.L(tt);
  }

  /**
   * 路线奔跑的表（每条路线只建一次）：步态相位 Φ(t) = ∫ 步频(v) dt；各个"目标信号"经过二阶系统的响应。
   * 二阶系统 x'' = ω²(u − x) − 2ζω x'，从起点的静止状态开始，用很小的步长积分到终点——这是对整段时间一次算好的表，
   * 不是逐帧的状态：任意一秒查出来的值都一样。
   */
  routeTables(R) {
    if (R._tables) return R._tables;
    const dt = 1 / 240, ta = (R.t0 ?? 0) - 1, tb = (R.t1 ?? 10) + 1, n = Math.ceil((tb - ta) / dt) + 2;
    const cad = (v) => clamp(2.0 + 0.4 * (v - 8) / 3.5, 1.8, 2.5);     // 每秒的步态周期数：8 米/秒约 2.0，11.5 米/秒约 2.4
    const phi = new Float64Array(n), vv = new Float64Array(n), cv = new Float64Array(n), cvA = new Float64Array(n), acc = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = ta + i * dt, v = R.V(t), l = R.L(t);
      vv[i] = v; cv[i] = R.frame(l).curv; cvA[i] = R.frame(l + 2.2).curv;
      if (i) phi[i] = phi[i - 1] + 0.5 * (cad(v) + cad(vv[i - 1])) * dt;
    }
    for (let i = 0; i < n; i++) acc[i] = (vv[Math.min(n - 1, i + 1)] - vv[Math.max(0, i - 1)]) / (2 * dt);
    const RM = 4.5;   // 最小转弯半径：curv·RM 是"转得多急"（0..1）
    const LEAN_MAX = 6.5 * Math.PI / 180, ay0 = 0.75 * 8 * 8 / RM;
    const sig = (fn) => { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = fn(i); return a; };
    // 侧倾 ∝ 向心加速度 v²·曲率（出弯时一边加速一边还在弯里，向心加速度会超过弯顶，所以软限幅到 LEAN_MAX）
    const soft = (x) => Math.tanh(x);
    const leanU = sig((i) => LEAN_MAX * soft(vv[i] * vv[i] * cv[i] / ay0));
    const turnU = sig((i) => clamp(cv[i] * RM, -1, 1));
    const yawU = sig((i) => -0.07 * clamp(cv[i] * RM, -1, 1));
    const neckU = sig((i) => -0.32 * clamp(cvA[i] * RM, -1, 1));
    const accU = sig((i) => clamp(acc[i] / 3.5, -1, 1));
    const sideU = sig((i) => soft(vv[i] * vv[i] * cv[i] / ay0));
    const filt = (u, S) => {
      const out = new Float64Array(n), sub = 8, h = dt / sub;
      let x = u[0], xd = 0;
      for (let i = 0; i < n; i++) {
        out[i] = x;
        const u0 = u[i], u1 = u[Math.min(n - 1, i + 1)];
        for (let k = 0; k < sub; k++) { const uu = u0 + (u1 - u0) * (k / sub); xd += h * (S.w * S.w * (uu - x) - 2 * S.z * S.w * xd); x += h * xd; }
      }
      return out;
    };
    R._tables = {
      ta, dt, n, phi, duty: 0.22,
      leanB: filt(leanU, SYS.lat), leanH: filt(leanU, SYS.head), leanM: filt(leanU, SYS.man), leanT: filt(leanU, SYS.tail),
      yawB: filt(yawU, SYS.lat), neckH: filt(neckU, SYS.head), turnB: filt(turnU, SYS.lat),
      accB: filt(accU, SYS.lon), accH: filt(accU, SYS.head), accM: filt(accU, SYS.man), sideT: filt(sideU, SYS.tail),
    };
    return R._tables;
  }

  // ---------------------------------------------------------------- 一条腿
  solveLeg(i, p, t, r, upB, rear, A) {
    const L = this.legs[i], hind = L.hind, P = this.getPlan();
    const tgt = this._v;
    let planted = 0, flex = 0, fet = 0.6, toe = 0;
    if (p.kind === 'plant') {
      this.toRoot(p.a, p.c, tgt).applyMatrix4(this._bi);
      planted = 1;
      fet = 0.6 + (p.u !== undefined ? 0.28 * Math.sin(Math.PI * p.u) * (p.lam || 0) : 0);   // 着地受力时球节下沉
      flex = hind ? 0.5 : 0;
    } else if (p.kind === 'swing') {
      const a = this.toRoot(p.A.a, p.A.c, new THREE.Vector3()), b = this.toRoot(p.B.a, p.B.c, new THREE.Vector3());
      const v = p.v, s1 = Math.sin(Math.PI * v), lam = p.lam;
      const e = p.step ? 1 - Math.pow(1 - sm(v), 1.6) : 0.8 * v + 0.2 * sm(v);
      tgt.lerpVectors(a, b, e);
      let h, back;
      if (p.step) { h = p.lift * Math.pow(s1, 0.8); back = 0; }
      else { h = (hind ? 0.06 + 0.24 * lam : 0.08 + 0.30 * lam) * Math.pow(s1, 0.9); back = (hind ? -0.10 : -0.06) * lam * s1 * (1 - v); }
      if (p.lx) h += p.lx * Math.pow(s1, 0.9);
      tgt.y += h; tgt.x += back;
      tgt.applyMatrix4(this._bi);
      const fold = p.step ? clamp(p.lift / 0.08, 0, 1) * 0.6 : lam;
      flex = hind ? 0.5 + 1.0 * fold * Math.pow(s1, 0.9) : 2.0 * fold * s1 * (1 - v * v);
      fet = 0.6 - 1.2 * fold * Math.pow(s1, 0.8);
      planted = p.step ? 1 - 0.45 * Math.sin(Math.PI * v) ** 2 : Math.max(1 - sm(v / 0.3), sm((v - 0.75) / 0.25));
      toe = -0.5 * fold * s1;
    } else {
      // 前身扬起：离地 → 收到胸前 → 刨 → 放到落地点
      const tl = P.lift[i], tland = P.land[i], tH = T.HALT, sd = i === 2 ? -1 : 1;
      const liftP = this.gaitPlant(i, P.lastTd[i]);
      const a = this.toRoot(liftP.a, liftP.c, new THREE.Vector3());
      const paw = win(t, tH - 0.25, tH - 0.05) * (1 - win(t, tH + 0.15, tH + 0.35));
      const pp = TAU * 1.5 * (t - tH) + (i === 2 ? 0 : Math.PI);
      // 收起时的蹄位（身体坐标）：前臂向前抬平、腕关节折起
      const tuck = new THREE.Vector3(0.80 + 0.10 * paw * Math.cos(pp), -0.68 + 0.08 * paw * Math.sin(pp), sd * 0.14).applyMatrix4(body_matrix(this));
      const w1 = sm((t - tl) / Math.max(0.2, tH - 0.25 - tl));
      const lifted = a.clone(); lifted.y += 0.25 * Math.sin(Math.PI * clamp((t - tl) / 0.5, 0, 1)) * (1 - w1);
      tgt.lerpVectors(lifted, tuck, w1);
      const land = this.toRoot(P.plant0[i].a, P.plant0[i].c, new THREE.Vector3());
      const w2 = sm((t - (tland - 0.42)) / 0.42);
      if (w2 > 0) { const via = tgt.clone(); tgt.lerpVectors(via, land, w2); tgt.y += 0.06 * Math.sin(Math.PI * w2) * (1 - w2); }
      tgt.applyMatrix4(this._bi);
      const fold = w1 * (1 - sm((t - (tland - 0.42)) / 0.34));
      flex = 1.95 * fold + 0.25 * paw * Math.sin(pp);
      fet = 0.6 - 1.1 * fold;
      planted = Math.max(1 - sm((t - tl) / 0.08), sm((t - (tland - 0.16)) / 0.16));
      toe = -0.6 * fold;
    }
    L.planted = planted; L.toe = toe; L.kind = p.kind;
    // 冠部（系部下端）= 蹄底 + 蹄高 × "上"
    const c = this._w.copy(tgt).addScaledVector(upB, L.hoofH).sub(L.root);
    const ab = Math.atan2(-c.z, -c.y), rho = Math.hypot(c.y, c.z);
    L.top.rotation.set(ab, 0, 0);
    let tx = c.x, ty = -rho, base = 0;
    if (!hind) {
      const phiA = Math.atan2(tx, rho), sig = clamp(FORE.sigma0 + 0.5 * (phiA - 0.14), 0.15, 1.2);
      L.scap.rotation.z = sig; base = sig;
      tx -= FORE.sc * Math.sin(sig); ty += FORE.sc * Math.cos(sig);
    }
    // 弯曲够不着时减小（膝 / 飞节伸直）
    const Ls = L.L, d = Math.hypot(tx, ty);
    const r3 = (f) => (hind ? f : -f);
    const minFlex = hind ? Math.min(0.12, flex) : 0;
    // 够不着时把膝 / 飞节和球节一起按同一比例 k 伸直（连续，不会跳）
    const flex0 = flex, fet0 = fet, FEXT = 0.3;
    let lv = chain(Ls, r3(flex), fet);
    if (Ls[0] + lv.len < d * 1.04) {
      let lo = 0, hi = 1;
      const at = (k) => chain(Ls, r3(minFlex + (flex0 - minFlex) * k), FEXT + (fet0 - FEXT) * k);
      for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (Ls[0] + at(m).len < d * 1.04) hi = m; else lo = m; }
      const k = (lo + hi) / 2; flex = minFlex + (flex0 - minFlex) * k; fet = FEXT + (fet0 - FEXT) * k; lv = chain(Ls, r3(flex), fet);
    }
    const s = ik2(Ls[0], lv.len, tx, ty, hind ? 1 : -1);
    const th2 = s.th2 - lv.gamma;
    L.seg[0].rotation.z = s.th1 - base;
    L.seg[1].rotation.z = th2 - s.th1;
    L.seg[2].rotation.z = r3(flex);
    L.seg[3].rotation.z = fet;
    L.miss = s.miss;
  }

  /** 骑手手臂：肩在 man 坐标里，手的目标 h；肘向外、向后下方 */
  armIK(arm, h) {
    const L1 = 0.29, L2 = 0.29, sh = arm.sh;
    const d = this._w.copy(h).sub(sh), dist = clamp(d.length(), 0.08, (L1 + L2) * 0.999);
    const n = d.normalize();
    const pole = new THREE.Vector3(-0.5, -0.6, arm.s * 0.7);
    pole.addScaledVector(n, -pole.dot(n)).normalize();
    const ca = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const dirU = n.clone().multiplyScalar(ca).addScaledVector(pole, sa).normalize();
    const elbow = sh.clone().addScaledVector(dirU, L1), hand = sh.clone().addScaledVector(n, dist);
    const dirF = hand.sub(elbow).normalize();
    const Y = new THREE.Vector3(0, -1, 0);
    arm.up.quaternion.setFromUnitVectors(Y, dirU);
    arm.lo.quaternion.setFromUnitVectors(Y, dirF).premultiply(arm.up.quaternion.clone().invert());
  }

  /** 一根缰绳：从衔铁环到手，按松紧下垂（抛物线，垂度由多出来的长度算） */
  rein(segs, bit, hand, slack) {
    const root = this.root;
    const a = bit.getWorldPosition(new THREE.Vector3()), b = hand.getWorldPosition(new THREE.Vector3());
    root.worldToLocal(a); root.worldToLocal(b);
    const dist = a.distanceTo(b), sag = Math.sqrt(Math.max(0, 3 * dist * slack / 8));
    const downL = new THREE.Vector3(0, -1, 0);
    const pt = (u) => new THREE.Vector3().lerpVectors(a, b, u).addScaledVector(downL, 4 * sag * u * (1 - u));
    const Y = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < segs.length; k++) {
      const p0 = pt(k / segs.length), p1 = pt((k + 1) / segs.length), m = segs[k];
      m.position.copy(p0).add(p1).multiplyScalar(0.5);
      const dir = p1.sub(p0), len = dir.length();
      m.scale.set(1, len + 0.004, 1);
      m.quaternion.setFromUnitVectors(Y, dir.multiplyScalar(1 / Math.max(len, 1e-6)));
    }
  }
}

/** 身体坐标 → 根坐标的矩阵（body.matrix 已在 pose 里更新） */
function body_matrix(rider) { return rider.body.matrix; }
