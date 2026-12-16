import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
sys.path.insert(0,HERE)
from common import CHROME
import asyncio, json
from playwright.async_api import async_playwright
B='http://127.0.0.1:8766/index.html'
JS=open(os.path.join(HERE,'audio_cov.py')).read().split('JS_KEYS = r"""')[1].split('"""')[0]
X=json.loads(open(os.path.join(ROOT,'src','js','29-extra-data.js'),encoding='utf-8').read().split('const EXTRA=',1)[1].rstrip().rstrip(';').replace('<\\/','</'))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1280,'height':900});n=0;miss=[]
        for d in X['duels']:
            await pg.goto(B+'#compare-'+d['id']); await pg.wait_for_selector('.du-cols'); r=await pg.evaluate(JS); n+=r['n']; miss+=r['miss']
        await pg.goto(B+'#tenses'); await pg.wait_for_selector('.tn-t')
        for i in range(12):
            await pg.click(f'.tn-t[data-tn="{i}"]'); await pg.wait_for_selector('#tnDet'); r=await pg.evaluate(JS); n+=r['n']; miss+=r['miss']
        # card 'full' sentences of duel and tense items
        keys=await pg.evaluate("""async()=>{const fnv32=s=>{const b=new TextEncoder().encode(s);let h=0x811c9dc5;for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');};const idx=(await (await fetch('audio/index.json')).json()).k;return 1}""")
        print('buttons',n,'missing',len(set(miss)),list(set(miss))[:5])
        await b.close()
asyncio.run(main())
