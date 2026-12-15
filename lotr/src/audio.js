// 镜头的声音：配乐 + 马蹄 + 风 + 站立时的蹄声与响鼻。全部用 Web Audio 现场合成：没有采样、没有音频文件、没有库、不联网。
//
// 结构
//   Engine      —— 建在任意 BaseAudioContext 上（实时用 AudioContext，校验用 OfflineAudioContext），两条路径共用全部合成代码。
//   buildScore  —— 按“镜头时间”（秒）写成的事件表，小节线由时间线推出来（见下）。实时播放时提前 LOOKAHEAD 秒排程；
//                  时间跳变（拖动、单步、循环）就作废已排的音，从新的 t 重新对齐，并补上此刻应当正在响的长音。
//   马蹄        —— 奔跑段由画面给的步态相位 phase 与步频 rate 驱动：腿 i 在 phase + legPhase[i] 越过整数时落地。
//                  勒马后的两下前蹄落地、站立时的每一步、甩头时的响鼻按骑手的动作计划（opts.plan()）排程。
//
// 配乐（原创）：D 小调 → B♭ 大调，4/4。一小节 = (HALT − CUT) / 3 = 3.5 s（一拍 0.875 s，约 69 BPM），
// 小节线从切镜头那一刻数起，所以切镜头（9）、镜头抬高（12.5）、主题进入（16）、高点（19.5 = 马扬蹄、城落定）、尾和弦（23）都在小节线上。
//   0–2     引子：D 持续低音渐入。
//   2–9     期待（两小节）：稀疏的 3+3+2 低弦脉动、“oh”合唱垫、远处的圆号呼唤、弱奏大号；7.25 起定音鼓滚奏推到切镜头。
//   9–12.5  切镜头：定音鼓 + 大鼓 + 低音铜管（大号、低音长号、长号）的重音；低弦八分音符推进，圆号动机。
//   12.5–16 随镜头抬高蓄势：B♭ → Gm，中提琴琶音、小提琴进入、圆号上行、大号下行；末拍定音鼓滚奏。
//   16–19.5 白城升起：主题由小号 + 小提琴齐奏（圆号低八度），E♭ → F，定音鼓滚奏与吊镲滚奏推向 19.5。
//   19.5–23 高点与延续：B♭ 全奏（大号最强）→ Gm → E♭。
//   ——（以上 0–23 是已定稿的部分，不要动；以下跨过 CUT2 = 25 的硬切，一直写到 SEQ.END = 32.7）——
//   23–26.5 B♭ 长音跨过切镜头（第 4 小节）：小号两拍后退出，长号、低音铜管三拍后退出，圆号、弦乐与合唱一直连到下一小节，
//           所以切点（25，第 2 拍后 0.25 s）上没有任何起音、也不收束；定音鼓在第 2 拍起极弱的滚奏，跨过切点渐强；
//           切点之后的第 4 个八分（25.31）低弦脉动按 3+3+2 重新起来，第 3 拍起大鼓用第 −1 小节那个把音乐带进第一次切镜头的弱起，
//           把音乐带进街道的奔跑。
//   26.5–30 街道奔跑（第 5 小节）：E♭ → F，3+3+2 低弦脉动、中提琴琶音、长号与合唱和弦；主题前半句由圆号（低八度）+
//           弱的小提琴重述，不用小号、不用镲，力度约为第 1 小节的水平，低于 19.5 的高点。
//   30–32.7 回到 B♭（第 6 小节，只写到第 3 拍）并收场：低弦脉动退回引子的稀疏形态（只剩 1、4 两个八分），
//           打击乐只在小节头一下，长号与低音铜管两拍后（31.75，正好是马穿过城门）退出，圆号落到 D4，
//           最后只剩小提琴、合唱、低音弦乐的长音。
//
// 两条包络（setControls 逐帧给）：
//   配乐包络 musicEnv —— 0–0.3 s 淡入；SEQ.END − 4 s（28.7，马刚掠过镜头、开始背向离去）起渐弱，到 SEQ.END 前 0.06 s 为 0。
//                         渐弱按分贝走（−32·u^1.8 dB，起点斜率为 0，没有拐角），最后 25% 再乘一条 smoothstep 压到真正的 0；
//                         配乐的混响回路在它之前，所以混响尾巴也一起收掉，循环回 0 时干净。
//   环境包络 ambEnv   —— 风、马蹄、站立蹄声、响鼻（以及它们自己的混响回路）；0–0.3 s 淡入，CUT2 处约 40 ms 切到 0（硬切）。
//   街道包络 streetEnv —— 街道音效（只有传了 streetPlan 才建）：CUT2 处 30 ms 淡入，SEQ.END − 0.7 起随画面淡到黑，END 前 0.06 s 为 0。
//
// 街道音效（全片 CUT2 – END；事件表由 src/street/sound-plan.js 从画面算出：每次落蹄 / 落脚的时刻、到镜头的距离、方位、城门遮挡）：
//   马蹄（主角）—— 铁掌踏石板：低频的重量 + 磕 + 很短的高频“脆” + 蹄铁的“叮”（三分音模态）+ 一点砂（见 _stoneHoof）。
//   士兵（6 人）—— 靴子踏石板（很轻）+ 盔甲：锁子甲按 PhISEM 的随机碰撞（三个窄带共振，每人不同）+ 偶尔的甲片 / 兵器“叮”（模态）。
//   少年（2 人）—— 只有更轻的脚步。
//   空间 —— 每个事件按距离 1/r、距离低通、声像；另有一条街道专用的短混响（石头夹道：RT60 ≈ 0.9 s、墙间来回的早期反射），
//           混响发送随距离衰减得比直达声慢，所以远处显得更闷、回声更多。旋钮都在 STREET 常量里。
//
// 可复现：所有随机都来自带种子的生成器。
import { T as T_DEFAULT, SEQ as SEQ_DEFAULT } from './timeline.js';
import { ride, LEG_PHASE, STRIDE } from './motion.js';

const LOOKAHEAD = 0.15;              // 配乐提前排程的秒数
const HOOF_AHEAD = 0.1;              // 马蹄提前排程的秒数
const RESYNC_TOL = 0.12;             // 画面时钟与音频时钟偏差超过它就重新对齐
const DEFAULT_LEG = LEG_PHASE.slice();
const FADE_LEN = 4.0;                // 配乐渐弱的长度（秒），在 SEQ.END 结束
const AMB_CUT = [-0.01, 0.03];       // 环境声在 CUT2 附近的硬切窗口（相对 CUT2，秒）
// 街道音效（只有传了 streetPlan 才建）。旋钮：
//   REF     距离多少米时距离增益为 1（直达声按 1/r，近处封顶 MAXG）；DMIN 各类的最小距离（防止近处爆大）
//   HOOF / BOOT / ARMOR  三层的总电平（马蹄是主角；盔甲“细听能听到”；靴子更低）
//   DRY / SEND  直达声与短混响的比例；SEND_EXP 混响发送随距离衰减得比直达声慢（远处显得回声多）
//   FC0 / FC_EXP  距离低通：fc = FC0·(REF/d)^FC_EXP；OCC_FC / OCC_G 穿过城门后再降多少
//   FADE  结尾随画面淡到黑：[SEQ.END − FADE, SEQ.END − 0.06] 里 smoothstep 到 0；IN 硬切时的淡入（秒）
const STREET = {
  REF: 6, MAXG: 1.8, DMIN: { hoof: 3.0, step: 9.0 },   // 人的最小距离取大：结尾士兵离镜头最近（马已远），不能因此盖过马蹄
  HOOF: 1.6, BOOT: 0.08, ARMOR: 0.6,
  DRY: 0.36, SEND: 0.16, SEND_EXP: 0.45,
  FC0: 14000, FC_EXP: 0.8, OCC_FC: 0.65, OCC_G: 0.55,
  FADE: 0.7, IN: 0.03,
  SHOE: [1720, 1850, 2010, 2140],    // 四只蹄铁的“叮”的基频（Hz），每只不同；分音按自由-自由梁 1 : 2.756 : 5.404
};

/** 全片的时间约定：opts.sequence 优先；没有就由第一个镜头的长度推出（默认等于 timeline.js 的 SEQ）。 */
function seqOf(T, sequence) {
  if (sequence && fin(sequence.CUT2) && fin(sequence.END)) return { ...SEQ_DEFAULT, ...sequence };
  return { CUT2: T.DURATION, STREET: SEQ_DEFAULT.STREET, END: T.DURATION + SEQ_DEFAULT.STREET };
}
/**
 * 配乐的渐弱增益（0–1）。响度近似按分贝感知，所以不用线性增益（线性增益一开始掉得太快、末尾拖很久）：在分贝上走 −32·u^1.8
 * （起点斜率为 0，听不出“开始拉推子”的拐角，越往后掉得越快），最后 25% 再乘一条 smoothstep 把剩下的约 −19 dB 压到真正的 0，
 * 不留一条拖着的尾巴。总谱在同一段里自己也在撤织体（约再低 5 dB），所以这条曲线比单独淡出一首曲子时取得浅。
 */
function musicFade(t, S) {
  const f1 = S.END - 0.06, f0 = Math.min(f1 - 0.5, S.END - FADE_LEN);
  if (t <= f0) return 1;
  if (t >= f1) return 0;
  const u = (t - f0) / (f1 - f0);
  return Math.pow(10, -32 * Math.pow(u, 1.8) / 20) * (1 - smoothstep(0.75, 1, u));
}

// ============================================================ 小工具
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(name) {
  if (typeof name === 'number') return name;
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  return 12 * (+m[3] + 1) + NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, k) => a + (b - a) * k;
const smoothstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const fin = (x) => typeof x === 'number' && Number.isFinite(x);

/** 名义上的骑行与镜头距离（离线渲染用；实时如果 state 缺字段也用它补）。步态取自 motion.js，镜头距离按 main.js 的运镜近似。 */
function nominal(t, T) {
  const r = ride(t);
  let camDist;
  if (t < T.CUT) camDist = 80;
  else {
    const x = clamp((t - T.RISE) / (T.FULL - T.RISE), 0, 1), p = x * x * x * (20 + x * (-45 + x * (36 - 10 * x)));
    camDist = Math.hypot(13 + 13 * p, 3.5 + 1.9 * p, 0.3 + 5.6 * p);
  }
  return { t, speed: r.v, phase: r.phase, rate: r.rate, gait: r.gait, camDist };
}

// ============================================================ 总谱（镜头时间，秒；小节线由时间线推出）
const SUSTAIN = new Set(['drone', 'lowpad', 'vln', 'choir', 'horn', 'tpt', 'tbn', 'btb', 'tuba']);
const SECTION_OF = {
  ost: 'str', drone: 'str', lowpad: 'str', vla: 'vla', vln: 'vln', choir: 'choir',
  horn: 'horn', tpt: 'tpt', tbn: 'tbn', btb: 'low', tuba: 'low', timp: 'perc', drum: 'perc', tom: 'perc', cym: 'cym', cymroll: 'cym',
};

function buildScore(T, S = seqOf(T)) {
  const E = [], rnd = mulberry32(20261112);
  const BAR = (T.HALT - T.CUT) / 3, BEAT = BAR / 4, E8 = BEAT / 2, END = S.END - 0.08;
  const at = (bar, beat = 0) => T.CUT + bar * BAR + beat * BEAT;       // 第 0 小节从切镜头开始；第 2 小节是主题；第 3 小节是高点
  const add = (t, ins, n, dur, vel, x = {}) => {
    if (t < -1e-6 || t >= END - 0.05) return;
    E.push({ t: Math.max(0, t), ins, n: midi(n), dur: Math.min(dur, END - t), vel, ...x });
  };
  const chord = (t, ins, notes, dur, vel, x = {}) => notes.forEach((n, i) => add(t, ins, n, dur, vel, { pan: notes.length > 1 ? mix(-0.3, 0.3, i / (notes.length - 1)) : 0, ...x }));
  const roll = (t0, t1, n, v0, v1, rate = 15) => {
    const k = Math.max(2, Math.round((t1 - t0) * rate));
    for (let j = 0; j < k; j++) {
      const u = j / (k - 1);
      add(t0 + (t1 - t0) * j / k + (rnd() - 0.5) * 0.008, 'timp', n, 0.5, mix(v0, v1, u * u) * (0.85 + 0.15 * rnd()), { roll: true });
    }
  };
  // 低音铜管：大号在下、低音长号高八度，一起撑住低音线
  const low = (t, n, dur, v, ve = v) => { add(t, 'tuba', n, dur, v, { velEnd: ve }); add(t, 'btb', midi(n) + 12, dur, v * 0.85, { velEnd: ve * 0.85 }); };
  const ACC = [1, 0.55, 0.62, 1, 0.55, 0.62, 1, 0.7];          // 3+3+2 重音
  const ostBar = (bar, roots, v, oct = true) => roots.forEach((n, p) => add(at(bar) + p * E8, 'ost', n, E8 * 0.75, v * ACC[p], { oct }));

  // ---------------- 引子与期待（第 −2、−1 小节，以及之前的空档）
  add(0, 'drone', 'D2', at(0) + 0.3, 0.5, { att: 2.5 });
  add(0, 'timp', 'D2', 2, 0.2);
  for (let p = 0; p < 8; p++) {
    if (p === 0 || p === 3 || p === 6) add(at(-2) + p * E8, 'ost', 'D2', E8 * 0.7, 0.24, { oct: false });
    const n = p === 6 ? 'A1' : p === 7 ? 'C2' : 'D2', acc = p === 0 || p === 3 || p === 6;
    if (acc || p === 7) add(at(-1) + p * E8, 'ost', n, E8 * 0.7, acc ? 0.32 : 0.22, { oct: true });
  }
  chord(at(-2), 'choir', ['D3', 'F3', 'A3'], BAR + 0.1, 0.22, { velEnd: 0.28 });
  chord(at(-1), 'choir', ['D3', 'F3', 'Bb3'], BAR + 0.1, 0.28, { velEnd: 0.34 });
  low(at(-1), 'D2', BAR, 0.3, 0.4);
  add(at(-2), 'timp', 'D2', 2, 0.25); add(at(-1), 'timp', 'D2', 2, 0.3);
  roll(at(-1, 2), at(0), 'A1', 0.1, 0.6);
  [[-2, 0, 0.2], [-2, 2, 0.15], [-1, 0, 0.25], [-1, 2, 0.22], [-1, 3, 0.27], [-1, 3.5, 0.32]].forEach(([b, x, v]) => add(at(b, x), 'drum', 0, 1.5, v));
  add(at(-1), 'horn', 'A3', BEAT * 1.45, 0.28); add(at(-1, 1.5), 'horn', 'D4', BEAT * 0.48, 0.3); add(at(-1, 2), 'horn', 'E4', BEAT * 1.9, 0.33, { velEnd: 0.25 });

  // ---------------- 第 0 小节：切镜头（Dm）
  low(at(0), 'D2', BEAT * 2, 0.92, 0.5); low(at(0, 2), 'D2', BEAT, 0.55); low(at(0, 3), 'C2', BEAT, 0.6);
  chord(at(0), 'tbn', ['D3', 'F3', 'A3'], BEAT, 0.62, { velEnd: 0.3 });
  add(at(0), 'timp', 'D2', 2, 0.82); add(at(0, 2), 'timp', 'A1', 2, 0.5);
  add(at(0), 'drum', 0, 1.5, 0.85); add(at(0) + 3 * E8, 'drum', 0, 1.5, 0.38); add(at(0) + 6 * E8, 'drum', 0, 1.5, 0.42);
  add(at(0), 'cym', 0, 2.2, 0.28);
  ostBar(0, ['D2', 'D2', 'D2', 'D2', 'D2', 'D2', 'D2', 'C2'], 0.56);
  chord(at(0), 'choir', ['D3', 'F3', 'A3'], BAR + 0.08, 0.32, { velEnd: 0.36 });
  const hornLine = [[0, 0, 'A3', 2, 0.5], [0, 2, 'D4', 1, 0.52], [0, 3, 'E4', 1, 0.55], [1, 0, 'F4', 2, 0.6], [1, 2, 'G4', 1, 0.64], [1, 3, 'Bb4', 1, 0.68]];
  for (const [b, x, n, d, v] of hornLine) {
    add(at(b, x), 'horn', n, BEAT * d * 0.97, v, { pan: -0.15 });
    add(at(b, x), 'horn', midi(n) - 12, BEAT * d * 0.97, v * 0.68, { pan: -0.4 });
  }

  // ---------------- 第 1 小节：随镜头抬高蓄势（B♭ → Gm）
  ostBar(1, ['Bb1', 'Bb1', 'Bb1', 'Bb1', 'G1', 'G1', 'G1', 'F2'], 0.64);
  ['F3', 'Bb3', 'D4', 'Bb3', 'G3', 'Bb3', 'D4', 'Bb3'].forEach((n, p) => add(at(1) + p * E8, 'vla', n, E8 * 0.6, (0.34 + 0.015 * p) * (p % 4 === 0 ? 1.15 : 0.9)));
  low(at(1), 'Bb1', BEAT * 2, 0.7, 0.66); low(at(1, 2), 'G1', BEAT * 2, 0.74, 0.8);
  chord(at(1), 'tbn', ['D3', 'F3', 'Bb3'], BEAT * 2.02, 0.45); chord(at(1, 2), 'tbn', ['D3', 'G3', 'Bb3'], BEAT * 2, 0.5, { velEnd: 0.6 });
  add(at(1), 'vln', 'Bb4', BEAT * 2.02, 0.3, { velEnd: 0.38 }); add(at(1, 2), 'vln', 'D5', BEAT * 2, 0.38, { velEnd: 0.5 });
  add(at(1), 'vln', 'F4', BEAT * 2.02, 0.26, { velEnd: 0.32, pan: -0.3 }); add(at(1, 2), 'vln', 'G4', BEAT * 2, 0.32, { velEnd: 0.42, pan: -0.3 });
  chord(at(1), 'choir', ['D3', 'F3', 'Bb3'], BEAT * 2.05, 0.38); chord(at(1, 2), 'choir', ['D3', 'G3', 'Bb3'], BEAT * 2, 0.42, { velEnd: 0.48 });
  add(at(1), 'timp', 'Bb1', 2, 0.65); add(at(1, 2), 'timp', 'G2', 2, 0.62);
  roll(at(1, 3), at(2), 'Bb1', 0.3, 0.8);
  add(at(1), 'drum', 0, 1.5, 0.5); add(at(1) + 3 * E8, 'drum', 0, 1.5, 0.4); add(at(1) + 6 * E8, 'drum', 0, 1.5, 0.45);
  [2, 5, 7].forEach((p) => add(at(1) + p * E8, 'tom', 0, 0.5, 0.3));

  // ---------------- 第 2 小节：白城升起，主题进入（E♭ → F）
  ostBar(2, ['Eb2', 'Eb2', 'Eb2', 'Eb2', 'F2', 'F2', 'F2', 'F2'], 0.74);
  low(at(2), 'Eb2', BEAT * 2.02, 0.84, 0.86); low(at(2, 2), 'F1', BEAT * 2, 0.88, 1.0);
  chord(at(2), 'tbn', ['Eb3', 'G3', 'Bb3'], BEAT * 2.02, 0.68); chord(at(2, 2), 'tbn', ['F3', 'A3', 'C4'], BEAT * 2, 0.74, { velEnd: 0.9 });
  chord(at(2), 'choir', ['Eb3', 'G3', 'Bb3'], BEAT * 2.05, 0.5); chord(at(2, 2), 'choir', ['F3', 'A3', 'C4'], BEAT * 2, 0.55, { velEnd: 0.65 });
  add(at(2), 'vln', 'G4', BEAT * 2.02, 0.48, { pan: -0.3 }); add(at(2), 'vln', 'Bb4', BEAT * 2.02, 0.48, { pan: -0.15 });
  add(at(2, 2), 'vln', 'A4', BEAT * 2, 0.52, { velEnd: 0.62, pan: -0.3 }); add(at(2, 2), 'vln', 'C5', BEAT * 2, 0.52, { velEnd: 0.62, pan: -0.15 });
  add(at(2), 'timp', 'Eb2', 2, 0.8); add(at(2, 2), 'timp', 'F2', 2, 0.8);
  roll(at(2, 2.75), at(3), 'F2', 0.35, 1.0, 17);
  add(at(2, 2.75), 'cymroll', 0, at(3) - at(2, 2.75), 0.45);
  add(at(2), 'drum', 0, 1.5, 0.68); add(at(2) + 3 * E8, 'drum', 0, 1.5, 0.5); add(at(2) + 6 * E8, 'drum', 0, 1.5, 0.6);
  [2, 5, 7].forEach((p) => add(at(2) + p * E8, 'tom', 0, 0.5, 0.42)); add(at(2, 3.5), 'tom', 0, 0.5, 0.5); add(at(2, 3.75), 'tom', 0, 0.5, 0.56);

  // ---------------- 第 3 小节：高点（B♭）→ Gm → E♭
  ostBar(3, ['Bb1', 'Bb1', 'Bb1', 'Bb1', 'G1', 'G1', 'Eb2', 'Eb2'], 0.74);
  low(at(3), 'Bb1', BEAT * 2.02, 1.0, 0.92); low(at(3, 2), 'G1', BEAT * 1.02, 0.86); low(at(3, 3), 'Eb2', BEAT, 0.8);
  add(at(3), 'lowpad', 'Bb1', BEAT * 2.02, 0.8); add(at(3, 2), 'lowpad', 'G1', BEAT * 1.02, 0.7); add(at(3, 3), 'lowpad', 'Eb2', BEAT, 0.65);
  chord(at(3), 'tbn', ['D3', 'F3', 'Bb3'], BEAT * 2.02, 0.9, { velEnd: 0.82 }); chord(at(3, 2), 'tbn', ['D3', 'G3', 'Bb3'], BEAT * 1.02, 0.78); chord(at(3, 3), 'tbn', ['Eb3', 'G3', 'Bb3'], BEAT, 0.74);
  chord(at(3), 'choir', ['F3', 'Bb3', 'D4'], BEAT * 2.05, 0.66); chord(at(3, 2), 'choir', ['G3', 'Bb3', 'D4'], BEAT * 1.05, 0.6); chord(at(3, 3), 'choir', ['G3', 'Bb3', 'Eb4'], BEAT, 0.58);
  [[0, 2, ['Bb4', 'D5']], [2, 1, ['G4', 'Bb4']], [3, 1, ['G4', 'Bb4']]].forEach(([x, d, ns], k) => ns.forEach((n, j) => add(at(3, x), 'vln', n, BEAT * d * 1.01, [0.62, 0.55, 0.52][k], { pan: j ? -0.15 : -0.3 })));
  add(at(3), 'timp', 'Bb1', 2.5, 1.0); add(at(3, 2), 'timp', 'G2', 2, 0.75); add(at(3, 3), 'timp', 'Eb2', 2, 0.7);
  add(at(3), 'drum', 0, 1.5, 1.0); add(at(3, 2), 'drum', 0, 1.5, 0.7); add(at(3, 3), 'drum', 0, 1.5, 0.6);
  add(at(3), 'cym', 0, 3.2, 0.62);

  // ---------------- 主题旋律：小号 + 第一小提琴齐奏，圆号低八度
  const MEL = [[2, 0, 'Bb4', 1, 0.82], [2, 1, 'Eb5', 0.5, 0.85], [2, 1.5, 'F5', 0.5, 0.86], [2, 2, 'C5', 1, 0.88], [2, 3, 'D5', 0.5, 0.92], [2, 3.5, 'Eb5', 0.5, 0.95],
    [3, 0, 'F5', 2, 1.0], [3, 2, 'D5', 1, 0.9], [3, 3, 'Eb5', 0.5, 0.86], [3, 3.5, 'C5', 0.5, 0.82]];
  for (const [b, x, n, d, v] of MEL) {
    add(at(b, x), 'tpt', n, BEAT * d * 0.96, v, { velEnd: v * (d >= 2 ? 0.92 : 1) });
    add(at(b, x), 'vln', n, BEAT * d * 0.99, v * 0.72, { velEnd: v * 0.72, pan: 0.25 });
    add(at(b, x), 'horn', midi(n) - 12, BEAT * d * 0.96, v * 0.85, { pan: -0.3 });
  }

  // ---------------- 第 4 小节（23–26.5）：B♭ 长音跨过切镜头（CUT2 = 25，第 2 拍后 0.25 s），不收束
  // 起音与原来的尾和弦相同；各声部不再渐弱到 0，而是分批退出：小号两拍、铜管三拍、弦乐与合唱连到第 5 小节。
  // 切点上没有任何起音（不把重拍放在切点上）；切点之后的第 3 拍才由低弦与大鼓的弱起把音乐带进街道。
  const toB5 = at(5) + 0.03 - at(4);
  add(at(4), 'tpt', 'Bb4', BEAT * 2 * 0.98, 0.78, { velEnd: 0.5 });
  add(at(4), 'horn', 'Bb3', toB5, 0.7, { velEnd: 0.52, pan: -0.3 }); add(at(4), 'horn', 'D4', toB5, 0.6, { velEnd: 0.46, pan: -0.15 });
  add(at(4), 'vln', 'Bb4', toB5, 0.55, { velEnd: 0.42, pan: 0.25 }); add(at(4), 'vln', 'D5', toB5, 0.5, { velEnd: 0.38, pan: -0.15 }); add(at(4), 'vln', 'F4', toB5, 0.48, { velEnd: 0.36, pan: -0.3 });
  chord(at(4), 'tbn', ['D3', 'F3', 'Bb3'], BEAT * 3 * 0.98, 0.7, { velEnd: 0.35 });
  low(at(4), 'Bb1', BEAT * 3 * 0.98, 0.78, 0.4); add(at(4), 'lowpad', 'Bb1', toB5, 0.7, { velEnd: 0.55 });
  chord(at(4), 'choir', ['F3', 'Bb3', 'D4'], toB5, 0.55, { velEnd: 0.46 });
  add(at(4), 'timp', 'Bb1', 2.5, 0.62);
  add(at(4), 'drum', 0, 1.5, 0.6); add(at(4), 'cym', 0, 2.0, 0.3);
  roll(at(4, 2), at(5), 'Bb1', 0.06, 0.6, 13);                         // 跨过切点的极弱滚奏，渐强落到第 5 小节的 E♭
  // 低弦脉动在切点之后的第 4 个八分（25.31）重新起来，按 3+3+2 的重音位置弱起进入第 5 小节（切点本身不放起音）
  [[3, 'Bb1', 0.34], [4, 'Bb1', 0.22], [5, 'Bb1', 0.24], [6, 'Bb1', 0.42], [7, 'D2', 0.32]].forEach(([p, n, v]) => add(at(4) + p * E8, 'ost', n, E8 * 0.7, v, { oct: true }));
  add(at(4, 3), 'drum', 0, 1.5, 0.27); add(at(4, 3.5), 'drum', 0, 1.5, 0.32);   // 与第 −1 小节末尾相同的弱起

  // ---------------- 第 5 小节（26.5–30）：街道奔跑，E♭ → F；主题前半句由圆号重述（不用小号、不用镲，低于高点）
  ostBar(5, ['Eb2', 'Eb2', 'Eb2', 'Eb2', 'F2', 'F2', 'F2', 'F2'], 0.6);
  ['G3', 'Bb3', 'Eb4', 'Bb3', 'A3', 'C4', 'F4', 'C4'].forEach((n, p) => add(at(5) + p * E8, 'vla', n, E8 * 0.6, 0.32 * (p % 4 === 0 ? 1.15 : 0.9)));
  low(at(5), 'Eb2', BEAT * 2.02, 0.62, 0.6); low(at(5, 2), 'F1', BEAT * 2, 0.64, 0.55);
  chord(at(5), 'tbn', ['Eb3', 'G3', 'Bb3'], BEAT * 2.02, 0.5); chord(at(5, 2), 'tbn', ['F3', 'A3', 'C4'], BEAT * 2, 0.52, { velEnd: 0.42 });
  chord(at(5), 'choir', ['Eb3', 'G3', 'Bb3'], BEAT * 2.05, 0.42); chord(at(5, 2), 'choir', ['F3', 'A3', 'C4'], BEAT * 2.02, 0.44, { velEnd: 0.4 });
  add(at(5), 'vln', 'G4', BEAT * 2.02, 0.38, { pan: -0.3 }); add(at(5, 2), 'vln', 'A4', BEAT * 2.02, 0.4, { velEnd: 0.36, pan: -0.3 });
  add(at(5), 'lowpad', 'Eb2', BEAT * 2.02, 0.5); add(at(5, 2), 'lowpad', 'F1', BEAT * 2.02, 0.5, { velEnd: 0.45 });
  add(at(5), 'timp', 'Eb2', 2, 0.6); add(at(5, 2), 'timp', 'F2', 2, 0.5);
  add(at(5), 'drum', 0, 1.5, 0.55); add(at(5) + 3 * E8, 'drum', 0, 1.5, 0.38); add(at(5) + 6 * E8, 'drum', 0, 1.5, 0.42);
  [2, 5, 7].forEach((p) => add(at(5) + p * E8, 'tom', 0, 0.5, 0.28));
  const MEL2 = [[5, 0, 'Bb4', 1, 0.66], [5, 1, 'Eb5', 0.5, 0.68], [5, 1.5, 'F5', 0.5, 0.7], [5, 2, 'C5', 1, 0.7], [5, 3, 'D5', 0.5, 0.68], [5, 3.5, 'Eb5', 0.5, 0.66],
    [6, 0, 'F5', 2, 0.62], [6, 2, 'D5', 1.1, 0.5]];
  for (const [b, x, n, d, v] of MEL2) {
    const dur = b === 6 && x === 2 ? END - at(b, x) : BEAT * d * 0.96;      // 最后一个 D 一直连到结尾，随渐弱消失
    add(at(b, x), 'horn', midi(n) - 12, dur, v, { velEnd: b === 6 ? v * 0.75 : v, pan: -0.3 });
    add(at(b, x), 'vln', n, b === 6 && x === 2 ? dur : BEAT * d * 0.99, v * 0.55, { velEnd: v * (b === 6 ? 0.4 : 0.55), pan: 0.25 });
  }

  // ---------------- 第 6 小节（30–32.7，写到第 3 拍）：回到 B♭，织体逐层撤掉
  // 打击乐只剩小节头一下；低弦脉动退回引子那种稀疏的 3+3+2（只剩第 1、4 个八分）；
  // 长号与低音铜管两拍后（31.75，马穿过城门）退出；最后只剩小提琴、合唱、低音弦乐、圆号的长音，由配乐包络渐弱到无声。
  add(at(6), 'ost', 'Bb1', E8 * 0.7, 0.36, { oct: true }); add(at(6) + 3 * E8, 'ost', 'Bb1', E8 * 0.7, 0.24, { oct: false });
  low(at(6), 'Bb1', BEAT * 2, 0.55, 0.3);
  chord(at(6), 'tbn', ['D3', 'F3', 'Bb3'], BEAT * 2, 0.42, { velEnd: 0.25 });
  add(at(6), 'lowpad', 'Bb1', END - at(6), 0.5, { velEnd: 0.4 });
  chord(at(6), 'choir', ['F3', 'Bb3', 'D4'], END - at(6), 0.4, { velEnd: 0.34 });
  add(at(6), 'vln', 'Bb4', END - at(6), 0.36, { velEnd: 0.3, pan: -0.15 }); add(at(6), 'vln', 'F4', END - at(6), 0.32, { velEnd: 0.27, pan: -0.3 });
  add(at(6), 'timp', 'Bb1', 2.5, 0.42); add(at(6), 'drum', 0, 1.5, 0.34);

  E.sort((a, b) => a.t - b.t || a.n - b.n);
  E.forEach((e, i) => { e.seed = (i * 7919 + 104729) >>> 0; });
  return E;
}

// ============================================================ 骑手的动作计划 → 声音事件
/** 读计划；没有、出错都当作没有。 */
function readPlan(plan) {
  try { const p = typeof plan === 'function' ? plan() : plan; return p && typeof p === 'object' ? p : null; } catch (e) { return null; }
}
/**
 * 由计划生成：两下前蹄落地（land[2]、land[3]）、站立时每一步（steps[i][k].t1；paw 为真时先刨一下）、甩头时的响鼻（tosses）。
 * 还给出奔跑蹄声的截止时刻：前蹄最后一次离地（lift[2]、lift[3]）、两只后蹄踩定（tHP）之后不再按步态敲蹄。
 * 没有计划对象时用与时间线一致的默认值；有计划但缺字段，就当作没有那一类事件。
 */
function planEvents(P, T) {
  const ev = [], END = T.DURATION - 0.15, H = T.HALT;
  const push = (e) => { if (fin(e.t) && e.t >= 0 && e.t < END) ev.push(e); };
  let cut;
  if (!P) {
    push({ t: H + 0.55, kind: 'land', leg: 2 }); push({ t: H + 0.78, kind: 'land', leg: 3 });
    for (let k = 0, t = H + 1.0; t < END; k++, t += 0.55 + 0.1 * ((k * 7) % 3)) push({ t, kind: 'step', leg: [2, 0, 3, 1][k % 4], paw: k % 7 === 3 });
    [1.7, 3.6].forEach((x, k) => push({ t: H + x, kind: 'snort', amp: [1, 0.75][k] }));
    cut = [H - 0.45, H - 0.45, H - 0.8, H - 0.72];
  } else {
    if (Array.isArray(P.land)) [2, 3].forEach((i) => push({ t: P.land[i], kind: 'land', leg: i }));
    if (Array.isArray(P.steps)) P.steps.forEach((arr, i) => {
      if (!Array.isArray(arr)) return;
      for (const s of arr) {
        if (!s || !fin(s.t1)) continue;
        push({ t: s.t1, kind: 'step', leg: i, paw: !!s.paw });
        if (s.paw && fin(s.t0)) push({ t: s.t0 + 0.06, kind: 'scrape', leg: i });
      }
    });
    if (Array.isArray(P.tosses)) for (const e of P.tosses) if (e && fin(e.t)) push({ t: e.t, kind: 'snort', amp: fin(e.amp) ? e.amp : 0.7 });
    const lift = Array.isArray(P.lift) ? P.lift : [];
    cut = [fin(P.tHP) ? P.tHP : Infinity, fin(P.tHP) ? P.tHP : Infinity, fin(lift[2]) ? lift[2] : Infinity, fin(lift[3]) ? lift[3] : Infinity];
  }
  ev.sort((a, b) => a.t - b.t);
  ev.forEach((e, i) => { e.seed = (i * 4099 + 77777) >>> 0; e.ins = 'sfx'; e.dur = 0; });
  return { ev, cut };
}

// ============================================================ 生成的缓冲：噪声、风、混响冲激响应、软削波曲线
function makeNoise(ctx, seconds, seed) {
  const n = Math.floor(seconds * ctx.sampleRate), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = mulberry32(seed);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  return b;
}
function makeWindNoise(ctx, seconds, seed) {
  // 粉红噪声（Paul Kellet 近似），首尾交叉淡化以便循环
  const sr = ctx.sampleRate, n = Math.floor(seconds * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = mulberry32(seed);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
  }
  const xf = Math.floor(0.5 * sr);
  for (let i = 0; i < xf; i++) { const k = i / xf; d[i] = d[i] * k + d[n - xf + i] * (1 - k); }
  return b;
}
function makeIR(ctx, seconds, seed) {
  // 指数衰减的噪声，越往后越暗；早期反射是稀疏的随机脉冲。没有任何共振峰。
  const sr = ctx.sampleRate, n = Math.floor(seconds * sr), pre = Math.floor(0.024 * sr), r = mulberry32(seed);
  const b = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = pre; i < n; i++) {
      const tt = (i - pre) / sr, x = (i - pre) / (n - pre);
      const env = Math.exp(-6.9 * tt / 2.5) * Math.min(1, tt / 0.006) * (1 - x * x);
      const c = 0.55 * Math.exp(-tt * 1.6) + 0.05;
      lp += (r() * 2 - 1 - lp) * c;
      d[i] = lp * env * (1.2 - c);
    }
    for (let k = 0; k < 16; k++) {
      const i = pre + Math.floor((0.003 + r() * 0.075) * sr);
      d[i] += (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.35) * (1 - k / 20);
    }
  }
  return b;
}
/**
 * 街道（石头夹道）的短混响：比旷野 / 乐队那一个（2.8 s，越往后越暗）短而密、亮一些，早期反射明显。
 *   - 两侧平行的石墙之间来回的反射：间隔 2·街宽/声速（6.5 米 → 约 38 ms），逐次衰减（颤动回声的味道，只留前十来次，且左右错开）；
 *   - 地面的第一次反射（约 4–7 ms）；
 *   - 扩散的尾巴 RT60 ≈ 0.9 s（街道比旷野短得多；量级是估的，见回报），高频衰减得比低频快（石头 + 空气）。
 */
function makeStreetIR(ctx, seconds = 1.1, seed = 211, width = 6.5) {
  const sr = ctx.sampleRate, n = Math.floor(seconds * sr), r = mulberry32(seed), b = ctx.createBuffer(2, n, sr), RT = 0.9, P = 2 * width / 343;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < n; i++) {
      const tt = i / sr, x = i / n;
      const env = Math.exp(-6.9 * tt / RT) * Math.min(1, tt / 0.012) * (1 - x * x);
      const c = 0.8 * Math.exp(-tt * 3.0) + 0.08;
      lp += (r() * 2 - 1 - lp) * c;
      d[i] = lp * env * 0.55;
    }
    const tap = (t, a) => { const i = Math.floor(t * sr); if (i + 2 < n) { d[i] += a; d[i + 1] += a * 0.6; d[i + 2] += a * 0.25; } };
    tap(0.004 + 0.003 * ch, 0.55);
    for (let k = 0; k < 12; k++) tap(P * (k + 0.5 + 0.5 * ch) + (r() - 0.5) * 0.0015, (r() < 0.5 ? -1 : 1) * 0.5 * Math.pow(0.7, k));
  }
  return b;
}
function softClipCurve(ceiling = 0.9, knee = 0.6, range = 2) {
  // 输入 [-range, range]（先乘 1/range 送进 WaveShaper），|x|<knee 时线性，之后平滑逼近 ceiling
  const N = 4096, c = new Float32Array(N), w = ceiling - knee;
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) * 2 - 1) * range, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= knee ? a : knee + w * Math.tanh((a - knee) / w));
  }
  return c;
}
function saturatorCurve(drive = 1.6) {
  // 低音铜管的轻微饱和：响的时候多出一些泛音（像铜管吹响时“炸”开），弱的时候几乎线性
  const N = 2048, c = new Float32Array(N), k = Math.tanh(drive);
  for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1; c[i] = Math.tanh(drive * x) / k; }
  return c;
}

// ============================================================ 引擎
const SECTIONS = {
  str: { pan: 0.0, send: 0.22, level: 1.0 },
  vla: { pan: -0.3, send: 0.32, level: 1.0 },
  vln: { pan: 0.0, send: 0.42, level: 1.0 },
  choir: { pan: 0.0, send: 0.55, level: 1.0 },
  horn: { pan: -0.3, send: 0.5, level: 1.0 },
  tpt: { pan: 0.28, send: 0.36, level: 1.0 },
  tbn: { pan: 0.15, send: 0.34, level: 1.0 },
  low: { pan: 0.05, send: 0.25, level: 1.0 },
  perc: { pan: -0.05, send: 0.3, level: 1.0 },
  cym: { pan: 0.3, send: 0.3, level: 1.0 },
};
// 铜管：K 音量，bright 力度→亮度，cap 低通上限（Hz，防止刺耳），att 起音，rel 释放，det 失谐（音分），breath 气息噪声
const BRASS = {
  horn: { K: 0.11, bright: 0.45, cap: 1800, att: 0.09, rel: 0.35, det: [-6, 0, 6], breath: 0.05 },
  tpt: { K: 0.17, bright: 0.75, cap: 1500, att: 0.05, rel: 0.25, det: [-6, 0, 5], breath: 0.06 },
  tbn: { K: 0.06, bright: 0.6, cap: 2000, att: 0.06, rel: 0.3, det: [-7, 7], breath: 0.06 },
  btb: { K: 0.03, bright: 0.65, cap: 1500, att: 0.07, rel: 0.3, det: [-5, 6], breath: 0.08 },
  tuba: { K: 0.055, bright: 1.0, cap: 1000, att: 0.08, rel: 0.35, det: [-5, 0, 6], breath: 0.1 },
};

class Engine {
  constructor(ctx, dest, { volume = 0.8, live = true, only = null, onlyIns = null, T = T_DEFAULT, S = null, score = null } = {}) {
    this.ctx = ctx; this.live = live; this.only = only; this.onlyIns = onlyIns; this.T = T; this.S = S || seqOf(T);
    this.score = score || buildScore(T, this.S);
    this.sfx = []; this.cut = [Infinity, Infinity, Infinity, Infinity];
    this.noise = makeNoise(ctx, 2.5, 7);
    const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this._vn = null; this._vs = null;           // 当前正在搭建的一个声部的节点与声源（见 beginVoice / endVoice）

    // ---- 总线：（配乐 → 配乐包络）+（环境声 → 环境包络）→ mix → 播放门 → 去直流 → 粘合压缩 → 限制 → 软削波 → 音量 → 静音 → 输出
    //      两条包络都在各自的混响回路之后：渐弱 / 硬切时混响尾巴跟着走。
    this.mix = G(1);
    this.musicBus = G(1); this.musicEnv = G(0); this.musicBus.connect(this.musicEnv).connect(this.mix);
    this.ambBus = G(1); this.ambEnv = G(0); this.ambBus.connect(this.ambEnv).connect(this.mix);
    this.gate = G(live ? 0 : 1);
    const dcBlock = ctx.createBiquadFilter(); dcBlock.type = 'highpass'; dcBlock.frequency.value = 24; dcBlock.Q.value = 0.6;
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -14; glue.knee.value = 10; glue.ratio.value = 2; glue.attack.value = 0.02; glue.release.value = 0.3;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    const pre = G(0.5), shaper = ctx.createWaveShaper(); shaper.curve = softClipCurve(0.9, 0.6, 2);
    const dcOut = ctx.createBiquadFilter(); dcOut.type = 'highpass'; dcOut.frequency.value = 15; dcOut.Q.value = 0.5;
    this.vol = G(volume); this.muteG = G(1);
    this.mix.connect(this.gate).connect(dcBlock).connect(glue).connect(lim).connect(dcOut).connect(pre).connect(shaper).connect(this.vol).connect(this.muteG).connect(dest);

    // ---- 混响（回路上再加一道低通，混响尾巴不带高频啸叫）。同一个冲激响应建两条回路：配乐一条、环境声一条，
    //      这样远景的马蹄混响在 CUT2 跟着环境声一起切走，配乐的混响跨过切点不断（两条相加与原来的一条共用回路在数值上相同）。
    const ir = makeIR(ctx, 2.8, 99);
    const reverb = (out) => {
      const inp = G(1), conv = ctx.createConvolver(); conv.buffer = ir;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5500; lp.Q.value = 0.5;
      inp.connect(conv).connect(lp).connect(G(0.85)).connect(out);
      return inp;
    };
    this.revIn = reverb(this.musicBus);
    this.ambRevIn = reverb(this.ambBus);

    // ---- 声部总线（常驻）：输入 → （合唱的共振峰 / 低音铜管的饱和）→ 声像 → 干声 + 混响发送
    const allow = (name) => !only || only.includes(name);
    this.allow = allow;
    this.street = []; this.stDry = null;
    this.sec = {};
    for (const [name, s] of Object.entries(SECTIONS)) {
      const inp = G(allow(name) ? s.level : 0), pan = ctx.createStereoPanner(); pan.pan.value = s.pan;
      if (name === 'choir') {
        // 宽的共振峰（“oh”），不随时间扫动；整体再低通在 1.8 kHz，没有窄的高频共振
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.5; lp.connect(pan);
        for (const [f, q, gn] of [[480, 2.2, 1.7], [850, 2.6, 1.0]]) {
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
          inp.connect(bp).connect(G(gn)).connect(lp);
        }
        const body = ctx.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 380;
        inp.connect(body).connect(G(0.35)).connect(lp);
      } else if (name === 'low') {
        const sat = ctx.createWaveShaper(); sat.curve = saturatorCurve(1.6); sat.oversample = '2x';
        const pg = G(1.8), post = G(0.6);
        inp.connect(pg).connect(sat).connect(post).connect(pan);
      } else if (name === 'tpt' || name === 'vln') {
        // 小号、小提琴的声部总线再加一道平缓的低通：高音区的泛音不刺耳
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5;
        inp.connect(lp).connect(pan);
      } else inp.connect(pan);
      pan.connect(this.musicBus);
      pan.connect(G(s.send)).connect(this.revIn);
      this.sec[name] = inp;
    }
    // 揉弦 / 颤音 LFO（常驻）：小提琴两组不同速率，避免整组同相揉弦
    this.lfo = {};
    for (const [name, f, cents] of [['vlnA', 5.2, 12], ['vlnB', 5.9, 11], ['choir', 5.4, 9], ['horn', 4.9, 3], ['tptA', 5.1, 7], ['tptB', 5.7, 6]]) {
      const o = ctx.createOscillator(); o.frequency.value = f; const g = G(cents); o.connect(g); this.lfo[name] = { o, g };
    }

    // ---- 马蹄与其他动作声：距离低通 → 干声 + 混响发送
    this.hoofIn = G(allow('hoof') ? 1 : 0);
    this.hoofLP = ctx.createBiquadFilter(); this.hoofLP.type = 'lowpass'; this.hoofLP.frequency.value = 8000; this.hoofLP.Q.value = 0.5;
    this.hoofDry = G(0); this.hoofSend = G(0);
    this.hoofIn.connect(this.hoofLP); this.hoofLP.connect(this.hoofDry).connect(this.ambBus); this.hoofLP.connect(this.hoofSend).connect(this.ambRevIn);

    // ---- 风：两路粉红噪声，各自带通（宽）、各自增益、左右分开
    this.windBus = G(allow('wind') ? 1 : 0); this.windBus.connect(this.ambBus);
    this.windBuf = makeWindNoise(ctx, 7.0, 31);
    this.wind = [-0.6, 0.6].map((p) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6;
      const g = G(0), pan = ctx.createStereoPanner(); pan.pan.value = p;
      bp.connect(g).connect(pan).connect(this.windBus);
      return { bp, g, src: null };
    });
    this.persistentStarted = false;
  }

  /** 启动常驻声源（风、LFO）。 */
  startPersistent(when) {
    if (this.persistentStarted) return; this.persistentStarted = true;
    for (const l of Object.values(this.lfo)) l.o.start(when);
    this.wind.forEach((w, i) => {
      const s = this.ctx.createBufferSource(); s.buffer = this.windBuf; s.loop = true; s.connect(w.bp); s.start(when, i * 3.1); w.src = s;
    });
  }
  /** 重新读骑手的计划（实时：每次重新对齐时；离线：开始时）。 */
  setPlan(P) { const r = planEvents(P, this.T); this.sfx = r.ev; this.cut = r.cut; }

  /**
   * 街道音效：第一次调用时建总线（自己的包络、自己的短混响），把 streetPlan 的事件换成全片时钟（SEQ.CUT2 + t）。
   * 没有调用就什么都不建：街道段只有配乐，与没有这个功能时完全相同。
   *   总线：每个声部 → 距离低通 → 声像 → 干声增益 → stDry ┐
   *                                      └→ 发送增益 → stRevIn → 短混响 → 低通 ┴→ streetEnv → mix
   */
  setStreet(plan) {
    if (!plan || typeof plan !== 'object') return;
    const ctx = this.ctx, S = this.S, G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    if (!this.stDry) {
      this.streetEnv = G(0); this.streetEnv.connect(this.mix);
      this.stDry = G(STREET.DRY); this.stDry.connect(this.streetEnv);
      this.stRevIn = G(1);
      const conv = ctx.createConvolver(); conv.buffer = makeStreetIR(ctx);       // 与另两条混响一样用缺省的能量归一化
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; lp.Q.value = 0.5;
      this.stRevIn.connect(conv).connect(lp).connect(this.streetEnv);
      this.stOn = { hoof: this.allow('stHoof') ? 1 : 0, boot: this.allow('stBoots') ? 1 : 0, armor: this.allow('stArmor') ? 1 : 0 };
      this.stTim = [];
    }
    const ev = [], END = S.END - 0.05, num = (x, d) => (fin(x) ? x : d);
    for (const h of Array.isArray(plan.hoofs) ? plan.hoofs : []) {
      if (!h || !fin(h.t)) continue;
      const t = S.CUT2 + h.t; if (t < S.CUT2 || t >= END) continue;
      ev.push({ t, ins: 'street', kind: 'hoof', leg: num(h.leg, 0) & 3, v: num(h.v, 10), dist: num(h.dist, 20), pan: clamp(num(h.pan, 0), -1, 1), occl: clamp(num(h.occl, 0), 0, 1), dur: 0 });
    }
    for (const s of Array.isArray(plan.steps) ? plan.steps : []) {
      if (!s || !fin(s.t)) continue;
      const t = S.CUT2 + s.t; if (t < S.CUT2 || t >= END) continue;
      ev.push({ t, ins: 'street', kind: 'step', who: num(s.who, 0) | 0, guard: s.kind !== 'boy', foot: num(s.foot, 0), dist: num(s.dist, 20), pan: clamp(num(s.pan, 0), -1, 1), occl: clamp(num(s.occl, 0), 0, 1), seed0: num(s.seed, 0) >>> 0, dur: 0 });
    }
    ev.sort((a, b) => a.t - b.t || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0) || (a.leg ?? a.who) - (b.leg ?? b.who));
    ev.forEach((e, i) => { e.seed = ((e.seed0 || 0) * 31 + i * 6151 + 92821) >>> 0; });
    this.street = ev;
  }

  newGen() {
    const g = {};
    for (const name of Object.keys(SECTIONS)) { g[name] = this.G(1); g[name].connect(this.sec[name]); }
    g.hoof = this.G(1); g.hoof.connect(this.hoofIn);
    if (this.stDry) { g.st = this.G(1); g.st.connect(this.stDry); g.stSend = this.G(1); g.stSend.connect(this.stRevIn); }
    return { g, src: new Set(), dead: false };
  }

  /** 作废一代：快速淡出、停止所有声源、稍后断开。 */
  kill(gen, now) {
    if (!gen || gen.dead) return;
    gen.dead = true;
    for (const g of Object.values(gen.g)) { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(1, now); g.gain.setTargetAtTime(0, now, 0.015); }
    for (const s of gen.src) { try { s.stop(now + 0.12); } catch (e) { /* not started */ } }
    const gains = Object.values(gen.g);
    setTimeout(() => { for (const g of gains) { try { g.disconnect(); } catch (e) { /* already */ } } }, 600);
  }

  // ---------------------------------------------------------------- 每帧的连续控制量（实时用 setTarget，离线用逐帧线性斜坡）
  setControls(s, when, live) {
    const set = live ? (p, v, tc = 0.04) => p.setTargetAtTime(v, when, tc) : (p, v) => p.linearRampToValueAtTime(v, when);
    const t = s.t, T = this.T, S = this.S, fadeIn = smoothstep(0, 0.3, t);
    set(this.musicEnv.gain, Math.min(fadeIn, musicFade(t, S)), 0.02);
    // 环境声属于第一个镜头：硬切前保持原样，CUT2 处约 40 ms 切到 0（够短，听起来是“切”；又不至于爆音）
    set(this.ambEnv.gain, Math.min(fadeIn, 1 - smoothstep(S.CUT2 + AMB_CUT[0], S.CUT2 + AMB_CUT[1], t)), 0.012);
    // 街道音效：随硬切出现（几十毫秒淡入），随画面淡到黑（SEQ.END 前 0.06 s 到 0）
    if (this.streetEnv) set(this.streetEnv.gain, t < S.CUT2 ? 0 : smoothstep(S.CUT2, S.CUT2 + STREET.IN, t) * (1 - smoothstep(S.END - STREET.FADE, S.END - 0.06, t)), 0.012);
    if (t >= S.CUT2 + AMB_CUT[1]) return;          // 街道段：画面给的 speed / phase / camDist 没有意义，环境声的控制量不再更新
    // 风：缓慢的阵风（确定性的几路正弦叠加），骑行中镜头贴地时多一点风噪
    const gust = (ph) => 0.5 + 0.5 * (0.5 * Math.sin(0.37 * t + ph) + 0.3 * Math.sin(0.91 * t + 2.3 * ph) + 0.2 * Math.sin(1.73 * t + 0.4 + ph));
    const shot2 = t >= T.CUT && t < T.HALT, sp = clamp((s.speed ?? 0) / 16, 0, 1);
    const base = t < T.CUT ? 0.5 : shot2 ? 0.38 + 0.3 * sp : 0.34;
    this.wind.forEach((w, i) => {
      const g = gust(i * 1.7 + 0.3);
      set(w.g.gain, 0.11 * base * (0.45 + 0.55 * g), 0.15);
      set(w.bp.frequency, 260 + 520 * g + (shot2 ? 250 * sp : 0), 0.2);
    });
    // 马蹄：距离 → 低通截止、干声与混响比例
    const d = Math.max(4, s.camDist ?? 14), near = clamp(Math.pow(14 / d, 0.8), 0, 1.3);
    set(this.hoofLP.frequency, clamp(9000 * Math.pow(14 / d, 0.8), 380, 12000), 0.01);
    set(this.hoofDry.gain, 0.13 * near, 0.01);
    set(this.hoofSend.gain, 0.02 + 0.03 * near, 0.01);
  }

  // ---------------------------------------------------------------- 排程
  /** 排程 [t0, t1) 里开始的所有事件（配乐与动作声）；音频时间 = 镜头时间 + off。 */
  scheduleRange(gen, t0, t1, off, now) {
    for (const list of [this.score, this.sfx, this.street]) {
      let lo = 0, hi = list.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t < t0) lo = m + 1; else hi = m; }
      for (let i = lo; i < list.length && list[i].t < t1; i++) {
        const ev = list[i], when = ev.t + off;
        if (when < now - 0.06) continue;
        if (ev.ins === 'sfx') this.playSfx(ev, Math.max(when, now), gen);
        else if (ev.ins === 'street') this.playStreet(ev, Math.max(when, now), gen);
        else this.play(ev, Math.max(when, now), ev.dur, gen, 0);
      }
    }
  }
  /** 从中途开始：把此刻正在发声的长音补上（短的淡入），避免要等到下一个音才有声音。 */
  startSustains(gen, t, now) {
    for (const ev of this.score) {
      if (ev.t >= t) break;
      if (!SUSTAIN.has(ev.ins) || ev.t + ev.dur <= t + 0.2) continue;
      const late = t - ev.t;
      this.play(ev, now + 0.005, ev.dur - late, gen, late);
    }
  }
  /**
   * 奔跑的蹄声：Phi 是展开后的步态相位，rate 是每秒周期数（真实步频）。lastK[i] 记着每条腿已排过的落地序号。
   * tShot 是此刻的镜头时间；勒马段里某条腿过了截止时刻（前蹄离地、后蹄踩定）就不再按步态敲。
   */
  hooves(gen, now, tShot, Phi, rate, speed, lastK, legPhase, ahead, log) {
    if (!(rate > 0.03)) return;
    const sp = clamp(speed / 16, 0, 1), T = this.T;
    for (let i = 0; i < 4; i++) {
      const lp = legPhase[i];
      if (Math.abs(lastK[i] - lp - Phi) > 1.5) lastK[i] = Math.floor(Phi + lp);     // 相位大跳（切镜头等）：从当前位置接着数
      for (let k = lastK[i] + 1, guard = 0; guard < 8; k++, guard++) {
        const dt = (k - lp - Phi) / rate;
        if (dt > ahead) break;
        lastK[i] = k;
        if (dt < -0.06) continue;
        const ts = tShot + Math.max(0, dt);
        if (ts > T.SLOW && ts > this.cut[i] + 0.02) continue;
        if (ts >= this.S.CUT2) continue;                                          // 奔跑蹄声只属于第一个镜头
        const r = mulberry32(((k * 4 + i) * 2654435761) >>> 0);
        const vel = (0.3 + 0.7 * sp) * (0.8 + 0.2 * r()) * (i < 2 ? 1.0 : 0.88);
        const when = now + Math.max(0, dt);
        this.hoof(gen, when, vel, i, r, 1);
        if (log) log.push({ t: ts, leg: i, k, vel, kind: 'gait' });
      }
    }
  }

  // ---------------------------------------------------------------- 发声的积木
  // 一个“声部”（一个音、一次击打）里建的所有节点都记下来；等它的全部声源结束后整组断开，
  // 这样图里活着的节点数只与同时发声的音数有关，不会随播放时长增长。
  G(v = 1) { const g = this.ctx.createGain(); g.gain.value = v; if (this._vn) this._vn.push(g); return g; }
  beginVoice() { this._vn = []; this._vs = []; }
  endVoice(gen) {
    const nodes = this._vn, srcs = this._vs; this._vn = this._vs = null;
    if (!srcs || !srcs.length) return;
    let left = srcs.length;
    for (const sNode of srcs) {
      gen.src.add(sNode);
      sNode.onended = () => {
        gen.src.delete(sNode);
        if (sNode._cleanup) sNode._cleanup();
        if (--left === 0) for (const n of nodes) { try { n.disconnect(); } catch (e) { /* ok */ } }
      };
    }
    for (const n of srcs) nodes.push(n);
  }
  track(gen, node, cleanup) {
    node._cleanup = cleanup || null;
    if (this._vs) this._vs.push(node);
    else { gen.src.add(node); node.onended = () => { gen.src.delete(node); if (cleanup) cleanup(); try { node.disconnect(); } catch (e) { /* ok */ } }; }
  }
  osc(gen, type, f, when, stop, dest, detune = 0, lfo = null) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, when); o.detune.value = detune;
    o.connect(dest);
    if (lfo) lfo.connect(o.detune);
    o.start(when); o.stop(stop);
    this.track(gen, o, lfo ? () => { try { lfo.disconnect(o.detune); } catch (e) { /* ok */ } } : null);
    return o;
  }
  noiseSrc(gen, when, stop, dest, r) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.connect(dest);
    s.start(when, r() * 2.2); s.stop(stop); this.track(gen, s); return s;
  }
  filt(type, f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (this._vn) this._vn.push(b); return b; }
  /** 包络：线性起音 → （衰减到 sus 或线性渐变到 peakEnd）→ 指数释放。返回 [gain 节点, 停止时刻]。 */
  amp(out, when, att, peak, dur, rel, { sus = 1, dec = 0.1, peakEnd = null } = {}) {
    const g = this.G(0), p = g.gain, end = when + Math.max(dur, att);
    p.setValueAtTime(0, when); p.linearRampToValueAtTime(peak, when + att);
    if (sus < 1) p.setTargetAtTime(peak * sus, when + att, dec);
    else if (peakEnd !== null && peakEnd !== peak) p.linearRampToValueAtTime(Math.max(0, peakEnd), end);
    p.setTargetAtTime(0, end, rel / 3);
    g.connect(out);
    return [g, end + rel * 1.8];
  }
  panned(out, pan) {
    if (!pan) return out;
    const p = this.ctx.createStereoPanner(); p.pan.value = pan; p.connect(out); if (this._vn) this._vn.push(p); return p;
  }
  /** 指数衰减的一击：0 → a，然后按时间常数 tau 衰减。 */
  hit(p, when, a, tau, att = 0.002) { p.setValueAtTime(0, when); p.linearRampToValueAtTime(a, when + att); p.setTargetAtTime(0, when + att + 0.002, tau); }

  // ---------------------------------------------------------------- 乐器
  play(ev, when, dur, gen, late) {
    if (this.onlyIns && !this.onlyIns.includes(ev.ins)) return;
    this.beginVoice();
    try { this._play(ev, when, dur, gen, late); } finally { this.endVoice(gen); }
  }
  _play(ev, when, dur, gen, late) {
    const r = mulberry32(ev.seed), out0 = gen.g[SECTION_OF[ev.ins]];
    let v = ev.vel; const ve = ev.velEnd ?? ev.vel;
    if (late > 0) v = mix(ev.vel, ve, late / ev.dur);
    const att0 = (a) => (late > 0 ? Math.min(a, 0.12) : a);
    const lvl = (K, x) => K * Math.pow(Math.max(0, x), 1.6);
    switch (ev.ins) {
      case 'ost': case 'vla': {
        // 弦乐断奏：三把锯齿波微失谐（一组琴），低通随时间收暗
        const f = hz(ev.n), hi = ev.ins === 'vla', K = hi ? 0.16 : 0.12, out = this.panned(out0, ev.pan || 0);
        const [g, stop] = this.amp(out, when, 0.008, lvl(K, v), dur, 0.1, { sus: 0.55, dec: 0.09 });
        const lp = this.filt('lowpass', Math.min(f * (hi ? 8 : 7) * (0.5 + v), hi ? 3500 : 5000), 1.0);
        lp.frequency.setTargetAtTime(f * (hi ? 3.5 : 3.2), when + 0.015, 0.08);
        lp.connect(g);
        for (const d of [-8, 0, 7]) this.osc(gen, 'sawtooth', f, when, stop, lp, d + (r() - 0.5) * 4);
        if (ev.oct) { const og = this.G(0.5); og.connect(lp); this.osc(gen, 'sawtooth', f * 2, when, stop, og, 3); }
        break;
      }
      case 'drone': {
        const f = hz(ev.n), [g, stop] = this.amp(out0, when, att0(ev.att ?? 2), lvl(0.05, v), dur, 1.4);
        const lp = this.filt('lowpass', 210, 0.6); lp.connect(g);
        this.osc(gen, 'sawtooth', f, when, stop, lp, -4); this.osc(gen, 'sine', f, when, stop, g);
        const sub = this.G(0.8); sub.connect(g); this.osc(gen, 'sine', f / 2, when, stop, sub);
        break;
      }
      case 'lowpad': {
        // 大提琴 + 低音提琴的长音
        const f = hz(ev.n), K = 0.08;
        const [g, stop] = this.amp(out0, when, att0(0.25), lvl(K, v), dur, 0.8, { peakEnd: lvl(K, ve) });
        const lp = this.filt('lowpass', Math.min(f * 5 + 200, 1500), 0.5); lp.connect(g);
        for (const d of [-9, 0, 8]) this.osc(gen, 'sawtooth', f, when, stop, lp, d + (r() - 0.5) * 3);
        const og = this.G(0.5); og.connect(lp); this.osc(gen, 'sawtooth', f * 2, when, stop, og, 4);
        break;
      }
      case 'vln': {
        // 小提琴群：四把锯齿波按“一组琴”的散布失谐，两组揉弦速率交替；两级低通（高频滚降陡），
        // 琴身的宽共鸣（约 1 kHz，Q 很低），外加一点宽带的弓噪。没有纯正弦。
        const f = hz(ev.n), K = 0.06, out = this.panned(out0, ev.pan || 0), att = att0(ev.att ?? 0.18);
        const [g, stop] = this.amp(out, when, att, lvl(K, v), dur, 0.6, { peakEnd: lvl(K, ve) });
        const fc = Math.min(f * 1.4 + 600, 1600) * (0.75 + 0.3 * v);
        const lp1 = this.filt('lowpass', fc, 0.5), lp2 = this.filt('lowpass', fc * 1.05, 0.5), lp3 = this.filt('lowpass', fc * 1.1, 0.5), body = this.filt('peaking', 1000, 0.6);
        body.gain.value = 2.5;
        lp1.connect(lp2).connect(lp3).connect(body).connect(g);
        [-13, -4, 5, 12].forEach((d, i) => this.osc(gen, 'sawtooth', f, when, stop, lp1, d + (r() - 0.5) * 5, (i % 2 ? this.lfo.vlnB : this.lfo.vlnA).g));
        const bow = this.filt('bandpass', 2600, 0.4), bg = this.G(0); bow.connect(bg); bg.connect(g);
        bg.gain.setValueAtTime(0.05, when); bg.gain.setTargetAtTime(0.018, when + 0.06, 0.1);
        this.noiseSrc(gen, when, stop, bow, r);
        break;
      }
      case 'choir': {
        const f = hz(ev.n), out = this.panned(out0, ev.pan || 0);
        const [g, stop] = this.amp(out, when, att0(ev.att ?? 0.8), lvl(0.13, v), dur, 1.0, { peakEnd: lvl(0.13, ve) });
        const L = this.lfo.choir.g;
        this.osc(gen, 'sawtooth', f, when, stop, g, -11 + (r() - 0.5) * 4, L);
        this.osc(gen, 'sawtooth', f, when, stop, g, 10 + (r() - 0.5) * 4, L);
        break;
      }
      case 'horn': case 'tpt': case 'tbn': case 'btb': case 'tuba': {
        // 铜管：失谐的锯齿波 → 两级低通（截止随力度上升，所以越响越亮；有上限，不刺耳）→ 宽的“铜管共鸣”峰。
        // 起音：音高从略低处滑上来，同时有一口气息噪声；长音带一点颤音。
        const P = BRASS[ev.ins], f = hz(ev.n), out = this.panned(out0, ev.pan || 0), att = att0(P.att);
        const end = when + Math.max(dur, att);
        const [g, stop] = this.amp(out, when, att, lvl(P.K, v), dur, P.rel, { peakEnd: lvl(P.K, ve) });
        const fb = (x) => Math.min(f * (1.3 + P.bright * 6 * x), P.cap);
        const lp = this.filt('lowpass', f * 1.2, 0.7), lp2 = this.filt('lowpass', P.cap * 1.05, 0.5), lp3 = this.filt('lowpass', P.cap * 1.1, 0.5);
        const F = lp.frequency;
        F.setValueAtTime(Math.min(f * 1.2, P.cap), when);
        F.linearRampToValueAtTime(Math.min(fb(v) * 1.25, P.cap), when + att * 0.9);
        F.linearRampToValueAtTime(fb(v), when + att + 0.25);
        if (ve !== v && end > when + att + 0.25) F.linearRampToValueAtTime(fb(ve), end);
        F.setTargetAtTime(Math.min(f * 1.1, P.cap), end, P.rel / 3);
        const res = this.filt('peaking', ev.ins === 'tuba' ? 220 : ev.ins === 'btb' ? 380 : ev.ins === 'tbn' ? 520 : ev.ins === 'horn' ? 450 : 1100, 0.7);
        res.gain.value = 3;
        lp.connect(lp2).connect(lp3).connect(res).connect(g);
        const Ls = ev.ins === 'tpt' ? [this.lfo.tptA.g, this.lfo.tptB.g] : this.lfo[ev.ins] ? [this.lfo[ev.ins].g] : [null];
        P.det.forEach((d, j) => {
          const L = Ls[j % Ls.length];
          const o = this.osc(gen, 'sawtooth', f, when, stop, lp, d + (r() - 0.5) * 2, dur > 0.6 || ev.ins === 'tpt' ? L : null);
          if (late <= 0) { o.frequency.setValueAtTime(f * 0.975, when); o.frequency.exponentialRampToValueAtTime(f, when + 0.06); }
        });
        if (late <= 0) {
          // 气息：带通噪声，只在起音时一口
          const a = lvl(P.K, v) * P.breath * 4, bl = this.filt('bandpass', Math.min(f * 3, 1200), 0.5), bg = this.G(0);
          bl.connect(bg); bg.connect(out);
          bg.gain.setValueAtTime(0, when); bg.gain.linearRampToValueAtTime(a, when + 0.012); bg.gain.setTargetAtTime(0, when + 0.03, 0.05);
          this.noiseSrc(gen, when, when + 0.3, bl, r);
        }
        break;
      }
      case 'timp': {
        // 定音鼓：主模态 + 1.5 / 2 倍泛音（都在 400 Hz 以下），起音音高略高再落下，加一点鼓槌噪声
        const f = hz(ev.n), a = (ev.roll ? 0.1 : 0.17) * Math.pow(v, 1.4), stop = when + (ev.roll ? 0.9 : 3.2);
        const out = out0;
        const g1 = this.G(0); g1.connect(out); this.hit(g1.gain, when, a, ev.roll ? 0.2 : 0.6);
        const o1 = this.osc(gen, 'sine', f * 1.07, when, stop, g1); o1.frequency.exponentialRampToValueAtTime(f, when + 0.08);
        if (!ev.roll) {
          const g2 = this.G(0); g2.connect(out); this.hit(g2.gain, when, a * 0.4, 0.3);
          this.osc(gen, 'sine', f * 1.505, when, stop, g2);
          const g3 = this.G(0); g3.connect(out); this.hit(g3.gain, when, a * 0.2, 0.18);
          this.osc(gen, 'sine', f * 1.99, when, stop, g3);
        }
        const gn = this.G(0), lp = this.filt('lowpass', 1000, 0.7); lp.connect(gn); gn.connect(out); this.hit(gn.gain, when, a * 0.55, 0.018, 0.001);
        this.noiseSrc(gen, when, when + 0.25, lp, r);
        break;
      }
      case 'drum': {
        // 大鼓：从 125 Hz 迅速落到 46 Hz 的正弦 + 鼓皮低频噪声 + 槌头的短促中频
        const a = 0.25 * Math.pow(v, 1.5), stop = when + 2.0;
        const g = this.G(0); g.connect(out0); this.hit(g.gain, when, a, 0.34, 0.003);
        const o = this.osc(gen, 'sine', 125, when, stop, g); o.frequency.exponentialRampToValueAtTime(46, when + 0.16);
        const g2 = this.G(0); g2.connect(out0); this.hit(g2.gain, when, a * 0.45, 0.55, 0.01);
        const o2 = this.osc(gen, 'sine', 70, when, stop, g2); o2.frequency.exponentialRampToValueAtTime(38, when + 0.4);
        const nl = this.filt('lowpass', 320, 0.7), gl = this.G(0); nl.connect(gl); gl.connect(out0); this.hit(gl.gain, when, a * 0.7, 0.06, 0.002);
        const nb = this.filt('bandpass', 1200, 0.8), gb = this.G(0); nb.connect(gb); gb.connect(out0); this.hit(gb.gain, when, a * 0.15, 0.012, 0.001);
        const n = this.noiseSrc(gen, when, when + 0.5, nl, r); n.connect(nb);
        break;
      }
      case 'tom': {
        const a = 0.14 * Math.pow(v, 1.5), stop = when + 0.8, out = this.panned(out0, (r() - 0.5) * 0.4);
        const g = this.G(0); g.connect(out); this.hit(g.gain, when, a, 0.14);
        const o = this.osc(gen, 'sine', 210, when, stop, g); o.frequency.exponentialRampToValueAtTime(125, when + 0.07);
        const nb = this.filt('bandpass', 700, 1.0), gb = this.G(0); nb.connect(gb); gb.connect(out); this.hit(gb.gain, when, a * 0.6, 0.035);
        this.noiseSrc(gen, when, when + 0.3, nb, r);
        break;
      }
      case 'cym': case 'cymroll': {
        // 吊镲：宽带噪声，只做高通与平缓的低通，不加任何共振峰，也不扫频。
        // cym = 一击后长衰减；cymroll = 软槌滚奏，频谱固定、只有音量渐强，在下一拍前一瞬收住让位给重击。
        const hp = this.filt('highpass', 1400, 0.5), lpf = this.filt('lowpass', 9000, 0.5), g = this.G(0);
        hp.connect(lpf).connect(g).connect(out0);
        let stop;
        if (ev.ins === 'cym') { const a = 0.1 * Math.pow(v, 1.3); stop = when + dur * 1.6; this.hit(g.gain, when, a, dur / 3); }
        else {
          const a = 0.07 * Math.pow(v, 1.3), end = when + dur; stop = end + 0.3;
          g.gain.setValueAtTime(a * 0.02, when); g.gain.exponentialRampToValueAtTime(a, end - 0.02); g.gain.setTargetAtTime(0, end - 0.02, 0.015);
        }
        this.noiseSrc(gen, when, stop, hp, r);
        break;
      }
      default: break;
    }
  }

  /** 动作声：扬蹄后的前蹄落地（重）、站立时的踏步（轻）、刨地、响鼻。 */
  playSfx(ev, when, gen) {
    if (this.onlyIns && !this.onlyIns.includes('sfx')) return;
    const r = mulberry32(ev.seed);
    if (ev.kind === 'land') this.hoof(gen, when, 1.0, ev.leg, r, 1.5);
    else if (ev.kind === 'step') this.hoof(gen, when, ev.paw ? 0.26 : 0.17 + 0.05 * r(), ev.leg, r, 0.7);
    else if (ev.kind === 'scrape') this.scrape(gen, when, r);
    else if (ev.kind === 'snort') this.snort(gen, when, ev.amp, r);
  }

  /** 一次马蹄落地：短促的低频闷响 + 土的低频噪声 + 干草的沙沙声。weight > 1 更沉（扬蹄后落地）。 */
  hoof(gen, when, vel, leg, r, weight = 1) {
    this.beginVoice();
    try { this._hoof(gen, when, vel, leg, r, weight); } finally { this.endVoice(gen); }
  }
  _hoof(gen, when, vel, leg, r, weight) {
    const hind = leg < 2, out = gen.g.hoof, stop = when + 0.4;
    const f0 = (hind ? 118 : 140) * (0.9 + 0.2 * r()) / Math.sqrt(weight);
    const g = this.G(0); g.connect(out); this.hit(g.gain, when, 0.55 * vel * Math.sqrt(weight), 0.04 * weight, 0.0015);
    const o = this.osc(gen, 'sine', f0, when, stop, g); o.frequency.exponentialRampToValueAtTime(f0 * 0.42, when + 0.06 * weight);
    const lp = this.filt('lowpass', 480 + 120 * r(), 0.7), gl = this.G(0); lp.connect(gl); gl.connect(out); this.hit(gl.gain, when, 0.55 * vel, 0.028 * weight, 0.001);
    const bp = this.filt('bandpass', 1500 + 700 * r(), 0.7), gb = this.G(0); bp.connect(gb); gb.connect(out);
    gb.gain.setValueAtTime(0, when); gb.gain.linearRampToValueAtTime(0.22 * vel, when + 0.004); gb.gain.setTargetAtTime(0, when + 0.008, 0.045);
    const n = this.noiseSrc(gen, when, stop, lp, r); n.connect(bp);
  }
  /** 前蹄刨地：一下拖长的、带土的沙沙声。 */
  scrape(gen, when, r) {
    this.beginVoice();
    try {
      const out = gen.g.hoof, bp = this.filt('bandpass', 900 + 400 * r(), 0.5), g = this.G(0);
      bp.connect(g); g.connect(out);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.06, when + 0.03); g.gain.setTargetAtTime(0, when + 0.12, 0.05);
      this.noiseSrc(gen, when, when + 0.45, bp, r);
    } finally { this.endVoice(gen); }
  }
  /** 响鼻：宽带的气流噪声，鼻翼以约 30 Hz 颤动（方波调幅），很轻。 */
  snort(gen, when, amp, r) {
    this.beginVoice();
    try {
      const out = gen.g.hoof, dur = 0.32 + 0.1 * r();
      const hp = this.filt('highpass', 250, 0.5), lpf = this.filt('lowpass', 2200, 0.5), am = this.G(0.5), g = this.G(0);
      hp.connect(lpf).connect(am).connect(g).connect(out);
      const flut = this.G(0.5); flut.connect(am.gain);
      this.osc(gen, 'square', 26 + 8 * r(), when, when + dur + 0.1, flut);
      const a = 0.12 * clamp(amp, 0, 1.2);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(a, when + 0.03); g.gain.setTargetAtTime(a * 0.6, when + 0.05, 0.08); g.gain.setTargetAtTime(0, when + dur, 0.04);
      this.noiseSrc(gen, when, when + dur + 0.25, hp, r);
    } finally { this.endVoice(gen); }
  }

  // ---------------------------------------------------------------- 街道音效
  /**
   * 一个街道事件：距离 → 增益（1/r，近处封顶）与低通；穿过城门 → 更低更闷；声像；干声 + 混响发送（发送随距离衰减得慢，远处回声多）。
   * 声部本身（_stoneHoof / _boot / _armor）只管发声，接到 o 上。
   */
  playStreet(ev, when, gen) {
    if (this.onlyIns && !this.onlyIns.includes('street')) return;
    if (!gen.g.st) return;
    const r = mulberry32(ev.seed), hoof = ev.kind === 'hoof', K = STREET;
    const on = hoof ? this.stOn.hoof : this.stOn.boot + (ev.guard ? this.stOn.armor : 0);
    if (!on) return;
    const d = Math.max(K.DMIN[ev.kind], ev.dist), occ = ev.occl;
    const g = Math.min(K.MAXG, K.REF / d) * (1 - K.OCC_G * occ);
    const gs = Math.min(1.2, Math.pow(K.REF / d, K.SEND_EXP)) * (1 - 0.4 * occ) * K.SEND;
    const fc = clamp(K.FC0 * Math.pow(K.REF / d, K.FC_EXP), 900, 16000) * (1 - K.OCC_FC * occ);
    this.beginVoice();
    try {
      const lp = this.filt('lowpass', Math.max(500, fc), 0.5), pan = this.ctx.createStereoPanner(); pan.pan.value = ev.pan; this._vn.push(pan);
      const vg = this.G(g), sg = this.G(gs);
      lp.connect(pan); pan.connect(vg); pan.connect(sg); vg.connect(gen.g.st); sg.connect(gen.g.stSend);
      if (hoof) this._stoneHoof(lp, gen, when, ev, r);
      else {
        if (this.stOn.boot) this._boot(lp, gen, when, ev, r);
        if (ev.guard && this.stOn.armor) this._armor(lp, gen, when, ev, r);
      }
    } finally { this.endVoice(gen); }
  }
  /** 一组正弦分音（模态合成）：f·ratios，各自 amps、指数衰减的时间常数 taus。 */
  modal(o, gen, when, f, ratios, amps, taus, att = 0.0008) {
    ratios.forEach((k, j) => {
      const fr = f * k; if (fr > 15000) return;
      const g = this.G(0); g.connect(o); this.hit(g.gain, when, amps[j], taus[j], att);
      this.osc(gen, 'sine', fr, when, when + taus[j] * 7 + 0.01, g);
    });
  }
  /**
   * 钉了铁掌的蹄子踏在石板上。和远景（草地上的 _hoof）比：更短、更亮、多一个金属的“叮”；仍保留低频的重量。
   *   重量：100–120 Hz 的正弦迅速下滑，衰减 30 ms（草地上是 40 ms，土吸掉的少了，但马的分量还在）；
   *   磕：700 Hz 一带的带通噪声，12 ms（蹄壁 + 石头的“咔”的身体）；
   *   脆：高通 1.2 kHz 后再带通 ~2.8 kHz 的噪声，5 ms，起音不到 1 ms（硬地面的瞬态，椰子壳拟音模仿的就是这个）；
   *   叮：蹄铁自己的振动——自由-自由梁的三个分音（1 : 2.756 : 5.404），基频每只蹄铁不同（STREET.SHOE），衰减 15–45 ms（被蹄子压住，响不长）；
   *   砂：一点 5 kHz 的带通噪声，25 ms（石板缝里的砂土被踢动）。
   */
  _stoneHoof(o, gen, when, ev, r) {
    const hind = ev.leg < 2, vel = clamp(0.55 + 0.04 * ev.v, 0.7, 1.05) * (hind ? 0.9 : 1.0) * (0.88 + 0.24 * r()) * STREET.HOOF, stop = when + 0.35;
    const f0 = (hind ? 100 : 116) * (0.92 + 0.16 * r());
    const g1 = this.G(0); g1.connect(o); this.hit(g1.gain, when, 0.42 * vel, 0.03, 0.0015);
    const s1 = this.osc(gen, 'sine', f0, when, stop, g1); s1.frequency.exponentialRampToValueAtTime(f0 * 0.5, when + 0.045);
    const bk = this.filt('bandpass', 650 + 250 * r(), 1.0), gk = this.G(0); bk.connect(gk); gk.connect(o); this.hit(gk.gain, when, 0.5 * vel, 0.012, 0.001);
    const hp = this.filt('highpass', 1200, 0.6), bc = this.filt('bandpass', 2400 + 900 * r(), 0.7), gc = this.G(0); hp.connect(bc).connect(gc); gc.connect(o); this.hit(gc.gain, when, 0.75 * vel, 0.005, 0.0007);
    const bg = this.filt('bandpass', 4500 + 1200 * r(), 0.8), gg = this.G(0); bg.connect(gg); gg.connect(o); this.hit(gg.gain, when + 0.003, 0.07 * vel, 0.025, 0.002);
    const n = this.noiseSrc(gen, when, when + 0.2, bk, r); n.connect(hp); n.connect(bg);
    const fr = STREET.SHOE[ev.leg] * (0.98 + 0.04 * r()), tk = 0.8 + 0.4 * r();
    this.modal(o, gen, when + 0.0015, fr, [1, 2.756, 5.404], [0.05 * vel, 0.024 * vel, 0.01 * vel], [0.045 * tk, 0.028 * tk, 0.016 * tk]);
  }
  /** 跑动的人的靴子踏石板：短的闷响 + 鞋底的一下“嗒”（士兵的靴底带钉，多一点高频）。 */
  _boot(o, gen, when, ev, r) {
    const a = STREET.BOOT * (ev.guard ? 1 : 0.6) * (0.8 + 0.4 * r()), stop = when + 0.2;
    const g1 = this.G(0); g1.connect(o); this.hit(g1.gain, when, 0.6 * a, 0.018, 0.002);
    const s = this.osc(gen, 'sine', 95 * (0.9 + 0.2 * r()), when, stop, g1); s.frequency.exponentialRampToValueAtTime(55, when + 0.04);
    const bp = this.filt('bandpass', 750 + 350 * r(), 1.1), gb = this.G(0); bp.connect(gb); gb.connect(o); this.hit(gb.gain, when, a, 0.01, 0.001);
    const n = this.noiseSrc(gen, when, when + 0.12, bp, r);
    if (ev.guard) { const hp = this.filt('highpass', 2500, 0.7), gh = this.G(0); hp.connect(gh); gh.connect(o); this.hit(gh.gain, when, 0.35 * a, 0.003, 0.0006); n.connect(hp); }
  }
  /** 每个士兵自己的“盔甲音色”（带种子，六个人各不相同）：锁子甲的三个共振、甲片 / 兵器的基频、碰撞的多少。 */
  stTimbre(who) {
    if (this.stTim[who]) return this.stTim[who];
    const r = mulberry32(((who + 1) * 2654435761) >>> 0);
    const tim = {
      ring: [3200 + 1200 * r(), 5200 + 1400 * r(), 7600 + 1600 * r()], q: 9 + 6 * r(),
      plate: 950 + 700 * r(), clink: 0.4 + 0.3 * r(), busy: 0.75 + 0.5 * r(), lag: 0.004 + 0.01 * r(),
    };
    return (this.stTim[who] = tim);
  }
  /**
   * 盔甲（只给士兵），每一步落地带一下，起点比脚步晚几毫秒（甲片是挂在身上的，跟着身体落下）：
   *   锁子甲 / 甲片的沙沙声——PhISEM（Cook）：许多小金属件随机相碰。碰撞按泊松过程发生，碰撞率随“系统能量”指数衰减；
   *     每次碰撞是一个 2–4 ms 的噪声脉冲，所有脉冲共用三个窄带通（这个士兵的“系统共振”，每步再随机偏一点）；
   *   甲片 / 挂着的兵器互相碰的“叮”——模态合成：三个非谐分音（1 : 1.594 : 2.136，近似圆板的前几个模态比），
   *     不是每一步都有（概率因人而异），偶尔紧跟一下小的反弹。
   */
  _armor(o, gen, when, ev, r) {
    const tim = this.stTimbre(ev.who), A = STREET.ARMOR, t0 = when + tim.lag + 0.006 * r(), stop = t0 + 0.3;
    // 锁子甲：噪声 → 包络（逐次碰撞）→ 三个窄带通
    const env = this.G(0), p = env.gain; p.setValueAtTime(0, when);
    const sum = this.G(1); sum.connect(o);
    tim.ring.forEach((f, j) => { const bp = this.filt('bandpass', f * (0.95 + 0.1 * r()), tim.q), gb = this.G([1.0, 0.8, 0.55][j]); env.connect(bp); bp.connect(gb); gb.connect(sum); });
    let tt = t0, cnt = 0;
    while (cnt < 26) {
      const age = tt - t0, rate = 300 * tim.busy * Math.exp(-age / 0.045) + 12;
      tt += Math.max(0.0012, -Math.log(1 - 0.999 * r()) / rate);
      if (tt > t0 + 0.2) break;
      const a = 0.9 * A * Math.exp(-(tt - t0) / 0.07) * (0.3 + 0.7 * r());
      p.setValueAtTime(a, tt); p.setTargetAtTime(0, tt + 0.0003, 0.0015 + 0.002 * r());
      cnt++;
    }
    this.noiseSrc(gen, t0, stop, env, r);
    // 甲片 / 兵器的叮
    if (r() < tim.clink) {
      const f = tim.plate * (0.96 + 0.08 * r()), k = 0.8 + 0.4 * r(), a = 0.03 * A * (0.6 + 0.4 * r());
      this.modal(o, gen, t0 + 0.004 * r(), f, [1, 1.594, 2.136], [a, a * 0.6, a * 0.35], [0.09 * k, 0.06 * k, 0.04 * k]);
      if (r() < 0.35) this.modal(o, gen, t0 + 0.03 + 0.03 * r(), f * (1.02 + 0.05 * r()), [1, 1.594, 2.136], [a * 0.5, a * 0.3, a * 0.18], [0.07 * k, 0.05 * k, 0.03 * k]);
    }
  }
}

// ============================================================ 对外接口：实时
export function createShotAudio(opts = {}) {
  // T.DURATION 是第一个镜头的长度；整条片子的长度是 S.END（opts.duration 不再使用，传了也忽略）
  const T = { ...T_DEFAULT, ...(opts.timeline || {}) }, S = seqOf(T, opts.sequence);
  const duration = S.END, legPhase = (Array.isArray(opts.legPhase) && opts.legPhase.length >= 4 ? opts.legPhase : DEFAULT_LEG).slice(0, 4);
  const score = buildScore(T, S);
  let ctx = null, eng = null, started = false, disposed = false, muted = false, volume = clamp(opts.volume ?? 0.8, 0, 1);
  const L = { synced: false, lastT: 0, off: 0, cursor: 0, gen: null, phi: 0, lastK: [0, 0, 0, 0], hoofOK: false, updates: 0, resyncs: 0 };

  const resync = (t, now) => {
    eng.kill(L.gen, now);
    eng.setPlan(readPlan(opts.plan));            // 计划可能被改过：每次重新对齐时重新读
    L.gen = eng.newGen(); L.resyncs++;
    L.off = now - t;
    L.cursor = Math.max(0, t - 0.05);            // 刚好在 t 之前的击打（例如循环回 0 时的第一拍）也补上
    eng.startSustains(L.gen, L.cursor, now);
    L.synced = true; L.hoofOK = false;
  };
  const halt = (now) => { if (L.gen) eng.kill(L.gen, now); L.gen = null; L.synced = false; L.hoofOK = false; };

  return {
    async start() {
      if (disposed) return false;
      try {
        if (!ctx) {
          const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!AC) return false;
          ctx = new AC({ latencyHint: 'interactive' });
          eng = new Engine(ctx, ctx.destination, { volume, live: true, T, S, score });
          eng.setPlan(readPlan(opts.plan));
          eng.setStreet(readPlan(opts.streetPlan));       // 街道音效：没有就不建（街道段只有配乐）
          eng.muteG.gain.value = muted ? 0 : 1;
          eng.startPersistent(ctx.currentTime + 0.01);
        }
        if (ctx.state !== 'running') {
          // 没有用户手势时 resume() 可能一直挂起：最多等 300 ms，不阻塞调用方
          await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 300))]);
        }
        started = true;
        return ctx.state === 'running';
      } catch (e) { console.warn('[audio] start failed', e); return false; }
    },
    update(state) {
      if (!started || !eng || disposed || !state) return;
      try {
        L.updates++;
        const now = ctx.currentTime;
        if (ctx.state !== 'running') { L.synced = false; return; }
        const t = clamp(+state.t || 0, 0, duration);
        if (!state.playing) { if (L.gen) halt(now); eng.gate.gain.setTargetAtTime(0, now, 0.02); return; }
        eng.gate.gain.setTargetAtTime(1, now, 0.02);
        let nom = null;
        const N = () => nom || (nom = nominal(t, T));
        const street = t >= S.CUT2;                  // 街道段：不读画面给的骑行量（main.js 传的是 0 和旧值）
        const speed = street ? 0 : fin(state.speed) ? state.speed : N().speed;
        const s = street ? { t, speed: 0, phase: 0, rate: 0, camDist: 14 } : {
          t, speed, phase: fin(state.phase) ? state.phase : N().phase,
          rate: fin(state.rate) ? state.rate : fin(state.speed) ? state.speed / STRIDE : N().rate,
          camDist: fin(state.camDist) ? state.camDist : N().camDist,
        };

        const meas = now - t;
        if (!L.synced || t < L.lastT - 1e-4 || Math.abs(meas - L.off) > RESYNC_TOL) resync(t, now);
        else L.off += (meas - L.off) * 0.08;
        eng.setControls(s, now, true);

        const until = Math.min(t + LOOKAHEAD, duration);
        if (until > L.cursor) { eng.scheduleRange(L.gen, L.cursor, until, L.off, now); L.cursor = until; }

        if (street) { L.hoofOK = false; L.lastT = t; return; }
        // 马蹄：把画面给的取模相位展开成连续相位；回退或大跳就重新对齐（不补打）
        const ph = ((s.phase % 1) + 1) % 1;
        let d = ph - (L.phi - Math.floor(L.phi));
        if (d < -0.5) d += 1; else if (d > 0.5) d -= 1;
        if (!L.hoofOK || d < -0.01 || d > 0.4) {
          L.phi = ph; L.lastK = legPhase.map((lp) => Math.floor(ph + lp)); L.hoofOK = true;
        } else L.phi += d;
        eng.hooves(L.gen, now, t, L.phi, s.rate, s.speed, L.lastK, legPhase, HOOF_AHEAD, null);
        L.lastT = t;
      } catch (e) {
        console.warn('[audio] update failed', e);
      }
    },
    setVolume(v) {
      volume = clamp(+v || 0, 0, 1);
      if (eng) eng.vol.gain.setTargetAtTime(volume, ctx.currentTime, 0.03);
    },
    setMuted(m) {
      muted = !!m;
      if (eng) eng.muteG.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
    },
    dispose() {
      disposed = true; started = false;
      if (ctx) { try { ctx.close(); } catch (e) { /* ok */ } }
      ctx = null; eng = null; L.gen = null;
    },
    get started() { return started; },
    /** 调试用（不属于契约）：当前状态。 */
    _debug() {
      return { state: ctx ? ctx.state : 'none', time: ctx ? ctx.currentTime : 0, sources: L.gen ? L.gen.src.size : 0, updates: L.updates, resyncs: L.resyncs, synced: L.synced, sfx: eng ? eng.sfx.length : 0, cut: eng ? eng.cut : null,
        street: eng ? eng.street.length : 0, streetHoofs: eng ? eng.street.filter((e) => e.kind === 'hoof').length : 0 };
    },
  };
}

// ============================================================ 对外接口：离线渲染（校验用）
/**
 * 用 OfflineAudioContext 渲染同一套配乐 + 风 + 马蹄 + 动作声。马蹄由 motion.js 的名义步态（展开相位 gait 与真实步频 rate）
 * 驱动，逐帧 60 fps 调用与实时相同的排程代码；动作声按 opts.plan（没有就用默认计划）。
 * seconds 缺省为整条片子（SEQ.END）。
 * opts：{ streetPlan（src/street/sound-plan.js 的输出；不给就没有街道音效） }，以及（不属于契约，仅供测试）
 *   { timeline, sequence, plan, only: [声部 | 'hoof' | 'wind' | 'stHoof' | 'stBoots' | 'stArmor'], onlyIns: [乐器名 | 'sfx' | 'street'],
 *     volume（默认 1，即最坏情况）, legPhase, start（从全片第几秒开始渲染，见下） }。
 * 返回的 AudioBuffer 上附带 hoofLog（每次蹄声的镜头时刻、腿号、种类）。
 */
export async function renderOffline(seconds, sampleRate = 44100, opts = {}) {
  const T = { ...T_DEFAULT, ...(opts.timeline || {}) }, S = seqOf(T, opts.sequence);
  if (!fin(seconds)) seconds = S.END;
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const ctx = new OAC(2, Math.ceil(seconds * sampleRate), sampleRate);
  const legPhase = opts.legPhase || DEFAULT_LEG;
  const eng = new Engine(ctx, ctx.destination, { volume: opts.volume ?? 1, live: false, only: opts.only || null, onlyIns: opts.onlyIns || null, T, S });
  eng.setPlan('plan' in opts ? readPlan(opts.plan) : null);
  eng.setStreet(readPlan(opts.streetPlan));
  eng.startPersistent(0);
  const gen = eng.newGen();
  // opts.start（仅供测试）：从全片的第 start 秒开始渲染（缓冲的第 0 秒 = 全片的 start 秒），走与实时 resync 相同的
  // “补上此刻应当正在响的长音”（startSustains）与“刚好在 t 之前 0.05 s 的击打也补上”。不给就是从 0 开始，与原来完全相同。
  const ts0 = fin(opts.start) ? Math.max(0, opts.start) : 0, off = -ts0;
  const fps = 60, STEP = 2.0, log = [], n0 = nominal(ts0, T);
  const lastK = legPhase.map((lp) => Math.floor(n0.gait + lp) - 1);
  for (const e of eng.sfx) if (e.t >= ts0) log.push({ t: e.t, leg: e.leg, kind: e.kind, paw: e.paw });
  if (ts0 > 0) eng.startSustains(gen, ts0 - 0.05, 0);
  // 与实时路径一样分段排程：每 STEP 秒挂起一次，排下一段的音、逐帧的控制量和马蹄（活着的节点数因此有界）
  const chunk = (a0) => {
    const t0 = a0 + ts0, t1 = Math.min(a0 + STEP, seconds) + ts0;
    eng.scheduleRange(gen, a0 === 0 && ts0 > 0 ? ts0 - 0.05 : t0, t1, off, a0);
    for (let f = Math.ceil(t0 * fps - 1e-9); f / fps < t1; f++) {
      const t = f / fps, s = nominal(t, T);
      eng.setControls(s, t + off, false);
      eng.hooves(gen, t + off, t, s.gait, s.rate, s.speed, lastK, legPhase, 1 / fps + 0.001, log);
    }
  };
  const quantum = 128 / sampleRate;
  for (let k = 1; k * STEP < seconds; k++) {
    const ts = Math.floor(k * STEP / quantum) * quantum;      // 挂起点落在渲染块边界上，不晚于 k*STEP
    ctx.suspend(ts).then(() => { chunk(k * STEP); ctx.resume(); });
  }
  chunk(0);
  const buf = await ctx.startRendering();
  log.sort((a, b) => a.t - b.t);
  buf.hoofLog = log;
  return buf;
}

export const _internal = { buildScore, nominal, planEvents, musicFade, seqOf, T_DEFAULT, SEQ_DEFAULT };
