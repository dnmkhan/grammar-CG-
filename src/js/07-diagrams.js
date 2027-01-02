/* ================= the picture of a rule =================
   «Суть» of a lesson = one sentence and one picture. A picture is made of one of these:
   dgSvg    a timeline, a scale, a drawing: 320 units wide, as its box on a phone, so a word of 15 units is 15 px there; on a wide screen it grows
   dgCards  two or four cards: what it is about, the English, a remark
   dgList   rows: what it is about — the English
   dgSay    sentences from blocks, every block with its name; the yellow block is what the rule is about
   dgMap    «this → that»
   In the words ** marks the form of the rule (yellow, as in the examples) and ~~ a slip (red, struck out). A picture does not repeat the key sentence of the topic.
   Every string with Russian words needs its Kazakh pair in content/kk/ui.txt. */
const dgT=(x,y,t,c='',a='middle')=>`<text class="dg-t ${c}" x="${x}" y="${y}" text-anchor="${a}"${/[\u0400-\u04FF]/.test(t)?'':' lang="en"'}>${t}</text>`;
const dgRow=(y,l,x=4)=>dgT(x,y,l,'dg-row','start');
const dgNow=(y,n=190,p=1,f=1)=>`<line class="dg-now" x1="${n}" y1="20" x2="${n}" y2="${y}"/>${dgT(n,13,'сейчас','dg-nowt')}${p?dgT(4,13,'прошлое','dg-m','start'):''}${f?dgT(316,13,'будущее','dg-m','end'):''}`;
const dgAxis=y=>`<line class="dg-ax" x1="4" y1="${y}" x2="307" y2="${y}"/><path class="dg-axh" d="M306 ${y-5}L316 ${y}L306 ${y+5}Z"/>`;
const dgPt=(x,y,c='')=>`<circle class="dg-pt ${c}" cx="${x}" cy="${y}" r="6.5"/>`;
const dgXs=(y,...X)=>X.map(x=>`<path class="dg-x" d="M${x-5} ${y-5}L${x+5} ${y+5}M${x+5} ${y-5}L${x-5} ${y+5}"/>`).join('');
function dgBar(x1,x2,y,c='',wave=1){let d='';if(wave){d=`M${x1+9} ${y}`;for(let x=x1+9,i=0;x<x2-9;x+=8,i++)d+=`L${Math.min(x+8,x2-9)} ${y+(i%2?-4:4)}`;}
  return `<rect class="dg-bar ${c}" x="${x1}" y="${y-11}" width="${x2-x1}" height="22" rx="11"/>${d?`<path class="dg-wave" d="${d}"/>`:''}`;}
/* an arrow over the line, h = how high; its head is drawn here, a <marker> would vanish when another picture with it is hidden */
function dgArc(x1,x2,y,h=24,c=''){const m=(x1+x2)/2,a=y-9,e=y-11,cy=a-2*h,L=Math.hypot(x2-m,e-cy),u=(x2-m)/L,v=(e-cy)/L,r=n=>Math.round(n*10)/10,bx=x2-u*9,by=e-v*9;
  return `<path class="dg-arc ${c}" d="M${x1} ${a}Q${m} ${cy} ${r(bx)} ${r(by)}"/><path class="dg-ah" d="M${x2} ${e}L${r(bx-v*4.6)} ${r(by+u*4.6)}L${r(bx+v*4.6)} ${r(by-u*4.6)}Z"/>`;}
const dgTo=(x1,x2,y)=>`<path class="dg-arc" d="M${x1} ${y}H${x2-8}"/><path class="dg-ah" d="M${x2} ${y}l-10 -4.6v9.2Z"/>`;
const dgBrace=(x1,x2,y)=>`<path class="dg-brace" d="M${x1} ${y+13}v5H${x2}v-5"/>`;
const dgBox=(x,y,w,h,c='')=>`<rect class="dg-box ${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>`;
const dgZone=(x,y,w,h,c='')=>`<rect class="dg-zone ${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/>`;
/* t: 'a' from «no» to «yes», 'b' from weak to strong */
const dgScale=(y,t,...X)=>`<defs><linearGradient id="dgG${t}" x1="0" x2="1"><stop offset="0" class="dg-g0${t}"/><stop offset=".5" class="dg-g1${t}"/><stop offset="1" class="dg-g2${t}"/></linearGradient></defs><rect x="4" y="${y}" width="312" height="12" rx="6" fill="url(#dgG${t})"/>${X.map(x=>`<line class="dg-tick" x1="${x}" y1="${y-5}" x2="${x}" y2="${y+17}"/>`).join('')}`;
const dgSvg=(h,cap,...p)=>({h,cap,p:p.join('')});
const dgW=s=>s.split(/(~~.+?~~)/).map(x=>x.startsWith('~~')?`<del lang="en">${esc(x.slice(2,-2))}</del>`:!x?'':/[\u0400-\u04FF]/.test(x)?richMd(x):`<span lang="en">${md(x)}</span>`).join('');
const dgCards=(...c)=>`<div class="dgc">${c.map(([h,e,n])=>`<div><b>${dgW(h)}</b><p>${dgW(e)}</p>${n?`<small>${dgW(n)}</small>`:''}</div>`).join('')}</div>`;
const dgList=(...r)=>`<div class="dgl">${r.map(([h,e])=>`<div><b>${dgW(h)}</b><p>${dgW(e)}</p></div>`).join('')}</div>`;
const dgSay=(...L)=>`<div class="dgs">${L.map(c=>`<div>${typeof c[0]==='string'?`<b>${dgW(c.shift())}</b>`:''}${c.map(([t,n])=>`<span${/\*\*/.test(t)?' class="y"':''}><i lang="en">${esc(plain(t))}</i>${n?`<small>${dgW(n)}</small>`:''}</span>`).join('')}</div>`).join('')}</div>`;
const dgMap=(a,b,...r)=>`<div class="dgm"><b>${dgW(a)}</b><i></i><b>${dgW(b)}</b>${r.map(([x,y])=>`<p>${dgW(x)}</p><i aria-hidden="true">→</i><p>${dgW(y)}</p>`).join('')}</div>`;
const DIAGS={
 /* ---------- drawings ---------- */
 now:()=>dgSvg(84,'Процесс начался до «сейчас» и ещё идёт — мы в его середине.',dgNow(80),dgAxis(66),dgBar(134,246,66),dgT(190,45,"I'm cooking")),
 habit:()=>dgSvg(100,'Повторяется регулярно — было раньше, есть сейчас и будет дальше.',dgNow(80),dgAxis(66),dgXs(66,24,64,104,144,222,262),dgT(84,45,'I get up at 7'),dgT(84,95,'каждый день','dg-s')),
 nowhabit:()=>dgSvg(168,'Сверху — то, что всегда; снизу — временный процесс вокруг «сейчас».',dgNow(164),dgRow(39,'Simple — всегда'),dgT(84,62,'works in a hospital'),dgAxis(80),dgXs(80,24,64,104,144,222,262),dgRow(112,'Continuous — сейчас'),dgT(190,135,'is learning Spanish'),dgAxis(152),dgBar(140,240,152)),
 past:()=>dgSvg(106,'Действие закончилось в прошлом, и время известно.',dgNow(80),dgAxis(66),dgPt(92,66),dgT(92,45,'went to Shymbulak'),dgBrace(50,134,66),dgT(92,102,'last weekend')),
 pastcont:()=>dgSvg(102,'Длинный процесс в прошлом, который «прервало» короткое событие.',dgNow(80),dgAxis(66),dgBar(32,164,66),dgPt(122,66,'alt'),dgT(98,45,'was sitting on the bus'),dgT(122,97,'⚡ you called')),
 ppresult:()=>dgSvg(114,'Действие в прошлом — результат виден сейчас. Когда — не важно.',dgNow(98),dgAxis(84),dgPt(62,84),dgT(4,110,"I've lost my umbrella",'','start'),dgArc(62,188,84,28),dgT(198,56,'зонта нет','dg-ok','start')),
 pplife:()=>dgSvg(106,'Опыт за период, который ещё не закончился. Точная дата не называется.',dgNow(80),dgAxis(66),dgPt(54,66),dgPt(132,66),dgT(91,45,"I've been there twice"),dgBrace(8,190,66),dgT(99,102,'вся моя жизнь','dg-s')),
 ppc:()=>dgSvg(106,'Процесс начался в прошлом и ещё идёт (или только что закончился).',dgNow(80),dgAxis(66),dgBar(62,190,66),'<path class="dg-wave" stroke-dasharray="4 4" d="M194 66H240"/>',dgT(118,45,"I've been waiting"),dgBrace(62,190,66),dgT(126,102,'for an hour')),
 ppcvs:()=>dgSvg(168,'Continuous — сам процесс и его длительность. Simple — что и сколько сделано.',dgNow(164,206),dgRow(39,'Процесс'),dgT(4,62,"I've been writing all day",'','start'),dgAxis(80),dgBar(52,206,80),dgRow(112,'Результат'),dgT(4,135,"I've written 3 chapters",'','start'),dgAxis(152),dgPt(66,152,'ok'),dgPt(118,152,'ok'),dgPt(170,152,'ok')),
 forsince:()=>dgSvg(110,'since — точка начала, for — длительность периода.',dgNow(84),dgAxis(70),'<path class="dg-flag" d="M58 70V34l24 7-24 7"/>',dgBar(58,190,70,'',0),dgT(90,49,'since 9:00','','start'),dgBrace(58,190,70),dgT(124,106,'for two hours')),
 ppvspast:()=>dgSvg(218,'Закончилось время (yesterday, ago) → Past simple. Период ещё идёт (today, this week) → Present perfect.',dgNow(198),dgRow(39,'Past simple — период закончился'),dgZone(46,49,100,46),dgAxis(82),dgPt(96,82),dgT(96,67,'saw Dana'),dgT(96,113,'yesterday'),dgRow(142,'Present perfect — период ещё идёт'),dgZone(56,151,134,46,'ok'),dgAxis(184),dgT(123,171,"haven't seen her"),dgT(123,214,'today')),
 pastperf:()=>dgSvg(118,'Сначала ①, потом ②. Более раннее из двух прошлых действий → had + V3.',dgNow(98),dgAxis(84),dgPt(40,84),dgPt(142,84,'alt'),dgT(4,46,'① the train had left','','start'),dgArc(40,140,84,17),dgT(138,110,'② I got there')),
 pastperfc:()=>dgSvg(102,'Длительный процесс, который шёл до момента в прошлом.',dgNow(80),dgAxis(66),dgBar(24,136,66),dgPt(136,66,'alt'),dgT(82,45,'had been working'),dgT(136,97,'was tired')),
 usedto:()=>dgSvg(102,'Повторялось или было так раньше — теперь уже нет.',dgNow(80),dgAxis(66),dgXs(66,22,56,90,124),dgT(76,45,'used to live there'),dgT(190,97,'✗ сейчас — нет','dg-s dg-bad')),
 arrange:()=>dgSvg(132,'Встреча в будущем уже организована → Present continuous.',dgNow(98,110),dgAxis(84),dgArc(110,236,84,24),dgT(186,43,'уже договорились','dg-s'),dgPt(238,84,'ok'),dgT(238,110,"I'm meeting Arman"),dgT(238,128,'18:00','dg-s')),
 goingto:()=>dgSvg(114,'Решение уже есть (или видны признаки) → be going to.',dgNow(98,150),dgAxis(84),dgPt(68,84,'alt'),dgT(68,110,'уже решил','dg-s'),dgArc(68,246,84,32),dgPt(248,84),dgT(244,110,"I'm going to apply")),
 willnow:()=>dgSvg(114,'Решение принято в момент речи → will.',dgNow(98,110),dgAxis(84),dgT(110,110,'⚡ решаю сейчас','dg-s'),dgArc(110,240,84,26),dgPt(242,84),dgT(242,110,"I'll get it")),
 willpred:()=>dgSvg(114,'Мнение или прогноз о будущем, без плана → will.',dgNow(98,110),dgAxis(84),dgT(110,110,'🤔 думаю…','dg-s'),dgArc(110,240,84,24,'i'),dgT(175,43,'прогноз','dg-s'),dgPt(242,84,'alt'),dgT(242,110,"you'll pass")),
 willgoing:()=>dgSvg(214,'Когда принято решение — главный вопрос при выборе will / going to.',dgNow(200,140),dgRow(39,'going to — решил раньше'),dgAxis(86),dgPt(60,86,'alt'),dgT(60,111,'решил','dg-s'),dgArc(60,250,86,26),dgPt(252,86),dgRow(141,'will — решаю сейчас'),dgAxis(186),dgT(140,211,'⚡ решаю','dg-s'),dgArc(140,250,186,22),dgPt(252,186)),
 futcf:()=>dgSvg(212,'В точке будущего мы в процессе — или к ней действие уже завершено.',dgNow(196,40,0),dgRow(39,'will be doing — в процессе',60),dgT(212,62,"I'll be working"),dgAxis(82),dgBar(160,264,82),'<line class="dg-tick" x1="212" y1="68" x2="212" y2="96"/>',dgT(212,111,'10:00','dg-s'),dgRow(139,'will have done — уже сделано',60),dgT(200,162,"I'll have finished"),dgAxis(180),dgBar(108,204,180,'ok',0),dgPt(222,180,'ok'),dgT(222,206,'12:00','dg-s')),
 truth:()=>dgSvg(86,'Модальные глаголы показывают, насколько ты уверен.',dgScale(36,'a',30,160,290),dgT(30,22,"can't"),dgT(160,22,'may, might, could'),dgT(290,22,'must'),dgT(4,76,'не может быть','dg-s','start'),dgT(166,76,'возможно','dg-s'),dgT(316,76,'наверняка','dg-s','end')),
 oblig:()=>dgSvg(86,"От «нельзя» до «обязательно»: не путай mustn't и needn't.",dgScale(36,'a',36,122,206,288),dgT(36,22,"mustn't"),dgT(122,22,"needn't"),dgT(206,22,'should'),dgT(288,22,'must'),dgT(36,76,'нельзя','dg-s'),dgT(122,76,'не нужно','dg-s'),dgT(206,76,'совет','dg-s'),dgT(316,76,'обязательно','dg-s','end')),
 quite:()=>dgSvg(86,'',dgScale(36,'b',40,160,284),dgT(40,22,'fairly'),dgT(160,22,'quite, pretty'),dgT(284,22,'very'),dgT(4,76,'более-менее','dg-s','start'),dgT(160,76,'довольно','dg-s'),dgT(284,76,'очень','dg-s')),
 seedo:()=>dgSvg(170,'do — всё действие; doing — застал процесс в середине.',dgRow(14,'see him cross the road — целиком'),dgAxis(42),dgBar(30,270,42,'',0),dgT(150,74,'👁 видел от начала до конца','dg-s'),dgRow(108,'see him crossing the road — часть'),dgAxis(136),dgBar(30,270,136),dgZone(112,117,76,38,'ok'),dgT(150,167,'👁 видел только середину','dg-s')),
 compare:()=>dgSvg(134,'Обычная, сравнительная и превосходная степень.',dgBox(28,64,64,46),dgBox(128,38,64,72),dgBox(228,8,64,102,'ok'),dgT(60,129,'tall'),dgT(160,129,'taller'),dgT(260,129,'the tallest')),
 byuntil:()=>dgSvg(168,'by — сделать к сроку; until — действие длится до этого момента.',dgNow(164,60,0,0),'<line class="dg-dead" x1="250" y1="25" x2="250" y2="164"/>',dgT(250,18,'Friday'),dgRow(39,'by — не позже',70),dgZone(60,49,190,46,'ok'),dgAxis(82),dgPt(140,82,'ok'),dgT(155,67,"I'll finish by Friday"),dgRow(118,'until — всё это время',70),dgT(155,139,"I'm here until Friday"),dgAxis(156),dgBar(60,250,156)),
 pyramid:()=>dgSvg(118,'Точка → день → длинный период: at → on → in.',dgBox(88,2,144,32,'ok'),dgBox(48,42,224,32),dgBox(6,82,308,32,'alt'),dgT(160,23,'at 9:30, at noon'),dgT(160,63,'on Friday, on 1 June'),dgT(160,103,'in July, in summer, in 2025')),
 place:()=>dgSvg(106,'in — внутри пространства, on — на поверхности, at — в точке.',dgBox(22,6,64,54),dgPt(54,34),dgT(54,82,'in'),dgT(54,101,'внутри','dg-s'),dgBox(128,34,64,26),dgPt(160,26),dgT(160,82,'on'),dgT(160,101,'на поверхности','dg-s'),'<line class="dg-ax" x1="234" y1="52" x2="298" y2="52"/>',dgPt(266,52,'alt'),dgT(266,82,'at'),dgT(266,101,'в точке','dg-s')),
 motion:()=>dgSvg(106,'to — направление, into — движение внутрь, at / in — нахождение.',dgTo(6,48,34),dgBox(54,10,32,48),dgT(48,82,'to'),dgT(48,101,'к месту','dg-s'),dgBox(134,6,64,54),dgTo(108,168,34),dgT(160,82,'into'),dgT(160,101,'внутрь','dg-s'),dgBox(234,6,64,54),dgPt(266,34),dgT(266,82,'in, at'),dgT(266,101,'уже там','dg-s')),
 couldhave:()=>dgSvg(114,'could have + V3 — возможность в прошлом, которая не реализовалась.',dgNow(98),dgAxis(84),dgPt(56,84,'alt'),dgT(56,110,'не случилось','dg-s'),'<path class="dg-imag" d="M58 74Q112 32 182 58"/>',dgT(104,40,'could have won'),dgPt(256,84,'ok'),dgT(256,64,'could win'),dgT(256,110,'ещё возможно','dg-s')),
 polite:()=>dgList(['друзьям','**Can you** help?'],['вежливо','**Could you** help?'],['очень вежливо','**Would you mind** helping?']),
 stillyet:()=>dgSvg(102,"А «больше нет» — not … any more: He isn't here any more.",dgNow(80,160),dgAxis(66),dgPt(54,66,'ok'),dgT(54,45,'already'),dgT(54,97,'уже','dg-s'),dgBar(112,208,66),dgT(160,45,'still'),dgT(160,97,'всё ещё','dg-s'),dgPt(266,66,'alt'),dgT(266,45,'not yet'),dgT(266,97,'ещё нет','dg-s')),
 /* ---------- blocks of words ---------- */
 stative:()=>dgCards(['Состояние, чувство',"I **know** him.",'know, like, want: без -ing'],['Действие',"I**'m thinking** about it.",'сейчас обдумываю']),
 havegot:()=>dgCards(['У меня есть',"I**'ve got** a car.",'= I have a car'],['Действие','I **have** a break at 11.','got тут не бывает']),
 whenfut:()=>dgSay([['When I **arrive**,','здесь Present'],["I'll call you.",'здесь will']]),
 canable:()=>dgCards(['Умел вообще','I **could** swim when I was five.'],['Удалось один раз','I **was able to** open the door.','could тут нельзя']),
 shouldhave:()=>dgCards(['Совет сейчас','You **should study** more.'],['Жаль, не сделал','You **should have studied**.','а уже поздно']),
 suggest:()=>dgCards(['С should','I suggest he **should go** now.'],['Без should','I suggest he **go** now.','и без -s']),
 hadbetter:()=>dgCards(['Мне лучше…',"I**'d better run**.",'иначе опоздаю'],['Уже пора',"It's time we **went**.",'форма прошлого, а смысл «сейчас»']),
 would:()=>dgCards(['Воображаем','I **would help** you.','«помог бы»'],['Бывало раньше','He **would tell** us stories.','«бывало, рассказывал»']),
 cond12:()=>dgCards(['Реально',"If it **snows**, I**'ll walk**.",'if + Present → will'],['Вряд ли',"If I **saw** a bear, I**'d run**.",'if + Past → would']),
 cond2:()=>dgCards(['На самом деле',"I **don't have** a car."],['Воображаем',"If I **had** a car, I**'d drive**.",'had — не прошлое, а «нереально»']),
 cond3:()=>dgCards(['Так было',"I **didn't know**, so I **didn't come**."],['Воображаем','If I **had known**, I **would have come**.','другое прошлое']),
 wish:()=>dgList(['о настоящем','I wish I **lived** closer.'],['о прошлом','I wish I **had gone**.'],['о чужой привычке','I wish he **would stop**.']),
 passive:()=>dgSay(['Актив',['Dan','кто'],['built','что сделал'],['the house.','что']],['Пассив: начинаем с вещи',['The house'],['**was built**','be + V3'],['by Dan.','кем']]),
 passive2:()=>dgList(['напечатают','It **will be printed**.'],['уже напечатали','It **has been printed**.'],['печатают сейчас','It **is being printed**.']),
 passive3:()=>dgSay([['They','они'],['gave','дали'],['me','мне'],['a ticket.','билет']],[['**I**','мне'],['**was given**','дали'],['a ticket.','билет']]),
 said:()=>dgSay([['**It is said that**','говорят, что'],['he is rich.','он богат']],[['**He is said**','говорят, он'],['**to be** rich.','богат']]),
 havedone:()=>dgCards(['Сделал сам','I **repaired** my phone.'],['Сделал мастер','I **had** my phone **repaired**.','have + предмет + V3']),
 reported:()=>dgMap('его слова','пересказ',['am, is','**was**'],['are','**were**'],['will','**would**'],['can','**could**'],['have done','**had done**']),
 saytell:()=>dgCards(['say: что сказал','He **said** he was tired.'],['tell: сразу кому','He **told me** he was tired.','~~said me~~']),
 question:()=>dgSay(['Фраза',['She'],['is'],['at home.']],['Вопрос',['**Is**'],['she'],['at home?']],['Нет is, can — нужен do',['**Do**'],['you'],['live here?']]),
 qorder:()=>dgSay(['Вопрос',['Where'],['**does she live**?']],['Внутри фразы',['Do you know where'],['**she lives**?']]),
 so:()=>dgCards(['Я тоже','"I like tea." — "**So do I**."'],['Я тоже нет','"I don\'t know." — "**Neither do I**."']),
 qtag:()=>dgCards(['Фраза без not',"It's cold, **isn't it**?",'хвостик с not'],['Фраза с not',"He can't drive, **can he**?",'хвостик без not']),
 ingto:()=>dgCards(['Дальше -ing','We finished **eating**.','enjoy, avoid, mind'],['Дальше to','We decided **to wait**.','hope, plan, manage']),
 remember:()=>dgCards(['Уже сделал','I **remember paying** him.','помню, как платил'],['Ещё не сделал','**Remember to pay** him.','не забудь заплатить']),
 trydo:()=>dgCards(['Стараться','I **tried to open** the window.','было трудно'],['Попробовать','**Try opening** the window.','вдруг поможет']),
 liketo:()=>dgCards(['Вообще','I **like swimming**.','или like to swim'],['Хочу сейчас',"I**'d like to swim**.",'только to']),
 wantyou:()=>dgSay([['I want','я хочу'],['you','чтобы ты'],['**to come**.','пришёл']],[['She made','заставила'],['me','меня'],['**wait**.','ждать: без to']]),
 prefer:()=>dgCards(['Вообще','I **prefer** cats **to** dogs.'],['Сейчас',"I**'d rather stay** at home.",'без to']),
 preping:()=>dgList(['перед','before **going** out'],['без','without **saying** goodbye'],['to — тоже предлог','look forward to **seeing** you']),
 beusedto:()=>dgList(['раньше было','I **used to live** here.'],['уже привык',"I**'m used to living** here."],['привыкаю',"I**'m getting used to living** here."]),
 verbprep:()=>dgSay([['I dream','глагол'],['of','предлог'],['**flying**.','-ing']],[['Thank you','глагол + кто-то'],['for','предлог'],['**coming**.','-ing']]),
 nopoint:()=>dgList(['нет смысла',"There's no point in **arguing**."],['стоит того',"It's worth **seeing**."],['было трудно','I had trouble **sleeping**.']),
 purpose:()=>dgList(['to + глагол','I went out **to buy** bread.'],['for + вещь','I went out **for** bread.'],['so that + фраза','Speak up **so that** we can hear.']),
 hardto:()=>dgCards(['Наш дом легко найти',"It's easy **to find our house**."],['То же самое','Our house is easy **to find**.','it в конце не нужно']),
 afraid:()=>dgCards(['Не решаюсь',"I'm **afraid to look**."],['Вдруг случится',"I'm **afraid of losing** it."]),
 oneing:()=>dgCards(['Две фразы','She lost her ring. She was swimming.'],['Одна фраза','She lost her ring **swimming**.']),
 countable:()=>dgCards(['Можно посчитать','**an** egg, three egg**s**'],['Нельзя посчитать','money, snow, butter','~~a money, moneys~~']),
 paper:()=>dgList(['один стакан','**a glass**'],['стекло','**glass**'],['новость','**some news**, ~~a news~~']),
 asome:()=>dgList(['один','**a** dog'],['несколько','**some** dogs'],['вообще все','dogs']),
 article:()=>dgCards(['Говорим впервые','I saw **a** dog.','какую-то'],['Уже знаем','**The** dog was hungry.','та самая']),
 theone:()=>dgCards(['Такое одно','**The** sky is grey today.'],['Еда, номера','We had dinner in room 12.','без the']),
 hospital:()=>dgCards(['Лечится там',"He's **in hospital**.",'без the'],['Не пациент','I work **at the hospital**.','с the']),
 thezero:()=>dgCards(['Вообще','**Children** love sweets.'],['Наши дети','**The children** are asleep.']),
 thekind:()=>dgList(['весь вид','**The** snow leopard is rare.'],['такие люди','**the** old, **the** sick'],['народ','**the** Irish']),
 names:()=>dgCards(['Без the','Almaty, Kazakhstan, Lake Balkhash'],['С the','**the** Ili, **the** Alps, **the** USA']),
 names2:()=>dgCards(['Без the','Abay Avenue, Central Park, Astana Airport'],['С the','**the** Hilton, **the** Louvre, **the** University of Oxford']),
 isare:()=>dgCards(['Всегда are','My trousers **are** wet.','glasses, police'],['Всегда is','Maths **is** hard.','news, physics']),
 noun2:()=>dgSay([['school','какой?'],['**bus**','главное слово']],[['train','какой?'],['**ticket**','главное слово']]),
 possess:()=>dgCards(["Чей? — 's","my sister**'s** car",'люди, животные'],['Часть чего? — of','the roof **of** the house','вещи']),
 reflex:()=>dgCards(['Себя','She looked at **herself**.'],['Друг друга','They looked at **each other**.']),
 thereit:()=>dgCards(['Что где есть','**There\'s** a café nearby.'],['Какое оно',"**It's** very cheap."]),
 someany:()=>dgList(['есть','I have **some** water.'],['нет',"I don't have **any** water."],['вопрос','Do you have **any** water?']),
 nobody:()=>dgCards(['Одно отрицание','She told **nobody**.','nobody — уже «не»'],['Или так',"She didn't tell **anybody**."]),
 quant:()=>dgList(['можно посчитать','**many**, **few** friends'],['нельзя посчитать','**much**, **little** time'],['для всего','**a lot of** friends, time']),
 mostof:()=>dgCards(['Вообще','**Most birds** can fly.','без of'],['Именно эти','**Most of these birds** can fly.','с of']),
 both:()=>dgList(['оба','**Both** cafés are good.'],['любой из двух','**Either** café is fine.'],['ни один','**Neither** café is good.']),
 everyall:()=>dgList(['каждый день','I cook **every day**.'],['весь день','We walked **all day**.'],['все люди','**Everybody** likes him.']),
 eachevery:()=>dgCards(['По отдельности','**Each** student got a book.'],['Все до одного','**Every** student passed.']),
 relwho:()=>dgCards(['Человек','the man **who** called','или that'],['Вещь','the bus **which** was late','или that']),
 relomit:()=>dgCards(['Можно убрать','the cake (**that**) I made','испёк я'],['Убрать нельзя','the girl **who** won','победила она сама']),
 relwhose:()=>dgList(['чья','a girl **whose** mother is a judge'],['где','the café **where** we met'],['почему',"the reason (**why**) I'm late"]),
 relclause:()=>dgCards(['Какой именно?','My uncle **who lives in Paris** is a chef.','дядей несколько'],['Кстати','My uncle**, who lives in Paris,** is a chef.','дядя один']),
 relwhich:()=>dgList(['все они','We invited ten people, **all of whom** came.'],['и это…','It snowed in May, **which** was strange.']),
 parting:()=>dgCards(['Делает сам','the boy **sitting** by the door','= who is sitting'],['С ним сделали','the bike **stolen** yesterday','= which was stolen']),
 inged:()=>dgCards(['Работа такая','My job is **tiring**.','утомляет'],['Моё состояние',"I'm **tired**.",'чувствую усталость']),
 adjorder:()=>dgSay([['a lovely','мнение'],['big','размер'],['black','цвет'],['dog']],[['You look'],['**tired**.','какой? — без -ly']]),
 adjadv:()=>dgCards(['Какой?','a **quick** answer'],['Как?','She answered **quickly**.']),
 hardly:()=>dgCards(['Много, усердно','He **works hard**.'],['Почти не','He **hardly works**.']),
 sosuch:()=>dgCards(['so + какой','This bag is **so heavy**.'],['such + вещь',"It's **such a heavy bag**."]),
 enough:()=>dgList(['too + какой','The room is **too small**.'],['какой + enough',"It's **warm enough**."],['enough + вещь','We have **enough time**.']),
 much:()=>dgList(['намного','**much** colder'],['чуть-чуть','**a bit** colder'],['всё холоднее','**colder and colder**'],['чем дольше, тем лучше','**the longer, the better**']),
 asas:()=>dgCards(['Такой же','Ali is **as tall as** Dan.'],['Ниже','Max is**n\'t as tall as** Ali.']),
 order1:()=>dgSay([['We know','глагол'],['**the city**','что'],['very well.','как']],[['I met','глагол'],['**him**','кого'],['here','где'],['today.','когда']]),
 wordorder:()=>dgSay([['I'],['**always**','перед глаголом'],['check it.']],[["I'm"],['**always**','после am, is, are'],['on time.']],[["I've"],['**never**','после помощника'],['seen it.']]),
 even:()=>dgList(['даже Али','**Even** Ali came.'],['ещё быстрее','**even** faster'],['хотя шёл дождь','**even though** it rained'],['даже если дождь','**even if** it rains']),
 although:()=>dgCards(['+ целая фраза','**Although** I had a map, I got lost.'],['+ слово','**Despite** the map, I got lost.']),
 incase:()=>dgCards(['Беру заранее',"I'll take an umbrella **in case** it rains.",'вдруг дождь'],['Возьму потом',"I'll take a taxi **if** it rains.",'только если пойдёт дождь']),
 unless:()=>dgCards(['Если не',"We'll be late **unless** we run."],['Только если','You can come **as long as** you help.']),
 as:()=>dgCards(['Пока, когда','**As** we walked, it got dark.'],['Потому что','**As** I was tired, I went home.']),
 likeas:()=>dgCards(['Похоже','He works **like** a machine.','но он не машина'],['На самом деле','He works **as** a doctor.','он и есть врач']),
 asif:()=>dgCards(['Похоже, так и есть',"She sounds **as if** she's tired."],['Но это не так','He acts **as if** he **lived** here.']),
 forduring:()=>dgList(['как долго','We talked **for** two hours.'],['во время чего','He slept **during** the lesson.'],['пока кто-то…','He slept **while** I was reading.']),
 ontime:()=>dgList(['точно по плану','The bus came **on time**.'],['успел, не опоздал','I got there **in time** to help.'],['в конце мая','**at the end of** May'],['в итоге','**In the end**, we stayed.']),
 phrasal:()=>dgCards(['Вещь: как хочешь','turn **off** the TV = turn the TV **off**'],['it, them: в середине','turn it **off**','~~turn off it~~']),
 inout:()=>dgCards(['in: внутрь','**Get in** the car!'],['out: наружу','**Get out** of the car!']),
 out:()=>dgList(['горело — погасло','The light **went out**.'],['было — кончилось','We **ran out of** milk.'],['не знал — узнал','I **found out** the truth.']),
 onoff:()=>dgCards(['on: включить, надеть','**Turn on** the light. **Put on** your gloves.'],['off: выключить, снять','**Turn off** the light. **Take off** your gloves.']),
 onoff2:()=>dgCards(['on: дальше',"**Go on**, don't stop!",'продолжай'],['off: сработал','The alarm **went off**.','будильник']),
 updown:()=>dgCards(['up: больше','Turn it **up**!','громче'],['down: меньше','Turn it **down**!','тише']),
 up:()=>dgList(['до конца',"We've **used up** all the milk."],['появиться','He **turned up** late.'],['начать','I **took up** yoga.']),
 up2:()=>dgList(['придумать','**come up with** an idea'],['выдумать','**make up** a story'],['терпеть','**put up with** the noise']),
 awayback:()=>dgCards(['away: прочь','He **ran away**.','убежал'],['back: обратно','**Put** it **back**!','положи на место']),
 aspects:()=>dgCards(['Simple','I **cook**.','вообще'],['Continuous',"I**'m cooking**.",'в процессе'],['Perfect',"I**'ve cooked** dinner.",'есть результат'],['Perfect continuous',"I**'ve been cooking**.",'уже давно']),
 future:()=>dgList(['решаю сейчас',"I**'ll help** you."],['решил раньше',"I**'m going to** move."],['назначено',"I**'m meeting** Dana at six."],['расписание','The shop **opens** at 9.']),
 forms:()=>dgSay([['take','начальная'],['**took**','прошлое'],['**taken**','после have, be']],[['work'],['**worked**'],['**worked**']]),
 short:()=>dgList(["'s = is","He**'s** late."],["'s = has","He**'s** got a bike."],["'d = would","I**'d** like some tea."],["'d = had","I**'d** better go."]),
 spelling:()=>dgList(['удваиваем','shop → sho**pp**ing'],['убираем e','use → us**ing**'],['y → ie','fly → fl**ies**']),
 haveto:()=>dgList(['требуют правила','I **have to** wear a tie at work.'],['сам так считаю','I **must** call Mum.'],['в прошлом','I **had to** walk home.']),
 gonewent:()=>dgCards(['Результат сейчас','Dana **has gone** home.','её здесь нет'],['Только прошлое','Dana **went** home at six.','просто о прошлом']),
 might:()=>dgCards(['Возможно в будущем','I **might go** out tonight.'],['Почему бы и нет','We **might as well** eat here.','лучше варианта нет']),
 modal:()=>dgCards(['Без -s','She **can dance**.','~~she cans~~'],['Без to','We **must wait**.','~~must to wait~~']),
 more:()=>dgCards(['Короткое слово','Almaty is **warmer than** Astana.'],['Длинное слово','Snakes are **more dangerous than** cats.']),
 places:()=>dgList(['в очереди','**in** a queue'],['в меню','**on** the menu'],['в конце улицы','**at** the end of the street']),
 transport:()=>dgList(['автобус, поезд',"I'm **on** the bus."],['машина, такси',"I'm **in** the car."],['концерт, праздник',"We're **at** a concert."]),
 usuk:()=>dgMap('UK','US',['autumn','fall'],['film','movie'],['theatre','theater'])
};
/* the picture of a topic. Without one: 83 and 127–136, there the key sentence already is a list of examples */
const UNIT_DIAG={1:'now',2:'habit',3:'nowhabit',4:'stative',5:'past',6:'pastcont',7:'ppresult',8:'pplife',9:'ppc',10:'ppcvs',11:'ppc',12:'forsince',13:'gonewent',14:'ppvspast',15:'pastperf',16:'pastperfc',17:'havegot',18:'usedto',19:'arrange',20:'goingto',
 21:'willnow',22:'willpred',23:'willgoing',24:'futcf',25:'whenfut',26:'canable',27:'couldhave',28:'truth',29:'truth',30:'might',31:'haveto',32:'oblig',33:'shouldhave',34:'suggest',35:'hadbetter',36:'would',37:'polite',38:'cond12',39:'cond2',40:'cond3',
 41:'wish',42:'passive',43:'passive2',44:'passive3',45:'said',46:'havedone',47:'reported',48:'saytell',49:'question',50:'qorder',51:'so',52:'qtag',53:'ingto',54:'ingto',55:'wantyou',56:'remember',57:'trydo',58:'liketo',59:'prefer',60:'preping',
 61:'beusedto',62:'verbprep',63:'nopoint',64:'purpose',65:'hardto',66:'afraid',67:'seedo',68:'oneing',69:'countable',70:'paper',71:'asome',72:'article',73:'theone',74:'hospital',75:'thezero',76:'thekind',77:'names',78:'names2',79:'isare',80:'noun2',
 81:'possess',82:'reflex',84:'thereit',85:'someany',86:'nobody',87:'quant',88:'mostof',89:'both',90:'everyall',91:'eachevery',92:'relwho',93:'relomit',94:'relwhose',95:'relclause',96:'relwhich',97:'parting',98:'inged',99:'adjorder',100:'adjadv',
 101:'hardly',102:'sosuch',103:'enough',104:'quite',105:'more',106:'much',107:'asas',108:'compare',109:'order1',110:'wordorder',111:'stillyet',112:'even',113:'although',114:'incase',115:'unless',116:'as',117:'likeas',118:'asif',119:'forduring',120:'byuntil',
 121:'pyramid',122:'ontime',123:'place',124:'places',125:'transport',126:'motion',137:'phrasal',138:'inout',139:'out',140:'onoff',141:'onoff2',142:'updown',143:'up',144:'up2',145:'awayback',
 A1:'forms',A2:'aspects',A3:'future',A4:'modal',A5:'short',A6:'spelling',A7:'usuk'};
const diagOf=u=>u&&UNIT_DIAG[u.id]||null;
function diagHTML(code){const f=DIAGS[code];if(!f)return '';const o=f();if(typeof o==='string')return `<figure class="dgw">${o}</figure>`;
  const t=[],b=o.p.replace(/<text[\s\S]*?<\/text>/g,x=>{t.push(x);return '';})+t.join(''); // the words stand above the lines, so no line crosses a word
  return `<figure class="dgw"><svg class="dg" viewBox="0 0 320 ${o.h}" role="img" aria-label="${esc(o.cap)}">${b}</svg>${o.cap?`<figcaption>${richMd(o.cap)}</figcaption>`:''}</figure>`;}
