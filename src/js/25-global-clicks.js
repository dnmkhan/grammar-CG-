/* ================= global clicks ================= */
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.preventDefault();e.stopPropagation();if(SH&&SH.playing){SH.playing=false;}say(b.dataset.say);}});

