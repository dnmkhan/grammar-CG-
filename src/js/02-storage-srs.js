/* ================= progress & storage ================= */
const LS='egu5.progress.v1';
const DEF=()=>({c:{},ut:{},us:{},vb:{},vts:0,m:{newPerDay:15,rate:1,rec:true,voice:'auto',cvoice:'',showRu:true,days:{},ts:0,lastUnit:null,theme:''}});
let P=DEF();
function loadLocal(){try{const s=localStorage.getItem(LS);if(s){const o=JSON.parse(s);const d=DEF(),dm=d.m;P=Object.assign(d,o);P.m=Object.assign(dm,o.m||{});}}catch(e){}}
let lsT=0;function persist(){clearTimeout(lsT);lsT=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(P));}catch(e){}},250);}
/* write at once: the site calls it before it reloads into a new version */
window.__eguFlush=()=>{clearTimeout(lsT);try{localStorage.setItem(LS,JSON.stringify(P));}catch(e){}};
function touchUnit(uid){P.ut[uid]=Date.now();persist();queueW('u-'+uid);}
function touchMeta(){P.m.ts=Date.now();persist();queueW('meta');}
/* an automatic change (today's plan): it must not look like the learner's own newer progress before the account copy has arrived */
function touchAuto(){if(S.ready)touchMeta();else persist();}
function touchVerbs(){P.vts=Date.now();persist();queueW('verbs');}
function logDay(kind){const k=dayKey(today());const d=P.m.days[k]||(P.m.days[k]={n:0,nw:0,q:0});d[kind]=(d[kind]||0)+1;if(kind==='nw')d.n=(d.n||0)+1;
  {const t=today(),sk=P.m.sk;if(Array.isArray(sk)&&sk[1]>=t-1&&sk[1]<=t)sk[1]=t;else P.m.sk=[t-streak()+1,t];}
  const keys=Object.keys(P.m.days).sort();while(keys.length>90)delete P.m.days[keys.shift()];touchMeta();}
function buildDoc(k){
  const ep=P.m.ep||0; // see 02b-merge.js
  if(k==='meta')return{k,ep,ts:P.m.ts||0,m:P.m};
  if(k==='verbs')return{k,ep,ts:P.vts||0,vb:P.vb};
  const uid=k.slice(2),u=UB[uid],c={};if(u)for(const id in P.c){const x=CARD[id];if(x&&x.u===uid&&!x.my)c[id]=P.c[id];}((P.us[uid]&&P.us[uid].my)||[]).forEach(m=>{if(P.c[m.id])c[m.id]=P.c[m.id];});
  return{k,ep,ts:P.ut[uid]||0,c,s:P.us[uid]||{}};
}
const S={ready:false,col:null};
const W={pend:new Set(),busy:{},again:{},t:0};
function setSync(s){const el=$('#sync');if(!el)return;el.dataset.s=s;el.lastElementChild.textContent={local:'на этом устройстве',connecting:'подключаюсь…',synced:'сохранено в аккаунте',error:'сохранено локально'}[s]||s;S.state=s;}
function queueW(k){W.pend.add(k);if(!S.ready)return;clearTimeout(W.t);W.t=setTimeout(flushW,1200);}
function flushW(){if(!S.ready||!S.col)return;for(const k of [...W.pend]){W.pend.delete(k);writeDoc(k);}}
async function writeDoc(k){if(W.busy[k]){W.again[k]=1;return;}W.busy[k]=1;
  try{await S.col.doc(k).set(buildDoc(k));setSync('synced');}catch(e){setSync('error');W.pend.add(k);}
  W.busy[k]=0;if(W.again[k]){W.again[k]=0;writeDoc(k);}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){try{localStorage.setItem(LS,JSON.stringify(P));}catch(e){}flushW();}});
async function initSync(){
  const cl=window.claude;if(!cl||typeof cl.use!=='function'){setSync('local');return;}
  if(!S.ready)setSync('connecting');let db=null,user=null;
  try{db=await cl.use('db');user=db?await cl.use('user'):null;}catch(e){}
  if(!db||!user){setSync('local');return;}
  try{
    const id=await user.id();if(!id){setSync('local');return;}
    S.col=db.collection('data/users/'+id);
    const snap=await Promise.race([S.col.get(),new Promise((_,rj)=>setTimeout(()=>rj(new Error('timeout')),10000))]);
    const docs={};
    for(const ds of (snap&&snap.docs)||[]){let v=null;try{v=ds.data();}catch(e){}const k=(v&&v.k)||ds.id;if(k&&v)docs[k]=JSON.parse(JSON.stringify(v));}
    const fromCache=!!(snap&&snap.metadata&&snap.metadata.fromCache);
    const push=applyRemote(docs,!fromCache);persist();
    // a cached snapshot may be incomplete: show it, but ask the server again before anything is written back
    if(fromCache&&!S.ready){S.cr=(S.cr||0)+1;softRender();setTimeout(initSync,S.cr<=3?5000:30000);return;} // writes wait in W.pend, the progress is safe on the device
    S.ready=true;S.at=Date.now();setSync('synced');
    if(!fromCache)push.forEach(k=>W.pend.add(k));
    flushW();softRender();
  }catch(e){setSync('error');S.retry=(S.retry||0)+1;if(S.retry<=4)setTimeout(initSync,15000*S.retry);}
}

/* the page was in the background for a while: another device may have written meanwhile, so join again before going on */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.ready&&S.col&&Date.now()-(S.at||0)>60000&&!busyNow()&&!PLC&&!W.pend.size)initSync();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){softRender.d=today();return;}if(softRender.d==null||softRender.d===today()||!U.length)return;softRender.d=null;if(VIEW.r==='home'||VIEW.r==='review'||(VIEW.r==='plan'&&!PLC))softRender();else updateBadge();});
/* ================= SRS ================= */
// state: [due, interval, ease*100, reps, lapses, lastDay]
const fmtIvl=d=>d<=0?'сейчас':d<30?plural(d,'день','дня','дней'):d<365?plural(Math.round(d/30),'месяц','месяца','месяцев'):'1 год';
function newLeft(){const d=P.m.days[dayKey(today())];return Math.max(0,(P.m.newPerDay||15)-((d&&d.nw)||0));}
function newIds(limit){const out=[];if(limit<=0)return out;for(const u of U){if(!(P.us[u.id]&&P.us[u.id].on))continue;for(const c of u.c){if(!P.c[c.id]){out.push(c.id);if(out.length>=limit)return out;}}}return out;}
function hardIds(){return Object.keys(P.c).filter(id=>CARD[id]&&!isSusp(id)&&(P.c[id][4]>=2||P.c[id][2]<=170));}
function unitStats(u){let seen=0,mature=0;for(const c of u.c){const s=P.c[c.id];if(!s)continue;seen++;if(s[1]>=21)mature++;}return{total:u.c.length,seen,mature,learn:seen-mature};}
function streak(){return streakInfo().n;}
function dueCount(){const t=today();let n=0;for(const id in P.c){const st=P.c[id];if(CARD[id]&&st&&st[0]<=t&&!isSusp(id))n++;}return n;}
function updateBadge(){const n=dueCount()+newIds(newLeft()).length;$$('#nav .badge').forEach(b=>b.textContent=n?String(n):'');
  const hs=$('#hStreak');if(hs){let k=0;try{k=streak();}catch(e){}hs.hidden=!k;hs.innerHTML=k?icn('flame')+plural(k,'день','дня','дней').replace(/^(\d+)\s+(.*)$/,'<span>$1<span class="hs-w"> $2</span></span>'):'';hs.setAttribute('aria-label',k?'Серия: '+plural(k,'день','дня','дней')+' подряд':'');}}

