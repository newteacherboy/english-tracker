/* Canlı Düello + Papi'ye Karşı — 10 soruluk savaş paneli. [17 Kas 2026, 18 Kas 2026'da 6'dan 10 soruya]
   Sunucu yükü düşük tutulur:
   - Davet, Supabase Realtime "broadcast" kanalından gider (veritabanına yazmaz).
   - Veritabanına yalnız: arama/kabul, en fazla 5 bekleme kontrolü, sonuç kaydı.
   - Maç sırasında rakibin cevapları yine broadcast ile gelir. */
(() => {
'use strict';
if (window.dmLiveDuel) return;
const API = 'https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/';
const DUEL_DATA_API = API.replace('/rest/v1/rpc/', '/functions/v1/diji-api');
const PUSH_URL = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/push';
const KEY = 'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF';
const LOBBY = 'dm-duel-lobby';
const SEARCH_MS = 10000;
const OFFER_MS = 30000;
const RACE_TARGET = 8;
const ARCADE_GAMES = {snow: 'Papi Kartopu Düellosu', fish: 'Papi Balık Düellosu', gallop: 'Papi Dörtnala Düellosu', kafa: 'Papi Kafa Kupası Düellosu'};
const base = new URL('.', document.currentScript?.src || location.href).href;
const PAPI = base + 'friends-assets/papi-fencer.webp';
const RED_CAR = base + 'games-assets/arena-v1/red-car.webp';
const BLUE_CAR = base + 'games-assets/arena-v1/blue-car.webp';
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const token = () => { try { return localStorage.getItem('ing_token') || ''; } catch { return ''; } };
const who = () => String(typeof aktifOgrenciAdi === 'undefined' ? '' : aktifOgrenciAdi || '');
const norm = x => String(x || '').trim().toLocaleLowerCase('tr-TR');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const toast = m => (window.yoToast || window.maToast || (x => console.info(x)))(m);
const ICON = {
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.8 6.4 4.6 10.9 12 12-7.4 1.1-11.2 5.6-12 12-.8-6.4-4.6-10.9-12-12C7.4 10.9 11.2 6.4 12 0z" fill="currentColor"/></svg>'
};
const TYPE_LABEL = {meaning:'ANLAMI NE?', reverse:'İNGİLİZCESİ NE?', blank:'BOŞLUĞU DOLDUR', tf:'DOĞRU MU, YANLIŞ MI?', pair:'DOĞRU EŞİ BUL', final:'FİNAL · 2 KAT HASAR'};
const STUDENT_SESSION_REQUIRED = 'Öğrenci oturumu gerekli.';
let pendingSessionCheck;

async function studentSessionIssue(owner, fallback = STUDENT_SESSION_REQUIRED) {
  if (!owner || owner !== token()) return {message:'Öğrenci hesabınla giriş yapıp tekrar dene.'};
  if (window.dmTeacherPortalMode) return {message:'Bu özellik için kişisel öğrenci hesabına geç.'};
  if (norm(who()) === 'dijimedu_demo') return {message:'Canlı düello ve Takımım için kendi öğrenci hesabınla giriş yap.'};
  if (pendingSessionCheck?.owner !== owner) {
    const check = {owner};
    pendingSessionCheck = check;
    check.result = (async () => {
      const endpoint = DUEL_DATA_API;
      const read = islem => fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
        body:JSON.stringify({islem,t:owner}),signal:AbortSignal.timeout(5000)
      });
      try {
        const session = await read('oturumBilgisi');
        if (session.status === 401) return {message:'Oturumun sona ermiş. Hesabına yeniden giriş yap.'};
        if (!session.ok) return null;
        const current = await session.json();
        if (current.rol !== 'ogrenci') return {message:'Bu özellik için kişisel öğrenci hesabına geç.'};
        if (norm(current.ogrenci) === 'dijimedu_demo') return {message:'Canlı düello ve Takımım için kendi öğrenci hesabınla giriş yap.'};
        if (owner !== token()) return null;
        const profile = await read('kisiselBilgilerim');
        if (!profile.ok) return null;
        const info = await profile.json();
        if (!info.ok) return null;
        const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(info.email || '').trim());
        const phone = /^(05[0-9]{9}|905[0-9]{9})$/.test(String(info.telefon || '').replace(/[^0-9]/g,''));
        if (!email) return {
          field:'email',
          message:'Bu hesabın e-posta bilgisi eksik veya geçersiz. Profil → Kişisel Bilgiler bölümünden e-postanı ve öğrenme bilgilerini tamamlayıp kaydet.'
        };
        if (!phone && info.learnerProfile?.version !== 1) return {
          field:'profile',
          message:'Profil → Kişisel Bilgiler bölümünden iletişim ve öğrenme bilgilerini tamamlayıp kaydet.'
        };
      } catch {}
      return null;
    })().finally(() => { if (pendingSessionCheck === check) pendingSessionCheck = null; });
  }
  const issue = await pendingSessionCheck.result;
  return owner === token() ? issue || {message:fallback} : {message:'Öğrenci oturumu değişti.'};
}

async function explainStudentSession(owner, fallback) {
  return (await studentSessionIssue(owner, fallback)).message;
}

function isSessionError(result) {
  return result?.ok === false && result.message === STUDENT_SESSION_REQUIRED;
}

async function rpc(op, args = {}, expected = token(), timeoutMs=15000) {
  if (!expected) throw Error('Düello için öğrenci hesabına giriş yapmalısın.');
  const sentAt=Date.now();
  const r = await fetch(API + op, {method:'POST', headers:{'Content-Type':'application/json', apikey:KEY}, body:JSON.stringify({p_token:expected, ...args}), signal:AbortSignal.timeout(timeoutMs)});
  let d = null; try { d = await r.json(); } catch {}
  if (!r.ok) throw Error('Düello sunucusuna bağlanılamadı. Tekrar dene.');
  if (token() !== expected) throw Error('Öğrenci oturumu değişti.');
  // Estimate the server clock at the midpoint of this request for a shared VS start.
  const receivedAt=Date.now();
  for(const match of [d,d?.match])if(match?.startAt&&match?.serverNow){const delay=Date.parse(match.startAt)-Date.parse(match.serverNow);if(Number.isFinite(delay))match.clientStartAt=(sentAt+receivedAt)/2+delay;}
  const noSapanSessionMessage = op === 'dm_sapan_duel' && ['search','invite','accept'].includes(args.p_op) && d?.ok === false && !d.message;
  if ((op !== 'dm_duel_status' && isSessionError(d)) || noSapanSessionMessage) {
    const issue = await studentSessionIssue(expected,d.message || 'Düello şu anda başlatılamadı.');
    d.message = issue.message;
    if (issue.field) d.profileField = issue.field;
  }
  return d || {};
}

function keepaliveRpc(op, args = {}, expected = token()) {
  if (!expected) return;
  try {
    void fetch(API + op, {
      method: 'POST',
      keepalive: true,
      headers: {'Content-Type': 'application/json', apikey: KEY},
      body: JSON.stringify({p_token: expected, ...args})
    }).catch(() => {});
  } catch {}
}

function watchDuelPresence(duel, owner, {onFinished, onAway, poll = true} = {}) {
  if (!duel?.id || duel.vsPapi || !owner) return {stop() {}, away() {}};
  let stopped = false, busy = false, lastAway = false, tick = null;
  const sendAway = () => {
    if (stopped) return;
    keepaliveRpc('dm_duel_presence', {p_duel: duel.id, p_away: true}, owner);
  };
  const ping = async () => {
    if (stopped || busy || document.hidden || token() !== owner) return;
    busy = true;
    try {
      const r = await rpc('dm_duel_presence', {p_duel: duel.id, p_away: false}, owner, 4500);
      if (stopped || token() !== owner) return;
      if (r?.ok && r.status === 'finished') {
        stop();
        onFinished?.(r);
        return;
      }
      const away = !!r?.opponentAway;
      if (away !== lastAway) {
        lastAway = away;
        onAway?.(away);
      }
    } catch {} finally {
      busy = false;
    }
  };
  const onVis = () => {
    if (stopped) return;
    if (document.hidden) sendAway();
    else void ping();
  };
  const onUnload = () => sendAway();
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', onUnload);
  window.addEventListener('beforeunload', onUnload);
  if (poll) {
    tick = setInterval(() => { void ping(); }, 2000);
    void ping();
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    clearInterval(tick);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', onUnload);
    window.removeEventListener('beforeunload', onUnload);
  }
  return {stop, away: sendAway};
}

function requestError(result, fallback) {
  return Object.assign(new Error(result.message || fallback), {profileField:result.profileField});
}

function showProfileIssue(failure, owner) {
  return window.dmProfileNotice?.show(failure?.profileField,owner);
}

async function startRpc(kind, owner, target, mode) {
  const p_ticket=await window.dmTeam.ticket('duel');
  if(owner!==token())throw Error('Öğrenci oturumu değişti.');
  return rpc('dm_team_duel_start',{p_kind:kind,p_ticket,p_target:target||null,p_mode:mode},owner);
}

function sendInvitePush(duelId, owner) {
  if (!duelId || !owner) return;
  fetch(PUSH_URL, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'x-diji-token': owner},
    body: JSON.stringify({action: 'duelInvite', duelId})
  }).catch(() => {});
}

/* ---------- Haklar (60 sn önbellek) ---------- */
let rights = null, rightsAt = 0, rightsOwner = '';
async function status(force = false) {
  if (!token()) return null;
  if (!force && rights && rightsOwner === token() && Date.now() - rightsAt < 60000) return rights.ok === false ? null : rights;
  const d = await rpc('dm_duel_status');
  rightsAt = Date.now(); rightsOwner = token();
  if (d.ok) { rights = d; document.dispatchEvent(new CustomEvent('dm:duel-rights', {detail:d})); return d; }
  rights = {ok:false, social:false, live:{remaining:0}, papi:{remaining:0}}; // öğretmen/misafir: tekrar sorma
  return null;
}

/* ---------- Ses ---------- */
const sfx = k => { try { window.genelSesEfektiCal?.(k); } catch {} };
let cueOwner='',duelCues=new Set();
function duelCue(kind,id){
 if(!id)return;const owner=token();if(owner!==cueOwner){cueOwner=owner;duelCues.clear();}
 const key=kind+':'+id;if(duelCues.has(key))return;
 if(duelCues.size>=100)duelCues.delete(duelCues.values().next().value);
 duelCues.add(key);window.dmAnswerAudio?.cue?.(kind);
}

/* ---------- Tam ekran katman ---------- */
let layer = null, layerClose = null;
function openLayer(cls, html, onClose) {
  closeLayer(true);
  const modal = /(?:^| )(?:ld-vs|ld-battle|ld-wait|ld-result)(?: |$)/.test(cls);
  const el = document.createElement(modal ? 'dialog' : 'section');
  el.className = 'ld-layer ' + cls;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = html;
  document.body.append(el);
  document.documentElement.classList.add('ld-open');
  layer = el; layerClose = onClose || null;
  if (modal) {
    el.addEventListener('cancel', event => { event.preventDefault(); requestClose(); });
    if (el.showModal) el.showModal();
    else el.setAttribute('open', '');
  }
  window.dmViewHistory?.track?.(el, {close: () => requestClose()});
  return el;
}
function requestClose() { if (layerClose) layerClose(); else closeLayer(); }
function closeLayer(silent) {
  const el = layer; if (!el) return;
  layer = null; layerClose = null;
  if (el.open) el.close?.();
  window.dmViewHistory?.leave?.(el);
  el.remove();
  if (!document.querySelector('.ld-layer')) document.documentElement.classList.remove('ld-open');
}

/* ---------- Hak bitti paneli ---------- */
function adAvailable() {
  const enabled = window.dmAndroidPlacements?.rewardEnabled?.() !== false;
  return typeof window.dmAndroidAds?.show === 'function' && enabled && !window.dmAndroidIsTeacher?.() && window.dmAndroidPlacements?.rewardAllowed?.('energy') !== false;
}
const HOLD_WAIT_S = 45, VERIFY_GRACE_S = 15; // Reklam izleyen rakip için en fazla bekleme (sunucudaki dm_duel_live_hold ile aynı)
function paywall(kind, message, retry, hold) {
  const owner = token();
  const kafa = kind === 'kafa';
  const live = kind === 'live' || kafa;
  // hold = {duel, host, leftMs}: davet kabul edildi ama hak yok; düello bu oyuncuya ayrıldı.
  let held = hold?.duel ? {duel: hold.duel, host: String(hold.host || 'Rakibin'), until: Date.now() + (Number(hold.leftMs) || 20000), started: false} : null;
  const invited=!!held; const active=()=>layer===el&&el.isConnected&&token()===owner;
  const el = openLayer('ld-sheet-layer', `
    <div class="ld-sheet" role="document">
      <span class="ld-grab" aria-hidden="true"></span>
      <img class="ld-sheet-papi" src="${PAPI}" alt="" width="120" height="130">
      <h2>Kılıcını kınına koyma!</h2>
      ${held ? `<span class="ld-hold-chip" data-chip>⏳ <b>${esc(held.host)}</b> seni bekliyor · <span data-hleft>${Math.ceil((held.until - Date.now()) / 1000)}</span> sn</span>` : ''}
      <p>${esc(message || (live ? 'Bugünkü ücretsiz Canlı Düello hakkını kullandın.' : "Bugünkü 2 ücretsiz Papi düellonu kullandın."))} ${held ? 'Reklamı izle, düello hemen başlasın:' : 'Yeni bir düello için:'}</p>
      <button type="button" class="ld-opt ld-opt-ad" data-ad${kafa?' hidden style="display:none"':''}><span class="ld-opt-ic">${ICON.play}</span><span><b>Reklam izle · +1 düello</b><small>${held ? 'Bitince ' + esc(held.host) + ' ile kapışırsın' : 'Kısa bir video, hemen başla'}</small></span></button>
      <button type="button" class="ld-opt ld-opt-pro" data-pro><span class="ld-opt-ic">${ICON.crown}</span><span><b>Premium Pro · sınırsız düello</b><small>Paketleri gör</small></span></button>
      <p class="ld-sheet-note" role="status">Yarın yeni ücretsiz hakkın gelir.</p>
      <button type="button" class="ld-text-btn" data-close>Kapat</button>
    </div>`, () => closeSheet());
  const sheet = el.querySelector('.ld-sheet');
  let holdTick = null, offerId = null, busy = false, recheck = false, joining = false;
  // Ayrılan düelloyu bırak: rakip beklemeyi bırakır (rastgelede Papi, davette seçim ekranı).
  function release(reason) {
    if (!held || held.started) return;
    const h = held; held = null; clearInterval(holdTick);
    rpc('dm_duel_live_hold', {p_duel: h.duel, p_op: 'release'}, owner).catch(() => {});
    lobbySend('hold', {id: h.duel, name: who(), end: true, reason: reason || 'cancel'});
  }
  function closeSheet() { if(joining){toast('Düello eşleşiyor, bir an bekle.');return false;}release('cancel');closeLayer();return true; }
  function paintHold() {
    if (!held) return;
    const left = Math.max(0, Math.ceil((held.until - Date.now()) / 1000));
    const visibleLeft=Math.max(0,Math.ceil(((held.adUntil||held.until)-Date.now())/1000));
    const n = el.querySelector('[data-hleft]'); if (n) n.textContent = visibleLeft||left;
    if(held.adUntil&&visibleLeft===0&&left>0)note.textContent='Reklam veya ödül doğrulaması bekleniyor…';
    if (left <= 0) holdExpired();
  }
  function holdExpired() {
    if (!held || held.started) return;
    held.expired=true; clearInterval(holdTick);
    el.querySelector('[data-chip]')?.remove();
    if(!busy&&!recheck) { held=null; ad.disabled=true; }
    note.textContent = 'Davetin süresi doldu. Varsa kazandığın düello hakkı korunur.';
  }
  el.addEventListener('click', e => { if (e.target === el) closeSheet(); });
  el.querySelector('[data-close]').onclick = closeSheet;
  el.querySelector('[data-pro]').onclick = () => {
    if(!closeSheet())return;
    if (window.DMSatis?.planlar) window.DMSatis.planlar(live ? 'canli-duello' : 'papi-duello', 'premium_pro');
    else if (window.dmAndroidBilling?.available) window.dmAndroidBilling.open(live ? 'canli-duello' : 'papi-duello');
    else toast('Paketleri uygulamanın Mağaza bölümünden görebilirsin.');
  };
  const ad = el.querySelector('[data-ad]'), note = el.querySelector('.ld-sheet-note');
  if(kafa){ad.disabled=true;note.textContent='Free günde 1 · Pro günde 3 · Premium Pro sınırsız';}
  else if (!adAvailable()) {
    ad.disabled = true; note.textContent = 'Ödüllü reklam şu an kullanılamıyor. Yarın yeni ücretsiz hakkın gelir.';
    if (held) { release('noad'); el.querySelector('[data-chip]')?.remove(); }
  }
  if (held) { holdTick = setInterval(paintHold, 250); paintHold(); }

  // No second confirmation or countdown after the reward: redeem + accept the reserved match atomically.
  ad.onclick = async () => {
    if (busy || !active()) return;
    busy=true; ad.disabled=true; note.textContent=recheck?'Düello hakkın doğrulanıyor…':'Reklam hazırlanıyor…';
    let showFailed=false;
    try {
      if (!recheck) {
        const offer=await rpc('dm_duel_ad',{p_kind:live?'live':'papi',p_op:'prepare'},owner);
        if(!offer.ok)throw requestError(offer,'Reklam hazırlanamadı.');
        offerId=offer.offerId;
        if(!active())return;
        if(held){
          const h=held;
          const w=await rpc('dm_duel_live_hold',{p_duel:h.duel,p_op:'watch'},owner);
          if(!active()||held!==h)return;
          if(!w?.ok){holdExpired();throw requestError(w || {},'Davetin süresi doldu.');}
          h.until=Date.now()+(Number(w.holdLeftMs)||(HOLD_WAIT_S+VERIFY_GRACE_S)*1000);
          h.adUntil=Date.now()+(Number(w.adLeftMs)||HOLD_WAIT_S*1000);
          void lobbySend('hold',{id:h.duel,name:who(),ad:true,leftMs:w.holdLeftMs,adLeftMs:w.adLeftMs});
        }
        let result;
        try{result=await window.dmAndroidAds.show('energy');}
        catch(e){showFailed=true;note.textContent='Reklam sonucu kontrol ediliyor…';}
        if(token()!==owner)return;
        if(result?.test||result?.completed===false){release('ad');throw Error(result?.test?'Test reklamları hak kazandırmaz.':'Reklam tamamlanmadı.');}
        if(!showFailed&&!result?.completed){release('ad');throw Error('Reklam tamamlanmadı.');}
        if(typeof result?.energy==='number'){window.genelEnerjiKalan=result.energy;window.headerEnerjiGoster?.(result.energy,window.genelEnerjiMax||25);}
        recheck=true;
      }
      // A native verification delay never grants a right locally. The server alone decides.
      let d=null;
      const until=Date.now()+15000;
      do {
        if(token()!==owner)return;
        const h=active()?held:null;
        joining=!!h;
        try{d=h?await rpc('dm_duel_ad_accept',{p_offer:offerId,p_duel:h.duel},owner).catch(()=>null)
          :await rpc('dm_duel_ad',{p_kind:live?'live':'papi',p_op:'redeem',p_offer:offerId},owner).catch(()=>null);}finally{joining=false;}
        if(d&&(d.claimed||!d.ok))break;
        if(Date.now()>=until)break;
        await sleep(2000);
      }while(Date.now()<until);
      if(!d?.ok&&d)throw requestError(d,'Reklam ödülü doğrulanamadı.');
      if(!d?.claimed){
        if(active()){note.textContent='Reklam ödülü henüz doğrulanmadı. Birazdan kontrol edebilirsin.';ad.querySelector('b').textContent='Düello hakkımı kontrol et';}
        return;
      }
      rights=null;
      const match=d.match;
      if(!active())return;
      clearInterval(holdTick);
      if(match?.ok&&match.status==='matched'){
        held=null;void lobbySend('matched',{id:match.id});return startMatch(match);
      }
      held=null;closeLayer();
      if(invited){toast('Davet artık açık değil. Kazandığın düello hakkı korundu.');return;}
      retry?.();
    }catch(e){
      if(active() && showProfileIssue(e,owner)){closeSheet();return;}
      if(held&&!recheck){release('ad');el.querySelector('[data-chip]')?.remove();}
      if(active())note.textContent=e.message||'Reklam açılamadı. Tekrar deneyebilirsin.';
    }finally{busy=false;if(ad.isConnected)ad.disabled=invited&&!held&&!recheck;}
  };
}

/* ---------- Lobi (davetler) ---------- */
let lobby = null, lobbyOwner = '', lobbyReady = false, inDuel = false, banner = null, holdListener = null, waitSignal = null;
function busyScreen() {
  // Main tabs and learning overlays must not swallow invitations.
  return inDuel || document.hidden || !!layer || !!window.dmWordRace?.busy?.() || !!window.dmSapanDuel?.busy();
}
let rollAt = 0;
function answerRoll(p) {
  const roll = String(p?.roll || '');
  if (!/^[0-9a-f-]{36}$/i.test(roll) || document.hidden) return;
  const now = Date.now();
  if (now - rollAt < 20000) return; // sahte/yoğun yayınlara karşı en fazla 20 sn'de bir cevap
  rollAt = now;
  const owner = token();
  if (!owner) return;
  const tab = document.querySelector('#bottomNavMobile .bn-item.active, #bottomNavMobile .bn-item[aria-current="page"]')?.getAttribute('aria-label') || '';
  // Cevaplar aynı anda yığılmasın diye 0–2 sn arası dağıtılır.
  setTimeout(() => rpc('dm_online_here', {p_roll: roll, p_screen: inDuel ? 'Düello' : tab, p_duel: !!inDuel}, owner).catch(() => {}), Math.random() * 2000);
}

function ensureLobby() {
  const sb = window.supabaseClient;
  const owner = token();
  if (!sb?.channel || !owner || document.hidden) return;
  if (lobby && lobbyOwner === owner) return;
  dropLobby();
  lobbyOwner = owner;
  lobby = sb.channel(LOBBY, {config: {broadcast: {self: false, ack: true}}});
  const channel = lobby;
  lobby.on('broadcast', {event: 'seek'}, ({payload}) => onSeek(payload))
       .on('broadcast', {event: 'taken'}, ({payload}) => { if (banner && banner.id === payload?.id) hideBanner(); })
       // [18 Kas 2026] Kabul eden oyuncu reklam izliyor / vazgeçti — yalnız o düellonun sahibi dinler.
       .on('broadcast', {event: 'hold'}, ({payload}) => { try { holdListener?.(payload); if(waitSignal?.id===payload?.id)waitSignal.pulse(payload); } catch {} })
       .on('broadcast', {event: 'matched'}, ({payload}) => { if(waitSignal?.id===payload?.id)waitSignal.pulse({matched:true}); })
       .on('broadcast', {event: 'result-ready'}, ({payload}) => {
         const pending = pendingResults.get(payload?.id);
         if (pending && !pending.result && Date.now() - pending.lastHint >= 1000) {
           pending.lastHint = Date.now();
           pending.nextCheck = 0;
           void checkPendingResults();
         }
       })
       // [18 Kas 2026] Yönetici "Çevrimiçi" yoklaması: önde açıksa bir kez cevap ver (yoklama sunucuda doğrulanır).
       .on('broadcast', {event: 'who'}, ({payload}) => answerRoll(payload))
       .on('broadcast', {event: 'race-seek'}, () => {
         if (Date.now()-raceHintAt<1200) return;
         raceHintAt = Date.now();
         inboxAfter = 0;
         void checkInbox();
       })
       .on('broadcast', {event: 'race-matched'}, ({payload}) => window.dmWordRace?.receive('race-matched',payload))
       .on('broadcast', {event: 'race-progress'}, ({payload}) => window.dmWordRace?.receive('race-progress',payload))
       .on('broadcast', {event: 'sapan-hint'}, ({payload}) => window.dmSapanDuel?.receive(payload))
       .subscribe(s => {
         if (lobby !== channel) return;
         lobbyReady = s === 'SUBSCRIBED';
         if (['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(s)) {
           setTimeout(() => { if (lobby === channel && !lobbyReady) { dropLobby(); ensureLobby(); } }, 8000);
         }
       });
}
function dropLobby() {
  if (lobby) { try { window.supabaseClient?.removeChannel(lobby); } catch {} }
  lobby = null; lobbyReady = false; lobbyOwner = '';
}
async function lobbySend(event, payload) {
  const owner = token(), until = Date.now() + 5000;
  do {
    if (!owner || token() !== owner || document.hidden) return false;
    ensureLobby();
    if (lobbyReady && lobby) {
      try { if (await lobby.send({type:'broadcast', event, payload}) === 'ok') return true; } catch {}
    }
    await sleep(350);
  } while (Date.now() < until);
  return false;
}
let inboxBusy = false, inboxAfter = 0, raceHintAt = 0;
const seenOffers = new Map();
async function checkInbox() {
  const owner = token();
  if (!owner || busyScreen() || inviteBlocked() || banner || inboxBusy || Date.now() < inboxAfter) return;
  inboxBusy = true;
  // Realtime lobby pushes live invites via onSeek(); poll every 6s when connected, 4s as fallback so online users never miss a 10s invite.
  inboxAfter = Date.now() + (lobbyReady ? 15000 : 4000);
  try {
    const r = await rpc('dm_duel_inbox', {}, owner);
    if (r?.ok && r.raceOffer && token() === owner && !busyScreen() && !banner &&
        window.dmWordRace?.showOffer(r.raceOffer)) return;
    if (r?.ok && r.offer && token() === owner && !busyScreen() && !banner) {
      const p = r.offer;
      if (!seenOffers.has(p.id) && p.leftMs > 500) showBanner({...p, at:Date.now(), deadline:Date.now()+p.leftMs});
    }
  } catch { inboxAfter = Date.now()+15000; }
  finally { inboxBusy = false; }
}
async function onSeek(p) {
  if (!p?.id || !p?.name || norm(p.name) === norm(who()) || busyScreen() || banner) return;
  // [18 Kas 2026] Profil kartından gelen davet yalnız seçilen oyuncuda görünür.
  if (p.to && norm(p.to) !== norm(who())) return;
  if (seenOffers.has(p.id)) return;
  inboxAfter = 0;
  await checkInbox();
}
function inviteBlocked() {
  return document.hidden || !!document.querySelector('.dm-profile-notice-dialog[open],.kb-perde') || !!window.dmPapiTour?.active?.() || window.dmPapiNotices?.inActivity?.() ||
    document.body.matches('.dm-play-session,.dm-solo-fullstage,.dm-game-viewport,.fg-game-locked') ||
    !!window.dmAndroidFullscreenBusy;
}
function makeInvite({title, message, until, accept, decline, cue='duelInvite'}) {
  const el = document.createElement('aside');
  el.className = 'ld-invite dm-compact-invite dm-top-game-invite';
  el.classList.toggle('dm-invite-ios', window.dmIosUygulama === true || window.Capacitor?.getPlatform?.() === 'ios');
  el.setAttribute('role','region');
  el.setAttribute('aria-label',title);
  el.innerHTML = '<div class="dm-top-invite-heading"><strong></strong><span></span></div><p role="status"></p><div class="ld-invite-actions"><button type="button" class="ld-invite-yes">Kabul Et</button><button type="button" class="ld-invite-no">Reddet</button></div>';
  el.querySelector('strong').textContent=title;
  el.querySelector('p').textContent=message;
  const clock=el.querySelector('.dm-top-invite-heading span');
  const update=()=>{clock.textContent=Math.max(0,Math.ceil((until-Date.now())/1000))+' sn';};
  el.querySelector('.ld-invite-yes').onclick=accept;
  el.querySelector('.ld-invite-no').onclick=decline;
  update();
  document.body.append(el);
  requestAnimationFrame(()=>{
    if(!el.isConnected||inviteBlocked())return;
    el.classList.add('ld-in');
    window.dmAnswerAudio?.cue?.(cue);
  });
  return {el,clock,update};
}
function showBanner(p) {
  const now = Date.now();
  const until = Math.min(now + OFFER_MS, p.deadline || ((Number(p.at) || now) + OFFER_MS));
  if (until <= now || seenOffers.has(p.id) || inviteBlocked() || document.querySelector('.dm-top-game-invite')) return;
  for (const [id, expiry] of seenOffers) if (expiry < now) seenOffers.delete(id);
  seenOffers.set(p.id, now+60000);
  const isRace = p.mode === 'race';
  const arcadeName = ARCADE_GAMES[p.mode];
  const {el,update} = makeInvite({
    title: arcadeName ? arcadeName + ' daveti' : isRace ? '🏁 Cümle Yarışı daveti' : 'Canlı Düello daveti',
    message: isRace ? p.name + ' seni Cümle Yarışı düellosuna çağırıyor.' : p.name + ' seni düelloya çağırıyor.',
    until,
    decline: hideBanner
  });
  el.classList.add('dm-duel-invite');
  if (isRace) el.classList.add('ld-invite-race');
  const tick = setInterval(() => {
    if (until <= Date.now() || busyScreen() || inviteBlocked()) { hideBanner(); return; }
    update();
  }, 250);
  banner = {id: p.id, el, tick};
  el.querySelector('.ld-invite-no').onclick = hideBanner;
  el.querySelector('.ld-invite-yes').onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true;
    const owner = token();
    try {
      const accept = () => rpc('dm_duel_live_accept', {p_duel: p.id}, owner, 5000);
      // The server returns the same match if the guest retries after a lost reply.
      const d = await accept().catch(error => {
        if (token() !== owner) throw error;
        return accept();
      });
      if (token() !== owner) return;
      hideBanner();
      // Hakkı yoksa düello ona ayrılır: reklam izlerken rakip bekler, bitince "Şimdi Başla".
      if (d.paywall) { if(d.hold)duelCue('duelAccept',d.duel||p.id);if(d.hold)void lobbySend('hold',{id:d.duel||p.id,name:who(),ad:false,leftMs:d.holdLeftMs});return paywall(d.mode==='kafa'?'kafa':'live', d.message, null, d.hold ? {duel: d.duel || p.id, host: d.host || p.name, leftMs: d.holdLeftMs} : null); }
      if (!d.ok) {
        if (!showProfileIssue(d,owner)) toast(d.message || 'Bu düelloyu başkası kaptı.');
        return;
      }
      rights = null;
      void lobbySend('matched',{id:d.id});startMatch(d);
    } catch (err) {
      if (token() !== owner) return;
      if (el.isConnected && Date.now() < until) btn.disabled = false;
      else hideBanner();
      toast(err.message);
    }
  };
}
function hideBanner() {
  if (!banner) return;
  clearInterval(banner.tick);
  const el = banner.el; banner = null;
  el.remove();
}

/* ---------- Rakip reklam izliyor: davet edenin ekranı [18 Kas 2026] ---------- */
// Kabul eden oyuncunun hakkı yoksa düello ona ayrılır; reklam süresince (en fazla 45 sn) burada beklenir.
function hostHoldView(el, count, getClock, setClock) {
  const view = window.dmMatchScoreboard.forClock(count);
  let phase, warned = false, endedName = '', endedReason = '';
  function show(h) {
    if (!el.isConnected) return;
    const name = String(h.name || 'Rakibin');
    clearInterval(getClock());
    if (h.end) {
      el.classList.remove('ld-holding');
      endedName = name;
      endedReason = h.reason || '';
      view.phase('Davet sona erdi', name + (h.reason === 'ad' ? ' reklamı tamamlamadı' : ' düellodan vazgeçti'), 'Eşleştirme sonucu bekleniyor.');
      if (!h.silent) toast(el.querySelector('[data-title]').textContent);
      return;
    }
    el.classList.add('ld-holding');
    view.opponent(name, 'Davetli');
    view.loadRival(rpc,'duel',h.id,name);
    if (!warned) { warned = true; duelCue('duelAccept',h.id); }
    const until = Date.now() + Math.max(0, Number(h.leftMs) || 0);
    const adUntil = h.ad && h.adLeftMs != null ? Date.now()+Math.max(0,Number(h.adLeftMs)||0) : until;
    const paint = () => {
      if (!el.isConnected) { clearInterval(getClock()); return; }
      const adLeft = Math.max(0, Math.ceil((adUntil-Date.now())/1000));
      const left = Math.max(0, Math.ceil((until-Date.now())/1000));
      const next = h.ad ? (adLeft ? 'ad' : 'verify') : 'accepted';
      if (phase!==next) {
        if (next==='ad') view.phase('Reklam izleniyor', name+' reklam izliyor…', 'Reklam tamamlanınca düello otomatik başlayacak.');
        else if (next==='verify') view.phase('Doğrulama', 'Reklam sonucu bekleniyor…', 'Hak doğrulanınca düello başlayacak.');
        else view.phase('Davet kabul edildi', name+' kabul etti!', 'Rakibin hazırlanıyor.');
      }
      view.progress(next==='ad' ? adLeft : left, next==='ad' ? HOLD_WAIT_S : next==='verify' ? VERIFY_GRACE_S : 20, phase===next);
      phase=next;
    };
    paint();
    setClock(setInterval(paint,250));
  }
  return {show, ended: () => ({name: endedName, reason: endedReason})};
}
// Sunucuyu planlı aralıklarla sorar; rakip reklam izliyorsa 4 sn'de bir (en fazla ~45 sn) sormaya devam eder.
async function waitMatch(id, owner, schedule, isStop, onHold) {
  const t0=Date.now(),hardEnd=t0+schedule[schedule.length-1]+20000+(HOLD_WAIT_S+VERIFY_GRACE_S)*1000+12000;
  let i=0,holding=false,pending=false,wake=null,lastPoll=0;
  const signal={id,pulse(h){if(h&&!h.end&&!h.matched)holding=true;pending=true;wake?.();}};
  waitSignal=signal;
  function pause(ms){return new Promise(resolve=>{let t;const done=()=>{clearTimeout(t);wake=null;resolve();};wake=done;t=setTimeout(done,Math.max(0,ms));if(pending)done();});}
  try{
    while(Date.now()<hardEnd){
      let wait;
      if(pending)wait=0;
      else if(holding)wait=4000;
      else if(i<schedule.length)wait=schedule[i++]-(Date.now()-t0);
      else return null;
      if(wait>0)await pause(wait);
      if(isStop()||token()!==owner)return null;
      if(Date.now()-lastPoll<500)await sleep(500-(Date.now()-lastPoll));
      pending=false;lastPoll=Date.now();
      // Realtime is a wake-up hint only. The authenticated server response is authoritative.
      const p=await rpc('dm_duel_live_poll',{p_duel:id},owner,4500).catch(()=>null);
      if(isStop()||token()!==owner)return null;
      if(!p?.ok)continue;
      if(p.status==='matched')return p;
      if(p.expired||p.status==='cancelled'){if(holding)onHold({end:true,silent:true,name:p.heldBy||'Rakibin',reason:'ad'});return p;}
      if(p.hold){holding=true;onHold(p.hold);continue;}
      if(holding){holding=false;onHold({end:true,silent:true});}
    }
    return null;
  }finally{if(waitSignal===signal)waitSignal=null;}
}

/* ---------- Canlı Düello: rakip arama ---------- */
let searching = null;
async function startLive(options) {
  if (inDuel || window.dmSapanDuel?.busy()) return;
  if (!token()) return toast('Düello için öğrenci hesabına giriş yapmalısın.');
  const mode = (options?.mode === 'race' || Object.hasOwn(ARCADE_GAMES,options?.mode)) ? options.mode : 'classic';
  const isRace = mode === 'race';
  inDuel = true;
  const owner = token();
  const board = window.dmMatchScoreboard;
  const el = openLayer('ld-search dm-match-wait', board.markup(isRace ? 'sentence-race' : 'duel',SEARCH_MS/1000,'',isRace ? 'Ralli Yap · Rakip aranıyor' : 'Rakip aranıyor',isRace ? '10 saniyede rakip bulunamazsa Papi ile Ralli başlayacak.' : '10 saniyede rakip bulunamazsa Papi ile düello başlayacak.'), () => cancel());
  const view = board.bind(el,who(),'',cancel);
  const count = view.clock;
  let stop = false, duel = null, t0 = Date.now(), clock = null;
  const hv = hostHoldView(el, count, () => clock, c => { clock = c; });
  let holdTaken = false;
  const onHold = h => { if (stop) return; if (!h.end && !holdTaken && duel?.id) { holdTaken = true; lobbySend('taken', {id: duel.id}); } hv.show({...h,id:h.id||duel?.id}); };
  async function cancel() {
    if (stop) return; stop = true; clearInterval(clock); holdListener = null;
    if (duel?.id) {
      try {
        const d = await rpc('dm_duel_live_cancel', {p_duel: duel.id}, owner);
        lobbySend('taken', {id: duel.id});
        if (d.cancelled === false && d.status === 'matched') { searching = null; return startMatch(d); }
      } catch {}
    }
    searching = null; inDuel = false; rights = null; closeLayer();
  }
  searching = {cancel};
  try {
    const d = options?.team ? await startRpc('live',owner,null,mode) : await rpc('dm_duel_live_search', {p_mode: mode}, owner);
    if (stop) return;
    if (d.paywall) { inDuel = false; searching = null; closeLayer(); return paywall(mode==='kafa'?'kafa':'live', d.message, () => startLive(options)); }
    if (!d.ok) throw requestError(d, 'Düello başlatılamadı.');
    duel = d; rights = null;
    if (d.status === 'matched') { searching = null;void lobbySend('matched',{id:d.id});return startMatch(d); }
    t0 = Date.now();
    holdListener = h => { if (h?.id === d.id) onHold(h); };
    if (d.broadcast) lobbySend('seek', {id: d.id, mode, name: who(), level: d.level || 1, at: Date.now()});
    clock = setInterval(() => {
      if (stop || token()!==owner || !el.isConnected) { clearInterval(clock); return; }
      const seconds = Math.max(0, Math.ceil((SEARCH_MS - (Date.now() - t0)) / 1000));
      view.progress(seconds,SEARCH_MS/1000);
      if (!seconds) clearInterval(clock);
    }, 180);
    const p = await waitMatch(d.id, owner, [2500, 5000, 8000, SEARCH_MS + 400], () => stop, onHold);
    if (stop) return;
    holdListener = null;
    if (p?.ok && p.status === 'matched') {
      clearInterval(clock); searching = null;
      lobbySend('taken', {id: d.id});
      return startMatch(p);
    }
    if(mode==='kafa'){
      const fallback=()=>rpc('dm_kafa_duel_fallback',{p_duel:d.id},owner);
      const next=await fallback().catch(()=>stop?null:fallback());
      if(stop)return;
      if(next?.paywall){
        await cancel();
        return paywall('kafa',next.message,()=>startLive(options));
      }
      if(!next?.ok||next.status!=='matched')throw requestError(next||{},'Papi maçı başlatılamadı.');
      clearInterval(clock); searching=null; rights=null;
      void lobbySend('taken',{id:d.id});
      return startMatch(next);
    }
    // Rakip bulunamadığında otomatik olarak Papi ile düelloya geç.
    clearInterval(clock); searching = null; inDuel = false;
    if (duel?.id) rpc('dm_duel_live_cancel', {p_duel: duel.id}, owner).catch(() => {});
    closeLayer();
    toast(isRace ? 'Rakip bulunamadı. Papi ile Cümle Yarışı başlıyor!' : 'Rakip bulunamadı. Papi ile düello başlıyor!');
    return startPapi({ mode, team: options?.team });
  } catch (e) {
    if (stop) return;
    holdListener = null;
    clearInterval(clock);
    stop = true; searching = null; inDuel = false;
    if (duel?.id) rpc('dm_duel_live_cancel', {p_duel: duel.id}, owner).catch(() => {});
    closeLayer();
    if (!showProfileIssue(e,owner)) toast(e.message);
  }
}

/* ---------- Profil kartı: belirli bir oyuncuya canlı düello daveti [18 Kas 2026] ----------
   Davet yalnız o oyuncuya gider. 30 sn içinde kabul edilmezse oyuncu isterse Papi ile oynar. */
async function invite(target, options) {
  target = String(target || '').trim();
  if (inDuel || !target || window.dmSapanDuel?.busy()) return;
  if (!token()) return toast('Düello için öğrenci hesabına giriş yapmalısın.');
  if (norm(target) === norm(who())) return toast('Kendinle düello yapamazsın.');
  const mode = (options?.mode === 'race' || Object.hasOwn(ARCADE_GAMES,options?.mode)) ? options.mode : 'classic';
  const isRace = mode === 'race';
  inDuel = true;
  const owner = token();
  const board = window.dmMatchScoreboard;
  const actions = `<div data-choices hidden><button type="button" data-papi>Papi ile Oyna</button></div>
    <small data-foot>İptal edersen düello hakkın geri gelir.</small>`;
  const el = openLayer('ld-search dm-match-wait', board.markup(isRace ? 'sentence-race' : 'duel',OFFER_MS/1000,target,target+' bekleniyor',isRace ? 'Cümle Yarışı daveti gönderiliyor…' : 'Davet gönderiliyor…',actions,'Daveti İptal Et'), () => cancel());
  const view = board.bind(el,who(),target,cancel);
  const count = view.clock;
  let stop = false, duel = null, t0 = Date.now(), clock = null, expired = false;
  const hv = hostHoldView(el, count, () => clock, c => { clock = c; });
  const onHold = h => { if (!stop && !expired) hv.show({...h,id:h.id||duel?.id}); };
  async function cancel() {
    if (stop) return; stop = true; clearInterval(clock); holdListener = null;
    if (duel?.id) {
      try {
        const d = await rpc('dm_duel_live_cancel', {p_duel: duel.id}, owner);
        lobbySend('taken', {id: duel.id});
        if (d.cancelled === false && d.status === 'matched') { searching = null; return startMatch(d); }
      } catch {}
    }
    searching = null; inDuel = false; rights = null; closeLayer();
  }
  function showExpired() {
    if (stop || expired) return;
    if(mode==='kafa'){void cancel();return toast('Rakip daveti kabul etmedi. Düello hakkın duruyor.');} expired = true; clearInterval(clock); holdListener = null;
    lobbySend('taken', {id: duel.id});
    el.classList.remove('ld-holding');
    const gone = hv.ended();
    el.querySelector('[data-title]').textContent = gone.name
      ? (gone.reason === 'ad' ? gone.name + ' reklamı tamamlamadı' : gone.name + ' gelemedi')
      : target + ' yanıt vermedi';
    el.querySelector('[data-status]').textContent = 'İstersen aynı sorularla Papi ile kapışabilirsin.';
    el.querySelector('[data-match-state]').textContent = 'Davet sona erdi';
    count.parentElement.hidden = true;
    el.querySelector('[data-choices]').hidden = false;
    el.querySelector('[data-match-cancel]').textContent = 'Kapat';
    el.querySelector('[data-foot]').textContent = 'Kapatırsan düello hakkın geri gelir.';
    el.querySelector('[data-papi]').focus({preventScroll: true});
  }
  el.querySelector('[data-papi]').onclick = async e => {
    const btn = e.currentTarget; if (stop || !duel?.id) return; btn.disabled = true;
    try {
      const d = await rpc('dm_duel_live_to_papi', {p_duel: duel.id}, owner);
      if (stop) return;
      if (d.paywall) { stop = true; searching = null; inDuel = false; closeLayer(); return paywall(mode==='kafa'?'kafa':'live', d.message, () => invite(target,options)); }
      if (!d.ok) throw requestError(d, 'Düello başlatılamadı.');
      stop = true; searching = null; rights = null;
      startMatch(d);
    } catch (err) {
      btn.disabled = false;
      if (showProfileIssue(err,owner)) void cancel();
      else toast(err.message);
    }
  };
  searching = {cancel};
  try {
    const d = options?.team ? await startRpc('invite',owner,target,mode) : await rpc('dm_duel_live_invite', {p_target: target, p_mode: mode}, owner);
    if (stop) return;
    if (d.paywall) { inDuel = false; searching = null; closeLayer(); return paywall(mode==='kafa'?'kafa':'live', d.message, () => invite(target,options)); }
    if (!d.ok) throw requestError(d, 'Davet gönderilemedi.');
    duel = d; rights = null; t0 = Date.now();
    void sendInvitePush(d.id, owner);
    view.opponent(d.target || target,'Davetli');
    view.loadRival(rpc,'duel',d.id,d.target || target);
    holdListener = h => { if (h?.id === d.id) onHold(h); };
    const offer = {id: d.id, mode, name: who(), level: d.level || 1, at: Date.now(), to: d.target || target};
    const announce = async () => {
      const sent = await lobbySend('seek', offer);
      if (!stop && !expired && el.isConnected && !hv.ended().name && !el.classList.contains('ld-holding')) {
        el.querySelector('[data-status]').textContent = sent ? 'Davet yayınlandı; rakibin yanıtı bekleniyor.' : 'Canlı bağlantı bekleniyor…';
      }
    };
    void announce();
    for (const delay of [5000, 15000, 24000]) setTimeout(() => { if (!stop && !expired && searching && el.isConnected) void announce(); }, delay);
    clock = setInterval(() => { const s = Math.max(0, Math.ceil((OFFER_MS - (Date.now() - t0)) / 1000)); view.progress(s,OFFER_MS/1000); }, 250);
    const p = await waitMatch(d.id, owner, [4000, 8000, 12000, 18000, 24000, OFFER_MS + 600, OFFER_MS + 3000], () => stop, onHold);
    if (stop) return;
    holdListener = null;
    if (p?.ok && p.status === 'matched') {
      clearInterval(clock); stop = true; searching = null;
      lobbySend('taken', {id: d.id});
      return startMatch(p);
    }
    showExpired();
  } catch (e) {
    if (stop) return;
    holdListener = null;
    clearInterval(clock);
    stop = true; searching = null; inDuel = false;
    if (duel?.id) rpc('dm_duel_live_cancel', {p_duel: duel.id}, owner).catch(() => {});
    closeLayer();
    if (!showProfileIssue(e,owner)) toast(e.message);
  }
}

/* ---------- Papi'ye Karşı ---------- */
async function startPapi(options) {
  if (inDuel || window.dmSapanDuel?.busy()) return;
  const owner = token();
  if (!owner) return toast('Düello için öğrenci hesabına giriş yapmalısın.');
  const mode = (options?.mode === 'race' || Object.hasOwn(ARCADE_GAMES,options?.mode)) ? options.mode : 'classic';
  inDuel = true;
  try {
    const d = options?.team ? await startRpc('papi',owner,null,mode) : await rpc('dm_duel_papi_start',{p_mode:mode},owner);
    if (d.paywall) { inDuel = false; return paywall('papi', d.message, () => startPapi(options)); }
    if (!d.ok) throw requestError(d, 'Düello başlatılamadı.');
    rights = null;
    startMatch(d);
  } catch (e) {
    inDuel = false;
    if (!showProfileIssue(e,owner)) toast(e.message);
  }
}

/* ---------- Eşleşti (VS) ---------- */
function avatarHtml(name, cls) {
  if (name === 'Papi') return `<span class="ld-big ${cls} ld-big-papi"><img src="${PAPI}" alt="Papi"></span>`;
  const avatar = window.karakterSvg?.(name,64) || (window.dmStarterAvatar?.(name,64)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
  const attrs = window.dmMemberAvatar?.attrs(name)||'';
  return `<span class="ld-big ${cls}" ${attrs}>${avatar}</span>`;
}
async function prepareQuizImages(duel, owner, deadline, active) {
  const loaded = new Map();
  const lead = duel.vsPapi ? 200 : 2800;
  const cutoff = deadline - lead;
  const tasks = duel.questions.map(async (q, index) => {
    const options = q.t === 'reverse' ? q.o : q.imageOptions;
    if (!Array.isArray(options) || options.length !== 4 || options.some(word => typeof word !== 'string' || !word)) return;
    const en = options[q.a];
    const tr = q.t === 'reverse' ? q.p : q.o[q.a];
    const url = await window.DMWordImagePool.resolve(en, tr, 256);
    if (!url || Date.now() >= cutoff || !active()) return;
    const image = new Image();
    image.className = 'ld-quiz-image';
    image.alt = 'Soru görseli';
    image.src = url;
    await image.decode();
    if (Date.now() < cutoff && active()) loaded.set(index, {image, options});
  });
  await Promise.race([Promise.allSettled(tasks), sleep(Math.max(0, cutoff - Date.now()))]);
  if (!active() || !loaded.size || duel.vsPapi) return loaded;

  const p_duel = duel.id;
  const p_ready = Array.from(loaded.keys()).reduce((mask, index) => mask | (1 << index), 0);
  let state = await rpc('dm_duel_quiz_images', {p_duel, p_ready}, owner, 800).catch(() => null);
  if (!state?.ready) {
    await sleep(Math.max(0, deadline - Date.now() - 1650));
    while (active() && deadline - Date.now() > 250) {
      state = await rpc('dm_duel_quiz_images', {p_duel}, owner, Math.min(850, deadline - Date.now() - 100)).catch(() => null);
      if (state?.ready || state?.ok === false) break;
      await sleep(120);
    }
  }
  if (!state?.ready) return new Map();
  return new Map([...loaded].filter(([index]) => state.images & (1 << index)));
}

function startMatch(d) {
  if(['snow','fish','gallop'].includes(d.mode))window.dmLoadMatchArena?.(d.mode).catch(()=>{});
  inDuel = true;
  const arcadeName = d.mode && ARCADE_GAMES[d.mode];
  const kafa = d.mode==='kafa';
  if (!arcadeName && (!Array.isArray(d.questions) || ![6, 10].includes(d.questions.length))) { inDuel = false; closeLayer(); return toast('Düello soruları alınamadı. Tekrar dene.'); }
  const isRace = d.mode === 'race';
  const opp = d.vsPapi ? 'Papi' : (d.opponent || 'Rakip');
  const owner=token();
  const el = openLayer('ld-vs' + (isRace ? ' ld-vs-race' : ''), `
    ${d.vsPapi&&!kafa?`<button type="button" class="ld-vs-cancel" data-papi-cancel aria-label="Düelloyu iptal et">${ICON.close}<span>İptal</span></button>`:''}
    <span class="ld-kicker">${d.vsPapi && d.kind === 'live' ? 'ŞU AN KİMSE MÜSAİT DEĞİL · PAPİ SENİNLE YARIŞIYOR!' : arcadeName ? arcadeName : isRace ? '🏁 CÜMLE YARIŞI · RAKİP BULUNDU!' : 'RAKİP BULUNDU!'}</span>
    <div class="ld-vs-row">
      <div class="ld-vs-p">${avatarHtml(who(), 'ld-me')}<b>Sen</b></div>
      <span class="ld-vs-badge">VS</span>
      <div class="ld-vs-p">${avatarHtml(opp, 'ld-them')}<b>${esc(opp)}</b>${d.opponentLevel ? `<small>Sv. ${esc(d.opponentLevel)}</small>` : ''}</div>
    </div>
    ${kafa ? '<div class="ld-facts"><div><b>40</b><span>saniye</span></div><div><b>300</b><span>XP</span></div><div><b>50</b><span>altın</span></div></div>'
      : arcadeName
      ? '<div class="ld-facts"><div><b>45</b><span>saniye</span></div><div><b>3</b><span>hatada biter</span></div><div><b>300</b><span>XP ödülü</span></div></div>'
      : isRace ? `<div class="ld-facts"><div><b>${Math.min(RACE_TARGET, d.questions.length)}</b><span>doğru = bitiş</span></div><div><b>+100</b><span>hız bonusu</span></div><div><b>300</b><span>XP ödülü</span></div></div>`
      : `<div class="ld-facts"><div><b>${d.questions.length}</b><span>soru</span></div><div><b>100</b><span>can</span></div><div><b>x2</b><span>final</span></div></div>`}
    <div class="ld-go"><span>Başlıyor</span><b data-n>3</b></div>
    <p class="ld-vs-note">${kafa ? (d.vsPapi?'40 saniyede Papi’den daha çok gol at.':'Aynı bilgisayar rakibine karşı ayrı ayrı oyna. En iyi gol farkı kazanır.') : arcadeName ? 'Doğru karşılığı seç. Üçüncü hatada maç biter.' : isRace ? 'Doğru cevapla arabanı ilerlet! Bitiş çizgisine ilk ulaşan kazanır.' : 'Doğru ve hızlı cevap rakibinin canını azaltır. Son soru 2 kat hasar verir.'}</p>`, () => {if(d.vsPapi&&!kafa)void cancelPapi();});
  if (!d.vsPapi) duelCue('duelAccept', d.id);
  if (!d.vsPapi && d.opponent) {
    void rpc('dm_matchmaking_avatar',{p_game:'duel',p_match:d.id},owner).then(profile=>{
      if (!el.isConnected || !Object.keys(profile||{}).length) return;
      const avatar = window.karakterSvg?.(opp,64,profile);
      const portrait = el.querySelector('.ld-them');
      if (avatar) portrait.innerHTML = avatar;
      window.dmMemberAvatar?.bind(portrait, opp, profile.membership_tier);
    }).catch(()=>{});
  }
  const n=el.querySelector('[data-n]'), button=el.querySelector('[data-papi-cancel]');
  const deadline=d.vsPapi&&!arcadeName?Date.now()+3000:Number.isFinite(d.clientStartAt)?d.clientStartAt:Date.now()+3000;
  let t=null,cancelling=false,finished=false;
  let quizImages;
  if (!arcadeName && !isRace && d.questions.some(q => q.t === 'reverse' || q.imageOptions)
      && window.DMWordImagePool?.resolve) {
    const active = () => !finished && !cancelling && layer === el && token() === owner;
    void prepareQuizImages(d, owner, deadline, active).then(images => {
      if (active()) quizImages = images;
    }).catch(() => {});
  }
  const paint=()=>{if(finished||cancelling)return;if(layer!==el||token()!==owner){clearInterval(t);return;}const left=Math.ceil((deadline-Date.now())/1000);if(left<=0){finished=true;clearInterval(t);return kafa ? startKafaBattle(d,opp,owner) : arcadeName ? arcadeBattle(d, opp, deadline) : isRace ? raceBattle(d,opp) : battle(d,opp,quizImages);}const label=left>3?'…':String(left);if(n.textContent!==label){n.textContent=label;n.classList?.remove('ld-pop');void n.offsetWidth;n.classList?.add('ld-pop');}};
  async function cancelPapi(){
    if(!d.vsPapi||finished||cancelling||layer!==el)return;cancelling=true;clearInterval(t);if(button)button.disabled=true;
    try{const res=await rpc('dm_duel_papi_cancel',{p_duel:d.id},owner,3500).catch(()=>rpc('dm_duel_papi_cancel',{p_duel:d.id},owner,3500));if(!res?.ok||!res.cancelled)throw Error(res?.message||'Düello iptal edilemedi.');if(layer!==el||token()!==owner)return;finished=true;rights=null;inDuel=false;closeLayer();toast('Düello iptal edildi. Hakkın korundu.');}
    catch(e){if(layer===el&&token()===owner){toast(e.message);cancelling=false;if(button)button.disabled=false;t=setInterval(paint,200);paint();}}
  }
  if(button)button.onclick=cancelPapi;
  t=setInterval(paint,200);paint();
}

async function startKafaBattle(duel,opponent,owner){
  const intro=layer;
  try{
    const turn=await rpc('dm_kafa_duel_turn',{p_duel:duel.id},owner,6500);
    if(layer!==intro||token()!==owner)return;
    if(!turn.ok||!['matched','finished'].includes(turn.status))throw requestError(turn,'Maç artık açık değil.');
    if(turn.status==='finished'){applyResultState(turn,who(),duel.id);return result(duel,opponent,turn);}
    const waiting=score=>window.dmDuelResult?.waitingMarkup?.({
      gameBadge:ARCADE_GAMES.kafa,meta:'40 saniye',title:'MAÇ SONUCU BEKLENİYOR',
      subtitle:duel.vsPapi?'Papi maçının sonucu doğrulanıyor.':'İki tur da bitince sonuç açıklanır.',myName:who()||'Sen',opponentName:opponent,
      myScore:score?score.join(' – '):'Tamamlandı',myDetail:duel.vsPapi?'Papi’ye karşı':'Bilgisayara karşı',
      theirScore:'—',theirDetail:duel.vsPapi?'Hesaplanıyor…':'Rakibin turu bekleniyor'
    })||'<h2>Maç sonucu bekleniyor…</h2>';
    if(turn.kafaMyDone)return waitForResult(duel,opponent,owner,null,waiting());
    const el=openLayer('ld-battle ld-kafa','',()=>frame.contentWindow?.document.getElementById('pause-game')?.click());
    const presence=watchDuelPresence(duel,owner,{
      onFinished(r){
        if(layer!==el||token()!==owner)return;
        applyResultState(r,who(),duel.id);
        result(duel,opponent,r);
      },
      onAway(away){
        if(away&&layer===el)toast(opponent+' oyundan ayrıldı! 5 sn içinde dönmezse kazanacaksın…');
      }
    });
    const frame=document.createElement('iframe');
    frame.title='Papi Kafa Kupası Düellosu';
    frame.dmKafaDuel={
      id:duel.id,opponent,vsPapi:duel.vsPapi,opponentDone:turn.kafaTheirDone,
      complete(entry,score){
        presence.stop();
        if(layer!==el||token()!==owner)return;
        rememberKafa(duel,opponent,entry);
        waitForResult(duel,opponent,owner,entry,waiting(score));
      },
      close(){
        presence.away();
        presence.stop();
        if(layer!==el)return;
        inDuel=false;closeLayer();toast('Maçtan çıktın. 5 saniye içinde dönmezsen rakip kazanır.');
      }
    };
    frame.src='papi-kafa-kupasi/solo.html?v=20261212-kafa-papi';
    el.append(frame);
    duelCue('duelStart',duel.id);
  }catch(error){
    if(layer===intro){inDuel=false;closeLayer();toast(error.message);}
  }
}

async function submitKafaResult(owner,id,entry){
  const response=await fetch(DUEL_DATA_API,{
    method:'POST',body:JSON.stringify({islem:'kafaDuelFinish',t:owner,duel:id,...entry}),
    signal:AbortSignal.timeout(8000)
  });
  const answer=await response.json();
  if(response.status===400 && answer?.ok===false){
    forgetKafa(id);
    return {...answer,status:'invalid-entry'};
  }
  return answer;
}

/* ---------- Savaş paneli ---------- */
// Sunucudaki dm_private.duel_score ile aynı: 10 soruda 8 + hız bonusu (en fazla 5), 6 soruda 12 + 8; son soru 2 kat.
const hitFor = (q, i, ms, n) => { const lim = q.lim * 1000, t = Math.min(lim, Math.max(0, ms)); let h = n <= 6 ? 12 + Math.round(8 * (lim - t) / lim) : 8 + Math.round(5 * (lim - t) / lim); if (i === n - 1) h *= 2; return h; };
function battle(d, opp, images) {
  duelCue('duelStart',d.id);
  const owner = token(), me = who();
  const qs = d.questions, answers = [];
  let myHp = 100, oppHp = 100, idx = 0, qStart = 0, timer = null, locked = false, oppChannel = null, quit = false, papiTimers = [];
  const el = openLayer('ld-battle', `
    <header class="ld-bhead">
      <button type="button" class="ld-x" data-quit aria-label="Düellodan çık">${ICON.close}</button>
      <span class="ld-kicker">${d.vsPapi ? "PAPİ'YE KARŞI" : 'CANLI DÜELLO'}</span>
      <span class="ld-round" data-round>Tur 1/${qs.length}</span>
    </header>
    <div class="ld-fighters">
      <div class="ld-f">${avatarHtml(me, 'ld-me ld-sm')}<div class="ld-fcopy"><b>Sen</b><div class="ld-hp" data-myhp><i></i></div><small data-myn>100 can</small></div></div>
      <span class="ld-vs-mini">VS</span>
      <div class="ld-f ld-f-r">${avatarHtml(opp, 'ld-them ld-sm')}<div class="ld-fcopy"><b>${esc(opp)}</b><div class="ld-hp ld-hp-r" data-opphp><i></i></div><small data-oppn>100 can</small></div><span class="ld-dmg" data-oppdmg></span></div>
      <span class="ld-dmg ld-dmg-me" data-mydmg></span>
    </div>
    <div class="ld-dots" data-dots>${qs.map((_, i) => `<span class="${i === qs.length - 1 ? 'ld-dot-final' : ''}"></span>`).join('')}</div>
    <section class="ld-card ld-quiz-card">
      <div class="ld-timer"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="23" class="ld-tr"/><circle cx="28" cy="28" r="23" class="ld-tf" data-ring/></svg><b data-sec>10</b></div>
      <span class="ld-qtype" data-type></span>
      <p class="ld-q" data-q></p>
      <span class="ld-opp-flag" data-flag hidden>${ICON.bolt}<span>${esc(opp)} cevapladı</span></span>
    </section>
    <div class="ld-opts" data-opts></div>
    <div class="ld-tip"><img src="${PAPI}" alt=""><span><b>Hızlı ol!</b> Doğru cevap rakibe ${qs.length <= 6 ? '12–20' : '8–13'} hasar verir. ${qs.length}. soru <b>Final: 2 kat hasar.</b></span></div>`, () => askQuit());
  const $ = s => el.querySelector(s);
  const ring = $('[data-ring]'), sec = $('[data-sec]'), opts = $('[data-opts]');
  function paintHp() {
    $('[data-myhp] i').style.width = myHp + '%'; $('[data-myn]').textContent = myHp + ' can';
    $('[data-opphp] i').style.width = oppHp + '%'; $('[data-oppn]').textContent = oppHp + ' can';
    $('[data-myhp]').classList.toggle('ld-low', myHp <= 30); $('[data-opphp]').classList.toggle('ld-low', oppHp <= 30);
  }
  function floatDmg(sel, n) { const f = $(sel); if (!f) return; f.textContent = '-' + n; f.classList.remove('ld-show'); void f.offsetWidth; f.classList.add('ld-show'); }
  function hitMe(n) { myHp = Math.max(0, myHp - n); paintHp(); floatDmg('[data-mydmg]', n); $('[data-myhp]').classList.remove('ld-shake'); void el.offsetWidth; $('[data-myhp]').classList.add('ld-shake'); }
  function hitOpp(n) { oppHp = Math.max(0, oppHp - n); paintHp(); floatDmg('[data-oppdmg]', n); $('[data-opphp]').classList.remove('ld-shake'); void el.offsetWidth; $('[data-opphp]').classList.add('ld-shake'); }
  function flag() { const f = $('[data-flag]'); f.hidden = false; f.classList.remove('ld-pop'); void f.offsetWidth; f.classList.add('ld-pop'); clearTimeout(flag.t); flag.t = setTimeout(() => { f.hidden = true; }, 1600); }
  const presence = watchDuelPresence(d, owner, {
    onFinished(r) {
      if (quit || layer !== el || token() !== owner) return;
      quit = true; clearInterval(timer); clearTimeout(flag.t); papiTimers.forEach(clearTimeout);
      try { if (oppChannel) window.supabaseClient?.removeChannel(oppChannel); } catch {}
      applyResultState(r, who(), d.id);
      result(d, opp, r);
    },
    onAway(away) {
      if (away && !quit && layer === el) toast(opp + ' oyundan ayrıldı! 5 sn içinde dönmezse kazanacaksın…');
    }
  });
  // Rakibin cevapları: Papi için sunucunun planı, insan rakip için anlık kanal.
  if (d.vsPapi && Array.isArray(d.papi)) {
    // Papi her soruyu kendi zamanında cevaplar; sorular sırayla ilerler.
    let at = 0;
    d.papi.forEach((a, i) => {
      at += Math.min(qs[i].lim * 1000, a.ms) + 900;
      papiTimers.push(setTimeout(() => { if (quit) return; flag(); if (a.c === qs[i].a) hitMe(hitFor(qs[i], i, a.ms, qs.length)); }, at));
    });
  } else if (window.supabaseClient?.channel) {
    oppChannel = window.supabaseClient.channel('dm-duel-' + d.id, {config: {broadcast: {self: false}}});
    oppChannel.on('broadcast', {event: 'ans'}, ({payload}) => {
      if (quit || !payload || payload.side === d.side) return;
      const i = Number(payload.i); if (!(i >= 0 && i < qs.length)) return;
      flag();
      if (payload.ok) hitMe(hitFor(qs[i], i, Number(payload.ms) || qs[i].lim * 1000, qs.length));
    }).subscribe();
  }
  function show() {
    const q = qs[idx];
    locked = false;
    $('[data-round]').textContent = 'Tur ' + (idx + 1) + '/' + qs.length;
    el.querySelectorAll('[data-dots] span').forEach((s, i) => s.classList.toggle('ld-now', i === idx));
    const art = images?.get(idx);
    const prompt = $('[data-q]');
    const options = art?.options || q.o;
    $('[data-type]').textContent = art ? 'GÖRSELDE NE VAR?' : q.t === 'final' ? TYPE_LABEL.final : (q.ask === 'meaning' ? TYPE_LABEL.meaning : TYPE_LABEL[q.t] || '');
    prompt.parentElement.classList.toggle('ld-quiz-card-image', !!art);
    if (art) {
      prompt.replaceChildren(art.image);
    } else {
      const p = esc(q.p).replace('___', '<span class="ld-blank">___</span>');
      prompt.innerHTML = q.t === 'meaning' || (q.t === 'final' && q.ask === 'meaning') ? `“${p}”` : p;
    }
    el.classList.toggle('ld-is-final', idx === qs.length - 1);
    opts.className = 'ld-opts' + (options.length === 2 ? ' ld-opts-2' : '') + (q.t === 'pair' ? ' ld-opts-pair' : '');
    opts.innerHTML = options.map((o, i) => `<button type="button" class="ld-opt-btn${options.length === 2 ? (i === 0 ? ' ld-true' : ' ld-false') : ''}" data-i="${i}">${esc(o)}</button>`).join('');
    opts.querySelectorAll('[data-i]').forEach(b => b.onclick = () => pick(Number(b.dataset.i)));
    qStart = performance.now();
    const lim = q.lim * 1000, C = 144.5;
    clearInterval(timer);
    const step = () => {
      const left = Math.max(0, lim - (performance.now() - qStart));
      sec.textContent = Math.ceil(left / 1000);
      ring.style.strokeDashoffset = String(C * (1 - left / lim));
      el.classList.toggle('ld-hurry', left < 3000);
      if (left <= 0) pick(-1);
    };
    step(); timer = setInterval(step, 100);
  }
  function pick(c) {
    if (locked || quit) return; locked = true; clearInterval(timer);
    const q = qs[idx], ms = Math.min(q.lim * 1000, Math.round(performance.now() - qStart));
    answers[idx] = {c, ms};
    const ok = c === q.a;
    opts.querySelectorAll('[data-i]').forEach(b => { b.disabled = true; const i = Number(b.dataset.i); if (i === q.a) b.classList.add('ld-right'); else if (i === c) b.classList.add('ld-wrong'); });
    sfx(ok ? 'dogru' : 'yanlis');
    if (ok) hitOpp(hitFor(q, idx, ms, qs.length));
    oppChannel?.send({type: 'broadcast', event: 'ans', payload: {side: d.side, i: idx, ok, ms}}).catch(() => {});
    setTimeout(() => { if (quit) return; idx++; if (idx < qs.length) show(); else finish(); }, 1100);
  }
  function askQuit() {
    if (quit) return;
    const box = document.createElement('div');
    box.className = 'ld-confirm';
    box.innerHTML = '<div><b>Düellodan çıkılsın mı?</b><p>Çıkarsan kalan sorular boş sayılır ve düello hakkın geri gelmez.</p><div><button type="button" data-stay>Devam et</button><button type="button" data-leave>Çık</button></div></div>';
    el.append(box);
    box.querySelector('[data-stay]').onclick = () => box.remove();
    box.querySelector('[data-leave]').onclick = () => { box.remove(); for (let i = idx; i < qs.length; i++) if (!answers[i]) answers[i] = {c: -1, ms: qs[i].lim * 1000}; locked = true; clearInterval(timer); finish(); };
  }
  $('[data-quit]').onclick = askQuit;
  async function finish() {
    if (quit) return;
    quit = true; presence.stop(); clearInterval(timer); clearTimeout(flag.t); papiTimers.forEach(clearTimeout);
    for (let i = 0; i < qs.length; i++) if (!answers[i]) answers[i] = {c: -1, ms: qs[i].lim * 1000};
    const waitMarkup = window.dmDuelResult?.waitingMarkup
      ? window.dmDuelResult.waitingMarkup({
          gameBadge: '⚔️ Canlı Düello',
          meta: qs.length + ' Soru',
          title: 'CEVAPLARIN KAYDEDİLİYOR…',
          subtitle: d.vsPapi ? 'Papi ile skorun hesaplanıyor.' : opp + ' henüz oynuyor olabilir. Bitirince sonuç açılacak.',
          myName: me || 'Sen',
          opponentName: opp || 'Rakibin',
          myScore: `${Math.max(0, myHp)} Can`,
          myDetail: '✓ Tamamlandı',
          theirScore: `${Math.max(0, oppHp)} Can`,
          theirDetail: d.vsPapi ? 'Hesaplanıyor…' : '● Oynuyor…'
        })
      : `<img src="${PAPI}" alt="" class="ld-wait-papi"><h2>Cevapların kaydediliyor…</h2>`;
    try { if (oppChannel) window.supabaseClient?.removeChannel(oppChannel); } catch {}
    waitForResult(d, opp, owner, answers, waitMarkup);
  }
  paintHp(); show();
}

/* ---------- Cümle Yarışı: online 2 şeritli pist + ilk bitişe ulaşan kazanır ---------- */
function raceBattle(d, opp) {
  duelCue('duelStart', d.id);
  const owner = token(), me = who();
  const qs = d.questions, answers = [];
  const target = Math.min(RACE_TARGET, qs.length);
  let myCorrect = 0, oppCorrect = 0, myScore = 0, oppScore = 0;
  let idx = 0, qStart = 0, timer = null, locked = false, oppChannel = null, quit = false, finishing = false, papiTimers = [];
  const el = openLayer('ld-battle ld-race-battle', `
    <header class="ld-bhead">
      <button type="button" class="ld-x" data-quit aria-label="Yarıştan çık">${ICON.close}</button>
      <span class="ld-kicker">🏁 ${d.vsPapi ? 'PAPİ İLE CÜMLE YARIŞI' : 'CANLI CÜMLE YARIŞI'}</span>
      <span class="ld-round" data-round>Soru 1/${qs.length}</span>
    </header>
    <div class="ld-race-track" data-track>
      <div class="ld-race-lane ld-race-lane-me">
        <div class="ld-race-meta"><b>🔴 Sen</b><span data-myprog>0/${target}</span><strong data-myscore>0</strong></div>
        <div class="ld-race-road"><span class="ld-race-finish-line" aria-hidden="true"></span><div class="ld-race-car" data-mycar><img src="${RED_CAR}" alt="" draggable="false"></div></div>
      </div>
      <div class="ld-race-lane ld-race-lane-opp">
        <div class="ld-race-meta"><b>🔵 ${esc(opp)}</b><span data-oppprog>0/${target}</span><strong data-oppscore>0</strong></div>
        <div class="ld-race-road"><span class="ld-race-finish-line" aria-hidden="true"></span><div class="ld-race-car" data-oppcar><img src="${BLUE_CAR}" alt="" draggable="false"></div></div>
      </div>
      <div class="ld-race-banner" data-race-banner hidden></div>
    </div>
    <div class="ld-dots" data-dots>${qs.map(() => `<span></span>`).join('')}</div>
    <section class="ld-card">
      <div class="ld-timer"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="23" class="ld-tr"/><circle cx="28" cy="28" r="23" class="ld-tf" data-ring/></svg><b data-sec>10</b></div>
      <span class="ld-qtype" data-type></span>
      <p class="ld-q" data-q></p>
      <span class="ld-opp-flag" data-flag hidden>${ICON.bolt}<span>${esc(opp)} ilerledi!</span></span>
    </section>
    <div class="ld-opts" data-opts></div>
    <div class="ld-tip"><img src="${RED_CAR}" alt="" class="ld-tip-car"><span><b>İlk bitişe ulaşan kazanır!</b> ${target} doğru yapan bitiş çizgisini geçer (+100 + hız bonusu, yanlış −40).</span></div>`, () => askQuit());
  const $ = s => el.querySelector(s);
  const ring = $('[data-ring]'), sec = $('[data-sec]'), opts = $('[data-opts]');

  function moveCar(sel, correct, reached) {
    const car = $(sel);
    if (!car || !car.parentElement) return;
    const pct = reached ? 100 : Math.min(92, Math.round((correct / target) * 92));
    car.style.left = `calc(${pct}% - ${Math.round(pct * 0.44)}px)`;
    car.classList.toggle('ld-car-win', !!reached);
  }
  function paintRace(meWon, oppWon) {
    $('[data-myprog]').textContent = `${Math.min(target, myCorrect)}/${target}`;
    $('[data-oppprog]').textContent = `${Math.min(target, oppCorrect)}/${target}`;
    $('[data-myscore]').textContent = String(myScore);
    $('[data-oppscore]').textContent = String(oppScore);
    moveCar('[data-mycar]', myCorrect, meWon || myCorrect >= target);
    moveCar('[data-oppcar]', oppCorrect, oppWon || oppCorrect >= target);
  }
  function flag(text) {
    const f = $('[data-flag]');
    if (!f) return;
    f.querySelector('span').textContent = text || `${opp} ilerledi!`;
    f.hidden = false; f.classList.remove('ld-pop'); void f.offsetWidth; f.classList.add('ld-pop');
    clearTimeout(flag.t); flag.t = setTimeout(() => { f.hidden = true; }, 1400);
  }
  const presence = watchDuelPresence(d, owner, {
    onFinished(r) {
      if (quit || layer !== el || token() !== owner) return;
      quit = true; clearInterval(timer); clearTimeout(flag.t); papiTimers.forEach(clearTimeout);
      try { if (oppChannel) window.supabaseClient?.removeChannel(oppChannel); } catch {}
      applyResultState(r, who(), d.id);
      result(d, opp, r);
    },
    onAway(away) {
      if (away && !quit && layer === el) toast(opp + ' oyundan ayrıldı! 5 sn içinde dönmezse kazanacaksın…');
    }
  });
  function triggerRaceEnd(winnerText) {
    if (finishing || quit) return;
    finishing = true; locked = true; clearInterval(timer);
    const b = $('[data-race-banner]');
    if (b) { b.textContent = winnerText; b.hidden = false; }
    for (let i = 0; i < qs.length; i++) if (!answers[i]) answers[i] = {c: -1, ms: 0};
    setTimeout(() => { if (!quit) finish(); }, 1150);
  }

  if (d.vsPapi && Array.isArray(d.papi)) {
    let at = 0, pCorrect = 0, pScore = 0;
    d.papi.forEach((a, i) => {
      const lim = qs[i].lim * 1000;
      const ms = Math.min(lim, Math.max(0, Number(a.ms) || lim));
      at += ms + 900;
      papiTimers.push(setTimeout(() => {
        if (quit || finishing) return;
        const ok = a.c === qs[i].a;
        if (ok) {
          pCorrect++;
          pScore += 100 + Math.max(0, Math.ceil((lim - ms) / 1000)) * 10;
        } else {
          pScore = Math.max(0, pScore - 40);
        }
        oppCorrect = pCorrect; oppScore = pScore;
        paintRace(false, pCorrect >= target);
        if (ok) flag('Papi ilerledi!');
        if (pCorrect >= target) triggerRaceEnd('🏁 Papi bitiş çizgisine ulaştı!');
      }, at));
    });
  } else if (window.supabaseClient?.channel) {
    oppChannel = window.supabaseClient.channel('dm-duel-' + d.id, {config: {broadcast: {self: false}}});
    oppChannel.on('broadcast', {event: 'race'}, ({payload}) => {
      if (quit || !payload || payload.side === d.side) return;
      const c = Math.max(0, Number(payload.correct) || 0);
      const sc = Math.max(0, Number(payload.score) || 0);
      const grew = c > oppCorrect;
      oppCorrect = Math.max(oppCorrect, c);
      oppScore = sc;
      paintRace(false, !!payload.finished || oppCorrect >= target);
      if (grew) flag(`${opp} ilerledi!`);
      if (payload.finished || oppCorrect >= target) {
        triggerRaceEnd(`🏁 ${opp} bitiş çizgisine ulaştı!`);
      }
    }).subscribe();
  }

  function show() {
    if (finishing || quit) return;
    const q = qs[idx];
    locked = false;
    $('[data-round]').textContent = 'Soru ' + (idx + 1) + '/' + qs.length;
    el.querySelectorAll('[data-dots] span').forEach((s, i) => s.classList.toggle('ld-now', i === idx));
    $('[data-type]').textContent = q.t === 'final' ? (q.ask === 'meaning' ? TYPE_LABEL.meaning : TYPE_LABEL.blank) : (q.ask === 'meaning' ? TYPE_LABEL.meaning : TYPE_LABEL[q.t] || '');
    const p = esc(q.p).replace('___', '<span class="ld-blank">___</span>');
    $('[data-q]').innerHTML = q.t === 'meaning' || (q.t === 'final' && q.ask === 'meaning') ? `“${p}”` : p;
    opts.className = 'ld-opts' + (q.o.length === 2 ? ' ld-opts-2' : '') + (q.t === 'pair' ? ' ld-opts-pair' : '');
    opts.innerHTML = q.o.map((o, i) => `<button type="button" class="ld-opt-btn${q.o.length === 2 ? (i === 0 ? ' ld-true' : ' ld-false') : ''}" data-i="${i}">${esc(o)}</button>`).join('');
    opts.querySelectorAll('[data-i]').forEach(b => b.onclick = () => pick(Number(b.dataset.i)));
    qStart = performance.now();
    const lim = q.lim * 1000, C = 144.5;
    clearInterval(timer);
    const step = () => {
      const left = Math.max(0, lim - (performance.now() - qStart));
      sec.textContent = Math.ceil(left / 1000);
      ring.style.strokeDashoffset = String(C * (1 - left / lim));
      el.classList.toggle('ld-hurry', left < 3000);
      if (left <= 0) pick(-1);
    };
    step(); timer = setInterval(step, 100);
  }

  function pick(c) {
    if (locked || quit || finishing) return;
    locked = true; clearInterval(timer);
    const q = qs[idx], lim = q.lim * 1000;
    const ms = Math.min(lim, Math.round(performance.now() - qStart));
    const left = Math.max(0, lim - ms);
    answers[idx] = {c, ms};
    const ok = c === q.a;
    opts.querySelectorAll('[data-i]').forEach(b => {
      b.disabled = true;
      const i = Number(b.dataset.i);
      if (i === q.a) b.classList.add('ld-right');
      else if (i === c) b.classList.add('ld-wrong');
    });
    sfx(ok ? 'dogru' : 'yanlis');
    if (ok) {
      myCorrect++;
      myScore += 100 + Math.max(0, Math.ceil(left / 1000)) * 10;
    } else {
      myScore = Math.max(0, myScore - 40);
    }
    const reached = myCorrect >= target;
    paintRace(reached, false);
    oppChannel?.send({type: 'broadcast', event: 'race', payload: {side: d.side, correct: myCorrect, score: myScore, finished: reached}}).catch(() => {});
    if (reached) {
      sfx('kombo');
      return triggerRaceEnd('🏆 BİTİŞ ÇİZGİSİNE İLK SEN ULAŞTIN!');
    }
    setTimeout(() => {
      if (quit || finishing) return;
      idx++;
      if (idx < qs.length) show();
      else finish();
    }, 950);
  }

  function askQuit() {
    if (quit) return;
    const box = document.createElement('div');
    box.className = 'ld-confirm';
    box.innerHTML = '<div><b>Yarıştan çıkılsın mı?</b><p>Çıkarsan kalan sorular boş sayılır ve düello hakkın geri gelmez.</p><div><button type="button" data-stay>Devam et</button><button type="button" data-leave>Çık</button></div></div>';
    el.append(box);
    box.querySelector('[data-stay]').onclick = () => box.remove();
    box.querySelector('[data-leave]').onclick = () => {
      box.remove();
      for (let i = idx; i < qs.length; i++) if (!answers[i]) answers[i] = {c: -1, ms: qs[i].lim * 1000};
      locked = true; clearInterval(timer); finish();
    };
  }
  $('[data-quit]').onclick = askQuit;

  async function finish() {
    if (quit) return;
    quit = true; presence.stop(); clearInterval(timer); papiTimers.forEach(clearTimeout);
    for (let i = 0; i < qs.length; i++) if (!answers[i]) answers[i] = {c: -1, ms: 0};
    const waitMarkup = window.dmDuelResult?.waitingMarkup
      ? window.dmDuelResult.waitingMarkup({
          gameBadge: '🏁 Cümle Yarışı',
          meta: qs.length + ' Soru',
          title: 'YARIŞI TAMAMLADIN!',
          subtitle: d.vsPapi ? 'Papi ile yarış sonucu hesaplanıyor.' : esc(opp) + ' yarışı bitirince sonuç ekranı otomatik açılacak.',
          myName: me || 'Sen',
          opponentName: opp || 'Rakibin',
          myScore: `${myScore} Puan`,
          myDetail: `✓ ${myCorrect}/${target} doğru`,
          theirScore: `${oppScore} Puan`,
          theirDetail: d.vsPapi ? 'Hesaplanıyor…' : `● ${oppCorrect}/${target} oynuyor`
        })
      : `<img src="${RED_CAR}" alt="" class="ld-wait-papi ld-wait-car"><h2>Yarış sonuçları hesaplanıyor…</h2><p data-w>${d.vsPapi ? '' : esc(opp) + ' sonucu bekleniyor.'}</p>`;
    try { if (oppChannel) window.supabaseClient?.removeChannel(oppChannel); } catch {}
    waitForResult(d, opp, owner, answers, waitMarkup);
  }
  paintRace(false, false); show();
}

function arcadeBattle(duel, opponent, startAt) {
  const isFish = duel.mode === 'fish';
  const isGallop = duel.mode === 'gallop';
  const prompt = `<p class="ld-snow-word" role="status" data-word>Hazırlanıyor…</p>
    <div class="ld-snow-answers" data-answers></div>
    <p class="ld-snow-notice" role="status" data-notice hidden></p>`;
  duelCue('duelStart', duel.id);
  const owner = token();
  const el = openLayer('ld-battle ld-snow' + (isFish ? ' ld-fish' : isGallop ? ' ld-gallop' : ''), `
    <header class="ld-snow-head">
      <button type="button" data-quit aria-label="Düellodan çık">‹</button>
      <h2>${ARCADE_GAMES[duel.mode]}</h2>
    </header>
    <div class="ld-snow-scores">
      <div class="ld-snow-side">${avatarHtml(who(), 'ld-me ld-sm')}<span>Sen<strong data-my-score>0</strong><small data-my-errors>0/3 hata</small></span></div>
      <div class="ld-snow-count"><b data-seconds>45 sn</b><small data-round>1. kelime</small></div>
      <div class="ld-snow-side ld-snow-rival"><span>${esc(opponent)}<strong data-their-score>0</strong><small data-their-errors>0/3 hata</small></span>${avatarHtml(opponent, 'ld-them ld-sm')}</div>
    </div>
    <section class="ld-snow-field">
      ${isGallop
        ? `<div class="ld-gallop-track" aria-label="Ortak hipodrom"><canvas aria-hidden="true"></canvas><span>● Sen</span><span>● Rakip</span></div>
           <div class="ld-gallop-console"><small>Türkçe karşılığını seç</small>${prompt}</div>`
        : `<canvas aria-hidden="true"></canvas>${prompt}`}
      <div class="ld-snow-impact" aria-hidden="true"></div>
    </section>`, askQuit);
  const $ = selector => el.querySelector(selector);
  let arena,arenaStopped=false;
  function attachArena(){
    if(arenaStopped||layer!==el||token()!==owner)return;
    const draw=isGallop?window.dmGallopDuelArena:isFish?window.dmFishDuelArena:window.dmKartopuArena;
    if(!draw)return;
    arena=draw($('canvas'));
    if(!isFish&&!isGallop)arena?.duel();
    if(isGallop)arena?.score(Number($('[data-my-score]').textContent)||0,Number($('[data-their-score]').textContent)||0);
  }
  attachArena();
  if(!arena)window.dmLoadMatchArena?.(duel.mode).then(attachArena).catch(()=>{});
  const answers = $('[data-answers]');
  const notice = $('[data-notice]');
  let index = -1;
  let endsAt = startAt + 45000;
  let theirs = 0;
  let busy = false;
  let done = false;
  let timer;
  let poll;

  function paintClock() {
    if (layer !== el || token() !== owner) {
      stop();
      return;
    }
    $('[data-seconds]').textContent = Math.min(45, Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))) + ' sn';
    if (Date.now() >= endsAt) for (const btn of answers.children) btn.disabled = true;
  }

  const presence = watchDuelPresence(duel, owner, {
    poll: false,
    onFinished(r) { void showFinal(r); },
    onAway(away) {
      if (!done && away) {
        notice.textContent = opponent + ' oyundan ayrıldı! 5 sn içinde dönmezse kazanacaksın…';
        notice.hidden = false;
      }
    }
  });

  function stop() {
    presence.stop();
    clearTimeout(poll);
    clearInterval(timer);
    arenaStopped=true;
    arena?.stop();
  }

  function askQuit() {
    if (busy || done || index < 0 || el.querySelector('[data-leave-panel]')) return;
    const box = document.createElement('div');
    box.className = 'ld-snow-leave';
    box.dataset.leavePanel = '';
    box.innerHTML = '<p>Düellodan çıkarsan maçı kaybedersin.</p><button type="button" data-continue>Devam Et</button><button type="button" data-leave>Çık</button>';
    el.append(box);
    box.querySelector('[data-continue]').onclick = () => box.remove();
    box.querySelector('[data-leave]').onclick = () => { box.remove(); void play(-1); };
  }

  function score(side, data) {
    if (!data) return;
    const scoreEl = $(`[data-${side}-score]`);
    const errEl = $(`[data-${side}-errors]`);
    if (scoreEl && data.correct != null) scoreEl.textContent = data.correct;
    if (errEl && data.errors != null) errEl.textContent = data.errors + '/3 hata';
  }

  function renderQuestion(next) {
    if (next.index === index || !next.question) return;
    index = next.index;
    $('[data-round]').textContent = (index + 1) + '. kelime';
    $('[data-word]').textContent = next.question.p;
    answers.replaceChildren(...next.question.o.map((label, choice) => {
      const button = document.createElement('button');
      button.type = 'button';
      const text = document.createElement('span');
      text.textContent = label;
      if (isGallop) {
        const letter = document.createElement('b');
        letter.setAttribute('aria-hidden','true');
        letter.textContent = 'ABCD'[choice];
        button.append(letter);
      }
      button.append(text);
      button.onclick = () => {
        if (busy || done || Date.now() >= endsAt) return;
        window.dmAnswerAudio?.cue?.('tap');
        void play(choice);
      };
      return button;
    }));
  }

  async function showFinal(next) {
    if (done) return;
    done = true;
    clearTimeout(poll);
    notice.hidden = true;
    el.querySelector('[data-leave-panel]')?.remove();
    try {
      if (next.me) score('my', next.me);
      if (next.them) score('their', next.them);
    } catch {}
    if (isGallop) arena?.score(next.me?.correct,next.them?.correct);
    if (next.outcome === 'lose' && !isGallop) {
      el.classList.add('ld-snow-loss');
      sfx('yanlis');
      await sleep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 750);
    }
    try { stop(); } catch {}
    if (layer !== el || token() !== owner) return;
    try { applyResultState(next, who(), duel.id); } catch (e) { console.warn('[arcade] applyResultState', e); }
    try {
      result(duel, opponent, next);
    } catch (e) {
      console.warn('[arcade] result', e);
      inDuel = false;
      closeLayer();
      toast(next.outcome === 'win' ? 'Düelloyu kazandın!' : next.outcome === 'draw' ? 'Düello berabere bitti!' : 'Düelloyu kaybettin.');
    }
  }

  async function play(choice = null) {
    if (busy || done || layer !== el || token() !== owner) return;
    clearTimeout(poll);
    busy = true;
    const answering = choice != null;
    if (answering) for (const btn of answers.children) btn.disabled = true;
    let finishedNext = null;
    try {
      const args = {p_duel: duel.id};
      if (answering) Object.assign(args, {p_index: index, p_choice: choice});
      const next = await rpc('dm_duel_arcade_play', args, owner, 7000);
      if (layer !== el || token() !== owner) return;
      if (!next.ok) throw Error(next.message || 'Düelloya bağlanılıyor…');
      notice.hidden = true;
      if (next.status === 'cancelled') {
        done = true;
        stop();
        inDuel = false;
        closeLayer();
        return toast('Düello iptal edildi.');
      }
      if (isGallop && typeof next.correct === 'boolean' && Number.isInteger(next.answerIndex)) {
        const right = answers.children[next.answerIndex];
        right?.classList.add('ld-snow-correct');
        if (!next.correct) answers.children[choice]?.classList.add('ld-snow-wrong');
        notice.textContent = next.correct ? 'Doğru! Atın ilerledi.' : 'Doğru cevap: ' + (right?.querySelector('span')?.textContent || '');
        notice.hidden = false;
        sfx(next.correct ? 'dogru' : 'yanlis');
        const scores = next.status==='finished' ? [next.me,next.them] : [next.myScore,next.theirScore];
        score('my',scores[0]);score('their',scores[1]);
        arena?.score(scores[0]?.correct,scores[1]?.correct);
        await sleep(next.correct ? 560 : 1150);
        notice.hidden = true;
      }
      if (next.status === 'finished') {
        finishedNext = next;
      } else {
        if (next.opponentAway) {
          notice.textContent = opponent + ' oyundan ayrıldı! 5 sn içinde dönmezse kazanacaksın…';
          notice.hidden = false;
        }
        if (typeof next.remainingMs === 'number') {
          endsAt = Date.now() + next.remainingMs;
          paintClock();
        }
        score('my', next.myScore);
        score('their', next.theirScore);
        if (isGallop) arena?.score(next.myScore?.correct,next.theirScore?.correct);
        else if (!isFish && next.theirScore.correct > theirs) arena?.incoming();
        theirs = next.theirScore.correct;
        if (!isGallop && typeof next.correct === 'boolean') {
          answers.children[choice]?.classList.add(next.correct ? 'ld-snow-correct' : 'ld-snow-wrong');
          sfx(next.correct ? 'dogru' : 'yanlis');
          arena?.throw(0, choice, next.correct);
          await sleep(560);
        }
        if (layer === el && token() === owner) renderQuestion(next);
      }
    } catch (error) {
      if (!done) {
        notice.textContent = Date.now() >= endsAt ? 'Sonuç bekleniyor…' : 'Bağlantı kontrol ediliyor…';
        notice.hidden = false;
      }
    } finally {
      busy = false;
      if (!done && !finishedNext && layer === el && token() === owner) {
        if (Date.now() < endsAt) for (const btn of answers.children) btn.disabled = false;
        poll = setTimeout(play, 1250);
      }
    }
    if (finishedNext) await showFinal(finishedNext);
  }

  $('[data-quit]').onclick = askQuit;
  timer = setInterval(paintClock, 150);
  paintClock();
  void play();
}

/* ---------- Sonuç ---------- */
const pendingResults = new Map();
// Keep only the completed input transcript in this tab. The server replays every attempt.
const kafaBuffer='dm_kafa_pending_v1';
function rememberKafa(duel,opponent,entry){
  if(!who() || !entry) return;
  try {
    sessionStorage.setItem(kafaBuffer,JSON.stringify({id:duel.id,vsPapi:!!duel.vsPapi,
      player:who(),opponent,entry:{controls:entry.controls,jokers:entry.jokers},until:Date.now()+900000}));
  } catch {}
}
function forgetKafa(id){
  try { if(JSON.parse(sessionStorage.getItem(kafaBuffer))?.id===id)sessionStorage.removeItem(kafaBuffer); } catch {}
}
function recoverKafa(){
  if(window.dmTeacherPortalMode || document.body?.classList.contains('dm-play-session') || document.hidden||!token()||!who()||busyScreen()||inDuel||layer)return;
  let cached;
  try { cached=JSON.parse(sessionStorage.getItem(kafaBuffer)); } catch { return; }
  if(!cached)return;
  if(!(cached.until>Date.now()) || cached.player!==who()){forgetKafa(cached.id);return;}
  if(typeof cached.entry?.controls!=='string'||!Array.isArray(cached.entry?.jokers)){forgetKafa(cached.id);return;}
  if(pendingResults.has(cached.id)||!/^[a-f0-9-]{36}$/i.test(cached.id))return;
  const duel={id:cached.id,mode:'kafa',kind:'live',vsPapi:cached.vsPapi};
  inDuel=true;
  waitForResult(duel,cached.opponent,token(),{controls:cached.entry.controls,jokers:cached.entry.jokers},'<h2>Maç sonucun kontrol ediliyor…</h2>');
}

function waitForResult(duel, opponent, owner, answers, markup) {
  const wait = openLayer('ld-wait dm-dr-host', markup, () => {});
  const status = wait.querySelector('[data-dr-wait-sub]') || document.createElement('p');
  status.setAttribute('role', 'status');
  if (!status.isConnected) wait.append(status);
  const actions = document.createElement('div');
  actions.className = 'dm-dr-actions';
  actions.innerHTML = '<button type="button" class="dm-dr-secondary" data-result-retry hidden>Tekrar kontrol et</button><button type="button" class="dm-dr-secondary" data-result-leave hidden>Kaldığın yere dön</button>';
  (wait.querySelector('.dm-dr-body') || wait).append(actions);
  const retry = actions.querySelector('[data-result-retry]');
  const leave = actions.querySelector('[data-result-leave]');
  const pending = {owner, duel, opponent, wait, answers, status, retry, leave, nextCheck: 0, lastHint: 0, failures: 0};
  pendingResults.set(duel.id, pending);
  retry.onclick = () => { pending.nextCheck = 0; void checkPendingResults(); };
  leave.onclick = () => {
    if (layer !== wait) return;
    inDuel = false;
    closeLayer();
    if (pending.terminal) pendingResults.delete(duel.id);
    else pending.expiresAt = Date.now() + 300000;
  };
  void checkPendingResults();
}

function applyResultState(r, name, rewardId) {
  if (r.yo) {
    window.dmApplyRewardState?.(r.yo, name);
    if (rewardId) window.dmRewardFx?.result(r.me,'duel:'+rewardId);
    window.dmProgression?.refresh?.(true);
    document.dispatchEvent(new Event('dm:state'));
  }
  rights = null;
}

function showPendingResult() {
  if (document.hidden) return;
  for (const [id, pending] of pendingResults) {
    if (pending.owner !== token() || !pending.result) continue;
    if (layer !== pending.wait && busyScreen()) continue;
    pendingResults.delete(id);
    hideBanner();
    result(pending.duel, pending.opponent, pending.result);
    return;
  }
}

async function checkPendingResults() {
  const owner = token();
  for (const [id, pending] of pendingResults) {
    if (pending.owner !== owner) {
      pendingResults.delete(id);
      if (layer === pending.wait) { inDuel = false; closeLayer(); }
      continue;
    }
    if (pending.expiresAt && Date.now() >= pending.expiresAt && !pending.result) {
      pendingResults.delete(id);
      continue;
    }
    if (document.hidden || pending.result || pending.terminal || pending.checking || Date.now() < pending.nextCheck) continue;
    pending.checking = true;
    pending.nextCheck = Date.now() + (pending.duel.vsPapi ? 4000 : 2000);
    const submitting = !!pending.answers;
    const sendingKafa=submitting&&pending.duel.mode==='kafa';
    const r = await (sendingKafa ? submitKafaResult(owner,id,pending.answers) : rpc(submitting ? 'dm_duel_finish' : 'dm_duel_result', {
      p_duel: id, ...(submitting ? {p_answers: pending.answers} : {})
    }, owner, 4500)).catch(() => null);
    pending.checking = false;
    if (pendingResults.get(id) !== pending || token() !== owner) continue;
    if (r?.ok && r.status === 'finished') {
      if(pending.duel.mode==='kafa')forgetKafa(id);
      pending.result = r;
      if (submitting && !pending.duel.vsPapi) void lobbySend('result-ready', {id});
      applyResultState(r, who(), id);
    } else if (r?.ok && r.status === 'matched') {
      pending.answers = null;
      pending.failures = 0;
      pending.retry.hidden = true;
      pending.leave.hidden = pending.duel.mode!=='kafa';
      pending.status.textContent = pending.duel.vsPapi
        ? 'Sonucun hesaplanıyor…'
        : r.opponentAway
          ? pending.opponent + ' oyundan ayrıldı! 5 sn içinde dönmezse sen kazanacaksın…'
          : pending.opponent + ' henüz oynuyor. Bitirince sonuç ekranı otomatik açılacak.';
    } else if (r?.status === 'invalid-entry' || r?.status === 'cancelled' || r?.message === 'Düello bulunamadı.' || r?.message === 'Düello başlamadı.') {
      if(pending.duel.mode==='kafa')forgetKafa(id);
      pending.terminal = true;
      pending.status.textContent = r.message || 'Düello sona erdi.';
      pending.retry.hidden = true;
      pending.leave.hidden = false;
      if (layer !== pending.wait) pendingResults.delete(id);
    } else {
      pending.failures++;
      if(sendingKafa && pending.failures>=3)pending.nextCheck=Date.now()+Math.min(30000,pending.failures*2000);
      pending.status.textContent = r?.message || 'Bağlantı bekleniyor. Sonuç otomatik olarak tekrar kontrol edilecek.';
      pending.retry.hidden = false;
      pending.leave.hidden = pending.failures < 3;
    }
  }
  showPendingResult();
}

function result(d, opp, r) {
  inDuel = true;
  const mode = d.mode || r.mode || 'classic';
  const isRace = mode === 'race';
  const kafa = mode === 'kafa';
  const arcadeName = ARCADE_GAMES[mode];
  const win = r.outcome === 'win', draw = r.outcome === 'draw';
  const me = r.me || {}, them = r.them || {};
  const forfeitSub = r.forfeit
    ? (r.forfeitBy === 'opponent' && win
        ? opp + ' oyundan ayrıldığı için hükmen kazandın!'
        : r.forfeitBy === 'me' && !win
          ? 'Oyundan ayrıldığın için hükmen kaybettin.'
          : '')
    : '';
  const sub = forfeitSub || (kafa ? (draw?'Kafa Kupası berabere bitti.':win?'Kafa Kupası düellosunu kazandın!':'Kafa Kupası düellosunu rakibin kazandı.') : isRace
    ? (win ? (me.finished ? 'Bitiş çizgisine ilk sen ulaştın!' : opp + ' geride kaldı!') : draw ? 'Aynı anda bitiş çizgisinden geçtiniz!' : (opp === 'Papi' ? 'Papi yarışı önde bitirdi. Rövanş seni bekliyor!' : opp + ' bitişe önce ulaştı. Rövanş seni bekliyor!'))
    : (win ? (Number(them.hp) === 0 ? 'Nakavt! ' : '') + opp + ' yenildi.' : draw ? 'Başa baş bir mücadele! Rövanşta öne geçebilirsin.' : (opp === 'Papi' ? 'Papi bu kez kazandı. Rövanş seni bekliyor!' : opp + ' bu kez kazandı. Rövanş seni bekliyor!')));
  const total = Number(me.total) || d.questions?.length || 10;
  const avg = !arcadeName && me.correct ? (Number(me.ms || 0) / Math.max(1, Number(me.correct)) / 1000).toFixed(1) + ' sn' : '';
  const myDetail = kafa ? 'Gol farkı '+Number(me.difference||0) : `${Number(me.correct || 0)}/${arcadeName ? Number(me.total || 0) : total} doğru` + (avg ? ` · ${avg}` : '') + (mode==='gallop' ? ` · ${Number(me.errors||0)} yanlış` : '');
  const theirDetail = kafa ? 'Gol farkı '+Number(them.difference||0) : typeof them.correct === 'number' ? `${Number(them.correct)}/${arcadeName ? Number(them.total || 0) : total} doğru` + (mode==='gallop' ? ` · ${Number(them.errors||0)} yanlış` : '') : '';
  const markup = window.dmDuelResult
    ? window.dmDuelResult.markup({
        outcome: win ? 'win' : draw ? 'draw' : 'lose',
        gameBadge: arcadeName ? arcadeName : isRace ? '💬 Cümle Yarışı' : '⚔️ Canlı Düello',
        meta: kafa ? '40 saniye' : arcadeName ? '45 saniye' : total + ' Soru',
        subtitle: sub,
        myName: who() || 'Sen',
        opponentName: opp || (d.vsPapi ? 'Papi' : 'Rakibin'),
        myScore: kafa ? `${Number(me.goals||0)} – ${Number(me.conceded||0)}` : arcadeName ? `${Number(me.correct || 0)} Doğru` : isRace ? `${Number(me.score ?? me.damage ?? 0)} Puan` : `${Number(me.hp ?? 0)} Can`,
        theirScore: kafa ? `${Number(them.goals||0)} – ${Number(them.conceded||0)}` : arcadeName ? `${Number(them.correct || 0)} Doğru` : isRace ? `${Number(them.score ?? them.damage ?? 0)} Puan` : `${Number(them.hp ?? 0)} Can`,
        myDetail,
        theirDetail,
        xp: Number(me.xp || 0),
        gold: Number(me.gold || 0),
        noRewardNote: 'Kazanırsan 300 XP + 50 altın kazanırsın!',
        againLabel: d.kind === 'papi' ? '🔄 Papi ile Rövanş' : '🔄 Tekrar Oyna',
        closeLabel: (document.getElementById('dmDuelHome') && !document.getElementById('dmDuelHome').hidden) ? 'Düelloya Dön' : 'Kaldığın Yere Dön'
      })
    : `<h2 class="ld-title">${win ? 'KAZANDIN!' : draw ? 'BERABERE!' : 'KAYBETTİN!'}</h2><p class="ld-sub">${esc(sub)}</p><button type="button" class="ld-primary" data-again>Tekrar Oyna</button><button type="button" class="ld-ghost" data-close>Düelloya Dön</button>`;
  const el = openLayer('ld-result dm-dr-host' + (win ? ' ld-win' : ''), markup, () => done());
  const owner = token();
  const getCredit = async () => {
    for(let attempt=0;attempt<3&&owner===token();attempt++){
      try{const credit=await rpc('dm_team_duel_credit',{p_duel:d.id},owner);if(credit?.ok)return credit;}catch{}
      if(attempt<2)await new Promise(resolve=>setTimeout(resolve,450*(attempt+1)));
    }
    return null;
  };
  const creditRequest = window.dmTeam ? getCredit() : Promise.resolve({enrolled:false});
  void creditRequest.then(credit=>{
    if(owner!==token()||!credit?.enrolled)return;
    window.dmTeam.refreshScores();
    if(!credit.points){if(el.isConnected)toast('Takım puanı için bu oyunun hedefi tamamlanmalı.');return;}
    if(!el.isConnected)return;
    window.dmDuelResult?.applyTeamPoints(el, credit.points);
  });
  if (!arcadeName || win || draw) sfx(win ? 'kombo' : draw ? 'dogru' : 'yanlis');
  function done() { inDuel = false; closeLayer(); inboxAfter = 0; void checkInbox(); }
  el.querySelector('[data-close]').onclick = done;
  el.querySelector('[data-again]').onclick = async event => {
    const button=event.currentTarget;
    button.disabled=true;
    const credit=await creditRequest || await getCredit();
    if (!el.isConnected || owner!==token()) return;
    if (!credit) {
      button.disabled=false;
      return toast('Takım bilgisi doğrulanamadı. Tekrar dene.');
    }
    inDuel=false;
    closeLayer();
    const options={team:credit.enrolled===true,mode};
    if(kafa&&d.vsPapi)return startLive(options);
    if(d.kind==='papi')return startPapi(options);
    return opp&&opp!=='Rakibin'?invite(opp,options):startLive(options);
  };
}

/* ---------- Başlatma ---------- */
function boot() {
  recoverKafa();
  void checkPendingResults();
  if (token()) { ensureLobby(); void checkInbox(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { dropLobby(); hideBanner(); } else {
  for (const pending of pendingResults.values()) pending.nextCheck = 0;
  boot();
} });
document.addEventListener('dm:login', () => { rights = null; dropLobby(); setTimeout(boot, 1500); });
window.addEventListener('online', () => {
  for (const pending of pendingResults.values()) pending.nextCheck = 0;
  void checkPendingResults();
});
setInterval(() => { if (pendingResults.size) void checkPendingResults(); }, 2000);
setInterval(() => { if (document.hidden) return; if (lobbyOwner && lobbyOwner !== token()) { dropLobby(); rights = null; } boot(); }, 10000);
setTimeout(boot, 4000);

async function openResult(id) {
  if (busyScreen()) return false;
  const owner = token();
  const pending = pendingResults.get(id);
  try {
    const r = pending?.owner === owner && pending.result
      ? pending.result
      : await rpc('dm_duel_result', {p_duel: id}, owner);
    if (token() !== owner || busyScreen()) return false;
    if (!r.ok || r.status !== 'finished') {
      toast(r.message || 'Sonuç henüz hazır değil.');
      return false;
    }
    if (pending?.owner === owner) {
      pendingResults.delete(id);
    }
    if (!pending?.result) applyResultState(r, who(), pending?.owner === owner ? id : undefined);
    hideBanner();
    result(pending?.duel || r, pending?.opponent || r.opponent || 'Rakibin', r);
    return true;
  } catch (e) { toast(e.message); return false; }
}
async function openInvite(id) {
  if (inDuel || inviteBlocked()) return false;
  const owner = token();
  try {
    const r = await rpc('dm_duel_inbox');
    if (token() !== owner || inDuel) return false;
    if (showProfileIssue(r,owner)) return true;
    if (r?.ok && r.offer?.id === id && r.offer.leftMs > 500) {
      seenOffers.delete(id);
      hideBanner();
      showBanner({...r.offer,at:Date.now(),deadline:Date.now()+r.offer.leftMs});
      return !!banner;
    }
    if (r?.raceOffer?.id === id) hideBanner();
    if (await window.dmWordRace?.openInvite?.(id)) return true;
    if (await window.dmSapanDuel?.openInvite(id)) return true;
    toast('Bu davetin süresi dolmuş. İstersen yeniden davet gönderebilirsin.');
  } catch (e) { toast(e.message); }
  return false;
}
window.dmLiveDuel = {startLive, startPapi, invite, status, paywall};
Object.assign(window.dmLiveDuel,{openResult,openInvite,raceBridge:{connected:()=>lobbyReady && lobbyOwner===token(),rpc,keepaliveRpc,token,who,toast,adAvailable,makeInvite,inviteBlocked,explainStudentSession,studentSessionIssue,isSessionError,requestError,showProfileIssue,send:lobbySend,busy:() => !!layer || inDuel}});
})();
