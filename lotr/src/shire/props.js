// 霍比屯的道具：栅栏、院门、长凳、花盆、木桶、柴垛、独轮车、信箱、灯、晾衣绳、干砌石墙、羊、霍比特人、甘道夫的马车。
// 小件都往一个 Kit 里加（最后按材质合并）；位置用调用者当前的坐标系，gy(x, z) 给出那个坐标系里的地面高度。
// 尺寸按霍比特人的身量（成年约 1.07 米）：凳面高 0.3 米、栅栏 0.6 米、院门 0.7 米。甘道夫按 1.9 米。
import * as THREE from 'three';
import { T, rng, lerp, TAU, boxG, cylG, sphG, rockG, signTex, weather } from './kit.js';

export const WOOD = { grey: 0x8f806c, dark: 0x4b3829, mid: 0x73593d, light: 0xa98f66, pale: 0xc3b08c };
const TERRA = 0xb0603a, IRON = 0x1c1c1e;
const yawOf = (dx, dz) => Math.atan2(-dz, dx);   // 让局部 +x 指向 (dx, dz) 的偏航角

/** 尖桩栅栏，从 a 到 b（[x, z]）。 */
export function picketFence(kit, a, b, gy, r, { h = 0.6, gap = 0.135, color = WOOD.grey } = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), yaw = yawOf(dx, dz), n = Math.max(2, Math.round(len / gap));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + dx * t, z = a[1] + dz * t, post = i % 13 === 0 || i === n;
    const hh = post ? h + 0.12 : h * (0.9 + r() * 0.16);
    kit.add('wood', boxG(post ? 0.085 : 0.062, hh, post ? 0.085 : 0.02), T(x, gy(x, z) - 0.03, z, yaw + (r() - 0.5) * 0.1, (r() - 0.5) * 0.07, (r() - 0.5) * 0.07), color, { uvScale: 0.5 });
  }
  const m = Math.max(1, Math.round(len / 1.1));
  for (let i = 0; i < m; i++) {
    const t0 = i / m, t1 = (i + 1) / m, x0 = a[0] + dx * t0, z0 = a[1] + dz * t0, x1 = a[0] + dx * t1, z1 = a[1] + dz * t1, y0 = gy(x0, z0), y1 = gy(x1, z1), l = Math.hypot(len / m, y1 - y0);
    for (const k of [0.17, h - 0.16]) kit.add('wood', boxG(l + 0.04, 0.045, 0.028).translate(0, 0, -0.022), T((x0 + x1) / 2, (y0 + y1) / 2 + k, (z0 + z1) / 2, yaw, 0, Math.atan2(y1 - y0, len / m)), color, { uvScale: 0.5 });
  }
}

/** 柱子加横木的牧场栅栏，沿一串点 pts（[x, z]）。 */
export function railFence(kit, pts, gy, r, { h = 0.95, span = 2.3, color = WOOD.grey } = {}) {
  let prev = null;
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / span)), yaw = yawOf(dx, dz);
    for (let i = s === 0 ? 0 : 1; i <= n; i++) {
      const t = i / n, x = a[0] + dx * t, z = a[1] + dz * t, y = gy(x, z), hh = h * (0.94 + r() * 0.14);
      kit.add('wood', boxG(0.11, hh + 0.25, 0.10), T(x, y - 0.25, z, yaw + (r() - 0.5) * 0.3, (r() - 0.5) * 0.09, (r() - 0.5) * 0.09), color, { uvScale: 0.5 });
      if (prev) {
        const l = Math.hypot(x - prev.x, y - prev.y, z - prev.z), yw = yawOf(x - prev.x, z - prev.z), tilt = Math.atan2(y - prev.y, Math.hypot(x - prev.x, z - prev.z));
        for (const k of [0.36, 0.74]) kit.add('wood', boxG(l + 0.14, 0.075, 0.035).translate(0, 0, 0.065), T((x + prev.x) / 2, (y + prev.y) / 2 + k * h / 0.95 + (r() - 0.5) * 0.04, (z + prev.z) / 2, yw, 0, tilt), color, { uvScale: 0.5 });
      }
      prev = { x, y, z };
    }
  }
}

/** 编条篱笆（柳条编的矮篱）：一串立桩，中间是带横纹的薄板。 */
export function wattleFence(kit, a, b, gy, r, { h = 0.55, color = 0x7a5a3c } = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), yaw = yawOf(dx, dz), n = Math.max(1, Math.round(len / 0.5));
  for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + dx * t, z = a[1] + dz * t; kit.add('wood', cylG(0.022, 0.028, h + 0.14, 5), T(x, gy(x, z), z, 0, (r() - 0.5) * 0.1, (r() - 0.5) * 0.1), WOOD.dark, { uvScale: 0.5 }); }
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, x0 = a[0] + dx * t0, z0 = a[1] + dz * t0, x1 = a[0] + dx * t1, z1 = a[1] + dz * t1, y0 = gy(x0, z0), y1 = gy(x1, z1);
    for (let k = 0; k < 7; k++) kit.add('wood', boxG(Math.hypot(len / n, y1 - y0) + 0.03, h / 7 * 0.82, 0.03).translate(0, 0, (k + i) % 2 ? 0.014 : -0.014), T((x0 + x1) / 2, (y0 + y1) / 2 + 0.04 + k * h / 7, (z0 + z1) / 2, yaw, 0, Math.atan2(y1 - y0, len / n)), k % 3 ? color : 0x8a6a48, { uvScale: 0.4 });
  }
}

/** 院门（宽 w，原点在门的中点、地面上，门板朝 +z）。 */
export function gate(kit, M, { w = 0.95, h = 0.72, color = WOOD.pale, sign = false } = {}) {
  kit.push(M);
  for (const s of [-1, 1]) kit.add('wood', boxG(0.11, h + 0.3, 0.11), T(s * (w / 2 + 0.06), -0.05, 0), WOOD.mid, { uvScale: 0.5 });
  const n = 6;
  for (let i = 0; i < n; i++) kit.add('wood', boxG(w / n * 0.78, h * (0.86 + 0.14 * Math.sin(Math.PI * (i + 0.5) / n)), 0.022), T(-w / 2 + (i + 0.5) * w / n, 0.06, 0), color, { uvScale: 0.5 });
  for (const y of [0.18, h - 0.16]) kit.add('wood', boxG(w, 0.055, 0.03), T(0, y, -0.026), color, { uvScale: 0.5 });
  kit.add('wood', boxG(Math.hypot(w, h - 0.34), 0.05, 0.028), T(0, 0.18 + (h - 0.34) / 2 - 0.02, -0.026, 0, 0, Math.atan2(h - 0.34, w)), color, { uvScale: 0.5 });
  if (sign) {
    for (const s of [-1,1]) {
      const x=s*(w/2+.06);
      kit.add('wood',cylG(.078,.092,h+.29,16),T(x,-.03,0),0x988969,{uvScale:.42});
      kit.add('wood',sphG(1,18,10),T(x,h+.29,0,0,0,0,[.074,.088,.074]),WOOD.light);
      kit.add('wood',cylG(.092,.082,.046,20),T(x,h+.21,0),WOOD.light);
      kit.add('dark',cylG(.092,.092,.045,16),T(x,h-.16,0),0x493727);
      kit.add('cloth',cylG(.005,.005,.50,7),T(s*.355,h-.15,.073,0,-.04,s*.80),0xcbaa71);
    }
    kit.add('wood',boxG(.114,.32,.047),T(0,h-.082,-.007),WOOD.mid,{uvScale:.35});
    kit.add('dark',cylG(.012,.012,.072,10),T(0,h+.194,.01,0,1.57),IRON);
    kit.add('gloss',sphG(.021,10,7),T(0,h+.194,.083),0x63573f);
    kit.push(T(0,h-.33,.087,.02,-.035,-.088));
    for(let i=-1;i<=1;i++) kit.add('wood',boxG(.97,.158,.066),T(0,i*.159-.079,0),0x9d825b,{uvScale:.34});
    const paper = new THREE.PlaneGeometry(.861,.369,80,32);
    const p=paper.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i);
      p.setXYZ(i,x+.0012*Math.sin(133*y),y+.0018*Math.cos(78*x)+.002*Math.sin(22*x),
        .004*Math.sin(29*x+6*y)+.002*Math.cos(63*y+17*x)+.009*Math.pow(x/.43,8));
    }
    paper.computeVertexNormals();
    kit.add('sign',paper,T(0,0,.048),0xffffff,{uv:'keep'});
    for(const x of [-.407,.407]) for(const y of [-.163,.163]){
      kit.add('dark',cylG(.004,.004,.03,8),T(x,y,.032,0,1.57),IRON);
      kit.add('gloss',sphG(.009,12,8),T(x,y,.061),0x675235);
    }
    kit.pop();
  }
  kit.pop();
}

export function bench(kit, M, { l = 1.4, color = WOOD.light } = {}) {
  kit.push(M);
  kit.add('wood', boxG(l, 0.045, 0.34), T(0, 0.3, 0), color, { uvScale: 0.5 });
  kit.add('wood', boxG(l, 0.26, 0.035), T(0, 0.44, -0.16, 0, -0.12), color, { uvScale: 0.5 });
  for (const sx of [-1, 1]) { kit.add('wood', boxG(0.06, 0.3, 0.3), T(sx * (l / 2 - 0.1), 0, 0), WOOD.mid, { uvScale: 0.5 }); kit.add('wood', boxG(0.05, 0.42, 0.05), T(sx * (l / 2 - 0.1), 0.3, -0.16, 0, -0.12), WOOD.mid, { uvScale: 0.5 }); }
  kit.pop();
}

/** 花盆，返回盆口的高度。 */
export function pot(kit, x, y, z, s = 1, color = TERRA) {
  kit.add('paint', cylG(0.15 * s, 0.10 * s, 0.22 * s, 10), T(x, y, z), color);
  kit.add('paint', cylG(0.165 * s, 0.165 * s, 0.035 * s, 10), T(x, y + 0.2 * s, z), color);
  kit.add('dark', cylG(0.135 * s, 0.135 * s, 0.01, 10), T(x, y + 0.228 * s, z), 0x2a2018);
  return y + 0.23 * s;
}

export function barrel(kit, x, y, z, r) {
  kit.add('wood', cylG(0.2, 0.2, 0.55, 12), T(x, y, z, r() * 3), WOOD.mid, { uvScale: 0.5 });
  kit.add('wood', cylG(0.235, 0.235, 0.3, 12), T(x, y + 0.125, z, r() * 3), WOOD.mid, { uvScale: 0.5 });
  for (const k of [0.06, 0.27, 0.48]) kit.add('dark', cylG(0.242, 0.242, 0.03, 12), T(x, y + k, z), IRON);
}

export function firewood(kit, M, r) {
  kit.push(M);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j % 2; i++) {
    const rr = 0.055 + r() * 0.025;
    kit.add('wood', cylG(rr, rr, 0.42 + r() * 0.06, 7), T(-0.33 + i * 0.135 + (j % 2) * 0.065, 0.065 + j * 0.115, 0.21, 0, -Math.PI / 2), r() > 0.5 ? WOOD.light : WOOD.mid, { uvScale: 0.4 });
  }
  kit.pop();
}

export function wheelbarrow(kit, M) {
  kit.push(M);
  kit.add('wood', boxG(0.62, 0.035, 0.44), T(0, 0.3, 0, 0, 0, 0.1), WOOD.mid, { uvScale: 0.5 });
  for (const s of [-1, 1]) kit.add('wood', boxG(0.62, 0.2, 0.03), T(0, 0.3, s * 0.21, 0, 0, 0.1), WOOD.mid, { uvScale: 0.5 });
  kit.add('wood', boxG(0.03, 0.2, 0.44), T(0.3, 0.33, 0, 0, 0, 0.1), WOOD.mid, { uvScale: 0.5 });
  kit.add('wood', cylG(0.17, 0.17, 0.05, 12), T(0.5, 0.17, 0.025, 0, -Math.PI / 2), WOOD.dark, { uvScale: 0.5 });
  for (const s of [-1, 1]) { kit.add('wood', boxG(1.25, 0.04, 0.04), T(-0.05, 0.25, s * 0.2, 0, 0, 0.12), WOOD.light, { uvScale: 0.5 }); kit.add('wood', boxG(0.04, 0.26, 0.04), T(-0.28, 0, s * 0.2), WOOD.light, { uvScale: 0.5 }); }
  kit.pop();
}

export function mailbox(kit, x, y, z, yaw, color) {
  kit.add('wood', boxG(0.07, 0.72, 0.07), T(x, y, z, yaw), WOOD.mid, { uvScale: 0.5 });
  kit.add('paint', boxG(0.26, 0.17, 0.2), T(x, y + 0.72, z, yaw), color);
  kit.add('paint', cylG(0.1, 0.1, 0.26, 8).rotateZ(Math.PI / 2).translate(0.13, 0, 0), T(x, y + 0.89, z, yaw), color);
}

export function lantern(kit, x, y, z) {
  kit.add('dark', boxG(0.02, 0.2, 0.02), T(x, y + 0.2, z), IRON);
  kit.add('gloss', boxG(0.13, 0.17, 0.13), T(x, y + 0.03, z), 0xf6d98a);
  kit.add('dark', boxG(0.17, 0.025, 0.17), T(x, y + 0.2, z), IRON); kit.add('dark', boxG(0.16, 0.03, 0.16), T(x, y, z), IRON);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.add('dark', boxG(0.016, 0.18, 0.016), T(x + sx * 0.065, y + 0.025, z + sz * 0.065), IRON);
}

export function clothesline(kit, a, b, gy, r) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), yaw = yawOf(dx, dz), ya = gy(a[0], a[1]), yb = gy(b[0], b[1]), top = Math.max(ya, yb) + 1.25;
  kit.add('wood', boxG(0.06, top - ya + 0.1, 0.06), T(a[0], ya, a[1], yaw), WOOD.grey, { uvScale: 0.5 });
  kit.add('wood', boxG(0.06, top - yb + 0.1, 0.06), T(b[0], yb, b[1], yaw), WOOD.grey, { uvScale: 0.5 });
  kit.add('dark', boxG(len, 0.012, 0.012), T((a[0] + b[0]) / 2, top, (a[1] + b[1]) / 2, yaw), 0x6a6052);
  const cols = [0xe8e2d4, 0xc9d6e4, 0xd9a05a, 0xe6dcc0, 0xa8b890, 0xb5544a];
  let t = 0.12;
  while (t < 0.88) {
    const w = 0.28 + r() * 0.3, hh = 0.3 + r() * 0.35, x = a[0] + dx * t, z = a[1] + dz * t;
    kit.add('cloth', boxG(w, hh, 0.012), T(x, top - hh - 0.01, z, yaw, (r() - 0.5) * 0.2), cols[(r() * cols.length) | 0]);
    t += (w + 0.1 + r() * 0.15) / len;
  }
}

/** 一只羊（原点在脚下，头朝 +x）。graze = 低头吃草。 */
export function sheep(kit, M, r, graze = false) {
  kit.push(M);
  const wool = r() > 0.12 ? 0xe9e3d3 : 0x4a423a, face = r() > 0.5 ? 0x3a322c : 0xe2dccb;
  kit.add('wool', sphG(1, 9, 7), T(0, 0.5, 0, 0, 0, 0, [0.44, 0.3, 0.29]), wool);
  kit.add('wool', sphG(1, 7, 5), T(0.3, 0.6, 0, 0, 0, 0, [0.2, 0.2, 0.22]), wool);
  const hy = graze ? 0.28 : 0.72, hx = graze ? 0.52 : 0.5;
  kit.add('paint', cylG(0.075, 0.1, 0.3, 6), T(0.36, graze ? 0.52 : 0.52, 0, 0, 0, graze ? -2.0 : -0.75), face);
  kit.add('paint', sphG(1, 7, 5), T(hx, hy, 0, 0, 0, graze ? -1.1 : -0.3, [0.13, 0.085, 0.085]), face);
  for (const s of [-1, 1]) kit.add('paint', boxG(0.07, 0.02, 0.045), T(hx - 0.07, hy + 0.06, s * 0.09, 0, s * 0.5), face);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.add('paint', cylG(0.032, 0.026, 0.34, 5), T(sx * 0.24, 0, sz * 0.13), 0x35302a);
  kit.pop();
}

/** 一个霍比特人（素模，原点在脚下，面朝 +x）。pose：'stand' | 'bend'（弯腰干活）| 'sit'。 */
export function hobbit(kit, M, r, pose = 'stand') {
  kit.push(M);
  const shirts = [0xd9d2bf, 0xc9b98a, 0xb8c4a0, 0xd8c7a8], vests = [0x7a3b2e, 0x3f5a3a, 0x8a6a2a, 0x4a5a78, 0x6a4a2a, 0xa0522d], pants = [0x5a4632, 0x6b5a3c, 0x44403a, 0x7a6848], skirts = [0x7a4a3a, 0x4e6a5a, 0x8a7a4a, 0x6a5078];
  const woman = r() > 0.55, skin = 0xe2b592, hair = [0x4a3220, 0x6a4a2a, 0x2e2018, 0x9a6a3a][(r() * 4) | 0];
  const lean = pose === 'bend' ? 0.9 : 0, hip = pose === 'sit' ? 0.3 : 0.5;
  if (woman) kit.add('cloth', cylG(0.13, 0.26, hip + 0.02, 9), T(0, 0.05, 0), skirts[(r() * 4) | 0]);
  else for (const s of [-1, 1]) kit.add('cloth', cylG(0.075, 0.065, hip - 0.12, 6), T(0, 0.14, s * 0.075), pants[(r() * 4) | 0]);
  for (const s of [-1, 1]) kit.add('paint', sphG(1, 6, 4), T(0.03, 0.045, s * 0.08, 0, 0, 0, [0.085, 0.045, 0.05]), skin);   // 光脚
  kit.push(T(0, hip, 0, 0, 0, -lean));
  kit.add('cloth', cylG(0.125, 0.15, 0.36, 9), T(0, 0, 0), r() > 0.35 ? vests[(r() * 6) | 0] : shirts[(r() * 4) | 0]);
  const sh = shirts[(r() * 4) | 0];
  for (const s of [-1, 1]) kit.add('cloth', cylG(0.042, 0.05, 0.33, 6), T(0.02, 0.33, s * 0.16, 0, s * 0.12, pose === 'bend' ? -2.6 : Math.PI + (r() - 0.5) * 0.5), sh);
  kit.add('paint', sphG(0.105, 9, 7), T(0.01, 0.47, 0), skin);
  kit.add('paint', sphG(1, 8, 6), T(-0.02, 0.5, 0, 0, 0, 0, [0.115, 0.1, 0.118]), hair);
  kit.pop(); kit.pop();
}

/**
 * 干砌石墙：沿 pts（世界坐标 [x, z]）一块块石头垒起来，实例化绘制。返回 InstancedMesh。
 */
export function stoneWall(runs, gy, { h = 0.82, w = 0.5, seed = 5 } = {}) {
  const r = rng(seed), list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const put = (x, y, z, yaw, sx, sy, sz, tilt, shade) => {
    e.set((r() - 0.5) * 0.16 + tilt, yaw + (r() - 0.5) * 0.2 + (r() > 0.5 ? Math.PI : 0), (r() - 0.5) * 0.16, 'YXZ'); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
    const v = (0.065 + r() * 0.095) * shade, k = r();
    c.setRGB(v * (1 + k * 0.12), v * (1 + k * 0.04), v * (0.94 - k * 0.14)); if (r() > 0.8) c.setRGB(v * 0.6, v * 0.78, v * 0.38);
    list.push({ m: m.clone(), c: c.clone() });
  };
  for (const pts of runs) {
    // 沿折线按 5 厘米重采样
    const S = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.05)); for (let k = 0; k < n; k++) S.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]); }
    const total = S.length * 0.05, courses = Math.round(h / 0.17);
    for (let cI = 0; cI < courses; cI++) for (const side of [-1, 1]) {
      let s = r() * 0.3;
      while (s < total) {
        const len = 0.2 + r() * 0.3, p = S[Math.min(S.length - 1, Math.round((s + len / 2) / 0.05))], dep = 0.2 + r() * 0.1, hh = h / courses;
        const nx = Math.sin(p[2]), nz = Math.cos(p[2]), off = side * (w / 2 - dep / 2) * (1 - cI * 0.04);
        put(p[0] + nx * off, gy(p[0], p[1]) + (cI + 0.5) * hh - 0.04, p[1] + nz * off, p[2], len * 1.12, hh * 1.25, dep * 1.2, 0, 0.8 + 0.2 * cI / courses);
        s += len;
      }
    }
    let s = 0;   // 压顶：一排立着的石片
    while (s < total) {
      const t = 0.09 + r() * 0.09, p = S[Math.min(S.length - 1, Math.round(s / 0.05))];
      put(p[0], gy(p[0], p[1]) + h + 0.09, p[1], p[2], t * 1.3, 0.2 + r() * 0.1, w * (0.8 + r() * 0.25), (r() - 0.5) * 0.5, 1.05);
      s += t;
    }
  }
  const mesh = new THREE.InstancedMesh(rockG(seed, 0.70, 0.12), weather(new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 }), { mottle: 0.22, grain: 0.28, streak: 0.1, lichen: 0.32, moss: 0.22, scale: 3.2 }), list.length);
  list.forEach((o, i) => { mesh.setMatrixAt(i, o.m); mesh.setColorAt(i, o.c); });
  mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'stoneWall';
  mesh.computeBoundingSphere();
  return mesh;
}

export { signTex };
