(() => {
  'use strict';

  const escaped = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const token = () => localStorage.getItem('ing_token') || '';
  const number = value => (Number(value) || 0).toLocaleString('tr-TR');
  const image = emblem => '<img class="dm-team-crest" alt="" src="friends-assets/team-crests/' +
    Math.min(20, Math.max(1, Number(emblem) || 1)) + '.webp?v=2">';
  const button = (action, label, data = '') => '<button type="button" data-team-action="' + action + '"' +
    (data ? ' data-team-id="' + escaped(data) + '"' : '') + '>' + label + '</button>';
  const peopleIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="8" r="2.5"/><path d="M1 20v-2a7 7 0 0 1 14 0v2zm16 0v-2a9 9 0 0 0-1.8-5.4A5.5 5.5 0 0 1 23 18v2z"/></svg>';
  const portrait = (name, size) => window.karakterSvg?.(name, size) || escaped(name.slice(0, 1));
  let owner = '';
  let rankingOwner = '', rankingMode = 'cycle';
  const freshRankState = () => ({ rows: null, error: null, time: 0, request: null });
  let rankingStates = { cycle: freshRankState(), all: freshRankState() };
  let snapshot = null;
  let awards = [];
  let bonus = 0;
  let error = null;
  let loadedAt = 0;
  let loading = false;
  let refreshAfterLoad = false;
  let working = false;
  let dialog = null;
  const announcedRequests = new Set();
  let searchVersion = 0;
  const premiumTickets = new Map();
  const norm = value => String(value || '').trim().toLocaleLowerCase('tr');
  document.addEventListener('dm:logout', teamSwrPurge);

  const teamSwrPrefix = 'dm.swr.team.v1:';
  const teamSwrTtlMs = 600000;
  function teamSwrKey(tok) {
    const s = String(tok || '');
    return s ? teamSwrPrefix + encodeURIComponent(s.slice(-16)) : '';
  }
  function teamSwrRead(tok) {
    try {
      const k = teamSwrKey(tok);
      if (!k || typeof localStorage?.getItem !== 'function') return null;
      const d = JSON.parse(localStorage.getItem(k) || 'null');
      if (!d || d.v !== 1 || !d.snapshot || Date.now() - Number(d.at || 0) > teamSwrTtlMs) return null;
      return d;
    } catch { return null; }
  }
  function teamSwrWrite(tok, st, aw, bn) {
    try {
      const k = teamSwrKey(tok);
      if (!k || !st || typeof localStorage?.setItem !== 'function') return;
      localStorage.setItem(k, JSON.stringify({ v: 1, at: Date.now(), snapshot: st, awards: aw || [], bonus: Number(bn) || 0 }));
    } catch {}
  }
  function teamSwrPurge() {
    try {
      if (typeof localStorage?.removeItem !== 'function') return;
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(teamSwrPrefix)) localStorage.removeItem(k);
      }
    } catch {}
  }

  async function rpc(method, args = {}) {
    const identity = token();
    if (!identity) throw Error('Takımım için öğrenci hesabınla giriş yap.');
    const client = window.supabaseClient;
    let result;
    if (client?.rpc) {
      const {data, error:failure} = await client.rpc(method, {p_token:identity, ...args});
      if (failure) throw Error('Takım servisine ulaşılamadı. Tekrar dene.');
      result = data;
    } else {
      const res = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + method, {
        method:'POST', headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({p_token:identity, ...args}), signal:AbortSignal.timeout(12000)
      });
      if (!res.ok) throw Error('Takım servisine ulaşılamadı. Tekrar dene.');
      result = await res.json();
    }
    if (identity !== token()) throw Error('Öğrenci oturumu değişti.');
    if (!result?.ok) {
      const session = window.dmLiveDuel?.raceBridge;
      const issue = session?.isSessionError?.(result)
        ? await session.studentSessionIssue?.(identity,result.message)
        : null;
      const failure = new Error(issue?.message || result?.message || 'Takım işlemi tamamlanamadı.');
      if (issue?.field) failure.profileField = issue.field;
      throw failure;
    }
    return result;
  }

  const manage = (action, data = {}) => rpc('dm_team_manage', {p_action:action,p_data:data});
  const giftHelp = '<p class="dm-team-gift-help"><span aria-hidden="true">⚡</span><span><strong>Takımına enerji hediye et</strong><small>Takım arkadaşının avatarına dokun. Her takım arkadaşına günde bir kez 3 enerji yollayabilirsin. Takımın haftalık 200 puana ulaşınca hediye 5 enerji olur.</small></span></p>';

  function memberAvatar(member, size) {
    return '<button type="button" class="dm-team-roster-avatar" data-team-action="member-card" data-team-id="' +
      escaped(member.id) + '" aria-haspopup="dialog" aria-label="' + escaped(member.name) + ' bilgi kartı" ' +
      (window.dmMemberAvatar?.attrs(member.name) || '') + '>' + portrait(member.name,size) + '</button>';
  }

  const refreshHome = () => { window.dmFriends?.redrawArena?.(); paintRanking(); };

  async function load(force = false) {
    const current = token();
    if (current !== owner) {
      owner = current; snapshot = null; awards = []; bonus = 0; loadedAt = 0; error = null; loading = false;
      refreshAfterLoad = false; dialog?.close(); premiumTickets.clear(); announcedRequests.clear();
      const cached = teamSwrRead(current);
      if (cached) {
        snapshot = cached.snapshot; awards = cached.awards; bonus = cached.bonus;
        refreshHome();
      }
    }
    if (loading) {
      refreshAfterLoad ||= force;
      return;
    }
    if (!current || working || (!force && Date.now()-loadedAt<30000)) return;
    loading = true;
    try {
      const [state, rewards] = await Promise.all([manage('state'),rpc('dm_team_rewards')]);
      if (current !== token()) return;
      snapshot = state; awards = rewards.awards; bonus = rewards.bonusEnergy; error = null;
      teamSwrWrite(current, snapshot, awards, bonus);
    } catch (failure) {
      if (current === token()) error = failure;
    } finally {
      if (current === token()) {
        loadedAt = Date.now(); loading = false; refreshHome(); maybeOpenRequest();
        if (refreshAfterLoad) {
          refreshAfterLoad = false;
          void load(true);
        }
      }
    }
  }

  function tasks() {
    const items = [
      ['Premium Turu',snapshot.tasks.premium,3],
      ['Düello Günü',snapshot.tasks.duel,3],
      ['Birlikte Oyna',snapshot.tasks.people,2]
    ];
    const icons=['<img src="premium-assets/kelime-eslestirme/icon-crown.webp" alt="">','<span aria-hidden="true">⚔</span>',peopleIcon];
    return '<section class="dm-team-card dm-team-tasks"><h3>Günlük Görevler</h3>' + items.map(([label, done, goal],index) =>
      '<div class="dm-team-task"><i class="dm-team-task-art">'+icons[index]+'</i><span>'+label+'</span><b>'+Math.min(done,goal)+'/'+goal+
      '</b><progress max="'+goal+'" value="'+Math.min(done,goal)+'" aria-label="'+label+'"></progress></div>').join('') +
      (items.every(([,done,goal])=>done>=goal)?'<small>Görevler tamamlandı. Puan toplamaya devam edebilirsin.</small>':'')+'</section>';
  }

  function pendingRequests(kind) {
    return (snapshot?.requests || []).filter(item =>
      (!kind || item.kind===kind) && (!item.expiresAt || Date.parse(item.expiresAt)>Date.now()));
  }

  function requestRows(items) {
    return items.map(item => {
      const displayName=item.kind==='join'?item.person:item.name;
      const message=item.kind==='invite'?'Seni takımına davet ediyor!':
        item.kind==='transfer'?'Kaptanlığı sana devretmek istiyor.':'Takımına katılmak istiyor!';
      const crest=item.crest ?? snapshot?.team?.crest;
      const emblem=crest?image(crest):'<span class="dm-team-request-fallback" aria-hidden="true">★</span>';
      return '<article class="dm-team-request-card">'+
        '<div class="dm-team-request-art"><span aria-hidden="true" class="dm-team-request-star star-left">✦</span>'+
        emblem+'<span aria-hidden="true" class="dm-team-request-star star-right">✧</span></div>'+
        '<h3>'+escaped(displayName)+'</h3><p>'+escaped(message)+'</p>'+
        (item.expiresAt?'<small class="dm-team-request-time" data-team-expires="'+escaped(item.expiresAt)+'"></small>':'')+
        '<div class="dm-team-buttons">'+
        button('accept','✓ Kabul Et',item.id)+button('reject','Reddet',item.id)+'</div></article>';
    }).join('');
  }

  function requestSection(kind, title) {
    const count=pendingRequests(kind).length;
    return '<section class="dm-team-card"><div class="dm-team-buttons">'+
      button('requests',title+(count?' <strong style="color:#b91f39">('+count+')</strong>':''),kind)+'</div></section>';
  }

  function openRequests(kind, onlyId) {
    const rows=pendingRequests(kind).filter(item=>!onlyId || item.id===onlyId);
    const title=kind==='invite'?'Davetler':kind==='join'?'Başvurular':'Takım İstekleri';
    sheet(title,requestRows(rows)||'<p>Bekleyen istek bulunmuyor.</p>');
    dialog.dataset.requestKind=kind || '';
    dialog.classList.add('dm-team-request-sheet');
    for (const item of rows) announcedRequests.add(item.id);
    paintExpiry();
  }

  function maybeOpenRequest() {
    if (dialog || working || document.hidden || document.querySelector('dialog[open],.dm-center-detail-layer,.dm-center-layer,.kb-perde')) return;
    const item=pendingRequests().find(item=>['join','invite'].includes(item.kind)&&!announcedRequests.has(item.id));
    if (item) openRequests(item.kind,item.id);
  }

  function paintExpiry() {
    if (!dialog) return;
    for (const label of dialog.querySelectorAll('[data-team-expires]')) {
      const remaining=Math.max(0,Math.ceil((Date.parse(label.dataset.teamExpires)-Date.now())/60000));
      label.textContent=remaining?'Kalan süre: '+Math.floor(remaining/60)+' sa '+remaining%60+' dk':'İsteğin süresi doldu.';
      if (!remaining) for (const control of label.parentElement.querySelectorAll('button')) control.disabled=true;
    }
  }

  async function navigateRequests(kind) {
    window.dmFriends?.showArena?.('team');
    if (loading) {
      for (let i=0;i<40&&loading;i++) await new Promise(resolve=>setTimeout(resolve,300));
    } else await load(true);
    if (owner===token() && token()) openRequests(kind);
  }

  function rewardRows() {
    return awards.map((award,index)=>'<div class="dm-team-info"><strong>'+escaped(award.name)+' · '+escaped(award.week)+'</strong><p>'+
      (award.claimed?'':number(award.gold)+' altın · '+number(award.xp)+' XP · ')+
      number(award.energy)+' enerji</p>'+button('claim',award.claimed?'Enerjiyi Al':'Sandığını Aç',String(index))+'</div>').join('');
  }

  const profileButton = () => button('complete-profile','Bilgilerimi Tamamla <span aria-hidden="true">›</span>');
  function showProfileIssue(failure, identity) {
    if (!failure.profileField || identity !== token()) return false;
    dialog?.close();
    return window.dmProfileNotice.show(failure.profileField,identity);
  }

  function noticeHtml(failure, action, context, title) {
    return window.dmProfileNotice.card({field:failure.profileField, context, title,
      detail:failure.message || 'Biraz sonra tekrar dene.'},
    (failure.profileField ? profileButton() : '') + button(action,'Tekrar Dene'));
  }

  function html() {
    if (owner === token() && error && (error.profileField || !snapshot))
      return noticeHtml(error,'refresh','Takımım’ı','Takımım şu anda açılamadı');
    if (owner!==token() || !snapshot) return '<section class="dm-team-card" role="status">Takım yükleniyor…</section>';
    const team=snapshot.team;
    const portraits=snapshot.members.slice(0,3).map(person=>memberAvatar(person,26)).join('');
    const reward = rewardRows();
    if (!team) return '<section class="dm-team-intro">'+image(1)+
      '<div><h2>Takımını Kur</h2><p>Arkadaşlarınla birlikte yarış.</p></div></section>'+
      '<div class="dm-team-entry">'+
      button('create','<i class="dm-team-entry-art" aria-hidden="true"></i><span><b>Takım Oluştur</b></span><em aria-hidden="true">›</em>')+
      button('search','<i class="dm-team-entry-art" aria-hidden="true"></i><span><b>Takıma Katıl</b><small>Var olan bir takıma katılarak hemen yarışa başla.</small></span><em aria-hidden="true">›</em>')+'</div>'+
      giftHelp+requestSection('invite','Davetler')+requestRows(pendingRequests('transfer'))+reward;
    const capacity = snapshot.capacity === null ? null : Number(snapshot.capacity) || 3;
    const emptySlots = capacity === null ? 0 : Math.max(0, capacity - snapshot.members.length);
    const isCaptain = team.captain === snapshot.me;
    const pointsVal = Number(snapshot.points) || 0;
    const thresholdPct = Math.min(100, Math.round((pointsVal / 150) * 100));
    const activity=(snapshot.latest?'<p class="dm-team-info">'+escaped(snapshot.latest.name)+' takıma +10 puan kazandırdı.</p>':'')+
      (isCaptain?requestSection('join','Başvurular'):'')+requestRows(pendingRequests('transfer'))+reward+
      (bonus?'<p class="dm-team-info">Takımdan kullanılabilir +'+number(bonus)+' enerji</p>':'');
    const pending=(isCaptain?pendingRequests('join').length:0)+pendingRequests('transfer').length+awards.length;
    return '<section class="dm-team-summary dm-team-summary-v2">' +
      '<div class="dm-team-settings-pin">' + button('settings', '<span aria-hidden="true">⚙</span><span class="dm-arena-visually-hidden">Takım ayarları</span>') + '</div>' +
      '<div class="dm-team-crest-stage" aria-hidden="true">' + image(team.crest) + '</div>' +
      '<h2>' + escaped(team.name) + '</h2>' +
      '<div class="dm-team-members-row">' +
        '<div class="dm-team-portraits">' + portraits + '</div>' +
        '<span class="dm-team-member-count">' + snapshot.members.length + (capacity === null ? ' üye · Sınırsız' : '/' + capacity + ' üye') + '</span>' +
      '</div>' +
      '<div class="dm-team-member-actions">' +
        button('members', peopleIcon + '<span>Üyeleri Gör</span>') +
        (isCaptain && (capacity === null || emptySlots > 0) ? button('invite', '+ Üye Davet Et') : '') +
      '</div></section>' +
      '<div class="dm-team-score-bar">' +
        '<div class="dm-team-score-progress">' +
          '<div class="dm-team-goal-head"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M18 6 12 12"/></svg><span>Takım hedefi</span></div>' +
          '<div class="dm-team-score-nums"><strong>' + number(pointsVal) + '</strong><small>/ 150 puan</small></div>' +
          '<div class="dm-team-threshold-bar" role="progressbar" aria-label="Ödül eşiği" aria-valuenow="' + Math.min(pointsVal, 150) + '" aria-valuemin="0" aria-valuemax="150"><i style="width:' + thresholdPct + '%"></i></div>' +
        '</div>' +
      '</div>' +
      '<div class="dm-team-buttons">'+button('premium','<svg class="dm-team-action-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5z"/></svg><span>Premium Oyna</span>')+button('duel','<svg class="dm-team-action-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg><span>Düello Başlat</span>')+'</div>'+
      tasks()+(activity?'<details class="dm-team-activity"><summary>Takım Hareketleri'+(pending?' <b>('+pending+')</b>':'')+'</summary>'+activity+'</details>':'');
  }

  function sheet(title, content, variant = '') {
    dialog?.close();
    const panel = document.createElement('dialog');
    panel.className='dm-team-sheet'+(variant?' dm-team-'+(variant===true?'members':variant)+'-sheet':'');
    panel.setAttribute('aria-labelledby','dmTeamSheetTitle');
    const close = variant
      ? '<button type="button" data-team-action="close" aria-label="Kapat">×</button>'
      : button('close','Kapat');
    panel.innerHTML='<header><h2 id="dmTeamSheetTitle">'+escaped(title)+'</h2>'+close+
      '</header><p class="dm-team-error" role="status"></p><div class="dm-team-sheet-body">'+content+'</div>';
    panel.addEventListener('click', event => {
      const control=event.target.closest('[data-team-action]');
      if(control) void act(control);
    });
    panel.addEventListener('submit', event => {
      event.preventDefault();
      const data=Object.fromEntries(new FormData(event.target));
      void submit(event.target.dataset.form,data);
    });
    panel.addEventListener('close',()=>{
      if (panel.querySelector('#dmUserCard')) window.dmUserCard?.close(false);
      panel.remove();
      if(dialog===panel)dialog=null;
    });
    document.body.append(panel); dialog=panel; panel.showModal();
    return panel;
  }

  function teamForm(team) {
    const crests=Array.from({length:20},(_,i) => '<label><input type="radio" required name="crest" value="'+(i+1)+'"'+
      ((team?.crest || 1)===i+1?' checked':'')+' aria-label="Papi arması '+(i+1)+'">'+image(i+1)+'</label>').join('');
    return '<form data-form="'+(team?'edit':'create')+'"><label>Takım adı<input name="name" required minlength="3" maxlength="30" value="'+
      escaped(team?.name)+'"></label><fieldset><legend>Takım logosu</legend><div class="dm-team-crests">'+crests+
      '</div></fieldset><button type="submit">'+(team?'Değişiklikleri Kaydet':'Takım Oluştur')+'</button></form>';
  }

  function openMembers() {
    if (!snapshot?.team || owner!==token()) return;
    const {team, me, members} = snapshot;
    const ordered = [...members].sort((a,b) => Number(b.id===team.captain) - Number(a.id===team.captain));
    const rows = ordered.map(member => {
      const captain = member.id===team.captain;
      const canManage = team.captain===me && !captain;
      return '<li class="dm-team-roster-row">'+memberAvatar(member,40)+
        '<span class="dm-team-roster-person"><b>'+escaped(member.name)+'</b><small>'+
        (captain?'👑 Kaptan':'Üye')+'</small></span>'+
        (canManage?'<details class="dm-team-roster-actions"><summary aria-label="'+escaped(member.name)+' için üye işlemleri">⋯</summary>'+
          '<div class="dm-team-roster-menu">'+
            button('transfer','<span aria-hidden="true">👑</span> Kaptan Yap',member.id)+
            button('remove','<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="7" r="3"/><path d="M1 20v-2a7 7 0 0 1 14 0v2zm15-7h7v2h-7z"/></svg> Takımdan Kov',member.id)+
          '</div></details>':'')+'</li>';
    }).join('');
    const panel = sheet('Takım Üyeleri','<p class="dm-team-roster-count">'+members.length+' üye</p>'+
      '<ul class="dm-team-roster">'+rows+'</ul>'+giftHelp,true);
    const menus = [...panel.querySelectorAll('.dm-team-roster-actions')];
    panel.addEventListener('click', event => {
      if (working && event.target.closest('summary')) event.preventDefault();
      for (const menu of menus) if (!menu.contains(event.target)) menu.open=false;
    });
    panel.addEventListener('keydown', event => {
      const menu = panel.querySelector('details[open]');
      if (!menu || event.key!=='Escape') return;
      event.preventDefault();
      menu.open=false;
      menu.querySelector('summary').focus();
    });
  }

  function settings() {
    const {team, me, members}=snapshot;
    const captain=team.captain===me;
    const contributions=members.map(member=>'<div class="dm-team-info"><strong>'+escaped(member.name)+
      (member.id===team.captain?' · Kaptan':'')+'</strong><p>'+number(member.points)+' haftalık katkı</p></div>').join('');
    const pending=(snapshot.outgoing||[]).map(item=>'<div class="dm-team-info"><strong>'+escaped(item.person)+'</strong><p>'+
      (item.kind==='transfer'?'Kaptanlık teklifi bekliyor':'Takım daveti bekliyor')+'</p>'+button('withdraw','Geri Çek',item.id)+'</div>').join('');
    sheet('Takım Ayarları',contributions+pending+(captain ?
      button('edit','Takım Adı veya Logosunu Değiştir')+button('invite','Üye Davet Et')+button('leave','Takımdan Ayrıl')+button('delete','Takımı Sil') :
      button('leave','Takımdan Ayrıl')));
  }

  function openTeamSearch() {
    sheet('Takıma Katıl',giftHelp+
      '<form data-form="search"><label>Takım ara<input name="name" maxlength="30" placeholder="Takım adı yaz…" autocomplete="off"></label><button type="submit">Ara</button></form>'+
      '<h3 style="margin:4px 0">Mevcut Takımlar</h3><div data-team-results aria-live="polite"></div>');
    return searchTeams('');
  }

  async function searchTeams(name) {
    const panel=dialog;
    const host=panel?.querySelector('[data-team-results]');
    if (!host) return;
    const version=++searchVersion;
    const identity=token();
    host.innerHTML='<p>Takımlar yükleniyor…</p>';
    panel.querySelector('.dm-team-error').textContent='';
    try {
      const result=await manage('search',{name:String(name || '').trim()});
      if (panel!==dialog || version!==searchVersion || identity!==token()) return;
      const rows=Array.isArray(result.rows)?result.rows:[];
      host.innerHTML=rows.map(row=>'<div class="dm-team-list-row">'+image(row.crest)+
        '<b>'+escaped(row.name)+'</b>'+
        (row.requested?
          '<span class="dm-team-invite-sent">Başvuruldu ✓</span>':
          button('join','Başvur',row.id))+'</div>').join('')||
        '<p>Takım bulunamadı.</p>';
      if (rows.length===30) host.insertAdjacentHTML('beforeend','<p><small>İlk 30 takım gösteriliyor. Diğer takımları adlarıyla arayabilirsin.</small></p>');
    } catch (failure) {
      if (panel!==dialog || version!==searchVersion || identity!==token()) return;
      host.innerHTML=failure.profileField ? noticeHtml(failure,'retry-search','Takım aramayı')
        : '<p>'+escaped(failure.message)+'</p>'+button('retry-search','Tekrar Dene');
    }
  }

  async function submit(action, data) {
    if (action==='duel-invite') { dialog?.close();return window.dmLiveDuel?.invite(data.name,{team:true}); }
    if (action==='search') return searchTeams(data.name);
    if (working) return;
    const panel=dialog;
    const identity=token();
    working=true;
    try {
      snapshot=await manage(action,data);
      if (action==='remove' || action==='transfer') teamSwrWrite(token(), snapshot, awards, bonus);
      if (action==='join') {
        
        if (panel===dialog && panel?.querySelector('[data-team-results]')) {
          panel.querySelector('.dm-team-error').textContent='';
          for (const control of panel.querySelectorAll('[data-team-action="join"]')) {
            if (control.dataset.teamId===data.id)
              control.outerHTML='<span class="dm-team-invite-sent">Başvuruldu ✓</span>';
          }
        }
        refreshHome();
        window.yoToast?.('Katılma isteğin gönderildi.');
        return;
      }
      if (dialog===panel) {
        if (panel && Object.hasOwn(panel.dataset,'requestKind') && (action==='accept'||action==='reject')) {
          if (action==='accept') {
            panel.close();
            window.dmFriends?.showArena?.('team');
          } else openRequests(panel.dataset.requestKind);
          window.yoToast?.(action==='accept'?'İstek kabul edildi.':'İstek reddedildi.');
        } else if (action==='remove' || action==='transfer') {
          openMembers();
        } else dialog?.close();
      }
      refreshHome();
      if (action==='invite') window.yoToast?.('Takım daveti gönderildi.');
      if (action==='transfer') window.yoToast?.('Kaptanlık teklifi gönderildi.');
      if (action==='remove') window.yoToast?.('Üye takımdan çıkarıldı.');
    } catch (failure) {
      if (showProfileIssue(failure,identity)) return;
      const status=dialog?.querySelector('.dm-team-error');
      if (status) status.textContent=failure.message;
      else window.yoToast?.(failure.message);
    } finally { working=false; }
  }

  // The ranking tab is a single all-time list; weekly team rewards stay independent.
  function resetRanking(identity=token()) {
    if(rankingOwner===identity)return;
    rankingOwner=identity;
    rankingStates = { cycle: freshRankState(), all: freshRankState() };
  }
  /* Altın Kraliyet canlı sayaçları (Takımlar: 15 gün, Ligler: Pazar 23:59 -> Pazartesi 00:01) */
  const IST_OFFSET = 3 * 3600000;
  const TEAM_ANCHOR_UTC = Date.UTC(2026, 11, 3, 21, 0, 0); // 2026-12-04 00:00:00 Europe/Istanbul
  const TEAM_CYCLE_MS = 15 * 86400000;
  const pad2 = n => String(Math.max(0, Math.floor(n))).padStart(2, '0');
  function remainingFor(kind) {
    const now = Date.now();
    if (kind === 'league') {
      const istNow = now + IST_OFFSET;
      const d = new Date(istNow);
      const dow = (d.getUTCDay() + 6) % 7; // Pazartesi=0 .. Pazar=6
      const monStartIst = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow, 0, 0, 0);
      const monResetIst = monStartIst + 60000; // Pazartesi 00:01:00
      if (istNow < monResetIst) return 0; // 00:00 - 00:01 sıfırlanma anı
      const sunEndIst = monStartIst + 7 * 86400000 - 1000; // Pazar 23:59:59
      return Math.max(0, sunEndIst - istNow);
    }
    const elapsed = Math.max(0, now - TEAM_ANCHOR_UTC);
    return TEAM_CYCLE_MS - (elapsed % TEAM_CYCLE_MS);
  }
  function splitMs(ms) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    return {
      d: pad2(Math.floor(sec / 86400)),
      h: pad2(Math.floor((sec % 86400) / 3600)),
      m: pad2(Math.floor((sec % 3600) / 60)),
      s: pad2(sec % 60)
    };
  }
  function royalSeasonBanner(kind) {
    const isLeague = kind === 'league';
    const t = splitMs(remainingFor(kind));
    const label = isLeague ? 'Hafta bitişine' : 'Sezon Bitişine';
    const copy = isLeague
      ? '<strong>Şampiyonlar Ligi’ni haftalık 1. bitirene</strong> <strong>Premium Pro</strong> hediye!'
      : 'Süre dolduğunda <strong>1. olan takımın</strong> tüm üyelerine <strong>Premium Pro</strong> hediye!';
    return '<div class="dm-royal-season" data-royal-timer="' + (isLeague ? 'league' : 'team') + '">' +
      '<div class="dm-royal-season-top">' +
        '<span class="dm-royal-season-label"><span aria-hidden="true">🏆</span> ' + label + '</span>' +
        '<span class="dm-royal-clock" aria-live="off">' +
          '<span class="dm-royal-pill"><b data-rt="d">' + t.d + '</b>g</span><span class="dm-royal-sep">:</span>' +
          '<span class="dm-royal-pill"><b data-rt="h">' + t.h + '</b>s</span><span class="dm-royal-sep">:</span>' +
          '<span class="dm-royal-pill"><b data-rt="m">' + t.m + '</b>d</span><span class="dm-royal-sep">:</span>' +
          '<span class="dm-royal-pill is-sec"><b data-rt="s">' + t.s + '</b>sn</span>' +
        '</span>' +
      '</div>' +
      '<div class="dm-royal-season-msg">' +
        '<span class="dm-royal-crown-badge" aria-hidden="true">👑</span>' +
        '<p>' + copy + '</p>' +
      '</div>' +
    '</div>';
  }
  function tickRoyalTimers() {
    const nodes = document.querySelectorAll('[data-royal-timer]');
    if (!nodes.length) return;
    nodes.forEach(node => {
      const t = splitMs(remainingFor(node.dataset.royalTimer));
      const set = (k, v) => { const el = node.querySelector('[data-rt="' + k + '"]'); if (el && el.textContent !== v) el.textContent = v; };
      set('d', t.d); set('h', t.h); set('m', t.m); set('s', t.s);
    });
  }
  setInterval(tickRoyalTimers, 1000);
  window.dmRoyalSeason = { banner: royalSeasonBanner, tick: tickRoyalTimers };

  function rankingTabsHtml() {
    return '<nav class="dm-team-ranking-tabs" aria-label="Takım sıralaması dönemi">' +
      '<button type="button" data-team-action="ranking-tab" data-team-id="cycle" aria-pressed="' + (rankingMode === 'cycle') + '">🏆 Yenilmezler</button>' +
      '<button type="button" data-team-action="ranking-tab" data-team-id="all" aria-pressed="' + (rankingMode === 'all') + '">👑 Tüm Zamanlar</button>' +
    '</nav>';
  }

  function rankingMarkup() {
    resetRanking();
    const isCycle = rankingMode === 'cycle';
    const st = rankingStates[rankingMode];
    const header = rankingTabsHtml() + (isCycle
      ? royalSeasonBanner('team')
      : '<p class="dm-team-alltime-note"><span aria-hidden="true">👑</span> Tüm zamanların toplam takım puanları · <strong>Sıfırlanmaz</strong></p>');
    if(!token())return header+'<p class="dm-team-ranking-state">Takım sıralamasını görmek için giriş yap.</p>';
    if(st.error?.profileField) return header+noticeHtml(st.error,'ranking-refresh','Takım sıralamasını');
    const failure = st.error ? '<p class="dm-team-ranking-state" role="status">'+escaped(st.error.message)+'</p>'+button('ranking-refresh','Tekrar Dene') : '';
    if(st.rows===null) return header+(failure || '<p class="dm-team-ranking-state" role="status">Takımlar yükleniyor…</p>');
    if(!st.rows.length)return header+'<p class="dm-team-ranking-state">'+(isCycle?'Bu 15 günlük Yenilmezler döneminde henüz puan toplayan takım yok. İlk puanı sen kazandır!':'Henüz sıralamaya giren takım yok.')+'</p>';
    const myTeam=owner===token()?snapshot?.team?.id:null;
    return header+failure+
      '<ol class="dm-team-ranking-list">'+st.rows.map((row,i)=>{
        const self=myTeam!=null&&String(row.id)===String(myTeam);
        return '<li class="dm-team-ranking-row'+(i===0?' is-leader':'')+(self?' is-own-team':'')+'" data-place="'+(i+1)+'" data-team-action="team-card" data-team-id="'+escaped(row.id)+'" role="button" tabindex="0" aria-label="'+escaped(row.name)+' takım kartını aç">'+
          '<span class="dm-team-rank-number">'+(i===0?'<span class="dm-team-rank-crown" aria-hidden="true">♛</span>':'')+'<b>'+(i+1)+'</b></span>'+
          image(row.crest)+
          '<div class="dm-team-rank-name">'+(i===0?'<span class="dm-team-rank-leader-label">'+(isCycle?'YENİLMEZLER LİDERİ':'LİDER TAKIM')+'</span>':'')+'<b>'+escaped(row.name)+'</b>'+(self?'<small class="dm-team-rank-self">Takımın</small>':'')+'</div>'+
          '<span class="dm-team-rank-points"><strong>'+number(row.points)+'</strong><small>puan</small></span></li>';
      }).join('')+'</ol>';
  }
  function paintRanking() {
    const host=document.querySelector('#tab-meduakis [data-team-ranking]');
    if(host)host.innerHTML=rankingMarkup();
  }
  function refreshScores() {
    void load(true);
    rankingStates.cycle.time=0;
    rankingStates.all.time=0;
    if (document.querySelector('#tab-meduakis [data-team-ranking]')) {
      const st = rankingStates[rankingMode];
      if (st.request) {
        const identity=token();
        void st.request.catch(()=>{}).then(()=>{
          if (identity===token()) void loadRanking(true, rankingMode);
        });
      } else void loadRanking(true, rankingMode);
    }
  }

  async function openTeamCard(teamId) {
    if (!teamId) return;
    sheet('Takım Kartı', '<div class="dm-team-card-body"><p class="dm-team-card-loading" role="status">Takım bilgileri yükleniyor…</p></div>');
    const panel = dialog;
    const host = panel?.querySelector('.dm-team-card-body');
    if (!host) return;
    try {
      const res = await rpc('dm_team_card', { p_team: teamId });
      if (panel !== dialog || !host.isConnected) return;
      if (!res?.ok || !res.team) throw Error(res?.message || 'Takım bilgileri alınamadı.');
      const t = res.team;
      const capNum = t.capacity == null ? null : Number(t.capacity);
      const isFull = !!t.isFull || (capNum !== null && Number(t.memberCount) >= capNum);
      const capText = capNum ? (t.memberCount + ' / ' + capNum + ' Üye') : (t.memberCount + ' Üye · Sınırsız');
      const membersHtml = (Array.isArray(t.members) && t.members.length)
        ? '<ul class="dm-team-card-members">' + t.members.map(m =>
            '<li><span class="dm-tcm-name">' + (m.captain ? '<span aria-hidden="true">👑</span> ' : '<span aria-hidden="true">👤</span> ') + escaped(m.name) + '</span>' +
            (m.captain ? '<small class="dm-tcm-role">Kaptan</small>' : '') + '</li>'
          ).join('') + '</ul>'
        : '<p class="dm-team-card-empty">Henüz üye bilgisi yok.</p>';
      let actionHtml = '';
      if (t.isMember) {
        actionHtml = '<div class="dm-team-card-status is-member">✓ Senin Takımın</div>';
      } else if (t.requested) {
        actionHtml = '<div class="dm-team-card-status is-sent">Katılma isteği gönderildi ✓</div>';
      } else if (t.hasOtherTeam) {
        actionHtml = '<div class="dm-team-card-status">Zaten başka bir takımdasın</div>';
      } else if (isFull) {
        actionHtml = '<div class="dm-team-card-status">Takım şu an dolu (' + capText + ')</div>';
      } else if (t.canJoin) {
        actionHtml = '<button type="button" class="dm-team-card-join" data-team-action="card-join" data-team-id="' + escaped(t.id) + '">🚀 Takıma Katıl</button>';
      }
      host.innerHTML =
        '<div class="dm-team-card-head">' +
          image(t.crest) +
          '<div class="dm-team-card-title">' +
            '<h3>' + escaped(t.name) + '</h3>' +
            '<span class="dm-team-card-count"><span aria-hidden="true">👥</span> ' + escaped(capText) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="dm-team-card-scores">' +
          '<div><small>🏆 Yenilmezler</small><strong>' + number(t.pointsCycle) + ' puan</strong></div>' +
          '<div><small>👑 Tüm Zamanlar</small><strong>' + number(t.pointsAll) + ' puan</strong></div>' +
        '</div>' +
        '<div class="dm-team-card-section-label">Takım Üyeleri (' + t.memberCount + ')</div>' +
        membersHtml +
        '<div class="dm-team-card-actions">' + actionHtml + '</div>' +
        '<p class="dm-team-error" role="alert"></p>';
    } catch (failure) {
      if (panel === dialog && host.isConnected) {
        host.innerHTML = '<p class="dm-team-error" role="alert">' + escaped(failure.message || 'Takım bilgileri yüklenemedi.') + '</p>';
      }
    }
  }

  function rankingHtml() {
    return '<section class="dm-team-ranking" data-team-ranking aria-label="Takım sıralaması">'+rankingMarkup()+'</section>';
  }
  async function loadRanking(force=false, mode=rankingMode) {
    const targetMode = mode === 'all' ? 'all' : 'cycle';
    const identity=token();resetRanking(identity);
    if(!identity)return;
    const st = rankingStates[targetMode];
    if(st.request)return;
    if(!force&&st.time&&Date.now()-st.time<60000)return;
    const request=Promise.resolve().then(()=> targetMode === 'cycle' ? rpc('dm_team_cycle_ranking') : manage('ranking',{period:'all'}));
    st.request=request;st.error=null;if(rankingMode===targetMode)paintRanking();
    try{
      const result=await request;
      if(rankingOwner!==identity||token()!==identity||st.request!==request)return;
      if(result && result.ok === false) throw requestError(result, 'Takım sıralaması yüklenemedi.');
      st.rows=Array.isArray(result.rows)?result.rows:[];st.time=Date.now();
    }catch(failure){
      if(rankingOwner===identity&&token()===identity&&st.request===request){st.error=failure;st.time=Date.now();}
    }finally{
      if(rankingOwner===identity&&token()===identity&&st.request===request){st.request=null;if(rankingMode===targetMode)paintRanking();}
    }
  }

  function inviteStudentRow(student, invited) {
    const {name, state} = student;
    const label = invited.has(name) || state === 'pending' ? 'Davet edildi ✓' :
      {self:'Sen', member:'Takımında', 'other-team':'Takımı var'}[state];
    const face = window.karakterSvg?.(name, 34) || '<span>' + escaped(name.slice(0, 1)) + '</span>';
    return '<div class="dm-team-invite-row"><span class="dm-team-invite-avatar" '+(window.dmMemberAvatar?.attrs(name)||'')+'>' + face + '</span>' +
      '<div class="dm-team-invite-meta"><b>' + escaped(name) + '</b></div>' +
      (label
        ? '<span class="dm-team-invite-sent">' + label + '</span>'
        : '<button type="button" class="dm-team-invite-btn" data-team-action="invite-direct" data-team-id="' + escaped(name) + '">Davet Et</button>') +
      '</div>';
  }

  function openInviteSheet() {
    sheet('Üye Davet Et',
      '<label>Kullanıcı adı<input type="search" name="name" maxlength="80" autocomplete="off" placeholder="Kullanıcı adı yaz…"></label>' +
      '<div class="dm-team-invite-section"><div class="dm-team-invite-head"><strong>Tüm Öğrenciler</strong></div>' +
      '<p class="dm-team-invite-empty" data-team-invite-status role="status"></p>' +
      '<div class="dm-team-invite-list" data-team-invite-list></div>' +
      '<button type="button" data-team-invite-more hidden>Daha Fazla Göster</button></div>');
    const panel = dialog;
    const input = panel.querySelector('input[name="name"]');
    const host = panel.querySelector('[data-team-invite-list]');
    const status = panel.querySelector('[data-team-invite-status]');
    const more = panel.querySelector('[data-team-invite-more]');
    const identity = token();
    let cursor = null;
    let revision = 0;
    let debounce;

    async function loadPage(version) {
      if (version !== revision || panel !== dialog || identity !== token()) return;
      more.disabled = true;
      status.textContent = 'Öğrenciler yükleniyor…';
      try {
        const result = await rpc('dm_team_invite_students', {p_query:input.value.trim(), p_after:cursor});
        if (version !== revision || panel !== dialog || identity !== token()) return;

        const invited = new Set((snapshot?.outgoing || []).filter(item => item.kind === 'invite').map(item => item.person));
        host.insertAdjacentHTML('beforeend', result.rows.map(student => inviteStudentRow(student, invited)).join(''));
        cursor = result.next;
        more.hidden = !cursor;
        more.textContent = 'Daha Fazla Göster';
        status.textContent = host.childElementCount ? '' : 'Kullanıcı bulunamadı.';
      } catch (failure) {
        if (version !== revision || panel !== dialog || identity !== token()) return;
        if (showProfileIssue(failure,identity)) return;
        status.textContent = failure.message;
        more.hidden = false;
        more.textContent = 'Tekrar Dene';
      } finally {
        if (version === revision) more.disabled = false;
      }
    }

    input.addEventListener('input', () => {
      const version = ++revision;
      clearTimeout(debounce);
      cursor = null;
      host.replaceChildren();
      more.hidden = true;
      status.textContent = 'Öğrenciler aranıyor…';
      debounce = setTimeout(() => void loadPage(version), 250);
    });
    more.onclick = () => void loadPage(revision);
    panel.addEventListener('close', () => clearTimeout(debounce), {once:true});
    void loadPage(revision);
  }

  const clickGameCard = selector => {
    const card = document.querySelector(selector);
    if (!card) return false;
    const play = card.querySelector('.farm-launch-play:not([hidden]), .launch-premium-pro, button');
    if (play) { play.click(); return true; }
    card.click();
    return true;
  };
  const premiumGames = {
    balikci: {title:'Papi Balıkçı', art:'papi-kelime-avi/cover.svg', rule:'Üç ada, kelimeli balıklar', open:()=>{ if(!clickGameCard('[data-gg-source="papi-kelime-avi"]')) window.yoToast?.('Papi Balıkçı yükleniyor.'); }},
    surf: {title:'Papi Dalga Sörfü', art:'games-assets/launch-surf.webp', rule:'3 doğru kelime', open:options=>window.papiDalgaSorfuAc(options)},
    goal: {title:'Kelime Golü 3D', art:'games-assets/launch-goal.webp', rule:'En az %60 doğru', open:options=>window.dmPremiumSkillGames.open('word-goal',options)},
    slingshot: {title:'Papi Sapan Fırtınası', art:'premium-assets/sapan-firtinasi/cover.webp', rule:'3 doğru kelime', open:options=>window.papiSapanFirtinasiAc(options)},
    farm: {title:'Papi Farm', art:'games-assets/launch-farm.webp', rule:'Çiftliğini kur ve keşfet', open:()=>{ if(!clickGameCard('[data-papi-farm-launch]')) window.yoToast?.('Papi Farm yükleniyor.'); }},
    hazine: {title:'Papi Hazine Avı', art:'premium-assets/hazine-avi/cover.webp', rule:'Premium Pro’ya Özel', open:()=>{ if(window.dmPapiHazineAvi?.open) window.dmPapiHazineAvi.open(); else if(!clickGameCard('[data-pha-launch]')) window.yoToast?.('Papi Hazine Avı lansmanı yakında!'); }},
    gallop: {title:'Papi Dörtnala', art:'games-assets/launch-dortnala.webp', rule:'Premium Pro’ya Özel', open:()=>{ if(!clickGameCard('#papiDortnalaPremium') && !clickGameCard('[data-gg-source="papi-dortnala"]')) window.yoToast?.('Papi Dörtnala yakında!'); }},
    kafa: {title:'Papi Kafa Kupası', art:'papi-kafa-kupasi/cover.webp', rule:'Premium Pro’ya Özel', open:()=>{ if(!clickGameCard('[data-gg-source="papi-kafa-kupasi"]')) window.yoToast?.('Papi Kafa Kupası yükleniyor.'); }},
    vinc: {title:'Papi Vinç Operatörü', art:'games-assets/launch-vinc-operatoru.webp', rule:'Premium Pro’ya Özel', open:()=>{ if(window.dmVincOperatoru?.open) window.dmVincOperatoru.open(); else if(!clickGameCard('[data-gg-source="papi-vinc-operatoru"]')) window.yoToast?.('Papi Vinç Operatörü yükleniyor.'); }}
  };

  function premiumSheetHtml() {
    const cards=Object.entries(premiumGames).map(([id,game])=>
      '<button type="button" class="dm-team-premium-card" data-team-action="team-game" data-team-id="'+id+'"'+(game.open?'':' disabled')+'>'+
      '<img src="'+game.art+'" alt="" decoding="async">'+
      '<span class="dm-team-premium-copy"><b>'+game.title+'</b><small>'+(game.rule||'Yakında')+'</small></span>'+
      (game.open?'<span class="dm-team-game-arrow" aria-hidden="true">›</span>':'')+'</button>').join('');
    return '<p class="dm-team-game-bonus"><img src="premium-assets/kelime-eslestirme/icon-crown.webp" alt="">'+
      '<span>Oyun hedefini tamamla, <strong>takımına +10 puan</strong> kazandır.</span></p>'+
      '<div class="dm-team-premium-grid">'+cards+'</div>';
  }

  function duelSheetHtml() {
    const modes=[
      ['live','Canlı Düello','Anlık eşleşme', 'friends-assets/papi-duel-arena.webp'],
      ['race','Canlı Kelime Yarışı','45 saniyelik yarış','friends-assets/duel-b-race-icon.webp'],
      ['sapan','Sapan Düellosu','5 tur · Kazan, +10 takım puanı al','friends-assets/duel-b-sapan-icon.webp'],
      ['sentence-race','Cümle Yarışı','İlk bitişe ulaş · +10 takım puanı al','games-assets/arena-v1/blue-car.webp'],
      ['papi','Papi’ye Karşı Oyna','Beklemeden hızlı maç','friends-assets/papi-duel-petrol.webp']
    ];
    return '<p class="dm-team-game-bonus"><span>Klasik düellolarda ve Kelime Yarışı’nda en az %60 başarıyla bitir. Sapan Düellosu’nu kazan veya Cümle Yarışı’nı birinci bitir. <strong>Takımına +10 puan</strong> kazandır.</span></p>'+
      '<div class="dm-team-duel-panel">'+modes.map(([id,title,copy,art])=>
        '<button type="button" class="dm-team-duel-option" data-team-action="'+id+'">'+
        '<img src="'+art+'" alt="" decoding="async"><span><b>'+title+'</b><small>'+copy+'</small></span>'+
        '<span class="dm-team-game-arrow" aria-hidden="true">›</span></button>').join('')+'</div>';
  }

  async function act(control) {
    const {teamAction:action,teamId:id}=control.dataset;
    const identity=token();
    try {
      switch(action) {
        case 'refresh': {
          control.disabled = true;
          try { await load(true); }
          finally { control.disabled = false; }
          return;
        }
        case 'complete-profile': dialog?.close(); return await window.kisiselBilgilerAc?.();
        case 'close': return dialog?.close();
        case 'create': return sheet('Takım Oluştur',giftHelp+teamForm(null));
        case 'edit': return sheet('Takım Adı ve Logosu',teamForm(snapshot.team));
        case 'settings': return settings();
        case 'members': return openMembers();
        case 'member-card': {
          const member = owner===identity && snapshot?.members.find(person=>person.id===id);
          if (member) return window.dmUserCard?.open(member.name,control,{teamMember: id===snapshot.me ? null : id});
          return;
        }
        case 'invite': return void openInviteSheet();
        case 'invite-direct': {
          if (working || !id) return;
          const panel = dialog;
          const status = panel?.querySelector('.dm-team-error');
          if (status) status.textContent = '';
          working = true;
          control.disabled = true;
          control.textContent = 'Gönderiliyor…';
          try {
            snapshot = await manage('invite', { name: id });
            refreshHome();
            if (panel === dialog) {
              for (const rowButton of panel.querySelectorAll('[data-team-action="invite-direct"]')) {
                if (rowButton.dataset.teamId === id)
                  rowButton.outerHTML = '<span class="dm-team-invite-sent">Davet edildi ✓</span>';
              }
            }
            window.yoToast?.(id + ' için takım daveti gönderildi.');
          } catch (failure) {
            control.disabled = false;
            control.textContent = 'Davet Et';
            if (showProfileIssue(failure,identity)) return;
            if (panel === dialog && status) status.textContent = failure.message;
            else window.yoToast?.(failure.message);
          } finally { working = false; }
          return;
        }
        case 'search': return openTeamSearch();
        case 'requests': return openRequests(id);
        case 'retry-search': return searchTeams(dialog?.querySelector('input[name="name"]')?.value);
        case 'join': {
          if (working || !id) return;
          control.disabled=true;
          control.textContent='Gönderiliyor…';
          await submit('join',{id});
          if (control.isConnected) {
            control.disabled=false;
            control.textContent='Başvur';
          }
          return;
        }
        case 'team-card': return void openTeamCard(id);
        case 'card-join': {
          if (working || !id) return;
          working = true;
          control.disabled = true;
          control.textContent = 'Gönderiliyor…';
          try {
            snapshot = await manage('join', { id });
            refreshHome();
            control.outerHTML = '<div class="dm-team-card-status is-sent">Katılma isteği gönderildi ✓</div>';
            window.yoToast?.('Takıma katılma isteğin gönderildi!');
          } catch (failure) {
            control.disabled = false;
            control.textContent = '🚀 Takıma Katıl';
            const status = dialog?.querySelector('.dm-team-error');
            if (status) status.textContent = failure.message;
            else window.yoToast?.(failure.message);
          } finally { working = false; }
          return;
        }
        case 'ranking-tab': {
          const next = id === 'all' ? 'all' : 'cycle';
          if (rankingMode !== next) {
            rankingMode = next;
            paintRanking();
          }
          return await loadRanking(false, next);
        }
        case 'ranking-refresh': return await loadRanking(true, rankingMode);
        case 'premium': return sheet('Premium Oyunlar',premiumSheetHtml(),'premium');
        case 'team-game': {
          const game=premiumGames[id];
          if(!game?.open)return;
          dialog?.close();
          return game.open({team:true});
        }
        case 'duel': return sheet('Takım Düelloları',duelSheetHtml(),'duel');
        case 'sapan': dialog?.close();return window.dmSapanDuel?.start?.({team:true});
        case 'race': dialog?.close();return window.dmWordRace?.start?.({team:true});
        case 'sentence-race': dialog?.close();return window.dmLiveDuel?.startLive?.({team:true,mode:'race'});
        case 'live': case 'papi': dialog?.close();return window.dmLiveDuel?.[action==='live'?'startLive':'startPapi']({team:true});
        case 'remove': {
          const member = snapshot?.members.find(person => person.id===id);
          if (!member || snapshot.team?.captain!==snapshot.me || id===snapshot.me || working) return;
          return sheet('Takımdan Kov','<p>'+escaped(member.name)+' takımdan çıkarılsın mı?</p><div class="dm-team-buttons">'+
            button('members','Vazgeç')+button('confirm-remove','Takımdan Kov',id)+'</div>',true);
        }
        case 'delete': case 'leave':
          return sheet(control.textContent,'<p>Bu işlemi onaylıyor musun?</p><div class="dm-team-buttons">'+
            button('close','Vazgeç')+button('confirm-'+action,'Onayla',id)+'</div>');
        case 'confirm-delete': case 'confirm-leave': case 'confirm-remove':
          return submit(action.slice('confirm-'.length),{id});
        case 'accept': case 'reject': case 'transfer': case 'withdraw': return submit(action,{id});
        case 'claim': {
          if (working) return;
          const award=awards[Number(id)]; if (!award) return;
          working=true;
          try {
            const result=await rpc('dm_team_rewards',{p_week:award.week,p_team:award.team});
            if(result.yo) window.dmApplyRewardState?.(result.yo,typeof aktifOgrenciAdi!=='undefined'?aktifOgrenciAdi:'');
            awards=result.awards;bonus=result.bonusEnergy;refreshHome();
            window.dmProgression?.refresh?.(true);
          } finally {working=false;}
          return;
        }
      }
    } catch (failure) { if (!showProfileIssue(failure,identity)) window.yoToast?.(failure.message); }
  }

  document.addEventListener('dm:login',()=>void load(true));
  document.addEventListener('dm:kisisel-bilgiler', () => {
    if (owner === token() && error?.profileField) void load(true);
    if (rankingOwner === token() && rankingError?.profileField) void loadRanking(true);
  });
  document.addEventListener('dm:logout',()=>{owner='';snapshot=null;resetRanking('');announcedRequests.clear();dialog?.close();});
  let lastVisTeamLoad=0;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token()&&Date.now()-lastVisTeamLoad>30000){lastVisTeamLoad=Date.now();void load();}});
  setInterval(()=>{if(token()&&!document.hidden){paintExpiry();maybeOpenRequest();void load();}},60000);
  setTimeout(()=>{if(token()&&!document.hidden)void load();},1500);
  window.dmTeam={
    navigateRequests,
    html, load, act, settings, rankingHtml, loadRanking,
    energyGift: (recipient,amount=null) => rpc('dm_team_energy_gift',{p_recipient:recipient,p_amount:amount}),
    ticket:async kind=>(await manage('ticket',{kind})).ticket,
    premiumTicket(runId) {
      const identity=token();
      for(const [key,value] of premiumTickets)if(value.owner!==identity||value.until<Date.now())premiumTickets.delete(key);
      if(!premiumTickets.has(runId)){
        const request=manage('ticket',{kind:'premium'}).then(data=>data.ticket).catch(error=>{premiumTickets.delete(runId);throw error;});
        premiumTickets.set(runId,{owner:identity,until:Date.now()+14*60000,request});
      }
      return premiumTickets.get(runId).request;
    },
    refreshScores,
    credited:points=>{window.yoToast?.('Takımına +'+points+' puan');refreshScores();}
  };
})();
