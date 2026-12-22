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
    || window.dmPapiNotices?.quietAnnouncements?.() || window.dmPapiNotices?.blocked() || window.dmNoticeSurface?.busy()
    || document.body.matches('.dm-game-viewport,.fg-game-locked,.dm-play-session')
    || [...document.querySelectorAll('#dmBootSplash,#splashEkrani,#oturumYuklemeOverlay,dialog[open],#genelSonucOverlay.acik')].some(visible);
  const through = 'Pazartesi 00.01 → Salı 00.01';
  let owner = '', pending = null, inFlight = false, nextRead = 0, modal = null, lastSlot = '';
  let expiryTimer = 0, rewardExpiry = 0;
  let rewardCheckedOwner = '', rewardNextRead = 0, rewardInFlight = false;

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
    const av = notice.avatar && typeof notice.avatar === 'object' ? notice.avatar : null;
    const hasAvatarProfile = !!(av && (av.profilKrk || (av.karakter && (av.karakter.papi || av.karakter.cins && av.karakter.s))));
    const markup = (hasAvatarProfile ? window.karakterSvg?.(notice.name, 180, av) : '')
      || window.karakterSvg?.(notice.name, 180)
      || '';
    avatar.innerHTML = markup || (window.dmStarterAvatar?.(notice.name,180)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
    window.dmMemberAvatar?.bind(avatar, notice.name, 'premium_pro');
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
    dialog.dataset.winner = String(notice.winner);
    dialog.addEventListener('close', () => {
      window.dmLeagueCelebration?.stop(dialog);
      dialog.remove();
      if (modal === dialog) modal = null;
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    modal = dialog;
    window.dmLeagueCelebration?.start(dialog, get('.dm-champion-papi'), get('.dm-champion-stage'));
  }

  function refreshPlan() {
    void window.dmAndroidBilling?.refresh?.().catch(() => {});
  }

  function refreshWinnerUntil(monday) {
    // Istanbul UTC+03:00: Pazartesi 00:01 -> Salı 00:01 (Pazar 21:01 UTC + 24 saat).
    const monUtc = Date.parse(monday + 'T00:00:00Z');
    rewardExpiry = monUtc - 3 * 3600000 + 60000 + 86400000;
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
    const nowIst = Date.now() + 3 * 3600000;
    const d = new Date(nowIst);
    const dow = (d.getUTCDay() + 6) % 7; // Pazartesi=0, Salı=1
    const mins = d.getUTCHours() * 60 + d.getUTCMinutes();
    if ((dow === 0 && mins >= 1) || (dow === 1 && mins < 1)) {
      const monDay = d.getUTCDate() - dow;
      return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), monDay)).toISOString().slice(0, 10);
    }
    return '';
  }

  async function requestReward(session, key) {
    const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/dm_champion_reward_notice', {
      method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_t: session, p_claim_key: key || null }),
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Reward notice unavailable');
    return response.json();
  }

  function escHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderRoyalReward(notice) {
    const isTeam = notice.kind === 'team';
    const remainingMs = Math.max(0, Number(notice.remainingMs) || 86400000);
    const deadline = Date.now() + remainingMs;
    const dialog = document.createElement('dialog');
    dialog.className = 'dm-royal-reward-modal';
    dialog.setAttribute('aria-labelledby', 'dm-royal-reward-title');
    const pad = n => String(Math.max(0, Math.floor(n))).padStart(2, '0');
    const split = ms => {
      const s = Math.max(0, Math.floor(ms / 1000));
      return { h: pad(Math.floor(s / 3600)), m: pad(Math.floor((s % 3600) / 60)), s: pad(s % 60) };
    };
    const init = split(remainingMs);
    dialog.innerHTML = `<section class="dm-royal-reward-card">
      <button type="button" class="dm-royal-reward-close" aria-label="Duyuruyu kapat" autofocus>×</button>
      <div class="dm-royal-reward-pill">✨ ${isTeam ? 'Takım Şampiyonu' : 'Şampiyonlar Ligi Şampiyonu'} ✨</div>
      <span class="dm-royal-reward-crown" aria-hidden="true">👑</span>
      <h2 id="dm-royal-reward-title">${isTeam ? 'Tebrikler!<br>Takım Şampiyonu Oldunuz!' : 'Tebrikler!<br>Şampiyonlar Ligi Şampiyonu Oldun!'}</h2>
      <p class="dm-royal-reward-desc">${isTeam
        ? `<b>${escHtml(notice.teamName || 'Takımın')}</b> zirvede bitirdi! <b>Premium Pro</b> hediyenizin tadını çıkartın!`
        : 'Mevcut ödüllerine ek olarak <b>Premium Pro</b> hediyenin tadını çıkart!'}</p>
      <div class="dm-royal-reward-timer-box">
        <div class="dm-royal-reward-timer-label">Premium Pro Kalan Süre</div>
        <div class="dm-royal-reward-digits">
          <div class="dm-royal-reward-unit"><strong data-rh>${init.h}</strong><small>SAAT</small></div>
          <span class="dm-royal-reward-colon">:</span>
          <div class="dm-royal-reward-unit"><strong data-rm>${init.m}</strong><small>DAKİKA</small></div>
          <span class="dm-royal-reward-colon">:</span>
          <div class="dm-royal-reward-unit is-sec"><strong data-rs>${init.s}</strong><small>SANİYE</small></div>
        </div>
      </div>
      <button type="button" class="dm-royal-reward-cta">🚀 Premium Pro’nun Tadını Çıkart!</button>
    </section>`;
    const ticker = setInterval(() => {
      if (!dialog.isConnected) { clearInterval(ticker); return; }
      const t = split(deadline - Date.now());
      const rh = dialog.querySelector('[data-rh]'), rm = dialog.querySelector('[data-rm]'), rs = dialog.querySelector('[data-rs]');
      if (rh) rh.textContent = t.h;
      if (rm) rm.textContent = t.m;
      if (rs) rs.textContent = t.s;
    }, 1000);
    const closeNow = () => dialog.close();
    dialog.querySelector('.dm-royal-reward-close').onclick = closeNow;
    dialog.querySelector('.dm-royal-reward-cta').onclick = () => {
      dialog.close();
      window.aktivitelerTamEkranAc?.();
    };
    dialog.addEventListener('close', () => {
      clearInterval(ticker);
      dialog.remove();
      if (modal === dialog) modal = null;
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    modal = dialog;
    rewardExpiry = Math.max(rewardExpiry, deadline);
    refreshPlan();
    clearTimeout(expiryTimer);
    expiryTimer = setTimeout(expireWinner, Math.max(0, rewardExpiry - Date.now()));
  }

  async function checkRoyalReward(session) {
    if (!session || window.dmGuestMode || window.dmTeacherPortalMode || rewardInFlight || modal || document.hidden || busy()) return;
    if (rewardCheckedOwner === session && Date.now() < rewardNextRead) return;
    rewardInFlight = true;
    try {
      const found = await requestReward(session);
      if (session !== token() || owner !== session) return;
      if (!found || !found.key) {
        rewardCheckedOwner = session;
        rewardNextRead = Date.now() + 300000;
        return;
      }
      if (busy() || modal) return;
      const claimed = await requestReward(session, found.key);
      if (session !== token() || owner !== session) return;
      if (claimed && claimed.key && !modal) {
        window.dmScreens.offer('reward','royal',()=>{
          renderRoyalReward(claimed);return modal;
        },null,()=>session===token()&&!modal);
      }
      rewardCheckedOwner = session;
      rewardNextRead = Date.now() + 60000;
    } catch {
      rewardNextRead = Date.now() + 60000;
    } finally {
      rewardInFlight = false;
    }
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
    void checkRoyalReward(session);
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
      const notice=pending;
      window.dmScreens.offer('champion','league',()=>{
        render(notice);return modal;
      },null,()=>session===token()&&!modal&&(notice.preview||slot===eligibleSlot()));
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
