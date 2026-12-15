// 霍比特人的洞府：袋底洞（照参考图一和片场实景单独做）+ 其余各户（按种子变化：门的颜色、墙面、窗、院子里的东西）。
//
// 一户的构成（立面坐标：原点在门槛正中、门前台地的地面上，+x 向右，+y 向上，+z 朝外）：
//   拱形的立面墙（超椭圆轮廓）开圆门和圆窗；墙前一道弧形木梁，梁上是翻卷下来的草皮檐；
//   草皮屋顶是把拱形轮廓往山里拉伸出的一段筒，后端埋进山坡（land.js 在每户背后垫了土包）。草皮用地形的材质，颜色接得上。
//   烟囱从屋顶后面的山坡上冒出来。院子：栅栏、院门、踏脚石、花、盆、长凳之类。
// 这个文件只管"立面坐标 → 几何体"；花、灌木、树、屋顶上的草的位置记在返回值里，由 flora.js 去种。
import * as THREE from 'three';
import { Kit, T, rng, boxG, cylG, sphG, discG, ringG, rockG, archProfile, archY, archBandG, archFaceG, woodTex, brickTex, stoneTex, plasterTex, signTex, weather } from './kit.js';
import { WOOD, picketFence, wattleFence, gate, bench, pot, barrel, firewood, wheelbarrow, mailbox, lantern, clothesline } from './props.js';

const DOORS = [0x2c6a3a, 0x2f5f9a, 0xa8322a, 0xd9a82a, 0x2a7a78, 0x7a2f3a, 0xc8642a, 0x5a4a8a, 0x3f5a2a, 0x8a5a2a];
const PLASTER = [0xe8dfc6, 0xdcc48e, 0xefe9da, 0xe0c9a8, 0xd9d2b4];
const FRAMES = [0xe9d37a, 0x3f6b3f, 0xf0ead8, 0x6a8fb0, 0x8a3a2a, 0x4b3829];
const FLOWERS = [0xf2d43a, 0xf5f2ea, 0xd8342c, 0xe58fb0, 0x8a5fd0, 0x5a7fe0, 0xf09030];
const dim = (c, k) => new THREE.Color(c).multiplyScalar(k);

export function makeMats(land, env) {
  const wood = woodTex(), brick = brickTex(), stone = stoneTex(), plaster = plasterTex();
  for (const t of [wood.map, wood.bump]) t.repeat.set(0.5, 0.125);   // 一张木板图对应 1 米宽、4 米长（Kit 的 uvScale 0.5 是每米 2 个单位）
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...o });
  return {
    paint: weather(std({ map: plaster }), { mottle: 0.16, grain: 0.05, streak: 0.3, lichen: 0.07, moss: 0.08 }),
    wood: weather(std({ map: wood.map, bumpMap: wood.bump, bumpScale: 1.6, roughness: 0.85 }), { mottle: 0.2, grain: 0.1, streak: 0.3, lichen: 0.12, moss: 0.16, scale: 4.0, board: true }),
    brick: weather(std({ map: brick.map, bumpMap: brick.bump, bumpScale: 2.0 }), { mottle: 0.22, grain: 0.1, streak: 0.26, lichen: 0.14, moss: 0.2, brick: true }),
    stone: weather(std({ map: stone.map, bumpMap: stone.bump, bumpScale: 2.5 }), { mottle: 0.22, grain: 0.14, streak: 0.22, lichen: 0.3, moss: 0.22, scale: 2.2 }),
    door: weather(std({ map: wood.map, bumpMap: wood.bump, bumpScale: 0.8, roughness: 0.55 }), { mottle: 0.08, grain: 0.04, streak: 0.12, lichen: 0, moss: 0, board: true }),   // 上了漆的门：不长地衣
    gloss: std({ roughness: 0.28 }),
    dark: std({ roughness: 1 }),
    cloth: std({ roughness: 1 }),
    wool: std({ roughness: 1 }),
    horse: std({ roughness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0b1216, roughness: 0.06, metalness: 0, envMap: env || null, envMapIntensity: 0.85 }),
    sign: new THREE.MeshStandardMaterial({ map: signTex(['No admittance', 'except on party business']), roughness: 0.9 }),
    turf: land.material,
  };
}

// ------------------------------------------------------------------ 立面的零件
/** 圆门：墙面在 z0，门扇退进去 rec。frame：'brick' | 'stone' | 'wood'（门框那一圈的做法）。 */
function door(kit, x, y, r, z0, { color, frame = 'brick', fw = 0.24, tint = 0xffffff }) {
  const rec = 0.26, sc = frame === 'brick' ? 0.9 : frame === 'stone' ? 1.2 : 0.5, fc = frame === 'wood' ? tint : 0xffffff;
  kit.add(frame, ringG(r, r + 0.03, rec, 40), T(x, y, z0 - rec), fc, { uv: 'keep', uvScale: sc });
  kit.add('door', discG(r, 40), T(x, y, z0 - rec + 0.05), color, { uvScale: 0.62 });
  kit.add('door', ringG(r - 0.085, r, 0.03, 40), T(x, y, z0 - rec + 0.05), dim(color, 0.72), { uv: 'keep', uvScale: 0.62 });
  kit.add('gloss', cylG(0.085, 0.085, 0.016, 12).rotateX(Math.PI / 2), T(x, y, z0 - rec + 0.06), 0xb8923a);
  kit.add('gloss', sphG(0.058, 10, 8), T(x, y, z0 - rec + 0.125), 0xe6bd4c);
  for (const s of [-1, 1]) kit.add('dark', boxG(r * 0.6, 0.05, 0.016), T(x + r * 0.64, y + s * r * 0.5 - 0.025, z0 - rec + 0.088), 0x1a1a1c);
  kit.add(frame, ringG(r, r + fw, 0.09, 44), T(x, y, z0), fc, { uv: 'keep', uvScale: sc });
  if (frame !== 'wood') kit.add('stone', ringG(r + fw, r + fw + 0.05, 0.06, 44), T(x, y, z0), 0xd9d2c2, { uv: 'keep', uvScale: 1.2 });
  kit.add('stone', boxG(2 * r + 0.5, 0.1, 0.62), T(x, y - r - 0.1, z0 + 0.06), 0xd6d0c2, { uvScale: 1.2 });
}

/** 圆窗。style：'cross' 十字窗棂 | 'lattice' 井字 | 'plain'。 */
function windowR(kit, x, y, r, z0, { frame, style = 'cross', wallCol = 0xdddddd, sill = true }) {
  const rec = 0.15;
  kit.add('paint', ringG(r, r + 0.02, rec, 28), T(x, y, z0 - rec), dim(wallCol, 0.6), { uv: 'keep' });
  kit.add('glass', discG(r, 28), T(x, y, z0 - 0.11));
  kit.add('paint', ringG(r - 0.045, r + 0.068, 0.055, 28), T(x, y, z0), frame, { uv: 'keep' });
  const bar = (off, vert) => {
    const l = 2 * Math.sqrt(Math.max(0.0001, r * r - off * off));
    if (vert) kit.add('paint', boxG(0.032, l, 0.03), T(x + off, y - l / 2, z0 - 0.085), frame);
    else kit.add('paint', boxG(l, 0.032, 0.03), T(x, y + off - 0.016, z0 - 0.085), frame);
  };
  if (style === 'cross') { bar(0, true); bar(0, false); }
  else if (style === 'lattice') for (const o of [-r * 0.36, r * 0.36]) { bar(o, true); bar(o, false); }
  if (sill) kit.add('wood', boxG(2 * r * 0.95, 0.045, 0.15), T(x, y - r - 0.115, z0 + 0.075), WOOD.mid, { uvScale: 0.5 });
}

/** 立面的壳：草皮屋顶（筒）+ 木拱梁 + 开了洞的墙。 */
function shell(kit, { W, H, p, D, lip, wallKey, wallCol, holes, beam = WOOD.dark }) {
  const prof = archProfile(W, H, p, 36), outer = archProfile(W + 2 * lip, H + lip, p, 36), bt = 0.17;
  kit.add('turf', archBandG(prof, outer, -D, 0.42, { front: false }), null);
  kit.add('paint', archBandG(prof, outer, 0.4, 0.42, { outside: false, inside: false }), null, 0x2f3a1e);   // 草皮檐的断面：深色的土和草根
  kit.add('wood', archBandG(archProfile(W - 2 * bt, H - bt, p, 36), prof, 0, 0.3, { outside: false }), null, beam, { uvScale: 0.5 });
  kit.add(wallKey, archFaceG(prof, holes), null, wallCol, { uvScale: wallKey === 'paint' ? 1.6 : wallKey === 'brick' ? 0.9 : 1.2 });
}

function chimney(kit, x, z, gyL, r, { h = 1.3, kind = 'brick' } = {}) {
  const y = gyL(x, z) - 0.5, yaw = (r() - 0.5) * 0.5, w = 0.5 + r() * 0.1;
  kit.add(kind, boxG(w, h + 0.5, w), T(x, y, z, yaw), 0xffffff, { uvScale: kind === 'brick' ? 0.9 : 1.2 });
  kit.add('stone', boxG(w + 0.14, 0.08, w + 0.14), T(x, y + h + 0.5, z, yaw), 0xd8d2c4, { uvScale: 1.2 });
  const n = r() > 0.6 ? 2 : 1;
  for (let i = 0; i < n; i++) kit.add('paint', cylG(0.085, 0.115, 0.28 + r() * 0.1, 9), T(x + (n === 2 ? (i - 0.5) * 0.24 : 0), y + h + 0.58, z), 0xb0603a);
  return [x+(n===2?.12:0),y+h+.87,z];
}

function flagstones(kit, pts, gyL, r, { w = 0.44 } = {}) {
  for (const [x, z] of pts) kit.add('paint', rockG((r() * 9) | 0, 0.3, 0.05), T(x, gyL(x, z) + 0.005, z, r() * 6, 0, 0, [w * (0.85 + r() * 0.4), 0.07, w * (0.7 + r() * 0.35)]), dim(0x9a968c, 0.8 + r() * 0.35), { uvScale: 0.6 });
}

// ------------------------------------------------------------------ 袋底洞
function bagEnd(kit, h, land, out, r, toW, gyL) {
  const W = h.W, H = h.H, p = 2.7, D = h.depth, lip = 0.34;
  const wallCol = 0xb6996d, porchCol = 0xe7d4a3, frameY = 0xb49650, frameG = 0x3f6b3f, green = 0x45b478;
  const wins = [{ x: 3.85, y: 1.46, r: 0.63, style: 'lattice' }, { x: 6.24, y: 1.38, r: 0.54, style: 'cross' }, { x: -6.85, y: 1.3, r: 0.45, style: 'cross' }];
  shell(kit, { W, H, p, D, lip, wallKey: 'paint', wallCol, holes: wins });
  for (const w of wins) windowR(kit, w.x, w.y, w.r, 0, { frame: frameY, style: w.style, wallCol });
  for (const x of [-7.7, -5.65, -3.75, -2.5, 2.5, 4.98, 7.35]) kit.add('wood', boxG(0.15, Math.max(0.3, archY(W, H, p, x) - 0.15), 0.09), T(x, 0, 0.045), WOOD.dark, { uvScale: 0.5 });
  for (const [a, b] of [[-8.4, -2.5], [2.5, 8.4]]) kit.add('stone', boxG(b - a, 0.34, 0.1), T((a + b) / 2, 0, 0.05), 0xdcd6c8, { uvScale: 1.2 });
  // 门廊：比主立面凸出来一截的圆拱，门在里面
  const PW = 4.3, PH = 2.9, pp = 2.1, pz = 0.85, plip = 0.28, pprof = archProfile(PW, PH, pp, 30);
  kit.add('turf', archBandG(pprof, archProfile(PW + 2 * plip, PH + plip, pp, 30), 0, pz + 0.38, { front: false }), null);
  kit.add('paint', archBandG(pprof, archProfile(PW + 2 * plip, PH + plip, pp, 30), pz + 0.36, pz + 0.38, { outside: false, inside: false }), null, 0x2f3a1e);
  kit.add('wood', archBandG(archProfile(PW - 0.36, PH - 0.18, pp, 30), pprof, pz, pz + 0.27, { outside: false }), null, WOOD.dark, { uvScale: 0.5 });
  const dr = 0.88, dy = 1.0, pw = [{ x: -1.42, y: 1.28, r: 0.2 }, { x: 1.42, y: 1.28, r: 0.2 }];
  kit.add('paint', archFaceG(pprof, [{ x: 0, y: dy, r: dr }, ...pw]), T(0, 0, pz), porchCol, { uvScale: 1.6 });
  door(kit, 0, dy, dr, pz, { color: green, frame: 'brick', fw: 0.24 });
  for (const w of pw) windowR(kit, w.x, w.y, w.r, pz, { frame: frameG, style: 'cross', wallCol: porchCol, sill: false });
  for (const s of [-1, 1]) kit.add('wood', boxG(0.13, archY(PW, PH, pp, s * 1.86) - 0.1, 0.1), T(s * 1.86, 0, pz + 0.05), WOOD.dark, { uvScale: 0.5 });
  lantern(kit, 0, PH - 0.66, pz + 0.16);
  // 左边的格子窗（方的，凸出墙面）
  kit.push(T(-4.72, 0.66, 0));
  kit.add('paint', boxG(1.46, 1.04, 0.2), T(0, 0, 0.1), frameY);
  kit.add('glass', boxG(1.26, 0.84, 0.02), T(0, 0.1, 0.2));
  for (let i = 1; i < 5; i++) kit.add('paint', boxG(0.028, 0.84, 0.02), T(-0.63 + i * 0.252, 0.1, 0.215), frameY);
  for (let j = 1; j < 3; j++) kit.add('paint', boxG(1.26, 0.028, 0.02), T(0, 0.1 + j * 0.28, 0.215), frameY);
  kit.add('wood', boxG(1.66, 0.05, 0.34), T(0, 1.04, 0.14, 0, 0.22), WOOD.dark, { uvScale: 0.5 });
  kit.add('wood', boxG(1.56, 0.05, 0.28), T(0, -0.05, 0.14), WOOD.mid, { uvScale: 0.5 });
  kit.pop();
  bench(kit, T(-3.12, 0, 0.42), { l: 1.15 });
  // 门前的石板、通到院门的踏脚石、下到小路的石阶
  const flags = []; for (let i = 0; i < 9; i++) flags.push([(r() - 0.5) * 2.2, pz + 0.75 + r() * 1.0]);
  const gx = h.gate, gz = h.front;
  flagstones(kit, flags, gyL, r);
  // 拾级而上，外弧砌一圈挡土石。每级台阶的顶面都水平。
  const steps = 17;
  for (let i=0;i<=steps;i++) {
    const t=i/steps, z=2.22+6.1*t;
    const x=gx*t*t*(3-2*t), y=gyL(x,z-.18)+.085;
    const ang=-Math.atan(6*gx*t*(1-t)/6.1);
    kit.add('paint',rockG(30+i,.14,.025),T(x,y-.173,z,ang,0,0,[1.49+r()*.12,.36,.55]),dim(0xa39986,.85+r()*.3));
    for(const side of [-1,1]){
      const bx=x+side*.86, by=gyL(bx,z);
      kit.add('paint',rockG(i+7,.46,.1), T(bx,by+.06,z,ang,0,0,[.36,.4+r()*.16,.48]),0x776f5e);
    }
  }
  // 矮墙后的花园，院门在路边。
  picketFence(kit, [-8.3,gz],[gx-.65,gz],gyL,r,{h:.69,color:WOOD.mid});
  picketFence(kit,[gx+.65,gz],[8.5,gz],gyL,r,{h:.69,color:WOOD.mid});
  for(const x of [-8.3,8.5]) picketFence(kit,[x,gz],[x,1.2],gyL,r);
  gate(kit, T(gx, gyL(gx, gz), gz), { w:1.13, h:.91, color: WOOD.grey, sign: true });
  mailbox(kit, gx + 1.25, gyL(gx + 1.25, gz), gz, 0, 0x833c2d);
  // 盆花
  for (const [x, z, s] of [[1.25, pz + 0.5, 1.1], [-1.3, pz + 0.45, 1.0], [1.75, pz + 0.3, 0.8], [2.9, 0.5, 1.0], [-2.25, 0.4, 0.9], [4.6, 0.45, 1.1]]) {
    const top = pot(kit, x, 0, z, s); out.flowers.push({ p: toW(x, top, z), r: 0.13 * s, n: 9, col: FLOWERS[(r() * FLOWERS.length) | 0], h: 0.16, leaf: 0.5 });
  }
  // 墙根的花坛、院子里的花和菜
  for (let x = -7.1; x <= 7.2; x += 0.62) {
    if (Math.abs(x) < 2.75 || (x > -3.9 && x < -2.4)) continue;
    out.flowers.push({ p: toW(x + (r() - 0.5) * 0.2, gyL(x, 0.55), 0.5 + r() * 0.2), r: 0.34, n: 9, col: FLOWERS[(r() * FLOWERS.length) | 0], h: 0.3 + r() * 0.3, leaf: 1 });
  }
  for (let i = 0; i < 46; i++) {
    const x = -7.6 + r() * 15.6, z = 2.2 + r() * 3.5;
    if (Math.abs(x - (gx * (z - 2.2) / 6.1)) < 0.8) continue;
    out.flowers.push({ p: toW(x, gyL(x, z), z), r: 0.3 + r() * 0.25, n: 7, col: FLOWERS[(r() * FLOWERS.length) | 0], h: 0.25 + r() * 0.4, leaf: 1 });
  }
  out.hedges.push({ pts: [toW(-8.1, 0, gz - 0.42), toW(-3.2, 0, gz - 0.42)], h: 0.5 }, { pts: [toW(gx + 1.6, 0, gz - 0.42), toW(8.3, 0, gz - 0.42)], h: 0.5 });
  for (const [x, z, s] of [[-8.9, 1.6, 1.1], [9.1, 2.2, 1.2], [6.2, 4.7, 0.8], [-5.2, 4.9, 0.7], [7.6, 0.9, 0.75], [-7.7, 0.8, 0.7]]) out.bushes.push({ p: toW(x, gyL(x, z), z), r: s });
  for (let i=0;i<105;i++) {
    const z=2.1+r()*5.94, x=-8.4+r()*16.6;
    const t=(z-2.1)/6.35;
    if(Math.abs(x-gx*t*t*(3-2*t))<1.15) continue;
    const p=toW(x,gyL(x,z),z);
    if(i%4===0) out.bushes.push({p,r:.45+r()*.75});
    out.flowers.push({p,r:.42+r()*.28,n:12,col:[0xffcf59,0xfff6db,0xe98a94,0xc99adb,0xfff1c1][i%5],h:.4+r()*.54,leaf:.85});
  }
  for (let i=0;i<36;i++) {
    const x=-7.8+i*.45;
    if(Math.abs(x)<1.7 || Math.abs(x+4.65)<.72) continue;
    out.bushes.push({p:toW(x,0,.45+r()*.48),r:.52+r()*.38});
  }
  for(const x of [-4.72,3.85,6.24]) {
    kit.add('wood',boxG(1.32,.2,.28),T(x,.48,.22),WOOD.light);
    for(const d of [-.48,.48]) kit.add('dark',boxG(.046,.26,.33),T(x+d,.44,.22),0x43301e);
    for(let i=-2;i<=2;i++) out.flowers.push({p:toW(x+i*.252,.666,.35), r:.185,n:16,
      col:i%2 ? 0xefc35b : 0xc65033,h:.16,leaf:1});
  }
  // 烟囱、山顶的橡树
  out.flues.push(toW(...chimney(kit, 7.3, -2.9, gyL, r, { h: 1.55, kind: 'brick' }))); chimney(kit, -3.6, -5.4, gyL, r, { h: 1.1, kind: 'stone' });
  const oak = toW(6.2, 0, -9.5); out.trees.push({ kind: 'oak', x: oak[0], z: oak[2], h: 10.5, spread: 18, seed: 4, trunk: 0.22, dens: 1.25 });
  roofGrass(out, toW, land, r, { W, H, p, lip, z0: -D, z1: 0.4 });
  roofGrass(out, toW, land, r, { W: PW, H: PH, p: pp, lip: plip, z0: 0.3, z1: pz + 0.36 });
  // 爬藤：左边小圆窗外、门廊右边、右端；门廊的拱面上也爬一点。另一套随机数，原有的布置不动
  const r2 = rng(4411);
  ivy(out, toW, h, r2, { W, H, p, lip, avoid: wins, rects: [[-PW / 2 - 0.25, PW / 2 + 0.25, 0, 3.4], [-5.5, -3.95, 0.55, 1.8], [-3.75, -2.5, 0, 0.9]], starts: [-8.15,-7.85,-7.65,-7.35,-6.45,-5.9,-5.78,-3.9,-2.65,2.55,2.7,2.95,4.86,5.14,5.38,6.9,7.12,7.5,8.2], len: 48 });
  ivy(out, toW, h, r2, { W: PW, H: PH, p: pp, lip: plip, zWall: pz, avoid: [{ x: 0, y: dy, r: dr + 0.3 }, ...pw], starts: [-1.8, -1.6, 1.65, 1.85], len: 30 });
  // 檐口垂下的常春藤，打散木梁的硬边。门洞正上方的藤更短。
  for(let i=0;i<380;i++) {
    const x=(r2()-.5)*(W-.21), central=Math.abs(x)<PW/2;
    const z=(central?pz:0)+.46;
    const y=central ? archY(PW,PH,pp,x)+plip : archY(W,H,p,x)+lip;
    const len=(central?.33:.71)*(.7+.3*Math.cos(x*5.3))*(.6+r2());
    for(let a=0;a<len;a+=.062) {
      const w=toW(x+.12*Math.cos(a*6+x*4),y-a,z+r2()*.075);
      out.ivy.push(...w,h.fx,.23,h.fz,.31+r2()*.19,.8+r2()*.6);
    }
  }
  for (const [x, z, k] of [[-6.4, 2.6, 'flower'], [-2.2, 3.2, 'flower'], [5.3, 2.7, 'flower'], [7.4, 3.6, 'flower'], [-10.3, 3.2, 'tall'], [9.4, 4.4, 'tall']]) out.garden.push({ p: toW(x, gyL(x, z), z), k, s: 0.8 + r2() * 0.4 });
}

/** 屋顶上长的草：在筒面上撒点，被山坡盖住的不要；檐口再密密地长一排垂下来的。 */
function roofGrass(out, toW, land, r, { W, H, p, lip, z0, z1 }) {
  const n = Math.round((W + 1) * (z1 - z0 + 0.3) * 30);
  for (let i = 0; i < n; i++) {
    const u = (r() - 0.5) * (W + 2 * lip - 0.08), z = z0 + r() * (z1 - z0), y = archY(W + 2 * lip, H + lip, p, u);
    if (y < H * 0.3 && r() > 0.35) continue;
    const w = toW(u, y - 0.04, z); if (land.groundY(w[0], w[2]) > w[1] + 0.02) continue;
    out.roofGrass.push(w[0], w[1], w[2], 0.6 + r() * 1.0);
  }
  for (let i = 0; i < W * 64; i++) {
    const u = (r() - 0.5) * (W + 2 * lip - 0.05), y = archY(W + 2 * lip, H + lip, p, u); if (y < 0.5) continue;
    const w = toW(u, y - 0.07, z1 - 0.02 - r() * 0.14); out.roofGrass.push(w[0], w[1], w[2], 1.0 + r() * 1.4);
  }
}

/**
 * 爬藤（常春藤、爬山虎）：从墙脚往上爬，随机摆动、偶尔分叉，绕开门窗；爬到拱顶后翻上草皮檐、在屋顶上再爬一小段。
 * 做法参考 Thomas Luft 的 Ivy Generator（主方向 + 随机分量 + 贴着表面），在这里墙面是解析的拱形平面，直接按立面坐标走。
 * 叶子贴着墙面（法线 = 立面朝外的方向，加一点扰动），记在 out.ivy：每片 8 个数 x y z nx ny nz 大小 明暗；藤记在 out.ivyStems（折线）。
 * o：{ W, H, p, lip 立面的拱，zWall 墙面在立面坐标里的 z，avoid 圆洞 [{x,y,r}]，rects 矩形 [x0,x1,y0,y1]，starts 起点的 x，len 每条藤的步数 }
 */
function ivy(out, toW, h, r, o) {
  const { W, H, p, lip, zWall = 0, avoid = [], rects = [], starts = [], len = 34 } = o, STEP = 0.12;
  const blocked = (x, y) => avoid.some((a) => Math.hypot(x - a.x, y - a.y) < a.r + 0.05) || rects.some((q) => x > q[0] && x < q[1] && y > q[2] && y < q[3]);
  const leaf = (x, y, z, roof, tone) => {
    const w = toW(x, y, z), j = 0.35;
    let nx = h.fx * (roof ? 0.35 : 1) + (r() - 0.5) * j, ny = (roof ? 0.9 : 0.1) + (r() - 0.5) * j, nz = h.fz * (roof ? 0.35 : 1) + (r() - 0.5) * j; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    out.ivy.push(w[0], w[1], w[2], nx, ny, nz, 0.22 + r() * 0.16, tone * (0.8 + 0.4 * r()));
  };
  for (const sx of starts) {
    const tips = [{ x: sx, y: 0.02, a: Math.PI / 2 + (r() - 0.5) * 0.6, life: len * (0.7 + 0.6 * r()) }], tone = 0.85 + 0.3 * r(); let budget = len * 4;
    while (tips.length && budget > 0) {
      const t = tips.pop(), stem = [toW(t.x, t.y, zWall + 0.025)];
      for (let s = 0; s < t.life && budget > 0; s++) {
        t.a += (r() - 0.5) * 0.8 + (Math.PI / 2 - t.a) * 0.18;   // 摆动，但总体往上
        const nx = t.x + Math.cos(t.a) * STEP, ny = t.y + Math.sin(t.a) * STEP;
        if (Math.abs(nx) > W / 2 - 0.12 || ny < 0) break;
        const top = archY(W, H, p, nx), roof = ny > top - 0.04;
        if (roof && ny > archY(W + 2 * lip, H + lip, p, nx) + 0.35) break;
        if (!roof && blocked(nx, ny)) { t.a += (r() > 0.5 ? 1 : -1) * 1.3; continue; }
        const z = zWall + (roof ? 0.43 : 0.035);
        t.x = nx; t.y = ny; budget--;
        if (s % 2 === 0) stem.push(toW(nx, ny, z));
        const nl = 3 + (r() < 0.6 ? 1 : 0) + (ny < 1.2 ? 2 : 0);   // 下面叶子多一些
        for (let k = 0; k < nl; k++) { const lx = nx + (r() - 0.5) * 0.34, ly = ny + (r() - 0.5) * 0.26; if (!roof && blocked(lx, ly)) continue; leaf(lx, ly, z + 0.015 + r() * 0.07, roof, tone); }
        if (r() < 0.1 && tips.length < 6) tips.push({ x: nx, y: ny, a: t.a + (r() > 0.5 ? 1 : -1) * (0.7 + r() * 0.5), life: (t.life - s) * (0.5 + 0.5 * r()) });
      }
      if (stem.length > 2) out.ivyStems.push(stem);
    }
  }
}

// ------------------------------------------------------------------ 其余各户
function cottage(kit, h, land, out, r, toW, gyL) {
  const { W, H } = h, p = 2.15 + r() * 0.55, D = h.depth, lip = 0.3, pick = (a) => a[(r() * a.length) | 0];
  const k = r(), wallKey = k < 0.58 ? 'paint' : k < 0.8 ? 'brick' : 'stone', wallCol = wallKey === 'paint' ? pick(PLASTER) : 0xf2ece4;
  const doorCol = DOORS[(h.i * 3 + ((r() * 3) | 0)) % DOORS.length], frameCol = pick(FRAMES), frame = pick(['brick', 'brick', 'stone', 'wood']);
  const dr = 0.62 + r() * 0.09, dx = (r() - 0.5) * W * 0.24, dy = dr + 0.1, fw = 0.2 + r() * 0.06;
  const wins = [], fits = (x, y, wr) => archY(W, H, p, Math.abs(x) + wr + 0.12) >= y + wr + 0.16;
  for (const s of [-1, 1]) {
    let wr = 0.3 + r() * 0.12, x = dx + s * (dr + fw + 0.3 + wr + r() * 0.45), y = Math.max(0.55 + wr, 1.0 + r() * 0.22);
    for (let t = 0; t < 4 && !fits(x, y, wr); t++) { wr *= 0.86; x = dx + s * (dr + fw + 0.22 + wr); y = Math.max(0.5 + wr, y - 0.08); }
    if (!fits(x, y, wr)) continue;
    wins.push({ x, y, r: wr, style: pick(['cross', 'cross', 'lattice', 'plain']) });
    const wr2 = 0.22 + r() * 0.08, x2 = x + s * (wr + 0.34 + wr2), y2 = 0.5 + wr2 + r() * 0.2;
    if (r() > 0.4 && fits(x2, y2, wr2)) wins.push({ x: x2, y: y2, r: wr2, style: 'cross' });
  }
  shell(kit, { W, H, p, D, lip, wallKey, wallCol, holes: [{ x: dx, y: dy, r: dr }, ...wins], beam: r() > 0.3 ? WOOD.dark : WOOD.mid });
  door(kit, dx, dy, dr, 0, { color: doorCol, frame, fw, tint: WOOD.dark });
  for (const w of wins) {
    windowR(kit, w.x, w.y, w.r, 0, { frame: frameCol, style: w.style, wallCol });
    if (r() > 0.55) { kit.add('wood', boxG(2 * w.r, 0.14, 0.18), T(w.x, w.y - w.r - 0.27, 0.11), WOOD.mid, { uvScale: 0.5 }); out.flowers.push({ p: toW(w.x, w.y - w.r - 0.12, 0.12), r: w.r * 0.85, n: 8, col: pick(FLOWERS), h: 0.14, leaf: 0.6, flat: true }); }
  }
  if (wallKey === 'paint') { const a = -W / 2 + 0.3, b = dx - dr - fw - 0.08, c = dx + dr + fw + 0.08, d = W / 2 - 0.3;
    if (b - a > 0.3) kit.add('stone', boxG(b - a, 0.3, 0.09), T((a + b) / 2, 0, 0.045), 0xdcd6c8, { uvScale: 1.2 });
    if (d - c > 0.3) kit.add('stone', boxG(d - c, 0.3, 0.09), T((c + d) / 2, 0, 0.045), 0xdcd6c8, { uvScale: 1.2 }); }
  if (r() > 0.5) lantern(kit, dx + (r() > 0.5 ? 1 : -1) * (dr + fw + 0.12), dy + dr * 0.55, 0.3);
  // 烟囱
  const flue = chimney(kit, (r() - 0.5) * W * 0.6, -1.6 - r() * (D - 2.2), gyL, r, { h: 0.9 + r() * 0.6, kind: r() > 0.45 ? 'brick' : 'stone' });
  if ([1,3,6,10,19,21].includes(h.i)) out.flues.push(toW(...flue));
  if (r() > 0.6) chimney(kit, (r() - 0.5) * W * 0.7, -D + 0.4 - r(), gyL, r, { h: 0.7 + r() * 0.4, kind: 'stone' });
  // 院子
  const fz = h.front + 0.1, x0 = -W / 2 - 0.5, x1 = W / 2 + 0.5, gx = h.gate, style = r();
  const fence = style < 0.5 ? picketFence : style < 0.78 ? wattleFence : null;
  if (fence) {
    fence(kit, [x0, fz], [gx - 0.6, fz], gyL, r); fence(kit, [gx + 0.6, fz], [x1, fz], gyL, r);
    if (r() > 0.35) fence(kit, [x0, fz], [x0, 0.9], gyL, r);
    if (r() > 0.35) fence(kit, [x1, fz], [x1, 0.9], gyL, r);
    gate(kit, T(gx, gyL(gx, fz), fz), { color: r() > 0.5 ? WOOD.pale : doorCol });
  }
  const flags = []; for (let i = 0; i < 4; i++) flags.push([dx + (r() - 0.5) * 1.3, 0.75 + r() * 0.5]);
  const nS = Math.round((fz - 1.4) / 0.52); for (let i = 0; i <= nS; i++) { const t = i / Math.max(1, nS); flags.push([dx + (gx - dx) * t + (r() - 0.5) * 0.1, 1.45 + (fz - 0.4 - 1.45) * t]); }
  flagstones(kit, flags, gyL, r, { w: 0.4 });
  for (let x = -W / 2 + 0.55; x <= W / 2 - 0.5; x += 0.6) {
    if (Math.abs(x - dx) < dr + fw + 0.35 || r() > 0.8) continue;
    out.flowers.push({ p: toW(x, gyL(x, 0.5), 0.45 + r() * 0.2), r: 0.3, n: 8, col: pick(FLOWERS), h: 0.25 + r() * 0.3, leaf: 1 });
  }
  for (let i = 0; i < 10; i++) { const x = x0 + 0.5 + r() * (x1 - x0 - 1), z = 1.6 + r() * (fz - 2.2); if (Math.abs(x - dx) < 0.9) continue; out.flowers.push({ p: toW(x, gyL(x, z), z), r: 0.28 + r() * 0.2, n: 6, col: pick(FLOWERS), h: 0.22 + r() * 0.3, leaf: 1 }); }
  for (const s of [-1, 1]) if (r() > 0.3) { const x = s * (W / 2 + 0.5 + r() * 0.5), z = 0.6 + r() * 0.8; out.bushes.push({ p: toW(x, gyL(x, z), z), r: 0.55 + r() * 0.45 }); }
  const side = r() > 0.5 ? 1 : -1, px = dx + side * (dr + fw + 0.75);
  if (r() > 0.45 && Math.abs(px) < W / 2 - 0.8) bench(kit, T(px, 0, 0.4), { l: 1.0 + r() * 0.3, color: r() > 0.5 ? WOOD.light : doorCol });
  for (let i = 0; i < 2 + ((r() * 3) | 0); i++) { const x = dx + (r() > 0.5 ? 1 : -1) * (dr + 0.25 + r() * 0.9), z = 0.5 + r() * 0.7, s = 0.8 + r() * 0.35, top = pot(kit, x, 0, z, s); out.flowers.push({ p: toW(x, top, z), r: 0.12 * s, n: 7, col: pick(FLOWERS), h: 0.15, leaf: 0.5 }); }
  if (r() > 0.62) barrel(kit, -side * (W / 2 - 0.7), 0, 0.5, r);
  if (r() > 0.68) firewood(kit, T(-side * (W / 2 - 1.3), 0, 0.12), r);
  if (r() > 0.75) wheelbarrow(kit, T(side * (W / 2 - 0.3), gyL(side * (W / 2 - 0.3), 2.2), 2.2, r() * 6), r);
  if (fence && r() > 0.45) mailbox(kit, gx + 0.95, gyL(gx + 0.95, fz + 0.25), fz + 0.25, (r() - 0.5) * 0.6, pick(DOORS));
  if (r() > 0.7) { const a = [x1 + 0.8, 0.8], b = [x1 + 0.8 + 2.4, 1.6 + r()]; clothesline(kit, a, b, gyL, r); }
  if (r() > 0.5) { const t = toW(side * (W / 2 + 2.6 + r() * 1.5), 0, 1.0 + r() * 2.5); out.trees.push({ kind: 'fruit', x: t[0], z: t[2], h: 3.6 + r() * 1.6, spread: 3.4 + r() * 1.2, seed: h.i * 5 + 1, blossom: r() > 0.6 }); }
  roofGrass(out, toW, land, r, { W, H, p, lip, z0: -D, z1: 0.4 });
  // 爬藤和院子里的灌木（另一套随机数，原有的布置不动）
  const r2 = rng(h.i * 17 + 99);
  if (r2() < 0.82) {
    const starts = [], n = 2 + ((r2() * 3) | 0);
    for (let i = 0; i < n; i++) { let x = 0; for (let t = 0; t < 8; t++) { x = (r2() - 0.5) * (W - 0.6); if (Math.abs(x - dx) > dr + fw + 0.2) break; } starts.push(x, x + (r2() - 0.5) * 0.4, x + (r2() - 0.5) * 0.6); }
    ivy(out, toW, h, r2, { W, H, p, lip, avoid: [{ x: dx, y: dy, r: dr + fw + 0.05 }, ...wins.map((w) => ({ x: w.x, y: w.y, r: w.r + 0.08 }))], starts, len: 30 + r2() * 26 });
  }
  for (let i = 0, m = 2 + ((r2() * 4) | 0); i < m; i++) {
    const x = x0 + 0.4 + r2() * (x1 - x0 - 0.8), z = 1.0 + r2() * Math.max(0.4, fz - 1.6), px = dx + (gx - dx) * Math.min(1, Math.max(0, (z - 1.45) / Math.max(0.5, fz - 1.85)));
    if (Math.abs(x - px) < 0.95 || (z < 1.7 && Math.abs(x - dx) < dr + fw + 0.6)) continue;
    out.garden.push({ p: toW(x, gyL(x, z), z), k: 'flower', s: 0.7 + r2() * 0.45 });
  }
  for (const sd of [-1, 1]) if (r2() < 0.6) { const x = sd * (W / 2 + 0.9 + r2() * 1.2), z = 0.3 + r2() * 1.6; out.garden.push({ p: toW(x, gyL(x, z), z), k: 'tall', s: 0.8 + r2() * 0.4 }); }
}

/**
 * 建全村的洞府。返回 { group, mats, flowers[], bushes[], hedges[], trees[], roofGrass[]（x y z 高度倍数，四个一组） }。
 */
export function buildHoles(land, env) {
  const kit = new Kit(), mats = makeMats(land, env), out = { flues: [], flowers: [], bushes: [], hedges: [], trees: [], roofGrass: [], ivy: [], ivyStems: [], garden: [] };
  for (const h of land.holes) {
    const r = rng(h.i * 13 + 5);
    const toW = (lx, ly, lz) => [h.x + h.rx * lx + h.fx * lz, h.level + ly, h.z + h.rz * lx + h.fz * lz];
    const gyL = (lx, lz) => land.groundY(h.x + h.rx * lx + h.fx * lz, h.z + h.rz * lx + h.fz * lz) - h.level;
    kit.push(T(h.x, h.level, h.z, h.face));
    (h.name === 'bagend' ? bagEnd : cottage)(kit, h, land, out, r, toW, gyL);
    kit.pop();
  }
  const group = kit.build(mats, { glass: { cast: false } });
  group.add(chimneySmoke(out.flues,land.uniforms.uTime));
  group.name = 'holes';
  return { group, mats, ...out };
}

// 炊烟：每股烟共用一个出发点，烟团上升、顺风飘散；年龄由时钟反算。
function chimneySmoke(flues,uTime) {
  const geo=new THREE.InstancedBufferGeometry(), quad=new THREE.PlaneGeometry(2,2);
  geo.setIndex(quad.index); geo.setAttribute('position',quad.attributes.position);
  const particles=[],r=rng(397);
  for(const p of flues) for(let i=0;i<42;i++) particles.push(...p,(i+r())/42);
  geo.instanceCount=particles.length/4;
  geo.setAttribute('source',new THREE.InstancedBufferAttribute(new Float32Array(particles),4));
  const mat=new THREE.ShaderMaterial({
    depthWrite:false,transparent:true,uniforms:{uTime},
    vertexShader:`
      attribute vec4 source;
      uniform float uTime;
      varying vec2 q;
      varying float density;
      void main(){
        float t=fract(uTime*.12+source.w);
        float a=source.x+.76*uTime+9.*t;
        vec3 p=source.xyz;
        p.y+=t*4.7;
        p.x+=t*(.61+.45*sin(a)+t*1.96);
        p.z+=t*(.57+.41*cos(a*1.18));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.xy+=position.xy*(.115+1.15*t)*(.9+.26*sin(a*2.1));
        gl_Position=projectionMatrix*eye;
        q=position.xy;
        density=.086*smoothstep(0.,.07,t)*pow(1.-t,2.);
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float density;
      void main(){
        gl_FragColor=vec4(.66,.65,.54,density*pow(max(0.,1.-dot(q,q)),2.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const smoke=new THREE.Mesh(geo,mat);
  smoke.frustumCulled=false;
  return smoke;
}
