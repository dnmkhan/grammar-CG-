/* ===== shadowing: record yourself and compare «Диктор → Я» (needs microphone access: works on the site; inside Claude only if the browser allows) ===== */
const REC={st:'idle',mr:null,chunks:[],url:'',i:-1,uid:'',stream:null,tm:0,au:null};
const recOK=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
function recMime(){for(const m of ['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'])try{if(MediaRecorder.isTypeSupported(m))return m;}catch(e){}return '';}
function shRecHTML(s){if(!recOK())return '';const has=REC.url&&REC.i===s.i&&REC.uid===s.uid;
  return `<div class="recbar" id="recBar"><span class="small muted">Фраза ${s.i+1}:</span><button class="btn ${REC.st==='rec'?'rec':''}" id="recGo" type="button">${REC.st==='rec'?'■ Стоп':'🎙 Запиши себя'}</button><button class="btn" id="recCmp" type="button" ${has?'':'disabled'}>▶ Диктор → Я</button><button class="lnk" id="recMe" type="button" ${has?'':'disabled'}>только я</button><span class="small muted" id="recSt">${REC.st==='rec'?'Говори…':has?'Сравни своё произношение с диктором':'Произнеси фразу — потом сравни с диктором'}</span></div>`;}
function recStop(){if(REC.tm){clearTimeout(REC.tm);REC.tm=0;}if(REC.mr&&REC.mr.state!=='inactive'){try{REC.mr.stop();}catch(e){}}if(REC.au){try{REC.au.pause();}catch(e){}}}
function recRelease(){if(REC.stream){REC.stream.getTracks().forEach(t=>t.stop());REC.stream=null;}}
function shRecBind(u,tab){const bar=$('#recBar',tab);if(!bar)return;const s=SH;
  const refresh=()=>{const b=$('#recBar',tab);if(b){b.outerHTML=shRecHTML(SH);shRecBind(u,tab);}};
  $('#recGo',bar).addEventListener('click',async()=>{
    if(REC.st==='rec'){recStop();return;}
    stopSpeech();if(s.playing){s.playing=false;}
    try{REC.stream=REC.stream||await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});}
    catch(e){toast('Микрофон недоступен. На сайте разреши доступ к микрофону в браузере.');return;}
    const mime=recMime();let mr;try{mr=new MediaRecorder(REC.stream,mime?{mimeType:mime}:undefined);}catch(e){toast('Запись не поддерживается этим браузером');return;}
    REC.mr=mr;REC.chunks=[];REC.st='rec';REC.i=s.i;REC.uid=s.uid;
    mr.ondataavailable=ev=>{if(ev.data&&ev.data.size)REC.chunks.push(ev.data);};
    mr.onstop=()=>{REC.st='idle';if(REC.url)URL.revokeObjectURL(REC.url);REC.url=REC.chunks.length?URL.createObjectURL(new Blob(REC.chunks,{type:mr.mimeType||mime||'audio/webm'})):'';recRelease();refresh();};
    mr.start();refresh();
    const it=s.list[s.i];const words=plain(it.en).split(/\s+/).length;REC.tm=setTimeout(recStop,Math.min(15000,2500+words*700));});
  const play=async withVoice=>{if(!REC.url)return;const it=s.list[REC.i];if(withVoice&&it){$('#recSt',tab).textContent='Диктор…';await say(it.en);await sleep(350);}
    const st=$('#recSt',tab);if(st)st.textContent='Ты…';REC.au=REC.au||new Audio();REC.au.src=REC.url;try{await REC.au.play();await new Promise(r=>{REC.au.onended=r;REC.au.onpause=r;});}catch(e){}const st2=$('#recSt',tab);if(st2)st2.textContent='Похоже? Если нет — запиши ещё раз';};
  $('#recCmp',bar).addEventListener('click',()=>play(true));$('#recMe',bar).addEventListener('click',()=>play(false));}
