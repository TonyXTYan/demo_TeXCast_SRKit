// Offline controls for the native TeXCast time track. No video decoding here.
(()=>{
'use strict';
const $=id=>document.getElementById(id),root=$('deck'),D=TeXCast.deck;
const end=JSON.parse($('magnetar').dataset.tweens)[0].tracks.time.keys.at(-1).value;
const query=new URLSearchParams(location.search),embedded=query.get('embed')==='1';
if(embedded){
 $('studio').hidden=true;root.inert=true;root.setAttribute('role','img');
 root.setAttribute('aria-label','Two light clocks and a bound orbit around magnetar SGR 1806−20');
}else{
 $('stage').prepend(root);root.setAttribute('role','button');root.setAttribute('aria-describedby','description');root.tabIndex=0;
}
const {tick,meet}=View.comparison,yr=SRKit.units.YEAR,fmt=(v,d=2)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const kind=t=>t<=10.75?'clocks':t<16.5?'turn':t<30?'trip':'orbit';
const title={clocks:'Two frames',turn:'Into the cockpit',trip:'Acceleration and braking',orbit:'Elliptical orbit'};
const timeParam=query.get('t');
let time=embedded?0:clamp(timeParam!==null&&isFinite(+timeParam)?+timeParam:location.hash==='#magnetar.2'?end:0,0,1000000);
let playing=false,experiments={},testTime=null,raf=0,origin=0,epoch=0,mark=false,queued=0;
let expanded=false,angles=false;
let ready=false,lastReport=-Infinity;
function report(force=false,now=performance.now()){
 if(!embedded||!ready||window===parent||(!force&&now-lastReport<250))return;
 lastReport=now;
 parent.postMessage({type:'physics-intro-state',ready:true,playing,time,duration:end,tail:time>=end},location.origin);
}
const edited=()=>Object.keys(experiments).length>0||testTime!==null||mark||angles;
const model=()=>View.variant(experiments.beta,experiments.g);
const viewTime=()=>testTime??time;
function formatRate(rate){
 if(rate>=yr*.2)return fmt(rate/yr)+' yr';
 if(rate>=86400)return fmt(rate/86400,1)+' days';
 if(rate>=7200)return fmt(rate/3600,1)+' h';
 if(rate>=90)return fmt(rate/60,1)+' min';
 return rate<.1?fmt(rate*1000,2)+' ms':fmt(rate,1)+' s';
}
// Distant-star angle example retained in the original SR voyage.
const mira=5962*4;
function display(){
 D.setUser(0,{lightclock:{time:viewTime(),...experiments}});
}
// The slider covers only the recorded camera move. TeXCast time and the
// clock worldlines continue together when the camera settles at the end.
const filmTime=()=>Math.min(time,end);
const playLabel=()=>playing?'Pause':time>=end?'Continue orbit':time>0?'Resume':'Play film';
const clockKeys=['home','blue'];
const yearText=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function readClocks(){
 const readings=model().clocks(viewTime());
 for(const key of clockKeys){
   const seconds=readings[key],label=yearText.format(seconds/yr);
   if($(key+'Years').textContent!==label)$(key+'Years').textContent=label;
   // Quantise before taking the remainder so 59.9999 never prints 60.00.
   $(key+'Sec').textContent=((Math.floor(seconds*100)%6000)/100).toFixed(2).padStart(5,'0');
 }
}
function transport(){
 const tail=time>=end,txt=filmTime().toFixed(2)+' s';
 $('stamp').value=tail?(playing?'Live orbit':time.toFixed(2)+' s'):txt;
 $('seek').value=filmTime();$('seek').setAttribute('aria-valuetext',txt+' of '+end+' seconds');
 $('toggle').textContent=playLabel();
 if(!embedded)root.setAttribute('aria-label',playing?'Pause to explore':tail?'Continue live orbit':'Play the original film from '+txt);
 $('back').disabled=time<=0;$('forward').hidden=false;$('forward').disabled=false;
 $('replay').hidden=!tail;
 $('chapter').textContent=title[kind(time)];
 $('arrival').hidden=time<30;
 for(const b of $('markers').children){if(Math.abs(+b.dataset.time-time)<.01)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')}
 if(time>=30)readClocks();
 if(playing){
    const q=View.elapsed(time);
    $('rate').textContent='1 screen second = '+formatRate(q.rate)+(time<10.75?' in each local frame.':' aboard the Blue ship.');
 }
}
function field(id,name,lo,hi,step,cls=''){
 return '<label class="'+cls+'"><span class="field"><span>'+name+'</span><output id="'+id+'Out" for="'+id+'"></output></span><input type="range" id="'+id+'" aria-label="'+name+'" min="'+lo+'" max="'+hi+'" step="'+step+'"></label>';
}
function choices(key,name,labels){
 return '<div class="choices" role="group" aria-label="'+name+'">'+labels.map(([val,text])=>'<button type="button" data-key="'+key+'" data-v="'+val+'">'+text+'</button>').join('')+'</div>';
}
function tools(){
 const k=kind(time);
 let h='';
 if(k==='clocks'||k==='turn'){
  h=field('beta','Relative speed',.4,.97,.01,'violet');
  if(k==='clocks')h+=choices('focus','Measurement frame',[['','Both'],['blue','Blue ship'],['violet','Violet ship']])+field('phase','Time from alignment',-meet,10.75-meet,'any');
  else h+=field('turn','Camera move',10.751,16.499,'any');
 }else if(k==='trip'){
   h=field('accel','Proper acceleration',.5,1.65,.05)+field('progress','Trip in Blue proper time',0,100,'any')+
     choices('readout','Trip readout',[['','Journey'],['angles','Star angles']]);
 }else{
   const p=View.orbitFilm,cycle=Math.max(0,Math.floor((time-30-p.insertionEndScreenSeconds)/p.radialScreenPeriod));
   const start=cycle?30+p.insertionEndScreenSeconds+cycle*p.radialScreenPeriod:30,endPhase=30+p.insertionEndScreenSeconds+(cycle+1)*p.radialScreenPeriod;
   h=field('orbitPhase','Orbit stage',start,endPhase,'any')+
   choices('images','Star images',[['all','All'],['primary','Direct'],['rear','Behind']]);
 }
 $('inputs').innerHTML=h;
}
function show(id,value,label){
 $(id).value=value;$(id+'Out').value=label;$(id).setAttribute('aria-valuetext',label);
}
const row=(label,val,c='')=>'<div class="reading"><span>'+label+'</span><b class="'+c+'">'+val+'</b></div>';
function describe(){
 const v=model(),k=kind(time),local=viewTime(),w=v.clocks(local),{P}=v;
 let info='',hint='';
 $('reset').disabled=!edited();
 $('mode').textContent=edited()?'Sandbox · edited':'Paused · explore';
 $('toggle').textContent=playLabel();
 $('policy').textContent=(time>=end?'Continuing the orbit restores the paused instant.':'Resume restores the paused instant.')+' Seeking clears edits.';
 for(const b of $('inputs').querySelectorAll('[data-key]')){
   const key=b.dataset.key,current=key==='readout'?(angles?'angles':''):(experiments[key]??(key==='images'?'all':''));
   b.setAttribute('aria-pressed',String(current===b.dataset.v));
 }
 if(k==='clocks'||k==='turn'){
   show('beta',P.beta,fmt(P.beta)+' c');
   if(k==='clocks'){
     const s=local-meet;
     show('phase',s,fmt(s)+' s');
     info=row('Local clock',fmt(s/tick)+' ticks','gold')+row('Passing clock',fmt(s/P.gamma/tick)+' ticks','gold')+row('Moving length',fmt(1/P.gamma,3)+' L');
     hint='Compare equal local intervals. Negative readings precede alignment. The film counts completed crossings from zero.';
   }else{
     show('turn',local,fmt((local-10.75)/5.75*100,0)+'%');
     info=row('Blue ship',fmt(w.blue)+' s','blue')+row('Violet · Earth time slice',fmt(w.violet)+' s','violet')+row('Violet · displayed',fmt(w.source)+' s','violet');
     hint='The moving camera shifts from simultaneous measurement to the signal reaching Blue. Violet continues to coast.';
   }
 }else if(k==='trip'){
   show('accel',v.g,fmt(v.g)+' g');
   show('progress',w.u*100,fmt(100*w.u,2)+'%');
   if(angles){
     // Same event, two velocities. Parallax moves the unboosted direction,
     // then the instantaneous Blue-frame boost applies aberration.
     const x=Milky.xyz[mira]-w.F.x,y=Milky.xyz[mira+1],z=Milky.xyz[mira+2],r=Math.hypot(x,y,z);
     const n=[x/r,-z/r,y/r],observed=SRKit.optics.aberrate([w.F.phi,0,0],n).n;
     const angle=a=>{
       const d=Math.atan2(Math.hypot(a[1],a[2]),a[0])*180/Math.PI;
       return d<.01?fmt(3600*d,2)+'″':fmt(d,d<1?3:2)+'°';
     };
     info=row('Range to Mira',fmt(r,0)+' ly')+row('At rest here',angle(n))+row('Aboard Blue',angle(observed),'blue');
     hint='OGLE-BLG-LPV-221456, measured from the flight axis. Move along the trip to see parallax. Blue’s angle also includes aberration.';
   }else{
     info=row('Earth-frame speed',fmt(w.F.v,10)+' c')+row('Full trip · Earth',fmt(P.homeYears)+' yr')+row('Full trip · Blue ship',fmt(P.shipYears)+' yr','blue');
     hint='Change the symmetric burn or move along the new trajectory. Blue starts and ends at rest. Braking begins halfway.';
   }
 }else{
   const o=Optical.pose(local,experiments),q=o.state;
   show('orbitPhase',local,local.toFixed(2)+' s · '+(q.phase==='orbit'?(q.outward?'outbound':'inbound'):q.phase==='attitude'?'turn':'insertion'));
   const count=Milky.last.rear;
   info=row('Radius',q.radiusKm>1e6?fmt(q.radiusKm/SRKitBoundOrbit.AU,4)+' au':fmt(q.radiusKm,1)+' km')
    +row('Local speed',fmt(q.beta,q.beta<.001?8:3)+' c','blue')
    +row('Blue playback',formatRate(q.playbackProperSecondsPerScreenSecond)+'/screen s')
    +row('Revolution',q.revolution===undefined?'—':String(q.revolution+1))
    +row('Static angular radius',fmt(o.edge*180/Math.PI,3)+'°')
    +row('Rear Mira images',fmt(count,0),'blue');
   hint='At 1 au the local Schwarzschild model takes over. Actual 100 km periapsis; ship glyph and light clock are not to scale. Only the matched far clock and Blue proper time continue; distant signals are not modeled.';
   readClocks();
 }
 $('facts').innerHTML=info;$('hint').textContent=hint;
}
function cancel(){cancelAnimationFrame(raf);cancelAnimationFrame(queued);queued=0;raf=0}
function clear(){experiments={};testTime=null;mark=false;angles=false}
function panel(){
 const tail=time>=end;
 $('liveTools').hidden=playing;$('playingTools').hidden=!playing;$('policy').hidden=playing;
 $('arrival').hidden=time<30;$('arrivalNote').hidden=!playing;
 $('studio').classList.toggle('arrived',tail);
 $('mode').textContent=playing?(tail?'Live · orbit':'Playing · original'):'Paused · explore';
 $('reset').disabled=true;
 if(!playing){tools();describe()}
 transport();
}
function pause(){
 if(!playing)return;
 cancel();playing=false;
 // Keep the exact last presented component. There is no new time sample.
 panel();report(true);
}
function seek(t){
 cancel();playing=false;clear();time=clamp(t,0,1000000);
 display();panel();report(true);
}
function frame(now){
 if(!playing)return;
 // Stay on the 30 Hz time grid anchored to the paused instant. If a device
 // misses a frame, use the next real timestamp without changing clock rates.
 const dt=Math.max(0,(now-epoch)/1000);
 const next=origin+Math.floor(dt*30+.00001)/30;
 if(next>time){
   const settled=time>=end;
   time=next;display();
   if(!settled&&time>=end){panel();report(true,performance.now())}
   else transport();
 }
 report(false,now);raf=requestAnimationFrame(frame);
}
function play(){
 if(playing||document.hidden)return;
 cancel();clear();
 display();playing=true;panel();report(true);origin=time;epoch=performance.now();
 raf=requestAnimationFrame(frame);
}
function replay(){seek(0);play()}
function toggle(){if(playing)pause();else play()}
function reset(){
 cancelAnimationFrame(queued);queued=0;clear();display();describe();
}
function schedule(){
 if(queued)return;
 queued=requestAnimationFrame(()=>{queued=0;display();describe()});
}
function properPoint(fraction,v){
 if(fraction<=0)return v.ignition;
 if(fraction>=1)return v.arrival;
 let a=v.ignition,b=v.arrival;
 for(let j=0;j<55;j++){const m=(a+b)/2;if(v.timeAt(m)<fraction)a=m;else b=m}
 return (a+b)/2;
}
$('inputs').addEventListener('input',e=>{
 if(playing)return;
 const x=+e.target.value;mark=false;
 switch(e.target.id){
   case 'beta':experiments.beta=x;break;
   case 'phase':testTime=x+meet;break;
   case 'turn':testTime=x;break;
   case 'accel':{
     const u=model().timeAt(viewTime());experiments.g=x;
     testTime=properPoint(u,model());break;
   }
   case 'progress':testTime=properPoint(x/100,model());break;
   case 'orbitPhase':testTime=x;break;
   default:return;
 }
 schedule();
});
$('inputs').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||playing)return;
 mark=false;
 if(b.dataset.key==='readout'){angles=b.dataset.v==='angles'}
 else if(b.dataset.key){experiments[b.dataset.key]=b.dataset.v}
 else return;
 schedule();
});
function expand(on){
 expanded=on;
 $('studio').classList.toggle('expanded',on);
 document.documentElement.classList.toggle('cinema-view',on);
 $('enlarge').setAttribute('aria-pressed',String(on));
 const label=on?'Return to sandbox':'Enlarge film';
 $('enlarge').setAttribute('aria-label',label);
 $('enlarge').title=label;
}
$('enlarge').onclick=()=>{if(expanded)pause();expand(!expanded)};
$('replay').onclick=()=>{replay();$('toggle').focus({preventScroll:true})};
$('toggle').onclick=toggle;if(!embedded)root.onclick=toggle;$('reset').onclick=reset;
$('seek').oninput=e=>seek(+e.target.value);
$('back').onclick=()=>seek(time-1/30);$('forward').onclick=()=>seek(time+1/30);
for(const b of $('markers').children)b.onclick=()=>seek(+b.dataset.time);
$('guide').onclick=()=>{pause();$('notes').showModal()};
$('closeGuide').onclick=()=>$('notes').close();
$('dataDownload').onclick=()=>{
 const ogle=[];
 for(let i=0;i<Milky.xyz.length;i+=4)ogle.push(Array.from(Milky.xyz.subarray(i,i+4)));
 const data={
   frame:'Sun-centred, light years. +X towards SGR 1806−20, +Y along increasing Galactic longitude, +Z towards Galactic north in the tangent plane.',
   target:{distance_ly:Target[0],l_deg:Target[1],b_deg:Target[2]},
   navigator:{
     notice:'Contains information from the SIMBAD database, operated at CDS, Strasbourg, France, which is made available under the ODbL.',
     licence:'https://opendatacommons.org/licenses/odbl/1-0/',
     source:'https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/STAR-DATA.md',
     changes:'Rotated Galactic longitude, latitude and distance into XYZ. Omitted designations.',
     columns:['X_ly','Y_ly','Z_ly','magnitude','B-V'],rows:Galaxy.slice(0,9715)
   },
   ogle:{
     credit:'OGLE, University of Warsaw. Iwanek et al. (2023), Table 1.',
     source:'https://doi.org/10.5281/zenodo.7472598',licence:'https://creativecommons.org/licenses/by/4.0/',
     changes:'Selected positive distance estimates with positive formal uncertainty below 15%. Rotated into XYZ and retained mean I magnitude.',
     columns:['X_ly','Y_ly','Z_ly','I'],rows:ogle
   }
 };
 const a=document.createElement('a');a.download='SRKit-sky.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
for(const el of [$('studio'),$('notes')])el.addEventListener('click',e=>e.stopPropagation());
window.addEventListener('keydown',e=>{
 if(embedded){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.metaKey||e.ctrlKey||e.altKey){e.stopPropagation();return}
 if($('notes').open){e.stopPropagation();return}
 if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation();
   if(expanded)expand(false);else if(!playing)reset();
   return;
 }
 if(e.target.matches('input,a')||(e.target.matches('button')&&!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))){
   e.stopPropagation();
   if(e.target.id==='seek'&&['ArrowRight','ArrowLeft'].includes(e.key)){
     e.preventDefault();seek(time+(e.key==='ArrowRight'?1:-1)/30);
   }else if(e.key===' '&&e.target.type==='range'){e.preventDefault();toggle()}
   return;
 }
 const commands={' ':toggle,Enter:toggle,ArrowRight:()=>seek(time+1/30),ArrowLeft:()=>seek(time-1/30),Home:()=>seek(0),End:()=>seek(end)};
 if(commands[e.key]){e.preventDefault();e.stopPropagation();commands[e.key]()}else e.stopPropagation()
},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
if(embedded){
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='physics-intro-command')return;
  if(e.data.action==='play')play();
  else if(e.data.action==='pause')pause();
  else if(e.data.action==='replay')replay();
 });
 window.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation()},true);
}else motion.addEventListener('change',e=>{if(e.matches)pause()});
seek(time);ready=true;report(true);
if(!embedded&&timeParam===null&&query.get('motion')!=='off'&&!motion.matches)play();
})();
