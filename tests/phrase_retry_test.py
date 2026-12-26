"""Two phrases at the end in the other order (phraseRetry in 03-answer-check.js, issue #89):
«I'm waiting at the bus stop for you» = «I'm waiting for you at the bus stop», «at 7 p.m. on Friday» = «on Friday at 7 p.m.».
Time never goes before a place (unit 109), a preposition held by the word before it stays, a known wrong sentence never passes.
On the whole deck: no swapped answer equals a listed mistake; prints how many new forms appear and 30 of them for the reviewer."""
import asyncio, json, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
bad = []
def ok(c, name, x=''):
    print('ok  ' if c else 'FAIL', name, '' if c else x)
    if not c: bad.append(name)
# (accepted answers, the learner's answer, must pass)
CASES = [
    (["Let's meet on Friday at 7 p.m."], "Let's meet at 7 p.m. on Friday", 1),
    (["Let's meet on Friday at 7 in the evening."], "Let's meet at 7 in the evening on Friday.", 1),
    (["Let's meet on Friday at seven."], "Let's meet at seven on Friday.", 1),
    (["I bought flowers for you at the market."], "I bought flowers at the market for you.", 1),
    (["I live with my parents in Almaty."], "I live in Almaty with my parents.", 1),
    (["I work for a big company in Almaty."], "I work in Almaty for a big company.", 1),
    (["I live in a flat with a balcony."], "I live with a balcony in a flat.", 0),                 # with a balcony belongs to the flat
    (["Let's meet at the entrance to the hospital."], "Let's meet to the hospital at the entrance.", 0),
    (["I had my last vaccination in 2019."], "I had my in 2019 last vaccination.", 0),
    (["I've been waiting for you for half an hour."], "I've been waiting for half an hour for you.", 0),
    (["I'm waiting in line at the pharmacy."], "I'm waiting at the pharmacy in line.", 0),         # a set phrase stays by the verb
    (["I usually go to the gym with my brother."], "I usually go with my brother to the gym.", 0),
    (["We are going to the mountains on Saturday."], "We are going on Saturday to the mountains.", 0),   # time before place (unit 109)
    (["We arrived at the airport at 5 a.m."], "We arrived at 5 a.m. at the airport.", 0),          # the same rule
    (["I'm good at maths at school."], "I'm good at school at maths.", 0),                         # good at
    (["I listen to music in my room."], "I listen in my room to music.", 0),                        # listen to
    (["I work from 9 to 5."], "I work to 5 from 9.", 0),                                            # a range
    (["I prefer studying in the morning to studying in the evening."], "I prefer studying to studying in the evening in the morning.", 0),
    (["She was late for work on Monday."], "She was late on Monday for work.", 0),                 # late for
    (["At the end of my shift, I'm tired."], "I'm tired, at the end of my shift.", 0),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 390, 'height': 844})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(APP + '#home'); await pg.wait_for_selector('.plan-home')
        J = lambda i, v: pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [i, v])
        r = await J('431684d5', "I'm waiting at the bus stop for you."); ok(r['ok'], '431684d5: waiting at the bus stop for you', r)
        r = await J('431684d5', "I'm waiting at the stop for you"); ok(r['ok'], '431684d5: waiting at the stop for you', r)
        for w in ("I'm waiting you at the bus stop.", "I'm waiting for you on the bus stop.", "I'm waiting on the bus stop for you."):
            r = await J('431684d5', w); ok(not r['ok'], f'431684d5 stays wrong: {w}', r)
        r = await J('20eed3df', "We are going on Saturday to the mountains."); ok(not r['ok'], '20eed3df: the wrong sentence itself', r)
        r = await J('5baba0c1', "Let's meet at 7 p.m. on Friday."); ok(r['ok'], '5baba0c1: at 7 p.m. on Friday', r)
        for a, v, good in CASES:
            r = await pg.evaluate("([a,v])=>__eguJudgeCard({y:'t',f:'',a},v)", [a, v]); ok(r['ok'] == bool(good), f"{'passes' if good else 'stays wrong'}: {v}", r)
        r = await pg.evaluate("([a,v])=>__eguJudgeCard({y:'t',f:'',a,w:[[v,'']]},v)", [["Let's meet on Friday at 7 p.m."], "Let's meet at 7 p.m. on Friday."])
        ok(not r['ok'], 'a line of w never passes, even when it is the swapped answer', r)
        r = await pg.evaluate("([a,v])=>__eguJudgeCard({y:'g',f:'',a},v)", [["I'm waiting for you at the bus stop."], "I'm waiting at the bus stop for you."])
        ok(not r['ok'], 'only for «translate» and «find the error» cards', r)
        # the whole deck
        R = await pg.evaluate("""async()=>{const U=await(await fetch('data/units.json')).json(),out={cards:0,swapped:0,forms:[],wrong:[]};
          for(const u of U)for(const c of u.c){if(c.y!=='t'&&c.y!=='e')continue;out.cards++;let hit=0;
            const bad=(c.w||[]).filter(Array.isArray).map(w=>w[0]);if(c.y==='e')bad.push(c.f.replace(/\\*\\*/g,'').replace(/\\s*\\([^()]*[а-яё][^()]*\\)/gi,''));
            for(const a of c.a){const s=__eguSwap(a);if(!s)continue;
              for(const w of bad)if(__eguJudgeCard({y:'g',f:'',a:[s]},w).ok)out.wrong.push([c.id,a,w]);
              if(!__eguJudgeCard({y:'g',f:'',a:c.a},s).ok){hit=1;out.forms.push([c.id,u.id,s]);}}
            out.swapped+=hit;}
          return out}""")
        print(f"   «translate» / «find the error» cards: {R['cards']}, cards with a new accepted order: {R['swapped']}, new forms: {len(R['forms'])}")
        random.seed(89)
        for cid, uid, s in random.sample(R['forms'], min(30, len(R['forms']))): print(f'   {uid:>4} {cid}  {s}')
        os.makedirs(os.path.join(HERE, 'shots'), exist_ok=True)   # every new form, for reading them all
        with open(os.path.join(HERE, 'shots', 'phrase_forms.txt'), 'w', encoding='utf-8') as f:
            f.write(''.join(f'{uid}\t{cid}\t{s}\n' for cid, uid, s in R['forms']))
        ok(not R['wrong'], 'no swapped answer is a listed mistake', R['wrong'][:6])
        ok(R['swapped'] >= 3, 'the swap really adds orders on the deck', R['swapped'])
        await b.close()
    print('errors:', errs + bad)
    sys.exit(1 if bad or errs else 0)
asyncio.run(main())
