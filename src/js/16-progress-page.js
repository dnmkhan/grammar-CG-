/* ================= progress page ================= */
/* a new learner sees what this page will show, not a wall of zeros */
function statsEmptyHTML(){
  const ic=[
    '<svg viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.5 4.8 3.5 6v2h7v-2c2-1.2 3.5-3.4 3.5-6a7 7 0 0 0-7-7z"/><path d="M9.5 21h5"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12.3 2.5c.4 3.4-1.8 5.2-3 6.8-1.4 1.8-2 3.2-2 5a5.5 5.5 0 0 0 11 0c0-2.8-1.5-5.3-3.2-7.1-.3 1.5-1.1 2.4-2.1 2.8.6-2.4.7-4.8-.7-7.5z"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>'
  ];
  const it=[[ic[0],'Сила памяти','какая доля карточек вспомнится прямо сейчас'],[ic[1],'Точность','сколько ответов верно с первой попытки'],[ic[2],'Серия дней','сколько дней подряд ты занимаешься'],[ic[3],'Маршрут A2 → B2','какие темы освоены, начаты и впереди']];
  return `<h1 style="font-size:34px;margin-bottom:6px">Прогресс</h1><section class="panel empty-st"><div class="es-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/></svg></div><h2>Здесь появится твой прогресс</h2><p class="muted">Пройди первые карточки — и страница оживёт. Вот что ты будешь видеть:</p>
   <div class="es-grid">${it.map(([i,h,d])=>`<div class="es-i"><span class="es-b" aria-hidden="true">${i}</span><div><b>${h}</b><div class="small muted">${d}</div></div></div>`).join('')}</div>
   <div class="row" style="justify-content:center;margin-top:16px"><a class="btn pri" href="#plan">Начать план на сегодня</a><a class="btn ghost" href="#diag">Определить уровень</a></div></section>`;}
function vStats(app){
  if(!Object.keys(P.c).some(id=>CARD[id])&&!P.m.diag){app.innerHTML=statsEmptyHTML();return;}
  const t=today();const ids=Object.keys(P.c).filter(id=>CARD[id]);
  let nL=0,nY=0,nM=0,sumR=0;for(const id of ids){const iv=P.c[id][1];if(iv>=21)nM++;else if(iv>=7)nY++;else nL++;sumR+=cardR(id);}
  const totalCards=U.reduce((s,u)=>s+u.c.length,0);const newC=Math.max(0,totalCards-ids.filter(id=>!CARD[id].gen&&!CARD[id].my).length);
  const memR=ids.length?Math.round(sumR/ids.length*100):0;
  const fc=[];for(let i=0;i<7;i++){let n=0;for(const id of ids){if(isSusp(id))continue;const d=P.c[id][0];if(i===0?d<=t:d===t+i)n++;}fc.push(n);}const fmx=Math.max(5,...fc);
  let a30=0,w30=0,act=0;const cal=[];for(let i=27;i>=0;i--){const d=P.m.days[dayKey(t-i)]||{};const n=(d.n||0)+(d.q||0);cal.push(n);if(n||(d.l||0)>=10)act++;}
  for(let i=0;i<30;i++){const d=P.m.days[dayKey(t-i)]||{};a30+=d.a||0;w30+=d.w||0;}
  const acc=a30?Math.round((1-w30/a30)*100):null;const cmx=Math.max(1,...cal);
  const lv=['A2','B1','B2'].map(l=>{const us=U.filter(u=>u.lv===l&&!/^A/.test(u.id));const ms=us.filter(u=>masteryOf(u).level===2).length;const st=us.filter(u=>(P.us[u.id]&&P.us[u.id].on)||unitStats(u).seen).length;const kn=us.filter(u=>P.us[u.id]&&P.us[u.id].kn&&!(P.us[u.id].on)).length;return{l,n:us.length,ms,st,kn};});
  const secs=SECS.map(s=>{let a=0,w=0;for(const u of s.units){const e=(P.us[u.id]||{}).e||{};a+=(e.ca||0)+(e.qa||0);w+=(e.cw||0)+(e.qw||0);}return{s,a,w};}).filter(x=>x.a>=5).map(x=>({...x,acc:Math.round((1-x.w/x.a)*100)})).sort((a,b)=>a.acc-b.acc);
  const lc=leechIds();
  const gR=48,gC=2*Math.PI*gR,gFr=ids.length>=10?memR/100:0;
  const calLv=n=>!n?'lv0':n/cmx>=.75?'lv4':n/cmx>=.45?'lv3':n/cmx>=.2?'lv2':'lv1';
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">Прогресс</h1><p class="muted" style="margin:0 0 18px">Как работает твоя память и где ты сейчас на маршруте A2 → B2.</p>
  <div class="st-hero st-grid">
   <div class="panel st-gauge">
    <div class="st-g-ring">
     <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
      <defs><linearGradient id="memGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#3C62ED"/><stop offset="100%" stop-color="#16A364"/></linearGradient></defs>
      <circle cx="60" cy="60" r="${gR}" class="st-gb"/>
      <circle cx="60" cy="60" r="${gR}" class="st-gf" stroke="url(#memGrad)" stroke-dasharray="${gC.toFixed(1)}" stroke-dashoffset="${(gC*(1-gFr)).toFixed(1)}"/>
     </svg>
     <div class="st-g-val"><b>${ids.length>=10?memR+'%':'—'}</b><span>память</span></div>
    </div>
    <div class="st-g-tx">
     <div class="kick">Индекс памяти FSRS</div>
     <h2>${ids.length>=10?(memR>=85?'Отличное удержание':memR>=70?'Хороший темп':'Пора освежить карточки'):'Собираем статистику'}</h2>
     <p class="small muted">${ids.length>=10?'Средняя вероятность вспомнить изученные карточки прямо сейчас.':'Появится автоматически после 10 изученных карточек.'}</p>
    </div>
   </div>
   <div class="st-k-stack">
    <div class="panel st-k"><b>${acc==null||a30<10?'—':acc+'%'}</b><span>точность за 30 дней</span><small class="muted">цель — около ${Math.round(retention()*100)}%</small></div>
    <div class="panel st-k"><b>${streak()}</b><span>${plural(streak(),'день','дня','дней').replace(/^\d+\s/,'')} подряд</span><small class="muted">активных дней за 4 нед.: ${act}</small></div>
    <div class="panel st-k st-k-ok"><b>${nM}</b><span>выучено карточек</span><small class="muted">интервал 3 недели и больше</small></div>
   </div>
  </div>
  <div class="grid2" style="margin-top:14px">
   <div class="panel"><h3 class="st-h">Карточки</h3><div class="st-bar"><i class="m" style="flex:${nM}"></i><i class="y" style="flex:${nY}"></i><i class="l" style="flex:${nL}"></i><i class="n" style="flex:${newC}"></i></div>
    <div class="st-leg"><span><i class="m"></i>выучено ${nM}</span><span><i class="y"></i>закрепляются ${nY}</span><span><i class="l"></i>в изучении ${nL}</span><span><i class="n"></i>впереди ${newC}</span></div></div>
   <div class="panel"><h3 class="st-h">Повторения на 7 дней</h3><div class="st-fc">${fc.map((n,i)=>`<div><span class="v">${n}</span><i style="height:${Math.max(5,n/fmx*100)}%"></i><span class="d">${i===0?'<span style="font-size:10px">сегодня</span>':i===1?'завтра':['вс','пн','вт','ср','чт','пт','сб'][new Date((t+i)*864e5).getUTCDay()]}</span></div>`).join('')}</div></div></div>
  <div class="panel" style="margin-top:14px"><h3 class="st-h">Маршрут по уровням</h3>${lv.map(x=>`<div class="st-lv"><span class="tag ${x.l}">${x.l}</span><div class="st-bar sm"><i class="m" style="flex:${x.ms}"></i><i class="y" style="flex:${Math.max(0,x.st-x.ms)}"></i><i class="k" style="flex:${x.kn}"></i><i class="n" style="flex:${Math.max(0,x.n-x.st-x.kn)}"></i></div><span class="small muted">освоено ${x.ms} · начато ${x.st} · знакомо ${x.kn} из ${x.n}</span></div>`).join('')}
   <div class="st-leg"><span><i class="m"></i>освоено</span><span><i class="y"></i>в работе</span><span><i class="k"></i>знакомо по диагностике</span><span><i class="n"></i>впереди</span></div></div>
  <div class="grid2" style="margin-top:14px">
   <div class="panel"><h3 class="st-h">Точность по разделам</h3>${secs.length?secs.slice(0,8).map(x=>`<div class="st-sec"><span>${esc(x.s.ru)}</span><div class="st-bar sm"><i class="${x.acc>=90?'m':x.acc>=75?'y':'b'}" style="flex:${x.acc}"></i><i class="n" style="flex:${100-x.acc}"></i></div><b>${x.acc}%</b></div>`).join(''):'<p class="muted small">Появится, когда наберётся хотя бы по 5 ответов в разделе.</p>'}</div>
   <div class="panel"><h3 class="st-h">Активность за 4 недели</h3><div class="st-cal">${cal.map(n=>`<i class="${n?'on ':''}${calLv(n)}" title="${n}"></i>`).join('')}</div>
    <h3 class="st-h" style="margin-top:16px">Не держатся в памяти ${lc.length?`· ${lc.length}`:''}</h3>${lc.length?`<p class="small muted" style="margin:0 0 8px">Ты ошибся в них ${LEECH} раза и больше. Лучше один раз перечитать правило, чем зубрить.</p><div class="chips">${[...new Set(lc.map(id=>CARD[id].u))].slice(0,8).map(uid=>`<a class="chip" href="${unitHash(UB[uid])}">${esc(unitLabel(UB[uid]))}</a>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn" id="stLeech">Тренировать трудные</button></div>`:'<p class="muted small">Пока таких нет.</p>'}</div></div>
  <p class="small muted" style="margin-top:16px">Интервалы считает алгоритм FSRS — тот же, что в Anki. Целевую долю вспоминаний можно поменять в Настройках.</p>`;
  const lb=$('#stLeech');if(lb)lb.addEventListener('click',()=>{startReview('hard',lc.slice(0,30));});
}


/* recent mistakes («Мои ошибки») */
function mxAdd(cid){if(!CARD[cid])return;const t=today();P.m.mx=[[cid,t],...(P.m.mx||[]).filter(x=>x[0]!==cid)].slice(0,80);}
function mxDel(cid){if(P.m.mx)P.m.mx=P.m.mx.filter(x=>x[0]!==cid);}
function mxIds(days=14){const t=today();return(P.m.mx||[]).filter(x=>CARD[x[0]]&&t-x[1]<=days&&!isSusp(x[0])).map(x=>x[0]);}
