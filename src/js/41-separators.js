/* ================= separators: «a · b» → a thin divider =================
   Data and interface text use « · » to separate parts (topics in a title, items in a line, facts in a kicker).
   As a character it reads as noise; here every « · » in rendered text becomes a slim vertical divider.
   Formulas are not handled here: they are rendered as chips by fmlChips (lesson, cheat sheet, rule drawer). */
const SEP_SKIP='input,textarea,script,style,svg,kbd,code,[contenteditable],.fr,.no-sep,option';
function sepNode(t){const s=t.nodeValue;if(s.indexOf('·')<0)return;const pe=t.parentElement;if(!pe||pe.closest(SEP_SKIP))return;
  const parts=s.split(/\s+·\s+/);if(parts.length<2)return;const f=document.createDocumentFragment();
  parts.forEach((x,i)=>{if(i){f.appendChild(document.createTextNode(' '));const d=document.createElement('span');d.className='sep';d.setAttribute('aria-hidden','true');f.appendChild(d);f.appendChild(document.createTextNode(' '));}f.appendChild(document.createTextNode(x));});
  t.replaceWith(f);}
function sepScan(root){if(!root)return;if(root.nodeType===3){sepNode(root);return;}if(root.nodeType!==1)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.indexOf('·')>=0?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP});
  const ts=[];while(w.nextNode())ts.push(w.currentNode);ts.forEach(sepNode);}
(function(){let q=[],raf=0;const flush=()=>{raf=0;const a=q;q=[];a.forEach(n=>{if(n.isConnected)sepScan(n);});};
  const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')q.push(m.target);else m.addedNodes.forEach(n=>q.push(n));}if(!raf)raf=requestAnimationFrame(flush);});
  const start=()=>{sepScan(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true});};
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);})();
