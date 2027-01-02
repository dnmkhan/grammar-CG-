"""«Говорить» (#speak, issue #128): one main button, at the step that matters now, with its own label.
States: phrases to learn → «Начать · 5 мин», and a click starts the first phrase at once (1 tap, no map in between);
no phrases left today, a scene is open → «Начать сцену»; a talk waits for its report → «Вставить отчёт».
Nothing open at all → blocks again («Ещё раз»), never a closed scene. «0 из N» is never shown. Light and dark, 390 px."""
import os, sys, json, asyncio, datetime, time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from common import CHROME, APP
from playwright.async_api import async_playwright
T=(datetime.date.today()-datetime.date(1970,1,1)).days
S=json.loads(open(os.path.join(os.path.dirname(HERE),'src','js','29b-situations-data.js'),encoding='utf-8').read().split('EXTRA.situations=',1)[1].rstrip().rstrip(';').replace('<\\/','</'))[0]
fails=[]
def ok(c,m,i=''):
    print(('ok   ' if c else 'FAIL ')+m,'' if c else i)
    if not c: fails.append(f'{m} {i}'[:200])
def seed(units,m,talk=False):
    p={'c':{},'ut':{},'us':{u:{'on':1} for u in units},'vb':{},'vts':0,'m':{'newPerDay':15,'days':{},'ts':1,**m}}
    js="localStorage.setItem('egu5.progress.v1',"+json.dumps(json.dumps(p))+");"
    if talk: js+="localStorage.setItem('egu5.talk',JSON.stringify({ts:Date.now(),u:['1'],t:'pat'}));"
    return "if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');"+js+"}"
DONE={'bln':[T,3]}   # today's new phrases are all taken, none is due
STATES=[('blocks',['1'],{},False,'#blocks','Начать · 5 мин'),
        ('situation',S['units'],DONE,False,'#situation/','Начать сцену'),
        ('talk',S['units'],{},True,'#talk','Вставить отчёт'),
        ('nothing open',[],DONE,False,'#blocks','Ещё раз')]
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        for scheme in ('light','dark'):
            for name,units,m,talk,href,label in STATES:
                ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme=scheme)
                await ctx.add_init_script(seed(units,m,talk)); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
                await pg.goto(APP+'#speak'); await pg.wait_for_function('window.__eguBlAll&&window.__eguBlAll()'); await pg.wait_for_timeout(300)
                info=await pg.evaluate("""()=>{const v=[...document.querySelectorAll('#app .btn.pri')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom<=innerHeight&&r.top>=0});
                  const now=document.querySelectorAll('.sp-way>.now');return {n:v.length,t:v.map(e=>e.innerText.replace(/[\\s\\u00a0·]+/g,' ').trim()),inNow:v.length===1&&!!v[0].closest('.sp-way>.now'),nows:now.length,
                  step:now[0]?now[0].querySelector('.tl')&&now[0].querySelector('b').innerText:'',rows:document.querySelectorAll('.sp-way>a').length,
                  h:document.documentElement.scrollHeight/innerHeight,txt:document.querySelector('.sp-way').innerText,w:document.querySelector('.sp-way>.now .btn').getBoundingClientRect().width,cw:document.querySelector('.sp-way>.now').getBoundingClientRect().width}}""")
                tag=f'{scheme} {name}'
                ok(info['n']==1 and info['inNow'] and info['nows']==1,f'{tag}: one main button on the first screen, inside the step of now',info)
                ok(info['t']==[' '.join(label.replace('·',' ').split())],f'{tag}: its label is «{label}»',repr(info['t']))
                ok(info['rows']==2,f'{tag}: the other two steps stay links',info['rows'])
                ok(info['w']>=info['cw']-24,f'{tag}: the button is as wide as the card',(info['w'],info['cw']))
                ok(not any(f' 0 из' in x for x in [info['txt']]),f'{tag}: no «0 из»',info['txt'])
                ok(info['h']<=1.6,f'{tag}: the page is not much longer than before (1.3 screens)',info['h'])
                if scheme=='light' and name!='nothing open': await pg.screenshot(path=os.path.join(HERE,'shots',f'speak_{name}.png'))
                if name=='blocks':
                    await pg.click('.sp-way>.now .btn.pri'); await pg.wait_for_function('window.__eguBl&&window.__eguBl()',timeout=5000)
                    cur=await pg.evaluate('window.__eguBl()'); ok(pg.url.endswith('#blocks') and cur.get('k')=='hear' and cur.get('i')==0 and await pg.locator('.bl-map').count()==0,f'{tag}: one tap opens the first phrase, no map in between',cur)
                    await pg.go_back(); await pg.wait_for_selector('.sp-way'); ok(True,f'{tag}: back returns to «Говорить»')
                    ok(await pg.locator('a[href="#blocks"]:visible').count()>=1,f'{tag}: the map of phrases is still one tap away (the tab «Блоки речи»)')
                elif name!='nothing open':
                    await pg.click('.sp-way>.now .btn.pri'); await pg.wait_for_timeout(300); ok(href in pg.url,f'{tag}: the button opens {href}',pg.url)
                await ctx.close()
        await b.close()
    print('errors',fails+errs); return fails+errs
if __name__=='__main__':
    r=asyncio.run(main()); sys.exit(1 if r else 0)
