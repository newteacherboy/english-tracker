/* Cihaz başına bir izin paneli ve Parkurdan elle erişim. */
(function () {
  'use strict';
  var C = window.Capacitor, service = null, kind = '', permission = '', busy = false, checking = false, queued = false;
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
  var platform = C.getPlatform(), help = false, sheet = null, seen = false, offerTimer = 0;
  var offerKey = 'dm_notification_sheet_seen_v1';
  try { seen = localStorage.getItem(offerKey) === '1'; } catch (_) {}
  function eligible() {
    try {
      return !!localStorage.getItem('ing_token') && typeof aktifOgrenciAdi !== 'undefined' &&
        !!aktifOgrenciAdi && !['teacher','dijimedu_demo'].includes(String(aktifOgrenciAdi).toLowerCase()) &&
        !window.dmGuestMode && !window.dmTeacherPortalMode && !window.dmAndroidIsTeacher?.();
    } catch (_) { return false; }
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.close();
    sheet.remove();
    sheet = null;
  }
  function offer() {
    if (seen || !permission || permission === 'granted' || !eligible() || document.hidden ||
      document.getElementById('dmBootSplash') || window.dmPapiNotices?.quietAnnouncements?.()) return;
    if (document.body.classList.contains('dm-play-session') || window.dmAndroidAds?.busy || [...document.querySelectorAll('dialog[open],[role="dialog"],.dm-session-surface,#genelSonucOverlay.acik,#dmRemindHost')]
      .some(function (el) { return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; })) {
      planOffer();
      return;
    }
    var dialog = document.createElement('dialog');
    dialog.className = 'dm-notification-sheet';
    dialog.setAttribute('aria-labelledby', 'dmNotificationSheetTitle');
    dialog.innerHTML = '<img src="holiday-splashes/papi-panel.svg" alt="" width="72" height="72">' +
      '<h2 id="dmNotificationSheetTitle">Bildirimlere izin ver</h2>' +
      '<p>'+ (kind === 'PushNotifications' ? 'Düello davetlerini ve yeni takipçilerini telefonunda gör.' :
        'Papi günlük çalışma serin için sana hatırlatma göndersin.') + '</p>' +
      '<p class="dm-notification-sheet-help" role="status" hidden></p>' +
      '<button type="button" class="dm-npc-allow" autofocus>İzin ver</button>' +
      '<button type="button" class="dm-npc-later">Şimdi değil</button>';
    dialog.querySelector('.dm-npc-allow').onclick = allow;
    dialog.querySelector('.dm-npc-later').onclick = closeSheet;
    dialog.addEventListener('cancel', function (event) { event.preventDefault(); closeSheet(); });
    document.body.append(dialog);
    try { dialog.showModal(); } catch (_) { dialog.remove(); return; }
    sheet = dialog;
    seen = true;
    try { localStorage.setItem(offerKey, '1'); } catch (_) {}
  }
  function planOffer() {
    if (seen || offerTimer || !permission || permission === 'granted' || !eligible()) return;
    offerTimer = setTimeout(function () { offerTimer = 0; offer(); }, 1400);
  }
  function paintSheet() {
    if (!sheet) return;
    if (permission === 'granted') { closeSheet(); return; }
    var button = sheet.querySelector('.dm-npc-allow'), note = sheet.querySelector('.dm-notification-sheet-help');
    button.disabled = busy || (help && permission === 'denied');
    button.textContent = busy ? 'Bekle…' : 'İzin ver';
    note.hidden = !help;
    if (help) note.textContent = helpText();
  }
  function state(p) { return String(p && (kind === 'PushNotifications' ? p.receive : p.display) || ''); }
  function helpText() {
    return platform === 'ios'
      ? 'iPhone Ayarlar → Bildirimler → Diji-Medu → Bildirimlere İzin Ver seçeneğini aç.'
      : 'Telefon Ayarları → Uygulamalar → Diji-Medu → Bildirimler bölümünden bildirimlere izin ver.';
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
    try { permission = state(await service.checkPermissions()); }
    catch (_) { /* Geçici köprü hatası mevcut kartı veya izin durumunu değiştirmez. */ }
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
    document.addEventListener('dm:logout', closeSheet);
    window.addEventListener('focus', function () { void refresh(); });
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
