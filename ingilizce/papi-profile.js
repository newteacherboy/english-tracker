(() => {
  'use strict';
  const names = {
    free: 'Klasik|Yağmurlu|Bahçıvan|Piknikçi|Kış|Kitap Kurdu',
    gold: 'Neon Yarışçı|Gece Seferi Makinisti|Mercan Arena|Buz Arenası|Balıkçı Reis|Dev Dalga Sörfçüsü|Altın Vinç Operatörü|Kelime Golü Kalecisi|Sapan Fırtınası Pilotu|Cümle Yarışı Şampiyonu|Şampiyonlar Ligi|Parkur Efsanesi|Kelime Bankası Muhafızı|Takım Kaptanı|Drift Pilotu|Kutup Işıkları Kâşifi|Şimşek Avcısı|Volkan Bilimcisi|Astronot|Derin Deniz Dalgıcı|Mucit|Robotik Papi|Ay Işığı Büyücüsü|Festival DJ|Kar Heykeltıraşı|Çöl Ralli Pilotu|Orman Koruyucusu|Sonbahar Fenercisi|Bulutların Pilotu|Resif Fotoğrafçısı',
    level: 'Parkur Çırağı|Kelime Kartçısı|Ses Dedektifi|Telaffuz Ustası|Parkur Kâşifi|Bulut Gözlemcisi|Sonbahar Yaprakçısı|Sınıf Bingocusu|Harf Dizici|Vinç Stajyeri|Mini Sörfçü|Puslu Sabah|Uçurtmacı|Futbolcu|Ada Balıkçısı|Basketbolcu|Bisikletçi|Ressam|Kampçı|Dalga Sörfçüsü|Eşini Bul|Quiz Sunucusu|Bahar Çiçekçisi|Kar Küreyici|Takım Sancaktarı|Kelime Yarışçısı|Dostluk Düellocusu|Gece Fotoğrafçısı|Gökkuşağı|Fener Kaptanı|Fener Balıkçısı|Kayakçı|Kelime Golü Forveti|Fırtına Gözlemcisi|Öğretmen Papi|Cümle Ustası|Dağcı|Lig Kupası Finalisti|Parkur Rehberi|Zirve Papi'
  };
  const catalog = Object.entries(names).flatMap(([group, list]) => list.split('|').map((name, i) => ({
    id: group + '-' + (i + 1), group, name, level: i + 1, price: 350 + 150 * Math.floor(i / 5)
  })));
  const byId = new Map(catalog.map(item => [item.id, item]));
  const account = () => typeof aktifOgrenciAdi === 'undefined' ? '' : aktifOgrenciAdi;
  const state = () => typeof yo === 'undefined' ? null : yo;
  const owned = item => (state()?.karakter?.papiOwned || []).includes(item.id);
  const current = () => state()?.karakter?.papi;
  const level = () => window.dmProgression?.level?.() || 1;
  const money = n => n.toLocaleString('tr-TR') + ' altın';
  const markup = (id, size, lazy = false) => byId.has(id) ? `<img class="dm-papi-avatar" src="avatar-assets/papi/${id}.webp" width="${Math.max(1, Math.min(512, Number(size) || 48))}" alt="" decoding="async"${lazy ? ' loading="lazy"' : ''}>` : '';
  let dialog, preparingOwner = '', nextPreparation = 0;

  function open(mode = 'profile') {
    if (!state() || !account() || window.dmGuestMode || window.dmTeacherPortalMode || account().toLowerCase() === 'teacher' || (typeof siniftaOynananOgrenci !== 'undefined' && siniftaOynananOgrenci)) return;
    if (dialog?.open) return;
    const first = mode === 'start';
    const owner = account();
    const needsIntro = !state()?.karakter?.cins && !state()?.dmPapiIlkTanitim;
    let group = mode === 'profile' ? 'gold' : mode === 'start' ? 'free' : 'gold';
    let selected = first && !byId.has(current()) ? 'free-1' : current() || 'free-1';
    let gender = state()?.karakter?.cins || '';
    if (first && selected !== 'character' && !selected.startsWith('free-')) selected = 'free-1';
    let busy = false;
    const panel = document.createElement('dialog');
    dialog = panel;
    panel.className = 'dm-papi-profile' + (first ? ' ka-perde dm-papi-first' : '');
    panel.setAttribute('aria-labelledby', 'dmPapiProfileTitle');
    panel.innerHTML = `<header><h2 id="dmPapiProfileTitle">${first ? 'Profil görünümünü seç' : mode === 'shop' ? 'Altın Papi Koleksiyonu' : 'Profil resmi'}</h2>${first ? '<p>Karakterini ve profilinde görünecek resmi seç.</p>' : '<button type="button" data-close aria-label="Kapat">✕</button>'}</header>${first ? '<fieldset class="dm-papi-gender"><legend>Karakter seçimi (zorunlu)</legend><button type="button" data-gender="k">Kız karakter</button><button type="button" data-gender="e">Erkek karakter</button></fieldset>' : ''}${mode !== 'shop' ? '<button type="button" class="dm-papi-character-choice" data-character>Giydirilebilir karakterimi göster</button>' : ''}<div class="dm-papi-preview"></div>${mode === 'profile' ? '<nav aria-label="Papi koleksiyonları"><button data-group="gold">Altın</button><button data-group="level">Seviye</button><button data-group="free">Başlangıç</button></nav>' : ''}<div class="dm-papi-grid"></div><footer><p role="status"></p><button type="button" data-save></button></footer>`;
    const grid = panel.querySelector('.dm-papi-grid');
    const preview = panel.querySelector('.dm-papi-preview');
    const save = panel.querySelector('[data-save]');
    const status = panel.querySelector('[role=status]');
    const text = item => item.group === 'gold' ? (owned(item) ? 'Senin' : money(item.price)) : item.group === 'level' && level() < item.level ? 'Seviye ' + item.level : '';
    function drawGrid() {
      grid.innerHTML = catalog.filter(item => item.group === group).map(item =>
        `<button type="button" data-avatar="${item.id}" aria-pressed="${selected === item.id}">${markup(item.id, 76, !first)}<b>${item.name}</b>${text(item) ? '<small>' + text(item) + '</small>' : ''}</button>`).join('');
      panel.querySelectorAll('[data-group]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.group === group)));
    }
    function drawSelection() {
      const item = byId.get(selected) || byId.get('free-1');
      const showCharacter = selected === 'character';
      panel.querySelector('[data-character]')?.setAttribute('aria-pressed', String(showCharacter));
      panel.querySelectorAll('[data-gender]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.gender === gender)));
      preview.innerHTML = showCharacter ? (gender ? window.avatarSVG?.({...window.KA_VARSAYILAN?.[gender],...(!first || gender === state()?.karakter?.cins ? state()?.karakter?.s : {})},'c',116,gender) || '' : '<small>Önce karakterini seç.</small>') : markup(item.id, first ? 176 : 116) + (first ? '' : `<b>${item.name}</b><small>Bakiyen · ${money(Number(state()?.altin || 0))}</small>`);
      grid.querySelectorAll('[data-avatar]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.avatar === selected)));
      const buy = !showCharacter && item.group === 'gold' && !owned(item);
      save.disabled = busy || (first || showCharacter) && !gender || item.group === 'level' && level() < item.level || buy && Number(state()?.altin || 0) < item.price;
      save.textContent = busy ? 'Kaydediliyor…' : first ? 'Seç ve başla' : buy ? money(item.price) + ' ile al' : 'Profilimde kullan';
    }
    drawGrid();
    if (!first && mode === 'shop') selected = 'gold-1';
    drawSelection();
    panel.addEventListener('cancel', event => { if (first || busy) event.preventDefault(); });
    panel.addEventListener('close', () => { if (dialog === panel) dialog = null; panel.remove(); });
    panel.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || busy) return;
      if (button.hasAttribute('data-close')) { panel.close(); return; }
      if (button.dataset.group) { group = button.dataset.group; drawGrid(); grid.scrollTop = 0; return; }
      if (button.dataset.gender) { gender = button.dataset.gender; drawSelection(); return; }
      if (button.hasAttribute('data-character')) { selected = 'character'; status.textContent = ''; drawSelection(); return; }
      if (button.dataset.avatar) { selected = button.dataset.avatar; status.textContent = ''; drawSelection(); return; }
      if (button !== save || save.disabled) return;
      const item = byId.get(selected);
      const action = first ? 'start_' + gender : item?.group === 'gold' && !owned(item) ? 'buy' : 'select';
      busy = true;
      drawSelection();
      try {
        await window.dmMemberSaveReady?.(owner);
        if (owner !== account()) { panel.close(); return; }
        const request = () => fetch(apiURL, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({
          islem:'papiAvatar', ogrenci:owner, t:localStorage.getItem('ing_token') || '', action, avatar:selected
        })});
        let response = await request();
        let data = await response.json();
        // A first account can legitimately have no wallet row yet.
        if (first && response.status === 409 && data.mesaj === 'Önce hesabının yüklenmesini bekle.' && window.yoHemenKaydet) {
          await window.yoHemenKaydet(true);
          if (owner !== account()) { panel.close(); return; }
          response = await request();
          data = await response.json();
        }
        if (owner !== account()) { panel.close(); return; }
        if (!response.ok || !data.ok || !data.yo?.karakter || action === 'select' && data.yo.karakter.papi !== selected || first && (!data.yo.karakter.papi || !data.yo.karakter.cins)) throw Error(data.mesaj || 'Papi işlemi tamamlanamadı.');
        if(action==='select')await window.dmResetLegend?.();
        if(owner!==account())return;
        state().karakter = data.yo.karakter;
        if (data.yo.karakter.papi === 'character') state().profilKrk = '';
        window.dmApplyRewardState?.(data.yo, owner);
        window.yoAvatarUygula?.();
        document.dispatchEvent(new CustomEvent('dm:papi-avatar-changed'));
        window.dmStoreFront?.refresh?.();
        if (action === 'buy') {
          status.textContent = 'Papi koleksiyonuna eklendi.';
          drawGrid();
        } else {
          panel.close();
          const centre = document.querySelector('#rtProfileBackdrop .pa-avatar');
          if (centre) centre.innerHTML = window.karakterSvg?.(owner,160) || markup(current(),160);
          if (document.querySelector('#tab-meduakis.active.fr-ranking-view')) window.dmLeagueUI?.refresh?.();
          if (first && needsIntro) document.dispatchEvent(new CustomEvent('dm:first-character-chosen'));
        }
      } catch (error) {
        status.textContent = error.message || 'Bağlantını kontrol edip tekrar dene.';
      } finally {
        busy = false;
        if (panel.open && owner === account()) drawSelection();
      }
    });
    panel.dataset.owner = owner;
    document.body.append(panel);
    panel.showModal();
  }

  const blocked = () => document.querySelector('#dmRouteChoice,#dmEmailVerification,#dmEmailGuide,#dmStartPlacement,.duy3-overlay,.game-modal-overlay,#dmPlacementExam');
  function start() {
    const owner = account();
    if (dialog?.open || current() && state()?.karakter?.cins || !state() || !owner || window.dmGuestMode || window.dmTeacherPortalMode || owner.toLowerCase() === 'teacher') return;
    if (typeof siniftaOynananOgrenci !== 'undefined' && siniftaOynananOgrenci) return;
    if (document.getElementById('panel-alani')?.style.display !== 'block' || blocked() || preparingOwner === owner || Date.now() < nextPreparation) return;
    preparingOwner = owner;
    Promise.resolve(window.dmMemberSaveReady?.(owner)).then(() => {
      if (owner === account() && (!current() || !state()?.karakter?.cins) && !blocked()) open('start');
    }).catch(() => { nextPreparation = Date.now() + 15000; }).finally(() => {
      if (preparingOwner === owner) preparingOwner = '';
    });
  }
  document.addEventListener('dm:login', () => {
    nextPreparation = 0;
    if (dialog?.open && dialog.dataset.owner !== account()) dialog.close();
  });
  document.addEventListener('dm:logout', () => { if (dialog?.open) dialog.close(); });
  window.dmPapiProfile = {open, start, markup, current};
})();
