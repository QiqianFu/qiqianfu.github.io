// 街上的人：按 set.js 的 SPOTS 把 people.js 的人摆到道路两侧，并给每个人排好"剧本"（待机小动作、注意到马、转头跟随、
// 避让 / 张望 / 目送 / 和旁边的人说话）。对外接口（street-page.js 只用这些）：
//   buildCrowd(set) → { group, update(t, horse), count, people, runners, check(), stats(), debugPaths(), curves(i) }
//   update(t, horse)：把所有人摆到第 t 秒（无状态）。horse 不用：马在任意时刻的位置直接由 shot.js 的 horseL(t) + set.path(l) 算。
//
// 做法（调研见回报）：
//   · 待机是分层叠加的（Perlin 的 Improv 1996：每个关节参数 = 区间 + 有节律的噪声；动作分组、组内平滑换权重）：
//       呼吸（people.js 里，周期 3.6–4.8 秒）+ 重心在两腿间转移（停一阵、用 0.8–1.4 秒换过去，不是匀速摇摆）
//       + 头的漫游（1/f 噪声，±4–12°）+ 小动作片段（整理衣襟 / 斗篷、挪一下脚、看一眼旁边的人、孩子拽大人）
//       + 一部分人中途换一次手的姿势。每层的频率、幅度乘这个人的"性格"系数（0.35 几乎不动 … 1.5 坐立不安）。
//   · 注视按 look-at 控制器的标准结构（Unity SetLookAtWeight 的 weight / clamp、Golaem Look At 的最大角速度与起止时长）：
//       总权重淡入淡出、头颈胸按比例分担（people.js 的 headTurn）、角速度有上限、目标是"马在过去 0.15 秒里的位置的加权平均"。
//   · 反应的人数比例参照 Milgram 1969、Gallup 2012：看热闹的人里只有一部分真正停下来盯着看，多数是看一眼或跟着转头，反应强烈的只有近处的少数。
//   · 所有这些在建人时按 1/60 秒的步长"演"一遍，结果存成每个人的若干条曲线（头的水平 / 俯仰角、前倾、骨盆与两只脚的偏移、
//     重心、身体转角）；update(t) 只做插值。演的过程里可以用"上一步"（弹簧、角速度上限），但曲线一旦算好就是 t 的纯函数，
//     demo.still 跳到任意一秒都一样。
//
// 跑的人：6 个士兵左右两列、每列前后 3 人，t = 0 时已经在马前面朝坡上跑；马大约 t = 1.5 秒从两列中间追过去，两列各往外让、
//   侧头看一眼，马过去后收回来，跟在马后面过弯、上 B 段。两个少年跟在士兵后面跑，越落越远。原来在 B 段口等着跟进的士兵改成站着的。
//
// 每个人的记录（crowd.people[i]）：{ fig, spot, kind, act, pos（group 原点）, yaw（group 的 rotation.y）, eye（眼睛的世界坐标，每帧更新）,
//   script: { type, notice, delay, …, ch（曲线）}, params（传给 pose 的参数，复用） }
import * as THREE from 'three';
import { rng, CLAY, DIM } from './stage.js';
import { makeFigure, GAIT } from './people.js';
import { T as SHOT, horseL } from './shot.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const s5 = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const D2R = Math.PI / 180;
/** 起落包络：t0 起用 a 秒升到 1，保持 h 秒，用 b 秒落回 0。 */
const env = (t, t0, a, h, b) => (t < t0 ? 0 : t < t0 + a ? s5((t - t0) / a) : t < t0 + a + h ? 1 : 1 - s5((t - t0 - a - h) / b));

// ---------------------------------------------------------------- 一维梯度噪声（Perlin），按种子不同
function noise1(x, seed) {
  const i = Math.floor(x), f = x - i, g = (k) => { let h = (k * 374761393 + seed * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffff) / 32768 - 1; };
  const u = f * f * f * (f * (f * 6 - 15) + 10);
  return (g(i) * f + (g(i + 1) * (f - 1) - g(i) * f) * u) * 2;   // 大致在 [-1, 1]
}
const fbm = (x, seed) => noise1(x, seed) * 0.7 + noise1(x * 2.13, seed + 7) * 0.3;

// ---------------------------------------------------------------- 合批用的几何体与材质
/** 一个人的几个部件（每种材质一个 SkinnedMesh）合成一个几何体：颜色进 color、粗糙度 / 金属度进 aRM。 */
function mergeParts(meshes) {
  let nv = 0, ni = 0;
  for (const m of meshes) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), col = new Float32Array(nv * 3), rm = new Float32Array(nv * 2);
  const idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const m of meshes) {
    const g = m.geometry, c = g.attributes.position.count, A = g.attributes, mc = m.material.color;
    pos.set(A.position.array, ov * 3); nor.set(A.normal.array, ov * 3); si.set(A.skinIndex.array, ov * 4); sw.set(A.skinWeight.array, ov * 4);
    for (let k = 0; k < c; k++) { col.set([mc.r, mc.g, mc.b], (ov + k) * 3); rm[(ov + k) * 2] = m.material.roughness; rm[(ov + k) * 2 + 1] = m.material.metalness; }
    const I = g.index.array; for (let k = 0; k < I.length; k++) idx[oi + k] = I[k] + ov;
    ov += c; oi += I.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('aRM', new THREE.BufferAttribute(rm, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
const RM_VS = 'attribute vec2 aRM;\nvarying vec2 vRM;\n';
/** 粗糙度 / 金属度从顶点属性来（着色器注释只用 ASCII）。 */
function rmFragment(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM; // per-vertex roughness, metalness\n')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
}
const MAT_MERGED = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
MAT_MERGED.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RM_VS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;');
  rmFragment(sh);
};
MAT_MERGED.customProgramCacheKey = () => 'crowd-merged';
/** 实例化蒙皮：骨骼矩阵按 (实例号 * 骨头数 + 骨头号) 从贴图里取，每个矩阵占一行里相邻的 4 个像素。 */
function instInject(tex, NBONE, withRM) {
  return (sh) => {
    sh.uniforms.uBones = { value: tex };
    const pars = `
attribute vec4 skinIndex; attribute vec4 skinWeight; attribute float aInst;
uniform highp sampler2D uBones;
// bone matrix i of this instance: 4 consecutive texels in the bone texture
mat4 boneM(float i) { int size = textureSize(uBones, 0).x; int j = int(aInst * ${NBONE}.0 + i) * 4; int x = j % size; int y = j / size;
  return mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 2, y), 0), texelFetch(uBones, ivec2(x + 3, y), 0)); }
`;
    const skin = 'mat4 sk = skinWeight.x * boneM(skinIndex.x) + skinWeight.y * boneM(skinIndex.y) + skinWeight.z * boneM(skinIndex.z) + skinWeight.w * boneM(skinIndex.w);';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + pars + (withRM ? RM_VS : ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + skin + '\n#define CROWD_SK\nobjectNormal = mat3(sk) * objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifndef CROWD_SK\n' + skin + '\n#endif\ntransformed = (sk * vec4(transformed, 1.0)).xyz;' + (withRM ? '\nvRM = aRM;' : ''));
    if (withRM) rmFragment(sh);
  };
}

/** 跑动的人：两列士兵 + 两个少年。速度、列距、让马的幅度。 */
export const SQUAD = {
  V: 4.9,            // 列队的速度（米/秒）
  TPASS: 1.3,        // 马头追到列队中间的时刻（秒）：让马超过列队的地方避开 A 段左侧的门口台阶（那里横向让不开）
  GAP: 2.0,          // 列内前后间距（米）
  D: 1.75,           // 两列离马的路线中心线的横距（米）
  WIDEN: 0.38,       // 马追上来时每列再往外让多少（米）：让到 2.05–2.2 米（马身半宽 0.6 + 骑手的腿 + 余量），又不碰到贴墙站的人
  BOYS: [{ v: 4.4, back: 5.5, side: 1 }, { v: 4.15, back: 7.5, side: -1 }],
};
export const BAKE = 60;                            // 剧本曲线的采样率（每秒）；只读导出给 sound-plan.js 反查跑动的人的落脚时刻
const TB = SHOT.DURATION + 0.6;                    // 剧本演到哪一秒
const NB = Math.ceil(TB * BAKE) + 2;
const CH = ['hy', 'hp', 'lean', 'hipX', 'hipZ', 'hipY', 'f0x', 'f0z', 'f0l', 'f0a', 'f1x', 'f1z', 'f1l', 'f1a', 'wgt', 'body', 'torso'];

export function buildCrowd(set, opts = {}) {
  // 合批方式：opts.batch，或地址参数 ?batch=off|merged|instanced（方便对比）；缺省 instanced
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('batch') : null;
  const batchMode = ['off', 'merged', 'instanced'].includes(q) ? q : (opts.batch || 'instanced');
  const group = new THREE.Group(); group.name = 'crowd';
  const R = rng(4242), u = (a, b) => a + (b - a) * R();

  // ---------------- 马的路线表
  const LMIN = -75, LMAX = 60, DL = 0.05, NL = Math.round((LMAX - LMIN) / DL) + 1;
  const PX = new Float64Array(NL), PZ = new Float64Array(NL), DX = new Float64Array(NL), DZ = new Float64Array(NL);
  for (let i = 0; i < NL; i++) { const p = set.path(LMIN + i * DL); PX[i] = p.x; PZ[i] = p.z; DX[i] = p.dir[0]; DZ[i] = p.dir[1]; }
  const pathAt = (l, out) => {
    const f = clamp((l - LMIN) / DL, 0, NL - 1.001), i = Math.floor(f), w = f - i;
    out[0] = PX[i] + (PX[i + 1] - PX[i]) * w; out[1] = PZ[i] + (PZ[i + 1] - PZ[i]) * w;
    out[2] = DX[i] + (DX[i + 1] - DX[i]) * w; out[3] = DZ[i] + (DZ[i + 1] - DZ[i]) * w; return out;
  };
  const I0 = Math.max(0, Math.floor((horseL(0) - LMIN) / DL)), I1 = Math.min(NL - 1, Math.ceil((horseL(SHOT.DURATION) - LMIN) / DL));
  /** 离 (x, z) 最近的（马走过的）路线点：{ l, d（左为正）, dist, px, pz } */
  const nearest = (x, z) => {
    let bi = I0, bd = Infinity;
    for (let i = I0; i <= I1; i++) { const d = (PX[i] - x) ** 2 + (PZ[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    return { l: LMIN + bi * DL, d: (x - PX[bi]) * DZ[bi] + (z - PZ[bi]) * -DX[bi], dist: Math.sqrt(bd), px: PX[bi], pz: PZ[bi] };
  };
  const _h = [0, 0, 0, 0];
  /** 马在第 t 秒的中心线段（马身约 ±1.3 米）离 (x, z) 最近的距离。 */
  const horseDist = (t, x, z) => {
    pathAt(horseL(t), _h);
    const ax = x - _h[0], az = z - _h[1], k = clamp(ax * _h[2] + az * _h[3], -1.3, 1.3);
    return Math.hypot(ax - _h[2] * k, az - _h[3] * k);
  };
  /** 骑手头部在第 t 秒的位置（看的目标）：过去 0.15 秒里的位置加权平均，于是转头略滞后、没有突变。 */
  const riderAt = (t, out) => {
    let x = 0, y = 0, z = 0, ws = 0;
    for (let k = 0; k < 4; k++) { const w = [0.4, 0.3, 0.2, 0.1][k], tk = t - k * 0.05; pathAt(horseL(tk), _h); x += w * _h[0]; z += w * _h[1]; y += w * (set.roadY(_h[0], _h[1]) + 2.3); ws += w; }
    out[0] = x / ws; out[1] = y / ws; out[2] = z / ws; return out;
  };

  // ---------------- 街道空间（看不看得见、是否出了街面）
  const H2 = set.ROAD.half, V0 = set.V0, SA = set.ST.A, SBt = set.ST.B, chZ = set.ROAD.chamferZ;
  const streetVU = (x, z) => { const rx = x - V0[0], rz = z - V0[1]; return [rx * SA.r[0] + rz * SA.r[1], rx * SBt.r[0] + rz * SBt.r[1], rx * SA.d[0] + rz * SA.d[1], rx * SBt.d[0] + rz * SBt.d[1]]; };
  const inStreet = (x, z, m) => { const [vA, vB] = streetVU(x, z); return vA <= H2 - m && vB >= -H2 + m && !(vA < -H2 + m && vB > H2 - m && z < chZ + m); };
  /** 从 (x, z) 看不看得见马（中间不隔着楼；离人 1.2 米以内的不算：人可能站在门洞、敞廊、高平台上）。 */
  const _r3 = [0, 0, 0];
  const canSee = (t, x, z) => {
    riderAt(t, _r3);
    const dx = _r3[0] - x, dz = _r3[2] - z, len = Math.hypot(dx, dz);
    for (let k = 1; k <= 14; k++) { const s = 1.2 + (len - 1.2) * k / 14; if (s >= len) break; if (!inStreet(x + dx * s / len, z + dz * s / len, -0.15)) return false; }
    return true;
  };

  // ---------------- 人
  const people = [];
  const groundFor = (st) => (x, z) => set.groundY(st.px + x * st.c + z * st.s, st.pz - x * st.s + z * st.c) - st.py;
  const flatGround = () => 0;
  function add(kind, seed, opts, spot, act, x, z, yaw, y = null) {
    const fig = makeFigure(kind, seed, opts);
    const pp = {
      fig, spot, kind, act, seed, pos: new THREE.Vector3(x, y ?? set.groundY(x, z), z), yaw, yaw0: yaw, eye: new THREE.Vector3(),
      st: { px: x, py: 0, pz: z, c: Math.cos(yaw), s: Math.sin(yaw) },
      params: { action: act, t: 0, phase: 0, headYaw: 0, headPitch: 0, ground: null, seat: undefined, turn: 0, variant: undefined,
        armB: null, armW: 0, weight: undefined, foot: [[0, 0, 0, 0], [0, 0, 0, 0]], hip: [0, 0, 0], lean: 0, torso: 0 },
    };
    pp.st.py = pp.pos.y;
    pp.params.ground = groundFor(pp.st);
    group.add(fig.group); people.push(pp); return pp;
  }
  const spotYaw = (s) => s.yaw - Math.PI / 2;
  const dirOf = (s) => [Math.sin(s.yaw), Math.cos(s.yaw)];
  const citizenKind = (r) => (r < 0.62 ? 'robed' : r < 0.82 ? 'woman' : 'tunic');

  const statics = [], sitSpots = [], leanSpots = [];
  let seed = 100, stepN = 0;
  const nCit = set.SPOTS.filter((s) => s.kind === 'citizen' && s.action === 'stand').length;
  const quota = Array.from({ length: nCit }, (_, i) => (i % 4 < 2 ? 'robed' : i % 4 === 2 ? 'woman' : 'tunic'));
  for (let i = quota.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [quota[i], quota[j]] = [quota[j], quota[i]]; }
  let qi = 0;
  for (const s of set.SPOTS) {
    seed += 1;
    if (s.action === 'run') {
      if (s.kind === 'guard' && /跟进 B 段/.test(s.note)) {         // 原来在 B 段口等着跟进的士兵：改成站在街边
        const pp = add('guard', seed, { spear: true }, { ...s, note: 'B 段口街边的士兵（原跑动位）' }, 'stand', s.pos[0], s.pos[2], 0);
        pp.edge = true; statics.push(pp);
      }
      continue;
    }
    if (s.action === 'sit') { sitSpots.push(s); continue; }
    if (s.action === 'lean') { leanSpots.push(s); continue; }
    let kind, opts = {};
    if (s.kind === 'guard') {
      kind = 'guard';
      if (/高平台上/.test(s.note)) opts = { spear: true, shield: false, variant: R() < 0.7 ? 0 : 2 };
      else { opts = { spear: R() < 0.8, shield: R() < 0.3 }; if (opts.spear) opts.variant = R() < 0.6 ? 0 : (opts.shield ? 0 : 2); }   // 街边的士兵贴墙站：不用"矛靠肩"（矛往后斜 18°，矛尖会插进墙里，墙脚出现细的尖影）
    } else {
      kind = quota[qi++] || citizenKind(R()); if (kind === 'robed') opts.hood = R() < 0.5;
      if (/台阶/.test(s.note) && (stepN++ % 2 === 1)) kind = 'tunic';
    }
    const pp = add(kind, seed, opts, s, 'stand', s.pos[0], s.pos[2], spotYaw(s));
    pp.terrace = /高平台上/.test(s.note);
    statics.push(pp);
  }

  // ---------------- 跑动的人：先排好路线，站着的人再按它让路
  const runners = [];
  const VB = SQUAD.V, lMid0 = horseL(SQUAD.TPASS) - VB * SQUAD.TPASS;
  {
    const plan = [];
    for (const c of [-1, 1]) for (let k = 0; k < 3; k++) plan.push({ kind: 'guard', c, k, l0: lMid0 + (1 - k) * SQUAD.GAP + u(-0.25, 0.25), v: VB + u(-0.05, 0.05), d: c * (SQUAD.D + u(-0.05, 0.05)), widen: SQUAD.WIDEN + u(-0.03, 0.03) });
    SQUAD.BOYS.forEach((b, i) => plan.push({ kind: 'boy', c: b.side, k: i, l0: Math.min(lMid0 - SQUAD.GAP - b.back, horseL(0) - 3 - 2 * i), /* 少年从一开始就跟在马后面 */ v: b.v, d: b.side * 2.05, dLate: b.side * (0.55 + 0.25 * i), widen: 0.15 }));
    const bare = 4;                                         // 第 5 个士兵空手（参考图 1 街中有人不拿矛）
    plan.forEach((pl, i) => {
      const pp = add(pl.kind === 'boy' ? 'tunic' : 'guard', 700 + i, pl.kind === 'boy' ? { scale: 0.86, hair: 1 + (i % 2) } : { spear: i !== bare, shield: false },
        { kind: pl.kind, action: 'run', note: pl.kind === 'boy' ? '追着马跑的少年' : `列队奔跑的士兵（${pl.c < 0 ? '右' : '左'}列第 ${pl.k + 1}）` }, 'run', 0, 0, 0);
      pp.plan = pl; pp.phaseOff = (pp.seed * 0.137) % 1; pp.params.plant = [[0, 0, 0], [0, 0, 0]]; runners.push(pp);
    });
  }
  /**
   * 沿马的路线、里程 l 处往左（sgn = 1）或往右（-1）多远就碰到门口平台 / 台阶（减 0.2 米余量）：跑的人横向不越过它。
   * 先逐 0.25 米量出原始值，再取前后 1 米内的最小值、再在前后 1 米内平均：得到一条连续的限制曲线，跑道绕着台阶平滑地收进来。
   */
  const LIM_L0 = horseL(0) - 30, LIM_DL = 0.25, LIM_N = Math.ceil((horseL(SHOT.DURATION) + 40 - LIM_L0) / LIM_DL) + 1;
  const LIMS = {};
  for (const sgn of [-1, 1]) {
    const raw = new Float64Array(LIM_N);
    for (let i = 0; i < LIM_N; i++) {
      pathAt(LIM_L0 + i * LIM_DL, _h);
      let lim = 2.6;
      for (let v = 1.3; v <= 2.6; v += 0.05) {
        const x = _h[0] + _h[3] * v * sgn, z = _h[1] - _h[2] * v * sgn;
        if (set.groundY(x, z) - set.roadY(x, z) > 0.02) { lim = v - 0.2; break; }
      }
      raw[i] = lim;
    }
    const W4 = 4, ero = new Float64Array(LIM_N), out = new Float64Array(LIM_N);
    for (let i = 0; i < LIM_N; i++) { let m = Infinity; for (let k = -W4; k <= W4; k++) m = Math.min(m, raw[clamp(i + k, 0, LIM_N - 1)]); ero[i] = m; }
    for (let i = 0; i < LIM_N; i++) { let a = 0; for (let k = -W4; k <= W4; k++) a += ero[clamp(i + k, 0, LIM_N - 1)]; out[i] = a / (2 * W4 + 1); }
    LIMS[sgn] = out;
  }
  const sideLimit = (l, sgn) => { const f = clamp((l - LIM_L0) / LIM_DL, 0, LIM_N - 1.001), i = Math.floor(f), w = f - i, A = LIMS[sgn]; return A[i] + (A[i + 1] - A[i]) * w; };
  /** 第 t 秒跑动的人沿马的路线的里程与横距（让马：马在他身后 6 米到身前 4 米时往外让）。 */
  function runnerLD(pp, t, out) {
    const pl = pp.plan, rs = pp.seed;
    const l = pl.l0 + pl.v * t + 0.25 * fbm(t * 0.35, rs);                     // 列内前后有一点点涌动
    const dl = horseL(t) - l;                                                   // 马在他前面多远（负 = 在后面）
    const near = s5((dl + 7) / 3.5) * (1 - s5((dl - 3) / 4));
    let d = pl.d + Math.sign(pl.d) * (pl.widen * near + 0.035 * fbm(t * 0.5, rs + 3));
    if (pl.dLate !== undefined) d = d + (pl.dLate - d) * s5((dl - 4) / 6);       // 少年：马过去以后才往路中间凑
    const lim = sideLimit(l, Math.sign(d));
    if (Math.abs(d) > lim) d = Math.sign(d) * lim;                                 // 不踩上门口平台 / 台阶
    out[0] = l; out[1] = d; out[2] = near; return out;
  }
  // 跑动的人的位置表（按时间）：x, z, 朝向, 走过的路程, 曲率, 看马的头转角
  const _ld = [0, 0, 0];
  for (const pp of runners) {
    const X = new Float32Array(NB), Z = new Float32Array(NB), S = new Float32Array(NB), Y = new Float32Array(NB), K = new Float32Array(NB), HY = new Float32Array(NB);
    for (let i = 0; i < NB; i++) { runnerLD(pp, i / BAKE, _ld); pathAt(_ld[0], _h); X[i] = _h[0] + _h[3] * _ld[1]; Z[i] = _h[1] - _h[2] * _ld[1]; }
    for (let i = 0; i < NB; i++) {
      const a = Math.max(0, i - 2), b = Math.min(NB - 1, i + 2);
      Y[i] = Math.atan2(-(Z[b] - Z[a]), X[b] - X[a]);
      if (i) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]);
    }
    for (let i = 0; i < NB; i++) { const a = Math.max(0, i - 6), b = Math.min(NB - 1, i + 6); K[i] = wrap(Y[b] - Y[a]) / Math.max(1e-4, S[b] - S[a]); }
    // 侧头看马：马从身后追上来时转头（朝马那一侧），弹簧 + 角速度上限
    let hy = 0, hv = 0;
    for (let i = 0; i < NB; i++) {
      const t = i / BAKE; runnerLD(pp, t, _ld);
      riderAt(t, _r3);
      const want = _ld[2] > 0.05 ? clamp(wrap(Math.atan2(-(_r3[2] - Z[i]), _r3[0] - X[i]) - Y[i]), -1.25, 1.25) * _ld[2] * 0.8 : 0;
      const acc = 60 * (want - hy) - 2 * Math.sqrt(60) * hv; hv = clamp(hv + acc / BAKE, -4, 4); hy += hv / BAKE; HY[i] = hy;
    }
    pp.route = { X, Z, S, Y, K, HY };
    pp.standParams = null;
  }

  // ---------------- 让路：站在跑动路线上或离它太近的人挪到墙边（仍在原来的站距上）
  const runMinDist = (x, z) => {
    let m = Infinity;
    for (const pp of runners) { const { X, Z } = pp.route; for (let i = 0; i < NB; i += 3) m = Math.min(m, Math.hypot(X[i] - x, Z[i] - z)); }
    return m;
  };
  /** 把一个站位往"离开马的路线"的方向挪，直到离跑动路线 ≥ 0.75 米、离马的路线 ≥ 1.65 米；不出街面、不换到另一块地面上。 */
  const pushOut = (pp) => {
    // 方向：在 A / B 段上就是垂直于街道、朝外；在小空场里是离开马的路线
    const n = nearest(pp.pos.x, pp.pos.z), [vA, vB, uA, uB] = streetVU(pp.pos.x, pp.pos.z), g0 = pp.pos.y;
    let ax = pp.pos.x - n.px, az = pp.pos.z - n.pz;
    if (Math.max(uA, uB) > 6) { const S = uA >= uB ? SA : SBt, v = uA >= uB ? vA : vB; ax = S.r[0] * Math.sign(v); az = S.r[1] * Math.sign(v); }
    const an = Math.hypot(ax, az) || 1;
    for (let k = 1; k <= 12; k++) {
      const x = pp.pos.x + ax / an * k * 0.1, z = pp.pos.z + az / an * k * 0.1;
      if (!inStreet(x, z, 0.15) && inStreet(pp.pos.x, pp.pos.z, 0.15)) break;
      if (Math.abs(set.groundY(x, z) - g0) > 0.08) break;
      if (runMinDist(x, z) >= 0.75 && nearest(x, z).dist >= 1.65) { pp.moved = +Math.hypot(x - pp.spot.pos[0], z - pp.spot.pos[2]).toFixed(2); pp.pos.set(x, set.groundY(x, z), z); return true; }
    }
    return false;
  };
  for (const pp of statics) {
    if (pp.terrace) continue;
    if (runMinDist(pp.pos.x, pp.pos.z) >= 0.75 && nearest(pp.pos.x, pp.pos.z).dist >= 1.65) continue;
    pushOut(pp);
  }
  // 挨得太近的站位：沿墙挪开
  const clear = (x, z, self, r = 0.8) => statics.every((q) => q === self || Math.hypot(q.pos.x - x, q.pos.z - z) >= r);
  for (const pp of statics) {
    if (clear(pp.pos.x, pp.pos.z, pp, 0.75)) continue;
    const yaw = pp.spot.yaw !== undefined ? spotYaw(pp.spot) : pp.yaw, tg = [Math.cos(yaw + Math.PI / 2), -Math.sin(yaw + Math.PI / 2)];
    for (let k = 1; k <= 14; k++) {
      const sg = k % 2 ? 1 : -1, m = Math.ceil(k / 2) * 0.2, x = pp.pos.x + tg[0] * sg * m, z = pp.pos.z + tg[1] * sg * m;
      if (clear(x, z, pp) && nearest(x, z).dist >= 1.65 && runMinDist(x, z) >= 0.75 && Math.abs(set.groundY(x, z) - pp.pos.y) < 0.08) {
        pp.moved = +Math.hypot(x - pp.spot.pos[0], z - pp.spot.pos[2]).toFixed(2); pp.pos.set(x, set.groundY(x, z), z); break;
      }
    }
  }
  // B 段口那个士兵：面朝街心
  for (const pp of statics) if (pp.edge) { const n = nearest(pp.pos.x, pp.pos.z); pp.yaw0 = pp.yaw = Math.atan2(-(n.pz - pp.pos.z), n.px - pp.pos.x); }
  for (const pp of statics) pp.yaw = pp.yaw0 = pp.spot.yaw !== undefined && !pp.edge ? spotYaw(pp.spot) : pp.yaw;

  // ---------------- 孩子：挑三个站在路面 / 平台上的大人居民，放在他身边
  {
    const adults = statics.filter((p) => p.kind !== 'guard' && !/台阶/.test(p.spot.note));
    const picks = [];
    for (const want of ['B 左 1', 'A 段左侧街边', '楔形楼尖角）']) {
      const a = adults.find((p) => p.spot.note.includes(want) && !picks.includes(p)); if (a) picks.push(a);
    }
    picks.forEach((a, i) => {
      const f = [Math.cos(a.yaw), -Math.sin(a.yaw)], rgt = [-f[1], f[0]];
      let side = i % 2 ? 1 : -1, x, z;
      for (let k = 0; k < 2; k++, side = -side) {
        x = a.pos.x + rgt[0] * side * 0.5 - f[0] * 0.12; z = a.pos.z + rgt[1] * side * 0.5 - f[1] * 0.12;
        if (clear(x, z, a, 0.45) && runMinDist(x, z) >= 0.75) break;
      }
      const pp = add('child', 300 + i, {}, a.spot, 'stand', x, z, a.yaw + side * 0.15);
      pp.parent = a; a.child = pp; pp.childSide = side; statics.push(pp);
    });
  }

  // ---------------- 倚栏杆：对着敞廊真实的栏杆（按 facade.js / arches.js 的 makeLoggia 同样的种子算出栏杆的位置与高度）
  const loggia = set.SLOTS.find((s) => s.id.startsWith('wedge.tip.loggia'));
  const rail = loggiaRail(loggia);
  leanSpots.forEach((s, i) => {
    const n = [Math.sin(loggia.yaw), Math.cos(loggia.yaw)], tg = [n[1], -n[0]];
    const k = i ? 0.9 : -0.8, back = rail.z - 0.42;                 // 栏杆在墙面里 rail.z（负），人再往里 0.42 米
    const x = loggia.pos[0] + tg[0] * k + n[0] * back, z = loggia.pos[2] + tg[1] * k + n[1] * back;
    const pp = add(i % 2 ? 'woman' : 'robed', 400 + i, i % 2 ? {} : { hood: false }, s, 'lean', x, z, spotYaw(s), loggia.pos[1] + rail.floor);
    pp.params.ground = flatGround; pp.railH = rail.h; statics.push(pp);
  });

  // ---------------- 坐：拱廊入口以外那几间的矮栏墙上，面朝街道，脚踩街面
  {
    const arc = set.SLOTS.find((s) => s.id.startsWith('wedge.B1.arcade'));
    const cands = [];
    if (arc && arc.floors) {
      const n = [Math.sin(arc.yaw), Math.cos(arc.yaw)], tx = [Math.cos(arc.yaw), -Math.sin(arc.yaw)], nb = arc.bays || 3, bay = arc.w / nb;
      for (let i = 0; i < nb; i++) {
        if (i === arc.entry) continue;
        const top = arc.pos[1] + arc.floors[i] + 0.5;
        for (const off of [-0.55, 0.55]) {
          const lx = -arc.w / 2 + bay * (i + 0.5) + off;
          const x = arc.pos[0] + tx[0] * lx - n[0] * 0.1, z = arc.pos[2] + tx[1] * lx - n[1] * 0.1;
          const fy = set.groundY(x + n[0] * 0.42, z + n[1] * 0.42), seatH = top - fy;
          if (seatH > 0.32 && seatH < 0.78) cands.push({ x, z, y: fy, seat: seatH, yaw: Math.atan2(-n[1], n[0]), bay: i });
        }
      }
    }
    sitSpots.forEach((s, i) => {
      const c = cands.filter((q) => statics.every((p) => Math.hypot(p.pos.x - q.x, p.pos.z - q.z) > 0.9))
        .sort((a, b) => Math.hypot(a.x - s.pos[0], a.z - s.pos[2]) - Math.hypot(b.x - s.pos[0], b.z - s.pos[2]))[0];
      if (!c) return;
      const kind = ['robed', 'woman'][i % 2];
      const pp = add(kind, 500 + i, kind === 'robed' ? { hood: true } : {}, s, 'sit', c.x, c.z, c.yaw, c.y);
      pp.params.seat = c.seat; pp.sitVariant = i; pp.moved = +Math.hypot(c.x - s.pos[0], c.z - s.pos[2]).toFixed(2);
      statics.push(pp);
    });
  }

  // ---------------- 剧本
  for (const pp of statics) { pp.st.px = pp.pos.x; pp.st.py = pp.pos.y; pp.st.pz = pp.pos.z; }
  // 邻居（说话、互相看一眼用）
  for (const pp of statics) {
    let best = null, bd = 3.2;
    for (const q of statics) { if (q === pp || q.act === 'lean' && pp.act !== 'lean') continue; const d = pp.pos.distanceTo(q.pos); if (d < bd && Math.abs(q.pos.y - pp.pos.y) < 1) { bd = d; best = q; } }
    pp.nb = best;
  }
  assignArms();
  for (const pp of statics) makeScript(pp);

  /** 手臂姿势按种子分配：相邻的人不重复、抱臂不超过一成半；三成的人中途换一次。 */
  function assignArms() {
    const civ = statics.filter((p) => p.kind !== 'guard' && p.act === 'stand');
    let cross = 0; const maxCross = Math.floor(civ.length * 0.15);
    const sorted = civ.slice().sort((a, b) => a.pos.x - b.pos.x || a.pos.z - b.pos.z);
    for (const pp of sorted) {
      const f = pp.fig, n = f.baseVariants, cIdx = f.variantIndex('抱臂');
      const near = civ.filter((q) => q !== pp && q.armBase !== undefined && q.pos.distanceTo(pp.pos) < 3).map((q) => q.fig.variants[q.armBase]);
      let v = 0;
      for (let k = 0; k < 12; k++) {
        v = Math.floor(R() * n);
        if (v === cIdx && cross >= maxCross) continue;
        if (near.includes(f.variants[v])) continue;
        break;
      }
      if (pp.child) v = 0;                                   // 带孩子的大人：一只手要空出来牵孩子
      if (v === cIdx) cross++;
      pp.armBase = v;
    }
    for (const pp of statics) if (pp.armBase === undefined) pp.armBase = pp.fig.spec.variant;
  }

  /** 给一个站着（坐、倚）的人排剧本，并演一遍得到曲线。 */
  function makeScript(pp) {
    const f = pp.fig, Rp = rng(pp.seed * 31 + 7), r = (a, b) => a + (b - a) * Rp();
    const child = pp.kind === 'child', guard = pp.kind === 'guard', terrace = !!pp.terrace;
    const calm = terrace ? 0.25 : guard ? r(0.35, 0.6) : child ? r(1.0, 1.5) : r(0.4, 1.3);    // 性格：越大越不安分
    const near = nearest(pp.pos.x, pp.pos.z);
    const bendOuter = Math.abs(near.l) < set.LH + 2 && near.d * Math.sign(set.path(0).curv || 1) > 0;   // 弯道外侧（set.path 的曲率右转为正；d 左为正：右转时外侧在左）
    // 马离他最近的时刻
    let tArr = 0, dMin = Infinity;
    for (let t = 0; t <= SHOT.DURATION; t += 0.02) { const d = horseDist(t, pp.pos.x, pp.pos.z); if (d < dMin) { dMin = d; tArr = t; } }
    // 反应类型：近处的（< 2.55 米）和过弯外侧 4 米以内的一定避让；其余：反应大 14%、跟着看 46%、看一眼 26%、伫立 14%
    let type;
    const roll = Rp();
    if (terrace) type = roll < 0.3 ? 'still' : 'guard';
    else if (guard) type = 'guard';
    else if (dMin < 2.55 && pp.act === 'stand') type = 'big';
    else if (bendOuter && dMin < 4 && pp.act === 'stand') type = 'big';           // 过弯外侧：马是冲着他们来再拐走的
    else if (child) type = roll < 0.6 ? 'big' : 'follow';
    else type = roll < 0.14 ? 'big' : roll < 0.6 ? 'follow' : roll < 0.86 ? 'glance' : 'still';
    // 注意到马：听到蹄声（距离 hear 米以内）或看见，再加反应延迟
    const hear = r(26, 38), delay = child ? r(0.15, 0.35) : guard ? r(0.35, 0.7) : r(0.3, 0.9);
    let tNotice = Infinity;
    for (let t = -1; t <= SHOT.DURATION; t += 0.02) {
      const d = horseDist(Math.max(0, t), pp.pos.x, pp.pos.z), seen = canSee(Math.max(0, t), pp.pos.x, pp.pos.z);
      if ((seen && d < hear * 1.3) || d < hear * 0.6) { tNotice = t + delay + (seen ? 0 : r(0.4, 0.9)); break; }
    }
    const S = pp.script = { type, calm, tNotice, delay, tArr, dMin: +dMin.toFixed(2), hear };
    // 看的权重（0..1）随时间：follow / big 淡入后一直看；glance 看 1–1.8 秒后移开，马最近时再看一眼；still 只转一点；士兵克制
    const wMax = type === 'still' ? (terrace ? 0 : r(0.15, 0.3)) : type === 'guard' ? (terrace ? r(0.3, 0.45) : r(0.55, 0.8)) : type === 'glance' ? r(0.7, 0.9) : 1;
    const fadeIn = child ? 0.35 : r(0.45, 0.8);
    const gHold = r(1.0, 1.8);
    const lookW = (t) => {
      if (type === 'glance') return wMax * Math.max(env(t, tNotice, fadeIn, gHold, 0.9), env(t, tArr - 0.6, 0.5, 0.6, 0.9));
      return wMax * s5((t - tNotice) / fadeIn);
    };
    // 马过去之后：一部分人转头和旁边的人说几句（有手势），再看回马
    const talk = pp.nb && (type === 'follow' || type === 'big') && Rp() < 0.45 && pp.act === 'stand' ? { t0: Math.max(tArr + r(0.8, 1.6), tNotice + 1.5), d: r(1.4, 2.2) } : null;
    // 闲时：偶尔看一眼旁边的人
    const idleGlance = pp.nb && Rp() < 0.4 * calm ? { t0: r(0, 2.5), d: r(0.8, 1.4) } : null;
    // 头的弹簧（越紧张越快）与角速度上限
    const om = child ? 10 : guard ? 5.5 : r(6.5, 8.5), vmax = (child ? 260 : guard ? 90 : r(150, 200)) * D2R;
    // ---- 手臂事件：中途换一次姿势、小动作片段、反应手势（遮光 / 指向 / 说话 / 孩子伸手）
    const ev = [];
    const vi = (name) => f.variantIndex(name);
    if (!guard && pp.act === 'stand') {
      if (Rp() < 0.3) {   // 换一次手的姿势（永久）
        let v2 = Math.floor(Rp() * f.baseVariants); if (v2 === pp.armBase || f.variants[v2] === '抱臂') v2 = 0;
        if (v2 !== pp.armBase && !pp.child) ev.push({ t0: r(0.3, 6.5), a: r(0.8, 1.3), h: Infinity, b: 0, v: v2 });
      }
      if (Rp() < 0.45 * calm) {   // 小动作：整理衣襟 / 斗篷、手抚一下胸口
        const name = pp.kind === 'robed' ? (f.opts.cloak ? '拢斗篷前襟' : '抚胸') : pp.kind === 'woman' ? '捧在胸前' : '抚胸';
        if (vi(name) >= 0) ev.push({ t0: r(0.2, 5.5), a: r(0.6, 0.9), h: r(0.5, 1.2), b: r(0.7, 1.0), v: vi(name) });
      }
      if (type === 'big' && !pp.parent && dMin > 2.6 && !(bendOuter && dMin < 4)) {   // 远处反应大的：遮光张望或指着马
        const name = Rp() < 0.55 ? '遮光' : '指向';
        ev.push({ t0: tNotice + r(0.3, 0.8), a: 0.7, h: r(1.2, 2.2), b: 0.9, v: vi(name) });
      }
      if (child && pp.parent && Rp() < 0.8) ev.push({ t0: r(0.5, 2.5), a: 0.5, h: r(0.6, 1.0), b: 0.6, v: vi('伸手'), tug: true });   // 孩子拽大人
      if (talk) ev.push({ t0: talk.t0 + 0.2, a: 0.6, h: talk.d - 0.6, b: 0.7, v: vi('说话') });
    }
    // 事件不重叠：按开始时间排，后一个推到前一个结束之后
    ev.sort((a, b) => a.t0 - b.t0);
    for (let i = 1; i < ev.length; i++) { const p = ev[i - 1], e = p.t0 + p.a + (isFinite(p.h) ? p.h + p.b : 0); if (!isFinite(p.h)) { ev.splice(i); break; } if (ev[i].t0 < e) ev[i].t0 = e + 0.1; }
    S.arms = ev.filter((e) => e.v >= 0);
    // ---- 挪一下脚（小动作）：一只脚迈出去，停一会儿再迈回来
    const shuffle = !guard && pp.act === 'stand' && Rp() < 0.35 * calm ? { t0: r(0.3, 6.0), foot: Rp() < 0.5 ? 0 : 1, dx: r(-0.1, 0.12), dz: r(-0.06, 0.06), hold: r(1.6, 2.6) } : null;
    // ---- 避让：马到前约 1.2 秒上身先往后一闪（惊吓，快），接着两步退开（每步 0.5–0.55 秒）；马过去 1.6–2.6 秒后六成的人两步走回原位（每步 0.65 秒），其余站在新位置目送
    let away = null;
    if (type === 'big' && (dMin < 2.55 || bendOuter && dMin < 4) && pp.act === 'stand') {
      const ax = pp.pos.x - near.px, az = pp.pos.z - near.pz, an = Math.hypot(ax, az) || 1;
      const c = Math.cos(pp.yaw0), s = Math.sin(pp.yaw0);
      const lx = (ax / an) * c - (az / an) * s, lz = (ax / an) * s + (az / an) * c;    // 世界 → 自身坐标
      const D = Math.min(0.45, r(0.3, 0.42) * (bendOuter ? 1.15 : 1)) * (child ? 0.8 : 1);
      const retAt = tArr + r(1.6, 2.8);
      away = { lx, lz, D, tS: tArr - r(1.15, 1.45), ret: Rp() < 0.6 ? Math.min(retAt, Math.max(tArr + 1.2, SHOT.DURATION - 1.9)) : null };   // 晚到的人回位也提前到镜头里
      if (pp.parent && pp.parent.script && pp.parent.script.away) away.tS = pp.parent.script.away.tS - 0.1;   // 孩子被大人往回拉
    }
    S.away = away;
    // ---- 张望：远处 / 被挡住的人探身、往旁边跨半步（真的迈一步）；门口平台和台阶上的人往前探
    const crane = (type === 'big' || type === 'follow') && !away && pp.act === 'stand' && (dMin > 6 || /台阶|平台/.test(pp.spot.note || '')) && Rp() < 0.6
      ? { t0: tNotice + r(0.3, 0.9), lean: r(0.06, 0.14) * (child ? 1.4 : 1), side: (Rp() < 0.5 ? -1 : 1) * r(0.12, 0.2), h: r(1.8, 3.5), back: Rp() < 0.5 } : null;
    // 原地的探身：跨步不在这里，交给下面的迈步
    const sd = pp.seed * 13 + 5;
    // ---- 演头（第一遍，身体不转）：只为了决定什么时候要挪脚转身
    const headPass = (bodyAt, ch) => {
      let hy = 0, hp = 0, vy = 0, vp = 0, turnAt = -1, turnBy = 0, over = 0;
      for (let i = 0; i < NB; i++) {
        const t = i / BAKE, body = bodyAt ? bodyAt[i] : 0;
        let iy = (0.07 + 0.1 * calm) * fbm(t * 0.22 * (0.6 + calm * 0.5), sd), ip = -0.04 + 0.05 * fbm(t * 0.17, sd + 11);
        if (pp.act === 'lean') ip -= 0.35;
        const nbYaw = () => { const q = pp.nb; const dx = q.pos.x - pp.pos.x, dz = q.pos.z - pp.pos.z; return wrap(Math.atan2(-dz, dx) - (pp.yaw0 + body)); };
        if (idleGlance && pp.nb) { const w = env(t, idleGlance.t0, 0.5, idleGlance.d, 0.6) * (1 - s5((t - tNotice) / 0.3)); iy += (clamp(nbYaw(), -1.4, 1.4) - iy) * w; }
        riderAt(t, _r3);
        const eyY = pp.pos.y + f.eye, dxh = _r3[0] - pp.pos.x, dzh = _r3[2] - pp.pos.z;
        let my = wrap(Math.atan2(-dzh, dxh) - (pp.yaw0 + body)), mp = Math.atan2(_r3[1] - eyY, Math.hypot(dxh, dzh));
        const w = isFinite(tNotice) ? lookW(t) : 0;
        if (talk && pp.nb) { const tw = env(t, talk.t0, 0.45, talk.d, 0.6); my += (nbYaw() - my) * tw; mp += (0.02 - mp) * tw; }
        let ty = iy + (wrap(my - iy)) * w, tp = ip + (mp - ip) * w;
        ty = clamp(ty, -1.75, 1.75); tp = clamp(tp, -0.6, 0.45);
        if (!bodyAt && turnAt < 0 && (type === 'follow' || type === 'big') && !away && pp.act === 'stand' && Math.abs(ty) > 95 * D2R && w > 0.8) {
          over += 1 / BAKE; if (over > 0.3) { turnAt = t; turnBy = Math.sign(ty) * Math.min(80 * D2R, Math.abs(ty) - 45 * D2R); }
        } else if (turnAt < 0) over = 0;
        const ay = om * om * (ty - hy) - 2 * om * vy, ap = om * om * (tp - hp) - 2 * om * vp;
        vy = clamp(vy + ay / BAKE, -vmax, vmax); vp = clamp(vp + ap / BAKE, -vmax * 0.6, vmax * 0.6);
        hy += vy / BAKE; hp += vp / BAKE;
        if (ch) { ch.hy[i] = hy; ch.hp[i] = hp; ch.torso[i] = (type === 'big' || type === 'follow') ? 0.18 * hy * w : 0; }
      }
      return { turnAt, turnBy };
    };
    const turn = headPass(null, null);

    // ---- 迈步的排程：一个人同一时刻只有一只脚在空中；每个"挪位置"的动作都拆成一步一步
    // 脚的位置都在"基准坐标"里（建人时的朝向 yaw0、原点在 group 原点，米）。
    const sc = f.spec.scale, L = f.spec.legS, sup = f.spec.support, kSup = (sup + 1) / 2, kFree = 1 - kSup;
    const base = [[0, 0], [0, 0]];
    base[kSup] = [0, sup * 0.10 * sc]; base[kFree] = [0.10 * L * sc, -sup * 0.15 * sc];
    const st = [[...base[0], 0], [...base[1], 0]];         // 规划中两只脚的当前状态 [x, z, 角]
    const steps = [];                                       // { k, t0, dur, from, to, h }
    let busy = -10;
    const stepT = (adult) => (child ? 0.45 : adult);
    /** 排一步：k 号脚从规划中的当前位置迈到 (x, z, 角)。不早于 t0，也不早于上一步落地后 gap 秒。返回落地时刻。 */
    const step = (k, t0, x, z, a, dur, h, gap = r(0.1, 0.25)) => {
      const s0 = Math.max(t0, busy + gap), d = stepT(dur);
      steps.push({ k, t0: s0, dur: d, from: st[k].slice(), to: [x, z, a], h });
      st[k] = [x, z, a]; busy = s0 + d; return busy;
    };
    const rot = (p, a) => [p[0] * Math.cos(a) + p[1] * Math.sin(a), -p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    // 按开始时间排的动作
    const acts = [];
    if (away) acts.push({ t: away.tS + 0.12, fn: () => {
      // 先撤离马远的那只脚（它已经在退的方向上），重心跟过去，另一只脚并回来
      const dA = st[0][0] * away.lx + st[0][1] * away.lz, dB = st[1][0] * away.lx + st[1][1] * away.lz, A = dA >= dB ? 0 : 1, B = 1 - A;
      const mv = (k, f) => [st[k][0] + away.lx * away.D * f, st[k][1] + away.lz * away.D * f, st[k][2]];
      let p = mv(A, 1); step(A, away.tS + 0.12, p[0], p[1], p[2], 0.55, 0.06, 0);
      p = mv(B, 1); step(B, 0, p[0], p[1], p[2], 0.5, 0.055, 0.12);
      if (away.ret) {
        p = mv(B, -1); step(B, away.ret, p[0], p[1], p[2], 0.65, 0.045);
        p = mv(A, -1); step(A, 0, p[0], p[1], p[2], 0.65, 0.045, r(0.15, 0.3));
      }
    } });
    const turnGo = turn.turnAt + r(0.3, 0.9);                 // 头和上身先转，0.3–0.9 秒后才开始挪脚（每人不同，相邻的人不同步）
    if (turn.turnAt >= 0) acts.push({ t: turnGo, fn: () => {
      // 先转头和上身（已在头的演算里），再迈步：转向那一侧的脚先外旋迈一小步，身体转过去，另一只脚跟上
      const D = turn.turnBy, A = D > 0 ? 0 : 1, B = 1 - A;
      let p = rot(st[A], D * 0.55); step(A, turnGo, p[0], p[1], st[A][2] + D * 0.55, 0.6, 0.045, 0);
      p = rot(st[B], D); step(B, 0, p[0], p[1], st[B][2] + D, 0.6, 0.045);
      if (Math.abs(D) > 0.6) step(A, 0, ...rot(st[A], D * 0.45), st[A][2] + D * 0.45, 0.55, 0.04);
    } });
    if (crane) acts.push({ t: crane.t0 + 0.2, fn: () => {
      const k = crane.side > 0 ? 1 : 0;
      step(k, crane.t0 + 0.2, st[k][0], st[k][1] + crane.side, st[k][2], 0.6, 0.04);
      if (crane.back) step(k, crane.t0 + 0.2 + crane.h, st[k][0], st[k][1] - crane.side, st[k][2], 0.65, 0.035);
    } });
    if (shuffle) acts.push({ t: shuffle.t0, fn: () => {
      const k = shuffle.foot;
      step(k, shuffle.t0, st[k][0] + shuffle.dx, st[k][1] + shuffle.dz, st[k][2], 0.5, 0.035);
      step(k, shuffle.t0 + shuffle.hold, st[k][0] - shuffle.dx, st[k][1] - shuffle.dz, st[k][2], 0.55, 0.03);
    } });
    acts.sort((a, b) => a.t - b.t).forEach((x) => x.fn());
    S.steps = steps.map((s) => ({ k: s.k, t0: +s.t0.toFixed(2), dur: s.dur }));

    // ---- 由迈步表求每一时刻：两只脚（位置、角度、抬起）、骨盆（落地前后才把重心送过去）、身体转角（跟着脚、略滞后）
    const ch = {}; for (const k of CH) ch[k] = new Float32Array(NB);
    const footAt = (k, t, out) => {   // out = [x, z, 角, 抬起, 支撑位置 x, z]（支撑位置：落地前 0.15 秒起到落地后 0.55 秒才过渡到新位置）
      // 每一步的贡献相加（之前为 0、之后为全部），所以无论几步首尾相接都是连续的
      let x = base[k][0], z = base[k][1], a = 0, lift = 0, sx = x, sz = z;
      for (const s of steps) {
        if (s.k !== k || t < s.t0 - 0.2) continue;
        const u = (t - s.t0) / s.dur, m = u >= 1 ? 1 : s5((u - 0.18) / 0.64);   // 前 18% 只是脚跟离地、后 18% 只是落下：这两段水平不动
        const dx = s.to[0] - s.from[0], dz = s.to[1] - s.from[1], da = s.to[2] - s.from[2];
        x += dx * m; z += dz * m; a += da * m;
        if (u > 0 && u < 1) lift += s.h * Math.pow(Math.sin(Math.PI * u), 1.5);
        const w = s5((t - s.t0 - s.dur + 0.15) / 0.7);
        sx += dx * w; sz += dz * w;
      }
      out[0] = x; out[1] = z; out[2] = a; out[3] = lift; out[4] = sx; out[5] = sz; return out;
    };
    const F0 = new Float64Array(6), F1 = new Float64Array(6);
    const Hx = new Float64Array(NB), Hz = new Float64Array(NB), Ba = new Float64Array(NB);
    const bm = [(base[0][0] + base[1][0]) / 2, (base[0][1] + base[1][1]) / 2];
    let B = 0, Bv = 0;
    for (let i = 0; i < NB; i++) {
      const t = i / BAKE;
      footAt(0, t, F0); footAt(1, t, F1);
      Hx[i] = (F0[4] + F1[4]) / 2 - bm[0]; Hz[i] = (F0[5] + F1[5]) / 2 - bm[1];
      // 身体转角：跟着两只脚的平均角，弹簧（略滞后、不过冲）
      const tgt = (F0[2] + F1[2]) / 2, om2 = 6;
      Bv += (om2 * om2 * (tgt - B) - 2 * om2 * Bv) / BAKE; B += Bv / BAKE; Ba[i] = B;
    }
    // 第二遍演头：用真实的身体转角
    headPass(Ba, ch);
    // 上身的惯性：骨盆往前 / 后加速时上身滞后，停下时往前冲一点再收回（欠阻尼弹簧，ζ = 0.45）
    let th = 0, tv = 0;
    const wts = [], wsup = f.spec.support;
    { let t = -r(0, 3), w = wsup * r(0.6, 1); while (t < TB + 1) { const hold = r(1.5, 5) / Math.max(0.5, calm), mv = r(0.8, 1.4); wts.push({ t, w, hold, mv }); t += hold + mv; w = (Rp() < 0.75 ? -Math.sign(w) : Math.sign(w)) * r(0.5, 1); } }
    const weightAt = (t) => { let i = 0; while (i + 1 < wts.length && wts[i + 1].t <= t) i++; const a = wts[i], b = wts[i + 1] || a; const k = s5((t - a.t - a.hold) / a.mv); return a.w + (b.w - a.w) * k; };
    for (let i = 0; i < NB; i++) {
      const t = i / BAKE, Bi = Ba[i], c = Math.cos(Bi), s = Math.sin(Bi);
      footAt(0, t, F0); footAt(1, t, F1);
      // 骨盆加速度（沿身体朝前的方向）
      const i0 = Math.max(0, i - 1), i1 = Math.min(NB - 1, i + 1);
      const ax = (Hx[i1] - 2 * Hx[i] + Hx[i0]) * BAKE * BAKE, az = (Hz[i1] - 2 * Hz[i] + Hz[i0]) * BAKE * BAKE;
      const aF = ax * c - az * s;
      const omL = 9, zt = 0.45;
      tv += (-omL * omL * th - 2 * zt * omL * tv - 0.06 * aF) / BAKE; th += tv / BAKE;
      // 重心：迈步前 0.4 秒压到支撑脚上，落地后 0.4 秒回到平时的重心转移
      let wgt = weightAt(t), hyy = 0;
      for (const sp of steps) {
        const e = clamp(Math.min((t - sp.t0 + 0.4) / 0.4, (sp.t0 + sp.dur + 0.4 - t) / 0.4), 0, 1), k = s5(e);
        if (k > 0) { wgt += ((sp.k === 0 ? 1 : -1) * 0.75 - wgt) * k; }
        const u = (t - sp.t0) / sp.dur;
        if (u > 0 && u < 1) hyy -= 0.014 * Math.sin(Math.PI * u);                                // 迈步时骨盆略沉
        const v = (t - sp.t0 - sp.dur) / 0.35; if (v > 0 && v < 1) hyy -= 0.006 * Math.sin(Math.PI * v);   // 落地后的一点回弹
      }
      ch.wgt[i] = wgt; ch.body[i] = Bi;
      // 局部（group 的朝向 = yaw0 + B）里的脚与骨盆
      const toLocal = (x, z) => [x * Math.cos(-Bi) + z * Math.sin(-Bi), -x * Math.sin(-Bi) + z * Math.cos(-Bi)];
      for (const [k, Fk, cx, cz, cl, ca] of [[0, F0, 'f0x', 'f0z', 'f0l', 'f0a'], [1, F1, 'f1x', 'f1z', 'f1l', 'f1a']]) {
        const a = Fk[2] - Bi, loc = toLocal(Fk[0], Fk[1]), rb = rot(base[k], a);
        ch[cx][i] = loc[0] - rb[0]; ch[cz][i] = loc[1] - rb[1]; ch[cl][i] = Fk[3]; ch[ca][i] = a;
      }
      const hl = toLocal(Hx[i], Hz[i]);
      ch.hipX[i] = hl[0]; ch.hipZ[i] = hl[1];
      // 前倾：避让的惊吓（快）+ 马过去后探身目送 + 张望的探身 + 上身惯性
      let lean = th;
      if (away) {
        lean += -0.12 * (s5((t - away.tS) / 0.35) - s5((t - tArr - 0.2) / 0.9));
        lean += 0.08 * env(t, tArr + 0.5, 0.7, 1.4, 1.1);
      }
      if (crane) { const k = env(t, crane.t0, 0.8, crane.h, 1.1); lean += crane.lean * k; hyy += 0.022 * k; }
      if (type === 'guard' || type === 'still') lean *= 0.3;
      ch.lean[i] = lean; ch.hipY[i] = hyy;
    }
    S.ch = ch; S.om = om; S.vmax = vmax; S.wMax = wMax; S.talk = talk; S.crane = !!crane; S.turn = turn.turnAt >= 0 ? +turn.turnAt.toFixed(2) : null;
  }

  // ---------------- 每帧
  const _ri = { i: 0, w: 0 };
  const sampleIdx = (t) => { const f = clamp(t, 0, TB) * BAKE, i = Math.min(NB - 2, Math.floor(f)); _ri.i = i; _ri.w = f - i; return _ri; };
  const lerpCh = (a, s) => a[s.i] + (a[s.i + 1] - a[s.i]) * s.w;
  function poseStatic(pp, t) {
    const S = pp.script, ch = S.ch, P = pp.params, s = sampleIdx(t);
    const body = lerpCh(ch.body, s);
    if (body !== 0 || pp.fig.group.rotation.y !== pp.yaw0) {
      pp.yaw = pp.yaw0 + body; pp.fig.group.rotation.y = pp.yaw; pp.st.c = Math.cos(pp.yaw); pp.st.s = Math.sin(pp.yaw);
    }
    P.t = t; P.headYaw = lerpCh(ch.hy, s); P.headPitch = lerpCh(ch.hp, s); P.lean = lerpCh(ch.lean, s); P.torso = lerpCh(ch.torso, s);
    P.hip[0] = lerpCh(ch.hipX, s); P.hip[1] = lerpCh(ch.hipZ, s); P.hip[2] = lerpCh(ch.hipY, s);
    const F0 = P.foot[0], F1 = P.foot[1];
    F0[0] = lerpCh(ch.f0x, s); F0[1] = lerpCh(ch.f0z, s); F0[2] = lerpCh(ch.f0l, s); F0[3] = lerpCh(ch.f0a, s);
    F1[0] = lerpCh(ch.f1x, s); F1[1] = lerpCh(ch.f1z, s); F1[2] = lerpCh(ch.f1l, s); F1[3] = lerpCh(ch.f1a, s);
    P.weight = lerpCh(ch.wgt, s);
    // 手臂：基础姿势 + 正在进行的事件
    let v = pp.armBase, vb = null, w = 0;
    for (let k = 0; k < S.arms.length; k++) {
      const e = S.arms[k];
      if (t < e.t0) break;
      if (!isFinite(e.h)) { const kk = s5((t - e.t0) / e.a); if (kk >= 1) v = e.v; else { vb = e.v; w = kk; } continue; }
      const kk = env(t, e.t0, e.a, e.h, e.b); if (kk > 0) { vb = e.v; w = kk; }
    }
    if (pp.act === 'sit') { P.variant = pp.sitVariant; P.armB = null; P.armW = 0; }
    else { P.variant = v; P.armB = vb; P.armW = w; }
    pp.fig.pose(P);
  }
  const _ru = { x: 0, z: 0, y: 0, s: 0, k: 0, hy: 0 };
  function routeAt(pp, t) {
    const r = pp.route, sm = sampleIdx(t), L = (a) => a[sm.i] + (a[sm.i + 1] - a[sm.i]) * sm.w;
    _ru.x = L(r.X); _ru.z = L(r.Z); _ru.s = L(r.S); _ru.k = L(r.K); _ru.hy = L(r.HY);
    _ru.y = r.Y[sm.i] + wrap(r.Y[sm.i + 1] - r.Y[sm.i]) * sm.w;
    if (t > TB) { const ex = (t - TB) * pp.plan.v; _ru.x += Math.cos(_ru.y) * ex; _ru.z -= Math.sin(_ru.y) * ex; _ru.s += ex; }
    return _ru;
  }
  /** 路线表上走过路程 s 时的位置与朝向（按路程反查时间再插值），写进 out = [x, z, 朝向]。 */
  const atS = (pp, s, out) => {
    const r = pp.route, S = r.S;
    if (s <= S[0]) { out[0] = r.X[0]; out[1] = r.Z[0]; out[2] = r.Y[0]; return out; }
    if (s >= S[NB - 1]) { const e = s - S[NB - 1], y = r.Y[NB - 1]; out[0] = r.X[NB - 1] + Math.cos(y) * e; out[1] = r.Z[NB - 1] - Math.sin(y) * e; out[2] = y; return out; }
    let lo = 0, hi = NB - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const w = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo]);
    out[0] = r.X[lo] + (r.X[hi] - r.X[lo]) * w; out[1] = r.Z[lo] + (r.Z[hi] - r.Z[lo]) * w; out[2] = r.Y[lo] + wrap(r.Y[hi] - r.Y[lo]) * w; return out;
  };
  const _n = [0, 0, 0];
  /**
   * 跑的人每一步的落脚点：着地那一刻（路程 s_n）人在路线上的位置和朝向 + 步态里前脚掌着地的位置（自身坐标），得到世界坐标里的一点；
   * 之后整个着地期都把脚钉在这一点（换算回当前的自身坐标传给 pose 的 plant）。让马时横向挪开，脚是一步一步落到新的横向位置上的。
   */
  function plantFor(pp, s, cur, k, out) {
    const sc = pp.fig.spec.scale, L = pp.fig.spec.legS, strideM = pp.fig.stride.run, off = pp.phaseOff;
    const n = Math.floor(s / strideM + off + (k === 0 ? 0.5 : 0)), sn = (n - off - (k === 0 ? 0.5 : 0)) * strideM;
    atS(pp, sn, _n);
    const lx = GAIT.run.td * L * sc, lz = (k === 0 ? -1 : 1) * GAIT.run.width * sc;
    const wx = _n[0] + lx * Math.cos(_n[2]) + lz * Math.sin(_n[2]), wz = _n[1] - lx * Math.sin(_n[2]) + lz * Math.cos(_n[2]);
    const dx = wx - cur[0], dz = wz - cur[1], c = Math.cos(-cur[2]), sn2 = Math.sin(-cur[2]);
    out[0] = (dx * c + dz * sn2) / sc; out[1] = (-dx * sn2 + dz * c) / sc; out[2] = wrap(_n[2] - cur[2]);
    return out;
  }
  const _cur = [0, 0, 0];
  function poseRunner(pp, t) {
    const q = routeAt(pp, t);
    pp.pos.set(q.x, set.groundY(q.x, q.z), q.z); pp.yaw = q.y;
    pp.fig.group.position.copy(pp.pos); pp.fig.group.rotation.set(0, pp.yaw, 0);
    pp.st.px = pp.pos.x; pp.st.py = pp.pos.y; pp.st.pz = pp.pos.z; pp.st.c = Math.cos(pp.yaw); pp.st.s = Math.sin(pp.yaw);
    const P = pp.params;
    P.action = 'run'; P.phase = (q.s / pp.fig.stride.run + pp.phaseOff) % 1; P.turn = q.k; P.headYaw = q.hy; P.headPitch = 0;
    _cur[0] = pp.pos.x; _cur[1] = pp.pos.z; _cur[2] = pp.yaw;
    plantFor(pp, q.s, _cur, 0, P.plant[0]); plantFor(pp, q.s, _cur, 1, P.plant[1]);
    pp.fig.pose(P);
    pp.eye.set(pp.pos.x, pp.pos.y + pp.fig.eye, pp.pos.z);
  }
  for (const pp of statics) { pp.fig.group.position.copy(pp.pos); pp.fig.group.rotation.set(0, pp.yaw0, 0); }

  function update(t) {
    for (const pp of statics) poseStatic(pp, t);
    for (const pp of runners) poseRunner(pp, t);
  }
  update(0);

  // ---------------- 合批（docs/street-performance.md 第 4.1 节的 a / b）
  //   'off'       每人按材质 2–4 个 SkinnedMesh（原样）
  //   'merged'    每人一个 SkinnedMesh：部件合成一个几何体，颜色 / 粗糙度 / 金属度放顶点属性，所有人共用一个材质
  //   'instanced' 同一种部件组合的人一次绘制：所有人的骨骼矩阵每帧拼进一张浮点贴图，顶点着色器按实例号取；投影的深度材质注入同样的蒙皮
  const batch = { mode: 'off', meshes: [] };
  setupBatch(batchMode);
  function setupBatch(mode) {
    if (mode === 'off') return;
    // 部件按材质编号排：three.js 画不透明物体时先按材质编号排序，合并后保持同样的先后，深度相等处谁盖住谁才和原来一样
    const parts = people.map((pp) => pp.fig.group.children.filter((o) => o.isSkinnedMesh).sort((a, b) => a.material.id - b.material.id));
    const keyOf = (list) => list.map((m) => m.geometry.uuid + ':' + m.material.uuid).join('|');
    const merged = new Map();
    for (const list of parts) { const k = keyOf(list); if (!merged.has(k)) merged.set(k, mergeParts(list)); }
    if (mode === 'merged') {
      for (let i = 0; i < people.length; i++) {
        const list = parts[i], m = new THREE.SkinnedMesh(merged.get(keyOf(list)), MAT_MERGED);
        const g = people[i].fig.group;
        g.add(m); m.bind(list[0].skeleton, list[0].bindMatrix);
        m.boundingSphere = list[0].boundingSphere; m.castShadow = true; m.receiveShadow = true;
        for (const o of list) g.remove(o);
        batch.meshes.push(m);
      }
      batch.mode = 'merged';
      return;
    }
    // instanced
    const skels = parts.map((list) => list[0].skeleton), NBONE = skels[0].bones.length;
    const size = Math.ceil(Math.sqrt(people.length * NBONE * 4) / 4) * 4;
    const data = new Float32Array(size * size * 4);
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
    mat.onBeforeCompile = instInject(tex, NBONE, true); mat.customProgramCacheKey = () => 'crowd-instanced-' + NBONE;
    const dep = new THREE.MeshDepthMaterial();
    dep.onBeforeCompile = instInject(tex, NBONE, false); dep.customProgramCacheKey = () => 'crowd-instanced-depth-' + NBONE;
    const groups = new Map();
    parts.forEach((list, i) => { const k = keyOf(list); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
    // 每帧（阴影那一遍之前）从骨头重拼一次骨骼贴图：按渲染器的帧号去重，主画面那一遍不重复拼
    let lastFrame = -1;
    const upload = (renderer) => {
      const fr = renderer.info.render.frame;
      if (fr === lastFrame) return;
      lastFrame = fr;
      for (let i = 0; i < skels.length; i++) { skels[i].update(); data.set(skels[i].boneMatrices.subarray(0, NBONE * 16), i * NBONE * 16); }
      tex.needsUpdate = true;
    };
    for (const [k, ids] of groups) {
      const src = merged.get(k), g = new THREE.InstancedBufferGeometry();
      for (const a of Object.keys(src.attributes)) g.setAttribute(a, src.attributes[a]);
      g.setIndex(src.index); g.instanceCount = ids.length;
      g.setAttribute('aInst', new THREE.InstancedBufferAttribute(new Float32Array(ids), 1));
      const m = new THREE.Mesh(g, mat);
      m.name = 'crowd-instanced-' + ids.length; m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = dep;
      m.frustumCulled = false;                       // 实例散在整条街上：不做整体剔除（逐人剔除本来就没了）
      m.matrixAutoUpdate = false;                    // 顶点已经是世界坐标（骨骼矩阵 = 骨头的世界矩阵 × 逆绑定矩阵）
      m.onBeforeShadow = (r) => upload(r); m.onBeforeRender = (r) => upload(r);
      group.add(m); batch.meshes.push(m);
    }
    for (let i = 0; i < people.length; i++) for (const o of parts[i]) people[i].fig.group.remove(o);
    batch.mode = 'instanced'; batch.groups = groups.size; batch.texSize = size;
  }
  for (const pp of statics) { pp.fig.group.updateMatrixWorld(true); pp.fig.joints.eye.getWorldPosition(pp.eye); }

  // ---------------- 自检
  /** 站着的人离马的路线 ≥ 1.6 米（含退步之后的位置）；跑动的人任何时刻离马 ≥ 2 米、离站着的人和彼此 ≥ 0.6 米、不出街面。 */
  function check(dt = 0.02) {
    const res = { standMin: Infinity, runHorseMin: Infinity, runPersonMin: Infinity, runRunMin: Infinity, bad: [] };
    const worst = new Map(), note = (key, msg, v) => { if (!worst.has(key) || worst.get(key).v > v) worst.set(key, { msg, v }); };
    for (const pp of statics) {
      if (pp.act === 'lean') continue;
      const n = nearest(pp.pos.x, pp.pos.z);
      res.standMin = Math.min(res.standMin, n.dist);
      if (n.dist < 1.6) note('s' + pp.seed, `站着的人离马的路线 ${n.dist.toFixed(2)} 米：${pp.kind}（${pp.spot.note}）`, n.dist);
    }
    const pos = runners.map(() => [0, 0]);
    for (let t = 0; t <= SHOT.DURATION + 1e-9; t += dt) {
      runners.forEach((pp, i) => { const q = routeAt(pp, t); pos[i][0] = q.x; pos[i][1] = q.z; });
      runners.forEach((pp, i) => {
        const [x, z] = pos[i], hd = horseDist(t, x, z);
        res.runHorseMin = Math.min(res.runHorseMin, hd);
        if (hd < 2) note('h' + i, `跑动的人 ${i}（${pp.spot.note}）在 t = ${t.toFixed(2)} 离马 ${hd.toFixed(2)} 米`, hd);
        for (const q of statics) {
          if (q.act === 'lean') continue;
          const d = Math.hypot(q.pos.x - x, q.pos.z - z);
          res.runPersonMin = Math.min(res.runPersonMin, d);
          if (d < 0.6) note('p' + i + '/' + q.seed, `跑动的人 ${i} 在 t = ${t.toFixed(2)} 穿过 ${q.kind}（${q.spot.note}）${d.toFixed(2)} 米`, d);
        }
        for (let j = i + 1; j < runners.length; j++) {
          const d = Math.hypot(pos[j][0] - x, pos[j][1] - z);
          res.runRunMin = Math.min(res.runRunMin, d);
          if (d < 0.6) note('r' + i + '/' + j, `跑动的人 ${i} 与 ${j} 在 t = ${t.toFixed(2)} 相距 ${d.toFixed(2)} 米`, d);
        }
        if (!inStreet(x, z, 0.3)) note('w' + i, `跑动的人 ${i} 在 t = ${t.toFixed(2)} 出了街面（穿墙）`, 0);
        { let up = 0; for (const [ox, oz] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) up = Math.max(up, set.groundY(x + ox, z + oz) - set.roadY(x + ox, z + oz));
          if (up > 0.02) note('u' + i, `跑动的人 ${i} 在 t = ${t.toFixed(2)} 跑到门口平台 / 台阶上（高 ${up.toFixed(2)} 米）`, -up); }
      });
    }
    for (const v of worst.values()) res.bad.push(v.msg);
    Object.assign(res, slipCheck());
    for (const k of ['standMin', 'runHorseMin', 'runPersonMin', 'runRunMin']) res[k] = +res[k].toFixed(2);
    return res;
  }

  /**
   * "滑"的自检：对每个站着 / 坐着的人、全程每 1/120 秒，把人摆好后量两只脚的脚掌和脚跟离地多高、水平走了多快。
   * 离地不到 1 厘米的脚，水平速度应 ≈ 0（钉在地上）；同时报告骨盆的最大水平速度、同一时刻正在迈步（有脚离地 > 1 厘米）的人数的最大值。
   */
  function slipCheck(dt = 1 / 120) {
    const V = THREE.Vector3, ball = new V(), heel = new V(), pel = new V();
    const sole = (pp, k, out) => {
      const foot = pp.fig.limbs.leg[k][2];
      ball.set(0.13, -0.08, 0).applyMatrix4(foot.matrixWorld); heel.set(-0.05, -0.08, 0).applyMatrix4(foot.matrixWorld);
      const gb = ball.y - set.groundY(ball.x, ball.z), gh = heel.y - set.groundY(heel.x, heel.z);
      out[0] = ball.x; out[1] = ball.z; out[2] = gb; out[3] = heel.x; out[4] = heel.z; out[5] = gh;
    };
    const who = statics.filter((p) => p.act !== 'lean');
    const prev = who.map(() => [new Float64Array(6), new Float64Array(6), new Float64Array(2)]);
    const cur = [new Float64Array(6), new Float64Array(6)];
    let footMax = 0, footWho = '', pelMax = 0, pelWho = '', stepMax = 0, stepT = 0;
    for (let n = 0; n * dt <= SHOT.DURATION + 1e-9; n++) {
      const t = n * dt;
      update(t);
      let stepping = 0;
      who.forEach((pp, i) => {
        pp.fig.group.updateMatrixWorld(true);
        let lifted = false;
        for (let k = 0; k < 2; k++) {
          sole(pp, k, cur[k]);
          const P = prev[i][k];
          if (n > 0) {
            for (const [o, h] of [[0, 2], [3, 5]]) {
              if (Math.min(cur[k][h], P[h]) < 0.01) {
                const v = Math.hypot(cur[k][o] - P[o], cur[k][o + 1] - P[o + 1]) / dt;
                if (v > footMax) { footMax = v; footWho = `${pp.kind}（${pp.spot.note}）t = ${t.toFixed(3)}`; }
              }
            }
          }
          if (Math.min(cur[k][2], cur[k][5]) > 0.01) lifted = true;
          P.set(cur[k]);
        }
        if (lifted) stepping++;
        pp.fig.joints.pelvis.getWorldPosition(pel);
        const Q = prev[i][2];
        if (n > 0) { const v = Math.hypot(pel.x - Q[0], pel.z - Q[1]) / dt; if (v > pelMax) { pelMax = v; pelWho = `${pp.kind}（${pp.spot.note}）t = ${t.toFixed(3)}`; } }
        Q[0] = pel.x; Q[1] = pel.z;
      });
      if (stepping > stepMax) { stepMax = stepping; stepT = t; }
    }
    return { footSlipMax: +(footMax * 100).toFixed(2) + ' cm/s', footSlipWho: footWho, pelvisMax: +(pelMax * 100).toFixed(1) + ' cm/s', pelvisWho: pelWho, steppingMax: stepMax, steppingT: +stepT.toFixed(2) };
  }

  /** 统计：人数、各种人、各类反应的人数、网格数、三角形数。 */
  function stats() {
    const byKind = {}, byType = {}, arms = {};
    let meshes = 0, tris = 0;
    for (const pp of people) {
      const k = pp.kind === 'tunic' && pp.fig.spec.scale < 0.9 ? 'boy' : pp.kind; byKind[k] = (byKind[k] || 0) + 1;
      if (pp.script) byType[pp.script.type] = (byType[pp.script.type] || 0) + 1;
      if (pp.script && pp.act === 'stand' && pp.kind !== 'guard') { const n = pp.fig.variants[pp.armBase]; arms[n] = (arms[n] || 0) + 1; }
      meshes += pp.fig.stats.meshes; tris += pp.fig.stats.triangles;
    }
    return { count: people.length, byKind, byType, arms, meshes, triangles: tris, lMid0: +lMid0.toFixed(2) };
  }
  /** 某个人的转头曲线（每 step 秒一个值，度）：给出图用。 */
  function curves(i, step = 0.25) {
    const pp = people[i], out = [];
    for (let t = 0; t <= SHOT.DURATION + 1e-9; t += step) { const s = sampleIdx(t); out.push(+(lerpCh(pp.script.ch.hy, s) / D2R).toFixed(1)); }
    return out;
  }

  /** 调试用：马的路线（深色细条）和跑动的人的路线（浅色细条），贴在地面上。 */
  function debugPaths() {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 0.04, 1);
    const seg = (x0, z0, x1, z1, w, mat) => {
      const m = new THREE.Mesh(box, mat), len = Math.hypot(x1 - x0, z1 - z0);
      m.scale.set(len, 1, w); m.position.set((x0 + x1) / 2, Math.max(set.roadY(x0, z0), set.roadY(x1, z1)) + 0.06, (z0 + z1) / 2);
      m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); g.add(m);
    };
    for (let i = I0; i + 20 <= I1; i += 20) seg(PX[i], PZ[i], PX[i + 20], PZ[i + 20], 0.25, CLAY.dark);
    for (const pp of runners) { const { X, Z } = pp.route; for (let i = 0; i + 15 < NB; i += 15) seg(X[i], Z[i], X[i + 15], Z[i + 15], 0.12, CLAY.clothLight); }
    return g;
  }

  return { group, update, count: people.length, people, runners, statics, check, slipCheck, stats, curves, debugPaths, rail, horseDist, batch };
}

/**
 * 敞廊栏杆的位置与高度：照 arches.js 的 makeLoggia 和 facade.js 的种子规则重算（只读，不改它们）。
 * 返回 { z（栏杆中线在墙面里的深度，负）, h（栏杆高，从敞廊地面量）, floor（敞廊地面比墙板底边高多少） }。
 */
function loggiaRail(s) {
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100000 + 1; };
  const house = s.id.slice(0, s.id.lastIndexOf('.')), seed = hash(house + '/loggia'), R = rng(seed);
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const n = Math.round(cl(s.bays || 1, 1, 4)), bay = cl(s.w / (s.bays || 1), 2.2, 3.8), h = cl(s.h ?? DIM.panel.loggia.h, 3.0, 4.5);
  R(); const hasRing = R() < 0.65; R();
  const yf = 0.22;
  let a = cl(0.18 * bay, 0.42, 0.6), rw = hasRing ? cl(0.06 * bay, 0.14, 0.2) : 0;
  const r = Math.min((bay - a) / 2, h - 0.22 - rw - (yf + 1.35));
  a = bay - 2 * r; rw = Math.min(rw, a / 2 - 0.03);
  const t = Math.min(a, 0.55), spring = Math.min(yf + 2.35, h - 0.22 - rw - r);
  const railH = Math.min(0.95 + R() * 0.15, spring - yf - 0.4);
  void n;
  return { z: -t / 2, h: railH, floor: yf };
}
