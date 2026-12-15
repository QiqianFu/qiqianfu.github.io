// 设置（语言 / 画质 / 清晰度）：存在 localStorage，同一个站点的所有页面共用（标题页改，白城、Rivendell、霍比屯都读）。
// 读写都包了 try/catch，读不到就用默认值。
//
// 清晰度（res）只管画布的像素数，不动模型：画布的像素宽高不超过所选档位的框（720p = 1280×720，宽、高都不超），
// 显示尺寸不变、由浏览器拉伸到窗口大小。默认 720p（最低档）。它只是上限：窗口本身更小、或页面自己的像素上限更低时，按更低的来。
// 地址参数 ?px= 固定画布像素（存剧照用）时不受它影响。

const KEY = 'white-city.settings';
const EVENT = 'lotr-settings';
const zh = typeof navigator !== 'undefined' && /^zh/i.test(navigator.language || '');
export const DEFAULTS = { lang: zh ? 'zh' : 'en', quality: 'high', res: '720' };
export const OPTIONS = {
  lang: [['zh', '中文'], ['en', 'English']],
  quality: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']],
  res: [['720', '720p'], ['1080', '1080p'], ['1440', '1440p'], ['2160', '4K']],
};
/** 每档清晰度的像素框（宽 × 高）。 */
const RES_BOX = { 720: [1280, 720], 1080: [1920, 1080], 1440: [2560, 1440], 2160: [3840, 2160] };

export function loadSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
  const out = { ...DEFAULTS };
  for (const k in OPTIONS) if (OPTIONS[k].some(([v]) => v === s[k])) out[k] = s[k];
  return out;
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 隐私模式等：不记也能用 */ }
  window.dispatchEvent(new CustomEvent(EVENT));
}

/** 设置变了就调用 cb（本页改的，或同站点别的标签页改的）。 */
export function onSettingsChange(cb) {
  window.addEventListener(EVENT, () => cb(loadSettings()));
  window.addEventListener('storage', (e) => { if (e.key === KEY) cb(loadSettings()); });
}

/**
 * 显示尺寸为 w × h（CSS 像素）的画布，按当前清晰度档位最多能用的像素比。
 * 页面用 Math.min(自己原来的像素比, 这个值)。
 */
export function resolutionCap(w, h) {
  const [bw, bh] = RES_BOX[loadSettings().res] || RES_BOX[DEFAULTS.res];
  return Math.min(bw / Math.max(w, 1), bh / Math.max(h, 1));
}
