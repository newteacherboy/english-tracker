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
  const games = {
    'word-goal': ['Kelime Golü', () => window.dmPremiumSkillGames.open('word-goal', {team:true})],
    'cloud-flight': ['Kaptan Pilot Papi', () => window.premiumBulutUcusuAc({team:true})],
    rally: ['Kelime Rallisi', () => window.ralliOyunAc({team:true})]
  };

  let owner = '';
  let rankingOwner = '', rankingRows = null, rankingError = '', rankingTime = 0, rankingRequest = null;
  let snapshot = null;
  let awards = [];
  let bonus = 0;
  let error = null;
  let loadedAt = 0;
  let loading = false;
  let working = false;
  let dialog = null;
  const announcedRequests = new Set();
  let searchVersion = 0;
  let premiumSessionOwner = '';
  const premiumTickets = new Map();
  const cardToGame = {
    kelimeGoluSolo: 'word-goal',
    premiumCloudFlightActivity: 'cloud-flight'
  };
  const norm = value => String(value || '').trim().toLocaleLowerCase('tr');
  const armPremiumSession = () => { premiumSessionOwner = token(); };
  const clearPremiumSession = () => { premiumSessionOwner = ''; };
  const isPremiumSession = () => Boolean(premiumSessionOwner && premiumSessionOwner === token() && snapshot?.team);
  function launchPremiumCard(card) {
    if (!isPremiumSession() || !card) return false;
    let key = cardToGame[card.id];
    if (!key && /ralliOyunAc/i.test(String(card.getAttribute?.('onclick') || ''))) key = 'rally';
    if (!key || !games[key]) return false;
    void games[key][1]();
    return true;
  }
  document.addEventListener('click', event => {
    const tab = event.target?.closest?.('#bottomNavMobile [data-ekran]');
    if (tab && tab.dataset.ekran !== 'tab-aktiviteler') clearPremiumSession();
  }, true);
  document.addEventListener('dm:logout', () => { clearPremiumSession(); teamSwrPurge(); });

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
  const refreshHome = () => { window.dmFriends?.redrawArena?.(); paintRanking(); };

  async function load(force = false) {
    const current = token();
    if (current !== owner) {
      owner = current; snapshot = null; awards = []; bonus = 0; loadedAt = 0; error = null; loading = false;
      clearPremiumSession(); dialog?.close(); premiumTickets.clear(); announcedRequests.clear();
      const cached = teamSwrRead(current);
      if (cached) {
        snapshot = cached.snapshot; awards = cached.awards; bonus = cached.bonus;
        refreshHome();
      }
    }
    if (!current || working || loading || (!force && Date.now()-loadedAt<30000)) return;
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
    if (dialog || working || document.hidden || document.querySelector('dialog[open],.dm-center-detail-layer,.dm-center-layer')) return;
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

  function noticeHtml() {
    const profile = error.profileField;
    const title = profile ? 'Bilgilerini tamamla' : 'Takımım şu anda açılamadı';
    const detail = profile === 'email' ? 'Takımım’ı kullanmak için geçerli bir e-posta adresi ekle ve öğrenme bilgilerini kaydet.'
      : profile ? 'Takımım’ı kullanmak için iletişim ve öğrenme bilgilerini tamamla.'
      : error.message || 'Biraz sonra tekrar dene.';
    const icon = profile
      ? '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'
      : '<circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/>';
    return '<section class="dm-team-notice" aria-labelledby="dmTeamNoticeTitle">' +
      '<div class="dm-team-notice-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg></div>' +
      '<div class="dm-team-notice-copy" role="status"><h2 id="dmTeamNoticeTitle">' + title + '</h2>' +
      '<p>' + escaped(detail) + '</p></div><div class="dm-team-notice-actions">' +
      (profile ? button('complete-profile','Bilgilerimi Tamamla <span aria-hidden="true">›</span>') : '') +
      button('refresh','Tekrar Dene') + '</div></section>';
  }

  function html() {
    if (owner!==token() || !snapshot) return owner===token() && error ? noticeHtml() :
      '<section class="dm-team-card" role="status">Takım yükleniyor…</section>';
    const team=snapshot.team;
    const portraits=snapshot.members.slice(0,3).map(person=>'<span title="'+escaped(person.name)+'" '+
      (window.dmMemberAvatar?.attrs(person.name)||'')+'>'+portrait(person.name,24)+'</span>').join('');
    const reward = rewardRows();
    if (!team) return '<section class="dm-team-intro">'+image(1)+
      '<div><h2>Takımını Kur</h2><p>Arkadaşlarınla birlikte yarış.</p></div></section>'+
      '<div class="dm-team-entry">'+
      button('create','<i class="dm-team-entry-art" aria-hidden="true"></i><span><b>Takım Oluştur</b></span><em aria-hidden="true">›</em>')+
      button('search','<i class="dm-team-entry-art" aria-hidden="true"></i><span><b>Takıma Katıl</b><small>Var olan bir takıma katılarak hemen yarışa başla.</small></span><em aria-hidden="true">›</em>')+'</div>'+
      requestSection('invite','Davetler')+requestRows(pendingRequests('transfer'))+reward;
    const capacity = snapshot.capacity === null ? null : Number(snapshot.capacity) || 3;
    const emptySlots = capacity === null ? 0 : Math.max(0, capacity - snapshot.members.length);
    const isCaptain = team.captain === snapshot.me;
    const pointsVal = Number(snapshot.points) || 0;
    const thresholdPct = Math.min(100, Math.round((pointsVal / 150) * 100));
    const activity=(snapshot.latest?'<p class="dm-team-info">'+escaped(snapshot.latest.name)+' takıma +10 puan kazandırdı.</p>':'')+
      (isCaptain?requestSection('join','Başvurular'):'')+requestRows(pendingRequests('transfer'))+reward+
      (bonus?'<p class="dm-team-info">Takım ödülünden kullanılabilir +'+number(bonus)+' enerji</p>':'');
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
      '</div>' +
      '<div class="dm-team-score-bar">' +
        '<div class="dm-team-score-progress">' +
          '<div class="dm-team-score-nums"><strong>' + number(pointsVal) + ' puan</strong><small>/ 150 eşik</small></div>' +
          '<div class="dm-team-threshold-bar" role="progressbar" aria-label="Ödül eşiği" aria-valuenow="' + Math.min(pointsVal, 150) + '" aria-valuemin="0" aria-valuemax="150"><i style="width:' + thresholdPct + '%"></i></div>' +
        '</div>' +
      '</div></section>' +
      '<div class="dm-team-buttons">'+button('premium','<img class="dm-team-action-icon" src="premium-assets/kelime-eslestirme/icon-crown.webp" alt=""><span>Premium Oyna</span>')+button('duel','<span class="dm-team-action-icon" aria-hidden="true">⚔</span><span>Düello Başlat</span>')+'</div>'+
      tasks()+(activity?'<details class="dm-team-activity"><summary>Takım Hareketleri'+(pending?' <b>('+pending+')</b>':'')+'</summary>'+activity+'</details>':'');
  }

  function sheet(title, content, membersSheet = false) {
    dialog?.close();
    const panel = document.createElement('dialog');
    panel.className=membersSheet?'dm-team-sheet dm-team-members-sheet':'dm-team-sheet';
    panel.setAttribute('aria-labelledby','dmTeamSheetTitle');
    const close = membersSheet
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
    panel.addEventListener('close',()=>{panel.remove();if(dialog===panel)dialog=null;});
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
      return '<li class="dm-team-roster-row"><span class="dm-team-roster-avatar" '+(window.dmMemberAvatar?.attrs(member.name)||'')+'>'+portrait(member.name,40)+'</span>'+
        '<span class="dm-team-roster-person"><b>'+escaped(member.name)+'</b><small>'+
        (captain?'👑 Kaptan':'Üye')+'</small></span>'+
        (canManage?'<details class="dm-team-roster-actions"><summary aria-label="'+escaped(member.name)+' için üye işlemleri">⋯</summary>'+
          '<div class="dm-team-roster-menu">'+
            button('transfer','<span aria-hidden="true">👑</span> Kaptan Yap',member.id)+
            button('remove','<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="7" r="3"/><path d="M1 20v-2a7 7 0 0 1 14 0v2zm15-7h7v2h-7z"/></svg> Takımdan Kov',member.id)+
          '</div></details>':'')+'</li>';
    }).join('');
    const panel = sheet('Takım Üyeleri','<p class="dm-team-roster-count">'+members.length+' üye</p>'+
      '<ul class="dm-team-roster">'+rows+'</ul>',true);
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
    sheet('Takıma Katıl',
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
      if (panel===dialog && version===searchVersion && identity===token())
        host.innerHTML='<p>'+escaped(failure.message)+'</p>'+button('retry-search','Tekrar Dene');
    }
  }

  async function submit(action, data) {
    if (action==='duel-invite') { dialog?.close();return window.dmLiveDuel?.invite(data.name,{team:true}); }
    if (action==='search') return searchTeams(data.name);
    if (working) return;
    const panel=dialog;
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
      const status=dialog?.querySelector('.dm-team-error');
      if (status) status.textContent=failure.message;
      else window.yoToast?.(failure.message);
    } finally { working=false; }
  }

  // The ranking tab is a single all-time list; weekly team rewards stay independent.
  function resetRanking(identity=token()) {
    if(rankingOwner===identity)return;
    rankingOwner=identity;rankingRows=null;rankingError='';rankingTime=0;rankingRequest=null;
  }
  function rankingMarkup() {
    resetRanking();
    if(!token())return '<p class="dm-team-ranking-state">Takım sıralamasını görmek için giriş yap.</p>';
    if(rankingRows===null){
      return rankingError?'<p class="dm-team-ranking-state">'+escaped(rankingError)+'</p>'+button('ranking-refresh','Tekrar Dene'):'<p class="dm-team-ranking-state" role="status">Takımlar yükleniyor…</p>';
    }
    if(!rankingRows.length)return '<p class="dm-team-ranking-state">Henüz sıralamaya giren takım yok.</p>';
    const myTeam=owner===token()?snapshot?.team?.id:null;
    return (rankingError?'<p class="dm-team-ranking-state" role="status">'+escaped(rankingError)+'</p>'+button('ranking-refresh','Tekrar Dene'):'')+
      '<ol class="dm-team-ranking-list">'+rankingRows.map((row,i)=>{
        const self=myTeam!=null&&String(row.id)===String(myTeam);
        return '<li class="dm-team-ranking-row'+(i===0?' is-leader':'')+(self?' is-own-team':'')+'" data-place="'+(i+1)+'">'+
          '<span class="dm-team-rank-number">'+(i===0?'<span class="dm-team-rank-crown" aria-hidden="true">♛</span>':'')+'<b>'+(i+1)+'</b></span>'+
          image(row.crest)+
          '<div class="dm-team-rank-name">'+(i===0?'<span class="dm-team-rank-leader-label">LİDER TAKIM</span>':'')+'<b>'+escaped(row.name)+'</b>'+(self?'<small class="dm-team-rank-self">Takımın</small>':'')+'</div>'+
          '<span class="dm-team-rank-points"><strong>'+number(row.points)+'</strong><small>puan</small></span></li>';
      }).join('')+'</ol>';
  }
  function paintRanking() {
    const host=document.querySelector('#tab-meduakis [data-team-ranking]');
    if(host)host.innerHTML=rankingMarkup();
  }
  function rankingHtml() {
    return '<section class="dm-team-ranking" data-team-ranking aria-label="Takım sıralaması">'+rankingMarkup()+'</section>';
  }
  async function loadRanking(force=false) {
    const identity=token();resetRanking(identity);
    if(!identity)return;
    if(rankingRequest)return;
    if(!force&&rankingTime&&Date.now()-rankingTime<60000)return;
    const request=Promise.resolve().then(()=>manage('ranking',{period:'all'}));
    rankingRequest=request;rankingError='';paintRanking();
    try{
      const result=await request;
      if(rankingOwner!==identity||token()!==identity||rankingRequest!==request)return;
      rankingRows=Array.isArray(result.rows)?result.rows:[];rankingTime=Date.now();
    }catch(failure){
      if(rankingOwner===identity&&token()===identity&&rankingRequest===request){rankingError=failure.message;rankingTime=Date.now();}
    }finally{
      if(rankingOwner===identity&&token()===identity&&rankingRequest===request){rankingRequest=null;paintRanking();}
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

  function duelSheetHtml() {
    return '<div class="dm-team-duel-panel">' +
      '<div class="dm-team-duel-badge"><span aria-hidden="true">⚔️</span> En az %60 doğruyla tamamla, takımına <strong>+10 puan</strong> kazandır!</div>' +
      '<button type="button" class="dm-team-duel-card is-live" data-team-action="live">' +
        '<span class="dm-team-duel-art" aria-hidden="true">⚡</span>' +
        '<span class="dm-team-duel-copy"><span class="dm-team-duel-tag">Anlık Eşleşme</span><b>Canlı Düello</b><small>Gerçek bir rakibe karşı yarış, takımını zirveye taşı</small></span>' +
        '<em class="dm-team-duel-go" aria-hidden="true">›</em>' +
      '</button>' +
      '<button type="button" class="dm-team-duel-card is-race" data-team-action="race">' +
        '<span class="dm-team-duel-art is-race-art" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M3 15l2.6-6A2 2 0 0 1 7.4 8h9.2a2 2 0 0 1 1.8 1l2.6 6v4h-3v-2H6v2H3zM5 13h14m-12 2h1m8 0h1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span class="dm-team-duel-copy"><span class="dm-team-duel-tag">45 Saniyelik Canlı Yarış</span><b>Canlı Kelime Yarışı</b><small>Doğru kelimeleri topla, takımına katkı kazandır</small></span>' +
        '<em class="dm-team-duel-go" aria-hidden="true">›</em>' +
      '</button>' +
      '<button type="button" class="dm-team-duel-card is-papi" data-team-action="papi">' +
        '<span class="dm-team-duel-art is-papi-art" aria-hidden="true"></span>' +
        '<span class="dm-team-duel-copy"><span class="dm-team-duel-tag">Hızlı Maç</span><b>Papi’ye Karşı Oyna</b><small>Beklemeden Papi ile yarışıp takım görevini tamamla</small></span>' +
        '<em class="dm-team-duel-go" aria-hidden="true">›</em>' +
      '</button>' +
    '</div>';
  }

  async function act(control) {
    const {teamAction:action,teamId:id}=control.dataset;
    try {
      switch(action) {
        case 'refresh': {
          control.disabled = true;
          try { await load(true); }
          finally { control.disabled = false; }
          return;
        }
        case 'complete-profile': return await window.kisiselBilgilerAc?.();
        case 'close': return dialog?.close();
        case 'create': return sheet('Takım Oluştur',teamForm(null));
        case 'edit': return sheet('Takım Adı ve Logosu',teamForm(snapshot.team));
        case 'settings': return settings();
        case 'members': return openMembers();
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
        case 'ranking-refresh': return await loadRanking(true);
        case 'premium': {
          armPremiumSession();
          dialog?.close();
          window.dmOpenGamesHome?.();
          window.dmGamesUI?.enter?.();
          window.yoToast?.('Kelime Golü’nü en az %60 doğrulukla bitirdiğinde takıma +10 puan kazandırırsın.');
          return;
        }
        case 'game': dialog?.close(); return await games[id]?.[1]();
        case 'duel': return sheet('Takım için Düello Başlat', duelSheetHtml());
        case 'race': dialog?.close();return window.dmWordRace?.start?.({team:true});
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
    } catch (failure) { window.yoToast?.(failure.message); }
  }

  document.addEventListener('dm:login',()=>void load(true));
  document.addEventListener('dm:kisisel-bilgiler', () => {
    if (owner === token() && error?.profileField) void load(true);
  });
  document.addEventListener('dm:logout',()=>{owner='';snapshot=null;resetRanking('');announcedRequests.clear();dialog?.close();});
  let lastVisTeamLoad=0;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token()&&Date.now()-lastVisTeamLoad>30000){lastVisTeamLoad=Date.now();void load();}});
  setInterval(()=>{if(token()&&!document.hidden){paintExpiry();maybeOpenRequest();void load();}},60000);
  setTimeout(()=>{if(token()&&!document.hidden)void load();},1500);
  window.dmTeam={
    navigateRequests,
    html, load, act, settings, rankingHtml, loadRanking,
    isPremiumSession, launchPremiumCard, clearPremiumSession,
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
    credited:points=>{window.yoToast?.('Takımına +'+points+' puan');void load(true);}
  };
})();
