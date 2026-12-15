(() => {
  'use strict';

  const escape = text => String(text ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const keyed = new WeakMap();

  const GAME_META = {
    duel: {
      label: 'Canlı Quiz',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5"/><circle cx="12" cy="17.5" r=".8" fill="currentColor"/></svg>'
    },
    race: {
      label: 'Canlı Yarış',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 17l1.5-6h9L18 17"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/></svg>'
    },
    sapan: {
      label: 'Sapan Düellosu',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20v-7M12 13L7 5M12 13l5-8"/></svg>'
    },
    'sentence-race': {
      label: 'Ralli Yap',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V5h11l-2.5 4L16 13H5"/></svg>'
    }
  };

  const DEFAULT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6"/><path d="M8 16l-4 4"/></svg>';

  const PAPI_WARRIOR_SVG = `<svg class="dm-mb-papi-svg" width="88" height="88" viewBox="20 15 360 355" aria-hidden="true">
    <defs>
      <radialGradient id="dmMbBody" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#5FE3D5"/><stop offset=".55" stop-color="#22BFB2"/><stop offset="1" stop-color="#128E8F"/></radialGradient>
      <linearGradient id="dmMbWing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1DAFA6"/><stop offset=".7" stop-color="#1688A3"/><stop offset="1" stop-color="#6A47E8"/></linearGradient>
      <linearGradient id="dmMbCrest" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5B33D6"/><stop offset="1" stop-color="#A47CFF"/></linearGradient>
      <linearGradient id="dmMbBeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC14D"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient>
      <radialGradient id="dmMbBelly" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#D4FFF6"/><stop offset="1" stop-color="#8FE8DA"/></radialGradient>
      <linearGradient id="dmMbBlade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E2E8F0"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>
      <linearGradient id="dmMbHilt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE066"/><stop offset="1" stop-color="#D97706"/></linearGradient>
    </defs>
    <g opacity="0.96">
      <g transform="translate(200, 195) rotate(-42) translate(-200, -195)">
        <path d="M200 12 L218 46 L213 284 L187 284 L182 46 Z" fill="url(#dmMbBlade)" stroke="#64748B" stroke-width="3"/>
        <line x1="200" y1="28" x2="200" y2="276" stroke="#FFFFFF" stroke-width="4" opacity=".9"/>
        <rect x="166" y="278" width="68" height="16" rx="7" fill="url(#dmMbHilt)" stroke="#92400E" stroke-width="2.5"/>
        <rect x="191" y="294" width="18" height="44" rx="5" fill="#7F1D1D" stroke="#450A0A" stroke-width="2"/>
        <circle cx="200" cy="346" r="12" fill="url(#dmMbHilt)" stroke="#92400E" stroke-width="2.5"/>
      </g>
      <g transform="translate(200, 195) rotate(42) translate(-200, -195)">
        <path d="M200 12 L218 46 L213 284 L187 284 L182 46 Z" fill="url(#dmMbBlade)" stroke="#64748B" stroke-width="3"/>
        <line x1="200" y1="28" x2="200" y2="276" stroke="#FFFFFF" stroke-width="4" opacity=".9"/>
        <rect x="166" y="278" width="68" height="16" rx="7" fill="url(#dmMbHilt)" stroke="#92400E" stroke-width="2.5"/>
        <rect x="191" y="294" width="18" height="44" rx="5" fill="#7F1D1D" stroke="#450A0A" stroke-width="2"/>
        <circle cx="200" cy="346" r="12" fill="url(#dmMbHilt)" stroke="#92400E" stroke-width="2.5"/>
      </g>
    </g>
    <g stroke="#FFD43B" stroke-width="9" stroke-linecap="round" fill="none"><path d="M174 340 l-10 18 M174 340 l0 20 M174 340 l10 18"/><path d="M226 340 l-10 18 M226 340 l0 20 M226 340 l10 18"/></g>
    <path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z" fill="#6236D9"/>
    <path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z" fill="#6236D9"/>
    <path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z" fill="url(#dmMbCrest)"/>
    <path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z" fill="url(#dmMbBody)"/>
    <path d="M200 236 C 242 236, 264 268, 260 302 C 256 332, 232 344, 200 344 C 168 344, 144 332, 140 302 C 136 268, 158 236, 200 236 Z" fill="url(#dmMbBelly)"/>
    <ellipse cx="200" cy="192" rx="80" ry="48" fill="#C9FFF4" opacity=".5"/>
    <path d="M113 156 C 154 140, 246 140, 287 156 L 291 178 C 248 164, 152 164, 109 178 Z" fill="#1E1B2E"/>
    <polygon points="200,145 212,158 200,171 188,158" fill="#FFD43B"/>
    <g><ellipse cx="168" cy="194" rx="23" ry="23" fill="#fff"/><circle cx="172" cy="196" r="12" fill="#1B1F3B"/><circle cx="176" cy="191" r="4.2" fill="#fff"/><path d="M140 170 L 194 187 L 194 166 L 140 166 Z" fill="#1FB3A6"/></g>
    <g><ellipse cx="232" cy="194" rx="23" ry="23" fill="#fff"/><circle cx="228" cy="196" r="12" fill="#1B1F3B"/><circle cx="232" cy="191" r="4.2" fill="#fff"/><path d="M260 170 L 206 187 L 206 166 L 260 166 Z" fill="#1FB3A6"/></g>
    <path d="M140 170 L 191 188" stroke="#3B1E9C" stroke-width="10" stroke-linecap="round"/>
    <path d="M260 170 L 209 188" stroke="#3B1E9C" stroke-width="10" stroke-linecap="round"/>
    <path d="M181 213 C 188 204, 212 204, 219 213 C 226 226, 218 244, 200 253 C 182 244, 174 226, 181 213 Z" fill="url(#dmMbBeak)"/>
    <path d="M118 208 C 78 196, 62 224, 72 258 C 78 274, 102 276, 112 260 C 122 244, 126 224, 118 208 Z" fill="url(#dmMbWing)"/>
    <path d="M282 208 C 322 196, 338 224, 328 258 C 322 274, 298 276, 288 260 C 278 244, 274 224, 282 208 Z" fill="url(#dmMbWing)"/>
  </svg>`;

  const PAPI_SILHOUETTE_SVG = `<svg class="dm-mb-sil-svg" width="88" height="88" viewBox="20 15 360 355" aria-hidden="true">
    <g fill="#0c2b34" stroke="#2dd4bf" stroke-width="5" stroke-opacity=".58">
      <path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z"/>
      <path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z"/>
      <path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z"/>
      <path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z"/>
      <path d="M118 208 C 78 196, 62 224, 72 258 C 78 274, 102 276, 112 260 C 122 244, 126 224, 118 208 Z"/>
      <path d="M282 208 C 322 196, 338 224, 328 258 C 322 274, 298 276, 288 260 C 278 244, 274 224, 282 208 Z"/>
    </g>
  </svg>`;

  function resolveMeta(game) {
    const key = String(game || 'duel');
    if (GAME_META[key]) return GAME_META[key];
    const clean = key.replace(/[-_]+/g, ' ').trim();
    const label = clean ? clean.charAt(0).toLocaleUpperCase('tr-TR') + clean.slice(1) : 'Canlı Düello';
    return { label, icon: DEFAULT_ICON };
  }

  function markup(game, seconds, opponent, title, detail, actions, cancelLabel = 'İptal et') {
    const safeGame = String(game || 'duel').replace(/[^a-z0-9_-]/gi, '');
    const meta = resolveMeta(game);
    const secText = String(Math.max(0, Number(seconds) || 0)).padStart(2, '0');
    return '<section class="dm-matchboard dm-matchboard-' + safeGame + ' dm-mb-v3" aria-label="' + escape(meta.label) + '">' +
      '<header class="dm-mb-head">' +
        '<button type="button" class="dm-mb-back" data-match-close aria-label="Geri dön">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
        '</button>' +
        '<div class="dm-mb-mode-pill"><span class="dm-mb-mode-ico" aria-hidden="true">' + meta.icon + '</span><strong>' + escape(meta.label) + '</strong></div>' +
        '<span class="dm-mb-head-spacer" aria-hidden="true"></span>' +
      '</header>' +

      '<div class="dm-mb-arena">' +
        '<div class="dm-matchboard-players dm-mb-versus">' +
          '<div class="dm-matchboard-player dm-mb-card is-self">' +
            '<div class="dm-mb-papi-stage" aria-hidden="true">' + PAPI_WARRIOR_SVG + '</div>' +
            '<div class="dm-mb-card-body">' +
              '<div class="dm-mb-card-top"><span class="dm-mb-tag is-self">Sen</span><span data-match-self class="dm-matchboard-avatar" hidden></span></div>' +
              '<b data-match-self-name>Sen</b>' +
              '<small data-match-self-meta>Hazır</small>' +
            '</div>' +
          '</div>' +

          '<div class="dm-mb-vs-divider" aria-hidden="true">' +
            '<span class="dm-mb-vs-line"></span>' +
            '<span class="dm-mb-vs-badge">VS</span>' +
            '<span class="dm-mb-vs-line"></span>' +
          '</div>' +

          '<div class="dm-matchboard-player dm-mb-card is-rival' + (opponent ? ' has-rival' : '') + '">' +
            '<div class="dm-mb-card-body is-right">' +
              '<div class="dm-mb-card-top is-right"><span class="dm-mb-tag is-rival">Rakip</span></div>' +
              '<b data-match-name>' + escape(opponent || 'Aranıyor...') + '</b>' +
              '<small data-match-role>' + (opponent ? 'Davetli' : 'Eşit seviye') + '</small>' +
            '</div>' +
            '<div class="dm-mb-rival-stage">' +
              '<span class="dm-mb-sil-wrap" aria-hidden="true">' + PAPI_SILHOUETTE_SVG + '<em class="dm-mb-qmark">?</em></span>' +
              '<span data-match-rival class="dm-matchboard-avatar dm-mb-rival-avatar"></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="dm-mb-footer">' +
        '<div class="dm-matchboard-copy dm-mb-copy" role="status">' +
          '<span data-match-state>Eşleştirme</span>' +
          '<h2 data-title>' + escape(title) + '</h2>' +
          '<p data-status>' + escape(detail) + '</p>' +
        '</div>' +
        '<div class="dm-matchboard-clock dm-mb-timer-box" role="timer" aria-label="Arena Saati">' +
          '<div class="dm-mb-timer-row">' +
            '<span class="dm-mb-timer-hint">Papi yedekte</span>' +
            '<span class="dm-mb-timer-val"><strong data-timer>' + secText + '</strong> <small>sn</small></span>' +
          '</div>' +
          '<div class="dm-mb-bar-track"><div class="dm-mb-bar-fill"></div></div>' +
        '</div>' +
        '<div class="dm-matchboard-actions dm-mb-actions" data-actions>' +
          (actions || '') +
          '<button type="button" data-match-cancel>' + escape(cancelLabel) + '</button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function avatar(node, name, profile) {
    if (!node) return;
    node.innerHTML = name ? (window.dmStarterAvatar?.(name,44)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">') : '?';
    if (name) {
      const html = window.karakterSvg?.(name, 44, profile);
      if (html) node.innerHTML = html;
    }
    window.dmMemberAvatar?.bind(node, name, profile?.membership_tier);
  }

  function bind(layer, player, opponent, cancel) {
    const board = layer.querySelector('.dm-matchboard');
    const counter = board.querySelector('[data-timer]');
    const rival = board.querySelector('[data-match-rival]');
    const rivalCard = board.querySelector('.dm-mb-card.is-rival');
    layer.classList.add('dm-match-wait');
    board.querySelector('[data-match-close]').onclick = cancel;
    board.querySelector('[data-match-cancel]').onclick = cancel;

    const selfName = player || window.aktifKullanici || window.yo?.ad || 'Sen';
    const selfNameEl = board.querySelector('[data-match-self-name]');
    const selfMetaEl = board.querySelector('[data-match-self-meta]');
    if (selfNameEl) selfNameEl.textContent = selfName;
    const lvl = Number(window.yo?.seviye || window.yo?.level || 0);
    if (selfMetaEl) selfMetaEl.textContent = lvl > 0 ? ('Seviye ' + lvl + ' · Hazır') : 'Hazır';

    avatar(board.querySelector('[data-match-self]'), selfName);
    avatar(rival, opponent);

    function showOpponent(name, role = 'Rakip', profile) {
      if (!name) return;
      board.querySelector('[data-match-name]').textContent = name;
      board.querySelector('[data-match-role]').textContent = role;
      if (rivalCard) rivalCard.classList.add('has-rival');
      if (rival.dataset.name !== name || profile) {
        rival.dataset.name = name;
        avatar(rival, name, profile);
      }
    }

    const view = {
      clock: counter,
      opponent: showOpponent,
      progress(seconds, duration, audible = true) {
        const value = String(Math.max(0, Math.round(seconds))).padStart(2, '0');
        if (audible && seconds > 0 && value !== counter.textContent) {
          window.dmAnswerAudio?.cue?.(seconds <= 3 ? 'matchmakingUrgent' : 'matchmakingTick');
        }
        if (counter.textContent !== value) {
          counter.textContent = value;
          const timerBox = counter.closest('.dm-matchboard-clock');
          if (timerBox) timerBox.toggleAttribute('data-urgent', seconds > 0 && seconds <= 3);
        }
        const ratio = duration > 0 ? Math.max(0, Math.min(1, seconds / duration)) : 0;
        board.style.setProperty('--dm-match-progress', String(ratio));
      },
      phase(label, title, detail) {
        board.querySelector('[data-match-state]').textContent = label;
        board.querySelector('[data-title]').textContent = title;
        board.querySelector('[data-status]').textContent = detail;
      },
      loadRival(rpc, game, id, name) {
        if (!name || !id || (rival.dataset.match === id && rival.dataset.profileName === name)) return;
        rival.dataset.match = id;
        rival.dataset.profileName = name;
        rpc('dm_matchmaking_avatar', { p_game: game, p_match: id }).then(profile => {
          if (!board.isConnected || rival.dataset.name !== name || rival.dataset.match !== id || !Object.keys(profile || {}).length) return;
          avatar(rival, name, profile);
        }).catch(() => {
          if (rival.dataset.match === id && rival.dataset.profileName === name) delete rival.dataset.match;
        });
      }
    };

    showOpponent(opponent, 'Davetli');
    keyed.set(counter, view);
    return view;
  }

  window.dmMatchScoreboard = { markup, bind, forClock: clock => keyed.get(clock) };
})();
