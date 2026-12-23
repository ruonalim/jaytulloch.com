import * as T from 'three';
// Articulated Verlet particles inherit the last animated pose.
const V=T.Vector3,Q=T.Quaternion,tmp=new V(),axis=new V(),q=new Q(),parentQ=new Q();
const dt=1/60,pi=Math.PI,clamp=t=>Math.min(1,Math.max(0,t));
const parts={Hips:[.188,'Spine'],Spine:[.143,'Chest'],Chest:[.22,'Neck'],Neck:[.115,'Head'],Head:[.139,'Crown'],Crown:[.086]};
for(const s of ['Left','Right'])for(const [k,r,n] of [['Shoulder',.123,'Arm'],['Arm',.132,'ForeArm'],['ForeArm',.09,'Hand'],['Hand',.082],['UpLeg',.135,'Leg'],['Leg',.112,'Foot'],['Foot',.093,'Toe'],['Toe',.071]])parts[s+k]=[r,n?s+n:null];
class Body{
 constructor(actor,velocity){
  this.actor=actor;actor.body=this;actor.root.updateMatrixWorld(true);
  this.points=[];this.index={};this.links=[];this.collide=[];
  for(const [key,[r,target]] of Object.entries(parts)){
   const bone=actor.bones[key];let pos;
   if(bone)pos=bone.getWorldPosition(new V());
   else if(key==='Crown')pos=actor.bones.Head.localToWorld(new V(0,.118,.024));
   else pos=actor.bones[key.replace('Toe','Foot')].localToWorld(new V(0,-.032,.14));
   let prev=pos.clone().addScaledVector(velocity,-dt);prev.y+=.007*Math.sin(this.points.length*5.3+actor.id);
   let p=this.index[key]={key,pos,prev,r,bone,target,quat:new Q(),base:bone?.getWorldQuaternion(new Q()),follow:bone?.parent};
   this.points.push(p);if(!['LeftShoulder','RightShoulder','Spine','Neck','Crown','LeftToe','RightToe'].includes(key))this.collide.push(p)
  }
  for(let p of this.points)if(p.target){p.next=this.index[p.target];p.rest=p.next.pos.clone().sub(p.pos).normalize();this.limb(p.key,p.target)}
  const torso=['Hips','Spine','Chest','Neck','LeftShoulder','RightShoulder','LeftArm','RightArm'];
  for(let i=0;i<torso.length;i++)for(let j=i+2;j<torso.length;j++)this.limb(torso[i],torso[j],.65,.99,1.01);
  this.limb('Hips','Head',.72,.82,1.02);this.limb('Neck','Crown',.81,.91,1);this.limb('LeftUpLeg','RightUpLeg');this.limb('LeftArm','RightArm');
  for(const s of ['Left','Right']){
   this.limb('Hips',s+'UpLeg');this.limb('Spine',s+'UpLeg');this.limb('Chest',s+'UpLeg',.82);
   this.limb(s+'Arm',s+'Hand',.8,.46,1.64);this.limb(s+'UpLeg',s+'Foot',.82,.47,1.3);
   this.limb(s+'Leg',s+'Toe',.86,.88,1.15);this.limb('Chest',s+'Leg',.73,.53,1.09)
  }
 }
 limb(a,b,k=1,lo=1,hi=1){
  a=this.index[a];b=this.index[b];const len=a.pos.distanceTo(b.pos);
  this.links.push({a:a.pos,b:b.pos,min:len*lo,max:len*hi,k:k*.5})
 }
 integrate(){
  for(const {pos:p,prev,r} of this.points){
   tmp.subVectors(p,prev).multiplyScalar(p.y<=r+.02?.70:.965);
   if(tmp.lengthSq()>.009)tmp.setLength(.094);
   prev.copy(p);p.add(tmp);p.y-=dt*dt*11.8
  }
 }
 solve(){
  for(const c of this.links){
   const {a,b,k}=c,x=a.x-b.x,y=a.y-b.y,z=a.z-b.z,d=Math.sqrt(x*x+y*y+z*z)+1e-8;
   if(d>=c.min&&d<=c.max)continue;
   const f=k*(1-(d<c.min?c.min:c.max)/d);
   a.x-=x*f;a.y-=y*f;a.z-=z*f;b.x+=x*f;b.y+=y*f;b.z+=z*f
  }
  for(const {pos:p,prev,r} of this.points){
   if(p.y<r){p.y=r;prev.y=r;prev.x+=.6*(p.x-prev.x);prev.z+=.6*(p.z-prev.z)}
   p.x=Math.max(-3.08+r,Math.min(3.08-r,p.x))
  }
 }
 sync(){
  const a=this.actor,hip=this.index.Hips.pos;
  a.bones.Hips.position.copy(a.root.worldToLocal(tmp.copy(hip)));
  a.shadow.position.set(hip.x,.019,hip.z);a.shadow.scale.set(1.6,2.05,1);
  a.root.getWorldQuaternion(parentQ);
  for(const p of this.points){
   if(!p.next)continue;
   axis.subVectors(p.next.pos,p.pos).normalize();p.quat.setFromUnitVectors(p.rest,axis).multiply(p.base);
   p.bone.quaternion.copy(q.copy(this.index[p.follow.name]?.quat||parentQ).invert().multiply(p.quat))
  }
 }
}
function collide(a,b){
 if(a.index.Chest.pos.distanceToSquared(b.index.Chest.pos)>4.9)return;
 for(const A of a.collide){
  const p=A.pos;
  for(const B of b.collide){
   const v=B.pos,y=p.y-v.y;if(Math.abs(y)>.45)continue;
   const x=p.x-v.x,z=p.z-v.z,r=A.r+B.r,d2=x*x+y*y+z*z;
   if(d2>=r*r||d2<1e-12)continue;
   const f=(r/Math.sqrt(d2)-1)*.47;
   p.x+=x*f;p.y+=y*f;p.z+=z*f;v.x-=x*f;v.y-=y*f;v.z-=z*f;
   if(Math.abs(y)>.11){A.prev.x+=(p.x-A.prev.x)*.14;A.prev.z+=(p.z-A.prev.z)*.14;B.prev.x+=(v.x-B.prev.x)*.14;B.prev.z+=(v.z-B.prev.z)*.14}
  }
 }
}
export class Pile{
 constructor(cast,race,sfx){
  this.bodies=[];this.t=0;this.cast=cast;this.sfx=sfx;this.acc=0;
  this.startX=race.x;this.center=race.x*.59;this.startY=race.air*.89;
  this.shots=cast.crew.map((a,i)=>{
   const delay=i===0?0:.21+i*.142;
   const offset=i<2?0:Math.sin(i*2.4)*1.2;
   const targetX=this.center+.52*Math.sin(i*2.78),targetZ=-1.05+.39*Math.cos(i*1.92);
   const angle=i<2?(i?-.54:.4):[.92,-1.07,.21,-.36,1.3,-1.28][i%6]+offset*.4;
   const startX=i<2?a.base[0]:T.MathUtils.clamp(this.center+Math.sin(angle)*2.34,-2.82,2.82);
   const startZ=i<2?a.base[1]:targetZ+1.17+Math.cos(angle)*1.9;
   return {a,i,delay,targetX,targetZ,startX,startZ,yaw:Math.atan2(targetX-startX,targetZ-startZ),launch:i<2?.81:.82+.14*Math.sin(i*3)}
  })
 }
 spawn(actor,vel){this.bodies.push(new Body(actor,vel));this.sfx.cue('body')}
 tick(step){
  const t=this.t+=step,hero=this.cast.hero;
  if(!hero.body){
   const f=clamp((t-.15)/.93),fx=f*f*(3-2*f);
   hero.pose(f?'fall':hero.stride,T.MathUtils.lerp(this.startX,this.center,f),this.startY*(1-f),-1.15*fx-.3*Math.min(t,.3),pi,f,.46,.12*Math.sin(f*pi),step*.75);
   if(f>=.85)this.spawn(hero,new V(0,-1.56,-1.22))
  }
  for(let {a,i,delay,targetX,targetZ,startX,startZ,yaw,launch} of this.shots){
   if(a.body)continue;
   const u=t-delay;
   if(u<0){
    const z=startZ-u*3.9;if(z>7){a.hide();continue}
    a.pose(a.stride,startX,0,z,yaw*.18+Math.sign(yaw)*pi*.82,0,.55,0,step);continue
   }
   const f=clamp(u/launch),h=.08+i*.056;
   a.pose('dive',T.MathUtils.lerp(startX,targetX,f),Math.sin(pi*f)*(.34+i*.017)+f*(h-.31),T.MathUtils.lerp(startZ,targetZ,f),yaw,f,.6,.18*Math.cos(i*2)*f,step*.82);
   if(f>.87)this.spawn(a,new V((targetX-startX)*.79,-1.32,(targetZ-startZ)*.79))
  }
  this.acc+=step*.69;
  while(this.acc>=dt){
   this.acc-=dt;for(const b of this.bodies)b.integrate();
   for(let k=0;k<5;k++){
    if(k%2===0)for(let i=0;i<this.bodies.length;i++)for(let j=0;j<i;j++)collide(this.bodies[i],this.bodies[j]);
    for(const b of this.bodies)b.solve()
   }
  }
  for(const b of this.bodies)b.sync()
 }
}
