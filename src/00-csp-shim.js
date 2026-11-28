/* =====================================================================
   CSP shim — the build rewrites the few inline on*="" handlers into
   data-on* attributes so the page can run under a strict Content-Security-Policy
   (no 'unsafe-inline' scripts). These delegated listeners do the same work.
   ===================================================================== */
(function(){
  const ERR={
    rm:el=>el.remove(),
    rmparent:el=>el.parentNode&&el.parentNode.remove(),
    swap:el=>{el.style.display='none';if(el.nextElementSibling)el.nextElementSibling.style.display='block'},
  };
  const LOAD={
    ok:el=>el.classList.add('ok'),
    okprev:el=>{el.classList.add('ok');if(el.previousElementSibling)el.previousElementSibling.style.display='none'},
  };
  const CLICK={reveal:el=>{el.parentNode.textContent=el.dataset.t}};
  document.addEventListener('error',e=>{const t=e.target;if(t&&t.dataset&&ERR[t.dataset.onerror])ERR[t.dataset.onerror](t)},true);
  document.addEventListener('load',e=>{const t=e.target;if(t&&t.dataset&&LOAD[t.dataset.onload])LOAD[t.dataset.onload](t)},true);
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-onclick]');if(t&&CLICK[t.dataset.onclick])CLICK[t.dataset.onclick](t)});
})();
