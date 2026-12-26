/* ================= answer checking ================= */
const NUMW='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),TENW=',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(','),ORDW={1:'first',2:'second',3:'third',5:'fifth',8:'eighth',9:'ninth',12:'twelfth'};
function numWord(m,p,d,o){const n=+d,t=Math.floor(n/10),u=n%10;if(!o)return p+(n<20?NUMW[n]:TENW[t]+(u?' '+NUMW[u]:''));
  if(o!==((n%100>10&&n%100<14)?'th':({1:'st',2:'nd',3:'rd'}[u]||'th')))return m;const ow=k=>ORDW[k]||NUMW[k]+'th';return p+(n<20?ow(n):u?TENW[t]+' '+ow(u):TENW[t].replace(/y$/,'ieth'));}
const NORM2=[[/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(?=[a-z])/g,'$1 '],[/\b([ap]) m\b/g,'$1m'],[/\be-mail/g,'email'],[/\bokay\b/g,'ok'],[/\bo k\b/g,'ok'],[/\bno-one\b/g,'no one'],
  [/\b(think|thought|hope|hoped|say|says|said|told (?:me|us|him|her|them|you)|sure|glad|afraid|believe|believed|know|knew) that(?= (?:i|you|he|she|it|we|they|the|my|your|his|her|our|their|there)\b)/g,'$1']];
/* British -> American spelling; used only as a fallback in judge() (cards about AmE/BrE spelling are skipped) */
const SPELL=[[/\b(apolog|recogn|real|organ|memor|special|critic|emphas|summar|priorit|sympath|minim|maxim|categor|author|modern|social|civil|standard|util|final|visual|familiar|hospital|stabil|global|normal|personal|custom)is(e|ed|es|ing|ation|ations)\b/gi,'$1iz$2'],[/\b(analy)s(e|ed|ing)\b/gi,'$1z$2'],
  [/\b(col|fav|flav|hon|hum|lab|neighb|behavi|rum|harb|vap|sav|arm|endeav|vig|parl|tum|od)our/gi,'$1or'],[/\b(travel|cancel|label|model|level|fuel|quarrel|signal|dial|total|channel|marvel|counsel|tunnel|equal|jewel|pedal|rival|shovel|snorkel)l(ed|ing|er|ers|or|ors|ous)\b/gi,'$1$2'],
  [/\b(cent|theat|met|lit|kilomet|centimet|millimet|fib|calib|lust|somb|spect|sab)re(s?)\b/gi,'$1er$2'],[/\b(catal|dial|anal|monol|prol|epil)ogue(s?)\b/gi,'$1og$2'],[/\b(gr)ey(s|er|est|ish)?\b/gi,'$1ay$2'],[/\bcheque(s?)\b/gi,'check$1'],[/\b(program)me(s?)\b/gi,'$1$2'],
  [/\b(licen|defen|offen|preten)ce(s?)\b/gi,'$1se$2'],[/\b(practi)s(e|ed|es|ing)\b/gi,'$1c$2'],[/\b(jewel)lery\b/gi,'$1ry'],[/\b(p)yjamas\b/gi,'$1ajamas'],[/\b(m)um(s?)\b/gi,'$1om$2'],
  [/\b(learn|dream|burn|spoil|leap)t\b/gi,'$1ed'],[/\b(spel|smel|spil)t\b/gi,'$1led'],[/\b(judg)ement(s?)\b/gi,'$1ment$2'],[/\b(ag)eing\b/gi,'$1ing'],[/\b(enrol)(s|ment|ments)?\b/gi,'$1l$2'],[/\b(fulfil)(s|ment)?\b/gi,'$1l$2'],[/\b(skil|wil)ful(ly)?\b/gi,'$1lful$2'],[/\b(instal)ment/gi,'$1lment']];
const foldSp=s=>{s=String(s);for(const [r,t] of SPELL)s=s.replace(r,t);return s;};
function spellRetry(c,given){if(/\b(AmE|BrE|American|British|spelling)\b|американ|британ|написани/i.test(String(c.f)+' '+String(c.ru||'')))return null;
  const F=s=>s==null?s:foldSp(s),fg=normBase(F(given));
  if((c.w||[]).some(w=>Array.isArray(w)&&normBase(F(String(w[0])))===fg)||(c.y==='e'&&normBase(F(eText(c)))===fg))return null;
  const A=c.a.map(F),r=check(F(given),A,F(c.full),c.y==='g'?F(c.f):null);if(!r.ok)return null;const i=A.indexOf(r.best);return{ok:true,best:i>=0?c.a[i]:r.best,score:1};}
/* "Yesterday I saw him" for "I saw him yesterday": a time phrase moved from the end to the front (simple one-clause answers only) */
const TADV=/^(?:yesterday|today|tomorrow|tonight|now|at night|in the night|during the night|at the weekend|on the weekend|at weekends|in (?:the )?(?:spring|summer|autumn|winter)|in \d{4}|right now|at the moment|at present|these days|nowadays|(?:yesterday|tomorrow) (?:morning|afternoon|evening)|in the (?:morning|afternoon|evening)|(?:last|next|this) (?:night|morning|afternoon|evening|week|month|year|summer|winter|spring|autumn|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|every (?:day|morning|evening|night|week|month|year|summer|winter|weekend)|(?:on )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|a few|several) (?:days?|weeks?|months?|years?|hours?|minutes?) ago|at (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: (?:o'clock|am|pm|thirty|fifteen|forty five))?)$/;
function frontRetry(c,given){if(!isWrite(c))return null;const g=normBase(given),W=g.split(' ');
  if((c.w||[]).some(w=>Array.isArray(w)&&normBase(String(w[0]))===g)||(c.y==='e'&&normBase(eText(c))===g))return null;
  for(let k=1;k<=4&&k<W.length;k++){if(!TADV.test(W.slice(0,k).join(' ')))continue;const r=check(W.slice(k).join(' ')+' '+W.slice(0,k).join(' '),c.a,null,null);if(!r.ok)continue;const na=normBase(plain(r.best)).replace(/\b(going|have|has|had|need|needs|want|wants|like|able|got|ought|used|supposed) to\b/g,'$1').replace(/\bto (?=(?:the|a|an|my|your|his|her|our|their|school|work|bed|sleep|university)\b)/g,'');
    if(/^(i|you|he|she|it|we|they|my|your|his|her|our|their|the|this|these|those|there)\b/.test(na)&&!/\b(to|that|said|says|say|told|tell|think|thought|hope|if|when|because|unless|until|before|after|while|as|provided|providing|so|but|and|or)\b/.test(na))return{ok:true,best:r.best,score:1};}
  return null;}
/* a «find the error» sentence without its Russian note: «I was very boring at the party. (= мне было скучно)» */
const eText=c=>plain(c.f).replace(/\s*\([^()]*[а-яё][^()]*\)/gi,'').trim();
/* the same two clauses in the other order: «If it rains, I'll go» = «I'll go if it rains». An accepted answer is cut only at its real border
   (the comma after the first clause, or right before the conjunction), so «If it rains I'll go even» does not pass. Not for embedded questions
   («I don't know if he will come») and not where the conjunction belongs to the word before it («even if», «just when», «as if»). */
const CLAUSE='(?:if|when|because|although|though|unless|until|while|as soon as|before|after|even if|even though|since|whenever|as long as|in case|every time|by the time)';
const CL_NO=/\b(?:even|as|just|only|not|or|and|but|so|than|that|what|ever|right|shortly|soon|long)$/i,CL_SAY=/\b(?:know|knows|knew|wonder|wondered|ask|asks|asked|sure|see|tell|tells|told|remember|say|says|said|understand|matter|find out|check|decide|depends?|time|talks?|looks?|looked|feels?|felt|sounds?)(?: (?:me|him|her|us|them|you))?$/i;
/* «it's two years since…», «it wasn't until… that», «the day when…», «asked her doctor if…»: here the second part belongs to the first */
const CL_IT=/^it(?:'s| is| was| wasn't| isn't| has been|'s been)\b/i,CL_ASK=/\b(?:ask|asks|asked|wonder|wondered|know|knows|knew|tell|tells|told|say|says|said|sure|see|find out|check)\b/i,CL_DAY=/\b(?:day|days|time|moment|year|week|night|month|summer|winter)$/i;
function clauseSwap(a){const s=plain(a).replace(/[.!]+\s*$/,'').trim();if(/[?!.;:—–"“]/.test(s))return'';
  let m=s.match(new RegExp('^('+CLAUSE+'\\b[^,]+), ([^,]+)$','i'));if(m)return CL_NO.test(m[2])?'':m[2]+' '+m[1];
  m=s.match(new RegExp('^(.+?),? \\b('+CLAUSE+' .+)$','i'));if(!m||m[1].split(' ').length<2||m[2].split(' ').length<3||m[1].includes(',')||CL_NO.test(m[1])||CL_SAY.test(m[1])||CL_IT.test(m[1])&&/^(?:since|until)\b/i.test(m[2])||CL_DAY.test(m[1])&&/^when\b/i.test(m[2])||/^if\b/i.test(m[2])&&CL_ASK.test(m[1])||!/^(?:as soon as|even if|even though|as long as|in case|every time|by the time|\w+) (?:(?:I|you|he|she|it|we|they|my|your|his|her|our|their|the|a|an|there|this|that|everyone|everybody|someone|somebody|nobody|no one|people)\b|[A-Z])/.test(m[2]))return'';
  return m[2]+' '+m[1];}
function clauseRetry(c,given){if(!isWrite(c))return null;const g=normBase(given);if((c.w||[]).some(w=>Array.isArray(w)&&normBase(String(w[0]))===g)||(c.y==='e'&&normBase(eText(c))===g))return null;
  for(const a of c.a){const b=clauseSwap(a);if(b&&check(given,[b],null,null).ok)return{ok:true,best:a,score:1};}return null;}
/* the two phrases at the end in the other order: «I'm waiting for you at the bus stop» = «…at the bus stop for you», «on Friday at 7 p.m.» = «at 7 p.m. on Friday».
   A phrase = at/on/in/for/with + 1–4 words that start like a noun and hold no verb, conjunction or second preposition («at 7 in the evening» is one),
   or every/last/next + a time word. The last one is at/on/in/every/last/next: «for you», «with my brother» never go to the very end. Only time ↔ time or
   not-time ↔ not-time: «to the mountains on Saturday» never turns round (unit 109), «for half an hour for you» never appears. Never to/from («the entrance
   to the hospital»), never a preposition held by the word before it («good at maths», «late for work»), never a phrase after a noun («a flat with a
   balcony», «my last visit»), never a short set phrase in front («in line», «on foot»), never after a comma. A line of w or the wrong sentence never passes. */
const PH_HEAD=/^(?:at|on|in|for|with)$/i,PH_TH=/^(?:every|last|next)$/i,PH_CLOCK=/^(?:\d{1,2}(?:[:.]\d\d)?(?:[ap]\.?m\.?)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i;
const PH_BAD=/^(?:and|or|but|because|if|when|who|which|that|where|while|so|than|whose|whom|what|how|why|as|not|no|am|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|can|could|should|must|may|might|shall|to|at|on|in|for|with|from|by|about|into|onto|over|under|after|before|since|until|till|during|through|without|like|near|around|i|he|she|we|they|it|there|then|too|also|again|already|yet|still|just|very|really|please|this|these|every|today|tonight|tomorrow|yesterday|ago)$/i;
const PH_DET=/^(?:a|an|the|my|your|his|her|its|our|their|this|that|these|those|some|any|each|no|every)$/i,PH_OBJ=/^(?:it|them|him|her|me|you|us)$/i;
const PH_ING=/^(?:morning|evening|building|meeting|ceiling|wedding|spring|ring|thing|nothing|something|anything|everything|beginning|parking|shopping|clothing|painting|king|wing|string|ending|training|feeling|pudding|outing|dining)s?$/i;
const PH_START=/^(?:the|a|an|my|your|his|her|its|our|their|this|these|those|that|me|you|him|us|them|home|work|school|bed|hospital|university|college|church|class|town|night|noon|midday|midnight|dawn|time|foot|breakfast|lunch|dinner|holiday|holidays|vacation|friends|family|ages|hours|minutes|days|weeks|months|years|spring|summer|autumn|winter|weekends|business|duty|lunchtime|bedtime|present|first|once|half|quarter|several|some|many|all|each|both|other|another|people|patients|children|students|doctors|colleagues|parents|cash|money|pleasure|advance|person|public|private|general|fact|bus|car|taxi|train|plane|metro|class|room|ward|surgery|order|line|turn|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|hundred|\d[\d:.,]*(?:st|nd|rd|th|s)?)$/i;
/* words that hold the preposition after them: good at, depend on, interested in, late for, angry with… */
const PH_BIND=/^(?:interested|involved|good|bad|better|best|worse|worst|great|terrible|excellent|clever|brilliant|surprised|shocked|amazed|disappointed|look(?:s|ed|ing)?|laugh(?:s|ed|ing)?|smil(?:e|es|ed|ing)|shout(?:s|ed|ing)?|star(?:e|es|ed|ing)|point(?:s|ed|ing)?|aim(?:s|ed|ing)?|arriv(?:e|es|ed|ing)|depend(?:s|ed|ing)?|dependent|insist(?:s|ed|ing)?|rel(?:y|ies|ied|ying)|concentrat(?:e|es|ed|ing)|count(?:s|ed|ing)?|congratulat(?:e|es|ed|ing|ions?)|keen|spen[dt]s?|spending|believ(?:e|es|ed|ing)|speciali[sz](?:e|es|ed|ing)|succeed(?:s|ed|ing)?|result(?:s|ed|ing)?|part|rich|appl(?:y|ies|ied|ying)|pa(?:y|ys|id|ying)|ask(?:s|ed|ing)?|search(?:es|ed|ing)?|apologi[sz](?:e|es|ed|ing)|thank(?:s|ed|ing)?|car(?:e|es|ed|ing)|blam(?:e|es|ed|ing)|famous|responsible|ready|late|sorry|prepar(?:e|es|ed|ing)|vot(?:e|es|ed|ing)|reason|need|room|time|cure|angry|annoyed|satisfied|pleased|happy|unhappy|busy|bored|crowded|filled|covered|agree(?:s|d|ing)?|disagree(?:s|d|ing)?|deal(?:s|t|ing)?|cop(?:e|es|ed|ing)|up|wrong|compar(?:e|es|ed|ing)|help(?:s|ed|ing)?|problem|trouble|stuck|fine|ok|okay|done|finished)$/i;
const PH_MON='(?:january|february|march|april|may|june|july|august|september|october|november|december)',PH_DAY='(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?',PH_N='(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|a few|several|many|\\d+)',PH_UNIT='(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|decades?|moments?)';
const PH_TIME=new RegExp('^(?:(?:every|last|next) .+|on (?:'+PH_DAY+'(?: (?:morning|afternoon|evening|night))?|(?:the )?\\d+\\w* (?:of )?'+PH_MON+'|'+PH_MON+' \\d+\\w*|the \\d+\\w*|(?:my|your|his|her|our|their) birthday|christmas(?: day| eve)?|new year\'s (?:day|eve)|time|weekdays|(?:the )?weekends?|(?:that|this|the same|the next|the following|the first|the last) (?:day|morning|afternoon|evening|night|weekend))'+
  '|at (?:\\d.*|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|quarter)\\b.*|noon|midday|midnight|night|dawn|sunrise|sunset|the weekend|weekends|the moment|present|christmas|easter|lunchtime|dinnertime|bedtime|breakfast|lunch|dinner|first|once|the same time|that time|the time|the (?:end|beginning|start) of (?:the|my|your|his|her|our|their|this|a) \\w+)'+
  '|in (?:'+PH_MON+'(?: \\d+)?|spring|summer|autumn|winter|\\d{4}s?|the \\d{4}s|the (?:morning|afternoon|evening|night|past|future|meantime|summer|winter|spring|autumn|holidays|end|beginning|end|early morning|evening|\\d{4}s)|(?:the )?(?:spring|summer|autumn|winter) of \\d{4}|'+PH_N+' '+PH_UNIT+'|time|a moment|a minute|a second|a while)'+
  '|for (?:[\\w-]+ ){0,3}(?:'+PH_UNIT+'|nights?|ages|while|long|time|now|bit|weekend|summer|winter|holidays|moment|being)'+
  '|(?:in|on|at) (?:[\\w-]+ ){0,3}(?:'+PH_UNIT+'|'+PH_DAY+'|'+PH_MON+'|weekends?|morning|afternoon|evening|night|\\d{4}s?)'+
  '|on (?:[\\w-]+ ){0,2}'+PH_DAY+' (?:morning|afternoon|evening|night))$','i');
const PH_TAIL=new RegExp('(?:'+PH_UNIT+'|'+PH_DAY+'|'+PH_MON+'|nights?|mornings?|afternoons?|evenings?|weekends?|summer|winter|spring|autumn|time)$','i');
function phWordOk(w){w=w.replace(/'s$/i,'');return !!w&&!PH_BAD.test(w)&&!(/ing$/i.test(w)&&!PH_ING.test(w))&&!(/[a-z]{3}ed$/i.test(w)&&!/^hundred$/i.test(w))&&/^[\w'.:-]+$/.test(w);}
/* where the phrase that ends right before T[e] starts, or -1 */
function phStart(T,e){for(let n=1;n<=4;n++){const j=e-n-1;if(j<0||!phWordOk(T[e-n]))return -1;const h=T[j];
    if(PH_TH.test(h))return n<=2&&PH_TIME.test(T.slice(j,e).join(' '))&&PH_TAIL.test(T[e-1])?j:-1;
    if(PH_HEAD.test(h)){if(!PH_START.test(T[j+1])&&!/^[A-Z]/.test(T[j+1]))return -1;
      if(/^in$/i.test(h)&&/^the (?:morning|afternoon|evening)$/i.test(T.slice(j+1,e).join(' '))){let k=j-1;if(k>=1&&/^o'?clock$/i.test(T[k]))k--;if(k>=1&&PH_CLOCK.test(T[k])&&/^at$/i.test(T[k-1]))return k-1;}
      return j;}}
  return -1;}
function phraseSwap(a){const s=plain(a).replace(/(?<![ap]\.m)[.!]+\s*$/i,'').trim();if(/[?!;:—–"“”()…\/]/.test(s))return'';
  const cut=s.lastIndexOf(', '),pre=cut<0?'':s.slice(0,cut+2),T=s.slice(cut<0?0:cut+2).split(/\s+/).filter(Boolean),e=T.length;
  const j2=phStart(T,e);if(j2<2)return'';const j1=phStart(T,j2);if(j1<1)return'';const prev=T[j1-1],P1=T.slice(j1,j2).join(' '),P2=T.slice(j2).join(' ');
  const B1=T.slice(j1+1,j2);
  if(!/^(?:at|on|in|every|last|next)$/i.test(T[j2])||PH_BIND.test(prev)||PH_BAD.test(prev)&&!PH_OBJ.test(prev)||PH_DET.test(prev)||/^of$/i.test(prev)||!PH_OBJ.test(prev)&&PH_DET.test(T[j1-2]||'')||
    PH_HEAD.test(T[j1])&&B1.length===1&&/^[a-z]+$/.test(B1[0])&&!PH_OBJ.test(B1[0])&&!PH_CLOCK.test(B1[0])||PH_TIME.test(P1)!==PH_TIME.test(P2))return'';
  return pre+T.slice(0,j1).join(' ')+' '+P2+' '+P1;}
function phraseRetry(c,given){if(!isWrite(c))return null;const g=normBase(given);if((c.w||[]).some(w=>Array.isArray(w)&&normBase(String(w[0]))===g)||(c.y==='e'&&normBase(eText(c))===g))return null;
  for(const a of c.a){const b=phraseSwap(a);if(b&&check(given,[b],null,null).ok)return{ok:true,best:a,score:1};}return null;}
const CONTR=[[/\bwilln't\b/g,'willnt'],[/\bwon't\b/g,'will not'],[/\bcan't\b/g,'cannot'],[/\bshan't\b/g,'shall not'],[/n't\b/g,' not'],[/'m\b/g,' am'],[/'re\b/g,' are'],[/'ve\b/g,' have'],[/'ll\b/g,' will']];
function normBase(s){s=String(s||'').toLowerCase().replace(/(\d),(\d{3})(?!\d)/g,'$1$2').replace(/(\d)[:.](\d)/g,'$1h$2').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘`´ʼ′]/g,"'").replace(/&/g,' and ').replace(/(\d)\s*([ap])\.?\s?m\b\.?/g,'$1 $2m').replace(/(^|[^\da-z:.,])(\d{1,2})(st|nd|rd|th)?(?![\da-z])(?![:.,]\d)/g,numWord).replace(/[“”«»"]/g,' ').replace(/\.\.\.|…/g,' ').replace(/\s*\/\s*/g,' ').replace(/[.,!?;:()\[\]—–]/g,' ').replace(/\s-\s/g,' ').replace(/\s+/g,' ').trim();
  for(const [r,t] of NORM2)s=s.replace(r,t);for(const [r,t] of CONTR)s=s.replace(r,t);s=s.replace(/\bcan not\b/g,'cannot');return s.replace(/\s+/g,' ').trim();}
function variants(s){let out=[normBase(s).replace(/'d better\b/g,' had better').replace(/\s+/g,' ')];for(const [m,reps] of [["'s",[' is',' has']],["'d",[' would',' had']]]){const nx=[];for(const v of out){if(v.includes(m)){for(const r of reps)nx.push(v.split(m).join(r).replace(/\s+/g,' ').trim());}nx.push(v);}out=[...new Set(nx)].slice(0,16);}return out;}
const isEmptyAns=a=>/^\s*(—|-)\s*(\(.*\))?\s*$/.test(a);
const isEmptyIn=s=>['','-','—','0','x','нет','ничего','none','no','nothing','ничего не нужно','ytn','ybxtuj'].includes(String(s||'').trim().toLowerCase());
function lev(A,B){const m=A.length,n=B.length;let prev=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(A[i-1]===B[j-1]?0:1));prev=cur;}return prev[n];}
function sim(a,b){const A=a.split(' ').filter(Boolean),B=b.split(' ').filter(Boolean);if(!A.length&&!B.length)return 1;return 1-lev(A,B)/Math.max(A.length,B.length);}
function check(input,answers,full,f){
  const iv=new Set(variants(input));const ie=isEmptyIn(input);
  for(const a of answers){if(isEmptyAns(a)){if(ie)return{ok:true,best:a,score:1};continue;}for(const v of variants(a))if(iv.has(v))return{ok:true,best:a,score:1};}
  if(full&&!ie&&f&&String(f).includes('___')&&String(f).split('___').length===2){
    // the learner typed more than the gap: accept only a stretch of the full sentence that covers the gap itself
    // any listed answer counts (not only the one in `full`), and he's/she'd = he is|has / she would|had, as in the gap itself
    const [p0,p1]=String(f).split('___'),pre=normBase(plain(p0)),post=normBase(plain(p1).replace(/\([^)]*\)/g,' ')),ivs=[...iv].map(v=>v.split(' ').filter(Boolean)).filter(x=>x.length);
    for(const a of answers){if(isEmptyAns(a)||/\.\.\.|…|\//.test(a))continue;const na=normBase(plain(a));if(!na)continue;
      const s=na[0]==="'"?pre.replace(/(\S+)$/,'\u0002 $1'+na+' \u0003'):pre+' \u0002 '+na+' \u0003';
      for(const v of variants(s+' '+post)){const T=v.split(' ').filter(Boolean),st=T.indexOf('\u0002'),en=T.indexOf('\u0003')-1;if(st<0||en<=st)continue;const W=T.filter(x=>x!=='\u0002'&&x!=='\u0003');
        for(const I of ivs)for(let i=Math.max(0,en-I.length);i<=st;i++){if(i+I.length<en)continue;if(W.slice(i,i+I.length).join(' ')===I.join(' '))return{ok:true,best:a,score:1};}}}}
  if(full&&!ie&&f&&String(f).split('___').length>2){
    // several gaps: the whole stretch from the first gap to the last one («Had he eaten» for «Had … eaten»), or a longer piece of the sentence
    const P0=String(f).split('___').map(t=>normBase(plain(t).replace(/\([^)]*\)/g,' '))),ivs=[...iv].map(v=>v.split(' ').filter(Boolean));
    for(const a of answers){let g=plain(a).split(/\s*(?:\.\.\.|…)\s*/);if(g.length===1&&P0.slice(1,-1).every(x=>!x))g=plain(a).trim().split(/\s+/);if(g.length!==P0.length-1||g.some(x=>!x.trim()||/^[-—]$/.test(x.trim())))continue;
      let s=P0[0]+' \u0002 ';g.forEach((x,i)=>{s+=normBase(x)+(i<g.length-1?' '+P0[i+1]+' ':' \u0003 '+P0[i+1]);});
      for(const v of variants(s)){const T=v.split(' ').filter(Boolean),st=T.indexOf('\u0002'),en=T.indexOf('\u0003')-1,W=T.filter(x=>x!=='\u0002'&&x!=='\u0003');if(st<0||en<=st)continue;
        for(const I of ivs)for(let i=Math.max(0,en-I.length);i<=st;i++)if(i+I.length>=en&&W.slice(i,i+I.length).join(' ')===I.join(' '))return{ok:true,best:a,score:1};}}}
  let best=answers.find(a=>!isEmptyAns(a))||answers[0],bs=0;
  for(const a of answers){if(isEmptyAns(a))continue;const s=sim(normBase(input),normBase(a));if(s>bs){bs=s;best=a;}}
  return{ok:false,best,score:bs};
}
/* almost nothing in common: word-by-word marks would strike out the whole answer and teach nothing */
function diffFar(user,ans){const W=s=>normBase(plain(s||'')).split(' ').filter(Boolean),A=W(user),B=W(ans),n=B.length;if(n<3)return false;const left=A.slice();let k=0;for(const w of B){const i=left.indexOf(w);if(i>=0){left.splice(i,1);k++;}}return k/n<0.34;}
function diffHTML(user,ans){
  const A=String(user).trim().split(/\s+/).filter(Boolean),B=String(ans).trim().split(/\s+/).filter(Boolean);
  const nA=A.map(w=>normBase(w)),nB=B.map(w=>normBase(w));const m=A.length,n=B.length;
  const L=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)L[i][j]=nA[i]===nB[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  let i=0,j=0;const out=[];
  while(i<m&&j<n){if(nA[i]===nB[j]){out.push(esc(B[j]));i++;j++;}else if(L[i+1][j]>=L[i][j+1]){out.push('<del>'+esc(A[i])+'</del>');i++;}else{out.push('<ins>'+esc(B[j])+'</ins>');j++;}}
  while(i<m)out.push('<del>'+esc(A[i++])+'</del>');while(j<n)out.push('<ins>'+esc(B[j++])+'</ins>');
  return out.join(' ');
}

