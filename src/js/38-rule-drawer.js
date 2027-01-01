/* ===== quick rule drawer: peek at the unit's rule without leaving a session ===== */
function ruleBtnHTML(c){const u=c&&UB[c.u];if(!u||c.duel==='tenses')return '';return `<div class="rl-row"><button class="lnk rl-b" data-rule="${esc(u.id)}" type="button">Правило: ${esc(unitLabel(u))}<span class="rl-t">, ${esc(u.r)}</span></button></div>`;}
function ruleOpen(uid){const u=UB[uid];if(!u)return;
  let d=$('#rdrawer');if(!d){d=document.createElement('div');d.id='rdrawer';d.className='rdrawer';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');document.body.appendChild(d);
    d.addEventListener('click',e=>{const openFull=e.target.closest&&e.target.closest('[data-rfull]');
      if(openFull){const id=openFull.dataset.rfull;ruleClose();if(VIEW.r==='unit'&&VIEW.uid===id){e.preventDefault();stopAll();VIEW.tab='theory';vUnit($('#app'));window.scrollTo(0,0);}else VIEW.nextTab='theory';return;}
      if(e.target===d||e.target.closest('[data-rclose]'))ruleClose();});}
  const dg=diagOf(u);
  const pts=u.p.map(p=>{const d0=(p.d||[]).map(plain).join(' ');const ex=p.e&&p.e[0];return `<li><b>${md(p.h)}</b>${d0?`<div class="small">${esc(d0.length>220?d0.slice(0,217)+'…':d0)}</div>`:''}${ex?`<div class="rd-ex"><span>${md(ex[0])}</span>${spkBtn(ex[0],'sm')}</div>`:''}</li>`;}).join('');
  const mist=(u.m||[]).slice(0,3).map(([w,r,why])=>`<div class="rd-m"><div class="rd-mr"><div class="rd-mt"><del>${esc(plain(w))}</del> → <b>${esc(plain(r))}</b></div>${spkBtn(r,'sm')}</div>${why?`<div class="small muted">${esc(plain(why))}</div>`:''}</div>`).join('');
  d.innerHTML=`<div class="rd-in"><div class="rd-h"><div><div class="kick">${esc(unitLabel(u))} · ${esc(u.lv)}</div><h3 lang="en">${nbr(esc(u.t))}</h3></div><button class="fx-x" type="button" data-rclose aria-label="Закрыть">${icn('x')}</button></div>
   <div class="rd-k">${md(u.k)}</div>${dg?`<div class="rd-dg">${diagHTML(dg)}</div>`:''}
   ${(u.f||[]).length?`<div class="rd-f fx-box fx-c">${u.f.map(fmlChips).join('')}</div>`:''}
   ${(u.sw||[]).length?`<div class="rd-sw"><span class="small muted">Подсказки:</span> <span class="chips">${u.sw.map(w=>`<span>${nbs(esc(w))}</span>`).join('')}</span></div>`:''}
   ${(u.ru||[]).length?`<div class="rd-ru small"><b>По-русски:</b> ${md(u.ru[0])}</div>`:''}
   <ol class="rd-p">${pts}</ol>${mist?`<div class="rd-ms"><div class="small"><b>Частые ошибки</b></div>${mist}</div>`:''}
   <div class="row" style="margin-top:12px"><a class="btn" href="${unitHash(u)}" data-lt="1" data-rfull="${esc(u.id)}">Открыть урок целиком</a><button class="btn ghost" data-rclose>Вернуться к заданию</button></div></div>`;
  d.hidden=false;document.body.classList.add('rd-open');setTimeout(()=>{const b=$('[data-rclose]',d);if(b)b.focus({preventScroll:true});},30);}
function ruleClose(){const d=$('#rdrawer');if(d&&!d.hidden){d.hidden=true;document.body.classList.remove('rd-open');}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rule]');if(b){e.preventDefault();ruleOpen(b.dataset.rule);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')ruleClose();});
