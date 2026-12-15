// Rivendell 各场景的公共舞台：渲染器、太阳 + 天光 + 阴影图、天空与空气透视、白模材质、尺寸约定、存图与换机位的工具。
// 三个场景（valley 图一的山谷全景、arrival 图二的矮人到达、garden 图三的平台与坐像）都用它，放到一起时尺寸和明暗才一致。
//
// 现阶段是"白模"：不贴图、不做细节，只有下面 MAT / TINT 里的几档分类色，靠体量、分布、明暗读画面。
// 光照用 three.js 自带的平行光 + 天光 + 阴影图；天空、雾、HDR 合成（色调映射）在 air.js（createAir），这里只管渲染器、时钟和工具。
// 材质只输出线性的受光颜色：不要自己做色调映射、不要自己转 sRGB（见 air.js 开头的说明）。
// 坐标：米，y 向上。一切必须是时间 t 的函数（无状态）：同一秒无论怎么跳过去，画出来的图要相同。不要用 Math.random。
import * as THREE from 'three';
import { resolutionCap, onSettingsChange } from '../settings.js';
import { createAir } from './air.js';

export { mergeGeometries, shadowed, rng } from '../street/stage.js';

export const ASPECT = 2.39;

/** 尺寸约定（米）。三个场景都按这张表来。 */
export const DIM = {
  human: 1.8,        // 成年人（精灵略高，约 1.9）
  hobbit: 1.07,      // 霍比特人
  dwarf: 1.35,       // 矮人
  storey: 4.2,       // 层高（精灵的房子空间高）
  column: 0.25,      // 细柱的直径；高径比 1:15 – 1:20
  columnH: 4.5,      // 常见的柱高
  tread: 0.45,       // 台阶踏面（宽而浅）
  riser: 0.12,       // 台阶踢面
  rail: 1.0,         // 栏杆高
  roofPitch: 55,     // 屋顶坡度（度），50 – 60
};

const mat = (r, g, b, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), roughness: 0.95, metalness: 0, ...o });
const flat = (r, g, b, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide, ...o });
/** 白模材质（线性反照率）。按"这是什么东西"分类上色，不要另造颜色：各场景只用这几档，放到一起才统一。 */
export const MAT = {
  rock: mat(0.55, 0.54, 0.50),                                    // 受光的峭壁、岩岬：浅灰
  rockDark: mat(0.24, 0.23, 0.21),                                // 湿的、背阴的岩石，谷底
  ground: mat(0.28, 0.27, 0.18),                                  // 土、草坡、林下
  stone: mat(0.78, 0.74, 0.64),                                   // 建筑的墙、柱、桥、雕像：暖象牙
  paving: mat(0.56, 0.55, 0.53),                                  // 石铺地面、台阶
  roof: mat(0.40, 0.48, 0.50, { side: THREE.DoubleSide }),        // 屋面：青灰
  wood: mat(0.40, 0.27, 0.15),                                    // 木作
  metal: mat(0.28, 0.40, 0.36, { roughness: 0.7 }),               // 花格、栏杆的金属：铜绿
  dark: mat(0.03, 0.03, 0.03, { roughness: 1 }),                  // 门窗洞深处
  tree: mat(1, 1, 1),                                             // 树：颜色由每个实例给（见 TINT 和 kit.js 的 trees）
  figure: mat(0.35, 0.30, 0.26),                                  // 人物替身
  water: flat(0.90, 0.94, 0.96),                                  // 瀑布、白水：不受光，雾照常起作用
  mist: flat(1.0, 1.0, 1.0, { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.FrontSide }),   // 水雾团（单面，免得球的背面透出棱线）
};
/** 树冠的分类色（线性）。秋色集中在建筑周围，外圈是深色针叶林。 */
export const TINT = {
  conifer: [0.050, 0.095, 0.060],
  coniferLit: [0.095, 0.160, 0.085],
  green: [0.170, 0.260, 0.085],
  yellowGreen: [0.420, 0.450, 0.110],
  gold: [0.760, 0.560, 0.110],
  orange: [0.720, 0.330, 0.075],
  red: [0.500, 0.140, 0.060],
  rust: [0.380, 0.200, 0.090],
};

/**
 * 建舞台。地址参数：?t=秒 定格；?px=1686 固定画布像素宽度（存图用）；?eye=x,y,z&look=x,y,z&fov=30 自定义机位；
 *           ?ref=1&mix=0.5 把参考图 N 半透明叠在画面上对构图（只在页面上显示，demo.still 存下的图里没有它）。
 *           ?ss=1.5 超采样倍数（画布像素再乘这么多，显示尺寸不变；看清晰度用）。
 * 返回 { renderer, scene, camera, params, run({...}) }，以及 air.js 挂上来的 sun、hemi、sky、setSun、setAir、airGLSL、render、target、time。
 *   stage.time = { value: 秒 }：当前这一帧的时间。自写着色器里随时间动的东西（水流、风）把它当 uniform 用，就仍然是 t 的纯函数。
 * run 之后控制台有 window.demo：
 *   await demo.still('名字', 秒)            把那一秒的画面存成 docs/stills/<名字>.png（名字只能用字母、数字、_ . -）
 *   await demo.sheet('名字', [秒…], 列数)   把若干时刻拼成一张图存下来（看运镜是否连贯）
 *   demo.view(eye, look, fov, { up, near, far }) / demo.view(null)   换机位 / 换回（正俯视时给 up，比如 [0, 0, -1]）
 *   demo.ref(n, mix, wipe) / demo.ref(0)   叠参考图 n：mix 是不透明度；wipe（0..1）只在画面左边这么宽的一条里显示参考图
 *   demo.time(秒)、demo.play()、demo.t、demo.info()（上一帧的绘制次数与三角形数）、demo.bench(秒, 帧数)（一帧多少毫秒）
 * 空格播放 / 暂停，← → 逐帧。
 */
export function createStage(canvas, opts = {}) {
  const params = new URLSearchParams(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    const log = (gl.getShaderInfoLog(vs) || '') + (gl.getShaderInfoLog(fs) || '') + (gl.getProgramInfoLog(program) || '');
    console.error('SHADER ERROR\n' + log); window.__shaderError = log;
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(25, ASPECT, 1, 6000);
  const stage = { renderer, scene, camera, params };
  createAir(stage, opts);   // 挂上 sun、hemi、sky、setSun、setAir、airGLSL、render、target、time

  const SS = Math.min(3, Math.max(0.25, +(params.get('ss') || 1)));
  const resize = () => {
    let w = Math.max(window.innerWidth, 320), h = w / ASPECT;
    if (h > Math.max(window.innerHeight, 134)) { h = Math.max(window.innerHeight, 134); w = h * ASPECT; }
    if (params.has('px')) {
      const pw = +params.get('px') || 1686, ph = Math.round(pw / ASPECT);
      renderer.setPixelRatio(1); renderer.setSize(Math.round(pw * SS), Math.round(ph * SS), false);
      canvas.style.width = Math.round(w) + 'px'; canvas.style.height = Math.round(h) + 'px';
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, resolutionCap(w, h)) * SS); renderer.setSize(Math.round(w), Math.round(h), true);
    }
  };
  resize(); window.addEventListener('resize', resize); onSettingsChange(resize);   // 清晰度档位见 src/settings.js

  // 参考图叠加（只是页面上的一个 <img>，不进画布）
  const refImg = document.getElementById('ref');
  const setRef = (n, mix = 0.5, wipe = 1) => {
    if (!refImg) return;
    if (!n) { refImg.style.display = 'none'; return; }
    refImg.src = `./.cache/reference/rivendell-ref-${n}.png`;
    refImg.style.opacity = String(mix);
    refImg.style.clipPath = wipe < 1 ? `inset(0 ${(100 - wipe * 100).toFixed(2)}% 0 0)` : 'none';
    refImg.style.display = 'block';
  };

  stage.setRef = setRef;

  // external = true：只返回 draw(t)，不跑自己的时钟、不挂 window.demo 和键盘、不认 ?t= ?eye=（别的页面把这个镜头接进自己的时间线时用）。
  stage.run = ({ duration = 0, update = null, frameCamera = null, external = false } = {}) => {
    let override = !external && params.has('eye') ? { eye: params.get('eye').split(',').map(Number), look: (params.get('look') || '0,1,0').split(',').map(Number), fov: +(params.get('fov') || 30) } : null;
    let time = params.has('t') ? +params.get('t') : 0, playing = duration > 0 && !params.has('t') && !override, last = performance.now();
    const eye = new THREE.Vector3(), look = new THREE.Vector3();
    const draw = (t) => {
      stage.time.value = t;
      if (update) update(t);
      if (frameCamera) frameCamera(t, camera);
      if (override) {
        eye.set(...override.eye); look.set(...override.look);
        camera.position.copy(eye); camera.up.set(...(override.up || [0, 1, 0])); camera.lookAt(look); camera.fov = override.fov;
        if (override.near) camera.near = override.near;
        if (override.far) camera.far = override.far;
      }
      camera.aspect = ASPECT; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      stage.render(scene, camera);
    };
    if (external) return draw;
    if (params.has('ref')) setRef(+params.get('ref'), +(params.get('mix') || 0.5), +(params.get('wipe') || 1));
    const loop = (now) => {
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
      if (playing) { time += dt; if (duration > 0 && time >= duration) time = 0; }
      draw(time);
      requestAnimationFrame(loop);
    };
    const post = async (name, source) => {
      const blob = await new Promise((r) => source.toBlob(r, 'image/png'));
      return (await fetch('/__shot/' + name + '.png', { method: 'POST', body: blob })).status;
    };
    window.demo = {
      stage,
      get t() { return time; },
      time: (t) => { playing = false; time = t; draw(time); },
      play: () => { playing = true; },
      view: (e, l, f = 30, o = {}) => { override = e ? { eye: e, look: l, fov: f, ...o } : null; draw(time); },
      ref: setRef,
      info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
      still: async (name, t = time) => { playing = false; time = t; draw(time); return post(name, canvas); },
      sheet: async (name, times, cols = 4) => {
        playing = false;
        const w = Math.round(canvas.width / 2), h = Math.round(canvas.height / 2), rows = Math.ceil(times.length / cols);
        const c2 = document.createElement('canvas'); c2.width = w * cols; c2.height = h * rows;
        const g = c2.getContext('2d'); g.font = '20px ui-monospace, Menlo, monospace';
        times.forEach((t, i) => {
          time = t; draw(t);
          const x = (i % cols) * w, y = Math.floor(i / cols) * h;
          g.drawImage(canvas, x, y, w, h);
          g.fillStyle = '#000'; g.fillText(t.toFixed(2) + ' s', x + 9, y + 25); g.fillStyle = '#fff'; g.fillText(t.toFixed(2) + ' s', x + 8, y + 24);
        });
        return post(name, c2);
      },
      bench: (t = time, n = 40) => {
        playing = false; time = t;
        const gl = renderer.getContext(), px = new Uint8Array(4);
        const go = (k) => { for (let i = 0; i < k; i++) draw(t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
        go(3); const t0 = performance.now(); go(n);
        return +((performance.now() - t0) / n).toFixed(2);
      },
    };
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { playing = !playing; e.preventDefault(); }
      else if (e.code === 'ArrowRight') { playing = false; time += 1 / 24; }
      else if (e.code === 'ArrowLeft') { playing = false; time = Math.max(0, time - 1 / 24); }
    });
    draw(time);
    requestAnimationFrame(loop);
    return draw;
  };
  return stage;
}
