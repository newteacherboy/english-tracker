(() => {
  'use strict';

  const DEFAULT_API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api';
  const API_URL = window.DM_SMARTBOARD_API || DEFAULT_API;
  const POLL_MS = 2500;
  const TICK_MS = 500;

  const $ = id => document.getElementById(id);
  const qrFrame = $('sbQrFrame');
  const statusPill = $('sbStatusPill');
  const statusText = $('sbStatusText');
  const timerValue = $('sbTimerValue');
  const timerFill = $('sbTimerFill');
  const manualCodeEl = $('sbManualCode');
  const manualUrlEl = $('sbManualUrl');
  const refreshBtn = $('sbRefreshBtn');
  const fullscreenBtn = $('sbFullscreenBtn');
  const noticeBox = $('sbNotice');
  const noticeText = $('sbNoticeText');
  const noticeClose = $('sbNoticeClose');
  const approvedOverlay = $('sbApprovedOverlay');
  const approvedSub = $('sbApprovedSub');

  let current = null; // { pairingId, boardSecret, expiresAtMs, ttlMs }
  let pollTimer = null;
  let tickTimer = null;
  let creating = false;
  let polling = false;
  let claimed = false;
  let consecutiveErrors = 0;

  function detectBoardLabel() {
    const ua = navigator.userAgent || '';
    let browser = 'Tarayıcı';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua)) browser = 'Safari';
    const w = window.screen?.width || 0;
    const h = window.screen?.height || 0;
    const res = w && h ? ` · ${w}×${h}` : '';
    return `Akıllı Tahta (${browser}${res})`.slice(0, 64);
  }

  function setStatus(text, tone = 'ok') {
    statusText.textContent = text;
    statusPill.classList.remove('is-warn', 'is-error', 'is-success');
    if (tone === 'warn') statusPill.classList.add('is-warn');
    if (tone === 'error') statusPill.classList.add('is-error');
    if (tone === 'success') statusPill.classList.add('is-success');
  }

  function showNotice(msg) {
    if (!msg) {
      noticeBox.hidden = true;
      return;
    }
    noticeText.textContent = msg;
    noticeBox.hidden = false;
  }

  function formatClock(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function api(islem, payload = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
        body: JSON.stringify({ islem, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        const err = new Error(data.mesaj || 'Sunucu isteği tamamlanamadı.');
        err.status = res.status;
        err.code = data.code;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  function stopLoops() {
    if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  async function createPairing(reason = '') {
    if (creating || claimed) return;
    creating = true;
    stopLoops();
    refreshBtn.disabled = true;
    setStatus(reason || 'Yeni QR kod hazırlanıyor…', 'warn');

    try {
      const data = await api('smartboardCreate', { boardLabel: detectBoardLabel() });
      consecutiveErrors = 0;
      const ttlMs = (Number(data.ttlSeconds) || 120) * 1000;
      const expiresAtMs = Date.parse(data.expiresAt) || (Date.now() + ttlMs);
      current = {
        pairingId: data.pairingId,
        boardSecret: data.boardSecret,
        expiresAtMs,
        ttlMs,
      };

      // If running on a preview/localhost origin, keep QR URL pointed to the same origin for easy testing,
      // while production always uses https://app.dijimedu.com/ingilizce/tahta/?p=...
      let qrTarget = data.qrUrl;
      let manualDisplay = 'app.dijimedu.com/ingilizce/tahta';
      if (location.hostname !== 'app.dijimedu.com' && location.protocol.startsWith('http')) {
        const base = new URL('../ingilizce/tahta/', location.href);
        base.searchParams.set('p', data.pairToken);
        qrTarget = base.href;
        manualDisplay = base.host + base.pathname.replace(/\/$/, '');
      }

      qrFrame.innerHTML = window.DMQrSvg.toSvg(qrTarget, { margin: 4, fg: '#102a36', bg: '#ffffff' });
      manualCodeEl.textContent = data.formattedCode || data.manualCode || '--- ---';
      manualUrlEl.textContent = manualDisplay;
      setStatus('Bağlı · Telefon onayı bekleniyor', 'ok');
      startLoops();
    } catch (err) {
      consecutiveErrors++;
      const offline = !navigator.onLine;
      setStatus(offline ? 'İnternet bağlantısı kesildi' : 'Bağlantı kurulamadı · Yeniden deneniyor…', 'error');
      qrFrame.innerHTML = `<div class="sb-qr-loading">${offline ? 'İnternet bağlantısı bekleniyor…' : 'QR kod alınamadı. Tekrar deneniyor…'}</div>`;
      manualCodeEl.textContent = '--- ---';
      const retryMs = Math.min(15000, 3000 * consecutiveErrors);
      pollTimer = setTimeout(() => { creating = false; void createPairing('Yeniden bağlanıyor…'); }, retryMs);
      return;
    } finally {
      creating = false;
      refreshBtn.disabled = false;
    }
  }

  function startLoops() {
    stopLoops();
    const updateClock = () => {
      if (!current || claimed) return;
      const left = current.expiresAtMs - Date.now();
      timerValue.textContent = formatClock(left);
      const pct = Math.max(0, Math.min(100, (left / current.ttlMs) * 100));
      timerFill.style.width = pct + '%';
      if (left <= 0) {
        void createPairing('Kodun süresi doldu · Yeni kod oluşturuluyor…');
      }
    };
    updateClock();
    tickTimer = setInterval(updateClock, TICK_MS);
    schedulePoll();
  }

  function schedulePoll() {
    if (claimed || !current) return;
    if (pollTimer) clearTimeout(pollTimer);
    pollTimer = setTimeout(() => void pollOnce(), POLL_MS);
  }

  async function pollOnce() {
    if (polling || claimed || !current) return;
    if (!navigator.onLine) {
      setStatus('İnternet bağlantısı kesildi · Bekleniyor…', 'error');
      schedulePoll();
      return;
    }
    polling = true;
    try {
      const res = await api('smartboardPoll', {
        pairingId: current.pairingId,
        boardSecret: current.boardSecret,
      });
      consecutiveErrors = 0;

      if (res.status === 'pending') {
        setStatus('Bağlı · Telefon onayı bekleniyor', 'ok');
        schedulePoll();
        return;
      }

      if (res.status === 'expired' || res.status === 'revoked' || res.status === 'already_claimed') {
        void createPairing('Kod yenileniyor…');
        return;
      }

      if (res.status === 'claimed' && res.teacherToken && res.participant?.token) {
        claimed = true;
        stopLoops();
        setStatus('Onaylandı · Sınıf Oyunları açılıyor', 'success');
        approvedSub.textContent = `${res.name || 'Öğretmen'} · Sınıf Oyunları açılıyor…`;
        approvedOverlay.hidden = false;

        // Store ONLY in sessionStorage (never localStorage) so shared classroom boards
        // never persist teacher sessions across browser restarts.
        const boardSession = {
          teacherToken: res.teacherToken,
          name: res.name || res.teacherUsername || 'Öğretmen',
          teacherUsername: res.teacherUsername || res.name || 'Öğretmen',
          participant: res.participant,
          playAsSelf: true,
          route: 'games',
          smartboard: true,
          pairingId: res.pairingId,
          boardLabel: res.boardLabel || 'Akıllı Tahta',
          boardExpiresAt: res.boardExpiresAt,
        };
        sessionStorage.setItem('dm_tp_session', JSON.stringify(boardSession));
        sessionStorage.removeItem('dm_tp_pending');

        const target = new URL('../ingilizce/?ogretmen=1&tahta=1', location.href);
        setTimeout(() => location.replace(target.href), 650);
        return;
      }

      schedulePoll();
    } catch (err) {
      consecutiveErrors++;
      if (err.status === 403) {
        void createPairing('Yeni QR kod oluşturuluyor…');
      } else {
        setStatus(
          !navigator.onLine
            ? 'İnternet bağlantısı kesildi · Yeniden bağlanıyor…'
            : 'Bağlantı zayıf · Yeniden deneniyor…',
          'error'
        );
        schedulePoll();
      }
    } finally {
      polling = false;
    }
  }

  // Fullscreen toggle
  function syncFullscreenButton() {
    const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    fullscreenBtn.textContent = active ? '✕ Tam Ekrandan Çık' : '⛶ Tam Ekran';
  }
  fullscreenBtn.addEventListener('click', () => {
    const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (active) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    } else {
      const el = document.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreenButton);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButton);

  refreshBtn.addEventListener('click', () => void createPairing('Yeni QR kod oluşturuluyor…'));
  noticeClose.addEventListener('click', () => showNotice(''));

  window.addEventListener('online', () => {
    if (!claimed) {
      setStatus('Bağlantı geri geldi · Kontrol ediliyor…', 'warn');
      if (!current) void createPairing('Bağlantı geri geldi…');
      else void pollOnce();
    }
  });
  window.addEventListener('offline', () => {
    if (!claimed) setStatus('İnternet bağlantısı kesildi', 'error');
  });

  // Check return status messages (e.g., after clicking "Tahtadan çık" or remote revoke/expiry)
  const params = new URLSearchParams(location.search);
  const durum = params.get('durum');
  if (durum === 'cikis') {
    showNotice('Tahtadan güvenli şekilde çıkış yapıldı. Yeni ders için QR kodu okutabilirsin.');
  } else if (durum === 'oturum-bitti') {
    showNotice('Tahta oturumunun süresi doldu veya telefondan sonlandırıldı. Devam etmek için yeni QR kodu okut.');
  }
  if (durum) {
    params.delete('durum');
    const clean = location.pathname + (params.toString() ? '?' + params.toString() : '');
    history.replaceState(null, '', clean);
  }

  void createPairing();
})();
