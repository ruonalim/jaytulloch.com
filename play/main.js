import {Race,Sound,B,zones} from './race.js';
import {report} from './review.js';
import * as T from 'three';
const $=id=>document.getElementById(id),canvas=$('world'),dialog=$('dialog'),end=$('ending');
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const read=(key,def)=>{try{return localStorage.getItem('runner3.'+key)??def}catch{return def}};
function save(key,value){try{localStorage.setItem('runner3.'+key,value)}catch{}}
const fmt=v=>Math.floor(v).toLocaleString('en-GB');
let state='menu',best=Number(read('best',0))||0,high=read('quality','high')==='high',ready=false,first=false,paused=false,assets,err;
let view,cast,office,props,pile,Pile,prev=0,shake=0,flashEnd=0,pendingLine=null,camX=0,sim=0,loopID=0;
const audio=new Sound(),race=new Race(cue);
for(const g of document.querySelectorAll('.guide'))g.innerHTML=touch?'<span>'+icon('swipe')+'Move</span><span>'+icon('tap')+'Jump</span><span>↓ Spin</span>':'<span><kbd class="key">←</kbd><kbd class="key">→</kbd>Change lane</span><span><kbd>Space</kbd>Jump</span><span><kbd>↓</kbd>Spin</span>';
for(const g of document.querySelectorAll('.guide'))g.lastElementChild.lastChild.textContent=touch?'↓ Spin / Slide':'Spin / Slide'
function record(){document.querySelectorAll('.best').forEach(s=>s.textContent=fmt(best))}record();
let daily=false,key='best',seed=0;
function choose(d){
 $('bestType').textContent=d?'Today’s best':'Personal best'
 $('explain').textContent=d?'One shared route today. Try to beat your best.':'A different route every run. Go as far as you can.'
 $('start').lastChild.textContent=d?'Start daily run':'Start run'
 daily=d;key=d?'daily'+new Date().toISOString().slice(0,10):'best';
 best=Number(read(key,0));record();
 $('free').setAttribute('aria-pressed',!d);$('daily').setAttribute('aria-pressed',d)
}
$('free').onclick=()=>choose(false);$('daily').onclick=()=>choose(true)
choose(false)
const benefits={'Headphones':'Ignore obstacles','Corporate card':'Collect diamonds in every lane','Annual leave':'Lead drain paused','Appear offline':'Pass through obstacles','AI agent':'Double diamond points','Signed off':'Smash through obstacles','Decline all':'Push the crowd back'}
$('moves').innerHTML=[['Change lanes','Swipe left or right','← / →'],['Jump over boxes','Tap','Space'],['Spin through boxes','Swipe down','↓'],['Slide just before a board','Swipe down','↓']].map(([a,b,c])=>'<div class="row">'+a+'<b>'+(touch?b:c)+'</b></div>').join('')
$('powers').innerHTML=Object.entries(benefits).map(([k,v])=>'<p><b>'+k+'</b><br>'+v+'</p>').join('')
function manual(show){
 $('manual').hidden=!show;$('pref').hidden=show;dialog.scrollTop=0
}
$('learn').onclick=()=>{settings();manual(true);$('manualBack').textContent='Back to menu'}
$('instructions').onclick=()=>{manual(true);$('manualBack').textContent='Back to '+(paused?'pause menu':'settings')}
$('manualBack').onclick=()=>{if($('manualBack').textContent==='Back to menu')dialog.close();else manual(false)}
$('review').onclick=()=>report(race,daily)
function mode(s){
 $('zone').hidden=s!=='running'
 state=s;$('menu').hidden=!['menu','loading'].includes(s);$('loading').hidden=s!=='loading';$('hud').hidden=s!=='running';end.hidden=s!=='over';$('tools').hidden=!['menu','running'].includes(s);
 $('settings').innerHTML=icon(s==='running'?'pause':'gear');$('settings').ariaLabel=s==='running'?'Pause':'Settings'
}
function settings(){
 if(!['menu','running'].includes(state)||dialog.open)return;
 paused=state==='running';$('resume').hidden=$('quit').hidden=!paused;$('heading').textContent=paused?'Paused':'Settings';
 manual(false);$('sources').hidden=true;dialog.showModal()
}
$('settings').onclick=settings;
$('close').onclick=$('resume').onclick=()=>dialog.close();
dialog.onclose=()=>{paused=false;prev=performance.now();if(state==='running')document.activeElement?.blur()};
$('credits').onclick=async()=>{
 $('pref').hidden=true;$('sources').hidden=false;
 const el=$('creditText');if(!el.innerHTML)el.innerHTML=await fetch('./credits.html').then(r=>r.text())
};
$('done').onclick=()=>{$('pref').hidden=false;$('sources').hidden=true};
$('sound').onclick=$('audio').onclick=()=>{
 const e=audio.toggle();$('sound').innerHTML=icon(e?'speaker':'mute');$('sound').ariaLabel=e?'Mute sound':'Turn sound on';$('sound').setAttribute('aria-pressed',String(e));$('audio').setAttribute('aria-checked',String(e))
};
function quality(b){high=b;save('quality',b?'high':'low');for(const k of ['high','low'])$(k).setAttribute('aria-pressed',String((k==='high')===b));view?.setHigh(b)}
$('low').onclick=()=>quality(false);$('high').onclick=()=>quality(true);quality(high);
$('home').onclick=$('quit').onclick=()=>{if(dialog.open)dialog.close();cancelAnimationFrame(loopID);paused=false;mode('menu');end.classList.remove('ready');$('red').style.opacity=0};
let count=0;
function progress(){$('progress').style.transform='scaleX('+Math.min(++count/8,1)+')'}
async function setup(){
 const [{Optics},{Cast},{build,Props},cinema]=await Promise.all([import('./optics.js'),import('./cast.js'),import('./office.js'),import('./pile.js')]);Pile=cinema.Pile;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,stencil:false,powerPreference:'high-performance'});
 view=gl?new Optics(canvas,high,gl):await (await import('./software.js')).Software.init(canvas,high);progress();
 [cast,office]=await Promise.all([Cast.load(view.scene,progress),build(view).then(x=>{progress();return x}),view.light().then(progress)]);
 props=new Props(view.scene);office.update(0,false);props.update(race,false);cast.running(race,0,innerWidth/innerHeight);camera(0);
 if(view.renderer?.compileAsync)await view.renderer.compileAsync(view.scene,view.cam);
 view.paint(office.floor,.004,0);ready=true;progress()
}
function preload(){return assets??=setup().catch(e=>{err=e;console.error(e)})}
window.addEventListener('load',()=>setTimeout(preload,160),{once:true});
$('retry').onclick=()=>location.reload();
async function start(){
 if($('report').open)return
 choose(daily);seed=Number(key.replace(/\D/g,''));race.rand=daily?()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296):Math.random
 if(!['menu','over'].includes(state))return;end.classList.remove('ready');
 if(!ready){mode('loading');await preload();if(err){$('loadingText').textContent='The office could not load.';$('retry').hidden=false;return}}
 race.reset();audio.step=0;camX=sim=0;cast.reset();props.reset();pile=null;flashEnd=0;pendingLine=null;
 first=read('trainedSpin','no')!=='yes';$('tips').hidden=!first;$('tips').style.opacity=first?1:0;
 $('event').style.animation='none';$('red').style.opacity=0;shake=0;paused=false;mode('running');hud();
 audio.cue('start');prev=performance.now();cancelAnimationFrame(loopID);loopID=requestAnimationFrame(loop)
}
$('start').onclick=$('replay').onclick=start;
function flash(text,color,speaker){
 const el=$('event');el.textContent=text;
 if(speaker){const b=document.createElement('b');b.textContent=speaker;el.prepend(b)}
 const duration=speaker?2.25:.86;flashEnd=race.t+duration;
 el.style.color=color;el.style.animation='none';void el.offsetWidth;el.style.animation='up '+duration+'s both'
}
function cue(e,it,loss){
 audio.cue(e);
 switch(e){
  case 'floor':flash(zones[race.stage%8]+(it?' +100':''),'#92ffda');break;
  case 'perk':if(it==='AI agent')flash('2× diamond points','#7affea');if(it==='Decline all')flash('Crowd pushed back +20%','#7affea');audio.cue('spark');break;
  case 'boss':pendingLine=[it,['One more revision?','Squeeze this in.','It worked in staging.','No coffee budget.','I’ve been thinking…','An informal chat.','Your pass expired.','Can we pivot?'][race.stage%8]];break;
  case 'smash':case 'bounce':props.shatter(it,race);shake=.14;flash(e==='bounce'?'Bounce +30':'Shred +30','#83ffda');break;
  case 'duck':flash('Skipped meeting +30','#83ffda');break;
  case 'hit':props.shatter(it,race);shake=.62;flash(it.label+'  −'+loss+'%','#ff8761');break;
  case 'coffee':flash('Coffee rush','#fff3bd');break;
  case 'quote':pendingLine=it;break;
  case 'request':pendingLine=null;flash('“'+it[1]+'”','#fff3bd',it[0]);break;
  case 'catch':
   $('outcome').textContent=(daily?'Daily challenge':'Endless')+' · '+zones[race.stage%8]+(race.score>best?' · New best!':'')
   $('metres').textContent=fmt(race.distance)+' m';$('bonus').textContent=fmt(race.bonus)
   cast.hero.cup.visible=false
   if(race.score>best){best=race.score;save(key,best);record()}
   $('last').textContent=fmt(race.score);mode('cinema');shake=0;$('red').style.opacity=0;pile=new Pile(cast,race,audio);break
 }
}
function hud(){
 $('floorNo').textContent='Level '+(race.stage+1)
 $('location').textContent=zones[race.stage%8]
 $('next').textContent=(80-Math.floor(race.distance)%80)+' m to '+zones[(race.stage+1)%8]
 $('route').style.transform='scaleX('+race.distance%80/80+')'
 $('perk').hidden=!race.timer||race.power==='Decline all'
 if(!$('perk').hidden){
  $('perkTitle').textContent=race.power;$('benefit').textContent=benefits[race.power]
  $('clock').textContent=Math.ceil(race.timer)+'s left';$('life').style.transform='scaleX('+race.timer/5+')'
 }
 const {lead,score,distance,bonus,t,burst}=race;
 $('fill').style.transform='scaleX('+lead*.01+')';$('fill').style.background=lead<25?'#ff4525':lead<52?'#ffb843':'#70f8cb';
 $('pct').textContent=Math.ceil(lead)+'%';$('score').textContent=fmt(score);
 if(pendingLine && t>=flashEnd){
  flash('“'+pendingLine[1]+'”','#fff3bd',pendingLine[0]);pendingLine=null
 }
 if(first&&t>3.5){$('tips').style.opacity=0;if(t>4.1){first=false;$('tips').hidden=true;save('trainedSpin','yes')}}
 $('rush').hidden=!burst;$('rush').lastElementChild.style.transform='scaleX('+burst/B+')';
 $('red').style.opacity=shake*1.22+(lead<23?.12+.07*Math.sin(t*7):0)
}
function act(s){if(state!=='running'||paused||dialog.open)return;if(s===2)race.twirl();else if(s===0)race.leap();else race.move(s)}
let p;
canvas.onpointerdown=e=>{if(state!=='running'||paused||!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);p={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}};
function gesture(e,end){
 if(!p||e.pointerId!==p.id)return
 const dx=e.clientX-p.x,dy=e.clientY-p.y,x=Math.abs(dx),y=Math.abs(dy)
 const threshold=Math.max(24,Math.min(42,innerWidth*.039))
 let action
 if(x>=threshold&&x>y*1.2)action=Math.sign(dx)
 else if(y>=32&&y>x)action=dy>0?2:0
 else if(end&&x<threshold&&y<32&&performance.now()-p.t<480)action=0
 if(end||action!==undefined)p=null
 if(action!==undefined)act(action)
}
canvas.onpointermove=e=>gesture(e,false)
canvas.onpointerup=e=>gesture(e,true)
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(p?.id===e.pointerId)p=null}
window.addEventListener('blur',()=>{p=null})
document.addEventListener('keydown',e=>{
 if($('report').open||e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code)&&e.target.offsetWidth)return
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 if(dialog.open){if(e.code==='KeyP'){e.preventDefault();dialog.close()}return}
 if(e.code==='Escape'||e.code==='KeyP'){settings();return}
 if(e.target.tagName==='BUTTON'&&e.code==='Enter')return;
 if(state==='running'){
  const d={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1,ArrowUp:0,Space:0,ArrowDown:2,KeyX:2}[e.code];
  if(d!==undefined){e.preventDefault();act(d)}
 }else if((state==='menu'||(state==='over'&&end.classList.contains('ready')))&&['Space','Enter'].includes(e.code)){e.preventDefault();start()}
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='running')settings()});
window.addEventListener('resize',()=>view?.resize());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='running')settings();prev=performance.now()});
const clamp=x=>Math.min(1,Math.max(x,0));
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function camera(dt){
 const c=view.cam,narrow=c.aspect<.90,run=race.t,f=narrow?66:53,z=narrow?4.72:3.68;
 const sprint=clamp(race.burst*2.45),intro=1-smooth(run/1.16);
 const pressure=smooth(1-race.lead/60),stride=1+pressure*.42+sprint*.24;
 const phase=(race.footPhase||0)*Math.PI*2,ground=race.jump||race.slide||race.trip?0:1
 const sway=stride*(.019*Math.sin(phase)*ground+.009*Math.sin(sim*6)),bob=-stride*.017*Math.sin(phase*2)*ground,sh=.095*shake;
 camX+=(race.x-camX)*(1-Math.exp(-dt*8));
 c.position.set(camX*.84+(narrow?.21:.37)+sway+sh*Math.cos(run*93),2.31+bob+race.air*.24+sh*Math.sin(run*77)+intro*.73,z+intro*1.85);
 const sip=cast.hero.cup.visible?smooth((B-race.burst)/.42)*smooth((race.burst-B+1.48)/.53):0
 c.position.x+=sip*(narrow?.84:1.29);c.position.y-=sip*.24
 c.position.x=T.MathUtils.clamp(c.position.x,-3.04,3.04)
 c.lookAt(race.x*.78-.06+sip*.14,1.065+race.air*.15,-3.22);c.rotateZ(-.018*(race.x-camX)+sway*.078);
 c.position.x+=pressure*.22*Math.sin(run*1.7);c.position.y-=.32*Math.sin(Math.PI*race.slide/.94)
 c.fov=T.MathUtils.lerp(c.fov,f+sprint*8+intro*4-pressure*4,dt?1-Math.exp(-dt*9):1);
 if(pile){
  const t=pile.t,fly=smooth(t/1.24),phase=(race.x>0?-1:1)*(.18+1.24*t),cx=pile.center;
  c.position.lerp(new T.Vector3(T.MathUtils.clamp(cx+Math.sin(phase)*(narrow?3.25:2.88),-3.1,3.12),2.33+smooth(t/4.2)*1.43,-1.24+Math.cos(phase)*(narrow?4.65:3.99)),fly);
  c.lookAt(cx,1.12-.5*fly+.1*smooth(t/2.3),-3.22+fly*1.99);c.fov=T.MathUtils.lerp(f,narrow?76:59,fly)
 }
 c.updateProjectionMatrix()
}
function loop(now){
 if(paused||state==='menu'){if(paused)loopID=requestAnimationFrame(loop);prev=now;return}
 const dt=Math.max(.0001,Math.min(.11,(now-prev)*.001));prev=now;
 if(state==='running'){
  for(let remain=dt;remain>0;remain-=1/90)race.update(Math.min(1/90,remain));
  sim+=dt*clamp(.52+race.v/18);shake=Math.max(0,shake-dt*1.81);
  if(!pile){cast.running(race,dt,view.cam.aspect);hud();audio.run(race)}
 }
 if(pile){
  pile.tick(dt);
  if(pile.t>=5.15&&state!=='over'){mode('over');audio.cue('slam')}
  if(pile.t>=6.68)end.classList.add('ready')
 }
 office.update(race.distance,!!pile);props.update(race,!!pile);camera(dt);
 view.paint(office.floor,high&&!pile ? (.004+clamp(race.burst*2)*.029):0,pile?smooth((pile.t-.35)/4.52)*.97:0);
 if(!pile||pile.t<7.62)loopID=requestAnimationFrame(loop)
}
