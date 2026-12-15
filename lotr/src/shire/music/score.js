import { CUT1, CUT2, END, BEATS } from '../shots/timeline.js';

const { lane: { rise, crest, settle }, pan: { enter, door, under }, gate: { halt } } = BEATS;

export function score() {
  const notes = [];
  function add(part, t, name, length, velocity, pan = 0, attack) {
    const midi = 12 * (+name.at(-1) + 1) + 'C D EF G A B'.indexOf(name[0]) + Number(name.includes('#'));
    notes.push({ part, t, length, velocity, pan, attack,
      frequency: 440 * 2 ** ((midi - 69) / 12), seed: 307 + notes.length });
  }

  // 每段在两个画面锚点之间均分八分音符。旋律行是拍内位置、音名、时值、力度。
  function line(part, from, to, count, rows) {
    const unit = (to - from) / count;
    for (const [at, name, beats, v = .78] of rows) {
      add(part, from + at * unit, name, beats * unit, v, part === 'whistle' ? -.14 : .21);
    }
  }

  // 低音在第一拍，竖琴第二拍略向前，末尾偶尔空出一格换气。
  function walk(from, to, bars, v) {
    const bar = (to - from) / bars.length;
    bars.forEach((chord, i) => {
      const t = from + i * bar, [root, a, b, c] = chord.split(' ');
      add('bass', t, root, bar * .55, v * .88);
      add('harp', t + bar / 6, a, bar * .87, v * .65, -.32);
      add('harp', t + bar / 3, b, bar * .74, v * .51, .27);
      add('harp', t + bar * .49, c, bar * .72, v * .8, .38);
      if (i % 2 === 0) add('harp', t + bar * .83, b, bar * .57, v * .45, -.24);
    });
  }
  function bed(from, to, chord, v) {
    chord.split(' ').forEach((name, i) =>
      add('strings', from, name, to - from, v, i ? .4 : -.4, .28));
  }

  // 贴地的空五度。哨声先问，越坡才把高音和低弦放开。
  add('harp', BEATS.start + .035, 'G3', 1.7, .28, -.25);
  add('harp', rise * .53, 'D4', 1.28, .33, .26);
  walk(rise, crest, ['G2 D4 B3 D4', 'C3 G3 E4 B3'], .54);
  line('whistle', rise, crest, 12, [
    [0,'B4',2.1,.63], [2,'E5',1,.68], [3,'D5',2.8], [6,'G4',1.75,.69], [8,'A4',3.4,.72],
  ]);
  walk(crest, settle, ['G2 B3 D4 G4', 'E2 B3 G4 D4'], .81);
  bed(crest, settle + .35, 'G3 B3', .53);
  line('whistle', crest, settle, 12, [
    [0,'D5',4.1,.9], [4,'B4',1.1], [5,'D5',1], [6,'G5',2.8,.81],
    [9,'E5',1.8], [11,'B4',1],
  ]);
  add('harp', settle, 'D4', 1.45, .71);
  line('whistle', settle, CUT1, 3, [[0,'A4',3.55,.7]]);

  // 树冠与天空。属和声转入 Em7，提琴从高处下来，只留几次疏落的泛音。
  const answer = (CUT1 + enter) / 2;
  bed(CUT1, answer + .3, 'E4 B4', .41);
  add('harp', CUT1, 'E5', 1.7, .67, -.4);
  line('fiddle', CUT1, answer, 12, [
    [0,'D5',3.8,.86], [4,'G4',1.8], [6,'B4',2.6], [9,'F#4',2.5,.7],
  ]);
  bed(answer, enter + .18, 'G3 E4', .36);
  add('harp', answer, 'C4', 1.8, .54, .3);
  line('fiddle', answer, enter, 12, [
    [0,'E4',2.8,.73], [3,'G4',2.85,.79],
    [6,'D5',2.1], [8,'B4',1], [9,'G4',2.55,.66],
  ]);

  // 框鼓每组六个八分音符，重心落在一、四，最后一击先于停车衰尽。
  function wheels(from, to, bars, v) {
    const eighth = (to - from) / (6 * bars);
    for (let i = 0; i < bars; i++) {
      const t = from + i * 6 * eighth;
      add('drum', t, 'D3', .26, v, -.08);
      add('drum', t + 3.03 * eighth, 'A3', .14, v * .63, .1);
      add('drum', t + 5 * eighth, 'D4', .105, v * .44, .14);
    }
  }
  const dominant = enter + (door - enter) * 2 / 3;
  wheels(enter, dominant, 1, 1);
  add('drum', dominant, 'D3', .22, .72, -.08);
  wheels(door, under, 3, .92);
  add('drum', under, 'A3', .14, .52, .1);
  wheels(CUT2, halt, 3, .83);
  add('harp', enter, 'C5', 1.22, .78, -.45);
  // 一小节加一个附点拍，圆门落在下一句正拍。
  walk(enter, dominant, ['A2 E4 C4 E4'], .87);
  line('fiddle', enter, dominant, 6, [
    [0,'C5',2.85,.88], [3,'A4',1.7], [5,'E4',1],
  ]);
  add('bass', dominant, 'D3', door - dominant, .74);
  line('fiddle', dominant, door, 3, [[0,'F#4',2], [2,'A4',.95]]);
  bed(enter, door + .2, 'A3', .45);

  // 圆门居中，琴弓托住和声，哨声在上面应答。
  const lift = door + (under - door) * 2 / 3;
  walk(door, lift, ['G2 D4 G3 B3', 'C3 G3 B3 E4'], .72);
  bed(door, lift + .25, 'D4 G3', .46);
  line('fiddle', door, lift, 12, [[0,'B4',5.8,.59], [6,'G4',5.7,.57]]);
  line('whistle', door, lift, 12, [
    [0,'G5',4.7,.83], [5,'D5',1], [6,'E5',2.2], [8,'B4',1], [9,'C5',2.8],
  ]);
  walk(lift, under, ['A2 E4 G3 C4'], .68);
  line('whistle', lift, under, 6, [[0,'E5',2], [2,'C5',1], [3,'A4',2.7]]);
  add('harp', under, 'D4', 1.5, .76, -.24);
  add('harp', under + (CUT2 - under) / 2, 'F#4', 1.2, .66, .3);
  add('whistle', under, 'D5', CUT2 - under + .14, .72, -.14);

  // 近景把动机交给低八度的独奏琴。最后留出弓与弓之间的空隙。
  add('harp', CUT2, 'G4', 1.3, .83, -.37);
  add('harp', CUT2 + .032, 'B4', 1.1, .54, .36);
  walk(CUT2, halt, ['G2 D4 B3 D4', 'C3 G3 C4 E4', 'D3 A3 D4 F#4'], .66);
  line('fiddle', CUT2, halt, 18, [
    [0,'B3',2.1], [2,'E4',1], [3,'D4',2.8,.86], [6,'G3',1.8], [8,'A3',2.9],
    [12,'D4',2.4], [15,'F#4',2.55,.71],
  ]);
  bed(halt - (halt - CUT2) / 3, halt + .13, 'D4', .39);
  const tail = END - halt;
  add('fiddle', halt, 'G4', tail * .78, .73, .17);
  add('bass', halt, 'G2', tail * .8, .72);
  add('harp', halt, 'G3', tail * .86, .64, -.26);
  add('harp', halt + .035, 'B3', tail * .74, .42, .3);
  return { duration: END, level: .83, notes: notes.sort((a, b) => a.t - b.t) };
}
