// The film's frames without a browser, from the same component SVG as the poster and PDF.
// node film.mjs OUT [part parts], for example four at once with parts 0 to 3 of 4. Then
//   ffmpeg -framerate 30 -i OUT/%04d.png -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p \
//     -c:v libx264 -preset slow -crf 20 -tune animation -colorspace bt709 -color_primaries bt709 \
//     -color_trc bt709 -movflags +faststart -an SRKit-Gravity.mp4
// Frame 0 repeats the first instant, as TeXCast's film.js does, so frame n shows (n-1)/30 s.
import {readFileSync,writeFileSync,mkdirSync,rmSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const [out,part=0,parts=1]=process.argv.slice(2),require=createRequire(import.meta.url);
let component;
globalThis.TeXCast={component:(name,c)=>component=c};
for(const f of readFileSync(new URL('intro.tex',import.meta.url),'utf8').match(/script=\{([^}]+)\}/)[1].split(','))require('./'+f);
const last=Math.round(View.film*30),share=Math.ceil((last+1)/parts);
mkdirSync(out,{recursive:true});
for(let k=part*share;k<=Math.min(last,(+part+1)*share-1);k++){
 const name=n=>resolve(out,String(n).padStart(4,'0')),svg=name(k+1)+'.svg';
 writeFileSync(svg,component.svg({time:k/30},{width:160,height:90}).replace('width="160mm" height="90mm"','width="1280" height="720"'));
 execFileSync('rsvg-convert',['--unlimited',svg,'-o',name(k+1)+'.png']);
 rmSync(svg);
 if(k===0)copyFileSync(name(1)+'.png',name(0)+'.png');
}
