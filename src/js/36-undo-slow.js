/* ===== undo last answer in a card session ===== */
function sessSnap(s,c){s.undo={pos:s.pos,queue:s.queue.slice(),cid:c.id,st:P.c[c.id]?P.c[c.id].slice():null,had:c.id in P.c,us:JSON.stringify(P.us[c.u]||null),day:JSON.stringify(P.m.days[dayKey(today())]||null),mx:JSON.stringify(P.m.mx||[]),dk:JSON.stringify(P.m.dk||{}),vb:JSON.stringify(P.vb),first:JSON.stringify(s.first),stats:s.stats.slice(),done:s.done,again:s.again,res:s.res,ai:s.ai,ex:s.ex,order:s.order,lat:s.lat,hid:s.hid};}
function sessUndo(box){const s=SESS;const u=s&&s.undo;if(!u)return;if(u.gone){s.undo=null;renderSession(box);toast('Отменить уже нельзя: пришёл прогресс с другого устройства',2500);return;}const c=CARD[u.cid];
  if(u.had)P.c[u.cid]=u.st;else delete P.c[u.cid];
  const us=JSON.parse(u.us);if(us)P.us[c.u]=us;else delete P.us[c.u];
  const dd=JSON.parse(u.day);const k=dayKey(today());if(dd)P.m.days[k]=dd;else delete P.m.days[k];
  P.m.mx=JSON.parse(u.mx);P.m.dk=JSON.parse(u.dk);if(JSON.stringify(P.vb)!==u.vb){P.vb=JSON.parse(u.vb);touchVerbs();}s.first=JSON.parse(u.first);s.stats=u.stats;s.done=u.done;s.again=u.again;s.queue=u.queue;s.pos=u.pos;
  s.flipped=true;s.res=u.res;s.ai=u.ai;s.ex=u.ex;s.order=u.order;s.orderFor=u.cid;s.lat=u.lat;s.hid=u.hid;s.said=true;s.undo=null;s.sayr=null;
  touchUnit(c.u);touchMeta();renderSession(box);toast('Ответ отменён — оцени карточку заново',1600);}
/* ===== slow but correct → «было трудно» ===== */
const SLOW_LIM={c:12,b:25,g:18,e:40,t:40};
function slowSec(c,s){if(P.m.slow===false||!s||!s.lat||s.hid)return 0;const lim=SLOW_LIM[c.y];if(!lim)return 0;const sec=s.lat/1000;return sec>lim&&sec<180?Math.round(sec):0;}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&SESS&&!SESS.flipped)SESS.hid=true;});
function okActHTML(c,s,po,iv,aib){const sl=slowSec(c,s);
  if(sl&&!po)return `<div class="act"><button class="btn pri big" data-g="2" data-primary>Дальше <kbd>Enter</kbd></button>${aib}<span class="alt-g"><button class="lnk" data-g="3">было нормально</button><button class="lnk" data-g="4">слишком легко</button></span></div><div class="nx small muted">Верно, но ответ занял ~${sl} с — отмечу «было трудно», и карточка вернётся чуть раньше: через ${iv(2)}.</div>`;
  return `<div class="act"><button class="btn pri big" data-g="3" data-primary>Дальше <kbd>Enter</kbd></button>${aib}<span class="alt-g"><button class="lnk" data-g="2">было трудно</button><button class="lnk" data-g="4">слишком легко</button></span></div><div class="nx small muted">${po?'Тренировка: расписание этой карточки не меняется.':'Следующий показ — через '+iv(3)+'.'}</div>`;}
