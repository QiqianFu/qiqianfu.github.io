import { Engine } from './engine.js';
import { score } from './scores.js';

export async function renderOffline(scene, { sampleRate = 48000, loops = 1 } = {}) {
  if (!Number.isSafeInteger(loops) || loops < 1) throw new RangeError('loops must be a positive integer');
  const sheet = score(scene);
  // loops 仍按画面圈数计。先预演一个完整音乐周期，让首帧带上跨界余音。
  const frames = Math.round(sheet.duration * loops * sampleRate);
  const warmup = Math.round(sheet.period * sampleRate);
  const ctx = new OfflineAudioContext(2, warmup + frames, sampleRate);
  const engine = new Engine(ctx, sheet);
  engine.begin(0, 0, false);
  for (let i = 0; i < 1 + Math.ceil(loops / sheet.laps); i++) {
    const now = i * sheet.period;
    if (i) engine.align(now, 0);
    engine.schedule(Math.min(sheet.period, ctx.length / sampleRate - now), now);
  }
  const rendered = await ctx.startRendering();
  const output = ctx.createBuffer(2, frames, sampleRate);
  for (let ch = 0; ch < 2; ch++) output.copyToChannel(rendered.getChannelData(ch).subarray(warmup), ch);
  return output;
}

const LOOKAHEAD = .2;
const MAX_STEP = .1; // stage.run 的 dt 上限
const CLOCK_JUMP = .5;
export function attachMusic(scene, button) {
  const sheet = score(scene);
  let ctx, engine, enabled = false, active = false, last, lastAudio, lastWall, frame;
  let advances = 0, lap = 0;
  let resyncs = 0, halts = 0;
  Object.defineProperty(window.demo, 'music', {
    enumerable: true,
    value: Object.freeze({
      get state() { return !enabled ? 'off' : active ? 'playing' : 'waiting'; },
      get contextState() { return ctx?.state ?? 'none'; },
      get lap() { return lap + 1; },
      get resyncs() { return resyncs; },
      get halts() { return halts; },
    }),
  });

  function halt() {
    if (!active) return;
    engine.halt(ctx.currentTime);
    halts++;
    active = false;
  }
  function stop() {
    halt();
    advances = 0;
  }
  function tick() {
    const t = window.demo.t, delta = t - last, now = ctx.currentTime;
    const wall = performance.now() / 1000;
    const elapsed = now - lastAudio, wallStep = wall - lastWall;
    const wrap = t === 0 && last < sheet.duration && last >= sheet.duration - MAX_STEP - 1e-6;
    lastAudio = now;
    // 高刷新率下，连续两帧可能读到同一个音频块，按音频实际推进的间隔比较。
    if (elapsed !== 0 || wallStep >= MAX_STEP) lastWall = wall;
    last = t;
    frame = requestAnimationFrame(tick);
    if (!(t >= 0 && t < sheet.duration) || ctx.state !== 'running' || document.hidden ||
        (!wrap && !(delta > 0 && delta <= MAX_STEP + 1e-6))) {
      stop();
      return;
    }
    // 分开镜头秒和乐句秒。暂停和恢复沿用当前圈，只有正常回零才推进乐句。
    if (wrap) lap = (lap + 1) % sheet.laps;
    const musicTime = lap * sheet.duration + t;
    if (!active) {
      // running 可能早于设备真正启动。用墙钟容纳慢帧，过滤启动时的停顿和跳变。
      if (elapsed <= 0) {
        if (wallStep >= MAX_STEP) advances = 0;
        return;
      }
      advances = Math.abs(elapsed - wallStep) < MAX_STEP ? advances + 1 : 0;
      if (advances < 3) return;
    } else if (wrap) {
      // 只重置游标和时间基准，已起音的声部、混响和压缩器持续工作。
      engine.align(now, musicTime);
    } else {
      if (elapsed <= 0) return;
      // 慢帧被舞台截掉的时间不算跳转。只移动尚未排程的音，不重触发长音。
      if (delta >= MAX_STEP - 1e-6) engine.origin += Math.max(0, elapsed - MAX_STEP);
      const drift = now - engine.origin - musicTime;
      // 画面仍连续时，设备停顿后追上或单次跳时只修正后续音符的时间基准。
      if (Math.abs(drift) > CLOCK_JUMP) engine.origin = now - musicTime;
      else engine.origin += drift * (1 - Math.exp(-elapsed / .18));
    }
    if (!active) {
      engine.begin(now, musicTime, true);
      resyncs++;
      active = true;
    }
    engine.schedule(Math.min((lap + 1) * sheet.duration, musicTime + LOOKAHEAD), now);
  }
  function toggle(on) {
    enabled = on;
    button.textContent = on ? '♪ On' : '♪ Sound';
    button.setAttribute('aria-pressed', String(on));
    cancelAnimationFrame(frame);
    if (!on) return stop();
    ctx ??= new AudioContext();
    ctx.resume().catch(fail);
    engine ??= new Engine(ctx, sheet);
    lastAudio = ctx.currentTime;
    lastWall = performance.now() / 1000;
    last = window.demo.t;
    frame = requestAnimationFrame(tick);
  }
  function fail(error) {
    toggle(false);
    console.warn('Rivendell music unavailable', error);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  button.onclick = () => {
    try { toggle(!enabled); } catch (error) { fail(error); }
  };
  button.hidden = false;
}
