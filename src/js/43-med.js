/* ================= «Медицинский маршрут»: short scenarios from clinical practice (#med, #med/<id>) =================
   Data: EXTRA.med (content/med.txt). Each task is an ordinary card (g / c / t / e) with a fixed id med:<scenario>:<N>,
   registered in CARD with u = the unit that explains the rule. So it is graded by the normal session code (mode 'msc'),
   goes into FSRS and the «Повторение», and is saved / synced with that unit's progress (buildDoc puts every P.c entry
   whose CARD[id].u is the unit into the doc u-<unit>). The cards are not in u.c, so they never mix into the unit's own lesson.
   P.m.msc{id:{b,l,d,n}} = best / last result (%), day of the last run, number of runs (synced with meta). */
const MEDS=EXTRA.med||[],MEDB={};MEDS.forEach(s=>{MEDB[s.id]=s;});
const MED_SOON=['Жалобы и симптомы','Осмотр: просим пациента что-то сделать','Назначения и приём лекарств'];
function regMed(){for(const s of MEDS){s.cards=s.it.map(t=>{const id='med:'+s.id+':'+t.n;const c=Object.assign({},t,{id,msc:s.id});delete c.n;CARD[id]=c;return c;});}}
function medScIds(s){return s.cards.filter(c=>!isSusp(c.id)).map(c=>c.id);}
function medScStat(s){const t=today();let seen=0,learned=0,due=0;for(const c of s.cards){const st=P.c[c.id];if(!st)continue;seen++;if(st[1]>=21)learned++;if(st[0]<=t&&!isSusp(c.id))due++;}return{total:s.cards.length,seen,learned,due};}
function medScRec(id){return (P.m.msc||{})[id]||null;}
function medScDone(s,acc){if(s.recd||!s.done||!s.msc)return;s.recd=1;const m=P.m.msc||(P.m.msc={});const r=m[s.msc]||{};r.b=Math.max(r.b||0,acc);r.l=acc;r.d=today();r.n=(r.n||0)+1;m[s.msc]=r;touchMeta();}
function medProgHTML(s){const st=medScStat(s),r=medScRec(s.id);
  return `<div class="med-pr"><div class="bar" role="img" aria-label="Пройдено ${st.seen} из ${st.total}"><i class="m" style="width:${Math.round(st.seen/st.total*100)}%"></i></div><span class="small muted">${st.seen?`пройдено ${st.seen} из ${st.total}${st.learned?`, выучено ${st.learned}`:''}${st.due?`, к повторению ${st.due}`:''}${r?` · последний результат ${r.l}%`:''}`:`${plural(st.total,'задание','задания','заданий')} · ещё не начато`}</span></div>`;}
function vMed(app){
  if(SESS&&SESS.mode==='msc'){const s=MEDB[SESS.msc];
    app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endS">← ${s?esc(s.t):'К сценариям'}</button><span class="small muted">Медицинский английский</span></div><div id="sessBox"></div>`;
    $('#endS').addEventListener('click',()=>{SESS=null;vMed(app);window.scrollTo(0,0);});renderSession($('#sessBox'));return;}
  const s=VIEW.med&&MEDB[VIEW.med];if(s)return medScPage(app,s);
  const ecg='<svg class="mh-ecg" viewBox="0 0 420 72" aria-hidden="true" preserveAspectRatio="none"><path d="M0 44h66l12-22 14 40 12-52 13 46 9-12h54l11-16 11 28 10-38 10 26h58l12-22 14 40 12-52 13 46 9-12h80" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const cross='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  app.innerHTML=`<section class="panel med-hero">${ecg}<div class="mh-top"><span class="mh-ic" aria-hidden="true">${cross}</span><span class="mh-pill">Клиническая практика</span></div>
   <h1>Медицинский английский</h1>
   <p class="mh-sub">Грамматика в ситуациях из реальной практики: приём, сбор анамнеза, осмотр и назначения. Ответы попадают в интервальное повторение FSRS.</p></section>
  <div class="med-list">${MEDS.map(x=>`<a class="panel med-li" href="#med/${esc(x.id)}"><div class="med-lh"><b>${esc(x.t)}</b><span class="med-ar" aria-hidden="true">→</span></div><span class="small sit-u">${x.units.map(u=>UB[u]?esc(unitLabel(UB[u])):'').filter(Boolean).join(', ')}</span>${medProgHTML(x)}</a>`).join('')}
   ${MED_SOON.map(t=>`<div class="panel med-li soon" aria-disabled="true"><b>${esc(t)}</b><span class="small muted">Скоро в маршруте</span></div>`).join('')}</div>
  ${medOn()?`<div class="panel med-mix"><div><b>Микс из юнитов</b><div class="small muted">${MED_N} карточек с ситуациями из больницы, приёма и учёбы — из юнитов, которые ты уже начал.</div></div><button class="btn pri" data-med="1">${MED_N} карточек →</button></div>`:''}`;
}
function medScPage(app,s){const st=medScStat(s),r=medScRec(s.id),ids=medScIds(s);
  app.innerHTML=`<div class="row" style="margin-bottom:10px"><a class="btn ghost" href="#med">← Все сценарии</a></div>
  <div class="kick">Медицинский маршрут</div><h1>${esc(s.t)}</h1>
  <p style="margin:8px 0 12px">${esc(s.in)}</p>
  <div class="panel med-act"><div><b>${st.seen?'Пройти ещё раз':'Начать сценарий'}</b><div class="small muted">${plural(ids.length,'задание','задания','заданий')}: вставь форму, выбери вариант, переведи, найди ошибку. Ошибся — задание вернётся через пару карточек.${r?` Лучший результат: <b>${r.b}%</b>.`:''}</div>${medProgHTML(s)}</div>
   <button class="btn pri" id="mscGo" data-primary ${ids.length?'':'disabled'}>${st.seen?'Ещё раз':'Начать'} · ${ids.length}</button></div>
  <div class="med-units"><div class="small muted">Правила — в юнитах:</div>${s.units.map(id=>UB[id]).filter(Boolean).map(u=>`<a href="${unitHash(u)}"><b>${esc(unitLabel(u))}</b> ${esc(u.t)}</a>`).join('')}</div>`;
  $('#mscGo',app).addEventListener('click',()=>{SESS=newSess('msc',medScIds(s),{msc:s.id});vMed(app);window.scrollTo(0,0);});
}
