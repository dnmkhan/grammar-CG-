/* ===== irregular verbs by sound pattern ===== */
const VGROUPS=[
 ['aaa','A–A–A: все три формы одинаковые','cut – cut – cut',v=>{const a=verbForms(v.v2),b=verbForms(v.v3);return a.includes(v.v1)&&b.includes(v.v1);}],
 ['aba','A–B–A: третья форма = первая','come – came – come',v=>verbForms(v.v3).includes(v.v1)&&!verbForms(v.v2).includes(v.v1)],
 ['iau','i – a – u: меняется гласная','sing – sang – sung',v=>/i/.test(v.v1)&&/a/.test(v.v2)&&/u/.test(v.v3)&&v.v1.replace('i','')===v.v2.split(' ')[0].replace('a','')],
 ['ought','-ought / -aught: V2 = V3','buy – bought – bought',v=>/(ought|aught)$/.test(v.v2.split(' ')[0])],
 ['own','-ew / -own: blow – blew – blown','know – knew – known',v=>/ew$/.test(v.v2.split(' ')[0])&&/(own|awn)$/.test(v.v3.split(' ')[0])],
 ['en','V3 на -en / -n','write – wrote – written',v=>/(en|n|ne)$/.test(v.v3.split(' ')[0])&&v.v2.split(' ')[0]!==v.v3.split(' ')[0]],
 ['abb','A–B–B: V2 = V3','keep – kept – kept',v=>v.v2.split(' ')[0]===v.v3.split(' ')[0]],
 ['oth','Особые формы','go – went – gone',()=>true]];
const VSPECIAL=new Set(['be','do','go','have']);
function verbGroups(list){const g=VGROUPS.map(([id,t,ex])=>({id,t,ex,items:[]}));for(const v of list){const k=VSPECIAL.has(v.v1)?VGROUPS.length-1:VGROUPS.findIndex(x=>x[3](v));g[k].items.push(v);}return g.filter(x=>x.items.length);}
function verbGroupsHTML(list){return `<p class="small muted" style="margin:0 0 10px">Неправильные глаголы проще учить группами по звучанию: внутри группы формы меняются по одному образцу.</p>${verbGroups(list).map(g=>`<div class="panel vg"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><div><b>${esc(g.t)}</b><div class="small muted">${esc(g.ex)} · ${plural(g.items.length,'глагол','глагола','глаголов')}</div></div><button class="btn" data-vg="${g.id}">Тренировать</button></div><div class="vg-l">${g.items.map(v=>{const s=vbState(v);const cls=s?(s[2]>=3?'good':s[2]===0&&s[1]>0?'bad':''):'';return `<span class="vg-v ${cls}"><span><b>${esc(v.v1)}</b> ${esc(v.v2)} · ${esc(v.v3)}</span>${spkBtn(vbSay(v),'sm')}</span>`;}).join('')}</div></div>`).join('')}`;}
function verbGroupsBind(app,list){$$('[data-vg]',app).forEach(b=>b.addEventListener('click',()=>{const g=verbGroups(list).find(x=>x.id===b.dataset.vg);if(!g)return;const l=shuffle(g.items).slice(0,15);VT={list:l,i:0,ok:0,phase:'q',miss:[],seen:{},n0:l.length};renderVT(app);window.scrollTo(0,0);}));}
