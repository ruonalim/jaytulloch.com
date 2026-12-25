export const boxes=['SCOPE CREEP','TECH DEBT','RED TAPE'],boards=['RE-ORG','ALL-HANDS','TURF WAR'],L=1.92,J=.86,B=2.45,S=.78;
const lines=[['PM','Quick sync?'],['Engineer','Is this in scope?'],['Politics','I need sign off.'],['Exec','Can you make it pop?'],['PM','Just one small change.'],['Engineer','Who owns this ticket?'],['Politics','Let’s take this offline.'],['Exec','I liked the first version.'],['PM','Can we ship it today?'],['Engineer','It works on my machine.'],['Politics','Loop me in.']];
export const zones=['Design studio','Product','Engineering','Finance','Executive suite','People team','Parking B2','Marina']
export const bosses=['Creative director','CPO','CTO','CFO','CEO','HR','Facilities','The board']
export const powers=['Headphones','Corporate card','Decline all','Annual leave','Signed off','AI agent','Appear offline']
export class Race{
 constructor(emit=()=>{},rng=Math.random){this.emit=emit;this.rand=rng;this.reset()}
 reset(){
  this.slide=0
  Object.assign(this,{stage:0,coffee:0,avoided:0,smashed:0,hits:0,wins:0,power:'',timer:0,review:false,clean:true})
  Object.assign(this,{x:0,lane:0,lead:100,distance:0,bonus:0,t:0,jump:0,spin:0,cool:0,bounce:0,trip:0,burst:0,crewPace:8.35,coffeeGap:0,v:8.35,items:[],next:14,row:0,over:false,quote:-1,nextTalk:.4,box:0,board:0,route:0});
  for(let i=0;i<3;i++)this.add('spark',0,6+2*i);this.fill()
 }
 get score(){return Math.floor(this.distance)+this.bonus}
 get air(){let u=this.jump/J;return 4*u*(1-u)+this.bounce*(2.03-this.bounce)}
 add(type,lane,z,label=''){this.items.push({type,lane,z,label,x:lane*L,done:false,hit:false})}
 obstacle(type,lane,z){this.add(type,lane,z,type==='box'?boxes[this.box++%3]:boards[this.board++%3])}
 fill(){
  const pick=a=>a[Math.floor(this.rand()*a.length)],all=[-1,0,1];
  while(this.next<this.distance+65){
   const z=this.next,n=this.row++;let safe;
   if(n===0){this.obstacle('box',0,z);this.obstacle('board',-1,z+1);safe=1}
   else if(n===1){this.obstacle('board',1,z);this.obstacle('box',-1,z);safe=0}
   else if(n===2){this.obstacle('box',0,z);this.obstacle('board',1,z);safe=-1}
   else if(z%80>=54){
    const section=Math.floor(z/80)%8
    safe=pick(all.filter(a=>Math.abs(a-this.route)===1))
    for(const lane of all)if(lane!==safe)this.obstacle(section===2||section===6?'box':section===1||section===4?'board':lane<safe?'box':'board',lane,z)
   }else{
    const nearby=all.filter(a=>Math.abs(a-this.route)<=1);
    safe=pick(this.rand()<.72?nearby.filter(a=>a!==this.route):nearby);
    const choices=all.filter(a=>a!==safe);if(this.rand()<.5)choices.reverse();
    this.obstacle(this.rand()<.48?'box':'board',choices[0],z);
    if(this.rand()<.78+Math.min(.22,z/700))this.obstacle(this.rand()<.64?'box':'board',choices[1],z)
   }
   if(n%5===0&&Math.floor(z/80)%8!==3)this.add('coffee',safe,z+1.1);
   else if(n%5===2){this.add('perk',safe,z);this.items.at(-1).name=powers[Math.floor(n/5)%powers.length]}
   else for(let i=-2;i<=2;i++)this.add('spark',safe,z+1.65*i);
   if(n>1&&n%3===2){
    const crate=this.items.find(it=>it.type==='box'&&it.z===z);
    if(crate)for(let i=0;i<3;i++){
     this.add('spark',crate.lane,z+1.4+i*1.6);
     this.items.at(-1).high=true
    }
   }
   this.route=safe;this.next+=n<2?15:Math.max(10.6,13.6-z*.008)+this.rand()*1.7
  }
 }
 twirl(){
  const obstacle=this.items.find(a=>a.label&&!a.done&&a.lane===this.lane&&a.z>=this.distance-.45&&a.z-this.distance<this.v*.65+1)
  if(obstacle?.type==='board'&&!this.over&&!this.trip&&!this.jump&&!this.spin&&!this.slide){
   this.slide=.94;this.cool=1;this.emit('slide');return
  }
  if(this.over||this.trip||this.cool||this.slide)return;
  this.spin=.48;this.cool=.84;this.emit('spin')
 }
 move(step){if(!this.over)this.lane=Math.max(-1,Math.min(1,this.lane+step))}
 leap(){if(this.over||this.slide||this.trip>.32||this.jump>0)return;this.jump=J;this.emit('jump')}
 update(dt){
  if(this.over)return;
  this.slide=Math.max(0,this.slide-dt)
  this.timer=Math.max(0,this.timer-dt);if(!this.timer)this.power=''
  const phase=Math.floor(this.distance/80)
  if(phase!==this.stage){
   if(this.clean){this.wins++;this.bonus+=100;this.lead=Math.min(100,this.lead+7)}
   this.stage=phase;this.review=false;this.emit('floor',this.clean)
  }
  if(!this.review&&this.distance%80>=43){this.review=true;this.clean=true;this.emit('boss',bosses[phase%8])}
  this.t+=dt;this.x+=(this.lane*L-this.x)*(1-Math.exp(-13*dt));
  for(const k of ['jump','trip','burst','spin','cool','bounce'])this[k]=Math.max(0,this[k]-dt);
  this.v=(8.35+Math.min(this.distance*.008,4.35))*(this.trip?1-.72*Math.min(this.trip*3.4,1):this.burst?1+.48*Math.min(this.burst*3,1):1);
  // Pace follows elapsed time alone. Compress the bonus metres to camera scale.
  this.crewPace=8.35+Math.min(5.4,.108*this.t);
  const extra=this.burst?this.v-(8.35+Math.min(this.distance*.008,4.35)):0;
  this.coffeeGap=Math.max(0,this.coffeeGap+dt*(this.burst?extra:-(1.15+this.crewPace-8.35+(this.trip?6:0))));
  this.distance+=dt*this.v;
  if(this.power!=='Annual leave')this.lead=Math.max(0,this.lead-dt*(2.28+this.distance*.0085)*(this.burst?.63:1));
  if(!this.lead){this.over=true;this.emit('catch');return}
  if(this.t>=this.nextTalk){this.emit('quote',lines[++this.quote%lines.length]);this.nextTalk=this.t+4.4}
  this.fill();
  for(const item of this.items){
   if(item.done)continue;
   const gap=item.z-this.distance,dx=Math.abs(this.x-item.x);
   if(gap>1.28)continue;
   if(item.type==='box'&&gap>=-.5&&dx<1.1&&this.spin){
    item.done=item.broken=true;this.bonus+=30;this.emit('smash',item);continue
   }
   if(gap<-.58){item.done=true;if(item.type==='board')this.avoided++;continue}
   if(item.type==='perk'){
    if(gap<.6&&dx<.88){item.hit=item.done=true;this.power=item.name;this.timer=5
     if(this.power==='Decline all'){this.lead=Math.min(100,this.lead+20);this.coffeeGap+=8}
     this.emit('perk',this.power)}
    continue
   }
   if(item.type==='spark'&&this.power==='Corporate card'&&gap<1){item.hit=item.done=true;this.bonus+=10;this.emit('spark',item);continue}
   if(item.type==='spark'||item.type==='coffee'){
    if(dx<(this.spin&&item.type==="spark"?1.36:.78)&&gap<.52&&(!item.high||this.air>.52||this.spin)){
     item.done=item.hit=true;
     if(item.type==='coffee'){item.impact=this.t;this.coffee++;this.lead=Math.min(100,this.lead+10);this.burst=B;this.trip=0;this.emit('coffee',item)}
     else{this.bonus+=this.power==='AI agent'?20:10;this.emit('spark',item)}
    }
   }else if(gap<.49&&dx<(item.type==='box'?.78:.91)){
    item.done=true;
    if(item.type==='board'&&this.slide>.14){this.avoided++;this.bonus+=30;this.emit('duck',item);continue}
    if(this.power==='Signed off'){item.broken=true;this.bonus+=30;this.emit('smash',item);continue}
    if(this.power==='Appear offline'||this.power==='Headphones'){if(item.type==='board')this.avoided++;continue}
    if(item.type==='box'&&this.air>.38){this.emit('vault',item);
     if(this.jump<=J*.57){
      item.broken=true;this.jump=J;this.bounce=.72;this.bonus+=30;this.emit('bounce',item)
     }
     continue}
    if(this.trip>.3)continue;
    item.impact=this.t;this.slide=0;this.hits++;this.clean=false;this.trip=S;this.spin=0;this.burst=0;item.hit=true;
    const loss=item.type==='box'?15:20;this.lead=Math.max(1,this.lead-loss);this.emit('hit',item,loss)
   }
  }
  while(this.items.length&&this.items[0].z<this.distance-8){
   const first=this.items[0]
   if(first.impact!=null&&this.t-first.impact<1.55)break
   this.items.shift()
  }
 }
}
export class Sound{
 constructor(){this.enabled=false;this.step=0}
 toggle(){
  const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return false;
  if(!this.ctx){
   const a=this.ctx=new Context();
   this.volume=a.createGain();this.volume.gain.value=.42;this.volume.connect(a.destination);
   this.hiss=a.createBuffer(1,a.sampleRate*1.2,a.sampleRate);
   const arr=this.hiss.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
  }
  this.enabled=!this.enabled;
  if(this.enabled){this.ctx.resume();this.tone(440,880,.14,.13)}else this.ctx.suspend();
  return this.enabled
 }
 tone(from,to,d,vol,delay=0,wave='sine'){
  if(!this.enabled)return;
  const a=this.ctx,t=a.currentTime+delay,g=a.createGain(),src=wave==='noise'?a.createBufferSource():a.createOscillator();
  if(wave==='noise'){
   src.buffer=this.hiss;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+d);src.connect(f);f.connect(g)
  }else{src.type=wave;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+d);src.connect(g)}
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  g.connect(this.volume);src.start(t);src.stop(t+d+.005)
 }
 cue(event){
  if(!this.enabled)return;const tone=(...a)=>this.tone(...a);
  switch(event){
   case 'start':tone(115,42,.45,.68);tone(300,2200,.65,.27,0,'noise');break;
   case 'spin':tone(450,3200,.22,.24,0,'noise');tone(2600,320,.24,.23,.22,'noise');break;
   case 'bounce':tone(190,1000,.32,.16,0,'triangle');
   case 'smash':tone(3100,140,.24,.55,0,'noise');tone(166,54,.21,.35);tone(880,1320,.18,.16,.09);break;
   case 'jump':tone(540,3200,.42,.14,0,'noise');break;
   case 'hit':tone(175,42,.4,.42,0,'triangle');tone(2600,110,.29,.6,0,'noise');break;
   case 'coffee':tone(240,900,.38,.19,0,'triangle');tone(600,3500,1,.32,.06,'noise');tone(785,1570,.6,.15,.17);break;
   case 'spark':tone(1245,1580,.19,.15);tone(1865,1866,.16,.07,.034);break;
   case 'catch':tone(147,29,1.7,.43,0,'triangle');tone(2000,80,1.06,.62,0,'noise');break;
   case 'body':tone(130,43,.3,.22);tone(600,110,.25,.45,0,'noise');break;
   case 'slam':tone(140,23,1.7,.88);tone(94,25,1.2,.41,0,'triangle');tone(1800,73,.74,.8,0,'noise');break
  }
 }
 run(game){
  if(!this.enabled)return;
  if(!game.jump&&game.distance>=this.step){
   this.step=game.distance+2.35;
   this.tone(109,55,.13,.28);this.tone(1350,145,.16,.24,0,'noise');
   this.tone(840,155,.12,.12*(1-game.lead/105),.108,'noise')
  }
 }
}
