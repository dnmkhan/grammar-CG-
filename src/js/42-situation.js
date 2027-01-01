/* ================= «Ситуация дня»: a short dialogue — the partner says a line, the learner answers aloud or in writing =================
   Data: EXTRA.situations (content/situations.txt). Each answer is compared with 2–3 samples through judge() with a soft tolerance;
   a free answer that differs is never «wrong» here — the learner just compares it with the sample and repeats the sample aloud.
   Nothing goes to FSRS or the day log. P.m.sit{id:day} remembers finished dialogues (to rotate them in the plan), P.m.std = day of the last plan step.
   Step 2 (#30): with AI access (SMP.api) an answer that did not match a sample goes to the AI (sitAI): is it correct, one main mistake in
   Russian, the corrected sentence with the structure in **bold**. While it waits the learner can press «Не ждать» (= step 1); any error or
   a timeout falls back to step 1 silently. Corrected sentences (≤3) are said aloud at the end in the «Скажи правильно» block (40-say-right).
   AI state lives only in SITX (a.ai), never in P. */
const SITS=EXTRA.situations||[],SITB={};SITS.forEach(s=>{SITB[s.id]=s;});
let SITX=null;
function sitUnitOn(id){const x=P.us[id],u=UB[id];return !!u&&(!!(x&&(x.on||x.kn))||unitStats(u).seen>0);}
function sitReady(s){return s.units.every(sitUnitOn);}
/* for the plan: a dialogue whose units are all started, the one done longest ago first (never the same as last time if there is a choice) */
function sitPick(){const done=P.m.sit||{};const ok=SITS.filter(sitReady);if(!ok.length)return null;
  const last=ok.length>1?Object.entries(done).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]:null;
  return ok.filter(s=>s.id!==last).sort((a,b)=>(done[a.id]||0)-(done[b.id]||0)||SITS.indexOf(a)-SITS.indexOf(b))[0]||ok[0];}
function sitCheck(tr,v){const r=judge({y:'t',a:tr.a.map(a=>plain(a)),f:'',ru:''},v);
  let best=tr.a[0],err=1e9;for(const a of tr.a){const d=speakDiff(v,a);if(d<err){err=d;best=a;}}
  const dg=!r.ok&&r.dg&&!dgSoft(r.dg.k)?r.dg:null; // a sure mistake is named even without an AI key
  if(r.ok){const i=tr.a.findIndex(a=>plain(a)===r.best);return{st:'ok',best:i>=0?tr.a[i]:best,err:0};}
  return{st:r.mid||err<=2?'mid':'cmp',best,err,dg};}
function sitStart(id,plan){const s=SITB[id];if(!s)return null;SITX={id,i:0,ans:s.turns.map(()=>({st:null,given:'',best:null,err:0,rep:0,ai:null})),plan:plan||null,fin:false,sayr:null,bl:blOffer(2),used:[]};return SITX;}
const SIT_AI_MS=25000;let SIT_AI_N=0;
function sitAICan(){return !!SMP.api&&!SMP.denied;}
async function sitAI(s,tr,given){
  const prompt=`You check one spoken line of a Russian-speaking learner (English level A2–B1) in a short role-play dialogue.
Situation: ${s.sc}
The partner said: "${tr.l}"
What the learner had to say (in Russian): ${tr.g}
Target grammar: ${tr.gr}. Units of English Grammar in Use: ${s.units.map(u=>UB[u]?u+' ('+plain(UB[u].t)+')':u).join(', ')}
Sample answers: ${tr.a.map(plain).join(' | ')}
Learner's answer: ${given}
The answer may come from voice dictation: ignore punctuation, capital letters and the spelling of names. Do not require the sample wording: any natural, grammatically correct answer that does the task is correct. Focus on the target grammar and report only one main grammar mistake.
Reply with only JSON: {"ok":true or false,"why":"if ok: one short sentence in Russian with «ты» saying what is good; else: the main mistake explained in 1–2 short sentences in Russian with «ты»","fixed":"if not ok: the learner's sentence with the smallest corrections, the corrected grammar structure wrapped in **double asterisks**; if ok: empty string","ru":"if not ok: natural Russian translation of the corrected sentence","unit":"if not ok: the number of the unit from the list above that explains the mistake"}`;
  const j=await SMP.api.json(prompt,{modelTier:'quick',cache:false});
  if(!j||typeof j.ok!=='boolean')throw{code:'invalid_json'};
  const fixed=String(j.fixed||'').replace(/[\r\n]+/g,' ').trim().slice(0,300);
  if(!j.ok&&!/[A-Za-z]/.test(fixed))throw{code:'invalid_json'};
  return{ok:j.ok,why:String(j.why||'').slice(0,400),fixed:j.ok?'':fixed,ru:/[а-яё]/i.test(j.ru||'')?String(j.ru).slice(0,300):'',unit:s.units.includes(String(j.unit))?String(j.unit):s.units[0]};}
/* mistakes that the AI found → the learner's own cards, by his choice (the same cards as in «Разговор», 21-weak-spots) */
function sitMine(x){return x.ans.map(a=>{const i=a.ai;if(!i||i.ok!==false||!i.fixed)return null;const e={sentence:a.given.trim(),fixed:plain(i.fixed),why:i.why,ru:i.ru,unit:i.unit};if(!myOk(e))return null;e.id=myId(e);return e;}).filter(Boolean);}
const sitMineHTML=x=>{const L=sitMine(x);return L.length?`<div class="sit-mine"><h3>Твои ошибки в карточки</h3><p class="small muted">Добавленные вернутся завтра: сначала исправить, потом сказать с русского.</p>${L.map(e=>`<div class="sit-my"><div><del lang="en">${esc(e.sentence)}</del><div lang="en"><b>${esc(e.fixed)}</b></div></div>${myBtn(e.id)}</div>`).join('')}</div>`:'';};
/* corrected sentences from the AI → items for the «Скажи правильно» block (same shape as sayRItems in 40-say-right) */
function sitSayR(x){if(!x.sayr){const out=[];
    x.ans.forEach((a,i)=>{const f=a.ai&&a.ai.ok===false&&a.ai.fixed;if(!f||out.length>=SAYR_MAX)return;const full=plain(f);
      if(spkTarget(full).split(' ').length<2)return;out.push({id:'sit:'+x.id+':'+i,full,hl:/\*\*/.test(f)?f:sayRDiff(a.given,full),st:null,given:'',err:0});});
    x.sayr=out;}
  return x.sayr;}
function vSituation(app){
  const id=VIEW.sit;
  if(!id||!SITB[id]){const done=P.m.sit||{};
    app.innerHTML=`<div class="kick">Говорение</div><h1>Ситуация дня</h1><p class="muted" style="margin:8px 0 14px">Четыре реплики: ответь вслух или текстом, потом сравни с образцом.</p>
     <div class="sit-list">${SITS.map((s,i)=>[(sitReady(s)?0:2)+(done[s.id]?1:0),i,s]).sort((a,b)=>a[0]-b[0]||(done[a[2].id]||0)-(done[b[2].id]||0)||a[1]-b[1]).map(x=>x[2]).map((s,i)=>`<a class="panel sit-li ${i?'':'sit-now mc'}" href="#situation/${esc(s.id)}"><b>${esc(s.t)}</b><span class="small muted">${esc(s.sc)}</span><span class="small sit-u">${unitsShort(s.units)}${sitReady(s)?'':' · темы ещё впереди'}${done[s.id]?' · ✓ пройдено':''}</span></a>`).join('')}</div>`;
    return;}
  if(!SITX||SITX.id!==id||SITX.plan)sitStart(id);
  app.innerHTML='<div id="sitBox"></div>';sitRender($('#sitBox',app));
}
function sitTurnHTML(s,x,i,cur){const tr=s.turns[i],a=x.ans[i];
  let h=`<div class="sit-t${cur?' cur':''}" data-sti="${i}"><div class="sit-bub them"><div class="sit-who small muted">Собеседник</div><div class="full"><span lang="en">${esc(tr.l)}</span>${spkBtn(tr.l)}</div><div class="small muted sit-ru">${esc(tr.lr)}</div></div>`;
  if(!cur&&a.st){h+=`<div class="sit-bub me"><div class="sit-who small muted">Ты</div>${a.st==='self'?`<div class="full"><span>${md(a.best||tr.a[0])}</span></div>`:`<div lang="en">${esc(a.given)}</div>`}</div></div>`;return h;}
  if(!cur)return h+'</div>';
  h+=`<div class="sit-task"><div class="small muted">Твоя реплика · ${esc(tr.gr)}</div><p>${esc(tr.g)}</p>${!a.st&&x.bl.some(id=>!x.used.includes(id))?`<div class="sit-bl small"><span class="muted">Подойдёт? Вставь:</span> ${x.bl.filter(id=>!x.used.includes(id)).map(id=>`<b lang="en">${esc(BLB[id].t)}</b>`).join(' <span class="muted">или</span> ')}</div>`:''}</div>`;
  if(!a.st){
    h+=`<textarea class="pin sit-in" id="sitIn" rows="2" placeholder="${D.api?'Нажми на микрофон и скажи по-английски (или напиши)…':'Напиши ответ по-английски…'}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" aria-label="Твой ответ">${esc(a.given)}</textarea>
     <div class="act sit-act">${D.api?`<button class="ico mic" id="sitMic" title="Сказать вслух" aria-label="Сказать вслух">${IC.mic}</button>`:''}<button class="btn pri" id="sitChk" data-primary>Проверить</button><button class="btn ghost" id="sitSelf">Ответил мысленно</button></div>
     <div class="small muted">Говорить сейчас неудобно? Ответь мысленно и нажми «Ответил мысленно» — откроется образец.</div>`;
  }else if(a.ai&&a.ai.busy){
    h+=`<div class="small muted">Ты сказал: <span lang="en">${esc(a.given)}</span></div><div class="ai-box sit-wait" role="status"><b>${esc(aiName())} разбирает твой ответ…</b><div class="small muted">Обычно несколько секунд.</div></div>
     <div class="act sit-act"><button class="btn ghost" id="sitNoWait">Не ждать — показать образец</button></div>`;
  }else{
    const ai=a.ai&&!a.ai.busy&&!a.ai.skip?a.ai:null,best=ai&&!ai.ok?ai.fixed:(a.best||tr.a[0]);
    if(ai)h+=ai.ok?`<div class="res ok">${IC.ok}Верно — так можно сказать!</div><div class="ai-box ok sit-ai"><b>${esc(aiName())}: ошибок нет ✓</b>${ai.why?`<div>${esc(ai.why)}</div>`:''}</div>`
      :`<div class="res mid">${IC.mid}Почти! Есть одна ошибка.</div><div class="ai-box no sit-ai"><b>${esc(aiName())}: главная ошибка</b>${ai.why?`<div>${esc(ai.why)}</div>`:''}<div class="small muted">Ты сказал: <span lang="en">${esc(a.given)}</span></div><div class="full sit-fix"><span><span class="muted small">Правильно: </span><span lang="en">${md(ai.fixed)}</span></span>${spkBtn(ai.fixed)}</div></div>`;
    else if(a.st==='ok')h+=`<div class="res ok">${IC.ok}Отлично — так и можно сказать!</div>`;
    else if(a.st==='mid')h+=`<div class="res mid">${IC.mid}Почти! Сравни с образцом.</div><div class="diff"><span class="muted small">Ты сказал → образец:</span><br>${diffHTML(a.given,spkTarget(best))}</div>`;
    else if(a.st==='cmp')h+=`<div class="res shown">Сравни с образцом. Если сказал по-другому, но с той же конструкцией — это тоже верно.</div><div class="small muted">Ты сказал: <span lang="en">${esc(a.given)}</span></div>`;
    if(!ai&&a.dg&&a.st!=='ok')h+=`<div class="whyw"><b>${esc(a.dg.lab)}:</b> ${md(a.dg.t)}</div>`;
    if(a.bl&&a.bl.length)h+=`<div class="sit-bl small"><span class="ok-t">✓ Своя фраза в разговоре:</span> ${a.bl.map(id=>`<b lang="en">${esc(BLB[id].t)}</b>`).join(', ')}</div>`;
    h+=`<div class="sit-samp"><div class="small muted">${tr.a.length>1?'Так можно ответить':'Образец'}:</div>${tr.a.map(t=>`<div class="full"><span lang="en">${md(t)}</span>${spkBtn(t)}</div>`).join('')}</div>
     <div class="act sit-act"><button class="btn" id="sitRep" data-say="${esc(spkTarget(best))}">${IC.spk}Повтори вслух${a.rep?' ✓':''}</button><button class="btn pri" id="sitNext" data-primary>${i<s.turns.length-1?'Дальше →':'Завершить диалог'}</button></div>`;
  }
  return h+'</div>';}
function sitRender(box){const x=SITX,s=x&&SITB[x.id];if(!s||!box)return;
  const n=s.turns.length;
  const bar=x.fin?'':`<div class="bar"><i class="m" style="width:${x.i/n*100}%"></i></div>`;
  let h=`${x.plan?'':`<div class="prog"><button class="fx-x" type="button" id="sitX" aria-label="Закончить" title="Закончить">${icn('x')}</button>${bar}${x.fin?'':`<span class="sit-n">${x.i+1} / ${n}</span>`}</div>`}<div class="panel sit" id="sit"><div class="sit-h"><div class="kick">Ситуация дня · ${unitsShort(s.units)}</div><h1 class="sit-h1">${esc(s.t)}</h1><p class="small muted" style="margin:4px 0 0">${esc(s.sc)}</p></div>`;
  if(x.fin){const ok=x.ans.filter(a=>a.st==='ok'||(a.ai&&a.ai.ok===true)).length,sr=sitSayR(x);
    h+=`${s.turns.map((_,i)=>sitTurnHTML(s,x,i,false)).join('')}<div class="sit-fin" role="status"><h3>Диалог пройден</h3><p class="muted">${ok===n?`Все ${n} ответа верны — отлично! Завтра попробуй сказать то же быстрее, не глядя в подсказку.`:`${ok?`Верно с первого раза: ${ok} из ${n}. `:''}${sr.length?'Скажи вслух исправленные фразы ниже':'Повтори вслух образцы, которые получились не сразу'} — так конструкция быстрее станет твоей.`}</p>${sayRHTML(x)}${sitMineHTML(x)}
      <div class="row">${x.plan?planNextBtn():''}<button class="btn${x.plan?' ghost':' pri'}" id="sitAgain">Пройти ещё раз</button>${x.plan?'':'<a class="btn ghost" href="#situation">Другие ситуации</a>'}</div></div>`;}
  else{if(x.plan)h+=`<div class="small muted sit-n">Реплика ${x.i+1} из ${n}</div>${bar}`;
    for(let i=0;i<=x.i;i++)h+=sitTurnHTML(s,x,i,i===x.i);}
  box.innerHTML=h+'</div>';sitBind(box);}
function sitBind(box){const x=SITX,s=SITB[x.id];const a=x.ans[x.i],tr=s.turns[x.i];
  const rer=focus=>{try{D.on&&D.api.stop();}catch(e){}sitRender(box);const t=focus&&$(focus,box);if(t)scrollIntoComfort(t);};
  const inp=$('#sitIn',box);
  if(inp)inp.addEventListener('input',()=>{a.given=inp.value;});
  const mic=$('#sitMic',box);if(mic&&inp)mic.addEventListener('click',()=>micClick(mic,inp));
  const chk=()=>{const v=inp?inp.value:'';if(!v.trim()){toast(D.api?'Скажи ответ в микрофон или напиши его':'Напиши ответ по-английски');return;}
    const hit=BLK?Object.keys(P.m.bl||{}).filter(id=>BLB[id]&&blHit(v,BLB[id])):[];a.bl=hit.filter(id=>!x.used.includes(id));a.bl.forEach(id=>{x.used.push(id);blUse(id);});
    const r=sitCheck(tr,hit.reduce((t,id)=>blCut(t,BLB[id]),v)||v);Object.assign(a,{given:v,st:r.st,best:r.best,err:r.err,dg:r.dg,ai:null});
    if(r.st==='ok'||!sitAICan()||!/[A-Za-z]/.test(v)){rer('.sit-t.cur .res');if(r.st!=='ok'&&sayAns())say(r.best);return;}
    const t=++SIT_AI_N,ti=x.i;a.ai={busy:1,t};rer('.sit-wait');
    /* the reply must still belong to this dialogue and turn, and «Не ждать» was not pressed */
    const live=()=>SITX===x&&x.i===ti&&!x.fin&&!!a.ai&&a.ai.t===t&&!!a.ai.busy;
    const back=()=>{if(!live())return;a.ai={skip:1};if(box.isConnected){rer('.sit-t.cur .res');if(sayAns())say(r.best);}};
    const tm=setTimeout(back,SIT_AI_MS);
    sitAI(s,tr,v).then(res=>{clearTimeout(tm);if(!live())return;a.ai=res;if(!box.isConnected)return;rer('.sit-t.cur .res');if(!res.ok&&sayAns())say(res.fixed);},
      e=>{clearTimeout(tm);if(e&&e.code)smpErr(e);back();});};
  const c=$('#sitChk',box);if(c)c.addEventListener('click',chk);
  if(inp)inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();chk();}});
  const nw=$('#sitNoWait',box);if(nw)nw.addEventListener('click',()=>{a.ai={skip:1};rer('.sit-t.cur .res');if(sayAns())say(a.best);});
  const sf=$('#sitSelf',box);if(sf)sf.addEventListener('click',()=>{Object.assign(a,{st:'self',best:tr.a[0],given:''});rer('.sit-samp');});
  const rp=$('#sitRep',box);if(rp)rp.addEventListener('click',()=>{if(!a.rep){a.rep=1;rp.innerHTML=IC.spk+'Повтори вслух ✓';}});
  const nx=$('#sitNext',box);if(nx)nx.addEventListener('click',()=>{stopSpeech();
    if(x.i<s.turns.length-1){x.i++;rer('.sit-t.cur');if(sayAns())say(s.turns[x.i].l);}
    else{x.fin=true;const sm=P.m.sit||(P.m.sit={});sm[x.id]=today();if(x.plan)planDone(x.plan.pi);else touchMeta();rer('.sit-fin');}});
  const X=$('#sitX',box);if(X)X.addEventListener('click',()=>{location.hash='#situation';});
  const ag=$('#sitAgain',box);if(ag)ag.addEventListener('click',()=>{sitStart(x.id,x.plan);rer('#sit');});
  if(x.fin){bindSayR(box,x);myRowsBind(box,sitMine(x));}
  bindPlanNext(box);
  if(inp&&!a.st&&x.i>0&&!matchMedia('(hover:none)').matches){try{inp.focus({preventScroll:true});}catch(e){}}
}
