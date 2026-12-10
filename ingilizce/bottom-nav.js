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
const centreCardSvgs={
 progress:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
 badges:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
 certificates:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15h6"/><path d="M9 11h3"/></svg>',
 daily:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>',
 teacherPanel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
 parentSwitch:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>',
 switchAccount:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>',
 support:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>'
};
function paintProfileCards(level,xp,progress){
 const levelXp=Math.max(0,xp-(progress?.start||0)).toLocaleString('tr-TR');
 const goalXp=Math.max(1,(progress?.next||40)-(progress?.start||0)).toLocaleString('tr-TR');
 const progressLabel=progress?.next===null?'En yüksek seviye':levelXp+' / '+goalXp+' XP';
 const ratio=Math.max(0,Math.min(1,Number(progress?.ratio)||0));
 const stripItems=[['İlerlemem','progress'],['Başarılar','badges'],['Karneler','certificates'],['Ödevler','daily']];
 return `<div class="dm-bm-wrap dm-bm-exact">
  <header class="dm-bm-head">
   <h2 id="rtProfileTitle">Benim Merkezim</h2>
   <div class="pa-toolbar dm-bm-toolbar"></div>
  </header>
  <div class="pa-user dm-bm-profile">
   <span class="dm-bm-sp dm-bm-sp-a" aria-hidden="true">✦</span>
   <span class="dm-bm-sp dm-bm-sp-b" aria-hidden="true">✦</span>
   <div class="pa-portrait dm-bm-portrait">
    <div class="pa-avatar-frame dm-bm-avatar-box">
     <span class="pa-avatar" aria-hidden="true"></span>
     <button type="button" class="pa-edit dm-bm-edit" data-profile="profile" aria-label="Profilimi düzenle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
    </div>
   </div>
   <div class="pa-user-copy dm-bm-copy">
    <strong class="dm-bm-username"></strong>
    <span class="pa-level dm-bm-level"><span class="dm-bm-level-txt">★ Seviye ${level}</span></span>
    <div class="pa-xp-track dm-bm-xp-track" role="progressbar" aria-label="Seviye ilerlemen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ratio*100)}" style="--pa-progress:${ratio*100}%">
     <span class="pa-xp-fill dm-bm-xp-fill"></span>
    </div>
    <div class="dm-bm-xp-meta">${progressLabel}</div>
   </div>
  </div>
  <div class="dm-bm-strip">${stripItems.map(([label,action])=>`<button type="button" class="dm-bm-tile" data-profile="${action}"><span class="dm-bm-ico is-${action}" aria-hidden="true">${centreCardSvgs[action]}</span><b>${label}</b></button>`).join('')}</div>
  <div class="dm-bm-list">
   <button type="button" class="dm-bm-row" data-profile="teacherPanel"><span class="dm-bm-ico is-teacher" aria-hidden="true">${centreCardSvgs.teacherPanel}</span><b>Öğretmen Paneli</b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
   <button type="button" class="dm-bm-row" data-profile="parentSwitch" aria-haspopup="dialog" aria-expanded="false" aria-controls="dmProfileParentCode"><span class="dm-bm-ico is-parent" aria-hidden="true">${centreCardSvgs.parentSwitch}</span><b>Veli Hesabına Geç</b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
   <button type="button" class="dm-bm-row" data-profile="switchAccount"><span class="dm-bm-ico is-switch" aria-hidden="true">${centreCardSvgs.switchAccount}</span><b>Hesap Değiştir</b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
   <button type="button" class="dm-bm-row au-account-entry" data-centre="account"><span class="dm-bm-ico is-support" aria-hidden="true">${centreCardSvgs.support}</span><b>Hesap ve Destek</b><em class="dm-bm-chev" aria-hidden="true">${shortcutChevronSvg}</em></button>
  </div>
  <section data-friend-streaks></section>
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
   '<header class="au-account-head">'+centreArt('center-icons',8)+'<h2 id="rtProfileTitle">Hesap ve Destek</h2><p>Tüm hesap işlemlerin ve destek seçeneklerin burada!</p></header>'+
   '<div class="rt-profile-grid au-centre-grid">'+accountItems.map(([label,note,action,cell])=>
    '<button type="button" data-profile="'+action+'">'+centreArt('account-icons',cell)+'<span><b>'+label+'</b><small>'+note+'</small></span><em aria-hidden="true">›</em></button>'
   ).join('')+'</div>';
  el.innerHTML='<section class="rt-profile au-centre '+(account?'au-account':'pa-reference pa-cards dm-bm-sheet')+
   '" role="dialog" aria-modal="true" aria-labelledby="rtProfileTitle">'+
   (account?accountPane:paintProfileCards(level,xp,progress))+'</section>';
  const themeButton=window.dmDayNightTheme?.createButton();
  if(themeButton)el.querySelector(account?'.rt-profile':'.pa-toolbar')?.prepend(themeButton);
  if(!account){el.querySelector('.pa-user strong').textContent=name;const avatar=el.querySelector('.pa-avatar');const art=window.karakterSvg?.(name,88);if(art)avatar.innerHTML=art;else avatar.innerHTML='<img src="route-assets/papi-profile.png" alt="">';window.dmMemberAvatar?.bind(avatar,name);}
  if(!account)window.dmFriendStreaks?.mount(el.querySelector('[data-friend-streaks]'));
  window.dmTeacherWorkspace?.paintBadge();(el.querySelector(account?'.au-back':'.dm-bm-edit')||el.querySelector('button'))?.focus({preventScroll:true});
 }
 el.onclick=e=>{if(e.target===el||e.target.closest('.rt-close')){close();last.focus();return;}const local=e.target.closest('[data-centre]');if(local){pane=local.dataset.centre==='account'?'account':'main';paint();return;}const b=e.target.closest('[data-profile]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;if(b.dataset.profile==='parentSwitch'){if(typeof window.dmParentBridge?.open==='function')window.dmParentBridge.open(el,b);else location.assign('veli-paneli.html');return;}profileReturnPane=pane;close();window.dmProfileReturnPending=b.dataset.profile!=='logout';({shop:()=>window.magazaAc?.(),teacherSwitch:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();},certificates:()=>window.dmGraduations?.openLibrary(),profile:()=>window.kisiselBilgilerAc?.(),daily:()=>window.sanaOzelTamEkranAc?.(),progress:()=>window.dmIlerlememAc?.(),badges:()=>window.dmBasarilarimAc?.(),teacher:()=>{if(!window.dmTeacherPortalMode&&name.toLowerCase()!=='teacher'){window.dmTeacherPortal?.openLogin();return;}if(typeof window.ogretmenPaneliAc==='function')window.ogretmenPaneliAc();else window.yoToast?.('Öğretmen paneli yüklenemedi.');},exam:()=>{if(typeof window.seviyeTestAc==='function')window.seviyeTestAc();else window.sanaOzelTamEkranAc?.();},repeat:()=>{if(typeof window.yoZkAc==='function')window.yoZkAc();else window.sanaOzelTamEkranAc?.();},route:()=>window.dmMemberExperience?.chooseRoute(true),safety:()=>window.dmSocialSafety?.help(),settings:()=>window.dmHesapAyarlariAc?.(),help:()=>window.yardimAc?.(),switchAccount:()=>window.dmHesapDegistirAc?.(),logout:()=>{if(window.confirm('Çıkış yapmak istiyor musun?'))window.cikisYap?.();},pro:()=>window.DMSatis?.planlar?.('profil'),teacherPanel:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();window.dmTeacherPortal?.openLogin?.();}})[b.dataset.profile]?.();};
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
const duelV3PapiSvg = `<svg class="dm-dv3-papi" viewBox="20 15 360 355" aria-hidden="true">
 <defs>
  <radialGradient id="dmDv3Body" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#5FE3D5"/><stop offset=".55" stop-color="#22BFB2"/><stop offset="1" stop-color="#128E8F"/></radialGradient>
  <linearGradient id="dmDv3Wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1DAFA6"/><stop offset=".7" stop-color="#1688A3"/><stop offset="1" stop-color="#6A47E8"/></linearGradient>
  <linearGradient id="dmDv3Crest" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5B33D6"/><stop offset="1" stop-color="#A47CFF"/></linearGradient>
  <linearGradient id="dmDv3Beak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC14D"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient>
  <radialGradient id="dmDv3Belly" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#D4FFF6"/><stop offset="1" stop-color="#8FE8DA"/></radialGradient>
  <linearGradient id="dmDv3Blade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E2E8F0"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>
  <linearGradient id="dmDv3Hilt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE066"/><stop offset="1" stop-color="#D97706"/></linearGradient>
 </defs>
 <g opacity="0.96">
  <g transform="translate(200, 195) rotate(-42) translate(-200, -195)">
   <path d="M200 12 L218 46 L213 284 L187 284 L182 46 Z" fill="url(#dmDv3Blade)" stroke="#64748B" stroke-width="3"/>
   <line x1="200" y1="28" x2="200" y2="276" stroke="#FFFFFF" stroke-width="4" opacity=".9"/>
   <rect x="166" y="278" width="68" height="16" rx="7" fill="url(#dmDv3Hilt)" stroke="#92400E" stroke-width="2.5"/>
   <rect x="191" y="294" width="18" height="44" rx="5" fill="#7F1D1D" stroke="#450A0A" stroke-width="2"/>
   <circle cx="200" cy="346" r="12" fill="url(#dmDv3Hilt)" stroke="#92400E" stroke-width="2.5"/>
  </g>
  <g transform="translate(200, 195) rotate(42) translate(-200, -195)">
   <path d="M200 12 L218 46 L213 284 L187 284 L182 46 Z" fill="url(#dmDv3Blade)" stroke="#64748B" stroke-width="3"/>
   <line x1="200" y1="28" x2="200" y2="276" stroke="#FFFFFF" stroke-width="4" opacity=".9"/>
   <rect x="166" y="278" width="68" height="16" rx="7" fill="url(#dmDv3Hilt)" stroke="#92400E" stroke-width="2.5"/>
   <rect x="191" y="294" width="18" height="44" rx="5" fill="#7F1D1D" stroke="#450A0A" stroke-width="2"/>
   <circle cx="200" cy="346" r="12" fill="url(#dmDv3Hilt)" stroke="#92400E" stroke-width="2.5"/>
  </g>
 </g>
 <g stroke="#FFD43B" stroke-width="9" stroke-linecap="round" fill="none"><path d="M174 340 l-10 18 M174 340 l0 20 M174 340 l10 18"/><path d="M226 340 l-10 18 M226 340 l0 20 M226 340 l10 18"/></g>
 <path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z" fill="#6236D9"/>
 <path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z" fill="#6236D9"/>
 <path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z" fill="url(#dmDv3Crest)"/>
 <path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z" fill="url(#dmDv3Body)"/>
 <path d="M200 236 C 242 236, 264 268, 260 302 C 256 332, 232 344, 200 344 C 168 344, 144 332, 140 302 C 136 268, 158 236, 200 236 Z" fill="url(#dmDv3Belly)"/>
 <ellipse cx="200" cy="192" rx="80" ry="48" fill="#C9FFF4" opacity=".5"/>
 <path d="M113 156 C 154 140, 246 140, 287 156 L 291 178 C 248 164, 152 164, 109 178 Z" fill="#1E1B2E"/>
 <polygon points="200,145 212,158 200,171 188,158" fill="#FFD43B"/>
 <g><ellipse cx="168" cy="194" rx="23" ry="23" fill="#fff"/><circle cx="172" cy="196" r="12" fill="#1B1F3B"/><circle cx="176" cy="191" r="4.2" fill="#fff"/><path d="M140 170 L 194 187 L 194 166 L 140 166 Z" fill="#1FB3A6"/></g>
 <g><ellipse cx="232" cy="194" rx="23" ry="23" fill="#fff"/><circle cx="228" cy="196" r="12" fill="#1B1F3B"/><circle cx="232" cy="191" r="4.2" fill="#fff"/><path d="M260 170 L 206 187 L 206 166 L 260 166 Z" fill="#1FB3A6"/></g>
 <path d="M140 170 L 191 188" stroke="#3B1E9C" stroke-width="10" stroke-linecap="round"/>
 <path d="M260 170 L 209 188" stroke="#3B1E9C" stroke-width="10" stroke-linecap="round"/>
 <path d="M181 213 C 188 204, 212 204, 219 213 C 226 226, 218 244, 200 253 C 182 244, 174 226, 181 213 Z" fill="url(#dmDv3Beak)"/>
 <path d="M118 208 C 78 196, 62 224, 72 258 C 78 274, 102 276, 112 260 C 122 244, 126 224, 118 208 Z" fill="url(#dmDv3Wing)"/>
 <path d="M282 208 C 322 196, 338 224, 328 258 C 322 274, 298 276, 288 260 C 278 244, 274 224, 282 208 Z" fill="url(#dmDv3Wing)"/>
</svg>`;
const duelV3StatSvgs = {
 win: '<svg class="dm-dv3-stat-win" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
 loss: '<svg class="dm-dv3-stat-loss" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
 xp: '<svg class="dm-dv3-stat-xp" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 18 3 22 9 12 22 2 9 6 3" fill="currentColor" fill-opacity=".18"/><path d="M2 9h20M12 22 8 9l4-6 4 6-4 13Z"/></svg>'
};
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
  el=document.createElement('section');el.id='dmDuelHome';el.className='dm-duel-page dm-duel-v3';el.setAttribute('aria-label','Düello arenası');
  el.innerHTML=`<div class="dm-dv3-inner">
   <header class="dm-dv3-head">
    <h2>Düello</h2>
    <button type="button" class="dm-dv3-history" data-duel="history">Geçmiş düellolar ${shortcutChevronSvg}</button>
   </header>
   <div class="dm-dv3-hero">
    <div class="dm-dv3-hero-top">
     <div>
      <span class="dm-dv3-kicker">Hazır mısın?</span>
      <p class="dm-dv3-tagline">Rakibini bul,<br>XP kazan!</p>
     </div>
     ${duelV3PapiSvg}
    </div>
    <div class="dm-dv3-cta-wrap">
     <button type="button" class="dm-dv3-cta" data-duel="choose-live" aria-haspopup="dialog">
      <span class="dm-dv3-cta-shine" aria-hidden="true"></span>
      <span class="dm-dv3-cta-gloss" aria-hidden="true"></span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/></svg>
      <span class="dm-dv3-cta-text">Rakip Bul</span>
     </button>
     <svg class="dm-dv3-sparkle dm-dv3-sparkle-a" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg>
     <svg class="dm-dv3-sparkle dm-dv3-sparkle-b" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"/></svg>
    </div>
   </div>
   <div class="dm-dv3-grid">
    <button type="button" class="dm-dv3-card" data-duel="live">
     <span class="dm-dv3-badge is-quiz" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg></span>
     <span class="dm-dv3-copy"><b>Canlı Quiz</b><small>Rakip bul</small></span>
    </button>
    <button type="button" class="dm-dv3-card" data-duel="race">
     <span class="dm-dv3-badge is-race" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H3v-4l2-5h9l4 5h3v4h-2"/><circle cx="7.5" cy="17.5" r="2.2"/><circle cx="16.5" cy="17.5" r="2.2"/><path d="M9.7 17.5h4.6"/></svg></span>
     <span class="dm-dv3-copy"><b>Canlı Yarış</b><small>Rakip bul</small></span>
    </button>
    <button type="button" class="dm-dv3-card" data-duel="sapan">
     <span class="dm-dv3-badge is-sapan" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13L6.5 4.5"/><path d="M12 13l5.5-8.5"/><path d="M7 5.5c3 3 7 3 10 0" stroke-dasharray="2 2"/><circle cx="12" cy="7.5" r="1.8" fill="currentColor"/></svg></span>
     <span class="dm-dv3-copy"><b>Sapan Düellosu</b><small>Rakip bul</small></span>
    </button>
    <button type="button" class="dm-dv3-card" data-duel="sentence-race">
     <span class="dm-dv3-badge is-rally" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg></span>
     <span class="dm-dv3-copy"><b>Ralli Yap</b><small>İlk bitişe ulaş</small></span>
    </button>
   </div>
   <div class="dm-duel-personal" role="status">Düello istatistikleri yükleniyor…</div>
   <button type="button" class="dm-dv3-card dm-dv3-friend" data-duel="friend" aria-haspopup="dialog" aria-expanded="false">
    <span class="dm-dv3-friend-left">
     <span class="dm-dv3-badge is-friend" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>
     <span class="dm-dv3-copy"><b>Arkadaşına meydan oku</b><small>Bu kez rakibini sen seç.</small></span>
    </span>
    <span class="dm-dv3-chev" aria-hidden="true">${shortcutChevronSvg}</span>
   </button>
  </div>`;
  const openFightPicker=()=>{
   el.querySelector('.dm-dv3-picker-backdrop')?.remove();
   const bd=document.createElement('div');
   bd.className='dm-dv3-picker-backdrop';
   bd.innerHTML=`<section class="dm-dv3-picker" role="dialog" aria-modal="true" aria-labelledby="dmDv3PickerTitle">
    <header><div class="dm-dv3-picker-head"><span class="dm-dv3-picker-dot" aria-hidden="true"></span><h3 id="dmDv3PickerTitle">Hangi oyunda savaşalım?</h3></div><button type="button" class="dm-dv3-picker-close" data-picker-close aria-label="Kapat">${shortcutCloseSvg}</button></header>
    <p class="dm-dv3-picker-sub">10 saniyede rakip bulunamazsa Papi ile başlar.</p>
    <div class="dm-dv3-picker-list">
     <button type="button" class="dm-dv3-card" data-pick="live"><span class="dm-dv3-badge is-quiz" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg></span><span class="dm-dv3-copy"><b>Canlı Quiz</b><small>Rakip bul</small></span><span class="dm-dv3-chev" aria-hidden="true">${shortcutChevronSvg}</span></button>
     <button type="button" class="dm-dv3-card" data-pick="race"><span class="dm-dv3-badge is-race" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H3v-4l2-5h9l4 5h3v4h-2"/><circle cx="7.5" cy="17.5" r="2.2"/><circle cx="16.5" cy="17.5" r="2.2"/><path d="M9.7 17.5h4.6"/></svg></span><span class="dm-dv3-copy"><b>Canlı Yarış</b><small>Rakip bul</small></span><span class="dm-dv3-chev" aria-hidden="true">${shortcutChevronSvg}</span></button>
     <button type="button" class="dm-dv3-card" data-pick="sapan"><span class="dm-dv3-badge is-sapan" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13L6.5 4.5"/><path d="M12 13l5.5-8.5"/><path d="M7 5.5c3 3 7 3 10 0" stroke-dasharray="2 2"/><circle cx="12" cy="7.5" r="1.8" fill="currentColor"/></svg></span><span class="dm-dv3-copy"><b>Sapan Düellosu</b><small>Rakip bul</small></span><span class="dm-dv3-chev" aria-hidden="true">${shortcutChevronSvg}</span></button>
     <button type="button" class="dm-dv3-card" data-pick="sentence-race"><span class="dm-dv3-badge is-rally" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg></span><span class="dm-dv3-copy"><b>Ralli Yap</b><small>İlk bitişe ulaş</small></span><span class="dm-dv3-chev" aria-hidden="true">${shortcutChevronSvg}</span></button>
    </div>
   </section>`;
   const launch=mode=>{
    bd.remove();
    if(mode==='live'){playDuelEntry();window.dmLiveDuel?.startLive?.();}
    if(mode==='race')window.dmWordRace?.start?.();
    if(mode==='sapan')window.dmSapanDuel?.start();
    if(mode==='sentence-race'){playDuelEntry();window.dmLiveDuel?.startLive?.({mode:'race'});}
   };
   bd.addEventListener('click',ev=>{
    ev.stopPropagation();
    if(ev.target===bd||ev.target.closest('[data-picker-close]')){bd.remove();return;}
    const picked=ev.target.closest('[data-pick]')?.dataset.pick;
    if(picked)launch(picked);
   });
   bd.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();bd.remove();}});
   el.append(bd);
   bd.querySelector('[data-pick="live"]')?.focus({preventScroll:true});
  };
  el.addEventListener('click',e=>{
   const action=e.target.closest('[data-duel]')?.dataset.duel;
   if(action==='choose-live'){openFightPicker();return;}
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
  const wins=Number(me?.wins||0).toLocaleString('tr-TR');
  const losses=Number(me?.losses||0).toLocaleString('tr-TR');
  const xp=Number(me?.duel_xp||0).toLocaleString('tr-TR');
  target.innerHTML=[['win','Galibiyet',wins],['loss','Mağlubiyet',losses],['xp','Düello XP',xp]].map(([icon,label,value])=>'<span class="dm-duel-stat"><span class="dm-dv3-stat-top" aria-hidden="true">'+duelV3StatSvgs[icon]+'<b>'+value+'</b></span><small>'+label+'</small></span>').join('');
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
