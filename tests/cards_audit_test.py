"""Card audit for units 1–15 (issue #1) and 109–111 (issue #60): structural checks + the real judge() in the built app.

Every unit of the deck (issue #60): a gap card whose hint «(a / b / …)», read in the given order, IS the answer
gives the answer away (the learner copies it left to right) → the test fails with the card id. «(do / make)» or
«(not / eat)» → doesn't eat are fine: joined, they are not the answer.

Checks every card of units 1–15 and 109–111, including the ones generated from lesson examples:
  * every listed answer is accepted by judge() (no broken alternatives);
  * a listed wrong answer (`w`) is never accepted; in «find the error» the original sentence is never accepted;
  * choice cards: k is valid, options are distinct, `ow` matches the options;
  * gap cards: `full` = the task with the first answer filled in, `...` parts = number of gaps;
  * regression lists: correct variants found in the audit are accepted, typical mistakes stay wrong.

Every unit (issue #65): the card agrees with itself (AGREE below): choice `full` = task with o[k], no stray a / w,
gap `full` = task with the first answer.
"""
import os, sys, re, json, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright

UNITS = [str(i) for i in range(1, 16)] + ['109', '110', '111', '115', '116', '117', '118', '119', '120', '130', '131', '132']
ALL_UNITS = [u['id'] for u in json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))]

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
    # units 109–111 (issue #60)
    '10d7351b': ['She can speak Kazakh very well.'],
    '7df7b9a3': ['We were tired and we were hungry too.', 'We were tired and hungry as well.'],
    'c2267f3e': ["Have you taken the patient's blood pressure already?"],
    '713581ad': ['The nurse has measured his temperature already.', 'The nurse took his temperature already.'],
    'b4389dc8': ['We are all tired.', 'We were all tired.'],
    '7d202043': ['He is still asleep.', 'He is still sleeping.'],
    # units 118–120 (issue #77)
    'b8aaa37e': ['You look as if you had just run a marathon.'], '31745646': ['have graduated'], '1aa1cfad': ["She looks as if she's happy today."],
    '5305d97a': ["It seems as though she won't come."], '92c95608': ['I waited a full hour for you!'], '02e214db': ['Turn your assignment in by Friday.'],
    '727d1f58': ["I'll be in the library until 6 o'clock."], 'f7ce7203': ['He talks like he was the boss.'],
    # units 115–117 (issue #74)
    '4e700141': ['You can take my book provided you return it tomorrow.', 'You can borrow my book provided you give it back tomorrow.',
                 'You can take my book provided that you give it back tomorrow.',
                 'You can take my book provided you give it back tomorrow.'],
    '728a8ce8': ["I'm not going if you don't come with me.", "I'm not going unless you go with me."],
    '9d57ca08': ["I'm not coming if I'm not invited.", "I'm not coming if they don't invite me."],
    '5bdec802': ["Don't take this medicine if the doctor doesn't tell you to.", "Don't take this medicine if your doctor doesn't say so."],
    '7dd24c84': ['He fell as he got off the bus.', 'He fell down as he was getting off the bus.'],
    '00a65584': ['Just as'],
    '91658af4': ['Because it was late, we got a taxi.', 'It was late, so we got a taxi.'],
    '99b1b212': ['Just as I came in, everyone stopped talking.', 'As soon as I came in, everybody went quiet.',
                 'As soon as I came in, everyone stopped talking.', 'As soon as I walked in, everybody stopped talking.'],
    '616310e7': ['As soon as I got to the station, I bought a ticket.'],
    '5173e04a': ['As I was leaving the hospital, a new patient arrived.'],
    'bc93a444': ["As I've already said, everything is OK.", 'As I already said, everything is OK.'],
    '6379cd9e': ['He acts like a kid.', "He's behaving like a kid."],
    '917fcd86': ['I work as a volunteer in a hospital.', 'I volunteer in a hospital.'],
    # units 130–132 (issue #111): normal English that was marked wrong
    'd48db857': ['before', 'Are you nervous before the exam?'],
    'aa9d84f7': ["I'm sorry to be late.", 'Sorry for arriving late.', "I'm sorry for arriving late."],
    '95c20c71': ['The doctor has explained the diagnosis to the patient.'],
    '97ce04da': ["She's married to a software engineer.", 'She is married to a programmer.'],
    '3154d95b': ["He's so good at chemistry.", 'He is so good at chemistry.'],
    '612662b6': ["I'm very worried about my exam tomorrow.", "I'm so worried about the exam tomorrow.", "I'm really worried about my exam tomorrow."],
    'b73116d6': ['Are you aware of the risks of this operation?'],
    # unit 134 (issue #106): «сильная головная боль» is also terrible / awful
    '293bf682': ['The patient complains of a terrible headache.', 'The patient is complaining of an awful headache.'],
}
# typical mistakes that must stay wrong
MUST_REJECT = {
    'f7ce7203': ['He talks as if he is in charge here.'],
    'cbc4e1ca': ['What you do on weekends?'],
    'e0a964cd': ['You ate yet?'],
    '7651ae91': ["I've studied English since four years."],
    'fcfce6bb': ['When we got to the clinic, the doctor already left.'],
    '4e6293f5': ["I can't find my phone. Have you saw it?"],
    '7df7b9a3': ['We were tired and we were hungry also too.', 'We were tired and we also were hungry.'],
    '10d7351b': ['She speaks very well Kazakh.'],
    '713581ad': ['The nurse has yet taken his temperature.'],
    '728a8ce8': ["I'm not going unless you don't come with me."],
    '7dd24c84': ['He fell while he got off the bus.'],
    '00a65584': ['Just like'],
    '5bdec802': ["Don't take this medicine unless the doctor tells you.", "Don't take this medicine if the doctor doesn't tell you."],
    '91658af4': ['Because it was late, so we got a taxi.'],
    '6379cd9e': ['He acts as a kid.'],
    'd48db857': ['on', 'from'],
    'b73116d6': ['Are you aware about the risks of this operation?'],
    '97ce04da': ["She's married with a software engineer."],
    '3154d95b': ["He's so good in chemistry."],
}
# «find the error» in 130–132: the task carries no (BrE)/(AmE) label — a label inside the sentence is a trap
# (rewrite it with the label → rejected), and a variant that is normal in one country is not an error (#111)
ERROR_LABEL = [f"u-{u['id']} {c['id']}: label in «{c['f']}»" for u in json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))
               if u['id'] in ('130', '131', '132') for c in u['c'] if c['y'] == 'e' and re.search(r'\((BrE|AmE)\b', c['f'])]

# issue #106: «Как правильно: A или B?» / «Нужен ли…?» / «Какие предлоги…?» became translation cards with the same id —
# the learner says one phrase, the judge checks it, the old wrong form (the trap) lands in `w` and is rejected
SAY106 = ['49bc7ff9', 'd7a549bf', '9d0fd9d4', '6d15d0c6', '05dee9f0', '54f6740c', '52a03abe', 'ec40f64d', 'a5c46465', '71bb01a5',
          'f150d529', '900a6147', 'ae43490f', '99714f6c', 'a957df7d', 'fda8a134', '7f9b9cbf', 'bf3c814b', '7bdfdbe1', 'ca71e7cc',
          '7153758e', 'f578f1ff', 'ee993ded', 'f339ca6e', '1d055328', '25eddcf1', 'c1914bef', 'd8bae34d']
_U = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))
_C106 = {c['id']: c for u in _U for c in u['c'] if c['id'] in SAY106}
SAY106_BAD = [f'#106 {i}: missing' for i in SAY106 if i not in _C106]
SAY106_BAD += [f"#106 {i}: should be a translation card with a and w" for i, c in _C106.items()
               if c['y'] != 't' or not c.get('a') or not c.get('w') or 'b' in c or re.search('[A-Za-z]{3}', re.sub(r'\([a-z]+\)\.?$', '', c['f']))]
SAY106_BAD += [f"#106 {u['id']} {c['id']}: «{c['f']}» left" for u in _U for c in u['c']
               if c['y'] == 'q' and re.match('(Как правильно:|Как правильно извиниться|Нужен ли|Какие предлоги)', c['f'])]

# issue #121: «Что значит give up / check out / put up with?» in the phrasal verbs (units 137–145) became the same kind of
# translation card: one Russian phrase, the phrasal verb in the answer, the Russian calque (threw, finished, free the room) in `w`.
# The phrase is new: not a translation of a lesson example and not the task of another card of its unit
SAY121 = ['c07600f3', '3b9c1e61', '9552791b', 'e65496b9', '97ff6f7a', '215e8780', '2327ca5f', 'f3043dab', 'ce0fd436', '9ff1c62b',
          '3fe0b093', '296ce922', '7bed659c', '927b1543']
_U121 = {u['id']: u for u in _U if u['id'] in [str(n) for n in range(137, 146)]}
_C121 = {c['id']: c for u in _U121.values() for c in u['c'] if c['id'] in SAY121}
_RU = lambda s: re.sub(r'[^а-яё ]', '', s.lower()).strip()
def _seen121(u, cid):
    ex = [e[1] for p in u.get('p', []) for e in p.get('e', [])] + [cell[1] for p in u.get('p', []) for row in p.get('x', []) for cell in row]
    return {_RU(t) for t in ex if t} | {_RU(c['f']) for c in u['c'] if c['id'] != cid}
SAY106_BAD += [f'#121 {i}: missing' for i in SAY121 if i not in _C121]
SAY106_BAD += [f"#121 {i}: should be a translation card with a and w" for i, c in _C121.items()
               if c['y'] != 't' or not c.get('a') or not c.get('w') or 'b' in c or re.search('[A-Za-z]{3}', c['f'])]
SAY106_BAD += [f"#121 u-{u['id']} {c['id']}: «{c['f']}» repeats a lesson example or another card" for u in _U121.values() for c in u['c']
               if c['id'] in SAY121 and _RU(c['f']) in _seen121(u, c['id'])]
SAY106_BAD += [f"#121 u-{u['id']} {c['id']}: «{c['f']}» left" for u in _U121.values() for c in u['c'] if c['y'] == 'q' and c['f'].startswith('Что знач')]
_C106 = {**_C106, **_C121}

# issue #110: «Разница: A / B?» in units 1–61 (both forms printed in the task, the learner retold the rule in Russian and graded himself)
# became translation cards with the same id: one phrase on the side a Russian speaker gets wrong, the other form of the pair in `w`
SAY110 = ['ea7add9c', '7a429640', '2337f5c7', 'd945ba67', '32d1eeab', '51762e38', 'fdc75814', '1301b43e', '56d7d5b4', 'db4e9fdc',
          'dd628501', '0adc1551', '273cbc56', '26fab5ef', '58fce3c6', '681b20df', '062d2bd9', '5a891ce4', '75f9190c', 'a3aaa982',
          'b1a7d0ab', '988c4dac', '1033ec75', '3599833f', 'a183c7b1', 'ddcedd40']
_U110 = {u['id']: u for u in _U if u['id'] in [str(n) for n in range(1, 62)]}
_C110 = {c['id']: c for u in _U110.values() for c in u['c'] if c['id'] in SAY110}
SAY106_BAD += [f'#110 {i}: missing' for i in SAY110 if i not in _C110]
SAY106_BAD += [f"#110 {i}: should be a translation card with a and w" for i, c in _C110.items()
               if c['y'] != 't' or not c.get('a') or not c.get('w') or 'b' in c or re.search('[A-Za-z]{3}', c['f']) or '**' not in c['x']]
SAY106_BAD += [f"#110 u-{u['id']} {c['id']}: «{c['f']}» repeats a lesson example or another card" for u in _U110.values() for c in u['c']
               if c['id'] in SAY110 and _RU(c['f']) in _seen121(u, c['id'])]
SAY106_BAD += [f"#110 u-{u['id']} {c['id']}: «{c['f']}» left" for u in _U110.values() for c in u['c']
               if c['y'] == 'q' and re.match('(Разница|В чём разница|Чем отлича)', c['f'])]
_C106 = {**_C106, **_C110}

# hint «(a / b / …)» joined in the given order = an answer → spoiler (all units, generated and medical cards too)
SPOILERS = r"""(units)=>{const out=[];let n=0;
  const N=s=>String(s||'').toLowerCase().replace(/\*\*/g,'').replace(/[’]/g,"'").replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();
  for(const u of units)for(const c of window.__eguCards(u)){if(c.y!=='g'||!Array.isArray(c.a))continue;n++;
    for(const m of String(c.f).matchAll(/\(([^()]*\/[^()]*)\)/g)){const parts=m[1].split('/').map(s=>s.trim()).filter(Boolean);
      if(parts.length<2)continue;const j=N(parts.join(' '));
      for(const a of c.a)if(N(a)===j)out.push(u+' '+c.id+': «'+c.f+'» → «'+a+'»');}}
  return{n,out};}"""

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

# every unit (issue #65): the card agrees with itself.
#  * choice with ___: full = the task with o[k] filled in («—» = nothing goes in the gap; (BrE)/(AmE) labels ignored);
#  * choice without ___ (e.g. «Выбери верный порядок…»): if full is given, it is o[k];
#  * choice has no a / w (only g/t/e read them: on a choice card they are always left over from another card);
#  * gap: full = the task with the first answer filled in.
# The function takes the cards themselves, so the test also feeds it the old broken e4d8ee5b as a regression.
AGREE = r"""(cards)=>{const out=[];let nc=0,ng=0;
  const N=s=>String(s||'').toLowerCase().replace(/\*\*/g,'').replace(/[’]/g,"'").replace(/\s*\([^)]*\)/g,'').replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();
  const blank=s=>/^\s*[—-]/.test(String(s));
  const fill=(f,a)=>{const parts=String(a).split(/\s*(?:\.\.\.|…)\s*/);let i=0;return f.replace(/___/g,()=>parts[i++]||'').replace(/\s+'/g,"'");};
  for(const [u,c] of cards){const bad=m=>out.push(u+' '+c.id+' ('+c.y+'): '+m);
    if(c.y==='c'&&Array.isArray(c.o)){nc++;
      if(c.a||c.w)bad('choice card has fields a / w (left over from another card)');
      const right=c.o[c.k];if(right==null)continue;
      const gaps=(String(c.f).match(/___/g)||[]).length;
      if(gaps&&c.full){const exp=fill(c.f,blank(right)?'':right);if(N(exp)!==N(c.full))bad('full ≠ task with o[k]: «'+c.full+'» vs «'+exp+'»');}
      else if(!gaps&&c.full&&N(right)!==N(c.full))bad('no gap, and full ≠ o[k]: «'+c.full+'» vs «'+right+'»');}
    else if(c.y==='g'&&Array.isArray(c.a)&&c.a.length&&!c.gen&&c.full){const a0=c.a[0];
      if(!/___/.test(c.f)||blank(a0))continue;ng++;
      const exp=fill(c.f,a0);if(N(exp)!==N(c.full))bad('full ≠ task with answer: «'+c.full+'» vs «'+exp+'»');}}
  return{nc,ng,out};}"""
# e4d8ee5b as it was before issue #65: the task of another card glued onto a choice about unless
GLUED = {'id': 'e4d8ee5b', 'y': 'c', 'gen': 0, 'f': "Here's my number in case of you need anything.", 'o': ['if', 'unless', 'as long as'], 'k': 1,
         'full': "We'll go to the beach unless it rains.", 'a': ["Here's my number in case you need anything."],
         'w': [["Here's my number in case of you will need anything.", 'Убери of и will: in case you need anything.']]}

async def main():
    errs = list(ERROR_LABEL) + SAY106_BAD
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route(lambda u: 'fonts.g' in u, lambda r: r.abort())
        await pg.goto(APP + '#home'); await pg.wait_for_function('!!(window.__eguCards&&window.__eguJudge)', timeout=60000)
        r = await pg.evaluate(JS, UNITS)
        print('cards checked:', r['cards'], '| generated:', r['gen'])
        for m in r['bad']: print('  ', m)
        errs += r['bad']
        s = await pg.evaluate(SPOILERS, ALL_UNITS)
        print('spoiler check: gap cards', s['n'], 'in', len(ALL_UNITS), 'units | spoilers', len(s['out']))
        for m in s['out']: print('   hint gives the answer:', m)
        errs += ['hint gives the answer: ' + m for m in s['out']]
        if s['n'] < 600: errs.append(f"spoiler check saw only {s['n']} gap cards")
        cards = await pg.evaluate('(units)=>units.flatMap(u=>window.__eguCards(u).map(c=>[u,c]))', ALL_UNITS)
        g = await pg.evaluate(AGREE, cards)
        print('card agrees with itself: choice cards', g['nc'], '| gap cards', g['ng'], '| mismatches', len(g['out']))
        for m in g['out']: print('  ', m)
        errs += g['out']
        if g['nc'] < 500 or g['ng'] < 600: errs.append(f"agreement check saw only {g['nc']} choice / {g['ng']} gap cards")
        reg = await pg.evaluate(AGREE, [['115', GLUED]])
        if len(reg['out']) < 2: errs.append('agreement check misses the old glued e4d8ee5b: ' + repr(reg['out']))
        for cid, answers in MUST_ACCEPT.items():
            for a in answers or []:
                j = await pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [cid, a])
                if not j or not j['ok']: errs.append(f'{cid}: should accept «{a}»')
        for cid, answers in MUST_REJECT.items():
            for a in answers:
                j = await pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [cid, a])
                if not j or j['ok']: errs.append(f'{cid}: should reject «{a}»')
        print('regression: accept', sum(len(v or []) for v in MUST_ACCEPT.values()), '| reject', sum(map(len, MUST_REJECT.values())))
        n106 = 0
        for cid, c in _C106.items():
            for a in c['a']:
                j = await pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [cid, a]); n106 += 1
                if not j or not j['ok']: errs.append(f'#106 {cid}: should accept «{a}»')
            for w in c['w']:
                j = await pg.evaluate('([i,v])=>window.__eguJudge(i,v)', [cid, w[0]]); n106 += 1
                if not j or j['ok']: errs.append(f'#106 {cid}: the trap «{w[0]}» is accepted')
        print('#106 + #121 + #110 cards:', len(_C106), '| judged', n106, '| problems', len(SAY106_BAD))
        await b.close()
    print('errors', errs)
    sys.exit(1 if errs else 0)

asyncio.run(main())
