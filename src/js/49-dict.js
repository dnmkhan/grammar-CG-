/* ================= dictionary: any word of the interface, and a page to type a word =================
   Hold a word anywhere (a button, a heading, a Russian label too): the word lights up with a short translation, sliding on makes it a phrase,
   letting go opens the card. In English examples a simple tap is enough, as before.
   Data: data/dict.json = the checked words of the trainer (content/dict/*, made by the build); data/dict-base.json and data/dict-ru.json = the big
   dictionary (WikDict / Wiktionary, WordNet), loaded only when it is needed. Sources and licences: content/dict/README.md.
   Learning first: while a task waits for an answer, a Russian word is not turned into English at once, and the forms of a verb stay hidden. */
const DX={core:null,base:null,ru:null,p:{},st:[],stage:null};
const dxOn=()=>P.m.glTap!==false;
const dxYo=s=>String(s||'').toLowerCase().replace(/ё/g,'е').trim();
const dxLow=s=>String(s||'').toLowerCase().replace(/’/g,"'").trim();
function dxLoad(k){if(DX.p[k])return DX.p[k];
  const url={core:'data/dict.json',base:'data/dict-base.json',ru:'data/dict-ru.json'}[k];
  const pr=(k==='core'?Promise.resolve():dxLoad('core')).then(()=>fetchJSON(url+(k!=='core'&&window.EGU_SITE?'?v='+DX.core.bv:''))).then(j=>{
    if(k==='ru'){for(const f in j)if(j[f]&&typeof j[f]==='object')Object.setPrototypeOf(j[f],null);DX.ru=j;return;}
    j.m=new Map();for(const e of j.w)if(!j.m.has(e[0].toLowerCase()))j.m.set(e[0].toLowerCase(),e);
    if(k==='core'){j.phs=j.ph.map(p=>({p,t:p[0].split(' ')}));j.bv2={};for(const [f,[b]] of Object.entries(j.vf))(j.bv2[b]||(j.bv2[b]=[])).push(f);}
    for(const f of ['ru','inv','vf','al','ex','ipa','bv2'])if(j[f])Object.setPrototypeOf(j[f],null); // «constructor» is a word, not a method
    DX[k]=j;});
  DX.p[k]=pr;pr.catch(()=>{delete DX.p[k];});return pr;}

/* ---------- words and their forms ---------- */
const DX_POS={n:'существительное',v:'глагол',a:'прилагательное',r:'наречие',d:'определитель, местоимение',p:'предлог',c:'союз',i:'восклицание',m:'модальный глагол',x:'выражение',u:'числительное',N:'имя, название'};
const DX_IRR={is:['be','форма he / she / it'],are:['be','форма you / we / they'],am:['be','форма I'],has:['have','форма he / she / it'],does:['do','форма he / she / it'],
  children:['child','множественное число'],men:['man','множественное число'],women:['woman','множественное число'],feet:['foot','множественное число'],teeth:['tooth','множественное число'],mice:['mouse','множественное число'],people:['person','множественное число'],
  wives:['wife','множественное число'],knives:['knife','множественное число'],lives:['life','множественное число; или live с he / she / it'],leaves:['leaf','множественное число; или leave с he / she / it'],halves:['half','множественное число'],shelves:['shelf','множественное число'],diagnoses:['diagnosis','множественное число'],vertebrae:['vertebra','множественное число'],bacteria:['bacterium','множественное число'],
  dying:['die','форма на -ing'],lying:['lie','форма на -ing'],quizzes:['quiz','множественное число'],ones:['one','множественное число'],tying:['tie','форма на -ing'],worse:['bad','сравнительная степень'],worst:['bad','превосходная степень'],better:['good','сравнительная степень'],best:['good','превосходная степень'],further:['far','сравнительная степень'],farther:['far','сравнительная степень']};
/* the word itself is more usual than the old form of a verb: wound = рана, not «wind» */
const DX_SELF=new Set('wound bit ground bound born saw_ felt_ lit shone'.split(' '));
const DX_NT={"isn't":['is not','не является, не находится'],"aren't":['are not','не являются, не находятся'],"wasn't":['was not','не был'],"weren't":['were not','не были'],"don't":['do not','не (в настоящем: I don’t know — я не знаю)'],"doesn't":['does not','не (в настоящем, с he / she / it)'],"didn't":['did not','не (в прошедшем)'],"haven't":['have not','не (в перфекте, до сих пор)'],"hasn't":['has not','не (в перфекте, с he / she / it)'],"hadn't":['had not','не (раньше другого прошлого)'],"can't":['cannot','не могу, нельзя'],"couldn't":['could not','не мог, не мог бы'],"won't":['will not','не буду; отказывается'],"wouldn't":['would not','не стал бы; отказывался'],"shouldn't":['should not','не следует'],"mustn't":['must not','нельзя, запрещено'],"needn't":['need not','не нужно'],"mightn't":['might not','может быть, и не'],"daren't":['dare not','не смею'],"shan't":['shall not','не буду'],"ain't":['am / is / are not','не (очень разговорное)']};
const DX_CL={"'m":['am',['be']],"'re":['are',['be']],"'ve":['have',['have']],"'ll":['will',['will']],"'d":['had или would',['had','would','have']],"'s":['is, has или «чей?»',['be','have']]};
/* every dictionary form the word can come from: [[lemma, note]] */
function dxLemmas(w){const C=DX.core,o=[],add=(b,n)=>{if(b&&b!==w&&b.length>1&&!o.some(x=>x[0]===b)){o.push([b,n]);if(C.al[b])o.push([C.al[b],n]);}};
  if(C.al[w])add(C.al[w],'');
  if(DX_IRR[w])add(DX_IRR[w][0],DX_IRR[w][1]);
  if(C.vf[w]){const [b,f]=C.vf[w];add(b,f.includes('2')&&f.includes('3')?'2-я и 3-я форма':f.includes('3')?'3-я форма (V3)':'2-я форма, Past simple');}
  const dbl=s=>/([bdfglmnprt])\1$/.test(s)?s.slice(0,-1):'';
  if(/'s$/.test(w))add(w.slice(0,-2),'«чей?» или сокращение is / has');if(/s'$/.test(w))add(w.slice(0,-1),'«чей?»');
  if(/ies$/.test(w))add(w.slice(0,-3)+'y','S');if(/(s|x|z|ch|sh|o)es$/.test(w))add(w.slice(0,-2),'S');if(/[^s]s$/.test(w))add(w.slice(0,-1),'S');
  if(/ied$/.test(w))add(w.slice(0,-3)+'y','-ed');if(/ed$/.test(w)){const s=w.slice(0,-2);add(w.slice(0,-1),'-ed');add(s,'-ed');add(dbl(s),'-ed');}
  if(/ing$/.test(w)&&w.length>4){const s=w.slice(0,-3);add(s,'-ing');add(s+'e','-ing');add(dbl(s),'-ing');}
  for(const [e,n] of [['er','сравнительная степень'],['est','превосходная степень']])if(w.endsWith(e)&&w.length>e.length+2){const s=w.slice(0,-e.length);if(s.endsWith('i'))add(s.slice(0,-1)+'y',n);add(s,n);add(s+'e',n);add(dbl(s),n);}
  if(/ly$/.test(w)&&w.length>4){const s=w.slice(0,-2);add(s,'ly');if(s.endsWith('i'))add(s.slice(0,-1)+'y','ly');}
  return o;}
function dxNote(n,e){const has=p=>e[1].some(b=>b[0]===p);
  if(n==='S')return has('n')&&has('v')?'множественное число или форма he / she / it':has('v')?'форма he / she / it':has('n')?'множественное число':null;
  if(n==='-ed')return has('v')?'2-я и 3-я форма':null;if(n==='-ing')return has('v')?'форма на -ing':null;
  if(n==='ly')return has('a')?'наречие':null;if(/степень/.test(n))return has('a')||has('r')?n:null;return n;}
const dxNorm=(e,src)=>src==='b'?[e[0],e[2]]:e;
for(const o of [DX_IRR,DX_NT,DX_CL])Object.setPrototypeOf(o,null);
/* [{w, e:[word, blocks], src, note, form}], the best one first. ctx = {prev} helps with found / left / wound */
function dxFind(raw,prev){const w=dxLow(raw).normalize('NFD').replace(/[\u0300-\u036f]/g,''),C=DX.core,B=DX.base,o=[];if(!C||!w)return o;
  const push=(e,src,note)=>{if(e&&!o.some(x=>x.e[0]===e[0]))o.push({w:e[0],e:dxNorm(e,src),src,note:note||'',ipa:src==='b'?e[1]:C.ipa[e[0]]||''});};
  if(DX_NT[w]){const [f,t]=DX_NT[w];o.push({w,e:[w,[['x',[[t,'= '+f]],[],[],[]]]],src:'c',note:'сокращение: '+f,ipa:'',parts:f.replace('cannot','can not').split(/ \/ | /)});return o;}
  const cl=/^(.+?)('(?:m|re|ve|ll|d|s))$/.exec(w);
  if(cl&&DX_CL[cl[2]]&&(cl[2]!=="'s"||/^(it|he|she|that|there|here|what|who|where|how|let|this)$/.test(cl[1]))){const b=C.m.get(cl[1]);if(b){const f=cl[1]==='let'?'let us':cl[1]+' '+(cl[2]==="'s"?'is или has':DX_CL[cl[2]][0]);push(b,'c','сокращение: '+f.replace(/^i /,'I '));o[0].parts=[cl[1]==='i'?'I':cl[1],...(cl[1]==='let'?['us']:cl[2]==="'s"?['is','has']:DX_CL[cl[2]][0].split(' или '))];return o;}}
  const self=C.m.get(w),ph=C.ph.find(p=>p[0]===w),L=dxLemmas(w),noun=/^(a|an|the|my|your|his|her|its|our|their|this|that|some|no)$/.test(prev||'');
  if(ph)o.push({w:ph[0],e:[ph[0],[['x',ph[2],ph[3],ph[4],[]]]],src:'c',note:'',ipa:'',sep:ph[1]});
  const verb=C.vf[w]&&!DX_SELF.has(w)&&!(noun&&self&&self[1].some(b=>b[0]==='n'||b[0]==='a'));
  if(!verb)push(self,'c');
  for(const [b,n] of L){if(n==='ly'&&self)continue;const e=C.m.get(b);if(e){const t=dxNote(n,e);if(t!==null)push(e,'c',t);}}
  push(self,'c');
  if(!o.length)for(const [b,n] of L){const e=C.m.get(b);if(e){push(e,'c','форма этого слова');break;}} // questioned: the form is clear even if the use is not listed
  if(B){if(!DX_IRR[w]&&w.length>2)push(B.m.get(w),'b');if(!o.length)for(const [b,n] of L){const e=B.m.get(b);if(e){const t=dxNote(n,dxNorm(e,'b'));if(t!==null)push(e,'b',t);}}}
  if(!o.length&&/-/.test(w)){const p=w.replace(/-/g,' ');if(C.m.has(p)||C.ph.some(x=>x[0]===p)||B&&B.m.has(p))return dxFind(p);const y=/-(year-old)s?$/.exec(w);if(y)return dxFind(y[1]);}
  return o;}

/* ---------- the sentence around the word ---------- */
const DX_W=/[A-Za-zÀ-ɏ]+(?:['’-][A-Za-zÀ-ɏ]+)*|[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g;
const dxKey=s=>plain(s).toLowerCase().replace(/’/g,"'").replace(/[^a-z']+/g,' ').trim();
/* the Russian line of every sentence of the trainer: tells which meaning is meant */
function dxPairs(){if(DX.pr)return DX.pr;const m=new Map(),put=(en,ru,u)=>{if(!en||!ru)return;const k=dxKey(en);if(k&&!m.has(k))m.set(k,{ru:plain(ru),u});};
  for(const u of U){for(const p of u.p)for(const e of p.e||[])put(e[0],e[1],u.id);for(const c of u.c){if(c.y==='t')for(const a of c.a)put(a,c.f,u.id);else if(c.full&&c.ru)put(c.full,c.ru,u.id);}}
  if(typeof BLB!=='undefined')for(const b of Object.values(BLB||{})){put(b.t,b.ru);if(b.e)put(b.e[0],b.e[1]);}
  return DX.pr=m;}
const DX_RUSTOP=new Set('как что это для при или его еще уже был была было быть есть чтобы если они она оно все'.split(' '));
/* which translation stands in the Russian line? Only a full match counts, otherwise nothing is claimed */
function dxFit(blocks,ru){if(!ru)return null;const T=dxYo(ru.replace(/\([^)]*\)/g,' ')).match(/[а-я]+/g)||[];let best=null;
  const stem=x=>{x=x.replace(/(ся|сь)$/,'');const n=x.length;return x.slice(0,n<=3?n:n===4?3:Math.max(3,n-(n>7?3:2)));};
  blocks.forEach((b,bi)=>b[1].forEach((s,si)=>s[0].split(/,\s*/).forEach((t,ti)=>{const W=(dxYo(t).match(/[а-я]+/g)||[]).filter(x=>x.length>2);if(!W.length||W.length===1&&DX_RUSTOP.has(W[0]))return;
    if(!W.every(x=>{const st=stem(x);return T.some(y=>x.length<=3?y===x:y.startsWith(st)&&y.length<=x.length+3);}))return;
    const sc=W.length*4+Math.min(8,W.join('').length)/2-ti*.3-si*.2-bi*.2;if(!best||sc>best.sc)best={bi,si,ti,t,sc};})));
  return best;}
/* words of a sentence with their dictionary forms; «I've» gives two of them */
function dxTokens(en){const o=[];for(const m of String(en).matchAll(DX_W)){const w=dxLow(m[0]);if(!/^[a-z]/.test(w))continue;const at=m.index,cl=/^(.+?)('(?:m|re|ve|ll|d|s))$/.exec(w);
  const one=x=>new Set([x,...dxLemmas(x).filter(([b])=>DX.core.m.has(b)).map(([b])=>b)]);
  if(cl){o.push({w:cl[1],l:one(cl[1]),at},{w:cl[2],l:new Set([cl[2],...DX_CL[cl[2]][1]]),at});}else{const l=one(w);if(DX_NT[w])l.add(w);o.push({w,l,at});}}
  return o;}
const DX_MY=new Set(['my','your','his','her','its','our','their']);
/* expressions that hold the word: «looking forward to», «turn the light off» */
function dxExpr(en,at){const T=dxTokens(en),me=T.findIndex(t=>t.at===at);if(me<0)return[];const o=[];
  for(const {p,t} of DX.core.phs){const n=t.length;if(n<2)continue;
    for(let i=Math.max(0,me-n-2);i<=me;i++){if(!T[i]||!T[i].l.has(t[0]))continue;const hit=[i];let j=i+1,k=1;
      for(;k<n;k++,j++){const same=x=>x&&(x.w===t[k]||t[k]==='my'&&DX_MY.has(x.w)||t[k]==='your'&&DX_MY.has(x.w));
        if(!same(T[j])&&p[1]&&k===1){let g=j;while(g<=i+4&&!same(T[g]))g++;j=g<=i+4?g:j;}
        if(!same(T[j]))break;hit.push(j);}
      if(k===n&&hit.includes(me)&&!(n===2&&!p[1]&&T[j]&&DX.core.phs.some(q=>q.t.length===2&&q.t[0]===t[1]&&q.t[1]===T[j].w))&&!/[.!?]\s/.test(en.slice(T[hit[0]].at,T[hit[n-1]].at))){o.push({p,n,hit});break;}}}
  return o.sort((a,b)=>b.n-a.n);}
/* real sentences of the lessons with this word: first the topics already learnt, short ones */
function dxForms(w){if(w.length<2)return[w];const s=new Set([w]),C=DX.core,v=w.split(' ')[0],rest=w.slice(v.length);const e=v.replace(/e$/,''),y=v.replace(/y$/,'i'),d=v+v.slice(-1);
  for(const x of [v,v+'s',v+'es',y+'es',v+'d',v+'ed',y+'ed',d+'ed',v+'ing',e+'ing',d+'ing',...(C.bv2[v]||[]),...Object.keys(DX_IRR).filter(k=>DX_IRR[k][0]===v&&!/степень/.test(DX_IRR[k][1]))])s.add(x+rest);return[...s];}
function dxExamples(w,sep,skip,n=3){if(!DX.ex){DX.ex=[];const seen=new Set(),put=(en,ru,u,c)=>{const t=plain(en),k=dxKey(en);if(!ru||seen.has(k)||t.length>110||/ \/ | = |\(|_/.test(t))return;seen.add(k);DX.ex.push({t,ru:plain(ru),u,k,c});};
    for(const u of U)for(const p of u.p)for(const [en,ru] of p.e||[])put(en,ru,u.id,'');
    for(const u of U)for(const c of u.c){if(c.y==='t')put(c.a[0],c.f,u.id,c.id);else if(c.full&&c.ru)put(c.full,c.ru,u.id,c.id);}}
  const q=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),F=dxForms(w).map(q);let re;
  if(sep){const i=w.indexOf(' ');re=new RegExp('\\b(?:'+dxForms(w.slice(0,i)).map(q).join('|')+")(?: [a-z']+){0,3}? "+q(w.slice(i+1))+'\\b','i');}else re=new RegExp("(?<![\\w'-])(?:"+F.join('|')+")(?![\\w-])",'i');
  if(n===0)return re; // only the pattern: to light the word up in a sentence
  const o=[];for(const x of DX.ex){if(x.k===skip)continue;const m=re.exec(x.t);if(m)o.push(Object.assign({m},x));}
  const on=x=>P.us[x.u]&&P.us[x.u].on?0:1;return o.sort((a,b)=>on(a)-on(b)||Math.abs(a.t.length-42)-Math.abs(b.t.length-42)).slice(0,n);}

/* ---------- Russian -> English ---------- */
function dxRuLemma(w){const C=DX.core,R=DX.ru,has=x=>C.ru[x]||C.inv[x]||R&&R.r[x];if(has(w))return w;
  if(R&&R.f[w])return R.f[w];
  if(w.length<4||!R||/\s/.test(w))return'';let b='',bs=99; // «пациентами» -> «пациент»: the nearest word with the same beginning
  for(const S of [C.inv,R.r])for(const k in S){if(k.includes(' ')||k[0]!==w[0]||k[1]!==w[1]||k[2]!==w[2]||Math.abs(k.length-w.length)>3)continue;let i=3;while(i<k.length&&k[i]===w[i])i++;
    if(i<4||w.length-i>4||k.length-i>2||i<w.length*.55)continue;const s=(w.length-i)+(k.length-i)*1.2;if(s<bs){bs=s;b=k;}}
  return b;}
function dxRuList(raw){const w=dxYo(raw),l=dxRuLemma(w),C=DX.core,o=[];if(!l)return{l:'',o};
  /* the meaning with exactly this Russian word */
  const sense=bl=>{for(const b of bl)for(const s of b[1])if(s[0].split(/,\s*/).some(t=>dxYo(t.replace(/\([^)]*\)/g,''))===l))return s;return null;};
  const add=(en,g)=>{const k=dxLow(en);if(o.some(x=>x.w===k)||o.length>7)return;const e=C.m.get(k),f=e||DX.base&&DX.base.m.get(k),p=C.ph.find(x=>x[0]===k),x=f?sense(e?e[1]:f[2]):p?sense([['x',p[2]]]):null;if(!x&&!g)return;
    o.push({w:k,t:x?x[0]:l,g:g||(e||p)&&x&&x[1]||'',ipa:e?C.ipa[e[0]]||'':f?f[1]:''});};
  for(const [en,g] of C.ru[l]||[])en.forEach(x=>add(x,g||' '));(C.inv[l]||[]).forEach(x=>add(x));
  for(const p of C.ph)add(p[0]);
  const n=o.length;if(DX.ru)for(const x of DX.ru.r[l]||[])if(o.length<(n?n+2:6))add(x);
  return{l,o};}

/* ---------- the card ---------- */
/* names are kept in small letters inside, and shown as they are written */
const DX_CAP=new Set('i monday tuesday wednesday thursday friday saturday sunday january february march april may_ june july august september october november december english russian kazakh kazakhstani american french german italian spanish chinese japanese korean turkish dutch british canadian arab european englishman frenchman kazakhstan russia britain england america france germany italy spain china japan korea netherlands kyrgyzstan uzbekistan canada mexico egypt europe asia africa london paris moscow almaty astana shymkent istanbul everest himalayas sahara pacific celsius nauryz christmas'.split(' ')),DX_UP=new Set('ecg mri ct cbc dna uv tv pc id usa uk uae'.split(' ')),DX_T1={__proto__:null,mr:'Mr',mrs:'Mrs',dr:'Dr'};
const dxCap=w=>DX_UP.has(w)?w.toUpperCase():DX_T1[w]||(DX_CAP.has(w)?w[0].toUpperCase()+w.slice(1):w);
const dxLen=w=>{const n=Math.max(...w.split(' ').map(x=>x.length));return n>17?'xl':n>12?'l':'';}; // a long word stays on one line
const dxHi=(t,m)=>esc(t.slice(0,m.index))+'<mark>'+esc(m[0])+'</mark>'+esc(t.slice(m.index+m[0].length));
const dxChip=w=>`<button class="dx-c" type="button" lang="en" data-dxw="${esc(w)}">${esc(dxCap(w))}</button>`;
const dxSrc=src=>src==='b'?'<p class="dx-src">Из большого словаря: Wiktionary, WordNet</p>':'';
function dxSaved(w,tr,ctx,u){const h=!!glFind(w),many=/\s/.test(w)&&!dxFind(w).length;return `<button class="btn ${h?'':'pri'}" type="button" data-dxsave="${esc(w)}" data-tr="${esc(tr)}" data-ctx="${esc(ctx||'')}" data-u="${esc(u||'')}">${h?IC.ok+'В твоих словах':many?'Учить фразу':/\s/.test(w)?'Учить выражение':'Учить слово'}</button>`;}
function dxEnHTML(v){const F=dxFind(v.w,v.prev),f=F[v.alt||0];if(!f)return'';
  const c=v.ctx,bl=f.e[1],ru=c&&c.ru,fit=dxFit(bl,ru),X=c&&!v.alt?dxExpr(c.en,c.at):[];
  /* an expression is the meaning here only if the Russian line says so */
  const xs=X.map(x=>({x,f:dxFit([['x',x.p[2]]],ru)})),sure=xs.find(x=>x.f),x0=sure||xs[0];
  const s0=fit?bl[fit.bi][1][fit.si]:bl[0][1][0],many=bl.reduce((n,b)=>n+b[1].length,0)>1,quiet=v.quiet;
  const top=sure?sure.f.t:fit?fit.t:s0[0],tr0=sure?sure.x.p[2][sure.f.si][0]:s0[0],hw=sure?sure.x.p[0]:f.w;
  const vb=bl.some(b=>b[0]==='v')&&VERBS.find(q=>q.v1===f.w),low=dxLow(v.w);
  let h=`<div class="dx-h ${dxLen(f.w)}"><h2 lang="en" id="dxT">${esc(dxCap(f.w))}</h2></div>`+dxVoice(f.w,f.ipa);
  if(f.note&&low!==f.w.toLowerCase()||f.parts||/^сокращ/.test(f.note))h+=`<p class="dx-nt"><b lang="en">${esc(v.w)}</b> — ${esc(f.note||'другое написание')}</p>`;
  const pn=b=>DX_POS[b[0]]||'',lead=sure||fit||!many,rest=bl.map((b,bi)=>[b,b[1].map((s,si)=>[s,si]).filter(([s,si])=>!(fit&&!sure&&fit.bi===bi&&fit.si===si)),bi]).filter(x=>x[1].length);
  const gl=t=>t?`<small${/^[ -~’“”—…éï]+$/.test(t)?' lang="en"':''}>${esc(t)}</small>`:'';
  if(lead)h+=`<p class="dx-top">${esc(top)}${sure?gl(sure.x.p[2][sure.f.si][1]):gl(s0[1])+(f.parts||f.sep!=null||rest.length&&many?'':gl(pn(bl[fit?fit.bi:0])))}</p>`;
  /* every meaning with its own sentences: written for the dictionary, else one of the lessons that fits */
  const own=f.src==='c'&&DX.core.ex[f.w]||[],re=dxExamples(f.w,f.sep,'',0),shown=new Set(c?[dxKey(c.en)]:[]),pool=quiet||f.parts?[]:dxExamples(f.w,f.sep,c&&dxKey(c.en),150);
  const flat=(bi,si)=>bl.slice(0,bi).reduce((n,b)=>n+b[1].length,0)+si;
  const line=(en,r)=>{const m=re.exec(en);return `<div class="dx-e"><div><p lang="en">${m?dxHi(en,m):esc(en)}</p><p class="ru">${esc(r)}</p></div>${dxSpk(en)}</div>`;};
  const exOf=(bi,si,n)=>{if(quiet||f.parts)return'';const k=flat(bi,si),A=own.filter(x=>x[0]===k).map(x=>[x[1],x[2]]);
    if(A.length<n)for(const x of pool){if(A.length>=n)break;if(shown.has(x.k))continue;const q=dxFit(bl,x.ru);if(q&&q.bi===bi&&q.si===si||!many)A.push([x.t,x.ru]);}
    return A.slice(0,n).map(x=>{shown.add(dxKey(x[0]));return line(x[0],x[1]);}).join('');};
  if(lead&&!sure)h+=exOf(fit?fit.bi:0,fit?fit.si:0,many?2:3);
  if(sure){const x=dxExamples(sure.x.p[0],sure.x.p[1],dxKey(c.en),2);if(!quiet)h+=x.map(y=>{shown.add(y.k);return `<div class="dx-e"><div><p lang="en">${dxHi(y.t,y.m)}</p><p class="ru">${esc(y.ru)}</p></div>${dxSpk(y.t)}</div>`;}).join('');}
  if(c&&!quiet&&(c.en.match(/[A-Za-z]+/g)||[]).length>2)h+=`<button class="dx-sen" type="button" data-dxsen><b lang="en">${esc(c.en)}</b><span>Перевод и озвучка всего предложения</span></button>`;
  if(sure)h+=`<p class="dx-here">Здесь это выражение <button class="dx-c" type="button" lang="en" data-dxw="${esc(hw)}">${esc(hw)}</button></p>`;
  
  if(f.parts)h+=`<div class="dx-cs">${f.parts.map(dxChip).join('')}</div>`;
  if(vb&&!quiet)h+=`<p class="dx-vf" lang="en"><b>${esc(vb.v1)}</b><b>${esc(vb.v2)}</b><b>${esc(vb.v3)}</b></p>`;
  if(x0&&!sure)h+=`<p class="dx-here">Бывает выражение <button class="dx-c" type="button" lang="en" data-dxw="${esc(x0.x.p[0])}">${esc(x0.x.p[0])}</button> <span>${esc(x0.x.p[2][0][0])}</span></p>`;
  if(many&&rest.length)h+=`<div class="dx-ss">${lead?`<h3>${sure?`Само слово <span lang="en">${esc(f.w)}</span>`:'Другие значения'}</h3>`:''}${rest.map(([b,S,bi])=>`<section>${pn(b)?`<h4>${pn(b)}</h4>`:''}<ol class="${S.length<2?'one':''}">${S.map(([s,si])=>`<li><b>${esc(s[0])}</b>${gl(s[1])}${exOf(bi,si,1)}</li>`).join('')}</ol></section>`).join('')}</div>`;
  const uses=bl.flatMap(b=>b[4]||[]);
  if(uses.length&&!quiet)h+=`<div class="dx-b"><h3>С какими словами</h3><dl>${uses.map(u=>`<div><dt lang="en">${esc(u[0])}</dt><dd>${esc(u[1])}</dd></div>`).join('')}</dl></div>`;
  const ex=pool.filter(x=>!shown.has(x.k)).slice(0,2);
  if(ex.length)h+=`<div class="dx-b"><h3>Ещё из уроков</h3>${ex.map(x=>line(x.t,x.ru)).join('')}</div>`;
  const syn=[...new Set(bl.flatMap(b=>b[2]||[]))].slice(0,8),ant=[...new Set(bl.flatMap(b=>b[3]||[]))].slice(0,6);
  if(syn.length)h+=`<div class="dx-b"><h3>Синонимы</h3><div class="dx-cs">${syn.map(dxChip).join('')}</div></div>`;
  if(ant.length)h+=`<div class="dx-b"><h3>Антонимы</h3><div class="dx-cs">${ant.map(dxChip).join('')}</div></div>`;
  const also=F.map((x,i)=>[x,i]).filter(([x,i])=>i!==(v.alt||0)&&x.w!==hw).slice(0,3);
  if(also.length)h+=`<div class="dx-b"><h3>Это может быть и другое слово</h3><div class="dx-cs">${also.map(([x,i])=>`<button class="dx-c" type="button" data-dxalt="${i}"><b lang="en">${esc(x.w)}</b> ${esc(x.e[1][0][1][0][0].split(',')[0])}</button>`).join('')}</div></div>`;
  if(quiet)h+='<p class="dx-src">Формы и примеры откроются после ответа на задание.</p>';
  h+=dxSrc(f.src)+'<div class="dx-ai" id="dxAi" hidden></div>';
  const n=dxCount(hw);
  h+=`<div class="dx-a">${n>=3&&!glFind(hw)&&!f.parts?`<p>Ты открываешь это слово уже ${n}-й раз. Сохрани его, и оно вернётся на повторение.</p>`:''}${f.parts?'':dxSaved(hw,tr0,c?c.en:own[0]?own[0][1]:ex[0]?ex[0].t:'',c?c.u:'')}${SMP.api&&!quiet&&!f.parts?`<button class="btn" type="button" data-dxai="${esc(sure?hw:f.w)}">${c?'Объяснить здесь':'Ещё примеры'}</button>`:''}</div>`;
  return h;}
function dxRuHTML(v){const {l,o}=dxRuList(v.w);if(!o.length)return'';const w=dxYo(v.w);
  return `<div class="dx-h ${dxLen(l)}"><h2 id="dxT">${esc(l===w?v.w.toLowerCase():l)}</h2></div>${l!==w?`<p class="dx-nt"><b>${esc(v.w)}</b> — форма этого слова</p>`:''}
   <div class="dx-r">${o.map(x=>`<div><button type="button" data-dxw="${esc(x.w)}"><b lang="en">${esc(dxCap(x.w))}</b>${x.ipa?`<span class="dx-ipa">/${esc(x.ipa)}/</span>`:''}<span>${esc(x.t)}</span>${x.g&&!/^[ -~]+$/.test(x.g)?`<small>${esc(x.g)}</small>`:''}</button>${dxSpk(x.w)}</div>`).join('')}</div>`;}
/* a phrase: a ready expression, else the known line of the lesson, else word by word */
function dxPhHTML(v){const t=v.w,en=/[A-Za-z]/.test(t),k=dxYo(t),pr=en&&!v.quiet&&dxPairs().get(dxKey(t)),ui=!en&&DX.core.ru[k];
  let h=`<div class="dx-h ph"><h2 id="dxT" ${en?'lang="en"':''}>${esc(t)}</h2></div>${en?dxVoice(t):''}`;
  const good=pr?pr.ru:ui?ui.map(x=>x[0].join(', ')).join('; '):'';h+=good?`<p class="dx-top" ${ui?'lang="en"':''}>${esc(good)}</p>${ui?dxVoice(good):''}`:v.quiet?'<p class="dx-nt">Перевод всей фразы откроется после ответа на задание.</p>':'<p class="dx-nt" id="dxTr" role="status"></p>';
  if(!good&&!v.quiet&&v.ctx&&v.ctx.ru&&!dxIsRu(t))h+=`<p class="dx-nt">Всё предложение: ${esc(v.ctx.ru)}</p>`;
  const W=[...new Set(((/\s/.test(t)?t:t.replace(/-/g,' ')).match(DX_W)||[]))].slice(0,12),R=W.map(w=>{if(/[A-Za-z]/.test(w)){const f=dxFind(w)[0];return[w,!f?'':f.parts?f.note.replace('сокращение: ','= '):f.e[1][0][1][0][0],f&&f.w];}const r=dxRuList(w).o[0];return[w,r?dxCap(r.w):'',r&&w];});
  h+=`<div class="dx-b"><h3>По словам</h3><div class="dx-r">${R.map(([w,tr])=>`<div><button type="button" data-dxw="${esc(w)}"><b ${/[A-Za-z]/.test(w)?'lang="en"':''}>${esc(w)}</b><span>${esc(tr||'нет в словаре')}</span></button></div>`).join('')}</div></div><div class="dx-ai" id="dxAi" hidden></div>
   <div class="dx-a">${en?dxSaved(t,good,v.ctx?v.ctx.en:'',v.ctx?v.ctx.u:''):''}<button class="btn" type="button" data-dxcp="${esc(t)}">Копировать</button></div>`;
  return h;}
/* the text of a view, or '' when the word is not there */
function dxHTML(v){return v.k==='ph'?dxPhHTML(v):v.k==='ru'?dxRuHTML(v):dxEnHTML(v);}
function dxNone(v){const cap=/^[A-Z][a-z]/.test(v.w);return `<div class="dx-h ${dxLen(v.w)}"><h2 id="dxT" ${v.k==='en'?'lang="en"':''}>${esc(v.w)}</h2></div>${v.k==='en'?dxVoice(v.w):''}${cap?'<p class="dx-nt">Похоже на имя или название.</p><p class="dx-nt" id="dxTr" role="status" data-ask><button class="lnk" type="button" data-dxtry>Перевести онлайн</button></p>':'<p class="dx-nt" id="dxTr" role="status"></p><p class="dx-nt">Этого слова нет в словаре, перевод сделан онлайн.</p>'}<div class="dx-ai" id="dxAi" hidden></div>
  <div class="dx-a">${SMP.api&&!v.quiet?`<button class="btn pri" type="button" data-dxai="${esc(v.w)}">Спросить ${esc(aiName())}</button>`:''}${v.k==='en'?dxSaved(v.w,'','',''):''}</div>`;}
/* draws a view into a box; the big dictionary is fetched only when the checked words are not enough */
function dxDraw(box,v,done){const id=box.dxv=(box.dxv||0)+1,live=()=>box.dxv===id&&box.isConnected;
  const put=h=>{box.innerHTML=h;dxTrFill(box,v);if(done)done();};
  if(v.gate){put(`<div class="dx-h ${dxLen(v.w)}"><h2 id="dxT">${esc(v.w)}</h2></div><p class="dx-top sm">Сначала попробуй вспомнить сам</p><p class="dx-nt">Этот перевод — часть ответа. Попытка, даже с ошибкой, запоминается лучше готового ответа.</p><div class="dx-a"><button class="btn pri" type="button" data-dxx>Вернуться к заданию</button><button class="btn" type="button" data-dxgo>Всё равно показать</button></div>`);return;}
  const need=v.k==='ru'||v.k==='ph'&&/[А-Яа-яЁё]/.test(v.w)?['core','base','ru']:v.k==='ph'?['core','base']:['core'];
  const wait=!DX.core||v.k!=='en'&&need.some(k=>!DX[k]);
  if(wait&&!(DX.core&&v.k==='ru'&&dxRuList(v.w).o.length>1))box.innerHTML=`<div class="dx-h ${dxLen(v.w)}"><h2 id="dxT">${esc(v.w)}</h2></div><p class="dx-nt" role="status"><span class="spin"></span> Ищу в словаре…</p>`;
  else{const h=dxHTML(v);if(h){put(h);if(!wait)return;}}
  const fail=()=>{if(!live())return;const h=DX.core?dxHTML(v):'';if(h)return put(h);put(`<div class="dx-h ${dxLen(v.w)}"><h2 id="dxT">${esc(v.w)}</h2></div><p class="dx-top sm">Словарь не загрузился</p><p class="dx-nt">${navigator.onLine===false?'Нет интернета. Слова уроков откроются без сети после первой загрузки словаря.':'Проверь интернет и попробуй ещё раз.'}</p><div class="dx-a"><button class="btn pri" type="button" data-dxre>Попробовать ещё раз</button></div>`);};
  Promise.all(need.map(dxLoad)).then(()=>{if(!live())return;const h=dxHTML(v);if(h)return put(h);
    if(v.k==='en'&&!DX.base){box.innerHTML=`<div class="dx-h ${dxLen(v.w)}"><h2 id="dxT" lang="en">${esc(v.w)}</h2></div><p class="dx-nt" role="status"><span class="spin"></span> Ищу в большом словаре…</p>`;return dxLoad('base').then(()=>{if(live())put(dxHTML(v)||(/[a-z]-[a-z]/i.test(v.w)?dxPhHTML(v):dxNone(v)));});}
    if(v.k==='en'&&/[a-z]-[a-z]/i.test(v.w))return put(dxPhHTML(v));
    put(dxNone(v));}).catch(fail);}
async function dxAsk(box,v,w){const o=$('#dxAi',box);if(!o)return;const c=v&&v.ctx;o.hidden=false;o.innerHTML=`<span class="spin"></span> ${esc(aiName())} думает…`;
  try{const j=await SMP.api.json(`You help a Russian-speaking learner of British English (level A2–B1, medical student) with one word or expression.\nWord: ${JSON.stringify(w)}\n${c?`It stands in this sentence: ${JSON.stringify(c.en)}\n`:''}Reply with only JSON: {"tr":"exact Russian translation${c?' that fits this sentence':''}, 1–6 words","why":"1–2 short sentences in Russian: what it means and how it differs from a similar word","ex":[["short natural English sentence, level A2–B1, where the meaning is clear from the situation","its Russian translation"]]}. Give 3 examples${c?' with the same meaning as in the sentence':', for the most usual meanings'}.`,{modelTier:'quick',cache:true});
    if(!j||typeof j.tr!=='string')throw{code:'invalid_json'};if(!o.isConnected)return;const E=(Array.isArray(j.ex)?j.ex:[]).filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string').slice(0,3);
    o.innerHTML=`<b>${esc(j.tr.slice(0,120))}</b><p>${esc(String(j.why||'').slice(0,400))}</p>${E.map(x=>`<div class="dx-e"><div><p lang="en">${esc(x[0].slice(0,200))}</p><p class="ru">${esc(x[1].slice(0,250))}</p></div>${dxSpk(x[0].slice(0,200))}</div>`).join('')}<small>Ответ ${esc(aiName())}, не словаря</small>`;
    const s=$('[data-dxsave]',box);if(s&&!s.dataset.tr)s.dataset.tr=j.tr.slice(0,60);const q=$('[data-dxai]',box);if(q)q.remove();o.scrollIntoView({block:'nearest',behavior:'smooth'});}
  catch(e){if(o.isConnected)o.textContent=smpErr(e);}}
/* what was looked up lately; stays on this device */
const DX_RC='egu5.dict.recent';
function dxRecent(){try{const a=JSON.parse(localStorage.getItem(DX_RC)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x[0]==='string'):[];}catch(e){return[];}}
const dxCount=w=>(dxRecent().find(x=>x[0]===w)||[0,0])[1];
function dxLog(w){const a=dxRecent(),i=a.findIndex(x=>x[0]===w),n=i>=0?a.splice(i,1)[0][1]:0;a.unshift([w,n+1]);try{localStorage.setItem(DX_RC,JSON.stringify(a.slice(0,60)));}catch(e){}}
function dxLogView(v){if(v.gate||v.k==='ph')return;if(v.k==='ru'){if(DX.core&&dxRuLemma(dxYo(v.w)))dxLog(dxRuLemma(dxYo(v.w)));return;}const f=DX.core&&dxFind(v.w,v.prev)[0];if(f)dxLog(f.w);}

/* ---------- the sheet (phone) / the window at the word (computer) ---------- */
function dxBox(){let o=$('#dx');if(o)return o;o=document.createElement('div');o.id='dx';o.className='modal dx';o.hidden=true;
  o.innerHTML=`<div class="dx-in" id="dxIn" role="dialog" aria-modal="true" aria-labelledby="dxT" tabindex="-1"><div class="dx-bar"><button class="dx-x" type="button" data-dxback aria-label="Назад" hidden>${icn('back')}</button><i aria-hidden="true"></i><button class="dx-x" type="button" data-dxx aria-label="Закрыть">${IC.x}</button></div><div class="dx-m" id="dxM"></div></div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{if(e.target===o)dxClose();});
  dxBind($('#dxM'),v=>dxPush(v),()=>DX.st[DX.st.length-1]);
  $('[data-dxback]',o).addEventListener('click',()=>{DX.st.pop();dxShow();});$('.dx-bar [data-dxx]',o).addEventListener('click',dxClose);
  /* the sheet goes away when its top is pulled down */
  const p=$('#dxIn');let y0=null,d=0;const wide=()=>matchMedia('(min-width:700px)').matches;
  p.addEventListener('touchstart',e=>{y0=!wide()&&(p.querySelector('.dx-bar').contains(e.target)||$('#dxM').scrollTop<=0)?e.touches[0].clientY:null;d=0;},{passive:true});
  p.addEventListener('touchmove',e=>{if(y0==null)return;d=e.touches[0].clientY-y0;if(d>0&&$('#dxM').scrollTop<=0){e.preventDefault();p.style.transform=`translateY(${d}px)`;}else if(d<0)y0=null;},{passive:false});
  const end=()=>{if(y0==null)return;y0=null;p.style.transform='';if(d>90)dxClose();};p.addEventListener('touchend',end);p.addEventListener('touchcancel',()=>{y0=null;p.style.transform='';});
  o.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=$$('button:not([hidden]),a[href]',p);if(!f.length)return;const a=f[0],z=f[f.length-1],ae=document.activeElement;if(e.shiftKey?(ae===a||ae===p):ae===z){e.preventDefault();(e.shiftKey?z:a).focus();}});
  return o;}
/* buttons of a card: the same for the sheet and for the page */
function dxBind(box,open,cur){box.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button');if(!t||!box.contains(t))return;const d=t.dataset,v=cur();
  if(d.dxw!=null)open(dxView(d.dxw));
  else if('dxsen' in d)open({k:'ph',w:v.ctx.en,ctx:v.ctx});
  else if('dxtry' in d)dxTrFill(box,v,1);
  else if(d.dxalt!=null)open(Object.assign({},v,{alt:+d.dxalt}));
  else if('dxx' in d)dxClose();
  else if('dxgo' in d){v.gate=0;dxShow();}
  else if('dxre' in d)dxDraw(box,v);
  else if(d.dxai!=null)dxAsk(box,v,d.dxai);
  else if(d.dxcp!=null){(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(d.dxcp):Promise.reject()).then(()=>{t.textContent='Скопировано';},()=>{t.textContent='Не получилось';});}
  else if(d.dxsave!=null){const w=d.dxsave;if(glFind(w)){if(Date.now()-(+d.at||0)<900)return;if(busyNow()){toast('Уже в твоих словах');return;}dxClose(); /* the second tap of a double tap, or a running task: stay here */ if(location.hash!=='#glossary')location.hash='#glossary';return;}
    d.at=Date.now();glSave({w,tr:d.tr,ctx:d.ctx,u:d.u});t.classList.remove('pri');t.innerHTML=IC.ok+'В твоих словах';const n=t.parentNode.querySelector('p');if(n)n.remove();const l=$('#srLive');if(l)l.textContent=`«${w}» сохранено`;if(VIEW.r==='glossary'&&!GD)glDraw();}});}
const dxView=(w,o)=>Object.assign({k:/[А-Яа-яЁё]/.test(w)?/\s/.test(w.trim())&&!(DX.core&&(DX.core.ru[dxYo(w)]||DX.core.inv[dxYo(w)]))?'ph':'ru':/\s/.test(w.trim())&&DX.core&&!dxFind(w).length?'ph':'en',w:w.trim()},o||{});
function dxOpen(v,rect){const o=dxBox();if(o.hidden){dxOpen.ret=document.activeElement;DX.rect=rect||null;DX.st=[];}
  dxPush(v);}
function dxPush(v){const l=DX.st[DX.st.length-1];if(l&&l.quiet)v.quiet=1;DX.st.push(v);if(DX.st.length>30)DX.st.shift();dxShow(1);}
function dxShow(log){const o=dxBox(),v=DX.st[DX.st.length-1],m=$('#dxM');if(!v)return dxClose();const was=o.hidden;o.hidden=false;$('[data-dxback]',o).hidden=DX.st.length<2;
  let n=0;dxDraw(m,v,()=>{if(!n++&&log){dxLogView(v);}dxPlace();});m.scrollTop=0;dxPlace();
  if(was)try{$('#dxIn').focus({preventScroll:true});}catch(e){}}
function dxPlace(){const p=$('#dxIn'),r=DX.rect;p.style.left=p.style.top='';if(!r||!matchMedia('(min-width:700px)').matches){p.classList.remove('at');return;}
  p.classList.add('at');const w=p.offsetWidth,h=p.offsetHeight,W=window.innerWidth,H=window.innerHeight;
  const top=r.bottom+10+h<H-8?r.bottom+10:r.top-10-h>8?r.top-10-h:Math.max(8,H-h-8),side=top<r.bottom&&top+h>r.top; // no room above or below: beside the word
  p.style.top=Math.round(top)+'px';p.style.left=Math.round(side?(r.right+12+w<W-8?r.right+12:Math.max(8,r.left-12-w)):Math.max(8,Math.min(r.left-12,W-w-8)))+'px';}
function dxClose(){const o=$('#dx');if(!o||o.hidden)return;o.hidden=true;DX.st=[];dxMark();const r=dxOpen.ret;dxOpen.ret=null;
  if(r&&r!==document.body&&document.contains(r)&&(matchMedia('(hover:hover)').matches||!/^(input|textarea)$/i.test(r.tagName)))try{r.focus({preventScroll:true});}catch(e){}}
document.addEventListener('keydown',e=>{const o=$('#dx');if(!o||o.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dxClose();}},true);
window.addEventListener('hashchange',dxClose);window.addEventListener('resize',()=>{const o=$('#dx');if(o&&!o.hidden)dxPlace();});

/* ---------- which word is under the finger ---------- */
const DX_NO='#twS,input,textarea,select,[contenteditable],[data-nohold],[role=slider],canvas';
/* the line of text around a point: all text of the nearest block, with a map back to its nodes */
function dxHit(x,y){const el=document.elementFromPoint(x,y);if(!el||el.closest(DX_NO))return null;
  const inR=(r,p)=>x>=r.left-p&&x<=r.right+p&&y>=r.top-p&&y<=r.bottom+p,rg=document.createRange();
  const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let nd=null,k=0;
  while(k++<1500&&tw.nextNode()){const t=tw.currentNode;if(!/[A-Za-zА-Яа-яЁё]/.test(t.data))continue;rg.selectNodeContents(t);if([...rg.getClientRects()].some(r=>inR(r,3))){nd=t;if(!t.parentNode.closest('.sr-only'))break;}}
  if(!nd)return null;
  let b=nd.parentNode;while(b.parentElement&&/^inline$/.test(getComputedStyle(b).display))b=b.parentElement;
  const map=[];let s='';const w2=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let last=null;
  const blk=n=>{let q=n.parentNode;while(q!==b&&/^inline$/.test(getComputedStyle(q).display))q=q.parentElement;return q;};
  while(w2.nextNode()){const t=w2.currentNode,q=blk(t);if(t.parentNode.closest('.sr-only,del')&&t!==nd)continue;if(last&&q!==last)s+=q.classList.contains('gap')||last.classList.contains('gap')?' ':'\n';last=q;map.push([t,s.length]);s+=t.data;}
  const box={b,s,map},range=(a,z)=>{const r=document.createRange(),at=(i,end)=>{for(let j=map.length-1;j>=0;j--)if(end?i>map[j][1]:i>=map[j][1])return[map[j][0],Math.min(i-map[j][1],map[j][0].data.length)];return[map[0][0],0];};const [n1,o1]=at(a),[n2,o2]=at(z,1);r.setStart(n1,o1);r.setEnd(n2,o2);return r;};
  box.range=range;
  for(const m of s.matchAll(DX_W)){const R=[...range(m.index,m.index+m[0].length).getClientRects()].filter(r=>r.width);if(R.some(r=>inR(r,4)))return{box,a:m.index,z:m.index+m[0].length};}
  return null;}
function dxCtx(h){const {s,b}=h.box,ln=s.lastIndexOf('\n',h.a-1)+1,le=s.indexOf('\n',h.a),L=s.slice(ln,le<0?s.length:le),off=h.a-ln;
  const mk=(t,at)=>{const lead=t.length-t.trimStart().length,p=dxPairs().get(dxKey(t));return{en:t.replace(/\s/g,' ').trim(),at:at-lead,ru:p?p.ru:'',u:p&&p.u||''};};
  let c=mk(L,off);if(!c.ru){let i=0;for(const m of L.matchAll(/[^.!?]+(?:[.!?]+["”»']*|$)\s*/g)){if(off>=m.index&&off<m.index+m[0].length){const d=mk(m[0],off-m.index);if(d.ru||L.length>140)c=d;break;}i++;}}
  if((c.en.match(/[A-Za-z]+/g)||[]).length<2||c.en.length>240||(c.en.match(/[А-Яа-яЁё]/g)||[]).length>c.en.length/3)return null;
  if(!c.u){const card=SESS&&SESS.queue&&CARD[SESS.queue[SESS.pos]]||QZ&&QZ.items&&CARD[QZ.items[QZ.i]];c.u=VIEW.r==='unit'?VIEW.uid:card&&card.u||'';}
  if(!c.ru){const q=b.closest('.fc.flipped');const r=q&&$('.fr-ru',q);if(r)c.ru=r.textContent;}
  return c;}
/* a task that still waits for an answer: forms and lesson examples could give it away */
const dxTask=b=>!!(b.closest('.fc:not(.flipped)')&&!$('.ap-en:not(.ap-hid)',b.closest('.fc'))||b.closest('.sit-t.cur')&&$('#sitIn')||b.closest('.tw-ru')&&!TW.open||[...$$('.ls-q-fb[hidden]')].some(f=>f.parentNode.contains(b))||b.closest('.lc:not([data-d]),.we[data-we]:not([data-d]),.pre-q:not([data-d])'));
/* its Russian line that has to be said in English: not translated at once */
const dxGate=b=>dxTask(b)&&!!b.closest('.fr,.ruh,.sit-t,.tw-ru');
function dxOpenHit(h){const t=h.box.s.slice(h.a,h.z).replace(/\s+/g,' ').trim(),r=h.box.range(h.a,h.z).getBoundingClientRect(),b=h.box.b;
  const task=dxTask(b),ru=/[А-Яа-яЁё]/.test(t);
  if(ru){const lab=h.box.s.replace(/\s+/g,' ').trim(),v={k:/\s/.test(t)?'ph':'ru',w:t,quiet:task?1:0,gate:dxGate(b)?1:0};
    if(v.k==='ru'&&/\s/.test(lab)&&DX.core&&DX.core.ru[dxYo(lab)])Object.assign(v,{k:'ph',w:lab}); // a label of the interface is one expression: «Слабые места»
    return dxOpen(v,r);}
  if(/\s/.test(t)){return dxOpen(dxView(t,{quiet:task?1:0,ctx:task?null:dxCtx(h)}),r);}
  const c=dxCtx(h),pv=/([A-Za-z]+)\s+$/.exec(h.box.s.slice(Math.max(0,h.a-20),h.a));
  dxOpen({k:'en',w:t.replace(/’/g,"'"),ctx:c,prev:pv?pv[1].toLowerCase():'',quiet:task?1:0},r);}
/* the light on the word, and the short translation over the finger */
function dxMark(h){let o=$('#dxHl');if(!h){if(o)o.remove();return;}if(!o){o=document.createElement('div');o.id='dxHl';o.setAttribute('aria-hidden','true');document.body.appendChild(o);}o.className='';
  const R=[...h.box.range(h.a,h.z).getClientRects()].filter(r=>r.width>1),t=h.box.s.slice(h.a,h.z).replace(/\s+/g,' ').trim();if(!R.length)return;
  let s='';if(DX.core&&!(h.gate)){dxAud(); if(/\s/.test(t)){const p=/[A-Za-z]/.test(t)&&(dxFind(t)[0]);s=p?p.e[1][0][1][0][0]:'';}else if(/[A-Za-z]/.test(t)){const f=dxFind(t)[0];if(f){const c=dxCtx(h),k=dxFit(f.e[1],c&&c.ru);s=k?k.t:f.e[1][0][1][0][0];}}else{const r=dxRuList(t).o[0];s=r?r.w:'';}}
  o.innerHTML=R.map(r=>`<i style="left:${r.left-3}px;top:${r.top-1}px;width:${r.width+6}px;height:${r.height+2}px"></i>`).join('')+(s?`<b>${esc(s)}</b>`:'');
  const b=$('b',o);if(b){const w=b.offsetWidth,y=Math.min(...R.map(r=>r.top))-b.offsetHeight-10;b.style.left=Math.round(Math.max(8,Math.min(R[0].left+R[0].width/2-w/2,window.innerWidth-w-8)))+'px';b.style.top=Math.round(y>8?y:Math.max(...R.map(r=>r.bottom))+34)+'px';}}
/* the card is open: only the light stays, under the card */
function dxCalm(){const o=$('#dxHl');if(!o)return;if(matchMedia('(min-width:700px)').matches&&!$('#dx:not([hidden])')){o.className='bk';const b=$('b',o);if(b)b.remove();}else o.remove();}
(()=>{let s=null,skip=0;const HOLD=380;
  const stop=()=>{if(s){clearTimeout(s.t);if(s.h)dxMark();s=null;}};
  document.addEventListener('pointerdown',e=>{skip=0;stop();if(!dxOn()||!e.isPrimary||e.button||!e.target.closest||e.target.closest(DX_NO))return;
    dxLoad('core').catch(()=>{});
    const q=s={x:e.clientX,y:e.clientY,id:e.pointerId,m:e.pointerType==='mouse'};
    q.t=setTimeout(()=>{if(s!==q)return;const h=dxHit(q.x,q.y);if(!h){s=null;return;}
      if(q.m&&String(window.getSelection()).trim()){s=null;return;} // a text is being selected with the mouse
      const b=h.box.b;h.gate=/[А-Яа-яЁё]/.test(h.box.s.slice(h.a,h.z))&&dxGate(b);q.h=h;q.a=h.a;q.z=h.z;dxMark(h);},HOLD);},true);
  document.addEventListener('pointermove',e=>{const q=s;if(!q||e.pointerId!==q.id)return;
    if(!q.h){if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>(q.m?5:10))stop();return;}
    const h=dxHit(e.clientX,e.clientY);if(!h||h.box.b!==q.h.box.b)return;const a=Math.min(q.a,h.a),z=Math.max(q.z,h.z);if(a!==q.h.a||z!==q.h.z){q.h.a=a;q.h.z=z;dxMark(q.h);}},true);
  document.addEventListener('pointerup',e=>{const q=s;if(!q||e.pointerId!==q.id)return;clearTimeout(q.t);s=null;if(!q.h)return;skip=Date.now();
    try{window.getSelection().removeAllRanges();}catch(x){}
    const h=q.h,go=()=>{dxCalm();dxOpenHit(h);};setTimeout(go,0);},true);
  document.addEventListener('pointercancel',stop,true);
  window.addEventListener('scroll',()=>{if(s&&!s.h)stop();else if(!s)dxMark();},{passive:true,capture:true});
  /* the finger let go of a button after a hold: the button is not pressed */
  window.addEventListener('click',e=>{if(skip&&Date.now()-skip<700){skip=0;e.preventDefault();e.stopImmediatePropagation();}},true);
  document.addEventListener('touchmove',e=>{if(s&&s.h&&e.cancelable)e.preventDefault();},{passive:false});
  document.addEventListener('selectstart',e=>{if(s&&s.h)e.preventDefault();});
  document.addEventListener('contextmenu',e=>{if(s&&!s.m&&dxOn()&&!e.target.closest(DX_NO))e.preventDefault();},true);
  /* English in examples: one tap. Anywhere on a computer: a double click */
  document.addEventListener('click',e=>{if(!dxOn()||!e.target.closest||!e.target.closest(GL_SEL)||e.target.closest('button,a,input,textarea,#dx')||String(window.getSelection()).trim())return;
    const h=dxHit(e.clientX,e.clientY);if(h&&/[A-Za-z]{2}/.test(h.box.s.slice(h.a,h.z))){dxMark(h);dxCalm();dxOpenHit(h);}});
  document.addEventListener('dblclick',e=>{if(!dxOn()||!matchMedia('(hover:hover)').matches||e.target.closest('button,a,label,#dx,'+DX_NO))return;const h=dxHit(e.clientX,e.clientY);if(h){window.getSelection().removeAllRanges();dxMark(h);dxCalm();dxOpenHit(h);}});
})();
/* while the finger can hold a word, the phone must not start its own selection */
function dxSync(){document.documentElement.classList.toggle('dx-on',dxOn());}
function dxInit(){dxSync();const f=()=>dxLoad('core').catch(()=>{});(window.requestIdleCallback||(g=>setTimeout(g,2500)))(f,{timeout:6000});
  window.__eguDx={openAt:(w,r,o)=>dxOpen(dxView(w,o),r),hit:(x,y)=>{const h=dxHit(x,y);return h&&h.box.s;},task:dxTask,gate:dxGate,say:t=>dxSay(t),audit:async()=>{await dxAud();const h=t=>AUD.idx['gb'+audKey(sayText(t))],C=DX.core;return[...C.w.map(w=>w[0]),...C.ph.map(p=>p[0]),...Object.values(C.ex).flat().map(x=>x[1])].filter(t=>!h(t));},bare:()=>{const o=[];for(const [w,ps] of DX.core.w){const d=document.createElement('div');d.innerHTML=dxEnHTML({k:'en',w});if(d.querySelector('#dxT').textContent.toLowerCase()!==w.toLowerCase())continue;const n=d.querySelectorAll('.dx-ss li').length;if(n)d.querySelectorAll('.dx-ss li').forEach((l,i)=>{if(!l.querySelector('.dx-e'))o.push(w+' '+(i+1)+' '+l.querySelector('b').textContent);});else if(!d.querySelector('.dx-e'))o.push(w);}return o;},tr:t=>dxTr(t),parts:t=>dxParts(t),aud:()=>dxAud(),open:w=>dxOpen(dxView(w)),find:(w,p)=>dxFind(w,p).map(x=>({w:x.w,t:x.e[1][0][1][0][0],note:x.note,src:x.src})),expr:(s,a)=>dxExpr(s,a).map(x=>x.p[0]),ru:w=>dxRuList(w),load:k=>dxLoad(k),search:q=>dxSearch(q),fit:(w,ru)=>{const f=dxFind(w)[0],k=f&&dxFit(f.e[1],ru);return k&&k.t;},ex:w=>dxExamples(w,0,'').map(x=>x.t)};} // test hooks
/* told once, in a lesson, where the words are */
function dxHint(){if(!dxOn()||VIEW.r!=='unit'&&VIEW.r!=='glossary')return;try{if(localStorage.getItem('egu5.dict.hint'))return;localStorage.setItem('egu5.dict.hint','1');}catch(e){return;}if(VIEW.r==='unit')setTimeout(()=>toast('Удерживай любое слово, чтобы увидеть перевод',5000),900);}

/* ---------- the page: search ---------- */
const DX_KB=(()=>{const e="qwertyuiop[]asdfghjkl;'zxcvbnm,.`",r='йцукенгшщзхъфывапролджэячсмитьбюё',a={},b={};[...e].forEach((c,i)=>{a[c]=r[i];b[r[i]]=c;});return{ru:s=>[...s].map(c=>a[c]||c).join(''),en:s=>[...s].map(c=>b[c]||c).join('')};})();
function dxSearch(q,re){q=dxLow(q).replace(/\s+/g,' ');const o={q,hit:'',s:[],fix:''};if(!q||!DX.core)return o;const C=DX.core,B=DX.base;
  if(/[а-яё]/.test(q)){const k=dxYo(q),keys=[];for(const S of [C.ru,C.inv,DX.ru&&DX.ru.r])if(S)for(const w in S)if(w.startsWith(k)&&w!==k&&!keys.includes(w)&&keys.length<200)keys.push(w);
    if(dxRuList(k).o.length)o.hit=k;o.s=keys.sort((a,b)=>(C.inv[b]?1:0)-(C.inv[a]?1:0)||a.length-b.length).slice(0,8);}
  else{if(dxFind(q).length)o.hit=q;const seen=new Set([q]);const take=it=>{const a=[];for(const w of it)if(w.toLowerCase().startsWith(q)&&!seen.has(w)&&a.length<400){seen.add(w);a.push(w);}return a.sort((x,y)=>x.length-y.length);};
    o.s=[...take(C.m.keys()),...take(C.ph.map(p=>p[0]))].slice(0,8);if(B&&o.s.length<8)o.s.push(...take(B.m.keys()).slice(0,8-o.s.length));}
  if(!o.hit&&!o.s.length&&!re){const t=/[а-яё]/.test(q)?DX_KB.en(q):DX_KB.ru(q),r=dxSearch(t,1);if(r.hit||r.s.length&&q.length>3){r.fix=t;return r;} // «ghbdtn» was typed with the wrong layout
    if(/^[a-z' -]+$/.test(q)&&q.length>3){const A=q.split(''),D=[],srt=w=>w.split('').sort().join(''),qs=srt(q);for(const [S,p] of [[C.m,0],[B&&B.m,.5]])if(S)for(const w of S.keys()){if(Math.abs(w.length-q.length)>1||w[0]!==q[0])continue;const d=lev(A,w.split(''));if(d<=(q.length>6?2:1)&&!D.some(x=>x[1]===w))D.push([d+p-(w.length===q.length&&srt(w)===qs?1.5:0),w]);}
      o.s=D.sort((a,b)=>a[0]-b[0]).slice(0,5).map(x=>x[1]);o.near=1;}}
  return o;}
let DXQ='',DXASK=''; // what is in the field, and what was asked for with Enter or a button: only that may go online
function dxFirst(w){if(/[а-яё]/i.test(w)){const x=dxRuList(w).o[0];return x?dxCap(x.w):'';}const f=dxFind(w)[0];return f?f.e[1][0][1][0][0]:'';}
function dxPage(app){const i=$('#dxQ',app),r=$('#dxR',app),x=$('#dxQx',app);let cur=null;
  const fitH=()=>{i.style.height='auto';i.style.height=Math.min(i.scrollHeight,190)+'px';};
  const open=v=>{i.value=DXQ=DXASK=v.w;fitH();x.hidden=false;cur=v;res(v);window.scrollTo({top:0});};
  const res=v=>{r.innerHTML='<div class="dx-pg dx-m" id="dxPg"></div><div id="dxSg"></div>';const p=$('#dxPg');let n=0;dxBind(p,open,()=>v);dxDraw(p,v,()=>{if(!n++)dxLogView(v);});};
  const list=o=>o.s.length?`<h3 class="dx-l">${o.near?'Возможно, ты искал':'Ещё слова'}</h3><div class="dx-r">${o.s.map(w=>`<div><button type="button" data-sg="${esc(w)}"><b ${/[a-z]/.test(w)?'lang="en"':''}>${esc(dxCap(w))}</b><span>${esc(dxFirst(w))}</span></button></div>`).join('')}</div>`:'';
  const recent=()=>{const a=dxRecent().slice(0,12);r.innerHTML=a.length?`<h3 class="dx-l">Недавние</h3><div class="dx-cs">${a.map(y=>`<button class="dx-c" type="button" data-sg="${esc(y[0])}" ${/[a-z]/i.test(y[0])?'lang="en"':''}>${esc(dxCap(y[0]))}</button>`).join('')}</div>`:'<p class="muted small dx-tip">Работает и прямо в уроках: удерживай любое слово, даже на кнопке. Проведи дальше, чтобы захватить фразу. Сюда можно вставить и целое предложение.</p>';};
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(i.isConnected)fitH();});
  const run=enter=>{fitH();const q=DXQ.replace(/\s+/g,' ').trim(),many=/\s/.test(q);if(enter)DXASK=q;else enter=!!q&&DXASK===q;x.hidden=!q;if(!q){cur=null;return recent();}
    if(!DX.core){r.innerHTML='<p class="muted" role="status"><span class="spin"></span> Загружаю словарь…</p>';return;}
    const o=dxSearch(q),all=DX.base&&DX.ru,w=o.hit||(enter?many&&q||o.s[0]||q:'');
    if(!w){cur=null;r.innerHTML=(!many&&all&&!o.s.length?'<p class="dx-nt">Этого слова нет в словаре.</p>':'')+(many||all&&!o.s.length?`<button class="btn pri dx-go" type="button" data-sg="${esc(q)}">${many?'Перевести':'Перевести онлайн'}</button>`:'')+list(o);return;}
    const v=dxView(w);if(v.k==='ph'&&!enter){cur=null;r.innerHTML=`<button class="btn pri dx-go" type="button" data-sg="${esc(q)}">Перевести</button>`+list(o);return;}
    if(!cur||cur.w!==v.w||cur.k!==v.k){cur=v;res(v);}const sg=$('#dxSg');if(sg)sg.innerHTML=v.k==='ph'?'':list(o);};
  r.addEventListener('click',e=>{const b=e.target.closest('[data-sg]');if(b)open(dxView(b.dataset.sg));});
  i.addEventListener('input',()=>{DXQ=i.value;fitH();clearTimeout(i.t);i.t=setTimeout(run,140);});
  i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();clearTimeout(i.t);run(1);if(matchMedia('(hover:none)').matches)i.blur();}});
  x.addEventListener('click',()=>{i.value=DXQ='';cur=null;fitH();run();i.focus();});
  fitH();run();Promise.all(['core','base','ru'].map(k=>dxLoad(k).then(()=>{if(i.isConnected&&DXQ.trim()&&(!cur||k!=='core'))run();}))).catch(()=>{if(i.isConnected&&!DX.core)r.innerHTML='<p class="muted">Словарь не загрузился. Проверь интернет и открой страницу ещё раз.</p>';});}
