// 性能分析的工具：分项开关、分项计时。对外接口（street-page.js 只用这些）：
//   attachProfiler(ctx)   ctx = { stage, set, facade, crowd, horse, demo }；往 demo 上挂 demo.profile（见下）。
//
// 不调用时什么也不做：attachProfiler 只记下载入用时、挂上函数，不改场景、不加每帧的开销。
// 每个测量函数结束时把它临时改过的东西（visible、castShadow、阴影图、画布尺寸、renderer.info.autoReset、
// 包在 shadowMap.render 外面的计时）全部恢复，并按原来的时刻重画一帧，所以调用之后画面与调用之前相同。
//
// 控制台用法（都返回普通对象，可以直接 JSON.stringify）：
//   demo.profile.census(t = 3.7)
//       一帧的构成：每个子系统（set 布景 / facade 立面 / crowd 人群 / horse 马）的网格、材质、三角形、骨架、骨头、
//       投影的网格数；以及真的画一帧数出来的绘制次数和三角形（主画面一遍、阴影一遍分开）。计数是确定的，不受别人占用显卡影响。
//   demo.profile.cpu(t = 3.7, n = 200)
//       每帧 JS 时间的分项（毫秒，n 次的平均）：马的姿势、人群的姿势、机位、场景矩阵更新、骨架（骨骼矩阵）更新、
//       renderer.render 本身（含阴影一遍）、render 里阴影一遍的 CPU 部分。每次之间用 readPixels 等显卡空下来（不计时）。
//   await demo.profile.gpu(t = 3.7, n = 30)
//       用 EXT_disjoint_timer_query_webgl2 量显卡上阴影一遍、主画面一遍各多少毫秒（n 帧的中位数）。
//       扩展不可用时返回 { supported: false }。别的页面同时在用显卡时读数会偏高，只做同一时刻的相对比较。
//   await demo.profile.ab(variants, { t, n, rounds, timer })
//       交替开关量差值。variants 是 { 名字: { on(), off() } } 或下面内置开关的名字数组；每个开关按 关-开-关-开… 交替
//       rounds 轮（缺省 3），每轮各画 n 帧（缺省 30），返回每轮的读数、开 / 关的中位数和差值。
//       timer = true（缺省，扩展可用时）用显卡计时；false 用 demo.bench 那种"连画 n 帧、读一个像素逼同步"的墙钟。
//       内置开关（demo.profile.toggles 里，off() 是"去掉这一项"）：
//         'set' 'facade' 'crowd' 'horse'           整个子系统不画（主画面和阴影都不画）
//         'shadowPass'                              阴影图这一帧不重画（沿用上一帧的阴影图 = 静态阴影缓存的上限收益）
//         'castSet' 'castFacade' 'castCrowd' 'castHorse'   这一项不进阴影一遍（仍在主画面里）
//   demo.profile.timeline(times, n = 20)
//       各时刻的绘制次数、三角形、显卡时间（阴影 / 主画面）。缺省 times = [0.5, 1, 2.5, 3.7, 4.2, 5.2, 6.5, 7.5]。
//   await demo.profile.shadowSize([4096, 2048, 1024], { t, n, rounds })   阴影图分辨率换着量（量完换回原尺寸）
//   await demo.profile.pixels([1600, 2400, 3200], { t, n, rounds })       画布像素宽度换着量（量完换回原尺寸）
//   demo.profile.load()   载入：从导航开始到 attachProfiler 被调用（布景、立面、人、马都建好、第一帧已经提交）的毫秒数，
//                         以及各模块文件的下载用时。更细的分段要在 street-page.js 里打点（见 docs/street-performance.md）。
//   await demo.profile.report(t = 3.7)   census + cpu + gpu 一次做完，返回一个对象（console.table 友好）。
import * as THREE from 'three';
import { camera as shotCamera, horseL, horseV } from './shot.js';

export function attachProfiler(ctx) {
  const tAttach = performance.now();
  const { stage, set, facade, crowd, horse, demo } = ctx;
  if (!demo) return;
  const R = stage.renderer, scene = stage.scene, gl = R.getContext();
  const SUB = { set: set && set.group, facade: facade && facade.group, crowd: crowd && crowd.group, horse: horse && horse.root };
  const subs = () => Object.entries(SUB).filter(([, g]) => g);
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const px = new Uint8Array(4);
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const median = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : NaN; };
  const r3 = (x) => +x.toFixed(3);
  const draw = (t) => demo.time(t);                     // stage 的 draw：update + 机位 + render
  const restoreFrame = () => { R.shadowMap.needsUpdate = true; draw(demo.t); };

  // ---------------------------------------------------------------- 构成
  function census(t = 3.7) {
    const rows = {};
    for (const [name, g] of subs()) {
      const mats = new Set(), skels = new Set(); let meshes = 0, skinned = 0, tris = 0, cast = 0, nodes = 0, culled = 0;
      g.traverse((o) => {
        nodes++;
        if (!o.isMesh || !o.visible) return;            // 不可见的网格不算（合批后原来的部件网格只当骨头用）
        meshes++; if (o.isSkinnedMesh) { skinned++; skels.add(o.skeleton); }
        if (o.castShadow) cast++;
        if (o.frustumCulled) culled++;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
        const geo = o.geometry, inst = geo.isInstancedBufferGeometry && Number.isFinite(geo.instanceCount) ? geo.instanceCount : 1;   // 实例化的几何体乘上实例数
        tris += inst * (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
      });
      let bones = 0; skels.forEach((s) => { bones += s.bones.length; });
      // 人群用实例化蒙皮时没有 SkinnedMesh：骨头数按"人数 × 每人的骨头数"算
      if (name === 'crowd' && crowd && crowd.batch && crowd.batch.mode === 'instanced' && !skels.size) bones = crowd.people.reduce((a, p) => a + (p.fig && p.fig.bones ? p.fig.bones.length : 22), 0);
      rows[name] = { nodes, meshes, skinned, materials: mats.size, triangles: Math.round(tris), skeletons: skels.size, bones, castShadow: cast, frustumCulled: culled };
    }
    // 真画一帧数绘制次数：总数（含阴影）、只有主画面（阴影这一帧不重画）、每个子系统单独
    const info = R.info.render, count = (shadow) => {
      R.shadowMap.autoUpdate = shadow; R.shadowMap.needsUpdate = false;
      draw(t); const c = { calls: info.calls, triangles: info.triangles };
      R.shadowMap.autoUpdate = true; return c;
    };
    const vis = subs().map(([, g]) => g.visible);
    const frame = { total: count(true), main: count(false) };
    frame.shadow = { calls: frame.total.calls - frame.main.calls, triangles: frame.total.triangles - frame.main.triangles };
    for (const [name, g] of subs()) {
      subs().forEach(([, h]) => { h.visible = h === g; });
      const a = count(true), m = count(false);
      rows[name].drawMain = m.calls; rows[name].drawShadow = a.calls - m.calls; rows[name].trisMain = m.triangles; rows[name].trisShadow = a.triangles - m.triangles;
    }
    subs().forEach(([, h], i) => { h.visible = vis[i]; });
    restoreFrame();
    return { t, subsystems: rows, frame, programs: R.info.programs.length, memory: { ...R.info.memory }, canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight], samples: gl.getParameter(gl.SAMPLES), shadowMap: stage.sun.shadow.mapSize.x };
  }

  // ---------------------------------------------------------------- CPU 分项
  function cpu(t = 3.7, n = 200) {
    const cam = { eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 25 }, rider = { x: 0, y: 0, z: 0, l: 0, v: 0 };
    const skels = new Set(); scene.traverse((o) => { if (o.isSkinnedMesh) skels.add(o.skeleton); });
    const seg = { horsePose: 0, crowdUpdate: 0, camera: 0, matrixWorld: 0, skeletons: 0, render: 0, renderNoShadow: 0 };
    const time = (k, f) => { const a = performance.now(); f(); seg[k] += performance.now() - a; };
    const C = stage.camera;
    // 先摆一次、画一次（编译、上传都已完成）
    draw(t); sync();
    for (let i = 0; i < n; i++) {
      const tt = t + (i % 2) * 1e-4;              // 交替两个极近的时刻：姿势真的要重算，但画面几乎不变
      if (horse) time('horsePose', () => horse.pose(tt));
      if (crowd) time('crowdUpdate', () => { const l = horseL(tt), p = set.path(l); rider.x = p.x; rider.y = p.y + 2.3; rider.z = p.z; rider.l = l; rider.v = horseV(tt); crowd.update(tt, rider); });
      time('camera', () => { shotCamera(tt, set, cam); C.position.copy(cam.eye); C.up.set(0, 1, 0); C.lookAt(cam.look); C.fov = cam.fov; C.updateProjectionMatrix(); C.updateMatrixWorld(); });
      time('matrixWorld', () => scene.updateMatrixWorld());
      time('skeletons', () => skels.forEach((s) => s.update()));
      sync();
      // render：scene.updateMatrixWorld 会在 render 里再做一遍（矩阵已是新的，仍要遍历 + 重组局部矩阵），这里如实计入
      R.shadowMap.autoUpdate = (i % 2) === 0; R.shadowMap.needsUpdate = false;
      time(R.shadowMap.autoUpdate ? 'render' : 'renderNoShadow', () => R.render(scene, C));
      R.shadowMap.autoUpdate = true;
      sync();
    }
    const out = {};
    for (const k of ['horsePose', 'crowdUpdate', 'camera', 'matrixWorld', 'skeletons']) out[k] = r3(seg[k] / n);
    out.render = r3(seg.render / (n / 2)); out.renderNoShadow = r3(seg.renderNoShadow / (n / 2));
    out.shadowPassCPU = r3(out.render - out.renderNoShadow);
    out.frameJS = r3(out.horsePose + out.crowdUpdate + out.camera + out.render);
    out.note = 'ms/帧，n 次平均。render 含它自己的 updateMatrixWorld 与骨架更新；matrixWorld、skeletons 是单独再做一遍的耗时，用来看 render 里这两步各占多少。frameJS = 马 + 人 + 机位 + render。';
    out.skeletonCount = skels.size;
    restoreFrame();
    return out;
  }

  /** renderer.render 的 JS 时间（含阴影一遍）开 / 关交替：每个开关 n 次（偶数次开、奇数次关），每次前后用 readPixels 等显卡空下来。 */
  function cpuAB(variants, opt = {}) {
    const t = opt.t ?? 3.7, n = opt.n ?? 200;
    if (Array.isArray(variants)) variants = Object.fromEntries(variants.map((k) => [k, toggles[k]]));
    const out = { t, n, note: 'renderer.render 的 JS 毫秒（n/2 次平均）', results: {} };
    draw(t); sync();
    for (const [name, v] of Object.entries(variants)) {
      let on = 0, off = 0;
      try {
        for (let i = 0; i < n; i++) {
          if (i % 2) v.off(); else v.on();
          sync(); const a = performance.now(); R.render(scene, stage.camera); const d = performance.now() - a;
          if (i % 2) off += d; else on += d;
        }
      } finally { v.on(); }
      out.results[name] = { on: r3(on / (n / 2)), off: r3(off / (n / 2)), cost: r3((on - off) / (n / 2)) };
    }
    restoreFrame();
    return out;
  }

  // ---------------------------------------------------------------- 显卡计时
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** 画 n 帧，每帧用两个查询分别量阴影一遍和主画面一遍。返回 { shadow:[ms], main:[ms] }（被 disjoint 打断的丢弃）。 */
  async function timed(t, n, before = null) {
    const sm = R.shadowMap, orig = sm.render, qs = [];
    let cur = null;
    sm.render = function (...a) {
      if (!(sm.enabled && (sm.autoUpdate || sm.needsUpdate))) return orig.apply(this, a);
      gl.beginQuery(ext.TIME_ELAPSED_EXT, cur.s); const r = orig.apply(this, a); gl.endQuery(ext.TIME_ELAPSED_EXT);
      cur.hasS = true; gl.beginQuery(ext.TIME_ELAPSED_EXT, cur.m); cur.open = true; return r;
    };
    try {
      for (let i = 0; i < n; i++) {
        cur = { s: gl.createQuery(), m: gl.createQuery(), hasS: false, open: false, i };
        if (before) before(i);
        const draw2 = () => draw(t);
        // 阴影一遍关掉时 shadowMap.render 直接返回，主画面的查询在这里开
        if (!(sm.autoUpdate || sm.needsUpdate)) { gl.beginQuery(ext.TIME_ELAPSED_EXT, cur.m); cur.open = true; }
        draw2();
        if (!cur.open) { gl.beginQuery(ext.TIME_ELAPSED_EXT, cur.m); }
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        qs.push(cur);
        if (i % 8 === 7) sync();
      }
    } finally { sm.render = orig; }
    sync();
    const out = { shadow: [], main: [], frames: [] };
    for (const q of qs) {
      for (let k = 0; k < 200 && !gl.getQueryParameter(q.m, gl.QUERY_RESULT_AVAILABLE); k++) await wait(5);
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (!disjoint) {
        const s = q.hasS ? gl.getQueryParameter(q.s, gl.QUERY_RESULT) / 1e6 : 0, m = gl.getQueryParameter(q.m, gl.QUERY_RESULT) / 1e6;
        if (q.hasS) out.shadow.push(s);
        out.main.push(m); out.frames.push({ i: q.i, s, m });
      }
      gl.deleteQuery(q.s); gl.deleteQuery(q.m);
    }
    return out;
  }
  async function gpu(t = 3.7, n = 30) {
    if (!ext) return { supported: false };
    draw(t); sync();
    const r = await timed(t, n);
    restoreFrame();
    const s = median(r.shadow), m = median(r.main);
    return { supported: true, t, shadow: r3(s), main: r3(m), total: r3(s + m), samples: r.main.length, note: '显卡毫秒，中位数；别的页面同时渲染时偏高' };
  }
  /** 一次测量：显卡计时（阴影 + 主画面之和的中位数）或墙钟。 */
  async function measure(t, n, timer) {
    if (timer) { const r = await timed(t, n); const s = r.shadow.length ? median(r.shadow) : 0; return { total: s + median(r.main), shadow: s, main: median(r.main) }; }
    return { total: demo.bench(t, n) };
  }

  // ---------------------------------------------------------------- 交替开关
  const toggles = {};
  for (const [name, g] of subs()) toggles[name] = { on: () => { g.visible = true; }, off: () => { g.visible = false; } };
  toggles.shadowPass = { on: () => { R.shadowMap.autoUpdate = true; }, off: () => { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; } };
  const castToggle = (g) => {
    const list = []; g.traverse((o) => { if (o.isMesh && o.castShadow) list.push(o); });
    return { on: () => list.forEach((o) => { o.castShadow = true; }), off: () => list.forEach((o) => { o.castShadow = false; }) };
  };
  for (const [name, g] of subs()) toggles['cast' + name[0].toUpperCase() + name.slice(1)] = castToggle(g);

  async function ab(variants, opt = {}) {
    const t = opt.t ?? 3.7, n = opt.n ?? 30, rounds = opt.rounds ?? 3, timer = (opt.timer ?? true) && !!ext;
    if (Array.isArray(variants)) variants = Object.fromEntries(variants.map((k) => [k, toggles[k]]));
    const out = { t, n, rounds, method: timer ? 'timer-query' : 'wall+readPixels', results: {} };
    draw(t); sync();
    for (const [name, v] of Object.entries(variants)) {
      const on = [], off = [];
      try {
        for (let k = 0; k < rounds; k++) {
          v.off(); R.shadowMap.needsUpdate = true; draw(t); sync(); off.push(await measure(t, n, timer));
          v.on(); R.shadowMap.needsUpdate = true; draw(t); sync(); on.push(await measure(t, n, timer));
        }
      } finally { v.on(); }
      const mOn = median(on.map((x) => x.total)), mOff = median(off.map((x) => x.total));
      const rec = { on: on.map((x) => r3(x.total)), off: off.map((x) => r3(x.total)), medOn: r3(mOn), medOff: r3(mOff), cost: r3(mOn - mOff) };
      if (timer) { rec.shadowOn = r3(median(on.map((x) => x.shadow))); rec.shadowOff = r3(median(off.map((x) => x.shadow))); rec.mainOn = r3(median(on.map((x) => x.main))); rec.mainOff = r3(median(off.map((x) => x.main))); }
      out.results[name] = rec;
    }
    restoreFrame();
    return out;
  }

  /**
   * 逐帧交替（需要显卡计时）：同一批里偶数帧"开"、奇数帧"关"，各 n 帧，重复 rounds 批。别人占用显卡造成的慢漂移
   * 对开、关两边影响相同，比整批交替稳得多。报告中位数和第 20 百分位（被别人插队时读数只会变大，低分位更接近真值）。
   */
  async function abFrames(variants, opt = {}) {
    if (!ext) return { supported: false };
    const t = opt.t ?? 3.7, n = opt.n ?? 40, rounds = opt.rounds ?? 3;
    if (Array.isArray(variants)) variants = Object.fromEntries(variants.map((k) => [k, toggles[k]]));
    const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : NaN; };
    const out = { t, n, rounds, method: 'timer-query, per-frame interleave', results: {} };
    draw(t); sync();
    for (const [name, v] of Object.entries(variants)) {
      const A = { s: [], m: [], tot: [] }, B = { s: [], m: [], tot: [] };
      try {
        for (let k = 0; k < rounds; k++) {
          const r = await timed(t, 2 * n, (i) => { if (i % 2) v.off(); else v.on(); });
          v.on();
          for (const f of r.frames) { const D = f.i % 2 ? B : A; D.s.push(f.s); D.m.push(f.m); D.tot.push(f.s + f.m); }
        }
      } finally { v.on(); }
      const st = (D) => ({ med: r3(median(D.tot)), p20: r3(pct(D.tot, 0.2)), shadowMed: r3(median(D.s)), mainMed: r3(median(D.m)), shadowP20: r3(pct(D.s, 0.2)), mainP20: r3(pct(D.m, 0.2)) });
      const on = st(A), off = st(B);
      out.results[name] = { on, off, costMed: r3(on.med - off.med), costP20: r3(on.p20 - off.p20), shadowCost: r3(on.shadowMed - off.shadowMed), mainCost: r3(on.mainMed - off.mainMed), frames: A.tot.length + B.tot.length };
    }
    restoreFrame();
    return out;
  }

  // ---------------------------------------------------------------- 各时刻
  async function timeline(times = [0.5, 1, 2.5, 3.7, 4.2, 5.2, 6.5, 7.5], n = 20) {
    const rows = [];
    for (const t of times) {
      const c = census(t).frame;
      const g = ext ? await gpu(t, n) : { total: demo.bench(t, n) };
      rows.push({ t, calls: c.total.calls, callsMain: c.main.calls, triangles: c.total.triangles, gpuShadow: g.shadow, gpuMain: g.main, gpuTotal: g.total });
    }
    restoreFrame();
    return rows;
  }

  // ---------------------------------------------------------------- 阴影图分辨率、画布像素
  const setShadowSize = (s) => { const sh = stage.sun.shadow; sh.mapSize.set(s, s); if (sh.map) { sh.map.dispose(); sh.map = null; } R.shadowMap.needsUpdate = true; };
  async function sweep(values, apply, restore, opt) {
    const t = opt.t ?? 3.7, n = opt.n ?? 30, rounds = opt.rounds ?? 3, timer = (opt.timer ?? true) && !!ext;
    const res = Object.fromEntries(values.map((v) => [v, []]));
    try {
      for (let k = 0; k < rounds; k++) for (const v of (k % 2 ? [...values].reverse() : values)) { apply(v); draw(t); sync(); res[v].push(await measure(t, n, timer)); }
    } finally { restore(); }
    restoreFrame();
    const out = { t, n, rounds, method: timer ? 'timer-query' : 'wall+readPixels' };
    for (const v of values) out[v] = { total: r3(median(res[v].map((x) => x.total))), shadow: timer ? r3(median(res[v].map((x) => x.shadow))) : undefined, main: timer ? r3(median(res[v].map((x) => x.main))) : undefined, raw: res[v].map((x) => r3(x.total)) };
    return out;
  }
  const shadowSize = (values = [4096, 2048, 1024], opt = {}) => {
    const s0 = stage.sun.shadow.mapSize.x;
    return sweep(values, setShadowSize, () => setShadowSize(s0), opt);
  };
  const pixels = (values = [1600, 2400, 3200], opt = {}) => {
    const w0 = gl.drawingBufferWidth, h0 = gl.drawingBufferHeight, pr = R.getPixelRatio(), size = R.getSize(new THREE.Vector2());
    return sweep(values, (w) => { R.setPixelRatio(1); R.setSize(w, Math.round(w / 2.39), false); },
      () => { R.setPixelRatio(pr); R.setSize(size.x, size.y, false); if (gl.drawingBufferWidth !== w0 || gl.drawingBufferHeight !== h0) R.setSize(w0 / pr, h0 / pr, false); }, opt);
  };

  // ---------------------------------------------------------------- 载入
  function load() {
    const res = performance.getEntriesByType('resource').filter((e) => /\.js(\?|$)/.test(e.name))
      .map((e) => ({ file: e.name.replace(location.origin, ''), start: Math.round(e.startTime), ms: Math.round(e.duration), kB: Math.round((e.transferSize || e.encodedBodySize || 0) / 1024) }));
    const nav = performance.getEntriesByType('navigation')[0];
    return { readyMs: Math.round(tAttach), domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null, lastModuleFetched: Math.max(0, ...res.map((r) => r.start + r.ms)), modules: res,
      note: 'readyMs = 导航开始到布景、立面、人、马建好且第一帧（含着色器编译）已提交的毫秒数；面板隐藏时会被拖慢很多' };
  }

  async function report(t = 3.7) { return { census: census(t), cpu: cpu(t, 100), gpu: await gpu(t, 30), load: load() }; }

  toggles.none = { on: () => {}, off: () => {} };            // 空开关：量噪声底
  demo.profile = { census, cpu, cpuAB, gpu, ab, abFrames, toggles, timeline, shadowSize, pixels, load, report, timerSupported: !!ext };
}
