/* The sky of every scene. One list of stars and the glow of all the fainter ones, both
   from map.js, go through SRKit's aberration, the scene's camera and one exposure.
   See GALAXY.md. MIT code. */
(function(M){
'use strict';
const {PI,exp,cos,sin,sqrt,atan2,acos,asin,min,max,abs,floor}=Math;
const G=globalThis.Galactic,{GW,GH,GS}=G;
const clamp=x=>min(1,max(0,x));

// ---- Stars. Directions from the observer's actual place, then SRKit's boost.
let latest=[];
function field(x,phi){
 const old=latest.find(q=>q.x===x&&q.phi===phi);
 if(old)return old;
 const stars=G.stars(x),{n,data}=stars,dirs=new Float64Array(3*n),flux=new Float64Array(n);
 for(let j=0,k=0;j<n;j++,k+=7){
  const a=data[k]-x,b=data[k+1],c=data[k+2],R=a*a+b*b+c*c,s=1/sqrt(R);
  dirs[3*j]=a*s;dirs[3*j+1]=-c*s;dirs[3*j+2]=b*s;
  flux[j]=10**(-.4*data[k+3])*G.TEN*G.TEN/R; // before dust, in units of H = 0
 }
 const q={x,phi,stars,dirs,flux,rays:SRKit.optics.aberrateMany([phi,0,0],dirs)};
 latest=[q,...latest].slice(0,2);
 return q;
}

// ---- Colours. A black body's hue on a restrained palette, with its brightest channel 1.
const hues=[[800,[233,116,78]],[2700,[255,180,130]],[5300,[255,232,200]],[6800,[248,248,255]],[12000,[188,222,255]],[40000,[116,181,255]]]
 .map(([T,c])=>[Math.log(T),c.map(v=>v/255)]);
const tones=new Float32Array(3*1024),T0=hues[0][0],T1=hues[5][0];
for(let i=0,j=1;i<1024;i++){
 const t=T0+(T1-T0)*i/1023;while(j<5&&t>hues[j][0])j++;
 const [a,A]=hues[j-1],[b,B]=hues[j];
 for(let c=0;c<3;c++)tones[3*i+c]=A[c]+(B[c]-A[c])*(t-a)/(b-a);
}
const tone=T=>3*(1023*clamp((Math.log(T)-T0)/(T1-T0))|0);
const DIM=.4*Math.LN10; // from magnitudes to a natural logarithm
const RGB=[.85,1,1.25]; // dust a little to either side of the band, for the hue

// ---- The glow in each rest-frame direction, at the wavelengths that this speed makes visible.
let baked=null;
const T_YOUNG=12000,T_OLD=4900;
function glow(x,phi){
 const lines=G.sightlines(x);
 if(baked&&baked.lines===lines&&baked.phi===phi)return baked.map;
 const map=new Float32Array(GW*GH*3),c=Math.cosh(phi),s=Math.sinh(phi),{data}=lines;
 for(let j=0,k=0,m=0;j<GH;j++){
  const b=G.latitude(2*j/(GH-1)-1),cb=cos(b),sb=sin(b);
  for(let i=0;i<GW;i++,m+=3){
   const l=2*PI*i/GW,D=c+s*G.toFlight(cb*cos(l),cb*sin(l),sb)[0],v=G.veil(D)*DIM;
   const y=tone(T_YOUNG*D),o=tone(T_OLD*D);
   for(let n=0;n<GS;n++,k+=3){
    const a=data[k],e=data[k+1];
    if(a+e===0)continue;
    const g=exp(-v*data[k+2]),r=exp(-v*RGB[0]*data[k+2]),u=exp(-v*RGB[2]*data[k+2]);
    map[m]+=r*(a*tones[y]+e*tones[o]);map[m+1]+=g*(a*tones[y+1]+e*tones[o+1]);map[m+2]+=u*(a*tones[y+2]+e*tones[o+2]);
   }
  }
 }
 baked={lines,phi,map};return map;
}
const got=[0,0,0];
// Look up a direction given on the flight axes: X forward, Y left, Z up.
function read(map,x,y,z){
 const [a,b,c]=G.toGal(x,y,z);
 let u=GW*atan2(b,a)/(2*PI);if(u<0)u+=GW;
 const v=min(GH-1.0001,max(0,(G.row(asin(min(1,max(-1,c))))+1)/2*(GH-1)));
 const i=floor(u)%GW,j=v|0,p=u-floor(u),q=v-j,h=(i+1)%GW,A=3*(j*GW+i),B=3*(j*GW+h),n=3*GW;
 for(let k=0;k<3;k++)got[k]=(1-q)*((1-p)*map[A+k]+p*map[B+k])+q*((1-p)*map[A+n+k]+p*map[B+n+k]);
 return got;
}
// Invert the two monotone GRKit image branches, keeping the sign of beta
// when crossing the Einstein ring. The star occults all interior pixels.
let lensR,inv;
function inverse(r){
 if(lensR===r)return inv;
 const n=8192,x=new Float64Array(2*n+1),y=new Float64Array(x.length),end=Lens.limit(r),limb=Lens.limb(r);
 x[0]=limb;y[0]=-end;
 for(let j=1;j<n;j++){const b=end*((n-j)/n)**2;x[j]=Lens.trace(cos(b),r)[1];y[j]=-b}
 for(let j=0;j<=n;j++){const b=PI*(j/n)**2;x[n+j]=Lens.trace(cos(b),r)[0];y[n+j]=b}
 // Quadratic spacing resolves the limb even at large observer radius.
 const L=16384,a=new Float64Array(L+2);
 for(let i=0,j=0;i<=L;i++){
   const t=limb+(PI-limb)*(i/L)**4;
   while(j<2*n-1&&x[j+1]<t)j++;
   a[i]=y[j]+(t-x[j])*(y[j+1]-y[j])/(x[j+1]-x[j]);
 }
 a[L+1]=PI;lensR=r;
 inv=theta=>{const p=L*sqrt(sqrt(max(0,theta-limb)/(PI-limb))),i=p|0;return a[i]+(p-i)*(a[i+1]-a[i])};
 return inv;
}

const w=1280,h=720,div=4,sw=w/div,sh=h/div,pixels=new Uint8ClampedArray(w*h*4),
 light=new Float32Array(w*h*3),small=new Float32Array(sw*sh*3);
// Darker behind the labels. The same for stars and glow, for legibility only.
const mask=(x,y,sx,sy,a,b)=>{const u=(x-sx)/a,v=(y-sy)/b;return abs(u)>2||abs(v)>2?0:exp(-(u*u*u*u+v*v*v*v))};
const shading=Float32Array.from({length:sw*sh},(_,j)=>{
 const x=(j%sw+.5)*div,y=(floor(j/sw)+.5)*div;
 return (1-.72*mask(x,y,990,567,210,60)-.66*mask(x,y,543,215,175,63))*(1-.62*mask(x,y,614,560,207,70));
});
// Surface brightness seen by the camera, times the solid angle of one pixel.
function surface({state,cam,optics:o,top,bottom}){
 const g=o.probe,map=glow(g?Target[0]:state.x,g?0:state.phi),invert=g?inverse(o.r):null;
 const {lens,wide,R,U,V}=cam,ep=exp(state.phi),em=1/ep,K=wide/2,J=1-K,zoom=g?o.f:lens;
 const cx=g?o.cx:cam.cx,cy=g?o.cy:cam.cy;
 for(let j=floor(top/div);j<Math.ceil(bottom/div);j++){
  const b=((j+.5)*div-cy)/zoom;
  for(let i=0;i<sw;i++){
   const a=((i+.5)*div-cx)/zoom,rr=a*a+b*b,k=3*(j*sw+i);
   small[k]=small[k+1]=small[k+2]=0;
   let size,X,Y,Z;
   if(g){
    const scale=1/(1+.25*rr),mx=a*scale,my=b*scale,mz=2*scale-1;
    const mu=mx*o.sa+mz*o.ca,rt=mx*o.ca-mz*o.sa,theta=acos(max(-1,min(1,mu)));
    if(theta<o.edge)continue;
    const beta=invert(theta),q=sin(beta)/max(1e-14,sqrt(1-mu*mu));
    const c=cos(beta),p=q*(rt*o.ci-my*o.si),z=-q*(rt*o.si+my*o.ci),front=c*o.ca-q*rt*o.sa;
    if(!(o.inspect==='all'||(o.inspect==='primary'?beta>=0:beta<0&&front<0&&mz>0)))continue;
    X=c*o.cq-p*o.sq;Y=-c*o.sq-p*o.cq;Z=z;size=scale*scale;
   }else{
    const root=1+rr*(J-K);if(root<0)continue;
    const z=(sqrt(root)-rr*J*K)/(1+rr*J*J),p=J*z+K,u=p*a,v=p*b;
    const x=R[0]*u+R[1]*v+R[2]*z,y=V[0]*u+V[1]*v+V[2]*z,d=-(U[0]*u+U[1]*v+U[2]*z);
    // SRKit's boost, inverted: 1/D = gamma (1 - beta cos), written without cancellation.
    const plus=em*(1+x),minus=ep*(x>.9?(y*y+d*d)/(1+x):1-x),m=1/(plus+minus),D=2*m;
    X=(plus-minus)*m;Y=2*y*m;Z=2*d*m;size=p*p*p/(J+K*z)*D**4;
   }
   const c=read(map,X,Y,Z),s=size/(zoom*zoom);
   // fourth roots, which stay smooth between samples where speed squeezes the sky
   small[k]=sqrt(sqrt(c[0]*s));small[k+1]=sqrt(sqrt(c[1]*s));small[k+2]=sqrt(sqrt(c[2]*s));
  }
 }
}
// One exposure for the frame, from its glow alone, so it doesn't depend on how the film
// got here. The reference is the brightness that splits the glow's light in half. Where
// speed gathers the light into a small spot, it moves towards the brightest 3% of the
// frame. It stops at the level of the whole sky, so a dark field stays dark.
// Then one logarithmic curve, like the eye's, for stars and glow alike.
const DARK=[8,9,11],REF=6,FULL=Math.log2(1+80);
const curve=new Float32Array(1<<16),bits=new Float32Array(1),word=new Uint32Array(bits.buffer);
for(let i=0;i<curve.length;i++){word[0]=i<<15;const v=bits[0],x=v>=0&&v<1e36?(Math.log2(1+v)/FULL)**1.3:9;curve[i]=x/(1+x**4)**.25}
const toned=new Float32Array(sw*sh*3),out=[0,0,0];
// Light to colour, from 0 to 1. Faint light loses its hue to the night's blue, and
// strong light to white.
function tint(R,N,L,gain){
 const top=max(R,N,L);
 if(!(top>0)){out[0]=out[1]=out[2]=0;return out}
 bits[0]=top*gain;
 const t=curve[word[0]>>>15],f=min(1,t*2.2),u=t>.8?min(1,(t-.8)*3.2):0,z=t*f*(1-u)/top,e=t*(1-f);
 out[0]=R*z+t*f*u+.55*e;out[1]=N*z+t*f*u+.72*e;out[2]=L*z+t*f*u+e;
 return out;
}
const bin=v=>max(0,min(1023,(Math.log2(v)+100)*8|0)),level=j=>2**(j/8-100);
function split(hist,part){
 let sum=0,m=0,j=1023;for(const v of hist)sum+=v;
 while(j>0&&m+hist[j]<part*sum)m+=hist[j--];
 return level(j+1-(part*sum-m)/max(1e-300,hist[j]));
}
let whole=null;
function wholeSky(map){
 if(whole&&whole.map===map)return whole.level;
 const hist=new Float64Array(1024);
 for(let j=0,k=1;j<GH;j++){
  const v=2*j/(GH-1)-1,b=G.latitude(v),area=cos(b)*(G.latitude(v+.01)-G.latitude(v-.01));
  for(let i=0;i<GW;i++,k+=3)if(map[k]>0)hist[bin(map[k])]+=map[k]*area;
 }
 whole={map,level:split(hist,.5)};return whole.level;
}
function expose({state,cam,optics:o,top,bottom}){
 const lit=new Float64Array(1024),area=new Float64Array(1024);
 for(let j=floor(top/div);j<floor(bottom/div);j++)for(let i=0;i<sw;i++){
  const v=small[3*(j*sw+i)+1]**4;
  if(v>0){const k=bin(v);lit[k]+=v;area[k]++}
 }
 const half=split(lit,.5),most=split(area,.03),zoom=o.probe?o.f:cam.lens;
 const sky=wholeSky(glow(o.probe?Target[0]:state.x,o.probe?0:state.phi))/(zoom*zoom);
 return REF/max(sky,half>most?half**.3*most**.7:half);
}
const gold=[1,.8,.58],rear=[.51,.95,1];
function points(view,gain,out){
 const {state,cam,optics:o,top,bottom}=view,g=o.probe;
 const {stars,rays,flux}=field(g?Target[0]:state.x,g?0:state.phi),{n,data}=stars;
 const {cx,cy,lens,wide,R,U,V}=cam,pose=[0,0,0];
 function point(u,v,f,col,k){
  if(!(u>-3&&v>top-3&&u<w+3&&v<bottom+3))return;
  const c=f*gain;if(c<.02)return;
  const r=c<30?1:c<3000?2:3,i0=floor(u),j0=floor(v);
  for(let j=max(top,j0-r);j<=min(bottom-1,j0+r);j++)for(let i=max(0,i0-r);i<=min(w-1,i0+r);i++){
   const a=i+.5-u,b=j+.5-v,q=f*.36*exp(-1.13*(a*a+b*b)),m=3*(j*w+i);
   light[m]+=q*col[k];light[m+1]+=q*col[k+1];light[m+2]+=q*col[k+2];
  }
 }
 for(let j=0;j<n;j++){
  const k=4*j,x=rays[k],y=rays[k+1],z=rays[k+2],D=rays[k+3];
  const f=flux[j]*D*D*exp(-DIM*G.veil(D)*data[7*j+4]),c=tone(data[7*j+5]*D);
  if(!g){
   const den=(1-wide*.5)*(x*R[2]+y*U[2]+z*V[2])+wide*.5;
   if(den<=1e-8)continue;
   const m=lens/den;
   out.primary++;
   point(cx+m*(x*R[0]+y*U[0]+z*V[0]),cy+m*(x*R[1]+y*U[1]+z*V[1]),f,tones,c);
  }else{
   pose[0]=x;pose[1]=y;pose[2]=z;
   const {primary:a,secondary:s,behind:b,other}=Optical.map(o,pose),inside=p=>p[0]>=0&&p[1]>=0&&p[0]<w&&p[1]<h;
   if(a){if(inside(a))out.primary++;if(o.inspect!=='rear')point(a[0],a[1],f,tones,c)}
   if(s){
    const back=b&&s[2]>0;
    if(inside(s)){out.secondary++;if(back)out.rear++}
    if(o.inspect!=='primary'&&(back||o.inspect!=='rear'))
     point(s[0],s[1],f*o.blend*clamp((other-o.edge)*o.f/1.8),back?rear:gold,0);
   }
  }
 }
}
// Nothing to do again where neither the camera nor the ship has moved. In the opening
// they move by light-seconds, which no star shows: 1e-3 ly is 0.01 degrees at 4 ly.
let done='';
function render(views){
 const key=JSON.stringify(views.map(v=>[Math.round(v.state.x*1000),v.state.phi,v.cam,v.optics.probe?v.optics:0,v.top,v.bottom,v.amount]));
 if(key===done)return pixels;
 done=key;
 light.fill(0);small.fill(0);
 const seen={primary:0,secondary:0,rear:0};
 for(const v of views)surface(v);
 const gain=expose(views[0]);
 for(const v of views)points(v,gain,seen);
 for(const {top,bottom,amount,optics:{blend}} of views){
  const lo=floor(top/div),hi=Math.ceil(bottom/div)-1,A=255*amount;
  // The glow alone, at a quarter of the resolution. Pixels with a star are done in full.
  for(let j=lo;j<=hi;j++)for(let i=0;i<sw;i++){
   const k=3*(j*sw+i),d=tint(small[k]**4,small[k+1]**4,small[k+2]**4,gain);
   for(let c=0;c<3;c++)toned[k+c]=d[c];
  }
  for(let j=top;j<bottom;j++){
   const v=max(lo,min(hi,(j+.5)/div-.5)),y=v|0,b=v-y,y0=3*y*sw,y1=3*min(y+1,hi)*sw,n=3*sw-3;
   const fade=A*(views.length>1?1:.3+.7*clamp(min((j-60)/150,(700-j)/150)));
   for(let i=0;i<w;i++){
    const u=max(0,min(sw-1,(i+.5)/div-.5)),x=u|0,a=u-x,x0=3*x,x1=min(x0+3,n),m=3*(j*w+i),o=4*(j*w+i);
    const e=(1-a)*(1-b),f=a*(1-b),g=(1-a)*b,h=a*b,p=y0+x0,q=y0+x1,r=y1+x0,s=y1+x1;
    const z=blend?fade*(1+blend*(shading[(j>>2)*sw+(i>>2)]-1)):fade;
    if(light[m+1]===0){
     pixels[o]=DARK[0]+z*(e*toned[p]+f*toned[q]+g*toned[r]+h*toned[s]);
     pixels[o+1]=DARK[1]+z*(e*toned[p+1]+f*toned[q+1]+g*toned[r+1]+h*toned[s+1]);
     pixels[o+2]=DARK[2]+z*(e*toned[p+2]+f*toned[q+2]+g*toned[r+2]+h*toned[s+2]);
    }else{
     const P=(e*small[p]+f*small[q]+g*small[r]+h*small[s])**2,Q=(e*small[p+1]+f*small[q+1]+g*small[r+1]+h*small[s+1])**2,
      S=(e*small[p+2]+f*small[q+2]+g*small[r+2]+h*small[s+2])**2;
     const d=tint(light[m]+P*P,light[m+1]+Q*Q,light[m+2]+S*S,gain);
     pixels[o]=DARK[0]+z*d[0];pixels[o+1]=DARK[1]+z*d[1];pixels[o+2]=DARK[2]+z*d[2];
    }
    pixels[o+3]=255;
   }
  }
 }
 M.last=seen;return pixels;
}
// The TeXCast headless SVG and PDF path has no DOM. Pack its RGB raster
// as a dependency-free PNG with stored DEFLATE blocks. HTML uses a canvas.
function png(){
 const bytes=new Uint8Array(w*h*3+h);
 for(let j=0,k=0,n=0;j<h;j++){
   n++;
   for(let i=0;i<w;i++){bytes[n++]=pixels[k++];bytes[n++]=pixels[k++];bytes[n++]=pixels[k++];k++}
 }
 const z=new Uint8Array(bytes.length+6+5*Math.ceil(bytes.length/65535));
 let p=0,s=1,t=0;z[p++]=120;z[p++]=1;
 for(let i=0;i<bytes.length;i+=65535){
   const l=min(65535,bytes.length-i);
   z[p++]=+(i+l===bytes.length);z[p++]=l;z[p++]=l>>8;z[p++]=~l;z[p++]=~l>>8;
   z.set(bytes.subarray(i,i+l),p);p+=l;
 }
 for(let i=0;i<bytes.length;i++){s=(s+bytes[i])%65521;t=(t+s)%65521}
 z[p++]=t>>8;z[p++]=t;z[p++]=s>>8;z[p++]=s;
 const out=new Uint8Array(z.length+57),view=new DataView(out.buffer);
 out.set([137,80,78,71,13,10,26,10]);p=8;
 const lut=Uint32Array.from({length:256},(_,c)=>{for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c});
 function chunk(name,data){
   view.setUint32(p,data.length);p+=4;const a=p;
   for(const c of name)out[p++]=c.charCodeAt(0);
   out.set(data,p);p+=data.length;
   let crc=-1;for(let i=a;i<p;i++)crc=lut[(crc^out[i])&255]^(crc>>>8);
   view.setUint32(p,~crc);p+=4;
 }
 chunk('IHDR',[w>>>24,w>>>16,w>>>8,w&255,h>>>24,h>>>16,h>>>8,h&255,8,2,0,0,0]);
 chunk('IDAT',z);chunk('IEND',[]);
 const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let raw=[],part='';
 for(let i=0;i<out.length;i+=3){
   const v=(out[i]<<16)|(out[i+1]<<8)|out[i+2];
   part+=abc[v>>>18]+abc[v>>>12&63]+(i+1<out.length?abc[v>>>6&63]:'=')+(i+2<out.length?abc[v&63]:'=');
   if(part.length>8192){raw.push(part);part=''}
 }
 return 'data:image/png;base64,'+raw.join('')+part;
}
Object.assign(M,{field,glow,read,surface,render,inverse,png,small,sw,sh});
})(globalThis.Milky={});
