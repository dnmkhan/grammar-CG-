/* ================= v6: «Не путай!», карта времён, блиц, словарь, палитра, отмена, заморозка серии ================= */
const DUELS=EXTRA.duels,TENSES=EXTRA.tenses,DUB={};DUELS.forEach(d=>{DUB[d.id]=d;});
const TROWS=['Прошедшее','Настоящее','Будущее'],TROWE=['Past','Present','Future'],TCOLS=['Simple','Continuous','Perfect','Perfect Continuous'],TCOLR=['факт','процесс','результат','длительность'];
const fillGap=(q,a)=>q.replace('___',a==='—'?'':a).replace(/\s{2,}/g,' ').replace(/\s+([.,!?])/g,'$1').replace(/\s+'(?=[a-z])/g,"'").trim();
const duelHeads=d=>d.cols.map(c=>c.h);
function regExtra(){
  for(const d of DUELS){d.cards=d.it.map(([q,o,k,x],i)=>{const id='d:'+d.id+'.'+i;const c={id,u:d.units[0],y:'c',gen:1,duel:d.id,lbl:'Не путай · выбери форму',f:q,o,k,x,full:fillGap(q,o[k])};CARD[id]=c;return c;});}
  TENSES.forEach((t,ti)=>{t.i=ti;});
  TENSES.forEach(t=>{t.cards=t.g.map((g,gi)=>{
    const near=shuffle(TENSES.filter(x=>x!==t&&(x.r===t.r||x.c===t.c))).slice(0,2),far=shuffle(TENSES.filter(x=>x!==t&&x.r!==t.r&&x.c!==t.c)).slice(0,1);
    const opts=shuffle([t,...near,...far]);const id='tn:'+t.i+'.'+gi;
    const c={id,u:t.units[0],y:'c',gen:1,duel:'tenses',lbl:'Какое это время?',f:g,o:opts.map(x=>x.n),k:opts.indexOf(t),x:`**${t.n}** (${t.f}) — ${t.ru.charAt(0).toLowerCase()+t.ru.slice(1)}. Сигналы: ${t.sw}.`,full:plain(g)};CARD[id]=c;return c;});});
}
const duelsOf=uid=>DUELS.filter(d=>d.units.includes(String(uid)));
/* mistakes of the last week in the units of a pair: the pair that is really mixed up comes first (P.m.mx = cards answered wrong, with the day) */
function duelErrs(d){const t=today();return(P.m.mx||[]).filter(x=>x&&x[1]>=t-7&&CARD[x[0]]&&d.units.includes(String(CARD[x[0]].u))).length;}
/* after a session: one pair for the units where the mistakes were, unless it was trained in the last three days */
function duelAfterHTML(units){const t=today(),n={};units.forEach(u=>{n[u]=(n[u]||0)+1;});
  const x=DUELS.map(d=>({d,k:d.units.reduce((s,u)=>s+(n[u]||0),0),r:duelRec(d.id)})).filter(x=>x.k&&duelStarted(x.d)>=2&&(!x.r||x.r.d<t-2)).sort((a,b)=>b.k-a.k||duelErrs(b.d)-duelErrs(a.d))[0];
  return x?`<p class="small" style="margin:14px 0 0">Похоже, путаются: <a href="#compare-${esc(x.d.id)}">${esc(duelHeads(x.d).join(' / '))}</a></p>`:'';}
function duelMixHTML(uid){const ds=duelsOf(uid);if(!ds.length)return '';
  return `<div class="mixbox"><b>Не путай с похожими темами</b><div class="small muted">Сравни с похожей конструкцией и потренируйся выбирать — это самая частая ошибка.</div><div class="chips" style="justify-content:center;margin-top:8px">${ds.map(d=>`<a class="chip" href="#compare-${esc(d.id)}">${esc(duelHeads(d).join(' · '))}</a>`).join('')}</div></div>`;}
function duelItems(d,n=12){const own=shuffle(d.cards.map(c=>c.id));const us=d.units.map(id=>UB[id]).filter(Boolean);const more=quizItems(us,Math.max(0,n-own.length),false,true).filter(id=>!own.includes(id));return shuffle(own.concat(more)).slice(0,n);}
function duelRec(id){return (P.m.du||{})[id]||null;}
function duelStarted(d){return d.units.filter(id=>P.us[id]&&P.us[id].on).length;}
function planDuel(){const t=today();if((P.m.duLast||0)>=t-1)return null;const c=DUELS.filter(d=>duelStarted(d)>=2).map(d=>({d,r:duelRec(d.id),e:duelErrs(d)})).filter(x=>!x.r||(x.r.d<t-6)||((x.r.l<80||x.e>=2)&&x.r.d<t-2));
  c.sort((a,b)=>(b.e>=2?b.e:0)-(a.e>=2?a.e:0)||(a.r?a.r.l:-1)-(b.r?b.r.l:-1)||(a.r?a.r.d:0)-(b.r?b.r.d:0));return c[0]?c[0].d:null;}
function duelDone(q,pct){if(!q.duel)return;if(q.duel==='tenses'){P.m.tnBest=Math.max(P.m.tnBest||0,pct);touchMeta();return;}
  P.m.duLast=today();const du=P.m.du||(P.m.du={});const r=du[q.duel]||{};r.b=Math.max(r.b||0,pct);r.l=pct;r.d=today();r.n=(r.n||0)+1;du[q.duel]=r;touchMeta();}
function quizBack(app,label,back){app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endQ">← ${esc(label)}</button></div><div id="quizBox"></div>`;$('#endQ').addEventListener('click',()=>{QZ=null;back();});renderQuiz($('#quizBox'));}
const DF={lv:'all'};
function vCompare(app){
  if(QZ&&QZ.duel&&QZ.duel!=='tenses'){const d=DUB[QZ.duel];quizBack(app,'К паре «'+(d?duelHeads(d).join(' · '):'')+'»',()=>vCompare(app));return;}
  if(BZ&&BZ.from==='duel'){renderBlitz($('#app'));return;}
  const d=VIEW.duel&&DUB[VIEW.duel];if(d)return duelPage(app,d);
  const t=today();
  const list=DUELS.filter(x=>DF.lv==='all'||(DF.lv==='mine'?duelStarted(x)>0:x.lv===DF.lv));
  const rec=DUELS.filter(x=>duelStarted(x)>0).map(x=>({x,r:duelRec(x.id)})).filter(o=>!o.r||o.r.l<80||o.r.d<t-13).sort((a,b)=>(a.r?a.r.l:-1)-(b.r?b.r.l:-1)).slice(0,3);
  const chip=(v,l)=>`<button class="chip ${DF.lv===v?'on':''}" data-df="${v}">${l}</button>`;
  app.innerHTML=`<h1>Не путай!</h1>
  <p class="muted" style="margin:0 0 14px">${DUELS.length} пар конструкций, которые русскоговорящие путают чаще всего. В каждой — короткое сравнение, ловушка и задания вперемешку. Тема задания скрыта до ответа: учишься не применять правило, а <b>выбирать</b> нужное.</p>
  ${rec.length?`<div class="panel du-rec"><div class="kick">Рекомендуем сейчас</div><div class="du-rl">${rec.map(o=>`<a class="du-ri" href="#compare-${esc(o.x.id)}"><b>${esc(duelHeads(o.x).join(' · '))}</b><span class="small muted">${o.r?'последний результат '+o.r.l+'%':'ещё не пробовал — темы уже начаты'}</span></a>`).join('')}</div></div>`:''}
  <div class="filters">${chip('all','Все')}${chip('A2','A2')}${chip('B1','B1')}${chip('mine','Мои темы')}</div>
  <div class="du-grid">${list.map(x=>{const r=duelRec(x.id);const st=duelStarted(x);return `<a class="du-card" href="#compare-${esc(x.id)}"><div class="du-vs">${duelHeads(x).map((h,i)=>`${i?'<i>vs</i>':''}<span class="du-p p${i}">${esc(h)}</span>`).join('')}</div><div class="du-q">${esc(x.q)}</div><div class="du-ft"><span class="tag ${esc(x.lv)}">${esc(x.lv)}</span><span class="small muted">Юниты ${x.units.join(', ')}</span>${r?`<span class="du-sc ${r.b>=90?'ok':r.b>=70?'mid':'bad'}">${r.b}%</span>`:st?'<span class="du-sc new">начато</span>':''}</div></a>`;}).join('')||'<p class="muted">В этом фильтре пока пусто — начни любой юнит.</p>'}</div>`;
  $$('[data-df]',app).forEach(b=>b.addEventListener('click',()=>{DF.lv=b.dataset.df;vCompare(app);}));
}
function duelPage(app,d){
  const r=duelRec(d.id);const us=d.units.map(id=>UB[id]).filter(Boolean);
  const dg=DIAGS[d.diag]&&d.diag!=='aspects'?diagHTML(d.diag):'';
  app.innerHTML=`<div class="row" style="margin-bottom:10px"><a class="btn ghost" href="#compare">← Все пары</a></div>
  <div class="du-head"><div class="kick">Не путай · ${esc(d.lv)}</div><h1>${duelHeads(d).map((h,i)=>`${i?'<i>vs</i> ':''}${esc(h)}`).join(' ')}</h1><p class="muted">${esc(d.q)}</p></div>
  <div class="box du-trap"><b>Ловушка для русскоговорящих</b><div>${esc(d.trap)}</div></div>
  <div class="du-cols n${d.cols.length}">${d.cols.map((c,i)=>`<div class="du-col p${i}"><h3>${esc(c.h)}</h3><div class="du-f">${esc(c.f)}</div><ul>${c.p.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><div class="du-ex">${exRow(c.e[0],c.e[1])}</div></div>`).join('')}</div>
  ${dg?`<div class="panel du-dg">${dg}</div>`:''}
  <div class="panel du-act"><div><b>Проверь себя</b><div class="small muted">12 заданий вперемешку: 6 на выбор между формами и 6 из карточек этих юнитов. ${r?`Лучший результат: <b>${r.b}%</b>, последний: ${r.l}%.`:''}</div></div>
   <div class="row"><button class="btn pri" id="duGo">Начать · 12 заданий</button><button class="btn" id="duBz">Блиц 60 секунд</button></div></div>
  <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px"><span class="small muted">Юниты:</span>${us.map(u=>`<a class="chip" href="${unitHash(u)}">${esc(unitLabel(u))} · ${esc(u.t.replace(/\s*\(.*$/,''))}</a>`).join('')}</div>`;
  $('#duGo').addEventListener('click',()=>{QZ={items:duelItems(d),i:0,phase:'q',log:[],duel:d.id,blind:1,title:'Не путай: '+duelHeads(d).join(' · ')};vCompare(app);window.scrollTo(0,0);});
  $('#duBz').addEventListener('click',()=>startBlitz(us,{from:'duel',extra:d.cards.map(c=>c.id),title:duelHeads(d).join(' · '),back:()=>{BZ=null;vCompare($('#app'));}}));
}
