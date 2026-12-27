/* SRKit intro • a single continuous, deterministic TeXCast SVG component.
   The component's svg and mount share precisely the same function.
   Physics constants are generated and validated against SRKit by check.mjs.
   Code MIT, text CC BY 4.0. No external artwork/music/assets. */
(function(){
'use strict';
const P=globalThis.SRKitIntroPhysics;
if(!P)throw Error('Missing checked SRKit physics constants');
const W=1280,H=720, C={bg:'#08090b',ink:'#f3ede2',muted:'#9aa6b8',grid:'#343e50',light:'#ffb547',ship:'#5ad2ff',home:'#6ee68c',  inv:'#b48cff'};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)}, mix=(a,b,u)=>a+(b-a)*u;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const f=x=>Number(x).toFixed(3);
let shapes=[];
const put=s=>shapes.push(s);
const group=(body,a=1,transform='')=>{if(a<=0)return;put(`<g opacity="${f(clamp(a))}"${transform?' transform="'+transform+'"':''}>`);body();put('</g>')};
function line(x1,y1,x2,y2,stroke=C.grid,width=2,dash=''){put(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`)}
function poly(points,stroke=C.ink,width=2,fill='none'){put(`<path d="M${points.map(p=>p.map(f).join(' ')).join(' L')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`)}
function circle(x,y,r,fill=C.ink,stroke='none',w=2){put(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`)}
function rect(x,y,w,h,stroke=C.grid,fill='none',r=8,sw=2){put(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`)}
function text(x,y,s,size=32,color=C.ink,anchor='start',family='Latin Modern Sans, DejaVu Sans, sans-serif',weight=400){put(`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`)}
function arrow(x1,y1,x2,y2,color=C.muted,width=3){line(x1,y1,x2,y2,color,width);const a=Math.atan2(y2-y1,x2-x1),r=12;poly([[x2-r*Math.cos(a-.45),y2-r*Math.sin(a-.45)],[x2,y2],[x2-r*Math.cos(a+.45),y2-r*Math.sin(a+.45)]],color,width)}
function title(k,sub=''){text(640,76,k,42,C.ink,'middle','Latin Modern Roman, Georgia, serif');if(sub)text(640,112,sub,22,C.muted,'middle')}
const caption=(s)=>text(640,665,s,25,C.ink,'middle');
const rail=(x1,x2,y,a=1)=>group(()=>{line(x1,y,x2,y,C.grid,3);line(x1,y+14,x2,y+14,C.grid,2);for(let x=x1;x<=x2;x+=42)line(x,y-4,x-10,y+18,C.grid,1)},a);
function photon(x,y,r=6){circle(x,y,r*2,'#6a4920');circle(x,y,r,C.light);circle(x,y,r*.42,'#fff2bc')}
function clock(x,y,half,phase,scale=1,{label='',color=C.ship}={}){
  const z=((phase%1)+1)%1, loc=z<.5?2*z:2*(1-z);
  const yy=y+half*scale-2*half*scale*loc;
  rect(x-40*scale,y-half*scale-10*scale,80*scale,2*half*scale+20*scale,color,'none',8*scale,1.5);
  line(x-28*scale,y-half*scale,x+28*scale,y-half*scale,C.ink,4*scale);
  line(x-28*scale,y+half*scale,x+28*scale,y+half*scale,C.ink,4*scale);
  line(x,y-half*scale,x,y+half*scale,C.light,1.2*scale,'5 6');
  photon(x,yy,5*scale);
  if(label)text(x,y+half*scale+36*scale,label,22*scale,color,'middle');
}
const train=[[-320,-94],[-270,-120],[215,-120],[302,-88],[320,-48],[320,92],[-320,92],[-320,-94]];
const craft=[[-250,-45],[-160,-78],[62,-72],[218,-27],[290,0],[218,27],[-250,45],[-250,-45]];
function hull(cx,cy,u=0,scale=1){
  const q=train.map((p,i)=>[mix(p[0],craft[i][0],u),mix(p[1],craft[i][1],u)]);
  group(()=>{poly(q,C.ship,3,'#0c1c24');
    group(()=>{rect(-258,-80,135,90,C.ship,'#0a111a',8,2);rect(-84,-80,168,90,C.ship,'#0a111a',8,2);rect(123,-80,135,90,C.ship,'#0a111a',8,2);
      for(let x of [-220,-145,145,220])circle(x,105,25,C.bg,C.ship,3);
      line(-300,66,300,66,C.ship,2);text(0,55,'',20,C.ship,'middle');
    },1-u);
    group(()=>{poly([[-190,-25],[-270,-70],[-225,-16],[-190,-16]],C.ship,2,'#0c1c24');poly([[-190,25],[-270,70],[-225,16],[-190,16]],C.ship,2,'#0c1c24');rect(112,-22,78,44,C.ship,'#193544',18,2)},u);
  },1,`translate(${f(cx)} ${f(cy)}) scale(${f(scale)})`);
}
function oneClockFrame(cx,base,cycles,tint,moving){
  const half=100, phase=((cycles%1)+1)%1, dx=moving?P.beta*P.gamma*half:0, q=phase<.5?2*phase:2*(1-phase);
  // One complete round trip in the platform frame, x shift = v * gamma * vertical half-trip / c.
  const x0=cx-dx, endX=x0+2*dx, yTop=base-half/2,yBottom=base+half/2;
  line(x0-30,yBottom,x0+30,yBottom,C.grid,2,'4 5');line(endX-30,yBottom,endX+30,yBottom,C.grid,2,'4 5');
  poly([[x0,yBottom],[x0+dx,yTop],[endX,yBottom]],C.light,2);
  const xp=x0+phase*2*dx, yp=yBottom-q*half;
  line(xp-32,yTop,xp+32,yTop,tint,4);line(xp-32,yBottom,xp+32,yBottom,tint,4);
  photon(xp,yp);
  if(moving){arrow(cx-50,yBottom+46,cx+50,yBottom+46,C.ship,2);text(cx,yBottom+77,'0.6c',21,C.ship,'middle')}
}
function stable(t){
  title('A clock made of light','The same photon, returning to the same mirror.');
  rail(120,1160,485);
  const departure=ease((t-3.9)/1.0), cx=640+150*departure;
  hull(cx,342,0,1);
  clock(cx,313,73,t*.9,1,{color:C.light});
  group(()=>arrow(480,513,800,513,C.ship,3),departure);
  const ticks=Math.floor(t*.9);text(640,568,String(ticks).padStart(2,'0')+' return ticks',31,C.light,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');
  caption('Every return to the lower mirror is one tick.');
}
function passing(t){
  const u=clamp((t-5)/4.05), cycles=5*u, moving=cycles/P.gamma;
  title('Look from the platform','A steady pass at 0.6c, with identical light clocks.');
  line(640,170,640,574,C.grid,1);
  text(350,205,'Platform clock',29,C.home,'middle');text(930,205,'Train clock',29,C.ship,'middle');
  group(()=>{rect(755,237,350,270,C.ship,'#0b1721',22,1.5);line(785,481,1075,481,C.ship,1.5);circle(805,517,15,C.bg,C.ship,2);circle(1055,517,15,C.bg,C.ship,2)},.85);
  rect(175,237,350,270,C.home,'#0d1914',22,1.5);
  oneClockFrame(350,353,cycles,C.home,false);oneClockFrame(930,353,moving,C.ship,true);
  const n0=Math.min(5,Math.floor(cycles+1e-6)), n1=Math.min(4,Math.floor(moving+1e-6));
  text(350,562,n0+(n0===1?' tick':' ticks'),44,C.home,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');
  text(930,562,n1+(n1===1?' tick':' ticks'),44,C.ship,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');
  text(640,608,'γ = 1.25',24,C.inv,'middle','Latin Modern Roman, Georgia, serif');
  caption(u>=1?'Five ticks here. Four ticks aboard.':'Both rays travel at c; the moving clock takes a longer path.');
}
function morph(t){
  const u=ease((t-10.6)/3.1), reset=ease((t-13.65)/1.05);
  title('Carry the same clock',reset>.5?'New journey: ship and destination initially at rest.':'From a train to a spaceship.');
  rail(120,1160,485,1-u);
  group(()=>{line(155,475,1125,475,C.grid,2,'7 8');circle(155,475,7,C.home);circle(1125,475,7,C.ship);text(155,513,'Earth',21,C.home,'middle');text(1125,513,'Proxima',21,C.ship,'middle')},u);
  hull(640,340,u,1);
  clock(640,330,mix(73,35,u),mix(4+(t-10)*.65,0,reset),mix(1,.82,u),{color:C.light});
  group(()=>{text(640,570,'RESET BOTH JOURNEY CLOCKS',24,C.inv,'middle');text(640,610,'0.000 years aboard  ·  0.000 years endpoint time',25,C.ink,'middle')},reset);
  group(()=>caption('A visual match-cut, not a change of inertial frame.'),1-reset);
}
function at(tau){const half=P.shipYears/2,s=Math.min(tau,P.shipYears-tau),phi=P.a*s,x=(Math.cosh(phi)-1)/P.a,t=Math.sinh(phi)/P.a;return tau<=half?{tau,x,t,phi}:{tau,x:P.distance-x,t:P.homeYears-t,phi}}
function journey(t){
  const share=clamp((t-15)/7), s=at(P.shipYears*share), cx=mix(156,1124,s.x/P.distance), mid=640, phase=share<.5?'1g acceleration':'1g braking';
  title('To Proxima, at 1g','Flat spacetime  ·  ideal stationary endpoints  ·  4.2465 light-years');
  text(258,205,'Endpoint-frame time',26,C.home,'middle');text(258,264,s.t.toFixed(3),61,C.home,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');text(258,296,'years',23,C.muted,'middle');
  text(1022,205,'Ship proper time',26,C.ship,'middle');text(1022,264,s.tau.toFixed(3),61,C.ship,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');text(1022,296,'years',23,C.muted,'middle');
  clock(640,217,42,s.tau/P.shipYears*7,.85,{color:C.light});
  text(640,302,'onboard light clock',20,C.light,'middle');
  line(156,475,1124,475,C.grid,3);line(156,475,cx,475,C.ship,3);line(mid,451,mid,498,C.muted,2,'4 4');
  circle(156,475,8,C.home);circle(1124,475,8,C.ship);circle(cx,475,4,C.light);
  text(156,520,'Earth',22,C.home,'middle');text(mid,520,'Turn at half distance',21,C.muted,'middle');text(1124,520,'Proxima',22,C.ship,'middle');
  text(640,565,`${(s.x).toFixed(3)} / ${P.distance.toFixed(4)} ly   ·   ${Math.tanh(s.phi).toFixed(3)}c`,26,C.ink,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');
  const rot=ease((share-.47)/.06)*180;
  group(()=>hull(0,0,1,.22),1,`translate(${f(cx)} 426) rotate(${f(rot)})`);
  if(share>.015&&share<.985){
    const dir=share<.5?1:-1;
    const ax=clamp(cx+dir*90,102,1178);
    arrow(clamp(cx+dir*65,102,1178),426,ax,426,C.light,2.5);
  }
  text(640,616,phase+(Math.abs(share-.5)<.025?'  ·  reverse thrust':''),28,C.light,'middle');
  caption('Constant proper acceleration in magnitude; reverse it halfway.');
}
function arrive(t){
  const u=ease((t-22)/.7), word=ease((t-22.7)/.8);
  // Transition the last scientific panel into a sparse end card, with elapsed years retained.
  group(()=>journey(22),1-u);
  group(()=>{text(640,84,'Arrival at rest',32,C.muted,'middle');
    text(370,180,'Endpoint-frame time',25,C.home,'middle');text(370,242,P.homeYears.toFixed(3)+' yr',60,C.home,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');
    text(910,180,'Ship proper time',25,C.ship,'middle');text(910,242,P.shipYears.toFixed(3)+' yr',60,C.ship,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace');
    line(224,285,1056,285,C.grid,1.5);
    group(()=>{hull(365,430,1,.55);clock(365,430,27,0,.7,{color:C.light});text(810,462,'SRKit',100,C.ink,'middle','Latin Modern Roman, Georgia, serif');text(810,518,'github.com/TonyXTYan/SRKit',28,C.muted,'middle','Latin Modern Mono, DejaVu Sans Mono, monospace')},word);
    text(640,640,'One journey. Two elapsed times.',32,C.ink,'middle');
  },u);
}
function svg(params,box={width:160,height:90}){
  const t=clamp(Number(params.time)||0,0,25);shapes=[];
  const blend=(edge,left,right)=>{const u=ease((t-edge+.18)/.36);group(()=>left(t),1-u);group(()=>right(t),u)};
  if(t<4.82)stable(t);else if(t<5.18)blend(5,stable,passing);else if(t<9.82)passing(t);else if(t<10.18)blend(10,passing,morph);else if(t<14.82)morph(t);else if(t<15.18)blend(15,morph,journey);else if(t<22)journey(t);else arrive(t);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}mm" height="${box.height}mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="SRKit: a light clock from train to spaceship, then two elapsed times at Proxima"><rect width="${W}" height="${H}" fill="${C.bg}"/>${shapes.join('')}</svg>`;
}
const component={svg,mount(el,params,box){const update=p=>{el.innerHTML=svg(p,box);const s=el.querySelector('svg');s.style.cssText='display:block;width:100%;height:100%'};update(params);return {update,destroy(){el.replaceChildren()}}}};
globalThis.TeXCast.component('srkit-intro',component);
})();
