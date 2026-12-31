/* Cihaz başına bir izin paneli ve Parkurdan elle erişim. */
(function () {
  'use strict';
  var C = window.Capacitor, service = null, kind = '', permission = '', busy = false, checking = false, permissionVerified = false, queued = false;
  try {
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
    for (var name of ['PushNotifications', 'LocalNotifications']) {
      if (C.isPluginAvailable && C.isPluginAvailable(name)) {
        service = C.Plugins && C.Plugins[name] || C.registerPlugin(name);
        kind = name; break;
      }
    }
  } catch (_) { return; }
  if (!service) return;
  window.dmNotificationPermissionManaged = true;
  var platform = C.getPlatform(), help = false, sheet = null, offerTimer = 0;
  var hour = 60 * 60 * 1000, minimumAge = 48 * hour, repeatAfter = 5 * 24 * hour;
  var accounts = new Map(), loading = new Set();
  function accountName() {
    try {
      var name = typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || '');
      if (!name || ['teacher', 'dijimedu_demo'].includes(name.toLowerCase()) ||
        !localStorage.getItem('ing_token') || window.dmGuestMode || window.dmTeacherPortalMode ||
        window.dmAndroidIsTeacher?.() || (typeof siniftaOynananOgrenci !== 'undefined' && siniftaOynananOgrenci)) return '';
      return name;
    } catch (_) { return ''; }
  }
  function savedTime(key) {
    try { return Number(localStorage.getItem(key)) || 0; } catch (_) { return 0; }
  }
  function saveTime(key, time) {
    try { localStorage.setItem(key, String(time)); } catch (_) {}
  }
  function accountFor(name) {
    var key = name.toLowerCase();
    if (!accounts.has(key)) {
      var prefix = 'dm_notification_invite_v1:' + key;
      accounts.set(key, {
        ageKey: prefix + ':registered', shownKey: prefix + ':shown',
        registered: savedTime(prefix + ':registered'), shown: savedTime(prefix + ':shown'), retryAt: 0
      });
    }
    return accounts.get(key);
  }
  async function loadRegistration(name, account) {
    if (loading.has(account) || Date.now() < account.retryAt || typeof apiURL === 'undefined') return;
    loading.add(account);
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 12000);
    try {
      var token = localStorage.getItem('ing_token');
      var url = new URL(apiURL);
      url.search = new URLSearchParams({ islem: 'ekVeriGetir', ogrenci: name, anahtar: 'yo', tanitim: '1' });
      var response = await fetch(url.href, { signal: controller.signal });
      if (!response.ok || response.headers.has('X-Diji-Cevrimdisi')) return;
      var data = await response.json(), registered = Date.parse(data?.kayitTarihi);
      if (!Number.isFinite(registered) || name !== accountName() || token !== localStorage.getItem('ing_token')) return;
      account.registered = registered;
      saveTime(account.ageKey, registered);
      planOffer();
    } catch (_) { /* Kayıt tarihi doğrulanana kadar daveti beklet. */ }
    finally {
      clearTimeout(timeout);
      loading.delete(account);
      account.retryAt = Date.now() + 15000;
    }
  }
  function due(account) {
    var now = Date.now(), shown = Math.max(account.shown, savedTime(account.shownKey));
    return account.registered && now - account.registered >= minimumAge && (!shown || now - shown >= repeatAfter);
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.close();
    sheet.remove();
    sheet = null;
  }
  function busyScreen() {
    return checking || busy || document.getElementById('dmBootSplash') ||
      document.body.classList.contains('dm-play-session') || window.dmPapiNotices?.inActivity?.() ||
      window.dmAndroidAds?.busy || window.dmPapiTour?.active?.() ||
      [...document.querySelectorAll('dialog[open],[role="dialog"],.ka-perde,.dm-session-surface,#genelSonucOverlay.acik,#dmRemindHost')]
        .some(function (el) { return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; });
  }
  function offer() {
    var name = accountName();
    if (sheet || !permissionVerified || !permission || permission === 'granted' || !name || document.hidden) return;
    var account = accountFor(name);
    if (!due(account)) return;
    if (busyScreen()) { planOffer(); return; }
    var papi = window.dmPapiSplash?.characterMarkup?.();
    if (!papi) return;
    var dialog = document.createElement('dialog');
    dialog.className = 'dm-notification-sheet';
    dialog.setAttribute('aria-labelledby', 'dmNotificationSheetTitle');
    dialog.setAttribute('aria-describedby', 'dmNotificationSheetDescription');
    dialog.innerHTML = '<div class="dm-npc-fullscreen"><div class="dm-npc-brand"><b>Diji</b> Medu</div>' +
      '<div class="dm-npc-hero"><div class="dm-npc-papi" aria-hidden="true">' + papi +
      '<span class="dm-npc-spark">✦</span><span class="dm-npc-spark">✦</span></div>' +
      '<h2 id="dmNotificationSheetTitle">' + (kind === 'PushNotifications' ? 'Yeni bir düello mu var?' : 'Papi sana haber versin!') + '</h2>' +
      '<p id="dmNotificationSheetDescription">' + (kind === 'PushNotifications' ?
        'Bildirimleri aç, davetleri ve yeni etkinlikleri zamanında gör.' :
        'Bildirimleri aç, Papi sana günlük çalışma serini hatırlatsın.') + '</p>' +
      '<p class="dm-notification-sheet-help" role="status" hidden></p>' +
      '<button type="button" class="dm-npc-allow" autofocus></button>' +
      '<button type="button" class="dm-npc-later">Şimdi değil</button></div></div>';
    dialog.querySelector('.dm-npc-allow').onclick = allow;
    dialog.querySelector('.dm-npc-later').onclick = closeSheet;
    dialog.addEventListener('cancel', function (event) { event.preventDefault(); closeSheet(); });
    document.body.append(dialog);
    try { dialog.showModal(); } catch (_) { dialog.remove(); return; }
    sheet = dialog;
    account.shown = Date.now();
    saveTime(account.shownKey, account.shown);
    paintSheet();
  }
  function planOffer() {
    var name = accountName();
    if (sheet || offerTimer || !permissionVerified || !permission || permission === 'granted' || !name || document.hidden) return;
    var account = accountFor(name);
    if (!account.registered) {
      if (!document.getElementById('dmBootSplash')) void loadRegistration(name, account);
      return;
    }
    if (due(account)) offerTimer = setTimeout(function () { offerTimer = 0; offer(); }, 1400);
  }
  function paintSheet() {
    if (!sheet) return;
    if (permission === 'granted') { closeSheet(); return; }
    var button = sheet.querySelector('.dm-npc-allow'), note = sheet.querySelector('.dm-notification-sheet-help');
    button.disabled = busy;
    button.textContent = busy ? 'Bekle…' : permission === 'denied' ? 'Ayarları göster' : 'Bildirimlere izin ver';
    button.setAttribute('aria-expanded', String(help));
    note.hidden = !help;
    if (help) note.textContent = helpText();
  }
  function state(p) { return String(p && (kind === 'PushNotifications' ? p.receive : p.display) || ''); }
  function helpText() {
    return platform === 'ios'
      ? 'iPhone Ayarlar → Bildirimler → DijiMedu → Bildirimlere İzin Ver seçeneğini aç.'
      : 'Telefon Ayarları → Uygulamalar → DijiMedu → Bildirimler bölümünden bildirimlere izin ver.';
  }
  function paint() {
    var headers = document.querySelectorAll('#tab-dunya .rt-medal-header');
    headers.forEach(function (header) {
      var card = header.querySelector('.dm-notification-card');
      if (!permission || permission === 'granted') { if (card) card.remove(); return; }
      if (!card) {
        card = document.createElement('aside');
        card.className = 'dm-notification-card';
        card.setAttribute('aria-label', 'Bildirimleri aç');
        card.innerHTML = '<div class="dm-npc-art" aria-hidden="true"><img src="holiday-splashes/papi-panel.svg" alt=""><span>🔔</span></div>' +
          '<div class="dm-npc-copy"><strong>Papi sana haber versin!</strong><p>Görevlerini ve duyuruları kaçırma.</p></div>' +
          '<button type="button" class="dm-npc-allow">İzin ver</button><p class="dm-npc-help" role="status" hidden></p>';
        var unit = header.querySelector('.rt-medal-unit');
        if (unit) unit.after(card); else header.prepend(card);
        card.querySelector('button').onclick = allow;
      }
      var button = card.querySelector('button'), note = card.querySelector('.dm-npc-help');
      button.disabled = busy;
      button.textContent = busy ? 'Bekle…' : 'İzin ver';
      button.setAttribute('aria-expanded', String(help));
      note.hidden = !help;
      if (help) note.textContent = helpText();
    });
    paintSheet();
  }
  async function refresh() {
    if (checking || busy || document.hidden) return;
    checking = true;
    try { permission = state(await service.checkPermissions()); permissionVerified = !!permission; }
    catch (_) { permissionVerified = false; /* Geçici köprü hatasında Parkur kartı yerinde kalır. */ }
    finally { checking = false; paint(); planOffer(); }
  }
  async function enabled() {
    // Var olan push katmanı cihaz jetonunu ve hesap bağını yönetir; yeni bir ödül/API yok.
    if (kind === 'PushNotifications') await window.dmAndroidPush?.sync?.();
    else window.dmIosEnableReminders?.();
  }
  async function allow() {
    if (busy) return;
    busy = true; help = false; paint();
    try {
      permission = state(await service.checkPermissions());
      if (/^prompt/.test(permission)) permission = state(await service.requestPermissions());
      if (permission === 'granted') {
        paint();
        try { await enabled(); } catch (_) {}
      } else { help = true; }
    } catch (_) { help = true; }
    finally { busy = false; paint(); }
  }
  function schedule() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; paint(); });
  }
  function start() {
    // Parkur yeniden çizildiğinde aynı izin durumuyla kartı tekrar yerleştir; sunucuya istek atılmaz.
    new MutationObserver(function (records) {
      if (records.some(function (r) { return Array.from(r.addedNodes).some(function (n) {
        return n.nodeType === 1 && (n.matches('.rt-medal-header') || n.querySelector('.rt-medal-header'));
      }); })) schedule();
    }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) void refresh(); });
    document.addEventListener('dm:login', function () { void refresh(); });
    document.addEventListener('dm:boot-ready', function () { void refresh(); });
    document.addEventListener('dm:logout', function () {
      clearTimeout(offerTimer); offerTimer = 0; closeSheet();
    });
    for (var event of ['focus', 'online', 'pageshow']) window.addEventListener(event, function () { void refresh(); });
    try {
      var app = C.Plugins && C.Plugins.App || C.registerPlugin('App');
      Promise.resolve(app.addListener('appStateChange', function (s) {
        if (s.isActive) void refresh().then(function () { if (permission === 'granted') void enabled(); });
      })).catch(function () {});
    } catch (_) {}
    // Başka bir izin ekranı açıkken verilen izni de algıla; yalnız görünür parkurda cihaz sorgusu.
    setInterval(function () {
      if (permission !== 'granted' && !document.hidden && document.querySelector('#tab-dunya.active .rt-medal-header')) void refresh();
    }, 10000);
    void refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();

/* Teacher home: OS permission only. Never register a classroom session as a student. */
(()=>{
 const C=window.Capacitor;
 if(!C?.isNativePlatform?.()||!C.isPluginAvailable?.('PushNotifications')||window.dmSmartboardMode)return;
 const push=C.Plugins?.PushNotifications||C.registerPlugin('PushNotifications');
 // Teacher devices are registered only from a verified native teacher session.
 const teacherSession=()=>{
  try{
   const info=JSON.parse(sessionStorage.getItem('dm_tp_session')||'null');
   return window.dmTeacherPortalMode&&!window.dmSmartboardMode&&!info?.smartboard?info?.teacherToken||'':'';
  }catch{return ''}
 };
 let device='',registered='',listening=null,requesting=false,waitingUntil=0;
 async function bindDevice(session,value,action='register'){
  if(!session||teacherSession()!==session||!value)return;
  const stamp=session+'|'+value;
  if(action==='register'&&stamp===registered)return;
  try{
   const res=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-push',{
    method:'POST',headers:{'Content-Type':'application/json','x-diji-token':session},
    body:JSON.stringify({action,token:value,platform:C.getPlatform()}),signal:AbortSignal.timeout(12000)
   });
   if(res.ok&&teacherSession()===session)registered=action==='register'?stamp:'';
  }catch{}
 }
 async function syncTeacher(){
  const session=teacherSession();
  if(!session||document.hidden||requesting)return;
  requesting=true;
  try{
   const {receive}=await push.checkPermissions();
   if(session!==teacherSession())return;
   if(receive!=='granted'){if(device&&registered)await bindDevice(session,device,'unregister');return}
   if(!listening)listening=push.addListener('registration',t=>{
    device=String(t?.value||'');waitingUntil=0;
    if(teacherSession())void bindDevice(teacherSession(),device);
   });
   await listening;
   if(session!==teacherSession())return;
   if(device)return await bindDevice(session,device);
   if(Date.now()<waitingUntil)return;
   waitingUntil=Date.now()+15000;
   if(C.getPlatform()==='android'&&push.createChannel)await push.createChannel({id:'genel',name:'DijiMedu',importance:3,visibility:1}).catch(()=>{});
   if(session===teacherSession())await push.register();
  }catch{waitingUntil=0;listening=null}finally{requesting=false}
 }
 // Only request permission after the teacher explicitly saves device reminders.
 window.dmTeacherPushReady=async()=>{
  const owner=teacherSession();
  if(!owner)return ' Bu cihazda öğretmen oturumu gerekli.';
  try{
   let {receive}=await push.checkPermissions();
   if(/^prompt/.test(receive)&&owner===teacherSession())({receive}=await push.requestPermissions());
   if(receive!=='granted')return ' Bu cihazda bildirim almak için ayarlardan DijiMedu bildirimlerine izin verin.';
   if(owner!==teacherSession())return '';
   void syncTeacher();
   for(let n=0;n<20&&owner===teacherSession();n++){
    if(device&&registered===owner+'|'+device)return ' Bu cihaz bildirimlere hazır.';
    await new Promise(resolve=>setTimeout(resolve,125));
   }
  }catch{}
  return ' Bu cihazın kaydı doğrulanamadı. Bağlantınızı ve bildirim iznini kontrol edin.';
 };
 let pendingAnnual=false;
 function openAnnual(){
  if(!pendingAnnual||!teacherSession()||!window.dmOpenAnnualPlans||document.hidden||document.querySelector('dialog[open]'))return;
  pendingAnnual=false;
  window.dmOpenAnnualPlans();
 }
 Promise.resolve().then(()=>push.addListener?.('pushNotificationActionPerformed',event=>{
  if(event?.notification?.data?.tab!=='annual-plans')return;
  pendingAnnual=true;openAnnual();
 })).catch(()=>{});
 document.addEventListener('dm:teacher-home-visible',openAnnual);
 document.addEventListener('dm:annual-ready',openAnnual);
 document.addEventListener('visibilitychange',openAnnual);
 document.addEventListener('dm:logout',()=>{pendingAnnual=false});
 const syncSoon=()=>setTimeout(syncTeacher,350);
 document.addEventListener('dm:teacher-account-status',syncSoon);
 document.addEventListener('dm:teacher-home-visible',syncSoon);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncSoon()});
 window.addEventListener('online',syncSoon);
 window.addEventListener('focus',syncSoon);
 document.addEventListener('dm:logout',()=>{registered='';device=''});
 syncSoon();
 const key='dm.teacher.notification.offer.v1';
 let panel,checking=false,busy=false,shown=false;
 const visible=()=>window.dmTeacherPortalMode&&!document.hidden&&document.body.classList.contains('tp-home-active')&&!window.dmSmartboardMode;
 function close(){if(panel){panel.close();panel.remove();panel=null}}
 function paint(status){
  if(!panel)return;
  const denied=status==='denied';
  panel.querySelector('p').textContent=denied
   ?(C.getPlatform()==='ios'?'Ayarlar → Bildirimler → DijiMedu bölümünde Bildirimlere İzin Ver’i aç.':'Ayarlar → Uygulamalar → DijiMedu → Bildirimler bölümünden bildirimlere izin ver.')
   :'Bir sonraki dersin için fikir mi arıyorsun? Bildirimleri aç, Papi sınıfta hemen uygulayabileceğin etkinlikler önersin.';
  panel.querySelector('.accept').textContent=denied?'Anladım':'Bildirimlere izin ver';
  panel.querySelector('.later').hidden=denied;
  panel.querySelector('.accept').onclick=async()=>{
   if(denied)return close();
   if(busy)return;
   busy=true;
   const current=panel;
   try{
    let {receive}=await push.checkPermissions();
    if(current!==panel||!visible())return close();
    if(/^prompt/.test(receive))({receive}=await push.requestPermissions());
    if(receive==='granted'){close();void syncTeacher()}else if(current===panel)paint('denied')
   }catch{if(panel===current)paint('denied')}finally{busy=false}
  };
 }
 async function offer(){
  if(!visible()){close();return}
  if(checking||busy)return;
  if(!panel){if(shown||document.querySelector('dialog[open]'))return;
   try{if(Date.now()-Number(localStorage.getItem(key)||0)<7*86400000)return}catch{}}
  checking=true;
  try{
   const {receive}=await push.checkPermissions();
   if(!visible()||receive==='granted'||!['prompt','prompt-with-rationale','denied'].includes(receive))return close();
   if(!panel){
    if(document.querySelector('dialog[open]'))return;
    panel=document.createElement('dialog');panel.className='dm-teacher-notice';panel.setAttribute('aria-labelledby','tpNoticeTitle');
    panel.innerHTML=`<style>
    dialog.dm-teacher-notice{position:fixed;inset:0;margin:auto;padding:24px;box-sizing:border-box;width:min(91vw,390px);max-height:89dvh;overflow:auto;border:none;border-radius:30px;background:white;color:#17254a;text-align:center;font:700 16px/1.45 Nunito,system-ui;box-shadow:0 20px 60px #14113436}
    .dm-teacher-notice::backdrop{background:#11163299;backdrop-filter:blur(5px)}
    .dm-teacher-notice button{cursor:pointer;border:0;background:transparent;color:#586483;font:900 16px Nunito,system-ui;padding:12px}
    .dm-teacher-notice .dismiss{position:absolute;right:6px;top:6px;font-size:24px}
    .dm-teacher-notice .art{margin:auto;width:60%;position:relative;background:radial-gradient(#e7e0ff,transparent 72%)}
    .dm-teacher-notice img{width:100%;height:min(174px,25dvh);object-fit:contain}
    .dm-teacher-notice .art span{position:absolute;right:0;bottom:5%;font-size:48px}
    .dm-teacher-notice h2{margin:6px 0;font:1000 26px Nunito,system-ui;color:#152346}
    .dm-teacher-notice p{color:#52617e;margin:8px 0 22px}
    .dm-teacher-notice .accept{display:block;width:100%;background:linear-gradient(#ff6170,#ee2949);border-radius:30px;color:white;padding:16px 5px;box-shadow:0 6px 15px #ef365335}
    .dm-teacher-notice .later{margin-top:6px}</style>
    <button class="dismiss" aria-label="Kapat">×</button><div class="art" aria-hidden="true"><img src="holiday-splashes/papi-panel.svg" alt=""><span>🔔</span></div><h2 id="tpNoticeTitle">Bildirimleri aç</h2><p></p><button class="accept"></button><button class="later">Şimdi değil</button>`;
    panel.querySelector('.dismiss').onclick=panel.querySelector('.later').onclick=close;
    panel.oncancel=e=>{e.preventDefault();close()};
    document.body.append(panel);panel.showModal();shown=true;
    try{localStorage.setItem(key,String(Date.now()))}catch{}
   }
   paint(receive);
  }catch{close()}finally{checking=false}
 }
 const schedule=()=>setTimeout(offer,650);
 document.addEventListener('dm:teacher-home-visible',schedule);
 document.addEventListener('dm:logout',close);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 new MutationObserver(()=>{if(panel&&!document.body.classList.contains('tp-home-active'))close()}).observe(document.body,{attributes:true,attributeFilter:['class']});
 schedule();
})();
