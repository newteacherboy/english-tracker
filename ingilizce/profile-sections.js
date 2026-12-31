/* Independent progress, achievements and wardrobe screens. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const kac = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sayi = n => Number(n || 0).toLocaleString('tr-TR');
  const yoVar = () => typeof yo !== 'undefined' && yo && typeof yo === 'object';
  const ogrenci = () => typeof aktifOgrenciAdi !== 'undefined' && aktifOgrenciAdi && String(aktifOgrenciAdi).toLowerCase() !== 'teacher';
  const izin = kod => !window.dmProgression || window.dmProgression.allowed(kod);

  const panels={istatistik:{id:'tab-ilerlemem',title:'İlerlemem',content:'<div id="bdIstat"></div><details class="bd-teacher"><summary>👥 Öğretmen değerlendirmeleri <span>⌄</span></summary><p>Genel puan ve deneme sonuçların · Dönem filtresinden bağımsız</p><div id="bdGelisim"></div></details>'},rozetler:{id:'tab-basarilarim',title:'Başarı Müzem',content:'<div id="bdRozet"></div>'},karakter:{id:'tab-dolabim',title:'Dolabım',content:'<div id="bdKarakterUst"></div><div id="bdKarakterAlan"></div>'}};
  let beceriler=null, beceriKisi='', beceriYukleniyor=false, beceriHata=false, beceriZaman=0;
  let sekme='', aralik='hafta', istat=null, istatZaman=0, istatYukleniyor=false;
  let istatOyunSonu=0, rozetKisi='', istatDeneme=0, yenileT=null, rozetSirasi=[], kutlama=null;
  const activePanel=()=>document.getElementById(panels[sekme]?.id);
  function ensurePanel(key){
    const config=panels[key];let el=$(config.id);if(el)return el;
    el=document.createElement('section');el.id=config.id;el.className='dc-fullscreen-overlay dm-profile-section';el.setAttribute('aria-label',config.title);
    el.innerHTML='<div class="dm-profile-content"><header class="dm-profile-heading"><button type="button" class="dm-profile-back" aria-label="Profile dön">‹ Profil</button><h1>'+config.title+'</h1></header>'+config.content+'</div>';
    el.querySelector('button').onclick=()=>{if(window.dmProfileMenuGeriDon)window.dmProfileMenuGeriDon();else{window.dcTumTamEkranlariKapat?.();window.dmProfileMenuAc?.();}};
    document.body.appendChild(el);return el;
  }
  function openPanel(key){
    if(!ogrenci()||!panels[key])return;
    window.dcTumTamEkranlariKapat?.();sekme=key;const el=ensurePanel(key);el.classList.add('active');el.scrollTop=0;
    window.dcBottomNavSenkronize?.();
    if(key==='istatistik'){rozetOturumu();istatCiz();beceriGetir();}else if(key==='rozetler'){rozetCiz();}else karakterCiz();
    istatGetir();
  }
  window.dmIlerlememAc=()=>openPanel('istatistik');
  window.dmBasarilarimAc=()=>{openPanel('rozetler');if(Date.now()-fetched>20000)syncMu(true)};
  window.dmDolabimAc=()=>openPanel('karakter');
  /* ------------------------------------------------------------------ rozet kataloğu */
  const ROZETLER = [
    ['hos-geldin','Hoş Geldin','🦜','İlk girişinden 2 dakika sonra DijiMedu ailesine katıl',c=>c.welcome],
    ['aktif-5','Meraklı Papi','🌱','5 dakika aktif çalış',c=>c.sure>=300],
    ['aktif-15','Odak Ustası','⏱️','15 dakika aktif çalış',c=>c.sure>=900],
    ['aktif-60','Bir Saatlik Kaşif','🧭','1 saat aktif çalış',c=>c.sure>=3600],
    ['oyun-25','Oyun Gezgini','🎮','25 oyun tamamla',c=>c.oyun>=25],
    ['dogru-50','Parlayan Zihin','💡','50 doğru cevap ver',c=>c.dogru>=50],
    ['parkur-50','Rota Efsanesi','🗺️','Parkurda 50 durak geç',c=>c.parkur>=50],
    ['seri-14','İki Haftalık Azim','💪','14 gün üst üste gir',c=>c.seri>=14],
    ['ilk-adim', 'İlk Adım', '👣', 'İlk oyununu tamamla', c => c.oyun >= 1],
    ['ilk-zafer', 'İlk Zafer', '👑', 'İlk Ders Çalış konunu bitir', c => c.ders >= 1],
    ['seri-3', '3 Gün Seri', '🔥', '3 gün üst üste gir', c => c.seri >= 3],
    ['seri-7', '7 Gün Seri', '🔥', '7 gün üst üste gir', c => c.seri >= 7],
    ['seri-30', '30 Gün Seri', '📅', '30 gün üst üste gir', c => c.seri >= 30],
    ['kelime-avcisi', 'Kelime Avcısı', '🔎', '10 oyun tamamla', c => c.oyun >= 10],
    ['kelime-ustasi', 'Kelime Ustası', '📖', '100 oyun tamamla', c => c.oyun >= 100],
    ['tam-isabet', 'Tam İsabet', '🎯', 'Bir oyunu hiç hata yapmadan bitir', c => c.mukemmel >= 1],
    ['keskin-goz', 'Keskin Göz', '👁️', 'En az 100 soruda %90 doğruluk', c => c.cevap >= 100 && c.dogruluk >= 90],
    ['ders-kurdu', 'Ders Kurdu', '🐛', '10 konu bitir', c => c.ders >= 10],
    ['konu-ustasi', 'Konu Ustası', '🎓', '50 konu bitir', c => c.ders >= 50],
    ['yildiz-toplayici', 'Yıldız Toplayıcı', '⭐', 'Konu Macerası\'nda 30 yıldız topla', c => c.yildiz >= 30],
    ['parkurcu', 'Parkurcu', '🚩', 'Parkurda 5 durak geç', c => c.parkur >= 5],
    ['kasif', 'Kaşif', '🧭', 'Parkurda 20 durak geç', c => c.parkur >= 20],
    ['sampiyon', 'Şampiyon', '🏆', 'Bir haftalık hedefe ulaş', c => c.hafta >= 1],
    ['gorev-avcisi', 'Görev Avcısı', '✅', 'Günün 3 görevini 5 gün bitir', c => c.gorev >= 5],
    ['seviye-5', 'Seviye 5', '🪽', '5. seviyeye ulaş', c => c.seviye >= 5],
    ['seviye-10', 'Seviye 10', '🪽', '10. seviyeye ulaş', c => c.seviye >= 10],
    ['seviye-20', 'Seviye 20', '💠', '20. seviyeye ulaş', c => c.seviye >= 20],
    ['puan-avcisi', 'Puan Avcısı', '🌟', '1.000 XP topla', c => c.xp >= 1000],
    ['puan-efsanesi', 'Puan Efsanesi', '✨', '10.000 XP topla', c => c.xp >= 10000],
    ['altin-kumbara', 'Altın Kumbara', '🐷', '1.000 altın biriktir', c => c.altin >= 1000],
    ['dinleme-ustasi', 'Dinleme Ustası', '🎧', 'Dinleme oyunlarında 5 kez %80 üstü yap', c => c.dinleme >= 5]
  ].map(([id, ad, ikon, kosul, kontrol]) => ({ id, ad, ikon, kosul, kontrol, resim: `profile-assets/rozet-${id}.${['hos-geldin','aktif-5','aktif-15','aktif-60','oyun-25','dogru-50','parkur-50','seri-14'].includes(id)?'svg':'webp'}` }));
  // Keep previously issued identifiers. Only add cosmetic entries, never XP or claims.
  const categories=['Kartlarım','Heykellerim','Belgelerim','Kupalarım'];
  const artIds=['puan-efsanesi','seviye-20','parkurcu','kasif','sampiyon','seri-3','seri-7','seri-30','kelime-ustasi','ilk-zafer','tam-isabet','dinleme-ustasi','keskin-goz','ders-kurdu','konu-ustasi','gorev-avcisi'];
  const imageFor=id=>'profile-assets/rozet-'+id+'.webp';

  const meta=['welcome:1','sure:300','sure:900','sure:3600','oyun:25','dogru:50','parkur:50','seri:14','oyun:1','ders:1','seri:3','seri:7','seri:30','oyun:10','oyun:100','mukemmel:1','cevap:100','ders:10','ders:50','yildiz:30','parkur:5','parkur:20','hafta:1','gorev:5','seviye:5','seviye:10','seviye:20','xp:1000','xp:10000','altin:1000','dinleme:5'];
  ROZETLER.forEach((r,i)=>{
    let [key,n]=meta[i].split(':');
    Object.assign(r,{key,n:+n,cat:key==='seri'?1:key==='parkur'?3:['ders','dinleme','cevap'].includes(key)?2:['oyun','mukemmel','hafta','gorev'].includes(key)?3:0});
    if(key==='seri')r.ad=({3:'Kıvılcım Papi',7:'Bronz Papi',14:'Gümüş Papi',30:'Altın Papi'})[n];
    if(r.id==='parkur-50')r.ad='Yıldızlar Arası';
    if(r.id==='kelime-ustasi')r.ad='Oyun Ustası';
    if(r.id==='kelime-avcisi')r.ad='Oyun Avcısı';
    if(r.id==='dinleme-ustasi')r.ad='Dinleme Yıldızı';
    if(r.id==='hos-geldin')r.kosul='İlk girişinden sonra iki dakika geçir.';
  });
  const add=(key,n,ad,kosul,cat,hidden=false,pic='')=>{
    const id='mu-'+key+'-'+n;
    ROZETLER.push({id,ad,kosul,cat,key,n,hidden,ikon:'✦',resim:imageFor(pic||artIds[ROZETLER.length%artIds.length]),kontrol:c=>Number(c[key])>=n});
  };
  function series(key,ns,names,goal,cat,pic){ns.forEach((n,i)=>add(key,n,names[i],goal.replace('%',sayi(n)),cat,false,pic))}
  series('seri',[60,100,180,365],['Kristal Papi','Elmas Papi','Galaktik Papi','Ölümsüz Papi'],'% gün üst üste giriş yap.',1,'seri-30');
  series('parkur',[10,25,100,250,500,1000],['Yolculuk Başladı','Maceracı','Dünya Gezgini','Kıtaların Fatihi','Evrenin Kaşifi','Sonsuz Yolculuk'],'Parkurda % durak tamamla.',3,'kasif');
  series('words',[100,500,1000,2500,5000],['Kelime Kaşifi','Kelime Avcısı','Kelime Ustası','Yaşayan Sözlük','Dil Efsanesi'],'Parkurda % farklı İngilizce kelime veya ifadeyi doğru yanıtla.',2,'kelime-ustasi');
  series('heard',[100,500],['İngilizce Kulaklar','Dinleme Ustası'],'% dinleme veya dikte sorusunu doğru yanıtla.',2,'dinleme-ustasi');
  add('speak',100,'Konuşma Yıldızı','Mikrofonla 100 doğru konuşma alıştırması yap.',2);
  for(const level of ['A1','A2','B1','B2'])add(level,1,level+' Yolculuğum','Öğrenme Yolum’da '+level+' düzeyinin tüm tematik duraklarını tamamla.',2,false,'konu-ustasi');
  series('wins',[1,10,50,100,500],['İlk Düello Zaferi','Düellocu','Meydan Okuyan','Arena Ustası','Arena Efsanesi'],'% düello kazan.',3,'tam-isabet');
  series('run',[5,10],['Durdurulamaz','Yenilmez Seri'],'Arka arkaya % düello kazan.',3,'sampiyon');
  add('league',1,'Haftanın Şampiyonu','Haftalık ligi birinci bitir.',3,false,'sampiyon');
  add('team',1,'Takımın Yıldızı','Şampiyon takımın kadrosunda yer al.',3,false,'ilk-zafer');
  add('again',1,'Pes Etmeyen','İki başarısız denemeden sonra aynı okul durağını geç.',0,true);
  add('returning',1,'Muhteşem Dönüş','Yedi günlük oyun arasından sonra yeniden bir oyun tamamla.',0,true);
  add('memory',20,'Kusursuz Hafıza','20 farklı ifadeyi en az bir hafta sonra tekrar doğru yanıtla.',0,true);
  add('variety',5,'Çok Yönlü','Aynı gün beş farklı etkinlik türünü tamamla.',0,true);
  add('fixed',100,'Hatalarımdan Öğrendim','Önceden yanlış yaptığın 100 farklı ifadeyi doğru yanıtla.',0,true);
  add('dialogues',50,'Papi’nin Dostu','Papi ile 50 diyaloğu başarıyla tamamla.',0,true);
  add('dogru',1000,'Dil Büyücüsü','Oyunlarda 1.000 doğru cevap ver.',0,false,'puan-avcisi');
  const gameNames={'papi-kartopu':'Kar Topu',balikci:'Balıkçı',dortnala:'Dörtnala','dalga-sorfu':'Dalga Sörfü',hafiza:'Hafıza',eslestirme:'Eşleştirme',dikte:'Dikte',ralli:'Ralli',kafa:'Kafa Topu',maden:'Maden','word-goal-3d':'Kelime Golü','sapan-firtinasi':'Sapan Fırtınası',premiumpapizzle:'Papizzle',asmaca:'Asmaca',kule:'Kule',kelimebul:'Kelime Bul'};
  for(const [key,name] of Object.entries(gameNames))add('game-'+key,10,name+' Ustası',name+' oyununda 10 ödüllü tur tamamla.',3);
  ROZETLER.forEach((r,i)=>r.variant=i);
  let routeLoaded=false,facts=null,fetched=0,fetching=false,learningQueue=[],epochMu=0,refreshMu=0,tabMu=0,filterMu=0,levelsMu={},routeMu=0;
  const storeMu=(k,v)=>{try{localStorage.setItem('mu30:'+rozetKisi+':'+k,JSON.stringify(v))}catch{}};
  const readMu=(k,d)=>{try{return JSON.parse(localStorage.getItem('mu30:'+rozetKisi+':'+k))??d}catch{return d}};
  function resetMu(){
    routeLoaded=false;++epochMu;facts=null;fetching=false;fetched=0;routeMu=0;tabMu=filterMu=0;clearTimeout(refreshMu);
    levelsMu=rozetKisi?readMu('levels',{}):{};learningQueue=rozetKisi?readMu('events',[]):[];
    if(!Array.isArray(learningQueue))learningQueue=[];
    $('bdRozet')?.replaceChildren();window.dmMuStage?.end?.();
  }
  function queueMu(ms=2500){clearTimeout(refreshMu);refreshMu=setTimeout(()=>syncMu(true),ms)}
  function syncMu(force=false){
    if(!rozetOturumu()||!badgeStatus())return;
    if(!rozetKisi||fetching||!window.supabaseClient?.rpc||(!force&&Date.now()-fetched<300000))return;
    let token;try{token=localStorage.getItem('ing_token')}catch{}if(!token)return;
    const gen=epochMu,batch=learningQueue.slice(0,80),owner=rozetKisi;
    fetching=true;fetched=Date.now();
    (async()=>{try{
      const {data,error}=await window.supabaseClient.rpc('dm_museum_v1',{p_token:token,p_events:batch});
      if(error||!data||gen!==epochMu||token!==localStorage.getItem('ing_token')||!rozetOturumu()||owner!==rozetKisi)return;
      facts=data;learningQueue.splice(0,batch.length);storeMu('events',learningQueue);
      if(learningQueue.length)queueMu(800);
      rozetleriKontrolEt();if(sekme==='rozetler'&&activePanel()?.classList.contains('active'))rozetCiz();
    }catch{}finally{if(gen===epochMu)fetching=false}})()
  }
  window.dmMuseumTrack=(kind,item)=>{
    try{
      if(!rozetOturumu()||window.dmTeacherPortalMode||(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci))return;
      const value=String(item||'').trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
      if(!value||value.length>100||learningQueue.length>=1000)return;
      learningQueue.push([kind,value]);storeMu('events',learningQueue);queueMu(12000)
    }catch{}
  };
  window.dmMuseumRoute=steps=>{
    try{
      if(!rozetOturumu()||!steps?.length)return;
      const t=steps.filter(x=>x.source==='thematic');
      if(t.length!==412)return;
      routeLoaded=true;routeMu=steps.filter(x=>x.done).length;
      window.dmScreens.route(routeMu);
      for(const k of ['A1','A2','B1','B2']){
        const list=t.filter(x=>x.cefr===k);
        if(list.length&&list.every(x=>x.done))levelsMu[k]=1;
      }
      storeMu('levels',levelsMu);
    }catch{}
  };
  function metricsMu(c){
    const f=facts||{},g=f.games||{};
    Object.assign(c,f,levelsMu,{parkur:Math.max(routeMu,c.parkur),oyun:Math.max(c.oyun,f.plays||0),mukemmel:Math.max(c.mukemmel,f.perfect||0),heard:(f.listen||0)+(f.diction||0)});
    for(const k in gameNames)c['game-'+k]=g[k]||0;
    return c;
  }
  for(const event of ['dm:learning-progress','dm:lesson-completed','dm:school-lesson-completed','dm:duel-finished','dm:reward-result'])document.addEventListener(event,()=>queueMu());
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&learningQueue.length)syncMu(true)});
  window.dmRozetKatalogu = ROZETLER;

  function seviyeBilgi() {
    try {
      const R = window.DijiProgressRules;
      if (R && yoVar()) return R.progress(R.migrate(yo));
    } catch (e) {}
    return { level: 1, xp: 0, start: 0, next: 100, ratio: 0 };
  }
  function toplamlar(gunler, bas) {
    const t = { oyun: 0, dogru: 0, yanlis: 0, mukemmel: 0, ders: 0, parkur: 0, aktif: 0 };
    Object.entries(gunler || {}).forEach(([g, v]) => {
      if (bas && g < bas) return;
      ['oyun','dogru','yanlis','mukemmel','ders','parkur'].forEach((k,i) => { t[k] += Number(v[['o','d','y','m','l','p'][i]]) || 0; });
      if ((Number(v.o)||0) + (Number(v.l)||0) + (Number(v.p)||0) > 0) t.aktif++;
    });
    return t;
  }
  function gorevGunleriniKaydet() {
    if (!yoVar() || !yo.gorev || !yo.gorev.alindi || !yo.gorev.t) return;
    const l = Array.isArray(yo.dmGorevGunleri) ? yo.dmGorevGunleri : [];
    if (!l.includes(yo.gorev.t)) { l.push(yo.gorev.t); yo.dmGorevGunleri = l.slice(-60); if (typeof yoKaydet === 'function') yoKaydet(); }
  }
  const badgeStatus=()=>window.dmMemberBadgeStatus?.owner===String(typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi)?window.dmMemberBadgeStatus:null;
  function rozetBaglami() {
    const sv = seviyeBilgi(), tum = toplamlar(istat && istat.gunler);
    const beceri = yoVar() && yo.beceri && Array.isArray(yo.beceri.dinleme) ? yo.beceri.dinleme : [];
    const cevap = tum.dogru + tum.yanlis;
    return {
      dogru:tum.dogru,sure:Number(window.dmActiveTime?.summary?.().seconds)||0,welcome:!!badgeStatus()?.welcomeEarned,
      oyun: tum.oyun, mukemmel: tum.mukemmel, cevap, dogruluk: cevap ? Math.round(tum.dogru * 100 / cevap) : 0,
      ders: yoVar() && Array.isArray(yo.dcOdul) ? yo.dcOdul.length : 0,
      yildiz: yoVar() && yo.dcYildiz ? Object.values(yo.dcYildiz).reduce((a, b) => a + (Number(b) || 0), 0) : 0,
      parkur: Math.max(tum.parkur, yoVar() && yo.baYildiz ? Object.keys(yo.baYildiz).length : 0),
      seri:Number(badgeStatus()?.maxLoginStreak)||0,
      hafta: yoVar() && Array.isArray(yo.rozetler) ? yo.rozetler.filter(r => /Haftalık hedef/i.test(r && r.ad || '')).length : 0,
      gorev: yoVar() && Array.isArray(yo.dmGorevGunleri) ? yo.dmGorevGunleri.length : 0,
      seviye: sv.level, xp: sv.xp, altin: yoVar() ? Number(yo.altin) || 0 : 0,
      dinleme: beceri.filter(x => Number(x) >= 80).length
    };
  }


  /* Earned badges stay earned; initialize old achievements silently, then queue new awards. */
  function rozetOturumu() {
    const kisi = ogrenci() && !window.dmGuestMode && yoVar() &&
      (typeof yoHazirMi !== 'function' || yoHazirMi()) &&
      (typeof yoIsim === 'undefined' || !yoIsim || String(yoIsim).trim().toLowerCase() === String(aktifOgrenciAdi).trim().toLowerCase())
      ? String(aktifOgrenciAdi).trim().toLowerCase() : '';
    if (kisi !== rozetKisi) {
      rozetKisi = kisi;resetMu(); beceriler=null;beceriKisi='';beceriYukleniyor=false;beceriHata=false;beceriZaman=0; istat = null; istatZaman = 0; istatDeneme = 0; istatYukleniyor = false;
      clearTimeout(yenileT); yenileT = null; rozetSirasi = []; kutlama?.remove(); kutlama = null;
      const savedSeen=kisi?readMu('seen31',[]):[];
      seenMu=new Set(Array.isArray(savedSeen)?savedSeen:[]);
      if (kisi) { try { rozetSirasi = JSON.parse(localStorage.getItem('bd_rozet_bekleyen31:' + kisi) || '[]').filter(id => !seenMu.has(id)&&ROZETLER.some(r => r.id === id)); } catch (e) {} }
    }
    return !!kisi;
  }
  function kazanilanRozetler(c) {
    const kayit = yoVar() && yo.dmWorldBadges;
    return new Set([...(kayit?.ids || []).filter(id => ROZETLER.some(r => r.id === id) && (kayit?.version>=2 || !id.startsWith('seri-') || Number(id.slice(5))<=c.seri)), ...ROZETLER.filter(r => r.kontrol(c)).map(r => r.id)]);
  }
  let seenMu=new Set();
  function consumeMu(items){
    const streak=Math.max(0,...items.filter(r=>r.key==='seri').map(r=>r.n));
    for(const r of items)seenMu.add(r.id);
    for(const r of ROZETLER)if(r.key==='seri'&&r.n<=streak)seenMu.add(r.id);
    storeMu('seen31',[...seenMu]);
    rozetSirasi=rozetSirasi.filter(id=>!seenMu.has(id));kuyrukKaydet();
  }
  function kuyrukKaydet() {
    if (!rozetKisi) return;
    try { localStorage.setItem('bd_rozet_bekleyen31:' + rozetKisi, JSON.stringify(rozetSirasi)); } catch (e) {}
  }
  function rozetleriKontrolEt() {
    if (!rozetOturumu()) return;
    gorevGunleriniKaydet();syncMu();
    // Wait for historical game statistics before establishing the first baseline.
    if (!istat || !badgeStatus()) return;
    const eski=yo.dmWorldBadges, c=metricsMu(rozetBaglami()),sahip=kazanilanRozetler(c);
    const yeni=[...sahip].filter(id=>!eski?.ids?.includes(id));
    const ready=!!facts,first=!eski?.museum;
    if(eski?.ids?.some(id=>!seenMu.has(id)&&!rozetSirasi.includes(id))){for(const id of eski.ids)if(!rozetSirasi.includes(id))seenMu.add(id);storeMu("seen31",[...seenMu])}
    if(!eski||eski.version!==2||yeni.length||(first&&ready)||(!eski.routeReady&&routeLoaded)){
      const dates={...eski?.dates};
      if(!first){
        for(const id of yeni){
          const r=ROZETLER.find(a=>a.id===id);
          if(!r||(!eski.routeReady&&["parkur","A1","A2","B1","B2"].includes(r.key))||r.key==='seviye'||rozetSirasi.includes(id))continue;
          if(seenMu.has(id))continue;
          dates[id]=Date.now();
          if(r.key==='seri'){
            if(ROZETLER.some(x=>x.key==='seri'&&x.n>r.n&&sahip.has(x.id)))continue;
            rozetSirasi=rozetSirasi.filter(k=>!ROZETLER.some(x=>x.id===k&&x.key==='seri'));
          }
          rozetSirasi.push(id);
        }
      }else if(ready){
        rozetSirasi=[];
        if(!seenMu.has('hos-geldin')&&sahip.size===1&&sahip.has('hos-geldin')&&!eski?.ids?.length)rozetSirasi.push('hos-geldin');
      }
      yo.dmWorldBadges={...eski,version:2,routeReady:eski?.routeReady||routeLoaded,museum:ready||!first,ids:[...new Set([...(eski?.ids||[]),...sahip])],dates};
      for(const id of sahip)if(!rozetSirasi.includes(id))seenMu.add(id);storeMu("seen31",[...seenMu]);
      kuyrukKaydet();
      if(typeof yoKaydet==='function')yoKaydet();
      if(sekme==='rozetler'&&activePanel()?.classList.contains('active'))renderMuseum();
    }
  }
  function gorunur(el){return !!el&&!el.hidden&&getComputedStyle(el).visibility!=='hidden'&&!!el.getClientRects().length}
  function kutlamaMesgul(){
    if(!window.dmMuStage||window.dmGraduationBusy?.())return true;
    if($('dmLevelUp')||window.dmLegendBusy?.()||document.getElementById('dmLegendFrame'))return true;
    if(document.hidden||window.turAcikMi?.()||window.turAcik||window.dmTeacherPortalMode||document.documentElement.classList.contains('dm-game-playing')||window.dmPapiJourney?.active?.()||window.dmPapiNotices?.blocked?.())return true;
    if(typeof odulOyunda==='function'&&odulOyunda())return true;
    return [...document.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],.rubric-modal,.game-modal-overlay,.gso-overlay,.yo-modal,.hb-overlay,.bz-perde,.dv-perde,#genelSonucOverlay,#dmLevelUp,#dmGoalAnnouncement,.cog-perde,.pc-overlay,.ww-overlay,#dmStoryLesson,#rtProfileBackdrop,.dm-profile-section.active,.dg-overlay,#dmBootSplash,#oturumYuklemeOverlay,#dmWeeklyPanel')].some(gorunur)
  }
  function showMuseum(items,automatic=false){
    if(!window.dmMuStage){window.yoToast?.('Kutlama yüklenemedi. Sayfayı yenile.');return}
    if(!items.length||kutlama||!rozetKisi||$('dmLegendFrame')||$('dmLevelUp'))return;
    const el=document.createElement('dialog'),person=rozetKisi,focus=document.activeElement;
    el.id='bdRozetKutlama';el.setAttribute('aria-label','Başarı kutlaması');
    el.style.cssText='position:fixed!important;inset:0!important;margin:0!important;padding:0!important;border:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;overflow:auto;background:#160f37;color:white;z-index:2147483646';
    kutlama=el;document.body.append(el);
    const root=el.appendChild(document.createElement('div')).attachShadow({mode:'open'});
    const close=()=>{
      if(kutlama!==el)return;
      window.dmMuStage?.end?.();el.remove();kutlama=null;

      if(focus?.isConnected)focus.focus?.({preventScroll:true})
    };
    el.oncancel=e=>{e.preventDefault();close()};el.onclose=close;
    el.onkeydown=e=>e.stopPropagation();
    if(el.showModal)el.showModal();else el.open=true;
    const owner=String(aktifOgrenciAdi);
    try{
      window.dmMuStage.open(root,items,owner,yo.dmWorldBadges?.dates||{},close);
      if(person===rozetKisi)consumeMu(items);
    }catch(err){close();console.error(err)}
  }
  function rozetKutla(){
    if(!rozetKisi||!istat||!badgeStatus()||!yo.dmWorldBadges?.museum||kutlama||!rozetSirasi.length)return;

    const items=rozetSirasi.map(id=>ROZETLER.find(r=>r.id===id)).filter(r=>r&&r.key!=='seviye'&&yo.dmWorldBadges.ids.includes(r.id));
    if(!items.length){rozetSirasi=[];kuyrukKaydet();return}
    for(const r of items){
      // The certificate scene owns shared milestones, even if its network sync is late.
      if(r.key==='parkur'&&[10,50,100,250,500,1000].includes(r.n)){consumeMu([r]);continue}
      const kind=['team','league'].includes(r.key)?'champion':['hafta','gorev'].includes(r.key)?'reward':'achievement';
      const person=rozetKisi;
      window.dmScreens.offer(kind,'museum:'+r.id,()=>{
        if(kutlamaMesgul())return;
        showMuseum([r],true);return kutlama;
      },()=>{if(person===rozetKisi)consumeMu([r])},()=>person===rozetKisi&&rozetSirasi.includes(r.id));
    }
  }
  // Refresh game counts after a successful save, preserving the original fetch response.
  const oncekiFetch = window.fetch;
  if (typeof oncekiFetch === 'function') window.fetch = function (url, opt) {
    const istek = oncekiFetch.apply(this, arguments);
    try {
      const b = typeof opt?.body === 'string' ? JSON.parse(opt.body) : null;
      if (typeof url === 'string' && typeof apiURL !== 'undefined' && url.split('?')[0] === apiURL.split('?')[0] &&
        b && (/LiderlikKaydet$/.test(b.islem) || ['seviyeOyunOdulu','buyuSeviyeTamamla','dersTestSonucKaydet','seviyeUrunAl'].includes(b.islem))) {
        const kisi = String(b.ogrenci || (typeof aktifOgrenciAdi !== 'undefined' ? aktifOgrenciAdi : '')).trim().toLowerCase();
        istek.then(async r => {
          if (!r.ok || kisi !== rozetKisi) return;
          const d = await r.clone().json();
          if (d?.ok === false || d?.hata) return;
          /* [Kota 29 Eki 2026] Oyun sonu istatistik/rozet yenilemesi en fazla 5 dakikada bir (rozet kutlaması en çok 5 dk gecikebilir). */
          queueMu();if (Date.now() - istatOyunSonu < 300000) return; istatOyunSonu = Date.now();
          clearTimeout(yenileT); yenileT = setTimeout(() => { yenileT = null; if (kisi === rozetKisi) istatGetir(true); }, 1200);
        }).catch(() => {});
      }
    } catch (e) {}
    return istek;
  };
  const yerler = new Map();
  function tasi(el, hedef) {
    if (!el || !hedef || hedef.contains(el)) return;
    if (!yerler.has(el)) { const im = document.createComment('bd-yer'); el.parentNode && el.parentNode.insertBefore(im, el); yerler.set(el, im); }
    hedef.appendChild(el);
  }
  function geriKoy() {
    yerler.forEach((im, el) => { if (im.parentNode) im.parentNode.insertBefore(el, im); im.remove(); });
    yerler.clear();
    const oz = $('tab-ozet'); if (oz && !document.getElementById('profilAlan')?.contains(oz)) { oz.classList.remove('active'); oz.style.display = ''; }
    if (window.yoGomuluHedef === 'bdKarakterAlan') window.yoGomuluHedef = null;
  }

  function kilitKart(baslik, kod) {
    const sv = window.DijiProgressionCatalog && window.DijiProgressionCatalog.gates ? window.DijiProgressionCatalog.gates[kod] : null;
    return `<div class="bd-kutu bd-kilit"><h3>🔒 ${kac(baslik)}</h3><p>${sv ? sv + '. seviyede açılır.' : 'Yakında açılacak.'}</p></div>`;
  }
  async function istatGetir(zorla) {
    if (!rozetOturumu()) return;
    if (istatYukleniyor || (!zorla && Date.now() - istatDeneme < 60000)) return;
    if (typeof apiURL === 'undefined') return;
    const kisi = rozetKisi;
    istatYukleniyor = true; istatDeneme = Date.now();
    try {
      const r = await fetch(apiURL, { method: 'POST', body: JSON.stringify({ islem: 'benimIstatistik', ogrenci: aktifOgrenciAdi }) });
      const d = await r.json();
      if (kisi !== rozetKisi || kisi !== String(aktifOgrenciAdi || '').trim().toLowerCase()) return;
      if (r.ok && d && d.ok) { istat = d; istatZaman = Date.now(); rozetleriKontrolEt(); }
    } catch (e) {} finally { if (kisi === rozetKisi) istatYukleniyor = false; }
    if (activePanel()?.classList.contains('active')) {
      if (sekme === 'istatistik') istatCiz();
      if (sekme === 'rozetler') rozetCiz();

    }
  }

  const gunStr = d => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
  function aralikBas() {
    const bugun = new Date();
    if (aralik === 'hafta') { const d = new Date(bugun); const g = (d.getDay() + 6) % 7; d.setDate(d.getDate() - g); return gunStr(d); }
    if (aralik === 'ay') { const d = new Date(bugun); d.setDate(d.getDate() - 29); return gunStr(d); }
    const d=new Date(bugun);d.setDate(d.getDate()-365);return gunStr(d);
  }
  function cubuklar() {
    const gunler = (istat && istat.gunler) || {}, bugun = new Date(), out = [];
    const v = g => gunler[g] || { o: 0, l: 0, p: 0 };
    if (aralik === 'hafta') {
      const d = new Date(bugun); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].forEach((ad, i) => { const x = new Date(d); x.setDate(d.getDate() + i); const k = gunStr(x); out.push({ ad, ...v(k), gelecek: k > gunStr(bugun) }); });
    } else if (aralik === 'ay') {
      for (let i = 29; i >= 0; i--) { const x = new Date(bugun); x.setDate(x.getDate() - i); const k = gunStr(x); out.push({ ad: i % 5 === 0 ? String(x.getDate()) : '', ...v(k) }); }
    } else {
      const aylar = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
      for (let i = 11; i >= 0; i--) {
        const x = new Date(bugun.getFullYear(), bugun.getMonth() - i, 1), on = gunStr(x).slice(0, 7);
        const t = { o: 0, l: 0, p: 0 }; Object.entries(gunler).forEach(([g, y]) => { if (g.slice(0, 7) === on) { t.o += y.o; t.l += y.l; t.p += y.p; } });
        out.push({ ad: aylar[x.getMonth()], ...t });
      }
    }
    return out;
  }
  async function beceriGetir(){
    if(!ogrenci()||typeof apiURL==='undefined')return;
    const kisi=String(aktifOgrenciAdi).trim().toLowerCase();
    if(beceriYukleniyor||(beceriKisi===kisi&&beceriler&&Date.now()-beceriZaman<60000))return;
    beceriKisi=kisi;beceriYukleniyor=true;beceriHata=false;
    try{
      const r=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'companionSummary',t:localStorage.getItem('ing_token')||''})});
      const d=await r.json();if(kisi!==String(aktifOgrenciAdi).trim().toLowerCase()||beceriKisi!==kisi)return;
      if(!r.ok||!d.ok||!d.skills||!d.review)throw Error('Beceri verileri alınamadı');
      beceriler=d;beceriZaman=Date.now();
    }catch(e){if(beceriKisi===kisi)beceriHata=true;}
    finally{if(beceriKisi===kisi){beceriYukleniyor=false;if(sekme==='istatistik'&&activePanel()?.classList.contains('active'))istatCiz();}}
  }
  function beceriSatir(label,icon,correct,total){
    const n=Math.max(0,Number(total)||0),d=Math.max(0,Math.min(n,Number(correct)||0));
    return `<div class="bd-skill"><span aria-hidden="true">${icon}</span><b>${label}</b><span class="bd-skill-result">${n?sayi(d)+' / '+sayi(n)+' doğru':'Henüz ölçüm yok'}</span>${n?`<progress max="${n}" value="${d}" aria-label="${label} alıştırma doğruluğu"></progress>`:''}</div>`;
  }
  function istatCiz() {
    const alan = $('bdIstat');if(!alan)return;
    const t=toplamlar(istat&&istat.gunler,aralikBas()),cevap=t.dogru+t.yanlis,c=cubuklar(),en=Math.max(1,...c.map(x=>x.o+x.l+x.p));
    const labels={hafta:'Bu haftaki',ay:'Son 30 gündeki',tum:'Son 1 yıldaki'};
    alan.innerHTML=`<div class="bd-aralik" role="group" aria-label="Etkinlik dönemi">${[['hafta','Bu Hafta'],['ay','Son 30 Gün'],['tum','Son 1 Yıl']].map(([k,ad])=>`<button type="button" data-aralik="${k}" aria-pressed="${k===aralik}">${ad}</button>`).join('')}</div>
      ${istat?'':`<p class="bd-not" role="status">${istatYukleniyor?'Etkinlikler yükleniyor…':'Etkinlik verileri alınamadı.'}</p>`}
      <section class="bd-progress-hero"><span aria-hidden="true">🎯</span><div><b>${istat?sayi(t.parkur)+' parkur · '+sayi(t.aktif)+' aktif gün':'Çalışmaların yükleniyor'}</b><small>${labels[aralik]} etkinliklerin</small></div><img src="profile68-assets/papi-intro.svg" alt="" onerror="this.hidden=true"></section>
      <section class="bd-skills"><div class="bd-skill-heading"><h2>Öğrenme becerilerim</h2><button type="button" data-progress-help aria-label="Veriler nasıl hesaplanıyor?">?</button></div><p>Hikâye ve tekrar sorularıyla gelişir.</p>
      <div class="bd-skill-list">${beceriler?beceriSatir('Okuma','📖',beceriler.skills.reading?.correct,beceriler.skills.reading?.total)+beceriSatir('Dinleme','🎧',beceriler.skills.listening?.correct,beceriler.skills.listening?.total)+beceriSatir('Yazma','✍️',beceriler.skills.writing?.correct,beceriler.skills.writing?.total)+beceriSatir('Kelime tekrarı','Aa',beceriler.review.correct,beceriler.review.attempts):`<p class="bd-not" role="status">${beceriHata?'Beceri verileri alınamadı.':'Becerilerin yükleniyor…'}</p>${beceriHata?'<button type="button" class="bd-skill-retry">Tekrar dene</button>':''}`}</div>
      <small class="bd-skill-scope">Hikâyeler: son 100 çalışma · Kelime: tüm tekrarlar. Dönem filtresi etkinliklere uygulanır.</small>
      <button type="button" class="bd-story-start">Bir hikâye ile başla →</button></section>
      <section class="bd-activity-summary"><b>${labels[aralik]} etkinlikler</b><div>${[['🎮','Oyun',t.oyun],['📖','Ders',t.ders],['🧭','Parkur',t.parkur]].map(([icon,label,n])=>`<span><i aria-hidden="true">${icon}</i><small>${label}</small><strong>${istat?sayi(n):'—'}</strong></span>`).join('')}</div><small>Oyun doğruluğu: ${istat&&cevap?'%'+Math.round(t.dogru*100/cevap)+' · '+sayi(t.dogru)+' / '+sayi(cevap)+' doğru':istat?'Henüz cevap kaydı yok':'Veri bekleniyor'}</small></section>
      <section class="bd-kutu bd-grafik"><div class="bd-grafik-bas"><h3>${aralik==='tum'?'Aylık':'Günlük'} etkinlik sayısı</h3><div class="bd-lejant"><span class="o">Oyun</span><span class="l">Ders</span><span class="p">Parkur</span></div></div><div class="bd-cubuklar${aralik==='ay'?' ince':''}">${c.map(x=>{const top=x.o+x.l+x.p;return `<div class="bd-cubuk" aria-label="${kac(x.ad)}: ${top} etkinlik" title="${top} etkinlik"><b>${top||''}</b><div class="bd-yigin">${['p','l','o'].map(k=>`<span class="${k}" style="height:${x[k]*100/en}%"></span>`).join('')}</div><small>${kac(x.ad)}</small></div>`;}).join('')}</div></section>
`;
    alan.querySelectorAll('[data-aralik]').forEach(b=>b.onclick=()=>{aralik=b.dataset.aralik;istatCiz();});
    alan.querySelector('.bd-skill-retry')?.addEventListener('click',()=>{beceriZaman=0;beceriGetir();});
    alan.querySelector('.bd-story-start').onclick=()=>window.dmLearningCompanion?.dialogues?.();
    alan.querySelector('[data-progress-help]').onclick=()=>window.dmMemberUI?.sheet('İlerlemem nasıl hesaplanır?','<p>Okuma, dinleme ve yazma sonuçları son 100 hikâye/diyalog çalışmasından; kelime sonuçları kişisel tekrarlarından gelir. Bunlar alıştırma sonuçlarıdır, resmî dil seviyesi ölçümü değildir.</p><p>Dönem filtresi oyun, başarılı ders, parkur tamamlama ve aktif gün sayılarına uygulanır. Aktif gün, bu etkinliklerden en az birinin kaydedildiği gündür. Oyun doğruluğu yalnızca oyun cevaplarından hesaplanır.</p><p>Toplam aktif süre ve yıldızlar tüm dönemleri kapsar. Öğretmen değerlendirmeleri ayrı bir bölümde gösterilir.</p>','bdProgressHelp');
    /* Öğretmenin gördüğü gelişim grafikleri (deneme, gelişim, kriter) eski profilden buraya taşınır */
    const oz = $('tab-ozet');
    if (oz) {
      // The retired general-score badge section is not part of statistics.
      oz.classList.add('active'); oz.style.display = 'block'; tasi(oz, $('bdGelisim'));
      setTimeout(() => ['gelisimChartInstance', 'kriterChartInstance', 'denemeChartInstance'].forEach(n => { try { const ch = window[n] || (0, eval)(n); if (ch && ch.resize) ch.resize(); } catch (e) {} }), 80);
    }
    const tc = document.querySelector('#panel-alani > .timer-card') || document.querySelector('#bdGelisim .timer-card');
    if (tc) tasi(tc, $('bdGelisim'));
  }

  document.addEventListener('dm:login',()=>{if(sekme==='istatistik'&&activePanel()?.classList.contains('active')){rozetOturumu();istatCiz();istatGetir();beceriGetir();}});
  /* ------------------------------------------------------------------ Rozetler */
  function rozetCiz(){
    rozetleriKontrolEt();renderMuseum();if(!istat)istatGetir();
  }
  function p68BadgeDetail(r,has,secret,progressText,focus){
    const dialog=document.createElement('dialog');dialog.className='p68-badge-dialog';dialog.setAttribute('aria-label','Başarı ayrıntısı');
    const title=secret?'Gizli başarı':r.ad, condition=secret?'Bu sürprizin koşulu kazandığında açılacak.':r.kosul;
    dialog.innerHTML='<section class="p68-badge-card"><header><h2>Başarı ayrıntısı</h2><button type="button" data-close aria-label="Kapat">×</button></header><div class="p68-badge-hero"><span class="p68-stars" aria-hidden="true">✦　✧　✦</span><img class="p68-badge-art" src="'+(secret?'profile68-assets/papi-intro.svg':kac(r.resim))+'" alt=""><h2>'+kac(title)+'</h2><p>'+kac(condition)+'</p><strong>'+kac(has?'✓ Kazanıldı':progressText||'Henüz kilitli')+'</strong></div>'+(has?'<button type="button" class="p68-gold" data-replay>Kutlamayı izle</button>':'')+'<button type="button" class="p68-soft" data-close>Başarı Müzeme dön</button></section>';
    const dismiss=()=>{dialog.remove();if(focus?.isConnected)focus.focus({preventScroll:true})};
    dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=dismiss);
    dialog.querySelector('[data-replay]')?.addEventListener('click',()=>{dismiss();showMuseum([r])});
    document.body.append(dialog);if(dialog.showModal)dialog.showModal();else dialog.open=true;
  }
  function renderMuseum(){
    const parent=$('bdRozet');if(!parent)return;
    if(!rozetKisi){parent.textContent='Başarıların için kişisel hesabını aç.';return}
    const c=metricsMu(rozetBaglami()),won=kazanilanRozetler(c),dates=yo.dmWorldBadges?.dates||{};
    const earned=r=>won.has(r.id),value=r=>Math.min(r.n,Math.max(0,Number(c[r.key])||0));
    const items=ROZETLER.filter(r=>r.cat===tabMu).sort((a,b)=>Number(earned(b))-Number(earned(a))||(earned(a)?(dates[b.id]||0)-(dates[a.id]||0):Number(!!a.hidden)-Number(!!b.hidden)||value(b)/b.n-value(a)/a.n));
    const acquired=items.filter(earned),top=acquired[0]||items[0],list=items.filter(r=>!filterMu||(filterMu===1)===earned(r));
    const progress=r=>r.key==='sure'?Math.floor(value(r)/60)+' / '+r.n/60+' dk':r.n===1||r.id==='keskin-goz'?'':sayi(value(r))+' / '+sayi(r.n);
    const art=r=>'<img '+(r.key==='seri'?'style="filter:hue-rotate('+({3:0,7:17,14:190,30:32,60:135,100:175,180:245,365:316})[r.n]+'deg)" ':'')+'loading="lazy" src="'+r.resim+'" alt="">';
    parent.innerHTML='<div class="muBase"><div class="muHero mu'+tabMu+'"><div><small>BAŞARI MÜZEM · '+won.size+' / '+ROZETLER.length+'</small><h2>'+kac(top.ad)+'</h2>'+(earned(top)?'<button data-play="'+top.variant+'">Kutlamayı izle</button>':'<span>'+kac(top.kosul)+'</span>')+'</div>'+art(top)+'</div>'+
    '<div class="muTabs">'+categories.map((n,i)=>'<button data-cat="'+i+'" aria-pressed="'+(i===tabMu)+'">'+n+'</button>').join('')+'</div>'+
    '<div class="muFilters">'+['Tümü','Kazanılan','Kilitli'].map((n,i)=>'<button data-filter="'+i+'" aria-pressed="'+(i===filterMu)+'">'+n+'</button>').join('')+'<b>'+acquired.length+' / '+items.length+'</b></div>'+
    (tabMu===2?'<button type="button" data-documents style="display:block;margin:8px auto;padding:10px 16px;color:white;background:#613abd;border:0;border-radius:16px;font-weight:800">Parkur belgelerimi ve bölge rozetlerimi aç ›</button>':'')+
    '<div class="muGrid">'+list.map(r=>{
      const has=earned(r),secret=!has&&r.hidden;
      return '<button data-play="'+r.variant+'" class="muTile '+(has?'won':'locked')+'"><i>'+(has?'✓':'◇')+'</i>'+(secret?'<strong>?</strong>':art(r))+'<b>'+kac(secret?'Gizli başarı':r.ad)+'</b><span>'+kac(has?(r.key==='seri'?r.n+' gün':'Kutlamayı izle'):secret?'Sürpriz':progress(r)||'Hedefi gör')+'</span></button>'
    }).join('')+'</div>'+(!list.length?'<p>'+(filterMu===1?'Henüz bu bölümde bir başarı yok.':'Bu bölümü tamamladın!')+'</p>':'')+
    '<div class="muNote" role="status"></div></div>';
    parent.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-documents')){window.dmGraduations?.openLibrary();return}
      if(b.dataset.cat!=null){tabMu=+b.dataset.cat;filterMu=0;renderMuseum();return}
      if(b.dataset.filter!=null){filterMu=+b.dataset.filter;renderMuseum();return}
      const r=ROZETLER[+b.dataset.play];if(!r||!items.includes(r))return;
      p68BadgeDetail(r,earned(r),!earned(r)&&r.hidden,progress(r),b);
    }
  }
  /* ------------------------------------------------------------------ Karakter */
  function karakterCiz() {
    const ust = $('bdKarakterUst');
    if (!izin('magaza')) {
      ust.innerHTML = kilitKart('Karakter Atölyesi', 'magaza');
    } else {
      ust.innerHTML = '';
      window.yoGomuluHedef = 'bdKarakterAlan';
      if (typeof window.yoMagazaAc === 'function') { try { window.yoMagazaAc(); } catch (e) {} }
    }
  }


  const closeScreens=window.dcTumTamEkranlariKapat;
  if(typeof closeScreens==='function')window.dcTumTamEkranlariKapat=function(){geriKoy();return closeScreens.apply(this,arguments);};
  document.addEventListener('dm:logout',()=>{rozetKisi='';kutlama?.remove();kutlama=null;rozetSirasi=[];istat=null;resetMu()});
  for(const name of ['dm:login','dm:state','dm:member-status'])document.addEventListener(name,()=>{rozetleriKontrolEt();});
  setInterval(()=>{if(document.hidden||!rozetOturumu())return;if(!istat)istatGetir();rozetleriKontrolEt();rozetKutla();},1000);
})();

