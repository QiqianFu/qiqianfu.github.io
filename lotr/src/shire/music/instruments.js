import { Engine } from '../../rivendell/music/engine.js';
import { BEATS, END } from '../shots/timeline.js';

const fadeStart = BEATS.gate.halt + (END - BEATS.gate.halt) * .32;
const fadeEnd = END - .055;

// cut 保持关闭，绕开幽谷 arrival 专用的五秒包络。乐谱不含跨圈的音。
export class ShireEngine extends Engine {
  constructor(ctx, sheet) {
    super(ctx, sheet);
    // 抬起哨与弓的分音，保留基音，避免集中增强弓噪。
    this.master.type = 'highshelf';
    this.master.frequency.value = 1050;
    this.master.gain.value = 5;
  }

  begin(now, t, live) {
    super.begin(now, t, live);
    if (!live) {
      this.bus.gain.setValueAtTime(1, this.origin + fadeStart);
      this.bus.gain.linearRampToValueAtTime(0, this.origin + fadeEnd);
    }
  }

  schedule(until, now) {
    if (this.live) {
      const left = fadeEnd - (now - this.origin);
      this.bus.gain.setTargetAtTime(Math.max(0, Math.min(1, left / (fadeEnd - fadeStart))), now, .014);
    }
    super.schedule(until, now);
  }

  play(note, start, now) {
    const { part, length, frequency, velocity, pan, seed } = note;
    if (part === 'harp' || part === 'strings') return super.play(note, start, now);
    const ctx = this.ctx, when = Math.max(start, now), age = when - start;
    if (age >= length) return;

    const out = ctx.createStereoPanner(), env = ctx.createGain();
    out.pan.value = pan;
    env.connect(out);
    out.connect(this.bus);
    out.connect(this.send);
    const sources = this.sources;
    function run(node) {
      sources.add(node);
      node.onended = () => sources.delete(node);
      node.start(when);
      node.stop(start + length);
    }
    if (part === 'drum') {
      // 圆膜的前三个振型，边击提高第二振型比重。每次重入都从当前衰减位置开始。
      const rim = frequency > 180;
      for (const [ratio, weight, decay] of [[1, 1, 4], [1.594, rim ? .67 : .38, 6], [2.136, .26, 8]]) {
        const mode = ctx.createOscillator(), level = ctx.createGain();
        mode.frequency.value = frequency * ratio;
        level.gain.setValueAtTime(0, when);
        for (let i = 1; i <= 48; i++) {
          const t = age + (length - age) * i / 48;
          const shape = Math.min(1, t / .006, (length - t) / .018);
          level.gain.linearRampToValueAtTime(.061 * velocity * weight * shape *
            Math.exp(-decay * t / length), start + t);
        }
        mode.connect(level).connect(env);
        run(mode);
      }
      return;
    }
    const bass = part === 'bass', bow = part === 'fiddle';
    const osc = ctx.createOscillator();
    const harmonics = bass ? [0, 1, .56, .27] :
      bow ? [0, 1, .78, .53, .37, .23, .25, .12, .08, .055, .04, .03] :
        [0, 1, .34, .19, .084, .04];
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics));
    osc.frequency.value = frequency;
    const gain = velocity * (bass ? .116 : bow ? .19 : .14);
    const attack = Math.min(length * .24, bass ? .011 : bow ? .067 : .042);
    const release = Math.min(length * .36, bass ? .17 : .12);
    // 起音略低，长音后半才揉弦。跳转时沿原来的音高曲线和强度继续。
    env.gain.setValueAtTime(0, when);
    const steps = Math.ceil((length - age) / .006);
    for (let i = 0; i <= steps; i++) {
      const t = age + (length - age) * i / steps;
      const vibrato = Math.sin(2 * Math.PI * (4.9 + seed % 7 * .11) * t);
      const depth = Math.min(1, Math.max(0, (t - .1) / .22));
      const cents = bass ? 0 :
        (bow ? 15 : 5) * vibrato * depth - (bow ? 27 : 16) * Math.exp(-42 * t);
      if (!i) osc.detune.setValueAtTime(cents, when);
      else osc.detune.linearRampToValueAtTime(cents, start + t);
      if (!i) continue;
      const shape = Math.min(1, t / attack) * Math.min(1, (length - t) / release);
      const body = bass ? Math.exp(-3 * t / length) : 1 - .13 * t / length + .04 * vibrato;
      env.gain.linearRampToValueAtTime(gain * body * shape, start + t);
    }
    osc.connect(env);
    run(osc);
    if (!bass) {
      const air = ctx.createBufferSource(), band = ctx.createBiquadFilter(), mix = ctx.createGain();
      air.buffer = this.noise;
      air.loop = true;
      band.type = 'bandpass';
      band.frequency.value = bow ? 2350 : frequency * 3;
      band.Q.value = 2;
      mix.gain.value = bow ? .083 : .14;
      air.connect(band).connect(mix).connect(env);
      run(air);
    }
  }
}
