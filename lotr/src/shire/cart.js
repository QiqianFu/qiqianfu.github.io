// 局部坐标 +Z 向前，原点在车轴前方的地面。车身、两轮、车夫、马头、马腿各自有枢轴。
import * as THREE from 'three';
import { Kit, T, rng, boxG, cylG, sphG, TAU, smooth, makeNoise, canvasTex } from './kit.js';

const bay=0x794632, seal=0x39251e, mane=0x221a16, leather=0x33251b, brass=0xc79650;
const oak=0xb0794d, stave=0x895535, iron=0x44403a;
const V=THREE.Vector3;
function oval(k,m,c,x,y,z,a,b,d,tilt=0) {
  k.add(m,sphG(1,20,14),T(x,y,z,0,tilt,0,[a,b,d]),c);
}
function tube(k,m,c,points,r,radial=6) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
  k.add(m,new THREE.TubeGeometry(curve,points.length*3,r,radial,false),null,c);
}

// 一小绺头发。发梢逐渐变尖，截面沿曲线平行移动。
function lock(k,m,c,points,width){
  const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new V(...p))),9,width,5,false);
  const p=g.attributes.position,u=new V(),center=new V();
  for(let i=0;i<=9;i++){
    center.set(0,0,0);
    for(let j=0;j<5;j++) center.add(u.fromBufferAttribute(p,i*6+j));
    center.multiplyScalar(.2);
    for(let j=0;j<=5;j++){
      const l=i*6+j;
      u.fromBufferAttribute(p,l).lerp(center,.97*(i/9)**2);
      p.setXYZ(l,u.x,u.y,u.z);
    }
  }
  g.computeVertexNormals();
  k.add(m,g,null,c);
}

// 一系列椭圆截面，沿脊线或从脚到头放样。截面为 [轴位置,中心高度或纵深,半宽,半高或半深,侧偏]。
function loft(k,m,c,rings,vertical=false,fold=0,n=32) {
  const p=[],idx=[];
  for(let i=0;i<rings.length;i++){
    const [s,v,a,b,x=0]=rings[i];
    for(let j=0;j<n;j++){
      const u=j*TAU/n;
      const f=1+fold*(Math.sin(u*11+s*1.4)+.65*Math.cos(u*7-s*2)+.42*Math.cos(u*17+s*5));
      const l=x+a*f*Math.cos(u), h=v+b*f*Math.sin(u);
      if(vertical) p.push(l,s,h); else p.push(l,h,s);
      if(!i) continue;
      const o=i*n+j,w=i*n+(j+1)%n;
      if(vertical) idx.push(o-n,o,w,w,w-n,o-n);
      else idx.push(o-n,w-n,w,w,o,o-n);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); g.computeVertexNormals();
  k.add(m,g,null,c);
}

function traveller(mats,r) {
  const k=new Kit(), robe=0x77736c, cloak=0x585951, hat=0x626666;
  const skin=0xc79676, grey=0xbcb5a7;
  // 宽袖灰袍覆盖膝盖；肩披叠在长斗篷上
  loft(k,'cloth',robe,[[.52,.65,.32,.18],[.6,.61,.32,.22],[.98,.35,.32,.45],[1.14,.29,.29,.43],[1.25,.19,.23,.23],[1.56,.23,.25,.18],[1.7,.23,.18,.13],[1.74,.25,.08,.09]],true,.09,56);
  loft(k,'cloth',cloak,[[.76,-.09,.4,.23],[1.13,-.03,.37,.3],[1.37,.035,.34,.23],[1.63,.16,.32,.24],[1.73,.2,.22,.19],[1.8,.24,.12,.13]],true,.103,64);
  loft(k,'cloth',0x696a64,[[1.39,.115,.387,.31],[1.5,.126,.38,.32],[1.64,.16,.35,.28],[1.73,.21,.28,.21],[1.79,.245,.11,.13]],true,.108,72);
  for(const s of [-1,1]){
    tube(k,'cloth',robe,[[s*.25,1.6,.23],[s*.31,1.38,.345],[s*.27,1.34,.46],[s*.18,1.435,.71]],.106,14);
    oval(k,'cloth',robe,s*.28,1.29,.49,.13,.21,.16,.72);
    oval(k,'horse',skin,s*.16,1.465,.74,.052,.054,.085);
    oval(k,'horse',leather,s*.17,.52,.73,.095,.066,.19);
    tube(k,'dark',leather,[[s*.17,1.48,.76],[s*.32,1.15,1.41],[s*.415,1.18,2.8],[s*.32,1.54,3.52],[s*.14,1.58,4.03]],.011);
  }
  loft(k,'horse',skin,[[1.747,.34,.043,.041],[1.776,.311,.076,.094],
    [1.821,.299,.098,.112],[1.853,.301,.112,.118],[1.895,.297,.106,.117],[1.921,.302,.114,.122],[1.996,.285,.116,.114],[2.026,.28,.04,.073]],true);
  loft(k,'horse',skin,[[1.829,.424,.008,.017],[1.849,.436,.027,.033],[1.887,.417,.019,.029],[1.925,.404,.015,.015]],true);
  oval(k,'cloth',0x857d70,0,1.882,.215,.135,.141,.114);
  // 帽檐投在脸上的影子下，眉、颧骨和胡须勾出侧面轮廓。
  for(const s of [-1,1]){
    oval(k,'horse',0xad7050,s*.052,1.878,.397,.034,.019,.012);
    oval(k,'dark',seal,s*.052,1.88,.406,.017,.006,.005);
    oval(k,'horse',skin,s*.056,1.901,.397,.047,.014,.016);
    lock(k,'cloth',grey,[[s*.015,1.9,.42],[s*.046,1.911,.417],[s*.09,1.904,.385],[s*.107,1.892,.352]],.014);
    for(let i=0;i<4;i++){
      const y=1.464+.011*i;
      oval(k,'horse',skin,s*(.157+i*.004),y,.798,.018,.012,.037,.4);
    }
    tube(k,'horse',leather,[[s*.18,1.46,.658],[s*.19,1.368,.643],[s*.28,1.302,.591]],.013);
    for(let j=0;j<6;j++){
      const q=r()*.035;
      lock(k,'cloth',grey,[[s*q,1.833,.425],[s*.044,1.816,.46],[s*.082,1.788,.444],[s*.095,1.707+r()*.06,.452]],.009);
    }
  }
  const hair=rng(217);
  for(let j=0;j<270;j++){
    const a=hair()*TAU,x=Math.sin(a)*.138,z=.285-Math.cos(a)*.144,front=z>.368;
    const end=front?1.365+hair()*.27:1.465+hair()*.207;
    const col=[0xd4cfc0,0xafa99f,0x87847e,0xc1bcb1,0x999186][j%5];
    const out=hair()*.042, curl=hair()*.044-.022;
    lock(k,'cloth',col,[[x*.92,front?1.797:1.957,z],[x*1.07,1.798,z+(front?.014:-out)],
      [x*1.12+curl,1.721,z+(front?.084:-.084-out)],
      [x*(front?.68:1.47),end+.07,z+(front?.104+out:-.137-out)],
      [x*(front?.51:1.49)+curl,end,z+(front?.169:-.187)]],.005+hair()*.014);
  }
  // 软帽檐，后沿向下塌，帽尖向后弯
  const brim=new THREE.CylinderGeometry(.399,.394,.022,64,1), p=brim.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),u=Math.atan2(z,x);
    p.setY(i,p.getY(i)+.078*z+(.022*Math.cos(3*u)+.02*Math.sin(2*u))*Math.hypot(x,z)*2.5);
  }
  brim.computeVertexNormals();
  k.add('cloth',brim,T(0,1.953,.279),hat);
  loft(k,'cloth',hat,[[1.942,.28,.186,.19],[2.03,.266,.166,.169],[2.054,.256,.17,.173],
    [2.09,.247,.14,.148],[2.16,.24,.116,.126,.012],[2.27,.197,.091,.094,.034],
    [2.365,.134,.047,.056,.048],[2.406,.067,.023,.032,.038],[2.41,.019,.002,.003,.011]],true,.078,64);
  tube(k,'wood',oak,[[.41,.66,.06],[.419,1.57,.11],[.431,2.07,.14],[.423,2.27,.14]],.022);
  for(let j=0;j<5;j++) tube(k,'wood',oak,[[.43,2.11,.14],[.43+.046*Math.sin(j*1.27),2.24,.14+.045*Math.cos(j*1.27)],[.437,2.29+r()*.048,.16]],.012);
  return k.build(mats);
}

function horse(mats,r) {
  const k=new Kit(), neck=new Kit(), tail=new Kit(), z0=2.6;
  const coat=(x,y,z,c)=>c.set(bay).multiplyScalar(.48+.65*smooth(.76,1.5,y)+.05*Math.sin(x*31+z*11));
  loft(k,'horse',coat,[[1.68,1.18,.045,.07],[1.73,1.14,.16,.22],[1.85,1.14,.29,.34],
    [2.035,1.15,.346,.395],[2.2,1.14,.323,.37],[2.37,1.102,.293,.35],[2.62,1.08,.35,.4],
    [2.85,1.101,.35,.409],[3.07,1.136,.312,.43],[3.27,1.14,.266,.354],[3.415,1.131,.18,.22],[3.47,1.14,.03,.05]]);
  // 胸带、鞍垫、肚带和黄铜环
  for(const [z,w,h,c] of [[2.79,.105,.455,leather],[2.88,.018,.442,brass],[2.71,.013,.442,brass],[1.99,.04,.413,leather]]){
    loft(k,'horse',c,[[z-w/2,1.128,.361,h],[z+w/2,1.128,.361,h]]);
  }
  for(const side of [-1,1]){
    const x=side*.343;
    tube(k,'horse',leather,[[x*.76,1.04,1.81],[x*1.04,1.04,2.04],[x*1.02,.98,2.39],[x*1.12,.98,2.91],[x,1.02,3.25],[0,1.06,3.5]],.039);
    tube(k,'horse',leather,[[x,.97,3.17],[x*.94,1.22,3.182],[x*.7,1.55,3.12],[0,1.62,3.1]],.052);
    tube(k,'horse',leather,[[x*1.21,.97,2.8],[x*1.13,1.22,2.8],[x,1.46,2.8],[0,1.58,2.8]],.026);
    for(const z of [2.77,3.18]) k.add('gloss',new THREE.TorusGeometry(.061,.011,8,20),T(side*.391,1.055,z,1.57),brass);
    for(let i=0;i<7;i++) oval(k,'gloss',brass,x*1.19,1.0,2.82+i*.052,.012,.012,.012);
  }
  neck.push(T(0,-1.24,-3.14));
  loft(neck,'horse',coat,[[1.01,3.245,.14,.166],[1.25,3.216,.263,.232],[1.46,3.218,.234,.307],
    [1.6,3.344,.193,.266],[1.75,3.49,.157,.238],[1.888,3.6,.125,.192],[1.958,3.658,.086,.105],[1.97,3.71,.012,.02]],true);
  loft(neck,'horse',coat,[[3.53,1.85,.055,.061],[3.63,1.858,.121,.154],[3.739,1.796,.161,.207],
    [3.85,1.768,.143,.178],[3.961,1.715,.107,.139],[4.087,1.591,.091,.126],[4.137,1.536,.061,.04]]);
  oval(neck,'horse',seal,0,1.535,4.083,.113,.117,.148,.59);
  oval(neck,'horse',mane,0,1.466,4.077,.087,.05,.116,.53);
  tube(neck,'horse',0xb79a7d,[[0,1.971,3.781],[0,1.905,3.885],[0,1.782,3.998],[0,1.692,4.117]],.023);
  for(const s of [-1,1]){
    const x=s*.14;
    oval(neck,'horse',seal,x*.705,1.996,3.661,.047,.128,.045,.305);
    oval(neck,'horse',0xa36443,x*.75,2.009,3.69,.026,.082,.028,.305);
    oval(neck,'horse',mane,x*.687,1.55,4.138,.025,.026,.048,.88);
    oval(neck,'horse',seal,x*.97,1.845,3.842,.029,.03,.047);
    oval(neck,'gloss',0x151310,x*1.08,1.845,3.842,.018,.017,.028);
    tube(neck,'horse',bay,[[x*.93,1.852,3.88],[x*1.16,1.87,3.85],[x*1.18,1.865,3.81],[x*1.14,1.85,3.796]],.009);
    tube(neck,'horse',mane,[[x*.851,1.508,4.02],[x*.755,1.466,4.096],[x*.345,1.429,4.139]],.006);
    oval(neck,'gloss',0xffeacb,x*1.207,1.853,3.848,.003,.003,.004);
    tube(neck,'horse',leather,[[x*.6,1.97,3.66],[x*1.22,1.813,3.721],[x*1.01,1.714,3.877],[x*.88,1.552,4.035]],.019);
    tube(neck,'horse',leather,[[0,1.934,3.873],[x*.94,1.923,3.815],[x*1.19,1.83,3.707],[x,1.657,3.667]],.017);
    tube(neck,'horse',leather,[[0,1.726,4.104],[x*.69,1.669,4.07],[x*.9,1.548,4.031],[0,1.466,3.981]],.021);
    neck.add('gloss',new THREE.TorusGeometry(.046,.008,7,20),T(x*.96,1.544,4.03,1.57),brass);
    oval(neck,'gloss',brass,x*1.27,1.81,3.734,.011,.027,.027);
  }
  // 鬃毛沿颈背轮廓成绺下垂。
  for(let i=0;i<280;i++){
    const t=r(),x=(r()-.5)*.13,z=2.96+.7*t,y=1.565+.435*Math.sin(t*1.48);
    const col=[mane,0x33251b,0x1b1411,0x493329][i%4];
    const dx=i%4===0?1:-1;
    lock(neck,'cloth',col,[[x,y-.083,z+.064],[x,y+.036*r(),z],[x+.061*dx,y-.013,z-.08],
      [x+.145*dx,y-.10,z-.12],[x+.18*dx,y-.22*r()-.1,z-.105-r()*.132]],.007+r()*.014);
  }
  neck.pop();
  for(let i=0;i<49;i++){
    const x=(r()-.5)*.094, v=.84+r()*.34;
    tube(tail,'horse',i%3?mane:seal,[[x,0,.03],[x*1.52,-.17,-.136],[x*1.27,-.46,-.165],[x*1.53,-.71*v,-.21],[x*2,-.89*v,-.34*r()]],.012+r()*.022,5);
  }
  const head=neck.build(mats), brush=tail.build(mats), body=k.build(mats);
  head.position.set(0,1.24,3.14); brush.position.set(0,1.38,1.78);
  body.add(head,brush);
  // 四拍步行，支撑期蹄沿车行的反方向等速移，摆动期屈膝收蹄。
  const legs=[];
  for(const s of [-1,1]) for(const fore of [false,true]){
    const upper=new Kit(), lower=new Kit(), foot=new Kit();
    loft(upper,'horse',bay,[[-.55,0,.059,.067],[-.49,0,.073,.083],[-.35,fore?-.038:.057,.084,.094],
      [-.21,fore?-.075:.087,.113,.145],[.02,0,.145,fore?.184:.215],[.25,0,.073,.1]],true);
    loft(lower,'horse',seal,[[-.469,0,.047,.052],[-.391,0,.058,.061],[-.312,0,.039,.041],
      [-.138,0,.046,.05],[0,0,.068,.07],[.045,0,.045,.052]],true);
    foot.add('horse',cylG(.055,.078,.091,14),T(0,0,.024),mane);
    oval(foot,'horse',s>0 && !fore?0xcdb89c:seal,0,.128,-.008,.051,.092,.065,-.39);
    const a=upper.build(mats),b=lower.build(mats),f=foot.build(mats);
    const z=z0+(fore?.58:-.58), x=s*(fore?.194:.205);
    a.position.set(x,1.048,z); body.add(a,b,f);
    legs.push({a,b,f,x,z,fore,phase:(s>0?.5:0)+(fore?.25:0)});
  }
  function gait(dist,t,speed) {
    const stride=1.76, phase=dist/stride;
    head.rotation.x=.061*Math.sin(phase*TAU*2)*speed+.014*Math.sin(t*3);
    brush.rotation.z=.15*Math.sin(phase*TAU)*speed+.052*Math.sin(t*2);
    brush.rotation.x=.085*Math.sin(t*2.7);
    for(const {a,b,f,x,z,fore,phase:offset} of legs){
      const u=(phase+offset)%1, swing=Math.max(0,(u-.60)/.4);
      const lift=Math.sin(swing*Math.PI)*speed;
      const travel=(.3-u+smooth(0,1,swing))*stride*speed;
      const rise=.166*lift, joint=(fore?.072:-.108)+(fore?.19:-.145)*lift+.49*travel;
      const h=.541+.078*lift;
      b.position.set(x,h,z+joint); f.position.set(x,rise,z+travel);
      a.rotation.x=-Math.atan2(joint,1.048-h);
      a.scale.y=Math.hypot(joint,1.048-h)/.515;
      b.rotation.x=-Math.atan2(travel-joint,h-.135-rise);
      b.scale.y=Math.hypot(travel-joint,h-.135-rise)/.429;
      f.rotation.x=.39*lift;
    }
  }
  return {body,gait};
}

function wagon(mats,r) {
  const k=new Kit(), wheels=[];
  const board=(x,y,z,w,h,d,c=stave,tilt=0)=>k.add('wood',boxG(w,h,d),T(x,y,z,0,tilt),c,{uvScale:.44});
  for(let i=0;i<7;i++) board((i-3)*.151,.712,-.45,.15,.061,1.98,oak);
  for(let i=0;i<4;i++) {
    board(0,.763+i*.133,-1.431,1.09+.034*i,.13,.056,i%2?oak:0xb58352);
    if(i<3) board(0,.763+i*.133,.519,1.09,.129,.06);
  }
  board(0,1.088,.203,1.19,.083,.45,oak);
  board(0,.583,-.55,1.76,.12,.138);
  for(const s of [-1,1]){
    board(s*.382,.613,-.48,.085,.112,2.11);
    board(s*.441,.723,1.67,.067,.073,3.08,oak,-.094);
    board(s*.448,.785,1.65,.074,.018,2.87,stave,-.094);
    for(let i=0;i<4;i++) board(s*(.537+i*.017),.763+i*.133,-.45,.051,.13,2.04,i%2?oak:stave);
    for(let i=0;i<5;i++){
      const z=-1.42+i*.472;
      k.add('wood',boxG(.066,.69,.066),T(s*.563,.696,z,0,0,-s*.123),oak);
      for(let j=0;j<4;j++) oval(k,'dark',iron,s*(.61+.016*j),.81+j*.133,z,.009,.013,.013);
    }
    board(s*.598,1.29,-.45,.067,.055,2.11,oak);
    board(s*.42,.715,-1.477,.051,.615,.032,iron);
    board(s*.416,.694,-1.506,.066,.121,.024,stave);
    for(let j=0;j<4;j++) oval(k,'gloss',brass,s*.42,.776+j*.16,-1.502,.015,.015,.008);
    for(const z of [1.89,2.77,3.067]) board(s*.44,.73+(z-1.65)*.094,z,.085,.094,.068,iron);
    const w=new Kit();
    for(const [rad,thick,c] of [[.606,.048,oak],[.656,.014,iron],[.565,.012,stave],[.12,.013,iron]]){
      w.add('wood',new THREE.TorusGeometry(rad,thick,10,56).rotateY(Math.PI/2),null,c,{uvScale:.5});
    }
    w.add('wood',cylG(.088,.11,.315,20).rotateZ(Math.PI/2),T(.153,0,0),oak);
    w.add('gloss',cylG(.066,.07,.32,20).rotateZ(Math.PI/2),T(.16,0,0),iron);
    for(let i=0;i<14;i++){
      const a=i*TAU/14;
      w.add('wood',cylG(.017,.027,.55,8),T(0,0,0,0,a),oak,{uvScale:.46});
      oval(w,'gloss',iron,s*.046,.605*Math.cos(a),.605*Math.sin(a),.01,.011,.011);
    }
    const wheel=w.build(mats); wheel.position.set(s*.743,.666,-.55); wheels.push(wheel);
  }
  // 布包、皮箱、成捆烟花。褪色的纸筒与车身同属暖棕色调。
  for(let i=0;i<7;i++){
    const x=(i%3-1)*.308,z=-1.14+Math.floor(i/3)*.48;
    const h=1.346+r()*.092;
    loft(k,'cloth',[0x9e8968,0x785842,0xb6a584][i%3],[[.98,z,.162,.2,x],[1.19,z,.19,.26,x],
      [h-.068,z,.173,.2,x],[h,z,.047,.055,x+.03],[h+.052,z,.072,.08,x+.05]],true,.114);
    oval(k,'horse',leather,x+.03,h,z,.055,.015,.07);
    tube(k,'horse',leather,[[x-.16,1.18,z-.16],[x,1.36,z],[x+.16,1.18,z+.16]],.019);
  }
  for(let i=0;i<19;i++){
    const x=(i%2?-.414:.404)+r()*.128,z=-.92+r()*.702,h=.42+r()*.315;
    k.push(T(x,.896,z,0,-.28+r()*.25,-x*.45));
    k.add('cloth',cylG(.038,.038,h,12),null,[0x894932,0x615542,0xb27c45,0x5c605b][i%4]);
    k.add('cloth',cylG(.002,.062,.124,14),T(0,h,0),i%3?0x713c29:0x9a7747);
    k.add('gloss',cylG(.04,.04,.023,12),T(0,h-.058,0),brass);
    k.pop();
  }
  const body=k.build(mats); body.add(...wheels);
  return {body,wheels};
}

export function buildCart(base) {
  const group=new THREE.Group(),r=rng(773),mats={...base};
  const weave=canvasTex(256,256,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h), fleck=makeNoise(544);
    for(let i=0;i<w*h;i++){
      const shade=95+87*r()+126*fleck.tfbm(i%w/64,(i/w|0)/64,4,5)+15*(i%2);
      im.data.set([shade,shade,shade,255],i*4);
    }
    ctx.putImageData(im,0,0);
  });
  weave.repeat.set(1.25,1.25);
  mats.cloth=base.cloth.clone(); mats.cloth.map=weave; mats.cloth.bumpMap=weave; mats.cloth.bumpScale=.002;
  mats.horse=base.horse.clone(); mats.horse.map=weave; mats.horse.roughness=.76;
  const coach=wagon(mats,r), driver=traveller(mats,r), pony=horse(mats,r);
  driver.position.x=-.043;
  group.add(coach.body,driver,pony.body);
  const place=(x,y,z,yaw,pitch,dist,t,speed,residual)=>{
    group.position.set(x,y+.008,z); group.rotation.set(-pitch,yaw,0,'YXZ');
    pony.body.position.y=residual*.8;
    for(const w of coach.wheels) w.rotation.x=dist/.67;
    const phase=TAU*dist/1.76;
    driver.position.y=.013*Math.sin(2*phase)*speed;
    driver.rotation.z=.019*Math.sin(phase)*speed;
    driver.rotation.x=.009*Math.cos(2*phase)*speed;
    pony.gait(dist,t,speed);
  };
  return {group,place};
}
