// 街道镜头里的马和骑手。对外接口（street-page.js 只用这些）：
//   createHorse(set) → { root, rider, pose(t) → { l, v, lean }, check(t0, t1, dt) }
//   root 加进场景；pose(t) 把马摆到第 t 秒（无状态）；check() 返回蹄子离路面的误差、着地时的滑动、骑手头顶的最高点。
// 马走到哪里、多快，由 shot.js 的 horseL(t) / horseV(t) 决定；路线和路面由 set.path(l) / set.roadY(x, z) 给。
//
// 马与骑手就是远景的 Rider，用两个选项接到街上：
//   1) 材质工厂：MeshStandardMaterial（舞台的平行光 + 天光 + 阴影图），飘动的部分（斗篷、尾巴）在顶点着色器里
//      注入与远景相同的位移（onBeforeCompile），投影用的深度材质注入同样的位移，所以影子也跟着飘。
//   2) 路线：rider.poseRoute(t, ROUTE) 沿 set.path 奔跑，蹄子按路线坐标钉在 set.roadY 上。
//   3) 合并绘制（缺省开；地址参数 ?hbatch=0 用回原来的一百多个小网格）："刚体蒙皮"——rider 的每个部件网格就是一根骨
//      （Skeleton 只读骨的 matrixWorld，部件的位置、转角、缩放仍由 rider.poseRoute 每帧照常算），所有部件的几何体
//      （各自的局部坐标）合成两个 SkinnedMesh：不飘的一个、飘动的（斗篷、尾巴）一个；颜色放顶点色。原来的网格设成不可见，
//      只当骨头。蒙皮矩阵里有非均匀缩放，所以法线改用骨矩阵的逆转置（见 SKIN_NORMAL）。合并按遍历自动做：rider 加了部件不用改这里。
import * as THREE from 'three';
import { Rider } from '../rider.js';
import { makeShared } from '../glsl.js';
import { T, horseL, horseV } from './shot.js';

export const HORSE = {
  // 颜色（线性反照率）：白马比路面（0.33）和墙（0.60）都亮，但不到纸白；白袍、斗篷略暗于马；皮具、蹄保持深色
  HORSE: 0.80, ROBE: 0.70, CLOAK: 0.72, GAIN: 2.2, MAX: 0.82,
};

// 着色器注入：与 rider.js 远景着色器里 FLOW 那段相同的位移（comments must stay ASCII）
const FLOW_PARS = /* glsl */`
uniform vec4 uFlow;
uniform float uTime;
`;
const FLOW_BODY = /* glsl */`
{
  float fu = uv.x;
  float ph = fu * uFlow.y - uTime * uFlow.z + uv.y * 2.1;
  transformed.y += (sin(ph) * 0.7 + sin(ph * 1.9 + 1.3) * 0.3) * uFlow.x * fu - uFlow.w * fu * fu;
  transformed.z += cos(ph * 0.8 + uv.y * 3.0) * uFlow.x * 0.35 * fu;
}
`;
function injectFlow(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFlow = uniforms.uFlow; sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + FLOW_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FLOW_BODY);
  };
  mat.customProgramCacheKey = () => 'rider-flow';
}

/** Rider 的材质工厂：按原来的颜色分档换成标准材质；飘动的带子加位移，并给它配一个同样位移的投影深度材质。 */
function streetMaterial({ color, flow, side, uniforms }) {
  const [r, g, b] = color, key = r.toFixed(2);
  let c;
  if (key === '0.33' || key === '0.40') c = [HORSE.HORSE, HORSE.HORSE * 0.99, HORSE.HORSE * 0.95];   // 马身、鬃尾
  else if (key === '0.38') c = [HORSE.ROBE, HORSE.ROBE * 0.99, HORSE.ROBE * 0.96];                    // 白袍
  else if (key === '0.43') c = [HORSE.CLOAK, HORSE.CLOAK * 0.99, HORSE.CLOAK * 0.96];                 // 斗篷
  else c = [r, g, b].map((x) => Math.min(HORSE.MAX, x * HORSE.GAIN));                               // 皮肤、手杖、蹄、皮具
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness: 0.85, metalness: 0, side, flatShading: !!flow });
  uniforms.uTime = { value: 0 };
  m.uniforms = uniforms;
  if (flow) {
    injectFlow(m, uniforms);
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side });
    injectFlow(d, uniforms);
    m.userData.depth = d;
  }
  return m;
}

export function createHorse(set, opts = {}) {
  const batch = opts.batch ?? (new URLSearchParams(location.search).get('hbatch') !== '0');
  const parts = [];
  const rider = new Rider(makeShared(), { material: batch ? placeholderMaterial(parts) : streetMaterial });
  const root = rider.root;
  if (batch) buildBatch(rider, parts);
  else rider.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (o.material.userData.depth) o.customDepthMaterial = o.material.userData.depth;
  });

  /** 路线：给 Rider.poseRoute 用。路线坐标 (l, c)：l 是 set.path 的弧长，c 是向马的右手侧的横距。 */
  const ROUTE = {
    t0: 0, t1: T.DURATION,
    L: horseL, V: horseV,
    frame: (l) => set.path(l),
    point: (l, c) => { const p = set.path(l); return { x: p.x - p.dir[1] * c, z: p.z + p.dir[0] * c }; },
    ground: (x, z) => set.roadY(x, z),
  };

  /** 摆到第 t 秒。返回 { l, v, lean }。 */
  function pose(t) {
    const o = rider.poseRoute(t, ROUTE);
    if (rider.syncBatch) rider.syncBatch();
    return { l: o.l, v: o.v, lean: o.lean };
  }

  /**
   * 检查：在 [t0, t1] 里每 dt 秒摆一次马。
   *   floor：着地的蹄底离路面的高度（最小 / 最大 / 平均，米）；slip：每只蹄子每次着地期间离开着地点的最大距离（米）；
   *   head：骑手头顶离路面的最大高度（米）与那一刻；lowest：每一刻最低那只蹄底离路面的最小 / 最大值（与旧版 check 同义）。
   */
  function check(t0 = 0, t1 = T.DURATION, dt = 1 / 120) {
    const p = new THREE.Vector3(), out = { min: 9, max: -9, n: 0, sum: 0 }, low = { min: 9, max: -9 };
    const anchor = [null, null, null, null], slip = [0, 0, 0, 0];
    let headMax = -9, headT = 0;
    for (let t = t0; t <= t1 + 1e-9; t += dt) {
      pose(t); root.updateMatrixWorld(true);
      let lo = 9;
      rider.legs.forEach((leg, i) => {
        leg.sole.getWorldPosition(p);
        const h = p.y - set.roadY(p.x, p.z); lo = Math.min(lo, h);
        if (leg.kind === 'plant') {
          out.min = Math.min(out.min, h); out.max = Math.max(out.max, h); out.sum += h; out.n++;
          if (!anchor[i]) anchor[i] = p.clone(); else slip[i] = Math.max(slip[i], p.distanceTo(anchor[i]));
        } else anchor[i] = null;
      });
      low.min = Math.min(low.min, lo); low.max = Math.max(low.max, lo);
      rider.mhead.getWorldPosition(p); const top = p.y + 0.30 - set.roadY(p.x, p.z);
      if (top > headMax) { headMax = top; headT = t; }
    }
    const f = (x) => +x.toFixed(4);
    return {
      floor: { min: f(out.min), max: f(out.max), mean: f(out.sum / out.n) },
      slip: slip.map((x) => +(x * 1000).toFixed(2)), slipUnit: 'mm',
      head: { max: f(headMax), t: +headT.toFixed(3) },
      lowest: { min: f(low.min), max: f(low.max) },
    };
  }
  return { root, rider, pose, check, route: ROUTE, batched: batch, batch: rider.batch || null };
}

// ================================================================ 合并绘制
/** 颜色分档（与 streetMaterial 相同）：rider 的原色 → 街道里的线性反照率 */
function streetColor(color) {
  const [r, g, b] = color, key = r.toFixed(2);
  if (key === '0.33' || key === '0.40') return [HORSE.HORSE, HORSE.HORSE * 0.99, HORSE.HORSE * 0.95];
  if (key === '0.38') return [HORSE.ROBE, HORSE.ROBE * 0.99, HORSE.ROBE * 0.96];
  if (key === '0.43') return [HORSE.CLOAK, HORSE.CLOAK * 0.99, HORSE.CLOAK * 0.96];
  return [r, g, b].map((x) => Math.min(HORSE.MAX, x * HORSE.GAIN));
}

/**
 * 合并模式下给 Rider 的材质工厂：不画，只占位。不飘的部件共用一个占位材质；飘动的部件各有一个（rider 每帧往它的
 * uniforms.uFlow / uTime 里写飘动参数，合并后的着色器从这里读）。工厂的调用顺序就是部件网格的创建顺序，
 * 颜色和飘动参数按这个顺序记在 parts 里，之后按网格的 id（同样是创建顺序）对上。
 */
function placeholderMaterial(parts) {
  const shared = new THREE.MeshBasicMaterial({ visible: false });
  return ({ color, flow, uniforms }) => {
    uniforms.uTime = { value: 0 };
    let m = shared;
    if (flow) { m = new THREE.MeshBasicMaterial({ visible: false }); m.uniforms = uniforms; }
    else if (!shared.uniforms) shared.uniforms = { uFlow: { value: new THREE.Vector4() }, uTime: { value: 0 } };
    parts.push({ color, flow: !!flow, uniforms });
    return m;
  };
}

// Normals: the bone matrices carry non-uniform scale, so transform normals by the inverse transpose of the bone matrix
// (each vertex has exactly one bone, weight 1 on skinIndex.x). Tangents are not used.
const SKIN_NORMAL = /* glsl */`
#ifdef USE_SKINNING
  mat4 skinMatrix = boneMatX;
  objectNormal = mat3( bindMatrixInverse ) * ( inverse( transpose( mat3( boneMatX ) ) ) * objectNormal );
#endif
`;
const FLOWS_PARS = /* glsl */`
uniform vec4 uFlows[ FLOW_COUNT ];
uniform float uTime;
attribute float flowId;
`;
const FLOWS_BODY = /* glsl */`
{
  vec4 uFlow = uFlows[ int( flowId + 0.5 ) ];
  float fu = uv.x;
  float ph = fu * uFlow.y - uTime * uFlow.z + uv.y * 2.1;
  transformed.y += (sin(ph) * 0.7 + sin(ph * 1.9 + 1.3) * 0.3) * uFlow.x * fu - uFlow.w * fu * fu;
  transformed.z += cos(ph * 0.8 + uv.y * 3.0) * uFlow.x * 0.35 * fu;
}
`;
function patchBatch(mat, key, flowU) {
  mat.onBeforeCompile = (sh) => {
    let v = sh.vertexShader.replace('#include <skinnormal_vertex>', SKIN_NORMAL);
    if (flowU) {
      sh.uniforms.uFlows = flowU.uFlows; sh.uniforms.uTime = flowU.uTime;
      sh.defines = { ...(sh.defines || {}), FLOW_COUNT: flowU.uFlows.value.length };
      v = v.replace('#include <common>', '#include <common>\n' + FLOWS_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FLOWS_BODY);
    }
    sh.vertexShader = v;
  };
  mat.customProgramCacheKey = () => key;
}

/** 把 rider 的部件网格按遍历合成两个刚体蒙皮网格，挂在 rider.root 下。 */
function buildBatch(rider, parts) {
  const meshes = [];
  rider.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const byId = [...meshes].sort((a, b) => a.id - b.id);
  if (byId.length !== parts.length) throw new Error(`horse batch: ${byId.length} meshes vs ${parts.length} materials`);
  byId.forEach((m, i) => { m.userData.part = parts[i]; });
  const flowMeshes = meshes.filter((m) => m.userData.part.flow);
  const bones = meshes;                                   // 每个部件网格就是一根骨（遍历顺序）
  const boneIndex = new Map(bones.map((m, i) => [m, i]));
  const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));

  const merge = (list, withFlow) => {
    let nv = 0, ni = 0;
    for (const m of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), fid = withFlow ? new Float32Array(nv) : null;
    const idx = new Uint32Array(ni);
    let v0 = 0, i0 = 0;
    for (const m of list) {
      const g = m.geometry, n = g.attributes.position.count, c = streetColor(m.userData.part.color), b = boneIndex.get(m);
      pos.set(g.attributes.position.array.subarray(0, n * 3), v0 * 3);
      nor.set(g.attributes.normal.array.subarray(0, n * 3), v0 * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, n * 2), v0 * 2);
      for (let k = 0; k < n; k++) {
        col[(v0 + k) * 3] = c[0]; col[(v0 + k) * 3 + 1] = c[1]; col[(v0 + k) * 3 + 2] = c[2];
        si[(v0 + k) * 4] = b; sw[(v0 + k) * 4] = 1;
        if (fid) fid[v0 + k] = flowMeshes.indexOf(m);
      }
      if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[i0 + k] = a[k] + v0; i0 += a.length; }
      else { for (let k = 0; k < n; k++) idx[i0 + k] = v0 + k; i0 += n; }
      v0 += n;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    if (fid) geo.setAttribute('flowId', new THREE.BufferAttribute(fid, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    return geo;
  };
  const make = (geo, mat) => {
    const sm = new THREE.SkinnedMesh(geo, mat);
    sm.bind(skeleton, new THREE.Matrix4());
    sm.castShadow = true; sm.receiveShadow = true;
    sm.frustumCulled = false;                     // 与原来相同：马不做视锥剔除（马离镜头最近时有一部分在画外）
    rider.root.add(sm);
    return sm;
  };
  // 不飘的部件：一次绘制
  const solidMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.FrontSide });
  patchBatch(solidMat, 'horse-batch-solid', null);
  const solid = make(merge(meshes.filter((m) => !m.userData.part.flow), false), solidMat);
  solid.name = 'horse-batch-solid';
  // 飘动的部件：一次绘制；飘动参数从各自的占位材质里每帧拷进 uFlows
  const flowU = { uFlows: { value: flowMeshes.map(() => new THREE.Vector4()) }, uTime: { value: 0 } };
  const flowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, flatShading: true });
  patchBatch(flowMat, 'horse-batch-flow', flowU);
  const flowDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  patchBatch(flowDepth, 'horse-batch-flow-depth', flowU);
  const flows = make(merge(flowMeshes, true), flowMat);
  flows.customDepthMaterial = flowDepth; flows.name = 'horse-batch-flow';
  // 原来的部件网格：不画，只当骨头（仍在场景里，矩阵照常更新）
  for (const m of meshes) { m.visible = false; m.castShadow = false; m.receiveShadow = false; }
  rider.syncBatch = () => {
    flowMeshes.forEach((m, k) => flowU.uFlows.value[k].copy(m.material.uniforms.uFlow.value));
    if (flowMeshes.length) flowU.uTime.value = flowMeshes[0].material.uniforms.uTime.value;
  };
  rider.batch = { solid, flows, skeleton, bones: bones.length, parts: meshes.length, flowParts: flowMeshes.length };
}
