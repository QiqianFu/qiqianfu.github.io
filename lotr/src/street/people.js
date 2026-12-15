// 街道上的人：五种路人（士兵、长袍居民、妇女、短衣男人、孩子）的素模与姿势。
// 抽象程度和远景里的甘道夫一样：胶囊、椭球、旋转体拼出来的人形，不上色、不做脸；特征全靠轮廓
// （高而收尖的头盔、宽肩甲、甲裙、长矛；到脚踝的长袍与兜帽斗篷；宽裙摆与头巾；到膝的短衣与露出的小腿；大头的孩子）。
//
// 坐标（与 rider.js、stage.js 相同）：米，y 向上；人自身 +x 朝前，+z 是右手侧，原点在两脚之间的地面。
//
// 做法：每个人是一副骨架（THREE.Bone，见 BONES）+ 每种材质一个 SkinnedMesh。几何体在"标准身材"的静止姿势下
// 建好、按 kind + 几何相关的 opts 缓存，所有同类的人共用；个体差异（身高、胖瘦、肩宽、腿长、孩子的大头）
// 不改几何体，而是改骨骼：整体缩放 group、挪关节位置、缩放只带皮肤不带子骨的"形体骨"（*Shape）。
// 刚性的部件（头、手臂、头盔、矛……）权重全给一根骨；袍子 / 甲裙 / 斗篷 / 兜帽按位置在几根骨之间分权重，
// 所以下摆跟着大腿走、兜帽跟着头转而斗篷留在肩上。这样一个人只有 3–5 次绘制。
//
// 对外接口：
//   KINDS = ['guard', 'robed', 'woman', 'tunic', 'child']
//   makeFigure(kind, seed = 0, opts = {}) → figure（同样的 kind + seed + opts 造出来完全一样）
//     opts.spear   士兵带矛（缺省 true）           opts.shield  士兵带长盾（缺省 false，挂在左前臂）
//     opts.hood    长袍居民的兜帽：true 戴着 / false 放下 / 缺省由种子定（给了 hood 就一定有斗篷）
//     opts.cloak   长袍居民披不披斗篷（缺省由种子定）
//     opts.hair    短衣男人和孩子的头发：0 光头 / 1 短发 / 2 长到后颈（缺省由种子定）
//     opts.scale   整体再乘的缩放（缺省 1）        opts.variant 缺省站姿编号（缺省由种子定）
//   figure.group   THREE.Group，放到场景里就行；它的 position / rotation 由摆放的人管，scale 归 figure（身高）
//   figure.kind, figure.seed, figure.opts
//   figure.height  头顶（盔尖、兜帽尖）离地高度（米）       figure.eye   眼睛离地高度（米）
//   figure.stride  { walk, run }：一个完整步态周期（左右各一步）前进的米数
//   figure.cycle   { walk, run }：建议的步态周期（秒）；速度 = stride / cycle，相位 = 走过的距离 / stride
//   figure.joints  关节：pelvis 骨盆、spine 腰、chest 胸、neck 颈、head 头、armL/armR 肩、elbowL/R 肘、handL/R 腕、
//                  hipL/R 髋、kneeL/R 膝、footL/R 踝、spear 矛（挂在 group 下）、eye 双眼中点（头的子节点）、gripL/R 手心
//   figure.variants 这个人可用的站姿名单（下标就是 variant）
//   figure.stats   { meshes, triangles }
//   figure.spec    这个人的个体参数（scale 身高缩放、legS 腿长、armS、headS、girth 胖瘦、shoulder 肩宽、variant、support 重心腿……）
//   figure.limbs   { arm: [[肩, 肘, 腕] 左, 右], leg: [[髋, 膝, 踝] 左, 右] }，pose 内部用，也方便以后改
//   figure.blend(pA, pB, w) 两个姿势之间过渡（w = 0 → pA，1 → pB），用于起跑，以后也用于推后 / 避让
//   figure.pose(p) 摆姿势，无状态（同样的 p 结果完全相同），不分配对象。p = {
//       action: 'stand' | 'walk' | 'run' | 'lean'（倚栏杆）| 'sit'（坐在边沿上）（缺省 stand）
//       phase:  走 / 跑的步态相位 0..1（0 = 右脚刚着地）
//       t:      秒；站立时的呼吸、重心轻微挪动用
//       headYaw:   头相对身体正前方的水平转角（弧度）。正 = 向自己的左边转（从上往下看逆时针，即绕 +y 的右手方向）。
//                  |headYaw| ≤ 约 55° 时全由颈和头完成，再往外胸、腰平滑地分担一部分（100° 时胸腰约转 27°）。
//       headPitch: 抬头为正、低头为负（弧度），±30° 以内自然。
//       variant:   站姿编号（缺省 figure 的；见 figure.variants）。坐姿时 variant 的奇偶决定手放大腿上还是交握在膝上
//       ground:    (x, z) => y，地面高度（米），x、z、y 都在这个人的自身坐标里（相对 group 的原点，未缩放的米，
//                  即世界坐标减去 group.position 再转回人的朝向）。不给 = y = 0 的平地。
//                  站 / 倚 / 坐：两只脚各自贴着脚下的地面（坡面上脚掌贴坡，台阶边上放平踩高的一级），骨盆跟着低的那只脚，身体竖直。
//                  走 / 跑：着地的前脚掌落在地面上、着地期间不滑；上坡前倾略增、下坡略减。
//                  group 的原点应放在地面上（y = 地面高度），否则骨盆高度会差。
//       turn:      走 / 跑时路线的曲率（1/米，左转为正 = 朝自身 -z 那边转）。给了它，转弯时着地的脚也不打滑
//                  （摆放的人要让 group 真的沿这个曲率的路线走、朝向沿切线）。
//       seat:      坐时坐面比脚下地面（group 原点）高多少米（缺省 0.45）
//       plant:     走 / 跑时两只脚 [左, 右] 当前（或刚结束的）这一步的落脚点 [x, z, 水平转]，自身坐标、标准身材单位（米 / 身高缩放）。
//                  给了它，着地的前脚掌就钉在这一点（摆放的人按世界坐标算好再转回自身坐标），不再用 turn 的圆弧近似——路线弯来弯去时也不滑
//       —— 叠加层（第三步加的，都可省略；待机小动作、注视、避让由摆放的人按 t 算好传进来）——
//       armB, armW: 第二个手臂姿势（站姿编号，见 figure.variants）与它的权重 0..1：切换手势、整理衣襟这类小动作用它过渡
//       weight:    站立时重心在哪条腿（-1 左 … 1 右，缺省是这个人习惯的那条）；平滑地变就是重心转移
//       foot:      [[dx, dz, 抬起, 水平转], [同上]]：左、右脚相对站定位置的偏移（米，自身坐标；水平转绕原点，弧度）。挪脚、退半步、转身用
//       hip:       [dx, dz, dy]：骨盆相对站定位置的平移（米）。退步时重心跟着移过去用
//       lean:      上身前倾（弧度，负 = 后仰），分到骨盆 / 腰 / 胸
//       torso:     上身（腰 + 胸）额外的水平转（弧度，正 = 向左），转头转不过来时让肩跟上
// figure.variantIndex(name) 按名字查站姿编号；figure.baseVariants：前多少个是可以作为默认站姿的（后面的是遮光 / 指向 / 说话 / 伸手这些反应用的）
//     }
//
// 关节的旋转约定（以后做"推后、避让、张望"直接在 pose 之后再改这些节点，或照 pose 里的方式先算角度再赋值）：
//   躯干、颈、头：rotation 顺序 'YZX'，y = 水平转（正 = 向左），z = 前后俯仰（正 = 后仰 / 抬头，负 = 前倾），x = 侧倾（正 = 右侧下沉）。
//   肩：顺序 'XZY'，x = 外展（右臂负、左臂正为向外抬），z = 前屈（正 = 手臂向前抬），y = 绕上臂的扭转。
//   肘：z 为正 = 弯曲。腿由 pose 里的两节 IK 根据脚的位置算出（直接写 quaternion）。
import * as THREE from 'three';
import { CLAY, rng } from './stage.js';

export const KINDS = ['guard', 'robed', 'woman', 'tunic', 'child'];

const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ================================================================ 骨架
// 标准身材（1.75 米的成年男子）在静止姿势（双臂下垂、所有旋转为零）时各关节的位置（自身坐标，米）。
const BONES = ['pelvis', 'pelvisShape', 'spine', 'spineShape', 'chest', 'chestShape', 'neck', 'head', 'headShape',
  'armL', 'elbowL', 'handL', 'armR', 'elbowR', 'handR', 'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR', 'spear'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const PARENT = {
  pelvis: null, pelvisShape: 'pelvis', spine: 'pelvis', spineShape: 'spine', chest: 'spine', chestShape: 'chest',
  neck: 'chest', head: 'neck', headShape: 'head',
  armL: 'chest', elbowL: 'armL', handL: 'elbowL', armR: 'chest', elbowR: 'armR', handR: 'elbowR',
  hipL: 'pelvis', kneeL: 'hipL', footL: 'kneeL', hipR: 'pelvis', kneeR: 'hipR', footR: 'kneeR', spear: null,
};
const HIP_Y = 0.95, THIGH = 0.44, SHIN = 0.43, ANKLE = 0.08, BALL = 0.13, HIP_Z = 0.095, SH_Z = 0.19;
const REST = {
  pelvis: [0, HIP_Y, 0], pelvisShape: [0, HIP_Y, 0], spine: [0, 1.06, 0], spineShape: [0, 1.06, 0],
  chest: [0, 1.24, 0], chestShape: [0, 1.24, 0], neck: [0, 1.47, 0], head: [0, 1.56, 0], headShape: [0, 1.56, 0],
  spear: [0, 0, 0],
};
for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
  REST['arm' + k] = [0, 1.43, s * SH_Z]; REST['elbow' + k] = [0, 1.14, s * SH_Z]; REST['hand' + k] = [0, 0.89, s * SH_Z];
  REST['hip' + k] = [0, HIP_Y, s * HIP_Z]; REST['knee' + k] = [0, HIP_Y - THIGH, s * HIP_Z]; REST['foot' + k] = [0, ANKLE, s * HIP_Z];
}
const HEAD_C = [0.012, 1.64, 0];   // 头（椭球）的中心

// ================================================================ 几何体工具（只在建缓存时用）
/**
 * 旋转体 / 放样：rings 是一串截面（顺序 = 外表面的"上"方向，一般自下而上），每个截面是椭圆：
 *   { y, rx（前后半径）, rz（左右半径）, x, z（中心偏移）, f(φ)（半径倍数）, dy(φ)（高度偏移） }，φ = 0 朝前、π/2 朝右。
 * o.arc = [φ0, φ1] 只做一段弧（不闭合）；o.capBot / o.capTop 封底 / 封顶；o.both = 厚度：做成有正反两面的薄壳。
 */
function loft(rings, seg, o = {}) {
  const closed = !o.arc, a0 = o.arc ? o.arc[0] : 0, a1 = o.arc ? o.arc[1] : Math.PI * 2;
  const cols = closed ? seg : seg + 1, pos = [], idx = [];
  for (const r of rings) for (let j = 0; j < cols; j++) {
    const ph = a0 + (a1 - a0) * j / seg, m = r.f ? r.f(ph) : 1;
    pos.push((r.x || 0) + r.rx * Math.cos(ph) * m, r.y + (r.dy ? r.dy(ph) : 0), (r.z || 0) + r.rz * Math.sin(ph) * m);
  }
  const pole = (r) => r.rx === 0 && r.rz === 0;
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) {
    const j1 = closed ? (j + 1) % cols : j + 1;
    const a = i * cols + j, b = i * cols + j1, c = (i + 1) * cols + j1, d = (i + 1) * cols + j;
    if (!pole(rings[i])) idx.push(a, c, b);
    if (!pole(rings[i + 1])) idx.push(a, d, c);
  }
  if (closed && o.capBot) {
    const r = rings[0], ci = pos.length / 3; pos.push(r.x || 0, r.y, r.z || 0);
    for (let j = 0; j < seg; j++) idx.push(ci, j, (j + 1) % cols);
  }
  if (closed && o.capTop) {
    const r = rings[rings.length - 1], ci = pos.length / 3, base = (rings.length - 1) * cols; pos.push(r.x || 0, r.y, r.z || 0);
    for (let j = 0; j < seg; j++) idx.push(ci, base + (j + 1) % cols, base + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return o.both ? thicken(g, o.both) : g;
}

/** 把单面的壳加上反面（沿法线向里退 t），从里面看也不是空的。 */
function thicken(g, t) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, c = p.length / 3;
  const P = new Float32Array(c * 6), N = new Float32Array(c * 6);
  P.set(p); N.set(n);
  for (let i = 0; i < c * 3; i++) { P[c * 3 + i] = p[i] - n[i] * t; N[c * 3 + i] = -n[i]; }
  const I = Array.from(ix);
  for (let i = 0; i < ix.length; i += 3) I.push(ix[i] + c, ix[i + 2] + c, ix[i + 1] + c);
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setIndex(I);
  return o;
}

/** 椭球。 */
function ellipsoid(rx, ry, rz, seg = 10, rows = 6) {
  const rings = [];
  for (let i = 0; i <= rows; i++) { const th = Math.PI * i / rows, s = Math.sin(th); rings.push({ y: -ry * Math.cos(th), rx: rx * (i === 0 || i === rows ? 0 : s), rz: rz * (i === 0 || i === rows ? 0 : s) }); }
  return loft(rings, seg);
}

/** 两头圆的锥形肢段：从关节（y = 0，半径 r0）沿 -y 伸出 len（末端半径 r1）。fx / fz 把截面压扁。 */
function limb(len, r0, r1, seg = 7, fx = 1, fz = 1) {
  const R = (y, r) => ({ y, rx: r * fx, rz: r * fz });
  return loft([R(-len - r1 * 0.7, 0), R(-len - r1 * 0.4, r1 * 0.8), R(-len, r1), R(0, r0), R(r0 * 0.4, r0 * 0.8), R(r0 * 0.7, 0)], seg);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** 把部件按材质收集起来，最后每种材质合成一个带蒙皮权重的几何体。 */
class Builder {
  constructor() { this.mats = new Map(); }
  /**
   * geo：部件（在 at 这根骨的静止位置为原点的坐标里，再经 pos / rot / scl 摆放）；mat：CLAY 的键名；
   * bind：骨名（整块跟这根骨）或 (p: Vector3 自身坐标) => [[骨下标, 权重], …]。
   */
  add(geo, mat, bind, at = null, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
    const o = at ? REST[at] : [0, 0, 0];
    _m.compose(_p.set(o[0] + pos[0], o[1] + pos[1], o[2] + pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(...scl));
    const g = geo.clone().applyMatrix4(_m);
    if (!this.mats.has(mat)) this.mats.set(mat, { pos: [], nor: [], si: [], sw: [], idx: [] });
    const D = this.mats.get(mat), base = D.pos.length / 3;
    const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
    const fixed = typeof bind === 'string' ? [[B[bind], 1]] : null;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); D.pos.push(v.x, v.y, v.z); D.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      let w = fixed || bind(v);
      w = w.filter((e) => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const tot = w.reduce((a, e) => a + e[1], 0);
      for (let k = 0; k < 4; k++) { D.si.push(w[k] ? w[k][0] : 0); D.sw.push(w[k] ? w[k][1] / tot : 0); }
    }
    const ix = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i++) D.idx.push(ix[i] + base);
  }
  build() {
    const out = [];
    for (const [mat, D] of this.mats) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(D.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(D.nor, 3));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(D.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(D.sw, 4));
      g.setIndex(D.idx);
      out.push({ mat, geo: g, tris: D.idx.length / 3 });
    }
    return out;
  }
}

// ---- 权重函数（参数是静止姿势下的自身坐标）
const one = (n) => [[B[n], 1]];
const mix = (a, b, t) => [[B[a], 1 - t], [B[b], t]];
/** 躯干上的衣物 / 盔甲：从骨盆、腰到胸平滑过渡。 */
function torsoW(p) {
  if (p.y >= 1.30) return one('chestShape');
  if (p.y >= 1.12) return mix('spineShape', 'chestShape', smooth(1.12, 1.30, p.y));
  if (p.y >= 0.98) return mix('pelvisShape', 'spineShape', smooth(0.98, 1.12, p.y));
  return one('pelvisShape');
}
/**
 * 腰以下的下摆：左右按所在的一侧分给左右大腿，越往下跟腿越多（最多 follow），膝以下再分一点给小腿（shin）。
 * 正前、正后的点两腿各一半，于是一腿在前一腿在后时下摆被拉开，而不是被腿穿出来。
 */
function skirtW(follow, shin = 0) {
  return (p) => {
    if (p.y >= HIP_Y + 0.01) return torsoW(p);
    const h = clamp((HIP_Y - p.y) / THIGH, 0, 1), k = clamp((HIP_Y - THIGH - p.y) / SHIN, 0, 1);
    const r = Math.hypot(p.x, p.z), s = r > 1e-6 ? p.z / r : 0, wr = smooth(-0.6, 0.6, s), wl = 1 - wr;
    const lw = follow * smooth(0, 0.7, h), sw = shin * smooth(0, 1, k);
    return [[B.pelvisShape, 1 - lw], [B.hipL, lw * wl * (1 - sw)], [B.hipR, lw * wr * (1 - sw)], [B.kneeL, lw * wl * sw], [B.kneeR, lw * wr * sw]];
  };
}
/** 头上戴的、往下垂到肩上的东西（兜帽、头巾）：高处跟头，低处跟胸。 */
function headDrapeW(lo, hi) { return (p) => mix('chestShape', 'headShape', smooth(lo, hi, p.y)); }
/** 斗篷：上面钉在胸上，往下渐渐交给骨盆，最下面再跟一点大腿。 */
function cloakW(p) {
  if (p.y >= 1.15) return one('chestShape');
  if (p.y >= 0.9) return mix('pelvisShape', 'chestShape', smooth(0.9, 1.15, p.y));
  return skirtW(0.3, 0)(p);
}

// ================================================================ 各种人的几何
/** 头（椭球 + 前下方的下巴，让人从任何方向都看得出脸朝哪）、颈、双手。 */
function addHead(b, handMat = 'body', neck = true) {
  // 头形：上面圆、下颌向前下方收窄（没有五官，但从任何方向都看得出脸朝哪）
  const hr = [[-0.118, 0, 0, 0.03], [-0.108, 0.04, 0.036, 0.028], [-0.085, 0.066, 0.056, 0.02], [-0.05, 0.086, 0.074, 0.012], [-0.01, 0.096, 0.085, 0.006],
    [0.035, 0.097, 0.088, 0], [0.072, 0.083, 0.077, -0.006], [0.1, 0.054, 0.05, -0.01], [0.115, 0, 0, -0.01]].map(([y, rx, rz, x]) => ({ y, rx, rz, x }));
  b.add(loft(hr, 12), 'body', 'headShape', 'head', [HEAD_C[0], HEAD_C[1] - REST.head[1], 0]);
  if (neck) b.add(limb(0.12, 0.05, 0.055, 7), 'body', 'neck', 'neck', [0, 0.10, 0]);
  for (const k of ['L', 'R']) b.add(ellipsoid(0.042, 0.085, 0.026, 7, 5), handMat, 'hand' + k, 'hand' + k, [0.01, -0.07, 0]);
}
/** 手臂：上臂 + 前臂（材质与粗细可换）。 */
function addArms(b, mat, r = [0.055, 0.047, 0.045, 0.036]) {
  for (const k of ['L', 'R']) {
    b.add(limb(0.29, r[0], r[1], 7), mat, 'arm' + k, 'arm' + k);
    b.add(limb(0.25, r[2], r[3], 7), mat, 'elbow' + k, 'elbow' + k);
  }
}
/** 腿：大腿、小腿、鞋（各自的材质）。 */
function addLegs(b, thighMat, shinMat, shoeMat, shinR = [0.055, 0.04]) {
  for (const k of ['L', 'R']) {
    // 大腿只做下面一截：上半截总在下摆里，做了反而会在抬腿时从衣服前面穿出来
    if (thighMat) b.add(limb(THIGH - 0.2, 0.07, 0.058, 7), thighMat, 'hip' + k, 'hip' + k, [0, -0.2, 0]);
    if (shinMat) b.add(limb(SHIN, shinR[0], shinR[1], 7), shinMat, 'knee' + k, 'knee' + k);
    b.add(loft([{ y: -ANKLE, rx: 0.13, rz: 0.048, x: 0.06 }, { y: -0.02, rx: 0.12, rz: 0.046, x: 0.055 }, { y: 0.03, rx: 0.06, rz: 0.04, x: 0.0 }], 8, { capBot: true, capTop: true }),
      shoeMat, 'foot' + k, 'foot' + k);
  }
}

/** 士兵：高而收尖的头盔（护颊护颈）、鼓胸甲、三层肩甲、甲裙、护胫，矛和长盾可选。 */
function buildGuard(b, o) {
  addHead(b, 'armor', false);
  const hy = HEAD_C[1], R = REST.head[1];
  // 盔顶：从眉线收到一个尖
  const bowl = [[0, 0.126, 0.116, -0.004], [0.045, 0.122, 0.112, -0.006], [0.10, 0.10, 0.094, -0.012], [0.15, 0.068, 0.064, -0.016],
    [0.195, 0.036, 0.034, -0.018], [0.235, 0.012, 0.012, -0.018], [0.25, 0, 0, -0.018]].map(([y, rx, rz, x]) => ({ y: hy + 0.03 + y - R, rx, rz, x: HEAD_C[0] + x }));
  b.add(loft([{ ...bowl[0], y: bowl[0].y - 0.012, rx: 0.134, rz: 0.124 }, ...bowl], 12), 'armor', 'headShape', 'head');
  // 护颊 + 护颈：一圈前面开口的甲片，后面一直垂到颈根、略向外张
  const low = (ph) => -0.06 * (0.5 - 0.5 * Math.cos(ph));   // 后面（φ = π）更低
  const guard = [{ y: hy - 0.135 - R, rx: 0.13, rz: 0.118, x: HEAD_C[0] - 0.02, dy: low },
    { y: hy - 0.05 - R, rx: 0.12, rz: 0.112, x: HEAD_C[0] - 0.008, dy: (ph) => low(ph) * 0.4 },
    { y: hy + 0.03 - R, rx: 0.126, rz: 0.116, x: HEAD_C[0] - 0.004 }];
  b.add(loft(guard, 12, { arc: [0.75, Math.PI * 2 - 0.75], both: 0.008 }), 'armor', (p) => mix('neck', 'headShape', smooth(1.50, 1.58, p.y)), 'head');
  // 胸甲：前面鼓、腰收、领口围住脖子
  const bulge = (k) => (ph) => 1 + k * Math.pow(Math.max(0, Math.cos(ph)), 2);
  b.add(loft([{ y: 0.98, rx: 0.152, rz: 0.178 }, { y: 1.08, rx: 0.158, rz: 0.186 }, { y: 1.22, rx: 0.17, rz: 0.204, x: 0.016, f: bulge(0.13) },
    { y: 1.34, rx: 0.172, rz: 0.214, x: 0.022, f: bulge(0.15) }, { y: 1.43, rx: 0.14, rz: 0.198, x: 0.006 }, { y: 1.48, rx: 0.075, rz: 0.09 }, { y: 1.52, rx: 0.066, rz: 0.07 }], 12),
  'armor', torsoW);
  // 腰带
  b.add(loft([{ y: 0.97, rx: 0.167, rz: 0.192 }, { y: 1.03, rx: 0.165, rz: 0.19 }], 12), 'cloth', torsoW);
  // 甲裙：腰到膝，向下张开，跟着大腿摆
  b.add(loft([{ y: 0.52, rx: 0.24, rz: 0.255 }, { y: 0.72, rx: 0.222, rz: 0.24 }, { y: 0.90, rx: 0.19, rz: 0.212 }, { y: 1.00, rx: 0.166, rz: 0.19 }], 12, { both: 0.01 }),
    'armor', skirtW(0.75, 0));
  // 肩甲：顶上一块扁圆的壳，下面三片只包住外侧、一片比一片大、下缘向外张，跟着上臂
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    b.add(ellipsoid(0.13, 0.078, 0.135, 10, 5), 'armor', 'arm' + k, 'arm' + k, [0, 0.035, s * 0.04]);
    const mid = s > 0 ? Math.PI / 2 : Math.PI * 1.5;
    for (let i = 0; i < 3; i++) {
      const y0 = 0.03 - i * 0.068, r0 = 0.124 + i * 0.013;
      b.add(loft([{ y: y0 - 0.088, rx: r0 + 0.03, rz: r0 + 0.02 }, { y: y0, rx: r0 + 0.012, rz: r0 }], 8, { arc: [mid - 1.75, mid + 1.75], both: 0.012 }),
        'armor', 'arm' + k, 'arm' + k, [0, 0, s * 0.02], [-s * 0.2, 0, 0]);
    }
  }
  addArms(b, 'armor', [0.06, 0.05, 0.052, 0.042]);
  addLegs(b, 'armor', null, 'armor');
  // 护胫（比腿粗一圈）+ 护膝
  for (const k of ['L', 'R']) {
    b.add(limb(SHIN - 0.03, 0.066, 0.05, 8), 'armor', 'knee' + k, 'knee' + k);
    b.add(ellipsoid(0.07, 0.065, 0.07, 8, 5), 'armor', 'knee' + k, 'knee' + k, [0.02, 0, 0]);
  }
  if (o.spear) {
    // 矛：原点在矛尾，沿 +y；杆 2.52 米，叶形矛头 0.3 米
    b.add(new THREE.CylinderGeometry(0.017, 0.02, 2.52, 6, 1, true).translate(0, 1.26, 0), 'cloth', 'spear', 'spear');
    b.add(loft([{ y: 2.50, rx: 0.016, rz: 0.016 }, { y: 2.56, rx: 0.02, rz: 0.02 }, { y: 2.62, rx: 0.014, rz: 0.048 }, { y: 2.72, rx: 0.011, rz: 0.04 }, { y: 2.82, rx: 0, rz: 0 }], 6),
      'iron', 'spear', 'spear');
  }
  if (o.shield) {
    // 长盾：上圆下收，微微弯；在左前臂外侧，长边沿前臂的 x 轴（屈肘 90° 时是竖直的）
    const sh = [[-0.55, 0.05], [-0.42, 0.2], [-0.2, 0.27], [0.25, 0.28], [0.42, 0.24], [0.5, 0.12], [0.52, 0]].map(([y, w]) => ({ y, rx: w, rz: 0.10 }));
    const g = loft(sh, 6, { arc: [Math.PI * 1.5 - 1.1, Math.PI * 1.5 + 1.1], both: 0.025 });
    g.translate(0, 0, 0.06);
    b.add(g, 'armor', 'elbowL', 'elbowL', [0.02, -0.15, -0.07], [0, 0, -Math.PI / 2]);
  }
}

/** 长袍居民：到脚踝的长袍、宽袖；斗篷与兜帽可选。len 0..2 是袍长的三档。 */
function buildRobed(b, o) {
  addHead(b);
  const hem = 0.05 + o.len * 0.035;
  const robe = [[hem, 0.235, 0.265, -0.01], [0.32, 0.21, 0.242, -0.005], [0.58, 0.188, 0.222, 0], [0.82, 0.165, 0.202, 0], [0.96, 0.152, 0.19, 0],
    [1.06, 0.135, 0.172, 0], [1.20, 0.142, 0.185, 0.005], [1.32, 0.148, 0.195, 0.012], [1.42, 0.122, 0.19, 0.005], [1.475, 0.078, 0.092, 0], [1.51, 0.062, 0.066, 0]]
    .map(([y, rx, rz, x]) => ({ y, rx, rz, x }));
  b.add(loft(robe, 14, { both: 0.012 }), 'cloth', skirtW(0.55, 0.25));
  // 腰带（细绳的那一圈略鼓）
  b.add(loft([{ y: 1.035, rx: 0.142, rz: 0.18 }, { y: 1.07, rx: 0.14, rz: 0.178 }], 12), 'cloth', torsoW);
  // 宽袖：上臂之后袖口张开
  for (const k of ['L', 'R']) {
    b.add(limb(0.29, 0.062, 0.062, 7), 'cloth', 'arm' + k, 'arm' + k);
    b.add(loft([{ y: -0.25, rx: 0.088, rz: 0.088 }, { y: -0.12, rx: 0.07, rz: 0.07 }, { y: 0, rx: 0.062, rz: 0.062 }, { y: 0.04, rx: 0.04, rz: 0.04 }], 8, { both: 0.008 }),
      'cloth', 'elbow' + k, 'elbow' + k);
  }
  addLegs(b, null, null, 'cloth');
  if (o.cloak) {
    // 斗篷：前面敞开，从肩上垂到小腿，比袍子大一圈（手臂在里面）
    const ring = (y, rx, rz, x) => ({ y, rx, rz, x });
    const cl = [ring(0.36, 0.31, 0.34, -0.05), ring(0.70, 0.27, 0.315, -0.045), ring(1.0, 0.235, 0.30, -0.035), ring(1.24, 0.20, 0.30, -0.03),
      ring(1.38, 0.17, 0.29, -0.025), ring(1.46, 0.12, 0.21, -0.02), ring(1.51, 0.08, 0.10, -0.01)];
    b.add(loft(cl, 14, { arc: [0.95, Math.PI * 2 - 0.95], both: 0.012 }), 'cloth', cloakW);
    const hc = HEAD_C;
    if (o.hood) {
      // 戴着的兜帽：罩住头，顶后方收成一个尖，脸的那块往里收让脸露出来
      const face = (k) => (ph) => 1 - k * Math.pow(Math.max(0, Math.cos(ph)), 3);
      const hd = [[1.44, 0.16, 0.20, -0.035, 0.3], [1.53, 0.145, 0.155, -0.03, 0.55], [1.63, 0.15, 0.138, -0.022, 0.62], [1.72, 0.135, 0.128, -0.035, 0.5],
        [1.80, 0.092, 0.09, -0.06, 0.2], [1.85, 0.035, 0.032, -0.095, 0], [1.865, 0, 0, -0.105, 0]].map(([y, rx, rz, x, k]) => ({ y, rx, rz, x: hc[0] + x, f: face(k) }));
      b.add(loft(hd, 12), 'cloth', headDrapeW(1.47, 1.56));
    } else {
      // 放下的兜帽：在后颈堆成一团
      b.add(ellipsoid(0.085, 0.075, 0.15, 10, 5), 'cloth', 'chestShape', null, [-0.12, 1.45, 0]);
      b.add(ellipsoid(0.06, 0.09, 0.10, 8, 5), 'cloth', 'chestShape', null, [-0.16, 1.37, 0]);
    }
  }
}

/** 妇女：裙摆更宽的长裙、垂到肩上的头巾、披肩。 */
function buildWoman(b, o) {
  addHead(b);
  const bust = (ph) => 1 + 0.12 * Math.pow(Math.max(0, Math.cos(ph)), 2);
  const dress = [[0.03, 0.31, 0.34, -0.02], [0.30, 0.255, 0.29, -0.01], [0.58, 0.205, 0.238, 0], [0.84, 0.165, 0.198, 0], [0.98, 0.145, 0.178, 0],
    [1.07, 0.122, 0.155, 0], [1.20, 0.135, 0.17, 0.015, bust], [1.30, 0.138, 0.178, 0.012, bust], [1.41, 0.112, 0.172, 0.004], [1.47, 0.07, 0.085, 0], [1.50, 0.058, 0.062, 0]]
    .map(([y, rx, rz, x, f]) => ({ y, rx, rz, x, f }));
  b.add(loft(dress, 14, { both: 0.012 }), 'cloth', skirtW(0.45, 0.2));
  addArms(b, 'cloth', [0.052, 0.045, 0.045, 0.04]);
  addLegs(b, null, null, 'cloth');
  // 披肩：围住肩和上臂
  const hemV = (ph) => -0.08 * Math.pow(Math.max(0, Math.cos(ph)), 2) - 0.05 * Math.pow(Math.max(0, -Math.cos(ph)), 2);
  b.add(loft([{ y: 1.21, rx: 0.205, rz: 0.27, x: 0.012, dy: hemV }, { y: 1.31, rx: 0.19, rz: 0.262, x: 0.012, dy: (ph) => hemV(ph) * 0.4 }, { y: 1.42, rx: 0.15, rz: 0.235, x: 0.006 }, { y: 1.48, rx: 0.09, rz: 0.14 }, { y: 1.51, rx: 0.07, rz: 0.08 }],
    14, { both: 0.012 }), 'clothLight', torsoW);
  // 头巾：包住头顶和两侧，垂到肩和背上，脸露出来
  const hc = HEAD_C, face = (k) => (ph) => 1 - k * Math.pow(Math.max(0, Math.cos(ph)), 3);
  const sc = [[1.40, 0.165, 0.215, -0.07, 0.75], [1.47, 0.145, 0.175, -0.045, 0.62], [1.56, 0.128, 0.13, -0.02, 0.55], [1.66, 0.127, 0.12, -0.012, 0.42],
    [1.735, 0.108, 0.103, -0.018, 0.15], [1.79, 0.062, 0.06, -0.03, 0], [1.805, 0, 0, -0.035, 0]].map(([y, rx, rz, x, k]) => ({ y, rx, rz, x: hc[0] + x, f: face(k) }));
  b.add(loft(sc, 12, { both: 0.01 }), 'clothLight', headDrapeW(1.45, 1.56));
}

/** 短衣男人（child = true 时是孩子用的同一套，比例在骨架上改）：到膝的束腰短衣、露出的小腿、头发三档。 */
function buildTunic(b, o) {
  addHead(b);
  const hem = o.child ? 0.47 : 0.51;
  const tu = [[hem, 0.195, 0.225, -0.005], [0.70, 0.175, 0.208, 0], [0.90, 0.157, 0.19, 0], [1.00, 0.142, 0.175, 0], [1.06, 0.132, 0.165, 0],
    [1.20, 0.142, 0.182, 0.006], [1.32, 0.146, 0.192, 0.012], [1.42, 0.12, 0.186, 0.004], [1.47, 0.072, 0.086, 0], [1.50, 0.058, 0.062, 0]]
    .map(([y, rx, rz, x]) => ({ y, rx, rz, x }));
  b.add(loft(tu, 12, { both: 0.012 }), 'clothLight', skirtW(0.85, 0));
  b.add(loft([{ y: 1.025, rx: 0.145, rz: 0.177 }, { y: 1.075, rx: 0.142, rz: 0.174 }], 12), 'cloth', torsoW);
  addArms(b, 'clothLight', [0.056, 0.048, 0.047, 0.038]);
  addLegs(b, 'cloth', 'body', 'cloth');
  const hc = HEAD_C, R = REST.head[1];
  if (o.hair === 1) b.add(ellipsoid(0.103, 0.11, 0.095, 10, 6), 'cloth', 'headShape', 'head', [hc[0] - 0.02, hc[1] - R + 0.022, 0]);
  if (o.hair === 2) b.add(ellipsoid(0.11, 0.13, 0.1, 10, 6), 'cloth', 'headShape', 'head', [hc[0] - 0.03, hc[1] - R + 0.0, 0]);
}

const BUILD = { guard: buildGuard, robed: buildRobed, woman: buildWoman, tunic: buildTunic, child: buildTunic };
const geoCache = new Map();
/** 取（必要时建）一种人的共用几何体。key 只含影响几何的参数。 */
function getParts(kind, g) {
  const key = kind + '|' + JSON.stringify(g);
  if (!geoCache.has(key)) { const b = new Builder(); BUILD[kind](b, g); geoCache.set(key, b.build()); }
  return geoCache.get(key);
}
const SPHERE = new THREE.Sphere(new THREE.Vector3(0.2, 1.3, 0), 2.4);   // 所有人共用的包围球（含矛）

// ================================================================ 站姿与手臂预设
// 每只手臂 [外展, 前屈, 内旋, 屈肘]（度）。左右对称：左臂由 pose 自动镜像。
const ARM = {
  down: [6, 3, 10, 10], downB: [9, -4, 20, 16],
  clasp: [-2, 16, 62, 72], cross: [12, 30, 84, 112], hip: [44, -14, 100, 104],
  spear: [10, 14, 38, 70], spearSh: [10, 30, 46, 118], shield: [16, 10, 4, 92], behind: [6, -36, 100, 80],
  claspLow: [-4, 6, 58, 52],                  // 双手在身前低处交握（小腹前）
  wristL: [-4, 10, 52, 62], wristR: [-2, 5, 62, 42],   // 左手握住右手腕（右手垂在前面）
  sleeve: [-3, 16, 72, 92],                   // 双手拢在袖子里（前臂平放在腰前，手藏进袖口）
  chest: [-8, 26, 82, 128],                   // 一手抚胸
  shade: [26, 66, 84, 140],                   // 一手抬到额前遮光张望
  point: [10, 74, -6, 10],                    // 一手指向前方（手臂伸直、略低于水平）
  cloak: [-2, 24, 52, 122],                   // 双手拢着斗篷的前襟（手在锁骨前）
  prayer: [-6, 30, 70, 116],                  // 双手捧在胸前
  mouth: [-6, 36, 86, 146],                   // 一手掩口
  talk: [12, 24, 12, 74],                     // 说话时的手势：前臂向前抬、手心朝上
  reach: [8, 52, 4, 18],                      // 孩子伸手去拽大人
};
// 站姿：[名字, 左臂, 右臂, 矛的拿法（0 无 / 1 竖直拄地 / 2 斜靠在肩上）, 标记]
//   标记 'hide' = 手藏进袖子里；'react' = 只在反应时用（遮光、指向、说话、伸手），不作为默认的站姿
const STANDS = {
  guard: [['扶矛', 'down', 'spear', 1], ['矛靠肩', 'down', 'spearSh', 2], ['扶矛叉腰', 'hip', 'spear', 1]],
  guardShield: [['持盾扶矛', 'shield', 'spear', 1], ['持盾矛靠肩', 'shield', 'spearSh', 2]],
  guardBare: [['垂手', 'down', 'down', 0], ['叉腰', 'hip', 'downB', 0], ['背手', 'behind', 'behind', 0], ['遮光', 'down', 'shade', 0, 'react'], ['指向', 'down', 'point', 0, 'react']],
  robed: [['垂手', 'down', 'downB', 0], ['低处交握', 'claspLow', 'claspLow', 0], ['背手', 'behind', 'behind', 0], ['握腕', 'wristL', 'wristR', 0],
    ['袖中拢手', 'sleeve', 'sleeve', 0, 'hide'], ['抚胸', 'down', 'chest', 0], ['拢斗篷前襟', 'cloak', 'cloak', 0], ['叉腰', 'down', 'hip', 0],
    ['交握', 'clasp', 'clasp', 0], ['抱臂', 'cross', 'cross', 0],
    ['遮光', 'down', 'shade', 0, 'react'], ['指向', 'down', 'point', 0, 'react'], ['说话', 'downB', 'talk', 0, 'react']],
  // 妇女的披肩罩住上臂和胸口，抚胸、掩口这类手在胸前的姿势被挡住读不出来，换成手在披肩下沿以下的
  woman: [['垂手', 'downB', 'down', 0], ['低处交握', 'claspLow', 'claspLow', 0], ['捧在胸前', 'prayer', 'prayer', 0], ['交握', 'clasp', 'clasp', 0],
    ['一手垂一手握腕', 'down', 'wristR', 0], ['背手', 'behind', 'behind', 0], ['握腕', 'wristL', 'wristR', 0], ['叉腰', 'hip', 'down', 0], ['抱臂', 'cross', 'cross', 0],
    ['遮光', 'down', 'shade', 0, 'react'], ['指向', 'down', 'point', 0, 'react'], ['说话', 'downB', 'talk', 0, 'react']],
  tunic: [['垂手', 'down', 'downB', 0], ['叉腰', 'down', 'hip', 0], ['双手叉腰', 'hip', 'hip', 0], ['背手', 'behind', 'behind', 0], ['握腕', 'wristL', 'wristR', 0],
    ['低处交握', 'claspLow', 'claspLow', 0], ['抚胸', 'down', 'chest', 0], ['交握', 'clasp', 'clasp', 0], ['抱臂', 'cross', 'cross', 0],
    ['遮光', 'down', 'shade', 0, 'react'], ['指向', 'down', 'point', 0, 'react'], ['说话', 'downB', 'talk', 0, 'react']],
  child: [['垂手', 'down', 'down', 0], ['背手', 'behind', 'behind', 0], ['低处交握', 'claspLow', 'claspLow', 0], ['握腕', 'wristL', 'wristR', 0],
    ['抚胸', 'down', 'chest', 0], ['一手叉腰', 'down', 'hip', 0], ['交握', 'clasp', 'clasp', 0], ['抱臂', 'cross', 'cross', 0],
    ['遮光', 'down', 'shade', 0, 'react'], ['指向', 'down', 'point', 0, 'react'], ['伸手', 'down', 'reach', 0, 'react']],
};

// pose 用的临时对象（模块级，pose 不分配）
const T = {
  v1: new THREE.Vector3(), v2: new THREE.Vector3(), v7: new THREE.Vector3(), v3: new THREE.Vector3(), v4: new THREE.Vector3(), v5: new THREE.Vector3(), v6: new THREE.Vector3(),
  q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), q3: new THREE.Quaternion(), q4: new THREE.Quaternion(),
  m1: new THREE.Matrix4(), m2: new THREE.Matrix4(), e: new THREE.Euler(0, 0, 0, 'YZX'), up: new THREE.Vector3(0, 1, 0),
};

// ================================================================ 造人
export function makeFigure(kind, seed = 0, opts = {}) {
  if (!BUILD[kind]) throw new Error('未知的人：' + kind);
  const r = rng(seed * 7919 + KINDS.indexOf(kind) * 104729 + 17);
  const u = (a, b) => a + (b - a) * r();
  // ---- 个体差异（都在正常人的范围里）
  const sp = { scale: 1, legS: 1, armS: 1, headS: 1, girth: 1, shoulder: 1, hip: 1 };
  const g = {};   // 影响几何体的参数
  let stands;
  if (kind === 'guard') {
    Object.assign(sp, { scale: u(0.97, 1.03), girth: u(1.03, 1.13), shoulder: u(1.0, 1.08), legS: u(0.98, 1.03) });
    g.spear = opts.spear ?? true; g.shield = opts.shield ?? false;
    stands = g.spear ? (g.shield ? STANDS.guardShield : STANDS.guard) : STANDS.guardBare;
  } else if (kind === 'robed') {
    Object.assign(sp, { scale: u(0.94, 1.05), girth: u(0.92, 1.2), shoulder: u(0.93, 1.04), legS: u(0.97, 1.02) });
    const hr = r(), cr = r();
    g.cloak = opts.hood !== undefined ? true : (opts.cloak ?? cr < 0.6);
    g.hood = g.cloak ? (opts.hood ?? hr < 0.55) : false;
    g.len = Math.floor(r() * 3);
    stands = STANDS.robed;
  } else if (kind === 'woman') {
    Object.assign(sp, { scale: u(0.89, 0.97), girth: u(0.9, 1.16), shoulder: u(0.86, 0.93), hip: 1.05, legS: u(0.97, 1.02) });
    stands = STANDS.woman;
  } else if (kind === 'tunic') {
    Object.assign(sp, { scale: u(0.95, 1.04), girth: u(0.9, 1.12), shoulder: u(0.96, 1.06), legS: u(0.98, 1.04) });
    const h = r(); g.hair = opts.hair ?? (h < 0.25 ? 0 : h < 0.8 ? 1 : 2);
    stands = STANDS.tunic;
  } else {
    Object.assign(sp, { scale: u(0.70, 0.79), girth: u(0.92, 1.05), shoulder: 0.9, legS: u(0.78, 0.83), armS: 0.82, headS: 1.36 });
    const h = r(); g.hair = opts.hair ?? (h < 0.15 ? 0 : h < 0.7 ? 1 : 2); g.child = true;
    stands = STANDS.child;
  }
  sp.scale *= opts.scale ?? 1;
  const baseN = stands.filter((x) => x[4] !== 'react').length;
  sp.variant = opts.variant ?? Math.floor(r() * baseN);
  sp.support = r() < 0.5 ? -1 : 1;                 // 站立时重心落在哪条腿（-1 左、1 右）
  sp.breathT = u(3.6, 4.8); sp.breathPh = u(0, 6.28); sp.swayT = u(6.5, 9.5); sp.swayPh = u(0, 6.28);

  // ---- 骨架：先按标准身材的静止姿势建好、绑定，再按个体差异挪动 / 缩放
  const group = new THREE.Group(); group.name = kind + '-' + seed;
  const bones = BONES.map((n) => { const bn = new THREE.Bone(); bn.name = n; return bn; });
  for (const n of BONES) {
    const bn = bones[B[n]], pa = PARENT[n], o = REST[n], po = pa ? REST[pa] : [0, 0, 0];
    (pa ? bones[B[pa]] : group).add(bn); bn.position.set(o[0] - po[0], o[1] - po[1], o[2] - po[2]);
    bn.rotation.order = /^(arm)/.test(n) ? 'XZY' : 'YZX';
  }
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const parts = getParts(kind, g);
  let tris = 0;
  for (const p of parts) {
    const m = new THREE.SkinnedMesh(p.geo, CLAY[p.mat]);
    group.add(m); m.bind(skeleton); m.boundingSphere = SPHERE; m.castShadow = true; m.receiveShadow = true;
    tris += p.tris;
  }
  const J = {};
  for (const n of BONES) if (!/Shape$/.test(n)) J[n] = bones[B[n]];
  const shape = { pelvis: bones[B.pelvisShape], spine: bones[B.spineShape], chest: bones[B.chestShape], head: bones[B.headShape] };
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const gp = new THREE.Object3D(); gp.name = 'grip' + k; gp.position.set(0.012, -0.075, 0); J['hand' + k].add(gp); J['grip' + k] = gp;
    J['hip' + k].scale.setScalar(sp.legS); J['hip' + k].position.z = s * HIP_Z * (0.75 + 0.25 * sp.girth) * sp.hip;
    J['arm' + k].scale.setScalar(sp.armS); J['arm' + k].position.z = s * (SH_Z * sp.shoulder + (sp.girth - 1) * 0.05);
  }
  const eye = new THREE.Object3D(); eye.name = 'eye'; eye.position.set(0.085, 0.085, 0); shape.head.add(eye); J.eye = eye;
  shape.pelvis.scale.set(sp.girth, 1, sp.girth * sp.hip);
  shape.spine.scale.set(sp.girth * 1.04, 1, sp.girth);
  shape.chest.scale.set(0.5 + 0.5 * sp.girth, 1, sp.shoulder * (0.6 + 0.4 * sp.girth));
  shape.head.scale.setScalar(sp.headS);
  group.scale.setScalar(sp.scale);

  // ---- 尺寸
  const top = kind === 'guard' ? 1.893 : kind === 'robed' && g.hood ? 1.865 : kind === 'woman' ? 1.805 : g.hair === 2 ? 1.77 : g.hair === 1 ? 1.767 : 1.755;
  const hipY = HIP_Y * sp.legS, neckUp = REST.head[1] - HIP_Y;
  const L = sp.legS;
  const fig = {
    group, kind, seed, opts: { ...opts, ...g }, joints: J, spec: sp,
    variants: stands.map((s) => s[0]),
    baseVariants: baseN,
    variantIndex: (name) => stands.findIndex((x) => x[0] === name),
    height: (hipY + neckUp + (top - REST.head[1]) * sp.headS) * sp.scale,
    eye: (hipY + neckUp + 0.085 * sp.headS) * sp.scale,
    stride: { walk: GAIT.walk.S * L * sp.scale, run: GAIT.run.S * L * sp.scale },
    cycle: { walk: GAIT.walk.cycle * Math.sqrt(L * sp.scale), run: GAIT.run.cycle * Math.sqrt(L * sp.scale) },
    stats: { meshes: parts.length, triangles: tris },
    limbs: { arm: [[J.armL, J.elbowL, J.handL], [J.armR, J.elbowR, J.handR]], leg: [[J.hipL, J.kneeL, J.footL], [J.hipR, J.kneeR, J.footR]] },
  };
  const P = makePoseBuffer();
  fig.pose = (p = {}) => applyPose(fig, P, stands, p);
  // 两个姿势之间的过渡（起跑、以后的推后 / 避让）：各关节的转动球面插值、骨盆与矛的位置线性插值。w = 0 是 pA，1 是 pB。
  const BL = BONES.filter((n) => !/Shape$/.test(n)).map((n) => J[n]), qa = new Float64Array(BL.length * 4), pa = new Float64Array(6);
  fig.blend = (pA, pB, w) => {
    if (w <= 0) return fig.pose(pA);
    if (w >= 1) return fig.pose(pB);
    applyPose(fig, P, stands, pA);
    for (let i = 0; i < BL.length; i++) BL[i].quaternion.toArray(qa, i * 4);
    J.pelvis.position.toArray(pa, 0); J.spear.position.toArray(pa, 3);
    applyPose(fig, P, stands, pB);
    for (let i = 0; i < BL.length; i++) { T.q4.copy(BL[i].quaternion); BL[i].quaternion.fromArray(qa, i * 4).slerp(T.q4, w); }
    J.pelvis.position.set(lerp(pa[0], J.pelvis.position.x, w), lerp(pa[1], J.pelvis.position.y, w), lerp(pa[2], J.pelvis.position.z, w));
    J.spear.position.set(lerp(pa[3], J.spear.position.x, w), lerp(pa[4], J.spear.position.y, w), lerp(pa[5], J.spear.position.z, w));
  };
  fig.pose({});
  return fig;
}

// ================================================================ 姿势
// 步态参数（标准身材的单位；腿长不同的人按 legS 缩放）。S = 一个周期前进的距离，D = 着地占周期的比例，
// td = 着地瞬间前脚掌在髋下方之前多远，lift = 摆动腿最高抬多高，heel = 离地前脚跟抬起的角度。
export const GAIT = {
  walk: { S: 1.15, D: 0.62, td: 0.36, lift: 0.075, heel: 45 * D2R, cycle: 1.08, hip: -0.035, bob: 0.016, lean: 0.03, yaw: 0.07, roll: 0.035, arm: 0.30, elbow: 0.28, width: 0.09 },
  run: { S: 2.2, D: 0.36, td: 0.36, lift: 0.30, heel: 60 * D2R, cycle: 0.70, hip: -0.06, bob: -0.028, lean: 0.20, yaw: 0.14, roll: 0.05, arm: 0.72, elbow: 1.45, width: 0.07 },
};

function makePoseBuffer() {
  return {
    pel: new Float64Array(6), spi: new Float64Array(3), che: new Float64Array(3), nec: new Float64Array(2), hea: new Float64Array(3),
    arm: [new Float64Array(4), new Float64Array(4)],
    foot: [new Float64Array(6), new Float64Array(6)],   // 踝的目标 x, y, z、脚的俯仰、脚的水平转、脚的侧倾
    spear: 0, sd: new THREE.Vector3(), grip: 0,
    gf: null, sc: 1, turn: 0,                           // 地面回调、身高缩放、转弯曲率（自身单位）
    a: new Float64Array(5), b: new Float64Array(5),     // 摆动腿的起点 / 终点（x, y, z, 俯仰, 水平转）
  };
}

const _armB = [new Float64Array(4), new Float64Array(4)];
const setArm = (a, name, k = 1) => { const v = ARM[name]; a[0] = v[0] * D2R * k; a[1] = v[1] * D2R * k; a[2] = v[2] * D2R * k; a[3] = v[3] * D2R * k; };
/** 自身坐标（标准身材单位）(x, z) 处的地面高度；没给地面就是 0。 */
const gAt = (P, x, z) => (P.gf ? P.gf(x * P.sc, z * P.sc) / P.sc : 0);

function applyPose(fig, P, stands, p) {
  const sp = fig.spec, J = fig.joints, L = sp.legS;
  const act = p.action || 'stand', t = p.t || 0;
  P.pel.fill(0); P.spi.fill(0); P.che.fill(0); P.nec.fill(0); P.hea.fill(0); P.spear = 0;
  P.foot[0][5] = 0; P.foot[1][5] = 0;
  P.gf = p.ground || null; P.sc = sp.scale; P.turn = (p.turn || 0) * sp.scale; P.plant = p.plant || null;
  const vi = (v) => ((v % stands.length) + stands.length) % stands.length;
  const st = stands[vi(p.variant ?? sp.variant)];
  P.hideA = st[4] === 'hide' ? 1 : 0;
  if (act === 'stand') standPose(fig, P, st, t, p);
  else if (act === 'lean') leanPose(fig, P, t);
  else if (act === 'sit') sitPose(fig, P, t, p.seat ?? 0.45, p.variant ?? sp.variant);
  else gaitPose(fig, P, act === 'run' ? GAIT.run : GAIT.walk, (((p.phase || 0) % 1) + 1) % 1, act === 'run');
  // ---- 手臂的第二个姿势（切换手势、小动作）：两组角度线性插值，藏手的程度也跟着插值
  let hide = P.hideA;
  if (p.armB !== undefined && p.armB !== null && p.armW > 0 && (act === 'stand' || act === 'lean' || act === 'sit')) {
    const sb = stands[vi(p.armB)], w = Math.min(1, p.armW);
    setArm(_armB[0], sb[1]); setArm(_armB[1], sb[2]);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) P.arm[i][k] += (_armB[i][k] - P.arm[i][k]) * w;
    hide += ((sb[4] === 'hide' ? 1 : 0) - hide) * w;
  }
  // ---- 叠加层（都可省略，缺省 0）：前倾、躯干水平转、骨盆平移
  if (p.lean) { P.pel[4] -= p.lean * 0.2; P.spi[1] -= p.lean * 0.45; P.che[1] -= p.lean * 0.35; }
  if (p.torso) { P.spi[0] += p.torso * 0.4; P.che[0] += p.torso * 0.6; }
  if (p.hip) { P.pel[0] += p.hip[0] / P.sc; P.pel[2] += p.hip[1] / P.sc; if (p.hip[2]) P.pel[1] += p.hip[2] / P.sc; }
  headTurn(P, p.headYaw || 0, p.headPitch || 0);
  const hs = 1 - 0.99 * hide;
  fig.limbs.arm[0][2].scale.setScalar(hs); fig.limbs.arm[1][2].scale.setScalar(hs);

  // ---- 赋值：躯干、头
  J.pelvis.position.set(P.pel[0], P.pel[1], P.pel[2]);
  J.pelvis.rotation.set(P.pel[5], P.pel[3], P.pel[4]);
  J.spine.rotation.set(P.spi[2], P.spi[0], P.spi[1]);
  J.chest.rotation.set(P.che[2], P.che[0], P.che[1]);
  J.neck.rotation.set(0, P.nec[0], P.nec[1]);
  J.head.rotation.set(P.hea[2], P.hea[0], P.hea[1]);
  // ---- 手臂（左臂镜像：外展、内旋取反）
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1, a = P.arm[i];
    const A = fig.limbs.arm[i];
    A[0].rotation.set(-s * a[0], s * a[2], a[1]);
    A[1].rotation.set(0, 0, a[3]);
    A[2].rotation.set(0, 0, 0);
  }
  // ---- 站着时脚分得很开（迈步、退步的中途）：骨盆下沉到两条腿都够得着（人跨大步时本来就会蹲低一点），否则 IK 会把脚从地上拽起来
  if (act === 'stand') {
    const pel = J.pelvis, Lm = (THIGH + SHIN) * L * 0.985;
    let drop = 0;
    for (let i = 0; i < 2; i++) {
      const F = P.foot[i], hz = fig.limbs.leg[i][0].position.z;
      const dx = F[0] - pel.position.x, dz = F[2] - (pel.position.z + hz), h2 = dx * dx + dz * dz, vy = pel.position.y - F[1];
      if (h2 < Lm * Lm) { const need = vy - Math.sqrt(Lm * Lm - h2); if (need > drop) drop = need; }
    }
    if (drop > 0) pel.position.y -= drop;
  }
  // ---- 腿：两节 IK
  for (let i = 0; i < 2; i++) legIK(J.pelvis, fig.limbs.leg[i], P.foot[i], L);
  // ---- 矛：握在右手心，方向由姿势给
  if (P.spear && fig.opts.spear) placeSpear(fig, P);
}

/**
 * 把一只站定的脚放到地面上：F[0] / F[2]（踝的水平位置）、F[4]（水平转）已给，算出踝高 F[1]、俯仰 F[3]、侧倾 F[5]。
 * 脚跟、前脚掌、脚尖、左右各取一点地面高度：差得少（坡面）就让脚掌贴着坡；差得多（台阶边）就放平、踩在高的那一级上。
 * 返回脚下地面的高度。
 */
function plantFoot(fig, P, F) {
  const L = fig.spec.legS, c = Math.cos(F[4]), s = -Math.sin(F[4]), px = -s, pz = c;
  const hx = -0.05 * L, bx = BALL * L, tx = 0.19 * L, w = 0.045 * L, x = F[0], z = F[2];
  const gh = gAt(P, x + c * hx, z + s * hx), gb = gAt(P, x + c * bx, z + s * bx), gt = gAt(P, x + c * tx, z + s * tx);
  const gl = gAt(P, x - px * w, z - pz * w), gr = gAt(P, x + px * w, z + pz * w);
  let g;
  if (Math.abs(gb - gh) < 0.05 && Math.abs(gt - gb) < 0.04) {
    const a = Math.atan2(gb - gh, bx - hx);
    g = gh + (gb - gh) * (-hx / (bx - hx)); F[3] = a; F[1] = g + ANKLE * L / Math.cos(a);
  } else { g = Math.max(gh, gb, gt); F[3] = 0; F[1] = g + ANKLE * L; }
  F[5] = Math.abs(gl - gr) < 0.04 ? Math.atan2(gl - gr, 2 * w) : 0;
  if (F[5] === 0 && Math.abs(gl - gr) >= 0.04) F[1] = Math.max(F[1], Math.max(gl, gr) + ANKLE * L);
  return g;
}

/**
 * 站姿：重心落在一条腿上（骨盆向那侧移、另一侧髋下沉、肩反向微倾），另一只脚略向前向外、膝微屈。
 * 叠加层（p 里可选）：weight（-1 左腿 … 1 右腿，缺省 = 这个人习惯的那条腿；在两腿间平滑变化就是"重心转移"）、
 *   foot = [[dx, dz, 抬起, 水平转], [同左]]（左、右脚相对站定位置的偏移，米；水平转绕原点、弧度）。
 */
function standPose(fig, P, st, t, p = {}) {
  const sp = fig.spec, L = sp.legS, side = sp.support, f = -side;
  const br = Math.sin(2 * Math.PI * t / sp.breathT + sp.breathPh);
  const wgt = p.weight ?? side;                          // 重心在哪条腿（连续值）
  const guard = fig.kind === 'guard';
  P.pel[0] = -0.01; P.pel[1] = HIP_Y * L - 0.014 - 0.004 * (1 - Math.abs(wgt)); P.pel[2] = wgt * 0.03;
  P.pel[3] = wgt * 0.05; P.pel[4] = guard ? 0.02 : 0; P.pel[5] = -wgt * 0.06;
  P.spi[1] = guard ? -0.01 : 0.01; P.spi[2] = wgt * 0.03;
  P.che[1] = 0.006 * br - (guard ? 0.0 : 0.012); P.che[2] = wgt * 0.03; P.che[0] = -wgt * 0.03;
  P.hea[2] = -wgt * 0.03;
  P.nec[1] = -0.02;
  // 脚：各自落在自己脚下的地面上；骨盆跟着低的那只脚走（高的那条腿多弯一点），身体保持竖直
  const fs = P.foot[(side + 1) / 2], ff = P.foot[(f + 1) / 2];
  fs[0] = 0.0; fs[2] = side * 0.10; fs[4] = -side * 0.12;
  ff[0] = 0.10 * L; ff[2] = f * 0.15; ff[4] = -f * 0.3;
  let lift0 = 0, lift1 = 0;
  if (p.foot) {
    for (let i = 0; i < 2; i++) {
      const o = p.foot[i]; if (!o) continue;
      const F = P.foot[i], a = o[3] || 0;
      if (a) { const c = Math.cos(a), s = Math.sin(a), x = F[0], z = F[2]; F[0] = x * c + z * s; F[2] = -x * s + z * c; F[4] += a; }
      F[0] += o[0] / P.sc; F[2] += o[1] / P.sc;
      if (i === 0) lift0 = (o[2] || 0) / P.sc; else lift1 = (o[2] || 0) / P.sc;
    }
  }
  const g0 = plantFoot(fig, P, P.foot[0]), g1 = plantFoot(fig, P, P.foot[1]);
  P.foot[0][1] += lift0; P.foot[1][1] += lift1;
  P.pel[1] += Math.min(g0, g1) - 0.15 * Math.abs(g0 - g1) + 0.25 * Math.min(lift0, lift1);
  // 手臂
  setArm(P.arm[0], st[1]); setArm(P.arm[1], st[2]);
  for (const a of P.arm) { a[0] += 0.006 * br; a[3] += 0.01 * br; }
  if (st[3] && fig.opts.spear) {
    P.spear = st[3];
    if (st[3] === 1) P.sd.set(0.0, 1, 0.0).normalize();
    else P.sd.set(-0.32, 1, 0.12).normalize();
  }
}

/**
 * 倚着栏杆：脚站在栏杆后约 0.45 米，上身前倾约 25°，两条前臂交叠着搭在身前约 1 米高的栏杆上，往下看（俯视由 headPitch 再加）。
 */
function leanPose(fig, P, t) {
  const sp = fig.spec, L = sp.legS, side = sp.support;
  const br = Math.sin(2 * Math.PI * t / sp.breathT + sp.breathPh);
  P.pel[0] = -0.06; P.pel[1] = HIP_Y * L - 0.02; P.pel[2] = side * 0.02;
  P.pel[4] = -0.14; P.pel[5] = -side * 0.04; P.pel[3] = side * 0.04;
  P.spi[1] = -0.22; P.che[1] = -0.16 + 0.005 * br; P.che[2] = side * 0.02;
  P.nec[1] = 0.06; P.hea[1] = -0.12;
  const a = P.foot[0], b = P.foot[1];
  a[0] = -0.04 + (side < 0 ? 0 : 0.08) * L; a[2] = -0.11; a[4] = 0.15;
  b[0] = -0.04 + (side > 0 ? 0 : 0.08) * L; b[2] = 0.11; b[4] = -0.15;
  const g1 = plantFoot(fig, P, a), g2 = plantFoot(fig, P, b);
  P.pel[1] += Math.min(g1, g2);
  for (const A of P.arm) { A[0] = 0.16; A[1] = 0.5; A[2] = 1.05; A[3] = 1.5 + 0.01 * br; }
  P.arm[1][1] = 0.56; P.arm[1][3] = 1.45;    // 右前臂压在左前臂上面一点
}

/**
 * 坐：坐在离脚下地面 seat 米高的边沿上（门口平台的边、矮墙），大腿向前、小腿垂下、脚踩地；手放在大腿上或交握在膝上。
 */
function sitPose(fig, P, t, seat, variant) {
  const sp = fig.spec, L = sp.legS, br = Math.sin(2 * Math.PI * t / sp.breathT + sp.breathPh);
  const g0 = gAt(P, 0.42 * L, 0);
  P.pel[0] = -0.06; P.pel[1] = seat / P.sc + 0.1 * L; P.pel[4] = 0.12;
  P.spi[1] = -0.14; P.che[1] = -0.1 + 0.006 * br; P.nec[1] = 0.02; P.hea[1] = 0.02;
  const a = P.foot[0], b = P.foot[1], spread = (variant % 2) ? 0.08 : 0.0;
  a[0] = 0.40 * L; a[2] = -0.12 - spread; a[4] = 0.18;
  b[0] = (0.40 - (variant % 3 === 2 ? 0.1 : 0)) * L; b[2] = 0.12 + spread; b[4] = -0.18;
  plantFoot(fig, P, a); plantFoot(fig, P, b);
  if (P.pel[1] - g0 < 0.3) P.pel[1] = g0 + 0.3;
  const clasp = variant % 2 === 1;
  for (const A of P.arm) { A[0] = 0.08; A[1] = clasp ? 0.45 : 0.3; A[2] = clasp ? 0.8 : 0.35; A[3] = clasp ? 0.9 : 0.75; }
}

/**
 * 转弯时着地的脚：直线上它在自身坐标 (x0 − s, z0)（s = 从着地中点起人走过的距离）；人沿曲率 k 的圆弧走（k > 0 左转），
 * 地上的那一点在自身坐标里还要反转 k·s。out = [x, z]，返回脚的水平转的增量。
 */
function turnPt(k, x0, z0, s, out) {
  if (Math.abs(k) < 1e-5) { out[0] = x0 - s; out[1] = z0; return 0; }
  const th = k * s, dx = Math.sin(th) / k, dz = -(1 - Math.cos(th)) / k, c = Math.cos(th), sn = Math.sin(th);
  const vx = x0 - dx, vz = z0 - dz;
  out[0] = vx * c - vz * sn; out[1] = vx * sn + vz * c; return -th;
}

/** 着地期 u（0..1）时踝的位置与脚的角度，写进 o = [x, y, z, 俯仰, 水平转]。前脚掌钉在地上，脚掌贴着坡面，后段脚跟抬起。 */
function stanceAnkle(fig, P, G, run, u, z0, yaw0, o, plant = null) {
  const L = fig.spec.legS, travel = G.S * G.D * L, xm = G.td * L - travel / 2;
  let dyaw;
  if (plant) { _xy[0] = plant[0]; _xy[1] = plant[1]; dyaw = plant[2]; }   // 落脚点由摆放的人按世界坐标钉住（自身坐标、标准身材单位）
  else dyaw = turnPt(P.turn, xm, z0, travel * (u - 0.5), _xy);
  const yaw = yaw0 + dyaw, c = Math.cos(yaw), s = -Math.sin(yaw), bx = _xy[0], bz = _xy[1];
  const by = gAt(P, bx, bz), slope = P.gf ? Math.atan((gAt(P, bx + c * 0.1, bz + s * 0.1) - gAt(P, bx - c * 0.1, bz - s * 0.1)) / 0.2) : 0;
  const a = slope - G.heel * smooth(run ? 0.4 : 0.55, 1, u), ca = Math.cos(a), sa = Math.sin(a);
  const hx = -BALL * L, hy = ANKLE * L, ox = hx * ca - hy * sa, oy = hx * sa + hy * ca;
  o[0] = bx + c * ox; o[2] = bz + s * ox; o[1] = by + oy; o[3] = a; o[4] = yaw;
}

/**
 * 走 / 跑：着地的脚在地面上不动（在人的自身坐标里以 stride 的速度向后退，转弯时还跟着反转），摆动的脚抬起前送；
 * 骨盆起伏、转动，手臂与腿反向摆。有地面时脚落在坡面上，上坡略多前倾、下坡略少。
 */
function gaitPose(fig, P, G, ph, run) {
  const sp = fig.spec, L = sp.legS, guard = fig.kind === 'guard', robe = fig.kind === 'robed' || fig.kind === 'woman';
  const D = G.D;
  const grade = P.gf ? (gAt(P, 0.4, 0) - gAt(P, -0.4, 0)) / 0.8 : 0;    // 沿前进方向的坡度（上坡为正）
  const lean = G.lean + clamp(grade, -0.15, 0.15) * (run ? 0.8 : 0.5);
  const c2 = Math.cos(4 * Math.PI * (ph - D / 2)), c1 = Math.cos(2 * Math.PI * ph);
  P.pel[0] = 0; P.pel[1] = HIP_Y * L + G.hip * L + G.bob * L * c2 + gAt(P, 0, 0) - (Math.abs(grade) * 0.3 + Math.max(0, grade) * 0.45) * L; P.pel[2] = 0;
  P.pel[3] = G.yaw * c1; P.pel[4] = -lean * 0.45; P.pel[5] = -G.roll * Math.cos(2 * Math.PI * (ph - D / 2));
  P.spi[1] = -lean * 0.35; P.spi[0] = -G.yaw * 0.4 * c1;
  P.che[1] = -lean * 0.2; P.che[0] = -G.yaw * 1.0 * c1;
  P.nec[1] = lean * 0.45; P.hea[1] = lean * 0.5;
  // 脚：i = 0 左（相位差半个周期）、1 右
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1, q = ((ph + (i === 0 ? 0.5 : 0)) % 1), F = P.foot[i], z0 = s * G.width, yaw0 = -s * 0.08;
    const pl = P.plant ? P.plant[i] : null;
    if (q < D) {
      stanceAnkle(fig, P, G, run, q / D, z0, yaw0, P.a, pl);
      F[0] = P.a[0]; F[1] = P.a[1]; F[2] = P.a[2]; F[3] = P.a[3]; F[4] = P.a[4];
    } else {
      const u = (q - D) / (1 - D), A = P.a, Bn = P.b;
      stanceAnkle(fig, P, G, run, 1, z0, yaw0, A);           // 离地的地方（随身体走的那一版）
      if (pl) {                                              // 给了落脚点：刚离地时从钉住的那一点出发，摆动的前 30% 里过渡到随身体走的那一版，免得脚后半程追得太急
        stanceAnkle(fig, P, G, run, 1, z0, yaw0, _swA, pl);
        const k = 1 - smooth(0, 0.3, u);
        for (let j = 0; j < 5; j++) A[j] += (_swA[j] - A[j]) * k;
      }
      stanceAnkle(fig, P, G, run, 0, z0, yaw0, Bn);          // 下一次着地的地方
      const e = smooth(run ? 0.1 : 0.0, 1, u);
      F[0] = lerp(A[0], Bn[0], e) + (run ? -0.06 * L * Math.sin(Math.PI * smooth(0, 0.6, u)) : 0);
      F[2] = lerp(A[2], Bn[2], e);
      F[4] = lerp(A[4], Bn[4], e);
      F[1] = lerp(A[1], Bn[1], u) + G.lift * L * Math.pow(Math.sin(Math.PI * Math.min(1, u * (run ? 1.15 : 1))), run ? 1.3 : 1);
      F[1] = Math.max(F[1], gAt(P, F[0], F[2]) + ANKLE * L * 0.9);   // 迈上台阶时不蹭进去
      const flat = Bn[3];                                      // 着地处的坡面角
      F[3] = lerp(A[3], flat + (run ? 0.05 : 0.12), smooth(0, 0.75, u));            // 前送时脚尖微翘
      F[3] = lerp(F[3], flat + (run ? 0.025 : 0), smooth(0.85, 1, u));
    }
  }
  // 手臂：右臂随左腿（右脚着地 ph ≈ 0 时右臂在后）
  const amp = G.arm * (robe ? 0.75 : 1) * (fig.kind === 'child' ? 1.1 : 1);
  for (let i = 0; i < 2; i++) {
    const a = P.arm[i], sw = (i === 0 ? 1 : -1) * c1;   // sw > 0 = 这只手臂在前
    a[0] = (run ? 0.16 : 0.08) + (guard ? 0.12 : 0);
    a[1] = (run ? 0.12 : 0.02) + amp * sw;
    a[2] = run ? 0.4 : 0.15;
    a[3] = G.elbow + 0.25 * Math.max(0, sw) + (run ? -0.1 * Math.max(0, -sw) : 0);
  }
  if (guard && fig.opts.spear) {
    // 跑的时候矛斜拿在右手里：手臂摆幅小，矛头朝前上方
    const a = P.arm[1], sw = -c1;
    a[0] = 0.22; a[1] = 0.55 + 0.1 * sw; a[2] = 0.55; a[3] = 1.35;
    P.spear = 3; P.sd.set(0.75, 0.62, -0.2).normalize();
  }
  if (guard && fig.opts.shield) {
    const a = P.arm[0], sw = c1;
    a[0] = 0.3; a[1] = 0.25 + 0.12 * sw; a[2] = 0.05; a[3] = 1.5;
  }
}
const _xy = [0, 0];
const _swA = new Float64Array(5);

/** 转头：先由颈和头完成，超过约 55° 的部分平滑地分一部分给胸和腰（肩跟着转）。 */
function headTurn(P, yaw, pitch) {
  const a = Math.abs(yaw), w = 12 * D2R, k = 55 * D2R;
  const ex = w * Math.log(1 + Math.exp((a - k) / w)) - w * Math.log(1 + Math.exp(-k / w));
  const torso = 0.6 * Math.max(0, ex), nh = (a - torso) * Math.sign(yaw), tv = torso * Math.sign(yaw);
  P.spi[0] += 0.4 * tv; P.che[0] += 0.6 * tv;
  P.nec[0] += 0.45 * nh; P.hea[0] += 0.55 * nh;
  P.nec[1] += 0.4 * pitch; P.hea[1] += 0.6 * pitch;
}

/** 两节腿的 IK：已知髋（由骨盆的位置与转动算出）和踝的目标，膝朝前弯；再按脚的俯仰 / 水平转摆脚。 */
function legIK(pel, leg, F, L) {
  const { v1: hip, v2: d, v3: kn, v4: x, v5: y, v6: z, q1, q2, q3, q4, m1 } = T;
  const L1 = THIGH * L, L2 = SHIN * L;
  hip.copy(leg[0].position).applyQuaternion(pel.quaternion).add(pel.position);
  d.set(F[0], F[1], F[2]).sub(hip);
  let dist = d.length(); d.multiplyScalar(1 / dist);
  leg[0].userData.reach = dist / (L1 + L2);   // 调试用：> 1 说明脚够不着目标（会打滑）
  dist = clamp(dist, 0.25 * (L1 + L2), 0.9995 * (L1 + L2));
  const ca = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
  // 膝朝前（随脚的水平转稍向外）
  x.set(Math.cos(F[4]), 0, -Math.sin(F[4])); x.addScaledVector(d, -x.dot(d)).normalize();
  kn.copy(d).multiplyScalar(ca).addScaledVector(x, sa);            // 大腿方向
  // 大腿：骨的 -y 沿大腿，+x 尽量朝膝的前方
  y.copy(kn).negate(); z.copy(x).addScaledVector(y, -x.dot(y)).normalize();
  m1.makeBasis(z, y, T.v7.crossVectors(z, y)); q1.setFromRotationMatrix(m1);           // 大腿的朝向（人的自身坐标）
  q2.copy(pel.quaternion).invert().multiply(q1); leg[0].quaternion.copy(q2);
  // 小腿
  kn.multiplyScalar(L1).add(hip);                                     // 膝的位置
  y.set(F[0], F[1], F[2]).sub(kn);
  y.normalize().negate();
  z.copy(x).addScaledVector(y, -x.dot(y)).normalize();
  m1.makeBasis(z, y, T.v7.crossVectors(z, y)); q3.setFromRotationMatrix(m1);
  q2.copy(q1).invert().multiply(q3); leg[1].quaternion.copy(q2);
  // 脚：先水平转再俯仰
  T.e.set(F[5], F[4], F[3]); q4.setFromEuler(T.e);
  q2.copy(q3).invert().multiply(q4); leg[2].quaternion.copy(q2);
}

/** 把矛放到右手心：拄地时矛尾落在地上，靠肩 / 斜拿时按握点到矛尾的距离放。 */
function placeSpear(fig, P) {
  const J = fig.joints, g = fig.group, { v1, m1 } = T;
  g.updateMatrixWorld(true);
  m1.copy(g.matrixWorld).invert();
  v1.setFromMatrixPosition(J.gripR.matrixWorld).applyMatrix4(m1);    // 手心（人的自身坐标）
  const d = P.sd;
  const grip = P.spear === 3 ? 1.05 : (v1.y - gAt(P, v1.x, v1.z)) / d.y;   // 握点离矛尾多远（拄地时矛尾落在地面上）
  J.spear.position.copy(v1).addScaledVector(d, -grip);
  J.spear.quaternion.setFromUnitVectors(T.up, d);
}
