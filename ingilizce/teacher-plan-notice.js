/* Öğretmenler Günü Premium Pro hediyesini bir kez bildirir. */
(() => {
  'use strict';
  if (!window.dmTeacherPortalMode) return;
  const API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';
  const DELAY = 60000, RETRY = 10000, GIVE_UP = 5 * 60000;
  const doc = document;
  const token = () => { try { return JSON.parse(sessionStorage.getItem('dm_tp_session') || 'null')?.teacherToken || sessionStorage.getItem('ing_ogr_token') || ''; } catch { return ''; } };
  const seen = name => doc.cookie.split('; ').includes(name + '=1');
  const remember = name => { doc.cookie = name + '=1; max-age=31536000; path=/; SameSite=Lax'; };
  const visible = el => !!el && el.getClientRects().length > 0;
  const busy = () => doc.hidden || !!doc.querySelector('.dmt-veil') ||
    [...doc.querySelectorAll('.dm-notice-managed.dm-notice-visible,.dm-session-surface,[role="dialog"],#genelSonucOverlay.acik,.dmb-veil,.dmu-veil')].some(visible);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const CSS = `.dmt-veil{position:fixed;inset:0;z-index:2147483643;background:#15203873;display:flex;align-items:flex-end;justify-content:center}
.dmt-sheet{width:min(100%,560px);max-height:92vh;overflow:auto;background:#fff;border:1px solid #eee3e9;border-bottom:0;border-radius:32px 32px 0 0;text-align:center;color:#22243c;font:600 15px/1.45 system-ui,-apple-system,sans-serif;padding-bottom:env(safe-area-inset-bottom,0px);animation:dmtUp .34s cubic-bezier(.2,.7,.25,1)}
.dmt-hero{position:relative;height:130px;background:#fff5f6;border-radius:0 0 46% 9% / 0 0 18% 6%;overflow:hidden}
.dmt-hero img{position:absolute;left:50%;bottom:-6%;transform:translateX(-50%);height:112%}
.dmt-x{position:absolute;right:14px;top:12px;width:34px;height:34px;border-radius:50%;border:0;background:#ffffffb0;color:#22243c;font:700 18px system-ui;cursor:pointer}
.dmt-body{padding:16px 20px 20px}
.dmt-title{font:800 21px/1.25 system-ui;margin:0 0 4px;color:#22243c}
.dmt-text{font:600 14px/1.45 system-ui;color:#4d5066;margin:0 0 14px}
.dmt-btn{display:block;width:100%;min-height:50px;border:0;border-radius:16px;background:linear-gradient(#f54c61,#c72441);color:#fff;font:800 16px system-ui;margin-top:14px;border-bottom:3px solid #a31f38;cursor:pointer}
.dmt-gift{display:inline-flex;gap:6px;align-items:center;background:#fff1d8;color:#a76016;border:1px solid #ffe2a0;border-radius:999px;padding:5px 12px;font:800 13px system-ui;margin-bottom:12px}
@keyframes dmtUp{from{transform:translateY(100%)}to{transform:none}}
@media(prefers-reduced-motion:reduce){.dmt-sheet{animation:none}}`;
  function open(html) {
    if (!doc.getElementById('dmt-style')) { const s = doc.createElement('style'); s.id = 'dmt-style'; s.textContent = CSS; doc.head.append(s); }
    const t = doc.createElement('template'); t.innerHTML = html.trim(); const veil = t.content.firstElementChild;
    const close = () => veil.remove();
    veil.addEventListener('click', e => { if (e.target === veil || e.target.closest('[data-close]')) close(); });
    doc.body.append(veil);
    return { veil, close };
  }
  const hero = '<div class="dmt-hero"><img src="discovery-assets/ogretmen.webp" alt="" onerror="this.src=\'holiday-splashes/papi-panel.svg\'"><button class="dmt-x" data-close aria-label="Kapat">✕</button></div>';

  function giftSheet(until) {
    const date = until ? new Date(until).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    open(`<div class="dmt-veil" role="dialog" aria-modal="true" aria-label="Öğretmenler Günü hediyen"><div class="dmt-sheet">${hero}
      <div class="dmt-body"><span class="dmt-gift">🎁 Öğretmenler Günü'ne özel</span>
      <p class="dmt-title">İyi ki varsın öğretmenim!</p>
      <p class="dmt-text">Diji Medu'nun ilk öğretmenlerinden biri olduğun için hesabında <b>Öğretmen Premium Pro</b> ${date ? '<b>' + esc(date) + '</b> tarihine kadar' : ''} hediye olarak açık. Yeni özellikler geldikçe ilk sen kullanacaksın.</p>
      <button class="dmt-btn" data-close>Teşekkürler</button></div></div></div>`);
  }

  async function status() {
    const t = token(); if (!t) return null;
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-diji-token': t }, body: '{"action":"status"}', signal: AbortSignal.timeout(12000) });
      const j = await r.json(); return r.ok && j.role === 'teacher' ? j : null;
    } catch { return null; }
  }

  async function show() {
    const owner = token();
    const s = await status();
    if (owner !== token() || s?.plan !== 'premium_pro' || seen('dm_tp_gift_2026')) return;
    if (busy()) {
      if (Date.now() - started < GIVE_UP) setTimeout(attempt, RETRY);
      return;
    }
    const gift = (s.entitlements || []).find(e => e.provider === 'web' && e.product_key === 'teacher_premium_pro');
    if (gift) { remember('dm_tp_gift_2026'); giftSheet(gift.valid_until); }
  }

  const started = Date.now();
  function attempt() {
    if (!window.dmTeacherPortalMode || !token()) return;
    if (busy()) { if (Date.now() - started < GIVE_UP) setTimeout(attempt, RETRY); return; }
    show();
  }
  setTimeout(attempt, DELAY);
})();
