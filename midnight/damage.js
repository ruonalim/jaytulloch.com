let wear
function repair(){
 wear={damage:0,left:0,right:0,front:0,back:0,hits:0,wall:0,scrape:0,kick:0,side:1,sparks:0,wreck:0,reason:''}
}
repair()
function impact(loss,nx,nz,label){
 if(loss<.15||wear.wreck)return
 const side=nx>0?1:-1
 wear.damage=min(100,wear.damage+loss)
 wear[nz>0?'front':'back']+=loss*abs(nz)
 wear[side>0?'right':'left']+=loss*(abs(nx)+.2*abs(nz))
 wear.reason=label;wear.side=side;wear.sparks=.36
 if(loss>=1){
  wear.hits++;wear.kick=min(1,loss/26);flash=.19*wear.kick
  streak=0;boost*=1-min(.65,loss*.016)
  note(label+'  −'+Math.round(loss)+'%',.85)
 }
 if(wear.damage>=100){
  wear.wreck=1.5;surge=0;nitro=false;boost=0;resetTouch();keys={};note('TOTALLED',2)
 }
}
function barrier(dt){
 wear.wall=max(0,wear.wall-dt)
 if(abs(x)<6.85)return
 const side=Math.sign(x),closing=max(0,vx*side)
 x=side*6.85;collisionSlide=0
 if(!wear.wall&&closing>.75){
  impact(.39*closing*closing+.009*v*closing,side,0,'BARRIER')
  v=max(0,v-closing*.38);vx=-side*closing*.29
  yaw=-side*min(.64,closing*.075);heading=-side*min(.12,closing*.014)
 }else if(v>4){
  v=max(0,v-dt*14);wear.scrape+=dt*v*.093
  if(wear.scrape>=.35){impact(wear.scrape,side,0,'SCRAPE');wear.scrape=0}
  vx=0;heading*=.9
 }
 wear.wall=.22
}
// Rounded corners on the combined footprints allow glancing contacts.
function collide(o,dt){
 const dx=o.x-x,dz=o.z-dist
 const ax=max(0,abs(dx)-(bike?(o.racer?.24:o.bus?1.08:.75):o.bus?1.64:1.35)),az=max(0,abs(dz)-(bike?(o.racer?1.53:o.bus?5.1:2.65):o.bus?6.2:3.56))
 const r=Math.hypot(ax,az)
 if(r>=.6){if(r>.85)o.touch=false;return}
 let nx=Math.sign(dx)*ax/(r||1),nz=Math.sign(dz)*az/(r||1)
 if(!r){if(abs(dx)>.9)nx=Math.sign(dx);else nz=Math.sign(dz)||1}
 const share=o.racer?.5:.55,overlap=.6-r
 x-=nx*overlap*share;o.x+=nx*overlap*(1-share)
 dist-=nz*overlap*share;o.z+=nz*overlap*(1-share)
 const closing=(vx-o.sideV)*nx+(v-o.v)*nz
 if(closing<=0)return
 const change=closing*1.17*share
 collisionSlide-=nx*change;vx-=nx*change;v=max(0,v-nz*change)
 o.push=(o.push||0)+nx*closing*1.17*(1-share)
 o.v=max(0,o.v+nz*closing*1.17*(1-share))
 if(!o.touch){
  const torque=(dx*nz-dz*nx*.31)*change
  yaw+=clamp(torque*.048,-.86,.86)
  heading+=clamp(torque*.005,-.12,.12)
  impact(min(86,(bike?1.21:1)*(change*change*.086+change*.38)),nx,nz,abs(nz)<.55?'SIDESWIPE':nz>0?'FRONT IMPACT':'REAR IMPACT')
 }
 o.hit=clock;o.touch=true
}
function wreckStep(dt){
 wear.wreck=max(0,wear.wreck-dt)
 v=max(0,v-dt*38);dist+=v*dt;vx*=Math.exp(-dt*4)
 x=clamp(x+vx*dt,-6.85,6.85);slip*=.98
 for(let o of [...ai,...traffic])o.z+=o.v*dt
 if(!wear.wreck){
  mode='dnf';v=0
  panel('TOTALLED','<p>Race retired · '+wear.reason.toLowerCase()+'</p><div class=row>Distance <em>'+min(len,Math.round(dist))+' m</em></div><div class=row>Impacts <em>'+wear.hits+'</em></div><p>Repairs are free. Your upgrades stay fitted.</p>'+btn('Repair & retry','start()',true)+btn('Garage','home();garage()')+btn('Menu','home()'))
 }
}
function damageArt(px,py,w){
 if(!wear.damage)return
 c.save();c.translate(px,py);c.rotate(slip*.029);c.scale(w,w)
 for(let s of [-1,1]){
  let severity=wear[s<0?'left':'right']+wear.back*.5
  c.save();c.scale(s,1)
  if(severity>4){
   glow(.39,-.188,.081,.105,'#020414a6')
   for(let i=0;i<min(18,severity*.42);i++){
    let a=.31+rand(i+2)*.109,b=-.1-rand(i+22)*.14
    line(a,b,a+.057,b-.019,'#090c15',.006)
    line(a,b+.003,a+.056,b-.016,'#ccd6e69a',.002)
   }
   if(severity>22){
    path('M.209 -.294L.446 -.314 .412 -.267 .26 -.26Z','#0a101de8')
    path('M.263 -.269L.314 -.291 .339 -.276 .389 -.303','#efcdd7',.003)
   }
  }
  c.restore()
 }
 if(wear.damage>48){
  for(let j=0;j<12;j++){
   let u=(clock*.87+j/12)%1
   c.globalAlpha=(1-u)*min(.65,(wear.damage-48)/80)
   glow(wear.side*(.35+.075*sin(j+clock*2))+.12*u*sin(j),-.38-u*.58,.07+.2*u,.09+.23*u,'#657085dd')
  }
 }
 c.globalAlpha=1
 if(wear.sparks>0){
  let u=1-wear.sparks/.36
  for(let i=1;i<23;i++){
   let a=wear.side*(.46+rand(i)*u*.45),b=-.14+u*(rand(i+6)-.24)*.51
   line(a,b,a+.025*wear.side,b+.027,i%2?'#ffb337':'#fff3be',.003)
  }
 }
 c.restore()
}
