/* a11y: pressed state of chip toggles, lang of English text, section headings */
(()=>{const CY=/[А-Яа-яЁё]/,LA=/[A-Za-z]/,EN=['.fr','.en','.opt>span','.lc .opt','.full>span','.ans','.ls-q-f','.lc-q','.mx-w','.mx-r','.shi>span>div:first-child','.tile','.bt-end'].map(s=>s+':not([lang])').join(',');let q=0;
const sync=()=>{q=0;
  for(const b of document.querySelectorAll('button.chip')){const on=b.classList.contains('on'),p=b.parentElement,v=(on||(p&&p.querySelector(':scope>button.chip.on')))?String(on):null;if(b.getAttribute('aria-pressed')!==v){if(v)b.setAttribute('aria-pressed',v);else b.removeAttribute('aria-pressed');}}
  for(const el of document.querySelectorAll('.rt:not([lang]),.ruh:not([lang])'))el.setAttribute('lang','ru');
  for(const el of document.querySelectorAll(EN)){const t=el.textContent;if(CY.test(t))el.setAttribute('lang','ru');else if(LA.test(t))el.setAttribute('lang','en');}
  for(const k of document.querySelectorAll('.ls-k:not([role])')){k.setAttribute('role','heading');k.setAttribute('aria-level','2');}};
new MutationObserver(()=>{if(!q){q=1;Promise.resolve().then(sync);}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});})();
