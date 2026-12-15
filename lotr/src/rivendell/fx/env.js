// 环境反射探针（fx）：载入后在场景里的一个点上把四周拍成一张立方体贴图（本场景自己的天空 + 被照亮的树、岩壁、建筑），
// 预滤波（PMREM，按粗糙度取不同的模糊级）后当作所有石材 / 地面 / 岩石（MeshStandardMaterial）的"环境镜面反射"；水面的自写着色器直接采这张立方体贴图。
// 出处：用户给的两份文档——threejs-vibe-coding-notes §3.3（环境光照 / 反射要来自环境贴图，粗糙度决定反射的清晰程度）、
//   Afterlight-02 §6.4（局部镜面探针：按粗糙度选预滤波级）与 §5.3（湿面：F0 低但更平滑，斜看时菲涅耳把天空和高对比的环境映出来）。
// 与本项目管线的关系（见 air.js 开头）：
//   - 只加"镜面"那一半：漫反射的环境光仍然是原来调好的半球天光 + 反弹光（air.js 里把 three.js 的 IBL 漫反射那一行去掉了），所以整体明暗布局不变；
//   - 探针按 t = 0 的状态拍一次（人物、鸟不拍进去），之后是静态的：画面仍是 t 的纯函数；
//   - 反射随视角变（反射向量 = 视线关于法线的镜像），不是烘在某个机位上的；探针只有一个，近处物体的反射没有视差（粗糙表面上看不出，镜面一样的水面上远景是对的、近处的岸略错位）。
//   - 遮挡：谷底 / 前景被挡掉天光的地方（air 的 skyOcc / nearShade），环境反射按同样的比例压暗（rvSpecOcc）。
// 用法：AIR 里给 env: { at: [x, y, z] 探针位置（缺省 = 阴影中心上方）, size: 256, intensity: 1（石材上的强度）, skip: ['figures', 'birds']（这些名字的 Group 不拍、也不反射） }；env: null = 关。
//   调试：地址加 ?fxoff=env 关掉（前后对比用）。
import * as THREE from 'three';

export const ENV_DEFAULT = { at: null, size: 256, intensity: 1, skip: ['figures', 'birds', 'people'] };

export function createEnv(renderer, sky) {
  let cubeRT = null, cam = null, pmrem = null, pmremRT = null;
  const uniforms = { tRvEnv: { value: null }, uRvEnv: { value: 0 } };
  const state = { texture: null, captured: false };
  /** 把 envMap 挂到场景里所有 MeshStandardMaterial 上（skip 名单里的 Group 除外）。material.userData.env 可以单独给强度倍数（0 = 不要）。 */
  const apply = (scene, E) => {
    const walk = (o, skip) => {
      skip = skip || E.skip.includes(o.name);
      if (o.material) for (const m of [].concat(o.material)) {
        if (!m.isMeshStandardMaterial) continue;
        const k = skip ? 0 : (m.userData.env ?? 1) * E.intensity, tex = k > 0 ? state.texture : null;
        if (m.envMap !== tex) { m.envMap = tex; m.needsUpdate = true; }
        m.envMapIntensity = k;
      }
      for (const c of o.children) walk(c, skip);
    };
    walk(scene, false);
  };
  const capture = (scene, E, at) => {
    if (!cubeRT || cubeRT.width !== E.size) {
      if (cubeRT) cubeRT.dispose();
      cubeRT = new THREE.WebGLCubeRenderTarget(E.size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      cam = new THREE.CubeCamera(0.3, 6000, cubeRT);
      pmrem = pmrem || new THREE.PMREMGenerator(renderer);
    }
    // 拍的时候：不带环境反射（免得自己反射自己）、不拍会动的人物和鸟
    uniforms.uRvEnv.value = 0;
    const hidden = [];
    scene.traverse((o) => { if (E.skip.includes(o.name) && o.visible) { o.visible = false; hidden.push(o); } });
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && m.envMap) { m.envMap = null; m.needsUpdate = true; } });
    const rt = renderer.getRenderTarget(), sp = sky.position.clone(), ss = sky.scale.clone();
    cam.position.set(...at); cam.updateMatrixWorld(true);
    sky.position.set(...at); sky.scale.setScalar(3000); sky.updateMatrixWorld();
    cam.update(renderer, scene);
    sky.position.copy(sp); sky.scale.copy(ss); sky.updateMatrixWorld();
    for (const o of hidden) o.visible = true;
    pmremRT = pmrem.fromCubemap(cubeRT.texture, pmremRT);
    renderer.setRenderTarget(rt);
    state.texture = pmremRT.texture; state.captured = true;
    uniforms.tRvEnv.value = cubeRT.texture; uniforms.uRvEnv.value = 1;
    apply(scene, E);
  };
  const off = (scene) => {
    uniforms.uRvEnv.value = 0; state.captured = false;
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && m.envMap) { m.envMap = null; m.needsUpdate = true; } });
  };
  return { uniforms, capture, apply, off, state, get cube() { return cubeRT; } };
}

/** 地址里的调试开关：?fxoff=env,wet,crack… 关掉某几项（前后对比用）。 */
export const fxOff = (name) => {
  if (typeof location === 'undefined') return false;
  const m = /[?&]fxoff=([\w,]+)/.exec(location.search);
  return !!m && (m[1] === 'all' || m[1].split(',').includes(name));
};
