/* ================= «Разговор»: a live voice talk in the Claude app, then its mistakes come back as cards =================
   Why: cards train recall, a talk trains speed. A web page cannot hold a natural voice talk, the Claude app can, so the
   trainer prepares the task (topic, the learner's grammar, his recent mistakes and words), the learner talks in the app,
   then pastes the report here. The report is plain text with labels (ERROR / RIGHT / WHY / RU / UNIT …): tkParse() reads it.
   P.m.tk [{h,ts,tp,n}] finished talks (h = hash of the report, so the same one is never counted twice).
   localStorage egu5.talk {ts,tp,un,len,med}: a talk that was started and waits for its report (this device only).
   TK.med = id of a #med scenario («Разыграть вслух» on its page): the role-play 'pat' then plays that scene, with its units and
   the learner's mistakes in its tasks; choosing another topic drops it. */
const TK_TOPICS=[
 ['day','Мой день','my day today and yesterday: what I did, what went wrong, what I usually do'],
 ['uni','Учёба в меде','studying medicine: classes, exams, the hardest subject, teachers, practice in the hospital'],
 ['pat','Пациент на приёме','ROLE-PLAY: I am a doctor, you are my patient with a common, harmless complaint. Wait for my questions and answer as the patient. If I get stuck, help me with one hint'],
 ['plan','Планы','my plans for the weekend, this year and after university'],
 ['city','Алматы гостю','you are a tourist who is coming to Almaty: ask me what to see, what to eat, how to get around'],
 ['past','Случай из жизни','a funny, scary or important story from my life, told step by step'],
 ['it','Медицина и ИИ','how computers and AI change medicine: what is good, what is dangerous, what I would build'],
 ['health','Сон и спорт','health habits: sleep, food, sport, stress before exams'],
 ['work','Собеседование','ROLE-PLAY: you interview me for an internship in an international hospital. Friendly, realistic questions'],
 ['dis','Поспорим','a light everyday debate (for example online or offline study): take the opposite side and ask me for reasons']];
const TKT={};TK_TOPICS.forEach(t=>{TKT[t[0]]=t;});
/* units whose mistakes are typical for speech at A2–B2: the report names one of them */
const TK_UNITS='1 2 3 5 6 7 9 12 13 17 18 19 20 21 25 26 31 33 38 39 42 47 49 50 53 54 55 60 69 71 72 73 74 79 84 85 87 92 98 100 103 105 107 108 109 110 119 121 123 126 130 132'.split(' ');
const TK={tp:null,un:null,med:null,len:5,txt:'',err:'',res:null,sr:null,paste:false,say:false};
const TKKEY='egu5.talk';
function tkPend(v){try{if(v===undefined){const p=JSON.parse(localStorage.getItem(TKKEY)||'null');return p&&Date.now()-p.ts<3*864e5?p:null;}
  if(v)localStorage.setItem(TKKEY,JSON.stringify(v));else localStorage.removeItem(TKKEY);}catch(e){}return null;}
const tkList=()=>Array.isArray(P.m.tk)?P.m.tk:[];
/* the topic that was used longest ago (never used first) */
function tkTopic(){const last={};tkList().forEach(x=>{last[x.tp]=Math.max(last[x.tp]||0,x.ts);});return TK_TOPICS.slice().sort((a,b)=>(last[a[0]]||0)-(last[b[0]]||0))[0][0];}
/* grammar to bring into the talk: the current topic, then weak ones, then the latest ones — only units already started */
function tkUnits(){const on=id=>UB[id]&&P.us[id]&&P.us[id].on;const out=[];const add=id=>{if(on(id)&&!out.includes(id))out.push(id);};
  add(P.m.lastUnit);U.map(weakOf).filter(x=>x.enough&&x.rate>=0.12).sort((a,b)=>b.score-a.score).slice(0,3).forEach(x=>add(x.u.id));
  Object.entries(P.ut).sort((a,b)=>b[1]-a[1]).forEach(([id])=>add(id));return out.slice(0,5);}
/* recent own mistakes to meet again, one per rule */
function tkMist(){const seen=new Set(),out=[];for(const j of P.m.wj||[]){if(!j||!j.w||!j.r||seen.has(j.u||j.w))continue;seen.add(j.u||j.w);out.push(j);if(out.length>=3)break;}return out;}
/* a #med scenario: its units; its tasks the learner got wrong (as right sentences), then journal mistakes in its units */
const tkMed=id=>id&&MEDB[id]||null;
const tkMedUnits=s=>s.units.filter(id=>UB[id]);
function tkCardSent(c){const f=String(c.f||''),x=fullOf(c)||(c.y==='c'&&Array.isArray(c.o)&&f.split('___').length===2?f.replace('___',()=>c.o[c.k]):'');return x&&!/___/.test(x)?plain(x).trim():'';}
function tkMedMist(s){const out=[],seen=new Set(),add=j=>{if(j.r&&!seen.has(j.r)&&out.length<3){seen.add(j.r);out.push(j);}};
  (s.cards||[]).filter(c=>P.c[c.id]&&P.c[c.id][4]>0).sort((a,b)=>(P.c[b.id][5]||0)-(P.c[a.id][5]||0)).forEach(c=>add({r:tkCardSent(c)}));
  (P.m.wj||[]).forEach(j=>{if(j&&j.w&&j.r&&s.units.includes(j.u))add(j);});
  return out.length?out:tkMist();}
function tkWords(){return glList().filter(x=>x.w&&x.b<4).slice().sort((a,b)=>(a.due||0)-(b.due||0)).slice(0,4).map(x=>x.w);}
/* speech blocks the learner already knows but does not use yet */
function tkBlocks(){return Object.keys(P.m.bl||{}).filter(id=>BLB[id]&&!blMine(id)&&BLB[id].j!=='pat').sort((a,b)=>blS(b).x-blS(a).x).slice(0,4).map(id=>BLB[id].t);}
const tkShort=u=>plain(u.t).replace(/\s*\(.*$/,'').trim();
function tkReportSpec(un){
  const ids=[...new Set([...un,...TK_UNITS])].filter(id=>UB[id]);
  return `Use exactly this plain-text form: one label per line, no tables, no bold, no extra comments.
REPORT
GOOD: one sentence in Russian about what I did well
${un.length?`USED: ${un.map(id=>id+'=good|partly|no').join('; ')}   (choose one for each focus unit, honestly: no if I did not use it)\n`:''}Then for each important mistake, 6 at most, the most useful first:
ERROR: my whole sentence as I said it
RIGHT: the same sentence corrected, keep my words
WHY: the rule in simple Russian, 1–2 sentences
RU: natural Russian translation of the corrected sentence
UNIT: the number of the matching unit from the list below, or -
Then 2–4 useful phrases that I needed:
WORD: English phrase — перевод
BLOCKS: the phrases from my list that I said myself, separated by ;
END
Only real mistakes in grammar, word choice or word order. My words come from speech recognition, so ignore punctuation, capital letters, fillers, self-corrections and words that were clearly misheard. If there are no mistakes, write no ERROR lines.
Units: ${ids.map(id=>id+' '+tkShort(UB[id])).join('; ')}`;}
function tkPrompt(tp,un,len,med){const T=TKT[tp]||TK_TOPICS[0],ms=tp==='pat'?tkMed(med):null,us=un.map(id=>UB[id]).filter(Boolean),mi=ms?tkMedMist(ms):tkMist(),wd=tkWords(),bk=tkBlocks();
  return `You are my English speaking partner. After this message I will switch to voice mode.
About me: ${aboutMe()}

Topic: ${ms?`ROLE-PLAY: I am a doctor (a medical student in practice in Almaty). Scene (in Russian): ${plain(ms.t)}. ${plain(ms.in)}
You play the other person in this scene: the patient, a relative or a colleague. Stay in the role. Keep your turns short (1–2 sentences): if I am taking a history, give one symptom or detail at a time and let me ask the next question; if I am explaining, advising or handing over, react naturally and ask one short question so I have to explain more. Use everyday words, no medical terms harder than B1. Do not teach me grammar during the talk`:T[2]}.
${us.length?`Grammar to practise: ${us.map(u=>`unit ${u.id} ${plain(u.t)}`).join('; ')}. Ask questions that make me NEED this grammar. Do not name it and do not explain it.\n`:''}${mi.length?`I made these mistakes before: ${mi.map(j=>j.w?`"${j.w}" → "${j.r}"`:`I could not say "${j.r}"`).join('; ')}. Create moments where I have to say it right, without telling me.\n`:''}${wd.length?`I am learning these words, bring some of them up: ${wd.join(', ')}.\n`:''}${bk.length?`I am training these phrases: ${bk.map(x=>`"${x}"`).join('; ')}. Give me chances to use them, but do not say them for me.\n`:''}
How to talk:
- Speak simple, natural English (B1). One or two short sentences, then ONE question. I should talk much more than you.
- Give me time. If my answer is very short, ask me for a detail. If I use a Russian word, give me the English one and let me repeat the sentence.
- If I make a mistake in the grammar to practise, do not correct it yourself at once: ask me to say it again ("Sorry, say that again?", "Yesterday you…?") and help only if I do not find it. Do not interrupt me for other mistakes, just remember them.
- After about ${len*2} of my answers say goodbye and ask me to type «Отчёт».

When I type «Отчёт», write the report. ${tkReportSpec(un)}

Now start: greet me in one short sentence and ask the first question.`;}
/* copying inside the tap itself: the old way is synchronous, so the link can open right after it */
function copyNow(t){const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';document.body.appendChild(a);
  const f=document.activeElement;let ok=false;a.select();a.setSelectionRange(0,t.length);try{ok=document.execCommand('copy');}catch(e){}a.remove();try{f&&f.focus&&f.focus({preventScroll:true});}catch(e){}
  if(!ok&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).catch(()=>{});}return ok;}
function tkManual(t){modal(`<h3 style="margin-top:0">Скопируй задание</h3><p class="small muted">Браузер не дал скопировать сам. Выдели весь текст, скопируй и вставь в новый чат Claude.</p><textarea class="inp" id="tkMan" readonly rows="10" style="width:100%">${esc(t)}</textarea><div class="row" style="margin-top:12px"><button class="btn pri" id="mNo">Готово</button></div>`);
  $('#mNo').addEventListener('click',closeModal);const a=$('#tkMan');a.focus();a.select();}

/* ----- the report ----- */
const TK_LAB=/(?:^|[\s*_>#`-])(REPORT|GOOD|USED|ERROR|RIGHT|WHY|RU|UNIT|WORD|BLOCKS|END)(?:\s*\d{1,2})?[\s*_`]*(?::|：)|(?:^|\n)[\s*_>#`]*(REPORT|END)[\s*_`]*(?=\n|$)/g;
function tkParse(txt){
  const s=String(txt||'').replace(/\r/g,'').replace(/\u00a0/g,' ').slice(0,20000);const M=[];let m;TK_LAB.lastIndex=0;
  while((m=TK_LAB.exec(s)))M.push({k:m[1]||m[2],a:m.index,b:m.index+m[0].length});
  const cl=x=>x.replace(/\s+/g,' ').trim().replace(/^[-–•*_`>\s]+|[-–•*_`\s]+$/g,'').replace(/^["«“”]+(.*?)["»“”]+$/,'$1').trim().slice(0,400);
  const R={good:'',used:{},err:[],words:[],bl:[]};let e=null;
  M.forEach((x,i)=>{const raw=s.slice(x.b,i+1<M.length?M[i+1].a:s.length),v=cl(raw.trim().split(/\n\s*\n/)[0]);
    if(x.k==='GOOD')R.good=v;
    else if(x.k==='USED'){for(const q of v.matchAll(/\b([AaАа]?\d{1,3})\s*[=:–—-]\s*(good|partly|no)\b(?!\s*\|)/gi)){const id=q[1].toUpperCase().replace('А','A');if(UB[id])R.used[id]=q[2].toLowerCase();}}
    else if(x.k==='BLOCKS')R.bl=Object.keys(BLB).filter(id=>blS(id)&&v.split(';').some(q=>blHit(q,BLB[id])));
    else if(x.k==='ERROR'){e={sentence:v};R.err.push(e);}
    else if(x.k==='WORD'){const p=/^(.+?)\s+[—–-]\s+(.+)$/.exec(v);if(p&&/[A-Za-z]/.test(p[1]))R.words.push({w:p[1].trim().slice(0,60),tr:p[2].trim().slice(0,80)});}
    else if(e){if(x.k==='RIGHT')e.fixed=v;else if(x.k==='WHY')e.why=v;else if(x.k==='RU')e.ru=/[А-Яа-яЁё]/.test(v)?v:'';else if(x.k==='UNIT'){const q=/[AАaа]?\d{1,3}/.exec(v);const id=q?q[0].toUpperCase().replace('А','A'):'';e.unit=UB[id]?id:'';}}});
  /* mistakes without their RIGHT line must not disappear silently: «ERROR: none» is not a mistake */
  const lost=R.err.filter(x=>/[A-Za-z]{2}/.test(x.sentence)&&!/^(?:none|no|nothing|n\/a|no (?:\w+ )?(?:mistakes?|errors?).*)\W*$/i.test(x.sentence)&&!/[A-Za-z]/.test(x.fixed||'')).length;
  R.err=R.err.filter(x=>x.sentence&&x.fixed&&/[A-Za-z]/.test(x.sentence)&&/[A-Za-z]/.test(x.fixed)&&normBase(x.sentence)!==normBase(x.fixed)).slice(0,8);
  R.words=R.words.slice(0,6);R.lost=lost;R.ok=(M.some(x=>x.k==='REPORT'||x.k==='GOOD')||R.err.length>0)&&!(lost&&!R.err.length);return R;}
function tkImport(txt){
  const R=tkParse(txt);if(!R.ok)return null;const pd=tkPend()||{},un=(pd.un||[]).filter(id=>UB[id]);
  const base=un[0]||(UB[P.m.lastUnit]?P.m.lastUnit:U[0].id);
  R.h=fnv32(sjson([R.good,R.err.map(e=>[e.sentence,e.fixed])]));R.tp=pd.tp||'';
  R.err.forEach(e=>{e.id=myId(e);e.known=!!e.unit;e.unit=e.unit||base;});
  R.dup=tkList().some(x=>x.h===R.h);
  if(!R.dup){
    for(const id in R.used)if(R.used[id]!=='no'&&P.us[id]&&P.us[id].on){statAdd(id,'s',R.used[id]==='good'?3:2,2);touchUnit(id);}
    for(const e of R.err){if(e.known&&P.us[e.unit]&&P.us[e.unit].on)statAdd(e.unit,'s',1,1);myAdd(e,1);}
    P.m.wj=[...R.err.map(e=>({ts:Date.now(),u:e.known?e.unit:'',w:e.sentence,r:e.fixed,why:e.why||''})),...(P.m.wj||[])].slice(0,150);
    R.bl.forEach(blUse);P.m.tk=[{h:R.h,ts:Date.now(),tp:R.tp,n:R.err.length},...tkList()].slice(0,40);logDay('q');touchMeta();updateBadge();}
  tkPend(null);TK.txt='';TK.say=false;TK.sr={first:{},sayr:R.err.slice(0,SAYR_MAX).map(e=>({id:e.id,full:e.fixed,hl:sayRDiff(e.sentence,e.fixed),st:null,given:'',err:0}))};
  return R;}

/* ----- the page ----- */
/* a corrected sentence with its switch «в карточках» */
function myRowHTML(e){const u=UB[e.unit];
  return `<div class="my-r" data-myr="${esc(e.id)}"><div class="full"><span lang="en">${md(sayRDiff(e.sentence,e.fixed))}</span>${spkBtn(e.fixed)}</div><div class="small muted">Ты сказал: <span lang="en">${esc(e.sentence)}</span></div>${e.why?`<div class="small my-y">${esc(e.why)}</div>`:''}
   <div class="my-f">${u&&e.known!==false?`<a class="small" href="${unitHash(u)}">${esc(unitLabel(u))} · ${esc(u.r)}</a>`:'<span></span>'}${myBtn(e.id)}</div></div>`;}
const TK_WAVE='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/></svg>';
function vTalk(app){
  if(TK.res)return tkResult(app);
  const p=tkPend();
  if(p||TK.paste)return tkWait(app,p);
  if(!TK.tp)TK.tp=tkTopic();const ms=TK.tp==='pat'?tkMed(TK.med):null;if(!ms)TK.med=null;
  const cand=ms?[]:tkUnits();if(ms)TK.un=tkMedUnits(ms);else{if(!TK.un)TK.un=cand.slice(0,2);TK.un=TK.un.filter(id=>cand.includes(id));}
  const mi=ms?tkMedMist(ms):tkMist(),n=tkList().length;
  app.innerHTML=`<div class="kick">Говорение</div><h1>Разговор с Claude</h1>
  <p class="muted tk-lead">Claude говорит с тобой голосом и подводит к нужной грамматике. Ошибки из разговора вернутся сюда карточками.</p>
  <div class="panel tk">
   <h2 class="tk-q" id="tkQ1">О чём поговорим?</h2>
   <div class="chips tk-tp" role="group" aria-labelledby="tkQ1">${TK_TOPICS.map(t=>`<button class="chip ${TK.tp===t[0]?'on':''}" data-tkt="${t[0]}" aria-pressed="${TK.tp===t[0]}">${esc(t[1])}</button>`).join('')}</div>
   ${ms?`<div class="tk-med"><span class="small muted">Сценарий из «Медицинского английского»</span><b>${esc(ms.t)}</b><span class="small sit-u">${unitsShort(ms.units)}</span></div>`:''}
   ${cand.length?`<details class="tk-d" ${TK.dop?'open':''}><summary><span id="tkQ2">Что потренируем</span><b id="tkUn">${unitsShort(TK.un)}</b></summary><div class="tk-un" role="group" aria-labelledby="tkQ2">${cand.map(id=>`<button class="tk-u ${TK.un.includes(id)?'on':''}" data-tku="${esc(id)}" aria-pressed="${TK.un.includes(id)}"><i aria-hidden="true">${TK.un.includes(id)?IC.ok:''}</i><span><b>${esc(unitLabel(UB[id]))}</b> ${esc(tkShort(UB[id]))}</span></button>`).join('')}</div></details>`:''}
   ${mi.length?`<div class="tk-mi"><span class="small muted">Claude незаметно вернёт тебя к прошлым ошибкам:</span>${mi.map(j=>`<div class="diff small">${j.w?`<del>${esc(j.w)}</del> → `:''}<ins>${esc(j.r)}</ins></div>`).join('')}</div>`:''}
   <div class="tk-len"><span>Сколько</span><div class="seg">${[5,10].map(k=>`<button class="chip ${TK.len===k?'on':''}" data-tkl="${k}" aria-pressed="${TK.len===k}">${k} минут</button>`).join('')}</div></div>
   <div class="tk-go"><a class="btn pri big tk-main" id="tkGo" href="https://claude.ai/new" target="_blank" rel="noopener" data-primary>Скопировать и открыть Claude</a></div>
   <p class="small muted tk-note">Задание для Claude уже собрано под тебя, останется вставить его в чат. Нужен аккаунт Claude, разговор идёт в счёт его обычного лимита.</p>
  </div>
  <div class="row tk-foot"><button class="lnk" id="tkHave">У меня уже есть отчёт</button>${n?`<span class="small muted">Разговоров: ${n}</span>`:''}</div>`;
  $$('[data-tkt]',app).forEach(b=>b.addEventListener('click',()=>{TK.tp=b.dataset.tkt;if(TK.med&&TK.tp!=='pat'){TK.med=null;TK.un=null;vTalk(app);return;}tkSet(app,'[data-tkt]',x=>x.dataset.tkt===TK.tp);}));
  $$('[data-tkl]',app).forEach(b=>b.addEventListener('click',()=>{TK.len=+b.dataset.tkl;tkSet(app,'[data-tkl]',x=>+x.dataset.tkl===TK.len);}));
  $$('[data-tku]',app).forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.tku;if(TK.un.includes(id))TK.un=TK.un.filter(x=>x!==id);else TK.un=[...TK.un,id].slice(-2);
    tkSet(app,'[data-tku]',x=>TK.un.includes(x.dataset.tku));$$('[data-tku] i',app).forEach(i=>{i.innerHTML=TK.un.includes(i.parentNode.dataset.tku)?IC.ok:'';});$('#tkUn',app).innerHTML=unitsShort(TK.un)||'—';}));
  {const d=$('.tk-d',app);if(d)d.addEventListener('toggle',()=>{TK.dop=d.open;});}
  $('#tkGo',app).addEventListener('click',e=>tkOpen(e,{ts:Date.now(),tp:TK.tp,un:TK.un.slice(),len:TK.len,med:ms?ms.id:null}));
  $('#tkHave',app).addEventListener('click',()=>{TK.paste=true;vTalk(app);window.scrollTo(0,0);});
}
function tkSet(app,sel,f){$$(sel,app).forEach(x=>{const on=!!f(x);x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));});}
function tkOpen(e,p){const t=tkPrompt(p.tp,p.un,p.len,p.med);tkPend(p);TK.err='';
  if(!copyNow(t)){e.preventDefault();tkManual(t);}else toast('Задание скопировано, вставь его в чат Claude',3500);
  setTimeout(()=>{if(VIEW.r==='talk'&&!TK.res)vTalk($('#app'));},400);}
function tkWait(app,p){
  const pm=p&&p.tp==='pat'?tkMed(p.med):null;
  app.innerHTML=`<div class="kick">Говорение${p&&TKT[p.tp]?' · '+esc(pm?pm.t:TKT[p.tp][1]):''}</div><h1>${p?'Поговори и вернись с отчётом':'Вставь отчёт'}</h1>
  ${p?`<ol class="panel tk-steps"><li><b>Вставь задание в новый чат Claude и отправь</b><span class="small muted">Оно уже скопировано. Если открылся сайт, можно открыть приложение Claude.</span></li>
   <li><b>Нажми значок звуковой волны ${TK_WAVE} и говори</b><span class="small muted">Не бойся ошибок и пауз: Claude подождёт и поможет.</span></li>
   <li><b>В конце напиши в том же чате «Отчёт»</b><span class="small muted">Скопируй ответ целиком и вставь его ниже.</span></li></ol>`:`<p class="muted tk-lead">Подойдёт отчёт из любого разговора по нашему заданию.</p>`}
  <div class="panel tk-in"><label for="tkTxt"><b>Отчёт Claude</b></label>
   <textarea class="pr-in" id="tkTxt" placeholder="REPORT&#10;GOOD: …&#10;ERROR: …" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">${esc(TK.txt)}</textarea>
   <div class="res bad" id="tkErr" role="alert" ${TK.err?'':'hidden'}>${esc(TK.err)}</div>
   <div class="row"><button class="btn pri" id="tkAdd" data-primary>Разобрать отчёт</button>${navigator.clipboard&&navigator.clipboard.readText?'<button class="btn" id="tkPaste">Вставить</button>':''}</div></div>
  <div class="tk-more"><button class="lnk" id="tkForm">Claude ответил по-другому? Скопировать форму отчёта</button>${p?`<button class="lnk" id="tkAgain">Скопировать задание ещё раз</button>`:''}<button class="lnk" id="tkBack">${p?'Отменить и выбрать другую тему':'Назад к выбору темы'}</button></div>`;
  const inp=$('#tkTxt',app);inp.addEventListener('input',()=>{TK.txt=inp.value;});
  const run=()=>{TK.txt=inp.value;if(!inp.value.trim()){TK.err='Сначала вставь ответ Claude на слово «Отчёт».';}
    else{const R=tkImport(inp.value);if(R){TK.err='';TK.paste=false;TK.res=R;vTalk(app);window.scrollTo(0,0);return;}
      TK.err=(tkParse(inp.value).lost?'Нашёл ошибки, но без исправлений: нет строк RIGHT.':'Это не похоже на отчёт: не нашёл строк ERROR и RIGHT.')+' Нажми «Скопировать форму отчёта» ниже, отправь её в тот же чат и вставь новый ответ.';}
    const e=$('#tkErr',app);e.textContent=TK.err;e.hidden=false;scrollIntoComfort(e);};
  $('#tkAdd',app).addEventListener('click',run);
  const ps=$('#tkPaste',app);if(ps)ps.addEventListener('click',async()=>{try{const t=await navigator.clipboard.readText();if(!t.trim())throw 0;inp.value=t;TK.txt=t;if(tkParse(t).ok)run();else inp.focus();}catch(e){inp.focus();toast('Нажми на поле и выбери «Вставить»');}});
  const cp=(b,f)=>{const x=$(b,app);if(x)x.addEventListener('click',()=>{const t=f();if(copyNow(t))toast('Скопировано, вставь в чат Claude');else tkManual(t);});};
  cp('#tkForm',()=>'Write the report about our conversation. '+tkReportSpec(((p||{}).un||[]).filter(id=>UB[id])));cp('#tkAgain',()=>tkPrompt(p.tp,p.un,p.len,p.med));
  $('#tkBack',app).addEventListener('click',()=>{tkPend(null);TK.paste=false;TK.err='';TK.txt='';vTalk(app);window.scrollTo(0,0);});
}
function tkResult(app){const R=TK.res,n=R.err.length;
  const used=Object.entries(R.used).filter(([,v])=>v!=='no');
  app.innerHTML=`<div class="kick">Говорение${TKT[R.tp]?' · '+esc(TKT[R.tp][1]):''}</div><h1>${n?'Разбор разговора':'Чистый разговор!'}</h1>
  ${R.good?`<div class="pr-good tk-good">${esc(R.good)}</div>`:''}
  ${used.length?`<div class="chips tk-used">${used.map(([id,v])=>`<a class="chip" href="${unitHash(UB[id])}">${esc(unitLabel(UB[id]))}: ${v==='good'?'звучит верно':'ещё не всегда'}</a>`).join('')}</div>`:''}
  ${R.bl.length?`<div class="chips tk-used">${R.bl.map(id=>`<a class="chip" href="#blocks">${esc(BLB[id].t)} ✓</a>`).join('')}</div>`:''}
  ${R.lost?`<div class="box small">Ещё ${plural(R.lost,'ошибка','ошибки','ошибок')} без исправления в отчёте, их добавить не получилось.</div>`:''}
  ${R.dup?'<div class="box small">Этот отчёт уже был добавлен, второй раз он не считается.</div>':''}
  ${n?`<div class="panel tk-errs"><h2 class="tk-q">${plural(n,'ошибка','ошибки','ошибок')} → карточки</h2><p class="small muted">Первый раз придут завтра. Лишнюю можно убрать.</p>${R.err.map(myRowHTML).join('')}${TK.say?'':'<button class="btn tk-say" id="tkSay">Повторить исправленное вслух</button>'}</div>${TK.say?sayRHTML(TK.sr):''}`:`<p class="muted tk-lead">${R.good?'':'Claude не нашёл ошибок. '}В следующий раз возьми тему посложнее или тренируй новую грамматику.</p>`}
  ${R.words.length?`<div class="panel tk-words"><h2 class="tk-q">Полезные фразы</h2>${R.words.map((w,i)=>`<div class="tk-w"><span><b lang="en">${esc(w.w)}</b><span class="small muted">${esc(w.tr)}</span></span><button class="btn ghost" data-tkw="${i}" ${glFind(w.w)?'disabled':''}>${glFind(w.w)?'В словаре':'В словарь'}</button></div>`).join('')}</div>`:''}
  <div class="row tk-end"><button class="btn pri" id="tkNew">Новый разговор</button><a class="btn ghost" href="#home">На главную</a></div>`;
  myRowsBind(app,R.err);if(n&&TK.say)bindSayR(app,TK.sr);
  const sy=$('#tkSay',app);if(sy)sy.addEventListener('click',()=>{TK.say=true;tkResult(app);const x=$('#sayR',app);if(x)x.scrollIntoView({block:'start'});});
  $$('[data-tkw]',app).forEach(b=>b.addEventListener('click',()=>{const w=R.words[+b.dataset.tkw];glSave({w:w.w,tr:w.tr});b.disabled=true;b.textContent='В словаре';}));
  $('#tkNew',app).addEventListener('click',()=>{TK.res=null;TK.tp=null;TK.un=null;TK.med=null;vTalk(app);window.scrollTo(0,0);});
}
