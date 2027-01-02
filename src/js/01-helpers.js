/* ================= helpers ================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* «V-ing», «-ed»: the hyphen and the ending stay on one line */
const NB_RE=/(^|[^\w-])((?:V|be)?-(?:ing|ed|er|est|self|selves|s|es|ly|en)(?![\w-]))/g,NB_TO='$1<span class="nb">$2</span>';
/* a line never starts with «/» or «—» and never ends with «в», «и», «не» */
const typ=h=>h.replace(/ ([\/—–]) /g,'\u00a0$1 ').replace(/(^|[\s(«>])((?:(?:[авикосуя]|не|ни|на|по|до|из|от|за|но|со|во|об|ко) )+)/gi,(m,a,b)=>a+b.replace(/ /g,'\u00a0'));
const nbs=h=>typ(h.replace(NB_RE,NB_TO));
const md=s=>typ(esc(s).replace(/\*\*(.+?)\*\*/g,(m,t)=>'<b class="hl'+(/^(&#39;|’)/.test(t)?' ap':'')+'">'+t+'</b>').replace(/___/g,'<span class="gap">___</span>').replace(NB_RE,NB_TO));
const plain=s=>String(s||'').replace(/\*\*/g,'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const DAY=864e5;
const today=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY);};
const dayKey=n=>new Date(n*DAY).toISOString().slice(0,10);
const plural=(n,a,b,c)=>{const m10=n%10,m100=n%100;return n+' '+(m10===1&&m100!==11?a:(m10>=2&&m10<=4&&(m100<10||m100>=20)?b:c));};
const IC={
 spk:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 mic:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
 pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
 next:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8zM17 4h2.5v16H17z" fill="currentColor"/></svg>',
 prev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 4L9 12l10 8zM4.5 4H7v16H4.5z" fill="currentColor"/></svg>',
 ok:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
 mid:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
};
const spkBtn=(en,cls='')=>`<button class="ico spk ${cls}" data-say="${esc(plain(en))}" aria-label="Озвучить" title="Озвучить">${IC.spk}</button>`;
function toast(msg,ms=2600){const t=$('#toast');t.textContent=msg;{const l=$('#srLive');if(l){l.textContent='';setTimeout(()=>{l.textContent=msg;},60);}}t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,ms);}
function modal(html){const m=$('#modal'),b=$('#modalBody');if(m.hidden)modal.ret=document.activeElement;b.innerHTML=html;m.hidden=false;const hd=b.querySelector('h1,h2,h3,h4');if(hd){hd.id=hd.id||'mdlT';b.setAttribute('aria-labelledby',hd.id);}else b.removeAttribute('aria-labelledby');const f=$('#modalBody button');if(f)f.focus();else{b.tabIndex=-1;b.focus();}}
function closeModal(){$('#modal').hidden=true;const r=modal.ret;modal.ret=null;if(r&&r!==document.body&&document.contains(r))try{r.focus({preventScroll:true});}catch(e){}}
document.addEventListener('keydown',e=>{const m=$('#modal');if(m&&!m.hidden){if(e.key==='Escape'){e.preventDefault();closeModal();}else if(e.key==='Tab'){const f=$$('button:not([disabled]),a[href],input:not([disabled]):not([type=hidden]),textarea,select',m);if(!f.length)return;const a=f[0],z=f[f.length-1],ae=document.activeElement;if(e.shiftKey?(ae===a||!m.contains(ae)):(ae===z||!m.contains(ae))){e.preventDefault();(e.shiftKey?z:a).focus();}}return;}});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});

/* ================= data ================= */
let U=[],UB={},CARD={},SECS=[],VERBS=[];
const TYPE={q:'Вопрос',g:'Заполни пропуск',c:'Выбери вариант',t:'Переведи на английский',e:'Найди и исправь ошибку'};
const unitLabel=u=>/^A/.test(u.id)?'Приложение '+u.id.slice(1):'Unit '+u.id;
const unitHash=u=>'#u-'+u.id.toLowerCase();
async function fetchJSON(url,onProg){
  const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  if(!r.body||!r.body.getReader)return r.json();
  const rd=r.body.getReader();const chunks=[];let got=0;
  for(;;){const {done,value}=await rd.read();if(done)break;chunks.push(value);got+=value.length;onProg&&onProg(got);}
  const all=new Uint8Array(got);let o=0;for(const c of chunks){all.set(c,o);o+=c.length;}
  return JSON.parse(new TextDecoder().decode(all));
}

