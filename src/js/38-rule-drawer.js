/* ===== quick rule drawer: peek at the unit's rule without leaving a session ===== */
function ruleBtnHTML(c){const u=c&&UB[c.u];if(!u||c.duel==='tenses')return '';return `<div class="rl-row"><button class="lnk rl-b" data-rule="${esc(u.id)}" type="button">${VIEW.r==='unit'?'Правило':`Правило: ${esc(unitLabel(u))}<span class="rl-t">, ${esc(u.r)}</span>`}</button></div>`;}
function ruleOpen(uid){const u=UB[uid];if(!u)return;
  let d=$('#rdrawer');if(!d){d=document.createElement('div');d.id='rdrawer';d.className='rdrawer';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','rdT');document.body.appendChild(d);
    d.addEventListener('click',e=>{const openFull=e.target.closest&&e.target.closest('[data-rfull]');
      if(openFull){const id=openFull.dataset.rfull;ruleClose();if(VIEW.r==='unit'&&VIEW.uid===id){e.preventDefault();stopAll();VIEW.tab='theory';vUnit($('#app'));window.scrollTo(0,0);}else VIEW.nextTab='theory';return;}
      if(e.target===d||e.target.closest('[data-rclose]'))ruleClose();});}
  const s=ruleSecs(u);
  d.innerHTML=`<div class="rd-in"><div class="rd-h"><div><div class="kick">${esc(unitLabel(u))} · ${esc(u.lv)}</div><h2 lang="en" id="rdT">${nbr(esc(u.t))}</h2></div><button class="fx-x" type="button" data-rclose aria-label="Закрыть">${icn('x')}</button></div>
   ${s.core}${s.form}${s.use}${s.mist}${s.sw}${s.ru}
   <div class="rd-go"><button class="btn pri" data-rclose>Вернуться к заданию</button><a class="btn ghost" href="${unitHash(u)}" data-lt="1" data-rfull="${esc(u.id)}">Вся тема</a></div></div>`;
  blocksBind(d);acBind(d);
  d.hidden=false;document.body.classList.add('rd-open');setTimeout(()=>{const b=$('[data-rclose]',d);if(b)b.focus({preventScroll:true});},30);}
function ruleClose(){const d=$('#rdrawer');if(d&&!d.hidden){d.hidden=true;document.body.classList.remove('rd-open');}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rule]');if(b){e.preventDefault();ruleOpen(b.dataset.rule);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')ruleClose();});
