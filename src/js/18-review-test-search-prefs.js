/* ================= review ================= */
function vReview(app){
  const due=dueIds(),nw=newIds(newLeft()),hard=hardIds(),sp=suspIds();
  if(SESS&&SESS.mode!=='unit'){app.innerHTML='<div id="sessBox"></div>';renderSession($('#sessBox'));return;}
  const started=U.filter(u=>P.us[u.id]&&P.us[u.id].on).length;
  app.innerHTML=`<h1>Повторение</h1>
  <section class="rv mc"><div><span><b>${due.length}</b>на повтор</span><span><b>${nw.length}</b>новых</span></div><button class="btn pri" id="go" ${due.length+nw.length?'':'disabled'}>${due.length+nw.length?`Начать, ${Math.max(1,Math.round(due.length*0.32+nw.length*0.4))} мин`:'На сегодня всё'}</button></section>
  <div class="rws" style="margin-bottom:18px">${[['hard','weak',`Трудные карточки: ${hard.length}`,'Чаще других вызывают ошибку',!hard.length],mxIds().length?['mist','x',`Мои ошибки: ${mxIds().length}`,'За последние 2 недели']:0,medOn()?['','med','Медицинский английский','12 карточек: больница, приём, учёба']:0,['more','plus','10 новых сверх лимита',`Обычно в день ${P.m.newPerDay}`,!started]].filter(Boolean).map(([id,ic,t,d,off])=>`<button class="rw" type="button" ${id?`id="${id}"`:'data-med="1"'} ${off?'disabled':''}>${tl(ic)}<span class="rw-b"><b>${t}</b><span>${d}</span></span><span class="rw-g">${icn('go')}</span></button>`).join('')}</div>
  ${sp.length?`<details class="panel" id="spBox" style="margin:0 0 16px"><summary><b>Отложенные карточки: ${sp.length}</b></summary><p class="small muted" style="margin:6px 0">Они не приходят в повторение и тесты. Перечитай правило и верни карточку, когда будешь готов.</p>${sp.map(id=>{const c=CARD[id];return `<div class="qi"><div class="small muted">${esc(unitLabel(UB[c.u]))} · ${typeLabel(c)}</div><div>${md(c.f||c.ru||'')}</div><button class="btn ghost" data-rs="${esc(id)}">Вернуть</button></div>`;}).join('')}${sp.length>1?`<div class="row" style="margin-top:8px"><button class="btn" data-rs="*">Вернуть все</button></div>`:''}</details>`:''}
  ${started?(due.length+nw.length?'':`<div class="box"><h4>На сегодня всё ✓</h4><p style="margin:4px 0">Остальные карточки вернутся в свой срок. Хочешь ещё — возьми 10 новых или пройди <a href="#test">тест</a>.</p></div>`):`<div class="box"><h4>Пока нечего повторять</h4><p style="margin:4px 0">Открой любой юнит и пройди его карточки (или нажми «Добавить в повторение») — тогда здесь появятся карточки.</p><a class="btn pri" href="#units" style="margin-top:8px">К темам</a></div>`}
  <p class="muted small">Первыми идут карточки, которые вот-вот забудутся. Ответил верно, но с трудом? Нажми «было трудно», карточка вернётся раньше.</p>`;
  $$('[data-rs]',app).forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.rs;(id==='*'?suspIds():[id]).forEach(x=>setSusp(x,false));vReview(app);updateBadge();const bx=$('#spBox',app);if(bx)bx.open=true;toast(id==='*'?'Карточки вернулись в повторение':'Карточка вернулась в повторение');}));
  $('#go').addEventListener('click',()=>{const d=shuffle(due.slice(0,120));const q=[];const step=nw.length?Math.max(1,Math.floor(d.length/(nw.length+1))):0;let k=0;for(let i=0;i<d.length;i++){q.push(d[i]);if(step&&(i+1)%step===0&&k<nw.length)q.push(nw[k++]);}while(k<nw.length)q.push(nw[k++]);startReview('review',q);});
  $('#hard').addEventListener('click',()=>startReview('hard',shuffle(hard).slice(0,40)));
  const mxb=$('#mist');if(mxb)mxb.addEventListener('click',()=>startReview('mist',shuffle(mxIds()).slice(0,30)));
  $('#more').addEventListener('click',()=>{const extra=newIds(newLeft()+10).slice(nw.length);if(!extra.length){toast('Новых карточек в выбранных юнитах больше нет — добавь ещё юнит.');return;}startReview('review',extra);});
}
/* «Медицинский английский»: a short session of cards marked "md":1 in units.json (see review/out_u_data.py).
   Cards come from started/known units; if they hold fewer than n unseen/due ones, it tops up from the next units on the route (A2 first),
   due ones and unseen ones first; graded and scheduled by the normal session code (mode 'med'). */
const MED_N=12;
function medOn(){return U.some(u=>u.c.some(c=>c.md));}
function medIds(n){const t=today(),lvR={A2:0,B1:1,B2:2},my=u=>!!(P.us[u.id]&&(P.us[u.id].on||P.us[u.id].kn)),mc=u=>u.c.filter(c=>c.md&&!isSusp(c.id));
  const pool=U.filter(my).flatMap(mc),fresh=()=>pool.filter(c=>!P.c[c.id]||P.c[c.id][0]<=t).length;
  if(fresh()<n)for(const u of pathOrder()){if(fresh()>=n)break;if(!my(u)&&!/^A/.test(u.id))pool.push(...mc(u));}
  const due=[],nw=[],rest=[];for(const c of pool){const st=P.c[c.id];(!st?nw:st[0]<=t?due:rest).push(c);}
  due.sort((a,b)=>cardR(a.id)-cardR(b.id));rest.sort((a,b)=>P.c[a.id][0]-P.c[b.id][0]);
  const nws=shuffle(nw).sort((a,b)=>(lvR[UB[a.u].lv]||0)-(lvR[UB[b.u].lv]||0));
  const out=due.slice(0,Math.ceil(n/2));for(const c of [...nws,...due,...rest])if(out.length<n&&!out.includes(c))out.push(c);
  return tierOrder(out.map(c=>c.id));}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-med]');if(!b)return;e.preventDefault();
  const ids=medIds(MED_N);if(!ids.length){toast('Подходящих медицинских карточек сейчас нет.');return;}
  startReview('med',ids);const es=$('#endS');if(es)es.insertAdjacentHTML('afterend','<span class="small muted">Медицинский английский</span>');});
function startReview(mode,ids){SESS=newSess(mode,ids);const app=$('#app');app.innerHTML='<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endS">← Завершить</button></div><div id="sessBox"></div>';$('#endS').addEventListener('click',()=>{SESS=null;render();});renderSession($('#sessBox'));window.scrollTo(0,0);}

/* ================= quiz ================= */
/* ================= test (mixed) ================= */
function vTest(app){
  if(QZ&&!QZ.uid){app.innerHTML='<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endQ">← Выйти из теста</button></div><div id="quizBox"></div>';$('#endQ').addEventListener('click',()=>{QZ=null;vTest(app);});renderQuiz($('#quizBox'));return;}
  const myU=u=>!!(P.us[u.id]&&(P.us[u.id].on||P.us[u.id].kn)),mine=()=>TS.mine!=null?TS.mine:U.some(myU);
  if(!TS.secs.size){const st=SECS.filter(s=>s.units.some(myU));(st.length?st:SECS).forEach(s=>TS.secs.add(s.en));}
  app.innerHTML=`<h1>Смешанный тест</h1><p class="lead">Задания из выбранных разделов вперемешку. В конце — разбор ошибок и список юнитов, которые стоит повторить.</p>
  <section class="panel mc ts-go"><div class="field"><label>Сколько вопросов</label><div class="seg">${[10,20,30,50].map(n=>`<button class="chip ${TS.n===n?'on':''}" data-n="${n}">${n}</button>`).join('')}</div></div>
  <button class="btn pri big" id="startT">Начать тест</button><p class="small muted" id="tinfo"></p></section>
  <h2 class="t">Что войдёт в тест</h2><section class="panel">
  <div class="field"><label>Уровень</label><div class="chips">${['A2','B1','B2'].map(l=>`<button class="chip ck ${TS.lv.has(l)?'on':''}" data-l="${l}" aria-pressed="${TS.lv.has(l)}">${l}</button>`).join('')}</div></div>
  <div class="field"><label>Разделы</label><div class="chips">${SECS.map(s=>`<button class="chip ck ${TS.secs.has(s.en)?'on':''}" data-s="${esc(s.en)}" aria-pressed="${TS.secs.has(s.en)}">${esc(s.ru)}</button>`).join('')}</div>
    <div class="ts-all"><button class="lnk" id="all">Выбрать все</button><button class="lnk" id="mine">Только начатые</button><button class="lnk" id="none">Снять все</button></div></div>
  <label class="tgl"><input type="checkbox" id="gen" ${TS.gen?'checked':''}> Новые предложения из уроков, не из карточек</label><label class="tgl"><input type="checkbox" id="self" ${TS.self?'checked':''}> Переводы и исправление ошибок</label></section>
  <h2 class="t">Другие проверки</h2><div class="rws">${rowHTML('#compare','compare','Не путай!',`${plural(DUELS.length,'пара','пары','пар')} похожих конструкций без подсказки темы`)}<button class="rw" id="tBz" type="button">${tl('blitz')}<span class="rw-b"><b>Блиц 60 секунд</b><span>${P.m.bz?`Твой рекорд: ${P.m.bz}`:'Задания с выбором на скорость'}</span></span><span class="rw-g">${icn('go')}</span></button>${rowHTML('#diag','diag','Диагностика уровня','Короткая проверка по всей книге')}${medOn()?`<button class="rw" type="button" data-med="1">${tl('med')}<span class="rw-b"><b>Медицинский английский</b><span>12 карточек: больница, приём, учёба</span></span><span class="rw-g">${icn('go')}</span></button>`:''}</div>`;
  const units=()=>U.filter(u=>TS.secs.has(u.s)&&TS.lv.has(u.lv)&&(!mine()||myU(u)));
  const info=()=>{$('#tinfo').textContent=(mine()?'Начатые и знакомые темы: ':'Темы в тесте: ')+units().length;};info();
  {const tb=$('#tBz',app);if(tb)tb.addEventListener('click',quickBlitz);}
  $$('[data-s]',app).forEach(b=>b.addEventListener('click',()=>{const s=b.dataset.s;TS.secs.has(s)?TS.secs.delete(s):TS.secs.add(s);b.setAttribute('aria-pressed',b.classList.toggle('on'));info();}));
  $$('[data-l]',app).forEach(b=>b.addEventListener('click',()=>{const l=b.dataset.l;TS.lv.has(l)?TS.lv.delete(l):TS.lv.add(l);b.setAttribute('aria-pressed',b.classList.toggle('on'));info();}));
  $$('[data-n]',app).forEach(b=>b.addEventListener('click',()=>{TS.n=+b.dataset.n;vTest(app);}));
  $('#all').addEventListener('click',()=>{TS.mine=false;SECS.forEach(s=>TS.secs.add(s.en));vTest(app);});
  $('#none').addEventListener('click',()=>{TS.secs.clear();TS.secs.add('__none__');vTest(app);});
  $('#mine').addEventListener('click',()=>{TS.mine=U.some(myU);TS.secs.clear();SECS.filter(s=>s.units.some(myU)).forEach(s=>TS.secs.add(s.en));if(TS.secs.size<1){toast('Пока нет начатых юнитов');SECS.forEach(s=>TS.secs.add(s.en));}vTest(app);});
  $('#self').addEventListener('change',e=>{TS.self=e.target.checked;});$('#gen').addEventListener('change',e=>{TS.gen=e.target.checked;});
  $('#startT').addEventListener('click',()=>{const us=units();if(!us.length){toast('Выбери хотя бы один раздел и уровень');return;}
    QZ={items:quizItems(us,TS.n,TS.self,TS.gen),i:0,phase:'q',log:[],title:'Смешанный тест'};vTest(app);window.scrollTo(0,0);});
}

/* ================= listen (shadowing) ================= */
/* ================= verbs ================= */
const VF={core:true,q:'',grp:false};
function verbForms(s){return s.split(/\s*\/\s*/).flatMap(x=>{const m=x.match(/^(.*?)\s*\(AmE\s+(.*?)\)\s*$/);return m?[m[1],m[2]]:[x];}).map(x=>x.trim().toLowerCase()).filter(Boolean);}
/* ================= search ================= */
let SQ='';
function vSearch(app){
  app.innerHTML=`<h1>Поиск по грамматике</h1><input class="inp" id="sq" placeholder="Например: since, пассив, used to, 12" value="${esc(SQ)}" autocomplete="off"><div class="sres" id="sres" style="margin-top:10px"></div>`;
  const inp=$('#sq');const run=()=>{if(!inp.isConnected)return;SQ=inp.value;const q=SQ.trim().toLowerCase();const out=$('#sres');if(q.length<2&&!/^\d+$/.test(q)){out.innerHTML='<p class="muted">Введи слово, конструкцию или номер юнита.</p>';return;}
    const hits=[];for(const u of U){let score=0,snip='';if(u.id.toLowerCase()===q)score+=100;const hay=[[u.t,30],[u.r,25],[u.k,8]];for(const [t,w] of hay)if(plain(t).toLowerCase().includes(q)){score+=w;snip=snip||plain(t);}
      for(const p of u.p){if(plain(p.h).toLowerCase().includes(q)){score+=6;snip=snip||plain(p.h);}for(const [en,ru] of p.e)if((plain(en)+' '+ru).toLowerCase().includes(q)){score+=2;if(!snip)snip=plain(en)+' — '+ru;}}
      if(u.sw.some(w=>w.toLowerCase().includes(q)))score+=5;if(score)hits.push({u,score,snip});}
    hits.sort((a,b)=>b.score-a.score);
    const hl=s=>{const i=s.toLowerCase().indexOf(q);if(i<0)return esc(s.slice(0,140));const a=Math.max(0,i-50);return (a?'…':'')+esc(s.slice(a,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length,i+q.length+80))+'…';};
    out.innerHTML=hits.length?hits.slice(0,40).map(h=>`<a href="${unitHash(h.u)}"><b>${esc(unitLabel(h.u))}. ${esc(h.u.t)}</b><div class="small muted">${esc(h.u.r)}</div><div class="small">${hl(h.snip)}</div></a>`).join(''):'<p class="muted">Ничего не нашлось. Попробуй другое слово.</p>';};
  inp.addEventListener('input',()=>{clearTimeout(inp.t);inp.t=setTimeout(run,180);});run();setTimeout(()=>{try{inp.focus({preventScroll:true});}catch(e){}},30);
}

/* ================= prefs ================= */
function vPrefs(app){
  const rec=P.m.rec!==false;audPrefetchPack('misc');
  const syncTxt={local:'Прогресс хранится в этом браузере. Если открыть тренажёр на другом устройстве, он будет пустым — скопируй прогресс здесь и вставь его там.',connecting:'Подключаюсь к хранилищу аккаунта…',synced:'Прогресс сохраняется в твоём аккаунте Claude и одинаков на телефоне и компьютере.',error:'Не удалось связаться с хранилищем — прогресс сохранён в этом браузере и отправится позже.'}[S.state||'local'];
  /* groups by what the learner wants to change; on a computer they stand in two columns */
  const sec=(ic,t,h)=>`<section class="pf"><h2 class="t">${tl(ic)}${t}</h2><div class="panel">${h}</div></section>`;
  app.innerHTML=`<h1>Настройки</h1><div class="pfs">
  ${sec('review','Занятия',`<div class="field"><label>Новых карточек в день</label><div class="seg">${[5,10,15,20,30,50].map(n=>`<button class="chip ${P.m.newPerDay===n?'on':''}" data-np="${n}">${n}</button>`).join('')}</div><span class="small muted">Новые берутся из юнитов, которые ты начал или добавил в повторение.</span></div>
  ${prefsGoalHTML()}
  <div class="field"><label>Насколько надёжно помнить</label><div class="seg two">${[[0.85,'85%','меньше повторов'],[0.9,'90%','баланс'],[0.95,'95%','максимум']].map(([v,l,x])=>`<button class="chip ${retention()===v?'on':''}" data-rt="${v}"><b>${l}</b><small>${x}</small></button>`).join('')}</div><span class="small muted">90% — лучший баланс: на 95% повторений станет почти вдвое больше.</span></div>
  ${prefsV6HTML()}`)}
  ${sec('audio','Звук',`<div class="field"><label>Озвучка</label><div class="seg"><button class="chip ${rec?'on':''}" data-vo="rec">Записанный голос</button>${window.EGU_SITE&&!TTS.c?'':`<button class="chip ${!rec&&P.m.voice!=='system'?'on':''}" data-vo="auto">Голос Claude${TTS.c?'':' (недоступен здесь)'}</button>`}<button class="chip ${!rec&&P.m.voice==='system'?'on':''}" data-vo="system">Голос устройства</button></div>
   <span class="small muted">${rec?'Все фразы тренажёра записаны заранее одним и тем же голосом (американское произношение) и звучат одинаково чисто на телефоне и компьютере. Если запись не загрузилась, фразу прочитает синтезатор.':'Синтезатор читает фразы на лету; качество зависит от устройства.'}</span>
   ${!rec&&TTS.c&&P.m.voice!=='system'?`<div class="seg" style="margin-top:6px">${[['','по умолчанию'],['airy','airy'],['buttery','buttery'],['glassy','glassy'],['rounded','rounded']].map(([v,l])=>`<button class="chip ${(P.m.cvoice||'')===v?'on':''}" data-cv="${v}">${l}</button>`).join('')}</div>`:''}</div>
  <div class="field"><label>Скорость озвучки</label><div class="seg">${[[0.75,'медленно'],[0.9,'спокойно'],[1,'обычно'],[1.15,'быстро']].map(([v,l])=>`<button class="chip ${P.m.rate===v?'on':''}" data-rt="${v}">${l}</button>`).join('')}</div><div class="row" style="margin-top:4px"><button class="btn" id="test">${IC.spk} Проверить голос</button></div></div>
  <div class="field"><label class="tgl"><input type="checkbox" id="autoSay" ${P.m.sayAns!==false?'checked':''}> Автоматически озвучивать правильный ответ после проверки</label></div>
  <div class="field"><label class="tgl"><input type="checkbox" id="hapT" ${P.m.hap!==0?'checked':''}> Лёгкая вибрация при ответе (на Android)</label></div>`)}
  ${sec('view','Вид и язык',`${LANG2?`<div class="field"><label>Язык · Тіл</label><div class="seg"><button class="chip lch ${KKL?'on':''}" data-lang="kk" lang="kk" aria-pressed="${KKL}">${FLAG.kk}Қазақша</button><button class="chip lch ${KKL?'':'on'}" data-lang="ru" lang="ru" aria-pressed="${!KKL}">${FLAG.ru}Русский</button></div></div>`:''}
  <div class="field"><label>Тема</label><div class="seg">${[['','авто'],['light','светлая'],['dark','тёмная']].map(([v,l])=>`<button class="chip ${(P.m.theme||'')===v?'on':''}" data-th="${v}">${l}</button>`).join('')}</div></div>
  ${prefsDictHTML()}`)}
  ${sec('talk','О себе',`<div class="field"><label for="about">Для заданий «Скажи своё»</label><textarea id="about" class="pr-in" rows="3" style="min-height:104px" maxlength="400">${esc(aboutMe())}</textarea><span class="small muted">Claude учитывает это, когда придумывает задания: учёба, интересы, город.</span></div>`)}
  ${window.EGU_SITE?sitePrefsHTML(sec):''}
  ${sec('stats','Прогресс',`<p style="margin-top:0"><b>Где хранится:</b> ${syncTxt}</p>
   <div class="row"><button class="btn" id="exp">Скопировать прогресс</button><button class="btn" id="imp">Вставить прогресс</button>${window.EGU_SITE?'<button class="btn" id="bkSave">Сохранить в файл</button>':''}<label class="btn" style="cursor:pointer">Загрузить из файла<input type="file" id="bkLoad" accept=".json,application/json" hidden></label><button class="btn" id="reset" style="color:var(--bad)">Сбросить всё</button></div>
   <textarea class="inp" id="io" style="margin-top:12px" placeholder="Здесь появится код прогресса для копирования — или вставь сюда код с другого устройства и нажми «Вставить прогресс»."></textarea>`)}
  ${sec('units','О тренажёре',`<div class="small"><p style="margin-top:0">Структура юнитов повторяет учебник <i>English Grammar in Use</i> (5-е изд., Р. Мёрфи), но все объяснения на русском, примеры, карточки и тесты написаны заново специально для этого тренажёра — это не копия книги. Полные упражнения и ключи ищи в самом учебнике.</p>
   <p>Карточки: ${Object.keys(CARD).filter(k=>!k.startsWith('w:')).length}. Примеров с озвучкой: ${U.reduce((a,u)=>a+u.p.reduce((b,p)=>b+p.e.length,0),0)}. Фраз в записи: ${AUD.idx?Object.keys(AUD.idx).length:'загружаются…'}. Неправильных глаголов: ${VERBS.length}.</p><p class="muted" style="margin-bottom:0">Горячие клавиши в карточках: Enter — проверить, 1–4 — оценка.</p></div>`)}</div>`;
  {const rtB=$$('[data-rt]',app),retSeg=rtB.length?rtB[0].closest('.seg'):null;/* 1st group of data-rt chips = retention, 2nd = speech rate */
  rtB.forEach(b=>b.addEventListener('click',()=>{const v=+b.dataset.rt;if(b.closest('.seg')===retSeg)P.m.retention=v;else P.m.rate=v;touchMeta();vPrefs(app);}));}
  $$('[data-lang]',app).forEach(b=>b.addEventListener('click',()=>langSet(b.dataset.lang)));
  $$('[data-np]',app).forEach(b=>b.addEventListener('click',()=>{P.m.newPerDay=+b.dataset.np;touchMeta();vPrefs(app);}));
  {const ab=$('#about',app);let abT=0;if(ab)ab.addEventListener('input',()=>{P.m.about=ab.value;persist();clearTimeout(abT);abT=setTimeout(touchMeta,800);});}
  $$('[data-vo]',app).forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.vo;stopSpeech();if(v==='rec')P.m.rec=true;else{P.m.rec=false;P.m.voice=v;}touchMeta();updateSpeechClass();vPrefs(app);}));
  $$('[data-cv]',app).forEach(b=>b.addEventListener('click',()=>{P.m.cvoice=b.dataset.cv;touchMeta();vPrefs(app);}));
  $$('[data-th]',app).forEach(b=>b.addEventListener('click',()=>{P.m.theme=b.dataset.th;touchMeta();applyTheme();vPrefs(app);}));prefsV6Bind(app);
  $('#test').addEventListener('click',()=>say("Hello! I've been learning English grammar for three weeks, and it's getting easier."));
  $('#autoSay').addEventListener('change',e=>{P.m.sayAns=e.target.checked;touchMeta();});
  $('#hapT').addEventListener('change',e=>{P.m.hap=e.target.checked?1:0;touchMeta();});
  if(window.EGU_SITE)sitePrefsBind(app);
  $('#exp').addEventListener('click',()=>{const code=JSON.stringify({v:1,c:P.c,ut:P.ut,us:P.us,vb:P.vb,vts:P.vts,m:P.m});const io=$('#io');io.value=code;io.select();
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(()=>toast('Скопировано — вставь на другом устройстве'),()=>toast('Выдели текст в поле и скопируй вручную'));else toast('Выдели текст в поле и скопируй вручную');});
  {const bs=$('#bkSave');if(bs)bs.addEventListener('click',()=>{const code=JSON.stringify({v:1,c:P.c,ut:P.ut,us:P.us,vb:P.vb,vts:P.vts,m:P.m});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([code],{type:'application/json'}));a.download='grammar-progress-'+dayKey(today())+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('Файл с прогрессом сохранён');});
   const bl=$('#bkLoad');if(bl)bl.addEventListener('change',async()=>{const f=bl.files&&bl.files[0];if(!f)return;try{$('#io').value=await f.text();$('#imp').click();}catch(e){toast('Не удалось прочитать файл');}bl.value='';});}
  $('#imp').addEventListener('click',()=>{const raw=$('#io').value.trim();if(!raw){toast('Сначала вставь код прогресса в поле');return;}
    try{const o=JSON.parse(raw);if(!o||typeof o.c!=='object')throw 0;modal(`<h3 style="font-size:22px;margin-bottom:8px">Заменить прогресс?</h3><p>Текущий прогресс на этом устройстве будет заменён импортированным.</p><div class="row" style="justify-content:flex-end"><button class="btn" id="mNo">Отмена</button><button class="btn pri" id="mYes">Заменить</button></div>`);
      $('#mNo').addEventListener('click',closeModal);$('#mYes').addEventListener('click',()=>{const now=Date.now();const d=DEF();P=Object.assign(d,{c:o.c||{},us:o.us||{},vb:o.vb||{},m:Object.assign(d.m,o.m||{})});P.ut={};U.forEach(u=>{if(u.c.some(c=>P.c[c.id])||P.us[u.id]){P.ut[u.id]=now;queueW('u-'+u.id);}});P.vts=now;P.m.ts=P.m.ep=now;queueW('verbs');queueW('meta');regAllMy();applyTheme();updateSpeechClass();persist();closeModal();toast('Прогресс импортирован');render();});}
    catch(e){toast('Код не распознан — проверь, что вставлен целиком');}});
  $('#reset').addEventListener('click',()=>{modal(`<h3 style="font-size:22px;margin-bottom:8px">Сбросить весь прогресс?</h3><p>Удалятся все оценки карточек, результаты тестов и статистика. Это нельзя отменить.</p><div class="row" style="justify-content:flex-end"><button class="btn" id="mNo">Отмена</button><button class="btn pri" id="mYes" style="background:var(--bad);border-color:var(--bad)">Сбросить</button></div>`);
    $('#mNo').addEventListener('click',closeModal);$('#mYes').addEventListener('click',()=>{const now=Date.now();const keep={newPerDay:P.m.newPerDay,rate:P.m.rate,rec:P.m.rec,voice:P.m.voice,theme:P.m.theme};const old=Object.keys(P.ut);P=DEF();Object.assign(P.m,keep);old.forEach(uid=>{P.ut[uid]=now;queueW('u-'+uid);});P.vts=now;P.m.ts=P.m.ep=now;queueW('verbs');queueW('meta');persist();closeModal();toast('Прогресс сброшен');render();});});
}
