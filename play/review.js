import {zones} from './race.js'
const el=id=>document.getElementById(id)
export function report(r,daily){
 const card=el('card'),c=card.getContext('2d')
 const line=(text,x,y,size,color='#101c27',font='Run')=>{c.fillStyle=color;c.font=size+'px '+font;c.fillText(text,x,y,945)}
 c.fillStyle='#fff6dc';c.fillRect(0,0,1080,1350)
 c.fillStyle='#101c27';c.fillRect(0,0,1080,268)
 line('OUT OF SCOPE',60,138,132,'#ff653b')
 line('PERFORMANCE REVIEW    /    '+(daily?'DAILY CHALLENGE':'ENDLESS'),66,220,40,'white')
 line('VP OF PRODUCT DESIGN',66,348,46)
 line(r.score.toLocaleString('en-GB')+' PTS',60,526,175)
 let y=623
 for(let [k,v] of [['Distance',Math.floor(r.distance)+' m'],['Meetings avoided',r.avoided],['Coffees consumed',r.coffee],['Clean reviews',r.wins],['Caught in',zones[r.stage%8]]]){
 c.fillStyle='#baa990';c.fillRect(65,y-52,950,2);line(k,65,y,38,'#28313a','Arial');c.textAlign='right';line(String(v).toUpperCase(),1014,y,46);c.textAlign='left';y+=84
 }
 line('RATING   /   '+(r.wins>=3?'EXCEEDS EXPECTATIONS':r.wins?'MEETS EXPECTATIONS':'NEEDS A QUICK SYNC'),65,1098,49)
 c.save();c.translate(63,1290);c.rotate(-.058);line('ALIGNED',0,0,178,'#ed3529');c.restore()
 el('report').showModal();el('back').onclick=()=>el('report').close()
 const save=()=>{const a=document.createElement('a');a.href=card.toDataURL();a.download='Performance-review.png';a.click()}
 el('download').onclick=save
 el('share').onclick=()=>card.toBlob(async b=>{
 const files=[new File([b],'Performance-review.png',{type:'image/png'})]
 try{if(navigator.canShare?.({files}))await navigator.share({files,text:'I scored '+r.score+' in Out of Scope. Can you beat it?'});else save()}catch(e){if(e.name!=='AbortError')save()}
 })
}
