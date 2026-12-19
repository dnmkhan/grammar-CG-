/* ================= «близнецы»: a repeated card comes back with another sentence for the same rule =================
   Why: the same sentence again trains the memory of that sentence; a new one makes the learner apply the rule.
   Data: content/twins*.txt -> data/twins.json (made by the build) {cardId:[twin,…]}, loaded after the start (until then, or offline
   without it, the original card is shown). A twin keeps the card id, so FSRS, statistics and mistakes stay with the card.
   First meeting and cards that are not yet recalled (reps 0) always use the original sentence; then the sentences rotate:
   original → twin 1 → … → original. P.us[unit].tw{cardId:n} = the sentence shown last (0 = original).
   The learner's own mistakes (c.my) turn the same way: mend the wrong sentence ↔ say the right one from Russian. */
let TWN=null;
function twinsLoad(){fetchJSON('data/twins.json').then(j=>{TWN=j||{};
  /* for delayed checks a twin is also a task of its own: id w:<card>:<n>, never scheduled (parentOf() gives its card) */
  for(const [id,L] of Object.entries(TWN)){const c=CARD[id];if(c)L.forEach((x,i)=>{const k='w:'+id+':'+i;CARD[k]=Object.assign({},x,{id:k,u:c.u,tw:1});});}}).catch(()=>{});}
function twinOf(s,c){
  if(!s||!c||c.gen||c.y==='q')return c;
  const tv=s.tv||(s.tv={});
  if(!(c.id in tv)){const L=c.my?(c.ru?[{y:'t',f:c.ru,a:c.a,x:c.x,my:1}]:null):TWN&&TWN[c.id],st=P.c[c.id];tv[c.id]=null;
    if(L&&L.length&&(c.my||P.m.tw!==false)&&s.mode!=='unit'&&s.mode!=='mist'&&!(c.id in s.first)&&st&&st[3]>0){
      const n=((((P.us[c.u]||{}).tw||{})[c.id]||0)+1)%(L.length+1);
      tv[c.id]={n,c:n?Object.assign({},L[n-1],{id:c.id,u:c.u,tw:c.my?0:1}):null};}}
  return(tv[c.id]&&tv[c.id].c)||c;}
/* remember which sentence was shown (called once per card and session, when it is graded) */
function twinSeen(s,c){const v=s&&s.tv&&s.tv[c.id];if(!v||c.id in s.first)return;const us=P.us[c.u]||(P.us[c.u]={});(us.tw||(us.tw={}))[c.id]=v.n;}
