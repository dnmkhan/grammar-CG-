/* ================= the Russian keyboard is on, the answer is English =================
   Every key gives a Russian letter, the learner looks at the task and not at the field, and a right answer used to be graded as wrong.
   Now the field simply writes what is printed on the same key in English («р» → h), and says so once. Only typed letters are changed:
   dictation, paste and fields where Russian is expected stay as they are. */
const KB_RU='йцукенгшщзхъфывапролджэячсмитьбюё',KB_EN="qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const kbMap=ch=>{const l=ch.toLowerCase(),i=KB_RU.indexOf(l);if(i<0)return ch;const e=KB_EN[i];return l!==ch&&/[a-z]/.test(e)?e.toUpperCase():e;};
const kbLat=s=>String(s).replace(/[а-яё]/gi,kbMap);
const kbField=t=>!!(t&&t.matches&&t.matches('.pin:not(#seIn),.ls-q-in,.lc-in,.vin input,[data-en]'));
let kbSaid=0;
document.addEventListener('input',e=>{const t=e.target;if(e.inputType!=='insertText'||e.isComposing||!e.data||e.data.length!==1||!/[а-яё]/i.test(e.data)||!kbField(t))return;
  const k=t.selectionStart;if(!k||t.value[k-1]!==e.data)return;t.setRangeText(kbMap(e.data),k-1,k,'end');
  if(Date.now()-kbSaid>6e5){kbSaid=Date.now();toast('Включена русская раскладка. Пишу английскими буквами по тем же клавишам.',4200);}},true);
/* a whole Russian word (dictation, paste): nothing to grade yet */
function kbRuAnswer(inp,v){if(!inp||!/[а-яё]/i.test(v)||isEmptyIn(v)||/^не (?:знаю|помню)[.!]?$/i.test(v.trim()))return false;toast('Ответ нужен на английском. Исправь и проверь ещё раз.',3600);focusInput(inp);return true;}
/* ================= a mistake in an irregular verb: its three forms at once, and the verb goes to «Глаголы» ================= */
function irrOf(c,r){if(!r||r.ok||r.ov||r.typo||!VERBS.length||c.y==='q')return null;
  const right=c.y==='c'?String(c.o[c.k]||''):plain(r.best||c.a&&c.a[0]||''),W=dgTx(right).split(' '),given=String(r.given||'').trim(),G=dgTx(given).split(' ');
  for(const v of VERBS){if(/^(?:be|have|do)$/.test(v.v1))continue;const F=[...verbForms(v.v2),...verbForms(v.v3)].filter(x=>x!==v.v1),w=W.find(x=>F.includes(x));if(!w||G.includes(w))continue;
    const near=[v.v1,dgS3(v.v1),dgIng(v.v1),...F],reg=x=>dgEdOf(v.v1,x);if(!given||G.some(x=>near.includes(x)||reg(x)))return v;}
  return null;}
function irrHTML(c,r){const v=irrOf(c,r);return v?`<div class="irr"><span lang="en"><b>${esc(v.v1)}</b> – <b>${esc(v.v2)}</b> – <b>${esc(v.v3)}</b></span><span class="irr-r">${esc(v.ru)}</span>${spkBtn(vbSay(v),'sm')}</div>`:'';}
/* once a day and verb: it becomes due in «Глаголы». Only when the FORM itself is not known: «drinked», «have went», «she has took», a bare V3 («I seen»).
   A right form of another tense is a question of tense, the verb is not to blame. */
function irrForm(v,given){const G=dgTx(given).split(' '),A=verbForms(v.v2),B=verbForms(v.v3);return G.some((x,i)=>dgEdOf(v.v1,x)&&!A.includes(x)&&!B.includes(x)||A.includes(x)&&!B.includes(x)&&x!==v.v1&&/^(?:have|has|had|not|never|already|just|ever)$/.test(G[i-1]||'')&&/\b(?:have|has|had)\b/.test(G.slice(0,i).join(' '))||B.includes(x)&&!A.includes(x)&&x!==v.v1&&!/\b(?:have|has|had|am|is|are|was|were|be|been|being|get|got)\b/.test(G.slice(0,i).join(' ')));}
function irrMiss(c,r){const g=String(r&&r.given||'').trim(),v=g&&irrOf(c,r);if(!v||!irrForm(v,dgSent(c,g)))return;const s=vbState(v)||[0,0,0,0],t=today();if(s[2]===0&&s[3]===t+1)return;s[1]++;s[2]=0;s[3]=t+1;P.vb[v.v1]=s;touchVerbs();}
