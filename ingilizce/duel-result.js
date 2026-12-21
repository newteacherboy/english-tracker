/* DijiMedu · Birleşik Tam Ekran Düello Sonuç Ekranı (Sonuç B · Ferah Podyum, 0 görsel)
   Canlı Quiz, Canlı Yarış, Sapan Düellosu, Ralli Yap ve tüm yeni düellolar tek bileşeni kullanır. */
(() => {
  'use strict';
  if (window.dmDuelResult) return;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const stripEmoji = s => String(s ?? '').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D\s]+/u, '').trim();

  const ICONS = {
    xp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>',
    gold: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#fbbf24" stroke="#b45309" stroke-width="2"/><path d="M12 7.5 13.4 10.4 16.5 10.8 14.2 13 14.8 16.1 12 14.6 9.2 16.1 9.8 13 7.5 10.8 10.6 10.4 12 7.5Z" fill="#fff7ed"/></svg>',
    team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2H3v-2Zm0-2L5 7l5 4 2-6 2 6 5-4 2 9H3Z"/></svg>',
    wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  function papiHeroSvg(outcome) {
    const happy = outcome !== 'lose';
    return `<svg class="dm-dr-papi-svg" viewBox="20 15 360 355" aria-hidden="true">
      <defs>
        <radialGradient id="drBody" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#5FE3D5"/><stop offset=".55" stop-color="#22BFB2"/><stop offset="1" stop-color="#128E8F"/></radialGradient>
        <linearGradient id="drWing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1DAFA6"/><stop offset=".7" stop-color="#1688A3"/><stop offset="1" stop-color="#6A47E8"/></linearGradient>
        <linearGradient id="drCrest" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5B33D6"/><stop offset="1" stop-color="#A47CFF"/></linearGradient>
        <linearGradient id="drBeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC14D"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient>
        <radialGradient id="drBelly" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#D4FFF6"/><stop offset="1" stop-color="#8FE8DA"/></radialGradient>
      </defs>
      <g stroke="#FFD43B" stroke-width="9" stroke-linecap="round" fill="none"><path d="M174 340 l-10 18 M174 340 l0 20 M174 340 l10 18"/><path d="M226 340 l-10 18 M226 340 l0 20 M226 340 l10 18"/></g>
      <path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z" fill="#6236D9"/>
      <path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z" fill="#6236D9"/>
      <path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z" fill="url(#drCrest)"/>
      ${happy
        ? '<path d="M116 216 C 68 176, 52 142, 74 126 C 96 118, 120 154, 126 196 Z" fill="url(#drWing)"/><path d="M284 216 C 332 176, 348 142, 326 126 C 304 118, 280 154, 274 196 Z" fill="url(#drWing)"/>'
        : '<path d="M118 208 C 78 196, 62 224, 72 258 C 78 274, 102 276, 112 260 C 122 244, 126 224, 118 208 Z" fill="url(#drWing)"/><path d="M282 208 C 322 196, 338 224, 328 258 C 322 274, 298 276, 288 260 C 278 244, 274 224, 282 208 Z" fill="url(#drWing)"/>'}
      <path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z" fill="url(#drBody)"/>
      <path d="M200 236 C 242 236, 264 268, 260 302 C 256 332, 232 344, 200 344 C 168 344, 144 332, 140 302 C 136 268, 158 236, 200 236 Z" fill="url(#drBelly)"/>
      <ellipse cx="200" cy="192" rx="80" ry="48" fill="#C9FFF4" opacity=".5"/>
      <g><ellipse cx="168" cy="192" rx="23" ry="24" fill="#fff"/><circle cx="171" cy="192" r="12.5" fill="#1B1F3B"/><circle cx="176" cy="186" r="4.8" fill="#fff"/></g>
      <g><ellipse cx="232" cy="192" rx="23" ry="24" fill="#fff"/><circle cx="229" cy="192" r="12.5" fill="#1B1F3B"/><circle cx="234" cy="186" r="4.8" fill="#fff"/></g>
      ${happy
        ? '<ellipse cx="138" cy="216" rx="13" ry="8" fill="#fb7185" opacity=".45"/><ellipse cx="262" cy="216" rx="13" ry="8" fill="#fb7185" opacity=".45"/>'
        : '<path d="M142 172 L 191 186" stroke="#3B1E9C" stroke-width="9" stroke-linecap="round"/><path d="M258 172 L 209 186" stroke="#3B1E9C" stroke-width="9" stroke-linecap="round"/>'}
      <path d="M181 213 C 188 204, 212 204, 219 213 C 226 226, 218 244, 200 253 C 182 244, 174 226, 181 213 Z" fill="url(#drBeak)"/>
      ${happy ? '<path d="M188 224 Q 200 241 212 224 Z" fill="#9f1239"/><path d="M74 88 l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#fde047"/><path d="M326 84 l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fde047"/>' : ''}
    </svg>`;
  }

  function avatarMarkup(name) {
    const clean = String(name || '').trim();
    if (clean.toLowerCase() === 'papi') {
      return '<svg viewBox="90 95 220 220" aria-hidden="true"><circle cx="200" cy="205" r="95" fill="#22BFB2"/><ellipse cx="172" cy="192" rx="20" ry="22" fill="#fff"/><circle cx="175" cy="192" r="10" fill="#1B1F3B"/><ellipse cx="228" cy="192" rx="20" ry="22" fill="#fff"/><circle cx="225" cy="192" r="10" fill="#1B1F3B"/><path d="M184 214 C 190 206, 210 206, 216 214 C 221 224, 214 238, 200 245 C 186 238, 179 224, 184 214 Z" fill="#FF9F2E"/></svg>';
    }
    const svg = clean ? window.karakterSvg?.(clean, 52) : '';
    if (svg) return svg;
    return (window.dmStarterAvatar?.(clean,52)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
  }

  function resolveTitle(outcome, rawTitle) {
    const given = String(rawTitle || '').trim();
    if (outcome === 'lose') {
      if (!given || /mücadele/i.test(given)) return 'KAYBETTİN!';
      return given;
    }
    if (given) return given;
    return outcome === 'win' ? 'KAZANDIN!' : 'BERABERE!';
  }

  function markup(opts) {
    const outcome = opts.outcome === 'win' ? 'win' : opts.outcome === 'draw' ? 'draw' : 'lose';
    const bannerCls = outcome === 'win' ? 'is-win' : outcome === 'draw' ? 'is-draw' : 'is-lose';
    const title = resolveTitle(outcome, opts.title);
    const oppName = String(opts.opponentName || 'Rakibin');
    const sub = opts.subtitle || (
      outcome === 'win' ? 'Papi seni alkışlıyor! Harika bir maçtı.'
      : outcome === 'draw' ? 'Başa baş bir mücadele! Bir tur daha dene.'
      : (oppName === 'Papi' ? 'Papi bu kez öne geçti. Rövanş seni bekliyor!' : oppName + ' bu kez öne geçti. Rövanş seni bekliyor!')
    );
    const meName = String(opts.myName || window.aktifKullanici || 'Sen');
    const xp = Number(opts.xp || 0);
    const gold = Number(opts.gold || 0);
    const teamPoints = Number(opts.teamPoints || 0);
    const hasRewards = xp > 0 || gold > 0 || teamPoints > 0;
    const gameBadge = stripEmoji(opts.gameBadge || 'Düello') || 'Düello';
    const againLabel = stripEmoji(opts.againLabel || 'Tekrar Oyna') || 'Tekrar Oyna';
    const closeLabel = opts.closeLabel || 'Düelloya Dön';
    const showAgain = opts.showAgain !== false;

    return `
      <div class="dm-dr-card dm-dr-full" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="dm-dr-banner ${bannerCls}">
          <div class="dm-dr-banner-inner">
            <div class="dm-dr-top">
              <span class="dm-dr-badge">${esc(gameBadge)}</span>
              ${opts.meta ? `<span class="dm-dr-meta">${esc(opts.meta)}</span>` : ''}
            </div>
            <div class="dm-dr-hero">
              <div class="dm-dr-papi-wrap" aria-hidden="true">${papiHeroSvg(outcome)}</div>
              <div class="dm-dr-hero-copy">
                <h2 class="dm-dr-title">${esc(title)}</h2>
                <p class="dm-dr-sub">${esc(sub)}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="dm-dr-body">
          <div class="dm-dr-podium">
            <div class="dm-dr-player ${outcome === 'win' ? 'is-winner' : ''}">
              ${outcome === 'win' ? `<span class="dm-dr-crown" aria-hidden="true">${ICONS.crown} KAZANAN</span>` : ''}
              <div class="dm-dr-avatar is-me" ${window.dmMemberAvatar?.attrs(meName)||''} aria-hidden="true">${avatarMarkup(meName)}</div>
              <div class="dm-dr-name">${esc(meName)}</div>
              <div class="dm-dr-score">${esc(opts.myScore || '0')}</div>
              ${opts.myDetail ? `<div class="dm-dr-detail">${esc(opts.myDetail)}</div>` : ''}
            </div>
            <div class="dm-dr-player is-opp-card ${outcome === 'lose' ? 'is-winner' : ''}">
              ${outcome === 'lose' ? `<span class="dm-dr-crown" aria-hidden="true">${ICONS.crown} KAZANAN</span>` : ''}
              <div class="dm-dr-avatar is-opp" ${window.dmMemberAvatar?.attrs(oppName)||''} aria-hidden="true">${avatarMarkup(oppName)}</div>
              <div class="dm-dr-name">${esc(oppName)}</div>
              <div class="dm-dr-score">${esc(opts.theirScore || '0')}</div>
              ${opts.theirDetail ? `<div class="dm-dr-detail">${esc(opts.theirDetail)}</div>` : ''}
            </div>
          </div>

          <div class="dm-dr-rewards" data-dr-rewards ${hasRewards ? '' : 'hidden'}>
            <div class="dm-dr-rewards-title">Maç Ödüllerin</div>
            <div class="dm-dr-pills">
              ${xp > 0 ? `<span class="dm-dr-pill is-xp">${ICONS.xp} +${xp} XP</span>` : ''}
              ${gold > 0 ? `<span class="dm-dr-pill is-gold">${ICONS.gold} +${gold} Altın</span>` : ''}
              <span class="dm-dr-pill is-team" data-team-credit ${teamPoints > 0 ? '' : 'hidden'}>${ICONS.team} +${teamPoints} Takım</span>
            </div>
          </div>

          ${!hasRewards && opts.noRewardNote ? `<p class="dm-dr-note" data-dr-no-reward>${esc(opts.noRewardNote)}</p>` : ''}

          <div class="dm-dr-actions">
            ${showAgain ? `<button type="button" class="dm-dr-primary" data-again><span class="dm-dr-btn-ico">${ICONS.replay}</span><span>${esc(againLabel)}</span></button>` : ''}
            <button type="button" class="dm-dr-secondary" data-close>${esc(closeLabel)}</button>
          </div>
        </div>
      </div>
    `;
  }

  function waitingMarkup(opts) {
    const meName = String(opts.myName || window.aktifKullanici || 'Sen');
    const oppName = String(opts.opponentName || 'Rakibin');
    const title = opts.title || 'SORULARINI TAMAMLADIN!';
    const subtitle = opts.subtitle || (oppName + ' henüz oynuyor. Bitirince sonuç ekranı otomatik açılacak.');
    const gameBadge = stripEmoji(opts.gameBadge || 'Canlı Düello') || 'Canlı Düello';
    const showAction = !!opts.actionLabel;
    return `
      <div class="dm-dr-card dm-dr-full dm-dr-wait-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="dm-dr-banner is-wait">
          <div class="dm-dr-banner-inner">
            <div class="dm-dr-top">
              <span class="dm-dr-badge">${esc(gameBadge)}</span>
              ${opts.meta ? `<span class="dm-dr-meta">${esc(opts.meta)}</span>` : ''}
            </div>
            <div class="dm-dr-hero">
              <div class="dm-dr-wait-ico" aria-hidden="true">${ICONS.wait}</div>
              <div class="dm-dr-hero-copy">
                <h2 class="dm-dr-title">${esc(title)}</h2>
                <p class="dm-dr-sub" data-dr-wait-sub>${esc(subtitle)}</p>
              </div>
            </div>
          </div>
        </div>
        <div class="dm-dr-body">
          <div class="dm-dr-podium">
            <div class="dm-dr-player is-done-card">
              <div class="dm-dr-avatar is-me" ${window.dmMemberAvatar?.attrs(meName)||''} aria-hidden="true">${avatarMarkup(meName)}</div>
              <div class="dm-dr-name">${esc(meName)}</div>
              <div class="dm-dr-score" data-dr-my-score>${esc(opts.myScore || 'Tamamlandı')}</div>
              <div class="dm-dr-detail is-ready" data-dr-my-detail>${esc(opts.myDetail || '✓ Hazır')}</div>
            </div>
            <div class="dm-dr-player is-opp-card is-playing-card">
              <div class="dm-dr-avatar is-opp" ${window.dmMemberAvatar?.attrs(oppName)||''} aria-hidden="true">${avatarMarkup(oppName)}</div>
              <div class="dm-dr-name">${esc(oppName)}</div>
              <div class="dm-dr-score" data-dr-their-score>${esc(opts.theirScore || '…')}</div>
              <div class="dm-dr-detail is-live" data-dr-their-detail>${esc(opts.theirDetail || 'Oynuyor…')}</div>
            </div>
          </div>
          <div class="dm-dr-wait-bar" aria-hidden="true"><span></span></div>
          ${showAction ? `<div class="dm-dr-actions"><button type="button" class="dm-dr-secondary" data-wait-action>${esc(opts.actionLabel)}</button></div>` : ''}
        </div>
      </div>
    `;
  }

  function openWaiting(opts) {
    const overlay = document.createElement('div');
    overlay.className = 'dm-dr-overlay';
    overlay.innerHTML = waitingMarkup(opts);
    document.body.append(overlay);
    const btn = overlay.querySelector('[data-wait-action]');
    if (btn && typeof opts.onAction === 'function') {
      btn.onclick = () => opts.onAction();
    }
    return {
      el: overlay,
      update(next) {
        if (!overlay.isConnected) return;
        const set = (sel, val) => { const n = overlay.querySelector(sel); if (n && val != null) n.textContent = String(val); };
        set('[data-dr-wait-sub]', next.subtitle);
        set('[data-dr-my-score]', next.myScore);
        set('[data-dr-my-detail]', next.myDetail);
        set('[data-dr-their-score]', next.theirScore);
        set('[data-dr-their-detail]', next.theirDetail);
      },
      close() { overlay.remove(); }
    };
  }

  function applyTeamPoints(root, points) {
    const pts = Number(points) || 0;
    if (!root || !pts) return;
    const pill = root.querySelector('[data-team-credit]');
    if (pill) {
      pill.innerHTML = ICONS.team + ' +' + pts + ' Takım';
      pill.hidden = false;
    }
    const box = root.querySelector('[data-dr-rewards]');
    if (box) box.hidden = false;
    const note = root.querySelector('[data-dr-no-reward]');
    if (note) note.hidden = true;
  }

  function open(opts) {
    const overlay = document.createElement('div');
    overlay.className = 'dm-dr-overlay';
    overlay.innerHTML = markup(opts);
    document.body.append(overlay);

    const close = () => {
      overlay.remove();
      opts.onClose?.();
    };
    const closeBtn = overlay.querySelector('[data-close]');
    if (closeBtn) closeBtn.onclick = close;
    const againBtn = overlay.querySelector('[data-again]');
    if (againBtn) {
      againBtn.onclick = () => {
        overlay.remove();
        opts.onAgain?.();
      };
    }
    overlay.querySelector('button')?.focus();
    return {
      el: overlay,
      setTeamPoints: pts => applyTeamPoints(overlay, pts),
      close
    };
  }

  window.dmDuelResult = { markup, waitingMarkup, open, openWaiting, applyTeamPoints };
})();
