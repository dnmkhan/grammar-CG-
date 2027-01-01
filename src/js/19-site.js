/* ================= standalone site (window.EGU_SITE) — inert inside Claude ================= */
const SITE_KEY='egu5.apikey',SITE_AC='egu-audio-v1',SITE_PROV='egu5.aiprov';
const AIP={anthropic:{n:'Claude (Anthropic)',ph:'sk-ant-…',re:/^sk-ant-/,q:'claude-haiku-5-5',d:'claude-sonnet-5-5',url:'console.anthropic.com',free:false},
 gemini:{n:'Gemini (Google)',ph:'AIza…',re:/^(AIza|AQ\.)/,q:'gemini-flash-lite-latest',d:'gemini-flash-latest',url:'aistudio.google.com/apikey',free:true},
 openai:{n:'OpenAI',ph:'sk-…',re:/^sk-(?!ant-|or-)/,q:'gpt-5-mini',d:'gpt-5-mini',url:'platform.openai.com/api-keys',free:false},
 openrouter:{n:'OpenRouter',ph:'sk-or-…',re:/^sk-or-/,q:'openrouter/auto',d:'openrouter/auto',url:'openrouter.ai/keys',free:true}};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);}catch(e){return '';}};
function siteProv(){const p=ls(SITE_PROV);return AIP[p]?p:'anthropic';}
const provKeyName=p=>p==='anthropic'?SITE_KEY:SITE_KEY+'.'+p;
function siteKey(){return ls(provKeyName(siteProv())).trim();}
function siteSetKey(k){ls(provKeyName(siteProv()),k);}
function siteModel(quick){const p=siteProv();const m=ls('egu5.aimodel.'+p).trim();return m||(quick?AIP[p].q:AIP[p].d);}
function siteParseJSON(t){let s=String(t||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
  try{return JSON.parse(s);}catch(e){}
  const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(s.slice(a,b+1));}catch(e){}}
  throw{code:'invalid_json'};}
const SITE_SYS='You are an English grammar tutor inside a study app for a Russian-speaking learner. Reply with exactly one valid JSON object and nothing else: no text before or after it, no markdown code fences.';
function siteSample(){return {json:async(prompt,o={})=>{
  const key=siteKey();if(!key)throw{code:'no_key'};
  const quick=o.modelTier==='quick',p=siteProv(),model=siteModel(quick),mt=quick?900:3000;
  let url,headers={'content-type':'application/json'},body;
  if(p==='anthropic'){url='https://api.anthropic.com/v1/messages';Object.assign(headers,{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'});body={model,max_tokens:mt,system:SITE_SYS,messages:[{role:'user',content:String(prompt)}]};}
  else if(p==='gemini'){url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';headers['x-goog-api-key']=key;body={systemInstruction:{parts:[{text:SITE_SYS}]},contents:[{role:'user',parts:[{text:String(prompt)}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:mt*3}};}
  else{url=p==='openai'?'https://api.openai.com/v1/chat/completions':'https://openrouter.ai/api/v1/chat/completions';headers.authorization='Bearer '+key;if(p==='openrouter')headers['X-Title']='Grammar in Use trainer';
    body={model,messages:[{role:'system',content:SITE_SYS},{role:'user',content:String(prompt)}],response_format:{type:'json_object'}};body[p==='openai'?'max_completion_tokens':'max_tokens']=mt*3;}
  try{
    const r=await fetch(url,{method:'POST',signal:o.signal,headers,body:JSON.stringify(body)});
    if(!r.ok){let m='';try{const j=await r.json();m=(j&&j.error&&(j.error.message||j.error.status))||'';}catch(e){}
      const st=r.status;
      throw{code:st===401||st===403||/api key|API_KEY_INVALID|permission/i.test(m)&&st===400?'bad_key':st===429?'rate_limited':(st===529||st>=500)?'overloaded':/too long|too many tokens/i.test(m)?'prompt_too_large':/credit|billing|balance|quota|insufficient/i.test(m)?'no_credit':st===404||/model/i.test(m)?'bad_model':'upstream',status:st};}
    const j=await r.json();let txt='';
    if(p==='anthropic'){if(j&&j.stop_reason==='refusal')throw{code:'refused'};txt=(j&&j.content||[]).filter(b=>b&&b.type==='text').map(b=>b.text).join('');}
    else if(p==='gemini'){const c=j&&j.candidates&&j.candidates[0];if(!c&&j&&j.promptFeedback)throw{code:'refused'};txt=((c&&c.content&&c.content.parts)||[]).map(x=>x.text||'').join('');}
    else txt=(j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||'';
    return siteParseJSON(txt);
  }catch(e){if(e&&e.name==='AbortError')throw{code:'cancelled'};if(e&&e.code)throw e;throw{code:'network'};}
}};}
/* GitHub gist sync (site only): token stays in localStorage, never in the progress code */
const GIST_LS='egu5.gist',GIST_FILE='grammar-progress.json';
function gistCfg(){try{return JSON.parse(ls(GIST_LS)||'{}');}catch(e){return {};}}
function gistSet(o){ls(GIST_LS,o&&o.t?JSON.stringify(o):'');}
async function gistReq(path,opt={}){const g=gistCfg();if(!g.t)throw new Error('Нет токена');const r=await fetch('https://api.github.com'+path,Object.assign({},opt,{headers:{authorization:'Bearer '+g.t,accept:'application/vnd.github+json','content-type':'application/json'}}));
  if(r.status===401)throw new Error('Токен не подошёл');if(r.status===404)throw new Error('Gist не найден');if(!r.ok)throw new Error('GitHub ответил '+r.status);return r.json();}
async function gistPush(){const g=gistCfg();
  if(g.id){let o=null;try{o=await gistPull();}catch(e){if(!/файла прогресса|JSON/i.test(String(e.message||'')))throw e;}if(o&&typeof o.c==='object'){progMerge(o);applyTheme();}} // first join what the other device has sent, then send
  const body=JSON.stringify({v:1,c:P.c,ut:P.ut,us:P.us,vb:P.vb,vts:P.vts,m:P.m,at:Date.now()});
  const files={[GIST_FILE]:{content:body}};
  if(g.id){await gistReq('/gists/'+encodeURIComponent(g.id),{method:'PATCH',body:JSON.stringify({files})});}
  else{const j=await gistReq('/gists',{method:'POST',body:JSON.stringify({description:'Grammar in Use trainer — progress',public:false,files})});g.id=j.id;gistSet(g);}
  g.last=Date.now();gistSet(g);}
async function gistPull(){const g=gistCfg();if(!g.id)throw new Error('Сначала отправь прогресс с основного устройства или впиши ID gist');const j=await gistReq('/gists/'+encodeURIComponent(g.id));const f=j.files&&j.files[GIST_FILE];if(!f)throw new Error('В gist нет файла прогресса');
  let txt=f.content;if(f.truncated&&f.raw_url){const r=await fetch(f.raw_url);txt=await r.text();}return JSON.parse(txt);}
function progApply(o){const now=Date.now();const d=DEF();P=Object.assign(d,{c:o.c||{},us:o.us||{},vb:o.vb||{},m:Object.assign(d.m,o.m||{})});P.ut={};const hasC=new Set(Object.keys(P.c).map(id=>CARD[id]&&CARD[id].u).filter(Boolean));U.forEach(u=>{if(hasC.has(u.id)||P.us[u.id]){P.ut[u.id]=now;queueW('u-'+u.id);}});P.vts=now;P.m.ts=now;queueW('verbs');queueW('meta');regAllMy();persist();} // keeps the epoch of the Gist copy: a new one would make the other device's later work look outdated
function gistHTML(sec){const g=gistCfg();return sec('sync','Синхронизация',`<p style="margin-top:0">Прогресс можно хранить в твоём приватном GitHub Gist: на Mac нажми «Отправить», на телефоне — «Загрузить». Токен хранится только в этом браузере.</p>
  ${g.t?`<p class="small"><b>Подключено.</b> ${g.id?'Gist: '+esc(g.id.slice(0,8))+'…':'Gist создастся при первой отправке.'}${g.last?' Последняя отправка: '+new Date(g.last).toLocaleString('ru-RU'):''}</p>
   <div class="row" style="flex-wrap:wrap"><button class="btn pri" id="gsPush">Отправить прогресс</button><button class="btn" id="gsPull">Загрузить с GitHub</button><button class="btn ghost" id="gsOff" style="color:var(--bad)">Отключить</button></div>`
  :`<div class="row" style="flex-wrap:wrap;gap:8px"><input class="inp" id="gsTok" type="password" placeholder="GitHub token (только право gist)" autocomplete="off" style="flex:1 1 220px;min-width:0"><input class="inp" id="gsId" placeholder="ID gist — если уже есть" autocomplete="off" style="flex:1 1 160px;min-width:0"><button class="btn pri" id="gsOn">Подключить</button></div>
   <details class="small" style="margin-top:8px"><summary><b>Как получить токен</b></summary><ol style="padding-left:20px;line-height:1.6;margin:8px 0 0"><li>github.com → Settings → Developer settings → Personal access tokens → Tokens (classic).</li><li>Generate new token, отметь только <b>gist</b>, срок — например, 1 год.</li><li>Скопируй токен сюда. На втором устройстве впиши тот же токен и ID gist (он появится здесь после первой отправки).</li></ol></details>`}
  <div class="small muted" id="gsSt" style="margin-top:8px"></div>`);}
function gistBind(app){const st=$('#gsSt',app);const busy=async(f,ok)=>{st.textContent='Связываюсь с GitHub…';try{await f();st.innerHTML='<span style="color:var(--ok)">'+ok+'</span>';return true;}catch(e){st.innerHTML='<span class="bad-t">'+esc(e.message||'Ошибка сети')+'</span>';return false;}};
  const on=$('#gsOn',app);if(on)on.addEventListener('click',()=>{const t=$('#gsTok',app).value.trim();if(!t){toast('Вставь токен');return;}gistSet({t,id:$('#gsId',app).value.trim()});vPrefs(app);});
  const off=$('#gsOff',app);if(off)off.addEventListener('click',()=>{gistSet(null);vPrefs(app);});
  const pu=$('#gsPush',app);if(pu)pu.addEventListener('click',()=>busy(gistPush,'✓ Прогресс отправлен. ID gist: '+esc(gistCfg().id||'')).then(ok=>{if(!ok)return;const g=gistCfg();softRender();($('#gsSt')||st).innerHTML='<span style="color:var(--ok)">✓ Прогресс отправлен.</span> ID для второго устройства: <code>'+esc(g.id||'')+'</code>';}));
  const pl=$('#gsPull',app);if(pl)pl.addEventListener('click',async()=>{st.textContent='Загружаю…';try{const o=await gistPull();if(!o||typeof o.c!=='object')throw new Error('Файл повреждён');
    modal(`<h3 style="font-size:22px;margin-bottom:8px">Загрузить прогресс?</h3><p>В GitHub лежит версия${o.at?' от '+esc(new Date(o.at).toLocaleString('ru-RU')):''}. Лучше объединить: останется всё, что ты сделал на обоих устройствах.</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" id="mNo">Отмена</button><button class="btn" id="mYes">Заменить</button><button class="btn pri" id="mMrg">Объединить</button></div>`);
    $('#mNo').addEventListener('click',closeModal);$('#mMrg').addEventListener('click',()=>{progMerge(o);closeModal();toast('Прогресс объединён');applyTheme();render();});$('#mYes').addEventListener('click',()=>{progApply(o);closeModal();toast('Прогресс загружен');applyTheme();render();});st.textContent='';}catch(e){st.innerHTML='<span class="bad-t">'+esc(e.message||'Ошибка сети')+'</span>';}});}
function siteDict(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return null;
  const h={};let rec=null;
  return {onPartial:f=>{h.p=f;},onFinal:f=>{h.f=f;},onState:f=>{h.s=f;},
    start:()=>new Promise((res,rej)=>{try{
      rec=new SR();rec.lang='en-US';rec.interimResults=true;rec.continuous=true;let started=false;
      rec.onstart=()=>{started=true;h.s&&h.s({state:'listening'});res();};
      rec.onresult=e=>{let fin='',part='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin+=x[0].transcript;else part+=x[0].transcript;}
        if(fin&&h.f)h.f({text:fin.trim()});if(h.p)h.p({text:part.trim()});};
      rec.onerror=e=>{if(!started)rej({code:(e.error==='not-allowed'||e.error==='service-not-allowed')?'not_granted':'error'});};
      rec.onend=()=>{h.s&&h.s({state:'idle'});rec=null;};
      rec.start();}catch(e){rej({code:'error'});}}),
    stop:()=>{try{rec&&rec.stop();}catch(e){}return Promise.resolve();}};}
/* is the pack saved, and long enough for the index? New phrases are added to old packs */
async function sitePackOK(c,i){const m=await c.match('audio/'+AUD.packs[i]+'.mp3');return !!m&&(+m.headers.get('content-length')||(await m.blob()).size)>=audPackLen(i);}
async function siteOfflineCount(){if(!('caches' in window))return -1;try{if(!AUD.idx)await audLoad();const c=await caches.open(SITE_AC);return (await Promise.all((AUD.packs||[]).slice(0,AUD.nl).map((p,i)=>sitePackOK(c,i)))).filter(Boolean).length;}catch(e){return -1;}}
/* the recordings a learner needs in the next weeks: the shared packs, his units and the next five on his way. The whole book is ~170 MB, this is a small part of it */
function siteMine(){const on=new Set(U.filter(u=>{const x=P.us[u.id];return x&&(x.on||x.kn)||unitStats(u).seen>0;}).map(u=>u.id.toLowerCase()));pathOrder().filter(u=>!on.has(u.id.toLowerCase())).slice(0,5).forEach(u=>on.add(u.id.toLowerCase()));
  return AUD.packs.slice(0,AUD.nl).map((p,i)=>i).filter(i=>{const m=/^x?u0*(a?\d+)$/.exec(AUD.packs[i]);return !m||on.has(m[1]);});}
/* what is still to download: [number of packs, bytes] */
async function siteNeed(list){const c=await caches.open(SITE_AC);let n=0,b=0;await Promise.all(list.map(async i=>{if(!(await sitePackOK(c,i))){n++;b+=audPackLen(i);}}));return[n,b];}
const mbTxt=b=>Math.max(1,Math.round(b/1e6))+' МБ';
let SITE_DL=null;
async function siteOffline(onP,only){
  if(SITE_DL)return SITE_DL;
  SITE_DL=(async()=>{
    if(!('caches' in window))throw new Error('nocache');
    try{navigator.storage&&navigator.storage.persist&&await navigator.storage.persist();}catch(e){}
    if(!AUD.idx&&!(await audLoad()))throw new Error('index');
    const c=await caches.open(SITE_AC);const urls=AUD.packs.slice(0,AUD.nl).map(p=>'audio/'+p+'.mp3');let done=0,fail=0;const q=(only||urls.map((u,i)=>i)).slice(),tot=q.length;
    const work=async()=>{while(q.length){const i=q.shift(),u=urls[i];try{if(!(await sitePackOK(c,i))){const r=await fetch(u,{cache:'reload'}); /* reload: the service worker does not answer from its own copy */ if(!r.ok)throw 0;await c.put(u,r);}}catch(e){fail++;}done++;onP&&onP(done,tot);}};
    await Promise.all([work(),work(),work()]);
    try{for(const u of ['./','index.html','kk.html','data/units.json','data/units.kk.json','data/verbs.kk.json','data/twins.kk.json','data/blocks.kk.json','data/verbs.json','data/twins.json','data/blocks.json','data/dict.json','audio/dict.json','audio/index.json']){const r=await fetch(u,{cache:'no-store'});if(r.ok)await (await caches.open('egu-shell-rt')).put(u,/* kk.html may come through a redirect (/kk), such an answer cannot open a page */r.redirected?new Response(r.body,{status:r.status,headers:r.headers}):r);}}catch(e){}
    // the big dictionary goes to the cache of the service worker under the same address with its version, without being read into memory
    try{const bv=(await (await fetch('data/dict.json')).json()).bv,d=await caches.open('egu-dict-v1');for(const f of ['base','ru']){const u='data/dict-'+f+'.json?v='+bv;if(await d.match(u))continue;const r=await fetch(u);if(!r.ok)continue;for(const k of await d.keys())if(k.url.includes('dict-'+f+'.json'))await d.delete(k);await d.put(u,r);}}catch(e){}
    return {done,fail,total:tot};
  })();
  try{return await SITE_DL;}finally{SITE_DL=null;}
}
function sitePrefsHTML(sec){const k=siteKey();
  const pv=siteProv(),A=AIP[pv];
  return `${sec('ai','ИИ-помощник',`<p style="margin-top:0">«Скажи своё», «Почему?», «Объясни своими словами» и перевод слов в словаре работают через твой личный ключ ИИ. Без ключа всё остальное работает полностью. Ключ хранится только в этом браузере, отправляется напрямую выбранному сервису и не попадает в экспорт прогресса.</p>
   <div class="field" style="margin-top:0"><label>Сервис</label><div class="seg v">${Object.entries(AIP).map(([id,x])=>`<button class="chip ${pv===id?'on':''}" data-aip="${id}"><b>${x.n}</b>${x.free?'<small>есть бесплатно</small>':''}</button>`).join('')}</div></div>
   <div class="row" style="flex-wrap:wrap;gap:8px"><input class="inp" id="apiKey" type="password" autocomplete="off" spellcheck="false" placeholder="${k?'Ключ сохранён · •••• '+esc(k.slice(-4)):A.ph}" style="flex:1 1 240px;min-width:0">
    <button class="btn pri" id="apiSave">Сохранить</button>${k?'<button class="btn" id="apiTest">Проверить</button><button class="btn ghost" id="apiDel" style="color:var(--bad)">Удалить</button>':''}</div>
   <div class="small muted" id="apiSt" style="margin-top:8px">${k?'Ключ для «'+A.n+'» сохранён.':'Ключ для «'+A.n+'» не задан. Получить: '+A.url}</div>
   <details class="small" style="margin-top:10px"><summary><b>Модель и как получить ключ</b></summary>
    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><input class="inp" id="apiModel" placeholder="${esc(A.d)}" value="${esc(ls('egu5.aimodel.'+pv))}" style="flex:1 1 220px;min-width:0"><button class="btn" id="apiModelSave">Сохранить модель</button></div>
    <p class="muted">Оставь поле пустым — будет модель по умолчанию (${esc(A.d)}). Если сервис ответит, что модели нет, впиши актуальное название из его документации.</p>
    <ol style="margin:8px 0 0;padding-left:20px;line-height:1.6"><li><b>Gemini</b> — aistudio.google.com/apikey: ключ бесплатный, с дневным лимитом.</li><li><b>Claude</b> — console.anthropic.com → Billing → API Keys (оплата по факту, отдельно от подписки).</li><li><b>OpenAI</b> — platform.openai.com/api-keys.</li><li><b>OpenRouter</b> — openrouter.ai/keys: один ключ ко многим моделям, есть бесплатные.</li></ol>
    <p class="muted">Совет: поставь в консоли сервиса месячный лимит расходов.</p></details>`)}
  ${gistHTML(sec)}
  ${sec('offline','Офлайн и установка',`<p style="margin-top:0" id="offSt">Проверяю, что уже сохранено…</p>
   <div class="row"><button class="btn pri" id="offMy">Скачать мои темы</button><button class="btn ghost" id="offDl">Скачать всю книгу</button></div>
   <div class="bar" id="offBar" style="margin-top:10px" hidden><i style="display:block;height:100%;width:0;background:var(--blue2);transition:width .2s"></i></div>
   <p class="small muted" style="margin-bottom:0">«Мои темы» — начатые и пять следующих, плюс диалоги, медицина и глаголы. Озвучка открытых уроков сохраняется и сама.</p>
   <h3 style="margin:18px 0 6px;font-size:17px">Как приложение</h3>
   <ul class="small" style="margin:0;padding-left:20px;line-height:1.65">
    <li><b>iPhone / iPad:</b> Safari → кнопка «Поделиться» → «На экран „Домой“». Откроется без адресной строки, как обычное приложение.</li>
    <li><b>Mac:</b> Safari → меню «Файл» → «Добавить в Dock». В Chrome — значок установки справа в адресной строке.</li>
    <li><b>Android:</b> Chrome → ⋮ → «Установить приложение».</li></ul>
   <p class="small muted" style="margin-bottom:0">Прогресс хранится в браузере каждого устройства отдельно. Чтобы перенести его, используй «Скопировать / Вставить прогресс» ниже.</p>`)}`;}
/* «Добавить ключ ИИ» leads to the field itself, not to the top of a long page */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-key]'))setTimeout(()=>{const k=$('#apiKey');if(k){k.scrollIntoView({block:'center'});k.focus({preventScroll:true});}},150);});
function siteICS(hm){const [h,m]=hm.split(':').map(Number);const d=new Date();const p=n=>String(n).padStart(2,'0');
  const st=`${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}T${p(h)}${p(m)}00`;const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const url=location.href.split('#')[0]+'#plan';
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grammar in Use trainer//RU','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:egu-daily-'+Date.now()+'@grammar-trainer','DTSTAMP:'+now,'DTSTART:'+st,'DURATION:PT15M','RRULE:FREQ=DAILY','SUMMARY:Английский — план на сегодня','DESCRIPTION:Открой тренажёр: '+url,'URL:'+url,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Пора заниматься английским','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');}
function sitePrefsBind(app){
  const rg=$('#remGo',app);if(rg)rg.addEventListener('click',()=>{const v=$('#remT',app).value||'20:00';P.m.remT=v;touchMeta();const ics=siteICS(v);
    if(/iPhone|iPad|iPod/.test(navigator.userAgent)){location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);return;}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='grammar-reminder.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);toast('Файл напоминания скачан — открой его');});
  const st=$('#apiSt',app),inp=$('#apiKey',app);
  const save=$('#apiSave',app);if(save)save.addEventListener('click',()=>{const v=(inp.value||'').trim();if(!v){toast('Вставь ключ в поле');return;}
    const A=AIP[siteProv()];if(!A.re.test(v)&&save.dataset.warned!==v){save.dataset.warned=v;st.innerHTML=`<span class="bad-t">Ключ «${esc(A.n)}» обычно начинается с «${esc(A.ph.replace('…',''))}». Проверь его или нажми «Сохранить» ещё раз.</span>`;return;}
    siteSetKey(v);SMP.api=siteSample();SMP.denied=false;sitePlanReset();toast('Ключ сохранён');vPrefs(app);});
  $$('[data-aip]',app).forEach(b=>b.addEventListener('click',()=>{ls(SITE_PROV,b.dataset.aip);SMP.api=siteKey()?siteSample():null;SMP.denied=false;vPrefs(app);}));
  {const ms=$('#apiModelSave',app);if(ms)ms.addEventListener('click',()=>{ls('egu5.aimodel.'+siteProv(),($('#apiModel',app).value||'').trim());toast('Модель сохранена');});}
  gistBind(app);
  const del=$('#apiDel',app);if(del)del.addEventListener('click',()=>{siteSetKey('');SMP.api=null;sitePlanReset();toast('Ключ удалён');vPrefs(app);});
  const tst=$('#apiTest',app);if(tst)tst.addEventListener('click',async()=>{tst.disabled=true;st.textContent='Проверяю ключ…';
    try{const j=await siteSample().json('Reply with this JSON exactly: {"ok":true,"hello":"Ключ работает"}',{modelTier:'quick'});st.innerHTML='<span style="color:var(--ok)"><b>✓ Ключ работает</b></span> ('+esc(AIP[siteProv()].n)+', '+esc(siteModel(true))+').';}
    catch(e){st.innerHTML='<span class="bad-t">'+esc(smpErr(e))+'</span>';}tst.disabled=false;});
  const off=$('#offSt',app),btn=$('#offDl',app),bar=$('#offBar',app);
  const my=$('#offMy',app);
  const show=async()=>{if(!off)return;if(await siteOfflineCount()<0){off.textContent='Этот браузер не умеет сохранять файлы для офлайна.';return;}
    const all=await siteNeed(AUD.packs.slice(0,AUD.nl).map((p,k)=>k)),mine=await siteNeed(siteMine());if(!off.isConnected)return;
    off.innerHTML=!all[0]?'<b class="ok-t">✓ Вся озвучка сохранена</b>, тренажёр работает без интернета.':!mine[0]?'<b class="ok-t">✓ Озвучка твоих тем сохранена</b>, они работают без интернета.':'Сами уроки уже работают без интернета. Осталось скачать голос.';
    my.hidden=!mine[0];my.textContent=`Скачать мои темы (${mbTxt(mine[1])})`;btn.textContent=all[0]?`Скачать всю книгу (${mbTxt(all[1])})`:'Проверить и докачать';};
  show();
  const load=(b,list)=>async()=>{btn.disabled=my.disabled=true;bar.hidden=false;const i=bar.firstElementChild;i.style.width='0';
    try{const r=await siteOffline((d,t)=>{i.style.width=(100*d/t).toFixed(1)+'%';if(off)off.textContent=`Скачиваю озвучку: ${d} из ${t}…`;},list&&list());
      toast(r.fail?`Готово, но ${r.fail} не скачалось — нажми ещё раз`:'Готово, доступно без интернета');}
    catch(e){toast('Не получилось скачать — проверь интернет');}
    btn.disabled=my.disabled=false;show();};
  if(btn)btn.addEventListener('click',load(btn));if(my)my.addEventListener('click',load(my,siteMine));
}
function sitePlanReset(){const p=P.m.plan;if(p&&Array.isArray(p.steps)&&!p.steps.some(x=>x.done)){P.m.plan=null;touchAuto();}}
