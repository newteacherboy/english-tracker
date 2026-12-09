/* Papi Dalga Sörfü — DijiMedu English 3D Arcade Surfing Word Game */
(() => {
  'use strict';
  if (window.dmDalgaSorfu) return;

  const FALLBACK_OWN = [
    { en: 'science lab', tr: 'fen laboratuvarı' },
    { en: 'conference hall', tr: 'konferans salonu' },
    { en: 'Environment Club', tr: 'Çevre Kulübü' },
    { en: 'experiment', tr: 'deney' },
    { en: 'achievement', tr: 'başarı' },
    { en: 'celebration', tr: 'kutlama' },
    { en: 'invitation', tr: 'davetiye' },
    { en: 'destination', tr: 'varış noktası' },
    { en: 'adventure', tr: 'macera' },
    { en: 'equipment', tr: 'ekipman' },
    { en: 'biography', tr: 'biyografi' },
    { en: 'invention', tr: 'icat' },
    { en: 'habit', tr: 'alışkanlık' },
    { en: 'wildlife', tr: 'yaban hayatı' },
    { en: 'recycling', tr: 'geri dönüşüm' },
    { en: 'forecast', tr: 'hava tahmini' }
  ];
  const FALLBACK_MIX = [
    { en: 'library', tr: 'kütüphane' },
    { en: 'playground', tr: 'oyun alanı' },
    { en: 'canteen', tr: 'kantin' },
    { en: 'notebook', tr: 'defter' },
    { en: 'school bus', tr: 'okul servisi' },
    { en: 'pencil case', tr: 'kalem kutusu' },
    { en: 'homework', tr: 'ev ödevi' },
    { en: 'backpack', tr: 'sırt çantası' },
    { en: 'umbrella', tr: 'şemsiye' },
    { en: 'waterfall', tr: 'şelale' },
    { en: 'compass', tr: 'pusula' },
    { en: 'island', tr: 'ada' },
    { en: 'treasure', tr: 'hazine' },
    { en: 'rainbow', tr: 'gökkuşağı' }
  ];

  const FREE_DAILY_LIMIT = 2;
  let rewardSession=null,rewardAccess=null,startBusy=false,rewardDrain=Promise.resolve(),exitRuns=[],exitPending=false;
  const BASE_SPEED = 0.27;
  const MAX_SPEED = 0.43;
  const ROUND_SECONDS = 14;
  const TIMED_SURF_SECONDS = 60;
  const SURF_TARGET = 5;
  const personalTour = () => !teamEntry && !window.dmTeacherPortalMode;
  let tourTime = TIMED_SURF_SECONDS, tour = 1, firstTourMistake = false;
  function nextSurfTour() {
    if (!personalTour() || state.wordsCaught % SURF_TARGET) return;
    tour++;
    tourTime = TIMED_SURF_SECONDS;
    showToast('Tur tamamlandı! Tur ' + tour, 'good');
  }
  function useSurfMistake(reason) {
    if (!personalTour() || tour !== 1 || firstTourMistake) return false;
    firstTourMistake = true;
    state.streak = 0;
    root.querySelector('#dsStreak').textContent = '0';
    showToast(reason + ' · Son hata hakkın!', 'bad');
    return true;
  }

  const sprites = {};
  for (const [k, src] of [
    ['log', 'premium-assets/dalga-sorfu/river-log.webp'],
    ['palm', 'premium-assets/dalga-sorfu/palm-tree.webp']
  ]) {
    const img = new Image();
    img.src = src;
    sprites[k] = img;
  }

  /* ===== ACCOUNT, QUOTA & MEMBERSHIP HELPERS ===== */
  const who = () => (typeof aktifOgrenciAdi !== 'undefined' ? String(aktifOgrenciAdi || '').trim() : '');
  const accountKey = () => (who() || 'guest').toLocaleLowerCase('tr-TR');
  function istanbulDay() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }
  function isPremium() {
    if (window.dmTeacherPortalMode) return true;
    if (rewardAccess && rewardAccess.token===surfToken() && rewardAccess.owner===who()) return rewardAccess.premium===true;
    try {
      const tier = String(window.dmAndroidPlan?.plan || window.dmSubscription?.plan || window.dmMembership?.plan || window.dmProgression?.status?.()?.membership_tier || window.dmMembershipTier || '').trim().toLowerCase();
      if (tier) return ['premium_pro','premium','diji_premium_pro'].includes(tier);
      if (typeof yo !== 'undefined' && yo?.premium === true) return true;
    } catch {}
    return false;
  }
  function quotaKey() { return 'dm.dalgaSorfu.q.v1:' + encodeURIComponent(accountKey()) + ':' + istanbulDay(); }
  function readQuota() {
    try {
      const d = JSON.parse(localStorage.getItem(quotaKey()) || 'null');
      if (d && Number.isFinite(d.used)) {
        const adGrants = Number.isFinite(d.adGrants) ? Math.max(0, d.adGrants) : (d.adGranted ? 1 : 0);
        return { used: Math.max(0, d.used), adGrants,
          redeemedOffers: Array.isArray(d.redeemedOffers) ? d.redeemedOffers.slice(-20) : [],
          pendingOffer: d.pendingOffer?.id && d.pendingOffer.expiresAt > Date.now() ? d.pendingOffer : null };
      }
    } catch {}
    return { used: 0, adGrants: 0, redeemedOffers: [], pendingOffer: null };
  }
  function writeQuota(q) {
    try { localStorage.setItem(quotaKey(), JSON.stringify(q)); } catch {}
    window.dmGamesUI?.refresh?.();
  }
  function dailyLimit() {
    const current = rewardAccess && rewardAccess.token===surfToken() && rewardAccess.owner===who() ? rewardAccess.plan : null;
    return ['pro','diji_pro'].includes(current || window.dmAndroidPlan?.plan || window.dmSubscription?.plan) ? 5 : FREE_DAILY_LIMIT;
  }
  function freeRemaining() {
    const q = readQuota();
    const totalAllowed = dailyLimit() + (q.adGrants || 0);
    const local=Math.max(0,totalAllowed-q.used);
    return rewardAccess&&rewardAccess.token===surfToken()&&rewardAccess.owner===who()&&!rewardAccess.premium?Math.min(local,Math.max(0,rewardAccess.remaining)):local;
  }
  function canWatchAd() {
    return !isPremium() && freeRemaining() === 0;
  }
  function hasFreeQuota() {
    if (isPremium()) return true;
    return freeRemaining() > 0;
  }

  /* ===== LIVE WORD BANK BUILDER (2:1 STUDENT LEVEL PRIORITY + NO REPEAT) ===== */
  const sessionUsedEn = new Set();
  let levelCycleIndex = 0;
  let lastDistractorTr = '';
  let cachedPools = { owner: '', own: FALLBACK_OWN, mix: FALLBACK_MIX, all: [...FALLBACK_OWN, ...FALLBACK_MIX] };

  function buildPools() {
    const owner = accountKey();
    const raw = Array.isArray(window.masterKelimeHavuzu) ? window.masterKelimeHavuzu : [];
    if (!raw.length) return cachedPools;
    if (cachedPools.owner === owner && cachedPools.all.length > 40) return cachedPools;

    const studentGrade = Number((typeof aktifSinif !== 'undefined' && aktifSinif) || (typeof yo !== 'undefined' && yo?.sinif) || 0);
    const seen = new Set();
    const own = [];
    const mix = [];

    for (const item of raw) {
      const en = String(item?.ingilizce || item?.en || item?.english || '').trim();
      const tr = String(item?.turkce || item?.tr || item?.turkish || '').trim();
      if (!en || !tr || en.length > 26 || tr.length > 26) continue;
      const key = en.toLocaleLowerCase('en');
      if (seen.has(key)) continue;
      seen.add(key);
      const grade = Number(item?.sinif || item?.class_no || 0);
      if (studentGrade >= 1 && studentGrade <= 12 && grade === studentGrade) {
        own.push({ en, tr });
      } else {
        mix.push({ en, tr });
      }
    }

    const finalOwn = own.length >= 6 ? own : FALLBACK_OWN;
    const finalMix = mix.length >= 6 ? mix : FALLBACK_MIX;
    cachedPools = { owner, own: finalOwn, mix: finalMix, all: [...finalOwn, ...finalMix] };
    return cachedPools;
  }

  function drawUnique(pool) {
    for(let n=0;n<12;n++){
      const picked=pool[Math.floor(Math.random()*pool.length)];
      const key=picked.en.toLocaleLowerCase('en');
      if(!sessionUsedEn.has(key)){sessionUsedEn.add(key);return picked;}
    }
    let avail = pool.filter(w => !sessionUsedEn.has(w.en.toLocaleLowerCase('en')));
    if (!avail.length) {
      for (const w of pool) sessionUsedEn.delete(w.en.toLocaleLowerCase('en'));
      avail = pool.slice();
    }
    const picked = avail[Math.floor(Math.random() * avail.length)];
    sessionUsedEn.add(picked.en.toLocaleLowerCase('en'));
    return picked;
  }

  /* ===== SURF-POP AUDIO ENGINE + VOICE DUCKING ===== */
  const MUSIC_LEVEL = 0.095;
  const MUSIC_VOICE_LEVEL = 0.022;
  const MUSIC_EIGHTH_MS = 180;
  let audioCtx = null, muted = false, musicGain = null, musicTimer = null, beatStep = 0, voiceTimer = null, voiceSerial = 0;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      musicGain = audioCtx.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, dur, type = 'sine', vol = 0.2, dest = null, delay = 0) {
    if (muted) return;
    const ac = ensureAudio();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(dest || ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playWaterSplash(strength = 0.14, dur = 0.18) {
    if (muted) return;
    const ac = ensureAudio();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(520, ac.currentTime + dur);
    filter.Q.value = 1.2;
    const g = ac.createGain();
    g.gain.setValueAtTime(strength, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  const SURF_RIFFS = [
    { bass: 110, notes: [329.63, 392, 440, 523.25] },
    { bass: 98, notes: [293.66, 392, 440, 493.88] },
    { bass: 87.31, notes: [261.63, 349.23, 440, 523.25] },
    { bass: 82.41, notes: [246.94, 329.63, 415.30, 493.88] }
  ];
  const SURF_MELODY = [0, 2, -1, 1, 3, -1, 2, 1];
  function playSoftShaker(vol = 0.05) {
    if (muted || !audioCtx || !musicGain) return;
    const len = Math.floor(audioCtx.sampleRate * 0.045);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource(); src.buffer = buf;
    const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
    src.connect(hp); hp.connect(g); g.connect(musicGain);
    src.start();
  }
  function playWarmPluck(freq, dur, vol, delay = 0) {
    if (muted || !audioCtx || !musicGain) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, t);
    lp.frequency.exponentialRampToValueAtTime(420, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp); lp.connect(g); g.connect(musicGain);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  function startMusic() {
    // Arka plan müziği devre dışı; oyun içi efekt sesleri (doğru/yanlış, dalga, bonus) korunur.
    stopMusic();
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (musicGain && audioCtx) { musicGain.gain.cancelScheduledValues(audioCtx.currentTime); musicGain.gain.setTargetAtTime(0,audioCtx.currentTime,.045); }
  }
  function duckMusic(ducked) {
    if (!audioCtx || !musicGain || muted) return;
    musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
    musicGain.gain.setTargetAtTime(!state.running || state.paused ? 0 : ducked ? MUSIC_VOICE_LEVEL : MUSIC_LEVEL, audioCtx.currentTime, 0.08);
  }

  const sfx = {
    carve: () => { playWaterSplash(0.11, 0.13); playTone(440, 0.06, 'sine', 0.08); },
    jump: () => { playWaterSplash(0.16, 0.16); playTone(350, 0.09, 'sine', 0.14); playTone(560, 0.14, 'sine', 0.15, null, 0.05); },
    ramp: () => {
      playWaterSplash(0.22, 0.22);
      playTone(392, 0.10, 'sine', 0.18, null, 0);
      playTone(587, 0.12, 'sine', 0.20, null, 0.06);
      playTone(880, 0.20, 'triangle', 0.20, null, 0.12);
    },
    land: () => { playWaterSplash(0.22, 0.22); },
    good: () => {
      playWaterSplash(0.14, 0.15);
      playTone(523.25, 0.12, 'sine', 0.22, null, 0);
      playTone(659.25, 0.12, 'sine', 0.22, null, 0.07);
      playTone(783.99, 0.16, 'sine', 0.24, null, 0.14);
      playTone(1046.5, 0.25, 'triangle', 0.20, null, 0.21);
    },
    shieldUp: () => {
      playTone(480, 0.10, 'sine', 0.18, null, 0);
      playTone(720, 0.14, 'sine', 0.20, null, 0.06);
      playTone(960, 0.20, 'sine', 0.18, null, 0.13);
    },
    shieldSave: () => {
      playWaterSplash(0.18, 0.18);
      playTone(320, 0.12, 'triangle', 0.16, null, 0);
      playTone(640, 0.18, 'sine', 0.20, null, 0.07);
    },
    hit: () => {
      playWaterSplash(0.25, 0.27);
      playTone(175, 0.16, 'triangle', 0.24);
      playTone(95, 0.24, 'sine', 0.20, null, 0.07);
    },
    wrong: () => {
      playWaterSplash(0.12, 0.16);
      playTone(392, 0.15, 'triangle', 0.22);
      playTone(294, 0.18, 'triangle', 0.22, null, 0.12);
      playTone(196, 0.24, 'sine', 0.18, null, 0.24);
    }
  };

  let surfUtterance = null;
  function stopSurfVoice(deferCancel = false) {
    ++voiceSerial;
    clearTimeout(voiceTimer);
    const prev = surfUtterance;
    surfUtterance = null;
    if (prev && window.dmCurrentUtterance === prev) {
      if (deferCancel) setTimeout(() => { if (window.dmCurrentUtterance === prev) window.speechSynthesis.cancel(); }, 0);
      else window.speechSynthesis.cancel();
    }
    duckMusic(false);
  }
  function speakWord(text) {
    if (muted || !text || !window.SpeechSynthesisUtterance) return;
    stopSurfVoice(true);
    const serial = voiceSerial;
    const current = () => serial === voiceSerial && state.running && !state.paused && !muted;
    // Defer speech slightly off the game-loop collision frame so mobile TTS never stalls animation.
    voiceTimer = setTimeout(() => {
      if (!current()) return;
      const restore = () => {
        if (!current()) return;
        surfUtterance = null;
        duckMusic(false);
      };
      try {
        const line = new window.SpeechSynthesisUtterance(text);
        line.dmSurfPrompt = true;
        line.lang = 'en-US';
        line.rate = .94;
        line.onstart = () => { if (current()) duckMusic(true); };
        line.onend = line.onerror = restore;
        surfUtterance = line;
        window.speechSynthesis.speak(line);
      } catch { restore(); }
    }, 65);
  }

  /* ===== DOM OVERLAY BUILDER (GİRİŞ A + SONUÇ A) ===== */
  let root = null, canvas = null, ctx = null, rafId = 0, toastTimer = 0;
  let touchStartX = 0, touchStartY = 0, touchMoved = false;

  const state = {
    running: false, paused: false, xp: 0, wordsCaught: 0, streak: 0, bestStreak: 0,
    timeLeft: ROUND_SECONDS, elapsed: 0, speed: BASE_SPEED, distance: 0, slope: 0,
    lane: 0, laneX: 0, tilt: 0, jumpY: 0, jumpVy: 0, rampSoar: false, spinAngle: 0, landSquash: 0,
    shieldTime: 0, shakeTime: 0, currentWord: FALLBACK_OWN[0],
    objects: [], palms: [], spray: [], particles: [], floats: [], ripples: [],
    spawnTimer: 0, wrongSinceTarget: 0, spawnsSinceShield: 0, lastLane: 0, lastFrame: 0
  };

  function ensureOverlay() {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.id = 'dmDalgaSorfuOverlay';
    root.hidden = true;
    root.innerHTML = `
      <!-- GİRİŞ A -->
      <section class="ds-screen" id="dsIntroScreen">
        <div class="ds-intro-hero">
          <img src="premium-assets/dalga-sorfu/cover.webp" alt="Papi Dalga Sörfü">
          <div class="ds-hero-badge">
            <b>Papi <span>Dalga Sörfü</span></b>
            <small>Dinle, kaydır, doğru nilüferi yakala</small>
          </div>
          <button type="button" class="ds-close-circle" data-ds-close aria-label="Kapat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="ds-intro-sheet">
          <div class="ds-rules">
            <div class="ds-rule">
              <div class="ds-rule-ico" style="background:#e0f2fe;color:#0284c7">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              </div>
              <div><b>Tek tek gelen kelimeleri yakala</b><small>Kişisel turda 60 saniyede 5 doğru kelime yakala. İlk turda bir hatadan sonra devam edebilirsin.</small></div>
            </div>
            <div class="ds-rule">
              <div class="ds-rule-ico" style="background:#dcfce7;color:#15803d">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 2 4 5v6c0 5.5 3.4 10.6 8 12 4.6-1.4 8-6.5 8-12V5l-8-3z"/></svg>
              </div>
              <div><b>Baloncuk Koruma Kalkanı Topla</b><small>Kalkan seni bir kütük çarpışmasından korur.</small></div>
            </div>
            <div class="ds-rule">
              <div class="ds-rule-ico" style="background:#fef3c7;color:#d97706">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>
              </div>
              <div><b>Rampalardan uç, +5 XP kazan</b><small>Her doğru kelime +5 XP kazandırır!</small></div>
            </div>
          </div>
          <div class="ds-foot">
            <div class="ds-quota-row">
              <span id="dsQuotaLabel">Bugünkü ücretsiz hak</span>
              <strong id="dsQuotaValue">2 / 2</strong>
            </div>
            <button type="button" class="ds-btn-coral ds-shimmer-btn" id="dsStartBtn">
              <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              <span id="dsStartText">Sörfe Başla</span>
            </button>
            <button type="button" class="ds-btn-prem ds-shimmer-btn" id="dsIntroPremBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16 3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5v-2z"/></svg>
              Premium ile Sınırsız Oyna
            </button>
          </div>
        </div>
      </section>

      <!-- GAME SCREEN -->
      <section class="ds-screen ds-hidden" id="dsGameScreen">
        <canvas id="dsCanvas"></canvas>
        <div class="ds-hud">
          <div class="ds-hud-row">
            <div class="ds-hud-pill">
              <svg viewBox="0 0 24 24" fill="#f59e0b"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>
              <div><div class="ds-hud-val" id="dsXp">0</div><div class="ds-hud-lbl">XP</div></div>
            </div>
            <div class="ds-hud-pill">
              <svg viewBox="0 0 24 24" fill="#ef4444"><path d="M12 2c.5 3.5-2 5.5-2 8a4 4 0 0 0 8 0c0-3-2-5-2.5-6.5 2.5 1 5 4.2 5 8A8.5 8.5 0 1 1 6.5 6.2C7.8 4.4 9.8 3 12 2z"/></svg>
              <div><div class="ds-hud-val" id="dsStreak">0</div><div class="ds-hud-lbl">SERİ</div></div>
            </div>
            <div class="ds-hud-pill">
              <svg viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-linecap="round"><path d="M3 12c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/></svg>
              <div><div class="ds-hud-val" id="dsSpeed">1.0×</div><div class="ds-hud-lbl">AKINTI</div></div>
            </div>
            <div class="ds-hud-pill ds-shield" id="dsShieldPill">
              <svg viewBox="0 0 24 24" fill="#06b6d4"><path d="M12 2 4 5v6c0 5.5 3.4 10.6 8 12 4.6-1.4 8-6.5 8-12V5l-8-3z"/></svg>
              <div><div class="ds-hud-val" id="dsShieldTime">12s</div><div class="ds-hud-lbl">KALKAN</div></div>
            </div>
            <div class="ds-spacer"></div>
            <button type="button" class="ds-icon-btn" id="dsMuteBtn" aria-label="Sesi aç/kapat">
              <svg id="dsMuteIco" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
            <button type="button" class="ds-icon-btn" id="dsPauseBtn" aria-label="Duraklat">
              <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>
            </button>
          </div>
          <div class="ds-word-banner">
            <div class="ds-timer-ring">
              <svg width="46" height="46" viewBox="0 0 46 46">
                <circle cx="23" cy="23" r="19" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="4"/>
                <circle id="dsTimerArc" cx="23" cy="23" r="19" fill="none" stroke="#ffe066" stroke-width="4" stroke-linecap="round" stroke-dasharray="119.38" stroke-dashoffset="0"/>
              </svg>
              <div class="ds-timer-txt"><b id="dsTimer">14</b><small>sn</small></div>
            </div>
            <div class="ds-word-center">
              <div id="dsTour" class="dm-round-hud" hidden></div><div class="ds-word-sub" id="dsWordSub">SEVİYEN · DOĞRU NİLÜFERİ YAKALA</div>
              <div class="ds-word-main" id="dsWord">science lab</div>
            </div>
            <button type="button" class="ds-speak-btn" id="dsSpeakBtn" aria-label="Tekrar dinle">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
          <div class="ds-toast" id="dsToast">+1 XP · Harika!</div>
        </div>
        <div class="ds-hint" id="dsHint">Kaydır: ← → Akıntı Değiştir · ↑ Zıpla · Kalkan Topla!</div>
        <div class="ds-modal" id="dsPauseModal">
          <div class="ds-modal-card">
            <h3>Sörf Duraklatıldı</h3>
            <p>Hazır olduğunda kaldığın dalgadan devam et.</p>
            <div style="display:grid;gap:9px">
              <button type="button" class="ds-btn-coral ds-shimmer-btn" id="dsResumeBtn">Devam Et</button>
              <button type="button" class="ds-btn-secondary" id="dsQuitBtn">Oyundan Çık</button>
            </div>
          </div>
        </div>
      </section>

      <!-- SONUÇ A -->
      <section class="ds-screen ds-hidden" id="dsEndScreen">
        <div class="ds-end-inner">
          <div class="ds-end-top">
            <span class="ds-end-tag">PAPİ DALGA SÖRFÜ</span>
            <button type="button" class="ds-end-close" data-ds-close aria-label="Kapat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <img class="ds-end-mascot" src="premium-assets/dalga-sorfu/papi-end.webp" alt="Tatlı Sörfçü Papi">
          <h2 class="ds-end-title" id="dsEndTitle">Harika sörf yaptın!</h2>
          <p class="ds-end-sub" id="dsEndSub">Yeni kelimeler yakaladın!</p>
          <div class="ds-gold-card">
            <small>KAZANDIĞIN SKOR</small>
            <strong id="dsEndScore">+0 XP · 0 PUAN</strong>
          </div>
          <div class="ds-stats-grid">
            <div class="ds-stat-box"><b id="dsEndWords">0</b><small>Kelime</small></div>
            <div class="ds-stat-box"><b id="dsEndDur">0 sn</b><small>Süre</small></div>
            <div class="ds-stat-box"><b id="dsEndStreak">0</b><small>En İyi Seri</small></div>
          </div>
          <div class="ds-end-actions">
            <button type="button" class="ds-btn-coral ds-shimmer-btn" id="dsReplayBtn">
              <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              <span id="dsReplayText">Tekrar Sörf Yap</span>
            </button>
            <button type="button" class="ds-btn-prem ds-shimmer-btn" id="dsEndPremBtn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16 3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5v-2z"/></svg>
              Premium ile Sınırsız Oyna
            </button>
          </div>
        </div>
      </section>

      <!-- ÖDÜLLÜ REKLAM MODALI (Web / Yedek) -->
      <div class="ds-modal" id="dsAdModal">
        <div class="ds-modal-card">
          <h3>Ödüllü Reklam</h3>
          <p>Kısa reklam tamamlanınca yeni sörf hakkın açılacak.</p>
          <div class="ds-ad-bar"><div class="ds-ad-fill" id="dsAdFill"></div></div>
          <small style="font-weight:800;color:#536885" id="dsAdCd">3 sn kaldı</small>
        </div>
      </div>
    `;
    document.body.append(root);
    canvas = root.querySelector('#dsCanvas');
    ctx = canvas.getContext('2d');

    root.querySelectorAll('[data-ds-close]').forEach(b => b.onclick = requestExit);
    root.querySelector('#dsStartBtn').onclick = handlePlayClick;
    root.querySelector('#dsReplayBtn').onclick = handlePlayClick;
    for (const id of ['dsStartBtn','dsReplayBtn']) {
      const status = document.createElement('p');
      status.className = 'ds-ad-status'; status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
      status.hidden = true; root.querySelector('#'+id).after(status);
    }
    const openPlans = () => {
      close();
      if (window.DMSatis?.planlar) window.DMSatis.planlar('premium-oyunlar', 'premium_pro');
      else if (window.dmAndroidBilling?.open) window.dmAndroidBilling.open('premium-oyunlar');
      else window.magazaAc?.();
    };
    root.querySelector('#dsIntroPremBtn').onclick = openPlans;
    root.querySelector('#dsEndPremBtn').onclick = openPlans;
    root.querySelector('#dsPauseBtn').onclick = togglePause;
    root.querySelector('#dsResumeBtn').onclick = togglePause;
    root.querySelector('#dsQuitBtn').onclick = requestExit;
    root.querySelector('#dsSpeakBtn').onclick = () => speakWord(state.currentWord.en);
    root.querySelector('#dsMuteBtn').onclick = () => {
      muted = !muted;
      if (muted) {
        if (musicGain && audioCtx) { musicGain.gain.cancelScheduledValues(audioCtx.currentTime); musicGain.gain.setTargetAtTime(0,audioCtx.currentTime,0.04); }
        stopSurfVoice();
      } else { ensureAudio(); duckMusic(false); if (state.running && !state.paused) speakWord(state.currentWord.en); }
      root.querySelector('#dsMuteIco').style.opacity = muted ? '0.4' : '1';
    };

    canvas.addEventListener('pointerdown', e => { touchStartX = e.clientX; touchStartY = e.clientY; touchMoved = false; });
    canvas.addEventListener('pointermove', e => {
      if (touchMoved || !touchStartX) return;
      const dx = e.clientX - touchStartX, dy = e.clientY - touchStartY;
      if (Math.abs(dx) > 26 || Math.abs(dy) > 26) {
        touchMoved = true;
        if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
        else if (dy < -24) triggerJump();
      }
    });
    canvas.addEventListener('pointerup', e => {
      if (!touchMoved && touchStartX && state.running && !state.paused) {
        const r = canvas.getBoundingClientRect(), x = (e.clientX-r.left)/r.width;
        const target = x < 1/3 ? -1 : x > 2/3 ? 1 : 0;
        if (target !== state.lane) moveLane(target-state.lane);
      }
      touchStartX = 0;
    });
    canvas.addEventListener('pointercancel', () => { touchStartX = 0; touchMoved = false; });
    return root;
  }

  function syncButtons() {
    if (!root) return;
    const prem = isPremium();
    const rem = freeRemaining();
    const pending = readQuota().pendingOffer;
    const qLbl = root.querySelector('#dsQuotaLabel');
    const qVal = root.querySelector('#dsQuotaValue');
    const sBtn = root.querySelector('#dsStartBtn');
    const sTxt = root.querySelector('#dsStartText');
    const rBtn = root.querySelector('#dsReplayBtn');
    const rTxt = root.querySelector('#dsReplayText');

    sBtn.disabled = rBtn.disabled = adBusy || startBusy;
    root.querySelector('#dsIntroPremBtn').hidden = prem;
    root.querySelector('#dsEndPremBtn').hidden = prem;

    if (prem) {
      qLbl.textContent = 'Üyelik durumu';
      qVal.textContent = 'Sınırsız Hak';
      sBtn.classList.remove('ds-ad-mode'); sTxt.textContent = 'Sörfe Başla';
      rBtn.classList.remove('ds-ad-mode'); rTxt.textContent = 'Tekrar Sörf Yap';
    } else if (rem > 0) {
      qLbl.textContent = dailyLimit() === 5 ? 'Bugünkü Pro hakkın' : 'Bugünkü ücretsiz hak';
      qVal.textContent = `${rem} / ${dailyLimit()}`;
      sBtn.classList.remove('ds-ad-mode'); sTxt.textContent = 'Sörfe Başla';
      rBtn.classList.remove('ds-ad-mode'); rTxt.textContent = 'Tekrar Sörf Yap';
    } else {
      qLbl.textContent = dailyLimit() === 5 ? 'Bugünkü Pro hakkın' : 'Bugünkü ücretsiz hak';
      qVal.textContent = `0 / ${dailyLimit()}`;
      sBtn.classList.add('ds-ad-mode'); sTxt.textContent = pending ? 'Oyun hakkını kontrol et' : 'Reklam İzle · +1 Hak';
      rBtn.classList.add('ds-ad-mode'); rTxt.textContent = pending ? 'Oyun hakkını kontrol et' : 'Reklam İzle · +1 Hak';
    }
  }

  let adBusy = false, viewEpoch = 0, teamEntry = false;
  const surfToken = () => localStorage.getItem('ing_token') || '';
  const practiceOnly=()=>window.dmTeacherPortalMode||window.dmGuestMode||window.dmAndroidIsTeacher?.()||['teacher','dijimedu_demo'].includes(who().toLowerCase())||typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci;
  const rewardURL='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-surf-rewards';
  async function rewardCall(op,token,payload={},attempts=1){
    let error;
    for(let i=0;i<attempts;i++){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
      try{
        const r=await fetch(rewardURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({t:token,op,...payload}),signal:controller.signal});
        const d=await r.json();
        if(!r.ok){if(r.status<500)return d;throw Error(d.message||'Sunucu yanıt vermedi.');}
        return d;
      }catch(e){error=e}finally{clearTimeout(timer)}
    }
    throw error||Error('Bağlantı sorunu.');
  }
  function updateRewardAccess(d,token,owner,syncLocal=true){
    if(surfToken()!==token||who()!==owner||!d||typeof d.premium!=='boolean')return;
    if(Number.isFinite(d.energy)&&d.energy>=0){window.genelEnerjiKalan=d.energy;window.headerEnerjiGoster?.(d.energy,window.genelEnerjiMax||25);}
    rewardAccess={token,owner,premium:d.premium,plan:d.plan,remaining:Number(d.remaining)||0};
    if(syncLocal&&!d.premium){const q=readQuota();q.used=Math.max(q.used,Number(d.used)||0);q.adGrants=Math.max(q.adGrants,Number(d.adGrants)||0);writeQuota(q);}
  }
  async function refreshRewardAccess(){
    if(practiceOnly()||!surfToken())return;
    const token=surfToken(),owner=who();
    try{const d=await rewardCall('status',token);if(d.ok&&surfToken()===token&&who()===owner){updateRewardAccess(d,token,owner);syncButtons()}}catch{}
  }
  function finishRewardSession(){
    const ses=rewardSession;rewardSession=null;
    if(!ses)return null;
    ses.closed=true;
    rewardDrain=(ses.settled||Promise.resolve()).then(()=>rewardCall('finish',ses.token,{runId:ses.runId})).then(d=>{if(d?.ok&&d.runId===ses.runId)ses.confirmedXp=Math.max(ses.confirmedXp,Number(d.runXp)||0);}).catch(()=>{});
    return ses;
  }
  function receiveQuestions(ses,data){
    for(const question of [data.question,...(data.questions||[])]){
      if(!question?.id||!Number.isInteger(question.correctPick)||!Array.isArray(question.options))continue;
      if(ses.answered.has(question.id)||ses.question?.id===question.id||ses.questions.some(q=>q.id===question.id))continue;
      ses.questions.push(question);
    }
    if(ses.waiting&&ses.questions.length&&rewardSession===ses&&state.running){
      ses.question=ses.questions.shift();ses.waiting=false;nextWord(true);
    }
  }
  function showCorrectCatch(){
    state.wordsCaught++;state.streak++;state.bestStreak=Math.max(state.bestStreak,state.streak);
    root.querySelector('#dsStreak').textContent=state.streak;
    const rect=canvas.getBoundingClientRect(),p=project(state.laneX,.12,rect.width,rect.height);
    sfx.good();spawnBurst(p.x,p.y-35,'#ffe066',18);emitBoardSpray(p.x,p.y,p.scale,2.2,0);
    showToast('Doğru!','good');
    nextSurfTour();
  }
  function verifyCatch(obj){
    const ses=rewardSession,question=ses?.question;
    if(!ses||ses.waiting||!question||obj.question!==question||ses.answered.has(question.id))return;
    obj.hit=true;
    const correct=obj.pick===question.correctPick;
    if (!correct && useSurfMistake('Yanlış kelime')) {
      sfx.wrong();
      return;
    }
    ses.answered.add(question.id);
    // Presentation is immediate. XP is updated only from the ordered server replies.
    if(correct){
      showCorrectCatch();
      ses.question=ses.questions.shift()||null;
      if(ses.question)nextWord(true);
      else{
        ses.waiting=true;root.querySelector('#dsWordSub').textContent='DOĞRU! YENİ KELİME HAZIRLANIYOR…';
      }
    }else sfx.wrong();
    ses.pending=true;ses.pendingCount++;
    const previous=ses.settled;
    ses.settled=(async()=>{
      try{
        await previous;
        if(ses.failed)return;
        const data=await rewardCall('answer',ses.token,{runId:ses.runId,questionId:question.id,pick:obj.pick},2);
        if(surfToken()!==ses.token||who()!==ses.owner)return;
        if(!data.ok||data.correct!==correct)throw Error(data.message||'Cevap kaydedilemedi.');
        ses.confirmedXp=Number(data.runXp)||0;
        if(data.teamPoints)window.dmTeam?.credited(data.teamPoints);
        if(data.yo)window.dmApplyRewardState?.(data.yo,ses.owner);
        if(rewardSession===ses&&state.running){
          state.xp=ses.confirmedXp;root.querySelector('#dsXp').textContent=state.xp;
          receiveQuestions(ses,data);
        }
      }catch{
        ses.failed=true;
        if(rewardSession===ses&&state.running)endGame('Bağlantı kesildi. Onaylanan XP hesabında korundu.');
      }finally{
        ses.pendingCount--;ses.pending=ses.pendingCount>0;
      }
    })();
    if(!correct)endGame('Yanlış kelime! Doğrusu: '+question.options[question.correctPick]);
    return ses.settled;
  }
  function adStatus(message='') {
    root?.querySelectorAll('.ds-ad-status').forEach(el => { el.textContent=message; el.hidden=!message; });
  }
  async function surfOffer(op, owner, offerId) {
    if (!owner || surfToken() !== owner) throw Error('Öğrenci oturumun değişti. Yeniden giriş yap.');
    const url = typeof apiURL === 'string' && /diji-api/.test(apiURL)
      ? apiURL.replace(/diji-api.*$/,'premium-games')
      : 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/premium-games';
    const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),15000);
    try {
      const r = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({t:owner,game:'dalga-sorfu',op,...(offerId?{offerId}:{})}),signal:controller.signal});
      const d = await r.json();
      if (surfToken()!==owner) throw Error('Öğrenci oturumun değişti.');
      if (!r.ok || d.ok===false) throw Error(d.mesaj||'Sörf hakkı doğrulanamadı.');
      return d;
    } finally { clearTimeout(timer); }
  }
  async function watchRewardedAdThenPlay() {
    if (adBusy || !root || root.hidden || isPremium()) return;
    const owner=surfToken(), key=quotaKey(), epoch=viewEpoch;
    const sameAccount=()=>surfToken()===owner&&quotaKey()===key;
    const active=()=>sameAccount()&&viewEpoch===epoch&&!root.hidden;
    if (!owner||window.dmGuestMode||window.dmAndroidIsTeacher?.()) { adStatus('Ödüllü reklam için öğrenci hesabına giriş yap.'); return; }
    adBusy=true;
    syncButtons();
    let offer=readQuota().pendingOffer, completed=!!offer;
    const status=message=>{if(active())adStatus(message);};
    try {
      if (!offer) {
        const native=typeof window.dmAndroidAds?.show==='function';
        const legacy=typeof window.DijiReklam?.oyunReklamiIzle==='function'&&window.DijiReklam.reklamGosterilsinMi?.();
        if (!native&&!legacy) throw Error('Ödüllü reklam destekli mobil uygulamada kullanılabilir.');
        if (native&&(window.dmAndroidPlacements?.rewardEnabled?.()===false||window.dmAndroidPlacements?.rewardAllowed?.('energy')===false)) throw Error('Ödüllü reklam şu anda kullanılamıyor veya günlük reklam hakkın doldu.');
        status('Reklam hazırlanıyor…');
        const prepared=await surfOffer('ad-prepare',owner);
        if(!active())return;
        if(!prepared.offerId)throw Error('Reklam teklifi oluşturulamadı.');
        offer={id:prepared.offerId,expiresAt:Date.now()+15*60*1000};
        // The server-side offer authorizes a play ad even when energy is full.
        const result=native?await window.dmAndroidAds.show('energy'):await window.DijiReklam.oyunReklamiIzle(offer.id);
        if(!sameAccount())return;
        if(result?.test)throw Error('Test reklamları oyun hakkı kazandırmaz.');
        if(!result?.completed)throw Error('Reklam tamamlanmadı. Tekrar deneyebilirsin.');
        completed=true;
        const q=readQuota();q.pendingOffer=offer;writeQuota(q);
        if(typeof result.energy==='number'){window.genelEnerjiKalan=result.energy;window.headerEnerjiGoster?.(result.energy,window.genelEnerjiMax||25);}
      }
      status('Reklam ödülü doğrulanıyor…');
      const d=await surfOffer('ad-redeem',owner,offer.id);
      if(!sameAccount())return;
      if(!d.claimed){status('Ödül henüz doğrulanmadı. Oyun hakkını tekrar kontrol edebilirsin.');return;}
      const q=readQuota();
      if(!q.redeemedOffers.includes(offer.id)){q.redeemedOffers.push(offer.id);q.adGrants++; }
      q.pendingOffer=null;writeQuota(q);
      if(active()){await refreshRewardAccess();if(active()){adStatus();if(freeRemaining()>0)void startGame();}}
    }catch(e){
      if(completed&&offer&&sameAccount()){const q=readQuota();q.pendingOffer=offer;writeQuota(q);}
      status(e?.message||'Reklam şu anda açılamadı. Tekrar deneyebilirsin.');
    }finally{adBusy=false;syncButtons();}
  }

  function handlePlayClick() {
    if(adBusy || startBusy || state.running) return;
    if (!muted) ensureAudio(); // unlock audio from the actual Play gesture before an async ad
    if (isPremium() || freeRemaining() > 0) {adStatus();startGame();}
    else void watchRewardedAdThenPlay();
  }

  function showToast(msg, kind = 'good') {
    const el = root?.querySelector('#dsToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'ds-toast show ' + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1450);
  }

  const buoyArt = new Map();

  function buoyArtwork(text,en) {
    const key = JSON.stringify([en || '', text]);
    if (!buoyArt.has(key)) {
      if (buoyArt.size >= 48) buoyArt.delete(buoyArt.keys().next().value);
      const art = new Image();
      art.decoding = 'async';
      buoyArt.set(key, art);
      const pool = window.DMWordImagePool;
      const path = en ? pool?.resolve(en,text,256) : pool?.resolveTranslation(text,256);
      path?.then(src => { if(src) art.src = src; }).catch(() => {});
    }
    return buoyArt.get(key);
  }

  function nextWord(announce = true) {
    if(rewardSession?.question){
      const q=rewardSession.question;state.currentWord={en:q.en,tr:''};state.timeLeft=ROUND_SECONDS;
      rewardSession.options=q.options.map((text,pick)=>({text,pick,art:buoyArtwork(text,pick===q.correctPick?q.en:null)}));
      rewardSession.nextOption=0;rewardSession.spawnCount=0;
      state.spawnTimer=Math.min(state.spawnTimer,.18);
      root.querySelector('#dsWord').textContent=q.en;
      root.querySelector('#dsWordSub').textContent='DOĞRU NİLÜFERİ YAKALA';
      if(announce)speakWord(q.en);
      return;
    }
    const pools = buildPools();
    const useOwn = (levelCycleIndex % 3) < 2;
    levelCycleIndex++;
    state.currentWord = useOwn ? drawUnique(pools.own) : drawUnique(pools.mix);
    buoyArtwork(state.currentWord.tr,state.currentWord.en);
    state.timeLeft = ROUND_SECONDS;
    state.wrongSinceTarget = 0;
    if (root) {
      root.querySelector('#dsWord').textContent = state.currentWord.en;
      root.querySelector('#dsWordSub').textContent = useOwn ? 'SEVİYEN · DOĞRU NİLÜFERİ YAKALA' : 'KARMA HAVUZ · DOĞRU NİLÜFERİ YAKALA';
    }
    if (announce) speakWord(state.currentWord.en);
  }

  function pickDistractor(excludeTr) {
    const pools = buildPools();
    let chosen = pools.all[Math.floor(Math.random()*pools.all.length)];
    if(chosen.tr===excludeTr || chosen.tr===lastDistractorTr){
      const options=pools.all.filter(w=>w.tr!==excludeTr && w.tr!==lastDistractorTr);
      if(options.length)chosen=options[Math.floor(Math.random()*options.length)];
    }
    lastDistractorTr = chosen.tr;
    return chosen;
  }

  function pickVariedLane() {
    const opts = [-1, 0, 1].filter(l => l !== state.lastLane);
    const chosen = Math.random() < 0.78 ? opts[Math.floor(Math.random() * opts.length)] : state.lastLane;
    state.lastLane = chosen;
    return chosen;
  }

  function spawnNextSingle() {
    const lane = pickVariedLane();
    state.spawnsSinceShield++;
    if(rewardSession?.question){
      const ses=rewardSession, n=ses.spawnCount++;
      // Show every choice before interleaving obstacles and repeating choices.
      if(ses.nextOption<ses.options.length||n%2===0){
        const o=ses.options[ses.nextOption++%ses.options.length];
        state.objects.push({type:'buoy',lane,z:1.05,text:o.text,art:o.art,pick:o.pick,question:ses.question,hit:false});return;
      }
      if(state.shieldTime<=0&&state.spawnsSinceShield>=4){state.spawnsSinceShield=0;state.objects.push({type:'shield',lane,z:1.04,hit:false});}
      else state.objects.push({type:Math.random()<.55?'ramp':'log',lane,z:1.04,hit:false});
      return;
    }
    const targetActive = state.objects.some(o => o.type === 'buoy' && o.correct && !o.hit && o.z > 0.25);

    if (!targetActive && (state.wrongSinceTarget >= 2 || (state.wrongSinceTarget >= 1 && Math.random() < 0.52))) {
      state.wrongSinceTarget = 0;
      state.objects.push({ type: 'buoy', lane, z: 1.05, text: state.currentWord.tr, art: buoyArtwork(state.currentWord.tr,state.currentWord.en), question: state.currentWord, correct: true, hit: false });
      return;
    }

    // Regularly spawn the water Bubble Protection Bonus so Papi can collect it!
    if (state.shieldTime <= 0 && state.spawnsSinceShield >= 5 && Math.random() < 0.55) {
      state.spawnsSinceShield = 0;
      state.objects.push({ type: 'shield', lane, z: 1.04, hit: false });
      return;
    }

    const roll = Math.random();
    if (roll < 0.48) {
      state.wrongSinceTarget++;
      const word = pickDistractor(state.currentWord.tr);
      state.objects.push({ type: 'buoy', lane, z: 1.05, text: word.tr, art: buoyArtwork(word.tr,word.en), question: state.currentWord, correct: false, hit: false });
    } else if (roll < 0.68) {
      state.objects.push({ type: 'ramp', lane, z: 1.04, hit: false });
    } else if (roll < 0.88) {
      state.objects.push({ type: 'log', lane, z: 1.04, hit: false });
    } else if (state.shieldTime <= 0) {
      state.spawnsSinceShield = 0;
      state.objects.push({ type: 'shield', lane, z: 1.04, hit: false });
    } else {
      state.wrongSinceTarget++;
      const word = pickDistractor(state.currentWord.tr);
      state.objects.push({ type: 'buoy', lane, z: 1.05, text: word.tr, art: buoyArtwork(word.tr,word.en), question: state.currentWord, correct: false, hit: false });
    }
  }

  function initPalms() {
    state.palms = [];
    for (let i = 0; i < 18; i++) {
      state.palms.push({ side: i % 2 === 0 ? -1 : 1, z: i / 18, offset: 0.22 + Math.random() * 0.34, scale: 0.85 + Math.random() * 0.35 });
    }
  }

  function computeTargetSlope(elapsed) {
    const t = elapsed % 26;
    if (t < 11) return 0;
    if (t < 18) return 0.9;
    return -1.0;
  }

  function project(lanePos, z, w, h) {
    const horizonY = h * 0.36;
    const bottomY = h * 0.99;
    const persp = Math.pow(Math.max(0, Math.min(1, 1 - z)), 1.62);
    const riverHalfBottom = Math.min(w * 0.48, 220);
    const riverHalfTop = Math.min(w * 0.085, 42);
    const riverHalf = riverHalfTop + (riverHalfBottom - riverHalfTop) * persp;
    const pitchY = 0;
    const y = horizonY + (bottomY - horizonY) * persp + pitchY;
    const x = w * 0.5 + lanePos * (riverHalf * 0.63);
    const scale = 0.17 + 0.94 * persp;
    return { x, y, riverHalf, scale, persp, horizonY };
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function emitBoardSpray(px, py, scale, intensity = 1, carveDir = 0) {
    const speedRatio = state.speed / BASE_SPEED;
    const count = Math.round((2 + speedRatio * 1.6) * intensity);
    if (state.spray.length > 170 && intensity <= 1) return;
    for (let i = 0; i < count; i++) {
      const side = carveDir !== 0 ? -carveDir : (Math.random() < 0.5 ? -1 : 1);
      const isDroplet = Math.random() < 0.54;
      const spreadX = side * (20 + Math.random() * 68 * intensity) + (Math.random() - 0.5) * 20;
      const shootY = isDroplet ? (-32 - Math.random() * 72 * intensity) : (48 + Math.random() * 60 * speedRatio);
      state.spray.push({
        x: px + (Math.random() - 0.5) * 24 * scale, y: py + (12 + Math.random() * 8) * scale,
        vx: spreadX * scale, vy: shootY * scale,
        r: (isDroplet ? (2.0 + Math.random() * 3.0) : (4.2 + Math.random() * 5.8)) * scale,
        grow: isDroplet ? 0 : 18 * scale, gravity: isDroplet ? 340 : 58, droplet: isDroplet,
        color: isDroplet ? (Math.random() < 0.55 ? '#ffffff' : '#bae6fd') : 'rgba(255,255,255,0.88)',
        life: isDroplet ? (0.30 + Math.random() * 0.22) : (0.34 + Math.random() * 0.20), maxLife: 0.52
      });
    }
  }

  function spawnBurst(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 75 + Math.random() * 150;
      state.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 70,
        size: 3.5 + Math.random() * 4.5, color, life: 0.52 + Math.random() * 0.26, maxLife: 0.75
      });
    }
  }

  /* ===== REAR-VIEW ANIMATED 3D PAPI ON SURFBOARD ===== */
  function drawAnimated3DPapi(c, x, y, scale, tilt, jumpY, phase, hasShield) {
    c.save();
    if (jumpY < 10) {
      const wakeAlpha = Math.max(0, 1 - jumpY / 10);
      const speedBoost = 0.8 + (state.speed / BASE_SPEED) * 0.45;
      const wOff = Math.sin(phase * 3.2) * 3.2 * scale;
      c.save(); c.globalAlpha = 0.42 * wakeAlpha;
      const wg = c.createLinearGradient(x, y, x, y + 66 * scale);
      wg.addColorStop(0, 'rgba(255,255,255,0.94)'); wg.addColorStop(0.55, 'rgba(186,230,253,0.45)'); wg.addColorStop(1, 'rgba(186,230,253,0)');
      c.fillStyle = wg;
      c.beginPath();
      c.moveTo(x - 16 * scale, y + 6 * scale); c.lineTo(x + 16 * scale, y + 6 * scale);
      c.lineTo(x + (54 * speedBoost) * scale - wOff, y + 66 * scale); c.lineTo(x - (54 * speedBoost) * scale + wOff, y + 66 * scale);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(237,253,248,0.64)'; c.lineWidth = 2.7 * scale; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - 14 * scale, y + 8 * scale); c.quadraticCurveTo(x - 32 * scale, y + 32 * scale, x - 52 * scale + wOff, y + 58 * scale);
      c.moveTo(x + 14 * scale, y + 8 * scale); c.quadraticCurveTo(x + 32 * scale, y + 32 * scale, x + 52 * scale - wOff, y + 58 * scale);
      c.stroke(); c.restore();
    }

    const sh = Math.max(0.36, 1 - jumpY * 0.0036);
    c.fillStyle = 'rgba(6, 40, 66, 0.30)';
    c.beginPath(); c.ellipse(x, y + 12 * scale, 42 * scale * sh, 12 * scale * sh, 0, 0, Math.PI * 2); c.fill();

    const waveBob = jumpY > 1 ? 0 : Math.sin(phase * 2.8) * 3.2 * scale;
    const sx = 1 + state.landSquash * 0.16, sy = 1 - state.landSquash * 0.14;
    const breathe = Math.sin(phase * 3.5) * 0.025, airborne = jumpY > 5;

    c.translate(x, y - jumpY * scale - waveBob);
    c.rotate(tilt * 0.24 + state.spinAngle);
    c.scale(scale * sx, scale * sy);

    // 3D Glossy Coral & Gold Surfboard
    c.save(); c.rotate(tilt * 0.14);
    c.fillStyle = '#9f1d2c'; c.beginPath(); c.ellipse(0, 10, 38, 13, 0, 0, Math.PI * 2); c.fill();
    const bg = c.createLinearGradient(-34, -4, 34, 14);
    bg.addColorStop(0, '#ff6b7a'); bg.addColorStop(0.5, '#e53e4f'); bg.addColorStop(1, '#c52737');
    c.fillStyle = bg; c.strokeStyle = '#fff'; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(0, 6, 37, 12.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#f5b92a'; c.beginPath(); c.ellipse(0, 6, 26, 4.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.42)'; c.beginPath(); c.ellipse(-10, 2.5, 16, 2.4, -0.05, 0, Math.PI * 2); c.fill();
    c.restore();

    // Wagging Tail
    const tailWag = Math.sin(phase * 4.5) * 0.16 - tilt * 0.25;
    c.save(); c.translate(0, -10); c.rotate(tailWag);
    c.fillStyle = '#0284c7';
    c.beginPath(); c.moveTo(-10, -2); c.quadraticCurveTo(-14, 12, -5, 16); c.lineTo(0, 12); c.lineTo(5, 16); c.quadraticCurveTo(14, 12, 10, -2); c.closePath(); c.fill();
    c.restore();

    // Feet
    const kneeFlex = Math.sin(phase * 2.8) * 1.5;
    c.fillStyle = '#f59e0b'; c.strokeStyle = '#b45309'; c.lineWidth = 1.6;
    for (const fx of [-11, 11]) { c.beginPath(); c.ellipse(fx, 2 + kneeFlex * 0.4, 8.5, 4.5, fx < 0 ? -0.15 : 0.15, 0, Math.PI * 2); c.fill(); c.stroke(); }

    // Flapping Wings
    const flapSpeed = airborne ? 11 : 4.2, flapAmp = airborne ? 0.52 : 0.22;
    const drawWing = (side, angle) => {
      c.save(); c.translate(side * 24, -30 + kneeFlex); c.rotate(angle);
      const wg = c.createRadialGradient(side * 10, -4, 3, side * 14, 2, 24);
      wg.addColorStop(0, '#67e8f9'); wg.addColorStop(0.55, '#06b6d4'); wg.addColorStop(1, '#0284c7');
      c.fillStyle = wg; c.strokeStyle = '#0369a1'; c.lineWidth = 1.8;
      c.beginPath(); c.ellipse(side * 14, 0, 19, 9.5, side * -0.15, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#a5f3fc'; c.beginPath(); c.ellipse(side * 12, -3, 10, 3.2, side * -0.15, 0, Math.PI * 2); c.fill();
      c.restore();
    };
    drawWing(-1, -0.35 + Math.sin(phase * flapSpeed) * flapAmp + tilt * 0.32);
    drawWing(1, 0.35 - Math.sin(phase * flapSpeed) * flapAmp + tilt * 0.32);

    // Chubby 3D Back Body
    c.save(); c.translate(0, -28 + kneeFlex); c.scale(1 + breathe, 1 - breathe);
    const bodyG = c.createRadialGradient(-10, -14, 5, 0, 0, 36);
    bodyG.addColorStop(0, '#67f3ff'); bodyG.addColorStop(0.52, '#14b8d4'); bodyG.addColorStop(0.88, '#0284c7'); bodyG.addColorStop(1, '#0369a1');
    c.fillStyle = bodyG; c.beginPath(); c.ellipse(0, 0, 27, 26, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(207,250,254,0.30)'; c.beginPath(); c.ellipse(0, -4, 15, 10, 0, 0, Math.PI * 2); c.fill();
    c.restore();

    // Rear-View Head + Coral Crest + Goggle Strap & Buckle
    const headTurnX = tilt * 6, headBob = Math.sin(phase * 3.5 + 0.6) * 1.8;
    c.save(); c.translate(headTurnX * 0.35, -56 + kneeFlex + headBob); c.rotate(tilt * 0.14);
    if (Math.abs(tilt) > 0.12) {
      const side = tilt > 0 ? 1 : -1;
      c.fillStyle = '#ea580c'; c.beginPath(); c.ellipse(side * 24, 5, 6, 4.5, side * 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fde047'; c.strokeStyle = '#ca8a04'; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(side * 25, -4, 5.5, 8.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    const crestBounce = Math.sin(phase * 5.2) * 0.16 - tilt * 0.24;
    c.save(); c.translate(0, -24); c.rotate(crestBounce);
    c.fillStyle = '#f43f5e';
    c.beginPath(); c.ellipse(-7, -7, 6.5, 12, -0.35, 0, Math.PI * 2); c.ellipse(2, -10, 7, 14, 0.08, 0, Math.PI * 2); c.ellipse(10, -6, 5.5, 10, 0.42, 0, Math.PI * 2); c.fill();
    c.restore();

    const headG = c.createRadialGradient(-8, -12, 4, 0, 0, 30);
    headG.addColorStop(0, '#7df9ff'); headG.addColorStop(0.55, '#1cc5dc'); headG.addColorStop(1, '#0284c7');
    c.fillStyle = headG; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();

    c.fillStyle = '#e53e4f'; c.strokeStyle = '#9f1239'; c.lineWidth = 1.4;
    roundRect(c, -26.5, -7, 53, 8.5, 4); c.fill(); c.stroke();
    c.fillStyle = '#fde047'; c.strokeStyle = '#ca8a04'; c.lineWidth = 1.5;
    roundRect(c, -7.5, -9, 15, 12.5, 4); c.fill(); c.stroke();
    c.fillStyle = '#fde047';
    roundRect(c, -27.5, -9.5, 6, 13, 3); c.fill();
    roundRect(c, 21.5, -9.5, 6, 13, 3); c.fill();
    c.restore();

    // Active Shield Bubble Aura
    if (hasShield) {
      const pulse = 1 + Math.sin(performance.now() * 0.007) * 0.045;
      c.save(); c.translate(0, -44);
      const rad = 58 * pulse;
      const sg = c.createRadialGradient(-rad * 0.3, -rad * 0.3, rad * 0.1, 0, 0, rad);
      sg.addColorStop(0, 'rgba(255,255,255,0.45)'); sg.addColorStop(0.55, 'rgba(56,189,248,0.16)'); sg.addColorStop(1, 'rgba(34,211,238,0.55)');
      c.fillStyle = sg; c.strokeStyle = 'rgba(186,230,253,0.96)'; c.lineWidth = 3.2;
      c.beginPath(); c.arc(0, 0, rad, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(-rad * 0.34, -rad * 0.36, rad * 0.18, rad * 0.1, -0.6, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawLevelWordBuoy(c, x, y, scale, { text, art }) {
    c.save();
    const bob = Math.sin(performance.now() * 0.0038 + x * 0.04) * 2.5;
    c.translate(x, y + bob * scale); c.scale(scale, scale);

    const rip = (performance.now() * 0.001 + x * 0.01) % 1;
    c.strokeStyle = `rgba(255,255,255,${(1 - rip) * 0.55})`; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(0, 7, 64 + rip * 22, 16 + rip * 6, 0, 0, Math.PI * 2); c.stroke();

    c.fillStyle = 'rgba(8,47,73,0.26)'; c.beginPath(); c.ellipse(0, 9, 62, 16, 0, 0, Math.PI * 2); c.fill();
    const padG = c.createRadialGradient(-16, 0, 6, 0, 5, 60);
    padG.addColorStop(0, '#86efac'); padG.addColorStop(0.55, '#22c55e'); padG.addColorStop(1, '#15803d');
    c.fillStyle = padG; c.strokeStyle = '#14532d'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(0, 4, 58, 15, 0, 0.22, Math.PI * 2 - 0.12); c.lineTo(0, 4); c.closePath(); c.fill(); c.stroke();

    const stem = c.createLinearGradient(-10, 0, 10, 0);
    stem.addColorStop(0, '#8e4e14'); stem.addColorStop(0.55, '#ffd46e'); stem.addColorStop(1, '#ad561a');
    c.fillStyle = stem; c.fillRect(-10, -17, 20, 20);

    const bw = 130, bh = 112, bx = -bw / 2, by = -bh - 10;
    c.fillStyle = '#064553'; roundRect(c, bx, by + 5, bw, bh, 18); c.fill();
    const frame = c.createLinearGradient(0, by, bw, by + bh);
    frame.addColorStop(0, '#48ded0'); frame.addColorStop(0.34, '#127f84'); frame.addColorStop(1, '#064d58');
    c.fillStyle = frame; c.strokeStyle = '#075764'; c.lineWidth = 2.5;
    roundRect(c, bx, by, bw, bh, 18); c.fill(); c.stroke();

    c.fillStyle = '#ffe081';
    for (const offset of [-1, 1]) {
      c.beginPath(); c.arc(offset * (bw / 2 - 10), by + 11, 3, 0, Math.PI * 2); c.fill();
    }

    const hasArt = art?.complete && art.naturalWidth > 0;
    const innerW = bw - 14, innerH = bh - 14, innerX = bx + 7, innerY = by + 7;
    const words = text.split(/\s+/u);
    const twoLines = text.length > 12 && words.length > 1;
    const captionH = twoLines ? 43 : 29;
    const captionY = hasArt ? innerY + innerH - captionH : innerY + (innerH - captionH) / 2;
    c.save();
    roundRect(c, innerX, innerY, innerW, innerH, 12); c.clip();
    c.fillStyle = hasArt ? '#fff' : '#defff5'; c.fillRect(innerX, innerY, innerW, innerH);
    if (hasArt) {
      const artH = captionY - innerY;
      const pad = 6;
      const fit = Math.min(Math.max(10, innerW - pad * 2) / art.naturalWidth, Math.max(10, artH - pad * 2) / art.naturalHeight);
      const width = art.naturalWidth * fit, height = art.naturalHeight * fit;
      c.drawImage(art, -width / 2, innerY + (artH - height) / 2, width, height);
    }
    c.fillStyle = '#fff5d5'; c.fillRect(innerX, captionY, innerW, captionH);
    c.fillStyle = '#13364b'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const captionCenter = captionY + captionH / 2;
    if (twoLines) {
      const mid = Math.ceil(words.length / 2);
      c.font = '900 18px Nunito, sans-serif';
      c.fillText(words.slice(0, mid).join(' '), 0, captionCenter - 9, innerW - 8);
      c.fillText(words.slice(mid).join(' '), 0, captionCenter + 9, innerW - 8);
    } else {
      c.font = '900 21px Nunito, sans-serif';
      c.fillText(text, 0, captionCenter, innerW - 8);
    }
    c.restore();

    c.fillStyle = '#f472b6';
    c.beginPath(); c.ellipse(-36, 4, 9, 5, -0.3, 0, Math.PI * 2); c.ellipse(-28, 4, 9, 5, 0.3, 0, Math.PI * 2); c.ellipse(-32, 1, 7, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fde047'; c.beginPath(); c.arc(-32, 3, 3.2, 0, Math.PI * 2); c.fill();

    c.restore();
  }

  function drawWaterRamp(c, x, y, scale) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    c.fillStyle = 'rgba(255,255,255,0.72)'; c.beginPath(); c.ellipse(0, 8, 56, 14, 0, 0, Math.PI * 2); c.fill();
    const rg = c.createLinearGradient(0, -34, 0, 10);
    rg.addColorStop(0, '#ffcf4a'); rg.addColorStop(0.45, '#f59e0b'); rg.addColorStop(1, '#e53e4f');
    c.fillStyle = rg; c.strokeStyle = '#fff'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(-46, 8); c.lineTo(46, 8); c.lineTo(36, -30); c.lineTo(-36, -30); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#9a3412'; c.fillRect(-46, 8, 92, 6);
    const pulse = (performance.now() * 0.004) % 1;
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let k = 0; k < 2; k++) {
      const cy = -4 - k * 14 - pulse * 5;
      c.globalAlpha = 0.55 + 0.45 * (1 - k * 0.3);
      c.beginPath(); c.moveTo(-14, cy + 5); c.lineTo(0, cy - 5); c.lineTo(14, cy + 5); c.stroke();
    }
    c.globalAlpha = 1; c.restore();
  }

  function drawRiverLog(c, x, y, scale) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(255,255,255,0.68)'; c.beginPath(); c.ellipse(0, 8 * scale, 58 * scale, 14 * scale, 0, 0, Math.PI * 2); c.fill();
    const w = 116 * scale, h = 54 * scale;
    if (sprites.log && sprites.log.complete && sprites.log.naturalWidth) c.drawImage(sprites.log, -w / 2, -h * 0.80, w, h);
    c.restore();
  }

  /* ===== HIGH-VISIBILITY WATER PROTECTION SHIELD BONUS ===== */
  function drawBubblePickup(c, x, y, scale) {
    c.save();
    const bob = Math.sin(performance.now() * 0.006) * 7;
    const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
    c.translate(x, y + bob * scale); c.scale(scale, scale);

    // Sparkling aqua ring on water
    c.strokeStyle = 'rgba(103, 232, 249, 0.85)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, 5, 36 * pulse, 10 * pulse, 0, 0, Math.PI * 2); c.stroke();

    // Iridescent protection orb
    const g = c.createRadialGradient(-8, -36, 3, 0, -28, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.42, 'rgba(56,189,248,0.65)');
    g.addColorStop(0.85, 'rgba(6,182,212,0.82)'); g.addColorStop(1, 'rgba(255,255,255,0.98)');
    c.fillStyle = g; c.strokeStyle = '#ffffff'; c.lineWidth = 3.2;
    c.beginPath(); c.arc(0, -28, 29 * pulse, 0, Math.PI * 2); c.fill(); c.stroke();

    // Inner crisp white shield emblem!
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(0, -42); c.lineTo(12, -36); c.lineTo(10, -23); c.quadraticCurveTo(0, -14, 0, -14);
    c.quadraticCurveTo(-10, -23, -10, -23); c.lineTo(-12, -36); c.closePath(); c.fill();
    c.restore();
  }

  function drawPalm(c, x, y, scale, side) {
    if (!sprites.palm || !sprites.palm.complete || !sprites.palm.naturalWidth) return;
    c.save(); c.translate(x, y); if (side === -1) c.scale(-1, 1);
    const w = 135 * scale, h = 164 * scale;
    c.drawImage(sprites.palm, -w * 0.5, -h * 0.94, w, h);
    c.restore();
  }

  function isCurrentBuoy(obj) {
    return obj.question === (rewardSession ? rewardSession.question : state.currentWord);
  }

  function renderScene(c, w, h, dt) {
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.save();
    // Fixed camera: impact sound and spray communicate collisions without screen shaking.
    const horizonY = h * 0.36;

    const sky = c.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#599fc2'); sky.addColorStop(0.55, '#a4dce3'); sky.addColorStop(1, '#e6edcf');
    c.fillStyle = sky; c.fillRect(0, 0, w, horizonY + 18);

    const sunG = c.createRadialGradient(w * 0.78, horizonY * 0.52, 8, w * 0.78, horizonY * 0.52, 72);
    sunG.addColorStop(0, 'rgba(255,251,214,0.95)'); sunG.addColorStop(0.45, 'rgba(254,240,138,0.45)'); sunG.addColorStop(1, 'rgba(254,240,138,0)');
    c.fillStyle = sunG; c.beginPath(); c.arc(w * 0.78, horizonY * 0.52, 72, 0, Math.PI * 2); c.fill();

    const cloudDrift = (state.elapsed * 2) % (w + 140);
    c.fillStyle = 'rgba(250,255,255,0.62)';
    for (const [cx0, cy, cs] of [[0, horizonY * 0.34, 1.0], [w * 0.48, horizonY * 0.24, 0.8], [w * 0.86, horizonY * 0.42, 0.72]]) {
      const cx = ((cx0 + cloudDrift) % (w + 140)) - 70;
      c.beginPath(); c.arc(cx, cy, 18 * cs, 0, Math.PI * 2); c.arc(cx + 18 * cs, cy - 5 * cs, 22 * cs, 0, Math.PI * 2); c.arc(cx + 38 * cs, cy, 16 * cs, 0, Math.PI * 2); c.fill();
    }

    c.fillStyle = '#62ad7f';
    c.beginPath(); c.moveTo(0, horizonY + 6);
    c.quadraticCurveTo(w * 0.22, horizonY - 18, w * 0.48, horizonY - 2);
    c.quadraticCurveTo(w * 0.76, horizonY - 20, w, horizonY + 4);
    c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();

    const bankGrad = c.createLinearGradient(0, horizonY, 0, h);
    bankGrad.addColorStop(0, '#9ccf92'); bankGrad.addColorStop(0.5, '#80bd86'); bankGrad.addColorStop(1, '#5aa67b');
    c.fillStyle = bankGrad; c.fillRect(0, horizonY, w, h - horizonY);

    const segs = 36, pts = [];
    for (let i = 0; i <= segs; i++) {
      const z = i / segs, p = project(0, z, w, h);
      pts.push({ z, y: p.y, cx: w * 0.5, rh: p.riverHalf, scale: p.scale });
    }
    const fillRibbon = (mL, mR, fs) => {
      c.fillStyle = fs; c.beginPath();
      c.moveTo(pts[0].cx - pts[0].rh * mL, pts[0].y);
      for (let i = 1; i <= segs; i++) c.lineTo(pts[i].cx - pts[i].rh * mL, pts[i].y);
      for (let i = segs; i >= 0; i--) c.lineTo(pts[i].cx + pts[i].rh * mR, pts[i].y);
      c.closePath(); c.fill();
    };

    const sandG = c.createLinearGradient(0, horizonY, 0, h);
    sandG.addColorStop(0, '#f1deb2'); sandG.addColorStop(0.5, '#e5c595'); sandG.addColorStop(1, '#cbb18a');
    fillRibbon(1.22, 1.22, sandG);
    fillRibbon(1.07, 1.07, 'rgba(170,136,95,0.10)');

    const waterG = c.createLinearGradient(0, horizonY, 0, h);
    waterG.addColorStop(0, '#a6d6d6'); waterG.addColorStop(0.35, '#76c1c0'); waterG.addColorStop(0.75, '#519eaa'); waterG.addColorStop(1, '#3b8d9e');
    fillRibbon(1.0, 1.0, waterG);

    const shimG = c.createLinearGradient(0, horizonY, 0, h);
    shimG.addColorStop(0, 'rgba(224,242,238,0.12)'); shimG.addColorStop(0.5, 'rgba(194,231,222,0.07)'); shimG.addColorStop(1, 'rgba(194,231,222,0.025)');
    fillRibbon(0.45, 0.45, shimG);

    c.strokeStyle = 'rgba(235,250,242,0.62)'; c.lineCap = 'round'; c.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      c.beginPath();
      for (let i = 0; i <= segs; i++) {
        const rx = pts[i].cx + side * pts[i].rh * 0.99 + Math.sin(pts[i].z * 12 + side) * 0.7 * pts[i].scale;
        if (i === 0) c.moveTo(rx, pts[i].y); else c.lineTo(rx, pts[i].y);
      }
      c.stroke();
    }

    for (let k = 0; k < 21; k++) {
      const z = ((k / 21) - (state.distance * 0.85) % (1 / 21) + 1) % 1;
      const p = project(0, z, w, h);
      const wx = w * 0.5 + (((k * 37) % 100) / 100 - 0.5) * 1.3 * p.riverHalf;
      const ww = (22 + (k % 3) * 10) * p.scale;
      c.strokeStyle = `rgba(224,242,254,${0.18 * (1 - z * 0.75)})`;
      c.lineWidth = Math.max(0.6, 1.5 * p.scale);
      c.beginPath(); c.moveTo(wx - ww, p.y); c.quadraticCurveTo(wx, p.y - 4 * p.scale, wx + ww, p.y); c.stroke();
    }

    c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 1; c.setLineDash([]); c.lineDashOffset = 0;
    for (const div of [-0.33, 0.33]) {
      c.beginPath();
      for (let i = 0; i <= segs; i++) { const lx = pts[i].cx + div * pts[i].rh; if (i === 0) c.moveTo(lx, pts[i].y); else c.lineTo(lx, pts[i].y); }
      c.stroke();
    }
    c.setLineDash([]);

    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i]; rp.life -= dt;
      if (rp.life <= 0) { state.ripples.splice(i, 1); continue; }
      const prog = 1 - rp.life / rp.maxLife;
      c.strokeStyle = `rgba(255,255,255,${(1 - prog) * 0.85})`; c.lineWidth = 3.5 * (1 - prog * 0.5);
      c.beginPath(); c.ellipse(rp.x, rp.y, 26 + prog * 72, 9 + prog * 24, 0, 0, Math.PI * 2); c.stroke();
    }

    const sortedPalms = state.palms.slice().sort((a, b) => b.z - a.z);
    for (const pm of sortedPalms) {
      if (pm.z > 0.86) continue;
      const p = project(0, pm.z, w, h);
      c.save();
      c.globalAlpha = Math.min(1, (0.86 - pm.z) * 6);
      const bankX = w * 0.5 + pm.side * (p.riverHalf * (1.20 + pm.offset));
      const ps = p.scale * pm.scale;
      c.fillStyle = 'rgba(42,91,65,.15)'; c.beginPath(); c.ellipse(bankX,p.y+4*ps,31*ps,8*ps,0,0,Math.PI*2); c.fill();
      for(let j=0;j<4;j++){
        const bx=bankX+pm.side*(12+j*9)*ps, by=p.y+(j%2)*5*ps;
        const shrub=c.createRadialGradient(bx-3*ps,by-7*ps,1,bx,by,12*ps);
        shrub.addColorStop(0,'#b2d48f'); shrub.addColorStop(1,'#498d65'); c.fillStyle=shrub;
        c.beginPath(); c.ellipse(bx,by-4*ps,(10+j%2*3)*ps,7*ps,0,0,Math.PI*2); c.fill();
      }
      if(pm.offset>.36){
        const bx=bankX-pm.side*21*ps;
        c.fillStyle='#90a99a'; c.beginPath();c.ellipse(bx,p.y+3*ps,11*ps,6*ps,0,0,Math.PI*2);c.fill();
        c.fillStyle='#c0cec0'; c.beginPath();c.ellipse(bx-2*ps,p.y+1*ps,6*ps,3*ps,0,0,Math.PI*2);c.fill();
      }
      if(pm.offset>.43 && pm.z>.22) drawPalm(c,bankX+pm.side*52*ps,p.y-8*ps,ps*.76,pm.side);
      drawPalm(c, bankX, p.y, ps, pm.side);
      c.restore();
    }

    const visible = state.objects.filter(o => !o.hit && o.z >= -0.05 && o.z <= 1.06).sort((a, b) => b.z - a.z);
    for (const obj of visible) {
      if (obj.z > 0.14) {
        const p = project(obj.lane, obj.z, w, h);
        if (obj.type === 'buoy') {
          c.save();
          c.globalAlpha = isCurrentBuoy(obj) ? 1 : 0.64;
          drawLevelWordBuoy(c, p.x, p.y, Math.max(0.42, p.scale), obj);
          c.restore();
        }
        else if (obj.type === 'ramp') drawWaterRamp(c, p.x, p.y, p.scale);
        else if (obj.type === 'log') drawRiverLog(c, p.x, p.y, p.scale);
        else if (obj.type === 'shield') drawBubblePickup(c, p.x, p.y, p.scale);
      }
    }

    const playerP = project(state.laneX, 0.12, w, h);
    for (let i = state.spray.length - 1; i >= 0; i--) {
      const sp = state.spray[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += sp.gravity * dt; sp.r += sp.grow * dt; sp.life -= dt;
      if (sp.life <= 0) { state.spray.splice(i, 1); continue; }
      c.globalAlpha = Math.max(0, (sp.life / sp.maxLife) * (sp.droplet ? 0.95 : 0.62));
      c.fillStyle = sp.color; c.beginPath(); c.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;

    drawAnimated3DPapi(c, playerP.x, playerP.y, playerP.scale * 1.12, state.tilt, state.jumpY, state.distance * 16, state.shieldTime > 0);

    for (const obj of visible) {
      if (obj.z <= 0.14) {
        const p = project(obj.lane, obj.z, w, h);
        if (obj.type === 'buoy') {
          c.save();
          c.globalAlpha = isCurrentBuoy(obj) ? 1 : 0.64;
          drawLevelWordBuoy(c, p.x, p.y, Math.max(0.42, p.scale), obj);
          c.restore();
        }
        else if (obj.type === 'ramp') drawWaterRamp(c, p.x, p.y, p.scale);
        else if (obj.type === 'log') drawRiverLog(c, p.x, p.y, p.scale);
        else if (obj.type === 'shield') drawBubblePickup(c, p.x, p.y, p.scale);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 310 * dt; pt.life -= dt;
      if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
      c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      c.fillStyle = pt.color; c.beginPath(); c.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;

    for (let i = state.floats.length - 1; i >= 0; i--) {
      const fl = state.floats[i]; fl.y -= 56 * dt; fl.life -= dt;
      if (fl.life <= 0) { state.floats.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, fl.life * 2.2);
      c.fillStyle = '#ffe066'; c.strokeStyle = '#fff'; c.lineWidth = 3;
      roundRect(c, fl.x - 46, fl.y - 18, 92, 34, 17); c.fill(); c.stroke();
      c.fillStyle = '#3b2300'; c.font = '900 16px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(fl.text, fl.x, fl.y);
    }
    c.globalAlpha = 1;
    c.restore();
  }

  let surfW = 0, surfH = 0, surfDpr = 1, surfHud = null, surfLast = { speed: '', shieldSec: -1, timerSec: -1, color: '' };
  function syncSurfSize() {
    if (!canvas) return;
    surfDpr = window.dmPerf?.maxDpr ? window.dmPerf.maxDpr(2) : Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      surfW = rect.width; surfH = rect.height;
      const cw = Math.round(surfW * surfDpr), ch = Math.round(surfH * surfDpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    }
  }
  window.addEventListener('resize', () => { if (state.running) syncSurfSize(); }, { passive: true });

  function step(ts) {
    if (!state.running) return;
    rafId = requestAnimationFrame(step);
    if (document.hidden) { state.lastFrame = ts; return; }
    const elapsed = Math.max(0, (ts - state.lastFrame) / 1000);
    const dt = Math.min(0.05, elapsed || 0.016);
    state.lastFrame = ts;

    if (!surfW || !surfH) syncSurfSize();
    const rect = { width: surfW || 390, height: surfH || 700 };
    ctx.setTransform(surfDpr, 0, 0, surfDpr, 0, 0);
    if (!surfHud || !surfHud.speed?.isConnected) {
      surfHud = {
        speed: root.querySelector('#dsSpeed'),
        shieldPill: root.querySelector('#dsShieldPill'),
        shieldTime: root.querySelector('#dsShieldTime'),
        timer: root.querySelector('#dsTimer'),
        timerArc: root.querySelector('#dsTimerArc')
      };
      surfLast = { speed: '', shieldSec: -1, timerSec: -1, color: '' };
    }

    if (!state.paused) {
      const waiting=!!rewardSession?.waiting;
      state.elapsed += dt;
      state.slope = 0;
      const dropBoost = 0;
      const targetSpeed = Math.min(MAX_SPEED, BASE_SPEED + state.wordsCaught * 0.014 + state.elapsed * 0.0011 + dropBoost);
      state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 2.2);
      const speedTxt = (state.speed / BASE_SPEED).toFixed(1) + '×';
      if (speedTxt !== surfLast.speed && surfHud.speed) { surfLast.speed = speedTxt; surfHud.speed.textContent = speedTxt; }

      state.distance += state.speed * dt;
      const timed = personalTour();
      if (!waiting) {
        if (timed) tourTime = Math.max(0, tourTime - elapsed);
        else state.timeLeft -= dt;
      }
      const goal = root.querySelector('#dsTour');
      const goalText = timed ? 'Tur ' + tour + ' · ' + (state.wordsCaught % SURF_TARGET) + '/' + SURF_TARGET + ' doğru' : '';
      goal.hidden=!timed;
      if (goal.textContent !== goalText) goal.textContent = goalText;

      if (state.shieldTime > 0) {
        state.shieldTime = Math.max(0, state.shieldTime - dt);
        const sSec = Math.ceil(state.shieldTime);
        if (sSec !== surfLast.shieldSec) {
          surfLast.shieldSec = sSec;
          surfHud.shieldPill?.classList.toggle('active', state.shieldTime > 0);
          if (surfHud.shieldTime) surfHud.shieldTime.textContent = sSec + 's';
        }
      } else if (surfLast.shieldSec > 0) {
        surfLast.shieldSec = 0;
        surfHud.shieldPill?.classList.remove('active');
      }
      if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.landSquash > 0) state.landSquash = Math.max(0, state.landSquash - dt * 5);

      const clampedT = timed ? tourTime : Math.max(0, state.timeLeft);
      const tSec = Math.ceil(clampedT);
      if (tSec !== surfLast.timerSec && surfHud.timer) { surfLast.timerSec = tSec; surfHud.timer.textContent = tSec; }
      if (surfHud.timerArc) {
        surfHud.timerArc.style.strokeDashoffset = String(119.38 * (1 - clampedT / (timed ? TIMED_SURF_SECONDS : ROUND_SECONDS)));
        const col = clampedT <= 4 ? '#ff5668' : '#ffe066';
        if (col !== surfLast.color) { surfLast.color = col; surfHud.timerArc.style.stroke = col; }
      }

      if (!waiting && clampedT <= 0) {
        endGame(timed ? 'Süre doldu. ' + (SURF_TARGET - state.wordsCaught % SURF_TARGET) + ' doğru kelime daha gerekiyordu.' : 'Süre doldu!');
        return;
      }

      const diff = state.lane - state.laneX;
      state.laneX += diff * Math.min(1, dt * 13);
      state.tilt += (diff * 1.45 - state.tilt) * Math.min(1, dt * 12);

      const playerP = project(state.laneX, 0.12, rect.width, rect.height);
      if (state.jumpY < 8) emitBoardSpray(playerP.x, playerP.y, playerP.scale, 0.85, 0);

      if (state.jumpY > 0 || state.jumpVy > 0) {
        state.jumpY += state.jumpVy * dt; state.jumpVy -= 900 * dt;
        if (state.rampSoar) state.spinAngle = Math.min(Math.PI * 2, state.spinAngle + dt * 7.5);
        if (state.jumpY <= 0) {
          state.jumpY = 0; state.jumpVy = 0; state.rampSoar = false; state.spinAngle = 0; state.landSquash = 1;
          sfx.land();
          emitBoardSpray(playerP.x, playerP.y, playerP.scale, 2.8, 0);
          state.ripples.push({ x: playerP.x, y: playerP.y + 8 * playerP.scale, life: 0.45, maxLife: 0.45 });
        }
      }

      for (const pm of state.palms) { pm.z -= state.speed * dt; if (pm.z < -0.05) pm.z += 1.05; }

      if(!waiting)state.spawnTimer -= dt;
      if (!waiting && state.spawnTimer <= 0) { spawnNextSingle(); state.spawnTimer = Math.max(0.85, 0.34 / state.speed); }

      for (let i = state.objects.length - 1; i >= 0; i--) {
        const obj = state.objects[i], previousZ=obj.z; obj.z -= state.speed * dt;
        if (obj.z < -0.15) { state.objects.splice(i, 1); continue; }
        if (!obj.hit && previousZ > .12 && obj.z <= .12 && Math.abs(obj.lane - state.laneX) < 0.48) {
          if (obj.type === 'ramp') {
            obj.hit = true; state.jumpVy = 580; state.rampSoar = true; state.spinAngle = 0;
            sfx.ramp(); emitBoardSpray(playerP.x, playerP.y, playerP.scale, 3.2, 0);
            spawnBurst(playerP.x, playerP.y - 20, '#ffe066', 14);
            showToast('Rampa uçuşu!', 'ramp');
          } else if (obj.type === 'shield') {
            obj.hit = true; state.shieldTime = 12;
            root.querySelector('#dsShieldPill').classList.add('active');
            root.querySelector('#dsShieldTime').textContent = '12s';
            sfx.shieldUp(); spawnBurst(playerP.x, playerP.y - 30, '#67e8f9', 18);
            showToast('Baloncuk kalkanı hazır! (12 sn)', 'shield');
          } else if (obj.type === 'log') {
            if (state.jumpY > 34) continue;
            obj.hit = true;
            if (state.shieldTime > 0) {
              state.shieldTime = 0; root.querySelector('#dsShieldPill').classList.remove('active');
              state.shakeTime = 0.18; sfx.shieldSave(); spawnBurst(playerP.x, playerP.y - 26, '#67e8f9', 18);
              showToast('Baloncuk kalkanı seni korudu!', 'shield');
            } else {
              state.shakeTime = 0.28;sfx.hit();
              if (!useSurfMistake('Kütüğe çarptın')) { endGame('Kütüğe çarptın!');return; }
            }
          } else if (obj.type === 'buoy') {
            // Earlier choices keep floating until they leave the camera, but belong to their original question.
            if (state.jumpY > 42 || !isCurrentBuoy(obj)) continue;
            if (rewardSession) {
              void verifyCatch(obj);
              if (!state.running) return;
              continue;
            }
            obj.hit = true;
            if (obj.correct) {
              state.wordsCaught++; state.xp += 5; state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
              root.querySelector('#dsXp').textContent = state.xp;
              root.querySelector('#dsStreak').textContent = state.streak;
              sfx.good(); spawnBurst(playerP.x, playerP.y - 35, '#ffe066', 18);
              emitBoardSpray(playerP.x, playerP.y, playerP.scale, 2.2, 0);
              showToast('Doğru!', 'good');
              nextSurfTour();
              nextWord(true);
            } else {
              sfx.wrong();
              if (!useSurfMistake('Yanlış kelime')) { endGame('Yanlış kelime! Doğrusu: ' + state.currentWord.tr);return; }
            }
          }
        }
      }
    }
    renderScene(ctx, rect.width, rect.height, state.paused||document.hidden?0:dt);
  }

  function moveLane(dir) {
    if (!state.running || state.paused) return;
    const next = Math.max(-1, Math.min(1, state.lane + dir));
    if (next !== state.lane) {
      state.lane = next; sfx.carve();
      root?.querySelector('#dsHint')?.classList.add('fade');
      const r = canvas.getBoundingClientRect();
      const lp = project(state.laneX, 0.12, r.width, r.height);
      emitBoardSpray(lp.x, lp.y, lp.scale, 2.6, dir);
    }
  }
  function triggerJump() {
    if (!state.running || state.paused) return;
    if (state.jumpY <= 1) {
      state.jumpVy = 435; sfx.jump();
      root?.querySelector('#dsHint')?.classList.add('fade');
      const r = canvas.getBoundingClientRect();
      const lp = project(state.laneX, 0.12, r.width, r.height);
      emitBoardSpray(lp.x, lp.y, lp.scale, 2.5, 0);
      state.ripples.push({ x: lp.x, y: lp.y + 8 * lp.scale, life: 0.4, maxLife: 0.4 });
    }
  }

  function onKeyDown(e) {
    if (!root || root.hidden) return;
    if (e.key === 'Escape') {
      if (state.running) togglePause();
      else close();
      return;
    }
    if (!state.running || state.paused) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') { e.preventDefault(); triggerJump(); }
  }
  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', () => { if(document.hidden && state.running && !state.paused) togglePause(); });

  async function startGame() {
    if(!root||root.hidden||state.running||startBusy||(!isPremium()&&freeRemaining()<=0))return;
    const epoch=viewEpoch,token=surfToken(),owner=who();
    if(practiceOnly()){finishRewardSession();beginLocalGame();return;}
    if(!token){adStatus('XP kazanmak için öğrenci hesabına giriş yap.');return;}
    startBusy=true;
    adStatus('Kelime turu hazırlanıyor…');
    let runId;
    try{
      await rewardDrain;
      if(surfToken()!==token||who()!==owner||viewEpoch!==epoch||root.hidden)return;
      runId=crypto.randomUUID();
      const teamTicket=teamEntry?await window.dmTeam.ticket('premium'):undefined;
      if(surfToken()!==token||viewEpoch!==epoch||root.hidden)return;
      const d=await rewardCall('start',token,{runId,teamTicket},2);
      if(surfToken()!==token||who()!==owner||viewEpoch!==epoch||root.hidden){
        if(d.ok)void rewardCall('finish',token,{runId}).catch(()=>{});return;
      }
      if(!d.ok||!d.question?.id||!Array.isArray(d.question.options)||!Number.isInteger(d.question.correctPick)){
        updateRewardAccess(d,token,owner);adStatus(d.message||'Kelime turu başlatılamadı.');syncButtons();return;
      }
      finishRewardSession();
      rewardSession={token,owner,runId,question:d.question,questions:[],answered:new Set(),pending:false,pendingCount:0,closed:false,waiting:false,failed:false,confirmedXp:Number(d.runXp)||0,settled:Promise.resolve()};
      exitRuns.push(rewardSession);
      receiveQuestions(rewardSession,d);
      if(!d.premium){const q=readQuota();q.used=Math.max(q.used+1,Number(d.used)||0);q.adGrants=Math.max(q.adGrants,Number(d.adGrants)||0);writeQuota(q);}
      updateRewardAccess(d,token,owner,false);
      adStatus();beginLocalGame(true);
    }catch{if(viewEpoch===epoch&&!root.hidden)adStatus('Bağlantı sorunu. Tekrar deneyebilirsin.');}
    finally{startBusy=false;syncButtons();}
  }
  function beginLocalGame(verified=false) {
    if(!root||root.hidden||state.running)return;
    ensureAudio();
    if (!verified&&!isPremium()) {const q=readQuota();q.used++;writeQuota(q);}
    syncButtons();
    state.running = true; state.paused = false;
    tour=1;tourTime=TIMED_SURF_SECONDS;firstTourMistake=false;
    state.xp = 0; state.wordsCaught = 0; state.streak = 0; state.bestStreak = 0;
    state.elapsed = 0; state.distance = 0; state.slope = 0; state.speed = BASE_SPEED;
    state.lane = 0; state.laneX = 0; state.tilt = 0;
    state.jumpY = 0; state.jumpVy = 0; state.rampSoar = false; state.spinAngle = 0; state.landSquash = 0;
    state.shieldTime = 0; state.shakeTime = 0;
    state.objects = []; state.spray = []; state.particles = []; state.floats = []; state.ripples = [];
    state.spawnTimer = 0.12; state.wrongSinceTarget = 1; state.spawnsSinceShield = 3;
    initPalms();

    root.querySelector('#dsXp').textContent = '0';
    root.querySelector('#dsStreak').textContent = '0';
    root.querySelector('#dsSpeed').textContent = '1.0×';
    root.querySelector('#dsShieldPill').classList.remove('active');
    root.querySelector('#dsHint').classList.remove('fade');
    root.querySelector('#dsPauseModal').classList.remove('open');

    root.querySelector('#dsIntroScreen').classList.add('ds-hidden');
    root.querySelector('#dsEndScreen').classList.add('ds-hidden');
    root.querySelector('#dsGameScreen').classList.remove('ds-hidden');

    startMusic();
    nextWord(true);
    state.lastFrame = performance.now();
    rafId = requestAnimationFrame(step);
  }

  function togglePause() {
    state.paused = !state.paused;
    root?.querySelector('#dsPauseModal')?.classList.toggle('open', state.paused);
    if (state.paused) {
      stopSurfVoice();
      if (musicGain && audioCtx) { musicGain.gain.cancelScheduledValues(audioCtx.currentTime); musicGain.gain.setTargetAtTime(0,audioCtx.currentTime,.04); }
    } else if (!muted) { ensureAudio(); duckMusic(false); speakWord(state.currentWord.en); }
  }

  function endGame(reason) {
    state.running = false;
    const completedRun=rewardSession;
    finishRewardSession();
    cancelAnimationFrame(rafId);
    stopMusic(); stopSurfVoice();

    root.querySelector('#dsEndTitle').textContent = state.wordsCaught >= 5 ? 'Harika sörf yaptın!' : 'Tatlı bir denemeydi!';
    root.querySelector('#dsEndSub').textContent = `${reason} · ${state.wordsCaught} kelime yakaladın!`;
    root.querySelector('#dsEndScore').textContent = `+${state.xp} XP · ${state.wordsCaught} KELİME`;
    root.querySelector('#dsEndWords').textContent = state.wordsCaught;
    root.querySelector('#dsEndDur').textContent = Math.max(1, Math.round(state.elapsed)) + ' sn';
    root.querySelector('#dsEndStreak').textContent = state.bestStreak;
    syncButtons();

    root.querySelector('#dsGameScreen').classList.add('ds-hidden');
    let grView = null;
    if (!window.dmTeacherPortalMode && window.dmGameResult) {
      root.querySelector('#dsEndScreen').classList.add('ds-hidden');
      const dur = Math.max(1, Math.round(state.elapsed));
      const maxSpd = (state.speed / BASE_SPEED).toFixed(1) + '×';
      grView = window.dmGameResult.open({
        game: 'surf',
        tag: personalTour() ? 'Tur ' + tour : state.wordsCaught + ' Kelime',
        title: state.wordsCaught >= 5 ? 'DALGALARIN KRALI!' : 'HARİKA DENEME!',
        quote: reason + ' · ' + state.wordsCaught + ' kelime yakaladın!',
        stats: [
          { icon: '🌊', value: maxSpd, label: 'Max Hız' },
          { icon: '🔥', value: state.bestStreak, label: 'En İyi Seri' },
          { icon: '⏱️', value: dur + ' sn', label: 'Süre' }
        ],
        highlight: {
          icon: '🫧',
          title: state.bestStreak >= 3 ? 'Sörf Seri Ustası' : 'Dalga Macerası',
          desc: state.bestStreak >= 3 ? 'Üst üste ' + state.bestStreak + ' doğru kelime yakaladın!' : 'Bir sonraki turda daha uzun seri yapabilirsin!'
        },
        rewards: completedRun ? { pendingText: 'XP kaydediliyor…' } : { xp: state.xp },
        primaryLabel: '🌊 Tekrar Sörf Yap',
        onPrimary: () => startGame(),
        closeLabel: 'Oyunlara Dön',
        onClose: () => { void exitWithRewards(); }
      });
    } else {
      root.querySelector('#dsEndScreen').classList.remove('ds-hidden');
    }
    if(completedRun){
      const resultScreen=root,runEpoch=viewEpoch;
      root.querySelector('#dsEndScore').textContent='XP kaydediliyor…';
      void completedRun.settled.then(()=>{
        if(surfToken()!==completedRun.token||who()!==completedRun.owner)return;
        const xp=completedRun.confirmedXp;
        if(root!==resultScreen||viewEpoch!==runEpoch||state.running||root.hidden)return;
        root.querySelector('#dsEndScore').textContent='+'+xp+' XP · '+state.wordsCaught+' KELİME';
        grView?.setRewards({ xp });
      });
    }
    window.dmGamesUI?.refresh?.();
  }

  function open(options) {
    teamEntry=options?.team===true;
    viewEpoch++; exitRuns=[];exitPending=false;ensureOverlay(); adStatus();
    state.running = false; state.paused = false;
    stopMusic();
    syncButtons();
    root.querySelector('#dsGameScreen').classList.add('ds-hidden');
    root.querySelector('#dsEndScreen').classList.add('ds-hidden');
    root.querySelector('#dsIntroScreen').classList.remove('ds-hidden');
    root.hidden = false;
    document.body.classList.add('dm-play-session');
    void refreshRewardAccess();
  }

  function requestExit() {
    if(exitPending)return;
    if(!state.running)return void exitWithRewards();
    const wasPaused=state.paused;if(!wasPaused)togglePause();
    const message=(isPremium()?'Bu sörf turu sona erecek.':'Başlatılan oyun hakkı kullanılmıştır; çıkarsan geri verilmez.')+
      (rewardSession?' Sunucuda onaylanan XP korunur.':' Bu tur tamamlanmadan kapanır.');
    const stay=()=>{if(state.running&&!wasPaused&&state.paused)togglePause();};
    const exit=exitWithRewards;
    if(window.dmConfirmGameExit)return window.dmConfirmGameExit({message,onExit:exit,onStay:stay});
    if(window.confirm(message))void exit();else stay();
  }

  async function exitWithRewards(){
    if(exitPending)return;exitPending=true;
    const runs=exitRuns.slice(),token=surfToken(),owner=who();exitRuns=[];
    close();await rewardDrain;
    await Promise.all(runs.map(s=>s.settled||Promise.resolve()));
    if(surfToken()!==token||who()!==owner)return;
    const xp=runs.filter(s=>s.token===token&&s.owner===owner).reduce((sum,s)=>sum+Math.max(0,s.confirmedXp||0),0);
    window.dmNoticeSurface?.gameReward?.({game:'Dalga Sörfü',xp});
  }
  function close() {
    viewEpoch++;
    buoyArt.clear();
    finishRewardSession();
    state.running = false; state.paused = false;
    cancelAnimationFrame(rafId);
    stopMusic(); stopSurfVoice();
    if (root) {
      root.hidden = true;
      root.querySelector('#dsPauseModal')?.classList.remove('open');
      root.querySelector('#dsAdModal')?.classList.remove('open');
    }
    document.body.classList.remove('dm-play-session');
    window.dmGamesUI?.refresh?.();
  }

  const refreshMembership = () => { if (root && !root.hidden) { if (isPremium()) adStatus(); syncButtons(); } };
  window.addEventListener('dm:plan', refreshMembership);
  document.addEventListener('dm:state', refreshMembership);
  document.addEventListener('dm:logout', () => { rewardAccess=null; sessionUsedEn.clear(); close(); });

  window.dmDalgaSorfu = { open, close, hasFreeQuota, isPremium };
  window.papiDalgaSorfuAc = open;
})();


