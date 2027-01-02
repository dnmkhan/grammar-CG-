/* ================= «Аудио»: listen and repeat · dictation · say it in English =================
   The same three screens as every step of a topic: the start card with the choice of the work, one phrase at a time in the frame of a card, the result with the next step.
   SH = {uid, mode, run, list, i, playing …}; end() = what comes after it in the plan. us.li = the day when the step was done. */
function listenItems(u){const out=[];for(const p of u.p){for(const [en,ru] of p.e)out.push({en,ru});for(const r of p.x.slice(1))for(const [en,ru] of r)if(ru&&/[a-z]/i.test(en))out.push({en,ru});}for(const [,r,why] of u.m)out.push({en:r,ru:'Правильно: '+why});return out;}
function dictItems(u){const seen=new Set();return u.p.flatMap(p=>p.e).map(([en,ru])=>({en:plain(en).replace(/\s*\([^)]*\)\s*$/,'').trim(),ru})).filter(x=>{const w=x.en.split(/\s+/).length;if(w<3||w>16||/\/|…|___|→|=|\[|[А-Яа-яЁё]|\((?:not|AmE|BrE)\b/.test(x.en)||seen.has(x.en))return false;seen.add(x.en);return true;});}
let slowN=0,slowR=1;async function saySlow(t){if(!slowN++)slowR=P.m.rate;P.m.rate=0.72;try{await say(t);}finally{if(!--slowN)P.m.rate=slowR;}}
const SHN=10;
const shNew=(u,end)=>({uid:u.id,all:listenItems(u),seen:new Set(),list:[],i:0,playing:false,rep:P.m.shRep||1,pause:P.m.shPause||1,mode:P.m.lsMode||'shadow',run:0,end:end||null,dl:null,di:0,dok:0,dn:0,dres:null,oi:0,ook:0,on:0,oshow:false});
/* a set of ten phrases from all parts of the topic; the next set takes those that have not been played yet */
function shPick(s,all){const k=s.mode+':',sn=x=>s.seen.has(k+x.en);let L=all.filter(x=>!sn(x));if(L.length<Math.min(4,all.length)){all.forEach(x=>s.seen.delete(k+x.en));L=all;}const n=Math.min(SHN,L.length),o=[];for(let i=0;i<n;i++)o.push(L[Math.floor(i*L.length/n)]);o.forEach(x=>s.seen.add(k+x.en));return o;}
const LMODE={shadow:['Повторяй','Слушай фразу и повторяй вслух в паузе, с той же интонацией. Станет легко — убери текст в настройках.'],dict:['Диктант','Слушай фразу и записывай её. Так начинаешь слышать маленькие слова, которые легко пропустить: have, been, the, to.'],oral:['Переводи вслух','Видишь фразу по-русски, говоришь её по-английски, потом сверяешь с диктором. Это ближе всего к живому разговору.']};
function tabListen(u,tab,end){if(!SH||SH.uid!==u.id||end)SH=shNew(u,end);const s=SH;
  if(!speechOK()){tab.innerHTML='<div class="box">В этом браузере недоступна озвучка. Попробуй открыть страницу в Chrome или Safari.</div>';return;}
  if(s.run)return s.mode==='dict'?dictRender(u,tab):s.mode==='oral'?oralRender(u,tab):shRender(u,tab);
  const n=Math.min(SHN,(s.mode==='shadow'?s.all:s.mode==='dict'?dictItems(u):oralItems(u)).length);tab.dataset.pr='';
  tab.innerHTML=stgCard('audio','Аудио',`${plural(n,'фраза','фразы','фраз')}, около ${plural(Math.max(2,Math.round(n*.3)),'минуты','минут','минут')}`,LMODE[s.mode][1],'Начать',more('Все фразы темы',s.all.length,`<div class="exs">${s.all.map(x=>exRow(x.en,x.ru)).join('')}</div>`),
    `<div class="seg lmode" role="group" aria-label="Режим">${Object.entries(LMODE).map(([k,[l]])=>`<button class="chip ${s.mode===k?'on':''}" type="button" data-lm="${k}" aria-pressed="${s.mode===k}">${l}</button>`).join('')}</div>`);
  blocksBind(tab);$$('[data-lm]',tab).forEach(b=>b.addEventListener('click',()=>{stopAll();s.mode=b.dataset.lm;P.m.lsMode=s.mode;touchMeta();tabListen(u,tab);}));
  $('#stGo',tab).addEventListener('click',()=>{s.run=1;if(s.mode==='shadow'){s.list=shPick(s,s.all);s.i=0;shRender(u,tab);shRun(u,tab);}else tabListen(u,tab);});}
/* one phrase on the screen: the voice, a pause for the learner, the next phrase */
function shRender(u,tab){const s=SH,it=s.list[s.i];tab.dataset.pr='h';
  tab.innerHTML=`<div class="sess"><div class="prog">${FXX}<span>${s.i+1} / ${s.list.length}</span><div class="bar"><i class="m" style="width:${s.i/s.list.length*100}%"></i></div></div>
   <div class="fc ap-card sh1 ${P.m.shHideRu?'noru':''} ${P.m.shHideEn?'noen':''}"><div class="ty"><span>${LMODE.shadow[0]} за диктором</span></div>
    <div class="fr she" lang="en">${md(it.en)}</div><div class="ruh rt">${nbs(esc(it.ru))}</div><div class="ap-ph" id="shPh" role="status" aria-live="polite">${s.playing?'Слушай':'Пауза'}</div>
    <div class="sh-c"><div class="sh-b"><button class="ico" id="shPrev" type="button" aria-label="Предыдущая фраза">${IC.prev}</button><button class="ico on ap-big" id="shPlay" type="button" data-primary aria-label="${s.playing?'Пауза':'Играть'}">${s.playing?IC.pause:IC.play}</button><button class="ico" id="shNext" type="button" aria-label="Следующая фраза">${IC.next}</button></div>
    <div class="sh-o"><button class="chip ck ${(P.m.rate||1)<=0.8?'on':''}" id="shSlow" type="button" aria-pressed="${(P.m.rate||1)<=0.8}">медленно</button>${shRecHTML(s)}<button class="chip sh-g" id="shCfg" type="button" aria-label="Настройки" title="Настройки">${icn('prefs')}</button></div></div></div></div>`;
  $('#shPlay',tab).addEventListener('click',()=>{if(s.playing){s.playing=false;stopSpeech();apWake(false);shRender(u,tab);}else shRun(u,tab);});
  const step=d=>{const i=s.i+d;if(i<0)return;if(i>=s.list.length)return shEnd(u,tab);s.i=i;stopSpeech();if(!s.playing)shRender(u,tab);};
  $('#shPrev',tab).addEventListener('click',()=>step(-1));$('#shNext',tab).addEventListener('click',()=>step(1));
  $('#shSlow',tab).addEventListener('click',()=>{P.m.rate=(P.m.rate||1)<=0.8?1:0.75;touchMeta();shRender(u,tab);});
  $('.she',tab).addEventListener('click',e=>{if(P.m.shHideEn)e.currentTarget.classList.toggle('peek');});
  $('#shCfg',tab).addEventListener('click',()=>{if(s.playing){s.playing=false;stopSpeech();}const seg=(k,v,L)=>`<div class="seg">${L.map(([x,l])=>`<button class="chip ${v===x?'on':''}" type="button" data-${k}="${x}">${l}</button>`).join('')}</div>`;
    const dr=()=>{modal(`<h3 style="margin-top:0">Как слушать</h3><div class="field"><label>Сколько раз звучит фраза</label>${seg('rep',s.rep,[[1,'один'],[2,'два']])}</div><div class="field"><label>Пауза для повтора</label>${seg('pz',s.pause,[[0.7,'короткая'],[1,'обычная'],[1.6,'длинная']])}</div><label class="tgl">Показывать текст<input type="checkbox" id="shEn" ${P.m.shHideEn?'':'checked'}></label><label class="tgl">Показывать перевод<input type="checkbox" id="shRu" ${P.m.shHideRu?'':'checked'}></label><div class="row" style="justify-content:flex-end"><button class="btn pri" id="shOk">Готово</button></div>`);
      $$('[data-rep]').forEach(b=>b.addEventListener('click',()=>{s.rep=+b.dataset.rep;P.m.shRep=s.rep;touchMeta();dr();}));$$('[data-pz]').forEach(b=>b.addEventListener('click',()=>{s.pause=+b.dataset.pz;P.m.shPause=s.pause;touchMeta();dr();}));
      $('#shEn').addEventListener('change',e=>{P.m.shHideEn=!e.target.checked;touchMeta();});$('#shRu').addEventListener('change',e=>{P.m.shHideRu=!e.target.checked;touchMeta();});$('#shOk').addEventListener('click',()=>{closeModal();shRender(u,tab);});};dr();});
  shRecBind(u,tab);srFocus(tab,'.fr');}
async function shRun(u,tab){
  const s=SH,run=s.rn=(s.rn||0)+1,live=()=>s.playing&&s.rn===run&&SH===s,ph=t=>{const e=$('#shPh',tab);if(e)e.textContent=t;};s.playing=true;apWake(true);
  while(live()&&s.i<s.list.length){shRender(u,tab);const it=s.list[s.i],idx=s.i;
    for(let r=0;r<s.rep&&live()&&s.i===idx;r++){ph('Слушай');const d=await say(it.en);if(!live()||s.i!==idx)break;ph('Повтори вслух');const words=plain(it.en).split(/\s+/).length,base=(typeof d==='number'&&d>1)?d*1.1/(P.m.rate||1):words*480/(P.m.rate||1);const w=Math.max(1300,base)*s.pause,t0=Date.now();while(Date.now()-t0<w&&live()&&s.i===idx)await sleep(100);}
    if(!live())break;if(s.i===idx)s.i++;}
  if(SH===s&&s.rn===run&&s.playing){apWake(false);if(s.i>=s.list.length)shEnd(u,tab);}}
/* the result of the step; a topic goes on, the plan takes its next step */
function shDone(u){const us=P.us[u.id]||(P.us[u.id]={});us.li=today();touchUnit(u.id);}
function shFin(u,tab,o,again,at){const s=SH,k=stgAfter(u,'listen');s.playing=false;s.run=0;stopSpeech();shDone(u);tab.dataset.pr='';
  tab.innerHTML=`<div class="sess">${finHTML(Object.assign({a:`<button class="btn pri big" id="shNextSt" type="button" data-primary>${s.end?'Дальше по плану':stgLabel(u,stgAfter(u,'listen'))}</button><button class="btn" id="shAgain" type="button">${again}</button><button class="lnk" id="shMode" type="button">Другое упражнение</button>`},o))}</div>`;stgSync(u);
  $('#shNextSt',tab).addEventListener('click',()=>{const e=s.end;SH=null;if(e)e();else stgGo(u,k);});$('#shAgain',tab).addEventListener('click',()=>{at();s.run=1;if(s.mode==='shadow'){shRender(u,tab);shRun(u,tab);}else tabListen(u,tab);});
  $('#shMode',tab).addEventListener('click',()=>{at();tabListen(u,tab);});srFocus(tab,'h2');}
function shEnd(u,tab){const s=SH;shFin(u,tab,{p:null,t:'Готово!',l:`Ты повторил вслух ${plural(s.list.length,'фразу','фразы','фраз')}.`},'Ещё десять фраз',()=>{s.list=shPick(s,s.all);s.i=0;});}
function dictRender(u,body){
  const s=SH;if(!s.dl)s.dl=shuffle(shPick(s,dictItems(u)));
  body.dataset.pr='d';
  if(!s.dl.length){body.innerHTML='<div class="box">Для диктанта в этой теме нет подходящих фраз.</div>';return;}
  if(s.di>=s.dl.length){const pct=s.dn?Math.round(s.dok/s.dn*100):0;return shFin(u,body,{p:pct,t:finT(pct),l:`Без ошибок записано ${s.dok} из ${s.dn}.`},'Ещё раз',()=>{s.dl=null;s.di=0;s.dok=0;s.dn=0;s.dres=null;});}
  const it=s.dl[s.di],r=s.dres;
  body.innerHTML=`<div class="sess"><div class="prog">${FXX}<span>${s.di+1} / ${s.dl.length}</span><div class="bar"><i class="m" style="width:${s.di/s.dl.length*100}%"></i></div><span>${s.dok} ✓</span></div><div class="fc ${r?'flipped':''}">
   <div class="ty"><span>Запиши, что слышишь</span></div>
   ${r?`<div class="fr" lang="en">${esc(it.en)}${spkBtn(it.en)}</div><div class="ruh">${nbs(esc(it.ru))}</div><div class="res ${r.ok?'ok':r.mid?'mid':'bad'}">${r.ok?IC.ok+'Без ошибок!':r.mid?IC.mid+'Почти — '+plural(r.err,'ошибка','ошибки','ошибок'):r.given?IC.x+plural(r.err,'ошибка','ошибки','ошибок'):'Правильный текст'}</div>${!r.ok&&r.given?`<div class="diff"><span class="muted small">Твоя запись → правильно:</span><br>${diffHTML(r.given,it.en)}</div>`:''}<div class="act"><button class="btn pri big" id="dNext" data-primary>Дальше <kbd>Enter</kbd></button></div>`
   :`<div class="dctl"><button class="btn" id="dPlay" type="button">${IC.spk} Слушать</button><button class="chip" id="dSlow" type="button">медленно</button><button class="chip" id="dHint" type="button" ${s.dhint?'hidden':''}>перевод</button></div><div class="ruh" id="dRu" ${s.dhint?'':'hidden'}>${nbs(esc(it.ru))}</div><textarea id="dIn" class="pin" rows="2" placeholder="Напиши, что услышал…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done"></textarea><div class="act"><button class="btn pri big" id="dChk" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="dShow">Не знаю</button></div>`}
  </div></div>`;if(r)sheetWrap(body,null,r);
  if(!r){$('#dPlay',body).addEventListener('click',()=>say(it.en));$('#dSlow',body).addEventListener('click',()=>saySlow(it.en));$('#dHint',body).addEventListener('click',e=>{s.dhint=1;$('#dRu',body).hidden=false;e.currentTarget.hidden=true;});}
  const inp=$('#dIn',body);
  const sub=()=>{const v=inp.value;const a=normBase(v).split(' ').filter(Boolean),b=normBase(it.en).split(' ').filter(Boolean);const err=v.trim()?lev(a,b):b.length;const ok=v.trim()&&err===0;s.dn++;if(ok)s.dok++;s.dres={ok,given:v,err,mid:!ok&&err<=1&&v.trim()};renderDictAfter();};
  const renderDictAfter=()=>{dictRender(u,body);if(sayAns()&&!s.dres.ok)setTimeout(()=>say(it.en),150);scrollIntoComfort($('[data-primary]',body));};
  if(inp){focusInput(inp);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sub();}});$('#dChk',body).addEventListener('click',sub);$('#dShow',body).addEventListener('click',()=>{s.dn++;s.dres={ok:false,given:'',err:0};renderDictAfter();});
    if(s.dAuto!==s.di){s.dAuto=s.di;setTimeout(()=>say(it.en),250);}}
  const nx=$('#dNext',body);if(nx)nx.addEventListener('click',()=>{s.di++;s.dres=null;s.dhint=0;dictRender(u,body);scrollIntoComfort($('.fc',body),'top');});
}
const oralItems=u=>listenItems(u).filter(x=>x.ru&&!/^Правильно:/.test(x.ru));
function oralRender(u,body){
  const s=SH;if(!s.ol)s.ol=shuffle(shPick(s,oralItems(u)));
  body.dataset.pr='o';
  if(!s.ol.length){body.innerHTML='<div class="box">В этой теме нет фраз для этого режима.</div>';return;}
  if(s.oi>=s.ol.length){const pct=s.on?Math.round(s.ook/s.on*100):0;return shFin(u,body,{p:pct,t:finT(pct),l:`Сказал верно ${s.ook} из ${s.on}.`},'Ещё раз',()=>{s.ol=null;s.oi=0;s.ook=0;s.on=0;s.oshow=false;s.ores=null;});}
  const it=s.ol[s.oi];const r=s.ores;
  body.innerHTML=`<div class="sess"><div class="prog">${FXX}<span>${s.oi+1} / ${s.ol.length}</span><div class="bar"><i class="m" style="width:${s.oi/s.ol.length*100}%"></i></div><span>${s.ook} ✓</span></div><div class="fc ${s.oshow?'flipped':''}">
    <div class="ty"><span>Скажи по-английски вслух</span></div>
    ${s.oshow?`<div class="fr" lang="en">${md(it.en)}${spkBtn(it.en)}</div><div class="ruh">${nbs(esc(it.ru))}</div>`+(r?`<div class="res ${r.ok?'ok':r.err<=2?'mid':'bad'}">${r.ok?IC.ok+'Верно!':r.err<=2?IC.mid+'Почти — '+plural(r.err,'отличие','отличия','отличий'):IC.x+'Есть ошибки'}</div>${r.ok?'':`<div class="diff"><span class="muted small">Ты сказал → правильно:</span><br>${diffHTML(r.given,spkTarget(it.en))}</div>`}<div class="act"><button class="btn pri big" id="oNext" data-primary>Дальше <kbd>Enter</kbd></button>${!r.ok?'<button class="lnk" id="oOv">мой вариант тоже верный</button>':''}</div>`:`<div class="ask"><div class="ask-q">Сказал так же или тоже верно?</div><div class="act"><button class="btn pri" id="oYes" data-primary>Сказал верно</button><button class="btn" id="oNo">Ошибся</button></div></div>`)
    :`<div class="fr fr-ru">${nbs(esc(it.ru))}</div>${D.api?`<textarea id="oIn" class="pin" rows="2" placeholder="Скажи в микрофон или напиши…" autocomplete="off" autocorrect="off" spellcheck="false"></textarea><div class="act"><button class="btn pri big" id="oChk" data-primary>Проверить <kbd>Enter</kbd></button><button class="ico mic" id="oMic" aria-label="Сказать">${IC.mic}</button><button class="btn ghost" id="oShow">Не знаю</button></div>`:`<div class="qhint">Скажи фразу целиком, вслух, а не в уме. Потом сверишься с диктором.</div><div class="act"><button class="btn pri big" id="oShow" data-primary>Показать и послушать <kbd>Пробел</kbd></button></div>`}`}
  </div></div>`;if(s.oshow)sheetWrap(body,null,r);
  const sh=$('#oShow',body);if(sh)sh.addEventListener('click',()=>{s.oshow=true;s.ores=null;oralRender(u,body);say(it.en);scrollIntoComfort($('[data-primary]',body));});
  const go2=ok=>{s.on++;if(ok)s.ook++;s.oi++;s.oshow=false;s.ores=null;oralRender(u,body);scrollIntoComfort($('.fc',body),'top');};
  const y=$('#oYes',body);if(y){y.addEventListener('click',()=>go2(true));$('#oNo',body).addEventListener('click',()=>go2(false));}
  const inp=$('#oIn',body);
  if(inp){const m=$('#oMic',body);m.addEventListener('click',()=>micClick(m,inp));
    const chk=()=>{const v=inp.value;if(!v.trim()){toast('Скажи фразу в микрофон или напиши её');return;}const err=speakDiff(v,it.en);s.ores={ok:err===0,err,given:v};s.oshow=true;oralRender(u,body);if(sayAns())say(it.en);scrollIntoComfort($('[data-primary]',body));};
    $('#oChk',body).addEventListener('click',chk);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();chk();}});}
  const nx=$('#oNext',body);if(nx)nx.addEventListener('click',()=>go2(!!(s.ores&&(s.ores.ok||s.ores.ov))));
  const ov=$('#oOv',body);if(ov)ov.addEventListener('click',()=>{s.ores.ov=true;go2(true);});
}

