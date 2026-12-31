// Read-only instrumented run of the production component.
'use strict';
const fs=require('fs'),assert=require('assert/strict'),path=require('path');
const root=__dirname,read=f=>fs.readFileSync(path.join(root,f),'utf8');
let scene;
global.TeXCast={component:(k,c)=>scene=c};
for(const f of read('intro.tex').match(/script=\{([^}]+)\}/)[1].split(',')){
 if(f==='scene.js'){
   const src=read(f).replace('  instrument(p,A,mount,gauge,','  globalThis.joint={project,mount,ray,p,gauge,F,optics,local};instrument(p,A,mount,gauge,');
   new Function(src)();
 }else if(f==='sky.js'){
   const src=read(f)
    .replace('let size,X,Y,Z;', 'let size,X,Y,Z;globalThis.ij=top?1:(i+j*sw);') // the first view only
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
const around=delta(run(30.6-1e-5),run(30.6+1e-5));
let jump=0,at=null,last=run(30.3);
for(let i=910;i<=1020;i++){
 const now=run(i/30),d=delta(last,now);if(d>jump){jump=d;at=i/30}
 last=now;
}
console.log({around,jump,at,points:points.length+clock.length});
assert(around<1e-5&&jump<10);
let maxSr=0,maxGr=0,sr=0,gr=0,norm=0,where;
for(const t of [11,12,13,14,15,16,16.5,17.8,18.5,19,20.6,21,21.8,22.6,22.9,23.3,23.5,24,24.5,25.3,26,27,28,29.8,30.599,30.6,30.7,31,31.5,31.9,32.4,33,33.5,34]){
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
