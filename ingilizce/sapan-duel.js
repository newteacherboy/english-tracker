/* Sapan Düellosu: 5 soruluk eş zamanlı (anlık) XP yarışı + rakip bulunamazsa otomatik Papi. */
(() => {
  'use strict';
  const lobby = window.dmLiveDuel.raceBridge;
  const game = () => window.dmSapanFirtinasi;
  const name = 'Sapan Düellosu';
  const TOTAL_ROUNDS = 5;
  const ROUND_SECONDS = 18;
  const norm = value => String(value || '').trim().toLocaleLowerCase('tr-TR');
  let session, panel, inboxBusy = false, lastInbox = 0, purchase = null;
  const declined = new Map();
  const adOffers = new Map();
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const otherGame = () => lobby.busy() || window.dmWordRace?.busy?.() ||
    document.body.classList.contains('dm-play-session') || document.body.classList.contains('dm-solo-fullstage') ||
    window.dmAndroidFullscreenBusy;
  const call = (op, id, data, owner = lobby.token()) =>
    lobby.rpc('dm_sapan_duel', { p_op: op, p_id: id || null, p_data: data || {} }, owner, 5000);

  async function teamStart(op, id, owner) {
    const p_ticket = await window.dmTeam.ticket('duel');
    if (owner !== lobby.token()) throw Error('Öğrenci oturumu değişti.');
    return lobby.rpc('dm_team_sapan_duel_start', { p_op: op, p_id: id, p_ticket }, owner, 8000);
  }

  function showPanel(title, copy, actions) {
    panel?.remove();
    panel = document.createElement('div');
    panel.className = 'dm-sapan-sheet';
    const dialog = document.createElement('section');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', title);
    const heading = document.createElement('h2');
    const message = document.createElement('p');
    heading.textContent = title;
    message.textContent = copy;
    dialog.append(heading, message);
    for (const [label, action] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = action;
      dialog.append(button);
    }
    panel.append(dialog);
    document.body.append(panel);
    dialog.querySelector('button')?.focus();
    return dialog;
  }

  function showWaiting(s, match) {
    hidePanel();
    const board = window.dmMatchScoreboard;
    panel = document.createElement('div');
    panel.className = 'ld-layer dm-sapan-wait';
    panel.innerHTML = board.markup('sapan', match.quick ? 10 : 30, match.opponent,
      match.quick ? 'Rakip aranıyor' : 'Rakibin bekleniyor',
      match.quick ? '10 saniyede rakip bulunamazsa Papi ile Sapan Düellosu başlayacak.' : 'Arkadaşın daveti kabul edince maç açılacak.');
    document.body.append(panel);
    s.waitView = board.bind(panel, lobby.who(), match.opponent, () => leave(s));
    const waitMs = match.quick ? Math.min(10000, match.remainingMs) : match.remainingMs;
    s.waitView.progress(Math.ceil(waitMs / 1000), match.quick ? 10 : 30, false);
    panel.querySelector('[data-match-close]')?.focus();
  }

  function hidePanel() {
    panel?.remove();
    panel = null;
  }

  function close() {
    session = null;
    hidePanel();
    game()?.closeDuel();
  }

  function fallbackToPapi(s) {
    if (s !== session || s.practice) return;
    const oldId = s.id;
    const owner = s.owner;
    close();
    if (oldId) void call('cancel', oldId, null, owner).catch(() => {});
    if(s.team){
      lobby.toast('Rakip bulunamadı. Takım puanı kazandıran Papi Quiz Düellosu başlıyor.');
      return setTimeout(()=>{if(owner===lobby.token())window.dmLiveDuel?.startPapi({team:true});},0);
    }
    lobby.toast('Rakip bulunamadı. Papi ile Sapan Düellosu başlıyor!');
    startPapi();
  }

  async function change(s, op, data) {
    if (s !== session || s.changing) return;
    s.changing = true;
    s.revision = (s.revision || 0) + 1;
    try {
      const result = s.team && op === 'accept'
        ? await teamStart(op, s.id, s.owner)
        : await call(op, s.id, data, s.owner);
      if (session !== s) return;
      if (result.paywall && op === 'accept') {
        showPaywall(s.owner, () => change(s, 'accept'), s);
        return;
      }
      if (!result.ok || !result.match) throw lobby.requestError(result, 'Düello işlemi tamamlanamadı.');
      if (op === 'accept' && result.match.state === 'cancelled') {
        close();
        return lobby.toast('Davet sona erdi. Oyun hakkın duruyor.');
      }
      if (op === 'round' && s.pendingRound && s.pendingRound.round === data.round) {
        s.pendingRound = null;
      }
      paint(s, result.match);
      void lobby.send('sapan-hint', { id: s.id, to: result.match.opponent });
    } catch (error) {
      if (session !== s) return;
      if (op === 'accept' && lobby.showProfileIssue(error, s.owner)) return close();
      if (op === 'accept' && s.match?.quick && s.inviteUntil <= Date.now()) close();
      if (op !== 'round') lobby.toast(error.message);
      return;
    } finally {
      s.changing = false;
    }
  }

  function leave(s) {
    if (s.practice) return close();
    s.userCancelled = true;
    if (s.waitView) {
      const oldId = s.id;
      const owner = s.owner;
      close();
      if (oldId) void call('cancel', oldId, null, owner).catch(() => {});
      return;
    }
    void change(s, 'cancel');
  }

  function askExit(s) {
    if (window.dmConfirmGameExit) {
      window.dmConfirmGameExit({ message: 'Sapan Düellosu sona erecek.', onExit: () => leave(s) });
    } else if (window.confirm('Sapan Düellosu sona erecek. Çıkmak istiyor musun?')) {
      leave(s);
    }
  }

  function showWaitingFinish(s, match) {
    game()?.closeDuel();
    const oppName = match.opponent || 'Rakibin';
    const nextData = {
      subtitle: match.opponentAway
        ? oppName + ' oyundan ayrıldı! 5 sn içinde dönmezse sen kazanacaksın…'
        : oppName + ' henüz oynuyor. Bitirince sonuç ekranı otomatik açılacak.',
      myScore: (match.myXP || 0) + ' XP',
      myDetail: '✓ 5/5 tamamlandı',
      theirScore: (match.theirXP || 0) + ' XP',
      theirDetail: '● ' + (match.theirRound || 0) + '/' + TOTAL_ROUNDS + ' oynuyor'
    };
    if (s.waitFinishView && panel && panel.dataset.waitFinish === '1' && panel.isConnected) {
      s.waitFinishView.update(nextData);
      return;
    }
    hidePanel();
    if (window.dmDuelResult?.openWaiting) {
      const view = window.dmDuelResult.openWaiting({
        gameBadge: '🎯 Sapan Düellosu',
        meta: '5/5 Tamamlandı',
        title: 'SORULARINI TAMAMLADIN!',
        myName: lobby.who() || 'Sen',
        opponentName: oppName,
        ...nextData,
        actionLabel: 'Düellodan Çık',
        onAction: () => askExit(s)
      });
      s.waitFinishView = view;
      panel = view.el;
      panel.dataset.waitFinish = '1';
      return;
    }
    const copy = '5/5 soruyu tamamladın! Sen ' + match.myXP + ' XP · ' + oppName + ' ' + match.theirXP + ' XP (' + (match.theirRound || 0) + '/' + TOTAL_ROUNDS + ')';
    showPanel('Rakibin bitirmesi bekleniyor…', copy, [['Çık', () => askExit(s)]]);
    if (panel) panel.dataset.waitFinish = '1';
  }

  function paint(s, match) {
    if (s !== session) return;
    s.match = match;
    if (match.state === 'invited' && match.host) {
      s.inviteUntil = Date.now() + (match.quick ? Math.min(10000, match.remainingMs) : match.remainingMs);
      if (!s.waitView) showWaiting(s, match);
      return;
    }
    if (match.state !== 'playing') {
      if (match.state === 'cancelled' && s.waitView && match.quick && !s.userCancelled) {
        return fallbackToPapi(s);
      }
      game()?.closeDuel();
      if (s.shown === match.state) return;
      s.shown = match.state;
      if (match.state === 'invited') {
        s.inviteUntil = Date.now() + (match.quick ? Math.min(10000, match.remainingMs) : match.remainingMs);
        hidePanel();
        const invite = lobby.makeInvite({
          title: 'Sapan Düellosu daveti', message: match.opponent + ' seni 5 soruluk anlık maça çağırıyor.',
          until: s.inviteUntil, accept: () => { if (Date.now() < s.inviteUntil) void change(s, 'accept'); }, decline: () => reject(s)
        });
        panel = invite.el;
        s.inviteClock = invite.clock;
      } else if (match.state === 'finished') {
        const outcome = match.outcome || (match.myXP > match.theirXP ? 'win' : match.myXP === match.theirXP ? 'draw' : 'lose');
        const oppName = match.opponent || 'Rakip';
        const forfeitSub = match.forfeit
          ? (match.forfeitBy === 'opponent' && outcome === 'win'
              ? oppName + ' oyundan ayrıldığı için hükmen kazandın!'
              : match.forfeitBy === 'me' && outcome !== 'win'
                ? 'Oyundan ayrıldığın için hükmen kaybettin.'
                : '')
          : '';
        const wasPractice = !!s.practice;
        const wasTeam = !!s.team;
        const matchOwner = s.owner;
        // Release session immediately so duel buttons can never stay permanently blocked.
        session = null;
        hidePanel();
        if (window.dmDuelResult) {
          const view = window.dmDuelResult.open({
            outcome,
            gameBadge: '🎯 Sapan Düellosu',
            meta: TOTAL_ROUNDS + ' Soru',
            ...(forfeitSub ? { subtitle: forfeitSub } : {}),
            myName: lobby.who() || 'Sen',
            opponentName: oppName,
            myScore: (match.myXP || 0) + ' XP',
            theirScore: (match.theirXP || 0) + ' XP',
            myDetail: (match.myRound ?? TOTAL_ROUNDS) + '/' + TOTAL_ROUNDS + ' soru',
            theirDetail: (match.theirRound ?? TOTAL_ROUNDS) + '/' + TOTAL_ROUNDS + ' soru',
            xp: Number(match.reward?.xp || 0),
            gold: Number(match.reward?.gold || 0),
            noRewardNote: wasPractice ? 'Canlı Sapan Düellosunu kazanırsan 300 XP + 50 altın kazanırsın!' : 'Kazanırsan 300 XP + 50 altın kazanırsın!',
            againLabel: wasPractice ? '🔄 Papi ile Tekrar Oyna' : '🔄 Tekrar Oyna',
            closeLabel: (document.getElementById('dmDuelHome') && !document.getElementById('dmDuelHome').hidden) ? 'Düelloya Dön' : 'Kaldığın Yere Dön',
            onAgain: () => {
              hidePanel();
              if (wasPractice) startPapi();
              else void invite(null, { team: wasTeam });
            },
            onClose: hidePanel
          });
          panel = view.el;
          if (wasTeam && !wasPractice) void lobby.rpc('dm_team_duel_credit', { p_duel: match.id }, matchOwner).then(credit => {
            if (!credit?.points || matchOwner !== lobby.token()) return;
            window.dmTeam.refreshScores();
            if (view.el.isConnected) view.setTeamPoints(credit.points);
          }).catch(() => {});
        } else {
          const title = outcome === 'win' ? 'Kazandın!' : outcome === 'draw' ? 'Berabere!' : oppName + ' kazandı!';
          showPanel(title, 'Sen ' + match.myXP + ' XP · ' + oppName + ' ' + match.theirXP + ' XP', [['Düelloya Dön', hidePanel]]);
        }
        if (match.reward?.yo) {
          window.dmApplyRewardState?.(match.reward.yo, lobby.who());
          window.dmRewardFx?.result(match.reward, 'sapan-duel:' + match.id);
          window.dmProgression?.refresh?.(true);
          document.dispatchEvent(new Event('dm:state'));
        }
      } else {
        if (s.userCancelled) return close();
        const actions = s.waitView
          ? [['Papi ile Oyna', () => { close(); startPapi(); }], ['Kapat', close]]
          : [['Kapat', close]];
        showPanel(name, s.waitView ? 'Davet kapandı veya bekleme süresi doldu.' : 'Düello sona erdi.', actions);
      }
      return;
    }

    // Simultaneous 5-question mode: both players see the exact same 5 questions (turn = myRound * 2, player = 0).
    const myRound = Math.max(0, Math.min(TOTAL_ROUNDS, Number(match.myRound ?? 0)));
    if (myRound >= TOTAL_ROUNDS) {
      showWaitingFinish(s, match);
      return;
    }

    if (s.round !== myRound) {
      const round = myRound;
      const ready = game()?.showDuelTurn({
        seed: match.seed, course: match.course, turn: round * 2, mine: true,
        canShoot: () => !s.shotFired && Date.now() < s.roundUntil,
        onShot: shot => {
          if (s !== session || s.round !== round || s.shotFired) return;
          s.shotFired = true;
          game()?.playDuelShot(shot);
        },
        onScore: xp => {
          if (s !== session || s.round !== round) return;
          if (s.practice) {
            advancePracticeRound(s, xp);
          } else {
            s.pendingRound = { round, xp };
            s.roundRetryAt = 0;
            void change(s, 'round', { round, xp });
          }
        },
        onExit: () => askExit(s)
      });
      if (!ready) {
        if (s.shown !== 'wait-game') {
          s.shown = 'wait-game';
          lobby.toast('Sapan Düellosu başladı. Açık oyunu kapatınca maça geçeceksin.');
        }
        return;
      }
      hidePanel();
      s.round = round;
      s.shotFired = false;
      s.roundUntil = Date.now() + ROUND_SECONDS * 1000;
      s.pendingRound = null;
      s.roundRetryAt = 0;
    }
    paintScore(s);
  }

  function practiceWords() {
    const words = new Map();
    for (const word of window.masterKelimeHavuzu || []) {
      const en = String(word.en || word.english || word.ingilizce || '').trim();
      const tr = String(word.tr || word.turkish || word.turkce || '').trim();
      if (en && tr && tr.length <= 28) words.set(en.toLowerCase(), { en, tr });
    }
    return [...words.values()].map(word => ({ word, order: Math.random() }))
      .sort((a, b) => a.order - b.order).slice(0, 24).map(item => item.word);
  }

  function buildPapiSchedule(seed) {
    const scores = [0, 5, 6, 8, 11];
    const out = [];
    let t = 0;
    let st = (seed ^ 0x5f3759df) >>> 0;
    const next = () => { st = (Math.imul(st, 1664525) + 1013904223) >>> 0; return st / 4294967296; };
    for (let r = 0; r < TOTAL_ROUNDS; r++) {
      t += 4500 + Math.floor(next() * 3500);
      const roll = next();
      const xp = roll < 0.2 ? 0 : roll < 0.45 ? scores[1] : roll < 0.7 ? scores[2] : roll < 0.9 ? scores[3] : scores[4];
      out.push({ at: t, xp, done: false });
    }
    return out;
  }

  function startPapi() {
    if (session || inviting || purchase || otherGame()) return;
    const owner = lobby.token();
    if (!owner) return lobby.toast('Düello için öğrenci hesabına giriş yapmalısın.');
    if (!game()?.showDuelTurn) return lobby.toast('Sapan Düellosu yükleniyor.');
    const seed = Math.floor(Math.random() * 2000000000);
    const practice = session = {
      owner, practice: true,
      startedAt: Date.now(),
      papiPlan: buildPapiSchedule(seed)
    };
    paint(practice, {
      state: 'playing', host: true, opponent: 'Papi', simultaneous: true,
      myRound: 0, theirRound: 0, seed, course: practiceWords(), myXP: 0, theirXP: 0
    });
  }

  function advancePracticeRound(s, xp) {
    const match = s.match;
    const nextRound = (match.myRound || 0) + 1;
    let theirXP = match.theirXP || 0;
    let theirRound = match.theirRound || 0;
    if (nextRound >= TOTAL_ROUNDS) {
      // Finish any remaining Papi questions immediately when the player completes question 5/5.
      for (const step of s.papiPlan || []) {
        if (!step.done) { step.done = true; theirXP += step.xp; theirRound++; }
      }
    }
    paint(s, {
      ...match,
      myRound: nextRound,
      theirRound,
      myXP: (match.myXP || 0) + xp,
      theirXP,
      state: nextRound >= TOTAL_ROUNDS ? 'finished' : 'playing'
    });
  }

  function tickPractice(s) {
    const match = s.match;
    if (match.state !== 'playing') return;
    const elapsed = Date.now() - s.startedAt;
    let changed = false;
    let theirXP = match.theirXP || 0;
    let theirRound = match.theirRound || 0;
    for (const step of s.papiPlan || []) {
      if (!step.done && elapsed >= step.at) {
        step.done = true;
        theirXP += step.xp;
        theirRound++;
        changed = true;
      }
    }
    if (changed) {
      s.match = { ...match, theirXP, theirRound };
      paintScore(s);
    }
    if (!s.shotFired && Date.now() >= s.roundUntil) {
      advancePracticeRound(s, 0);
    }
  }

  function paintScore(s) {
    const match = s.match;
    if (match.state !== 'playing' || s.round == null) return;
    const seconds = Math.max(0, Math.ceil((s.roundUntil - Date.now()) / 1000));
    const status = s.shotFired ? 'Atış sonucu hesaplanıyor…' : 'Soru ' + (s.round + 1) + '/' + TOTAL_ROUNDS + ' · Papi’yi fırlat · ' + seconds + ' sn';
    const rival = (match.opponent || 'Rakip') + ' ' + (match.theirXP || 0) + ' XP (' + (match.theirRound || 0) + '/' + TOTAL_ROUNDS + ')' + (match.opponentAway ? ' · ayrıldı (5 sn)' : '');
    game()?.showDuelStatus(status + '   ·   Sen ' + (match.myXP || 0) + ' XP   ·   ' + rival);
  }

  function begin(match, owner, team = false) {
    if (session || !match || declined.has(match.id)) return;
    if (match.state === 'invited' && !match.host && (lobby.inviteBlocked() || document.querySelector('.dm-top-game-invite'))) return;
    session = { id: match.id, owner, team, next: 0 };
    paint(session, match);
  }

  async function poll(s) {
    if (s !== session || s.polling || s.changing || s === purchase?.session ||
      ['finished', 'cancelled'].includes(s.match?.state) || (s.match?.state === 'invited' && !s.match.host)) return;
    const revision = s.revision;
    s.polling = true;
    try {
      const result = await call('state', s.id, null, s.owner);
      if (result.match && s === session && !s.changing && revision === s.revision) paint(s, result.match);
    } catch {
      // Recover on next poll tick.
    } finally {
      s.polling = false;
    }
  }

  async function inbox(force = false) {
    const owner = lobby.token();
    if (!owner || session || inviting || purchase || inboxBusy || document.hidden || otherGame()) return;
    if (!force && Date.now() - lastInbox < (lobby.connected?.() ? 18000 : 12000)) return;
    lastInbox = Date.now();
    inboxBusy = true;
    try {
      const result = await call('inbox', null, null, owner);
      if (!otherGame() && !purchase && !inviting) begin(result.match, owner);
    } catch {
      // A later inbox check can recover a missed invitation.
    } finally {
      inboxBusy = false;
    }
  }

  let inviting;
  function reject(s) {
    declined.set(s.id, Date.now() + 35000);
    close();
    void call('reject', s.id, null, s.owner).catch(() => {});
  }

  function showPaywall(owner, retry, s = null) {
    const offer = { owner, session: s };
    purchase = offer;
    const dismiss = () => { purchase = null; close(); };
    const active = () => purchase === offer && owner === lobby.token();
    const continuation = () => {
      if (!active()) return;
      purchase = null;
      hidePanel();
      if (s && Date.now() >= s.inviteUntil) {
        close();
        return lobby.toast('Davet sona erdi. Yeni oyun hakkın hazır.');
      }
      void retry();
    };
    const dialog = showPanel('Bir Sapan Düellosu daha?', 'Bugünkü ücretsiz oyun hakkını kullandın.', [
      ['Ücretsiz Reklam İzle ve Oyna', async () => {
        if (!active()) return;
        ad.disabled = true;
        try {
          let id = adOffers.get(owner);
          if (!id) {
            message.textContent = 'Reklam hazırlanıyor…';
            const prepared = await call('ad-prepare', null, null, owner);
            if (!prepared.ok) throw lobby.requestError(prepared, 'Reklam hazırlanamadı.');
            if (prepared.claimed) return continuation();
            if (!active()) return;
            const result = await window.dmAndroidAds.show('energy');
            if (result?.test || result?.completed === false) throw Error('Reklam tamamlanmadı.');
            if (typeof result?.energy === 'number') {
              window.genelEnerjiKalan = result.energy;
              window.headerEnerjiGoster?.(result.energy, window.genelEnerjiMax || 25);
            }
            id = prepared.offerId;
            adOffers.set(owner, id);
          }
          message.textContent = 'Reklam ödülü doğrulanıyor…';
          const deadline = Date.now() + 16000;
          do {
            const reward = await call('ad-redeem', id, null, owner);
            if (!reward.ok) { adOffers.delete(owner); throw lobby.requestError(reward, 'Reklam ödülü doğrulanamadı.'); }
            if (reward.claimed) { adOffers.delete(owner); return continuation(); }
            if (!active()) return;
            await sleep(1600);
          } while (Date.now() < deadline);
          message.textContent = 'Ödül henüz doğrulanmadı. Birazdan yeniden kontrol edebilirsin.';
          ad.textContent = 'Reklam Hakkımı Kontrol Et';
        } catch (error) {
          if (!active()) return;
          if (lobby.showProfileIssue(error, owner)) dismiss();
          else message.textContent = error.message;
        } finally {
          if (active()) ad.disabled = false;
        }
      }],
      ['Premium Pro ile Sınırsız Oyna', () => {
        dismiss();
        if (window.DMSatis?.planlar) window.DMSatis.planlar('sapan-duellosu', 'premium_pro');
        else window.dmAndroidBilling?.open?.('sapan-duellosu');
      }],
      ['Kapat', dismiss]
    ]);
    const ad = dialog.querySelector('button');
    const message = dialog.querySelector('p');
    if (adOffers.has(owner)) ad.textContent = 'Reklam Hakkımı Kontrol Et';
    else if (!lobby.adAvailable()) {
      ad.disabled = true;
      message.textContent = 'Bugünkü ücretsiz hakkını kullandın. Ödüllü reklam desteklenen mobil uygulamalarda açılır.';
    }
  }

  async function invite(target, options) {
    if (session || inviting || purchase) return;
    if (!lobby.token()) return lobby.toast('Düello için öğrenci hesabına giriş yapmalısın.');
    if (otherGame()) return;
    inviting = true;
    const owner = lobby.token();
    try {
      const team = options?.team === true;
      const result = team ? await teamStart('search', null, owner) : await call(target ? 'invite' : 'search', null, target ? { target } : null, owner);
      if (result.paywall) return showPaywall(owner, () => invite(target, options));
      if (!result.ok || !result.match) throw lobby.requestError(result, 'Davet gönderilemedi.');
      begin(result.match, owner, team);
      if (result.match.host) void lobby.send('sapan-hint', { id: result.match.id, to: result.match.opponent, quick: !target });
    } catch (error) {
      if (!lobby.showProfileIssue(error, owner)) lobby.toast(error.message);
    } finally {
      inviting = false;
    }
  }

  function choose(anchor) {
    if (session || inviting) return;
    if (!lobby.token()) return lobby.toast('Düello için öğrenci hesabına giriş yapmalısın.');
    window.dmFriends?.chooseDuelFriend?.(anchor, invite);
  }

  async function openInvite(id) {
    if (!lobby.token() || !/^[0-9a-f-]{36}$/i.test(id)) return false;
    const owner = lobby.token();
    if (session?.id === id) return true;
    const result = await call('state', id, null, owner);
    if (lobby.showProfileIssue(result, owner)) return true;
    if (!result.match || result.match.host || !['invited', 'playing'].includes(result.match.state)) return false;
    if (session || otherGame() || lobby.inviteBlocked()) {
      lobby.toast('Davetini açmak için önce açık düelloyu kapat.');
      return true;
    }
    begin(result.match, owner);
    return true;
  }

  function receive(payload) {
    if (!payload?.id || !lobby.who() || (!payload.quick && norm(payload.to) !== norm(lobby.who()))) return;
    if (session?.id === payload.id) session.next = 0;
    else void inbox(true);
  }

  setInterval(() => {
    const s = session;
    if ((s && lobby.token() !== s.owner) || (purchase && lobby.token() !== purchase.owner)) {
      purchase = null;
      return close();
    }
    if (document.hidden) return;
    for (const [id, until] of declined) if (until <= Date.now()) declined.delete(id);
    if (!s) return void inbox();
    if (s === purchase?.session) return;
    if (s.waitView && s.match?.state === 'invited') {
      const rem = Math.max(0, Math.ceil((s.inviteUntil - Date.now()) / 1000));
      s.waitView.progress(rem, s.match.quick ? 10 : 30);
      if (rem <= 0 && s.match.quick && !s.changing && !s.userCancelled) {
        return fallbackToPapi(s);
      }
    }
    if (s.inviteClock && s.match?.state === 'invited') {
      if (lobby.inviteBlocked() && !s.changing) return close();
      const remaining = Math.ceil((s.inviteUntil - Date.now()) / 1000);
      if (remaining <= 0 && !s.changing) {
        if (s.match.quick) return reject(s);
        declined.set(s.id, Date.now() + 6000);
        return close();
      }
      s.inviteClock.textContent = Math.max(0, remaining) + ' sn';
    }
    if (s.match?.state === 'playing') paintScore(s);
    if (s.practice) return tickPractice(s);
    if (['finished', 'cancelled'].includes(s.match?.state)) return;
    // Live simultaneous round timeout -> submit 0 XP and advance to next question.
    if (s.match?.state === 'playing' && s.round != null && s.round < TOTAL_ROUNDS && !s.shotFired && !s.pendingRound && Date.now() >= s.roundUntil) {
      s.shotFired = true;
      s.pendingRound = { round: s.round, xp: 0 };
      s.roundRetryAt = 0;
    }
    if (s.pendingRound && !s.changing && !s.polling && Date.now() >= (s.roundRetryAt || 0)) {
      s.roundRetryAt = Date.now() + 1500;
      void change(s, 'round', s.pendingRound);
    } else if (Date.now() >= s.next) {
      s.next = Date.now() + 1400;
      void poll(s);
    }
  }, 500);

  function sendSapanAway() {
    const s = session;
    if (!s || s.practice || !s.id || s.match?.state !== 'playing' || (s.match.myRound || 0) >= TOTAL_ROUNDS) return;
    lobby.keepaliveRpc?.('dm_sapan_duel', { p_op: 'presence', p_id: s.id, p_data: { away: true } }, s.owner);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sendSapanAway();
    else if (session && !session.practice && session.match?.state === 'playing') { session.next = 0; void poll(session); }
  });
  window.addEventListener('pagehide', sendSapanAway);
  window.addEventListener('beforeunload', sendSapanAway);

  window.dmSapanDuel = { start: options => invite(null, options), startPapi, choose, invite, openInvite, receive, busy: () => !!session || !!inviting || !!purchase };
})();
