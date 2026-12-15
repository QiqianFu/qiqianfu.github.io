// 标题界面的金戒指：代码生成的戒圈 + 内外两圈发光的精灵文字（Tengwar）铭文。
//
// 铭文是原著里的两行黑语（"Ash nazg durbatulûk, ash nazg gimbatul, / ash nazg thrakatulûk agh burzum-ishi krimpatul"），
// 按原著附录 E 的"通用写法"转写成 Tengwar；书里说字刻在戒指内外两面，这里第一行刻外圈、第二行刻内圈。
// 不用字体文件：Tengwar 的主字母本来就是"字干 + 字碗"按规律拼出来的（四列 × 六级），这里按这个规律用代码拼，
// 再用宽头笔（固定笔尖角度，笔画越垂直于笔尖越粗）的方式画到画布上，得到书法的粗细变化。
// 参考：Wikipedia "Tengwar"（字干/字碗的规律、元音符号放在后一个辅音上）、blackspeech.de 的 Tengwar 页
// （铭文里每个音用哪个字母：k = quesse、g = ungwe、gh = unque、sh = aha、th = súle、元音后的擦音用加长字干，
// r 在辅音前用 óre、在元音前用 rómen，z 在元音后用 esse nuquerna）、Måns Björkman 的 Amanye Tenceli（a = 三点、u = 卷）。
import * as THREE from 'three';

// ---------------------------------------------------------------- 铭文的转写
// 每个元素：{ g: 字母, v: 元音符号（写在这个字母上）, nasal: 上方横线（前面的鼻音 m）}
const L = (g, v, nasal) => ({ g, v, nasal });
const ASH = [L('aha+', 'a')];
const NAZG = [L('numen'), L('esseN', 'a'), L('ungwe')];
const LINE1 = [
  L('flourish'), ...ASH, ...NAZG,
  L('ando'), L('ore', 'u'), L('umbar'), L('tinco', 'a'), L('lambe', 'u'), L('long', 'u'), L('quesse'),   // durbatulûk
  L('dot'), ...ASH, ...NAZG,
  L('ungwe'), L('umbar', 'i', true), L('tinco', 'a'), L('lambe', 'u'),                                      // gimbatul
  L('dot'),
];
const LINE2 = [
  L('flourish'), ...ASH, ...NAZG,
  L('sule'), L('romen'), L('quesse', 'a'), L('tinco', 'a'), L('lambe', 'u'), L('long', 'u'), L('quesse'),  // thrakatulûk
  L('dot'), L('unque+', 'a'),                                                                                // agh
  L('umbar'), L('ore', 'u'), L('esse'), L('malta', 'u'), L('aha+', 'i'), L('short', 'i'),                   // burzum-ishi
  L('quesse'), L('romen'), L('parma', 'i', true), L('tinco', 'a'), L('lambe', 'u'),                         // krimpatul
  L('dot'),
];

// ---------------------------------------------------------------- 字形（单位：x 高 = 1，基线 y = 0，y 向上；斜体在绘制时统一加）
// 主字母 = 列（字碗在左 / 右，开 / 合）+ 字干（下伸 / 上伸 / 两头伸 / 短）+ 一个或两个字碗
const TENGWA = {
  tinco: ['I', 'down', 1], ando: ['I', 'down', 2], sule: ['I', 'up', 1], numen: ['I', 'short', 2], ore: ['I', 'short', 1],
  parma: ['II', 'down', 1], umbar: ['II', 'down', 2], malta: ['II', 'short', 2],
  'aha+': ['III', 'both', 1],
  quesse: ['IV', 'down', 1], ungwe: ['IV', 'down', 2], 'unque+': ['IV', 'both', 2],
};
const BW = 0.62;   // 一个字碗的宽

// 一个字碗（开口的像 n 的拱，闭合的像 p 的碗），x0 是起点；mirror 时整体在 [0, w] 内左右翻转
function bow(x0, closed, first) {
  const s = first ? 0.82 : 0.62;   // 第二个碗从中间起笔（连笔）
  return closed
    ? [[x0, s], [x0 + 0.2, 1.02], [x0 + 0.48, 0.93], [x0 + 0.62, 0.55], [x0 + 0.52, 0.14], [x0 + 0.27, -0.01], [x0 + 0.04, 0.08]]
    : [[x0, s], [x0 + 0.14, 0.95], [x0 + 0.36, 1.03], [x0 + 0.56, 0.84], [x0 + 0.6, 0.42], [x0 + 0.57, 0.04], [x0 + 0.68, -0.04]];
}

function glyph(name) {
  const strokes = [];   // { p: [[x, y]…], w: [起点粗细, 终点粗细] }
  const S = (p, w = [1, 1]) => strokes.push({ p, w });
  if (TENGWA[name]) {
    const [series, stem, n] = TENGWA[name];
    const left = series === 'III' || series === 'IV', closed = series === 'II' || series === 'IV';
    const w = BW * n;
    const sx = left ? w : 0;   // 字干的位置
    const bows = [];
    for (let i = 0; i < n; i++) bows.push(bow(i * BW, closed, i === 0));
    const fx = (pts) => (left ? pts.map(([x, y]) => [w - x, y]) : pts);
    // 字干：下伸的向左下甩出长发丝，上伸的向右上挑
    if (stem === 'down' || stem === 'both') S([[sx + 0.02, 1.05], [sx, 0.3], [sx - 0.18, -0.7], [sx - 0.55, -1.55]], [1.1, 0.12]);
    if (stem === 'up' || stem === 'both') S([[sx, 0.1], [sx + 0.06, 1.0], [sx + 0.3, 1.85], [sx + 0.62, 2.1]], [1.0, 0.18]);
    if (stem === 'short') S([[sx, 1.0], [sx, 0.0]], [1, 1]);
    for (const b of bows) S(fx(b), [0.9, 1]);
    return { strokes, adv: w + 0.22, mid: w / 2, top: 1 };
  }
  switch (name) {
    case 'esse':      // ʒ 形，下半截往左下拖尾
      S([[0.02, 0.98], [0.42, 1.0], [0.12, 0.56], [0.45, 0.32], [0.3, -0.42], [-0.15, -0.62]], [1, 0.3]);
      return { strokes, adv: 0.7, mid: 0.22, top: 1 };
    case 'esseN':     // esse 左右翻转（ƹ 形），用在元音后
      S([[0.46, 0.98], [0.06, 1.0], [0.34, 0.56], [0.02, 0.34], [0.18, -0.4], [0.6, -0.58]], [1, 0.3]);
      return { strokes, adv: 0.78, mid: 0.24, top: 1 };
    case 'romen':     // 上口张开、底部打结的 y 形
      S([[0.0, 0.92], [0.06, 0.25], [0.28, 0.0], [0.5, 0.35], [0.52, 0.98], [0.38, 1.12]], [0.9, 0.8]);
      return { strokes, adv: 0.72, mid: 0.28, top: 1.1 };
    case 'lambe':     // 从上往下再向左勾
      S([[0.42, 1.04], [0.34, 0.45], [0.16, 0.02], [-0.12, 0.12]], [0.7, 1.05]);
      return { strokes, adv: 0.58, mid: 0.3, top: 1 };
    case 'long':      // 长承载符：从基线下挑到上伸线
      S([[-0.05, -0.35], [0.05, 0.6], [0.3, 1.7], [0.5, 1.9]], [1.1, 0.35]);
      return { strokes, adv: 0.55, mid: 0.48, top: 1.95 };
    case 'short':     // 短承载符
      S([[0.0, 0.0], [0.08, 0.92]], [1, 0.6]);
      return { strokes, adv: 0.42, mid: 0.06, top: 1 };
    case 'dot':       // 句读：一个重点，之后留空
      return { strokes, adv: 0.95, mid: 0.2, top: 1, dot: [0.22, 0.42] };
    case 'flourish':  // 行首的波浪花饰
      S([[0.0, 0.5], [0.3, 0.75], [0.7, 0.45], [1.05, 0.62], [1.2, 0.7]], [0.9, 0.4]);
      S([[0.2, 0.22], [0.55, 0.12], [0.9, 0.3]], [0.7, 0.3]);
      return { strokes, adv: 1.55, mid: 0.6, top: 1 };
  }
  throw new Error('unknown tengwa ' + name);
}

// 元音符号与鼻音横线（坐标相对字母的 mid、顶高 top）
function marks(el, g) {
  const out = [];   // strokes 或 dots
  let y = g.top + 0.3;
  const x = g.mid;
  if (el.nasal) {
    out.push({ p: [[x - 0.32, y - 0.02], [x - 0.05, y + 0.06], [x + 0.18, y], [x + 0.36, y + 0.06]], w: [0.6, 0.6] });
    y += 0.28;
  }
  if (el.v === 'a') {          // 三点：像三笔短撇，第三笔带钩
    for (let i = 0; i < 3; i++) {
      const cx = x - 0.2 + i * 0.2;
      out.push({ p: i === 2 ? [[cx, y], [cx + 0.1, y + 0.2], [cx + 0.08, y + 0.38], [cx - 0.02, y + 0.46]] : [[cx, y], [cx + 0.05, y + 0.22], [cx + 0.1, y + 0.42]], w: [0.9, 0.25] });
    }
  } else if (el.v === 'i') {
    out.push({ dot: [x + 0.05, y + 0.1], r: 0.09 });
  } else if (el.v === 'u') {   // 卷：向右开口的小旋涡
    const c = [], R = 0.24;
    for (let k = 0; k <= 12; k++) {   // 从右下起笔，逆时针往里卷一圈半
      const a = -Math.PI * 0.35 + k * 0.72, r = R * (1 - k * 0.06);
      c.push([x + 0.08 + Math.cos(a) * r, y + 0.26 + Math.sin(a) * r]);
    }
    out.push({ p: c, w: [0.35, 1.0] });
  }
  return out;
}

// ---------------------------------------------------------------- 宽头笔
const NIB = 35 * Math.PI / 180;   // 笔尖角度：沿这个方向走的笔画最细（发丝），垂直于它的最粗

function catmull(pts, per = 10) {
  if (pts.length < 2) return pts.slice();
  const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** 在 ctx 上画一行铭文。xform(x, y) → 画布坐标；size 是 x 高的像素数；返回总宽（x 高单位）。 */
function layout(line) {
  let x = 0;
  const items = [];
  for (const el of line) {
    const g = glyph(el.g);
    items.push({ el, g, x });
    x += g.adv;
  }
  return { items, width: x };
}

function drawLine(ctx, line, { x0, base, size, sx = 1, slant = 0.45, track = 1 }) {
  const { items } = layout(line);
  const nib = [Math.cos(NIB), -Math.sin(NIB)];   // 画布 y 向下
  const P = (gx, x, y) => [x0 + (gx * track + x + y * slant) * size * sx, base - y * size];
  const pen = size * 0.3;
  const stroke = (pts, w) => {
    const sm = catmull(pts.map(([x, y]) => [x, y]));
    for (let i = 0; i < sm.length - 1; i++) {
      const f0 = i / (sm.length - 1), f1 = (i + 1) / (sm.length - 1);
      const w0 = (w[0] + (w[1] - w[0]) * f0) * pen * 0.5, w1 = (w[0] + (w[1] - w[0]) * f1) * pen * 0.5;
      const [a, b] = [sm[i], sm[i + 1]];
      ctx.beginPath();
      ctx.moveTo(a[0] + nib[0] * w0, a[1] + nib[1] * w0);
      ctx.lineTo(b[0] + nib[0] * w1, b[1] + nib[1] * w1);
      ctx.lineTo(b[0] - nib[0] * w1, b[1] - nib[1] * w1);
      ctx.lineTo(a[0] - nib[0] * w0, a[1] - nib[1] * w0);
      ctx.closePath(); ctx.fill();
    }
    // 发丝：保证沿笔尖方向走的笔画也不断
    ctx.lineWidth = pen * 0.16;
    ctx.beginPath(); ctx.moveTo(sm[0][0], sm[0][1]);
    for (const q of sm) ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  };
  const dot = (cx, cy, r) => { ctx.beginPath(); ctx.ellipse(cx, cy, r * size * sx, r * size, 0, 0, Math.PI * 2); ctx.fill(); };
  for (const { el, g, x } of items) {
    for (const s of g.strokes) stroke(s.p.map(([px, py]) => P(x, px, py)), s.w);
    if (g.dot) { const [dx, dy] = P(x, ...g.dot); dot(dx, dy, 0.13); }
    for (const m of marks(el, g)) {
      if (m.dot) { const [dx, dy] = P(x, ...m.dot); dot(dx, dy, m.r); } else stroke(m.p.map(([px, py]) => P(x, px, py)), m.w);
    }
  }
}

// ---------------------------------------------------------------- 铭文贴图
// 圆环的 uv：x 沿戒圈一周，y 沿截面一周（0 = 外圈正中）。贴图向 y 偏移半圈：外圈落在画布正中，内圈落在画布上下边（跨边画两次）。
const TEX_W = 4096, TEX_H = 1024;

function blur(src, w, h, r, passes = 3) {
  // 可分离的盒式模糊（单通道），三遍近似高斯；只在小图上做
  let a = src, b = new Float32Array(w * h);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {        // 横向（x 方向绕一周，首尾相接）
      let acc = 0; const row = y * w;
      for (let k = -r; k <= r; k++) acc += a[row + ((k + w) % w)];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / (2 * r + 1);
        acc += a[row + ((x + r + 1) % w)] - a[row + ((x - r + w) % w)];
      }
    }
    for (let x = 0; x < w; x++) {        // 纵向（也首尾相接：截面是一圈）
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += b[((k + h) % h) * w + x];
      for (let y = 0; y < h; y++) {
        a = a === src ? new Float32Array(src) : a;
        a[y * w + x] = acc / (2 * r + 1);
        acc += b[((y + r + 1) % h) * w + x] - b[((y - r + h) % h) * w + x];
      }
    }
  }
  return a;
}

export function makeInscription({ R = 1, tube = 0.13, axial = 2.1 } = {}) {
  const mask = document.createElement('canvas');
  mask.width = TEX_W; mask.height = TEX_H;
  const ctx = mask.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TEX_W, TEX_H);
  ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineCap = ctx.lineJoin = 'round';

  // 每单位长度的像素：沿戒圈 TEX_W / 周长，沿截面（在戒面正中）TEX_H / (2π · 轴向半宽)
  const pxV = TEX_H / (2 * Math.PI * tube * axial);
  const fit = (line, radius, base) => {
    const pxU = TEX_W / (2 * Math.PI * radius);
    const sx = pxU / pxV;                       // 让字在戒面上横竖等比
    const { width } = layout(line);
    const room = TEX_W * 0.95;
    let size = TEX_H * 0.088;                   // x 高：上伸、下伸、元音符号加起来约占戒面宽的八成
    size = Math.min(size, room / (width * sx));
    const track = Math.min(1.6, Math.max(1, room / (width * size * sx)));   // 有富余就略微拉开字距，让铭文绕满一圈
    const total = width * track * size * sx;
    return { x0: (TEX_W - total) / 2, base, size, sx, track };
  };
  // 外圈：画布正中（基线略低于中线，让上伸和元音符号也落在戒面上）
  const o = fit(LINE1, R + tube, TEX_H * 0.5 + TEX_H * 0.045);
  drawLine(ctx, LINE1, o);
  // 内圈：跨画布上下边画两次
  const i1 = fit(LINE2, R - tube, TEX_H * 0.045);
  drawLine(ctx, LINE2, i1);
  drawLine(ctx, LINE2, { ...i1, base: TEX_H + TEX_H * 0.045 });

  // 发光图：小图上模糊出光晕（橙红），叠上原字（黄白）
  const SW = 1024, SH = 256;
  const small = document.createElement('canvas'); small.width = SW; small.height = SH;
  const sctx = small.getContext('2d'); sctx.drawImage(mask, 0, 0, SW, SH);
  const sd = sctx.getImageData(0, 0, SW, SH).data, m = new Float32Array(SW * SH);
  for (let k = 0; k < SW * SH; k++) m[k] = sd[k * 4] / 255;
  const halo = blur(m, SW, SH, 4), haloWide = blur(m, SW, SH, 10);

  const glow = document.createElement('canvas'); glow.width = TEX_W; glow.height = TEX_H;
  const gctx = glow.getContext('2d');
  const md = ctx.getImageData(0, 0, TEX_W, TEX_H).data;
  const out = gctx.createImageData(TEX_W, TEX_H), od = out.data;
  for (let y = 0; y < TEX_H; y++) {
    const sy = Math.min(SH - 1, (y * SH / TEX_H) | 0);
    for (let x = 0; x < TEX_W; x++) {
      const k = y * TEX_W + x, s = sy * SW + ((x * SW / TEX_W) | 0);
      const core = md[k * 4] / 255, h1 = Math.min(1, halo[s] * 2.2), h2 = Math.min(1, haloWide[s] * 3.0);
      // 线性叠加：远晕暗红、近晕橙、字芯黄白
      const r = 0.55 * h2 + 0.95 * h1 + 1.0 * core, g = 0.07 * h2 + 0.36 * h1 + 0.9 * core, b = 0.01 * h2 + 0.04 * h1 + 0.5 * core;
      od[k * 4] = Math.min(255, r * 255); od[k * 4 + 1] = Math.min(255, g * 255); od[k * 4 + 2] = Math.min(255, b * 255); od[k * 4 + 3] = 255;
    }
  }
  gctx.putImageData(out, 0, 0);
  return { mask, glow };
}

// ---------------------------------------------------------------- 戒指
export function createRing(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  camera.position.set(0, 0, 6.3);

  // 环境：暗色摄影棚（几块偏白的柔光板 + 低处一圈暖光），金面上映出长条高光；偏白的光让金读成黄金而不是紫铜
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP;
      void main(){
        float y = vP.y;
        vec3 c = mix(vec3(0.02, 0.015, 0.01), vec3(0.16, 0.13, 0.10), smoothstep(-0.4, 0.9, y));
        c += vec3(1.0, 0.55, 0.2) * 0.5 * exp(-pow((y + 0.12) / 0.06, 2.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  })));
  const box = (w, h, k, color, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  box(12, 3.5, 6.0, 0xfff6ea, [0, 9, 2]);       // 顶光
  box(2.4, 11, 4.0, 0xfff1e0, [-9, 1, 4]);      // 左侧长条
  box(2.0, 9, 2.5, 0xffc890, [8, -1, -5]);      // 右后暖色轮廓光
  box(12, 3, 1.4, 0xffe2b8, [0, -8, 3]);        // 下方反光
  box(3, 3, 3.0, 0xffffff, [5, 4, 8]);          // 右前方小柔光
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(env, 0.012);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // 铭文：发光图做自发光，原字做凹刻（凹凸贴图）和略粗糙
  const R = 1, TUBE = 0.13, AXIAL = 2.1;
  const ins = makeInscription({ R, tube: TUBE, axial: AXIAL });
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.offset.set(0, 0.5);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const glowTex = tex(ins.glow, true), maskTex = tex(ins.mask, false);

  const gold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color().setRGB(1.0, 0.68, 0.24), metalness: 1, roughness: 0.12,
    clearcoat: 0.25, clearcoatRoughness: 0.05, envMapIntensity: 1.15,
    emissive: new THREE.Color(1, 1, 1), emissiveMap: glowTex, emissiveIntensity: 1.6,
    bumpMap: maskTex, bumpScale: -0.6,
  });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R, TUBE, 96, 384), gold);
  band.scale.set(1, 1, AXIAL);
  const tilt = new THREE.Group(), spin = new THREE.Group();
  tilt.add(band); spin.add(tilt); scene.add(spin);
  const key = new THREE.DirectionalLight(0xfff4e6, 1.4); key.position.set(-3, 5, 6); scene.add(key);

  // prefers-reduced-motion：不转，只画一帧静止的戒指（尺寸变了再补画）
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let posed = null;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (still && posed) posed(2.6);
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  let raf = 0, alive = true;
  const t0 = performance.now();
  const pose = (t) => {
    // 戒圈绕自己的轴慢慢转（铭文跟着绕过来），整体只左右轻摆——一直半侧着对镜头，不会转成一条线
    band.rotation.z = -t * 0.22;
    spin.rotation.y = 0.35 + 0.42 * Math.sin(t * 0.21);
    tilt.rotation.x = 1.1 + 0.08 * Math.sin(t * 0.37 + 1.0);
    tilt.rotation.z = 0.16;
    spin.position.y = 0.05 * Math.sin(t * 0.7);
    // 铭文像在火里烧着：慢慢起伏，叠一点不规则的闪动
    gold.emissiveIntensity = 1.35 + 0.35 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 5.1 + 1.7) * Math.sin(t * 3.3);
    renderer.render(scene, camera);
  };
  posed = pose;
  const frame = (now) => {
    if (!alive) return;
    pose((now - t0) / 1000);
    raf = requestAnimationFrame(frame);
  };
  if (still) pose(2.6); else raf = requestAnimationFrame(frame);

  return {
    inscription: ins,
    /** 调试用：画第 t 秒的样子并返回 PNG 的 dataURL（面板隐藏、rAF 不跑时也能看）。 */
    still(t) { pose(t); return canvas.toDataURL('image/png'); },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      band.geometry.dispose(); gold.dispose(); envRT.dispose(); glowTex.dispose(); maskTex.dispose();
      env.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      renderer.dispose();
    },
  };
}
