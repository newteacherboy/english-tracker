/* DijiMedu · Kişisel Hesap Oyunları Birleşik Sonuç Ekranı (window.dmGameResult).
   Yalnızca kişisel öğrenci hesaplarındaki oyunlarda kullanılır; öğretmen paneli oyunlarına dokunmaz. */
(() => {
  'use strict';
  if (window.dmGameResult) return;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const THEMES = {
    kartopu: {
      badge: '❄️ Papi Kartopu Düellosu',
      emblem: '☃️',
      banner: 'linear-gradient(135deg, #183b75, #2864a3 58%, #3779ac)',
      btnBg: 'linear-gradient(180deg, #3479b9, #23568c)',
      btnShadow: '#1b3b61',
      stripBg: '#eff6ff',
      stripBorder: '#c8def5'
    },
    surf: {
      badge: '🌊 Papi Dalga Sörfü',
      emblem: '🏄‍♂️',
      banner: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 52%, #14b8a6 100%)',
      btnBg: 'linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%)',
      btnShadow: '#0369a1',
      stripBg: '#f0f9ff',
      stripBorder: '#bae6fd'
    },
    sapan: {
      badge: '🎯 Papi Sapan Fırtınası',
      emblem: '🏰',
      banner: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 52%, #f59e0b 100%)',
      btnBg: 'linear-gradient(180deg, #f59e0b 0%, #d97706 100%)',
      btnShadow: '#92400e',
      stripBg: '#fff7ed',
      stripBorder: '#fed7aa'
    },
    goal: {
      badge: '⚽ Kelime Golü',
      emblem: '⚽',
      banner: 'linear-gradient(135deg, #15803d 0%, #16a34a 52%, #22c55e 100%)',
      btnBg: 'linear-gradient(180deg, #22c55e 0%, #15803d 100%)',
      btnShadow: '#166534',
      stripBg: '#f0fdf4',
      stripBorder: '#bbf7d0'
    },
    balikci: {
      badge: '🎣 Papi Balıkçı',
      emblem: '🐟',
      banner: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 52%, #0e7490 100%)',
      btnBg: 'linear-gradient(180deg, #0891b2 0%, #0e7490 100%)',
      btnShadow: '#164e63',
      stripBg: '#ecfeff',
      stripBorder: '#a5f3fc'
    },
    hazine: {
      badge: '🗺️ Papi Hazine Avı',
      emblem: '💎',
      banner: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 52%, #d97706 100%)',
      btnBg: 'linear-gradient(180deg, #a855f7 0%, #7c3aed 100%)',
      btnShadow: '#5b21b6',
      stripBg: '#faf5ff',
      stripBorder: '#e9d5ff'
    },
    kafa: {
      badge: '🏆 Papi Kafa Kupası',
      emblem: '🥅',
      banner: 'linear-gradient(135deg, #14532d 0%, #15803d 52%, #10b981 100%)',
      btnBg: 'linear-gradient(180deg, #10b981 0%, #15803d 100%)',
      btnShadow: '#14532d',
      stripBg: '#ecfdf5',
      stripBorder: '#a7f3d0'
    },
    vinc: {
      badge: '🏗️ Papi Vinç Operatörü',
      emblem: '🏗️',
      banner: 'linear-gradient(135deg, #1e293b 0%, #0f4c81 52%, #eab308 100%)',
      btnBg: 'linear-gradient(180deg, #eab308 0%, #ca8a04 100%)',
      btnShadow: '#854d0e',
      stripBg: '#fefce8',
      stripBorder: '#fef08a'
    }
  };

  function getHostWindow() {
    try {
      if (window.parent && window.parent !== window && window.parent.location.origin === window.location.origin) {
        return window.parent;
      }
    } catch {}
    return window;
  }

  function isPremiumPro() {
    try {
      const hw = getHostWindow();
      const st = hw.dmAndroidBilling?.status?.() || hw.dmAndroidBilling?.cached?.();
      if (st && st.plan === 'premium_pro') return true;
    } catch {}
    return false;
  }

  function openPremiumPanel(source) {
    const hw = getHostWindow();
    if (hw.DMSatis?.planlar) {
      hw.DMSatis.planlar(source || 'oyun-sonuc', 'premium_pro');
      return true;
    }
    if (hw.dmAndroidBilling?.open) {
      hw.dmAndroidBilling.open(source || 'oyun-sonuc');
      return true;
    }
    hw.yoToast?.('Paketler şu an yüklenemedi. Tekrar dene.');
    return false;
  }

  function isTeacherMode() {
    try {
      if (window.dmTeacherPortalMode) return true;
      if (window.parent && window.parent !== window && window.parent.dmTeacherPortalMode) return true;
    } catch {}
    return false;
  }

  function renderPills(rewards) {
    if (!rewards) return '';
    if (typeof rewards === 'string') return `<span class="dm-gr-pill">${esc(rewards)}</span>`;
    const list = [];
    if (rewards.pendingText) return `<span class="dm-gr-pill">⏳ ${esc(rewards.pendingText)}</span>`;
    if (Number(rewards.xp) > 0) list.push(`<span class="dm-gr-pill">⚡ +${Number(rewards.xp)} XP</span>`);
    if (Number(rewards.gold) > 0) list.push(`<span class="dm-gr-pill">🪙 +${Number(rewards.gold)} Altın</span>`);
    if (Number(rewards.teamPoints) > 0) list.push(`<span class="dm-gr-pill">🛡️ +${Number(rewards.teamPoints)} Takım</span>`);
    if (Array.isArray(rewards.extra)) {
      for (const item of rewards.extra) if (item) list.push(`<span class="dm-gr-pill">${esc(item)}</span>`);
    }
    return list.join('');
  }

  let activeOverlay = null;

  function closeActive() {
    if (activeOverlay) {
      activeOverlay.remove();
      activeOverlay = null;
    }
  }

  function open(opts) {
    if (isTeacherMode()) return null;
    closeActive();
    window.dmScreens?.begin();
    const theme = THEMES[opts.game] || THEMES.surf;
    const stats = (opts.stats || []).slice(0, 3);
    const pillsHtml = renderPills(opts.rewards);
    const hasStrip = !!(opts.highlight && (opts.highlight.title || opts.highlight.desc));

    const overlay = document.createElement('div');
    overlay.className = 'dm-gr-overlay';
    overlay.innerHTML = `
      <div class="dm-gr-card" role="dialog" aria-modal="true" aria-label="${esc(opts.title || 'Tur Tamamlandı')}">
        <div class="dm-gr-banner" style="background:${theme.banner}">
          <div class="dm-gr-banner-inner">
            <div class="dm-gr-top">
              <span class="dm-gr-badge">${esc(opts.badge || theme.badge)}</span>
              ${opts.tag ? `<span class="dm-gr-tag">${esc(opts.tag)}</span>` : ''}
            </div>
            <div class="dm-gr-emblem" aria-hidden="true">${esc(opts.emblem || theme.emblem)}</div>
            <h2 class="dm-gr-title">${esc(opts.title || 'HARİKA OYUN!')}</h2>
            ${opts.quote ? `<p class="dm-gr-quote">${esc(opts.quote)}</p>` : ''}
          </div>
        </div>
        <div class="dm-gr-body">
          ${stats.length ? `<div class="dm-gr-stats">${stats.map((st, idx) => `
            <div class="dm-gr-stat ${idx === 1 ? 'is-accent' : ''}">
              <div class="dm-gr-stat-icon" aria-hidden="true">${esc(st.icon || '✨')}</div>
              <div class="dm-gr-stat-val">${esc(st.value ?? '0')}</div>
              <div class="dm-gr-stat-lbl">${esc(st.label || '')}</div>
            </div>`).join('')}</div>` : ''}

          ${hasStrip ? `
            <div class="dm-gr-strip" style="background:${theme.stripBg};border-color:${theme.stripBorder}">
              <span class="dm-gr-strip-icon" aria-hidden="true">${esc(opts.highlight.icon || '✨')}</span>
              <div class="dm-gr-strip-copy">
                <div class="dm-gr-strip-title">${esc(opts.highlight.title || '')}</div>
                ${opts.highlight.desc ? `<div class="dm-gr-strip-desc">${esc(opts.highlight.desc)}</div>` : ''}
              </div>
            </div>` : ''}

          <div class="dm-gr-rewards" data-gr-rewards ${pillsHtml ? '' : 'hidden'}>
            <div class="dm-gr-rewards-title">Kazandığın Ödüller</div>
            <div class="dm-gr-pills" data-gr-pills>${pillsHtml}</div>
          </div>

          <div class="dm-gr-actions">
            ${opts.onPrimary ? `<button type="button" class="dm-gr-primary" data-gr-primary style="background:${theme.btnBg};--dm-gr-shadow:${theme.btnShadow}">${esc(opts.primaryLabel || '🔄 Tekrar Oyna')}</button>` : ''}
            ${opts.onExtra ? `<button type="button" class="dm-gr-extra" data-gr-extra>${esc(opts.extraLabel || '🎬 Reklam İzle +1 Hak')}</button>` : ''}
            ${opts.showPremium !== false && !isPremiumPro() ? `<button type="button" class="dm-gr-premium" data-gr-premium>${esc(opts.premiumLabel || '👑 Premium Pro ile Sınırsız Oyna')}</button>` : ''}
            <button type="button" class="dm-gr-secondary" data-gr-close>${esc(opts.closeLabel || 'Oyunlara Dön')}</button>
          </div>
        </div>
      </div>
    `;

    document.body.append(overlay);
    activeOverlay = overlay;

    const close = () => {
      if (activeOverlay === overlay) activeOverlay = null;
      overlay.remove();
    };

    const primaryBtn = overlay.querySelector('[data-gr-primary]');
    if (primaryBtn) {
      if (opts.primaryDisabled) primaryBtn.disabled = true;
      primaryBtn.onclick = () => {
        close();
        opts.onPrimary?.();
      };
    }
    const extraBtn = overlay.querySelector('[data-gr-extra]');
    if (extraBtn) {
      extraBtn.onclick = () => {
        close();
        opts.onExtra?.();
      };
    }
    const premiumBtn = overlay.querySelector('[data-gr-premium]');
    if (premiumBtn) {
      premiumBtn.onclick = () => {
        close();
        if (typeof opts.onPremium === 'function') {
          opts.onPremium();
          return;
        }
        opts.onClose?.();
        setTimeout(() => openPremiumPanel('oyun-sonuc-' + (opts.game || 'genel')), 40);
      };
    }
    const closeBtn = overlay.querySelector('[data-gr-close]');
    if (closeBtn) {
      closeBtn.onclick = () => {
        close();
        opts.onClose?.();
      };
    }

    overlay.querySelector('button:not(:disabled)')?.focus();

    return {
      el: overlay,
      setRewards(nextRewards) {
        if (!overlay.isConnected) return;
        const html = renderPills(nextRewards);
        const box = overlay.querySelector('[data-gr-rewards]');
        const pills = overlay.querySelector('[data-gr-pills]');
        if (pills) pills.innerHTML = html;
        if (box) box.hidden = !html;
      },
      setPrimary({ label, disabled }) {
        if (!overlay.isConnected || !primaryBtn) return;
        if (label != null) primaryBtn.textContent = label;
        if (disabled != null) primaryBtn.disabled = !!disabled;
      },
      close
    };
  }

  window.dmGameResult = { THEMES, open, close: closeActive, isTeacherMode };
})();
