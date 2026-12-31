/* Five icon-only student destinations (Ders Çalış only in the teacher panel, 11 Kas 2026) and the approved profile popover. */
(()=>{'use strict';
const layout=window.dmTeacherPortalMode?[['tab-aktiviteler','Oyunlar','game'],['tab-derscalis','Ders Çalış','book'],['tab-profile-menu','Profilim','profile'],['tab-teacher-portal','Öğretmen Paneli','teacher']]:[['tab-duel-home','Düello','duel'],['tab-dunya','Yolum','path'],['tab-aktiviteler','Oyunlar','game'],['tab-meduakis','Takımım','friends'],['tab-rankings','Sıralama','ranking'],['tab-profile-menu','Profil','profile']];
// A profile dialog always has a real primary destination beneath it.
let primaryId=window.dmTeacherPortalMode?'tab-aktiviteler':'tab-dunya';
function rememberPrimary(){const id=[...layout.slice(0,-1).map(x=>x[0]),'tab-magaza'].find(id=>document.getElementById(id)?.classList.contains('active'));if(id)primaryId=id;}
function restorePrimary(){
 rememberPrimary();
 if(document.querySelector('.dc-fullscreen-overlay.active'))return;
 const base=document.getElementById(primaryId)||document.getElementById('tab-dunya');
 if(base){base.classList.add('active');const nav=document.getElementById('bottomNavMobile');nav?.querySelectorAll('[data-ekran]').forEach(b=>b.classList.toggle('active',b.dataset.ekran===base.id));}
 else if(typeof window.dunyaAc==='function')window.dunyaAc();
}
function syncDuelDock(){
 const page=document.getElementById('dmDuelHome'),dock=document.getElementById('bottomNavMobile');
 if(!page||page.hidden||!dock)return;
 const top=dock.getBoundingClientRect().top;
 if(top>0)page.style.setProperty('--dm-duel-bottom',Math.max(0,window.innerHeight-top)+'px');
}
function placeProfileDock(dock){
 if(dock.parentElement===document.body)return;
 // The profile overlay lives at body level. Its dock must escape the learner panel's stacking context too.
 const anchor=document.createComment('profile dock');
 dock.before(anchor);
 document.body.append(dock);
 const observer=new MutationObserver(()=>{
  if(document.getElementById('rtProfileBackdrop'))return;
  observer.disconnect();
  if(anchor.isConnected)anchor.replaceWith(dock);
 });
 observer.observe(document.body,{childList:true});
}
function syncProfileDock(){
 const panel=document.getElementById('rtProfileBackdrop'),dock=document.getElementById('bottomNavMobile');
 if(!panel||!dock)return;
 const top=dock.getBoundingClientRect().top;
 if(top<=0)return;
 panel.style.setProperty('--dm-profile-dock-space',Math.ceil(window.innerHeight-top+12)+'px');
 const shortcuts=panel.querySelector(':scope > .dm-student-shortcuts');
 if(shortcuts)shortcuts.style.setProperty('--dm-shortcuts-dock-space',Math.ceil(Math.max(7,panel.getBoundingClientRect().bottom-top+7))+'px');
}
function close(restore=true){const panel=document.getElementById('rtProfileBackdrop');if(!panel)return;if(restore)restorePrimary();panel.remove();document.getElementById('bottomNavMobile')?.querySelector('[data-ekran="tab-profile-menu"]')?.setAttribute('aria-expanded','false');window.dcBottomNavSenkronize?.();}
const shortcutSvgs={
 shop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/></svg>',
 repeat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>',
 video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
 premium:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/></svg>',
 centre:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><circle cx="12" cy="11" r="2.5"/></svg>'
};
const shortcutCloseSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
const shortcutChevronSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
const quickNotes=['Altın, enerji ve koleksiyonlar','Karakterini özelleştir','Öğrendiklerini pekiştir','Konuşma pratiği','Üyelik seçenekleri','İlerlemen, başarıların ve hesabın'];
const quickLinks=[
 ['Mağaza',()=>window.magazaAc?.(),'shop',''],
 ['Profil resmini değiştir',()=>window.dmPapiProfile?.open(),'centre',''],
 ['Kelime Tekrarı',()=>typeof window.yoZkAc==='function'?window.yoZkAc():window.sanaOzelTamEkranAc?.(),'repeat',''],
 ['Papi ile Görüntülü Konuş',()=>window.dmPapiChat?.open?window.dmPapiChat.open():window.yoToast?.('Sohbet hazırlanıyor. Birazdan tekrar dene.'),'video','CANLI'],
 ['Premium Paketler',()=>window.DMSatis?.planlar?.('profil-kisayollar'),'premium',''],
 ['Benim Merkezim',null,'centre','']
];
function openQuickMenu(button){
 let centre=document.getElementById('rtProfileBackdrop');
 const opened=centre?.querySelector(':scope > .dm-student-shortcuts');
 if(opened){opened.querySelector('[data-shortcut-close]').click();return;}
 if(!centre){
  const visiblePrimary=layout.slice(0,-1).some(([id])=>document.querySelector('#'+id+'.active:not([data-dm-nav-suspended])')?.getClientRects().length);
  const duel=document.getElementById('dmDuelHome');
  if(window.dmViewHistory?.profileDockReturn?.()||window.dmProfileReturnPending||(!visiblePrimary&&(!duel||duel.hidden))){
   window.dmDuelHomeClose?.();
   window.dmProfileReturnPending=false;
   primaryId='tab-dunya';
   window.dunyaAc?.();
  }
  window.dmProfileMenuAc();
  centre=document.getElementById('rtProfileBackdrop');
 }
 centre?.querySelector('[data-centre="back"]')?.click();
 const centreDialog=centre?.querySelector(':scope > .rt-profile');
 if(!centreDialog)return;
 const backdrop=document.createElement('div');
 backdrop.className='dm-student-shortcuts p68-shortcuts';
 backdrop.innerHTML='<section class="dm-shortcut-sheet" role="dialog" aria-modal="true" aria-labelledby="dmShortcutTitle">'+
  '<header><div class="dm-shortcut-head"><span class="dm-shortcut-dot" aria-hidden="true"></span><h2 id="dmShortcutTitle">Kısayollar</h2></div><button type="button" data-shortcut-close aria-label="Kısayolları kapat">'+shortcutCloseSvg+'</button></header>'+
  '<div class="p68-banner p68-greeting"><div><h3>Merhaba!</h3><p>Bugün ne yapmak istersin?</p></div><img src="profile68-assets/papi-intro.svg" alt=""></div><div class="dm-shortcut-list">'+quickLinks.map(([label,,tone,badge],index)=>'<button type="button" data-shortcut="'+index+'" data-shortcut-tone="'+tone+'"><span class="dm-shortcut-badge" aria-hidden="true">'+(shortcutSvgs[tone]||'')+'</span><span class="dm-shortcut-label">'+label+(badge?'<em class="dm-shortcut-pill">'+badge+'</em>':'')+'<small>'+quickNotes[index]+'</small></span><b class="dm-shortcut-arrow" aria-hidden="true">'+shortcutChevronSvg+'</b></button>').join('')+'</div></section>';
 const greeting=backdrop.querySelector('.p68-greeting h3');
 if(greeting&&typeof aktifOgrenciAdi!=='undefined'&&aktifOgrenciAdi)greeting.textContent='Merhaba, '+String(aktifOgrenciAdi).split(' ')[0]+'!';
 function dismiss(){
  backdrop.remove();
  centreDialog.removeAttribute('inert');
  (centreDialog.querySelector('.rt-close')||button).focus({preventScroll:true});
 }
 backdrop.addEventListener('click',event=>{
  event.stopPropagation();
  if(event.target===backdrop||event.target.closest('[data-shortcut-close]')){dismiss();return;}
  const link=event.target.closest('[data-shortcut]');
  if(!link)return;
  const action=quickLinks[Number(link.dataset.shortcut)][1];
  if(!action){dismiss();return;}
  close();
  window.dmDuelHomeClose?.();
  action();
 });
 backdrop.addEventListener('keydown',event=>{
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();dismiss();return;}
  if(event.key!=='Tab')return;
  const items=[...backdrop.querySelectorAll('button')];
  const next=(items.indexOf(document.activeElement)+(event.shiftKey?-1:1)+items.length)%items.length;
  event.preventDefault();items[next].focus();
 });
 centreDialog.setAttribute('inert','');
 centre.append(backdrop);
 syncProfileDock();
 backdrop.querySelector('[data-shortcut="0"]').focus({preventScroll:true});
}
let profileReturnPane='main';
const centreItems=[
 ['İlerlemem','progress'],['Başarı Müzem','badges'],['Başarı Belgelerim','certificates'],['Ödevlerim','daily']
];
const accountItems=[['Profilim','Kişisel bilgilerimi düzenle','profile',0],['Ayarlar','Uygulama tercihlerini yönet','settings',1],['Hesap Değiştir','Farklı bir hesapla devam et','switchAccount',2],['Yardım ve Destek','Sık sorulan sorular ve iletişim','help',3],['Güvenlik ve Bildirimlerim','Hesap güvenliği ve bildirim ayarları','safety',4],['Öğretmen Paneli','Öğretmen araçlarına erişim','teacher',5],['Çıkış Yap','Güvenli bir şekilde çıkış yap','logout',7]];
const centreArt=(name,cell)=>'<i class="au-art au-'+name+'" style="--au-x:'+(cell%3*50)+'%;--au-y:'+Math.floor(cell/3)*50+'%" aria-hidden="true"></i>';
const profileIcons=['progress','badges','certificates','daily','teacherPanel','parentSwitch','teacherSwitch','support','papi'];
function profileIcon(action){
 const cell=profileIcons.indexOf(action);
 return '<i class="pa-card-icon" aria-hidden="true" style="background-position:'+cell%3*50+'% '+Math.floor(cell/3)*50+'%"></i>';
}
const centreCardSvgs={
 progress:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="34" width="13" height="23" rx="4" fill="#60d8b9"/><rect x="25" y="24" width="13" height="33" rx="4" fill="#1eb897"/><rect x="44" y="12" width="13" height="45" rx="4" fill="#059e85"/><path stroke="#008276" stroke-width="5" fill="none" stroke-linecap="round" d="m7 23 12-12 8 4 13-11"/></svg>',
 badges:'<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#ff5962" d="M18 33 9 59l14-4 7 8 7-28 5 28 7-8 12 4-15-29Z"/><circle cx="32" cy="25" r="23" fill="#f39a00"/><circle cx="32" cy="23" r="22" fill="#ffcc29"/><circle cx="32" cy="23" r="16" stroke="#fff696" stroke-width="3" fill="#ffaa09"/><path fill="#fffbd4" d="m32 10 4 8 10 2-7 7 1 9-8-5-9 5 2-10-7-6 10-2Z"/></svg>',
 certificates:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M3 12Q16 6 32 16Q48 6 61 12V54Q49 49 32 59Q17 49 3 54Z" fill="#377bf7"/><path d="M7 7Q19 4 30 12V49Q19 41 7 45M57 7Q45 4 34 12V49Q45 41 57 45" fill="white"/><path stroke="#73abff" stroke-width="4" d="m12 18 13 3m-13 7 10 2m17-9 12-3m-12 13 9-3"/></svg>',
 daily:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="7" width="44" height="54" rx="9" fill="#3788ec"/><rect x="15" y="13" width="34" height="42" rx="5" fill="white"/><rect x="21" y="3" width="22" height="13" rx="5" fill="#65cffc"/><path d="M22 27h19M22 35h12" stroke="#9dcaf6" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="46" r="15" fill="#0ecda4"/><path d="m39 46 5 5 9-10" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/></svg>',
 teacherPanel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
 parentSwitch:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>',
 switchAccount:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>',
 support:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>'
};
function bindPortraitPreview(el,avatar,name){
 const trigger=el.querySelector('.dm-open-portrait');
 trigger.onclick=e=>{
  e.stopPropagation();
  const face=avatar.querySelector(':scope > .lp-face');
  const art=face||avatar.querySelector('img,svg')||avatar.firstElementChild;
  if(!art||el.querySelector('.dm-portrait-lightbox'))return;
  const host=document.createElement('div');
  host.className='dm-portrait-lightbox';
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML='<style>dialog{border:0;background:transparent;color:white;max-width:none;max-height:none;width:100%;height:100%;inset:0;margin:0;padding:0;overflow:auto}dialog::backdrop{background:#151130e8;backdrop-filter:blur(9px)}section{box-sizing:border-box;min-height:100%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px;padding:max(72px,calc(52px + env(safe-area-inset-top))) 12px max(24px,env(safe-area-inset-bottom))}figure{display:grid;place-items:center;margin:0;width:min(82vw,50vh,540px);aspect-ratio:1;border-radius:100%;background:#d5f6ff;border:5px solid white;box-shadow:0 0 0 5px #74efcf,0 16px 70px #0006;overflow:hidden}figure>*{display:block!important;position:static!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover;transform:none!important}strong{font:900 clamp(20px,5vw,30px) Nunito,system-ui;max-width:95%;overflow-wrap:anywhere}button[data-change]{padding:14px 28px;border:0;border-radius:32px;background:linear-gradient(#ff6571,#ed284a);box-shadow:0 6px 20px #ef36534d;color:white;font:900 17px Nunito,system-ui;cursor:pointer}button[autofocus]{position:fixed;right:18px;top:max(54px,calc(10px + env(safe-area-inset-top)));border:0;border-radius:50%;background:white;color:#342569;width:44px;height:44px;font:700 30px/1 system-ui;cursor:pointer;z-index:1}@media(prefers-reduced-motion:no-preference){figure{animation:zoom .24s ease-out}@keyframes zoom{from{scale:.6;opacity:.3}}}</style><dialog aria-label="Profil resmi"><section><button type="button" aria-label="Kapat" autofocus>×</button><figure></figure><button type="button" data-change>Avatarı değiştir</button><strong></strong></section></dialog>';
  const dlg=shadow.querySelector('dialog'),copy=art.cloneNode(true);
  if(art.tagName.toLowerCase()==='img'){copy.loading='eager';copy.alt=name;copy.src=art.currentSrc||art.src}
  if(face){
   // Level avatars use a cropped background over a hidden fallback portrait.
   // Preserve the resolved sprite and crop when crossing into shadow DOM.
   const sprite=getComputedStyle(face.querySelector('i'));
   copy.replaceChildren();
   copy.style.cssText='border-radius:50%;background:'+getComputedStyle(face).backgroundImage;
   const layer=document.createElement('div');
   layer.style.cssText='width:96%;height:96%;margin:2%;background-repeat:no-repeat';
   layer.style.backgroundImage=sprite.backgroundImage;
   layer.style.backgroundPosition=sprite.backgroundPosition;
   layer.style.backgroundSize=sprite.backgroundSize;
   copy.append(layer);
  }
  shadow.querySelector('figure').append(copy);
  shadow.querySelector('strong').textContent=name;
  el.append(host);
  dlg.addEventListener('keydown',ev=>ev.stopPropagation());
  dlg.onclick=ev=>{ev.stopPropagation();dlg.close()};
  shadow.querySelector('[data-change]').onclick=ev=>{ev.stopPropagation();dlg.close('change')};
  dlg.onclose=()=>{host.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});if(dlg.returnValue==='change'&&el.isConnected)window.dmPapiProfile?.open()};
  dlg.showModal();
 };
}

function paintProfileCards(level,xp,progress){
 const levelXp=Math.max(0,xp-(progress?.start||0)).toLocaleString('tr-TR');
 const goalXp=Math.max(1,(progress?.next||40)-(progress?.start||0)).toLocaleString('tr-TR');
 const progressLabel=progress?.next===null?'En yüksek seviye':levelXp+' / '+goalXp+' XP';
 const ratio=Math.max(0,Math.min(1,Number(progress?.ratio)||0));
 const worldArt={progress:['#ddfaf2','Öğrenme istatistiklerim'],badges:['#fff2ce','Koleksiyonum'],certificates:['#e6efff','Dönem raporlarım'],daily:['#e2f2ff','Çalışmalarım']};
 const stripItems=[['İlerlemem','progress'],['Başarı Müzem','badges'],['Karneler','certificates'],['Ödevler','daily']];
 return `<div class="dm-bm-wrap dm-bm-exact p68-centre">
  <header class="dm-centre-b-head">
   <h2 id="rtProfileTitle">Benim Merkezim</h2>
   <div class="pa-toolbar dm-bm-toolbar"><button type="button" class="dm-bm-gear" data-profile="settings" aria-label="Ayarlar"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 2h4l.6 2.7 2 .9 2.4-1.5 2.8 2.8-1.5 2.4.9 2 .8.2v3.3l-2.6.6-.8 2 1.4 2.4-2.8 2.5-2.3-1.4-2 .8L14 22h-4l-.6-2.7-2-.9L5 20l-2.8-2.8 1.5-2.4-.9-2-2.8-.6v-3l2.8-.6.9-2L2.2 4.2 5 2l2.4 1.5 2-.9Z" transform="translate(1 1) scale(.91)"/><circle cx="12" cy="12" r="3.1"/></svg></button></div>
  </header>
  <section class="dm-centre-b-hero" style="--ring:${ratio*100}%">
   <div class="dm-centre-b-portrait">
    <div class="dm-centre-b-frame">
     <span class="pa-avatar dm-centre-b-avatar" aria-hidden="true"></span>
     <button type="button" class="dm-open-portrait" aria-label="Profil resmini büyüt" aria-haspopup="dialog"></button>
     <button type="button" class="dm-bm-edit dm-centre-b-edit" data-profile="profile" aria-label="Profilimi düzenle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
    </div>
   </div>
   <div class="dm-centre-b-copy">
    <strong class="dm-centre-b-name"></strong>
    <span class="dm-centre-b-level"><span class="dm-bm-level-txt">★ Seviye ${level}</span></span>
    <span class="p68-xp-label">${progressLabel}</span>
    <div class="dm-centre-b-progress" role="progressbar" aria-label="Seviye ilerlemen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ratio*100)}" style="--pa-progress:${ratio*100}%">
     <span class="dm-centre-b-progress-fill"></span>
    </div>
    ${progress?.next!=null?'<small class="p68-next">Seviye '+(level+1)+' için '+Math.max(0,Number(progress.next)-xp).toLocaleString('tr-TR')+' XP kaldı</small>':''}
   </div>
   <div class="dm-milestone-actions"><button type="button" data-prize="avatars"><span>✦</span> Avatarlarım</button><button type="button" data-prize="docs"><span>♛</span> Sertifikalarım</button></div>
   <button type="button" class="dm-bm-story-cta" data-centre-story><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M6 11H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9h-2"/></svg>Hikâye paylaş</button>
  </section>
  <h3 class="p68-section-label">Öğrenme yolculuğum</h3>
  <div class="dm-bm-strip">${stripItems.map(([label,action])=>`<button type="button" class="dm-bm-tile" data-profile="${action}"><span class="dm-bm-ico is-${action}" style="--art:${worldArt[action][0]}" aria-hidden="true">${centreCardSvgs[action]}</span><b>${label}<small>${worldArt[action][1]}</small></b></button>`).join('')}</div>
  <h3 class="p68-section-label">Hesabım</h3>
  <div class="dm-bm-list">
   <button type="button" class="dm-bm-row" data-profile="teacherPanel"><span class="dm-bm-ico is-teacher" aria-hidden="true">${centreCardSvgs.teacherPanel}</span><b>Öğretmen Paneli<small>Öğretmen araçları</small></b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
   <button type="button" class="dm-bm-row" data-profile="parentSwitch" aria-haspopup="dialog" aria-expanded="false" aria-controls="dmProfileParentCode"><span class="dm-bm-ico is-parent" aria-hidden="true">${centreCardSvgs.parentSwitch}</span><b>Veli Hesabına Geç<small>Veli bağlantı kodu</small></b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
   <button type="button" class="dm-bm-row" data-profile="switchAccount"><span class="dm-bm-ico is-switch" aria-hidden="true">${centreCardSvgs.switchAccount}</span><b>Hesap Değiştir<small>Kayıtlı hesaplar</small></b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
   <button type="button" class="dm-bm-row au-account-entry" data-centre="account"><span class="dm-bm-ico is-support" aria-hidden="true">${centreCardSvgs.support}</span><b>Hesap ve Destek<small>Ayarlar ve güvenlik</small></b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
  </div>
 </div>`;
}
window.dmProfileMenuAc=function(initial='main'){
 if(window.dmTeacherPortalMode)return window.dmTeacherPortal?.openProfile();
 if(document.getElementById('rtProfileBackdrop')){close();return;}
 rememberPrimary();restorePrimary();const nav=document.getElementById('bottomNavMobile'),last=nav?.querySelector('[data-ekran="tab-profile-menu"]');if(!last)return;
 const el=document.createElement('div');el.id='rtProfileBackdrop';el.className='rt-profile-backdrop au-centre-backdrop';let pane=initial==='account'?'account':'main';
 const name=typeof aktifOgrenciAdi!=='undefined'?String(aktifOgrenciAdi||'Profilim'):'Profilim',level=window.dmProgression?.level?.()||1;
 const xp=Number(typeof yo!=='undefined'?yo?.totalXp:0)||0,progress=window.DijiProgressRules?.progress?.(xp);
 function paint(){
  const account=pane==='account';
  el.className='rt-profile-backdrop au-centre-backdrop'+(account?'':' pa-cards-backdrop');
  const closeButton='<button type="button" class="rt-close" aria-label="Profil menüsünü kapat">×</button>';
  const accountPane='<button class="au-back" type="button" data-centre="back" aria-label="Benim Merkezim’e dön"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Benim Merkezim</button>'+
   '<header class="au-account-head p68-banner"><div><h2 id="rtProfileTitle">Hesap ve Destek</h2><p>Bilgilerini ve uygulama tercihlerini yönet.</p></div><img src="profile68-assets/papi-intro.svg" alt=""></header>'+
   '<div class="rt-profile-grid au-centre-grid">'+accountItems.map(([label,note,action,cell])=>
    '<button type="button" data-profile="'+action+'">'+centreArt('account-icons',cell)+'<span><b>'+label+'</b><small>'+note+'</small></span><em aria-hidden="true">›</em></button>'
   ).join('')+'</div>';
  el.innerHTML='<section class="rt-profile au-centre '+(account?'au-account p68-account':'pa-reference pa-cards dm-bm-sheet p68-sheet')+
   '" role="dialog" aria-modal="true" aria-labelledby="rtProfileTitle">'+
   (account?accountPane:paintProfileCards(level,xp,progress))+'</section>';
  const themeButton=window.dmDayNightTheme?.createButton();
  if(themeButton)el.querySelector(account?'.rt-profile':'.pa-toolbar')?.prepend(themeButton);
  if(!account){el.querySelector('.dm-centre-b-name').textContent=name;const avatar=el.querySelector('.pa-avatar');const art=window.karakterSvg?.(name,220);if(art)avatar.innerHTML=art;else avatar.innerHTML='<img src="profile68-assets/papi-intro.svg" alt="">';window.dmMemberAvatar?.bind(avatar,name);bindPortraitPreview(el,avatar,name);}
  window.dmTeacherWorkspace?.paintBadge();(el.querySelector(account?'.au-back':'.dm-bm-edit')||el.querySelector('button'))?.focus({preventScroll:true});
 }
 el.onclick=e=>{const prize=e.target.closest('[data-prize]');if(prize){window.dmLegendsOpen?.(prize.dataset.prize);return}if(e.target.closest('[data-centre-story]')){window.dmWeeklyStory?.open();return;}if(e.target===el||e.target.closest('.rt-close')){close();last.focus();return;}const local=e.target.closest('[data-centre]');if(local){pane=local.dataset.centre==='account'?'account':'main';paint();return;}const b=e.target.closest('[data-profile]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;if(b.dataset.profile==='parentSwitch'){if(typeof window.dmParentBridge?.open==='function')window.dmParentBridge.open(el,b);else location.assign('veli-paneli.html');return;}profileReturnPane=pane;close();window.dmProfileReturnPending=b.dataset.profile!=='logout';({shop:()=>window.magazaAc?.(),teacherSwitch:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();},certificates:()=>window.dmGraduations?.openLibrary(),papiAvatar:()=>window.dmPapiProfile?.open(),profile:()=>window.kisiselBilgilerAc?.(),daily:()=>window.sanaOzelTamEkranAc?.(),progress:()=>window.dmIlerlememAc?.(),badges:()=>window.dmBasarilarimAc?.(),teacher:()=>{if(!window.dmTeacherPortalMode&&name.toLowerCase()!=='teacher'){window.dmTeacherPortal?.openLogin();return;}if(typeof window.ogretmenPaneliAc==='function')window.ogretmenPaneliAc();else window.yoToast?.('Öğretmen paneli yüklenemedi.');},exam:()=>{if(typeof window.seviyeTestAc==='function')window.seviyeTestAc();else window.sanaOzelTamEkranAc?.();},repeat:()=>{if(typeof window.yoZkAc==='function')window.yoZkAc();else window.sanaOzelTamEkranAc?.();},route:()=>window.dmMemberExperience?.chooseRoute(true),safety:()=>window.dmSocialSafety?.help(),settings:()=>window.dmHesapAyarlariAc?.(),help:()=>window.yardimAc?.(),switchAccount:()=>window.dmHesapDegistirAc?.(),logout:()=>{if(window.confirm('Çıkış yapmak istiyor musun?'))window.cikisYap?.();},pro:()=>window.DMSatis?.planlar?.('profil'),teacherPanel:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();window.dmTeacherPortal?.openLogin?.();}})[b.dataset.profile]?.();};
 el.onkeydown=e=>{if(e.target.closest('#dmProfileParentCode'))return;if(e.key==='Escape'){e.preventDefault();if(pane==='account'){pane='main';paint();}else{close();last.focus();}}if(e.key==='Tab'){const buttons=[...el.querySelectorAll('button, input, a[href]')].filter(b=>!b.disabled&&b.getClientRects().length),i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}};
 document.body.append(el);placeProfileDock(nav);paint();nav.querySelectorAll('.bn-item').forEach(b=>b.classList.toggle('active',b===last));last.setAttribute('aria-expanded','true');syncProfileDock();
};



// Return to the profile menu after closing a profile sub-screen.
window.dmProfileDismiss=function(){if(window.dmViewHistory?.isDirect()||!window.dmProfileReturnPending)return;if(window.dmViewHistory?.hasReturn()||document.querySelector('.dm-member-overlay:not([data-dm-nav-suspended]),.rt-overlay:not([data-dm-nav-suspended]),.dc-fullscreen-overlay.active:not(#tab-dunya):not(#tab-aktiviteler):not(#tab-derscalis):not(#tab-meduakis):not(#tab-magaza)'))return;window.dmProfileReturnPending=false;window.dmProfileMenuGeriDon();};
window.dmProfileMenuGeriDon=function(pane=profileReturnPane){
  window.dmProfileReturnPending=false;
  window.dcTumTamEkranlariKapat?.();
  restorePrimary();
  document.getElementById('rtProfileBackdrop')?.remove();
  requestAnimationFrame(()=>{
    if(!document.getElementById('rtProfileBackdrop'))window.dmProfileMenuAc?.(pane);
  });
};

function decorate(){const nav=document.getElementById('bottomNavMobile');if(!nav)return;
 // Older saved pages still include tab-profil instead of the new profile-menu destination.
 let profile=nav.querySelector('[data-ekran="tab-profile-menu"]');
 if(!profile){profile=nav.querySelector('[data-ekran="tab-profil"]');if(profile)profile.dataset.ekran='tab-profile-menu';}
 if(!profile){profile=document.createElement('button');profile.type='button';profile.className='bn-item';profile.dataset.ekran='tab-profile-menu';profile.innerHTML='<span class="bn-icon"></span><span class="bn-label">Profil</span>';nav.append(profile);}
 if(window.dmTeacherPortalMode&&!nav.querySelector('[data-ekran="tab-teacher-portal"]')){const b=document.createElement('button');b.type='button';b.className='bn-item';b.dataset.ekran='tab-teacher-portal';b.innerHTML='<span class="bn-icon"><img class="tp-nav-image" src="route-assets/teacher.svg" alt=""></span><span class="bn-label">Öğretmen Paneli</span>';b.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();window.ogretmenPaneliAc?.();},true);nav.append(b);}
 if(!window.dmTeacherPortalMode&&!nav.querySelector('[data-ekran="tab-duel-home"]')){
  const button=document.createElement('button');
  button.type='button';button.className='bn-item';button.dataset.ekran='tab-duel-home';
  button.innerHTML='<span class="bn-icon"></span><span class="bn-label">Düello</span>';
  nav.append(button);
 }
 if(!window.dmTeacherPortalMode&&!nav.querySelector('[data-ekran="tab-rankings"]')){
  const button=document.createElement('button');button.type='button';button.className='bn-item';
  button.dataset.ekran='tab-rankings';button.innerHTML='<span class="bn-icon"></span><span class="bn-label">Sıralamam</span>';nav.append(button);
 }
 const expected=new Set(layout.map(x=>x[0]));
 nav.querySelectorAll('.bn-item[data-ekran]').forEach(b=>{if(!expected.has(b.dataset.ekran))b.remove();});
 const current=[...nav.querySelectorAll('.bn-item[data-ekran]')].map(b=>b.dataset.ekran);if(current.join('|')!==layout.map(x=>x[0]).filter(id=>current.includes(id)).join('|')){for(const [id] of layout){const b=nav.querySelector('[data-ekran="'+id+'"]');if(b)nav.append(b);}}

 nav.querySelectorAll('[data-bc="profil"]').forEach(b=>b.remove());for(const [id,label,icon] of layout){const b=nav.querySelector('[data-ekran="'+id+'"]');if(!b)continue;if(id!=='tab-profile-menu'||!b.dataset.membershipLabel)b.setAttribute('aria-label',label);const l=b.querySelector('.bn-label');if(l&&l.textContent!==label)l.textContent=label;const slot=b.querySelector('.bn-icon');const cell=layout.findIndex(x=>x[0]===id);if(slot&&!slot.querySelector('.dm-nav-art,.tp-nav-image'))slot.innerHTML='<span class="dm-nav-art" aria-hidden="true" style="background-position:'+(cell%3*50)+'% '+(cell<3?0:100)+'%"></span>';b.title=b.dataset.membershipLabel||label;if(id==='tab-duel-home'){b.removeAttribute('onclick');b.onclick=window.dmDuelHomeAc;}if(id==='tab-rankings'){b.onclick=()=>window.dmFriends?.showArena('ranking');}if(id==='tab-profile-menu'){b.removeAttribute('onclick');b.onclick=()=>window.dmTeacherPortalMode?window.dmProfileMenuAc():openQuickMenu(b);b.setAttribute('aria-haspopup','dialog');if(!b.hasAttribute('aria-expanded'))b.setAttribute('aria-expanded','false');}if(b.classList.contains('active'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
// The two character layers are requested only when the duel tab is opened.
const arenaPapis = ['blue','red'].map(side=>
 '<span class="dv-fighter dv-'+side+'" aria-hidden="true"><span class="dv-float"><img width="375" height="436" src="friends-assets/papi-'+side+'.webp" alt="" draggable="false" decoding="async"><i></i></span></span>'
).join('');
function animateDuelPick(event){
 const trigger=event.target.closest('.dm-dv3-inline-grid [data-pick],[data-duel="random-live"]');
 if(!trigger||trigger.disabled||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const page=event.currentTarget;
 for(const bird of page.querySelectorAll('.dv-fighter')){
  const dir=bird.classList.contains('dv-blue')?1:-1;
  bird.getAnimations?.().forEach(a=>a.cancel());
  bird.animate?.([
   {transform:'none'},
   {transform:'translateX('+(-dir*2)+'%)',offset:.18},
   {transform:'translate('+dir*6+'%,-2%)',offset:.44},
   {transform:'none'}
  ],{duration:370,easing:'ease-out'});
  bird.querySelector('i')?.animate?.([{opacity:.35},{opacity:1,transform:'scale(1.65)',offset:.36},{opacity:.2}],300);
 }
}
let duelEntryAudio;
function playDuelEntry() {
 try {
  duelEntryAudio ||= new Audio('friends-assets/duel-entry.wav');
  duelEntryAudio.currentTime = 0;
  duelEntryAudio.play()?.catch(() => {});
 } catch {
  // Audio is optional. Matchmaking starts even if playback is unavailable.
 }
}
// New duel modes register once here or via dmDuelShelf.register in their controller.
const duelShelf = new Map();
function registerDuelGame({id, label, shortLabel, art, icon, hue, teamPoints=false, launch}) {
 if(typeof id!=='string'||!/^[a-z0-9-]+$/.test(id)||typeof label!=='string'||!label.trim()||typeof launch!=='function')throw new TypeError('Düello oyunu için kimlik, ad ve başlatıcı gerekli.');
 const game={id,label:label.trim(),shortLabel:(shortLabel||label).trim(),art,icon,hue,teamPoints,launch};
 duelShelf.set(id,game);
 document.querySelectorAll('#dmDuelHome .dm-dv3-picker-list, #dmDuelHome .dm-dv3-inline-grid').forEach(shelf=>{
  const compact=shelf.classList.contains('dm-dv3-inline-grid');
  const previous=shelf.querySelector('[data-pick="'+id+'"]');
  const button=duelShelfButton(game,{compact});
  if(previous)previous.replaceWith(button);
  else shelf.append(button);
 });
}
window.dmDuelShelf={
 register:registerDuelGame,
 catalog:()=>Array.from(duelShelf.values(),({id,label,art,icon,hue,teamPoints})=>({id,label,art,icon,hue,teamPoints})),
 button:duelShelfButton,
 launch:(id,options)=>duelShelf.get(id)?.launch(options)
};

const startLiveDuel=(mode,options)=>{
 playDuelEntry();
 return window.dmLiveDuel?.startLive?.(mode||options?{...options,...(mode&&{mode})}:undefined);
};
const shelfArt='games-assets/voxel-v1/';
[
 {id:'live',label:'Canlı Quiz',shortLabel:'Canlı Quiz',art:'quiz',icon:'?',hue:271,teamPoints:true,launch:options=>startLiveDuel(null,options)},
 {id:'race',label:'Canlı Yarış',shortLabel:'Canlı Yarış',art:'yaris',icon:'🏎️',hue:197,teamPoints:true,launch:options=>window.dmWordRace?.start?.(options)},
 {id:'sapan',label:'Sapan Düellosu',shortLabel:'Sapan',art:'sapan-vs',icon:'Y',hue:42,teamPoints:true,launch:options=>window.dmSapanDuel?.start?.(options)},
 {id:'sentence-race',label:'Ralli Yap',shortLabel:'Ralli Yap',art:'ralli',icon:'🏁',hue:135,teamPoints:true,launch:options=>startLiveDuel('race',options)},
 {id:'snow',label:'Papi Kartopu Düellosu',shortLabel:'Kartopu',art:'kar-vs',icon:'❄️',hue:190,teamPoints:true,launch:options=>startLiveDuel('snow',options)},
 {id:'fish',label:'Papi Balık Düellosu',shortLabel:'Balık',art:'balik-duello',icon:'🐟',hue:323,teamPoints:true,launch:options=>startLiveDuel('fish',options)},
 {id:'gallop',label:'Papi Dörtnala Düellosu',shortLabel:'Dörtnala',art:'at-vs',icon:'🏇',hue:18,teamPoints:true,launch:options=>startLiveDuel('gallop',options)},
 {id:'kafa',label:'Papi Kafa Kupası Düellosu',shortLabel:'Kafa Kupası',art:'kafa-vs',icon:'⚽',hue:174,teamPoints:true,launch:options=>startLiveDuel('kafa',options)}
].forEach(game=>registerDuelGame({...game,art:shelfArt+game.art+'.webp'}));

let lastRandomGame='';
function randomDuel(){
 const games=[...duelShelf.values()].filter(g=>g.id==='race'?window.dmWordRace?.start:g.id==='sapan'?window.dmSapanDuel?.start:['live','sentence-race','snow','fish','gallop','kafa'].includes(g.id)?window.dmLiveDuel?.startLive:true);
 const pool=games.length>1?games.filter(g=>g.id!==lastRandomGame):games;
 if(!pool.length)return window.yoToast?.('Düellolar yükleniyor. Tekrar dene.');
 const game=pool[Math.floor(Math.random()*pool.length)];
 lastRandomGame=game.id;
 return game.launch();
}
function duelShelfButton(game, {compact=false}={}) {
 const button=document.createElement('button');
 button.type='button';
 button.className=compact?'dm-dv3-shelf-game is-inline':'dm-dv3-shelf-game';
 button.dataset.pick=game.id;
 button.setAttribute('aria-label',game.label);
 button.title=game.label;
 const hue=Number.isFinite(game.hue)?game.hue:[...game.id].reduce((hash,c)=>(hash*31+c.charCodeAt(0))%360,0);
 button.style.setProperty('--duel-game-hue',hue);
 const emblem=document.createElement('span');
 emblem.className='dm-dv3-shelf-emblem';
 emblem.setAttribute('aria-hidden','true');
 emblem.textContent=game.icon||game.label.split(/\s+/).slice(0,2).map(word=>[...word][0]).join('').toLocaleUpperCase('tr-TR');
 if(game.art){
  const image=document.createElement('img');
  image.alt='';
  image.addEventListener('error',()=>image.remove(),{once:true});
  image.src=game.art;
  emblem.append(image);
 }
 const label=document.createElement('b');
 label.textContent=compact?(game.shortLabel||game.label):game.label;
 button.append(emblem,label);
 return button;
}

function openFightPicker(home,anchor) {
 if(home.querySelector('.dm-dv3-picker'))return;
 const picker=document.createElement('dialog');
 picker.className='dm-dv3-picker';
 picker.setAttribute('aria-labelledby','dmDv3PickerTitle');
 picker.innerHTML=`<header><div class="dm-dv3-picker-head"><span class="dm-dv3-picker-dot" aria-hidden="true"></span><h3 id="dmDv3PickerTitle">Hangi oyunda savaşalım?</h3></div><button type="button" class="dm-dv3-picker-close" data-picker-close aria-label="Kapat">${shortcutCloseSvg}</button></header>
    <p class="dm-dv3-picker-sub">10 saniyede rakip bulunamazsa Papi ile başlar.</p>
    <div class="dm-dv3-picker-list"></div>`;
 picker.querySelector('.dm-dv3-picker-list').append(...Array.from(duelShelf.values(),duelShelfButton));
 const dismiss=()=>{
  picker.close();
  picker.remove();
  window.dmViewHistory?.leave?.(picker);
  if(!home.hidden)anchor?.focus({preventScroll:true});
 };
 picker.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
 picker.addEventListener('click',event=>{
  if(event.target.closest('[data-picker-close]')){dismiss();return;}
  if(event.target===picker){
   const box=picker.getBoundingClientRect();
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dismiss();
   return;
  }
  const game=duelShelf.get(event.target.closest('[data-pick]')?.dataset.pick);
  if(game){dismiss();game.launch();}
 });
 home.append(picker);
 picker.showModal();
 window.dmViewHistory?.track?.(picker,{parent:null,close:dismiss});
}
window.dmDuelHomeAc=function(){
 if(window.dmTeacherPortalMode)return;
 let el=document.getElementById('dmDuelHome');
 if(!el){
  el=document.createElement('section');el.id='dmDuelHome';el.className='dm-duel-page dm-duel-v3';el.setAttribute('aria-label','Düello arenası');
  el.innerHTML=`<div class="dm-dv3-inner" data-duel-home-content>
   <header class="dm-dv3-head">
    <h2>Düello</h2>
    <button type="button" class="dm-dv3-history" data-duel="history">Geçmiş düellolar ${shortcutChevronSvg}</button>
   </header>
   <div class="dm-dv3-arena-hero dv-showdown">
    ${arenaPapis}
    <div class="dm-dv3-hero-top">
     <div class="dm-dv3-arena-title-wrap">
      <div class="dm-dv3-arena-head"><span class="dm-dv3-arena-dot" aria-hidden="true"></span><p class="dm-dv3-tagline">Hangi oyunda savaşalım?</p></div>
      <p class="dm-dv3-arena-sub">10 saniyede rakip bulunmazsa Papi ile başlar.</p>
     </div>
    </div>
    <div class="dm-dv3-inline-grid-wrap">
     <div class="dm-dv3-inline-grid" role="group" aria-label="Düello oyunları"></div>
    </div>
   </div>
   <div class="dm-dv3-action-row">
    <div class="dm-dv3-cta-wrap is-random">
     <button type="button" class="dm-dv3-cta" data-duel="random-live">
      <span class="dm-dv3-cta-shine" aria-hidden="true"></span>
      <span class="dm-dv3-cta-gloss" aria-hidden="true"></span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/></svg>
      <span class="dm-dv3-cta-text">Rastgele Düello</span>
     </button>
     <svg class="dm-dv3-sparkle dm-dv3-sparkle-a" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg>
     <svg class="dm-dv3-sparkle dm-dv3-sparkle-b" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg>
     <svg class="dm-dv3-sparkle dm-dv3-sparkle-c" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg>
    </div>
    <button type="button" class="dm-dv3-card dm-dv3-friend is-compact" data-duel="friend" aria-haspopup="dialog" aria-expanded="false">
     <span class="dm-dv3-friend-left">
      <span class="dm-dv3-badge is-friend" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>
      <span class="dm-dv3-copy"><b>Arkadaşına meydan oku</b></span>
     </span>
    </button>
   </div>
   <section class="dm-dv3-ranking" aria-labelledby="dmDuelRankingTitle">
    <header><h3 id="dmDuelRankingTitle"><svg aria-hidden="true"><use href="friends-assets/icons.svg#trophy"></use></svg>Düello Sıralaması</h3>
    <button type="button" data-duel="ranking">Tümünü gör ${shortcutChevronSvg}</button></header>
    <div data-duel-ranking-preview aria-live="polite">Sıralama yükleniyor…</div>
   </section>
  </div>`;
  el.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)animateDuelPick(e)},{passive:true});
  el.addEventListener('click',e=>{if(!e.detail)animateDuelPick(e)});
  const inlineGrid=el.querySelector('.dm-dv3-inline-grid');
  if(inlineGrid)inlineGrid.append(...Array.from(duelShelf.values(),game=>duelShelfButton(game,{compact:true})));
  el.addEventListener('click',e=>{
   const picked=e.target.closest('.dm-dv3-inline-grid [data-pick]')?.dataset.pick;
   if(picked){
    const game=duelShelf.get(picked);
    if(game)game.launch();
    return;
   }
   const action=e.target.closest('[data-duel]')?.dataset.duel;
   if(action==='choose-live'){openFightPicker(el,e.target.closest('button'));return;}
   if(action==='random-live')return randomDuel();
   const anchor=e.target.closest('button');
   if(action==='ranking'){window.dmDuelRankingOpen?.(anchor);return;}
   if(action==='friend'){
    if(window.dmWordRace)window.dmWordRace.choose('friend',anchor);
    else window.dmFriends?.chooseDuelFriend?.(anchor);
   }
   if(action==='history')window.dmNotificationCenter?.openDuelHistory?.(e.target.closest('button'));
  });
  document.body.append(el);
 }
 el.hidden=false;
 if (!duelEntryAudio) {
  try {
   duelEntryAudio = new Audio('friends-assets/duel-entry.wav');
   duelEntryAudio.preload = 'auto';
  } catch {}
 }
 syncDuelDock();
 document.querySelectorAll('#bottomNavMobile .bn-item').forEach(b=>{const yes=b.dataset.ekran==='tab-duel-home';b.classList.toggle('active',yes);if(yes)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 window.dmDuelRanking?.load();
};
window.dmDuelHomeClose=function(){window.dmNotificationCenter?.closeSecondary?.();const el=document.getElementById('dmDuelHome');if(el&&!el.hidden){el.hidden=true;const picker=el.querySelector('.dm-dv3-picker');if(picker){picker.close();picker.remove();window.dmViewHistory?.leave?.(picker);}document.dispatchEvent(new Event('dm:duel-home-close'));}};
document.addEventListener('click',e=>{const tab=e.target.closest('#bottomNavMobile [data-ekran]');if(tab&&!['tab-duel-home','tab-profile-menu'].includes(tab.dataset.ekran))window.dmDuelHomeClose();},true);
window.dmOpenGamesHome=function(){
 const btn=document.querySelector('#bottomNavMobile [data-ekran="tab-aktiviteler"]');if(btn){btn.click();return true;}return false;
};

document.addEventListener('click',e=>{if(!e.isTrusted)return;const b=e.target.closest('#bottomNavMobile [data-ekran]');if(!b||b.disabled||b.classList.contains('active')||b.getAttribute('aria-disabled')==='true')return;if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;try{navigator.vibrate?.(20);}catch{}},true);
decorate();const nav=document.getElementById('bottomNavMobile');if(nav){const syncDock=()=>{syncProfileDock();syncDuelDock();};if(window.ResizeObserver)new ResizeObserver(syncDock).observe(nav);window.addEventListener('resize',syncDock);new MutationObserver(decorate).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-ekran']});nav.addEventListener('click',e=>{const b=e.target.closest('[data-ekran]');if(b&&b.dataset.ekran!=='tab-profile-menu'){window.dmProfileReturnPending=false;close();}});}
document.addEventListener('dm:logout',()=>{close(false);window.dmDuelHomeClose();try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('dm.swr.duel-stats.v1:'))localStorage.removeItem(k);}}catch{}});
document.addEventListener('dm:login',()=>{window.dmDuelHomeClose();window.dmProfileReturnPending=false;primaryId=window.dmTeacherPortalMode?'tab-aktiviteler':'tab-dunya';close(false);});
document.addEventListener('click',e=>{
 if(!window.dmProfileReturnPending||e.target.closest('#rtProfileBackdrop,.dm-teacher-child,#dmWordReview,#dmPlacementExam'))return;
 const button=e.target.closest('button');if(!button||!button.matches('.kb-x,.cog-x,.dm-account-close,.dm-switch-close,#dmSwitchClose,.game-close-btn,.dc-exit-btn,.dm-profile-back,.yo-kapat,[aria-label*="kapat" i],[aria-label="Kapat"]'))return;
 setTimeout(()=>window.dmProfileDismiss?.(),0);
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&window.dmProfileReturnPending&&!document.querySelector('#rtProfileBackdrop,.dm-member-overlay,.dm-teacher-child'))setTimeout(()=>window.dmProfileDismiss?.(),0);});
// Keep installed PWA clients updated without requiring account logout.
if('serviceWorker' in navigator){
 let updating=false,lastCheck=0;
 const check=async()=>{if(document.hidden||updating||Date.now()-lastCheck<60000)return;updating=true;lastCheck=Date.now();try{const reg=await navigator.serviceWorker.getRegistration();await reg?.update();}catch(e){console.warn('PWA güncellemesi kontrol edilemedi',e);}finally{updating=false}};
 window.addEventListener('pageshow',check);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 setTimeout(check,2500);
 // The active worker serves future requests; don't restart the full app automatically.
 // Users can apply the new page version with their next normal refresh.
}
})();

