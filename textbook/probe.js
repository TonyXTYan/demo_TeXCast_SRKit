// Read coordinates directly from the rendered SR Kit tick marks. The last
// step of the flashes sequence uses a different inertial frame.
(() => {
  function calibrate(svg, axis, dim) {
    const g=svg.querySelector('.axis.'+axis);
    const ticks=g.querySelectorAll('line'), labels=g.querySelectorAll('text');
    const pos=i=>Number(ticks[i].getAttribute(dim+'1'));
    const num=i=>Number(labels[i].textContent.replace('−','-'));
    const m=(num(1)-num(0))/(pos(1)-pos(0)), b=num(0)-pos(0)*m;
    return {value:p=>m*p+b,position:v=>(v-b)/m};
  }
  const hint='Point or use arrow keys to read coordinates';
  function attach(plate) {
    const box=plate.querySelector('.window'), svg=box.querySelector('svg');
    if(!svg?.querySelector('.axis.x'))return;
    const frame=svg.querySelector('.frame').getBBox();
    const X=calibrate(svg,'x','x'), T=calibrate(svg,'t','y');
    const prime=svg.querySelector('.axis.x .axis-title').textContent.includes('′')?'′':'';
    let out=plate.querySelector('.probe');
    if(!out) {
      out=document.createElement('span');
      out.className='probe';
      box.after(out);
    }
    out.textContent=hint;
    box.tabIndex=0;
    box.setAttribute('role','group');
    box.setAttribute('aria-label','Spacetime chart. '+hint+'. Escape clears the marker.');
    const mark=document.createElementNS(svg.namespaceURI,'path');
    mark.setAttribute('class','crosshair');
    svg.append(mark);
    let x=0,t=0;
    function update(a,b) {
      const u=Math.max(frame.x,Math.min(frame.x+frame.width,X.position(a)));
      const v=Math.max(frame.y,Math.min(frame.y+frame.height,T.position(b)));
      x=X.value(u); t=T.value(v);
      const f=q=>Math.abs(q)<.005?'0.00':q.toFixed(2);
      out.textContent='x'+prime+' = '+f(x)+' ly     t'+prime+' = '+f(t)+' yr';
      mark.setAttribute('d','M'+frame.x+' '+v+'h'+frame.width+' M'+u+' '+frame.y+'v'+frame.height);
    }
    function point(e) {
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      update(X.value(p.x),T.value(p.y));
    }
    function clear(){
      mark.removeAttribute('d');
      box.setAttribute('aria-label','Spacetime chart. '+hint+'. Escape clears the marker.');
      out.textContent=hint;
      x=t=0;
    }
    function pause(){
      const button=plate.querySelector('.play');
      if(!button.hasAttribute('data-stopped'))button.click();
    }
    box.onpointermove=e=>{if(e.pointerType==='mouse')point(e)};
    box.onpointerleave=e=>{if(e.pointerType==='mouse' && document.activeElement!==box)clear()};
    box.onclick=e=>{pause();point(e)};
    box.onblur=clear;
    box.onkeydown=e=>{
      if(e.key==='Escape'){clear();return}
      const d=e.shiftKey?1:.1;
      const vector={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,d],ArrowDown:[0,-d]}[e.key];
      if(!vector)return;
      e.preventDefault();
      pause();
      update(x+vector[0],t+vector[1]);
      box.setAttribute('aria-label',out.textContent);
    };
  }
  document.querySelectorAll('.plate').forEach(attach);
  document.addEventListener('texcast:step',e=>attach(e.target));
})();
