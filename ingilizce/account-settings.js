(function(){'use strict';
 window.dmGalaxyFace=function(node,name){
  const fallback=()=>{const img=new Image();img.alt='';img.src='avatar-assets/papi/free-1.webp';node.replaceChildren(img);};
  try{
   const portrait=window.karakterSvg?.(name,64)||window.dmStarterAvatar?.(name,64);
   if(!portrait)return fallback();
   node.innerHTML=portrait;
   node.querySelector('img')?.addEventListener('error',fallback,{once:true});
  }catch{fallback();}
 };
 window.dmHesapAyarlariAc=function(){
  if(document.getElementById('dmAccountSettings'))return;
  const parent=window.dmViewHistory?.capture(),previous=document.activeElement,overlay=document.createElement('div');overlay.id='dmAccountSettings';overlay.className='dm-account-overlay';
  overlay.innerHTML=`<section class="dm-account-card" role="dialog" aria-modal="true" aria-labelledby="dmAccountTitle">
  <div class="gal-head"><button class="dm-account-close" aria-label="Hesap ayarlarını kapat">‹</button>
  <h2 id="dmAccountTitle">Hesap ayarları</h2><p>Bilgilerini, giriş ayarlarını ve hesabını buradan yönet.</p></div>
  <div class="gal-panel"><button type="button" class="gal-user" aria-label="Hesap değiştir"><span class="gal-face" aria-hidden="true"></span><strong></strong><b aria-hidden="true">⇄</b></button>
  <div class="gal-group"><h3>Profil ve üyelik</h3>
<button class="dm-account-password dm-account-info" data-is="bilgi"><span aria-hidden="true">👤</span>Kişisel bilgiler</button>
<button class="dm-account-password" data-is="paketler"><span aria-hidden="true">👑</span>Paketler ve abonelikler</button>
</div>
<div class="gal-group"><h3>Güvenlik ve gizlilik</h3>
<button class="dm-account-password" data-is="sifre"><span aria-hidden="true">🔑</span>Şifremi değiştir</button>
<button type="button" class="dm-account-password" data-is="engellenenler"><span aria-hidden="true">🚫</span>Engellenenler</button>
<a class="dm-account-privacy" href="gizlilik.html"><span aria-hidden="true">🛡️</span>Gizlilik ve kişisel veriler</a>
</div>
<div class="gal-group"><h3>Hesap işlemleri</h3>
<a class="dm-account-privacy" href="hesap-dondur.html"><span aria-hidden="true">❄️</span>Hesabımı dondur</a>
<a class="dm-account-privacy" href="hesap-ac.html"><span aria-hidden="true">🔄</span>Dondurulan hesabımı yeniden aç</a>
<a class="dm-account-delete" href="hesap-sil.html"><span aria-hidden="true">🗑️</span>Hesabımı sil</a>
</div>
  <small>Silme talebi ayrı bir sayfada doğrulanır.</small></div></section>`;
  const user=overlay.querySelector('.gal-user');
  const name=window.dmSavedSessions?.current()?.name;
  if(name && window.dmHesapDegistirAc){
   user.querySelector('strong').textContent=name;
   user.setAttribute('aria-label',name+' · Hesap değiştir');
   window.dmGalaxyFace(user.firstElementChild,name);
   user.onclick=()=>window.dmHesapDegistirAc();
  }else user.remove();
  document.body.append(overlay);
  const close=()=>{document.removeEventListener('keydown',key);overlay.remove();window.dmViewHistory?.leave(overlay);previous?.focus();};
  function key(e){if(document.getElementById('dmSwitchBackdrop')||document.getElementById('dmAccountPrivacy')||overlay.dataset.dmNavSuspended!==undefined||document.getElementById('dmSocialSafety'))return;if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const f=[...overlay.querySelectorAll('button,a')],first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}
  document.addEventListener('keydown',key);window.dmViewHistory?.track(overlay,{parent,close});overlay.querySelector('.dm-account-close').onclick=close;overlay.onclick=e=>{if(e.target===overlay)close();};
  overlay.querySelector('[data-is="bilgi"]').onclick=()=>{window.kisiselBilgilerAc?.();};
  overlay.querySelector('[data-is="sifre"]').onclick=()=>{window.sifreDegistirAc?.();};
  overlay.querySelector('[data-is="paketler"]').onclick=()=>{close();window.DMSatis?.planlar?.('hesap-ayarlari');};
  overlay.querySelector('[data-is="engellenenler"]').onclick=()=>{if(typeof window.dmSocialSafety?.blocked==='function')window.dmSocialSafety.blocked();else window.yoToast?.('Engellenenler ekranı yüklenemedi. Tekrar deneyin.');};
  overlay.querySelector('a[href="gizlilik.html"]').onclick=e=>{
   e.preventDefault();const privacy=document.createElement('div');privacy.className='dm-account-overlay';privacy.id='dmAccountPrivacy';
   privacy.innerHTML='<section class="dm-account-card dm-privacy-reader" role="dialog" aria-modal="true" aria-label="Gizlilik ve kişisel veriler"><button type="button" class="dm-account-password">‹ Ayarlara geri dön</button><iframe src="gizlilik.html" title="Gizlilik ve kişisel veriler"></iframe></section>';
   const back=()=>{privacy.remove();overlay.querySelector('a[href="gizlilik.html"]').focus();};privacy.querySelector('button').onclick=back;privacy.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();back();}};document.body.append(privacy);privacy.querySelector('button').focus();
  };
  overlay.querySelector('.dm-account-close').focus();
 };
})();
