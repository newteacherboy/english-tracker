/* Required verification for teacher accounts, shared by the teacher portal and personal Parkur. */
(()=>{
 'use strict';
 if(window.dmTeacherEmailGate)return;
 let active=null,dialog=null,previousFocus=null,timer=null,serial=0;
 const valid=ctx=>!!ctx&&active===ctx&&ctx.isCurrent();
 const clearDialog=()=>{
  if(!dialog)return;
  const old=dialog;dialog=null;
  old.remove();
  if(previousFocus?.isConnected)previousFocus.focus?.({preventScroll:true});
  previousFocus=null;
 };
 function reset(){
  serial++;clearInterval(timer);timer=null;active=null;clearDialog();
 }
 function paintStatus(message,kind='info'){
  if(!dialog)return;
  const node=dialog.querySelector('[data-teg-status]');
  node.textContent=message||'';node.dataset.kind=kind;node.hidden=!message;
 }
 function finish(ctx){
  if(!valid(ctx))return;
  ctx.verified=true;ctx.busy=false;
  clearInterval(timer);timer=null;clearDialog();
  ctx.onVerified?.();
 }
 function render(ctx,email){
  if(!valid(ctx)||dialog)return;
  previousFocus=document.activeElement;
  dialog=document.createElement('dialog');dialog.id='dmTeacherEmailGate';
  dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','tegTitle');
  dialog.innerHTML='<div class="teg-card"><span class="teg-handle" aria-hidden="true"></span><img class="teg-mascot" src="teacher-assets/email-verification-papi.webp?v=1" alt="Papi" width="290" height="290"><h1 id="tegTitle">E-postanı doğrula!</h1><p class="teg-lead">Hesabını güvene almak için e-posta adresini doğrula.</p><div class="teg-mail"><span aria-hidden="true">✉</span><p data-teg-mail>Doğrulama bağlantısını e-posta adresinden kontrol et.</p></div><button type="button" class="teg-primary" data-teg-resend>Doğrulama e-postasını tekrar gönder</button><button type="button" class="teg-check" data-teg-check>Doğrulamayı kontrol et</button><p class="teg-note">Spam klasörünü de kontrol etmeyi unutma.</p><p class="teg-status" role="status" aria-live="polite" data-teg-status hidden></p><a class="teg-support" data-teg-support href="mailto:official.dijimedu@gmail.com" hidden>Destek ekibiyle iletişime geç</a></div>';
  const currentDialog=dialog;
  currentDialog.addEventListener('cancel',e=>e.preventDefault());
  currentDialog.addEventListener('close',()=>{if(valid(ctx)&&!ctx.verified&&currentDialog.isConnected&&!currentDialog.open)currentDialog.showModal();});
  currentDialog.querySelector('[data-teg-resend]').onclick=()=>request(ctx,true,true);
  currentDialog.querySelector('[data-teg-check]').onclick=()=>request(ctx,false,true);
  if(email){
   currentDialog.querySelector('[data-teg-mail]').textContent='Doğrulama bağlantısını e-posta adresinden kontrol et.';
  }else{
   currentDialog.querySelector('[data-teg-mail]').textContent='Geçerli bir e-posta adresi bulunamadı. Destek ekibi e-posta adresini güncellemene yardımcı olabilir.';
   currentDialog.querySelector('[data-teg-support]').hidden=false;
  }
  document.body.append(currentDialog);currentDialog.showModal();
 }
 function toggleBusy(value){if(dialog)dialog.querySelectorAll('button').forEach(btn=>btn.disabled=value);}
 async function request(ctx,resend=false,explicit=false){
  if(!valid(ctx)||ctx.verified||ctx.busy)return;
  const id=serial;ctx.busy=true;if(explicit){toggleBusy(true);paintStatus(resend?'Doğrulama bağlantısı gönderiliyor…':'Doğrulama durumu kontrol ediliyor…');}
  try{
   const data=await (resend?ctx.resend():ctx.read());
   if(id!==serial||!valid(ctx))return;
   if((resend?data.verified:data.emailVerified)===true){finish(ctx);return;}
   if(resend){paintStatus(data.mesaj||'Doğrulama bağlantısı kuyruğa alındı. Gelen kutunu kontrol et.','success');}
   else if(data.emailVerified===false){render(ctx,data.email);if(explicit)paintStatus('Henüz doğrulanmadı. E-postadaki bağlantıya dokunduktan sonra tekrar kontrol et.');}
  }catch(error){if(id===serial&&valid(ctx)&&explicit)paintStatus(error?.message||'Bağlantı kurulamadı. Tekrar dene.','error');}
  finally{if(id===serial&&valid(ctx)){ctx.busy=false;toggleBusy(false);}}
 }
 function refresh(){
  if(!active)return;
  if(!active.isCurrent()){reset();return;}
  if(document.visibilityState==='hidden'||active.verified)return;
  void request(active);
 }
 function start(ctx){
  if(!ctx?.key||!ctx.isCurrent())return;
  if(active?.key===ctx.key)return;
  reset();active={...ctx,busy:false,verified:false};
  refresh();
  timer=setInterval(refresh,45000);
 }
 // Re-check the authoritative server when the user returns from their email app.
 window.addEventListener('focus',refresh);
 window.addEventListener('pageshow',refresh);
 window.addEventListener('online',refresh);
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('storage',()=>{if(active&&!active.isCurrent())reset();});
 document.addEventListener('dm:logout',reset);
 window.dmTeacherEmailGate={start,reset,refresh};
})();