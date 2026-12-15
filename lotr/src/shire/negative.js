// 线性光里做镜头扩散、景深，最后一起压高光、调色。只给成片用。
// 每帧只读本帧的颜色和深度，跳切或倒放时无需预热。
import * as THREE from 'three';

export function develop(stage, pose) {
  const { renderer, scene, camera } = stage;
  const target = new THREE.WebGLRenderTarget(1, 1, {
    samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const u = {
    frustum: {value:0}, plate: { value: target.texture }, depthMap: { value: target.depthTexture },
    optics: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() },
  };
  const print = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
    uniform sampler2D plate,depthMap;
    uniform vec4 optics; // near, far, focus, aperture
    uniform vec2 px;
    uniform float frustum;
    varying vec2 v;
    float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    // 取对称的深度样本，平地上前后的贡献抵消；转角、轮下和草根保留接触阴影。
    float occlusion(float invZ, float scale){
      vec2 axis=vec2(.93,.37);
      float sum=0.;
      for(int i=0;i<8;i++){
        float r=(.0019+.0014*float(i));
        vec2 off=axis*r*vec2(px.x/px.y,1.);
        vec2 d=vec2(texture2D(depthMap,v-off).r, texture2D(depthMap,v+off).r);
        vec2 h=vec2(1.)-invZ/mix(vec2(1./optics.x),vec2(1./optics.y),d);
        h/=r*scale;
        vec2 cover=h*inversesqrt(1.+h*h)*(1.-smoothstep(2.,8.,abs(h)));
        sum+=max(0.,cover.x+cover.y-.12);
        axis=mat2(.38,-.925,.925,.38)*axis;
      }
      return clamp(sum*.071,0.,.45);
    }
    void main(){
      float d = texture2D(depthMap,v).r;
      float invZ = mix(1./optics.x, 1./optics.y, d);
      float coc = min(abs(invZ*optics.z-1.)*optics.w, .036)/px.y;
      float level = max(.65, log2(max(1.,coc*.76)));
      vec3 c = textureLod(plate,v,level).rgb;
      if (coc>1.) {
        vec2 a = vec2(.81,.12)*coc;
        vec3 blur = c;
        for (int i=0; i<8; i++) {
          blur += textureLod(plate,v+a*px,level).rgb;
          a=mat2(.7071,-.7071,.7071,.7071)*a;
        }
        c = mix(c,blur/9., smoothstep(1.,2.,coc));
      }
      float shade=occlusion(invZ,frustum);
      c*=1.-shade*(1.-smoothstep(1.,7.,coc));
      vec3 halo = textureLod(plate,v,3.4).rgb*.54 + textureLod(plate,v,5.4).rgb*.46;
      c = c*.993 + halo*.083 + max(halo-.25,0.)*.185;
      // 把饱和的草绿收向橄榄色。冷天光留在暗部，向阳的部分偏蜂蜜色。
      float y=dot(c,vec3(.25,.64,.11));
      c.r+=max(0.,c.g-c.r)*.29;
      c=mix(vec3(y),c,.793);
      vec2 q=v-.5;
      c*=1.18*(1.-.53*dot(q,q));
      c*=mix(vec3(1.,1.008,.976),vec3(1.065,1.015,.902),smoothstep(.04,.5,y));
      vec3 outCol=pow(c/(.69+c),vec3(.63));
      outCol = vec3(.041,.042,.034)+outCol*1.12;
      outCol += (grain(gl_FragCoord.xy)-.5)*.022;
      gl_FragColor=vec4(outCol,1.);
    }`,
  }));
  print.frustumCulled = false;
  const draw = renderer.render.bind(renderer);
  renderer.render = (s,c) => {
    if (s !== scene || c !== camera || renderer.getRenderTarget()) return draw(s,c);
    const { width, height } = renderer.domElement;
    const p = pose();
    u.optics.value.set(c.near, c.far, p.focus || 20, p.aperture ?? .00065);
    u.frustum.value=2/c.projectionMatrix.elements[5];
    u.px.value.set(1/width,1/height);
    target.setSize(width,height);
    renderer.setRenderTarget(target);
    draw(s,c);
    renderer.setRenderTarget(null);
    const { calls, triangles } = renderer.info.render;
    draw(print, c);
    renderer.info.render.calls += calls;
    renderer.info.render.triangles += triangles;
  };
}
