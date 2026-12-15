// 局部反射光和镜头柔化。单独控制暖石反光的有效半径，保留水汽里的冷色。
import * as THREE from 'three';

export function gardenLight(stage) {
  const bounce = new THREE.Group();
  bounce.name = 'garden-bounce';
  const light = (x, y, z, power, radius, color) => {
    const lamp = new THREE.PointLight(color, power, radius);
    lamp.position.set(x, y, z);
    bounce.add(lamp);
  };
  light(4.5, 6.6, -18.9, 19, 4.5, 0xffca88); // 发辫、右肩
  light(1.39, 2.8, -14.2, 9.0, 4.6, 0xffc16b); // 石台边缘和常春藤
  light(7.74, 4.9, -22, 18, 5.5, 0xffe1be); // 廊柱内侧
  light(1.34, 1.59, -6.18, 0.91, 2.5, 0xffdfc9); // 石板反照到脸和衣襟
  light(-8.2, 3.5, -29, 48, 6, 0xffb368); // 溪流左岸的岩面
  light(-5.4, 5.5, -34.2, 29, 8.6, 0xffb762); // 瀑布旁的金枫
  stage.scene.add(bounce);

  // 在本场景的合成材质里采样线性 HDR 画面。人物焦平面附近保留细节，
  // 远景细叶和水丝加一层小半径的散焦，减少摇摄中的高频闪动。
  const material = stage.post.material;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('vec3 c = texture2D(tScene, vUv).rgb;', `
      float dist = viewZ(texture2D(tDepth, vUv).r);
      vec2 stepUV = 1.0 / vec2(textureSize(tScene, 0));
      vec2 radius = stepUV * clamp((0.94 + 0.69 * smoothstep(9., 26., dist)) / (stepUV.y * 670.), 0.6, 2.0);
      vec2 a = radius * vec2(0.91, 0.38), b = radius * vec2(-0.38, 0.91);
      vec3 c = texture2D(tScene, vUv).rgb * 0.32;
      c += 0.125 * (texture2D(tScene, vUv+a).rgb + texture2D(tScene, vUv-a).rgb
                  + texture2D(tScene, vUv+b).rgb + texture2D(tScene, vUv-b).rgb);
      c += 0.045 * (texture2D(tScene, vUv+a+b).rgb + texture2D(tScene, vUv-a-b).rgb
                  + texture2D(tScene, vUv+a-b).rgb + texture2D(tScene, vUv-a+b).rgb);
    `);
  };
}
