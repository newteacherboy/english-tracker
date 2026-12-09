/* The walking Papi opens the existing dialogue journey directly. Premium Pro and the two lifetime trial sessions are verified by the server. */
(()=>{'use strict';
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||''),token=()=>localStorage.getItem('ing_token')||'';
const legacyOpen=window.sohbetEkraniAc,legacyClose=window.sohbetEkraniKapat;
let entitlement=null,accessOwner='',accessToken='',premiumView=null,opening=null,epoch=0;
const access=()=>!!who()&&who()===accessOwner&&token()===accessToken;
async function request(action,data={}){
 const owner=who(),auth=token(),ticket=epoch;
 const endpoint=typeof apiURL==='string'?apiURL.replace(/\/diji-api(?:\?.*)?$/,'/papi-chat'):'';
 if(!owner||!auth||!endpoint.endsWith('/papi-chat'))throw Error('Öğrenci hesabınla giriş yap.');
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-diji-token':auth},body:JSON.stringify({action:'dialogue_'+action,...data})});
 const d=await r.json();if(ticket!==epoch||owner!==who()||auth!==token())throw Error('Hesap değişti. Sohbeti yeniden aç.');
 if(!d.ok){if(d.code==='premium'){accessOwner='';accessToken='';if(!data?.silent)paywall();}const e=Error(d.mesaj||'Sohbet kaydedilemedi. Tekrar dene.');e.code=d.code;throw e;}
 if(Number.isInteger(d.trialRemaining)){entitlement={premium:!!d.premium,remaining:d.trialRemaining};}
 if(d.progress&&typeof yo!=='undefined'&&yo)yo.sohbet={...(yo.sohbet||{}),...d.progress};
 if(d.yo)window.dmApplyRewardState?.(d.yo,owner);
 return d;
}
function closePaywall(){premiumView?.remove();premiumView=null;document.documentElement.classList.remove('dm-papi-chat-open');}
function paywall(){
 document.querySelector('.ys-start-overlay')?.remove();closePaywall();if(document.getElementById('tab-sohbet')?.classList.contains('active'))legacyClose?.();
 const el=document.createElement('div');el.id='dmPapiChat';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','pcTitle');
 const art=(box,cls)=>'<svg class="'+cls+'" viewBox="'+box+'" aria-hidden="true" focusable="false"><image href="design-assets/chat-lila-approved.webp" width="903" height="1741"/></svg>';
 el.innerHTML=`<section class="pc-shell"><header class="pc-header"><button type="button" class="pc-back-btn" data-pc-close aria-label="Geri">← Geri</button><h1 id="pcTitle">Papi ile Sohbet Et</h1></header>
 <main class="pc-content"><section class="pc-premium pc-lila"><div class="pc-stage"><span class="pc-premium-badge">👑 Premium Pro</span><div class="pc-lila-hero" role="img" aria-label="Lila sahnede selam veren üç boyutlu Papi">${art('0 285 903 610','pc-scene-art')}</div></div>
 <div class="pc-lila-copy"><h2>Papi ile İngilizce<br>sohbet et!</h2><p class="pc-lila-sub">Konuş, keşfet, birlikte öğren.</p>
 <div class="pc-benefits"><div>${art('104 1180 143 111','pc-benefit-art')}<b>İngilizce<br>pratik</b></div><div>${art('387 1182 132 108','pc-benefit-art')}<b>Seviyene<br>uygun konular</b></div><div>${art('668 1190 142 100','pc-benefit-art')}<b>Eğlenceli<br>diyaloglar</b></div></div>
 <p class="pc-condition">Bugünkü 2 ücretsiz sohbet hakkın tamamlandı. Yarın yeniden 2 hakkın açılır veya Premium Pro ile sınırsız devam et.</p><button type="button" data-pc-plans>👑 Paketleri İncele</button><button type="button" class="pc-premium-later" data-pc-later>Parkura dön</button></div></section></main></section>`;
 premiumView=el;document.body.append(el);document.documentElement.classList.add('dm-papi-chat-open');
 el.querySelector('[data-pc-close]').onclick=closePaywall;el.querySelector('[data-pc-later]').onclick=closePaywall;
 el.querySelector('[data-pc-plans]').onclick=()=>{closePaywall();if(window.DMSatis?.planlar)window.DMSatis.planlar('papi-sohbet','premium_pro');else window.dmAndroidOpenPlans?.('papi-sohbet');};
 el.addEventListener('keydown',e=>{if(e.key==='Escape')closePaywall();if(e.key==='Tab'){const b=[...el.querySelectorAll('button')],i=b.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();b.at(-1).focus();}else if(!e.shiftKey&&i===b.length-1){e.preventDefault();b[0].focus();}}});el.querySelector('[data-pc-plans]').focus();
}
async function open(){
 if(opening)return opening;
 const task=(async()=>{try{await request('status');accessOwner=who();accessToken=token();closePaywall();if(typeof legacyOpen==='function')legacyOpen();else throw Error('Sohbet haritası hazırlanıyor.');}catch(e){if(e.code!=='premium')window.yoToast?.(e.message||'Bağlantı kurulamadı.');}})();opening=task;
 try{await task;}finally{if(opening===task)opening=null;}
}
function reset(){window.dmPapiVideoVoice?.stopRing();closeInvite();entitlement=null;epoch++;accessOwner='';accessToken='';opening=null;closePaywall();document.querySelector('.ys-start-overlay')?.remove();if(document.getElementById('tab-sohbet')?.classList.contains('active'))legacyClose?.();}
function close(){window.dmPapiVideoVoice?.stopRing();closeInvite();closePaywall();document.querySelector('.ys-start-overlay')?.remove();legacyClose?.();}

/* ---- 5 günde 1 Parkur sekmesinde gelen Papi görüntülü arama daveti (şimdilik yalnız ırmak hesabı) ---- */
const INVITE_INTERVAL_MS=5*24*60*60*1000;
let inviteEl=null,inviteTimer=0,inviteChecking=false;
function isInviteTestAccount(){
 const n=who().normalize('NFC').trim().toLocaleLowerCase('tr');
 return n==='ırmak'||n==='irmak';
}
function inviteKey(){return 'dm_papi_call_invite_at_'+who().normalize('NFC').trim().toLocaleLowerCase('tr');}
function closeInvite(){
 clearTimeout(inviteTimer);inviteTimer=0;
 if(inviteEl){window.dmPapiVideoVoice?.stopRing();inviteEl.remove();inviteEl=null;}
}
function isParkurAvailable(){
 if(document.hidden||navigator.onLine===false||!who()||!token())return false;
 if(window.dmTeacherPortalMode||window.dmGuestMode)return false;
 if(document.querySelector('.dc-fullscreen-overlay.active,.ml-overlay,.ys-start-overlay,#dmPapiChat,#dmPapiCallInvite,#genelSonucOverlay.acik,#yoModal.acik,.dm-holiday-splash,.dmu-veil'))return false;
 const parkurBtn=document.querySelector('[data-nav="parkur"].active,[data-tab="parkur"].active,#pkSekmeler [data-p="pk"].active');
 const otherTab=document.querySelector('.tab-content.active:not(#tab-parkur):not(#tab-dersler)');
 return !otherTab||(!!parkurBtn);
}
async function maybeShowIncomingCall(){
 if(inviteChecking||inviteEl||!isInviteTestAccount()||!isParkurAvailable())return;
 try{
  const last=Number(localStorage.getItem(inviteKey())||0);
  if(last&&Date.now()-last<INVITE_INTERVAL_MS)return;
 }catch{}
 inviteChecking=true;
 const owner=who();
 try{
  await request('status',{silent:true});
  if(owner!==who()||!isParkurAvailable()||inviteEl)return;
  accessOwner=owner;accessToken=token();
  try{localStorage.setItem(inviteKey(),String(Date.now()));}catch{}
  const el=document.createElement('div');
  el.id='dmPapiCallInvite';
  el.className='ys-incoming-call';
  el.setAttribute('role','dialog');
  el.setAttribute('aria-modal','true');
  el.setAttribute('aria-label','Papi görüntülü arıyor');
  el.innerHTML=`<section class="ys-incoming-card">
   <span class="ys-incoming-badge">📹 Görüntülü Arama</span>
   <div class="ys-incoming-avatar"><img src="papi-video/papi-school.webp" alt="Papi"></div>
   <h2>Papi seni arıyor!</h2>
   <p>İngilizce 5 turluk kısa bir görüntülü sohbete hazır mısın?</p>
   <div class="ys-incoming-actions">
    <button type="button" class="ys-incoming-decline" data-ic-decline>✖️ Şimdi Değil</button>
    <button type="button" class="ys-incoming-accept" data-ic-accept>📞 Kabul Et</button>
   </div>
  </section>`;
  inviteEl=el;
  document.body.append(el);
  window.dmPapiVideoVoice?.ring(()=>el.isConnected&&!document.hidden);
  el.querySelector('[data-ic-decline]').onclick=closeInvite;
  el.querySelector('[data-ic-accept]').onclick=async()=>{
   window.dmPapiVideoVoice?.unlock().catch(()=>{});
   closeInvite();
   if(typeof legacyOpen==='function')legacyOpen();
   if(typeof window.dmPapiVideoStartDirect==='function')await window.dmPapiVideoStartDirect(0);
   else window.sohbetBasla?.(0);
  };
 }catch{}finally{inviteChecking=false;}
}
function scheduleIncomingCall(delay=4500){
 if(!isInviteTestAccount())return;
 clearTimeout(inviteTimer);
 inviteTimer=setTimeout(()=>void maybeShowIncomingCall(),delay);
}

window.dmPapiChat={open,close,request,access,trial:()=>entitlement,checkIncomingCall:()=>scheduleIncomingCall(500)};window.sohbetEkraniAc=open;window.sohbetEkraniKapat=close;
document.addEventListener('click',e=>{
 if(e.target.closest('[data-mode="sh"],#pkSekmeler [data-p="sh"]')){e.preventDefault();e.stopImmediatePropagation();void open();return;}
 if(e.target.closest('[data-nav="parkur"],#pkSekmeler [data-p="pk"]'))scheduleIncomingCall(4500);
},true);
document.addEventListener('dm:login',()=>{reset();scheduleIncomingCall(5000);});
window.addEventListener('online',()=>scheduleIncomingCall(4500));
window.addEventListener('dm:plan',()=>{epoch++;accessOwner='';accessToken='';});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>scheduleIncomingCall(6000),{once:true});
else scheduleIncomingCall(6000);
})();
