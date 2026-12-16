/* phones: when the on-screen keyboard opens, keep the answer field and the button after it visible */
(()=>{const vv=window.visualViewport;if(!vv||!window.matchMedia||!matchMedia('(pointer:coarse)').matches)return;let t=0;
const fit=()=>{const a=document.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName)||/^(checkbox|radio|range|color|file|time|date)$/.test(a.type)||a.closest('#modal'))return;
 const box=a.closest('.fc,.ls-q,.lc,.pre-q,.we,.ls-sec,.panel')||a.parentElement;
 const btn=box&&[...box.querySelectorAll('[data-primary],.btn')].find(b=>!b.disabled&&b.getClientRects().length&&(a.compareDocumentPosition(b)&4));
 const top=vv.offsetTop+8;let bot=vv.offsetTop+vv.height-8;
 const nav=document.getElementById('nav');if(nav){const nr=nav.getBoundingClientRect();if(nr.height&&nr.top>top&&nr.top<bot)bot=nr.top-8;}
 const ar=a.getBoundingClientRect(),room=ar.top-top;if(room<=0)return;
 const want=Math.max(ar.bottom,btn?btn.getBoundingClientRect().bottom:0)-bot;
 if(want>1)window.scrollBy(0,Math.min(want,room));};
const later=ms=>{clearTimeout(t);t=setTimeout(fit,ms);};
vv.addEventListener('resize',()=>later(150));document.addEventListener('focusin',()=>later(400));})();
