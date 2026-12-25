import * as T from 'three';
const capacity=850000;
const sx=new T.Matrix4(),normal=new T.Matrix4(),vp=new T.Matrix4(),frustum=new T.Frustum(),bx=new T.Vector3(),scale=new T.Vector3(),quad=new T.PlaneGeometry();
const canvas2=document.createElement('canvas'),read=canvas2.getContext('2d',{willReadFrequently:true});
export class Software{
 static async init(canvas,high){
  const binary=await fetch('assets/raster.wasm').then(r=>r.arrayBuffer());
  const {instance}=await WebAssembly.instantiate(binary);return new Software(canvas,high,instance.exports)
 }
 constructor(canvas,high,lib){
  this.lib=lib;this.high=high;this.canvas=canvas;this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(55,1,.09,105);this.ctx=canvas.getContext('2d',{alpha:false});
  lib.memory.grow(1024);this.mem=lib.memory.buffer;this.cursor=lib.__heap_base.value;this.store=new WeakMap();
  this.image=this.alloc(4*capacity);this.display=this.alloc(4*capacity);this.depth=this.alloc(4*capacity);this.points=this.alloc(32*160000);
  this.camMat=this.alloc(64);this.normMat=this.alloc(64);this.worldMat=this.alloc(256*64);this.f32=new Float32Array(this.mem);this.resize()
 }
 alloc(n){
  let k=this.cursor;this.cursor+=Math.ceil(n/16)*16;if(this.cursor>=this.mem.byteLength)throw Error('Scene buffer full');return k
 }
 resize(){
  let w=innerWidth,h=innerHeight;this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
  const dpr=Math.min(1.25,Math.sqrt((this.high?640000:240000)/(w*h)));
  this.w=this.canvas.width=Math.max(1,Math.floor(w*dpr));this.h=this.canvas.height=Math.max(1,Math.floor(h*dpr));
  this.frame=new ImageData(new Uint8ClampedArray(this.mem,this.display,this.w*this.h*4),this.w,this.h)
 }
 async light(){}
 setHigh(b){this.high=b;this.resize()}
 geometry(g){
  if(this.store.has(g))return this.store.get(g);
  const {position:p,normal:n,uv,color,skinWeight,skinIndex}=g.attributes;
  const count=p.count,v=this.alloc(count*19*4),len=g.index?g.index.count:count,i=this.alloc(len*4);
  const inds=new Uint32Array(this.mem,i,len);if(g.index)inds.set(g.index.array);else for(let k=0;k<count;k++)inds[k]=k;
  const buf=new Float32Array(this.mem,v,count*19);
  for(let k=0;k<count;k++){
   const a=k*19;
   buf[a]=p.getX(k);buf[a+1]=p.getY(k);buf[a+2]=p.getZ(k);buf[a+3]=uv?.getX(k)||0;buf[a+4]=uv?.getY(k)||0;
   for(let j=0;j<3;j++){buf[a+5+j]=color?Math.sqrt(color.getComponent(k,j)):1;buf[a+8+j]=n?n.getComponent(k,j):0}
   if(skinIndex)for(let j=0;j<4;j++){buf[a+11+j]=skinIndex.getComponent(k,j);buf[a+15+j]=skinWeight.getComponent(k,j)}
  }
  const data=[v,count,i,len];this.store.set(g,data);return data
 }
 texture(tex){
  if(!tex?.image)return [0,0,0];
  const im=tex.image;if(this.store.has(im))return this.store.get(im);
  const w=canvas2.width=im.width,h=canvas2.height=im.height;read.drawImage(im,0,0,w,h);
  const off=this.alloc(w*h*4);new Uint8Array(this.mem,off,w*h*4).set(read.getImageData(0,0,w,h).data);
  const data=[off,w,h];this.store.set(im,data);return data
 }
 draw(o,floor){
  const m=o.material,t=m.map,skin=o.isSkinnedMesh,flag=(m.isMeshBasicMaterial||o.isSprite?1:0)|(m.side===T.DoubleSide?2:0)|(skin?4:0)|(m.userData.silver?8:0)|(o===floor?16:0)|(m.transparent?32:0)|(m.blending===T.AdditiveBlending?64:0)|(t?.flipY?128:0);
  if(o.isSprite){bx.setFromMatrixPosition(o.matrixWorld);scale.setFromMatrixScale(o.matrixWorld);sx.compose(bx,this.cam.quaternion,scale)}
  else sx.copy(o.matrixWorld);
  if(skin){
   if(!this.updated.has(o.skeleton)){o.skeleton.update();this.updated.add(o.skeleton)}
   this.f32.set(o.skeleton.boneMatrices,this.worldMat/4)
  }else{this.f32.set(sx.elements,this.worldMat/4);normal.copy(sx).invert().transpose();this.f32.set(normal.elements,this.normMat/4)}
  const c=m.color,e=m.emissive;
  this.lib.draw(...this.geometry(o.isSprite?quad:o.geometry),this.worldMat,this.normMat,flag,...this.texture(t),Math.sqrt(c.r),Math.sqrt(c.g),Math.sqrt(c.b),m.opacity,m.alphaTest,t?.repeat.x||1,t?.repeat.y||1,t?.offset.y||0,e?.r*.48||0,e?.g*.48||0,e?.b*.48||0)
 }
 paint(floor,motion,fade){
  const {scene,cam}=this;scene.updateMatrixWorld();cam.updateMatrixWorld();this.updated=new Set();
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);this.f32.set(vp.elements,this.camMat/4);
  this.lib.begin(this.w,this.h,this.image,this.display,this.depth,this.points,this.camMat,!this.high);
  const solid=[],trans=[];
  scene.traverseVisible(o=>{
   if(!(o.isMesh||o.isSprite))return;
   if(!o.isSprite&&!o.isSkinnedMesh&&!frustum.intersectsObject(o))return;
   if(o.isSkinnedMesh&&o.material.name==='eyes'&&fade<.01)return;
   (o.material.transparent?trans:solid).push(o)
  });
  for(const m of solid)this.draw(m,floor);for(const m of trans)this.draw(m,floor);
  this.lib.finish(fade,motion);this.ctx.putImageData(this.frame,0,0)
  const c=this.ctx;c.save()
  const glow=c.createRadialGradient(this.w*.91,this.h*.29,0,this.w*.91,this.h*.29,this.w*.62)
  glow.addColorStop(0,'rgba(255,174,92,.32)');glow.addColorStop(.6,'rgba(244,97,56,.075)');glow.addColorStop(1,'rgba(255,133,78,0)')
  c.globalCompositeOperation='screen';c.globalAlpha=1-fade;c.fillStyle=glow;c.fillRect(0,0,this.w,this.h);c.restore()
 }
}
