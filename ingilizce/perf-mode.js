/* Diji Medu — Mobil GPU Performans Profili & Oyun Arka Plan Izolasyonu.
   Hicbir ozelligi kaldirmaz; Android / mobil cihazlarda DPR siniri, backdrop-filter
   kapatma ve oyun acikken arka plan animasyonlarini duraklatma saglar. */
(() => {
  'use strict';
  if (window.dmPerf) return;

  const docEl = document.documentElement;
  const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isCoarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const isMobile = isAndroid || isIOS || isCoarse;
  const cores = typeof navigator !== 'undefined' ? Number(navigator.hardwareConcurrency || 0) : 0;
  const mem = typeof navigator !== 'undefined' ? Number(navigator.deviceMemory || 0) : 0;
  const isLowEnd = isAndroid && ((cores > 0 && cores <= 6) || (mem > 0 && mem <= 4) || (!cores && !mem));

  let disabledByUser = false;
  try { disabledByUser = localStorage.getItem('dm_perf_mode') === 'off'; } catch {}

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

  function syncGameState() {
    rafId = 0;
    const next = detectGamePlaying();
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
    for (let i = 0; i < STATIC_GAME_IDS.length; i++) {
      const el = document.getElementById(STATIC_GAME_IDS[i]);
      if (el) {
        new MutationObserver(scheduleSync).observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
      }
    }
    syncGameState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachWatchers, { once: true });
  } else {
    attachWatchers();
  }

  window.dmPerf = {
    isAndroid,
    isIOS,
    isMobile,
    isLowEnd,
    maxDpr,
    isGamePlaying: () => gamePlaying,
    syncGameState: scheduleSync
  };
})();
