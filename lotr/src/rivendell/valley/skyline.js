// 山口。崖顶轮廓既用于切后壁，也用来种树，避免广角起幅看见悬空的树。
import * as THREE from 'three';
import { fbm2, smooth } from '../rock.js';

function profile(keys, x) {
  for (let i = 1; i < keys.length; ++i) {
    const [a, y] = keys[i - 1], [b, z] = keys[i];
    if (x <= b) return y + (z - y) * (x - a) / (b - a);
  }
  return keys[keys.length - 1][1];
}

const peaks = [[-620,410],[-260,354],[-183,323],[-153,287],[-96,308],[-48,291],
  [12,299],[39,286],[83,249],[145,240],[201,214],[239,193],[268,203],
  [307,257],[365,340],[425,372],[820,410]];
export const ridge = x => profile(peaks,x) + 8 * fbm2(x/22, 16) + 3 * fbm2(x/4, 3);

// 雪山主脊和前面一层较暗的山脊，山脊向前分叉、逐层隐入山口的薄雾。
function highRange(back) {
  const keys = back ? [[-200,355],[225,412],[344,387],[400,403],[442,388],[511,415],[560,385],[612,403],[820,346]]
                    : [[-200,315],[246,260],[336,272],[392,228],[460,255],[706,330]];
  const nx = 300, ny = 52;
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = g.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = (p.getX(i) + .5) * 830 - 30, d = (.5 - p.getY(i))*295;
    const a = x + 0.18*d + 28 * fbm2(x / 90, d / 200);
    const h = profile(keys,x) - .9*d + 20 * fbm2(a / 57, d / 83, 6)
      - 22 * Math.abs(fbm2(a / 27, d / 105, 4)) + 9 * fbm2(x / 8, d / 13);
    p.setXYZ(i,x,h,(back ? -1320 : -730) + d);
  }
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i), n = g.attributes.normal;
    const sun = Math.max(0, .76*n.getX(i) + .56*n.getY(i) + .15*n.getZ(i));
    const snow = smooth(302,395,h+58*n.getY(i));
    const light = back ? .22 + .09*sun + snow*(.07+.12*sun) : .13+.08*sun;
    colors.push(light,light*.81,light*.95);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({ vertexColors:true, fog:false, side:THREE.DoubleSide }));
}

export function buildSkyline() {
  const group = new THREE.Group();
  group.name = 'skyline';
  group.add(highRange(true),highRange(false));
  // 低角度的粉紫色天光
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(5400,2400),
    new THREE.ShaderMaterial({
      vertexShader: `varying float elevation;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.);
          elevation = normalize(p.xyz-cameraPosition).y;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: `varying float elevation;
        void main() {
          gl_FragColor = vec4(mix(vec3(.425,.44,.54),vec3(.12,.14,.29),smoothstep(.10,.245,elevation)),1.);
        }`
    }));
  sky.position.set(0,250,-2100);
  group.add(sky);
  return group;
}
