/* ================= mastery: учу → закреплено → освоено =================
   Old rule (two days without a single mistake) measured luck: at 88% correct answers nobody ever passed it, and it
   never asked again later. New rule separates «can do it now» from «still can weeks later»:
   1) закреплено — at least 90% over the latest answers (weight ≥ 10) given on 2+ different days;
   2) освоено    — a delayed check (2 weeks later: 8 tasks, other sentences, hidden topic) with at most 1 mistake.
      Then it is checked again after 5 weeks, 3 and 6 months. A failed check gives the topic back for practice.
   Evidence: only the first try of a card in a session; typed / built answers weigh 1, choice 0.5 (one can guess),
   self-graded questions 0, free speech «Скажи своё» 2. One day gives at most 10, so cramming cannot replace days.
   P.us[unit].md = [[day, weight, correct weight]]   evidence log (last 14 days with answers)
   P.us[unit].mc = {c:1 consolidated, n: checks passed in a row, d: day of the next check, l: day of the last one,
                  r:1 the last check was «almost»: stays consolidated until the next one} */
const MS={W:10,ACC:0.9,KEEP:0.8,CAP:10,DAY:2.5,N:8,GAP:[14,35,90,180],RETRY:7};
const msWeight=c=>!c||c.y==='q'?0:c.y==='c'?0.5:1;
const msR2=x=>Math.round(x*100)/100;
/* progress saved before this rule: the session log has no card types, so an answer counts 0.6 */
function msLog(us){if(Array.isArray(us.md))return us.md;return(Array.isArray(us.sd)?us.sd:[]).map(([d,a,w])=>[d,msR2(a*0.6),msR2(Math.max(0,a-w)*0.6)]);}
function msEvidence(us){let w=0,ok=0,days=0;const L=msLog(us);
  for(let i=L.length-1;i>=0&&!(w>=MS.W&&days>=2);i--){const [,a,b]=L[i];if(!(a>0))continue;const k=Math.min(1,MS.CAP/a);w+=a*k;ok+=b*k;if(a>=MS.DAY)days++;}
  return{w,days,acc:w?ok/w:0};}
function masteryOf(u){
  const us=P.us[u.id]||{},t=today(),e=msEvidence(us),mc=us.mc||{},L=msLog(us),sd=Array.isArray(us.sd)?us.sd:[];
  const strong=e.w>=MS.W&&e.days>=2&&e.acc>=MS.ACC-1e-9;
  const level=mc.n>0?2:(mc.c?mc.r||e.acc>=MS.KEEP-1e-9:strong)?1:0;
  const lastDay=L.length?L[L.length-1][0]:sd.length?sd[sd.length-1][0]:null,td=sd.find(x=>x[0]===t);
  const due=level?mc.d||(lastDay==null?t:lastDay)+MS.GAP[0]:null;
  return{level,ev:e,due,ready:due!=null&&due<=t,n:mc.n||0,started:e.w>0||unitStats(u).seen>0,lastDay,
    near:!level&&e.w>0&&e.acc>=MS.KEEP,todayA:td?td[1]:0,todayW:td?td[2]:0};
}
/* one answer: g 1 wrong · 2 hard / partly · 3–4 right; w — weight of the answer as evidence */
function msTrack(uid,g,w,kind){
  const u=UB[uid];if(!u)return;const us=P.us[uid]||(P.us[uid]={}),t=today();
  const md=us.md=msLog(us); // before today's answer gets into the session log
  {const was=masteryOf(u);if(was.level===1&&!(us.mc&&us.mc.c))us.mc={c:1,n:0,d:was.due,l:us.mc&&us.mc.l||0};} // consolidated by the old progress: its check keeps its date
  if(kind!=='s'){const sd=us.sd||(us.sd=[]);let x=sd[sd.length-1];if(!x||x[0]!==t){x=[t,0,0];sd.push(x);while(sd.length>12)sd.shift();}x[1]++;if(g===1)x[2]++;}
  if(!(w>0))return;
  let y=md[md.length-1];if(!y||y[0]!==t){y=[t,0,0];md.push(y);while(md.length>14)md.shift();}
  y[1]=msR2(y[1]+w);y[2]=msR2(y[2]+(g===1?0:kind==='s'&&g===2?w/2:w));
  if(QZ&&QZ.mc&&!QZ.mcN&&(QZ.units||[]).includes(uid))return; // the check decides at its end
  const m=masteryOf(u),mc=us.mc;
  if(m.level===1&&!(mc&&mc.c)){us.mc={c:1,n:0,d:t+MS.GAP[0],l:mc&&mc.l||0};setTimeout(()=>toast(`${unitLabel(u)} закреплён! Через 2 недели проверю, помнишь ли.`,4200),60);}
  else if(m.level===2&&m.ev.w>=MS.W&&m.ev.acc<0.7)mc.d=Math.min(mc.d,t+1); // many fresh mistakes: check sooner
  else if(m.level===0&&mc&&mc.c)us.mc={c:0,n:0,l:mc.l||0};
}
/* ---- delayed check ---- */
const msNew=u=>!!(u&&TWN&&u.c.some(c=>TWN[c.id])); // the unit has other sentences (content/twins*.txt)
const parentOf=id=>/^w:/.test(id)?id.slice(2).replace(/:\d+$/,''):id; // a twin used as a task → its card
/* 8 tasks of the unit: another sentence where there is one, production first, the least remembered cards first; + tasks of neighbour topics so that the rule has to be recognised */
function msCheckItems(u){
  const us=P.us[u.id]||{},tw=us.tw||{};
  const cand=u.c.filter(c=>c.y!=='q'&&!isSusp(c.id)).map(c=>{const L=TWN&&TWN[c.id]||[];let id=c.id;
      if(L.length){const n=((tw[c.id]||0)+1)%(L.length+1);if(n&&CARD['w:'+c.id+':'+(n-1)])id='w:'+c.id+':'+(n-1);}
      return{id,y:c.y,s:(id!==c.id?0:1)+cardR(c.id)*0.5+Math.random()*0.3};}).sort((a,b)=>a.s-b.s);
  const out=[],cnt={};const take=(f,max)=>{for(const x of cand){if(out.length>=MS.N)break;if(out.includes(x.id)||!f(x)||(cnt[x.y]||0)>=max)continue;out.push(x.id);cnt[x.y]=(cnt[x.y]||0)+1;}};
  take(x=>x.y!=='c',3);take(x=>x.y==='c',2);take(x=>x.y!=='c',9);
  for(const c of shuffle(u.xc||[]))if(out.length<MS.N)out.push(c.id);
  take(()=>true,9); // more choice tasks only when the unit has nothing else
  return out;}
function msCheckQuiz(units){const ids=units.map(id=>UB[id]).filter(Boolean);const main=ids.flatMap(msCheckItems),mix=[...new Set(ids.flatMap(u=>mixIns(u,3)))].filter(id=>!units.includes(CARD[id].u)).slice(0,3);
  return{items:shuffle(main.concat(mix)),meta:{mc:1,units:ids.map(u=>u.id),blind:1,title:'Проверка через время'}};}
function msStartCheck(uid){const q=msCheckQuiz([uid]);const run=()=>{stopAll();SESS=null;PLC=null;QZ=Object.assign({items:q.items,i:0,phase:'q',log:[]},q.meta);vTest($('#app'));window.scrollTo(0,0);};
  if(location.hash==='#test')run();else{window.addEventListener('hashchange',run,{once:true});location.hash='#test';}} // after go(), which clears a running test
/* the result of a check: passed (≤ 1 mistake in 8) · almost (2–3) · not yet */
function msCheckDone(q){
  const t=today();let h='';
  for(const id of q.units){const u=UB[id];const lg=q.log.filter(x=>CARD[x.cid]&&CARD[x.cid].u===id);if(!u||!lg.length)continue;
    const bad=lg.filter(x=>!x.ok).length,us=P.us[id]||(P.us[id]={}),n0=us.mc&&us.mc.n||0,L=esc(unitLabel(u)),res=`${lg.length-bad} из ${lg.length}`;
    if(bad<=(lg.length>=6?1:0)){const n=n0+1,g=MS.GAP[Math.min(n,MS.GAP.length-1)];us.mc={c:1,n,d:t+g,l:t};
      h+=`<p class="ok-t ms-res" data-ms="pass"><b>${n0?'✓ '+L+' по-прежнему освоен':''+L+' освоен!'}</b> — ${res}. ${n0?'Правило держится.':'Прошло время'+(msNew(u)?', предложения были новые':'')+' — значит, это уже навык.'} Следующая проверка через ${msSpan(g)}.</p>`;}
    else if(bad<=3){us.mc={c:1,n:0,d:t+MS.RETRY,l:t,r:1};h+=`<p class="warn-t ms-res" data-ms="almost"><b>${L}: почти</b> — ${res}. Ошибки вернулись в повторение, новая проверка через неделю.</p>`;}
    else{us.mc={c:0,n:0,l:t};us.md=[];h+=`<p class="bad-t ms-res" data-ms="back"><b>${L} пока забывается</b> — ${res}. Это нормально: теперь понятно, что повторить. <a href="${unitHash(u)}" data-lt="1">Перечитай правило</a>, потом закрепим заново.</p>`;}
    touchUnit(id);}
  const p=P.m.plan;if(!q.plan&&p&&p.day===t&&Array.isArray(p.steps))p.steps.forEach((s,i)=>{if(s.mc&&!s.done&&s.units.every(x=>q.units.includes(x)))planDone(i);});
  return h;}
const msSpan=d=>d<60?plural(Math.round(d/7),'неделю','недели','недель'):plural(Math.round(d/30),'месяц','месяца','месяцев');
const msDate=d=>{const t=today();return d<=t?'сегодня':d===t+1?'завтра':new Date(d*DAY).toLocaleDateString('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'}).replace('.','');};
/* what is still missing for «закреплено», in words */
function msMissing(m){const e=m.ev,o=[];
  if(e.w<MS.W)o.push('ещё '+plural(Math.ceil(MS.W-e.w),'ответ','ответа','ответов'));
  if(e.days<2)o.push(e.days?'занятие в другой день':'занятия в два разных дня');
  if(e.w>=3&&e.acc<MS.ACC)o.push(`90% верных (сейчас ${Math.floor(e.acc*100)}%)`);
  return o;}
/* one word and one colour for a topic's level on «Темы», in the topic header and on the map of «Прогресс» (the same as .bm-g y / m);
   «пора проверить» is not a level but an action: a cobalt tail after the level */
const MSTAT=[{c:'ms0',w:'Учу'},{c:'ms1',w:'Закреплено'},{c:'ms2',w:'Освоено'}];
const msDue=m=>m.level&&m.ready?' · <span class="ms-due">пора проверить</span>':'';
function msChip(m,lc){const s=MSTAT[m.level];return `<span class="ms ${s.c}">${lc?s.w.toLowerCase():s.w}${msDue(m)}</span>`;}
function msLabel(u,m){m=m||masteryOf(u);const S=MSTAT[m.level];
  const w='<span class="ms-w">'+S.w+(m.ready?'':', ')+'</span>'; // on a phone the head of a topic shows only what is next, the colour says the status
  if(m.level===2)return{c:S.c,s:m.ready?w+msDue(m):'✓ '+S.w,l:'Освоено: правило держится спустя время'};
  if(m.level===1)return{c:S.c,s:m.ready?w+msDue(m):w+'проверка '+msDate(m.due),l:'Закреплено. Останется доказать, что правило помнится спустя время'};
  if(m.started||(P.us[u.id]||{}).th)return{c:S.c,s:S.w,l:'До «закреплено»: '+(msMissing(m).join(', ')||'ещё немного')};
  return{c:'msn',s:'Не начат',l:'Начни с урока и карточек'};
}
function msInfo(u){u=u&&u.id?u:UB[VIEW.uid];const m=u?masteryOf(u):{level:0,ev:{w:0,days:0,acc:0},n:0};const miss=msMissing(m);
  const st=(i,h,d)=>`<li class="${m.level>=i?'d':m.level===i-1?'c':''}"><i>${m.level>=i?'✓':i}</i><div><b>${h}</b><div class="small muted">${d}</div></div></li>`;
  modal(`<h3 style="margin-top:0">${u?esc(unitLabel(u))+': ':''}как тема становится освоенной</h3>
   <ol class="ms-st">${st(1,'Закреплено','90% верных среди последних ответов, в два разных дня.'+(m.level<1&&u?` <b class="ms-now">Осталось: ${esc(miss.join(', ')||'совсем немного')}.</b>`:''))}
   ${st(2,'Освоено','Проверка через 2 недели: 8 заданий '+(msNew(u)?'на других предложениях':'вперемешку с соседними темами')+', тема скрыта, не больше одной ошибки.'+(m.level===1?` <b class="ms-now">Проверка ${msDate(m.due)}.</b>`:''))}
   ${`<li class="${m.level===2?'c':''}"><i>↻</i><div><b>Держится</b><div class="small muted">Потом короткие проверки через 5 недель, 3 месяца и полгода.${m.level===2?` <b class="ms-now">Следующая: ${msDate(m.due)}.</b>`:''}</div></div></li>`}</ol>
   <p class="muted small">Одна случайная ошибка ничего не сбрасывает. Ответ, который ты написал сам, весит больше, чем выбор из вариантов. Повторные попытки в том же занятии не считаются.</p>
   <div class="row" style="justify-content:flex-end">${u&&m.ready?'<button class="btn pri" id="msGo">Пройти проверку</button>':''}<button class="btn ${u&&m.ready?'':'pri'}" id="msOk">Понятно</button></div>`);
  const b=$('#msOk');if(b)b.addEventListener('click',closeModal);const g=$('#msGo');if(g)g.addEventListener('click',()=>{closeModal();msStartCheck(u.id);});}
function msSessionNote(u){const m=masteryOf(u),L=esc(unitLabel(u));
  if(m.level===2)return `<p class="ms-note ok-t">✓ ${L} освоен.</p>`;
  if(m.level===1)return `<p class="ms-note ok-t">${L} закреплён. ${m.ready?'Можно проходить проверку.':'Проверка: '+msDate(m.due)+'.'}</p>`;
  if(!m.ev.w)return '';
  return `<p class="ms-note muted small">${m.ev.acc<MS.ACC-1e-9?'Тема закрепится, когда верных ответов будет 9 из 10 в два разных дня.':m.ev.days<2?'Вернись к теме в другой день, и она закрепится.':'Ещё немного верных ответов, и тема закрепится.'}</p>`;
}
/* «Прогресс»: the nearest checks */
function msNextHTML(){const L=U.map(u=>({u,m:masteryOf(u)})).filter(x=>x.m.level).sort((a,b)=>a.m.due-b.m.due);if(!L.length)return'';
  return `<div class="panel" style="margin-top:14px"><h3 class="st-h">Проверки через время</h3>${L.length?`<p class="small muted" style="margin:0 0 8px">Тема становится освоенной, если правило помнится спустя недели. Проверки сами придут в план.</p>${L.slice(0,6).map(({u,m})=>`<a class="ms-row" href="${unitHash(u)}">${msChip({level:m.level},1)}<span class="ms-row-t"><b>${esc(unitLabel(u))}</b> ${esc(shortT(u))}</span><span class="small ${m.ready?'ms-due':'muted'}">${msDate(m.due)}</span></a>`).join('')}${L.length>6?`<p class="small muted" style="margin:8px 0 0">И ещё ${L.length-6}.</p>`:''}`:'<p class="muted small">Здесь появятся темы, в которых ты держишь 90% верных ответов в разные дни.</p>'}</div>`;}
