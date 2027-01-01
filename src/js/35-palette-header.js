/* ===== command palette (⌘K, /) ===== */
const CMD={i:0,list:[]};
function cmdActions(){return [
 ['План на сегодня','#plan','план'],['Повторение','#review','карточки fsrs'],['Слабые места','#weak','ошибки'],['Не путай! — похожие конструкции','#compare','дуэли сравнение vs'],['Разговор с Claude вслух','#talk','говорить голос voice speaking разговор'],['Блоки речи — готовые фразы','#blocks','фразы speaking chunks говорить паузы'],['Карта времён','#tenses','tenses времена 12'],['Медицинский английский — сценарии','#med','медицина анамнез врач пациент'],
 ['Блиц 60 секунд','!blitz','быстро игра скорость'],['Смешанный тест','#test','тест'],['Диагностика уровня','#diag','уровень placement'],['Неправильные глаголы','#verbs','verbs глаголы'],['Словарь','#glossary','мой словарь слова перевод перевести translate glossary'],
 ['Прогресс','#stats','статистика'],['Настройки','#prefs','settings'],['Сменить тему (светлая / тёмная)','!theme','dark light тема']];}
function cmdItems(q){q=q.trim().toLowerCase();const out=[];
  {const n=q.replace(/^(unit|юнит)\s*/,'');const ex=U.find(u=>u.id.toLowerCase()===n);if(ex)out.push({t:unitLabel(ex)+' · '+ex.t,s:ex.r,h:unitHash(ex)});}
  const acts=cmdActions().filter(([t,h,k])=>!q||(t+' '+k).toLowerCase().includes(q));acts.slice(0,q?6:13).forEach(([t,h])=>out.push({t,s:'',h}));
  if(q){const n=q.replace(/^(unit|юнит)\s*/,'');
    U.filter(u=>u.id.toLowerCase()!==n&&(u.t+' '+u.r).toLowerCase().includes(q)).slice(0,8).forEach(u=>out.push({t:unitLabel(u)+' · '+u.t,s:u.r,h:unitHash(u)}));
    DUELS.filter(d=>(duelHeads(d).join(' ')+' '+d.q).toLowerCase().includes(q)).slice(0,4).forEach(d=>out.push({t:'Не путай: '+duelHeads(d).join(' · '),s:d.q,h:'#compare-'+d.id}));
    TENSES.filter(t=>t.n.toLowerCase().includes(q)).slice(0,3).forEach(t=>out.push({t:'Карта времён: '+t.n,s:t.f,h:'!tn'+t.i}));
    if(!/^\d+$/.test(q))out.push({t:`Перевести «${q}»`,s:'словарь',h:'!dict'});
    out.push({t:`Искать «${q}» во всех примерах`,s:'полнотекстовый поиск',h:'!search'});}
  return out;}
function cmdOpen(){let o=$('#cmdk');if(!o){o=document.createElement('div');o.id='cmdk';o.className='cmdk';o.innerHTML=`<div class="cmdk-in" role="dialog" aria-label="Быстрый переход"><div class="cmdk-h"><input class="inp" id="cmdQ" placeholder="Номер, тема или раздел" aria-label="Номер, тема или раздел" autocomplete="off" spellcheck="false"><button class="fx-x" type="button" id="cmdX" aria-label="Закрыть">${icn('x')}</button></div><div class="cmdk-l" id="cmdL"></div><div class="cmdk-f small muted">↑↓ — выбрать · Enter — открыть · Esc — закрыть</div></div>`;document.body.appendChild(o);
  o.addEventListener('click',e=>{if(e.target===o)cmdClose();});$('#cmdX',o).addEventListener('click',cmdClose);const q=$('#cmdQ',o);q.addEventListener('input',()=>{CMD.i=0;cmdRender();});
  q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();CMD.i=Math.min(CMD.list.length-1,CMD.i+1);cmdRender();}else if(e.key==='ArrowUp'){e.preventDefault();CMD.i=Math.max(0,CMD.i-1);cmdRender();}else if(e.key==='Enter'){e.preventDefault();cmdRun(CMD.i);}else if(e.key==='Escape'){cmdClose();}});}
  o.hidden=false;const q=$('#cmdQ',o);q.value='';CMD.i=0;cmdRender();setTimeout(()=>q.focus(),10);}
const cmdIc=h=>{const k=h.slice(1).split('-')[0];return h[0]==='!'?{blitz:'blitz',theme:'view',search:'search',dict:'glossary'}[h.slice(1)]||'tenses':k==='plan'?'home':k==='u'?'units':ICP[k]?k:'go';};
function cmdClose(){const o=$('#cmdk');if(o)o.hidden=true;}
function cmdRender(){const q=$('#cmdQ').value;CMD.list=cmdItems(q);$('#cmdL').innerHTML=CMD.list.map((x,i)=>`<button class="cmdk-i ${i===CMD.i?'on':''}" data-ci="${i}">${tl(cmdIc(x.h))}<span>${esc(x.t)}</span>${x.s?`<small>${esc(x.s)}</small>`:''}</button>`).join('')||'<div class="muted small" style="padding:10px">Ничего не нашлось</div>';
  $$('[data-ci]',$('#cmdL')).forEach(b=>b.addEventListener('click',()=>cmdRun(+b.dataset.ci)));const on=$('.cmdk-i.on');if(on)on.scrollIntoView({block:'nearest'});}
function cmdRun(i){const x=CMD.list[i];if(!x)return;const q=$('#cmdQ').value.trim();cmdClose();
  if(x.h==='!theme'){themeCycle();return;}
  if(x.h==='!blitz'){quickBlitz();return;}
  if(x.h==='!search'){SQ=q;if(location.hash==='#search')go();else location.hash='#search';return;}
  if(x.h==='!dict'){DXQ=q;if(location.hash==='#glossary')go();else location.hash='#glossary';return;}
  if(x.h.startsWith('!tn')){VIEW.tn=+x.h.slice(3);if(location.hash==='#tenses')render();else{location.hash='#tenses';setTimeout(()=>{VIEW.tn=+x.h.slice(3);render();},0);}return;}
  if(location.hash===x.h)go();else location.hash=x.h;}
function quickBlitz(){let us=U.filter(u=>P.us[u.id]&&P.us[u.id].on);if(us.length<2)us=U.filter(u=>u.lv==='A2'&&!/^A/.test(u.id));startBlitz(us,{title:us.length<20?'пройденные темы':'60 секунд',back:()=>{BZ=null;render();}});}
function themeCycle(){const dark=P.m.theme?P.m.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;P.m.theme=dark?'light':'dark';touchMeta();applyTheme();themeBtn();toast(dark?'Светлая тема':'Тёмная тема',1200);}
function themeBtn(){const b=$('#hbTheme');if(!b)return;const dark=P.m.theme?P.m.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;b.innerHTML=dark?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor"/></svg>';b.title=dark?'Светлая тема':'Тёмная тема';}
/* two languages = two pages with the same progress: index.html (Russian) and kk.html (Kazakh, made by tools/kk.py). The choice is kept on this device */
const KKL=!!window.EGU_KK,LANG2=!window.claude; // the Claude artifact opens only index.html: no switch there
/* flags are drawn here: Windows has no flag emoji. The sun and the steppe eagle are simplified to stay clear at 22 px */
const FLAG={kk:`<svg class="flg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#00abc2"/><circle cx="12" cy="9.200" r="3.300" fill="#ffd21f"/><circle cx="12" cy="9.200" r="4.900" fill="none" stroke="#ffd21f" stroke-width="1.500" stroke-dasharray="1.100 1.466"/><path d="M3.800 12.200c2 3.300 4.900 4.300 7.200 4.200l1 1.900 1-1.900c2.300.1 5.200-.9 7.200-4.200-2.300 1.700-4.900 2.300-7 2.100L12 13.600l-1.200.7c-2.100.2-4.700-.4-7-2.100z" fill="#ffd21f"/></svg>`,
  ru:`<svg class="flg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M0 0h24v8H0z"/><path fill="#1c4fc4" d="M0 8h24v8H0z"/><path fill="#dc2f2a" d="M0 16h24v8H0z"/><circle cx="12" cy="12" r="11.500" fill="none" stroke="#10173a" stroke-opacity=".18"/></svg>`};
function langSet(l){try{localStorage.setItem('egu5.lang',l);}catch(e){}persist();if(window.__eguFlush)window.__eguFlush();if((l==='kk')!==KKL)location.href=(l==='kk'?'kk.html':'index.html')+location.hash;}
function hdrInit(){const h=$('.hdr');if(!h||$('#hbSearch'))return;const w=document.createElement('span');w.className='hbtns';
  w.innerHTML=`<button class="hb" id="hbSearch" type="button" aria-label="Быстрый переход" title="Быстрый переход (Ctrl+K)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M20 20l-4.2-4.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button class="hb" id="hbTheme" type="button" aria-label="Сменить тему"></button>`;
  h.appendChild(w);if(LANG2){w.insertAdjacentHTML('beforebegin',`<button class="lsw${KKL?' kz':''}" id="hbLang" type="button" aria-label="${'Перейти на казахский язык'}" title="${'Перейти на казахский язык'}"><i aria-hidden="true"></i><span lang="kk" class="${KKL?'on':''}">${FLAG.kk}<b>${'Қаз'}<em>${'ақша'}</em></b></span><span lang="ru" class="${KKL?'':'on'}">${FLAG.ru}<b>${'Рус'}<em>${'ский'}</em></b></span></button>`);
    /* the label says where the button leads: on the Kazakh page its pair in ui.txt means «switch to Russian» */
    const lb=$('#hbLang'),show=k=>{lb.classList.toggle('kz',k);$$('span',lb).forEach(x=>x.classList.toggle('on',(x.lang==='kk')===k));};let go=0;
    lb.addEventListener('click',()=>{if(go)return;go=1;show(!KKL);setTimeout(()=>langSet(KKL?'ru':'kk'),matchMedia('(prefers-reduced-motion:reduce)').matches?0:170);});
    window.addEventListener('pageshow',e=>{if(e.persisted){go=0;show(KKL);}}); // «Back» in Safari brings the page as it was left
  }$('#hbSearch').addEventListener('click',cmdOpen);$('#hbTheme').addEventListener('click',themeCycle);themeBtn();}
function helpKeys(){modal(`<h3 style="margin:0 0 8px">Горячие клавиши</h3><table class="keys"><tr><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd>, <kbd>/</kbd></td><td>быстрый переход</td></tr><tr><td><kbd>Enter</kbd>, <kbd>Пробел</kbd></td><td>главная кнопка: проверить, дальше</td></tr><tr><td><kbd>1</kbd>–<kbd>9</kbd></td><td>варианты ответа, плитки, оценки</td></tr><tr><td><kbd>Backspace</kbd></td><td>убрать последнюю плитку</td></tr><tr><td><kbd>Z</kbd></td><td>отменить последний ответ в карточках</td></tr><tr><td><kbd>?</kbd></td><td>эта подсказка</td></tr></table><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" id="mOk">Понятно</button></div>`);$('#mOk').addEventListener('click',closeModal);}
document.addEventListener('keydown',e=>{const t=e.target,inField=t&&/^(input|textarea|select)$/i.test(t.tagName);
  if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K'||e.key==='л'||e.key==='Л')){e.preventDefault();const o=$('#cmdk');if(o&&!o.hidden)cmdClose();else cmdOpen();return;}
  if(e.key==='Escape'){cmdClose();return;}
  if(inField||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('.modal:not([hidden])'))return;
  if(e.key==='/'){e.preventDefault();cmdOpen();return;}
  if(e.key==='?'){e.preventDefault();helpKeys();return;}
  if((e.key==='z'||e.key==='я'||e.key==='Z'||e.key==='Я')&&SESS&&SESS.undo&&!SESS.flipped){const box=$('#sessBox')||$('#planBox')||$('#tab');if(box){e.preventDefault();sessUndo(box);}}
});
