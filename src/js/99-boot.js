/* ================= boot ================= */
(async function bootApp(){
  const gen=bootApp.g=(bootApp.g||0)+1;
  loadLocal();applyTheme();
  try{
    const lo=$('#loading');
    setTimeout(()=>{if(gen!==bootApp.g||U.length||!lo||!lo.isConnected||$('#bootSlow'))return;lo.insertAdjacentHTML('afterend','<div class="small muted" id="bootSlow" style="text-align:center;margin-top:-56px;padding:0 16px 40px">Загрузка идёт дольше обычного. Если число выше не растёт, попробуй ещё раз.<br><button class="btn" id="bootRe2" style="margin-top:10px">Загрузить заново</button></div>');$('#bootRe2').addEventListener('click',()=>{$('#app').innerHTML='<div class="load" id="loading">Загружаю материалы…</div>';bootApp();});},20000);
    const [units,verbs]=await Promise.all([fetchJSON('data/units.json',n=>{if(lo)lo.textContent='Загружаю материалы… '+Math.round(n/1024)+' КБ';}),fetchJSON('data/verbs.json')]);
    if(typeof gen!=='undefined'&&gen!==bootApp.g)return;U=units;VERBS=verbs;
    U.forEach((u,i)=>{u.i=i;UB[u.id]=u;u.c.forEach(c=>{c.u=u.id;CARD[c.id]=c;});});buildExCards();regExtra();regMed();
    for(const u of U){let s=SECS.find(x=>x.en===u.s);if(!s){s={en:u.s,ru:u.sr,units:[]};SECS.push(s);}s.units.push(u);}
    window.__eguStats=()=>{const t=today();const ids=Object.keys(P.c).filter(id=>CARD[id]);return{day:t,cards:ids.length,due:ids.filter(id=>P.c[id][0]<=t).length,mature:ids.filter(id=>P.c[id][1]>=21).length,on:U.filter(u=>P.us[u.id]&&P.us[u.id].on).map(u=>u.id),ms:U.filter(u=>masteryOf(u).level===2).map(u=>u.id),ms1:U.filter(u=>masteryOf(u).level===1).map(u=>u.id),avgR:ids.length?+(ids.reduce((s,id)=>s+cardR(id),0)/ids.length).toFixed(3):0,leech:leechIds().length,ivls:ids.map(id=>P.c[id][1])};};
    window.__eguPlan=m=>{Object.assign(P.m,m||{});const p=buildPlan();return{nonew:p.nonew,hold:p.hold,steps:p.steps.map(s=>s.k)};};
    window.__eguTwins=()=>TWN;window.__eguJudgeCard=(c,v)=>{const r=judge(Object.assign({u:'1'},c),v);return{ok:r.ok,mid:!!r.mid,typo:!!r.typo,form:!!r.form};}; // test hooks
    window.__eguPack=async n=>{await audLoad();AUD.pk.clear();return(await audPack(AUD.packs.indexOf(n))).byteLength;};
    window.__eguBl=()=>BLX&&BLX.q[BLX.i]?Object.assign({n:BLX.q.length,i:BLX.i,st:BLX.st},BLX.q[BLX.i],{t:(BLB[BLX.q[BLX.i].id]||{}).t}):BLX?{fin:1}:null;window.__eguBlHit=(t,id)=>blHit(t,BLB[id]);window.__eguBlAll=()=>BLK;
    window.__eguTalk={parse:t=>tkParse(t),prompt:(tp,un,len,med)=>tkPrompt(tp,un,len,med)};window.__eguCard=id=>CARD[id]?Object.assign({},CARD[id]):null;
    window.__eguTouch=()=>touchMeta();window.__eguBack=()=>{S.at=0;document.dispatchEvent(new Event('visibilitychange'));};
    window.__eguMs=id=>masteryOf(UB[id]);window.__eguMsCheck=id=>msCheckQuiz([id]).items.map(i=>({id:i,u:CARD[i].u,y:CARD[i].y}));window.__eguStat=(u,g,w)=>{statAdd(u,'c',g,w);touchUnit(u);};window.__eguQz=()=>QZ&&QZ.items&&CARD[QZ.items[QZ.i]]?{u:CARD[QZ.items[QZ.i]].u}:{};
    window.__eguSwap=a=>phraseSwap(a); // test hook: the accepted answer with its two last phrases turned round ('' = none)
    window.__eguHeard=(f,t)=>heardGap(f,t);window.__eguGlDel=w=>glDel(w); // test hook
    window.__eguSoft=()=>softRender(); // test hook: what a background sync (db / Gist) triggers
    window.__eguHint=id=>{const c=CARD[id];return c?{hint:workedHint(c),words:workedAnsWords(c),x:plain(c.x||'')}:null;};
    window.__eguAud=t=>audHas(t);window.__eguWhy=(c,v)=>dgWhy(c,v);window.__eguDgSoft=dgSoft;window.__eguPlay=t=>audPlay(t);
    window.__eguJudge=(id,v)=>{const c=CARD[id];if(!c)return null;const r=judge(c,v);return{ok:r.ok,mid:!!r.mid,why:whyWrong(c,r)};};
    window.__eguCards=uid=>Object.values(CARD).filter(c=>c.u===uid&&!/^(d|tn|w):/.test(c.id)).map(c=>({id:c.id,y:c.y,gen:c.gen||0,f:c.f,a:c.a||null,o:c.o||null,k:c.k,full:c.full||null,w:c.w||null}));
    window.__eguQueue=()=>SESS&&SESS.queue?{mode:SESS.mode,ids:SESS.queue.slice()}:null; // test hook: the current card session
    window.__eguLs=()=>{const t=c=>c&&{y:c.y,f:c.f,ru:c.ru||'',o:c.o,k:c.k,a:c.a,gt:c.gt,x:c.x,ow:c.ow,hint:c.hint||'',lbl:c.lbl};if(!LSX)return null;const s=LSX.S[LSX.i];return{u:LSX.u.id,i:LSX.i,n:LSX.S.length,key:s.key,ch:s.ch,k:s.k,done:!!LSX.r[s.key],c:t(s.c)};};
    window.__eguLesson=id=>lsScreens(UB[id]).map(s=>({key:s.key,ch:s.ch,k:s.k,i:s.i,g:s.g,see:s.g?[...(s.g.e?lsEx(UB[id].p[s.i]).map(e=>plain(e[0])):[]),...(s.g.x?UB[id].p[s.i].x.slice(1).flatMap(r=>r.map(c=>plain(c[0]))):[])]:null,c:s.c&&{y:s.c.y,f:s.c.f,ru:s.c.ru||'',o:s.c.o,k:s.c.k,a:s.c.a,gt:s.c.gt,ow:s.c.ow,x:s.c.x,hint:s.c.hint||'',lbl:s.c.lbl,full:fullOf(s.c)||''}}));
    window.__eguPic=id=>{const c=diagOf(UB[id]),d=document.createElement('div');if(!c)return null;d.innerHTML=diagHTML(c);return [...d.querySelectorAll('.dgc p,.dgl p,.dgm p,.dgs>div,svg text')].map(e=>{const x=e.cloneNode(true);x.querySelectorAll('b:not(.hl),small,del').forEach(y=>y.remove());return x.classList.contains('dgs')||x.querySelector('i')?[...x.querySelectorAll('i')].map(i=>i.textContent).join(' '):x.textContent;});};
    window.__eguCur=()=>{const id=SESS&&SESS.queue&&SESS.pos<SESS.queue.length?SESS.queue[SESS.pos]:QZ&&QZ.items?QZ.items[QZ.i]:null;const c=id&&(SESS&&SESS.queue&&SESS.pos<SESS.queue.length?sessCard(SESS,CARD[id]):CARD[id]);return c?{id,y:c.y,k:c.k,o:c.o,a:c.a,f:c.f,w:c.w||null}:null;};
    regAllMy();hdrInit();go();
    audLoad();twinsLoad();blkLoad();dxInit();initTTS();initDict();initSync();initSample();
  }catch(e){if(typeof gen!=='undefined'&&gen!==bootApp.g)return;const off=navigator.onLine===false;$('#app').innerHTML='<div class="load">'+(off?'Нет подключения к интернету — материалы не загрузились.':'Не удалось загрузить материалы.')+'<br><button class="btn pri" id="bootRe" style="margin:12px 0">Попробовать ещё раз</button><br><span class="small">'+esc(e.message||e)+'</span></div>';const rb=$('#bootRe');if(rb)rb.addEventListener('click',()=>{if(U.length||typeof bootApp!=='function'){location.reload();return;}$('#app').innerHTML='<div class="load" id="loading">Загружаю материалы…</div>';bootApp();});}
})();
