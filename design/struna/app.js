{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
/* ---------- worlds: the colour says when ---------- */
const DAY={paper:['#FFFFFF','#0D1233','#0D1233','#2B3FE8'],past:['#2B3FE8','#FFFFFF','#FFFFFF','#FFD02B'],now:['#FFD02B','#0D1233','#0D1233','#2B3FE8'],next:['#1CCBA4','#0D1233','#0D1233','#FFFFFF'],voice:['#FF6A47','#0D1233','#FFFFFF','#0D1233']};
const NIGHT={paper:['#0B0E20','#F1F3FF','#F1F3FF','#FFD02B'],past:['#0B1240','#E9ECFF','#8E9BFF','#FFD02B'],now:['#1D1702','#FFF1B8','#FFD02B','#FFFFFF'],next:['#03231C','#D5FFF3','#2FE3BA','#FFFFFF'],voice:['#2B0D05','#FFE4DB','#FF7C5C','#FFFFFF']};
let night=false,world='now',soundOn=true;
const pal=w=>(night?NIGHT:DAY)[w];
/* ---------- sound: a plucked string (Karplus–Strong) ---------- */
let AC=null;const buf={};
const NOTE=[196,220,261.6,293.7,329.6,392,440,523.3,587.3,659.3,784,880];
function pluck(n,vol=.5,damp=.996){if(!soundOn)return;try{
  AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const f=NOTE[clamp(Math.round(n),0,NOTE.length-1)],k=f+'_'+damp;
  if(!buf[k]){const sr=AC.sampleRate,L=Math.floor(sr*1.6),P=Math.round(sr/f),b=AC.createBuffer(1,L,sr),d=b.getChannelData(0),r=new Float32Array(P);let m=0;
    for(let i=0;i<P;i++)r[i]=(Math.random()*2-1)*.5+Math.sin(i/P*TAU)*.6;
    for(let i=0,p=0;i<L;i++){const q=(p+1)%P,v=r[p];d[i]=v;r[p]=(v*.5+r[q]*.5)*damp;p=q;m=Math.max(m,Math.abs(v));}
    for(let i=0;i<L;i++)d[i]=d[i]/m*Math.min(1,(L-i)/4000);buf[k]=b;}
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf[k];g.gain.value=vol;s.connect(g).connect(AC.destination);s.start();}catch(e){}}
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms);}catch(e){}};
/* ---------- the string: one line that lives through every screen ---------- */
const cv=$('#cv'),cx=cv.getContext('2d'),N=260;
let W=0,H=0,X0=0,CW=0,D=1;
const X=new Float32Array(N),Y=new Float32Array(N),FX=new Float32Array(N),FY=new Float32Array(N),h=new Float32Array(N),v=new Float32Array(N);
let shape=null,morph=1,T=0,grab=null,lineW=7,lineA=1;
const mk=new Map();               // marks on the string: dots, ticks, eyes
function setShape(f,o={}){FX.set(X);FY.set(Y);morph=o.snap||RM?1:0;shape=f;lineA=o.a??1;}
function mark(id,o){if(!o){const m=mk.get(id);if(m)m.kill=1;return;}const m=mk.get(id);if(m){Object.assign(m.t,o);m.kill=0;}else mk.set(id,{t:Object.assign({x:0,y:0,r:0,k:'dot',c:null,l:''},o),x:o.x,y:o.y,r:RM?o.r:0,vy:0});}
const clearMarks=(p='')=>{for(const k of mk.keys())if(k.startsWith(p))mark(k,null);};
/* polyline helpers */
const P=()=>({p:[],to(x,y){this.p.push(x,y);return this;},
  wave(x1,x2,y,A=20,len=34,ph=0,env=1){const n=Math.max(8,Math.ceil(Math.abs(x2-x1)/2.5));for(let i=0;i<=n;i++){const u=i/n,e=env?Math.min(1,u*7,(1-u)*7):1;this.p.push(lerp(x1,x2,u),y+Math.sin((x2-x1)*u/len*TAU-ph)*A*e);}return this;},
  arc(cx,cy,rx,ry,a,b,n=18){for(let i=0;i<=n;i++){const t=lerp(a,b,i/n);this.p.push(cx+Math.cos(t)*rx,cy+Math.sin(t)*ry);}return this;},
  bez(x1,y1,a,b,c,d,x2,y2,n=24){for(let i=0;i<=n;i++){const t=i/n,m=1-t;this.p.push(m*m*m*x1+3*m*m*t*a+3*m*t*t*c+t*t*t*x2,m*m*m*y1+3*m*m*t*b+3*m*t*t*d+t*t*t*y2);}return this;}});
const TX=new Float32Array(N),TY=new Float32Array(N);
function resample(p){const n=p.length/2,L=new Float32Array(n);for(let i=1;i<n;i++)L[i]=L[i-1]+Math.hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1]);
  const S=L[n-1]||1;let j=1;for(let i=0;i<N;i++){const s=S*i/(N-1);while(j<n-1&&L[j]<s)j++;const a=L[j-1],d=L[j]-a||1,u=(s-a)/d;TX[i]=lerp(p[j*2-2],p[j*2],u);TY[i]=lerp(p[j*2-1],p[j*2+1],u);}}
const ease=t=>{t=clamp(t,0,1);const c=1.25;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
function ring(x,y,a=26){if(RM)return;let b=0,bd=1e9;for(let i=0;i<N;i++){const d=(X[i]-x)**2+(Y[i]-y)**2;if(d<bd){bd=d;b=i;}}for(let i=-9;i<=9;i++)if(h[b+i]!==undefined)h[b+i]+=a*(1-Math.abs(i)/10);}
let last=0,run=true;
function frame(ts){if(run)requestAnimationFrame(frame);const dt=Math.min(.034,(ts-last)/1000||.016);last=ts;if(!RM)T+=dt;
  if(shape){const p=shape(T);if(p&&p.p.length>3)resample(p.p);morph=Math.min(1,morph+dt/.95);
    for(let i=0;i<N;i++){const e=morph>=1?1:ease(morph*1.35-.35*i/N);X[i]=lerp(FX[i],TX[i],e);Y[i]=lerp(FY[i],TY[i],e);}}
  /* vibration across the line */
  for(let s=0;s<4;s++){for(let i=1;i<N-1;i++){v[i]+=(h[i-1]-2*h[i]+h[i+1])*.42-h[i]*.0016;}
    for(let i=1;i<N-1;i++){v[i]*=.9935;h[i]+=v[i];if(grab){const d=Math.abs(i-grab.i),w=grab.w;if(d<w){h[i]=grab.o*(1-d/w);v[i]=0;}}}}
  draw(dt);if(tick)tick(T,dt);stepLetters(T,dt);}
function draw(dt){const c=pal(world);cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);cx.lineCap=cx.lineJoin='round';
  if(under)under(cx,c);
  cx.strokeStyle=c[2];cx.lineWidth=lineW;cx.globalAlpha=lineA;cx.beginPath();let px=0,py=0;
  for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1);let nx=-(Y[b]-Y[a]),ny=X[b]-X[a];const l=Math.hypot(nx,ny)||1,k=clamp(h[i],-70,70)/l;const x=X[i]+nx*k,y=Y[i]+ny*k;
    if(!i)cx.moveTo(x,y);else cx.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);px=x;py=y;}
  cx.stroke();cx.globalAlpha=1;
  if(over)over(cx,c);
  for(const [id,m] of mk){const s=RM?1:1-Math.exp(-dt*(m.t.fast?30:13));m.x+=(m.t.x-m.x)*s;m.y+=(m.t.y-m.y)*s;const g=m.kill?0:m.t.r;m.v=(m.v||0)+(g-m.r)*dt*260;m.v*=Math.exp(-dt*17);m.r+=RM?g-m.r:m.v*dt*5;if(m.kill&&m.r<.6){mk.delete(id);continue;}
    const r=Math.max(0,m.r),col=m.t.c||c[2];cx.fillStyle=col;cx.strokeStyle=col;
    if(m.t.k==='dot'){cx.beginPath();cx.arc(m.x,m.y,r,0,TAU);cx.fill();if(m.t.ring){cx.lineWidth=5;cx.strokeStyle=c[0];cx.stroke();}if(m.t.hole){cx.fillStyle=c[0];cx.beginPath();cx.arc(m.x,m.y,r*.46,0,TAU);cx.fill();}}
    else if(m.t.k==='tick'){cx.lineWidth=m.t.w||7;cx.beginPath();cx.moveTo(m.x,m.y-r);cx.lineTo(m.x,m.y+r);cx.stroke();}
    else if(m.t.k==='eye'){cx.beginPath();cx.moveTo(m.x,m.y+r*1.9);cx.quadraticCurveTo(m.x-r*.5,m.y+r*1.1,m.x-r*.86,m.y+r*.5);cx.arc(m.x,m.y,r,Math.PI*.83,Math.PI*.17);cx.quadraticCurveTo(m.x+r*.5,m.y+r*1.1,m.x,m.y+r*1.9);cx.fill();cx.fillStyle=c[0];cx.beginPath();cx.arc(m.x+(m.t.look||0)*r*.28,m.y,r*.42,0,TAU);cx.fill();}
    if(m.t.l){cx.fillStyle=c[1];cx.font='600 14px Geo,system-ui';cx.textAlign='center';cx.fillText(m.t.l,m.x,m.y+(m.t.ly??r+20));}}}
let tick=null,under=null,over=null;
/* ---------- words that behave like their tense ---------- */
let L=[];
function letters(el,mode){if(!el)return;const t=el.textContent;el.setAttribute('aria-label',t);el.innerHTML=t.split(' ').map(w=>`<span class="wd" aria-hidden="true">${[...w].map(c=>`<i>${c}</i>`).join('')}</span>`).join(' ');
  const A=$$('i',el);A.forEach(a=>{a.style.width=a.getBoundingClientRect().width+'px';});L=L.filter(x=>document.contains(x.el)&&x.el!==el);L.push({el,A,mode,t0:T,hit:0});}
function stepLetters(t){for(const w of L){const a=t-w.t0,n=w.A.length;w.A.forEach((c,i)=>{let y=0,x=0,s=1,wg=600;
    if(RM){if(w.mode==='wave')y=Math.sin(i*.75)*5;}
    else if(w.mode==='wave'){const k=Math.min(1,a*1.6);y=Math.sin(i*.62-t*3.4)*8*k;wg=600-40*k+Math.sin(i*.62-t*3.4-.6)*-150*k;}
    else if(w.mode==='drop'){const u=clamp((a-i*.035)/.62,0,1),b=u<.45?1-(u/.45)**2:u<.75?.22*(1-((u-.6)/.15)**2):u<.93?.06*(1-((u-.84)/.09)**2):0;y=-190*b;s=1-(u>.43&&u<.5?.22:0);}
    else if(w.mode==='stamp'){const u=clamp((a-(n-i)*.012)/.36,0,1),e=u**3;x=-150*(1-e);wg=900-Math.min(1,Math.max(0,a-.4)*2)*300;}
    else if(w.mode==='arrive'){const u=clamp((a-i*.03)/.7,0,1);x=130*(1-ease(u));}
    else if(w.mode==='beat'){const u=Math.max(0,1-Math.abs(a-.12-i*.05)/.16);y=-14*u;wg=600+120*u;}
    c.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scaleY(${s})`;if(c._w!==wg){c.style.fontVariationSettings=`"wght" ${wg|0}`;c._w=wg;}});
    if(!w.hit&&(RM||(w.mode==='drop'&&a>.3)||(w.mode==='stamp'&&a>.34)||w.mode==='beat')){w.hit=1;if(w.on)w.on();}}}
/* ---------- colour floods from the finger ---------- */
const root=$('#app');
function paint(w,x=innerWidth/2,y=innerHeight/2,now){const c=pal(w);world=w;const set=()=>{document.documentElement.style.setProperty('--bg',c[0]);document.documentElement.style.setProperty('--fg',c[1]);document.documentElement.style.setProperty('--hot',c[3]);};
  if(now||RM){$('#base').style.background=c[0];set();return;}
  const f=document.createElement('div');f.className='flood';f.style.background=c[0];$('#floods').appendChild(f);const R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+40;
  f.animate([{clipPath:`circle(0px at ${x}px ${y}px)`},{clipPath:`circle(${R}px at ${x}px ${y}px)`}],{duration:620,easing:'cubic-bezier(.5,0,.15,1)',fill:'forwards'}).onfinish=()=>{$('#base').style.background=c[0];f.remove();};setTimeout(set,130);}
/* ---------- screens ---------- */
const DATE=(s=>s[0].toUpperCase()+s.slice(1))(new Intl.DateTimeFormat('ru',{weekday:'long',day:'numeric',month:'long'}).format(new Date()));let scr='home',S={i:0,ok:0,done:false};const ui=$('#ui');
const rect=s=>{const r=(typeof s==='string'?$(s):s).getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom,cx:r.left+r.width/2,cy:r.top+r.height/2};};
function show(html,cls=''){tick=under=over=null;L=[];clearMarks();grab=null;lineW=7;ui.className=cls;ui.innerHTML=html;ui.scrollTop=0;$$('[data-go]',ui).forEach(b=>b.addEventListener('click',e=>go(b.dataset.go,e)));}
const at=e=>e&&e.clientX?[e.clientX,e.clientY]:[innerWidth/2,innerHeight*.7];
function go(s,e){const [x,y]=at(e);$('#sheet').hidden=true;scr=s;pluck({home:4,lab:5,map:7,moves:8,task:2}[s]??4,.35);({home,lab,map:topics,moves,task,done}[s])(x,y);nav();}
const NAV=[['home','Сегодня','M2 12c2-6 4-6 6 0s4 6 6 0h8'],['lab','Времена','M2 12h20M12 5v14'],['map','Темы','M3 5h14a3.500 3.500 0 0 1 0 7H7a3.500 3.500 0 0 0 0 7h14'],['moves','Движения','M3 18c4 0 5-13 9-13s3 9 9 9']];
function nav(){const on=NAV.some(n=>n[0]===scr);$('#nav').hidden=!on;$('#nav').innerHTML=NAV.map(([k,t,d])=>`<button data-k="${k}" ${k===scr?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</button>`).join('');$$('#nav button').forEach(b=>b.addEventListener('click',e=>go(b.dataset.k,e)));}

/* ===== today ===== */
function home(x,y,now){const d=S.done;paint(d?'next':'now',x,y,now);
  show(`<header class="top"><span>${DATE}</span><span class="tools"><button id="snd" aria-label="Звук" aria-pressed="${soundOn}"></button><button id="moon" aria-label="Ночь" aria-pressed="${night}"></button></span></header>
   <main class="home"><h1 lang="en" class="en big">${d?'See you <b id="vb">tomorrow</b>.':'I’ve <b id="vb">been waiting</b> for an hour.'}</h1>
   <p class="lead">${d?'На сегодня всё. Завтра вернутся четыре узелка.':'Жду уже час. Сегодня учимся говорить, как долго это длится.'}</p><div class="gapw" id="wv"></div>
   <button class="go" id="st">${d?'Пройти ещё раз':'Начать, 13 минут'}</button>
   <div class="rows"><div class="rw" id="r1"><b>Блоки речи</b><span>5 мин</span></div><div class="rw" id="r2"><b>Проверка вперемешку</b><span>3 мин</span></div></div></main>`,'s-home');
  tools();letters($('#vb'),d?'arrive':'wave');
  const R=()=>({w:rect('#wv'),b:rect('#st'),a:rect('#r1'),c:rect('#r2')});let r=R();relayout=()=>{r=R();place();};
  const L0=()=>X0+30,yw=()=>r.w.cy,xt=()=>X0+CW*.72;
  setShape(t=>{const q=P(),y=yw(),b=r.b,rr=b.h/2+8,cy=b.cy,l=b.x-8+rr,rg=b.r+8-rr;q.to(-30,y).to(X0+16,y);
    d?q.to(xt(),y):q.wave(X0+20,xt(),y,22,46,t*3.4);
    const R1=34,x1=b.r+8;q.to(xt(),y).to(x1-R1,y).arc(x1-R1,y+R1,R1,R1,-Math.PI/2,0).to(x1,cy);
    q.arc(rg,cy,rr,rr,0,Math.PI/2).to(l,cy+rr).arc(l,cy,rr,rr,Math.PI/2,Math.PI*1.5).to(rg,cy-rr).arc(rg,cy,rr,rr,-Math.PI/2,-.05);
    return q;},{});
  under=(c,k)=>{if(!r.a.h)return;c.strokeStyle=k[2];c.lineWidth=7;const x=L0();c.beginPath();c.moveTo(x,r.b.b+9);c.lineTo(x,r.a.cy);c.stroke();c.setLineDash([.1,15]);c.beginPath();c.moveTo(x,r.a.cy+18);c.lineTo(x,H+10);c.stroke();c.setLineDash([]);};
  const place=()=>{if(d)[0,1,2,3].forEach(i=>mark('q'+i,{x:X0+50+i*(CW*.72-50)/3,y:yw(),r:13}));else mark('tk',{k:'tick',x:xt(),y:yw(),r:30});if(r.a.h)mark('a',{x:L0(),y:r.a.cy,r:13,hole:1});if(r.a.h)mark('b',{x:L0(),y:r.c.cy,r:13,hole:1});};place();
  $('#st').addEventListener('click',e=>{S={i:0,ok:0,done:false};go('task',e);});}
function tools(){const a=$('#snd'),b=$('#moon');const dr=()=>{a.innerHTML=`<svg viewBox="0 0 24 24"><path d="${soundOn?'M2 12c2-7 4-7 6 0s4 7 6 0 4-7 6 0':'M2 12h20'}"/></svg>`;b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${night?'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8':'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z'}"/></svg>`;a.setAttribute('aria-pressed',soundOn);b.setAttribute('aria-pressed',night);};dr();
  a.addEventListener('click',()=>{soundOn=!soundOn;dr();pluck(6);});b.addEventListener('click',e=>{night=!night;paint(world,...at(e));dr();});}

/* ===== a session ===== */
const TASKS=[
 {k:'pick',w:'past',a:'I ',b:' my phone<br>while I <u id="u">was running</u><br>to the bus.',ru:'Я уронил телефон, пока бежал к автобусу.',o:['drop','dropped','was dropping'],r:'dropped',
  good:['Точно в цель','Бежал долго: волна. Телефон упал в один миг: точка.'],bad:{drop:['Это было вчера','drop звучит как «роняю обычно». Телефон уже упал: dropped.'],'was dropping':['Он падал не всю дорогу','was dropping растянул бы падение. Здесь один миг: dropped.'],'?':['Смотри, как это устроено','Бежал долго: волна. Телефон упал в один миг: dropped.']}},
 {k:'draw',w:'past',ru:'Ты позвонил, а я как раз готовил ужин.'},
 {k:'bead',w:'now',ru:'Как давно ты здесь живёшь?',o:['lived','long','you','How','here?','have'],r:['How','long','have','you','lived','here?'],good:['Нанизано ровно','Ты живёшь здесь до сих пор, поэтому have lived, а не did you live.']},
 {k:'say',w:'voice',ru:'Друг решил, что ты на него обиделся. Поправь его.',en:'<b id="vb">What I mean is</b>, I’m just tired today.'}];
function task(x,y){const q=TASKS[S.i];if(!q)return go('done');scr='task';nav();paint(q.k==='say'?'voice':'paper',x,y);({pick,draw:drawT,bead,say}[q.k])(q);}
const bar=()=>`<header class="top ses"><button id="x" aria-label="Закончить"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><span class="knots" role="img" aria-label="Задание ${S.i+1} из ${TASKS.length}">${TASKS.map((_,i)=>`<i class="${i<S.i?'d':i===S.i?'c':''}"></i>`).join('')}</span><span style="width:44px"></span></header>`;
const bindX=()=>$('#x').addEventListener('click',e=>go('home',e));
function verdict(t,e,ok){const f=$('#foot');if(ok)S.ok++;f.innerHTML=`<div role="status" class="vd"><h2>${t[0]}</h2><p>${t[1]}</p></div><button class="go" id="nx">Дальше</button>`;$('#nx').addEventListener('click',ev=>{S.i++;task(...at(ev));});const b=$('#nx');b.focus({preventScroll:true});}
const flat=(id='#zone')=>{let r=rect(id);relayout=()=>{r=rect(id);};return()=>r;};

function pick(q){show(`${bar()}<main class="mid"><p class="en sen" lang="en">${q.a}<span class="slot" id="sl"><span>&nbsp;</span></span>${q.b}</p><p class="lead" id="ru">${q.ru}</p><div class="zone" id="zone"></div></main><footer id="foot"><div class="opts">${q.o.map(o=>`<button class="en" lang="en" data-o="${o}">${o}</button>`).join('')}</div><button class="txt" data-o="?">Не знаю</button></footer>`,'s-task');bindX();
  const z=flat();setShape(()=>P().to(-30,z().cy).to(W+30,z().cy));
  $$('[data-o]').forEach(b=>b.addEventListener('click',e=>{const v=b.dataset.o,ok=v===q.r,[x,y]=at(e),sl=$('#sl');$$('[data-o]').forEach(n=>n.disabled=true);
    const fin=()=>{paint(q.w,x,y);sl.innerHTML=`<b id="vb">${q.r}</b>`;sl.classList.add('on');letters($('#vb'),'drop');letters($('#u'),'wave');const w=L.find(l=>l.el.id==='vb');
      const c=()=>X0+CW*.5;setShape(t=>P().to(-30,z().cy).to(X0+44,z().cy).wave(X0+44,X0+CW-60,z().cy,24,50,t*3.4).to(W+30,z().cy));
      w.on=()=>{mark('d',{x:c(),y:z().cy,r:17,ring:1,c:pal(q.w)[3]});if(!RM)mk.get('d').y=z().cy-200;ring(c(),z().cy,34);pluck(ok?7:3,.6);if(ok)setTimeout(()=>pluck(9,.4),110);buzz(14);};
      verdict(ok?q.good:q.bad[v],e,ok);$('#ru').style.visibility='hidden';};
    if(v==='?'||RM)return fin();
    const a=b.getBoundingClientRect(),g=sl.getBoundingClientRect(),n=b.cloneNode(true);n.className='en fly';n.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;document.body.appendChild(n);b.style.visibility='hidden';pluck(5,.3);
    n.animate([{transform:'none'},{transform:`translate(${g.left-a.left}px,${g.top-a.top-8}px)`}],{duration:300,easing:'cubic-bezier(.3,0,.1,1)'}).onfinish=()=>{n.remove();if(!ok){sl.innerHTML=`<s>${v}</s>`;ring(innerWidth/2,z().cy,-30);pluck(0,.5,.96);setTimeout(fin,430);}else fin();};}));}

/* draw the action with a finger: a tap is a point, a pull is a wave; the verb changes under the finger */
function drawT(q){show(`${bar()}<main class="mid"><p class="en sen" lang="en">When you called,<br>I <span class="slot live" id="sl"><b id="vb">…</b></span><br>dinner.</p><p class="lead">${q.ru}</p><div class="zone tall" id="zone" role="application" aria-label="Проведи пальцем по струне"></div></main><footer id="foot"><div class="vd"><h2>Покажи рукой</h2><p>Коснись струны, если это случилось в один миг. Потяни, если длилось.</p></div><button class="txt" id="hp">Показать за меня</button></footer>`,'s-task');bindX();
  const z=flat(),M=()=>X0+CW*.56;let a=null,b=null,kind='',done=false;
  const tk=()=>mark('call',{k:'tick',x:M(),y:z().cy,r:34,l:'ты позвонил',ly:58});tk();const rl=relayout;relayout=()=>{rl();tk();};
  setShape(t=>{const y=z().cy,p=P().to(-30,y);if(a!=null){const l=Math.min(a,b),r=Math.max(a,b);if(r-l>26)p.to(l,y).wave(l,r,y,Math.min(26,(r-l)*.3),44,t*3.4);}return p.to(W+30,y);});
  const form=()=>{if(a==null)return'…';const l=Math.min(a,b),r=Math.max(a,b),m=M();if(r-l<=26)return (l+r)/2<m-14?'had cooked':'cooked';if(l<m-6&&r>m+6)return'was cooking';if(r<=m+6)return'had been cooking';return'cooked';};
  const upd=()=>{const f=form();if(a!=null){const dot=Math.abs(b-a)<=26;mark('e',dot?{x:(a+b)/2,y:z().cy,r:16,fast:1,c:pal('paper')[3]}:null);}
    if(f!==kind){kind=f;const n=$('#vb');n.textContent=f;$('#sl').classList.toggle('on',f!=='…');if(f!=='…'){letters(n,f==='was cooking'||f==='had been cooking'?'wave':'beat');pluck({cooked:4,'had cooked':2,'was cooking':7,'had been cooking':5}[f],.4);buzz(8);}}};
  const el=$('#zone'),px=e=>clamp(e.clientX,X0+14,X0+CW-14);
  el.addEventListener('pointerdown',e=>{if(done)return;try{el.setPointerCapture(e.pointerId);}catch(_){}a=b=px(e);const v=$('#foot .vd');v.innerHTML='<h2>Слушай глагол</h2><p>Тяни дальше или отпусти. Форма меняется под пальцем.</p>';upd();e.preventDefault();});
  el.addEventListener('pointermove',e=>{if(a==null||done||!(e.buttons||e.pressure))return;b=px(e);upd();});
  const end=e=>{if(a==null||done)return;finish(e);};el.addEventListener('pointerup',end);
  const finish=(e,demo)=>{const f=form(),ok=f==='was cooking';
    if(ok){done=true;paint(q.w,M(),z().cy);ring(M(),z().cy,36);pluck(7,.6);setTimeout(()=>pluck(9,.4),120);letters($('#vb'),'wave');verdict(demo?['Вот так','Готовка началась до звонка и шла дальше. Волна накрывает черту: was cooking.']:['Ты это нарисовал','Волна накрыла звонок: готовка уже шла и продолжалась. Это was cooking.'],e,!demo);return;}
    ring((a+b)/2,z().cy,-24);pluck(0,.5,.965);
    const m={cooked:['Вышло «потом»','Ты нарисовал: позвонил, и после этого я приготовил. Начни раньше звонка и тяни дальше.'],'had cooked':['Вышло «уже готово»','Точка до звонка значит had cooked: ужин уже был готов. А он ещё готовился.'],'had been cooking':['Почти','Волна закончилась до звонка. А готовка шла и в этот момент, протяни через черту.']}[f];
    $('#foot .vd').innerHTML=`<h2>${m[0]}</h2><p>${m[1]}</p>`;};
  $('#hp').addEventListener('click',e=>{a=b=X0+60;upd();const t0=performance.now(),go=n=>{const u=RM?1:clamp((n-t0)/900,0,1);b=lerp(X0+60,X0+CW-70,ease(u));upd();if(u<1)requestAnimationFrame(go);else finish(e,true);};requestAnimationFrame(go);});}

/* thread the words on the string */
function bead(q){show(`${bar()}<main class="mid"><h2 class="ask">${q.ru}</h2><div class="zone deep" id="zone"></div></main><footer id="foot"><p class="hint">Нанизывай слова по порядку</p><div class="words">${q.o.map((o,i)=>`<button class="en" lang="en" data-i="${i}">${o}</button>`).join('')}</div><button class="txt" id="hp">Не знаю</button></footer>`,'s-task');bindX();
  const z=flat();let on=[],sag=0,ts=0,end=false,z1=1;
  setShape(()=>{const r=z(),p=P().to(-30,r.y+20);for(let i=0;i<=40;i++){const u=i/40;p.to(lerp(X0,X0+CW,u),r.y+20+4*u*(1-u)*sag);}return p.to(W+30,r.y+20);});
  tick=(t,dt)=>{sag+=(ts-sag)*(1-Math.exp(-dt*7));if(!on.length)return;const r=z(),g=8,t1=on.reduce((s,b)=>s+b.w,0)+g*(on.length-1);z1+=(Math.min(1,(CW-30)/t1)-z1)*(1-Math.exp(-dt*12));const tw=t1*z1;let x=X0+CW/2-tw/2;for(const b of on){const c=x+b.w*z1/2;x+=(b.w+g)*z1;const u=clamp((c-X0)/CW,0,1),y=r.y+20+4*u*(1-u)*sag+Math.sin(t*2.2+b.k)*(RM?0:1.6);let hi=0,bd=1e9;for(let i=0;i<N;i+=2){const d=Math.abs(X[i]-c);if(d<bd){bd=d;hi=i;}}
      b.x+=(c-b.x)*(1-Math.exp(-dt*14));b.y+=(y+h[hi]*.8-b.y)*(1-Math.exp(-dt*14));b.el.style.transform=`translate(${b.x-b.w/2}px,${b.y-22}px) rotate(${(4*(1-2*u)*sag/CW*38).toFixed(1)}deg) scale(${z1.toFixed(3)})`;}};
  const add=b=>{const r=b.getBoundingClientRect(),n=document.createElement('span');n.className='en bead';n.lang='en';n.textContent=b.textContent;$('#ui').appendChild(n);const w=n.offsetWidth;on.push({el:n,b,w,x:r.left+r.width/2,y:r.top+r.height/2,k:on.length,t:b.textContent});b.disabled=true;ts=22+on.length*10;pluck(on.length+2,.5);buzz(8);setTimeout(()=>ring(X0+CW/2,z().y+40,14),140);
    n.addEventListener('click',()=>{if(end)return;const i=on.findIndex(o=>o.el===n);on.splice(i).forEach(o=>{o.el.remove();o.b.disabled=false;});ts=on.length?24+on.length*11:0;pluck(1,.3);});
    if(on.length===q.r.length)setTimeout(check,380);};
  const check=e=>{if(end)return;const bad=on.findIndex((o,i)=>o.t!==q.r[i]);if(bad<0){end=true;paint(q.w,X0+CW/2,z().y+60);[3,5,7,9].forEach((n,i)=>setTimeout(()=>{pluck(n,.45);ring(X0+CW*(.2+.2*i),z().y+50,20);},i*95));verdict(q.good,e,true);return;}
    pluck(0,.5,.96);ring(X0+CW/2,z().y+60,-40);$('.hint').textContent=bad?`«${on.slice(0,bad).map(o=>o.t).join(' ')}» держится. Дальше порядок другой`:'В вопросе первым идёт вопросительное слово';setTimeout(()=>{on.splice(bad).forEach(o=>{o.el.remove();o.b.disabled=false;});ts=on.length?24+on.length*11:0;},520);};
  $$('.words button').forEach(b=>b.addEventListener('click',()=>add(b)));
  $('#hp').addEventListener('click',()=>{on.splice(0).forEach(o=>{o.el.remove();o.b.disabled=false;});q.r.forEach((w,i)=>setTimeout(()=>add($$('.words button').find(b=>b.textContent===w&&!b.disabled)),i*140));});}

/* three seconds: the string burns like a fuse, then becomes the voice */
function say(q){show(`${bar()}<main class="mid"><h2 class="ask" id="as">${q.ru}</h2><p class="en sen" id="en" lang="en" hidden>${q.en}</p><div class="zone tall" id="zone"></div></main><footer id="foot"><button class="go round" id="sp">Говорю</button><p class="hint">Струна сгорит за 3 секунды. Успей начать</p></footer>`,'s-task');bindX();
  const z=flat();let t0=T+1.1,left=1,st=0,s0=0;const A=[.1,.35,.8,1,.5,.2,.7,.95,.6,.3,.15,.5,.9,.7,.4,.85,.5,.2,.1,.05];
  setShape(t=>{const y=z().cy;if(!st){left=RM?1:1-clamp((t-t0)/3,0,1);const e=lerp(-20,X0+CW+20,left);mark('f',{x:e,y,r:left>0?10+Math.sin(t*30)*3:0,fast:1,c:'#FFFFFF'});return P().to(-30,y).to(Math.max(-29,e),y);}
    const u=t-s0,p=P().to(-30,y);for(let i=0;i<=230;i++){const k=i/230,x=lerp(X0,X0+CW,k),a=A[Math.min(19,Math.floor(((k*20-u*9)%20+20)%20))],e=Math.min(1,k*6,(1-k)*6)*(st===2?.28:1);p.to(x,y+Math.sin(x*.42)*a*54*e);}return p.to(W+30,y);});
  $('#sp').addEventListener('click',e=>{if(st)return;const ms=Math.max(0,T-t0);st=1;s0=T;mark('f',null);FX.set(X);FY.set(Y);morph=0;pluck(6,.5);$('#foot').innerHTML='<p class="hint">Слушаю…</p>';
    setTimeout(()=>{$('#as').hidden=true;$('#en').hidden=false;letters($('#vb'),'beat');const w=L[L.length-1];w.on=()=>pluck(8,.4);},RM?0:500);
    setTimeout(()=>{st=2;const sec=(Math.round(ms*10)/10).toFixed(1).replace('.',',');verdict([ms<3?'Сразу, без паузы':'Вспомнил, но с паузой',ms<.1?'Фраза выскочила раньше, чем сгорела струна. Голос в прототипе имитируется.':`Начал через ${sec} с. Голос в прототипе имитируется.`],e,ms<3);},RM?300:2300);});}

/* the session is over: the string becomes memory */
function done(x,y){paint('past',x,y);S.done=true;show(`<main class="mid fin"><h1>${S.ok===4?'Четыре узелка на память':`${S.ok} из 4 с первого раза`}</h1><p class="lead">Без повторения линия падает: так мы забываем. Каждый узелок поднимает её, и падает она медленнее. Я напомню сам.</p><div class="zone mem" id="zone"></div></main><footer id="foot"><button class="go" id="nx">На сегодня всё</button></footer>`,'s-task');
  const z=flat(),K=[0,.2,.47,.86],days=['сегодня','завтра','4 дня','2 недели'];
  const f=u=>{let i=0;while(i<3&&u>=K[i+1])i++;return Math.exp(-(u-K[i])*[7.5,3.6,1.5,.8][i]);};
  const yy=u=>z().y+40+(1-f(u))*(z().h-70);setShape(()=>{const p=P().to(-30,z().b-30).to(X0+46,z().b-30);for(let i=0;i<=200;i++)p.to(X0+46+(CW-82)*i/200,yy(i/200));return p.to(W+30,yy(1));});
  K.forEach((k,i)=>setTimeout(()=>{if(scr!=='done')return;mark('k'+i,{x:X0+46+(CW-82)*k,y:z().y+40,r:13,c:pal('past')[3],l:days[i],ly:-24});ring(X0+46+(CW-82)*k,z().y+40,20);pluck([4,6,7,9][i],.5);},RM?0:700+i*330));$('#nx').addEventListener('click',e=>go('home',e));}

/* ===== the twelve tenses in two movements: where the action is, where you look from (Reichenbach) ===== */
const TN=[[['I worked late.','worked','Закончилось. Смотрю на тот же момент.'],['I was working when you came.','was working','Ты вошёл, а дело уже шло.'],['I had worked there before.','had worked','До того момента в прошлом.'],['I had been working for hours.','had been working','Тянулось до того момента.']],
 [['I work every day.','work','Так бывает снова и снова.'],['I’m working right now.','working','Идёт прямо сейчас.'],['I’ve worked here before.','worked','Было раньше, а важно сейчас.'],['I’ve been working since nine.','been working','Началось в девять и дошло до сейчас.']],
 [['I’ll work tomorrow.','work','Случится, одним куском.'],['I’ll be working at nine.','be working','В девять будет в разгаре.'],['I’ll have worked enough by six.','have worked','К шести уже будет позади.'],['I’ll have been working for a year.','have been working','К тому дню будет тянуться год.']]];
const NM=['Past','Present','Future'],KD=['simple','continuous','perfect','perfect continuous'];
function lab(x,y){let t=1,k=3;paint('now',x,y);
  show(`<main class="lab"><h1 id="nm" lang="en"></h1><p class="en big" id="en" lang="en"></p><p class="lead" id="ru"></p><div class="zone lab" id="zone" role="application" aria-label="Перетащи действие или взгляд"></div><p class="hint">Тяни булавку: откуда смотришь. Тяни волну: что происходит.</p><div class="seg" id="tt" role="group" aria-label="Откуда смотрю">${['Прошлое','Сейчас','Будущее'].map((n,i)=>`<button data-t="${i}">${n}</button>`).join('')}</div><div class="seg" id="kk" role="group" aria-label="Какое действие">${['M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0','M1 12c2-9 4.500-9 7 0s5 9 7.500 0 5-9 7.500 0','M4 12h14M19 5v14','M1 12c2-9 4-9 6 0s4 9 6 0 2-6 5-3M20 5v14'].map((d,i)=>`<button data-k="${i}" aria-label="${['Факт','Процесс','Результат','Длится'][i]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${['Факт','Процесс','Результат','Длится'][i]}</span></button>`).join('')}</div></main>`,'s-lab');
  const z=flat(),sx=u=>X0+18+(CW-36)*u;let R=.5,a=.16,b=.5,cur='',hold=null,tg=null;
  const canon=(t,k)=>{const r=[.24,.5,.8][t];return[r,...[[r,r],[r-.15,r+.15],[r-.19,r-.19],[r-.22,r]][k]];};
  const read=()=>{const tt=R<.4?0:R>.6?2:1,pt=b-a<.06,c=(a+b)/2;let kk;if(pt)kk=c<R-.055?2:0;else if(a<R-.02&&b>R+.035)kk=1;else if(Math.abs(b-R)<=.04)kk=3;else if(b<R)kk=2;else kk=1;return[tt,kk];};
  const set=(force)=>{const id=t+'_'+k;if(id===cur&&!force)return;cur=id;const d=TN[t][k];$('#nm').textContent=NM[t]+' '+KD[k];$('#en').innerHTML=d[0].replace(d[1],`<b id="vb">${d[1]}</b>`);$('#ru').textContent=d[2];const w=['past','now','next'][t];if(world!==w)paint(w,sx(R),z().cy);
    letters($('#vb'),['beat','wave','stamp','wave'][k]);const l=L[L.length-1];l.on=()=>ring(sx(R),z().cy+10,k===2?30:14);pluck(t*3+k+1,.42);buzz(7);$$('#tt button').forEach((e,i)=>e.setAttribute('aria-pressed',i===t));$$('#kk button').forEach((e,i)=>e.setAttribute('aria-pressed',i===k));};
  const y0=()=>z().y+z().h*.6;
  setShape(tm=>{const y=y0(),p=P().to(-30,y);if(b-a>=.06)p.to(sx(a),y).wave(sx(a),sx(b),y,24,46,tm*3.4);return p.to(W+30,y);});
  tick=(tm,dt)=>{if(tg){const s=RM?1:1-Math.exp(-dt*11);R+=(tg[0]-R)*s;a+=(tg[1]-a)*s;b+=(tg[2]-b)*s;if(Math.abs(tg[0]-R)+Math.abs(tg[1]-a)+Math.abs(tg[2]-b)<.002){[R,a,b]=tg;tg=null;}}
    const y=y0(),hot=pal(world)[3],pt=b-a<.06;mark('s',{k:'tick',x:sx(.5),y,r:20,w:4,l:'сейчас',ly:44,fast:1});mark('eye',{k:'eye',x:sx(R),y:y-62,r:19,c:hot,fast:1,look:a+b>2*R+.02?1:a+b<2*R-.02?-1:0});
    const hab=pt&&t===1&&k===0&&!hold;for(let i=0;i<5;i++)mark('h'+i,hab?{x:sx(.1+i*.2),y,r:i===2?16:11,c:i===2?hot:null,fast:1}:null);
    mark('e',pt&&!hab?{x:sx((a+b)/2),y,r:17,c:hot,fast:1}:null);mark('e1',!pt?{x:sx(a),y,r:9,c:hot,fast:1}:null);mark('e2',!pt?{x:sx(b),y,r:k===3?15:12,c:hot,fast:1}:null);};
  const el=$('#zone'),U=e=>clamp((e.clientX-X0-18)/(CW-36),.02,.98);
  el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId);}catch(_){}const u=U(e),y=e.clientY;tg=null;if(y<y0()-34&&Math.abs(e.clientX-sx(R))<70)hold={w:'R'};else if(b-a>=.06&&Math.abs(u-b)<.09)hold={w:'b'};else if(b-a>=.06&&Math.abs(u-a)<.09)hold={w:'a'};else if(u>a-.08&&u<b+.08)hold={w:'m',d:u-a};else hold={w:'n'},a=b=u;e.preventDefault();});
  el.addEventListener('pointermove',e=>{if(!hold)return;const u=U(e);if(hold.w==='R')R=u;else if(hold.w==='b')b=Math.max(a,u);else if(hold.w==='a')a=Math.min(b,u);else if(hold.w==='m'){const l=b-a;a=clamp(u-hold.d,.02,.98-l);b=a+l;}else{if(u>a)b=u;else a=u;}[t,k]=read();set();});
  const up=()=>{if(!hold)return;hold=null;[t,k]=read();tg=canon(t,k);set();ring(sx(R),y0(),18);};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  const to=()=>{tg=canon(t,k);set();};$$('#tt button').forEach((e,i)=>e.addEventListener('click',()=>{t=i;to();}));$$('#kk button').forEach((e,i)=>e.addEventListener('click',()=>{k=i;to();}));set(1);}

/* ===== 145 topics on one thread ===== */
function topics(x,y){paint('paper',x,y);const G=[];UN.forEach(u=>{let g=G[G.length-1];if(!g||g.s!==u.s)G.push(g={s:u.s,u:[]});g.u.push(u);});
  show(`<main class="map"><h1>145 тем на одной нити</h1><p class="lead">Восемь уже держатся, девятая звучит сейчас. Нажми на любую.</p><div id="rib"></div></main>`,'s-map');
  const PER=5,RH=78;let html='',hy=0,n=0;const B=[],way=[];
  const build=()=>{B.length=0;way.length=0;hy=0;html='';let dir=1;const pad=42,w=CW-pad*2;
    for(const g of G){html+=`<h2 style="top:${hy}px;${dir>0?'left:24px':'right:24px;text-align:right'}">${g.s}</h2>`;hy+=74;
      for(let i=0;i<g.u.length;i+=PER){const row=g.u.slice(i,i+PER);row.forEach((u,j)=>{const q=j/(PER-1),bx=pad+w*(dir>0?q:1-q);B.push({u,x:bx,y:hy});});way.push({y:hy,dir});hy+=RH;dir=-dir;}hy+=16;}
    $('#rib').style.height=hy+'px';$('#rib').innerHTML=html+B.map((b,i)=>`<button style="left:${b.x-24}px;top:${b.y-24}px" data-n="${i}" aria-label="Тема ${b.u.n}: ${b.u.t}"></button>`).join('');$$('#rib button').forEach(e=>e.addEventListener('click',ev=>open(+e.dataset.n,ev)));};
  build();relayout=build;let sel=-1;
  const off=()=>$('#rib').getBoundingClientRect().top;
  setShape(()=>{const o=off(),p=P(),l=X0+42,r=X0+CW-42,rr=24;let st=false;const push=(a,b)=>p.to(a,clamp(b,-400,H+400));
    way.forEach((w,i)=>{const y=o+w.y,nx=way[i+1],ny=nx?o+nx.y:y+200;if(ny<-120||y>H+200)return;if(!st){st=true;if(i===0)push(-30,y);}const a=w.dir>0?l:r,b=w.dir>0?r:l;push(a,y);push(b,y);if(nx){const s=w.dir>0?1:-1,e=b+s*8;const cn=(yy,a0,a1)=>{for(let i=0;i<=10;i++){const a=lerp(a0,a1,i/10);push(e+s*Math.cos(a)*rr,yy+Math.sin(a)*rr);}};cn(y+rr,-Math.PI/2,0);cn(ny-rr,0,Math.PI/2);push(b,ny);}});
    return p;},{});lineW=6;
  over=(c,k)=>{const o=off();c.textAlign='center';c.textBaseline='middle';B.forEach((b,i)=>{const y=o+b.y;if(y<-40||y>H+40)return;const X1=X0+b.x,m=b.u.n;const dn=m<=8,cur=m===9,r=(cur?24+Math.sin(T*3)*(RM?0:2):18)+(sel===i?5:0);c.beginPath();c.arc(X1,y,r,0,TAU);c.fillStyle=dn?'#2B3FE8':cur?'#FFD02B':k[0];c.fill();if(!dn&&!cur){c.lineWidth=4;c.strokeStyle=k[2];c.stroke();}c.fillStyle=dn?'#fff':cur?'#0D1233':k[1];c.font=`700 ${cur?17:14}px Geo,system-ui`;c.fillText(m,X1,y+1);});c.textBaseline='alphabetic';};
  const open=(i,e)=>{const u=B[i].u,s=$('#sheet');sel=i;pluck(i%12,.5);buzz(8);s.hidden=false;s.className=u.n<=8?'p':u.n===9?'n':'f';s.innerHTML=`<button id="cl" aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><p class="lead">Тема ${u.n}, ${u.l}. ${u.n<=8?'Освоено':u.n===9?'Учим сейчас':'Впереди'}</p><h2>${u.r}</h2><p class="en" lang="en">${u.e}</p><button class="go" id="op">${u.n<=8?'Проверить себя':'Открыть тему'}</button>`;if(!RM)s.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,1.1,.3,1)'});
    $('#cl').addEventListener('click',()=>{s.hidden=true;sel=-1;});$('#op').addEventListener('click',ev=>{S={i:0,ok:0,done:false};go('task',ev);});};}

/* ===== every rule has its own movement ===== */
const MV=[['must, might','Модальные','Натянута: обязан. Провисла: может быть.',(t,w,h)=>{const s=(Math.sin(t*1.5)+1)/2;return[[0,w,u=>h/2+4*u*(1-u)*s*s*26+(s<.15?Math.sin(u*Math.PI)*Math.sin(t*50)*2.500:0)]];},s=>s],
 ['if I knew','Условия','Линия раздваивается: так есть, а так могло бы быть.',(t,w,h)=>{const s=(Math.sin(t*1.4)+1)/2;return[[0,w,u=>h/2-(u>.4?((u-.4)/.6)**1.300*h*.3*s:0)],[w*.4,w,u=>h/2+u**1.300*h*.3*s]];}],
 ['a cat, the cat','Артикли','Один из многих. Или вот этот.',(t,w,h)=>[[0,w,()=>h/2]],(c,t,w,h,k)=>{const f=Math.floor(t/1.400)%2;for(let i=0;i<6;i++){const on=f?i===3:false;c.beginPath();c.arc(w*(.1+i*.16),h/2-(!f&&Math.floor(t*4)%6===i?10:0),on?14:8,0,TAU);c.fillStyle=on?'#FFD02B':k;c.fill();}}],
 ['was built','Пассив','Действие разворачивается к предмету.',(t,w,h)=>[[w*.1,w*.9,()=>h/2]],(c,t,w,h,k)=>{const p=Math.sin(t*1.600),x=w/2+p*w*.36,d=Math.cos(t*1.600)>0?1:-1;c.strokeStyle=k;c.lineWidth=6;c.beginPath();c.moveTo(x-d*13,h/2-13);c.lineTo(x,h/2);c.lineTo(x-d*13,h/2+13);c.stroke();}],
 ['the man who…','Который','Петля: отходим, уточняем, возвращаемся.',(t,w,h)=>{const r=h*.26*(.75+.25*Math.sin(t*1.800));return{raw:(()=>{const p=[];p.push(0,h*.72);for(let i=0;i<=40;i++){const a=Math.PI/2-i/40*TAU;p.push(w/2+Math.cos(a)*r*(1+.15*Math.sin(t)),h*.72-r+Math.sin(a)*r);}p.push(w,h*.72);return p;})()};}],
 ['bigger than','Сравнение','Одна струна длиннее другой. Это слышно.',(t,w,h)=>{const s=(Math.sin(t*1.500)+1)/2;return[[0,w*.45,()=>h*.36],[0,w*lerp(.45,.95,s),()=>h*.66]];}],
 ['in, on, under','Предлоги','Бусина меняет место, и меняется слово.',(t,w,h)=>[[w*.25,w*.75,()=>h*.6]],(c,t,w,h,k)=>{const q=[-20,0,20],i=Math.floor(t/1.100)%3,n=(i+1)%3,u=clamp((t/1.100%1-.7)/.3,0,1);c.beginPath();c.arc(w/2,h*.6+lerp(q[i],q[n],u*u*(3-2*u)),13,0,TAU);c.fillStyle='#FFD02B';c.fill();c.lineWidth=5;c.strokeStyle=k;c.stroke();}],
 ['do you…?','Вопросы','Порядок меняется: первый становится вторым.',(t,w,h)=>[[0,w,()=>h/2]],(c,t,w,h,k)=>{const s=.5-.5*Math.cos(Math.min(1,(t%2.600)/1.100)*Math.PI),f=Math.floor(t/2.600)%2,u=f?1-s:s;for(const [q,col,d] of [[u,'#FFD02B',1],[1-u,k,-1]]){c.beginPath();c.arc(w*(.3+.4*q),h/2-d*Math.sin(q*Math.PI)*24,14,0,TAU);c.fillStyle=col;c.fill();}}]];
function moves(x,y){paint('next',x,y);show(`<main class="mv"><h1>Каждое правило движется по-своему</h1><p class="lead">Не нужно читать термин. Посмотри, что делает струна.</p><div class="grid">${MV.map((m,i)=>`<button data-i="${i}"><canvas></canvas><span class="en" lang="en">${m[0]}</span><b>${m[1]}</b><span class="w">${m[2]}</span></button>`).join('')}</div></main>`,'s-mv');
  setShape(()=>P().to(-30,-30).to(W+30,-30));const C=$$('.grid canvas');const size=()=>C.forEach(c=>{c.width=c.clientWidth*D;c.height=c.clientHeight*D;});size();relayout=size;
  const off=MV.map((_,i)=>i*.7);$$('.grid button').forEach((b,i)=>b.addEventListener('click',()=>{off[i]+=.6;pluck(i+3,.5);buzz(8);if(!RM)b.animate([{transform:'scale(.95)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,2,.4,1)'});}));
  tick=t=>{const k=pal(world)[2];C.forEach((c,i)=>{const r=c.getBoundingClientRect();if(r.bottom<0||r.top>H)return;const g=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,m=MV[i],tt=(RM?1:t)+off[i];g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,w,h);g.lineCap=g.lineJoin='round';g.strokeStyle=k;g.lineWidth=6;const s=m[3](tt,w,h);
    const ln=p=>{g.beginPath();for(let j=0;j<p.length;j+=2)j?g.lineTo(p[j],p[j+1]):g.moveTo(p[j],p[j+1]);g.stroke();};if(s.raw)ln(s.raw);else s.forEach(([a,b,f])=>{const p=[];for(let j=0;j<=40;j++)p.push(clamp(lerp(a,b,j/40),4,w-4),f(j/40));ln(p);});if(m[4]&&m[4].length>1)m[4](g,tt,w,h,k);});};}

/* ---------- pluck the string anywhere ---------- */
addEventListener('pointerdown',e=>{if(scr==='lab'||scr==='map'||scr==='moves'||e.target.closest('.zone.tall,button'))return;let b=0,bd=1e9;for(let i=4;i<N-4;i++){const d=(X[i]-e.clientX)**2+(Y[i]-e.clientY)**2;if(d<bd){bd=d;b=i;}}if(bd>1600)return;grab={i:b,w:46,o:0,x:e.clientX,y:e.clientY};},{passive:true});
addEventListener('pointermove',e=>{if(!grab)return;const i=grab.i,nx=-(Y[i+1]-Y[i-1]),ny=X[i+1]-X[i-1],l=Math.hypot(nx,ny)||1;grab.o=clamp(((e.clientX-grab.x)*nx+(e.clientY-grab.y)*ny)/l,-64,64);},{passive:true});
const rel=()=>{if(!grab)return;const o=Math.abs(grab.o);if(o<3)ring(grab.x,grab.y,18);pluck(clamp(grab.i/N*11,0,11),.25+Math.min(.4,o/120));buzz(6);grab=null;};addEventListener('pointerup',rel);addEventListener('pointercancel',rel);
let relayout=()=>{};
function size(){W=innerWidth;H=innerHeight;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;const r=ui.getBoundingClientRect();X0=r.left;CW=ui.clientWidth;}
addEventListener('resize',()=>{size();relayout();});document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run){last=performance.now();requestAnimationFrame(frame);}});
const start=()=>{size();for(let i=0;i<N;i++){X[i]=W*i/N;Y[i]=H*.5;}const a=(location.hash||'').slice(1);scr=['lab','map','moves'].includes(a)?a:'home';({home,lab,map:topics,moves}[scr])(W/2,H/2,true);nav();requestAnimationFrame(t=>{last=t;frame(t);});};
window.__s={go,S:()=>S,state:()=>({scr,world,i:S.i,ok:S.ok})};
(document.fonts?Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]):Promise.resolve()).then(start);
}
