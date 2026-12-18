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
function homeV6HTML(){
  const si=streakInfo(),g=P.m.goal==null?40:P.m.goal,a=goalToday(),dq=glDue().length;
  const d=DUELS[today()%DUELS.length],R=22,C=2*Math.PI*R,fr=g?Math.min(1,a/g):0;
  return `<div class="v6-row">
   <div class="panel v6-goal">${g?`<svg viewBox="0 0 56 56" class="ring" aria-hidden="true"><circle cx="28" cy="28" r="${R}" class="rb"/>${fr>0?`<circle cx="28" cy="28" r="${R}" class="rf" stroke-dasharray="${(C*fr).toFixed(1)} ${C.toFixed(1)}"/>`:''}</svg>`:''}<div><b>${g?`${Math.min(a,g)} / ${g}`:a} ответов сегодня</b><div class="small muted">${si.n?`🔥 Серия: ${plural(si.n,'день','дня','дней')}`:'Начни серию сегодня'}${si.fz?` · ❄ ${plural(si.fz,'заморозка','заморозки','заморозок')}`:''}${si.saved?' · вчера серию спасла заморозка':''}</div><div class="xs muted">Каждые 7 дней подряд — заморозка: пропущенный день не обнулит серию.</div></div></div>
   <div class="v6-tiles">
    <a class="v6-t" href="#compare-${esc(d.id)}"><span class="v6-i">⇄</span><b>Не путай!</b><span>${esc(duelHeads(d).join(' · '))}</span></a>
    <a class="v6-t" href="#tenses"><span class="v6-i">▦</span><b>Карта времён</b><span>12 времён на одной схеме</span></a>
    <button class="v6-t" id="v6Bz" type="button"><span class="v6-i">⚡</span><b>Блиц 60 с</b><span>${P.m.bz?'рекорд '+P.m.bz:'на скорость'}</span></button>
    <a class="v6-t" href="#glossary"><span class="v6-i">Aa</span><b>Мой словарь</b><span>${glList().length?plural(glList().length,'слово','слова','слов')+(dq?' · '+dq+' к повтору':''):'нажми на слово в примере'}</span></a>
   </div></div>`;}
function homeV6Bind(app){const b=$('#v6Bz',app);if(b)b.addEventListener('click',quickBlitz);}
function prefsV6HTML(){const g=P.m.goal==null?40:P.m.goal;return `<div class="field"><label>Дневная цель</label><div class="seg">${GOALS.map(n=>`<button class="chip ${g===n?'on':''}" data-goal="${n}">${n?n+' ответов':'без цели'}</button>`).join('')}</div></div>
  <div class="field"><label><input type="checkbox" id="pBlind" ${P.m.blind!==false?'checked':''}> Скрывать тему карточки до ответа в повторении</label><span class="small muted">Когда тема видна, мозг заранее знает правило. Без подсказки учишься сам узнавать, какая конструкция нужна, — так запоминается прочнее.</span></div>
  <div class="field"><label><input type="checkbox" id="pTw" ${P.m.tw!==false?'checked':''}> Новые предложения при повторении</label><span class="small muted">Карточка возвращается с другим примером на то же правило. Так запоминается правило, а не готовая фраза.</span></div>
  <div class="field"><label><input type="checkbox" id="pSlow" ${P.m.slow!==false?'checked':''}> Учитывать время ответа</label><span class="small muted">Верный, но долгий ответ отмечается как «было трудно» — карточка вернётся чуть раньше. Оценку всегда можно поменять.</span></div>
  <div class="field"><label><input type="checkbox" id="pGl" ${P.m.glTap!==false?'checked':''}> Нажатие на слово в примере — добавить в словарь</label></div>`;}
function prefsV6Bind(app){$$('[data-goal]',app).forEach(b=>b.addEventListener('click',()=>{P.m.goal=+b.dataset.goal;touchMeta();vPrefs(app);}));
  const ch=(id,k)=>{const el=$('#'+id,app);if(el)el.addEventListener('change',()=>{P.m[k]=el.checked;touchMeta();});};ch('pBlind','blind');ch('pSlow','slow');ch('pTw','tw');ch('pGl','glTap');}

