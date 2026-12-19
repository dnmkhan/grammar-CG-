/* ===== tense map ===== */
function tenseState(t){const ms=t.units.map(id=>UB[id]).filter(Boolean);const lv=ms.map(u=>masteryOf(u).level);if(lv.length&&lv.every(x=>x===2))return 'ms2';if(ms.some(u=>P.us[u.id]&&P.us[u.id].on))return 'on';return '';}
function vTenses(app){
  if(QZ&&QZ.duel==='tenses'){quizBack(app,'К карте времён',()=>vTenses(app));return;}
  const sel=VIEW.tn!=null?TENSES[VIEW.tn]:null;
  const tile=t=>`<button class="tn-t ${tenseState(t)} ${sel===t?'sel':''}" data-tn="${t.i}" data-col="${t.c}"><b>${esc(t.n.replace(/^(Past|Present|Future) /,''))}</b><span>${esc(t.f)}</span></button>`;
  let grid=`<div class="tn-grid"><div class="tn-c0"></div>${TCOLS.map((c,i)=>`<div class="tn-ch" data-col="${i}"><b>${c}</b><span>${TCOLR[i]}</span></div>`).join('')}`;
  for(let r=0;r<3;r++){grid+=`<div class="tn-rh"><b>${TROWS[r]}</b><span>${TROWE[r]}</span></div>`;for(let c=0;c<4;c++)grid+=tile(TENSES.find(x=>x.r===r&&x.c===c));}
  grid+='</div>';
  let det='';
  if(sel){const nb=TENSES.filter(x=>x!==sel&&(x.r===sel.r||x.c===sel.c));const us=sel.units.map(id=>UB[id]).filter(Boolean);const dg=DIAGS[sel.diag]?diagHTML(sel.diag):'';
    det=`<div class="panel tn-det" id="tnDet" data-col="${sel.c}"><div class="kick">${TROWS[sel.r]} · ${TCOLS[sel.c]} — ${TCOLR[sel.c]}</div><h2>${esc(sel.n)}</h2><div class="du-f">${esc(sel.f)}</div><p>${esc(sel.ru)}.</p>
     <div class="small"><b>Сигналы:</b> ${esc(sel.sw)}</div><div class="du-ex">${exRow(sel.e[0],sel.e[1])}</div>${dg}
     <div class="small" style="margin-top:10px"><b>Не путай с:</b></div><div class="chips">${nb.map(x=>`<button class="chip" data-tn="${x.i}">${esc(x.n)}</button>`).join('')}</div>
     <div class="row" style="margin-top:12px;flex-wrap:wrap">${us.map(u=>`<a class="btn ${u===us[0]?'pri':''}" href="${unitHash(u)}">${esc(unitLabel(u))}</a>`).join('')}</div></div>`;}
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">Карта времён</h1>
  <p class="muted" style="margin:0 0 14px">Все 12 времён на одной карте. Строка — <b>когда</b> (прошлое, настоящее, будущее). Столбец — <b>как смотрим на действие</b>: просто факт, процесс, результат или длительность. Нажми на клетку.</p>
  <div class="tn-leg small muted"><span><i class="ms2"></i>освоено</span><span><i class="on"></i>в изучении</span></div>
  ${grid}${det||'<div class="box small muted" style="margin-top:12px">Выбери время на карте — появятся формула, сигналы, пример с озвучкой и похожие времена.</div>'}
  <div class="panel du-act" style="margin-top:14px"><div><b>Угадай время</b><div class="small muted">12 предложений — по одному на каждое время. Определи время по выделенному глаголу.${P.m.tnBest?` Лучший результат: <b>${P.m.tnBest}%</b>.`:''}</div></div><button class="btn pri" id="tnGo">Начать</button></div>`;
  $$('[data-tn]',app).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.tn;VIEW.tn=VIEW.tn===i&&b.classList.contains('tn-t')?null:i;vTenses(app);const el=$('#tnDet');if(el&&matchMedia('(max-width:820px)').matches)el.scrollIntoView({behavior:'smooth',block:'start'});}));
  $('#tnGo').addEventListener('click',()=>{const items=shuffle(TENSES.map(t=>shuffle(t.cards)[0].id));QZ={items,i:0,phase:'q',log:[],duel:'tenses',blind:1,title:'Угадай время'};vTenses(app);window.scrollTo(0,0);});
}
