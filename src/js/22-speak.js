/* ================= «Скажи своё»: free production checked by Claude ================= */
const SMP={api:null,ready:false,denied:false,ctl:null};
function aiOK(){return SMP.ready?(!!SMP.api&&!SMP.denied):window.EGU_SITE?!!siteKey():!!(window.claude&&typeof window.claude.use==='function');}
let PR=null;
async function initSample(){const cl=window.claude;if(!cl||typeof cl.use!=='function'){if(window.EGU_SITE){SMP.site=true;if(siteKey())SMP.api=siteSample();}SMP.ready=true;prRefresh();return;}try{SMP.api=await cl.use('sample');}catch(e){SMP.api=null;}SMP.ready=true;prRefresh();if(!SMP.api){const p0=P.m.plan;sitePlanReset();if(p0&&!P.m.plan&&(VIEW.r==='home'||(VIEW.r==='plan'&&!PLC)))render();}}
function prRefresh(){const sg=$('#seGo');if(sg)sg.textContent=aiOK()?'Проверить с '+aiName():'Сравнить с образцом';if(VIEW.r==='unit'&&VIEW.tab==='speak'&&PR&&PR.phase!=='busy'){const tab=$('#tab');const u=UB[VIEW.uid];if(tab&&u)tabSpeak(u,tab);}else if(VIEW.r==='plan'&&PLC&&PLC.uid&&PR&&PR.phase!=='busy'){const b=$('#planBox');const u=UB[PLC.uid];if(b&&u)tabSpeak(u,b);}}
function smpErr(e){const c=e&&e.code;
  if(c==='bad_model')return 'Сервис ИИ не знает такую модель. Впиши актуальную в Настройках → «Модель».';if(c==='bad_key')return 'Ключ ИИ не подошёл. Проверь его в Настройках.';if(c==='no_key')return 'Добавь ключ ИИ в Настройках.';if(c==='no_credit')return 'На аккаунте сервиса ИИ закончился баланс или дневной лимит.';if(c==='overloaded')return 'Claude сейчас перегружен. Попробуй через минуту.';if(c==='network')return 'Нет связи с Claude — проверь интернет.';
  if(c==='not_granted'||c==='sampling_disabled'||c==='not_declared'||c==='capability_disabled'||c==='capability_removed'){SMP.denied=true;return 'Доступ к Claude для тренажёра не разрешён. Обнови страницу и нажми «Разрешить», когда Claude спросит.';}
  return c==='rate_limited'?'Слишком много запросов или закончился лимит Claude. Попробуй чуть позже.':c==='session_expired'?'Нужно заново войти в Claude.':c==='invalid_json'?'Ответ пришёл в неожиданном виде. Нажми кнопку ещё раз.':c==='refused'?'Claude не стал отвечать на этот текст. Измени его и попробуй снова.':c==='prompt_too_large'?'Текст слишком длинный. Сократи его.':'Не удалось связаться с Claude. Попробуй ещё раз.';}
const DRAFT='egu5.draft.';
function prDraft(uid,v){try{if(v==null)return localStorage.getItem(DRAFT+uid)||'';if(v)localStorage.setItem(DRAFT+uid,v);else localStorage.removeItem(DRAFT+uid);}catch(e){return '';}}
function aboutMe(){return (P.m.about!=null?P.m.about:'Студент-медик из Алматы, родной язык русский, английский на уровне A2–B1.').slice(0,400);}
function unitBrief(u){
  const pts=u.p.map(p=>'- '+plain(p.h)+': '+(p.d||[]).map(plain).join(' ')).join('\n').slice(0,1800);
  const ex=u.p.flatMap(p=>p.e.map(x=>plain(x[0]))).slice(0,6).join(' | ');
  return `Unit ${u.id}: "${plain(u.t)}" (по-русски: ${plain(u.r)}). Section: ${plain(u.s)}.\nKey idea (Russian): ${plain(u.k)}\nForms: ${(u.f||[]).map(plain).join(' ; ')}\nRules (Russian):\n${pts}\nExamples: ${ex}`;
}
function unitIndexList(){return U.map(u=>u.id+' — '+plain(u.t)).join('\n');}
function prState(u){if(!PR||PR.uid!==u.id){const us=P.us[u.id]||{};PR={uid:u.id,task:us.pt||null,text:prDraft(u.id),res:null,phase:'idle',err:'',lvl:PR&&PR.lvl||'normal',status:''};}return PR;}
function tabSpeak(u,tab){
  const s=prState(u);const us=P.us[u.id]||{};const hist=(Array.isArray(us.sp)?us.sp:[]).slice(0,5);
  const can=!!SMP.api&&!SMP.denied;
  let h=`<div class="panel pr"><div class="pr-h"><h3>Скажи своё</h3><span class="tag ${esc(u.lv)}">${esc(u.lv)}</span></div>
   <p class="muted small" style="margin:4px 0 12px">Claude даёт задание по теме юнита, ты отвечаешь 3–5 своими предложениями (можно голосом), а Claude проверяет: исправляет ошибки, объясняет их по-русски и показывает, как сказал бы носитель. Ошибки попадают в «Слабые места», их можно превратить в карточки.</p>`;
  if(!SMP.ready)h+=`<div class="box small muted">Подключаю Claude…</div>`;
  else if(!can)h+=`<div class="box">${SMP.denied?'Доступ к Claude для тренажёра не разрешён. Обнови страницу и нажми «Разрешить», когда Claude спросит.':(SMP.site?'Чтобы Claude давал задания и проверял ответы, добавь свой ключ ИИ (Gemini — бесплатно, Claude, OpenAI или OpenRouter) в <a href="#prefs">Настройках</a>. Без ключа можно писать ответы как тренировку, но без проверки.':'Проверка работает, когда тренажёр открыт в Claude — на сайте claude.ai или в приложении.')}</div>`;
  if(s.task){const T=s.task;
    h+=`<div class="pr-task"><div class="small muted">Задание${T.free?'':' · '+esc(T.goal||'')}</div><p class="pr-q">${esc(T.task)}</p>
      ${(T.starters||[]).length?`<div class="chips pr-st">${T.starters.map((x,i)=>`<button class="chip" data-st="${i}" title="Вставить в ответ">${esc(x)}</button>`).join('')}</div>`:''}
      ${(T.words||[]).length?`<div class="pr-w small">${T.words.map(w=>`<span>${esc(w)}</span>`).join('')}</div>`:''}</div>`;}
  else h+=`<div class="pr-empty"><p style="margin:0 0 10px">Получи задание — или сразу напиши что-нибудь своё на тему юнита.</p></div>`;
  h+=`<div class="pr-ctl row" style="margin:10px 0"><span class="small muted">Сложность:</span><div class="seg">${[['easy','легче'],['normal','обычно'],['hard','сложнее']].map(([k,l])=>`<button class="chip ${s.lvl===k?'on':''}" data-lv="${k}">${l}</button>`).join('')}</div>
     <button class="btn" id="prTask" ${can&&s.phase!=='busy'?'':'disabled'}>${s.task?'Другое задание':'Получить задание'}</button>${s.task&&!s.task.free?'<button class="btn ghost" id="prFree">Свободная тема</button>':''}</div>
   <textarea id="prIn" class="pr-in" placeholder="Напиши ответ по-английски: 3–5 предложений…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">${esc(s.text)}</textarea>
   <div class="miclive" id="mlive"></div>
   <div class="row" style="margin-top:8px"><button class="btn pri" id="prChk" ${can&&s.phase!=='busy'?'':'disabled'}>Проверить</button>${D.api?`<button class="ico mic" id="prMic" title="Сказать вслух" aria-label="Сказать вслух">${IC.mic}</button>`:''}<span class="small muted" id="prCnt"></span></div>
   <div id="prSt" class="pr-st2" ${s.phase==='busy'||s.err?'':'hidden'}>${s.phase==='busy'?`<span class="spin"></span><span id="prStT">${esc(s.status||'Claude думает…')}</span><button class="btn ghost" id="prStop">Стоп</button>`:`<span class="bad-t">${esc(s.err)}</span>`}</div>
   <div id="prRes">${s.res?prResultHTML(s,u):''}</div></div>`;
  if(hist.length)h+=`<div class="panel" style="margin-top:14px"><h4 style="margin:0 0 8px">Твои попытки по этому юниту</h4>${hist.map(x=>`<div class="pr-hi"><b class="${x.score>=85?'ok-t':x.score>=60?'warn-t':'bad-t'}">${x.score}</b><span class="small">${esc(x.t||'Свободная тема')}</span><span class="small muted">${new Date(x.ts).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span></div>`).join('')}</div>`;
  tab.innerHTML=h;
  const inp=$('#prIn',tab);const cnt=$('#prCnt',tab);
  const upd=()=>{const n=(inp.value.match(/[A-Za-z’'-]+/g)||[]).length;const ss=(inp.value.match(/[.!?]+(\s|$)/g)||[]).length;cnt.textContent=n?`${n} слов · ${ss||1} предл.`:'';};
  upd();inp.addEventListener('input',()=>{s.text=inp.value;prDraft(u.id,inp.value);upd();});
  $$('[data-lv]',tab).forEach(b=>b.addEventListener('click',()=>{s.lvl=b.dataset.lv;tabSpeak(u,tab);}));
  $$('[data-st]',tab).forEach(b=>b.addEventListener('click',()=>{const t=s.task.starters[+b.dataset.st]||'';const v=inp.value;inp.value=(v&&!/\s$/.test(v)?v+' ':v)+t+(/[.!?…]$/.test(t)?' ':' ');s.text=inp.value;prDraft(u.id,inp.value);upd();inp.focus();}));
  const tb=$('#prTask',tab);if(tb)tb.addEventListener('click',()=>prGetTask(u,tab));
  const fb=$('#prFree',tab);if(fb)fb.addEventListener('click',()=>{s.task={free:1,task:'Свободная тема: напиши 3–5 предложений о своей жизни, учёбе или планах, используя грамматику этого юнита.',goal:plain(u.r),starters:[],words:[]};s.res=null;tabSpeak(u,tab);});
  const cb=$('#prChk',tab);if(cb)cb.addEventListener('click',()=>prCheck(u,tab));
  const st=$('#prStop',tab);if(st)st.addEventListener('click',()=>{try{SMP.ctl&&SMP.ctl.abort();}catch(e){}});
  const mic=$('#prMic',tab);if(mic)mic.addEventListener('click',()=>micClick(mic,inp));
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();prCheck(u,tab);}});
  prBindResult(s,u,tab);
}
function prRender(u){if(VIEW.r==='unit'&&VIEW.uid===u.id&&VIEW.tab==='speak'){const t=$('#tab');if(t)tabSpeak(u,t);}else if(VIEW.r==='plan'&&PLC&&PLC.uid===u.id){const b=$('#planBox');if(b)tabSpeak(u,b);}}
function prBusy(s,u,tab,msg){s.phase='busy';s.err='';s.status=msg;tabSpeak(u,tab);}
function prStatus(msg){const el=$('#prStT');if(el)el.textContent=msg;if(PR)PR.status=msg;}
async function prGetTask(u,tab){
  const s=prState(u);if(!SMP.api)return;
  const recent=((P.us[u.id]||{}).ptl||[]).slice(0,6);
  const lvl={easy:'easy: simple everyday situation, 3 sentences, very common words',normal:'normal: 3–5 sentences, everyday or study situation',hard:'harder: 4–6 sentences, a richer situation that needs the grammar several times and maybe a contrast with a similar form'}[s.lvl];
  const prompt=`You are an experienced, encouraging English teacher. Your student is Russian-speaking. About the student: ${aboutMe()}

Today's grammar topic (from "English Grammar in Use"):
${unitBrief(u)}

Write ONE short writing/speaking task that makes the student produce sentences of their OWN that naturally need this grammar (ideally 3+ times). Make it personal and realistic: daily life, university and medical studies, family, friends, Almaty, travel, plans, hobbies — vary it. The student will answer in English.
Difficulty: ${lvl}.
Do not repeat these recent tasks: ${recent.length?recent.map(x=>'«'+x+'»').join('; '):'(none)'}.

Reply with only JSON, no other text:
{"task":"the task in Russian, 1–2 sentences, addressed to the student with «ты»","goal":"which grammar to use, in Russian, max 8 words","starters":["2–4 short English sentence beginnings that use the target grammar"],"words":["3–6 useful English words or phrases with Russian translation, format: word — перевод"]}`;
  SMP.ctl=new AbortController();prBusy(s,u,tab,'Claude придумывает задание…');
  try{
    const j=await SMP.api.json(prompt,{modelTier:'quick',cache:false,signal:SMP.ctl.signal});
    const T={task:String(j&&j.task||'').trim(),goal:String(j&&j.goal||'').trim(),starters:(Array.isArray(j&&j.starters)?j.starters:[]).map(String).filter(Boolean).slice(0,4),words:(Array.isArray(j&&j.words)?j.words:[]).map(String).filter(Boolean).slice(0,6)};
    if(!T.task)throw{code:'invalid_json'};
    s.task=T;s.res=null;s.phase='idle';
    const us=P.us[u.id]||(P.us[u.id]={});us.pt=T;us.ptl=[T.task.slice(0,90),...(us.ptl||[])].slice(0,8);touchUnit(u.id);
  }catch(e){s.phase='idle';s.err=e&&e.code==='cancelled'?'':smpErr(e);}
  prRender(u);
}
function prSan(j,text){
  const str=x=>typeof x==='string'?x.trim():'';
  const errs=(Array.isArray(j&&j.errors)?j.errors:[]).map(e=>({wrong:str(e&&e.wrong),right:str(e&&e.right),why:str(e&&e.why),unit:e&&e.unit!=null?String(e.unit).replace(/^unit\s*/i,'').toUpperCase().replace(/^A(\d)$/,'A$1'):'',target:!!(e&&e.target),sentence:str(e&&e.sentence),fixed:str(e&&e.fixed)})).filter(e=>e.wrong||e.right).slice(0,20);
  errs.forEach(e=>{if(!UB[e.unit])e.unit='';});
  let score=Math.round(Number(j&&j.score));if(!isFinite(score))score=0;score=Math.max(0,Math.min(100,score));
  const tg=['good','partly','no'].includes(j&&j.target_ok)?j.target_ok:'partly';
  return{score,target_ok:tg,target_note:str(j&&j.target_note),corrected:str(j&&j.corrected)||text,natural:str(j&&j.natural),errors:errs,good:str(j&&j.good),tip:str(j&&j.tip),text};
}
async function prCheck(u,tab){
  const s=prState(u);if(!SMP.api)return;
  const text=($('#prIn',tab)||{}).value||s.text||'';s.text=text;
  if((text.match(/[A-Za-z]+/g)||[]).length<4){s.err='Напиши хотя бы одно-два полных предложения по-английски.';tabSpeak(u,tab);return;}
  const task=s.task?s.task.task:'Свободная тема: несколько предложений о себе с грамматикой юнита.';
  const prompt=`You are a careful, kind English teacher checking a written answer of a Russian-speaking student. About the student: ${aboutMe()}

Grammar topic of the lesson:
${unitBrief(u)}

Task given to the student (Russian): ${task}

Student's answer:
"""
${text.slice(0,3000)}
"""

How to check:
1. Find every real mistake: grammar, word choice, word order, spelling, articles, prepositions, and punctuation only when it matters. Do NOT flag correct British or American variants, contractions, or acceptable informal style. Do not invent mistakes; if the text is correct, return an empty list.
2. For each mistake give: "wrong" — the smallest wrong fragment exactly as the student wrote it; "right" — its correction; "why" — a clear explanation in simple Russian (1–2 sentences) that names the rule; "unit" — the number of the unit from the list below whose rule this mistake breaks (string like "69" or "A6", or null if none fits); "target" — true if it is about this lesson's grammar; "sentence" — the student's whole original sentence containing it; "fixed" — that whole sentence fully corrected.
3. Judge specifically how the student used this lesson's grammar (used correctly / partly / not used at all) and say it in Russian.
4. "corrected" = the student's full text with minimal corrections (keep their words and ideas). "natural" = how a native speaker would naturally say the same, at B1 level, same meaning, short.
5. "score" 0–100: accuracy plus task completion (correct and complete answer ≈ 90–100; a few small slips ≈ 70–85; many mistakes or task not done ≈ below 60). If the answer is not in English, or empty, score 0 and explain in target_note.

Units of the book (number — title):
${unitIndexList()}

Reply with only JSON, no other text:
{"score":85,"target_ok":"good|partly|no","target_note":"...","corrected":"...","natural":"...","errors":[{"wrong":"...","right":"...","why":"...","unit":"12","target":true,"sentence":"...","fixed":"..."}],"good":"one sentence in Russian: what was done well","tip":"one concrete tip in Russian for next time"}`;
  SMP.ctl=new AbortController();prBusy(s,u,tab,'Claude проверяет текст… обычно 10–40 секунд');
  try{
    const j=await SMP.api.json(prompt,{modelTier:'default',signal:SMP.ctl.signal,onText:()=>prStatus('Claude пишет разбор…')});
    const R=prSan(j,text);s.res=R;s.phase='idle';s.added=false;
    prSave(u,s,R);
    if(VIEW.r==='plan'&&PLC&&PLC.uid===u.id)planDone(PLC.i);
  }catch(e){s.phase='idle';s.err=e&&e.code==='cancelled'?'':smpErr(e);}
  prRender(u);
  const r=$('#prRes');if(r&&s.res)r.scrollIntoView({behavior:'smooth',block:'start'});
}
function prSave(u,s,R){
  const us=P.us[u.id]||(P.us[u.id]={});
  us.sp=[{ts:Date.now(),score:R.score,t:s.task&&!s.task.free?s.task.task.slice(0,90):''},...(Array.isArray(us.sp)?us.sp:[])].slice(0,6);
  statAdd(u.id,'s',R.target_ok==='good'?3:R.target_ok==='partly'?2:1,2);
  const touched=new Set([u.id]);
  for(const e of R.errors){if(e.unit&&e.unit!==u.id){statAdd(e.unit,'s',1,1);touched.add(e.unit);}}
  if(!us.on)us.on=1;
  P.m.wj=[...R.errors.map(e=>({ts:Date.now(),u:e.unit||u.id,w:e.wrong,r:e.right,why:e.why})),...(P.m.wj||[])].slice(0,150);
  touched.forEach(id=>touchUnit(id));logDay('q');
}
function prResultHTML(s,u){
  const R=s.res;const cls=R.score>=85?'ok':R.score>=60?'mid':'bad';
  const tgt={good:['ok','Тема юнита использована верно'],partly:['mid','Тема юнита — частично'],no:['bad','Тема юнита не использована']}[R.target_ok];
  const changed=normBase(R.corrected)!==normBase(R.text);
  const mine=R.errors.filter(e=>e.sentence&&e.fixed&&normBase(e.sentence)!==normBase(e.fixed));
  let h=`<div class="pr-r"><div class="pr-score ${cls}"><b>${R.score}</b><span>/100</span></div><div><div class="res ${tgt[0]}" style="margin:0 0 6px">${esc(tgt[1])}</div>${R.target_note?`<div class="small">${esc(R.target_note)}</div>`:''}</div></div>`;
  if(changed)h+=`<h4 class="pr-h4">Твой текст с исправлениями</h4><div class="diff pr-diff">${diffHTML(R.text,R.corrected)}</div>`;
  if(R.errors.length){h+=`<h4 class="pr-h4">Ошибки · ${R.errors.length}</h4>`+R.errors.map(e=>{const eu=UB[e.unit];return `<div class="pr-e"><div class="diff"><del>${esc(e.wrong||'—')}</del> → <ins>${esc(e.right||'—')}</ins>${e.target?' <span class="tag">тема юнита</span>':''}</div>${e.why?`<div class="small">${esc(e.why)}</div>`:''}${eu&&eu.id!==u.id?`<a class="small" href="${unitHash(eu)}">${esc(unitLabel(eu))} · ${esc(eu.t)} →</a>`:''}</div>`;}).join('');}
  else h+=`<div class="res ok" style="margin-top:12px">${IC.ok} Ошибок не найдено — отлично!</div>`;
  if(R.natural)h+=`<h4 class="pr-h4">Как сказал бы носитель</h4><div class="full"><span>${esc(R.natural)}</span>${spkBtn(R.natural)}</div>`;
  if(R.good)h+=`<div class="pr-good small"><b>Хорошо:</b> ${esc(R.good)}</div>`;
  if(R.tip)h+=`<div class="pr-tip small"><b>Совет:</b> ${esc(R.tip)}</div>`;
  h+=`<div class="row" style="margin-top:14px">${mine.length?`<button class="btn pri" id="prCards" ${s.added?'disabled':''}>${s.added?'Добавлено в карточки ✓':`Ошибки → в мои карточки · ${mine.length}`}</button>`:''}${VIEW.r==='plan'?planNextBtn():''}<button class="btn" id="prNew">Новое задание</button><button class="btn ghost" id="prRedo">Исправить и проверить снова</button></div>`;
  return h;
}
function prBindResult(s,u,tab){
  const R=s.res;if(!R)return;bindPlanNext(tab);
  const ca=$('#prCards',tab);if(ca)ca.addEventListener('click',()=>{
    const t=today();let n=0;const touched=new Set();
    for(const e of R.errors){if(!e.sentence||!e.fixed||normBase(e.sentence)===normBase(e.fixed))continue;
      const uid=e.unit||u.id;const us=P.us[uid]||(P.us[uid]={});us.my=us.my||[];
      const id='my'+fnv32(e.sentence+'|'+e.fixed);if(us.my.some(m=>m.id===id))continue;
      const x=(e.why?e.why+' ':'')+'('+e.wrong+' → '+e.right+')';
      us.my.push({id,f:e.sentence,a:[e.fixed],x});if(us.my.length>60)us.my.shift();
      us.on=1;regMy(uid,{my:[{id,f:e.sentence,a:[e.fixed],x}]});P.c[id]=[t,0,230,0,0,t];n++;touched.add(uid);}
    touched.forEach(id=>touchUnit(id));s.added=true;tabSpeak(u,tab);updateBadge();
    toast(n?`Добавлено ${plural(n,'карточка','карточки','карточек')} — они уже в «Повторении»`:'Эти ошибки уже есть в карточках');});
  const nw=$('#prNew',tab);if(nw)nw.addEventListener('click',()=>{s.res=null;s.text='';prDraft(u.id,'');prGetTask(u,tab);});
  const rd=$('#prRedo',tab);if(rd)rd.addEventListener('click',()=>{s.res=null;tabSpeak(u,tab);const i=$('#prIn',tab);if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}});
}

