/* ================= mastery rule: 2 error-free sessions on different days ================= */
const MS_MIN=5;
function sessOf(u){return((P.us[u.id]||{}).sd||[]).filter(x=>x[1]>=MS_MIN);}
function masteryOf(u){
  const S=sessOf(u);let clean=0;for(let i=S.length-1;i>=0&&clean<2;i--){if(S[i][2]===0)clean++;else break;}
  const last=S.length?S[S.length-1]:null;const t=today();
  const todayEntry=((P.us[u.id]||{}).sd||[]).find(x=>x[0]===t)||null;
  return{level:Math.min(2,clean),started:S.length>0||unitStats(u).seen>0,sessions:S.length,last,lastDay:last?last[0]:null,
    cleanToday:!!(last&&last[0]===t&&last[2]===0),todayA:todayEntry?todayEntry[1]:0,todayW:todayEntry?todayEntry[2]:0};
}
function msTrack(uid,g){
  const u=UB[uid];if(!u)return;const before=masteryOf(u).level;
  const us=P.us[uid]||(P.us[uid]={});const sd=us.sd||(us.sd=[]);const t=today();
  let x=sd[sd.length-1];if(!x||x[0]!==t){x=[t,0,0];sd.push(x);while(sd.length>12)sd.shift();}
  x[1]++;if(g===1)x[2]++;
  const after=masteryOf(u).level;
  if(after===2&&before<2)setTimeout(()=>toast(`🎉 ${unitLabel(u)} освоен — два занятия без ошибок в разные дни!`,4200),60);
}
function msLabel(u,m){m=m||masteryOf(u);
  if(m.level===2)return{c:'ms2',s:'✓ Освоено',l:'Освоено: два занятия без ошибок в разные дни'};
  if(m.level===1)return{c:'ms1',s:'Освоение 1/2',l:m.cleanToday?'Сегодня — занятие без ошибок. Ещё одно в другой день, и юнит освоен':'Одно занятие без ошибок есть. Ещё одно без ошибок — и юнит освоен'};
  if(m.started)return{c:'ms0',s:'Не освоено',l:m.todayW?'Сегодня были ошибки — нужно два занятия без ошибок в разные дни':'Нужно два занятия без ошибок в разные дни'};
  return{c:'msn',s:'Не начат',l:'Начни с теории и карточек'};
}
function msInfo(){modal(`<h3 style="margin-top:0">Правило «освоено»</h3><p>Юнит считается освоенным, когда ты <b>дважды, в разные дни, ответил на карточки и вопросы этого юнита без единой ошибки</b> (минимум ${MS_MIN} ответов за день — карточки, повторение или тест).</p><p>Ответить без ошибок в другой день — хороший признак, что правило держится в памяти, а не просто свежо после урока.</p><p class="muted small">Ошибка в новом занятии сбрасывает счётчик — тема ещё не закрепилась. «Трудно» ошибкой не считается.</p><div class="row" style="justify-content:flex-end"><button class="btn pri" id="msOk">Понятно</button></div>`);const b=$('#msOk');if(b)b.addEventListener('click',closeModal);}
function msSessionNote(u){const m=masteryOf(u);
  if(m.todayA<MS_MIN)return `<p class="small muted">Для правила «освоено»: сегодня ${m.todayA} из ${MS_MIN} ответов по юниту.</p>`;
  if(m.level===2)return `<p class="ms-note ok-t">✓ ${esc(unitLabel(u))} освоен.</p>`;
  if(m.todayW)return `<p class="ms-note warn-t">Сегодня были ошибки — занятие не засчитано как «без ошибок». Повтори юнит в другой день.</p>`;
  return `<p class="ms-note ok-t">Занятие без ошибок ✓ — ${m.level} из 2. Вернись к юниту в другой день, чтобы закрепить.</p>`;
}

