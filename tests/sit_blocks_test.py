"""Speech blocks inside «Ситуация дня» (issue #55): phrases that are being learned are offered in a dialogue; an answer that contains one is
compared with the sample without it, and the use counts for «моя фраза» once a day. A learner without blocks sees nothing new."""
import os, sys, json, asyncio, datetime
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
B=json.load(open(os.path.join(ROOT,'dist','app','data','blocks.json'),encoding='utf-8')); TM=next(g for g in B['jobs'] if g['id']=='time')['b']; PAT=next(g for g in B['jobs'] if g['id']=='pat')['b'][0]
S=json.loads(open(os.path.join(ROOT,'src','js','29b-situations-data.js'),encoding='utf-8').read().split('EXTRA.situations=',1)[1].rstrip().rstrip(';').replace('<\\/','</'))[0]
fails=[]
def ok(n,c,info=''):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else info)
    if not c: fails.append(n)
def seed(bl): return "if(!localStorage.getItem('egu5.progress.v1'))localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps({'c':{},'ut':{},'us':{u:{'on':1} for u in S['units']},'vb':{},'vts':0,'m':{'days':{},'ts':1,**({'bl':bl} if bl else {})}}))+")"
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        async def page(bl):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); await ctx.add_init_script(seed(bl)); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+'#blocks'); await pg.wait_for_selector('.bl-map'); await pg.goto(APP+'#situation'); await pg.wait_for_selector('.sit-now'); return ctx,pg
        ctx,pg=await page(None); ok('one dialogue stands out in the list',await pg.locator('.sit-now').count()==1); await pg.click('.sit-now'); await pg.wait_for_selector('#sitIn'); ok('nothing new without blocks',await pg.locator('.sit-bl').count()==0); await ctx.close()
        x=TM[0]; ctx,pg=await page({x['id']:{'x':1,'d':T,'l':T-1,'s':0},PAT['id']:{'x':1,'d':T-3,'l':T-4,'s':0}}); await pg.goto(APP+'#situation/'+S['id']); await pg.wait_for_selector('#sitIn')
        t=await pg.inner_text('.sit-bl'); ok('a phrase that fits any talk is offered, a patient phrase is not',x['t'] in t and PAT['t'] not in t,t)
        await pg.screenshot(path=os.path.join(HERE,'shots','sit_blocks.png'))
        await pg.fill('#sitIn',x['t']+'. '+S['turns'][0]['a'][0].replace('**','')); await pg.click('#sitChk'); await pg.wait_for_selector('.sit-t.cur .res')
        ok('the answer with the phrase is right',await pg.locator('.sit-t.cur .res.ok').count()==1,await pg.inner_text('.sit-t.cur')); ok('the use is shown','Своя фраза' in await pg.inner_text('.sit-t.cur')); await pg.wait_for_timeout(400)
        P=json.loads(await pg.evaluate("localStorage.getItem('egu5.progress.v1')")); ok('and counted once for today',P['m']['bl'][x['id']].get('u')==[T],P['m']['bl'])
        await pg.click('#sitNext'); await pg.wait_for_selector('#sitIn'); ok('a used phrase is not offered again',await pg.locator('.sit-t.cur .sit-bl').count()==0); await ctx.close(); await b.close()
    print('errors',fails+errs); return fails+errs
sys.exit(1 if asyncio.run(main()) else 0)
