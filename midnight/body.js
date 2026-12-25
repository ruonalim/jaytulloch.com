const shell=new Image()
shell.src='r27.webp'
const paints=[]
function coat(id){
 if(paints[id])return paints[id]
 const a=document.createElement('canvas');a.width=1024;a.height=576
 const g=a.getContext('2d')
 g.drawImage(shell,0,0,a.width,a.height)
 if(id){
 const img=g.getImageData(0,0,a.width,a.height),p=img.data
 const rgb=colors[id].slice(1).match(/../g).map(s=>parseInt(s,16))
 for(let i=0;i<p.length;i+=4){
 let y=(i/4/a.width)/a.height,u=(i/4%a.width)/a.width
 if(y>.433&&y<.546&&(u<.36||u>.64))continue
 let val=max(0,p[i]-max(p[i+1],p[i+2])*1.14)
 if(val>0){p[i]-=val;for(let k=0;k<3;k++)p[i+k]+=val*rgb[k]/255}
 }
 g.putImageData(img,0,0)
 }
 return paints[id]=a
}
function hero(px,py,width,id,wing,turn,braking,fire,menu){
 let w=width*.92,h=w*.5625
 const img=coat(id)
 c.save();c.translate(px,py)
 c.save();c.scale(1,-.65);c.globalAlpha=.14
 c.drawImage(img,-w*.5,-h,w,h);c.restore()
 glow(0,0,w*.66,h*.23,'#000000fc')
 for(let s of [-1,1])glow(s*w*.35,0,w*.17,h*.52,braking?'#ff0025bb':'#ff143747')
 c.rotate(turn*.029)
 c.drawImage(img,-w*.5,-h,w,h)
 if(wing){
 c.save();c.scale(w/800,w/800)
 for(let s of [-1,1]){
 c.save();c.scale(s,1)
 path('M141 -253 L168 -365 185 -364 167 -249Z','#0c1021')
 path('M-1 -355 L395 -376 395 -347 -1 -328Z',grad(-375,-332,'#b2c7eb','#15152c','#020310'))
 line(0,-354,393,-374,'#b7d4ff',3)
 path('M379 -392 L412 -396 400 -329 382 -323Z',colors[id]);c.restore()
 }
 c.restore()
 }
 c.globalCompositeOperation='lighter'
 for(let s of [-1,1]){
 glow(s*w*.296,-h*.51,w*.18,h*(braking?.18:.063),braking?'#ff1834ed':'#ff002a72')
 if(!menu){
 let streak=sin(dist*.19+s)*.5+.5
 glow(s*w*.356,-h*.68,w*.105,h*.13,'#97caff41')
 c.globalAlpha=.18+streak*.6;glow(s*w*.38,-h*.73,w*.16,h*.032,'#cbfaffab');c.globalAlpha=1
 }
 if(fire)for(let j of [.177,.237]){
 let tx=s*w*j
 glow(tx,-h*.13,w*.069,h*.27,'#0099ffdc');glow(tx,-h*.16,w*.032,h*.113,'#defefff8')
 }
 }
 c.restore()
 if(!menu&&slideTime>0)for(let j=0;j<18;j++){
 let p=(j/18+clock*1.8)%1
 glow(px+(j%2?1:-1)*w*.39-turn*w*p*.22,py+h*.17*p,w*(.07+p*.17),h*(.09+p*.28),'#ccdeff28')
 }
}
function night(project,d,back,horizon){
 const tunnel=d>1350&&d<2020||d>3350&&d<3790
 if(tunnel){
 rect(0,0,W,horizon,grad(0,horizon,'#020611','#0c0f29','#384681'))
 glow(W*.5,horizon,W*.45,H*.34,'#5785ff93')
 }
 for(let i=floor(d/12)+17;i>=floor(d/12);i--){
 const z=i*12-d
 if(z+back<1)continue
 const tunnelled=i*12>1350&&i*12<2020||i*12>3350&&i*12<3790
 if(!tunnelled)continue
 const [a,b,k]=project(z),top=b-7.8*k
 const color=i%6===0?'#ff5797':'#60deff'
 for(let side of [-1,1]){
 let t=a+side*k*9
 line(t,b,t,top,'#151e36',k*.65)
 line(t,b,t,top,color,k*.09)
 glow(t,b,k*1.3,k*3,color+'68')
 }
 line(a-9*k,top,a+9*k,top,'#18223f',k*.67)
 line(a-9*k,top,a+9*k,top,color,.13*k)
 glow(a,top,k*9,k*.88,color+'56')
 }
}
function effects(){
 if(surge>.05){
 c.save();c.globalAlpha=surge
 for(let i=0;i<54;i++){
 let a=i*2.4,t=(rand(i)+clock*1.5)%1
 let dx=cos(a)*W*.65,dy=sin(a)*H*.64
 line(W/2+dx*(.52+t*.44),H*.45+dy*(.52+t*.44),W/2+dx*(.58+t*.57),H*.45+dy*(.58+t*.57),'#c1faff55',1.5)
 }
 c.restore()
 }
}

// Static showroom cover. Dragging switches to the free orbit geometry.
const launch=new Image(),tree=new Image(),covers=[]
launch.src='launch.webp';tree.src='palm.webp'
function cover(px,py,w,id,gt){
 if(!covers[id]){
 const a=document.createElement('canvas')
 a.width=1500;a.height=748
 const g=a.getContext('2d')
 g.drawImage(launch,0,0,a.width,a.height)
 if(id){
 const img=g.getImageData(0,0,a.width,a.height),p=img.data,rgb=colors[id].slice(1).match(/../g).map(s=>parseInt(s,16))
 for(let i=0;i<p.length;i+=4){
 const x=i/4%1500,y=(i/4/1500)|0
 if(y>272&&y<387&&x>739)continue
 const val=max(0,p[i]-max(p[i+1],p[i+2])*.99)
 for(let k=0;k<3;k++)p[i+k]+=val*rgb[k]/255
 p[i]-=val
 }
 g.putImageData(img,0,0)
 }
 covers[id]=a
 }
 c.save();c.translate(px,py);c.scale(w,w)
 glow(0,-.044,.61,.106,'#030315ff')
 glow(.03,-.036,.551,.068,'#000000ff')
 glow(-.436,-.066,.112,.033,'#000000ff')
 glow(-.086,-.009,.16,.034,'#000000ff')
 glow(.373,-.033,.135,.026,'#000000ff')
 for(let i=0;i<28;i++){
 c.globalAlpha=.32*(1-i/28)**2
 c.drawImage(covers[id],0,748-(i+1)*24,1500,24,-.5+.004*sin(i*22),i*.011-.009,1,.0116)
 }
 c.globalAlpha=1;c.drawImage(covers[id],-.5,-.499,1,.499)
 for(let a of [.105,.422]){
 glow(a,-.245,.151,.023,'#ff361449')
 glow(a,.062,.088,.165,'#fa182435')
 }
 if(gt){
 for(let x of [.163,.353])line(x,-.276,x-.008,-.351,'#0a1018',.012)
 path('M-.006 -.363L.382 -.375L.472 -.353L.074 -.341Z','#0a0a13')
 line(.074,-.341,.472,-.353,'#a8b7cb',.0023)
 for(let x of [-.006,.38])path('M'+x+' -.394l.092 .02v.046l-.092 -.02Z','#151520')
 }
 c.restore()
}
