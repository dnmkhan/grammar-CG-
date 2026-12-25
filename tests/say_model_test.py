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
IX=json.load(open(os.path.join(ROOT,'audio','index.json')))['k']
def seed(ids): return "localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps({'c':{i:[T,3,250,2,0,T-3,3.0,5.0] for i in ids},'ut':{},'us':{},'vb':{},'vts':0,'m':{'newPerDay':0,'days':{},'ts':1}}))+")"
async def main():
    ok('there are such cards',len(Q)>=70,len(Q))
    ok('each has a model sentence',not [c['id'] for c in Q if not c.get('full')],[c['id'] for c in Q if not c.get('full')])
    ok('the model is English',not [c['id'] for c in Q if re.search('[а-яё_/]',c.get('full',''),re.I)])
    ok('the model is recorded',not [c['id'] for c in Q if fnv(c.get('full','')) not in IX],[c['id'] for c in Q if fnv(c.get('full','')) not in IX])
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        for cid,dup in (('7f12d97a',False),('e99dbedc',True)):
            c=next(x for x in Q if x['id']==cid); ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            await ctx.add_init_script(seed([cid])); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+'#review'); await pg.click('#go'); await pg.wait_for_selector('.fc'); t=await pg.inner_text('.fc')
            ok(cid+': the task asks to speak','вслух, потом открой и сравни' in t,t); ok(cid+': no model before the answer',c['full'] not in t and not await pg.query_selector('.fc .spk'),t)
            await pg.click('#flip'); await pg.wait_for_selector('.fc.flipped')
            ok(cid+': the model with a speaker',await pg.locator('.fc .full:visible',has_text=c['full']).locator('.spk').count()==1,await pg.inner_text('.fc'))
            t=await pg.inner_text('.fc'); ok(cid+': the sentence is shown once' if dup else cid+': other ways stay too',t.count(c['full'])==1 if dup else 'as if' in t,t)
            ok(cid+': four grades',await pg.locator('.rb').count()==4); await pg.screenshot(path=os.path.join(HERE,'shots',f'say_model_{cid}.png')); await ctx.close()
        await b.close()
    print('errors',fails+errs); return fails+errs
if __name__=='__main__': sys.exit(1 if asyncio.run(main()) else 0)
