// 图三的建筑与石作：B8 尖拱石亭（+ 后面那跑台阶）、B9 坐像（+ 石台、带线脚的圆台、石盆）、B10 单孔石拱桥、B7 山墙屋（+ 屋下台阶）、平台的路缘。
// 全部合进一个袋子（每种材质一次绘制）。材质用 skin({ rich: true }) 那一套（砌缝 + 法线 + 宏观斑驳 + 墙脚苔带 / 檐下水渍），按部位分配：
//   石亭：柱 / 拱 marble，台基侧面 oldstone + ashlar 的粗石块，台面 / 台阶 paving
//   坐像：像 marble（颜色仍用雕像烘好的顶点色，提亮一档）；石台 勒脚 oldstone、墙身 ashlar、腰线 / 压顶 stoneW / paving；圆台 ashlar（带线脚）；石盆 stoneW
//   石拱桥：桥身 stoneW，拱券是一块块楔形的 ashlar 券石，桥面压条 paving
//   山墙屋：墙 / 木构 timber（青灰木），屋面 roofSlate（浅色板瓦），基座 oldstone + ashlar，洞口里 interior（暗而暖）
// 导出 build() → Group。依赖：layout.js（LAYOUT.gazebo / statue / bridge / house / backStairs / houseStairs、CAM、PLATFORM），
//   parts 里的 sculpt（seatedFigure）/ bridge / building（gableHall）/ stairs，本目录的 x-build-kit.js、x-build-gazebo.js；terrain.js 的 height（墙脚苔带的地面高度）。
// 位置、朝向都从 LAYOUT 读（那是地形和植被也在读的合同）；这里只管"做成什么样"。
import * as THREE from 'three';
import { CAM, LAYOUT, PLATFORM } from './layout.js';
import { Bag, place, box } from '../parts/util.js';
import { seatedFigure } from '../parts/sculpt.js';
import { archBridge } from '../parts/bridge.js';
import { gableHall } from '../parts/building.js';
import { stairs } from '../parts/stairs.js';
import { archCurve, extrude } from '../parts/arch.js';
import { SKIN_NO_SHADOW } from '../parts/skin.js';
import { height } from './terrain.js';
import { materials, PROJECT, weatherZones, moulding, tierProfile, rng } from './x-build-kit.js';
import { stoneGazebo } from './x-build-gazebo.js';

const COOL = [0.86, 0.90, 0.98], COOL_DARK = [0.72, 0.76, 0.84];   // 偏冷的灰蓝石（乘在暖灰的石材贴图上）

/** 一跑台阶 + 两侧的垂带（斜的石边），实心砌到地面以下。 */
function flight(bag, s, M) {
  bag.addBag(stairs({ n: s.n, tread: s.tread, riser: s.riser, width: s.width }), M);
  const run = s.n * s.tread, rise = s.n * s.riser;
  for (let i = 0; i < s.n; i++) {
    bag.add('stoneW', box(s.width, 0.051, 0.09).translate(0, (i + 1) * s.riser - 0.049, -i * s.tread), M, [1.6, 1.56, 1.46]);
  }
  for (const sx of [-1, 1]) {
    const side = extrude([[0.25, -1.6], [0.25, 0.22], [-run, rise + 0.22], [-run - 0.4, rise + 0.22], [-run - 0.4, -1.6]], 0.34);   // 侧面轮廓在 (z, y) 里
    bag.add('stoneW', side, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(sx * (s.width / 2 + 0.17), 0, 0).premultiply(M), COOL);
  }
  bag.add('oldstone', box(s.width, 1.6, run + 0.4).translate(0, -1.6, -run / 2 + 0.05), M, COOL_DARK);
}

/** 拱券：沿拱线一块块楔形的券石（深浅不一），两面各一圈，略凸出墙面。原点在拱脚连线中点，墙面在 z = ±zFace。 */
function voussoirs(bag, key, M, { span, rise, depth = 0.55, n = 17, zFace = 1.3, out = 0.06, seed = 5 }) {
  const R = rng(seed), inner = archCurve('round', span, rise, 64), outer = archCurve('round', span + 2 * depth, rise + depth, 64), N = inner.length - 1;
  for (let k = 0; k < n; k++) {
    const i0 = Math.round(k * N / n), i1 = Math.round((k + 1) * N / n), poly = [];
    for (let i = i0; i <= i1; i++) poly.push(outer[i]);
    for (let i = i1; i >= i0; i--) poly.push(inner[i]);
    const kk = 0.86 + 0.26 * R(), g = extrude(poly, 0.18).scale(1, 1, 1);
    for (const s of [-1, 1]) bag.add(key, g.clone().translate(0, 0, s * (zFace + out - 0.09)), M, [kk * 1.02, kk, kk * 0.97]);
  }
}

export function build() {
  const bag = new Bag();
  // ---- 石亭 + 后面那跑台阶
  const gz = LAYOUT.gazebo, gp = stoneGazebo(gz.p);
  bag.addBag(gp.bag, place(gz.pos[0], gz.pos[1], gz.pos[2], CAM.yaw + gz.rot));
  const bs = LAYOUT.backStairs;
  flight(bag, bs, place(bs.pos[0], bs.pos[1] - 0.16, bs.pos[2], bs.rot));

  // ---- 坐像：石台（勒脚、墙身、腰线、压顶）→ 带线脚的三级圆台 → 两级弧形台阶 → 像；台边的石盆
  const st = LAYOUT.statue, T = st.terrace, sp = st.pos, yaw = CAM.yaw + st.rot, S = st.figure ?? st.scale;
  const MT = place(sp[0], 0, sp[2], yaw), top = sp[1] - (st.tiers || []).length * (st.tierH ?? 0.17);   // top：石台压顶面（圆台从这里往上叠到像的基座面 sp[1]）
  const tb = (w, h, d, y, tint, key) => bag.add(key, box(w, h, d).translate(T.dx, y, T.dz), MT, tint);
  tb(T.w + 0.5, 3.6 + 1.2, T.d + 0.5, -3.6, COOL_DARK, 'oldstone');                 // 勒脚（埋到地面以下，露出约 1.2 米）
  tb(T.w, top - 1.2 - 0.34, T.d, 1.2, [0.95, 0.98, 1.04], 'ashlar');                              // 墙身
  tb(T.w + 0.14, 0.14, T.d + 0.14, top * 0.58, [0.94, 0.97, 1.03], 'stoneW');      // 腰线
  tb(T.w + 0.18, 0.12, T.d + 0.18, top - 0.36, [0.94, 0.97, 1.03], 'stoneW');      // 压顶下的一道线脚
  tb(T.w + 0.40, 0.26, T.d + 0.40, top - 0.25, [1.12, 1.12, 1.13], 'paving');       // 压顶
  // 墙身上的扶壁：朝镜头的一面（+z）和朝左的一面（-x）每隔约 2 米一道，凸出 0.22 米，从勒脚升到腰线上方，顶上一个斜面
  {
    const R = rng(7), pierTop = top * 0.58 + 0.14, sloped = (w, d) => extrude([[-d / 2, 0], [d / 2, 0], [d / 2, pierTop + 1.0], [-d / 2, pierTop + 1.35]], w).rotateY(-Math.PI / 2);
    for (let x = -T.w / 2 + 0.9; x < T.w / 2 - 0.5; x += 2.1) {
      const k = 0.9 + 0.15 * R();
      bag.add('oldstone', sloped(0.62, 0.44).translate(T.dx + x, -1.0, T.dz + T.d / 2 + 0.2), MT, [0.9 * k, 0.92 * k, 0.95 * k]);
    }
    for (let z = -T.d / 2 + 1.2; z < T.d / 2 - 0.5; z += 2.2) {
      const k = 0.9 + 0.15 * R();
      bag.add('oldstone', sloped(0.62, 0.44).rotateY(-Math.PI / 2).translate(T.dx - T.w / 2 - 0.2, -1.0, T.dz + z), MT, [0.9 * k, 0.92 * k, 0.95 * k]);
    }
  }
  // 圆台：从石台压顶面往上叠三级（下大上小，剖面带底槽和上沿的圆压边），最上一级的顶面就是像的基座面；从低机位看是一摞挑出的石板
  const tiers = st.tiers || [2.0, 2.4, 2.8], th = st.tierH ?? 0.17, MF = place(sp[0], sp[1], sp[2], yaw), cx = st.tierX ?? -0.25 * S;
  tiers.forEach((r, i) => bag.add('ashlar', moulding(tierProfile(r, -(i + 1) * th + 0.005, th, 0.045), 72).translate(cx, 0, 0), MF, [1.16 - i * 0.05, 1.17 - i * 0.05, 1.18 - i * 0.04]));
  let dy = st.daisH || 0;
  for (const [x, r, h] of st.dais || []) { dy -= h; bag.add('ashlar', moulding(tierProfile(r, dy, h, 0.03), 64).translate(x, 0, 0), MF, [0.95, 0.98, 1.03]); }
  // 像：用雕像烘好的顶点色（风化、凹处发暗、苔），整体提亮一档、略偏青灰；材质换成 marble（宏观斑驳 + 雨痕 + 逆光边缘的一点暖色）
  const fig = seatedFigure({ scale: S, seatY: 0.44, color: [0.38, 0.44, 0.50] });
  for (const g of fig.parts.get('statue')) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 3.4, c.getY(i) * 3.55, c.getZ(i) * 3.6); }
  // 给侧坐的身影多一点侧向宽度，膝、托盘和发辫都能读出来。
  for (const g of fig.parts.get('statue')) g.scale(st.breadth, 1, 1.06);
  fig.rekey({ statue: 'marble' });
  bag.addBag(fig, place(sp[0], sp[1] + (st.daisH || 0), sp[2], yaw));
  // 石盆：矮圈足 + 浅碗（碗沿外翻，碗里暗），原点在盆底中心
  const bb = st.basin.base || st.basin.pos, br = st.basin.r, bh = st.basin.h ?? 0.4;
  bag.add('stoneW', moulding([[0, 0], [br * 0.42, 0], [br * 0.44, 0.05], [br * 0.30, 0.09], [br * 0.34, 0.14], [br * 0.72, bh * 0.55], [br * 0.95, bh * 0.88], [br, bh - 0.025],
    [br * 1.04, bh], [br * 0.97, bh + 0.02], [br * 0.86, bh - 0.04], [br * 0.5, bh - 0.15], [0, bh - 0.18]], 40), place(bb[0], bb[1], bb[2]), [0.84, 0.90, 1.0]);

  // ---- 单孔石拱桥（原点在拱脚高度）：桥身 + 两面一圈楔形券石 + 桥面压条 + 矮护墙
  const br2 = LAYOUT.bridge, MB = place(br2.pos[0], br2.pos[1] - br2.deck, br2.pos[2], CAM.yaw + br2.rot), ax = br2.archX ?? 0;
  const bagB = archBridge({ span: br2.span, length: br2.length, deck: br2.deck, width: br2.width, footing: 6, curb: 0.45, archX: ax }).rekey({ stone: 'stoneW' });
  bag.addBag(bagB, MB);
  voussoirs(bag, 'ashlar', new THREE.Matrix4().makeTranslation(ax, 0, 0).premultiply(MB), { span: br2.span, rise: br2.span / 2, depth: 0.5, zFace: br2.width / 2 });
  bag.add('paving', box(br2.length + 0.2, 0.14, br2.width + 0.3).translate(0, br2.deck - 0.04, 0), MB, [1.0, 1.0, 1.02]);   // 桥面边上的压条（挑出）
  bag.add('stoneW', box(br2.length + 0.1, 0.12, br2.width + 0.16).translate(0, br2.deck - 0.62, 0), MB, [1.04, 1.04, 1.04]);   // 券顶上方的一道腰线

  // ---- 山墙屋：青灰木构的山墙，二层带窗格的圆拱大窗 + 挑台；洞口后面紧贴着暗而暖的室内（不会看穿到屋顶底面）；石基座
  const hs = LAYOUT.house, hp = hs.hall, MH = place(hs.pos[0], hs.pos[1], hs.pos[2] - hp.length / 2, CAM.yaw + hs.rot);
  const hall = gableHall(hp).rekey({ stone: 'timber', roof: 'roofCream', dark: 'interior', lattice: 'timberLattice' });
  bag.addBag(hall, MH);
  // 前山墙的博风板：沿两道斜檐一块宽 0.6 米的浅色板（参考图里屋檐那道被逆光照亮的金边），下端一个白色的小尖饰
  {
    const hw = hp.width / 2, rh = hp.roofH, p = Math.atan2(rh, hw), S = (hw + hp.eave) / Math.cos(p), apex = hp.wallH + rh, zf = hp.length / 2 + hp.verge[0] + 0.05;
    for (const s of [-1, 1]) {
      const g = box(S, 0.6, 0.14).translate(S / 2, -0.62, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-p));
      if (s < 0) g.rotateY(Math.PI);   // 左边那块：绕竖轴转半圈（不用镜像，免得面朝里）
      bag.add('marble', g.translate(0, apex + 0.42, zf), MH, [1.12, 1.02, 0.86]);
      const ex = s * (hw + hp.eave) * 0.98, ey = apex - (hw + hp.eave) * Math.tan(p);
      bag.add('marble', new THREE.ConeGeometry(0.12, 1.1, 6).translate(ex, ey + 0.3, zf), MH, [1.15, 1.08, 0.95]);
    }
  }
  const MHb = place(hs.pos[0], hs.pos[1] - 6, hs.pos[2] - hp.length / 2, CAM.yaw + hs.rot);
  bag.add('oldstone', box(hp.width + 2.4, 5.4, hp.length + 2.4), MHb, COOL_DARK);
  bag.add('ashlar', box(hp.width + 2.0, 0.8, hp.length + 2.0).translate(0, 5.3, 0), MHb, COOL);
  bag.add('paving', box(hp.width + 2.3, 0.18, hp.length + 2.3).translate(0, 6.0, 0), MHb, [1.0, 1.0, 1.03]);
  const st2 = LAYOUT.houseStairs;
  flight(bag, st2, place(st2.pos[0], st2.pos[1] - 1, st2.pos[2], st2.rot));

  // ---- 平台的路缘：沿圆弧一圈略高出铺地的缘石，外侧面一直砌到地面以下（石铺地面本身归地形）
  const R = PLATFORM.r;
  bag.add('paving', moulding([[R - 0.02, -0.9], [R - 0.02, 0.007], [R + 0.065, 0.007], [R + 0.078, -0.01], [R + 0.078, -0.9]].reverse(), 512).translate(PLATFORM.x, 0, PLATFORM.z), null, [0.56, 0.55, 0.58]);

  const root = bag.build({ name: 'buildings', materials: materials(), project: PROJECT, noShadow: SKIN_NO_SHADOW });
  for (const m of root.children) if (m.isMesh && m.material.transparent) m.renderOrder = -1;
  // 风化：墙脚苔带贴着地形，檐下水渍从各自的"檐口"往下（坐像石台的压顶、桥面、屋檐、亭的拱脚）
  weatherZones(root, [
    { x: gz.pos[0], z: gz.pos[2], r: 7, eave: gz.pos[1] + gp.top },
    { x: sp[0] + T.dx * Math.cos(yaw * Math.PI / 180), z: sp[2] + T.dz * 0.5, r: 6.5, eave: top },
    { x: br2.pos[0], z: br2.pos[2], r: 8, eave: br2.pos[1] },
    { x: hs.pos[0], z: hs.pos[2] - hp.length / 2, r: 13, eave: hs.pos[1] + hp.wallH },
  ], height);
  root.userData.triangles = bag.triangles;
  return root;
}
