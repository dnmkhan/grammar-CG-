/* ================= listen v2: shadowing · dictation · say it in English ================= */
function listenItems(u){const out=[];for(const p of u.p){for(const [en,ru] of p.e)out.push({en,ru});for(const r of p.x.slice(1))for(const [en,ru] of r)if(ru&&/[a-z]/i.test(en))out.push({en,ru});}for(const [,r,why] of u.m)out.push({en:r,ru:'Правильно: '+why});return out;}
function dictItems(u){const seen=new Set();return u.p.flatMap(p=>p.e).map(([en,ru])=>({en:plain(en).replace(/\s*\([^)]*\)\s*$/,'').trim(),ru})).filter(x=>{const w=x.en.split(/\s+/).length;if(w<3||w>16||/\/|…|___|→|=|\[|[А-Яа-яЁё]|\((?:not|AmE|BrE)\b/.test(x.en)||seen.has(x.en))return false;seen.add(x.en);return true;});}
let slowN=0,slowR=1;async function saySlow(t){if(!slowN++)slowR=P.m.rate;P.m.rate=0.72;try{await say(t);}finally{if(!--slowN)P.m.rate=slowR;}}
function tabListen(u,tab){
  if(!SH||SH.uid!==u.id)SH={uid:u.id,list:listenItems(u),i:0,playing:false,rep:P.m.shRep||1,pause:P.m.shPause||1,mode:P.m.lsMode||'shadow',dl:null,di:0,dok:0,dn:0,dres:null,oi:0,ook:0,on:0,oshow:false};
  const s=SH;
  if(!speechOK()){tab.innerHTML='<div class="box">В этом браузере недоступна озвучка. Попробуй открыть страницу в Chrome или Safari.</div>';return;}
  const modes=[['shadow','Повторяй'],['dict','Диктант'],['oral','Переводи вслух']];
  const intro={shadow:'Слушай фразу и повторяй вслух в паузе. Когда станет легко, убери текст в настройках и повторяй только на слух.',dict:'Слушай фразу и записывай её. Так тренируется восприятие на слух и правописание — особенно мелких слов, которые легко не услышать (have, been, the, to).',oral:'Видишь фразу по-русски — скажи её вслух по-английски, потом сверься с диктором. Самый близкий к живой речи режим.'}[s.mode];
  tab.innerHTML=`<div class="seg lmode" role="group" aria-label="Режим">${modes.map(([k,l])=>`<button class="chip ${s.mode===k?'on':''}" data-lm="${k}">${l}</button>`).join('')}</div><p class="muted small" style="margin:10px 0 12px">${intro}</p><div id="lsBody"></div>`;
  $$('[data-lm]',tab).forEach(b=>b.addEventListener('click',()=>{stopAll();s.playing=false;s.mode=b.dataset.lm;P.m.lsMode=s.mode;touchMeta();tabListen(u,tab);}));
  const body=$('#lsBody',tab);
  if(s.mode==='dict')return dictRender(u,body);
  if(s.mode==='oral')return oralRender(u,body);
  body.innerHTML=`<div class="shbar"><button class="ico on" id="shPlay" aria-label="${s.playing?'Пауза':'Играть'}">${s.playing?IC.pause:IC.play}</button><button class="ico" id="shPrev" aria-label="Назад">${IC.prev}</button><button class="ico" id="shNext" aria-label="Вперёд">${IC.next}</button>
   <button class="chip ck ${(P.m.rate||1)<=0.8?'on':''}" id="shSlow" aria-pressed="${(P.m.rate||1)<=0.8}">медленно</button><button class="ico" id="shCfg" type="button" aria-label="Настройки" title="Настройки" aria-expanded="${!!s.cfg}">${icn('prefs')}</button></div>
   <div class="shcfg" ${s.cfg?'':'hidden'}><span class="small muted">Повтор:</span><div class="seg">${[1,2].map(n=>`<button class="chip ${s.rep===n?'on':''}" data-rep="${n}">${n}×</button>`).join('')}</div>
   <span class="small muted">Пауза:</span><div class="seg">${[[0.7,'короткая'],[1,'обычная'],[1.6,'длинная']].map(([v,l])=>`<button class="chip ${s.pause===v?'on':''}" data-pz="${v}">${l}</button>`).join('')}</div>
   <label class="small shru"><input type="checkbox" id="shEn" ${P.m.shHideEn?'':'checked'}> текст</label><label class="small shru" style="margin-left:8px"><input type="checkbox" id="shRu" ${P.m.shHideRu?'':'checked'}> перевод</label></div>
  ${shRecHTML(s)}
  <div class="sh ${P.m.shHideRu?'noru':''} ${P.m.shHideEn?'noen':''}">${s.list.map((it,i)=>`<div class="shi ${i===s.i?'cur':''}" data-i="${i}"><span class="n">${i+1}</span><span><div class="she">${md(it.en)}</div><div class="rt small">${esc(it.ru)}</div></span>${spkBtn(it.en)}</div>`).join('')}</div>`;
  $('#shCfg',body).addEventListener('click',e=>{s.cfg=!s.cfg;$('.shcfg',body).hidden=!s.cfg;e.currentTarget.setAttribute('aria-expanded',s.cfg);});
  $('#shPlay',body).addEventListener('click',()=>{if(s.playing){s.playing=false;stopSpeech();tabListen(u,tab);}else shRun(u,tab);});
  $('#shPrev',body).addEventListener('click',()=>{s.i=Math.max(0,s.i-1);shMark(tab);if(s.playing){stopSpeech();}});
  $('#shNext',body).addEventListener('click',()=>{s.i=Math.min(s.list.length-1,s.i+1);shMark(tab);if(s.playing){stopSpeech();}});
  $('#shSlow',body).addEventListener('click',()=>{P.m.rate=(P.m.rate||1)<=0.8?1:0.75;touchMeta();tabListen(u,tab);});
  $('#shRu',body).addEventListener('change',e=>{P.m.shHideRu=!e.target.checked;touchMeta();$('.sh',body).classList.toggle('noru',P.m.shHideRu);});
  $$('[data-rep]',body).forEach(b=>b.addEventListener('click',()=>{s.rep=+b.dataset.rep;P.m.shRep=s.rep;touchMeta();tabListen(u,tab);}));
  $$('[data-pz]',body).forEach(b=>b.addEventListener('click',()=>{s.pause=+b.dataset.pz;P.m.shPause=s.pause;touchMeta();tabListen(u,tab);}));
  $('#shEn',body).addEventListener('change',e=>{P.m.shHideEn=!e.target.checked;touchMeta();$('.sh',body).classList.toggle('noen',P.m.shHideEn);$$('.shi.peek',body).forEach(r=>r.classList.remove('peek'));});
  $$('.shi',body).forEach(r=>r.addEventListener('click',e=>{if(e.target.closest('.spk'))return;if(P.m.shHideEn&&+r.dataset.i===s.i)r.classList.toggle('peek');s.i=+r.dataset.i;shMark(tab);}));
  shRecBind(u,tab);
}
function shMark(tab){$$('.shi',tab).forEach(r=>r.classList.toggle('cur',+r.dataset.i===SH.i));{const rb=$('#recBar',tab);if(rb&&REC.st!=='rec'){rb.outerHTML=shRecHTML(SH);shRecBind(UB[SH.uid],tab);}}const cur=$('.shi.cur',tab);if(cur)cur.scrollIntoView({block:'nearest',behavior:'smooth'});}
async function shRun(u,tab){
  const s=SH;const run=s.run=(s.run||0)+1;const live=()=>s.playing&&s.run===run&&SH===s;s.playing=true;apWake(true);const pb=$('#shPlay');if(pb){pb.innerHTML=IC.pause;pb.setAttribute('aria-label','Пауза');}
  while(live()&&s.i<s.list.length){
    shMark(tab);const it=s.list[s.i];const idx=s.i;
    for(let r=0;r<s.rep&&live()&&s.i===idx;r++){const d=await say(it.en);if(!live()||s.i!==idx)break;const words=plain(it.en).split(/\s+/).length;const base=(typeof d==='number'&&d>1)?d*1.1/(P.m.rate||1):words*480/(P.m.rate||1);const w=Math.max(1300,base)*s.pause,t0=Date.now();while(Date.now()-t0<w&&live()&&s.i===idx)await sleep(100);}
    if(!live())break;if(s.i===idx)s.i++;
  }
  if(SH===s&&s.run===run){if(s.i>=s.list.length)s.i=0;s.playing=false;apWake(false);const b=$('#shPlay');if(b){b.innerHTML=IC.play;b.setAttribute('aria-label','Играть');}}
}
function dictRender(u,body){
  const s=SH;if(!s.dl)s.dl=shuffle(dictItems(u));
  body.dataset.pr='d';
  if(!s.dl.length){body.innerHTML='<div class="box">Для диктанта в этом юните нет подходящих фраз.</div>';return;}
  if(s.di>=s.dl.length){const pct=s.dn?Math.round(s.dok/s.dn*100):0;body.innerHTML=`<div class="done panel"><div class="acc ${pct>=90?'ok':pct>=70?'mid':'bad'}">${pct}%</div><p class="muted">Без ошибок записано ${s.dok} из ${s.dn}.</p><div class="row" style="justify-content:center"><button class="btn pri" id="dAgain">Ещё раз</button></div></div>`;$('#dAgain',body).addEventListener('click',()=>{s.dl=null;s.di=0;s.dok=0;s.dn=0;s.dres=null;dictRender(u,body);});return;}
  const it=s.dl[s.di],r=s.dres;
  body.innerHTML=`<div class="sess"><div class="prog"><span>${s.di+1} / ${s.dl.length}</span><div class="bar"><i class="m" style="width:${s.di/s.dl.length*100}%"></i></div><span>${s.dok} ✓</span></div><div class="fc ${r?'flipped':''}">
   <div class="ty"><span>Диктант · запиши, что слышишь</span></div>
   <div class="dctl"><button class="btn" id="dPlay">${IC.spk} Слушать</button><button class="btn ghost" id="dSlow">Медленно</button>${r?'':`<button class="lnk" id="dHint">подсказка: перевод</button>`}</div>
   <div class="ruh" id="dRu" ${r||s.dhint?'':'hidden'}>${esc(it.ru)}</div>
   ${r?`<div class="res ${r.ok?'ok':r.mid?'mid':'bad'}">${r.ok?IC.ok+'Без ошибок!':r.mid?IC.mid+'Почти — '+plural(r.err,'ошибка','ошибки','ошибок'):r.given?IC.x+plural(r.err,'ошибка','ошибки','ошибок'):'Правильный текст'}</div>${!r.ok&&r.given?`<div class="diff"><span class="muted small">Твоя запись → правильно:</span><br>${diffHTML(r.given,it.en)}</div>`:''}<div class="full"><span>${esc(it.en)}</span>${spkBtn(it.en)}</div><div class="act"><button class="btn pri big" id="dNext" data-primary>Дальше <kbd>Enter</kbd></button></div>`
   :`<textarea id="dIn" class="pin" rows="2" placeholder="Напиши, что услышал…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done"></textarea><div class="act"><button class="btn pri big" id="dChk" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="dShow">Не разобрал</button></div>`}
  </div></div>`;
  $('#dPlay',body).addEventListener('click',()=>say(it.en));$('#dSlow',body).addEventListener('click',()=>saySlow(it.en));
  const hb=$('#dHint',body);if(hb)hb.addEventListener('click',()=>{s.dhint=1;$('#dRu',body).hidden=false;hb.remove();});
  const inp=$('#dIn',body);
  const sub=()=>{const v=inp.value;const a=normBase(v).split(' ').filter(Boolean),b=normBase(it.en).split(' ').filter(Boolean);const err=v.trim()?lev(a,b):b.length;const ok=v.trim()&&err===0;s.dn++;if(ok)s.dok++;s.dres={ok,given:v,err,mid:!ok&&err<=1&&v.trim()};renderDictAfter();};
  const renderDictAfter=()=>{dictRender(u,body);if(sayAns()&&!s.dres.ok)setTimeout(()=>say(it.en),150);scrollIntoComfort($('[data-primary]',body));};
  if(inp){focusInput(inp);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sub();}});$('#dChk',body).addEventListener('click',sub);$('#dShow',body).addEventListener('click',()=>{s.dn++;s.dres={ok:false,given:'',err:0};renderDictAfter();});
    if(s.dAuto!==s.di){s.dAuto=s.di;setTimeout(()=>say(it.en),250);}}
  const nx=$('#dNext',body);if(nx)nx.addEventListener('click',()=>{s.di++;s.dres=null;s.dhint=0;dictRender(u,body);scrollIntoComfort($('.fc',body),'top');});
}
function oralRender(u,body){
  const s=SH;if(!s.ol)s.ol=shuffle(listenItems(u).filter(x=>x.ru&&!/^Правильно:/.test(x.ru)));
  body.dataset.pr='o';
  if(!s.ol.length){body.innerHTML='<div class="box">В этом юните нет фраз для этого режима.</div>';return;}
  if(s.oi>=s.ol.length){const pct=s.on?Math.round(s.ook/s.on*100):0;body.innerHTML=`<div class="done panel"><div class="acc ${pct>=90?'ok':pct>=70?'mid':'bad'}">${pct}%</div><p class="muted">Сказал верно ${s.ook} из ${s.on}.</p><div class="row" style="justify-content:center"><button class="btn pri" id="oAgain">Ещё раз</button></div></div>`;$('#oAgain',body).addEventListener('click',()=>{s.ol=null;s.oi=0;s.ook=0;s.on=0;s.oshow=false;s.ores=null;oralRender(u,body);});return;}
  const it=s.ol[s.oi];const r=s.ores;
  body.innerHTML=`<div class="sess"><div class="prog"><span>${s.oi+1} / ${s.ol.length}</span><div class="bar"><i class="m" style="width:${s.oi/s.ol.length*100}%"></i></div><span>${s.ook} ✓</span></div><div class="fc ${s.oshow?'flipped':''}">
    <div class="ty"><span>Скажи по-английски вслух</span></div><div class="fr">${esc(it.ru)}</div>
    ${s.oshow?(r?`<div class="res ${r.ok?'ok':r.err<=2?'mid':'bad'}">${r.ok?IC.ok+'Верно!':r.err<=2?IC.mid+'Почти — '+plural(r.err,'отличие','отличия','отличий'):IC.x+'Есть ошибки'}</div>${r.ok?'':`<div class="diff"><span class="muted small">Ты сказал → правильно:</span><br>${diffHTML(r.given,spkTarget(it.en))}</div>`}`:'')+`<div class="full"><span>${md(it.en)}</span>${spkBtn(it.en)}</div>`+(r?`<div class="act"><button class="btn pri big" id="oNext" data-primary>Дальше <kbd>Enter</kbd></button>${!r.ok?'<button class="lnk" id="oOv">мой вариант тоже верный</button>':''}</div>`:`<div class="ask-q small muted">Сравни со своим вариантом. Сказал так же (или тоже верно)?</div><div class="act"><button class="btn pri" id="oYes" data-primary>Сказал верно</button><button class="btn" id="oNo">Ошибся</button></div>`)
    :`<div class="qhint">Проговори фразу целиком — вслух, а не в уме.${D.api?' Нажми на микрофон — тренажёр распознает речь и проверит.':''}</div>${D.api?`<textarea id="oIn" class="pin" rows="2" placeholder="Здесь появится распознанная фраза (или напиши её)…" autocomplete="off" autocorrect="off" spellcheck="false"></textarea><div class="act"><button class="ico mic big-mic" id="oMic" aria-label="Сказать">${IC.mic}</button><button class="btn pri big" id="oChk" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="oShow">Показать ответ</button></div>`:`<div class="act"><button class="btn pri big" id="oShow" data-primary>Показать и послушать <kbd>Пробел</kbd></button></div>`}`}
  </div></div>`;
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

