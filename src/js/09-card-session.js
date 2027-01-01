/* ================= flash card session ================= */
/* ================= practice v2: shared pieces ================= */
const sayAns=()=>P.m.sayAns!==false&&!isQuiet();
const fullOf=c=>c.full||(c.y==='t'||c.y==='e'?c.a[0]:null);
const ansOf=c=>c.y==='b'?c.full:c.y==='c'?c.o[c.k]:c.y==='q'?plain(c.b):(isEmptyAns(c.a[0])?'— (ничего не нужно)':plain(c.a[0]));
const isWrite=c=>c.y==='t'||c.y==='e';
function typeLabel(c){return c.lbl?c.lbl:c.rt===2?'Ты это помнишь: впиши ответ сам':c.rt?'Теперь без вариантов — впиши ответ сам':c.y==='b'?'Собери фразу по-английски':c.gen?'Вставь пропуск · пример из урока':c.my?(c.y==='t'?'Моя фраза — скажи по-английски':'Моя ошибка — исправь'):TYPE[c.y];}
function gapWords(c){if(c.y!=='g')return 0;const a=c.a.find(x=>!isEmptyAns(x));return a?plain(a).trim().split(/\s+/).filter(w=>w&&!/^(\.\.\.|…|\/)$/.test(w)).length:0;}
function chLev(a,b){if(Math.abs(a.length-b.length)>3)return 9;return lev(a.split(''),b.split(''));}
/* Is a one-letter difference a wrong FORM and not a typo? rise / rises, begin / began, a / an, in / on, a lost article.
   Such an answer is exactly the mistake the card is about, so it is never offered as «just a typo». */
const FORM_W=new Set('a an the i he she it we they you me him her us them my his its our your their this that these those who whose which what is are am was were be been do does did has have had will would can could may might must shall should in on at of to for from by with as than then so too not no any some one much many more most less least'.split(' '));
/* the short word must be a real one: «frien», «neve», «ofte», «alway» are typos. So a bare -d counts only after «e» (live / lived),
   -r / -st only for adjectives in «e» (nice / nicer), -n is left to the list of irregular verbs (take / taken). */
const FORM_END=/^(s|es|ed|ing|er|est|ly)$/;
const FORM_ADJ=new Set('nice large late safe wide close simple strange fine brave free wise rude pure rare huge gentle polite little'.split(' '));
const FORM_NOT=new Set('always this perhaps besides sometimes across news unless less plus his hundred need indeed'.split(' '));
function formTail(s,l){const t=l.slice(s.length);if(FORM_NOT.has(l)||t==='s'&&/[sui]s$/.test(l))return false; // serious, class, diagnosis: the last -s is a part of the word
  return FORM_END.test(t)||t==='d'&&/[^e]e$/.test(s)||(t==='r'||t==='st')&&FORM_ADJ.has(s);}
let formVerbs=null;
function formPair(a,b){if(a===b)return false;if(FORM_W.has(a)&&FORM_W.has(b))return true;
  const [s,l]=a.length<b.length?[a,b]:[b,a];
  if(s.length>=2&&(l.startsWith(s)&&formTail(s,l)||s.endsWith('y')&&l===s.slice(0,-1)+'ies'||s.endsWith('y')&&l===s.slice(0,-1)+'ied'))return true;
  if(!formVerbs&&VERBS.length)formVerbs=new Set(VERBS.flatMap(v=>[v.v1,v.v2,v.v3].join(' / ').toLowerCase().split(/\s*\/\s*/)));
  return !!formVerbs&&formVerbs.has(a)&&formVerbs.has(b);}
function formSlip(given,ans){const A=given.split(' ').filter(Boolean),B=ans.split(' ').filter(Boolean);
  if(A.length!==B.length)return A.join('')!==B.join(''); // a word is missing or extra
  return A.some((w,i)=>formPair(w,B[i]));}
/* answer checking with typo / near-miss detection */
function judge(c,val){
  const given=String(val||'');
  if(c.y==='e'&&(normBase(given)===normBase(eText(c))||normBase(given)===normBase(plain(c.f))))return{ok:false,same:1,best:c.a[0],given,score:0};
  let r=check(given,c.a,c.full,c.y==='g'?c.f:null);if(!r.ok)r=spellRetry(c,given)||frontRetry(c,given)||clauseRetry(c,given)||phraseRetry(c,given)||r;
  if(r.ok)return{ok:true,best:r.best,given,score:1};
  const ng=normBase(given),nb=normBase(r.best||'');
  let td=99,fd=99; // the nearest answer decides: a typo in one variant is not a wrong form of another one
  if(ng&&nb&&!isEmptyAns(r.best||''))for(const na of new Set([nb,...c.a.filter(a=>!isEmptyAns(a)).map(normBase)])){const d=chLev(ng,na),L=Math.max(ng.length,na.length);
    if(d>0&&L>=4&&d<=Math.max(1,Math.floor(L/12))){if(formSlip(ng,na))fd=Math.min(fd,d);else td=Math.min(td,d);}}
  const form=fd<99&&fd<=td;let typo=td<fd;
  const knownW='get'.includes(c.y)&&Array.isArray(c.w)&&c.w.some(w=>Array.isArray(w)&&normBase(String(w[0]))===ng);
  if(knownW)typo=false;
  // a mistake that can be named is a mistake: it is explained, not offered as «your answer may be right too»
  const dg=typo?null:dgWhy(c,given),soft=!!dg&&dgSoft(dg.k)&&(c.y==='t'||c.y==='e'&&!/^(?:order|x-prep|x-to|prep|vform|ing)$/.test(dg.k)&&dgMended(c,given)); // soft: may be his own correct wording
  const mid=!knownW&&(typo||(isWrite(c)&&r.score>=0.6&&!(dg&&!soft)));
  return{ok:false,mid,typo,form,dg,soft,best:r.best,given,score:r.score};
}
function inputHTML(c,id){
  if(isWrite(c)){const pf=c.y==='e'?eText(c):'';
    return `<textarea id="${id}" class="pin" rows="2" placeholder="${c.y==='t'?'Напиши по-английски…':'Исправь предложение…'}" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done">${esc(pf)}</textarea>`;}
  const n=gapWords(c);
  return `<input type="text" id="${id}" class="pin" placeholder="${c.a.some(isEmptyAns)?'Ответ (если ничего не нужно — поставь «-»)':n>1?'Ответ: '+plural(n,'слово','слова','слов'):'Твой ответ…'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">`;
}
function frontHTML(c,o){
  const u=UB[c.u],gf=o.flipped?gapFill(c,o.res):'';
  let h=`<div class="ty"><span>${typeLabel(c)}</span><span class="ty-r">${o.tag?`<span class="tg ${o.tagc||''}">${o.tag}</span>`:''}${o.showUnit&&u?`<a href="${unitHash(u)}">${esc(unitLabel(u))}</a>`:''}</span></div>`;
  if(c.y==='b'){h+=`<div class="fr fr-ru">${esc(c.ru)}</div>`;return h;}
  if(c.y==='e')h+=`<div class="fr">${o.flipped?mendE(c)+spkBtn(c.a[0]):md(c.f)}</div>`;
  else h+=`<div class="fr ${!/[А-Яа-яЁё]/.test(c.f)?'':c.y==='t'||c.y==='b'?'fr-ru':c.y==='q'?'fr-rq':''}">${gf?gf+spkBtn(fullOf(c)||plain(c.f).replace('___',ansOf(c))):md(c.f)}</div>`;
  if(c.ru)h+=`<div class="ruh">${esc(c.ru)}</div>`;
  return h;
}
function optsHTML(c,order,res){
  return `<div class="opts">${order.map((i,n)=>{let cls='';if(res){if(i===c.k)cls='ok';else if(res.pick===i)cls='bad';}
    return `<button class="opt ${cls}" data-o="${i}" ${res?'disabled':''}><kbd>${n+1}</kbd><span>${esc(c.o[i])}</span>${res&&i===c.k?`<i class="om" role="img" aria-label="правильный ответ">${IC.ok}</i>`:res&&res.pick===i?`<i class="om" role="img" aria-label="твой ответ">${IC.x}</i>`:''}</button>`;}).join('')}</div>`;
}
function verdictHTML(c,r){
  if(c.y==='q')return '';
  if(!r)return `<div class="res shown" role="status">Правильный ответ</div>`;
  if(r.ok||r.ov)return `<div class="res ok" role="status">${IC.ok}${r.fix?'Исправлено со второй попытки':r.ov?'Засчитано':'Верно!'}</div>`;
  if(r.mid)return `<div class="res mid" role="status">${IC.mid}${r.typo?'Похоже на опечатку':'Почти — сравни с правильным ответом'}</div>`;
  return `<div class="res bad" role="status">${IC.x}${r.same?'Ошибка осталась в предложении':'Не совсем'}</div>`;
}
function whyWrong(c,r){
  if(!r||r.ok||r.ov)return null;
  if(c.y==='c'){const i=r.pick;if(i==null||i<0||!c.ow||!c.ow[i])return null;return{lab:'Почему не «'+c.o[i]+'»',t:c.ow[i]};}
  const fm=r.form?{lab:'Проверь форму',t:'Похоже, дело не в опечатке. Посмотри на окончание слова, форму глагола и маленькие слова вроде a, the, in.'}:null;
  const dg=r.dg?r.soft?{lab:'Сравни с образцом',t:'отличие здесь: '+r.dg.lab[0].toLowerCase()+r.dg.lab.slice(1)+'.'}:{lab:r.dg.lab,t:r.dg.t}:fm;
  if(!'get'.includes(c.y)||!Array.isArray(c.w)||!c.w.length||!Array.isArray(c.w[0])||!String(r.given||'').trim())return dg;
  const ng=normBase(r.given);if(!ng){const e=c.w.find(w=>isEmptyAns(String(w[0])));return e?{lab:'Типичная ошибка',t:e[1]}:dg;}let best=null,bd=9;
  for(const [wa,why] of c.w){const vs=variants(wa);if(vs.includes(ng))return{lab:'Типичная ошибка',t:why};const d=chLev(ng,normBase(wa));const L=Math.max(ng.length,4);if(d<bd&&d<=Math.max(1,Math.floor(L/14))){bd=d;best=why;}}
  return best?{lab:'Типичная ошибка',t:best}:dg;
}
function whyHTML(c,r){const w=whyWrong(c,r);return w?`<div class="whyw"><b>${esc(w.lab)}:</b> ${md(w.t)}</div>`:'';}
/* a sentence may have 30 accepted variants: show the ones that really say it in another way, not «the bus» / «a bus» */
function altPick(a0,rest,n){if(rest.length<=n)return rest;const W=s=>new Set(normBase(plain(s)).split(' ')),gap=(a,b)=>{let k=0;for(const w of a)if(!b.has(w))k++;for(const w of b)if(!a.has(w))k++;return k;};
  const out=[],seen=[W(a0)],L=rest.map(x=>[x,W(x)]);
  while(out.length<n){let best=null,bd=-1;for(const e of L){if(out.includes(e[0]))continue;const d=Math.min(...seen.map(s=>gap(s,e[1])));if(d>bd){bd=d;best=e;}}if(!best)break;out.push(best[0]);seen.push(best[1]);}
  return out;}
/* «'ve lived» alone is not a word: it is shown with the word before the gap */
const altText=(c,a)=>{const t=plain(a),m=/^['’]/.test(t)&&/([A-Za-z]+)\s*___/.exec(plain(c.f));return m?m[1]+t:t;};
/* «Скажи по-английски» (q with full): b = «the sentence — the rule»; the sentence already stands below with its voice, so the answer line keeps the rule */
function qRule(c){const b=c.b,i=b.indexOf(' — ');return c.full&&i>0&&normBase(plain(b.slice(0,i)))===normBase(plain(c.full))?b.slice(i+3):b;}
function backHTML(c,r,ai){
  let h=verdictHTML(c,r)+whyHTML(c,r),alt='';
  if(r&&!r.ok&&!r.ov&&r.given&&c.y!=='c'&&!r.same&&String(r.given).trim())h+=diffFar(r.given,r.best)?`<div class="diff"><span class="muted small">Твой ответ:</span> <span class="d-own">${esc(r.given)}</span></div>`:`<div class="diff"><span class="muted small">Твой ответ → правильный:</span><br>${diffHTML(r.given,plain(r.best||''))}</div>`;
  if(c.y==='q')alt=`<div class="ans ${/[Ѐ-ӿ]/.test(qRule(c))?'ans-r':''}">${md(qRule(c))}</div>`;
  else if(c.y!=='c'&&c.y!=='b'){const a0=c.a[0],own=r&&(r.ok||r.ov)?normBase(plain(r.given||'')):'',rest=c.a.slice(1).filter(a=>isEmptyAns(a)||normBase(plain(a))!==own);h+=`<div class="ans">${isEmptyAns(a0)?'— (ничего не нужно)':md(a0)}</div>`;if(rest.length){const x=altPick(a0,rest,1)[0];alt=`<div class="alt">Также верно: ${isEmptyAns(x)?'—':`<span lang="en">${esc(altText(c,x))}</span>`}</div>`;}}
  const full=fullOf(c);
  if(full)h+=`<div class="full"><span>${md(full)}</span>${spkBtn(full)}</div>`;
  h+=alt+irrHTML(c,r);
  if(c.x)h+=`<div class="xpl">${md(c.x)}</div>`;
  if(ai)h+=aiHTML(ai);
  h+=ruleBtnHTML(c);
  return h;
}
function aiHTML(ai){
  if(ai.busy)return `<div class="ai-box"><span class="spin"></span> Claude проверяет твой вариант…</div>`;
  if(ai.err)return `<div class="ai-box bad-t">${esc(ai.err)}</div>`;
  return `<div class="ai-box ${ai.ok?'ok':'no'}"><b>${ai.ok?'Claude: твой вариант тоже верный ✓':'Claude: в твоём варианте есть ошибка'}</b>${ai.why?`<div>${esc(ai.why)}</div>`:''}${!ai.ok&&ai.fixed?`<div class="small"><span class="muted">Исправлено:</span> ${esc(ai.fixed)}</div>`:''}</div>`;
}
const aiCan=(c,r)=>isWrite(c)&&!!SMP.api&&!SMP.denied&&r&&!r.ok&&!r.ov&&!r.same&&String(r.given||'').trim().length>2;
async function aiJudge(c,given){
  const u=UB[c.u];
  const prompt=`You check one answer in an English grammar trainer. The learner is a Russian speaker, level A2–B1.
Task type: ${c.y==='t'?'translate the Russian sentence into English':'find and correct the grammar mistake in the English sentence'}.
Task: ${plain(c.f)}
Reference answer(s): ${c.a.map(plain).join(' | ')}
Grammar point: ${plain(c.x||'')} (Unit ${c.u}: ${plain(u?u.t:'')})
Learner's answer: ${given}
Decide whether the learner's answer is correct, natural English with the same meaning, and uses the target grammar correctly. Different but correct word choice is fine. Missing articles, wrong tense or wrong word order are errors.
Reply with only JSON: {"ok":true or false,"why":"1–2 short sentences in Russian addressed to the learner with «ты»","fixed":"the learner's answer with the smallest possible corrections (same text if ok)"}`;
  const j=await SMP.api.json(prompt,{modelTier:'quick',cache:false});
  if(!j||typeof j.ok!=='boolean')throw{code:'invalid_json'};
  return{ok:j.ok,why:String(j.why||'').slice(0,400),fixed:String(j.fixed||'').slice(0,300)};
}
function scrollIntoComfort(el,mode){if(!el)return;const r=el.getBoundingClientRect();const vh=window.innerHeight;const bottomPad=window.innerWidth<1024?100:24;const bh=matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  if(document.body.classList.contains('focus')){if(mode==='top'){window.scrollTo(0,0);return;}const v=$('.res',el.closest('.fc')||document);if(v){const q=v.getBoundingClientRect();if(q.bottom>vh-150)window.scrollTo({top:window.scrollY+q.top-90,behavior:bh});}return;}
  if(mode==='top'){if(r.top<64||r.top>vh*0.45)window.scrollTo({top:Math.max(0,window.scrollY+r.top-74),behavior:bh});return;}
  if(r.bottom>vh-bottomPad||r.top<0)window.scrollTo({top:Math.max(0,window.scrollY+r.bottom-(vh-bottomPad)+12),behavior:bh});}
function srFocus(box,sels){if(!box)return;const pin=$('.pin',box),fr=$('.fr',box);if(pin&&fr){fr.id='a11yFr';const fh=$('.fixh',box);if(fh)fh.id='a11yFix';pin.setAttribute('aria-describedby',(fh?'a11yFix ':'')+'a11yFr');}
  const ae=document.activeElement;if(ae&&ae!==document.body&&document.contains(ae)&&(/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)||ae.closest('#modal')))return;let el=null;for(const s of sels.split('|'))if((el=$(s,box)))break;if(!el)return;if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','-1');try{el.focus({preventScroll:true});}catch(e){}}
function srAt(el){if(!el)return;el.setAttribute('tabindex','-1');setTimeout(()=>{if(el.isConnected)try{el.focus({preventScroll:true});}catch(e){}},30);}
/* iOS opens the on-screen keyboard only for focus() called synchronously inside the tap/Enter handler; a timer is too late. So when the learner answered the previous card by typing, focus the next field right inside the «Дальше»/«Проверить» handler. */
const KBF={on:false};
document.addEventListener('input',e=>{const t=e.target;if(e.isTrusted&&t&&t.classList&&t.classList.contains('pin'))KBF.on=true;},true);
document.addEventListener('click',e=>{const t=e.target;if(t&&t.closest&&t.closest('.opt,.tile,#flip,#sdk,#qdk,#qskip,#dShow,#oShow'))KBF.on=false;},true);
function focusInput(inp,end){if(!inp)return;const ev=window.event,et=ev&&ev.target;
  if(KBF.on&&ev&&(ev.type==='keydown'?ev.key==='Enter':ev.type==='click'&&et&&et.closest&&!!et.closest('[data-primary],[data-g],#qnext,#dNext,#chk,#qchk,#dChk'))){KBF.on=false;try{inp.focus({preventScroll:true});}catch(e){}}
  setTimeout(()=>{try{inp.focus({preventScroll:true});if(end&&inp.setSelectionRange){const n=inp.value.length;inp.setSelectionRange(n,n);}}catch(e){}},40);}

/* ================= card session ================= */
const UNIT_SESS={},UNIT_QZ={};
function newSess(mode,ids,extra){return Object.assign({mode,queue:ids.slice(),pos:0,flipped:false,res:null,done:0,again:0,stats:[0,0,0,0,0],first:{},n0:ids.length},extra||{});}
function tierOrder(ids){const cs=ids.map(id=>CARD[id]).filter(Boolean);const a=shuffle(cs.filter(c=>c.y==='c'||c.y==='g')),b=shuffle(cs.filter(c=>c.y!=='c'&&c.y!=='g'));return a.concat(b).map(c=>c.id);}
function mixIns(u,n){const ids=new Set();contrastOf(u.id).forEach(([,xs])=>xs.forEach(x=>ids.add(String(x))));[U[u.i-1],U[u.i-2]].forEach(x=>{if(x)ids.add(x.id);});ids.delete(u.id);
  const pool=[...ids].filter(id=>UB[id]&&P.us[id]&&P.us[id].on).flatMap(id=>UB[id].c.filter(c=>(c.y==='c'||c.y==='g')&&P.c[c.id]&&!isSusp(c.id)));
  const cand=shuffle(pool.sort((a,b)=>cardR(a.id)-cardR(b.id)).slice(0,n*3));const out=[],us=new Set();
  for(const c of cand)if(out.length<n&&!us.has(c.u)){out.push(c.id);us.add(c.u);}
  for(const c of cand)if(out.length<n&&!out.includes(c.id))out.push(c.id);return out;}
function unitQueue(u){const q=tierOrder(u.c.filter(c=>!isSusp(c.id)).map(c=>c.id)),L=q.length,mx=mixIns(u,3);mx.forEach((id,i)=>q.splice(Math.floor(L*(0.4+0.5*(i+1)/(mx.length+1)))+i,0,id));return q;}
/* a choice card returns as a typed gap in two cases: it was answered wrong earlier in this session (rt 1), or it is well remembered (rt 2):
   to recognise the right option is easier than to say it, so a strong card asks for the word itself. The options are one tap away, and an answer that
   is not among them is not graded: it may be good English too, so the options are shown instead. */
const rtStrong=c=>{const st=P.c[c.id];return !!(st&&st[3]>=3&&st[6]>=10);};
function sessCard(s,c){c=twinOf(s,c);if(!c||c.y!=='c'||!s||!s.first)return c;const rt=c.id in s.first?(s.first[c.id]?0:1):s.mode!=='unit'&&!(s.op&&s.op[c.id])&&rtStrong(c)?2:0;if(!rt)return c;const a=c.o[c.k];
  if((String(c.f).match(/___/g)||[]).length!==1||!a||isEmptyAns(a)||!/[A-Za-z]/.test(a)||/[\/…]|\.\.\./.test(a)||a.trim().split(/\s+/).length>3||c.o.some((o,i)=>i!==c.k&&o!=null&&check(String(o),[a],null,null).ok))return c;
  return Object.assign({},c,{y:'g',rt,a:[a],w:c.o.map((o,i)=>i!==c.k&&c.ow&&c.ow[i]?[o,c.ow[i]]:null).filter(Boolean)});}
function maskAns(t,c){let s=String(t||'');for(const a of c.a||[]){const p=plain(a).trim();if(p.length<2||isEmptyAns(a))continue;s=s.replace(new RegExp('(^|[^A-Za-z\'’])'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![A-Za-z])','gi'),'$1…');}return s.replace(/…\.(?!\.)/g,'…');}
function practiceOnly(c){const st=P.c[c.id];return !!(st&&st[0]>today());}
function sessTag(s,c){if(c.id in s.first)return['ещё раз','again'];const st=P.c[c.id];if(!st)return['новая','new'];if(practiceOnly(c))return['тренировка','pr'];return c.tw?['новое предложение','rev']:['повторение','rev'];}
/* a typo is most often a typo; another wording has to be compared first, so Enter there means «I was wrong» and not a free point */
const midBtns=(r,yes,no)=>r.typo?`<button class="btn pri" ${yes} data-primary>Да, засчитать</button><button class="btn" ${no}>Нет, ошибся</button>`:`<button class="btn pri" ${no} data-primary>Нет, ошибся</button><button class="btn" ${yes}>Да, тоже верно</button>`;
function actHTML(c,s){
  const st=P.c[c.id],po=practiceOnly(c);const iv=g=>po&&g>1?'без изменений':g===1?'в этом занятии':fmtIvl(schedule(st,g)[1]);
  if(c.y==='q'&&!s.res)return `<div class="rate3">${[[1,'Не вспомнил'],[2,'С трудом'],[3,'Вспомнил'],[4,'Легко']].map(([g,l])=>`<button class="rb r${g} ${g===3?'pri':''}" data-g="${g}" ${g===3?'data-primary':''}><b>${l}</b><small>${iv(g)}</small></button>`).join('')}</div><div class="kbd">Клавиши 1–4 · Enter — «Вспомнил»</div>`;
  const r=s.res;const ai=s.ai;const aib=aiCan(c,r)&&!ai?`<button class="btn ghost" id="aiChk">Спросить Claude</button>`:exCan(c)&&!s.ex&&!ai?`<button class="btn ghost" id="exBtn">Почему?</button>`:'';
  if(r&&r.mid&&!r.ov&&!(ai&&!ai.busy&&!ai.err))return `<div class="ask"><div class="ask-q">${r.typo?'Это просто опечатка, а грамматика верная?':'Сравни: твой вариант тоже правильный?'}</div><div class="act">${midBtns(r,'data-ov="1"','data-g="1"')}${aib}</div></div>`;
  if(r&&r.fix&&(r.ok||r.ov))return `<div class="act"><button class="btn pri big" data-g="1" data-primary>Дальше <kbd>Enter</kbd></button>${aib}</div><div class="nx small muted">Исправил сам — так правило запоминается лучше. Карточка вернётся через пару карточек, чтобы закрепить.</div>`;
  const ok=r&&(r.ok||r.ov);
  if(ok)return okActHTML(c,s,po,iv,aib);
  return `<div class="act"><button class="btn pri big" data-g="1" data-primary>Дальше <kbd>Enter</kbd></button>${r&&String(r.given||'').trim()&&c.y!=='c'&&!r.same?'<button class="lnk" data-ov="1">мой ответ тоже верный</button>':''}${aib}</div><div class="nx small muted">Эта карточка вернётся через пару карточек — ответь на неё ещё раз.</div>`;
}
function renderSession(box){
  const s=SESS;box=box||$('#sessBox')||$('#tab');if(!s||!box)return;
  box.dataset.pr='s';
  if(s.pos>=s.queue.length){const rv=sessDone(s,box);srFocus(box,'.acc|.done|h2|h3');return rv;}
  const c=sessCard(s,CARD[s.queue[s.pos]]);if(!c||isSusp(c.id)){s.pos++;return renderSession(box);}
  audPrefetchCard(c);audPrefetchCard(sessCard(s,CARD[s.queue[s.pos+1]]));
  if(s.orderFor!==c.id){s.order=c.y==='c'?shuffle(c.o.map((_,i)=>i)):[];s.orderFor=c.id;s.ai=null;s.ex=null;s.said=false;s.hint=null;s.t0=performance.now();s.lat=null;s.hid=document.hidden;}s.exFor=c.id;if(s.flipped&&s.lat==null&&s.t0)s.lat=performance.now()-s.t0;
  const [tag,tagc]=sessTag(s,c);
  const total=s.queue.length,pct=Math.round(s.pos/total*100);
  let h=`<div class="sess"><div class="prog">${FXX}<span>${s.pos+1} / ${total}</span><div class="bar"><i class="m" style="width:${pct}%"></i></div>${s.undo&&!s.flipped?'<button class="lnk undo" id="sUndo" title="Отменить последний ответ (Z)" aria-label="Отменить последний ответ">↶<span class="u-t"> отменить</span></button>':''}${s.combo>=3&&!(s.flipped&&s.res&&!s.res.ok&&!s.res.ov)?`<span class="combo">${s.combo} подряд</span>`:''}<span class="p-ok" title="верно с первой попытки">${Object.values(s.first).filter(Boolean).length} ✓</span></div><div class="fc ${s.flipped?'flipped '+gapCls(c,s.res):''} ${s.shown!==s.pos+':'+c.id?'enter':''}">`;s.shown=s.pos+':'+c.id;
  h+=frontHTML(c,{tag,tagc,showUnit:!s.flipped&&s.mode!=='unit'&&P.m.blind===false,flipped:s.flipped,res:s.res});
  if(!s.flipped){
    if(c.y==='c')h+=optsHTML(c,s.order,null)+`<div class="act"><button class="lnk" id="sdk">Не знаю</button></div>`;
    else if(c.y==='q')h+=`<div class="qhint">${c.full?'Скажи по-английски вслух, потом открой и сравни с образцом.':'Ответь в уме или вслух, потом открой ответ и честно оцени себя.'}</div><div class="act"><button class="btn pri big" id="flip" data-primary>Показать ответ <kbd>Пробел</kbd></button></div>`;
    else if(c.y==='b'){if(!s.bt||s.bt.k!==s.pos+':'+c.id)s.bt={k:s.pos+':'+c.id,pool:btShuffle(c.w.length),ans:[]};const B=s.bt;
      h+=`<div class="bt-ans ${B.ans.length?'':'empty'}">${B.ans.length?B.ans.map((i,k)=>`<button class="tile" data-ba="${k}">${esc(c.w[i])}</button>`).join(''):'<span class="muted small">Нажимай на слова по порядку</span>'}${B.ans.length===c.w.length&&c.end?`<span class="bt-end">${esc(c.end)}</span>`:''}</div><div class="bt-pool">${B.pool.map(i=>B.ans.includes(i)?`<span class="tile ghost">${esc(c.w[i])}</span>`:`<button class="tile" data-bp="${i}">${esc(c.w[i])}</button>`).join('')}</div><div class="act"><button class="btn pri big" id="btChk" data-primary ${B.ans.length===c.w.length?'':'disabled'}>Проверить <kbd>Enter</kbd></button>${B.ans.length?'<button class="lnk" id="btClr">сбросить</button>':''}<button class="btn ghost" id="flip">Не знаю</button></div>`;}
    else h+=(s.hint?`<div class="whyw fixh" role="status"><b>Не совсем.</b> ${esc(s.hint.lab)}: ${md(s.hint.t)}<div class="small muted" style="margin-top:4px">Исправь свой ответ и нажми «Проверить» ещё раз.${(c.w||[]).some(w=>Array.isArray(w)&&variants(String(w[0])).includes(normBase(s.hint.v)))?'':'<button class="lnk" type="button" id="hOv">Мой ответ тоже верный</button>'}</div></div>`:'')+inputHTML(c,'inp')+(c.rt===2&&!s.hint?'<button class="lnk sh-opt" id="shOpt">Показать варианты</button>':'')+`<div class="miclive" id="mlive"></div><div class="act"><button class="btn pri big" id="chk" data-primary>Проверить <kbd>Enter</kbd></button>${D.api&&(isWrite(c)||gapSay(c))?`<button class="ico mic" id="mic" title="Сказать вслух" aria-label="${gapSay(c)?'Сказать всё предложение вслух':'Сказать вслух'}">${IC.mic}</button>`:''}<button class="btn ghost" id="flip">${s.hint?'Показать ответ':'Не знаю'}</button></div>`;
  }else{
    if(c.y==='c')h+=optsHTML(c,s.order,s.res);
    h+=backHTML(c,s.res,s.ai)+exHTML(s.ex)+(s.res&&!(s.res.ok||s.res.ov)||!s.res&&c.y!=='q'?leechHTML(c,s):'')+actHTML(c,s);
  }
  h+='</div></div>';
  box.innerHTML=h;if(s.flipped)sheetWrap(box,c,s.res);
  {const un=$('#sUndo',box);if(un)un.addEventListener('click',()=>sessUndo(box));}
  const inp=$('#inp',box);
  const showOpts=msg=>{(s.op||(s.op={}))[c.id]=1;s.orderFor=null;s.shown=null;if(msg)toast(msg,3200);renderSession(box);};
  {const so=$('#shOpt',box);if(so)so.addEventListener('click',()=>showOpts());}
  const doCheck=()=>{const val=inp?inp.value:'';if(kbRuAnswer(inp,val))return;if(!val.trim()&&!c.a.some(isEmptyAns)){s.flipped=true;s.res=s.hint?s.hint.r:null;s.hint=null;renderSession(box);return;}const r=judge(c,val);
    if(c.rt===2&&!r.ok&&!r.typo&&!s.hint&&!c.o.some(o=>o!=null&&variants(String(o)).some(x=>variants(val).includes(x)))){showOpts('Такого варианта здесь нет. Выбери из списка.');return;}
    if(s.hint){r.dg0=s.hint.r.dg;r.r0=s.hint.r;if(normBase(val)!==normBase(s.hint.v))r.fix=1;s.hint=null;}else if(!r.ok&&!r.mid&&!r.same&&val.trim()){const fx=s.fx||(s.fx={});const w=!fx[c.id]&&whyWrong(c,r);if(w){fx[c.id]=1;s.hint={lab:w.lab,t:maskAns(w.t,c),r,v:val};renderSession(box);return;}}
    s.res=r;s.flipped=true;renderSession(box);};
  if(inp){if(s.hint)inp.value=s.hint.v;focusInput(inp,c.y==='e'||!!s.hint);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();doCheck();}});}
  const b=$('#chk',box);if(b)b.addEventListener('click',doCheck);
  const ho=$('#hOv',box);if(ho)ho.addEventListener('click',()=>{s.res=Object.assign({},s.hint.r,{ov:true,mid:false});s.flipped=true;s.hint=null;renderSession(box);});
  const fl=$('#flip',box);if(fl)fl.addEventListener('click',()=>{s.flipped=true;s.res=s.hint?s.hint.r:null;s.hint=null;renderSession(box);});
  if(c.y==='b'&&!s.flipped&&s.bt){const B=s.bt;$$('[data-bp]',box).forEach(t=>t.addEventListener('click',()=>{B.ans.push(+t.dataset.bp);renderSession(box);}));
    $$('[data-ba]',box).forEach(t=>t.addEventListener('click',()=>{B.ans.splice(+t.dataset.ba,1);renderSession(box);}));
    const bc=$('#btClr',box);if(bc)bc.addEventListener('click',()=>{B.ans=[];renderSession(box);});
    const bk=$('#btChk',box);if(bk)bk.addEventListener('click',()=>{if(B.ans.length!==c.w.length)return;s.res=judge(c,B.ans.map(i=>c.w[i]).join(' ')+(c.end||''));s.flipped=true;renderSession(box);});}
  const sdk=$('#sdk',box);if(sdk)sdk.addEventListener('click',()=>{s.res={ok:false,pick:-1,given:''};s.flipped=true;renderSession(box);});
  const mic=$('#mic',box);if(mic)mic.addEventListener('click',()=>micClick(mic,inp,c));
  $$('.opt:not([disabled])',box).forEach(o=>o.addEventListener('click',()=>{const i=+o.dataset.o;s.res={ok:i===c.k,pick:i,given:c.o[i],best:c.o[c.k]};s.flipped=true;renderSession(box);}));
  $$('[data-g]',box).forEach(bt=>bt.addEventListener('click',()=>{if(c.y==='q'&&bt.dataset.g==='1'&&!s.res&&leechHTML(c,s)){s.res={ok:false,given:''};renderSession(box);return;}gradeCard(+bt.dataset.g,box);}));
  $$('[data-sp]',box).forEach(bt=>bt.addEventListener('click',()=>{setSusp(c.id,true);toast('Карточка отложена. Вернуть её можно в разделе «Повторение».',3600);gradeCard(1,box);}));
  $$('[data-ov]',box).forEach(bt=>bt.addEventListener('click',()=>{if(s.res){s.res.ov=true;s.res.mid=false;}renderSession(box);}));
  const ab=$('#aiChk',box);if(ab)ab.addEventListener('click',async()=>{const cid=c.id,pos=s.pos;s.ai={busy:1};renderSession(box);
    try{const j=await aiJudge(c,s.res.given);if(SESS!==s||s.orderFor!==cid||s.pos!==pos||!s.res)return;s.ai=j;if(j.ok){s.res.ov=true;s.res.mid=false;}}catch(e){if(SESS!==s||s.orderFor!==cid||s.pos!==pos)return;s.ai={err:e&&e.code==='cancelled'?'Отменено':smpErr(e)};}
    renderSession(box);});
  bindExplain(box,s,c,()=>renderSession(box));srFocus(box,s.flipped?'.ai-box|.res|.ans':c.y==='b'&&s.bt&&s.bt.ans.length?'.bt-pool button.tile|#btChk':'.fr');
  if(s.flipped&&s.res&&c.y!=='q'&&s.fxAt!==s.pos+':'+c.id){s.fxAt=s.pos+':'+c.id;sessFx(box,s,!!s.res.ok);}
  if(s.flipped){const full=fullOf(c);if(full&&sayAns()&&!s.said){s.said=true;say(full);}scrollIntoComfort($('[data-primary]',box)||$('.act',box));}
  else scrollIntoComfort($('.fc',box),'top');
}
function gradeCard(g,box){
  const s=SESS;if(!s)return;const c=CARD[s.queue[s.pos]];if(!c)return;
  const sc=sessCard(s,c); // as it was shown: before the schedule changes
  sessSnap(s,c);const st=P.c[c.id];const wasNew=!st;const po=practiceOnly(c);
  const ok=c.y==='q'?g>=2:!!(s.res&&(s.res.ok||s.res.ov)&&!s.res.fix);
  if(c.y!=='q'&&!ok)g=1;
  if(c.y!=='q'&&ok&&g===1)g=3;
  if(!po||g===1)P.c[c.id]=schedule(st,g);
  const us=P.us[c.u]||(P.us[c.u]={});if(!us.on&&!c.gen&&(s.mode==='unit'||(s.mode==='plan'&&s.uid===c.u))){us.on=1;}
  if(!c.duel)statAdd(c.u,'c',ok?g:1,c.id in s.first?0:msWeight(sc));touchUnit(c.u);logDay(wasNew?'nw':'n');
  if(!ok&&s.res&&!(c.id in s.first)){irrMiss(sc,s.res.fix&&s.res.r0||s.res);dkAdd(c,s.res);}
  if(!ok)mxAdd(c.id);else if(s.mode==='mist'&&(c.id in s.first))mxDel(c.id);else if(s.mode==='mist')mxDel(c.id);
  twinSeen(s,c);if(!(c.id in s.first))s.first[c.id]=ok;
  s.stats[g]++;s.done++;
  if(!ok){const wr=s.wr||(s.wr={});wr[c.id]=(wr[c.id]||0)+1;const wg=s.wg||(s.wg={});if(!(c.id in wg)&&s.res&&String(s.res.given||'').trim())wg[c.id]=String(s.res.given);}
  if(isSusp(c.id))s.queue=s.queue.filter((x,i)=>i<=s.pos||x!==c.id);
  else if(g===1){const at=Math.min(s.queue.length,s.pos+3+Math.floor(Math.random()*2));s.queue.splice(at,0,c.id);s.again++;}
  s.pos++;s.flipped=false;s.res=null;s.ai=null;s.orderFor=null;s.ex=null;renderSession(box);
}
/* answer feedback: a short glow or shake, a tick of vibration (Android), and a run counter for 3+ correct in a row */
function celeHTML(){const C=['var(--ok)','var(--blue2)','#f5c542','#ef6f6c','#7c6cf0'];return `<div class="confetti" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="left:${5+i*5}%;background:${C[i%5]};animation-delay:${(i%6)*0.06}s;--r:${(i*47)%360}deg"></i>`).join('')}</div>`;}
function haptic(p){try{if(P.m.hap!==0&&navigator.vibrate)navigator.vibrate(p);}catch(e){}}
function sessFx(box,s,ok){s.combo=ok?(s.combo||0)+1:0;const fc=$('.fc',box);if(fc){fc.classList.remove('fx-ok','fx-bad');void fc.offsetWidth;fc.classList.add(ok?'fx-ok':'fx-bad');}
  haptic(ok?12:[28,40,28]);const pr=$('.prog',box);if(!pr)return;let cb=$('.combo',pr);
  if(s.combo>=3){if(!cb){cb=document.createElement('span');cb.className='combo';pr.insertBefore(cb,pr.lastElementChild);}cb.textContent=s.combo+' подряд';cb.classList.remove('up');void cb.offsetWidth;cb.classList.add('up');}else if(cb)cb.remove();}
function sessDone(s,box){
  const u=s.uid&&UB[s.uid];
  const ids=Object.keys(s.first),okN=ids.filter(id=>s.first[id]).length,acc=ids.length?Math.round(okN/ids.length*100):0;
  const wrong=ids.filter(id=>!s.first[id]&&CARD[id]&&!isSusp(id));
  const head=s.done?`<div class="acc ${acc>=90?'ok':acc>=70?'mid':'bad'}">${acc}%</div><p class="muted">С первой попытки верно: ${okN} из ${ids.length}${s.again?`<br>исправлено ошибок: ${wrong.length}`:''}</p>`:'<p class="muted">Карточек для этого режима нет.</p>';
  const list=wrong.length?`<div class="panel qlist" style="margin-top:16px;text-align:left"><h3 style="font-size:19px;margin:0 0 4px">Над чем поработать</h3><p class="small muted" style="margin:0 0 6px">Эти карточки вызвали ошибку. Они уже стоят в повторении на ближайшие дни.</p>${wrong.map(id=>{const c=twinOf(s,CARD[id]);return `<div class="qi"><div class="small muted">${esc(unitLabel(UB[c.u]))} · ${typeLabel(c)}</div><div>${md(c.f)}</div><div class="small"><b>Верно:</b> ${esc(ansOf(c))}</div>${c.x?`<div class="small muted">${md(c.x)}</div>`:''}</div>`;}).join('')}</div>`:'';
  sayRItems(s,wrong);const sr=sayRHTML(s);
  const nt=s.done?nextTimes(s):'';if(s.mode==='plan'){planDone(s.pi);box.innerHTML=`<div class="sess"><div class="done panel ${s.done&&acc>=90?'cele':''}">${s.done&&acc>=90?celeHTML():''}<h2>Шаг выполнен</h2>${head}${u?msSessionNote(u):''}${nt}<div class="row" style="justify-content:center;margin-top:12px">${planNextBtn()}</div></div>${sr}${list}</div>`;bindPlanNext(box);bindSayR(box,s);sceneStep(box);updateBadge();return;}
  if(s.mode==='msc')medScDone(s,acc);
  const nextU=u&&U[u.i+1];
  box.innerHTML=`<div class="sess"><div class="done panel ${s.done&&acc>=90?'cele':''}">${s.done&&acc>=90?celeHTML():''}<h2>${s.done?(acc===100?'Без ошибок!':'Готово!'):'Здесь пока пусто'}</h2>${head}${u?msSessionNote(u):''}${nt}${u?'':duelAfterHTML(wrong.map(id=>CARD[id].u))}
    <div class="row" style="justify-content:center;margin-top:12px">${u?`<button class="btn pri" id="toQuiz">Тест по юниту</button>${wrong.length?`<button class="btn" id="againW">Ещё раз ошибки · ${wrong.length}</button>`:''}<button class="btn ghost" id="again">Ещё раз все</button>`:s.mode==='weak'?`${wrong.length?`<button class="btn" id="againW">Ещё раз ошибки · ${wrong.length}</button>`:''}<a class="btn pri" href="#weak">К слабым местам</a>`:`${wrong.length?`<button class="btn" id="againW">Ещё раз ошибки · ${wrong.length}</button>`:''}${s.mode==='mist'&&mxIds().length?`<button class="btn" id="mistMore">Ещё ошибки · ${mxIds().length}</button>`:''}${s.mode==='med'?'<button class="btn" data-med="1">Ещё 12 медицинских карточек</button>':''}${s.mode==='msc'?'<a class="btn pri" href="#med">Все сценарии</a>':'<a class="btn pri" href="#home">На главную</a>'}`}</div>
    ${u&&nextU&&acc>=80?`<p class="small" style="margin-top:12px">Тема держится — можно идти дальше: <a href="${unitHash(nextU)}">${esc(unitLabel(nextU))} · ${esc(nextU.t)}</a></p>`:''}</div>${sr}${list}</div>`;bindSayR(box,s);
  const tq=$('#toQuiz',box);if(tq)tq.addEventListener('click',()=>{VIEW.tab='quiz';QZ=null;delete UNIT_QZ[u.id];vUnit($('#app'));window.scrollTo(0,0);});
  const ag=$('#again',box);if(ag)ag.addEventListener('click',()=>{SESS=UNIT_SESS[u.id]=newSess('unit',unitQueue(u),{uid:u.id});renderSession(box);});
  const mm=$('#mistMore',box);if(mm)mm.addEventListener('click',()=>{SESS=newSess('mist',shuffle(mxIds()).slice(0,30));renderSession(box);});
  const aw=$('#againW',box);if(aw)aw.addEventListener('click',()=>{SESS=newSess(s.mode,shuffle(wrong),{uid:s.uid});if(u)UNIT_SESS[u.id]=SESS;renderSession(box);});
  updateBadge();
}
/* keyboard for every practice screen: Enter/Space = main button, digits = options or grades */
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('.modal:not([hidden])'))return;
  const t=e.target,inField=t&&/^(input|textarea|select)$/i.test(t.tagName);if(inField)return;
  const fc=document.querySelector('[data-pr] .fc');if(!fc)return;
  if(e.key==='Enter'||e.key===' '){if(t&&/^(button|a)$/i.test(t.tagName)&&t!==document.body)return;const p=fc.querySelector('[data-primary]');if(p){e.preventDefault();p.click();}return;}
  if(e.key==='Backspace'){const t2=fc.querySelectorAll('.bt-ans .tile');if(t2.length){e.preventDefault();t2[t2.length-1].click();}return;}
  if(/^[1-9]$/.test(e.key)){const n=+e.key;const tp=fc.querySelectorAll('.bt-pool button.tile');if(tp.length){if(tp[n-1]){e.preventDefault();tp[n-1].click();}return;}const opts=fc.querySelectorAll('.opt:not([disabled])');if(opts.length){if(opts[n-1]){e.preventDefault();opts[n-1].click();}return;}
    const g=fc.querySelector(`[data-g="${n}"]`);if(g){e.preventDefault();g.click();}}
});

