// 连接件之三：单跨拱桥 archbridge(opts)——一道大拱托着隆起的桥面，两端是落到地上的桥台，桥面带护栏，可以连门楼和小路。
// 比 parts/bridge.js 的 archBridge 多：任意方向和两端不等高、桥台落地（groundY）、桥面隆起（驼峰）、护栏薄片。
//
// 用法：
//   import { archbridge } from './parts/archbridge.js';
//   scene.add(archbridge({ from: [x0, y0, z0], to: [x1, y1, z1], groundY: (x, z) => h(x, z), width: 3.4, rise: 6 }));
//
// 参数：
//   from, to    [x, y, z] 两端**桥面端头中点**的世界坐标（两端可以不等高；桥沿它们的水平连线）。桥台再向外各伸 abut 米。
//   groundY     (x, z) => y 地面函数：桥台落到它下面 below 米；缺省 () => min(y) - 12
//   width       3.2   桥面总宽
//   rise        自动  拱高（从拱脚到拱顶），缺省 0.42 × 净跨
//   kind        'round' | 'pointed' | 'segment'（缺省 'round'）
//   springDrop  1.2   拱脚在两端桥面连线以下多深
//   crownT      0.8   拱顶处桥面到拱底的厚度；桥面中点因此比两端高出 springDrop - springDrop + rise + crownT - 的差值（驼峰）
//   pierW       1.6   两侧拱脚处的桥墩宽
//   abut        3.5   桥台向外伸出的长度（平的桥面，接路或门楼）
//   parapet     'rail' | 'solid' | 'none'；parapetH 1.0
//   below       0.8   桥台埋进地面的深度；tint：顶点色
// 返回 THREE.Group（stone / rail / paving 三个 mesh）；userData = { ends: [[x,y,z],[x,y,z]]（含桥台外端桥面点，接路用）, crown: [x,y,z] 拱顶桥面点 }。放在原点。
import * as THREE from 'three';
import { Bag, box } from './util.js';
import { archCurve } from './arch.js';
import { panel } from './facade.js';
import { quad, trisGeo } from './viaduct.js';
import { skin, SKIN_PROJECT, SKIN_NO_SHADOW } from './skin.js';

export function archbridge(opts = {}) {
  const { from, to, width = 3.2, kind = 'round', springDrop = 1.2, crownT = 0.8, pierW = 1.6, abut = 3.5, parapet = 'rail', parapetH = 1.0, below = 0.8, tint = null, name = 'archbridge' } = opts;
  const groundY = opts.groundY || (() => Math.min(from[1], to[1]) - 12);
  const dx = to[0] - from[0], dz = to[2] - from[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const slope = (to[1] - from[1]) / L;
  const ow = L - 2 * pierW, rise = opts.rise ?? ow * 0.42;
  const peak = Math.max(0.4, rise - springDrop + crownT);   // 拱顶处桥面比两端连线高多少
  const topAt = (x) => (x <= 0 || x >= L ? 0 : peak * (1 - Math.pow(2 * x / L - 1, 2) * 0.97 ** 0) * 1);   // 抛物线驼峰
  const sx = -uz, sz = ux;   // 侧向
  // 局部（x 沿桥，y，z 侧）→ 世界：x 轴带坡度
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, slope, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(sx, 0, sz)).setPosition(from[0], from[1], from[2]);
  const W = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M).toArray();
  const bag = new Bag();
  // 桥身：封闭轮廓（逆时针）
  const bottom = -springDrop - 0.01, n = 28;
  const outline = [[-abut, bottom], [pierW, bottom]];
  for (const [ax, ay] of archCurve(kind, ow, rise, 10)) outline.push([pierW + ow / 2 + ax, bottom + 0.01 + ay]);
  outline.push([L - pierW, bottom], [L + abut, bottom], [L + abut, 0]);
  const topPts = [];
  for (let i = 0; i <= n; i++) { const x = L * (1 - i / n); topPts.push([x, topAt(x)]); }
  outline.push(...topPts, [-abut, 0]);
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  bag.add('stone', new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -width / 2), M, tint);
  // 桥台：竖直地落到地面
  const ang = Math.atan2(-uz, ux);
  const gl = (x) => { const p = W(x, 0, 0); return groundY(p[0], p[2]); };
  for (const [x0, x1] of [[-abut, pierW], [L - pierW, L + abut]]) {
    const xm = (x0 + x1) / 2, p = W(xm, 0, 0);
    const top = Math.min(W(x0, bottom, 0)[1], W(x1, bottom, 0)[1]) + 0.02;
    let lo = Infinity; for (const x of [x0, xm, x1]) for (const z of [-width / 2, 0, width / 2]) { const q = W(x, 0, z); lo = Math.min(lo, groundY(q[0], q[2])); }
    lo -= below;
    if (top - lo > 0.2) bag.add('stone', box(x1 - x0, top - lo, width * 0.985).translate(0, lo, 0), new THREE.Matrix4().makeRotationY(ang).setPosition(p[0], 0, p[2]), tint ? tint.map((c) => c * 0.94) : [0.94, 0.94, 0.94]);
  }
  // 桥面铺石 + 护栏：沿 topPts（从 0 到 L 的顺序再加桥台平段）
  const line = [[-abut, 0], ...topPts.slice().reverse(), [L + abut, 0]];
  const deck = [], kerbs = [], hw = width / 2;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    quad(deck, W(a[0], a[1] + 0.02, -hw + 0.25), W(a[0], a[1] + 0.02, hw - 0.25), W(b[0], b[1] + 0.02, hw - 0.25), W(b[0], b[1] + 0.02, -hw + 0.25), [0, 1, 0]);
    for (const sd of [-1, 1]) {
      const z0 = sd * (hw + 0.15), z1 = sd * (hw - 0.25), kh = parapet === 'solid' ? parapetH : 0.34;
      if (parapet === 'none') continue;
      quad(kerbs, W(a[0], a[1] + kh, z0), W(a[0], a[1] + kh, z1), W(b[0], b[1] + kh, z1), W(b[0], b[1] + kh, z0), [0, 1, 0]);
      quad(kerbs, W(a[0], a[1] - 0.2, z0), W(b[0], b[1] - 0.2, z0), W(b[0], b[1] + kh, z0), W(a[0], a[1] + kh, z0), [sd * sx, 0, sd * sz]);
      quad(kerbs, W(a[0], a[1], z1), W(b[0], b[1], z1), W(b[0], b[1] + kh, z1), W(a[0], a[1] + kh, z1), [-sd * sx, 0, -sd * sz]);
      if (parapet === 'rail') {
        const g = panel(0, 1, 0, parapetH - kh, 0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), 0, 1), pos = g.attributes.position;
        const zr = sd * (hw - 0.08);
        for (let k = 0; k < pos.count; k++) { const u = pos.getX(k), y = pos.getY(k), lx = a[0] + (b[0] - a[0]) * u, ly = a[1] + (b[1] - a[1]) * u + kh + y; const w = W(lx, ly, zr); pos.setXYZ(k, w[0], w[1], w[2]); }
        g.computeVertexNormals(); bag.add('rail', g);
      }
    }
  }
  bag.add('paving', trisGeo(deck));
  if (kerbs.length) bag.add('stone', trisGeo(kerbs), null, tint ? tint.map((c) => c * 1.05) : [1.05, 1.05, 1.05]);
  const g = bag.build({ name, materials: skin({ rich: true }), project: SKIN_PROJECT, noShadow: SKIN_NO_SHADOW });
  g.userData = { ends: [W(-abut, 0, 0), W(L + abut, 0, 0)], crown: W(L / 2, peak, 0) };
  return g;
}
