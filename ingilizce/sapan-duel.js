/* Sapan Düellosu uses the existing lobby and the solo game's deterministic replay. */
(() => {
  'use strict';
  const lobby = window.dmLiveDuel.raceBridge;
  const game = () => window.dmSapanFirtinasi;
  const name = 'Sapan Düellosu';
  const norm = value => String(value || '').trim().toLocaleLowerCase('tr-TR');
  let session, panel, inboxBusy = false, lastInbox = 0;
  const call = (op, id, data, owner = lobby.token()) =>
    lobby.rpc('dm_sapan_duel', { p_op: op, p_id: id || null, p_data: data || {} }, owner, 5000);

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
      const result = await call(op, s.id, data, s.owner);
      if (session !== s) return;
      if (!result.ok || !result.match) throw Error(result.message || 'Düello işlemi tamamlanamadı.');
      paint(s, result.match);
      void lobby.send('sapan-hint', { id: s.id, to: result.match.opponent });
    } catch (error) {
      if (session !== s) return;
      if (op === 'shot') game()?.retryDuelShot();
      if (op !== 'score') lobby.toast(error.message);
      return;
    } finally {
      s.changing = false;
    }
  }

  function leave(s) {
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
    if (match.state !== 'playing') {
      game()?.closeDuel();
      if (s.shown === match.state) return;
      s.shown = match.state;
      if (match.state === 'invited') {
        if (match.host) showPanel(name, match.opponent + ' davetini kabul edince maç başlayacak.', [['Vazgeç', () => leave(s)]]);
        else showPanel('Sapan Düellosu daveti', match.opponent + ' seni 5 turluk maça çağırıyor.', [
          ['Katıl', () => change(s, 'accept')], ['Geç', () => leave(s)]
        ]);
      } else if (match.state === 'finished') {
        const title = match.myXP > match.theirXP ? 'Kazandın!' : match.myXP === match.theirXP ? 'Berabere!' : match.opponent + ' kazandı!';
        showPanel(title, 'Sen ' + match.myXP + ' XP · ' + match.opponent + ' ' + match.theirXP + ' XP', [['Düelloya Dön', close]]);
      } else {
        showPanel(name, 'Düello sona erdi.', [['Kapat', close]]);
      }
      return;
    }

    const mine = match.host === (match.turn % 2 === 0);
    if (s.turn !== match.turn) {
      const turn = match.turn;
      const ready = game()?.showDuelTurn({
        seed: match.seed, turn, mine,
        onShot: shot => change(s, 'shot', { turn, ...shot }),
        onScore: xp => { if (s === session && s.turn === turn) s.score = { turn, xp }; },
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
      s.score = null;
      s.scoreRetryAt = 0;
    }
    const status = match.scored ? 'Atış sonucu bekleniyor' : match.shot ? (mine ? 'Atışın' : match.opponent + ' atış yapıyor') : mine ? 'Sıra sende · Papi’yi fırlat' : 'Sıra ' + match.opponent + '’da';
    game()?.showDuelStatus(status + '   ·   Sen ' + match.myXP + ' XP   ·   ' + match.opponent + ' ' + match.theirXP + ' XP');
    if (match.shot) game()?.playDuelShot(match.shot);
  }

  function begin(match, owner) {
    if (session || !match) return;
    session = { id: match.id, owner, next: 0 };
    paint(session, match);
  }

  async function poll(s) {
    if (s !== session || s.polling || s.changing || ['finished','cancelled'].includes(s.match?.state)) return;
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
    if (!owner || session || inboxBusy || document.hidden || lobby.busy() || window.dmWordRace?.busy?.()) return;
    if (!force && Date.now() - lastInbox < 12000) return;
    lastInbox = Date.now();
    inboxBusy = true;
    try {
      const result = await call('inbox', null, null, owner);
      if (!lobby.busy() && !window.dmWordRace?.busy?.()) begin(result.match, owner);
    } catch {
      // A later inbox check can recover a missed invitation.
    } finally {
      inboxBusy = false;
    }
  }

  let inviting;
  async function invite(target) {
    if (session || inviting) return;
    if (!lobby.token()) return lobby.toast('Düello için öğrenci hesabına giriş yapmalısın.');
    if (lobby.busy() || window.dmWordRace?.busy?.()) return;
    inviting = true;
    const owner = lobby.token();
    try {
      const result = await call('invite', null, { target }, owner);
      if (!result.ok || !result.match) throw Error(result.message || 'Davet gönderilemedi.');
      begin(result.match, owner);
      void lobby.send('sapan-hint', { id: result.match.id, to: result.match.opponent });
    } catch (error) {
      lobby.toast(error.message);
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
    if (!result.match || result.match.host || !['invited', 'playing'].includes(result.match.state)) return false;
    if (session || lobby.busy() || window.dmWordRace?.busy?.()) {
      lobby.toast('Davetini açmak için önce açık düelloyu kapat.');
      return true;
    }
    begin(result.match, owner);
    return true;
  }

  function receive(payload) {
    if (!payload?.id || !lobby.who() || norm(payload.to) !== norm(lobby.who())) return;
    if (session?.id === payload.id) session.next = 0;
    else void inbox(true);
  }

  setInterval(() => {
    const s = session;
    if (s && lobby.token() !== s.owner) return close();
    if (document.hidden) return;
    if (!s) return void inbox();
    if (['finished', 'cancelled'].includes(s.match?.state)) return;
    if (s.score && !s.match?.scored && !s.changing && !s.polling && Date.now() >= (s.scoreRetryAt || 0)) {
      s.scoreRetryAt = Date.now() + 1500;
      void change(s, 'score', s.score);
    } else if (Date.now() >= s.next) {
      s.next = Date.now() + 1600;
      void poll(s);
    }
  }, 700);

  window.dmSapanDuel = { choose, invite, openInvite, receive, busy: () => !!session || !!inviting };
})();
