"""Offline 30 fps player ↔ TeXCast transition. Tests a saved Watch HTML."""
from pathlib import Path
import os,sys,json
from playwright.sync_api import sync_playwright
src=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'build/release/SRKit-Watch.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'))
 for width,height in [(1366,768),(390,844)]:
  mobile=width<500
  page=b.new_page(viewport={'width':width,'height':height},has_touch=mobile,offline=True,reduced_motion='reduce' if mobile else 'no-preference')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(src.resolve().as_uri()+'?t=0')
  page.wait_for_selector('#toggle')
  page.evaluate("""()=>{
   window.m=document.querySelector('#recording');window.v=()=>TeXCast.deck.user(0).lightclock.time;
   window.presented=[];window.mode=()=>document.querySelector('#mode').textContent;
   const draw=(now,meta)=>{presented.push(meta.mediaTime);m.requestVideoFrameCallback(draw)};
   m.requestVideoFrameCallback(draw)
  }""")
  def action(s):
    if mobile:page.locator(s).tap()
    else:page.locator(s).click()
  def seek(t):page.locator('#seek').evaluate('(el,t)=>{el.value=t;el.dispatchEvent(new Event("input",{bubbles:true}))}',t)
  def running():page.wait_for_function("()=>m.style.opacity==='1'&&!m.paused&&mode().includes('Recorded')",timeout=18000)
  assert page.evaluate('()=>m.paused&&v()===0')
  for t in ([0,10.1,14.5,20.22,23.4,31.7] if not mobile else [0,20.44,32.22]):
    seek(t);action('#toggle');running()
    page.wait_for_timeout(250)
    action('#toggle')
    stats=page.evaluate("""()=>{
       const s=v();
       return [s,m.paused,m.style.opacity,presented.some(t=>Math.abs((Math.round(t*30)-1)/30-s)<.00001),mode(),m.currentTime,document.getElementById('chapter').innerText];
    }""")
    print(width,t,stats,flush=True)
    assert stats[0]>=t and stats[0]<t+2.5 and stats[1:4]==[True,'0',True],stats
    assert abs(stats[0]-stats[5])<.3
    assert 'Paused' in stats[4]
    if 22<=stats[0]<28:
      page.locator('#accel').evaluate('e=>{e.value=1.4;e.dispatchEvent(new Event("input",{bubbles:true}))}')
      page.wait_for_function('()=>TeXCast.deck.user(0).lightclock.g===1.4')
      action('#toggle');running();action('#toggle')
      assert page.evaluate('()=>!TeXCast.deck.user(0).lightclock.g')
  seek(41.2);action('#toggle');running()
  page.wait_for_function('()=>v()>42.1',timeout=15000)
  assert page.evaluate('()=>m.paused&&m.style.opacity==="0"&&mode().includes("Live")')
  action('#toggle')
  paused=page.evaluate('v()');page.wait_for_timeout(230);assert paused==page.evaluate('v()')
  action('#toggle');page.wait_for_function('t=>v()>t+.1',arg=paused)
  action('#replay');running()
  page.wait_for_function('()=>m.currentTime<3');page.wait_for_timeout(250)
  action('#toggle')
  assert 0<page.evaluate('v()')<3
  assert not errors,errors
  print(width,'Recorded playback, synchronized pause, reset on resume, post-film orbit, paused time and replay passed',flush=True)
  page.close()
 b.close()
