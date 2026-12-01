/* Pro & Premium Pro discovery bottom sheet (Gold Glow design · custom vector art).
   - Shown to free and Pro students at most once every 3 days after calm browsing.
   - Never shown to Premium Pro accounts or in teacher portal mode.
   - Preview account `teachermert` (in personal student mode) sees all 5 cards sequentially. */
(() => {
'use strict';
if (window.dmProPromoSheet) return;

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const BROWSE_DELAY_MS = 120000;
const PREVIEW_DELAY_MS = 4000;
const PREVIEW_ACCOUNT = 'teachermert';
const STORAGE_PREFIX = 'dm.proPromo.v1:';
const BILLING_URL = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';
const PLAN_RECHECK_MS = 60_000;
const canPromote = plan => plan === 'free' || plan === 'pro';
let planCheck = null;

/* Glossy multi-color vector illustrations (no OS/device emojis). */
const ART = {
  crown: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmCr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><path d="M4 23L2.5 10.5L10.5 16L16 6.5L21.5 16L29.5 10.5L28 23Z" fill="url(#dmCr)" stroke="#b45309" stroke-width="1.4" stroke-linejoin="round"/><rect x="4.5" y="23" width="23" height="3.8" rx="1.9" fill="#d97706"/><circle cx="16" cy="5.5" r="2.2" fill="#fef08a" stroke="#d97706" stroke-width="1"/><circle cx="2.8" cy="9.5" r="1.8" fill="#fef08a" stroke="#d97706" stroke-width="1"/><circle cx="29.2" cy="9.5" r="1.8" fill="#fef08a" stroke="#d97706" stroke-width="1"/><circle cx="16" cy="18.2" r="2.1" fill="#ef4444"/><circle cx="10.2" cy="19.2" r="1.5" fill="#38bdf8"/><circle cx="21.8" cy="19.2" r="1.5" fill="#38bdf8"/></svg>',
  bolt: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmBt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="60%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs><path d="M18.5 2.5L6.5 17.5H15L13 29.5L25.5 14H17Z" fill="url(#dmBt)" stroke="#c2410c" stroke-width="1.4" stroke-linejoin="round"/><path d="M16.8 6.5L10.5 15H15.5" fill="none" stroke="#fef9c3" stroke-width="1.6" stroke-linecap="round"/></svg>',
  swords: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 6L22 22M10 6L6 6L6 10" fill="none" stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 6L10 22M22 6L26 6L26 10" fill="none" stroke="#cbd5e1" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 6L21.5 21.5" stroke="#e2e8f0" stroke-width="1.4" stroke-linecap="round"/><path d="M26 6L10.5 21.5" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/><path d="M19 23L24 18M8 18L13 23" stroke="#d97706" stroke-width="2.6" stroke-linecap="round"/><path d="M22.5 22.5L26 26M9.5 22.5L6 26" stroke="#b91c1c" stroke-width="3.2" stroke-linecap="round"/></svg>',
  gamepad: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmGp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#5b21b6"/></linearGradient></defs><path d="M8.5 10H23.5C26.5 10 29 12.6 29.3 15.8L29.8 21.2C30 23.6 28.2 25.5 26 25.5C24.5 25.5 23.2 24.6 22.4 23.2L20.8 20.5H11.2L9.6 23.2C8.8 24.6 7.5 25.5 6 25.5C3.8 25.5 2 23.6 2.2 21.2L2.7 15.8C3 12.6 5.5 10 8.5 10Z" fill="url(#dmGp)" stroke="#4c1d95" stroke-width="1.3"/><path d="M9.5 13.5V18.5M7 16H12" stroke="#ede9fe" stroke-width="2.1" stroke-linecap="round"/><circle cx="21.5" cy="14.5" r="1.5" fill="#fde047"/><circle cx="24.2" cy="17.2" r="1.5" fill="#34d399"/><circle cx="18.8" cy="17.2" r="1.5" fill="#fb7185"/></svg>',
  rocket: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 22L6 26L8 20Z" fill="#f97316"/><path d="M16 4C21.5 5 26 9.5 27 15L19 23L9 13Z" fill="#ef4444" stroke="#b91c1c" stroke-width="1.3" stroke-linejoin="round"/><path d="M16 4C21.5 5 26 9.5 27 15L22 20L12 10Z" fill="#ffffff"/><circle cx="19" cy="13" r="2.7" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/><path d="M12 20L15 23L10 26L8 24Z" fill="#fbbf24"/></svg>',
  wave: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmWv" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs><path d="M3 20C6 13 11 9 17 9C21 9 23 11.5 22 14.5C20.5 13 18 13.5 17 15.5C16.2 17 17.5 19 20 19C23.5 19 26.5 16.5 29 14V25H3Z" fill="url(#dmWv)"/><path d="M5 24.5C9 22 13 22 16 24.5C19 22 23 22 27 24.5" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round"/></svg>',
  farm: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="23.5" cy="8.5" r="4" fill="#fbbf24"/><path d="M3 25C9 20 15 19 29 22V28H3Z" fill="#22c55e"/><path d="M6 17L13 11L20 17V24H6Z" fill="#ef4444" stroke="#b91c1c" stroke-width="1.2" stroke-linejoin="round"/><path d="M4.5 17.5L13 10L21.5 17.5" fill="none" stroke="#fef3c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="10.5" y="18" width="5" height="6" rx="1" fill="#fef3c7"/></svg>',
  noads: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5" fill="#ffe4e6" stroke="#e11d48" stroke-width="2.4"/><text x="16" y="19.5" text-anchor="middle" font-size="9.5" font-weight="900" font-family="system-ui,sans-serif" fill="#9f1239">AD</text><path d="M8 8L24 24" stroke="#e11d48" stroke-width="2.6" stroke-linecap="round"/></svg>',
  trophy: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmTr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><path d="M9 6H23V13C23 17.5 19.9 20.5 16 20.5C12.1 20.5 9 17.5 9 13Z" fill="url(#dmTr)" stroke="#b45309" stroke-width="1.3"/><path d="M9 8H5.5C5.5 12.5 7 14.5 9.5 15M23 8H26.5C26.5 12.5 25 14.5 22.5 15" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/><path d="M16 20.5V25M11.5 25.5H20.5" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/></svg>',
  shield: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmSh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs><path d="M16 3.5L26 7.5V15.5C26 22 21.5 26.5 16 28.5C10.5 26.5 6 22 6 15.5V7.5Z" fill="url(#dmSh)" stroke="#1d4ed8" stroke-width="1.3" stroke-linejoin="round"/><path d="M11.5 16L14.8 19.2L21 12.8" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  unlock: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 14V10C11 7 13.2 5 16 5C18.5 5 20.4 6.5 20.9 8.8" fill="none" stroke="#7c3aed" stroke-width="2.6" stroke-linecap="round"/><rect x="7" y="13.5" width="18" height="14" rx="4" fill="#a78bfa" stroke="#6d28d9" stroke-width="1.4"/><circle cx="16" cy="19.5" r="2" fill="#fef08a"/><path d="M16 21.5V24" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z" fill="#fef08a"/><path d="M19 3L19.8 5.2L22 6L19.8 6.8L19 9L18.2 6.8L16 6L18.2 5.2Z" fill="#ffffff"/></svg>',
  star: '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="dmSt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><path d="M16 3.5L19.7 11L28 12.2L22 18L23.4 26.2L16 22.3L8.6 26.2L10 18L4 12.2L12.3 11Z" fill="url(#dmSt)" stroke="#d97706" stroke-width="1.3" stroke-linejoin="round"/></svg>'
};

const CARDS = [
  {
    id: 'unlimited-trio',
    eyebrow: 'PREMİUM PRO GÜCÜ',
    mood: 'excited',
    title: 'Sınırları kaldır!',
    titleIcon: 'crown',
    lead: 'Beklemeden, hızını kesmeden öğrenmeye hazır mısın?',
    perks: [
      ['bolt', '#fef3c7', 'Sınırsız Enerji', 'Hiç bitmeyen çalışma ve oyun gücü'],
      ['swords', '#fee2e2', 'Sınırsız Düello', 'İstediğin kadar canlı maç ve yarış'],
      ['gamepad', '#ede9fe', 'Sınırsız Premium Oyun', 'Dalga Sörfü, Kelime Golü ve tüm oyunlar']
    ],
    cta: 'Sınırsız Paketi Keşfet',
    dismiss: 'Şimdilik geç',
    want: () => 'premium_pro'
  },
  {
    id: 'game-speed',
    eyebrow: 'PRO & PREMİUM PRO',
    mood: 'happy',
    title: 'Oyun hızını kesme!',
    titleIcon: 'rocket',
    lead: 'Papi ile maceraya tam gaz devam etmek ister misin?',
    perks: [
      ['wave', '#e0f2fe', 'Dalga Sörfü & 3D Gol', 'Çok daha fazla oyun hakkıyla oyna'],
      ['farm', '#dcfce7', 'Papi Farm Mevsimleri', 'Yaz ve Kış haritalarının kilidini aç'],
      ['noads', '#fce7f3', 'Reklamsız Akış', 'Beklemeden, kesintisiz oyun keyfi']
    ],
    cta: 'Ayrıcalıkları Gör',
    dismiss: 'Şimdilik geç',
    want: plan => plan === 'pro' ? 'premium_pro' : 'pro'
  },
  {
    id: 'league-power',
    eyebrow: 'LİG & DÜELLO GÜCÜ',
    mood: 'excited',
    title: 'Zirvenin gizli gücü!',
    titleIcon: 'trophy',
    lead: 'Ligde rakiplerinin bir adım önüne geçmeye hazır mısın?',
    perks: [
      ['swords', '#fee2e2', 'Sınırsız Düello & Yarış', 'Canlı maçlarda rakiplerini geride bırak'],
      ['shield', '#e0e7ff', 'Seri Kalkanı', 'Günlük avantajlarla serini güvenle koru'],
      ['gamepad', '#fef3c7', 'Özel Oyunlarda Sınır Yok', 'Tüm favori oyunlarında temponu koru']
    ],
    cta: 'Pro & Premium Pro’yu Keşfet',
    dismiss: 'Belki sonra',
    want: () => 'premium_pro'
  },
  {
    id: 'next-gear',
    eyebrow: 'SENİN HIZINA ÖZEL',
    mood: 'happy',
    title: 'Bir üst vitese geç!',
    titleIcon: 'bolt',
    lead: 'Harika gidiyorsun — Papi’nin Pro güçleriyle daha hızlı ilerle.',
    perks: [
      ['unlock', '#ede9fe', 'Özel Oyunlar & Haritalar', 'Kilitli içeriklerin kapısını hemen aç'],
      ['farm', '#dcfce7', 'Tüm Çiftlik Mevsimleri', 'Papi Farm’ı tüm mevsimlerde büyüt'],
      ['star', '#fef3c7', 'Reklamsız Deneyim', 'Beklemeden, dikkatini dağıtmadan oyna']
    ],
    cta: 'Paketleri İncele',
    dismiss: plan => plan === 'pro' ? 'Şimdilik devam et' : 'Ücretsiz devam et',
    want: plan => plan === 'pro' ? 'premium_pro' : 'pro'
  },
  {
    id: 'secret-powers',
    eyebrow: 'PAPİ’NİN GİZLİ MODU',
    mood: 'excited',
    title: 'Papi’nin gizli güçleri!',
    titleIcon: 'star',
    lead: 'Tüm oyunlar, haritalar ve sınırsız haklar tek pakette!',
    perks: [
      ['bolt', '#fef3c7', 'Sınırsız Enerji', 'Kesintisiz ders, parkur ve oyun keyfi'],
      ['farm', '#dcfce7', 'Tüm Farm Haritaları', 'İlkbahar, Yaz ve Kış alanlarının tamamı'],
      ['trophy', '#e0e7ff', 'Düello & Lig Avantajı', 'Haftanın yıldızları yarışında öne geç']
    ],
    cta: 'Neler Var, Bakalım!',
    dismiss: 'Kapat',
    want: () => 'premium_pro'
  }
];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const who = () => (typeof aktifOgrenciAdi !== 'undefined' ? String(aktifOgrenciAdi || '').trim() : '');
const token = () => localStorage.getItem('ing_token') || '';
const isPreviewAccount = () => who().toLowerCase() === PREVIEW_ACCOUNT;

function verifiedPlan(ownerToken) {
  if (planCheck?.token === ownerToken && (planCheck.pending || (!canPromote(planCheck.plan) && Date.now() < planCheck.expires))) {
    return planCheck.pending || Promise.resolve(planCheck.plan);
  }

  const check = { token: ownerToken, plan: '', pending: null, expires: 0 };
  planCheck = check;
  check.pending = Promise.resolve().then(async () => {
    const response = await fetch(BILLING_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'x-diji-token': ownerToken },
      body: JSON.stringify({ action: 'status' }),
      signal: AbortSignal.timeout?.(12_000)
    });
    if (!response.ok) return '';
    const status = await response.json();
    if (status.ok !== true || status.role !== 'student') return '';
    if (status.plan === 'premium_pro' || status.limits?.unlimitedEnergy === true) return 'premium_pro';
    return canPromote(status.plan) ? status.plan : '';
  }).catch(() => '').then(plan => {
    check.pending = null;
    check.plan = plan;
    check.expires = Date.now() + PLAN_RECHECK_MS;
    return planCheck === check && token() === ownerToken ? plan : '';
  });
  return check.pending;
}

function isTeacherView() {
  if (window.dmTeacherPortalMode === true) return true;
  const name = who().toLowerCase();
  if (!name || name === 'teacher') return true;
  if (sessionStorage.getItem('ing_ogr_token') && !token()) return true;
  return false;
}

function readState(owner) {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_PREFIX + owner.toLowerCase()) || '{}');
    return {
      lastShownAt: Number(raw.lastShownAt) || 0,
      nextIndex: Number.isInteger(raw.nextIndex) ? ((raw.nextIndex % CARDS.length) + CARDS.length) % CARDS.length : 0
    };
  } catch {
    return { lastShownAt: 0, nextIndex: 0 };
  }
}

function saveState(owner, state) {
  try {
    localStorage.setItem(STORAGE_PREFIX + owner.toLowerCase(), JSON.stringify(state));
  } catch {}
}

function busyOnScreen() {
  if (document.hidden || isTeacherView()) return true;
  if (window.dmPapiNotices?.blocked?.() || window.dmPapiNotices?.inActivity?.()) return true;
  if (window.dmNoticeSurface?.busy?.()) return true;
  const cls = document.body.classList;
  if (cls.contains('dm-play-session') || cls.contains('dm-game-viewport') || cls.contains('fg-game-locked') || cls.contains('kg-active')) return true;
  if (document.getElementById('dmProPromoSheet')) return true;
  const dialogs = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],.rubric-modal,.game-overlay,.dm-perde,.dmb-veil,.dmu-veil,#genelSonucOverlay.acik')];
  return dialogs.some(el => el.isConnected && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none');
}

function openPlans(source, want) {
  if (window.DMSatis?.planlar) {
    window.DMSatis.planlar(source, want);
  } else if (typeof window.dmAndroidOpenPlans === 'function') {
    window.dmAndroidOpenPlans(source);
  } else {
    window.yoToast?.('Paket detaylarını Mağaza bölümünden inceleyebilirsin.');
  }
}

let activeOwner = '';
let sessionStartedAt = Date.now();
let previewDoneThisSession = false;

async function showCard(index, { preview = false } = {}) {
  const owner = who();
  const ownerToken = token();
  if (!owner || !ownerToken || isTeacherView() || window.dmGuestMode) return null;
  const plan = await verifiedPlan(ownerToken);
  if (!canPromote(plan)) return null;
  if (planCheck?.token !== ownerToken || planCheck.plan !== plan) return null;
  if (owner !== who() || ownerToken !== token() || busyOnScreen()) return null;

  const safeIndex = ((index % CARDS.length) + CARDS.length) % CARDS.length;
  const card = CARDS[safeIndex];
  const dismissLabel = typeof card.dismiss === 'function' ? card.dismiss(plan) : card.dismiss;
  const want = card.want(plan);

  if (!preview) {
    saveState(owner, { lastShownAt: Date.now(), nextIndex: (safeIndex + 1) % CARDS.length });
  }

  const el = document.createElement('aside');
  el.id = 'dmProPromoSheet';
  el.className = 'dm-pro-promo-sheet';
  el.dataset.papiNotice = '';
  el.dataset.noticeEdge = 'bottom';
  el.dataset.noticeSize = 'detailed';
  el.dataset.noticeMood = card.mood;
  el.dataset.promoCard = card.id;

  const previewBadge = preview
    ? `<div class="dm-promo-preview-tag">Önizleme · ${safeIndex + 1} / ${CARDS.length} (teachermert)</div>`
    : '';

  const perksHtml = card.perks.map(([iconKey, bg, strong, desc]) =>
    `<li><span class="dm-promo-ico" style="background:${bg}">${ART[iconKey] || ''}</span><span><b>${esc(strong)}</b><small>${esc(desc)}</small></span></li>`
  ).join('');

  const titleArt = ART[card.titleIcon] ? `<span class="dm-promo-title-art">${ART[card.titleIcon]}</span>` : '';

  el.innerHTML =
    `${previewBadge}` +
    `<div class="dm-promo-eyebrow">${esc(card.eyebrow)}</div>` +
    `<h2 class="dm-promo-title"><span>${esc(card.title)}</span>${titleArt}</h2>` +
    `<p class="dm-promo-lead">${esc(card.lead)}</p>` +
    `<ul class="dm-promo-perks">${perksHtml}</ul>` +
    `<button type="button" class="dm-promo-cta" data-notice-primary><span class="dm-promo-cta-inner"><span>${esc(card.cta)}</span><span class="dm-promo-cta-art">${ART.sparkle}</span></span></button>` +
    (preview && safeIndex + 1 < CARDS.length
      ? `<button type="button" class="dm-promo-next">Sonraki kartı gör (${safeIndex + 2}/${CARDS.length}) →</button>`
      : '') +
    `<button type="button" class="dm-promo-skip">${esc(dismissLabel)}</button>`;

  const close = () => {
    if (preview && safeIndex + 1 >= CARDS.length) previewDoneThisSession = true;
    el.remove();
  };

  el.querySelector('.dm-promo-cta').onclick = () => {
    if (preview) previewDoneThisSession = true;
    el.remove();
    openPlans('pro-promo:' + card.id, want);
  };
  el.querySelector('.dm-promo-skip').onclick = () => {
    if (preview) previewDoneThisSession = true;
    close();
  };
  const nextBtn = el.querySelector('.dm-promo-next');
  if (nextBtn) {
    nextBtn.onclick = () => {
      el.remove();
      setTimeout(() => showCard(safeIndex + 1, { preview: true }), 160);
    };
  }

  document.body.append(el);
  window.dmNoticeSurface?.adopt?.(el);
  return el;
}

function tick() {
  const owner = who();
  if (!owner || !token()) {
    activeOwner = '';
    return;
  }
  if (owner.toLowerCase() !== activeOwner) {
    activeOwner = owner.toLowerCase();
    sessionStartedAt = Date.now();
    previewDoneThisSession = false;
  }
  if (busyOnScreen()) return;

  if (isPreviewAccount()) {
    if (previewDoneThisSession) return;
    if (Date.now() - sessionStartedAt < PREVIEW_DELAY_MS) return;
    void showCard(0, { preview: true });
    return;
  }

  if (Date.now() - sessionStartedAt < BROWSE_DELAY_MS) return;

  const state = readState(owner);
  if (state.lastShownAt && Date.now() - state.lastShownAt < THREE_DAYS_MS) return;

  void showCard(state.nextIndex);
}

document.addEventListener('dm:login', () => {
  planCheck = null;
  activeOwner = '';
  sessionStartedAt = Date.now();
  previewDoneThisSession = false;
  document.getElementById('dmProPromoSheet')?.remove();
});

window.addEventListener('dm:plan', event => {
  planCheck = null;
  if (event.detail?.plan === 'premium_pro' || event.detail?.limits?.unlimitedEnergy === true) {
    document.getElementById('dmProPromoSheet')?.remove();
  }
});

setInterval(tick, 5000);
setTimeout(tick, 4500);

window.dmProPromoSheet = {
  verifiedStudentPlan: () => {
    const ownerToken = token();
    return ownerToken && !isTeacherView() && !window.dmGuestMode ? verifiedPlan(ownerToken) : Promise.resolve('');
  },
  cards: CARDS,
  preview: (index = 0) => showCard(index, { preview: true })
};
})();
