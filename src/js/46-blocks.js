/* ================= «Блоки речи»: ready phrases for the jobs of a talk (win time, give an opinion, tell a story…) =================
   Why: a phrase that comes out as one piece removes a pause. So a block is learned by its JOB, not by translation, as one sound with
   its stresses, aloud, under a 3-second limit, and each time in another situation.
   Data: content/blocks.txt → data/blocks.json (made by the build). A training: due blocks → 3 new ones (hear → say about yourself) →
   the same «in 3 seconds» → a minute of free speech with three blocks.
   P.m.bl {id:{x:box,d:due day,l:last day,s:last situation,t:best ms,u:[days it was used in free speech]}}; used on 3 days = «моя».
   P.m.bln [day,n] new blocks today · P.m.blq quiet mode · P.m.bld day of the last finished training. */
let BLK=null,BLX=null,BLV=null;const BLB={};
const BL_GAP=[1,2,4,8,16,35,70],BL_NEW=3,BL_MS=3000;
function blkLoad(){fetchJSON('data/blocks.json').then(j=>{BLK=j;for(const g of j.jobs)for(const b of g.b){b.j=g.id;BLB[b.id]=b;}planBlocks();if(['blocks','home','speak'].includes(VIEW.r)||(VIEW.r==='plan'&&!PLC))softRender();}).catch(()=>{});}
const blS=id=>(P.m.bl||{})[id];
const blMine=id=>{const s=blS(id);return !!s&&(s.u||[]).length>=3;};
const blLevel=id=>{const s=blS(id);return !s?0:blMine(id)?3:s.x>=3?2:1;};
const BL_LV=['новая','учу','помню','моя'];
function blDue(){const t=today();return Object.entries(P.m.bl||{}).filter(([id,s])=>BLB[id]&&s.d<=t).sort((a,b)=>a[1].d-b[1].d).map(x=>x[0]);}
const blNewLeft=()=>{const n=P.m.bln;return Math.max(0,BL_NEW-(n&&n[0]===today()?n[1]:0));};
/* new blocks come from different jobs (the least studied first), so they do not get mixed up; or from the one that was chosen */
function blFresh(n,job){if(!BLK)return[];const g=BLK.jobs.map((x,i)=>({i,id:x.id,n:x.b.filter(b=>blS(b.id)).length,L:x.b.filter(b=>!blS(b.id)).map(b=>b.id)}));
  if(job){const x=g.find(y=>y.id===job);return x?x.L.slice(0,n):[];}
  return g.filter(x=>x.L.length).sort((a,b)=>a.n-b.n||a.i-b.i).slice(0,n).map(x=>x.L[0]);}
function blSave(id,o){const m=P.m.bl||(P.m.bl={});m[id]=Object.assign({x:0,d:today()+1,l:today(),s:0},m[id],o);touchMeta();}
/* g: 2 = at once, 1 = remembered but slowly, 0 = did not remember */
function blGrade(id,g,ms){const s=blS(id)||{x:0},t=today(),again=s.l===t&&s.x>0; // one step a day: a second training today changes nothing unless the phrase is forgotten
  const x=g===0?0:again?s.x:g===2?Math.min(BL_GAP.length-1,s.x+1):Math.max(1,s.x);
  const o={x,l:t,d:g===0?t+1:again?Math.max(s.d,t+1):t+BL_GAP[Math.max(0,g===2?x-1:x-2)]};if(g===2&&ms!=null)o.t=Math.min(s.t||1e9,ms);blSave(id,o);logDay('q');}
function blUse(id){const s=blS(id);if(!s)return;const t=today(),u=s.u||[];if(!u.includes(t))blSave(id,{u:[...u,t].slice(-8)});}
/* was the block said? one different word is allowed in a long one: the phone mishears too */
function blHit(txt,b){const a=normBase(txt).split(' ').filter(Boolean),w=normBase(b.t).split(' ').filter(Boolean);if(a.length<w.length)return false;
  for(let i=0;i+w.length<=a.length;i++){let d=0;for(let k=0;k<w.length;k++)if(a[i+k]!==w[k])d++;if(d===0||(d===1&&w.length>=4))return true;}return false;}
/* the answer without the block, to compare the rest with a sample: «Let me think for a sec. I usually get up at 7» */
function blCut(txt,b){const raw=String(txt).trim().split(/\s+/),w=normBase(b.t).split(' ').length;for(let n=Math.max(1,w-2);n<=w+1;n++)for(let i=0;i+n<=raw.length;i++)if(blHit(raw.slice(i,i+n).join(' '),b)){const r=raw.slice(0,i).concat(raw.slice(i+n)).join(' ').replace(/^[\s,.;—-]+/,'');return r?r[0].toUpperCase()+r.slice(1):'';}return txt;}
/* phrases that are being learned and fit into any answer: they win time, make a point clear, give an opinion, react. The due ones first */
function blOffer(n){if(!BLK||!P.m.bl)return[];return Object.keys(P.m.bl).filter(id=>BLB[id]&&['time','clar','opin','resp'].includes(BLB[id].j)&&!blMine(id)).sort((a,b)=>blS(a).d-blS(b).d).slice(0,n);}
const blQuiet=()=>!!P.m.blq||isQuiet(),blMic=()=>!!D.api&&!blQuiet();

/* the phrase with its rhythm: a big dot over a stressed syllable, a small one over the rest */
function blRhythm(b){const dot=b.p.endsWith('…');let on=false;
  const w=b.p.replace(/[,\s]*…$/,'').split(/\s+/).map(x=>{let h='',st=false;for(const p of x.split(/(\*)/)){if(p==='*'){on=!on;continue;}if(!p)continue;if(on){st=true;h+=`<b>${esc(p)}</b>`;}else h+=esc(p);}return `<span class="bl-w${st?' st':''}">${h}</span>`;}).join(' ');
  return `<span class="bl-ph" lang="en">${w}${dot?'<span class="bl-dot">…</span>':''}</span>`;}
function blMark(en,b){const i=en.toLowerCase().indexOf(b.t.toLowerCase());return i<0?esc(en):esc(en.slice(0,i))+`<mark class="bl-m">${esc(en.slice(i,i+b.t.length))}</mark>`+esc(en.slice(i+b.t.length));}
const BL_IC={time:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',opin:'<path d="M9 18h6M10 21h4M8 14.5A6 6 0 1 1 16 14.5c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2z"/>',clar:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
  story:'<path d="M4 5.5C7 4 10 4.500 12 6.500c2-2 5-2.500 8-1V19c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6.500V20"/>',resp:'<path d="M4 5h16v11H10l-4 4v-4H4z"/>',pat:'<path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4.500 4.500 0 0 0 9 0v-2"/><circle cx="19" cy="11.500" r="2"/>'};
const blIcon=j=>`<span class="bl-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${BL_IC[j]||''}</svg></span>`;
const blJob=id=>BLK.jobs.find(g=>g.id===id);

/* ----- the map ----- */
function vBlocks(app){
  if(!BLK){app.innerHTML='<div class="panel">Загружаю фразы…</div>';return;}
  if(BLX&&!BLX.plan){app.innerHTML='<div id="blBox"></div>';return blRender($('#blBox',app));}
  if(BLV)return blJobView(app);
  const due=blDue().length,nw=blFresh(blNewLeft()).length,all=Object.keys(BLB).length,mine=Object.keys(BLB).filter(blMine).length;
  const min=Math.max(2,Math.round(Math.min(10,due)*0.35+nw*1.2+1.5));
  app.innerHTML=`<div class="kick">Говорение</div><h1>Блоки речи</h1><p class="muted tk-lead">Готовые фразы, которые выскакивают сами, пока ты думаешь о смысле. Меньше пауз, живее речь.</p>
   <div class="panel bl-go mc"><div><b>${due||nw?'Тренировка на сегодня':'На сегодня всё готово'}</b><span class="small muted">${due||nw?`${[nw?plural(nw,'новая','новые','новых'):'',due?Math.min(10,due)+' на повтор':'','минута речи'].filter(Boolean).join(', ')}, около ${min} мин`:'Закрепи: ещё раз быстро и минута речи'}</span></div><button class="btn pri big" id="blGo" data-primary>${due||nw?'Начать':'Ещё раз'}</button></div>
   <h2 class="tk-q">Что ты хочешь сделать в разговоре?</h2>
   <div class="bl-map">${BLK.jobs.map(g=>{const n=g.b.length,a=g.b.filter(b=>blLevel(b.id)>=2).length,s=g.b.filter(b=>blLevel(b.id)===1).length;
     return `<button class="bl-j j-${g.id}" data-blj="${g.id}">${blIcon(g.id)}<b>${esc(g.t)}</b><span class="small muted" lang="en">${esc(g.b[0].t)}</span><span class="bar" aria-hidden="true"><i class="m" style="width:${a/n*100}%"></i><i class="l" style="width:${s/n*100}%"></i></span><span class="xs muted">${a+s?`${a+s} из ${n}`:n+' фраз'}</span></button>`;}).join('')}</div>
   <p class="small muted bl-leg">${mine?`Уже твои: ${mine} из ${all}. `:''}Фраза становится твоей, когда ты сам вставил её в свободную речь в три разных дня.</p>`;
  $('#blGo',app).addEventListener('click',()=>{blStart();vBlocks(app);window.scrollTo(0,0);});
  $$('[data-blj]',app).forEach(b=>b.addEventListener('click',()=>{BLV=b.dataset.blj;vBlocks(app);window.scrollTo(0,0);}));
}
function blJobView(app){const g=blJob(BLV),fr=blFresh(BL_NEW,g.id),seen=g.b.filter(b=>blS(b.id));
  app.innerHTML=`<button class="btn ghost" id="blBk">← Все задачи</button><div class="bl-jh j-${g.id}">${blIcon(g.id)}<h1>${esc(g.t)}</h1></div>
   <div class="row" style="margin:14px 0">${fr.length?`<button class="btn pri" id="blL" data-primary>Выучить ${plural(fr.length,'фразу','фразы','фраз')}</button>`:''}${seen.length?`<button class="btn" id="blR">Повторить ${seen.length}</button>`:''}</div>
   <div class="panel bl-ls j-${g.id}">${g.b.map(b=>{const l=blLevel(b.id),s=blS(b.id);return `<details class="bl-it"><summary><span class="bl-lv l${l}" title="${BL_LV[l]}"></span><span class="bl-tx"><b lang="en">${esc(b.t)}${b.p.endsWith('…')?' …':''}</b><span class="small muted">${esc(b.ru)}</span></span>${spkBtn(b.t)}</summary>
     <div class="bl-in"><div lang="en">${blMark(b.e[0],b)}</div><div class="small muted">${esc(b.e[1])}</div><div class="small">${esc(b.n)}</div><div class="xs muted">${b.r?'Разговорная':'Нейтральная'}, ${BL_LV[l]}${s&&s.t&&s.t<1e9?`, лучшая реакция ${blSec(s.t)}`:''}</div></div></details>`;}).join('')}</div>`;
  $('#blBk',app).addEventListener('click',()=>{BLV=null;vBlocks(app);window.scrollTo(0,0);});
  const go=o=>{blStart(o);vBlocks(app);window.scrollTo(0,0);};
  const l=$('#blL',app);if(l)l.addEventListener('click',()=>go({job:g.id,only:1}));
  const r=$('#blR',app);if(r)r.addEventListener('click',()=>go({ids:seen.map(b=>b.id)}));
}
const blSec=ms=>ms<1000?'меньше секунды':(Math.round(ms/100)/10).toFixed(1).replace('.',',')+' с';

/* ----- a training ----- */
function blStart(o={}){const nw=o.ids?[]:blFresh(o.job?BL_NEW:blNewLeft(),o.job);
  let rev=o.ids?shuffle(o.ids.slice()):o.only?[]:blDue().slice(0,10);
  if(!rev.length&&!nw.length)rev=shuffle(Object.keys(P.m.bl||{}).filter(id=>BLB[id])).sort((a,b)=>blS(a).x-blS(b).x).slice(0,6);
  const q=shuffle(rev).map(id=>({k:'fast',id}));for(const id of nw)q.push({k:'hear',id},{k:'own',id});for(const id of shuffle(nw))q.push({k:'fast',id});
  const pool=[...new Set([...nw,...rev,...Object.keys(P.m.bl||{}).filter(id=>BLB[id])])];if(pool.length>=3)q.push({k:'min',pool});
  BLX={q,i:0,st:'',re:{},log:[],nw:nw.length,used:[],plan:o.plan||null,fin:!q.length};return BLX;}
function blStop(){const x=BLX;if(!x)return;clearInterval(x.iv);x.iv=0;try{D.on&&D.api.stop();}catch(e){}}
function blNext(box){blStop();stopSpeech();const x=BLX;x.i++;x.st='';x.txt='';if(x.i>=x.q.length){x.fin=true;P.m.bld=today();if(x.plan)planDone(x.plan.pi);touchMeta();}blRender(box);window.scrollTo({top:0});}
function blRender(box){const x=BLX;if(!x||!box)return;if(x.fin)return blEnd(box);
  const s=x.q[x.i],b=BLB[s.id];
  box.innerHTML=`<div class="bl-top">${x.plan?'':`<button class="fx-x" type="button" id="blX" aria-label="Закончить тренировку" title="Закончить">${icn('x')}</button>`}<div class="bar"><i class="m" style="width:${x.i/x.q.length*100}%"></i></div><button class="chip ck ${blQuiet()?'on':''}" id="blQ" aria-pressed="${blQuiet()}">Тихо</button></div><div class="panel bl-c ${b?'j-'+b.j:''}" id="blC"></div>`;
  const X=$('#blX',box);if(X)X.addEventListener('click',()=>{blStop();stopSpeech();BLX=null;vBlocks($('#app'));window.scrollTo(0,0);});
  $('#blQ',box).addEventListener('click',()=>{{const q=!blQuiet();P.m.blq=q;if(!q)quietSet(false);}touchMeta();blStop();stopSpeech();if(x.st==='say')x.st='';blRender(box);toast(blQuiet()?'Тихий режим: отвечай про себя, без микрофона и звука':'Звук и микрофон включены');});
  ({hear:blHear,own:blOwn,fast:blFast,min:blMin}[s.k])($('#blC',box),s,b,box);}
const blTag=b=>`<div class="bl-tag">${blIcon(b.j)}<span>${esc(blJob(b.j).t)}</span></div>`;

/* 1. hear it three times (slow, normal, normal) and repeat in the pauses */
function blHear(c,s,b,box){const x=BLX;
  c.innerHTML=`${blTag(b)}<div class="bl-big">${blRhythm(b)}</div><p class="bl-ru">${esc(b.ru)}</p><p class="small bl-note">${esc(b.n)}</p>
   <div class="bl-ex"><div class="full"><span lang="en">${blMark(b.e[0],b)}</span>${spkBtn(b.e[0])}</div><div class="small muted">${esc(b.e[1])}</div></div>
   <div class="bl-echo" role="status"><i></i><i></i><i></i><span id="blE">${blQuiet()?'Проговори про себя слитно, как одно слово':'Послушай и повтори в паузах слитно, как одно слово'}</span></div>
   <div class="act">${blQuiet()?'':`<button class="btn" id="blP">${IC.spk}Ещё раз</button>`}<button class="btn pri" id="blN" data-primary>Дальше</button></div>`;
  const run=async()=>{const g=x.run=(x.run||0)+1,ok=()=>BLX===x&&x.run===g&&x.q[x.i]===s&&c.isConnected&&document.visibilityState!=='hidden';
    const d=$$('.bl-echo i',c),t=$('#blE',c);d.forEach(i=>i.className='');
    for(let k=0;k<3&&ok();k++){d[k].className='on';t.textContent=k?'Слушай':'Слушай, медленно';await (k?say(b.t):saySlow(b.t));if(!ok())return;t.textContent='Теперь ты';c.classList.add('turn');await sleep(1100+b.t.length*45);c.classList.remove('turn');d[k].className='ok';}
    if(ok())t.textContent='Готово. Можно ещё раз или дальше';};
  const p=$('#blP',c);if(p){p.addEventListener('click',run);run();}
  $('#blN',c).addEventListener('click',()=>{x.run=0;blNext(box);});}

/* 2. the first own sentence, the phrase is in sight */
function blOwn(c,s,b,box){const x=BLX,done=x.st==='res';
  c.innerHTML=`${blTag(b)}<div class="bl-sit"><span class="small muted">Ситуация</span><p>${esc(b.s[0][0])}</p></div><div class="bl-big sm">${blRhythm(b)}</div>${done?blSample(b,0):`<p class="small muted">Ответь ${blQuiet()?'про себя':'вслух'} своими словами, начни с этой фразы.</p>${blMicHTML(x)}`}
   <div class="act"><button class="btn pri" id="blN" data-primary>${done?'Дальше':blQuiet()?'Ответил':'Сказал'}</button></div>`;
  if(!done)blMicBind(c,[b]);
  $('#blN',c).addEventListener('click',()=>{if(!done){blStop();x.st='res';if(!blS(b.id)){blSave(b.id,{x:0,d:today()+1,s:0});const n=P.m.bln;P.m.bln=[today(),(n&&n[0]===today()?n[1]:0)+1];touchMeta();}blRender(box);if(!blQuiet()&&sayAns())say(b.s[0][1]);}else blNext(box);});}
const blSample=(b,i)=>`<div class="bl-ex"><div class="small muted">Можно так:</div><div class="full"><span lang="en">${blMark(b.s[i][1],b)}</span>${spkBtn(b.s[i][1])}</div></div>`;

/* 3. only the situation: start to speak within 3 seconds */
function blFast(c,s,b,box){const x=BLX;
  if(s.si==null){const l=blS(b.id);s.si=l?((l.s||0)+1)%3:1;}const i=s.si;
  if(x.st==='res'){const r=s.r;
    c.innerHTML=`${blTag(b)}<div class="bl-sit"><p>${esc(b.s[i][0])}</p></div>
     ${r.g==null?'':r.g===2?`<div class="res ok" role="status">${IC.ok}Сразу! ${r.ms<1000?'Меньше секунды':'Начал через '+blSec(r.ms)}</div>`:r.g===1?`<div class="res mid" role="status">${IC.mid}Вспомнил, но думал ${blSec(r.ms)}. В следующий раз быстрее</div>`:`<div class="res shown" role="status">Вот эта фраза. Через несколько заданий спросим снова</div>`}
     <div class="bl-big sm">${blRhythm(b)}</div>${blSample(b,i)}${r.txt&&r.g!==2?`<p class="small muted">Телефон услышал: <span lang="en">${esc(r.txt)}</span></p>`:''}
     <div class="act">${r.g==null?`<button class="btn pri" id="blY" data-primary>Да, сказал её</button><button class="btn" id="blNo">Сказал другое</button>`:`<button class="btn pri" id="blN" data-primary>Дальше</button>`}</div>`;
    const set=g=>{r.g=g;blDoneFast(s,b,r);blRender(box);};
    if(r.g==null){$('#blY',c).addEventListener('click',()=>set(r.ms<=BL_MS?2:1));$('#blNo',c).addEventListener('click',()=>set(0));}
    else $('#blN',c).addEventListener('click',()=>blNext(box));
    return;}
  if(x.st==='say'){
    c.innerHTML=`${blTag(b)}<div class="bl-sit"><p>${esc(b.s[i][0])}</p></div>${blMic()?blMicHTML(x):'<p class="bl-say">Скажи весь ответ вслух</p>'}<div class="act"><button class="btn pri" id="blN" data-primary>Готово</button></div>`;
    const fin=()=>{const t=x.txt=($('#blT',c)||{}).value||x.txt||'';blStop(); /* the timer copies the text only 4 times a second */const hit=t&&blHit(t,b);s.r={ms:s.ms,txt:t,g:hit?(s.ms<=BL_MS?2:1):null};x.st='res';if(hit)blDoneFast(s,b,s.r);blRender(box);if(!blQuiet()&&sayAns())say(b.s[i][1]);};
    blMicBind(c,[b],true);$('#blN',c).addEventListener('click',fin);return;}
  const read=Math.min(5000,700+b.s[i][0].length*45);s.t0=Date.now()+read;
  c.innerHTML=`${blTag(b)}<div class="bl-sit big"><p>${esc(b.s[i][0])}</p></div><div class="bl-tm" aria-hidden="true"><i style="animation-delay:${read}ms"></i></div><p class="small muted bl-hint">Прочитай. Когда полоска побежит, у тебя 3 секунды, чтобы начать ответ.</p>
   <div class="act bl-act"><button class="btn pri" id="blS" data-primary>${blQuiet()?'Вспомнил':blMic()?IC.mic+'Говорю':'Говорю'}</button><button class="btn ghost" id="blF">Не знаю</button></div>`;
  $('#blS',c).addEventListener('click',()=>{s.ms=Math.max(0,Date.now()-s.t0);if(blQuiet()){s.r={ms:s.ms,txt:'',g:null};x.st='res';}else{x.txt='';x.st='say';}blRender(box);});
  $('#blF',c).addEventListener('click',()=>{s.r={ms:null,txt:'',g:0};x.st='res';blDoneFast(s,b,s.r);blRender(box);if(!blQuiet()&&sayAns())say(b.s[i][1]);});}
function blDoneFast(s,b,r){const x=BLX;blGrade(b.id,r.g,r.ms);blSave(b.id,{s:s.si});x.log.push({id:b.id,g:r.g,ms:r.ms});
  if(r.g===0&&!x.re[b.id]){x.re[b.id]=1;const last=x.q[x.q.length-1].k==='min'?x.q.length-1:x.q.length;x.q.splice(Math.min(x.i+4,last),0,{k:'fast',id:b.id});}}

/* the microphone: text of the recogniser, live ticks; without dictation the learner marks it himself */
function blMicHTML(x){return blMic()?`<div class="bl-mic"><button class="ico mic" id="blM" aria-label="Микрофон" title="Микрофон">${IC.mic}</button><textarea class="sit-in" id="blT" rows="2" placeholder="Говори, текст появится здесь" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Что услышал телефон">${esc(x.txt||'')}</textarea></div>`:'';}
function blMicBind(c,list,auto,onHit){const x=BLX,m=$('#blM',c),t=$('#blT',c);if(!m||!t)return;
  m.addEventListener('click',()=>micClick(m,t));if(auto)micClick(m,t);
  clearInterval(x.iv);x.iv=setInterval(()=>{if(!c.isConnected||BLX!==x){clearInterval(x.iv);return;}x.txt=t.value;const h=list.filter(b=>blHit(t.value,b));t.classList.toggle('hit',h.length>0);if(onHit)onHit(h);},250);}

/* 4. a minute of free speech with three blocks */
function blPickMin(pool){const day=today(),P3=pool.filter(id=>BLB[id].j==='pat'),O=pool.filter(id=>BLB[id].j!=='pat');const pat=P3.length>=3&&(O.length<3||day%3===0);
  const rank=id=>(blMine(id)?100:0)+((blS(id)||{}).u||[]).length*10+Math.random()*5;const L=(pat?P3:O.length?O:P3).slice().sort((a,b)=>rank(a)-rank(b)),out=[];
  for(const id of L)if(out.length<3&&(pat||!out.some(o=>BLB[o].j===BLB[id].j)))out.push(id);for(const id of L)if(out.length<3&&!out.includes(id))out.push(id);
  const T=BLK.topics.filter(t=>!!t.p===pat);return{bl:out,top:T[(P.m.blm||0)%T.length]};}
function blMin(c,s,_,box){const x=BLX;if(!s.m){s.m=blPickMin(s.pool);s.hit={};s.left=60;}const m=s.m,run=x.st==='run';
  const chips=()=>m.bl.map(id=>`<button class="bl-chip j-${BLB[id].j}${s.hit[id]?' on':''}" data-blc="${id}" aria-pressed="${!!s.hit[id]}"><i aria-hidden="true">${s.hit[id]?IC.ok:''}</i><span lang="en">${esc(BLB[id].t)}</span></button>`).join('');
  c.innerHTML=`<div class="bl-tag"><span>Минута речи</span></div><div class="bl-sit big"><p lang="en">${esc(m.top.en)} ${spkBtn(m.top.en)}</p><span class="small muted">${esc(m.top.ru)}</span></div>
   <p class="small muted">Говори минуту и вставь эти три блока. Ошибки сейчас не важны, важно не останавливаться.</p><div class="bl-chs" id="blChs">${chips()}</div>
   ${run?`<div class="bl-clock" role="timer" id="blK">${s.left}</div>${blMicHTML(x)}`:''}
   <div class="act"><button class="btn pri" id="blN" data-primary>${run?'Закончить':blMic()?IC.mic+'Начать':'Начать'}</button>${run?'':'<button class="btn ghost" id="blSk">Пропустить</button>'}</div>${run?`<p class="small muted">${blMic()?'Не расслышал? Отметь блок сам.':'Вставил блок? Нажми на него.'}</p>`:''}`;
  const bindC=()=>$$('[data-blc]',c).forEach(b=>b.addEventListener('click',()=>{if(x.st!=='run')return;const id=b.dataset.blc;s.hit[id]=!s.hit[id];$('#blChs',c).innerHTML=chips();bindC();}));bindC();
  const fin=()=>{clearInterval(s.iv);for(const id of m.bl)if(s.hit[id]){blUse(id);x.used.push(id);}P.m.blm=(P.m.blm||0)+1;logDay('q');blNext(box);};
  const sk=$('#blSk',c);if(sk)sk.addEventListener('click',()=>blNext(box));
  $('#blN',c).addEventListener('click',()=>{if(run)return fin();stopSpeech();x.st='run';x.txt='';blRender(box);});
  if(run){const L=m.bl.map(id=>BLB[id]);blMicBind(c,L,true,h=>{let ch=0;for(const b of h)if(!s.hit[b.id]){s.hit[b.id]=true;ch=1;}if(ch){$('#blChs',c).innerHTML=chips();bindC();}});
    const end=Date.now()+s.left*1000;clearInterval(s.iv);s.iv=setInterval(()=>{const k=$('#blK',c);if(!k||!k.isConnected||BLX!==x){clearInterval(s.iv);return;}s.left=Math.max(0,Math.round((end-Date.now())/1000));k.textContent=s.left;if(s.left<=0)fin();},250);}}

function blEnd(box){const x=BLX,L=x.log.filter(l=>l.g),f=L.filter(l=>l.g===2),av=f.length?f.reduce((a,l)=>a+l.ms,0)/f.length:0,miss=[...new Set(x.log.filter(l=>l.g===0).map(l=>l.id))];
  const nd=Object.values(P.m.bl||{}).filter(s=>s.d===today()+1).length;
  box.innerHTML=`<div class="panel bl-fin" role="status"><h2>${x.used.length===3?'Все три блока прозвучали!':f.length&&!miss.length?'Быстро и чисто!':'Тренировка готова'}</h2>
   <div class="bl-st">${[[x.nw,plural(x.nw,'новая фраза','новые фразы','новых фраз').replace(/^\d+\s/,'')],[`${f.length} из ${x.log.length}`,'ответ за 3 секунды'],f.length?[av<1000?'< 1 с':blSec(av),'средняя реакция']:null,[`${x.used.length} из 3`,'блоков в речи']].filter(a=>a&&(a[0]!==0)).map(([n,t])=>`<div><b>${n}</b><span class="small muted">${t}</span></div>`).join('')}</div>
   ${miss.length?`<p class="small">Ещё не выскакивают: ${miss.map(id=>`<b lang="en">${esc(BLB[id].t)}</b>`).join(', ')}.</p>`:''}<p class="small muted">${nd?`Завтра вернутся ${plural(nd,'фраза','фразы','фраз')} в новых ситуациях.`:''} Попробуй сегодня вставить одну фразу в настоящий разговор.</p>
   <div class="row">${x.plan?planNextBtn():'<button class="btn pri" id="blHm" data-primary>К карте</button><a class="btn" href="#talk">Поговорить с Claude</a>'}</div></div>`;
  if(x.plan)bindPlanNext(box);else $('#blHm',box).addEventListener('click',()=>{BLX=null;BLV=null;vBlocks($('#app'));window.scrollTo(0,0);});}
