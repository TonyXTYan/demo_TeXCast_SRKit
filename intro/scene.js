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
const {sin,cos,PI}=Math, {home:G,ship:B,light:A,ink:I}=C;
const label=(x,y,s,size=36,c=I)=>text(x,y,s,size,c,'middle','Latin Modern Roman, serif');
const path=(d,c,w=2,fill='none')=>put(`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round"/>`);
const at=(x,y,s=1,r=0)=>`translate(${x} ${y}) scale(${s}) rotate(${r})`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const tri=p=>Math.abs((p+100)%2-1)*120-60;
function clock(p,c){
  const y=tri(p),hit=Math.pow(Math.abs(y/60),12);
  for(const h of [-60,60]){
    rect(-33,h-4,66,8,c,'#10222c',4,2);
    line(-27,h,27,h,I,1.6);
    group(()=>line(-30,h,30,h,A,7),hit*(y*h>0?1:0));
  }
  line(0,-55,0,55,'#805b2e',1.6,'3 5');
  repeat(12,i=>group(()=>circle(0,tri(p-i*.017),7-i*.45,A),.65-i*.05));
  circle(0,y,24,'url(#glow)'); circle(0,y,7,A); circle(0,y,4,'#fff9cd');
}
function hull(m,travel,thrust){
  const k=(a,b)=>mix(a,b,m);
  group(()=>{
    for(const h of [-1,1]){
      group(()=>{
        path('M-162 -32 L-231 -115 Q-167 -112 -58 -65Z',B,3,'#10394c');
        line(-180,-88,-85,-55,B,2);
      },m,`scale(1 ${h})`);
    }
    path('M-158 -33 L-208 -49 L-208 49 L-158 33Z',B,3,'#163043');
    for(let i=-2;i<=2;i++)line(-201,i*18,-156,i*12,B,2);
    group(()=>{
      path('M-209 -35 Q-256 -31 -342 0 Q-256 31 -209 35',A,2,'#492917');
      path('M-209 -22 L-306 0 L-209 22','#ffe8ad',2,A);
    },thrust,`translate(-209 0) scale(${thrust} 1) translate(209 0)`);
  },m);
  for(const h of [-1,1]){
    group(()=>{
      const d=`M${k(-224,-164)} 0 L${k(-224,-164)} ${k(-70,-40)} Q${k(-224,-130)} ${k(-90,-88)} ${k(-200,-10)} -90 L${k(164,8)} -90 Q${k(219,147)} ${k(-90,-88)} ${k(234,249)} ${k(-19,0)} L${k(234,249)} 0`;
      path(d,B,3,'url(#skin)');
      path(`M${k(-218,-137)} ${k(-75,-55)} Q0 ${k(-75,-116)} ${k(192,211)} ${k(-75,-16)}`, '#83deff',1.6);
    },1,`scale(1 ${h})`);
  }
  line(k(-221,-161),0,k(231,243),0,'#164055',5);
  group(()=>{
    for(const h of [-1,1]){
      for(let j=0;j<2;j++)rect(h*(99+j*64)-24,-48,48,76,B,'#0b1a23',9,2);
      line(h*62,-86,h*62,86,B,1.7);
      for(const x of [h*150,h*106]){
        group(()=>{
          circle(0,0,21,C.bg,B,3);
          circle(0,0,14,'none','#387493',2);
          repeat(6,i=>line(0,0,14*cos(i*PI/3),14*sin(i*PI/3),B,1.5));
          circle(0,0,5,B);
        },1,at(x,110-62*m,1-m,travel/21*180/PI));
      }
      line(h*163,110-62*m,h*94,110-62*m,B,5);
    }
    line(-212,55,218,55,B,3);
    line(-222,64,224,64,B,1);
  },1-m);
  group(()=>{
    for(let i=-3;i<=4;i++){
      const x=i*41,r=84*(1-(x/238)**2);
      path(`M${x} ${-r} q${x*.15} ${r} 0 ${2*r}`,'#4387a1',1.6);
    }
    path('M95 -65 Q161 -54 202 -17 L121 -20Z',B,2,'#0b1a23');
    for(const x of [-117,-86,104,135])circle(x,11,9,'#0c1a23',B,2);
  },m);
  rect(-49,-76,98,152,B,'#091117',14+32*m,3);
}
function flight(u){
  const tau=P.shipYears*u,q=Math.min(u,1-u)*P.shipYears,phi=q*P.a;
  const x=(Math.cosh(phi)-1)/P.a,t=Math.sinh(phi)/P.a;
  return {tau,x:u<=.5?x:P.distance-x,t:u<=.5?t:P.homeYears-t,v:Math.tanh(phi)};
}
function svg(params,box={width:160,height:90}){
  shapes=[];
  const t=clamp(+params.time||0,0,34),e=(a,b)=>ease((t-a)/(b-a));
  const pull=e(.8,4),stop=e(10.8,13.2),m=e(11.7,16.2),space=e(12,17);
  const u=clamp((t-17)/13),F=flight(u),x=F.x/P.distance,end=e(29.65,31.72);
  const b=clamp((t-10.8)/2.4);
  const travel=60*(Math.min(t,10.8)-4+2.4*(b-b**3+.5*b**4));
  const z=3.19-2.15*pull+.01*space-.13*e(26,30.6);
  const X=640+pull*(102+.50*travel)-292*space-50*e(10.4,12.45)-322*e(27.9,31.6);
  const Y=360+pull*49-9*space-33*(e(18,20.5)-e(26,28))-58*e(27.9,31.6);
  const p=(Math.min(t,17)-4)/1.5+u*10;
  const frame=at(X,Y,z);
  put(`<defs>
    <linearGradient id="shade" x2="0%" y2="100%">
    <stop stop-color="#08090b"/><stop offset=".66" stop-color="#08090b" stop-opacity=".86"/><stop offset="1" stop-color="#08090b" stop-opacity="0"/></linearGradient>
    <linearGradient id="skin" x2="0%" y2="100%"><stop stop-color="#27607a"/><stop offset=".3" stop-color="#194259"/><stop offset="1" stop-color="#164055"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#ffd367"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
    <radialGradient id="sun"><stop stop-color="#ffce91"/><stop offset=".29" stop-color="#ff7455"/><stop offset=".32" stop-color="#c0402c" stop-opacity=".6"/><stop offset="1" stop-color="#e44827" stop-opacity="0"/></radialGradient>
  </defs>`);
  const enter=e(17,21.4),leave=e(26,30.6),inside=enter-leave;
  const orbit=e(11.3,18.7),away=e(27.9,31.6);
  const yaw=PI/2*orbit-.78*away;
  const pitch=-.37*sin(PI*orbit)+.21*sin(PI*away);
  const roll=.15*sin(PI*orbit)+.36*sin(2*PI*e(21.4,25.6))-.17*sin(PI*away);
  const focal=730-224*enter+130*leave;
  const distance=mix(focal/z,48,inside);
  function basis(a,b,c){
    const l=a*cos(yaw)-c*sin(yaw),w=a*sin(yaw)+c*cos(yaw);
    const h=b*cos(pitch)+w*sin(pitch);
    return [l*cos(roll)-h*sin(roll),h*cos(roll)+l*sin(roll),w*cos(pitch)-b*sin(pitch)];
  }
  function project(point){
    const [a,b,c]=basis(...point),k=focal/Math.max(14,distance+c);
    return [X+k*a,Y+k*b];
  }
  const ray=(point)=>{
    const [a,b,c]=basis(...point);
    return c>.14?[X+focal*a/c,Y+focal*b/c]:null;
  };
  // A stationary synthetic sky in the endpoint frame. Boost the incoming rays
  // to the instantaneous ship frame, then apply the moving camera basis.
  function sky(i,state){
    const a=1-2*(i+.5)/1470,az=i*2.39996323+sin(i*617)*.21;
    const r=Math.sqrt(1-a*a),L=11+170*(.5+.5*sin(i*127.1))**2;
    const dx=L*a-state.x,range=Math.hypot(dx,L*r),mu=dx/range;
    const D=(1+state.v*mu)/Math.sqrt(1-state.v**2);
    return [ray([(mu+state.v)/(1+state.v*mu),L*r*cos(az)/range/D,L*r*sin(az)/range/D]),D];
  }
  group(()=>{
    const before=flight(clamp(u-.007));
    repeat(1470,i=>{
      const [q,D]=sky(i,F);
      if(!q||q[0]<-30||q[1]<-30||q[0]>1310||q[1]>750)return;
      const [a,b]=q,size=(.85+1.5*(.5+.5*sin(i*346))**5)*Math.min(1.45,Math.sqrt(D));
      const color=D>1.45?'#addefb':D<.85?'#ffb480':i%7?'#cedaea':'#ffdeae';
      const [prev]=sky(i,before);
      if(prev&&i%3===0)group(()=>line(...prev,...q,color,size*.8),.45);
      circle(a,b,size,color);
      if(i%29===0){
        line(a-size*3,b,a+size*3,b,color,1.2);line(a,b-size*4,a,b+size*4,color,1.2);
      }
    });
    // Wire meridians with initially transverse rays, aberrated with the sky.
    group(()=>{
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        const pts=repeat(61,k=>{
          const h=(k+1)*.044,ang=2*Math.atan(Math.tan(h/2)*Math.exp(-Math.atanh(F.v)));
          return ray([cos(ang),sin(ang)*cos(a),sin(ang)*sin(a)]);
        }).filter(Boolean);
        if(pts.length>1)poly(pts,'#5786ab',1.35);
      }
      for(let j=1;j<=12;j++){
        const h=j*.23,ang=2*Math.atan(Math.tan(h/2)*Math.exp(-Math.atanh(F.v)));
        if(ang<1.25)circle(X,Y,Math.tan(ang)*focal,'none','#6b9ac5',1.3);
      }
    },.34*e(19.2,21.1)*(1-e(26,27.6)));
  },e(11.7,15.6));
  const star=ray([1,0,0]),sunSize=10+77/(1+44*(P.distance-F.x));
  if(star)group(()=>{
    circle(0,0,330,'url(#sun)');
    repeat(44,i=>group(()=>{
      const l=100+7*sin(i*31+t*.8);
      path(`M-3 ${l} Q-16 ${l+6} 0 ${l+14+8*sin(i*7)}`,'#ff8662',1.6);
    },.75,at(0,0,1,360*i/44+t*3)));
    circle(0,0,99,'none','#ffc297',3);
    for(let j=-3;j<=3;j++){
      const q=j*24,r=Math.sqrt(98**2-q*q);
      path(`M${-r} ${q} q${r} 24 ${2*r} 0`,'#ffcf9e',1.25);
      path(`M0 -98 Q${q*2} 0 0 98`,'#ffcf9e',1.25);
    }
    line(-180,0,180,0,'#ffe2b2',1.4);line(0,-170,0,170,'#ffe2b2',1.4);
  },1,at(...star,sunSize/100));

  const track=Y+z*132;
  group(()=>{
    for(let i=-24;i<46;i++){
      const a=i*52-travel;
      line(a,134,a-15,148,'#577080',4);
    }
    line(-1700,144,1800,144,'#7294ab',2);
    const station=-365-travel;
    group(()=>{
      group(()=>line(0,-116,0,-9,G,4),1-e(3.5,4)+e(11,11.6)); line(0,-157,0,-116,G,4); line(0,-9,0,130,G,4);
      line(-37,130,37,130,G,5);
      circle(0,-246,89,'#0c1b18',G,2.5);
      repeat(60,i=>group(()=>line(0,-84,0,i%5?-80:-75,G,i%5?1:2),1,at(0,-246,1,i*6)));
      group(()=>clock((t-4)/1.2,G),1,at(0,-246));
    },1,at(station,0));
  },1-e(11.5,15.7),frame);
  group(()=>line(-20,track,1300,track,'#7e9cad',2.8),1-e(11.6,15.6));
  // The side elevation opens into a loft of transverse ribs.
  const shell=e(11.8,14.8),open=e(16.3,20)-e(27.2,30);
  const rail=(pts,c,w,fill)=>poly(pts.map(project),c,w,fill);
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
      // Two swivelling thrusters reverse while the forward cabin keeps its heading.
      const angle=PI*e(22.65,24.35),fire=e(17,17.55)*(1-e(22.6,23.2)+e(23.8,24.4))*(1-e(29.1,30));
      const engine=(l,a,r)=>[-116+l*cos(angle)-r*sin(a)*sin(angle),-9+l*sin(angle)+r*sin(a)*cos(angle),h*160+r*cos(a)];
      const band=(l,r)=>repeat(25,j=>engine(l,j*PI/12,r));
      rail(band(48,19),B,2,'#214563');
      rail(band(-36,30),B,2,'#0a1922');
      repeat(12,j=>rail([engine(-36,j*PI/6,30),engine(48,j*PI/6,19)],B,1.8));
      rail(band(-48,25),A,3,'#6c3e1e');
      group(()=>{
        repeat(9,j=>rail([engine(-48,j*PI*2/9,19),engine(-48-112*fire,j*PI*2/9,2)],A,2.7));
      },fire);
    }
  },shell*ease((distance-250)/200));
  group(()=>{
    const ribs=[[-194,55],[-156,69],[-112,78],[-58,87],[0,91],[62,88],[110,79],[154,63],[195,40],[229,16],[241,1]];
    const ring=(i,j)=>{
      const [l,r]=ribs[i],a=j*PI/12;
      const R=mix(r,91+Math.max(l,0)*.69,open);
      return [l,cos(a)*R,sin(a)*R*(.65+.48*m)];
    };
    // As the camera passes through the hull, each rib leaves the field of view.
    for(let i=ribs.length-1;i>=0;i--){
      const d=distance+ribs[i][0];
      if(d<10)continue;
      group(()=>{
        if(i<ribs.length-1)repeat(24,j=>{
          const corners=[ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j)];
          group(()=>rail(corners,'none',0,j%3?'#144e73':'#397998'),.28*(1-open));
        });
        rail(repeat(25,j=>ring(i,j)),i%3?'#4789ae':B,i%3?1.55:2.8);
        if(i<ribs.length-1)repeat(12,j=>rail([ring(i,j*2),ring(i+1,j*2)],j%3?'#397194':B,j%3?1.55:2.8));
      },ease((d-10)/45));
    }
    for(const h of [-1,1]){
      const fin=[[-178,-23,h*41],[-210,-131,h*94],[-138,-103,h*74],[-54,-48,h*52],[-178,-23,h*41]];
      group(()=>rail(fin,B,2.5,'#194962'),(1-open)*ease((distance-250)/200));
    }
  },shell);
  group(()=>hull(m,travel,0),1-shell,at(X,Y,z,roll*180/PI)+` scale(${cos(yaw)} 1)`);
  const clockX=X,clockY=Y+inside*168-25*sin(PI*enter)+25*sin(PI*leave);
  const gauge=mix(z,.68,inside);
  group(()=>{
    group(()=>circle(0,0,86,'#081625',B,2.4),shell*.86);
    group(()=>rect(-49,-76,98,152,B,'#091117',41,3),shell);
    clock(p,A);
  },1,at(clockX,clockY,gauge,roll*180/PI));

  // The ray's earlier reflection events stay fixed to the platform.
  group(()=>{
    const h=clamp((t-4)/6)*4;
    const point=j=>[(j*90-travel),tri(j)];
    const pts=repeat(Math.floor(h)+1,point);
    poly([...pts,point(h)],A,2.6);
    for(const [a,b] of pts)circle(a,b,4.2,A);
  },.88*e(4,4.5)*(1-e(10,10.8)),frame);
  const count=(cx,cy,name,color,n)=>{
    label(cx,cy,name+'   '+n,39,color);
    repeat(5,i=>circle(cx-54+i*27,cy+27,7,i<n?color:C.bg,color,2));
  };
  group(()=>{
    count(X+z*(-365-travel),Y-z*66,'Platform',G,Math.floor(clamp((t-4)/6)*5+1e-6));
    count(X,Y+z*217,'Train',B,Math.floor(clamp((t-4)/6)*4+1e-6));
  },e(3.6,4.25)*(1-e(10.55,11.07)));
  group(()=>{
    label(X,125,`v = ${(P.beta*(1-stop)).toFixed(2)} c`,47,B);
    group(()=>label(X,186,'γ = 1.25',45),e(7,8)*(1-e(10.4,10.8)));
  },e(3.7,4.6)*(1-e(13.7,14.6)));
  group(()=>{
    group(()=>rect(0,0,1280,208,'none','url(#shade)',0),.94);
    group(()=>rect(0,0,1280,145,'none','url(#shade)',0),.95*(1-e(30,31)),at(1280,720,1,180));
    for(const [cx,name,c,val] of [[305,'Earth',G,F.t],[975,'Ship',B,F.tau]]){
      label(cx,77,name,40,c);
      label(cx,149,val.toFixed(3)+' yr',69,c);
    }
    group(()=>{
      label(640,663,(P.distance-F.x).toFixed(4)+' ly   ·   '+F.v.toFixed(3)+' c',44);
      label(640,89,'1 g',44);
      group(()=>label(640,149,'→',55,A),1-e(23.1,23.5));
      group(()=>label(640,149,'←',55,A),e(23.5,23.9));
    },1-e(30.2,31.45));
    group(()=>label(640,259,'Proxima',42,'#ffb392'),e(20.7,21.6)*(1-e(26,27)));
  },e(15.5,16.65));
  group(()=>label(640,618,'SRKit',147),e(30.6,32.15));
  if(star)group(()=>label(...[star[0],star[1]+153],'Proxima',40,'#ffa47c'),e(30.5,31.7));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}mm" height="${box.height}mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="A light clock travels from Earth to Proxima"><rect width="${W}" height="${H}" fill="${C.bg}"/>${shapes.join('')}</svg>`;
}

const component={svg,mount(el,params,box){const update=p=>{el.innerHTML=svg(p,box);const s=el.querySelector('svg');s.style.cssText='display:block;width:100%;height:100%'};update(params);return {update,destroy(){el.replaceChildren()}}}};
globalThis.TeXCast.component('srkit-intro',component);
})();
