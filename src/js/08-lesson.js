/* ================= lesson (theory) v2 ================= */
function fmlPartHTML(p){const t=p.trim();
  const sm=t.match(/^([^*]+?)\s+(\*\*.+?\*\*)$/);
  if(sm){return `<b class="fx-s">${md(sm[1].trim())}</b><b class="fx-a">${md(sm[2])}</b>`;}
  let c='fx-s';
  if(/\*\*/.test(t))c='fx-a';
  else if(/^(V(-ing|-ed|1|2|3)?|V3|V2|to|to V|-ing|глагол.*|прилагательное.*|существительное.*|кто-то|sb|something|sth|adj|noun|object)$/i.test(t)||/^V\b/.test(t))c='fx-v';
  return `<b class="${c}">${md(t)}</b>`;}
function fmlChips(line){
  let lab='',s=line;const m=s.match(/^([А-Яа-яЁё][^:]{0,28}):\s*(.*)$/);if(m){lab=m[1];s=m[2];}
  const items=s.split(/\s+·\s+/).map(it=>{
    if(!/\s\+\s/.test(it))return `<span class="fx-ex">${md(it)}</span>`;
    return `<span class="fx">${it.split(/\s+\+\s+/).map((p,i)=>(i?'<i class="fx-p">+</i>':'')+fmlPartHTML(p)).join('')}</span>`;});
  return `<div class="fx-row">${lab?`<div class="fx-lab">${esc(lab)}</div>`:''}<div class="fx-items">${items.join('')}</div></div>`;
}
function fmlLegendHTML(fxHtml){
  if(!fxHtml.includes('class="fx"'))return '';
  const parts=[];
  if(fxHtml.includes('class="fx-a"'))parts.push('<span><b class="fx-a">&nbsp;&nbsp;</b> вспомогательное / маркер</span>');
  if(fxHtml.includes('class="fx-v"'))parts.push('<span><b class="fx-v">&nbsp;&nbsp;</b> форма глагола</span>');
  if(fxHtml.includes('class="fx-s"'))parts.push('<span><b class="fx-s">&nbsp;&nbsp;</b> кто / что</span>');
  return parts.length?`<div class="fx-leg small muted">${parts.join('')}</div>`:'';
}
function readMin(u){const t=[u.k,u.in&&u.in.ru,...u.p.flatMap(p=>[p.h,...p.d,...p.e.map(e=>e[0]+' '+(e[1]||''))]),...u.ru,...u.m.flat(),...u.tip].join(' ');return Math.max(3,Math.round(t.split(/\s+/).length/150));}
function lessonChecks(u,used,reserve,pqFulls){
  const uSet=used||new Set(),pq=pqFulls||new Set(),out=[];
  const add=c=>{if(!c||out.some(x=>x.id===c.id))return;out.push(c);};
  if(reserve&&!uSet.has(reserve.id))add(reserve);
  for(const c of u.c)if(out.length<3&&c.y==='c'&&!uSet.has(c.id))add(c);
  for(const c of u.c)if(out.length<3&&c.y==='g'&&!uSet.has(c.id))add(c);
  if(out.length<3&&u.xc){const exPool=shuffle(u.xc.filter(c=>!uSet.has(c.id)&&!pq.has(normBase(c.full||''))));for(const c of exPool)if(out.length<3)add(c);}
  if(out.length<3){for(const c of u.c)if(out.length<3&&(c.y==='c'||c.y==='g'))add(c);}
  return out.slice(0,3);
}
function cheatText(u){return [unitLabel(u)+' — '+plain(u.t),'Суть: '+plain(u.k),...u.f.map(x=>'• '+plain(x)),...u.p.map(p=>'— '+plain(p.h)+(p.e[0]?': '+plain(p.e[0][0]):'')),u.sw.length?'Подсказки: '+u.sw.join(', '):''].filter(Boolean).join('\n');}
function lessonRelHTML(u){
  const ds=typeof duelsOf==='function'?duelsOf(u.id):[];
  const hasTense=typeof TENSES!=='undefined'&&TENSES.some(t=>t.units&&t.units.includes(String(u.id)));
  if(!ds.length&&!hasTense)return '';
  return `<div class="box ls-rel"><div class="ls-rel-h"><b>Сравни с похожими темами</b><span class="small muted">Чтобы не путать формы в реальной речи</span></div><div class="chips" style="margin-top:8px">${ds.map(d=>`<a class="chip" href="#compare-${esc(d.id)}">⇄ ${esc(duelHeads(d).join(' vs '))}</a>`).join('')}${hasTense?'<a class="chip" href="#tenses">🗺 Карта 12 времён</a>':''}</div></div>`;
}
const LSEC=[['sit','Ситуация'],['core','Суть'],['form','Форма'],['use','Употребление'],['mean','Смысл'],['work','Разбор'],['check','Проверь себя'],['mist','Ошибки'],['self','Объясни'],['sum','Шпаргалка']];
const LS_STEPS=['Ситуация','Суть','Примеры','Практика','Итог'];
const LS_CUR={};
function tabTheory(u,tab){
  document.body.classList.toggle('hide-ru',!P.m.showRu);
  let root=$('.lsn-root',tab);if(!root){tab.innerHTML='<div class="lsn-root"></div>';root=$('.lsn-root',tab);}
  const mode=P.m.lmode==='sum'?'sum':P.m.lmode==='step'?'step':'full';
  const rich=mode!=='sum';
  const I=u.in||null;let n=0;const num=()=>++n;const PQ=[];const pqFulls=new Set();
  const chkReserve=u.c.find(c=>c.y==='c')||null;
  const reserveSet=new Set(chkReserve?[chkReserve.id]:[]);
  const _pre=rich?pretestHTML(u,reserveSet):'';
  const usedIds=new Set((PRE[u.id]||[]).map(c=>c.id));
  if(chkReserve)usedIds.add(chkReserve.id);
  const _mi=rich&&prepMean(u),_we=rich&&prepWork(u,usedIds);
  if(chkReserve)usedIds.delete(chkReserve.id);
  const ptData=u.p.map((p,pi)=>{let ex=p.e,pq=null;
    if(rich&&ex.length>=3){for(let k=ex.length-1;k>=2&&!pq;k--){const it=mkCloze(ex[k][0],ex[k][1]);if(it){pq={f:it.f,a:it.a,full:it.full,ru:plain(ex[k][1]||'')};ex=ex.filter((_,j)=>j!==k);}}}
    if(pq){PQ[pi]=pq;pqFulls.add(normBase(pq.full));}return{p,ex,pq};});
  const chk=rich?lessonChecks(u,usedIds,chkReserve,pqFulls):[];
  const dgCode=diagOf(u);
  const sPre=rich?_pre:'';
  const sSit=rich&&I?`<section class="ls-sec ls-hero" id="ls-sit"><div class="ls-k"><i>${num()}</i>Ситуация</div><p class="ls-story">${md(I.ru)}</p>
     <div class="ls-model"><div><div class="en">${md(I.en)}</div><div class="rt">${esc(I.tr)}</div></div>${spkBtn(I.en)}</div>
     ${(u.cq||[]).length?`<div class="ls-ccq"><div class="ls-sub">Проверь, что понял смысл фразы</div>${u.cq.map((q,qi)=>`<div class="ccq" data-q="${qi}"><div class="ccq-q">${esc(q.q)}</div><div class="ccq-o">${q.o.map((o,oi)=>`<button class="chip" data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="ccq-f" hidden></div></div>`).join('')}</div>`:''}</section>`:'';
  const sCore=`<section class="ls-sec" id="ls-core"><div class="ls-k"><i>${rich?num():'•'}</i>Суть</div><div class="key">${md(u.k)}</div>${dgCode?diagHTML(dgCode):''}</section>`;
  let sForm='',sUse='',sMean='',sWork='',sChk='',sMist='',sSelf='',sRel='';
  if(rich){
    if(u.f.length){const fxHtml=u.f.map(fmlChips).join('');
      sForm=`<section class="ls-sec" id="ls-form"><div class="ls-k"><i>${num()}</i>Как строится</div><div class="fx-box">${fxHtml}</div>${fmlLegendHTML(fxHtml)}</section>`;}
    sUse=`<section class="ls-sec" id="ls-use"><div class="ls-k"><i>${num()}</i>Когда употреблять</div>`;
    ptData.forEach(({p,ex,pq},pi)=>{const shown=ex.slice(0,2),more=ex.slice(2);
      sUse+=`<article class="ls-pt"><div class="ls-pn">${pi+1}</div><div class="ls-pb"><h3>${md(p.h)}</h3>${p.d.map(x=>`<p>${md(x)}</p>`).join('')}`;
      if(p.x.length){const [head,...rows]=p.x;const avg=rows.length?rows.flat().reduce((a,c)=>a+plain(c[0]).length,0)/Math.max(1,rows.flat().length):0;const tcls=head.length===2?(avg<=34?'two':'pair'):'';sUse+=`<div class="scroll"><table class="tb stack ${tcls}"><thead><tr>${head.map(c=>`<th>${cellHTML(c,true)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${cellHTML(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
      if(shown.length)sUse+=`<div class="ls-ex">${shown.map(([en,ru])=>exRow(en,ru)).join('')}${more.length?`<div class="ls-more" hidden>${more.map(([en,ru])=>exRow(en,ru)).join('')}</div><button class="btn ghost ls-mb">Ещё ${plural(more.length,'пример','примера','примеров')}</button>`:''}</div>`;
      if(pq)sUse+=`<div class="ls-q" data-pq="${pi}"><div class="ls-q-h">Проверь себя</div><div class="ls-q-f">${md(pq.f)}</div><div class="ruh">${esc(pq.ru)}</div><div class="ls-q-row"><input class="inp ls-q-in" placeholder="Вставь пропуск…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn pri ls-q-ok">Проверить</button></div><div class="ls-q-fb" hidden></div></div>`;
      sUse+='</div></article>';});
    if(u.sw.length)sUse+=`<div class="box"><h4>Слова-подсказки</h4><div class="chips">${u.sw.map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>`;
    if(u.ru.length)sUse+=`<div class="box ru"><h4>Как это по-русски</h4>${u.ru.map(x=>`<p style="margin:4px 0">${md(x)}</p>`).join('')}</div>`;
    sUse+='</section>';
    if(_mi)sMean=meaningHTML(u,num());if(_we)sWork=workedHTML(u,num());
    if(chk.length)sChk=`<section class="ls-sec" id="ls-check"><div class="ls-k"><i>${num()}</i>Проверь себя</div><p class="small muted" style="margin:0 0 8px">Три свежих вопроса — без оценок и повторов, только чтобы закрепить.</p>${chk.map((c,ci)=>`<div class="lc" data-c="${ci}"><div class="lc-q">${md(c.f)}</div>${c.y!=='c'&&c.ru?`<div class="ruh">${esc(c.ru)}</div>`:''}${c.y==='c'?`<div class="opts">${c.o.map((o,oi)=>`<button class="opt" data-o="${oi}">${esc(o)}</button>`).join('')}</div>`:`<div class="ls-q-row"><input type="text" class="inp lc-in" placeholder="Твой ответ…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn pri lc-ok">Проверить</button></div>`}<div class="lc-f" hidden></div></div>`).join('')}<div class="lc-sum small" id="lcSum"></div></section>`;
    if(u.m.length)sMist=`<section class="ls-sec" id="ls-mist"><div class="ls-k"><i>${num()}</i>Типичные ошибки</div><div class="mx">${u.m.map(([w,r,why])=>`<div class="mx-i"><div class="mx-w"><span>✗</span><div class="mx-t">${md(w)}</div></div><div class="mx-r"><span>✓</span><div class="mx-t">${md(r)}</div>${spkBtn(r,'sm')}</div>${why?`<div class="mx-y">${md(why)}</div>`:''}</div>`).join('')}</div>${u.tip.length?`<div class="box tipb"><h4>Совет</h4>${u.tip.map(x=>`<p style="margin:4px 0">${md(x)}</p>`).join('')}</div>`:''}</section>`;
    sSelf=selfExHTML(u,num());
    sRel=lessonRelHTML(u);
  }
  const sSum=`<section class="ls-sec ls-sum" id="ls-sum"><div class="ls-k"><i>${rich?num():'•'}</i>Шпаргалка</div><div class="sum-c"><div class="sum-h">${esc(unitLabel(u))} · ${esc(u.t)}</div>
     ${u.f.length?`<div class="sum-f fx-box fx-c">${u.f.map(fmlChips).join('')}</div>`:''}
     <ol class="sum-l">${u.p.map(p=>`<li><b>${md(p.h)}</b>${p.e[0]?`<div class="sum-e"><span>${md(p.e[0][0])}</span>${spkBtn(p.e[0][0])}</div>`:''}</li>`).join('')}</ol>
     ${u.sw.length?`<div class="sum-w"><span class="muted small">Подсказки:</span> ${u.sw.map(w=>`<span class="tag">${esc(w)}</span>`).join(' ')}</div>`:''}
     ${u.m.length?`<div class="sum-m small"><b>Не путай</b>${u.m.slice(0,2).map(([w,r])=>`<div class="sm-p"><span class="sm-w">${md(w)}</span><span class="sm-a" aria-hidden="true">→</span><span class="sm-r">${md(r)}</span></div>`).join('')}</div>`:''}</div>
     <div class="row" style="margin-top:10px"><button class="btn" id="lsCopy">Скопировать шпаргалку</button>${mode==='sum'?'<button class="btn ghost" data-lm="full">Открыть полный урок</button>':''}</div></section>`;
  let h=`<div class="lsn${mode==='step'?' step-mode':''}">
   <div class="ls-bar"><div class="seg ls-seg"><button class="chip ${mode==='step'?'on':''}" data-lm="step">По шагам</button><button class="chip ${mode==='full'?'on':''}" data-lm="full">Лента<span class="ls-min"> · ${readMin(u)} мин</span></button><button class="chip ${mode==='sum'?'on':''}" data-lm="sum">Шпаргалка</button></div>
   ${rich?`<button class="chip ${P.m.showRu?'':'on'}" id="ruT">${P.m.showRu?'Скрыть перевод':'Показать перевод'}</button>`:''}<span class="ls-read small" id="lsRead" ${(P.us[u.id]||{}).th?'':'hidden'}>✓ прочитано</span></div>${(()=>{const sid=(P.m.lsPos||{})[u.id];const L=LSEC.find(([k])=>'ls-'+k===sid);return mode==='full'&&L&&sid!=='ls-sit'&&sid!=='ls-sum'?`<button class="chip ls-resume" id="lsResume" data-go="${sid}">↓ Продолжить с раздела «${L[1]}»</button>`:'';})()}`;
  if(mode==='full'){
    h+=`<div class="ls-sticky"><nav class="ls-toc" aria-label="Разделы урока">${LSEC.filter(([k])=>!(k==='sit'&&!I)&&!(k==='form'&&!u.f.length)&&!(k==='mist'&&!u.m.length)&&!(k==='mean'&&!_mi)&&!(k==='work'&&!_we)&&!(k==='check'&&!chk.length)).map(([k,l],i)=>`<a href="#" data-go="ls-${k}"><i>${i+1}</i>${l}</a>`).join('')}</nav><div class="ls-prog"><i id="lsProg"></i></div></div>`;
    h+=sPre+sSit+sCore+sForm+sUse+sMean+sWork+sChk+sMist+sSelf+sRel+sSum;
  }else if(mode==='step'){
    const panes=[sPre+sSit,sCore+sForm,sUse,sMean+sWork+sChk,sMist+sSelf+sRel+sSum];
    const cur=Math.max(0,Math.min(panes.length-1,LS_CUR[u.id]||0));LS_CUR[u.id]=cur;
    h+=`<div class="ls-stepper" id="lsStepper"><div class="ls-st-dots">${LS_STEPS.map((l,i)=>`<button type="button" class="ls-st-b ${i<cur?'done':i===cur?'cur':''}" data-step="${i}" aria-current="${i===cur?'step':'false'}"><i></i><span>${l}</span></button>`).join('')}</div><div class="ls-st-meta"><b id="lsStTitle">Шаг ${cur+1} из ${panes.length} · ${LS_STEPS[cur]}</b><span>${readMin(u)} мин на урок</span></div></div>`;
    h+=panes.map((p,i)=>`<div class="ls-pane" data-st="${i}"${i===cur?'':' hidden'}>${p}</div>`).join('');
    h+=`<div class="ls-st-nav" id="lsStNav"><button class="btn ghost" id="lsPrev"${cur===0?' disabled':''}>← Назад</button><button class="btn pri" id="lsNext">${cur<panes.length-1?'Дальше: '+LS_STEPS[cur+1]+' →':'К практике ↓'}</button></div>`;
  }else{
    h+=sCore+sSum;
  }
  h+=`</div>`;
  root.innerHTML=h;
  const ruBtn=$('#ruT',root);
  if(ruBtn)ruBtn.addEventListener('click',()=>{P.m.showRu=!P.m.showRu;touchMeta();document.body.classList.toggle('hide-ru',!P.m.showRu);ruBtn.classList.toggle('on',!P.m.showRu);ruBtn.textContent=P.m.showRu?'Скрыть перевод':'Показать перевод';if(P.m.showRu)$$('.rt.show',root).forEach(el=>el.classList.remove('show'));});
  $$('[data-lm]',root).forEach(b=>b.addEventListener('click',()=>{P.m.lmode=b.dataset.lm;touchMeta();tabTheory(u,tab);const t=$('.lsn',tab);if(t)t.scrollIntoView({block:'start'});}));
  $$('.rt',root).forEach(el=>{el.tabIndex=0;el.addEventListener('click',()=>el.classList.toggle('show'));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.classList.toggle('show');}});});
  $$('.ls-mb',root).forEach(b=>{b.dataset.t=b.textContent;b.addEventListener('click',()=>{const m=b.previousElementSibling;m.hidden=!m.hidden;b.textContent=m.hidden?b.dataset.t:'Скрыть';});});
  $$('.ls-toc a',root).forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const el=document.getElementById(a.dataset.go);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}));
  // Step-by-Step focus navigation (preserves all answers across panes!)
  if(mode==='step'){
    const panes=$$('.ls-pane',root),dots=$$('.ls-st-b',root),prevB=$('#lsPrev',root),nextB=$('#lsNext',root),tit=$('#lsStTitle',root);
    const goStep=idx=>{const k=Math.max(0,Math.min(panes.length-1,idx));LS_CUR[u.id]=k;
      panes.forEach((p,i)=>{p.hidden=i!==k;});
      dots.forEach((d,i)=>{d.className='ls-st-b '+(i<k?'done':i===k?'cur':'');d.setAttribute('aria-current',i===k?'step':'false');});
      if(tit)tit.textContent=`Шаг ${k+1} из ${panes.length} · ${LS_STEPS[k]}`;
      if(prevB)prevB.disabled=k===0;
      if(nextB)nextB.textContent=k<panes.length-1?`Дальше: ${LS_STEPS[k+1]} →`:'К практике ↓';
      if(k===panes.length-1){const us=P.us[u.id]||(P.us[u.id]={});if(us.th!==today()){us.th=today();touchUnit(u.id);const rb=$('#lsRead',root);if(rb)rb.hidden=false;}}
      const st=$('#lsStepper',root);if(st)st.scrollIntoView({behavior:'smooth',block:'start'});};
    dots.forEach(d=>d.addEventListener('click',()=>goStep(+d.dataset.step)));
    if(prevB)prevB.addEventListener('click',()=>goStep((LS_CUR[u.id]||0)-1));
    if(nextB)nextB.addEventListener('click',()=>{const cur=LS_CUR[u.id]||0;if(cur<panes.length-1)goStep(cur+1);else{const cta=tab.querySelector('.pr-cta');if(cta)cta.scrollIntoView({behavior:'smooth',block:'center'});}});
  }
  // concept checks
  $$('.ccq',root).forEach(box=>{const q=u.cq[+box.dataset.q];$$('button',box).forEach(b=>b.addEventListener('click',()=>{const ok=+b.dataset.o===q.k;const f=$('.ccq-f',box);
    $$('button',box).forEach(x=>x.classList.remove('ok','bad'));b.classList.add(ok?'ok':'bad');f.hidden=false;srAt(f);f.className='ccq-f '+(ok?'ok-t':'bad-t');f.textContent=(ok?'✓ Верно. ':'✗ Не совсем. ')+(ok?q.x:((q.ow&&q.ow[+b.dataset.o])||'Подумай ещё — перечитай фразу выше.'));if(ok)$$('button',box).forEach(x=>x.disabled=true);}));});
  pretestBind(u,root);meaningBind(u,root);workedBind(u,root);selfExBind(u,root);
  // embedded per-point checks
  $$('.ls-q',root).forEach(box=>{const q=PQ[+box.dataset.pq];const inp=$('.ls-q-in',box),bt=$('.ls-q-ok',box),fb=$('.ls-q-fb',box);
    const go=()=>{if(box.dataset.d)return;const v=inp.value;if(!v.trim()){inp.focus();return;}box.dataset.d=1;const r=judge({y:'g',a:[q.a],full:q.full},v);const ok=r.ok;inp.disabled=true;bt.disabled=true;box.classList.add(ok?'ok':r.typo?'mid':'bad');
      fb.hidden=false;srAt(fb);fb.innerHTML=`<b class="${ok?'ok-t':r.typo?'warn-t':'bad-t'}">${ok?'✓ Верно!':r.typo?'Почти — проверь написание:':'✗ Правильно:'}</b> ${ok?'':esc(q.a)}<div class="full"><span>${esc(q.full)}</span>${spkBtn(q.full)}</div>`;
      if(sayAns())say(q.full);};
    bt.addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});});
  // quick checks
  let right=0,ans=0;
  const done=(box,ok,typo,c)=>{ans++;if(ok)right++;const f=$('.lc-f',box);f.hidden=false;srAt(f);const full=fullOf(c);
    f.innerHTML=(ok?'<b class="ok-t">✓ Верно!</b> ':typo?`<b class="warn-t">Почти — проверь написание: ${esc(ansOf(c))}</b> `:`<b class="bad-t">✗ Ответ: ${esc(ansOf(c))}</b> `)+(c.x?`<span class="muted">${md(c.x)}</span>`:'')+(full?`<div class="full"><span>${md(full)}</span>${spkBtn(full,'sm')}</div>`:'');
    if(sayAns()&&full)say(full);
    const s=$('#lcSum',root);if(ans===chk.length)s.innerHTML=right===chk.length?'<b class="ok-t">Отлично, всё верно — переходи к карточкам!</b>':`Верно ${right} из ${chk.length}. Перечитай раздел «Когда употреблять» и попробуй карточки.`;};
  $$('.lc',root).forEach(box=>{const c=chk[+box.dataset.c];
    $$('.opt',box).forEach(o=>o.addEventListener('click',()=>{if(box.dataset.d)return;box.dataset.d=1;const ok=+o.dataset.o===c.k;o.classList.add(ok?'ok':'bad');$$('.opt',box).forEach(x=>{x.disabled=true;if(+x.dataset.o===c.k)x.classList.add('ok');});done(box,ok,false,c);}));
    const bt=$('.lc-ok',box),inp=$('.lc-in',box);
    if(bt){const go=()=>{if(box.dataset.d)return;if(!inp.value.trim()&&!c.a.some(isEmptyAns)){inp.focus();return;}box.dataset.d=1;const r=judge(c,inp.value);inp.disabled=true;bt.disabled=true;done(box,r.ok,r.typo,c);};bt.addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});}});
  const cp=$('#lsCopy',root);if(cp)cp.addEventListener('click',async()=>{const t=cheatText(u);try{await navigator.clipboard.writeText(t);toast('Шпаргалка скопирована');}catch(e){modal(`<h3 style="margin-top:0">Шпаргалка</h3><textarea style="width:100%;min-height:220px" readonly>${esc(t)}</textarea><div class="row" style="justify-content:flex-end"><button class="btn pri" id="cpOk">Закрыть</button></div>`);const k=$('#cpOk');if(k)k.addEventListener('click',closeModal);const ta=$('#modalBody textarea');if(ta){ta.focus();ta.select();}}});
  // reading progress + active section (single rAF handler + horizontal TOC auto-scroll)
  window.removeEventListener('scroll',window.__lsS||(()=>{}));window.__lsS=null;
  if(mode==='full'){const bar=$('#lsProg',root),toc=$('.ls-toc',root),links=$$('.ls-toc a',root),secs=$$('.ls-sec',root);
    let lastSec='',raf=0;
    const update=()=>{raf=0;if(!document.body.contains(root)){window.removeEventListener('scroll',onS);return;}
      const r=root.getBoundingClientRect(),tot=Math.max(1,r.height-window.innerHeight);
      const p=Math.max(0,Math.min(1,(-r.top+80)/tot));
      if(bar)bar.style.width=(p*100)+'%';
      let cur=secs[0];for(const s of secs){if(s.getBoundingClientRect().top<200)cur=s;}
      if(cur){const id=cur.id;
        links.forEach(a=>{const on=a.dataset.go===id;a.classList.toggle('on',on);
          if(on&&id!==lastSec&&toc){const lr=a.getBoundingClientRect(),tr=toc.getBoundingClientRect();
            if(lr.left<tr.left+8||lr.right>tr.right-8){toc.scrollTo({left:Math.max(0,a.offsetLeft-toc.clientWidth/2+a.offsetWidth/2),behavior:'smooth'});}}});
        if(id!==lastSec){lastSec=id;const pos=P.m.lsPos||(P.m.lsPos={});pos[u.id]=id;persist();}}
      if(p>0.9){const us=P.us[u.id]||(P.us[u.id]={});if(us.th!==today()){us.th=today();touchUnit(u.id);const rb=$('#lsRead',root);if(rb)rb.hidden=false;}}};
    const onS=()=>{if(!raf)raf=requestAnimationFrame(update);};
    window.__lsS=onS;window.addEventListener('scroll',onS,{passive:true});update();
    const rs=$('#lsResume',root);if(rs)rs.addEventListener('click',()=>{const el=document.getElementById(rs.dataset.go);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});rs.remove();});}
}

