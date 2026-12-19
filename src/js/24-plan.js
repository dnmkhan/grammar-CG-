/* ================= smart daily plan ================= */
let PLC=null; // running step
function nextNewUnit(){
  const last=P.m.lastUnit&&UB[P.m.lastUnit];
  if(last){const st=unitStats(last);if(st.seen>0&&st.seen<st.total)return last;}
  return pathOrder().find(u=>!(P.us[u.id]&&(P.us[u.id].on||P.us[u.id].kn))&&unitStats(u).seen===0)||pathOrder().find(u=>!(P.us[u.id]&&P.us[u.id].on)&&unitStats(u).seen===0)||null;
}
function stepMin(s){return s.k==='duel'?5:s.k==='rev'?Math.max(1,Math.round(s.n*0.32)):s.k==='weak'?3:s.k==='theory'?5:s.k==='cards'?Math.max(2,Math.round(UB[s.uid].c.length*0.3)):s.k==='check'?Math.max(2,Math.round((s.n||8)*0.4)):s.k==='speak'||s.k==='sit'?4:s.k==='listen'?Math.max(1,Math.round(s.n*0.25)):2;}
function buildPlan(){
  const t=today(),len=P.m.planLen||15;const due=dueIds();
  const steps=[];
  const nu=nextNewUnit();
  const half=U.filter(u=>{const m=masteryOf(u);return m.level===1&&m.lastDay<t;}).sort((a,b)=>masteryOf(a).lastDay-masteryOf(b).lastDay).slice(0,2);
  const weak=U.map(weakOf).filter(x=>x.enough&&(x.rate>=0.15||x.sw>0)&&!half.includes(x.u)).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.u.id);
  const recent=Object.entries(P.ut).filter(([id,ts])=>UB[id]&&Date.now()-ts<10*864e5&&((P.us[id]&&P.us[id].on)||unitStats(UB[id]).seen>0)).sort((a,b)=>b[1]-a[1]).map(([id])=>id).filter(id=>!half.some(h=>h.id===id)).slice(0,6);
  const cand=[];
  const revCap=len>=25?70:len>=15?35:25;const revN=Math.min(due.length,revCap);const backlog=due.length-revN;
  if(due.length)cand.push({k:'rev',n:revN,pr:1});
  if(half.length)cand.push({k:'check',units:half.map(u=>u.id),n:half.length*5,ms:1,pr:2});
  else if(recent.length>=2)cand.push({k:'check',units:recent,n:len>=25?12:8,pr:5});
  const hold=!!nu&&backlog>10;
  const newDue=t-(P.m.nd||0)>=2,spDue=t-(P.m.sd||0)>=2; // cadence: a new topic at least every other day, speaking at least every other day
  if(nu&&!hold){const np=newDue?1.5:3;cand.push({k:'theory',uid:nu.id,pr:np});cand.push({k:'cards',uid:nu.id,pr:np});}
  if(weak.length)cand.push({k:'weak',units:weak,pr:4});
  {const dq=planDuel();if(dq)cand.push({k:'duel',id:dq.id,n:12,pr:len>=15?3.5:5});}
  {const kq=u=>{const x=P.us[u.id];return !!x&&!x.on&&(x.kn===1||x.kn===2&&t-(x.kd||Math.floor((P.ut[u.id]||0)/DAY))>=60);};const ku=pathOrder().filter(kq).sort((a,b)=>(P.us[a.id].kn===2)-(P.us[b.id].kn===2)).slice(0,len>=25?2:1);if(ku.length)cand.push({k:'check',units:ku.map(u=>u.id),n:6*ku.length,kc:ku.every(u=>P.us[u.id].kn===2)?2:1,pr:3});}
  const hasAI=aiOK(); // one source of truth for «AI available» — speak and sit must agree
  if(hasAI)cand.push({k:'speak',uid:(nu||UB[recent[0]]||U[0]).id,pr:spDue&&len>=15?2.2:len>=15?4:6});
  if(len>=15&&t-(P.m.std||0)>=2){const sq=sitPick();if(sq)cand.push({k:'sit',id:sq.id,pr:hasAI?3.8:2.4});} // «Ситуация дня»: only when all its units are started; strictly every other day
  {const lu=nu&&!hold?nu:UB[recent[0]];if(lu&&speechOK())cand.push({k:'listen',uid:lu.id,n:len>=25?12:len>=15?8:5,pr:2.5});}
  let keep=cand.slice();const tot=()=>keep.reduce((s,x)=>s+(x.kc?0:stepMin(x)),0);
  while(tot()>len+3&&keep.length>1){const worst=keep.filter(x=>x.k!=='rev'&&!x.kc).sort((a,b)=>b.pr-a.pr)[0];if(!worst)break;
    if(worst.k==='theory'){const rv=keep.find(x=>x.k==='rev');const nn=rv?rv.n-Math.ceil((tot()-len-3)/0.32):0;if(rv&&nn>=Math.ceil(revCap/2)){rv.n=nn;continue;}}keep=keep.filter(x=>x!==worst&&!(worst.k==='theory'&&x.k==='cards'&&x.uid===worst.uid));}
  if(!keep.length)keep=[{k:'check',units:U.slice(0,3).map(u=>u.id),n:8}];
  {const ls=keep.find(x=>x.k==='listen');if(ls&&nu&&ls.uid===nu.id&&!keep.some(x=>x.k==='theory')){if(recent[0])ls.uid=recent[0];else keep=keep.filter(x=>x!==ls);}}
  {const sp=keep.find(x=>x.k==='speak');if(sp&&!keep.some(x=>x.k==='theory')){const r0=recent.find(id=>P.us[id]&&P.us[id].on);if(r0)sp.uid=r0;else keep=keep.filter(x=>x!==sp);}}
  const order=['rev','weak','theory','cards','listen','check','duel','sit','speak'];
  keep.sort((a,b)=>order.indexOf(a.k)-order.indexOf(b.k));
  P.m.plan={day:t,len,hold:hold?backlog:0,nonew:nu&&!hold&&P.m.nd!==t&&!keep.some(x=>x.k==='theory')?(P.m.nd===t-1?2:1):0,steps:keep.map(({pr,...s})=>Object.assign(s,{done:0}))};touchAuto();
  return P.m.plan;
}
function curPlan(){const p=P.m.plan;if(!p||p.day!==today()||!Array.isArray(p.steps))return buildPlan();return p;}
function stepTitle(s){const u=s.uid&&UB[s.uid];
  if(s.k==='sit'){const q=SITB[s.id];return['Ситуация дня',`${q?q.t:''} — 4 реплики: отвечай голосом или текстом, потом сравни с образцом`];}
  return s.k==='duel'?['Не путай!',`${DUB[s.id]?duelHeads(DUB[s.id]).join(' · '):''} — 12 заданий вперемешку, тема скрыта`]:s.k==='rev'?['Повторение',`${plural(s.n,'карточка','карточки','карточек')} из разных юнитов — интервальное повторение`]
   :s.k==='weak'?['Слабые места',`Карточки по темам с ошибками: ${s.units.map(id=>UB[id]?unitLabel(UB[id]):id).join(', ')}`]
   :s.k==='theory'?['Новая тема',`${unitLabel(u)} · ${u.t}`]
   :s.k==='cards'?['Карточки новой темы',`${unitLabel(u)} — отработай правило на карточках`]
   :s.k==='listen'?['Повторяй за диктором',`${unitLabel(u)} — послушай ${plural(s.n,'фразу','фразы','фраз')} и повтори вслух`]:s.k==='check'?(s.kc?(s.units.length>1?['Проверка знакомых тем',`${s.units.map(id=>unitLabel(UB[id])).join(' и ')} — ${s.kc===2?'подтверждены давно, проверим, не забылись ли':'диагностика сочла их знакомыми'}. ${s.n} вопросов: подтверди или верни темы в план`]:['Проверка знакомой темы',`${unitLabel(UB[s.units[0]])} — ${s.kc===2?'подтверждена давно, проверим, не забылась ли':'диагностика сочла её знакомой'}. 6 вопросов: подтверди или верни тему в план`]):s.ms?['Проверка на «освоено»',`${s.units.map(id=>unitLabel(UB[id])).join(' и ')} — второе занятие без ошибок`]:['Смешанное закрепление',`${s.n} вопросов вперемешку из недавних юнитов`])
   :['Скажи своё',`Своими словами по теме ${unitLabel(u)}`];}
const _si=p=>`<svg class="si" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const STEP_IC={
  duel:_si('<path d="M7 7h11l-3-3M17 17H6l3 3"/>'),
  rev:_si('<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>'),
  weak:_si('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>'),
  theory:_si('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13v4H6a2 2 0 0 1-2-2z"/>'),
  cards:_si('<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M17 9h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-2"/>'),
  check:_si('<path d="M5 13l4 4L19 7"/>'),
  speak:_si('<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>'),
  listen:_si('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'),
  sit:_si('<path d="M4 5h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>')
};
function planProgress(p){const n=p.steps.length,d=p.steps.filter(s=>s.done).length;return{n,d,min:p.steps.filter(s=>!s.done).reduce((a,s)=>a+stepMin(s),0),all:p.steps.reduce((a,s)=>a+stepMin(s),0)};}
function planStreak(){const set=new Set(P.m.pd||[]);let t=today(),n=0;if(!set.has(t))t--;while(set.has(t)){n++;t--;}return n;}
function planHomeHTML(){
  const p=curPlan(),g=planProgress(p);const done=g.d===g.n;const nx=p.steps.find(s=>!s.done);
  const R=36,C=2*Math.PI*R,frac=g.n?g.d/g.n:0;
  return `<section class="panel plan-home${done?' is-done':''}">
   <svg class="ph-art" viewBox="0 0 320 220" aria-hidden="true"><circle cx="278" cy="36" r="118" fill="none" stroke="currentColor" stroke-width="1" opacity=".12"/><circle cx="278" cy="36" r="76" fill="none" stroke="currentColor" stroke-width="1" opacity=".14"/><circle cx="24" cy="204" r="88" fill="none" stroke="currentColor" stroke-width="1" opacity=".09"/></svg>
   <div class="ph-ring"><svg viewBox="0 0 88 88" width="88" height="88"><circle cx="44" cy="44" r="${R}" class="rg-bg"/><circle cx="44" cy="44" r="${R}" class="rg-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-frac)).toFixed(1)}"/></svg><b>${g.d}/${g.n}</b></div>
   <div class="ph-b"><div class="kick"><span class="ph-pill">План на сегодня</span><span class="ph-time">${done?'выполнен ✓':'≈ '+g.min+' мин'}</span></div>
     <h2>${done?'План на сегодня выполнен!':nx?esc(stepTitle(nx)[0])+(g.d?' — продолжим':''):''}</h2>
     <p class="small ph-sub">${done?`Серия выполненных планов: ${plural(planStreak(),'день','дня','дней')}. Завтра соберём новый.`:esc(nx?stepTitle(nx)[1]:'')}</p>
     <div class="ph-steps">${p.steps.map(s=>`<span class="ph-s ${s.done?'d':s===nx?'c':''}" title="${esc(stepTitle(s)[0])}">${s.done?'✓':STEP_IC[s.k]}</span>`).join('')}</div>
     <div class="row ph-act"><a class="btn pri ph-cta" href="#plan">${done?'Посмотреть план':g.d?'Продолжить план →':'Начать план →'}</a>${done?'':`<span class="small ph-hint">Повторение, новое и проверка в одном потоке</span>`}</div></div></section>`;
}
function planDone(i,skip){const p=P.m.plan;if(!p||p.day!==today()||!Array.isArray(p.steps)||!p.steps[i]||p.steps[i].done)return;p.steps[i].done=1;
  if(!skip){if(p.steps[i].k==='cards')P.m.nd=p.day;if(p.steps[i].k==='speak')P.m.sd=p.day;if(p.steps[i].k==='sit')P.m.std=p.day;} // a skipped step keeps its slot for tomorrow
  if(p.steps.every(s=>s.done)){const pd=P.m.pd||[];if(!pd.includes(p.day))pd.push(p.day);P.m.pd=pd.slice(-400);}
  touchMeta();}
function vPlan(app){
  const p=curPlan(),g=planProgress(p);
  if(PLC&&PLC.i!=null&&!p.steps[PLC.i])PLC=null;
  const head=`<div class="pl-h"><div><div class="kick">План на сегодня</div><h1>${g.d===g.n?'План выполнен 🎉':'≈ '+g.min+' мин осталось'}</h1></div>
   ${PLC&&PLC.i!=null?'':`<div class="seg pl-len">${[10,15,25].map(n=>`<button class="chip ${(p.len||15)===n?'on':''}" data-len="${n}">${n} мин</button>`).join('')}</div>`}</div>
   <div class="bar pl-bar"><i class="m" style="width:${g.n?g.d/g.n*100:0}%"></i></div>${p.hold?`<div class="box small" style="margin-top:10px"><b>Сегодня без новой темы.</b> Накопилось повторений: ещё ${p.hold} сверх сегодняшней порции. Сначала закрепим пройденное — новая тема вернётся, как только догонишь. Можно выбрать «25 мин» или пройти больше в «Повторении».</div>`:p.nonew===2?`<div class="box small" style="margin-top:10px"><b>Сегодня без новой темы:</b> вчера была новая — сегодня закрепляем её. Новая тема будет завтра.${(p.len||15)<25?' Хочешь сейчас — выбери «25 мин».':''}</div>`:p.nonew?`<div class="box small" style="margin-top:10px"><b>Сегодня без новой темы:</b> за ${p.len||15} мин важнее повторить пройденное. ${(p.len||15)<25?'Хочешь и новую тему — выбери «25 мин».':'Новая тема будет в следующем плане.'}</div>`:''}`;
  if(PLC&&PLC.i!=null){
    const s=p.steps[PLC.i];const [ti]=stepTitle(s);
    app.innerHTML=`${head}<div class="row pl-run"><button class="btn ghost" id="plBack">← К плану</button><span class="small muted">Шаг ${PLC.i+1} из ${g.n} · ${esc(ti)}</span><button class="btn ghost" id="plSkip" style="margin-left:auto">Пропустить шаг</button></div><div id="planBox"></div>`;
    $('#plBack').addEventListener('click',()=>{stopAll();PLC=null;SESS=null;QZ=null;SITX=null;vPlan(app);});
    $('#plSkip').addEventListener('click',()=>{stopAll();planDone(PLC.i,1);PLC=null;SESS=null;QZ=null;SITX=null;planNext(app);});
    runStep(s,PLC.i,$('#planBox'));return;
  }
  const nx=p.steps.findIndex(s=>!s.done);
  app.innerHTML=`${head}<p class="muted" style="margin:10px 0 14px">План собирается заново каждый день: сначала то, что вот-вот забудется, затем слабые места, новая тема и проверка вперемешку — так грамматика запоминается надёжнее всего.</p>
   <div class="pl-list">${p.steps.map((s,i)=>{const [t,d]=stepTitle(s);return `<div class="pl-s ${s.done?'d':i===nx?'c':''}"><span class="pl-i">${s.done?'✓':STEP_IC[s.k]}</span><div class="pl-b"><b>${esc(t)}</b><div class="small muted">${esc(d)}</div></div><span class="small muted pl-m">${s.done?'готово':'≈ '+stepMin(s)+' мин'}</span>${!s.done?`<button class="btn ${i===nx?'pri':'ghost'}" data-run="${i}">${i===nx?'Начать':'Открыть'}</button>`:''}</div>`;}).join('')}</div>
   ${g.d===g.n?`<div class="panel pl-fin"><h3>Отличная работа!</h3><p>Серия выполненных планов: <b>${plural(planStreak(),'день','дня','дней')}</b>. Завтра план соберётся заново.</p><div class="row"><a class="btn" href="#audio">Аудиоповторение</a><a class="btn" href="#weak">Слабые места</a><a class="btn" href="#units">Юниты</a><button class="btn ghost" id="plMore">Ещё один план</button></div></div>`:''}
   <div class="row" style="margin-top:14px"><button class="btn ghost small" id="plRebuild">Пересобрать план</button></div>`;
  $$('[data-run]',app).forEach(b=>b.addEventListener('click',()=>{PLC={i:+b.dataset.run};SESS=null;QZ=null;vPlan(app);window.scrollTo(0,0);}));
  $$('[data-len]',app).forEach(b=>b.addEventListener('click',()=>{P.m.planLen=+b.dataset.len;const old=P.m.plan;buildPlan();if(old&&old.day===today()){for(const s of P.m.plan.steps){const o=old.steps.find(x=>x.k===s.k&&x.uid===s.uid&&(s.k!=='sit'||x.id===s.id)&&!!x.kc===!!s.kc&&(!(s.kc||s.ms)||String(x.units)===String(s.units))&&!!x.ms===!!s.ms&&x.done);if(o)s.done=1;}}touchMeta();vPlan(app);}));
  $('#plRebuild').addEventListener('click',()=>{buildPlan();vPlan(app);});
  const mo=$('#plMore');if(mo)mo.addEventListener('click',()=>{buildPlan();vPlan(app);});
}
function planNext(app){app=app||$('#app');const p=curPlan();const nx=p.steps.findIndex(s=>!s.done);PLC=nx>=0?{i:nx}:null;SESS=null;QZ=null;SITX=null;vPlan(app);window.scrollTo(0,0);}
function planNextBtn(){return '<button class="btn pri" id="plNext">Следующий шаг →</button>';}
function bindPlanNext(box){const b=$('#plNext',box||document);if(b)b.addEventListener('click',()=>planNext());}
function runStep(s,i,box){
  const u=s.uid&&UB[s.uid];
  if(s.k==='rev'||s.k==='weak'||s.k==='cards'){
    let ids;if(s.k==='rev')ids=shuffle(dueIds().slice(0,s.n));
    else if(s.k==='weak')ids=weakCardIds(s.units.map(id=>weakOf(UB[id]))).slice(0,9);
    else{const us=P.us[u.id]||{};if(!us.on){us.on=1;P.us[u.id]=us;touchUnit(u.id);}ids=u.c.filter(c=>!P.c[c.id]).map(c=>c.id);if(!ids.length)ids=shuffle(u.c.filter(c=>!isSusp(c.id)).map(c=>c.id)).slice(0,8);ids=ids.concat(shuffle((u.xb||[]).filter(c=>!P.c[c.id]).map(c=>c.id)).slice(0,2));}
    if(!ids.length){box.innerHTML=`<div class="panel done"><h2>Здесь уже всё сделано</h2><p class="muted">Карточек для этого шага сейчас нет.</p><div class="row" style="justify-content:center">${planNextBtn()}</div></div>`;planDone(i);bindPlanNext(box);return;}
    if(!SESS||SESS.mode!=='plan'||SESS.pi!==i)SESS=newSess('plan',s.k==='cards'?tierOrder(ids):ids,{pi:i,uid:s.k==='cards'?u.id:null});
    renderSession(box);return;}
  if(s.k==='theory'){tabTheory(u,box);box.insertAdjacentHTML('afterbegin',`<div class="pl-th"><div class="kick">${esc(unitLabel(u))} · ${esc(u.sr)}</div><h2>${esc(u.t)}</h2><div class="muted">${esc(u.r)}</div></div>`);
    box.insertAdjacentHTML('beforeend',`<div class="box pr-cta"><div><b>Прочитал и послушал примеры?</b><div class="small muted">Дальше — карточки этой темы.</div></div><button class="btn pri" id="plTh">Готово, дальше →</button></div>`);
    $('#plTh',box).addEventListener('click',()=>{planDone(i);planNext();});return;}
  if(s.k==='duel'){const d=DUB[s.id];if(!d){planDone(i);planNext();return;}
    if(!QZ||!QZ.plan||QZ.pi!==i)startQuiz(box,duelItems(d),{plan:1,pi:i,duel:d.id,blind:1,title:'Не путай: '+duelHeads(d).join(' · ')});else renderQuiz(box);return;}
  if(s.k==='check'){
    if(!QZ||!QZ.plan||QZ.pi!==i){let items;const units=s.units.map(id=>UB[id]).filter(Boolean);
      if(s.ms||s.kc)items=shuffle(units.flatMap(x=>quizItems([x],s.kc?6:5)));else items=quizItems(units,s.n);
      startQuiz(box,items,{plan:1,pi:i,ms:s.ms,kc:s.kc,units:s.units,title:stepTitle(s)[0]});}else renderQuiz(box);return;}
  if(s.k==='listen'){box.innerHTML=`<div class="pl-th"><div class="kick">${esc(unitLabel(u))}</div><h2>${esc(u.t)}</h2></div><div id="plLsBox"></div><div class="box pr-cta"><div><b>Послушал и повторил вслух?</b><div class="small muted">Хватит ${plural(s.n,'фразы','фраз','фраз')} — весь список проходить не нужно.</div></div><button class="btn pri" id="plLsOk">Готово, дальше →</button></div>`;
    tabListen(u,$('#plLsBox',box));$('#plLsOk',box).addEventListener('click',()=>{stopAll();planDone(i);planNext();});return;}
  if(s.k==='speak'){PLC.uid=u.id;tabSpeak(u,box);return;}
  if(s.k==='sit'){if(!SITB[s.id]){planDone(i);planNext();return;}if(!SITX||!SITX.plan||SITX.plan.pi!==i||SITX.id!==s.id)sitStart(s.id,{pi:i});sitRender(box);return;}
}

function applyTheme(){const t=P.m.theme;if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;themeBtn();}

