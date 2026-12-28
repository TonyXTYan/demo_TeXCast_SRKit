/* Milky Way density from actual stellar positions. No stored panorama or trails.
   XYZ in light years, consistent with Navigator 38ed458 and GALAXY.md. */
(function(M){
'use strict';
const {PI,exp,cos,sin,hypot,sqrt,atan2,acos,asin,min,max,abs,floor,round,log10}=Math;
const xyz=M.xyz,N=xyz.length/4,dirs=new Float64Array(3*N),r2=new Float64Array(N),absI=new Float64Array(N);
for(let j=0;j<N;j++){
 const k=4*j;
 absI[j]=xyz[k+3]-5*log10(hypot(xyz[k],xyz[k+1],xyz[k+2]));
}
let prevX,prevPhi,batch,atlas;
function field(x,phi){
 if(prevX!==x){
   for(let j=0;j<N;j++){
     const k=4*j,p=3*j,a=xyz[k]-x,b=xyz[k+1],c=xyz[k+2],R=a*a+b*b+c*c,s=1/sqrt(R);
     dirs[p]=a*s;dirs[p+1]=-c*s;dirs[p+2]=b*s;r2[j]=R;
   }
   prevX=x;prevPhi=null;atlas=null;
 }
 if(prevPhi!==phi){batch=SRKit.optics.aberrateMany([phi,0,0],dirs);prevPhi=phi}
 return {rays:batch,r2};
}
// Deposit rest-frame source directions anew at the actual camera position.
// Gaussian density estimate by three sliding boxes, longitude scaled by sec b.
const W=512,H=W/2,S=W*H,C=1/(2*PI),A=new Float32Array(S),B=new Float32Array(S),
  P=new Float32Array(S),Q=new Float32Array(S),fine=new Float32Array(S),mixed=new Float32Array(S),sum=new Float32Array(S);
const lat=Float64Array.from({length:H},(_,i)=>cos(PI*((i+.5)/H-.5)));
const clamp=x=>min(1,max(0,x));
function blur(src,dst,sig){
  // Approximate isotropic angular smoothing. Reflect across the poles.
  const r=max(0,round(sqrt(sig*sig+.25)-.5)),norm=1/(2*r+1);
  for(let i=0;i<W;i++){
    let total=0;
    for(let j=-r;j<=r;j++)total+=src[j<0?(-j-1)*W+(i+H)%W:j*W+i];
    for(let j=0;j<H;j++){
      dst[j*W+i]=total*norm;
      const y=j-r,z=j+r+1;
      total+=src[z<H?z*W+i:(2*H-1-z)*W+(i+H)%W]-src[y>=0?y*W+i:(-y-1)*W+(i+H)%W];
    }
  }
  for(let j=0;j<H;j++){
    const base=j*W,r=min(H-1,round(sqrt((sig/lat[j])**2+.25)-.5)),norm=1/(2*r+1);
    let total=0;
    for(let i=-r;i<=r;i++)total+=dst[base+(i+W)%W];
    for(let i=0;i<W;i++){
      src[base+i]=total*norm;
      total+=dst[base+(i+r+1)%W]-dst[base+(i-r+W)%W];
    }
  }
}
function density(){
 if(atlas)return atlas;
 A.fill(0);sum.fill(0);
 for(let j=0;j<3*N;j+=3){
   const u=W*(.5+atan2(dirs[j+2],dirs[j])*C)-.5,v=H*(.5+asin(dirs[j+1])/PI)-.5;
   const i=floor(u),k=floor(v),x=u-i,y=v-k,l=(i+W)%W,r=(l+1)%W,a=max(0,k)*W,b=min(H-1,k+1)*W;
   A[a+l]+=(1-x)*(1-y);A[a+r]+=x*(1-y);A[b+l]+=(1-x)*y;A[b+r]+=x*y;
 }
 for(let i=0;i<S;i++)A[i]/=lat[i>>9];
 for(const [scale,coef] of [[.62,.46],[2.1,.34],[6.5,.20]]){
   P.set(A);
   for(let i=0;i<(scale<1?1:3);i++)blur(P,B,scale*W/360);
   if(scale<1)fine.set(P);
   for(let i=0;i<S;i++)sum[i]+=P[i]*coef;
 }
 // Log histogram for the upper 0.1% of angular density. Adapt exposure
 // gradually by interpolating within each bin, independent of play history.
 const hist=new Uint32Array(2048);
 for(let i=0;i<S;i++)hist[min(2047,floor(Math.log1p(max(0,sum[i]))*180))]++;
 let n=0,j=2047;
 while(j>0&&n+hist[j]<S*.001)n+=hist[j--];
 const peak=Math.expm1((j+1-(S*.001-n)/max(1,hist[j]))/180);
 const gain=1/max(.00001,peak*.055),div=1/Math.asinh(1/.055);
 for(let i=0;i<S;i++){
   Q[i]=clamp(Math.asinh(sum[i]*gain)*div);
   // Same exposure law, but only the narrow angular-count estimate.
   fine[i]=clamp(Math.asinh(fine[i]*gain)*div);
 }
 atlas=Q;return Q;
}
function read(d,x,y,z){
 const u=W*(.5+atan2(y,x)*C)-.5,v=min(H-1.00001,max(0,H*(.5-asin(min(1,max(-1,z)))/PI)-.5));
 const i=floor(u),j=v|0,p=u-i,q=v-j,a=(i+W)%W+j*W,b=(i+W+1)%W+j*W;
 return ((1-p)*d[a]+p*d[b])*(1-q)+((1-p)*d[a+W]+p*d[b+W])*q;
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
const stops=[0,.035,.14,.27,.4,.55,.71,.86,1],pal=[[8,9,11],[11,14,21],[20,29,46],[35,47,69],[49,68,99],[87,99,134],[146,129,151],[199,158,140],[255,218,164]];
const colors=new Float32Array(1024*3);
for(let j=0,k=1;j<1024;j++){
 const t=j/1023;
 while(t>stops[k])k++;
 const a=(t-stops[k-1])/(stops[k]-stops[k-1]);
 for(let i=0;i<3;i++)colors[j*3+i]=pal[k-1][i]*(1-a)+pal[k][i]*a-pal[0][i];
}
const w=1280,h=720,div=4,sw=w/div,sh=h/div,small=new Uint8ClampedArray(sw*sh*4),
 pixels=new Uint8ClampedArray(w*h*4),whole=new Uint32Array(pixels.buffer);
const mask=(x,y,sx,sy,a,b)=>{const u=(x-sx)/a,v=(y-sy)/b;return abs(u)>2||abs(v)>2?0:exp(-(u*u*u*u+v*v*v*v))};
const shading=Float32Array.from({length:sw*sh},(_,j)=>{
 const x=(j%sw+.5)*div,y=(floor(j/sw)+.5)*div;
 return (1-.54*mask(x,y,1010,555,160,57))*(1-.46*mask(x,y,640,560,330,70));
});
function backdrop(o,cam,phi,amount){
 const broad=density(),g=o.probe,invert=g?inverse(o.r):null;
 const {cx,cy,lens,wide,R,U,V}=cam,ep=exp(phi),em=1/ep,K=wide/2,J=1-K;
 const fade=o.blend,zoom=g?o.f:lens;
 const X=g?o.cx:cx,Y=g?o.cy:cy;
 // Remove the wide angular smoothing at arrival. A subdued narrow count
 // layer retains Milky Way structure; discrete points use the exact
 // forward lens map below without the density reduction.
 if(fade>0&&fade<1)for(let i=0;i<S;i++)mixed[i]=broad[i]*(1-fade)+fine[i]*fade;
 const d=fade===0?broad:fade===1?fine:mixed;
 const lamp=amount*(.62-.40*fade);
 for(let j=0;j<sh;j++){
   const py=(j+.5)*div,b=(py-Y)/zoom,shade=lamp*(.23+.77*clamp(min((py-85)/130,(690-py)/154)));
   for(let i=0;i<sw;i++){
     const a=((i+.5)*div-X)/zoom,rr=a*a+b*b;
     let val=0;
     if(g){
       const scale=1/(1+.25*rr),mx=a*scale,my=b*scale,mz=2*scale-1;
       let mu=mx*o.sa+mz*o.ca,rt=mx*o.ca-mz*o.sa,dy=my;
       if(o.moving){[rt,dy,mu]=Optical.boost(o,rt,dy,mu,true)}
       const theta=acos(max(-1,min(1,mu)));
       if(theta>=o.edge){
         const beta=invert(theta),k=sin(beta)/max(1e-14,sqrt(1-mu*mu));
         const c=cos(beta),p=k*(rt*o.ci-dy*o.si),z=-k*(rt*o.si+dy*o.ci);
         const x=c*o.cq-p*o.sq,y=-c*o.sq-p*o.cq;
         const n=o.moving?Optical.boost(o,k*rt,k*dy,c):[k*rt,k*dy,c];
         const front=n[2]*o.ca-n[0]*o.sa;
         if(o.inspect==='all'||(o.inspect==='primary'?beta>=0:beta<0&&front<0&&mz>0))val=read(d,x,y,z);
       }
     }else{
       const z=(sqrt(1+rr*(J-K))-rr*J*K)/(1+rr*J*J),p=J*z+K,u=p*a,v=p*b;
       const x=R[0]*u+R[1]*v+R[2]*z,y=V[0]*u+V[1]*v+V[2]*z,bz=-(U[0]*u+U[1]*v+U[2]*z);
       const plus=em*(1+x),minus=ep*(x>.9?(y*y+bz*bz)/(1+x):1-x),m=1/(plus+minus);
       val=read(d,(plus-minus)*m,2*y*m,2*bz*m);
     }
     const j0=j*sw+i,t=(val*1023+.5)|0,l=shade*(1+fade*(shading[j0]-1));
     for(let c=0;c<3;c++)small[j0*4+c]=pal[0][c]+l*colors[t*3+c];
     small[j0*4+3]=255;
   }
 }
 // Bilinear reconstruction of the diffuse star-count layer only.
 for(let j=0;j<h;j++){
   const v=max(0,min(sh-1,(j+.5)/div-.5)),y=v|0,b=v-y,y0=y*sw,y1=min(y+1,sh-1)*sw;
   for(let i=0;i<w;i++){
     const u=max(0,min(sw-1,(i+.5)/div-.5)),x=u|0,a=u-x,x1=min(x+1,sw-1);
     const m=4*(j*w+i);
     for(let c=0;c<3;c++)pixels[m+c]=((1-a)*small[4*(x+y0)+c]+a*small[4*(x1+y0)+c])*(1-b)+((1-a)*small[4*(x+y1)+c]+a*small[4*(x1+y1)+c])*b;
     pixels[m+3]=255;
   }
 }
}
// Subpixel point samples at the current instant. No exposure trails.
const warm=[255,231,207],cool=[218,237,252],hot=[173,213,255],red=[255,165,112],
  gold=[255,203,147],rear=[158,225,251];
function dot(i,k,color,alpha){
 const n=4*(i+w*k);
 pixels[n]+=(color[0]-pixels[n])*alpha;
 pixels[n+1]+=(color[1]-pixels[n+1])*alpha;
 pixels[n+2]+=(color[2]-pixels[n+2])*alpha;
}
function render(state,cam,o,amount){
 const g=o.probe,fade=o.blend;
 const {rays}=field(g?Target[0]:state.x,state.phi);
 backdrop(o,cam,state.phi,amount);
 let primary=0,secondary=0,behind=0;
 const {cx,cy,lens,wide,R,U,V}=cam;
 const zoom=clamp(lens/(400*exp(state.phi)));
 const strength=amount*(1+(1-fade)*(-.78+1.16*zoom));
 const pose=[0,0,0];
 function point(u,v,alt,b,j,D){
   if(u<0||v<0||u>=w||v>=h)return;
   if(alt){secondary++;if(b)behind++}else primary++;
   if(g&&(o.inspect==='primary'&&alt||o.inspect==='rear'&&(!alt||!b)))return;
   const I=absI[j]+2.5*log10(r2[j]),id=clamp((13.8-I)/4.65)*3;
   let alpha=(.08+.15*id)*strength*min(1,max(.1,(v-80)/140),max(.12,(660-v)/145));
   if(fade)alpha*=max(0,1-fade*(.94*mask(u,v,1010,555,160,57)+.95*mask(u,v,640,562,330,66)));
   if(alpha<.009)return;
   const base=id>1.5?warm:cool,shift=clamp(abs(Math.log(D))*.75),to=D>=1?hot:red;
   const color=b?rear:alt?gold:shift===0?base:shift===1?to:[base[0]+shift*(to[0]-base[0]),base[1]+shift*(to[1]-base[1]),base[2]+shift*(to[2]-base[2])];
   const x=u-.5,y=v-.5,i=floor(x),k=floor(y),p=x-i,q=y-k;
   const l=alpha*((alt?.63:.67)+id*.32+.53*(1-fade))**2*.79;
   if(i<0||k<0||i>=w-1||k>=h-1)return;
   dot(i,k,color,min(.95,l*(1-p)*(1-q)));dot(i+1,k,color,min(.95,l*p*(1-q)));
   dot(i,k+1,color,min(.95,l*(1-p)*q));dot(i+1,k+1,color,min(.95,l*p*q));
 }
 for(let j=0;j<N;j++){
   const k=j*4,x=rays[k],y=rays[k+1],z=rays[k+2],D=rays[k+3];
   if(!g){
     const den=(1-wide*.5)*(x*R[2]+y*U[2]+z*V[2])+wide*.5;
     if(den<=1e-8)continue;
     const m=lens/den;
     point(cx+m*(x*R[0]+y*U[0]+z*V[0]),cy+m*(x*R[1]+y*U[1]+z*V[1]),false,false,j,D);
   }else{
     pose[0]=x;pose[1]=y;pose[2]=z;
     const {primary:a,secondary:s,behind:b}=Optical.map(o,pose);
     if(a)point(a[0],a[1],false,false,j,D*(a[3]??1));
     if(s)point(s[0],s[1],true,b&&s[2]>0,j,D*(s[3]??1));
   }
 }
 M.last={primary,secondary,rear:behind};
 return pixels;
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
Object.assign(M,{field,render,inverse,png});
})(globalThis.Milky);
