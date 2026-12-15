// 图三 B8 尖拱石亭（近景细化，归做建筑的人）。按参考图（garden-1/2/3 右侧）读出的结构：
//   - 方形平面、四角各一束成对的细柱（两根并列，共用一块方的柱墩；有柱础、箍、花苞形柱头），柱很高（约 5.4 米）
//   - 柱头上起高高的尖拱：每条边一道尖拱券带（矩形截面的石带，不是细铁条），券里两道小尖拱 + 一个圆环的花格；
//     两条对角线上各一道更高的尖拱肋，在亭心交叉（参考图右上那几道交叉的弧），没有实顶、没有穹顶和顶尖
//   - 立在一个约 1 米高的石台上：侧面是一块块粗的大石块（错缝、凸凹、深浅不一），台面是挑出一点的石板压顶，正面三级台阶
//   - 颜色：柱和拱是偏白的浅石（marble），台基是老石（oldstone）+ 大块石（ashlar），台面 / 台阶是铺地石（paving）
// 导出 stoneGazebo(opts) → { bag, columns, top }；局部坐标：原点在台基底面中心，正面（台阶）朝 +z。
import * as THREE from 'three';
import { Bag, box, tube } from '../parts/util.js';
import { eleganColumn } from '../parts/gazebo.js';
import { archCurve } from '../parts/arch.js';
import { archBand, blockCourse, rng } from './x-build-kit.js';

/**
 * side：四角柱束中心之间的边长；pair：一束里两根柱的中心距；colH：柱高（柱墩底到柱头顶）；colR：柱身半径；
 * H：台基高；margin：台基比柱网宽出多少；cut：台基四角切去多少；steps / tread / stepW：正面台阶；
 * rise：边上尖拱的拱高（拱脚在柱头顶）；cross：对角肋的拱高；band：拱券带的宽 / 厚。
 */
export function stoneGazebo({ side = 6.4, pair = 0.46, colH = 5.4, colR = 0.13, H = 1.05, margin = 0.85, cut = 0.9, steps = 3, tread = 0.42, stepW = 3.2,
  rise = 3.0, cross = 4.6, band = [0.18, 0.26], seed = 11 } = {}) {
  const bag = new Bag(), R = rng(seed), hs = side / 2, half = hs + margin;
  // ---- 台基：切角的方形。侧面两层粗石块（下层老石、上层大块石），里面一个实心的芯（石块缝里看不穿），台面石板压顶
  const oct = [[-half + cut, half], [half - cut, half], [half, half - cut], [half, -half + cut], [half - cut, -half], [-half + cut, -half], [-half, -half + cut], [-half, half - cut]];
  const core = new THREE.Shape(oct.map(([x, z]) => new THREE.Vector2(x * 0.97, -z * 0.97)));
  bag.add('oldstone', new THREE.ExtrudeGeometry(core, { depth: H + 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.6, 0), null, [0.6, 0.62, 0.66]);
  const top = blockCourse(bag, 'oldstone', oct, { y0: -0.35, heights: [0.62], len: [0.9, 1.7], depth: 0.55, out: 0.06, tint: [0.92, 0.95, 1.0], seed: seed + 1, cw: false });
  blockCourse(bag, 'ashlar', oct.map(([x, z]) => [x * 0.985, z * 0.985]), { y0: top, heights: [H - 0.18 - top], len: [1.0, 2.0], depth: 0.5, out: 0.035, tint: [0.95, 0.97, 1.02], seed: seed + 2, cw: false });
  // 压顶：挑出 0.1 米的石板（分成几块，深浅略不同）
  const capS = new THREE.Shape(oct.map(([x, z]) => new THREE.Vector2(x * 1.02 + Math.sign(x) * 0.06, -(z * 1.02 + Math.sign(z) * 0.06))));
  bag.add('paving', new THREE.ExtrudeGeometry(capS, { depth: 0.18, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, H - 0.2, 0), null, [1.02, 1.02, 1.03]);
  // ---- 正面台阶：每级是两三块石条，从地面砌起；两边各一块垂带石
  const rz = H / (steps + 1);
  for (let i = 0; i < steps; i++) {
    const y = (i + 1) * rz, z = half + (steps - i - 0.5) * tread;
    // 低视点几乎看不到踏面。每一级都留一条突出的浅色前缘。
    bag.add('stoneW', box(stepW, 0.046, 0.105).translate(0, y - 0.045, z + tread / 2), null, [1.82, 1.75, 1.6]);
    let x = -stepW / 2;
    while (x < stepW / 2 - 0.1) {
      const l = Math.min(stepW / 2 - x, 0.9 + 0.8 * R()), k = 0.88 + 0.2 * R();
      bag.add('paving', new THREE.BoxGeometry(l - 0.025, y, tread + 0.03).translate(x + l / 2, y / 2, z), null, [k, k, k * 1.02]);
      x += l;
    }
  }
  for (const s of [-1, 1]) bag.add('ashlar', box(0.36, H - 0.05, steps * tread + 0.1).translate(s * (stepW / 2 + 0.18), 0, half + steps * tread / 2 - 0.05), null, [0.9, 0.93, 0.98]);
  // ---- 四角的柱束：两根柱并列（沿与对角线垂直的方向排开），共用一块方墩
  const col = eleganColumn({ h: colH, r: colR, pedestal: 0.75 }).rekey({ ivory: 'marble' });
  const corners = [[hs, hs], [hs, -hs], [-hs, -hs], [-hs, hs]];   // 绕一圈
  const columns = [], spring = [];   // spring[i] = [往下一角那根柱, 往上一角那根柱]
  corners.forEach(([cx, cz], i) => {
    const d = Math.hypot(cx, cz), tx = -cz / d, tz = cx / d;   // 切向（逆时针）
    bag.add('ashlar', box(pair + colR * 4.6, 0.22, colR * 4.6).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-tz, tx))).translate(cx, H - 0.02, cz), null, [0.98, 1.0, 1.04]);
    const pts = [[cx + tx * pair / 2, cz + tz * pair / 2], [cx - tx * pair / 2, cz - tz * pair / 2]];
    for (const [x, z] of pts) { bag.addBag(col, new THREE.Matrix4().makeTranslation(x, H + 0.2, z)); columns.push([x, z]); }
    spring.push(pts);
  });
  const y0 = H + 0.2 + colH;   // 拱脚高度（柱头顶）
  // 柱头上的一块方的垫石（两根柱共用），拱从它上面起
  corners.forEach(([cx, cz]) => { const d = Math.hypot(cx, cz); bag.add('marble', box(pair + 0.5, 0.22, 0.5).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-cx / d, -cz / d))).translate(cx, y0 - 0.02, cz), null, [0.96, 0.97, 1.0]); });
  // ---- 边上的尖拱：拱券带 + 券里的两道小尖拱和一个圆环
  const put = (geo, a, b, y, key = 'marble', tint = null) => {
    const ux = b[0] - a[0], uz = b[1] - a[1], L = Math.hypot(ux, uz);
    const M = new THREE.Matrix4().makeRotationY(-Math.atan2(uz, ux)).setPosition((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
    bag.add(key, geo, M, tint);
    return L;
  };
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], span = side - 0.5;
    put(archBand('pointed', span, rise, band[0], band[1]), a, b, y0 + 0.2, 'marble', [0.97, 0.98, 1.0]);
    // 券里：两道小尖拱（半跨，拱高 0.55 倍），中间一根垂下的短柱头（悬垂饰），上面一个圆环
    const sub = span / 2 - 0.05, subRise = rise * 0.55;
    for (const s of [-1, 1]) {
      const g = archBand('pointed', sub - 0.12, subRise, 0.10, 0.16).translate(s * span / 4, 0, 0);
      put(g, a, b, y0 + 0.2, 'marble', [0.95, 0.96, 0.99]);
    }
    const ringY = subRise + 0.10 + (rise - subRise) * 0.42, ringR = Math.min(0.55, (rise - subRise) * 0.42);
    put(new THREE.TorusGeometry(ringR, 0.095, 6, 22), a, b, y0 + 0.2 + ringY, 'marble', [0.95, 0.96, 0.99]);
    put(new THREE.ConeGeometry(0.09, 0.5, 6).rotateX(Math.PI).translate(0, subRise - 0.25, 0), a, b, y0 + 0.2, 'marble');   // 悬垂饰
  }
  // ---- 两道对角的尖拱肋（在亭心交叉）：矩形截面的拱带，比边拱高
  for (const [a, b] of [[corners[0], corners[2]], [corners[1], corners[3]]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    put(archBand('pointed', L - 0.6, cross, 0.16, 0.2), a, b, y0 + 0.2, 'marble', [0.95, 0.96, 1.0]);
  }
  // 拱顶交叉处一块小圆石（顶石）
  bag.add('marble', new THREE.SphereGeometry(0.2, 10, 8).scale(1, 0.7, 1).translate(0, y0 + 0.2 + cross + 0.1, 0), null, [0.97, 0.98, 1.0]);
  // 每束柱的拱脚上方：一对向上收细的小尖饰（参考图左边柱束上方那几根竖的细长花格）
  corners.forEach(([cx, cz]) => {
    for (const s of [-1, 1]) {
      const d = Math.hypot(cx, cz), tx = -cz / d * s * pair * 0.35, tz = cx / d * s * pair * 0.35, ox = cx / d * 0.08, oz = cz / d * 0.08;
      bag.add('marble', tube([[cx + tx + ox, y0, cz + tz + oz], [cx + tx + ox, y0 + 1.2, cz + tz + oz], [cx + tx * 0.6 + ox, y0 + 2.0, cz + tz * 0.6 + oz]], [0.07, 0.06, 0.012], 5, { cap: true }));
    }
  });
  return { bag, columns, top: y0, H };
}
