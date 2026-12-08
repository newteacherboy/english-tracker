/* DijiMedu · Birleşik Düello Sonuç Ekranı (Prototip B · Ferah Papi Kartı).
   Canlı Düello, Cümle Yarışı, Kelime Yarışı ve Sapan Düellosu (Canlı + Papi) tek bileşeni kullanır. */
(() => {
  'use strict';
  if (window.dmDuelResult) return;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function initial(name) {
    const clean = String(name || '').trim();
    if (!clean) return 'S';
    if (clean.toLowerCase() === 'papi') return '🦜';
    return clean[0].toLocaleUpperCase('tr-TR');
  }

  function markup(opts) {
    const outcome = opts.outcome === 'win' ? 'win' : opts.outcome === 'draw' ? 'draw' : 'lose';
    const bannerCls = outcome === 'win' ? 'is-win' : outcome === 'draw' ? 'is-draw' : 'is-lose';
    const emblem = outcome === 'win' ? '🏆' : outcome === 'draw' ? '🤝' : '💪';
    const title = opts.title || (outcome === 'win' ? 'KAZANDIN!' : outcome === 'draw' ? 'BERABERE!' : 'İYİ MÜCADELE!');
    const oppName = String(opts.opponentName || 'Rakibin');
    const sub = opts.subtitle || (
      outcome === 'win' ? 'Papi seni alkışlıyor! Harika bir maçtı.'
      : outcome === 'draw' ? 'Başa baş bir mücadele! Bir tur daha dene.'
      : (oppName === 'Papi' ? 'Papi bu kez öne geçti. Rövanş seni bekliyor!' : oppName + ' bu kez öne geçti. Rövanş seni bekliyor!')
    );
    const meName = String(opts.myName || 'Sen');
    const xp = Number(opts.xp || 0);
    const gold = Number(opts.gold || 0);
    const teamPoints = Number(opts.teamPoints || 0);
    const hasRewards = xp > 0 || gold > 0 || teamPoints > 0;
    const againLabel = opts.againLabel || '🔄 Tekrar Oyna';
    const closeLabel = opts.closeLabel || 'Düelloya Dön';
    const showAgain = opts.showAgain !== false;

    return `
      <section class="dm-dr-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <header class="dm-dr-banner ${bannerCls}">
          <div class="dm-dr-top">
            <span>${esc(opts.gameBadge || '⚔️ Düello')}</span>
            ${opts.meta ? `<span class="dm-dr-meta">${esc(opts.meta)}</span>` : ''}
          </div>
          <div class="dm-dr-emblem" aria-hidden="true">${emblem}</div>
          <h2 class="dm-dr-title">${esc(title)}</h2>
          <p class="dm-dr-sub">${esc(sub)}</p>
        </header>
        <div class="dm-dr-body">
          <div class="dm-dr-podium">
            <div class="dm-dr-player ${outcome === 'win' ? 'is-winner' : ''}">
              ${outcome === 'win' ? '<span class="dm-dr-crown" aria-hidden="true">👑</span>' : ''}
              <div class="dm-dr-avatar is-me" aria-hidden="true">${esc(initial(meName))}</div>
              <div class="dm-dr-name">${esc(meName)}</div>
              <div class="dm-dr-score">${esc(opts.myScore || '0')}</div>
              ${opts.myDetail ? `<div class="dm-dr-detail">${esc(opts.myDetail)}</div>` : ''}
            </div>
            <div class="dm-dr-player is-opp-card ${outcome === 'lose' ? 'is-winner' : ''}">
              ${outcome === 'lose' ? '<span class="dm-dr-crown" aria-hidden="true">👑</span>' : ''}
              <div class="dm-dr-avatar is-opp" aria-hidden="true">${esc(initial(oppName))}</div>
              <div class="dm-dr-name">${esc(oppName)}</div>
              <div class="dm-dr-score">${esc(opts.theirScore || '0')}</div>
              ${opts.theirDetail ? `<div class="dm-dr-detail">${esc(opts.theirDetail)}</div>` : ''}
            </div>
          </div>

          <div class="dm-dr-rewards" data-dr-rewards ${hasRewards ? '' : 'hidden'}>
            <div class="dm-dr-rewards-title">Maç Ödüllerin</div>
            <div class="dm-dr-pills">
              ${xp > 0 ? `<span class="dm-dr-pill">⚡ +${xp} XP</span>` : ''}
              ${gold > 0 ? `<span class="dm-dr-pill">🪙 +${gold} Altın</span>` : ''}
              <span class="dm-dr-pill is-team" data-team-credit ${teamPoints > 0 ? '' : 'hidden'}>🛡️ +${teamPoints} Takım</span>
            </div>
          </div>

          ${!hasRewards && opts.noRewardNote ? `<p class="dm-dr-note" data-dr-no-reward>${esc(opts.noRewardNote)}</p>` : ''}

          <div class="dm-dr-actions">
            ${showAgain ? `<button type="button" class="dm-dr-primary" data-again>${esc(againLabel)}</button>` : ''}
            <button type="button" class="dm-dr-secondary" data-close>${esc(closeLabel)}</button>
          </div>
        </div>
      </section>
    `;
  }

  function applyTeamPoints(root, points) {
    const pts = Number(points) || 0;
    if (!root || !pts) return;
    const pill = root.querySelector('[data-team-credit]');
    if (pill) {
      pill.textContent = '🛡️ +' + pts + ' Takım';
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

  window.dmDuelResult = { markup, open, applyTeamPoints };
})();
