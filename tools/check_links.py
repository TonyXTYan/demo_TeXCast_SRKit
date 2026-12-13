#!/usr/bin/env python3
# Part of the demo course. MIT (see LICENSE).
"""Check the links between lessons on the assembled site (site/, made by ./build.sh):
every lesson's HTML and slides PDF links to the lessons before and after it and to the
contents, and every relative link points to a file that is there.
Run from the repository root:  python3 tools/check_links.py"""
import glob, os, re, sys
from pypdf import PdfReader

site = 'site'
lessons = sorted(os.path.basename(d) for d in glob.glob(f'{site}/lessons/*'))
bad = 0


def report(ok, what):
    global bad
    print(('ok    ' if ok else 'FAIL  ') + what)
    bad += not ok


def pdf_targets(path):
    out = []
    for page in PdfReader(path).pages:
        annots = page.get('/Annots')
        annots = annots.get_object() if hasattr(annots, 'get_object') else annots   # older pypdf
        for a in annots or []:
            act = a.get_object().get('/A') or {}
            act = act.get_object() if hasattr(act, 'get_object') else act
            t = act.get('/F') if act.get('/S') == '/GoToR' else act.get('/URI') if act.get('/S') == '/URI' else None
            if t is not None:
                out.append(str(t))
    return out


for i, name in enumerate(lessons):
    d = f'{site}/lessons/{name}'
    want = ['../../index.html']
    if i > 0:
        want.append(f'../{lessons[i - 1]}/lesson')
    if i + 1 < len(lessons):
        want.append(f'../{lessons[i + 1]}/lesson')
    html = open(f'{d}/lesson.html', encoding='utf-8').read()
    hrefs = re.findall(r'class="tc-link"[^>]*href="([^"]+)"', html)
    pdfs = pdf_targets(f'{d}/lesson.pdf')
    for w in want:
        h = w if w.endswith('.html') else w + '.html'
        p = w if w.endswith('.html') else w + '.pdf'
        report(h in hrefs, f'{name}: HTML links to {h}')
        report(p in pdfs, f'{name}: PDF links to {p}')
    for t in set(hrefs + pdfs):
        if not re.match(r'[a-z]+:', t):
            report(os.path.exists(os.path.normpath(os.path.join(d, t.split('#')[0]))), f'{name}: {t} exists')
sys.exit(1 if bad else 0)
