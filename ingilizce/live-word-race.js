/* Kelime Yarışı: main application UI, shared duel lobby, and authenticated race RPC. */
(() => {
'use strict';
if (window.dmWordRace) return;
const origin = location.origin;
const gameURL = new URL('kelime-yarisi/index.html?v=20261129-team-race-art-20261202-pist',document.currentScript.src);
const SEARCH_SECONDS = 10;
const INVITE_SECONDS = 30;
const duel = window.dmLiveDuel.raceBridge;
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const token = duel.token;
const active = session => current === session && session.owner === token();
const call = (op,id,data,owner = token()) => duel.rpc('dm_word_race',{p_op:op,p_race:id || null,p_data:data || {}},owner,8000);
const isId = id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
let current;
let invitation;
const seen = new Map();
const adOffers = new Map();

function releaseInvite(session) {
  if (!session.inviteHold) return;
  const id = session.inviteHold;
  session.inviteHold = null;
  void call('hold-release',id,null,session.owner).catch(() => {});
}

function close(session = current) {
  if (!session || session !== current) return;
  current = null;
  session.presenceStop?.();
  session.presenceStop = null;
  releaseInvite(session);
  clearInterval(session.clock);
  clearTimeout(session.frameTimer);
  window.dmViewHistory?.leave?.(session.el);
  session.el.remove();
  if (!document.querySelector('.ld-layer')) document.documentElement.classList.remove('ld-open');
}

function finishStop(session) {
  if (session.finished && !session.result && session.lanes) duel.toast('Sonucun arka planda doğrulanıyor.');
  const forfeitingLive = !session.seeking && !session.finished && session.id && session.match?.mode === 'live';
  close(session);
  if (session.seeking && session.id) void call('cancel',session.id,null,session.owner).catch(() => {});
  else if (forfeitingLive) void call('cancel',session.id,null,session.owner).catch(() => {});
}

function stop(session) {
  if (!active(session)) return close(session);
  if (session.openingMatch) return;
  if (session.frame && !session.finished) {
    if (window.dmConfirmGameExit) {
      window.dmConfirmGameExit({ title: 'Yarıştan çık?', message: 'Çıkarsan bu yarış turu sona erecek.', onExit: () => finishStop(session) });
      return;
    }
    if (!window.confirm('Yarıştan çıkmak istiyor musun?')) return;
  }
  finishStop(session);
}

function layer() {
  dismissInvite();
  const el = document.createElement('section');
  el.className = 'ld-layer dm-race-layer';
  el.classList.toggle('dm-race-ios', window.dmIosUygulama === true || window.Capacitor?.getPlatform?.() === 'ios');
  el.setAttribute('role','dialog');
  el.setAttribute('aria-modal','true');
  el.setAttribute('aria-label','Canlı Kelime Yarışı');
  const session = {owner:token(),el};
  current = session;
  document.body.append(el);
  document.documentElement.classList.add('ld-open');
  window.dmViewHistory?.track?.(el,{close:() => stop(session)});
  return session;
}

function panel(session,title,message,searchSeconds = 0) {
  session.el.classList.toggle('dm-match-wait',searchSeconds > 0);
  if (searchSeconds > 0) {
    const board = window.dmMatchScoreboard;
    session.el.innerHTML = board.markup('race',searchSeconds,session.target,title,message);
    session.board = board.bind(session.el,duel.who(),session.target,() => stop(session));
  } else {
    session.board = null;
    session.el.innerHTML = '<div class="dm-race-panel"><span class="dm-race-label">KELİME YARIŞI</span><h2></h2><strong data-timer hidden></strong><p role="status" data-status></p><div data-actions></div></div>';
  }
  session.el.querySelector('h2').textContent = title;
  note(session,message);
  return session.el.querySelector('[data-actions]');
}

function button(container,label,handler,style = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.className = 'dm-race-action '+style;
  b.onclick = handler;
  container.append(b);
  return b;
}
function note(session,text) {
  const status = session.el.querySelector('[data-status]');
  if (!status) return;
  status.textContent = text;

}
function sendFrame(session,type,data) {
  session.frame?.contentWindow?.postMessage({type:'dm-race:'+type,...data},origin);
}

function advertsAvailable() {
  return duel.adAvailable();
}
function paywall(session,mode,retry) {
  const name = mode === 'papi' ? 'Papi ile yarış' : 'Canlı Yarış';
  const actions = panel(session,'Bir yarış daha?',name+' için bugünkü ücretsiz hakkını kullandın.');
  const key = session.owner+'|'+mode;
  const ad = button(actions,'Ücretsiz Reklam İzle ve Oyna',async () => {
    if (!active(session)) return;
    ad.disabled = true;
    try {
      let offer = adOffers.get(key);
      if (!offer) {
        note(session,'Reklam hazırlanıyor…');
        const p = await call('ad-prepare',null,{mode},session.owner);
        if (!p.ok) throw duel.requestError(p, 'Reklam hazırlanamadı.');
        if (!active(session)) return;
        if (p.claimed) return retry();
        if (session.inviteHold) {
          const hold = await call('hold-watch',session.inviteHold,{offerId:p.offerId},session.owner);
          if (!hold.ok) throw duel.requestError(hold, 'Bu yarış daveti sona erdi.');
          if (!active(session)) return;
        }
        const result = await window.dmAndroidAds.show('energy').catch(() => null);
        if (result?.test || result?.completed === false) {
          releaseInvite(session);
          throw Error('Bu reklam yeni yarış hakkı kazandırmadı.');
        }
        if (typeof result?.energy === 'number') {
          window.genelEnerjiKalan = result.energy;
          window.headerEnerjiGoster?.(result.energy,window.genelEnerjiMax || 25);
        }
        offer = p.offerId;
        adOffers.set(key,offer);
      }
      note(session,'Reklam ödülü doğrulanıyor…');
      const until = Date.now()+16000;
      do {
        const proof = await call('ad-redeem',offer,{mode},session.owner);
        if (!proof.ok) {
          adOffers.delete(key);
          throw duel.requestError(proof, 'Reklam ödülü doğrulanamadı.');
        }
        if (proof.claimed) {
          adOffers.delete(key);
          if (active(session)) retry();
          return;
        }
        if (!active(session)) return;
        await sleep(1600);
      } while (Date.now()<until);
      note(session,'Reklam ödülü henüz doğrulanmadı. Birazdan tekrar kontrol edebilirsin.');
      ad.textContent = 'Reklam Hakkımı Kontrol Et';
      button(actions,'Yeni Reklam İzle',() => {
        adOffers.delete(key);
        paywall(session,mode,retry);
      },'secondary');
    } catch (error) {
      if (!active(session)) return;
      if (duel.showProfileIssue(error,session.owner)) close(session);
      else note(session,error.message);
    } finally { if (active(session)) ad.disabled = false; }
  });
  if (!advertsAvailable() && !adOffers.has(key)) {
    ad.disabled = true;
    releaseInvite(session);
    note(session,name+' hakkın bitti. Ödüllü reklam desteklenen mobil uygulamalarda kullanılabilir.');
  } else if (adOffers.has(key)) ad.textContent = 'Reklam Hakkımı Kontrol Et';
  button(actions,'Premium Pro ile Sınırsız Oyna',() => {
    close(session);
    if (window.DMSatis?.planlar) window.DMSatis.planlar('kelime-yarisi','premium_pro');
    else window.dmAndroidBilling?.open?.('kelime-yarisi');
  },'premium');
  if (mode === 'live') button(actions,'Papi ile Yarış',() => { const options={team:session.team}; close(session); void start('papi',null,null,null,options); },'secondary');
  button(actions,'Kapat',() => close(session),'secondary');
}

function frameFailed(session,frame) {
  if (!active(session) || session.frame !== frame) return;
  clearTimeout(session.frameTimer);
  const wasReady = session.ready;
  frame.remove();
  session.frame = null;
  if (!wasReady && !session.canvasOnly) return scheduleFrame(session,session.match,true);
  session.el.classList.remove('dm-race-playing');
  const actions = panel(session,'Pist yüklenemedi','Pisti hafif çizim moduyla tekrar açabilirsin.');
  button(actions,'Tekrar yükle',() => scheduleFrame(session,session.match,true));
  button(actions,'Kapat',() => close(session),'secondary');
}

function scheduleFrame(session,match,canvasOnly = false) {
  clearTimeout(session.frameTimer);
  clearInterval(session.clock);
  session.match = match;
  session.id = match.id;
  session.seeking = false;
  session.inviteHold = null;
  if (match.mode === 'live') {
    if (!session.acceptCue) window.dmAnswerAudio?.cue?.('raceAccept');
    session.acceptCue = true;
    if (!session.announcedMatch) {
      session.announcedMatch = true;
      void duel.send('race-matched',{id:match.id});
    }
  }
  session.openingMatch = false;
  session.el.classList.remove('dm-match-wait');
  session.el.classList.add('dm-race-playing');
  session.el.replaceChildren();
  const frame = document.createElement('iframe');
  frame.title = '3D Kelime Yarışı';
  frame.allow = 'autoplay';
  const url = new URL(gameURL);
  if (canvasOnly) url.searchParams.set('renderer','canvas');
  frame.src = url.href;
  session.ready = false;
  session.canvasOnly = canvasOnly;
  session.frame = frame;
  frame.onerror = () => frameFailed(session,frame);
  session.frameTimer = setTimeout(() => {
    if (!session.ready) frameFailed(session,frame);
  },12000);
  session.el.append(frame);
  if (match.mode === 'live' && session.id) startRacePresence(session, match);
}

function startRacePresence(session, match) {
  session.presenceStop?.();
  let stopped = false, busy = false, lastAway = false;
  const sendAway = () => {
    if (stopped || session.finished) return;
    duel.keepaliveRpc?.('dm_word_race', {p_op:'presence', p_race:session.id, p_data:{away:true}}, session.owner);
  };
  const ping = async () => {
    if (stopped || busy || document.hidden || !active(session) || session.finished) return;
    busy = true;
    try {
      const d = await call('presence', session.id, {away:false}, session.owner);
      if (stopped || !active(session) || session.finished) return;
      if (d?.ok && d.state === 'finished') {
        session.finished = true;
        stopPresence();
        await presentRaceResult(session, d);
        return;
      }
      const away = !!d?.opponentAway;
      if (away !== lastAway) {
        lastAway = away;
        if (away) duel.toast((match.opponent || 'Rakibin') + ' oyundan ayrıldı! 5 sn içinde dönmezse kazanacaksın…');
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
  const tick = setInterval(() => { void ping(); }, 2000);
  void ping();
  function stopPresence() {
    if (stopped) return;
    stopped = true;
    clearInterval(tick);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', onUnload);
    window.removeEventListener('beforeunload', onUnload);
  }
  session.presenceStop = stopPresence;
}

async function showMatch(session,match) {
  if (match.mode === 'live' && match.opponent && session.board) {
    clearInterval(session.clock);
    session.seeking = false;
    session.openingMatch = true;
    if (!session.acceptCue) window.dmAnswerAudio?.cue?.('raceAccept');
    session.acceptCue = true;
    session.board.opponent(match.opponent,'Rakip');
    session.board.loadRival(duel.rpc,'race',match.id,match.opponent);
    session.board.clock.parentElement.hidden = true;
    session.board.phase('Eşleşti','Rakip bulundu!','Yarış birazdan başlıyor.');
    for (const control of session.el.querySelectorAll('[data-match-close],[data-match-cancel]')) control.disabled = true;
    const lead = Date.parse(match.startAt)-Date.parse(match.serverNow);
    await sleep(Math.min(950,Math.max(0,(lead || 0)-2500)));
    if (!active(session)) return close(session);
  }
  scheduleFrame(session,match);
}

function startSearchClock(session,deadline,duration) {
  clearInterval(session.clock);
  const paint = (audible) => {
    if (!active(session) || !session.seeking) { clearInterval(session.clock); return; }
    const left = Math.max(0,Math.ceil((deadline-Date.now())/1000));
    session.board?.progress(left,duration,audible);
    if (!left) clearInterval(session.clock);
  };
  session.clock = setInterval(() => paint(true),180);
  paint(false);
}

const localDeadline = (datetime,serverNow) => Date.now()+Math.max(0,Date.parse(datetime)-Date.parse(serverNow));

function showHold(session,hold,next) {
  const name = hold.name || session.target || 'Rakibin';
  if (session.holdPhase === hold.phase) return;
  session.holdPhase = hold.phase;
  session.board?.opponent(name,'Davetli');
  session.board?.loadRival(duel.rpc,'race',session.id,name);
  if (hold.phase === 'declined' || hold.phase === 'incomplete') {
    clearInterval(session.clock);
    session.board.clock.parentElement.hidden = true;
    session.board.phase('Davet sona erdi',name+(hold.phase==='incomplete'?' reklamı tamamlamadı':' yarıştan vazgeçti'),'Yeni bir davet gönderebilirsin.');
    return;
  }
  if (!session.acceptCue) window.dmAnswerAudio?.cue?.('raceAccept');
  session.acceptCue = true;
  const end = localDeadline(hold.until,next.serverNow);
  session.deadline = end;
  if (hold.phase === 'advertising') {
    session.board.phase('Reklam izleniyor',name+' reklam izliyor…','Reklam tamamlanınca yarış otomatik başlayacak.');
    startSearchClock(session,localDeadline(hold.adUntil,next.serverNow),45);
  } else if (hold.phase === 'verifying') {
    session.board.phase('Doğrulama','Reklam sonucu bekleniyor…','Hak doğrulanınca yarış başlayacak.');
    startSearchClock(session,end,15);
  } else {
    session.board.phase('Davet kabul edildi',name+' kabul etti!','Rakibin hazırlanıyor.');
    startSearchClock(session,end,20);
  }
}

async function poll(session) {
  while (active(session) && session.seeking) {
    const left = Math.max(0,Math.ceil((session.deadline-Date.now())/1000));
    if (Date.now()<session.pollAt) { await sleep(180); continue; }
    try {
      session.pollAt = Date.now()+2500;
      const next = await call('poll',session.id,null,session.owner);
      if (!active(session)) return;
      if (next.state === 'running') return showMatch(session,next);
      if (next.state === 'cancelled') {
        if (!session.target && !session.holdPhase) {
          note(session,'Rakip bulunamadı. Papi piste çıkıyor…');
          session.seeking = false;
          return start('papi',null,session);
        }
        return close(session);
      }
      if (next.inviteHold) {
        showHold(session,next.inviteHold,next);
        if (['declined','incomplete'].includes(next.inviteHold.phase)) return;
        continue;
      }
      if (left === 0) {
        note(session,'Rakip bulunamadı. Papi piste çıkıyor…');
        session.seeking = false;
        const oldId = session.id;
        session.id = null;
        if (oldId) void call('cancel', oldId, null, session.owner).catch(() => {});
        return start('papi', null, session);
      }
    } catch (error) {
      if (!active(session)) return;
      note(session,error.message);
      if (session.deadline+17000<Date.now()) {
        session.seeking = false;
        const actions = panel(session,'Bağlantı kesildi','Yarış hakkın duruyor. Yeniden rakip arayabilirsin.');
        button(actions,'Yeniden dene',() => start(session.target ? 'challenge' : 'search',null,session,session.target));
        button(actions,'Kapat',() => close(session),'secondary');
        return;
      }
      await sleep(1600);
    }
  }
}

async function start(op = 'search',id = null,session = null,target = null,options = {}) {
  if (!session) {
    if (current || duel.busy() || window.dmSapanDuel?.busy()) return;
    if (!token()) return duel.toast('Kelime Yarışı için öğrenci hesabına giriş yap.');
    if (op === 'search') window.dmAnswerAudio?.raceRev?.();
    session = layer();
    session.team = options.team === true;
  }
  if (!active(session) || session.requesting) return;
  session.target = target;
  session.holdPhase = null;
  const searchSeconds = op === 'challenge' ? INVITE_SECONDS : op === 'search' ? SEARCH_SECONDS : 0;
  const actions = panel(session,op === 'papi' ? 'Papi piste çıkıyor' : target ? target+' bekleniyor' : 'Rakip aranıyor','Bağlantı kuruluyor…',searchSeconds);
  if (!searchSeconds) button(actions,'Vazgeç',() => stop(session),'secondary');
  session.requesting = true;
  try {
    let response;
    if (session.team) {
      const ticket = await window.dmTeam.ticket('duel');
      if (!active(session)) return;
      response = await duel.rpc('dm_team_word_race_start',{
        p_ticket:ticket,p_op:op,p_race:id,p_data:target ? {target} : {}
      },session.owner,8000);
    } else {
      response = await call(op,id,target ? {target} : null,session.owner);
    }
    if (!active(session)) {
      if (response.state === 'seeking') void call('cancel',response.id,null,session.owner).catch(() => {});
      if (response.hold) void call('hold-release',response.id,null,session.owner).catch(() => {});
      return;
    }
    if (response.paywall) {
      if (response.hold) session.inviteHold = response.id;
      return paywall(session,response.mode,() => start(op,id,session,target));
    }
    if (response.papiAvailable) {
      const options = panel(session,'Canlı Yarış kapalı',response.message);
      button(options,'Papi ile Yarış',() => start('papi',null,session));
      button(options,'Kapat',() => close(session),'secondary');
      return;
    }
    if (!response.ok) throw duel.requestError(response, 'Yarış başlatılamadı.');
    if (response.state === 'running') return showMatch(session,response);
    if (response.state !== 'seeking') throw Error('Yarış başlatılamadı.');
    session.id = response.id;
    session.target = target;
    session.seeking = true;
    session.deadline = op === 'search'
      ? Math.min(localDeadline(response.deadline,response.serverNow), Date.now() + SEARCH_SECONDS * 1000)
      : localDeadline(response.deadline,response.serverNow);
    session.pollAt = Date.now()+2100;
    session.board?.loadRival(duel.rpc,'race',response.id,target);
    startSearchClock(session,session.deadline,searchSeconds);
    note(session,'Süre dolarsa Papi ile yarışacaksın.');
    void duel.send('race-seek',{id:response.id});
    void poll(session);
  } catch (error) {
    if (!active(session)) return;
    if (duel.showProfileIssue(error,session.owner)) return close(session);
    const options = panel(session,'Yarış hazır değil',error.message);
    button(options,'Tekrar dene',() => start(op,id,session,target));
    button(options,'Kapat',() => close(session),'secondary');
  } finally { session.requesting = false; }
}

function dismissInvite() {
  if (!invitation) return;
  clearInterval(invitation.timer);
  invitation.el.remove();
  invitation = null;
}
function showOffer(offer) {
  const id = offer?.id;
  if (!isId(id) || !(offer.remainingMs>250) || current || invitation || duel.busy() || document.querySelector('.dm-top-game-invite') || duel.inviteBlocked() || !token()) return false;
  const now = Date.now();
  for (const [key,expiry] of seen) if (expiry<now) seen.delete(key);
  if (seen.has(id)) return false;
  const until = now+Math.min(INVITE_SECONDS*1000,offer.remainingMs);
  seen.set(id,until+3000);
  const {el,update} = duel.makeInvite({
    title:'Canlı Kelime Yarışı daveti',message:(offer.name || 'Bir oyuncu')+' seni yarışa çağırıyor.',
    until,cue:'raceInvite',accept:()=>{dismissInvite();void start('accept',id);},decline:dismissInvite
  });
  el.classList.add('dm-race-invite');
  const paint = () => {
    if (until<=Date.now() || duel.inviteBlocked()) dismissInvite();
    else update();
  };
  invitation = {id,el,timer:setInterval(paint,250)};
  paint();
  return true;
}

async function openInvite(id) {
  if (!isId(id) || !token()) return false;
  const owner = token();
  const r = await call('invite',id,null,owner);
  if (token() !== owner) return false;
  if (duel.showProfileIssue(r,owner)) return true;
  if (r.offer?.id !== id || !r.offer.targeted) return false;
  if (invitation?.id === id) return true;
  if (current || duel.busy() || window.dmSapanDuel?.busy()) {
    duel.toast('Yarış davetini görmek için açık oyunu kapat.');
    return true;
  }
  dismissInvite();
  seen.delete(id);
  return showOffer(r.offer);
}

const CHALLENGE_GAMES = [
  { mode: 'duel', label: 'Canlı Quiz', full: 'Canlı Quiz', art: 'friends-assets/duel-shelf/quiz.webp', glyph: '?' },
  { mode: 'race', label: 'Canlı Yarış', full: 'Canlı Yarış', art: 'friends-assets/duel-shelf/race.webp', glyph: '🏎️' },
  { mode: 'sapan', label: 'Sapan', full: 'Sapan Düellosu', art: 'friends-assets/duel-shelf/sapan.webp', glyph: 'Y' },
  { mode: 'sentence-race', label: 'Ralli Yap', full: 'Ralli Yap', art: 'friends-assets/duel-shelf/rally.webp', glyph: '🏁' },
  { mode: 'snow', label: 'Kartopu', full: 'Papi Kartopu Düellosu', art: 'friends-assets/duel-shelf/snow.webp', glyph: '❄️' },
  { mode: 'fish', label: 'Balık', full: 'Papi Balık Düellosu', art: 'friends-assets/duel-shelf/fish.webp', glyph: '🐟' },
  { mode: 'gallop', label: 'Dörtnala', full: 'Papi Dörtnala Düellosu', art: 'friends-assets/duel-shelf/gallop.webp', glyph: '🏇' },
  { mode: 'kafa', label: 'Kafa Kupası', full: 'Papi Kafa Kupası Düellosu', art: 'friends-assets/duel-shelf/kafa.webp', glyph: '⚽' },
];

function makeOrbOption(game, onClick) {
  const option = document.createElement('button');
  option.type = 'button';
  option.className = 'dm-chooser-orb-btn';
  option.dataset.mode = game.mode;
  option.setAttribute('aria-label', game.full);
  option.title = game.full;
  const wrap = document.createElement('span');
  wrap.className = 'dm-chooser-orb';
  wrap.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.alt = '';
  img.src = game.art;
  img.addEventListener('error', () => { img.remove(); wrap.textContent = game.glyph; }, { once: true });
  wrap.append(img);
  const label = document.createElement('b');
  label.textContent = game.label;
  option.append(wrap, label);
  option.onclick = onClick;
  return option;
}

function chooseTarget(target) {
  if (!target || current || duel.busy() || window.dmSapanDuel?.busy() || !token()) return;
  const session = layer();
  const actions = panel(session,'Davet türünü seç',target+' adlı oyuncuya hangi oyunda meydan okumak istiyorsun?');
  if(document.querySelector('#tab-meduakis.active.fr-ranking-view .dm-r66'))session.el.classList.add('r66-target');
  const select = send => {
    if (!active(session)) return;
    if(session.el.classList.contains('r66-target'))window.dmLeagueUI?.closeRankingSheet?.();
    close(session);
    void send();
  };
  const grid = document.createElement('div');
  grid.className = 'dm-duel-chooser-options dm-duel-target-grid';
  for (const game of CHALLENGE_GAMES) {
    grid.append(makeOrbOption(game, () => {
      if (game.mode === 'race') select(() => start('challenge',null,null,target));
      else if (game.mode === 'sapan') select(() => window.dmSapanDuel?.invite(target));
      else if (game.mode === 'sentence-race') select(() => window.dmLiveDuel.invite(target,{mode:'race'}));
      else if (game.mode === 'duel') select(() => window.dmLiveDuel.invite(target));
      else select(() => window.dmLiveDuel.invite(target,{mode:game.mode}));
    }));
  }
  actions.append(grid);
  button(actions,'Vazgeç',() => close(session),'secondary');
}

let chooser = null;
function closeChooser(restoreFocus=false) {
  if (!chooser) return;
  const {el,anchor,listeners} = chooser;
  chooser = null;
  listeners.abort();
  anchor.setAttribute('aria-expanded','false');
  anchor.removeAttribute('aria-controls');
  el.remove();
  if (restoreFocus && anchor.isConnected) anchor.focus({preventScroll:true});
}

function choose(kind,anchor) {
  if (current || duel.busy() || window.dmSapanDuel?.busy() || !anchor?.isConnected) return;
  const wasOpen = chooser?.anchor === anchor;
  closeChooser();
  if (wasOpen) return;

  const title = kind === 'papi' ? 'Papi’ye Karşı Meydan Oku' : 'Arkadaşına Meydan Oku';
  const el = document.createElement('section');
  el.className = 'dm-duel-chooser dm-duel-chooser-orbs';
  el.id = 'dmDuelChallengeChooser';
  el.setAttribute('role','dialog');
  el.setAttribute('aria-labelledby','dmDuelChallengeTitle');
  el.innerHTML = '<header><span class="dm-duel-chooser-badge" aria-hidden="true"></span><h2 id="dmDuelChallengeTitle"></h2><button type="button" class="dm-chooser-close" aria-label="Kapat">×</button></header><div class="dm-duel-chooser-options"></div>';
  el.querySelector('h2').textContent = title;
  el.querySelector('.dm-duel-chooser-badge').textContent = kind === 'papi' ? '🦜' : '👥';
  el.querySelector('.dm-chooser-close').onclick = () => closeChooser(true);
  const choices = el.querySelector('.dm-duel-chooser-options');
  const listeners = new AbortController();
  const {signal} = listeners;
  chooser = {el,anchor,listeners};
  document.body.append(el);
  anchor.setAttribute('aria-controls',el.id);
  anchor.setAttribute('aria-expanded','true');

  function select(mode) {
    closeChooser();
    if (kind === 'papi') {
      if (mode === 'sapan') window.dmSapanDuel?.startPapi();
      else if (mode === 'race') void start('papi');
      else if (mode === 'sentence-race') void window.dmLiveDuel?.startPapi?.({mode:'race'});
      else if (mode === 'duel') void window.dmLiveDuel?.startPapi?.();
      else void window.dmLiveDuel?.startPapi?.({mode});
    } else if (mode === 'sapan') window.dmSapanDuel?.choose(anchor);
    else if (mode === 'sentence-race') window.dmFriends?.chooseDuelFriend?.(anchor,name => window.dmLiveDuel?.invite?.(name,{mode:'race'}));
    else if (mode === 'race') window.dmFriends?.chooseDuelFriend?.(anchor,name => start('challenge',null,null,name));
    else if (mode === 'duel') window.dmFriends?.chooseDuelFriend?.(anchor);
    else window.dmFriends?.chooseDuelFriend?.(anchor,name => window.dmLiveDuel?.invite?.(name,{mode}));
  }
  for (const game of CHALLENGE_GAMES) {
    choices.append(makeOrbOption(game, () => select(game.mode)));
  }

  function position() {
    const r = anchor.getBoundingClientRect();
    if (!r.width || !r.height) { closeChooser(); return; }
    const width = el.offsetWidth, height = el.offsetHeight, middle = r.left+r.width/2;
    const left = Math.max(12,Math.min(innerWidth-width-12,middle-width/2));
    const below = r.top < height+22 && innerHeight-r.bottom>r.top;
    const top = below ? r.bottom+12 : r.top-height-12;
    el.classList.toggle('is-below',below);
    el.style.left = left+'px';
    el.style.top = Math.max(8,Math.min(innerHeight-height-8,top))+'px';
    el.style.setProperty('--chooser-arrow',Math.max(19,Math.min(width-19,middle-left))+'px');
  }
  position();
  choices.firstElementChild.focus({preventScroll:true});
  document.addEventListener('pointerdown',e=>{if(!el.contains(e.target)&&!anchor.contains(e.target))closeChooser();},{capture:true,signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeChooser(true);}},{capture:true,signal});
  window.addEventListener('resize',position,{signal});
  window.addEventListener('scroll',position,{capture:true,signal});
  document.addEventListener('dm:duel-home-close',()=>closeChooser(),{signal});
  document.addEventListener('dm:logout',()=>closeChooser(),{signal});
}

async function presentRaceResult(session, d) {
  session.result = d;
  if (session.team) {
    const credit = await duel.rpc('dm_team_duel_credit',{p_duel:session.id},session.owner,8000).catch(() => null);
    if (token() !== session.owner) return;
    d.teamPoints = Number(credit?.points) || 0;
    if (d.teamPoints) window.dmTeam?.refreshScores?.();
  }
  if (d.yo) {
    window.dmApplyRewardState?.(d.yo,duel.who());
    window.dmRewardFx?.result(d,'race:'+session.id);
    window.dmProgression?.refresh?.(true);
    document.dispatchEvent(new Event('dm:state'));
  }
  if (active(session)) {
    if (window.dmDuelResult) {
      const wasPapi = session.match?.mode === 'papi' || d.opponent === 'Papi';
      const wasTeam = !!session.team;
      const myDist = Math.round(Number(d.me?.distance ?? d.me?.score ?? 0));
      const theirDist = Math.round(Number(d.them?.distance ?? d.them?.score ?? 0));
      const myCorr = typeof d.me?.correct === 'number' ? d.me.correct + ' doğru' : '';
      const theirCorr = typeof d.them?.correct === 'number' ? d.them.correct + ' doğru' : '';
      const oppName = d.opponent || (wasPapi ? 'Papi' : 'Rakibin');
      const subtitle = d.forfeit
        ? (d.forfeitBy === 'opponent' && d.outcome === 'win'
            ? oppName + ' oyundan ayrıldığı için hükmen kazandın!'
            : d.forfeitBy === 'me' && d.outcome !== 'win'
              ? 'Oyundan ayrıldığın için hükmen kaybettin.'
              : undefined)
        : undefined;
      close(session);
      window.dmDuelResult.open({
        outcome: d.outcome === 'win' ? 'win' : d.outcome === 'draw' ? 'draw' : 'lose',
        gameBadge: '🏁 Kelime Yarışı',
        meta: wasPapi ? 'Papi Yarışı' : 'Canlı Yarış',
        ...(subtitle ? { subtitle } : {}),
        myName: duel.who() || 'Sen',
        opponentName: oppName,
        myScore: myDist + ' m',
        theirScore: theirDist + ' m',
        myDetail: myCorr,
        theirDetail: theirCorr,
        xp: Number(d.xp || 0),
        gold: Number(d.gold || 0),
        teamPoints: Number(d.teamPoints || 0),
        noRewardNote: 'Kazanırsan 300 XP + 50 altın kazanırsın!',
        againLabel: wasPapi ? '🔄 Papi ile Tekrar Yarış' : '🔄 Tekrar Yarış',
        closeLabel: (document.getElementById('dmDuelHome') && !document.getElementById('dmDuelHome').hidden) ? 'Düelloya Dön' : 'Kaldığın Yere Dön',
        onAgain: () => void start(wasPapi ? 'papi' : 'search', null, null, null, { team: wasTeam })
      });
    } else {
      sendFrame(session,'result',{result:d});
    }
  }
}

async function finish(session,lanes) {
  if (session.finished) return;
  session.finished = true;
  session.presenceStop?.();
  session.presenceStop = null;
  session.lanes = lanes;
  const stopAt = Date.now()+125000;
  let submitted = false;
  while (token() === session.owner && Date.now() < stopAt) {
    const d = await call(submitted?'result':'finish',session.id,submitted?null:{lanes},session.owner).catch(() => null);
    if (d?.ok) {
      submitted = !!d.me?.played;
      if (d.state === 'finished') {
        await presentRaceResult(session, d);
        return;
      }
    } else if (d && !d.early) {
      if (active(session)) sendFrame(session,'notice',{message:d.message || 'Sonuç doğrulanamadı.'});
      return;
    }
    await sleep(1800);
  }
  if (active(session)) sendFrame(session,'notice',{message:'Sonuç doğrulanamadı. Bağlantını kontrol et.'});
}

window.addEventListener('message',event => {
  const session = current;
  if (!session?.frame || event.source !== session.frame.contentWindow || event.origin !== origin || !active(session)) return;
  const d = event.data;
  if (d?.type==='dm-race:ready' && !session.ready) {
    session.ready = true;
    clearTimeout(session.frameTimer);
    sendFrame(session,'start',{match:session.match});
  } else if (d?.type==='dm-race:exit') stop(session);
  else if (d?.type==='dm-race:unavailable') frameFailed(session,session.frame);
  else if (d?.id !== session.id) return;
  else if (d.type==='dm-race:finish' && Array.isArray(d.lanes)) void finish(session,d.lanes);
  else if (d.type==='dm-race:progress' && session.match.mode==='live') {
    void duel.send('race-progress',{id:d.id,side:session.match.side,correct:d.correct,distance:d.distance});
  }
});
function receive(event,p) {
  const session = current;
  if (event==='race-matched' && invitation?.id===p?.id) dismissInvite();
  if (!session || p?.id!==session.id || !active(session)) return;
  if (event==='race-matched' && session.seeking) session.pollAt = 0;
  if (event==='race-progress' && session.match?.side!==p.side && session.match?.mode==='live' && !session.finished) {
    sendFrame(session,'opponent',{id:p.id,correct:p.correct,distance:p.distance});
  }
}
document.addEventListener('visibilitychange',() => { if (document.hidden) dismissInvite(); });
document.addEventListener('dm:login',() => {
  dismissInvite();
  if (current && !active(current)) close(current);
});
window.dmWordRace = {start:(options = {}) => start('search',null,null,null,options),choose,chooseTarget,receive,showOffer,openInvite,busy:() => !!current};
})();
