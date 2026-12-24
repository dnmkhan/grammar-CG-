/* ================= learn v4: FSRS-6 · leeches · explain · pretest · progress ================= */
/* FSRS-6 default parameters (open-spaced-repetition). State array: [due, ivl, ease(compat), reps, lapses, lastDay, S, D] */
const FW=[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542];
const FDEC=FW[20],FFAC=Math.pow(0.9,-1/FDEC)-1;
const fClampD=d=>Math.min(10,Math.max(1,d));
const fD0=g=>fClampD(FW[4]-Math.exp(FW[5]*(g-1))+1);
const fR=(t,S)=>Math.pow(1+FFAC*Math.max(0,t)/Math.max(0.01,S),-FDEC);
const retention=()=>{const r=+P.m.retention;return r>=0.7&&r<=0.97?r:0.9;};
function fIvl(S){const r=retention();return Math.max(1,Math.min(365,Math.round(S/FFAC*(Math.pow(r,-1/FDEC)-1))));}
function fState(st){if(st&&st[6]>0)return{S:st[6],D:st[7]||5};const ivl=st?st[1]:0,ef=st?st[2]:250;return{S:Math.max(0.4,ivl||0.4),D:fClampD(1+(330-ef)*9/200)};}
function schedule(st,g){
  const t=today();let [due,ivl,ef,reps,lap,last]=st||[t,0,250,0,0,t];
  const isNew=!st||(!(st[6]>0)&&!(reps>0));let S,D;
  if(isNew){S=FW[g-1];D=fD0(g);}
  else{({S,D}=fState(st));const S0=S;const el=Math.max(0,t-(last==null?t:last));
    if(el===0){S=S*Math.exp(FW[17]*(g-3+FW[18]))*Math.pow(S,-FW[19]);if(g>=3)S=Math.max(S,S0);}
    else{const R=fR(el,S);
      if(g===1)S=Math.min(FW[11]*Math.pow(D,-FW[12])*(Math.pow(S+1,FW[13])-1)*Math.exp(FW[14]*(1-R)),S/Math.exp(FW[17]*FW[18]));
      else S=S*(Math.exp(FW[8])*(11-D)*Math.pow(S,-FW[9])*(Math.exp(FW[10]*(1-R))-1)*(g===2?FW[15]:1)*(g===4?FW[16]:1)+1);}
    D=D-FW[6]*(g-3)*(10-D)/9;D=fClampD(FW[7]*(FW[4]-Math.exp(FW[5]*3)+1)+(1-FW[7])*D);}
  S=Math.max(0.01,Math.min(36500,S));
  if(g===1){if(reps>0)lap++;reps=0;ivl=0;due=t;}
  else{reps++;ivl=fIvl(S);due=t+ivl;}
  ef=Math.round(Math.min(330,Math.max(130,330-(D-1)*200/9)));
  return [due,ivl,ef,reps,lap,t,+S.toFixed(3),+D.toFixed(3)];
}
function cardR(id){const st=P.c[id];if(!st)return 0;const {S}=fState(st);return fR(today()-(st[5]==null?today():st[5]),S);}
function dueIds(){const t=today();return Object.keys(P.c).filter(id=>CARD[id]&&P.c[id][0]<=t&&!isSusp(id)).map(id=>[id,cardR(id)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);}
/* leeches: cards that keep failing */
const LEECH=4;
const isLeech=id=>{const st=P.c[id];return !!(st&&(st[4]||0)>=LEECH);};
function leechIds(){return Object.keys(P.c).filter(id=>CARD[id]&&isLeech(id)&&!isSusp(id)&&P.c[id][1]<21).sort((a,b)=>P.c[b][4]-P.c[a][4]);}
/* suspended («отложенные») cards: P.us[unit].ss = {cardId: day} (older builds kept it in .sp, which is also the speaking history; ssOf() moves it); stored and synced with the unit's progress */
function ssOf(us){if(!us)return null;if(us.sp&&!Array.isArray(us.sp)){us.ss=Object.assign(us.ss||{},us.sp);delete us.sp;}return us.ss||null;}
function isSusp(id){const c=CARD[id],s=c&&ssOf(P.us[c.u]);return !!(s&&s[id]);}
function suspIds(){const out=[];for(const uid in P.us){const sp=ssOf(P.us[uid]);if(sp)for(const id in sp)if(sp[id]&&CARD[id])out.push(id);}return out;}
function setSusp(id,on){const c=CARD[id];if(!c)return;const us=P.us[c.u]||(P.us[c.u]={});const sp=ssOf(us)||(us.ss={});if(on)sp[id]=today();else delete sp[id];touchUnit(c.u);}
/* the rule link always opens the unit's theory tab, also from the same unit's cards */
document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('[data-lt]'))VIEW.nextTab='theory';},true);
function leechHTML(c,s){const st=P.c[c.id];if(!st||isSusp(c.id))return '';const u=UB[c.u];if(!u)return '';
  if(s){const sw=(s.wr&&s.wr[c.id])||0;if((st[4]||0)<LEECH&&sw<2)return '';const us=P.us[c.u]||(P.us[c.u]={}),ln=us.ln||(us.ln={}),k=s.pos+':'+c.id;
    const full=!ln[c.id]||s.lnAt===k;if(!ln[c.id]){ln[c.id]=today();touchUnit(c.u);}if(full)s.lnAt=k;
    const btns=`<a class="btn" href="${unitHash(u)}" data-lt="1">Правило: ${esc(unitLabel(u))}</a><button class="btn ghost" data-sp="1">Отложить карточку</button>`;
    if(!full)return `<div class="leech"><div class="row">${btns}</div></div>`;
    return `<div class="leech"><b>Эта карточка пока не даётся</b> — ${(st[4]||0)>=LEECH?'ошибок: '+st[4]:plural(sw+1,'ошибка','ошибки','ошибок')+' подряд'}. Обычно мешает одна непонятая деталь — перечитай правило в теории юнита. Можно и отложить карточку: она перестанет приходить в повторение, а вернуть её можно в разделе «Повторение».<div class="row" style="margin-top:8px">${btns}</div></div>`;}
  if((st[4]||0)<LEECH)return '';
  return `<div class="leech"><b>Эта карточка не держится в памяти</b> — ошибок: ${st[4]}. Перечитай правило — обычно мешает одна непонятая деталь.<div class="row" style="margin-top:8px"><a class="btn" href="${unitHash(u)}" data-lt="1">Правило: ${esc(unitLabel(u))}</a></div></div>`;}
/* «Почему?» — explanation of the learner's answer by Claude */
async function aiExplain(c,r){
  const u=UB[c.u];const task=c.y==='c'?`${plain(c.f)}\nOptions: ${c.o.join(' | ')}`:c.y==='b'?`Build the English sentence for: ${c.ru}`:plain(c.f)+(c.ru?`\n(Russian meaning: ${c.ru})`:'');
  const given=r&&String(r.given||'').trim()?r.given:'(no answer — the learner pressed «I don\'t know»)';
  const ok=!!(r&&(r.ok||r.ov));
  const prompt=`You are a friendly English grammar tutor for a Russian speaker (level A2–B1).
Exercise type: ${TYPE[c.y]||c.y}. Unit ${c.u}: ${plain(u?u.t:'')}.
Task: ${task}
Correct answer: ${ansOf(c)}${c.full?`\nFull sentence: ${plain(c.full)}`:''}
Rule note: ${plain(c.x||'')}
Learner's answer: ${given}
Verdict: ${ok?'correct':'wrong'}.
Explain in Russian, addressing the learner with «ты», ${ok?'why this answer is right (what signal in the sentence shows it), and one typical trap to avoid':'what exactly is wrong in the learner\'s answer, why the correct form is needed here (point to the signal words), and how to recognise this case next time'}. Be concrete, no general lectures.
Reply with only JSON: {"why":"2–4 short sentences","tip":"one short memory tip or contrast example in English with Russian translation"}`;
  const j=await SMP.api.json(prompt,{modelTier:'quick',cache:false});
  if(!j||!j.why)throw{code:'invalid_json'};return{why:String(j.why).slice(0,700),tip:String(j.tip||'').slice(0,300)};
}
function aiName(){if(window.EGU_SITE&&typeof siteProv==='function'){const p=siteProv();return p==='gemini'?'Gemini':p==='openai'?'ChatGPT':p==='anthropic'?'Claude':'ИИ';}return 'Claude';}
const exCan=c=>!!SMP.api&&!SMP.denied&&c.y!=='q';
function exHTML(ex){if(!ex)return '';if(ex.busy)return `<div class="ai-box"><span class="spin"></span> ${esc(aiName())} разбирает твой ответ…</div>`;if(ex.err)return `<div class="ai-box bad-t">${esc(ex.err)}</div>`;
  return `<div class="ai-box ex"><b>Почему так</b><div>${esc(ex.why)}</div>${ex.tip?`<div class="small"><span class="muted">Запомни:</span> ${esc(ex.tip)}</div>`:''}</div>`;}
function bindExplain(box,st,c,rerender){const b=$('#exBtn',box);if(!b)return;b.addEventListener('click',async()=>{const cid=c.id;st.ex={busy:1};rerender();
  try{const j=await aiExplain(c,st.res||st.cur);if(st.exFor!==cid)return;st.ex=j;}catch(e){if(st.exFor!==cid)return;st.ex={err:smpErr(e)};}rerender();});}
/* pretest («разминка» before theory) */
function pretestCards(u,reserve){const res=reserve||new Set();
  const cs=shuffle(u.c.filter(c=>c.y==='c'&&!res.has(c.id)));
  const gs=shuffle(u.c.filter(c=>c.y==='g'&&!res.has(c.id)&&!c.a.some(isEmptyAns)&&plain(c.a[0]).split(/\s+/).length<=3));
  const out=[];if(cs[0])out.push(cs[0]);if(cs.length>=3)out.push(cs[1]);else if(gs[1])out.push(gs[1]);if(gs[0])out.push(gs[0]);
  return out.slice(0,3);}
function pretestHTML(u,reserve){const st=P.us[u.id];if((st&&st.on)||unitStats(u).seen>0||(P.m.preDone||{})[u.id]){PRE[u.id]=[];return '';}
  const cs=pretestCards(u,reserve);if(cs.length<2){PRE[u.id]=[];return '';}PRE[u.id]=cs;
  return `<section class="ls-sec ls-pre" id="ls-pre"><div class="ls-q-h">Разминка до теории · 1 минута</div><p class="small muted" style="margin:0 0 10px">Попробуй ответить, даже наугад. Ошибаться здесь нормально: вопрос заранее направляет внимание, и правило потом запоминается лучше. Ответы не влияют на статистику.</p>
   ${cs.map((c,i)=>`<div class="pre-q" data-pre="${i}"><div class="ls-q-f">${md(c.f)}</div>${c.y==='c'?`<div class="pre-o">${c.o.map((o,k)=>`<button class="chip" data-po="${k}">${esc(o)}</button>`).join('')}</div>`:`<div class="ls-q-row"><input class="inp" data-en placeholder="Твой вариант…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn" data-pg="1">Ответить</button></div>`}<div class="pre-fb small" hidden></div></div>`).join('')}
   <div class="pre-sum small" id="preSum" hidden></div>
   <div class="row" style="margin-top:6px"><button class="lnk" id="preSkip">пропустить разминку</button></div></section>`;}
const PRE={};
function pretestBind(u,tab){const box=$('.ls-pre',tab);if(!box)return;const cs=PRE[u.id]||[];let done=0,right=0;
  const fin=(el,c,ok,typo)=>{el.dataset.d=1;done++;if(ok)right++;const fb=$('.pre-fb',el);fb.hidden=false;srAt(fb);const f=fullOf(c);
    fb.innerHTML=`${ok?'<b class="ok-t">✓ Угадал!</b>':typo?`<b class="warn-t">Почти — проверь написание: ${esc(ansOf(c))}</b>`:`<b class="warn-t">Правильно: ${esc(ansOf(c))}</b>`} <span class="muted">— ответ найдёшь в правиле ниже.</span>${f?` ${spkBtn(f,'sm')}`:''}`;
    if(done>=cs.length){const pd=P.m.preDone||(P.m.preDone={});pd[u.id]=1;persist();const sm=$('#preSum',box);if(sm){sm.hidden=false;sm.innerHTML=`<b>Разминка: ${right} из ${cs.length}.</b> Ниже в уроке разберём, почему именно так.`;}const sk=$('#preSkip',box);if(sk)sk.hidden=true;}};
  $$('.pre-q',box).forEach(el=>{const c=cs[+el.dataset.pre];
    $$('[data-po]',el).forEach(b=>b.addEventListener('click',()=>{if(el.dataset.d)return;const k=+b.dataset.po;b.classList.add(k===c.k?'ok':'bad');$$('[data-po]',el).forEach(x=>{if(+x.dataset.po===c.k)x.classList.add('ok');x.disabled=true;});fin(el,c,k===c.k,false);}));
    const gb=$('[data-pg]',el);if(gb){const inp=$('input',el);const go=()=>{if(el.dataset.d)return;if(!inp.value.trim()){inp.focus();return;}const r=judge(c,inp.value);inp.disabled=true;gb.disabled=true;fin(el,c,r.ok,r.typo);};gb.addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});}});
  const sk=$('#preSkip',box);if(sk)sk.addEventListener('click',()=>{const pd=P.m.preDone||(P.m.preDone={});pd[u.id]=1;persist();box.remove();});}
/* spoken answer check */
function spkTarget(t){return plain(t).replace(/^[^A-Za-z:]*[А-Яа-яЁё][^A-Za-z:]*:\s*/,'').replace(/\s*\((?:[^()]*[А-Яа-яЁё][^()]*|\s*(?:not|AmE|BrE|=)[^()]*)\)/g,' ').replace(/\s[→=]\s/g,' ').replace(/\s+/g,' ').trim();}
function speakDiff(given,target){const a=normBase(given).split(' ').filter(Boolean),b=normBase(spkTarget(target)).split(' ').filter(Boolean);return a.length?lev(a,b):b.length;}
