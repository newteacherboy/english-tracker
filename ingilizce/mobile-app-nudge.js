/* Diji Medu · Mobil Web Tarayıcı → Uygulama İndirme Duyurusu (Tasarım 2: Şampiyonlar Ligi Koyu Vitrin)
   - Yalnızca iOS / Android mobil tarayıcılarda çalışır (native uygulama, PWA, PC ve akıllı tahtada ASLA çıkmaz).
   - Otomatik cihaz algılama: iOS -> App Store, Android -> Google Play.
   - Hesap/cihaz başına haftada en fazla 1 kez (7 gün bekleme) ve yalnızca oyun/sınav/başka modal açık değilken çıkar. */
(() => {
  'use strict';

  const APP_STORE_URL = 'https://apps.apple.com/tr/app/diji-medu-i-ngilizce-%C3%B6%C4%9Fren/id6828143078';
  const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.dijimedu.ingilizce';
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const STORAGE_PREFIX = 'dm_mobile_app_nudge_v1';
  const INITIAL_DELAY_MS = 9000;
  const RETRY_MS = 4000;
  const MAX_WAIT_MS = 10 * 60 * 1000;

  function detectMobileOS(ua, platform, maxTouchPoints) {
    const u = String(ua || '');
    if (/iPhone|iPad|iPod/i.test(u) || (platform === 'MacIntel' && Number(maxTouchPoints || 0) > 1)) {
      return 'ios';
    }
    if (/Android/i.test(u)) return 'android';
    return null;
  }

  function isNativeOrStandalone(win) {
    const w = win || window;
    try {
      if (w.dmNativeRuntime || w.dmShellBuild || w.dmAndroidUygulama || w.dmSmartboardMode) return true;
      const cap = w.Capacitor;
      if (cap && (typeof cap.isNativePlatform === 'function' ? cap.isNativePlatform() : !!cap.isNative)) return true;
      if (w.webkit?.messageHandlers?.bridge) return true;
      if (w.matchMedia?.('(display-mode: standalone)')?.matches || w.navigator?.standalone === true) return true;
    } catch {}
    return false;
  }

  function realStorage() {
    try {
      return window.dmTeacherDevice?.storage || window.localStorage;
    } catch {
      return null;
    }
  }

  function currentAccountKey() {
    const store = realStorage();
    try {
      const user = (store?.getItem('ing_aktifOgrenci') || '').trim().toLowerCase();
      if (user) return `${STORAGE_PREFIX}:${user}`;
    } catch {}
    return `${STORAGE_PREFIX}:device`;
  }

  function hasActiveAccount() {
    const store = realStorage();
    try {
      if (window.dmTeacherPortalMode && !window.dmSmartboardMode) return true;
      return store?.getItem('ing_oturumAcik') === 'true' && !!store?.getItem('ing_token');
    } catch {
      return false;
    }
  }

  function isWithinCooldown(now = Date.now()) {
    const store = realStorage();
    if (!store) return true;
    for (const key of [currentAccountKey(), `${STORAGE_PREFIX}:device`]) {
      try {
        const last = Number(store.getItem(key) || 0);
        if (last > 0 && now - last < WEEK_MS) return true;
      } catch {}
    }
    return false;
  }

  function markShown(now = Date.now()) {
    const store = realStorage();
    if (!store) return;
    const val = String(now);
    try { store.setItem(currentAccountKey(), val); } catch {}
    try { store.setItem(`${STORAGE_PREFIX}:device`, val); } catch {}
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    return el.getClientRects().length > 0;
  }

  function isBusyOrPlaying() {
    if (document.visibilityState !== 'visible') return true;
    if (window.OC?.aktif) return true;
    if (window.dmFirstDiscovery?.activityOpen?.()) return true;
    const selectors = [
      '#dmAppInstallNudge',
      '#genelSonucOverlay.acik',
      '#dmResultOverlay',
      '.bz-oyun',
      '.kp-oyun',
      '.bs-perde',
      '.hb-overlay',
      '.gs-perde',
      '#duyuruOverlay',
      '.tp-shade',
      '#dmDiscovery',
      '#dmTeacherPreview',
      '.dm-announcement-overlay',
      '.deg-overlay',
      'dialog[open]',
      '[role="dialog"][aria-modal="true"]',
    ];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (isVisible(el)) return true;
      }
    }
    return false;
  }

  function ensureStyles() {
    if (document.getElementById('dmAppInstallNudgeStyle')) return;
    const style = document.createElement('style');
    style.id = 'dmAppInstallNudgeStyle';
    style.textContent = String.raw`
#dmAppInstallNudge,
#dmAppInstallNudge * {
  box-sizing: border-box !important;
}
#dmAppInstallNudge {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483000 !important;
  background: rgba(11, 31, 41, 0.68) !important;
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left)) !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  overscroll-behavior: contain;
  font-family: 'Nunito', 'Segoe UI', system-ui, -apple-system, sans-serif !important;
  animation: dmNudgeFadeIn .22s ease-out;
}
@keyframes dmNudgeFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
#dmAppInstallNudge .dmn-card {
  position: relative !important;
  width: min(100%, 376px) !important;
  max-width: 100% !important;
  max-height: calc(100dvh - 28px) !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  margin: auto !important;
  border-radius: 28px !important;
  background: linear-gradient(155deg, #0b2430 0%, #0b5d69 62%, #0f8b7d 100%) !important;
  color: #ffffff !important;
  padding: 24px 18px 18px !important;
  text-align: center !important;
  border: 2px solid rgba(126, 244, 226, 0.34) !important;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.44) !important;
}
#dmAppInstallNudge .dmn-close {
  all: unset;
  position: absolute !important;
  top: 12px !important;
  right: 12px !important;
  width: 36px !important;
  height: 36px !important;
  border-radius: 50% !important;
  background: rgba(255, 255, 255, 0.16) !important;
  color: #ffffff !important;
  display: grid !important;
  place-items: center !important;
  font-size: 20px !important;
  font-weight: 900 !important;
  line-height: 1 !important;
  cursor: pointer !important;
}
#dmAppInstallNudge .dmn-pill {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  background: rgba(255, 209, 102, 0.18) !important;
  border: 1.5px solid #ffd166 !important;
  color: #ffd166 !important;
  padding: 5px 12px !important;
  border-radius: 999px !important;
  font-size: 11.5px !important;
  font-weight: 900 !important;
  margin: 0 28px 10px !important;
}
#dmAppInstallNudge .dmn-papi {
  width: 98px !important;
  height: 98px !important;
  max-width: 100% !important;
  object-fit: contain !important;
  display: block !important;
  margin: 0 auto 8px !important;
  filter: drop-shadow(0 10px 16px rgba(0, 0, 0, 0.3));
}
#dmAppInstallNudge .dmn-title {
  margin: 0 0 8px !important;
  font-size: clamp(20px, 5.5vw, 23px) !important;
  font-weight: 900 !important;
  line-height: 1.2 !important;
  color: #ffffff !important;
}
#dmAppInstallNudge .dmn-title em {
  font-style: normal !important;
  color: #7ef4e2 !important;
}
#dmAppInstallNudge .dmn-desc {
  margin: 0 0 15px !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  color: #d6f4f8 !important;
  line-height: 1.48 !important;
}
#dmAppInstallNudge .dmn-chips {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 7px !important;
  margin: 0 0 16px !important;
  width: 100% !important;
}
#dmAppInstallNudge .dmn-chip {
  background: rgba(255, 255, 255, 0.12) !important;
  border: 1.5px solid rgba(255, 255, 255, 0.22) !important;
  border-radius: 14px !important;
  padding: 9px 4px !important;
  min-width: 0 !important;
}
#dmAppInstallNudge .dmn-chip strong {
  display: block !important;
  font-size: 15.5px !important;
  font-weight: 900 !important;
  color: #ffffff !important;
  line-height: 1.15 !important;
}
#dmAppInstallNudge .dmn-chip span {
  display: block !important;
  margin-top: 3px !important;
  font-size: 11px !important;
  font-weight: 800 !important;
  color: #e5fbff !important;
  overflow-wrap: break-word !important;
}
#dmAppInstallNudge .dmn-cta {
  all: unset;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  width: 100% !important;
  min-height: 52px !important;
  padding: 12px 16px !important;
  border-radius: 16px !important;
  background: linear-gradient(180deg, #f54c61, #ca2441) !important;
  color: #ffffff !important;
  font: 900 15.5px/1.2 'Nunito', system-ui, sans-serif !important;
  text-align: center !important;
  text-decoration: none !important;
  cursor: pointer !important;
  box-shadow: 0 5px 0 #991830, 0 10px 22px rgba(202, 36, 65, 0.34) !important;
}
#dmAppInstallNudge .dmn-dismiss {
  all: unset;
  display: inline-block !important;
  margin-top: 13px !important;
  padding: 6px 10px !important;
  color: #c5edf3 !important;
  font: 800 13px/1.3 'Nunito', system-ui, sans-serif !important;
  cursor: pointer !important;
  text-align: center !important;
}
@media (max-width: 360px), (max-height: 620px) {
  #dmAppInstallNudge .dmn-card { padding: 18px 14px 14px !important; border-radius: 22px !important; }
  #dmAppInstallNudge .dmn-papi { width: 76px !important; height: 76px !important; }
  #dmAppInstallNudge .dmn-chips { gap: 5px !important; }
  #dmAppInstallNudge .dmn-chip { padding: 7px 3px !important; }
}
`;
    document.head.append(style);
  }

  function showNudge(os) {
    if (document.getElementById('dmAppInstallNudge')) return;
    ensureStyles();
    markShown();

    const isIOS = os === 'ios';
    const storeUrl = isIOS ? APP_STORE_URL : PLAY_STORE_URL;
    const ctaText = isIOS ? ' App Store’dan Ücretsiz İndir' : '▶ Google Play’den Ücretsiz İndir';

    const wrap = document.createElement('div');
    wrap.id = 'dmAppInstallNudge';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'dmAppInstallNudgeTitle');
    wrap.innerHTML = `
      <article class="dmn-card">
        <button type="button" class="dmn-close" aria-label="Kapat">×</button>
        <span class="dmn-pill">✨ ÜCRETSİZ MOBİL UYGULAMA</span>
        <img class="dmn-papi" src="discovery-assets/papi-kutlama.webp" alt="Papi" width="98" height="98">
        <h2 id="dmAppInstallNudgeTitle" class="dmn-title">Uygulamayı İndir, <em>Tam Hızda</em> Oyna!</h2>
        <p class="dmn-desc">Diji Medu uygulamasını telefonuna indir; kesintisiz 3D oyunlar, sesli telaffuz ve haftalık lig her an cebinde olsun.</p>
        <div class="dmn-chips">
          <div class="dmn-chip"><strong>🚀 2x</strong><span>Daha Hızlı</span></div>
          <div class="dmn-chip"><strong>🏆 Lig</strong><span>Anlık Bildirim</span></div>
          <div class="dmn-chip"><strong>🎮 3D</strong><span>Tam Ekran</span></div>
        </div>
        <a class="dmn-cta" href="${storeUrl}" target="_blank" rel="noopener">${ctaText}</a>
        <button type="button" class="dmn-dismiss">Tarayıcıda devam et</button>
      </article>
    `;

    const close = () => {
      wrap.remove();
      document.removeEventListener('keydown', onKey);
    };
    const onKey = e => { if (e.key === 'Escape') close(); };

    wrap.querySelector('.dmn-close').onclick = close;
    wrap.querySelector('.dmn-dismiss').onclick = close;
    wrap.querySelector('.dmn-cta').onclick = () => { setTimeout(close, 300); };
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey);
    document.body.append(wrap);
  }

  function start() {
    if (isNativeOrStandalone(window)) return;
    const os = detectMobileOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
    if (!os) return;

    const startedAt = Date.now();
    const attempt = () => {
      if (Date.now() - startedAt > MAX_WAIT_MS) return;
      if (isNativeOrStandalone(window)) return;
      if (!hasActiveAccount() || isWithinCooldown()) return;
      if (isBusyOrPlaying()) {
        setTimeout(attempt, RETRY_MS);
        return;
      }
      showNudge(os);
    };

    setTimeout(attempt, INITIAL_DELAY_MS);
    document.addEventListener('dm:login', () => setTimeout(attempt, 5000));
  }

  // Expose helper for automated testing & manual preview (?appDuyuruTest=1)
  window.dmMobileAppNudge = {
    detectMobileOS,
    isNativeOrStandalone,
    WEEK_MS,
    APP_STORE_URL,
    PLAY_STORE_URL,
    preview(forceOs) {
      const os = forceOs || detectMobileOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints) || 'ios';
      showNudge(os);
    },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { detectMobileOS, isNativeOrStandalone, WEEK_MS, APP_STORE_URL, PLAY_STORE_URL };
  }

  if (typeof document !== 'undefined') {
    const init = () => {
      const params = new URLSearchParams(location.search);
      if (params.get('appDuyuruTest') === '1') {
        window.dmMobileAppNudge.preview(params.get('os') || undefined);
        return;
      }
      start();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }
})();
