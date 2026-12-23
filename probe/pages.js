// the still pages as stills.js writes them, plus a log of frames against the page's clock
const fs = require('fs'), path = require('path'), S = path.resolve('vendor/TeXCast/tools/html') + '/';
const src = fs.readFileSync(S + 'stills.js', 'utf8').replace(/\nmain\(\);\s*$/, '\nmodule.exports={chromePage,readManifest,Tween};\n').replace(/__dirname/g, JSON.stringify(S)).replace(/require\('\.\//g, "require('" + S);
fs.writeFileSync('/tmp/mod.js', src); const M = require('/tmp/mod.js');
const log = `<script>(()=>{let n=0;const R=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>R(t=>{n++;if(n<4||n%50===0)console.log('frame',n,'raf',Math.round(t),'now',Math.round(performance.now()));const a=Date.now();f(t);});
addEventListener('load',()=>console.log('load now',Math.round(performance.now()),'frames',n));})();</script>`;
for (const r of M.readManifest('probe/deck.jsonl').filter(r => r.kind === 'component')) for (let s = 1; s <= 2; s++)
  fs.writeFileSync(`/tmp/${r.tween}-${s}.html`, M.chromePage(r, M.Tween.values(r.tracks, s, M.Tween.durations([])), 'lessons/05-galaxy', Math.round(r.w * 8), Math.round(r.h * 8)).replace('<head>', '<head>' + log));
