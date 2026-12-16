/* ================= audio review: hands-free listening across studied units ================= */
let AP=null;
function apUnits(src){
  if(src==='weak'){const w=U.map(weakOf).filter(x=>x.enough&&(x.rate>=0.12||x.recent>=0.25)).sort((a,b)=>b.score-a.score).slice(0,6).map(x=>x.u);if(w.length)return w;}
  const on=U.filter(u=>P.us[u.id]&&P.us[u.id].on);const last=P.m.lastUnit&&UB[P.m.lastUnit];
  if(last&&!on.includes(last))on.push(last);
  return on.length?on:[nextNewUnit()||U[0]];
}
function apItems(units,mode,n){
  const per=Math.max(3,Math.ceil(n/units.length)+2),out=[];
  for(const u of units){const pool=[];
    for(const c of u.c){
      if(c.y==='t'&&c.a&&c.a[0])pool.push({en:plain(c.a[0]),ru:c.f,u:u.id,w:3});
      else if((c.y==='g'||c.y==='c')&&c.full&&!/___/.test(c.full))pool.push({en:plain(c.full),ru:'',u:u.id,w:1});
      else if(c.y==='e'&&c.a&&c.a[0])pool.push({en:plain(c.a[0]),ru:'',u:u.id,w:1});}
    for(const it of listenItems(u))pool.push({en:plain(it.en),ru:it.ru,u:u.id,w:2});
    let ok=pool.filter(x=>{const k=x.en.split(/\s+/).length;return k>=3&&k<=18&&!/___|…|\.\.\.|\/|→/.test(x.en);});
    if(mode==='tr')ok=ok.filter(x=>x.ru&&!/^Правильно:/.test(x.ru));
    const seen=new Set();ok=shuffle(ok).sort((a,b)=>b.w-a.w).filter(x=>{const k=normBase(x.en);if(seen.has(k))return false;seen.add(k);return true;});
    out.push(...ok.slice(0,per));}
  return shuffle(out).slice(0,n);
}
function vAudio(app){
  const m=P.m;const mode=m.apMode||'rep',src=m.apSrc||'mine',n=m.apN||20;
  if(AP&&AP.list.length){return apRender(app);}
  const units=apUnits(src);
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">Аудиоповторение</h1><p class="muted" style="margin:0 0 16px">Занятие без рук: тренажёр читает фразы из твоих тем, а ты повторяешь вслух в паузах. Удобно в дороге или на прогулке — держи экран включённым.</p>
   <div class="panel"><div class="ap-f"><div class="small muted">Что делать</div><div class="chips">${[['rep','Слушай и повторяй'],['tr','Переведи вслух']].map(([k,l])=>`<button class="chip ${mode===k?'on':''}" data-apm="${k}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">${mode==='tr'?'Видишь фразу по-русски, в паузе говоришь её по-английски, потом слышишь правильный вариант и повторяешь за диктором.':'Слышишь фразу, в паузе повторяешь её вслух с той же интонацией (шэдоуинг), потом фраза звучит ещё раз.'}</p></div>
    <div class="ap-f"><div class="small muted">Откуда фразы</div><div class="chips">${[['mine','Мои юниты'],['weak','Слабые места']].map(([k,l])=>`<button class="chip ${src===k?'on':''}" data-aps="${k}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">${units.slice(0,6).map(u=>esc(unitLabel(u))).join(' · ')}${units.length>6?` и ещё ${units.length-6}`:''}</p></div>
    <div class="ap-f"><div class="small muted">Сколько фраз</div><div class="chips">${[10,20,40].map(k=>`<button class="chip ${n===k?'on':''}" data-apn="${k}">${k} · ≈${Math.max(1,Math.round(k*(mode==='tr'?0.5:0.35)))} мин</button>`).join('')}</div></div>
    <button class="btn pri big" id="apGo" style="width:100%;margin-top:6px">Начать</button></div>`;
  $$('[data-apm]',app).forEach(b=>b.addEventListener('click',()=>{m.apMode=b.dataset.apm;touchMeta();vAudio(app);}));
  $$('[data-aps]',app).forEach(b=>b.addEventListener('click',()=>{m.apSrc=b.dataset.aps;touchMeta();vAudio(app);}));
  $$('[data-apn]',app).forEach(b=>b.addEventListener('click',()=>{m.apN=+b.dataset.apn;touchMeta();vAudio(app);}));
  $('#apGo',app).addEventListener('click',()=>{const list=apItems(units,mode,n);if(!list.length){toast('Пока нет подходящих фраз — начни любой юнит');return;}
    AP={list,i:0,mode,playing:false,phase:'',done:0};apRender(app);apRun(app);});
}
function apRender(app){
  const a=AP;if(!a)return vAudio(app);
  if(a.i>=a.list.length){app.innerHTML=`<div class="done panel"><h2>Готово ✓</h2><p class="muted">Прослушано и проговорено: ${plural(a.done,'фраза','фразы','фраз')}.</p><div class="row" style="justify-content:center"><button class="btn pri" id="apAgain">Ещё раз</button><button class="btn" id="apNew">Новый набор</button><a class="btn ghost" href="#review">К карточкам</a></div></div>`;
    $('#apAgain',app).addEventListener('click',()=>{a.i=0;a.done=0;apRender(app);apRun(app);});$('#apNew',app).addEventListener('click',()=>{AP=null;vAudio(app);});apWake(false);return;}
  const it=a.list[a.i],u=UB[it.u];const showEn=a.mode!=='tr'||a.phase==='en'||a.phase==='rep'||!a.playing;
  const ph={think:'Скажи по-английски…',en:'Слушай',rep:'Повтори вслух',rep2:'Повтори ещё раз',listen:'Слушай'}[a.phase]||'';
  app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="apEnd">← Закончить</button></div>
   <div class="sess"><div class="prog"><span>${a.i+1} / ${a.list.length}</span><div class="bar"><i class="m" style="width:${a.i/a.list.length*100}%"></i></div><span>${a.done} ✓</span></div>
   <div class="fc ap-card"><div class="ty"><span>${a.mode==='tr'?'Переведи вслух':'Слушай и повторяй'}</span><span class="ty-r">${u?`<a href="${unitHash(u)}">${esc(unitLabel(u))}</a>`:''}</span></div>
    ${it.ru&&!/^Правильно:/.test(it.ru)?`<div class="${a.mode==='tr'?'fr':'ruh'}">${esc(it.ru)}</div>`:''}
    <div class="fr ap-en ${showEn?'':'ap-hid'}">${showEn?esc(it.en):'• • •'}</div>
    <div class="ap-ph" role="status" aria-live="polite">${a.playing?esc(ph):'Пауза'}</div>
    <div class="shbar" style="justify-content:center"><button class="ico" id="apPrev" aria-label="Предыдущая фраза">${IC.prev}</button><button class="ico on ap-big" id="apPlay" aria-label="${a.playing?'Пауза':'Играть'}">${a.playing?IC.pause:IC.play}</button><button class="ico" id="apNext" aria-label="Следующая фраза">${IC.next}</button></div></div></div>`;
  $('#apEnd',app).addEventListener('click',()=>{a.playing=false;stopSpeech();apWake(false);AP=null;vAudio(app);});
  $('#apPlay',app).addEventListener('click',()=>{if(a.playing){a.playing=false;stopSpeech();apWake(false);apRender(app);}else apRun(app);});
  $('#apPrev',app).addEventListener('click',()=>{a.i=Math.max(0,a.i-1);a.skip=1;stopSpeech();if(!a.playing)apRender(app);});
  $('#apNext',app).addEventListener('click',()=>{a.i=Math.min(a.list.length,a.i+1);a.skip=1;stopSpeech();if(!a.playing)apRender(app);});
}
const WL={on:false,l:null,p:false};
async function apWake(on){WL.on=!!on;try{if(on){if(WL.l||WL.p||!navigator.wakeLock||document.visibilityState!=='visible')return;WL.p=true;let l;try{l=await navigator.wakeLock.request('screen');}finally{WL.p=false;}l.addEventListener('release',()=>{if(WL.l===l)WL.l=null;});WL.l=l;if(!WL.on){WL.l=null;await l.release();}}else if(WL.l){const l=WL.l;WL.l=null;await l.release();}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&WL.on)apWake(true);});
async function apRun(app){
  const a=AP;if(!a||a.playing)return;a.playing=true;const tok=a.tok=(a.tok||0)+1;const live=()=>a.playing&&AP===a&&a.tok===tok;apWake(true);
  const wait=async ms=>{const t0=Date.now();while(Date.now()-t0<ms&&live()&&!a.skip)await sleep(120);};
  const gap=t=>{const w=plain(t).split(/\s+/).length;return Math.max(1600,w*520/(P.m.rate||1))*(P.m.shPause||1);};
  const step=async(ph,fn)=>{if(!live()||a.skip)return false;a.phase=ph;if(VIEW.r==='audio')apRender($('#app'));await fn();return live()&&!a.skip;};
  while(live()&&a.i<a.list.length){
    a.skip=0;const it=a.list[a.i],idx=a.i;let ok=true;
    if(a.mode==='tr')ok=await step('think',()=>wait(gap(it.en)+900))&&await step('en',()=>say(it.en))&&await step('rep',()=>wait(gap(it.en)));
    else ok=await step('listen',()=>say(it.en))&&await step('rep',()=>wait(gap(it.en)))&&await step('en',()=>say(it.en))&&await step('rep2',()=>wait(gap(it.en)));
    if(!live())break;
    if(ok&&a.i===idx){a.i++;a.done++;const k=dayKey(today());const d=P.m.days[k]||(P.m.days[k]={n:0,nw:0,q:0});d.l=(d.l||0)+1;}
  }
  if(AP===a&&a.tok===tok){a.playing=false;a.phase='';touchMeta();if(VIEW.r==='audio')apRender($('#app'));if(a.i>=a.list.length)apWake(false);}
}
