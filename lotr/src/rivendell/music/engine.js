// 每次跳转使用独立的混响和出口，旧的尾音也能一起淡出。
function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

function room(ctx) {
  const sr = ctx.sampleRate, rand = random(87423);
  const ir = ctx.createBuffer(2, Math.round(sr * 3), sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = Math.ceil(.024 * sr); i < data.length; i++) {
      const t = i / sr - .024;
      lp += (rand() * 2 - 1 - lp) * (.06 + .4 * Math.exp(-2 * t));
      data[i] = lp * Math.min(1, t * 48) * Math.exp(-2.6 * t);
    }
    for (const t of [.032, .054, .079, .094]) data[Math.floor((t + rand() * .012) * sr)] += .65;
  }
  return ir;
}

function gain(ctx, value) {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

// 跳转时从原包络的当前位置开始，拨弦和钟的高分音比基音先消失。
function envelope(param, when, age, note, amplitude, decay) {
  const d = note.length;
  const attack = decay ? .009 : note.attack ?? Math.min(d * .32, note.part === 'flute' ? .11 : .65);
  const startRelease = decay ? d * .82 : d * .66;
  function value(t) {
    const rise = Math.min(1, t / attack);
    const fall = Math.max(0, (t - startRelease) / (d - startRelease));
    return amplitude * rise * (.5 + .5 * Math.cos(Math.PI * fall)) *
      (decay ? Math.exp(-decay * Math.max(0, t - attack) / d) : 1 - .16 * Math.max(0, t - attack) / d);
  }
  param.setValueAtTime(value(age), when);
  for (const t of [attack, ...Array.from({ length: 32 }, (_, i) => attack + (d - attack) * (i + 1) / 32)]) {
    if (t > age) param.linearRampToValueAtTime(value(t), when + t - age);
  }
}

// 合唱按绝对频率保留元音与高频共振峰，弦乐保留较多中频，笛音以基频为主。
function tone(ctx, part, f, rand) {
  const re = new Float32Array(21), im = new Float32Array(21);
  const peak = (x, width) => Math.exp(-.5 * (x / width) ** 2);
  const vowel = 550 + 80 * rand();
  for (let n = 1; n < re.length; n++) {
    const x = n * f;
    let a;
    if (part === 'choir') a = (.5 + 1.32 * peak(x - vowel, 170) + .86 * peak(x - 1210, 230)
      + 1.65 * peak(x - 2820, 380) + .66 * peak(x - 3880, 330)) * Math.exp(-x / 6800) / n;
    else if (part === 'strings') a = (1 + .52 * peak(x - 460, 170)) * Math.exp(-x / 2950) / n ** 1.14;
    else a = [0, 1, .25, .14, .095, .086, .052, .034][n] || 0;
    const phase = rand() * 2 * Math.PI;
    re[n] = a * Math.cos(phase);
    im[n] = a * Math.sin(phase);
  }
  return ctx.createPeriodicWave(re, im);
}

// 频率比、相对增益、衰减系数。玻璃音有短而明亮的非谐波起音。
const MODES = {
  harp: [[1, .15, 3.4], [2.002, .078, 5], [3.008, .056, 7], [5.03, .046, 9], [7.07, .035, 12], [9.08, .021, 16]],
  bell: [[1, .105, 3], [1.004, .043, 4], [2.73, .047, 5], [5.38, .031, 7]],
  glass: [[1, .115, 4], [2.76, .062, 6], [4.17, .039, 8], [5.42, .02, 12]],
};

function arrivalFade(t) {
  const rise = Math.sin(Math.min(1, t / .35) * Math.PI / 2);
  const fall = Math.max(0, Math.min(1, (4.94 - t) / 1.14));
  return (rise * fall) ** 2;
}

export class Engine {
  constructor(ctx, sheet) {
    this.ctx = ctx;
    this.sheet = sheet;
    this.ir = room(ctx);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const rand = random(481);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    // 突出女声高共振峰和竖琴拨弦，收柔玻璃音与气声的最高频。
    this.master = ctx.createBiquadFilter();
    this.master.type = 'peaking';
    this.master.frequency.value = 2950;
    this.master.Q.value = .85;
    this.master.gain.value = 3.7;
    const air = ctx.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = Math.min(6300, ctx.sampleRate * .46);
    air.Q.value = -3;
    const compressor = ctx.createDynamicsCompressor();
    this.master.connect(air).connect(compressor);
    compressor.threshold.value = -18;
    compressor.knee.value = 9;
    compressor.ratio.value = 3;
    compressor.attack.value = .01;
    compressor.release.value = .25;
    // 压缩后补偿输出电平。末级只保护意外重叠的峰值，正常峰值完全在线性区。
    const guard = ctx.createWaveShaper();
    guard.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = i / 2048 - 1;
      return Math.abs(x) <= .8 ? x : Math.sign(x) * (.8 + .08 * Math.tanh((Math.abs(x) - .8) / .08));
    });
    compressor.connect(gain(ctx, sheet.level)).connect(guard).connect(ctx.destination);
  }

  begin(now, t, live) {
    const ctx = this.ctx;
    this.live = live;
    this.bus = gain(ctx, this.sheet.cut ? arrivalFade(t) : 1);
    this.send = ctx.createConvolver();
    this.send.buffer = this.ir;
    this.send.connect(gain(ctx, .42)).connect(this.bus);
    this.gate = gain(ctx, live ? 0 : 1);
    this.bus.connect(this.gate).connect(this.master);
    if (live) this.gate.gain.setTargetAtTime(1, now, .015);
    this.sources = new Set();
    this.align(now, t);
    // 首次从循环附近进入，也要补上一圈未结束的音。
    for (const note of this.sheet.notes) {
      if (!this.sheet.cut) this.play(note, this.origin - this.sheet.duration + note.t, now);
      if (note.t < t) this.play(note, this.origin + note.t, now);
    }
  }

  align(now, t) {
    this.cursor = t;
    this.origin = now - t;
    if (this.sheet.cut && !this.live) {
      for (let i = 1; i <= 250; i++) {
        const x = i / 50;
        this.bus.gain.linearRampToValueAtTime(arrivalFade(x), this.origin + x);
      }
    }
  }

  schedule(until, now) {
    // 实时硬切的淡出也跟随画面，避免慢帧时总线先于镜头收净。
    if (this.sheet.cut && this.live) {
      this.bus.gain.setTargetAtTime(arrivalFade(now - this.origin), now, .015);
    }
    for (const note of this.sheet.notes) {
      if (note.t >= this.cursor && note.t < until) this.play(note, this.origin + note.t, now);
    }
    this.cursor = until;
  }

  halt(now) {
    const gate = this.gate;
    gate.gain.setTargetAtTime(0, now, .009);
    for (const s of this.sources) s.stop(now + .09);
    setTimeout(() => gate.disconnect(), 250);
  }

  play(note, start, now) {
    const ctx = this.ctx, when = Math.max(now, start), end = start + note.length;
    if (end <= when) return;
    const { part, frequency: f, velocity, pan } = note;
    const rand = random(note.seed);
    const out = ctx.createStereoPanner();
    out.pan.value = pan;
    // 错过起音时从当前包络接入，用短斜坡防止非零相位突入。
    let signal = out;
    if (when > start && this.live) {
      signal = gain(ctx, 0);
      signal.gain.setTargetAtTime(1, when, .004);
      out.connect(signal);
    }
    signal.connect(this.bus);
    signal.connect(this.send);
    const sources = this.sources;
    const run = node => {
      sources.add(node);
      node.onended = () => sources.delete(node);
      node.start(when);
      node.stop(end);
    };
    const amp = (level, decay = 0) => {
      const g = gain(ctx, 0);
      envelope(g.gain, when, when - start, note, level * velocity, decay);
      g.connect(out);
      return g;
    };
    if (MODES[part]) {
      for (const [ratio, level, decay] of MODES[part]) {
        const frequency = f * ratio;
        if (frequency >= ctx.sampleRate / 2) continue;
        const osc = ctx.createOscillator();
        osc.frequency.value = frequency;
        osc.connect(amp(level / (1 + (frequency / 5350) ** 6), decay));
        run(osc);
      }
      return;
    }

    const flute = part === 'flute', choir = part === 'choir';
    const g = amp(flute ? .146 : choir ? .084 : .042);
    for (const cents of flute ? [0] : choir ? [-10, -3, 4, 11] : [-6, 0, 6]) {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(tone(ctx, part, f, rand));
      osc.frequency.value = f;
      osc.detune.value = cents + rand() * 2 - 1;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 4.4 + rand() * 1.1;
      lfo.connect(gain(ctx, choir ? 8 : 5)).connect(osc.detune);
      osc.connect(g);
      run(lfo);
      run(osc);
    }
    if (flute || choir) {
      const breath = ctx.createBufferSource(), band = ctx.createBiquadFilter();
      breath.buffer = this.noise;
      breath.loop = true;
      band.type = 'bandpass';
      band.frequency.value = choir ? 3150 : f * 3.3;
      band.Q.value = 2;
      breath.connect(band).connect(gain(ctx, choir ? .22 : .16)).connect(g);
      run(breath);
    }
  }
}
