/* ===== blitz 60 s ===== */
let BZ=null;
function bzPool(units,extra){const ids=[];for(const u of units)for(const c of u.c)if(c.y==='c')ids.push(c.id);return shuffle(ids.concat(extra||[]));}
function startBlitz(units,opt={}){
  if(BZ&&BZ.tm)clearInterval(BZ.tm);
  const pool=bzPool(units,opt.extra);if(pool.length<4){toast('Для блица в этих темах мало заданий с выбором');return;}
  BZ=Object.assign({units,pool,i:0,dur:60,ok:0,bad:0,combo:0,max:0,score:0,wrong:[],run:true,t0:Date.now(),last:null},opt);
  BZ.tm=setInterval(()=>{const b=BZ;if(!b||!b.run)return;const left=bzLeft();const el=$('#bzT');if(el){el.textContent=left;el.classList.toggle('low',left<=10);}const bar=$('#bzBar');if(bar)bar.style.width=(left/b.dur*100)+'%';if(left<=0){b.run=false;clearInterval(b.tm);renderBlitz($('#app'));}},250);
  renderBlitz($('#app'));window.scrollTo(0,0);
}
const bzLeft=()=>BZ?Math.max(0,Math.ceil(BZ.dur-(Date.now()-BZ.t0)/1000)):0;
function renderBlitz(app){
  const b=BZ;if(!b)return;
  if(!b.run){const tot=b.ok+b.bad,acc=tot?Math.round(b.ok/tot*100):0;const key=b.from==='duel'?'bzD':'bz';const best=P.m[key]||0;const isBest=b.score>best&&b.score>0;
    if(!b.saved){b.saved=1;if(isBest)P.m[key]=b.score;logDay('q');touchMeta();}
    app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="bzBack">← Назад</button></div><div class="sess"><div class="done panel"><div class="kick">Блиц · ${esc(b.title||'60 секунд')}${isBest?' · новый рекорд!':''}</div><div class="acc ${acc>=90?'ok':acc>=70?'mid':'bad'}">${b.score}</div><p class="muted">очков · верно ${b.ok} из ${tot} (${acc}%) · лучшая серия ×${b.max} · рекорд ${Math.max(best,b.score)}</p>
     <div class="row" style="justify-content:center;margin-top:12px">${b.wrong.length?`<button class="btn pri" id="bzFix">Отработать ошибки · ${b.wrong.length}</button>`:''}<button class="btn" id="bzAgain">Ещё раз</button></div><p class="small muted" style="margin-top:10px">Ошибки из блица уже в списке «Мои ошибки» в Повторении.</p></div>
     ${b.wrong.length?`<div class="panel qlist" style="margin-top:16px"><h3 style="font-size:19px;margin:0 0 4px">Ошибки</h3>${b.wrong.map(w=>{const c=CARD[w.cid];return `<div class="qi"><div>${md(c.f)}</div><div class="small"><span class="muted">Твой ответ:</span> <del class="dl">${esc(w.given)}</del></div><div class="small"><b>Верно:</b> ${esc(c.o[c.k])}</div>${c.x?`<div class="small muted">${md(c.x)}</div>`:''}</div>`;}).join('')}</div>`:''}</div>`;
    $('#bzBack').addEventListener('click',()=>{const f=b.back;BZ=null;if(f)f();else render();});
    $('#bzAgain').addEventListener('click',()=>startBlitz(b.units,{from:b.from,extra:b.extra,title:b.title,back:b.back}));
    const fx=$('#bzFix');if(fx)fx.addEventListener('click',()=>{const ids=[...new Set(b.wrong.map(w=>w.cid))];BZ=null;startReview('mist',shuffle(ids));});
    return;}
  if(b.i>=b.pool.length){b.pool=b.pool.concat(bzPool(b.units,b.extra));}
  const c=CARD[b.pool[b.i]];if(!c){b.i++;return renderBlitz(app);}
  if(b.orderFor!==c.id){b.order=shuffle(c.o.map((_,i)=>i));b.orderFor=c.id;}
  const left=bzLeft();
  app.innerHTML=`<div class="sess" data-pr="z"><div class="prog bz-top"><button class="fx-x" type="button" id="bzStop" aria-label="Остановить" title="Остановить">${icn('x')}</button><span class="bz-t ${left<=10?'low':''}" id="bzT">${left}</span><div class="bar"><i class="m" id="bzBar" style="width:${left/b.dur*100}%"></i></div><span class="bz-s"><b>${b.score}</b> очков${b.combo>=2?` · <span class="bz-c">×${b.combo}</span>`:''}</span></div>
   <div class="fc bz-f"><div class="ty"><span>${esc(c.lbl||'Выбери быстро')}</span></div><div class="fr">${md(c.f)}</div>${optsHTML(c,b.order,null)}
   <div class="bz-last ${b.last?b.last.ok?'ok-t':'bad-t':''}">${b.last?(b.last.ok?'✓ ':'✗ Верно: ')+esc(b.last.a):'&nbsp;'}</div><div class="kbd">Цифры 1–${c.o.length} — мгновенный ответ</div></div></div>`;
  $('#bzStop').addEventListener('click',()=>{b.run=false;clearInterval(b.tm);renderBlitz(app);});
  $$('.opt',app).forEach(o=>o.addEventListener('click',()=>{if(!b.run)return;const i=+o.dataset.o;const ok=i===c.k;
    if(ok){b.ok++;b.combo++;b.max=Math.max(b.max,b.combo);b.score+=10+Math.min(10,(b.combo-1)*2);}else{b.bad++;b.combo=0;b.wrong.push({cid:c.id,given:c.o[i]});mxAdd(c.id);}
    b.last={ok,a:c.o[c.k]};b.i++;renderBlitz(app);}));
}
