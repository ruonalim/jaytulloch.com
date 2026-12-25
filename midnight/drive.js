let orbit=.66,dragX=null
addEventListener('pointerdown',e=>{if(!bike&&mode==='home'&&$('panel').hidden&&!e.target.closest('button')&&e.clientY>innerHeight*.31)dragX=e.clientX})
addEventListener('pointermove',e=>{if(dragX!=null&&mode==='home'){orbit+=(e.clientX-dragX)*6/innerWidth;dragX=e.clientX;frame.static=null}})
for(let type of ['pointercancel','pointerup','blur'])addEventListener(type,()=>{dragX=null;frame.static=null})
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),sky=new Image,PI=Math.PI,{sin,cos,abs,max,min,floor}=Math,clamp=(a,b=0,d=1)=>max(b,min(a,d)),rand=n=>abs(sin(n*21.21)*4327)%1
// Visual state runs on the vehicle's fixed simulation steps.
const lens={pitch:0,roll:0,fast:0,brake:0,jet:0,rail:0,tracks:[],trail:[],side:1}
function resetLens(){
 Object.assign(lens,{pitch:0,roll:0,fast:0,brake:0,jet:0,rail:0,tracks:[],trail:[],burn:false})
}
function optics(dt,slide,brake,oldV){
 const a=clamp((v-oldV)/dt,-23,19)
 lens.pitch+=((a>0?.0026:.002)*a-lens.pitch)*dt*10
 lens.roll+=(clamp(yaw*v/16,-1,1)*.062-lens.roll)*dt*8
 lens.fast+=(clamp((v*3.6-150)/94)-lens.fast)*dt*6
 lens.brake=brake
 if(nitro&&!lens.burn)lens.jet=.32
 lens.burn=nitro;lens.jet=max(0,lens.jet-dt)
 lens.rail=max(0,lens.rail-dt)
 if(abs(x)>=6.849&&v>4){lens.rail=.24;lens.side=Math.sign(x)}
 let marks=lens.tracks
 if(!marks.length||dist-marks[marks.length-1].z>.13)marks.push({z:dist,x:x-1.25*sin(heading+rear),on:slide})
 while(marks.length&&dist-marks[0].z>9)marks.shift()
 if(brake&&v>4)lens.trail.push({t:clock,x,z:dist})
 while(lens.trail.length&&clock-lens.trail[0].t>.17)lens.trail.shift()
}
// Two signed slope channels plus roughness from a repeatable height field.
const relief=(()=>{
 let h=new Float32Array(65536),m=new Float32Array(65536*3)
 for(let i=0;i<h.length;i++)h[i]=rand(i)*.52+.23*sin((i&255)*.49+sin((i>>8)*.17))+.25*sin((i>>8)*1.57)
 for(let i=0;i<h.length;i++){
 m[3*i]=h[(i+1)&65535]-h[(i-1)&65535]
 m[3*i+1]=h[(i+256)&65535]-h[(i-256)&65535]
 m[3*i+2]=.17+.35*rand(i+220)+.36*(.5+.5*cos((i&255)*.147+sin((i>>8)*.098)))
 }
 return m
})()
function sprite(w,h,draw){
 const s=document.createElement('canvas');s.width=w;s.height=h;draw(s.getContext('2d'),w,h);return s
}
const palms=[0,1,2].map(seed=>sprite(310,394,g=>{
 g.translate(155,386)
 g.fillStyle='#130e17';g.fillRect(-7,-226,14,226)
 for(let i=0;i<51;i++){g.fillStyle=i%4?'#e49245':'#fff1ac';g.fillRect(-4,-i*4.45,6,2)}
 for(let j=0;j<23;j++){
 const u=cos(j*2.4+seed)*(85+rand(j)*59),v=rand(j+seed)*100
 g.strokeStyle=['#092125','#24604b','#113c31','#377359'][j%4]
 g.beginPath();g.moveTo(0,-225)
 for(let i=1;i<=23;i++){
 let t=i/23,a=u*t*(1.38-.38*t),b=-225-206*t*(1-t)+(v-51)*t
 g.lineTo(a,b);g.lineTo(a+u*.065,b+5+22*(1-t));g.moveTo(a,b)
 }
 g.lineWidth=2.4;g.stroke()
 }
}))
const beam=sprite(144,192,(g,w,h)=>{
 for(let i=0;i<h;i++){
 let t=i/h,r=3+t*68,fill=g.createLinearGradient(72-r,0,72+r,0)
 fill.addColorStop(0,'#9bdfff00');fill.addColorStop(.5,'#c3ecff');fill.addColorStop(1,'#9bdfff00')
 g.globalAlpha=.035+.2*(1-t)**3;g.fillStyle=fill;g.fillRect(72-r,i,2*r,1)
 }
})
const specular=['#82cbff','#ffbd70','#ff2133'].map((col,id)=>sprite(96,192,g=>{
 g.fillStyle=col
 for(let y=0;y<192;y++)for(let x=0;x<96;x++){
 const j=3*(y*256+x+id*64),rough=relief[j+2],dx=(x-48)/48+relief[j]*rough*.68,dy=(y-96)/96+relief[j+1]*.19
 g.globalAlpha=clamp((1-rough)*Math.exp(-dx*dx*8/(rough+.1)-dy*dy*3)*(1+relief[j+1]))
 g.fillRect(x,y,1,1)
 }
}))
function onRoad(project,back,cab){
 const marks=lens.tracks
 c.save()
 for(let s of [-1,1]){
 for(let i=1;i<marks.length;i++){
 if(bike&&s<0)break
 const a=marks[i-1],b=marks[i]
 if(!b.on||a.z-dist+back<.2)continue
 let [u,y,k]=project(a.z-dist,a.x+(bike?0:s*.82)),[p,q,l]=project(b.z-dist,b.x+(bike?0:s*.82))
 if(q<H)line(u,y,p,q,'#02040ec4',.106*(k+l))
 }
 let [u,y,k]=project(1.9,x+s*.74),[p,q,l]=project(24,x+s*2.3+heading*16)
 let w=l*5.2
 c.beginPath();c.moveTo(u-k*.22,y);c.lineTo(p-w,q);c.lineTo(p+w,q);c.lineTo(u+k*.22,y);c.closePath()
 c.fillStyle=grad(q,y,'#b2edff00','#9cd8ff2b','#c8eaff09');c.fill()
 glow(p,q+l*.28,l*4,l*.85,'#c5ecff4e')
 }
 c.restore()
}
function scrape(px,py,w){
 if(!lens.rail)return
 c.save();c.globalCompositeOperation='lighter'
 const s=lens.side,X=px+s*w*.46,Y=py-w*.09
 glow(X,Y,.119*w,.075*w,'#ff6619a8')
 for(let i=0;i<34;i++){
 let t=(clock*4.7+rand(i))%1,u=X+s*w*t*(rand(i+17)*.55-.11),y=Y+w*t*(t*.54-rand(i+9)*.49)
 c.globalAlpha=(1-t)*min(1,lens.rail*7)
 line(u,y,u+(u-X)*.16,y+w*t*.04,i%3?'#ff801b':'#ffe1a0',max(1,w*.006))
 }
 c.restore()
}


let c=ctx,W,H,mode='home',keys={},view=0,dist=0,x=0,v=0,vx=0,boost=1,clock=0,timer=0,msg='',ttl=0,flash=0,slip=0,nitro=false,pass=0,drift=0,ai=[],traffic=[],data={response:100,cash:0,paint:0,wing:0,engine:0,grip:0,times:[]}
try{Object.assign(data,JSON.parse(localStorage.midnight27||'{}'))}catch{}
delete data.assist
function save(){try{localStorage.midnight27=JSON.stringify(data)}catch{}}
let budget=1100000,slowFrames=0
function resize(){let r=min(devicePixelRatio||1,2,Math.sqrt(budget/(innerWidth*innerHeight)));W=canvas.width=Math.round(innerWidth*r);H=canvas.height=Math.round(innerHeight*r)}
onresize=resize;resize()
const colors=['#f31726','#00c7bf','#f4eeeb','#ff970c','#8060ff','#386de4','#bac5d4','#333751']
function grad(y,z,...a){let g=c.createLinearGradient(0,y,0,z);a.forEach((u,i)=>g.addColorStop(i/(a.length-1),u));return g}
function path(s,col,stroke=0){let p=new Path2D(s);if(stroke){c.strokeStyle=col;c.lineWidth=stroke;c.stroke(p)}else{c.fillStyle=col;c.fill(p)}}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function line(x,y,a,b,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
const halos=new Map()
function glow(x,y,w,h,color){
 let img=halos.get(color)
 if(!img){
 img=document.createElement('canvas');img.width=img.height=96
 const g=img.getContext('2d'),fade=g.createRadialGradient(48,48,0,48,48,48)
 fade.addColorStop(0,color);fade.addColorStop(1,color.slice(0,7)+'00')
 g.fillStyle=fade;g.fillRect(0,0,96,96);halos.set(color,img)
 }
 c.drawImage(img,x-w,y-h,2*w,2*h)
}
const cache={}
function car(id,wing){
 let key=london+':'+id+':'+wing;if(cache[key])return cache[key]
 let a=document.createElement('canvas');a.width=1080;a.height=590;c=a.getContext('2d');c.translate(540,562)
 let paint=colors[id],black='#050610',steel=grad(-200,-30,'#64779d','#151c2e','#020516','#272940','#000'),body=grad(-395,-45,'#eef6ff',paint,'#270922',paint,'#12091b','#000')
 for(let s of [-1,1]){
 c.save();c.scale(s,1)
 path('M229 -184 L338 -192 Q366 -180 356 -19 Q355 0 340 0 L251 0 Q234 0 231 -20Z',grad(-182,0,'#101427','#000','#101321','#000'))
 for(let j=0;j<8;j++)line(246+j*14,-90,248+j*14,-4,'#27293b77',2)
 path('M251 -275 L329 -294 Q366 -312 386 -286 L378 -267 320 -265 288 -244Z',body)
 path('M-1 -422 C157 -423 173 -424 214 -389 L304 -288 Q372 -275 375 -219 L354 -83 311 -48 0 -39Z',body)
 path('M-1 -408 Q142 -410 175 -396 L252 -294 -1 -293Z',grad(-410,-295,'#182749','#476498','#0b1124','#050614'))
 path('M-1 -402 L150 -396 74 -325 -1 -318Z','#90b9f322')
 path('M140 -408 Q181 -404 211 -378 L281 -287 253 -283Z',paint)
 path('M201 -388 L275 -303 354 -273 295 -277Z','#ffe6ff88')
 path('M-1 -301 L273 -302 363 -266 351 -226 -1 -229Z',grad(-301,-227,paint,'#ffffff99',paint,'#46071c'))
 path('M-1 -296 L188 -300 221 -267 -1 -265Z',steel)
 for(let j=0;j<5;j++)line(0,-294+j*6,186+j*6,-294+j*6,'#000',4)
 path('M-1 -234 L354 -247 363 -227 336 -164 220 -144 -1 -158Z',black)
 path('M-1 -239 Q183 -231 352 -251','#fff0ee',3)
 path('M350 -238 L335 -179 228 -163 134 -190 261 -190Z','#202239')
 c.shadowColor='#ff001b';c.shadowBlur=22
 let lamp='M19 -213 L322 -228 302 -197 203 -191 180 -201 290 -207 298 -217 19 -207Z'
 path(lamp,'#ff002a');path(lamp,'#ff1633');line(23,-211,318,-225,'#ffddcb',3);line(201,-195,301,-201,'#ffbea8',3)
 c.shadowBlur=0
 path('M357 -179 L337 -93 300 -68 182 -80 238 -127 330 -142Z',grad(-171,-76,paint,'#ffffff77',paint,'#170919'))
 path('M351 -145 L315 -101 251 -95 282 -129Z','#08091a')
 path('M-1 -135 L144 -133 213 -87 337 -66 358 -54 314 -36 -1 -26Z',steel)
 path('M-1 -112 L108 -116 193 -62 325 -48 0 -35Z',black)
 for(let j=1;j<=4;j++)path('M'+j*54+' -82 l19 61 9 -4 -13 -54Z','#22273c')
 for(let j=0;j<2;j++){c.beginPath();c.ellipse(169+j*50,-93,24,21,0,0,PI*2);c.fillStyle=black;c.fill();c.strokeStyle=grad(-116,-73,'#f5ffff','#3c4c74','#9c795b');c.lineWidth=5;c.stroke()}
 line(274,-83,337,-76,'#ff2343',5)
 if(wing){path('M129 -260 L149 -343 175 -343 160 -261Z',steel);path('M-1 -339 L388 -361 389 -332 -1 -315Z',grad(-360,-313,'#afbce3','#181a2d','#020410'));line(0,-336,383,-357,'#a3bbde',3);path('M372 -375 L398 -378 388 -302 377 -300Z',paint)}
 c.restore()
 }
 rect(-74,-153,148,49,'#121425');rect(-68,-149,136,39,'#eae4db');c.fillStyle=black;c.font='bold 27px Arial';c.textAlign='center';c.fillText(london?'LDN  27':'DXB  27',0,-120)
 path('M-21 -219 L0 -199 21 -219 0 -212Z','#f0f5ff')
 c=ctx;return cache[key]=a
}
function vehicle(px,py,w,id,wing,turn=0,brake=false,fire=false){
 c.save();c.translate(px,py);c.scale(w/800,w/800)
 glow(0,0,520,68,'#000000fa')
 for(let s of [-1,1])glow(s*244,38,103,174,brake?'#ff1024a9':'#ff172755')
 c.transform(1,turn*.032,-turn*.16,1,0,0)
 c.drawImage(car(id,wing),-540,-562)
 for(let s of [-1,1]){
 glow(s*256,-215,178,brake?90:40,brake?'#ff1423de':'#ff193854')
 if(fire){glow(s*193,-70,85,130,'#008affee');glow(s*193,-82,48,65,'#e1faffff')}
 }
 c.restore()
}
function stretch(z){z/=1.55;if(london)return 42*sin(z/136)+18*sin(z/74)+5*sin(z/46);return 69*sin(z/178)+32*sin(z/99)+12*sin(z/66)}
const lanes=[-5.4,-1.8,1.8,5.4],len=4800
function road(){
 const vib=mode==='run'?lens.fast:0,hit=mode==='run'?wear.kick:0
 const dx=6*hit*sin(clock*92)+vib*(.75*sin(clock*49)+.46*cos(clock*86)),dy=5*hit*cos(clock*68)+vib*(sin(clock*72)+.31*sin(clock*114))
 canvas.style.transform=hit+vib>0?'translate('+dx+'px,'+dy+'px) scale('+(1+.03*hit+.013*vib)+')':'none'
 const menu=mode==='home',cab=!menu&&view,portrait=W/H<.81
 const horizon=H*(menu?(portrait?.55:.504):cab?.47+.13*lift:.415),f=min(W*1.08,H*.99)*(1-.125*vib-.105*surge),height=cab?1.32:menu?1.53:2.14
 const d=menu?420:dist, base=stretch(d),slope=tangent(d)+(menu?0:heading*(cab?1:.76)),center=menu?W*(portrait?.5:.68):W/2
 const camX=menu?0:x*.91+bank*.24, back=cab?1.2:height*f/(H*(menu?.846:.805)-horizon)
 function project(z,lateral=0){
 let k=f/max(.1,z+back)
 return [center+(stretch(d+z)-base-slope*z-camX+lateral)*k,horizon+height*k,k]
 }
 rect(0,0,W,H,'#051021')
 let sw=max(W*1.14,horizon*3.49),sh=sw/3
 if(sky.naturalWidth)c.drawImage(sky,clamp(center-sw*(london?.695:.602)-slope*.117*W,W-sw,0),horizon-sh*(london?.875:.869),sw,sh)
 rect(0,horizon,W,H,grad(horizon,H,'#404566','#111529','#202438','#090b17'))
 for(let i=0;i<7;i++)glow(W*(i/6),horizon+H*.045,W*.09,H*.36,i%2?'#468affa1':'#ff955351')
 if(sky.naturalWidth){
 c.save();c.translate(0,horizon*2);c.scale(1,-1);c.globalAlpha=.46
 c.drawImage(sky,clamp(center-sw*(london?.695:.602)-slope*.117*W,W-sw,0),horizon-sh*(london?.875:.869),sw,sh)
 c.restore()
 for(let j=0;j<140;j++)rect(rand(j)*W,horizon+rand(j+313)*H*.158,rand(j+22)*W*.072,1.4,'#060b2359')
 rect(0,horizon,W,H*.22,grad(horizon,horizon+H*.22,'#08123222','#08142bf0'))
 }
 if(!menu&&d>590&&d<4220)avenue(project,d)
 pavement(project,d,back,horizon,height,f)
 let p=project(330)
 for(let z=326;z>-back+.25;z-=z>70?4:z>20?1:.25){
 let q=project(z)
 if(p[1]>H)break
 function strip(l,r,col){c.fillStyle=col;c.beginPath();c.moveTo(p[0]+l*p[2],p[1]-.6);c.lineTo(p[0]+r*p[2],p[1]-.6);c.lineTo(q[0]+r*q[2],q[1]+.6);c.lineTo(q[0]+l*q[2],q[1]+.6);c.fill()}
 strip(-11.4,-8,'#10182a');strip(8,11.4,'#10182a');strip(-8,8,z>58?'#192235':z>31?'#192235ab':'#0f193329')
 for(let s of [-1,1]){
 if(london)strip(7.04*s,7.135*s,"#ffc858");strip(7.25*s,7.38*s,'#fcd390');strip(7.94*s,8.3*s,floor((d+z)/2)%2?'#dadbee':'#254568')
 }
 if(((d+z+100)%10)<4)for(let l of [-3.6,0,3.6])strip(l-.065,l+.065,'#dee6ffcc')
 p=q
 }
 if(!menu)onRoad(project,back,cab)
 for(let s of [-1,1]){
 let prev=project(260,s*8.15)
 for(let z=254;z>-back+.33;z-=z>50?5:.5){
  let b=project(z,s*8.15),[u,v,k]=prev,[X,Y,K]=b
  if(v>H*2)break
  function wall(lo,hi,col){
   c.beginPath();c.moveTo(u,v-k*lo);c.lineTo(X,Y-K*lo);c.lineTo(X,Y-K*hi);c.lineTo(u,v-k*hi);c.fillStyle=col;c.fill()
  }
  wall(.08,.73,'#10172b');wall(.52,.68,'#526589');wall(.69,.73,'#b8ddff');wall(.17,.22,'#3c4562')
  if((floor(d+z)%6)===0)wall(.33,.47,'#ff9657')
  prev=b
 }
}
 for(let j=0;j<350;j++){let l=rand(j+4),t=(rand(j)+d*.009)%1;rect(l*W,horizon+t*t*(H-horizon),1+rand(j+76)*t*W*.02,1,'#ffffff17')}
 if(!menu)night(project,d,back,horizon)
 let queue=[]
 for(let i=floor(d/16)+16;i>=floor((d-back)/16);i--){
 let z=i*16-d;if(z+back<1)continue
 queue.push([z,()=>{for(let side of [-1,1]){
 let [px,py,k]=project(z,side*8.45)
 if(px<-k*4||px>W+k*4)continue
 if(london){lamp(px,py,k);continue}
 let h=py-6*k,tx=px-side*1.8*k
 line(px,py,px,h,'#0b1022',.124*k);line(px,h,tx,h-.34*k,'#293859',.094*k)
 glow(tx,h-.34*k,2*k,1.45*k,'#beeaffb0');glow(tx,h-.34*k,1.25*k,.09*k,'#e4fafffa')
 line(tx,h-.34*k,tx+side*.64*k,h-.24*k,'#fffce7',.088*k)
 if(k>4){
 c.drawImage(beam,tx-2.18*k,h-.32*k,4.36*k,6.4*k)
 c.drawImage(specular[i%3?0:1],tx-2.28*k,py-2.2*k,3.4*k,6.8*k)
 glow(tx,h-.34*k,3.6*k,.034*k,'#c8f7ffac')
 }
 if(!london&&i%2===0&&!(i*16>1350&&i*16<2020||i*16>3350&&i*16<3790)){
 let [a,b]=project(z,side*10.6);glow(a,b,.8*k,.26*k,"#ffac5860")
 const ph=k*(6.8+rand(i+71)*2.33)
 if(tree.naturalWidth)c.drawImage(tree,a-.36*ph,b-ph,.72*ph,ph)
 else c.drawImage(palms[abs(i)%3],a-3.3*k,b-8.2*k,6.6*k,8.38*k)
 }
 }}])
 }
 for(let i=floor(d/400);i<=floor(d/400)+1;i++){
 let z=(i+1)*400-d;if(z>275)continue
 queue.push([z,()=>{let [a,b,k]=project(z);for(let j of [-1,1])line(a+j*k*7.8,b,a+j*k*7.8,b-6.7*k,'#59677d',k*.18)
 rect(a-8*k,b-7*k,16*k,1.62*k,'#091427');rect(a-8*k,b-5.45*k,k*16,.09*k,'#caff37')
 c.textAlign='center';c.fillStyle='white';c.font=k*.86+'px T';c.fillText(i===11?'FINISH':london?(i<3?'WESTMINSTER':i<6?'EMBANKMENT':i<9?'BLACKFRIARS':'TOWER HILL'):i<4?'BUSINESS BAY':i<8?'DOWNTOWN':'BURJ KHALIFA',a,b-5.76*k)
 }])
 }
 for(let o of [...traffic,...ai]){
 let z=o.z-dist;if(menu||z< (cab?1:-back+.7)||z>260)continue
 queue.push([z,()=>{let [a,b,k]=project(z,o.x);transport(a,b,k,o)}])
 }
 queue.sort((a,b)=>b[0]-a[0]).forEach(e=>e[1]())
 if(cab&&bike)cockpit()
 else if(cab){
 path('M0 '+H*.77+' Q'+W*.5+' '+H*.62+' '+W+' '+H*.77+'V'+H+'H0Z',grad(H*.7,H,'#5e7489','#0c1020','#020310'))
 c.beginPath();c.arc(W*.5,H*1.11,min(W*.4,H*.34),0,PI*2);c.strokeStyle='#06060c';c.lineWidth=H*.059;c.stroke()
 const radius=min(W*.4,H*.34)
 c.save();c.translate(W/2,H*1.11);c.rotate(wheel*1.22);rect(-.016*H,-radius-.029*H,.032*H,.059*H,'#ceff32');c.restore()
 c.textAlign="center";c.fillStyle="#eefaff";c.font=H*.051+"px T";c.fillText(Math.round(v*(london?2.237:3.6)),W/2,H*.915)
 for(let j=-9;j<=9;j++)rect(W/2+j*H*.012,H*.933,H*.008,H*.012,j<19*v/81-9?(j>5?'#ff4739':'#92faff'):'#354053')
 }else{
 let size=menu?min(W*.55,H*.93):min(W*.623,H*(.448-surge*.07-vib*.031))
 if(menu&&portrait)size=min(W*.95,H*.76)
 if(menu&&bike)showroom(center,H*(portrait?.685:.734),min(size,portrait?H*.607:H*.81))
 else if(bike)ride(center+(x*.09-bank*.24)*f/back,H*.833,min(W*.49,H*(.409-surge*.063-vib*.023)))
 else if(menu&&launch.naturalWidth&&dragX===null)cover(center,H*(portrait?.685:.74),min(size,portrait?H*.61:H*.87),data.paint,data.wing)
 else motor(c,center+(menu?0:(x*.09-bank*.24)*f/back),H*(menu?.816:.805),size,data.paint,data.wing,menu?0:slip,!menu&&(lens.brake),nitro,menu,orbit,menu?0:dist,wear,wheel,sky,lens,clock,specular[2],!menu&&shell.naturalWidth?coat(data.paint):null)
 }
 if(!menu&&!cab)scrape(center+(x*.09-bank*.24)*f/back,H*.805,min(W*.623,H*(.448-surge*.07-vib*.031)))
 if(!menu&&!cab&&!bike)damageArt(center+(x*.09-bank*.24)*f/back,H*.805,min(W*.623,H*(.448-surge*.07-vib*.031))*.92)
 c.save()
 const fall=c.createRadialGradient(W*.5,H*.51,H*.24,W*.5,H*.5,Math.hypot(W,H)*.58)
 fall.addColorStop(0,'#04051b00');fall.addColorStop(1,'#010310a6')
 rect(0,0,W,H,fall);c.restore()
 if(london&&!menu){
 c.save();c.globalAlpha=.22
 for(let j=0;j<92;j++){let u=rand(j*27)*W,q=((rand(j+10)+clock*(.67+rand(j)))%1)*H
 line(u,q,u-2-bank*5,q+H*.014,'#eaf4ff',.9)}
 c.restore()
 }
 if(!menu){effects();ribbon();steerMeter()};if(flash>0)rect(0,0,W,H,'rgba(255,55,5,'+flash+')')
}
function time(t){return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function note(s,d=.84){msg=s;ttl=d}
function panel(title,body){$('box').innerHTML='<small><em>MIDNIGHT / '+(london?'LDN':'DXB')+'</em></small><h2>'+title+'</h2>'+body;$('panel').hidden=false;$('panel').scrollTop=0}
const btn=(label,fn,main=false)=>'<button '+(main?'class=main ':'')+'onclick="'+fn+'">'+label+'</button>'
function home(){lean=0;resetLens();if(budget!==1100000){budget=1100000;resize()}slowFrames=0;resetTouch();bank=surge=draft=0;mode='home';$('panel').hidden=$('race').hidden=true;$('home').hidden=$('shade').hidden=false;nitro=flash=slip=0;keys={};$('spec').textContent=data.wing?'R27  /  GT    ·    Hold & drag for 3D':'R27  /  SPORT    ·    Hold & drag for 3D'}
function tangent(z){return (stretch(z+.05)-stretch(z-.05))/.1}
function tune(){
 panel('STEERING','<p>Drag sideways to steer. Small movements give finer control. Release to centre the wheels. Steer back to straighten your path.</p><div class=row>Response <em id=amount>'+data.response+'%</em></div><input aria-label="Steering response" type=range min=65 max=145 step=5 value="'+data.response+'" style="width:100%;height:40px;accent-color:#cdff37" oninput="data.response=+this.value;document.getElementById(&quot;amount&quot;).textContent=this.value+&quot;%&quot;;save()"><p>Manual steering on all vehicles. Brake before tight bends and steer through them.</p>'+btn('Reset','data.response=100;save();tune()')+btn('Done',mode==='pause'?"mode='run';pause()":"home()",true))
}
function guide(){panel('HOW TO RACE','<p>Beat five rivals to the finish. Heavy hits reduce grip and power. At zero condition your run ends. Acceleration is automatic. You steer every bend. Steer with the arrows or A and D. Brake with S or '+(bike?'↑. Hold ↓ to wheelie':'↓')+'.</p><p>Hold Space while steering through a bend to drift. Clean overtakes and slides recharge boost. Hold Shift to spend it. C changes camera, P pauses.</p><p>Drag sideways to steer. Hold the offset to turn or ease back to straighten. Flick for a correction. Press firmly or hold still to boost. '+(bike?'Pull down to wheelie. Swipe up to brake.':'Pull down and hold to brake.')+' Draw a circle for a power slide. Follow a rival closely to charge boost. Chain passes within five seconds for bonus credits.</p>'+btn('Back','home()')+btn('Start race','start()',true))}
function garage(){
 panel('GARAGE','<div class=row>'+(bike?'S27 / SUPERSPORT':data.wing?'R27 / GT':'R27 / SPORT')+'<em>'+data.cash+' CR</em></div><p>'+(bike?liveries:colors.slice(0,5)).map((v,i)=>'<button aria-label="Paint '+i+'" style="padding:0;width:38px;height:36px;background:'+v+';border:'+(data.paint===i?'3px solid white':'1px solid #888')+'" onclick="data.paint='+i+';save();garage()"></button>').join('')+'</p>'+[['wing',bike?'Steering damper':'Rear wing · stability'],['engine','Engine · top speed'],['grip','Tyres · grip']].map(([k,l],i)=>'<div class=row>'+l+btn(k==='wing'?(data.wing?'Remove':'Fit free'):data[k]>=3?'Max':(1+data[k])*250+' CR','buy('+i+')')+'</div>').join('')+'<p id=notice>Finish races to earn credits.</p>'+btn('Back to grid','home()',true))
}
function buy(i){let k=['wing','engine','grip'][i],cost=250*(1+data[k]);if(!i)data.wing=1-data.wing;else if(data[k]>=3)return;else if(data.cash>=cost){data.cash-=cost;data[k]++}else{$('notice').textContent='Earn '+(cost-data.cash)+' more credits to upgrade.';return}save();garage()}
function records(){panel('BEST TIMES','<small>'+(london?'London':'Dubai')+' · '+(bike?'Bike':'Car')+' · This device</small>'+(data.times.map((t,i)=>'<div class=row>0'+(i+1)+'<em>'+time(t)+'</em></div>').join('')||'<p>Finish your first race to set a time.</p>')+btn('Back','home()',true))}
function start(){frame.static=null;
 home();repair();collisionSlide=wheel=yaw=heading=rear=0;streak=best=comboTime=0;mode='run';$('home').hidden=$('shade').hidden=true;$('race').hidden=false;dist=v=vx=pass=drift=ttl=0;clock=-3;boost=.64;x=1.8
 ai=Array.from({length:5},(_,i)=>({racer:true,id:[4,1,2,3,5][i],x:lanes[[1,3,0,2,1][i]],z:12+i*13,v:0,target:46+i*2.64,seed:i+7}))
 traffic=Array.from({length:51},(_,i)=>({id:5+i%3,bus:london&&i%5===0,x:london&&i%5===0?-5.4:lanes[floor(rand(i+17)*4)],z:184+i*78,v:20+rand(i)*14}))
 hud()
}
function pause(){if(mode!=='run')return;mode='pause';resetTouch();keys={};document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));panel('PAUSED',btn('Resume',"mode='run';$('panel').hidden=true",true)+btn('Steering','tune()')+btn('Restart','start()')+btn('Exit race','home()'))}
function camera(){view=1-view}
function pos(){return 1+ai.filter(o=>o.z>dist).length}
function finish(){
 mode='done';resetTouch();let n=pos(),cr=100+best*15+(6-n)*65+pass*10+floor(drift/5)
 data.cash+=cr;data.times.push(clock);data.times.sort((a,b)=>a-b);data.times.length=min(5,data.times.length);save()
 panel(n===1?'VICTORY':'FINISH  /  P'+n,'<div class=row>Condition <em>'+Math.ceil(100-wear.damage)+'%</em></div><div class=row>Time <em>'+time(clock)+'</em></div><div class=row>Clean passes <em>'+pass+'</em></div><div class=row>Drift <em>'+floor(drift)+' m</em></div><div class=row>Best chain <em>×'+best+'</em></div><div class=row>Reward <em>+'+cr+' CR</em></div>'+btn('Race again','start()',true)+btn('Garage','home();garage()')+btn('Menu','home()'))
}
let collisionSlide=0,wheel=0,yaw=0,heading=0,rear=0
function handling(dt,input,braking,sliding){
 const rate=data.response/100, speed=clamp(v/77)
 const target=clamp(input*rate*(bike?1.09:1),-1,1)
 // A sprung steering rack. Reversing direction unwinds faster.
 const rateLimit=(wheel*target<0?9:target===0?6:5.7-2.4*speed)*Math.sqrt(rate)
 wheel+=clamp((target-wheel)*(13-4*speed),-rateLimit,rateLimit)*dt
 const speedSafe=max(3,v)
 const tyres=(14.7+data.grip*.92+data.wing*speed*1.34)
 const grip=(1-.003*wear.damage-.001*min(100,wear.left+wear.right))*tyres*Math.sqrt(max(.22,1-.71*braking*braking))*(nitro?.89:1)
 // Bicycle steering with speed limited lock, tyre saturation and rear slip.
 const lock=Math.atan((bike?1.42:2.69)*(bike?21:19)/(v*v+103))
 const steerAccel=v*v*Math.tan(wheel*lock)/(bike?1.42:2.69)
 const demand=steerAccel
 const side=sliding?Math.sign(input):0
 rear+=(side*.156-rear)*dt*(sliding?5.4:7.1)
 let want=grip*Math.tanh(demand/grip)
 let rotation=want/speedSafe
 yaw+=(rotation-yaw)*dt*(10-3*speed+data.grip*.35)
 // Track coordinates move under a vehicle travelling in a fixed world direction.
 // Only player steering and impacts change that direction.
 const dz=v*dt, road=tangent(dist), next=tangent(dist+dz)
 const direction=road+heading+yaw*dt
 heading=direction-next
 const driftSpeed=v*rear*.17
 x+=direction*dz-(stretch(dist+dz)-stretch(dist))+(driftSpeed+collisionSlide)*dt
 collisionSlide*=Math.exp(-dt*5)
 vx=v*heading+driftSpeed+collisionSlide
 bank+=(clamp(vx/8+wheel*.26,-1,1)-bank)*dt*5.6
 slip+=(clamp(heading*4.6+rear*7+wheel*.18,-2,2)-slip)*dt*9
 if(abs(demand)>grip)v-=dt*min(4,(abs(demand)-grip)*.43)
}
function update(dt){
 clock+=dt;ttl-=dt;flash=max(0,flash-dt)
 wear.kick=max(0,wear.kick-dt*2.8);wear.sparks=max(0,wear.sparks-dt);if(wear.wreck){wreckStep(dt);return}
 if(clock<0)return
 let steer=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA)),braking=keys.KeyS||(bike?keys.ArrowUp:keys.ArrowDown)
 readTouch(dt)
 if(steer)flickFor=0;else steer=thumb
 braking=braking?1:brakeForce
 slideTime=max(0,slideTime-dt)
 if(braking>.5||steer*slideSide<-.27)slideTime=0
 let sliding=(slideTime>0||keys.Space&&steer)&&v>14&&braking<.5
 let demand=bike&&!braking&&!sliding&&!wear.kick?clamp((v-3)/6)*(keys.ArrowDown?1:pull):0
 lift+=(demand-lift)*(1-Math.exp(-dt*(demand>lift?5:8)))
 if(lift<.002)lift=0
 steer*=1-.36*lift
 if(slideTime>0&&sliding)steer=clamp(steer+slideSide*.72*Math.sin(PI*slideTime/1.14),-1,1)
 comboTime-=dt;if(comboTime<=0)streak=0
 let tow=[...traffic,...ai].some(o=>o.z-dist>5&&o.z-dist<25&&abs(o.x-x)<1.35)
 draft=clamp(draft+dt*(tow?1.6:-2.9))
 boost+=draft*dt*.14
 nitro=!!((jet||keys.ShiftLeft||keys.ShiftRight)&&boost>0&&!braking)
 let top=((bike?68:64)+data.engine*2.7)*(1-.0022*wear.damage-.001*wear.front)
 const oldV=v
 v=clamp(v+dt*(braking?-22*braking:nitro?19*(1-wear.damage*.005):v>top?-9:(bike?13.5:11)*(1-wear.damage*.005)*(1-(v/top)**3))-(sliding?dt*4:0),0,top+17)
 if(sliding){drift+=v*dt;boost+=dt*.19}
 boost=clamp(boost-(nitro?dt*.33:0))
 surge+=((nitro?1:0)-surge)*dt*6
 handling(dt,steer,braking,sliding)
 lean+=(clamp(Math.atan(yaw*v/12)*.65+rear*.6,-.69,.69)-lean)*dt*(bike?7:4)
 barrier(dt);if(wear.wreck)return
 dist+=v*dt;optics(dt,sliding,braking,oldV)
 for(let o of [...traffic,...ai]){
 const oldX=o.x
 if(o.racer){
  o.v+=dt*clamp(o.target+3*sin(clock*.45+o.seed)-o.v,-7,9)
  let block=traffic.find(t=>t.z>o.z&&t.z-o.z<34&&abs(t.x-o.x)<2.1)
  if(block)o.lane=lanes.filter(l=>abs(l-block.x)>3).sort((a,b)=>abs(a-o.x)-abs(b-o.x))[0]
  o.x+=clamp((o.lane??o.x)-o.x,-4*dt,4*dt)
 }
 if(!o.racer){o.cruise??=o.v;o.v+=(o.cruise-o.v)*dt*.6}
 o.x=clamp(o.x+(o.push||0)*dt,-6.8,6.8);o.push=(o.push||0)*Math.exp(-dt*3.6);o.sideV=(o.x-oldX)/dt
 o.z+=o.v*dt
 let gap=o.z-dist,l=abs(o.x-x)
 collide(o,dt);if(wear.wreck)return
 if(gap< -2&&!o.passed){o.passed=true;if(!o.hit){streak++;best=max(best,streak);comboTime=5;pass++;boost=clamp(boost+(l<3?.26:.09));note(l<3?'NEAR MISS':'CLEAN PASS',.6)}}
 }
 if(dist>=len)finish()
}
function hud(){
 const health=Math.ceil(100-wear.damage)
 $('health').textContent=health+'% '+(health<=25?'CRITICAL':health<=55?'DAMAGED':'CONDITION')
 $('health').style.color=health<=25?'#ff694c':health<=55?'#ffc557':'#ddff94'
 $('chain').textContent=streak>1?'×'+streak+' CHAIN':(london?(max(0,len-dist)/1609.344).toFixed(2)+' MI':Math.ceil(max(0,len-dist))+' M')
 $('hint').hidden=clock>5
 $('speed').classList.toggle('boosting',nitro)
 $('stats').innerHTML='<em>'+pos()+'</em> / 6 <small>'+time(max(0,clock))+'</small>'
 $('speed').firstChild.textContent=Math.round(v*(london?2.237:3.6))
 $('power').firstChild.style.width=boost*100+'%'
 $('bar').firstChild.style.width=clamp(dist/len)*100+'%'
 $('call').textContent=clock<0?Math.ceil(-clock):clock<.7?'GO':lift>.12?'WHEELIE':ttl>0?msg:brakeForce?'BRAKE':slideTime>0||keys.Space&&abs(slip)>1?'DRIFT':nitro?'BOOST':draft>.68?'SLIPSTREAM':''
}
onkeydown=e=>{if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP'){if(mode==='pause'){mode='run';$('panel').hidden=true}else if(mode==='run')pause();else home();return}if(mode==='home'&&$('panel').hidden&&e.code==='Enter'&&e.target.tagName!=='BUTTON')return start();if(mode!=='run')return;e.preventDefault();if(e.code==='KeyC')camera();keys[e.code]=true}
onkeyup=e=>keys[e.code]=false
onblur=pause
gestures()
function frame(t){
 if(mode==='run'&&budget>330000){
 slowFrames=t-timer>47?slowFrames+1:max(0,slowFrames-1)
 if(slowFrames>=6){budget=max(330000,min(W*H,budget)*.60);resize();slowFrames=0}
 }
 let dt=clamp((t-timer)/1000,0,.12);timer=t
 if(mode==='run'){while(dt>0&&mode==='run'){let step=min(dt,1/90);update(step);dt-=step}hud()}
 if((mode==="run"&&clock>=0)||!frame.static||frame.static!==[mode,view,W,H,data.paint,data.wing,sky.naturalWidth,shell.naturalWidth,launch.naturalWidth,tree.naturalWidth,bikeImg.naturalWidth,rider.naturalWidth,bike,london].join()){road();frame.static=mode==="run"&&clock>=0?null:[mode,view,W,H,data.paint,data.wing,sky.naturalWidth,shell.naturalWidth,launch.naturalWidth,tree.naturalWidth,bikeImg.naturalWidth,rider.naturalWidth,bike,london].join()}requestAnimationFrame(frame)
}
pick(data.city??1,data.bike??1);home();requestAnimationFrame(frame)
function steerMeter(){
 const u=min(W*.32,H*.29),y=H*.89,left=W*.5-u*.5
 c.save()
 c.lineCap='round'
 line(left,y,left+u,y,'#030710af',8)
 line(left,y,left+u,y,'#e6f3ff66',2)
 line(W*.5,y,W*.5+wheel*u*.5,y,slideTime>0?'#ffac48':'#cdff37',4)
 line(W*.5,y-6,W*.5,y+6,'#ffffff',2)
 const p=W*.5+wheel*u*.5
 line(p,y-4,p,y+4,'#ffffff',5)
 c.restore()
}
// Textured office blocks on the nearer stretches of the route.
const facades=Array.from({length:5},(_,i)=>{
 const sheet=document.createElement('canvas');sheet.width=256;sheet.height=640
 const g=sheet.getContext('2d'),edge=['#55c5ff','#ffbe80','#6a86ff','#c385ee','#46e4ea'][i]
 g.fillStyle='#071529';g.fillRect(0,0,256,640)
 for(let r=0;r<40;r++)for(let j=0;j<16;j++){
 const p=rand(r*171+j+131*i)
 g.fillStyle=p>.84?(p>.94?'#ffe7c5':edge):p>.68?'#254967':'#122640'
 g.globalAlpha=.33+.65*rand(r*19+j);g.fillRect(j*16+1,r*16+2,13,9);g.fillStyle="#0b152b";g.fillRect(j*16+7,r*16,1,16)
 }
 for(let x=0;x<256;x+=32){g.globalAlpha=.36;g.fillStyle=edge;g.fillRect(x,0,1,640)}
 g.globalAlpha=1;g.fillStyle=edge;g.fillRect(0,0,256,3);g.fillRect(1,0,3,640)
 for(let r=1;r<6;r++)g.fillRect(0,640-6*r,256,2)
 return sheet
})
function avenue(project,d){
 for(let n=Math.floor(d/34)+5;n>=Math.floor(d/34);n--)for(let s of [-1,1]){
 let z=34*n-d+(s<0?15:0)
 if(z<1||n%5===0||n<2||n>38&&n<62||n>96&&n<114)continue
 let l=s*(18+rand(n)*11),[a,b,k]=project(z,l),[e,f,m]=project(z+18,l)
 if(min(a,e)>W||max(a,e)<0)continue
 let height=14+rand(n+s*85)*37,tex=facades[(n+s+5)%5]
 c.save();c.globalAlpha=clamp((133-z)/60)*.99;let foot=min(a,e,a+17*k*s),span=max(a,e,a+17*k*s)-foot;c.fillStyle=grad(f-1,b+10*k,'#131c33','#1b2945','#1b294500');c.fillRect(foot,f-1,span,b-f+10*k+1);c.save();c.translate(0,b*2);c.scale(1,-1);c.globalAlpha*=.24;c.drawImage(tex,foot,b-height*k,span,height*k);c.restore()
 c.drawImage(tex,a-(s<0?17*k:0),b-height*k,17*k,height*k)
 for(let j=0;j<16;j+=k<16?4:2){
 let stride=k<16?4:2,t=j/16,u=a+(e-a)*t,q=k+(m-k)*t
 c.drawImage(tex,j*16,0,16*stride,640,u,b+(f-b)*t-height*q,(e-a)*stride/16+Math.sign(e-a),height*q)
 }
 c.restore()
 }
}

// A repeating patch of wet asphalt, sampled in world space.
const asphalt=(()=>{
 const map=document.createElement('canvas');map.width=1536;map.height=768
 const g=map.getContext('2d'),im=g.createImageData(1536,768)
 let seed=78569
 function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let x=0;x<1536;x++){
 let lane=(x-768)/96,track=abs(sin(lane*PI/3.6)),pool=(.5+.5*cos(x*.033))**4
 for(let y=0;y<768;y++){
 let i=(y*1536+x)*4,r=noise(),n=5+22*r**3+pool*6+7*track+3*sin(y*.09+x*.048)
 let j=3*((x&255)+256*(y&255)),rough=relief[j+2]
 let l=sin(y*PI/384+lane*.53+relief[j+1]*rough)
 let glint=max(0,l)*(1-rough)*max(0,1-abs(sin(lane*2.4+relief[j]*rough))*3)*65
 n+=8*relief[j]*relief[j+1]
 im.data[i]=n*.83+glint*.56;im.data[i+1]=n+5+glint*.81;im.data[i+2]=n*1.22+14+glint;im.data[i+3]=255
 }
 }
 g.putImageData(im,0,0)
 for(let i=0;i<4400;i++){
 let x=noise()*1536,y=noise()*768
 g.fillStyle=noise()>.47?'#01031855':'#aecaff23';g.fillRect(x,y,1+noise()*8,1+noise()*2)
 }
 return map
})()
function pavement(project,d,back,horizon,height,f){
 c.save()
 if(sky.naturalWidth){
 c.beginPath()
 for(let side of [-1,1])for(let i=0;i<=18;i++){
 let z=side<0?58-i*(58+back-.34)/18:.34-back+i*(58+back-.34)/18
 let [a,b]=project(z,side*7.96);c.lineTo(a,b)
 }
 c.closePath();c.clip()
 c.save();c.translate(0,horizon*2);c.scale(1,-1)
 c.globalAlpha=.5;c.drawImage(sky,0,horizon-H*.68,W,H*.68);c.restore()
 }
 for(let y=Math.ceil(horizon+height*f/65);y<H;){
 let z=height*f/(y-horizon)-back,h=max(2,Math.ceil((y-horizon)*.024)),[a,b,k]=project(z)
 let offset=((-(d+z)*48)%768+768)%768,j=height*f/(y+h-horizon)-back
 c.globalAlpha=clamp((62-z)/36)*(.76+.14*relief[3*((floor((d+z)*9)&255)*256)+2])
 c.drawImage(asphalt,0,offset,1536,min(768-offset,max(1,(z-j)*48)),a-8*k,y,16*k,h+.7)
 y+=h
 }
 c.restore()
}
