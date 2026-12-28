// Optional recorded transport. The live component always owns pauses,
// experiments, single frame steps and the open-ended clocks at arrival.
const film=embedded?null:document.createElement('video');
if(film){
film.id='recording';film.muted=true;film.playsInline=true;film.preload='metadata';
film.setAttribute('aria-hidden','true');film.disablePictureInPicture=true;
film.style.cssText='position:absolute;inset:0;z-index:20;width:100%;height:100%;pointer-events:none;object-fit:contain;opacity:0';
root.appendChild(film);
film.src='MOVIE_URL';
}
let decoding=false,request=null,run=0;
const instant=pts=>Math.max(0,Math.min(end,(Math.round(pts*30)-1)/30));
function detach(){
 run++;decoding=false;
 if(!film)return;
 if(request!==null)film.cancelVideoFrameCallback(request);
 request=null;film.onended=null;film.onerror=null;film.pause();film.style.opacity=0;
}
function projection(){
 if(!film||time>=end-1/30||!film.requestVideoFrameCallback||film.error)return false;
 const seq=++run,start=time;
 decoding=true;
 const useLive=done=>{
   if(!playing||!decoding||seq!==run)return;
   detach();
   if(done)time=end;
   display();panel();origin=time;epoch=performance.now();
   raf=requestAnimationFrame(frame);
 };
 const show=(now,meta)=>{
    if(!playing||!decoding||seq!==run)return;
    const t=instant(meta.mediaTime);
    if(!film.seeking&&t>=time-1e-8&&t<end){
      time=t;transport();
      film.style.opacity=1;
    }
    request=film.requestVideoFrameCallback(show);
 };
 film.onerror=()=>useLive(false);
 film.onended=()=>useLive(true);
 film.currentTime=start===0?0:(Math.ceil(start*30-1e-7)+1)/30;
 request=film.requestVideoFrameCallback(show);
 $('mode').textContent='Recorded film · 30 fps';
 film.play().catch(()=>useLive(false));
 return true;
}
