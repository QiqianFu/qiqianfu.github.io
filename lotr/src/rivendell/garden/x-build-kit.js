// 图三建筑的公用小工具（归做建筑的人）：材质套、贴图尺度、按区域写风化属性、带线脚的旋转面、拱券带、乱石块砌的墙。
// 导出：
//   materials()            skin({ rich: true }) + 'interior'（洞口里暗而暖的室内，带一点自发光）；零件里的 'dark' 换成它
//   PROJECT                bag.build 的 project：rich 贴图按真实尺度投（rich 的贴图本来就按 SKIN_PROJECT 的尺度画，砌缝 0.3–0.8 米一层，近景读得出）
//   weatherZones(group, zones, ground)   给合并后的网格写 aW（墙脚苔带 / 檐下水渍用）：每个顶点找第一个包含它的区域 { x, z, r, eave }，
//                                        墙脚高度取 ground(x, z)（地形高度），檐口高度取区域的 eave（数字或 (x, y, z) => 数字）
//   moulding(profile, seg) 旋转面（剖面 [[半径, 高]…]），给圆台、石盆、柱础用
//   archBand(kind, span, rise, band, depth)  一道拱券带（外弧 - 内弧的月牙，沿 z 厚 depth），原点在拱脚连线中点
//   blockCourse(bag, key, path, opts)        沿折线用一块块略有错位、深浅不一的大石块砌一圈墙（台基侧面那种粗石块）
import * as THREE from 'three';
import { skin, SKIN_PROJECT } from '../parts/skin.js';
import { archCurve, extrude } from '../parts/arch.js';

let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const interior = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.07, 0.05, 0.035), emissive: new THREE.Color(0.030, 0.017, 0.007), roughness: 1, metalness: 0, vertexColors: true });
  interior.name = 'garden:interior';
  MATS = { ...skin({ rich: true }), interior };
  return MATS;
}
/** 贴图尺度：rich 的键都按真实尺度（SKIN_PROJECT）；雕像用的 marble 细纹 1.6 米一铺。 */
export const PROJECT = { ...SKIN_PROJECT, statue: 1 / 1.6, ivory: 1 / 1.6, interior: 1 / 3.2 };

/** 按区域写风化用的顶点属性 aW（见 parts/skin.js 头部"随高度的风化"）。group 的网格须是世界坐标（bag.build 出来的就是）。 */
export function weatherZones(group, zones, ground) {
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position, a = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const zn = zones.find((q) => (x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r);
      const g = zn && zn.base != null ? zn.base : ground(x, z);
      const ev = zn ? (typeof zn.eave === 'function' ? zn.eave(x, y, z) : zn.eave) : null;
      a[i * 2] = Math.max(0, y - g) + 1; a[i * 2 + 1] = ev == null ? 0 : Math.max(0, ev - y) + 1;
    }
    o.geometry.setAttribute('aW', new THREE.BufferAttribute(a, 2));
  });
  return group;
}

const V = (x, y) => new THREE.Vector2(Math.max(0.001, x), y);
/** 旋转面：剖面 [[半径, 高]…]（从下往上），seg 段。 */
export const moulding = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => V(r, y)), seg);

/** 一级带线脚的圆台阶的剖面：底下一道凹进的小槽（阴影线），立面，上沿一道圆的压边（挑出 lip）。r 外半径，y 底高，h 高。 */
export function tierProfile(r, y, h, lip = 0.05) {
  const q = [[0, y], [r - 0.03, y], [r - 0.03, y + 0.03], [r, y + 0.045], [r, y + h - 0.07]];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + Math.PI * i / 5; q.push([r + lip * Math.cos(a) * 0.9 + lip * 0.1, y + h - 0.035 + 0.035 * Math.sin(a)]); }
  q.push([r - 0.02, y + h], [0, y + h]);
  return q;
}

/** 拱券带：外弧（span + 2 band，rise + band）与内弧之间的月牙，沿 z 厚 depth（居中）。原点在拱脚连线中点。 */
export function archBand(kind, span, rise, band, depth, n = 12) {
  const outer = archCurve(kind, span + 2 * band, rise + band, n), inner = archCurve(kind, span, rise, n).slice().reverse();
  return extrude([...outer, ...inner], depth);
}

/** 确定性的随机数。 */
export function rng(seed) { let s = (seed * 2654435761 + 1013904223) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/**
 * 沿闭合 / 不闭合折线（俯视 [[x, z]…]，局部坐标）砌一道粗石块墙：courses 层（每层高 [低, 高]），块长 [短, 长]，块厚 depth；
 * 每块略往外凸 / 往里收（out）、顶面略高低不平、颜色深浅不一（tint 乘 0.82–1.12）。y0：墙底高；外侧面在折线上（块往线内收 depth）。
 */
export function blockCourse(bag, key, path, { y0 = 0, heights = [0.5, 0.5], len = [0.8, 1.6], depth = 0.5, out = 0.05, closed = true, tint = [1, 1, 1], seed = 3, cw = true } = {}) {
  const R = rng(seed), segs = [];
  for (let i = 0; i < path.length - (closed ? 0 : 1); i++) segs.push([path[i], path[(i + 1) % path.length]]);
  let y = y0;
  heights.forEach((hh, row) => {
    for (const [a, b] of segs) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = cw ? uz : -uz, nz = cw ? -ux : ux;   // n 指向外侧
      let s = row % 2 ? -len[0] * 0.5 : 0;
      while (s < L - 0.05) {
        const l = Math.min(L - Math.max(0, s), len[0] + (len[1] - len[0]) * R()), s0 = Math.max(0, s), s1 = Math.min(L, s0 + l);
        if (s1 - s0 < 0.2) { s += l; continue; }
        const m = (s0 + s1) / 2, o = (R() - 0.5) * 2 * out, h = hh * (0.94 + 0.1 * R()), k = 0.82 + 0.3 * R(), warm = (R() - 0.5) * 0.08;
        const g = new THREE.BoxGeometry(s1 - s0 - 0.03, h - 0.025, depth).translate(0, h / 2, -depth / 2 + o);
        const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz))
          .setPosition(a[0] + ux * m, y, a[1] + uz * m);
        bag.add(key, g, M, [tint[0] * k * (1 + warm), tint[1] * k, tint[2] * k * (1 - warm)]);
        s += l;
      }
    }
    y += hh;
  });
  return y;
}
