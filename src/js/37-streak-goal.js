/* ===== streak with freezes + daily goal ===== */
function streakInfo(){const on=x=>!!x&&((x.n||0)+(x.q||0)>0||(x.l||0)>=10);const act=d=>on(P.m.days[dayKey(d)]);const t=today();
  const ks=Object.keys(P.m.days).filter(k=>on(P.m.days[k])).sort();
  if(!ks.length)return{n:0,fz:0,saved:0};
  let d=Math.floor(Date.parse(ks[0])/DAY),n=0,fz=0,saved=0,last=-1;
  for(;d<t;d++){if(act(d)){n++;if(n%7===0)fz=Math.min(2,fz+1);}else if(n>0&&fz>0){fz--;last=d;}else n=0;}
  if(act(t))n++;
  {const sk=P.m.sk;if(n&&Array.isArray(sk)&&sk[1]>=t-1&&sk[1]<=t&&sk[1]-sk[0]+1>n)n=sk[1]-sk[0]+1;}
  return{n,fz,saved:last===t-1?1:0};}
const GOALS=[0,20,40,60,100];
function goalToday(){const x=P.m.days[dayKey(today())];return x?(x.a||0):0;}
function goalCheck(){const g=P.m.goal==null?40:P.m.goal;if(!g)return;const t=today();if(P.m.goalDay===t)return;if(goalToday()>=g){P.m.goalDay=t;touchMeta();setTimeout(()=>toast('🎯 Дневная цель выполнена: '+g+' ответов!'),300);}}
function weekBubblesHTML(){
  const t=today(),dn=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
  const on=x=>!!x&&((x.n||0)+(x.q||0)>0||(x.l||0)>=10);
  const chk='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let out='<div class="wk-row" aria-label="Активность за 7 дней">';
  for(let i=6;i>=0;i--){const d=t-i,act=on(P.m.days[dayKey(d)]),lab=dn[new Date(d*DAY).getUTCDay()];
    out+=`<div class="wk-d${act?' on':''}${i===0?' now':''}"><i>${act?chk:''}</i><small>${lab}</small></div>`;}
  return out+'</div>';
}
function homeV6HTML(){
  const si=streakInfo(),g=P.m.goal==null?40:P.m.goal,a=goalToday(),dq=glDue().length;
  const d=DUELS[today()%DUELS.length],pct=g?Math.min(100,Math.round(a/g*100)):0;
  const due=dueCount(),nw=newIds(newLeft()).length,tot=due+nw;
  const last=P.m.lastUnit&&UB[P.m.lastUnit],next=nextNewUnit(),goU=last||next||U[0];
  const ust=unitStats(goU),uPct=ust.total?Math.round(ust.seen/ust.total*100):0;
  const sitP=typeof sitPick==='function'?sitPick():null;
  const icFlame='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.3 2.5c.4 3.4-1.8 5.2-3 6.8-1.4 1.8-2 3.2-2 5a5.5 5.5 0 0 0 11 0c0-2.8-1.5-5.3-3.2-7.1-.3 1.5-1.1 2.4-2.1 2.8.6-2.4.7-4.8-.7-7.5z" fill="currentColor"/></svg>';
  const icRev='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>';
  const icMed='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const icEcg='<svg class="bmed-ecg" viewBox="0 0 180 54" aria-hidden="true" preserveAspectRatio="none"><path d="M0 32h34l9-18 11 32 10-40 10 35 7-9h28l8-11 7 19 8-28 7 20h41" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const icSit='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4V6z"/></svg>';
  const icDuel='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>';
  const icGrid='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></svg>';
  const icBolt='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12z"/></svg>';
  const icWord='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h4"/></svg>';
  return `<div class="v6-row bento-wrap">
   <div class="bento-top">
    <div class="panel v6-goal">
     <div class="vg-top">
      <div class="vg-sk"><span class="vg-fl" aria-hidden="true">${icFlame}</span><div><b>${si.n}</b><span>${si.n?plural(si.n,'день','дня','дней').replace(/^\d+\s/,''):'дней'} подряд</span></div></div>
      ${si.fz?`<span class="vg-fz" title="Заморозка спасёт серию при одном пропуске">❄ ${si.fz}</span>`:`<span class="vg-fz off" title="За каждые 7 дней подряд даётся заморозка">❄ 7д</span>`}
     </div>
     ${weekBubblesHTML()}
     <div class="vg-goal">
      <div class="vg-gl"><b>${g?`${Math.min(a,g)} / ${g}`:a} ответов сегодня</b><span>${g?pct+'%':''}</span></div>
      ${g?`<div class="vg-bar"><i style="width:${pct}%"></i></div>`:''}
      ${si.saved?'<div class="xs muted">Вчера серию спасла заморозка</div>':''}
     </div>
    </div>
    <div class="bento-col">
     <div class="panel bento-focus">
      <a class="bf-unit" href="${unitHash(goU)}">
       <div class="bf-u-in">
        <span class="kick">${last?'Продолжить тему':'Следующая тема'}</span>
        <b>${esc(unitLabel(goU))} · ${esc(goU.t)}</b>
        <span class="small muted">${esc(goU.r)}</span>
        <div class="bar bf-bar"><i class="m" style="width:${uPct}%"></i></div>
       </div>
       <span class="bf-go" aria-hidden="true">→</span>
      </a>
      <a class="bf-due" href="#review">
       <span class="bf-ic" aria-hidden="true">${icRev}</span>
       <span class="bf-dt"><b>${tot?plural(tot,'карточка к повтору','карточки к повтору','карточек к повтору'):'Повторение на сегодня готово'}</b><small>${tot?`${due?due+' повтор':'новые'} · ≈ ${Math.max(1,Math.round(tot*0.35))} мин`:'Открыть тренировку'}</small></span>
       <span class="bf-ar" aria-hidden="true">→</span>
      </a>
     </div>
     <div class="bento-duo">
      <a class="bento-med" href="#med">${icEcg}<span class="bd-ic" aria-hidden="true">${icMed}</span><b>Медицина</b><span>Анамнез и клиника</span></a>
      <a class="bento-sit" href="${sitP?'#situation/'+esc(sitP.id):'#situation'}"><span class="bd-ic" aria-hidden="true">${icSit}</span><b>Ситуация дня</b><span>${sitP?esc(sitP.t):'Живые диалоги'}</span></a>
     </div>
    </div>
   </div>
   <div class="bento-sub-h"><span>Тренировки и справочник</span></div>
   <div class="v6-tiles">
    <a class="v6-t" href="#compare-${esc(d.id)}"><span class="v6-i">${icDuel}</span><b>Не путай!</b><span>${esc(duelHeads(d).join(' · '))}</span></a>
    <a class="v6-t" href="#tenses"><span class="v6-i">${icGrid}</span><b>Карта времён</b><span>12 времён на схеме</span></a>
    <button class="v6-t" id="v6Bz" type="button"><span class="v6-i">${icBolt}</span><b>Блиц 60 с</b><span>${P.m.bz?'рекорд '+P.m.bz:'на скорость'}</span></button>
    <a class="v6-t" href="#glossary"><span class="v6-i">${icWord}</span><b>Мой словарь</b><span>${glList().length?plural(glList().length,'слово','слова','слов')+(dq?' · '+dq+' к повтору':''):'нажми на слово'}</span></a>
   </div>
  </div>`;
}
function homeV6Bind(app){const b=$('#v6Bz',app);if(b)b.addEventListener('click',quickBlitz);}
function prefsV6HTML(){const g=P.m.goal==null?40:P.m.goal;return `<div class="field"><label>Дневная цель</label><div class="seg">${GOALS.map(n=>`<button class="chip ${g===n?'on':''}" data-goal="${n}">${n?n+' ответов':'без цели'}</button>`).join('')}</div></div>
  <div class="field"><label><input type="checkbox" id="pBlind" ${P.m.blind!==false?'checked':''}> Скрывать тему карточки до ответа в повторении</label><span class="small muted">Когда тема видна, мозг заранее знает правило. Без подсказки учишься сам узнавать, какая конструкция нужна, — так запоминается прочнее.</span></div>
  <div class="field"><label><input type="checkbox" id="pSlow" ${P.m.slow!==false?'checked':''}> Учитывать время ответа</label><span class="small muted">Верный, но долгий ответ отмечается как «было трудно» — карточка вернётся чуть раньше. Оценку всегда можно поменять.</span></div>
  <div class="field"><label><input type="checkbox" id="pGl" ${P.m.glTap!==false?'checked':''}> Нажатие на слово в примере — добавить в словарь</label></div>`;}
function prefsV6Bind(app){$$('[data-goal]',app).forEach(b=>b.addEventListener('click',()=>{P.m.goal=+b.dataset.goal;touchMeta();vPrefs(app);}));
  const ch=(id,k)=>{const el=$('#'+id,app);if(el)el.addEventListener('change',()=>{P.m[k]=el.checked;touchMeta();});};ch('pBlind','blind');ch('pSlow','slow');ch('pGl','glTap');}

