"""«Блоки речи»: the map, a whole training with a microphone and in quiet mode, the schedule, free speech, plan, merge."""
import os, sys, json, datetime, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE); sys.path.insert(0,os.path.join(ROOT,'tools'))
from common import CHROME, APP
import blocks_parse
from playwright.async_api import async_playwright
SHOT=os.environ.get('SHOTS'); T=(datetime.date.today()-datetime.date(1970,1,1)).days
D=blocks_parse.parse(); B={b['id']:b for j in D['jobs'] for b in j['b']}
DICT="""(()=>{let f,s;window.claude={use:async n=>n==='dictation'?{onPartial(){},onFinal:x=>{f=x},onState:x=>{s=x},start:async()=>{s({state:'listening'});setTimeout(()=>f({text:window.__say||'hello'}),60)},stop:async()=>{s({state:'idle'})}}:null};})();"""
def seed(m): return "if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps({'c':{},'ut':{'1':1},'us':{'1':{'on':1}},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1,'rec':False,'voice':'system',**m}}))+");}"
fails=[]
def ok(c,m,i=''):
    print(('ok   ' if c else 'FAIL ')+m,'' if c else i)
    if not c: fails.append(m)
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        async def page(m,mic=True,route='#blocks'):
            ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=os.environ.get('SCHEME','light'))
            if mic: await ctx.add_init_script(DICT)
            await ctx.add_init_script(seed(m)); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(APP+route); await pg.wait_for_function('window.__eguBlAll&&window.__eguBlAll()'); return ctx,pg
        prog=lambda pg: pg.evaluate("()=>JSON.parse(localStorage.getItem('egu5.progress.v1')).m")
        cur=lambda pg: pg.evaluate('window.__eguBl()')
        async def shot(pg,n):
            if SHOT: await pg.wait_for_timeout(350); await pg.screenshot(path=f'{SHOT}/{n}.png',full_page=True)
        async def run(pg,mic,miss=None,shots=False):
            seen=[]; missed=False
            for _ in range(60):
                c=await cur(pg)
                if c.get('fin'): break
                seen.append(c['k'])
                if c['k']=='hear':
                    if shots and seen.count('hear')==1: await shot(pg,'b-hear')
                elif c['k']=='own':
                    if shots and seen.count('own')==1: await shot(pg,'b-own')
                    await pg.click('#blN'); await pg.wait_for_selector('.bl-ex')
                elif c['k']=='fast':
                    if shots and seen.count('fast')==1: await shot(pg,'b-fast')
                    if miss and not missed: missed=True; await pg.click('#blF')
                    else:
                        await pg.evaluate('t=>{window.__say=t+" and so on"}',c['t']); await pg.click('#blS')
                        if mic: await pg.wait_for_timeout(420); await pg.click('#blN')
                        else: await pg.click('#blY')
                    await pg.wait_for_selector('#blC .res')
                    if shots and seen.count('fast')==2: await shot(pg,'b-res')
                else:
                    if shots: await shot(pg,'b-min0')
                    w=await pg.eval_on_selector_all('.bl-chip span','e=>e.map(x=>x.textContent)')
                    await pg.evaluate('t=>{window.__say=t}',w[0]+' we talk, '+w[1]+' yes'); await pg.click('#blN'); await pg.wait_for_selector('#blK')
                    if mic: await pg.wait_for_timeout(500); ok(await pg.eval_on_selector_all('.bl-chip.on','e=>e.length')==2,'the blocks that were said are ticked by themselves')
                    while await pg.query_selector('.bl-chip:not(.on)'): await pg.click('.bl-chip:not(.on)')
                    if shots: await shot(pg,'b-min')
                await pg.click('#blN'); await pg.wait_for_timeout(40)
            await pg.wait_for_selector('.bl-fin'); await pg.wait_for_timeout(400); return seen
        # matching
        ctx,pg=await page({})
        ok(await pg.eval_on_selector_all('.bl-j','e=>e.length')==6,'the map has six jobs'); await shot(pg,'b-map')
        bad=await pg.evaluate("()=>{const o=[];for(const g of window.__eguBlAll().jobs)for(const b of g.b){for(const s of b.s)if(!window.__eguBlHit(s[1],b.id))o.push(b.id+': '+s[1]);if(window.__eguBlHit('I think it is a good idea',b.id))o.push(b.id+' matches anything');}return o;}")
        ok(not bad,'every sample answer holds its phrase',bad[:5])
        ok(await pg.evaluate("()=>window.__eguBlHit('well what i mean is it is late','mean')&&window.__eguBlHit('What I means is that','mean')&&!window.__eguBlHit('I mean it','mean')"),'capital letters and one misheard word do not matter')
        await pg.click('[data-blj="clar"]'); await pg.click('.bl-it summary >> nth=0'); await shot(pg,'b-job'); await pg.click('#blBk')
        # first training with the microphone
        await pg.click('#blGo'); seen=await run(pg,True,miss=True,shots=True); await shot(pg,'b-end')
        ok(seen[:6]==['hear','own']*3 and seen.count('fast')==4 and seen[-1]=='min','3 new: hear → own, then fast, a forgotten one again, then the minute',seen)
        m=await prog(pg); bl=m['bl']; ok(len(bl)==3 and len({next(j['id'] for j in D['jobs'] if any(x['id']==i for x in j['b'])) for i in bl})==3,'new phrases come from different jobs',bl)
        ok(all(s['d']==T+1 for s in bl.values()) and all(s['x']==1 for s in bl.values()),'all come back tomorrow, also the one that was forgotten first',bl)
        ok(all(s.get('u')==[T] for s in bl.values()) and m['bln']==[T,3],'use in free speech is remembered',m)
        ok(await pg.evaluate('document.documentElement.scrollWidth')<=390,'no sideways scroll')
        await pg.click('#blHm'); await pg.wait_for_selector('#blGo'); ok('Ещё раз' in await pg.inner_text('#blGo'),'no more new ones today'); await ctx.close()
        # tomorrow, quiet mode, slow answer, «моя»
        ids=list(bl); st={i:{'x':2,'d':T,'l':T-4,'s':1,'u':[T-9,T-5]} for i in ids}
        ctx,pg=await page({'bl':st,'bln':[T,3],'blq':True,'blm':1},mic=False)
        await pg.click('#blGo'); ok(await pg.query_selector('#blS') is not None and 'Вспомнил' in await pg.inner_text('#blS'),'quiet mode: «Вспомнил»')
        c=await cur(pg); ok(c['si']==2,'another situation than last time',c); seen=await run(pg,False)
        m=await prog(pg); ok(all(s['x']==3 and s['d']==T+4 for s in m['bl'].values()),'the interval grows',m['bl'])
        await pg.click('#blHm'); await pg.click('#blGo'); await run(pg,False); m2=await prog(pg); ok(all(m2['bl'][i]['x']==3 and m2['bl'][i]['d']==T+4 for i in ids),'a second training on the same day does not move the schedule',m2['bl'])
        await pg.click('#blHm'); ok('Уже твои: 3' in await pg.inner_text('.bl-leg'),'used on three days = «моя»'); await ctx.close()
        # plan and talk
        ctx,pg=await page({'bl':st,'planLen':25,'blq':True},mic=False,route='#plan'); t=await pg.inner_text('#app')
        if 'Блоки речи' not in t: await pg.click('#plRebuild'); t=await pg.inner_text('#app')
        ok('Блоки речи' in t,'the training is a step of the day plan')
        i=await pg.evaluate("()=>[...document.querySelectorAll('.pl-s')].findIndex(x=>x.textContent.includes('Блоки речи'))"); await pg.click(f'[data-run="{i}"]'); await pg.wait_for_selector('#blC'); await run(pg,False); ok(await pg.query_selector('#plNext') is not None,'and leads to the next step')
        pr=await pg.evaluate("()=>window.__eguTalk.prompt('day',['1'],5)"); ok('BLOCKS' in pr and any(B[i]['t'] in pr for i in ids if i not in [x['id'] for x in D['jobs'][5]['b']]),'the phrases go into the talk with Claude')
        r=await pg.evaluate("t=>window.__eguTalk.parse(t)",'REPORT\nGOOD: ок\nBLOCKS: '+B[ids[0]]['t']+'; I think\nEND'); ok(r['bl']==[ids[0]],'and come back in the report',r)
        await ctx.close()
        # a new day: the phrases load after the first screen, the plan must still get the step, finished steps stay finished
        ctx,pg=await page({'bl':st,'planLen':25,'blq':True},mic=False,route='#home'); await pg.wait_for_timeout(700)
        pl=(await prog(pg))['plan']; ok('blk' in [x['k'] for x in pl['steps']],'the phrases come into the plan of a new day',pl); ok('Блоки речи' in await pg.inner_text('.ph-st'),'and the home page shows them')
        old=[dict(x) for x in pl['steps'] if x['k']!='blk']; old[0]['done']=1; await ctx.close()
        ctx,pg=await page({'bl':st,'planLen':25,'blq':True,'plan':dict(pl,steps=old,nb=1)},mic=False,route='#home'); await pg.wait_for_timeout(700)
        p2=(await prog(pg))['plan']['steps']; ok('blk' in [x['k'] for x in p2] and [x['k'] for x in p2 if x['done']]==[old[0]['k']],'a finished step stays finished',p2)
        await ctx.close(); await b.close()
    print('errors',errs[:5]); sys.exit(1 if fails or errs else 0)
asyncio.run(main())
