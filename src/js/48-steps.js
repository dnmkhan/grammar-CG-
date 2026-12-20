/* ================= lesson step by step, verdict sheet, map of the book, «Покрути время» ================= */
/* ---------- a lesson: one thought on the screen. The page of the unit stays the same page, the steps only show one part of it at a time ---------- */
let LSX=null;
function lsStop(){if(!LSX)return;document.body.classList.remove('lsm');$$('.lsm-h').forEach(e=>e.classList.remove('lsm-h'));$$('.lsm-c').forEach(e=>e.classList.remove('lsm-c'));const b=$('#lsb');if(b)b.remove();LSX=null;focusSync();}
function lsSlides(root){const S=[];for(const s of $$('.lsn>.ls-sec',root)){
    if(s.id!=='ls-use'){S.push({s,c:[s]});continue;}
    const pts=$$(':scope>.ls-pt',s),box=$$(':scope>.box',s);pts.forEach(p=>S.push({s,c:[s,p]}));
    if(box.length){if(pts.length)S[S.length-1].c.push(...box);else S.push({s,c:[s,...box]});}}
  return S;}
function lsStart(u,root,end){lsStop();stopAll();const S=lsSlides(root);if(S.length<2)return; // the cheat sheet alone needs no steps
  const pos=(P.m.lsPos||{})[u.id+':s']||0;LSX={u,root,end,S,i:pos<S.length-1?pos:0};
  for(let e=$('.lsn',root);e&&e.id!=='app';e=e.parentElement)for(const x of e.parentElement.children)if(x!==e)x.classList.add('lsm-h');
  const b=document.createElement('div');b.id='lsb';b.innerHTML=`<div class="lsb-t"><div><button class="fx-x" id="lsX" type="button" aria-label="Закончить урок">${icn('x')}</button><div class="lsb-p" role="img"></div><span class="small muted" id="lsN"></span></div></div><div class="lsb-b"><div><button class="btn ghost" id="lsPv" type="button" aria-label="Назад">←</button><button class="btn pri big" id="lsNx" type="button"></button></div></div>`;
  document.body.appendChild(b);document.body.classList.add('lsm');focusSync();
  $('#lsX').addEventListener('click',()=>{const c=LSX.S[LSX.i].s;lsStop();c.scrollIntoView({block:'start'});});
  $('#lsPv').addEventListener('click',()=>lsTo(LSX.i-1));$('#lsNx').addEventListener('click',()=>LSX.i<LSX.S.length-1?lsTo(LSX.i+1):lsEnd());lsTo(LSX.i);}
function lsTo(i){const x=LSX;if(!x||i<0)return;stopAll();x.i=i;const n=x.S.length,cur=x.S[i];
  $$('.lsm-c').forEach(e=>e.classList.remove('lsm-c'));cur.c.forEach(e=>e.classList.add('lsm-c'));
  const p=P.m.lsPos||(P.m.lsPos={});p[x.u.id+':s']=i<n-1?i:0;persist();
  $('.lsb-p').innerHTML=x.S.map((_,k)=>`<i class="${k<i?'d':k===i?'c':''}"></i>`).join('');$('.lsb-p').setAttribute('aria-label',`Шаг ${i+1} из ${n}`);$('#lsN').textContent=`${i+1} / ${n}`;
  $('#lsPv').hidden=!i;$('#lsNx').textContent=i<n-1?'Дальше':x.end?'К карточкам':'Готово';window.scrollTo(0,0);
  const h=$('.ls-k,h3,.ls-q-h',cur.c[cur.c.length>1?1:0]);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}
  const a=$('.ls-model .spk,.ls-ex .spk',cur.c[cur.c.length>1?1:0]);if(i===n-1){const us=P.us[x.u.id]||(P.us[x.u.id]={});us.th=today();touchUnit(x.u.id);}return a;}
function lsEnd(){const e=LSX&&LSX.end;lsStop();if(e)e();window.scrollTo(0,0);}
document.addEventListener('keydown',e=>{if(!LSX||e.target.closest&&e.target.closest('input,textarea,button,a,[contenteditable]')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='Enter'||e.key==='ArrowRight'){e.preventDefault();$('#lsNx').click();}else if(e.key==='ArrowLeft'&&LSX.i)lsTo(LSX.i-1);});

/* ---------- the verdict stands in one sheet at the bottom, under the thumb; the question above does not move ---------- */
function sheetWrap(box,c,r){const f=$('.sess .fc.flipped',box);if(!f||$('.sheet',f))return;const keep=['ty','fr','ruh','opts','ehint'];const rest=[...f.children].filter(e=>!keep.some(k=>e.classList.contains(k)));if(!rest.length)return;
  const s=document.createElement('div');s.className='sheet '+(!r?'':r.ok||r.ov?'ok':r.mid?'mid':'no');f.appendChild(s);rest.forEach(e=>s.appendChild(e));
  const a=$('.ans',s),u=$('.full>span',s);if(a&&u&&normBase(a.textContent)===normBase(u.textContent))a.classList.add('dup');}

/* ---------- 145 topics at one look ---------- */
const MAPL=[['m','освоено'],['y','закреплено'],['l','в работе'],['k','знакомо'],['n','впереди']];
function mapCls(u){const m=masteryOf(u).level,x=P.us[u.id]||{};return m===2?'m':m===1?'y':x.on||unitStats(u).seen?'l':x.kn?'k':'n';}
function bookMapHTML(){const us=U.filter(u=>/^\d+$/.test(u.id)),n={};const cells=us.map(u=>{const k=mapCls(u);n[k]=(n[k]||0)+1;return `<button type="button" class="${k}" data-mu="${esc(u.id)}" aria-label="${esc(unitLabel(u))}: ${esc(u.t)}, ${MAPL.find(x=>x[0]===k)[1]}">${esc(u.id)}</button>`;}).join('');
  const st=us.length-(n.n||0);return `<section class="panel bmap"><h2>${st?`${plural(st,'тема','темы','тем')} из ${us.length} уже в деле`:`${us.length} тем впереди`}</h2><div class="bm-g">${cells}</div><div class="bm-c" id="bmC" aria-live="polite"><span class="muted">Нажми на номер, и увидишь тему.</span></div><div class="st-leg">${MAPL.filter(x=>n[x[0]]).map(([k,l])=>`<span><i class="${k}"></i>${l} ${n[k]}</span>`).join('')}</div></section>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mu]');if(!b)return;const u=UB[b.dataset.mu];$$('[data-mu].sel').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');$('#bmC').innerHTML=`<a class="rw" href="${unitHash(u)}"><span class="rw-b"><b lang="en" class="en">${esc(u.t)}</b><span>${esc(unitLabel(u))}, ${esc(u.r)}</span></span><span class="rw-g">${icn('go')}</span></a>`;});

/* ---------- home: what you will be able to say today ---------- */
function planSay(p){const s=p.steps.find(x=>x.k==='theory')||p.steps.find(x=>x.uid),u=s&&UB[s.uid]||UB[P.m.lastUnit];if(!u)return'';
  const ex=(u.in?[[u.in.en,u.in.tr]]:[]).concat(u.p.flatMap(q=>q.e)).find(e=>e[0]&&plain(e[0]).length<=58);if(!ex)return'';
  return `<figure class="ph-q"><figcaption>${s&&s.k==='theory'?'Сегодня научишься говорить':'Закрепляем'}</figcaption><blockquote lang="en">${md(ex[0])}</blockquote></figure>`;}

/* ---------- «Покрути время»: the pin is the moment you look at, the mark is the action ----------
   First the picture and the Russian sentence, then the learner says it, and only then the answer: it never gives the form away. */
let TW={r:1,c:0,open:false},TWA=null;
const TWX=[72,180,288];
const twGoal=(r,c)=>{const x=TWX[r];return{R:x,a:c===0?x:c===1?x-40:c===2?x-46:x-58,b:c===0?x:c===1?x+40:c===2?x-46:x,w:c===1||c===3?1:0,k:c===2?1:0,h:r===1&&c===0?1:0};};
function twHTML(){return `<section class="panel tw" id="tw"><h2>Покрути время</h2><p class="muted">Булавка показывает, на какой момент ты смотришь. Двигай её и меняй действие.</p>
  <svg id="twS" viewBox="0 0 360 150" role="img" aria-label="Линия времени"></svg>
  <div class="tw-c" role="group" aria-label="Какое действие">${['Факт','Процесс','Результат','Длится'].map((l,i)=>`<button type="button" class="chip" data-tc="${i}">${l}</button>`).join('')}</div><div id="twA" aria-live="polite"></div></section>`;}
function twDraw(g){const s=$('#twS');if(!s)return;const y=96,col='var(--blue2)';let w='';
  if(g.b-g.a>4){const n=Math.round((g.b-g.a)/1.5);w=`M${g.a.toFixed(1)} ${y}`;for(let i=1;i<=n;i++){const u=i/n;w+=`L${(g.a+(g.b-g.a)*u).toFixed(1)} ${(y-Math.sin((g.b-g.a)*u/18*Math.PI*2)*11*g.w*Math.min(1,u*6,(1-u)*6)).toFixed(1)}`;}}
  s.innerHTML=`<line x1="10" x2="350" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="5" stroke-linecap="round"/><line x1="180" x2="180" y1="${y-15}" y2="${y+15}" stroke="var(--mute)" stroke-width="2.5"/><text x="180" y="${y+36}" text-anchor="middle" class="tw-l">сейчас</text><text x="14" y="${y+36}" class="tw-l">раньше</text><text x="346" y="${y+36}" text-anchor="end" class="tw-l">потом</text>
   ${g.h>.05?`<line x1="60" x2="300" y1="${y}" y2="${y}" stroke="${col}" stroke-width="9" stroke-linecap="round" opacity="${(.3*g.h).toFixed(2)}"/>${[78,112,146,214,248,282].map(x=>`<circle cx="${x}" cy="${y}" r="6" fill="${col}" opacity="${g.h.toFixed(2)}"/>`).join('')}`:''}
   ${g.k>.05?`<path d="M${g.a} ${y-12}Q${(g.a+g.R)/2} ${y-46} ${g.R-5} ${y-12}" fill="none" stroke="${col}" stroke-width="3.5" stroke-dasharray="1 8" stroke-linecap="round" opacity="${g.k.toFixed(2)}"/>`:''}
   ${w?`<path d="${w}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`:`<circle cx="${g.a}" cy="${y}" r="10" fill="${col}"/>`}
   <g class="tw-p" transform="translate(${g.R.toFixed(1)} ${y-22})"><path d="M0 0C-5 -10-17 -18-17 -31A17 17 0 1 1 17 -31C17 -18 5 -10 0 0Z" fill="var(--hl)"/><circle cy="-31" r="6" fill="#10173a"/></g>`;}
function twTo(r,c,snap){TW.r=r;TW.c=c;TW.open=false;const G=twGoal(r,c),F=TW.g||G,t0=performance.now(),D=snap||matchMedia('(prefers-reduced-motion:reduce)').matches?1:420;cancelAnimationFrame(TWA);
  const st=n=>{const u=Math.min(1,(n-t0)/D),e=1-Math.pow(1-u,3),g={};for(const k in G)g[k]=F[k]+(G[k]-F[k])*e;TW.g=g;twDraw(g);if(u<1&&$('#twS'))TWA=requestAnimationFrame(st);};TW.g=snap?G:F;twDraw(TW.g);if(!snap)TWA=requestAnimationFrame(st);twAns();}
function twAns(){const t=TENSES.find(x=>x.r===TW.r&&x.c===TW.c),u=UB[t.units[0]],o=TW.open;$$('[data-tc]').forEach((b,i)=>{b.classList.toggle('on',i===TW.c);b.setAttribute('aria-pressed',i===TW.c);});
  $('#twA').innerHTML=`<p class="tw-ru">${esc(plain(t.e[1]))}</p>${o?`<div class="tw-en"><span lang="en" class="en">${md(t.e[0])}</span>${spkBtn(t.e[0])}</div><p><b>${esc(t.n)}</b>, ${esc(t.f)}. ${esc(t.ru)}.</p>${t.r===2&&t.c===0?'<p class="small muted">Решил заранее: I’m going to… Уже договорился: I’m meeting…</p>':''}${u?`<a class="btn ghost" href="${unitHash(u)}">Открыть ${esc(unitLabel(u))}</a>`:''}`:'<button class="btn pri" id="twO" type="button">Сказал вслух, показать</button>'}`;
  const b=$('#twO');if(b)b.addEventListener('click',()=>{TW.open=true;twAns();const s=$('#twA .spk');if(s&&sayAns())s.click();});}
function twBind(){const s=$('#twS');if(!s)return;TW.g=null;twTo(TW.r,TW.c,true);$$('[data-tc]').forEach(b=>b.addEventListener('click',()=>twTo(TW.r,+b.dataset.tc)));
  let on=false;const at=e=>{const q=s.getBoundingClientRect(),x=(e.clientX-q.left)/q.width*360,r=x<126?0:x>234?2:1;if(r!==TW.r)twTo(r,TW.c);};
  s.addEventListener('pointerdown',e=>{on=true;try{s.setPointerCapture(e.pointerId);}catch(_){}at(e);});s.addEventListener('pointermove',e=>{if(on)at(e);});['pointerup','pointercancel'].forEach(k=>s.addEventListener(k,()=>{on=false;}));
  s.tabIndex=0;s.addEventListener('keydown',e=>{const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(d&&TW.r+d>=0&&TW.r+d<3){e.preventDefault();twTo(TW.r+d,TW.c);}});}
