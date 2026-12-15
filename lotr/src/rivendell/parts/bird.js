// 飞鸟（与场景无关的可复用零件）：程序化的小鸟——纺锤形的身子、头、扇形的尾、两段式的翅膀（内翼 + 外翼，外翼尖而窄），
// 翅膀按扇动角实时摆。一群鸟并成一个网格（每帧在 CPU 上重写顶点，每只约 80 个三角形），一次绘制（加阴影那一遍共两次）。
// 另给两个纯函数的小工具：按时间关键帧插值的飞行路线 flightPath、扇动 / 滑翔节奏 flapAngle。一切都是 t 的纯函数。
//
// 用法（见 garden/birds.js）：
//   const flock = createBirds(3, { span: 0.32 });            // 3 只，翼展 0.32 米
//   const path = flightPath([[t, x, y, z], …]);              // 时间关键帧（世界坐标）
//   每帧：const { p, v, a } = path(t); flock.set(i, { pos: p, vel: v, acc: a, flap: flapAngle(t, …) }); … flock.commit();
//   scene.add(flock.mesh)
// 鸟自身的坐标：+z 是头的方向，+y 向上，+x 是鸟的左翼。翼展、体长都按 span 缩放。
import * as THREE from 'three';

const G = 9.8;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * 按时间关键帧插值的路线：keys = [[t, x, y, z], …]（t 递增，间隔可以不均匀）。非均匀 Catmull-Rom（三次 Hermite，切线取相邻两点的差商）。
 * 返回 (t) => { p: [x, y, z], v: 速度, a: 加速度 }。t 在首尾关键帧之外时按端点的速度直线外推（鸟照样飞出画面）。
 */
export function flightPath(keys) {
  const n = keys.length, T = keys.map((k) => k[0]), Pk = keys.map((k) => [k[1], k[2], k[3]]);
  const M = Pk.map((p, i) => {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    return [0, 1, 2].map((c) => (Pk[b][c] - Pk[a][c]) / (T[b] - T[a]));
  });
  const out = { p: [0, 0, 0], v: [0, 0, 0], a: [0, 0, 0] };
  return (t) => {
    if (t <= T[0] || t >= T[n - 1]) {
      const i = t <= T[0] ? 0 : n - 1, dt = t - T[i];
      for (let c = 0; c < 3; c++) { out.v[c] = M[i][c]; out.p[c] = Pk[i][c] + M[i][c] * dt; out.a[c] = 0; }
      return out;
    }
    let i = 0; while (i < n - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], s = (t - T[i]) / h, s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
    const d00 = 6 * s2 - 6 * s, d10 = 3 * s2 - 4 * s + 1, d01 = -6 * s2 + 6 * s, d11 = 3 * s2 - 2 * s;
    const e00 = 12 * s - 6, e10 = 6 * s - 4, e01 = -12 * s + 6, e11 = 6 * s - 2;
    for (let c = 0; c < 3; c++) {
      const p0 = Pk[i][c], p1 = Pk[i + 1][c], m0 = M[i][c] * h, m1 = M[i + 1][c] * h;
      out.p[c] = h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
      out.v[c] = (d00 * p0 + d10 * m0 + d01 * p1 + d11 * m1) / h;
      out.a[c] = (e00 * p0 + e10 * m0 + e01 * p1 + e11 * m1) / (h * h);
    }
    return out;
  };
}

/**
 * 扇动角（弧度，正 = 翼尖向上）：一阵扇几下、一阵滑翔（小鸟的"波状飞行"）。
 *   hz 扇动频率；amp 扇动幅度；burst / glide：一阵扇多少秒、滑翔多少秒（glide = 0 一直扇）；phase：错开相位（秒）；glideAngle：滑翔时翅膀的上反角。
 */
export function flapAngle(t, { hz = 6, amp = 0.9, burst = 0.9, glide = 0.45, phase = 0, glideAngle = 0.12 } = {}) {
  const tt = t + phase;
  let e = 1;
  if (glide > 0) {
    const P = burst + glide, u = ((tt % P) + P) % P, r = 0.12;   // 扇和滑之间 0.12 秒的过渡
    e = u < burst ? clamp(u / r, 0, 1) * clamp((burst - u) / r, 0, 1) : 0;
    e = e * e * (3 - 2 * e);
  }
  // 下扇比上扬快一点（下扇占周期的 55%，但走得更有力：用 sin 的不对称变形）
  const ph = 2 * Math.PI * hz * tt, s = Math.sin(ph + 0.35 * Math.sin(ph));
  return e * (amp * s + 0.15) + (1 - e) * glideAngle;
}

/**
 * 一群鸟。n：只数；o：span（翼展，米）、body（体色，线性）、belly（腹色）、wing（翅色）、castShadow。
 * 返回 { mesh, set(i, { pos, vel, acc, flap, fold, visible }), commit() }：
 *   pos 世界坐标；vel 速度（定朝向，头朝飞的方向，俯仰随爬升 / 下降）；acc 加速度（定侧倾：转弯时往弯里倾，按协调转弯算）；
 *   flap 扇动角（弧度，见 flapAngle）；fold 0..1 外翼收拢多少（滑翔、刹车时）；visible false = 这一只收起来（缩成一点，不另开绘制）。
 */
export function createBirds(n, o = {}) {
  const span = o.span ?? 0.3, S = span / 0.3;
  const body = o.body || [0.075, 0.058, 0.045], belly = o.belly || [0.24, 0.19, 0.14], wingC = o.wing || [0.055, 0.045, 0.038];
  // ---- 鸟自身坐标里的模板（span = 0.3 米时的尺寸）
  // 身子：沿 z 的纺锤（7 个截面 × 6 边），头在 +z 端略高
  const ring = [[-0.085, 0.006, 0.010], [-0.06, 0.016, 0.022], [-0.025, 0.024, 0.030], [0.012, 0.025, 0.031], [0.045, 0.02, 0.024], [0.068, 0.016, 0.018], [0.088, 0.008, 0.010]];
  const SIDES = 6, tris = [];   // tris：[[部件, 顶点 a, b, c]]，顶点是 [x, y, z, 颜色]
  const bodyV = ring.map(([z, ry, rx], k) => Array.from({ length: SIDES }, (_, j) => {
    const a = (j / SIDES) * Math.PI * 2, y = Math.cos(a) * ry + (k >= 5 ? 0.012 : k === 4 ? 0.006 : 0), x = Math.sin(a) * rx;
    return [x, y, z, Math.cos(a) < -0.2 ? belly : body];
  }));
  const tipF = [0, 0.010, 0.112, body], tipB = [0, 0.004, -0.095, body];   // 喙尖、尾根
  for (let k = 0; k < ring.length - 1; k++) for (let j = 0; j < SIDES; j++) {
    const a = bodyV[k][j], b = bodyV[k][(j + 1) % SIDES], c = bodyV[k + 1][(j + 1) % SIDES], d = bodyV[k + 1][j];
    tris.push(['b', a, c, b], ['b', a, d, c]);
  }
  for (let j = 0; j < SIDES; j++) {
    tris.push(['b', bodyV[ring.length - 1][j], tipF, bodyV[ring.length - 1][(j + 1) % SIDES]]);
    tris.push(['b', bodyV[0][(j + 1) % SIDES], tipB, bodyV[0][j]]);
  }
  // 尾：扇形的两片（略张开）
  tris.push(['b', [0, 0.008, -0.07, body], [0.032, 0.004, -0.15, body], [0, 0.006, -0.16, body]]);
  tris.push(['b', [0, 0.008, -0.07, body], [0, 0.006, -0.16, body], [-0.032, 0.004, -0.15, body]]);
  // 翅膀（左翼，+x；右翼镜像）：内翼从肩 x≈0.02 到腕 x≈0.075，外翼从腕到翼尖 x≈0.15（尖、往后掠）
  const inner = [[0.018, 0.018, 0.035], [0.075, 0.020, 0.030], [0.075, 0.016, -0.030], [0.018, 0.016, -0.040]];
  const outer = [[0.075, 0.020, 0.030], [0.150, 0.014, -0.030], [0.120, 0.012, -0.052], [0.075, 0.016, -0.030]];
  const NV = tris.length * 3 + 2 * 2 * 2 * 3;   // 身子 + 两翼各（内、外两片 × 两个三角形）
  const pos = new Float32Array(n * NV * 3), col = new Float32Array(n * NV * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * NV * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (let i = 0; i < n; i++) {
    let q = i * NV * 3;
    for (const tr of tris) for (let v = 1; v <= 3; v++) { col.set(tr[v][3], q); q += 3; }
    for (let k = 0; k < 24; k++) { col.set(wingC, q); q += 3; }
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'birds'; mesh.frustumCulled = false; mesh.castShadow = o.castShadow ?? true; mesh.receiveShadow = false;

  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Pv = new THREE.Vector3(), tmp = new THREE.Vector3();
  const put = (q, x, y, z) => { tmp.set(x * S, y * S, z * S).applyMatrix4(M); pos[q] = tmp.x; pos[q + 1] = tmp.y; pos[q + 2] = tmp.z; };
  return {
    mesh,
    set(i, b) {
      let q = i * NV * 3;
      if (b.visible === false) { pos.fill(0, q, q + NV * 3); return; }
      // 朝向：头朝速度方向；侧倾按协调转弯（向心加速度 / g），限制在 ±60°
      const v = b.vel || [0, 0, 1], a = b.acc || [0, 0, 0];
      Z.set(v[0], v[1], v[2]).normalize();
      const up0 = tmp.set(0, 1, 0), side = X.crossVectors(up0, Z).normalize();   // 水平的左方
      const aLat = a[0] * side.x + a[2] * side.z, bank = clamp(Math.atan2(aLat, G), -1.05, 1.05);
      Y.crossVectors(Z, side).normalize();
      // 绕 Z 转 bank：往加速度那一侧倾（左转 → 左翼低）
      const cb = Math.cos(bank), sb = Math.sin(bank);
      const xx = side.clone().multiplyScalar(cb).addScaledVector(Y, -sb), yy = Y.clone().multiplyScalar(cb).addScaledVector(side, sb);
      M.makeBasis(xx, yy, Z); Pv.set(b.pos[0], b.pos[1], b.pos[2]); M.setPosition(Pv);
      for (const tr of tris) for (let k = 1; k <= 3; k++) { put(q, tr[k][0], tr[k][1], tr[k][2]); q += 3; }
      // 翅膀：内翼绕肩（沿 z 的轴）转 flap；外翼再绕腕多转 0.5 × flap，并按 fold 往后收
      const f = b.flap ?? 0, fold = b.fold ?? 0;
      for (const s of [1, -1]) {
        const ci = Math.cos(f), si = Math.sin(f), f2 = f * 1.5, co = Math.cos(f2), so = Math.sin(f2);
        const W = (p) => {   // 内翼上的点：绕肩点 (0.018, 0.018) 转
          const dx = p[0] - 0.018, dy = p[1] - 0.018;
          return [0.018 + dx * ci - dy * si, 0.018 + dx * si + dy * ci, p[2]];
        };
        const wrist = W([0.075, 0.018, 0]);
        const O = (p) => {   // 外翼上的点：先按 fold 往后折（绕腕的竖轴），再绕腕转
          const fa = fold * 1.1, cf = Math.cos(fa), sf = Math.sin(fa), dx0 = p[0] - 0.075;
          const dx = dx0 * cf, dz = p[2] - dx0 * sf, dy = p[1] - 0.018;
          return [wrist[0] + dx * co - dy * so, wrist[1] + dx * so + dy * co, dz];
        };
        const quad = (A, B, C, D) => {
          for (const P of [A, B, C, A, C, D]) { put(q, s * P[0], P[1], P[2]); q += 3; }
        };
        quad(...inner.map(W)); quad(...outer.map(O));
      }
    },
    commit() {
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      geo.attributes.normal.needsUpdate = true;
    },
  };
}
