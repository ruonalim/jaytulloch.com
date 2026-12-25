const bikeImg=new Image,rider=new Image,bus=new Image
bikeImg.src='bike.webp';rider.src='rider.webp';bus.src='bus.webp'
let bike=1,london=1,lean=0
const liveries=['#ffda22','#00cad5','#ffffff','#ff4a1c','#9966ff'],paintCache={}
function livery(img,id){
 if(!id)return img
 const key=img.src+id
 if(paintCache[key])return paintCache[key]
 const a=document.createElement('canvas');a.width=img.naturalWidth;a.height=img.naturalHeight
 const g=a.getContext('2d');g.drawImage(img,0,0)
 const px=g.getImageData(0,0,a.width,a.height),p=px.data
 const rgb=liveries[id].slice(1).match(/../g).map(v=>parseInt(v,16))
 for(let i=0;i<p.length;i+=4){
 const k=max(0,min(p[i],p[i+1]*1.17)-p[i+2])
 p[i]-=k;p[i+1]-=k*.855
 for(let j=0;j<3;j++)p[i+j]+=k*rgb[j]/255
 }
 g.putImageData(px,0,0);return paintCache[key]=a
}
function pick(city,type){
 data.builds??={}
 if(data.bike!=null)data.builds[data.bike]={paint:data.paint,wing:data.wing,engine:data.engine,grip:data.grip}
 Object.assign(data,data.builds[+type]||{paint:0,wing:0,engine:0,grip:0})
 london=+city;bike=+type;data.city=london;data.bike=bike;lean=0
 const next=london?'london.jpg':'dubai.jpg'
 if(!sky.src.endsWith(next))sky.src=next
 for(let [id,on] of [['auto',!bike],['moto',bike],['ldn',london],['dxb',!london]])$(id).setAttribute('aria-pressed',!!on)
 $('city').textContent=london?'LDN':'DXB'
 $('hint').textContent=bike?'↔ Steer • ↓ Wheelie • ↑ Brake • ○ Drift • Hold to boost':'↔ Steer • ↓ Brake • ○ Drift • Hold to boost'
 $('tips').textContent='← → Steer　'+(bike?'↓ Wheelie　↑ Brake':'↓ Brake')+'　 Space Drift　 Shift Boost　 C View'
 $('ride').textContent=bike?'S27   /   600 CC   •   SUPERSPORT':'R27   /   V8   •   SUPERCOUPE'
 $('route').textContent=london?'Westminster run   /   3.0 mi':'Downtown sprint   /   4.8 km'
 $('units').textContent=london?'mph':'km/h'
 document.body.style.setProperty('--a',london?'#ffda22':'#ceff37')
 data.records??={'00':data.times||[]}
 data.times=data.records[''+london+bike]??=[]
 frame.static=null;save()
}
function showroom(px,py,w){
 if(!bikeImg.naturalWidth)return
 const a=livery(bikeImg,data.paint),h=w*.505
 glow(px,py-w*.029,w*.63,w*.095,'#000000ff')
 for(let s of [-1,1])glow(px+s*w*.332,py-.009*w,.18*w,.04*w,'#000000ff')
 c.save();c.translate(px,py);c.scale(1,-.54);c.globalAlpha=.24;c.drawImage(a,-w/2,-h,w,h);c.restore()
 c.drawImage(a,px-w/2,py-h,w,h)
 glow(px-w*.327,py-h*.56,w*.117,w*.042,'#cdf6ff87')
}
function ride(px,py,h){
 if(!rider.naturalWidth)return
 glow(px,py,h*.277,h*.047,'#000000ff')
 glow(px-h*.09,py-h*.012,h*.39,h*.079,'#02030bd9')
 bikeRender(c,livery(rider,data.paint),data.paint,px,py,h,lean,slip,lens.pitch,lens.brake,nitro,dist,lift)
 if(lens.brake)glow(px,py+h*.12,h*.105,h*.24,'#ff120887')
}
function transport(a,b,k,o){
 if(o.bus&&bus.naturalWidth){
 glow(a,b,k*2,k*.45,'#02020afa')
 c.drawImage(bus,a-1.24*k,b-4.24*k,2.48*k,4.24*k)
 for(let s of [-1,1])glow(a+s*k,b+.2*k,k*.22,k*1.3,'#fc290978')
 }else if(o.racer&&bike&&rider.naturalWidth){
 glow(a,b,k*.69,k*.15,'#020515ed')
 let h=1.42*k
 c.drawImage(livery(rider,o.id%5),a-h*.33,b-h,h*.66,h)
 glow(a,b-h*.64,k*.28,k*.128,'#ff1405b0')
 }else if(o.racer&&shell.naturalWidth)hero(a,b,k*2.22,o.id,true,0,false,false,true)
 else vehicle(a,b,k*2.22,o.id,o.racer)
}
function lamp(x,y,k){
 const t=y-5.2*k
 line(x,y,x,t,'#111925',.125*k);line(x-.035*k,y,x-.035*k,t,'#957451',.027*k)
 rect(x-.13*k,y-.87*k,.26*k,.89*k,'#11151d')
 glow(x,t,2*k,2.3*k,'#ffa34aac')
 c.save();c.translate(x,t);c.scale(k,k)
 path('M-.31 -.35L0 -.65 .31 -.35 .19 .23 0 .44 -.19 .23Z','#12171c')
 path('M-.239 -.313L.239 -.313 .151 .19 -.151 .19Z','#fff1ae')
 line(0,-.6,0,-.78,'#242626',.046);c.restore()
 glow(x,t,k*.59,k*.65,'#fff6c9dc')
 c.drawImage(beam,x-k*1.95,t,3.9*k,5.29*k)
 c.drawImage(specular[1],x*.89+W*.055-1.4*k,y-1.44*k,2.8*k,5*k)
}
function cockpit(){
 const r=min(W*.46,H*.61)
 c.save();c.translate(W/2,H-lift*.14*H);c.rotate(lean*.32);c.scale(r,r)
 path('M-1 .22L-.78 -.32Q0 -.64 .78 -.32L1 .22Z','#101721')
 path('M-.35 .1L-.26 -.32L.26 -.32L.35 .1Z','#030918')
 for(let s of [-1,1]){
 line(s*.32,-.1,s*.8,-.285,'#67707d',.056);line(s*.64,-.22,s*.95,-.34,'#060910',.104)
 line(s*.56,-.25,s*.84,-.55,'#0c121c',.031)
 glow(s*.84,-.55,.18,.085,'#698596ef')
 }
 c.fillStyle='white';c.textAlign='center';c.font='.158px T';c.fillText(Math.round(v*(london?2.237:3.6)),0,-.108)
 for(let i=-9;i<=9;i++)rect(i*.023,-.285,.016,.029,i<19*v/82-9?(i>5?'#ff3a0a':'#ffdf23'):'#354050')
 c.restore()
}
