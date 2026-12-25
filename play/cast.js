import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {mesh,cube,solid,shadow,pickup,workstations} from './office.js';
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
  const pc=mesh(b.LeftForeArm,cube,silver,.105,-.03,.13,.033,.328,.235);pc.name='laptop';pc.rotation.x=-.46;mesh(pc,cube,steel,.51,0,0,.06,.105,.139)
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
// Average the two halves in mirrored bone space, then shorten the stance
// interval so the planted trainer moves back faster under the body.
function sprintCycle(source){
 const count=64,times=Array.from({length:count+1},(_,i)=>i*source.duration/count)
 const samplers=Object.fromEntries(source.tracks.map(t=>[t.name,t.createInterpolant()]))
 return new T.AnimationClip('sprint',source.duration,source.tracks.map(track=>{
  const name=track.name,other=name.replace(/^(Left|Right)/,s=>s==='Left'?'Right':'Left')
  const keys=[]
  for(let i=0;i<=count;i++){
   const f=i/count,phase=f+.027*Math.sin(4*PI*(f-.116)),t=phase-Math.floor(phase)
   if(name==='Hips.position'){
    const y=samplers[name].evaluate(t*source.duration)[1],y2=samplers[name].evaluate((t+.5)%1*source.duration)[1]
    keys.push(0,(y+y2)*.5,0);continue
   }
   const q=new T.Quaternion().fromArray(samplers[name].evaluate(t*source.duration))
   const mirror=new T.Quaternion().fromArray(samplers[other].evaluate((t+.5)%1*source.duration))
   mirror.y*=-1;mirror.z*=-1;q.slerp(mirror,.5)
   if(name==='Spine.quaternion')q.premultiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-.115))
   if(name.includes('UpLeg'))q.premultiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),name.startsWith('Left')?.034:-.034))
   keys.push(...q.toArray())
  }
  return new track.constructor(name,times,keys)
 }))
}
function aim(bone,tip,point,weight){
 const start=bone.getWorldPosition(new V()),rot=bone.getWorldQuaternion(new T.Quaternion())
 const delta=new T.Quaternion().setFromUnitVectors(tip.getWorldPosition(new V()).sub(start).normalize(),point.clone().sub(start).normalize())
 const local=bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(delta).multiply(rot)
 bone.quaternion.slerp(local,weight)
}
function drink(actor,age){
 const cup=actor.cup,b=actor.bones
 cup.visible=age>=0&&age<1.48
 if(!cup.visible)return
 const ease=T.MathUtils.smoothstep,up=ease(age,0,.46)*(1-ease(age,.91,1.42)),tilt=up*1.03
 const root=actor.root,hand=b.RightHand,arm=b.RightArm,fore=b.RightForeArm
 b.Chest.rotateY(-.26*up);b.Head.rotateY(-.37*up);b.Head.rotateX(-.12*up)
 const mouth=b.Head.localToWorld(new V(-.025,.012,.104))
 const axis=new V(.38*Math.sin(tilt),Math.cos(tilt),-.925*Math.sin(tilt)).applyQuaternion(root.quaternion)
 const grip=mouth.addScaledVector(axis,-.112).lerp(root.localToWorld(new V(-.37,1.03,.31)),1-up)
 const target=grip.clone().add(new V(-.063,-.053,-.045).applyQuaternion(root.quaternion))
 const shoulder=arm.getWorldPosition(new V()),line=target.clone().sub(shoulder),len=line.length()
 line.normalize()
 const pole=new V(-1,-1,.23).applyQuaternion(root.quaternion)
 pole.addScaledVector(line,-line.dot(pole)).normalize()
 const l=fore.position.length(),h=hand.position.length(),x=(l*l-h*h+len*len)/(2*len)
 const elbow=shoulder.addScaledVector(line,x).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-x*x)))
 const weight=ease(age,0,.14)*(1-ease(age,1.25,1.48))
 aim(arm,fore,elbow,weight);aim(fore,hand,target,weight)
 cup.position.copy(hand.getWorldPosition(new V())).add(new V(.063,.053,.045).applyQuaternion(root.quaternion))
 cup.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize())
 cup.scale.setScalar(.31*(1-ease(age,1.27,1.48)))
}
const leads=[
 ['exec','Chief of Staff','Can you cover my board meeting?',0xc11248,0x220f22,0x301920],
 ['dev','Engineering Director','Can you approve the hotfix?',0xffedcf,0x241e2d,0xb7502d],
 ['pm','Product Director','Can you redesign this by lunch?',0x009a80,0x081f28,0x211521],
 ['exec','Chief Marketing Officer','Can we make the logo bigger?',0x7740c5,0x201633,0xe7ac68]
]
function styleLead(actor,look){
 const [,title,line,jacket,trousers,hair]=look
 actor.style={title,line}
 actor.root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const m=o.material
  if(m.name==='hair'){m.color.set(hair).multiplyScalar(6);m.roughness=.42}
  if(m.name==='shoes'){m.color.set(trousers);m.roughness=.24}
  if(m.name!=='outfit')return
  m.map=null;m.color.set(0xffffff);m.roughness=.42
  const dusk=m.onBeforeCompile
  m.customProgramCacheKey=()=>'tailored-dusk'
  m.onBeforeCompile=s=>{
   dusk(s)
   s.uniforms.jacket={value:new T.Color(jacket)}
   s.uniforms.trousers={value:new T.Color(trousers)}
   s.vertexShader='varying vec3 cut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncut=position;')
   s.fragmentShader='varying vec3 cut; uniform vec3 jacket, trousers;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float waist=cut.y-1.028;
    float lapel=abs(cut.x)-max(0.,cut.y-1.145)*.32;
    diffuseColor.rgb=waist<0.?trousers:jacket;
    if(cut.z>.06 && lapel<0.) diffuseColor.rgb=trousers;
    if(abs(cut.x)<.205 && abs(waist)<.019) diffuseColor.rgb=abs(cut.x)<.036?vec3(.93,.54,.17):vec3(.016);
   `)
  }
 })
 const b=actor.bones
 for(const side of [-1,1])mesh(b.Head,new T.TorusGeometry(.026,.003,6,22),gold,side*.09,-.036,.008).rotation.y=side*.65
 for(const y of [.006,.021])mesh(b.RightHand,new T.TorusGeometry(.037,.005,6,18),gold,0,y,0).rotation.x=1.22
}
class Actor{
 constructor(scene,asset,type,index,look){
  const root=this.root=clone(asset.scene);scene.add(root);
  this.type=type;this.bones={};this.shadow=shadow(scene,1.25,1.42);this.body=null;this.id=index;
  this.mixer=new T.AnimationMixer(root);
  const skinTone=[0xffffff,0xd6ab9b,0xab784f,0xfbe7d9,0xb98867,0xffffff][index%6];
  root.traverse(o=>{
   if(o.isBone)this.bones[o.name]=o;
   if(o.isSkinnedMesh){
    o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;const m=o.material=o.material.clone();
    if(['skin','outfit','hair'].includes(m.name)){
     const skin=m.name==='skin',fabric=m.name==='outfit'
     m.roughness=skin?.56:fabric?.81:.63
     m.customProgramCacheKey=()=>m.name+'-dusk'
     m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       float silhouette=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
       float sunEdge=smoothstep(-.45,.8,normal.x+.32*normal.y);
       outgoingLight+=silhouette*mix(vec3(.036,.055,.12),vec3(.65,.266,.071),sunEdge)*${skin?'1.15':'0.72'};
       ${fabric?`#ifdef USE_MAP
        vec2 weaveUV=vMapUv*1240.;
        float fine=1.-smoothstep(.6,3.,length(fwidth(weaveUV)));
        outgoingLight*=1.+.082*fine*sin(weaveUV.x)*cos(weaveUV.y);
        #endif`:''}
       #include <opaque_fragment>`)
     }
    }
    if(type==='runner'&&m.name==='hair'){
     const highlight=m.onBeforeCompile;m.customProgramCacheKey=()=>'silver-dusk'
     m.userData.silver=true;
     m.onBeforeCompile=shader=>{
      highlight(shader)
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
  if(look)styleLead(this,look)
  else accessories(type,this.bones)
  this.actions={};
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
const requests={
 pm:['Can you sign this off?','Can you join a quick sync?','Can you update the roadmap?'],
 dev:['Can you send the specs?','Can you check staging?','Can you unblock my ticket?'],
 exec:['Can you redo the deck?','Can you present in five?','Can you make it pop?']
}
const ease=T.MathUtils.smoothstep
function seated(a,x,z,t,look,rise,side){
 const b=a.bones,scale=a.root.scale.x
 a.root.visible=true;a.shadow.visible=false
 a.root.position.set(x,0,z);a.root.rotation.set(0,PI+side*rise*1.27,0)
 for(const bone of Object.values(b))bone.quaternion.identity()
 b.Hips.position.set(0,T.MathUtils.lerp(.59/scale,1,rise),0)
 b.Spine.rotation.x=.17+.2*Math.sin(rise*PI)+.018*Math.sin(t*2)
 b.Chest.rotation.y=side*look*.57
 b.Head.rotation.set(.21-.28*look,side*look*.94+.26*Math.sin(t*1.6),0)
 for(const s of [-1,1]){
  const n=s===1?'Left':'Right',f=1-rise
  b[n+'UpLeg'].rotation.x=-1.45*f;b[n+'Leg'].rotation.x=1.52*f
  b[n+'Arm'].rotation.set(-.42*f,0,-s*.66)
  b[n+'ForeArm'].rotation.set(-.45*f+.066*Math.sin(17*t+s*1.6),s*.21,-s*.17)
  b[n+'Hand'].rotation.x=.09*Math.sin(t*21+s)
  if(rise<1){
   const shoulder=b[n+'Arm'],fore=b[n+'ForeArm'],hand=b[n+'Hand']
   const wrist=new V(x-s*.132,.872+.017*Math.sin(t*15+s*2),z-.445)
   const elbow=new V(x-s*.27,.87,z-.15)
   aim(shoulder,fore,elbow,f*(1-look));aim(fore,hand,wrist,f*(1-look))
  }
 }
}
export class Cast{
 static async load(scene,report){
  const loader=new GLTFLoader(),assets={};
  await Promise.all(['runner','pm','dev','exec'].map(async s=>{assets[s]=await loader.loadAsync('assets/'+s+'.glb');report()}));
  return new Cast(scene,assets)
 }
 constructor(scene,assets){
  assets.runner.animations=assets.runner.animations.map(a=>a.name==='sprint'?sprintCycle(a):a)
  this.hero=new Actor(scene,assets.runner,'runner',0);
  const cup=this.hero.cup=pickup(true).children[0];cup.remove(...cup.children.slice(-2));scene.add(cup);cup.visible=false
  this.crew=Array.from({length:22},(_,i)=>{
   const type=['pm','dev','exec','pm','exec','dev','dev','pm','exec'][i%9];
   return new Actor(scene,assets[type],type,i+1)
  });
  const featured=leads.map((look,i)=>new Actor(scene,assets.pm,look[0],23+i,look))
  this.crew.unshift(...featured.slice(0,2))
  this.crew.splice(8,0,...featured.slice(2))
  this.initial=this.crew.slice()
  this.all=[this.hero,...this.crew];this.reset()
 }
 reset(){this.crew=this.initial.slice();this.all.forEach(a=>{a.reset();const pc=a.root.getObjectByName('laptop');if(pc)pc.visible=true});this.desks=new Map();this.lastCall=-5;this.calls=0}
 staff(r,dt){
  const start=Math.floor((r.distance+8)/16),used=new Set(),rows=[]
  for(let n=start-1;n<=start+2;n++){
   const k=Math.max(0,Math.floor(n/5))%8
   for(const s of workstations(k)){
    const z=r.distance-16*n+s.z+.997,id=n+'/'+s.i+'/'+s.side
    if(z< -22||z>3.8)continue
    rows.push({...s,id,z,x:s.x-.606*s.side})
    used.add(id)
   }
  }
  for(const [id,w] of this.desks)if(!used.has(id)&&w.at==null){w.a?.hide();this.desks.delete(id)}
  const taken=new Set([...this.desks.values()].map(w=>w.a))
  for(const s of rows){
   if(this.desks.has(s.id))continue
   const pool=this.crew.slice(8).filter(a=>!taken.has(a))
   const preferred=['pm','dev','exec'][(Math.round((r.distance-s.z+5.4)/16)+s.i+(s.side<0?1:0))%3]
   const feature=s.i===0&&s.side===(this.calls%2?-1:1)&&s.z< -6
   const a=(feature&&pool.find(o=>o.style))||pool.find(o=>!o.style&&o.type===preferred)||pool[0]
   if(!a)continue
   taken.add(a);const pc=a.root.getObjectByName('laptop');if(pc)pc.visible=false
   this.desks.set(s.id,{a,...s,origin:s.z-r.distance})
  }
  for(const [id,w] of this.desks){
   const {a,side,x}=w,z=r.distance+w.origin
   if(!a)continue
   if(w.at==null&&w.i===0&&(side===(this.calls%2?-1:1)||Math.floor((r.distance-z)/80)%8===4)&&z>=-Math.max(11,r.v*.9)&&z< -6&&r.t-this.lastCall>3.75&&r.power!=='Appear offline'&&r.power!=='Decline all'){
    w.at=r.t;this.lastCall=r.t
    const who={pm:'Product',dev:'Engineering',exec:'C-suite'}[a.type]
    r.emit('request',[a.style?.title||who,a.style?.line||requests[a.type][this.calls%3]]);this.calls++;r.nextTalk=r.t+3.15
   }
   const age=w.at==null?-1:r.t-w.at,rise=ease(age,.13,.47),turn=ease(age,0,.22)
   if(age<.47){
    seated(a,x-side*.45*rise,z+.23*rise,r.t+a.id,turn*(1-rise),rise,side)
    continue
   }
   const i=side<0?0:1,target=this.crew[i].base
   const f=ease(age,.47,1.27),advance=Math.min(z+.23,target[1]+.6)
   const px=T.MathUtils.lerp(x-side*.45,target[0],f),pz=T.MathUtils.lerp(advance,target[1],f)
   if(!w.standing)w.standing=Object.values(a.bones).map(b=>b.quaternion.clone())
   a.pose(a.stride,px,0,pz,PI+side*(1.27-1.15*f),0,1,0,dt)
   if(age<.66)Object.values(a.bones).forEach((bone,j)=>bone.quaternion.slerp(w.standing[j],1-ease(age,.47,.66)))
   a.base=[px,pz]
   if(f===1){
    const slot=this.crew.indexOf(a),back=this.crew[i+6]
    for(let j=i+6;j>i;j-=2)this.crew[j]=this.crew[j-2]
    this.crew[i]=a;this.crew[slot]=back;back.hide()
    if(z>3.8)this.desks.delete(id);else{w.a=null;w.at=null}
   }
  }
 }
 running(r,dt,ratio){
  const move=r.lane*L-r.x,air=r.air;
  const rate=Math.min(1.31,1.04+Math.max(0,r.v-8.35)*.037)
  this.hero.pose(r.trip?'trip':r.jump?'jump':'sprint',r.x,air*.89,0,PI-move*.12-r.spin/.48*4*PI,r.trip?1-r.trip/S:1-r.jump/J,rate,-move*.068,dt);
  if(!r.jump&&!r.trip&&!r.slide)this.hero.root.position.y-=.054
  r.footPhase=this.hero.act.time/this.hero.act.getClip().duration
  drink(this.hero,r.burst&&!r.spin&&!r.slide?2.45-r.burst:2)
  const lead=r.lead*.01,narrow=ratio<.91;
  if(r.slide){
   const f=Math.min(1,(.94-r.slide)*9,r.slide*7),q=new T.Quaternion()
   for(const [name,b] of Object.entries(this.hero.bones)){
    const x=({Spine:-1.22,Neck:.86,LeftUpLeg:-1.6,RightUpLeg:-2.14,RightLeg:1.13,LeftLeg:.19,LeftArm:.52,RightArm:.52})[name]||0
    b.quaternion.slerp(q.setFromEuler(new T.Euler(x,0,name==='LeftArm'?-.66:name==='RightArm'?.66:0)),f)
   }
   this.hero.bones.Hips.position.y+=(.27-this.hero.bones.Hips.position.y)*f
  }
  for(let i=0;i<this.crew.length;i++){
   const a=this.crew[i],side=i%2===0?-1:1,rank=i>>1;
   const z=.83+2.65*(1-Math.exp(-r.coffeeGap/8))*Math.min(1,lead*5)+lead*(narrow?2.24:2.19)+rank*.8+(i%2)*.115+.098*Math.sin(r.t*3+i);
   const spread=(narrow?.63:1.02)*(.74+.32*lead)+(rank%3)*.27;
   const x=T.MathUtils.clamp(r.x*.76+side*spread+.10*Math.sin(r.t*2+i),-2.79,2.79);
   a.base=[x,z];
   if(i>=8||z>(narrow?5.12:4.92)){a.hide();continue}
   a.pose(a.stride,x,0,z,PI+.12*side,0,(.98+(i%5)*.047)*(1+.056*(r.crewPace-8.35)),0,dt)
   a.shadow.scale.set(1.5,3.4+2*(1-lead),1);a.shadow.position.z-=1.05
  }
  this.staff(r,dt)
 }
}
