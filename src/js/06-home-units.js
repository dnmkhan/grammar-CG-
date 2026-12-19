/* ================= views: home ================= */
function pathOrder(){const lv=['A2','B1','B2'];const out=[];for(const l of lv)for(const u of U)if(u.lv===l&&!/^A/.test(u.id))out.push(u);for(const u of U)if(/^A/.test(u.id))out.push(u);return out;}
function homeHelloHTML(firstRun){const h=new Date().getHours();const hi=h<5?'Доброй ночи':h<12?'Доброе утро':h<18?'Добрый день':'Добрый вечер';
  const sk=streak(),g=P.m.goal==null?40:P.m.goal,a=goalToday();
  const sub=firstRun?'Начнём? План на сегодня уже собран.':sk?`${plural(sk,'день','дня','дней')} подряд — держи ритм`:'Сделай пару карточек — начнётся серия дней';
  return `<div class="hello"><div class="hello-t"><b>${hi}!</b><span>${sub}</span></div>${g&&!firstRun?`<div class="hello-g" title="Дневная цель: ${g} ответов"><i style="width:${Math.min(100,Math.round(a/g*100))}%"></i><span>${Math.min(a,g)}/${g}</span></div>`:''}</div>`;}
function vHome(app){
  const due=dueCount(),nw=newIds(newLeft()).length,tot=due+nw;
  const startedUnits=U.filter(u=>P.us[u.id]&&P.us[u.id].on).length;
  let seen=0,mature=0;for(const id in P.c){if(!CARD[id])continue;seen++;if(P.c[id][1]>=21)mature++;}
  const next=nextNewUnit();
  const last=P.m.lastUnit&&UB[P.m.lastUnit];
  const t=today();const days=[];for(let i=13;i>=0;i--){const x=P.m.days[dayKey(t-i)];days.push(x?(x.n||0)+(x.q||0):0);}const mx=Math.max(10,...days);
  let secHTML='';
  for(const s of SECS){let tot2=0,se=0,ma=0;for(const u of s.units){const st=unitStats(u);tot2+=st.total;se+=st.seen;ma+=st.mature;}
    secHTML+=`<a class="sec" href="#units" data-sec="${esc(s.en)}"><div><div class="n">${esc(s.ru)}</div><div class="r">${esc(s.en)} · ${s.units.length} ${s.units.length===1?'юнит':s.units.length<5?'юнита':'юнитов'}</div></div><div class="bar" title="выучено / в изучении"><i class="m" style="width:${ma/tot2*100}%"></i><i class="l" style="width:${(se-ma)/tot2*100}%"></i></div><div class="p">${Math.round(se/tot2*100)}%</div></a>`;}
  const firstRun=!startedUnits&&!P.m.diag;if(firstRun&&!P.m.news)P.m.news='2612f';
  app.innerHTML=`${homeHelloHTML(firstRun)}${planHomeHTML()}${firstRun?`<section class="panel dg-cta"><div class="dg-ic">🎯</div><div><h2>Уже знаешь часть тем?</h2><p>Короткая диагностика (10–12 минут) отметит знакомые темы — план не будет тратить на них время.</p><div class="row"><a class="btn pri" href="#diag">Определить уровень</a><a class="btn ghost" href="${unitHash(U[0])}">Начать с Unit 1</a></div></div></section>`:''}
  ${!firstRun&&P.m.news!=='2612f'?`<section class="panel news"><div><b>Что нового</b><p class="small" style="margin:4px 0 0">Новый раздел <b>«Не путай!»</b> — 25 пар похожих конструкций со сравнением и заданиями вперемешку (раз в неделю он сам появляется в плане). <b>Карта времён</b> с игрой «Угадай время», <b>блиц 60 секунд</b>, <b>мой словарь</b> — нажми на любое слово в примере. В карточках можно <b>отменить ответ</b> (Z), тема скрыта до ответа, а серия дней не сгорит из-за одного пропуска — за каждые 7 дней даётся заморозка. Быстрый переход — кнопка поиска вверху или Ctrl+K.</p></div><button class="lnk" id="newsOk">Понятно</button></section>`:''}
  ${firstRun?'':(()=>{const goU=last||next||U[0];const sitP=typeof sitPick==='function'?sitPick():null;
    const icRev='<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>';
    const icBook='<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13v4H6a2 2 0 0 1-2-2z"/></svg>';
    const icMed='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
    const icSit='<svg viewBox="0 0 24 24"><path d="M4 5h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg>';
    return `<section class="ql-sec"><div class="ql-head"><h2>Быстрый старт</h2><span class="small muted">Отдельно от плана</span></div><div class="ql-grid">
      <a class="ql-c" href="#review"><span class="ql-ic" aria-hidden="true">${icRev}</span><b>${tot?plural(tot,'карточка','карточки','карточек'):'Повторение'}</b><span>${tot?`${due?due+' повтор':'новые'} · ≈${Math.max(1,Math.round(tot*0.35))} мин`:'Всё на сегодня пройдено'}</span></a>
      <a class="ql-c c-ok" href="${unitHash(goU)}"><span class="ql-ic" aria-hidden="true">${icBook}</span><b>${last?'Продолжить':'Следующий'}: ${esc(unitLabel(goU))}</b><span>${esc(goU.r)}</span></a>
      <a class="ql-c c-med" href="#med"><span class="ql-ic" aria-hidden="true">${icMed}</span><b>Медицина</b><span>Клинические диалоги и анамнез</span></a>
      <a class="ql-c c-sit" href="${sitP?'#situation/'+esc(sitP.id):'#situation'}"><span class="ql-ic" aria-hidden="true">${icSit}</span><b>Ситуация дня</b><span>${sitP?esc(sitP.t):'Короткие живые диалоги'}</span></a>
    </div></section>`;})()}
  ${homeV6HTML()}
  <div class="grid2">
    <div class="panel st"><div class="row" style="justify-content:space-between"><div class="stat"><b>${mature}</b><span class="muted small">выучено карточек</span></div><div class="stat"><b>${seen}</b><span class="muted small">в изучении</span></div><div class="stat"><b>${startedUnits}</b><span class="muted small">начато юнитов</span></div><div class="stat"><b>${U.filter(u=>masteryOf(u).level===2).length}</b><span class="muted small">освоено юнитов</span></div></div>
      <div class="days" title="Активность за 14 дней">${days.map(v=>`<i class="${v?'':'z'}" style="height:${Math.max(6,v/mx*100)}%"></i>`).join('')}</div><div class="muted small" style="margin-top:6px">Активность за 2 недели · <a href="#stats">весь прогресс →</a></div></div>
    <details class="panel how-det" ${firstRun?'open':''}><summary>Как заниматься эффективнее</summary><ol class="how">
      <li><span>Каждый день — <b>План на сегодня</b> (10, 15 или 25 мин). Он сам собирает повторение, новую тему и проверки.</span></li>
      <li><span>Новая тема: <b>разминка → урок</b> (можно по шагам) → <b>карточки</b> → <b>тест</b>. Отвечай вслух, когда можно.</span></li>
      <li><span>Не угадывай — жми <b>«Не знаю»</b>. ${aiOK()?'Ошибся — нажми <b>«Почему?»</b>, карточка сама вернётся.':'Ошибся — прочитай объяснение, карточка сама вернётся.'}</span></li>
      <li><span>В дороге — <a href="#audio"><b>Аудиоповторение</b></a>: слушай фразы из своих тем и повторяй вслух.</span></li>
      <li><span>Путаешь похожие формы — открой <b>«Не путай!»</b>. Раз в неделю — <b>«Мои ошибки»</b> в «Повторении».</span></li></ol></details>
  </div>
  <h2 class="t">Разделы книги</h2>
  <div class="panel">${secHTML}</div>
  <p class="muted small" style="margin-top:18px">Маршрут для уровня A2–B1: сначала юниты A2, затем B1, затем B2 — кнопка «Следующий» ведёт по этому порядку.</p>`;
  $$('.sec',app).forEach(a=>a.addEventListener('click',()=>{UF.sec=a.dataset.sec;}));homeV6Bind(app);
  const nk=$('#newsOk',app);if(nk)nk.addEventListener('click',()=>{P.m.news='2612f';touchMeta();const n=$('.news',app);if(n)n.remove();});
}

/* ================= views: units ================= */
const UF={lv:'all',st:'all',sec:null};
function vUnits(app){
  const f=(k,v,l)=>`<button class="chip ${UF[k]===v?'on':''}" data-k="${k}" data-v="${v}">${l}</button>`;
  let html=`<h1 style="font-size:34px;margin-bottom:6px">Юниты</h1><p class="muted" style="margin:0 0 10px">145 юнитов и 7 приложений. Уровень — ориентир, книга не обязывает идти по порядку.</p>
  ${(()=>{const l=P.m.lastUnit&&UB[P.m.lastUnit],n=nextNewUnit();const g=l||n;return g?`<a class="u-cont" href="${unitHash(g)}"><span class="small muted">${l?'Продолжить':'Начать'}</span><b>${esc(unitLabel(g))} · ${esc(g.t)}</b><span aria-hidden="true">→</span></a>`:'';})()}
  <div class="filters">${f('lv','all','Все уровни')}${f('lv','A2','A2')}${f('lv','B1','B1')}${f('lv','B2','B2')}</div>
  <div class="filters" style="margin-top:-8px">${f('st','all','Все')}${f('st','new','Не начатые')}${f('st','on','В повторении')}${f('st','done','Освоенные')}</div><div class="ulist">`;
  for(const s of SECS){
    const us=s.units.filter(u=>{const st=unitStats(u),on=P.us[u.id]&&P.us[u.id].on,done=masteryOf(u).level===2;
      if(UF.lv!=='all'&&u.lv!==UF.lv)return false;if(UF.st==='new'&&(on||st.seen))return false;if(UF.st==='on'&&!on)return false;if(UF.st==='done'&&!done)return false;return true;});
    if(!us.length)continue;
    html+=`<h3 id="sec-${esc(s.en.replace(/[^a-z]/gi,''))}">${esc(s.ru)}</h3><div class="sr">${esc(s.en)}</div>`;
    for(const u of us){const st=unitStats(u),on=P.us[u.id]&&P.us[u.id].on,done=masteryOf(u).level===2;const q=P.us[u.id]&&P.us[u.id].q;
      html+=`<a class="urow" href="${unitHash(u)}"><span class="num ${done?'ms2':on?'on':''}">${esc(u.id)}</span><span><div class="tt">${esc(u.t)}</div><div class="rr">${esc(u.r)}</div></span><span class="side"><span class="tag ${esc(u.lv)}">${esc(u.lv)}</span>${(()=>{const m=masteryOf(u);return m.level===2?'<span class="ms ms2">освоено</span>':m.level===1?'<span class="ms ms1">освоение 1/2</span>':(P.us[u.id]&&P.us[u.id].kn&&!(P.us[u.id].on))?'<span class="ms msk" title="по диагностике">знаю</span>':'';})()}<span class="bar" style="width:84px"><i class="m" style="width:${st.mature/st.total*100}%"></i><i class="l" style="width:${st.learn/st.total*100}%"></i></span>${q!=null?`<span class="small muted">тест ${q}%</span>`:''}</span></a>`;}
  }
  if(!html.includes('class="urow"'))html+=`<p class="muted">${UF.st==='done'?'Освоенных юнитов пока нет. Юнит считается освоенным после двух занятий без ошибок в разные дни.':'Под этот фильтр пока ничего не подходит.'}</p>`;html+='</div>';app.innerHTML=html;
  $$('.chip',app).forEach(b=>b.addEventListener('click',()=>{UF[b.dataset.k]=b.dataset.v;vUnits(app);}));
  if(UF.sec){const el=document.getElementById('sec-'+UF.sec.replace(/[^a-z]/gi,''));UF.sec=null;if(el)setTimeout(()=>el.scrollIntoView({block:'start'}),30);}
}

/* ================= views: unit ================= */
function vUnit(app){
  const u=UB[VIEW.uid];if(!u)return vUnits(app);
  audPrefetchPack(packOf(u));
  if(P.m.lastUnit!==u.id){P.m.lastUnit=u.id;if(S.ready)touchMeta();else persist();}
  const on=P.us[u.id]&&P.us[u.id].on;const st=unitStats(u);const L=msLabel(u);
  const prev=U[u.i-1],next=U[u.i+1];
  app.innerHTML=`<div class="uh ${VIEW.tab==='theory'?'':'compact'}"><div class="kick">${esc(unitLabel(u))} · ${esc(u.sr)}</div><h1>${esc(u.t)}</h1><div class="ru">${esc(u.r)}</div>
    <div class="row"><span class="tag ${esc(u.lv)}">${esc(u.lv)}</span><button class="ms ${L.c}" id="msBtn" title="${esc(L.l)}">${L.s}</button><span class="small muted">${st.total} карточек · выучено ${st.mature} · в изучении ${st.learn}</span>
    <button class="btn ${on?'':'pri'}" id="addRev" style="margin-left:auto">${on?'В повторении ✓':'Добавить в повторение'}</button></div></div>
  <div class="tabs" role="tablist">${[['theory','Теория'],['cards','Карточки'],['quiz','Тест'],['listen','Слушать'],['speak','Скажи своё']].map(([k,l])=>`<button role="tab" aria-selected="${VIEW.tab===k}" data-t="${k}" class="${VIEW.tab===k?'on':''}">${l}</button>`).join('')}</div>
  <div id="tab" role="tabpanel"></div>
  <div class="pager">${prev?`<a class="btn ghost" href="${unitHash(prev)}">← ${esc(unitLabel(prev))}</a>`:'<span></span>'}${next?`<a class="btn ghost" href="${unitHash(next)}">${esc(unitLabel(next))} →</a>`:''}</div>`;
  {const mb=$('#msBtn');if(mb)mb.addEventListener('click',msInfo);}
  $('#addRev').addEventListener('click',()=>{const cur=P.us[u.id]||{};cur.on=cur.on?0:1;P.us[u.id]=cur;touchUnit(u.id);vUnit(app);toast(cur.on?'Карточки юнита добавлены в повторение':'Юнит убран из новых карточек (уже изученные остаются)');});
  $$('.tabs button',app).forEach(b=>b.addEventListener('click',()=>{stopAll();SESS=null;QZ=null;SH=null;VIEW.tab=b.dataset.t;vUnit(app);const nb=$('.tabs button[data-t="'+VIEW.tab+'"]',app);if(nb)nb.focus({preventScroll:true});}));
  const tab=$('#tab');
  document.body.classList.toggle('in-practice',VIEW.tab==='cards'||VIEW.tab==='quiz');
  if(VIEW.tab==='theory'){tabTheory(u,tab);tab.insertAdjacentHTML('beforeend',`<div class="box pr-cta"><div><b>Теория прочитана — теперь закрепи</b><div class="small muted">Карточки → тест${aiOK()?' → «Скажи своё»':''}. Ошибки сами вернутся в повторение.</div></div><div class="row"><button class="btn pri" id="toCards">Карточки →</button>${aiOK()?'<button class="btn" id="toSpeak">Скажи своё</button>':''}<button class="btn ghost" id="toListen">Слушать примеры</button></div></div>`);const ts=$('#toSpeak',tab);if(ts)ts.addEventListener('click',()=>{stopAll();VIEW.tab='speak';vUnit(app);window.scrollTo(0,0);});const tc=$('#toCards',tab);if(tc)tc.addEventListener('click',()=>{stopAll();VIEW.tab='cards';vUnit(app);window.scrollTo(0,0);});const tl=$('#toListen',tab);if(tl)tl.addEventListener('click',()=>{stopAll();VIEW.tab='listen';vUnit(app);window.scrollTo(0,0);});}
  else if(VIEW.tab==='cards'){if(!SESS||SESS.uid!==u.id||SESS.mode!=='unit'){const k=UNIT_SESS[u.id];SESS=(k&&k.pos<k.queue.length)?k:(UNIT_SESS[u.id]=newSess('unit',unitQueue(u),{uid:u.id}));}renderSession(tab);}
  else if(VIEW.tab==='quiz'){if(!QZ||QZ.uid!==u.id){const k=UNIT_QZ[u.id];if(k&&k.i<k.items.length){QZ=k;renderQuiz(tab);}else startQuiz(tab,quizItems([u],12),{uid:u.id,title:unitLabel(u)});}else renderQuiz(tab);}
  else if(VIEW.tab==='speak')tabSpeak(u,tab);
  else tabListen(u,tab);
}
function exRow(en,ru){return `<div class="ex"><div><div class="en">${md(en)}</div>${ru?`<div class="rt">${esc(ru)}</div>`:''}</div>${spkBtn(en)}</div>`;}
function cellHTML([en,ru],isHead){if(isHead)return esc(plain(en));const hasEn=/[a-z]/i.test(en)&&ru;return `${/[A-Za-z]/.test(en)&&!/[А-Яа-яЁё]/.test(en)?'<span lang="en">'+md(en)+'</span>':md(en)}${hasEn?spkBtn(en):''}${ru?`<div class="rt">${esc(ru)}</div>`:''}`;}
