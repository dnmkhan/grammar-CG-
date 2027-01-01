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
function goalCheck(){const g=P.m.goal==null?40:P.m.goal;if(!g)return;const t=today();if(P.m.goalDay===t)return;if(goalToday()>=g){P.m.goalDay=t;touchMeta();goalMsg='Дневная цель выполнена: '+g+' ответов!';setTimeout(goalSay,300);}}
/* in the middle of a task it waits: the message must not cover the next sentence (47-shell.js calls it when the task is over) */
let goalMsg='';const goalSay=()=>{if(goalMsg&&!document.body.classList.contains('focus')){toast(goalMsg,3500);goalMsg='';}};
function prefsGoalHTML(){const g=P.m.goal==null?40:P.m.goal;return `<div class="field"><label>Сколько ответов в день</label><div class="seg">${GOALS.map(n=>`<button class="chip ${g===n?'on':''}" data-goal="${n}">${n||'без цели'}</button>`).join('')}</div></div>`;}
function prefsV6HTML(){return `
  <div class="field"><label class="tgl"><input type="checkbox" id="pBlind" ${P.m.blind!==false?'checked':''}> Скрывать тему карточки до ответа в повторении</label><span class="small muted">Когда тема видна, мозг заранее знает правило. Без подсказки учишься сам узнавать, какая конструкция нужна, — так запоминается прочнее.</span></div>
  <div class="field"><label class="tgl"><input type="checkbox" id="pTw" ${P.m.tw!==false?'checked':''}> Новые предложения при повторении</label><span class="small muted">Карточка возвращается с другим примером на то же правило. Так запоминается правило, а не готовая фраза.</span></div>
  <div class="field"><label class="tgl"><input type="checkbox" id="pSlow" ${P.m.slow!==false?'checked':''}> Учитывать время ответа</label><span class="small muted">Верный, но долгий ответ отмечается как «было трудно» — карточка вернётся чуть раньше. Оценку всегда можно поменять.</span></div>`;}
function prefsDictHTML(){return `<div class="field"><label class="tgl"><input type="checkbox" id="pGl" ${P.m.glTap!==false?'checked':''}> Перевод слов прямо на экране</label><span class="small muted">Удерживай любое слово, даже на кнопке. В английских примерах хватает одного нажатия, на компьютере — двойного щелчка.</span></div>`;}
function prefsV6Bind(app){$$('[data-goal]',app).forEach(b=>b.addEventListener('click',()=>{P.m.goal=+b.dataset.goal;touchMeta();vPrefs(app);}));
  const ch=(id,k)=>{const el=$('#'+id,app);if(el)el.addEventListener('change',()=>{P.m[k]=el.checked;touchMeta();});};ch('pBlind','blind');ch('pSlow','slow');ch('pTw','tw');ch('pGl','glTap');{const g=$('#pGl',app);if(g)g.addEventListener('change',dxSync);}}

