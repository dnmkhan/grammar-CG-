/* ================= the lesson by steps =================
   One thought on the screen, then a short task about it. Five parts, the same in every topic; the line on top always says where you are and opens the contents.
   A task is a card-like object and is drawn by the same functions as a card (options, a gap, the verdict in the sheet), so there is only one kind of task to learn.
   First touches are easy on purpose: choose or put the answer together from words. Typing starts with the last task of «Практика» and goes on in the cards.
   Answers of a lesson are not graded and do not touch the schedule. The place is kept in P.m.lsPos[unit+':k'] = key of the step, the answers of an unfinished lesson in [unit+':r'] = {key:1|0}: after a break
   the result counts all of them and a check that went wrong still comes back. Neither is deleted («sit», «sum», {} instead): a deleted one would return from another device. */
const LCH=['Ситуация','Правило','Подробно','Практика','Итог'];
const LCD=u=>['живой пример','суть и как строится',`${plural(lsDet(u).length,'короткая часть','короткие части','коротких частей')}`,'','всё коротко'];
let LSX=null; /* {u,S steps,i,m the furthest step,r answers by key,box,end} */
function lsStop(){LSX=null;}
function lsForget(u){(P.m.lsPos||(P.m.lsPos={}))[u.id+':k']='sit';persist();}
const lsAt=(u,S)=>{const k=(P.m.lsPos||{})[u.id+':k'],f=x=>S.findIndex(s=>s.key===x),i=k?k==='guess'&&(P.m.preDone||{})[u.id]?f('core'):f(k)<0?f(k.split('.')[0]):f(k):-1;return i>0&&i<S.length-1?i:0;};

/* ---------- tasks ---------- */
/* the first gaps are easy. An answer of one word: choose between it and two typical mistakes, whole ones, each with its reason (only such that are really wrong here).
   An answer of several words: put it together from its words and one or two words of a typical mistake. null = neither is possible, then the answer is typed */
function lsTiles(c,more){const a=plain(c.a[0]).trim(),A=a.split(/\s+/);if(!a||A.length>5||/[\/…()]|\.\.\./.test(a)||isEmptyAns(a))return null;
  const low=new Set(A.map(w=>w.toLowerCase())),d=[];const put=w=>{const l=w.toLowerCase();if(/^[A-Za-z'’-]+$/.test(w)&&!low.has(l)&&!d.some(x=>x.toLowerCase()===l))d.push(w);};
  (c.w||[]).forEach(w=>{if(Array.isArray(w)&&String(w[0]).split(/\s+/).length<=A.length+1)String(w[0]).split(/\s+/).forEach(put);});(more||[]).forEach(t=>String(t).split(/\s+/).forEach(put));
  return A.length>1&&d.length?{A,D:d.slice(0,A.length===2?2:1)}:null;}
function lsGap(c,more,o){const a=plain(c.a[0]).trim();
  if(!/\s/.test(a)){const seen=[normBase(a)],D=(c.w||[]).filter(w=>{const t=Array.isArray(w)?String(w[0]).trim():'',n=normBase(t);if(!/^[A-Za-z][A-Za-z'’ -]*$/.test(t)||t.split(/\s+/).length>3||seen.includes(n)||judge(c,t).ok)return false;seen.push(n);return true;}).slice(0,2);
    if(D.length<2)return null;const op=shuffle([[a,''],...D]);return Object.assign({},c,{u:null,y:'c',o:op.map(x=>String(x[0]).trim()),k:op.findIndex(x=>x[0]===a),ow:op.map(x=>x[1]||'')},o);}
  const t=lsTiles(c,more);if(!t)return null;
  let W=shuffle(t.A.concat(t.D));for(let i=0;i<6&&W.slice(0,t.A.length).join(' ')===t.A.join(' ');i++)W=shuffle(W);
  return Object.assign({},c,{u:null,y:'g',gt:W},o);}
/* the check of one part stands in the part itself, chosen by hand (q): one sentence with a gap and two wrong answers, each of them a mistake people really make.
   e = number of the example or s = [sentence with the answer in **, translation]; f + a = a question of its own and the right answer; o = wrong answers; b = the answer is put together from words; x = the reason (without it the first thought of the part) */
const lsWhy=t=>{if(plain(t).length<=215)return t;let o='';for(const s of t.match(/.+?[.!?…](?=\s|$)|.+$/g)||[]){if(o&&plain(o+s).length>215)break;o+=s;}return o.trim();};
const lsCut=s=>{const m=/\*\*(.+?)\*\*/.exec(s);let i=m.index;while(i>0&&/[A-Za-z'’]/.test(s[i-1]))i--;return{f:s.slice(0,i)+'___'+s.slice(m.index+m[0].length),a:[s.slice(i,m.index)+m[1]],full:plain(s)};};
function lsPartTask(u,pi){const p=u.p[pi],q=p.q;if(!q)return null;const x=q.x||(p.d.length?lsWhy(p.d[0]):'');
  if(q.f)return{y:'c',lbl:'Проверь себя',f:q.f,ru:'',o:[q.a,...q.o],k:0,x,ow:null};
  const s=q.s?Object.assign({id:'q'+u.id+'.'+pi,ru:q.s[1]},lsCut(q.s[0])):CARD['x'+u.id+'.'+pi+'.'+q.e];if(!s)return null;const c=Object.assign({},s,{u:null,w:null,x,ow:null}),a=plain(c.a[0]);
  return q.b?Object.assign(c,lsWords(a,q.o),{lbl:'Собери ответ из слов'}):Object.assign(c,{y:'c',lbl:TYPE.c,o:[a,...q.o],k:0});}
/* the words of the answer and those of the wrong answers that are not in it */
function lsWords(a,o){const A=a.split(/\s+/),low=A.map(w=>w.toLowerCase()),d=[];o.forEach(t=>t.split(/\s+/).forEach(w=>{const l=w.toLowerCase();if(!low.includes(l)&&!d.some(x=>x.toLowerCase()===l))d.push(w);}));
  let W=shuffle(A.concat(d));for(let i=0;i<6&&W.slice(0,A.length).join(' ')===a;i++)W=shuffle(W);return{y:'g',gt:W};}
/* «Как правильно?»: the slip and the right sentence of «Частые ошибки». The pair must really be a pair, otherwise the options give themselves away */
function lsSlips(u){const near=(a,b)=>{const A=normBase(a).split(' '),B=new Set(normBase(b).split(' '));return A.filter(w=>B.has(w)).length/Math.max(A.length,B.size);};
  return u.m.map(([w,r,why])=>{const cm=/\s*\(([^()]*[\u0400-\u04FF][^()]*)\)/.exec(plain(w)),W=plain(w).replace(/\s*\([^()]*[\u0400-\u04FF][^()]*\)/g,'').trim(),R=plain(r).split(' / ')[0].replace(/\s*\([^()]*[\u0400-\u04FF][^()]*\)/g,'').trim();
    if(!/[A-Za-z]/.test(W)||normBase(W)===normBase(R)||near(R,W)<.5)return null;return{y:'c',lbl:'Частая ошибка',f:'Как правильно?',ru:cm?cm[1]:'',o:[W,R],k:1,x:why,ow:null,full:'',sayF:R};}).filter(Boolean).slice(0,3);}
const lsOwn=(c,o)=>Object.assign({},c,{u:null},o);
/* «I can't swim. Он умеет плавать?» = the sentence and the question about it: the sentence goes into the box, so the question never speaks of something that is not there */
const lsOwnS=s=>{const m=/^((?:"[^"]+"(?: — "[^"]+")*|[A-Z][^\u0400-\u04FF«»]*?[.?!…])) (?:— )?([\u0400-\u04FF].*|[a-zA-Z'’]+-[\u0400-\u04FF].*)$/.exec(s);return m&&/ /.test(m[1])?[m[1],m[2][0].toUpperCase()+m[2].slice(1)]:null;};
/* the order of the options is mixed, only «да / нет» keep the usual one. Three slips in a row never have the right sentence in the same place */
const lsMixed=L=>{const b=L.map(()=>Math.random()<.5);if(L.length>2&&b.every(x=>x===b[0]))b[Math.floor(Math.random()*b.length)]^=1;L.forEach((c,i)=>c.ord=b[i]?[0,1]:[1,0]);return L;};
const lsOrder=c=>{if(c.ord)return c.ord;const i=c.o.findIndex(x=>/^(да|иә)$/i.test(x));return i>=0&&c.o.length===2?[i,1-i]:shuffle(c.o.map((_,k)=>k));};

/* ---------- the steps of a lesson ---------- */
/* one look = one thought: a long part is read in two or three steps, the text, the comparison, the examples. The height is counted from the length of the text
   (a phone of 390 px), so the steps are the same on every device. A long table shows its first rows, the rest opens on a tap. Returns [{d:[from,to],x:rows,e:examples}] */
const LSH=520;
/* the sentence that the check will ask about is not shown before it, not even under «Ещё примеры»: the check itself shows it. The rule page has all of them */
const lsEx=p=>{const q=p.q||{},t=q.s?plain(q.s[0]).slice(0,20):'',i=q.e!=null?q.e:t?p.e.findIndex(e=>plain(e[0]).startsWith(t)):-1;return i<0?p.e:p.e.filter((_,k)=>k!==i);};
const lsExN=p=>Math.min(2,lsEx(p).length);
function lsPages(p){const ln=(t,w)=>Math.max(1,Math.ceil(plain(t).length/w)),sum=(L,f)=>L.reduce((a,x)=>a+f(x),0),rows=p.x.slice(1),cols=p.x.length?p.x[0].length:0,two=cols&&cmpTwo(p.x);
  const par=d=>ln(d,35)*26+10+(/→.*[,;] .*→/.test(d)?34:0),cell=(c,a,b)=>c&&c[0]?ln(c[0],a)*24+(c[1]?ln(c[1],b)*20:0):0;
  const row=r=>two?22+Math.max(...r.map(c=>cell(c,14,17))):cols>2?30+sum(r,c=>cell(c,34,42)+22):36+sum(r,c=>cell(c,28,35)+20),hd=two?56:12;
  const wl=p.x.length?wordRows(p.x):null,xs=p.x.length&&selfRows(p.x),nl=cols===2&&!two&&cmpPlain(p.x);
  const H=k=>wl?24+wl.length*(wl.some(r=>plain(r.en+' '+r.ru).length>34)?56:47)+70:xs?8+sum(rows.slice(0,k),r=>18+ln(r[1][0],31)*24+ln(r[1][1]||'',38)*20)+(k<rows.length?46:0):nl?12+sum(rows.slice(0,k),r=>26+sum(r,c=>cell(c,30,36)+2))+(k<rows.length?46:0):hd+sum(rows.slice(0,k),row)+(k<rows.length?46:0),X=cols?H(rows.length):0,xn=lsExN(p),E=xn?sum(lsEx(p).slice(0,xn),e=>ln(e[0],27)*26+ln(e[1]||'',33)*21+26)+(lsEx(p).length>xn?46:0):0;
  const fold=h=>{if(wl)return 99;let k=Math.min(2,rows.length);while(k<rows.length&&H(k+1)<=h)k++;return k;};
  const out=[],T=sum(p.d,par),cap=T+X+E<=LSH?LSH:LSH*.88;let g={d:[0,0],x:0,e:0},h=0;const next=i=>{out.push(g);g={d:[i,i],x:0,e:0};h=0;};
  p.d.forEach((d,i)=>{const w=par(d);if(h&&h+w>cap)next(i);g.d[1]=i+1;h+=w;});
  if(X){if(h&&h+X>LSH&&(h>150||h+H(fold(0))>LSH+30))next(p.d.length);g.x=h+X<=LSH?99:fold(LSH-h);h+=Math.min(X,H(g.x));}
  if(E){if(h&&h+E>LSH)next(p.d.length);g.e=xn;}
  out.push(g);return out;}
function lsScreens(u){const S=[],add=(ch,key,k,o)=>S.push(Object.assign({ch,key,k},o)),I=u.in,used=new Set();
  if(I){add(0,'sit','sit');(u.cq||[]).forEach((q,i)=>{const w=lsOwnS(q.q)||[I.en,q.q];add(0,'cq'+i,'q',{c:{y:'c',lbl:'Проверь себя',ctx:w[0],f:w[1],o:q.o,k:q.k,x:q.x,ow:q.ow}});});}
  /* one guess before the rule: it makes you look for the answer in it. Not asked twice */
  const g=!(P.m.preDone||{})[u.id]&&!unitStats(u).seen&&pretestCard(u);if(g){used.add(g.id);add(1,'guess','q',{c:lsOwn(g,{lbl:'Попробуй угадать',x:'',ow:null,guess:1})});}
  add(1,'core','core');if(u.f.length)add(1,'form','form');
  u.p.forEach((p,i)=>{lsPages(p).forEach((g,j)=>add(2,'p'+i+(j?'.'+j:''),'part',{i,g,j}));const c=lsPartTask(u,i);if(c)add(2,'p'+i+'q','q',{c,i});});
  if(u.sw.length)add(2,'sig','sig');if(u.ru.length)add(2,'ru','ru');
  const mean=meaningItems(u);if(mean.length>=4)mean.slice(0,4).forEach((x,i)=>add(3,'mean'+i,'q',{c:{y:'c',lbl:'Что это значит?',f:plain(x.en),o:x.opts,k:x.k,x:x.ru?`${plain(x.en)} — ${x.ru}`:'',ow:null,say:x.full}}));
  lsMixed(lsSlips(u)).forEach((c,i)=>add(3,'slip'+i,'q',{c}));
  const W=workedCards(u,used);if(W.length>=2){add(3,'work','work',{c:W[0]});
    const h=workedHint(W[1])||'Обрати внимание на смысл и слова-сигналы в предложении.',t=c=>c.y==='g'?lsGap(c,[],{})||lsOwn(c):lsOwn(c);
    add(3,'hint','q',{c:Object.assign(t(W[1]),{lbl:'Теперь ты, с подсказкой',hint:h})});if(W[2])add(3,'solo','q',{c:lsOwn(W[2],{lbl:W[2].y==='g'?'Без подсказки: впиши ответ':'Теперь без подсказки'})});}
  add(4,'sum','sum');return S;}
/* the five parts with their state: on the start card and in the contents */
function lsMapHTML(u,S,at){const ch=[...new Set(S.map(s=>s.ch))],cur=at?S[at].ch:-1,d=LCD(u),n=S.filter(s=>s.ch===3).length;d[3]=plural(n,'короткое задание','коротких задания','коротких заданий');
  return `<ol class="lmap">${ch.map(c=>`<li class="${c<cur?'d':c===cur?'c':''}"><i>${c<cur?icn('check'):''}</i><b>${LCH[c]}</b><span>${c===cur?'ты здесь':d[c]}</span></li>`).join('')}</ol>`;}
/* the contents while the lesson is on: every step that has been seen opens */
function lsOutHTML(x){const u=x.u,N=s=>s.k==='core'?'Суть':s.k==='form'?'Как строится':s.k==='part'?s.j?'':u.p[s.i].h:s.k==='sig'?'Слова-подсказки':s.k==='ru'?'Сравни с русским':'';let o='';
  for(const c of [...new Set(x.S.map(s=>s.ch))]){const L=x.S.map((s,i)=>[s,i]).filter(([s])=>s.ch===c),a=L[0][1],z=L[L.length-1][1],st=x.i>z?'d':x.i>=a?'c':'',sub=L.filter(([s])=>N(s));
    o+=`<li class="${st}"><button type="button" data-go="${a}" ${a>x.m?'disabled':''}><i>${st==='d'?icn('check'):''}</i><b>${LCH[c]}</b></button>${sub.length?`<ul>${sub.map(([s,i],k)=>{const nx=k+1<sub.length?sub[k+1][1]:z+1;return `<li><button type="button" data-go="${i}" class="${x.i>=i&&x.i<nx?'c':''}" ${i>x.m?'disabled':''} ${x.i>=i&&x.i<nx?'aria-current="step"':''}>${rich(N(s))}</button></li>`;}).join('')}</ul>`:''}</li>`;}
  return `<ol class="lout">${o}</ol>`;}
const lsDet=u=>[...u.p.map((_,i)=>'p'+i),...(u.sw.length?['sig']:[]),...(u.ru.length?['ru']:[])]; /* what «Подробно» consists of */
function lsBarHTML(x){const s=x.S[x.i],L=x.S.filter(y=>y.ch===s.ch),k=L.indexOf(s),D=lsDet(x.u),pn=s.ch===2?` ${D.indexOf(s.i!=null?'p'+s.i:s.key)+1} из ${D.length}`:'';
  return `<button class="lbar" id="lsMap" type="button" aria-label="Шаг ${x.i+1} из ${x.S.length}: ${LCH[s.ch]}${pn}. Содержание урока">${[...new Set(x.S.map(y=>y.ch))].map(c=>c===s.ch?`<b style="--p:${Math.round((k+1)/L.length*100)}%"><span>${LCH[c]}${pn?`<em>${pn}</em>`:''}</span></b>`:`<i class="${c<s.ch?'d':''}"></i>`).join('')}</button>`;}

/* ---------- what stands on a step that is read ---------- */
/* a table of words or examples; any other two columns are a comparison */
const LS_TB=/(^|\|)(значение|примеры?|(основной )?глаголы?|хвостик|порядок|мағына(сы)?|мысал(дар)?|етістік(тер)?|сөздер|құйрықша|рет)(\||$)/i;
const LSV={
  sit:u=>`<h2>Начнём с примера</h2><div class="tx"><p>${rich(u.in.ru)}</p></div><div class="ls-model"><div class="en">${md(u.in.en)}</div>${spkBtn(u.in.en)}<div class="rt">${nbs(esc(u.in.tr))}</div></div>`,
  core:u=>`<h2>Суть</h2>${coreHTML(u)}`,
  form:u=>`<h2>Как строится</h2>${fmlHTML(u)}${fmlLegend(u)}`,
  part:(u,s)=>{const p=u.p[s.i],g=s.g,d=p.d.slice(...g.d);return `${s.j?`<div class="ls-kk">${rich(p.h)}</div>`:''}<h2>${!s.j?rich(p.h):d.length?'И ещё':g.x?wordRows(p.x)?'Список':LS_TB.test(p.x[0].map(c=>plain(c[0])).join('|'))?'Таблица':'Сравни':'Примеры'}</h2>${txHTML(d)}${g.x?cmpHTML(p.x,g.x):''}${g.e?exsHTML(lsEx(p),g.e):''}`;},
  sig:u=>`<h2>Слова-подсказки</h2><p class="lead">Эти слова часто стоят рядом. Увидел такое слово — вспомни тему.</p>${swHTML(u.sw)}${tipHTML(u)}`,
  ru:u=>`<h2>Сравни с русским</h2>${ruHTML(u.ru)}`,
  work:(u,s)=>{const c=s.c,f=fullOf(c);return `<h2>Смотри, как думать</h2><ol class="wk"><li><span>Задание</span><div class="en">${md(c.f)}</div>${c.ru?`<div class="rt">${esc(c.ru)}</div>`:''}</li><li><span>Думаем</span><p>${rich(c.x)}</p></li><li><span>Ответ</span><div class="en ok-t">${f?md(f):esc(ansOf(c))}</div>${f?spkBtn(f):''}</li></ol>`;},
  sum:(u,s,x)=>{const R=Object.assign({},x.b);for(const k in x.r)if(lsCount(k))R[k]=x.r[k].ok||x.r[k].ov?1:0;const a=Object.values(R),ok=a.filter(Boolean).length,p=a.length?Math.round(ok/a.length*100):null;return `<div class="ls-fin">${p==null?tl('check','k-ok'):finRing(p)}<h2>Урок пройден</h2>${p==null?'':`<p class="lead">${ok===a.length?'Ни одной ошибки.':`С первого раза верно ${ok} из ${a.length}. Карточки помогут закрепить.`}</p>`}</div>
    <section class="sumc"><h3>Запомни</h3><p>${rich(u.k)}</p>${/ \+ /.test(u.f[0]||'')&&u.k.length+u.f[0].length<270?fmlHTML(u,1):''}</section>
    <div>${more('Все части урока',u.p.length,`<ol class="suml">${u.p.map(p=>`<li><b>${rich(p.h)}</b>${p.e[0]?`<div lang="en">${md(p.e[0][0])}</div>`:''}</li>`).join('')}</ol>`)}${selfExHTML(u)}</div>`;}};

/* ---------- running ---------- */
/* a check that went wrong is asked once more at the end of «Практика», three at most */
function lsAgain(S,s){if(/^p\d+q$/.test(s.key)&&S.filter(y=>y.key.startsWith('r.')).length<3&&!S.some(y=>y.key==='r.'+s.key))S.splice(S.length-1,0,{ch:3,key:'r.'+s.key,k:'q',c:Object.assign({},s.c,{lbl:'Ещё раз'})});}
const lsCount=k=>k!=='guess'&&!k.startsWith('r.'); /* the guess before the rule and the second tries are not in the result */
function lsStart(u,box,end){stopAll();const S=lsScreens(u),i=lsAt(u,S),pos=P.m.lsPos||(P.m.lsPos={}),b=pos[u.id+':r']=i?Object.assign({},pos[u.id+':r']):{};
  S.filter(s=>b[s.key]===0).forEach(s=>lsAgain(S,s));LSX={u,S,i,m:i,r:{},b:Object.assign({},b),box,end};lsRender();}
function lsGo(i){const x=LSX;if(!x||i<0||i>=x.S.length)return;stopAll();x.i=i;x.m=Math.max(x.m,i);lsRender();}
function lsDone(){const x=LSX,u=x.u;lsStop();LS_PICK={u:u.id,m:'sum'};if(x.end)x.end();else stgGo(u,stgNext(u));} /* the lesson is done: its step now opens the rule */
function lsRender(){const x=LSX;if(!x)return;const {u,box}=x,s=x.S[x.i],n=x.S.length,last=x.i===n-1,q=s.k==='q',c=s.c,r=q?x.r[s.key]:null;
  const pos=P.m.lsPos||(P.m.lsPos={});if(last){pos[u.id+':k']='sum';pos[u.id+':r']={};const us=P.us[u.id]||(P.us[u.id]={});if(us.th!==today()){us.th=today();touchUnit(u.id);}}else if(!s.key.startsWith('r.'))pos[u.id+':k']=s.key;
  if(s.key==='guess'&&r)(P.m.preDone||(P.m.preDone={}))[u.id]=1;persist();
  box.dataset.pr='l';let h=`<div class="sess lsr"><aside class="ls-side" aria-label="Содержание урока"><div class="kick">${esc(unitLabel(u))}</div><div class="ls-st" lang="en">${nbr(esc(u.t))}</div>${lsOutHTML(x)}</aside><div class="ls-main"><div class="prog">${FXX}${lsBarHTML(x)}</div><div class="fc ${q?r?'flipped '+gapCls(c,r):'':'li'} enter" data-k="${s.k}">`;
  const back=x.i?`<button class="btn ghost ls-bk" id="lsPv" type="button" aria-label="Назад" title="Назад">${icn('back')}</button>`:'';
  if(!q)h+=LSV[s.k](u,s,x)+`<div class="act">${last?'':back}<button class="btn pri big" id="lsNx" type="button" data-primary>${last?x.end?'Дальше по плану':stgLabel(u,stgNext(u)):'Дальше'} <kbd>Enter</kbd></button></div>`;
  else{const gf=r?gapFill(c,r):'',ru=/[\u0400-\u04FF]/.test(c.f)?' fr-rq':'',sf=c.say||fullOf(c)||'';
    h+=`<div class="ty"><span>${c.lbl}</span></div>${c.ctx?`<div class="ls-ctx" lang="en">${md(c.ctx)}</div>`:''}${c.f?`<div class="fr${ru}">${gf?gf+(sf?spkBtn(sf):''):(ru?mix(c.f,1):md(c.f))+(c.say?spkBtn(c.say):'')}</div>`:''}${c.ru?`<div class="ruh">${esc(c.ru)}</div>`:''}${c.hint&&!r?`<div class="ls-hint"><b>Подсказка.</b> ${rich(c.hint)}</div>`:''}`;
    if(c.y==='c')h+=optsHTML(c,x.ord&&x.ord.k===s.key?x.ord.o:(x.ord={k:s.key,o:lsOrder(c)}).o,r);
    if(r){h+=(c.guess?verdictHTML(c,r)+`<div class="xpl">${r.ok?'Почему именно так, увидишь на следующем шаге.':'Ничего страшного: правило впереди.'}</div>`:backHTML(!r.ok&&c.y==='c'&&c.ow?Object.assign({},c,{x:c.ow[r.pick]||c.x,ow:null}):c,c.y==='c'?{ok:r.ok,pick:r.pick,given:r.given}:r))+`<div class="act"><button class="btn pri big" id="lsNx" type="button" data-primary>Дальше <kbd>Enter</kbd></button></div>`;}
    else if(c.gt)h+=`<div class="bt-pool gt">${c.gt.map((w,i)=>`<button class="tile" type="button" data-gt="${i}">${esc(w)}</button>`).join('')}</div><div class="act">${back}<button class="btn pri big" id="lqChk" type="button" data-primary disabled>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="lqSkip" type="button">Не знаю</button></div>`;
    else if(c.y==='c')h+=`<div class="act">${back}<button class="btn ghost" id="lqSkip" type="button">Не знаю</button></div>`;
    else h+=inputHTML(c,'lqIn')+`<div class="act">${back}<button class="btn pri big" id="lqChk" type="button" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="lqSkip" type="button">Не знаю</button></div>`;}
  box.innerHTML=h+'</div></div></div>';if(r)sheetWrap(box,c,r);if(!q){focusSync();lsFill(box);/* the card has its full height only without the header and the menu */}window.scrollTo(0,0);if(r)scrollIntoComfort($('.fc',box));lsBind(x,s,c,r);}
/* rows that wait under «Ещё N» come out while the card does not grow: a button does not hide what would fit, and never one short row (it is as high as the button). Four examples are enough for one look */
function lsFill(box){const fc=$('.fc.li',box),b=$('.ls-mb',fc);if(!b)return;const w=b.parentElement,m=$('.ls-more',w),e=w.matches('.exs,.xs'),h=fc.offsetHeight;
  while(m.firstElementChild){if(w.matches('.exs')&&m.children.length>1&&$$('.ex',w).length-m.children.length>=4)return;const r=m.firstElementChild;m.before(r);const n=m.children.length;b.hidden=!n;if(n)b.textContent=moreN(n,e);if(fc.offsetHeight>h+(n?0:24)){m.prepend(r);b.hidden=false;b.textContent=moreN(n+1,e);return;}}
  m.remove();b.remove();}
function lsBind(x,s,c,r){const box=x.box;blocksBind(box);
  {const b=$('#lsPv',box);if(b)b.addEventListener('click',()=>lsGo(x.i-1));const n=$('#lsNx',box);if(n)n.addEventListener('click',()=>x.i<x.S.length-1?lsGo(x.i+1):lsDone());}
  $$('.ls-side [data-go]',box).forEach(b=>b.addEventListener('click',()=>lsGo(+b.dataset.go)));
  $('#lsMap',box).addEventListener('click',()=>{modal(`<h3 style="margin-top:0">Содержание урока</h3>${lsOutHTML(x)}<div class="row" style="justify-content:flex-end"><button class="btn" id="loOk">Закрыть</button></div>`);$('#loOk').addEventListener('click',closeModal);$$('#modalBody [data-go]').forEach(b=>b.addEventListener('click',()=>{closeModal();lsGo(+b.dataset.go);}));});
  if(s.k!=='q'){if(s.k==='sum')selfExBind(x.u,box);srFocus(box,'h2');return;}
  const fin=v=>{x.r[s.key]=v;if(!v.ok)lsAgain(x.S,s);if(lsCount(s.key)){const p=P.m.lsPos,k=x.u.id+':r';(p[k]||(p[k]={}))[s.key]=v.ok?1:0;}
    lsRender();const f=$('.fc',box);if(f&&!c.guess)f.classList.add(v.ok?'fx-ok':'fx-bad');haptic(v.ok?12:[28,40,28]);const t=c.sayF||c.say||fullOf(c);if(t&&sayAns())say(t);};
  if(r){srFocus(box,'.res');return;}
  const sk=$('#lqSkip',box);if(sk)sk.addEventListener('click',()=>fin(c.y==='c'?{ok:false,pick:-1,given:''}:{ok:false,given:'',best:c.a[0]}));
  $$('.opt',box).forEach(o=>o.addEventListener('click',()=>{const i=+o.dataset.o;fin({ok:i===c.k,pick:i,given:c.o[i],best:c.o[c.k]});}));
  if(c.gt){const sel=[],n=plain(c.a[0]).split(/\s+/).length,ck=$('#lqChk',box),gap=$('.fr .gap',box);if(gap)gap.classList.add('sl');
    /* as many places as words: it is seen how long the answer is. When all are filled, the other words wait */
    const upd=()=>{if(gap)gap.innerHTML=Array.from({length:n},(_,k)=>k<sel.length?`<i class="on">${esc(c.gt[sel[k]])}</i>`:'<i></i>').join(' ');$$('[data-gt]',box).forEach(t=>{const on=sel.includes(+t.dataset.gt);t.classList.toggle('on',on);t.setAttribute('aria-pressed',on);t.disabled=!on&&sel.length>=n;});ck.disabled=sel.length<n;};
    $$('[data-gt]',box).forEach(t=>t.addEventListener('click',()=>{const i=+t.dataset.gt,k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else sel.push(i);upd();}));upd();
    ck.addEventListener('click',()=>{if(sel.length>=n)fin(judge(c,sel.map(i=>c.gt[i]).join(' ')));});srFocus(box,'.fr');return;}
  const inp=$('#lqIn',box);if(inp){focusInput(inp);const go=()=>{const v=inp.value;if(kbRuAnswer(inp,v))return;if(!v.trim()&&!c.a.some(isEmptyAns)){inp.focus();return;}fin(judge(c,v));};
    $('#lqChk',box).addEventListener('click',go);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});}
  srFocus(box,'.fr');}
document.addEventListener('keydown',e=>{if(!LSX||document.querySelector('.modal:not([hidden])')||e.target.closest&&e.target.closest('input,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;
  const b=e.key==='ArrowRight'?$('.fc.li #lsNx,.fc.flipped #lsNx',LSX.box):e.key==='ArrowLeft'?$('#lsPv',LSX.box):null;if(b){e.preventDefault();b.click();}});
