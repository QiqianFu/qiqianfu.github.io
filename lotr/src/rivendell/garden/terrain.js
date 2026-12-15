// 图三的地形：弧形平台（石铺，y = 0）+ 平台左边落向溪沟的坡 + 溪沟 + 对岸台地 + 坐像背后的山坡 + 溪边受光的大石头。
// 导出：
//   height(x, z)     地面高度（米；平台上是 0）。plants.js、figures.js 用它落地。
//   onPlatform(x, z) 是否在石铺平台上（plants.js 用来不在平台上种树）。
//   build(stage)     Group：'ground'（高度场，三向投影的岩石 / 林下土 / 卵石）、'paving'（石铺圆盘；外沿的缘石归做建筑的人）、
//                    'boulders'（溪边的大石头，并成一个网格）、'stones'（岸边、林下、溪里露头的小石头，实例化；溪里的那些也在 height() 里）。
// 依赖 layout.js 的 LAYOUT.terrainCtl、rocks、stream、PLATFORM、BASE、CAM；../rock.js。
//
// 这是近景（镜头离地 0.42 米，离石铺地面最近处两三米）：
//   - 石铺地面是一张平的圆盘，拼缝、倒角、每块石板的差别、苔和落叶都在材质里（rock.js 的 pavingMaterial）：
//     拼缝按"这个像素盖住了多少缝"解析地算，掠射角下、远处缝比像素细时按比例淡掉，不会闪。
//   - 高度场镜头附近 0.12 米一格；贴图密度是图一的 8 倍（图一按 0.2 米一个像素做）。
//   - 溪边的大石头是单独的圆浑网格压在高度场的鼓包上（height() 里的鼓包照旧，别人落地不受影响）。
//   - 溪沟沿 LAYOUT.stream 挖，床面"一潭一跌"（GORGE）；沟在水面以外还往镜头左后方延伸，左下角的近岸因此让开，从镜头看得见水面。
//   - 溪里露头的石头（streamRocks）算进 height()：做水的人据此起白水和尾迹。
import * as THREE from 'three';
import { rng } from '../stage.js';
import { LAYOUT, PLATFORM, BASE, CAM } from './layout.js';
import { GORGE, STREAM_ROCKS, CLIFF, BANK, sunRock } from './layout-terrain.js';
import { axis, smooth, nearestOnPath } from '../parts/ground.js';
import { fbm2, vnoise2, hash2, groundMaterial, fieldMesh, pavingMaterial } from '../rock.js';
import { cragGeometry, cragMesh } from './x-nature-rock.js';
import { natureExtras, pavingWeathered } from './x-nature-ground.js';

const ctl = LAYOUT.terrainCtl;
// 溪沟的中线：水面那一段（LAYOUT.stream）之后，沿最后一段的方向往镜头左后方再延伸 GORGE.reach 米（向左拐 GORGE.bend 度）。
// 只有地形用延伸的那一段：画面左下的近岸因此是沟，不挡住水面。
const streamPlan = LAYOUT.stream.points.map((p) => [p[0], p[2]]);
const streamY = LAYOUT.stream.points.map((p) => p[1]);
const streamW = LAYOUT.stream.width.slice();
{
  const n = streamPlan.length, a = streamPlan[n - 2], b = streamPlan[n - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const slope = (streamY[n - 2] - streamY[n - 1]) / L, th = GORGE.bend * Math.PI / 180;
  let dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
  [dx, dz] = [dx * Math.cos(th) - dz * Math.sin(th), dx * Math.sin(th) + dz * Math.cos(th)];
  if (dx > 0) dx = -dx;          // 往镜头左边拐（-x），不往平台那边拐
  streamPlan.push([b[0] + dx * GORGE.reach, b[1] + dz * GORGE.reach]);
  streamY.push(streamY[n - 1] - slope * GORGE.reach);
  streamW.push(streamW[n - 1]);
}
const waterLen = (() => { let s = 0; for (let i = 1; i < LAYOUT.stream.points.length; i++) s += Math.hypot(streamPlan[i][0] - streamPlan[i - 1][0], streamPlan[i][1] - streamPlan[i - 1][1]); return s; })();
/** 溪流在 (x, z) 附近：{ d 到中线的距离, w 那里的水宽, y 水面高, s 沿溪的弧长, side 在哪一岸 }。 */
function streamAt(x, z) {
  const q = nearestOnPath(streamPlan, x, z), i = q.i;
  return { d: q.d, s: q.s, side: q.side, y: streamY[i] + (streamY[i + 1] - streamY[i]) * q.t, w: streamW[i] + (streamW[i + 1] - streamW[i]) * q.t };
}
const Y0 = Math.min(...streamY);
/** 溪床 / 岸的高度（"一潭一跌"：床面按水面高度切成台阶，跌坎前是浅的石槛，跌下去是深潭；两岸是陡的岩壁）。 */
function gorgeAt(x, z, q) {
  const G = GORGE, hw = q.w / 2;
  // 台阶的相位：水面每降 drop 米一级；石槛不是直线（随位置抖）
  //   石槛不是一道横贯的直线：相位被两层噪声扭得很厉害（jag），槛斜着、弯着、断开，各级的落差和潭深也各不相同
  const u = (q.y - Y0) / G.drop + (G.jag ?? 0.35) * fbm2(x / 2.2 + 11, z / 2.2, 2) + 0.5 * (G.jag ?? 0) * fbm2(q.s / 4.5 + 3, 0.5, 2), fl = Math.floor(u), f = u - fl;
  // f 从上游往下游由 1 减到 0；到 0 是石槛（浅），越过去 f 跳回 1 是潭（深）
  const depth = G.lip + (G.pool - G.lip) * smooth(0.08, 0.6, f) * (0.45 + 0.9 * hash2(fl + 40, 7));
  const cx = Math.min(1, q.d / hw);
  const bed = q.y - depth * (1 - 0.55 * cx * cx) - 0.04 * fbm2(x / 0.45, z / 0.45, 2);
  if (q.d <= hw) return bed;
  const off = q.d - hw, edge = q.y - depth * 0.45;
  // 岸壁：一级级的岩坎（坎面陡、坎顶窄），级高和相位随位置变，不是一道匀坡
  const rise = off * (G.bank + 0.6 * fbm2(x / 3.1 + 7, z / 3.1, 3)) + 0.6 * smooth(0, 2.5, off) * fbm2(x / 1.3, z / 1.3 + 4, 2);
  const st = 0.55 + 0.35 * vnoise2(x / 4 + 3, z / 4), u2 = (rise + 0.3 * fbm2(x / 1.1 - 3, z / 1.1, 2)) / st, k = Math.floor(u2), f2 = u2 - k;
  return edge + st * (k + (f2 < 0.3 ? f2 / 0.3 * 0.12 : 0.12 + 0.88 * (f2 - 0.3) / 0.7)) * smooth(0, 0.6, off) + rise * (1 - smooth(0, 0.6, off));
}

// 溪里露头的石头：确定的清单（载入时算一次），height() 里是一个个半椭球的鼓包，网格是同样大小的实例化圆石头。
const streamRocks = (() => {
  const R = rng(STREAM_ROCKS.seed), out = [], n = Math.round(waterLen * STREAM_ROCKS.count);
  for (let k = 0; k < n; k++) {
    const s = (k + 0.2 + 0.6 * R()) / n * (waterLen - 1.5) + 0.75;
    // 沿弧长找到那一段
    let acc = 0, i = 0;
    for (; i + 2 < LAYOUT.stream.points.length; i++) { const L = Math.hypot(streamPlan[i + 1][0] - streamPlan[i][0], streamPlan[i + 1][1] - streamPlan[i][1]); if (acc + L >= s) break; acc += L; }
    const a = streamPlan[i], b = streamPlan[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(1, (s - acc) / L);
    const w = streamW[i] + (streamW[i + 1] - streamW[i]) * t, wy = streamY[i] + (streamY[i + 1] - streamY[i]) * t;
    const side = (R() * 2 - 1) * w * 0.46, x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * side, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * side;
    const r = STREAM_ROCKS.r[0] + (STREAM_ROCKS.r[1] - STREAM_ROCKS.r[0]) * R() ** 1.6, top = wy + STREAM_ROCKS.above[0] + (STREAM_ROCKS.above[1] - STREAM_ROCKS.above[0]) * R();
    const rx = r * (0.85 + 0.4 * R()), rz = r * (0.75 + 0.35 * R()), ry = Math.max(0.35, r * 0.9), rot = R() * Math.PI;
    out.push({ x, z, rx, rz, ry, rot, cy: top - ry * 0.7, c: Math.cos(rot), sn: Math.sin(rot), b: Math.max(rx, rz) });
  }
  return out;
})();

export const onPlatform = (x, z) => Math.hypot(x - PLATFORM.x, z - PLATFORM.z) < PLATFORM.r;

export function height(x, z) {
  // 1. 控制点之间的平滑插值
  let ws = 0.05, hs = 0.05 * BASE;
  for (const c of ctl) {
    const d2 = ((x - c.x) ** 2 + (z - c.z) ** 2) / (c.r * c.r);
    if (d2 > 9) continue;
    const w = Math.exp(-d2); ws += w; hs += w * c.y;
  }
  let h = hs / ws;
  // 2. 远处（75 m 以外）四周往上翘（山谷的碗沿），免得画面上方露出天空
  const rc = Math.hypot(x - CAM.eye[0], z - CAM.eye[2]);
  h = Math.max(h, 0.9 * (rc - 75)) + 1.2 * Math.sin(x * 0.21) * Math.cos(z * 0.17);
  // 3. 平台：压平到 0（略低一点，石铺圆盘盖在上面），边外 9 m 内平滑过渡
  const dp = Math.hypot(x - PLATFORM.x, z - PLATFORM.z) - PLATFORM.r;
  h += (-0.06 - h) * smooth(9, -0.3, dp);
  // 4. 平台外的林下地面：有起伏（树根、土包、落叶堆），镜头跟前起伏小，免得挡住画面下边
  if (dp > 0.3 && rc < 60) {
    const amp = 0.08 + 0.42 * smooth(1.5, 8, rc);
    h += smooth(0.3, 2.5, dp) * (amp * fbm2(x / 1.9 + 2, z / 1.9, 3) + 0.08 * fbm2(x / 0.6, z / 0.6 + 9, 2) - 0.05);
  }
  // 4b. 坐像背后瀑布的落脚处：山坡挖下去一个凹口（瀑布才落得到坐像台座后面，不被山坡埋掉）
  { const N = CLIFF.notch, dn = Math.hypot((x - N.x) / 1.3, z - N.z) / N.r;
    if (dn < 1.6) h = Math.min(h, N.y + 0.4 * fbm2(x / 1.7, z / 1.7, 2) + (h - N.y) * smooth(0.45, 1.6, dn)); }
  // 5. 溪沟：沿溪流挖下去（床面一潭一跌，两岸是陡的岩壁）
  const q = streamAt(x, z);
  // （岸壁每米至少升 0.9 米：沟的下界都比这里高出圆滑取小的宽度时，就不用算了）
  if (q.y - GORGE.pool - 1.3 + Math.max(0, q.d - q.w / 2) * 0.9 < h + 0.6) {
    // 圆滑的取小：沟沿是圆的，不是一道刀切的边
    const b = gorgeAt(x, z, q), k = 0.6, e = Math.max(k - Math.abs(h - b), 0) / k;
    h = Math.min(h, b) - e * e * k / 4;
  }
  // 6. 岩石：鼓包（上面压着圆浑的大石头）
  for (const r of LAYOUT.rocks) {
    const d = Math.hypot(x - r.x, z - r.z) / r.r;
    if (d < 1.05) h = Math.max(h, r.y - 0.74 * r.r - 1.0 * r.r * d * d);
  }
  // 7. 平台的边：缘石底下不能挖空（缘石往下伸 0.9 米），外面才落进溪沟
  if (dp < 2) h = Math.max(h, -0.06 - 1.3 * Math.max(0, dp - 0.4));
  // 8. 溪里露头的石头
  if (q.d < q.w / 2 + 0.8 && q.s < waterLen + 1) {
    for (const r of streamRocks) {
      const ex = x - r.x, ez = z - r.z;
      if (Math.abs(ex) > r.b || Math.abs(ez) > r.b) continue;
      const a = (ex * r.c + ez * r.sn) / r.rx, b = (-ex * r.sn + ez * r.c) / r.rz, dd = a * a + b * b;
      if (dd < 1) h = Math.max(h, r.cy + r.ry * 0.7 * Math.sqrt(1 - dd));
    }
  }
  return h;
}

/** 溪边的石头清单：LAYOUT.rocks 每处一块大的加两块小的；沿溪两岸、镜头左前的林下地面再散一些小的（溪里的另算，见 streamRocks）。确定性的。 */
function stoneList() {
  const R = rng(31), big = [], small = [];
  LAYOUT.rocks.forEach((r, k) => {
    // 一组：一块高的主岩（有棱角、层理略斜）+ 靠着它的几块（大小不一、半埋、往外倒）
    const H = r.r * 1.9 + 0.8, base = r.y - H * 0.62 * 0.82;
    big.push({ x: r.x, y: base, z: r.z, sx: r.r * 1.05, sy: H * 0.62, sz: r.r * 0.9, rot: R() * 6.28, lean: (R() - 0.5) * 0.12, seed: k + 1, seg: 44, layers: 5, planes: 12,
      tone: 1.05, warm: 0.6 });
    for (let i = 0; i < (r.k ?? 2); i++) {
      const a = R() * 6.28, d = r.r * (0.9 + 0.5 * R()), sz = r.r * (0.35 + 0.3 * R()), x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d;
      big.push({ x, y: height(x, z) - sz * 0.25, z, sx: sz * (0.9 + 0.5 * R()), sy: sz * (0.6 + 0.4 * R()), sz: sz * (0.8 + 0.4 * R()), rot: R() * 6.28,
        lean: (R() - 0.5) * 0.5, seed: 10 + k * 3 + i, seg: 28, tone: 0.9 + 0.2 * R(), warm: 0.3 });
    }
  });
  const pts = LAYOUT.stream.points, w = LAYOUT.stream.width;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L * 1.1);
    for (let k = 0; k < n; k++) {
      const t = R(), ww = w[i] + (w[i + 1] - w[i]) * t, side = (R() < 0.5 ? -1 : 1) * (ww * 0.5 + 0.1 + 0.9 * R() ** 1.5);
      const x = a[0] + (b[0] - a[0]) * t - (b[2] - a[2]) / L * side, z = a[2] + (b[2] - a[2]) * t + (b[0] - a[0]) / L * side;
      if (onPlatform(x, z)) continue;
      const s = 0.18 + 0.4 * R() ** 2.2;
      small.push({ x, y: height(x, z) - s * 0.25, z, s, wet: Math.abs(side) < ww * 0.5 + 0.5 ? 0.5 : 0.1 * R() });
    }
  }
  // 镜头左前方的林下地面：碎石、半埋的石块（参考图里那里是灌木团和石头，地面不是一整片泥）
  for (let k = 0; k < 160; k++) {
    const x = -9 + 13 * R(), z = -1.5 - 14 * R(), dp = Math.hypot(x - PLATFORM.x, z - PLATFORM.z) - PLATFORM.r;
    if (dp < 0.5) continue;
    const q = streamAt(x, z);
    if (q.d < q.w / 2 + 0.3) continue;
    const s = k < 14 ? 0.25 + 0.3 * R() : 0.05 + 0.22 * R() ** 2.5;
    small.push({ x, y: height(x, z) - s * 0.35, z, s, wet: 0.05 * R() });
  }
  return { big, small };
}

/**
 * 两岸的岩块：沿溪沟（含往镜头左后方延伸的那段）每 BANK.step 米一排，每排每岸几块，只放在陡的岸坡上；
 * 岩块按坡面的高度半埋进去（上坡一侧埋得深、下坡一侧露出来），成一级级的岩坎——溪左岸那面原来是一块拉伸的斜面。
 */
function bankBlocks() {
  const R = rng(BANK.seed), out = [], n = streamPlan.length;
  let total = 0; const segL = [];
  for (let i = 0; i + 1 < n; i++) { const L = Math.hypot(streamPlan[i + 1][0] - streamPlan[i][0], streamPlan[i + 1][1] - streamPlan[i][1]); segL.push(L); total += L; }
  for (let s0 = 0.5; s0 < total - 1; s0 += BANK.step * (0.7 + 0.6 * R())) {
    let i = 0, acc = 0; while (i < segL.length - 1 && acc + segL[i] < s0) acc += segL[i++];
    const t = (s0 - acc) / segL[i], a = streamPlan[i], b = streamPlan[i + 1], L = segL[i];
    const cx = a[0] + (b[0] - a[0]) * t, cz = a[1] + (b[1] - a[1]) * t, w = streamW[i] + (streamW[i + 1] - streamW[i]) * t;
    const lx = -(b[1] - a[1]) / L, lz = (b[0] - a[0]) / L;
    for (const side of [-1, 1]) for (let k = 0; k < BANK.rows; k++) {
      const off = w / 2 + BANK.off[0] + (BANK.off[1] - BANK.off[0]) * (k + R()) / BANK.rows;
      const x = cx + lx * side * off, z = cz + lz * side * off + (R() - 0.5) * 0.8;
      if (onPlatform(x, z) || Math.hypot(x - PLATFORM.x, z - PLATFORM.z) - PLATFORM.r < 1.2) continue;
      if (LAYOUT.keepOut.some((o) => Math.hypot(x - o.x, z - o.z) < o.r * 0.75)) continue;
      const e = 0.6, gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), sl = Math.hypot(gx, gz);
      if (sl < BANK.slope) continue;
      // 只放在溪沟的岸壁上（离水面不超过 5 米高）：再往上是别的山坡，那里的陡坡不是岸
      const q = streamAt(x, z); if (height(x, z) > q.y + 5) continue;
      const sz = BANK.size[0] + (BANK.size[1] - BANK.size[0]) * R() ** 1.5 * Math.min(1, sl / 1.4);
      const y = height(x, z);
      // 朝下坡的方向挪一点，岩块的脸露在坡上
      const dx = -gx / sl, dz = -gz / sl;
      out.push({ x: x + dx * sz * 0.12, y: y - sz * 0.62, z: z + dz * sz * 0.12, sx: sz * (1.1 + 0.6 * R()), sy: sz * (0.7 + 0.5 * R()), sz: sz * (0.9 + 0.5 * R()),
        rot: Math.atan2(dx, dz) + (R() - 0.5) * 0.8, lean: (R() - 0.5) * 0.25, seed: 300 + Math.floor(R() * 14), seg: 22, layers: 3 + Math.floor(R() * 3),
        tone: 0.8 + 0.35 * R(), warm: R() - 0.4 });
    }
  }
  return out;
}

/** 坐像背后的岩壁（瀑布后面）：一格格错开的大岩块叠成的陡壁，从凹口的底一直到瀑布顶；再加左下那块受光的岩面。 */
function cliffBlocks() {
  const C = CLIFF, R = rng(83), out = [];
  for (let y = C.y0, row = 0; y < C.y1; row++) {
    const hRow = C.cell * (0.7 + 0.6 * R());
    for (let x = C.x0 + (row % 2) * C.cell * 0.5 - C.cell * R() * 0.5; x < C.x1; x += C.cell * (0.8 + 0.5 * R())) {
      const s = C.cell * (0.55 + 0.25 * R());
      // 墙面往后仰一点（越高越往后），每块进出不一
      const z = C.z - (y - C.y0) * 0.12 + (R() - 0.5) * 0.9;
      out.push({ x, y: y + hRow * 0.3, z, sx: s * (1.0 + 0.4 * R()), sy: hRow * 0.75, sz: s * 0.8, rot: (R() - 0.5) * 0.5, lean: (R() - 0.5) * 0.15,
        seed: 400 + Math.floor(R() * 12), seg: 22, layers: 3, tone: 0.75 + 0.3 * R(), warm: R() - 0.6 });
    }
    y += hRow * 0.85;
  }
  out.push({ x: sunRock.x, y: sunRock.y - sunRock.s[1] * 0.75, z: sunRock.z, sx: sunRock.s[0], sy: sunRock.s[1], sz: sunRock.s[2], rot: 0.3, seed: 431, seg: 32, layers: 4, tone: 1.1, warm: 0.8 });
  return out;
}

/** 调试 / 报告用：各类岩块的块数和三角形数（不建网格）。 */
export function rockCounts() {
  const { big, small } = stoneList(), tri = (seg) => { const h = Math.max(8, Math.round(seg * 0.72)); return 2 * seg * (h - 1); };
  const sum = (l, d) => l.reduce((a, b) => a + tri(b.seg ?? d), 0);
  const bank = bankBlocks(), cliff = cliffBlocks();
  return { big: [big.length, sum(big, 28)], bank: [bank.length, sum(bank, 22)], cliff: [cliff.length, sum(cliff, 22)], small: [small.length, small.length * tri(12)], streamRocks: [streamRocks.length, streamRocks.length * tri(18)] };
}

export function build(stage) {
  const g = new THREE.Group(); g.name = 'terrain';
  // ---- 高度场
  const xs = axis(-140, 140, -2, 0.12, 0.014, 6), zs = axis(-170, 6, -14, 0.12, 0.014, 6);
  const mat = groundMaterial(stage.renderer, { scale: 8, cover: [1.05, 1.0, 0.74], tint: [0.9, 0.9, 0.88] });       // 林下是暖色的落叶、土和苔
  const ground = fieldMesh(mat, {
    xs, zs, height,
    skip: (x, z) => Math.hypot(x - PLATFORM.x, z - PLATFORM.z) < PLATFORM.r - 0.6,          // 石铺圆盘底下不用画
    mask: (o, x, y, z, slope, occ) => {
      const q = streamAt(x, z), off = q.d - q.w / 2;
      const n = fbm2(x / 2.3, z / 2.3, 3);
      o.gravel = 1 - smooth(0.0, 1.0, off + n * 0.5);                                         // 溪床和水边是卵石
      o.wet = 1 - smooth(-0.2, 0.6, off + (y - q.y) * 0.8);
      // 溪沟两岸和陡处是裸岩，凹处和背阴处挂苔；缓处是土和落叶
      o.cover = Math.min(1, (1 - smooth(0.55, 1.3, slope)) * smooth(0.3, 1.5, off) + (0.35 * (1 - occ) + 0.2 * Math.max(0, n)) * (1 - 0.7 * smooth(0.9, 1.6, slope)));
      // 林下：落叶（暖褐）和苔（暗绿）一块一块的
      const v = 0.85 + 0.25 * fbm2(x / 7 + 3, z / 7, 2), moss = smooth(-0.1, 0.35, fbm2(x / 1.6 + 5, z / 1.6 - 2, 3)), leaf = smooth(0.05, 0.4, fbm2(x / 0.9 - 4, z / 0.9 + 6, 2));
      o.r = v * (1.0 + 0.25 * leaf - 0.2 * moss); o.g = v * (0.95 + 0.12 * leaf + 0.12 * moss); o.b = v * (0.84 - 0.1 * moss);
    },
  });
  ground.name = 'ground';
  g.add(ground);

  // ---- 石铺平台：一张平圆盘（外沿的缘石归做建筑的人）
  const disc = new THREE.Mesh(new THREE.CircleGeometry(PLATFORM.r, 512).rotateX(-Math.PI / 2).translate(PLATFORM.x, 0, PLATFORM.z),
    pavingWeathered(stage.renderer, { center: [PLATFORM.x, PLATFORM.z], radius: PLATFORM.r, ring: 0.65, slab: 2.2, kerb: 0.37, joint: 0.009, leaves: 0.15, damp: 0.03, pool: 0 }));
  disc.name = 'paving'; disc.receiveShadow = true; disc.castShadow = false;
  g.add(disc);

  // ---- 岩块：有棱角、有层理和裂隙（x-nature-rock.js），取代原来圆浑的石头。大的一个网格，小的一个网格。
  const { big, small } = stoneList();
  const rockMat = groundMaterial(stage.renderer, { scale: 8, tint: [1.2, 1.0, 0.74], cover: [0.62, 0.68, 0.36], rock: 'cliff', facets: 1, relief: 1.1 });   // 暖的金褐色岩石；苔是暗的橄榄绿
  const wetAt = (x, z) => { const q = streamAt(x, z); return q.d < q.w / 2 + 1.2 && q.s < waterLen + 0.5 ? q.y : -Infinity; };
  const bigList = [...big, ...bankBlocks()];
  const crags = cragMesh(bigList, rockMat, { water: wetAt, moss: 0.65, ground: height });
  crags.name = 'crags';
  g.add(crags);
  // 坐像背后的岩壁不投影：参考图里它背后的太阳照得到溪左岸的金色大岩块（投影的话整条溪沟都在它的影子里）
  const cliff = cragMesh(cliffBlocks(), rockMat, { moss: 0.8, ground: height });
  cliff.name = 'cliff'; cliff.castShadow = false;
  g.add(cliff);
  const R = rng(37);
  const smallList = small.map((b) => ({ x: b.x, y: b.y, z: b.z, sx: b.s * (0.8 + 0.6 * R()), sy: b.s * (0.55 + 0.4 * R()), sz: b.s * (0.8 + 0.6 * R()), rot: R() * 6.28,
    lean: (R() - 0.5) * 0.4, seed: 200 + Math.floor(R() * 6), seg: 12, layers: 3, joints: 1, tone: 0.85 + 0.3 * R(), wet: b.wet }));
  streamRocks.forEach((r) => smallList.push({ x: r.x, y: r.cy, z: r.z, sx: r.rx * 1.05, sy: r.ry * 0.78, sz: r.rz * 1.05, rot: -r.rot, seed: 210 + Math.floor(hash2(Math.round(r.x * 10), 3) * 8),
    seg: 18, layers: 3, joints: 1, flatTop: 0.15, tone: 0.8 + 0.25 * hash2(Math.round(r.z * 10), 5), wet: 0.6 }));
  const stones = cragMesh(smallList, rockMat, { water: wetAt, moss: 0.5, ground: height });
  stones.name = 'stones';
  g.add(stones);
  g.userData.stats = { crags: crags.userData.tris, cliff: cliff.userData.tris, stones: stones.userData.tris };
  // ---- 草丛、落叶堆（岸边、石缝、林下）：x-nature-ground.js
  const extra = natureExtras(stage, { height, onPlatform, streamAt, waterLen });
  if (extra) g.add(extra);
  return g;
}
