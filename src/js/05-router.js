/* ================= router ================= */
let VIEW={r:'home',uid:null,tab:'theory'};
let SESS=null,QZ=null,SH=null,VT=null,TS={secs:new Set(),n:20,lv:new Set(['A2','B1','B2']),self:false,gen:true};
function parseHash(){const h=(location.hash||'#home').slice(1);if(h.startsWith('u-')){const id=h.slice(2);const u=U.find(x=>x.id.toLowerCase()===id);if(u)return{r:'unit',uid:u.id};}
  if(h==='situation'||h.startsWith('situation/'))return{r:'situation',sit:SITB[h.slice(10)]?h.slice(10):null};
  if(h==='med'||h.startsWith('med/'))return{r:'med',med:MEDB[h.slice(4)]?h.slice(4):null};
  if(h.startsWith('compare')){const id=h.slice(8);return{r:'compare',duel:DUB[id]?id:null};}
  return{r:['home','plan','units','review','test','weak','verbs','search','prefs','diag','stats','audio','tenses','glossary','talk','blocks'].includes(h)?h:'home'};}
function go(){if(!U.length)return;stopAll();if(!$('#modal').hidden)closeModal();const v=parseHash();if(v.r==='unit'){if(VIEW.nextTab)VIEW.tab=VIEW.nextTab;else if(v.uid!==VIEW.uid)VIEW.tab='theory';}VIEW.nextTab=null;PLC=null;SITX=null;VIEW=Object.assign(VIEW,{sit:null,med:null},v);SESS=null;QZ=null;SH=null;VT=null;GD=null;if(v.r!=='talk')TK.res=null;BLX=null;BLV=null;render();window.scrollTo(0,0);if(go.k){const h=$('#app h1')||$('#app h2');if(h&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true});}catch(e){}}}go.k=1;}
function stopAll(){recStop();blStop();ruleClose();if(BZ){clearInterval(BZ.tm);BZ=null;}glClose();cmdClose();if(SH)SH.playing=false;if(AP)AP.playing=false;apWake(false);stopSpeech();try{D.on&&D.api.stop();}catch(e){}}
window.addEventListener('hashchange',go);
{const nm=document.getElementById('navMore'),ms=document.getElementById('msheet');if(nm&&ms){nm.addEventListener('click',()=>{ms.hidden=!ms.hidden;nm.setAttribute('aria-expanded',String(!ms.hidden));if(!ms.hidden){const a=ms.querySelector('a');if(a)a.focus();}});ms.addEventListener('click',e=>{if(e.target===ms||e.target.closest('a')){ms.hidden=true;nm.setAttribute('aria-expanded','false');if(e.target===ms)nm.focus();}});}}
document.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();go();}});
/* the learner is in the middle of a training: do not redraw the page or swap the progress under it */
function busyNow(){return !!(SESS||QZ||(SH&&SH.playing)||(AP&&VIEW.r==='audio')||VT||BZ||GD||SITX||(BLX&&!BLX.fin));}
function softRender(){updateBadge();if(busyNow())return;const ae=document.activeElement;if(ae&&(ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&ae.type!=='checkbox'))&&$('#app').contains(ae))return;render();}
function render(){
  $$('#nav a, #msheet a').forEach(a=>a.classList.toggle('on',a.dataset.r===VIEW.r||(VIEW.r==='unit'&&a.dataset.r==='units')||(VIEW.r==='plan'&&a.dataset.r==='home'&&a.closest('#nav'))));
  $$('#nav a, #msheet a').forEach(a=>{if(a.classList.contains('on'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  {const nm=$('#navMore');if(nm)nm.classList.toggle('on',['test','verbs','search','prefs','diag','stats','audio','compare','tenses','glossary','situation','med','talk','blocks'].includes(VIEW.r));const ms=$('#msheet');if(ms){ms.hidden=true;if(nm)nm.setAttribute('aria-expanded','false');}}
  updateBadge();const app=$('#app');
  ({home:vHome,plan:vPlan,units:vUnits,unit:vUnit,review:vReview,test:vTest,weak:vWeak,audio:vAudio,verbs:vVerbs,search:vSearch,prefs:vPrefs,diag:vDiag,stats:vStats,compare:vCompare,tenses:vTenses,glossary:vGlossary,situation:vSituation,med:vMed,talk:vTalk,blocks:vBlocks}[VIEW.r]||vHome)(app);
}

