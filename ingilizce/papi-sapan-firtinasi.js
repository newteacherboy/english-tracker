/* Papi Sapan Fırtınası — DijiMedu 3D Angry Birds-Style Word Physics Game */
(() => {
  'use strict';
  if (window.dmSapanFirtinasi) return;

  // Launch date: 30 Kasım 2026, akşam 17:00 (Europe/Istanbul, UTC+3)
  const LAUNCH_AT_MS = Date.parse('2026-11-30T17:00:00+03:00');
  const FREE_DAILY_LIMIT = 2;
  const PRO_DAILY_LIMIT = 5;
  const BILLING_API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';

  const FALLBACK_WORDS = [
    { en: 'cat', tr: 'kedi', diff: 1 },
    { en: 'dog', tr: 'köpek', diff: 1 },
    { en: 'red', tr: 'kırmızı', diff: 1 },
    { en: 'book', tr: 'kitap', diff: 1.2 },
    { en: 'apple', tr: 'elma', diff: 1.3 },
    { en: 'water', tr: 'su', diff: 1.4 },
    { en: 'school', tr: 'okul', diff: 1.8 },
    { en: 'garden', tr: 'bahçe', diff: 2.0 },
    { en: 'library', tr: 'kütüphane', diff: 2.8 },
    { en: 'canteen', tr: 'kantin', diff: 2.8 },
    { en: 'notebook', tr: 'defter', diff: 3.0 },
    { en: 'umbrella', tr: 'şemsiye', diff: 3.3 },
    { en: 'backpack', tr: 'sırt çantası', diff: 3.6 },
    { en: 'playground', tr: 'oyun alanı', diff: 4.0 },
    { en: 'waterfall', tr: 'şelale', diff: 4.3 },
    { en: 'compass', tr: 'pusula', diff: 4.5 },
    { en: 'treasure', tr: 'hazine', diff: 4.7 },
    { en: 'adventure', tr: 'macera', diff: 5.2 },
    { en: 'science lab', tr: 'fen laboratuvarı', diff: 5.8 },
    { en: 'experiment', tr: 'deney', diff: 6.2 },
    { en: 'invention', tr: 'icat', diff: 6.6 },
    { en: 'recycling', tr: 'geri dönüşüm', diff: 7.0 },
    { en: 'achievement', tr: 'başarı', diff: 7.5 },
    { en: 'destination', tr: 'varış noktası', diff: 8.0 }
  ];

  const imgPapi = new Image(); imgPapi.src = 'premium-assets/sapan-firtinasi/papi.webp';
  const imgTarget = new Image(); imgTarget.src = 'premium-assets/sapan-firtinasi/target.webp';

  /* ===== ACCOUNT, LAUNCH GATE, QUOTA & MEMBERSHIP ===== */
  const who = () => (typeof aktifOgrenciAdi !== 'undefined' ? String(aktifOgrenciAdi || '').trim() : '');
  const accountKey = () => (who() || 'guest').toLocaleLowerCase('tr-TR');

  function isIrmakAccount() {
    const raw = who().toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').trim();
    return raw === 'irmak' || raw.startsWith('irmak ');
  }

  function isLaunchOpen() {
    return Date.now() >= LAUNCH_AT_MS || isIrmakAccount();
  }

  function launchRemainingParts() {
    const diff = Math.max(0, LAUNCH_AT_MS - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return { diff, d, h, m, s };
  }

  function launchLabel() {
    if (Date.now() >= LAUNCH_AT_MS) return '';
    if (isIrmakAccount()) return 'Erken Erişim · Irmak';
    const { d, h, m } = launchRemainingParts();
    if (d > 0) return `Lansman: 30 Kasım 17:00 (${d}g ${h}s)`;
    if (h > 0) return `Lansman: 30 Kasım 17:00 (${h}s ${m}dk)`;
    return `Lansman: 30 Kasım 17:00 (${Math.max(1, m)}dk)`;
  }

  function istanbulDay() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  let verifiedPlan = { token: '', plan: '', pending: null };
  const sapanToken = () => { try { return sessionStorage.getItem('ing_ogr_token') || localStorage.getItem('ing_token') || ''; } catch { return ''; } };

  function normalizeTier(raw) {
    const t = String(raw || '').trim().toLowerCase();
    if (['premium_pro', 'diji_premium_pro', 'teacher_premium_pro', 'premium', 'premium_plus', 'premium_max', 'diji_premium', 'diji_premium_plus', 'diji_premium_max'].includes(t)) return 'premium_pro';
    if (['pro', 'diji_pro', 'teacher_pro'].includes(t)) return 'pro';
    if (t === 'free') return 'free';
    return '';
  }

  function membershipTier() {
    if (window.dmTeacherPortalMode) return 'premium_pro';
    try {
      const explicit = normalizeTier(
        window.dmAndroidPlan?.plan ||
        window.dmSubscription?.plan ||
        window.dmMembership?.plan ||
        document.documentElement?.dataset?.dmPlan ||
        window.dmProgression?.status?.()?.membership_tier ||
        window.dmMembershipTier
      );
      if (explicit) return explicit;
      const tok = sapanToken();
      if (tok && verifiedPlan.token === tok && verifiedPlan.plan) return verifiedPlan.plan;
      if (window.dmProgression?.earlyAccess?.() === true) return 'premium_pro';
      if (typeof yo !== 'undefined' && yo?.premium === true) return 'premium_pro';
    } catch {}
    return 'free';
  }

  function isPremium() {
    return membershipTier() === 'premium_pro';
  }

  function dailyBaseLimit() {
    return membershipTier() === 'pro' ? PRO_DAILY_LIMIT : FREE_DAILY_LIMIT;
  }

  let lastPlanCheck=0,lastPlanToken='';
  function ensureVerifiedPlan() {
    if (window.dmTeacherPortalMode || window.dmGuestMode) return;
    if (normalizeTier(window.dmAndroidPlan?.plan || window.dmSubscription?.plan || window.dmMembership?.plan || document.documentElement?.dataset?.dmPlan)) return;
    const tok = sapanToken();
    if (tok.length < 16 || verifiedPlan.token === tok || verifiedPlan.pending) return;
    if (typeof fetch !== 'function') return;
    if(lastPlanToken===tok && Date.now()-lastPlanCheck<30000)return;
    lastPlanCheck=Date.now();lastPlanToken=tok;
    const req = fetch(BILLING_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-diji-token': tok },
      body: JSON.stringify({ action: 'status' })
    }).then(r => (r && r.ok ? r.json() : null)).then(d => {
      if (sapanToken() !== tok) return;
      const p = normalizeTier(d?.plan);
      if (p) {
        verifiedPlan = { token: tok, plan: p, pending: null };
        syncButtons();
        window.dmGamesUI?.refresh?.();
      }
    }).catch(() => {}).finally(() => {
      if (verifiedPlan.pending === req) verifiedPlan.pending = null;
    });
    verifiedPlan.pending = req;
  }

  function quotaKey() {
    return 'dm.sapanFirtinasi.q.v1:' + encodeURIComponent(accountKey()) + ':' + istanbulDay();
  }
  function readQuota() {
    try {
      const d = JSON.parse(localStorage.getItem(quotaKey()) || 'null');
      if (d && Number.isFinite(d.used)) {
        const adGrants = Number.isFinite(d.adGrants) ? Math.max(0, d.adGrants) : 0;
        return {
          used: Math.max(0, d.used),
          adGrants,
          redeemedOffers: Array.isArray(d.redeemedOffers) ? d.redeemedOffers.slice(-20) : [],
          pendingOffer: d.pendingOffer?.id && d.pendingOffer.expiresAt > Date.now() ? d.pendingOffer : null
        };
      }
    } catch {}
    return { used: 0, adGrants: 0, redeemedOffers: [], pendingOffer: null };
  }
  function writeQuota(q) {
    try { localStorage.setItem(quotaKey(), JSON.stringify(q)); } catch {}
    window.dmGamesUI?.refresh?.();
  }
  function freeRemaining() {
    const q = readQuota();
    const totalAllowed = dailyBaseLimit() + (q.adGrants || 0);
    return Math.max(0, totalAllowed - q.used);
  }
  function hasFreeQuota() {
    if (!isLaunchOpen()) return true; // Keep visible with Lansman badge until launch
    if (isPremium()) return true;
    return freeRemaining() > 0;
  }

  /* ===== SUPABASE WORD BANK — PROGRESSIVE DIFFICULTY (BASIC -> ADVANCED) ===== */
  let sortedBank = null;
  let sortedBankLen = 0;

  function cefrWeight(val) {
    const s = String(val || '').toUpperCase();
    if (s.includes('A1')) return 2;
    if (s.includes('A2')) return 4;
    if (s.includes('B1')) return 6.2;
    if (s.includes('B2')) return 8;
    if (s.includes('C1') || s.includes('C2')) return 9.5;
    return 0;
  }

  function getProgressiveBank() {
    const raw = Array.isArray(window.masterKelimeHavuzu) ? window.masterKelimeHavuzu : [];
    if (!raw.length) return FALLBACK_WORDS;
    if (sortedBank && sortedBankLen === raw.length) return sortedBank;

    const seen = new Set();
    const list = [];
    for (const item of raw) {
      const en = String(item?.ingilizce || item?.en || item?.english || '').trim();
      const tr = String(item?.turkce || item?.tr || item?.turkish || '').trim();
      if (!en || !tr || en.length > 24 || tr.length > 22) continue;
      const key = en.toLocaleLowerCase('en');
      if (seen.has(key)) continue;
      seen.add(key);

      const grade = Number(item?.sinif || item?.class_no || item?.grade || 0);
      const unit = Number(item?.unite || item?.unit_no || item?.unit || 1);
      const cw = cefrWeight(item?.seviye || item?.cefr || item?.level);
      const baseGrade = grade > 0 ? Math.min(12, grade) : (cw || 5);
      const diff = baseGrade * 1.15 + Math.min(12, Math.max(0, unit)) * 0.08 + en.length * 0.11 + (en.includes(' ') ? 0.65 : 0);
      list.push({ en, tr, diff, grade });
    }
    if (list.length < 6) return FALLBACK_WORDS;
    list.sort((a, b) => a.diff - b.diff);
    sortedBank = list;
    sortedBankLen = raw.length;
    return sortedBank;
  }

  function pickProgressiveWordSet(stageIdx, usedSet) {
    const bank = getProgressiveBank();
    const n = bank.length;
    // Progressive difficulty window: starts at the easiest 12% and climbs smoothly per tower
    const startFrac = Math.min(0.78, stageIdx * 0.11);
    const endFrac = Math.min(1.0, startFrac + 0.22);
    const lo = Math.floor(n * startFrac);
    const hi = Math.max(lo + 8, Math.ceil(n * endFrac));
    let slice = bank.slice(lo, Math.min(n, hi)).filter(w => !usedSet.has(w.en.toLocaleLowerCase('en')));
    if (slice.length < 3) {
      slice = bank.filter(w => !usedSet.has(w.en.toLocaleLowerCase('en')));
    }
    if (slice.length < 3) {
      usedSet.clear();
      slice = bank.slice(lo, Math.min(n, hi));
    }
    const correct = slice[Math.floor(Math.random() * slice.length)];
    usedSet.add(correct.en.toLocaleLowerCase('en'));

    // Pick 2 distinct wrong meanings from nearby difficulty tier
    const nearLo = Math.max(0, lo - 12);
    const nearHi = Math.min(n, hi + 12);
    const distractors = bank.slice(nearLo, nearHi)
      .filter(w => w.en !== correct.en && w.tr.toLocaleLowerCase('tr-TR') !== correct.tr.toLocaleLowerCase('tr-TR'))
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);

    const options = [correct, ...distractors].sort(() => Math.random() - 0.5);
    const diffLabel = stageIdx <= 1 ? 'TEMEL SEVİYE' : stageIdx <= 3 ? 'ORTA SEVİYE' : stageIdx <= 5 ? 'İLERİ SEVİYE' : 'USTA SEVİYE';
    return { correct, options, diffLabel };
  }

  /* ===== AUDIO ENGINE ===== */
  let audioCtx = null, muted = false;
  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function playTone(freq, freqEnd, dur, type = 'sine', vol = 0.13) {
    const ac = ensureAudio(); if (!ac) return;
    const now = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    if (freqEnd !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(now); o.stop(now + dur);
  }
  const sfxStretch = r => playTone(165 + r * 145, 195 + r * 165, 0.05, 'triangle', 0.055);
  const sfxLaunch = () => { playTone(220, 620, 0.22, 'sine', 0.15); playTone(140, 320, 0.18, 'triangle', 0.09); };
  const sfxTurbo = () => { playTone(380, 1180, 0.24, 'sawtooth', 0.10); playTone(600, 1400, 0.18, 'sine', 0.12); };
  const sfxWood = () => playTone(185, 85, 0.09, 'square', 0.075);
  const sfxGlass = () => { playTone(1250, 1950, 0.09, 'sine', 0.085); playTone(980, 1540, 0.12, 'triangle', 0.065); };
  const sfxBoom = () => { playTone(130, 36, 0.34, 'sawtooth', 0.17); playTone(95, 28, 0.38, 'triangle', 0.15); };
  const sfxWin = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => playTone(f, f * 1.01, 0.22, 'triangle', 0.13), i * 80));
  const sfxWrong = () => playTone(260, 175, 0.22, 'sawtooth', 0.095);

  function speakWord(text) {
    if (muted || !text) return;
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US'; u.rate = 0.94;
        window.speechSynthesis.speak(u);
      }
    } catch {}
  }

  /* ===== WORLD & PHYSICS CONFIG (SINGLE-SCREEN LANDSCAPE VIEW) ===== */
  const WORLD_W = 1160;
  const WORLD_H = 660;
  const GROUND_Y = 592;
  const SLING_X = 185;
  const SLING_Y = GROUND_Y - 122;
  const MAX_PULL = 124;
  const GRAVITY = 940;
  const LAUNCH_POWER = 8.4;
  const TARGET_CARD_WIDTHS = [86, 72, 64];
  const TOWER_PLATFORM_X = 665;

  let root = null, canvas = null, ctx = null, rafId = 0, toastTimer = 0, cdInterval = 0;
  let viewW = 800, viewH = 600, dpr = 1, scale = 1, camX = 0, baseCamX = 0, targetCamX = 0, camOffsetY = 0;
  let sideways = false;
  let duelTurn = null;
  let soloRun = null;
  const pendingSolo = new Map();
  const DUEL_STEP = 1 / 60;
  const DUEL_SHOT_STEPS = 300;
  const DUEL_VIEW_ZOOM = 1.3;
  let targetTextScale = 1;

  function duelRandom() {
    if (!duelTurn) return Math.random();
    duelTurn.random = (Math.imul(duelTurn.random, 1664525) + 1013904223) >>> 0;
    return duelTurn.random / 4294967296;
  }

  function duelWords({ seed, turn }) {
    const round = Math.floor(turn / 2);
    const player = turn % 2;
    const boundaries = [0, 4, 8, 12, 18, FALLBACK_WORDS.length];
    const start = boundaries[round];
    const size = boundaries[round + 1] - start;
    const offset = ((seed >>> (round * 4)) + player) % size;
    const bank = duelTurn.course?.length >= 24 ? duelTurn.course : FALLBACK_WORDS;
    const correct = bank[start + offset];
    const position = (seed + round + player) % 3;
    const options = [2, 3].map(step => bank[start + (offset + step) % size]);
    options.splice(position, 0, correct);
    return { correct, options, diffLabel: 'SAPAN DÜELLOSU' };
  }

  const state = {
    active: false, paused: false, stage: 0, towerTop: GROUND_Y, xp: 0, wordsCorrect: 0, blocksSmashed: 0,
    platformRight: 1065,
    streak: 0, bestStreak: 0, shotsLeft: 2, stageCleared: false, stageTimer: 0,
    hitstop: 0, shake: 0, time: 0, usedWords: new Set(),
    currentWord: FALLBACK_WORDS[0], diffLabel: 'TEMEL SEVİYE',
    bird: { x: SLING_X, y: SLING_Y, vx: 0, vy: 0, r: 28, angle: 0, phase: 'ready', turboUsed: false, settleTimer: 0, trail: [], squash: 0 },
    pullTick: 0, blocks: [], targets: [], particles: [], floats: [],
    clouds: Array.from({ length: 7 }, (_, i) => ({ x: i * 210 + Math.random() * 60, y: 68 + (i % 3) * 52, s: 0.72 + (i % 3) * 0.22, v: 9 + (i % 4) * 3.5 })),
    motes: Array.from({ length: 22 }, () => ({ x: Math.random() * WORLD_W, y: 110 + Math.random() * 420, r: 1.8 + Math.random() * 2.4, ph: Math.random() * Math.PI * 2 }))
  };

  function layoutPlayfield() {
    const width = root.clientWidth;
    const height = root.clientHeight;
    const next = state.active && height > width;
    if (next !== sideways && dragging) {
      dragging = false;
      resetBird();
    }
    sideways = next;
    root.classList.toggle('sf-sideways', sideways);
    root.style.setProperty('--sf-viewport-width', width + 'px');
    root.style.setProperty('--sf-viewport-height', height + 'px');
  }

  function resize() {
    if (!canvas || root.hidden) return;
    layoutPlayfield();
    viewW = canvas.clientWidth;
    viewH = canvas.clientHeight;
    if (!viewW || !viewH) return;
    dpr = window.dmPerf?.maxDpr ? window.dmPerf.maxDpr(2) : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    fitPlayfield();
  }

  function fitPlayfield() {
    const ground = viewH - Math.max(14, viewH * 0.035);
    const fullWorldScale = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    scale = fullWorldScale;
    baseCamX = -(viewW / scale - WORLD_W) / 2;
    targetTextScale = 1;

    if (state.towerTop < GROUND_Y) {
      const sidePadding = Math.min(24, viewW * 0.022);
      const left = SLING_X - MAX_PULL - state.bird.r * 1.275;
      const right = state.platformRight;
      const banner = root.querySelector('.sf-word-banner');
      const hudBottom = banner.offsetTop + banner.offsetHeight;
      const widthScale = (viewW - sidePadding * 2) / (right - left);
      const towerHeight = GROUND_Y - state.towerTop;
      const heightScale = (ground - hudBottom - 12) / towerHeight;
      // Zoom into the standing tower while keeping full sling travel and the HUD clear.
      const maxFitScale = Math.min(widthScale, heightScale);
      const standardScale = Math.max(fullWorldScale, Math.min(fullWorldScale * 1.3, maxFitScale));
      scale = standardScale;
      if (duelTurn) {
        const zoomedScale = standardScale * DUEL_VIEW_ZOOM;
        const hud = banner.parentElement;
        const row = hud.querySelector('.sf-hud-row');
        const rowBottom = row.offsetTop + row.offsetHeight;
        const duelPadding = 8;
        const duelWidthScale = (viewW - duelPadding * 2) / (right - left);
        scale = Math.min(zoomedScale, duelWidthScale, (ground - rowBottom - 12) / towerHeight);
        baseCamX = fitCameraX(left, right, duelPadding);
        // The banner can share the tower's height when it sits to the left of the platform.
        const bannerRight = hud.offsetLeft + banner.offsetLeft + banner.offsetWidth;
        if ((TOWER_PLATFORM_X - baseCamX) * scale < bannerRight + duelPadding) {
          scale = Math.min(scale, Math.max(fullWorldScale, heightScale));
          baseCamX = fitCameraX(left, right, duelPadding);
        }
        // Preserve the word-size increase when the playfield reaches the viewport limits.
        targetTextScale = zoomedScale / scale;
      } else if (scale > fullWorldScale) {
        baseCamX = fitCameraX(left, right, sidePadding);
      }
    }

    camX = baseCamX;
    targetCamX = baseCamX;
    camOffsetY = ground - GROUND_Y * scale;
  }

  function fitCameraX(left, right, padding) {
    const centered = (WORLD_W - viewW / scale) / 2;
    return Math.max(right - (viewW - padding) / scale, Math.min(left - padding / scale, centered));
  }

  function screenToWorld(sx, sy) {
    const bounds = canvas.getBoundingClientRect();
    const x = sideways ? sy - bounds.top : sx - bounds.left;
    const y = sideways ? bounds.right - sx : sy - bounds.top;
    return { x: x / scale + camX, y: (y - camOffsetY) / scale };
  }

  /* ===== DOM OVERLAY ===== */
  function ensureOverlay() {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.id = 'dmSapanFirtinasiOverlay';
    root.hidden = true;
    root.innerHTML = `
      <!-- LANSMAN GERİ SAYIM EKRANI (30 Kasım 17:00 öncesi, Irmak dışı) -->
      <section class="sf-screen sf-hidden" id="sfLaunchScreen">
        <div class="sf-intro-hero">
          <img src="premium-assets/sapan-firtinasi/cover.webp" alt="Papi Sapan Fırtınası">
          <div class="sf-hero-badge">
            <b>Papi <span>Sapan Fırtınası</span></b>
            <small>Çok yakında DijiMedu'da!</small>
          </div>
          <button type="button" class="sf-close-circle" data-sf-close aria-label="Kapat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="sf-intro-sheet">
          <div class="sf-launch-box">
            <span class="sf-launch-pill">BÜYÜK LANSMAN · 30 KASIM 17:00</span>
            <h2>Papi Sapanını Hazırlıyor!</h2>
            <p>Yeni 3D fiziksel kelime oyunu <strong>30 Kasım Pazartesi akşam 17:00'da</strong> tüm öğrenciler için yayına açılıyor.</p>
            <div class="sf-countdown-grid">
              <div class="sf-cd-unit"><b id="sfCdD">00</b><small>GÜN</small></div>
              <div class="sf-cd-unit"><b id="sfCdH">00</b><small>SAAT</small></div>
              <div class="sf-cd-unit"><b id="sfCdM">00</b><small>DAKİKA</small></div>
              <div class="sf-cd-unit"><b id="sfCdS">00</b><small>SANİYE</small></div>
            </div>
          </div>
          <div class="sf-foot">
            <button type="button" class="sf-btn-coral sf-shimmer-btn" data-sf-close>Tamam, Lansmanı Bekliyorum!</button>
          </div>
        </div>
      </section>

      <!-- GİRİŞ A -->
      <section class="sf-screen" id="sfIntroScreen">
        <div class="sf-intro-hero">
          <img src="premium-assets/sapan-firtinasi/cover.webp" alt="Papi Sapan Fırtınası">
          <div class="sf-hero-badge">
            <b>Papi <span>Sapan Fırtınası</span></b>
            <small>Nişan al, fırlat, kelime kulelerini yık!</small>
          </div>
          <span class="sf-vip-pill" id="sfVipPill" hidden>Erken Erişim · Irmak</span>
          <button type="button" class="sf-close-circle" data-sf-close aria-label="Kapat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="sf-intro-sheet">
          <div class="sf-rules">
            <div class="sf-rule">
              <div class="sf-rule-ico" style="background:#e0f2fe;color:#0284c7">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>
              </div>
              <div><b>Sapanı Ger ve Doğru Kelimeyi Vur</b><small>Temel kelimelerden başlar, her kulede kelimeler ve kuleler büyür!</small></div>
            </div>
            <div class="sf-rule">
              <div class="sf-rule-ico" style="background:#fef3c7;color:#d97706">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>
              </div>
              <div><b>Havada Dokun: Süper Turbo!</b><small>Uçarken ekrana dokun, hızlanıp ahşap, cam ve taş kuleleri parçala!</small></div>
            </div>
            <div class="sf-rule">
              <div class="sf-rule-ico" style="background:#dcfce7;color:#15803d">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>
              </div>
              <div><b>Her Doğru Kelime +5 XP</b><small>TNT kutularını patlat ve yükselen kuleleri devir!</small></div>
            </div>
          </div>
          <div class="sf-foot">
            <div class="sf-quota-row">
              <span id="sfQuotaLabel">Bugünkü ücretsiz hak</span>
              <strong id="sfQuotaValue">2 / 2</strong>
            </div>
            <p class="sf-ad-status" role="status" aria-live="polite" hidden></p>
            <button type="button" class="sf-btn-coral sf-shimmer-btn" id="sfStartBtn">
              <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              <span id="sfStartText">Fırlatmaya Başla</span>
            </button>
            <button type="button" class="sf-btn-prem sf-shimmer-btn" id="sfIntroPremBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16 3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5v-2z"/></svg>
              Premium Pro ile Sınırsız Oyna
            </button>
          </div>
        </div>
      </section>

      <!-- GAME SCREEN -->
      <section class="sf-screen sf-hidden" id="sfGameScreen">
        <canvas id="sfCanvas"></canvas>
        <div class="sf-hud">
          <div class="sf-hud-row">
            <div class="sf-hud-pill">
              <svg viewBox="0 0 24 24" fill="#f59e0b"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>
              <div><div class="sf-hud-val" id="sfXp">0</div><div class="sf-hud-lbl">XP</div></div>
            </div>
            <div class="sf-hud-pill">
              <svg viewBox="0 0 24 24" fill="#ef4444"><path d="M12 2c.5 3.5-2 5.5-2 8a4 4 0 0 0 8 0c0-3-2-5-2.5-6.5 2.5 1 5 4.2 5 8A8.5 8.5 0 1 1 6.5 6.2C7.8 4.4 9.8 3 12 2z"/></svg>
              <div><div class="sf-hud-val" id="sfStreak">0</div><div class="sf-hud-lbl">SERİ</div></div>
            </div>
            <div class="sf-hud-pill">
              <svg viewBox="0 0 24 24" fill="#0284c7"><path d="M12 2 2 7l10 5 10-5-10-5zm0 9L2 6v6l10 5 10-5V6l-10 5zm0 6-10-5v4l10 5 10-5v-4l-10 5z"/></svg>
              <div><div class="sf-hud-val" id="sfStage">Kule 1</div><small id="sfRound" class="dm-round-hud" role="timer" hidden></small><div class="sf-hud-lbl">SEVİYE</div></div>
            </div>
            <div class="sf-spacer"></div>
            <button type="button" class="sf-icon-btn" id="sfCamBtn" aria-label="Sapana dön">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="sf-icon-btn" id="sfMuteBtn" aria-label="Sesi aç/kapat">
              <svg id="sfMuteIco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
            <button type="button" class="sf-icon-btn" id="sfPauseBtn" aria-label="Duraklat">
              <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>
            </button>
          </div>
          <div class="sf-word-banner">
            <div class="sf-shots-badge" id="sfShotsBadge">
              <span class="sf-shot-dot"></span><span class="sf-shot-dot"></span>
            </div>
            <div class="sf-word-center">
              <div class="sf-word-sub" id="sfWordSub">TEMEL SEVİYE · DOĞRU KELİMEYİ VUR</div>
              <div class="sf-word-main" id="sfTargetWord">library</div>
            </div>
            <button type="button" class="sf-speak-btn" id="sfSpeakBtn" aria-label="Tekrar dinle">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
          <div class="sf-duel-status" id="sfDuelStatus" role="status" hidden></div>
          <div class="sf-toast" id="sfToast">+5 XP · Tam İsabet!</div>
        </div>
        <div class="sf-hint" id="sfHint">Papi’yi çekip bırak. Turbo için havada dokun!</div>
        <div class="sf-modal" id="sfPauseModal">
          <div class="sf-modal-card">
            <h3>Oyun Duraklatıldı</h3>
            <p>Hazır olduğunda kaldığın kuleden devam et.</p>
            <div style="display:grid;gap:9px">
              <button type="button" class="sf-btn-coral sf-shimmer-btn" id="sfResumeBtn">Devam Et</button>
              <button type="button" class="sf-btn-secondary" id="sfQuitBtn">Oyundan Çık</button>
            </div>
          </div>
        </div>
      </section>

      <!-- SONUÇ A -->
      <section class="sf-screen sf-hidden" id="sfEndScreen">
        <div class="sf-end-inner">
          <div class="sf-end-top">
            <span class="sf-end-tag">PAPİ SAPAN FIRTINASI</span>
            <button type="button" class="sf-end-close" data-sf-close aria-label="Kapat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <img class="sf-end-mascot" src="premium-assets/sapan-firtinasi/papi.webp" alt="Süper Papi">
          <h2 class="sf-end-title" id="sfEndTitle">Harika Atışlar!</h2>
          <p class="sf-end-sub" id="sfEndSub">Kuleleri yıkıp kelimeleri fethettin!</p>
          <div class="sf-gold-card">
            <small>KAZANDIĞIN SKOR</small>
            <strong id="sfEndScore">+0 XP · 0 KELİME</strong>
          </div>
          <div class="sf-stats-grid">
            <div class="sf-stat-box"><b id="sfEndTowers">0</b><small>Kule</small></div>
            <div class="sf-stat-box"><b id="sfEndBlocks">0</b><small>Blok Yıkıldı</small></div>
            <div class="sf-stat-box"><b id="sfEndStreak">0</b><small>En İyi Seri</small></div>
          </div>
          <div class="sf-end-actions">
            <p class="sf-ad-status" role="status" aria-live="polite" hidden></p>
            <button type="button" class="sf-btn-coral sf-shimmer-btn" id="sfReplayBtn">
              <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              <span id="sfReplayText">Tekrar Oyna</span>
            </button>
            <button type="button" class="sf-btn-prem sf-shimmer-btn" id="sfEndPremBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16 3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5v-2z"/></svg>
              Premium Pro ile Sınırsız Oyna
            </button>
          </div>
        </div>
      </section>
    `;
    document.body.append(root);
    canvas = root.querySelector('#sfCanvas');
    ctx = canvas.getContext('2d');

    root.querySelectorAll('[data-sf-close]').forEach(b => { b.onclick = requestExit; });
    root.querySelector('#sfStartBtn').onclick = handlePlayClick;
    root.querySelector('#sfReplayBtn').onclick = handlePlayClick;
    const openPlans = () => {
      close();
      if (window.DMSatis?.planlar) window.DMSatis.planlar('premium-oyunlar', 'premium_pro');
      else if (window.dmAndroidBilling?.open) window.dmAndroidBilling.open('premium-oyunlar');
      else window.magazaAc?.();
    };
    root.querySelector('#sfIntroPremBtn').onclick = openPlans;
    root.querySelector('#sfEndPremBtn').onclick = openPlans;
    root.querySelector('#sfPauseBtn').onclick = togglePause;
    root.querySelector('#sfResumeBtn').onclick = togglePause;
    root.querySelector('#sfQuitBtn').onclick = requestExit;
    root.querySelector('#sfSpeakBtn').onclick = () => speakWord(state.currentWord.en);
    root.querySelector('#sfCamBtn').onclick = () => { targetCamX = baseCamX; };
    root.querySelector('#sfMuteBtn').onclick = () => {
      muted = !muted;
      root.querySelector('#sfMuteIco').style.opacity = muted ? '0.35' : '1';
    };

    bindCanvasInput();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 120));
    return root;
  }

  function syncButtons() {
    if (!root) return;
    const tier = membershipTier();
    const prem = tier === 'premium_pro';
    const baseLimit = dailyBaseLimit();
    const rem = freeRemaining();
    const pending = readQuota().pendingOffer;
    const qLbl = root.querySelector('#sfQuotaLabel');
    const qVal = root.querySelector('#sfQuotaValue');
    const sBtn = root.querySelector('#sfStartBtn');
    const sTxt = root.querySelector('#sfStartText');
    const rBtn = root.querySelector('#sfReplayBtn');
    const rTxt = root.querySelector('#sfReplayText');

    sBtn.disabled = rBtn.disabled = adBusy;
    root.querySelector('#sfIntroPremBtn').hidden = prem;
    root.querySelector('#sfEndPremBtn').hidden = prem;
    root.querySelector('#sfVipPill').hidden = !(Date.now() < LAUNCH_AT_MS && isIrmakAccount());

    if (prem) {
      qLbl.textContent = 'Üyelik durumu';
      qVal.textContent = 'Sınırsız Hak';
      sBtn.classList.remove('sf-ad-mode'); sTxt.textContent = 'Fırlatmaya Başla';
      rBtn.classList.remove('sf-ad-mode'); rTxt.textContent = 'Tekrar Oyna';
    } else if (rem > 0) {
      qLbl.textContent = tier === 'pro' ? 'Bugünkü Pro hakkın' : 'Bugünkü ücretsiz hak';
      qVal.textContent = `${rem} / ${baseLimit}`;
      sBtn.classList.remove('sf-ad-mode'); sTxt.textContent = 'Fırlatmaya Başla';
      rBtn.classList.remove('sf-ad-mode'); rTxt.textContent = 'Tekrar Oyna';
    } else {
      qLbl.textContent = tier === 'pro' ? 'Bugünkü Pro hakkın' : 'Bugünkü ücretsiz hak';
      qVal.textContent = `0 / ${baseLimit}`;
      sBtn.classList.add('sf-ad-mode'); sTxt.textContent = pending ? 'Oyun hakkını kontrol et' : 'Ücretsiz Reklam İzle · +1 Hak Kazan';
      rBtn.classList.add('sf-ad-mode'); rTxt.textContent = pending ? 'Oyun hakkını kontrol et' : 'Ücretsiz Reklam İzle · +1 Hak Kazan';
    }
  }

  let adBusy = false, viewEpoch = 0;
  function adStatus(message = '') {
    root?.querySelectorAll('.sf-ad-status').forEach(el => {
      el.textContent = message;
      el.hidden = !message;
    });
  }

  async function sapanOffer(op, owner, offerId) {
    if (!owner || sapanToken() !== owner) throw Error('Öğrenci oturumun değişti. Yeniden giriş yap.');
    const url = typeof apiURL === 'string' && /diji-api/.test(apiURL)
      ? apiURL.replace(/diji-api.*$/, 'premium-games')
      : 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/premium-games';
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ t: owner, game: 'sapan-firtinasi', op, ...(offerId ? { offerId } : {}) }),
        signal: controller.signal
      });
      const d = await r.json();
      if (sapanToken() !== owner) throw Error('Öğrenci oturumun değişti.');
      if (!r.ok || d.ok === false) throw Error(d.mesaj || 'Oyun hakkı doğrulanamadı.');
      return d;
    } finally { clearTimeout(timer); }
  }

  async function watchRewardedAdThenPlay() {
    if (adBusy || !root || root.hidden || isPremium()) return;
    const owner = sapanToken(), key = quotaKey(), epoch = viewEpoch;
    const sameAccount = () => sapanToken() === owner && quotaKey() === key;
    const active = () => sameAccount() && viewEpoch === epoch && !root.hidden;
    if (!owner || window.dmGuestMode || window.dmAndroidIsTeacher?.()) {
      adStatus('Ödüllü reklam için öğrenci hesabına giriş yap.');
      return;
    }
    adBusy = true;
    syncButtons();
    let offer = readQuota().pendingOffer, completed = !!offer;
    const status = message => { if (active()) adStatus(message); };
    try {
      if (!offer) {
        const native = typeof window.dmAndroidAds?.show === 'function';
        const legacy = typeof window.DijiReklam?.oyunReklamiIzle === 'function' && window.DijiReklam.reklamGosterilsinMi?.();
        if (!native && !legacy) throw Error('Ödüllü reklam destekli mobil uygulamada kullanılabilir.');
        if (native && (window.dmAndroidPlacements?.rewardEnabled?.() === false || window.dmAndroidPlacements?.rewardAllowed?.('energy') === false)) {
          throw Error('Ödüllü reklam şu anda kullanılamıyor veya günlük reklam hakkın doldu.');
        }
        status('Reklam hazırlanıyor…');
        const prepared = await sapanOffer('ad-prepare', owner);
        if (!active()) return;
        if (!prepared.offerId) throw Error('Reklam teklifi oluşturulamadı.');
        offer = { id: prepared.offerId, expiresAt: Date.now() + 15 * 60 * 1000 };
        // Server-side offer authorizes a play ad even when energy is full.
        const result = native ? await window.dmAndroidAds.show('energy') : await window.DijiReklam.oyunReklamiIzle(offer.id);
        if (!sameAccount()) return;
        if (result?.test) throw Error('Test reklamları oyun hakkı kazandırmaz.');
        if (!result?.completed) throw Error('Reklam tamamlanmadı. Tekrar deneyebilirsin.');
        completed = true;
        const q = readQuota(); q.pendingOffer = offer; writeQuota(q);
        if (typeof result.energy === 'number') {
          window.genelEnerjiKalan = result.energy;
          window.headerEnerjiGoster?.(result.energy, window.genelEnerjiMax || 25);
        }
      }
      status('Reklam ödülü doğrulanıyor…');
      const d = await sapanOffer('ad-redeem', owner, offer.id);
      if (!sameAccount()) return;
      if (!d.claimed) {
        status('Ödül henüz doğrulanmadı. Oyun hakkını tekrar kontrol edebilirsin.');
        return;
      }
      const q = readQuota();
      if (!q.redeemedOffers.includes(offer.id)) {
        q.redeemedOffers.push(offer.id);
        q.adGrants = (q.adGrants || 0) + 1;
      }
      q.pendingOffer = null;
      writeQuota(q);
      if (active()) {
        adStatus('');
        if (freeRemaining() > 0) startGame();
      }
    } catch (e) {
      if (completed && offer && sameAccount()) {
        const q = readQuota(); q.pendingOffer = offer; writeQuota(q);
      }
      status(e?.message || 'Reklam şu anda açılamadı. Tekrar deneyebilirsin.');
    } finally {
      adBusy = false;
      syncButtons();
    }
  }

  function handlePlayClick() {
    if (adBusy || state.active) return;
    if (!isLaunchOpen()) { showLaunchScreen(); return; }
    if (isPremium() || freeRemaining() > 0) { adStatus(''); startGame(); }
    else void watchRewardedAdThenPlay();
  }

  function showToast(msg, kind = 'good') {
    const el = root?.querySelector('#sfToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'sf-toast show ' + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1550);
  }

  function updateHud() {
    if (!root) return;
    root.querySelector('#sfXp').textContent = state.xp;
    root.querySelector('#sfStreak').textContent = state.streak;
    root.querySelector('#sfStage').textContent = duelTurn ? `${state.stage + 1}/5` : `Kule ${state.stage + 1}`;
    root.querySelector('#sfWordSub').textContent = `${state.diffLabel} · DOĞRU KELİMEYİ VUR`;
    root.querySelector('#sfTargetWord').textContent = state.currentWord.en;
    const dots = root.querySelectorAll('#sfShotsBadge .sf-shot-dot');
    dots.forEach((d, idx) => d.classList.toggle('used', idx >= state.shotsLeft));
  }

  /* ===== ESCALATING, GROWING TOWER BLUEPRINTS ===== */
  function makeBlock(x, y, w, h, mat = 'wood') {
    const props = {
      wood:  { hp: 56, mass: 1.2 },
      glass: { hp: 25, mass: 0.7 },
      stone: { hp: 112, mass: 2.3 },
      tnt:   { hp: 18, mass: 1.0 }
    }[mat] || { hp: 56, mass: 1.2 };
    return { x, y, w, h, mat, hp: props.hp, maxHp: props.hp, mass: props.mass, vx: 0, vy: 0, angle: 0, omega: 0, alive: true, hurtFlash: 0 };
  }

  function makeTarget(x, y, wordObj, isCorrect) {
    const target = { x, y, r: 27, vx: 0, vy: 0, angle: 0, omega: 0, word: wordObj, isCorrect, alive: true, bobPhase: Math.random() * Math.PI * 2, dizzy: 0, artwork: null };
    const pool = window.DMWordImagePool;
    // Solo choices all use the same lookup. The server exposes English only for the prompt.
    const artwork = soloRun ? pool?.resolveTranslation?.(wordObj.tr, 256)
      : pool?.resolve?.(wordObj.en, wordObj.tr, 256);
    artwork?.then(path => {
      if (!path || !target.alive || !state.targets.includes(target)) return;
      const image = new Image();
      target.artwork = image;
      image.src = path;
    }).catch(() => {});
    return target;
  }

  function buildStage(stageIdx) {
    state.blocks = [];
    state.targets = [];
    state.stageCleared = false;
    state.stageTimer = 0;
    state.shotsLeft = duelTurn ? 1 : 2;

    const { correct, options, diffLabel } = duelTurn ? duelWords(duelTurn)
      : soloRun ? soloWords(soloRun.question, stageIdx) : pickProgressiveWordSet(stageIdx, state.usedWords);
    state.currentWord = correct;
    state.diffLabel = diffLabel;

    const base = 850;
    const G = GROUND_Y;
    const addB = (dx, botOffset, w, h, mat) => state.blocks.push(makeBlock(base + dx, G - botOffset - h / 2, w, h, mat));
    const addT = (dx, botOffset, optIdx) => {
      const w = options[optIdx] || correct;
      state.targets.push(makeTarget(base + dx, G - botOffset - 27, w, w.en === correct.en));
    };

    if (stageIdx === 0) {
      // Keep the original dimensions for deterministic duel shot replays.
      const lowerHeight = duelTurn ? 102 : 136;
      const upperHeight = duelTurn ? 84 : 118;
      const upperFloor = lowerHeight + 20;
      addB(-120, 0, 22, lowerHeight, 'wood'); addB(0, 0, 22, lowerHeight, 'wood'); addB(120, 0, 22, lowerHeight, 'wood');
      addB(-60, lowerHeight, 138, 20, 'wood'); addB(60, lowerHeight, 138, 20, 'wood');
      addB(-55, upperFloor, 20, upperHeight, 'glass'); addB(55, upperFloor, 20, upperHeight, 'glass');
      addB(0, upperFloor + upperHeight, 136, 18, 'wood');
      addT(-60, 0, 0); addT(60, 0, 1); addT(0, upperFloor, 2);
    } else if (stageIdx === 1) {
      // Kule 2: İkiz Kule + Cam Köprü + TNT
      addB(-145, 0, 22, 108, 'wood'); addB(-45, 0, 22, 108, 'wood'); addB(-95, 108, 124, 20, 'wood');
      addB(45, 0, 22, 108, 'wood'); addB(145, 0, 22, 108, 'wood'); addB(95, 108, 124, 20, 'wood');
      addB(0, 0, 44, 44, 'tnt');
      addB(0, 128, 170, 20, 'glass');
      addB(-48, 148, 20, 82, 'glass'); addB(48, 148, 20, 82, 'glass');
      addB(0, 230, 122, 18, 'wood');
      addT(-95, 0, 0); addT(95, 0, 1); addT(0, 148, 2);
    } else if (stageIdx === 2) {
      // Kule 3: 3 Katlı Basamaklı Piramit + TNT Çekirdek
      addB(-160, 0, 24, 98, 'stone'); addB(-48, 0, 22, 98, 'wood'); addB(48, 0, 22, 98, 'wood'); addB(160, 0, 24, 98, 'stone');
      addB(-104, 98, 136, 20, 'wood'); addB(104, 98, 136, 20, 'wood'); addB(0, 98, 80, 20, 'glass');
      addB(0, 0, 44, 44, 'tnt');
      addB(-76, 118, 20, 90, 'glass'); addB(76, 118, 20, 90, 'glass');
      addB(0, 208, 176, 20, 'wood');
      addB(-44, 228, 20, 74, 'wood'); addB(44, 228, 20, 74, 'wood');
      addB(0, 302, 112, 18, 'glass');
      addT(-104, 0, 0); addT(104, 0, 1); addT(0, 228, 2);
    } else if (stageIdx === 3) {
      // Kule 4: Taş Surlu 3 Katlı Kale + Çatı TNT
      addB(-150, 0, 26, 110, 'stone'); addB(-32, 0, 22, 110, 'glass'); addB(32, 0, 22, 110, 'glass'); addB(150, 0, 26, 110, 'stone');
      addB(-91, 110, 142, 22, 'wood'); addB(91, 110, 142, 22, 'wood');
      addB(-92, 132, 22, 90, 'wood'); addB(0, 132, 22, 90, 'stone'); addB(92, 132, 22, 90, 'wood');
      addB(-46, 222, 116, 20, 'glass'); addB(46, 222, 116, 20, 'glass');
      addB(0, 242, 44, 44, 'tnt');
      addB(-58, 242, 20, 82, 'wood'); addB(58, 242, 20, 82, 'wood');
      addB(0, 324, 144, 18, 'wood');
      addT(-91, 0, 0); addT(91, 0, 1); addT(0, 342, 2);
    } else if (stageIdx === 4) {
      // Kule 5: 4 Katlı Gök Hisarı + Çift TNT
      addB(-168, 0, 26, 108, 'stone'); addB(-56, 0, 22, 108, 'wood'); addB(56, 0, 22, 108, 'wood'); addB(168, 0, 26, 108, 'stone');
      addB(-112, 108, 136, 20, 'wood'); addB(0, 108, 94, 20, 'glass'); addB(112, 108, 136, 20, 'wood');
      addB(0, 0, 44, 44, 'tnt');
      addB(-104, 128, 22, 92, 'glass'); addB(104, 128, 22, 92, 'glass');
      addB(0, 220, 232, 20, 'wood');
      addB(-66, 240, 22, 84, 'stone'); addB(66, 240, 22, 84, 'stone');
      addB(0, 324, 156, 20, 'glass');
      addB(0, 240, 42, 42, 'tnt');
      addT(-112, 0, 0); addT(112, 128, 1); addT(0, 344, 2);
    } else {
      // Kule 6+ (Seviye yükseldikçe büyüyen ve değişen dinamik yüksek kuleler!)
      const extraFloors = Math.min(2, Math.floor((stageIdx - 5) / 2));
      const stories = 3 + extraFloors;
      const armor = stageIdx % 2 === 0 ? 'stone' : 'wood';
      const inner = stageIdx % 2 === 0 ? 'glass' : 'stone';
      const stepH = 92;

      // Ground reinforced floor
      addB(-172, 0, 26, stepH, 'stone');
      addB(-58, 0, 22, stepH, inner);
      addB(58, 0, 22, stepH, inner);
      addB(172, 0, 26, stepH, 'stone');
      addB(-115, stepH, 138, 20, 'wood');
      addB(0, stepH, 98, 20, 'glass');
      addB(115, stepH, 138, 20, 'wood');
      addB(0, 0, 44, 44, 'tnt');

      let curY = stepH + 20;
      let span = 128;
      for (let fl = 1; fl < stories; fl++) {
        const matP = fl % 2 === 1 ? armor : 'glass';
        const matRoof = fl % 2 === 1 ? 'wood' : 'glass';
        const h = fl === stories - 1 ? 78 : 84;
        addB(-span, curY, 22, h, matP);
        addB(span, curY, 22, h, matP);
        if (fl === 1 && stories >= 4) addB(0, curY, 42, 42, 'tnt');
        addB(0, curY + h, span * 2 + 28, 19, matRoof);
        curY += h + 19;
        span = Math.max(54, span - 28);
      }

      // Place 3 targets across ground, mid, and high penthouse!
      addT(-115, 0, 0);
      addT(115, stepH + 20, 1);
      addT(0, curY, 2);
    }

    state.towerTop = Math.min(
      ...state.blocks.map(block => block.y - block.h / 2),
      ...state.targets.map(target => target.y - targetCardHeight() - 8)
    );
    state.platformRight = Math.max(...state.blocks.map(block => block.x + block.w / 2)) + 18;
    resetBird();
    updateHud();
    fitPlayfield();
    if (!duelTurn || duelTurn.mine) {
      const epoch = viewEpoch;
      setTimeout(() => { if (epoch === viewEpoch && state.active && state.currentWord === correct) speakWord(correct.en); }, 240);
    }
  }

  function resetBird() {
    const b = state.bird;
    b.x = SLING_X; b.y = SLING_Y; b.vx = 0; b.vy = 0;
    b.angle = 0; b.phase = 'ready';
    b.turboUsed = false; b.settleTimer = 0; b.trail = []; b.squash = 0;
    targetCamX = baseCamX;
  }

  /* ===== PARTICLES & COMBAT ===== */
  function spawnBurst(x, y, color, count = 14, speed = 260, shape = 'circle') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
        r: 3.5 + Math.random() * 5.2, color, shape,
        angle: Math.random() * 6, omega: (Math.random() - 0.5) * 14,
        life: 0.45 + Math.random() * 0.45, maxLife: 0.9
      });
    }
  }
  function addFloat(x, y, text, color = '#ffe066') {
    state.floats.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  function triggerTNT(blk) {
    blk.alive = false;
    state.blocksSmashed++;
    if (!soloRun || duelTurn) state.xp += 3;
    updateHud();
    sfxBoom();
    state.shake = Math.max(state.shake, 14);
    state.hitstop = 0.04;
    spawnBurst(blk.x, blk.y, '#ff6b35', 22, 420, 'circle');
    spawnBurst(blk.x, blk.y, '#ffe066', 18, 360, 'rect');
    addFloat(blk.x, blk.y - 24, soloRun && !duelTurn ? 'BOOM!' : 'BOOM! +3 XP', '#ffe066');

    const radius = 205;
    for (const o of state.blocks) {
      if (!o.alive) continue;
      const dx = o.x - blk.x, dy = o.y - blk.y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 1) {
        const f = 1 - d / radius;
        o.vx += (dx / d) * 470 * f;
        o.vy += (dy / d) * 470 * f - 165 * f;
        o.omega += (duelRandom() - 0.5) * 12 * f;
        damageBlock(o, 68 * f);
      }
    }
    for (const t of state.targets) {
      if (!t.alive) continue;
      if (Math.hypot(t.x - blk.x, t.y - blk.y) < radius) hitTarget(t, 60);
    }
  }

  function damageBlock(blk, dmg) {
    if (!blk.alive) return;
    blk.hp -= dmg;
    blk.hurtFlash = 0.14;
    if (blk.mat === 'tnt' && blk.hp <= 0) { triggerTNT(blk); return; }
    if (blk.hp <= 0) {
      blk.alive = false;
      state.blocksSmashed++;
      if (blk.mat === 'glass') { sfxGlass(); spawnBurst(blk.x, blk.y, '#bae6fd', 14, 290, 'rect'); }
      else if (blk.mat === 'stone') { sfxWood(); spawnBurst(blk.x, blk.y, '#94a3b8', 14, 240, 'rect'); }
      else { sfxWood(); spawnBurst(blk.x, blk.y, '#d97706', 14, 270, 'rect'); }
    }
  }

  function hitTarget(t, impact) {
    if (!t.alive || state.stageCleared) return;
    if (t.isCorrect) {
      t.alive = false;
      state.stageCleared = true;
      state.stageTimer = 1.55;
      state.wordsCorrect++;
      state.streak++;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      if (soloRun && !duelTurn) queueSoloAnswer(soloRun, t.word.pick);
      else state.xp += 5;
      state.shake = Math.max(state.shake, 9);
      state.hitstop = 0.035;
      sfxWin();
      spawnBurst(t.x, t.y, '#ffe066', 24, 380, 'circle');
      spawnBurst(t.x, t.y, '#34d399', 18, 320, 'rect');
      spawnBurst(t.x, t.y, '#38bdf8', 14, 290, 'circle');
      addFloat(t.x, t.y - 36, '+5 XP · DOĞRU!', '#34d399');
      showToast(`"${t.word.tr}" · Tam İsabet!`, 'good');
      updateHud();
    } else if (impact > 18) {
      t.dizzy = 1.2;
      t.vy = -130;
      t.vx += (duelRandom() - 0.5) * 90;
      state.streak = 0;
      sfxWrong();
      spawnBurst(t.x, t.y, '#fda4af', 10, 180, 'circle');
      addFloat(t.x, t.y - 36, 'Yanlış kelime!', '#fda4af');
      showToast(`"${t.word.tr}" yanlış! Doğru kelimeyi hedefle`, 'bad');
      updateHud();
    }
  }

  /* ===== INPUT ===== */
  let dragging = false;
  function bindCanvasInput() {
    canvas.addEventListener('pointerdown', e => {
      if (!state.active || state.paused || state.stageCleared) return;
      if (duelTurn && (!duelTurn.mine || duelTurn.sent || duelTurn.fired || !duelTurn.canShoot())) return;
      ensureAudio();
      const b = state.bird;
      if (b.phase === 'flying' && !b.turboUsed) {
        b.turboUsed = true;
        const sp = Math.hypot(b.vx, b.vy);
        const nx = sp > 10 ? b.vx / sp : 1;
        const ny = sp > 10 ? b.vy / sp : 0.1;
        b.vx = nx * Math.max(sp * 1.72, 780);
        b.vy = ny * Math.max(sp * 1.55, 220) - 48;
        b.squash = 0.35;
        state.shake = Math.max(state.shake, 6);
        sfxTurbo();
        spawnBurst(b.x, b.y, '#ffe066', 18, 260, 'circle');
        spawnBurst(b.x, b.y, '#38bdf8', 12, 220, 'circle');
        addFloat(b.x, b.y - 36, 'SÜPER TURBO!', '#38bdf8');
        return;
      }
      if (b.phase !== 'ready') return;
      const p = screenToWorld(e.clientX, e.clientY);
      if (Math.hypot(p.x - SLING_X, p.y - SLING_Y) < 98) {
        dragging = true;
        b.phase = 'pulling';
        root.querySelector('#sfHint')?.classList.add('fade');
        canvas.setPointerCapture(e.pointerId);
      }
    });

    canvas.addEventListener('pointermove', e => {
      if (!dragging || state.bird.phase !== 'pulling') return;
      const p = screenToWorld(e.clientX, e.clientY);
      let dx = p.x - SLING_X, dy = p.y - SLING_Y;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_PULL) { dx = (dx / dist) * MAX_PULL; dy = (dy / dist) * MAX_PULL; }
      state.bird.x = SLING_X + dx;
      state.bird.y = SLING_Y + dy;
      state.bird.angle = Math.atan2(-dy, -dx) * 0.45;
      if (Math.abs(dist - state.pullTick) > 22) {
        state.pullTick = dist;
        sfxStretch(dist / MAX_PULL);
      }
    });

    const releasePull = () => {
      if (!dragging) return;
      dragging = false;
      const b = state.bird;
      const dx = SLING_X - b.x, dy = SLING_Y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 22) { b.x = SLING_X; b.y = SLING_Y; b.phase = 'ready'; b.angle = 0; return; }
      if (duelTurn) {
        if (!duelTurn.canShoot()) return resetBird();
        duelTurn.sent = true;
        b.phase = 'ready';
        duelTurn.onShot({ dx: Math.round(dx), dy: Math.round(dy) });
        return;
      }
      b.vx = dx * LAUNCH_POWER;
      b.vy = dy * LAUNCH_POWER;
      b.phase = 'flying';
      b.squash = 0.28;
      state.shotsLeft = Math.max(0, state.shotsLeft - 1);
      updateHud();
      sfxLaunch();
      spawnBurst(SLING_X, SLING_Y, '#ffffff', 8, 120, 'circle');
    };
    canvas.addEventListener('pointerup', releasePull);
    canvas.addEventListener('pointercancel', () => {
      if (dragging) { dragging = false; resetBird(); }
    });
  }

  /* ===== PHYSICS LOOP ===== */
  function stepPhysics(dt) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 36);
    if (state.hitstop > 0) { state.hitstop -= dt; return; }

    for (const c of state.clouds) {
      c.x += c.v * dt;
      if (c.x > WORLD_W + 180) c.x = -180;
    }

    const b = state.bird;
    if (b.squash > 0) b.squash = Math.max(0, b.squash - dt * 2.4);

    if (b.phase === 'flying') {
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle = Math.atan2(b.vy, Math.max(40, b.vx)) * 0.65;
      if (state.time % 0.032 < dt) {
        b.trail.push({ x: b.x, y: b.y, r: b.turboUsed ? 6.5 : 4.2, turbo: b.turboUsed });
        if (b.trail.length > 34) b.trail.shift();
      }
      targetCamX = baseCamX;

      if (b.y + b.r > GROUND_Y) {
        b.y = GROUND_Y - b.r;
        b.vy = -b.vy * 0.44;
        b.vx *= 0.72;
        if (Math.abs(b.vy) > 95) spawnBurst(b.x, GROUND_Y, '#86efac', 6, 130, 'circle');
      }
      if (b.x > WORLD_W + 80 || b.x < -80 || (Math.hypot(b.vx, b.vy) < 42 && b.y >= GROUND_Y - b.r - 4)) {
        b.settleTimer += dt;
        if (b.settleTimer > 0.72 || b.x > WORLD_W + 80) {
          b.phase = 'settled';
          const epoch = viewEpoch;
          if (!duelTurn) setTimeout(() => {
            if (epoch !== viewEpoch || !state.active || state.stageCleared) return;
            if (state.shotsLeft > 0) resetBird();
            else {
              showToast(`Doğru cevap: "${state.currentWord.tr}"`, 'info');
              setTimeout(() => { if (epoch === viewEpoch && state.active) showEndScreen(); }, 1100);
            }
          }, 480);
        }
      }
    }

    if (b.phase === 'flying') {
      for (const blk of state.blocks) {
        if (!blk.alive) continue;
        const hw = blk.w / 2, hh = blk.h / 2;
        const cx = Math.max(blk.x - hw, Math.min(b.x, blk.x + hw));
        const cy = Math.max(blk.y - hh, Math.min(b.y, blk.y + hh));
        const dx = b.x - cx, dy = b.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < b.r * b.r) {
          const d = Math.sqrt(d2) || 0.001;
          const nx = dx / d, ny = dy / d;
          const overlap = b.r - d;
          const sp = Math.hypot(b.vx, b.vy);
          const dmg = sp * (b.turboUsed ? 0.20 : 0.118);

          blk.vx += (b.vx * 0.62) / blk.mass;
          blk.vy += (b.vy * 0.45 - 65) / blk.mass;
          blk.omega += ((b.y - blk.y) * b.vx * 0.00018) / blk.mass;
          damageBlock(blk, dmg);

          if (!blk.alive && (b.turboUsed || sp > 520)) {
            b.vx *= 0.84; b.vy *= 0.86;
            state.shake = Math.max(state.shake, 7);
          } else {
            b.x += nx * overlap; b.y += ny * overlap;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 1.42 * vn * nx; b.vy -= 1.42 * vn * ny;
              b.vx *= 0.72; b.vy *= 0.72;
            }
            if (sp > 200) { sfxWood(); state.shake = Math.max(state.shake, 5); }
          }
        }
      }

      for (const t of state.targets) {
        if (!t.alive) continue;
        const dx = b.x - t.x, dy = b.y - t.y;
        const d = Math.hypot(dx, dy);
        if (d < b.r + t.r) {
          hitTarget(t, Math.hypot(b.vx, b.vy) * 0.25);
          if (!t.isCorrect) {
            const nx = dx / (d || 1), ny = dy / (d || 1);
            b.vx = nx * 240; b.vy = ny * 240 - 90;
          }
        }
      }
    }

    for (const blk of state.blocks) {
      if (!blk.alive) continue;
      if (blk.hurtFlash > 0) blk.hurtFlash = Math.max(0, blk.hurtFlash - dt);
      blk.vy += GRAVITY * dt;
      blk.x += blk.vx * dt;
      blk.y += blk.vy * dt;
      blk.angle += blk.omega * dt;
      blk.vx *= 0.96; blk.omega *= 0.92;
      if (blk.y + blk.h / 2 > GROUND_Y) {
        const impact = Math.abs(blk.vy);
        blk.y = GROUND_Y - blk.h / 2;
        if (impact > 240) damageBlock(blk, (impact - 200) * 0.14);
        blk.vy = -blk.vy * 0.16; blk.vx *= 0.78; blk.angle *= 0.85;
      }
    }

    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < state.blocks.length; i++) {
        const a = state.blocks[i]; if (!a.alive) continue;
        for (let j = i + 1; j < state.blocks.length; j++) {
          const c = state.blocks[j]; if (!c.alive) continue;
          const ox = (a.w + c.w) / 2 - Math.abs(a.x - c.x);
          const oy = (a.h + c.h) / 2 - Math.abs(a.y - c.y);
          if (ox > 0 && oy > 0) {
            if (oy < ox) {
              const sign = a.y < c.y ? -1 : 1;
              const relVy = Math.abs(a.vy - c.vy);
              if (relVy > 220) { damageBlock(a, (relVy - 180) * 0.08); damageBlock(c, (relVy - 180) * 0.08); }
              a.y += sign * oy * 0.5; c.y -= sign * oy * 0.5;
              if (sign < 0 && a.vy > 0) { a.vy = 0; a.vx *= 0.86; }
              if (sign > 0 && c.vy > 0) { c.vy = 0; c.vx *= 0.86; }
            } else {
              const sign = a.x < c.x ? -1 : 1;
              a.x += sign * ox * 0.5; c.x -= sign * ox * 0.5;
              const avgVx = (a.vx + c.vx) * 0.5;
              a.vx = avgVx + sign * 8; c.vx = avgVx - sign * 8;
            }
          }
        }
      }
    }

    for (const t of state.targets) {
      if (!t.alive) continue;
      if (t.dizzy > 0) t.dizzy = Math.max(0, t.dizzy - dt);
      t.vy += GRAVITY * dt;
      t.x += t.vx * dt; t.y += t.vy * dt;
      t.vx *= 0.92;
      if (t.y + t.r > GROUND_Y) {
        if (Math.abs(t.vy) > 290 && t.isCorrect) hitTarget(t, 45);
        t.y = GROUND_Y - t.r; t.vy = 0;
      }
      for (const blk of state.blocks) {
        if (!blk.alive) continue;
        const hw = blk.w / 2, hh = blk.h / 2;
        const cx = Math.max(blk.x - hw, Math.min(t.x, blk.x + hw));
        const cy = Math.max(blk.y - hh, Math.min(t.y, blk.y + hh));
        const dx = t.x - cx, dy = t.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < t.r * t.r) {
          const d = Math.sqrt(d2) || 0.001;
          const overlap = t.r - d;
          t.x += (dx / d) * overlap; t.y += (dy / d) * overlap;
          if (dy < 0 && t.vy > 0) t.vy = 0;
          const blkSp = Math.hypot(blk.vx, blk.vy);
          if (blkSp > 195 && t.isCorrect) hitTarget(t, blkSp * 0.22);
        }
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) { state.particles.splice(i, 1); continue; }
      p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.angle += p.omega * dt;
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const f = state.floats[i];
      f.life -= dt; f.y -= 48 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }

    camX += (targetCamX - camX) * Math.min(1, dt * 6.5);

    if (state.stageCleared && !duelTurn) {
      state.stageTimer -= dt;
      if (state.stageTimer <= 0 && (!soloRun || !soloRun.waiting)) {
        state.stage++;
        buildStage(state.stage);
      }
    }
  }

  /* ===== RENDERING ===== */
  function drawSkyAndHills() {
    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, '#0ea5e9');
    sky.addColorStop(0.52, '#7dd3fc');
    sky.addColorStop(0.86, '#e0f2fe');
    sky.addColorStop(1, '#fef9c3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    const sunX = viewW * 0.78 - camX * 0.08 * scale;
    const sunY = viewH * 0.20;
    const sunG = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 150);
    sunG.addColorStop(0, 'rgba(255,250,210,0.95)');
    sunG.addColorStop(0.35, 'rgba(254,240,138,0.45)');
    sunG.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = sunG;
    ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();

    for (const c of state.clouds) {
      const cx = (c.x - camX * 0.25) * scale, cy = c.y * scale, s = c.s * scale;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 26 * s, cy - 10 * s, 32 * s, 0, Math.PI * 2);
      ctx.arc(cx + 56 * s, cy - 2 * s, 24 * s, 0, Math.PI * 2);
      ctx.arc(cx + 24 * s, cy + 8 * s, 26 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    const gScreenY = GROUND_Y * scale + camOffsetY;
    ctx.fillStyle = '#5eead4'; ctx.globalAlpha = 0.42;
    ctx.beginPath(); ctx.moveTo(0, gScreenY);
    for (let x = 0; x <= viewW + 120; x += 120) {
      const wx = x + camX * 0.32 * scale;
      const h = 105 + Math.sin(wx * 0.004) * 52 + Math.cos(wx * 0.009) * 30;
      ctx.lineTo(x, gScreenY - h * scale);
    }
    ctx.lineTo(viewW, viewH); ctx.lineTo(0, viewH); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;

    const hillG = ctx.createLinearGradient(0, gScreenY - 120 * scale, 0, gScreenY + 20);
    hillG.addColorStop(0, '#4ade80'); hillG.addColorStop(1, '#16a34a');
    ctx.fillStyle = hillG;
    ctx.beginPath(); ctx.moveTo(0, gScreenY);
    for (let x = 0; x <= viewW + 80; x += 60) {
      const wx = x + camX * 0.58 * scale;
      const h = 46 + Math.sin(wx * 0.0055 + 1.2) * 32 + Math.cos(wx * 0.011) * 16;
      ctx.lineTo(x, gScreenY - h * scale);
    }
    ctx.lineTo(viewW, viewH); ctx.lineTo(0, viewH); ctx.closePath(); ctx.fill();
  }

  function drawWorld() {
    ctx.save();
    const sx = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    const sy = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    ctx.translate(-camX * scale + sx, camOffsetY + sy);
    ctx.scale(scale, scale);

    for (const m of state.motes) {
      const a = 0.25 + 0.35 * Math.sin(state.time * 2.2 + m.ph);
      ctx.fillStyle = `rgba(255,251,210,${a.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(m.x, m.y + Math.sin(state.time + m.ph) * 8, m.r, 0, Math.PI * 2); ctx.fill();
    }

    const soilG = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 220);
    soilG.addColorStop(0, '#a16207'); soilG.addColorStop(0.25, '#854d0e'); soilG.addColorStop(1, '#451a03');
    ctx.fillStyle = soilG; ctx.fillRect(-200, GROUND_Y, WORLD_W + 500, 280);

    const grassG = ctx.createLinearGradient(0, GROUND_Y - 12, 0, GROUND_Y + 24);
    grassG.addColorStop(0, '#86efac'); grassG.addColorStop(0.45, '#22c55e'); grassG.addColorStop(1, '#15803d');
    ctx.fillStyle = grassG; ctx.fillRect(-200, GROUND_Y - 8, WORLD_W + 500, 26);

    const platformWidth = state.platformRight - TOWER_PLATFORM_X;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.roundRect(TOWER_PLATFORM_X, GROUND_Y - 6, platformWidth, 14, 6); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(TOWER_PLATFORM_X + 4, GROUND_Y + 4, platformWidth - 8, 5);

    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath(); ctx.ellipse(SLING_X, GROUND_Y + 2, 42, 9, 0, 0, Math.PI * 2); ctx.fill();

    drawSlingshotBack();
    if (state.bird.phase === 'pulling') drawTrajectory();

    for (const tr of state.bird.trail) {
      ctx.fillStyle = tr.turbo ? 'rgba(255,224,102,0.78)' : 'rgba(255,255,255,0.72)';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const blk of state.blocks) { if (blk.alive) drawBlock(blk); }
    for (const t of state.targets) { if (t.alive) drawTarget(t); }
    drawBird();
    drawSlingshotFront();

    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      else { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    for (const f of state.floats) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.font = '900 22px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(15,23,42,0.75)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSlingshotBack() {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const trunkG = ctx.createLinearGradient(SLING_X - 18, 0, SLING_X + 18, 0);
    trunkG.addColorStop(0, '#92400e'); trunkG.addColorStop(0.5, '#d97706'); trunkG.addColorStop(1, '#78350f');
    ctx.strokeStyle = trunkG; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(SLING_X, GROUND_Y); ctx.lineTo(SLING_X, SLING_Y + 46); ctx.stroke();
    ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(SLING_X, SLING_Y + 48); ctx.quadraticCurveTo(SLING_X + 26, SLING_Y + 24, SLING_X + 22, SLING_Y - 8); ctx.stroke();
    if (state.bird.phase === 'pulling' || state.bird.phase === 'ready') {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(SLING_X + 20, SLING_Y - 6); ctx.lineTo(state.bird.x, state.bird.y + 4); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlingshotFront() {
    ctx.save(); ctx.lineCap = 'round';
    if (state.bird.phase === 'pulling' || state.bird.phase === 'ready') {
      ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.moveTo(SLING_X - 20, SLING_Y - 4); ctx.lineTo(state.bird.x - 10, state.bird.y + 4); ctx.stroke();
    }
    const prongG = ctx.createLinearGradient(SLING_X - 30, 0, SLING_X, 0);
    prongG.addColorStop(0, '#b45309'); prongG.addColorStop(0.55, '#f59e0b'); prongG.addColorStop(1, '#78350f');
    ctx.strokeStyle = prongG; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(SLING_X, SLING_Y + 48); ctx.quadraticCurveTo(SLING_X - 28, SLING_Y + 24, SLING_X - 22, SLING_Y - 6); ctx.stroke();
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(SLING_X - 28, SLING_Y - 4); ctx.lineTo(SLING_X - 15, SLING_Y - 4); ctx.stroke();
    ctx.restore();
  }

  function drawTrajectory() {
    const b = state.bird;
    const vx = (SLING_X - b.x) * LAUNCH_POWER, vy = (SLING_Y - b.y) * LAUNCH_POWER;
    ctx.save();
    for (let i = 1; i <= 18; i++) {
      const t = i * 0.065;
      const px = b.x + vx * t, py = b.y + vy * t + 0.5 * GRAVITY * t * t;
      if (py > GROUND_Y) break;
      const alpha = Math.max(0.12, 0.92 - i * 0.045);
      const r = Math.max(2.6, 6.2 - i * 0.18);
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(14,165,233,${(alpha * 0.7).toFixed(2)})`;
      ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
  }

  function drawBlock(blk) {
    ctx.save();
    ctx.translate(blk.x, blk.y); ctx.rotate(blk.angle);
    const x = -blk.w / 2, y = -blk.h / 2;
    if (blk.mat === 'wood') {
      const g = ctx.createLinearGradient(x, y, x + blk.w, y + blk.h);
      g.addColorStop(0, '#f59e0b'); g.addColorStop(0.5, '#d97706'); g.addColorStop(1, '#92400e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, blk.w, blk.h, 5); ctx.fill();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.fillRect(x + 3, y + 3, blk.w - 6, Math.min(6, blk.h * 0.22));
    } else if (blk.mat === 'glass') {
      const g = ctx.createLinearGradient(x, y, x + blk.w, y + blk.h);
      g.addColorStop(0, 'rgba(224,242,254,0.88)'); g.addColorStop(0.5, 'rgba(56,189,248,0.68)'); g.addColorStop(1, 'rgba(2,132,199,0.75)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, blk.w, blk.h, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + blk.w * 0.55, y + 4); ctx.lineTo(x + 4, y + blk.h * 0.55); ctx.closePath(); ctx.fill();
    } else if (blk.mat === 'stone') {
      const g = ctx.createLinearGradient(x, y, x, y + blk.h);
      g.addColorStop(0, '#cbd5e1'); g.addColorStop(0.5, '#94a3b8'); g.addColorStop(1, '#475569');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, blk.w, blk.h, 5); ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x + 3, y + 3, blk.w - 6, 4);
    } else if (blk.mat === 'tnt') {
      const g = ctx.createLinearGradient(x, y, x, y + blk.h);
      g.addColorStop(0, '#ff6b6b'); g.addColorStop(1, '#dc2626');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, blk.w, blk.h, 8); ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.font = '900 13px Nunito, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TNT', 0, 1);
    }
    if (blk.hp < blk.maxHp * 0.68) {
      ctx.strokeStyle = 'rgba(15,23,42,0.52)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-blk.w * 0.2, -blk.h * 0.25); ctx.lineTo(0, 0); ctx.lineTo(blk.w * 0.22, blk.h * 0.22); ctx.stroke();
    }
    if (blk.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.beginPath(); ctx.roundRect(x, y, blk.w, blk.h, 5); ctx.fill();
    }
    ctx.restore();
  }

  function drawTarget(t) {
    const bob = Math.sin(state.time * 3.8 + t.bobPhase) * 2.5;
    const wob = t.dizzy > 0 ? Math.sin(state.time * 32) * 0.22 : Math.sin(state.time * 2.1 + t.bobPhase) * 0.04;
    ctx.save();
    ctx.translate(t.x, t.y + bob + 4); ctx.rotate(wob);
    const sz = t.r * 1.88;
    if (imgTarget.complete && imgTarget.naturalWidth > 0) ctx.drawImage(imgTarget, -sz / 2, -sz / 2, sz, sz);
    else { ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(0, 0, sz / 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();

    drawTargetCard(t, bob);
  }

  function targetCardHeight() {
    if (state.stage === 0 && !duelTurn) return 80;
    return state.stage === 2 ? 41 : 50;
  }

  function drawTargetCard(t, bob) {
    // The first three towers have different clearances between their roof and pillars.
    const w = TARGET_CARD_WIDTHS[state.stage] ?? 86;
    const h = targetCardHeight();
    const x = t.x - w / 2;
    const y = t.y - h - 6 + bob * 0.45;
    const inset = 4;
    const innerW = w - inset * 2;
    const label = t.word.tr;
    const art = t.artwork;
    const hasArt = art?.complete && art.naturalWidth > 0;

    ctx.save();
    ctx.fillStyle = 'rgba(8,47,73,0.25)';
    ctx.beginPath(); ctx.roundRect(x, y + 2, w, h, 9); ctx.fill();
    ctx.fillStyle = t.dizzy > 0 ? '#dc4448' : '#0578b2';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
    ctx.fillStyle = '#87d5f5';
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 8); ctx.fill();

    ctx.beginPath();
    ctx.roundRect(x + inset, y + inset, innerW, h - inset * 2, 6);
    ctx.clip();
    ctx.fillStyle = hasArt ? '#fff' : '#e3f5fd';
    ctx.fillRect(x + inset, y + inset, innerW, h - inset * 2);

    const fontSize = (state.stage === 0 && !duelTurn ? 15 : 12) * targetTextScale;
    ctx.font = `900 ${fontSize}px Nunito, sans-serif`;
    let lines = [label];
    const textW = innerW - 5;
    if (ctx.measureText(label).width > textW) {
      const middle = Math.ceil(label.length / 2);
      const split = label.lastIndexOf(' ', middle);
      const breakAt = split > 0 ? split : label.indexOf(' ');
      if (breakAt > 0) lines = [label.slice(0, breakAt).trim(), label.slice(breakAt + 1).trim()];
    }
    const lineHeight = fontSize - 2;
    const captionH = lines.length * lineHeight + (lines.length === 2 ? 3 : 5);
    const captionY = hasArt ? y + h - inset - captionH : y + (h - captionH) / 2;
    if (hasArt) {
      const artH = captionY - y - inset;
      const fit = Math.min(innerW / art.naturalWidth, artH / art.naturalHeight);
      const artW = art.naturalWidth * fit;
      const renderedH = art.naturalHeight * fit;
      ctx.drawImage(art, t.x - artW / 2, y + inset + (artH - renderedH) / 2, artW, renderedH);
    }
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(x + inset, captionY, innerW, captionH);
    ctx.fillStyle = '#112b43';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((line, i) => ctx.fillText(line, t.x, captionY + captionH / 2 + (i - (lines.length - 1) / 2) * lineHeight, textW));
    ctx.restore();
  }

  function drawBird() {
    const b = state.bird;
    if (b.phase === 'settled') return;
    ctx.save();
    ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.scale(1 + b.squash * 0.35, 1 - b.squash * 0.25);
    if (b.turboUsed && b.phase === 'flying') {
      const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 48);
      aura.addColorStop(0, 'rgba(255,224,102,0.72)'); aura.addColorStop(0.6, 'rgba(56,189,248,0.35)'); aura.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
    }
    const sz = b.r * 2.55;
    if (imgPapi.complete && imgPapi.naturalWidth > 0) ctx.drawImage(imgPapi, -sz / 2, -sz / 2, sz, sz);
    else { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  let lastTs = 0;
  let roundTime = 75, roundNumber = 1;
  function tickRound(seconds) {
    if (duelTurn || teamEntry || window.dmTeacherPortalMode) return false;
    const nextRound = Math.floor(state.wordsCorrect / 3) + 1;
    if (nextRound > roundNumber) {
      roundNumber = nextRound;
      roundTime = 75;
      showToast('Tur tamamlandı! Tur ' + roundNumber, 'good');
    }
    if (!state.stageCleared && !soloRun?.waiting) roundTime = Math.max(0, roundTime - seconds);
    const whole = Math.ceil(roundTime);
    const display = 'Tur ' + roundNumber + ' · ' + state.wordsCorrect % 3 + '/3 kule · ' + whole + ' sn';
    const hud = root.querySelector('#sfRound');
    hud.hidden=false;
    if (hud.textContent !== display) {hud.textContent=display;hud.toggleAttribute('data-urgent',whole<=10);}
    if (whole === 0) {
      showEndScreen('Süre doldu. ' + (3 - state.wordsCorrect % 3) + ' kule daha gerekiyordu.');
      return true;
    }
    return false;
  }
  function loop(ts) {
    if (!state.active) return;
    rafId = requestAnimationFrame(loop);
    if (state.paused || document.hidden) { lastTs = ts; return; }
    const dt = Math.min(0.032, (ts - (lastTs || ts)) / 1000);
    const elapsed = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    if (tickRound(elapsed)) return;
    if (!duelTurn) stepPhysics(dt);
    else if (duelTurn.fired && duelTurn.steps < DUEL_SHOT_STEPS) {
      const deadline = Math.min(DUEL_SHOT_STEPS, Math.floor((ts - duelTurn.firedAt) / (DUEL_STEP * 1000)));
      while (duelTurn.steps < deadline) {
        stepPhysics(DUEL_STEP);
        duelTurn.steps++;
      }
      if (duelTurn.steps === DUEL_SHOT_STEPS) duelTurn.onScore(state.xp);
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    drawSkyAndHills();
    drawWorld();
    ctx.restore();
  }

  /* ===== SCREENS & LIFECYCLE ===== */
  function showScreen(id) {
    if (!root) return;
    ['sfLaunchScreen', 'sfIntroScreen', 'sfGameScreen', 'sfEndScreen'].forEach(s => {
      root.querySelector('#' + s)?.classList.toggle('sf-hidden', s !== id);
    });
  }

  function showLaunchScreen() {
    ensureOverlay();
    root.hidden = false;
    showScreen('sfLaunchScreen');
    const tick = () => {
      if (isLaunchOpen()) {
        clearInterval(cdInterval);
        syncButtons();
        showScreen('sfIntroScreen');
        return;
      }
      const { d, h, m, s } = launchRemainingParts();
      const pad = v => String(v).padStart(2, '0');
      root.querySelector('#sfCdD').textContent = pad(d);
      root.querySelector('#sfCdH').textContent = pad(h);
      root.querySelector('#sfCdM').textContent = pad(m);
      root.querySelector('#sfCdS').textContent = pad(s);
    };
    tick();
    clearInterval(cdInterval);
    cdInterval = setInterval(tick, 1000);
  }

  function togglePause() {
    if (duelTurn) return requestExit();
    if (!state.active) return;
    state.paused = !state.paused;
    root.querySelector('#sfPauseModal')?.classList.toggle('open', state.paused);
  }

  function soloWords(question, stage) {
    const options = question.options.map((tr, pick) => ({ en: pick === question.correctPick ? question.en : '', tr, pick }));
    const diffLabel = stage < 2 ? 'TEMEL SEVİYE' : stage < 4 ? 'ORTA SEVİYE' : stage < 6 ? 'İLERİ SEVİYE' : 'USTA SEVİYE';
    return { correct: options[question.correctPick], options, diffLabel };
  }

  function soloQueueKey(owner) { return 'dm_sapan_pending:'+owner; }
  function queueSoloAnswer(run, pick) {
    run.waiting = true;
    const answer = { runId: run.id, questionId: run.question.id, pick };
    const key = soloQueueKey(run.owner);
    try {
      const queue = JSON.parse(localStorage.getItem(key) || '[]');
      localStorage.setItem(key, JSON.stringify([...queue.filter(a=>a.runId!==run.id),answer]));
    } catch {}
    void saveSoloAnswer(answer, run.owner, run.token, run);
  }

  async function saveSoloAnswer(answer, owner, token, run, attempt = 0) {
    const id = answer.questionId;
    if (!token || sapanToken() !== token || who() !== owner || pendingSolo.has(id)) return;
    pendingSolo.set(id, true);
    let settled = false;
    try {
      const result = await quotaRequest('sapan-answer', token, answer.runId, answer);
      if (sapanToken() !== token || who() !== owner) return;
      if (!result.ok) {
        if (result.retry) throw Error(result.message);
        settled = true;
        if (run && run === soloRun && run.waiting && !root.hidden) {
          showEndScreen();
          root.querySelector('#sfEndSub').textContent = result.message;
        }
        return;
      }
      settled = true;
      window.dmApplyRewardState?.(result.yo, owner);
      window.dmRewardFx?.result({ xp: result.xp }, 'sapan-solo:'+id);
      if (result.teamPoints) window.dmTeam?.credited(result.teamPoints);
      if (run && run === soloRun && !root.hidden && !duelTurn) {
        run.question = result.question;
        run.waiting = false;
        state.xp += Number(result.xp) || 0;
        updateHud();
      }
    } catch {
      if (run && run === soloRun && !root.hidden && !duelTurn) showToast('XP kaydı bekliyor…', 'info');
    } finally {
      pendingSolo.delete(id);
      if (settled) {
        const key = soloQueueKey(owner);
        try {
          const queue = JSON.parse(localStorage.getItem(key) || '[]');
          const rest = queue.filter(a=>a.questionId!==id);
          if (rest.length) localStorage.setItem(key, JSON.stringify(rest));
          else localStorage.removeItem(key);
        } catch {}
      } else if (sapanToken() === token && who() === owner && navigator.onLine !== false) {
        setTimeout(()=>void saveSoloAnswer(answer, owner, token, run, attempt+1), Math.min(60000, 3000*2**attempt));
      }
    }
  }

  function retrySoloAnswers() {
    const owner = who(), token = sapanToken();
    try {
      const queue = JSON.parse(localStorage.getItem(soloQueueKey(owner)) || '[]');
      queue.forEach(answer=>void saveSoloAnswer(answer, owner, token, answer.runId===soloRun?.id?soloRun:null));
    } catch {}
  }
  window.addEventListener('online', retrySoloAnswers);

  async function quotaRequest(op, token, runId, answer = {}) {
    const response = await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-surf-rewards', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ t: token, op, runId, questionId:answer.questionId, pick:answer.pick, teamTicket:answer.teamTicket }),
      keepalive: op === 'sapan-answer',
      signal: AbortSignal.timeout?.(12000)
    });
    if (response.status >= 500) throw Error('XP kaydı için bağlantı bekleniyor.');
    return response.json();
  }

  function applyQuota(token, access) {
    if (!access.plan || sapanToken()!==token) return;
    if(Number.isFinite(access.energy)&&access.energy>=0){window.genelEnerjiKalan=access.energy;window.headerEnerjiGoster?.(access.energy,window.genelEnerjiMax||25);}
    verifiedPlan = { token, plan: access.plan, pending: null };
    writeQuota({ ...readQuota(), used: access.used, adGrants: access.adGrants });
    syncButtons();
  }

  let quotaStarting = false, teamEntry = false;
  async function startGame() {
    if (quotaStarting || state.active) return;
    ensureAudio();
    soloRun = null;
    if (!window.dmTeacherPortalMode) {
      const token = sapanToken(), epoch = viewEpoch, owner = who(), id = crypto.randomUUID();
      quotaStarting = true;
      try {
        const teamTicket=teamEntry?await window.dmTeam.ticket('premium'):undefined;
        if(sapanToken()!==token||viewEpoch!==epoch||!root||root.hidden)return;
        const access = await quotaRequest('sapan-play', token, id, {teamTicket});
        if (sapanToken() !== token || viewEpoch !== epoch || !root || root.hidden) return;
        applyQuota(token, access);
        if (!access.ok || !access.question) throw Error(access.message || 'Oyun hakkın kontrol edilemedi.');
        soloRun = { id, owner, token, question: access.question, waiting: false };
      } catch (error) {
        if (sapanToken() === token && viewEpoch === epoch) adStatus(error.message);
        return;
      } finally { quotaStarting = false; }
    }
    state.active = true;
    state.paused = false;
    state.stage = 0;
    roundTime = 75;roundNumber = 1;
    root.querySelector('#sfRound').hidden = true;
    state.xp = 0;
    state.wordsCorrect = 0;
    state.blocksSmashed = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.usedWords.clear();
    root.querySelector('#sfPauseModal')?.classList.remove('open');
    root.querySelector('#sfHint')?.classList.remove('fade');
    showScreen('sfGameScreen');
    resize();
    buildStage(0);
    lastTs = 0;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function showEndScreen(reason = '') {
    state.active = false;
    cancelAnimationFrame(rafId);
    syncButtons();
    showScreen('sfEndScreen');
    layoutPlayfield();
    root.querySelector('#sfEndTitle').textContent = state.wordsCorrect >= 5 ? 'Kulelerin Kahramanı!' : state.wordsCorrect >= 2 ? 'Harika Sapan Atışları!' : 'İyi Denemeydi!';
    root.querySelector('#sfEndSub').textContent = `${reason ? reason + ' · ' : ''}${state.wordsCorrect} doğru kelimeyi tam isabetle vurdun!`;
    root.querySelector('#sfEndScore').textContent = `+${state.xp} XP · ${state.wordsCorrect} KELİME`;
    root.querySelector('#sfEndTowers').textContent = state.wordsCorrect;
    root.querySelector('#sfEndBlocks').textContent = state.blocksSmashed;
    root.querySelector('#sfEndStreak').textContent = state.bestStreak;
    sfxWin();
    if (!duelTurn && !window.dmTeacherPortalMode && window.dmGameResult) {
      root.querySelector('#sfEndScreen')?.classList.add('sf-hidden');
      window.dmGameResult.open({
        game: 'sapan',
        tag: teamEntry ? state.wordsCorrect + ' Kule' : 'Tur ' + roundNumber,
        title: state.wordsCorrect >= 5 ? 'KULELERİN KAHRAMANI!' : state.wordsCorrect >= 2 ? 'TAM İSABET!' : 'İYİ DENEMEYDİ!',
        quote: reason || state.wordsCorrect + ' doğru kelimeyi tam isabetle vurdun!',
        stats: [
          { icon: '🏰', value: state.wordsCorrect, label: 'Yıkılan Kule' },
          { icon: '🔥', value: state.bestStreak, label: 'En İyi Seri' },
          { icon: '💥', value: state.blocksSmashed, label: 'Blok' }
        ],
        highlight: {
          icon: '💥',
          title: state.blocksSmashed >= 10 ? 'Kule Yıkıcı' : 'Keskin Nişancı',
          desc: state.blocksSmashed > 0 ? 'Toplam ' + state.blocksSmashed + ' blok parçaladın!' : 'Sapanı ger, doğru hedefi vur!'
        },
        rewards: { xp: state.xp },
        primaryLabel: '🎯 Yeni Atışa Geç',
        onPrimary: () => startGame(),
        closeLabel: 'Oyunlara Dön',
        onClose: () => close()
      });
    }
  }

  async function open(options) {
    if (duelTurn) return;
    teamEntry=options?.team===true;
    ensureOverlay();
    retrySoloAnswers();
    viewEpoch++;
    adStatus('');
    ensureVerifiedPlan();
    root.hidden = false;
    document.body.classList.add('dm-solo-fullstage');
    if (!isLaunchOpen()) {
      showLaunchScreen();
      return;
    }
    if (!(window.masterKelimeHavuzu || []).length && typeof window.dijiKelimeHavuzunuYukle === 'function') {
      try { await window.dijiKelimeHavuzunuYukle(); } catch {}
    }
    syncButtons();
    showScreen('sfIntroScreen');
    const token = sapanToken(), epoch = viewEpoch;
    if (token && !window.dmTeacherPortalMode) {
      try {
        const access = await quotaRequest('sapan-status', token);
        if (sapanToken() === token && viewEpoch === epoch) applyQuota(token, access);
      } catch {}
    }

  }

  function requestExit() {
    if (duelTurn) return duelTurn.onExit();
    if(!state.active)return close();
    const wasPaused=state.paused;if(!wasPaused)togglePause();
    const message=isPremium()?'Bu sapan turu sona erecek. Kazandığın XP hesabına yazılır.':'Başlatılan oyun hakkı kullanılmıştır. Bu tur sona erecek, kazandığın XP hesabına yazılır.';
    const stay=()=>{if(state.active&&!wasPaused&&state.paused)togglePause();};
    if(window.dmConfirmGameExit)return window.dmConfirmGameExit({message,onExit:close,onStay:stay});
    if(window.confirm(message))close();else stay();
  }

  function close() {
    if (duelTurn) {
      duelTurn = null;
      dragging = false;
      root.querySelector('#sfDuelStatus').hidden = true;
      root.classList.remove('sf-online');
      root.querySelector('#sfPauseBtn').ariaLabel = 'Duraklat';
    }
    viewEpoch++;
    soloRun = null;
    state.active = false;
    state.paused = false;
    cancelAnimationFrame(rafId);
    clearInterval(cdInterval);
    if (root) {
      root.hidden = true;
      root.querySelector('#sfPauseModal')?.classList.remove('open');
      root.classList.remove('sf-sideways');
      sideways = false;
    }
    document.body.classList.remove('dm-solo-fullstage');
    window.dmGamesUI?.refresh?.();
  }

  document.addEventListener('dm:login', () => { verifiedPlan = { token: '', plan: '', pending: null }; lastPlanCheck=0; onShelf(); retrySoloAnswers(); });
  document.addEventListener('dm:state', () => { if (root && !root.hidden) { ensureVerifiedPlan(); syncButtons(); } });
  const gamesTab=document.getElementById('tab-aktiviteler');
  const onShelf=()=>{if(gamesTab?.classList.contains('active'))ensureVerifiedPlan();};
  if(gamesTab)new MutationObserver(onShelf).observe(gamesTab,{attributes:true,attributeFilter:['class']});
  onShelf();

  function showDuelTurn(options) {
    if (state.active && !duelTurn) return false;
    ensureOverlay();
    viewEpoch++;
    clearTimeout(toastTimer);
    clearInterval(cdInterval);
    dragging = false;
    soloRun = null;
    duelTurn = { ...options, random: (options.seed ^ options.turn) >>> 0, steps: 0 };
    Object.assign(state, {
      active: true, paused: false, stage: Math.floor(options.turn / 2), xp: 0,
      streak: 0, bestStreak: 0, wordsCorrect: 0, blocksSmashed: 0,
      hitstop: 0, shake: 0, time: 0, pullTick: 0, particles: [], floats: []
    });
    root.hidden = false;
    root.classList.add('sf-online');
    document.body.classList.add('dm-solo-fullstage');
    root.querySelector('#sfPauseBtn').ariaLabel = 'Düellodan çık';
    root.querySelector('#sfPauseModal').classList.remove('open');
    root.querySelector('#sfToast').classList.remove('show');
    const hint = root.querySelector('#sfHint');
    hint.classList.add('fade');
    showScreen('sfGameScreen');
    resize();
    buildStage(state.stage);
    lastTs = 0;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    return true;
  }

  function showDuelStatus(status) {
    if (!duelTurn) return;
    const label = root.querySelector('#sfDuelStatus');
    if (label.textContent !== status) label.textContent = status;
    label.hidden = false;
  }

  function playDuelShot({ dx, dy }) {
    if (!duelTurn || duelTurn.fired) return;
    duelTurn.fired = true;
    duelTurn.firedAt = performance.now();
    const bird = state.bird;
    bird.x = SLING_X - dx;
    bird.y = SLING_Y - dy;
    bird.vx = dx * LAUNCH_POWER;
    bird.vy = dy * LAUNCH_POWER;
    bird.phase = 'flying';
    bird.squash = 0.28;
    state.shotsLeft = 0;
    updateHud();
    sfxLaunch();
    spawnBurst(SLING_X, SLING_Y, '#ffffff', 8, 120, 'circle');
  }

  function retryDuelShot() {
    if (!duelTurn || duelTurn.fired) return;
    duelTurn.sent = false;
    resetBird();
  }

  window.dmSapanFirtinasi = {
    open, close, hasFreeQuota, isPremium, isLaunchOpen, launchLabel, isIrmakAccount,
    showDuelTurn, showDuelStatus, playDuelShot, retryDuelShot,
    closeDuel: () => { if (duelTurn) close(); }
  };
  window.papiSapanFirtinasiAc = open;
})();
