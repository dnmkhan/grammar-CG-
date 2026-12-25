/* ================= speech ================= */
const TTS={c:null,synth:('speechSynthesis' in window)?window.speechSynthesis:null,voice:null,busy:false};
function pickVoice(){if(!TTS.synth)return;const vs=TTS.synth.getVoices()||[];TTS.voice=vs.find(v=>/en[-_]GB/i.test(v.lang)&&/natural|google|daniel|serena|kate/i.test(v.name))||vs.find(v=>/en[-_]GB/i.test(v.lang))||vs.find(v=>/en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null;}
if(TTS.synth){pickVoice();try{TTS.synth.onvoiceschanged=pickVoice;}catch(e){}}
function speechOK(){return P.m.rec!==false||!!(TTS.c||TTS.synth);}
function stopSpeech(){AUD.gen=(AUD.gen||0)+1;audStop();try{TTS.c&&TTS.c.stop();}catch(e){}try{TTS.synth&&TTS.synth.cancel();}catch(e){}}
function synthSay(text){return new Promise(res=>{if(!TTS.synth)return res();try{if(TTS.synth.speaking||TTS.synth.pending)TTS.synth.cancel();const u=TTS.u=new SpeechSynthesisUtterance(text);u.lang=(TTS.voice&&TTS.voice.lang)||'en-GB';if(TTS.voice)u.voice=TTS.voice;u.rate=P.m.rate||1;let done=false;const fin=()=>{if(!done){done=true;res();}};u.onend=fin;u.onerror=fin;setTimeout(fin,Math.max(4000,text.length*160/(P.m.rate||1)));TTS.synth.speak(u);}catch(e){res();}});}
/* ---- recorded voice (Kokoro · Heart): audio/index.json + audio/<pack>.mp3 ---- */
const AUD={idx:null,packs:[],ld:null,pk:new Map(),urls:new Map(),dec:new Map(),el:null,ctx:null,cur:null,mode:'el',silent:false,unlocked:false};
const AUD_SILENT='data:audio/wav;base64,UklGRuwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YcgAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
function fnv32(s){const b=new TextEncoder().encode(s);let h=0x811c9dc5;for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');}
function audKey(t){return fnv32(String(t).replace(/\s+/g,' ').trim());}
function audT(p,ms){return Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),ms))]);}
function audLoad(){if(!AUD.ld)AUD.ld=fetch('audio/index.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{AUD.packs=j.p||[];AUD.nl=AUD.packs.length;AUD.idx=j.k||{};return true;}).catch(()=>{AUD.ld=null;return false;});return AUD.ld;}
function audPackLen(pi){if(!AUD.len){AUD.len=[];for(const k in AUD.idx||{}){const e=AUD.idx[k];AUD.len[e[0]]=Math.max(AUD.len[e[0]]||0,e[1]+e[2]);}}return AUD.len[pi]||0;}
function audPack(pi){let p=AUD.pk.get(pi);if(p){AUD.pk.delete(pi);AUD.pk.set(pi,p);return p;}
  // new phrases are appended to a pack: an older cached copy is too short for the index, so it is fetched again past the caches
  const u='audio/'+AUD.packs[pi]+'.mp3',get=o=>fetch(u,o).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();});
  p=get().then(b=>b.byteLength>=audPackLen(pi)?b:get({cache:'reload'}).catch(()=>b));AUD.pk.set(pi,p);p.catch(()=>{if(AUD.pk.get(pi)===p)AUD.pk.delete(pi);});
  while(AUD.pk.size>24)AUD.pk.delete(AUD.pk.keys().next().value);return p;}
const packOf=u=>'u'+(/^\d+$/.test(u.id)?u.id.padStart(3,'0'):u.id.toLowerCase());
async function audPrefetchPack(name){if(P.m.rec===false)return;if(!AUD.idx&&!(await audLoad()))return;const pi=AUD.packs.indexOf(name);if(pi>=0)audPack(pi).catch(()=>{});}
async function audPrefetch(text){if(P.m.rec===false)return;if(!AUD.idx&&!(await audLoad()))return;const e=AUD.idx[audKey(sayText(text))];if(e)audPack(e[0]).catch(()=>{});}
function audPrefetchCard(c){if(!c)return;const f=c.full||(c.y==='t'||c.y==='e'?c.a[0]:null);if(f)audPrefetch(f);}
function audHas(text){return !!(AUD.idx&&AUD.idx[audKey(sayText(text))]);}
function audEl(){if(!AUD.el){AUD.el=new Audio();AUD.el.preload='auto';}return AUD.el;}
function audUnlock(){
  if(AUD.mode==='wa'&&AUD.ctx&&AUD.ctx.state==='suspended'){try{AUD.ctx.resume();}catch(_){}}
  if(AUD.unlocked||AUD.cur)return;AUD.unlocked=true;
  try{const a=audEl();AUD.silent=true;a.src=AUD_SILENT;const p=a.play();
    if(p&&p.then)p.then(()=>{if(AUD.silent)a.pause();},err=>{if(err&&err.name==='NotAllowedError')AUD.unlocked=false;});}catch(_){AUD.unlocked=false;}
}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,audUnlock,{capture:true,passive:true}));
function audStop(){const c=AUD.cur;AUD.cur=null;if(c)c();if(AUD.el){try{AUD.el.pause();}catch(_){}}}
async function audPlayWA(key,e,rt){
  const g=AUD.gen;const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
  if(!AUD.ctx){try{AUD.ctx=new C();}catch(_){return false;}}
  try{if(AUD.ctx.state!=='running')await audT(AUD.ctx.resume(),1500);}catch(_){}
  let ab=AUD.dec.get(key);
  if(!ab){let buf;try{buf=await audT(audPack(e[0]),12000);}catch(_){return false;}
    try{ab=await new Promise((ok,no)=>{const p=AUD.ctx.decodeAudioData(buf.slice(e[1],e[1]+e[2]),ok,no);if(p&&p.then)p.then(ok,no);});}catch(_){return false;}
    AUD.dec.set(key,ab);while(AUD.dec.size>60)AUD.dec.delete(AUD.dec.keys().next().value);}
  if(AUD.gen!==g)return 0;audStop();
  return new Promise(res=>{let done=false,tm=0;const src=AUD.ctx.createBufferSource();src.buffer=ab;const rate=rt||P.m.rate||1;src.playbackRate.value=rate;src.connect(AUD.ctx.destination);
    const fin=v=>{if(done)return;done=true;clearTimeout(tm);src.onended=null;try{src.stop();}catch(_){}if(AUD.cur===stop)AUD.cur=null;res(v);};
    const stop=()=>fin(0);AUD.cur=stop;src.onended=()=>fin(e[3]||1);
    try{src.start();}catch(_){fin(false);return;}
    tm=setTimeout(()=>fin(e[3]||1),(e[3]||4000)/rate+4000);});
}
async function audPlay(text,ns,rt){ // ns: 'gb' = the voice of the dictionary; rt: a speed of its own
  const g=AUD.gen=(AUD.gen||0)+1;
  if(!AUD.idx&&!(await audLoad()))return false;
  const key=(ns||'')+audKey(text);const e=AUD.idx[key];if(!e)return false;
  if(AUD.mode==='wa')return audPlayWA(key,e,rt);
  let url=AUD.urls.get(key);
  if(!url){let buf;try{buf=await audT(audPack(e[0]),12000);}catch(_){return false;}
    if(buf.byteLength<e[1]+e[2])return false; // an outdated pack and no network: the voice of the device reads it
    url=URL.createObjectURL(new Blob([new Uint8Array(buf,e[1],e[2])],{type:'audio/mpeg'}));AUD.urls.set(key,url);}
  if(AUD.gen!==g)return 0;audStop();const a=audEl();AUD.silent=false;
  const r=await new Promise(res=>{let done=false,tm=0;
    const fin=v=>{if(done)return;done=true;clearTimeout(tm);a.onended=null;a.onerror=null;if(AUD.cur===stop)AUD.cur=null;res(v);};
    const stop=()=>fin(0);AUD.cur=stop;
    a.onended=()=>fin(e[3]||1);a.onerror=()=>fin('err');
    const rate=rt||P.m.rate||1;
    try{a.preservesPitch=true;a.webkitPreservesPitch=true;a.mozPreservesPitch=true;}catch(_){}
    try{a.defaultPlaybackRate=rate;}catch(_){}
    a.src=url;try{a.playbackRate=rate;}catch(_){}
    let p;try{p=a.play();}catch(err){fin(err&&err.name==='NotAllowedError'?false:'err');return;}
    if(p&&p.catch)p.catch(err=>{const n=err&&err.name;fin(n==='NotAllowedError'?false:n==='AbortError'?0:'err');});
    tm=setTimeout(()=>fin(e[3]||1),(e[3]||4000)/rate+5000);
  });
  if(r==='err'){AUD.mode='wa';return audPlayWA(key,e,rt);}
  return r;
}
function sayText(t){return plain(t).replace(/\s*\((?:not|BrE|AmE)[^)]*\)\s*/g,' ').trim();}
/* iOS speaks with speechSynthesis only after a speak() made inside a user gesture; say() reaches the synth after awaits, so prime it once synchronously */
function ttsPrime(){if(TTS.primed||!TTS.synth)return;const ev=window.event;if(!ev||!/^(click|keydown|touchend|pointerup)$/.test(ev.type))return;
  if(!(/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return;
  TTS.primed=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;TTS.synth.speak(u);}catch(e){}}
async function say(text){ttsPrime();
  text=sayText(text);if(!text)return;
  if(P.m.rec!==false){const pr=audPlay(text),g=AUD.gen;const r=await pr;if(r!==false)return r;if(AUD.gen!==g)return 0;}
  if(TTS.c&&P.m.voice!=='system'){
    try{const o={language:'en',rate:Math.min(1.5,Math.max(0.7,P.m.rate||1))};if(P.m.cvoice)o.voice=P.m.cvoice;await TTS.c.speak(text,o);return;}
    catch(e){const code=e&&e.code;if(code==='not_granted'){TTS.c=null;updateSpeechClass();}if(code==='viewer_stopped'||code==='stopped')return;}
  }
  await synthSay(text);
}
function updateSpeechClass(){document.body.classList.toggle('nospeech',!speechOK());}
async function initTTS(){const cl=window.claude;if(!cl||typeof cl.use!=='function')return;try{const t=await cl.use('tts');if(t){TTS.c=t;updateSpeechClass();}}catch(e){}}
updateSpeechClass();
const D={api:null,target:null,base:'',on:false,map:null,tip:0};
async function initDict(){const cl=window.claude;try{let d=null;if(cl&&typeof cl.use==='function')d=await cl.use('dictation');else if(window.EGU_SITE)d=siteDict();if(!d)return;D.api=d;document.body.classList.add('hasdict');
  d.onPartial&&d.onPartial(({text})=>{if(D.target){const v=(D.base+' '+text).trim();D.target.value=D.map?D.map(v):v;}});
  d.onFinal&&d.onFinal(({text})=>{if(D.target){D.base=(D.base+' '+text).trim();D.target.value=D.map?D.map(D.base):D.base;D.target.dispatchEvent(new Event('input',{bubbles:true}));}});
  d.onState&&d.onState(({state})=>{D.on=state==='listening';$$('.mic').forEach(b=>b.classList.toggle('rec',D.on&&b===D.btn));if(!D.on&&D.btn){D.btn.classList.remove('rec');}});
}catch(e){}}
/* a gap card is answered aloud with the WHOLE sentence: a short word alone («a», «in», «has») is hard to recognise, and a sentence is real speech.
   From what was heard, the words before and after the gap are taken away; what is left goes into the gap. Only the gap was said? It stays as it is. */
const gapSay=c=>c.y==='g'&&/___/.test(String(c.f));
function heardGap(f,text){if(String(f).split('___').length>2)return String(text).trim(); // several gaps: the check itself takes the whole sentence
  const [p0,p1]=String(f).split('___'),ws=s=>normBase(s).split(' ').filter(Boolean),side=s=>ws(plain(s).replace(/\([^)]*\)/g,' ')),pre=side(p0),post=side(p1);
  const raw=String(text).trim().split(/\s+/).map(t=>t.replace(/^["“(]+|[.,!?;:"”)]+$/g,'')).filter(Boolean),H=[]; // «I'm» = two words, i + am: a gap may start in the middle
  raw.forEach((t,r)=>ws(t).forEach(w=>H.push({w,r})));
  let a=0,z=H.length,own='';
  for(let k=Math.min(pre.length,H.length);k>0;k--){const q=pre.slice(-k),x=H[k-1].w,last=q[k-1];if(!q.slice(0,-1).every((w,i)=>H[i].w===w))continue;if(x===last){a=k;break;}if(x.startsWith(last+"'")){a=k;own=x.slice(last.length);break;}}
  for(let k=Math.min(post.length,z-a);k>0;k--)if(post.slice(0,k).every((w,i)=>H[z-k+i].w===w)){z-=k;break;}
  if(!a&&z===H.length)return raw.join(' ');
  const out=own?[own]:[],cutTok=r=>H.some((h,i)=>h.r===r&&(i<a||i>=z)); // a word cut in the middle keeps only its part inside the gap
  for(let i=a;i<z;i++){const r=H[i].r;if(cutTok(r))out.push(H[i].w);else if(i===a||H[i-1].r!==r)out.push(raw[r]);}
  return out.length?out.join(' '):a>=pre.length&&H.length-z>=post.length?'—':raw.join(' ');}
function micClick(btn,input,c){if(!D.api)return;D.map=c&&gapSay(c)?t=>heardGap(c.f,t):null;if(D.map&&!D.on&&!D.tip){D.tip=1;toast('Скажи всё предложение целиком',2600);}if(D.on){D.api.stop().catch(()=>{});return;}D.target=input;D.btn=btn;D.base=input.value.trim();btn.classList.add('rec');
  D.api.start().catch(e=>{btn.classList.remove('rec');if(e&&e.code==='not_granted')toast('Микрофон недоступен — можно печатать ответ.');});}

