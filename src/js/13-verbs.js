/* ================= verbs v2: spaced boxes + per-form feedback ================= */
const VB_GAP=[0,1,3,7,14,30,60];
function vbState(v){const s=P.vb[v.v1];return s?[s[0]||0,s[1]||0,s[2]||0,s[3]||0]:null;}
function vbDue(core){const t=today();return VERBS.filter(v=>(!core||v.core)&&(()=>{const s=vbState(v);return s&&s[2]>0&&s[3]<=t;})());}
function vbPick(core,n=15){
  const pool=VERBS.filter(v=>!core||v.core);const t=today();
  const due=shuffle(vbDue(false));const weak=shuffle(pool.filter(v=>{const s=vbState(v);return s&&s[2]===0&&s[1]>0;}));
  const fresh=shuffle(pool.filter(v=>!vbState(v)));
  const out=[];for(const v of [...due,...weak,...fresh,...shuffle(pool)]){if(out.length>=n)break;if(!out.includes(v))out.push(v);}
  return shuffle(out);
}
function vbKnown(){return VERBS.filter(v=>{const s=vbState(v);return s&&s[2]>=3;}).length;}
function vbSay(v){return v.v1+', '+v.v2.replace(/ \/ /g,' or ')+', '+v.v3.replace(/\(AmE /,'(').replace(/ \/ /g,' or ');}
function vVerbs(app){
  audPrefetchPack('verbs');
  if(VT){renderVT(app);return;}
  const vList=()=>VERBS.filter(v=>(!VF.core||v.core)&&(!VF.q||(v.v1+' '+v.v2+' '+v.v3+' '+v.ru).toLowerCase().includes(VF.q.toLowerCase())));
  const vRows=l=>l.map(v=>{const s=vbState(v);const cls=s?(s[2]>=3?'good':s[2]===0&&s[1]>0?'bad':''):'';return `<tr><td class="f ${cls}">${esc(v.v1)}<span class="vt-ru">${esc(v.ru)}</span></td><td>${esc(v.v2)}</td><td>${esc(v.v3)}</td><td class="hide-s muted">${esc(v.ru)}</td><td>${spkBtn(vbSay(v))}</td></tr>`;}).join('');
  const list=vList();
  const known=vbKnown(),due=vbDue(false).length;
  app.innerHTML=`<h1 style="font-size:34px;margin-bottom:6px">Неправильные глаголы</h1><p class="muted" style="margin:0 0 14px">${VERBS.length} глаголов (частых — ${VERBS.filter(v=>v.core).length}). Выучено: <b>${known}</b>. Глагол считается выученным после трёх верных ответов в разные дни — тренажёр сам возвращает его через 1, 3, 7, 14 дней.</p>
  <div class="row" style="margin-bottom:12px"><button class="btn pri" id="vtGo">${due?`Тренировка · ${Math.min(20,Math.max(15,due))} (к повторению ${due})`:'Тренировка: 15 глаголов'}</button><button class="btn" id="vtBad">Мои ошибки</button></div>
  <div class="row" style="margin-bottom:10px"><button class="chip ${VF.core?'on':''}" id="vCore">Частые</button><button class="chip ${VF.core?'':'on'}" id="vAll">Все</button><button class="chip ${VF.grp?'on':''}" id="vGrp">По группам</button><input class="inp" id="vq" placeholder="Поиск: go, писать…" value="${esc(VF.q)}" style="flex:1;min-width:160px;min-height:40px;padding:8px 12px"></div>
  ${VF.grp?verbGroupsHTML(list):`<div class="scroll"><table class="vt"><thead><tr><th>V1</th><th>V2 (Past)</th><th>V3 (Participle)</th><th class="hide-s">Перевод</th><th></th></tr></thead><tbody>
  ${vRows(list)}</tbody></table></div>`}`;
  $('#vCore').addEventListener('click',()=>{VF.core=true;vVerbs(app);});$('#vGrp').addEventListener('click',()=>{VF.grp=!VF.grp;vVerbs(app);});if(VF.grp)verbGroupsBind(app,list);$('#vAll').addEventListener('click',()=>{VF.core=false;vVerbs(app);});
  const q=$('#vq');q.addEventListener('input',()=>{VF.q=q.value;clearTimeout(q.t);q.t=setTimeout(()=>{const tb=$('.vt tbody',app);if(tb&&document.body.contains(q))tb.innerHTML=vRows(vList());},250);});
  const start=list=>{VT={list,i:0,ok:0,phase:'q',miss:[],seen:{},n0:list.length};renderVT(app);window.scrollTo(0,0);};
  $('#vtGo').addEventListener('click',()=>start(vbPick(VF.core,Math.min(20,Math.max(15,due)))));
  $('#vtBad').addEventListener('click',()=>{const w=VERBS.filter(v=>{const s=vbState(v);return s&&s[1]>0;}).sort((a,b)=>{const A=vbState(a),B=vbState(b);return (B[1]-B[0])-(A[1]-A[0]);}).slice(0,15);if(!w.length){toast('Ошибок пока нет — начни тренировку');return;}start(shuffle(w));});
}
function renderVT(app){
  const t=VT;
  if(t.i>=t.list.length){const first=Object.values(t.seen);const okN=first.filter(Boolean).length;
    app.innerHTML=`<div class="sess" data-pr="v"><div class="done panel"><div class="acc ${okN===first.length?'ok':okN/first.length>=0.7?'mid':'bad'}">${okN} / ${first.length}</div><p class="muted">верно с первой попытки${t.miss.length?'':' — без ошибок!'}</p>${t.miss.length?`<div class="vt-miss">${t.miss.map(v=>`<div><b>${esc(v.v1)}</b> – ${esc(v.v2)} – ${esc(v.v3)} ${spkBtn(vbSay(v))}</div>`).join('')}</div><p class="small muted">Эти глаголы вернутся в ближайших тренировках.</p>`:''}<div class="row" style="justify-content:center"><button class="btn pri" id="vtR">Ещё тренировка</button><button class="btn" id="vtX">К списку</button></div></div></div>`;
    $('#vtR').addEventListener('click',()=>{VT=null;vVerbs(app);$('#vtGo').click();});$('#vtX').addEventListener('click',()=>{VT=null;vVerbs(app);});return;}
  const v=t.list[t.i];const again=t.i>=t.n0;
  let h=`<div class="row" style="margin-bottom:10px"><button class="btn ghost" id="vtEnd">← К списку</button></div><div class="sess" data-pr="v"><div class="prog"><span>${t.i+1} / ${t.list.length}</span><div class="bar"><i class="m" style="width:${t.i/t.list.length*100}%"></i></div><span>${t.ok} ✓</span></div>
   <div class="fc ${t.phase==='a'?'flipped':''}"><div class="ty"><span>Назови 2-ю и 3-ю формы</span><span class="ty-r">${again?'<span class="tg again">ещё раз</span>':''}${spkBtn(v.v1)}</span></div><div class="fr"><b class="hl">${esc(v.v1)}</b> — ${esc(v.ru)}</div>`;
  if(t.phase==='q'){h+=`<div class="grid2 vin"><label><span class="small muted">V2 · Past simple</span><input class="inp" id="v2" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"></label><label><span class="small muted">V3 · Past participle</span><input class="inp" id="v3" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label></div><div class="act"><button class="btn pri big" id="vchk" data-primary>Проверить <kbd>Enter</kbd></button><button class="btn ghost" id="vskip">Не помню</button></div>`;}
  else{const r=t.cur;const mk=(ok,a,right)=>`<div class="vf ${ok?'ok':'bad'}"><span class="small muted">${right[0]}</span><b>${ok?esc(a):`<del>${esc(a||'—')}</del> → ${esc(right[1])}`}</b></div>`;
    h+=`<div class="res ${r.ok?'ok':'bad'}">${r.ok?IC.ok+'Верно!':IC.x+(r.o2||r.o3?'Одна форма с ошибкой':'Нужно запомнить')}</div><div class="grid2">${mk(r.o2,r.a2,['V2',v.v2])}${mk(r.o3,r.a3,['V3',v.v3])}</div><div class="full"><span><b>${esc(v.v1)}</b> – <b>${esc(v.v2)}</b> – <b>${esc(v.v3)}</b></span>${spkBtn(vbSay(v))}</div>${r.ok?'':'<div class="small muted">Глагол вернётся в конце тренировки.</div>'}<div class="act"><button class="btn pri big" id="vnext" data-primary>Дальше <kbd>Enter</kbd></button></div>`;}
  h+='</div></div>';app.innerHTML=h;
  $('#vtEnd').addEventListener('click',()=>{VT=null;vVerbs(app);});
  if(t.phase==='q'){const a=$('#v2'),b=$('#v3');focusInput(a);
    const sub=skip=>{const a2=skip?'':a.value.trim().toLowerCase().replace(/\s+/g,' '),a3=skip?'':b.value.trim().toLowerCase().replace(/\s+/g,' ');
      if(!skip&&!a2&&!a3){toast('Впиши обе формы или нажми «Не помню»');focusInput(a);return;}
      const okF=(ans,forms)=>{const p=ans.replace(/[.!]+$/,'').split(/\s*(?:\/|,|\bor\b|\s)\s*/).filter(Boolean);return p.length>0&&p.every(x=>forms.includes(x));};
      const o2=okF(a2,verbForms(v.v2).concat(v.acc2||[])),o3=okF(a3,verbForms(v.v3).concat(v.acc3||[])),ok=o2&&o3;
      if(!(v.v1 in t.seen)){t.seen[v.v1]=ok;const s=vbState(v)||[0,0,0,0];s[ok?0:1]++;const tt=today();if(ok){if(s[2]===0||s[3]<=tt){s[2]=Math.min(6,s[2]+1);s[3]=tt+VB_GAP[s[2]];}}else{s[2]=0;s[3]=tt+1;}P.vb[v.v1]=s;touchVerbs();logDay('q');if(ok)t.ok++;else t.miss.push(v);}
      if(!ok)t.list.push(v);
      t.cur={ok,a2,a3,o2,o3};t.phase='a';renderVT(app);if(sayAns())say(vbSay(v));scrollIntoComfort($('[data-primary]'));};
    a.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();b.focus();}});b.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sub();}});$('#vchk').addEventListener('click',()=>sub());$('#vskip').addEventListener('click',()=>sub(true));}
  else{const n=$('#vnext');srFocus(app,'.res');n.addEventListener('click',()=>{t.i++;t.phase='q';renderVT(app);});}
}

