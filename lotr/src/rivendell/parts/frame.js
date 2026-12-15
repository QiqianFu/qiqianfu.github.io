// 机位与"画面锚点"：纯数学，不依赖 three.js，layout.js 可以直接用。
//
// 机位 cam = { eye: [x, y, z], yaw, pitch, fov, aspect }
//   yaw：绕 y 的转角（度）；0 表示看向 -z，正值向左转（从上往下看逆时针）。
//   pitch：仰俯角（度），正值抬头。fov：竖直视角（度）。aspect 缺省 2.39。不做横滚。
//
// 画面坐标 (u, v)：u 从画面左边 0 到右边 1，v 从上边 0 到下边 1（和"画面宽 / 高的百分比"一致，只是写成小数）。
//   at(cam, u, v, depth)  沿视线方向深度为 depth 米（相机坐标系里的 z 深度，不是斜距）的那一点。
//   onY(cam, u, v, y)     画面上 (u, v) 那条视线和水平面 y 的交点（"脚落在这个高度"）。
//   project(cam, p)       反过来：世界点 → [u, v, depth]。
// 这些锚点只对"对构图的那一刻"的机位成立；运镜时物体当然留在世界里不动。
const D = Math.PI / 180;

export function basis(cam) {
  const y = cam.yaw * D, p = cam.pitch * D;
  const f = [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
  const r = [Math.cos(y), 0, -Math.sin(y)];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tv = Math.tan(cam.fov * D / 2), th = tv * (cam.aspect || 2.39);
  return { f, r, u, tv, th };
}

/** 画面 (u, v) 的视线方向（未归一化，前向分量为 1）。 */
export function ray(cam, u, v) {
  const b = basis(cam), x = (2 * u - 1) * b.th, yy = (1 - 2 * v) * b.tv;
  return [0, 1, 2].map((k) => b.f[k] + x * b.r[k] + yy * b.u[k]);
}

export function at(cam, u, v, depth) {
  const d = ray(cam, u, v);
  return [0, 1, 2].map((k) => cam.eye[k] + depth * d[k]);
}

export function onY(cam, u, v, y) {
  const d = ray(cam, u, v);
  const depth = (y - cam.eye[1]) / d[1];
  return [0, 1, 2].map((k) => cam.eye[k] + depth * d[k]);
}

export function project(cam, p) {
  const b = basis(cam), q = [0, 1, 2].map((k) => p[k] - cam.eye[k]);
  const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
  const depth = dot(q, b.f);
  return [(dot(q, b.r) / depth / b.th + 1) / 2, (1 - dot(q, b.u) / depth / b.tv) / 2, depth];
}

/** 机位朝前方 dist 米的注视点（three.js 的 camera.lookAt 用）。 */
export function lookPoint(cam, dist = 100) {
  const b = basis(cam);
  return [0, 1, 2].map((k) => cam.eye[k] + dist * b.f[k]);
}

/** 水平面内的朝向：画面左 → 右的方向转成 rotY（度），让一个"正面朝 +z"的零件正对镜头时用。 */
export function facingYaw(cam) { return cam.yaw; }
