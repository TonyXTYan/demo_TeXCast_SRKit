// Linked diagrams and experiments in c = 1 units, using the constants of figures/src/l05.rs.
(() => {
  const g = 9.80665 * 31557600 / 299792458;
  const gamma = v => 1/Math.sqrt(1-v*v);
  const f = x => x.toLocaleString('en-US',{maximumFractionDigits:2,minimumFractionDigits:2});
  const yr = x => f(x)+' yr', ly = x => f(x)+' ly', speed = v => f(v)+' c';
  // heading, instructions, quantity, slider limits and initial value, display, results
  const labs = [
    ['Ten station years','Compare the outgoing clock with the date its report reaches home.',
      'Ship speed',0,.99,.01,.6,speed,v=>[
        ['Distance',ly(10*v)],['Time aboard',yr(10/gamma(v))],['Report arrives',yr(10+10*v)]]],
    ['Two flashes','Reverse the velocity. Watch which lamp fires first in ship coordinates.',
      'Velocity',-.95,.95,.01,.6,speed,v=>[
        ['Left flash',yr(gamma(v)*(2+3*v))],['Right flash',yr(gamma(v)*(2-3*v))],['First',v>0?'Right':v<0?'Left':'Together']]],
    ['At the turn','Keep the star 3 ly away. Compare the two dates assigned to home.',
      'Cruising speed',.1,.99,.01,.6,speed,v=>[
        ['Just before',yr(3/v-3*v)],['Just after',yr(3/v+3*v)],['Change',yr(6*v)]]],
    ['Chasing the ship','Send a pulse from home during an endless one-gravity burn.',
      'Send date',0,1.3,.01,.5,yr,u=>[
        ['Limiting date',yr(1/g)],['Received aboard',g*u>=1?'Never':yr(-Math.log1p(-g*u)/g)]]],
    ['One gravity','Move one decade at a time on the logarithmic distance scale.',
      'Distance',0,7,.01,5,z=>ly(10**z),z=>{
        const d=10**z, t=Math.sqrt(d*d+4*d/g);
        return [['Ship',yr(2*Math.acosh(1+g*d/2)/g)],['Galaxy',yr(t)],['Radio reply home',yr(t+d)]];
      }],
    ['A sideways star','Start with a star at 90° in the Galaxy frame and a line at 500 nm.',
      'Ship speed',0,.99,.01,.9,speed,v=>[
        ['Angle aboard',f(180*Math.acos(v)/Math.PI)+'°'],['Wavelength',f(500/gamma(v))+' nm']]],
    ['Radar on a circle','Maintain one gravity and change the radius of the orbit.',
      'Radius',1,200,1,100,ly,r=>{
        const k=Math.sqrt(1+g*r);
        return [['Lorentz factor',f(k)],['Radar distance',ly(r/k)],['Echo delay',yr(2*r/k)]];
      }],
    ['A trip with a turn','Compare dates assigned to home during the outbound leg of Chapter 3.',
      'Ship clock',0,4,.05,3.2,yr,t=>[
        ['Telescope',yr(t/2)],['Galaxy',yr(1.25*t)],['Outbound frame',yr(.8*t)],
        ['Radar',yr(t<=2.5?.8*t:2*t-3)]]]
  ];
  const scenes=courseScenes(g,gamma);
  const descriptions=[
    'Blue dots mark years on the ship. The gold diagonal follows light.',
    'The height of each dot is its flash time in the moving frame.',
    'Pink lines show the two home dates assigned at the turn. Each trip fills the vertical scale.',
    'The pulse leaves the blue home line. The pink curve traces the ship.',
    'The dot follows the logarithmic distance chart.',
    'The gold ring tracks stars that began sideways. Forward is at the centre.',
    'The blue arc shows how far the ship turns during the echo. Radius uses a square-root scale.',
    'Each marker gives a date at home in years.'
  ];
  const watching=new IntersectionObserver(entries=>{
    for(const entry of entries) if(!entry.isIntersecting) entry.target.querySelector('.sweep[aria-pressed=true]')?.click();
  });
  const animate=document.querySelector('#animate');
  const stopAll=()=>document.querySelectorAll('.sweep[aria-pressed=true]').forEach(button=>button.click());
  animate.addEventListener('change',()=>{if(!animate.checked)stopAll()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll()});
  document.querySelectorAll('.experiment').forEach(box=>{
    const index=Number(box.dataset.number)-1;
    const [heading,note,name,min,max,step,value,format,calculate]=labs[+box.dataset.number-1];
    box.innerHTML='<strong></strong><small></small><svg class="scene" role="img" viewBox="0 0 256 184"></svg><small class="explain"></small><label><span></span><input type="range"></label><span class="actions"><button class="sweep" type="button" aria-pressed="false">Play</button><button type="button" class="reset">Reset</button></span><output></output>';
    const slider=box.querySelector('input');
    box.querySelector('strong').textContent=heading;
    box.querySelector('small').textContent=note;
    Object.assign(slider,{min,max,step,value});
    const scene=box.querySelector('.scene'), play=box.querySelector('.sweep');
    box.querySelector('.explain').textContent=descriptions[index];
    scene.setAttribute('aria-label',descriptions[index]);
    const resize=()=>scene.style.fontSize=Math.min(17,Math.max(11,13*256/scene.clientWidth))+'px';
    new ResizeObserver(resize).observe(scene);
    let frame,started;
    function stop(){
      cancelAnimationFrame(frame);
      started=null;
      play.textContent='Play';
      play.setAttribute('aria-pressed','false');
      box.querySelector('output').setAttribute('aria-live','polite');
    }
    function sweep(now){
      if(started===null)started=now-6500*(slider.valueAsNumber-min)/(max-min);
      const phase=((now-started)/6500)%2;
      slider.value=min+(max-min)*(1-Math.abs(1-phase));
      render();
      frame=requestAnimationFrame(sweep);
    }
    play.onclick=()=>{
      if(play.getAttribute('aria-pressed')==='true')return stop();
      stopAll();
      play.textContent='Pause';
      play.setAttribute('aria-pressed','true');
      box.querySelector('output').setAttribute('aria-live','off');
      started=null;
      frame=requestAnimationFrame(sweep);
    };
    box.querySelector('.reset').onclick=()=>{stop();slider.value=value;render()};
    function render(){
      const val=slider.valueAsNumber;
      scene.innerHTML=scenes[index](val);
      box.querySelector('label span').textContent=name+' · '+format(val);
      slider.setAttribute('aria-valuetext',format(val));
      box.querySelector('output').innerHTML=calculate(val).map(([k,v])=>'<span class="row">'+k+'<b>'+v+'</b></span>').join('');
    }
    slider.oninput=()=>{stop();render()};
    slider.onpointerdown=stop;
    watching.observe(box);
    render();
    box.hidden=false;
  });
})();
