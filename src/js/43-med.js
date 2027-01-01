/* ================= «Медицинский маршрут»: short scenarios from clinical practice (#med, #med/<id>) =================
   Data: EXTRA.med (content/med.txt). Each task is an ordinary card (g / c / t / e) with a fixed id med:<scenario>:<N>,
   registered in CARD with u = the unit that explains the rule. So it is graded by the normal session code (mode 'msc'),
   goes into FSRS and the «Повторение», and is saved / synced with that unit's progress (buildDoc puts every P.c entry
   whose CARD[id].u is the unit into the doc u-<unit>). The cards are not in u.c, so they never mix into the unit's own lesson.
   P.m.msc{id:{b,l,d,n}} = best / last result (%), day of the last run, number of runs (synced with meta). */
const MEDS=EXTRA.med||[],MEDB={};MEDS.forEach(s=>{MEDB[s.id]=s;});
function regMed(){for(const s of MEDS){s.cards=s.it.map(t=>{const id='med:'+s.id+':'+t.n;const c=Object.assign({},t,{id,msc:s.id});delete c.n;CARD[id]=c;return c;});}}
function medScIds(s){return s.cards.filter(c=>!isSusp(c.id)).map(c=>c.id);}
function medScStat(s){const t=today();let seen=0,learned=0,due=0;for(const c of s.cards){const st=P.c[c.id];if(!st)continue;seen++;if(st[1]>=21)learned++;if(st[0]<=t&&!isSusp(c.id))due++;}return{total:s.cards.length,seen,learned,due};}
function medScRec(id){return (P.m.msc||{})[id]||null;}
function medScDone(s,acc){if(s.recd||!s.done||!s.msc)return;s.recd=1;const m=P.m.msc||(P.m.msc={});const r=m[s.msc]||{};r.b=Math.max(r.b||0,acc);r.l=acc;r.d=today();r.n=(r.n||0)+1;m[s.msc]=r;touchMeta();}
function medProgHTML(s,why){const st=medScStat(s),r=medScRec(s.id);
  return `<div class="med-pr"><div class="bar" role="img" aria-label="Пройдено ${st.seen} из ${st.total}"><i class="m" style="width:${Math.round(st.seen/st.total*100)}%"></i></div><span class="small muted">${why||(st.seen?`пройдено ${st.seen} из ${st.total}${st.learned?`, выучено ${st.learned}`:''}${st.due?`, к повторению ${st.due}`:''}${r?` · последний результат ${r.l}%`:''}`:`${plural(st.total,'задание','задания','заданий')} · ещё не начато`)}</span></div>`;}
/* order of the list (#123, the same idea as «Ситуации»): scenarios whose units are all started first; inside each group cards due
   for review, then started and not finished, then not started, then finished (P.m.msc); ties keep the file order. Nothing is saved. */
function medRank(x){const st=medScStat(x);return (sitReady(x)?0:4)+(st.due?0:medScRec(x.id)?3:st.seen?1:2);}
function medSorted(){return MEDS.map((x,i)=>[medRank(x),i,x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(a=>a[2]);}
/* one reason for the top scenario, from the data: what is due, how far you got, or that its units are already started */
function medWhy(x){const st=medScStat(x),r=medScRec(x.id);
  if(st.due)return `к повторению ${st.due}`;
  if(st.seen)return `пройдено ${st.seen} из ${st.total}${r?` · последний результат ${r.l}%`:''}`;
  return sitReady(x)?'темы уже начаты':'';}
function vMed(app){
  if(SESS&&SESS.mode==='msc'){const s=MEDB[SESS.msc];
    app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endS">← ${s?esc(s.t):'К сценариям'}</button><span class="small muted">Медицинский английский</span></div><div id="sessBox"></div>`;
    $('#endS').addEventListener('click',()=>{SESS=null;vMed(app);window.scrollTo(0,0);});renderSession($('#sessBox'));return;}
  const s=VIEW.med&&MEDB[VIEW.med];if(s)return medScPage(app,s);
  app.innerHTML=`<div class="kick">Медицинский маршрут</div><h1>Медицинский английский</h1>
  <p class="muted" style="margin:8px 0 14px">Грамматика в ситуациях из практики. Ответы попадают в повторение.</p>
  <div class="med-list">${medSorted().map((x,i)=>`<a class="panel med-li${i?'':' sit-now mc'}" href="#med/${esc(x.id)}"><b>${esc(x.t)}</b><span class="small sit-u">${unitsShort(x.units)}</span>${medProgHTML(x,i?'':medWhy(x))}</a>`).join('')}</div>
  ${medOn()?`<div class="panel med-mix"><div><b>Микс из юнитов</b><div class="small muted">${MED_N} карточек с ситуациями из больницы, приёма и учёбы — из юнитов, которые ты уже начал.</div></div><button class="btn" data-med="1">${MED_N} карточек</button></div>`:''}`;
}
function medScPage(app,s){const st=medScStat(s),r=medScRec(s.id),ids=medScIds(s);
  app.innerHTML=`<div class="row" style="margin-bottom:10px"><a class="btn ghost" href="#med">← Все сценарии</a></div>
  <div class="kick">Медицинский маршрут</div><h1>${esc(s.t)}</h1>
  <p style="margin:8px 0 12px">${esc(s.in)}</p>
  <div class="panel med-act mc"><div><b>${st.seen?'Пройти ещё раз':'Начать сценарий'}</b><div class="small muted">${plural(ids.length,'задание','задания','заданий')}: вставь форму, выбери вариант, переведи, найди ошибку. Ошибся — задание вернётся через пару карточек.${r?` Лучший результат: <b>${r.b}%</b>.`:''}</div>${medProgHTML(s)}</div>
   <button class="btn pri big" id="mscGo" data-primary ${ids.length?'':'disabled'}>${st.seen?'Ещё раз':'Начать'}, ${plural(ids.length,'задание','задания','заданий')}</button></div>
  ${st.seen?`<div class="panel med-act med-talk"><div><b>Приём вслух</b><div class="small muted">Ты врач, Claude голосом играет того, с кем ты говоришь в этой сцене. Ошибки из разговора вернутся карточками.</div></div><button class="btn" id="mscTalk">Разыграть вслух</button></div>`:''}
  <div class="med-units"><div class="small muted">Правила — в юнитах:</div>${s.units.map(id=>UB[id]).filter(Boolean).map(u=>`<a href="${unitHash(u)}"><b>${esc(unitLabel(u))}</b> ${esc(u.t)}</a>`).join('')}</div>`;
  $('#mscGo',app).addEventListener('click',()=>{SESS=newSess('msc',medScIds(s),{msc:s.id});vMed(app);window.scrollTo(0,0);});
  /* the same scene as a voice role-play in #talk (45-talk.js): a new history entry, so «Назад» comes back here */
  const tb=$('#mscTalk',app);if(tb)tb.addEventListener('click',()=>{tkPend(null);Object.assign(TK,{tp:'pat',med:s.id,un:tkMedUnits(s),res:null,paste:false,err:'',txt:''});location.hash='#talk';});
}
