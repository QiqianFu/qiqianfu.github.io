// 村子里散在各处的东西：袋底洞门前小路下坡一侧的干砌石墙、牧场栅栏、羊、霍比特人，以及沿主路走的甘道夫的马车。
// planVillage 先把墙和栅栏的走向定下来（草木要沿着它们长杂草、不往羊群里种灌木），buildVillage 再照着建。
import * as THREE from 'three';
import { Kit, T, rng, TAU } from './kit.js';
import { buildCart } from './cart.js';
import { PASTURES } from './land.js';
import { railFence, wattleFence, stoneWall, sheep, hobbit } from './props.js';

/** 墙、栅栏的走向（世界坐标的折线）和主路上的几个里程。 */
export function planVillage(land) {
  const gy = land.groundY, L = land.lane.len, P = {};
  /** 主路里程 l 处、往下坡（或上坡）一侧偏出 d 米的点。 */
  const beside = (l, d, downhill = true) => {
    land.lanePoint(l, P); const px = Math.cos(P.yaw), pz = -Math.sin(P.yaw);
    const a = gy(P.x + px * 3, P.z + pz * 3), b = gy(P.x - px * 3, P.z - pz * 3), s = (a < b) === downhill ? 1 : -1;
    return [P.x + px * d * s, P.z + pz * d * s];
  };
  const lOf = (x, z) => { let best = 1e9, bl = 0; for (let i = 0; i < land.lane.s.length; i++) { const s = land.lane.s[i], d = Math.hypot(s[0] - x, s[1] - z); if (d < best) { best = d; bl = L[i]; } } return bl; };
  const be = land.holes[0], lBE = lOf(be.gateX, be.gateZ + 1.5);
  const lStart = lOf(118,118)+9;
  const along = (l0, l1, d, down, step) => { const pts = []; for (let l = l0; l <= l1; l += step) pts.push(beside(l, d, down)); return pts; };
  return {
    beside, lOf, lBE, lStart,
    walls: [along(lBE - 44, lBE + 40, 2.42, true, 1.2)],   // 袋底洞门前那段路的下坡一侧（图一前景）
    rails: [
      along(20, 120, 2.4, false, 2.3),                                             // 东南坡的路边（图二前景）
      along(lBE - 110, lBE - 50, 2.3, true, 2.3),
      [[-50, -22], [-30, -24], [-8, -23], [14, -22], [34, -26], [44, -34]],          // 袋下路下方的草场
      [[44, 2], [52, 16], [50, 30], [40, 38]], [[-34, 34], [-26, 46], [-22, 56]],
      [[70, 122], [78, 126], [88, 125], [96, 119]],                                 // 图二左下：羊圈的一角
    ],
    wattles: [],
  };
}

export function buildVillage(land, mats, plan) {
  const r = rng(2024), kit = new Kit(), gy = land.groundY, group = new THREE.Group(); group.name = 'village';
  const { beside, lStart, lBE } = plan, P = {};
  const wall = stoneWall(plan.walls, (x,z)=>gy(x,z)-.43, { h: 0.59, w: 0.54 }); group.add(wall);
  const banks = [-1,1].map(side => {
    const pts = [];
    for (let d=-14;d<18;d+=.65) {
      const p = land.lanePoint(lStart+d);
      const offset = side*(1.47 + .055*Math.sin(d*.94+side));
      pts.push([p.x+Math.cos(p.yaw)*offset, p.z-Math.sin(p.yaw)*offset]);
    }
    return pts;
  });
  const road={};
  const bed=(x,z)=>land.nearestPath(x,z,road,'lane') ? road.level-.13+.052*Math.sin(2*x+z) : gy(x,z);
  group.add(stoneWall(banks,bed,{h: 1.02, w: .61, seed: 988}));
  // 墙背后夯实的土。顶面让丛草和苔藓盖住，靠路的一侧埋进砌石。
  const verge = new Kit(), rb = rng(177);
  for(const run of banks) for(let i=1;i<run.length;i++){
    const [x,z]=run[i], [x0,z0]=run[i-1], yaw=Math.atan2(x-x0,z-z0);
    const side=run===banks[0]?-1:1;
    const xx=(x+x0)*.5,zz=(z+z0)*.5;
    const h=bed(xx,zz);
    verge.add('paint',new THREE.BoxGeometry(1.02,.94,.86),
      T(xx+.64*side*Math.cos(yaw),h+.46,zz-.64*side*Math.sin(yaw),yaw,.16),0x4d4b28);
    for(let j=0;j<16;j++) {
      const d=side*rb()*.39,px=x-d*Math.cos(yaw)+(rb()-.5)*.33,pz=z+d*Math.sin(yaw)+(rb()-.5)*.33;
      const a=.023+rb()*.079;
      verge.add('paint',new THREE.DodecahedronGeometry(a),T(px,bed(px,pz)+.13,pz,rb()*6,0,0,[1,.59,1.24]),rb()<.5?0x736244:0xab9774);
    }
  }
  group.add(verge.build(mats));
  for (const pts of plan.rails) railFence(kit, pts, gy, r);
  for (const pts of plan.wattles) for (let i = 0; i < pts.length - 1; i++) wattleFence(kit, pts[i], pts[i + 1], gy, r, { h: 0.6 });
  for (const [x, z] of [[-58, 6]]) { kit.add('wood', new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6).translate(0, 1.15, 0), T(x, gy(x, z), z), 0x8f806c, { uvScale: 0.5 }); kit.add('wood', new THREE.BoxGeometry(0.9, 0.07, 0.05), T(x, gy(x, z) + 1.95, z, 0.6), 0x8f806c, { uvScale: 0.5 }); }   // 路标

  // ---------- 羊：只放在啃短了的草场上，彼此隔开
  const placed = [];
  PASTURES.forEach(([cx, cz, rad], k) => {
    const n = [9, 7, 6, 5][k] || 5;
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) {
      const a = r() * TAU, d = Math.sqrt(r()) * (rad - 1.5), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (land.pathSdf(x, z) > 0.2 || placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.8)) continue;
      placed.push([x, z]); i++;
      sheep(kit, T(x, gy(x, z), z, r() * TAU, 0, 0, 0.92 + r() * 0.25), r, r() > 0.35);
    }
  });

  // ---------- 霍比特人：在自家院子里、在路上
  for (const [i, lx, lz, pose] of [[1, 1.6, 2.2, 'bend'], [2, -1.5, 1.6, 'stand'], [3, 2.0, 2.6, 'stand'], [4, -1.8, 2.0, 'bend'], [6, 1.5, 1.8, 'stand'], [8, -1.2, 2.4, 'bend'], [10, 1.8, 2.0, 'stand'], [12, -1.6, 1.7, 'stand'], [16, 1.4, 2.2, 'bend'], [19, -2.0, 2.5, 'stand'], [20, 1.7, 1.9, 'bend'], [14, 1.2, 2.0, 'stand']]) {
    const h = land.holes[i]; if (!h) continue; const x = h.x + h.rx * lx + h.fx * lz, z = h.z + h.rz * lx + h.fz * lz;
    hobbit(kit, T(x, gy(x, z), z, r() * TAU), r, pose);
  }
  for (const l of [70, 205, 318, lBE + 22]) { const p = beside(l, 0.7); hobbit(kit, T(p[0], gy(p[0], p[1]), p[1], r() * TAU), r, 'stand'); }
  for (const [x, z] of [[-24, 12], [-36, 4], [10, 26], [-27, 0]]) hobbit(kit, T(x, gy(x, z), z, r() * TAU), r, r() > 0.5 ? 'stand' : 'bend');
  group.add(kit.build(mats));

  // ---------- 甘道夫的马车
  // 车轮沿路面滚动。进入院门镜头时接上摇镜，前半段匀速，最后两秒减速。
  const cart = buildCart(mats); group.add(cart.group);
  const lStop = lBE + 1.69, speed = 1.77;
  const approach = lStop - speed*7.5, CYCLE = 30 + (approach-lStart)/1.9;
  const wrap = t => ((t%CYCLE)+CYCLE)%CYCLE;
  const cartL = (t) => {
    t=wrap(t);
    if(t<6.5) return approach+speed*t;
    if(t<8.5) return lStop-speed*.25*(8.5-t)**2;
    if(t<30) return lStop;
    return lStart+1.9*(t-30);
  };
  const A={}, B={}, H={};
  const update = t => {
    const l=cartL(t);
    land.lanePoint(l,P); land.lanePoint(l+2.2,A); land.lanePoint(l-1.2,B);
    land.lanePoint(l+3.26,H);
    const yaw=Math.atan2(A.x-B.x,A.z-B.z), pitch=Math.atan2(A.y-B.y,3.4);
    const moving=wrap(t)<30 ? Math.min(1,Math.max(0,(8.5-wrap(t))/.85)) : 1;
    cart.place(P.x,P.y,P.z,yaw,pitch,l,t,moving,H.y-P.y-3.26*Math.sin(pitch));
  };
  update(0);
  return { group, update, cart, cartL, CYCLE, lBE, villageT: 33, wallStones: wall.count };
}
