// 街边的盆栽（对照电影截图 cvloop/refs/white-city/street-a-gate.png、street-c-arch.png：白石街上靠墙放着成盆的月桂 / 灌木，
// 是画面里唯一的绿色）。由 set.js 在布景里调用；静态几何，不随 t 变；全部随机来自固定种子。?fxoff=plants 关掉。
//   buildPlants(list) → THREE.Group（'set-plants'：一个花盆网格 + 一个枝叶网格，各一次绘制）
//   list = [{ x, y, z, h, r, kind, seed }]：盆底中心、连盆总高、冠幅半径、kind 0 = 圆灌木、1 = 高而瘦的月桂。
// 枝叶是成簇的小叶片（每片一个四边形，双面），法线取"从簇心向外"与叶面法线的折中，远看是一团有体积的树冠而不是纸片。
import * as THREE from 'three';
import { rng } from './stage.js';

export function buildPlants(list) {
  const group = new THREE.Group(); group.name = 'set-plants';
  if (!list.length) return group;
  const P = [], N = [], C = [], pp = [], pn = [];
  const quad = (o, a, b, n, col) => {   // 中心 o，两条半轴 a、b
    const v = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [s, t] of v) { P.push(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t); N.push(n[0], n[1], n[2]); C.push(col[0], col[1], col[2]); }
  };
  for (const pl of list) {
    const R = rng(pl.seed * 131 + 7);
    // 花盆：上大下小的八棱台，盆口一圈厚边
    const ph = pl.kind === 1 ? 0.55 : 0.42, pr = pl.kind === 1 ? 0.30 : 0.34, SEG = 10;
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2;
      const ring = (a, r, y) => [pl.x + Math.cos(a) * r, pl.y + y, pl.z + Math.sin(a) * r];
      const strip = (r0, y0, r1, y1) => {
        const A = ring(a0, r0, y0), B = ring(a1, r0, y0), Cc = ring(a1, r1, y1), D = ring(a0, r1, y1), am = (a0 + a1) / 2;
        for (const v of [A, Cc, B, A, D, Cc]) { pp.push(...v); pn.push(Math.cos(am), 0.25, Math.sin(am)); }
      };
      strip(pr * 0.72, 0, pr, ph * 0.86); strip(pr * 1.12, ph * 0.86, pr * 1.12, ph);
      const A = ring(a0, pr * 1.12, ph), B = ring(a1, pr * 1.12, ph), O = [pl.x, pl.y + ph - 0.03, pl.z];
      for (const v of [A, O, B]) { pp.push(...v); pn.push(0, 1, 0); }
    }
    // 树冠：若干簇，每簇一把叶片
    const blobs = [];
    if (pl.kind === 1) {   // 月桂：细干上一个瘦高的卵形
      const n = 7;
      for (let i = 0; i < n; i++) { const f = i / (n - 1), w = Math.sin(Math.PI * (0.12 + 0.80 * f)); blobs.push([(R() - 0.5) * 0.55 * pl.r, ph + 0.35 + (pl.h - ph - 0.6) * f, (R() - 0.5) * 0.55 * pl.r, pl.r * (0.45 + 0.55 * w)]); }
    } else {
      const n = 9;
      for (let i = 0; i < n; i++) { const a = R() * 6.283, d = R() * pl.r * 0.55, f = R(); blobs.push([Math.cos(a) * d, ph + 0.25 + (pl.h - ph - 0.45) * f, Math.sin(a) * d, pl.r * (0.42 + 0.3 * R()) * (1 - 0.35 * f)]); }
    }
    const hue = R();
    for (const [bx, by, bz, br] of blobs) {
      const leaves = Math.round(70 + 230 * br * br / (0.25));
      for (let k = 0; k < leaves; k++) {
        const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u), rr = br * (0.55 + 0.45 * Math.sqrt(R()));
        const d = [s * Math.cos(a), u * 0.85, s * Math.sin(a)];
        const o = [pl.x + bx + d[0] * rr, pl.y + by + d[1] * rr, pl.z + bz + d[2] * rr];
        // 叶片：长轴大致下垂并向外，带随机扭转
        const t1 = [d[0] * 0.5 + (R() - 0.5), -0.55 + (R() - 0.5), d[2] * 0.5 + (R() - 0.5)], l1 = Math.hypot(...t1);
        let t2 = [t1[1] * d[2] - t1[2] * d[1], t1[2] * d[0] - t1[0] * d[2], t1[0] * d[1] - t1[1] * d[0]]; const l2 = Math.hypot(...t2) || 1;
        const L = 0.045 + 0.044 * R(), Wd = L * 0.35;
        const A = t1.map((v) => v / l1 * L), B = t2.map((v) => v / l2 * Wd);
        const n = [d[0] * 0.8, d[1] * 0.8 + 0.45, d[2] * 0.8], ln = Math.hypot(...n) || 1;
        // 颜色：树冠深处暗、外缘和顶上亮；每片略有黄绿 / 蓝绿的偏差
        const depth = (rr / br - 0.55) / 0.45, lum = (0.45 + 0.55 * depth) * (0.75 + 0.25 * (d[1] * 0.5 + 0.5)) * (0.8 + 0.4 * R()), y = (R() - 0.5) * 0.5 + (hue - 0.5) * 0.4;
        quad(o, A, B, n.map((v) => v / ln), [0.149 * lum * (1 + y), 0.207 * lum, 0.081 * lum * (1 - y)]);
      }
    }
    if (pl.kind === 1) {   // 干
      const y0 = ph - 0.03, y1 = ph + 0.6;
      for (let i = 0; i < 5; i++) {
        const a0 = (i / 5) * 6.283, a1 = ((i + 1) / 5) * 6.283, r = 0.035;
        const A = [pl.x + Math.cos(a0) * r, pl.y + y0, pl.z + Math.sin(a0) * r], B = [pl.x + Math.cos(a1) * r, pl.y + y0, pl.z + Math.sin(a1) * r];
        const Cc = [B[0], pl.y + y1, B[2]], D = [A[0], pl.y + y1, A[2]], am = (a0 + a1) / 2;
        for (const v of [A, Cc, B, A, D, Cc]) { P.push(...v); N.push(Math.cos(am), 0, Math.sin(am)); C.push(0.05, 0.04, 0.03); }
      }
    }
  }
  const geo = (p, n, c) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
    if (c) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3));
    return g;
  };
  const leaf = new THREE.Mesh(geo(P, N, C), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide }));
  leaf.name = 'plants-leaf'; leaf.castShadow = true; leaf.receiveShadow = true;
  const pot = new THREE.Mesh(geo(pp, pn), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.46, 0.44, 0.40), roughness: 0.9, metalness: 0 }));
  pot.name = 'plants-pot'; pot.castShadow = true; pot.receiveShadow = true;
  group.add(leaf, pot);
  group.userData.count = list.length; group.userData.triangles = P.length / 9 + pp.length / 9;
  return group;
}
