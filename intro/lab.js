// Offline controls for the native TeXCast time track. No video decoding here.
(()=>{
'use strict';
const $=id=>document.getElementById(id),root=$('deck'),D=TeXCast.deck;
const end=JSON.parse($('magnetar').dataset.tweens)[0].tracks.time.keys.at(-1).value;
// `?bare` is the scene alone, for a page that shows it small and has buttons of its own.
const bare=new URLSearchParams(location.search).has('bare');
if(bare){document.documentElement.classList.add('bare');Milky.size(2)}
$('stage').prepend(root);root.setAttribute('role','button');root.setAttribute('aria-describedby','description');root.tabIndex=0;
const last=end+86400; // a link goes at most a day of screen time into the orbit
const {tick,meet}=View.comparison,yr=SRKit.units.YEAR,fmt=(v,d=2)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const kind=t=>t<=10.75?'clocks':t<16.5?'turn':t<View.arrival?'trip':'lens';
const title={clocks:'Two frames',turn:'Around the ship',trip:'Acceleration and braking',lens:'With gravity'};
const timeParam=new URLSearchParams(location.search).get('t');
let time=clamp(timeParam!==null&&isFinite(+timeParam)?+timeParam:location.hash==='#magnetar.2'?end:0,0,last);
let playing=false,shown=0,experiments={},testTime=null,raf=0,origin=0,epoch=0,mark=false,queued=0;
let tracked='',expanded=false,angles=false;
const edited=()=>Object.keys(experiments).length>0||testTime!==null||mark||angles;
const model=()=>View.variant(experiments.beta,experiments.g);
const viewTime=()=>testTime??time;
function formatRate(rate){
 if(rate>=yr*.2)return fmt(rate/yr)+' yr';
 if(rate>=86400)return fmt(rate/86400,1)+' days';
 if(rate>=7200)return fmt(rate/3600,1)+' h';
 if(rate>=90)return fmt(rate/60,1)+' min';
 return fmt(rate,1)+' s';
}
// OGLE-BLG-LPV-221456, a measured star far down the flight: 7,416 +- 387 pc from the Sun
// (Iwanek et al. 2023). Its place in light-years on the flight axes. It marks a direction only.
// Evaluate the two angles from the same camera as the main image, then
// invert b = r_min / sqrt(1-2M/r_min) on the outer Schwarzschild branch.
const mira=[24073.63516205237,-1988.686795123877,-1246.1148528002716];
function annotate(svg){
 const o=Optical.pose(viewTime(),experiments),D=o.r/9.4607304725808e12;
 const x=mira[0]-Target[0]+o.cq*D,y=mira[1]-o.sq*D,z=mira[2];
 const r=Math.hypot(x,y,z),m=Optical.map(o,[x/r,-z/r,y/r]);
 if(!m.behind||!m.secondary||m.secondary[2]<=0)throw Error('Rear example outside selected geometry');
 const [a,b,front]=m.secondary,angle=u=>fmt(Math.acos(clamp(u,-1,1))*180/Math.PI)+'°';
 const source=angle(m.front),image=angle(front);
 const M=1.4*1.3271244e20/(299792458**2*1000),impact=r=>r/Math.sqrt(1-2*M/r);
 const ray=impact(o.r)*Math.sin(m.other);
 let lo=12,hi=o.r;
 for(let k=0;k<50;k++){
   const mid=(lo+hi)/2;
   if(impact(mid)<ray)lo=mid;else hi=mid;
 }
 tracked='OGLE-BLG-LPV-221456 lies '+source+' off axis. Its second image arrives at '+image+'. The ray passes '+fmt(lo-12)+' km above the model surface in radial coordinates.';
 const leader='M'+(a-8)+' '+b+' L743 407 H523';
 svg.insertAdjacentHTML('beforeend','<g id="picked" fill="none" stroke-linejoin="round" stroke-linecap="round">'+
   '<g stroke="#081321" stroke-width="5"><path d="'+leader+'"/><circle cx="'+a+'" cy="'+b+'" r="8"/></g>'+
   '<g stroke="#99fbff" stroke-width="2"><path d="'+leader+'"/><circle cx="'+a+'" cy="'+b+'" r="8"/><circle cx="'+a+'" cy="'+b+'" r="1.6" fill="#99fbff"/></g>'+
   '<text x="522" y="392" fill="#bbfdff" stroke="#081321" stroke-width="6" paint-order="stroke" font-size="31" font-family="Georgia,serif">'+source+' → '+image+'</text></g>');
}
function display(){
 root.querySelector('#picked')?.remove();
 D.setUser(0,{lightclock:{time:viewTime(),...experiments}});
 if(mark)annotate(root.querySelector('[data-component="lightclock"] svg'));
}
// The slider covers only the recorded camera move. TeXCast time and the
// clock worldlines continue together when the camera settles at the end.
const filmTime=()=>Math.min(time,end);
const playLabel=()=>playing?'Pause':time===end?'Go into orbit':time>0?'Resume':'Play film';
const clockKeys=['home','blue','violet','earthSeen','source'];
const yearText=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function readClocks(){
 const readings=View.clocks(time);
 for(const key of clockKeys){
   const seconds=readings[key],label=yearText.format(seconds/yr);
   if($(key+'Years').textContent!==label)$(key+'Years').textContent=label;
   // Quantise before taking the remainder so 59.9999 never prints 60.00.
   // In the orbit a screen second is about a millisecond, so show those.
   const n=readings.orbit?1000:100;
   $(key+'Sec').textContent=((Math.floor(seconds*n)%(60*n))/n).toFixed(n>100?3:2).padStart(n>100?6:5,'0');
 }
}
function transport(){
 const tail=time>=end,txt=filmTime().toFixed(2)+' s';
 $('stamp').value=tail&&playing?'Live':txt;
 $('seek').value=filmTime();$('seek').setAttribute('aria-valuetext',txt+' of '+end+' seconds');
 $('toggle').textContent=playLabel();
 root.setAttribute('aria-label',playing?'Pause to explore':tail?'Continue the orbit':'Play the original film from '+txt);
 $('back').disabled=time<=0;$('forward').hidden=$('forward').disabled=tail;
 $('replay').hidden=!tail;
 $('chapter').textContent=time>end?'In orbit':title[kind(time)];
 for(const b of $('markers').children){if(Math.abs(+b.dataset.time-time)<.01)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')}
 if(tail)readClocks();
 else if(playing){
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
   h=field('distance','Distance from the centre',0,1,'any')+field('orbit','Azimuth',-180,180,'any')+
   choices('images','Star images',[['all','All'],['primary','Direct'],['rear','Behind']])+
   '<button type="button" id="sample">Trace a rear ray at 100 km</button>';
 }
 $('inputs').innerHTML=h;
}
function show(id,value,label){
 $(id).value=value;$(id+'Out').value=label;$(id).setAttribute('aria-valuetext',label);
}
const row=(label,val,c='')=>'<div class="reading"><span>'+label+'</span><b class="'+c+'">'+val+'</b></div>';
// Log radius with finer steps near the star.
const near=62,far=Lens.maxKm,span=Math.log(far/near);
const radius=x=>clamp(near*Math.exp(span*(1-x)**2),near,far);
const slide=r=>1-Math.sqrt(clamp(Math.log(r/near)/span,0,1));
function describe(){
 const v=model(),k=kind(time),local=viewTime(),w=v.clocks(local),{P}=v;
 let info='',hint='';
 $('reset').disabled=!edited();
 $('mode').textContent=edited()?'Sandbox · edited':'Paused · explore';
 $('toggle').textContent=playLabel();
 $('policy').textContent=(time>=end?'Running the clocks restores the paused instant.':'Resume restores the paused instant.')+' Seeking clears edits.';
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
     hint='Compare equal local intervals. Negative readings precede alignment. The film counts completed crossings from zero. The sky behind both ships is the one Blue sees.';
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
     const x=mira[0]-w.F.x,y=mira[1],z=mira[2],r=Math.hypot(x,y,z);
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
   const o=Optical.pose(local,experiments);
   show('distance',slide(o.r),o.r>1e6?fmt(o.r/far,3)+' au':fmt(o.r,1)+' km');
   const turn=((o.orbit+180)%360+360)%360-180;show('orbit',turn,fmt(turn,1)+'°');
   const count=Milky.last.rear;
   info=row('Angular radius',fmt(o.edge*180/Math.PI,3)+'°')+row('Stars from behind',fmt(count,0),'blue');
   hint=mark?tracked:'Cyan marks secondary images from behind the camera. '+(w.orbit&&!edited()?'At this point of its orbit Blue moves at '+fmt(w.orbit.beta,3)+' c.':'Move either slider to look from rest at another place. The ship is not to scale.');
 }
 $('facts').innerHTML=info;$('hint').textContent=hint;
}
function cancel(){cancelAnimationFrame(raf);cancelAnimationFrame(queued);queued=0;raf=0}
function clear(){experiments={};testTime=null;mark=false;angles=false}
function panel(){
 const tail=time>=end;
 $('liveTools').hidden=playing;$('playingTools').hidden=!playing||tail;$('policy').hidden=playing;
 $('arrival').hidden=!tail;$('arrivalNote').hidden=!playing;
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
 panel();
}
function seek(t){
 cancel();playing=false;clear();time=clamp(t,0,last);
 display();panel();
}
function frame(now){
 if(!playing)return;
 // Stay on the 30 Hz time grid anchored to the paused instant. If a device
 // misses a frame, use the next real timestamp without changing clock rates.
 const dt=Math.max(0,(now-epoch)/1000);
 const next=origin+Math.floor(dt*30+.00001)/30;
 if(next>time){
   const settled=time>=end;
   time=next;display();shown++;
   if(settled)readClocks();
   else if(time>=end)panel();
   else transport();
 }
 raf=requestAnimationFrame(frame);
}
function play(){
 cancel();clear();
 display();playing=true;panel();origin=time;epoch=performance.now();
 raf=requestAnimationFrame(frame);
}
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
   case 'distance':experiments.radius=radius(x);break;
   case 'orbit':experiments.orbit=x;break;
   default:return;
 }
 schedule();
});
$('inputs').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||playing)return;
 mark=false;
 if(b.id==='sample'){
  testTime=Math.max(end,time);experiments={radius:100,orbit:105,images:'all'};mark=true;
 }else if(b.dataset.key==='readout'){angles=b.dataset.v==='angles'}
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
$('replay').onclick=()=>{time=0;play();$('toggle').focus({preventScroll:true})};
$('toggle').onclick=toggle;root.onclick=toggle;$('reset').onclick=reset;
$('seek').oninput=e=>seek(+e.target.value);
$('back').onclick=()=>seek(filmTime()-1/30);$('forward').onclick=()=>seek(filmTime()+1/30);
for(const b of $('markers').children)b.onclick=()=>seek(+b.dataset.time);
$('guide').onclick=()=>{pause();$('notes').showModal()};
$('closeGuide').onclick=()=>$('notes').close();
$('dataDownload').onclick=()=>{
 const x=viewTime()>=Optical.start?Target[0]:model().clocks(viewTime()).F.x,here=Galactic.stars(x),rows=[];
 for(let i=0;i<here.n;i++){const q=here.data.subarray(7*i,7*i+7);rows.push([...q.subarray(0,3),q[3],q[4],Math.round(q[5]),q[6]].map(v=>+v.toPrecision(8)))}
 const data={
   frame:'Sun-centred, light years. +X towards SGR 1806−20, +Y along increasing Galactic longitude, +Z towards Galactic north in the tangent plane.',
   target:{distance_ly:Target[0],l_deg:Target[1],b_deg:Target[2]},
   measured:{
     notice:'Contains information from the SIMBAD database, operated at CDS, Strasbourg, France, which is made available under the ODbL.',
     licence:'https://opendatacommons.org/licenses/odbl/1-0/',
     source:'https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/STAR-DATA.md',
     changes:'Rotated Galactic longitude, latitude and distance into XYZ. Omitted designations.',
     columns:['X_ly','Y_ly','Z_ly','magnitude','B-V'],rows:Galaxy
   },
   map:{
     notice:'The stars drawn at this point of the flight. Rows with index -1 come from the model in map.js, and the others are measured stars, by their row above. Measured rows are derived from the same database, under the same licence.',
     licence:'https://opendatacommons.org/licenses/odbl/1-0/',
     observer_X_ly:x,limit_H:here.H,
     columns:['X_ly','Y_ly','Z_ly','M_H','A_V','temperature_K','index'],rows
   }
 };
 const a=document.createElement('a');a.download='SRKit-sky.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
for(const el of [$('studio'),$('notes')])el.addEventListener('click',e=>e.stopPropagation());
window.addEventListener('keydown',e=>{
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
     e.preventDefault();seek(filmTime()+(e.key==='ArrowRight'?1:-1)/30);
   }else if(e.key===' '&&e.target.type==='range'){e.preventDefault();toggle()}
   return;
 }
 const commands={' ':toggle,Enter:toggle,ArrowRight:()=>seek(filmTime()+1/30),ArrowLeft:()=>seek(filmTime()-1/30),Home:()=>seek(0),End:()=>seek(end)};
 if(commands[e.key]){e.preventDefault();e.stopPropagation();commands[e.key]()}else e.stopPropagation()
},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)pause()});
seek(time);
// Alone and large, the scene takes the finest sky that this computer draws in 24 ms at peak speed, the busiest
// part. Four frames are drawn before anyone sees it, since the first ones are always slow.
if(bare&&innerWidth>=700){
 const start=time;
 for(const k of [1,4/3,2]){
  Milky.size(k);if(k===2)break;
  let best=Infinity;
  for(const t of [23,23.03,23.07,23.1]){const from=performance.now();seek(t);best=Math.min(best,performance.now()-from)}
  if(best<=24)break;
 }
 seek(start);
}
// Shown on a page of the same site, the scene does what that page's buttons say.
if(bare)globalThis.LiveScene={play,pause,seek,end,arrival:View.arrival,revolution:View.live.revolutionSeconds,
 get time(){return time},get playing(){return playing},get frames(){return shown}};
})();
