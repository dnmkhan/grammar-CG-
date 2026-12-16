/* reduced motion: no smooth scrolling from JS */
(()=>{if(!window.matchMedia||!matchMedia('(prefers-reduced-motion: reduce)').matches)return;const E=Element.prototype,o=E.scrollIntoView;if(o)E.scrollIntoView=function(a){return o.call(this,a&&typeof a==='object'&&a.behavior==='smooth'?Object.assign({},a,{behavior:'auto'}):a);};})();
