/* DijiMedu satış katmanı (web).
   Enerji molası penceresi, öğrenci ve öğretmen paket ekranları, Mağaza/Oyunlar reklam kartları,
   düşük enerji / başarı / profil teklifleri burada çizilir. Uygulama paketi (Android ve iOS) yalnız
   köprü sağlar: ödüllü video (dmAndroidWatchReward), reklam ayarları (dmAndroidPlacements) ve
   mağaza aboneliği (DmBilling eklentisi). Bu dosya siteden geldiği için tasarım ve kural
   değişiklikleri yeni uygulama sürümü gerektirmez. Eski paketlerin kendi pencereleri dm-satis.css
   ile gizlenir; paket içindeki "planları aç" çağrıları buraya yönlendirilir. */
(() => {
  'use strict';
  if (window.DMSatis) return;
  const W = window, D = document;
  const VER = '20261228-teacher-prices-3';
  const BASE = (() => { try { return new URL('.', D.currentScript?.src || location.href).href; } catch { return ''; } })();
  const A = name => BASE + 'satis-assets/' + name;
  const IMG = { papi: BASE + 'papi-variants-v1/premium.svg', bolt: A('ic-bolt.webp'), coin: A('ic-coin.webp'), crown: A('ic-crown.webp'),
    teacher: BASE + 'discovery-assets/ogretmen.webp' };
  const API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';
  const PACKS = [[5, 350], [10, 600], [15, 850]];
  const REWARD_ENERGY = 7, REWARD_GOLD = 300;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const visible = el => !!el && !el.hidden && el.getClientRects().length > 0 && !el.closest('[inert],[aria-hidden="true"],[data-dm-nav-suspended]');
  const html = s => { const t = D.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const toast = m => { if (!m) return; if (W.DijiMeduPapiFeedback?.notice && !/enerji.*(bitti|yetersiz|gerekli|yok)/i.test(m)) W.DijiMeduPapiFeedback.notice(m); else W.yoToast?.(m); };
  const ICON_X = '<svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 18 20"><path d="M2 1.6v16.8c0 .9 1 1.5 1.8 1L17 11c.8-.5.8-1.6 0-2.1L3.8.6C3 .1 2 .7 2 1.6Z"/></svg>';
  const spark = cls => `<svg class="dms-spark ${cls}" viewBox="0 0 76 76" aria-hidden="true"><path d="M30 40 8 30M36 30 26 8M44 26 50 4"/></svg>`;

  // ---------------------------------------------------------------- durum
  const name = () => { try { return typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || ''); } catch { return ''; } };
  const wallet = () => { try { return typeof yo !== 'undefined' ? yo : null; } catch { return null; } };
  const loggedIn = () => !!store.get('ing_token');
  function teacher() {
    try {
      if (typeof W.dmAndroidIsTeacher === 'function') return !!W.dmAndroidIsTeacher();
      return !!W.dmTeacherPortalMode || name().toLowerCase() === 'teacher' || D.body.classList.contains('dm-teacher-mode') || (typeof siniftaOynananOgrenci !== 'undefined' && !!siniftaOynananOgrenci);
    } catch { return true; }
  }
  const plan = () => W.dmAndroidPlan?.plan || (wallet()?.premium ? 'premium_pro' : 'free');
  const verifiedOfferPlan = () => W.dmProPromoSheet?.verifiedStudentPlan() || Promise.resolve('');
  const isPremium = () => plan() === 'premium_pro' || W.dmAndroidPlan?.limits?.unlimitedEnergy === true || wallet()?.premium === true;
  const energy = () => Math.max(0, Number(W.genelEnerjiKalan) | 0);
  const capacity = () => Number(W.dmAndroidPlan?.limits?.energyMax || W.genelEnerjiMax) || 25;
  const gold = () => { const g = Number(W.dmAndroidGoldBalance?.() ?? wallet()?.altin); return Number.isFinite(g) ? g : NaN; };
  const native = () => !!W.dmAndroidShell || !!W.dmAndroidBilling?.available;
  const ios = () => W.Capacitor?.getPlatform?.() === 'ios' || !!W.dmIosUygulama;
  const billing = () => W.dmAndroidBilling?.available ? W.dmAndroidBilling : null;
  // Ödüllü video yalnız uygulama içinde, reklamlar açıkken ve günlük hak varken sunulur.
  function videoState(kind = 'energy') {
    if (teacher() || !loggedIn()) return 'none';
    if (typeof W.dmAndroidWatchReward === 'function') {
      const p = W.dmAndroidPlacements;
      if (p?.rewardEnabled?.() === false) return 'none';
      return p?.rewardAllowed?.(kind) === false ? 'limit' : 'ok';
    }
    if (W.DijiReklam?.odulluIzle && W.DijiReklam.reklamGosterilsinMi?.()) return 'ok';
    return 'none';
  }
  async function watch(kind) {
    if (typeof W.dmAndroidWatchReward === 'function') return W.dmAndroidWatchReward(kind);
    if (W.DijiReklam?.odulluIzle) { await W.DijiReklam.odulluIzle(kind === 'gold' ? 'altin' : 'enerji'); return { ok: true, message: '' }; }
    return { ok: false, message: 'Video şu an kullanılamıyor.' };
  }
  // Paket satışı yalnız mağaza aboneliği olan uygulama paketlerinde (App Store kuralları: başka yere yönlendirme yok).
  const canSell = () => !!billing() && !teacher();
  function busyScreen() {
    return D.hidden || !loggedIn() || teacher() || !!W.dmAndroidFullscreenBusy || !!W.dmAndroidAds?.busy || !!W.dmPapiTour?.active?.()
      || D.body.classList.contains('dm-play-session') || !!D.querySelector('.dms-veil,.dmp')
      || [...D.querySelectorAll('.dm-session-surface,[role="dialog"]:not(.dmu-veil):not(.dmb-veil),.dm-notice-managed.dm-notice-visible,#genelSonucOverlay.acik')].some(visible);
  }

  // ---------------------------------------------------------------- stil
  function style() {
    if (D.getElementById('dm-satis-css')) return;
    const l = D.createElement('link'); l.id = 'dm-satis-css'; l.rel = 'stylesheet'; l.href = BASE + 'dm-satis.css?v=' + VER; D.head.append(l);
  }

  // ---------------------------------------------------------------- enerji molası
  let sheet = null;
  function closeSheet() { sheet?.remove(); sheet = null; }
  function enerji(source = '') {
    if (teacher()) return null;
    style();
    closeSheet();
    D.querySelectorAll('.dms-trial-float').forEach(el => el.remove());
    W.dmStartSpotlight?.stop?.();
    const now = energy(), cap = capacity(), p = plan(), v = videoState('energy');
    const unlimited = isPremium();
    if(now===0 && !unlimited && source!=='paketler' && W.dmJourney26 && !W.dmGuestMode && loggedIn() && typeof W.genelEnerjiKalan==='number')return W.dmJourney26.empty(v);

    const proLine = canSell() && !unlimited ? (p === 'pro' ? 'Premium Pro ile sınırsız enerji' : 'Pro ile günde 40 enerji') : '';
    const text = v === 'none' ? 'Altınlarınla <b>enerji al</b>, ya da enerjinin yenilenmesini bekle.'
      : `Kısa bir video izle, hemen <b>+${REWARD_ENERGY} enerji</b> kazan ve oyuna devam et.`;
    sheet = html(`<div class="dms-veil" role="dialog" aria-modal="true" aria-label="Papi ile enerji molası" data-source="${esc(source)}">
      <div class="dms-sheet">
        <span class="dms-grab" aria-hidden="true"></span>
        <button type="button" class="dms-x" data-close aria-label="Kapat">${ICON_X}</button>
        <div class="dms-top">
          ${spark('dms-spark-a')}
          <div class="dms-cloud"><svg class="dms-cloud-bg" viewBox="0 0 443 230" preserveAspectRatio="none" aria-hidden="true"><path fill="#fff" d="M70 214c-38 2-64-22-62-54 2-24 18-40 38-45-8-30 14-60 46-60 10 0 20 3 27 9C130 30 160 12 195 14c32 2 56 20 66 44 12-14 32-22 52-20 36 3 58 32 54 62 30 6 50 30 48 58-2 34-30 56-64 56Z"/><path fill="#f6efff" d="M90 206c-30 0-52-16-54-40 0 18 18 36 46 38l272-2c28 0 50-14 58-36-6 26-30 42-60 42Z" opacity=".9"/></svg>
            <h2>Papi ile<br>enerji molası!</h2></div>
          ${spark('dms-spark-b')}
          <p class="dms-text">${text}</p>
          <img class="dms-hero-img" src="${IMG.papi}" alt="Papi, +${REWARD_ENERGY} enerji">
        </div>
        <div class="dms-actions">
          ${v === 'ok' ? `<button type="button" class="dms-video" data-video>${ICON_PLAY}<span>Video izle, ${REWARD_ENERGY} enerji al</span></button>` : ''}
          ${v === 'limit' ? `<button type="button" class="dms-video" disabled>${ICON_PLAY}<span>Bugünkü video hakkın doldu</span></button>` : ''}
          <div data-energy-trial-host></div><button type="button" class="dms-later" data-later>Şimdi değil</button>
        </div>
        ${proLine ? `<button type="button" class="dms-pro" data-pro>${spark('dms-spark-l')}<img src="${IMG.crown}" alt=""><span>${proLine}</span>${spark('dms-spark-r')}</button>` : ''}
        <div class="dms-buy">
          <div class="dms-buy-h"><img src="${IMG.bolt}" alt=""><span>Enerji Satın Al</span></div>
          <div class="dms-packs">${PACKS.map(([n, price]) => `<button type="button" class="dms-pack" data-pack="${n}" ${now + n > cap ? 'disabled aria-label="' + n + ' enerji, kapasite yetersiz"' : ''}>
            <span class="a"><img src="${IMG.bolt}" alt="">${n} enerji</span><span class="g"><img src="${IMG.coin}" alt="">${price} altın</span></button>`).join('')}</div>
          <span class="dms-cap">Enerjin: ${now}/${cap}</span>
          <div data-paid-energy-wallet hidden></div>
          <div data-paid-energy-products hidden></div>
        </div>
        <p class="dms-msg" role="status" aria-live="polite"></p>
      </div></div>`);
    const msg = sheet.querySelector('.dms-msg');
    const mascot=sheet.querySelector('.dms-hero-img'), intro=W.dmStudentIntroPapi?.('merhaba');
    if(mascot && intro){const wrap=D.createElement('div');wrap.className='dms-hero-img';wrap.innerHTML=intro;mascot.replaceWith(wrap)}
    const later = () => { policy().sheetDismissed(); closeSheet(); };
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close],[data-later]')) later(); });
    sheet.querySelector('[data-video]')?.addEventListener('click', async e => {
      const b = e.currentTarget; b.disabled = true; msg.textContent = '';
      try { const r = await watch('energy'); if (r?.message) msg.textContent = r.message; if (r?.ok) setTimeout(() => { if (sheet?.contains(b)) closeSheet(); }, 1300); }
      catch (err) { msg.textContent = err?.message || 'Video açılamadı. Biraz sonra yeniden dene.'; }
      finally { if (b.isConnected) b.disabled = false; }
    });
    sheet.querySelector('[data-pro]')?.addEventListener('click', () => { closeSheet(); planlar('enerji-molasi', p === 'pro' ? 'premium_pro' : 'pro'); });
    for (const b of sheet.querySelectorAll('[data-pack]')) b.addEventListener('click', async () => {
      const all = sheet.querySelectorAll('[data-pack]'); all.forEach(x => x.disabled = true); msg.textContent = '';
      try {
        const ok = await W.enerjiPaketiAl?.(Number(b.dataset.pack), m => { if (msg.isConnected) msg.textContent = m; });
        if (ok) closeSheet(); else if (!msg.textContent) msg.textContent = 'Enerji alınamadı. Tekrar deneyebilirsin.';
      } catch { msg.textContent = 'Bağlantı kurulamadı. Tekrar dene.'; }
      finally { if (sheet) all.forEach(x => { x.disabled = energy() + Number(x.dataset.pack) > capacity(); }); }
    });
    D.body.append(sheet);
    void fillPaidEnergySheet(sheet);
    updateEnergyTrial();
    sheet.querySelector('[data-video],[data-later]')?.focus({ preventScroll: true });
    void W.DijiMeduPapiFeedback?.energyLimit?.(msg);
    return sheet.querySelector('.dms-sheet');
  }

  // Paid balance is separate from daily capacity. Only show store products
  // returned by the gated native billing bridge; never hard-code storefront prices.
  async function fillPaidEnergySheet(activeSheet) {
    const owner = name(), t = token('student');
    const walletRow = activeSheet.querySelector('[data-paid-energy-wallet]');
    const productsRow = activeSheet.querySelector('[data-paid-energy-products]');
    if (!owner || !t || !walletRow || !productsRow) return;
    const stillOpen = () => sheet === activeSheet && name() === owner && token('student') === t;
    async function loadWallet() {
      try {
        const res = await fetch(API.replace(/\/billing$/, '/diji-api'), { method:'POST', headers:{'Content-Type':'application/json','x-diji-token':t}, body:JSON.stringify({islem:'enerjiDurumuGetir',ogrenci:owner}), signal:AbortSignal.timeout(10000) });
        const d = await res.json();
        if (!res.ok || (d.energyMode !== true && !(Number(d.paidEnergy)>0)) || !stillOpen()) return;
        walletRow.hidden = false;
        walletRow.className = 'dms-cap';
        walletRow.textContent = 'Satın alınan enerji: ' + Math.max(0, Number(d.paidEnergy)||0) + (d.energyMode === true ? ' · Toplam: ' + Math.max(0, Number(d.totalEnergy)||0) : ' · Test cüzdanı');
      } catch {}
    }
    void loadWallet();
    const bridge = billing();
    if (!bridge?.energyProducts || !bridge?.buyEnergy) return;
    try {
      const products = await bridge.energyProducts();
      const sizes = {'diji_energy_20':20,'diji_energy_60':60,'diji_energy_150':150};
      if (!stillOpen() || !Array.isArray(products)) return;
      const valid = products.filter(p => sizes[p.id] && p.price);
      if (!valid.length) return;
      productsRow.hidden = false; productsRow.className='dms-buy';
      const heading = D.createElement('div'); heading.className='dms-buy-h'; heading.textContent='Enerji paketleri';
      const grid = D.createElement('div'); grid.className='dms-packs';
      const note = D.createElement('p'); note.className='dms-msg'; note.setAttribute('role','status');
      for (const p of valid) {
        const b = D.createElement('button'); b.type='button'; b.className='dms-pack';
        const title = D.createElement('span'); title.className='a'; title.textContent='⚡ '+sizes[p.id]+' enerji';
        const price = D.createElement('span'); price.className='g'; price.textContent=String(p.price);
        b.append(title,price); grid.append(b);
        b.addEventListener('click',async()=>{
          if (!stillOpen()) return;
          for (const x of grid.querySelectorAll('button')) x.disabled=true;
          try {
            const result=await bridge.buyEnergy(p.id);
            if (!stillOpen()) return;
            note.textContent=result?.canceled?'Satın alma iptal edildi.':result?.pending?'Ödeme onayı bekleniyor.':result?.ok?'Enerji hesabına eklendi.':'İşlem doğrulanıyor.';
            await loadWallet();
          } catch(e) { if(stillOpen()) note.textContent=e?.message||'Satın alma tamamlanamadı.'; }
          finally { for (const x of grid.querySelectorAll('button')) x.disabled=false; }
        });
      }
      productsRow.append(heading,grid,note);
    } catch {}
  }

  // ---------------------------------------------------------------- teklif kuralları (eski paketteki upsell-policy ile aynı)
  const RULES = { lowEnergy: 5, sheetPerDay: 2, dropPerDay: 1, successEveryDays: 7, startQuietMs: 60000 };
  const startedAt = Date.now();
  let pol = null, polOwner = null;
  function policy() {
    const who = name();
    if (pol && polOwner === who) return pol;
    polOwner = who;
    const key = 'dm_satis_teklif_v1:' + encodeURIComponent(who || 'misafir').slice(0, 120);
    let s; try { s = JSON.parse(store.get(key) || 'null'); } catch {}
    s = { day: s?.day || '', sheet: s?.sheet | 0, drop: s?.drop | 0, dismissedDay: s?.dismissedDay || '', lastSuccess: Number(s?.lastSuccess) || 0, firstResultDay: s?.firstResultDay || '' };
    const save = () => store.set(key, JSON.stringify(s));
    const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    const roll = () => { const t = today(); if (s.day !== t) { s.day = t; s.sheet = 0; s.drop = 0; save(); } return t; };
    const quiet = () => Date.now() - startedAt < RULES.startQuietMs;
    pol = {
      canSheet: ({ e, p }) => { const t = roll(); return !quiet() && p !== 'premium_pro' && e < RULES.lowEnergy && s.dismissedDay !== t && s.sheet < RULES.sheetPerDay; },
      sheetShown() { roll(); s.sheet++; save(); },
      sheetDismissed() { s.dismissedDay = roll(); save(); },
      canDrop: ({ e, prev, p }) => { roll(); return !quiet() && p !== 'premium_pro' && e < RULES.lowEnergy && prev >= RULES.lowEnergy && s.drop < RULES.dropPerDay; },
      dropShown() { roll(); s.drop++; save(); },
      canSuccess: ({ p }) => { const t = roll(); if (s.firstResultDay === t) return false; s.firstResultDay = t; save(); return !quiet() && p === 'free' && Date.now() - s.lastSuccess >= RULES.successEveryDays * 864e5; },
      successShown() { s.lastSuccess = Date.now(); save(); },
    };
    return pol;
  }

  // ---------------------------------------------------------------- üstten inen not
  let drop = null;
  function energyDrop() {
    style(); drop?.remove();
    drop = html(`<div class="dms-drop" role="status"><div class="dms-drop-row"><img src="${IMG.papi}" alt="">
      <div class="dms-drop-t"><b>Enerjin ${energy()}${({0:"'a",2:"'ye",6:"'ya",9:"'a"})[energy() % 10] || "'e"} düştü</b><span>Bir video, ${REWARD_ENERGY} enerji. Hemen dön.</span></div>
      <button type="button">▶ İzle</button></div><div class="dms-drop-bar"><i></i></div></div>`);
    const gone = () => { drop?.remove(); drop = null; };
    const timer = setTimeout(gone, 6000);
    drop.querySelector('button').onclick = () => { clearTimeout(timer); gone(); enerji('ust-not'); };
    D.body.append(drop);
    policy().dropShown();
  }

  // ---------------------------------------------------------------- başarı kartı
  async function successCard(verifiedPlan) {
    const owner = store.get('ing_token');
    const tier = verifiedPlan || await verifiedOfferPlan();
    if (tier !== 'free' || owner !== store.get('ing_token') || isPremium() || busyScreen()) return;
    style(); closeSheet();
    sheet = html(`<div class="dms-veil" role="dialog" aria-modal="true" aria-label="Harika gidiyorsun"><div class="dms-mini">
      <button type="button" class="dms-x" data-close aria-label="Kapat">${ICON_X}</button>
      <img class="h" src="${IMG.papi}" alt="">
      <h3>Harika gidiyorsun!</h3>
      <p>Bugünkü dersini bitirdin. Pro ile daha uzun oyna, reklamsız öğren.</p>
      <div class="dms-perks"><span><i>⚡</i>Günde 40 enerji</span><span><i>🚫</i>Reklamsız</span><span><i><img src="${IMG.coin}" alt="" style="width:22px;vertical-align:middle"></i>Her gün +30 altın</span><span><i>🛡️</i>Ayda 2 seri kalkanı</span></div>
      <button type="button" class="dms-cta" data-pro>Pro'yu incele</button>
      <button type="button" class="dms-text-btn" data-close>Şimdi değil</button></div></div>`);
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) closeSheet(); });
    sheet.querySelector('[data-pro]').onclick = () => { closeSheet(); planlar('basari-karti', 'pro'); };
    D.body.append(sheet);
    policy().successShown();
  }

  // ---------------------------------------------------------------- sabit kartlar (profil, Mağaza, Oyunlar)
  function profileCard() {
    const host = D.getElementById('profilAlan'), old = D.getElementById('dmsPlanCard'), p = plan();
    if (!host || !canSell() || p === 'premium_pro' || !loggedIn()) { old?.remove(); return; }
    if (old?.dataset.plan === p && old.parentNode === host && host.firstElementChild === old) return;
    old?.remove(); style();
    const card = html(p === 'pro'
      ? `<div id="dmsPlanCard" class="dms-profile" data-plan="pro"><img src="${IMG.papi}" alt=""><div><small>Pro planındasın</small><b>Premium Pro'ya geç</b><span>Sınırsız enerji, sınırsız Premium Oyunlar, her gün +75 altın</span></div><button type="button">Planlar</button></div>`
      : `<div id="dmsPlanCard" class="dms-profile" data-plan="free"><img src="${IMG.papi}" alt=""><div><small>Free plan</small><b>DijiMedu Pro</b><span>Reklamsız, günde 40 enerji, her gün hediye altın</span></div><button type="button">Planlar</button></div>`);
    card.querySelector('button').onclick = () => planlar('profil', p === 'pro' ? 'premium_pro' : 'pro');
    host.prepend(card);
  }
  function promoCard(id, kind) {
    if (kind === 'gold') return html(`<div id="${id}" class="dms-promo is-gold" role="group" aria-label="Papi'den altın"><span class="dms-gift" aria-hidden="true">🎁</span>
      <div class="dms-promo-t"><b>Papi ile altın kazan</b><span>Kısa bir video izle, altını hemen al.</span><span class="dms-promo-msg" role="status"></span></div>
      <button type="button" class="dms-promo-go">${ICON_PLAY}İzle</button></div>`);
    return html(`<button type="button" id="${id}" class="dms-promo" aria-label="Papi ile enerji molası"><img class="p" src="${IMG.papi}" alt="">
      <span class="dms-promo-t"><b>Papi ile enerji molası!</b><span>Video izle, +${REWARD_ENERGY} enerji kazan. Altınla enerji de alabilirsin.</span></span>
      <span class="dms-promo-go">${ICON_PLAY}İzle</span></button>`);
  }
  function place(id, kind, where, want) {
    const old = D.getElementById(id);
    if (!want || !where) { old?.remove(); return; }
    if (old && old.parentNode === where.parent && old.nextElementSibling === where.before) return;
    style();
    const card = old || promoCard(id, kind);
    if (!old) {
      if (kind === 'gold') card.querySelector('button').onclick = async e => {
        const b = e.currentTarget, m = card.querySelector('.dms-promo-msg'); b.disabled = true; m.textContent = '';
        try { const r = await watch('gold'); m.textContent = r?.message || ''; } catch (err) { m.textContent = err?.message || 'Video açılamadı.'; } finally { b.disabled = false; }
      };
      else card.onclick = () => enerji(id === 'dmsShopEnergy' ? 'magaza' : 'oyunlar');
    }
    where.parent.insertBefore(card, where.before || null);
  }
  // A short, account-scoped cache avoids billing queries on every DOM refresh.
  let trialCache = { owner: '', until: 0, price: null, pending: null }, trialDismissed = '';
  function trialOwner() { return token('student'); }
  function entryTrial() {
    const owner = trialOwner(), now = Date.now();
    if (!owner || teacher() || !canSell() || plan() !== 'free' || now < Date.parse('2026-11-14T00:00:00+03:00') || now >= Date.parse('2027-03-02T00:00:00+03:00')) return null;
    if (trialCache.owner !== owner) trialCache = { owner, until: 0, price: null, pending: null };
    if (now >= trialCache.until && !trialCache.pending) {
      const cache = trialCache;
      cache.pending = Promise.resolve().then(() => plugin()?.getProducts({ ids: ['diji_premium_pro'] })).then(result => {
        const price = storePrice(STUDENT.plans[1], result?.products?.find(x => x.id === 'diji_premium_pro'), 'aylik');
        cache.price = price.campaign ? price : null;
      }).catch(() => { cache.price = null; }).finally(() => {
        cache.until = Date.now() + 60000; cache.pending = null;
        if (trialCache === cache && trialOwner() === owner) { trialPromoCards(); updateEnergyTrial(); }
      });
    }
    return now < trialCache.until ? trialCache.price : null;
  }
  function updateEnergyTrial() {
    if (!sheet) return;
    const host = sheet.querySelector('[data-energy-trial-host]');
    if (!host) return;
    const price = entryTrial();
    if (!price) { host.replaceChildren(); return; }
    if (host.dataset.price === price.text && host.firstElementChild) return;
    host.dataset.price = price.text;
    host.innerHTML = `<span class="dms-or">veya</span><button type="button" class="dms-energy-trial" data-energy-trial><img src="${IMG.crown}" alt=""><span>7 gün ücretsiz sınırsız enerji<small>Premium Pro · Ardından ${esc(price.text)} / ay</small></span></button><small class="dms-trial-terms">Uygun hesaplara özel. İptal edilmezse otomatik yenilenir.</small>`;
    host.querySelector('button').onclick = () => planlar('enerji-deneme-teklifi', 'premium_pro');
  }
  function trialPromoCards() {
    const price = entryTrial();
    const show = !!price && trialDismissed !== trialOwner() && !D.hidden && !busyScreen();
    for (const [id, tabId, source] of [
      ['dmsShopTrial', 'tab-magaza', 'magaza-deneme-teklifi'],
      ['dmsGamesTrial', 'tab-aktiviteler', 'oyunlar-deneme-teklifi'],
    ]) {
      const tab = D.getElementById(tabId), old = D.getElementById(id);
      if (!show || !tab?.classList.contains('active')) { old?.remove(); continue; }
      if (old) continue;
      const card = html(`<aside id="${id}" class="dms-trial-float" aria-label="Premium Pro ücretsiz deneme teklifi">
        <button type="button" class="dms-trial-open" aria-label="7 gün ücretsiz Premium Pro teklifini gör">
          <span class="dms-trial-pill"><b>7 gün ücretsiz</b><span>Premium Pro’yu dene →</span></span>
          <img src="${IMG.papi}" alt="Papi" width="88" height="100">
        </button><button type="button" class="dms-trial-dismiss" aria-label="Teklif duyurusunu kapat">×</button></aside>`);
      card.querySelector('.dms-trial-open').onclick = () => planlar(source, 'premium_pro');
      card.querySelector('.dms-trial-dismiss').onclick = () => { trialDismissed = trialOwner(); card.remove(); };
      D.body.append(card);
    }
  }
  function adCards() {
    const show = loggedIn() && !teacher() && plan() !== 'premium_pro' && videoState('energy') === 'ok';
    const shop = D.getElementById('tab-magaza'), shopOn = !!shop?.classList.contains('active');
    // Mağaza ana sayfasında "Enerji al" bölümünün hemen üstü (storefront.js her yenilemede yeniden çizer).
    const energyBox = shopOn ? D.querySelector('#dmStoreFront main.ds-home #dsEnergy') : null;
    const shopWhere = energyBox ? { parent: energyBox.parentNode, before: energyBox } : null;
    place('dmsShopEnergy', 'energy', shopWhere, show);
    const g = gold(), energyCard = D.getElementById('dmsShopEnergy');
    place('dmsShopGold', 'gold', shopWhere && energyCard ? { parent: shopWhere.parent, before: energyCard } : shopWhere, shopOn && loggedIn() && !teacher() && Number.isFinite(g) && g < 100 && videoState('gold') === 'ok');
    const games = D.getElementById('tab-aktiviteler'), host = games?.classList.contains('active') ? games.querySelector('.dc-focus-card') : null;
    // [12 Kas 2026] Bant en üstte cüzdan çubuğunun üstüne biniyordu: kategori düğmelerinin hemen altına alındı.
    const tabs = host?.querySelector(':scope > .gg-tabs');
    const after = tabs ? tabs.nextElementSibling : null;
    place('dmsGamesEnergy', 'energy', host ? (tabs ? { parent: host, before: after?.id === 'dmsGamesEnergy' ? after.nextElementSibling : after } : { parent: host, before: host.firstElementChild?.id === 'dmsGamesEnergy' ? host.firstElementChild.nextElementSibling : host.firstElementChild }) : null, show);
    trialPromoCards();
  }

  // ---------------------------------------------------------------- PAKET EKRANLARI
  const STUDENT = {
    hero: { title: 'Paketini seç', text: 'Paketini seç; enerjin bitmesin, reklamlar araya girmesin, her gün altın kazan.' },
    plans: [
      { id: 'diji_pro', plan: 'pro', name: 'Pro', list: { aylik: 45, yillik: 380 }, pitch: 'Reklamsız öğren, günde 40 enerjiyle daha uzun oyna.',
        chips: ['⚡ Günde 40 enerji', '🚫 Reklamsız', '🪙 Her gün +30 altın', '🎮 Premium oyun 5 bölüm/gün'] },
      { id: 'diji_premium_pro', plan: 'premium_pro', name: 'Premium Pro', ribbon: 'En avantajlı', list: { aylik: 79, yillik: 700 }, pitch: 'Seviye kilitleri beklemeden açılır; enerji ve Premium Oyunlar sınırsız. DijiMedu\'nun tamamı.',
        chips: ['⚡ Sınırsız enerji', '🚫 Reklamsız', '🪙 Her gün +75 altın', '🎮 Sınırsız Premium oyun', '🏝️ Papi Hazine Avı', '🏆 Günlük 7.000 lig XP’si', '👥 Sınırsız takım üyesi', '💬 Papi ile canlı sohbet'] },
    ],
    table: [
      ['⚡ Enerji kapasitesi', '25', '40', 'Sınırsız'],
      ['🚫 Reklam', 'Var', 'Yok', 'Yok'],
      ['🪙 Günlük hediye altın', '—', '+30', '+75'],
      ['🌊 Dalga Sörfü', '2/gün', '5/gün', 'Sınırsız'],
      ['⚽ Kelime Golü', '2/gün', '5/gün', 'Sınırsız'],
      ['🚜 Papi Farm', '1 ücretsiz harita', '2 ücretsiz harita', 'Tüm haritalar ücretsiz'],
      ['🎯 Papi Sapan Fırtınası · açıldığında', '2/gün', '5/gün', 'Sınırsız'],
      ['🏝️ Papi Hazine Avı', '—', '—', 'Premium Pro’ya özel'],
      ['🐎 Papi Dörtnala · yakında', '—', '—', 'Premium Pro’ya özel'],
      ['🎮 Diğer Premium Oyunlar', 'İlk 3 gün 1/gün', 'Her oyunda 5/gün', 'Sınırsız'],
      ['⚔️ Canlı Düello', '1/gün', '3/gün', 'Sınırsız'],
      ['🦜 Papi ile Düello', '2/gün', '5/gün', 'Sınırsız'],
      ['🏆 Günlük lig XP sınırı', '3.500 XP', '3.500 XP', '7.000 XP'],
      ['👥 Takımına ekleyebileceğin oyuncu', '2', '5', 'Sınırsız'],
      ['🔓 Seviyeyle açılan özellikler', 'Seviyene göre', 'Seviyene göre', 'Erken erişim'],
      ['💬 Papi ile canlı sohbet', '2 ücretsiz oturum', '2 ücretsiz oturum', 'Sınırsız'],
      ['🛡️ Aylık hediye seri kalkanı', '—', '2', '5'],
    ],
  };
  const TEACHER = {
    hero: { title: 'Öğretmen Premium Pro', text: 'Ücretsizle harikasın, Pro ile efsane ol!' },
    plans: [
      { id: 'teacher_premium_pro', iosId: 'teacher_studio_premium_pro', plan: 'premium_pro', name: 'Öğretmen Premium Pro', short: 'Öğretmen Premium Pro', ribbon: 'En avantajlı',
        list: { aylik: 199, yillik: 1699 }, webList: { aylik: 149, yillik: 1199 }, pitch: 'Her gün 4 sınav, 4 ödev planı ve 2 belge ücretsiz. Premium Pro ile günlük sınırları kaldır.',
        chips: ['📋 Yazılı, Dinleme (MP3) & Konuşma Sınavı', '📅 Yıllık Plan Otomasyonu', '🗓️ Akıllı Otomatik Ödev', '🏅 Materyal Kimliğim (Öğrenci belgeleri)', '🎁 Ayda 1 öğrenciye 5 gün Pro', '⭐ Kişisel Parkur Pro + Sınırsız Sınıf'] },
    ],
    features: [
      ['📋', 'Akıllı Sınav Üretici (Yeni Sistem)', '5–12. sınıf MEB kazanım ve senaryolarına uygun Yazılı PDF, stüdyo sesli Dinleme (MP3) ve rubrikli Konuşma sınavları + cevap anahtarı.', '#6941c6'],
      ['📅', 'Akıllı Otomatik Ödev & Yıllık Plan', 'Sınıf, konu ve gün seçerek sınırsız ödev planla. Defter özeti, program ve bildirimleri kullan.', '#087d78'],
      ['🏅', 'Materyal Kimliğim', 'Okul ve öğretmen adınla sınırsız öğrenci belgesi hazırla.', '#b76900'],
      ['🎁', 'Öğrencime Premium Pro Hediye', 'Her ay seçtiğin bir öğrencine 5 günlük Premium Pro hediye ederek sınıfını motive et.', '#bc367d'],
      ['⭐', 'Kişisel Premium Pro + Sınırsız Sınıf', 'Kişisel parkurda sınırsız enerji & tüm oyunlar, sınırsız aktif sınıf, 30 günlük PDF/CSV raporlar ve toplu veli özeti.', '#d13f59'],
    ],
    table: [
      ['Mevcut öğretmen & sınıf araçları', 'Açık', 'Açık'],
      ['Aktif sınıf sayısı', '3', 'Sınırsız'],
      ['Yazılı, dinleme ve konuşma', '4 / gün', 'Sınırsız'],
      ['Plan indirme ve kazanım görüntüleme', 'Ücretsiz', 'Dahil'],
      ['Özet, kopyalama, program ve bildirimler', '—', 'Dahil'],
      ['Akıllı Otomatik Ödev', '4 / gün', 'Sınırsız'],
      ['Materyal Kimliğim', '2 belge / gün', 'Sınırsız'],
      ['Öğrenciye 5 gün Pro hediye', '—', 'Ayda 1'],
      ['Kişisel Parkur Premium Pro', '—', 'Dahil'],
      ['Rapor dönemi & PDF / CSV', '7 gün', '30 gün · PDF & CSV'],
      ['Toplu veli özeti & şube karşılaştırma', '—', 'Açık'],
    ],
  };

  const TL = n => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
  const saving = l => Math.round((1 - l.yillik / (l.aylik * 12)) * 100);
  function gateQ() { const a = 3 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4); return { q: `Devam etmek için veliden yardım iste: ${a} × ${b} kaç?`, a: a * b }; }
  function token(role) {
    if (role === 'teacher') { try { return JSON.parse(sessionStorage.getItem('dm_tp_session') || 'null')?.teacherToken || sessionStorage.getItem('ing_ogr_token') || store.get('ing_token') || ''; } catch { return ''; } }
    try { return sessionStorage.getItem('ing_ogr_token') || store.get('ing_token') || ''; } catch { return store.get('ing_token') || ''; }
  }
  async function call(body, role) {
    const t = token(role); if (!t) throw Error('Giriş yapmalısın.');
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-diji-token': t }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw Error(j.mesaj || 'Abonelik servisine ulaşılamadı.');
    return j;
  }
  function plugin() { const C = W.Capacitor; try { return C?.Plugins?.DmBilling || C?.registerPlugin?.('DmBilling') || null; } catch { return null; } }
  function storePrice(prod, sp, period) {
    const offers = (sp?.offers || []).filter(o => o.basePlanId === period);
    const base = offers.find(o => !o.offerId) || offers[0];
    const paid = base?.phases?.filter(x => Number(x.micros) > 0).at(-1);
    const trials = offers.filter(o => o.offerId && o.phases?.some(x => Number(x.micros) === 0));
    // App Store Connect'te kullanıcı tarafından doğrulandı: Premium Pro Aylık,
    // Türkiye, 14 Kasım 2026–1 Mart 2027, ilk hafta ücretsiz. Eski iOS köprüsü
    // süreyi iletmediği için yalnız bu doğrulanmış kampanyaya dar bir eşleme uygularız.
    // Mağaza yine de uygun bir ücretsiz teklif döndürmek zorunda; hak burada verilmez.
    const now = Date.now();
    const verifiedAppleWeek = ios() && prod.id === 'diji_premium_pro' && period === 'aylik'
      && now >= Date.parse('2026-11-14T00:00:00+03:00') && now < Date.parse('2027-03-02T00:00:00+03:00')
      && trials.length === 1 && trials[0].offerId === 'deneme' && trials[0].phases?.length === 2
      && !trials[0].phases[0].period && !trials[0].phases[1].period
      && /₺|\b(?:TRY|TL)\b/i.test(trials[0].phases[1].price || '');
    const trial = trials.length > 0;
    const sevenDays = verifiedAppleWeek || trials.some(o => o.phases?.some(x => Number(x.micros) === 0 && /^(P7D|P1W)$/.test(x.period || '')));
    // Android köprüsü son isimli teklifi seçer. Birden fazla teklifte ücretsiz başlangıç vaat etme.
    const simpleMonthly = trials.length === 1 && trials[0].phases?.length === 2 && Number(trials[0].phases[0].micros) === 0 && Number(trials[0].phases[1].micros) > 0 && (trials[0].phases[1].period === 'P1M' || verifiedAppleWeek);
    const campaign = simpleMonthly && prod.id === 'diji_premium_pro' && period === 'aylik' && sevenDays && trials.length === 1 && offers.filter(o => o.offerId).length === 1;
    const campaignPaid = campaign ? trials[0].phases?.filter(x => Number(x.micros) > 0).at(-1) : null;
    return { text: campaignPaid?.price || paid?.price || TL(prod.list[period]), amount: Number((campaignPaid || paid)?.micros) / 1e6, actualText: campaignPaid?.price || paid?.price || '', available: !!base, trial, sevenDays, campaign };
  }

  // Webde Türkiye için belirlenen öğretmen paket fiyatı gösterilir; tahsilat yalnızca mobil mağazada yapılır.
  function teacherWebPlanPrice(list, period) {
    const amount = list?.[period];
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      return { text: 'Güncel fiyat mağazada', amount: null, available: false, trial: false };
    }
    return { text: TL(amount), amount, available: false, trial: false };
  }
  const storeProductIds = pl => (ios() && pl?.iosId) ? [pl.iosId, pl.id] : [pl.id];
  const resolveStoreProduct = (pl, byId) => {
    for (const id of storeProductIds(pl)) if (byId[id]?.offers?.length) return { id, sp: byId[id] };
    return { id: storeProductIds(pl)[0], sp: byId[storeProductIds(pl)[0]] || byId[pl.id] };
  };
  let screen = null;
  function closePlans() { screen?.remove(); screen = null; D.documentElement.style.removeProperty('overflow'); }
  async function openPlans(source = '', want = '', forcedRole = '') {
    style(); closePlans(); closeSheet();
    D.querySelectorAll('.dms-trial-float').forEach(el => el.remove());
    const b = billing();
    let status = forcedRole === 'teacher' ? null : (b?.status || null);
    const role0 = forcedRole || (W.dmTeacherPortalMode ? 'teacher' : status?.role || (teacher() && name().toLowerCase() === 'teacher' ? 'teacher' : 'student'));
    const ui = { period: role0 === 'teacher' ? 'yillik' : 'aylik', pick: want === 'pro' ? 'pro' : 'premium_pro', products: [], busy: false, gate: null, msg: '', err: false };
    screen = html(`<div class="dmp${role0 === 'teacher' ? ' is-teacher' : ''}" role="dialog" aria-modal="true" aria-label="Paketler" data-source="${esc(source)}"><div class="dmp-in"><p class="dmp-msg">Paketler yükleniyor…</p></div></div>`);
    D.body.append(screen); D.documentElement.style.overflow = 'hidden';
    screen.addEventListener('keydown', e => { if (e.key === 'Escape') closePlans(); });
    const plat = ios() ? 'ios' : (W.Capacitor?.getPlatform?.() || (W.dmAndroidShell ? 'android' : 'web'));
    ui.platform = plat;
    try { status = b && role0 !== 'teacher' ? (await b.refresh()) || b.status : await call({ action: 'status', platform: plat }, role0); } catch (e) { status = role0 === 'teacher' ? null : status; }
    if (!screen) return;
    const role = status?.role === 'teacher' ? 'teacher' : role0;
    screen.classList.toggle('is-teacher', role === 'teacher');
    const p = (role === 'teacher' ? (native() || ios()) : !!b) ? plugin() : null;
    if (p && status?.canBuy) {
      const ids = role === 'teacher' ? [...new Set(TEACHER.plans.flatMap(storeProductIds))] : (status.products || []).map(x => x.id);
      try { ui.products = (await p.getProducts({ ids })).products || []; } catch {}
    }
    // [12 Kas 2026] iOS teşhis: satın alma açılamıyorsa hangi uygulama yapısı ve katman çalışıyor, ekranda görünsün.
    if (ios() && !(p && status?.canBuy)) {
      let info = null; try { const C = W.Capacitor, A = C?.Plugins?.App || C?.registerPlugin?.('App'); info = await Promise.race([A?.getInfo?.(), new Promise(r => setTimeout(r, 1500))]); } catch {}
      let billingPlugin = false; try { billingPlugin = !!W.Capacitor?.isPluginAvailable?.('DmBilling'); } catch {}
      ui.diag = `iOS ${info?.version || '?'} (${info?.build || '?'}) · katman: ${W.dmNativeRuntime ? 'var' : 'yok'} · kabuk: ${W.dmAndroidShell ? 'var' : 'yok'} · ödeme eklentisi: ${billingPlugin ? 'var' : 'yok'} · hesap: ${status ? (status.canBuy ? 'uygun' : 'uygun değil') : 'okunamadı'}`;
    }
    if (!screen) return;
    render(screen, { role, status, ui, p });
  }
  async function planlar(source = '', want = '') {
    if (W.dmTeacherPortalMode || billing()?.status?.role === 'teacher') return;
    return openPlans(source, want, 'student');
  }
  async function ogretmenPlanlari(source = 'ogretmen-paneli') {
    if (W.dmSmartboardMode) return;
    return openPlans(source, 'premium_pro', 'teacher');
  }

  function teacherDownload(root) {
    const apple = 'https://apps.apple.com/tr/app/diji-medu-i-ngilizce-%C3%B6%C4%9Fren/id6828143078';
    const play = 'https://play.google.com/store/apps/details?id=com.dijimedu.ingilizce';
    const ua = navigator.userAgent || '';
    const appleDevice = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (appleDevice || /Android/i.test(ua)) {
      W.location.assign(appleDevice ? apple : play);
      return;
    }
    if (root.querySelector('[data-store-choice]')) return;
    const panel = html(`<dialog data-store-choice aria-labelledby="dmDownloadTitle" style="position:fixed;inset:0;margin:auto;padding:24px;width:min(400px,92vw);max-height:90vh;box-sizing:border-box;border:none;border-radius:24px;text-align:center;background:white;color:#211743;font:500 16px/1.45 system-ui;box-shadow:0 16px 70px #130c4855">
      <style>dialog[data-store-choice]::backdrop{background:#15103c99}dialog[data-store-choice] a{display:block;background:#5328bc;color:white;text-decoration:none;border-radius:14px;padding:12px;margin:8px 0;font:700 16px system-ui}</style>
      <h2 id="dmDownloadTitle" style="font:800 23px system-ui;margin:0">DijiMedu’yu indir</h2>
      <p>Telefonunla QR kodu okut. Uygulamada aynı öğretmen hesabıyla giriş yapıp Premium Pro’yu satın alabilirsin.</p>
      <img style="display:block;margin:0 auto 14px" width="160" height="160" src="https://app.dijimedu.com/landing/indir-qr.svg" alt="DijiMedu indirme QR kodu">
      <a href="${apple}" target="_blank" rel="noopener">App Store</a>
      <a href="${play}" target="_blank" rel="noopener">Google Play</a>
      <button type="button" style="border:0;background:transparent;color:#493591;cursor:pointer;padding:10px;font:700 16px system-ui">Kapat</button>
    </dialog>`);
    panel.onkeydown = e => { if (e.key === 'Escape') e.stopPropagation(); };
    panel.onclose = () => panel.remove();
    panel.querySelector('button').onclick = () => panel.close();
    root.append(panel);
    panel.showModal();
  }

  function render(root, ctx) {
    const { role, status, ui } = ctx;
    const C = role === 'teacher' ? TEACHER : STUDENT, cur = status?.purchasePlan || status?.plan || 'free';
    const iosApp = ios(), androidTeacherGate = role === 'teacher' && !iosApp && status?.teacherGoogleReady === false;
    const sellOpen = (role === 'teacher' ? !!ctx.p : !!billing()) && !!status?.canBuy && !androidTeacherGate;
    // App Store: satışı olmayan planın fiyatı iPhone'da yazılmaz.
    const showPrice = !(iosApp && !sellOpen);
    const byId = Object.fromEntries((ui.products || []).map(x => [x.id, x]));
    if (cur === 'premium_pro') ui.pick = 'premium_pro';
    else if (cur === 'pro' && ui.pick === 'pro') ui.pick = 'premium_pro';
    const webTeacher = role === 'teacher' && ui.platform === 'web';
    const priceOf = (pl, period = ui.period) => {
      if (webTeacher) return teacherWebPlanPrice(pl.webList, period);
      const pr = storePrice(pl, resolveStoreProduct(pl, byId).sp, period);
      if (role === 'teacher' && !pr.actualText) return { ...pr, text: 'Güncel fiyat mağazada', amount: null, available: false, trial: false };
      return pr;
    };
    const teacherSaving = pl => {
      const monthly = priceOf(pl, 'aylik').amount, annual = priceOf(pl, 'yillik').amount;
      return monthly > 0 && annual > 0 ? Math.max(0, Math.round((1 - annual / (monthly * 12)) * 100)) : 0;
    };
    const savingFor = pl => role === 'teacher' ? teacherSaving(pl) : saving(pl.list);
    const curName = cur === 'free' ? (role === 'teacher' ? 'Öğretmen Free' : 'Free') : C.plans.find(x => x.plan === cur)?.name || (role === 'teacher' && cur === 'pro' ? 'Mevcut Öğretmen Pro' : cur);
    const card = pl => {
      const pr = priceOf(pl);
      const annual = role === 'teacher' ? (pr.amount > 0 && (webTeacher || /₺|\b(?:TRY|TL)\b/i.test(pr.text)) ? pr.amount : null) : pl.list.yillik;
      const monthly = ui.period === 'yillik' && annual > 0 ? TL(Math.round(annual / 12 * 100) / 100) : '';
      const isCur = cur === pl.plan, lower = cur === 'premium_pro' && pl.plan === 'pro';
      const chip = c => c.startsWith('🪙') ? `<img src="${IMG.coin}" alt="">` + esc(c.slice(2).trim()) : esc(c);
      return `<button type="button" class="dmp-plan${pl.plan === 'premium_pro' ? ' is-premium' : ''}" role="radio" aria-checked="${ui.pick === pl.plan}" data-pick="${pl.plan}" ${lower ? 'disabled style="opacity:.55"' : ''}>
        ${pl.ribbon ? `<span class="dmp-ribbon">${esc(pl.ribbon)}</span>` : ''}
        <span class="dmp-radio"></span>
        <span class="dmp-name"><img src="${IMG.crown}" alt="">${esc(pl.short || pl.name)}</span>
        ${showPrice ? `<span class="dmp-price"><b>${esc(pr.text)}</b><small>${ui.period === 'yillik' ? '/ yıl' + (monthly ? ' · aylık ' + esc(monthly) : '') : '/ ay'}</small></span>` : ''}
        <ul class="dmp-keys">${pl.chips.map(c => `<li>${chip(c)}</li>`).join('')}</ul>
        ${isCur ? '<span class="dmp-now">Şu anki planın</span>' : ui.period === 'yillik' && showPrice && savingFor(pl) > 0 ? `<span class="dmp-tag">%${savingFor(pl)} tasarruf</span>` : ''}
        ${pr.trial && sellOpen && !isCur ? `<span class="dmp-tag">${pr.sevenDays ? '7 gün ücretsiz' : 'Ücretsiz deneme'}</span>` : ''}
      </button>`;
    };
    const ic = i => i === 'bolt' || i === 'coin' ? `<img src="${IMG[i]}" alt="">` : i;
    const vals = v => v.map((x, k) => `<span class="${k === 2 ? 'top' : k === 1 ? 'on' : ''}">${esc(x)}</span>`).join('');
    const pickPl = C.plans.find(x => x.plan === ui.pick) || C.plans.at(-1);
    const pr = priceOf(pickPl);
    const trialReady = sellOpen && role === 'student' && cur === 'free' && pr.campaign;
    const trialPrice = storePrice(STUDENT.plans[1], byId.diji_premium_pro, 'aylik');
    const showTrial = sellOpen && role === 'student' && cur === 'free' && trialPrice.campaign;
    let cta, ctaNote = '', ctaDisabled = false, ctaTeal = role === 'teacher';
    const refresh = async () => role === 'teacher' ? call({ action: 'status' }, 'teacher') : billing().refresh();
    const download = webTeacher && !native() && !ios() && !sellOpen && cur !== 'premium_pro';
    if (download) {
      cta = 'Uygulamayı indir ve satın al';
      ctaNote = 'Uygulamada aynı öğretmen hesabıyla giriş yap.';
    } else if (webTeacher && cur === 'premium_pro') { cta = 'Bu paket sende açık 🎉'; ctaDisabled = true; }
    else if (!sellOpen) { cta = 'Paketler uygulamada satışta'; ctaNote = ui.diag ? 'Satın alma bu uygulama sürümünde açılamadı. App Store’dan güncelleyip uygulamayı yeniden aç. · ' + ui.diag : 'Satın alma DijiMedu mobil uygulamasından yapılır.'; ctaDisabled = true; }
    else if (cur === ui.pick) { cta = 'Bu paket sende açık 🎉'; ctaDisabled = true; }
    else { cta = `${pickPl.name}'ya geç`; ctaNote = `${pr.text} / ${ui.period === 'yillik' ? 'yıl' : 'ay'} · İstediğin zaman iptal edebilirsin`; if (!pr.available && ctx.p) { cta = 'Bu paket şu an satışta değil'; ctaDisabled = true; } }
    if (trialReady) {
      cta = '7 gün ücretsiz dene';
      ctaNote = `Ardından ${pr.text} / ay · İptal edilmezse otomatik yenilenir`;
    }
    root.classList.toggle('dmp-compact', role === 'student');
    const summaryRows = role === 'student' ? C.table.filter((_, i) => [0, 5, 7, 10, 12, 13].includes(i)) : C.table;
    const extraRows = role === 'student' ? C.table.filter((_, i) => ![0, 5, 7, 10, 12, 13].includes(i)) : [];
    const rowHtml = rows => rows.map(r => `<tr><td>${esc(r[0])}</td>${r.slice(1).map((x, k) => `<td class="${k === (role === 'teacher' ? 1 : 2) ? 'pre' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('');
    const storeName = iosApp ? 'App Store' : 'Google Play';
    const pctSave = savingFor(C.plans[0]);
    const pctSuf = (() => {
      const ones = pctSave % 10;
      if (ones === 0) return [10, 30, 40, 60, 90].includes(pctSave) ? '’a' : ([20, 50].includes(pctSave) ? '’ye' : '’e');
      if (ones === 6) return '’ya';
      if (ones === 9) return '’a';
      if (ones === 2 || ones === 7) return '’ye';
      return '’e';
    })();
    root.innerHTML = `<div class="dmp-in">
      <div class="dmp-bar"><span>${role === 'teacher' ? 'ÖĞRETMEN PAKETLERİ' : 'DİJİMEDU PAKETLERİ'}</span><button type="button" class="dmp-x" data-close aria-label="Kapat">${ICON_X}</button></div>
      <div class="dmp-hero"><img src="${role === 'teacher' ? IMG.teacher : IMG.papi}" alt="" onerror="this.src='${IMG.papi}'"><div><h1>${esc(C.hero.title)}</h1>
        <span class="dmp-current">Şu anki planın: <b>${esc(curName)}</b></span></div></div>
      ${showTrial ? `<button type="button" class="dmp-trial-hero" data-trial><span><b>7 gün ücretsiz Premium Pro</b><span>Sınırsız enerji, sınırsız oyun ve sınırsız düello!</span><small>Uygun hesaplara özel · Ardından ${esc(trialPrice.text)} / ay</small></span><img src="${BASE}profile68-assets/papi-intro.svg" alt=""></button>` : ''}
      ${showPrice ? `<div class="dmp-toggle" role="group" aria-label="Ödeme dönemi"><button type="button" data-period="aylik" aria-pressed="${ui.period === 'aylik'}">Aylık</button><button type="button" data-period="yillik" aria-pressed="${ui.period === 'yillik'}">Yıllık${pctSave > 0 ? `<em>%${pctSave}${pctSuf} varan indirim</em>` : ''}</button></div>` : ''}
      <div class="dmp-plans" ${role === 'teacher' ? 'style="grid-template-columns:1fr"' : ''} role="radiogroup" aria-label="Paket seç">${C.plans.map(card).join('')}</div>
      ${webTeacher ? '<p class="dmp-legal">' + 'Türkiye için gösterilen paket fiyatıdır. Satın alma mobil uygulamada yapılır; kesin tutarı mağazanın satın alma onayında görebilirsin.' + '</p>' : ''}
      <p class="dmp-msg${ui.err ? ' err' : ''}" ${ui.msg ? '' : 'hidden'} role="status">${esc(ui.msg)}</p>
      ${ui.gate ? `<div class="dmp-gate"><p>${esc(ui.gate.q)}</p><input inputmode="numeric" autocomplete="off" aria-label="Cevap"><button type="button" class="dmp-buy" data-gate-ok>Devam</button><button type="button" class="dms-text-btn" data-gate-back>Vazgeç</button></div>` : ''}
      ${Array.isArray(C.features) ? `<h2 class="dmp-sec">Premium Pro Öğretmenlere Neler Sunuyor?</h2><div class="dmp-tfeats">${C.features.map(([ico, t, d, col]) => `<article class="dmp-tfeat" style="--tf-accent:${col}"><span class="dmp-tfeat-i" aria-hidden="true">${ico}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></article>`).join('')}</div>` : ''}
      <h2 class="dmp-sec">Karşılaştır</h2>
      <table class="dmp-table"><thead><tr><th></th><th>Free</th>${role === 'student' ? '<th>Pro</th>' : ''}<th class="pre">Premium Pro</th></tr></thead>
        <tbody>${rowHtml(summaryRows)}</tbody></table>
      ${extraRows.length ? `<details class="dmp-details"><summary>Tüm özellikleri karşılaştır</summary><table class="dmp-table"><thead><tr><th>Özellik</th><th>Free</th><th>Pro</th><th>Premium Pro</th></tr></thead><tbody class="dmp-small-rows">${rowHtml(summaryRows)}</tbody><tbody>${rowHtml(extraRows)}</tbody></table></details>` : ''}
      ${C.soon ? `<p class="dmp-soonline"><span class="dmp-soon">Yakında</span> ${esc(C.soon)}</p>` : ''}
      ${sellOpen ? `<p class="dmp-legal">${role === 'student' ? `Ödeme ${storeName} hesabından alınır. ${trialReady ? 'Deneme bitmeden iptal edebilirsin. ' : ''}İptal edilmezse abonelik otomatik yenilenir. Yönetim: ${storeName} &gt; Abonelikler.` : `Ödeme ${storeName} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı süreyle otomatik yenilenir. İptal ve yönetim ${storeName} hesap ayarlarındaki Abonelikler bölümünden yapılır.`}
        ${iosApp ? '<br><a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noopener">Kullanım Koşulları (EULA)</a> · ' : '<br>'}<a href="${BASE}gizlilik.html" target="_blank" rel="noopener">Gizlilik Politikası</a> · <a href="${BASE}kullanim-kosullari.html" target="_blank" rel="noopener">Kullanım Koşulları</a></p>
        <div class="dmp-links"><button type="button" data-restore>Satın alımları geri yükle</button>${cur !== 'free' ? '<button type="button" data-manage>Aboneliği yönet</button>' : ''}</div>` : ''}
    </div>
    <div class="dmp-foot"><div class="dmp-foot-in"><button type="button" class="dmp-buy${ctaTeal ? ' dmp-teal' : ''}" data-buy ${ctaDisabled || ui.busy ? 'disabled' : ''}>${esc(ui.busy ? 'Bekle…' : cta)}${ctaNote && !ui.busy ? `<small>${esc(ctaNote)}</small>` : ''}</button></div></div>`;
    if(role==='student'){
      const premium=pickPl.plan==='premium_pro';
      const monthly=priceOf(pickPl,'aylik'),yearly=priceOf(pickPl,'yillik');
      const lira=x=>/₺|\b(?:TRY|TL)\b/i.test(x.actualText);
      const compareTRY=sellOpen&&lira(monthly)&&lira(yearly)&&monthly.amount>0&&yearly.amount>0;
      const diff=compareTRY?monthly.amount*12-yearly.amount:0;
      const periodButton=(key,label,x)=>{
        const unavailable=sellOpen&&(!x.available||!x.actualText);
        return `<button type="button" data-period="${key}" aria-pressed="${ui.period===key}" ${ui.busy?'disabled':''}><b>${label}</b><strong>${unavailable?'Satışta değil':esc(x.text)}</strong><small>${unavailable?'':key==='aylik'?'Her ay yenilenir':compareTRY?'Ayda ≈ '+esc(TL(yearly.amount/12)):'Her yıl yenilenir'}</small></button>`;
      };
      const perks=premium?[[IMG.bolt,'Sınırsız enerji','Parkurda beklemeden ilerle.'],[IMG.coin,'Her gün 75 altın','Gardırobun için biriktir.'],[IMG.crown,'Sınırsız oyun ve düello','Arkadaşlarına dilediğin kadar meydan oku.']]:[[IMG.bolt,'Günde 40 enerji','Daha fazla bölüm tamamla.'],[IMG.coin,'Her gün 30 altın','Gardırobuna yeni parçalar ekle.'],[IMG.crown,'Günde 3 canlı düello','Arkadaşlarınla pratik yap.']];
      root.classList.add('studio72');
      if(sellOpen&&!ctaDisabled&&!pr.actualText){ctaDisabled=true;cta='Fiyat alınamadı';ctaNote='Mağazayı yeniden açıp tekrar dene.';}
      if(sellOpen&&!ctaDisabled&&!trialReady){cta=pickPl.name+' ile devam et';ctaNote=pr.text+' / '+(ui.period==='aylik'?'ay':'yıl')+' · İptal edilmezse yenilenir';}
      const panel=root.querySelector('.dmp-in');
      const summary=panel.querySelector('.dmp-table');
      const selection=D.createElement('section');
      selection.className='s72-sale';
      selection.innerHTML=`<div class="s72-tabs dmp-plans">${C.plans.map(pl=>`<button type="button" data-pick="${pl.plan}" aria-pressed="${pl.plan===ui.pick}" ${ui.busy||(pl.plan==='pro'&&cur!=='free')?'disabled':''}>${esc(pl.name)}</button>`).join('')}</div>
      <div class="s72-hero"><div><h2>${premium?'Sınırsız enerji, sınırsız oyun ve sınırsız düello!':'Her gün biraz daha ilerle!'}</h2><p>${premium?'Reklamsız öğren, Papi ile İngilizce konuş.':'Daha çok pratik, reklamsız oyunlar.'}</p></div><img src="${BASE}profile68-assets/papi-intro.svg" alt="Papi"></div>
      <div class="s72-perks">${perks.map(([img,t,n])=>`<div><img src="${img}" alt=""><div><b>${t}</b><small>${n}</small></div></div>`).join('')}<details><summary>Tüm hakları karşılaştır</summary></details></div>
      ${showPrice?'<div class="s72-options">'+periodButton('aylik','Aylık',monthly)+periodButton('yillik','Yıllık',yearly)+'</div>':''}
      ${diff>0&&!monthly.trial&&!yearly.trial?'<p class="s72-saving">12 aylık ödemeye göre yıllık pakette '+esc(TL(diff))+' tasarruf</p>':''}`;
      summary.querySelector('tbody').innerHTML=rowHtml(C.table);
      selection.querySelector('details').append(summary);
      panel.querySelectorAll('.dmp-hero,.dmp-plans,.dmp-toggle,.dmp-details,.dmp-sec').forEach(n=>n.remove());
      panel.querySelector('.dmp-bar span').textContent='Premium Paketler';
      panel.querySelector('.dmp-bar').after(selection);
      if(showTrial)selection.querySelector(".s72-tabs").after(panel.querySelector(".dmp-trial-hero"));
      const legal=panel.querySelector('.dmp-legal');
      if(legal){
        const links=D.createElement('div');
        links.className='s73-terms';
        links.append(...legal.querySelectorAll('a'));
        legal.textContent=legal.textContent.split('·')[0].trim();
        legal.after(links);
      }
      const buyButton=root.querySelector('[data-buy]');
      buyButton.disabled=ctaDisabled||ui.busy;
      buyButton.textContent=ui.busy?'Bekle…':cta;
      if(ctaNote&&!ui.busy){const line=D.createElement('small');line.textContent=ctaNote;buyButton.append(line);}
    }
    const rerender = () => render(root, ctx);
    root.querySelector('[data-close]').onclick = closePlans;
    for (const t of root.querySelectorAll('[data-period]')) t.onclick = () => { ui.period = t.dataset.period; rerender(); };
    for (const c of root.querySelectorAll('[data-pick]')) c.onclick = () => { if (c.disabled) return; ui.pick = c.dataset.pick; ui.gate = null; rerender(); };
    const say = (m, err = false) => { ui.msg = m; ui.err = err; rerender(); };
    root.querySelector('[data-buy]').onclick = () => {
      if (download && !ui.busy) return teacherDownload(root);
      if (!sellOpen || ui.busy) return;
      // Satın alma onayını mağaza kendisi ister (şifre / parmak izi, Aile Bağlantısı onayı); ayrıca soru sorulmaz.
      void buy(ctx, pickPl, say, rerender, trialReady);
    };
    root.querySelector('[data-trial]')?.addEventListener('click', () => {
      if (ui.busy) return;
      ui.period = 'aylik'; ui.pick = 'premium_pro'; ui.gate = null;
      rerender();
      root.querySelector('[data-buy]')?.focus({ preventScroll: true });
    });
    root.querySelector('[data-gate-back]')?.addEventListener('click', () => { ui.gate = null; rerender(); });
    root.querySelector('[data-gate-ok]')?.addEventListener('click', () => {
      const v = root.querySelector('.dmp-gate input')?.value;
      const ok = String(v ?? '').trim() !== '' && Number(String(v).trim()) === ui.gate.a;
      ui.gate = null;
      if (!ok) { say('Cevap doğru değil. Satın alma için veline danış.', true); return; }
      void buy(ctx, pickPl, say, rerender, trialReady);
    });
    root.querySelector('[data-restore]')?.addEventListener('click', async () => {
      say('Kontrol ediliyor…');
      try { const n = await restoreAll(ctx); ctx.status = (await refresh()) || ctx.status; say(n ? 'Aboneliğin hesabına bağlandı.' : `Bu ${iosApp ? 'Apple Kimliğinde' : 'Google hesabında'} etkin abonelik bulunamadı.`); }
      catch (e) { say(e?.message || 'Geri yükleme yapılamadı.', true); }
    });
    root.querySelector('[data-manage]')?.addEventListener('click', () => { ctx.p?.manage?.({ productId: ctx.status?.entitlements?.[0]?.product_key || '' }).catch(() => {}); });
  }

  const statusOf = ctx => ctx.role === 'teacher' ? call({ action: 'status', platform: ios() ? 'ios' : (W.Capacitor?.getPlatform?.() || (W.dmAndroidShell ? 'android' : 'web')) }, 'teacher') : billing().refresh();
  // Cihazdaki abonelikleri bu hesaba (öğrenci ya da öğretmen) yeniden bağlar.
  async function restoreAll(ctx) {
    const apple = ios(); let n = 0;
    const { purchases = [] } = await ctx.p.restore();
    for (const x of purchases) {
      const rawId = (x.products || [])[0];
      const backendId = rawId === 'teacher_studio_premium_pro' ? 'teacher_premium_pro' : rawId;
      if (!x.purchaseToken || x.state !== 'purchased' || !(ctx.status?.products || []).some(pr => pr.id === backendId)) continue;
      await call(apple ? { action: 'verifyApple', productId: backendId, signedTransaction: x.purchaseToken } : { action: 'verify', productId: backendId, purchaseToken: x.purchaseToken }, ctx.role); n++;
    }
    if (ctx.role !== 'teacher') await billing().refresh();
    return n;
  }
  async function buy(ctx, pickPl, say, rerender, requireTrial = false) {
    const p = ctx.p, b = billing(), apple = ios();
    const byId = Object.fromEntries((ctx.ui.products || []).map(x => [x.id, x]));
    const backendId = typeof pickPl === 'string' ? pickPl : pickPl.id;
    const storeId = typeof pickPl === 'string' ? pickPl : resolveStoreProduct(pickPl, byId).id;
    if (!p || (ctx.role !== 'teacher' && !b)) return say('Satın alma şu an kullanılamıyor.', true);
    if (ctx.ui.busy) return;
    const selectedPeriod = ctx.ui.period;
    ctx.ui.busy = true; say(apple ? 'App Store açılıyor…' : 'Google Play açılıyor…');
    try {
      const st = ctx.status;
      if (requireTrial) {
        // Deneme kaybolduysa ücretli satın almaya sessizce geçme; yeni fiyatı tekrar onaylat.
        const fresh = await p.getProducts({ ids: [storeId] });
        const price = storePrice(STUDENT.plans[1], fresh.products?.find(x => x.id === storeId), selectedPeriod);
        ctx.ui.products = ctx.ui.products.filter(x => x.id !== storeId).concat(fresh.products || []);
        if (!price.campaign) {
          ctx.ui.busy = false;
          say('Bu hesap için 7 günlük deneme şu an kullanılamıyor. Güncel paket ve fiyatı inceleyebilirsin.', true);
          return;
        }
      }
      let oldPurchaseToken = null;
      const current = (st.entitlements || []).find(e => e.provider === 'google' && (st.products || []).some(pr => pr.id === e.product_key));
      if (current && !apple) { const { purchases = [] } = await p.restore().catch(() => ({})); oldPurchaseToken = purchases.find(x => (x.products || []).includes(current.product_key))?.purchaseToken || null; }
      const result = await p.purchase({ productId: storeId, basePlanId: selectedPeriod, accountRef: st.accountRef, ...(oldPurchaseToken ? { oldPurchaseToken } : {}) });
      if (result.canceled) { ctx.ui.busy = false; say(''); return; }
      if (result.alreadyOwned) { await restoreAll(ctx); ctx.status = (await statusOf(ctx)) || st; ctx.ui.busy = false; say('Bu abonelik zaten senin. Hesabına bağlandı.'); return; }
      const purchase = (result.purchases || []).find(x => (x.products || []).includes(storeId) || (x.products || []).includes(backendId));
      if (purchase?.state === 'pending') { ctx.ui.busy = false; say('Ödeme onay bekliyor. Onaylanınca paketin otomatik açılır.'); return; }
      if (!purchase?.purchaseToken || purchase.state !== 'purchased') throw Error('Satın alma tamamlanamadı.');
      await call(apple ? { action: 'verifyApple', productId: backendId, signedTransaction: purchase.purchaseToken } : { action: 'verify', productId: backendId, purchaseToken: purchase.purchaseToken }, ctx.role);
      ctx.status = (await statusOf(ctx)) || st;
      ctx.ui.busy = false;
      say('Teşekkürler! ' + (ctx.status?.plan === 'premium_pro' ? 'Premium Pro' : 'Pro') + ' paketin açıldı. 🎉'); if (ctx.role === 'teacher') W.dispatchEvent(new CustomEvent('dm:teacher-plan', { detail: ctx.status }));
    } catch (e) { ctx.ui.busy = false; say(e?.message || 'Satın alma tamamlanamadı.', true); }
  }

  // ---------------------------------------------------------------- eski pencereleri yeni tasarıma bağla
  function patch() {
    const F = W.DijiMeduPapiFeedback;
    if (F && !F.energy.dmSatis) {
      const old = F.energy;
      const next = function () { return teacher() ? old.apply(this, arguments) : enerji('enerji-bitti'); };
      next.dmSatis = true; F.energy = next;
    }
    if (typeof W.dijiEnerjiPaneliAc === 'function' && !W.dijiEnerjiPaneliAc.dmSatis) {
      const old = W.dijiEnerjiPaneliAc;
      const next = function () { return teacher() ? old.apply(this, arguments) : enerji('enerji-gostergesi'); };
      next.dmSatis = true; W.dijiEnerjiPaneliAc = next;
    }
    if (typeof W.dmEnerjiPaketPaneli === 'function' && !W.dmEnerjiPaketPaneli.dmSatis) {
      const old = W.dmEnerjiPaketPaneli;
      const next = function () { return teacher() ? old.apply(this, arguments) : enerji('enerji-paketi'); };
      next.dmSatis = true; W.dmEnerjiPaketPaneli = next;
    }
    // Uygulama paketindeki plan ekranı ve tekliflerin yerine bu ekranlar açılır (eski paketlerde de).
    const b = W.dmAndroidBilling;
    if (b && !b.dmSatis) { b.open = (src = '') => planlar(src); b.dmSatis = true; }
    if (W.dmAndroidOpenPlans && !W.dmAndroidOpenPlans.dmSatis) { W.dmAndroidOpenPlans = Object.assign(src => planlar(src), { dmSatis: true }); }
    const u = W.dmAndroidUpsell;
    if (u && !u.dmSatis) { u.energySheet = () => enerji('uygulama'); u.successCard = successCard; u.energyDrop = energyDrop; u.dmSatis = true; }
  }
  // Kendi içinden eski enerji panelini açan kodlar için: açılırsa kapatıp yenisini göster.
  function swapLegacy() {
    if (teacher()) return;
    const fb = D.querySelector('.dm-papi-feedback.is-energy');
    if (fb) { W.DijiMeduPapiFeedback?.close?.(); fb.remove(); if (!sheet) enerji('enerji-bitti'); return; }
    const sa = D.querySelector('.sa-perde');
    if (sa && /Enerji/i.test(sa.getAttribute('aria-label') || '')) { sa.remove(); if (!sheet) enerji('enerji-paketi'); }
  }

  // ---------------------------------------------------------------- zamanlama
  let lastEnergy, resultWasOpen = false;
  function afterResult() {
    const owner = store.get('ing_token');
    setTimeout(async () => {
      if (!native() || busyScreen() || !canOffer() || isPremium() || owner !== store.get('ing_token')) return;
      const p = await verifiedOfferPlan();
      if ((p !== 'free' && p !== 'pro') || isPremium() || busyScreen() || owner !== store.get('ing_token')) return;
      const e = energy(), pl = policy();
      if (videoState('energy') === 'ok' && pl.canSheet({ e, p })) { enerji('sonuc'); pl.sheetShown(); }
      else if (canSell() && e >= 5 && pl.canSuccess({ p })) void successCard(p);
    }, 1600);
  }
  // Yeni üyeye ilk gün teklif gösterilmez (Aileler politikası ve reklam kuralları ile aynı).
  function canOffer() { const age = W.dmAndroidAdSettings?.accountAgeHours?.(); return !(Number.isFinite(age) && age < 24); }
  function tick() {
    patch(); swapLegacy();
    if (D.hidden) return;
    profileCard(); adCards();
    const open = !!D.querySelector('#genelSonucOverlay.acik');
    if (resultWasOpen && !open) afterResult();
    resultWasOpen = open;
    const e = Number(W.genelEnerjiKalan);
    if (native() && Number.isFinite(e) && Number.isFinite(lastEnergy) && !busyScreen() && canOffer() && videoState('energy') === 'ok' && policy().canDrop({ e, prev: lastEnergy, p: plan() })) energyDrop();
    if (Number.isFinite(e)) lastEnergy = e;
  }
  function start() {
    style(); patch();
    let q = false;
    new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; patch(); swapLegacy(); adCards(); }); }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    setInterval(tick, 1000);
    D.addEventListener('dm:login', () => { trialCache = { owner: '', until: 0, price: null, pending: null }; trialDismissed = ''; pol = null; lastEnergy = undefined; closeSheet(); closePlans(); });
    W.addEventListener('dm:plan', () => {
      if (isPremium()) closeSheet();
      profileCard(); adCards();
    });
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) closeSheet(); });
    tick();
  }
  W.DMSatis = { version: VER, enerji, planlar, ogretmenPlanlari, kapat() { closeSheet(); closePlans(); }, basariKarti: successCard, enerjiNotu: energyDrop };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
