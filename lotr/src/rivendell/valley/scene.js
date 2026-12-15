// 《护戒使者》幽谷大全景的场景装配。
//
// 文件分工（都在 src/rivendell/valley/）：
//   layout.js     镜头和对构图的地标（归主会话，只读）；各领域的数据在 layout-air / -terrain / -buildings / -water / -plants.js
//   terrain.js    地形与后壁；导出 height / wallZ 等查询
//   buildings.js  建筑
//   water.js      瀑布与水雾
//   plants.js     树
//   shot.js       镜头时间、变焦、移轴及配乐节点
//   skyline.js    山口和远山
//   pass.js       近景山路、骑手和马
// 四个 build 函数都收到舞台：buildTerrain(stage)、buildBuildings(stage)、buildWater(stage)、buildPlants(stage)，各返回一个 THREE.Group。
//   要随时间动的（水流、风）：自写着色器直接用 stage.time（{ value: 秒 }）当 uniform；需要每帧在 JS 里算的，
//   在返回的 Group 上挂 userData.update = (t) => {…}，这里每帧会调。一切仍须是 t 的纯函数。
// build(stage) 返回 { duration, match, update(t), camera(t, cam) }（见 page.js），另外带三个调试工具：
//   demo.shot.landmarks()      把 LANDMARKS 投到 match 那一刻的屏幕上，和参考图的像素位置比，返回表格（像素，参考图 1686×711）
//   demo.shot.silhouettes()    在 SILHOUETTES 的每一行上从画框边往里扫，找到暗坡轮廓（地形或树挡住视线的最后一列），和参考图比
//   demo.shot.pick(u, v)       从 match 那一刻的镜头朝屏幕 (u, v)（0..1，左上为 0）打一条线，返回打到的地形 / 后壁的世界坐标
import * as THREE from 'three';
import { CAM, LANDMARKS, SILHOUETTES, REF } from './layout.js';
import { SUN, AIR } from './layout-air.js';
import { buildTerrain, heightOwner } from './terrain.js';
import { buildPass } from './pass.js';
import { buildSkyline } from './skyline.js';
import { buildBuildings } from './buildings.js';
import { buildWater } from './water.js';
import { buildPlants } from './plants.js';
import { DURATION, MATCH, BEATS, frameCamera, viewCamera } from './shot.js';

export function build(stage) {
  stage.setSun(SUN.dir, SUN.center, SUN.radius, SUN.intensity);
  stage.setAir(AIR);

  const terrain = buildTerrain(stage), buildings = buildBuildings(stage), water = buildWater(stage), plants = buildPlants(stage);
  const skyline = buildSkyline(), pass = buildPass(stage);
  stage.scene.add(terrain, buildings, water, plants, skyline, pass);
  const parts = { terrain, buildings, water, plants, skyline, pass };
  const updaters = Object.values(parts).map((g) => g.userData.update).filter(Boolean);

  const byId = (root, id) => root.children.find((c) => c.name === id);
  const anchorOf = (L) => {
    if (L.at) return new THREE.Vector3(...L.at);
    if (L.building) return byId(buildings, L.building).userData.anchors[L.point || 'top'].clone();
    const s = byId(water, L.fall).userData.strands[L.strand || 0];
    return new THREE.Vector3(...(L.point === 'last' ? s[s.length - 1] : s[0]));
  };
  const toRef = (p, cam) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * REF.w, (1 - q.y) / 2 * REF.h]; };

  const ray = new THREE.Raycaster();
  const castAt = (u, v, objs) => {
    const cam = viewCamera(MATCH);
    ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), cam);
    return ray.intersectObjects(objs, true)[0] || null;
  };

  return {
    duration: DURATION, match: MATCH,
    update(t) { for (const u of updaters) u(t); },
    camera(t, cam) {
      frameCamera(t, cam);
      // 逆光的中心随山口上移，避免落幅时的雾把右边的树洗灰。
      const uv = stage.post.material.uniforms.uHaze.value;
      const k = Math.tan(CAM.fov * Math.PI/360) / Math.tan(cam.fov * Math.PI/360);
      uv.x = .5 + .305*k - cam.view.offsetX / cam.view.width;
      uv.y = .5 + .958*k + cam.view.offsetY / cam.view.height;
      uv.z = .46*k;
    },
    beats: BEATS,   // 运镜的关键时刻（秒，见 shot.js），给配乐对点
    parts,   // demo.shot.parts.terrain / buildings / water / plants：调试时可以把某一部分的 visible 关掉
    landmarks() {
      const cam = viewCamera(MATCH);
      return LANDMARKS.map((L) => {
        if (L.point === 'row') {   // 瀑布在这一行的横向位置
          const pts = byId(water, L.fall).userData.strands[L.strand || 0].map((q) => toRef(new THREE.Vector3(...q), cam));
          let got = null;
          for (let i = 0; i + 1 < pts.length; i++) {
            const [a, b] = [pts[i], pts[i + 1]];
            if ((a[1] - L.ref[1]) * (b[1] - L.ref[1]) <= 0 && a[1] !== b[1]) { got = [a[0] + (b[0] - a[0]) * (L.ref[1] - a[1]) / (b[1] - a[1]), L.ref[1]]; break; }
          }
          if (!got) return { id: L.id, ref: L.ref, got: null, du: null, dv: null };
          return { id: L.id, ref: L.ref, got: got.map(Math.round), du: +((got[0] - L.ref[0]) / REF.w * 100).toFixed(1), dv: 0, world: null };
        }
        const p = anchorOf(L), s = toRef(p, cam);
        const du = (s[0] - L.ref[0]) / REF.w * 100, dv = (s[1] - L.ref[1]) / REF.h * 100;
        return { id: L.id, ref: L.ref, got: s.map(Math.round), du: +du.toFixed(1), dv: +dv.toFixed(1), world: p.toArray().map(Math.round) };
      });
    },
    silhouettes(step = 0.004) {
      const objs = [terrain, plants];
      // 命中的是哪道林坡：树看它属于哪一批（名字以 left / right 开头），地面看 heightOwner
      const sideOf = (hit) => {
        if (!hit) return null;
        if (hit.object.isInstancedMesh) return hit.object.name.split('-')[0];
        return heightOwner(hit.point.x, hit.point.z).id;
      };
      const out = {};
      for (const [side, rows] of Object.entries(SILHOUETTES)) {
        out[side] = rows.map(([pv, pu]) => {
          const v = pv / REF.h;
          // 从画框边往里扫，记下最靠里的、仍被这道林坡挡住的列
          let edge = null;
          for (let k = 0; k <= 0.65 / step; k++) {
            const u = side === 'left' ? k * step : 1 - k * step;
            if (sideOf(castAt(u, v, objs)) === side) edge = u;
          }
          const got = edge == null ? null : Math.round(edge * REF.w);
          return { v: pv, ref: pu, got, du: got == null ? null : +((got - pu) / REF.w * 100).toFixed(1) };
        });
      }
      return out;
    },
    pick(u, v) {
      const hit = castAt(u, v, [terrain]);
      return hit ? { p: hit.point.toArray().map((x) => +x.toFixed(1)), obj: hit.object.name, d: Math.round(hit.distance) } : null;
    },
  };
}
