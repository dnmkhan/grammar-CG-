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
/* here one tap on an English word is enough (see 49-dict.js) */
const GL_SEL='.ex .en, .full > span, .du-ex .en, .rt-en, .ls-model .en, .mx-r .mx-t, .c-t [lang=en], .rup-e [lang=en], .wk .en, .ls-ctx, .stc blockquote, .qi-a > span, .sh1 .she';
let GQ='',GD=null;
/* the dictionary: on top any word can be typed (49-dict.js), below are the learner's own words with their training */
function vGlossary(app){
  if(GD)return renderGD(app);
  app.innerHTML=`<h1>Словарь</h1>
  <div class="dx-q"><textarea class="inp" id="dxQ" rows="1" placeholder="Слово или предложение" aria-label="Слово или предложение для перевода" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">${esc(DXQ)}</textarea><button class="dx-x" type="button" id="dxQx" aria-label="Очистить" ${DXQ?'':'hidden'}>${IC.x}</button></div>
  <div id="dxR"></div><section id="glBox" class="gl-box"></section>
  <p class="dx-src">Слова уроков и медицины составлены для этого тренажёра. Остальные взяты из Wiktionary через <a href="https://www.wikdict.com" target="_blank" rel="noopener">WikDict</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ru" target="_blank" rel="noopener">CC BY-SA 3.0</a>), синонимы и антонимы — из WordNet 3.0, © 2006 Princeton University. Предложения переводит онлайн <a href="https://mymemory.translated.net" target="_blank" rel="noopener">MyMemory</a> или ИИ с твоим ключом: текст уходит в этот сервис, личное туда не вставляй. <a href="data/dict-LICENSE.txt" target="_blank" rel="noopener">Лицензии</a></p>`;
  dxPage(app);glDraw();dxHint();
}
/* the learner's own words */
function glDraw(){const box=$('#glBox');if(!box)return;const re=glDraw,L=glList(),due=glDue().length;if(L.length<=7)GQ='';const q=GQ.trim().toLowerCase();
  const f=L.filter(x=>!q||(x.w+' '+x.tr+' '+x.ctx).toLowerCase().includes(q));
  box.innerHTML=`<div class="gl-h"><h2>Мои слова${L.length?` <span>${L.length}</span>`:''}</h2>${L.length?`<button class="btn pri" id="glGo">${due?`Повторить ${plural(due,'слово','слова','слов')}`:'Повторить все'}</button>`:''}</div>
  ${L.length>7?`<input class="inp" id="glQ" placeholder="Найти среди своих" aria-label="Найти среди своих слов" value="${esc(GQ)}">`:''}
  ${L.length?`<div class="gl-l">${f.map(x=>{const u=UB[x.u];return `<div class="gl-r"><div class="gl-w"><b lang="en">${esc(x.w)}</b>${spkBtn(x.w,'sm')}<span class="gl-b b${Math.min(6,x.b||0)}" title="уровень запоминания">${'●'.repeat(Math.min(5,x.b||0))}${'○'.repeat(Math.max(0,5-(x.b||0)))}</span></div><div class="gl-tr">${x.tr?esc(x.tr):'<span class="muted">без перевода</span>'}</div>${x.ctx?`<div class="gl-c small muted" lang="en">${esc(x.ctx)}</div>`:''}<div class="gl-f">${u?`<a class="small" href="${unitHash(u)}">${esc(unitLabel(u))}</a>`:''}<button class="lnk" data-gtr="${esc(x.w)}">изменить</button><button class="lnk" data-gdel="${esc(x.w)}">удалить</button></div></div>`;}).join('')||'<p class="muted">Ничего не нашлось.</p>'}</div>`
  :`<p class="muted gl-0">Здесь пока пусто. Открой слово и нажми «Учить слово». Оно придёт на повторение через 1, 3, 7, 14 и 30 дней вместе с предложением, где встретилось.</p>`}
  <div class="row gl-t"><button class="btn ghost" id="glAdd">Добавить вручную</button>${L.length?`<button class="btn ghost" id="glCsv">${window.EGU_SITE?'Экспорт для Anki (.csv)':'Для Anki (CSV)'}</button>`:''}</div>
  <div id="glForm" class="panel" hidden><div class="grid2"><input class="inp" id="glW" placeholder="Слово (EN)" autocomplete="off"><input class="inp" id="glT" placeholder="Перевод" autocomplete="off"></div><input class="inp" id="glC" placeholder="Пример (необязательно)" style="margin-top:8px"><div class="row" style="margin-top:8px"><button class="btn pri" id="glSv">Сохранить</button></div></div>`;
  const fm=$('#glForm');$('#glAdd').addEventListener('click',()=>{fm.hidden=!fm.hidden;if(!fm.hidden)$('#glW').focus();});
  $('#glSv').addEventListener('click',()=>{const w=$('#glW').value.trim();if(!w){toast('Впиши слово');return;}glSave({w,tr:$('#glT').value,ctx:$('#glC').value});re();});
  const qi=$('#glQ');if(qi)qi.addEventListener('input',()=>{GQ=qi.value;clearTimeout(qi.t);qi.t=setTimeout(()=>{re();const n=$('#glQ');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}},250);});
  const go=$('#glGo');if(go)go.addEventListener('click',()=>{const d=glDue();const qq=shuffle(d.length?d:glList()).slice(0,20);GD={q:qq,i:0,ok:0,ph:'q',miss:[],seen:{},n0:qq.length};renderGD($('#app'));window.scrollTo(0,0);});
  const cs=$('#glCsv');if(cs)cs.addEventListener('click',glCSV);
  $$('[data-gdel]',box).forEach(b=>b.addEventListener('click',()=>{glDel(b.dataset.gdel);re();}));
  $$('[data-gtr]',box).forEach(b=>b.addEventListener('click',()=>{const x=glFind(b.dataset.gtr);if(!x)return;modal(`<h3 style="margin:0 0 8px">${esc(x.w)}</h3><input class="inp" id="mTr" placeholder="Перевод" value="${esc(x.tr||'')}"><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" id="mNo">Отмена</button><button class="btn pri" id="mOk">Сохранить</button></div>`);
    const i=$('#mTr');setTimeout(()=>i.focus(),20);const ok=()=>{x.tr=i.value.trim();touchMeta();closeModal();re();};$('#mOk').addEventListener('click',ok);$('#mNo').addEventListener('click',closeModal);i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok();}});}));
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
  let h=`<button hidden id="gdB"></button><div class="sess" data-pr="g"><div class="prog">${FXX}<span>${d.i+1} / ${d.q.length}</span><div class="bar"><i class="m" style="width:${d.i/d.q.length*100}%"></i></div><span>${d.ok} ✓</span></div><div class="fc ${d.ph==='a'?'flipped':''}"><div class="ty"><span>Вспомни слово</span></div>
   <div class="fr">${x.tr?esc(x.tr):'<span class="muted">без перевода</span>'}</div>${gap?`<div class="ruh">${gap}</div>`:''}`;
  if(d.ph==='q')h+=`<input type="text" class="pin" data-en id="gdI" placeholder="Слово по-английски" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="act"><button class="btn pri big" id="gdC" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="gdS">Не знаю</button></div>`;
  else{const r=d.cur;h+=`<div class="res ${r.ok?'ok':'bad'}">${r.ok?IC.ok+'Верно!':IC.x+'Запомни'}</div><div class="ans">${esc(x.w)}</div>${!r.ok&&r.given?`<div class="small muted">Ты написал: <del class="dl">${esc(r.given)}</del></div>`:''}${x.ctx?`<div class="full"><span>${esc(x.ctx)}</span>${spkBtn(x.ctx)}</div>`:''}<div class="act"><button class="btn pri big" id="gdN" data-primary>Дальше <kbd>Enter</kbd></button></div>`;}
  h+='</div></div>';app.innerHTML=h;if(d.ph==='a')sheetWrap(app,{},d.cur);
  $('#gdB').addEventListener('click',()=>{GD=null;vGlossary(app);});
  if(d.ph==='q'){const i=$('#gdI');focusInput(i);const sub=skip=>{const x=d.q[d.i];/* a sync may have replaced the object since the page was drawn */const g=skip?'':i.value.trim();const nk=w=>glKey(w).replace(/[.!?…]+\s*$/,'').replace(/\s+/g,' ').trim(),ok=!!g&&nk(g)===nk(x.w);
      if(!(x.w in d.seen)){d.seen[x.w]=ok;const t=today();if(ok){x.b=Math.min(6,(x.b||0)+1);x.due=t+GL_GAP[x.b];d.ok++;}else{x.b=0;x.due=t+1;d.miss.push(x);}touchMeta();}
      if(!ok)d.q.push(x);d.cur={ok,given:g};d.ph='a';renderGD(app);say(x.ctx||x.w);};
    i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sub();}});$('#gdC').addEventListener('click',()=>sub());$('#gdS').addEventListener('click',()=>sub(true));}
  else $('#gdN').addEventListener('click',()=>{d.i++;d.ph='q';renderGD(app);});
}
