// 镜头近处的山路。远谷无明显视差，但近处的岩沿相对骑手向右掠过。
// 以山路为局部坐标系，骑手向 -z 上坡，整段近景相对固定远景横移。
import * as THREE from 'three';
import { fbm2, hash2 } from '../rock.js';
import { interpolate, frameCamera, viewCamera } from './shot.js';
import { impostors } from '../flora.js';
import { valleyAtlas, TREES } from './x-trees-protos.js';
import { CAM } from './layout.js';

const { cos, sin, PI } = Math;
const slope = .103, pace = 1.21;
const track = [
  // 秒、兜帽横坐标（768 宽）
  [0,666], [.125,666], [1.125,668], [2.125,681], [3.125,708],
  [4.125,752], [5.125,793], [6.125,850], [7.5,961]
];

// 阴影里的散射光和山口反射在石面、丝绒上的窄边光。
function material(rgb, rough = 0, cloth = 0) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { tint:{ value:new THREE.Color(...rgb) }, rough:{value:rough}, silk:{value:cloth} },
    vertexShader: `
      varying vec3 N,P,V;
      void main(){
        P=position;
        #ifdef USE_INSTANCING
          P=(instanceMatrix*vec4(position,1.)).xyz;
          N=normalMatrix*mat3(instanceMatrix)*normal;
        #else
          N=normalMatrix*normal;
        #endif
        vec4 v=modelViewMatrix*vec4(P,1.); V=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float rough,silk;
      varying vec3 N,P,V;
      float hash(vec3 p) {
        p=fract(p*.1031); p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec3 p) {
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
                       mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                       mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);
      }
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        if(dot(n,v)<0.) n=-n;
        vec3 l=normalize(vec3(-.8,.45,-.3));
        float f=max(0.,dot(l,n));
        float rim=pow(1.-max(0.,dot(n,v)),3.);
        vec3 c=tint*(.105+.082*n.y+f*.66+rim*.45);
        if(rough>0.){
          float grit=.65*noise(P*46.)+noise(P*11.)+.7*noise(P*3.5);
          c*=mix(1.,.18+grit*grit*.56,rough);
          c*=.81+.32*noise(P*101.);
        }
        c+=silk*(vec3(.057,.061,.078)*pow(max(0.,dot(normalize(l+v),n)),18.)
           + vec3(.085,.068,.054)*rim*(.12+f));
        gl_FragColor=vec4(c,1.);
      }`
  });
}

function mount() {
  const horse = new THREE.Group();
  const pearl = material([.15,.151,.145],.27), hoof = material([.024,.021,.02]);
  const mane = material([.153,.145,.133],.28,.17);
  const velvet = material([.003,.006,.013],.35,.47);
  const hood = material([.054,.067,.076],.16,.56);
  const sphere = new THREE.SphereGeometry(1,16,12);
  function oval(parent, mat, x,y,z, w,h,d, angle=0) {
    const m = new THREE.Mesh(sphere,mat);
    m.scale.set(w,h,d); m.position.set(x,y,z); m.rotation.x=angle;
    parent.add(m); return m;
  }
  const back = new THREE.Group(), neck = new THREE.Group();
  horse.add(back); back.add(neck); neck.position.set(0,1.44,-.55);
  oval(back,pearl,0,1.18,0, .37,.43,.88);
  for (const s of [-1,1]) oval(back,pearl,.14*s,1.25,.52, .25,.39,.40);
  oval(neck,pearl,0,.21,-.19,.195,.55,.28,-.5);
  oval(neck,pearl,0,.58,-.52,.158,.19,.32,.6);
  oval(neck,pearl,0,.4,-.77,.11,.127,.18,.63);
  oval(neck,mane,0,.34,-.035,.12,.5,.115,-.52);
  for(const s of [-1,1]) {
    oval(neck,pearl,.103*s,.79,-.44,.045,.13,.052,-.22).rotation.z=-s*.26;
    oval(neck,hoof,.144*s,.63,-.54,.022,.027,.032);
  }
  // 四拍慢步，着地段的蹄沿路面反向移动，悬空段抬腕向前摆。
  const legs = [];
  for(const hind of [false,true]) for (const side of [-1,1]){
    const x=side*(hind?.221:.185), z=hind?.59:-.57;
    const thigh = oval(horse,pearl,x,1,z,.117,.32,.15);
    const shin = oval(horse,pearl,x,.4,z,.064,.27,.069);
    const ankle = oval(horse,pearl,x,.17,z,.047,.12,.05);
    const foot = oval(horse,hoof,x,.052,z,.073,.065,.095);
    legs.push((t,bob)=>{
      const f = (t*1.04 + (hind?0:.75)+(side>0?.5:0))%1, swing=Math.max(0,(f-.62)/.38);
      const lift=.165*sin(PI*swing), stride=pace/1.04*.62;
      const toe = z+stride*(f<.62 ? f/.62-.5 : .5*cos(swing*PI));
      const ground = -toe*slope+lift;
      const knee = z+(toe-z)*.44+(hind?.16:-.08)+(hind?.42:-.8)*lift;
      const link=(m,y0,z0,y1,z1)=>{
        m.position.set(x,(y0+y1)/2,(z0+z1)/2);
        m.scale.y=Math.hypot(y1-y0,z1-z0)*.62;
        m.rotation.x=Math.atan2(z1-z0,y1-y0);
      };
      link(thigh,.62+lift*.78,knee,1.22+bob,z);
      link(shin,.22+ground,toe+.046,.62+lift*.78,knee);
      link(ankle,.06+ground,toe,.22+ground,toe+.046);
      foot.position.set(x,.054+ground,toe);
    });
  }
  const rider = new THREE.Group(); back.add(rider);
  oval(rider,velvet,0,1.93,0,.242,.43,.185);
  oval(rider,hood,0,2.46,-.031,.131,.203,.174);
  oval(rider,hood,0,2.315,.07,.195,.09,.149,.19);
  oval(rider,velvet,0,2.455,.065,.103,.17,.116);
  // 跨过肩、鞍与马臀的布面，褶皱从肩头向下展开，风浪沿布长传到下摆。
  const cloak = new THREE.PlaneGeometry(1,1,48,28);
  const cape = new THREE.Mesh(cloak,velvet); rider.add(cape);
  const tail = [];
  for(let i=0;i<13;i++){
    const a=2*PI*i/13;
    tail.push(oval(back,mane,.07*cos(a),.86,.97+.066*sin(a),.053,.54+.131*hash2(i,7),.055,-.16));
  }
  // 兜帽两侧的翻边和织带。
  for (const sign of [-1,1]) {
    oval(rider,hood,.102*sign,2.40,.084,.033,.18,.045,-.13).rotation.z=.24*sign;
  }
  // 一圈随身体摆动的窄披肩，遮住后领与肩头的接缝。
  oval(rider,velvet,0,2.278,.006,.254,.105,.187,.23);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.47,2.96),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 q; void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q; void main(){gl_FragColor=vec4(0.,0.,0.,.87*(1.-smoothstep(.12,1.,dot(q,q))));}'
  }));
  shadow.rotation.x=-PI/2+Math.atan(slope);shadow.position.y=.028; horse.add(shadow);
  horse.userData.pose=t=>{
    const a=2*PI*t*1.04, bob=.03*sin(2*a);
    back.position.y=bob;
    neck.rotation.x=.108*cos(2*a); neck.rotation.y=.1+.064*sin(a);
    rider.rotation.z=.013*sin(a); rider.rotation.x=.022*sin(a*2-.45);
    for(const move of legs) move(t,bob);
    tail.forEach((m,i)=>{m.rotation.z=.19*sin(a*.59+i*.045)+.035*cos(i*1.3);});
    const p=cloak.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=i%49/24-1, v=Math.floor(i/49)/28;
      const fold=sin(16*u+1.3*v+.48*sin(3*t-5*v+u*4)) + .38*sin(31*u-3*v);
      const w=.174+.329*Math.pow(v,.68)+.026*sin(v*8);
      const x=w*u+.074*v*v*sin(t*3.4-4*v);
      const y=2.35-1.22*v-.112*u*u+.026*fold*v+.06*v*v*sin(4*t+4*u);
      const z=.168+1.15*THREE.MathUtils.smoothstep(v,0,.69)-Math.pow(u,6)*(.15+.43*v)
        +(.032+.059*v)*fold+.052*v*sin(4*t-9*v+3*u);
      p.setXYZ(i,x,y,z);
    }
    p.needsUpdate=true; cloak.computeVertexNormals();
  };
  return horse;
}

// 一张连续的碎石路床，左侧向谷底跌落，右侧爬升到岩壁。
function trail(stage) {
  const group = new THREE.Group();
  const g = new THREE.PlaneGeometry(1,1,84,120), p=g.attributes.position;
  const edge=z=>-1.25-.042*z+.27*fbm2(z*.92,18);
  const bed=(x,z)=>-slope*z + Math.min(0,x-edge(z))*2.6 + Math.max(0,x-1.1)*(1.12+.52*fbm2(z*.37,3)) - .13*Math.max(0,-z-5)**2;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*8,z=-p.getY(i)*16-4;
    const bump=.02+.32*THREE.MathUtils.smoothstep(Math.abs(x),.85,2);
    p.setXYZ(i,x,bed(x,z)+bump*fbm2(x*3,z*3),z);
  }
  g.computeVertexNormals();
  group.add(new THREE.Mesh(g,material([.037,.035,.034],1)));
  const geo=new THREE.IcosahedronGeometry(1,3);
  const pts=geo.attributes.position;
  for(let i=0;i<pts.count;i++) {
    const x=pts.getX(i), y=pts.getY(i), z=pts.getZ(i);
    const r=(1+.3*fbm2(3*x+z,3*y-z))/(.75+.25*Math.max(Math.abs(x),Math.abs(y),Math.abs(z)));
    pts.setXYZ(i,r*x,r*y,r*z);
  }
  geo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(geo,material([.051,.056,.058],1),133);
  const m = new THREE.Object3D();
  for (let i=0;i<rocks.count;i++){
    const z=4-14*hash2(i,61);
    const x=i%2===0 ? edge(z)+.11-hash2(i,62)*.9 : 1.41+hash2(i,63)*1.7;
    const r=.16+hash2(i,64)*.55;
    m.position.set(x,bed(Math.max(x,edge(z)-.31),z)-.015,z);
    m.scale.set(r*.87,r*(.45+.55*hash2(i,5)),r*1.04);
    m.rotation.set(hash2(i,65),hash2(i,66),hash2(i,67));m.updateMatrix();
    rocks.setMatrixAt(i,m.matrix);
  }
  group.add(rocks);
  const gravel = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),material([.073,.066,.058]),3100);
  for(let i=0;i<gravel.count;i++){
    const z=3.8-10*hash2(i,201), x=-1.55+3.4*hash2(i,202);
    const r=.008+.038*hash2(i,203)**3;
    m.position.set(x,bed(x,z)+.005,z);
    m.rotation.set(0,i,.18);
    m.scale.set(r,r*.54,r*.78);
    m.updateMatrix();
    gravel.setMatrixAt(i,m.matrix);
  }
  group.add(gravel);

  const plants=[];
  for (let i=0;i<335;i++) {
    const z=2.8-12*hash2(i,70), left=i%2===0;
    const x=left ? edge(z)+.12-hash2(i,71)*.81 : 1.14+hash2(i,73)*1.63;
    const y=bed(Math.max(x,edge(z)-.22),z)-.05;
    const h=(.17+.68*hash2(i,72)**2)*(.86+.48*fbm2(z*.71,21));
    const tiles = i%5===1 ? TREES.brSmall : TREES.shrub;
    plants.push({x,y,z,h,w:1.12,tile:tiles[i%tiles.length],phase:hash2(i,10),tint:[.25,.305,.275],tint2:[.36,.36,.21]});
  }
  group.add(impostors(stage,valleyAtlas(stage.renderer),plants,{eye:[-2,2,10]}));
  return group;
}

export function buildPass(stage) {
  const pass = new THREE.Group(), horse=mount();
  pass.name='trail';
  pass.rotation.y=-.257;
  pass.add(trail(stage),horse);

  // 路下的杉树在起幅遮住谷底，之后从画面下缘滑出。
  const wood=[];
  for(let i=0; i<84; i++){
    const z=727+hash2(i,141)*17, x=-.4+hash2(i,142)*22;
    const h=6+hash2(i,143)*6;
    const y=110-(800-z)*(.22+.12*hash2(i,144)+.021*cos(x*1.72))-h;
    const tiles=i%5===0?TREES.conOld:TREES.conTall;
    wood.push({x,y,z,h,w:1.86,tile:tiles[i%tiles.length],tint:[.092,.185,.135],phase:hash2(i,121)});
  }
  const firs=impostors(stage,valleyAtlas(stage.renderer),wood,{eye:CAM.eye});
  const layer=new THREE.Group();
  layer.name='pass';
  layer.add(pass,firs);
  const eye=new THREE.Vector3(...CAM.eye), cam=viewCamera(0);
  const origin=new THREE.Vector3(), dir=new THREE.Vector3();
  layer.userData.update=t=>{
    firs.position.set(1.5*t, -.58*t-.225*t*t, 0);
    // 出画后保留节点，避免使静态阴影和环境反射缓存失效。
    t=THREE.MathUtils.clamp(t,0,7.5);
    frameCamera(t,cam);
    const distance=pace*t;
    horse.position.set(0,slope*distance,-distance);
    horse.userData.pose(t);
    // 由兜帽的轨迹反解近景横移量。山路上的岩块始终与蹄落点在同一空间。
    origin.copy(horse.position).applyQuaternion(pass.quaternion);
    const z=-9.45+origin.z, y=-2.58+horse.position.y+2.66;
    const depth=y*Math.sin(CAM.pitch*PI/180)-z*Math.cos(CAM.pitch*PI/180);
    dir.set(interpolate(track,t,1)/384-1,0,0).applyMatrix4(cam.projectionMatrixInverse);
    pass.position.set(eye.x-dir.x*depth/dir.z-origin.x,eye.y-2.58,eye.z-9.45);
  };
  return layer;
}
