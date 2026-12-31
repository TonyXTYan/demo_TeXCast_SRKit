/* One map of the Milky Way. Every scene asks it the same question: which stars
   does a stationary observer at (x,0,0) see, and how much light do the rest add up to?

   Measured: the 9,715 Navigator stars, wherever Earth sees V <= 6.5 or within 50 ly.
   Modelled: every star that this leaves out, from a published luminosity function in
   Navigator's discs and bar, behind one disc of dust. No star is in both parts.
   The model stars are fixed in space. A hash of the cell that holds them seeds them, so
   the same star comes back from every viewpoint. See GALAXY.md. MIT code. */
(function(){
'use strict';
const {PI,exp,log,log10,sin,cos,sqrt,abs,min,max,floor,round,hypot,atan2,imul,ceil}=Math;
const PC=3.2615637771674333,KPC=1000*PC,R0=26000,D2R=PI/180; // light-years
// The flight axes and the Galactic plane. g points at l=0, l=90 and b=90 degrees.
const cl=cos(Target[1]*D2R),sl=sin(Target[1]*D2R),cb=cos(Target[2]*D2R),sb=sin(Target[2]*D2R);
const toGal=(X,Y,Z)=>{const u=cb*X-sb*Z;return [u*cl-Y*sl,u*sl+Y*cl,sb*X+cb*Z]};
const toFlight=(x,y,z)=>{const u=x*cl+y*sl;return [cb*u+sb*z,y*cl-x*sl,cb*z-sb*u]};

// ---- What the Galaxy is made of. Shapes and masses as in Navigator (38ed458).
const thin=2.6*KPC,thick=2*KPC,young=.1*KPC,old=.3*KPC,tall=.9*KPC;
const bar=[1.5*KPC,.6*KPC,.4*KPC],ca=cos(-27*D2R),sa=sin(-27*D2R);
const armRef=1/26000,armTan=1/Math.tan(12*D2R);
const arm=(x,y,R)=>1+.4*cos(4*(atan2(y,x)-log(max(1,R)*armRef)*armTan)+.8*PI);
const armSun=arm(-R0,0,R0);
// Dust: 0.7 mag/kpc in V near the Sun, 125 pc scale height. The scale length
// makes the total to SGR 1806-20 the measured A_K = 3.0, A_V/A_K = 8.93.
const dust=.7/KPC,dustZ=125*PC,dustR=2.80*KPC;

// ---- How many stars there are of each brightness, near the Sun.
// Bahcall & Soneira (1980), equation 1, per cubic parsec and magnitude in V.
const phi=M=>M<-6||M>19?0:.00403*10**(.04*(min(M,15)-1.28))/(1+10**(-.7/3.4*(min(M,15)-1.28)))**3.4;
const dwarfs=M=>M<3.7?.44*exp(.00015*max(0,M+8)**3.5):1; // the share on the main sequence
const THICK=.037; // of the local light: Flynn et al. (2006), Table 5
const step=.25,first=-6,bins=84; // to M_V = 15
const mid=k=>first+(k+.5)*step;
// Main sequence and giants. Rounded values from standard tables of spectral types:
// temperature for M_V, then the colour V-H for temperature.
const dwarfT=[[-6,38000],[-4,30000],[-2,20000],[0,10800],[2,8400],[4,6100],[6,5100],[9,3900],[16,2800]];
const giantT=[[-6,5200],[-3,3900],[-1,4100],[1,4700],[4,5100],[16,5100]];
const colour=[[2700,6.6],[3000,5.6],[3500,4.3],[4000,3.4],[4500,2.7],[5000,2.1],[5800,1.5],[6500,1.05],[7500,.65],[10000,0],[15000,-.4],[30000,-.9],[50000,-1]];
const look=(t,v)=>{let i=1;while(i<t.length-1&&v>t[i][0])i++;const [a,A]=t[i-1],[b,B]=t[i];return A+(B-A)*max(0,min(1,(v-a)/(b-a)))};
const VH=T=>look(colour,T);
// Seven populations. n is the number per cubic light-year in each bin of M_V. The young
// disc has the main sequence down to M_V = 2.5; old stars leave it at M_V = 4.
const main=k=>dwarfs(mid(k)),flat=k=>phi(mid(k))*step/PC**3;
const dwarf=k=>mid(k)<4?0:flat(k)*main(k),giant=k=>flat(k)*(1-main(k));
const pops=[
 {name:'young disc',shape:0,table:dwarfT,n:k=>mid(k)<2.5?flat(k)*main(k):0,h:young,L:thin},
 {name:'old disc',shape:1,table:dwarfT,n:k=>mid(k)<2.5?0:flat(k)*main(k),h:old,L:thin},
 {name:'old disc giants',shape:1,table:giantT,n:giant,h:old,L:thin},
 {name:'thick disc',shape:2,table:dwarfT,n:dwarf,h:tall,L:thick},{name:'thick disc giants',shape:2,table:giantT,n:giant,h:tall,L:thick},
 {name:'bar',shape:3,table:dwarfT,n:dwarf,h:0},{name:'bar giants',shape:3,table:giantT,n:giant,h:0}];
const sum=(...j)=>j.reduce((s,j)=>s+pops[j].n.reduce((s,n,k)=>s+n*10**(-.4*mid(k)),0),0),SUN=10**(-.4*4.83);
for(const p of pops){p.n=Float64Array.from({length:bins},(_,k)=>p.n(k));
 // temperature and M_H at the edges of the bins, linear between them
 p.T=Float64Array.from({length:bins+1},(_,k)=>look(p.table,first+k*step));p.H=p.T.map((T,k)=>first+k*step-VH(T))}
{ // the thick disc by its share of the local light, the bar by its mass at 3 solar units
 const a=THICK*sum(0,1,2)/sum(3,4),b=1.5e10/3*SUN/(8*PI*bar[0]*bar[1]*bar[2])/sum(5,6);
 pops.forEach((p,j)=>{const f=j<3?1-THICK:j<5?a:b;p.n=p.n.map(v=>v*f)});
}
// Density of each population relative to its own n. Galactocentric x,y and height z.
const barE=(x,y,z)=>sqrt(((x*ca+y*sa)/bar[0])**2+((y*ca-x*sa)/bar[1])**2+(z/bar[2])**2);
function density(x,y,z){
 const R=hypot(x,y),a=abs(z),d=exp((R0-R)/thin)*arm(x,y,R)/armSun;
 return [d*exp(-a/young),d*exp(-a/old),exp((R0-R)/thick-a/tall),exp(-barE(x,y,z))];
}
// Magnitudes of V extinction between two points. Exact in height, midpoint in radius.
function between(x,y,z,X,Y,Z){
 const dx=X-x,dy=Y-y,dz=Z-z,s=sqrt(dx*dx+dy*dy+dz*dz),n=max(1,ceil(s/(.75*KPC)));
 let sum=0,z0=z;
 for(let i=0;i<n;i++){
  const q=(i+.5)/n,z1=z+dz*(i+1)/n,u=x+q*dx,v=y+q*dy;
  const a=abs(z0)/dustZ,b=abs(z1)/dustZ,g=abs(z1-z0)/dustZ;
  // mean of exp(-|z|/h) along the piece
  const m=g<1e-4?exp(-(a+b)/2):z0*z1>=0?abs(exp(-a)-exp(-b))/g:(2-exp(-a)-exp(-b))/g;
  sum+=m*exp((R0-sqrt(u*u+v*v))/dustR);z0=z1;
 }
 return dust*sum*s/n;
}
// The map is drawn for a camera at 1.65 micrometres, the H band, where dust hides less.
// What a moving camera records there left its star at D times that wavelength. Extinction
// goes as the wavelength to the -1.61, up to three times its V value in the ultraviolet.
const VEIL=(1.65/.55)**-1.61,veil=D=>min(3,VEIL*D**-1.61);

// ---- The measured part.
const NAV=9715,TEN=10*PC,mag=(M,s)=>M+5*log10(s/TEN);
const SX=-R0,catalogue=Galaxy.slice(0,NAV).map(([X,Y,Z,V,bv])=>{
 let d=hypot(X,Y,Z),g=toGal(X,Y,Z);
 const M=q=>V-5*log10(q*d/TEN)-between(SX,0,0,SX+g[0]*q,g[1]*q,g[2]*q);
 // The inverse of a tiny parallax can put a star far beyond the light it could give.
 // Bring it in along its measured direction to where it is as bright as stars get.
 let q=1;
 if(M(1)<-8.5){let a=0,b=1;for(let i=0;i<50;i++){const c=(a+b)/2;if(M(c)<-8.5)b=c;else a=c}q=b}
 const ci=max(-.39,min(2.3,bv)),T=4600*(1/(.92*ci+1.7)+1/(.92*ci+.62));
 return {p:[X*q,Y*q,Z*q],g:[SX+g[0]*q,g[1]*q,g[2]*q],V:M(q),M:M(q)-VH(T),T,near:d<50.01,moved:q<1};
});

// ---- The modelled part.
const GOLD=0x6d2b79f5;
const draw=a=>{let t=imul(a^a>>>15,1|a);t=t+imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const stir=(h,x)=>{h=imul(h^x,0x5bd1e995);return h^h>>>15};
const hash=(j,k,a,b,c)=>stir(stir(stir(stir(stir(0x51a7f00d,j),k),a),b),c);
function poisson(mean,rnd){
 let n=0;
 while(mean>0){const m=min(mean,20);mean-=m;let p=exp(-m),s=p,u=rnd(),k=0;while(u>s&&k<200){p*=m/++k;s+=p}n+=k}
 return n;
}
const NEAR=.4*Math.LN10; // from magnitudes to the square of a distance
const LIMIT=4.5; // in H: the faintest star drawn near the Sun
// How far a star of this kind can be and still be brighter than the limit in H.
const reach=(p,k,H)=>TEN*10**((H-min(p.H[k],p.H[k+1]))/5);
// Stars of population j and bin k near (x,y,z), brighter than H. Cells don't depend on
// where the observer is. The disc's are columns with the height drawn directly.
function each(j,k,x,y,z,H,emit){
 const p=pops[j],n=p.n[k];if(!n)return;
 const r=reach(p,k,H),r2=r*r,{shape,L}=p,flatDisc=shape<3;
 const s=flatDisc?min(max(25,reach(p,k,LIMIT)/2),.4*KPC):max(.12*KPC,reach(p,k,LIMIT)/6),half=s*Math.SQRT1_2;
 const i0=floor((x-r)/s),i1=floor((x+r)/s),j0=floor((y-r)/s),j1=floor((y+r)/s);
 const m0=flatDisc?0:floor((z-r)/s),m1=flatDisc?0:floor((z+r)/s);
 // the share of the column's stars below z-r and below z+r
 const below=u=>u<0?exp(u/p.h)/2:1-exp(-u/p.h)/2,low=flatDisc?below(z-r):0,high=flatDisc?below(z+r):1;
 for(let a=i0;a<=i1;a++)for(let b=j0;b<=j1;b++){
  const u=(a+.5)*s,v=(b+.5)*s;
  const du=max(0,abs(u-x)-s/2),dv=max(0,abs(v-y)-s/2),e2=r2-du*du-dv*dv;
  if(e2<0)continue;
  for(let c=m0;c<=m1;c++){
   if(!flatDisc&&max(0,abs((c+.5)*s-z)-s/2)**2>e2)continue;
   const top=flatDisc?exp((R0-max(0,hypot(u,v)-half))/L)*(shape<2?1.4/armSun:1)
                     :exp(-max(0,barE(u,v,(c+.5)*s)-s*.866/bar[2]));
   const mean=n*top*s*s*(flatDisc?2*p.h:s);
   if(mean<1e-6)continue;
   let seed=hash(j,k,a,b,c);
   const rnd=()=>{seed=seed+GOLD|0;return draw(seed)};
   // Six numbers for each star, whatever becomes of it, the height first.
   for(let N=poisson(mean,rnd);N>0;N--,seed=seed+6*GOLD|0){
    const h=draw(seed+GOLD|0);
    if(h<low||h>high)continue;
    const Z=flatDisc?(h<.5?p.h*log(max(1e-12,2*h)):-p.h*log(max(1e-12,2-2*h))):(c+h)*s;
    const X=(a+draw(seed+2*GOLD|0))*s,Y=(b+draw(seed+3*GOLD|0))*s,q=(X-x)**2+(Y-y)**2+(Z-z)**2;
    if(q>r2)continue;
    const w=draw(seed+4*GOLD|0),m=draw(seed+5*GOLD|0),t=draw(seed+6*GOLD|0);
    const M=p.H[k]+m*(p.H[k+1]-p.H[k]);
    if(q>TEN*TEN*exp((H-M)*NEAR))continue;
    const R=flatDisc?sqrt(X*X+Y*Y):0;
    if(w*top>(flatDisc?exp((R0-R)/L)*(shape<2?arm(X,Y,R)/armSun:1):exp(-barE(X,Y,Z))))continue;
    emit(X,Y,Z,first+(k+m)*step,M,(p.T[k]+m*(p.T[k+1]-p.T[k]))*(.92+.16*t),q);
   }
  }
 }
}
function brighter(x,y,z,H,emit){
 for(let j=0;j<pops.length;j++)for(let k=0;k<bins;k++){
  const p=pops[j];
  if(!p.n[k]||p.shape===3&&hypot(x,y)-reach(p,k,H)>9*KPC)continue;
  if(reach(p,k,H)<12)continue; // only seen within 12 ly: a handful, left to the glow
  each(j,k,x,y,z,H,(X,Y,Z,V,M,T,q)=>{
   const s=sqrt(q),A=between(x,y,z,X,Y,Z);
   if(M+5*log10(s/TEN)+A*VEIL>H)return;
   // Earth sees it at V <= 6.5, or it is within 50 ly: the catalogue answers for it.
   const e=sqrt((X-SX)**2+Y*Y+Z*Z),E=mag(V,e);
   if(e<50.01||E<=6.5&&E+between(SX,0,0,X,Y,Z)<=6.5)return;
   emit(X,Y,Z,M,A,T);
  });
 }
}
// The camera keeps the number of stars it draws about the same everywhere, as an
// eye or an exposure would: this is the magnitude limit for that along the flight.
const limits=[4.5,4.454,4.352,4.196,4.009,3.823,3.671,3.566,3.519,3.54,3.581,3.608,3.574,3.442,3.245,3.042,2.913,2.881,2.916,2.958,2.923,2.755,2.548,2.406,2.4,2.456,2.444,2.29,2.127,2.074,2.122,2.163,2.141,2.084,2.054,2.047,2.102,2.189,2.231,2.162,2.156];
function limit(x){
 const q=max(0,min(1,x/Target[0]))*(limits.length-1),i=min(limits.length-2,floor(q));
 return limits[i]+(q-i)*(limits[i+1]-limits[i]);
}
// All stars above the limit for an observer at rest at (x,0,0) on the flight axis.
// `quick` keeps one list for 1,200 ly in mid-flight, where a frame can cross half of that. Their
// places, distances and directions are still those seen from x.
let kept=[];
function stars(x,quick){
 const pace=quick&&x>1000&&x<Target[0]-1000?1200:2,at=round(x/pace)*pace;let s=kept.find(s=>s.at===at);
 if(s)return s;
 const H=limit(at),[gx,y,z]=toGal(at,0,0),X=gx-R0,out=[];
 catalogue.forEach((c,i)=>{
  const [a,b,h]=c.g,d=sqrt((a-X)**2+(b-y)**2+(h-z)**2);
  if(d<.05)return;
  if(mag(c.M,d)>H)return;
  const A=between(X,y,z,a,b,h);
  if(mag(c.M,d)+A*VEIL<=H)out.push(...c.p,c.M,A,c.T,i);
 });
 const measured=out.length/7;
 brighter(X,y,z,H,(a,b,h,M,A,T)=>{const p=toFlight(a+R0,b,h);out.push(p[0],p[1],p[2],M,A,T,-1)});
 s={at,H,measured,n:out.length/7,data:Float64Array.from(out)};
 kept=[s,...kept].slice(0,2);
 return s;
}
// ---- The glow: the light of every star below the limit, along each line of sight.
// Rays on a grid of Galactic longitude and latitude, closer together near the plane.
const GW=80,GH=53,GS=44,B0=4*D2R,span=Math.asinh(PI/2/B0);
const latitude=v=>B0*Math.sinh(v*span),row=b=>Math.asinh(b/B0)/span; // v from -1 to 1
const steps=Array.from({length:GS},(_,i)=>{
 const top=log(1+90000/300)/GS,s=300*(exp((i+.5)*top)-1);
 return {s,ds:300*(exp((i+1)*top)-exp(i*top)),m:5*log10(s/TEN)};
});
// Light in H of the stars fainter than M_H, for each shape of the density.
const fbins=100,ffirst=-10;
const faint=[0,1,2,3].map(shape=>{
 const a=new Float64Array(fbins+1);
 for(const p of pops)if(p.shape===shape)for(let k=0;k<bins;k++)for(let i=0;i<8;i++){
  const M=p.H[k]+(i+.5)/8*(p.H[k+1]-p.H[k]),q=max(0,min(fbins-1,floor((M-ffirst)/step)));
  a[q]+=p.n[k]/8*10**(-.4*M);
 }
 for(let k=fbins-1;k>=0;k--)a[k]+=a[k+1];
 return a;
});
const below=(a,M)=>{const q=(M-ffirst)/step;if(q<=0)return a[0];if(q>=fbins)return 0;const i=floor(q);return a[i]+(q-i)*(a[i+1]-a[i])};
// The parts of the density that depend on the place in the plane only.
const PN=257,PS=90000/(PN-1),plane=new Float32Array(PN*PN*3);
for(let j=0;j<PN;j++)for(let i=0;i<PN;i++){
 const x=(i-(PN-1)/2)*PS,y=(j-(PN-1)/2)*PS,R=hypot(x,y),k=3*(j*PN+i);
 plane[k]=exp((R0-R)/thin)*arm(x,y,R)/armSun;plane[k+1]=exp((R0-R)/thick);plane[k+2]=dust*exp((R0-R)/dustR);
}
const NONE=[0,0,0],spot=[0,0,0];
function inPlane(x,y){
 const u=x/PS+(PN-1)/2,v=y/PS+(PN-1)/2;
 if(!(u>=0&&v>=0&&u<PN-1&&v<PN-1))return NONE;
 const i=u|0,j=v|0,p=u-i,q=v-j,k=3*(j*PN+i),n=3*PN;
 for(let c=0;c<3;c++)spot[c]=(1-q)*((1-p)*plane[k+c]+p*plane[k+3+c])+q*((1-p)*plane[k+n+c]+p*plane[k+n+3+c]);
 return spot;
}
let rays=[],mixed=null;
// Per ray and step: light of the young disc, of the older stars, and the dust in front.
// `quick` is for a small live picture in fast flight: it mixes two places 3,000 ly apart.
function sightlines(x,quick){
 const at=round(x/2)*2;
 if(quick&&at%3000){
  if(mixed?.at===at)return mixed;
  const from=floor(at/3000)*3000,a=sightlines(from).data,b=sightlines(from+3000).data,q=(at-from)/3000;
  const data=mixed?mixed.data:new Float32Array(a.length);
  for(let k=0;k<data.length;k++)data[k]=a[k]+q*(b[k]-a[k]);
  return mixed={at,data};
 }
 const known=rays.find(r=>r.at===at);
 if(known)return known;
 const H=limit(at),o=toGal(at,0,0),ox=o[0]-R0,oy=o[1],oz=o[2],data=new Float32Array(GW*GH*GS*3);
 for(let j=0,k=0;j<GH;j++){
  const b=latitude(2*j/(GH-1)-1),c=cos(b),w=sin(b);
  for(let i=0;i<GW;i++){
   const l=2*PI*i/GW,u=c*cos(l),v=c*sin(l);
   let A=0;
   for(let n=0;n<GS;n++,k+=3){
    const {s,ds,m}=steps[n],X=ox+s*u,Y=oy+s*v,Z=oz+s*w,a=abs(Z);
    if(a>8*tall){k+=3*(GS-n);break}
    const p=inPlane(X,Y),half=p[2]*exp(-a/dustZ)*ds/2;
    A+=half;
    const M=H-m-A*VEIL,area=TEN*TEN*ds;
    data[k]=area*p[0]*exp(-a/young)*below(faint[0],M);
    const e=barE(X,Y,Z);
    data[k+1]=area*(p[0]*exp(-a/old)*below(faint[1],M)+p[1]*exp(-a/tall)*below(faint[2],M)+(e<12?exp(-e)*below(faint[3],M):0));
    data[k+2]=A;A+=half;
   }
  }
 }
 const made={at,data};rays=[made,...rays].slice(0,quick===undefined?2:1);return made;
}
globalThis.Galactic={PC,KPC,R0,TEN,toGal,toFlight,phi,dwarfs,pops,density,between,veil,VEIL,VH,mag,catalogue,brighter,sightlines,GW,GH,GS,latitude,row,steps,below,faint,stars,limit,limits,
 first,step,bins,mid,sum,SUN,dustR,dust,dustZ,arm,armSun,barE,thin,thick,look,dwarfT,giantT};
})();
