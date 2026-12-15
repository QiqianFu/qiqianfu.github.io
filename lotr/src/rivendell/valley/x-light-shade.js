// 只投影、不入画的遮挡板（归 v-light）。用来在不改地形、不动 flag 的前提下，把某一小块压进阴影。
// 现在用在：flag 为了让右坡山脊上部受光而在 b ≈ 660–720 放开了一段，同一深度上的谷底河滩也就被晒到了——
//   参考图里谷底在阴影里，所以在谷底上空放一块看不见的板，只往阴影图里画。
// 做法：MeshBasicMaterial 不写颜色、不写深度（主画面里完全看不见，也不挡光柱那一遍读的深度），castShadow = true，
//   three.js 画阴影图时用的是自己的深度材质，所以它照样投影。拾取（raycast）关掉。
// 接口：shadeSlabs(list) → THREE.Group；list 的每一项 { y 高度（米）, poly: [[x, z], …] 平面轮廓（凸或凹都行，按顺序连），
//   wobble 轮廓随机起伏的幅度（米，免得影子边是直线）, seed }。
import * as THREE from 'three';
import { vnoise2 } from '../rock.js';

export function shadeSlabs(list = []) {
  const g = new THREE.Group(); g.name = 'shade-slabs';
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  for (const s of list) {
    // 轮廓加密，每段 6 米一个点，沿法向用噪声推进推出
    const pts = [];
    const P = s.poly, n = P.length;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % n], L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L / 6));
      for (let j = 0; j < k; j++) {
        const t = j / k, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        const w = ((vnoise2(x / 23 + (s.seed || 0), z / 23) - 0.5) * 2 + (vnoise2(x / 7, z / 7 + 3) - 0.5) * 0.6) * (s.wobble || 0);
        pts.push(new THREE.Vector2(x + (z1 - z0) / L * w, -(z + -(x1 - x0) / L * w)));
      }
    }
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
    geo.rotateX(-Math.PI / 2);          // 形状的 (x, y) → 世界的 (x, -z)：上面取了 -z，这里转回来
    geo.translate(0, s.y, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = false; m.raycast = () => {}; m.frustumCulled = false;
    g.add(m);
  }
  return g;
}
