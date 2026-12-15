// Rivendell 的页面（rivendell.html）：?scene=valley | arrival | garden 选场景（缺省 valley）。
//   valley   图一：《护戒使者》里的山谷全景
//   arrival  图二：《霍比特人》里矮人到达时看到的那一面
//   garden   图三：比尔博闲逛的弧形平台、坐像、凉亭
// 每个场景是 ./<场景>/scene.js，导出 build(stage)（可以是 async），返回
//   { duration, match, update(t), camera(t, cam) }
//   duration 镜头长度（秒，循环）；match 是与参考图对构图的那一刻（秒）；update(t) 摆好会动的东西；camera(t, cam) 设机位、朝向、视角、近远裁剪面。
// 其余地址参数和控制台的 window.demo 见 stage.js。另有 demo.scene（场景名）、demo.shot（build 的返回值）。
import { createStage } from './stage.js';

const SCENES = ['valley', 'arrival', 'garden'];
const params = new URLSearchParams(location.search);
const name = SCENES.includes(params.get('scene')) ? params.get('scene') : 'valley';

try {
  const t0 = performance.now();
  const mod = await import(`./${name}/scene.js`);
  const stage = createStage(document.getElementById('view'));
  const shot = await mod.build(stage);
  stage.run({ duration: shot.duration || 0, update: shot.update || null, frameCamera: shot.camera || null });
  window.demo.scene = name; window.demo.shot = shot; window.demo.loadMs = Math.round(performance.now() - t0);
  if (params.has('t') === false && params.has('match')) window.demo.time(shot.match || 0);
  document.getElementById('status')?.classList.add('hide');
  import('./music/index.js').then(({ attachMusic }) => attachMusic(name, document.getElementById('sound')))
    .catch(err => console.warn('Rivendell music unavailable', err));
} catch (err) {
  console.error(err); window.__loadError = String(err && err.stack || err);
  const st = document.getElementById('status'); if (st) st.textContent = 'Failed to load: ' + (err && err.message || err);
}
