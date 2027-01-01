/* ================= views: home ================= */
/* «Unit 2, 5, 7» instead of «Unit 2, Unit 5, Unit 7» */
function unitsShort(ids){const n=ids.filter(id=>UB[id]&&/^\d+$/.test(id)),a=ids.filter(id=>UB[id]&&!/^\d+$/.test(id));return[n.length?'Unit\u00a0'+n.map(esc).join(', '):'',...a.map(id=>esc(unitLabel(UB[id])))].filter(Boolean).join(', ');}
function pathOrder(){const lv=['A2','B1','B2'];const out=[];for(const l of lv)for(const u of U)if(u.lv===l&&!/^A/.test(u.id))out.push(u);for(const u of U)if(/^A/.test(u.id))out.push(u);return out;}
/* ================= views: units ================= */
const UF={lv:'all',st:'all',sec:null};
function vUnits(app){
  const f=(k,v,l)=>`<button class="chip ${UF[k]===v?'on':''}" data-k="${k}" data-v="${v}">${l}</button>`;
  let html=`<h1>Темы</h1>
  ${(()=>{const l=P.m.lastUnit&&UB[P.m.lastUnit],n=nextNewUnit();const g=l||n;return g?`<a class="u-cont mc" href="${unitHash(g)}"><span class="small muted">${l?'Продолжить':'Начать'}</span><b>${esc(unitLabel(g))} · ${nbr(esc(g.t))}</b><span class="u-go" aria-hidden="true">${icn('go')}</span></a>`:'';})()}
  <div class="seg u-lv" role="group" aria-label="Уровень">${f('lv','all','Все')}${f('lv','A2','A2')}${f('lv','B1','B1')}${f('lv','B2','B2')}</div><div class="filters" role="group" aria-label="Состояние">${f('st','all','Все темы')}${f('st','new','Не начатые')}${f('st','on','В повторении')}${f('st','cons','Закреплённые')}${f('st','done','Освоенные')}</div><div class="ulist">`;
  for(const s of SECS){
    const us=s.units.filter(u=>{const st=unitStats(u),on=P.us[u.id]&&P.us[u.id].on,done=masteryOf(u).level===2;
      if(UF.lv!=='all'&&u.lv!==UF.lv)return false;if(UF.st==='new'&&(on||st.seen))return false;if(UF.st==='on'&&!on)return false;if(UF.st==='done'&&!done)return false;if(UF.st==='cons'&&masteryOf(u).level!==1)return false;return true;});
    if(!us.length)continue;
    {const n={};for(const u of s.units){const k=mapCls(u);n[k]=(n[k]||0)+1;}const cu=UB[P.m.lastUnit]||nextNewUnit(),op=UF.lv!=='all'||UF.st!=='all'||UF.sec===s.en||(!UF.sec&&cu&&s.units.includes(cu));html+=`<details class="us" id="sec-${esc(s.en.replace(/[^a-z]/gi,''))}" ${op?'open':''}><summary>${ringHTML(n,s.units.length)}<span class="us-t"><b>${esc(s.ru)}</b><span>${plural(s.units.length,'тема','темы','тем')}${n.m?`, освоено ${n.m}`:n.y?`, закреплено ${n.y}`:n.l?`, начато ${n.l}`:''}</span></span>${icn('go')}</summary><div class="us-w">`;}
    for(const u of us){const st=unitStats(u),k=mapCls(u);const q=P.us[u.id]&&P.us[u.id].q;
      html+=`<a class="urow" href="${unitHash(u)}"><span class="num ${k}">${st.seen&&k!=='m'?`<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="23"/><circle class="f" cx="25" cy="25" r="23" pathLength="100" style="stroke-dasharray:${Math.round(st.mature/st.total*100)} 200"/></svg>`:''}${esc(u.id)}</span><span><div class="tt">${slash(u.t)}</div><div class="rr">${nbs(esc(u.r))}</div>${(()=>{const m=masteryOf(u);return m.level?msChip(m,1):k==='k'?'<span class="ms msk" title="по диагностике">знакомо</span>':'';})()}</span><span class="side"><span class="tag">${esc(u.lv)}</span>${q!=null?`<span class="small muted">тест ${q}%</span>`:''}</span></a>`;}
    html+='</div></details>';}
  if(!html.includes('class="urow"'))html+=`<p class="muted">${UF.st==='done'?'Освоенных юнитов пока нет. Сначала юнит закрепляется (90% верных в разные дни), а через 2 недели ты подтверждаешь его проверкой.':UF.st==='cons'?'Здесь появятся юниты, где у тебя 90% верных ответов в два разных дня.':'Под этот фильтр пока ничего не подходит.'}</p>`;html+='</div>';app.innerHTML=html;
  $$('.chip',app).forEach(b=>b.addEventListener('click',()=>{UF[b.dataset.k]=b.dataset.v;vUnits(app);}));
  if(UF.sec){const el=document.getElementById('sec-'+UF.sec.replace(/[^a-z]/gi,''));UF.sec=null;if(el)setTimeout(()=>el.scrollIntoView({block:'start'}),30);}
}

/* how many topics of a section are in which state: the same colours as on the map of the progress page */
function ringHTML(n,all){let o=0;return `<span class="rg" aria-hidden="true"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="22"/>${['m','y','l','k'].filter(k=>n[k]).map(k=>{const w=n[k]/all*100,x=`<circle class="${k}" cx="25" cy="25" r="22" pathLength="100" style="stroke-dasharray:${w.toFixed(1)} 200;stroke-dashoffset:-${o.toFixed(1)}"/>`;o+=w;return x;}).join('')}</svg><b>${n.m||0}</b></span>`;}
/* a title like «myself/yourself/themselves» may break after a slash, never inside a word */
function slash(t){return nbr(nbs(esc(t))).replace(/([^<])\/(?=[^\s>])/g,'$1/<wbr>');}
/* ================= views: unit ================= */
function vUnit(app){
  const u=UB[VIEW.uid];if(!u)return vUnits(app);
  audPrefetchPack(packOf(u));
  if(P.m.lastUnit!==u.id){P.m.lastUnit=u.id;if(S.ready)touchMeta();else persist();}
  const on=P.us[u.id]&&P.us[u.id].on;const st=unitStats(u);const L=msLabel(u);
  const prev=U[u.i-1],next=U[u.i+1];
  app.innerHTML=`<div class="uh ${VIEW.tab==='theory'?'':'compact'}"><div class="uh-k"><div class="kick">${esc(unitLabel(u))} · ${esc(u.lv)} · ${esc(u.sr)}</div><span class="small muted uh-n">${st.total} карточек · выучено ${st.mature} · в изучении ${st.learn}</span><button class="ms ${L.c}" id="msBtn" title="${esc(L.l)}">${L.s}</button></div><h1>${slash(u.t)}</h1><div class="ru">${nbs(esc(u.r))}</div></div>
  ${u.nokk?'<p class="kk-n">Эта тема пока на русском. Казахский перевод готовится.</p>':''}<div class="tabs" role="tablist">${[['theory','Теория'],['cards','Карточки'],['quiz','Тест'],['listen','Слушать'],['speak','Скажи своё']].map(([k,l])=>`<button role="tab" aria-selected="${VIEW.tab===k}" data-t="${k}" class="${VIEW.tab===k?'on':''}">${l}</button>`).join('')}</div>
  <div id="tab" role="tabpanel"></div>
  <div class="pager">${prev?`<a class="btn ghost" href="${unitHash(prev)}">← ${esc(unitLabel(prev))}</a>`:'<span></span>'}${next?`<a class="btn ghost" href="${unitHash(next)}">${esc(unitLabel(next))} →</a>`:''}</div>`;
  {const mb=$('#msBtn');if(mb)mb.addEventListener('click',()=>msInfo(u));}
  const addRev=()=>$('#addRev').addEventListener('click',()=>{const cur=P.us[u.id]||{};cur.on=cur.on?0:1;P.us[u.id]=cur;touchUnit(u.id);vUnit(app);toast(cur.on?'Карточки юнита добавлены в повторение':'Юнит убран из новых карточек (уже изученные остаются)');});
  $$('.tabs button',app).forEach(b=>b.addEventListener('click',()=>{stopAll();SESS=null;QZ=null;SH=null;VIEW.tab=b.dataset.t;vUnit(app);const nb=$('.tabs button[data-t="'+VIEW.tab+'"]',app);if(nb)nb.focus({preventScroll:true});}));
  const tab=$('#tab');
  if(VIEW.tab==='theory'){tabTheory(u,tab);tab.insertAdjacentHTML('beforeend',`<div class="box pr-cta"><div><b>Теория прочитана — теперь закрепи</b><div class="small muted">Карточки → тест${aiOK()?' → «Скажи своё»':''}. Ошибки сами вернутся в повторение.</div></div><div class="row"><button class="btn pri" id="toCards">Карточки →</button>${aiOK()?'<button class="btn" id="toSpeak">Скажи своё</button>':''}<button class="btn ghost" id="toListen">Слушать примеры</button><button class="btn ghost" id="addRev">${on?'В повторении ✓':'Добавить в повторение'}</button></div></div>`);addRev();const ts=$('#toSpeak',tab);if(ts)ts.addEventListener('click',()=>{stopAll();VIEW.tab='speak';vUnit(app);window.scrollTo(0,0);});const tc=$('#toCards',tab);if(tc)tc.addEventListener('click',()=>{stopAll();VIEW.tab='cards';vUnit(app);window.scrollTo(0,0);});const tl=$('#toListen',tab);if(tl)tl.addEventListener('click',()=>{stopAll();VIEW.tab='listen';vUnit(app);window.scrollTo(0,0);});}
  else if(VIEW.tab==='cards'){if(!SESS||SESS.uid!==u.id||SESS.mode!=='unit'){const k=UNIT_SESS[u.id];SESS=(k&&k.pos<k.queue.length)?k:(UNIT_SESS[u.id]=newSess('unit',unitQueue(u),{uid:u.id}));}renderSession(tab);}
  else if(VIEW.tab==='quiz'){if(!QZ||QZ.uid!==u.id){const k=UNIT_QZ[u.id];if(k&&k.i<k.items.length){QZ=k;renderQuiz(tab);}else startQuiz(tab,quizItems([u],12),{uid:u.id,title:unitLabel(u)});}else renderQuiz(tab);}
  else if(VIEW.tab==='speak')tabSpeak(u,tab);
  else tabListen(u,tab);
}
function exRow(en,ru){return `<div class="ex"><div><div class="en">${md(en)}</div>${ru?`<div class="rt">${esc(ru)}</div>`:''}</div>${spkBtn(en)}</div>`;}
function cellHTML([en,ru],isHead){if(isHead)return esc(plain(en));const hasEn=/[a-z]/i.test(en)&&ru;return `${/[A-Za-z]/.test(en)&&!/[А-Яа-яЁё]/.test(en)?'<span lang="en">'+md(en)+'</span>':md(en)}${hasEn?spkBtn(en):''}${ru?`<div class="rt">${esc(ru)}</div>`:''}`;}
