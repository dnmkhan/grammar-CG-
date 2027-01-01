"""Cards «Как сказать «…»?» (issue #76): the learner says the phrase aloud, then hears one natural model sentence.
Data: every such card has `full`, English only, with a recording. Behaviour: the task asks to speak, shows no model
before the answer, the back has the sentence with a speaker button, the four grades are still there."""
import os, sys, json, datetime, asyncio, re
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
U=json.load(open(os.path.join(ROOT,'data','units.json'),encoding='utf-8')); T=(datetime.date.today()-datetime.date(1970,1,1)).days
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
def fnv(s):
    h=0x811c9dc5
    for b in s.encode('utf-8'): h=((h^b)*0x01000193)&0xffffffff
    return format(h,'08x')
Q=[c for u in U for c in u['c'] if c['y']=='q' and c['f'].startswith('Как сказать')]
SAY97={'ecadaca2','8869c7b6','378962e9','9173f761','2a7a7f09','aad64b3d','a32a1f49','ff2ec56d','0c3fa68d','4ddd49ee','9a574ba6','78129e56','d33698f7',
  '0f4e01df','ace5f455','16b32a1d','d0a1db45','9e302cff','ec2fe804','3cd9bfaa','7efdc44c','19596a2a','311db4e6','ee73f6b1','1d0ba524',
  '38db9c2d','6591b912','160ce8f2','d17b85c1','884e5d22'}
IX=json.load(open(os.path.join(ROOT,'audio','index.json')))['k']
def seed(ids): return "localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps({'c':{i:[T,3,250,2,0,T-3,3.0,5.0] for i in ids},'ut':{},'us':{},'vb':{},'vts':0,'m':{'newPerDay':0,'days':{},'ts':1}}))+")"
async def main():
    ok('there are such cards',len(Q)>=70,len(Q))
    ok('each has a model sentence',not [c['id'] for c in Q if not c.get('full')],[c['id'] for c in Q if not c.get('full')])
    ok('the model is English',not [c['id'] for c in Q if re.search('[а-яё_/]',c.get('full',''),re.I)])
    ok('the model is recorded',not [c['id'] for c in Q if fnv(c.get('full','')) not in IX],[c['id'] for c in Q if fnv(c.get('full','')) not in IX])
    # issue #97: «Как образуется / Какое время / Какой предлог…?» became «Скажи по-английски: «…»»
    S=[c for u in U for c in u['c'] if c['id'] in SAY97]
    ok('#97: all 30 cards are there',len(S)==30,len(S))
    ok('#97: each is a q card with an English model',not [c['id'] for c in S if c['y']!='q' or not c.get('full') or re.search('[а-яё_/]',c['full'],re.I)])
    ok('#97: the task asks to say a Russian phrase',not [c['id'] for c in S if not c['f'].startswith('Скажи по-английски')])
    leak=[c['id'] for c in S for w in re.findall(r'\*\*(.+?)\*\*',c['full']) if re.search(r'\b'+re.escape(w.lower())+r'\b',c['f'].lower())]
    ok('#97: the task has no word of the answer',not leak,leak)
    ok('#97: the task quotes the phrase in «…»',not [c['id'] for c in S if '„' in c['f'] or '“' in c['f'] or not c['f'].endswith('»')])
    ok('#97: the answer is «sentence — rule»',not [c['id'] for c in S if not c['b'].startswith(c['full'].replace('**','')+' — ')])
    left=[c for u in U for c in u['c'] if c['y']=='q' and re.match('(Как образуется|Какое время|Какой предлог)',c['f'])]
    ok('#97: no «how is it formed / which tense / which preposition» left',not left,[c['id'] for c in left])
    # issue #106: «A или B?», «Нужен ли…?», «Какие предлоги…?» became translation cards (checked by the judge in cards_audit_test)
    left=[c for u in U for c in u['c'] if c['y']=='q' and re.match('(Как правильно:|Как правильно извиниться|Нужен ли|Какие предлоги)',c['f'])]
    ok('#106: no «A or B? / is … needed? / which prepositions?» left',not left,[c['id'] for c in left])
    # issue #110: «Разница: A / B?» in units 1–61 became translation cards (the judge checks them in cards_audit_test)
    left=[c for u in U if u['id'].isdigit() and int(u['id'])<=61 for c in u['c'] if c['y']=='q' and re.match('(Разница|В чём разница|Чем отлича)',c['f'])]
    ok('#110: no «what is the difference» left in units 1–61',not left,[c['id'] for c in left])
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        c=next(x for x in S if x['id']=='38db9c2d'); plain=c['full'].replace('**','')
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script(seed([c['id']]))
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#review'); await pg.click('#go'); await pg.wait_for_selector('.fc')
        t=await pg.inner_text('.fc'); ok('38db9c2d: the task asks to speak','вслух, потом открой и сравни' in t and 'cause' not in t,t)
        await pg.click('#flip'); await pg.wait_for_selector('.fc.flipped'); t=await pg.inner_text('.fc')
        ok('38db9c2d: the model once, with a speaker',t.count(plain)==1 and await pg.locator('.fc .full:visible').locator('.spk').count()==1,t)
        ok('38db9c2d: the rule stays',await pg.locator('.fc .ans:visible',has_text='reason for, cause of, solution to').count()==1,t)
        await pg.screenshot(path=os.path.join(HERE,'shots','say_model_38db9c2d.png')); await ctx.close()
        for cid,dup in (('7f12d97a',False),('e99dbedc',True)):
            c=next(x for x in Q if x['id']==cid); ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            await ctx.add_init_script(seed([cid])); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+'#review'); await pg.click('#go'); await pg.wait_for_selector('.fc'); t=await pg.inner_text('.fc')
            ok(cid+': the task asks to speak','вслух, потом открой и сравни' in t,t); ok(cid+': no model before the answer',c['full'] not in t and not await pg.query_selector('.fc .spk'),t)
            await pg.click('#flip'); await pg.wait_for_selector('.fc.flipped')
            ok(cid+': the model with a speaker',await pg.locator('.fc .full:visible',has_text=c['full']).locator('.spk').count()==1,await pg.inner_text('.fc'))
            t=await pg.inner_text('.fc'); ok(cid+': the sentence is shown once' if dup else cid+': other ways stay too',t.count(c['full'])==1 if dup else 'as if' in t,t)
            ok(cid+': four grades',await pg.locator('.rb').count()==4); await pg.screenshot(path=os.path.join(HERE,'shots',f'say_model_{cid}.png')); await ctx.close()
        # issue #106: the old «Нужен ли предлог после call, answer, ask, thank?» is now a phrase to say or type; the trap gets its own note
        # issue #121: «Что значит drop out of university?» is now «Мой брат бросил университет…»; the calque «threw» is wrong and explained
        # issue #110: «Разница: She's gone to London / She's been to London?» is now «Мой брат два раза был в Лондоне»; gone to is wrong and explained
        for tag,cid,hidden,note in (('106','d8bae34d','thank','без to'),('121','9552791b','drop','throw'),('110','2337f5c7','been','дважды')):
          c=next(x for u in U for x in u['c'] if x['id']==cid)
          for theme in ('light','dark'):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=theme); await ctx.add_init_script(seed([c['id']]))
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(APP+'#review'); await pg.click('#go'); await pg.wait_for_selector('#inp')
            t=await pg.inner_text('.fc'); ok(f'#{tag} {cid} ({theme}): the task is the Russian phrase, no answer',c['f'] in t and hidden not in t.lower(),t)
            await pg.screenshot(path=os.path.join(HERE,'shots',f'say{tag}_front_{theme}.png'))
            await pg.fill('#inp',c['w'][0][0]); await pg.click('#chk'); await pg.wait_for_timeout(150)
            for _ in range(2):
                if await pg.query_selector('.fc.flipped'): break
                if await pg.query_selector('#chk'): await pg.fill('#inp',c['w'][0][0]); await pg.click('#chk'); await pg.wait_for_timeout(150)
            t=await pg.inner_text('.fc'); ok(f'#{tag} {cid} ({theme}): the trap is wrong and named',await pg.query_selector('.fc.flipped') is not None and note in t,t)
            await pg.screenshot(path=os.path.join(HERE,'shots',f'say{tag}_back_{theme}.png')); await ctx.close()
        await b.close()
    print('errors',fails+errs); return fails+errs
if __name__=='__main__': sys.exit(1 if asyncio.run(main()) else 0)
