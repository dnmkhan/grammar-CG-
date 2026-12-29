#!/usr/bin/env python3
"""Build the trainer from src/ into dist/.

  python3 tools/build.py          -> dist/app  (one-page bundle + data + audio: Claude artifact, local tests)
                                     dist/site (installable PWA: + manifest, service worker, icons, headers)
  python3 tools/build.py --check  -> also fail if a JS module has a syntax error (needs node)

Only the Python standard library is used, so it runs anywhere (Mac, Cloudflare Pages, CI).
How the bundle is made: src/index.html is a template. Every `<!-- @css NAME -->` becomes an inline <style>
with src/css/NAME, every `<!-- @pre NAME -->` an inline <script> with src/js/pre/NAME, and `<!-- @main -->`
becomes ONE <script> whose body is `{` + all files listed in src/js/ORDER.txt, in that order, + `}`.
So all main modules share one scope (one block): a function or `let` declared in any module is visible in all
others, and function declarations are hoisted across modules. Order only matters for top-level statements
that run immediately (const values, event listeners); the boot module (99-boot.js) runs last.

Two languages: index.html is Russian (the master), kk.html is the same page with the phrases of content/kk/ (tools/kk.py),
data/units.kk.json the same units. Both pages share the progress, the audio and everything else.
"""
import hashlib, json, os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import twins_parse, blocks_parse, dict_parse, kk

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DIST = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'dist')
rd = lambda p: open(p, encoding='utf-8').read()


def bundle(ui=None):
    js = ui.script if ui else rd
    tpl = rd(os.path.join(SRC, 'index.html')).split('\n')
    order = [x.strip() for x in rd(os.path.join(SRC, 'js', 'ORDER.txt')).split('\n') if x.strip() and not x.startswith('#')]
    have = sorted(f for f in os.listdir(os.path.join(SRC, 'js')) if f.endswith('.js'))
    missing = [f for f in have if f not in order]
    if missing:
        sys.exit('src/js/ORDER.txt does not list: ' + ', '.join(missing))
    out = []
    for line in tpl:
        s = line.strip()
        if s.startswith('<!-- @css '):
            out.append('<style>\n' + rd(os.path.join(SRC, 'css', s[10:-4].strip())) + '</style>')
        elif s.startswith('<!-- @pre '):
            body = js(os.path.join(SRC, 'js', 'pre', s[10:-4].strip()))
            out.append('<script>' + body[:-1] + '</script>')
        elif s == '<!-- @main -->':
            mods = ''.join(js(os.path.join(SRC, 'js', f)) for f in order)
            out.append('<script>\n{\n' + mods + '}\n</script>')
        else:
            out.append(ui.html(line) if ui else line)
    s = '\n'.join(out)
    lang = LANG_KK if ui else LANG_RU
    s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>' + lang + '</script>', 1)
    if ui:
        for n in ('units', 'verbs', 'twins', 'blocks'):   # the data in Kazakh, see copy_tree
            s = s.replace("fetchJSON('data/%s.json'" % n, "fetchJSON('data/%s.kk.json'" % n).replace('href="data/%s.json"' % n, 'href="data/%s.kk.json"' % n)
    return s, order


# the first script of the page: which language this device has chosen (a direct link to kk.html chooses Kazakh).
# A phone in Kazakh opens the Kazakh page only for a newcomer: nobody who already learns here is moved without asking
LANG_RU = "try{var l=localStorage.getItem('egu5.lang');if(!window.claude&&(l==='kk'||!l&&/^kk/i.test(navigator.language)&&!localStorage.getItem('egu5.progress.v1')))location.replace('kk.html'+location.hash)}catch(e){}"
LANG_KK = """window.EGU_KK=1;try{localStorage.setItem('egu5.lang','kk')}catch(e){}
/* Chrome has no Kazakh dates («M12 29, Tue»): the names are written here */
(()=>{const P=Date.prototype,D='жексенбі дүйсенбі сейсенбі сәрсенбі бейсенбі жұма сенбі'.split(' '),M='қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан'.split(' '),
  S='қаң. ақп. нау. сәу. мам. мау. шіл. там. қыр. қаз. қар. жел.'.split(' '),z=n=>String(n).padStart(2,'0');
  for(const f of ['toLocaleDateString','toLocaleString']){const o=P[f];P[f]=function(l,q){if(l!=='kk-KZ'||isNaN(this))return o.apply(this,arguments);q=q||{};
    const u=q.timeZone==='UTC'?'getUTC':'get',d=this[u+'Date'](),m=this[u+'Month'](),t=z(this[u+'Hours']())+':'+z(this[u+'Minutes']());
    if(!q.month&&!q.day&&!q.weekday)return z(d)+'.'+z(m+1)+'.'+this[u+'FullYear']()+(f==='toLocaleString'?', '+t:'');
    return(q.weekday?D[this[u+'Day']()]+', ':'')+(/^(?:numeric|2-digit)$/.test(q.month)?z(d)+'.'+z(m+1):d+' '+(q.month==='short'?S:M)[m])+(q.hour?', '+t:'');};}})();"""


def check_syntax(html):
    try:
        subprocess.run(['node', '--version'], capture_output=True, check=True)
    except Exception:
        print('node not found: syntax check skipped'); return
    import re, tempfile
    for i, m in enumerate(re.finditer(r'<script>([\s\S]*?)</script>', html)):
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
            f.write('(function(){\n' + m.group(1) + '\n})');
        r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True); os.unlink(f.name)
        if r.returncode:
            sys.exit('Syntax error in script #%d:\n%s' % (i, r.stderr[-1500:]))
    print('syntax ok')


def copy_tree(dst):
    for d in ('data', 'audio'):
        shutil.copytree(os.path.join(ROOT, d), os.path.join(dst, d))
    units = json.load(open(os.path.join(ROOT, 'data', 'units.json'), encoding='utf-8'))   # one card per line in git, compact for the phone
    open(os.path.join(dst, 'data', 'units.json'), 'w', encoding='utf-8').write(json.dumps(units, ensure_ascii=False, separators=(',', ':')))
    open(os.path.join(dst, 'data', 'units.kk.json'), 'w', encoding='utf-8').write(json.dumps(kk.units(units)[0], ensure_ascii=False, separators=(',', ':')))
    vk = kk.data('verbs', json.load(open(os.path.join(ROOT, 'data', 'verbs.json'), encoding='utf-8')))[0]
    open(os.path.join(dst, 'data', 'verbs.kk.json'), 'w', encoding='utf-8').write(json.dumps(vk, ensure_ascii=False, separators=(',', ':')))
    wj = lambda n, o: open(os.path.join(dst, 'data', n), 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
    wj('twins.kk.json', kk.twins(twins_parse.parse())); wj('blocks.kk.json', kk.data('blocks', blocks_parse.parse())[0])
    shutil.copytree(os.path.join(ROOT, 'static', 'fonts'), os.path.join(dst, 'fonts'))
    twins_parse.write(os.path.join(dst, 'data', 'twins.json'))   # content/twins*.txt, see tools/twins_parse.py
    blocks_parse.write(os.path.join(dst, 'data', 'blocks.json')) # content/blocks.txt, see tools/blocks_parse.py
    dict_parse.write(os.path.join(dst, 'data', 'dict.json'))     # content/dict/*.txt, see content/dict/README.md


def build_app(html, html_kk):
    dst = os.path.join(DIST, 'app'); shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
    open(os.path.join(dst, 'index.html'), 'w', encoding='utf-8').write(html)
    open(os.path.join(dst, 'kk.html'), 'w', encoding='utf-8').write(html_kk)
    copy_tree(dst)
    return dst


def build_site(html, html_kk):
    dst = os.path.join(DIST, 'site'); shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
    copy_tree(dst)
    shutil.copytree(os.path.join(ROOT, 'static', 'icons'), os.path.join(dst, 'icons'))
    shutil.copy(os.path.join(ROOT, 'static', 'favicon.png'), dst)
    json.dump({"name": "Grammar in Use · тренажёр", "short_name": "Grammar",
               "description": "Тренажёр английской грамматики: уроки, карточки, тесты, озвучка и интервальное повторение.",
               "lang": "ru", "dir": "ltr", "start_url": "./#home", "scope": "./", "id": "./", "display": "standalone", "orientation": "any",
               "background_color": "#ffffff", "theme_color": "#1d3d91", "categories": ["education"],
               "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                         {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
                         {"src": "icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]},
              open(os.path.join(dst, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    head = """<meta name="description" content="Тренажёр английской грамматики: уроки, карточки, тесты, озвучка и интервальное повторение.">
<meta name="theme-color" content="#1d3d91">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Grammar">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="favicon.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script>window.EGU_SITE=1;window.EGU_VER='__BUILD__';</script>
"""
    reg = """<script>
if('serviceWorker' in navigator&&location.protocol!=='file:'){window.addEventListener('load',()=>{const had=!!navigator.serviceWorker.controller;let upd=false,seen=Date.now();
  /* a new version comes in by itself, but only on the home page: a lesson or a card is never interrupted */
  const apply=()=>{if(upd&&/^#?(home)?$/.test(location.hash)&&!document.body.matches('.focus,.quiet,.lsm')&&!document.querySelector('.modal:not([hidden])')){upd=false;if(window.__eguFlush)window.__eguFlush();location.reload();}};
  window.addEventListener('hashchange',()=>setTimeout(apply,0));
  navigator.serviceWorker.register('sw.js').then(r=>{
    r.addEventListener('updatefound',()=>{const w=r.installing;if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='activated'&&had)caches.has('egu-shell-'+window.EGU_VER).then(cur=>{if(!cur){upd=true;apply();}}); /* the page itself may already be the new one */});});
    /* an app kept open on the phone asks for a new version when it is opened again */
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-seen>60000){seen=Date.now();r.update().catch(()=>{});}});
    window.__eguUpd=()=>r.update();
  }).catch(()=>{});});}
</script>
"""
    def page(s, head):
        i = s.index('<meta name="viewport"'); j = s.index('\n', i) + 1
        s = s[:j] + head + s[j:]
        k = s.rindex('</body>'); return s[:k] + reg + s[k:]
    pages = {'index.html': page(html, head), 'kk.html': page(html_kk, head.replace('Тренажёр английской грамматики: уроки, карточки, тесты, озвучка и интервальное повторение.', 'Ағылшын грамматикасының тренажёры: сабақтар, карточкалар, тесттер, дыбыс және аралатып қайталау.'))}
    h = hashlib.sha1(''.join(pages.values()).encode())
    for f in ('data/units.json', 'data/units.kk.json', 'data/verbs.kk.json', 'data/twins.kk.json', 'data/blocks.kk.json', 'data/verbs.json', 'data/twins.json', 'data/blocks.json', 'data/dict.json', 'audio/dict.json', 'audio/index.json'):
        h.update(open(os.path.join(dst, f), 'rb').read())
    ver = h.hexdigest()[:10]
    for f, s in pages.items():
        open(os.path.join(dst, f), 'w', encoding='utf-8').write(s.replace('__BUILD__', ver))
    shell = ['./', 'index.html', 'kk.html', 'manifest.webmanifest', 'data/units.json', 'data/units.kk.json', 'data/verbs.kk.json', 'data/twins.kk.json', 'data/blocks.kk.json', 'data/verbs.json', 'data/twins.json', 'data/blocks.json', 'data/dict.json', 'audio/dict.json', 'audio/index.json', 'favicon.png',
             'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
             'fonts/golos-cyrillic.woff2', 'fonts/golos-latin.woff2', 'fonts/literata-latin.woff2', 'fonts/literata-cyrillic.woff2', 'fonts/golos-kazakh.woff2', 'fonts/literata-kazakh.woff2']
    sw = rd(os.path.join(ROOT, 'static', 'sw.template.js')).replace('__VER__', ver).replace('__SHELL__', json.dumps(shell))
    open(os.path.join(dst, 'sw.js'), 'w').write(sw)
    shutil.copy(os.path.join(ROOT, 'static', '_headers'), dst)
    open(os.path.join(dst, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
    return dst, ver


if __name__ == '__main__':
    html, order = bundle()
    html_kk, _ = bundle(kk.UI())
    if '--check' in sys.argv:
        check_syntax(html); check_syntax(html_kk)
        subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'units_fmt.py'), '--check'], check=True)
    a = build_app(html, html_kk)
    s, ver = build_site(html, html_kk)
    size = lambda d: sum(os.path.getsize(os.path.join(p, f)) for p, _, fs in os.walk(d) for f in fs) / 2**20
    print(f'built {len(order)} modules -> dist/app ({size(a):.1f} MiB), dist/site ({size(s):.1f} MiB, version {ver})')
