/* ================= merging progress from two places (device ↔ account, device ↔ Gist) =================
   Why: «the newer document wins» lost data. A fresh browser built today's plan before the account copy had
   arrived, so its EMPTY document was newer and replaced the streak, days, settings and mistakes journal.
   Rule now: nothing is dropped. Counters take the larger value (a day studied on two devices is therefore counted
   by its larger half, never twice), lists are joined, cards keep the later review,
   single settings come from the newer side (defaults of a device that has never synced do not count).
   P.sy   this device has already taken part in a sync (local only)
   P.m.ep «epoch»: set when the learner resets or replaces all progress; data of an older epoch is ignored
   P.m.gx deleted glossary words {word: ts}, so a join does not bring them back */
const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const jcopy=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
/* JSON with sorted keys: the same data gives the same text whatever the key order */
function sjson(x){if(Array.isArray(x))return '['+x.map(v=>sjson(v===undefined?null:v)).join(',')+']';
  if(isObj(x))return '{'+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+sjson(x[k])).join(',')+'}';return JSON.stringify(x===undefined?null:x);}
const num=x=>Number.isFinite(+x)?+x:0;
function maxCounts(a,b){const o=Object.assign({},b,a);for(const k in o)if(typeof (a||{})[k]==='number'&&typeof (b||{})[k]==='number')o[k]=Math.max(a[k],b[k]);return o;}
function joinBy(a,b,key){const seen=new Set(),o=[];for(const x of [...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])]){const k=key(x);if(seen.has(k))continue;seen.add(k);o.push(x);}return o;}
function mergeDays(a,b){const o={};for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))o[k]=maxCounts((a||{})[k]||{},(b||{})[k]||{});return o;}
/* streak span [first day, last day]: overlapping or neighbouring spans are one streak */
function mergeSpan(a,b){const ok=x=>Array.isArray(x)&&x.length===2;if(!ok(a))return ok(b)?b:undefined;if(!ok(b))return a;
  return a[0]<=b[1]+1&&b[0]<=a[1]+1?[Math.min(a[0],b[0]),Math.max(a[1],b[1])]:a[1]>=b[1]?a:b;}
function mergePlan(a,b){const ok=p=>isObj(p)&&Array.isArray(p.steps);if(!ok(a))return ok(b)?b:null;if(!ok(b))return a;if(a.day!==b.day)return a.day>b.day?a:b;
  const n=p=>p.steps.filter(s=>s.done).length;return n(b)>n(a)?b:a;}
const META_MAX=['blm','bld','bz','tnBest','nd','sd','std','duLast','goalDay'];
/* A = newer side, B = older side; fresh = which side ('a' / 'b') has never synced, its defaults are not choices */
function mergeMeta(A,B,fresh){
  A=jcopy(A||{});B=jcopy(B||{});const D=DEF().m,o=Object.assign({},B,A);
  for(const k in o){if(A[k]===undefined||A[k]===null){if(k!=='plan')o[k]=B[k]===undefined?A[k]:B[k];}
    else if(fresh==='a'&&B[k]!==undefined&&k in D&&sjson(A[k])===sjson(D[k]))o[k]=B[k];}
  o.ts=Math.max(num(A.ts),num(B.ts));
  o.days=mergeDays(A.days,B.days);{const ks=Object.keys(o.days).sort();while(ks.length>90)delete o.days[ks.shift()];}
  for(const k of META_MAX)if(A[k]!=null||B[k]!=null)o[k]=Math.max(num(A[k]),num(B[k]));
  {const sk=mergeSpan(A.sk,B.sk);if(sk)o.sk=sk;else delete o.sk;}
  if(A.pd||B.pd)o.pd=joinBy(A.pd,B.pd,String).sort((x,y)=>x-y).slice(-400);
  if(A.wj||B.wj)o.wj=joinBy(A.wj,B.wj,x=>sjson([x&&x.ts,x&&x.w,x&&x.r])).sort((x,y)=>num(y&&y.ts)-num(x&&x.ts)).slice(0,150);
  /* mistakes: a solved one leaves the list, so join only when one side has never synced */
  if(fresh&&(A.mx||B.mx)){const l=[...(A.mx||[]),...(B.mx||[])].sort((x,y)=>y[1]-x[1]);o.mx=joinBy(l,[],x=>x[0]).slice(0,80);}
  if(A.hr||B.hr){o.hr=Object.assign({},A.hr);for(const k in B.hr||{})if(!(k in o.hr)||Math.abs(num(B.hr[k]))>Math.abs(num(o.hr[k])))o.hr[k]=B.hr[k];} // «Слышу сокращения»: the later answer to every phrase, whatever side is newer
  if(A.dk||B.dk){o.dk={};for(const g of new Set([...Object.keys(A.dk||{}),...Object.keys(B.dk||{})])){const x=(A.dk||{})[g]||[0,0,[]],y=(B.dk||{})[g]||[0,0,[]],n=num(x[1])>=num(y[1])?[x,y]:[y,x]; // habits of mistakes: the larger count, the latest cards
    o.dk[g]=[Math.max(num(x[0]),num(y[0])),num(n[0][1]),[...new Set([...(n[0][2]||[]),...(n[1][2]||[])])].slice(0,12)];}}
  if(A.tk||B.tk)o.tk=joinBy(A.tk,B.tk,x=>x&&x.h).sort((x,y)=>num(y&&y.ts)-num(x&&x.ts)).slice(0,40); // talks
  if(A.bl||B.bl){o.bl={};for(const k of new Set([...Object.keys(A.bl||{}),...Object.keys(B.bl||{})])){const x=(A.bl||{})[k],y=(B.bl||{})[k]; // speech blocks: the later review, all the days of use
    o.bl[k]=!x||!y?x||y:Object.assign({},num(x.l)>num(y.l)||(num(x.l)===num(y.l)&&num(x.x)>=num(y.x))?x:y,{u:[...new Set([...(x.u||[]),...(y.u||[])])].sort((p,q)=>p-q).slice(-8)},x.t||y.t?{t:Math.min(x.t||1e9,y.t||1e9)}:{});}}
  if(A.du||B.du){o.du={};for(const k of new Set([...Object.keys(A.du||{}),...Object.keys(B.du||{})])){const x=(A.du||{})[k],y=(B.du||{})[k];
    o.du[k]=!x||!y?x||y:Object.assign({},num(x.d)>=num(y.d)?x:y,{b:Math.max(num(x.b),num(y.b)),n:Math.max(num(x.n),num(y.n))});}}
  if(A.msc||B.msc){o.msc={};for(const k of new Set([...Object.keys(A.msc||{}),...Object.keys(B.msc||{})])){const x=(A.msc||{})[k],y=(B.msc||{})[k]; // medical scenarios
    o.msc[k]=!x||!y?x||y:Object.assign({},num(x.d)>=num(y.d)?x:y,{b:Math.max(num(x.b),num(y.b)),n:Math.max(num(x.n),num(y.n))});}}
  for(const k of ['preDone','lsPos'])if(A[k]||B[k])o[k]=Object.assign({},B[k],A[k]);
  if(A.sit||B.sit)o.sit=maxCounts(A.sit||{},B.sit||{});
  {const gx=maxCounts(A.gx||{},B.gx||{});if(Object.keys(gx).length)o.gx=gx;
    const m=new Map();for(const x of [...(Array.isArray(A.gl)?A.gl:[]),...(Array.isArray(B.gl)?B.gl:[])]){if(!x||!x.w)continue;const k=glKey(x.w);if(gx[k]&&gx[k]>=num(x.ts))continue;const y=m.get(k);if(!y||num(x.due)>num(y.due))m.set(k,y?Object.assign({},y,{b:x.b,due:x.due}):x);}
    if(A.gl||B.gl)o.gl=[...m.values()].sort((x,y)=>num(y.ts)-num(x.ts)).slice(0,1500);}
  o.plan=mergePlan(A.plan,B.plan);
  return o;}
/* a unit: {ts,c:{cardId:state},s:{…}} */
function mergeUnit(N,O){
  const c=Object.assign({},O.c);for(const [id,st] of Object.entries(N.c||{})){const x=c[id];if(!Array.isArray(x)||!Array.isArray(st)||num(st[5])>=num(x[5]))c[id]=st;}
  const a=N.s||{},b=O.s||{},s=Object.assign({},b,a);
  if(a.e||b.e)s.e=maxCounts(a.e||{},b.e||{});
  if(a.r||b.r)s.r=String(a.r||'').length>=String(b.r||'').length?a.r:b.r;
  if(a.sd||b.sd){const m=new Map();for(const x of [...(b.sd||[]),...(a.sd||[])]){if(!Array.isArray(x))continue;const y=m.get(x[0]);m.set(x[0],y?[x[0],Math.max(x[1],y[1]),Math.max(x[2],y[2])]:x.slice());}s.sd=[...m.values()].sort((x,y)=>x[0]-y[0]).slice(-12);}
  if(a.tw||b.tw)s.tw=Object.assign({},b.tw,a.tw); // which sentence each card showed last
  if(a.md||b.md){const m=new Map();for(const x of [...(b.md||[]),...(a.md||[])]){if(!Array.isArray(x))continue;const y=m.get(x[0]);m.set(x[0],!y||x[1]>=y[1]?x:y);}s.md=[...m.values()].sort((x,y)=>x[0]-y[0]).slice(-14);}
  if(a.mc&&b.mc)s.mc=num(b.mc.l)>num(a.mc.l)?b.mc:a.mc; // the later check decides
  if(s.mc&&!s.mc.c&&s.mc.l&&s.md)s.md=s.md.filter(x=>x[0]>=s.mc.l); // a failed one clears the evidence before it
  if(a.my||b.my)s.my=joinBy(a.my,b.my,x=>x&&x.id);
  if(Array.isArray(a.sp)&&Array.isArray(b.sp))s.sp=joinBy(a.sp,b.sp,sjson).sort((x,y)=>num(y&&y.ts)-num(x&&x.ts)).slice(0,6);
  for(const k of ['th','li','wr'])if(a[k]||b[k])s[k]=Math.max(num(a[k]),num(b[k])); // the lesson, «Аудио» and an answer written without a check: the day they were done
  return{ts:Math.max(num(N.ts),num(O.ts)),c:jcopy(c),s:jcopy(s)};}
/* verbs: {verb:[right,wrong,box,due]} — keep the side with more answers */
function mergeVerbs(a,b){const o=Object.assign({},b);for(const [k,x] of Object.entries(a||{})){const y=o[k];if(!y||num(x[0])+num(x[1])>=num(y[0])+num(y[1]))o[k]=x;}return jcopy(o);}

/* Join the documents of the account with the progress on this device. Returns the documents to write back. */
/* final=false: an early snapshot from the browser's cache, which may be incomplete. It is joined and shown, but the device
   still counts as «never synced», so that the server's answer is joined by the same careful rules. */
function applyRemote(docs,final=true){
  const le=num(P.m.ep),epOf=(k,v)=>num(v.ep!=null?v.ep:k==='meta'&&v.m?v.m.ep:0);
  const re=Math.max(0,...Object.entries(docs).map(([k,v])=>epOf(k,v)));
  if(re>le){P=DEF();P.m.ep=re;} // the learner reset or replaced everything on another device
  const ep=Math.max(le,re),push=new Set(),had=P.sy,D={};
  for(const [k,v] of Object.entries(docs))if(epOf(k,v)===ep)D[k]=v;else push.add(k);
  const rm=D.meta&&D.meta.m;
  const stale=!had&&P.m.plan&&Array.isArray(P.m.plan.steps)&&!P.m.plan.steps.some(s=>s.done)&&!PLC; // planned before the real progress arrived
  if(rm){const lp=stale?Object.assign({},P.m,{plan:null}):P.m,newer=num(P.m.ts)>num(D.meta.ts);
    P.m=newer?mergeMeta(lp,rm,had?'':'a'):mergeMeta(rm,lp,had?'':'b');}
  if(D.verbs){P.vb=num(P.vts)>num(D.verbs.ts)?mergeVerbs(P.vb,D.verbs.vb):mergeVerbs(D.verbs.vb,P.vb);P.vts=Math.max(num(P.vts),num(D.verbs.ts));}
  for(const [k,v] of Object.entries(D)){if(!k.startsWith('u-'))continue;const uid=k.slice(2);if(!UB[uid])continue;
    regMy(uid,v.s);const L=buildDoc(k),R={ts:v.ts,c:v.c||{},s:v.s||{}};const M=num(L.ts)>num(R.ts)?mergeUnit(L,R):mergeUnit(R,L);
    regMy(uid,M.s);for(const id in L.c)delete P.c[id];for(const [id,st] of Object.entries(M.c))if(CARD[id]&&Array.isArray(st))P.c[id]=st;P.us[uid]=M.s;P.ut[uid]=M.ts;}
  if(stale&&P.m.plan&&!P.m.plan.steps.some(s=>s.done)&&Object.keys(P.c).length)P.m.plan=null; // build it again from the real progress
  if(GD){const m=new Map((P.m.gl||[]).map(x=>[glKey(x.w),x]));GD.q=GD.q.map(x=>m.get(glKey(x.w))||x);} // a running word training holds the word objects themselves
  if(typeof SESS!=='undefined'&&SESS&&SESS.undo)SESS.undo={gone:1}; // «undo» holds the state before the merge: going back would wipe what has just arrived
  if(final){repairDays();P.sy=1;}
  const same=k=>{const r=jcopy(D[k]),l=jcopy(buildDoc(k));for(const x of [r,l]){if(!x)return false;delete x.ts;delete x.ep;if(x.m){delete x.m.ts;if(x.m.plan==null)delete x.m.plan;}if(x.c)for(const id in x.c)if(!CARD[id])delete x.c[id];}return sjson(r)===sjson(l);};
  if(D.meta?!same('meta'):P.m.ts||Object.keys(P.ut).length)push.add('meta');
  if(D.verbs?!same('verbs'):P.vts)push.add('verbs');
  for(const uid of Object.keys(P.ut)){const k='u-'+uid;if(UB[uid]&&P.ut[uid]&&!(D[k]&&same(k)))push.add(k);}
  return [...push].filter(k=>k==='meta'||k==='verbs'||(k.startsWith('u-')&&UB[k.slice(2)]));
}
/* The day log can be rebuilt from the units: each keeps its own sessions [day, answers, mistakes]. Only missing days are filled in. */
function repairDays(){
  const add={},t=today();for(const uid in P.us){const sd=(P.us[uid]||{}).sd;if(!Array.isArray(sd))continue;
    for(const [d,a,w] of sd){if(!(d>t-90&&d<=t&&a>0))continue;const k=dayKey(d);if(P.m.days[k])continue;const x=add[k]||(add[k]={n:0,nw:0,q:0,a:0,w:0});x.n+=a;x.a+=a;x.w+=num(w);}}
  Object.assign(P.m.days,add);return Object.keys(add).length;}
/* Same join for a whole progress object (Gist, backup): {c,us,ut,vb,vts,m} */
function progDocs(o){const docs={meta:{k:'meta',ts:num(o.m&&o.m.ts),ep:num(o.m&&o.m.ep),m:Object.assign(DEF().m,o.m||{})},verbs:{k:'verbs',ts:num(o.vts),ep:num(o.m&&o.m.ep),vb:o.vb||{}}};
  for(const uid in o.us||{})regMy(uid,o.us[uid]);
  for(const u of U){const c={};for(const id in o.c||{}){const x=CARD[id];if(x&&x.u===u.id)c[id]=o.c[id];}
    const s=(o.us||{})[u.id];if(s||Object.keys(c).length)docs['u-'+u.id]={k:'u-'+u.id,ts:num((o.ut||{})[u.id])||1,ep:num(o.m&&o.m.ep),c,s:s||{}};}
  return docs;}
function progMerge(o){const push=applyRemote(progDocs(o));persist();push.forEach(queueW);return push;}
