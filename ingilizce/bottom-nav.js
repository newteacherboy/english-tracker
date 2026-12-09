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
const quickLinks=[
 ['Mağaza',()=>window.magazaAc?.(),'shop',''],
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
 backdrop.className='dm-student-shortcuts';
 backdrop.innerHTML='<section class="dm-shortcut-sheet" role="dialog" aria-modal="true" aria-labelledby="dmShortcutTitle">'+
  '<header><div class="dm-shortcut-head"><span class="dm-shortcut-dot" aria-hidden="true"></span><h2 id="dmShortcutTitle">Kısayollar</h2></div><button type="button" data-shortcut-close aria-label="Kısayolları kapat">'+shortcutCloseSvg+'</button></header>'+
  '<div class="dm-shortcut-list">'+quickLinks.map(([label,,tone,badge],index)=>'<button type="button" data-shortcut="'+index+'" data-shortcut-tone="'+tone+'"><span class="dm-shortcut-badge" aria-hidden="true">'+(shortcutSvgs[tone]||'')+'</span><span class="dm-shortcut-label">'+label+(badge?'<em class="dm-shortcut-pill">'+badge+'</em>':'')+'</span><b class="dm-shortcut-arrow" aria-hidden="true">'+shortcutChevronSvg+'</b></button>').join('')+'</div></section>';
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
 ['İlerlemem','progress'],['Başarılarım','badges'],['Karnelerim','certificates'],['Ödevlerim','daily']
];
const accountItems=[['Profilim','Kişisel bilgilerimi düzenle','profile',0],['Ayarlar','Uygulama tercihlerini yönet','settings',1],['Hesap Değiştir','Farklı bir hesapla devam et','switchAccount',2],['Yardım ve Destek','Sık sorulan sorular ve iletişim','help',3],['Güvenlik ve Bildirimlerim','Hesap güvenliği ve bildirim ayarları','safety',4],['Öğretmen Paneli','Öğretmen araçlarına erişim','teacher',5],['Çıkış Yap','Güvenli bir şekilde çıkış yap','logout',7]];
const centreArt=(name,cell)=>'<i class="au-art au-'+name+'" style="--au-x:'+(cell%3*50)+'%;--au-y:'+Math.floor(cell/3)*50+'%" aria-hidden="true"></i>';
const profileIcons=['progress','badges','certificates','daily','teacherPanel','parentSwitch','teacherSwitch','support','papi'];
function profileIcon(action){
 const cell=profileIcons.indexOf(action);
 return '<i class="pa-card-icon" aria-hidden="true" style="background-position:'+cell%3*50+'% '+Math.floor(cell/3)*50+'%"></i>';
}
function paintProfileCards(level,xp,progress,closeButton,hasTeacher){
 const levelXp=Math.max(0,xp-(progress?.start||0)).toLocaleString('tr-TR');
 const goalXp=Math.max(1,(progress?.next||40)-(progress?.start||0)).toLocaleString('tr-TR');
 const progressLabel=progress?.next===null?'En yüksek seviye':levelXp+' / '+goalXp+' XP';
 const ratio=Math.max(0,Math.min(1,Number(progress?.ratio)||0));
 const teacherAttrs=hasTeacher?'':' disabled aria-disabled="true" title="Öğretmen hesabı bağlı değil"';
 return `<header class="pa-hero">
   <span class="pa-hero-papi" aria-hidden="true">${profileIcon('papi')}</span>
   <div class="pa-hero-copy"><h2 id="rtProfileTitle">Benim Merkezim</h2></div>
   <div class="pa-toolbar">${closeButton}</div>
  </header>
  <div class="pa-body">
   <div class="pa-user">
    <div class="pa-portrait">
     <div class="pa-avatar-frame">
      <span class="pa-avatar" aria-hidden="true"></span>
      <button type="button" class="pa-edit" data-profile="profile" aria-label="Profilimi düzenle">✎</button>
     </div>
    </div>
    <div class="pa-user-copy"><div class="pa-name-row"><strong></strong><small class="pa-level"><span aria-hidden="true">★</span> Seviye ${level}</small></div>
     <div class="pa-xp-track" role="progressbar" aria-label="Seviye ilerlemen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ratio*100)}" style="--pa-progress:${ratio*100}%"><span class="pa-xp-fill"></span><b class="pa-xp-row">${progressLabel}</b></div>
    </div>
   </div>
   <div class="pa-grid">${centreItems.map(([label,action])=>`<button type="button" data-profile="${action}">${profileIcon(action)}<span><b>${label}</b></span></button>`).join('')}</div>
   <div class="dm-profile-shop-row">
    <button type="button" data-profile="teacherPanel">${profileIcon('teacherPanel')}<b>Öğretmen Paneli</b><em aria-hidden="true">›</em></button>
    <button type="button" data-profile="parentSwitch" aria-haspopup="dialog" aria-expanded="false" aria-controls="dmProfileParentCode">${profileIcon('parentSwitch')}<b>Veli Hesabına Geç</b><em aria-hidden="true">›</em></button>
    <button type="button" data-profile="teacherSwitch"${teacherAttrs}>${profileIcon('teacherSwitch')}<b>Öğretmen Hesabına Geç</b><em aria-hidden="true">›</em></button>
   </div>
  </div>
  <div class="dm-profile-shop-row pa-support-row">
   <button type="button" class="au-account-entry" data-centre="account">${profileIcon('support')}<b>Hesap ve Destek</b><em aria-hidden="true">›</em></button>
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
  const accountPane='<button class="au-back" type="button" data-centre="back">‹ Benim Merkezim</button>'+
   '<header class="au-account-head">'+centreArt('center-icons',8)+'<h2 id="rtProfileTitle">Hesap ve Destek</h2><p>Tüm hesap işlemlerin ve destek seçeneklerin burada!</p></header>'+
   '<div class="rt-profile-grid au-centre-grid">'+accountItems.map(([label,note,action,cell])=>
    '<button type="button" data-profile="'+action+'">'+centreArt('account-icons',cell)+'<span><b>'+label+'</b><small>'+note+'</small></span><em aria-hidden="true">›</em></button>'
   ).join('')+'</div>';
  const hasTeacher=Boolean(window.dmTeacherSwitch?.available?.()||window.dmTeacherPortalMode||name.toLowerCase()==='teacher');
  el.innerHTML='<section class="rt-profile au-centre '+(account?'au-account':'pa-reference pa-cards')+
   '" role="dialog" aria-modal="true" aria-labelledby="rtProfileTitle">'+
   (account?closeButton+accountPane:paintProfileCards(level,xp,progress,closeButton,hasTeacher))+'</section>';
  const themeButton=window.dmDayNightTheme?.createButton();
  if(themeButton)el.querySelector(account?'.rt-profile':'.pa-toolbar').prepend(themeButton);
  if(!account){el.querySelector('.pa-user strong').textContent=name;const avatar=el.querySelector('.pa-avatar');const art=window.karakterSvg?.(name,88);if(art)avatar.innerHTML=art;else avatar.innerHTML='<img src="route-assets/papi-profile.png" alt="">';window.dmMemberAvatar?.bind(avatar,name);}
  window.dmTeacherWorkspace?.paintBadge();el.querySelector(account?'.au-back':'.rt-close').focus({preventScroll:true});
 }
 el.onclick=e=>{if(e.target===el||e.target.closest('.rt-close')){close();last.focus();return;}const local=e.target.closest('[data-centre]');if(local){pane=local.dataset.centre==='account'?'account':'main';paint();return;}const b=e.target.closest('[data-profile]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;if(b.dataset.profile==='parentSwitch'){if(typeof window.dmParentBridge?.open==='function')window.dmParentBridge.open(el,b);else location.assign('veli-paneli.html');return;}profileReturnPane=pane;close();window.dmProfileReturnPending=b.dataset.profile!=='logout';({shop:()=>window.magazaAc?.(),teacherSwitch:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();},certificates:()=>window.dmGraduations?.openLibrary(),profile:()=>window.kisiselBilgilerAc?.(),daily:()=>window.sanaOzelTamEkranAc?.(),progress:()=>window.dmIlerlememAc?.(),badges:()=>window.dmBasarilarimAc?.(),teacher:()=>{if(!window.dmTeacherPortalMode&&name.toLowerCase()!=='teacher'){window.dmTeacherPortal?.openLogin();return;}if(typeof window.ogretmenPaneliAc==='function')window.ogretmenPaneliAc();else window.yoToast?.('Öğretmen paneli yüklenemedi.');},exam:()=>{if(typeof window.seviyeTestAc==='function')window.seviyeTestAc();else window.sanaOzelTamEkranAc?.();},repeat:()=>{if(typeof window.yoZkAc==='function')window.yoZkAc();else window.sanaOzelTamEkranAc?.();},route:()=>window.dmMemberExperience?.chooseRoute(true),safety:()=>window.dmSocialSafety?.help(),settings:()=>window.dmHesapAyarlariAc?.(),help:()=>window.yardimAc?.(),switchAccount:()=>window.dmHesapDegistirAc?.(),logout:()=>{if(window.confirm('Çıkış yapmak istiyor musun?'))window.cikisYap?.();},pro:()=>window.DMSatis?.planlar?.('profil'),teacherPanel:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();window.dmTeacherPortal?.openLogin?.();}})[b.dataset.profile]?.();};
 el.onkeydown=e=>{if(e.target.closest('#dmProfileParentCode'))return;if(e.key==='Escape'){e.preventDefault();if(pane==='account'){pane='main';paint();}else{close();last.focus();}}if(e.key==='Tab'){const buttons=[...el.querySelectorAll('button, input, a[href]')].filter(b=>!b.disabled&&b.getClientRects().length),i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}};
 document.body.append(el);placeProfileDock(nav);paint();nav.querySelectorAll('.bn-item').forEach(b=>b.classList.toggle('active',b===last));last.setAttribute('aria-expanded','true');syncProfileDock();
};



// Return to the profile menu after closing a profile sub-screen.
window.dmProfileDismiss=function(){if(window.dmViewHistory?.isDirect()||!window.dmProfileReturnPending)return;if(window.dmViewHistory?.hasReturn()||document.querySelector('.dm-member-overlay:not([data-dm-nav-suspended]),.rt-overlay:not([data-dm-nav-suspended]),.dc-fullscreen-overlay.active:not(#tab-dunya):not(#tab-aktiviteler):not(#tab-derscalis):not(#tab-meduakis):not(#tab-magaza)'))return;window.dmProfileReturnPending=false;window.dmProfileMenuGeriDon();};
window.dmProfileMenuGeriDon=function(){
  window.dmProfileReturnPending=false;
  window.dcTumTamEkranlariKapat?.();
  restorePrimary();
  document.getElementById('rtProfileBackdrop')?.remove();
  requestAnimationFrame(()=>{
    if(!document.getElementById('rtProfileBackdrop'))window.dmProfileMenuAc?.(profileReturnPane);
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
const duelArtIcon = name => `<svg class="dm-duel-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="friends-assets/icons.svg#${name}"></use></svg>`;
const duelChevron = duelArtIcon('chevron').replace('dm-duel-icon','dm-duel-chevron');
const duelStatIcon = name => '<span class="dm-duel-stat-icon dm-duel-stat-'+name+'" aria-hidden="true"></span>';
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
window.dmDuelHomeAc=function(){
 if(window.dmTeacherPortalMode)return;
 let el=document.getElementById('dmDuelHome');
 if(!el){
  el=document.createElement('section');el.id='dmDuelHome';el.className='dm-duel-page dm-duel-layout-b';el.setAttribute('aria-label','Düello arenası');
  el.innerHTML=`<div class="dm-duel-page-inner">
   <div class="dm-duel-arena">
    <div class="dm-duel-hero-stage">
     <div class="dm-duel-hero-copy">
      <h2>Düello</h2>
      <p>Rakibini bul,<br>XP kazan!</p>
     </div>
     <img class="dm-duel-hero-papi" src="friends-assets/duel-b-pointing.webp" width="400" height="430" alt="">
    </div>
    <div class="dm-duel-live-actions">
     <button type="button" class="dm-duel-quick dm-duel-b-battle" data-duel="live">
      <span class="dm-duel-b-ribbon" aria-hidden="true"></span><span class="dm-duel-b-crest" aria-hidden="true"></span>
      <span class="dm-duel-b-copy"><b>Canlı Düello</b><small>Rakip bul</small></span>
      <span class="dm-duel-b-arrow" aria-hidden="true">➜</span>
     </button>
     <button type="button" class="dm-duel-quick dm-duel-b-race" data-duel="race">
      <span class="dm-duel-b-game-art" aria-hidden="true"></span>
      <span class="dm-duel-b-copy"><b>Canlı Yarış</b><small>Rakip bul</small></span>
      <span class="dm-duel-b-arrow" aria-hidden="true">➜</span>
     </button>
     <button type="button" class="dm-duel-quick dm-duel-b-sapan" data-duel="sapan">
      <span class="dm-duel-b-game-art" aria-hidden="true"></span>
      <span class="dm-duel-b-copy"><b>Sapan Düellosu</b><small>Rakip bul</small></span>
      <span class="dm-duel-b-arrow" aria-hidden="true">➜</span>
     </button>
     <button type="button" class="dm-duel-quick dm-duel-b-sentence-race" data-duel="sentence-race">
      <span class="dm-duel-b-game-art" aria-hidden="true"></span>
      <span class="dm-duel-b-copy"><b>Cümle Yarışı</b><small>Rakip bul · İlk bitişe ulaş</small></span>
      <span class="dm-duel-b-arrow" aria-hidden="true">➜</span>
     </button>
    </div>
   </div>
   <div class="dm-duel-options">
    <button type="button" data-duel="friend" aria-haspopup="dialog" aria-expanded="false"><span class="dm-duel-option-icon" aria-hidden="true">${duelArtIcon('people')}</span><span class="dm-duel-option-copy"><b>Arkadaşına<br>Meydan Oku</b></span></button>
    <button type="button" data-duel="papi" aria-haspopup="dialog" aria-expanded="false"><span class="dm-duel-option-icon dm-duel-face" aria-hidden="true"></span><span class="dm-duel-option-copy"><b>Papi’ye<br>Karşı Meydan Oku</b></span></button>
   </div>
   <div class="dm-duel-stats-card">
    <div class="dm-duel-stats-head">
     <span class="dm-duel-stats-title">İstatistiklerin</span>
     <button type="button" class="dm-duel-history" data-duel="history">Geçmiş Düellolar ${duelChevron}</button>
    </div>
    <div class="dm-duel-personal" role="status">Düello istatistikleri yükleniyor…</div>
   </div>
  </div>`;
  el.addEventListener('click',e=>{
   const action=e.target.closest('[data-duel]')?.dataset.duel;
   if(action==='live'){
    playDuelEntry();
    window.dmLiveDuel?.startLive?.();
   }
   if(action==='race')window.dmWordRace?.start?.();
   if(action==='sentence-race'){
    playDuelEntry();
    window.dmLiveDuel?.startLive?.({mode:'race'});
   }
   const anchor=e.target.closest('button');
   if(action==='sapan')window.dmSapanDuel?.start();
   if(action==='papi'){
    if(window.dmWordRace)window.dmWordRace.choose('papi',anchor);
    else window.dmLiveDuel?.startPapi?.();
   }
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
 const owner=typeof aktifOgrenciAdi!=='undefined'?String(aktifOgrenciAdi||''):'';
 const normOwner=owner.trim().toLocaleLowerCase('tr');
 const target=el.querySelector('.dm-duel-personal');
 const renderDuelStats=me=>{
  if(!me){target.textContent='Düello istatistiklerin burada görünecek.';}
  else{target.innerHTML=[['win','Galibiyet',me.wins],['loss','Mağlubiyet',me.losses],['xp','Düello XP',me.duel_xp]].map(([icon,label,value])=>'<span class="dm-duel-stat">'+duelStatIcon(icon)+'<b>'+Number(value||0).toLocaleString('tr-TR')+'</b><small>'+label+'</small></span>').join('');}
 };
 const swrKey=normOwner?'dm.swr.duel-stats.v1:'+encodeURIComponent(normOwner):'';
 let hydrated=false;
 if(target.dataset.owner!==owner){
  target.dataset.owner=owner;
  try{
   const cached=swrKey&&typeof localStorage?.getItem==='function'?JSON.parse(localStorage.getItem(swrKey)||'null'):null;
   if(cached&&cached.v===1&&Date.now()-Number(cached.at||0)<600000){renderDuelStats(cached.me);hydrated=true;}
  }catch{}
  if(!hydrated)target.textContent='Düello istatistikleri yükleniyor…';
 }else{
  hydrated=Boolean(target.querySelector('.dm-duel-stat'));
 }
 const now=Date.now();
 if(hydrated&&window._dmDuelStatsCacheOwner===normOwner&&now-Number(window._dmDuelStatsCacheAt||0)<30000)return;
 const request=window.supabaseClient?.rpc?.('dm_duel_champions_v1',{p_limit:50});
 const current=()=>el.isConnected&&!el.hidden&&target.dataset.owner===owner&&String(typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi||'')===owner;
 const fail=()=>{if(current()&&!hydrated){target.textContent='İstatistikler şu anda yüklenemedi.';}};
 if(!request){fail();return;}
 request.then(({data,error})=>{
  if(error){fail();return;}
  if(!current())return;
  const rows=Array.isArray(data)?data:[];
  const myIndex=rows.findIndex(p=>String(p.player_name||'').trim().toLocaleLowerCase('tr')===normOwner);
  const me=myIndex>=0?rows[myIndex]:null;
  window._dmDuelStatsCacheOwner=normOwner;
  window._dmDuelStatsCacheAt=Date.now();
  try{if(swrKey&&typeof localStorage?.setItem==='function')localStorage.setItem(swrKey,JSON.stringify({v:1,at:Date.now(),me}));}catch{}
  renderDuelStats(me);
 }).catch(fail);

};
window.dmDuelHomeClose=function(){window.dmNotificationCenter?.closeSecondary?.();const el=document.getElementById('dmDuelHome');if(el&&!el.hidden){el.hidden=true;document.dispatchEvent(new Event('dm:duel-home-close'));}};
document.addEventListener('click',e=>{const tab=e.target.closest('#bottomNavMobile [data-ekran]');if(tab&&!['tab-duel-home','tab-profile-menu'].includes(tab.dataset.ekran))window.dmDuelHomeClose();},true);
window.dmOpenGamesHome=function(){
 const btn=document.querySelector('#bottomNavMobile [data-ekran="tab-aktiviteler"]');if(btn){btn.click();return true;}return false;
};

document.addEventListener('click',e=>{if(!e.isTrusted)return;const b=e.target.closest('#bottomNavMobile [data-ekran]');if(!b||b.disabled||b.classList.contains('active')||b.getAttribute('aria-disabled')==='true')return;if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;try{navigator.vibrate?.(20);}catch{}},true);
decorate();const nav=document.getElementById('bottomNavMobile');if(nav){const syncDock=()=>{syncProfileDock();syncDuelDock();};if(window.ResizeObserver)new ResizeObserver(syncDock).observe(nav);window.addEventListener('resize',syncDock);new MutationObserver(decorate).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-ekran']});nav.addEventListener('click',e=>{const b=e.target.closest('[data-ekran]');if(b&&b.dataset.ekran!=='tab-profile-menu'){window.dmProfileReturnPending=false;close();}});}
document.addEventListener('dm:logout',()=>{close(false);window.dmDuelHomeClose();window._dmDuelStatsCacheOwner='';window._dmDuelStatsCacheAt=0;try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('dm.swr.duel-stats.v1:'))localStorage.removeItem(k);}}catch{}});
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
