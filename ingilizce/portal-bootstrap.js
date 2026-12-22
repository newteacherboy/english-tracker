/* One session activation path. Password login does not reload the document. */
(()=>{'use strict';
let epoch=0,pending=null;
// Bound only startup reads; reward and save requests keep their own protocols.
window.dmStartupFetch=async function(url){
 const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),12000);
 try{return await fetch(url,{signal:controller.signal});}finally{clearTimeout(deadline);}
};
const $=id=>document.getElementById(id),name=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');

// Shared visual progress for the existing portal loading layer.
// Milestones represent finished startup stages, not downloaded bytes.
let dmProgressObserver=null,dmProgressTimer=null,dmProgressValue=0;
function dmSetProgress(n){
 dmProgressValue=Math.max(dmProgressValue,Math.min(100,Math.floor(n)));
 const overlay=$('oturumYuklemeOverlay');
 if(overlay){overlay.style.setProperty('--dm-papi-progress',dmProgressValue+'%');overlay.setAttribute('aria-label','İngilizce portalı hazırlanıyor');}
}
function dmStartProgress(){
 clearInterval(dmProgressTimer);dmProgressValue=0;dmSetProgress(8);
 // Hold at 90% until the requested route really opens.
 dmProgressTimer=setInterval(()=>{if(dmProgressValue<90)dmSetProgress(dmProgressValue+Math.max(1,Math.ceil((90-dmProgressValue)/15)));},220);
}
function dmEndProgress(){
 clearInterval(dmProgressTimer);dmSetProgress(100);
}
window.dmPortalProgress={start:dmStartProgress,set:dmSetProgress,finish:dmEndProgress};

const safe=(fn,...args)=>{if(typeof fn!=='function')return;try{return fn(...args);}catch(e){console.warn('Panel bileşeni açılamadı',e);}};

// A restored session is not ready merely because panel-alani is visible.
// The legacy social/footer content sits behind the modern full-screen tabs.
function activeMemberView(){
 if(typeof document.querySelectorAll!=='function')return true;
 return Array.from(document.querySelectorAll('.dc-fullscreen-overlay.active,#dmDuelHome:not([hidden]),#rtProfileBackdrop,.dm-member-overlay,.rt-overlay,[aria-modal="true"],dialog[open]')).some(el=>!el.hidden&&!el.hasAttribute('data-dm-nav-suspended')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden');
}
function studentSession(owner){return !!owner&&owner.toLowerCase()!=='teacher'&&!window.dmTeacherPortalMode;}
function protectStudentPanel(owner){
 const panel=$('panel-alani');
 if(!panel?.classList)return;
 panel.classList.toggle('dm-modern-session',studentSession(owner));
 if(!studentSession(owner)||$('dmStartupPanelStyle')||!document.head)return;
 const style=document.createElement('style');style.id='dmStartupPanelStyle';
 style.textContent='#panel-alani.dm-modern-session #anaPanelSosyalOzet,#panel-alani.dm-modern-session .site-footer{display:none!important}#dmStartupRecovery{position:fixed;inset:0 0 110px;z-index:999;display:grid;place-content:center;text-align:center;padding:28px;background:#fff;color:#30205c;font:700 16px system-ui;box-sizing:border-box}#dmStartupRecovery button{padding:13px 20px;margin:8px auto;border:0;border-radius:14px;background:#6337c5;color:#fff;font:inherit}';
 document.head.append(style);
}
let recoveryTask=null;
function recoverHome(owner,turn){
 if(!studentSession(owner)||turn!==epoch||name()!==owner||$('panel-alani')?.style.display!=='block'||activeMemberView()){$('dmStartupRecovery')?.remove();return Promise.resolve(false);}
 if(recoveryTask?.owner===owner&&recoveryTask.turn===turn)return recoveryTask.task;
 const task=(async()=>{
  let recovery=$('dmStartupRecovery');
  if(!recovery&&document.body){recovery=document.createElement('section');recovery.id='dmStartupRecovery';recovery.setAttribute('role','status');recovery.innerHTML='<p>Yolun hazırlanıyor…</p><button type="button">Tekrar dene</button>';document.body.append(recovery);recovery.querySelector('button').onclick=()=>{void recoverHome(owner,turn);};}
  try{await window.dunyaAc?.();}catch(e){console.warn('Parkur tekrar açılamadı',e);}
  if(turn!==epoch||name()!==owner||activeMemberView())recovery?.remove();
  else if(recovery)recovery.querySelector('p').textContent='Yolun şu anda yüklenemedi. Tekrar deneyebilir veya alt menüden başka bir bölüme geçebilirsin.';
  return activeMemberView();
 })();
 recoveryTask={owner,turn,task};task.finally(()=>{if(recoveryTask?.task===task)recoveryTask=null;});return task;
}
function verifyAfterLogin(owner,turn){
 if(!studentSession(owner))return;
 for(const delay of [0,350,1200])setTimeout(()=>{
  if(turn!==epoch||name()!==owner)return;
  if(activeMemberView())$('dmStartupRecovery')?.remove();
  else void recoverHome(owner,turn);
 },delay);
}
if(typeof document.addEventListener==='function'){
 document.addEventListener('click',e=>{if(e.target.closest?.('#bottomNavMobile [data-ekran]'))$('dmStartupRecovery')?.remove();},true);
 document.addEventListener('dm:logout',()=>{$('dmStartupRecovery')?.remove();$('panel-alani')?.classList?.remove('dm-modern-session');});
 document.addEventListener('dm:login',()=>{const owner=name();protectStudentPanel(owner);verifyAfterLogin(owner,epoch);});
}
if(typeof window.addEventListener==='function'){
 window.addEventListener('pageshow',()=>{if(!pending&&studentSession(name())){protectStudentPanel(name());void recoverHome(name(),epoch);}});
}

window.dmOpenPortalSession=function({student,seconds=0,refreshProfile=false,profileReady=null}={}){
 const owner=String(student||'').trim();if(!owner)return Promise.resolve(false);
 if(pending?.owner===owner)return pending.task;
 const turn=++epoch;
 const task=(async()=>{
  aktifOgrenciAdi=owner;toplamSaniye=Number(seconds)||0;
  $('login-container').style.display='none';$('oturumYuklemeOverlay').style.display='flex';dmStartProgress();
  try{
   // Begin independent route reads before waiting for the member/profile requests.
   if(owner.toLowerCase()!=='teacher'&&window.DMUnifiedRoute?.enabled())void window.dmThematicLearning?.prepare?.().catch(()=>{});
   // Start the authoritative member read while the independent profile is loading.
   let memberReady;
   try{memberReady=Promise.resolve(window.dmPrepareMemberState?.());}catch(e){memberReady=Promise.reject(e);}
   const memberResult=memberReady.then(value=>({value}),error=>({error}));
   if(profileReady)try{await profileReady;}catch(e){console.warn('Başlangıç profil bilgisi yenilenemedi',e);}
   if(refreshProfile){
    const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),12000);
    try{const r=window.dmIncrementalReads?new Response(JSON.stringify(await window.dmIncrementalReads.profile({signal:controller.signal}))):await fetch(apiURL,{cache:'no-store',signal:controller.signal}),rows=await r.json();if(r.ok&&Array.isArray(rows)&&turn===epoch&&name()===owner){globalDataCache=rows;safe(window.dijiGlobalCacheYaz,rows);}}catch(e){console.warn('Giriş profil bilgileri yenilenemedi',e);}finally{clearTimeout(deadline);}
   }
   if(turn!==epoch||name()!==owner)return false;
   dmSetProgress(55);
   const user=(typeof globalDataCache==='undefined'?[]:globalDataCache||[]).find(u=>String(u.ogrenci||'').trim().toLocaleLowerCase('tr')===owner.toLocaleLowerCase('tr'));
   if(user)toplamSaniye=Number(user.toplamsure)||toplamSaniye;
   sessionStorage.setItem('toplamSaniye',String(toplamSaniye));
   if($('ogrenciAdiText'))$('ogrenciAdiText').innerText=owner;
   if($('userAvatarLetter'))$('userAvatarLetter').innerHTML=window.karakterSvg?.(owner,50)||(window.dmStarterAvatar?.(owner,50)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
   if(user)safe(window.veriArayuzeIsle,user);
   // Keep the branded loading layer until the selected route has finished rendering.
   // Otherwise an uninitialized/default panel flashes between login and the home route.
   $('panel-alani').style.display='block';protectStudentPanel(owner);
   safe(window.girisSerisiGuncelleVeGetir);safe(window.baslatSayac);safe(window.arkaPlanVeriYenilemeBaslat);
   dmSetProgress(70);
   const member=await memberResult;if(member.error)console.warn('Üye verileri geçici olarak alınamadı',member.error);
   dmSetProgress(82);
   if(turn!==epoch||name()!==owner)return false;
   // Every student session starts on the selected learning path.
   const openRoute=owner.toLowerCase()==='teacher'?window.meduAkisAc:window.dunyaAc;
   if(typeof openRoute!=='function')throw Error('Başlangıç ekranı hazır değil.');
   window.dmLateCss?.();
   try{await openRoute.call(window);}catch(first){
    if(turn!==epoch||name()!==owner)return false;
    console.warn('Başlangıç ekranı yeniden açılıyor',first);
    await openRoute.call(window);
   }
   if(turn!==epoch||name()!==owner)return false;
   dmEndProgress();$('oturumYuklemeOverlay').style.display='none';
   document.dispatchEvent(new Event('dm:login'));
   if(typeof document.addEventListener!=='function')verifyAfterLogin(owner,turn);
   // Announcements and daily bonus checks are not required for first paint.
   // Queue after a frame so home navigation remains interactive immediately.
   const afterPaint=()=>{
    setTimeout(()=>{
     if(turn!==epoch||name()!==owner)return;
     if(!studentSession(owner))safe(window.anaPanelDuyuruBildirimleriYukle);
     safe(window.gunlukEnerjiBonusuKontrolEt);
    },0);
   };
   if(typeof requestAnimationFrame==='function')requestAnimationFrame(afterPaint);
   else afterPaint();
   return true;
  }catch(e){
   if(turn===epoch&&name()===owner){clearInterval(dmProgressTimer);$('panel-alani').style.display='block';$('oturumYuklemeOverlay').style.display='none';protectStudentPanel(owner);verifyAfterLogin(owner,turn);safe(window.yoToast,'Bir bölüm yüklenemedi. Oyunlar sekmesinden tekrar deneyebilirsin.');}
   console.warn('Portal açılışı tamamlanamadı',e);return false;
  }
 })();pending={owner,task};task.finally(()=>{if(pending?.task===task)pending=null;});return task;
};
})();
