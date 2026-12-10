(() => {
  'use strict';

  const endpoint = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/friend-streaks';
  const token = () => localStorage.getItem('ing_token') || '';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[character]);
  const shield = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z"/><path d="m9 13 2 2 4-5"/></svg>';

  async function request(action, properties, owner) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({t:owner, action, ...properties}),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.message || 'Arkadaş Serisi şu anda yüklenemedi.');
    return result;
  }

  function mount(host) {
    const owner = token();
    if (!owner || window.dmGuestMode) {
      host.hidden = true;
      return;
    }
    let state = null;

    function update(data) {
      if (!host.isConnected || owner !== token()) return;
      state = data;
      const live = data.streaks.find(item => item.joined && !item.finished);
      const pending = data.streaks.filter(item => !item.joined).length;
      const me = live?.participants.find(player => player.me);
      host.querySelector('.dm-streak-card small').textContent = live ? live.day + '/7. gün · ' + (me?.points || 0) + ' puan'
        : pending ? pending + ' yeni davet' : '500 XP + 300 Altın';
    }

    function open() {
      if (host.querySelector('dialog')) return;
      const modal = document.createElement('dialog');
      modal.className = 'dm-streak-dialog';
      modal.setAttribute('aria-labelledby','dmStreakTitle');
      modal.innerHTML = '<header><h2 id="dmStreakTitle">Arkadaş Serisi</h2><button type="button" data-close aria-label="Kapat">×</button></header>'+
        '<div class="dm-streak-dialog-body"><p>7 gün boyunca her gün bir durak tamamla veya bir kelimeyi doğru tekrar et. Günde en fazla 1 puan.</p>'+
        '<p class="dm-streak-prizes">Kazananın ödülü <b>500 XP</b><b>+300 Altın</b></p>'+
        '<div data-scoreboard></div><form><label for="dmStreakFriend">Arkadaşının kullanıcı adı</label>'+
        '<div class="dm-streak-invite"><input id="dmStreakFriend" name="username" required maxlength="64" autocomplete="off" autocapitalize="none">'+
        '<button type="submit">Davet et</button></div></form><p data-status role="status"></p></div>';
      host.append(modal);
      const scoreboard = modal.querySelector('[data-scoreboard]');
      const status = modal.querySelector('[data-status]');
      const form = modal.querySelector('form');
      const submit = form.querySelector('button');
      let busy = false;

      function render() {
        const items = state?.streaks || [];
        scoreboard.innerHTML = items.map(item => {
          const action = (label, name) => '<button type="button" data-action="'+name+'" data-streak="'+escape(item.id)+'">'+label+'</button>';
          if (!item.joined) return '<section class="dm-streak-score"><strong>'+escape(item.host)+' seni davet etti</strong>'+
            '<div class="dm-streak-invite">'+action('Katıl','accept')+action('Reddet','decline')+'</div></section>';
          const me = item.participants.find(player => player.me);
          const won = item.finished && item.participants.length>1 && me?.points>0 && me.points===item.participants[0].points;
          const title = item.finished ? 'Seri tamamlandı' : item.day+'/7. gün';
          return '<section class="dm-streak-score"><strong>'+title+' · '+item.participants.length+' oyuncu</strong>'+
            '<ol>'+item.participants.map(player=>'<li><span>'+escape(player.me?'Sen':player.name)+'</span><b>'+escape(player.points)+'</b></li>').join('')+'</ol>'+
            (item.claimed?'<p>Ödül alındı.</p>':won?action('Ödülü al','claim'):!item.finished
              ? (me?.today?'<p>Bugünkü puanın kazanıldı.</p>':action('Bugünkü çalışmaya başla','study')):'')+'</section>';
        }).join('');
      }

      async function send(action, fields) {
        if (busy || token() !== owner) return;
        busy = true;
        submit.disabled = true;
        status.textContent = 'Yükleniyor…';
        try {
          const result = await request(action, fields, owner);
          if (!modal.isConnected || token() !== owner) return;
          update(result);
          if (result.yo) window.dmApplyRewardState?.(result.yo);
          if (result.earned) window.dmRewardFx?.result({xp:500,gold:300},'friend-streak:'+fields.streak);
          render();
          const messages = {invite:'Davet gönderildi.',claim:'Ödül hesabına eklendi.',accept:'Yarışa katıldın.',decline:'Davet reddedildi.'};
          status.textContent = messages[action] || '';
          if (action==='invite') form.reset();
        } catch (error) {
          if (modal.isConnected && token() === owner) status.textContent = error.message;
        } finally { busy = false; submit.disabled = false; }
      }

      modal.addEventListener('keydown', event => event.stopPropagation());
      modal.querySelector('[data-close]').onclick = () => modal.close();
      modal.addEventListener('close', () => { modal.remove(); host.querySelector('button')?.focus({preventScroll:true}); });
      modal.addEventListener('click', event => {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        if (button.dataset.action==='study') {
          modal.close();
          window.dmProfileMenuAc?.();
          window.dunyaAc?.();
          return;
        }
        void send(button.dataset.action, {streak:button.dataset.streak});
      });
      form.onsubmit = event => {
        event.preventDefault();
        const username = new FormData(form).get('username').trim();
        if (username) void send('invite', {username});
      };
      modal.showModal();
      render();
      if (!state) void send('status', {});
    }

    host.innerHTML = '<button class="dm-streak-card" type="button" aria-haspopup="dialog">'+
      '<span class="dm-streak-shield">'+shield+'</span><span><b>Arkadaş Serisi</b><small>500 XP + 300 Altın</small></span><span aria-hidden="true">›</span></button>';
    host.querySelector('button').onclick = open;
    request('status', {}, owner).then(update).catch(() => {});
  }

  window.dmFriendStreaks = {mount};
})();
