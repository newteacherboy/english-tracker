/* Sapan Düellosu uses the existing lobby and the solo game's deterministic replay. */
(() => {
  'use strict';
  const lobby = window.dmLiveDuel.raceBridge;
  const game = () => window.dmSapanFirtinasi;
  const name = 'Sapan Düellosu';
  const norm = value => String(value || '').trim().toLocaleLowerCase('tr-TR');
  let session, panel, inboxBusy = false, lastInbox = 0, purchase = null;
  const declined = new Map();
  const adOffers = new Map();
  const papiAim = [
    [[80, -67], [84, -62], [80, -82]],
    [[80, -57], [84, -62], [80, -77]],
    [[80, -77], [80, -72], [80, -87]],
    [[80, -77], [80, -87], [80, -92]],
    [[80, -82], [80, -82], [80, -82]]
  ];
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const otherGame = () => lobby.busy() || window.dmWordRace?.busy?.() ||
    document.body.classList.contains('dm-play-session') || document.body.classList.contains('dm-solo-fullstage') ||
    window.dmAndroidFullscreenBusy;
  const call = (op, id, data, owner = lobby.token()) =>
    lobby.rpc('dm_sapan_duel', { p_op: op, p_id: id || null, p_data: data || {} }, owner, 5000);

  async function teamStart(op, id, owner) {
    const p_ticket=await window.dmTeam.ticket('duel');
    if(owner!==lobby.token())throw Error('Öğrenci oturumu değişti.');
    return lobby.rpc('dm_team_sapan_duel_start',{p_op:op,p_id:id,p_ticket},owner,8000);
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
    panel.innerHTML = board.markup('sapan', match.quick ? 15 : 30, match.opponent,
      match.quick ? 'Rakip aranıyor' : 'Rakibin bekleniyor',
      match.quick ? 'Çevrimiçi oyunculara Sapan Düellosu daveti gönderildi.' : 'Arkadaşın daveti kabul edince maç açılacak.');
    document.body.append(panel);
    s.waitView = board.bind(panel, lobby.who(), match.opponent, () => leave(s));
    s.waitView.progress(Math.ceil(match.remainingMs / 1000), match.quick ? 15 : 30, false);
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

  async function change(s, op, data) {
    if (s !== session || s.changing) return;
    s.changing = true;
    s.revision = (s.revision || 0) + 1;
    try {
      const result = s.team && op === 'accept'
        ? await teamStart(op,s.id,s.owner)
        : await call(op,s.id,data,s.owner);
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
      paint(s, result.match);
      void lobby.send('sapan-hint', { id: s.id, to: result.match.opponent });
    } catch (error) {
      if (session !== s) return;
      if (op === 'accept' && lobby.showProfileIssue(error,s.owner)) return close();
      if (op === 'shot') game()?.retryDuelShot();
      if (op === 'accept' && s.match?.quick && s.inviteUntil <= Date.now()) close();
      if (op !== 'score') lobby.toast(error.message);
      return;
    } finally {
      s.changing = false;
    }
  }

  function leave(s) {
    if (s.practice) return close();
    void change(s, 'cancel');
  }

  function askExit(s) {
    if (window.dmConfirmGameExit) {
      window.dmConfirmGameExit({ message: 'Sapan Düellosu sona erecek.', onExit: () => leave(s) });
    } else if (window.confirm('Sapan Düellosu sona erecek. Çıkmak istiyor musun?')) {
      leave(s);
    }
  }

  function paint(s, match) {
    if (s !== session) return;
    s.match = match;
    if (match.state === 'invited' && match.host) {
      s.inviteUntil = Date.now() + match.remainingMs;
      if (!s.waitView) showWaiting(s, match);
      return;
    }
    if (match.state !== 'playing') {
      game()?.closeDuel();
      if (s.shown === match.state) return;
      s.shown = match.state;
      if (match.state === 'invited') {
        s.inviteUntil = Date.now() + (match.quick ? Math.min(10000, match.remainingMs) : match.remainingMs);
        hidePanel();
        const invite=lobby.makeInvite({
          title:'Sapan Düellosu daveti',message:match.opponent+' seni 5 turluk maça çağırıyor.',
          until:s.inviteUntil,accept:()=>{if(Date.now()<s.inviteUntil)void change(s,'accept');},decline:()=>reject(s)
        });
        panel=invite.el;
        s.inviteClock=invite.clock;
      } else if (match.state === 'finished') {
        const title = match.myXP > match.theirXP ? 'Kazandın!' : match.myXP === match.theirXP ? 'Berabere!' : match.opponent + ' kazandı!';
        const dialog = showPanel(title, 'Sen ' + match.myXP + ' XP · ' + match.opponent + ' ' + match.theirXP + ' XP', [['Düelloya Dön', close]]);
        if (s.team) void lobby.rpc('dm_team_duel_credit',{p_duel:match.id},s.owner).then(credit=>{
          if(!credit?.points||s.owner!==lobby.token())return;
          window.dmTeam.refreshScores();
          if(!dialog.isConnected)return;
          const note=document.createElement('p');
          note.textContent='Takımına +'+credit.points+' puan kazandırdın!';
          dialog.querySelector('button').before(note);
        }).catch(()=>{});
        if (match.reward) {
          const prize = document.createElement('p');
          const amount = document.createElement('strong');
          amount.textContent = '+' + match.reward.xp + ' XP · +' + match.reward.gold + ' altın';
          prize.append(amount);
          dialog.querySelector('button').before(prize);
          if (match.reward.yo) {
            window.dmApplyRewardState?.(match.reward.yo, lobby.who());
            window.dmRewardFx?.result(match.reward,'sapan-duel:'+match.id);
            window.dmProgression?.refresh?.(true);
            document.dispatchEvent(new Event('dm:state'));
          }
        }
      } else {
        showPanel(name, s.waitView ? 'Davet kapandı veya bekleme süresi doldu.' : 'Düello sona erdi.', [['Kapat', close]]);
      }
      return;
    }

    const mine = match.host === (match.turn % 2 === 0);
    if (s.turn !== match.turn) {
      const turn = match.turn;
      const ready = game()?.showDuelTurn({
        seed: match.seed, course: match.course, turn, mine,
        canShoot: () => Date.now() < s.turnUntil,
        onShot: shot => {
          if (s.practice) paint(s, { ...s.match, shot });
          else void change(s, 'shot', { turn, ...shot });
        },
        onScore: xp => {
          if (s !== session || s.turn !== turn) return;
          if (s.practice) advancePractice(s, xp);
          else s.score = { turn, xp };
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
      s.turn = turn;
      s.turnUntil = Date.now() + match.turnMs;
      s.score = null;
      s.scoreRetryAt = 0;
    }
    if (!match.shot) s.turnUntil = Math.min(s.turnUntil, Date.now() + match.turnMs);
    paintScore(s);
    if (match.shot) game()?.playDuelShot(match.shot);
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

  function startPapi() {
    if (session || inviting || purchase || otherGame()) return;
    const owner = lobby.token();
    if (!owner) return lobby.toast('Düello için öğrenci hesabına giriş yapmalısın.');
    if (!game()?.showDuelTurn) return lobby.toast('Sapan Düellosu yükleniyor.');
    const practice = session = { owner, practice: true };
    paint(practice, {
      state: 'playing', host: true, opponent: 'Papi', turn: 0, turnMs: 10000,
      seed: Math.floor(Math.random() * 2000000000), course: practiceWords(), myXP: 0, theirXP: 0, shot: null
    });
  }

  function advancePractice(s, xp) {
    const match = s.match;
    const mine = match.turn % 2 === 0;
    const turn = match.turn + 1;
    paint(s, {
      ...match, turn, turnMs: 10000, shot: null,
      state: turn === 10 ? 'finished' : 'playing',
      myXP: match.myXP + (mine ? xp : 0),
      theirXP: match.theirXP + (mine ? 0 : xp)
    });
  }

  function tickPractice(s) {
    const match = s.match;
    if (window.innerHeight > window.innerWidth && !match.shot) {
      s.turnUntil = Date.now() + 10000;
      return;
    }
    if (match.state !== 'playing' || match.shot || s.turn !== match.turn) return;
    const remaining = s.turnUntil - Date.now();
    if (match.turn % 2 === 0) {
      if (remaining <= 0) advancePractice(s, 0);
      return;
    }
    if (remaining > 8750) return;
    const round = Math.floor(match.turn / 2);
    const target = (match.seed + round + 1) % 3;
    const [dx, dy] = ((match.seed >>> (round * 4)) & 3) === 0 ? [90, -17] : papiAim[round][target];
    paint(s, { ...match, shot: { dx, dy } });
  }

  function paintScore(s) {
    const match = s.match;
    if (s.turn !== match.turn) return;
    const mine = match.host === (match.turn % 2 === 0);
    const seconds = Math.max(0, Math.ceil((s.turnUntil - Date.now()) / 1000));
    const status = match.scored ? 'Atış sonucu bekleniyor' : match.shot ? (mine ? 'Atışın' : match.opponent + ' atış yapıyor') : mine ? 'Sıra sende · Papi’yi fırlat' : 'Sıra ' + match.opponent + '’da';
    const clock = match.shot ? '' : ' · ' + seconds + ' sn';
    game()?.showDuelStatus((s.practice ? 'Antrenman · ' : '') + status + clock + '   ·   Sen ' + match.myXP + ' XP   ·   ' + match.opponent + ' ' + match.theirXP + ' XP');
  }

  function begin(match, owner, team = false) {
    if (session || !match || declined.has(match.id)) return;
    if(match.state==='invited'&&!match.host&&(lobby.inviteBlocked()||document.querySelector('.dm-top-game-invite')))return;
    session = { id: match.id, owner, team, next: 0 };
    paint(session, match);
  }

  async function poll(s) {
    if (s !== session || s.polling || s.changing || s === purchase?.session ||
      ['finished','cancelled'].includes(s.match?.state) || (s.match?.state === 'invited' && !s.match.host)) return;
    const revision = s.revision;
    s.polling = true;
    try {
      const result = await call('state', s.id, null, s.owner);
      if (result.match && s === session && !s.changing && revision === s.revision) paint(s, result.match);
    } catch {
      // The persisted input lets both devices resume a missed atış.
    } finally {
      s.polling = false;
    }
  }

  async function inbox(force = false) {
    const owner = lobby.token();
    if (!owner || session || inviting || purchase || inboxBusy || document.hidden || otherGame()) return;
    if (!force && Date.now() - lastInbox < 12000) return;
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
          if (lobby.showProfileIssue(error,owner)) dismiss();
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
      const team=options?.team===true;
      const result=team?await teamStart('search',null,owner):await call(target?'invite':'search',null,target?{target}:null,owner);
      if (result.paywall) return showPaywall(owner, () => invite(target,options));
      if (!result.ok || !result.match) throw lobby.requestError(result, 'Davet gönderilemedi.');
      begin(result.match,owner,team);
      if (result.match.host) void lobby.send('sapan-hint', { id: result.match.id, to: result.match.opponent, quick: !target });
    } catch (error) {
      if (!lobby.showProfileIssue(error,owner)) lobby.toast(error.message);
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
    if (lobby.showProfileIssue(result,owner)) return true;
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
      s.waitView.progress(Math.max(0, Math.ceil((s.inviteUntil - Date.now()) / 1000)), s.match.quick ? 15 : 30);
    }
    if (s.inviteClock && s.match?.state === 'invited') {
      if(lobby.inviteBlocked()&&!s.changing)return close();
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
    if (s.score && !s.match?.scored && !s.changing && !s.polling && Date.now() >= (s.scoreRetryAt || 0)) {
      s.scoreRetryAt = Date.now() + 1500;
      void change(s, 'score', s.score);
    } else if (Date.now() >= s.next) {
      s.next = Date.now() + 1600;
      void poll(s);
    }
  }, 700);

  window.dmSapanDuel = { start: options => invite(null,options), startPapi, choose, invite, openInvite, receive, busy: () => !!session || !!inviting || !!purchase };
})();
