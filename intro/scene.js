/* SRKit intro • a single continuous, deterministic TeXCast SVG component.
   The component's svg and mount share precisely the same function.
   Physics constants are generated and validated against SRKit by check.mjs.
   Code MIT, text CC BY 4.0. Catalogue credit and data terms in GALAXY.md. */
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
function text(x,y,s,size=32,color=C.ink,anchor='start',family='Latin Modern Sans, DejaVu Sans, sans-serif',weight=400,width=0){put(`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}"${width?` textLength="${width}" lengthAdjust="spacingAndGlyphs"`:''}>${esc(s)}</text>`)}
const {sin,cos,PI}=Math, {home:G,ship:B,light:A,ink:I}=C;
const label=(x,y,s,size=36,c=I)=>text(x,y,s,size,c,'middle','Latin Modern Roman, serif');
const path=(d,c,w=2,fill='none',dash='')=>put(`<path d="${d}" ${dash?'stroke-dasharray="'+dash+'"':''} stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round"/>`);
const at=(x,y,s=1,r=0)=>`translate(${x} ${y}) scale(${s}) rotate(${r})`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const tri=p=>Math.abs((p+100)%2-1)*120-60;

const {tick,meet:begin}=View.comparison,scale=.70;

function svg(params,box={width:160,height:90},paint=null){
  shapes=[];
  const View=globalThis.View.variant(params.beta,params.g),{P,g}=View;
  const gamma=P.gamma,slow=tick*gamma,speed=P.beta*120/tick;
  const betaText=P.beta.toFixed(2)+' c';
  const now=Math.max(0,+params.time||0),t=Math.min(34,now),e=(a,b)=>ease((t-a)/(b-a));
  const m=1,travel=speed*(t-begin);
  const Ck=View.clocks(now),{u,F}=Ck,year=SRKit.units.YEAR;
  // A frame integrates one shutter interval. Keep true unwrapped phases,
  // replacing an unresolvable moving photon by its luminous path.
  const shutter=1/30,lo=View.clocks(now-shutter/2),hi=View.clocks(now+shutter/2);
  const span=key=>(hi[key]-lo[key])/tick;
  const reveal=e(10.9,13.25),settle=e(13.5,16.55);
  const z=scale+(.78-scale)*reveal+.27*settle-.13*e(26,28.4);
  const X=360-90*reveal+370*e(13.55,16.5)-322*e(26,28.4);
  const Y=104+178*reveal+85*settle+33*e(26,28)-58*e(26,28.4);
  const p=Ck.blue/tick;

  // Forward ray from a stationary target. Sky colours are an illustrative
  // warm to white to blue ramp, keyed to the observed frequency ratio.
  const forward=SRKit.optics.aberrate([F.phi,0,0],[1,0,0]).D;
  const signedG=u<=0||u>=1?0:u<.5?1:-1;
  // The exhaust points against the thrust. Its length, width and glow are exaggerated.
  const turned=u>=.5&&u<1,live=Ck.orbit,burning=live?.phase==='insertion';
  const fire=signedG?ease((t-(turned?23.5:16.5))/.35)*(1-e(31.25,31.5)):burning&&params.radius==null&&params.orbit==null?
    ease((now-View.film-View.live.turnSeconds)/.35)*(1-ease((now-View.film-View.live.end+.25)/.25)):0;
  const tint=(rgb,to,q)=>'rgb('+rgb.map((c,i)=>Math.round(mix(c,to[i],clamp(q)))).join(',')+')';
  const shift=(warm,cool)=>forward<2?tint(warm,[247,242,235],forward-1):tint([247,242,235],cool,(forward-2)/2.6);
  const hue=shift([255,116,85],[73,160,255]),shine=shift([255,206,145],[210,248,255]);
  put(`<defs>
    <linearGradient id="shade" x2="0%" y2="100%">
    <stop stop-color="#08090b"/><stop offset=".66" stop-color="#08090b" stop-opacity=".86"/><stop offset="1" stop-color="#08090b" stop-opacity="0"/></linearGradient>
    <linearGradient id="skin" x2="0%" y2="100%"><stop stop-color="#27607a"/><stop offset=".3" stop-color="#194259"/><stop offset="1" stop-color="#164055"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#ffd367" stop-opacity=".7"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
    <radialGradient id="dim"><stop stop-color="#08090b" stop-opacity=".85"/><stop offset=".55" stop-color="#08090b" stop-opacity=".7"/><stop offset="1" stop-color="#08090b" stop-opacity="0"/></radialGradient>
    <radialGradient id="sun"><stop stop-color="${shine}"/><stop offset=".29" stop-color="${hue}"/><stop offset=".32" stop-color="${hue}" stop-opacity=".35"/><stop offset="1" stop-color="${hue}" stop-opacity="0"/></radialGradient>
  </defs>`);
  const enter=e(17.3,19.2),leave=e(26,28.4),inside=enter-leave;
  const orbit=.43*reveal+.57*e(16.8,18.6),away=e(26,28.4);
  const perspective=e(10.9,12.85);
  const yaw=PI/2*orbit-.78*away;
  const pitch=-.15*reveal*(1-e(13.6,16.6))+.21*sin(PI*away);
  const roll=.10*sin(PI*orbit)-.035*sin(PI*away);
  // After the first reveal the angular scale stays fixed to the arrival. The camera
  // moves and turns but doesn't zoom, so only speed changes the size of the sky.
  const focal=3000-2298*reveal;
  const distance=mix(focal/z,48,inside);
  // The launch is seen from outside. Then the camera banks into the cockpit.
  const bank=1.39*(e(16.8,18.6)-e(26,28.4));
  function basis(a,vertical,lateral){
    const b=vertical*cos(bank)-lateral*sin(bank),c=vertical*sin(bank)+lateral*cos(bank);
    const l=a*cos(yaw)-c*sin(yaw),w=a*sin(yaw)+c*cos(yaw);
    const h=b*cos(pitch)+w*sin(pitch);
    return [l*cos(roll)-h*sin(roll),h*cos(roll)+l*sin(roll),w*cos(pitch)-b*sin(pitch)];
  }
  const optics=Optical.pose(now,params),local=Optical.model(optics),stereo=e(26.7,28.4);
  function project(point){
    if(optics.probe)return local.project(point);
    const [a,b,c]=basis(point[0],point[1],point[2]+64*(1-shell)),d=distance+c,k=focal/Math.max(14,mix(d,(d+Math.hypot(a,b,d))/2,stereo));
    return [X+k*a,Y+k*b];
  }
  const wide=reveal;
  const ray=(point)=>{
    const [a,b,c]=basis(...point),depth=c+wide*(1-c)/2;
    return depth>.0001?[X+focal*a/depth,Y+focal*b/depth]:null;
  };
  const star=ray([1,0,0]);
  const divider=360+365*e(10.75,12.35);
  const passingX=589,passingY=divider+104+230*scale,lowerFocus=3000;
  const passWorld=speed*Ck.source*gamma;
  // One sky fills the frame, behind both panes of the opening too: the one that the camera
  // sees, which stays with Blue. Violet's own view would be aberrated against it.
  let bg='<rect width="1280" height="720" fill="#08090b"/>';
  if(paint!==false){
    const shown=e(10.9,14.6);
    const view={state:F,cam:{cx:X,cy:Y,lens:focal,wide,R:basis(1,0,0),U:basis(0,1,0),V:basis(0,0,1)},optics,amount:.42+.58*shown,edge:shown};
    const data=paint?.cached?null:Milky.render(view);
    if(paint){paint(data);bg=''}
    else bg='<image width="1280" height="720" href="'+Milky.png()+'"/>';
  }
  if(star&&star[0]>-380&&star[0]<1660){
    const [sx,sy]=optics.probe?[optics.sx,optics.sy]:star;
    const spin=2*PI*((Ck.home-View.epoch-P.homeYears*year-F.remaining*year-3.85)/7.7703);
    group(()=>{
      circle(sx,sy,30,'url(#sun)');
      circle(sx,sy,10,'#cbeefe',shine,1.8);
    },1-ease(optics.radius/12));
    if(optics.probe)put(Optical.surface(optics,spin));
  }
  // One local optical axis. Discs lie in the XZ plane, with the light
  // bouncing between the centres of their inward faces.
  function instrument(phase,color,map,radiusScale,exposure=0){
    const y=tri(phase),beam=ease((exposure-.12)/1.2);
    const stroke=(pts,c,w,fill)=>poly(pts.map(map),c,w,fill);
    const rim=(h,r)=>repeat(41,j=>[r*cos(j*PI/20),h,r*sin(j*PI/20)]);
    const leg=(x,z)=>stroke([[x,-66,z],[x,66,z]],color,1.7);
    group(()=>{leg(-39,0);leg(39,0);leg(0,39)},.48);
    for(const h of [-60,60]){
      const d=Math.sign(h);
      stroke(rim(h+d*9,36),color,2,'#0b202c');
      group(()=>stroke([[-36,h+d*4.5,0],[36,h+d*4.5,0]],color,5*radiusScale),1-perspective);
      group(()=>repeat(20,j=>{
        const a=j*PI/10;
        stroke([[36*cos(a),h+d*9,36*sin(a)],[36*cos(a),h,36*sin(a)]],color,1.25);
      }),perspective);
      stroke(rim(h,36),color,2.4,'#144153');
      stroke(rim(h,29),'#cff8ff',1.8,'#92b3be');
      group(()=>stroke(rim(h,32),A,4,A),mix(Math.pow(clamp(1-Math.abs(y-h)/22),3),.56,beam));
    }
    const axis=repeat(25,j=>map([0,-60+5*j,0]));
    path('M'+axis.map(p=>p.map(f).join(' ')).join(' L'),'#c69544',1.8,'none','4 6');
    const pos=map([0,y,0]);
    group(()=>{
      for(const [w,a] of [[29,.08],[16,.18],[8,.8],[3,.95]])
        group(()=>poly(axis,w===3?'#fff9cf':A,w*radiusScale),a);
    },beam);
    group(()=>{

    circle(...pos,17*radiusScale,'url(#glow)');
    circle(...pos,7.1*radiusScale,A);
    circle(...pos,4.1*radiusScale,'#fffde1');
    },1-beam);
  }
  const shell=1,open=e(17.3,19.1)-e(26,28.3);
  const rail=(pts,c,w,fill)=>poly(pts.map(project),c,w,fill);
  // Parallel tracking rigs. Positions on each camera’s simultaneous slice.
  // The lower camera moves along +X and follows the parallel lane.
  // The violet ship coasts through launch. The change of drawing scale
  // preserves coincidence and ordering as the film goes from seconds to years.
  const {lead}=View,gap=Ck.gap;
  const unit=120/tick*SRKit.units.YEAR; // drawing units per light-year
  const gapBlue=gap/(Math.cosh(F.phi)*(1-P.beta*F.v));
  const rel=(P.beta-F.v)/(1-P.beta*F.v);
  const split=1-e(10.8,12.35);
  const blue=[0,0,0],vio=[passWorld,230,0],luna=[-304,51,340],earth=[-487,0,750];
  const lowerDistance=lowerFocus/scale;
  // Each view advances by one second of its own coordinate time per second.
  // In Violet coordinates each Earth-fixed marker has x' = x/gamma − v t'.
  const lower=point=>{
    const [a,b,c]=point,k=lowerFocus/(lowerDistance+c);
    return [passingX+(point===vio?0:a/gamma-passWorld)*k,passingY+(b-vio[1])*k,k];
  };
  const upper=point=>{
    const [a,b,c]=basis(...point),k=focal/Math.max(10,distance+c);
    return [X+k*a,Y+k*b,k];
  };
  function grid(cam,dy){
    group(()=>{
      for(let j=-14;j<=16;j++){
        const [a]=cam([j*120,0,240]);
        line(a,dy+14,a,dy+346,'#324960',1);
      }
      for(let j=1;j<=5;j++)line(0,dy+60*j,1280,dy+60*j,'#324960',1);
    },.38);
    for(let j=-10;j<13;j++)for(const [h,depth] of [[18,450],[342,-180]]){
      const [a]=cam([j*215,0,depth]);
      line(a,h+dy-6,a,h+dy+6,'#86b0c3',1.5);
      circle(a,h+dy,3.2,'#d0e4ef');
      line(a-8,h+dy,a+8,h+dy,'#86b0c3',1.5);
    }
  }
  if(divider<720)put(`<clipPath id="upper"><rect width="1280" height="${divider}"/></clipPath><g clip-path="url(#upper)">`);
  group(()=>grid(upper,0),1-e(10.6,11.35));
  // A single, distant Sun in the opening's world frame. In a body-centred
  // tangent plane the apparent terminator is the ellipse n dot light = 0.
  function phase(world,tracked){
    const unit=v=>v.map(c=>c/Math.hypot(...v));
    const dot=(a,b)=>a.reduce((s,v,j)=>s+v*b[j],0);
    const sun=unit([-.77,-.52,-.38]);
    const light=tracked?sun:basis(...sun);
    const p=tracked?world.map((v,j)=>v-(j===0?gamma:1)*vio[j]):basis(...world);
    const dir=unit([p[0],p[1],p[2]+(tracked?lowerDistance:distance)]);
    const right=unit([dir[2],0,-dir[0]]);
    const down=[dir[1]*right[2],dir[2]*right[0]-dir[0]*right[2],-dir[1]*right[0]];
    return {cosPhase:-dot(dir,light), angle:Math.atan2(dot(down,light),dot(right,light))};
  }
  function night(cx,cy,r,body,tracked){
    const {cosPhase,angle}=phase(body,tracked);
    const terminator=`A${Math.abs(cosPhase)*60} 60 0 0 ${cosPhase>=0?1:0} 0 -60`;
    group(()=>{
      path('M0 -60 A60 60 0 0 0 0 60 '+terminator+' Z','none',0,'#050b18');
    },.79,at(cx,cy,r/60,angle*180/PI));
  }
  function planet(cx,cy,r,tracked=false){


  group(()=>{
    circle(0,0,82,'#0c202d','#467d96',2);
    circle(0,0,78,'#0d293d',G,2);
    for(let i=-4;i<=4;i++){
      const h=i*16,l=Math.sqrt(78**2-h*h);
      path(`M${-l} ${h} Q0 ${h+12} ${l} ${h}`,'#396584',1.3);
      path(`M0 -78 Q${2*h} 0 0 78`,'#396584',1.3);
    }
    for(const land of [
      [[-70,-22],[-56,-45],[-39,-56],[-25,-50],[-8,-57],[-8,-46],[-25,-34],[-22,-22],[-35,-20],[-44,-7],[-28,5],[-48,0],[-60,-17]],
      [[-32,4],[-16,7],[0,22],[-13,38],[-27,59],[-33,42],[-30,28],[-41,15]],
      [[10,-9],[23,-19],[46,-14],[56,6],[43,15],[33,44],[20,36],[19,15],[5,7]],
      [[6,-33],[28,-55],[45,-48],[61,-36],[72,-17],[61,-7],[47,-17],[23,-25],[15,-20]]
    ])poly([...land,land[0]],G,1.6,'#27624f');
  },1,at(cx,cy,r/79,-13));
  night(cx,cy,r*77/79,earth,tracked);
  }
  const [earthX,earthY,ek]=upper(earth);
  const earthRadius=ek*86;
  if(t<14)group(()=>{
    planet(earthX,earthY,earthRadius);
    group(()=>label(earthX,earthY-earthRadius-14,'Earth',36,G),1-e(10.66,11.1));
  },1-e(10.92,12.6));

  function elevation(B=C.ship,small=false){
    path('M-100 -52 L-211 -131 L-174 -55 Z',B,small?5.5:2.8,B===C.ship?'#184762':'#603975');
    path('M-172 -35 L-217 -48 L-217 48 L-172 35 Z',B,2.7,'#0c2231');
    for(let j=-2;j<=2;j++)line(-216,j*17,-173,j*13,'#528999',1.8);
    path('M-194 -55 Q-24 -128 141 -68 Q211 -43 241 0 Q211 43 141 68 Q-24 128 -194 55 Z',B,small?6.2:3.2,B===C.ship?'#112f44':'#312246');
    for(const h of [-1,1])group(()=>{
      path('M-187 -41 Q-20 -79 132 -48 Q198 -33 235 -2','#4884a4',2.1);
    },1,`scale(1 ${h})`);
    path('M87 -52 L146 -44 L196 -14 L101 -18Z',B,2.2,'#08131c');
    for(const l of [-152,-117,114,152])circle(l,12,9,'#09151e',B,2.2);
    circle(0,0,84,'#081625',B,2.7);
    circle(0,0,76,'none','#447990',1.6);
  }
  if(t<13.5)group(()=>moon(upper(luna)),1-e(11.2,12.65));
  group(()=>elevation(),1-e(10.9,12.28),at(X,Y,z,roll*180/PI)+` scale(${cos(yaw)} 1)`);
  function moon([x,y,k],tracked=false){
    const r=k*52;
    group(()=>{
      circle(0,0,60,'#b7c3d1');
      for(const [a,b,h] of [[24,-26,12],[37,6,8],[11,34,10],[22,17,4],
            [-9,-44,5],[-31,19,9],[-21,-8,14],[-44,-20,5]]){
        circle(a,b,h,'#8596a9','#dce6ef',1.55);
      }
    },1,at(x,y,r/60,-15));
    night(x,y,r,luna,tracked);
    circle(x,y,r,'none','#acbed2',1.8);
  }
  // The encounter is the common zero. No shared simultaneity after it.
  const lowerVioletPhase=(t-begin)/tick,lowerBluePhase=(t-begin)/slow;
  const violetTime=Ck.violet;
  const violet='#e2a4ff',passingPhase=Ck.pulse/tick;
  const ratio=1/Math.cosh(F.phi-Math.atanh(P.beta));
  function companion([x,y,k],phase,passing){
    const colour=passing?violet:B;
    group(()=>{
      elevation(colour);
      line(-35,-60,35,-60,A,5);line(-35,60,35,60,A,5);
      line(0,-60,0,60,'#aa7838',2);
      circle(0,tri(phase),14,'url(#glow)');circle(0,tri(phase),6,A);
    },1,at(x,y,k)+` scale(${1/gamma} 1)`);
  }
  if(t<15){
    group(()=>companion(upper(vio),passingPhase,true),1-e(10.9,12.28));
  }
  function lightTrail(origin,cy,direction,phase){
    group(()=>{
      const h=Math.max(0,phase);
      const point=j=>[origin+direction*scale*speed*slow*j,cy+scale*tri(j)];
      const pts=repeat(Math.floor(h)+1,point);
      poly([...pts,point(h)],A,2.6);
      for(const q of pts)circle(...q,4,A);
    },.9*e(begin,begin+.28)*(1-e(10.28,10.85)));
  }
  lightTrail(X,Y+230*scale,1,passingPhase);
  if(divider<720){
    put('</g>');
    put(`<clipPath id="lower"><rect x="0" y="${divider}" width="1280" height="360"/></clipPath><g clip-path="url(#lower)">`);
    grid(lower,divider);
    const [a,b,k]=lower(earth);
    const compressed=x=>`translate(${x} 0) scale(${1/gamma} 1) translate(${-x} 0)`;
    group(()=>planet(a,b,k*86,true),1,compressed(a));
    const moonPos=lower(luna);
    group(()=>moon(moonPos,true),1,compressed(moonPos[0]));
    companion(lower(blue),lowerBluePhase,false);
    group(()=>elevation(violet),1,at(passingX,passingY,scale));
    const moving=([a,b])=>[passingX+scale*a,passingY+scale*b];
    instrument(lowerVioletPhase,'#ffb548',moving,scale);
    lightTrail(passingX,divider+104,-1,lowerBluePhase);
    group(()=>line(50,divider,1230,divider,'#889aab',1.6),split);
    put('</g>');
  }
  group(()=>{
    function measure(cy,title,c,moving,phase){
      const len=458*scale/(moving?gamma:1),x=1086,y=cy-2;
      label(x+(moving?31:0),cy-43,title,moving?29:36,c);
      const space=moving?Math.min(len/2,54):23;
      for(const k of [-1,1]){
        line(x+k*space,y,x+k*len/2,y,c,2);
        line(x+k*len/2,y-10,x+k*len/2,y+10,c,2);
      }
      label(x,y+9,moving?(1/gamma).toFixed(3)+' L':'L',moving?Math.min(28,len*.24):28,c);
      const n=Math.max(0,Math.floor(phase+1e-7));
      group(()=>label(x,cy+53,n+(n===1?' tick':' ticks'),43,A),e(begin-.43,begin));
    }
    measure(Y,'Blue ship frame',B,false,p);
    measure(Y+230*scale,'Violet ship   '+betaText+' →',violet,true,passingPhase);
    measure(divider+104,'← '+betaText+'   Blue ship',B,true,lowerBluePhase);
    measure(passingY,'Violet ship frame',violet,false,lowerVioletPhase);
  },1-e(10.43,10.74));


  // Project the same 3D hull twice into the shared view.
  function hull(rail,B,coast){
  group(()=>{
  group(()=>{
    for(const h of [-1,1]){
      const tip=92+138*m;
      const wing=[[-189,0,h*59],[-212,-29*m,h*tip],[-146,-17*m,h*tip],[98,0,h*62],[-189,0,h*59]];
      rail(wing,B,2.6,'#12354b');
      for(let j=0;j<7;j++){
        const q=j/7;
        rail([[-189-23*q,-29*m*q,h*mix(59,tip,q)],[98-244*q,-17*m*q,h*mix(62,tip,q)]],'#4386ac',1.6);
      }
      rail([[-210,-29*m,h*tip],[-146,-17*m,h*tip],[-120,-69*m,h*tip],[-210,-29*m,h*tip]],B,2.3,'#245675');
      // The two thrusters turn round at the midpoint while the cabin keeps its heading.
      const angle=!coast&&turned?PI:0;
      const engine=(l,a,r)=>[-116+l*cos(angle)-r*sin(a)*sin(angle),-9+l*sin(angle)+r*sin(a)*cos(angle),h*160+r*cos(a)];
      const band=(l,r)=>repeat(25,j=>engine(l,j*PI/12,r));
      rail(band(48,19),B,2,'#214563');
      rail(band(-36,30),B,2,'#0a1922');
      repeat(12,j=>rail([engine(-36,j*PI/6,30),engine(48,j*PI/6,19)],B,1.8));
      rail(band(-48,25),A,3,'#6c3e1e');
    }
  },coast?1:shell*ease((distance-250)/200));
  group(()=>{
    const ribs=[[-194,55],[-156,69],[-112,78],[-58,87],[0,91],[62,88],[110,79],[154,63],[195,40],[229,16],[241,1]];
    const ring=(i,j)=>{
      const [l,r]=ribs[i],a=j*PI/12;
      const R=coast?r:mix(r,91+Math.max(l,0)*.69,open);
      return [l,cos(a)*R,sin(a)*R*1.13];
    };
    // As the camera passes through the hull, each rib leaves the field of view.
    for(let i=ribs.length-1;i>=0;i--){
      const d=coast?400:distance+ribs[i][0];
      if(d<10)continue;
      group(()=>{
        if(i<ribs.length-1)repeat(24,j=>{
          const corners=[ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j)];
          group(()=>rail(corners,'none',0,j%3?'#144e73':'#397998'),coast?.58:.28*(1-open));
        });
        rail(repeat(25,j=>ring(i,j)),i%3?'#4789ae':B,i%3?1.55:2.8);
        if(i<ribs.length-1)repeat(12,j=>rail([ring(i,j*2),ring(i+1,j*2)],j%3?'#397194':B,j%3?1.55:2.8));
      },shell*ease((d-10)/45));
    }
    for(const h of [-1,1]){
      const fin=[[-178,-23,h*41],[-210,-131,h*94],[-138,-103,h*74],[-54,-48,h*52],[-178,-23,h*41]];
      group(()=>rail(fin,B,2.5,'#194962'),coast?1:shell*(1-open)*ease((distance-250)/200));
    }
  },1);
  },e(10.9,12.28));
  }
  // The local measurement view develops into an optical view as we enter.
  // At ignition the camera sits at the blue clock, looking straight ahead.
  const optical=Ck.k;
  const violetRay=([a,b,c])=>View.pastRay(gapBlue*unit+a*ratio,b+vio[1],c,rel);
  const centre=violetRay([0,0,0]);
  const imageScale=focal*2/Math.max(.1,centre[3]+centre[0]);
  if(t>=10.9&&t<21.3&&(optical<1||imageScale>.002)){
    const [vx,vy,mag]=upper(vio);
    const violetProject=pt=>{
      const q=project([pt[0]*ratio+vio[0],pt[1]+vio[1],pt[2]+vio[2]]);
      if(optical<=0)return q;
      const [a,b,c,r]=violetRay(pt),n=ray([a/r,b/r,c/r]);
      if(!n)return q;
      return [mix(q[0],n[0],optical),mix(q[1],n[1],optical)];
    };
    const lilac=c=>({'#4386ac':'#965fac','#4789ae':'#ae77c5','#12354b':'#422159',
      '#245675':'#583675','#194962':'#653782','#397194':'#965fad','#144e73':'#7e4697',
      '#397998':'#976eb2','#214563':'#452552','#0a1922':'#22152f'}[c]||c);
    // Resolve curvature of projected spar edges in the close flyby.
    const violetRail=(pts,c,w,fill)=>{
      const out=[violetProject(pts[0])];
      for(let i=1;i<pts.length;i++){
        const a=pts[i-1],b=pts[i],n=optical>.6?Math.max(1,Math.ceil(Math.hypot(...a.map((v,j)=>v-b[j]))/24)):1;
        for(let k=1;k<=n;k++)out.push(violetProject(a.map((v,j)=>mix(v,b[j],k/n))));
      }
      poly(out,lilac(c),w,lilac(fill));
    };
    const m=mix(mag,imageScale,optical);
    group(()=>{
      hull(violetRail,violet,true);
      group(()=>{
        const rim=r=>repeat(49,j=>violetProject([r*cos(j*PI/24),r*sin(j*PI/24),0]));
        poly(rim(84),violet,2.4,'#130f21');
        poly(rim(76),'#905ab4',1.55);

        instrument(passingPhase,'#ffb548',violetProject,m,span('pulse'));
      },e(10.9,12.28));
    },mix(1,ease((imageScale-.002)/.105),optical));
    group(()=>label(vx+(240*ratio+204)*mag,vy+8,betaText,32,violet),e(12.3,13.08)*(1-e(13.6,14.06)));
  }
  // Two glowing plumes, wide and soft outside, narrow and white inside. From the cockpit
  // they show only while braking, as they then reach out ahead of the ship.
  function plume(h){
    const d=turned?1:-1,from=turned?-68:-164,length=(turned?mix(980,1500,inside):burning?210:430)*fire,shape=[];
    for(let j=0;j<=24;j++){
      const q=j/24,l=from+d*length*q,c=project([l,-9,h*160]);
      const depth=distance+basis(l,-9,h*160)[2];
      if(!optics.probe&&depth<40)continue;
      const edge=project([l,-9+10,h*160]),side=project([l,-9,h*160+10]);
      const k=Math.max(Math.hypot(edge[0]-c[0],edge[1]-c[1]),Math.hypot(side[0]-c[0],side[1]-c[1]))/10;
      shape.push([c,k*(1+(turned?.45:.1)*ease(q*4))*(21+13*q-26*q*q),q]);
    }
    if(shape.length<3)return;
    // Fade along the part that is in the picture.
    const seen=shape.find(([c])=>c[0]>-90&&c[0]<1370&&c[1]>-90&&c[1]<810)??shape[0];
    const [a]=seen,[b]=shape.at(-1),id='plume'+(h>0?1:0);
    const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;
    // Forty thin layers, so that no single edge shows.
    repeat(40,j=>j/39).map(q=>[`rgb(255,${Math.round(110+140*q**1.3)},${Math.round(36+200*q**2.2)})`,2.5*(1-q)**1.25+.22,1-(.945-.3*q**2)**.3]).forEach(([colour,size,alpha],i)=>{
      put(`<linearGradient id="${id+i}" gradientUnits="userSpaceOnUse" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"><stop stop-color="${colour}" stop-opacity="${alpha.toFixed(4)}"/><stop offset=".5" stop-color="${colour}" stop-opacity="${(alpha*.7).toFixed(4)}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient>`);
      // The soft outer layers spread from the nozzle.
      const rim=e=>shape.map(([c,w,q])=>{const v=e*w*(size<1?size:1+(size-1)*ease(q*4));return [c[0]+v*nx,c[1]+v*ny]});
      poly([...rim(1),...rim(-1).reverse()],'none',0,`url(#${id+i})`);
    });
  }
  if(fire>0)group(()=>{plume(-1);plume(1)},mix(1,.55,inside));
  hull(rail,B,false);
  const clockX=optics.probe?local.shipx:X,clockY=optics.probe?local.shipy:Y+inside*144-25*sin(PI*enter)+25*sin(PI*leave);
  const gauge=optics.probe?local.gauge:mix(z,.68,inside);
  // The optical bench moves onto a stabilised mount as the eye enters the cabin.
  const oldMount=([a,b,c])=>{
    const local=basis(a,b,c),k=gauge/(1+perspective*local[2]*gauge/focal);
    const gimbal=e(13.72,16.78),w=b*cos(.17)-c*sin(.17);
    return [clockX+mix(k*local[0],gauge*(a*cos(roll)-w*sin(roll)),gimbal),
            clockY+mix(k*local[1],gauge*(a*sin(roll)+w*cos(roll)),gimbal)];
  };
  const mount=pt=>{
    if(stereo===1)return project(pt);
    const a=oldMount(pt);
    if(!stereo)return a;
    const b=project(pt);
    return [mix(a[0],b[0],stereo),mix(a[1],b[1],stereo)];
  };
  group(()=>{
    if(stereo===0)circle(clockX,clockY,gauge*84,'#081625',B,2.4);
    else poly(repeat(65,j=>{
      const a=j*PI/32,P=mount([85*cos(a),85*sin(a),0]);
      return [mix(clockX+gauge*84*cos(a),P[0],stereo),mix(clockY+gauge*84*sin(a),P[1],stereo)];
    }),B,2.4,'#081625');
    poly(repeat(49,j=>mount([76*cos(j*PI/24),76*sin(j*PI/24),0])),B,1.55);
  },e(10.9,12.28)*.94);
  instrument(p,A,mount,gauge,span('blue'));

  const remaining=F.remaining;
  const num=(v,d)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
  // Display months are twelfths of a Julian year. "mo" cannot be
  // confused with minutes on the playback scale.
  const duration=v=>v<3600?num(v,v<100?2:1)+' s':
    v<year/12?num(v/86400,2)+' d':v<year?num(12*v/year,2)+' mo':num(v/year,2)+' yr';
  const rem=remaining<.000001?num(remaining*year*299792.458,0)+' km':
    remaining<.01?num(remaining/SRKit.units.AU_LY,2)+' au':num(remaining,remaining>10?1:3)+' ly';
  const pending=e(12.47,13.13),hud=e(15.5,16.42),done=e(31.48,32.15);
  const rate=Ck.rate;
  const rateLabel=rate<.1?num(rate*1000,2)+' ms':rate<90?num(rate,2)+' s':rate<7200?num(rate/60,1)+' min':
     rate<86400?num(rate/3600,1)+' h':rate<year*.2?num(rate/86400,1)+' d':num(rate/year,2)+' yr';
  // Disjoint from all physical clock signals. This is the playback law.
  const movingLabel=e(10.55,11.4),dock=e(31.95,32.94),clear=1-e(31.52,31.95);
  const tickRate=rate/tick;
  const short=n=>n>=1e6?num(n/1e6,n>=1e8?1:2)+'M':n>=1e4?num(n/1000,1)+'k':num(n,n>=100?0:2);
  const row=1-dock;
  group(()=>{
    group(()=>rect(0,0,1280,195+110*row,'none','url(#shade)',0),.97);
    group(()=>rect(0,0,1280,168,'none','url(#shade)',0),.97*hud*(1-done),at(1280,720,1,180));
    const clock=(x,name,description,value,c)=>{
      label(x,46+22*dock,name,37+3*dock,c);
      group(()=>label(x,78,description,26,'#c2ced8'),clear);
      const txt=duration(value),size=txt.length>=11?49:54;
      label(x,132+dock,txt,size+8*dock,c);
    };
    clock(231+9*dock,'Earth clock','Earth frame',Ck.home,G);
    clock(640+400*dock,'Blue ship','Proper time',Ck.blue,B);
    group(()=>clock(1049,'Violet ship','Earth frame',Ck.violet,violet),clear);
    group(()=>{
      for(const [x,c,val] of [[231,G,Ck.earthSeen],[1049,violet,Ck.source]]){
        label(x,172,'Seen by Blue',27,'#c2ced8');
        label(x,214,duration(val),39,c);
      }
    },clear*e(16.5,16.85));
    group(()=>label(640,60,'Playback',33,'#e1d4c2'),e(32.4,32.92));
    group(()=>{
      for(const [cx,name,value] of [[253,'Distance remaining',rem],[1027,'Speed',F.v.toFixed(10)+' c']]){
        label(cx,615,name,36,'#c1d1e2');
        label(cx,671,value,43);
      }
      label(640,615,'Proper acceleration',33,'#edcd9c');
      label(640,672,signedG?(signedG>0?'+':'−')+g+' g':'0 g',49,A);
    },hud*(1-done));
  },pending);
  group(()=>{
    // The widths are those of Latin Modern, so that a wider serif in its place can't make the words touch.
    // SRKit and the address stand on the middle line of the picture.
    text(640,611,'SRKit',105,I,'middle','Latin Modern Roman, serif',400,287.4);
    text(798,611,'with gravity',46,'#efe6d3','start','Latin Modern Roman, serif',400,248.1);
    text(640,676,'https://github.com/TonyXTYan/SRKit',33,'#c4d9ed','middle');
  },e(32.1,32.95));
  if(star)group(()=>{
    // Level with the top of the title, above its second part.
    text(1046,553,'Neutron star SGR 1806−20',20.2,'#cdefff','end','Latin Modern Roman, serif',400,244.7);
    const x=optics.sx+.62*optics.radius,y=optics.sy+.78*optics.radius;
    poly([[924,531],[924,512],[x,y]],'#bfe3f0',1.1);
    circle(x,y,2.8,'#a9e9ff');
  },.5*e(32.95,33.3));
  // The orbit seen from above, to scale with the star. Only the live version gets here.
  if(live&&params.radius==null&&params.orbit==null){
    const o=View.live,{apoapsisKm:far}=o.orbit.elements,k=72/far,mx=104,my=584;
    const spot=(r,a)=>[mx-k*r*cos(a),my-k*r*sin(a)];
    group(()=>{
      put('<ellipse cx="215" cy="586" rx="250" ry="105" fill="url(#dim)"/>');
      const past=now-View.film-o.turnSeconds,steps=96,trail=repeat(steps+1,j=>{
        const q=o.at(o.turnSeconds+Math.max(0,past-(1-j/steps)*.97*o.revolutionSeconds));
        return spot(q.radiusKm,q.azimuthRad);
      });
      // One turn ahead, until the ellipse has been drawn once.
      const base=o.at(o.end).azimuthRad,ahead=repeat(121,j=>{
        const q=o.orbit.atAnomaly(PI*(j<=60?1-j/60:j/60-1),j>60);return spot(q.radiusKm,base+q.azimuthRad);
      });
      group(()=>poly(ahead,'#9aa6b8',1.2),.6*(1-ease((past-.6*o.revolutionSeconds)/(.4*o.revolutionSeconds))));
      for(let j=0;j<steps;j+=8)group(()=>poly(trail.slice(j,j+9),B,2),.12+.88*((j+8)/steps)**1.5);
      circle(mx,my,12*k,'#103757','#a9e9ff',1.4);
      circle(...spot(live.radiusKm,live.azimuthRad),4.6,'#f3ede2',B,2);
      const v=live.beta,words=live.phase==='orbit'?'Elliptical orbit':live.phase==='insertion'?'Orbit insertion':'Parked';
      text(196,564,words,27,'#c2ced8','start','Latin Modern Roman, serif');
      text(196,594,num(live.radiusKm,0)+' km from the centre',22,'#9aa6b8','start','Latin Modern Roman, serif');
      text(196,621,burning?num(o.burnG/1e9,1)+' billion g':num(v,3)+' c, coasting',22,burning?A:'#9aa6b8','start','Latin Modern Roman, serif');
    },ease((now-View.film-.4)/1.2));
  }
  group(()=>{
    group(()=>rect(523,22,381,83,'none','#08090b',12),.86);
      },1-movingLabel);
    group(()=>{
      label(640,172,'Per screen second',27,'#e1d4c2');
      label(640,212,rateLabel+'  ·  '+short(tickRate)+' ticks',31,'#ffcb81');
    },e(12.16,12.52)*(1-e(32.78,33.05)));
  const rateX=mix(714,640,movingLabel),rateY=mix(56,106,movingLabel);
  group(()=>{
    label(rateX,rateY,'1 screen s = '+(rate===1?'1.0 s':rateLabel),32,'#f1dcba');
    group(()=>label(rateX,rateY+34,'in each ship’s frame',27,'#c6cbd1'),1-e(10.63,10.96));
    group(()=>label(rateX,rateY+34,'aboard the Blue ship',28,'#e2d6c3'),e(10.96,11.25));
  },1-e(12.16,12.52)+e(32.78,33.05));
  if(params.focus && t<=10.75) {
    const upper=params.focus==='blue';
    const content=shapes.join('');
    shapes=[];
    put('<svg x="0" y="172" width="1280" height="360" viewBox="0 '+(upper?0:360)+' 1280 360" overflow="hidden">'+content+'</svg>');
    label(640,90,upper?'Blue ship frame':'Violet ship frame',56,upper?B:violet);
    label(640,625,'Moving length = '+(1/gamma).toFixed(3)+' L     ·     Moving clock rate = '+(1/gamma).toFixed(3)+' × local',40,I);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}mm" height="${box.height}mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="A light clock travels from Earth to magnetar SGR 1806−20">${bg}${shapes.join('')}</svg>`;
}

const component={svg,mount(el,params,box){
 const canvas=document.createElement('canvas'),layer=document.createElement('div');
 canvas.style.cssText=layer.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
 el.replaceChildren(canvas,layer);
 const ctx=canvas.getContext('2d',{alpha:false});
 let skyKey=null,counts=null;
 function update(p){
   const key=p.time>=View.film?[p.time,p.radius,p.orbit,p.images].join('|'):null;
   const {width:w,height:h}=Milky;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;skyKey=null}
   const paint=data=>{if(data){ctx.putImageData(new ImageData(data,w,h),0,0);counts=Milky.last}else Milky.last=counts};
   paint.cached=key!==null&&key===skyKey;
   skyKey=key;
   layer.innerHTML=svg(p,box,paint);
   layer.querySelector('svg').style.cssText='display:block;width:100%;height:100%';
 }
 update(params);return {update,destroy(){el.replaceChildren()}}
}};
globalThis.TeXCast.component('srkit-intro',component);
})();
