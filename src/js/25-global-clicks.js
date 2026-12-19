/* ================= global clicks ================= */
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.preventDefault();e.stopPropagation();if(SH&&SH.playing){SH.playing=false;}spkMark(b);Promise.resolve(say(b.dataset.say)).finally(()=>{if(spkCur===b)spkMark(null);});}});

