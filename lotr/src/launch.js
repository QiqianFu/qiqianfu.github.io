// 站点启动页（index.html）：片头 → 选场景，在同一页里切换。
//   index.html            片头（魔戒、标题、菜单）；Choose a Scene → 选场景
//   index.html?scenes     直接进选场景（也认 #scenes）；各镜头页左上角的 ← Scenes 指向这里
// 选场景界面是 index.html 里现成的 HTML/CSS，不需要 JS 也能点；这里只管切换、语言和键盘。
// three.js / 戒指只在显示片头时才动态加载（src/title.js），直接进选场景时一个字节的 three.js 都不取；
// 任何场景（白城、Rivendell、霍比屯）的代码这里都不会加载。
import { loadSettings, onSettingsChange } from './settings.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const FADE = 600;   // 片头淡出的毫秒数（要和 index.html 里 #title 的 transition 一致）
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let title = null, view = null, busy = false;

// ---------------------------------------------------------------- 语言：带 data-en / data-zh 的元素换字；中文行（.zh 副题）只在中文下显示
function applyLang() {
  const lang = loadSettings().lang;
  root.lang = lang === 'zh' ? 'zh' : 'en';
  for (const el of document.querySelectorAll('[data-en][data-zh]')) el.textContent = el.dataset[lang === 'zh' ? 'zh' : 'en'];
  for (const el of document.querySelectorAll('#scenes .card .zh')) el.hidden = lang !== 'zh';
}
applyLang(); onSettingsChange(applyLang);

// ---------------------------------------------------------------- 视图切换
const wantScenes = () => new URLSearchParams(location.search).has('scenes') || location.hash === '#scenes';

async function showTitle() {
  view = 'title'; root.classList.add('v-title'); root.classList.remove('v-scenes');
  const t = $('title'); t.classList.remove('leaving', 'gone');
  if (!title) {
    try { title = (await import('./title.js')).createTitle({ onChoose: () => go('scenes', true) }); }
    catch (e) { console.error(e); go('scenes', false); return; }   // 戒指加载失败也不要把人堵在片头
  }
  if (view === 'title') { title.show(); $('mStart').focus({ preventScroll: true }); }
}

function showScenes() {
  view = 'scenes'; root.classList.add('v-scenes'); root.classList.remove('v-title');
  if (title && title.active) title.hide();
  window.scrollTo(0, 0);
  const first = document.querySelector('#scenes .card'); if (first) first.focus({ preventScroll: true });
}

/** 切到 'title' / 'scenes'；push = 写进浏览器历史（用后退键也能回片头）。 */
function go(to, push) {
  if (busy || view === to) return;
  if (push) history.pushState({ view: to }, '', to === 'scenes' ? '?scenes' : location.pathname);
  if (to === 'scenes') {
    if (reduced || view === null) return showScenes();
    busy = true; $('title').classList.add('leaving');
    setTimeout(() => { busy = false; showScenes(); }, FADE);
  } else showTitle();
}

$('toTitle').addEventListener('click', () => go('title', true));
window.addEventListener('popstate', () => { const to = wantScenes() ? 'scenes' : 'title'; if (to === 'scenes') { if (view !== 'scenes') showScenes(); } else if (view !== 'title') showTitle(); });
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && view === 'scenes' && !e.defaultPrevented) go('title', true);
});

if (wantScenes()) { view = null; showScenes(); } else showTitle();
