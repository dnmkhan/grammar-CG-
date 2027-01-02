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
/* three screens, as in every step of a topic: the start, the task with the answer on a clean screen, the result with the next step */
function tabSpeak(u,tab){const s=prState(u),can=!!SMP.api&&!SMP.denied;tab.dataset.pr='';if(s.res)return prResult(s,u,tab);if(s.open&&s.task)return prWrite(s,u,tab,can);
  const us=P.us[u.id]||{},hist=(Array.isArray(us.sp)?us.sp:[]).slice(0,5),busy=s.phase==='busy',T=s.task,nokey=SMP.ready&&!can;
  const top=can?(T?`<div class="pr-task"><div class="small muted">Твоё задание</div><p class="pr-q">${nbs(esc(T.task))}</p></div>`:`<div class="seg lmode" role="group" aria-label="Сложность">${[['easy','легче'],['normal','обычно'],['hard','сложнее']].map(([k,l])=>`<button class="chip ${s.lvl===k?'on':''}" type="button" data-lv="${k}" aria-pressed="${s.lvl===k}">${l}</button>`).join('')}</div>`):'';
  const say=nokey?SMP.denied?'Доступ к Claude для тренажёра не разрешён. Обнови страницу и нажми «Разрешить», когда Claude спросит.':SMP.site?'Расскажи о себе по-английски и используй правило этой темы в каждом предложении. Потом проверишь себя.':'Расскажи о себе по-английски и используй правило этой темы. Ошибки исправит Claude, когда тренажёр открыт на claude.ai или в приложении.'
    :`${esc(aiName())} даст задание по теме. Ответишь своими словами, голосом или текстом, он исправит ошибки и объяснит их. Потом они вернутся карточками.`;
  const btn=can?`<button class="btn pri big" id="${T?'prGo':'prTask'}" type="button" data-primary ${busy?'disabled':''}>${T?'Продолжить':'Получить задание'}</button>`:nokey?'<button class="btn pri big" id="prFree" type="button" data-primary>Начать</button>':'<button class="btn pri big" type="button" disabled>Подключаю Claude…</button>';
  tab.innerHTML=`<div class="stc stg pr">${tl('talk')}<div class="stc-t"><h2>Речь</h2><p class="muted">3–5 предложений, около 5 минут</p></div>${top}<p class="stc-p">${say}</p>${btn}${prStHTML(s)}
   <div class="stc-f">${can&&T?`<button class="lnk" id="prTask" type="button" ${busy?'disabled':''}>Другое задание</button>`:''}${nokey?SMP.site&&!SMP.denied?'<a class="lnk" href="#prefs" data-key>Подключить проверку ИИ</a>':'':'<button class="lnk" id="prFree" type="button">Своя тема</button>'}</div>
   ${more('Прошлые ответы',hist.length,hist.map(x=>`<div class="pr-hi"><b>${x.score}</b><span class="small">${esc(x.t||'Своя тема')}</span><span class="small muted">${new Date(x.ts).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span></div>`).join(''))}</div>`;
  $$('[data-lv]',tab).forEach(b=>b.addEventListener('click',()=>{s.lvl=b.dataset.lv;tabSpeak(u,tab);}));prCtl(s,u,tab);
  const go=$('#prGo',tab);if(go)go.addEventListener('click',()=>{s.open=1;tabSpeak(u,tab);});}
const prStHTML=s=>`<div id="prSt" class="pr-st2" role="status" ${s.phase==='busy'||s.err?'':'hidden'}>${s.phase==='busy'?`<span class="spin"></span><span id="prStT">${esc(s.status||'Claude думает…')}</span><button class="btn ghost" id="prStop" type="button">Стоп</button>`:`<span class="bad-t">${esc(s.err)}</span>`}</div>`;
function prCtl(s,u,tab){const on=(q,f)=>{const b=$(q,tab);if(b)b.addEventListener('click',f);};
  on('#prTask',()=>prGetTask(u,tab));on('#prStop',()=>{try{SMP.ctl&&SMP.ctl.abort();}catch(e){}});
  on('#prFree',()=>{s.task={free:1,task:'Напиши 3–5 предложений о своей жизни, учёбе или планах. Используй грамматику этой темы.',goal:plain(u.r),starters:[],words:[]};s.res=null;s.open=1;tabSpeak(u,tab);});}
/* the task and the answer */
function prWrite(s,u,tab,can){const T=s.task,busy=s.phase==='busy';tab.dataset.pr='w';
  tab.innerHTML=`<div class="sess"><div class="prog">${FXX}<span>${esc(unitLabel(u))}</span><span class="pr-cnt" id="prCnt"></span></div><div class="fc prw"><div class="ty"><span>${T.free?'Своя тема':'Задание'}</span></div><div class="fr fr-rq pr-q">${nbs(esc(T.task))}</div>${T.goal?`<div class="ruh">${nbs(esc(T.goal))}</div>`:''}
    ${(T.starters||[]).length?`<div class="chips pr-st">${T.starters.map((x,i)=>`<button class="chip" type="button" lang="en" data-st="${i}" title="Вставить в ответ">${esc(x)}</button>`).join('')}</div>`:''}
    <textarea id="prIn" class="pin pr-in" placeholder="Напиши ответ по-английски…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">${esc(s.text)}</textarea>
    ${(T.words||[]).length?more('Полезные слова',T.words.length,`<div class="pr-w">${T.words.map(w=>`<span>${rich(w)}</span>`).join('')}</div>`):''}
    ${prStHTML(s)}<div class="act">${can?`<button class="btn pri big" id="prChk" type="button" ${busy?'disabled':''}>Проверить</button>`:'<button class="btn pri big" id="prKeep" type="button">Готово</button>'}${D.api?`<button class="ico mic" id="prMic" type="button" title="Сказать вслух" aria-label="Сказать вслух">${IC.mic}</button>`:''}</div></div></div>`;
  const inp=$('#prIn',tab),cnt=$('#prCnt',tab),upd=()=>{const n=(inp.value.match(/[A-Za-z’'-]+/g)||[]).length;cnt.textContent=n?plural(n,'слово','слова','слов'):'';};
  upd();inp.addEventListener('input',()=>{s.text=inp.value;prDraft(u.id,inp.value);upd();});
  $$('[data-st]',tab).forEach(b=>b.addEventListener('click',()=>{const t=T.starters[+b.dataset.st]||'',v=inp.value;inp.value=(v&&!/\s$/.test(v)?v+' ':v)+t+' ';s.text=inp.value;prDraft(u.id,inp.value);upd();inp.focus();}));
  prCtl(s,u,tab);const on=(q,f)=>{const b=$(q,tab);if(b)b.addEventListener('click',f);};
  on('#prChk',()=>prCheck(u,tab));on('#prMic',()=>micClick($('#prMic',tab),inp));on('#prKeep',()=>{if((inp.value.match(/[A-Za-z]+/g)||[]).length<4){toast('Напиши хотя бы одно-два полных предложения');return;}prKeep(s,u,tab);});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&can){e.preventDefault();prCheck(u,tab);}});}
/* written without a check: the learner compares it with the rule himself, the step is done. us.wr = the day */
function prKeep(s,u,tab){const us=P.us[u.id]||(P.us[u.id]={}),plan=VIEW.r==='plan'&&PLC&&PLC.uid===u.id;us.wr=today();touchUnit(u.id);s.open=0;if(plan)planDone(PLC.i);const k=stgAfter(u,'speak');tab.dataset.pr='';
  tab.innerHTML=finHTML({p:null,t:'Готово!',l:'Теперь проверь себя: грамматика темы есть в каждом предложении?',a:`${plan?planNextBtn():`<button class="btn pri big" id="prNextSt" type="button" data-primary>${stgLabel(u,k)}</button>`}<button class="btn" id="prRedo" type="button">Исправить ответ</button>`,m:more('Твой ответ','',`<div class="full"><span lang="en">${nbs(esc(s.text))}</span></div>`,true)+more('Правило коротко','',`<div class="sumc"><p>${rich(u.k)}</p>${u.f.length?fmlHTML(u,2):''}</div>`,true)});
  bindPlanNext(tab);stgSync(u);window.scrollTo(0,0);const n=$('#prNextSt',tab);if(n)n.addEventListener('click',()=>stgGo(u,k));$('#prRedo',tab).addEventListener('click',()=>{s.open=1;tabSpeak(u,tab);});}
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
    s.task=T;s.res=null;s.open=1;s.phase='idle';
    const us=P.us[u.id]||(P.us[u.id]={});us.pt=T;us.ptl=[T.task.slice(0,90),...(us.ptl||[])].slice(0,8);touchUnit(u.id);
  }catch(e){s.phase='idle';s.err=e&&e.code==='cancelled'?'':smpErr(e);}
  prRender(u);
}
function prSan(j,text){
  const str=x=>typeof x==='string'?x.trim():'';
  const errs=(Array.isArray(j&&j.errors)?j.errors:[]).map(e=>({wrong:str(e&&e.wrong),right:str(e&&e.right),why:str(e&&e.why),unit:e&&e.unit!=null?String(e.unit).replace(/^unit\s*/i,'').toUpperCase().replace(/^A(\d)$/,'A$1'):'',target:!!(e&&e.target),sentence:str(e&&e.sentence),fixed:str(e&&e.fixed),ru:str(e&&e.ru)})).filter(e=>e.wrong||e.right).slice(0,20);
  errs.forEach(e=>{if(!UB[e.unit])e.unit='';});
  let score=Math.round(Number(j&&j.score));if(!isFinite(score))score=0;score=Math.max(0,Math.min(100,score));
  const tg=['good','partly','no'].includes(j&&j.target_ok)?j.target_ok:'partly';
  return{score,target_ok:tg,target_note:str(j&&j.target_note),corrected:str(j&&j.corrected)||text,natural:str(j&&j.natural),errors:errs,good:str(j&&j.good),tip:str(j&&j.tip),text};
}
async function prCheck(u,tab){
  const s=prState(u);if(!SMP.api)return;
  const text=($('#prIn',tab)||{}).value||s.text||'';s.text=text;
  if((text.match(/[A-Za-z]+/g)||[]).length<4){s.err='Напиши хотя бы одно-два полных предложения по-английски.';tabSpeak(u,tab);return;}
  const task=s.task?s.task.task:'Своя тема: несколько предложений о себе с грамматикой этой темы.';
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
2. For each mistake give: "wrong" — the smallest wrong fragment exactly as the student wrote it; "right" — its correction; "why" — a clear explanation in simple Russian (1–2 sentences) that names the rule; "unit" — the number of the unit from the list below whose rule this mistake breaks (string like "69" or "A6", or null if none fits); "target" — true if it is about this lesson's grammar; "sentence" — the student's whole original sentence containing it; "fixed" — that whole sentence fully corrected; "ru" — a natural Russian translation of the fixed sentence.
3. Judge specifically how the student used this lesson's grammar (used correctly / partly / not used at all) and say it in Russian.
4. "corrected" = the student's full text with minimal corrections (keep their words and ideas). "natural" = how a native speaker would naturally say the same, at B1 level, same meaning, short.
5. "score" 0–100: accuracy plus task completion (correct and complete answer ≈ 90–100; a few small slips ≈ 70–85; many mistakes or task not done ≈ below 60). If the answer is not in English, or empty, score 0 and explain in target_note.

Units of the book (number — title):
${unitIndexList()}

Reply with only JSON, no other text:
{"score":85,"target_ok":"good|partly|no","target_note":"...","corrected":"...","natural":"...","errors":[{"wrong":"...","right":"...","why":"...","unit":"12","target":true,"sentence":"...","fixed":"...","ru":"..."}],"good":"one sentence in Russian: what was done well","tip":"one concrete tip in Russian for next time"}`;
  SMP.ctl=new AbortController();prBusy(s,u,tab,'Claude проверяет текст… обычно 10–40 секунд');
  try{
    const j=await SMP.api.json(prompt,{modelTier:'default',signal:SMP.ctl.signal,onText:()=>prStatus('Claude пишет разбор…')});
    const R=prSan(j,text);s.res=R;s.phase='idle';
    prSave(u,s,R);
    if(VIEW.r==='plan'&&PLC&&PLC.uid===u.id)planDone(PLC.i);
  }catch(e){s.phase='idle';s.err=e&&e.code==='cancelled'?'':smpErr(e);}
  prRender(u);if(s.res)window.scrollTo(0,0);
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
  R.mine=prMine(R,u);R.added=R.mine.filter(e=>myAdd(e,1)).length;updateBadge();
}
/* whole sentences worth a card: one per sentence, the topic of the lesson first, 6 at most */
function prMine(R,u){const seen=new Set();return R.errors.slice().sort((a,b)=>b.target-a.target).map(e=>Object.assign({},e,{known:!!e.unit,unit:e.unit||u.id})).filter(e=>{if(!myOk(e))return false;e.id=myId(e);if(seen.has(e.id))return false;seen.add(e.id);return true;}).slice(0,6);}
function prResult(s,u,tab){const R=s.res,t={good:'Грамматика темы на месте',partly:'Грамматика темы есть, но не везде',no:'Грамматики темы пока нет'}[R.target_ok],plan=VIEW.r==='plan',k=stgAfter(u,'speak');
  const errs=R.errors.map(e=>{const eu=UB[e.unit],mc=(R.mine||[]).find(m=>m.wrong===e.wrong&&m.right===e.right&&m.sentence===e.sentence);return `<div class="pr-e"><div class="diff" lang="en"><del>${esc(e.wrong||'—')}</del> → <ins>${esc(e.right||'—')}</ins></div>${e.why?`<div class="qi-x">${nbs(esc(e.why))}</div>`:''}${eu&&eu.id!==u.id?`<a class="qi-u" href="${unitHash(eu)}">${esc(unitLabel(eu))}</a>`:''}${mc?`<div class="my-f"><span></span>${myBtn(mc.id)}</div>`:''}</div>`;}).join('');
  const fold=(normBase(R.corrected)!==normBase(R.text)?more('Твой текст с исправлениями','',`<div class="diff pr-diff" lang="en">${diffHTML(R.text,R.corrected)}</div>`,true):'')
    +more('Ошибки',R.errors.length,errs?`${(R.mine||[]).length?'<p class="small muted">Вернутся карточками, первый раз завтра. Лишнюю можно убрать.</p>':''}${errs}`:'',true)
    +(R.natural?more('Как сказал бы носитель','',`<div class="full"><span lang="en">${esc(R.natural)}</span>${spkBtn(R.natural)}</div>`,true):'');
  const note=[R.good&&`<b>Хорошо:</b> ${esc(R.good)}`,R.tip&&`<b>Совет:</b> ${esc(R.tip)}`].filter(Boolean).map(x=>`<p class="pr-n">${x}</p>`).join('');
  tab.innerHTML=`<div class="pr-r">${finHTML({p:R.score,t,l:R.target_note?esc(R.target_note):R.errors.length?'':'Ошибок не найдено.',n:note,a:`${plan?planNextBtn():`<button class="btn pri big" id="prNextSt" type="button" data-primary>${stgLabel(u,k)}</button>`}<button class="btn" id="prRedo" type="button">Исправить и проверить снова</button><button class="lnk" id="prNew" type="button">Новое задание</button>`,m:fold})}</div>`;
  bindPlanNext(tab);myRowsBind(tab,R.mine||[]);stgSync(u);const on=(q,f)=>{const b=$(q,tab);if(b)b.addEventListener('click',f);};
  on('#prNextSt',()=>{s.res=null;s.open=0;s.text='';s.task=null;prDraft(u.id,'');stgGo(u,k);});
  on('#prNew',()=>{s.res=null;s.open=0;s.task=null;s.text='';prDraft(u.id,'');prGetTask(u,tab);});
  on('#prRedo',()=>{s.res=null;s.open=1;tabSpeak(u,tab);const i=$('#prIn',tab);if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}});}
