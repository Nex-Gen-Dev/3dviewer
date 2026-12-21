// keeps the amber part of every slider in step with its value
(()=>{ const paint=e=>e.style.setProperty('--p',(e.value-e.min)/(e.max-e.min)*100+'%');
  document.querySelectorAll('input[type=range]').forEach(paint);
  addEventListener('input',e=>{ if(e.target.type==='range') paint(e.target); }); })();
