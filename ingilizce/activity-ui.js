(function(){
 'use strict';
 const m=window.dmMeduPro;if(!m)return;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const who=()=>typeof aktifOgrenciAdi!=='undefined'?aktifOgrenciAdi:'';
 const previewToken=()=>sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token')||'';
 const previewFromStatus=status=>status?.role==='student'&&status.accountRef==='a664509aa7ef595f2ec59963635f0ed2d746556ed5e6898599706b2d55b0da7e';
 let previewChecked='',previewPending='',previewGranted='';
 const previewActive=()=>!!previewGranted&&previewGranted===previewToken()&&!window.dmTeacherPortalMode;
 function refreshGamePreview(){
  const t=previewToken(),name=String(who()||'').trim().toLowerCase().replace(/ı/g,'i');
  if(!t||name!=='irmak'||t===previewChecked||t===previewPending||window.dmTeacherPortalMode)return;
  previewPending=t;
  fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing',{
   method:'POST',headers:{'Content-Type':'application/json','x-diji-token':t},body:JSON.stringify({action:'status'})
  }).then(async r=>{
   if(t!==previewToken()||!r.ok)return;
   previewChecked=t;
   if(previewFromStatus(await r.json())&&t===previewToken()){previewGranted=t;window.dmGamesUI?.refresh?.()}
  }).catch(()=>{}).finally(()=>{if(previewPending===t)previewPending=''});
 }
 window.dmGamePreview={active:previewActive,fromStatus:previewFromStatus};
 const logged=()=>!window.dmTeacherPortalMode&&who()&&who().toLowerCase()!=='teacher'&&(!!localStorage.getItem('ing_token')||window.dmPreviewFixtures===true);
 const stamp=new Map();let skew=0,currentAccount='',fetching=false,lastRefresh=0,scheduled,failCount=0,retryAt=0;
 function isOnline(p){const s=stamp.get(p);return !!s?.online&&!!s.seenAt&&Date.now()+skew-Date.parse(s.seenAt)<=300000;}
 function badge(p,compact=false){const b=document.createElement('span');b.className='dm-online-badge'+(compact?' compact':'');b.dataset.onlinePerson=p;return b;}
 function paint(){document.querySelectorAll('[data-online-person]').forEach(b=>{const on=isOnline(b.dataset.onlinePerson),known=stamp.has(b.dataset.onlinePerson);b.classList.toggle('online',on);const t=on?'Çevrimiçi':known?'Çevrimdışı':'Durum kontrol ediliyor…';if(b.textContent!==t)b.textContent=t;b.setAttribute('aria-label',t);b.title=on?'Şu an veya son 5 dakika içinde aktif':'Son 5 dakika içinde etkinlik yok';});}
 function attach(){
  document.querySelectorAll('#tab-meduakis .kisi[data-o],#tab-meduakis .podyum-kisi[data-o],#tab-meduakis .ml-satir[data-o],#tab-meduakis .akis-ust[data-o]').forEach(row=>{if(row.querySelector('[data-online-person]'))return;const p=row.dataset.o==='ben'?who():row.dataset.o;if(!p)return;const h=row.querySelector('.kisi-ad,.ml-ad')||(row.classList.contains('akis-ust')?row.querySelector('span:not(.av):has(> b)'):row);if(h){if(row.classList.contains('akis-ust')){h.classList.add('dm-feed-name');const n=h.querySelector('b');if(n)n.append(badge(p,true));}else h.append(badge(p,true));}});paint();
 }
 async function refresh(force=false){
  if(!logged()||document.hidden||fetching||window.dmFeatureEnabled?.('cevrimici')===false)return;
  const owner=who(),names=[...new Set([...document.querySelectorAll('[data-online-person]')].map(b=>b.dataset.onlinePerson))].slice(0,120);
  /* [18 Kas 2026] Supabase yükü: çevrimiçi rozetleri 30 sn yerine 2 dk'da bir yenilenir (çevrimiçi sayılma eşiği zaten 5 dk). */if(!force&&Date.now()-lastRefresh<120000&&names.every(p=>stamp.has(p)))return;
  if(Date.now()<retryAt)return;
  fetching=true;try{const d=await m.api('aktifDurum',{isimler:names});if(owner!==who())return;skew=Date.parse(d.serverNow)-Date.now();for(const p of names)stamp.set(p,{online:false});for(const p of d.liste)stamp.set(p.ad,p);lastRefresh=Date.now();failCount=0;paint();}catch(e){/* [Kota 29 Eki 2026] Hatada sayfa değiştikçe tekrar tekrar sorulmaz: artan bekleme (1 → 30 dk). */failCount++;retryAt=Date.now()+Math.min(1800000,60000*2**(failCount-1));}finally{fetching=false;}
 }
 function queue(){clearTimeout(scheduled);scheduled=setTimeout(()=>{attach();refresh();},200);}
 attach();
 const profile=document.getElementById('tab-meduakis');if(profile)new MutationObserver(queue).observe(profile,{childList:true,subtree:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastRefresh>60000)refresh(true);});
 setInterval(()=>{if(currentAccount!==who()){currentAccount=who();stamp.clear();lastRefresh=0;failCount=0;retryAt=0;}attach();refresh();},60000);setTimeout(()=>refresh(true),2000);
 window.dmSocialPresence={isOnline,refresh};
 // [18 Kas 2026] Öğrencilerin iki kişilik kategorisi kaldırıldı; dmInviteAc yalnız öğretmenin Sınıfta Oyna çevrimiçi oyunları için kalır.
 window.dmInviteAc=async function(game){
  if(!['ucus','rota'].includes(game))return;
  const s=m.sheet(m.games[game][0]+' · İki Kişilik Oyna',window.dmTeacherPortalMode?'Öğretmen oyunu · Enerji harcanmaz. Bir rakip seç; daveti kendi cihazından kabul eder.':window.dmClassroomOnlineOwner?'Seçilen öğrenci: '+window.dmClassroomOnlineOwner+'. Kendi sınıfından bir rakip seç; rakibi kendi cihazından daveti kabul eder. Çevrimiçi oyunların standart enerji kuralı geçerlidir.':'Aynı anda veya 24 saat içinde sırayla oynayın. Takip ettiğin bir arkadaşına oyun daveti gönder.');
  s.body.innerHTML='<p role="status">'+(window.dmTeacherPortalMode?'Öğrenciler yükleniyor…':'Takip ettiğin kişiler yükleniyor…')+'</p>';
  let stopped=false;s.p._close=()=>{stopped=true;};
  try{
   const d=await m.api('takipDavetListesi');if(stopped)return;skew=Date.parse(d.serverNow)-Date.now();d.liste.forEach(p=>stamp.set(p.ad,p));
   s.body.innerHTML=`<label class="dm-invite-label">Oynama şekli<select class="dm-invite-mode"><option value="live">Aynı anda · ortak geri sayım</option><option value="async">Farklı zamanda · 24 saat içinde</option></select></label><label class="dm-invite-label">Arkadaşını bul<input type="search" class="dm-invite-search" placeholder="İsim ara" autocomplete="off"></label><div class="dm-follow-list"></div><button class="dm-open-matches">İki Kişilik Karşılaşmalarım</button>`;
   const list=s.body.querySelector('.dm-follow-list');
   function draw(q=''){
    const rows=d.liste.filter(p=>p.ad.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));
    list.innerHTML=rows.length?rows.map(p=>`<div class="dm-invite-person"><div><b>${esc(p.ad)}</b><span class="dm-online-badge" data-online-person="${esc(p.ad)}"></span></div><button data-invite="${esc(p.ad)}">Davet et</button></div>`).join(''):`<p class="dm-empty">${d.liste.length?'Bu isimde takip ettiğin bir kişi yok.':'Henüz kimseyi takip etmiyorsun. Arkadaşlar → Arkadaş ekle bölümünden arkadaşlarını takip edebilirsin.'}</p>`;paint();
    list.querySelectorAll('[data-invite]').forEach(b=>b.onclick=async()=>{list.querySelectorAll('button').forEach(x=>x.disabled=true);try{const r=await m.api('oyunEslesmeOlustur',{alici:b.dataset.invite,oyun:game,mod:s.body.querySelector('.dm-invite-mode').value});s.close();window.yoToast?.('Oyun daveti gönderildi!');window.dmMatchAc(r.id);}catch(e){let error=list.querySelector('.dm-error');if(!error){error=document.createElement('p');error.className='dm-error';error.setAttribute('role','alert');list.prepend(error);}error.textContent=e.message;list.querySelectorAll('button').forEach(x=>x.disabled=false);}});
   }
   draw();s.body.querySelector('input').oninput=e=>draw(e.target.value);s.body.querySelector('.dm-open-matches').onclick=()=>{s.close();window.dmArenaAc();};
  }catch(e){if(stopped)return;s.body.textContent=e.message;}
 };
 const defs=[['papiFeneriAc',27,'Kelime','oyun_fener'],['canavarAvcisiAc',20,'Kelime','oyun_canavar'],
 ['pomodoroAc',2,'Odaklanma','pomodoro'],['kelimeYarismasiAc',0,'Kelime','oyun_kelime'],['hafizaOyunAc',1,'Hafıza','oyun_hafiza'],['okumaStudyosunuAc',2,'Okuma','okuma_hizi'],['boslukOyunAc',3,'Kelime','oyun_bosluk'],['asmacaOyunAc',4,'Kelime','oyun_asmaca'],['jpOyunAc',5,'Kelime','oyun_jeopardy'],['yagmurOyunAc',6,'Kelime','oyun_yagmur'],['kelimebulOyunAc',7,'Kelime','oyun_kelimebul'],['esOyunAc',8,'Kelime','oyun_eslestirme'],['trenOyunAc',9,'Cümle','oyun_tren'],['dikteAc',10,'Dinleme','oyun_dikte'],['cumleAc',11,'Cümle','oyun_cumle'],['harfBahcesiAc',15,'Kelime','oyun_harfbahcesi'],['ralliOyunAc',16,'Kelime','oyun_ralli'],['kelimeGoluAc',18,'Kelime','oyun_kelime']];
 const free={papiSiegeClassroom:[35,'2 veya 4 oyuncu · 90 saniye','Kuşatmayı Başlat'],papiGolClassroom:[34,'2 oyuncu · 45 saniye · Altın gol','Maçı Başlat'],papiDortnalaClassroom:[33,'2–4 oyuncu · 15 doğruya ilk ulaşan kazanır.','Yarışı Başlat'],papiKartopuClassroom:[32,'45 saniye · 1–4 oyuncu','Oyunu Başlat'],papiBalonActivity:[31,'2 veya 4 kişi · 60 saniye · 30 doğru','Oyunu Başlat'],castleWarsActivity:[31,'2v2 (4 kişi) veya 1v1 · 3D ortaçağ kale savaşı, çoklu ünite seçimi ve 100 sn puan yarışı. Enerji harcanmaz.','Savaşı Başlat'],tugOfWarActivity:[31,'2v2 (4 kişi) veya 1v1 · okul stadyumunda 3 şıklı halat çekme. Enerji harcanmaz.','Stadyuma Çık'],kelimeGoluDuo:[19,'İki kale, dört köşe; doğru anlamı seç ve golünü at. Enerji harcanmaz.','Maçı Başlat'],papiCardsActivity:[12,'Kelime kartlarını dinle ve öğren.','Kartları Aç'],wordWheelActivity:[14,'Çarkı çevir, doğru kelimeyi bul.','Çarkı Aç'],sentenceRaceActivity:[17,'İki takım · farklı sorular · 12 tur · süre bonusu.','Yarışı Başlat']};
 const icon=name=>'<svg class="gg-icon" aria-hidden="true"><use href="games-assets/ui-icons.svg#'+name+'"></use></svg>';
 const defaultCategory=()=>window.dmTeacherPortalMode?'free':'all';
 let party=defaultCategory(),skill='Tümü',lastAccount='',friendsLoaded=false,knownGrid=null,key='';
 const retiredGates=new Set(['oyun_jeopardy','oyun_kelimebul','oyun_dikte','oyun_canavar','oyun_harfbahcesi','oyun_tren','oyun_cumle','oyun_bosluk','oyun_yagmur','oyun_eslestirme','oyun_ralli','oyun_fener','oyun_hafiza']);
 const retiredStudentCard=b=>['premiumCloudFlightActivity','rallyActivity'].includes(b.id)||['kelimeYarismasiAc','papiFeneriAc','hafizaOyunAc'].includes(game(b)[0])||/\b(premiumBulutUcusuAc|ralliOyunAc|kelimeYarismasiAc|papiFeneriAc|hafizaOyunAc)\s*\(/.test(b.getAttribute('onclick')||'');
 const retiredPremiumCard=b=>['towerActivity','premiumWordBlocksActivity'].includes(b.id)||/\b(dengesizKuleAc|premiumKelimeBloklariAc)\s*\(/.test(b.getAttribute('onclick')||'');
 const outsideStudentCatalog=b=>b.dataset.ggCategory==='break'||retiredStudentCard(b)||retiredGates.has(b.dataset.ggGate)||retiredGates.has(game(b)[3]);
 const retiredCard=b=>retiredPremiumCard(b)||!window.dmTeacherPortalMode&&outsideStudentCatalog(b);
 const classroomOrder=['papiSiegeClassroom','papiGolClassroom','papiKartopuClassroom','papiDortnalaClassroom','papiBalonActivity','castleWarsActivity','tugOfWarActivity','papiCardsActivity','wordWheelActivity','sentenceRaceActivity','kelimeGoluDuo'];
 const teacherCategories=[['all','Oyunlar'],['free','Sınıf Oyunları'],['konu','Konu Oyunları']];
 const studentCategories=[['all','Oyunlar'],['launches','Lansmanlar']];
 const categories={solo:'Tek Kişilik',free:'Sınıfta Oyna',konu:'Konu Oyunları',break:'Mola Vakti',premium:'Premium Oyunlar'};
 const premiumOrder=['papiSapanFirtinasiPremium','papiDortnalaPremium','papiDalgaSorfuPremium','kelimeGoluSolo','papizzleActivity','premiumWordMatchActivity','premiumCloudFlightActivity','rallyActivity'];
 // Student shelf: latest additions first; one canonical card per game.
 const unifiedOrder=['papiSapanFirtinasiPremium','papiDalgaSorfuPremium','kelimeGoluSolo','papizzleActivity','premiumWordMatchActivity'];
 const unifiedRank=card=>{const i=unifiedOrder.indexOf(card.dataset.ggId);return i<0?unifiedOrder.length:i;};
 const duplicateStudentCards=new Set(['papiDortnalaFree','papiSapanFirtinasiFree','papiDalgaSorfuFree']);
 const categorySubs={solo:'Kelime oyunları',break:'Kısa eğlence'};
const categoryIcons={solo:0,free:2,konu:3,break:4,premium:5};
 const classroomGameCovers={
  "papiGolClassroom":'games-assets/classroom-covers-v1/gol.webp',
  "papiKartopuClassroom":'games-assets/classroom-covers-v1/kartopu.webp',
  "papiDortnalaClassroom":'games-assets/classroom-covers-v1/dortnala.webp',
  "papiBalonActivity":'games-assets/classroom-covers-v1/balon.webp',
  "castleWarsActivity":'games-assets/classroom-covers-v1/kale-savaslari.webp',
  "tugOfWarActivity":'games-assets/classroom-covers-v1/halat.webp',
  "papiCardsActivity":'games-assets/classroom-covers-v1/kartlar.webp',
  "wordWheelActivity":'games-assets/classroom-covers-v1/cark.webp',
  "sentenceRaceActivity":'games-assets/classroom-covers-v1/cumle-yarisi.webp',
  "kelimeGoluDuo":'games-assets/classroom-covers-v1/kelime-golu.webp',
  "dinle-ve-sec":'games-assets/classroom-covers-v1/dinle-sec.webp',
  "papi-balikci-sinif":'games-assets/classroom-covers-v1/balikci.webp'
 };
 function classroomCoverArt(id){
  const art=document.createElement('span');art.className='gg-cover';art.setAttribute('aria-hidden','true');
  const image=new Image();image.src=classroomGameCovers[id]+'?v=voxel1';image.alt='';image.loading='lazy';image.decoding='async';
  art.append(image);return art;
 }
 const gameCovers={
  papizzleActivity:'games-assets/voxel-v1/papizzle.webp',
  premiumWordMatchActivity:'games-assets/voxel-v1/eslestirme.webp',
  premiumCloudFlightActivity:'games-assets/voxel-v1/ucus.webp',
  papiSapanFirtinasiPremium:'games-assets/voxel-v1/sapan.webp',
  papiSapanFirtinasiFree:'games-assets/voxel-v1/sapan.webp',
  papiDortnalaPremium:'games-assets/voxel-v1/dortnala.webp',
  papiDortnalaFree:'games-assets/voxel-v1/dortnala.webp',
  papiSiegeClassroom:'papi-kusatma/cover.webp',
  papiDortnalaClassroom:'games-assets/voxel-v1/dortnala.webp',
  papiDalgaSorfuPremium:'games-assets/voxel-v1/surf.webp',
  papiDalgaSorfuFree:'games-assets/voxel-v1/surf.webp',
  dmUcusteKart:'games-assets/voxel-v1/ucus.webp',
  castleWarsActivity:'games-assets/kale-savaslari-cover.svg',
  sentenceRaceActivity:'games-assets/cumle-yarisi-cover.svg',
  tugOfWarActivity:'games-assets/halat-cekme-cover.svg',
  kelimeGoluSolo:'games-assets/voxel-v1/gol.webp',
  kelimeGoluDuo:'games-assets/voxel-v1/gol.webp',
  dmRotaKart:'games-assets/voxel-v1/rota.webp'
 };
 function changeCategory(host,grid,category,topicCategory){
  const teacher=!!window.dmTeacherPortalMode;
  if(!teacher&&category!=='tools'&&!studentCategories.some(([id])=>id===category))category='all';
  party=category;skill='Tümü';render(host,grid,topicCategory);
  if(teacher)window.dmLazyGames?.loadCategory(category)?.catch(error=>window.yoToast?.(error.message));
  host.closest('#tab-aktiviteler').scrollTop=0;
  if(category!=='tools')host.querySelector('[data-gg-'+(teacher?'main':'student')+'="'+category+'"]')?.focus({preventScroll:true});
  if(!window.dmTeacherPortalMode&&category==='free')loadFriends(host);
 }
 function showStudentGamesNotice(){
  if(document.getElementById('ggStudentGamesNotice'))return;
  const dialog=document.createElement('dialog');
  dialog.id='ggStudentGamesNotice';
  dialog.setAttribute('aria-labelledby','ggStudentGamesTitle');
  dialog.setAttribute('aria-describedby','ggStudentGamesDescription');
  dialog.innerHTML='<h2 id="ggStudentGamesTitle">Öğrenci hesabı gerekiyor</h2>'+
   '<p id="ggStudentGamesDescription">Öğrenciler bu oyunları oynamak için DijiMedu’ya kendi adlarına üye olup öğrenci hesaplarıyla giriş yapmalı. Hesabı olan öğrenciler doğrudan giriş yapabilir.</p>'+
   '<form method="dialog"><button type="submit" autofocus>Tamam</button></form>';
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
 }
 function exhaustedCard(access={},options={}){
  if(window.dmPremiumPlayOffer)return window.dmPremiumPlayOffer.open(options);
  document.getElementById('ggExhausted')?.remove();
  const previous=document.activeElement,overlay=document.createElement('div');overlay.id='ggExhausted';overlay.className='gg-exhausted';
  overlay.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="ggExhaustedTitle"><button type="button" class="gg-exhausted-close" aria-label="Kapat">×</button><img class="gg-exhausted-papi" src="satis-assets/papi-premium-gift.webp" alt="3D Papi" width="128" height="128"><h2 id="ggExhaustedTitle">'+(access.plan==='pro'?'Bugünlük oyun hakkın bitti':'Bugünlük ücretsiz hakkın bitti')+'</h2><p>Premium ile sınırsız oyna.</p><button type="button" data-plans>Premium ile sınırsız oyna</button><button type="button" data-dismiss>Şimdi değil</button></section>';
  const close=()=>{overlay.remove();document.removeEventListener('keydown',keys);previous?.focus?.();};
  const keys=e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('button')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
  overlay.onclick=e=>{if(e.target===overlay)close();};overlay.querySelector('.gg-exhausted-close').onclick=close;overlay.querySelector('[data-dismiss]').onclick=close;
  overlay.querySelector('[data-plans]').onclick=()=>{close();if(window.DMSatis?.planlar)window.DMSatis.planlar('premium-oyunlar','premium_pro');else window.dmAndroidBilling?.open?.('premium-oyunlar');};
  document.body.append(overlay);document.addEventListener('keydown',keys);overlay.querySelector('[data-plans]').focus();
 }
 async function premiumEntry(card){
  if(retiredCard(card))return;
  const launch=()=>card.click();
  // These games check quota in their own status/start flow and can resume a paid run at zero remaining.
  if(['papiDortnalaPremium','papiSapanFirtinasiPremium','papiDalgaSorfuPremium','kelimeGoluSolo'].includes(card.id)){launch();return;}
  if(card.dataset.ggCategory!=='premium'||window.dmTeacherPortalMode){card.click();return;}
  if(card.dataset.accessPending)return;
  card.dataset.accessPending='1';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  const games={premiumWordMatchActivity:'word-match',premiumCloudFlightActivity:'cloud-flight',papizzleActivity:'papizzle',kelimeGoluSolo:'word-goal'};
  const game=games[card.id]||'rally';
  try{
   const token=localStorage.getItem('ing_token')||'';
   const response=await fetch((typeof apiURL==='string'?apiURL:'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api').replace(/diji-api.*$/,'premium-games'),{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'access',game,t:token})});
   const access=await response.json();
   if(!response.ok||access.ok===false)throw Error(access.mesaj||'Haklar kontrol edilemedi.');
   if(access.remaining<=0){exhaustedCard(access,{game,onReady:()=>launch()});return;}
   launch();
  }catch(error){window.alert(error.message||'Haklar kontrol edilemedi. Tekrar dene.');}
  finally{clearTimeout(timeout);delete card.dataset.accessPending;}
 }
 const approvedGameArt={
  kelimeGoluSolo:'29 553 388 241',
  papizzleActivity:'436 553 387 241',
  premiumWordMatchActivity:'436 923 387 211',
  premiumCloudFlightActivity:'29 1278 388 220'
 };
 function coverArt(card,compact=false){
  if(window.dmTeacherPortalMode&&classroomGameCovers[card.id])return classroomCoverArt(card.id);
  const art=document.createElement('span');art.className='gg-cover';art.setAttribute('aria-hidden','true');
  if(card.id==='papiKartopuClassroom'){
   art.innerHTML='<img src="games-assets/voxel-v1/kartopu.webp" alt="" loading="lazy" decoding="async">';
   return art;
  }
  if(card.id==='papiGolClassroom'){art.classList.add('gg-game-logo','gg-gol-logo');art.innerHTML='<span class="gg-logo-field"></span><img src="papi-welcome-v2.png" alt=""><span class="gg-logo-ball">⚽</span>';return art;}
  if(card.id==='papiBalonActivity'){
   art.classList.add('gg-game-logo','gg-balon-logo');art.innerHTML='<i></i><img src="papi-welcome-v2.png" alt=""><i></i>';
   return art;
  }
  if(gameCovers[card.id]?.startsWith('games-assets/voxel-v1/')){
   const image=new Image();image.alt='';image.loading='lazy';image.decoding='async';image.src=gameCovers[card.id];
   art.append(image);return art;
  }
  const crop=!window.dmTeacherPortalMode&&approvedGameArt[card.id];
  if(crop){
   art.classList.add('gg-approved-cover');
   art.innerHTML='<svg viewBox="'+crop+'" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="games-assets/approved-games-sheet.webp" width="852" height="1846"/></svg>';
   return art;
  }
  const thumbnail=card.style.getPropertyValue('--au-thumb');
  const index=Number(card.dataset.ggIndex);
  if(thumbnail!=='' || (Number.isInteger(index)&&index>=0&&index<16&&!gameCovers[card.id])){
   let file='games-assets/game-atlas-v1.webp',width=1254,height=1254,box;
   if(thumbnail!==''){
    const n=Number(thumbnail);width=1774;height=887;
    const x=n%2*887,y=Math.floor(n/2)*443.5;
    box=[x+1,y+1,885,441.5];
    file='route-assets/approved/game-thumbs.webp';
    art.classList.add('gg-wide-art');
   }else{
    const rows=[0,303,610,913,1254],cols=[0,313,627,940,1254],col=index%4,row=Math.floor(index/4);
    box=[cols[col]+1,rows[row]+1,cols[col+1]-cols[col]-2,rows[row+1]-rows[row]-2];
   }
   art.classList.add('gg-approved-cover');
   art.innerHTML='<svg viewBox="'+box.join(' ')+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image href="'+file+'" width="'+width+'" height="'+height+'"/></svg>';
   return art;
  }
  const cover=gameCovers[card.id];
  if(card.id==='dmUcusteKart'){
   art.classList.add('gg-flight-cover');
   const bird=new Image();bird.src=cover;bird.alt='';bird.loading='lazy';bird.decoding='async';art.append(bird);
  }else if(cover){
   const image=new Image();image.src=cover;image.alt='';image.loading='lazy';image.decoding='async';
   if(!compact&&card.id==='sentenceRaceActivity'){
    const backdrop=image.cloneNode();backdrop.className='gg-cover-backdrop';art.append(backdrop);
    image.className='gg-cover-subject';
   }
   art.append(image);
  }else{
   const source=card.querySelector('.gg-art')?.cloneNode(true);
   if(source){
    const image=source.querySelector('image[data-href]');
    if(image)image.setAttribute('href',image.dataset.href);
    const isAtlas=source.style.getPropertyValue('--gx')||card.style.getPropertyValue('--au-thumb');
    if(!compact&&(isAtlas||source.classList.contains('gg-premium-art'))){
     const backdrop=source.cloneNode(true);backdrop.classList.add('gg-cover-backdrop');art.append(backdrop);
     source.classList.add('gg-cover-subject');
    }
    art.append(source);
   }
  }
  for(const name of ['--au-thumb','--au-thumb-x','--au-thumb-y']){
   const value=card.style.getPropertyValue(name);
   if(value)art.style.setProperty(name,value);
  }
  return art;
 }
 const farmLaunchAt=Date.parse('2026-11-28T15:11:10Z');
 let farmClockOffset=0,farmLaunchTimer=null,farmOverlay=null,farmLaunchChecked=false,farmToken='',farmCheckedToken=null,farmEarly=false;
 function updateFarmLaunch(){
  if(farmOverlay&&(localStorage.getItem('ing_token')!==farmToken||window.dmTeacherPortalMode))closeFarm();
  const currentToken=localStorage.getItem('ing_token')||'';
  if(currentToken!==farmCheckedToken){farmEarly=false;farmLaunchChecked=false;checkFarmLaunch(currentToken)}
  const early=farmEarly&&currentToken===farmCheckedToken&&Date.now()+farmClockOffset<farmLaunchAt;
  const remaining=early?0:Math.max(0,Math.ceil((farmLaunchAt-Date.now()-farmClockOffset)/1000));
  const time=[Math.floor(remaining/3600),Math.floor(remaining%3600/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
  document.querySelectorAll('[data-papi-farm-launch]').forEach(card=>{
   card.querySelector('.farm-launch-time').textContent=remaining?time:'Oyna';
   card.dataset.playable=String(!remaining);
   card.querySelector('.farm-launch-tag').textContent=remaining?'YAKINDA':early?'ERKEN ERİŞİM':'YENİ OYUN';
   card.querySelector('.farm-launch-caption').textContent=remaining?'Açılışa kalan süre':'Çiftliğini kur ve keşfet.';
   card.disabled=remaining>0;
  });
 }
 function closeFarm(){
  if(!farmOverlay)return;const el=farmOverlay;farmOverlay=null;el.remove();document.body.style.overflow=el.dataset.previousOverflow||'';document.removeEventListener('keydown',farmEscape);
  document.querySelector('[data-papi-farm-launch]')?.focus();
 }
 function requestFarmExit(){if(!farmOverlay||farmOverlay.dataset.exiting)return;const message='Çiftlikten çıkabilirsin. Sunucuya kaydedilmiş işlemler ve ilerlemen korunur.';const exit=async()=>{const el=farmOverlay,owner=farmToken;if(!el||el.dataset.exiting)return;el.dataset.exiting='1';let rewards=null;try{rewards=await el.querySelector('iframe')?.contentWindow?.dmFarmExitRewards?.();}catch{}if(farmOverlay!==el)return;closeFarm();if(owner===localStorage.getItem('ing_token')&&rewards)window.dmNoticeSurface?.gameReward?.(rewards);};if(window.dmConfirmGameExit)return window.dmConfirmGameExit({message,onExit:exit});if(window.confirm(message))void exit();}
 function farmEscape(e){if(e.key==='Escape'&&!document.querySelector('.dm-game-exit-confirm[open]'))requestFarmExit()}
 function openFarm(){
  if((Date.now()+farmClockOffset<farmLaunchAt&&!(farmEarly&&farmCheckedToken===(localStorage.getItem('ing_token')||'')))||farmOverlay)return;
  if(window.dmTeacherPortalMode){
   window.yoToast?.('Papi Farm kişisel hesabında oynanır. Ana Sayfa’dan Kişisel Parkur’a geçebilirsin.');
   return;
  }
  farmToken=localStorage.getItem('ing_token')||'';if(!farmToken)return;
  const el=document.createElement('section');el.className='papi-farm-overlay';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Papi Farm');
  el.dataset.previousOverflow=document.body.style.overflow;
  const close=document.createElement('button');close.className='papi-farm-close';close.textContent='×';close.setAttribute('aria-label','Çiftliği kapat');close.onclick=requestFarmExit;
  const frame=document.createElement('iframe');frame.title='Papi Farm';frame.src='papi-farm/index.html?v=20261209-hud&embedded=1';frame.allow='autoplay; fullscreen';el.style.paddingTop='env(safe-area-inset-top, 0px)';close.style.cssText='top:calc(env(safe-area-inset-top, 0px) + 12px);left:8px;width:40px;height:40px;z-index:1;display:grid;place-items:center;padding:0';el.append(frame,close);document.body.append(el);document.body.style.overflow='hidden';farmOverlay=el;close.focus();document.addEventListener('keydown',farmEscape);
 }
 function checkFarmLaunch(token){
  if(farmCheckedToken===token&&farmLaunchChecked)return;
  farmCheckedToken=token;farmLaunchChecked=true;farmEarly=false;
  fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-farm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'launch',t:token})}).then(r=>r.json()).then(d=>{if(farmCheckedToken!==token||(localStorage.getItem('ing_token')||'')!==token)return;if(d.ok&&Number.isFinite(d.now)){farmClockOffset=d.now-Date.now();farmEarly=d.early===true;updateFarmLaunch()}else farmLaunchChecked=false}).catch(()=>{if(farmCheckedToken===token)farmLaunchChecked=false});
 }
 function farmLaunchCard(){
  const card=document.createElement('button');card.type='button';card.className='papi-farm-launch';card.dataset.papiFarmLaunch='1';card.dataset.ggSource='papi-farm';
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/farm.webp" loading="lazy"><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag">YAKINDA</span><strong>Papi Farm</strong><span class="farm-launch-caption">Açılışa kalan süre</span><b class="farm-launch-time">24:00:00</b><small>Papi ile kendi çiftliğini kur ve büyüt</small></span>';
  card.onclick=openFarm;queueMicrotask(updateFarmLaunch);
  if(!farmLaunchTimer)farmLaunchTimer=setInterval(()=>{if(!document.querySelector('[data-papi-farm-launch]')){clearInterval(farmLaunchTimer);farmLaunchTimer=null;return}updateFarmLaunch()},1000);
  if(!window.dmTeacherPortalMode)checkFarmLaunch(localStorage.getItem('ing_token')||'');
  return card;
 }
 function launchCountdownMarkup(){
  return '<span class="launch-countdown" role="timer" aria-label="Açılışa kalan süre">'+
   ['GÜN','SAAT','DAKİKA','SANİYE'].map((label,i)=>'<span class="launch-counter"><b data-launch-unit="'+i+'">00</b><small>'+label+'</small></span>').join('')+'</span>';
 }
 function paintLaunchCountdown(card,remaining){
  const values=[Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];
  card.querySelectorAll('[data-launch-unit]').forEach((el,i)=>{
   const value=String(values[i]).padStart(2,'0');
   if(el.textContent!==value)el.textContent=value;
  });
  const countdown=card.querySelector('.launch-countdown');
  countdown.hidden=remaining<=0;
  countdown.setAttribute('aria-label',values[0]+' gün '+values[1]+' saat '+values[2]+' dakika '+values[3]+' saniye');
 }
 function exclusiveLaunchActions(){
  return '<span class="launch-cta-row"><button type="button" class="farm-launch-play">Oyna</button>'+
   '<button type="button" class="launch-premium-pro"><span aria-hidden="true">♛</span> Premium Pro’ya Özel</button></span>';
 }
 function premiumPlans(source){
  if(window.DMSatis?.planlar)window.DMSatis.planlar(source,'premium_pro');
  else if(window.dmAndroidBilling?.open)window.dmAndroidBilling.open(source);
  else window.yoToast?.('Paketler şu an yüklenemedi. Tekrar dene.');
 }
 function kartopuLaunchCard(){
  const game=window.dmKartopu;
  const card=document.createElement('div');
  card.className='papi-farm-launch papi-hazine-launch launch-exclusive';
  card.dataset.ggSource='papi-kartopu';
  card.setAttribute('role','group');card.setAttribute('aria-label','Papi Kartopu Düellosu');
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/kartopu.webp" loading="lazy" decoding="async"><span class="farm-launch-shade"></span>'+
   '<span class="farm-launch-copy"><span class="farm-launch-tag"></span><strong>Papi Kartopu Düellosu</strong>'+
   '<span class="farm-launch-caption"></span>'+launchCountdownMarkup()+
   '<span class="launch-cta-row"><button type="button" class="farm-launch-play">Oyna</button>'+
   '<button type="button" class="launch-premium-pro">Erken Erişim</button></span></span>';
  const play=card.querySelector('.farm-launch-play'),early=card.querySelector('.launch-premium-pro');
  play.onclick=()=>game.openSolo();early.onclick=()=>game.openSolo(true);
  const tick=()=>{
   const remaining=Math.max(0,Math.ceil((game.launchAt-game.now())/1000));
   paintLaunchCountdown(card,remaining);
   card.dataset.playable=String(!remaining);
   card.querySelector('.farm-launch-tag').textContent=remaining?'13 ARALIK · 16:00':'YENİ OYUN';
   card.querySelector('.farm-launch-caption').textContent=remaining?'Açılışa kalan süre':'Doğru kelimeyi seç, kartopunu fırlat!';
   play.hidden=remaining>0;early.hidden=remaining===0;
   return remaining;
  };
  if(tick()){
   const timer=setInterval(()=>{if(!card.isConnected||!tick())clearInterval(timer);},1000);
  }
  return card;
 }
 const sapanLaunchAt=Date.parse('2026-11-30T17:00:00+03:00');
 let sapanLaunchTimer=null;
 function updateSapanLaunch(){
  const early=window.dmSapanFirtinasi?.isIrmakAccount?.()===true&&Date.now()<sapanLaunchAt;
  const remaining=early?0:Math.max(0,Math.ceil((sapanLaunchAt-Date.now())/1000));
  document.querySelectorAll('[data-papi-sapan-launch]').forEach(card=>{
   paintLaunchCountdown(card,remaining);
   card.dataset.playable=String(!remaining);
   card.querySelector('.farm-launch-time').hidden=remaining>0;
   card.querySelector('.farm-launch-tag').textContent=remaining?'YAKINDA':early?'ERKEN ERİŞİM':'YENİ OYUN';
   card.querySelector('.farm-launch-caption').textContent=remaining?'Açılışa kalan süre · 30 Kasım 17:00':'Sapanı ger, kelime kulelerini yık';
   card.disabled=remaining>0;
  });
 }
 function sapanLaunchCard(){
  const card=document.createElement('button');card.type='button';card.className='papi-farm-launch papi-sapan-launch';card.dataset.papiSapanLaunch='1';card.dataset.ggSource='papi-sapan';
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/sapan.webp" loading="lazy"><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag">YAKINDA</span><strong>Papi Sapan Fırtınası</strong><span class="farm-launch-caption">Açılışa kalan süre · 30 Kasım 17:00</span>'+launchCountdownMarkup()+'<b class="farm-launch-time" hidden>Oyna</b><small>Sapanı ger, kelime kulelerini yık</small></span>';
  card.onclick=()=>{if(!card.disabled)window.papiSapanFirtinasiAc?.();};
  queueMicrotask(updateSapanLaunch);
  if(!sapanLaunchTimer)sapanLaunchTimer=setInterval(()=>{if(!document.querySelector('[data-papi-sapan-launch]')){clearInterval(sapanLaunchTimer);sapanLaunchTimer=null;return}updateSapanLaunch()},1000);
  return card;
 }
 const siegeAt=Date.parse('2027-01-12T00:30:00+03:00');
 function siegeCard(){
  const card=document.createElement('div');
  card.className='papi-farm-launch papi-sapan-launch papi-dortnala-launch';
  card.dataset.ggSource='papi-kusatma';
  card.setAttribute('role','group');card.setAttribute('aria-label','Papi Kale Kuşatması');
  card.innerHTML='<img alt="" src="papi-kusatma/cover.webp" loading="lazy"><span class="farm-launch-shade" style="background:linear-gradient(90deg,#081536eb,transparent 95%)"></span><span class="farm-launch-copy"><span class="farm-launch-tag"></span><strong>Papi Kale Kuşatması</strong><span class="farm-launch-caption">90 saniye · Zafer ödülü 300 XP + 50 altın</span>'+launchCountdownMarkup()+'<span class="launch-cta-row"><button type="button" class="farm-launch-play">Oyna</button></span></span>';
  const play=card.querySelector('button');
  function tick(){
   const left=Math.max(0,Math.ceil((siegeAt-Date.now())/1000));
   paintLaunchCountdown(card,left);play.disabled=left>0;card.dataset.playable=String(!left);
   card.querySelector('.farm-launch-tag').textContent=left?'12 OCAK · 00.30':'TEK KİŞİLİK';
   return left;
  }
  if(tick()){const id=setInterval(()=>{if(!card.isConnected||!tick())clearInterval(id)},1000)}
  play.onclick=()=>{
   if(tick()||window.dmTeacherPortalMode||document.getElementById('dmSiege'))return;
   const owner=who(),token=localStorage.getItem('ing_token');
   if(!owner||!token){window.yoToast?.('Kişisel hesabına giriş yap.');return;}
   const d=document.createElement('dialog'),frame=document.createElement('iframe');
   d.id='dmSiege';d.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:none;width:100%;height:100dvh;max-width:none;max-height:none;background:#090f21';
   frame.title='Papi Kale Kuşatması';frame.allow='autoplay; fullscreen';frame.style.cssText='display:block;border:none;width:100%;height:100%';
   const close=()=>d.close();
   frame.dmSiegeClose=close;
    frame.dmSiegeOffer=onReady=>{if(d.open&&owner===who()&&token===localStorage.getItem('ing_token')&&!window.dmTeacherPortalMode)window.dmPremiumPlayOffer?.open({game:'kusatma',onReady:()=>{if(d.open&&token===localStorage.getItem('ing_token'))onReady();},onPlans:close});};
    frame.dmSiegePlans=()=>{close();premiumPlans('papi-kusatma');};
   frame.dmSiegeRequest=async fields=>{
    const valid=()=>d.open&&!window.dmTeacherPortalMode&&owner===who()&&token===localStorage.getItem('ing_token');
    if(!valid())throw Error('Oturum değişti.');
    const r=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-kusatma',{
     method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,t:token}),signal:AbortSignal.timeout(10000)});
    const data=await r.json();
    if(!valid()||!r.ok||!data.ok)throw Error(data.message||'Oyun sunucusuna bağlanılamadı.');
    if(data.yo)window.dmApplyRewardState?.(data.yo,owner);
    delete data.yo;return data;
   };
   d.addEventListener('close',()=>{document.removeEventListener('dm:logout',close);d.remove();play.focus()},{once:true});
   document.addEventListener('dm:logout',close);
   frame.src='papi-kusatma/index.html';d.append(frame);document.body.append(d);d.showModal();
  };
  return card;
 }
 const dortnalaLaunchAt=Date.parse('2026-12-11T00:00:00+03:00');
 let dortnalaOverlay=null;
 function openDortnala(options){
  if(dortnalaOverlay?.open)return;
  const token=localStorage.getItem('ing_token')||'', owner=who();
  const sameAccount=()=>token===localStorage.getItem('ing_token')&&owner===who()&&!window.dmTeacherPortalMode;
  if(!token||!logged()||window.dmGuestMode){window.yoToast?.('Oynamak için kişisel öğrenci hesabına giriş yap.');return;}
  if(Date.now()<dortnalaLaunchAt){window.yoToast?.('Papi Dörtnala 11 Aralık’ta açılıyor.');return;}
  const dialog=document.createElement('dialog'),frame=document.createElement('iframe'),origin=document.activeElement;
  dialog.setAttribute('aria-label','Papi Dörtnala');
  dialog.style.cssText='position:fixed;inset:0;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;border:0;background:#102b21;overflow:hidden';
  frame.title='Papi Dörtnala';frame.allow='autoplay; fullscreen';
  frame.style.cssText='display:block;width:100%;height:100%;border:0';
  if(document.documentElement.classList.contains('dm-native-ios')) {
   frame.dataset.safeTop=getComputedStyle(document.documentElement).getPropertyValue('--dm-ios-top-safe').trim();
  }
  if(window.dmSesAcik===false||window.dmSoundEnabled===false)frame.dataset.sound='off';
  let lastRun=null;
  const creditedRuns=new Set();
  const team=options?.team===true;
  const api=async(fields,closing=false)=>{
   if(!sameAccount()||(!closing&&!dialog.open))throw Error('Hesabına tekrar giriş yap.');
   const response=await fetch(apiURL,{
    method:'POST',body:JSON.stringify({...fields,islem:'dortnala',ogrenci:owner,t:token}),signal:AbortSignal.timeout(7000)
   });
   const data=await response.json();
   if(!sameAccount()||(!closing&&!dialog.open))throw Error('Hesap değişti. Oyunu yeniden aç.');
   if(!response.ok||data.ok===false)throw Error(data.mesaj||'Yarışa bağlanılamadı.');
   if(data.yo)window.dmApplyRewardState?.(data.yo,owner);
   const {yo,...race}=data;
   return race;
  };
  frame.dmDortnalaRequest=async fields=>{
   // Keep the run key even when start's response does not arrive.
   if(fields.action==='start'){
    lastRun=fields.run;
    if(team)fields={...fields,teamTicket:await window.dmTeam.premiumTicket(fields.run)};
   }
   const race=await api(fields);
   if(team&&fields.action==='start'&&race.teamEnrolled===false)
    window.yoToast?.('Takım kaydı açılamadı. Yarış kişisel ödül kazandırır.');
   if(race.result||race.limited)lastRun=null;
   if(race.teamPoints&&!creditedRuns.has(race.run)){
    creditedRuns.add(race.run);
    window.dmTeam?.credited(race.teamPoints);
   }
   return race;
  };
  const close=()=>{if(dialog.open)dialog.close();};
  const back=()=>{if(frame.contentWindow?.dmDortnalaBack)frame.contentWindow.dmDortnalaBack();else close();};
  frame.dmDortnalaClose=close;
   frame.dmDortnalaOffer=onReady=>{if(sameAccount()&&dialog.open)window.dmPremiumPlayOffer?.open({game:'dortnala',onReady:()=>{if(sameAccount()&&dialog.open)onReady();},onPlans:close});};
  frame.dmDortnalaPlans=plan=>{
   if(!sameAccount()||!dialog.open)return;
   close();
   if(window.DMSatis?.planlar)window.DMSatis.planlar('papi-dortnala',plan);
   else window.dmAndroidBilling?.open?.('papi-dortnala');
  };
  frame.src='papi-dortnala/index.html?v=6';
  dialog.addEventListener('cancel',event=>{event.preventDefault();back();});
  const guard=setInterval(()=>{if(!sameAccount())close();},1000);
  dialog.addEventListener('close',()=>{
   if(lastRun&&sameAccount())void api({action:'quit',run:lastRun},true).catch(()=>{});
   clearInterval(guard);
   document.removeEventListener('dm:logout',close);
   dialog.remove();dortnalaOverlay=null;
   window.dmViewHistory?.leave(dialog);
   origin?.focus({preventScroll:true});
  },{once:true});
  document.addEventListener('dm:logout',close);
  dialog.append(frame);document.body.append(dialog);dialog.showModal();
  dortnalaOverlay=dialog;
  window.dmViewHistory?.track(dialog,{close,back});
 }
 window.papiDortnalaAc=openDortnala;
 function dortnalaLaunchCard(){
  const card=document.createElement('div');
  const remaining=Math.max(0,Math.ceil((dortnalaLaunchAt-Date.now())/1000));
  card.className='papi-farm-launch papi-sapan-launch papi-dortnala-launch';
  card.dataset.papiDortnalaLaunch='1';card.dataset.ggSource='papi-dortnala';card.dataset.playable=String(!remaining);
  card.setAttribute('role','group');card.setAttribute('aria-label','Papi Dörtnala');
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/dortnala.webp" loading="lazy" decoding="async"><span class="farm-launch-shade" style="background:linear-gradient(90deg,rgba(62,34,18,.97),rgba(87,48,23,.73) 45%,rgba(87,48,23,.03) 80%)"></span><span class="farm-launch-copy"><span class="farm-launch-tag">'+(remaining?'11 ARALIK':'YENİ OYUN')+'</span><strong>Papi Dörtnala</strong><span class="farm-launch-caption">4 at yarışıyor · Finiş için 12 doğru</span>'+launchCountdownMarkup()+'<span class="launch-cta-row"><button type="button" class="farm-launch-play">Oyna</button></span></span>';
  paintLaunchCountdown(card,remaining);
  card.querySelector('.farm-launch-play').disabled=Boolean(remaining);
  card.querySelector('.farm-launch-play').onclick=openDortnala;
  return card;
 }
 const hazineLaunchAt=Date.parse('2026-12-10T19:00:00+03:00');
 let hazineLaunchTimer=null;
 function updateHazineLaunch(){
  const early=window.dmHazineAvi?.isIrmakAccount?.()===true&&Date.now()<hazineLaunchAt;
  const remaining=early?0:Math.max(0,Math.ceil((hazineLaunchAt-Date.now())/1000));
  document.querySelectorAll('[data-papi-hazine-launch]').forEach(card=>{
   paintLaunchCountdown(card,remaining);
   card.dataset.playable=String(!remaining);
   card.querySelector('.farm-launch-tag').textContent=remaining?'10 ARALIK · 19:00':early?'ERKEN ERİŞİM':'YENİ OYUN';
   card.querySelector('.farm-launch-caption').textContent=remaining?'Açılışa kalan süre · 10 Aralık 19:00':'6 3D Ada · 100 Bölüm İngilizce Macera';
  });
 }
 const craneLaunchAt=Date.parse('2026-12-08T16:00:00+03:00');
 let craneLaunchTimer=null;
 function craneLaunchCard(){
  const card=document.createElement('div');
  card.className='papi-farm-launch papi-hazine-launch launch-exclusive';
  card.dataset.ggSource='papi-vinc-operatoru';
  
  card.setAttribute('role','group');
  card.setAttribute('aria-label','Papi Vinç Operatörü');
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/vinc.webp" loading="lazy" decoding="async"><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag">YENİ OYUN</span><strong>Papi Vinç Operatörü</strong><span class="farm-launch-caption">Vinç kullan, kelimeleri çöz ve kendi şehrini kur.</span>'+launchCountdownMarkup()+exclusiveLaunchActions()+'<small>13 kıta · 39 inşaat alanı</small></span>';
  const open=()=>window.dmVincOperatoru?.open();
  card.querySelector('.farm-launch-play').onclick=open;
  card.querySelector('.launch-premium-pro').onclick=open;
  const play=card.querySelector('.farm-launch-play');
  const tick=()=>{
   const remaining=previewActive()?0:Math.max(0,Math.ceil((craneLaunchAt-Date.now())/1000));
   paintLaunchCountdown(card,remaining);
   card.dataset.playable=String(!remaining);
   card.querySelector('.farm-launch-tag').textContent=remaining?'8 ARALIK · 16:00':'YENİ OYUN';
   card.querySelector('.farm-launch-caption').textContent=remaining?'Açılışa kalan süre':'Vinç kullan, kelimeleri çöz ve kendi şehrini kur.';
   play.hidden=remaining>0;
   return remaining;
  };
  clearInterval(craneLaunchTimer);
  if(tick())craneLaunchTimer=setInterval(()=>{
   if(!card.isConnected){clearInterval(craneLaunchTimer);return}
   if(!tick()){clearInterval(craneLaunchTimer);window.dmGamesUI?.refresh?.()}
  },1000);
  return card;
 }
 async function openHazine(){
   const knownPlan=window.dmAndroidPlan?.plan||window.DMSatis?.plan?.();
   if(knownPlan==='premium_pro'||window.dmHazineAvi?.isIrmakAccount?.()===true){window.papiHazineAviAc?.();return;}
   if(knownPlan&&knownPlan!=='premium_pro'){premiumPlans('papi-hazine-avi');return;}
   const owner=localStorage.getItem('ing_token')||'';
   try{
    const res=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing',{method:'POST',headers:{'Content-Type':'application/json','x-diji-token':owner},body:JSON.stringify({action:'status'})});
    const st=await res.json();
    if(owner!==(localStorage.getItem('ing_token')||''))return;
    if(res.ok&&st?.plan==='premium_pro'){window.papiHazineAviAc?.();return;}
    premiumPlans('papi-hazine-avi');
   }catch{premiumPlans('papi-hazine-avi');}
 }
 function hazineLaunchCard(){
  const card=document.createElement('div');card.className='papi-farm-launch papi-hazine-launch launch-exclusive';card.dataset.papiHazineLaunch='1';card.dataset.ggSource='papi-hazine-avi';card.setAttribute('role','group');card.setAttribute('aria-label','Papi Hazine Avı');
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/hazine.webp" loading="lazy"><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag">10 ARALIK · 19:00</span><strong>Papi Hazine Avı</strong><span class="farm-launch-caption">Açılışa kalan süre · 10 Aralık 19:00</span>'+launchCountdownMarkup()+exclusiveLaunchActions()+'<small>6 3D ada, 100 bölüm İngilizce hazine macerası</small></span>';
  card.querySelector('.farm-launch-play').onclick=openHazine;
  card.querySelector('.launch-premium-pro').onclick=openHazine;
  queueMicrotask(updateHazineLaunch);
  if(!hazineLaunchTimer)hazineLaunchTimer=setInterval(()=>{if(!document.querySelector('[data-papi-hazine-launch]')){clearInterval(hazineLaunchTimer);hazineLaunchTimer=null;return}updateHazineLaunch()},1000);
  return card;
 }

 const kelimeAviLaunchAt=Date.parse('2026-12-15T16:30:00+03:00');
 let kelimeAviTimer=null,kelimeAviBusy=false,kelimeAviOverlay=null;
 const kelimeAviToken=()=>localStorage.getItem('ing_token')||'';
 function closeKelimeAvi(){
  kelimeAviOverlay?.remove();
  kelimeAviOverlay=null;
  delete window.dmKelimeAviSession;
 }
 document.addEventListener('dm:logout',closeKelimeAvi);
 async function openKelimeAvi(early=false){
  if(kelimeAviBusy||kelimeAviOverlay||(!early&&Date.now()<kelimeAviLaunchAt&&!previewActive()))return;
  const owner=kelimeAviToken(),id=account();
  if(!logged()||!owner||window.dmGuestMode){window.yoToast?.('Oynamak için öğrenci hesabına giriş yap.');return}
  kelimeAviBusy=true;
  const sameAccount=()=>owner===kelimeAviToken()&&id===account();
  try{
   const res=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing',{
    method:'POST',headers:{'Content-Type':'application/json','x-diji-token':owner},body:JSON.stringify({action:'status'})
   });
   const status=await res.json();
   if(!sameAccount())return;
   if(!res.ok||status.role!=='student')throw Error('Öğrenci hesabı doğrulanamadı.');
   if(Date.now()<kelimeAviLaunchAt&&!previewFromStatus(status)&&status.plan!=='premium_pro'){
    const dialog=document.createElement('dialog');
    dialog.className='pha-launch-modal pha-premium-dialog';
    dialog.setAttribute('aria-label','Papi Balıkçı erken erişim');
    dialog.innerHTML='<div class="pha-launch-body"><span class="pha-launch-pill">♛ PREMIUM PRO</span><h2>Erken erişim</h2><p>Premium Pro ile Papi Balıkçı’nı hemen oyna.</p><button type="button" class="pha-launch-cta">Premium Pro ol, şimdi oyna</button><form method="dialog"><button type="submit">Kapat</button></form></div>';
    dialog.querySelector('.pha-launch-cta').onclick=()=>{dialog.close();premiumPlans('papi-kelime-avi-erken-erisim')};
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);dialog.showModal();return;
   }
   const overlay=document.createElement('div');
   overlay.className='papi-farm-overlay';
   overlay.innerHTML='<iframe title="Papi Balıkçı" allow="autoplay"></iframe>';
   window.dmKelimeAviSession={
    id:String(status.student_id||id).toLocaleLowerCase('tr'),
    unlimited:previewFromStatus(status)||status.plan==='premium_pro',
    close:closeKelimeAvi,
    premium:()=>{if(sameAccount()){closeKelimeAvi();premiumPlans('papi-kelime-avi')}},
    reward:(child,result)=>{
     if(sameAccount()&&kelimeAviOverlay===overlay&&overlay.querySelector('iframe').contentWindow===child)
      window.dmArcadeRewards?.record('balikci',result);
    },
    rewarded:async()=>{
     if(!sameAccount()||kelimeAviOverlay!==overlay)return false;
     if(!window.dmAndroidAds?.show||window.dmAndroidPlacements?.rewardEnabled?.()===false||window.dmAndroidPlacements?.rewardAllowed?.('energy')===false)return false;
     const result=await window.dmAndroidAds.show('energy');
     return sameAccount()&&kelimeAviOverlay===overlay&&result?.completed===true&&result.test!==true;
    }
   };
   kelimeAviOverlay=overlay;
   overlay.querySelector('iframe').src='papi-kelime-avi/index.html?v=7-exit-btn';
   document.body.append(overlay);
   window.dmHistory?.track?.(overlay,{close:closeKelimeAvi});
  }catch{window.yoToast?.('Papi Balıkçı açılamadı. Tekrar dene.');}
  finally{kelimeAviBusy=false;}
 }
 function kelimeAviLaunchCard(){
  const card=document.createElement('div');
  card.className='papi-farm-launch papi-hazine-launch launch-exclusive';
  card.dataset.ggSource='papi-kelime-avi';
  card.setAttribute('role','group');
  card.setAttribute('aria-label','Papi Balıkçı');
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/balikci.webp" loading="lazy"><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag"></span><strong>Papi Balıkçı</strong><span class="farm-launch-caption">Üç ada, altı görev ve kelimeli balıklar</span>'+launchCountdownMarkup()+'<span class="launch-cta-row"><button type="button" class="farm-launch-play">Oyna</button><button type="button" class="launch-premium-pro" data-kelime-early><span aria-hidden="true">♛</span> Erkenden oyna</button></span></span>';
  const play=card.querySelector('.farm-launch-play');
  const early=card.querySelector('[data-kelime-early]');
  play.onclick=()=>openKelimeAvi();
  early.onclick=()=>openKelimeAvi(true);
  const tick=()=>{
   const remaining=previewActive()?0:Math.max(0,Math.ceil((kelimeAviLaunchAt-Date.now())/1000));
   paintLaunchCountdown(card,remaining);
   card.querySelector('.farm-launch-tag').textContent=remaining?'15 ARALIK · 16:30':'YENİ OYUN';
   play.hidden=remaining>0;
   early.hidden=remaining<=0;
   return remaining;
  };
  if(kelimeAviTimer)clearInterval(kelimeAviTimer);
  if(tick())kelimeAviTimer=setInterval(()=>{if(!card.isConnected||!tick()){clearInterval(kelimeAviTimer);kelimeAviTimer=null}},1000);
  return card;
 }
 const kafaLaunchAt=Date.parse('2026-12-08T15:30:00+03:00');
 const kafaEarlyAccess=previewActive;
 let kafaLaunchTimer=null,kafaEntryBusy=false,kafaOverlay=null;
 async function openKafaKupasi(){
  if(kafaOverlay||kafaEntryBusy)return;
  if(Date.now()<kafaLaunchAt&&!kafaEarlyAccess()){
   window.yoToast?.('Papi Kafa Kupası 8 Aralık saat 15.30’da açılıyor.');
   return;
  }
  const token=localStorage.getItem('ing_token')||'';
  if(!token){window.yoToast?.('Oynamak için hesabına giriş yap.');return;}
  kafaEntryBusy=true;
  try{
   const response=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing',{
    method:'POST',headers:{'Content-Type':'application/json','x-diji-token':token},
    body:JSON.stringify({action:'status'})
   });
   if(!response.ok)throw new Error('Membership status unavailable');
   const status=await response.json();
   if(token!==localStorage.getItem('ing_token')||window.dmTeacherPortalMode)return;
   const early=previewFromStatus(status);
   if(Date.now()<kafaLaunchAt&&!early)return;
   if(status.role!=='student'||(!early&&status.plan!=='premium_pro')){premiumPlans('papi-kafa-kupasi');return;}
   const opener=document.activeElement;
   const overlay=document.createElement('dialog');
   overlay.setAttribute('aria-label','Papi Kafa Kupası');
   overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;background:#080d19;';
   const frame=document.createElement('iframe');
   frame.title='Papi Kafa Kupası';
   frame.dataset.profile=account();
   frame.style.cssText='display:block;width:100%;height:100%;border:0';
   frame.dmRewardRound={
    start:(level,options)=>window.dmArcadeRewards.start('kafa',level,options),
    wallet:()=>window.dmArcadeRewards.kafaWallet(),
    complete:(round,result,onSaved)=>window.dmArcadeRewards.complete(round,result,onSaved)
   };
   frame.src='papi-kafa-kupasi/solo.html?v=20261212-kafa-market';
   const closeMessage=event=>{
    if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.channel==='dm-kafa-kupasi'&&event.data.type==='close')overlay.close();
   };
   overlay.addEventListener('close',()=>{
    window.removeEventListener('message',closeMessage);overlay.remove();kafaOverlay=null;opener?.focus();
   },{once:true});
   overlay.append(frame);document.body.append(overlay);overlay.showModal();kafaOverlay=overlay;
   window.addEventListener('message',closeMessage);
  }catch{window.yoToast?.('Oyun açılamadı. Tekrar dene.');}
  finally{kafaEntryBusy=false;}
 }
 function kafaLaunchCard(){
  const card=document.createElement('div');
  card.className='papi-farm-launch launch-exclusive';
  card.dataset.ggSource='papi-kafa-kupasi';
  card.setAttribute('role','group');card.setAttribute('aria-label','Papi Kafa Kupası');
  card.innerHTML='<img alt="" src="games-assets/voxel-v1/kafa.webp" loading="lazy" decoding="async"><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag"></span><strong>Papi Kafa Kupası</strong><span class="farm-launch-caption">5 seviye</span>'+launchCountdownMarkup()+exclusiveLaunchActions()+'</span>';
  card.querySelector('.farm-launch-play').onclick=openKafaKupasi;
  card.querySelector('.launch-premium-pro').onclick=()=>premiumPlans('papi-kafa-kupasi');
  const paint=item=>{
   const early=Date.now()<kafaLaunchAt&&kafaEarlyAccess();
   const remaining=early?0:Math.max(0,Math.ceil((kafaLaunchAt-Date.now())/1000));
   paintLaunchCountdown(item,remaining);
   item.dataset.playable=String(!remaining);
   item.querySelector('.farm-launch-tag').textContent=remaining?'8 ARALIK · 15.30':early?'ERKEN ERİŞİM':'YENİ OYUN';
   item.querySelector('.farm-launch-play').textContent=remaining?'Açılış 15.30':'Oyna';
  };
  paint(card);
  if(!kafaLaunchTimer)kafaLaunchTimer=setInterval(()=>{
   const current=document.querySelector('[data-gg-source="papi-kafa-kupasi"]');
   if(!current){clearInterval(kafaLaunchTimer);kafaLaunchTimer=null;return;}
   paint(current);
  },1000);
  return card;
 }
 function featuredGame(card){
  const {ggId:id,ggTitle:title,ggGate:gate}=card.dataset;
  const surf=card.id.startsWith('papiDalgaSorfu');
  const open=allowed(gate);
  const action=open?'Oyna':(window.DijiProgressionCatalog?.gates[gate]||30)+'. seviyede açılır';
  const description=surf?'Dalgaları aş ve doğru kelimeyi yakala.':'Doğru kelimeyi seç ve golünü at.';
  const button=document.createElement('button');
  button.type='button';
  button.className='papi-farm-launch gg-featured-game '+(surf?'gg-featured-surf':'gg-featured-goal');
  button.dataset.ggSource=id;
  button.dataset.playable=String(open);
  button.innerHTML='<img alt="" src="'+(surf?'games-assets/voxel-v1/surf.webp':'games-assets/voxel-v1/gol.webp')+'" loading="lazy" decoding="async"><span class="farm-launch-shade"></span>'+
   '<span class="farm-launch-copy"><strong>'+esc(title)+'</strong><span class="farm-launch-caption">'+description+
   '</span><b class="farm-launch-time">'+esc(action)+'</b></span>';
  button.onclick=()=>premiumEntry(card);
  return button;
 }
 let launchShelfRefresh;

 let classroomFullscreenPending=false,classroomFullscreenTimer;
 const classroomSurfaces='#halatCekmeOverlay,#dmCastleWarsOverlay,.dm-sr-overlay,#kelimeGolu,#wordWheel,#papiCards,#dmKartopu.kt-classroom,#dmListenPick,dialog[aria-label$=" · Sınıfta Oyna"]';
 const exitSelectors='[data-close],[data-exit],[data-hc-close],[data-hc-setup-close],[data-pc-setup-close],[data-ww-setup-close],.pc-close,.ww-close,.kg-back,.kg-exit,#exit,#leave,#close,#setup-close,#race-close,#result-close,#summary-exit,#setup-close,#btn-exit,#btn-modal-exit,[aria-label*="kapat" i],[aria-label*="çık" i]';
 function ensureClassroomExit(surface){
  if(surface.id==='dmListenPick')return; // Its shadow header has its own persistent exit.
  const frame=surface.querySelector('iframe');
  let scope=surface,doc=document;
  if(frame){try{doc=frame.contentDocument;if(!doc?.body||doc.readyState==='loading')return;scope=doc.body}catch{return}}
  const candidates=[...scope.querySelectorAll(exitSelectors)].filter(b=>b.tagName==='BUTTON'&&!b.classList.contains('dm-classroom-exit-fallback')&&b.getClientRects().length);
  const top=candidates.some(b=>b.getBoundingClientRect().top<100&&!b.disabled);
  let fallback=scope.querySelector('.dm-classroom-exit-fallback');
  if(top||!candidates.length&&!frame){fallback?.remove();return}
  if(fallback)return;
  fallback=doc.createElement('button');fallback.type='button';fallback.className='dm-classroom-exit-fallback';fallback.textContent='✕ Çıkış';
  fallback.style.cssText='position:fixed;top:10px;right:12px;z-index:2147483646;font:900 18px system-ui;padding:10px 15px;border:2px solid #fff;border-radius:12px;background:#a82541;color:#fff;box-shadow:0 3px 10px #0018;cursor:pointer;touch-action:manipulation';
  fallback.onclick=()=>{const target=[...scope.querySelectorAll(exitSelectors)].find(b=>b.tagName==='BUTTON'&&!b.classList.contains('dm-classroom-exit-fallback')&&!b.disabled&&b.getClientRects().length);if(target)target.click();else if(frame)surface.close?.()};
  scope.append(fallback);
 }
 function enterClassroomFullscreen(){
  if(!window.dmTeacherPortalMode||classroomFullscreenPending)return;
  if(classroomFullscreenTimer)return;
  const doc=document.documentElement,request=doc.requestFullscreen||doc.webkitRequestFullscreen;
  let seen=false,started=Date.now(),owned=false;
  const check=()=>{
   const active=[...document.querySelectorAll(classroomSurfaces)].filter(e=>!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&(e.tagName!=='DIALOG'||e.open));
   if(active.length){seen=true;active.forEach(ensureClassroomExit)}
   else if(seen||Date.now()-started>30000){
    clearInterval(classroomFullscreenTimer);classroomFullscreenTimer=null;
    if(owned&&(document.fullscreenElement||document.webkitFullscreenElement))(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{});
   }
  };
  classroomFullscreenTimer=setInterval(check,300);
  if(!request||document.fullscreenElement||document.webkitFullscreenElement)return;
  classroomFullscreenPending=true;
  try{Promise.resolve(request.call(doc)).then(()=>{owned=true}).catch(()=>{}).finally(()=>{classroomFullscreenPending=false})}
  catch{classroomFullscreenPending=false}
 }
 function classroomListeningCard(){
  const card=document.createElement('button');
  card.type='button';
  card.className='gg-shelf-card gg-list-row gg-classroom-card';
  card.dataset.ggSource='dinle-ve-sec';
  card.innerHTML='<span class="gg-row-copy"><strong>Dinle ve Seç</strong><small>Sınıfta Oyna</small></span><span class="gg-row-action" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5a1 1 0 0 1 1.5-.86l11 7a1 1 0 0 1 0 1.72l-11 7A1 1 0 0 1 8 19z"/></svg></span>';
  card.prepend(classroomCoverArt('dinle-ve-sec'));
  card.onclick=async()=>{
   if(!window.dmTeacherPortalMode||card.disabled)return;
   card.disabled=true;
   enterClassroomFullscreen();
   let active=true;
   const close=()=>{active=false;document.getElementById('dmListenPick')?.close()};
   document.addEventListener('dm:logout',close,{once:true});
   const clear=()=>document.removeEventListener('dm:logout',close);
   try{
    const [game]=await Promise.all([
     import('./teacher-listen-pick.js?v=5'),
     window.DMTeacherActivityVocabulary||import('./teacher-activity-vocabulary.js?v=3')
    ]);
    await game.open(()=>active&&window.dmTeacherPortalMode);
    const dialog=document.getElementById('dmListenPick');
    if(dialog?.open)dialog.addEventListener('close',clear,{once:true});
    else clear();
   }catch{clear();window.yoToast?.('Dinle ve Seç yüklenemedi. Sayfayı yenileyin.');}
   finally{card.disabled=false;}
  };
  return card;
 }
 function classroomFishingCard(){
  const card=document.createElement('button');
  card.type='button';card.className='gg-shelf-card gg-list-row gg-classroom-card';
  card.dataset.ggSource='papi-balikci-sinif';
  card.innerHTML='<span class="gg-row-copy"><strong>Papi Balıkçı</strong><small>Sınıfta Oyna</small></span><span class="gg-row-action" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5a1 1 0 0 1 1.5-.86l11 7a1 1 0 0 1 0 1.72l-11 7A1 1 0 0 1 8 19z"/></svg></span>';
  card.prepend(classroomCoverArt('papi-balikci-sinif'));
  card.querySelector('.gg-row-action').style.cssText='width:50px!important;height:50px!important;min-width:0!important;border:0!important;border-bottom:4px solid #d49806!important;border-radius:50%!important;background:#ffc82d!important;color:#543600!important;box-shadow:none!important';
  card.onclick=()=>{
   if(!window.dmTeacherPortalMode||window.dmPapiBalikciClassroom)return;
   enterClassroomFullscreen();
   const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Papi Balıkçı · Sınıfta Oyna');
   Object.assign(dialog.style,{position:'fixed',inset:'0',margin:'0',padding:'0',border:'0',width:'100vw',height:'100dvh',maxWidth:'none',maxHeight:'none',background:'#082b41'});
   const frame=document.createElement('iframe');frame.title='Papi Balıkçı · Sınıfta Oyna';frame.allow='autoplay; fullscreen';
   Object.assign(frame.style,{width:'100%',height:'100%',border:'0',display:'block'});
   const close=()=>{if(dialog.open)dialog.close()};
   const session={close,async words(){
    if(!window.dmTeacherPortalMode||window.dmPapiBalikciClassroom!==session)throw Error('Öğretmen oturumu kapalı');
    if(!(window.masterKelimeHavuzu||[]).length)await window.dijiKelimeHavuzunuYukle?.();
    if(!window.dmTeacherPortalMode||window.dmPapiBalikciClassroom!==session)throw Error('Öğretmen oturumu kapalı');
    return window.masterKelimeHavuzu||[]
   }};
   dialog.addEventListener('close',()=>{document.removeEventListener('dm:logout',close);if(window.dmPapiBalikciClassroom===session)delete window.dmPapiBalikciClassroom;dialog.remove();card.focus({preventScroll:true})},{once:true});
   document.addEventListener('dm:logout',close);
   window.dmPapiBalikciClassroom=session;
   frame.src='papi-balikci-sinif/index.html?v=20261225-units';
   dialog.append(frame);document.body.append(dialog);dialog.showModal();
  };
  return card
 }

 function fitFootball(dialog,frame){
  const v=window.visualViewport;
  const resize=()=>{
   const w=Math.min(innerWidth,v?.width||innerWidth),h=Math.min(innerHeight,v?.height||innerHeight);
   Object.assign(dialog.style,{position:'fixed',inset:'auto',left:(v?.offsetLeft||0)+'px',top:(v?.offsetTop||0)+'px',width:w+'px',height:h+'px',padding:'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)',boxSizing:'border-box',margin:'0',border:'0',maxWidth:'none',maxHeight:'none',overflow:'hidden',background:'#060e29',overscrollBehavior:'none'});
  };
  const obs=[[window,'resize'],[window,'orientationchange'],[v,'resize'],[v,'scroll'],[document,'fullscreenchange']];
  obs.forEach(([o,e])=>o?.addEventListener(e,resize));
  dialog.addEventListener('close',()=>obs.forEach(([o,e])=>o?.removeEventListener(e,resize)),{once:true});
  resize();
 }
 function openClassroomArcade(title,src,sessionKey){
  if(!window.dmTeacherPortalMode||window[sessionKey])return;
  enterClassroomFullscreen();
  const focusTarget=document.activeElement;
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label',title+' · Sınıfta Oyna');
  Object.assign(dialog.style,{position:'fixed',inset:'0',margin:'0',padding:'0',border:'0',width:'100vw',height:'100dvh',maxWidth:'none',maxHeight:'none',background:'#e9f4f1'});
  const frame=document.createElement('iframe');
  frame.title=title;frame.allow='autoplay; fullscreen';
  Object.assign(frame.style,{width:'100%',height:'100%',border:'0',display:'block'});
  const close=()=>{if(dialog.open)dialog.close();};
  const session={close,async words(){
   if(!window.dmTeacherPortalMode||window[sessionKey]!==session)throw Error('Öğretmen oturumu kapalı');
   if(!(window.masterKelimeHavuzu||[]).length)await window.dijiKelimeHavuzunuYukle?.();
   if(!window.dmTeacherPortalMode||window[sessionKey]!==session)throw Error('Öğretmen oturumu kapalı');
   return window.masterKelimeHavuzu||[];
  }};
  dialog.addEventListener('close',()=>{
   document.removeEventListener('dm:logout',close);
   if(window[sessionKey]===session)delete window[sessionKey];
   dialog.remove();focusTarget?.focus({preventScroll:true});
  },{once:true});
  document.addEventListener('dm:logout',close);
  window[sessionKey]=session;if(sessionKey==='dmPapiGolClassroom')fitFootball(dialog,frame);
  frame.src=src;
  dialog.append(frame);document.body.append(dialog);dialog.showModal();
 }
 function openPapiBalon(){
  openClassroomArcade('Papi Balon Düellosu','papi-balon-duellosu/index.html?v=20261225-race','dmPapiBalonClassroom');
 }
 function openPapiDortnalaClassroom(){
  openClassroomArcade('Papi Dörtnala','papi-dortnala/classroom.html?v=4','dmPapiDortnalaClassroom');
 }
 function launchBanners(launches,unified,now,student){

  const archery=student&&window.dmOkcu?[[window.dmOkcu.launchAt,()=>window.dmOkcu.card(launchCountdownMarkup,paintLaunchCountdown)]]:[];
  const kingdom=student&&window.dmKingdom?[[window.dmKingdom.launchAt,()=>window.dmKingdom.card(launchCountdownMarkup,paintLaunchCountdown)]]:[];
  const rush=student&&window.dmRush?[[window.dmRush.launchAt,()=>window.dmRush.card(launchCountdownMarkup,paintLaunchCountdown)]]:[];
  const castle=student&&window.dmKristal?[[window.dmKristal.launchAt,()=>window.dmKristal.card(launchCountdownMarkup,paintLaunchCountdown)]]:[];
  const mine=student&&window.dmMaden?[[window.dmMaden.launchAt,()=>window.dmMaden.card(launchCountdownMarkup,paintLaunchCountdown)]]:[];
  const ski=student&&window.dmZirve?[[window.dmZirve.launchAt,()=>window.dmZirve.card(launchCountdownMarkup,paintLaunchCountdown)]]:[];
  return (launches?[
   ...(student?[[siegeAt,siegeCard]]:[]),...kingdom,...rush,...archery,...castle,...mine,...ski,
   [kafaLaunchAt,kafaLaunchCard],
   [craneLaunchAt,craneLaunchCard],
   [hazineLaunchAt,hazineLaunchCard],
   [dortnalaLaunchAt,dortnalaLaunchCard]
  ]:unified?[
   ...(student?[[kafaLaunchAt,kafaLaunchCard],[craneLaunchAt,craneLaunchCard],[hazineLaunchAt,hazineLaunchCard]]:[]),
   ...(student?[[siegeAt,siegeCard]]:[]),...kingdom,...rush,...archery,...castle,...mine,...ski,
   [sapanLaunchAt,sapanLaunchCard],
   [farmLaunchAt-farmClockOffset,farmLaunchCard],
   ...(student?[[kelimeAviLaunchAt,kelimeAviLaunchCard],...(now>=dortnalaLaunchAt?[[dortnalaLaunchAt,dortnalaLaunchCard]]:[]),...(window.dmKartopu?[[window.dmKartopu.launchAt,kartopuLaunchCard]]:[])]:[])
  ]:[]);

 }
 const personalGame=card=>!outsideStudentCatalog(card)&&!duplicateStudentCards.has(card.id)&&
  ['solo','premium'].includes(card.dataset.ggCategory)&&!['papiSapanFirtinasiPremium','papiDortnalaPremium'].includes(card.id);
 let announcementCards=[];
 const teamSoloGames=[
  ...(window.dmOkcu?[{id:'papi-okcu',label:'Papi Efsane Okçu',art:'games-assets/voxel-v1/okcu.webp',launch:()=>window.dmOkcu.open()}]:[]),
  ...(window.dmRush?[{id:'papi-rush',label:'Papi Rush Express',art:'games-assets/voxel-v1/rush.webp',launch:()=>window.dmRush.open()}]:[]),
  ...(window.dmKristal?[{id:'papi-kristal',label:'Papi Kristal Kalesi',art:'games-assets/voxel-v1/kristal.webp',launch:()=>window.dmKristal.open()}]:[]),
  ...(window.dmMaden?[{id:'papi-maden',label:'Papi Kristal Madeni',art:'games-assets/voxel-v1/maden.webp',launch:()=>window.dmMaden.open()}]:[]),
  ...(window.dmZirve?[{id:'papi-zirve',label:'Papi Zirveden Kaçış',art:'games-assets/voxel-v1/zirve.webp',launch:()=>window.dmZirve.open()}]:[]),
  {id:'papi-dalga-sorfu',label:'Papi Dalga Sörfü',art:'games-assets/voxel-v1/surf.webp',teamPoints:true,launch:options=>window.papiDalgaSorfuAc(options)},
  {id:'kelime-golu',label:'Kelime Golü 3D',art:'games-assets/voxel-v1/gol.webp',teamPoints:true,launch:options=>window.dmPremiumSkillGames.open('word-goal',options)},
  {id:'papi-sapan',label:'Papi Sapan Fırtınası',art:'games-assets/voxel-v1/sapan.webp',teamPoints:true,launch:options=>window.papiSapanFirtinasiAc(options)},
  {id:'papi-dortnala',label:'Papi Dörtnala',art:'games-assets/voxel-v1/dortnala.webp',teamPoints:true,launch:openDortnala},
  {id:'papi-kafa-kupasi',label:'Papi Kafa Kupası',art:'games-assets/voxel-v1/kafa.webp',launch:openKafaKupasi},
  {id:'papi-farm',label:'Papi Farm',art:'games-assets/voxel-v1/farm.webp',launch:openFarm},
  {id:'papi-vinc-operatoru',label:'Papi Vinç Operatörü',art:'games-assets/voxel-v1/vinc.webp',launch:()=>window.dmVincOperatoru.open()},
  {id:'papi-hazine-avi',label:'Papi Hazine Avı',art:'games-assets/voxel-v1/hazine.webp',launch:openHazine},
  {id:'papi-kelime-avi',label:'Papi Balıkçı',art:'games-assets/voxel-v1/balikci.webp',launch:()=>openKelimeAvi(true)}
 ];
 window.dmTeamSoloGames=()=>[
  ...teamSoloGames,
  ...(window.dmKartopu?[{id:'papi-kartopu',label:'Papi Kartopu',art:'games-assets/voxel-v1/kartopu.webp',
   launch:()=>window.dmKartopu.openSolo(window.dmKartopu.now()<window.dmKartopu.launchAt)}]:[])
 ];
 window.dmGameAnnouncementCatalog=({automatic=false}={})=>{
  const now=Date.now();
  const banners=[...launchBanners(true,false,now,true),...launchBanners(false,true,now,true)];
  const uniqueBanners=new Map(banners.map(pair=>[pair[1],pair]));
  const games=[...uniqueBanners.values()].map(([at,build])=>{
   const card=build();
   return {id:card.dataset.ggSource,label:card.querySelector('.farm-launch-copy strong')?.textContent,
    art:card.querySelector('img')?.getAttribute('src'),at,
    ...(automatic?{
     description:card.dataset.inviteDescription||card.querySelector('.farm-launch-caption')?.textContent,
     early:!!card.querySelector('.launch-premium-pro:not([hidden]):not(:disabled)'),
     play(){
      // Rebuild on tap so a countdown that ended while the dialog was open is respected.
      const fresh=build();
      const button=(at>Date.now()&&fresh.querySelector('.launch-premium-pro:not(:disabled):not([hidden])'))||
       fresh.querySelector('.farm-launch-play:not(:disabled):not([hidden])')||
       fresh.querySelector('.launch-premium-pro:not(:disabled):not([hidden])')||fresh;
      button.click();
     }
    }:{})};
  });
  const cards=automatic?announcementCards.filter(c=>c.premium&&c.card.isConnected).map(c=>({
   id:c.id,label:c.label,art:c.art,crop:c.crop,description:c.card.dataset.inviteDescription,
   play:()=>{if(c.card.isConnected)void premiumEntry(c.card);}
  })):announcementCards.map(({id,label,art,crop})=>({id,label,art,crop}));
  return [...new Map([...games,...cards].filter(game=>game.id&&game.label).map(game=>[game.id,game])).values()];
 };
 function renderList(host,all){
  const list=host.querySelector('.gg-overview');
  const surfFreeOk=window.dmDalgaSorfu?.hasFreeQuota?.()!==false;
  const sapanFreeOk=window.dmSapanFirtinasi?.hasFreeQuota?.()!==false;
  const sapanLaunch=window.dmSapanFirtinasi?.launchLabel?.()||'';
  const unified=party==='all';
  const launches=party==='launches';
  const classroom=window.dmTeacherPortalMode&&party==='free';
  const showSapanBanner=unified;
  const now=Date.now();
  const featuredBanners=launchBanners(launches,unified,now,!window.dmTeacherPortalMode);
  const pendingBanners=featuredBanners.filter(([at])=>at>now).sort(([a],[b])=>a-b);
  const openBanners=featuredBanners.filter(([at])=>at<=now);
  const kartopuClassroomOpen=!!window.dmKartopu;
  const cards=classroom?classroomOrder.filter(id=>id!=='papiKartopuClassroom'||kartopuClassroomOpen).map(id=>all.find(card=>card.id===id)).filter(Boolean):all.filter(card=>{
   if(card.id==='papiDalgaSorfuFree'&&!surfFreeOk)return false;
   if(card.id==='papiSapanFirtinasiFree'&&(!sapanFreeOk||showSapanBanner))return false;
   if(card.id==='papiSapanFirtinasiPremium'&&showSapanBanner)return false;
   if(launches||card.id==='papiDortnalaFree'||card.id==='papiDortnalaPremium')return false;
   // Launch banners already provide entry; do not repeat their games in the student shelf.
   if(unified)return personalGame(card);
   const {ggCategory:category,ggTitle:title,ggGameSkill:gameSkill}=card.dataset;
   return categories[category]&&(!window.dmTeacherPortalMode||category!=='duo')&&(party==='all'||party===category)&&
    (party!=='solo'||skill==='Tümü'||gameSkill===skill||skill==='Kelime'&&gameSkill==='Hafıza');
  });
  if(!classroom)cards.sort((a,b)=>unified?unifiedRank(a)-unifiedRank(b)||Number(b.dataset.ggIndex)-Number(a.dataset.ggIndex):Number(a.style.order)-Number(b.style.order));
  const signature=[account(),!!window.dmTeacherPortalMode,party,skill,kafaEarlyAccess(),...pendingBanners.map(([at])=>at),surfFreeOk,sapanFreeOk,sapanLaunch,...cards.map(card=>card.dataset.ggId+':'+allowed(card.dataset.ggGate))].join('|');
  if(list.dataset.signature===signature)return;
  list.dataset.signature=signature;
  clearTimeout(launchShelfRefresh);
  const nextLaunch=pendingBanners[0]?.[0]||(classroom&&!kartopuClassroomOpen?window.dmKartopu?.launchAt:0);
  if(nextLaunch)launchShelfRefresh=setTimeout(()=>install(true),Math.min(2147483647,Math.max(1,nextLaunch-(window.dmKartopu?.now()||Date.now()))));
  const focused=document.activeElement?.closest('[data-gg-source]')?.dataset.ggSource;
  const featured=unified?[
   cards.find(card=>card.id==='papiDalgaSorfuPremium')||cards.find(card=>card.id==='papiDalgaSorfuFree'),
   cards.find(card=>card.id==='kelimeGoluSolo')||cards.find(card=>card.id==='kelimeGoluDuo')
  ].filter(Boolean):[];
  const launchCards=pendingBanners.map(([,build])=>build());
  const regularBanners=openBanners.map(([,build])=>build());
  // Teacher browsing is a catalog, not a launch promotion. Preserve all titles
  // and artwork while routing personal games to the existing student notice.
  const compactBanner=source=>{
   if(!window.dmTeacherPortalMode)return source;
   const title=source.querySelector('.farm-launch-copy strong')?.textContent||source.querySelector('strong')?.textContent||'Oyun';
   const row=document.createElement('button');row.type='button';row.className='gg-shelf-card gg-list-row';
   row.dataset.ggSource=source.dataset.ggSource;
   const image=source.querySelector('img')?.cloneNode();const cover=document.createElement('span');cover.className='gg-cover';cover.setAttribute('aria-hidden','true');if(image){image.alt='';cover.append(image);}
   row.innerHTML='<span class="gg-row-copy"><strong>'+esc(title)+'</strong><small>Öğrenci hesabıyla oyna</small></span>';
   row.prepend(cover);row.onclick=showStudentGamesNotice;return row;
  };
  list.replaceChildren(...launchCards.map(compactBanner),...featured.map(featuredGame).map(compactBanner),...regularBanners.map(compactBanner),...cards.filter(card=>!featured.includes(card)).map(card=>{
   const {ggId:id,ggTitle,ggCategory:category,ggGate:gate}=card.dataset;
   const title=ggTitle;
   const isSapan=card.id==='papiSapanFirtinasiPremium'||card.id==='papiSapanFirtinasiFree';
   const open=allowed(gate);
   const row=document.createElement('button');row.type='button';row.className='gg-shelf-card gg-list-row';
   row.dataset.ggSource=id;row.setAttribute('aria-disabled',String(!open));
   const subtitle=unified?(open?'Oyna':(window.DijiProgressionCatalog?.gates[gate]||30)+'. seviyede açılır'):(open?categories[category]:categories[category]+' · '+(window.DijiProgressionCatalog?.gates[gate]||30)+'. seviyede açılır');
   const launchPill=isSapan&&sapanLaunch?'<span class="gg-sapan-launch-pill">'+esc(sapanLaunch)+'</span>':'';
   row.innerHTML='<span class="gg-row-copy"><strong>'+esc(title)+'</strong><small>'+esc(subtitle)+'</small>'+launchPill+'</span>'+
    '<span class="gg-row-action" aria-hidden="true">'+(open?'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5a1 1 0 0 1 1.5-.86l11 7a1 1 0 0 1 0 1.72l-11 7A1 1 0 0 1 8 19z"/></svg>':icon('lock'))+'</span>';
   if(unified||classroom){
    row.classList.add(unified?'gg-approved-card':'gg-classroom-card');
    if(open)row.querySelector('.gg-row-copy small').hidden=true;
   }
   row.prepend(coverArt(card,true));row.onclick=()=>{if(classroom&&open)enterClassroomFullscreen();premiumEntry(card)};
   return row;
  }));
  if(window.dmTeacherPortalMode&&(classroom||unified))list.append(classroomListeningCard(),classroomFishingCard());
  if(!list.children.length){
   const empty=document.createElement('p');empty.className='gg-list-empty';empty.setAttribute('role','status');
   empty.textContent='Bu filtrede oyun bulunamadı.';list.append(empty);
  }
  if(focused)[...list.children].find(row=>row.dataset.ggSource===focused)?.focus({preventScroll:true});
 }
 function installRedesign(host,grid,top,bottom){
  host.classList.add('gg-redesign','gg-list-view','gg-selected-cards');
  const filters=top.querySelector('.gg-tabs');
  filters.setAttribute('role','group');
  filters.querySelectorAll('button').forEach(button=>{button.removeAttribute('role');button.removeAttribute('aria-controls');});
  // The redundant all-games category is removed; show the Solo category by default.
  filters.querySelectorAll('[data-gg-party]:not([data-gg-party=all])').forEach(button=>{
   button.querySelector('svg')?.remove();
   button.insertAdjacentHTML('afterbegin','<svg class="gg-category-art" aria-hidden="true"><use href="games-assets/category-icons.svg#'+button.dataset.ggParty+'"></use></svg>');
  });
  top.insertAdjacentHTML('beforeend','<div class="gg-overview"></div>');
  bottom.insertAdjacentHTML('afterend','<div class="gg-shortcuts"><button type="button">Çalışma Araçları ›</button></div>');
  host.querySelector('.gg-shortcuts button').onclick=()=>changeCategory(host,grid,party==='tools'?'all':'tools');
  for(const {entries,groupClass,dataKey} of [
   {entries:teacherCategories,groupClass:'gg-teacher-categories',dataKey:'ggMain'},
   {entries:studentCategories,groupClass:'gg-student-categories',dataKey:'ggStudent'}
  ]){
   const group=document.createElement('div');
   group.classList.add('gg-game-categories',groupClass);
   group.setAttribute('role','group');
   group.setAttribute('aria-label','Oyun kategorisi');
   for(const [id,label] of entries){
    const button=document.createElement('button');
    button.type='button';button.dataset[dataKey]=id;button.textContent=label;
    button.setAttribute('aria-controls',id==='konu'?'kgTopicPanel':'ggGameCatalog');
    button.onclick=()=>{
     changeCategory(host,grid,id);
    };
    group.append(button);
   }
   filters.before(group);
  }
  const catalog=top.querySelector('.gg-overview');
  catalog.id='ggGameCatalog';
  catalog.addEventListener('click',event=>{
   if(!window.dmTeacherPortalMode||party!=='all'||!event.target.closest('button,a[href]'))return;
   event.preventDefault();
   event.stopImmediatePropagation();
   showStudentGamesNotice();
  },true);
  const art=(box,cls='gg-category-art')=>'<svg class="'+cls+'" viewBox="'+box+'" aria-hidden="true" focusable="false"><image href="design-assets/games-cards-approved.webp" width="1086" height="1448"/></svg>';
  const boxes={solo:'145 526 150 132',free:'158 719 138 120',konu:'584 714 133 130',break:'168 904 147 78'};
  filters.querySelectorAll('[data-gg-party]').forEach(button=>{const key=button.dataset.ggParty;if(!boxes[key])return;button.innerHTML=art(boxes[key])+'<span class="gg-category-copy"><b class="gg-category-name">'+categories[key]+'</b>'+(categorySubs[key]?'<small class="gg-category-sub">'+categorySubs[key]+'</small>':'')+'</span>';});
  const question=document.createElement('h2');question.className='gg-category-question';question.textContent='Nasıl oynamak istersin?';filters.before(question);


 }
 const account=()=>String(who()||'guest');
 const level=()=>window.dmProgression?.level?.()||1;
 const allowed=code=>!code||!window.dmProgression||window.dmProgression.allowed(code);
 const img=(i,cls='')=>i===31?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="games-assets/halat-cekme-cover.svg" alt="" loading="lazy" decoding="async"></span>':i===30?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="games-assets/voxel-v1/dortnala.webp" alt="" loading="lazy" decoding="async"></span>':i===29?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="games-assets/voxel-v1/sapan.webp" alt="" loading="lazy" decoding="async"></span>':i===28?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="games-assets/voxel-v1/surf.webp" alt="" loading="lazy" decoding="async"></span>':i===27?'<span class="gg-art sa-hub-fener" aria-hidden="true"></span>':i===26?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="premium-assets/papizzle-cover.webp" alt="" loading="lazy" decoding="async"></span>':i===24?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="premium-assets/kelime-bloklari/kapak.webp" alt="" loading="lazy" decoding="async"></span>':i===23?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="premium-assets/bulut-ucusu/kapak.webp" alt="" loading="lazy" decoding="async"></span>':i===22?'<span class="gg-art gg-premium-art" aria-hidden="true"><img src="premium-assets/kelime-eslestirme/card-cover.webp" alt="" loading="lazy" decoding="async"></span>':i===20?'<span class="gg-art sa-hub-monster"><span class="sa-monster sa-monster-0"></span></span>':i===21?'<span class="gg-art sa-hub-tower"><img src="arcade-assets/floor.webp" alt=""></span>':[18,19].includes(i)?'<span class="gg-art kg-hub-art '+cls+'" aria-hidden="true"></span>':i===17?'<span class="gg-art dm-sr-hub-art '+cls+'" aria-hidden="true"></span>':i===16?'<span class="gg-art rr-hub-art '+cls+'" aria-hidden="true"><img src="rally-assets/car.webp" alt=""></span>':'<span class="gg-art '+cls+'" style="--gx:'+(i%4)*100/3+'%;--gy:'+Math.floor(i/4)*100/3+'%" aria-hidden="true"></span>';
 function game(b){const rule=defs.find(d=>(b.getAttribute('onclick')||'').includes(d[0]))||defs.find(d=>b.id===d[0]||b.id==='yoDikteKart'&&d[0]==='dikteAc');return rule||[null,8,'Kelime',b.dataset.dmLevelLock||window.DijiProgressionCatalog?.functions[(b.getAttribute('onclick')||'').match(/([A-Za-z_$][\w$]*)\s*\(/)?.[1]]||''];}
 function lastGame(){try{return localStorage.getItem('dm_last_game:'+account())||'';}catch{return '';}}
 function remember(b){try{localStorage.setItem('dm_last_game:'+account(),b.dataset.ggId);}catch{}}
 function prepare(b,i){if(b.dataset.ggReady)return;b.dataset.ggReady='1';b.dataset.ggId=b.id||'game-'+(b.getAttribute('onclick')||i);const d=game(b),f=free[b.id];b.dataset.ggGameSkill=d[2];b.dataset.ggGate=d[3];b.dataset.ggCategory=f?'free':b.classList.contains('dm-live-card')||['dmUcusteKart','dmRotaKart'].includes(b.id)?'duo':'solo';if(b.dataset.ggCategory==='duo')b.dataset.ggGate='iki_kisilik';b.dataset.ggIndex=f?f[0]:d[1];b.style.order=String(f?f[0]:defs.includes(d)?d[1]:50);if(b.id==='papiDortnalaFree'){b.dataset.ggCategory='solo';b.dataset.ggGate='';b.dataset.ggGameSkill='Kelime';b.style.order='-12';b.dataset.ggIndex='30';}if(b.id==='papiSapanFirtinasiFree'){b.dataset.ggCategory='solo';b.dataset.ggGate='';b.dataset.ggGameSkill='Kelime';b.style.order='-11';b.dataset.ggIndex='29';}if(b.id==='papiDalgaSorfuFree'){b.dataset.ggCategory='solo';b.dataset.ggGate='';b.dataset.ggGameSkill='Kelime';b.style.order='-10';b.dataset.ggIndex='28';}if(['papiDortnalaPremium','papiSapanFirtinasiPremium','papiDalgaSorfuPremium','premiumWordMatchActivity','premiumCloudFlightActivity','papizzleActivity','rallyActivity','kelimeGoluSolo'].includes(b.id)){b.dataset.ggCategory='premium';b.dataset.ggGate='';b.style.order=String(premiumOrder.indexOf(b.id));b.dataset.ggIndex=b.id==='papiDortnalaPremium'?'30':b.id==='papiSapanFirtinasiPremium'?'29':b.id==='papiDalgaSorfuPremium'?'28':b.id==='kelimeGoluSolo'?'18':b.id==='rallyActivity'?'16':b.id==='papizzleActivity'?'26':b.id==='premiumCloudFlightActivity'?'23':'22';}
  b.classList.add('gg-game');b.classList.remove('dm-toy-card','dm-showcase-card');
  const title=b.querySelector('.az-gcard-title')?.textContent.trim()||b.textContent.trim();b.dataset.ggTitle=title;
  const tool=d[0]==='pomodoroAc'||d[0]==='okumaStudyosunuAc';if(tool)b.dataset.ggCategory='tools';
  const description=b.dataset.ggCategory==='premium'?(window.dmTeacherPortalMode?'Word Bank • Paketindeki oyun hakları geçerli':'Word Bank • Premium oyun'):tool?(d[0]==='pomodoroAc'?'Odaklanma ve mola zamanlayıcısı':'Okuma ve anlama çalışmaları'):f?(b.id==='sentenceRaceActivity'&&window.dmTeacherPortalMode?'1–4 kişi · 100 saniye · 15 doğru ile bitiş.':b.id==='kelimeGoluDuo'&&window.dmTeacherPortalMode?'İki takım · 100 saniye · İlk 12 gol kazanır.':f[1]):d[2]+' • 12 soru';
  const thumb=[['harfBahcesiAc',0],['trenOyunAc',1],['yagmurOyunAc',2],['kelimebulOyunAc',3]].find(([fn])=>(b.getAttribute('onclick')||'').includes(fn));if(thumb){b.style.setProperty('--au-thumb',thumb[1]);b.style.setProperty('--au-thumb-x',(thumb[1]%2*100)+'%');b.style.setProperty('--au-thumb-y',(Math.floor(thumb[1]/2)*100)+'%');}
  const toolArt=tool?'<span class="gg-art gg-tool-art" aria-hidden="true">'+(d[0]==='pomodoroAc'?'<svg viewBox="0 0 64 64"><rect x="24" y="3" width="16" height="8" rx="4" fill="#9662d7"/><circle cx="32" cy="36" r="25" fill="#dcf8ee" stroke="#8b62cf" stroke-width="5"/><path d="M32 20v17l11 7" fill="none" stroke="#8b62cf" stroke-width="5" stroke-linecap="round"/></svg>':'<i class="au-art au-passport-icons" style="--au-x:0%;--au-y:0%"></i>')+'</span>':img(+b.dataset.ggIndex);
  b.innerHTML=toolArt+'<span class="gg-copy"><strong class="az-gcard-title">'+esc(title)+'</strong><small>'+esc(description)+'</small><span class="gg-play">'+(f?f[2]:tool?(d[0]==='pomodoroAc'?'Başlat':'Aç'):b.dataset.ggCategory==='duo'?'Davet Et':'Oyna')+' ›</span></span>';
  b.addEventListener('click',()=>{if(b.dataset.ggCategory==='solo'&&allowed(b.dataset.ggGate))window.dmSoloStageRequested=Date.now();},true);
  b.addEventListener('click',e=>{if(!allowed(b.dataset.ggGate)){e.preventDefault();e.stopImmediatePropagation();window.dmProgression?.require(b.dataset.ggGate);return;}if(b.dataset.ggCategory!=='tools')remember(b);},true);
 }
 function render(host,grid,topicCategory){
  const routeCard=b=>/asmacaOyunAc/.test(b.getAttribute('onclick')||'')||/yolculuguAc|baModuAc|baFabTikla|buyuAkademisiYeniAc/.test(b.getAttribute('onclick')||'');
  grid.querySelectorAll('.az-gcard').forEach(b=>{if(routeCard(b)){b.hidden=true;b.style.setProperty('display','none','important');}});
  const candidates=[...grid.querySelectorAll('.az-gcard'),...host.querySelectorAll('.gg-tools .az-gcard')];
  for(const b of candidates)if(retiredCard(b)){b.hidden=true;b.style.setProperty('display','none','important');}
  const all=candidates.filter(b=>!routeCard(b)&&!retiredCard(b));all.forEach(prepare);
  announcementCards=all.filter(personalGame).map(card=>{
   const cover=coverArt(card);
   const sprite=cover.querySelector('svg image');
   const viewBox=sprite?.closest('svg')?.getAttribute('viewBox');
   const crop=viewBox?[...viewBox.split(/\s+/),sprite.getAttribute('width'),sprite.getAttribute('height')].join(','):'';
   const art=sprite?.getAttribute('href')||cover.querySelector('img')?.getAttribute('src')||gameCovers[card.id];
   return {id:card.dataset.ggId,label:card.dataset.ggTitle,art,crop,card,premium:card.dataset.ggCategory==='premium'};
  });
  let tools=host.querySelector('.gg-tools');if(!tools){tools=document.createElement('section');tools.className='gg-tools';tools.setAttribute('aria-labelledby','ggToolsTitle');tools.innerHTML='<h2 id="ggToolsTitle">Çalışma Araçları</h2><p>Odaklanmak ve okuma becerini geliştirmek için yardımcı araçlar.</p><div class="gg-tools-grid"></div>';grid.after(tools);}all.filter(b=>b.dataset.ggCategory==='tools').forEach(b=>{if(b.parentElement!==tools.querySelector('.gg-tools-grid'))tools.querySelector('.gg-tools-grid').append(b);});const redesigned=host.classList.contains('gg-redesign');tools.hidden=party!==(redesigned?'tools':'solo');
  const teacher=!!window.dmTeacherPortalMode;
  if(teacher&&party==='launches')party='free';
  if(!teacher&&party!=='tools'&&!studentCategories.some(([id])=>id===party))party='all';
  host.classList.toggle('gg-unified',!teacher||party==='all');
  host.classList.toggle('gg-teacher-list',teacher&&party!=='all');
  host.querySelector('.gg-teacher-categories').hidden=!teacher;
  host.querySelector('.gg-student-categories').hidden=teacher;
  host.querySelectorAll('.gg-game-categories button').forEach(button=>{
   button.setAttribute('aria-pressed',String((button.dataset.ggMain??button.dataset.ggStudent)===party));
  });
  for(const selector of ['.gg-tabs','.gg-category-question','.gg-filters']){
   const section=host.querySelector(selector);
   section.hidden=true;section.style.setProperty('display','none','important');
  }
  skill='Tümü';
  delete host.dataset.dmParty;host.dataset.ggParty=party;const active=party;
  host.querySelectorAll('[data-gg-party]').forEach(b=>{const on=b.dataset.ggParty===active;b.setAttribute(redesigned?'aria-pressed':'aria-selected',String(on));b.tabIndex=redesigned||on?0:-1;});
  host.querySelectorAll('.gg-filters [data-gg-skill]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ggSkill===skill)));
  host.querySelector('.gg-banner')?.remove();
  host.classList.add('au-games');host.querySelectorAll('[data-gg-party]').forEach(b=>{const index=categoryIcons[b.dataset.ggParty];if(index===undefined)return;if(!b.querySelector('.au-game-icon,.gg-category-art')){b.querySelector('svg')?.remove();const art=document.createElement('i');art.className='au-game-icon';art.setAttribute('aria-hidden','true');if(index===5){art.classList.add('gg-premium-icon');}else art.style.backgroundPosition=(index*25)+'% 50%';b.prepend(art);}const label=b.querySelector('.gg-category-name')||b.querySelector('span');if(label)label.textContent=categories[b.dataset.ggParty];});
  host.querySelector('.gg-social').hidden=true;host.querySelector('.gg-heading').textContent=party==='premium'?'👑 Premium Oyunlar':party==='konu'?'Konu Başlıkları':party==='break'?'Mola Oyunları':party==='solo'?'Tek Kişilik Oyunlar':party==='free'?'Sınıfta Oyna':'İki Kişilik Oyna';
  if(!redesigned)grid.setAttribute('aria-labelledby',party==='premium'?'ggPremiumTab':party==='break'?'ggBreakTab':party==='solo'?'ggSoloTab':party==='duo'?'ggOnlineTab':'ggFreeTab');
  const surfFreeOk=window.dmDalgaSorfu?.hasFreeQuota?.()!==false;
  const sapanFreeOk=window.dmSapanFirtinasi?.hasFreeQuota?.()!==false;
  const dortnalaFreeOk=window.dmDortnala?.hasFreeQuota?.()!==false;
  let count=0;all.forEach(b=>{const tool=b.dataset.ggCategory==='tools',open=allowed(b.dataset.ggGate),hideSurf=b.id==='papiDalgaSorfuFree'&&!surfFreeOk,hideSapan=b.id==='papiSapanFirtinasiFree'&&!sapanFreeOk,hideDortnala=b.id==='papiDortnalaFree'&&!dortnalaFreeOk,show=!hideSurf&&!hideSapan&&!hideDortnala&&((tool&&party===(redesigned?'tools':'solo'))||b.dataset.ggCategory===party&&(party!=='solo'||(skill==='Tümü'||b.dataset.ggGameSkill===skill||skill==='Kelime'&&b.dataset.ggGameSkill==='Hafıza')));b.classList.toggle('gg-locked',!open);b.setAttribute('aria-disabled',String(!open));const play=b.querySelector('.gg-play');if(play)play.textContent=!open?(window.DijiProgressionCatalog?.gates[b.dataset.ggGate]||30)+'. seviyede açılır':free[b.id]?free[b.id][2]+' ›':tool?(b.dataset.ggIndex==='2'&&/pomodoroAc/.test(b.getAttribute('onclick')||'')?'Başlat ›':'Aç ›'):b.dataset.ggCategory==='duo'?'Davet Et ›':'Oyna ›';b.hidden=!show;b.style.setProperty('display',show?'grid':'none','important');if(redesigned&&!tool){
    const originalOrder=b.dataset.ggOrder??=b.style.order||'50';
    b.style.order=String(Number(originalOrder)+(open?0:100));
   }
   if(show&&!tool)count++;});
  host.querySelector('.gg-empty').hidden=party==='konu'||count!==0;
  grid.hidden=party==='konu';/* katmanlı display:...!important kuralları hidden'ı eziyordu; Konu Oyunları'nda liste altta kalıyordu */for(const g of new Set([grid,...host.querySelectorAll('.az-grid2x2')])){if(party==='konu'){if(g!==grid&&!g.hidden)g.dataset.kgHid='1';g.hidden=true;g.style.setProperty('display','none','important');}else if(g===grid||g.dataset.kgHid){if(g!==grid)g.hidden=false;delete g.dataset.kgHid;g.style.removeProperty('display');}}/* [12 Kas 2026] Konu Oyunları: önceki kategorinin oyun kartları (tüm oyun ızgaraları) gizlenir */const topicHub=host.querySelector('.kg-hub');if(topicHub){topicHub.hidden=party!=='konu';topicHub.style.setProperty('display',party==='konu'?'block':'none','important');}if(party==='konu')window.dmTopicGames?.mount(host,topicCategory);
  const locked=all.filter(b=>b.dataset.ggCategory==='solo'&&!allowed(b.dataset.ggGate)).sort((a,b)=>(window.DijiProgressionCatalog?.gates[a.dataset.ggGate]||40)-(window.DijiProgressionCatalog?.gates[b.dataset.ggGate]||40));
  const next=host.querySelector('.gg-next');next.hidden=redesigned||party!=='solo'||!locked.length;
  if(!next.hidden){const b=locked[0],need=window.DijiProgressionCatalog?.gates[b.dataset.ggGate]||40;next.innerHTML='<h3>Sıradaki Oyun</h3><div>'+img(+b.dataset.ggIndex)+'<span><b>'+esc(b.dataset.ggTitle)+'</b><small>'+icon('lock')+need+'. seviyede açılır</small></span><label>Seviye '+level()+' → '+need+'<progress value="'+Math.min(level(),need)+'" max="'+need+'"></progress></label></div>';}
  const last=all.find(b=>b.dataset.ggId===lastGame()&&b.dataset.ggCategory==='solo'&&allowed(b.dataset.ggGate)),resume=host.querySelector('.gg-resume');resume.hidden=redesigned||party!=='solo'||!last;
  if(last){resume.innerHTML='<small>Son oynadığın oyun</small><div>'+img(+last.dataset.ggIndex)+'<b>'+esc(last.dataset.ggTitle)+'</b><button type="button">Tekrar Oyna ›</button></div>';resume.querySelector('button').onclick=()=>last.click();}
  if(redesigned){
   const showTools=party==='tools',showTopics=party==='konu';
   host.querySelector('.gg-overview').hidden=showTools||showTopics;
   host.querySelector('.gg-overview').style.setProperty('display',showTools||showTopics?'none':'grid','important');
   host.querySelector('.gg-heading').hidden=true;
   host.querySelector('.gg-empty').hidden=true;
   host.querySelector('.gg-shortcuts button').textContent=showTools?'‹ Oyunlara Dön':'Çalışma Araçları ›';
   host.querySelector('.gg-social').hidden=true;
   grid.hidden=true;
   if(!showTools&&!showTopics)renderList(host,all);
  }
  const xp=typeof yo!=='undefined'?yo:null;host.querySelector('[data-gg-gold]').textContent=xp?.altin||0;host.querySelector('[data-gg-energy]').textContent=(typeof genelEnerjiKalan==='number'?genelEnerjiKalan:typeof genelEnerjiKalan==='function'?genelEnerjiKalan():'–')+'/'+(typeof genelEnerjiMax==='number'?genelEnerjiMax:typeof genelEnerjiMax==='function'?genelEnerjiMax():30);
 }
 async function loadFriends(host){if(friendsLoaded)return;if(!allowed('takip')){host.querySelector('.gg-friends').textContent='Arkadaşlar '+(window.DijiProgressionCatalog?.gates.takip||15)+'. seviyede açılır.';return;}if(!logged()){host.querySelector('.gg-friends').textContent='Arkadaşlarını görmek için giriş yap.';return;}friendsLoaded=true;const row=host.querySelector('.gg-friends');row.innerHTML='<span role="status">Arkadaşların yükleniyor…</span>';const owner=account();try{const d=await m.api('takipDavetListesi');if(account()!==owner)return;skew=Date.parse(d.serverNow)-Date.now();d.liste.forEach(p=>stamp.set(p.ad,p));row.innerHTML=d.liste.length?d.liste.slice(0,5).map(p=>'<button type="button" data-gg-person="'+esc(p.ad)+'" title="'+esc(p.ad)+'"><span class="gg-avatar" '+(window.dmMemberAvatar?.attrs(p.ad)||'')+'>'+(window.karakterSvg?.(p.ad,38)||esc(p.ad.slice(0,1).toLocaleUpperCase('tr')))+'</span><small>'+esc(p.ad)+'</small><i class="'+(isOnline(p.ad)?'online':'')+'" aria-label="'+(isOnline(p.ad)?'Çevrimiçi':'Çevrimdışı')+'"></i></button>').join(''):'<span>Henüz takip ettiğin arkadaş yok.</span>';row.querySelectorAll('button').forEach(b=>b.onclick=async()=>{await window.meduAkisAc?.();window.maProfilAc?.(b.dataset.ggPerson);});}catch{row.innerHTML='<button type="button">Arkadaşlar yüklenemedi · Tekrar dene</button>';row.querySelector('button').onclick=()=>{friendsLoaded=false;loadFriends(host);};}}
 function install(force=false){refreshGamePreview();if(!force&&(document.hidden||window.dmPerf?.pausePortalUpdates?.()))return;const tab=document.getElementById('tab-aktiviteler');if(!force&&knownGrid&&!tab?.classList.contains('active'))return;const host=document.querySelector('#tab-aktiviteler .dc-focus-card'),grid=host?.querySelector('.az-grid2x2');if(!grid)return;
  if(!grid.querySelector('#papiDortnalaPremium')){
   const card=document.createElement('button');card.type='button';card.id='papiDortnalaPremium';card.className='az-gcard';
   card.setAttribute('onclick','papiDortnalaAc()');card.innerHTML='<div class="az-gcard-title">Papi Dörtnala</div>';grid.prepend(card);
  }
  if(!grid.querySelector('#papiDortnalaFree')){
   const card=document.createElement('button');card.type='button';card.id='papiDortnalaFree';card.className='az-gcard';
   card.setAttribute('onclick','papiDortnalaAc()');card.innerHTML='<div class="az-gcard-title">Papi Dörtnala</div>';grid.prepend(card);
  }
  if(!grid.querySelector('#papiSapanFirtinasiPremium')){
   const card=document.createElement('button');card.type='button';card.id='papiSapanFirtinasiPremium';card.className='az-gcard';
   card.setAttribute('onclick','papiSapanFirtinasiAc()');card.innerHTML='<div class="az-gcard-title">Papi Sapan Fırtınası</div>';grid.prepend(card);
  }
  if(!grid.querySelector('#papiSapanFirtinasiFree')){
   const card=document.createElement('button');card.type='button';card.id='papiSapanFirtinasiFree';card.className='az-gcard';
   card.setAttribute('onclick','papiSapanFirtinasiAc()');card.innerHTML='<div class="az-gcard-title">Papi Sapan Fırtınası</div>';grid.prepend(card);
  }
  if(!grid.querySelector('#papiDalgaSorfuPremium')){
   const card=document.createElement('button');card.type='button';card.id='papiDalgaSorfuPremium';card.className='az-gcard';
   card.setAttribute('onclick','papiDalgaSorfuAc()');card.innerHTML='<div class="az-gcard-title">Papi Dalga Sörfü</div>';grid.prepend(card);
  }
  if(!grid.querySelector('#papiDalgaSorfuFree')){
   const card=document.createElement('button');card.type='button';card.id='papiDalgaSorfuFree';card.className='az-gcard';
   card.setAttribute('onclick','papiDalgaSorfuAc()');card.innerHTML='<div class="az-gcard-title">Papi Dalga Sörfü</div>';grid.prepend(card);
  }
  if(window.dmTeacherPortalMode&&!grid.querySelector('#premiumCloudFlightActivity')){
   const card=document.createElement('button');card.type='button';card.id='premiumCloudFlightActivity';card.className='az-gcard';
   card.setAttribute('onclick','premiumBulutUcusuAc()');card.innerHTML='<div class="az-gcard-title">Kaptan Pilot Papi</div>';grid.append(card);
  }
  if(window.dmTeacherPortalMode){
   // Card metadata is enough to render the classroom shelf before a game is selected.
   for(const [id,title,open] of [
    ['papiKartopuClassroom','Papi Kartopu Düellosu',()=>window.dmKartopu?.openClassroom()],
    ['papiSiegeClassroom','Papi Kale Kuşatması',()=>openClassroomArcade('Papi Kale Kuşatması','papi-kusatma/index.html?classroom=1&v=20261225-board','dmSiegeClassroom')],
    ['papiDortnalaClassroom','Papi Dörtnala',openPapiDortnalaClassroom],
    ['papiGolClassroom','Papi Gol Düellosu',()=>openClassroomArcade('Papi Gol Düellosu','papi-gol-duellosu/index.html?v=20261225-board','dmPapiGolClassroom')],
    ['papiBalonActivity','Papi Balon Düellosu',openPapiBalon],
    ['papiCardsActivity','Papi Kartları',()=>window.dmPapiCards?.open()],
    ['wordWheelActivity','Papi’nin Kelime Çarkı',()=>window.dmWordWheel?.openFromCard()]
   ]){
    if(grid.querySelector('#'+id))continue;
    const card=document.createElement('button');card.id=id;card.type='button';card.className='az-gcard dm-toy-card';
    card.dataset.dmParty='free';card.innerHTML='<div class="az-gcard-title">'+title+'</div>';
    let opening=false;
    card.onclick=async()=>{
     if(opening)return;
     opening=true;
     try{await open();}finally{opening=false;}
    };
    grid.append(card);
   }
  }
  if(!grid.querySelector('#castleWarsActivity')){const card=document.createElement('button');card.id='castleWarsActivity';card.type='button';card.className='az-gcard';card.setAttribute('onclick','window.dmCastleWars.open()');card.innerHTML='<div class="az-gcard-title">Kale Savaşları 3D</div>';grid.append(card);}
  if(!grid.querySelector('#tugOfWarActivity')){const card=document.createElement('button');card.id='tugOfWarActivity';card.type='button';card.className='az-gcard';card.setAttribute('onclick','window.dmTugOfWar.open()');card.innerHTML='<div class="az-gcard-title">Halat Çekme Stadyumu</div>';grid.append(card);}
  if(!grid.querySelector('#sentenceRaceActivity')){const card=document.createElement('button');card.id='sentenceRaceActivity';card.type='button';card.className='az-gcard';card.setAttribute('onclick','window.dmSentenceRace.open()');card.innerHTML='<div class="az-gcard-title">Cümle Yarışı</div>';grid.append(card);}
  if(typeof window.okumaStudyosunuAc==='function'&&!host.querySelector('[onclick*="okumaStudyosunuAc"]')){const b=document.createElement('button');b.type='button';b.className='az-gcard';b.setAttribute('onclick','okumaStudyosunuAc()');b.innerHTML='<div class="az-gcard-title">Okuma Stüdyosu</div>';grid.append(b);}
  if(!host.classList.contains('gg-page')){host.classList.add('gg-page');host.querySelectorAll('.dm-activity-hero,.dm-party-tabs').forEach(e=>e.remove());
   const top=document.createElement('div');top.className='gg-top';top.innerHTML='<div class="gg-brand"><b>DijiMedu</b><span>'+icon('energy')+'<b data-gg-energy>Enerji</b></span><span>'+icon('coin')+'<b data-gg-gold>0</b></span></div><div class="gg-title"><h1>Oyunlar</h1><div class="gg-tabs" role="tablist" aria-label="Oyun kategorisi"><button id="ggPremiumTab" type="button" role="tab" data-gg-party="premium" aria-controls="dmActivityGames" aria-label="Premium Oyunlar"><span>Premium</span></button><button id="ggSoloTab" type="button" role="tab" data-gg-party="solo" aria-controls="dmActivityGames" aria-label="Tek Kişilik Oyunlar"><svg class="gg-icon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="15.5" r="7.5" fill="currentColor"/><path d="M9 39v-4a15 15 0 0 1 30 0v4" stroke="currentColor" fill="none" stroke-width="5" stroke-linecap="round"/><circle cx="37" cy="11" r="3" fill="#ffef91"/></svg><span>Tek Kişilik</span></button><button id="ggFreeTab" type="button" role="tab" data-gg-party="free" aria-controls="dmActivityGames" aria-label="Sınıfta Oyna"><svg class="gg-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 11l27 27M40 11L13 38" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="m6 7 9 2-7 7zm36 0-9 2 7 7z" fill="currentColor"/><path d="m9 31 7 8m16-8-7 8" fill="none" stroke="#ffebb4" stroke-width="3.5" stroke-linecap="round"/></svg><span>Sınıfta Oyna</span></button><button id="ggKonuTab" type="button" role="tab" data-gg-party="konu" aria-controls="kgTopicPanel" aria-label="Konu Oyunları"><svg class="gg-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 11C17 6 8 7 5 9v27c7-3 14-2 19 2 5-4 12-5 19-2V9c-5-2-13-3-19 2z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M24 11v26M10 17h8m-8 7h7m13-7h8m-8 7h7" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"/></svg><span>Konu Oyunları</span></button><button id="ggBreakTab" type="button" role="tab" data-gg-party="break" aria-controls="dmActivityGames" aria-label="Mola Vakti"><svg class="gg-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M9 19h27v8c0 8-6 13-14 13s-13-5-13-13v-8zM36 22h3a5 5 0 0 1 0 10h-4" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M15 9c-3 4 3 4 0 8m9-8c-3 4 3 4 0 8m9-8c-3 4 3 4 0 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><span>Mola Vakti</span></button></div></div><div class="gg-banner"><img src="oyna-assets/oyna-papi-fly.png" alt="Papi" loading="lazy" decoding="async"><div><h2>Oynayarak öğren!</h2><p>Oyunları keşfet, seviye atladıkça kilitlerini aç.</p></div></div><div class="gg-filters" aria-label="Beceri filtresi">'+['Tümü','Kelime','Dinleme','Cümle'].map(s=>'<button type="button" data-gg-skill="'+s+'">'+s+'</button>').join('')+'</div><div class="gg-social" hidden><b>Arkadaşların</b><div class="gg-friends"></div><button type="button" class="gg-friends-all">'+icon('users')+' Tümü ›</button></div><section class="gg-resume" hidden></section><h2 class="gg-heading">Tek Kişilik Oyunlar</h2><p class="gg-empty" hidden>Bu beceride oyun bulunamadı. Diğer filtreleri deneyebilirsin.</p>';
   grid.before(top);const bottom=document.createElement('div');bottom.className='gg-bottom';bottom.innerHTML='<section class="gg-next" hidden></section>';grid.after(bottom);
   top.querySelectorAll('[data-gg-party]').forEach(b=>b.onclick=()=>changeCategory(host,grid,b.dataset.ggParty));
   top.querySelectorAll('[data-gg-skill]').forEach(b=>b.onclick=()=>{skill=b.dataset.ggSkill;render(host,grid);});top.querySelector('.gg-friends-all').onclick=()=>window.meduAkisAc?.();grid.id='dmActivityGames';grid.setAttribute('role','tabpanel');
   installRedesign(host,grid,top,bottom);grid.removeAttribute('role');party=defaultCategory();
   new MutationObserver(()=>{key='';install();}).observe(grid,{childList:true});
  }
  if(lastAccount!==account()){lastAccount=account();friendsLoaded=false;party=defaultCategory();skill='Tümü';key='';}
  const nextKey=[!!window.dmTeacherPortalMode,party,skill,kafaEarlyAccess(),level(),!!window.dmProgression?.earlyAccess?.(),window.dmDalgaSorfu?.hasFreeQuota?.()!==false,window.dmSapanFirtinasi?.hasFreeQuota?.()!==false,window.dmSapanFirtinasi?.launchLabel?.()||'',window.dmDortnala?.hasFreeQuota?.()!==false,window.dmDortnala?.launchLabel?.()||'',typeof window.dmDortnala?.launchLabel,typeof window.papiDortnalaAc,typeof window.papiHazineAviAc,host.querySelectorAll('.az-gcard').length,lastGame(),typeof yo!=='undefined'?yo?.altin:0,typeof genelEnerjiKalan==='number'?genelEnerjiKalan:typeof genelEnerjiKalan==='function'?genelEnerjiKalan():0].join('|');if(knownGrid!==grid||key!==nextKey){knownGrid=grid;key=nextKey;render(host,grid);}
 }
 // Page tabs must never inherit the viewport lock used by a playing overlay.
 document.querySelectorAll('.dc-fullscreen-overlay[id^="tab-"]').forEach(el=>el.classList.remove('dm-solo-fullstage'));
 install();setInterval(install,4000);
 document.addEventListener('dm:state',()=>install());
 document.addEventListener('dm:login',()=>install());
 window.dmCastleWars=(()=>{
  let overlay=null,listener=null,keyListener=null;
  function close(){
   if(listener){window.removeEventListener('message',listener);listener=null;}
   if(keyListener){window.removeEventListener('keydown',keyListener);keyListener=null;}
   overlay?.remove();overlay=null;
  }
  function open(){
   close();
   const root=document.createElement('section');
   root.id='dmCastleWarsOverlay';
   root.setAttribute('role','dialog');
   root.setAttribute('aria-modal','true');
   root.setAttribute('aria-label','Kale Savaşları 3D');
   root.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#0c1424;display:flex;flex-direction:column;';
   const frame=document.createElement('iframe');
   frame.title='Kale Savaşları 3D';
   frame.allow='autoplay; fullscreen';
   frame.style.cssText='width:100%;height:100%;border:0;flex:1;min-height:0;';
   frame.src='kale-savaslari-3d/index.html?v=20261211-castle-rules';
   frame.onload=()=>{
    try{
     const rows=Array.isArray(window.masterKelimeHavuzu)?window.masterKelimeHavuzu:[];
     if(rows.length)frame.contentWindow?.postMessage({channel:'dm-kale-savaslari',type:'bank',rows},location.origin);
    }catch{}
   };
   listener=e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.channel==='dm-kale-savaslari'&&e.data.type==='close')close();};
   keyListener=e=>{if(e.key==='Escape')close();};
   window.addEventListener('message',listener);
   window.addEventListener('keydown',keyListener);
   root.append(frame);
   document.body.append(root);
   overlay=root;
  }
  return {open,close};
 })();
 window.dmGamesUI={
  exhaustedCard,
  refresh:()=>{key='';install(true);},
  enter:()=>{
   party=defaultCategory();skill='Tümü';key='';install(true);
   const tab=document.getElementById('tab-aktiviteler');if(tab)tab.scrollTop=0;
  }
 };
 window.dmActivityPresence={refresh,isOnline};
})();


