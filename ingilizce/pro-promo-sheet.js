/* Pro & Premium Pro discovery bottom sheet (uses shared notice-surface).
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

const CARDS = [
  {
    id: 'unlimited-trio',
    eyebrow: 'PREMIUM PRO AYRICALIĞI',
    mood: 'excited',
    title: 'Sınırları tamamen kaldır! 👑',
    lead: 'Hiç beklemeden, hızını kesmeden öğrenmeye hazır mısın?',
    perks: [
      ['⚡', 'Sınırsız Enerji', 'Enerjin hiç bitmeden dilediğin kadar çalış ve oyna'],
      ['⚔️', 'Sınırsız Düello', 'Canlı Düello ve Kelime Yarışı’nda istediğin kadar kapış'],
      ['🎮', 'Sınırsız Premium Oyun Hakkı', 'Dalga Sörfü, 3D Kelime Golü ve özel oyunlarda sınır yok']
    ],
    cta: 'Sınırsız Paketi Keşfet ✨',
    dismiss: 'Şimdilik geç',
    want: () => 'premium_pro'
  },
  {
    id: 'game-speed',
    eyebrow: 'PRO & PREMİUM PRO',
    mood: 'happy',
    title: 'Oyun hızını hiç kesme! 🚀',
    lead: 'Papi ile maceraya tam gaz devam etmek ister misin?',
    perks: [
      ['🌊', 'Dalga Sörfü & 3D Kelime Golü', 'Çok daha fazla oyun hakkıyla keyfin bölünmesin'],
      ['🌾', 'Papi Farm Mevsimleri', 'Yaz ve Kış haritalarının kilidini aç'],
      ['🚫', 'Reklamsız Akış', 'Beklemeden, kesintisiz oyun keyfi yaşa']
    ],
    cta: 'Ayrıcalıkları Gör ✨',
    dismiss: 'Şimdilik geç',
    want: plan => plan === 'pro' ? 'premium_pro' : 'pro'
  },
  {
    id: 'league-power',
    eyebrow: 'LİG & DÜELLO GÜCÜ',
    mood: 'excited',
    title: 'Zirveye oynayanların gizli gücü 🏆',
    lead: 'Ligde rakiplerinin bir adım önüne geçmeye hazır mısın?',
    perks: [
      ['⚔️', 'Canlı Düello & Kelime Yarışı', 'Ekstra ve sınırsız maç avantajıyla öne geç'],
      ['🛡️', 'Seri Kalkanı', 'Günlük avantajlarla serini güvenle koru'],
      ['🎮', 'Özel Oyunlarda Sınır Yok', 'Tüm favori oyunlarında temponu koru']
    ],
    cta: 'Pro & Premium Pro’yu Keşfet',
    dismiss: 'Belki sonra',
    want: () => 'premium_pro'
  },
  {
    id: 'next-gear',
    eyebrow: 'SENİN HIZINA ÖZEL',
    mood: 'happy',
    title: 'Harika gidiyorsun! Bir üst vitese geç ⚡',
    lead: 'Bu tempoyla İngilizce’de fark yaratıyorsun. Papi’nin Pro güçleriyle daha hızlı ilerle:',
    perks: [
      ['🔓', 'Özel Oyunlar & Haritalar', 'Kilitli içeriklerin ve oyunların kapısını aç'],
      ['🌾', 'Tüm Çiftlik Mevsimleri', 'Papi Farm’ı tüm mevsimlerde büyüt'],
      ['✨', 'Reklamsız Deneyim', 'Beklemeden, dikkatini dağıtmadan oyna']
    ],
    cta: 'Paketleri İncele',
    dismiss: plan => plan === 'pro' ? 'Şimdilik devam et' : 'Ücretsiz devam et',
    want: plan => plan === 'pro' ? 'premium_pro' : 'pro'
  },
  {
    id: 'secret-powers',
    eyebrow: 'PAPİ’NİN GİZLİ GÜÇLERİ',
    mood: 'excited',
    title: 'Papi’nin gizli güçlerini gördün mü? 🦜',
    lead: 'Pro ve Premium Pro ile DijiMedu’da tüm oyunlar, haritalar ve sınırsız haklar seninle!',
    perks: [
      ['⚡', 'Sınırsız Enerji', 'Kesintisiz ders, parkur ve oyun deneyimi'],
      ['🌾', 'Tüm Farm Haritaları', 'İlkbahar, Yaz ve Kış alanlarının tamamı'],
      ['🏆', 'Düello & Lig Avantajı', 'Haftanın yıldızları yarışında bir adım önde ol']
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

function currentPlan() {
  const p = window.dmAndroidPlan?.plan;
  if (p) return String(p).toLowerCase();
  try {
    const w = window.dmPapiWallet?.state?.();
    if (w?.premium) return 'premium_pro';
  } catch {}
  return 'free';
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

function showCard(index, { preview = false } = {}) {
  const owner = who();
  if (!owner || !token() || isTeacherView()) return null;
  document.getElementById('dmProPromoSheet')?.remove();

  const safeIndex = ((index % CARDS.length) + CARDS.length) % CARDS.length;
  const card = CARDS[safeIndex];
  const plan = currentPlan();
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

  const perksHtml = card.perks.map(([icon, strong, desc]) =>
    `<li><span class="dm-promo-ico" aria-hidden="true">${icon}</span><span><b>${esc(strong)}</b><small>${esc(desc)}</small></span></li>`
  ).join('');

  el.innerHTML =
    `${previewBadge}` +
    `<div class="dm-promo-eyebrow">${esc(card.eyebrow)}</div>` +
    `<h2 class="dm-promo-title">${esc(card.title)}</h2>` +
    `<p class="dm-promo-lead">${esc(card.lead)}</p>` +
    `<ul class="dm-promo-perks">${perksHtml}</ul>` +
    `<button type="button" class="dm-promo-cta" data-notice-primary>${esc(card.cta)}</button>` +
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
    showCard(0, { preview: true });
    return;
  }

  // Free and Pro students see it; Premium Pro accounts never see it.
  if (currentPlan() === 'premium_pro') return;
  if (Date.now() - sessionStartedAt < BROWSE_DELAY_MS) return;

  const state = readState(owner);
  if (state.lastShownAt && Date.now() - state.lastShownAt < THREE_DAYS_MS) return;

  showCard(state.nextIndex, { preview: false });
}

document.addEventListener('dm:login', () => {
  activeOwner = '';
  sessionStartedAt = Date.now();
  previewDoneThisSession = false;
  document.getElementById('dmProPromoSheet')?.remove();
});

setInterval(tick, 5000);
setTimeout(tick, 4500);

window.dmProPromoSheet = {
  cards: CARDS,
  preview: (index = 0) => showCard(index, { preview: true })
};
})();
