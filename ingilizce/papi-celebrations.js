/* ==========================================================================
   DijiMedu — 3D Resmi Giriş Papi'si Tam Ekran Kutlama & Karşılama Modülü
   1) Lig Sıra Atlama: Gökyüzü Şimşeği + Süpermen Pozlu 3D Papi
      - # işareti yok (8., 9., 10. şeklinde nokta kullanılır)
      - Geçtiklerin satırları 3. tasarım stiliyle listelenir
      - Butonlar: "Sıralamayı Gör" & "Zirveye Devam"
   2) 24+ Saat Sonra Karşılama: Derin Turkuaz & Altın Işık + Mimikli 3D Papi
      - Özlem -> Fark Etti -> Sevinç canlı mimik geçişi
      - "Hadi Isınalım" -> Parkura gider ve aktif durağın başlatma panelini açar
   ========================================================================== */
(() => {
  'use strict';
  if (window.dmSuperRankUp && window.dmWelcomeBack) return;

  const AWAY_MS = 24 * 60 * 60 * 1000; // 24 saat
  const VISIT_PREFIX = 'dm.lastvisit.v1:';
  const RANK_PREFIX = 'dm.rankup.v1:';
  const RANK_SEEN_PREFIX = 'dm.rankup.seen.v1:';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const who = () => (typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || '').trim());
  const norm = (s) => String(s || '').trim().toLocaleLowerCase('tr-TR');
  const weekStamp = () => {
    const d = new Date(Date.now() + 10800000);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  };
  const isStudentMode = () => {
    if (window.dmTeacherPortalMode) return false;
    const panel = document.getElementById('panel-alani');
    if (!panel || getComputedStyle(panel).display === 'none') return false;
    return Boolean(who());
  };
  const isBusyInGameOrModal = () => {
    if (document.getElementById('dmBootSplash')) return true;
    if (document.body.classList.contains('dm-story-open')) return true;
    if (document.querySelector('.dm-pc-overlay')) return true;
    if (document.querySelector('.ld-layer, .lwr-layer, .sapan-layer, .kg-overlay, .ml-pop, .dm-duel-result-overlay')) return true;
    return false;
  };

  /* ------------------------------------------------------------------------
     1. RESMİ 3D GİRİŞ PAPİ'Sİ — SÜPERMEN POZLU SVG
     ------------------------------------------------------------------------ */
  function officialSupermanPapiSVG() {
    return `<svg class="dm-pc-super-svg" viewBox="0 0 440 440" aria-hidden="true">
      <defs>
        <radialGradient id="dmSpib" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#5FE3D5"/><stop offset=".55" stop-color="#22BFB2"/><stop offset="1" stop-color="#128E8F"/></radialGradient>
        <linearGradient id="dmSpiw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1DAFA6"/><stop offset=".7" stop-color="#1688A3"/><stop offset="1" stop-color="#6A47E8"/></linearGradient>
        <linearGradient id="dmSpic" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5B33D6"/><stop offset="1" stop-color="#A47CFF"/></linearGradient>
        <linearGradient id="dmSpik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC14D"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient>
        <radialGradient id="dmSpig" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#D4FFF6"/><stop offset="1" stop-color="#8FE8DA"/></radialGradient>
        <linearGradient id="dmScape" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F43F5E"/><stop offset="1" stop-color="#B91C1C"/></linearGradient>
        <filter id="dmSsh" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#0B132B" flood-opacity="0.28"/>
        </filter>
      </defs>
      <g transform="translate(22 8) rotate(26 200 220)" filter="url(#dmSsh)">
        <g class="cape-wave">
          <path d="M134 196 C 62 232, 16 300, 12 384 C 66 364, 114 374, 152 340 C 176 304, 186 248, 186 206 Z" fill="url(#dmScape)"/>
          <path d="M132 214 C 82 248, 46 304, 34 360" stroke="#FFE670" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.72"/>
        </g>
        <path d="M150 324 C 122 356, 102 386, 98 410 C 126 398, 152 374, 174 344 Z" fill="#6A47E8"/>
        <path d="M164 330 C 142 362, 130 390, 128 414 C 150 398, 168 372, 184 346 Z" fill="#1688A3"/>
        <g stroke="#FF9F1C" stroke-width="9" stroke-linecap="round" fill="none">
          <path d="M174 342 l-16 22 M174 342 l-6 26 M174 342 l4 22"/>
          <path d="M214 344 l-14 22 M214 344 l-4 26 M214 344 l6 22"/>
        </g>
        <g transform="rotate(14 122 210)">
          <path d="M122 210 C 90 214, 76 252, 82 288 C 86 306, 106 306, 114 292 C 122 272, 128 240, 122 210 Z" fill="url(#dmSpiw)"/>
        </g>
        <g class="p-body">
          <g class="p-crest">
            <path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z" fill="#6236D9"/>
            <path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z" fill="#6236D9"/>
            <path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z" fill="url(#dmSpic)"/>
            <path d="M203 52 C 198 72, 198 92, 201 110" stroke="#C9B3FF" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/>
          </g>
          <path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z" fill="url(#dmSpib)"/>
          <path d="M200 236 C 242 236, 264 268, 260 302 C 256 332, 232 344, 200 344 C 168 344, 144 332, 140 302 C 136 268, 158 236, 200 236 Z" fill="url(#dmSpig)"/>
          <ellipse cx="200" cy="190" rx="82" ry="50" fill="#C9FFF4" opacity=".55"/>
          <path d="M146 140 C 160 126, 178 120, 194 120" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".45"/>
          <path d="M132 238 Q200 258 268 236" stroke="#FFC93C" stroke-width="11" stroke-linecap="round" fill="none"/>
          <path d="M200 258 L226 268 L218 298 L200 310 L182 298 L174 268 Z" fill="#FFC93C" stroke="#D97706" stroke-width="4"/>
          <path d="M200 266 L205 278 L218 279 L208 287 L211 299 L200 292 L189 299 L192 287 L182 279 L195 278 Z" fill="#FFFDF5"/>
          <ellipse cx="168" cy="186" rx="25" ry="28" fill="#fff"/>
          <circle cx="174" cy="182" r="13" fill="#1B1F3B"/>
          <circle cx="179" cy="176" r="4.8" fill="#fff"/>
          <circle cx="169" cy="188" r="2" fill="#fff"/>
          <ellipse cx="232" cy="186" rx="25" ry="28" fill="#fff"/>
          <circle cx="238" cy="182" r="13" fill="#1B1F3B"/>
          <circle cx="243" cy="176" r="4.8" fill="#fff"/>
          <circle cx="233" cy="188" r="2" fill="#fff"/>
          <path d="M144 146 Q168 144 188 156" stroke="#6236D9" stroke-width="8.5" stroke-linecap="round" fill="none"/>
          <path d="M212 156 Q232 144 256 146" stroke="#6236D9" stroke-width="8.5" stroke-linecap="round" fill="none"/>
          <ellipse cx="138" cy="222" rx="13" ry="8" fill="#FF7AA8" opacity=".6"/>
          <ellipse cx="262" cy="222" rx="13" ry="8" fill="#FF7AA8" opacity=".6"/>
          <ellipse cx="200" cy="236" rx="14" ry="10" fill="#7A2340"/>
          <path d="M185 232 C 190 254, 210 254, 215 232 C 208 238, 192 238, 185 232 Z" fill="#E0730A"/>
          <path d="M181 207 C 188 197, 212 197, 219 207 C 227 220, 220 240, 204 250 C 199 253, 195 249, 197 243 C 192 232, 183 221, 181 207 Z" fill="url(#dmSpik)"/>
          <path d="M190 206 C 196 202, 206 202, 210 206" stroke="#FFE2A8" stroke-width="4" stroke-linecap="round" fill="none"/>
        </g>
        <g transform="rotate(-132 278 214)">
          <path d="M278 210 C 314 214, 336 262, 326 308 C 320 330, 294 330, 284 312 C 274 286, 270 246, 278 210 Z" fill="url(#dmSpiw)"/>
          <path d="M302 258 q-8 12 -18 10 M308 284 q-8 10 -18 8" stroke="#A6FFF0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".65"/>
        </g>
        <path d="M332 72 l9 20 20 9 -20 9 -9 20 -9 -20 -20 -9 20 -9 Z" fill="#FFE670"/>
      </g>
    </svg>`;
  }

  /* ------------------------------------------------------------------------
     2. RESMİ 3D GİRİŞ PAPİ'Sİ — CANLI MİMİKLİ SVG
     ------------------------------------------------------------------------ */
  function officialExpressivePapiSVG() {
    return `<svg class="dm-pc-wb-svg" viewBox="0 0 400 440" aria-hidden="true">
      <defs>
        <radialGradient id="dmWpib" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#5FE3D5"/><stop offset=".55" stop-color="#22BFB2"/><stop offset="1" stop-color="#128E8F"/></radialGradient>
        <linearGradient id="dmWpiw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1DAFA6"/><stop offset=".7" stop-color="#1688A3"/><stop offset="1" stop-color="#6A47E8"/></linearGradient>
        <linearGradient id="dmWpic" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5B33D6"/><stop offset="1" stop-color="#A47CFF"/></linearGradient>
        <linearGradient id="dmWpik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC14D"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient>
        <radialGradient id="dmWpig" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#D4FFF6"/><stop offset="1" stop-color="#8FE8DA"/></radialGradient>
        <clipPath id="dmWpiL"><ellipse cx="168" cy="186" rx="25" ry="28"/></clipPath>
        <clipPath id="dmWpiR"><ellipse cx="232" cy="186" rx="25" ry="28"/></clipPath>
      </defs>
      <ellipse class="p-shadow" cx="200" cy="372" rx="78" ry="11" fill="#041C24" opacity=".24"/>
      <g class="p-root">
        <g class="p-tilt">
          <g stroke="#FF9F1C" stroke-width="8" stroke-linecap="round" fill="none">
            <path d="M176 345 l-10 19 M176 345 l0 21 M176 345 l10 19"/>
            <path d="M224 345 l-10 19 M224 345 l0 21 M224 345 l10 19"/>
          </g>
          <path d="M232 318 C 262 330, 282 352, 286 372 C 266 368, 246 352, 228 334 Z" fill="#6A47E8"/>
          <path d="M222 324 C 246 342, 258 364, 258 384 C 240 374, 226 356, 214 336 Z" fill="#1688A3"/>
          <g class="p-body">
            <g class="p-crest">
              <path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z" fill="#6236D9"/>
              <path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z" fill="#6236D9"/>
              <path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z" fill="url(#dmWpic)"/>
              <path d="M203 52 C 198 72, 198 92, 201 110" stroke="#C9B3FF" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/>
            </g>
            <path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z" fill="url(#dmWpib)"/>
            <path d="M200 236 C 242 236, 264 268, 260 302 C 256 332, 232 344, 200 344 C 168 344, 144 332, 140 302 C 136 268, 158 236, 200 236 Z" fill="url(#dmWpig)"/>
            <path d="M172 276 q10 8 20 0 M208 276 q10 8 20 0 M188 300 q12 9 24 0 M164 304 q8 7 16 0 M220 304 q8 7 16 0" stroke="#5FCFC0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
            <ellipse cx="200" cy="190" rx="82" ry="50" fill="#C9FFF4" opacity=".55"/>
            <path d="M146 140 C 160 126, 178 120, 194 120" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".45"/>
            <g class="p-eyeOpen">
              <ellipse cx="168" cy="186" rx="25" ry="28" fill="#fff"/>
              <g class="p-pupil"><circle cx="171" cy="190" r="13" fill="#1B1F3B"/><circle cx="176" cy="184" r="4.8" fill="#fff"/><circle cx="166" cy="196" r="2" fill="#fff"/></g>
              <g clip-path="url(#dmWpiL)"><rect class="p-lid" x="140" y="100" width="56" height="58" fill="#1FB3A6"/></g>
            </g>
            <g class="p-eyeOpen">
              <ellipse cx="232" cy="186" rx="25" ry="28" fill="#fff"/>
              <g class="p-pupil"><circle cx="235" cy="190" r="13" fill="#1B1F3B"/><circle cx="240" cy="184" r="4.8" fill="#fff"/><circle cx="230" cy="196" r="2" fill="#fff"/></g>
              <g clip-path="url(#dmWpiR)"><rect class="p-lid" x="204" y="100" width="56" height="58" fill="#1FB3A6"/></g>
            </g>
            <g class="p-eyeHappy" stroke="#1B1F3B" stroke-width="7" stroke-linecap="round" fill="none"><path d="M148 196 Q168 170 188 196"/><path d="M212 196 Q232 170 252 196"/></g>
            <path class="p-brow p-browL" d="M146 152 Q166 141 186 149" stroke="#6236D9" stroke-width="8" stroke-linecap="round" fill="none"/>
            <path class="p-brow p-browR" d="M214 149 Q234 141 254 152" stroke="#6236D9" stroke-width="8" stroke-linecap="round" fill="none"/>
            <ellipse class="p-cheek" cx="138" cy="224" rx="13" ry="8" fill="#FF7AA8" opacity=".45"/>
            <ellipse class="p-cheek" cx="262" cy="224" rx="13" ry="8" fill="#FF7AA8" opacity=".45"/>
            <ellipse class="p-mouth" cx="200" cy="234" rx="13" ry="9" fill="#7A2340"/>
            <path class="p-jaw" d="M185 226 C 190 248, 210 248, 215 226 C 208 232, 192 232, 185 226 Z" fill="#E0730A"/>
            <path d="M181 207 C 188 197, 212 197, 219 207 C 227 220, 220 240, 204 250 C 199 253, 195 249, 197 243 C 192 232, 183 221, 181 207 Z" fill="url(#dmWpik)"/>
            <path d="M190 206 C 196 202, 206 202, 210 206" stroke="#FFE2A8" stroke-width="4" stroke-linecap="round" fill="none"/>
          </g>
          <g class="p-wingL"><path d="M122 210 C 90 214, 76 252, 82 288 C 86 306, 106 306, 114 292 C 122 272, 128 240, 122 210 Z" fill="url(#dmWpiw)"/><path d="M100 250 q8 10 18 8 M94 272 q8 9 18 6" stroke="#0F7A86" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></g>
          <g class="p-wingR"><path d="M278 210 C 310 214, 324 252, 318 288 C 314 306, 294 306, 286 292 C 278 272, 272 240, 278 210 Z" fill="url(#dmWpiw)"/><path d="M300 250 q-8 10 -18 8 M306 272 q-8 9 -18 6" stroke="#0F7A86" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></g>
        </g>
      </g>
      <g class="p-fx p-sparkles" fill="#FFC93C">
        <path d="M70 120 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 Z"/>
        <path d="M330 100 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5 Z"/>
      </g>
      <g class="p-fx p-exclaim"><text x="300" y="112" font-family="Nunito,sans-serif" font-weight="900" font-size="64" fill="#FF5A36">!</text></g>
      <path class="p-fx p-tear" d="M150 214 C 150 214, 140 228, 140 234 a10 10 0 0 0 20 0 C 160 228, 150 214, 150 214 Z" fill="#7FD3FF"/>
      <path class="p-fx p-heart" d="M326 168 c-8 -12 -26 -6 -24 8 c2 10 14 18 24 26 c10 -8 22 -16 24 -26 c2 -14 -16 -20 -24 -8 Z" fill="#FF5C8A"/>
    </svg>`;
  }

  /* ------------------------------------------------------------------------
     A. LİG SIRA ATLAMA — SÜPER PAPİ KUTLAMASI
     ------------------------------------------------------------------------ */
  let pendingRankUp = null;
  let stateCheckTimer = 0;
  let weeklyEvalTimer = 0;

  function rankKey(account) {
    const a = norm(account);
    return a ? `${RANK_PREFIX}${encodeURIComponent(a)}:${weekStamp()}` : '';
  }

  function readSavedRank(account) {
    try {
      const k = rankKey(account);
      if (!k) return 0;
      return Number(localStorage.getItem(k) || 0) || 0;
    } catch { return 0; }
  }

  function writeSavedRank(account, rank) {
    try {
      const k = rankKey(account);
      if (k && rank > 0) localStorage.setItem(k, String(rank));
    } catch {}
  }

  function playHeroChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ac = window.dmNoticeSurface?.audioContext?.() || new Ctx();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const now = ac.currentTime;
      const g = ac.createGain();
      g.gain.value = 0.22;
      g.connect(ac.destination);
      [[0.02, 523.25], [0.12, 659.25], [0.22, 783.99], [0.34, 1046.5]].forEach(([d, f]) => {
        const o = ac.createOscillator();
        const env = ac.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        env.gain.setValueAtTime(0.001, now + d);
        env.gain.exponentialRampToValueAtTime(0.4, now + d + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, now + d + 0.28);
        o.connect(env).connect(g);
        o.start(now + d);
        o.stop(now + d + 0.3);
      });
    } catch {}
  }

  function openRankingsTab() {
    const navBtn = document.querySelector('[data-ekran="tab-rankings"]');
    if (navBtn) {
      navBtn.click();
      return;
    }
    if (typeof window.dmFriends?.showArena === 'function') {
      window.dmFriends.showArena('ranking');
      return;
    }
    window.dmLeagueUI?.openWeekly?.();
  }

  function showRankUp(payload) {
    if (!payload) return;
    if (isBusyInGameOrModal()) {
      pendingRankUp = payload;
      return;
    }
    pendingRankUp = null;

    const oldRank = Math.max(2, Math.trunc(Number(payload.oldRank) || 0));
    const newRank = Math.max(1, Math.trunc(Number(payload.newRank) || 1));
    const delta = Math.max(1, oldRank - newRank);
    const myName = payload.myName || who() || 'Sen';
    const leagueName = payload.leagueName || 'Lig Yükselişi';
    const passed = Array.isArray(payload.passed) ? payload.passed.slice(0, 3) : [];

    const overlay = document.createElement('div');
    overlay.className = 'dm-pc-overlay dm-pc-rankup';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `${newRank}. sıraya yükseldin`);

    const passedRowsHtml = passed.length
      ? passed.map((r, idx) => `
          <div class="dm-pc-passed-row is-rival">
            <span>${esc(r.rank || (newRank + idx + 1))}. ${esc(r.name)}</span>
            <span class="dm-pc-pass-tag">geçildi ✓</span>
          </div>`).join('')
      : `<div class="dm-pc-passed-row is-rival">
           <span>${newRank + 1}. sıra ve gerisi</span>
           <span class="dm-pc-pass-tag">geride kaldı ✓</span>
         </div>`;

    overlay.innerHTML = `
      <div class="dm-pc-cloud" style="width:74px;height:22px;left:8%;top:0;animation-delay:0s;"></div>
      <div class="dm-pc-cloud" style="width:58px;height:18px;right:10%;top:10%;animation-delay:0.9s;"></div>
      <div class="dm-pc-cloud" style="width:86px;height:24px;left:56%;top:-12px;animation-delay:1.7s;"></div>
      <div class="dm-pc-speed" style="height:64px;left:18%;top:14%;background:#FFFFFF;animation-delay:0s;"></div>
      <div class="dm-pc-speed" style="height:76px;left:82%;top:8%;background:#FFE670;animation-delay:0.32s;"></div>
      <div class="dm-pc-speed" style="height:54px;left:52%;top:22%;background:#C6F6E2;animation-delay:0.6s;"></div>
      <div class="dm-pc-shell">
        <div class="dm-pc-ru-pill">🏆 ${esc(leagueName.toUpperCase())}</div>
        <div class="dm-pc-ru-hero">
          <div class="dm-pc-sonic"></div>
          <div class="dm-pc-super-wrap">${officialSupermanPapiSVG()}</div>
        </div>
        <div class="dm-pc-ru-card">
          <div class="dm-pc-rank-pill">
            <span class="dm-pc-rank-old">${oldRank}.</span>
            <span>→</span>
            <span>${newRank}.</span>
            <span class="dm-pc-rank-delta">+${delta} Sıra</span>
          </div>
          <h2 class="dm-pc-ru-title">Süper Uçuşla Yükseldin!</h2>
          <div class="dm-pc-passed-list">
            <div class="dm-pc-passed-row is-me">
              <span>🚀 ${newRank}. ${esc(myName)} (Sen)</span>
              <span class="dm-pc-pass-tag">+${delta}</span>
            </div>
            ${passedRowsHtml}
          </div>
          <div class="dm-pc-ru-actions">
            <button type="button" class="dm-pc-btn-sec" data-pc-rankings>Sıralamayı Gör</button>
            <button type="button" class="dm-pc-btn-pri" data-pc-continue>Zirveye Devam ▶</button>
          </div>
        </div>
      </div>
    `;

    const dismiss = (goRankings) => {
      overlay.classList.add('dm-pc-closing');
      setTimeout(() => {
        overlay.remove();
        if (goRankings) openRankingsTab();
      }, 220);
    };

    overlay.querySelector('[data-pc-rankings]')?.addEventListener('click', () => dismiss(true));
    overlay.querySelector('[data-pc-continue]')?.addEventListener('click', () => dismiss(false));

    document.body.appendChild(overlay);
    playHeroChime();
  }

  function rankSeenKey(account) {
    const a = norm(account);
    return a ? `${RANK_SEEN_PREFIX}${encodeURIComponent(a)}:${weekStamp()}` : '';
  }

  function readCelebratedRanks(account) {
    try {
      const k = rankSeenKey(account);
      if (!k) return new Set();
      const arr = JSON.parse(localStorage.getItem(k) || '[]');
      return new Set(Array.isArray(arr) ? arr.map(Number).filter((n) => n > 0) : []);
    } catch { return new Set(); }
  }

  function markCelebratedRank(account, rank) {
    try {
      const k = rankSeenKey(account);
      if (!k || !(rank > 0)) return;
      const set = readCelebratedRanks(account);
      set.add(Number(rank));
      localStorage.setItem(k, JSON.stringify([...set]));
    } catch {}
  }

  function evaluateWeeklyRank(allowCelebrate) {
    if (!isStudentMode() || !window.dmLeagueUI?.weeklyPreview) return;
    const preview = window.dmLeagueUI.weeklyPreview();
    if (!preview?.loaded || !preview.me) return;
    const account = who();
    const myRank = Number(preview.me.displayRank ?? preview.me.rank ?? 0);
    if (!myRank || myRank <= 0) return;

    const bestRank = readSavedRank(account);
    const celebrated = readCelebratedRanks(account);

    // İlk kayıt: sadece mevcut en iyi sırayı kaydet, kutlama açma
    if (!bestRank) {
      writeSavedRank(account, myRank);
      markCelebratedRank(account, myRank);
      return;
    }

    // Yalnızca bu hafta daha önce ulaşılmamış YENİ ve DAHA İYİ bir sıraya çıkınca 1 kez kutla
    if (myRank < bestRank) {
      writeSavedRank(account, myRank);
      if (allowCelebrate && !celebrated.has(myRank)) {
        markCelebratedRank(account, myRank);
        const rows = Array.isArray(preview.rows) ? preview.rows : [];
        const passed = rows
          .filter((r) => {
            const rk = Number(r.displayRank ?? r.rank ?? 0);
            return rk > myRank && rk <= bestRank && norm(r.name) !== norm(account);
          })
          .slice(0, 3)
          .map((r) => ({ name: r.name, rank: Number(r.displayRank ?? r.rank ?? 0) }));

        showRankUp({
          oldRank: bestRank,
          newRank: myRank,
          myName: account,
          leagueName: preview.title || 'Lig Yükselişi',
          passed,
        });
      } else {
        markCelebratedRank(account, myRank);
      }
    } else if (!allowCelebrate) {
      markCelebratedRank(account, myRank);
    }
  }

  function scheduleWeeklyEval(allowCelebrate) {
    clearTimeout(weeklyEvalTimer);
    // Sanal rakipler (visualRows) eklendikten sonraki kesin sırayı beklemek için 650ms debounce
    weeklyEvalTimer = setTimeout(() => evaluateWeeklyRank(allowCelebrate), 650);
  }

  function flushPending() {
    if (pendingRankUp && !isBusyInGameOrModal()) {
      const next = pendingRankUp;
      pendingRankUp = null;
      setTimeout(() => showRankUp(next), 320);
    }
  }

  /* ------------------------------------------------------------------------
     B. 24+ SAAT SONRA KARŞILAMA — DERİN TURKUAZ & ALTIN IŞIK + MİMİKLİ PAPİ
     ------------------------------------------------------------------------ */
  let welcomeShownAccount = '';

  function visitKey(account) {
    const a = norm(account);
    return a ? `${VISIT_PREFIX}${encodeURIComponent(a)}` : '';
  }

  function readLastVisit(account) {
    try {
      const k = visitKey(account);
      return k ? Number(localStorage.getItem(k) || 0) : 0;
    } catch { return 0; }
  }

  function touchLastVisit(account) {
    try {
      const k = visitKey(account);
      if (k) localStorage.setItem(k, String(Date.now()));
    } catch {}
  }

  function getActiveStopLabel() {
    const stopEl = document.querySelector('#tab-dunya .rt-medal-stop.rt-medal-start .rt-medal-stop-number');
    const num = stopEl?.textContent?.trim();
    if (num && /^\d+$/.test(num)) return `${num}. Durak · Hızlı Isınma`;
    return 'Sıradaki Durak · Hızlı Isınma';
  }

  function goParkurAndOpenActiveStop() {
    try {
      if (typeof window.dunyaAc === 'function') window.dunyaAc();
      else document.querySelector('[data-ekran="tab-dunya"]')?.click();
    } catch {}

    setTimeout(() => {
      const activeStop = document.querySelector('#tab-dunya .rt-medal-stop.rt-medal-start button, #tab-dunya .rt-medal-stop.rt-medal-start');
      if (activeStop) {
        try { activeStop.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
        setTimeout(() => {
          try { activeStop.click(); } catch {}
        }, 260);
      }
    }, 220);
  }

  function showWelcomeBack(hoursAway) {
    if (document.querySelector('.dm-pc-overlay')) return;
    const hrs = Math.max(24, Math.round(Number(hoursAway) || 24));
    const stopLabel = getActiveStopLabel();

    const overlay = document.createElement('div');
    overlay.className = 'dm-pc-overlay dm-pc-welcome mood-sad';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Seni çok özledik, hadi ısınalım');

    overlay.innerHTML = `
      <div class="dm-pc-wb-rays"></div>
      <div class="dm-pc-shell">
        <div class="dm-pc-wb-chip" data-wb-chip>🌊 ${hrs} saattir yoktun</div>
        <div class="dm-pc-wb-stage">
          <div class="dm-pc-wb-papi">${officialExpressivePapiSVG()}</div>
        </div>
        <div class="dm-pc-wb-text">
          <h2 class="dm-pc-wb-title" data-wb-title>Sensiz buralar sessizdi...</h2>
          <p class="dm-pc-wb-sub">Kaldığın durakta küçük bir ısınmayla ritmi hemen yakalayalım.</p>
        </div>
        <div class="dm-pc-wb-bottom">
          <div class="dm-pc-wb-stop">
            <span>🎯 ${esc(stopLabel)}</span>
            <strong>~2 dk</strong>
          </div>
          <button type="button" class="dm-pc-wb-cta" data-wb-go>✨ Hadi Isınalım</button>
          <button type="button" class="dm-pc-wb-skip" data-wb-skip>Şimdi değil, parkura geç</button>
        </div>
      </div>
    `;

    const chip = overlay.querySelector('[data-wb-chip]');
    const title = overlay.querySelector('[data-wb-title]');
    const timers = [];

    const setMood = (m) => {
      overlay.classList.remove('mood-sad', 'mood-wow', 'mood-joy');
      overlay.classList.add('mood-' + m);
      if (m === 'wow') {
        if (chip) chip.textContent = '✨ Hoş geldin!';
        if (title) title.textContent = 'Geldin mi?! Işıklar yandı!';
      } else if (m === 'joy') {
        if (chip) chip.textContent = '☀️ Hazırsan ısınalım';
        if (title) title.textContent = 'Seni çok özledim! 🎉';
      }
    };

    const close = (openStop) => {
      timers.forEach(clearTimeout);
      overlay.classList.add('dm-pc-closing');
      setTimeout(() => {
        overlay.remove();
        if (openStop) goParkurAndOpenActiveStop();
      }, 220);
    };

    overlay.querySelector('[data-wb-go]')?.addEventListener('click', () => close(true));
    overlay.querySelector('[data-wb-skip]')?.addEventListener('click', () => close(false));

    document.body.appendChild(overlay);
    timers.push(setTimeout(() => setMood('wow'), 1550));
    timers.push(setTimeout(() => setMood('joy'), 2850));
  }

  function readServerLastActivity(account) {
    try {
      const y = typeof yo !== 'undefined' && yo ? yo : null;
      const ts = Number(y?.guncelleme || 0);
      if (ts > 1700000000000) return ts;
      const raw = localStorage.getItem('ing_yo_' + account);
      if (raw) {
        const parsed = JSON.parse(raw);
        const pts = Number(parsed?.guncelleme || 0);
        if (pts > 1700000000000) return pts;
      }
      const dayStr = String(y?.xpGun?.tarih || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(dayStr)) {
        const dayMs = Date.parse(dayStr + 'T12:00:00Z');
        if (Number.isFinite(dayMs)) return dayMs;
      }
    } catch {}
    return 0;
  }

  function welcomeDayKey(account) {
    const a = norm(account);
    const today = new Date(Date.now() + 10800000).toISOString().slice(0, 10);
    return a ? `dm.welcome.shown.v1:${encodeURIComponent(a)}:${today}` : '';
  }

  function checkWelcomeBackOnLogin() {
    if (!isStudentMode()) return;
    const account = who();
    const key = norm(account);
    if (!key || welcomeShownAccount === key) return;

    const dayKey = welcomeDayKey(account);
    try {
      if (dayKey && localStorage.getItem(dayKey) === '1') {
        touchLastVisit(account);
        return;
      }
    } catch {}

    const now = Date.now();
    const localLast = readLastVisit(account);
    const last = localLast > 0 ? localLast : readServerLastActivity(account);
    touchLastVisit(account);

    if (last > 0 && now - last >= AWAY_MS) {
      welcomeShownAccount = key;
      try { if (dayKey) localStorage.setItem(dayKey, '1'); } catch {}
      const hoursAway = (now - last) / (60 * 60 * 1000);
      const waitAndShow = (tries = 0) => {
        if (tries > 20) return;
        if (isBusyInGameOrModal()) {
          setTimeout(() => waitAndShow(tries + 1), 600);
          return;
        }
        showWelcomeBack(hoursAway);
      };
      setTimeout(() => waitAndShow(0), 900);
    }
  }

  /* ------------------------------------------------------------------------
     OLAY BAĞLANTILARI
     ------------------------------------------------------------------------ */
  const meduRoot = document.getElementById('tab-meduakis');
  if (meduRoot) {
    meduRoot.addEventListener('dm:weekly-league', () => {
      scheduleWeeklyEval(true);
    });
  }

  document.addEventListener('dm:login', () => {
    setTimeout(() => {
      scheduleWeeklyEval(false); // ilk girişte sadece referans sırayı kaydet
      checkWelcomeBackOnLogin();
    }, 1100);
  });

  document.addEventListener('dm:state', () => {
    const account = who();
    if (account) touchLastVisit(account);
    clearTimeout(stateCheckTimer);
    stateCheckTimer = setTimeout(() => {
      if (isStudentMode()) {
        window.dmLeagueUI?.refreshWeekly?.();
        scheduleWeeklyEval(true);
        flushPending();
      }
    }, 1400);
  });

  document.addEventListener('dm:story-close', () => setTimeout(flushPending, 450));
  document.addEventListener('dm:duel-home-close', () => setTimeout(flushPending, 450));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isStudentMode()) {
      const account = who();
      const last = readLastVisit(account);
      if (last > 0 && Date.now() - last >= AWAY_MS) {
        checkWelcomeBackOnLogin();
      } else {
        touchLastVisit(account);
      }
      flushPending();
    }
  });

  // İlk sayfa yüklendiğinde zaten oturum açıksa referansı kaydet
  setTimeout(() => {
    if (isStudentMode()) {
      evaluateWeeklyRank(false);
      checkWelcomeBackOnLogin();
    }
  }, 1800);

  // Test & manuel önizleme yardımcıları
  window.dmSuperRankUp = {
    show: showRankUp,
    checkNow: () => evaluateWeeklyRank(true),
    preview: () => showRankUp({
      oldRank: 12,
      newRank: 8,
      myName: who() || 'Irmak',
      leagueName: 'Süper Lig',
      passed: [
        { rank: 9, name: 'Ömer A.' },
        { rank: 10, name: 'Ebrar D.' },
        { rank: 11, name: 'Yusuf E.' },
      ],
    }),
  };

  window.dmWelcomeBack = {
    show: showWelcomeBack,
    preview: () => showWelcomeBack(28),
  };
})();
