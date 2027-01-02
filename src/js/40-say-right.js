/* ================= «Скажи правильно»: after a card session the learner says up to 3 corrected sentences aloud =================
   Shown only when the session had mistakes. With dictation (D.api) the spoken text is checked (punctuation and case don't matter),
   without it the learner marks «Сказал». Nothing here touches FSRS or the day log: it is consolidation, not a new grade. */
const SAYR_MAX=3;
function sayRItems(s,wrong){
  if(!s.sayr){const out=[];
    for(const id of wrong){const c=twinOf(s,CARD[id]);if(!c)continue;const full=fullOf(c);
      if(!full||/___/.test(full)||!/[A-Za-z]/.test(full)||spkTarget(full).split(' ').length<2)continue;
      out.push({id,full,hl:sayRHl(c,full,s.wg&&s.wg[id]),st:null,given:'',err:0});if(out.length>=SAYR_MAX)break;}
    s.sayr=out;}
  return s.sayr;}
/* bold the target structure: the gap / chosen option inside the sentence, else the words that differ from the wrong version */
function sayRHl(c,full,given){
  if(/\*\*/.test(full))return full;
  const key=c.y==='g'?(c.a||[]).find(a=>!isEmptyAns(a)):c.y==='c'&&c.o?c.o[c.k]:null;
  if(key){const p=plain(key).trim();
    if(p.length>1&&!/[\/…]|\.\.\./.test(p)){const m=new RegExp('(^|[^A-Za-z\'’])('+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?![A-Za-z])','i').exec(full);
      if(m){const i=m.index+m[1].length;return full.slice(0,i)+'**'+full.slice(i,i+p.length)+'**'+full.slice(i+p.length);}}}
  const base=c.y==='e'?plain(c.f):(c.y==='t'||c.y==='b')?String(given||''):'';
  return base.trim()?sayRDiff(base,full):full;}
function sayRDiff(base,full){
  const A=normBase(base).split(' ').filter(Boolean),W=full.trim().split(/\s+/),B=W.map(w=>normBase(w));const m=A.length,n=W.length;
  const L=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)L[i][j]=A[i]===B[j]&&B[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const keep=new Array(n).fill(false);let i=0,j=0;
  while(i<m&&j<n){if(A[i]===B[j]&&B[j]){keep[j]=true;i++;j++;}else if(L[i+1][j]>=L[i][j+1])i++;else j++;}
  W.forEach((w,k)=>{if(!B[k])keep[k]=true;});
  const nb=keep.filter(x=>!x).length;if(!nb||nb>Math.max(1,Math.ceil(n*0.6)))return full;
  const out=[];for(let k=0;k<n;){if(keep[k]){out.push(W[k]);k++;continue;}let e=k;while(e+1<n&&!keep[e+1])e++;
    const run=W.slice(k,e+1).join(' '),mm=/^(.*?)([.,!?;:"»”)]*)$/.exec(run);out.push('**'+mm[1]+'**'+mm[2]);k=e+1;}
  return out.join(' ');}
function sayRCheck(c,full,v){const err=speakDiff(v,full);if(err===0)return{ok:true,err:0};
  if(c&&isWrite(c)&&judge(c,v).ok)return{ok:true,err:0};return{ok:false,err};}
/* one phrase at a time: said phrases fold into one line, the next ones wait. fold: a closed row at the end of a session, otherwise a panel of its own */
const srSaid=x=>x.st==='ok'||x.st==='self';
function sayRHTML(s,fold){const it=s.sayr;if(!it||!it.length)return '';const n=it.filter(srSaid).length,cur=it.findIndex(x=>!srSaid(x));if(fold)s.srF=1;
  const body=`<p class="small muted">Послушай фразу и повтори её вслух. ${D.api?'Нажми на микрофон, и тренажёр проверит.':'Потом отметь «Сказал».'}</p>${it.map((x,i)=>sayRItemHTML(x,i,i===cur)).join('')}<div class="small muted sayr-n" role="status">Сказано: ${n} из ${it.length}${n===it.length?' — отлично!':''}</div>`;
  return s.srF?`<details class="more sayr" id="sayR" ${s.srO?'open':''}><summary>Скажи их вслух<b>${it.length}</b></summary>${body}</details>`:`<div class="panel sayr" id="sayR"><h3>Скажи правильно</h3>${body}</div>`;}
function sayRItemHTML(x,i,cur){const done=srSaid(x);
  let h=`<div class="sayr-i${done?' done':cur?' cur':''}" data-sri="${i}"><div class="full"><span lang="en">${md(x.hl)}</span>${spkBtn(x.full)}</div>`;
  if(done)h+=`<div class="res ${x.st==='ok'?'ok':'shown'}">${IC.ok}${x.st==='ok'?'Верно':'Сказал'}</div>`;
  else if(cur){const v=x.st==='miss';
    if(v)h+=`<div class="res ${x.err<=2?'mid':'bad'}">${x.err<=2?IC.mid+'Почти — '+plural(x.err,'отличие','отличия','отличий'):IC.x+'Есть отличия'}. Послушай и скажи ещё раз.</div><div class="diff"><span class="muted small">Ты сказал → правильно:</span><br>${diffHTML(x.given,spkTarget(x.full))}</div>`;
    if(D.api)h+=`<div class="sr-t" ${v?'':'hidden'}><textarea class="pin sayr-in" id="srIn${i}" rows="2" placeholder="Здесь появится распознанная фраза (или напиши её)…" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" aria-label="Что ты сказал">${esc(x.given)}</textarea><button class="btn pri" data-srchk="${i}">Проверить</button></div>`;
    h+=`<div class="act">${D.api?`<button class="ico mic" data-srmic="${i}" title="Сказать вслух" aria-label="Сказать вслух">${IC.mic}</button>`:''}<button class="btn${D.api?'':' pri'}" data-srself="${i}">Сказал</button></div>`;}
  return h+'</div>';}
function bindSayR(box,s){const root=$('#sayR',box);if(!root||!s.sayr)return;
  if(root.tagName==='DETAILS')root.addEventListener('toggle',()=>{s.srO=root.open;});
  const rer=i=>{try{D.on&&D.api.stop();}catch(e){}s.srO=true;root.outerHTML=sayRHTML(s);bindSayR(box,s);const nr=$('#sayR',box);
    const nx=nr&&($('.sayr-i.cur',nr)||$('.sayr-n',nr));if(nx)scrollIntoComfort(nx);};
  $$('[data-srself]',root).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.srself;s.sayr[i].st='self';rer(i);}));
  $$('[data-srmic]',root).forEach(b=>b.addEventListener('click',()=>{const inp=$('#srIn'+b.dataset.srmic,root);if(inp){inp.parentElement.hidden=false;if(!D.on)inp.value='';micClick(b,inp);}}));
  const test=(i,v)=>sayRCheck(twinOf(s,CARD[s.sayr[i].id]),s.sayr[i].full,v);
  const chk=i=>{const x=s.sayr[i],inp=$('#srIn'+i,root);const v=inp?inp.value:'';if(!v.trim()){toast('Скажи фразу в микрофон или напиши её');return;}
    const r=test(i,v);x.given=v;x.st=r.ok?'ok':'miss';x.err=r.err;rer(i);if(!r.ok&&sayAns())say(x.full);};
  $$('[data-srchk]',root).forEach(b=>b.addEventListener('click',()=>chk(+b.dataset.srchk)));
  /* what the microphone has heard is right: no second tap. Something is missing: the text stays, the phrase may still be going on */
  $$('.sayr-in',root).forEach(inp=>{const i=+inp.id.slice(4);inp.addEventListener('input',e=>{if(!e.isTrusted&&inp.value.trim()&&test(i,inp.value).ok)chk(i);});inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();chk(i);}});});
}
