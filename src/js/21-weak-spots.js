/* ================= weak spots: answer statistics ================= */
function statAdd(uid,kind,g,w){ // w: weight of the answer as evidence of mastery (23-mastery.js)
  if(!UB[uid])return;const us=P.us[uid]||(P.us[uid]={});const e=us.e||(us.e={});
  const ok=g>=3,hard=g===2;
  e[kind+'a']=(e[kind+'a']||0)+1;if(hard)e[kind+'h']=(e[kind+'h']||0)+1;else if(!ok)e[kind+'w']=(e[kind+'w']||0)+1;
  us.r=((us.r||'')+(ok?'1':hard?'h':'0')).slice(-30);
  msTrack(uid,g,w||0,kind);
  const k=dayKey(today());const d=P.m.days[k]||(P.m.days[k]={n:0,nw:0,q:0});d.a=(d.a||0)+1;if(!ok)d.w=(d.w||0)+(hard?0.5:1);goalCheck();
}
function qlog(q,x){q.log.push(x);const c=CARD[x.cid];if(c){if(!c.duel)statAdd(c.u,'q',x.ok?3:1,msWeight(c));touchUnit(c.u);touchMeta();}}
function weakOf(u){
  const us=P.us[u.id]||{},e=us.e||{};
  const a=(e.ca||0)+(e.qa||0)+(e.sa||0),w=(e.cw||0)+0.5*(e.ch||0)+(e.qw||0)+(e.sw||0);
  let hard=0;for(const c of u.c){const s=P.c[c.id];if(s&&(s[4]>=2||s[2]<=170))hard++;}
  const r=(us.r||'').slice(-12);let rw=0;for(const ch of r)rw+=ch==='0'?1:ch==='h'?0.5:0;
  const rate=a?w/a:0,recent=r.length?rw/r.length:rate;
  const enough=a>=4||(e.sw||0)>=1;
  const score=enough?((w+0.5)/(a+3))*0.6+recent*0.3+Math.min(0.1,hard*0.02):0;
  const trend=r.length>=8&&a>=12?(recent<rate-0.1?'down':recent>rate+0.1?'up':''):'';
  return{u,a,w,rate,recent,hard,score,enough,trend,cw:(e.cw||0)+0.5*(e.ch||0),qw:e.qw||0,sw:e.sw||0};
}
function myCards(uid){return((P.us[uid]&&P.us[uid].my)||[]).map(m=>CARD[m.id]).filter(Boolean);}
function regMy(uid,s){for(const m of((s&&s.my)||[])){if(!m||!m.id)continue;CARD[m.id]={id:m.id,u:uid,y:'e',f:m.f,a:Array.isArray(m.a)?m.a:[String(m.a||'')],x:m.x||'',my:1};if(m.ru)CARD[m.id].ru=m.ru;}}
/* one's own mistake {sentence,fixed,why,ru,unit} → a card. It first asks to mend the wrong sentence, later (if there is a Russian
   translation) to say the right one from Russian, so the wrong version is not what stays in memory: see twinOf().
   The card lives in its unit, but does not mark the unit as started: its lesson is still ahead. */
const myId=e=>'my'+fnv32(e.sentence+'|'+e.fixed);
const myOk=e=>!!(e&&e.sentence&&e.fixed&&UB[e.unit]&&normBase(e.sentence)!==normBase(e.fixed));
const myHas=id=>!!(CARD[id]&&P.c[id]&&!isSusp(id));
function myAdd(e,wait){if(!myOk(e))return false;const id=myId(e),uid=e.unit;
  if(CARD[id]&&P.c[id]){if(isSusp(id)){setSusp(id,false);return true;}return false;}
  const us=P.us[uid]||(P.us[uid]={});us.my=us.my||[];const m={id,f:e.sentence,a:[e.fixed],x:(e.why||'')+(e.wrong&&e.right?(e.why?' ':'')+'('+e.wrong+' → '+e.right+')':'')};if(e.ru)m.ru=e.ru;
  us.my.push(m);if(us.my.length>60)us.my.shift();regMy(uid,{my:[m]});const t=today();P.c[id]=[t+(wait||0),0,230,0,0,t];touchUnit(uid);return true;}
/* a mistake with its switch «в карточках» (results of «Скажи своё» and «Разговор») */
const myBtn=id=>{const on=myHas(id);return `<button class="btn ghost my-b${on?' on':''}" data-myb="${esc(id)}" aria-pressed="${on}">${on?IC.ok+'В карточках':'В карточки'}</button>`;};
function myRowsBind(root,list,wait=1){$$('[data-myb]',root).forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.myb,e=list.find(x=>x.id===id);if(!e)return;
  if(myHas(id))setSusp(id,true);else myAdd(e,wait);const on=myHas(id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.innerHTML=on?IC.ok+'В карточках':'В карточки';updateBadge();}));}
function myAllIds(){const out=[];for(const uid in P.us)for(const c of myCards(uid))if(myHas(c.id))out.push(c.id);return out.sort((a,b)=>P.c[a][0]-P.c[b][0]);}
function regAllMy(){for(const uid of Object.keys(P.us))if(UB[uid])regMy(uid,P.us[uid]);}
function weakCardIds(list){
  const ids=[];
  for(const W of list){const cs=[...W.u.c,...myCards(W.u.id)].filter(c=>!isSusp(c.id));
    const sc=cs.map(c=>{const s=P.c[c.id];let p=Math.random()*0.35;if(c.my)p+=1.2;if(!s)p+=0.3;else p+=(s[4]||0)*0.5+(s[2]<=170?0.8:0)+(s[1]<7?0.3:0);return[p,c.id];}).sort((a,b)=>b[0]-a[0]);
    ids.push(...sc.slice(0,7).map(x=>x[1]));}
  return shuffle(ids).slice(0,30);
}
/* habits: which KIND of mistake comes back, whatever the unit (kinds from 03b-diagnose.js).
   P.m.dk{group:[count, last day, [last cards]]}; merged in mergeMeta. The cards are the learner's own ones, so the training hits exactly that habit. */
const DK_G={art:['Артикли','a / an, the или ничего'],be:['Глагол be','am, is, are, was: пропущен или лишний'],aux:['Вспомогательные глаголы','do, did, have в вопросе и отрицании'],form:['Форма глагола','после to, did, can, предлога'],time:['Выбор времени','прошлое, perfect, continuous'],prep:['Предлоги','in, on, at, to, for…'],agr:['Окончание -s','he works, two books'],order:['Порядок слов','вопросы и место наречий'],calq:['Кальки с русского','сказано по-русски английскими словами'],word:['Похожие слова','much / many, say / tell…']};
const dkOf=k=>/art$|^uncount$/.test(k)?'art':/^(no-be|x-be|be-)/.test(k)?'be':/^(no-do|x-do|no-have|do-to|did-v2|does-s|have-v2)$/.test(k)?'aux':/^t:|^if-will$/.test(k)?'time':/prep$|^(since-dur|for-point|arrive|go-home|discuss|answer-to|listen|married|depend|tell-to)$/.test(k)?'prep':/^(agr|num|it-people|modal-s)$/.test(k)?'agr':k==='order'?'order':/^(explain|feel-self|double-neg|no-subj|no-obj|more-er|most-est)$/.test(k)?'calq':/^(pair|say-me|ed-ing|adv|poss)$/.test(k)?'word':'form';
function dkAdd(c,r){const d=r&&(r.dg||r.dg0);if(!d||r.ov)return;const g=dkOf(d.k),D=P.m.dk||(P.m.dk={}),x=D[g]||[0,0,[]],id=parentOf(c.id);D[g]=[x[0]+1,today(),[id,...x[2].filter(y=>y!==id)].slice(0,12)];touchMeta();}
function dkTop(){const t=today();return Object.entries(P.m.dk||{}).filter(([g,x])=>DK_G[g]&&x[0]>=3&&t-x[1]<=30).sort((a,b)=>b[1][0]-a[1][0]).slice(0,3).map(([g,x])=>({g,n:x[0],ids:x[2].filter(id=>CARD[id]&&!isSusp(id))}));}
function dkHTML(){const L=dkTop();return L.length?`<div class="panel" style="margin-top:16px"><h3 style="font-size:20px;margin:0 0 4px">На чём ты чаще всего спотыкаешься</h3><p class="muted small" style="margin:0 0 8px">Не темы, а привычки: одна и та же ошибка в разных юнитах.</p>${L.map(x=>`<div class="dk"><div><b>${DK_G[x.g][0]}</b><div class="small muted">${DK_G[x.g][1]} · ${plural(x.n,'раз','раза','раз')}</div></div>${x.ids.length?`<button class="btn" data-dk="${x.g}">${plural(x.ids.length,'карточка','карточки','карточек')}</button>`:''}</div>`).join('')}</div>`:'';}
function pctTxt(x){return Math.round(x*100)+'%';}
function vWeak(app){
  if(QZ&&QZ.weak){app.innerHTML='<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endQ">← К слабым местам</button></div><div id="quizBox"></div>';$('#endQ').addEventListener('click',()=>{QZ=null;vWeak(app);});renderQuiz($('#quizBox'));return;}
  const all=U.map(weakOf);const A=all.reduce((s,x)=>s+x.a,0),Wt=all.reduce((s,x)=>s+x.w,0);
  const weak=all.filter(x=>x.enough&&(x.rate>=0.12||x.sw>0||x.recent>=0.25)).sort((a,b)=>b.score-a.score).slice(0,8);
  const strong=all.filter(x=>x.a>=8&&x.rate<0.1&&x.recent<0.15).sort((a,b)=>b.a-a.a).slice(0,8);
  const days=[];const t=today();for(let i=13;i>=0;i--){const d=P.m.days[dayKey(t-i)]||{};days.push({i,a:d.a||0,w:d.w||0,lab:new Date((t-i)*864e5).getUTCDate()});}
  const sum=(from,to)=>{let a=0,w=0;for(let i=from;i<=to;i++){const d=P.m.days[dayKey(t-i)]||{};a+=d.a||0;w+=d.w||0;}return{a,w};};
  const wk=sum(0,6),pw=sum(7,13);
  const accWk=wk.a?1-wk.w/wk.a:null,accPw=pw.a?1-pw.w/pw.a:null;
  const wj=(P.m.wj||[]).slice(0,15);
  let h=`<h1>Слабые места</h1><p class="muted" style="margin:0 0 16px">Здесь собраны твои ошибки из карточек, тестов и практики «Скажи своё». Тренажёр сам показывает, какие темы повторить в первую очередь.</p>`;
  if(A<10&&!wj.length){
    h+=`<div class="panel"><h3 style="font-size:20px;margin-top:0">Пока мало данных</h3><p>Карта появится после первых ответов: пройди карточки или тест любого юнита${aiOK()?', или сделай задание во вкладке «Скажи своё»':''}. Чем больше ответов, тем точнее видно слабые темы.</p><p class="muted small">Сейчас учтено ответов: ${Math.round(A)}.</p><div class="row"><a class="btn pri" href="#units">К темам</a><a class="btn" href="#review">Повторение</a></div></div>`;
    app.innerHTML=h;return;}
  const accAll=A?1-Wt/A:0;
  const trendTxt=accWk!=null&&accPw!=null?(accWk>accPw+0.02?`<span class="wk-up">▲ +${Math.round((accWk-accPw)*100)}% к прошлой неделе</span>`:accWk<accPw-0.02?`<span class="wk-dn">▼ ${Math.round((accWk-accPw)*100)}% к прошлой неделе</span>`:'<span class="muted">как на прошлой неделе</span>'):'';
  const maxA=Math.max(1,...days.map(d=>d.a));
  h+=`<div class="wk-top"><div class="panel wk-sum"><div class="wk-big">${pctTxt(accAll)}</div><div class="muted small">точность за всё время · ${plural(Math.round(A),'ответ','ответа','ответов')}</div>
    ${accWk!=null?`<div style="margin-top:10px"><b>${pctTxt(accWk)}</b> <span class="muted small">за 7 дней (${plural(Math.round(wk.a),'ответ','ответа','ответов')})</span><div class="small">${trendTxt}</div></div>`:''}
    <div class="wk-days" aria-label="Ответы за 14 дней">${days.map(d=>`<div class="wd" title="${d.a?`${plural(Math.round(d.a),'ответ','ответа','ответов')}, ошибок ${Math.round(d.w)}`:'нет занятий'}"><div class="wb" style="height:${Math.round(d.a/maxA*100)}%"><i style="height:${d.a?Math.round(d.w/d.a*100):0}%"></i></div><span>${d.lab}</span></div>`).join('')}</div>
    <div class="small muted" style="margin-top:4px"><span class="lg ok"></span>верно <span class="lg bad"></span>ошибки</div></div>
    <div class="panel wk-act"><h3 style="font-size:19px;margin:0 0 8px">Что делать сейчас</h3>
    ${weak.length?`<button class="btn pri big" id="wTrain" style="width:100%">Тренировать ${plural(weakCardIds(weak.slice(0,5)).length,'карточка','карточки','карточек')}</button><button class="btn" id="wQuiz" style="width:100%;margin-top:8px">Тест на 15 вопросов</button>${aiOK()?`<a class="btn ghost" style="width:100%;margin-top:8px" href="${unitHash(weak[0].u)}" id="wSpeak">Практика по теме «${esc(weak[0].u.t.length>38?weak[0].u.t.slice(0,36)+'…':weak[0].u.t)}»</a>`:''}`:`<p style="margin:0 0 14px">Явных слабых мест нет — так держать!</p>${nextNewUnit()?`<a class="btn pri big" href="${unitHash(nextNewUnit())}">К следующей теме</a>`:''}`}</div></div>`;
  if(weak.length){h+=`<div class="panel" style="margin-top:16px"><h3 style="font-size:20px;margin:0 0 4px">Юниты, которые стоит повторить</h3><p class="muted small" style="margin:0 0 8px">Сначала те, где больше всего ошибок и где они повторяются в последних ответах.</p>`;
    h+=weak.map((W,i)=>{const src=[W.cw?`карточки ${Math.round(W.cw)}`:'',W.qw?`тесты ${W.qw}`:'',W.sw?`речь ${W.sw}`:''].filter(Boolean).join(' · ');
      return `<div class="wu"><div class="wu-n">${i+1}</div><div class="wu-b"><a href="${unitHash(W.u)}"><b>${esc(unitLabel(W.u))}</b> · ${esc(W.u.t)}</a><div class="small muted">${esc(W.u.r)}</div>
      <div class="wu-bar"><div class="bar"><i style="width:${Math.min(100,Math.round(W.rate*100))}%;background:var(--bad)"></i></div><span class="small">${W.a>=5?`<b>${pctTxt(W.rate)}</b> ошибок · ${plural(Math.round(W.a),'ответ','ответа','ответов')}`:`ошибок: <b>${Math.round(W.w*10)/10}</b> из ${Math.round(W.a)}`}${W.trend==='down'?' · <span class="wk-up">ошибок меньше</span>':W.trend==='up'?' · <span class="wk-dn">ошибок больше</span>':''}</span></div>
      ${src?`<div class="small muted">${src}</div>`:''}</div><div class="wu-a"><button class="btn" data-wt="${esc(W.u.id)}">Тренировать</button>${aiOK()?`<button class="btn ghost" data-wp="${esc(W.u.id)}">Скажи своё</button>`:''}</div></div>`;}).join('')+'</div>';}
  h+=dkHTML();
  const secs=SECS.map(s=>{let a=0,w=0;for(const u of s.units){const x=all[u.i];a+=x.a;w+=x.w;}return{s,a,w};}).filter(x=>x.a>=3).sort((a,b)=>(b.w/b.a)-(a.w/a.a));
  if(secs.length)h+=`<div class="panel" style="margin-top:16px"><h3 style="font-size:20px;margin:0 0 10px">Разделы</h3>${secs.map(x=>{const acc=1-x.w/x.a;return `<div class="ws"><div class="ws-n">${esc(x.s.ru)}<span class="small muted"> · ${plural(Math.round(x.a),'ответ','ответа','ответов')}</span></div><div class="bar"><i style="width:${Math.round(acc*100)}%;background:${acc>=0.85?'var(--ok)':acc>=0.7?'var(--warn)':'var(--bad)'}"></i></div><b class="small">${pctTxt(acc)}</b></div>`;}).join('')}</div>`;
  if(strong.length)h+=`<div class="panel" style="margin-top:16px"><h3 style="font-size:20px;margin:0 0 8px">Сильные стороны</h3><div class="chips">${strong.map(x=>`<a class="chip" href="${unitHash(x.u)}">${esc(unitLabel(x.u))} · ${pctTxt(1-x.rate)}</a>`).join('')}</div></div>`;
  const mine=myAllIds();if(mine.length)h+=`<div class="panel my-deck" style="margin-top:16px"><h3 style="font-size:20px;margin:0 0 4px">Мои фразы · ${mine.length}</h3><p class="muted small" style="margin:0 0 10px">Карточки из твоих ошибок в речи и письме. Сами приходят в повторение.</p><button class="btn" id="wMine">Повторить сейчас${mine.length>15?' · 15':''}</button></div>`;
  if(wj.length)h+=`<div class="panel" style="margin-top:16px"><h3 style="font-size:20px;margin:0 0 4px">Журнал ошибок из практики</h3><p class="muted small" style="margin:0 0 8px">Последние ошибки, которые Claude нашёл в твоих текстах и разговорах.</p>${wj.map(j=>{const u=UB[j.u];return `<div class="wjr"><div class="diff"><del>${esc(j.w)}</del> → <ins>${esc(j.r)}</ins></div><div class="small muted">${esc(j.why||'')}</div><div class="small">${u?`<a href="${unitHash(u)}">${esc(unitLabel(u))} · ${esc(u.t)}</a> · `:''}<span class="muted">${new Date(j.ts).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span></div></div>`;}).join('')}</div>`;
  app.innerHTML=h;
  const wm=$('#wMine');if(wm)wm.addEventListener('click',()=>startReview('weak',myAllIds().slice(0,15)));
  const tr=$('#wTrain');if(tr)tr.addEventListener('click',()=>startReview('weak',weakCardIds(weak.slice(0,5))));
  const qz=$('#wQuiz');if(qz)qz.addEventListener('click',()=>{const items=quizItems(weak.slice(0,6).map(x=>x.u),15);QZ=null;app.innerHTML='<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endQ">← К слабым местам</button></div><div id="quizBox"></div>';$('#endQ').addEventListener('click',()=>{QZ=null;vWeak(app);});startQuiz($('#quizBox'),items,{weak:1,title:'Слабые места'});window.scrollTo(0,0);});
  const sp=$('#wSpeak');if(sp)sp.addEventListener('click',()=>{VIEW.nextTab='speak';});
  $$('[data-dk]',app).forEach(b=>b.addEventListener('click',()=>{const x=dkTop().find(y=>y.g===b.dataset.dk);if(x)startReview('weak',shuffle(x.ids));}));
  $$('[data-wt]',app).forEach(b=>b.addEventListener('click',()=>{const W=all.find(x=>x.u.id===b.dataset.wt);startReview('weak',weakCardIds([W]));}));
  $$('[data-wp]',app).forEach(b=>b.addEventListener('click',()=>{VIEW.nextTab='speak';const h=unitHash(UB[b.dataset.wp]);if(location.hash===h)go();else location.hash=h;}));
}

