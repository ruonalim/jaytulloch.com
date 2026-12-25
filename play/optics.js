import * as T from 'three';
import {HDRLoader} from './vendor/loaders/HDRLoader.js';
const grade=`
varying vec2 vUv;
uniform sampler2D frame,depthMap;
uniform vec2 pix;
uniform float motion,fade,quality;
float distAt(vec2 uv){
 float d=texture2D(depthMap,uv).r;
 return .09*105./(105.-d*(105.-.09));
}
void main(){
 vec2 p=vUv-.5;
 float d=distAt(vUv);
 float blur=smoothstep(13.,39.,d)*2.85+1.4*(1.-smoothstep(.4,1.9,d));
 vec3 col=texture2D(frame,vUv).rgb*2.;
 float occ=0.;
 vec2 radius=pix*clamp(75./max(d,.2),1.3,14.);
 for(int i=0;i<6;i++){
  float t=float(i)+.5;
  vec2 dir=vec2(cos(t*2.4),sin(t*2.4));
  float dz=d-distAt(vUv+dir*radius*(.3+.14*t));
  occ+=smoothstep(.013,.12,dz)*(1.-smoothstep(.24,.85,dz));
  vec2 uv=vUv+dir*pix*blur-p*motion*t*dot(p,p);
  col+=texture2D(frame,uv).rgb;
 }
 col*=.125*(1.-occ*.08);
 if(quality>.5){
  vec3 glow=vec3(0.);
  for(int j=0;j<8;j++){
   float a=float(j)*2.39996;
   vec3 sampleCol=texture2D(frame,vUv+vec2(cos(a),sin(a))*pix*(3.+float(j)*1.7)).rgb;
   glow+=clamp(sampleCol-.8,0.,2.);
  }
  col+=glow*.023;
 }
 float air=smoothstep(9.,55.,d)*(1.-smoothstep(77.,105.,d));
 col=mix(col,vec3(.75,.34,.24),air*.145);
 col=col*vec3(1.045,.99,1.015)+vec3(.004,.007,.018)*exp(-col*6.);
 col=max(vec3(0.),col*1.06-.004);
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
 float grey=dot(col,vec3(.2126,.7152,.0722));
 col+=vec3(-.008,.011,.024)*(1.-grey)+vec3(.057,.008,-.023)*grey;
 col=mix(col,vec3(grey*.8),fade);
 col*=1.-.72*dot(p,p);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 #include <colorspace_fragment>
}`;
export class Optics{
 constructor(canvas,high,context){
  this.canvas=canvas;this.scene=new T.Scene();const scene=this.scene;
  this.cam=new T.PerspectiveCamera(56,1,.09,105);this.mirror=new T.PerspectiveCamera(56,1,.09,105);
  this.renderer=new T.WebGLRenderer({canvas,context,antialias:false,alpha:false,powerPreference:'high-performance',precision:'highp',stencil:false});
  const r=this.renderer;r.shadowMap.enabled=high;r.shadowMap.type=T.PCFSoftShadowMap;this.high=high;
  this.depth=new T.DepthTexture(1,1,T.UnsignedIntType);
  const canFloat=r.extensions.has('EXT_color_buffer_float');
  this.rt=new T.WebGLRenderTarget(1,1,{type:canFloat?T.HalfFloatType:T.UnsignedByteType,depthTexture:this.depth});
  this.ref=new T.WebGLRenderTarget(320,180);this.post=new T.Scene();this.flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.u={frame:{value:this.rt.texture},depthMap:{value:this.depth},pix:{value:new T.Vector2()},motion:{value:0},fade:{value:0}};
  this.post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:this.u,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:grade})));
  this.u.quality={value:high?1:0};
  const sun=new T.DirectionalLight(0xffdbb7,3.45);
  sun.position.set(10,3.9,-14);sun.target.position.set(-2,0,-7);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00028;sun.shadow.normalBias=.015;
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:10,bottom:-10,near:.5,far:43});sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target,new T.HemisphereLight(0xfff6ee,0xdac6b7,1.67));
  const rim=new T.DirectionalLight(0xffd29b,2.45);rim.position.set(4,2,-9);scene.add(rim);
  const fill=new T.DirectionalLight(0x9eaaff,1.16);fill.position.set(-5,3,2);scene.add(fill);
  scene.background=new T.Color(0xffbf90);scene.fog=new T.FogExp2(0x9a889b,.021);
  this.frame=0;this.scale=1;this.resize()
 }
 async light(){
  const env=await new HDRLoader().loadAsync('assets/sunset.hdr');
  env.mapping=T.EquirectangularReflectionMapping;this.scene.environment=env;this.scene.environmentIntensity=.84;this.scene.environmentRotation.y=1.95;
  this.scene.background=env;this.scene.backgroundRotation.y=1.95;this.scene.backgroundIntensity=1.1
  const sky=new T.Mesh(new T.SphereGeometry(91,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{skyMap:{value:env}},
   vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 ray;uniform sampler2D skyMap;
   void main(){
    vec3 n=normalize(ray);
    vec2 st=vec2(fract(atan(n.z,n.x)*.159155+.81),asin(n.y)*.31831+.5);
    vec3 cloud=texture2D(skyMap,st).rgb;
    vec3 sky=mix(vec3(1.7,.59,.26),vec3(.63,.21,.45),smoothstep(-.05,.21,n.y));
    sky=mix(sky,vec3(.12,.16,.46),smoothstep(.14,.5,n.y));
    float r=length(n-normalize(vec3(.46,.093,-1.)));
    gl_FragColor=vec4(sky*(.52+.55*min(cloud,vec3(2.)))+vec3(1.,.56,.23)*(1.7*exp(-r*9.)+4.*(1.-smoothstep(.018,.022,r))),1.);
   }`
  }));sky.renderOrder=-5;this.scene.add(sky)
 }
 resize(){
  this.u.quality.value=this.high?1:0;
  const w=innerWidth,h=innerHeight,a=w/h;
  const ratio=Math.min(devicePixelRatio,this.high?1.65:1,Math.sqrt((this.high?1350000:530000)/(w*h)))*this.scale;
  const x=Math.max(1,Math.floor(w*ratio)),y=Math.max(1,Math.floor(h*ratio));
  this.cam.aspect=this.mirror.aspect=a;this.cam.updateProjectionMatrix();this.renderer.setSize(x,y,false);this.rt.setSize(x,y);
  this.u.pix.value.set(1/x,1/y);this.ref.setSize(Math.max(1,Math.floor(x*.32)),Math.max(1,Math.floor(y*.32)));
  this.renderer.shadowMap.enabled=this.high;this.renderer.shadowMap.autoUpdate=this.high;
  if(this.floorUniforms){this.floorUniforms.screen.value.set(x,y);this.floorUniforms.amount.value=this.high?.34:0}
 }
 floorShader(mat){
  const u=this.floorUniforms={mirrorTex:{value:this.ref.texture},screen:{value:new T.Vector2(this.rt.width,this.rt.height)},amount:{value:this.high?.34:0},travel:{value:0}};
  this.floorSurface=mat;
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,u);
   shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n timber=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='varying vec3 timber; uniform float travel; uniform sampler2D mirrorTex; uniform vec2 screen; uniform float amount;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uvM=gl_FragCoord.xy/screen;
    uvM.y=1.-uvM.y;
    uvM+=normal.xy*.009;
    vec2 streak=vec2(0.,3.5)/screen;
    vec3 reflected=texture2D(mirrorTex,uvM).rgb*.56+
     .22*(texture2D(mirrorTex,uvM+streak).rgb+texture2D(mirrorTex,uvM-streak).rgb);
    float glancing=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
    outgoingLight=mix(outgoingLight,reflected,amount*(.48+1.22*glancing*glancing));
    float stripe=timber.z-travel+.58*timber.x;
    float pane=smoothstep(.055,.15,abs(fract(stripe*.25)-.5));
    float patchLight=smoothstep(.05,.55,.5+.5*cos(stripe*.69));
    outgoingLight+=vec3(.39,.142,.045)*pane*patchLight*smoothstep(-3.4,3.6,timber.x);
    #include <opaque_fragment>`)
  }
 }
 setHigh(b){this.high=b;this.scale=1;this.resize();this.scene.traverse(obj=>{if(obj.material)obj.material.needsUpdate=true})}
 paint(floor,motion,fade){
  if(this.floorUniforms)this.floorUniforms.travel.value=-this.floorSurface.map.offset.y*5.;
  const {renderer:r,cam:c,mirror:m,scene:s}=this;
  if(this.high&&this.frame++%2===0){
   floor.visible=false;m.position.copy(c.position);m.position.y*=-1;
   m.rotation.copy(c.rotation);m.rotation.x*=-1;m.rotation.z*=-1;m.fov=c.fov;m.updateProjectionMatrix();
   r.shadowMap.autoUpdate=false;r.setRenderTarget(this.ref);r.render(s,m);r.shadowMap.autoUpdate=true;floor.visible=true
  }
  this.u.motion.value=motion;this.u.fade.value=fade;
  r.setRenderTarget(this.rt);r.render(s,c);r.setRenderTarget(null);r.render(this.post,this.flat)
 }
}
