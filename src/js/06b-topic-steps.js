/* ================= a topic: five steps in one line =================
   Урок → Карточки → Тест → Аудио → Речь. The line on top shows what is done and what is open.
   Every step is built the same way: a short card at the start (what you do, how long, one button), the work itself on a clean screen, and at the end
   the result with one button to the next step. stgNext() is the only place that decides what the next step is. */
const STG=[['theory','Урок'],['cards','Карточки'],['quiz','Тест'],['listen','Аудио'],['speak','Речь']];
function stgDone(u){const us=P.us[u.id]||{},st=unitStats(u);return{theory:!!us.th,cards:st.total>0&&st.seen>=st.total,quiz:us.q>=70,listen:!!us.li,speak:!!us.wr||Array.isArray(us.sp)&&us.sp.length>0};}
function stgNext(u){const d=stgDone(u),m=masteryOf(u);if(!d.theory)return'theory';if(m.ready)return'check';if(m.level)return d.cards?'again':'cards';
  for(const k of ['cards','quiz','listen','speak'])if(!d[k])return k;return'next';}
/* the button names what comes and how long it takes: the step starts at once, without its start card */
const stgMin=(u,k)=>k==='cards'?Math.max(2,Math.round(u.c.filter(c=>!isSusp(c.id)).length*.35)):{quiz:4,listen:3,speak:5}[k]||0;
const stgLabel=(u,k)=>{const n=U[u.i+1],m=stgMin(u,k);return{theory:'Начать урок',check:'Проверить тему',cards:'Дальше: карточки',again:'Повторить карточки',quiz:'Дальше: тест',listen:'Дальше: аудио',speak:'Дальше: речь',next:n?`Следующая тема: ${esc(unitLabel(n))}`:'Ко всем темам'}[k]+(m?`<small>около ${plural(m,'минуты','минут','минут')}</small>`:'');};
/* open a step and start it at once: the button has already said what comes */
function stgGo(u,k){stopAll();if(k==='check'){msStartCheck(u.id);return;}if(k==='next'){const n=U[u.i+1];location.hash=n?unitHash(n):'#units';return;}
  SESS=null;QZ=null;VIEW.tab=k==='again'?'cards':k;VIEW.go=1;vUnit($('#app'));window.scrollTo(0,0);}
function stgHTML(u){const d=stgDone(u),nx=stgNext(u),at=VIEW.tab;
  return `<div class="stp" role="tablist" aria-label="Шаги темы">${STG.map(([k,l],i)=>`<button type="button" role="tab" data-t="${k}" aria-selected="${at===k}" class="${at===k?'on ':''}${d[k]?'d':k===nx?'n':''}"><i aria-hidden="true">${d[k]?icn('check'):i+1}</i><span>${l}</span>${d[k]?'<span class="sr-only">, пройдено</span>':''}</button>`).join('')}</div>`;}
/* the start of a step */
const stgCard=(ic,t,m,p,btn,more='',top='')=>`<div class="stc stg">${tl(ic)}<div class="stc-t"><h2>${t}</h2><p class="muted">${m}</p></div>${top}<p class="stc-p">${p}</p><button class="btn pri big" id="stGo" type="button" data-primary>${btn}</button>${more}</div>`;
function stgCards(u,tab){const k=UNIT_SESS[u.id],run=k&&k.pos<k.queue.length&&k.pos,st=unitStats(u),on=(P.us[u.id]||{}).on,n=run?k.queue.length-k.pos:u.c.filter(c=>!isSusp(c.id)).length;
  tab.innerHTML=stgCard('cards','Карточки',`${plural(n,'задание','задания','заданий')}, около ${plural(Math.max(2,Math.round(n*.35)),'минуты','минут','минут')}`,'Вставь слово, выбери вариант, переведи фразу. Ошибся — не страшно: карточка вернётся через пару заданий.',run?'Продолжить':st.seen>=st.total?'Повторить карточки':'Начать',
    `${st.seen?`<div class="stc-s"><div class="bar"><i class="m" style="width:${st.seen/st.total*100}%"></i></div><p class="small muted">Знакомо ${st.seen} из ${st.total}${st.mature?`, помнишь надолго: ${st.mature}`:''}</p></div>`:''}${on||st.seen?`<div class="stc-f"><button class="lnk" id="addRev" type="button" aria-pressed="${!!on}">${on?'Убрать из ежедневного повторения':'Добавить в ежедневное повторение'}</button></div>`:''}`);
  $('#stGo',tab).addEventListener('click',()=>stgGo(u,'cards'));
  const ar=$('#addRev',tab);if(ar)ar.addEventListener('click',()=>{const cur=P.us[u.id]||{};cur.on=cur.on?0:1;P.us[u.id]=cur;touchUnit(u.id);stgCards(u,tab);toast(cur.on?'Карточки темы добавлены в повторение':'Новых карточек из этой темы больше не будет. Уже изученные остаются');});}
function stgQuiz(u,tab){const k=UNIT_QZ[u.id],run=k&&k.i<k.items.length&&k.i,us=P.us[u.id]||{},n=run?k.items.length-k.i:12;
  tab.innerHTML=stgCard('test','Тест',`${plural(n,'вопрос','вопроса','вопросов')}, около ${plural(Math.max(2,Math.round(n*.35)),'минуты','минут','минут')}`,'Проверь себя без подсказок. В конце увидишь, что получилось и что стоит повторить.',run?'Продолжить':us.q!=null?'Пройти ещё раз':'Начать тест',us.q!=null?`<p class="stc-s small muted">Лучший результат: <b>${us.q}%</b></p>`:'');
  $('#stGo',tab).addEventListener('click',()=>stgGo(u,'quiz'));}
/* ---------- the end of a step: the same for the cards, the test, listening, the review and the steps of the plan ----------
   A ring with the share of right answers, a title, one line, one main button. What may wait is folded. o: {p percent or null, t title, l line, a buttons, n note, m folded blocks} */
const more=(t,n,h,open,id='')=>h?`<details class="more" ${id?`id="${id}"`:''} ${open?'open':''}><summary>${t}${n?`<b>${n}</b>`:''}</summary>${h}</details>`:'';
const finT=p=>p===100?'Без ошибок!':p>=90?'Отлично!':p>=70?'Хорошо!':'Есть что повторить';
const finRing=p=>`<div class="fin-r"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/>${p?`<circle class="f" cx="50" cy="50" r="44" pathLength="1" style="stroke-dasharray:${(p/100).toFixed(3)} 2"/>`:''}</svg><b class="acc">${p}%</b></div>`;
function finHTML(o){const p=o.p;return `<div class="done panel fin ${p>=90?'cele':''}">${p>=90?celeHTML():''}${p==null?'':finRing(p)}<h2>${o.t}</h2>${o.l?`<p class="lead">${o.l}</p>`:''}${o.n||''}<div class="fin-a">${o.a}</div></div>${o.m?`<div class="panel fin-m">${o.m}</div>`:''}`;}
/* a mistake at the end: the sentence is mended in its place, the reason under it */
function errHTML(c,given,showUnit){const g=String(given||'').trim(),f=gapFill(c,{ok:false,given:g}),a=f||(c.y==='e'?mendE(c):`${g?`<span class="mend"><del>${esc(g)}</del></span> `:''}<b>${esc(ansOf(c))}</b>`),q=f||c.y==='e'?c.ru:c.y==='b'?c.ru:plain(c.f),s=fullOf(c);
  return `<div class="qi">${q?`<div class="qi-q">${nbs(esc(q))}</div>`:''}<div class="qi-a"><span lang="en">${a}</span>${s?spkBtn(s):''}</div>${c.x?`<div class="qi-x">${mix(c.x)}</div>`:''}${showUnit&&UB[c.u]?`<a class="qi-u" href="${unitHash(UB[c.u])}">${esc(unitLabel(UB[c.u]))}</a>`:''}</div>`;}
/* what comes after the step k0 in this topic: first the steps after it, then those that were passed over */
function stgAfter(u,k0){if(masteryOf(u).ready)return'check';const d=stgDone(u),L=STG.map(x=>x[0]),i=L.indexOf(k0);for(const k of L.slice(i+1).concat(L.slice(0,i)))if(!d[k])return k;return'next';}
/* a step is over while its topic is open: the tick and the status appear at once */
function stgSync(u){if(!u||VIEW.r!=='unit'||VIEW.uid!==u.id)return;const s=$('.stp'),b=$('#msBtn'),L=msLabel(u);if(s){s.outerHTML=stgHTML(u);stgBind(u);}if(b){b.className='ms '+L.c;b.title=L.l;b.innerHTML=L.s;}}
function stgBind(u){const app=$('#app');$$('.stp button',app).forEach(b=>b.addEventListener('click',()=>{stopAll();SESS=null;QZ=null;SH=null;VIEW.tab=b.dataset.t;vUnit(app);const nb=$('.stp button[data-t="'+VIEW.tab+'"]',app);if(nb)nb.focus({preventScroll:true});}));}
function vUnit(app){
  const u=UB[VIEW.uid];if(!u)return vUnits(app);const go=VIEW.go;VIEW.go=0;
  if(P.m.lastUnit!==u.id){P.m.lastUnit=u.id;if(S.ready)touchMeta();else persist();}
  const st=unitStats(u),L=msLabel(u),prev=U[u.i-1],next=U[u.i+1];
  app.innerHTML=`<div class="uh ${VIEW.tab==='theory'?'':'compact'}"><div class="uh-k"><div class="kick">${esc(unitLabel(u))} · ${esc(u.lv)} · ${esc(u.sr)}</div><span class="small muted uh-n">${st.total} карточек · выучено ${st.mature} · в изучении ${st.learn}</span><button class="ms ${L.c}" id="msBtn" title="${esc(L.l)}">${L.s}</button></div><h1>${slash(u.t)}</h1><div class="ru">${nbs(esc(u.r))}</div></div>
  ${u.nokk?'<p class="kk-n">Эта тема пока на русском. Казахский перевод готовится.</p>':''}${stgHTML(u)}
  <div id="tab" role="tabpanel"></div>
  <div class="pager">${prev?`<a class="btn ghost" href="${unitHash(prev)}">← ${esc(unitLabel(prev))}</a>`:'<span></span>'}${next?`<a class="btn ghost" href="${unitHash(next)}">${esc(unitLabel(next))} →</a>`:''}</div>`;
  $('#msBtn').addEventListener('click',()=>msInfo(u));
  stgBind(u);
  const tab=$('#tab');
  if(VIEW.tab==='theory'){tabTheory(u,tab);if(go&&$('#lsGo',tab))$('#lsGo',tab).click();}
  else if(VIEW.tab==='cards'){const run=SESS&&SESS.uid===u.id&&SESS.mode==='unit';
    if(!run&&!go)stgCards(u,tab);else{if(!run){const k=UNIT_SESS[u.id];SESS=(k&&k.pos<k.queue.length)?k:(UNIT_SESS[u.id]=newSess('unit',unitQueue(u),{uid:u.id}));}renderSession(tab);}}
  else if(VIEW.tab==='quiz'){const run=QZ&&QZ.uid===u.id;
    if(!run&&!go)stgQuiz(u,tab);else if(run)renderQuiz(tab);else{const k=UNIT_QZ[u.id];if(k&&k.i<k.items.length){QZ=k;renderQuiz(tab);}else startQuiz(tab,unitQuiz(u),{uid:u.id,title:unitLabel(u)});}}
  else if(VIEW.tab==='speak')tabSpeak(u,tab);
  else tabListen(u,tab);
}
