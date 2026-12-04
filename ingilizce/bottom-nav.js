/* Five icon-only student destinations (Ders Çalış only in the teacher panel, 11 Kas 2026) and the approved profile popover. */
(()=>{'use strict';
const layout=window.dmTeacherPortalMode?[['tab-aktiviteler','Oyunlar','game'],['tab-derscalis','Ders Çalış','book'],['tab-profile-menu','Profilim','profile'],['tab-teacher-portal','Öğretmen Paneli','teacher']]:[['tab-duel-home','Düello','duel'],['tab-dunya','Parkur','path'],['tab-aktiviteler','Oyunlar','game'],['tab-meduakis','Takımım','friends'],['tab-rankings','Sıralamam','ranking'],['tab-profile-menu','Profil','profile']];
// A profile dialog always has a real primary destination beneath it.
let primaryId=window.dmTeacherPortalMode?'tab-aktiviteler':'tab-dunya';
function rememberPrimary(){const id=layout.slice(0,-1).map(x=>x[0]).find(id=>document.getElementById(id)?.classList.contains('active'));if(id)primaryId=id;}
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
function syncProfileDock(){
 const panel=document.getElementById('rtProfileBackdrop'),dock=document.getElementById('bottomNavMobile');
 if(!panel||!dock)return;
 const top=dock.getBoundingClientRect().top;
 if(top>0)panel.style.setProperty('--dm-profile-dock-space',Math.ceil(window.innerHeight-top+(panel.classList.contains('dm-student-shortcuts')?7:12))+'px');
}
function close(restore=true){const panel=document.getElementById('rtProfileBackdrop');if(!panel)return;if(restore)restorePrimary();panel.remove();document.getElementById('bottomNavMobile')?.querySelector('[data-ekran="tab-profile-menu"]')?.setAttribute('aria-expanded','false');window.dcBottomNavSenkronize?.();}
const quickLinks=[
 ['Mağaza',()=>window.magazaAc?.()],
 ['Kelime Tekrarı',()=>typeof window.yoZkAc==='function'?window.yoZkAc():window.sanaOzelTamEkranAc?.()],
 ['Papi ile Görüntülü Konuş',()=>window.dmPapiChat?.open?window.dmPapiChat.open():window.yoToast?.('Sohbet hazırlanıyor. Birazdan tekrar dene.')],
 ['Benim Merkezim',()=>window.dmProfileMenuAc()]
];
function openQuickMenu(button){
 if(document.getElementById('rtProfileBackdrop')){close();button.focus();return;}
 rememberPrimary();
 const backdrop=document.createElement('div');
 backdrop.id='rtProfileBackdrop';
 backdrop.className='rt-profile-backdrop dm-student-shortcuts';
 backdrop.innerHTML='<section class="dm-shortcut-sheet" role="dialog" aria-modal="true" aria-labelledby="dmShortcutTitle">'+
  '<header><h2 id="dmShortcutTitle">Kısayollar</h2><button type="button" data-shortcut-close aria-label="Kısayolları kapat">×</button></header>'+
  quickLinks.map(([label],index)=>'<button type="button" data-shortcut="'+index+'"><i aria-hidden="true" style="--shortcut-icon:'+(index*100/3)+'%"></i><span>'+label+'</span><b aria-hidden="true">›</b></button>').join('')+'</section>';
 function dismiss(){close();button.focus({preventScroll:true});}
 backdrop.addEventListener('click',event=>{
  if(event.target===backdrop||event.target.closest('[data-shortcut-close]')){dismiss();return;}
  const link=event.target.closest('[data-shortcut]');
  if(!link)return;
  close();
  window.dmDuelHomeClose?.();
  quickLinks[Number(link.dataset.shortcut)][1]();
 });
 backdrop.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();dismiss();return;}
  if(event.key!=='Tab')return;
  const items=[...backdrop.querySelectorAll('button')];
  const next=(items.indexOf(document.activeElement)+(event.shiftKey?-1:1)+items.length)%items.length;
  event.preventDefault();items[next].focus();
 });
 document.body.append(backdrop);
 button.setAttribute('aria-expanded','true');
 syncProfileDock();
 backdrop.querySelector('[data-shortcut="0"]').focus({preventScroll:true});
}
let profileReturnPane='main';
const centreItems=[
 ['İlerlemem','progress'],['Başarılarım','badges'],['Karnelerim','certificates'],['Ödevlerim','daily'],
 ['Kelime Tekrarı','repeat'],['Parkur Değiştir','route'],['Öğretmen Paneli','teacherPanel']
];
const accountItems=[['Profilim','Kişisel bilgilerimi düzenle','profile',0],['Ayarlar','Uygulama tercihlerini yönet','settings',1],['Hesap Değiştir','Farklı bir hesapla devam et','switchAccount',2],['Yardım ve Destek','Sık sorulan sorular ve iletişim','help',3],['Güvenlik ve Bildirimlerim','Hesap güvenliği ve bildirim ayarları','safety',4],['Öğretmen Paneli','Öğretmen araçlarına erişim','teacher',5],['Öğretmene Mesaj Gönder','Sorularını ilet','coach',6],['Çıkış Yap','Güvenli bir şekilde çıkış yap','logout',7]];
const centreArt=(name,cell)=>'<i class="au-art au-'+name+'" style="--au-x:'+(cell%3*50)+'%;--au-y:'+Math.floor(cell/3)*50+'%" aria-hidden="true"></i>';
const profileIcons={
 progress:'<path fill="#607c9e" d="M3 26h7v7H3zm11-7h7v14h-7zm11-7h7v21h-7z"/><path d="M4 19c11 0 19-6 25-15m-6 1 6-1 1 6" stroke="#d99b20"/>',
 badges:'<path fill="#6b84ac" d="m10 22-3 13 7-3 4 4 2-12m4-3 5 14-7-3-4 4-2-12"/><circle cx="18" cy="15" r="12" fill="#ffcf55" stroke="#d38a12"/><path fill="#b87108" d="m18 7 2.4 5 5.6.8-4 4 .9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-4 5.6-.8z"/>',
 certificates:'<rect x="7" y="2" width="22" height="32" rx="3" stroke="var(--pa-icon-ink)"/><path d="m11 16 4-9 4 9m-6.5-3h5m7-4v7m-3.5-3.5h7" stroke="var(--pa-icon-ink)"/><path d="M12 22h12m-12 5h9" stroke="var(--pa-icon-muted)"/>',
 daily:'<rect x="5" y="6" width="26" height="28" rx="4" stroke="var(--pa-icon-ink)"/><path d="M14 6a4 4 0 0 1 8 0h3v5H11V6z" fill="var(--pa-icon-muted)" stroke="var(--pa-icon-ink)"/><path d="m10 18 2 2 4-5m-6 12 2 2 4-5" stroke="#329f9c"/><path d="M20 18h6m-6 9h6" stroke="var(--pa-icon-muted)"/>',
 repeat:'<rect x="12" y="11" width="20" height="21" rx="4" fill="var(--pa-soft)" stroke="var(--pa-icon-ink)" transform="rotate(12 22 20)"/><rect x="3" y="6" width="23" height="21" rx="4" fill="var(--centre-paper)" stroke="var(--pa-icon-ink)" transform="rotate(-10 14 16)"/><path d="m8 21 3-9 5 8m-7-2h5m7 1c-4 2-5-3-2-4h2l1 4" stroke="var(--pa-icon-ink)" stroke-width="1.8"/><circle cx="30" cy="6" r="3" fill="#e74450"/>',
 route:'<path d="M9 28c4 7 12 1 10-4s3-7 7-6" stroke="var(--pa-icon-ink)" stroke-dasharray="2 3"/><path fill="#329f9c" d="M16 20c0 5-6 10-6 10s-6-5-6-10a6 6 0 0 1 12 0Zm17-12c0 4-6 10-6 10s-6-6-6-10a6 6 0 0 1 12 0Z"/><circle cx="10" cy="20" r="2" fill="#fff"/><circle cx="27" cy="8" r="2" fill="#fff"/>',
 teacherPanel:'<rect x="11" y="4" width="23" height="21" rx="2" stroke="var(--pa-icon-ink)"/><path d="M17 10h11m-11 5h8" stroke="var(--pa-icon-muted)"/><circle cx="10" cy="18" r="7" fill="#56382e"/><path d="M5 18a5 5 0 0 0 10 0v-3l-4 1-3-3z" fill="#ffcc9e"/><path d="M2 34v-3c0-7 12-8 15-3l5-7 3 2-6 11z" fill="#329f9c"/>',
 shop:'<path d="M5 14v17h26V14M13 31v-9h10v9M6 4h24l4 9c-1 5-6 5-8 2-2 3-6 3-8 0-2 3-6 3-8 0-2 3-7 3-8-2zM12 4l-2 11m8-11v11m6-11 2 11" stroke="currentColor"/>',
 parentSwitch:'<circle cx="13" cy="11" r="6" fill="var(--pa-icon-ink)"/><circle cx="27" cy="13" r="4.5" fill="var(--pa-icon-ink)"/><path d="M2 31v-3a11 10 0 0 1 22 0v3Zm24 0v-3a13 13 0 0 0-3-8 8 8 0 0 1 11 7v4z" fill="var(--pa-icon-ink)"/>',
 support:'<path d="M5 19v-3a13 13 0 0 1 26 0v4m-2 7c0 5-5 6-9 6" stroke="var(--pa-icon-ink)"/><rect x="3" y="16" width="7" height="12" rx="3" stroke="var(--pa-icon-ink)"/><rect x="26" y="16" width="7" height="12" rx="3" stroke="var(--pa-icon-ink)"/><circle cx="19" cy="33" r="2" fill="var(--pa-icon-ink)"/>'
};
function profileIcon(action){
 return '<svg class="pa-card-icon" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+profileIcons[action]+'</svg>';
}
function paintProfileCards(level,xp,progress,closeButton,hasTeacher){
 const levelXp=Math.max(0,xp-(progress?.start||0)).toLocaleString('tr-TR');
 const goalXp=Math.max(1,(progress?.next||40)-(progress?.start||0)).toLocaleString('tr-TR');
 const progressLabel=progress?.next===null?'En yüksek seviye':levelXp+' / '+goalXp+' XP';
 const ratio=Math.max(0,Math.min(1,Number(progress?.ratio)||0));
 const teacherAttrs=hasTeacher?'':' disabled aria-disabled="true" title="Öğretmen hesabı bağlı değil"';
 return `<header class="pa-hero">
   <span class="pa-hero-papi" aria-hidden="true"><svg viewBox="16 174 162 121" aria-hidden="true"><image href="friends-assets/centre-reference.webp" width="900" height="1748"/></svg></span>
   <div class="pa-hero-copy"><span class="pa-wordmark">Diji-Medu</span><h2 id="rtProfileTitle">Benim Merkezim</h2></div>
   <div class="pa-toolbar">${closeButton}</div>
  </header>
  <div class="pa-body">
   <div class="pa-user">
    <div class="pa-portrait">
     <span class="pa-laurel" aria-hidden="true"><svg viewBox="0 0 48 70" aria-hidden="true"><path d="M42 67Q8 47 13 5" fill="none" stroke="#cb9231" stroke-width="2.5" stroke-linecap="round"/><g fill="#edc16a" stroke="#c99540" stroke-width=".7"><ellipse cx="12" cy="12" rx="5" ry="10" transform="rotate(-20 12 12)"/><ellipse cx="20" cy="23" rx="5" ry="10" transform="rotate(40 20 23)"/><ellipse cx="8" cy="29" rx="5" ry="10" transform="rotate(-39 8 29)"/><ellipse cx="25" cy="39" rx="5" ry="10" transform="rotate(43 25 39)"/><ellipse cx="15" cy="46" rx="5" ry="10" transform="rotate(-52 15 46)"/><ellipse cx="34" cy="55" rx="5" ry="10" transform="rotate(50 34 55)"/></g></svg></span>
     <div class="pa-avatar-frame">
      <span class="pa-avatar" aria-hidden="true"></span>
      <button type="button" class="pa-edit" data-profile="profile" aria-label="Profilimi düzenle">✎</button>
     </div>
     <span class="pa-laurel pa-laurel-right" aria-hidden="true"><svg viewBox="0 0 48 70" aria-hidden="true"><path d="M42 67Q8 47 13 5" fill="none" stroke="#cb9231" stroke-width="2.5" stroke-linecap="round"/><g fill="#edc16a" stroke="#c99540" stroke-width=".7"><ellipse cx="12" cy="12" rx="5" ry="10" transform="rotate(-20 12 12)"/><ellipse cx="20" cy="23" rx="5" ry="10" transform="rotate(40 20 23)"/><ellipse cx="8" cy="29" rx="5" ry="10" transform="rotate(-39 8 29)"/><ellipse cx="25" cy="39" rx="5" ry="10" transform="rotate(43 25 39)"/><ellipse cx="15" cy="46" rx="5" ry="10" transform="rotate(-52 15 46)"/><ellipse cx="34" cy="55" rx="5" ry="10" transform="rotate(50 34 55)"/></g></svg></span>
    </div>
    <div class="pa-user-copy"><div class="pa-name-row"><strong></strong><small class="pa-level"><span aria-hidden="true">★</span> Seviye ${level}</small></div>
     <div class="pa-xp-row">${progressLabel}</div>
     <div class="pa-xp-track" role="progressbar" aria-label="Seviye ilerlemen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ratio*100)}" style="--pa-progress:${ratio*100}%"><span class="pa-xp-fill"></span></div>
    </div>
   </div>
   <div class="pa-grid">${centreItems.map(([label,action])=>`<button type="button" data-profile="${action}">${profileIcon(action)}<span><b>${label}</b></span></button>`).join('')}</div>
   <div class="dm-profile-shop-row">
    <button type="button" data-profile="shop">${profileIcon('shop')}<b>Mağaza</b><em aria-hidden="true">›</em></button>
    <button type="button" data-profile="parentSwitch" aria-haspopup="dialog" aria-expanded="false" aria-controls="dmProfileParentCode">${profileIcon('parentSwitch')}<b>Veli Hesabına Geç</b><em aria-hidden="true">›</em></button>
    <button type="button" data-profile="teacherSwitch"${teacherAttrs}>${profileIcon('teacherPanel')}<b>Öğretmen Hesabına Geç</b><em aria-hidden="true">›</em></button>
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
  window.dmTeacherWorkspace?.paintBadge();el.querySelector(account?'.au-back':'.rt-close').focus();
 }
 el.onclick=e=>{if(e.target===el||e.target.closest('.rt-close')){close();last.focus();return;}const local=e.target.closest('[data-centre]');if(local){pane=local.dataset.centre==='account'?'account':'main';paint();return;}const b=e.target.closest('[data-profile]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;if(b.dataset.profile==='parentSwitch'){if(typeof window.dmParentBridge?.open==='function')window.dmParentBridge.open(el,b);else location.assign('veli-paneli.html');return;}profileReturnPane=pane;close();window.dmProfileReturnPending=b.dataset.profile!=='logout';({shop:()=>window.magazaAc?.(),teacherSwitch:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();},certificates:()=>window.dmGraduations?.openLibrary(),profile:()=>window.kisiselBilgilerAc?.(),daily:()=>window.sanaOzelTamEkranAc?.(),progress:()=>window.dmIlerlememAc?.(),badges:()=>window.dmBasarilarimAc?.(),teacher:()=>{if(!window.dmTeacherPortalMode&&name.toLowerCase()!=='teacher'){window.dmTeacherPortal?.openLogin();return;}if(typeof window.ogretmenPaneliAc==='function')window.ogretmenPaneliAc();else window.yoToast?.('Öğretmen paneli yüklenemedi.');},exam:()=>{if(typeof window.seviyeTestAc==='function')window.seviyeTestAc();else window.sanaOzelTamEkranAc?.();},repeat:()=>{if(typeof window.yoZkAc==='function')window.yoZkAc();else window.sanaOzelTamEkranAc?.();},coach:()=>window.dmTeacherChatOpen(),route:()=>window.dmMemberExperience?.chooseRoute(true),safety:()=>window.dmSocialSafety?.help(),settings:()=>window.dmHesapAyarlariAc?.(),help:()=>window.yardimAc?.(),switchAccount:()=>window.dmHesapDegistirAc?.(),logout:()=>{if(window.confirm('Çıkış yapmak istiyor musun?'))window.cikisYap?.();},pro:()=>window.DMSatis?.planlar?.('profil'),teacherPanel:()=>{if(window.dmTeacherSwitch?.available?.())return window.dmTeacherSwitch.open();if(typeof window.ogretmenPaneliAc==='function'&&name.toLowerCase()==='teacher')return window.ogretmenPaneliAc();window.dmTeacherPortal?.openLogin?.();}})[b.dataset.profile]?.();};
 el.onkeydown=e=>{if(e.target.closest('#dmProfileParentCode'))return;if(e.key==='Escape'){e.preventDefault();if(pane==='account'){pane='main';paint();}else{close();last.focus();}}if(e.key==='Tab'){const buttons=[...el.querySelectorAll('button, input, a[href]')].filter(b=>!b.disabled&&b.getClientRects().length),i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}};
 document.body.append(el);paint();nav.querySelectorAll('.bn-item').forEach(b=>b.classList.toggle('active',b===last));last.setAttribute('aria-expanded','true');syncProfileDock();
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

window.dmTeacherChatOpen=function(){
  document.getElementById('dmTeacherChat')?.remove();
  const owner=typeof aktifOgrenciAdi!=='undefined'?String(aktifOgrenciAdi||''):'';
  if(!owner){window.yoToast?.('Sohbet için öğrenci hesabına giriş yap.');return;}
  const e=document.createElement('div');e.id='dmTeacherChat';e.className='dm-teacher-chat-overlay';
  e.innerHTML='<section class="dm-teacher-chat" role="dialog" aria-modal="false" aria-labelledby="dmChatTitle"><header><strong id="dmChatTitle">💬 Öğretmene Mesaj Gönder</strong><button type="button" data-chat-close aria-label="Kapat">×</button></header><div class="dm-chat-log" role="log" aria-live="polite"></div><form class="dm-chat-form"><textarea maxlength="1000" rows="1" placeholder="Öğretmenine mesaj yaz..." aria-label="Mesajın" required></textarea><button type="submit">Gönder</button></form><p class="dm-chat-status" role="status"></p></section>';
  const log=e.querySelector('.dm-chat-log'),form=e.querySelector('form'),send=form.querySelector('button'),input=form.querySelector('textarea'),status=e.querySelector('.dm-chat-status');
  const previous=document.activeElement;let alive=true;
  const close=()=>{alive=false;e.remove();window.dmProfileDismiss?.();previous?.focus?.();};
  e.addEventListener('click',ev=>{if(ev.target===e||ev.target.closest('[data-chat-close]'))close();});
  e.addEventListener('keydown',ev=>{if(ev.key==='Escape')close();});
  const api=async payload=>{
    if(typeof apiURL!=='string'||!apiURL)throw Error('Mesajlaşma bağlantısı hazır değil.');
    const response=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,ogrenci:owner,t:localStorage.getItem('ing_token')||''})});
    const data=await response.json();
    if(!response.ok||data?.hata||data?.status==='error')throw Error(data?.mesaj||data?.message||'Mesajlaşma servisine ulaşılamadı.');
    return data;
  };
  const load=async()=>{try{const result=await api({islem:'sohbetGetir'});if(!alive)return;const messages=Array.isArray(result)?result:Array.isArray(result.mesajlar)?result.mesajlar:[];log.replaceChildren();if(!messages.length){const empty=document.createElement('p');empty.textContent='Merhaba! Buradan öğretmenine doğrudan mesaj gönderebilirsin.';log.append(empty);}for(const m of messages){const item=document.createElement('div');item.className='dm-chat-bubble '+(m.gonderen==='ogretmen'?'teacher':'student');item.textContent=String(m.mesaj||'');log.append(item);}log.scrollTop=log.scrollHeight;status.textContent='';}catch(err){if(alive)status.textContent=err.message;}};
  form.addEventListener('submit',async ev=>{ev.preventDefault();const mesaj=input.value.trim();if(!mesaj)return;send.disabled=true;status.textContent='Mesaj gönderiliyor…';try{const result=await api({islem:'sohbetMesajGonder',mesaj});if(result.status!=='success')throw Error(result.status==='limit_doldu'?'Günlük mesaj sınırına ulaştın.':result.mesaj||'Mesaj gönderilemedi.');input.value='';await load();}catch(err){status.textContent=err.message;}finally{if(alive)send.disabled=false;}});
  document.body.append(e);input.focus();load();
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
 const dock=document.getElementById('bottomNavMobile');if(dock){if(!dock.dataset.duelPreviousZ)dock.dataset.duelPreviousZ=dock.style.zIndex||'auto';dock.style.setProperty('z-index','100000020','important');syncDuelDock();}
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
window.dmDuelHomeClose=function(){window.dmNotificationCenter?.closeSecondary?.();const el=document.getElementById('dmDuelHome');if(el&&!el.hidden){el.hidden=true;document.dispatchEvent(new Event('dm:duel-home-close'));}const dock=document.getElementById('bottomNavMobile');if(dock&&dock.dataset.duelPreviousZ){const z=dock.dataset.duelPreviousZ;dock.style.zIndex=z==='auto'?'':z;delete dock.dataset.duelPreviousZ;}};
document.addEventListener('click',e=>{const tab=e.target.closest('#bottomNavMobile [data-ekran]');if(tab&&!['tab-duel-home','tab-profile-menu'].includes(tab.dataset.ekran))window.dmDuelHomeClose();},true);
window.dmOpenGamesHome=function(){
 const btn=document.querySelector('#bottomNavMobile [data-ekran="tab-aktiviteler"]');if(btn){btn.click();return true;}return false;
};

document.addEventListener('click',e=>{const b=e.target.closest('#bottomNavMobile [data-ekran]');if(!b||b.disabled||b.classList.contains('active')||b.getAttribute('aria-disabled')==='true')return;try{navigator.vibrate?.(20);}catch{}},true);
decorate();const nav=document.getElementById('bottomNavMobile');if(nav){const syncDock=()=>{syncProfileDock();syncDuelDock();};if(window.ResizeObserver)new ResizeObserver(syncDock).observe(nav);window.addEventListener('resize',syncDock);new MutationObserver(decorate).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-ekran']});nav.addEventListener('click',e=>{const b=e.target.closest('[data-ekran]');if(b&&b.dataset.ekran!=='tab-profile-menu'){window.dmProfileReturnPending=false;close();}});}
document.addEventListener('dm:logout',()=>{window.dmDuelHomeClose();window._dmDuelStatsCacheOwner='';window._dmDuelStatsCacheAt=0;try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('dm.swr.duel-stats.v1:'))localStorage.removeItem(k);}}catch{}});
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
