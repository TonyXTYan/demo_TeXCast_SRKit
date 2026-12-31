// Read-only instrumented run of the production component.
'use strict';
const fs=require('fs'),assert=require('assert/strict'),path=require('path');
const root=__dirname,read=f=>fs.readFileSync(path.join(root,f),'utf8');
let scene;
global.TeXCast={component:(k,c)=>scene=c};
for(const f of read('intro.tex').match(/script=\{([^}]+)\}/)[1].split(',')){
 if(f==='scene.js'){
   const src=read(f).replace('  instrument(p,A,mount,gauge,','  globalThis.joint={project,mount,ray,p,gauge,F,optics,local,star,focal,signedG,turned,fire};instrument(p,A,mount,gauge,');
   new Function(src)();
 }else if(f==='sky.js'){
   const src=read(f)
    .replace('let size,X,Y,Z;', 'let size,X,Y,Z;globalThis.ij=i+j*sw;')
    .replace('function read(map,x,y,z){','function read(map,x,y,z){if(globalThis.ij%43===0)globalThis.skyDirs.push([globalThis.ij,x,y,z]);');
   assert(src!==read(f)&&src.includes('skyDirs')&&src.includes('ij='));new Function(src)();
 }else require(path.join(root,f));
}
function run(t,full=false,settings={}){
 global.skyDirs=[];
 scene.svg({time:t,...settings},undefined,full?()=>{}:false);
 return global.joint;
}
const {sin,cos,hypot,abs,max,PI}=Math;
const points=[];
for(const x of [-212,-194,-156,-112,-58,0,62,110,154,195,229,241])
 for(let j=0;j<24;j++)points.push([x,91*cos(j*PI/12),103*sin(j*PI/12)]);
for(const z of [230,-230])points.push([-212,-29,z],[-146,-17,z],[-120,-69,z]);
const clock=[];
for(let j=0;j<48;j++)clock.push([36*cos(j*PI/24),60,36*sin(j*PI/24)],[36*cos(j*PI/24),-60,36*sin(j*PI/24)]);
const diff=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const delta=(a,b)=>max(...points.map(q=>diff(a.project(q),b.project(q))),...clock.map(q=>diff(a.mount(q),b.mount(q))));
const around=delta(run(Optical.start-1e-6),run(Optical.start+1e-6));
let jump=0,at=null,last=run(28.4);
for(let i=853;i<=1200;i++){
 const now=run(i/30),d=delta(last,now);if(d>jump){jump=d;at=i/30}
 last=now;
}
console.log({around,jump,at,points:points.length+clock.length});
assert(around<1e-5&&jump<10);
let maxSr=0,maxGr=0,sr=0,gr=0,norm=0,where;
for(const t of [11,12,13,14,15,16,16.5,17.8,18.5,19,20.6,21,21.8,22.6,22.9,23.3,23.5,24,24.5,25.3,26,27,28,28.749,28.75,29,29.8,30.5,31,31.5,32.4,34,39.3,40.3,42.3,44.3,47.3,49.8,52.3,55.3,60.3]){
 const joint=run(t,true),{F,optics,ray}=joint;
 assert(skyDirs.length>600);
 for(const [ij,x,y,z] of skyDirs){
   const px=(ij%320)*4+2,py=Math.floor(ij/320)*4+2;
   norm=max(norm,abs(hypot(x,y,z)-1));
   if(optics.probe){
     const m=Optical.map(optics,[x,-z,y]);
     const err=Math.min(...[m.primary,m.secondary].filter(p=>p).map(p=>diff(p,[px,py])));
     if(err>maxGr){maxGr=err;where=[t,px,py]}
     gr++;
   }else{
     const {n}=SRKit.optics.aberrate([F.phi,0,0],[x,-z,y]);
     maxSr=max(maxSr,diff([px,py],ray(n)));sr++;
   }
 }
}
console.log({maxSr,maxGr,sr,gr,norm,where});
assert(maxSr<1e-5&&maxGr<.001&&norm<1e-7);


// No zoom during the flight. From 13.3 s the angular scale is fixed at 702 px, so the circle of
// stars 90 degrees off the bow in the Galaxy's frame has the radius 2f tan(theta/2) = 2f exp(-phi).
// The exhaust is off while coasting, points astern when the ship speeds up and ahead when it brakes.
let worst=0,least=1e9;
for(let k=400;k<946;k++){
 const {F,ray,star,focal,signedG,turned,fire}=run(k/30),{n}=SRKit.optics.aberrate([F.phi,0,0],[0,1,0]),r=diff(ray(n),star);
 assert.equal(focal,702);
 if(k>=558&&k<=780){worst=max(worst,abs(r/(2*702*Math.exp(-F.phi))-1));least=Math.min(least,r)}
 assert(signedG?turned===signedG<0:fire===0,'exhaust at '+k/30);
 if(k>=507&&k<=692||k>=718&&k<=936)assert(fire===1);
}
console.log({worst,least});assert(worst<1e-6);
