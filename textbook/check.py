"""Offline content, interaction and layout checks. Requires Playwright and Chromium."""
from pathlib import Path
import os,base64,shutil
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from lxml import html
out=Path('build')
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
doc=html.parse(str(out/'relativity.html')).getroot()
ids=doc.xpath('//@id')
assert len(set(ids))==len(ids)
for dest in doc.xpath('//a[starts-with(@href,"#")]/@href'):
    assert dest[1:] in ids,dest
assert len(doc.find_class('plate'))==12
assert len(doc.find_class('jump'))==32
assert len(doc.find_class('tc-margintoc'))==8
assert not doc.find_class('ltx_ERROR')
assert base64.b64decode(doc.xpath('//a[@download]/@href')[0].split(',')[1])==(out/'relativity.pdf').read_bytes()
print(len(ids),'unique IDs,',len(doc.xpath('//math')),'math expressions')
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1370,'height':875},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto('http://127.0.0.1:%d/build/relativity.html'%server.server_port)
    # Test the palette independently of browser theme. Remember white across reloads.
    def background():
        return page.evaluate("getComputedStyle(document.body).backgroundColor")
    page.click('.preferences summary')
    page.select_option('#theme','light')
    page.select_option('#background','white')
    assert background()=='rgb(255, 255, 255)'
    page.reload()
    page.wait_for_selector('.window.vector')
    assert page.input_value('#background')=='white'
    page.select_option('#theme','dark',force=True)
    assert background()=='rgb(23, 28, 30)'
    page.select_option('#theme','light',force=True)
    page.select_option('#background','paper',force=True)
    assert background()=='rgb(255, 254, 250)'
    assert page.evaluate("""() => [...document.querySelectorAll('.vector svg > rect:first-of-type')].every(el=>getComputedStyle(el).fill===getComputedStyle(document.body).backgroundColor)""")
    assert page.locator('article .probe').count()==5
    for plate in page.locator('article .plate:has(.probe)').all():
        box=plate.locator('.window')
        box.focus()
        box.press('Shift+ArrowRight')
        box.press('Shift+ArrowUp')
        assert '1.00 ly' in plate.locator('.probe').inner_text()
        assert '1.00 yr' in plate.locator('.probe').inner_text()
        box.press('Escape')
    page.context.set_offline(True)

    page.screenshot(path='build/start.png')
    page.click('.outline summary')
    page.click('.outline a[href="#Ch5"]')
    page.wait_for_timeout(200)
    page.screenshot(path='build/galaxy.png')
    page.click('.outline a[href="#Ch5.S3"]')
    page.wait_for_timeout(170)
    page.screenshot(path='build/lab.png')
    for i in range(1,9):
        x=page.locator('#Ch%d .experiment'%i)
        old=x.locator('output').inner_text()
        print(i,old.replace('\n',' '))
        x.locator('input').press('End')
        new=x.locator('output').inner_text()
        assert old!=new and 'NaN' not in new
        x.locator('input').press('Home')
        assert 'NaN' not in x.locator('output').inner_text()
        x.locator('.reset').click()
        assert x.locator('output').inner_text()==old
        old_art=x.locator('svg').inner_html()
        x.locator('.sweep').click()
        page.wait_for_timeout(350)
        assert x.locator('svg').inner_html()!=old_art
        assert x.locator('.sweep').inner_text()=='Pause'
        x.locator('.sweep').click()
        paused=x.locator('input').input_value()
        page.wait_for_timeout(50)
        assert x.locator('input').input_value()==paused
        x.locator('.reset').click()
        assert x.locator('output').inner_text()==old
    page.click('#exercise1A a')
    assert page.url.endswith('#answer1A')
    page.click('#answer1A a')
    assert page.url.endswith('#exercise1A')
    for i,plate in enumerate(page.locator('article .plate').all()):
        plate.locator('.next').click()
        plate.locator('.window.live').wait_for(timeout=4000)
        assert plate.locator('.step').inner_text().startswith('1 /')
        plate.locator('.prev').click()
        if i==0:
            plate.locator('.zoom').click()
            page.locator('dialog .window.live').wait_for(timeout=4000)
            assert page.locator('dialog .probe').count()==1
            page.keyboard.press('Escape')
            assert not page.locator('dialog').is_visible()
    for w in (1440,1090,900,785,390,320):
        page.set_viewport_size({'width':w,'height':840})
        page.wait_for_timeout(120)
        report=page.evaluate("""() => {
          let bad=[];
          for (const el of document.querySelectorAll('article :is(.experiment,.ltx_note,.ltx_eqn_table,.ltx_table,.ltx_p,.tc-margintoc,.ltx_title, .plate)')) {
            const r=el.getBoundingClientRect();
            if (r.x< -1 || r.right>innerWidth+1 || (!el.matches(".ltx_title_chapter,.ltx_p:has(.ltx_note,.tc-margintoc)") && el.scrollWidth > el.clientWidth+3)) bad.push([el.id||el.className,el.scrollWidth-el.clientWidth]);
          }
          return [document.documentElement.scrollWidth, bad];
        }""")
        print(w,report)
        assert report[0]<=w and not report[1],report
        if w==390:
            page.click('.outline summary')
            page.click('.outline a[href="#Ch3.S3"]')
            assert not page.locator('.outline').evaluate('(e)=>e.open')
            page.wait_for_timeout(150)
            page.screenshot(path='build/phone.png')
    # Test label bounds for every step on a small phone with large reader text.
    page.select_option('#size','larger',force=True)
    page.wait_for_timeout(100)
    issues=page.evaluate('''() => {
        const issues=[];
        for (const plate of document.querySelectorAll('article .plate')) {
            const steps=Number(plate.querySelector('.step').textContent.split('/')[1]);
            for(let s=0;s<steps;s++) {
                plate.querySelector('.next').click();
                const svg=plate.querySelector('svg'), view=svg.getBoundingClientRect();
                const labels=[];
                for(const t of svg.querySelectorAll('text')) {
                    const r=t.getBoundingClientRect();
                    if(!r.width)continue;
                    const name=plate.dataset.art+'/'+(s+1)+' '+t.textContent;
                    if(r.left<view.left-.5||r.right>view.right+.5||r.top<view.top-.5||r.bottom>view.bottom+.5)issues.push([name,'clipped']);
                    if(parseFloat(getComputedStyle(t).fontSize)*svg.getScreenCTM().a<11)issues.push([name,'tiny']);
                    for(const [prev,v] of labels) {
                        if(v===t.textContent)continue;
                        if(Math.min(prev.right,r.right)-Math.max(prev.left,r.left)>1 &&
                           Math.min(prev.bottom,r.bottom)-Math.max(prev.top,r.top)>2.2)issues.push([name,v]);
                    }
                    labels.push([r,t.textContent]);
                }
            }
        }
        return issues;
    }''')
    assert not issues,issues
    # Reduced motion skips every transition, including fast stepping above.
    old_frame='.window.vector > svg[aria-hidden="true"]'
    assert page.locator(old_frame).count()==0
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("""() => {
        const auto = document.querySelector('#animate');
        if (auto.checked) auto.click();
    }""")
    # Freeze every crossfade partway through. Repeated taps must keep only two sheets.
    count=page.evaluate("""() => {
        let count=0;
        for (const plate of document.querySelectorAll('article .plate')) {
            const n=Number(plate.querySelector('.step').textContent.split('/')[1]);
            for(let i=0;i<n;i++) {
                plate.querySelector('.next').click();
                const frames=plate.querySelectorAll('.window > svg');
                if (frames.length!==2 || frames[1].getAttribute('aria-hidden')!=='true')
                    throw Error('Wrong layers on '+plate.dataset.art);
                const fade=frames[0].getAnimations()[0];
                fade.pause();
                fade.currentTime=150;
                const opacity=Number(getComputedStyle(frames[0]).opacity);
                if (!(opacity>0 && opacity<1) || getComputedStyle(frames[1]).opacity!=='1')
                    throw Error('Missing fade on '+plate.dataset.art);
                count++;
            }
            plate.querySelector('.window > svg').getAnimations()[0].finish();
        }
        return count;
    }""")
    assert count==45
    page.wait_for_function("sel=>!document.querySelector(sel)",arg=old_frame)
    first=page.locator('article .plate').first
    first.locator('.prev').click()
    first.locator('.zoom').click()
    assert page.locator('dialog .window > svg').count()==1
    page.click('dialog .next')
    page.wait_for_selector('dialog '+old_frame, state='attached',timeout=1500)
    page.keyboard.press('Escape')
    first.locator('.play').click()
    page.wait_for_selector('article '+old_frame, state='attached',timeout=4500)
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("sel=>!document.querySelector(sel)",arg=old_frame)
    print('Passed 45 crossfades, reverse, zoom, autoplay and reduced motion.')
    assert not errors,errors
    browser.close()
server.shutdown()
