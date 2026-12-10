/* The game owns its clock; this layer owns the modal and blocked controls. */
(()=>{
 'use strict';
 window.dmLocalGamePause=(root,content,resume)=>{
  if(root.dataset.musicPaused==='true')return;
  const trigger=document.activeElement;
  const started=performance.now();
  const curtain=document.createElement('div');
  curtain.className='dm-game-pause-sheet';
  curtain.setAttribute('role','dialog');
  curtain.setAttribute('aria-modal','true');
  curtain.setAttribute('aria-label','Oyun duraklatıldı');
  curtain.innerHTML='<section><h2>Oyun duraklatıldı</h2><button type="button">▶ Devam et</button></section>';
  root.dataset.musicPaused='true';
  const covered=[content,...root.querySelectorAll(':scope > .dm-game-music')].filter(el=>el&&!el.inert);
  for(const el of covered)el.inert=true;
  root.append(curtain);
  const button=curtain.querySelector('button');
  button.onclick=()=>{
   curtain.remove();
   for(const el of covered)el.inert=false;
   delete root.dataset.musicPaused;
   resume(performance.now()-started);
   trigger?.focus({preventScroll:true});
  };
  curtain.onkeydown=e=>{
   if(e.key==='Tab'){e.preventDefault();button.focus();}
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();button.click();}
  };
  button.focus({preventScroll:true});
 };
})();

/* Neutral confirmation for user-initiated exits only. The native game still
   owns the actual close, quota and persistence. No charge is performed here. */
(()=>{
 'use strict';
 let active=null;
 window.dmConfirmGameExit=({title,message,stayLabel,leaveLabel,onExit,onStay}={})=>{
  if(active)return false;
  const previous=document.activeElement,dialog=document.createElement('dialog');
  dialog.className='dm-game-exit-confirm';dialog.setAttribute('aria-labelledby','dm-game-exit-title');
  const exitIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
  dialog.innerHTML='<div class="dm-exit-ico">'+exitIco+'</div><h2 id="dm-game-exit-title"></h2><p></p><div class="dm-exit-actions"><button type="button" data-exit-stay></button><button type="button" data-exit-confirm></button></div>';
  dialog.querySelector('h2').textContent=title||'Oyundan çık?';
  dialog.querySelector('p').textContent=message||'Bu turdan çıkacaksın.';
  dialog.querySelector('[data-exit-stay]').textContent=stayLabel||'Devam Et';
  dialog.querySelector('[data-exit-confirm]').textContent=leaveLabel||'Çık';
  let done=false;const finish=exit=>{if(done)return;done=true;active=null;dialog.close?.();dialog.remove();if(exit)onExit?.();else{onStay?.();previous?.focus?.({preventScroll:true});}};
  dialog.querySelector('[data-exit-stay]').onclick=()=>finish(false);dialog.querySelector('[data-exit-confirm]').onclick=()=>finish(true);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false)}});
  active=dialog;document.body.append(dialog);
  try{dialog.showModal();}catch{dialog.setAttribute('open','');}
  dialog.querySelector('[data-exit-stay]').focus({preventScroll:true});return true;
 };
})();
