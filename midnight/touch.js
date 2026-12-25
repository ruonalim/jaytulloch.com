let lift=0,pull=0,pop=0
let brakeTap=0,brakeLevel=0
let fingers=new Map(),thumb=0,flick=0,flickFor=0,slideTime=0,slideSide=1,brakeForce=0,jet=false,bank=0,draft=0,streak=0,best=0,comboTime=0,surge=0
function resetTouch(){
 lift=pull=pop=0;fingers.clear();thumb=flick=flickFor=0;brakeTap=0;jet=false;brakeForce=slideTime=0
}
function circle(g){
 const a=g.points,w=g.right-g.left,h=g.bottom-g.top
 if(min(w,h)<30||min(w,h)<.42*max(w,h)||a.length<6)return false
 let cx=(g.left+g.right)/2,cy=(g.top+g.bottom)/2,sum=0,prev
 for(let [x,y] of a){
 let r=Math.atan2(y-cy,x-cx)
 if(prev!=null)sum+=Math.atan2(sin(r-prev),cos(r-prev))
 prev=r
 }
 return abs(sum)>5.05&&Math.hypot(a[0][0]-g.x,a[0][1]-g.y)<max(w,h)*.55?Math.sign(sum):0
}
function sample(g,e,up=false){
 let a=e.clientX,b=e.clientY,dx=a-g.a,dy=b-g.b
 if(Math.hypot(a-g.x,b-g.y)>2){
 if(g.points.length>=150)g.points.shift();g.points.push([a,b]);g.x=a;g.y=b;g.left=min(a,g.left);g.right=max(a,g.right);g.top=min(b,g.top);g.bottom=max(b,g.bottom)
 }
 if(g.kind==='drift'){g.input=axis(dx);return}
 let dir=circle(g)
 if(dir){
 slideTime=1.14;slideSide=dir;g.kind='drift';flickFor=0
 g.input=0;g.a=a;g.b=b
 note('POWER SLIDE',.7);return
 }

 const reach=Math.hypot(dx,dy)
 g.input=0
 if(bike&&dy>24&&(g.kind==='lift'||dy>abs(dx)*1.15)){
   g.kind='lift';g.force=clamp(dy/100,.4,1);g.input=axis(dx)*.7
 }else if((bike?-dy:dy)>max(25,abs(dx)*1.25)){
   g.kind='brake';g.force=clamp((abs(dy)-16)/95,.18,1)
   g.input=axis(dx)*.72
 }else if(reach>8||g.kind==='move'||g.kind==='brake'){
   g.kind='move';g.input=axis(dx)
   if(up&&performance.now()-g.start<215&&abs(dx)>16&&abs(dx)>abs(dy)){
     flick=g.input;flickFor=.09+.19*abs(flick)
   }
 }else if(!up&&e.pressure>.68&&e.pointerType!=='mouse')g.kind='boost'
}
function axis(dx){
 let u=clamp((abs(dx)-5)/clamp(innerWidth*.19,68,115))
 return Math.sign(dx)*(.45*u+.55*u*u)
}
function gestures(){
 let el=$('race')
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
 if(mode!=='run'||e.target.closest('button,nav')||e.button)return
 e.preventDefault();el.setPointerCapture(e.pointerId)
 let a=e.clientX,b=e.clientY,g={a,b,x:a,y:b,left:a,right:a,top:b,bottom:b,points:[[a,b]],start:performance.now(),kind:''}
 fingers.set(e.pointerId,g);sample(g,e)
 }
 el.onpointermove=e=>{let g=fingers.get(e.pointerId);if(g){for(let p of e.getCoalescedEvents?.()||[])sample(g,p);sample(g,e)}}
 el.onpointerup=e=>{let g=fingers.get(e.pointerId);if(g){sample(g,e,true);if(g.kind==='lift'&&performance.now()-g.start<250)pop=.46;if(g.kind==='brake'){brakeTap=.19;brakeLevel=g.force}}fingers.delete(e.pointerId)}
 el.onpointercancel=el.onlostpointercapture=e=>fingers.delete(e.pointerId)
}
function readTouch(dt){
 pop=max(0,pop-dt);pull=pop?1:0
 brakeTap=max(0,brakeTap-dt)
 flickFor=max(0,flickFor-dt);thumb=flickFor?flick:0;jet=false;brakeForce=brakeTap?brakeLevel:0
 for(let g of fingers.values()){
 if(g.input||g.kind==="move"){thumb=g.input||0;flickFor=0}
 if(!g.kind&&performance.now()-g.start>330)g.kind='boost'
 if(g.kind==='lift')pull=max(pull,g.force)
 if(g.kind==='boost')jet=true
 if(g.kind==='brake')brakeForce=max(brakeForce,g.force)
 }
}
function ribbon(){
 for(let g of fingers.values()){
 let r=W/innerWidth
 c.save();c.lineCap='round';c.lineJoin='round';c.lineWidth=3*r;c.strokeStyle=g.kind==='brake'?'#ff7249':g.kind==='boost'?'#55ecff':'#ccff38';c.shadowColor=c.strokeStyle;c.shadowBlur=9*r
 c.beginPath();for(let p of g.points.slice(-42))c.lineTo(p[0]*r,p[1]*r);c.stroke()
 c.beginPath();c.arc(g.x*r,g.y*r,23*r,0,PI*2);c.stroke();c.restore()
 }
}
