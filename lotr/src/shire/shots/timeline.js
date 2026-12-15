// 霍比屯成片的时间线（秒）。画面（shots/*.js、page.js）和配乐（src/shire/music/）都按这张表走；改这里要重听一遍配乐。
// 镜头照《护戒使者》里甘道夫赶着马车进霍比屯的那一段（参考截图与出处见 cvloop/refs/hobbiton/SOURCES.md）：
//   lane  0 – CUT1     跟在马车后面的低机位，马车沿土路往村里走远，镜头升起，越过路边的草坡露出整面山坡上的洞府（电影 1:52–1:58 那个升降镜头）
//   pan   CUT1 – CUT2  隔着袋底洞坡下的小路往北看：镜头从小丘西翼慢慢摇到袋底洞，同时略推近；马车从左下沿石墙上方的小路驶进画面（电影 4:36–4:54 的长摇镜头）
//   gate  CUT2 – END   袋底洞院门旁、"No admittance except on party business" 的牌子在右前景，马车驶到台阶下停稳（电影 5:00 的院门牌子）
// 镜头间硬切；END 后回到 0 重播（配乐在 END 前收住，接缝处无声或极轻）。
// 每个镜头有自己的场景时钟（world.update 用的 t）：scene = 成片时间 + CLOCK。马车的行进见 village.js：
//   场景 t ∈ [30, CYCLE) 马车从东南坡村口往村里走（每秒 1.9 米），t < 0 时正沿小丘西翼往袋底洞来，t = 6.5…8.5 减速、8.5 秒停在院门的台阶下。
export const CUT1 = 7.0, CUT2 = 18.0, END = 23.5;

export const SHOTS = [
  { name: 'lane', from: 0, to: CUT1, clock: 30.5 },    // 场景 30.5 – 37.5：马车刚出村口
  { name: 'pan', from: CUT1, to: CUT2, clock: -14 },   // 场景 −7 – 4：马车从小丘西翼过来，到袋底洞圆门下
  { name: 'gate', from: CUT2, to: END, clock: -14 }, // 场景 4 – 9.5：马车到台阶下，8.5 秒（成片 22.5）停稳
];

/**
 * 运镜和马车的关键时刻（成片秒）。配乐按这些对点。
 *   lane.rise      镜头开始升起（之前是贴地跟着马车）
 *   lane.crest     镜头越过路边的草坡，山坡上的洞府全露出来（升降最快的时候）
 *   lane.settle    升降收住
 *   pan.enter      马车从画面左下角进来（俯仰正往下压）
 *   pan.door       摇到袋底洞的圆门、俯仰也收住（之后只剩很慢的推和跟）
 *   pan.under      马车走到袋底洞圆门的正下方（画面中间）
 *   gate.halt      马车停稳
 */
export const BEATS = {
  start: 0,
  lane: { rise: 0.8, crest: 3.6, settle: 6.4 },
  cut1: CUT1,
  pan: { start: CUT1, enter: 12.0, door: 13.8, under: 17.6 },
  cut2: CUT2,
  gate: { start: CUT2, halt: 22.5 },
  end: END,
};

/** 成片时间 t（0 ≤ t < END）落在哪个镜头：{ shot, index, u（镜头内的秒）, scene（场景时钟） }。 */
export function shotAt(t) {
  t = ((t % END) + END) % END;
  let i = SHOTS.length - 1;
  while (i > 0 && t < SHOTS[i].from) i--;
  const s = SHOTS[i];
  return { shot: s, index: i, u: t - s.from, scene: t + s.clock };
}
