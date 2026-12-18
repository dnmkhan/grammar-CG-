/* ================= progress page ================= */
/* a new learner sees what this page will show, not a wall of zeros */
function statsEmptyHTML(){const it=[['🧠','Сила памяти','какая доля карточек вспомнится прямо сейчас'],['🎯','Точность','сколько ответов верно с первой попытки'],['🔥','Серия дней','сколько дней подряд ты занимаешься'],['🗺','Маршрут A2 → B2','какие темы освоены, начаты и впереди']];
  return `<h1 style="font-size:34px;margin-bottom:6px">Прогресс</h1><section class="panel empty-st"><div class="es-ic" aria-hidden="true">📈</div><h2>Здесь появится твой прогресс</h2><p class="muted">Пройди первые карточки — и страница оживёт. Вот что ты будешь видеть:</p>
   <div class="es-grid">${it.map(([i,h,d])=>`<div class="es-i"><span aria-hidden="true">${i}</span><div><b>${h}</b><div class="small muted">${d}</div></div></div>`).join('')}</div>
   <div class="row" style="justify-content:center;margin-top:14px"><a class="btn pri" href="#plan">Начать план на сегодня</a><a class="btn ghost" href="#diag">Определить уровень</a></div></section>`;}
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
  const lv=['A2','B1','B2'].map(l=>{const us=U.filter(u=>u.lv===l&&!/^A/.test(u.id));const ms=us.filter(u=>masteryOf(u).level===2).length,co=us.filter(u=>masteryOf(u).level===1).length;const st=us.filter(u=>(P.us[u.id]&&P.us[u.id].on)||unitStats(u).seen).length;const kn=us.filter(u=>P.us[u.id]&&P.us[u.id].kn&&!(P.us[u.id].on)).length;return{l,n:us.length,ms,co,st:Math.max(st,ms+co),kn};});
  const secs=SECS.map(s=>{let a=0,w=0;for(const u of s.units){const e=(P.us[u.id]||{}).e||{};a+=(e.ca||0)+(e.qa||0);w+=(e.cw||0)+(e.qw||0);}return{s,a,w};}).filter(x=>x.a>=5).map(x=>({...x,acc:Math.round((1-x.w/x.a)*100)})).sort((a,b)=>a.acc-b.acc);
  const lc=leechIds();
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">Прогресс</h1><p class="muted" style="margin:0 0 16px">Как работает твоя память и где ты сейчас на маршруте A2 → B2.</p>
  <div class="st-grid">
   <div class="panel st-k"><b>${ids.length>=10?memR+'%':'—'}</b><span>сила памяти сейчас</span><small class="muted">${ids.length>=10?'средняя вероятность вспомнить изученные карточки':'появится после 10 изученных карточек'}</small></div>
   <div class="panel st-k"><b>${acc==null||a30<10?'—':acc+'%'}</b><span>точность за 30 дней</span><small class="muted">цель — около ${Math.round(retention()*100)}%</small></div>
   <div class="panel st-k"><b>${streak()}</b><span>${plural(streak(),'день','дня','дней').replace(/^\d+\s/,'')} подряд</span><small class="muted">активных дней за 4 недели: ${act}</small></div>
   <div class="panel st-k"><b>${nM}</b><span>выучено карточек</span><small class="muted">интервал 3 недели и больше</small></div></div>
  <div class="grid2" style="margin-top:14px">
   <div class="panel"><h3 class="st-h">Карточки</h3><div class="st-bar"><i class="m" style="flex:${nM}"></i><i class="y" style="flex:${nY}"></i><i class="l" style="flex:${nL}"></i><i class="n" style="flex:${newC}"></i></div>
    <div class="st-leg"><span><i class="m"></i>выучено ${nM}</span><span><i class="y"></i>закрепляются ${nY}</span><span><i class="l"></i>в изучении ${nL}</span><span><i class="n"></i>впереди ${newC}</span></div></div>
   <div class="panel"><h3 class="st-h">Повторения на 7 дней</h3><div class="st-fc">${fc.map((n,i)=>`<div><span class="v">${n}</span><i style="height:${Math.max(3,n/fmx*100)}%"></i><span class="d">${i===0?'<span style="font-size:10px">сегодня</span>':i===1?'завтра':['вс','пн','вт','ср','чт','пт','сб'][new Date((t+i)*864e5).getUTCDay()]}</span></div>`).join('')}</div></div></div>
  <div class="panel" style="margin-top:14px"><h3 class="st-h">Маршрут по уровням</h3>${lv.map(x=>`<div class="st-lv"><b>${x.l}</b><div class="st-bar sm"><i class="m" style="flex:${x.ms}"></i><i class="y" style="flex:${x.co}"></i><i class="l" style="flex:${x.st-x.ms-x.co}"></i><i class="k" style="flex:${x.kn}"></i><i class="n" style="flex:${Math.max(0,x.n-x.st-x.kn)}"></i></div><span class="small muted">освоено ${x.ms} · закреплено ${x.co} · начато ${x.st} · знакомо ${x.kn} из ${x.n}</span></div>`).join('')}
   <div class="st-leg"><span><i class="m"></i>освоено</span><span><i class="y"></i>закреплено</span><span><i class="l"></i>в работе</span><span><i class="k"></i>знакомо по диагностике</span><span><i class="n"></i>впереди</span></div></div>
  ${msNextHTML()}
  <div class="grid2" style="margin-top:14px">
   <div class="panel"><h3 class="st-h">Точность по разделам</h3>${secs.length?secs.slice(0,8).map(x=>`<div class="st-sec"><span>${esc(x.s.ru)}</span><div class="st-bar sm"><i class="${x.acc>=90?'m':x.acc>=75?'y':'b'}" style="flex:${x.acc}"></i><i class="n" style="flex:${100-x.acc}"></i></div><b>${x.acc}%</b></div>`).join(''):'<p class="muted small">Появится, когда наберётся хотя бы по 5 ответов в разделе.</p>'}</div>
   <div class="panel"><h3 class="st-h">Активность за 4 недели</h3><div class="st-cal">${cal.map(n=>`<i style="opacity:${n?0.25+0.75*n/cmx:1}" class="${n?'on':''}" title="${n}"></i>`).join('')}</div>
    <h3 class="st-h" style="margin-top:16px">Не держатся в памяти ${lc.length?`· ${lc.length}`:''}</h3>${lc.length?`<p class="small muted" style="margin:0 0 8px">Ты ошибся в них ${LEECH} раза и больше. Лучше один раз перечитать правило, чем зубрить.</p><div class="chips">${[...new Set(lc.map(id=>CARD[id].u))].slice(0,8).map(uid=>`<a class="chip" href="${unitHash(UB[uid])}">${esc(unitLabel(UB[uid]))}</a>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn" id="stLeech">Тренировать трудные</button></div>`:'<p class="muted small">Пока таких нет.</p>'}</div></div>
  <p class="small muted" style="margin-top:16px">Интервалы считает алгоритм FSRS — тот же, что в Anki. Целевую долю вспоминаний можно поменять в Настройках.</p>`;
  const lb=$('#stLeech');if(lb)lb.addEventListener('click',()=>{startReview('hard',lc.slice(0,30));});
}


/* recent mistakes («Мои ошибки») */
function mxAdd(cid){cid=parentOf(cid);if(!CARD[cid])return;const t=today();P.m.mx=[[cid,t],...(P.m.mx||[]).filter(x=>x[0]!==cid)].slice(0,80);}
function mxDel(cid){if(P.m.mx)P.m.mx=P.m.mx.filter(x=>x[0]!==cid);}
function mxIds(days=14){const t=today();return(P.m.mx||[]).filter(x=>CARD[x[0]]&&t-x[1]<=days&&!isSusp(x[0])).map(x=>x[0]);}
