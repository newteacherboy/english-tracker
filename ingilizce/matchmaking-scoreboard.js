(() => {
  'use strict';

  const base = new URL('.', document.currentScript.src);
  const escape = text => String(text ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const keyed = new WeakMap();

  function markup(game, seconds, opponent, title, detail, actions, cancelLabel = 'İptal et') {
    const race = game === 'race';
    const name = race ? 'Canlı Kelime Yarışı' : 'Canlı Düello';
    return '<section class="dm-matchboard dm-matchboard-'+game+'" aria-label="'+name+'">'+
      '<header><strong>'+name+'</strong><button type="button" data-match-close aria-label="Beklemeyi kapat">×</button></header>'+
      '<div class="dm-matchboard-scene"><img class="dm-matchboard-art" src="'+new URL('friends-assets/match-scoreboard-'+game+'.webp',base)+'" alt="" width="1024" height="683"></div>'+
      '<div class="dm-matchboard-players">'+
      '<div class="dm-matchboard-player"><span data-match-self class="dm-matchboard-avatar"></span><span><b>Sen</b><small>Oyuncu</small></span></div>'+
      '<div class="dm-matchboard-clock" role="timer" aria-label="Arena Saati"><strong data-timer>'+String(seconds).padStart(2,'0')+'</strong><small>Saniye</small></div>'+
      '<div class="dm-matchboard-player"><span data-match-rival class="dm-matchboard-avatar"></span><span><b data-match-name>'+escape(opponent||'Rakip')+'</b><small data-match-role>'+ (opponent?'Davetli':'Aranıyor') +'</small></span></div></div>'+
      '<div class="dm-matchboard-copy" role="status"><span data-match-state>Eşleştirme</span><h2 data-title>'+escape(title)+'</h2>'+
      '<p data-status>'+escape(detail)+'</p></div>'+
      '<div class="dm-matchboard-actions" data-actions>'+(actions||'')+'<button type="button" data-match-cancel>'+escape(cancelLabel)+'</button></div></section>';
  }

  function avatar(node, name, profile) {
    node.textContent = name ? name.slice(0,1).toLocaleUpperCase('tr-TR') : '?';
    if (!name) return;
    const html = window.karakterSvg?.(name, 44, profile);
    if (html) node.innerHTML = html;
  }

  function bind(layer, player, opponent, cancel) {
    const board = layer.querySelector('.dm-matchboard');
    const counter = board.querySelector('[data-timer]');
    const rival = board.querySelector('[data-match-rival]');
    layer.classList.add('dm-match-wait');
    board.querySelector('[data-match-close]').onclick = cancel;
    board.querySelector('[data-match-cancel]').onclick = cancel;
    avatar(board.querySelector('[data-match-self]'),player);
    avatar(rival,opponent);

    function showOpponent(name, role = 'Rakip', profile) {
      if (!name) return;
      board.querySelector('[data-match-name]').textContent=name;
      board.querySelector('[data-match-role]').textContent=role;
      if (rival.dataset.name!==name || profile) {
        rival.dataset.name=name;
        avatar(rival,name,profile);
      }
    }

    const view = {
      clock: counter,
      opponent: showOpponent,
      progress(seconds, duration, audible = true) {
        const value = String(seconds).padStart(2,'0');
        if (audible && seconds>0 && value!==counter.textContent) {
          window.dmAnswerAudio?.cue?.(seconds<=3?'matchmakingUrgent':'matchmakingTick');
        }
        if (counter.textContent !== value) {
          counter.textContent = value;
          counter.parentElement.toggleAttribute('data-urgent', seconds > 0 && seconds <= 3);
        }
        board.style.setProperty('--dm-match-progress',String(Math.max(0,Math.min(1,seconds/duration))));
      },
      phase(label,title,detail) {
        board.querySelector('[data-match-state]').textContent=label;
        board.querySelector('[data-title]').textContent=title;
        board.querySelector('[data-status]').textContent=detail;
      },
      loadRival(rpc, game, id, name) {
        if (!name || !id || rival.dataset.match===id && rival.dataset.profileName===name) return;
        rival.dataset.match=id;
        rival.dataset.profileName=name;
        rpc('dm_matchmaking_avatar',{p_game:game,p_match:id}).then(profile => {
          if (!board.isConnected || rival.dataset.name!==name || rival.dataset.match!==id || !Object.keys(profile||{}).length) return;
          avatar(rival,name,profile);
        }).catch(()=>{if(rival.dataset.match===id&&rival.dataset.profileName===name)delete rival.dataset.match;});
      }
    };

    showOpponent(opponent,'Davetli');
    keyed.set(counter, view);
    return view;
  }

  window.dmMatchScoreboard={markup,bind,forClock:clock=>keyed.get(clock)};
})();
