/* ================= «Ситуация дня»: a short dialogue — the partner says a line, the learner answers aloud or in writing =================
   Data: EXTRA.situations (content/situations.txt). Each answer is compared with 2–3 samples through judge() with a soft tolerance;
   a free answer that differs is never «wrong» here — the learner just compares it with the sample and repeats the sample aloud.
   Nothing goes to FSRS or the day log. P.m.sit{id:day} remembers finished dialogues (to rotate them in the plan), P.m.std = day of the last plan step. */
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
  if(r.ok){const i=tr.a.findIndex(a=>plain(a)===r.best);return{st:'ok',best:i>=0?tr.a[i]:best,err:0};}
  return{st:r.mid||err<=2?'mid':'cmp',best,err};}
function sitStart(id,plan){const s=SITB[id];if(!s)return null;SITX={id,i:0,ans:s.turns.map(()=>({st:null,given:'',best:null,err:0,rep:0})),plan:plan||null,fin:false};return SITX;}
function sitAvatarSVG(id){
  const k=String(id||'');
  if(/clinic|doc|hosp|med|ward/i.test(k))return '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>';
  if(/pharm|drug/i.test(k))return '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M9.5 9.5l5 5"/></svg>';
  if(/cafe|coffee|rest|food/i.test(k))return '<svg viewBox="0 0 24 24"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2"/></svg>';
  if(/uni|campus|exam|prof|study|lect/i.test(k))return '<svg viewBox="0 0 24 24"><path d="M2 10l10-5 10 5-10 5-10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>';
  return '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.5-3.2 4-4.5 7-4.5s5.5 1.3 7 4.5"/></svg>';
}
function vSituation(app){
  const id=VIEW.sit;
  if(!id||!SITB[id]){const done=P.m.sit||{};
    app.innerHTML=`<div class="kick">Говорение</div><h1>Ситуация дня</h1><p class="muted" style="margin:8px 0 16px">Короткий диалог из четырёх реплик: собеседник говорит, ты отвечаешь вслух или текстом. Потом сравниваешь с образцом и повторяешь его вслух.</p>
     <div class="sit-list">${SITS.map(s=>`<a class="panel sit-li" href="#situation/${esc(s.id)}"><span class="sit-li-ic" aria-hidden="true">${sitAvatarSVG(s.id)}</span><div class="sit-li-b"><b>${esc(s.t)}</b><span class="small muted">${esc(s.sc)}</span><span class="small sit-u">${s.units.map(u=>UB[u]?esc(unitLabel(UB[u])):'').join(', ')}${sitReady(s)?'':' · темы ещё впереди'}${done[s.id]?' · ✓ пройдено':''}</span></div></a>`).join('')}</div>`;
    return;}
  if(!SITX||SITX.id!==id||SITX.plan)sitStart(id);
  app.innerHTML='<div id="sitBox"></div>';sitRender($('#sitBox',app));
}
function sitTurnHTML(s,x,i,cur){const tr=s.turns[i],a=x.ans[i];
  let h=`<div class="sit-t${cur?' cur':''}" data-sti="${i}"><div class="sit-row-them"><span class="sit-av" aria-hidden="true">${sitAvatarSVG(s.id)}</span><div class="sit-bub them"><div class="sit-who small muted">Собеседник</div><div class="full"><span lang="en">${esc(tr.l)}</span>${spkBtn(tr.l)}</div><div class="small muted sit-ru">${esc(tr.lr)}</div></div></div>`;
  if(!cur&&a.st){h+=`<div class="sit-bub me"><div class="sit-who small muted">Ты</div>${a.st==='self'?`<div class="full"><span>${md(a.best||tr.a[0])}</span></div>`:`<div lang="en">${esc(a.given)}</div>`}</div></div>`;return h;}
  if(!cur)return h+'</div>';
  h+=`<div class="sit-task"><div class="small muted">Твоя реплика · ${esc(tr.gr)}</div><p>${esc(tr.g)}</p></div>`;
  if(!a.st){
    h+=`<textarea class="pin sit-in" id="sitIn" rows="2" placeholder="${D.api?'Нажми на микрофон и скажи по-английски (или напиши)…':'Напиши ответ по-английски…'}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" aria-label="Твой ответ">${esc(a.given)}</textarea>
     <div class="act sit-act">${D.api?`<button class="ico mic" id="sitMic" title="Сказать вслух" aria-label="Сказать вслух">${IC.mic}</button>`:''}<button class="btn pri" id="sitChk" data-primary>Проверить</button><button class="btn ghost" id="sitSelf">Сказал про себя</button></div>
     <div class="small muted">Говорить сейчас неудобно? Ответь про себя и нажми «Сказал про себя» — откроется образец.</div>`;
  }else{
    const best=a.best||tr.a[0];
    if(a.st==='ok')h+=`<div class="res ok">${IC.ok}Отлично — так и можно сказать!</div>`;
    else if(a.st==='mid')h+=`<div class="res mid">${IC.mid}Почти! Сравни с образцом.</div><div class="diff"><span class="muted small">Ты сказал → образец:</span><br>${diffHTML(a.given,spkTarget(best))}</div>`;
    else if(a.st==='cmp')h+=`<div class="res shown">Сравни с образцом. Если сказал по-другому, но с той же конструкцией — это тоже верно.</div><div class="small muted">Ты сказал: <span lang="en">${esc(a.given)}</span></div>`;
    h+=`<div class="sit-samp"><div class="small muted">${tr.a.length>1?'Так можно ответить':'Образец'}:</div>${tr.a.map(t=>`<div class="full"><span lang="en">${md(t)}</span>${spkBtn(t)}</div>`).join('')}</div>
     <div class="act sit-act"><button class="btn" id="sitRep" data-say="${esc(plain(best))}">${IC.spk}Повтори вслух${a.rep?' ✓':''}</button><button class="btn pri" id="sitNext" data-primary>${i<s.turns.length-1?'Дальше →':'Завершить диалог'}</button></div>`;
  }
  return h+'</div>';}
function sitRender(box){const x=SITX,s=x&&SITB[x.id];if(!s||!box)return;
  const n=s.turns.length;
  let h=`<div class="panel sit" id="sit"><div class="sit-h"><div class="kick">Ситуация дня · ${s.units.map(u=>UB[u]?esc(unitLabel(UB[u])):'').join(', ')}</div><h2>${esc(s.t)}</h2><p class="small muted" style="margin:4px 0 0">${esc(s.sc)}</p></div>`;
  if(x.fin){const ok=x.ans.filter(a=>a.st==='ok').length;
    h+=`${s.turns.map((_,i)=>sitTurnHTML(s,x,i,false)).join('')}<div class="sit-fin" role="status"><h3>Диалог пройден 🎉</h3><p class="muted">${ok===n?`Все ${n} ответа совпали с образцом — отлично! Завтра попробуй сказать то же быстрее, не глядя в подсказку.`:`${ok?`С образцом совпало ${ok} из ${n}. `:''}Повтори вслух образцы, которые получились не сразу, — так конструкция быстрее станет твоей.`}</p>
      <div class="row">${x.plan?planNextBtn():''}<button class="btn${x.plan?' ghost':' pri'}" id="sitAgain">Пройти ещё раз</button>${x.plan?'':'<a class="btn ghost" href="#situation">Другие ситуации</a>'}</div></div>`;}
  else{h+=`<div class="small muted sit-n">Реплика ${x.i+1} из ${n}</div><div class="bar"><i class="m" style="width:${x.i/n*100}%"></i></div>`;
    for(let i=0;i<=x.i;i++)h+=sitTurnHTML(s,x,i,i===x.i);}
  box.innerHTML=h+'</div>';sitBind(box);}
function sitBind(box){const x=SITX,s=SITB[x.id];const a=x.ans[x.i],tr=s.turns[x.i];
  const rer=focus=>{try{D.on&&D.api.stop();}catch(e){}sitRender(box);const t=focus&&$(focus,box);if(t)scrollIntoComfort(t);};
  const inp=$('#sitIn',box);
  if(inp)inp.addEventListener('input',()=>{a.given=inp.value;});
  const mic=$('#sitMic',box);if(mic&&inp)mic.addEventListener('click',()=>micClick(mic,inp));
  const chk=()=>{const v=inp?inp.value:'';if(!v.trim()){toast(D.api?'Скажи ответ в микрофон или напиши его':'Напиши ответ по-английски');return;}
    const r=sitCheck(tr,v);Object.assign(a,{given:v,st:r.st,best:r.best,err:r.err});rer('.sit-t.cur .res');if(r.st!=='ok'&&sayAns())say(r.best);};
  const c=$('#sitChk',box);if(c)c.addEventListener('click',chk);
  if(inp)inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();chk();}});
  const sf=$('#sitSelf',box);if(sf)sf.addEventListener('click',()=>{Object.assign(a,{st:'self',best:tr.a[0],given:''});rer('.sit-samp');});
  const rp=$('#sitRep',box);if(rp)rp.addEventListener('click',()=>{if(!a.rep){a.rep=1;rp.innerHTML=IC.spk+'Повтори вслух ✓';}});
  const nx=$('#sitNext',box);if(nx)nx.addEventListener('click',()=>{stopSpeech();
    if(x.i<s.turns.length-1){x.i++;rer('.sit-t.cur');if(sayAns())say(s.turns[x.i].l);}
    else{x.fin=true;const sm=P.m.sit||(P.m.sit={});sm[x.id]=today();if(x.plan)planDone(x.plan.pi);else touchMeta();rer('.sit-fin');}});
  const ag=$('#sitAgain',box);if(ag)ag.addEventListener('click',()=>{sitStart(x.id,x.plan);rer('#sit');});
  bindPlanNext(box);
  if(inp&&!a.st&&x.i>0&&!matchMedia('(hover:none)').matches){try{inp.focus({preventScroll:true});}catch(e){}}
}
