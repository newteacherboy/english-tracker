/* DijiMedu | Halat Cekme Stadyumu.
   2v2 (4-player) & 1v1 (2-player) smartboard classroom game.
   Uses window.masterKelimeHavuzu with a shared unique-question queue;
   never touches OC, energy, rewards, or student account endpoints. */
(() => {
  'use strict';
  if (window.dmTugOfWar) return;

  const WIN_LIMIT = 10;
  const COMBO_WINDOW_MS = 2500;
  const LOCK_MS = 2000;

  let root = null;
  let session = null;
  let timerId = null;
  let originFocus = null;
  let soundOn = true;
  let audioCtx = null;
  let epoch = 0;
  const timers = new Set();

  (window.dmNativeAnswerScopes ||= []).push(() => !!root?.isConnected && !!session);

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();
  const norm = v => clean(v).normalize('NFKC').toLocaleLowerCase('tr');

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function later(fn, ms) {
    const ticket = epoch;
    const id = setTimeout(() => {
      timers.delete(id);
      if (ticket === epoch && root) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearAllTimers() {
    epoch++;
    clearInterval(timerId);
    timerId = null;
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  function playTone(type, team) {
    if (!soundOn || window.dmAnswerAudio?.enabled?.() === false) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

      const now = audioCtx.currentTime;
      const panVal = team === 'blue' ? -0.45 : team === 'red' ? 0.45 : 0;
      const notes =
        type === 'combo' ? [523, 659, 784, 1046] :
        type === 'right' ? [587, 880] :
        type === 'wrong' ? [260, 195] :
        [523, 659, 784, 1046, 1318];

      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const pan = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
        osc.type = type === 'wrong' ? 'sawtooth' : type === 'combo' ? 'triangle' : 'sine';
        const t = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(type === 'combo' ? 0.09 : 0.055, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(gain);
        if (pan) {
          pan.pan.value = panVal;
          gain.connect(pan);
          pan.connect(audioCtx.destination);
        } else {
          gain.connect(audioCtx.destination);
        }
        osc.start(t);
        osc.stop(t + 0.24);
      });
    } catch (_) {}
  }

  function rawPool() {
    const raw = Array.isArray(window.masterKelimeHavuzu) ? window.masterKelimeHavuzu : [];
    return raw.map(w => ({
      en: clean(w.ingilizce || w.english || w.en),
      tr: clean(w.turkce || w.turkish || w.tr),
      cl: Number(w.sinif || w.class_no),
      unit: Number(w.unite || w.unit_no)
    })).filter(w => w.en && w.tr && w.cl >= 1 && w.cl <= 9 && Number.isInteger(w.unit) && w.unit >= 1);
  }

  function uniqueWordsFor(classNo, units) {
    const unitSet = new Set(units.map(Number));
    const seenEn = new Set();
    const seenTr = new Set();
    const out = [];
    for (const w of rawPool()) {
      if (w.cl !== Number(classNo) || !unitSet.has(w.unit)) continue;
      const kEn = norm(w.en);
      const kTr = norm(w.tr);
      if (!kEn || !kTr || seenEn.has(kEn)) continue;
      seenEn.add(kEn);
      seenTr.add(kTr);
      out.push({ key: kEn + '|' + kTr, en: w.en, tr: w.tr });
    }
    return out;
  }

  function gradesAvailable() {
    const list = [...new Set(rawPool().map(w => w.cl))].sort((a, b) => a - b);
    return list.length ? list : [1, 2, 3, 4, 5, 6, 7, 8];
  }

  function unitsFor(classNo) {
    return [...new Set(rawPool().filter(w => w.cl === Number(classNo)).map(w => w.unit))].sort((a, b) => a - b);
  }

  function statusMsg(text) {
    const el = root?.querySelector('[data-hc-status]');
    if (el) el.textContent = text || '';
  }

  function gameOrientation(active) {
    if (window.dmPhoneOrientation?.setGame(root, active)) return;
    try {
      if (active) screen.orientation?.lock?.('landscape')?.catch?.(() => {});
      else screen.orientation?.unlock?.();
    } catch (_) {}
  }

  function close() {
    clearAllTimers();
    gameOrientation(false);
    document.documentElement.classList.remove('dm-hc-active');
    document.body.classList.remove('dm-hc-active');
    document.body.removeAttribute('data-tp-game-open');
    root?.remove();
    root = null;
    session = null;
    window.dmPlayNavigation?.sync?.();
    window.dmGameViewport?.sync?.();
    originFocus?.focus?.();
  }

  function athleteSvg(playerCount) {
    const bluePlayers = playerCount === 4
      ? `
        <g transform="translate(215, 32)">
          <path d="M22 76 L6 110 M38 76 L56 108" stroke="#0f172a" stroke-width="11" stroke-linecap="round" />
          <ellipse cx="3" cy="112" rx="10" ry="5" fill="#f8fafc" />
          <ellipse cx="59" cy="110" rx="10" ry="5" fill="#f8fafc" />
          <path d="M12 38 Q30 32 48 40 L44 80 L14 80 Z" fill="#0284c7" stroke="#0c4a6e" stroke-width="3" />
          <text x="29" y="66" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">1</text>
          <circle cx="24" cy="18" r="17" fill="#fde68a" stroke="#0c4a6e" stroke-width="3" />
          <path d="M9 12 Q24 -4 40 12" fill="#1e293b" />
          <circle cx="30" cy="18" r="2.2" fill="#0f172a" />
          <path d="M38 48 L66 64" stroke="#0284c7" stroke-width="10" stroke-linecap="round" />
          <circle cx="68" cy="64" r="6" fill="#fde68a" stroke="#0c4a6e" stroke-width="2" />
        </g>
        <g transform="translate(325, 34)">
          <path d="M22 74 L6 108 M38 74 L56 106" stroke="#0f172a" stroke-width="11" stroke-linecap="round" />
          <ellipse cx="3" cy="110" rx="10" ry="5" fill="#f8fafc" />
          <ellipse cx="59" cy="108" rx="10" ry="5" fill="#f8fafc" />
          <path d="M12 36 Q30 30 48 38 L44 78 L14 78 Z" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="3" />
          <text x="29" y="64" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">2</text>
          <circle cx="24" cy="17" r="17" fill="#fed7aa" stroke="#0c4a6e" stroke-width="3" />
          <path d="M8 15 Q16 -3 38 11" fill="#7c2d12" />
          <circle cx="30" cy="17" r="2.2" fill="#0f172a" />
          <path d="M38 46 L68 62" stroke="#0ea5e9" stroke-width="10" stroke-linecap="round" />
          <circle cx="70" cy="62" r="6" fill="#fed7aa" stroke="#0c4a6e" stroke-width="2" />
        </g>`
      : `
        <g transform="translate(295, 32)">
          <path d="M22 76 L6 110 M38 76 L56 108" stroke="#0f172a" stroke-width="11" stroke-linecap="round" />
          <ellipse cx="3" cy="112" rx="10" ry="5" fill="#f8fafc" />
          <ellipse cx="59" cy="110" rx="10" ry="5" fill="#f8fafc" />
          <path d="M12 38 Q30 32 48 40 L44 80 L14 80 Z" fill="#0284c7" stroke="#0c4a6e" stroke-width="3" />
          <text x="29" y="66" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">1</text>
          <circle cx="24" cy="18" r="17" fill="#fde68a" stroke="#0c4a6e" stroke-width="3" />
          <path d="M9 12 Q24 -4 40 12" fill="#1e293b" />
          <circle cx="30" cy="18" r="2.2" fill="#0f172a" />
          <path d="M38 48 L66 64" stroke="#0284c7" stroke-width="10" stroke-linecap="round" />
          <circle cx="68" cy="64" r="6" fill="#fde68a" stroke="#0c4a6e" stroke-width="2" />
        </g>`;

    const redPlayers = playerCount === 4
      ? `
        <g transform="translate(615, 34)">
          <path d="M38 74 L54 108 M22 74 L4 106" stroke="#0f172a" stroke-width="11" stroke-linecap="round" />
          <ellipse cx="57" cy="110" rx="10" ry="5" fill="#f8fafc" />
          <ellipse cx="1" cy="108" rx="10" ry="5" fill="#f8fafc" />
          <path d="M12 38 Q30 30 48 36 L46 78 L16 78 Z" fill="#f43f5e" stroke="#881337" stroke-width="3" />
          <text x="31" y="64" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">3</text>
          <circle cx="36" cy="17" r="17" fill="#fde68a" stroke="#881337" stroke-width="3" />
          <path d="M22 11 Q42 -3 52 15" fill="#1e293b" />
          <circle cx="30" cy="17" r="2.2" fill="#0f172a" />
          <path d="M22 46 L-8 62" stroke="#f43f5e" stroke-width="10" stroke-linecap="round" />
          <circle cx="-10" cy="62" r="6" fill="#fde68a" stroke="#881337" stroke-width="2" />
        </g>
        <g transform="translate(725, 32)">
          <path d="M38 76 L54 110 M22 76 L4 108" stroke="#0f172a" stroke-width="11" stroke-linecap="round" />
          <ellipse cx="57" cy="112" rx="10" ry="5" fill="#f8fafc" />
          <ellipse cx="1" cy="110" rx="10" ry="5" fill="#f8fafc" />
          <path d="M12 40 Q30 32 48 38 L46 80 L16 80 Z" fill="#e11d48" stroke="#881337" stroke-width="3" />
          <text x="31" y="66" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">4</text>
          <circle cx="36" cy="18" r="17" fill="#fed7aa" stroke="#881337" stroke-width="3" />
          <path d="M20 12 Q36 -4 51 12" fill="#451a03" />
          <circle cx="30" cy="18" r="2.2" fill="#0f172a" />
          <path d="M22 48 L-6 64" stroke="#e11d48" stroke-width="10" stroke-linecap="round" />
          <circle cx="-8" cy="64" r="6" fill="#fed7aa" stroke="#881337" stroke-width="2" />
        </g>`
      : `
        <g transform="translate(645, 32)">
          <path d="M38 76 L54 110 M22 76 L4 108" stroke="#0f172a" stroke-width="11" stroke-linecap="round" />
          <ellipse cx="57" cy="112" rx="10" ry="5" fill="#f8fafc" />
          <ellipse cx="1" cy="110" rx="10" ry="5" fill="#f8fafc" />
          <path d="M12 40 Q30 32 48 38 L46 80 L16 80 Z" fill="#e11d48" stroke="#881337" stroke-width="3" />
          <text x="31" y="66" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">2</text>
          <circle cx="36" cy="18" r="17" fill="#fed7aa" stroke="#881337" stroke-width="3" />
          <path d="M20 12 Q36 -4 51 12" fill="#451a03" />
          <circle cx="30" cy="18" r="2.2" fill="#0f172a" />
          <path d="M22 48 L-6 64" stroke="#e11d48" stroke-width="10" stroke-linecap="round" />
          <circle cx="-8" cy="64" r="6" fill="#fed7aa" stroke="#881337" stroke-width="2" />
        </g>`;

    return `
      <svg viewBox="0 0 1000 170" aria-hidden="true">
        <ellipse cx="500" cy="144" rx="${playerCount === 4 ? 345 : 230}" ry="12" fill="#052e16" opacity="0.35" />
        <line x1="${playerCount === 4 ? 150 : 250}" y1="96" x2="${playerCount === 4 ? 850 : 750}" y2="96" stroke="#78350f" stroke-width="14" stroke-linecap="round" />
        <line x1="${playerCount === 4 ? 150 : 250}" y1="96" x2="${playerCount === 4 ? 850 : 750}" y2="96" stroke="#d97706" stroke-width="9" stroke-linecap="round" stroke-dasharray="14 8" />
        <line x1="${playerCount === 4 ? 150 : 250}" y1="93" x2="${playerCount === 4 ? 850 : 750}" y2="93" stroke="#fde68a" stroke-width="2.5" stroke-linecap="round" opacity="0.65" />
        <g transform="translate(500, 96)">
          <rect x="-7" y="-10" width="14" height="20" rx="4" fill="#dc2626" stroke="#fff" stroke-width="2.5" />
          <polygon points="-5,10 5,10 11,40 0,32 -11,40" fill="#ef4444" stroke="#fff" stroke-width="2" />
        </g>
        <g data-hc-team-svg="blue">${bluePlayers}</g>
        <g data-hc-team-svg="red">${redPlayers}</g>
      </svg>`;
  }

  function open(initialConfig = null) {
    close();
    originFocus = document.activeElement;
    const grades = gradesAvailable();
    const defaultGrade = initialConfig?.classNo || window.dmGameAccess?.rule?.()?.cls || grades[0] || 4;
    session = {
      phase: 'setup',
      playerCount: initialConfig?.playerCount === 2 ? 2 : 4,
      classNo: grades.includes(defaultGrade) ? defaultGrade : grades[0] || 4,
      units: Array.isArray(initialConfig?.units) ? initialConfig.units.slice() : [],
      direction: initialConfig?.direction || 'en-tr',
      duration: Number(initialConfig?.duration) || 60,
      blueName: initialConfig?.blueName || 'Mavi Takım',
      redName: initialConfig?.redName || 'Kırmızı Takım',
      paused: false,
      finished: false
    };

    root = document.createElement('section');
    root.id = 'halatCekmeOverlay';
    root.className = 'dm-hc-overlay';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Halat Çekme Stadyumu');
    root.innerHTML = `
      <header class="dm-hc-topbar">
        <div class="dm-hc-brand">
          <button type="button" class="dm-hc-back" data-hc-back aria-label="Geri dön">‹</button>
          <div class="dm-hc-brand-text">
            <small>DİJİ MEDU · SINIFTA OYNA</small>
            <h2>🪢 Halat Çekme Stadyumu</h2>
          </div>
        </div>
        <div class="dm-hc-actions">
          <button type="button" class="dm-hc-icon-btn" data-hc-pause hidden aria-label="Oyunu duraklat">Ⅱ</button>
          <button type="button" class="dm-hc-icon-btn" data-hc-sound aria-pressed="${soundOn}">${soundOn ? '🔊' : '🔇'}</button>
          <button type="button" class="dm-hc-restart-btn" data-hc-restart hidden>↻ Yeni Maç</button>
          <button type="button" class="dm-hc-close" data-hc-close aria-label="Oyunu kapat">×</button>
        </div>
      </header>
      <div data-hc-stage style="flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;"></div>
    `;

    document.documentElement.classList.add('dm-hc-active');
    document.body.classList.add('dm-hc-active');
    document.body.setAttribute('data-tp-game-open', '1');
    document.body.append(root);

    root.querySelector('[data-hc-close]').onclick = close;
    root.querySelector('[data-hc-back]').onclick = () => {
      if (session?.phase === 'setup') close();
      else renderSetup();
    };
    root.querySelector('[data-hc-sound]').onclick = e => {
      soundOn = !soundOn;
      e.currentTarget.textContent = soundOn ? '🔊' : '🔇';
      e.currentTarget.setAttribute('aria-pressed', String(soundOn));
    };
    root.querySelector('[data-hc-pause]').onclick = togglePause;
    root.querySelector('[data-hc-restart]').onclick = () => startMatch();
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });

    window.dmViewHistory?.track?.(root, { close });
    renderSetup();

    if (!rawPool().length && typeof window.dijiKelimeHavuzunuYukle === 'function') {
      const current = session;
      const btn = root.querySelector('[data-hc-start]');
      if (btn) btn.disabled = true;
      statusMsg('Kelime havuzu yükleniyor…');
      Promise.resolve().then(() => window.dijiKelimeHavuzunuYukle()).then(() => {
        if (session !== current || current.phase !== 'setup') return;
        renderSetup();
        if (!rawPool().length) statusMsg('Kelime havuzu yüklenemedi. Bağlantını kontrol edip tekrar dene.');
      }).catch(() => {
        if (session === current) {
          statusMsg('Kelime havuzu yüklenemedi. Oyunu yeniden açıp tekrar dene.');
          const b = root?.querySelector('[data-hc-start]');
          if (b) b.disabled = false;
        }
      });
    }
  }

  function renderSetup() {
    clearAllTimers();
    window.dmPhoneOrientation?.setGame(root, false);
    session.phase = 'setup';
    session.paused = false;
    session.finished = false;
    root.querySelector('[data-hc-pause]').hidden = true;
    root.querySelector('[data-hc-restart]').hidden = true;

    const grades = gradesAvailable();
    if (!grades.includes(session.classNo)) session.classNo = grades[0] || 4;

    const dirLabel = session.direction === 'en-tr' ? 'EN → TR' : session.direction === 'tr-en' ? 'TR → EN' : 'Karışık';
    const stage = root.querySelector('[data-hc-stage]');
    stage.innerHTML = `
      <div class="dm-hc-setup-wrap">
        <div class="dm-hc-setup-card dm-cs-card">
          <div class="dm-cs-head">
            <div class="dm-cs-head-left">
              <div class="dm-cs-icon" aria-hidden="true">🪢</div>
              <div>
                <div class="dm-cs-eyebrow">
                  <span>DİJİ MEDU · SINIFTA OYNA</span>
                  <span class="dm-cs-badge">3 Şıklı Stadyum</span>
                </div>
                <h3 class="dm-cs-title">Halat Çekme Stadyumu</h3>
                <p class="dm-cs-sub">Doğru cevap ver, halatı takımına çek! İki takım arkadaşı aynı anda bilirse süper kombo!</p>
              </div>
            </div>
            <button type="button" class="dm-cs-close" data-hc-setup-close aria-label="Sınıf oyunlarına dön">✕ Kapat</button>
          </div>

          <div class="dm-hc-setup-body">
            <div class="dm-hc-mode-group" role="group" aria-label="Oyuncu sayısı">
              <button type="button" class="dm-hc-mode-btn" data-hc-mode="4" aria-pressed="${session.playerCount === 4}">
                <strong>👥 4 Kişi (2v2)</strong>
                <small>Kombo destekli takım</small>
              </button>
              <button type="button" class="dm-hc-mode-btn" data-hc-mode="2" aria-pressed="${session.playerCount === 2}">
                <strong>⚡ 2 Kişi (1v1)</strong>
                <small>Birebir halat çekme</small>
              </button>
            </div>

            <div class="dm-cs-teams">
              <label class="dm-cs-team-box is-blue">
                <span>🔵 Mavi takım</span>
                <input type="text" data-hc-blue maxlength="20" value="${esc(session.blueName || 'Mavi Takım')}" placeholder="Mavi Takım">
              </label>
              <label class="dm-cs-team-box is-red">
                <span>🔴 Kırmızı takım</span>
                <input type="text" data-hc-red maxlength="20" value="${esc(session.redName || 'Kırmızı Takım')}" placeholder="Kırmızı Takım">
              </label>
            </div>

            <div class="dm-cs-grid">
              <div class="dm-cs-field">
                <span>🎓 Sınıf</span>
                <select data-hc-grade-select hidden aria-label="Sınıf seçimi">
                  ${grades.map(g => `<option value="${g}" ${g === session.classNo ? 'selected' : ''}>${g}. Sınıf</option>`).join('')}
                </select>
                <div class="dm-hc-grade-row" role="group" aria-label="Sınıf seçimi">
                  ${grades.map(g => `<button type="button" class="dm-hc-grade-btn" data-hc-grade="${g}" aria-pressed="${g === session.classNo}">${g}. Sınıf</button>`).join('')}
                </div>
              </div>
              <label class="dm-cs-field is-special">
                <span>🔁 Soru yönü</span>
                <select data-hc-dir aria-label="Soru yönü">
                  <option value="en-tr" ${session.direction === 'en-tr' ? 'selected' : ''}>İngilizce → Türkçe</option>
                  <option value="tr-en" ${session.direction === 'tr-en' ? 'selected' : ''}>Türkçe → İngilizce</option>
                  <option value="mix" ${session.direction === 'mix' ? 'selected' : ''}>Karışık</option>
                </select>
              </label>
              <label class="dm-cs-field">
                <span>⏱️ Maç Süresi</span>
                <select data-hc-duration aria-label="Maç süresi">
                  <option value="60" ${session.duration === 60 ? 'selected' : ''}>60 Saniye</option>
                  <option value="90" ${session.duration === 90 ? 'selected' : ''}>90 Saniye</option>
                  <option value="120" ${session.duration === 120 ? 'selected' : ''}>120 Saniye</option>
                </select>
              </label>
            </div>

            <div class="dm-cs-units-box">
              <div class="dm-cs-units-head">
                <span>📚 Üniteler · <b class="dm-cs-pill" data-hc-pool-count>0 kelime</b></span>
                <button type="button" class="dm-hc-mini-btn" data-hc-units-toggle>Tümünü Seç</button>
              </div>
              <div class="dm-hc-units-grid" data-hc-units></div>
            </div>

            <div class="dm-cs-footer">
              <p class="dm-hc-status dm-cs-status" data-hc-status role="status"></p>
              <button type="button" class="dm-hc-start-btn" data-hc-start>▶ Maçı Başlat</button>
            </div>
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-hc-mode]').forEach(btn => {
      btn.onclick = () => {
        session.playerCount = Number(btn.dataset.hcMode);
        stage.querySelectorAll('[data-hc-mode]').forEach(b =>
          b.setAttribute('aria-pressed', String(Number(b.dataset.hcMode) === session.playerCount))
        );
      };
    });

    const gradeSelect = stage.querySelector('[data-hc-grade-select]');
    const gradeButtons = stage.querySelectorAll('[data-hc-grade]');
    function selectGrade(grade) {
      session.classNo = grade;
      session.units = [];
      gradeSelect.value = String(grade);
      gradeButtons.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.hcGrade) === grade)));
      populateUnits();
    }
    gradeSelect.onchange = () => selectGrade(Number(gradeSelect.value));
    gradeButtons.forEach(btn => { btn.onclick = () => selectGrade(Number(btn.dataset.hcGrade)); });

    const syncMoreLabel = () => {
      const lbl = stage.querySelector('[data-hc-more-label]');
      const d = session.direction === 'en-tr' ? 'EN → TR' : session.direction === 'tr-en' ? 'TR → EN' : 'Karışık';
      if (lbl) lbl.textContent = `${session.duration} sn · ${d} ▾`;
    };
    stage.querySelector('[data-hc-dir]').onchange = e => { session.direction = e.target.value; syncMoreLabel(); };
    stage.querySelector('[data-hc-duration]').onchange = e => { session.duration = Number(e.target.value) || 60; syncMoreLabel(); };
    const blueInput = stage.querySelector('[data-hc-blue]');
    const redInput = stage.querySelector('[data-hc-red]');
    if (blueInput) blueInput.oninput = e => { session.blueName = clean(e.target.value) || 'Mavi Takım'; };
    if (redInput) redInput.oninput = e => { session.redName = clean(e.target.value) || 'Kırmızı Takım'; };

    stage.querySelector('[data-hc-units-toggle]').onclick = () => {
      const inputs = [...stage.querySelectorAll('[data-hc-units] input')];
      const allChecked = inputs.length && inputs.every(inp => inp.checked);
      inputs.forEach((inp, i) => { inp.checked = allChecked ? i === 0 : true; });
      syncUnits();
    };
    stage.querySelector('[data-hc-start]').onclick = startMatch;
    const setupClose = stage.querySelector('[data-hc-setup-close]');
    if (setupClose) setupClose.onclick = close;

    populateUnits();
  }

  function populateUnits() {
    const box = root?.querySelector('[data-hc-units]');
    if (!box) return;
    const units = unitsFor(session.classNo);
    if (!units.length) {
      box.innerHTML = '<span style="font-size:13px;font-weight:700;color:#64748b">Bu sınıf için henüz kelime bulunamadı.</span>';
      session.units = [];
      updatePoolInfo();
      return;
    }

    const validSelected = session.units.filter(u => units.includes(u));
    if (!validSelected.length) validSelected.push(units[0]);
    session.units = validSelected;

    box.innerHTML = units.map(u => {
      const checked = session.units.includes(u);
      const title = esc(window.DMSchoolCurriculum?.unitLabel(session.classNo, u) || u + '. Ünite');
      return `<label data-unit="${u}" title="${title}" class="dm-hc-unit-chip ${checked ? 'is-checked' : ''}"><input type="checkbox" value="${u}" aria-label="${title}" ${checked ? 'checked' : ''}>${title}</label>`;
    }).join('');

    box.onchange = syncUnits;
    updatePoolInfo();
  }

  function syncUnits() {
    const box = root?.querySelector('[data-hc-units]');
    if (!box) return;
    const selected = [];
    box.querySelectorAll('.dm-hc-unit-chip').forEach(label => {
      const inp = label.querySelector('input');
      label.classList.toggle('is-checked', !!inp.checked);
      if (inp.checked) selected.push(Number(inp.value));
    });
    session.units = selected;
    updatePoolInfo();
  }

  function updatePoolInfo() {
    const words = uniqueWordsFor(session.classNo, session.units);
    const el = root?.querySelector('[data-hc-pool-count]');
    if (el) el.textContent = `${words.length} kelime`;
    const toggleBtn = root?.querySelector('[data-hc-units-toggle]');
    const inputs = root ? [...root.querySelectorAll('[data-hc-units] input')] : [];
    if (toggleBtn && inputs.length) {
      toggleBtn.textContent = inputs.every(inp => inp.checked) ? 'Tek Ünite' : 'Tümünü Seç';
    }
    statusMsg('');
  }

  // Benzersiz soru dağıtıcı: Ortak kuyruktan çeker, ekrandaki aktif kelimelerle çakışmaz.
  function drawUniqueQuestion(playerIndex) {
    const s = session;
    const activeKeys = new Set(
      s.players
        .filter((p, idx) => idx !== playerIndex && p.question?.wordKey)
        .map(p => p.question.wordKey)
    );

    if (s.sharedQueue.length === 0) {
      s.sharedQueue = shuffle(s.wordPool.filter(w => !activeKeys.has(w.key)));
      if (!s.sharedQueue.length) s.sharedQueue = shuffle(s.wordPool);
    }

    let pickedIdx = s.sharedQueue.findIndex(w => !activeKeys.has(w.key));
    if (pickedIdx === -1) {
      // Kalan kuyruktaki tüm kelimeler şu an başka oyuncuların ekranında ise havuzdan tazele
      const fresh = shuffle(s.wordPool.filter(w => !activeKeys.has(w.key)));
      if (fresh.length) {
        s.sharedQueue = fresh;
        pickedIdx = 0;
      } else {
        pickedIdx = 0;
      }
    }

    const word = s.sharedQueue.splice(pickedIdx, 1)[0];
    const isEnToTr =
      s.direction === 'en-tr' ? true :
      s.direction === 'tr-en' ? false :
      Math.random() < 0.5;

    const prompt = isEnToTr ? word.en : word.tr;
    const answer = isEnToTr ? word.tr : word.en;
    const hint = isEnToTr ? 'Türkçesi hangisi?' : 'İngilizcesi hangisi?';

    const seenChoice = new Set([norm(answer)]);
    const distractors = [];
    for (const candidate of shuffle(s.wordPool)) {
      const val = isEnToTr ? candidate.tr : candidate.en;
      const k = norm(val);
      if (!k || seenChoice.has(k)) continue;
      seenChoice.add(k);
      distractors.push(val);
      if (distractors.length === 2) break;
    }

    return {
      wordKey: word.key,
      prompt,
      hint,
      answer,
      choices: shuffle([answer, ...distractors])
    };
  }

  function startMatch() {
    if (!session) return;
    if (!session.units.length) {
      return statusMsg('Lütfen en az bir ünite seçin.');
    }

    const pool = uniqueWordsFor(session.classNo, session.units);
    const distinctEn = new Set(pool.map(w => norm(w.en))).size;
    const distinctTr = new Set(pool.map(w => norm(w.tr))).size;
    const minNeeded = Math.max(4, session.playerCount);

    if (pool.length < minNeeded || distinctEn < 3 || distinctTr < 3) {
      return statusMsg(`Benzersiz sorular ve 3 şık için en az ${minNeeded} farklı kelime içeren ünite seçin (şu an: ${pool.length}).`);
    }

    clearAllTimers();
    session.phase = 'play';
    session.paused = false;
    session.finished = false;
    session.suddenDeath = false;
    session.wordPool = pool;
    session.sharedQueue = shuffle(pool);
    session.tugPos = 0;
    session.timeLeft = session.duration;
    session.lastTeamHit = { blue: null, red: null };
    session.teamStats = {
      blue: { pulls: 0, combos: 0, wrong: 0 },
      red: { pulls: 0, combos: 0, wrong: 0 }
    };

    const metaList = session.playerCount === 4
      ? [
          { id: 0, team: 'blue', label: `${session.blueName} 1`, alt: false, divider: false },
          { id: 1, team: 'blue', label: `${session.blueName} 2`, alt: true, divider: true },
          { id: 2, team: 'red', label: `${session.redName} 1`, alt: false, divider: false },
          { id: 3, team: 'red', label: `${session.redName} 2`, alt: true, divider: false }
        ]
      : [
          { id: 0, team: 'blue', label: session.blueName, alt: false, divider: true },
          { id: 1, team: 'red', label: session.redName, alt: false, divider: false }
        ];

    session.players = metaList.map(meta => ({
      ...meta,
      question: null,
      correct: 0,
      wrong: 0,
      streak: 0,
      locked: false
    }));

    root.querySelector('[data-hc-pause]').hidden = false;
    root.querySelector('[data-hc-pause]').textContent = 'Ⅱ';
    root.querySelector('[data-hc-restart]').hidden = false;

    const stage = root.querySelector('[data-hc-stage]');
    stage.innerHTML = `
      <div class="dm-hc-game">
        <section class="dm-hc-stadium">
          <div class="dm-hc-sky">
            <div class="dm-hc-floodlight left"></div>
            <div class="dm-hc-floodlight right"></div>

            <div class="dm-hc-jumbotron">
              <div class="dm-hc-j-team blue">
                <span class="dm-hc-j-dot blue"></span>
                <span>${esc(session.blueName)}</span>
                <span class="dm-hc-j-score" data-hc-blue-score>0</span>
              </div>
              <div class="dm-hc-j-timer">
                <small data-hc-phase-lbl>SÜRE</small>
                <b data-hc-timer>${session.timeLeft}</b>
              </div>
              <div class="dm-hc-j-team red">
                <span class="dm-hc-j-score" data-hc-red-score>0</span>
                <span>${esc(session.redName)}</span>
                <span class="dm-hc-j-dot red"></span>
              </div>
            </div>

            <div class="dm-hc-bleachers">
              <span class="dm-hc-banner-tag blue">${esc(session.blueName)}</span>
              <span class="dm-hc-banner-tag mid">${session.classNo}. SINIF · ${session.playerCount === 4 ? '2v2 FİNAL' : '1v1 DÜELLO'}</span>
              <span class="dm-hc-banner-tag red">${esc(session.redName)}</span>
            </div>
          </div>

          <div class="dm-hc-field">
            <div class="dm-hc-danger blue" data-hc-danger="blue" hidden></div>
            <div class="dm-hc-danger red" data-hc-danger="red" hidden></div>

            <div class="dm-hc-line blue-win"><span class="dm-hc-line-lbl">MAVİ ZAFER</span></div>
            <div class="dm-hc-line center"></div>
            <div class="dm-hc-line red-win"><span class="dm-hc-line-lbl">KIRMIZI ZAFER</span></div>

            <div class="dm-hc-fx" data-hc-fx></div>

            <div class="dm-hc-rope-stage">
              <div class="dm-hc-rope-mover" data-hc-rope>
                ${athleteSvg(session.playerCount)}
              </div>
            </div>

            <div class="dm-hc-meter">
              <div class="dm-hc-meter-fill" data-hc-meter></div>
            </div>
          </div>
        </section>

        <main class="dm-hc-board mode-${session.playerCount}">
          ${session.players.map((p, idx) => `
            <div class="dm-hc-col team-${p.team} ${p.alt ? 'col-alt' : ''} ${p.divider ? 'team-divider' : ''}" data-hc-col="${idx}"></div>
          `).join('')}
        </main>
      </div>
      <div class="dm-hc-modal" data-hc-modal hidden></div>
      <div class="dm-hc-rotate-guard" data-hc-rotate-guard hidden>
        <div class="dm-hc-rotate-icon">📱</div>
        <h3>Ekranı Yatay Çevirin</h3>
        <p>Halat Çekme Stadyumu telefon ve tabletlerde yatay ekranda oynanır. Cihazınızı yan çevirdiğinizde oyun otomatik başlar.</p>
        <button type="button" class="dm-hc-rotate-back" data-hc-rotate-back>‹ Ayarlara Dön</button>
      </div>
    `;

    stage.querySelector('[data-hc-rotate-back]').onclick = () => renderSetup();
    gameOrientation(true);

    session.players.forEach((_, idx) => {
      session.players[idx].question = drawUniqueQuestion(idx);
      renderColumn(idx);
    });
    updateStadium();
    syncOrientationGuard();
    startCountdown();
  }

  function syncOrientationGuard() {
    if (!root || !session || session.finished || session.phase !== 'play') return;
    const guard = root.querySelector('[data-hc-rotate-guard]');
    if (!guard) return;
    const needsLandscape = window.innerHeight > window.innerWidth && window.innerWidth < 1024;
    session.rotatePaused = needsLandscape;
    guard.hidden = !needsLandscape;
  }

  function startCountdown() {
    clearInterval(timerId);
    timerId = setInterval(() => {
      if (!session || session.finished || session.paused || session.rotatePaused || session.phase !== 'play') return;
      session.timeLeft--;
      const timerEl = root?.querySelector('[data-hc-timer]');
      if (session.timeLeft > 0) {
        if (timerEl) timerEl.textContent = session.timeLeft;
      } else {
        clearInterval(timerId);
        timerId = null;
        if (session.tugPos < 0) {
          finishMatch('blue', `Süre dolduğunda halat ${session.blueName} tarafındaydı!`);
        } else if (session.tugPos > 0) {
          finishMatch('red', `Süre dolduğunda halat ${session.redName} tarafındaydı!`);
        } else {
          session.suddenDeath = true;
          const lbl = root?.querySelector('[data-hc-phase-lbl]');
          if (lbl) lbl.textContent = 'ALTIN ÇEKİŞ';
          if (timerEl) timerEl.textContent = '⚡';
          spawnFloat('⚡ ALTIN ÇEKİŞ! İLK BİLEN KAZANIR!', 'center', true);
        }
      }
    }, 1000);
  }

  function togglePause() {
    if (!session || session.phase !== 'play' || session.finished) return;
    session.paused = !session.paused;
    const btn = root.querySelector('[data-hc-pause]');
    if (btn) btn.textContent = session.paused ? '▶' : 'Ⅱ';

    const modal = root.querySelector('[data-hc-modal]');
    if (!modal) return;
    if (session.paused) {
      modal.hidden = false;
      modal.innerHTML = `
        <div class="dm-hc-modal-card">
          <div class="dm-hc-modal-emoji">⏸️</div>
          <h3>Oyun Duraklatıldı</h3>
          <p class="dm-hc-modal-sub">Hazır olduğunuzda kaldığınız yerden devam edebilirsiniz.</p>
          <div class="dm-hc-modal-btns">
            <button type="button" class="dm-hc-btn-gold" data-hc-resume>▶ Maça Devam Et</button>
            <button type="button" class="dm-hc-btn-soft" data-hc-to-setup>⚙️ Ayarlara Dön</button>
          </div>
        </div>
      `;
      modal.querySelector('[data-hc-resume]').onclick = togglePause;
      modal.querySelector('[data-hc-to-setup]').onclick = () => renderSetup();
    } else {
      modal.hidden = true;
      modal.innerHTML = '';
    }
  }

  function updateStadium() {
    if (!root || !session) return;
    const ratio = session.tugPos / WIN_LIMIT;
    const maxShift = Math.min(window.innerWidth * 0.24, 250);
    const rope = root.querySelector('[data-hc-rope]');
    if (rope) rope.style.transform = `translateX(${ratio * maxShift}px)`;

    const blueScore = root.querySelector('[data-hc-blue-score]');
    const redScore = root.querySelector('[data-hc-red-score]');
    if (blueScore) blueScore.textContent = session.teamStats.blue.pulls;
    if (redScore) redScore.textContent = session.teamStats.red.pulls;

    const meter = root.querySelector('[data-hc-meter]');
    if (meter) {
      const pct = Math.max(0, Math.min(100, 50 - ratio * 50));
      meter.style.width = `${pct}%`;
    }

    const blueDanger = root.querySelector('[data-hc-danger="blue"]');
    const redDanger = root.querySelector('[data-hc-danger="red"]');
    if (blueDanger) blueDanger.hidden = session.tugPos > -(WIN_LIMIT - 3);
    if (redDanger) redDanger.hidden = session.tugPos < (WIN_LIMIT - 3);
  }

  function pulseTeamSvg(team) {
    const el = root?.querySelector(`[data-hc-team-svg="${team}"]`);
    if (!el) return;
    const cls = team === 'blue' ? 'dm-hc-tug-left' : 'dm-hc-tug-right';
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }

  function spawnFloat(text, team, isCombo = false) {
    const fx = root?.querySelector('[data-hc-fx]');
    if (!fx) return;
    const badge = document.createElement('div');
    badge.className = `dm-hc-float ${team} ${isCombo ? 'combo' : ''}`;
    badge.textContent = text;
    fx.append(badge);
    later(() => badge.remove(), 1100);
  }

  function renderColumn(idx) {
    const col = root?.querySelector(`[data-hc-col="${idx}"]`);
    const p = session?.players?.[idx];
    if (!col || !p || !p.question) return;

    const keys = ['A', 'B', 'C'];
    col.innerHTML = `
      <div class="dm-hc-col-head">
        <span class="dm-hc-player-badge">${esc(p.label)}</span>
        <span class="dm-hc-player-stat">${p.streak >= 2 ? `🔥 ${p.streak} Seri` : `✓ ${p.correct}`}</span>
      </div>

      <div class="dm-hc-prompt-card">
        <div class="dm-hc-prompt-hint">${esc(p.question.hint)}</div>
        <div class="dm-hc-prompt-word${p.question.prompt.length > 32 ? ' is-phrase' : ''}">${esc(p.question.prompt)}</div>
      </div>

      <div class="dm-hc-choices">
        ${p.question.choices.map((choice, cIdx) => `
          <button type="button" class="dm-hc-choice" data-choice-idx="${cIdx}">
            <span class="dm-hc-choice-key">${keys[cIdx] || cIdx + 1}</span>
            <span class="dm-hc-choice-txt${choice.length > 32 ? ' is-phrase' : ''}">${esc(choice)}</span>
            <span class="dm-hc-choice-spacer" style="width:28px;flex-shrink:0"></span>
          </button>
        `).join('')}
      </div>

      <div class="dm-hc-lock-msg" data-hc-lock hidden>⏳ 2 saniye bekle</div>
    `;

    col.querySelectorAll('.dm-hc-choice').forEach(btn => {
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        const cIdx = Number(btn.dataset.choiceIdx);
        handleAnswer(idx, p.question.choices[cIdx], btn);
      });
    });
  }

  function handleAnswer(playerIndex, chosen, btnEl) {
    if (!session || session.finished || session.paused || session.rotatePaused || session.phase !== 'play') return;
    const p = session.players[playerIndex];
    if (!p || p.locked) return;

    const team = p.team;
    const isCorrect = chosen === p.question.answer;

    if (isCorrect) {
      p.correct++;
      p.streak++;
      p.locked = true;
      btnEl.classList.add('is-right');

      const now = Date.now();
      const last = session.lastTeamHit[team];
      let pullPower = 1;
      let isCombo = false;

      if (session.playerCount === 4 && last && last.player !== playerIndex && (now - last.time) <= COMBO_WINDOW_MS) {
        pullPower = 2;
        isCombo = true;
        session.teamStats[team].combos++;
        session.lastTeamHit[team] = null;
      } else {
        session.lastTeamHit[team] = { player: playerIndex, time: now };
      }

      session.teamStats[team].pulls += pullPower;
      session.tugPos += (team === 'blue' ? -pullPower : pullPower);
      session.tugPos = Math.max(-WIN_LIMIT, Math.min(WIN_LIMIT, session.tugPos));

      pulseTeamSvg(team);
      updateStadium();
      playTone(isCombo ? 'combo' : 'right', team);
      spawnFloat(isCombo ? '⚡ ÇİFTE ÇEKİŞ! +2' : `${p.label} +1`, team, isCombo);

      if (session.suddenDeath || Math.abs(session.tugPos) >= WIN_LIMIT) {
        finishMatch(
          team,
          session.suddenDeath
            ? 'Altın Çekişte ilk doğru cevabı verdiniz!'
            : 'Halatı zafer çizgisinden geçirdiniz!'
        );
        return;
      }

      later(() => {
        if (!session || session.finished) return;
        p.locked = false;
        p.question = drawUniqueQuestion(playerIndex);
        renderColumn(playerIndex);
      }, 170);
    } else {
      p.wrong++;
      p.streak = 0;
      p.locked = true;
      session.teamStats[team].wrong++;

      playTone('wrong', team);
      btnEl.classList.add('is-wrong');

      const col = root?.querySelector(`[data-hc-col="${playerIndex}"]`);
      if (col) {
        col.classList.add('dm-hc-shake');
        const lockEl = col.querySelector('[data-hc-lock]');
        if (lockEl) lockEl.hidden = false;
        col.querySelector('.dm-hc-prompt-hint').textContent = 'Doğru cevap';
        const wordEl = col.querySelector('.dm-hc-prompt-word');
        wordEl.textContent = p.question.answer;
        wordEl.classList.toggle('is-phrase', p.question.answer.length > 32);
        col.querySelectorAll('.dm-hc-choice').forEach(b => {
          b.disabled = true;
          if (p.question.choices[Number(b.dataset.choiceIdx)] === p.question.answer) {
            b.classList.add('is-right');
          } else if (b !== btnEl) {
            b.classList.add('is-dim');
          }
        });
      }

      later(() => {
        if (col) col.classList.remove('dm-hc-shake');
        if (!session || session.finished) return;
        p.locked = false;
        p.question = drawUniqueQuestion(playerIndex);
        renderColumn(playerIndex);
      }, LOCK_MS);
    }
  }

  function finishMatch(winnerTeam, reason) {
    session.finished = true;
    if (window.dmPhoneOrientation?.setGame(root, false)) root.querySelector('[data-hc-rotate-guard]').hidden = true;
    clearInterval(timerId);
    timerId = null;
    playTone('win', winnerTeam);

    const isBlue = winnerTeam === 'blue';
    const winnerName = isBlue ? session.blueName : session.redName;
    const modal = root?.querySelector('[data-hc-modal]');
    if (!modal) return;

    modal.hidden = false;
    modal.innerHTML = `
      <div class="dm-hc-modal-card">
        <div class="dm-hc-modal-emoji">🏆</div>
        <h3 class="${winnerTeam}">${esc(winnerName.toUpperCase())} KAZANDI!</h3>
        <p class="dm-hc-modal-sub">${esc(reason)}</p>
        <div class="dm-hc-stats-grid">
          <div class="dm-hc-stat-box blue">
            <small>${esc(session.blueName)}</small>
            Çekiş Gücü: <b>${session.teamStats.blue.pulls}</b><br>
            ${session.playerCount === 4 ? `Çifte Çekiş: <b>${session.teamStats.blue.combos}</b><br>` : ''}
            Yanlış: <b>${session.teamStats.blue.wrong}</b>
          </div>
          <div class="dm-hc-stat-box red">
            <small>${esc(session.redName)}</small>
            Çekiş Gücü: <b>${session.teamStats.red.pulls}</b><br>
            ${session.playerCount === 4 ? `Çifte Çekiş: <b>${session.teamStats.red.combos}</b><br>` : ''}
            Yanlış: <b>${session.teamStats.red.wrong}</b>
          </div>
        </div>
        <div class="dm-hc-modal-btns">
          <button type="button" class="dm-hc-btn-gold" data-hc-again>⚡ Aynı Üniteyle Yeni ${session.playerCount} Oyuncu</button>
          <button type="button" class="dm-hc-btn-soft" data-hc-setup>⚙️ Sınıf / Ünite / Mod Değiştir</button>
        </div>
      </div>
    `;

    window.dmGuardClassroomResult?.(root);
    modal.querySelector('[data-hc-again]').onclick = () => startMatch();
    modal.querySelector('[data-hc-setup]').onclick = () => renderSetup();
  }

  function onViewportChange() {
    if (session?.phase === 'play') {
      syncOrientationGuard();
      updateStadium();
    }
  }
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', onViewportChange);

  window.dmTugOfWar = { open, close };
  window.halatCekmeAc = open;
})();
