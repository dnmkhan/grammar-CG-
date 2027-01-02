/* ================= why is this answer wrong: a diagnosis without the internet and without an AI key =================
   dgWhy(c, given) -> {k, lab, t} or null. Works on what the learner typed, for the mistakes Russian speakers really make.
   Two kinds of rules, both CONTRASTIVE, so a correct but unlisted answer is not scolded:
   1) DG_P: a pattern that is wrong English («must to go», «did went»), present in the answer and absent from every accepted answer;
   2) dgOps: the difference from the nearest accepted answer, word by word (a lost article, a lost «is», another tense).
   The text names the kind of mistake and never the right word: it is also shown BEFORE the second try (see doCheck in 09).
   Checked on all wrong / right pairs of the units by tests/diagnose_test.py. */
const DG_SUBJ='i|you|he|she|it|we|they|this|that|(?:my|your|his|her|our|their|the) [a-z]+',DG_MOD='must|can|cannot|could|should|may|might|will|would|shall',DG_NUM='a|an|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|\\d+|several|many|a few|a couple of|some|half an';
const DG_BE=new Set('am is are was were be been being'.split(' ')),DG_ART=new Set(['a','an','the']),DG_DO=new Set(['do','does','did']),DG_HAVE=new Set(['have','has','had']);
const DG_PREP=new Set('in on at to for from of by with about into onto over under between during since until off out up after before through towards against without'.split(' '));
const DG_PRON=new Set('it there i you he she we they'.split(' '));
let dgV=null;
function dgVerbs(){if(dgV)return dgV;if(!VERBS.length)return{v1:new Set(),v2:new Set(),v3:new Set(),m2:{},m3:{}};
  const v1=new Set(),v2=new Set(),v3=new Set(),m2={},m3={};
  for(const v of VERBS){const a=v.v1.toLowerCase();v1.add(a);for(const x of verbForms(v.v2)){v2.add(x);(m2[x]||(m2[x]=[])).push(a);}for(const x of verbForms(v.v3)){v3.add(x);(m3[x]||(m3[x]=[])).push(a);}}
  return dgV={v1,v2,v3,m2,m3};}
const DG_REG='agree work live like want need know think feel study play look ask call help start stop wait watch learn use try talk walk visit love hate prefer enjoy finish open close clean cook dance travel move arrive depend listen believe remember understand happen seem mean own belong consist contain cost stay cry worry carry rain cook pass miss smoke suggest'.split(' ');
/* words for comparison: contractions are open, «she's» is «she is» or «she has» by what follows */
function dgTx(s){return normBase(plain(String(s))).replace(/\b(he|she|it|that|there|who|what|where|how|here|[a-z]+)'s (?=(?:already |just |never |ever |always |recently )?(?:been|got|gone|had|become|lived|worked|known|done)\b)/g,'$1 has ').replace(/\b(he|she|it|that|there|who|what|where|how|here)'s\b/g,'$1 is').replace(/\blet us\b/g,"let's").replace(/\bcannot\b/g,'can not').trim();}
const dgS3=w=>/(?:s|x|z|ch|sh|o)$/.test(w)?w+'es':/[^aeiou]y$/.test(w)?w.slice(0,-1)+'ies':w+'s';
function dgIng(w){return /ie$/.test(w)?w.slice(0,-2)+'ying':/[^e]e$/.test(w)?w.slice(0,-1)+'ing':w+'ing';}
const dgIngOf=(b,x)=>x===dgIng(b)||(/ing$/.test(x)&&(x===b+'ing'||x===b+b.slice(-1)+'ing'));
function dgEdOf(b,x){return x===b+'ed'||x===b+'d'||x===b+b.slice(-1)+'ed'||(/y$/.test(b)&&x===b.slice(0,-1)+'ied');}
function dgPastOf(b,x){const V=dgVerbs();return dgEdOf(b,x)||(V.m2[x]||[]).includes(b);}
function dgV3Of(b,x){const V=dgVerbs();return dgEdOf(b,x)||(V.m3[x]||[]).includes(b);}
const dgIsV2=w=>{const V=dgVerbs();return V.v2.has(w)&&!V.v1.has(w);};
const dgOnlyV2=w=>{const V=dgVerbs();return V.v2.has(w)&&!V.v1.has(w)&&!V.v3.has(w);};
const dgEd=w=>/[a-z]{2}ed$/.test(w)&&!/^(?:need|feed|bleed|speed|succeed|exceed|proceed|breed|seed|bed|red|shed|wed|embed|hundred|indeed|agreed)$/.test(w);
const dgBase=w=>{const V=dgVerbs();return(V.v1.has(w)&&!V.v3.has(w))||DG_REG.includes(w);};

/* «in May» is a month, not a verb */
const dgMay=s=>s.replace(/\b(in|since|last|next|by|until|till|before|after|every|early|late) may\b/g,'$1 month');
/* [key, title, test(sentence) -> matched text or null, explanation] */
const DG_P=[
 ['modal-to','Лишнее to',s=>/\ba must to\b|\b(?:what|all|everything|as [a-z]+ as|whatever|the best|way)(?: that)? (?:i|you|he|she|it|we|they) (?:can|could|will|would|might|may) to\b/.test(s)?null:(dgMay(s).match(new RegExp(`\\b(${DG_MOD})(?: not)?(?: (?:i|you|he|she|it|we|they))? to [a-z]+`))||[])[1],m=>`После **${m==='cannot'?'can':m}** глагол идёт сразу, без **to**.`],
 ['do-to','Лишнее to',s=>(s.match(/\b(do|does|did) not to [a-z]+/)||[])[1],m=>`После **${m} not** глагол идёт сразу, без **to**.`],
 ['did-v2','Два прошедших времени',s=>{const m=s.match(new RegExp(`\\bdid(?: not)?(?: (?:${DG_SUBJ}))?(?: (?:ever|really|usually|always))? ([a-z]+)`));return m&&(dgIsV2(m[1])||dgEd(m[1]))&&!/^(?:was|were)$/.test(m[1])&&!/\b(?:what|that|all|everything|nothing|anything|thing|things|test|tests|work|job) (?:i|you|he|she|it|we|they|(?:the|my|your|his|her|our|their) [a-z]+|[a-z]+) did\b|\b(?:who|that|which) did (?:the|my|your|his|her|our|their|a|it|this|that)\b/.test(s)?m[1]:null;},()=>'**did** уже показывает прошлое. Глагол после него стоит в начальной форме.'],
 ['to-v2','Форма после to',s=>{const m=s.match(/\b(?:want|wants|wanted|decided|need|needs|needed|used|going|like|have|has|had|try|tried|forgot|hope|hoped|plan|planned|able|ready|important|easy|hard) to ([a-z]+)/);return m&&dgIsV2(m[1])&&!/^(?:left|felt|found|saw|ground|wound)$/.test(m[1])?m[1]:null;},()=>'После **to** глагол стоит в начальной форме, даже если речь о прошлом.'],
 ['modal-v2','Форма после модального глагола',s=>{const m=dgMay(s).match(new RegExp(`\\b(${DG_MOD})(?: not)?(?: (?:i|you|he|she|it|we|they))? ([a-z]+)`));return m&&(dgIsV2(m[2])||dgEd(m[2]))&&!/^(?:had|shred|speed|need)$/.test(m[2])?m[1]:null;},(m,R)=>R.some(r=>new RegExp(`\\b(?:${DG_MOD})(?: not)? have\\b`).test(r))?`О прошлом после **${m}** говорят через have и третью форму глагола.`:`После **${m}** глагол стоит в начальной форме.`],
 ['modal-s','Окончание после модального глагола',s=>{const m=s.match(new RegExp(`\\b(?:he|she|it) (${DG_MOD})(?: not)? ([a-z]+s)\\b`));return m&&dgVerbs().v1.has(m[2].replace(/(?:(?<=[sxzho])e)?s$/,''))||m&&DG_REG.includes(m[2].slice(0,-1))?m[1]:null;},m=>`После **${m}** глагол не меняется: окончание -s не нужно.`],
 ['does-s','Два раза -s',s=>{const m=s.match(/\bdoes(?: not)?(?: (?:he|she|it|this|that|(?:my|your|his|her|our|their|the) [a-z]+))? ([a-z]+)/);if(!m)return null;const w=m[1];if(!/s$/.test(w)||/ss$/.test(w)||w==='depends')return null;const V=dgVerbs();for(const b of [w.slice(0,-1),w.slice(0,-2),w.replace(/ies$/,'y')])if(V.v1.has(b)||DG_REG.includes(b))return w;return null;},()=>'Окончание -s уже есть в **does**. Сам глагол стоит без -s.'],
 ['have-v2','Не та форма после have',s=>{const m=s.match(/\b(?:have|has|had)(?: not)?(?: (?:i|you|he|she|it|we|they))?(?: (?:just|already|never|ever|always|recently|also))? ([a-z]+)/);return m&&dgOnlyV2(m[1])&&!/^(?:was|were)$/.test(m[1])&&!/\b(?:the|a|an|my|your|his|her|our|their|this|that|what|all|everything|only|one) (?:[a-z]+ )?(?:i|you|he|she|we|they|(?:the|my|your|his|her) [a-z]+) (?:have|has|had) /.test(s)?m[1]:null;},m=>`**${m}** — это вторая форма (Past simple). После have / has / had нужна третья.`],
 ['be-base','Лишний глагол be',s=>{const m=s.match(/\b(i am|(?:you|we|they) are|(?:he|she|it) is)(?: not)?(?: (?:very|really|always|usually|often|never|also))? ([a-z]+)\b/);return m&&dgBase(m[2])&&!/^(?:like|open|close|clean|fit|light|mean|own|present|well|hurt|cost|welcome|let|worth|cool|dry|warm|slow|calm|free|clear|empty|complete|separate|correct|quiet|love|hope|work|study|sleep|call|answer|change|cause|help|need|walk|look|visit|rest|practice)$/.test(m[2])?m[1].split(' ')[1]:null;},m=>`Здесь **${m}** стоит рядом с обычным глаголом. Нужно что-то одно: либо глагол без be, либо be и форма на -ing.`],
 ['more-er','Двойное сравнение',s=>(s.match(/\bmore (?:better|worse|further|(?:eas|happ|heav|bus|funn|health|prett|angr|hungr|nois|dirt|luck|earl|friendl|laz|ugl|dr|tid|sunn|cloud)ier|(?:cheap|old|young|tall|short|long|fast|slow|strong|weak|small|great|hard|soft|high|low|deep|dark|light|warm|cold|cool|clean|quick|loud|quiet|smart|kind|rich|poor|new|near|thick|thin|hot|big|fat|wet|sad|nic|larg|lat|saf|wid|clos|simpl|strang)[a-z]{0,2}er)\b(?! (?:patients|people|students|children|doctors|nurses|clinics|hospitals|houses|flats|cars|men|women|words|tests|books|cities|countries))/)||[])[0],m=>'Сравнение показывают один раз: либо окончание **-er**, либо слово **more**.'],
 ['most-est','Двойная степень',s=>(s.match(/\bmost (?:best|worst|[a-z]{2,}est)\b/)||[])[0],()=>'Превосходную степень показывают один раз: либо окончание **-est**, либо слово **most**.',s=>/\bmost (?:honest|modest|interest|forest|guest|test|rest|west)/.test(s)],
 ['if-will','Будущее после if и when',s=>/\b(?:know|knows|knew|wonder|wonders|ask|asked|sure|tell|say|said|see|remember|asks|understand|doubt|doubts|decide|told|idea|check|out|clear) (?:[a-z]+ )?(?:if|when)\b|\b(?:day|time|moment|year) when\b|\bif you will excuse\b|\bwill$/.test(s)?null:(s.match(new RegExp(`\\b(if|when|unless|until|before|after|as soon as) (?:${DG_SUBJ}) will\\b`))||[])[1],m=>`После **${m}** о будущем говорят в настоящем времени, без will.`],
 ['day-prep','Предлог времени',s=>(s.match(/\b(?:in|at) (?:the )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\b(?!')/)||[])[0],()=>'С днями недели и датами нужен другой предлог, не in и не at.'],
 ['month-prep','Предлог времени',s=>(s.match(/\b(?:on|at) (?:january|february|march|april|june|july|august|september|october|november|december|(?:19|20)\d\d|the (?:summer|winter|spring|autumn)$)\b(?! \d)/)||[])[0],()=>'С месяцами, годами и временами года нужен другой предлог.',s=>/\b(?:on|at) (?:january|february|march|april|june|july|august|september|october|november|december) (?:the )?(?:[a-z]+(?:st|nd|rd|th)|first|second|third|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|twenty|thirty)\b/.test(s)],
 ['since-dur','since или for',s=>(s.match(new RegExp(`\\bsince (?:${DG_NUM})(?: [a-z]+)? (?:day|week|month|year|hour|minute)s?\\b(?! ago)`))||[])[0],()=>'**since** называет момент, когда всё началось. Здесь длительность («сколько времени»), для неё есть другое слово.',(s,R)=>!R.some(r=>/\bfor\b/.test(r))],
 ['for-point','since или for',s=>(s.match(/\bfor (?:19\d\d|20\d\d|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|august|september|october|november|december|last (?:week|month|year|summer)|i was|he was|she was)\b/)||[])[0],()=>'**for** отвечает на вопрос «как долго». Здесь момент, с которого всё началось, для него есть другое слово.',(s,R)=>!R.some(r=>/\bsince\b/.test(r))],
 ['ving-after','Форма после глагола',s=>{const m=s.match(/\b(enjoy|enjoys|enjoyed|finish|finished|avoid|avoided|(?:would you|do not|does not|did not|do you|not) mind|suggest|suggested|give up|gave up) to ([a-z]+)/);return m&&(dgVerbs().v1.has(m[2])||DG_REG.includes(m[2])||/^(?:swim|smoke|cook|dance|open|close|visit|move|try)$/.test(m[2]))?m[1].replace(/^.* /,''):null;},m=>`После **${m}** следующий глагол получает **-ing**, а не to.`],
 ['to-after','Форма после глагола',s=>{const m=s.match(/\b(want|wants|wanted|decide|decides|decided|hope|hopes|hoped|promise|promised|refuse|refused|plan|planned|agree|agreed|offer|offered|manage|managed|afford|need) ([a-z]{2,}ing)\b/);return m&&!/^(?:thing|something|anything|nothing|everything|morning|evening|during|string|ring|king|bring|spring|training|parking|painting|meeting|building|swimming|driving|shopping|clothing|nursing|housing|screening|counselling|counseling|teaching|nothing)$/.test(m[2])&&m[1]!=='need'?m[1]:null;},m=>`После **${m}** нужен **to** и начальная форма глагола, а не -ing.`],
 ['prep-v','Глагол после предлога',s=>{const m=s.match(/\b(good at|bad at|interested in|afraid of|tired of|fond of|instead of|without|thank you for|thanks for|sorry for|think of|thinking of|look forward to|looking forward to|dream of|keen on) (?:to )?([a-z]+)\b/);return m&&dgBase(m[2])&&!/^(?:work|study|help|play|talk|walk|love|use|look|call|start|visit|dance|rest|sleep|cost|dream|travel|move|cook|like|need|change|hate|drink|fight|cut|stay|cry|worry|rain|smoke|fly|run|ring|bet|drive|break|hurt|hold|spend|sound|own|mean|open|close|clean|want|pay|cause|cost|hope)$/.test(m[2])?m[1]:null;},m=>`После **${m}** глагол получает **-ing**.`],
 ['depend','Калька с русского',s=>/\bdepend(?:s|ed|ing)? (?:from|of)\b/.test(s)?'x':null,()=>'По-русски «зависеть от», а в английском у depend свой предлог, не from и не of.'],
 ['explain','Калька с русского',s=>/\bexplain(?:s|ed)? (?:me\b|(?:him|her|us|them) (?:the|this|that|a|how|why|what|my|your|it)\b)/.test(s)?'x':null,()=>'После **explain** сразу идёт то, что объясняют. Кому — только с **to**: explain … to someone.'],
 ['discuss','Лишний предлог',s=>/\bdiscuss(?:ed|es|ing)? about\b/.test(s)?'x':null,()=>'**discuss** уже значит «обсуждать что-то», предлог после него не нужен.'],
 ['listen','Пропущен предлог',s=>/\blisten(?:s|ed|ing)? (?:music|me|him|her|them|us|the|my (?:favourite |new |old )?(?:music|teacher|doctor|mother|father|mum|dad|song|heart|lungs|chest|parents|grandmother|grandfather)|your (?:music|heart|lungs|chest|heartbeat|doctor|teacher)|a|this|podcasts?|songs?)\b/.test(s)?'x':null,()=>'После **listen** перед тем, что слушают, нужен предлог.'],
 ['feel-self','Калька с русского',s=>/\bfe(?:el|els|lt|eling) (?:myself|yourself|himself|herself|ourselves|themselves)\b/.test(s)?'x':null,()=>'По-русски «чувствую себя», а **feel** обходится без «себя».'],
 ['go-home','Лишний предлог',s=>(s.match(/\b(?:go|goes|going|went|gone|come|came|coming|get|got) to (home|here|there|abroad|downtown)\b/)||[])[1],m=>`Перед **${m}** предлог to не нужен: это уже «куда».`],
 ['married','Калька с русского',s=>new RegExp(`\\b(?:married|marry) (?:on|with|for) (?!the |\\d|a (?:baby|child|son|daughter|big|small)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:january|february|march|april|may|june|july|august|september|october|november|december)|children|kids|love|money|(?:${DG_NUM.replace('a|an|','')})\\b|a (?:long|year|week|month|few)|[a-z]+ (?:day|years|months|weeks))`).test(s)?'x':null,()=>'По-русски «женат на», «замужем за». В английском предлог другой, а после глагола marry его нет вообще.'],
 ['arrive','Предлог после arrive',s=>/\barrive(?:s|d)? to\b(?! (?:find|see|help|discover|learn|hear|be|meet)\b)/.test(s)?'x':null,()=>'После **arrive** не бывает to: предлог показывает место, а не направление.'],
 ['answer-to','Лишний предлог',s=>/(?:^|\b(?:i|you|he|she|we|they|to|not|will|can|must|should|please|and|did|always|never) )(?:answer|answered|answers) (?:to|on) (?:my|the|your|his|her|this|me|all|a)\b/.test(s)&&!/\banswer(?:s|ed)? on (?:my|the|your) (?:phone|way|exam|test)\b/.test(s)?'x':null,()=>'После глагола **answer** предлог не нужен: сразу на что или кому отвечают.'],
 ['say-me','say или tell',s=>/\b(?:say|says|said) (?:me|him|us|them|her(?= (?:that|the|a|to|about|he|she|i|it|we|they|you|not|what|how|where|when|why|yes|no|hello)\b|$))\b/.test(s)?'x':null,()=>'Если назван слушатель («сказал мне»), нужен другой глагол, не say.'],
 ['tell-to','Лишний предлог',s=>/\b(?:tell|tells|told) to (?:me|him|her|us|them|my|the)\b/.test(s)?'x':null,()=>'После **tell** сразу идёт человек, без to.'],
 ['double-neg','Двойное отрицание',s=>/\b(?:not|never) (?:(?!(?:i|you|he|she|it|we|they|and|but|or|so) )[a-z]+ ){0,2}(?:nothing|nobody|nowhere|no one|never)\b|\b(?:nobody|nothing|no one|none of [a-z]+) (?:do|does|did|is|are|was|were|has|have|can|will|could) not\b/.test(s)?'x':null,()=>'В английском предложении одно отрицание. По-русски «никто не…», а здесь «не» лишнее.'],
 ['it-people','Подлежащее',s=>(s.match(/(?<!\b(?:who|that|which)\b.*)(?<!\b(?:of|with|for|in|about|by|to|from|at|on|after|than|except) (?:the |these |those |our |my |your |his |her |their )?(?:[a-z]+ )?)\b(people|children|police|men|women) (?:is|was|has)\b/)||[])[1],m=>`**${m}** — это множественное число («они»), и глагол должен быть таким же.`],
 ['uncount','Неисчисляемое слово',s=>(s.match(/\b(informations|advices|homeworks|furnitures|luggages|knowledges|moneys|equipments|an? (?:information|advice|homework|furniture|luggage|money|equipment|news|bread|traffic)(?= (?:to|for|about|on|from|in|at|and|but|is|was|because|with|yesterday|today|please|every)\b|$))\b/)||[])[1],()=>'Это слово в английском не считают: у него нет ни артикля a, ни формы на -s.'],
];
/* the way from the learner's words to the accepted ones: [op, given word, right word, place in the right answer] */
function dgAlign(A,B){const m=A.length,n=B.length,L=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i?j?0:i:j));
  const near=(a,b)=>a===b?0:a[0]===b[0]&&a.length>2&&b.length>2&&a.slice(0,3)===b.slice(0,3)?1:1.3; // a form of the same word is a better pair than another word
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)L[i][j]=Math.min(L[i-1][j]+1,L[i][j-1]+1,L[i-1][j-1]+near(A[i-1],B[j-1]));
  const o=[];let i=m,j=n;while(i||j){if(i&&j&&Math.abs(L[i][j]-L[i-1][j-1]-near(A[i-1],B[j-1]))<1e-9){if(A[i-1]!==B[j-1])o.unshift(['s',A[i-1],B[j-1],j-1]);i--;j--;}else if(i&&Math.abs(L[i][j]-L[i-1][j]-1)<1e-9)o.unshift(['x',A[--i],'',j]);else o.unshift(['m','',B[--j],j]);}
  return o;}
function dgKind(s){const V=dgVerbs();let m;
  if(/\b(?:have|has)(?: not)?(?: (?:i|you|he|she|it|we|they|[a-z]+ [a-z]+))?(?: (?:just|already|never|ever|always|recently|only))? been [a-z]+ing\b/.test(s))return'ppc';
  if((m=s.match(/\b(?:have|has)(?: not)?(?: (?:i|you|he|she|it|we|they|(?:the|my|your|his|her|our|their|this) [a-z]+))?(?: (?:just|already|never|ever|always|recently|only|also))? (?!got\b)([a-z]+)\b/))&&(V.v3.has(m[1])||dgEd(m[1])||m[1]==='been'))return'pp';
  if((m=s.match(/\bhad(?: not)?(?: (?:i|you|he|she|it|we|they))?(?: (?:just|already|never|ever|always|only))? ([a-z]+)\b/))&&(V.v3.has(m[1])||dgEd(m[1])))return'past-perf';
  if(/\b(?:was|were)(?: not)?(?: (?:i|you|he|she|it|we|they|the [a-z]+|my [a-z]+|your [a-z]+))? [a-z]{2,}ing\b/.test(s))return'pastc';
  if(/\b(?:am|is|are)(?: not)?(?: (?:i|you|he|she|it|we|they|the [a-z]+|my [a-z]+|your [a-z]+))?(?: (?:always|still|just|also))? (?!going to |boring|interesting|exciting|amazing|surprising|tiring|missing|willing|nothing|something|during|morning|evening)[a-z]{2,}ing\b/.test(s))return'presc';
  if(/\bwill\b/.test(s))return'will';if(/\bgoing to\b/.test(s))return'going';if(/\b(?:would|could|should|might|may|must|can)\b/.test(s))return'modal';
  if((m=s.match(/\b(?:am|is|are|was|were)(?: not)?(?: (?:i|you|he|she|it|we|they|the [a-z]+|this [a-z]+))?(?: (?:often|usually|always|never|also|still))? ([a-z]+)\b/))&&(V.v3.has(m[1])||dgEd(m[1])))return'pass';
  if(/\bdid\b/.test(s))return'past';
  const W=s.split(' ');if(W.some(w=>dgIsV2(w)||w==='was'||w==='were'))return'past';if(W.some((w,i)=>dgEd(w)&&!DG_BE.has(W[i-1])))return'past';
  return'pres';}
const DG_TT={
 'pp>past':'Здесь нужно простое прошедшее: назван момент в прошлом или рассказ о том, что уже закончилось. Present perfect с этим не дружит.',
 'past>pp':'Здесь важна связь с настоящим: результат, опыт или период, который ещё идёт. Простое прошедшее её не показывает.',
 'ppc>past':'Здесь нужно простое прошедшее: действие закончилось в названное время.',
 'pres>pp':'Здесь прошлое связано с настоящим: результат уже есть или период тянется до сих пор. По-русски это часто настоящее время, а в английском нужен perfect.','presc>pp':'Здесь прошлое связано с настоящим: результат уже есть или период тянется до сих пор. По-русски это часто настоящее время, а в английском нужен perfect.',
 'pres>ppc':'Процесс начался раньше и дошёл до этого момента («уже два часа», «вот почему я устал»). Одного настоящего времени мало, нужен perfect continuous.','presc>ppc':'Процесс начался раньше и дошёл до этого момента («уже два часа», «вот почему я устал»). Одного настоящего времени мало, нужен perfect continuous.',
 'presc>pres':'Continuous здесь не подходит: это факт, привычка, состояние или расписание, а не процесс.',
 'pres>presc':'Действие показано в процессе, временным или уже запланированным. Для этого нужен Continuous.',
 'pastc>past':'Действие показано целиком: случилось и закончилось. Прошедшее Continuous описывает процесс или фон.',
 'past>pastc':'Нужен процесс в прошлом: действие было в разгаре. Подумай о форме на -ing.',
 'pres>past':'Речь о прошлом, а глагол стоит в настоящем.','presc>past':'Речь о прошлом, а глагол стоит в настоящем.','past>pres':'Речь о том, что верно обычно или сейчас, а глагол стоит в прошедшем.',
 'past>past-perf':'Из двух прошлых событий это случилось раньше. Чтобы показать порядок, нужен Past perfect.','past-perf>past':'Здесь события идут по порядку, поэтому хватает простого прошедшего.','pp>past-perf':'Точка отсчёта здесь в прошлом, поэтому have / has не подходит.'};
/* two forms of one verb, or two helpers */
const dgAux=w=>DG_BE.has(w)||DG_HAVE.has(w)||DG_DO.has(w)||w==='will';
function dgLemma(a,b){if(dgAux(a)&&dgAux(b))return true;const f=(x,y)=>y===dgS3(x)||dgIngOf(x,y)||dgPastOf(x,y)||dgV3Of(x,y);if(f(a,b)||f(b,a))return true;
  const V=dgVerbs(),B=w=>new Set([...(V.m2[w]||[]),...(V.m3[w]||[]),...(/ing$/.test(w)?[w.slice(0,-3),w.slice(0,-3)+'e',w.slice(0,-4)]:[]),...(/ed$/.test(w)?[w.slice(0,-2),w.slice(0,-1)]:[]),...(/s$/.test(w)?[w.slice(0,-1)]:[])]);const X=B(a);return[...B(b)].some(w=>w.length>1&&X.has(w));}
const DG_PAIR=[[['much','many'],'много: считаем или нет','**many** — с тем, что считают поштучно, **much** — с тем, что не считают.'],[['little','few'],'мало: считаем или нет','**few** — с тем, что считают поштучно, **little** — с тем, что не считают.'],[['fewer','less'],'меньше: считаем или нет','**fewer** — с тем, что считают поштучно, **less** — с тем, что не считают.'],
 [['some','any'],'some или any','**some** живёт в утверждениях и просьбах, **any** — в вопросах и отрицаниях.'],[['this','these'],'Один или много','Проверь число: **this** — один, **these** — несколько.'],[['that','those'],'Один или много','Проверь число: **that** — один, **those** — несколько.'],
 [['who','which'],'who или which','**who** — о людях, **which** — о вещах.'],[['good','well'],'good или well','**good** описывает, какой это предмет или человек, **well** — как что-то делают.'],[['make','do'],'make или do','**make** — создать результат, **do** — выполнять занятие. Многие сочетания просто запоминают.'],
 [['say','tell'],'say или tell','**tell** — когда назван слушатель, **say** — когда важны сами слова.'],[['said','told'],'say или tell','**told** — когда назван слушатель, **said** — когда важны сами слова.'],[['during','while'],'during или while','**while** — перед «кто + что делал», **during** — перед существительным.'],
 [['than','then'],'than или then','**than** — «чем» в сравнении, **then** — «потом».'],[['so','such'],'so или such','**such** — перед существительным (даже с прилагательным), **so** — перед одним прилагательным.'],[['too','enough'],'too или enough','**too** — «слишком», **enough** — «достаточно».'],[['still','yet'],'still или yet','**still** — «всё ещё», **yet** — «ещё не» или «уже?» в конце.'],[['already','yet'],'already или yet','**already** — «уже» в утверждении, **yet** — в вопросе и отрицании.'],
 [['his','her'],'his или her','Смотри, чей предмет: его или её. Род самого предмета не важен.'],[['its','his'],'Чей','Для вещей и животных своё слово, для мужчины своё.'],[['a','an'],'a или an','Смотри на первый ЗВУК следующего слова: перед гласным звуком нужен вариант с n.'],[['until','by'],'by или until','**until** — действие длится до момента, **by** — случится не позже него.'],[['if','when'],'if или when','**when** — это точно случится, **if** — может и не случиться.']];
function dgOps(c,g,refs){
  const G=g.split(' ').filter(Boolean);let R=null,O=null;for(const r of refs){const B=r.split(' ').filter(Boolean),o=dgAlign(G,B);if(!O||o.length<O.length){O=o;R=B;}}
  if(!O||!O.length)return null;const rs=R.join(' ');
  if(G.length===R.length&&G.slice().sort().join(' ')===R.slice().sort().join(' ')){
    const q=/\b(?:know|wonder|tell me|ask|asked|remember|sure|understand) (?:where|what|when|why|how|who|if)\b/.test(rs);
    return{k:'order',lab:'Порядок слов',t:q?'Слова верные, порядок другой. Внутри длинного предложения вопрос теряет вопросительный порядок: сначала кто, потом глагол.':/\?/.test(plain(c.full||c.a[0]||''))?'Слова верные, порядок другой. В вопросе вспомогательный глагол стоит перед тем, кто действует.':'Слова верные, порядок другой. Обычно так: кто → делает → что → где → когда, а always, never, already стоят перед главным глаголом.'};}
  if(O.length>4||O.length>Math.max(2,R.length*.6))return null;
  // the tense is asked first: «have seen» for «saw» is one mistake, not two
  const kg=dgKind(g),kr=dgKind(rs),unreal=/\b(?:wish|if|would rather|time)\b/.test(rs),haveBoth=O.length===1&&/\b(?:have|has|had)\b/.test(g)&&/\b(?:have|has|had)\b/.test(rs);
  const verbish=!unreal&&!haveBoth&&!O.some(([op,a,b])=>b==='to'||a==='to')&&O.every(([op,a,b])=>op==='s'?dgLemma(a,b)||DG_PREP.has(a):dgAux(a||b)||(a||b)==='not')&&O.some(([op,a,b])=>op==='s'&&dgLemma(a,b));
  const lone=O.length===1,[op,a,b,at]=O[0];
  if(lone&&op==='m'){
    if(DG_BE.has(b)&&kr!=='pp')return{k:'no-be',lab:'Пропущен глагол be',t:'По-русски его не слышно, а в английском без него предложение не собирается.'};
    if(DG_ART.has(b))return{k:'no-art',lab:'Не хватает артикля',t:'По-русски его нет, а здесь он нужен. Реши: это «один какой-то» или «тот самый», единственный.'};
    if(b==='do'&&/\b(?:do|does|did)\b/.test(g))return{k:'no-do',lab:'Нет самого глагола',t:'Помощник есть, а главного глагола («делать») не хватает.'};
    if(DG_DO.has(b))return{k:'no-do',lab:'Нет вспомогательного глагола',t:'Вопрос и отрицание с обычным глаголом строятся с помощником, одного глагола мало.'};
    if(b==='have'&&/^(?:must|can|could|should|may|might|would|will|not)$/.test(R[at-1]||''))return{k:'no-have',lab:'Нет have',t:'Без **have** это о настоящем или будущем. О прошлом после модального глагола говорят через have и третью форму.'};
    if(DG_HAVE.has(b)&&!unreal&&!/\b(?:have|has|had)\b/.test(g)&&/^(?:pp|ppc|past-perf)$/.test(kr)){const w=R.slice(at+1).find(x=>dgVerbs().v3.has(x)||dgEd(x)||x==='been');if(kr==='pp'&&w&&w!=='been'&&(dgEd(w)||dgVerbs().v2.has(w)))return{k:'t:past>pp',lab:'Другое время',t:DG_TT['past>pp']};}
    if(DG_HAVE.has(b)&&!unreal&&!/\b(?:have|has|had)\b/.test(g)&&/^(?:pp|ppc|past-perf)$/.test(kr))return{k:'no-have',lab:'Нет вспомогательного глагола',t:'Третья форма или been не стоят сами по себе: перед ними нужен помощник.'};
    if(b==='to')return{k:'no-to',lab:'Не хватает to',t:'Между этими словами нужна маленькая частица или предлог.'};
    if(b==='it'&&at&&!dgAux(R[at+1]||'')&&!/^(?:can|could|may|might|must|should|would|takes?|took|looks?|seems?|seemed|depends|rains?|rained)$/.test(R[at+1]||''))return{k:'no-obj',lab:'Не хватает «что»',t:'По-русски «это» можно не говорить, а в английском этому глаголу нужно дополнение.'};
    if(DG_PRON.has(b)&&!(b==='i'&&!at&&/^(?:hope|think|guess)$/.test(R[1]||''))&&(!at||/^(?:if|when|because|that|although|but|and|so|while|until|after|before|unless|think|hope|know|say|said|says|where|why|how|who|is|are|was|were|do|does|did|can|will|would)$/.test(R[at-1]||''))&&(dgAux(R[at+1]||'')||dgBase(R[at+1]||'')||dgIsV2(R[at+1]||'')||/^(?:can|could|may|might|must|should|would|not|[a-z]+s|[a-z]+ed)$/.test(R[at+1]||'')||/^(?:is|are|was|were)$/.test(R[at-1]||'')))return{k:'no-subj',lab:'Нет подлежащего',t:'В английском у каждого глагола есть «кто» или «что», даже если по-русски мы их не называем («холодно», «есть»).'};
    if(DG_PREP.has(b))return{k:'no-prep',lab:'Не хватает предлога',t:'Одно маленькое слово потерялось. Проверь, чем связаны слова в середине.'};
    if(b==='not')return{k:'no-not',lab:'Потерялось «не»',t:'Смысл отрицательный, а в твоём ответе отрицания нет.'};}
  if(lone&&op==='x'){
    if(DG_ART.has(a))return{k:'x-art',lab:'Лишний артикль',t:`Здесь **${a}** не нужен: речь о чём-то вообще, о неисчисляемом, об имени или об устойчивом сочетании.`};
    if(a==='to')return{k:'x-to',lab:'Лишнее to',t:'Здесь **to** не нужно. Проверь слово прямо перед ним.'};
    if(DG_BE.has(a))return{k:'x-be',lab:'Лишний глагол be',t:`Слово **${a}** здесь лишнее: в предложении уже есть свой глагол.`};
    if(DG_PREP.has(a)&&at<R.length)return{k:'x-prep',lab:'Лишний предлог',t:`Предлог **${a}** здесь не нужен.`};
    if(DG_DO.has(a)&&/^(?:better|rather|hope|not)$/.test(G[G.indexOf(a)-1]||''))return{k:'x-do',lab:'Лишний помощник',t:`Слово **${a}** здесь не нужно.`};}
  {const e=O.find(([op,a])=>op==='s'&&/ed$/.test(a)&&!dgVerbs().v2.has(a)&&!dgVerbs().v3.has(a)&&[...dgVerbs().v1].some(v=>dgEdOf(v,a)&&v!=='be'));if(e&&dgLemma(e[1],e[2]))return{k:'irreg',lab:'Неправильный глагол',t:`Формы **${e[1]}** нет: этот глагол меняется не через -ed, его формы нужно помнить.`};}
  if(lone&&op==='s'){
    if(/^(?:our|your|her|their)s?$/.test(a)&&(b===a+'s'||a===b+'s'))return{k:'poss',lab:'Чей',t:'Перед предметом стоит короткая форма, а форма на **-s** заменяет его целиком («мой» — «это моё»).'};
    for(const [w,lab,t] of DG_PAIR)if(w.includes(a)&&w.includes(b))return{k:'pair',lab,t};
    if(DG_ART.has(a)&&DG_ART.has(b))return{k:'art',lab:'Другой артикль',t:'Спроси себя: собеседник уже знает, о каком именно предмете речь, или это «один какой-то»?'};
    if((/^(?:have>has|are>is|were>was)$/.test(a+'>'+b)||b===dgS3(a))&&/\b(?:government|who|team|family|police|staff|committee|crew|public|audience|organi[sz]ation)$/.test(R.slice(0,at).join(' ').replace(/ (?:not|always|never|just|already)$/,'')))return{k:'coll',lab:'Число',t:'Слова вроде team и staff в британском английском бывают и «они», но здесь образец считает их одним целым.'};
    if(DG_BE.has(a)&&DG_BE.has(b)&&new Set(['am','is','are']).has(a)===new Set(['am','is','are']).has(b))return{k:'be-form',lab:'Форма глагола be',t:'Проверь, кто действует: один или несколько, я, ты или он. Форма be должна подходить.'};
    if((a==='have'&&b==='has')||(a==='has'&&b==='have')||(a==='do'&&b==='does')||(a==='does'&&b==='do'))return{k:'agr',lab:'Кто действует',t:'С he, she, it (и с одним человеком или предметом) форма одна, с I, you, we, they — другая.'};
    if(DG_PREP.has(a)&&DG_PREP.has(b))return{k:'prep',lab:'Другой предлог',t:`Всё остальное верно, а **${a}** здесь не подходит. Предлоги редко совпадают с русскими, их запоминают вместе со словом.`};
    if(dgBase(a)&&b===dgS3(a)||dgBase(b)&&a===dgS3(b)){const he=new RegExp('^(?:he|she|it)$').test(R[at-1]||'')||/^(?:always|usually|often|never|sometimes|also|really)$/.test(R[at-1]||'')&&/^(?:he|she|it)$/.test(R[at-2]||'');
      return{k:'agr',lab:'Окончание -s',t:he?'В настоящем простом с he, she, it глагол меняет окончание, а с I, you, we, they — нет.':'Проверь окончание -s: оно нужно глаголу после he, she, it (или одного предмета) и слову во множественном числе.'};}
    if(/ed$/.test(a)&&/ing$/.test(b)&&a.slice(0,-2)===b.slice(0,-3)&&/^(?:bor|interest|excit|tir|surpris|amaz|confus|disappoint|frighten|shock|annoy|relax|embarrass|exhaust|worry|satisfy|depress|fascinat|terrify)/.test(a)||/ing$/.test(a)&&/ed$/.test(b)&&a.slice(0,-3)===b.slice(0,-2)&&/^(?:bor|interest|excit|tir|surpris|amaz|confus|disappoint|frighten|shock|annoy|relax|embarrass|exhaust|depress|fascinat)/.test(a))
      return{k:'ed-ing',lab:'-ed или -ing',t:'**-ed** — что чувствует человек, **-ing** — какое это что-то (что вызывает чувство).'};
    if(b===a+'ly'||a===b+'ly'||(/y$/.test(a)&&b===a.slice(0,-1)+'ily')||(/y$/.test(b)&&a===b.slice(0,-1)+'ily'))return{k:'adv',lab:'Какой или как',t:'На вопрос «какой?» отвечает прилагательное, на вопрос «как?» — наречие, обычно с **-ly**. После be, look, feel, seem нужно прилагательное.'};
    if((b===a+'s'||b===a+'es'||a===b+'s'||a===b+'es')&&(/^(?:i|you|we|they|he|she|it)$/.test(R[at-1]||'')||new RegExp('\\((?:not / )?(?:'+(a.length<b.length?a:b)+')\\b').test(String(c.f))))return{k:'agr',lab:'Окончание -s',t:'Проверь, кто действует. В настоящем простом **-s** нужно глаголу только после he, she, it или одного предмета.'};
    if(b===a+'s'||b===a+'es'||a===b+'s'||a===b+'es')return{k:'num',lab:'Один или много',t:'Проверь число: одно или несколько. И есть ли у этого слова множественное число вообще.'};}
  if(verbish&&kg!==kr&&DG_TT[kg+'>'+kr])return{k:'t:'+kg+'>'+kr,lab:'Другое время',t:DG_TT[kg+'>'+kr]};
  if(lone&&op==='s'){
    if(dgIngOf(b,a))return{k:'ing',lab:'Форма глагола',t:'Форма на **-ing** здесь не подходит. Посмотри на слово перед глаголом: оно решает, какая форма дальше.'};
    if(dgIngOf(a,b))return{k:'ing',lab:'Форма глагола',t:'Нужна другая форма глагола. Посмотри на слово перед ним: после предлогов и некоторых глаголов идёт **-ing**.'};
    if(dgLemma(a,b))return{k:'vform',lab:'Форма глагола',t:'Глагол верный, форма другая. Проверь время и вспомогательный глагол перед ним.'};}
  return null;}
/* in a free translation these may be another correct choice, so the learner is asked and not told */
const dgSoft=k=>/^(?:t:|art$|no-art$|x-art$|prep$|no-prep$|x-prep$|num$|pair$|order$|adv$|no-to$|x-to$|ing$|vform$|no-obj$|no-not$|coll$)/.test(k);
/* the task and the answer as whole sentences: a gap is filled in */
function dgSent(c,v){const f=String(c.f||'');return c.y==='g'&&f.split('___').length===2?f.replace(/\s*\([A-Za-z][^()]*\)/g,'').replace('___',()=>' '+v+' ').replace(/\s+(?=')/g,''):v;}
function dgWhy(c,given){
  if(!c||!'get'.includes(c.y)||!Array.isArray(c.a)||!String(given||'').trim()||/[А-Яа-яЁё]/.test(given))return null;
  const acc=c.a.filter(a=>!isEmptyAns(a)).map(plain);const one=c.a.some(isEmptyAns);
  const g=dgTx(dgSent(c,isEmptyIn(given)?'':given)),refs=[...new Set(acc.map(a=>dgTx(dgSent(c,a))).concat(one?[dgTx(dgSent(c,''))]:[]))];if(!refs.length||refs.includes(g))return null;
  for(const [k,lab,test,text,not] of DG_P){const m=test(g);if(!m||not&&not(g,refs)||refs.some(r=>test(r)))continue;return{k,lab,t:text(m,refs)};}
  return dgOps(c,g,refs);}

/* «find the error»: has the original mistake gone? Then another difference is the learner's own wording, not the old mistake */
function dgMended(c,given){const F=dgTx(eText(c)).split(' '),n=(L,w)=>L.filter(x=>x===w).length,G=dgTx(given).split(' ');
  return c.a.some(a=>{const A=dgTx(a).split(' '),O=dgAlign(F,A);return O.length>0&&O.every(([op,x,y])=>op==='s'?n(G,x)<=n(A,x)&&n(G,y)>=Math.min(1,n(A,y)):op==='x'?n(G,x)<=n(A,x):n(G,y)>=n(A,y));});}
