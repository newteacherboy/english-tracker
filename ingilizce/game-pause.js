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
 window.dmConfirmGameExit=({message,onExit,onStay}={})=>{
  if(active)return false;
  const previous=document.activeElement,dialog=document.createElement('dialog');
  dialog.className='dm-game-exit-confirm';dialog.setAttribute('aria-labelledby','dm-game-exit-title');
  dialog.style.cssText='position:fixed;inset:0;margin:auto;width:min(calc(100% - 32px),360px);max-width:calc(100% - 32px);box-sizing:border-box;padding:22px;border:0;border-radius:20px;background:#fff;color:#192b50;box-shadow:0 18px 70px #17213c55;font:700 16px/1.45 Nunito,system-ui,sans-serif;text-align:center;z-index:2147483647';
  dialog.innerHTML='<h2 id="dm-game-exit-title" style="font-size:22px;margin:0 0 10px">Oyundan çıkılsın mı?</h2><p style="margin:0 0 19px"></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button type="button" data-exit-stay style="min-height:46px;border:1px solid #d9dce5;border-radius:12px;background:#f5f6f9;color:#24324b;font:inherit">Devam et</button><button type="button" data-exit-confirm style="min-height:46px;border:1px solid #e65a68;border-radius:12px;background:#fff0f1;color:#b9283d;font:inherit">Çık</button></div>';
  dialog.querySelector('p').textContent=message||'Bu turdan çıkacaksın.';
  let done=false;const finish=exit=>{if(done)return;done=true;active=null;dialog.close?.();dialog.remove();if(exit)onExit?.();else{onStay?.();previous?.focus?.({preventScroll:true});}};
  dialog.querySelector('[data-exit-stay]').onclick=()=>finish(false);dialog.querySelector('[data-exit-confirm]').onclick=()=>finish(true);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false)}});
  active=dialog;document.body.append(dialog);
  try{dialog.showModal();}catch{dialog.setAttribute('open','');}
  dialog.querySelector('[data-exit-stay]').focus({preventScroll:true});return true;
 };
})();
