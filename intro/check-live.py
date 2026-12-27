"""Exercise the standalone TeXCast sandbox in Chromium with networking disabled."""
from pathlib import Path
import json, os, sys
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parent
url=(Path(sys.argv[1]) if len(sys.argv)>1 else base/'build/release/SRKit-Gravity.html').resolve().as_uri()
init="""() => {
  window.frameNode=()=>document.querySelector('[data-component="lightclock"]');
  window.track=JSON.parse(document.querySelector('#magnetar').dataset.tweens)[0];
  window.readFrame=(node=frameNode())=>{
    const canvas=node.querySelector('canvas'),svg=node.querySelector('svg');
    if(!canvas||!svg||canvas.width<1||canvas.height<1)throw Error('Missing native live layer');
    // Compare rendered pixels too. The HTML string of a canvas omits its contents.
    return {sky:canvas.toDataURL(),ink:svg.outerHTML};
  };
  window.sameFrame=(a,b)=>a.sky===b.sky&&a.ink===b.ink;
  window.same=()=>sameFrame(saved,readFrame())&&stamp===TeXCast.deck.user(0).lightclock.time;
}"""
def verify(page):
    result=page.evaluate("""()=>{
      const t=TeXCast.deck.user(0).lightclock.time,live=readFrame(),fresh=document.createElement('div');
      const inst=TeXCast.components['srkit-intro'].mount(fresh,{time:t},{width:track.w,height:track.h});
      const rendered=readFrame(fresh);
      inst.destroy();
      return [t,live.ink===rendered.ink,live.sky===rendered.sky,!/(NaN|Infinity|undefined)/.test(live.ink)]
    }""")
    assert all(result[1:]),result
    return result[0]
def clocks(page):
    # Sample the exact native event and all five displayed times atomically.
    result=page.evaluate("""()=>{
      const t=TeXCast.deck.user(0).lightclock.time,w=View.clocks(t);
      const fields=['home','blue','violet','earthSeen','source'];
      const values=fields.map(k=>[w[k],document.getElementById(k+'Years').textContent,document.getElementById(k+'Sec').textContent]);
      return [t,values,performance.now()/1000];
    }""")
    t,values,wall=result
    assert t>=34
    for seconds,years,sec in values:
        assert abs(seconds/31557600-float(years.replace(',','')))<=.005
        assert 0<=float(sec)<60 and abs(float(sec)-seconds%60)<.011,(seconds,years,sec)
    return t,[v[0] for v in values],wall

def update(page):
    page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
def event(page,k,x):
    page.locator('#'+k).evaluate("""(el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}))}""",x)
    update(page)
def store(page):
    page.evaluate("()=>{window.saved=readFrame();window.stamp=TeXCast.deck.user(0).lightclock.time}")
def equal(page):
    return page.evaluate("()=>same()")
def edited(page,sky=False):
    assert not equal(page)
    if sky:assert page.evaluate("()=>saved.sky!==readFrame().sky")
    assert page.locator('#reset').is_enabled()
    assert page.evaluate("()=>!/(NaN|Infinity|undefined)/.test(readFrame().ink)")

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME'))
 errors=[]
 for w,h in [(1366,768),(390,844),(844,390)]:
    mobile=w!=1366
    page=browser.new_page(viewport={'width':w,'height':h},has_touch=mobile,offline=True,
                          reduced_motion='reduce' if mobile else 'no-preference')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    page.goto(url);page.wait_for_timeout(150)
    page.evaluate(init)
    assert verify(page)==0
    def action(s):
        loc=page.locator(s)
        if mobile:loc.tap()
        else:loc.click()
        update(page)
    def width():
        assert page.evaluate('()=>document.documentElement.scrollWidth<=innerWidth+1')
        r=page.locator('#deck').bounding_box()
        assert abs(r['width']/r['height']-16/9)<.01,r
    width()
    action('#toggle')
    page.wait_for_function('()=>TeXCast.deck.user(0).lightclock.time>.2')
    action('#deck')
    k=verify(page)
    store(page);page.wait_for_timeout(180);assert equal(page)
    print(w,'paused on unchanged time and geometry',k,flush=True)
    action('button[data-time="10"]')
    assert verify(page)==10
    store(page);action('[data-v="violet"]');edited(page)
    event(page,'beta',.72);edited(page)
    assert '0.694 L' in page.locator('#facts').inner_text()
    event(page,'phase',3.05)
    assert abs(page.evaluate('TeXCast.deck.user(0).lightclock.time')-(104/30+3.05))<1e-9
    action('#reset');assert equal(page)
    action('#enlarge');width();assert equal(page)
    assert page.locator('#study').is_hidden()
    if mobile:action('#enlarge')
    else:page.keyboard.press('Escape')
    assert page.locator('#study').is_visible() and equal(page)
    if not mobile:
        page.locator('#beta').focus();page.keyboard.press('ArrowLeft');update(page)
        assert page.evaluate('TeXCast.deck.user(0).lightclock.beta')==.89
        page.locator('#reset').click()
        assert verify(page)==10
        page.locator('#deck').focus();page.keyboard.press('ArrowRight')
        assert abs(verify(page)-(10+1/30))<1e-8
    action('[data-time="14.6"]');store(page);event(page,'turn',13.007);event(page,'beta',.67);edited(page)
    # Synchronously inspect the first resume draw before the next animation frame.
    assert page.evaluate("""()=>{document.querySelector('#toggle').click();
      const ok=same();document.querySelector('#toggle').click();return ok}""")
    assert equal(page)
    action('[data-time="20.57"]');store(page);event(page,'accel',1.4);edited(page)
    assert page.evaluate('TeXCast.deck.user(0).lightclock.g')==1.4
    event(page,'progress',65);edited(page,sky=True)
    assert abs(page.evaluate('View.variant(.9,1.4).timeAt(TeXCast.deck.user(0).lightclock.time)')-.65)<1e-10
    action('#reset');assert equal(page)
    action('[data-time="23.5"]');store(page)
    action('[data-v="angles"]');width()
    assert equal(page)  # Readout only, same scene.
    assert '13.35°' in page.locator('#facts').inner_text() and '1.65″' in page.locator('#facts').inner_text(),page.locator('#facts').inner_text()
    event(page,'progress',0)
    assert page.locator('#facts').inner_text().count('5.57°')==2
    event(page,'progress',100)
    assert page.locator('#facts').inner_text().count('151.39°')==2
    action('#reset');assert equal(page)
    action('[data-time="33.86"]');width();store(page)
    assert page.evaluate('Milky.last.rear')>0
    action('[data-v="rear"]');edited(page,sky=True)
    action('[data-v="primary"]');edited(page,sky=True)
    event(page,'orbit',-170);event(page,'distance',.65);edited(page,sky=True)
    assert page.evaluate('TeXCast.deck.user(0).lightclock.orbit')==-170
    action('#sample');action('#sample')
    hint=page.locator('#hint').inner_text()
    assert page.locator('#picked').count()==1 and all(part in hint for part in
        ['OGLE-BLG-LPV-221456','100.16°','46.14°','0.98 km']),hint
    assert page.evaluate('Milky.last.rear')==6796,page.evaluate('Milky.last')
    assert page.evaluate("""()=>{const p=document.querySelector('#picked circle');
      return Math.abs(+p.getAttribute('cx')-830.29)<.01&&Math.abs(+p.getAttribute('cy')-339.282)<.01}""")
    action('#reset');assert equal(page)
    action('#guide');assert page.locator('#notes').is_visible()
    if not mobile:
        with page.expect_download() as receipt:action('#dataDownload')
        catalog=json.loads(receipt.value.path().read_text())
        assert len(catalog['navigator']['rows'])==9715
        assert len(catalog['ogle']['rows'])==62680
        assert catalog['ogle']['rows'][5962][-1]==11.793
    page.keyboard.press('Escape')
    assert not page.locator('#notes').is_visible()
    print(w,'frames, signal, burn, parallax, gravity, enlarge, exact reset and resume passed',flush=True)
    # Seeking to the recorded endpoint remains still until explicitly started.
    event(page,'seek',34)
    assert verify(page)==34 and page.locator('#toggle').inner_text()=='Run clocks'
    store(page);page.wait_for_timeout(180);assert equal(page)
    assert page.locator('#arrival').is_visible() and page.locator('#replay').is_visible()
    clocks(page)
    # Cross the end during playback. The film slider stays at 34 while
    # TeXCast time advances and the moving geometry remains live.
    event(page,'seek',33.86);action('#toggle')
    page.wait_for_function('()=>TeXCast.deck.user(0).lightclock.time>34.2')
    assert page.locator('#seek').input_value()=='34'
    t1,v1,wall1=clocks(page)
    store(page)
    page.wait_for_timeout(640)
    t2,v2,wall2=clocks(page)
    dt=t2-t1
    assert dt>.3 and abs(dt-(wall2-wall1))<.4,(dt,wall2-wall1)
    assert page.evaluate("()=>saved.ink!==readFrame().ink&&saved.sky===readFrame().sky")
    # At rest on arrival. Violet is still approaching, hence its received
    # signal runs faster than its Earth-frame simultaneous reading.
    rates=[(b-a)/dt for a,b in zip(v1,v2)]
    expected=[1,1,.19**.5,1,1.9/.19**.5]
    assert all(abs(a-b)<.012 for a,b in zip(rates,expected)),rates
    action('#toggle')
    paused=verify(page)
    assert paused>=t2 and page.locator('#toggle').inner_text()=='Resume'
    store(page);page.wait_for_timeout(180);assert equal(page)
    event(page,'orbit',-89);edited(page,sky=True)
    action('#sample')
    assert page.locator('#picked').count()==1 and clocks(page)[0]==paused
    action('#reset');assert equal(page)
    event(page,'distance',.4);edited(page,sky=True)
    assert page.evaluate("""()=>{document.querySelector('#toggle').click();
      const ok=same();document.querySelector('#toggle').click();return ok}""")
    assert equal(page)
    action('#toggle')
    page.wait_for_function('(t)=>TeXCast.deck.user(0).lightclock.time>t+.12',arg=paused)
    # Exercise the visibility listener without relying on tab focus in a headless host.
    page.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));delete document.hidden}""")
    assert page.locator('#liveTools').is_visible()
    store(page);page.wait_for_timeout(150);assert equal(page)
    action('#back');assert abs(verify(page)-(34-1/30))<1e-8
    action('#forward');assert verify(page)==34
    action('#toggle');page.wait_for_function('()=>TeXCast.deck.user(0).lightclock.time>34.1')
    event(page,'seek',20.57);assert verify(page)==20.57
    assert page.locator('#arrival').is_hidden() and page.locator('#replay').is_hidden()
    event(page,'seek',34);action('#replay')
    assert page.evaluate("()=>TeXCast.deck.user(0).lightclock.time<5")
    action('#deck');assert verify(page)<6
    print(w,'live end, five rates',*[round(r,4) for r in rates], 'pause, resume, edits, hidden, step, seek and replay passed',flush=True)
    if not mobile:
        times=[0,104/30,10.749,10.751,12.6,15.0327,16.5,19.51,20.57,23.5,26.4,29.48,30,30.6,30.601,31.45,32.85,33.8,34]
        for t in times:
            event(page,'seek',t)
            assert abs(verify(page)-t)<1e-8
        action('#replay');page.wait_for_function('()=>TeXCast.deck.user(0).lightclock.time<3')
        page.locator('#deck').focus();page.keyboard.press('Space')
        assert page.locator('#inputs').is_visible()
        action('#toggle');page.emulate_media(reduced_motion='reduce')
        page.wait_for_function('()=>!document.querySelector("#liveTools").hidden')
        page.goto(url+'?t=32.8');page.evaluate(init)
        assert abs(verify(page)-32.8)<1e-9
        print(len(times),'seek samples matched native SVGs and sky pixels. Download, replay, reduced motion and deep link passed.',flush=True)
    page.close()
 browser.close()
 assert not errors,errors
