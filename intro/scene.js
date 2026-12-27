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
  const z=3.19-2.15*pull-.48*space+.13*end;
  const X=640+pull*(102+.50*travel)-space*675-50*e(10.4,12.45)+800*x-630*end;
  const Y=360+pull*49-78*space+8*end;
  const p=(Math.min(t,17)-4)/1.5+u*10;
  const frame=at(X,Y,z);
  put(`<defs>
    <linearGradient id="skin" x2="0%" y2="100%"><stop stop-color="#27607a"/><stop offset=".3" stop-color="#194259"/><stop offset="1" stop-color="#164055"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#ffd367"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
    <radialGradient id="sun"><stop stop-color="#ffce91"/><stop offset=".29" stop-color="#ff7455"/><stop offset=".32" stop-color="#c0402c" stop-opacity=".6"/><stop offset="1" stop-color="#e44827" stop-opacity="0"/></radialGradient>
  </defs>`);
  group(()=>repeat(112,i=>{
    const dx=(i*817.125)%1750-150-(80+35*(i%4))*x-120*end;
    circle(dx,((i*i*7.1+i*303)%720),.6+i%5*.28,i%4?'#778495':'#e7daba');
  }),space*.65);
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
  const railY=mix(track,473,space);
  const left=165-620*end,right=1110-606*end;
  group(()=>line(mix(-20,left,space),railY,mix(1300,right,space),railY,'#7e9cad',2.8),1);
  group(()=>{
    circle(left,railY,49,'#0e2726',G,2.8);
    repeat(5,i=>put(`<ellipse cx="${left}" cy="${railY}" rx="${9+9*i}" ry="49" fill="none" stroke="${G}" stroke-width="1.3"/>`));
    for(let i=-2;i<=2;i++){
      const w=Math.sqrt(49**2-(i*16)**2);
      line(left-w,railY+i*16,left+w,railY+i*16,G,1.4);
    }
    circle(right,railY,112,'url(#sun)');
    repeat(12,i=>group(()=>line(0,36,0,i%3?44:63,'#ff9570',2),1,at(right,railY,1,i*30)));
    circle(right,railY,31,'none','#ffb58b',2);
    label(left,railY+100,'Earth',40,G);
    label(right,railY+100,'Proxima',40,'#ffa47c');
    group(()=>{
      label(640,railY+76,'4.2465 ly',44);
      line(left+51,railY,left+51+(right-left-92)*x,railY,B,4);
      circle(left+51+(right-left-92)*x,railY,6,B);
    },1-e(28.7,29.8));
  },e(13.8,16.9));
  group(()=>{
    hull(m,travel,e(17,17.6)*(1-e(22.5,23.1)+e(23.9,24.5))*(1-e(29.3,30)));
    clock(p,A);
  },1,at(X,Y,z,-180*e(22.5,24.5)));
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
    for(const [cx,name,c,val] of [[305,'Earth',G,F.t],[975,'Ship',B,F.tau]]){
      label(cx,77,name,40,c);
      label(cx,149,val.toFixed(3)+' yr',69,c);
    }
    group(()=>{
      label(640,84,'1 g',43);
      label(640,144,F.v.toFixed(3)+' c',39,I);
    },1-e(29.99,30.85));
  },e(15,16.3));
  repeat(5,i=>group(()=>label([708,820,942,1036,1093][i],437,'SRKit'[i],171),e(31.45+i*.15,32.35+i*.15)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}mm" height="${box.height}mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="A light clock travels from Earth to Proxima"><rect width="${W}" height="${H}" fill="${C.bg}"/>${shapes.join('')}</svg>`;
}

const component={svg,mount(el,params,box){const update=p=>{el.innerHTML=svg(p,box);const s=el.querySelector('svg');s.style.cssText='display:block;width:100%;height:100%'};update(params);return {update,destroy(){el.replaceChildren()}}}};
globalThis.TeXCast.component('srkit-intro',component);
})();
