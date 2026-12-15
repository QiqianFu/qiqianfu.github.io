// 启动页的片头（index.html 的 #title）：右侧旋转的金戒指和金色标题，左侧菜单（Choose a Scene / Settings / Contact Me）。
// 只在显示片头时才由 src/launch.js 动态加载（它带进 three.js 和 ring.js）；直接打开选场景（?scenes）时完全不加载。
// 戒指（含发光铭文）在 src/ring.js；设置的读写和清晰度档位在 src/settings.js（存 localStorage，各页共用）。
import { createRing } from './ring.js';
import { OPTIONS, loadSettings, saveSettings } from './settings.js';

const $ = (id) => document.getElementById(id);

/**
 * @param {{ onChoose: () => void }} opts  点 Choose a Scene 时调用（由启动页切到选场景界面）
 * @returns {{ show(): void, hide(): void, readonly active: boolean }}
 *   show()：显示片头并让戒指转起来；hide()：停掉戒指、释放它的 WebGL 上下文（选场景界面不需要它）。
 */
export function createTitle({ onChoose }) {
  const settings = loadSettings();
  let ring = null, active = false;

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

  window.addEventListener('keydown', (e) => {
    if (active && e.code === 'Escape' && panels.some((p) => !p.hidden)) closeAll();
  });
  $('mStart').addEventListener('click', () => { if (active) onChoose(); });

  return {
    show() {
      active = true;
      const c = document.createElement('canvas'); c.id = 'ring'; $('ringWrap').replaceChildren(c);   // 每次换一块新画布（旧的上下文已随 dispose 释放）
      ring = createRing(c);
      window.titleRing = ring;   // 调试：titleRing.still(秒) 返回戒指那一刻的 PNG
    },
    hide() {
      active = false; closeAll();
      if (ring) { ring.dispose(); ring = null; }
    },
    get active() { return active; },
  };
}
