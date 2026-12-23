/* ================= learn v5: structured input · worked examples · self-explanation ================= */
const MI_BAD=/пример|перевод|example|форма|form\b|утвержд|отриц|вопрос|кратк|full|short|глагол|verb|правильно|неправильно|ошибка|значение|конструкция|время|хвостик|→|^\s*$/i;
const HAS_RU=/[А-Яа-яЁё]/,HAS_EN=/[A-Za-z]/;
function miLabel(h){h=plain(h).trim();const d=h.split(/\s+—\s+/);
  if(d.length>1){const rt=d.slice(1).join(' — ').trim();return HAS_RU.test(rt)?rt:HAS_RU.test(d[0])?d[0].trim():rt;}
  const m=h.match(/^([^(]*?)\s*\(([^)]+)\)\s*$/);
  if(m){const o=m[1].trim(),i=m[2].trim(),oru=HAS_RU.test(o),iru=HAS_RU.test(i);if(iru&&!oru)return i;if(oru&&!iru)return o;return iru?i:(o||i);}
  return h;}
function isMeaningTable(L,rows){if(L[0].toLowerCase()===L[1].toLowerCase())return false;
  if(!HAS_RU.test(L[0])||!HAS_RU.test(L[1]))return false;
  if(rows.some(r=>r.some(c=>c&&c[0]&&plain(c[0]).includes('→'))))return false;
  const cells=rows.flatMap(r=>r.map(c=>c&&c[0]?plain(c[0]).trim():'')).filter(x=>HAS_EN.test(x));
  return cells.length>0&&(cells.filter(x=>x.split(/\s+/).length>=3).length/cells.length)>=0.6;}
function miSentence(en){const s=String(en);const parts=s.match(/[^.!?]+[.!?]*/g)||[s];const hit=parts.filter(p=>/\*\*/.test(p));return(hit.length?hit.join(' '):s).replace(/\s*\([^)]*\)\s*/g,' ').replace(/\s+/g,' ').trim();}
function meaningItems(u){const out=[];
  for(const p of u.p){if(!p.x||!p.x.length||p.x[0].length!==2)continue;const [head,...rows]=p.x;const H=head.map(c=>plain(c[0]));
    if(H.some(h=>MI_BAD.test(h))||rows.length<2||rows.some(r=>r.length!==2))continue;const L=H.map(miLabel);if(!isMeaningTable(L,rows))continue;
    rows.forEach(r=>r.forEach((cell,ci)=>{if(!cell||!cell[0]||!HAS_EN.test(cell[0]))return;out.push({en:miSentence(cell[0]),full:cell[0],ru:cell[1]||'',k:ci,opts:L,h:H});}));}
  const by=[0,1].map(k=>shuffle(out.filter(x=>x.k===k)));const res=[];for(let i=0;i<3;i++)for(const b of by)if(b[i])res.push(b[i]);
  return shuffle(res).slice(0,6);}
function prepMean(u){const it=meaningItems(u);MIX[u.id]=it.length>=4?it:null;return !!MIX[u.id];}
function meaningHTML(u,n){const it=MIX[u.id];if(!it)return '';
  return `<section class="ls-sec" id="ls-mean"><div class="ls-k"><i>${n}</i>Пойми смысл</div><p class="small muted" style="margin:0 0 10px">Слушай или читай фразу и определи, <b>что она значит</b>. Подсказок-выделений нет — смысл нужно понять по самой форме. Так мозг связывает форму со значением, а не просто заучивает правило.</p>
   ${it.map((x,i)=>`<div class="mi" data-mi="${i}"><div class="mi-s"><span>${esc(plain(x.en))}</span>${spkBtn(x.full,'sm')}</div><div class="mi-o">${x.opts.map((o,k)=>`<button class="chip" data-mk="${k}">${esc(o)}</button>`).join('')}</div><div class="mi-fb small" hidden></div></div>`).join('')}
   <div class="mi-sc small muted" id="miSc"></div></section>`;}
const MIX={};
function meaningBind(u,tab){const it=MIX[u.id];if(!it)return;let ok=0,n=0;
  $$('.mi',tab).forEach(el=>{const x=it[+el.dataset.mi];$$('[data-mk]',el).forEach(b=>b.addEventListener('click',()=>{if(el.dataset.d)return;el.dataset.d=1;n++;const k=+b.dataset.mk,good=k===x.k;if(good)ok++;
    $$('[data-mk]',el).forEach(z=>{z.disabled=true;if(+z.dataset.mk===x.k)z.classList.add('ok');});if(!good)b.classList.add('bad');
    const fb=$('.mi-fb',el);fb.hidden=false;srAt(fb);fb.innerHTML=`${good?'<b class="ok-t">✓ Верно.</b>':`<b class="bad-t">✗ Здесь «${esc(x.opts[x.k])}».</b>`} ${md(x.en)}${x.ru?` <span class="muted">— ${esc(x.ru)}</span>`:''}`;
    if(n===it.length){const sc=$('#miSc',tab);if(sc)sc.innerHTML=ok===n?'<b class="ok-t">Все значения определены верно — форма и смысл связаны.</b>':`Верно ${ok} из ${n}. Перечитай таблицы в «Употреблении» — смотри на форму, а не на отдельные слова.`;}}));});}
/* worked examples with fading: 1 solved → 1 spoiler-free hint → 1 on your own */
function workedAnsTokens(c){const raw=c.y==='c'?[c.o[c.k]]:(c.a||[]);const out=[];
  for(const a of raw){const t=plain(a).trim().toLowerCase();if(!t||isEmptyAns(t))continue;out.push(t);
    const t2=t.replace(/^(?:i|you|he|she|it|we|they)\s+/,'');if(t2&&t2.length>=2&&t2!==t)out.push(t2);}
  return [...new Set(out)].sort((a,b)=>b.length-a.length);}
const WK_STOP=new Set(['to','a','an','the','of','in','on','at','for','by','and','or','not']);
function workedWords(t){return(plain(t||'').toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g)||[]);}
/* answer words = words of the full sentence and of every accepted answer that the task itself does not show */
function workedAnsWords(c){const shown=new Set(workedWords(c.f));const src=[fullOf(c)||'',...(c.y==='c'?[c.o[c.k]]:(c.a||[]))].join(' ');
  return [...new Set(workedWords(src).filter(w=>!shown.has(w)&&!WK_STOP.has(w)))];}
function workedLeaks(t,toks,words){const low=plain(t).toLowerCase();
  if(toks.some(a=>a.length>=2&&new RegExp('(?<![a-z\'])'+a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z\'])','i').test(low)))return true;
  if(words&&words.length){const ws=new Set(workedWords(t));return words.some(w=>ws.has(w));}return false;}
function workedHint(c){const raw=plain(c.x||'').trim();if(!raw)return '';const t0=workedAnsTokens(c),ws=workedAnsWords(c),L=t=>workedLeaks(t,t0,ws);
  let h=raw;if(h.includes('→')){const kept=[];for(const p of h.split('→')){const t=p.trim();if(L(t)){const pre=t.split(':')[0].trim();if(pre&&pre!==t&&!L(pre))kept.push(pre);break;}kept.push(t);}h=kept.join(' → ');}
  h=h.replace(/\s*\([^()]*\)/g,m=>L(m)?'':m);
  const tr=h.match(/[:—–]\s*([^:.;!?]+)[.!?]*$/);if(tr&&L(tr[0]))h=h.slice(0,tr.index);
  if(L(h))h=h.split(/(?<=[.!?])\s+|;\s*/).filter(s=>!L(s)).join(' ');
  if(L(h)&&h.includes(':')){const i=h.indexOf(':');if(!L(h.slice(0,i)))h=h.slice(0,i);}
  h=h.replace(/\s{2,}/g,' ').replace(/^[\s.,;:\-—–→]+|[\s.,;:\-—–→]+$/g,'');
  if(!h||L(h)||h.length<12)return '';
  return /[.!?»")]$/.test(h)?h:h+'.';}
function workedCards(u,used){const uSet=used||new Set((PRE[u.id]||[]).map(c=>c.id));
  const pool=shuffle(u.c.filter(c=>(c.y==='c'||(c.y==='g'&&!c.a.some(isEmptyAns)))&&plain(c.x||'').length>=12&&!uSet.has(c.id)));
  if(pool.length<2)return [];
  const step2=pool.find(c=>workedHint(c))||pool[1];
  const rest=pool.filter(c=>c!==step2);
  const res=[rest[0],step2,rest[1]].filter(Boolean);
  res.forEach(c=>uSet.add(c.id));return res;}
function prepWork(u,used){const cs=workedCards(u,used);WEX[u.id]=cs.length>=2?cs:null;return !!WEX[u.id];}
function workedHTML(u,n){const cs=WEX[u.id];if(!cs)return '';
  const step=(c,i)=>{const lab=['Пример с разбором','Подсказка дана — ответь сам','Теперь полностью сам'][i];
    if(i===0)return `<div class="we"><div class="we-h"><span class="we-n">1</span>${lab}</div><div class="we-t">${md(c.f)}</div><div class="we-r"><span class="muted small">Как думаем:</span> ${md(c.x)}</div><div class="we-a"><span class="muted small">Ответ:</span> <b>${esc(ansOf(c))}</b></div>${fullOf(c)?`<div class="full"><span>${md(fullOf(c))}</span>${spkBtn(fullOf(c))}</div>`:''}</div>`;
    const hint=i===1?(workedHint(c)||'Обрати внимание на смысл и слова-сигналы в предложении.'):'';
    return `<div class="we" data-we="${i}"><div class="we-h"><span class="we-n">${i+1}</span>${lab}</div><div class="we-t">${md(c.f)}</div>${c.ru?`<div class="ruh">${esc(c.ru)}</div>`:''}${i===1?`<div class="we-r"><span class="muted small">Подсказка:</span> ${nbs(esc(hint))}</div>`:'<div class="small muted">Сначала найди в предложении слово-подсказку, потом выбери форму.</div>'}
      ${c.y==='c'?`<div class="pre-o">${c.o.map((o,k)=>`<button class="chip" data-wo="${k}">${esc(o)}</button>`).join('')}</div>`:`<div class="ls-q-row"><input class="inp" data-en placeholder="Твой ответ…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn" data-wg="1">Ответить</button></div>`}<div class="we-fb small" hidden></div></div>`;};
  return `<section class="ls-sec" id="ls-work"><div class="ls-k"><i>${n}</i>Разбор: как думать</div><p class="small muted" style="margin:0 0 10px">Сначала смотришь, как решает знающий человек, потом делаешь сам — с подсказкой без ответа и полностью самостоятельно. Так переход от правила к практике идёт плавно.</p>${cs.map(step).join('')}</section>`;}
const WEX={};
function workedBind(u,tab){const cs=WEX[u.id];if(!cs)return;
  $$('.we[data-we]',tab).forEach(el=>{const i=+el.dataset.we,c=cs[i];const fin=(ok,typo)=>{el.dataset.d=1;el.classList.add(ok?'ok':typo?'mid':'bad');const fb=$('.we-fb',el);fb.hidden=false;srAt(fb);
      fb.innerHTML=`${ok?'<b class="ok-t">✓ Верно!</b>':typo?`<b class="warn-t">Почти — проверь написание: ${esc(ansOf(c))}</b>`:`<b class="bad-t">✗ Правильно: ${esc(ansOf(c))}</b>`}${c.x?`<div><span class="muted">Как думаем:</span> ${md(c.x)}</div>`:''}${fullOf(c)?`<div class="full"><span>${md(fullOf(c))}</span>${spkBtn(fullOf(c))}</div>`:''}`;if(sayAns()&&fullOf(c))say(fullOf(c));};
    $$('[data-wo]',el).forEach(b=>b.addEventListener('click',()=>{if(el.dataset.d)return;const k=+b.dataset.wo;$$('[data-wo]',el).forEach(z=>{z.disabled=true;if(+z.dataset.wo===c.k)z.classList.add('ok');});if(k!==c.k)b.classList.add('bad');fin(k===c.k,false);}));
    const gb=$('[data-wg]',el);if(gb){const inp=$('input',el);const go=()=>{if(el.dataset.d)return;if(!inp.value.trim()){inp.focus();return;}const r=judge(c,inp.value);inp.disabled=true;gb.disabled=true;fin(r.ok,r.typo);};gb.addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});}});}
/* self-explanation («объясни своими словами») */
function selfExHTML(u,n){const prev=((P.us[u.id]||{}).se)||null;
  return `<section class="ls-sec" id="ls-self"><div class="ls-k"><i>${n}</i>Объясни своими словами</div>
   <p style="margin:0 0 6px"><b>Как бы ты объяснил другу: когда нужна эта форма и как она строится?</b></p><p class="small muted" style="margin:0 0 10px">2–3 предложения по-русски, можно с примером. Когда объясняешь сам, становится видно, что понял, а что нет — это одна из самых сильных техник запоминания.</p>
   <textarea class="pin" id="seIn" rows="3" placeholder="Например: эту форму используют, когда…">${esc(prev&&prev.t||'')}</textarea>
   <div class="act"><button class="btn pri" id="seGo">${aiOK()?'Проверить с '+esc(aiName()):'Сравнить с образцом'}</button>${D.api?`<button class="ico mic" id="seMic" aria-label="Сказать">${IC.mic}</button>`:''}</div><div id="seOut">${prev&&prev.r?seResHTML(prev.r):''}</div></section>`;}
function seResHTML(r){return `<div class="ai-box se ${r.score>=80?'ok':r.score>=50?'':'no'}"><b>Понимание: ${r.score}%</b>${r.good?`<div><span class="ok-t">✓</span> ${esc(r.good)}</div>`:''}${r.missing?`<div><span class="warn-t">＋</span> ${esc(r.missing)}</div>`:''}${r.wrong?`<div><span class="bad-t">✗</span> ${esc(r.wrong)}</div>`:''}${r.model?`<div class="small"><span class="muted">Как сказать точнее:</span> ${esc(r.model)}</div>`:''}</div>`;}
function selfExBind(u,tab){const b=$('#seGo',tab);if(!b)return;const inp=$('#seIn',tab),out=$('#seOut',tab);const m=$('#seMic',tab);if(m)m.addEventListener('click',()=>micClick(m,inp));
  b.addEventListener('click',async()=>{const t=inp.value.trim();
    if(!SMP.api){if(t){const us=P.us[u.id]||(P.us[u.id]={});us.se=Object.assign(us.se||{},{t:t.slice(0,600),d:today()});touchUnit(u.id);}
      out.innerHTML=`<div class="ai-box"><b>Образец</b><div>${md(u.k||'')}</div>${(u.f||[]).length?`<div class="small"><span class="muted">Форма:</span> ${u.f.map(x=>esc(plain(x))).join(' · ')}</div>`:''}${(u.ru||[]).length?`<div class="small"><span class="muted">По-русски:</span> ${md(u.ru[0])}</div>`:''}<div class="small muted">Сравни со своим объяснением: всё ли ты назвал — когда, как строится, чем отличается от похожей формы?</div></div>`;return;}
    if(t.length<15){toast('Напиши хотя бы одно-два предложения');return;}
    b.disabled=true;out.innerHTML=`<div class="ai-box"><span class="spin"></span> ${esc(aiName())} читает твоё объяснение…</div>`;
    const prompt=`You are an English grammar tutor. A Russian-speaking learner (A2–B1) explains in Russian the grammar of Unit ${u.id} "${plain(u.t)}" in their own words.
Key idea of the unit: ${plain(u.k||'')}
Forms: ${(u.f||[]).map(plain).join(' | ')}
Main points: ${u.p.map(p=>plain(p.h)).join('; ')}
Learner's explanation: ${t}
Evaluate how well the learner understands WHEN to use the form and HOW it is built. Be encouraging but precise. Address the learner with «ты», in Russian.
Reply with only JSON: {"score":0-100,"good":"what is correct (1 sentence)","missing":"the most important missing point, or empty","wrong":"a misconception, or empty","model":"a short correct explanation in 1–2 sentences in Russian with one English example"}`;
    try{const r=await SMP.api.json(prompt,{modelTier:'quick',cache:false});const R={score:Math.max(0,Math.min(100,+r.score||0)),good:String(r.good||''),missing:String(r.missing||''),wrong:String(r.wrong||''),model:String(r.model||'')};
      out.innerHTML=seResHTML(R);const us=P.us[u.id]||(P.us[u.id]={});us.se={t:t.slice(0,600),r:R,d:today()};touchUnit(u.id);}
    catch(e){out.innerHTML=`<div class="ai-box bad-t">${esc(smpErr(e))}</div>`;}
    b.disabled=false;});}

