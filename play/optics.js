import * as T from 'three';
import {HDRLoader} from './vendor/loaders/HDRLoader.js';
const grade=`
varying vec2 vUv;
uniform sampler2D frame,depthMap;
uniform vec2 pix;
uniform float motion,fade;
float distAt(vec2 uv){
 float d=texture2D(depthMap,uv).r;
 return .09*105./(105.-d*(105.-.09));
}
void main(){
 vec2 p=vUv-.5;
 float d=distAt(vUv);
 float blur=smoothstep(14.,48.,d)*1.8+1.4*(1.-smoothstep(.4,1.9,d));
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
  const sun=new T.DirectionalLight(0xffb17c,3.1);
  sun.position.set(9,5.3,-4);sun.target.position.set(-2,0,-9);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00028;sun.shadow.normalBias=.015;
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:10,bottom:-10,near:.5,far:43});sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target,new T.HemisphereLight(0xe0efff,0xbba2a4,1.45));
  const rim=new T.DirectionalLight(0xffe5c6,1.45);rim.position.set(2,4,-9);scene.add(rim);
  scene.background=new T.Color(0xffbf90);scene.fog=new T.FogExp2(0x998888,.024);
  this.frame=0;this.scale=1;this.resize()
 }
 async light(){
  const env=await new HDRLoader().loadAsync('assets/sunset.hdr');
  env.mapping=T.EquirectangularReflectionMapping;this.scene.environment=env;this.scene.environmentIntensity=.84;this.scene.environmentRotation.y=1.95;
  this.scene.background=env;this.scene.backgroundRotation.y=1.95;this.scene.backgroundIntensity=1.35
 }
 resize(){
  const w=innerWidth,h=innerHeight,a=w/h;
  const ratio=Math.min(devicePixelRatio,this.high?1.65:1,Math.sqrt((this.high?1350000:530000)/(w*h)))*this.scale;
  const x=Math.max(1,Math.floor(w*ratio)),y=Math.max(1,Math.floor(h*ratio));
  this.cam.aspect=this.mirror.aspect=a;this.cam.updateProjectionMatrix();this.renderer.setSize(x,y,false);this.rt.setSize(x,y);
  this.u.pix.value.set(1/x,1/y);this.ref.setSize(Math.max(1,Math.floor(x*.32)),Math.max(1,Math.floor(y*.32)));
  this.renderer.shadowMap.enabled=this.high;this.renderer.shadowMap.autoUpdate=this.high;
  if(this.floorUniforms){this.floorUniforms.screen.value.set(x,y);this.floorUniforms.amount.value=this.high?.34:0}
 }
 floorShader(mat){
  const u=this.floorUniforms={mirrorTex:{value:this.ref.texture},screen:{value:new T.Vector2(this.rt.width,this.rt.height)},amount:{value:this.high?.34:0}};
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,u);
   shader.fragmentShader='uniform sampler2D mirrorTex; uniform vec2 screen; uniform float amount;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uvM=gl_FragCoord.xy/screen;
    uvM.y=1.-uvM.y;
    uvM+=normal.xy*.009;
    vec3 reflected=texture2D(mirrorTex,uvM).rgb;
    float glancing=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
    outgoingLight=mix(outgoingLight,reflected,amount*(.29+.96*glancing*glancing));
    #include <opaque_fragment>`)
  }
 }
 setHigh(b){this.high=b;this.scale=1;this.resize();this.scene.traverse(obj=>{if(obj.material)obj.material.needsUpdate=true})}
 paint(floor,motion,fade){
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
