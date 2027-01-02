/* ================= «Слышу сокращения» (#hear): what hides in 's, 'd, 'll =================
   Why: in live speech «she's been» and «she's being» differ by one weak sound, and without it Present perfect and Past perfect are not heard at all.
   The phrase only sounds; the learner decides what the short form means, then sees the text and says it aloud. Data: EXTRA.hear (content/hear.txt).
   Nothing goes to FSRS. P.m.hr{phrase key: ts | -ts} = when the last answer was, minus = wrong (the time decides when two devices are joined): missed phrases come first, then new ones. */
let HR=null;
const HEAR=EXTRA.hear||[],hrKey=x=>fnv32(x.s);
function hrPick(n=10){const h=P.m.hr||{},w=x=>h[hrKey(x)]<0?0:hrKey(x) in h?2:1;return shuffle(shuffle(HEAR).sort((a,b)=>w(a)-w(b)).slice(0,n));}
function hrStart(app){HR={q:hrPick(),i:0,ok:0,r:null,miss:[]};hrRender(app);hrSay();}
function hrSay(slow){const x=HR&&HR.q[HR.i];if(x)(slow?saySlow:say)(x.s);}
function vHear(app){if(HR)return hrRender(app);
  const h=P.m.hr||{},ok=HEAR.filter(x=>h[hrKey(x)]>0).length;
  app.innerHTML=`<h1>Слышу сокращения</h1><p class="lead">В живой речи is, has, had и would превращаются в один звук. Послушай фразу и реши, что за ним: she’s — это she is или she has?</p>
   ${speechOK()?`<div class="panel mc hr-c"><p style="margin-top:0">${ok?`На слух узнаёшь <b>${ok}</b> из ${HEAR.length} фраз.`:'Десять фраз, около двух минут. Нужен звук.'}</p><button class="btn pri big" id="hrGo" data-primary>${ok?'Ещё десять фраз':'Начать'}</button></div>`:'<div class="box">В этом браузере недоступна озвучка.</div>'}
   <h2 class="t">Как услышать</h2><div class="panel hr-c"><p style="margin-top:0">Слушай не сам звук, а слово после него:</p><ul class="hr-r"><li><b lang="en">been, got, lost, finished</b>: перед ними has или had</li><li><b lang="en">paid by, spelt with</b>, то есть кто-то сделал это с предметом: перед ними is</li><li><b lang="en">looking, going</b> и другие слова на <span style="white-space:nowrap">-ing</span>: перед ними is</li><li><b lang="en">be, help, like</b>, то есть начальная форма: перед ней would</li></ul></div>`;
  const g=$('#hrGo',app);if(g)g.addEventListener('click',()=>hrStart(app));}
function hrRender(app){const s=HR,n=s.q.length;
  const out=()=>{HR=null;stopSpeech();vHear(app);window.scrollTo(0,0);};
  if(s.i>=n){const pct=Math.round(s.ok/n*100);
    app.innerHTML=`<div class="sess"><div class="done panel"><div class="acc ${pct>=90?'ok':pct>=70?'mid':'bad'}">${s.ok} / ${n}</div><p class="muted">${s.miss.length?'Эти фразы придут первыми в следующий раз. Послушай их и повтори вслух.':'Всё на слух, без ошибок!'}</p>
     ${s.miss.map(x=>`<div class="full"><span lang="en">${md(x.s)}</span>${spkBtn(x.s)}</div>`).join('')}<div class="row" style="justify-content:center;margin-top:14px"><button class="btn pri" id="hrGo" data-primary>Ещё десять фраз</button><a class="btn ghost" href="#speak">Говорить</a></div></div></div>`;
    HR=null;$('#hrGo',app).addEventListener('click',()=>hrStart(app));srFocus(app,'.acc');return;}
  const x=s.q[s.i],r=s.r;if(s.of!==s.i){s.of=s.i;s.o=shuffle([0,1]);}
  app.innerHTML=`<button hidden id="endS"></button><div class="sess" data-pr="h"><div class="prog">${FXX}<span>${s.i+1} / ${n}</span><div class="bar"><i class="m" style="width:${s.i/n*100}%"></i></div><span>${s.ok} ✓</span></div><div class="fc ${r?'flipped':''}">
   <div class="ty"><span>Что ты слышишь?</span></div><div class="dctl hr-p"><button class="btn" id="hrP">${IC.spk} Ещё раз</button><button class="btn ghost" id="hrS">Медленно</button></div>
   <div class="opts">${s.o.map((k,i)=>`<button class="opt ${r?k===0?'ok':r.k===k?'bad':'':''}" data-h="${k}" ${r?'disabled':''}><kbd>${i+1}</kbd><span lang="en">${esc(x.o[k])}</span></button>`).join('')}</div>
   ${r?`<div class="res ${r.k?'bad':'ok'}" role="status">${r.k?IC.x+'Не совсем':IC.ok+'Верно!'}</div><div class="full"><span lang="en">${md(x.s)}</span>${spkBtn(x.s)}</div><div class="xpl">${mix(x.x)}</div><p class="small muted">Повтори вслух так же слитно. <a href="${unitHash(UB[x.u])}">${esc(unitLabel(UB[x.u]))}</a></p><div class="act"><button class="btn pri big" id="hrN" data-primary>${s.i+1<n?'Дальше':'Результат'} <kbd>Enter</kbd></button></div>`:''}</div></div>`;
  if(r)sheetWrap(app,{},{ok:!r.k});
  $('#endS',app).addEventListener('click',out);$('#hrP',app).addEventListener('click',()=>hrSay());$('#hrS',app).addEventListener('click',()=>hrSay(1));
  $$('[data-h]:not([disabled])',app).forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.h;s.r={k};if(k)s.miss.push(x);else s.ok++;const h=P.m.hr||(P.m.hr={});h[hrKey(x)]=k?-Date.now():Date.now();logDay('q');touchMeta();hrRender(app);hrSay();}));
  const nx=$('#hrN',app);if(nx)nx.addEventListener('click',()=>{s.i++;s.r=null;hrRender(app);if(s.i<n)hrSay();});
  srFocus(app,r?'.res':'.ty');}
