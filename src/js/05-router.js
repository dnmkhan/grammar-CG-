/* ================= router ================= */
let VIEW={r:'home',uid:null,tab:'theory'};
let SESS=null,QZ=null,SH=null,VT=null,TS={secs:new Set(),n:20,lv:new Set(['A2','B1','B2']),self:false,gen:true};
function parseHash(){const h=(location.hash||'#home').slice(1);if(h.startsWith('u-')){const id=h.slice(2);const u=U.find(x=>x.id.toLowerCase()===id);if(u)return{r:'unit',uid:u.id};}
  if(h==='situation'||h.startsWith('situation/'))return{r:'situation',sit:SITB[h.slice(10)]?h.slice(10):null};
  if(h==='med'||h.startsWith('med/'))return{r:'med',med:MEDB[h.slice(4)]?h.slice(4):null};
  if(h.startsWith('compare')){const id=h.slice(8);return{r:'compare',duel:DUB[id]?id:null};}
  return{r:['home','plan','units','review','test','weak','verbs','search','prefs','diag','stats','audio','tenses','glossary','talk','blocks','speak','hear'].includes(h)?h:'home'};}
function go(){if(!U.length)return;stopAll();if(!$('#modal').hidden)closeModal();const v=parseHash();if(v.r==='unit'){if(VIEW.nextTab)VIEW.tab=VIEW.nextTab;else if(v.uid!==VIEW.uid)VIEW.tab='theory';}VIEW.nextTab=null;PLC=v.r==='plan'&&planRun.i!=null&&curPlan().steps[planRun.i]?{i:planRun.i}:null;planRun.i=null;SITX=null;VIEW=Object.assign(VIEW,{sit:null,med:null},v);SESS=null;QZ=null;SH=null;VT=null;GD=null;HR=null;if(v.r!=='talk')TK.res=null;BLX=null;BLV=null;render();{const a=$('#app');a.classList.add('in');clearTimeout(go.t);go.t=setTimeout(()=>a.classList.remove('in'),240);}window.scrollTo(0,0);if(go.k){const h=$('#app h1')||$('#app h2');if(h&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true});}catch(e){}}}go.k=1;}
function stopAll(){recStop();blStop();ruleClose();if(BZ){clearInterval(BZ.tm);BZ=null;}dxClose();cmdClose();if(SH)SH.playing=false;if(AP)AP.playing=false;apWake(false);stopSpeech();try{D.on&&D.api.stop();}catch(e){}}
window.addEventListener('hashchange',go);
document.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();go();}});
/* the learner is in the middle of a training: do not redraw the page or swap the progress under it */
function busyNow(){return !!(SESS||QZ||(SH&&SH.playing)||(AP&&VIEW.r==='audio')||VT||BZ||GD||SITX||LSX||HR||(BLX&&!BLX.fin));}
function softRender(){updateBadge();if(busyNow())return;const ae=document.activeElement;if(ae&&(ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&ae.type!=='checkbox'))&&$('#app').contains(ae))return;render();}
function render(){
  $$('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===VIEW.r||(VIEW.r==='unit'&&a.dataset.r==='units')||(VIEW.r==='plan'&&a.dataset.r==='home')||(VIEW.r==='hear'&&a.dataset.r==='audio')));
  $$('#nav a').forEach(a=>{if(a.classList.contains('on'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  if(VIEW.r!=='unit')LS_PICK={u:null,m:null};
  shellSync();updateBadge();const app=$('#app');
  ({home:vHome,plan:vPlan,units:vUnits,unit:vUnit,review:vReview,test:vTest,weak:vWeak,audio:vAudio,verbs:vVerbs,search:vSearch,prefs:vPrefs,diag:vDiag,stats:vStats,compare:vCompare,tenses:vTenses,glossary:vGlossary,situation:vSituation,med:vMed,talk:vTalk,blocks:vBlocks,speak:vSpeakHub,hear:vHear}[VIEW.r]||vHome)(app);
}

