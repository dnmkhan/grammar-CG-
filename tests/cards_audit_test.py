"""Card audit for units 1–15 (issue #1): structural checks + the real judge() in the built app.

Checks every card of units 1–15, including the ones generated from lesson examples:
  * every listed answer is accepted by judge() (no broken alternatives);
  * a listed wrong answer (`w`) is never accepted; in «find the error» the original sentence is never accepted;
  * choice cards: k is valid, options are distinct, `ow` matches the options;
  * gap cards: `full` = the task with the first answer filled in, `...` parts = number of gaps;
  * regression lists: correct variants found in the audit are accepted, typical mistakes stay wrong.
"""
import os, sys, re, json, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright

UNITS = [str(i) for i in range(1, 16)]

# correct answers that must be accepted (card id -> answers); found in the audit of units 1–15
MUST_ACCEPT = {
    'cbc4e1ca': ['What do you do on weekends?', 'What do you do on the weekend?', 'What do you do at the weekend?'],
    'e70672f1': ['How often do you go swimming?'],
    '7e9c36f3': ["I don't understand that question."],
    '027d21af': ["I usually drink tea, but I'm drinking coffee today."],
    '8de86b44': ["Usually I work from home, but this week I'm working in the office."],
    '35eaf2f3': ['I was sleeping when you rang.', 'When you phoned, I was sleeping.'],
    'b1a4e6a0': ['The phone rang while I was cooking.'],
    'e0a964cd': ['Did you eat yet?', 'Did you already eat?'],
    '4e6293f5': ["I can't find my phone. Did you see it?"],
    '7651ae91': ["I've been studying English for four years."],
    '57dc4b91': ["I've fixed my laptop — now it works.", "I've repaired the laptop — it works now."],
    '4a34dfeb': ['"I\'ve passed the exam!" — "What question did you get?"', '"I\'ve passed my exam!" — "Which question did they ask you?"'],
    'ff94cdcf': ['My grandfather was a surgeon for forty years.'],
    'fcfce6bb': ['When we got to the clinic, the doctor had already gone.'],
    'be5e5846': ['When I woke up, everybody had left.'],
    '0aca4242': ["I've been learning English since January."],
}
# typical mistakes that must stay wrong
MUST_REJECT = {
    'cbc4e1ca': ['What you do on weekends?'],
    'e0a964cd': ['You ate yet?'],
    '7651ae91': ["I've studied English since four years."],
    'fcfce6bb': ['When we got to the clinic, the doctor already left.'],
    '4e6293f5': ["I can't find my phone. Have you saw it?"],
}

JS = r"""(units)=>{const out={cards:0,gen:0,bad:[]};
  const N=s=>String(s||'').toLowerCase().replace(/\*\*/g,'').replace(/[’]/g,"'").replace(/\s+/g,' ').trim();
  const fill=(f,a)=>{const parts=a.split(/\s*(?:\.\.\.|…)\s*/);let i=0;return f.replace(/___/g,()=>parts[i++]||'').replace(/\s*\([^)]*\)/g,'').replace(/\s+'/g,"'").replace(/\s+([.,!?])/g,'$1').replace(/\s+/g,' ').trim();};
  for(const u of units)for(const c of window.__eguCards(u)){out.cards++;if(c.gen)out.gen++;
    const bad=m=>out.bad.push(u+' '+c.id+' ('+c.y+'): '+m);
    if(c.y==='c'){
      if(!Array.isArray(c.o)||c.o.length<2)bad('too few options');
      else{if(!(c.k>=0&&c.k<c.o.length))bad('k out of range');
        const s=new Set(c.o.map(N));if(s.size!==c.o.length)bad('duplicate options '+JSON.stringify(c.o));}
      continue;}
    if(c.y==='q'||!Array.isArray(c.a))continue;
    const seen=new Set();
    for(const a of c.a){if(seen.has(N(a)))bad('duplicate answer «'+a+'»');seen.add(N(a));
      if(c.y==='b')continue;const r=window.__eguJudge(c.id,a);if(!r||!r.ok)bad('listed answer not accepted: «'+a+'»');}
    if(c.y==='e'){const r=window.__eguJudge(c.id,c.f.replace(/\*\*/g,'').replace(/\s*\([^)]*[А-Яа-яЁё][^)]*\)\s*$/,''));if(r&&r.ok)bad('the wrong sentence itself is accepted');}
    for(const w of (c.w||[])){if(!Array.isArray(w))continue;const r=window.__eguJudge(c.id,String(w[0]));if(r&&r.ok)bad('wrong answer accepted: «'+w[0]+'»');}
    if(c.y==='g'){const gaps=(c.f.match(/___/g)||[]).length,a0=c.a[0];
      const parts=a0.split(/\s*(?:\.\.\.|…)\s*/).length;
      if(gaps<1)bad('no gap');else if(parts!==gaps&&!(gaps===1))bad(gaps+' gaps but answer has '+parts+' parts');
      if(!c.gen&&c.full&&gaps>=1&&!/^\s*[—-]\s*/.test(a0)){const exp=N(fill(c.f,a0)),got=N(c.full);if(exp.replace(/[^a-z' ]/g,'')!==got.replace(/[^a-z' ]/g,''))bad('full ≠ task with answer: «'+c.full+'» vs «'+fill(c.f,a0)+'»');}}
  }
  return out;}"""

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route(lambda u: 'fonts.g' in u, lambda r: r.abort())
        await pg.goto(APP + '#home'); await pg.wait_for_function('!!(window.__eguCards&&window.__eguJudge)', timeout=60000)
        r = await pg.evaluate(JS, UNITS)
        print('cards checked:', r['cards'], '| generated:', r['gen'])
        for m in r['bad']: print('  ', m)
        errs += r['bad']
        for cid, answers in MUST_ACCEPT.items():
            for a in answers or []:
                j = await pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [cid, a])
                if not j or not j['ok']: errs.append(f'{cid}: should accept «{a}»')
        for cid, answers in MUST_REJECT.items():
            for a in answers:
                j = await pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [cid, a])
                if not j or j['ok']: errs.append(f'{cid}: should reject «{a}»')
        print('regression: accept', sum(len(v or []) for v in MUST_ACCEPT.values()), '| reject', sum(map(len, MUST_REJECT.values())))
        await b.close()
    print('errors', errs)
    sys.exit(1 if errs else 0)

asyncio.run(main())
