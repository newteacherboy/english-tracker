/* League champion celebration. Eligibility and once-per-account receipts are server-owned. */
(() => {
  'use strict';
  const zone = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul', weekday: 'short', year: 'numeric',
    month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
  });
  const name = () => typeof aktifOgrenciAdi === 'undefined' ? '' : String(aktifOgrenciAdi || '');
  const token = () => sessionStorage.getItem('ing_ogr_token') || localStorage.getItem('ing_token') || '';
  const visible = element => !!element?.getClientRects().length && getComputedStyle(element).visibility !== 'hidden';
  const busy = () => document.hidden || !visible(document.getElementById('panel-alani'))
    || window.dmPapiNotices?.blocked() || window.dmNoticeSurface?.busy()
    || document.body.matches('.dm-game-viewport,.fg-game-locked,.dm-play-session')
    || [...document.querySelectorAll('#dmBootSplash,#splashEkrani,#oturumYuklemeOverlay,dialog[open],#genelSonucOverlay.acik')].some(visible);
  const through = 'Pazartesi 08.00 → Salı 08.00';
  let owner = '', pending = null, inFlight = false, nextRead = 0, modal = null, lastSlot = '';
  let expiryTimer = 0, rewardExpiry = 0;

  async function request(session, key) {
    const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/dm_league_champion_notice', {
      method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_t: session, p_claim_key: key || null }),
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Champion notice unavailable');
    return response.json();
  }

  function render(notice) {
    const dialog = document.createElement('dialog');
    dialog.className = 'dm-champion-celebration';
    dialog.setAttribute('aria-labelledby', 'dm-champion-title');
    dialog.innerHTML = `<section class="dm-champion-screen">
      <button type="button" class="dm-champion-close" aria-label="Kutlamayı kapat" autofocus>×</button>
      <p class="dm-champion-league">Şampiyonlar Ligi</p>
      <div class="dm-champion-stage">
        <div class="dm-champion-papi" aria-hidden="true"></div>
        <span class="dm-champion-cup" aria-hidden="true"><svg viewBox="0 0 100 110" aria-hidden="true"><defs><linearGradient id="dm-champion-cup-gold"><stop stop-color="#b86b12"/><stop offset=".45" stop-color="#fff2a6"/><stop offset="1" stop-color="#ed961b"/></linearGradient></defs><path fill="none" stroke="#de951f" stroke-width="6" d="M26 19H9v10c0 16 12 23 26 23m39-33h17v10c0 16-12 23-26 23"/><path fill="url(#dm-champion-cup-gold)" d="M23 9h54v20c0 16-10 26-23 30v21h15l5 10H26l5-10h15V59C32 55 23 45 23 29z"/><path fill="#a65219" d="M24 89h52v9H24z"/><path fill="#ae661d" d="m50 21 4 9 10 1-8 6 3 10-9-5-9 5 3-10-8-6 10-1z"/></svg></span>
        <div class="dm-champion-podium"><div class="dm-champion-avatar"></div><span aria-label="Birinci">1</span><b></b></div>
        <div class="dm-champion-confetti" aria-hidden="true"></div>
      </div>
      <div class="dm-champion-reward"><small>24 saatlik ödül</small><strong>PREMIUM PRO</strong><time>${through}</time></div>
      <h2 id="dm-champion-title"></h2>
      <p class="dm-champion-caption"></p>
      <button type="button" class="dm-champion-action"></button>
    </section>`;
    const get = selector => dialog.querySelector(selector);
    get('.dm-champion-papi').innerHTML = window.dmPapiSplash.characterMarkup();
    get('.dm-champion-podium b').textContent = notice.name;
    const avatar = get('.dm-champion-avatar');
    avatar.setAttribute('role', 'img');
    avatar.setAttribute('aria-label', notice.name + ' profil avatarı');
    const markup = window.karakterSvg?.(notice.name, 180, notice.avatar || {});
    if (markup) avatar.innerHTML = markup;
    else avatar.textContent = Array.from(notice.name.trim())[0]?.toLocaleUpperCase('tr-TR') || '★';
    get('h2').textContent = notice.winner ? 'Haftanın şampiyonu sensin!' : 'Haftanın şampiyonu ' + notice.name + '!';
    get('.dm-champion-caption').textContent = notice.preview ? 'Sana özel tek seferlik önizleme'
      : notice.winner ? '+500 altın lig ödülü' : 'Şampiyonlar Ligi’ni 1. bitirdi ve Premium Pro kazandı.';
    const action = get('.dm-champion-action');
    action.textContent = notice.preview ? 'Tamam' : notice.winner ? 'Premium Pro’yu keşfet' : 'Lig sıralamasını gör';
    action.onclick = () => {
      dialog.close();
      if (notice.preview) return;
      if (notice.winner) window.aktivitelerTamEkranAc?.();
      else { window.meduAkisAc?.(); window.dmLeagueUI?.openWeekly(); }
    };
    get('.dm-champion-close').onclick = () => dialog.close();
    const confetti = get('.dm-champion-confetti');
    for (let i = 0; i < 32; i++) {
      const piece = document.createElement('i');
      piece.style.setProperty('--x', (i % 2 ? 1 : -1) * (45 + i * 71 % 190) + 'px');
      piece.style.setProperty('--y', (i * 37 % 170 - 170) + 'px');
      piece.style.setProperty('--turn', (i * 103 % 600) + 'deg');
      piece.style.setProperty('--delay', (i % 8) * 27 + 'ms');
      confetti.append(piece);
    }
    dialog.dataset.winner = String(notice.winner);
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (modal === dialog) modal = null;
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    modal = dialog;
  }

  function refreshPlan() {
    void window.dmAndroidBilling?.refresh?.().catch(() => {});
  }

  function refreshWinnerUntil(monday) {
    // Istanbul stays at UTC+03:00, so Tuesday 08:00 is Monday 05:00 UTC plus 24 hours.
    rewardExpiry = Date.parse(monday + 'T05:00:00Z') + 86400000;
    refreshPlan();
    clearTimeout(expiryTimer);
    expiryTimer = setTimeout(expireWinner, Math.max(0, rewardExpiry - Date.now()));
  }

  function expireWinner() {
    if (!rewardExpiry || Date.now() < rewardExpiry || document.hidden) return;
    rewardExpiry = 0;
    refreshPlan();
  }

  function eligibleSlot() {
    const p = Object.fromEntries(zone.formatToParts(new Date()).map(v => [v.type, v.value]));
    const hour = Number(p.hour);
    if (p.weekday === 'Mon' && hour >= 8 || p.weekday === 'Tue' && hour < 8)
      return new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day) - (p.weekday === 'Tue' ? 1 : 0))).toISOString().slice(0, 10);
    return '';
  }

  async function check() {
    const user = name(), session = user ? token() : '';
    if (session !== owner) {
      modal?.close();
      clearTimeout(expiryTimer);
      rewardExpiry = 0;
      owner = session;
      lastSlot = '';
      nextRead = 0;
      pending = null;
    }
    if (!session || window.dmGuestMode || window.dmTeacherPortalMode || inFlight || modal || document.hidden) return;
    expireWinner();
    const previewCandidate = user.trim().toLocaleLowerCase('tr-TR') === 'ölümsüz';
    const slot = eligibleSlot();
    if (!slot && pending && !pending.preview) pending = null;
    if (!previewCandidate && !slot) return;
    if (Date.now() < nextRead || !pending && lastSlot === (slot || 'preview')) return;
    if (busy() || !window.dmPapiSplash?.characterMarkup || typeof window.karakterSvg !== 'function') return;
    inFlight = true;
    try {
      if (!pending) {
        const found = await request(session);
        if (session !== token() || owner !== session) return;
        if (!found) { nextRead = Date.now() + (slot ? 120000 : 600000); return; }
        if (found.seen) {
          lastSlot = slot;
          if (found.winner) refreshWinnerUntil(slot);
          return;
        }
        pending = found;
      }
      if (busy()) return;
      if (!pending.claimed) {
        const claimed = await request(session, pending.key);
        if (session !== token() || owner !== session) return;
        if (!claimed) { pending = null; nextRead = Date.now() + 120000; return; }
        pending = { ...claimed, claimed: true };
      }
      if (busy()) return;
      if (!pending.preview && !eligibleSlot()) { pending = null; return; }
      render(pending);
      if (!pending.preview) {
        lastSlot = slot;
        if (pending.winner) refreshWinnerUntil(slot);
      } else if (!slot) lastSlot = 'preview';
      pending = null;
    } catch {
      nextRead = Date.now() + 30000;
    } finally {
      inFlight = false;
    }
  }

  document.addEventListener('dm:login', check);
  document.addEventListener('dm:state', check);
  document.addEventListener('dm:boot-ready', check);
  document.addEventListener('visibilitychange', check);
  setInterval(check, 1000);
})();
