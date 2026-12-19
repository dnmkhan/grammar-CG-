/* ===== personal glossary ===== */
const GL_GAP=[0,1,3,7,14,30,60];
const glList=()=>Array.isArray(P.m.gl)?P.m.gl:(P.m.gl=[]);
const glKey=w=>String(w||'').toLowerCase().replace(/’/g,"'");
const glFind=w=>glList().find(x=>glKey(x.w)===glKey(w));
const glDue=()=>{const t=today();return glList().filter(x=>(x.due||0)<=t);};
function glSave(o){const w=String(o.w||'').trim();if(!w)return null;const ex=glFind(w);const t=today();
  if(ex){Object.assign(ex,{tr:o.tr!=null?String(o.tr).trim():ex.tr,ctx:o.ctx||ex.ctx,u:o.u||ex.u});}else glList().unshift({w,tr:String(o.tr||'').trim(),ctx:String(o.ctx||'').slice(0,240),u:o.u||'',b:0,due:t,ts:Date.now()});
  if(glList().length>1500)glList().length=1500;touchMeta();return glFind(w);}
function glDel(w){(P.m.gx||(P.m.gx={}))[glKey(w)]=Date.now();P.m.gl=glList().filter(x=>glKey(x.w)!==glKey(w));touchMeta();}
async function glTranslate(w,ctx){if(!SMP.api)throw{code:'no_key'};
  const j=await SMP.api.json(`Translate one English word or short phrase for a Russian-speaking learner (level A2–B1).\nWord: "${w}"\nSentence: "${ctx||''}"\nGive the Russian meaning that fits this sentence. Reply with only JSON: {"tr":"1–4 Russian words","note":"very short note in Russian about the form or usage (e.g. «прош. время от go»), or empty string"}`,{modelTier:'quick',cache:true});
  if(!j||typeof j.tr!=='string')throw{code:'invalid_json'};return {tr:j.tr.slice(0,60),note:String(j.note||'').slice(0,120)};}
const GL_SEL='.ex .en, .full > span, .du-ex .en, .rt-en, .ls-model .en, .mx-r .mx-t';
function glWordAt(e){let node,off;
  if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(e.clientX,e.clientY);if(!p)return null;node=p.offsetNode;off=p.offset;}
  else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(e.clientX,e.clientY);if(!r)return null;node=r.startContainer;off=r.startOffset;}else return null;
  if(!node||node.nodeType!==3)return null;const t=node.textContent;const W=/[A-Za-z'’-]/;let a=Math.min(off,t.length),b=a;
  if(!W.test(t[a]||'')&&W.test(t[a-1]||''))a--,b--;
  while(a>0&&W.test(t[a-1]))a--;while(b<t.length&&W.test(t[b]))b++;
  let s=t.slice(a,b);const lt=s.match(/^['’-]*/)[0].length,rt=s.match(/['’-]*$/)[0].length;a+=lt;b-=rt;s=t.slice(a,b);
  if(s.length<2||!/[A-Za-z]{2}/.test(s))return null;
  const rg=document.createRange();rg.setStart(node,a);rg.setEnd(node,b);const rc=rg.getBoundingClientRect();
  if(e.clientX<rc.left-4||e.clientX>rc.right+4||e.clientY<rc.top-4||e.clientY>rc.bottom+4)return null;
  return{w:s.replace(/’/g,"'"),rect:rc};}
function glClose(){const p=$('#gpop');if(p)p.hidden=true;}
function glOpen(w,rect,ctx,uid){
  let p=$('#gpop');if(!p){p=document.createElement('div');p.id='gpop';p.className='gpop';p.setAttribute('role','dialog');document.body.appendChild(p);}
  const ex=glFind(w);
  p.innerHTML=`<div class="gp-h"><b>${esc(w)}</b>${spkBtn(w,'sm')}<button class="ico sm gp-x" id="gpX" aria-label="Закрыть">${IC.x}</button></div>
   ${ctx?`<div class="gp-c small muted">${esc(ctx.slice(0,150))}</div>`:''}
   <input class="inp" id="gpTr" placeholder="Перевод или заметка" value="${esc(ex?ex.tr:'')}" autocomplete="off"><div class="gp-n small muted" id="gpN"></div>
   <div class="gp-a"><button class="btn pri" id="gpS">${ex?'Обновить':'В словарь'}</button>${SMP.api?'<button class="btn ghost" id="gpT">Перевести</button>':''}${ex?'<button class="lnk" id="gpD">удалить</button>':'<a class="lnk" href="#glossary" id="gpG">словарь →</a>'}</div>`;
  p.hidden=false;p.dataset.sy=window.scrollY;const pw=Math.min(320,window.innerWidth-24);p.style.width=pw+'px';
  const ph=p.offsetHeight||170;const left=Math.max(12,Math.min(rect.left,window.innerWidth-pw-12));const top=rect.bottom+ph+12<window.innerHeight?rect.bottom+8:Math.max(12,rect.top-ph-8);
  p.style.left=Math.round(left)+'px';p.style.top=Math.round(top)+'px';
  const inp=$('#gpTr',p);
  const save=()=>{glSave({w,tr:inp.value,ctx,u:uid});toast(`«${w}» — в словаре`,1600);glClose();};
  $('#gpX',p).addEventListener('click',glClose);$('#gpS',p).addEventListener('click',save);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save();}if(e.key==='Escape')glClose();});
  const tb=$('#gpT',p);if(tb)tb.addEventListener('click',async()=>{tb.disabled=true;$('#gpN',p).textContent=aiName()+' переводит…';try{const r=await glTranslate(w,ctx);inp.value=r.tr;$('#gpN',p).textContent=r.note||'';}catch(e){$('#gpN',p).textContent=smpErr(e);}tb.disabled=false;});
  const db=$('#gpD',p);if(db)db.addEventListener('click',()=>{glDel(w);toast(`«${w}» удалено`,1400);glClose();});
  const gg=$('#gpG',p);if(gg)gg.addEventListener('click',glClose);
  if(matchMedia('(hover:hover)').matches)setTimeout(()=>{try{inp.focus({preventScroll:true});}catch(e){}},30);
}
document.addEventListener('click',e=>{
  const p=$('#gpop');if(p&&!p.hidden&&p.contains(e.target))return;
  if(P.m.glTap===false){if(p)p.hidden=true;return;}
  const host=e.target&&e.target.closest&&e.target.closest(GL_SEL);
  if(host&&!e.target.closest('button,a,input,textarea')&&!(window.getSelection&&String(window.getSelection()).trim())){
    const hit=glWordAt(e);if(hit){const ctx=plain(host.textContent).replace(/\s+/g,' ').trim();const uid=VIEW.r==='unit'?VIEW.uid:(SESS&&SESS.queue&&CARD[SESS.queue[SESS.pos]]||QZ&&QZ.items&&CARD[QZ.items[QZ.i]]||{}).u||'';glOpen(hit.w,hit.rect,ctx,uid);return;}}
  if(p&&!p.hidden)p.hidden=true;
});
window.addEventListener('scroll',()=>{const p=$('#gpop');if(p&&!p.hidden&&!p.contains(document.activeElement)&&Math.abs(window.scrollY-(+p.dataset.sy||0))>60)p.hidden=true;},{passive:true});
let GQ='',GD=null;
function vGlossary(app){
  if(GD)return renderGD(app);
  const L=glList(),due=glDue().length,q=GQ.trim().toLowerCase();
  const f=L.filter(x=>!q||(x.w+' '+x.tr+' '+x.ctx).toLowerCase().includes(q));
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">Мой словарь</h1>
  <p class="muted" style="margin:0 0 14px">Нажми на любое английское слово в примерах урока, в «Не путай!» или в ответе карточки — оно попадёт сюда вместе с предложением. Слова возвращаются на повторение через 1, 3, 7, 14 и 30 дней.</p>
  <div class="row" style="margin-bottom:12px;flex-wrap:wrap"><button class="btn pri" id="glGo" ${L.length?'':'disabled'}>${due?'Повторить · '+due:'Повторить все'}</button><button class="btn" id="glAdd">+ Слово</button><button class="btn ghost" id="glCsv" ${L.length?'':'disabled'}>${window.EGU_SITE?'Экспорт для Anki (.csv)':'Для Anki (CSV)'}</button></div>
  <div id="glForm" class="panel" hidden><div class="grid2"><input class="inp" id="glW" placeholder="Слово (EN)" autocomplete="off"><input class="inp" id="glT" placeholder="Перевод" autocomplete="off"></div><input class="inp" id="glC" placeholder="Пример (необязательно)" style="margin-top:8px"><div class="row" style="margin-top:8px"><button class="btn pri" id="glSv">Сохранить</button></div></div>
  ${L.length?`<input class="inp" id="glQ" placeholder="Поиск по словам и переводам" value="${esc(GQ)}" style="margin:4px 0 10px">`:''}
  ${L.length?`<div class="gl-l">${f.map(x=>{const u=UB[x.u];return `<div class="gl-r"><div class="gl-w"><b>${esc(x.w)}</b>${spkBtn(x.w,'sm')}<span class="gl-b b${Math.min(6,x.b||0)}" title="уровень запоминания">${'●'.repeat(Math.min(5,x.b||0))}${'○'.repeat(Math.max(0,5-(x.b||0)))}</span></div><div class="gl-tr">${x.tr?esc(x.tr):'<span class="muted">без перевода</span>'}</div>${x.ctx?`<div class="gl-c small muted">${esc(x.ctx)}</div>`:''}<div class="gl-f">${u?`<a class="small" href="${unitHash(u)}">${esc(unitLabel(u))}</a>`:''}<button class="lnk" data-gtr="${esc(x.w)}">изменить</button><button class="lnk" data-gdel="${esc(x.w)}">удалить</button></div></div>`;}).join('')||'<p class="muted">Ничего не нашлось.</p>'}</div>`
  :`<div class="box"><h4>Словарь пока пуст</h4><p style="margin:4px 0">Открой любой юнит и нажми на незнакомое слово в примере.</p></div>`}`;
  const fm=$('#glForm');$('#glAdd').addEventListener('click',()=>{fm.hidden=!fm.hidden;if(!fm.hidden)$('#glW').focus();});
  $('#glSv').addEventListener('click',()=>{const w=$('#glW').value.trim();if(!w){toast('Впиши слово');return;}glSave({w,tr:$('#glT').value,ctx:$('#glC').value});vGlossary(app);});
  const qi=$('#glQ');if(qi)qi.addEventListener('input',()=>{GQ=qi.value;clearTimeout(qi.t);qi.t=setTimeout(()=>{vGlossary(app);const n=$('#glQ');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}},250);});
  $('#glGo').addEventListener('click',()=>{const d=glDue();const qq=shuffle(d.length?d:glList()).slice(0,20);GD={q:qq,i:0,ok:0,ph:'q',miss:[],seen:{},n0:qq.length};renderGD(app);window.scrollTo(0,0);});
  $('#glCsv').addEventListener('click',glCSV);
  $$('[data-gdel]',app).forEach(b=>b.addEventListener('click',()=>{glDel(b.dataset.gdel);vGlossary(app);}));
  $$('[data-gtr]',app).forEach(b=>b.addEventListener('click',()=>{const x=glFind(b.dataset.gtr);if(!x)return;modal(`<h3 style="margin:0 0 8px">${esc(x.w)}</h3><input class="inp" id="mTr" placeholder="Перевод" value="${esc(x.tr||'')}"><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" id="mNo">Отмена</button><button class="btn pri" id="mOk">Сохранить</button></div>`);
    const i=$('#mTr');setTimeout(()=>i.focus(),20);const ok=()=>{x.tr=i.value.trim();touchMeta();closeModal();vGlossary(app);};$('#mOk').addEventListener('click',ok);$('#mNo').addEventListener('click',closeModal);i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok();}});}));
}
function glCSV(){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const rows=[['Front','Back','Context','Unit'].map(q).join(',')];
  for(const x of glList()){const u=UB[x.u];rows.push([x.w,x.tr,x.ctx,u?unitLabel(u):''].map(q).join(','));}
  if(!window.EGU_SITE){const txt=rows.join('\n');modal(`<h3 style="margin:0 0 8px">Словарь для Anki</h3><p class="small muted" style="margin:0 0 8px">Скопируй текст, сохрани как файл .csv и импортируй в Anki (поля: Front, Back, Context, Unit).</p><textarea class="inp" id="mCsv" readonly style="min-height:160px">${esc(txt)}</textarea><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" id="mNo">Закрыть</button><button class="btn pri" id="mOk">Скопировать</button></div>`);
    $('#mNo').addEventListener('click',closeModal);$('#mOk').addEventListener('click',()=>{const t=$('#mCsv');t.select();(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('Скопировано'),()=>toast('Выдели текст и скопируй вручную'));});return;}
  const blob=new Blob(['\uFEFF'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='grammar-glossary-'+dayKey(today())+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('Файл для Anki готов');}
function renderGD(app){
  const d=GD;
  if(d.i>=d.q.length){const first=Object.values(d.seen),ok=first.filter(Boolean).length;
    app.innerHTML=`<div class="sess"><div class="done panel"><div class="acc ${ok===first.length?'ok':ok/first.length>=0.7?'mid':'bad'}">${ok} / ${first.length}</div><p class="muted">слов вспомнил с первого раза</p>${d.miss.length?`<p class="small">Вернутся завтра: ${d.miss.map(x=>esc(x.w)).join(', ')}</p>`:''}<div class="row" style="justify-content:center"><button class="btn pri" id="gdX">К словарю</button></div></div></div>`;
    logDay('q');$('#gdX').addEventListener('click',()=>{GD=null;vGlossary(app);});return;}
  const x=d.q[d.i];const re=new RegExp('\\b'+x.w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');const gap=x.ctx&&re.test(x.ctx)?esc(x.ctx).replace(re,'<span class="gap">___</span>'):'';
  let h=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="gdB">← К словарю</button></div><div class="sess" data-pr="g"><div class="prog"><span>${d.i+1} / ${d.q.length}</span><div class="bar"><i class="m" style="width:${d.i/d.q.length*100}%"></i></div><span>${d.ok} ✓</span></div><div class="fc ${d.ph==='a'?'flipped':''}"><div class="ty"><span>Вспомни слово</span></div>
   <div class="fr">${x.tr?esc(x.tr):'<span class="muted">без перевода</span>'}</div>${gap?`<div class="ruh">${gap}</div>`:''}`;
  if(d.ph==='q')h+=`<input class="inp" id="gdI" placeholder="Слово по-английски" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="act"><button class="btn pri big" id="gdC" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="gdS">Не помню</button></div>`;
  else{const r=d.cur;h+=`<div class="res ${r.ok?'ok':'bad'}">${r.ok?IC.ok+'Верно!':IC.x+'Запомни'}</div><div class="ans">${esc(x.w)}</div>${!r.ok&&r.given?`<div class="small muted">Ты написал: <del class="dl">${esc(r.given)}</del></div>`:''}${x.ctx?`<div class="full"><span>${esc(x.ctx)}</span>${spkBtn(x.ctx)}</div>`:''}<div class="act"><button class="btn pri big" id="gdN" data-primary>Дальше <kbd>Enter</kbd></button></div>`;}
  h+='</div></div>';app.innerHTML=h;
  $('#gdB').addEventListener('click',()=>{GD=null;vGlossary(app);});
  if(d.ph==='q'){const i=$('#gdI');focusInput(i);const sub=skip=>{const x=d.q[d.i];/* a sync may have replaced the object since the page was drawn */const g=skip?'':i.value.trim();const ok=!!g&&glKey(g)===glKey(x.w);
      if(!(x.w in d.seen)){d.seen[x.w]=ok;const t=today();if(ok){x.b=Math.min(6,(x.b||0)+1);x.due=t+GL_GAP[x.b];d.ok++;}else{x.b=0;x.due=t+1;d.miss.push(x);}touchMeta();}
      if(!ok)d.q.push(x);d.cur={ok,given:g};d.ph='a';renderGD(app);say(x.ctx||x.w);};
    i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sub();}});$('#gdC').addEventListener('click',()=>sub());$('#gdS').addEventListener('click',()=>sub(true));}
  else $('#gdN').addEventListener('click',()=>{d.i++;d.ph='q';renderGD(app);});
}
