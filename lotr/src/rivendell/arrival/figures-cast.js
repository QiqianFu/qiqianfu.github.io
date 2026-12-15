// 图二的一行人各是谁：每人的体型、衣着、轮廓上的特征（midFigure 的参数），和走路的样子（../parts/walk.js 的参数）。
// 设计依据是电影里各人的招牌轮廓：甘道夫的尖顶宽檐帽和长杖；索林的长发、毛皮披肩和腰间的剑；巴林分叉的白胡子；
// 德瓦林的光头和背上交叉的双斧；奇力背上的弓和箭袋；菲力肩后露出的双剑柄；诺力的三尖星形头发；欧力的锅盖头和围巾；
// 欧因的拐杖；格罗因的大红胡子和斧；比弗的猎矛和乱发；波弗两边翘起的护耳帽和鹤嘴锄；邦伯的大肚子、圈形的胡子和背上的锅。
// spec.sword：腰间挂的剑（figures.js 自己挂：剑鞘斜得比 people.js 的 hip 缓，走路时不像一根横着拖在身后的杆）。
// 导出 CAST：{ 名字: { spec, walk(rig) → { gait, stick, held, pose, looks } } }：
//   gait / stick 交给 makeWalk（步长、步频的倍数、起始步相位、抬脚、拄杖的落点…）；held 是手里拄着 / 扛着的东西；
//   pose 交给 walkPose（骨盆起伏、侧移、扭转、上身前倾、手臂摆幅、哪只手不摆而是搭在哪儿…）；
//   looks [[t0, t1, yaw, pitch]]：头在 t0–t1 秒之间转到这里（弧度，yaw 正 = 向左；走向画面左边时，右手边是山谷，所以看山谷是负的 yaw；pitch 正 = 低头）。
// 颜色是线性反照率，按布、皮、毛发的真实反照率给（灰袍约 0.3、深色布 0.08–0.15）；逆光下读得出颜色靠的是天光和轮廓光，不在这里压暗或提亮。
const C = {
  grey: [0.30, 0.30, 0.31], greyD: [0.19, 0.19, 0.205], blueD: [0.065, 0.085, 0.14], blueG: [0.11, 0.14, 0.16], brown: [0.24, 0.15, 0.085], brownD: [0.13, 0.09, 0.06],
  green: [0.13, 0.15, 0.085], red: [0.34, 0.075, 0.05], maroon: [0.20, 0.05, 0.055], purple: [0.18, 0.10, 0.17], ochre: [0.40, 0.26, 0.11], lilac: [0.30, 0.27, 0.34],
  leather: [0.18, 0.12, 0.075], fur: [0.20, 0.15, 0.10], white: [0.72, 0.70, 0.64], greyHair: [0.48, 0.46, 0.43], black: [0.055, 0.05, 0.045], blond: [0.58, 0.42, 0.18],
  ginger: [0.55, 0.22, 0.07], redHair: [0.42, 0.12, 0.05], dark: [0.085, 0.06, 0.045], hobbit: [0.32, 0.15, 0.055], coatHob: [0.26, 0.04, 0.035], trouHob: [0.42, 0.22, 0.06],
  greyBrown: [0.19, 0.17, 0.14], nut: [0.27, 0.14, 0.07], olive: [0.18, 0.16, 0.10],
};
// 远处、逆光、隔着一层暖色的空气：饱和度收一点（往同亮度的灰拉两成），亮度不动
for (const k of Object.keys(C)) { const c = C[k], g = 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2]; C[k] = c.map((v) => v + (g - v) * 0.46); }
const D = Math.PI / 180;
// —— 几种手的摆法（都是"腕的目标点"，跟着某根骨走）
const onHip = (rig, s) => ({ hand: [s * (rig.P.hips + 0.035), rig.hipY + 0.22 * rig.T, 0.03], space: 'pelvis', pole: [s, 0, -0.7], wrist: [0, 0.3, 0] });
const onBelt = (rig, s) => ({ hand: [s * rig.P.waist * 0.55, rig.hipY + 0.26 * rig.T, rig.P.waist * rig.P.depth + 0.05], space: 'pelvis', pole: [s, -0.1, -0.5] });
const behind = (rig, s) => ({ hand: [s * 0.035, rig.hipY + 0.16 * rig.T, -rig.P.hips * rig.P.depth - 0.06], space: 'pelvis', pole: [s, -0.2, -0.6] });
const toStrap = (rig, s) => ({ hand: [s * rig.P.sh * 0.72, rig.shY - 0.10 * rig.T, rig.P.chest * rig.P.depth + 0.06], space: 'chest', pole: [s, -0.6, 0.2] });
const onHilt = (rig, s) => ({ hand: [s * (rig.P.hips + 0.06), rig.hipY + 0.12 * rig.T, 0.10], space: 'pelvis', pole: [s, 0.1, -0.6], wrist: [0, 0.2, 0] });
// 拄着走的杖：杖尖落在根的前方、手那一侧（walk.js 的 stick），杆指向肩前一点（toward，胸的坐标），手握在离杖尖 grip 米处
const staff = (rig, hand, grip, { reach = 0.5, out = 0.30, fwd = 0.16 } = {}) => ({
  stick: { hand, reach, out, duty: 0.5, lift: 0.08 },
  held: { hand, grip, toward: [hand * (rig.P.sh + 0.10), rig.shY + 0.25, fwd], space: 'chest', pole: [hand * 0.8, -0.5, -0.4] },
});
// 扛在肩上的：杆底在身前腰的高度（人自身坐标），杆身斜靠到肩后
const shoulder = (rig, hand, grip) => ({ hand, grip, carry: { base: [hand * rig.P.sh * 0.55, rig.hipY + 0.10 * rig.T, 0.20], swing: 0.03 }, toward: [hand * rig.P.sh * 0.95, rig.shY + 0.35, -0.22], space: 'chest', pole: [hand * 0.9, -0.6, -0.2] });

export const CAST = {
  Gandalf: {
    spec: { kind: 'wizard', H: 1.90, hem: 0.52, flare: 0.09, hat: 'wizard', hair: 'long', beard: { len: 1.5, wide: 0.9 }, scarf: true, belt: false, cloak: { len: 0.91, wide: 1.35 },
      sword: { len: 1.0, side: 1 }, held: { kind: 'staff', len: 1.92 },
      col: { coat: C.grey, legs: C.greyD, boots: C.black, cloak: C.greyD, hair: C.greyHair, beard: C.greyHair, hat: [0.10, 0.10, 0.11], scarf: [0.42, 0.42, 0.44] } },
    walk: (rig) => ({ gait: { step: 1.0, lift: 0.06, toe: 4 }, ...staff(rig, 1, 1.30, { reach: 0.62, out: 0.30, fwd: 0.22 }),   // 杖在左手：靠镜头一侧，逆光里杖的剪影读得出来
      pose: { bob: 0.018, sway: 0.016, hipYaw: 4, hipRoll: 2.5, chestYaw: 3, lean: 5, swing: 0.18, cloth: 1.5, headDown: 0.05 },
      looks: [[1.6, 5.9, -0.78, -0.06], [6.2, 8.1, -0.38, 0.19], [9.6, 11.4, -0.2, 0.15]] }),
  },
  Thorin: {
    spec: { kind: 'dwarf', H: 1.40, prop: { limb: 1.35 }, hair: 'long', beard: { len: 0.32, wide: 1 }, fur: true, hem: 0.18, flare: 0.04, sword: { len: 0.9, side: 1 },
      col: { coat: C.blueD, legs: C.brownD, boots: C.black, hair: C.dark, beard: C.dark, fur: C.fur } },
    walk: (rig) => ({ gait: { step: 1.05, lift: 0.07 }, pose: { bob: 0.02, sway: 0.03, hipYaw: 5, lean: 4, armL: onHilt(rig, 1), swing: 0.34, headDown: 0.02 },
      looks: [[1.2, 5.6, -0.7, -0.05], [8.2, 10.4, -0.3, 0.1]] }),
  },
  Balin: {
    spec: { kind: 'dwarf', H: 1.32, hair: 'bald', beard: { len: 0.95, wide: 1.1, fork: 1 }, hem: 0.20, flare: 0.05, pack: { size: 0.10 },
      col: { coat: C.red, legs: C.brownD, boots: C.leather, hair: C.white, beard: C.white, pack: C.leather } },
    walk: (rig) => ({ gait: { step: 0.88, lift: 0.06, duty: 0.65 }, pose: { bob: 0.016, sway: 0.03, lean: 6, armL: behind(rig, 1), armR: behind(rig, -1), headDown: 0.18 },
      looks: [[2.6, 6.0, -0.5, -0.1], [9.0, 11.0, 0.3, 0.05]] }),
  },
  Dwalin: {
    spec: { kind: 'dwarf', H: 1.42, prop: { chest: 0.155, sh: 0.175 }, hair: 'bald', beard: { len: 0.55, wide: 1.1 }, fur: true, hem: 0.12,
      back: [{ kind: 'axe', len: 0.86, lean: 0.52, pivot: 0.42 }, { kind: 'axe', len: 0.86, lean: -0.52, pivot: 0.42, z: 0.03 }], held: { kind: 'hammer', len: 0.86 },
      col: { coat: C.green, legs: C.brownD, boots: C.black, hair: C.dark, beard: C.dark, fur: C.fur } },
    walk: (rig) => ({ gait: { step: 1.08, lift: 0.08, width: 1.25 }, held: shoulder(rig, -1, 0.16), pose: { bob: 0.026, sway: 0.045, hipYaw: 6, hipRoll: 5, chestYaw: 8, lean: 6, swing: 0.42, armOut: 0.2, headDown: 0.04 },
      looks: [[5.0, 8.0, 0.4, 0.0]] }),
  },
  Bilbo: {
    spec: { kind: 'hobbit', H: 1.045, bare: true, hair: 'short', hem: 0.10, pack: { size: 0.085, roll: true }, held: { kind: 'stick', len: 0.86 }, thick: 0.012,
      col: { coat: C.coatHob, legs: C.trouHob, boots: C.leather, hair: C.hobbit, pack: C.brown } },
    walk: (rig) => ({ gait: { step: 0.95, lift: 0.08, toe: 8, maxRate: 3.2 }, ...staff(rig, -1, 0.62, { reach: 0.32, out: 0.22, fwd: 0.16 }), pose: { bob: 0.024, sway: 0.022, lean: 2, swing: 0.36, headDown: 0.0 },
      looks: [[0.6, 3.6, -0.75, -0.2], [5.0, 7.2, 0.55, -0.1], [8.6, 11.2, -0.9, -0.15]] }),
  },
  Kili: {
    spec: { kind: 'dwarf', H: 1.38, prop: { chest: 0.12, waist: 0.108, hips: 0.118, limb: 1.25, head: 0.17 }, hair: 'long', beard: { len: 0.10, wide: 0.85 }, hem: 0.14, hood: 'down',
      back: [{ kind: 'bow', len: 1.02, lean: 0.38, x: -0.03, z: 0.02 }, { kind: 'quiver', len: 0.50, lean: -0.5, x: 0.07, pivot: 0.4 }],
      col: { coat: C.blueG, legs: C.brownD, boots: C.leather, hair: C.dark, beard: C.dark, cloak: C.blueD } },
    walk: (rig) => ({ gait: { step: 1.12, lift: 0.085 }, pose: { bob: 0.026, sway: 0.022, lean: 2, swing: 0.4, armR: toStrap(rig, -1), headDown: -0.02 },
      looks: [[0.8, 4.4, -0.95, -0.12], [7.4, 9.8, -0.6, -0.05]] }),
  },
  Fili: {
    spec: { kind: 'dwarf', H: 1.37, prop: { limb: 1.35 }, hair: 'long', beard: { len: 0.32, wide: 1, fork: 0.6 }, fur: true, hem: 0.15,
      back: [{ kind: 'sword', len: 0.82, lean: 0.46, pivot: 0.30 }, { kind: 'sword', len: 0.82, lean: -0.46, pivot: 0.30, z: 0.03 }],
      col: { coat: C.brown, legs: C.brownD, boots: C.black, hair: C.blond, beard: C.blond, fur: C.fur } },
    walk: (rig) => ({ gait: { step: 1.05 }, pose: { bob: 0.022, sway: 0.03, lean: 3, armL: onBelt(rig, 1), armR: onBelt(rig, -1), chestYaw: 4, headDown: 0.05 },
      looks: [[3.4, 7.0, -0.6, 0.0], [9.4, 11.6, 0.45, 0.05]] }),
  },
  Dori: {
    spec: { kind: 'dwarf', H: 1.33, hair: 'bun', beard: { len: 0.5, wide: 1 }, hem: 0.20, cloak: { len: 0.50 }, pack: { size: 0.15, roll: true },
      col: { coat: C.purple, legs: C.brownD, boots: C.leather, hair: C.greyHair, beard: C.greyHair, cloak: C.maroon, pack: C.brown } },
    walk: (rig) => ({ gait: { step: 0.92, duty: 0.64 }, pose: { bob: 0.018, sway: 0.032, lean: 7, swing: 0.26, armL: toStrap(rig, 1), headDown: 0.2 },
      looks: [[6.0, 8.6, -0.45, 0.05]] }),
  },
  Nori: {
    spec: { kind: 'dwarf', H: 1.30, hair: 'star', beard: { len: 0.5, wide: 1, fork: 0.8 }, hem: 0.13, pack: { size: 0.10 }, back: [{ kind: 'staff', len: 1.05, lean: 0.42, pivot: 0.4, opts: { knob: true } }],
      col: { coat: C.greyBrown, legs: C.brownD, boots: C.leather, hair: C.nut, beard: C.nut, pack: C.leather } },
    walk: (rig) => ({ gait: { step: 1.0, lift: 0.08 }, pose: { bob: 0.024, sway: 0.028, lean: 3, swing: 0.38, armL: onHip(rig, 1), headDown: 0.1 },
      looks: [[1.6, 3.4, 0.45, -0.1], [3.8, 6.4, -0.6, -0.1], [8.0, 10.4, -0.3, 0.25]] }),
  },
  Ori: {
    spec: { kind: 'dwarf', H: 1.28, prop: { chest: 0.125, limb: 1.3 }, hair: 'bowl', beard: { len: 0.08, wide: 0.9 }, hem: 0.17, scarf: true, pack: { size: 0.095 },
      col: { coat: C.lilac, legs: C.brownD, boots: C.leather, hair: C.nut, beard: C.nut, scarf: [0.30, 0.28, 0.32], pack: C.brown } },
    walk: (rig) => ({ gait: { step: 0.9, lift: 0.07, toe: 2, width: 0.85 }, pose: { bob: 0.02, sway: 0.018, lean: 1, swing: 0.3, armL: toStrap(rig, 1), headDown: 0.32 },
      looks: [[4.4, 7.8, -0.85, -0.2]] }),
  },
  Oin: {
    spec: { kind: 'dwarf', H: 1.30, hair: 'short', beard: { len: 0.6, wide: 1.2, fork: 0.5 }, hem: 0.20, pack: { size: 0.12, roll: true }, held: { kind: 'staff', len: 1.28 },
      col: { coat: C.nut, legs: C.brownD, boots: C.leather, hair: C.greyHair, beard: C.greyHair, pack: C.leather } },
    walk: (rig) => ({ gait: { step: 0.86, duty: 0.66 }, ...staff(rig, 1, 0.90, { reach: 0.42, out: 0.26, fwd: 0.2 }), pose: { bob: 0.016, sway: 0.035, lean: 9, swing: 0.2, headDown: 0.25 },
      looks: [[2.0, 4.6, -0.6, 0], [7.6, 9.4, 0.35, 0.1]] }),
  },
  Gloin: {
    spec: { kind: 'dwarf', H: 1.33, prop: { chest: 0.15, waist: 0.15 }, belly: 0.03, hair: 'long', beard: { len: 1.0, wide: 1.35 }, hem: 0.16,
      back: [{ kind: 'axe2', len: 0.80, lean: 0.5, pivot: 0.42 }, { kind: 'axe', len: 0.74, lean: -0.5, pivot: 0.42, z: 0.03 }],
      col: { coat: C.maroon, legs: C.brownD, boots: C.black, hair: C.redHair, beard: C.redHair } },
    walk: (rig) => ({ gait: { step: 1.0, width: 1.2 }, pose: { bob: 0.022, sway: 0.04, hipRoll: 4.5, lean: 3, swing: 0.36, armOut: 0.22, armL: onBelt(rig, 1), headDown: 0.06 },
      looks: [[2.4, 4.8, 0.4, 0], [6.8, 10.0, -0.75, 0.05]] }),
  },
  Bifur: {
    spec: { kind: 'dwarf', H: 1.32, hair: 'wild', seed: 5, beard: { len: 0.5, wide: 1, fork: 0.7 }, fur: true, hem: 0.13, pack: { size: 0.11 }, held: { kind: 'spear', len: 1.78 },
      col: { coat: C.olive, legs: C.brownD, boots: C.black, hair: [0.11, 0.10, 0.095], beard: C.dark, fur: C.fur, pack: C.leather } },
    walk: (rig) => ({ gait: { step: 1.0, lift: 0.08 }, ...staff(rig, -1, 0.95, { reach: 0.5, out: 0.30, fwd: 0.22 }), pose: { bob: 0.022, sway: 0.03, lean: 4, swing: 0.34, headDown: 0.08 },
      looks: [[3.0, 6.6, 0.35, -0.2]] }),
  },
  Bofur: {
    spec: { kind: 'dwarf', H: 1.34, hat: 'flaps', hair: 'long', beard: { len: 0.22, wide: 1 }, hem: 0.18, scarf: true, pack: { size: 0.10 }, back: [{ kind: 'mattock', len: 0.98, lean: -0.55, pivot: 0.45 }],
      col: { coat: C.ochre, legs: C.brownD, boots: C.leather, hair: C.dark, beard: C.dark, scarf: C.brown, hat: [0.22, 0.16, 0.10], pack: C.leather } },
    walk: (rig) => ({ gait: { step: 1.06, lift: 0.085, toe: 9 }, pose: { bob: 0.028, sway: 0.026, lean: 2, swing: 0.4, armL: toStrap(rig, 1), headDown: 0.0 },
      looks: [[1.0, 3.0, -0.4, -0.1], [5.2, 9.0, -0.9, -0.15]] }),
  },
  Bombur: {
    spec: { kind: 'dwarf', H: 1.30, prop: { chest: 0.17, waist: 0.20, hips: 0.19, depth: 0.95, limb: 1.6, sh: 0.17 }, belly: 0.09, hair: 'short', beard: { len: 0.75, wide: 1.2, loop: true }, hem: 0.14, flare: 0.05,
      pack: { size: 0.14, pot: 0.17, roll: true }, col: { coat: C.olive, legs: C.brownD, boots: C.leather, hair: C.ginger, beard: C.ginger, pack: C.brown } },
    walk: (rig) => ({ gait: { step: 0.8, width: 1.5, duty: 0.66, lift: 0.06, toe: 12 }, pose: { bob: 0.014, sway: 0.06, hipYaw: 3, hipRoll: 6, chestYaw: 3, lean: -2, swing: 0.22, armOut: 0.42, bend: 0.3, headDown: 0.1, crouch: 0.04 },
      looks: [[6.4, 9.0, -0.35, 0.05]] }),
  },
};
export { D };
