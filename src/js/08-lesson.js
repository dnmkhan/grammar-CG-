/* ================= lesson (theory) v2 ================= */
function fmlChips(line){
  let lab='',s=line;const m=s.match(/^([А-Яа-яЁё][^:]{0,28}):\s*(.*)$/);if(m){lab=m[1];s=m[2];}
  const items=s.split(/\s+·\s+/).map(it=>{
    if(!/\s\+\s/.test(it))return `<span class="fx-ex">${md(it)}</span>`;
    return `<span class="fx">${it.split(/\s+\+\s+/).map((p,i)=>{const t=p.trim();let c='fx-s';
      if(/\*\*/.test(t))c='fx-a';else if(/^(V(-ing|-ed|1|2|3)?|V3|V2|to|to V|-ing|глагол.*|прилагательное.*|существительное.*|кто-то|sb|something|sth|adj|noun|object)$/i.test(t)||/^V\b/.test(t))c='fx-v';
      return (i?'<i class="fx-p">+</i>':'')+`<b class="${c}">${md(t)}</b>`;}).join('')}</span>`;});
  return `<div class="fx-row">${lab?`<div class="fx-lab">${esc(lab)}</div>`:''}<div class="fx-items">${items.join('')}</div></div>`;
}
function readMin(u){const t=[u.k,u.in&&u.in.ru,...u.p.flatMap(p=>[p.h,...p.d,...p.e.map(e=>e[0]+' '+(e[1]||''))]),...u.ru,...u.m.flat(),...u.tip].join(' ');return Math.max(3,Math.round(t.split(/\s+/).length/150));}
function lessonChecks(u){const cs=u.c.filter(c=>c.y==='c');const gs=u.c.filter(c=>c.y==='g');return [...cs.slice(0,2),...gs.slice(0,1)].slice(0,3);}
function cheatText(u){return [unitLabel(u)+' — '+plain(u.t),'Суть: '+plain(u.k),...u.f.map(x=>'• '+plain(x)),...u.p.map(p=>'— '+plain(p.h)+(p.e[0]?': '+plain(p.e[0][0]):'')),u.sw.length?'Подсказки: '+u.sw.join(', '):''].filter(Boolean).join('\n');}
const LSEC=[['sit','Ситуация'],['core','Суть'],['form','Форма'],['use','Употребление'],['mean','Смысл'],['work','Разбор'],['check','Проверь себя'],['mist','Ошибки'],['self','Объясни'],['sum','Шпаргалка']];
function tabTheory(u,tab){
  document.body.classList.toggle('hide-ru',!P.m.showRu);
  const mode=P.m.lmode==='sum'?'sum':'full';
  const I=u.in||null;let n=0;const num=()=>++n;const PQ=[];
  let h=`<div class="lsn">
   <div class="ls-bar"><div class="seg"><button class="chip ${mode==='full'?'on':''}" data-lm="full">Урок · ${readMin(u)} мин</button><button class="chip ${mode==='sum'?'on':''}" data-lm="sum">Шпаргалка</button></div>
   <button class="chip ${P.m.showRu?'':'on'}" id="ruT">${P.m.showRu?'Скрыть перевод':'Показать перевод'}</button><span class="ls-read small" id="lsRead" ${(P.us[u.id]||{}).th?'':'hidden'}>✓ прочитано</span></div>${(()=>{const sid=(P.m.lsPos||{})[u.id];const L=LSEC.find(([k])=>'ls-'+k===sid);return mode==='full'&&L&&sid!=='ls-sit'&&sid!=='ls-sum'?`<button class="chip ls-resume" id="lsResume" data-go="${sid}">↓ Продолжить с раздела «${L[1]}»</button>`:'';})()}`;
  const _pre=mode==='full'?pretestHTML(u):'';const _mi=mode==='full'&&prepMean(u),_we=mode==='full'&&prepWork(u);
  if(mode==='full')h+=`<nav class="ls-toc" aria-label="Разделы урока">${LSEC.filter(([k])=>!(k==='sit'&&!I)&&!(k==='mist'&&!u.m.length)&&!(k==='mean'&&!_mi)&&!(k==='work'&&!_we)).map(([k,l],i)=>`<a href="#" data-go="ls-${k}"><i>${i+1}</i>${l}</a>`).join('')}</nav><div class="ls-prog"><i id="lsProg"></i></div>`;
  if(mode==='full')h+=_pre;
  if(mode==='full'&&I){h+=`<section class="ls-sec ls-hero" id="ls-sit"><div class="ls-k"><i>${num()}</i>Ситуация</div><p class="ls-story">${md(I.ru)}</p>
     <div class="ls-model"><div><div class="en">${md(I.en)}</div><div class="rt">${esc(I.tr)}</div></div>${spkBtn(I.en)}</div>
     ${(u.cq||[]).length?`<div class="ls-ccq"><div class="ls-sub">Проверь, что понял смысл фразы</div>${u.cq.map((q,qi)=>`<div class="ccq" data-q="${qi}"><div class="ccq-q">${esc(q.q)}</div><div class="ccq-o">${q.o.map((o,oi)=>`<button class="chip" data-o="${oi}">${esc(o)}</button>`).join('')}</div><div class="ccq-f" hidden></div></div>`).join('')}</div>`:''}</section>`;}
  h+=`<section class="ls-sec" id="ls-core"><div class="ls-k"><i>${mode==='full'?num():'•'}</i>Суть</div><div class="key">${md(u.k)}</div>${u.v?diagHTML(u.v):''}</section>`;
  if(mode==='full'){
    if(u.f.length)h+=`<section class="ls-sec" id="ls-form"><div class="ls-k"><i>${num()}</i>Как строится</div><div class="fx-box">${u.f.map(fmlChips).join('')}</div><div class="fx-leg small muted" ${u.f.some(x=>/\s\+\s/.test(x))?'':'hidden'}><b class="fx-a">&nbsp;&nbsp;</b> вспомогательное слово · <b class="fx-v">&nbsp;&nbsp;</b> форма глагола · <b class="fx-s">&nbsp;&nbsp;</b> кто / что</div></section>`;
    h+=`<section class="ls-sec" id="ls-use"><div class="ls-k"><i>${num()}</i>Когда употреблять</div>`;
    u.p.forEach((p,pi)=>{let ex=p.e,pq=null;if(ex.length>=3){for(let k=ex.length-1;k>=2&&!pq;k--){const it=mkCloze(ex[k][0],ex[k][1]);if(it){pq={f:it.f,a:it.a,full:it.full,ru:plain(ex[k][1]||'')};ex=ex.filter((_,j)=>j!==k);}}}if(pq)PQ[pi]=pq;const shown=ex.slice(0,2),more=ex.slice(2);
      h+=`<article class="ls-pt"><div class="ls-pn">${pi+1}</div><div class="ls-pb"><h3>${md(p.h)}</h3>${p.d.map(x=>`<p>${md(x)}</p>`).join('')}`;
      if(p.x.length){const [head,...rows]=p.x;const avg=rows.length?rows.flat().reduce((a,c)=>a+plain(c[0]).length,0)/Math.max(1,rows.flat().length):0;const tcls=head.length===2?(avg<=34?'two':'pair'):'';h+=`<div class="scroll"><table class="tb stack ${tcls}"><thead><tr>${head.map(c=>`<th>${cellHTML(c,true)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${cellHTML(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
      if(shown.length)h+=`<div class="ls-ex">${shown.map(([en,ru])=>exRow(en,ru)).join('')}${more.length?`<div class="ls-more" hidden>${more.map(([en,ru])=>exRow(en,ru)).join('')}</div><button class="btn ghost ls-mb">Ещё ${plural(more.length,'пример','примера','примеров')}</button>`:''}</div>`;
      if(pq)h+=`<div class="ls-q" data-pq="${pi}"><div class="ls-q-h">Проверь себя</div><div class="ls-q-f">${md(pq.f)}</div><div class="ruh">${esc(pq.ru)}</div><div class="ls-q-row"><input class="inp ls-q-in" placeholder="Вставь пропуск…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn pri ls-q-ok">Проверить</button></div><div class="ls-q-fb" hidden></div></div>`;
      h+='</div></article>';});
    if(u.sw.length)h+=`<div class="box"><h4>Слова-подсказки</h4><div class="chips">${u.sw.map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>`;
    if(u.ru.length)h+=`<div class="box ru"><h4>Как это по-русски</h4>${u.ru.map(x=>`<p style="margin:4px 0">${md(x)}</p>`).join('')}</div>`;
    h+='</section>';
    if(_mi)h+=meaningHTML(u,num());if(_we)h+=workedHTML(u,num());
    const chk=lessonChecks(u);
    if(chk.length)h+=`<section class="ls-sec" id="ls-check"><div class="ls-k"><i>${num()}</i>Проверь себя</div><p class="small muted" style="margin:0 0 8px">Три быстрых вопроса — без оценок, только чтобы закрепить.</p>${chk.map((c,ci)=>`<div class="lc" data-c="${ci}"><div class="lc-q">${md(c.f)}</div>${c.y==='c'?`<div class="opts">${c.o.map((o,oi)=>`<button class="opt" data-o="${oi}">${esc(o)}</button>`).join('')}</div>`:`<div class="row"><input type="text" class="inp lc-in" placeholder="Твой ответ…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button class="btn pri lc-ok">Проверить</button></div>`}<div class="lc-f" hidden></div></div>`).join('')}<div class="lc-sum small" id="lcSum"></div></section>`;
    if(u.m.length)h+=`<section class="ls-sec" id="ls-mist"><div class="ls-k"><i>${num()}</i>Типичные ошибки</div><div class="mx">${u.m.map(([w,r,why])=>`<div class="mx-i"><div class="mx-w"><span>✗</span>${md(w)}</div><div class="mx-r"><span>✓</span>${md(r)}</div>${why?`<div class="mx-y">${md(why)}</div>`:''}</div>`).join('')}</div>${u.tip.length?`<div class="box tipb"><h4>Совет</h4>${u.tip.map(x=>`<p style="margin:4px 0">${md(x)}</p>`).join('')}</div>`:''}</section>`;
    h+=selfExHTML(u,num());
  }
  h+=`<section class="ls-sec ls-sum" id="ls-sum"><div class="ls-k"><i>${mode==='full'?num():'•'}</i>Шпаргалка</div><div class="sum-c"><div class="sum-h">${esc(unitLabel(u))} · ${esc(u.t)}</div>
     ${u.f.length?`<div class="sum-f">${u.f.map(x=>`<div>${md(x)}</div>`).join('')}</div>`:''}
     <ol class="sum-l">${u.p.map(p=>`<li><b>${md(p.h)}</b>${p.e[0]?`<div class="sum-e"><span>${md(p.e[0][0])}</span>${spkBtn(p.e[0][0])}</div>`:''}</li>`).join('')}</ol>
     ${u.sw.length?`<div class="sum-w"><span class="muted small">Подсказки:</span> ${u.sw.map(w=>`<span class="tag">${esc(w)}</span>`).join(' ')}</div>`:''}
     ${u.m.length?`<div class="sum-m small"><b>Не путай:</b> ${u.m.slice(0,2).map(([w,r])=>`<span class="sm-w">${md(w)}</span> → <span class="sm-r">${md(r)}</span>`).join(' · ')}</div>`:''}</div>
     <div class="row" style="margin-top:10px"><button class="btn" id="lsCopy">Скопировать шпаргалку</button>${mode==='sum'?'<button class="btn ghost" data-lm="full">Открыть полный урок</button>':''}</div></section>`;
  h+=`</div>`;
  tab.innerHTML=h;
  $('#ruT',tab).addEventListener('click',()=>{P.m.showRu=!P.m.showRu;touchMeta();tabTheory(u,tab);});
  $$('[data-lm]',tab).forEach(b=>b.addEventListener('click',()=>{P.m.lmode=b.dataset.lm;touchMeta();tabTheory(u,tab);const t=$('.lsn',tab);if(t)t.scrollIntoView({block:'start'});}));
  $$('.rt',tab).forEach(el=>el.addEventListener('click',()=>el.classList.toggle('show')));
  $$('.ls-mb',tab).forEach(b=>b.addEventListener('click',()=>{const m=b.previousElementSibling;m.hidden=!m.hidden;b.textContent=m.hidden?b.dataset.t||b.textContent:'Скрыть';if(!b.dataset.t)b.dataset.t=b.textContent;}));
  $$('.ls-mb',tab).forEach(b=>{b.dataset.t=b.textContent;});
  $$('.ls-toc a',tab).forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const el=document.getElementById(a.dataset.go);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}));
  // concept checks
  $$('.ccq',tab).forEach(box=>{const q=u.cq[+box.dataset.q];$$('button',box).forEach(b=>b.addEventListener('click',()=>{const ok=+b.dataset.o===q.k;const f=$('.ccq-f',box);
    $$('button',box).forEach(x=>x.classList.remove('ok','bad'));b.classList.add(ok?'ok':'bad');f.hidden=false;srAt(f);f.className='ccq-f '+(ok?'ok-t':'bad-t');f.textContent=(ok?'✓ Верно. ':'✗ Не совсем. ')+(ok?q.x:((q.ow&&q.ow[+b.dataset.o])||'Подумай ещё — перечитай фразу выше.'));if(ok)$$('button',box).forEach(x=>x.disabled=true);}));});
  pretestBind(u,tab);meaningBind(u,tab);workedBind(u,tab);selfExBind(u,tab);
  // embedded per-point checks
  $$('.ls-q',tab).forEach(box=>{const q=PQ[+box.dataset.pq];const inp=$('.ls-q-in',box),bt=$('.ls-q-ok',box),fb=$('.ls-q-fb',box);
    const go=()=>{if(box.dataset.d)return;const v=inp.value;if(!v.trim()){inp.focus();return;}box.dataset.d=1;const r=judge({y:'g',a:[q.a],full:q.full},v);const ok=r.ok;inp.disabled=true;bt.disabled=true;box.classList.add(ok?'ok':r.typo?'mid':'bad');
      fb.hidden=false;srAt(fb);fb.innerHTML=`<b class="${ok?'ok-t':r.typo?'warn-t':'bad-t'}">${ok?'✓ Верно!':r.typo?'Почти — проверь написание:':'✗ Правильно:'}</b> ${ok?'':esc(q.a)}<div class="full"><span>${esc(q.full)}</span>${spkBtn(q.full)}</div>`;
      if(sayAns())say(q.full);};
    bt.addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});});
  // quick checks
  const chk=lessonChecks(u);let right=0,ans=0;
  const done=(box,ok,c)=>{ans++;if(ok)right++;const f=$('.lc-f',box);f.hidden=false;srAt(f);f.innerHTML=(ok?'<b class="ok-t">✓ Верно!</b> ':'<b class="bad-t">✗ Ответ:</b> '+esc(c.y==='c'?c.o[c.k]:c.a[0])+' ')+(c.x?`<span class="muted">${md(c.x)}</span>`:'');
    const s=$('#lcSum',tab);if(ans===chk.length)s.innerHTML=right===chk.length?'<b class="ok-t">Отлично, всё верно — переходи к карточкам!</b>':`Верно ${right} из ${chk.length}. Перечитай раздел «Когда употреблять» и попробуй карточки.`;};
  $$('.lc',tab).forEach(box=>{const c=chk[+box.dataset.c];
    $$('.opt',box).forEach(o=>o.addEventListener('click',()=>{if(box.dataset.d)return;box.dataset.d=1;const ok=+o.dataset.o===c.k;o.classList.add(ok?'ok':'bad');if(!ok)$$('.opt',box)[c.k].classList.add('ok');done(box,ok,c);}));
    const bt=$('.lc-ok',box),inp=$('.lc-in',box);
    if(bt){const go=()=>{if(box.dataset.d)return;if(!inp.value.trim()&&!c.a.some(isEmptyAns)){inp.focus();return;}box.dataset.d=1;const r=check(inp.value,c.a,c.full,c.y==='g'?c.f:null);inp.disabled=true;bt.disabled=true;done(box,r.ok,c);};bt.addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();}});}});
  const cp=$('#lsCopy',tab);if(cp)cp.addEventListener('click',async()=>{const t=cheatText(u);try{await navigator.clipboard.writeText(t);toast('Шпаргалка скопирована');}catch(e){modal(`<h3 style="margin-top:0">Шпаргалка</h3><textarea style="width:100%;min-height:220px" readonly>${esc(t)}</textarea><div class="row" style="justify-content:flex-end"><button class="btn pri" id="cpOk">Закрыть</button></div>`);const k=$('#cpOk');if(k)k.addEventListener('click',closeModal);const ta=$('#modalBody textarea');if(ta){ta.focus();ta.select();}}});
  // reading progress + active section
  if(mode==='full'){const bar=$('#lsProg',tab),links=$$('.ls-toc a',tab),secs=$$('.ls-sec',tab);
    const onS=()=>{if(!document.body.contains(tab)){window.removeEventListener('scroll',onS);return;}const r=tab.getBoundingClientRect();const tot=r.height-window.innerHeight;const p=Math.max(0,Math.min(1,(-r.top+80)/Math.max(1,tot)));if(bar)bar.style.width=(p*100)+'%';
      let cur=secs[0];for(const s of secs){if(s.getBoundingClientRect().top<200)cur=s;}links.forEach(a=>a.classList.toggle('on',a.dataset.go===cur.id));};
    let lastSec='';const mark=(p,cur)=>{if(cur&&cur.id!==lastSec){lastSec=cur.id;const pos=P.m.lsPos||(P.m.lsPos={});pos[u.id]=cur.id;persist();}
      if(p>0.92){const us=P.us[u.id]||(P.us[u.id]={});if(us.th!==today()){us.th=today();touchUnit(u.id);const rb=$('#lsRead',tab);if(rb)rb.hidden=false;}}};
    const onS2=()=>{if(!document.body.contains(tab)){onS();return;}const r=tab.getBoundingClientRect();const p=Math.max(0,Math.min(1,(-r.top+80)/Math.max(1,r.height-window.innerHeight)));let cur=null;for(const s of secs){if(s.getBoundingClientRect().top<200)cur=s;}onS();mark(p,cur);};
    window.removeEventListener('scroll',window.__lsS||(()=>{}));window.__lsS=onS2;window.addEventListener('scroll',onS2,{passive:true});onS();
    const rs=$('#lsResume',tab);if(rs)rs.addEventListener('click',()=>{const el=document.getElementById(rs.dataset.go);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});rs.remove();});}
}

