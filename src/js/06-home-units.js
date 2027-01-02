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
  if(!html.includes('class="urow"'))html+=`<p class="muted">${UF.st==='done'?'Освоенных тем пока нет. Сначала тема закрепляется (90% верных в разные дни), а через 2 недели ты подтверждаешь её проверкой.':UF.st==='cons'?'Здесь появятся темы, где у тебя 90% верных ответов в два разных дня.':'Под этот фильтр пока ничего не подходит.'}</p>`;html+='</div>';app.innerHTML=html;
  $$('.chip',app).forEach(b=>b.addEventListener('click',()=>{UF[b.dataset.k]=b.dataset.v;vUnits(app);}));
  if(UF.sec){const el=document.getElementById('sec-'+UF.sec.replace(/[^a-z]/gi,''));UF.sec=null;if(el)setTimeout(()=>el.scrollIntoView({block:'start'}),30);}
}

/* how many topics of a section are in which state: the same colours as on the map of the progress page */
function ringHTML(n,all){let o=0;return `<span class="rg" aria-hidden="true"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="22"/>${['m','y','l','k'].filter(k=>n[k]).map(k=>{const w=n[k]/all*100,x=`<circle class="${k}" cx="25" cy="25" r="22" pathLength="100" style="stroke-dasharray:${w.toFixed(1)} 200;stroke-dashoffset:-${o.toFixed(1)}"/>`;o+=w;return x;}).join('')}</svg><b>${n.m||0}</b></span>`;}
/* a title like «myself/yourself/themselves» may break after a slash, never inside a word */
function slash(t){return nbr(nbs(esc(t))).replace(/([^<])\/(?=[^\s>])/g,'$1/<wbr>');}
function exRow(en,ru){return `<div class="ex"><div><div class="en">${md(en)}</div>${ru?`<div class="rt">${esc(ru)}</div>`:''}</div>${spkBtn(en)}</div>`;}
