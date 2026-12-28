/* Diji Medu — Mobil GPU Performans Profili & Oyun Arka Plan Izolasyonu.
   Hicbir ozelligi kaldirmaz; Android / mobil cihazlarda DPR siniri, backdrop-filter
   kapatma ve oyun acikken arka plan animasyonlarini duraklatma saglar. */
(() => {
  'use strict';
  if (window.dmPerf) return;

  // Keep the score visible through the last burst of taps on a classroom board.
  window.dmGuardClassroomResult = function (root) {
    const shield = document.createElement('div');
    shield.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:auto;touch-action:none;user-select:none';
    const notice = document.createElement('span');
    notice.setAttribute('role', 'status');
    notice.textContent = 'Sonuçları inceleyin · Düğmeler birazdan açılacak';
    notice.style.cssText = 'position:absolute;top:8px;left:50%;transform:translateX(-50%);padding:6px 12px;border-radius:16px;background:#172337;color:white;text-align:center;font:600 14px/1.3 system-ui';
    shield.append(notice);
    root.append(shield);

    const earliest = performance.now() + 3000;
    const contacts = new Set();
    let timer;
    function scheduleRelease() {
      clearTimeout(timer);
      if (!contacts.size) timer = setTimeout(() => {
        shield.remove();
        root.removeEventListener('click', block, true);
      }, Math.max(650, earliest - performance.now()));
    }
    function block(event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      scheduleRelease();
    }
    // A finger lifted after the timer would otherwise activate the button under it.
    shield.addEventListener('pointerdown', event => {
      contacts.add(event.pointerId);
      shield.setPointerCapture(event.pointerId);
      block(event);
    });
    function release(event) {
      contacts.delete(event.pointerId);
      block(event);
    }
    shield.addEventListener('pointerup', release);
    shield.addEventListener('pointercancel', release);
    shield.addEventListener('lostpointercapture', release);
    root.addEventListener('click', block, true);
    scheduleRelease();
  };

  const docEl = document.documentElement;
  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isCoarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const isMobile = isAndroid || isIOS || isCoarse;
  // Windows/Linux touch monitors are desktop browsers. Desktop-mode iPads are not.
  const appleTablet = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const isMobileBrowser = isAndroid || isIOS || appleTablet ||
    /Mobile|Tablet|Silk/i.test(ua) || navigator.userAgentData?.mobile === true ||
    navigator.userAgentData?.platform === 'Android';
  const cores = typeof navigator !== 'undefined' ? Number(navigator.hardwareConcurrency || 0) : 0;
  const mem = typeof navigator !== 'undefined' ? Number(navigator.deviceMemory || 0) : 0;
  const isLowEnd = isAndroid && ((cores > 0 && cores <= 6) || (mem > 0 && mem <= 4) || (!cores && !mem));

  let disabledByUser = false;
  try { disabledByUser = localStorage.getItem('dm_perf_mode') === 'off'; } catch {}
  const desktopBrowser = !isMobileBrowser && /Windows|Linux|Macintosh|CrOS/i.test(ua);
  const browserMode = !disabledByUser && desktopBrowser;
  const lightRendering = browserMode || (isAndroid && !disabledByUser);
  if (browserMode) docEl.classList.add('dm-browser-game-perf');

  if (desktopBrowser) {
    const classroomFrame = document.currentScript?.hasAttribute('data-classroom-game');
    const classroomRoots = '#halatCekmeOverlay,#dmCastleWarsOverlay,.dm-sr-overlay,#kelimeGolu,#wordWheel,#papiCards';
    const inClassroomGame = event => classroomFrame ||
      (window.dmTeacherPortalMode && event.target?.closest?.(classroomRoots));

    document.addEventListener('contextmenu', event => {
      if (inClassroomGame(event)) event.preventDefault();
    }, true);
    document.addEventListener('pointerdown', event => {
      if (event.button !== 2 || !inClassroomGame(event)) return;
      // Some interactive displays deliver the long press as a right mouse press.
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  if (!disabledByUser && isMobile) {
    docEl.classList.add('dm-mobile-perf');
    if (isLowEnd) docEl.classList.add('dm-low-end');
  }

  function maxDpr(desktopCap) {
    const cap = Number(desktopCap) > 0 ? Number(desktopCap) : 2;
    const raw = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    if (disabledByUser) return Math.min(raw, cap);
    if (isLowEnd) return Math.min(raw, 1);
    if (isMobile) return Math.min(raw, Math.min(cap, 1.25));
    return Math.min(raw, cap);
  }

  function gameDpr(width, height, currentRatio) {
    if (!browserMode) return currentRatio;
    // Bound the drawing buffer without scaling the HTML controls or text.
    return Math.min(currentRatio, 1, 1280 / Math.max(1, width), 720 / Math.max(1, height));
  }

  // Dinamik olarak body'ye eklenen tum oyun overlay'lerinin ID listesi.
  const DYNAMIC_GAME_IDS = [
    'dmDortnalaOverlay',
    'dmDalgaSorfuOverlay',
    'dmSapanFirtinasiOverlay',
    'halatCekmeOverlay',
    'dmWordGoal3D',
    'dmKaleSavaslari3D',
    'dmPapiFarmFrame',
    'premiumSkillGame',
    'pwmRoot',
    'kelimeGolu',
    'rallyGame',
    'dmMeteorRoot',
    'dmWordWheelRoot',
    'dmPapiCardsRoot',
    'papizzleRoot',
    'pcfRoot'
  ];

  // index.html icinde hazir bekleyen klasik oyun overlay'leri.
  const STATIC_GAME_IDS = [
    'jpOyunOverlay',
    'yagmurOyunOverlay',
    'kelimebulOyunOverlay',
    'esOyunOverlay',
    'trenOyunOverlay',
    'harfBahcesiOverlay',
    'kyOyunOverlay',
    'boslukOyunOverlay',
    'hafizaOyunOverlay',
    'asmacaOyunOverlay',
    'yoModal'
  ];
  const browserGameIds = [...DYNAMIC_GAME_IDS, ...STATIC_GAME_IDS, 'dmCastleWarsOverlay', 'dmHazineAviOverlay', 'wordWheel', 'papiCards'];
  const observedGames = new WeakSet();
  let gameObserver;

  function isElOpen(el) {
    if (!el || !el.isConnected || el.hidden) return false;
    const st = el.style;
    if (st && st.display === 'none') return false;
    if (el.id === 'yoModal') return el.classList.contains('acik');
    if (STATIC_GAME_IDS.includes(el.id)) {
      if (st && (st.display === 'flex' || st.display === 'block' || st.display === 'grid')) return true;
      return el.classList.contains('acik') || el.classList.contains('active') || el.classList.contains('fg-fs-active');
    }
    return true;
  }

  let gamePlaying = false;
  let rafId = 0;

  function detectGamePlaying() {
    if (!document.body) return false;
    if (document.body.classList.contains('fg-game-locked') || document.body.classList.contains('dm-game-fs-active')) {
      return true;
    }
    for (let i = 0; i < DYNAMIC_GAME_IDS.length; i++) {
      const el = document.getElementById(DYNAMIC_GAME_IDS[i]);
      if (isElOpen(el)) return true;
    }
    for (let i = 0; i < STATIC_GAME_IDS.length; i++) {
      const el = document.getElementById(STATIC_GAME_IDS[i]);
      if (isElOpen(el)) return true;
    }
    // Eklenen herhangi bir game-modal-overlay veya iframe oyun kapsayicisi.
    const kids = document.body.children;
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i];
      if (!k || k.hidden || (k.style && k.style.display === 'none')) continue;
      if (k.classList && (k.classList.contains('game-modal-overlay') || k.classList.contains('fg-fs-active'))) {
        if (!STATIC_GAME_IDS.includes(k.id)) return true;
      }
    }
    return false;
  }

  function detectBrowserGame() {
    const classes = document.body.classList;
    if (['dm-sr-active', 'dm-game-viewport', 'fg-game-locked', 'dm-game-fs-active'].some(name => classes.contains(name))) return true;
    return browserGameIds.some(id => {
      const el = document.getElementById(id);
      if (!isElOpen(el) || el.closest('[hidden],[inert],[aria-hidden="true"],[data-dm-nav-suspended]')) return false;
      const style = getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
    });
  }

  function syncGameState() {
    rafId = 0;
    if (gameObserver) {
      for (const id of browserGameIds) {
        const el = document.getElementById(id);
        if (!el || observedGames.has(el)) continue;
        observedGames.add(el);
        gameObserver.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
      }
    }
    const next = browserMode ? detectBrowserGame() :
      detectGamePlaying() || (lightRendering && detectBrowserGame());
    if (next === gamePlaying) return;
    gamePlaying = next;
    docEl.classList.toggle('dm-game-playing', next);
    try {
      document.dispatchEvent(new CustomEvent('dm:game-playing', { detail: { playing: next } }));
    } catch {}
  }

  function scheduleSync() {
    if (!rafId) rafId = requestAnimationFrame(syncGameState);
  }

  function attachWatchers() {
    if (!document.body || typeof MutationObserver !== 'function') return;
    // Yalnizca body'nin dogrudan cocuklari (subtree:false!) ve class degisimleri izlenir -> sifir reflow maliyeti.
    new MutationObserver(scheduleSync).observe(document.body, { childList: true });
    new MutationObserver(scheduleSync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (lightRendering) {
      gameObserver = new MutationObserver(scheduleSync);
    } else {
      for (const id of STATIC_GAME_IDS) {
        const el = document.getElementById(id);
        if (el) new MutationObserver(scheduleSync).observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
      }
    }
    syncGameState();
  }

  if (document.currentScript?.hasAttribute('data-render-profile-only')) {
    if (browserMode) docEl.classList.add('dm-browser-3d-perf', 'dm-game-playing');
  } else {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attachWatchers, { once: true });
    else attachWatchers();
  }

  window.dmPerf = {
    isAndroid,
    isIOS,
    isMobile,
    isLowEnd,
    browserMode,
    lightRendering,
    maxDpr,
    gameDpr,
    isGamePlaying: () => gamePlaying,
    pausePortalUpdates: () => (lightRendering && gamePlaying) || docEl.classList.contains("dm-board-presenting"),
    syncGameState: scheduleSync
  };
})();
