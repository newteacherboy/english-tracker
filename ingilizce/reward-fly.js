/* Global center-screen reward animation for Energy, Gold, and XP gains across the entire app. */
(() => {
  'use strict';
  if (window.dmRewardFly) return;

  let ownerKey = '';
  let readyAt = 0;
  let last = { energy: null, gold: null, xp: null };
  let pendingItems = new Map();
  let batchTimer = null;
  let queue = [];
  let running = false;

  const fmt = n => Math.max(0, Math.round(Number(n) || 0)).toLocaleString('tr-TR');
  const finite = n => (Number.isFinite(Number(n)) ? Math.max(0, Math.floor(Number(n))) : null);
  const visible = el => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
  const BLOCKING_PANELS = '#dmStoryLesson,#bzPerde #bzAlan,.game-modal-overlay,#wordWheel,#papiCards,#harfBahcesiOverlay,#baOyunEkrani,#kpKelimeOyunEkrani,#kmPanel .km-sec,#seviyeDisLinkOverlay,#rtProfileBackdrop,.dm-parkur-subpage,.dg-layer,.dm-center-layer,.dm-member-overlay,.rt-overlay,#dmDuelRanking,#tab-magaza.active,#tab-aktiviteler.active,#tab-meduakis.active';

  function isParkurHomeVisible() {
    if (document.hidden) return false;
    const parkur = document.getElementById('tab-dunya');
    if (!parkur || !parkur.classList.contains('active') || !visible(parkur)) return false;
    const duel = document.getElementById('dmDuelHome');
    if (duel && !duel.hidden && visible(duel)) return false;
    if (document.body.matches('.dm-solo-fullstage,.dm-play-session,.dm-game-viewport,.fg-game-locked')) return false;
    if ([...document.querySelectorAll(BLOCKING_PANELS)].some(visible)) return false;
    return true;
  }

  function readSnapshot() {
    const user = typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || '').trim();
    if (!user) return null;
    const y = typeof yo === 'undefined' || !yo ? {} : yo;
    const energy = window.genelEnerjiKalan == null ? null : finite(window.genelEnerjiKalan);
    const gold = y.altin == null ? null : finite(y.altin);
    const xp = y.totalXp == null ? null : finite(y.totalXp);
    return { user, energy, gold, xp, capacity: Number(window.genelEnerjiMax) || 30 };
  }

  function resetBaseline() {
    const snap = readSnapshot();
    ownerKey = snap ? snap.user : '';
    readyAt = Date.now() + 2000;
    last = snap ? { energy: snap.energy, gold: snap.gold, xp: snap.xp } : { energy: null, gold: null, xp: null };
    pendingItems.clear();
    clearTimeout(batchTimer);
  }

  function countUp(el, from, to, duration) {
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function ensureLayer() {
    let layer = document.getElementById('dmRewardFlyLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'dmRewardFlyLayer';
      layer.className = 'dm-rf-layer';
      layer.setAttribute('aria-live', 'polite');
      layer.innerHTML = '<div class="dm-rf-card is-enter"></div>';
      document.body.append(layer);
    }
    return layer;
  }

  function playNext() {
    if (running || !queue.length) return;
    running = true;
    const items = queue.shift();
    const layer = ensureLayer();
    const card = layer.firstElementChild;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    card.innerHTML = items.map(item => {
      if (item.type === 'energy') {
        const cap = Math.max(1, item.capacity || 30);
        const pctFrom = Math.min(100, Math.round((item.from / cap) * 100));
        return '<div class="dm-rf-item">' +
          '<span class="dm-rf-delta is-energy">+' + fmt(item.delta) + ' Enerji</span>' +
          '<div class="dm-rf-bat"><div class="dm-rf-bat-fill" data-rf-bat style="width:' + pctFrom + '%"><span class="dm-rf-shine"></span></div>' +
          '<svg class="dm-rf-bat-bolt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' +
          '<span class="dm-rf-bat-tip"></span></div>' +
          '<b class="dm-rf-val" data-rf-val="energy">' + fmt(item.from) + '</b></div>';
      }
      if (item.type === 'gold') {
        return '<div class="dm-rf-item">' +
          '<span class="dm-rf-delta is-gold">+' + fmt(item.delta) + ' Altın</span>' +
          '<span class="dm-rf-badge is-gold" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#FACC15" stroke="#CA8A04" stroke-width="1.8"/><circle cx="12" cy="12" r="6" fill="#FEF08A"/></svg></span>' +
          '<b class="dm-rf-val" data-rf-val="gold">' + fmt(item.from) + '</b></div>';
      }
      return '<div class="dm-rf-item">' +
        '<span class="dm-rf-delta is-xp">+' + fmt(item.delta) + ' XP</span>' +
        '<span class="dm-rf-badge is-xp" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg></span>' +
        '<b class="dm-rf-val" data-rf-val="xp">' + fmt(item.from) + '</b></div>';
    }).join('');

    card.className = 'dm-rf-card is-enter';
    layer.classList.add('is-open');
    requestAnimationFrame(() => {
      card.classList.remove('is-enter');
      card.classList.add('is-center');
    });

    setTimeout(() => {
      for (const item of items) {
        const valEl = card.querySelector('[data-rf-val="' + item.type + '"]');
        if (valEl) countUp(valEl, item.from, item.to, reduced ? 0 : 620);
        if (item.type === 'energy') {
          const bar = card.querySelector('[data-rf-bat]');
          const cap = Math.max(1, item.capacity || 30);
          if (bar) bar.style.width = Math.min(100, Math.round((item.to / cap) * 100)) + '%';
        }
      }
    }, reduced ? 10 : 280);

    setTimeout(() => {
      card.classList.remove('is-center');
      card.classList.add('is-return');
      layer.classList.remove('is-open');
      setTimeout(() => {
        running = false;
        playNext();
      }, 320);
    }, reduced ? 900 : 1550);
  }

  function flushIfOnParkur() {
    if (running || !pendingItems.size || !isParkurHomeVisible()) return;
    const batch = [...pendingItems.values()];
    pendingItems.clear();
    if (batch.length) {
      queue.push(batch);
      playNext();
    }
  }

  function enqueue(type, from, to, capacity) {
    const delta = to - from;
    if (!(delta > 0)) return;
    const prev = pendingItems.get(type);
    if (prev) {
      prev.to = to;
      prev.delta = prev.to - prev.from;
    } else {
      pendingItems.set(type, { type, from, to, delta, capacity });
    }
    clearTimeout(batchTimer);
    batchTimer = setTimeout(flushIfOnParkur, 220);
  }

  function check() {
    if (document.hidden) return;
    const snap = readSnapshot();
    if (!snap) {
      ownerKey = '';
      last = { energy: null, gold: null, xp: null };
      return;
    }
    if (snap.user !== ownerKey) {
      resetBaseline();
      return;
    }
    const armed = Date.now() >= readyAt;
    for (const key of ['energy', 'gold', 'xp']) {
      const prev = last[key];
      const next = snap[key];
      if (next == null) continue;
      if (prev != null && next > prev && armed) {
        enqueue(key, prev, next, snap.capacity);
      }
      last[key] = next;
    }
    flushIfOnParkur();
  }

  document.addEventListener('dm:login', resetBaseline);
  document.addEventListener('dm:logout', resetBaseline);
  document.addEventListener('dm:state', check);
  document.addEventListener('dm:view-restored', () => setTimeout(flushIfOnParkur, 220));
  document.addEventListener('dm:duel-home-close', () => setTimeout(flushIfOnParkur, 220));
  setInterval(check, 500);
  resetBaseline();

  // Hook into window.dmRewardFx.result so EVERY game, quiz, duel, and gift triggers the center animation reliably.
  function hookRewardFx() {
    const fx = window.dmRewardFx;
    if (!fx || fx._dmCenterHooked || typeof fx.result !== 'function') return false;
    const orig = fx.result.bind(fx);
    fx._dmCenterHooked = true;
    fx.result = function (reward, key) {
      try {
        if (reward && typeof reward === 'object') {
          const snap = readSnapshot();
          const cap = snap?.capacity || 30;
          for (const type of ['energy', 'gold', 'xp']) {
            const delta = Math.floor(Number(reward[type]) || 0);
            if (delta > 0) {
              const cur = snap?.[type] ?? last[type] ?? delta;
              const from = Math.max(0, cur - delta);
              const to = from + delta;
              last[type] = Math.max(last[type] || 0, to);
              enqueue(type, from, to, cap);
            }
          }
        }
      } catch {}
      return orig(reward, key);
    };
    return true;
  }
  if (!hookRewardFx()) {
    let tries = 0;
    const h = setInterval(() => {
      if (hookRewardFx() || ++tries > 30) clearInterval(h);
    }, 250);
  }

  window.dmRewardFly = {
    show(items) {
      if (Array.isArray(items) && items.length) {
        queue.push(items);
        playNext();
      }
    }
  };
})();
