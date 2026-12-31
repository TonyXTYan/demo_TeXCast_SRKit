// `?bare` fills its window at every size. A frame on a front page is only about 300 × 170, where the rules for a low window apply.
// Usage: NODE_PATH=<where jsdom is> node intro/check-bare.mjs <page.html>
// It reads the cascade by hand (jsdom has no layout): the rules that match, their media queries, specificity and order.
import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const {JSDOM}=createRequire(import.meta.url)('jsdom');
const dom=new JSDOM(readFileSync(process.argv[2],'utf8'),{runScripts:'dangerously',url:'https://example.org/?bare',beforeParse(w){
 Object.assign(w,{matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),WebAssembly,TextDecoder,TextEncoder,ImageData:class{constructor(data){this.data=data}},requestAnimationFrame:()=>0,cancelAnimationFrame(){}});
 w.HTMLCanvasElement.prototype.getContext=()=>({putImageData(){}});w.HTMLMediaElement.prototype.pause=()=>{};
}});
const d=dom.window.document;await new Promise(done=>setTimeout(done,500));
assert(d.documentElement.classList.contains('bare')&&dom.window.LiveScene&&d.querySelector('#studio #cinema #deck .slide'));
const px=x=>parseFloat(x);
const holds=(media,w,h)=>media.split(',').some(q=>q.split(/\band\b/).every(part=>{
 const m=part.trim().match(/^\(?\s*([\w-]+)\s*(?::\s*([^)]+))?\)?$/);assert(m,part);const [,k,v]=m;
 if(k==='max-width')return w<=px(v);if(k==='min-width')return w>=px(v);if(k==='max-height')return h<=px(v);if(k==='min-height')return h>=px(v);
 if(k==='orientation')return (v==='landscape')===(w>h);if(k==='screen'||k==='all')return true;
 if(k==='print'||k==='prefers-reduced-motion'||k==='prefers-color-scheme'||k==='prefers-contrast'||k==='forced-colors')return false;
 throw Error('unknown query '+part);}));
const split=s=>{const out=[];let depth=0,now='';for(const c of s){if(c==='(')depth++;if(c===')')depth--;if(c===','&&!depth){out.push(now);now='';}else now+=c;}return [...out,now];};
const weight=s=>{s=s.replace(/:(?:is|not)\(([^()]*)\)/g,(_,x)=>' '+x.split(',')[0]);
 return [(s.match(/#[\w-]+/g)||[]).length,(s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):[\w-]+/g)||[]).length,(s.match(/(^|[\s>+~])[a-z]\w*/gi)||[]).length];};
function value(el,name,w,h){let best=null,order=0;
 const walk=rules=>{for(const r of rules){
  if(r.media){if(holds(r.media.mediaText,w,h))walk(r.cssRules);continue;}
  if(!r.selectorText||!r.style)continue;order++;const v=r.style.getPropertyValue(name);if(!v)continue;
  for(const s of split(r.selectorText)){let on=false;try{on=el.matches(s.trim());}catch{}if(!on)continue;
   const key=[r.style.getPropertyPriority(name)?1:0,...weight(s),order];
   if(!best||key.reduce((c,x,i)=>c||x-best.key[i],0)>0)best={key,v,s:s.trim()};}}};
 for(const sheet of d.styleSheets)walk(sheet.cssRules);return best;}
let bad=0;
for(const [w,h] of [[240,135],[302,170],[340,191],[390,219],[500,281],[640,360],[900,506],[1280,720],[1366,800],[1920,1080]]){
 for(const [id,name,want] of [['deck','max-width','none'],['deck','width','100%'],['columns','max-width','none'],['columns','padding','0'],['studio','padding','0'],['studio','max-width','none'],['cinema','position','static']]){
  const got=value(d.getElementById(id),name,w,h);
  if(!got||got.v.replace(/0px/g,'0')!==want){bad++;console.log(`${w} × ${h}: #${id} ${name} is ${got?.v} from ${got?.s}`);}
 }}
assert.equal(bad,0,'the scene does not fill its window');console.log('check-bare: ten window sizes, the scene fills each one');process.exit(0);
