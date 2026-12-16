/* ================= example-based gap items (generated from lesson examples) ================= */
function mkCloze(en,ru){
  let s=String(en||'').trim();
  s=s.replace(/\s*\((?:[^()]*[А-Яа-яЁё][^()]*|not\b[^()]*|=[^()]*|AmE[^()]*|BrE[^()]*)\)\s*$/,'').trim();
  if(!s||/\/|…|\.\.\.|___|→|\[|\]|=|[А-Яа-яЁё]/.test(s))return null;
  if(/\(\*\*[^)]*\*\*\)/.test(s))return null;
  const hs=[...s.matchAll(/\*\*(.+?)\*\*/g)];if(!hs.length)return null;
  let m=hs.reduce((a,b)=>b[1].length>a[1].length?b:a);
  let st=m.index,en2=m.index+m[0].length;
  while(st>0&&/[A-Za-z'’]/.test(s[st-1]))st--;
  while(en2<s.length&&/[A-Za-z'’]/.test(s[en2]))en2++;
  const target=s.slice(st,en2).replace(/\*\*/g,'').trim();
  if(!target||target.split(/\s+/).length>5||/[()]/.test(target)||!/[A-Za-z]/.test(target))return null;
  const f=(s.slice(0,st)+'___'+s.slice(en2)).replace(/\*\*(.+?)\*\*/g,(x,t)=>t.trim().toLowerCase()===target.toLowerCase()?t:x).replace(/\s+/g,' ').trim();
  if(plain(f).replace(/___/,'').replace(/[^A-Za-z]/g,'').length<6||plain(f).replace(/___/,'').split(/\s+/).filter(w=>/[A-Za-z]/.test(w)).length<2)return null;
  return{f,a:target,full:plain(s)};
}
function buildExCards(){
  for(const u of U){u.xc=[];u.xb=[];
    u.p.forEach((p,pi)=>(p.e||[]).forEach(([en,ru],ei)=>{const it=mkCloze(en,ru);if(!it)return;
      const id='x'+u.id+'.'+pi+'.'+ei;const sm=u.xc.filter(o=>o.f===it.f);if(sm.some(o=>o.a[0].toLowerCase()===it.a.toLowerCase()||o.ru===plain(ru||''))){sm.forEach(o=>{if(!o.a.some(a=>a.toLowerCase()===it.a.toLowerCase()))o.a.push(it.a);});return;}const c={id,u:u.id,y:'g',gen:1,f:it.f,a:[it.a,...sm.map(o=>o.a[0])],full:it.full,ru:plain(ru||''),x:''};sm.forEach(o=>o.a.push(it.a));CARD[id]=c;u.xc.push(c);}));
    u.p.forEach((p,pi)=>(p.e||[]).forEach(([en,ru],ei)=>{const it=mkBuild(en,ru);if(!it)return;const id='b'+u.id+'.'+pi+'.'+ei;const c={id,u:u.id,y:'b',gen:1,f:'',w:it.w,end:it.end,a:[it.full],full:it.full,ru:it.ru,x:''};CARD[id]=c;u.xb.push(c);}));}
}

