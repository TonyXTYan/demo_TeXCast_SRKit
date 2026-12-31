// The magnitude limits in map.js: at 41 places along the flight, the limit that draws
// as many stars as H = 4.5 draws at the Sun. node make-limits.cjs [--check]
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
global.TeXCast={component(){}};
for(const f of ['galaxy','map'])require(path.join(__dirname,f+'.js'));
const G=Galactic,kept=G.limits.slice();
for(let i=0;i<kept.length;i++)G.limits[i]=4.5;
const depth=x=>{
 const s=G.stars(x),V=[];
 for(let i=0;i<s.n;i++){const [X,Y,Z,M,A]=s.data.subarray(7*i,7*i+5);V.push(M+A*G.VEIL+5*Math.log10(Math.hypot(X-s.at,Y,Z)/G.TEN))}
 return V.sort((a,b)=>a-b);
};
const want=depth(0).length,out=[];
for(let i=0;i<41;i++){const V=depth(Target[0]*i/40);out.push(V.length<want?4.5:Math.round(V[want-1]*1000)/1000)}
console.log(want,JSON.stringify(out));
if(process.argv.includes('--check'))assert.deepEqual(out,kept);
