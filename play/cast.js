import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {mesh,cube,solid,shadow} from './office.js';
import {S,J,L} from './race.js';
const V=T.Vector3,PI=Math.PI;
const steel=solid(0x202530,{roughness:.41,metalness:.42}),gold=solid(0xffce61,{roughness:.18,metalness:.85,emissive:0x5f390b}),silver=solid(0xb8b8bf,{roughness:.37,metalness:.86}),blue=solid(0x2583ed),badge=solid(0xf3ead8);
const warm=['#babfd5','#f7be9f','#838691','#9bc7cd','#d6bb94','#bbc0a9','#fff1e7'];
function curve(o,points,radius,material,closed=false){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)),closed,'catmullrom',.5);
 return mesh(o,new T.TubeGeometry(path,32,radius,6,closed),material)
}
function accessories(type,b){
 const head=b.Head,neck=b.Neck;
 if(type==='runner'){
  const path=[];for(let i=0;i<32;i++){
   const a=PI*i/16,c=Math.cos(a);path.push([.109*Math.sin(a),-.016-.026*c-.062*Math.max(c,0)**2,.028+.116*c+.052*Math.max(c,0)])
  }
  curve(neck,path,.0045,gold,true);
  mesh(b.LeftHand,new T.TorusGeometry(.038,.009,6,18),steel,-.004,.007,-.009).rotation.x=1.02;
  mesh(b.LeftHand,cube,steel,0,.039,-.014,.043,.019,.04)
 }
 if(type==='pm'){
  curve(neck,[[-.062,.015,.032],[-.079,-.021,.104],[-.018,-.205,.192],[0,-.224,.19],[.018,-.205,.192],[.079,-.021,.104],[.064,.01,.041]],.009,blue);
  mesh(neck,cube,badge,0,-.261,.19,.093,.094,.008);mesh(neck,cube,blue,0,-.235,.197,.085,.017,.006);
  const pc=mesh(b.LeftForeArm,cube,silver,.105,-.03,.13,.033,.328,.235);pc.rotation.x=-.46;mesh(pc,cube,steel,.51,0,0,.06,.105,.139)
 }
 if(type==='dev'){
  const hoodMat=solid(0x3d464e,{roughness:.97,side:T.DoubleSide}),hood=new T.PlaneGeometry(1,1,22,8),a=hood.attributes.position;
  for(let i=0;i<a.count;i++){
   const r=a.getX(i)*Math.PI,t=a.getY(i)+.5;
   a.setXYZ(i,Math.sin(r)*(.144+.055*t),-.025-t*(.233*Math.cos(r)+.02)+.02*Math.cos(r*5),.027-(.134+.095*t)*Math.cos(r)-.036*Math.sin(Math.PI*t))
  }
  hood.computeVertexNormals();mesh(neck,hood,hoodMat);
  curve(neck,[[-.146,-.036,.046],[-.13,-.111,-.13],[0,-.27,-.196],[.13,-.111,-.13],[.146,-.036,.046]],.023,hoodMat);
  curve(head,[[-.093,.011,.015],[-.08,.119,.017],[0,.17,.012],[.08,.119,.017],[.093,.011,.015]],.013,steel);
  for(let side of [-1,1]){
   mesh(head,new T.CylinderGeometry(.052,.051,.038,14),steel,.099*side,.018,.006).rotation.z=PI/2;
   mesh(head,new T.CylinderGeometry(.038,.038,.012,14),silver,.12*side,.018,.006).rotation.z=PI/2
  }
 }
}
class Actor{
 constructor(scene,asset,type,index){
  const root=this.root=clone(asset.scene);scene.add(root);
  this.type=type;this.bones={};this.shadow=shadow(scene,1.25,1.42);this.body=null;this.id=index;
  this.mixer=new T.AnimationMixer(root);
  const skinTone=[0xffffff,0xd6ab9b,0xab784f,0xfbe7d9,0xb98867,0xffffff][index%6];
  root.traverse(o=>{
   if(o.isBone)this.bones[o.name]=o;
   if(o.isSkinnedMesh){
    o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;const m=o.material=o.material.clone();
    if(type==='runner'&&m.name==='hair'){
     m.userData.silver=true;
     m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
         float strand=clamp(dot(diffuseColor.rgb,vec3(.46,.4,.14))*23.,.078,.83);
         diffuseColor.rgb=vec3(.94,.95,.98)*strand;
         #include <color_fragment>`)
     }
    }
    if(type!=='runner'){
     if(m.name==='outfit'){m.color.set(warm[index%warm.length]);m.color.multiplyScalar(type==='pm'?1.8:1.4)}
     if(m.name==='skin'){m.color.set(skinTone);if(type==='exec')m.color.multiplyScalar(1.3)}
     if(m.name==='hair')m.color.multiplyScalar(.64+index%3)
    }
   }
  });
  accessories(type,this.bones);this.actions={};
  for(const clip of asset.animations){
   const a=this.actions[clip.name]=this.mixer.clipAction(clip);
   if(clip.name!=='sprint'&&clip.name!=='chase'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}
  }
  this.stride=type==='runner'||index%3===0?'sprint':'chase';
  root.scale.setScalar(type==='runner'?1:.95+(index*17%9)*.013)
 }
 play(name){
  const next=this.actions[name];if(this.act===next)return;
  if(this.act)this.act.fadeOut(.095);
  next.reset();next.enabled=true;next.setEffectiveWeight(1);
  if(this.act)next.fadeIn(.095);next.play();this.act=next
 }
 pose(name,x,y,z,yaw,t=0,rate=1,lean=0,dt=0){
  this.root.visible=this.shadow.visible=true;this.root.position.set(x,y,z);this.root.rotation.set(0,yaw,lean,'YXZ');
  this.shadow.position.set(x,.021,z);
  const fade=Math.max(.35,1-y*.4);this.shadow.scale.set(1.21*fade,1.65*fade,1);
  this.play(name);
  if(name==='sprint'||name==='chase')this.act.timeScale=rate;
  else{this.act.paused=true;this.act.time=Math.min(.999,Math.max(t,0))*this.act.getClip().duration}
  this.mixer.update(dt)
 }
 hide(){this.root.visible=this.shadow.visible=false}
 reset(){this.body=null;this.act=null;this.mixer.stopAllAction();this.play(this.stride);this.act.time=(this.id*.097)%this.act.getClip().duration;this.mixer.update(0);this.hide()}
}
export class Cast{
 static async load(scene,report){
  const loader=new GLTFLoader(),assets={};
  await Promise.all(['runner','pm','dev','exec'].map(async s=>{assets[s]=await loader.loadAsync('assets/'+s+'.glb');report()}));
  return new Cast(scene,assets)
 }
 constructor(scene,assets){
  this.hero=new Actor(scene,assets.runner,'runner',0);
  this.crew=Array.from({length:22},(_,i)=>{
   const type=['pm','dev','exec','pm','exec','dev','dev','pm','exec'][i%9];
   return new Actor(scene,assets[type],type,i+1)
  });this.all=[this.hero,...this.crew];this.reset()
 }
 reset(){this.all.forEach(a=>a.reset())}
 running(r,dt,ratio){
  const move=r.lane*L-r.x,air=r.air;
  this.hero.pose(r.trip?'trip':r.jump?'jump':'sprint',r.x,air*.89,0,PI-move*.19-r.spin/.48*4*PI,r.trip?1-r.trip/S:1-r.jump/J,Math.min(1.4,.98+Math.max(r.v-8,0)*.057),move*.125,dt);
  const lead=r.lead*.01,narrow=ratio<.91;
  for(let i=0;i<this.crew.length;i++){
   const a=this.crew[i],side=i%2===0?-1:1,rank=i>>1;
   const z=.83+2.65*(1-Math.exp(-r.coffeeGap/8))*Math.min(1,lead*5)+lead*(narrow?2.24:2.19)+rank*.8+(i%2)*.115+.098*Math.sin(r.t*3+i);
   const spread=(narrow?.63:1.02)*(.74+.32*lead)+(rank%3)*.27;
   const x=T.MathUtils.clamp(r.x*.76+side*spread+.10*Math.sin(r.t*2+i),-2.79,2.79);
   a.base=[x,z];
   if(i>=8||z>(narrow?5.12:4.92)){a.hide();continue}
   a.pose(a.stride,x,0,z,PI+.12*side,0,(.98+(i%5)*.047)*(1+.056*(r.crewPace-8.35)),0,dt)
  }
 }
}
