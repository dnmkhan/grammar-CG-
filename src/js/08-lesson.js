/* ================= theory of a topic: the lesson by steps and the rule on one page =================
   Every topic has the same five parts in the same order (LCH in 08b-lesson-steps.js). The lesson shows one thought at a time with a short task right after it.
   The rule page holds the whole theory at once, without tasks; the details of every case open on a tap. Both are drawn from the same blocks below:
   a formula, a comparison, examples, a pair «Russian → English», a mistake look the same everywhere (the lesson, the rule page, the drawer of a card). */

/* ---------- text ---------- */
/* an explanation in Russian with English inside: the English stands in the English face, a wrong example «(не I like)» is struck out, a list «work → working, play → playing» becomes a row of pairs */
const EN_RUN=/(^|[\s(«"'/])(-(?=[a-z])|['’](?=[a-z]))?([A-Za-z][A-Za-z0-9'’]*(?:(?:[  ]|, |,(?=\d)|[.!?…]+ (?=[A-Z])|-| ?\/ ?| \+ |\.(?=[A-Za-z]))[A-Za-z0-9'’…]+)*(?:\.\.\.|…|[?!])?)/g;
const PW="[A-Za-z][A-Za-z'’/-]*(?: [A-Za-z/][A-Za-z'’/-]*)*",PAIR=PW+' → '+PW+"(?: \\([^()]*\\))?",PAIRS=new RegExp(`((?:${PAIR})(?:[,;] (?:${PAIR}))+)\\.?`,'g');
const WRONG=/\((а )?не ([A-Za-z][^()]*?)((?: —|, если| «|: )[^()]*)?\)|\(([A-Za-z][^()\u0400-\u04FF:]*?) емес\)/g;
const enRuns=t=>{let o='',i=0;for(const m of t.matchAll(EN_RUN)){const a=m.index+m[1].length;o+=esc(t.slice(i,a))+`<span lang="en">${esc((m[2]||'')+m[3])}</span>`;i=m.index+m[0].length;}return o+esc(t.slice(i));};
function rich(s){const keep=[],hold=h=>'\u0001'+(keep.push(h)-1)+'\u0002';
  const t=plain(s).replace(PAIRS,(m,a,at,all)=>(all.slice(0,at).match(/\(/g)||[]).length>(all.slice(0,at).match(/\)/g)||[]).length?m:hold(`<span class="prs">${a.split(/[,;] (?=[A-Za-z])(?![^(]*\))/).map(x=>{const p=/^(.*?)( \(.*\))?$/.exec(x.trim());return `<span><span lang="en">${esc(p[1])}</span>${p[2]?`<small>${nbs(enRuns(p[2]))}</small>`:''}</span>`;}).join('')}</span>`))
    .replace(WRONG,(m,a,w,tail,kk)=>hold(kk?`<span class="no">(<del lang="en">${esc(kk)}</del> емес)</span>`:`<span class="no">(${a?'а ':''}не ${w.split(/, (?:а )?не /).map(x=>`<del lang="en">${esc(x)}</del>`).join(', не ')}${tail?nbs(enRuns(tail)):''})</span>`));
  return nbs(t.split(/(\u0001\d+\u0002)/).map(x=>x[0]==='\u0001'?keep[+x.slice(1,-1)]:enRuns(x)).join(''));}

/* ---------- blocks ---------- */
const sayIn=en=>`<button class="ico spk in" data-say="${esc(plain(en))}" aria-label="Озвучить" title="Озвучить">${IC.spk}</button>`;
const txHTML=d=>d.length?`<div class="tx ${d.length>1?'many':''}">${d.map(x=>`<p>${rich(x)}</p>`).join('')}</div>`:'';
/* what waits under the button: e = examples, otherwise rows of a table */
const moreN=(n,e)=>`Ещё ${e?plural(n,'пример','примера','примеров'):plural(n,'строка','строки','строк')}`;
const exsHTML=(ex,n=2)=>{if(!ex.length)return'';const a=ex.slice(0,n),b=ex.slice(n),r=([en,ru])=>exRow(en,ru);
  return `<div class="exs">${a.map(r).join('')}${b.length?`<div class="ls-more" hidden>${b.map(r).join('')}</div><button class="lnk ls-mb" type="button">${moreN(b.length,1)}</button>`:''}</div>`;};
/* the same for a text with marks: the marked words stay marked */
const richMd=s=>/\*\*/.test(s)&&plain(s).replace(PAIRS,'').trim()?nbs(s.split(/(\*\*.+?\*\*)/).map(x=>x.startsWith('**')?`<b class="hl"${/[A-Za-z]/.test(x)?' lang="en"':''}>${esc(x.slice(2,-2))}</b>`:enRuns(x)).join('')):rich(s);
/* the same for everything that stands around a task: a question (q: nothing is struck out), a reason, a hint, an option. English inside Russian stands in its own face, as in the lesson */
const mix=(s,q)=>/___/.test(s)?md(s):q&&!/\*\*/.test(s)?nbs(enRuns(s)):richMd(s);
/* formulas: a name on the left, the pattern on the right. A part that changes is yellow, the form of the verb has a yellow frame; g = the sign before the box, z = the comma after it: on a new line they go together */
function fmlPart(p,g,z){const sn=x=>x?`<i class="fx-p">${x}</i>`:'',t=p.trim(),sg=(h,e)=>g||e?`<span class="fx-g">${sn(g)}${h}${sn(e)}</span>`:h,ex=t.match(/^([^()]+?)\s+\(([^()]+)\)$/),sm=t.match(/^([^*]+?)\s+(\*\*.+?\*\*)$/);
  if(ex)return `${fmlPart(ex[1],g)}<span class="fx-n">(${rich(ex[2])})${z||''}</span>`;
  if(sm)return `${sg(`<b class="fx-s">${md(sm[1].trim())}</b>`)}<b class="fx-a">${md(sm[2])}</b>${sn(z)}`;
  const c=/\*\*|^-(?:ing|ed|ly|er|est|s|es)\??$/.test(t)?'fx-a':/^(V(-ing|-ed|1|2|3)?|to|to V|sb|something|sth|adj.*|noun|object)$/i.test(t)||/^V\b|^\(?[\u0400-\u04FF]/.test(t)?'fx-v':'fx-s'; // a frame = a place for a word of one's own, grey = these very words
  const w=t.length>34,h=`<b class="${c}${/[A-Za-z]/.test(t)?'':' r'}${w?' w':''}">${md(t)}</b>`;return w?sn(g)+h:sg(h,z);}
/* the first sign re outside brackets, not before `from`: [the text before it, the sign, the text after it] */
function cutAt(s,re,from=0){let d=0;for(let i=0;i<s.length;i++){if(s[i]==='(')d++;else if(s[i]===')')d--;else if(!d&&i>=from){const m=re.exec(s.slice(i));if(m)return[s.slice(0,i).trim(),m[0].trim(),s.slice(i+m[0].length).trim()];}}return null;}
/* a pattern in boxes, its name before it, an example or the meaning under it: «Результат → have + V3», «had + V3: I had gone», «wouldn't + V — отказывался», «needn't + V = don't need to + V» */
function fmlRow(x){let cap='',tail='',m=cutAt(x,/^(?: → |: )/);if(m&&m[0].length<x.search(/\s\+\s/)){cap=m[0];x=m[2];}
  m=cutAt(x,/^(?:: | — | → | = )/,x.search(/\s\+\s/)+2);
  if(m&&!(m[1]==='='&&(/\s\+\s/.test(m[2])||!/[\u0400-\u04FF]/.test(m[2])&&m[2].length<26))){x=m[0];tail=`<div class="fx-t">${/[→=]/.test(m[1])?m[1]+' ':''}${richMd(m[2])}</div>`;}
  const P=[];for(let c;c=cutAt(x,/^(?: [+=] |, … )/);x=c[2])P.push(c[0],c[1][0]);P.push(x);
  return{cap,h:`<div class="fx">${P.map((p,i)=>i%2?'':fmlPart(p,P[i-1]===','?'':P[i-1],P[i+1]===','?',':'')).join('')}</div>${tail}`};}
/* a long pattern or a list does not fit beside its label */
const fmlWide=line=>{const m=/^([«\u0400-\u04FF][^:→+]{0,28}|[a-z]{2,9}):\s*(.*)$/.exec(line),I=(m?m[2]:/ → .*\s\+\s/.test(line)?line.slice(line.indexOf(' → ')+3):'').split(/\s+·\s+/);return I.length>4||I.some(x=>plain(x).length>(/\s\+\s/.test(x)?24:34));};
function fmlChips(line){let lab='',s=line;const m=s.match(/^([«\u0400-\u04FF][^:→+]{0,28}|[a-z]{2,9}):\s*(.*)$/);if(m){lab=m[1];s=m[2];}
  const I=s.split(/\s+·\s+/),z=/^([^→]+) (→ [^→]+)$/.exec(I[I.length-1]);if(I.length>4&&!/[+*:]/.test(s)&&I.every(x=>x.length<35)&&!/→/.test(I.slice(0,-1).join())){if(z)I[I.length-1]=z[1]; // a list of words that mean one thing stands in a row
    return `<div class="fx-row">${lab?`<div class="fx-lab">${rich(lab)}</div>`:''}<div class="fx-items"><div>${swHTML(I)}${z?`<div class="fx-t">${rich(z[2])}</div>`:''}</div></div></div>`;}
  const L=I.map(x=>/\s\+\s/.test(x)?fmlRow(x):{cap:'',h:`<div class="fx-ex">${richMd(x)}</div>`});if(!lab&&L.length===1&&L[0].cap){lab=L[0].cap;L[0].cap='';}
  return `<div class="fx-row">${lab?`<div class="fx-lab">${rich(lab)}</div>`:''}<div class="fx-items">${L.map(i=>`<div>${i.cap?`<div class="fx-c">${rich(i.cap)}</div>`:''}${i.h}</div>`).join('')}</div></div>`;}
/* what the letters mean: only those that stand in the formulas of this topic */
function fmlLegend(u){const s=u.f.join(' '),o=[];
  if(/V-ing/.test(s))o.push(['V-ing','глагол с -ing: working']);if(/V3/.test(s))o.push(['V3','третья форма: done, worked']);if(/V2/.test(s))o.push(['V2','прошедшее время: did, worked']);
  if(/(^|[\s+])V($|[\s.,·)(])/.test(s))o.unshift(['V','начальная форма, без to: work']);
  return o.length?`<p class="fx-leg">${o.map(([a,b])=>`<span><b class="fx-v" lang="en">${a}</b> ${nbs(enRuns(b))}</span>`).join('')}</p>`:'';}
const fmlHTML=(u,n=99)=>{const L=u.f.slice(0,n).flatMap(x=>x.split(/\s+·\s+(?=[«\u0400-\u04FF][^:·]{1,24}:\s)/));return L.length?`<div class="fx-box${L.some(fmlWide)?' wd':''}">${L.map(fmlChips).join('')}</div>`:'';};
/* a table. Two short columns stand side by side; long sentences go one under another on a phone, each under its heading; the voice is on the right, as in the examples */
const cmpTwo=x=>{const a=x.slice(1).flat();return x[0].length===2&&a.reduce((s,c)=>s+plain(c[0]).length,0)/Math.max(1,a.length)<=34&&!a.some(c=>/[\p{L}]{13}/u.test(plain(c.join(' '))))&&!x[0].some(c=>/[\p{L}]{16}/u.test(plain(c[0])));}; // a word of 13 letters does not fit half of a phone, in the small heading 16
/* the first column names the row: on a phone it becomes its heading */
const CMP_T=/^(время|форма|значение|звук|шақ|уақыт|формасы?|мағына(сы)?|дыбыс)$/i;
function cmpCell(c,two){const [en,ru]=c,e=plain(en).trim();if(!e)return'';const hasEn=/[A-Za-z]/.test(e),t=hasEn&&!/[\u0400-\u04FF]/.test(e)?`<span lang="en">${md(en)}</span>`:/\*\*/.test(en)?richMd(en):rich(en),r=ru?`<div class="rt">${nbs(esc(ru))}</div>`:'',v=hasEn&&ru;
  return two?`<div class="c-t">${t}${v?sayIn(en):''}</div>${r}`:`<div class="c-w"><div><div class="c-t">${t}</div>${r}</div>${v?spkBtn(en):''}</div>`;}
/* a table that is a list of words («carry out | проводить: They carried out a survey.»): every word with its meaning is seen at once, because that is what has to be learned; its example opens on a tap.
   Returns [{en,ru,ex,exRu}] or null when it is another kind of table */
function wordRows(x){if(x.length<5||x[0].length!==2)return null;const L=x.slice(1).map(([a,b])=>{if(!b||!b[0])return null;
    const nt=/^([^()]+?) \(([^()]*[\u0400-\u04FF][^()]*)\)$/.exec(plain(a[0]).trim()),en=nt?nt[1]:a[0],m=/^([^A-Za-z:]*[\u0400-\u04FF][^:]*?): ((?:\*\*)?["“(]?[A-Z0-9].*)$/.exec(b[0]); // nt = a remark in brackets after the word
    if(!/[A-Za-z]/.test(en)||/[\u0400-\u04FF".!?…]/.test(en)||plain(en).length>36)return null;
    if(m)return{en,ru:m[1]+(nt?` (${nt[2]})`:''),ex:m[2],exRu:b[1]||''};const ru=a[1]||(nt?nt[2]:'');
    return ru&&/^["“(]?[A-Z].*[.!?]/.test(plain(b[0]))?{en,ru,ex:b[0],exRu:b[1]||''}:null;});
  return L.every(Boolean)?L:null;}
/* «there will be | There will be a test»: the first column only repeats what is marked in the example, so the examples alone are enough */
const selfRows=x=>x.length>3&&x[0].length===2&&x.slice(1).every(([a,b])=>b&&b[0]&&!/[\u0400-\u04FF]/.test(a[0])&&/\*\*/.test(b[0])&&normBase(plain(b[0])).includes(normBase(plain(a[0]))));
const wordHTML=L=>`<div class="cmp wl">${L.map((r,i)=>{const h=`<span class="wl-w"><b lang="en">${nbs(esc(plain(r.en)))}</b> <span>${nbs(esc(r.ru))}</span></span>`;return `<details class="wl-i" ${i?'':'open'}><summary>${h}<i aria-hidden="true">${icn('go')}</i></summary>${exRow(r.ex,r.exRu)}</details>`;}).join('')}</div>`;
/* «Глагол | Пример»: the headings say nothing that is not seen, so a phone does not repeat them in every row */
const cmpPlain=x=>x[0].length===2&&LS_TB.test(x[0].map(c=>plain(c[0])).join('|'));
function cmpHTML(x,n=99){if(!x.length)return'';const wl=wordRows(x);if(wl)return wordHTML(wl);if(selfRows(x)){const R=x.slice(1).map(r=>r[1]),b=R.slice(n);return `<div class="cmp xs">${R.slice(0,n).map(r=>exRow(...r)).join('')}${b.length?`<div class="ls-more" hidden>${b.map(r=>exRow(...r)).join('')}</div><button class="lnk ls-mb" type="button">${moreN(b.length,1)}</button>`:''}</div>`;}const [head,...rows]=x,two=cmpTwo(x),a=rows.slice(0,n),b=rows.slice(n);
  const tr=L=>L.map(r=>`<div class="cmp-r" role="row">${r.map((c,i)=>`<div role="cell"${/^[—–-]$/.test(c[0]||'')?' class="nil"':''} data-h="${esc(plain(head[i][0]))}">${cmpCell(c,two)}</div>`).join('')}</div>`).join('');
  return `<div class="cmp ${two?'two':CMP_T.test(plain(head[0][0]))&&head.length>2?'long many':cmpPlain(x)?'long nl':'long'}" role="table" style="--n:${head.length}"><div class="cmp-h" role="row">${head.map(c=>`<div role="columnheader">${rich(c[0])}</div>`).join('')}</div>${tr(a)}${b.length?`<div class="ls-more" hidden>${tr(b)}</div><button class="lnk ls-mb" type="button">${moreN(b.length)}</button>`:''}</div>`;}
/* «Я сейчас учу английский» → I'm learning English now (не I learn…): the phrase, its English, the usual slip and a remark each stand on a line of their own.
   Words before the first pair («Ловушки: …») open the list as a sentence; a line without pairs stays text. */
const RU_A='«[^»]*»(?: ?\\([^()]*\\)|[^→=«(]){0,50}?(?:→|=) ',RU_P=/^«(.+?)»((?: ?\([^()]*\)|[^→=«(]){0,50}?) ?(?:→|=) (.+)$/,RU_CUT=new RegExp('(?<=[.!?…:;,)»]) (?='+RU_A+')');
const ruEnd=s=>s.replace(/\s+([.,:;])/g,'$1').replace(/^[\s,:;—.]+|[\s,:;—]+$/g,'').replace(/(?<! [а-яё])\.$/,'');
/* sentences outside brackets; «мн. ч.» is not an end: a Russian sentence starts with a capital */
function ruSent(s){const L=[];let d=0,a=0;for(let i=0;i<s.length;i++){const c=s[i],p=s[i-1],n=s[i+1]||'';if(c==='(')d++;else if(c===')')d--;else if(!d&&c===' '&&/[.!?…]/.test(p||'')&&(/[A-Z«А-ЯЁӘІҢҒҮҰҚӨҺ]/.test(n)||p!=='…'&&/[a-z-]/.test(n))){L.push(s.slice(a,i));a=i+1;}}L.push(s.slice(a));return L;}
function ruPair(x){const m0=RU_P.exec(x);if(!m0)return null;let bad=null,bn='';const ru=/[«»]/.test(m0[1])?`«${m0[1]}»`:m0[1];
  let en=m0[3].replace(WRONG,(m,a,w,tail,kk)=>{if(bad)return m;bad=kk?[kk]:w.split(/(?:[,;]| \/| и)? (?:а )?не /);bn=kk?'':(tail||'');return'\u0001';});
  const add=(a,b)=>[a,b].map(ruEnd).filter(Boolean).join('. '),z=en.indexOf('\u0001');if(z>=0){const t=en.slice(z+1);if(/[\u0400-\u04FF]/.test(t))bn=add(bn,t);en=en.slice(0,z)+(/[\u0400-\u04FF]/.test(t)?'':t);}
  en=en.replace(/\s+([.,:;])/g,'$1').replace(/([^.])\.\.(?!\.)/g,'$1.').trim();
  /* the remark: every sentence from the first one with Russian words, then a bracket at the end or the words after a dash or a comma */
  const S=ruSent(en),k=S.findIndex((s,i)=>i&&/[\u0400-\u04FF]/.test(s));if(k>0){bn=add(bn,S.slice(k).join(' '));en=S.slice(0,k).join(' ');}
  const m=/^([^\u0400-\u04FF]*?[A-Za-z0-9…?!.'’)\]]) \(((?=[^()]*[\u0400-\u04FF])(?:[^()]|\([^()]*\))*)\)[.,;]?$/.exec(en)||/^([^\u0400-\u04FF(]*?[A-Za-z…?!.'’)])(?:[.,:;]? —|[,:;.])? («?[\u0400-\u04FF].*)$/.exec(en);
  if(m){en=m[1];bn=add(m[2],bn);}
  en=en.trim().replace(/[,:;]$/,'');if(!/(\.\.| [а-яё]\.)$/.test(en))en=en.replace(/\.$/,'');
  return (en.match(/[\u0400-\u04FF]/g)||[]).length>25?null:{ru,note:m0[2].trim(),en,bad,bn:ruEnd(bn)};}
function ruPairs(t){const C=plain(t).split(RU_CUT).reduce((a,c)=>{const l=a[a.length-1];if(l&&/,$/.test(l)&&!/[→=]/.test(l))a[a.length-1]=l+' '+c;else a.push(c);return a;},[]),first=ruPair(C[0]),L=C.slice(first?0:1).map(ruPair);return L.length&&L.every(Boolean)?{t:first?'':C[0].trim(),L}:null;}
const ruHTML=L=>`<div class="rup">${L.map(t=>{const p=ruPairs(t);const two=p&&p.L.length>2&&p.L.every(x=>(x.ru+x.note).length<30&&x.en.length<27)?' two':''; // short words stand side by side, like in a dictionary
  return p?(p.t?`<p>${rich(p.t)}</p>`:'')+p.L.map(x=>`<div class="rup-i${two}"><div class="rup-r">${nbs(esc(x.ru))}${x.note?` <span class="muted">${nbs(esc(x.note))}</span>`:''}</div><div><div class="rup-e">${rich(x.en)}</div>${x.bad?`<div class="rup-n"><span class="sr-only">неверно: </span>${x.bad.map(w=>`<del lang="en">${esc(w)}</del>`).join(', ')}</div>`:''}${x.bn?`<div class="rup-y">${rich(x.bn)}</div>`:''}</div></div>`).join(''):`<p>${rich(t)}</p>`;}).join('')}</div>`;
/* words as tags; an item that ends with «:» names the group after it */
const swHTML=L=>{const G=[[]];L.forEach(w=>{if(/:$/.test(w))G.push([w]);else G[G.length-1].push(w);});
  return G.filter(g=>g.length).map(g=>`<div class="tags">${g.map(w=>/:$/.test(w)?`<b>${rich(w.slice(0,-1))}</b>`:/[\u0400-\u04FF]/.test(w)?`<span>${rich(w)}</span>`:`<span lang="en">${nbs(esc(w))}</span>`).join('')}</div>`).join('');};
const tipHTML=u=>u.tip.length?`<div class="tipb">${u.tip.map(x=>`<p><b>Совет.</b> ${rich(x)}</p>`).join('')}</div>`:'';
const mistW=w=>{const m=/^(.*?)\s*\(([^()]*[\u0400-\u04FF][^()]*)\)\s*(.*)$/.exec(plain(w));return m?`<del lang="en">${esc((m[1]+' '+m[3]).trim())}</del> <span class="muted">${nbs(esc(m[2]))}</span>`:`<del lang="en">${md(w)}</del>`;};
const mistHTML=L=>`<div class="mx">${L.map(([w,r,why])=>`<div class="mx-i"><div class="mx-w"><i aria-hidden="true">${IC.x}</i><span class="sr-only">неверно: </span><div class="mx-t">${mistW(w)}</div></div><div class="mx-r"><i aria-hidden="true">${IC.ok}</i><span class="sr-only">верно: </span><div class="mx-t" lang="en">${md(r)}</div>${spkBtn(r)}</div>${why?`<div class="mx-y">${rich(why)}</div>`:''}</div>`).join('')}</div>`;
const coreHTML=u=>{const d=diagOf(u);return `<div class="key ${u.k.length>190?'ln':''}">${rich(u.k)}</div>${d?diagHTML(d):''}`;};
/* how long the lesson takes: 130 words a minute and 15 seconds for a task */
function readMin(u,S){const t=[u.k,u.in&&u.in.ru,...u.p.flatMap(p=>[p.h,...p.d,...p.e.slice(0,2).map(e=>e[0]+' '+(e[1]||''))]),...u.ru,...u.tip].join(' ');return Math.max(4,Math.round(t.split(/\s+/).length/130+(S||lsScreens(u)).filter(s=>s.k==='q').length/4+.5));}
function cheatText(u){return [unitLabel(u)+' — '+plain(u.t),'Суть: '+plain(u.k),...u.f.map(x=>'• '+plain(x)),...u.p.map(p=>'— '+plain(p.h)+(p.e[0]?': '+plain(p.e[0][0]):'')),u.sw.length?'Подсказки: '+u.sw.join(', ').replace(/:, /g,': ').replace(/, (?=[^,:]+: )/g,'; '):''].filter(Boolean).join('\n');}
function lessonRelHTML(u){const ds=duelsOf(u.id),tn=TENSES.some(t=>t.units&&t.units.includes(String(u.id)));if(!ds.length&&!tn)return'';
  return `<section class="rs ls-rel"><h2>Не путай с похожими</h2><div class="chips">${ds.map(d=>`<a class="chip" href="#compare-${esc(d.id)}">${nbs(esc(duelHeads(d).join(' / ')))}</a>`).join('')}${tn?'<a class="chip" href="#tenses">Карта 12 времён</a>':''}</div></section>`;}

/* ---------- the theory step of a topic ---------- */
/* «Урок» or «Правило» of the open topic: kept in memory until another topic or page opens (render() resets it; P.m.lmode is no longer read).
   Fixed on the first render, so a topic marked as read while you scroll does not jump to the other view. */
let LS_PICK={u:null,m:null};
function tabTheory(u,tab){
  document.body.classList.toggle('hide-ru',!P.m.showRu);
  /* a read topic opens as the rule on one page; a new one as the start of its lesson */
  if(LS_PICK.u!==u.id)LS_PICK={u:u.id,m:(P.us[u.id]||{}).th?'sum':'full'};
  tab.innerHTML=LS_PICK.m==='sum'?rulePage(u):lessonCard(u);
  const pick=m=>{LS_PICK={u:u.id,m};tabTheory(u,tab);window.scrollTo(0,0);};
  $$('[data-lm]',tab).forEach(b=>b.addEventListener('click',()=>pick(b.dataset.lm)));
  {const g=$('#lsGo',tab);if(g)g.addEventListener('click',()=>lsStart(u,tab));const r=$('#lsNew',tab);if(r)r.addEventListener('click',()=>{lsForget(u);lsStart(u,tab);});}
  {const n=$('#lsNext',tab);if(n)n.addEventListener('click',()=>{const us=P.us[u.id]||(P.us[u.id]={});if(!us.th){us.th=today();touchUnit(u.id);}stgGo(u,n.dataset.k);});}
  blocksBind(tab);if(LS_PICK.m==='sum')ruleBind(u,tab);
}
function blocksBind(root){$$('.rt',root).forEach(el=>{el.tabIndex=0;el.addEventListener('click',()=>el.classList.toggle('show'));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();el.classList.toggle('show');}});});
  $$('.ls-mb',root).forEach(b=>{b.dataset.t=b.textContent;b.addEventListener('click',()=>{const m=$('.ls-more',b.parentElement);m.hidden=!m.hidden;b.textContent=m.hidden?b.dataset.t:'Скрыть';});});}
/* the start of a lesson: what you will be able to say, one button, what is inside */
function lessonCard(u){const S=lsScreens(u),at=lsAt(u,S),I=u.in,th=(P.us[u.id]||{}).th,ex=I?[I.en,I.tr]:u.p.flatMap(p=>p.e)[0]||['',''];
  return `<div class="lsn stc" id="lesson"><div class="stc-k">${th?'Ты уже умеешь говорить':'После урока ты сможешь сказать'}</div>
   <blockquote lang="en"${plain(ex[0]).length>62?' class="lng"':''}>${md(ex[0])}</blockquote><div class="stc-r"><div class="rt">${nbs(esc(ex[1]))}</div>${spkBtn(ex[0])}</div>
   <button class="btn pri big ls-go" id="lsGo" type="button" data-primary>${at?'Продолжить урок':th?'Пройти урок ещё раз':'Начать урок'}${at?'':`<small>около ${plural(readMin(u,S),'минуты','минут','минут')}</small>`}</button>
   ${lsMapHTML(u,S,at)}
   <div class="stc-f">${at?'<button class="lnk" id="lsNew" type="button">Начать с начала</button>':''}<button class="lnk" data-lm="sum" type="button">Всё правило на одной странице</button></div></div>`;}
/* the sections of the rule: the same ones, in the same order and look, on the rule page and in the window that opens from a card. Every case opens on a tap */
function ruleSecs(u,page){const h=page?'h2':'h3',sec=(k,t,x,b='')=>`<section class="rs" data-s="${k}"${page?` id="ls-${k}"`:''}><div class="rs-h"><${h}>${t}</${h}>${b}</div>${x}</section>`;
  const cs=`<div class="acl">${u.p.map((p,i)=>`<details class="ac"><summary><i>${i+1}</i><span class="ac-h">${rich(p.h)}${p.e[0]?`<span class="ac-e" lang="en">${md(p.e[0][0])}</span>`:''}</span>${icn('go')}</summary><div class="ac-b">${txHTML(p.d)}${cmpHTML(p.x)}${exsHTML(p.e,3)}</div></details>`).join('')}</div>`;
  return{core:sec('core','Суть',coreHTML(u)),form:u.f.length?sec('form','Как строится',fmlHTML(u)+fmlLegend(u)):'',use:sec('use','Подробно',cs,'<button class="lnk" data-acall type="button">Открыть всё</button>'),
    sw:u.sw.length?sec('sw','Слова-подсказки',swHTML(u.sw)+tipHTML(u)):'',mist:u.m.length?sec('mist','Частые ошибки',mistHTML(u.m)):'',ru:u.ru.length?sec('ru','Сравни с русским',ruHTML(u.ru)):''};}
function rulePage(u){const th=(P.us[u.id]||{}).th,k=stgNext(u),s=ruleSecs(u,1);
  return `<div class="lsn rl" id="rule">${th?`<button class="btn pri big ls-go" id="lsNext" type="button" data-primary data-k="${k}">${stgLabel(u,k)}</button>`:`<button class="btn pri big ls-go" data-lm="full" type="button" data-primary>Начать урок</button>`}
   <div class="rl-c">${s.core}${s.form}${s.use}</div><div class="rl-c">${s.sw}${s.mist}${s.ru}${lessonRelHTML(u)}</div>
   <div class="rl-f">${th?'<button class="btn" data-lm="full" type="button">Урок ещё раз</button>':'<button class="btn" id="lsNext" data-k="cards" type="button">Прочитал, к карточкам</button>'}<button class="chip ck ${P.m.showRu?'':'on'}" id="ruT" type="button" aria-pressed="${!P.m.showRu}">Без перевода</button><button class="btn" id="lsCopy" type="button">Скопировать</button></div></div>`;}
function acBind(root){const A=$$('.ac',root),all=$('[data-acall]',root);if(!all)return;const sync=()=>{all.textContent=A.every(d=>d.open)?'Свернуть':'Открыть всё';};
  all.addEventListener('click',()=>{const on=!A.every(d=>d.open);A.forEach(d=>{d.open=on;});sync();});A.forEach(d=>d.addEventListener('toggle',sync));}
function ruleBind(u,root){
  acBind(root);
  const rb=$('#ruT',root);rb.addEventListener('click',()=>{P.m.showRu=!P.m.showRu;touchMeta();document.body.classList.toggle('hide-ru',!P.m.showRu);rb.classList.toggle('on',!P.m.showRu);rb.setAttribute('aria-pressed',String(!P.m.showRu));if(P.m.showRu)$$('.rt.show',root).forEach(el=>el.classList.remove('show'));});
  $('#lsCopy',root).addEventListener('click',async()=>{const t=cheatText(u);try{await navigator.clipboard.writeText(t);toast('Правило скопировано');}catch(e){modal(`<h3 style="margin-top:0">Правило</h3><textarea style="width:100%;min-height:220px" readonly>${esc(t)}</textarea><div class="row" style="justify-content:flex-end"><button class="btn pri" id="cpOk">Закрыть</button></div>`);const k=$('#cpOk');if(k)k.addEventListener('click',closeModal);const ta=$('#modalBody textarea');if(ta){ta.focus();ta.select();}}});}
