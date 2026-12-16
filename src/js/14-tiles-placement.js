/* ================= learn v3: placement test · word tiles · confusable topics ================= */
/* word-tile items ("Собери фразу") from lesson examples */
const BT_LOW=new Set(['the','a','an','my','your','his','her','our','their','he','she','we','they','you','it','there','this','that','these','those','what','where','when','how','why','who','which','do','does','did','have','has','had','is','are','was','were','can','could','will','would','should','shall','may','might','must','if','although','unless','let\'s','please','it\'s','there\'s','don\'t','doesn\'t','didn\'t','can\'t','haven\'t','hasn\'t','isn\'t','aren\'t','wasn\'t','weren\'t','won\'t','she\'s','he\'s','we\'re','they\'re','you\'re','we\'ve','they\'ve','you\'ve','he\'d','she\'d','we\'d','they\'d','you\'d','she\'ll','he\'ll','we\'ll','they\'ll','you\'ll','how\'s','what\'s','where\'s','who\'s','that\'s','some','any','no','most','all','both','each','every','one','after','before','as','while','since','for','in','on','at','by','to','so','not','just','never','always','often','sometimes','usually','i\'m','i\'ve','i\'ll','i\'d']);
function mkBuild(en,ru){
  let s=plain(String(en||'')).replace(/\s*\([^)]*\)\s*/g,' ').replace(/\s+/g,' ').trim();
  const r=plain(String(ru||'')).trim();
  if(!r||/[A-Za-z]{3,}/.test(r.replace(/\b(Unit|OK|Wi-?Fi)\b/g,''))||/\/|…|\.\.\.|___|→|=|\[|;|:|"/.test(s))return null;
  const w=s.split(' ');if(w.length<4||w.length>11)return null;
  const end=(w[w.length-1].match(/[.?!]+$/)||[''])[0];
  const toks=w.map((x,i)=>i===w.length-1?x.replace(/[.?!]+$/,''):x);
  if(toks.some(t=>!t||!/[A-Za-z]/.test(t)))return null;
  if(BT_LOW.has(toks[0].toLowerCase())&&toks[0]!=='I'&&!/^I'/.test(toks[0]))toks[0]=toks[0][0].toLowerCase()+toks[0].slice(1);
  return{w:toks,end,full:s,ru:r};
}
function btShuffle(n){const o=[...Array(n).keys()];for(let k=0;k<8;k++){const s=shuffle(o.slice());if(s.some((x,i)=>x!==i)&&s[0]!==0)return s;}return o.slice().reverse();}
/* ===== confusable topics (mixed practice of similar units) ===== */
const CONTRAST=[
 ['Present continuous ↔ Present simple',['1','2','3','4']],['Past simple ↔ Past continuous',['5','6']],
 ['Present perfect ↔ Past simple',['7','8','13','14']],['Perfect: simple ↔ continuous',['9','10','11','12']],
 ['Past perfect ↔ Past simple',['5','15','16']],['used to ↔ be / get used to',['18','61']],
 ['Будущее: will / going to / Present',['19','20','21','22','23']],['can / could / be able to',['26','27']],
 ['must / can\'t / may / might',['28','29','30']],['must / have to / mustn\'t / needn\'t',['31','32']],
 ['should / had better / it\'s time',['33','34','35']],['if: реальное ↔ нереальное · wish',['25','38','39','40','41']],
 ['Пассив во всех временах',['42','43','44']],['Глагол + -ing или to',['53','54','56','57','58']],
 ['Артикли: a / the / без артикля',['72','73','74','75']],['some / any / no · much / many / few',['85','86','87']],
 ['who / which / that / whose',['92','93','94','95']],['Прилагательное ↔ наречие',['100','101']],
 ['so / such · too / enough',['102','103']],['Сравнения',['105','106','107','108']],
 ['although / in case / unless',['113','114','115']],['for / during / while · by / until',['119','120']],
 ['at / on / in — время и место',['121','123','124','125']]];
const contrastOf=uid=>CONTRAST.filter(([,ids])=>ids.includes(String(uid)));
function contrastQuiz(label,ids,n=15){const us=ids.map(id=>UB[id]).filter(Boolean);return{items:quizItems(us,n,true,true),i:0,phase:'q',log:[],title:label,mix:1};}
/* ===== placement test ===== */
const DIAG_N=8;
function diagGroups(){const path=pathOrder().filter(u=>!/^A/.test(u.id));const g=[];for(const lv of ['A2','B1','B2']){const us=path.filter(u=>u.lv===lv);if(!us.length)continue;const k=Math.max(2,Math.ceil(us.length/DIAG_N)),sz=Math.ceil(us.length/k);for(let i=0;i<us.length;i+=sz)g.push(us.slice(i,i+sz));}return g;}
const shortT=u=>{const t=u.t.replace(/\s*\(.*$/,'').replace(/\s*·.*$/,'');return t.length<=30?t:t.slice(0,30).replace(/[\s,;:\/]+\S*$/,'')+'…';};
function diagLabel(us){const s=us.slice(0,3).map(shortT).join(', ');return `${us[0].lv} · ${s}${us.length>3&&!s.endsWith('…')?'…':''}`;}
function diagItems(){
  const G=diagGroups(),items=[],gmap={};
  const pick=(u,pref)=>{const ok=c=>(c.y==='c'||(c.y==='g'&&!c.a.some(isEmptyAns)&&plain(c.a[0]).split(/\s+/).length<=3));const cs=u.c.filter(c=>ok(c));return shuffle(cs.filter(c=>c.y===pref))[0]||shuffle(cs)[0];};
  G.forEach((us,gi)=>{const h=Math.ceil(us.length/2),a=us[Math.floor(Math.random()*h)],b=us[Math.min(us.length-1,h+Math.floor(Math.random()*(us.length-h)))];
    [[a,'g'],[b===a?us[us.length-1]:b,'c']].forEach(([u,pref])=>{const c=u&&pick(u,pref);if(c&&!gmap[c.id]){items.push(c.id);gmap[c.id]=gi;}});});
  return{items,gmap};
}
function diagLevel(res,G){const acc=lv=>{let o=0,t=0;G.forEach((us,gi)=>{if(us[0].lv===lv){o+=res[gi][0];t+=res[gi][1];}});return t?o/t:0;};
  const a=acc('A2'),b=acc('B1'),c=acc('B2');
  return a<0.6?['A2','Начни с основ уровня A2 — по порядку.']:a<0.85?['A2+','Основы есть, но в A2 есть пробелы — закроем их в первую очередь.']:b<0.6?['A2 → B1','A2 уверенно. Твой следующий шаг — темы B1.']:b<0.85?['B1','Большая часть B1 знакома. Добиваем пробелы в B1 и идём к B2.']:c<0.7?['B1+','B1 уверенно. Дальше — темы B2.']:['B2','Отличный результат — займись темами, где были ошибки, и смешанными тестами.'];}
function vDiag(app){
  if(QZ&&QZ.diag){app.innerHTML='<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="endQ">← Прервать</button></div><div id="quizBox"></div>';$('#endQ').addEventListener('click',()=>{modal('<h3 style="margin-top:0">Прервать диагностику?</h3><p>Ответы этой попытки не сохранятся.</p><div class="row" style="gap:8px"><button class="btn" id="dgNo">Продолжить тест</button><button class="btn pri" id="dgYes">Прервать</button></div>');$('#dgNo').addEventListener('click',closeModal);$('#dgYes').addEventListener('click',()=>{closeModal();QZ=null;vDiag(app);});});renderQuiz($('#quizBox'));return;}
  const d=P.m.diag;const G=diagGroups();
  let last='';
  if(d&&d.r&&d.r.length===G.length){const [lv,txt]=diagLevel(d.r,G);last=`<div class="panel" style="margin-bottom:14px"><div class="small muted">Последняя диагностика · ${esc(dayLabel(d.d))}</div><div class="dg-lv">${esc(lv)}</div><p style="margin:0 0 10px">${esc(txt)}</p>${diagMapHTML(d.r,G)}</div>`;}
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">С чего начать?</h1>
   <p class="muted" style="margin:0 0 14px">Короткая диагностика по всей книге: ${G.length*2} вопросов, около 10–12 минут. Тренажёр отметит темы, которые ты уже знаешь, и план на день не будет тратить на них время. Их всегда можно открыть вручную.</p>
   ${last}
   <div class="panel"><ol class="how"><li><span>Вопросы идут от простых тем к сложным.</span></li><li><span><b>Не угадывай.</b> Если не знаешь — жми «Не знаю». Так результат будет точным.</span></li><li><span>В конце увидишь свой уровень, карту тем и юнит, с которого стоит начать.</span></li></ol>
   <div class="row" style="margin-top:12px"><button class="btn pri" id="dgGo">${last?'Пройти заново':'Начать диагностику'}</button>${last?'<a class="btn" href="#plan">К плану на сегодня</a>':''}</div></div>`;
  $('#dgGo').addEventListener('click',()=>{const {items,gmap}=diagItems();QZ={items,i:0,phase:'q',log:[],diag:1,gmap,title:'Диагностика'};vDiag(app);window.scrollTo(0,0);});
}
function dayLabel(d){const t=today();return d===t?'сегодня':d===t-1?'вчера':plural(t-d,'день','дня','дней')+' назад';}
function diagMapHTML(res,G){return `<div class="dg-map">${G.map((us,gi)=>{const [o,t]=res[gi];const st=t&&o===t?'know':o>0?'part':'learn';
  return `<div class="dg-g ${st}"><span class="dg-i">${st==='know'?'✓':st==='part'?'½':'○'}</span><span class="dg-t"><b>${esc(diagLabel(us))}</b><span class="small muted">${st==='know'?'знаешь — пропустим в плане':st==='part'?'частично — пройдём':'новое — пройдём'}</span></span></div>`;}).join('')}</div>`;}
function diagDone(q,box){
  const G=diagGroups();const res=G.map(()=>[0,0]);
  q.log.forEach(x=>{const gi=q.gmap[x.cid];if(gi!=null){res[gi][1]++;if(x.ok)res[gi][0]++;}});
  const bad=new Set(q.log.filter(x=>!x.ok&&CARD[x.cid]).map(x=>CARD[x.cid].u));
  G.forEach((us,gi)=>{const [o,t]=res[gi];const kn=t&&o===t?1:0;us.forEach(u=>{const s=P.us[u.id]||(P.us[u.id]={});const v=s.kn===2&&!bad.has(u.id)?2:kn;if((s.kn||0)!==v){s.kn=v;touchUnit(u.id);}});});
  P.m.diag={d:today(),r:res};touchMeta();P.m.plan=null;
  const ok=q.log.filter(x=>x.ok).length;const [lv,txt]=diagLevel(res,G);const nu=nextNewUnit();
  const known=G.filter((_,gi)=>res[gi][1]&&res[gi][0]===res[gi][1]).reduce((s,us)=>s+us.length,0);
  box.innerHTML=`<div class="sess"><div class="done panel"><div class="small muted">Твой уровень по грамматике</div><div class="dg-lv">${esc(lv)}</div><p>${esc(txt)}</p><p class="muted small">Верно ${ok} из ${q.items.length}. ${known?`Отмечено как знакомые: ${plural(known,'юнит','юнита','юнитов')} — план на день их пропустит.`:'План пойдёт по порядку, с первой темы маршрута.'}</p>
   <div class="row" style="justify-content:center;margin-top:10px">${nu?`<a class="btn pri" href="${unitHash(nu)}">Начать: ${esc(unitLabel(nu))}</a>`:''}<a class="btn" href="#plan">План на сегодня</a></div></div>
   <div class="panel" style="margin-top:16px"><h3 style="font-size:19px;margin:0 0 8px">Карта тем</h3>${diagMapHTML(res,G)}</div></div>`;
  QZ=null;logDay('q');{const e=$('#endQ');if(e&&e.parentNode)e.parentNode.remove();}
}

