import * as T from 'three';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {boxes,boards,zones} from './race.js';
const PI=Math.PI;
export const solid=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.65,...opts});
export const lit=(color,opts={})=>new T.MeshBasicMaterial({color,...opts});
export const cube=new T.BoxGeometry(),panel=new T.PlaneGeometry();
export function mesh(parent,geo,mat,x=0,y=0,z=0,w=1,h=1,d=1){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const glowMap=texture(96,96,c=>{const g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#fff');g.addColorStop(.31,'#ffffff6c');g.addColorStop(.7,'#ffffff14');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,96,96)});
const soft=lit(0x100d16,{map:glowMap,transparent:true,depthWrite:false,opacity:.93});
export function shadow(parent,w,d,x=0,z=0){const s=mesh(parent,panel,soft,x,.019,z,w,d,1);s.rotation.x=-PI/2;return s}
const frame=0x222933,ivory=0xeae3da,chrome=0x88969c,light=0xfffbe9;
const std=solid(0xffffff,{vertexColors:true}),shiny=solid(0xffffff,{vertexColors:true,roughness:.33,metalness:.38}),
 emit=lit(0xffffff,{vertexColors:true}),glass=solid(0xffffff,{vertexColors:true,transparent:true,opacity:.21,metalness:.35,roughness:.12,depthWrite:false,side:T.DoubleSide}),
 tube=new T.CylinderGeometry(1,1,1,12),pot=new T.CylinderGeometry(.39,.27,.7,16),tmp=new T.Object3D();
class Batch{
 constructor(){this.map=new Map()}
 add(geo,mat,col,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix();
  let g=geo.clone();g.applyMatrix4(tmp.matrix);
  const c=new T.Color(col),arr=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<arr.length;i+=3)c.toArray(arr,i);
  g.setAttribute('color',new T.BufferAttribute(arr,3));
  if(!this.map.has(mat))this.map.set(mat,[]);this.map.get(mat).push(g)
 }
 box(col,x,y,z,w,h,d,mat=std,rx=0,ry=0,rz=0){this.add(cube,mat,col,x,y,z,w,h,d,rx,ry,rz)}
 face(mat,x,y,z,w,h,ry=0,rx=0,col=0xffffff){this.add(panel,mat,col,x,y,z,w,h,1,rx,ry)}
 bake(parent,cast=true){
  for(const [mat,parts] of this.map){
   const o=mesh(parent,mergeGeometries(parts),mat);o.castShadow=cast&&(mat===std||mat===shiny);o.receiveShadow=!mat.transparent;
   for(const p of parts)p.dispose()
  }this.map.clear()
 }
}
const display=lit(0xffffff,{vertexColors:true,map:texture(512,288,(c,w,h)=>{
 c.fillStyle='#142433';c.fillRect(0,0,w,h);c.fillStyle='#354c63';c.fillRect(0,0,w,22);c.fillRect(0,25,76,h-25);
 for(let i=0;i<16;i++){c.fillStyle='#869caa';c.fillRect(12,34+i*14,30+24*Math.random(),5)}
 for(let i=0;i<22;i++)for(let k=0;k<4;k++){c.fillStyle=['#ffe587','#c2d8ff','#fa9889','#39b8df','#fefefe'][Math.floor(Math.random()*5)];c.fillRect(93+k*44+(i%5)*6,36+i*10,16+25*Math.random(),4)}
 c.fillStyle='#e1eefb';c.fillRect(305,49,178,110);
 for(let i=0;i<7;i++){c.fillStyle=i%3?'#1967ae':'#fb7755';c.fillRect(319+i*23,146,15,-Math.random()*85)}
})});
const roofGlow=lit(0xffdcab,{vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:glowMap,opacity:.28,side:T.DoubleSide});
const shrub=solid(0xffffff,{vertexColors:true,side:T.DoubleSide}),leaf=new T.PlaneGeometry(1,1,2,5);
for(let i=0;i<leaf.attributes.position.count;i++){
 const v=leaf.attributes.position;let x=v.getX(i),t=v.getY(i)+.5;
 v.setXYZ(i,x*(Math.sin(PI*t)*.94+.045),t-.41*t*t,.75*t*t+.1*Math.abs(x))
}
leaf.computeVertexNormals();
function plant(b,x,z){
 b.add(pot,shiny,0xb5aaa0,x,.355,z);b.add(tube,std,0x281c16,x,.705,z,.36,.025,.36);
 for(let k=0;k<29;k++){
  const a=k*2.4,h=.68+(k%8)*.13,tilt=Math.cos(k*5.4)*.5;
  b.add(leaf,shrub,[0x46774e,0x203f2f,0x789549,0x2d664f][k%4],x+Math.sin(a)*.1,.67,z+Math.cos(a)*.1,.21,h,h*.52,tilt,a,.04)
 }
}
const carpet=solid(0xffffff,{roughness:1,vertexColors:true,map:texture(256,512,c=>{
 let seed=13
 const rand=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)
 c.fillStyle='#ebe6df';c.fillRect(0,0,256,512)
 for(let i=0;i<17000;i++){
  c.fillStyle=i%3?'#34466930':'#fffdf965'
  c.fillRect(rand()*256,rand()*512,1+rand()*2,rand()*13)
 }
})})
const oak=0xd8a673
function slab(shape,bevel=0){
 const g=new T.ExtrudeGeometry(shape,{depth:1,curveSegments:4,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:.1,bevelSegments:2})
 g.center();g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));return g
}
function rounded(w,h,r){
 const p=new T.Shape()
 p.moveTo(r,0);p.lineTo(w-r,0);p.quadraticCurveTo(w,0,w,r);p.lineTo(w,h-r);p.quadraticCurveTo(w,h,w-r,h);p.lineTo(r,h);p.quadraticCurveTo(0,h,0,h-r);p.lineTo(0,r);p.quadraticCurveTo(0,0,r,0)
 return slab(p,.009)
}
const pad=rounded(.82,.39,.14),seat=rounded(.8,.61,.13),top=rounded(2.62,1.13,.22)
function chair(b,x,z,rot){
 const s=Math.sin(rot),c=Math.cos(rot)
 b.add(seat,std,0x192a42,x,.445,z,1,1,.11,PI/2,rot)
 b.add(pad,std,0xdb602e,x-.29*s,.835,z-.29*c,1,1,.115,-.08,rot)
 b.add(pad,std,oak,x-.38*s,.78,z-.38*c,.87,.79,.06,0,rot)
 for(const i of [-1,1]){
  b.box(oak,x+.36*c*i,.225,z-.36*s*i,.065,.45,.52,std,0,rot)
  b.box(oak,x+.32*c*i-.37*s,.49,z-.32*s*i-.37*c,.07,.56,.072,std,0,rot)
 }
}
function desk(b,x,z,side){
 b.add(top,std,0xfffaf2,x,.76,z,1,1,.071,PI/2)
 for(const i of [-1,1]){
  b.box(oak,x+i*.99,.36,z,.13,.72,.84)
  const a=x+i*.606
  b.box(0xbcc0c6,a,.815,z+.19,.49,.023,.32,shiny)
  b.box(frame,a,.83,z+.13,.44,.008,.15)
  b.box(frame,a,.978,z,.49,.31,.018,std,-.18)
  b.face(display,a,.978,z+.012,.466,.281,0,-.18)
  chair(b,a,z+.997,PI)
 }
 b.add(tube,std,0x914729,x,.91,z+.28,.062,.21,.062)
 b.add(tube,std,frame,x,1.023,z+.28,.068,.019,.068)
}
const report=lit(0xffffff,{vertexColors:true,map:texture(768,432,c=>{
 c.fillStyle='#edf2ff';c.fillRect(0,0,768,432);c.fillStyle='#122155';c.font='bold 32px Arial';c.fillText('All hands   /   Quarterly highlights',32,55)
 c.fillStyle='#1245f5';c.fillRect(30,86,335,245);c.fillRect(390,283,350,48)
 for(let i=0;i<7;i++)c.fillRect(406+i*48,246-i*22,29,22+i*22)
 c.fillStyle='white';c.font='bold 100px Arial';c.fillText('6.6×',55,217);c.font='bold 25px Arial';c.fillText('More meetings',56,285);c.fillText('+190%   Follow ups',410,316)
 c.fillStyle='#132145';c.fillRect(0,368,768,64);c.fillStyle='#fafaff';c.fillText('Q4     /     Operations',32,410)
})})
function triangle(scale){
 const p=new T.Shape(),a=[[-1.23,-.98],[1.23,-.98],[0,1.36]].map(([x,y])=>new T.Vector2(x*scale,y*scale))
 for(let i=0;i<3;i++){
  const v=a[i],u=v.clone().lerp(a[(i+2)%3],.122),w=v.clone().lerp(a[(i+1)%3],.122)
  if(i)p.lineTo(u.x,u.y);else p.moveTo(u.x,u.y)
  p.quadraticCurveTo(v.x,v.y,w.x,w.y)
 }
 p.closePath();return p
}
function loop(out,inside){const p=triangle(out);p.holes.push(triangle(inside));return slab(p)}
const shell=loop(1,.803),led=loop(.963,.85)
function pendants(b){
 b.box(0x85796c,0,4.65,0,15.6,.15,16)
 b.box(ivory,0,4.28,0,1.32,.2,16)
 for(const side of [-1,1]){
  b.box(ivory,side*3.79,4.28,0,1.07,.2,16)
  b.box(ivory,side*6.91,4.28,0,1.65,.2,16)
  for(const axis of [1.96,5.21]){
   const x=axis*side
   b.box(0x892f26,x-.55,4.43,0,.068,.068,16)
   b.box(0xc0afa0,x+.4,4.39,0,.43,.24,16)
   for(let i=0;i<6;i++){
    const z=(i-2.5)*16/6,r=(i%2)*PI
    b.add(shell,std,0x242022,x,3.81,z,1,1,.13,PI/2,r)
    b.add(led,emit,light,x,3.737,z,1,1,.02,PI/2,r)
    for(const dx of [-.71,.71])b.box(frame,x+dx,4.22,z+(i%2?1:-1)*.82,.012,.76,.012)
   }
  }
 }
}
export function workstations(k){
 const seats=[]
 if(k===2||k>5)return seats
 for(let i=0;i<4;i++){
  const z=i*4-6
  if(i!==2&&k!==4)seats.push({x:5.18,z:z-.5,side:1,i})
  if(i<2)seats.push({x:-5.31,z:z-.32,side:-1,i})
 }
 return seats
}
function meeting(b,z){
 const x=-3.47;b.box(0x4e3c32,-7.55,2.2,z,.14,4.4,7.6);
 for(let i=0;i<33;i++)b.box(0xb88055,-7.42,2.18,z-3.64+i*.225,.09,4.35,.14);
 b.box(ivory,-5.5,.72,z,2.2,.105,4.65);
 for(let dz of [-1.68,1.68])b.box(0x595d63,-5.5,.34,z+dz,1.34,.68,.16);
 for(let dz of [-1.47,0,1.47])for(let side of [-1,1])chair(b,-5.51+side*1.37,z+dz,side*-PI/2,0x875043);
 b.box(0x181b21,-7.22,1.96,z,.08,1.35,2.28);b.face(report,-7.17,1.96,z,2.25,1.31,PI/2);
 for(let i of [-1,1]){
  b.box(0x1c2b32,x,2.16,z+i*3.8,.12,4.34,.12);b.face(glass,-5.5,2.16,z+i*3.8,4,4.31,0,0,0x91b2c8);
  b.box(0x344351,-5.5,2.17,z+i*3.8,4,.091,.048,shiny);b.box(0x768894,x,2.16+i*2.1,z,.081,.082,7.62,shiny)
 }
 for(let i=-2;i<=2;i++)b.box(0x26363f,x,2.16,z+i*1.52,.061,4.3,.063,shiny);
 b.face(glass,x,2.14,z,7.6,4.26,PI/2,0,0x8bb9d0);
 for(let j=0;j<3;j++)b.box(0xb9cbce,x+.01,1.25+j*.085,z,.012,j===2?.045:.024,7.6,shiny);
 b.box(chrome,x+.094,1.24,z+1.39,.05,.69,.05,shiny)
}
function section(k){
 const b=new Batch(),g=new T.Group();
 const color=[0xff7033,0x00eac5,0x39aeff,0x70ff72,0xffb233,0xff609b,0xfad600,0x52e9ff][k]
 const sign=texture(512,90,c=>{c.fillStyle='#081422';c.fillRect(0,0,512,90);c.fillStyle='#'+color.toString(16).padStart(6,'0');c.font='900 46px Arial';c.textAlign='center';c.fillText(zones[k].toUpperCase(),256,62,472)})
 b.face(lit(0xffffff,{map:sign,vertexColors:true}),0,3.58,-6,3.6,.64)
 b.box(0x172331,0,3.58,-6.07,3.69,.72,.12,shiny)
 b.box(color,0,3.23,-5.99,3.65,.045,.052,emit)
 if(k<6){
  if(k!==2){
   b.box(ivory,5.49,2.1,.41,4.28,4.2,.15)
   b.box(frame,5.48,2.18,.53,3.69,2.14,.12)
   b.face(report,5.48,2.18,.598,3.53,1.99)
  }
  for(let s of [-1,1]){
   b.box(0x1f2632,s*1.36,3.99,-6,.026,.65,.026)
  }
 }
 for(let s of [-1,1]){
  b.box(oak,s*3,.008,0,.035,.016,16)
  if(k===2)for(let i=0;i<6;i++){
   b.box(0x131e29,s*5,1.5,i*2.6-6,1.3,3,1.9)
   for(let j=0;j<10;j++)b.box(color,s*4.32,.26+j*.27,i*2.6-6,.04,.04,1,emit)
  }
  if(k===6||k===7){
   b.box(k===6?0x474c53:0x825132,s*6,-.12,0,6,.22,16)
   for(let z of [-6,2]){
    if(k===6){b.box(0x666666,s*4,2,z,.8,4,.8);b.box(color,s*4,1.2,z,.84,.42,.84,emit)
    b.box(0x283442,s*6,.65,z,2,1.2,4);b.box(0x19212a,s*6,1.42,z,1.76,.6,2.46);b.box(0xff4931,s*6,.81,z+2,.17+1.4,.12,.04,emit)}
    else{plant(b,s*4,z);b.box(0x273142,s*5,1.8,z,.09,3.6,.09);b.box(color,s*5,3.6,z,.38,.38,.38,emit)}
   }
   if(k===7){b.box(0x156482,s*16,-.55,0,20,.1,16);b.box(0xa6a59b,s*5,.9,0,.1,.08,16)}
  }
 }
 if(k>5){if(k===6)b.box(0x373b43,0,4.1,0,18,.2,16);b.bake(g);return g}
 for(let s of [-1,1]){
  b.box(0xe3dfd9,s*5.73,-.023,0,5.16,.05,16,carpet);b.box(0xbb9768,s*3.12,.007,0,.047,.015,16,shiny);
  for(let j=0;j<8;j++)b.box(0x99938c,s*5.75,.005,-7.99+2*j,5.1,.008,.014);
  for(let j=0;j<4;j++){
   const z=-7.99+j*4;
   b.box(0x879296,s*7.52,2.15,z,.195,4.36,.126,shiny);b.box(0x8e9698,s*7.52,.2,z+2,.12,.075,4,shiny);
   b.box(0x43565d,s*7.56,3.87,z+2,.085,.049,4,shiny)
  }
 }
 pendants(b)
 for(let i=0;i<4;i++){
  const z=i*4-6
  if(k!==2){
   if(k===4){b.box(ivory,5,.76,z,2,.14,3);chair(b,4,z,1,color)}
   if(k===1||k===5)chair(b,3.74,z,.8,color)
   if(k===3)for(let j=0;j<4;j++)b.box(0x70868c,3.82,.26+j*.52,z,.84,.49,.97)
  }
 }
 for(const seat of workstations(k))desk(b,seat.x,seat.z,seat.side)
 meeting(b,4);b.box(0xa79f95,6.88,2.2,-.45,.48,4.4,.64);b.box(0x796557,-3.8,2.15,.16,.68,4.3,.33);
 for(let i=0;i<9;i++)b.box(0x967351,-4.15+i*.08,2.15,-.045,.04,4.3,.06);
 plant(b,3.74,2.49);plant(b,-3.89,-1.79);plant(b,5.9,2.45);
 for(let s of [-1,1]){
  b.box(0x1b2630,s*3.36,4.34,0,.12,.13,16);b.box(0x2b3640,s*7.56,.09,0,.228,.19,16)
 }
 b.bake(g);return g
}
function skyline(){
 const map=texture(256,512,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#cf8789');sky.addColorStop(.32,'#584e76');sky.addColorStop(1,'#151d36');c.fillStyle=sky;c.fillRect(0,0,w,h)
  for(let x=0;x<16;x++)for(let y=0;y<36;y++){
   c.fillStyle=Math.random()<.22?(Math.random()<.4?'#ffd69a':'#a5b9df'):(Math.random()<.5?'#17264380':'#27345955');c.fillRect(x*16+2,y*14+1,13,10)
   c.fillStyle='#141931aa';c.fillRect(x*16,y*14+12,16,2)
  }
 });const city=new T.Group(),b=new Batch(),mat=lit(0xffffff,{vertexColors:true,map,fog:false});
 for(let i=0;i<56;i++){
  let a=2*PI*i/56,d=52+Math.random()*18,h=12+Math.random()*28;
  const x=Math.sin(a)*d,z=Math.cos(a)*d,w=5+Math.random()*5
  b.box(Math.random()>.5?0xffdcd6:0xb2afd3,x,h*.5-28,z,w,h,6,mat,0,a)
  b.box(0x363452,x,h-27.3,z,w*.68,1.4,4,mat,0,a)
  b.box(i%3?0xff987b:0x91dfff,x,h-28,z,w+.08,.095,6.08,emit,0,a)
  if(i%4===0)b.box(0x514567,x,h-26,z,.13,4,.13,emit)
 }
 b.box(0x9189c4,-12,-13.9,-45,5.1,28.1,5.1,mat,0,.45)
 for(let i=0;i<8;i++){
  const w=4.6-i*.53
  b.box(0xc6bbe3,-12+i*.19,1.6+i*2.8,-45,w,3.05,w,mat,0,.45)
  b.box(0xffcb83,-12+i*.19,3+i*2.8,-45,w+.03,.072,w+.03,emit,0,.45)
 }
 b.box(0xcdd4ee,-10.65,25,-45,.11,8,.11,emit)
 b.bake(city,false);return city
}
export async function build(view){
 const l=new T.TextureLoader(),[color,normal]=await Promise.all(['wood','woodN'].map(f=>l.loadAsync('assets/'+f+'.jpg')));
 color.colorSpace=T.SRGBColorSpace;
 for(const t of [color,normal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.32,16);t.anisotropy=4}
 const mat=solid(0xffdeb1,{map:color,normalMap:normal,normalScale:new T.Vector2(.18,.18),roughness:.225,metalness:.125});
 view.floorShader?.(mat);const scene=view.scene;
 const floor=mesh(scene,new T.PlaneGeometry(6.32,80),mat,0,0,-24);floor.receiveShadow=true;floor.rotation.x=-PI/2;
 const templates=[],sets=[];
 for(let i=0;i<5;i++){const s=new T.Group();sets.push(s);scene.add(s)}
 const sky=skyline();scene.add(sky);
 return {floor,update(d,cinema){
  for(let i=0;i<sets.length;i++){
   const s=sets[i],z=(d+8)%16-8+16*(1-i);s.position.z=z;s.visible=z<=(cinema?24:14)&&z>(view.high?-49:-35)
   const k=Math.max(0,Math.floor((d-z+.1)/80))%8
   if(s.userData.k!==k){s.clear();s.add((templates[k]??=section(k)).clone());s.userData.k=k}
  }
  sky.rotation.y=.065*Math.sin(d/36);color.offset.y=normal.offset.y=-d/5
 }}
}
function text(c,t,x,y,w,h){c.font='900 '+h+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y,w)}
function hazard(label,box){
 const g=new T.Group(),b=new Batch();
 if(box){
  const map=texture(768,336,(c,w,h)=>{
   c.fillStyle='#ebe2c9';c.fillRect(0,0,w,h);c.fillStyle='#201c1a';c.fillRect(18,16,w-36,h-32);c.fillStyle='#f7edda';c.fillRect(25,23,w-50,h-46);
   c.fillStyle='#dc4719';c.fillRect(25,23,w-50,52);c.fillStyle='#fff4d9';text(c,'A R C H I V E    /    0'+(boxes.indexOf(label)+1),w/2,52,525,30);
   c.fillStyle='#120f0d';text(c,label,w/2,174,w-91,103);for(let i=0;i<70;i++)c.fillRect(107+i*8,262,1+Math.random()*5,27)
  });
  b.box(0xbb8051,0,.363,0,1.36,.722,.89);b.box(0x613b25,0,.648,0,1.383,.048,.915);
  b.box(0xd89d66,0,.737,0,1.424,.156,.954);b.box(0x956039,0,.819,0,.17,.008,.951);
  for(const s of [-1,1]){
   b.box(0x86532f,s*.67,.346,.449,.018,.6,.008);b.box(0x53311d,s*.681,.455,0,.009,.105,.286);
   b.box(0xff5829,s*.61,.739,.481,.12,.15,.016)
  }
  b.face(lit(0xffffff,{vertexColors:true,map}),0,.337,.452,1.11,.48)
 }else{
  const map=texture(1024,720,(c,w,h)=>{
   c.fillStyle='#edf1ea';c.fillRect(0,0,w,h);c.lineWidth=6;c.strokeStyle='#bcc4c8';c.strokeRect(14,14,w-28,h-28);
   c.fillStyle='#1b252e';text(c,label,w/2,237,919,184);
   c.strokeStyle='#cd3321';c.lineWidth=18;c.beginPath();c.moveTo(90,376);c.quadraticCurveTo(481,349,944,370);c.stroke();
   c.lineWidth=6;c.strokeStyle='#456587';c.beginPath();c.moveTo(512,501);c.lineTo(512,546);c.moveTo(240,579);c.lineTo(240,536);c.lineTo(779,536);c.lineTo(779,581);c.stroke();
   for(let [x,y,col] of [[512,457,'#ffb700'],[240,610,'#85cfca'],[512,610,'#f27968'],[779,610,'#85cfca']]){
    c.save();c.translate(x,y);c.rotate(Math.sin(y+x)*.086);c.fillStyle=col;c.fillRect(-84,-42,168,84);c.fillStyle='#44515d94';c.fillRect(-63,-18,116,8);c.fillRect(-63,1,87,8);c.restore()
   }
   for(let i=0;i<2;i++){c.fillStyle=i?'#df391b':'#157e8f';c.beginPath();c.arc(64+i*58,66,19,0,6.3);c.fill()}
  });
  b.box(0x344251,0,1.315,0,1.684,1.243,.095);b.face(lit(0xffffff,{vertexColors:true,map}),0,1.315,.053,1.614,1.16);
  for(let s of [-1,1]){
   b.box(0x767c86,s*.739,.367,0,.065,.734,.064);b.box(0x39414b,s*.739,.091,0,.105,.047,.656);
   for(let i of [-1,1])b.box(0x282f36,s*.739,.048,i*.28,.09,.093,.092)
  }
  b.box(0x757f86,0,.735,.083,1.55,.045,.11);b.box(0xd74b29,-.415,.78,.124,.23,.034,.035)
 }
 const body=new T.Group();g.add(body);b.bake(body);
 if(box){for(const m of body.children)m.position.y-=.41;body.position.y=.41}
 else body.scale.y=1.26
 shadow(g,2.7,1.85);return g
}
export function pickup(coffee){
 const g=new T.Group(),core=new T.Group();
 if(coffee){
  for(const [rt,rb,h,y,col] of [[.226,.16,.57,0,0xffefcf],[.216,.188,.246,-.005,0xe75422],[.251,.253,.055,.297,0x2a2425],[.217,.236,.063,.344,0x312828],[.164,.17,.016,.383,0x272427]]){
   mesh(core,new T.CylinderGeometry(rt,rb,h,24),solid(col,{emissive:y<.1?0x693210:0}),0,y,0)
  }
  const map=texture(128,128,c=>{c.fillStyle='#fffbd5';c.beginPath();c.moveTo(69,0);c.lineTo(20,75);c.lineTo(56,75);c.lineTo(45,128);c.lineTo(114,51);c.lineTo(78,51);c.fill()});
  mesh(core,panel,lit(0xffffff,{map,transparent:true,depthWrite:false}),0,0,.224,.218,.216,1);
  mesh(core,new T.TorusGeometry(.56,.011,6,48),lit(0xffba5c)).scale.y=1.07
 }else mesh(core,new T.OctahedronGeometry(.175),solid(0xffbf28,{emissive:0xff8b02,emissiveIntensity:.85,roughness:.2,metalness:.53}),0,0,0,1,1.35,1);
 const glow=new T.Sprite(new T.SpriteMaterial({color:coffee?0xff741b:0xff9d12,map:glowMap,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));
 glow.scale.setScalar(coffee?1.98:1.06);core.add(glow);g.add(core);shadow(g,coffee?1.25:.59,.71);return g
}
// Integrate a tumbling cross section, applying floor impulses at its lowest corner.
function tumble(item,body,t,cup,side){
 const a=cup?.34:.41,b=cup?.235:.48,I=(a*a+b*b)/3
 const p=item.motion??={time:0,y:cup?1.04:a,v:cup?-.9:2.45,angle:0,w:cup?6:5.5+.22*item.kick}
 while(p.time<t){
  const h=Math.min(1/180,t-p.time)
  p.time+=h;p.v-=9.81*h;p.y+=p.v*h;p.angle+=p.w*h
  const c=Math.cos(p.angle),s=Math.sin(p.angle)
  const bottom=a*Math.abs(c)+b*Math.abs(s)
  if(p.y<bottom){
   const arm=a*s*Math.sign(c)-b*c*Math.sign(s)
   const speed=p.v+arm*p.w
   p.y=bottom
   if(speed<0){
    const impulse=-(speed<-.6?1.26:1)*speed/(1+arm*arm/I)
    p.v+=impulse;p.w+=arm*impulse/I
   }
   p.w*=Math.exp(-2*h)
  }
 }
 body.position.y=p.y
 if(cup)body.rotation.set(0,.4,-side*p.angle)
 else body.rotation.set(-p.angle,side*.54*(1-Math.exp(-3*t)),0,'YXZ')
}
export class Props{
 constructor(scene){
  this.whirl=new T.Group();scene.add(this.whirl);this.whirl.visible=false;
  for(let i=0;i<4;i++){
   const arc=mesh(this.whirl,new T.TorusGeometry(1.02-i*.045,.029,5,26,PI*1.23),lit(i%2?0xffcf52:0x69ffde),0,(i-1.5)*.165);
   arc.rotation.set(PI*.5,0,i*2.5)
  }
  this.paper=Array.from({length:20},(_,i)=>{
   const m=mesh(scene,cube,lit([0xffb245,0xfff7df,0xc8894d,0x71ffdb,0xffffff][i%5]),0,0,0,.15+i%4*.054,.015,.24);
   m.visible=false;return m
  });this.blast=null;
  const perk=pickup(false),heart=perk.children[0]
  heart.children[0].material=lit(0x53ffec);heart.children[1].material=heart.children[1].material.clone();heart.children[1].material.color.setHex(0x00ffcf)
  mesh(heart,new T.TorusGeometry(.51,.047,6,40),lit(0x41ffdf))
  this.scene=scene;this.pool={perk,spark:pickup(false),coffee:pickup(true)};this.items=new Map();
  this.cloud=Array.from({length:14},()=>{const p=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:0xffebcc,transparent:true,depthWrite:false}));scene.add(p);return p})
  for(const name of [...boxes,...boards])this.pool[name]=hazard(name,boxes.includes(name))
 }
 shatter(it,game){this.blast={x:it.x,t:game.t,z:it.z};if(it.type==='box'){it.broken=false;it.impact=game.t;it.kick=game.v}}
 reset(){this.blast=null;for(const m of this.items.values())this.scene.remove(m);this.items.clear()}
 update(game,end){
  this.cloud.forEach((p,i)=>{
   p.visible=!end&&game.slide>0;if(!p.visible)return
   const f=(game.t*2.9+i*.17)%1
   p.position.set(game.x+(i%2?1:-1)*(.19+f*.57),.06+f*f*.43,.2+f*1.9)
   p.material.opacity=.69*(1-f)*Math.min(1,game.slide*5,(.94-game.slide)*8)
   p.scale.setScalar(.24+f*.94)
  })
  this.whirl.visible=!end&&game.spin>0;
  if(this.whirl.visible){
   this.whirl.position.set(game.x,.95+game.air*.89,0);
   this.whirl.rotation.set(.13,game.spin*-24,.14);
   this.whirl.scale.setScalar(.58+.49*Math.sin(game.spin*PI/.48))
  }
  const burst=this.blast,u=burst?game.t-burst.t:1;
  for(let i=0;i<this.paper.length;i++){
   const m=this.paper[i];m.visible=!end&&u<.56;if(!m.visible)continue;
   const a=i*2.4,r=.24+u*(2+i%5);
   m.position.set(burst.x+Math.cos(a)*r,.53+u*(4+i%6)-10*u*u,game.distance-burst.z+Math.sin(a)*r-u*5);
   m.rotation.set(a+u*12,u*17,i+u*8)
  }
  const active=new Set(game.items);
  for(const [it,m] of this.items)if(!active.has(it)){this.scene.remove(m);this.items.delete(it)}
  for(const it of game.items){
   const d=it.z-game.distance;if(d>45)continue;
   let m=this.items.get(it);
   if(!m){m=this.pool[it.label||it.type].clone();this.items.set(it,m);this.scene.add(m)}
   m.position.set(it.x,0,-d);const pick=!it.label;
   if(it.type==='coffee'&&it.hit){m.visible=false;continue}
   if(it.impact!=null&&!end){
    const t=game.t-it.impact,side=it.x>0?-1:1,body=m.children[0],cup=it.type==='coffee'
    const travel=(1-Math.exp(-2.6*t))/2.6
    m.position.x+=side*travel*(cup?5:4.2)
    it.kick??=game.v
    m.position.z-=cup?it.kick*(1-Math.exp(-1.55*t))*.61:travel*Math.min(10,it.kick*.84)
    m.visible=m.position.z<4.3&&t<1.55
    if(cup){
     body.children.slice(-2).forEach(o=>o.visible=false)
     tumble(it,body,t,true,side)
    }else if(it.type==='box'){
     tumble(it,body,t,false,side)
    }else body.rotation.x=-Math.min(1.53,t*3.5)
    continue
   }
   m.visible=!it.broken&&!(it.hit&&pick)&&d>-.95&&(!end||d>6);
   if(!m.visible)continue;
   if(pick){
    const o=m.children[0];o.position.y=(it.high?1.97:it.type==='spark'?.86:1.04)+.075*Math.sin(game.t*4.4+d);
    o.rotation.y=it.type==='spark'?game.t*2.8+d*.16:Math.sin(game.t*3)*.36;o.rotation.z=it.type==='coffee'?-.16:.05
   }else if(it.hit){m.rotation.z=-.41*(1-d);m.position.x+=.51*(1-d)}
  }
 }
}
