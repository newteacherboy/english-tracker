(() => {
  'use strict';

  const names = { pro: 'PRO', premium_pro: 'PREMIUM PRO' };
  const validTier = tier => Object.hasOwn(names, tier) ? tier : tier === 'free' ? tier : '';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const selector = '[data-dm-avatar], [data-dm-avatar-label]';
  const cache = new Map();
  const pending = new Set();
  let token = '';
  let timer;
  let inFlight = null;

  function attrs(name, tier) {
    return 'data-dm-avatar="' + escape(name) + '" data-dm-avatar-plan="' + validTier(tier) + '"';
  }

  function label(name, tier) {
    const plan = validTier(tier);
    return '<span class="dm-avatar-label" data-dm-avatar-label="' + escape(name) +
      '" data-dm-avatar-plan="' + plan + '"' + (names[plan] ? ' data-dm-avatar-tier="' + plan + '"' : ' hidden') +
      '>' + (names[plan] || '') + '</span>';
  }

  function apply(node, tier) {
    const text = names[tier];
    if (text) node.dataset.dmAvatarTier = tier;
    else delete node.dataset.dmAvatarTier;

    if (node.hasAttribute('data-dm-avatar-label')) {
      if (node.textContent !== (text || '')) node.textContent = text || '';
      node.hidden = !text;
      return;
    }

    let frame = node.querySelector(':scope > .dm-avatar-frame');
    if (text && !frame) {
      frame = document.createElement('span');
      frame.className = 'dm-avatar-frame';
      frame.setAttribute('role', 'img');
      node.append(frame);
    }
    if (text) {
      if (frame.getAttribute('aria-label') !== text) frame.setAttribute('aria-label', text);
    }
    else frame?.remove();
  }

  function syncToken() {
    let current = '';
    try { current = localStorage.getItem('ing_token') || ''; } catch {}
    if (current !== token) {
      token = current;
      cache.clear();
      pending.clear();
    }
  }

  function update(node) {
    const name = node.dataset.dmAvatar ?? node.dataset.dmAvatarLabel;
    const stored = cache.get(name);
    const explicit = node.dataset.dmAvatarPlan;
    apply(node, explicit || stored?.tier);
    if (explicit || !name || !token || stored?.until > Date.now() || inFlight?.viewer === token && inFlight.batch.has(name)) return;

    pending.add(name);
    if (!timer && !inFlight) timer = setTimeout(flush, 32);
  }

  async function flush() {
    timer = undefined;
    syncToken();
    const api = window.supabaseClient;
    if (!token || !pending.size || !api?.rpc) return;
    const viewer = token;
    const batch = new Set([...pending].slice(0, 100));
    batch.forEach(name => pending.delete(name));
    inFlight = { viewer, batch };
    try {
      const { data, error } = await api.rpc('dm_avatar_membership_tiers', { p_token: viewer, p_names: [...batch] });
      if (error) throw error;
      syncToken();
      if (token !== viewer) return;
      const tiers = new Map((data || []).map(row => [row.name, validTier(row.tier)]));
      const until = Date.now() + 120000;
      batch.forEach(name => cache.set(name, { tier: tiers.get(name) || 'free', until }));
      if (cache.size > 500) {
        for (const key of cache.keys()) {
          if (cache.size <= 500) break;
          cache.delete(key);
        }
      }
      document.querySelectorAll(selector).forEach(node => {
        const name = node.dataset.dmAvatar ?? node.dataset.dmAvatarLabel;
        if (batch.has(name) && !node.dataset.dmAvatarPlan) apply(node, tiers.get(name));
      });
    } catch {
      // Keep avatars usable while the membership service is unavailable.
    } finally {
      inFlight = null;
      if (pending.size) timer = setTimeout(flush, 32);
    }
  }

  function bind(node, name, tier) {
    if (!node) return;
    node.dataset.dmAvatar = name || '';
    node.dataset.dmAvatarPlan = validTier(tier);
    syncToken();
    update(node);
  }

  function refresh() {
    syncToken();
    document.querySelectorAll(selector).forEach(update);
  }

  window.dmMemberAvatar = { attrs, label, bind };
  new MutationObserver(records => {
    syncToken();
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(selector)) update(node);
        if (node.childElementCount) node.querySelectorAll(selector).forEach(update);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('dm:login', refresh);
  document.addEventListener('dm:logout', refresh);
  window.addEventListener('dm:plan', () => {
    if (typeof aktifOgrenciAdi !== 'undefined') cache.delete(aktifOgrenciAdi);
    refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  refresh();
})();
