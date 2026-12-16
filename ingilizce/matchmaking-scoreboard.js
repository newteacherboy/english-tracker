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

  // Reuse the duel shelf art and its motion settings for every matchmaking mode.
  const fighters = ['blue','red'].map(side =>
    '<span class="dm-mb-fighter dv-'+side+'"><span class="dv-float"><img width="375" height="436" src="friends-assets/papi-'+side+'.webp" alt="" draggable="false" decoding="async"><i></i></span></span>'
  ).join('');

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
        '<div class="dm-mb-fighters" aria-hidden="true">' + fighters + '<span class="dm-mb-vs-badge">VS</span></div>' +
        '<div class="dm-matchboard-players dm-mb-versus">' +
          '<div class="dm-matchboard-player dm-mb-card is-self">' +
            '<div class="dm-mb-card-body">' +
              '<div class="dm-mb-card-top"><span class="dm-mb-tag is-self">Sen</span><span data-match-self class="dm-matchboard-avatar dm-mb-mini-avatar"></span></div>' +
              '<b data-match-self-name>Sen</b>' +
              '<small data-match-self-meta>Hazır</small>' +
            '</div>' +
          '</div>' +

          '<div class="dm-matchboard-player dm-mb-card is-rival' + (opponent ? ' has-rival' : '') + '">' +
            '<div class="dm-mb-card-body is-right">' +
              '<div class="dm-mb-card-top is-right"><span class="dm-mb-tag is-rival">Rakip</span><span data-match-rival class="dm-matchboard-avatar dm-mb-mini-avatar"></span></div>' +
              '<b data-match-name>' + escape(opponent || 'Aranıyor...') + '</b>' +
              '<small data-match-role>' + (opponent ? 'Davetli' : 'Eşit seviye') + '</small>' +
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
