#!/usr/bin/env python3
"""How much larger the words of a rule diagram may be on a phone: fills the table DGK in src/js/07-diagrams.js.

  python3 tools/build.py && python3 tools/dgk.py     after a diagram was added or its words (Russian or Kazakh) were changed

Every timeline is drawn with larger and larger words until two of them touch or one leaves the picture; the smaller result of the two languages is kept.
Diagrams made of boxes are not here: on a phone they are real boxes (dgBoxes). Needs Playwright, like the tests."""
import asyncio, json, os, re
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.path.join(ROOT, 'src', 'js', '07-diagrams.js')
FIT = r"""([k,ax])=>{const o=[];for(const s of document.querySelectorAll('svg.dg-n')){s.style.setProperty('--k',k);const H=s.viewBox.baseVal.height,T=[...s.querySelectorAll(ax?'text':'text:not(.dg-m)')].map(t=>{const b=t.getBBox();return{l:b.x,r:b.x+b.width,t:b.y+b.height*.06,b:b.y+b.height*.92}});
 let bad=T.some(b=>b.l<4||b.r>636||b.t<-2||b.b>H+2);for(let i=0;i<T.length&&!bad;i++)for(let j=i+1;j<T.length;j++)if(Math.min(T[i].r,T[j].r)-Math.max(T[i].l,T[j].l)>-6&&Math.min(T[i].b,T[j].b)-Math.max(T[i].t,T[j].t)>0){bad=true;break;}
 if(!bad)o.push(s.dataset.c);}return o}"""


async def main():
    best = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        for page in ('index.html', 'kk.html'):
            html = open(os.path.join(ROOT, 'dist', 'site', page), encoding='utf-8').read()
            js = html[html.index('const DGN=400;'):]; js = js[:js.index('/* ================= lesson (theory) v2')]
            pg = await b.new_page(viewport={'width': 390, 'height': 800}); await pg.goto('file://' + os.path.join(ROOT, 'dist', 'site', page))
            await pg.evaluate("(()=>{const st=[...document.querySelectorAll('style')];document.body.innerHTML='<main id=x style=\"width:330px\"></main>';st.forEach(x=>document.body.appendChild(x))})()")
            await pg.evaluate("js=>{const f=new Function('esc','nbs',js+';return Object.keys(DIAGS).map(c=>[c,diagHTML(c)])');const r=f(x=>x,x=>x);document.querySelector('#x').innerHTML=r.map(([c,h])=>h.replace(/class=\"dg dg-n( na)?\"/,'class=\"dg dg-n\" data-c=\"'+c+'\"')).join('')}", js)
            await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(400); mine = {}
            for n in range(100, 150, 4):
                for ax in (True, False):
                    for c in await pg.evaluate(FIT, [n / 100, ax]):
                        mine[c, ax] = n / 100
            for c in await pg.evaluate("[...document.querySelectorAll('svg.dg-n')].map(s=>s.dataset.c)"):
                for ax in (True, False):
                    best[c, ax] = min(best.get((c, ax), 9), mine.get((c, ax), 1))
        await b.close()
    s = open(SRC, encoding='utf-8').read()
    # «прошлое» and «будущее» under the axis go away where they stop the other words from growing: a minus says so
    t = 'const DGK={' + ','.join(f'{c}:{-best[c, False]:g}' if best[c, False] > k + .15 else f'{c}:{k:g}' for (c, ax), k in best.items() if ax and max(k, best[c, False]) > 1) + '};'
    s = re.sub(r'const DGK=\{[^}]*\};', t, s, count=1); open(SRC, 'w', encoding='utf-8').write(s); print(t)
asyncio.run(main())
