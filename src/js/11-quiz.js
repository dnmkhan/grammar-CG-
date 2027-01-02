/* ================= quiz v2 ================= */
function quizItems(units,n,self=true,gen=true){
  let pool=[];for(const u of units)for(const c of u.c){if(isSusp(c.id))continue;if(c.y==='c'||c.y==='g'||(self&&isWrite(c)))pool.push(c.id);}
  pool=shuffle(pool);
  const bpool=gen?shuffle(units.flatMap(u=>(u.xb||[]).map(c=>c.id))):[];
  const nb=Math.min(bpool.length,Math.round(n*0.17));
  const gpool=gen?shuffle(units.flatMap(u=>(u.xc||[]).map(c=>c.id))).concat(bpool.slice(nb)):[];
  const ng=Math.min(gpool.length,Math.round(n*0.4)-nb);
  const byType={c:[],g:[],e:[],t:[]};for(const id of pool)byType[CARD[id].y].push(id);
  const out=bpool.slice(0,nb).concat(gpool.slice(0,Math.max(0,ng)));const order=['g','c','e','t','g','c'];let k=0;
  while(out.length<n&&(byType.c.length||byType.g.length||byType.e.length||byType.t.length)){const t=order[k++%order.length];if(byType[t].length)out.push(byType[t].pop());}
  let gi=Math.max(0,ng);while(out.length<n&&gi<gpool.length)out.push(gpool[gi++]);
  return shuffle(out);
}
/* the test of a topic asks about the rule, not about sentences that have just been seen: it takes the second sentences of the cards (content/twins*.txt) and two phrases
   to put together from words. What is missing is filled from the cards and examples themselves */
function unitQuiz(u,n=12){const by={g:[],c:[],e:[],t:[]};
  shuffle(u.c.filter(c=>c.y!=='q'&&!isSusp(c.id))).forEach(c=>{const L=TWN&&TWN[c.id]||[],i=Math.floor(Math.random()*L.length),x=CARD['w:'+c.id+':'+i];if(x&&by[x.y])by[x.y].push(x.id);});
  const out=shuffle((u.xb||[]).map(c=>c.id)).slice(0,2),T=Object.keys(by);for(let k=0;out.length<n&&T.some(t=>by[t].length);k++){const t=T[k%4];if(by[t].length)out.push(by[t].pop());}
  if(out.length<n){const have=new Set(out.map(parentOf));out.push(...quizItems([u],n*2).filter(id=>!have.has(id)).slice(0,n-out.length));}
  return shuffle(out);}
function startQuiz(box,items,meta){QZ=Object.assign({items,i:0,phase:'q',log:[]},meta);if(meta&&meta.uid)UNIT_QZ[meta.uid]=QZ;renderQuiz(box);}
function quizCommit(q,c){
  const r=q.cur;if(!r||r.logged)return;r.logged=1;const ok=!!(r.ok||r.ov);
  if(q.diag){q.log.push({cid:c.id,ok,given:r.given});return;}
  if(!ok){mxAdd(c.id);irrMiss(c,r);dkAdd(c,r);}
  qlog(q,{cid:c.id,ok,given:r.given});
  const pid=parentOf(c.id);if(pid!==c.id&&!q.uid){const us=P.us[c.u]||(P.us[c.u]={});(us.tw||(us.tw={}))[pid]=+c.id.split(':')[2]+1;}
  if(!ok&&!c.gen){const st=P.c[pid];if(st){P.c[pid]=schedule(st,1);}}
}
function renderQuiz(box){
  box=box||$('#quizBox')||$('#tab');const q=QZ;if(!q||!box)return;
  box.dataset.pr='q';
  if(!q.items.length){box.innerHTML='<div class="panel">Нет вопросов для теста.</div>';return;}
  if(q.i>=q.items.length){const rv=quizDone(q,box);srFocus(box,'.acc|.done|h2|h3');return rv;}
  const c=CARD[q.items[q.i]];if(!c){q.i++;return renderQuiz(box);}
  const ans=q.phase==='a';
  if(q.orderFor!==c.id){q.order=c.y==='c'?shuffle(c.o.map((_,i)=>i)):[];q.orderFor=c.id;q.ai=null;q.ex=null;q.said=false;}q.exFor=c.id;
  const okN=q.log.filter(x=>x.ok).length;
  let h=`<div class="sess"><div class="prog">${FXX}<span>${q.i+1} / ${q.items.length}</span><div class="bar"><i class="m" style="width:${q.i/q.items.length*100}%"></i></div><span>${okN} ✓</span></div><div class="fc ${ans?'flipped '+gapCls(c,q.cur):''} ${q.shown!==q.i?'enter':''}">`;q.shown=q.i;
  h+=frontHTML(c,{showUnit:!q.uid&&!q.diag&&!ans&&!q.blind,flipped:ans,res:q.cur});
  if(c.y==='c'){h+=optsHTML(c,q.order,ans?q.cur:null);if(!ans)h+=`<div class="act"><button class="lnk" id="qdk">Не знаю</button></div>`;}
  else if(c.y==='b'&&!ans){if(!q.bt||q.bt.id!==c.id)q.bt={id:c.id,pool:btShuffle(c.w.length),ans:[]};const B=q.bt;
    h+=`<div class="bt-ans ${B.ans.length?'':'empty'}">${B.ans.length?B.ans.map((i,k)=>`<button class="tile" data-ba="${k}">${esc(c.w[i])}</button>`).join(''):'<span class="muted small">Нажимай на слова по порядку</span>'}${B.ans.length===c.w.length&&c.end?`<span class="bt-end">${esc(c.end)}</span>`:''}</div><div class="bt-pool">${B.pool.map(i=>B.ans.includes(i)?`<span class="tile ghost">${esc(c.w[i])}</span>`:`<button class="tile" data-bp="${i}">${esc(c.w[i])}</button>`).join('')}</div><div class="act"><button class="btn pri big" id="btChk" data-primary ${B.ans.length===c.w.length?'':'disabled'}>Проверить <kbd>Enter</kbd></button>${B.ans.length?'<button class="lnk" id="btClr">сбросить</button>':''}<button class="btn ghost" id="qskip">Не знаю</button></div>`;}
  else if(!ans)h+=inputHTML(c,'qin')+`<div class="miclive"></div><div class="act"><button class="btn pri big" id="qchk" data-primary>Проверить <kbd>Enter</kbd></button>${D.api&&(isWrite(c)||gapSay(c))?`<button class="ico mic" id="qmic" aria-label="${gapSay(c)?'Сказать всё предложение вслух':'Сказать вслух'}">${IC.mic}</button>`:''}<button class="btn ghost" id="qskip">Не знаю</button></div>`;
  if(ans){const r=q.cur;const ai=q.ai;
    h+=backHTML(c,c.y==='c'?{ok:r.ok,pick:r.pick,given:r.given}:r,ai)+exHTML(q.ex)+(!(r.ok||r.ov)?leechHTML(c):'');
    const aib=aiCan(c,r)&&!ai?`<button class="btn ghost" id="aiChk">Спросить Claude</button>`:exCan(c)&&!q.ex&&!ai?`<button class="btn ghost" id="exBtn">Почему?</button>`:'';
    if(r.mid&&!r.ov&&!r.no&&!(ai&&!ai.busy&&!ai.err))h+=`<div class="ask"><div class="ask-q">${r.typo?'Это просто опечатка, а грамматика верная?':'Сравни: твой вариант тоже правильный?'}</div><div class="act">${midBtns(r,'id="selfOk"','id="selfNo"')}${aib}</div></div>`;
    else h+=`<div class="act"><button class="btn pri big" id="qnext" data-primary>${q.i+1<q.items.length?'Дальше':'Результат'} <kbd>Enter</kbd></button>${!r.ok&&!r.ov&&c.y!=='c'&&String(r.given||'').trim()&&!r.same?'<button class="lnk" id="selfOk2">мой ответ тоже верный</button>':''}${aib}</div>`;
  }
  h+='</div></div>';box.innerHTML=h;if(ans)sheetWrap(box,c,q.cur);
  const fin=r=>{q.cur=r;if(q.diag){quizCommit(q,c);q.i++;q.phase='q';q.cur=null;renderQuiz(box);return;}q.phase='a';renderQuiz(box);};
  const dk=$('#qdk',box);if(dk)dk.addEventListener('click',()=>fin({ok:false,given:'',pick:-1}));
  if(c.y==='b'&&!ans){const B=q.bt;$$('[data-bp]',box).forEach(t=>t.addEventListener('click',()=>{B.ans.push(+t.dataset.bp);renderQuiz(box);}));
    $$('[data-ba]',box).forEach(t=>t.addEventListener('click',()=>{B.ans.splice(+t.dataset.ba,1);renderQuiz(box);}));
    const cl=$('#btClr',box);if(cl)cl.addEventListener('click',()=>{B.ans=[];renderQuiz(box);});
    const ck=$('#btChk',box);if(ck)ck.addEventListener('click',()=>{if(B.ans.length!==c.w.length)return;const given=B.ans.map(i=>c.w[i]).join(' ')+(c.end||'');fin(judge(c,given));});
    const sk=$('#qskip',box);if(sk)sk.addEventListener('click',()=>fin({ok:false,given:'',best:c.full}));}
  $$('.opt:not([disabled])',box).forEach(o=>o.addEventListener('click',()=>{const i=+o.dataset.o;fin({ok:i===c.k,given:c.o[i],pick:i});}));
  const inp=$('#qin',box);
  if(inp){focusInput(inp,c.y==='e');
    const sub=()=>{const v=inp.value;if(kbRuAnswer(inp,v))return;if(!v.trim()&&!c.a.some(isEmptyAns)){fin({ok:false,given:'',best:c.a[0]});return;}fin(judge(c,v));};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sub();}});$('#qchk',box).addEventListener('click',sub);
    $('#qskip',box).addEventListener('click',()=>fin({ok:false,given:'',best:c.a[0]}));
    const m=$('#qmic',box);if(m)m.addEventListener('click',()=>micClick(m,inp,c));}
  const ov=()=>{q.cur.ov=true;q.cur.mid=false;renderQuiz(box);};
  const so=$('#selfOk',box);if(so)so.addEventListener('click',ov);
  const so2=$('#selfOk2',box);if(so2)so2.addEventListener('click',ov);
  const sn=$('#selfNo',box);if(sn)sn.addEventListener('click',()=>{q.cur.no=true;renderQuiz(box);});
  const ab=$('#aiChk',box);if(ab)ab.addEventListener('click',async()=>{const cid=c.id;q.ai={busy:1};renderQuiz(box);
    try{const j=await aiJudge(c,q.cur.given);if(QZ!==q||q.orderFor!==cid)return;q.ai=j;if(j.ok){q.cur.ov=true;q.cur.mid=false;}else q.cur.no=true;}catch(e){if(QZ!==q||q.orderFor!==cid)return;q.ai={err:smpErr(e)};}
    renderQuiz(box);});
  bindExplain(box,q,c,()=>renderQuiz(box));srFocus(box,ans?'.ai-box|.res|.ans':c.y==='b'&&q.bt&&q.bt.ans.length?'.bt-pool button.tile|#btChk':'.fr');
  const nx=$('#qnext',box);if(nx)nx.addEventListener('click',()=>{quizCommit(q,c);q.i++;q.phase='q';q.cur=null;q.ai=null;renderQuiz(box);});
  if(ans){const full=fullOf(c);if(full&&sayAns()&&!q.said&&(q.cur.ok||q.cur.ov)){q.said=true;say(full);}scrollIntoComfort($('[data-primary]',box)||$('.act',box));}
  else scrollIntoComfort($('.fc',box),'top');
}
function quizDone(q,box){
  if(q.diag)return diagDone(q,box);
  let kcNote='';
  if(q.mc){if(!q.mcN)q.mcN=msCheckDone(q);kcNote=q.mcN;}
  if(q.kc&&q.units&&!q.kcDone){q.kcDone=1;for(const id of q.units){const lg=q.log.filter(x=>CARD[x.cid]&&CARD[x.cid].u===id);const ok=lg.filter(x=>x.ok).length;const s2=P.us[id]||(P.us[id]={});
    if(lg.length&&ok>=lg.length-1){s2.kn=2;s2.kd=today();kcNote+=`<p class="ok-t"><b>✓ ${esc(unitLabel(UB[id]))} — тема подтверждена как знакомая.</b></p>`;}else{s2.kn=0;kcNote+=`<p class="bad-t"><b>${esc(unitLabel(UB[id]))} снова в плане</b>: есть ошибки, тему стоит пройти.</p>`;}touchUnit(id);}}
  const ok=q.log.filter(x=>x.ok).length,pct=Math.round(ok/q.items.length*100);
  if(!q.dsv){q.dsv=1;duelDone(q,pct);}
  if(q.uid){const us=P.us[q.uid]||{};us.q=Math.max(us.q||0,pct);P.us[q.uid]=us;touchUnit(q.uid);}
  const wrong=q.log.filter(x=>!x.ok);
  if(q.plan)planDone(q.pi); // before the button: «Итог дня» or «Следующий шаг»
  const byU={};wrong.forEach(x=>{const u=CARD[x.cid].u;byU[u]=(byU[u]||0)+1;});
  const recs=Object.entries(byU).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([uid,n])=>`<a class="chip" href="${unitHash(UB[uid])}">${esc(unitLabel(UB[uid]))} · ${n}</a>`).join(' ');
  const u=q.uid&&UB[q.uid],w=wrong.length,pass=pct>=70,k=u?!pass&&!(P.us[u.id]||{}).th?'theory':stgAfter(u,'quiz'):'';
  const fix=c=>w?`<button class="btn ${c}" id="wrongCards">Отработать ошибки · ${w}</button>`:'',next=c=>`<button class="btn ${c}" id="qNextSt">${stgLabel(u,k)}</button>`,again=c=>`<button class="${c}" id="qAgain">Новый тест</button>`;
  const act=q.plan?planNextBtn()+fix(''):u?(pass||!w?next('pri big')+fix(''):fix('pri big')+next(''))+again('lnk'):w?fix('pri big')+again('btn'):again('btn pri big');
  const note=`${kcNote}${u?msSessionNote(u):''}${q.ms&&q.units?q.units.map(id=>UB[id]?msSessionNote(UB[id]):'').join(''):''}`;
  const fold=more('Мои ошибки',w,wrong.map(x=>errHTML(CARD[x.cid],x.given,!u)).join(''),true)+(recs&&!u?more('Какие темы повторить','',`<div class="chips">${recs}</div>`):'')+(u?duelMixHTML(u.id):'');
  box.innerHTML=`<div class="sess">${finHTML({p:q.plan?null:pct,t:q.plan?'Шаг выполнен':finT(pct),l:`Верно ${ok} из ${q.items.length}.`,n:note,a:act,m:fold})}</div>`;stgSync(u);
  if(!q.dayLogged){q.dayLogged=1;logDay('q');}
  $$('[data-mix]',box).forEach(b=>b.addEventListener('click',()=>{const [l,ids]=contrastOf(q.uid)[+b.dataset.mix];QZ=contrastQuiz(l,ids);renderQuiz(box);window.scrollTo(0,0);}));
  {const nx=$('#qNextSt',box);if(nx)nx.addEventListener('click',()=>stgGo(u,k));}
  const wc=$('#wrongCards',box);if(wc)wc.addEventListener('click',()=>{const t=today();const wid=[...new Set(wrong.map(x=>parentOf(x.cid)))];wid.forEach(id=>{const st=P.c[id];P.c[id]=!st?[t,0,250,0,0,t]:(st[0]<=t&&st[5]===t)?st:schedule(st,1);touchUnit(CARD[id].u);});toast('Ошибки добавлены в повторение');startReview('review',shuffle(wid));});
  const qa=$('#qAgain',box);if(qa)qa.addEventListener('click',()=>{if(q.uid){delete UNIT_QZ[q.uid];stgGo(UB[q.uid],'quiz');return;}else if(q.weak){QZ=null;vWeak($('#app'));}else if(q.duel){QZ=null;render();}else{QZ=null;vTest($('#app'));}window.scrollTo(0,0);});
  if(q.plan){bindPlanNext(box);sceneStep(box);}
  updateBadge();
}

