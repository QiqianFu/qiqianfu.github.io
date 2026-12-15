// 白城页（white-city.html）的标题界面：左侧菜单（Start / Settings / Contact Me）、右侧旋转的金戒指和金色标题、右上角音量。
// 白城的片子载入时就在后台建好，载完 Start 才能点；点 Start 开始播放（同一个事件里开始出声）。
// 选场景在启动页 index.html（不加载任何场景代码）；各页左上角的 ← Scenes 回到那里。
//
// 戒指（含发光铭文）在 src/ring.js。设置的读写和清晰度档位在 src/settings.js。
import { createRing } from './ring.js';
import { OPTIONS, loadSettings, saveSettings } from './settings.js';

export { DEFAULTS, OPTIONS, loadSettings } from './settings.js';

const $ = (id) => document.getElementById(id);

/**
 * @param {{ onStart: () => void }} opts  onStart 在点白城卡片的同一个事件里同步调用（浏览器只在用户手势里允许出声）。
 * @returns {{ ready(): void, status(text: string): void, readonly active: boolean, settings: object }}
 *   ready()：白城载完了，Start 可以点了。
 */
export function createTitle({ onStart }) {
  const root = $('title'), startBtn = $('mStart');
  const settings = loadSettings();
  let active = true, ready = false;
  const ring = createRing($('ring'));
  window.titleRing = ring;   // 调试：titleRing.still(秒) 返回戒指那一刻的 PNG

  // ---------------------------------------------------------------- 面板
  const panels = [$('pSettings'), $('pContact')];
  const open = (p) => { panels.forEach((q) => { q.hidden = q !== p; }); const b = p.querySelector('button'); if (b) b.focus(); };
  const closeAll = () => panels.forEach((q) => { q.hidden = true; });
  panels.forEach((p) => {
    p.addEventListener('click', (e) => { if (e.target === p || e.target.classList.contains('close')) closeAll(); });
  });
  $('mSettings').addEventListener('click', () => open($('pSettings')));
  $('mContact').addEventListener('click', () => open($('pContact')));

  for (const seg of document.querySelectorAll('#pSettings .seg')) {
    const key = seg.dataset.key;
    const paint = () => seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === settings[key])));
    for (const [v, label] of OPTIONS[key]) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.v = v; b.textContent = label;
      b.addEventListener('click', () => { settings[key] = v; saveSettings(settings); paint(); });
      seg.appendChild(b);
    }
    paint();
  }

  // 白城：在本页播放
  const play = () => {
    active = false;
    closeAll();
    onStart();
    document.body.classList.remove('titled');
    root.classList.add('leaving');
    setTimeout(() => { root.classList.add('gone'); ring.dispose(); }, 1200);
  };

  window.addEventListener('keydown', (e) => {
    if (!active || e.code !== 'Escape') return;
    if (panels.some((p) => !p.hidden)) closeAll();
  });

  startBtn.addEventListener('click', () => { if (active && ready) play(); });

  return {
    ready() { ready = true; startBtn.disabled = false; startBtn.textContent = 'Start'; startBtn.focus({ preventScroll: true }); },
    status(text) { if (!ready) startBtn.textContent = text; },
    get active() { return active; },
    settings,
  };
}

/**
 * 右上角音量：喇叭按钮（点一下静音 / 取消）+ 0–100 的滑条，默认 50。
 * @param {(v: number, muted: boolean) => void} apply  音量变化时调用（v 取 0–1）
 */
export function createVolume(apply, initial = 50) {
  const btn = $('volbtn'), slider = $('volslider'), num = $('volnum');
  let muted = false;
  slider.value = String(initial);
  const icon = (off) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fill-opacity="0.25"/>
      ${off ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'
        : '<path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>'}</svg>`;
  const paint = () => {
    const v = +slider.value;
    num.textContent = String(v);
    btn.innerHTML = icon(muted || v === 0);
    btn.setAttribute('aria-pressed', String(muted));
    apply(v / 100, muted);
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); muted = !muted; paint(); });
  slider.addEventListener('input', () => { if (muted && +slider.value > 0) muted = false; paint(); });
  // 滑条上的方向键不要传给镜头的逐帧控制
  slider.addEventListener('keydown', (e) => e.stopPropagation());
  paint();
  return {
    toggleMute() { muted = !muted; paint(); },
    get volume() { return +slider.value / 100; },
    get muted() { return muted; },
  };
}
