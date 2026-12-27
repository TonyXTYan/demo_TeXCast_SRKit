// Export the editable native poster. Use film.js for the movie.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const here=new URL('.',import.meta.url), out=new URL('build/',here);
mkdirSync(out,{recursive:true});
const registry={}, env={Math,TeXCast:{component:(n,c)=>registry[n]=c}};
env.globalThis=env;
for(const f of readFileSync(new URL('intro.tex',here),'utf8').match(/script=\{([^}]+)\}/)[1].split(','))runInNewContext(readFileSync(new URL(f,here),'utf8'),env,{filename:f});
const comp=registry['srkit-intro'];assert.equal(typeof comp.svg,'function');assert.equal(typeof comp.mount,'function');
const frame=t=>comp.svg({time:t},{width:160,height:90}).replace('width="160mm" height="90mm"','width="1280" height="720"');
const poster=frame(33.9);
assert.ok(!/NaN|Infinity/.test(poster.replace(/base64,[^"]+/g,'')));
writeFileSync(new URL('intro-poster.svg',out),poster);
