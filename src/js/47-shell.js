/* ================= shell: four places of the trainer, the home screen, the practice screen =================
   Today = the plan itself. Topics, Speaking and «Я» are the other three. Each place shows its pages in one strip, nothing is hidden in «Ещё».
   While a card is on the screen (body.focus) only the task is left: no header, no menu, the main button at the bottom. */
/* «without sound today»: in a bus or a ward. Kept on this device for one day only: the laptop at home keeps its voice, tomorrow the sound is back */
let quietMem=0;
function isQuiet(){try{return +localStorage.getItem('egu5.quiet')===today();}catch(e){return quietMem===today();}}
function quietSet(on){quietMem=on?today():0;try{on?localStorage.setItem('egu5.quiet',today()):localStorage.removeItem('egu5.quiet');}catch(e){}if(on)stopSpeech();}
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('[data-quiet]'))return;const on=!isQuiet();quietSet(on);planRe();touchAuto();render();toast(on?'Без звука до конца дня. Кнопка с динамиком работает':'Звук снова включён');});
const ICP={home:'M4 19V9l8-5 8 5v10M9 19v-5h6v5',units:'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',speak:'M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3',stats:'M5 19v-6M12 19V5M19 19v-9',review:'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5',flame:'M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.500 2C11 8 10.500 5.500 12 3z',weak:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',compare:'M7 8h11l-3-3M17 16H6l3 3',tenses:'M3 12h18M7 8v8M12 5v14M17 8v8',verbs:'M5 6h14M5 12h14M5 18h9',test:'M5 4h14v16H5zM8.500 12l2.500 2.500 4.500-5',talk:'M4 5h16v11h-9l-4 4v-4H4z',blocks:'M3 5h8v6H3zM13 5h8v6h-8zM3 13h12v6H3zM17 13h4v6h-4z',situation:'M3 5h12v8H8l-3 3v-3H3zM18 9h3v8h-2v3l-3-3h-5',med:'M3 12h4l2.500-6.500 4 13 2.500-6.500H21',plus:'M12 5v14M5 12h14',ai:'M11 4l1.900 5.100L18 11l-5.100 1.900L11 18l-1.900-5.100L4 11l5.100-1.900zM18.500 15.500v5M16 18h5',audio:'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z',glossary:'M4 18l4-12 4 12M5.500 14h5M20 11v7M20 14.500a3 3 0 1 0-6 0 3 3 0 0 0 6 0',sound:'M4 9.500h4l5-4v13l-5-4H4zM16.500 9a4.500 4.500 0 0 1 0 6',mute:'M4 9.500h4l5-4v13l-5-4H4zM16.500 9.500l5 5M21.500 9.500l-5 5',prefs:'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',back:'M15 5l-7 7 7 7',search:'M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M20 20l-4.200-4.200',theory:'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13',cards:'M7 4h13v12H7zM4 8v12h13',check:'M5 12.500l4.500 4.500L19 7',blitz:'M13 3L6 13h5l-1 8 7-10h-5z',x:'M6 6l12 12M18 6L6 18',go:'M9 5l7 7-7 7',hear:'M7 13a5 5 0 1 1 10 0c0 3-3 3.500-3 6a2.500 2.500 0 0 1-4.500 1.500M10 13a2 2 0 1 1 4 0',diag:'M5 4h14v16H5zM8.500 9h7M8.500 13h7M8.500 17h4',view:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 4v16M12 8h7M12 12h8M12 16h7',sync:'M7 17a4.500 4.500 0 0 1-.500-9 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 17.500 17M12 20v-8M9 14.500l3-3 3 3',offline:'M12 4v10M8 10.500l4 4 4-4M5 19h14'};
const icn=k=>`<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICP[k]||ICP.check}"/></svg>`;
/* one kind of work = one hue and one icon everywhere: the plan, the lists, the page titles. No entry = learning something new (cobalt) */
const KIND={review:'rev',cards:'rev',verbs:'rev',glossary:'rev',stats:'rev',test:'check',check:'check',compare:'check',speak:'speak',talk:'speak',blocks:'speak',situation:'speak',med:'speak',audio:'hear',hear:'hear',weak:'weak',blitz:'weak',x:'weak',prefs:'gear',search:'gear',view:'gear',sync:'gear',offline:'gear',ai:'gear',diag:'check'};
const tl=(ic,cls='')=>`<span class="tl ${KIND[ic]?'k-'+KIND[ic]:''} ${cls}">${icn(ic)}</span>`;
Object.assign(STEP_IC,{duel:tl('compare'),rev:tl('review'),weak:tl('weak'),theory:tl('theory'),cards:tl('cards'),check:tl('check'),speak:tl('talk'),listen:tl('audio'),sit:tl('situation'),blk:tl('blocks')});
const PLACES=[
 ['Сегодня',[['home','Сегодня'],['review','Повторение'],['weak','Слабые места'],['test','Тест']]],
 ['Темы',[['units','Темы'],['tenses','Времена'],['compare','Не путай!'],['verbs','Глаголы']]],
 ['Говорить',[['speak','Говорить'],['blocks','Блоки речи'],['situation','Ситуации'],['talk','Разговор'],['med','Медицина'],['audio','Аудио']]],
 ['Я',[['stats','Прогресс'],['glossary','Словарь'],['prefs','Настройки']]]];
const placeOf=r=>r==='unit'?1:r==='hear'?2:r==='plan'||r==='diag'?0:PLACES.findIndex(p=>p[1].some(x=>x[0]===r));
$('#nav').innerHTML=PLACES.map(([n,xs])=>`<div class="ng" role="group" aria-label="${n}">${xs.map(([r,l],i)=>`<a href="#${r}" data-r="${r}" class="${i?'mx':'m'}">${icn(r)}<span>${l}</span>${r==='review'?'<span class="badge" id="dueBadge"></span>':r==='home'?'<span class="badge" aria-hidden="true"></span>':''}</a>`).join('')}</div>`).join('');
function shellSync(){lsStop();skySync();sameHash=location.hash;const g=placeOf(VIEW.r),s=$('#strip');
  $$('#nav .ng').forEach((e,i)=>e.classList.toggle('on',i===g));
  if(!s)return;const ps=g>=0?PLACES[g][1]:[];
  const at=VIEW.r==='hear'?'audio':VIEW.r;s.hidden=!ps.length||['home','plan','unit','diag'].includes(VIEW.r);
  s.innerHTML=s.hidden?'':ps.map(([r,l],i)=>`<a href="#${r}" class="${r===at?'on':''}" ${r===at?'aria-current="page"':''}>${i===0&&g===2?'Всё':g===0&&i===0?'План':l}</a>`).join('');
  const on=$('.on',s);if(on&&!s.hidden)s.scrollLeft=Math.max(0,on.offsetLeft-s.clientWidth/2+on.offsetWidth/2);}

/* ---------- practice screen ---------- */
const FXX=`<button class="fx-x" type="button" data-fxx aria-label="Закончить занятие" title="Закончить">${icn('x')}</button>`;
function focusSync(){const on=!!$('#app .sess .fx-x')||!!LSX;if(document.body.classList.contains('focus')!==on){document.body.classList.toggle('focus',on);if(on){window.scrollTo(0,0);fxPush();}else setTimeout(goalSay,400);}
  document.body.classList.toggle('quiet',!on&&!!$('#blX,#sitX,#plBack'));}
/* «Back» closes the task first and leaves the page only after that: one extra step of the history for the practice screen */
let fxAt=false;
function fxPush(){try{if(!(history.state&&history.state.fx))history.pushState({fx:1},'');fxAt=true;}catch(e){}}
window.addEventListener('popstate',()=>{const was=fxAt;fxAt=!!(history.state&&history.state.fx);if(!was||fxAt)return;
  if(LSX){const c=LSX.S[LSX.i].s;lsStop();c.scrollIntoView({block:'start'});}else if(document.body.classList.contains('focus'))focusExit();else if(sameHash===location.hash)history.back();});
let sameHash='';window.addEventListener('hashchange',()=>{fxAt=false;});
/* the title of a page carries the tile of its kind, the same as in the menu and in the plan */
function headSync(){const h=$('#app>h1');if(!h||h.classList.contains('hh'))return;const k=VIEW.r==='plan'||VIEW.r==='home'?'':VIEW.r;if(!ICP[k])return;h.classList.add('hh');h.insertAdjacentHTML('afterbegin',tl(k));}
new MutationObserver(()=>{focusSync();headSync();}).observe($('#app'),{childList:true,subtree:true});
/* with the keyboard open the buttons stand right under the field. They go back with a delay: a tap on the button takes the focus away first, and a button that jumps at once would miss that tap */
const isPin=e=>!!(e&&e.matches&&e.matches('.pin,.vin input'));
document.addEventListener('focusin',e=>{if(isPin(e.target)){clearTimeout(isPin.t);document.body.classList.add('kb');}});
document.addEventListener('focusout',e=>{if(isPin(e.target)){clearTimeout(isPin.t);isPin.t=setTimeout(()=>{if(!isPin(document.activeElement))document.body.classList.remove('kb');},350);}});
function focusExit(){const b=['plBack','endS','endQ','vtEnd','gdB','apEnd','bzStop'].map(k=>$('#'+k)).find(Boolean);if(b){b.click();return;}
  stopAll();const unit=VIEW.r==='unit';SESS=null;QZ=null;if(unit)VIEW.tab='theory';render();window.scrollTo(0,0);}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-fxx]'))focusExit();});
/* a double tap on «Дальше» must not press «Не знаю», which comes up in the same place on the next card */
let tapT=false,tapN=0;
document.addEventListener('pointerdown',e=>{tapT=e.pointerType==='touch';},true);
document.addEventListener('click',e=>{const b=tapT&&e.target.closest&&e.target.closest('button');if(!b)return;const t=performance.now();
  if(t-tapN<400&&/^(sdk|qdk|flip|qskip|vskip|gdS)$/.test(b.id)){e.preventDefault();e.stopImmediatePropagation();return;}tapN=b.closest('.flipped')?t:0;},true);
/* the gap of the sentence shows what is typed; after the check the sentence completes itself */
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('pin')||t.tagName!=='INPUT')return;const g=$$('.fr .gap',t.closest('.fc')||document);if(g.length!==1)return;g[0].textContent=t.value.trim()||'___';g[0].classList.toggle('tp',!!t.value.trim());});
function gapFill(c,r){const n=(String(c.f).match(/___/g)||[]).length;if(!'gc'.includes(c.y)||!n)return'';
  const ok=!!(r&&(r.ok||r.ov)),a=c.y==='c'?c.o[c.k]:ok&&r.best&&!isEmptyAns(r.best)?r.best:c.a[0];if(a==null||isEmptyAns(a))return'';
  const pt=plain(a).split(/\s*(?:\.\.\.|…)\s*/).filter(Boolean);if(pt.length!==n||!pt.every(x=>/[A-Za-z]/.test(x)))return'';
  const gv=r&&!ok&&n===1?String(r.given||'').trim():'';let i=0;
  const f=c.y==='g'&&c.full&&!c.full.includes('(')?String(c.f).replace(/\s*\([A-Za-z][^()]*\)/g,''):c.f; // the hint «(wait)» has done its work
  return md(f).replace(/<span class="gap">___<\/span>/g,()=>`<span class="gap fl ${ok?'ok':'no'}">${gv&&gv.length<32?`<del>${esc(gv)}</del> `:''}<b${pt[i].length<=18?' class="nb"':''}>${esc(pt[i++])}</b></span>`);}
/* «Найди ошибку»: after the answer the sentence is mended in its place. The wrong words are struck out, the right ones are green: the largest text on the screen is the right one */
const mendE=c=>{const f=eText(c),a=plain(c.a[0]);return diffFar(f,a)?md(c.a[0]):`<span class="mend">${diffHTML(f,a)}</span>`;};
/* the sentence already says it all: the separate answer and comparison are not needed */
const gapCls=(c,r)=>c.y==='e'?(r&&!(r.ok||r.ov)&&String(r.given||'').trim()?'filled long':'filled'):gapFill(c,r)?(r&&!(r.ok||r.ov)&&String(r.given||'').trim()&&(String(c.f).match(/___/g).length>1||String(r.given).trim().length>=32)?'filled long':'filled'):'';

/* a bracket is never torn: a short one «(I am doing)» has no breaks, a longer one starts on the next line */
const nbr=h=>h.replace(/\([^()<>]{1,40}\)/g,m=>m.length<19?m.replace(/ /g,'\u00a0'):`<span class="bk">${m}</span>`);
/* ---------- home: the plan is the screen ---------- */
const rowHTML=(h,ic,t,d,cls='')=>`<a class="rw ${cls}" href="${h}">${tl(ic)}<span class="rw-b"><b>${t}</b><span>${d}</span></span><span class="rw-g">${icn('go')}</span></a>`;
const lenHTML=p=>`<div class="pl-len"><div class="seg" role="group" aria-label="Сколько времени есть">${[10,15,25].map(n=>`<button class="chip ${(p.len||15)===n?'on':''}" data-len="${n}" aria-pressed="${(p.len||15)===n}">${n} мин</button>`).join('')}</div><button class="chip qt ${isQuiet()?'on':''}" data-quiet aria-pressed="${isQuiet()}" aria-label="Без звука до конца дня" title="Без звука до конца дня">${icn(isQuiet()?'mute':'sound')}</button></div>`;
function planRun(i){PLC=null;SESS=null;QZ=null;planRun.i=i;if(location.hash==='#plan')go();else location.hash='#plan';}
function planHomeHTML(){const p=curPlan(),g=planProgress(p),done=g.d===g.n,nx=p.steps.findIndex(s=>!s.done);
  const min=done?0:Math.max(1,g.min),d=new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  return `<div class="sc-w">${sceneHTML(p.steps.map(x=>!!x.done))}</div>
   <header class="ph-a"><div class="ph-d">${d[0].toUpperCase()+d.slice(1)}</div><h1>${done?'План выполнен':`<b>${plural(min,'минута','минуты','минут')}</b> ${!g.d?'на сегодня':min%10===1&&min%100!==11?'осталась':'осталось'}`}</h1></header>
   <section class="ph-c" aria-label="План на сегодня">${done?`<p class="ph-ok">Планов подряд: <b>${planStreak()}</b>. Завтра соберётся новый.</p>`:planSay(p)}
   <div class="ph-go">${done?'<a class="btn pri big" href="#talk">Поговорить с Claude вслух</a>':`<button class="btn pri big" data-prun="${nx}" data-primary>${g.d?'Продолжить':'Начать'}</button>${lenHTML(p)}`}</div>
   <div class="ph-st">${p.steps.map((x,i)=>{if(x.done)return'';const [t,e]=stepTitle(x);return `<button type="button" class="${i===nx?'c':''}" data-prun="${i}">${STEP_IC[x.k]}<span class="ph-t"><b>${esc(t)}</b><span>${x.k==='theory'&&UB[x.uid]?`${esc(unitLabel(UB[x.uid]))} · <span lang="en">${nbr(esc(UB[x.uid].t))}</span>`:nbr(esc(e.split('. ')[0]))}</span></span><span class="ph-m">${stepMin(x)} мин</span></button>`;}).join('')}${g.d?`<div class="d">${tl('check','k-ok')}<span class="ph-t"><b>Сделано ${g.d} из ${g.n}</b><span>${p.steps.filter(x=>x.done).map(x=>esc(stepTitle(x)[0])).join(', ')}</span></span></div>`:''}</div></section>`;}
function weekHTML(){const si=streakInfo(),g=P.m.goal==null?40:P.m.goal,a=goalToday(),t=today(),W=['вс','пн','вт','ср','чт','пт','сб'];
  const v=[];for(let i=6;i>=0;i--){const x=P.m.days[dayKey(t-i)]||{};v.push([x.a||(x.n||0)+(x.q||0),W[new Date((t-i)*DAY).getUTCDay()]]);}const q=n=>g?Math.min(1,n/g):n?1:0;
  return `<section class="v6-goal"><div class="wk-r"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/>${a?`<circle class="f ${q(a)>=1?'ok':''}" cx="50" cy="50" r="43" pathLength="1" style="stroke-dasharray:${q(a).toFixed(3)} 2"/>`:''}</svg><b>${a}</b></div>
   <div class="wk-t"><h2>${g?`из ${g} ответов сегодня`:'ответов сегодня'}</h2><p class="small muted">${si.n?`${plural(si.n,'день','дня','дней')} подряд`:'Серия начнётся сегодня'}${si.fz?`, в запасе ${plural(si.fz,'заморозка','заморозки','заморозок')}`:''}${si.saved?'. Вчера серию спасла заморозка':''}</p></div>
   <div class="wk-b" role="img" aria-label="Ответы за неделю: ${v.map(x=>x[1]+' '+x[0]).join(', ')}">${v.map((x,i)=>`<span class="${i===6?'t':''} ${q(x[0])>=1?'ok':''}"><i style="--p:${Math.round(q(x[0])*100)}%">${q(x[0])>=1?icn('check'):''}</i><small>${x[1]}</small></span>`).join('')}</div></section>`;}
function vHome(app){
  planBlocks();
  const due=dueCount(),nw=newIds(newLeft()).length,started=U.some(u=>P.us[u.id]&&P.us[u.id].on),first=!started&&!P.m.diag;
  let last=P.m.lastUnit&&UB[P.m.lastUnit];if(last&&unitStats(last).seen>=unitStats(last).total)last=U.find(u=>P.us[u.id]&&P.us[u.id].on&&unitStats(u).seen<unitStats(u).total)||last;const next=nextNewUnit(),cu=last||next,st=cu&&unitStats(cu),d=(duelRank()[0]||duelRank(1)[0]||{d:DUELS[0]}).d,bd=BLK?blDue().length:0,bn=BLK?blFresh(blNewLeft()).length:0;
  app.innerHTML=`<div class="hm plan-home">${planHomeHTML()}
   ${first?`<section class="panel dg-cta"><div><h2>Уже знаешь часть тем?</h2><p>Диагностика на 10–12 минут отметит знакомые темы, и план не будет тратить на них время.</p><div class="row"><a class="btn pri" href="#diag">Определить уровень</a><a class="btn ghost" href="${unitHash(U[0])}">Начать с Unit 1</a></div></div></section>`:''}
   <section class="hm-l"><h2>Отдельно от плана</h2><div class="rws">
    ${cu?rowHTML(unitHash(cu),'theory',`${last?'Продолжить':'Начать'} ${esc(unitLabel(cu))}`,`<span lang="en" class="en">${esc(cu.t)}</span>${st.seen?` <em>${st.seen} из ${st.total} карточек</em>`:''}`):''}
    ${next&&last&&next!==last?rowHTML(unitHash(next),'units',`Следующая тема: ${esc(unitLabel(next))}`,`<span lang="en" class="en">${esc(next.t)}</span>`):''}
    ${due+nw?rowHTML('#review','review',plural(due+nw,'карточка','карточки','карточек'),`${due} на повтор${nw?`, ${plural(nw,'новая','новые','новых')}`:''}`):''}
    ${rowHTML('#speak','speak','Поговорить по-английски',tkPend()?'Вставь отчёт о разговоре, ошибки станут карточками':bd||bn?`Разговор с Claude и блоки речи: ${[bd?bd+' на повтор':'',bn?plural(bn,'новая','новые','новых'):''].filter(Boolean).join(', ')}`:'Разговор с Claude, ситуации, медицина')}</div></section>
   <div class="hm-r">${first?'':weekHTML()}<section class="v6-tiles" aria-label="Быстрая тренировка"><button class="v6-t" id="v6Bz" type="button">${tl('blitz')}<b>Блиц 60 секунд</b></button><a class="v6-t" href="#compare-${esc(d.id)}">${tl('compare')}<b><small>Не путай!</small>${duelT(d,'\u00a0/ ')}</b></a><a class="v6-t" href="#weak">${tl('weak')}<b>Слабые места</b></a><a class="v6-t" href="#test">${tl('test')}<b>Тест</b></a><a class="v6-t" href="#tenses">${tl('tenses')}<b>Карта времён</b></a><a class="v6-t" href="#glossary">${tl('glossary')}<b>Словарь</b></a></section></div>
   ${first?`<details class="panel hw"><summary>Как заниматься</summary><ol class="how"><li><span>Каждый день открывай план. Он сам собирает повторение, новую тему и проверки.</span></li><li><span>Не угадывай, жми «Не знаю». Карточка сама вернётся.</span></li><li><span>Отвечай вслух, когда можно.</span></li></ol></details>`:''}</div>`;
  $$('[data-prun]',app).forEach(b=>b.addEventListener('click',()=>planRun(+b.dataset.prun)));
  $$('[data-len]',app).forEach(b=>b.addEventListener('click',()=>{planSetLen(+b.dataset.len);vHome(app);}));
  $('#v6Bz',app).addEventListener('click',quickBlitz);sceneWalk(app,curPlan().steps.map(x=>!!x.done));}

/* ---------- speaking: all ways to talk on one page ---------- */
function vSpeakHub(app){const p=tkPend(),bd=BLK?blDue().length:0,bn=BLK?blFresh(blNewLeft()).length:0,sq=sitPick(),al=BLK?Object.keys(BLB).length:0,mine=BLK?Object.keys(BLB).filter(blMine).length:0;
  const now=p?2:bd||bn||!sq?0:1; // the step that matters now: a report waits → talk; phrases to learn → blocks; else the scene. A closed scene is never the main step.
  app.innerHTML=`<h1>Говорить</h1><p class="lead">Фразы → сцена → разговор</p><div class="sp-way">
   ${[['#blocks','blocks','Блоки речи',`Фразы, которые выскакивают сами.${mine?` Твоих уже ${mine} из ${al}.`:''}`,bd||bn?[bd?bd+' на повтор':'',bn?plural(bn,'новая','новые','новых'):''].filter(Boolean).join(', '):'на сегодня всё','5 мин',bd||bn?'Начать · 5 мин':'Ещё раз'],
     [sq?'#situation/'+sq.id:'#situation','situation','Ситуация дня',sq?esc(sq.t)+'. Четыре реплики, потом сравнишь с образцом.':'Откроется, когда начнёшь нужные темы.','','4 мин','Начать сцену'],
     ['#talk','talk','Разговор с Claude',p?'Поговорил? Вставь отчёт, ошибки станут карточками.':'Голосом, на твоей грамматике. Ошибки станут карточками.',p?'ждёт отчёт':'','5 мин','Вставить отчёт']]
    .map(([h,ic,t,x,n,m,g],i)=>{const b=`<span class="sp-b"><b>${t}</b><span>${x}</span>${n?`<em>${n}</em>`:''}</span>`;
      return i!==now?`<a href="${h}">${tl(ic)}${b}<span class="sp-m">${m}</span></a>`
       :`<div class="now mc">${tl(ic)}${b}${i?`<span class="sp-m">${m}</span><a class="btn pri big" href="${h}" data-primary>${g}</a>`:`<span class="sp-m"></span><button class="btn pri big" id="spGo" type="button" data-primary>${g}</button>`}</div>`;}).join('')}</div>
   <h2 class="t">Ещё практика</h2><div class="rws">${rowHTML('#med','med','Медицинский английский','Приём, анамнез, назначения')}${rowHTML('#audio','audio','Аудиоповторение','Слушай фразы из своих тем и повторяй в дороге')}${rowHTML('#hear','hear','Слышу сокращения','She’s ill или she’s been ill: is или has? Десять фраз, две минуты')}</div>`;
  // blocks: straight to the first phrase, like «Начать» on #blocks. The training starts after go(), which clears a running one.
  const g=$('#spGo',app);if(g)g.addEventListener('click',()=>{if(BLK)window.addEventListener('hashchange',()=>{blStart();vBlocks($('#app'));},{once:true});location.hash='#blocks';});}

/* ---------- when the cards come back: real dates of this session ---------- */
function nextTimes(s){const t=today(),by={};for(const id of Object.keys(s.first)){const st=P.c[id];if(!st||isSusp(id))continue;const d=Math.max(1,st[0]-t);by[d]=(by[d]||0)+1;}
  const ds=Object.keys(by).map(Number).sort((a,b)=>a-b);if(!ds.length)return'';const bk=[[1,1,'завтра'],[2,4,'через 2–4 дня'],[5,10,'через 5–10 дней'],[11,30,'через 11–30 дней'],[31,9999,'позже']].map(([a,b,l])=>[l,ds.filter(d=>d>=a&&d<=b).reduce((x,d)=>x+by[d],0)]).filter(x=>x[1]),mx=Math.max(...bk.map(x=>x[1]));
  return `<div class="nt"><h3>Когда карточки вернутся</h3><div class="nt-l">${bk.map(([l,n])=>`<span><i style="--k:${(0.45+0.55*Math.sqrt(n/mx)).toFixed(2)}">${n}</i><small>${l}</small></span>`).join('')}</div><p class="small muted">В круге — сколько карточек. Чем увереннее ответ, тем позже карточка придёт, ошибки вернутся первыми.</p></div>`;}
