// 天空：晴天的蓝天白云，画在最远处（跟着镜头走，不受雾影响）。颜色是视线方向的解析函数。
import * as THREE from 'three';

export const HORIZON = new THREE.Color(0.70, 0.82, 0.95);   // 地平线的颜色（雾也用它）

export function makeSky(sunDir) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: { uSun: { value: new THREE.Vector3(...sunDir).normalize() }, uGain: { value: 1.12 }, uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = p.xyww;
        gl_Position.z *= 0.999999;
      }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uSun; uniform float uGain; uniform float uTime;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn(p); p = mat2(1.6,-1.25,1.25,1.6) * p + vec2(13.1, 7.7); a *= 0.5; } return s; }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(vec3(0.195, 0.50, .95), vec3(0.045, 0.23, 0.74), pow(h, 0.55));
        col = mix(col, vec3(1.03, 1.37, 1.66), pow(1.0 - h, 12.0) * 0.62);
        float sd = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.92, 0.75) * (pow(sd, 600.0) * 8.0 + pow(sd, 10.0) * 0.16);
        if (d.y > 0.0) {
          vec2 p = vec2((d.x-d.z)*2.65,d.y*7.25) + d.xz*.73 + vec2(uTime * 0.003, 0.0);
          p += .21 * vec2(fbm(p*2.8),fbm(p*2.3+9.));
          float c = fbm(p + vec2(3.0, 1.0)), c2 = fbm(p * 2.7 + 5.0);
          float cov = smoothstep(0.47, 0.64, c + (c2 - 0.5) * 0.20);
          float lit = fbm(p + uSun.xz * 0.10 + vec2(3.0, 1.0));
          float shade = smoothstep(-0.02, 0.10, lit - c + 0.03);
          vec3 cc = mix(vec3(0.58, 0.68, 0.76), vec3(1.81, 1.91, 2.01), shade * 0.64 + 0.24 * (1.0 - cov));
          col = mix(col, cc, cov * smoothstep(0.0, 0.055, d.y) * 0.95);
        } else {
          col = mix(col, vec3(0.42, 0.55, 0.36), smoothstep(0.0, 0.08, -d.y));
        }
        gl_FragColor = vec4(col * uGain, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.name = 'sky';
  return mesh;
}
