(() => {
  'use strict';

  // TFF 2026–27 Süper Lig roster. Colors are for the in-game kits and flags.
  const teams = [
    ['turkiye', 'Türkiye A Millî Takımı', 'TR', '#d71920', '#ffffff'],
    ['alanyaspor', 'Alanyaspor', 'ALA', '#f58625', '#176345'],
    ['amedspor', 'Amedspor', 'AME', '#117747', '#c92032'],
    ['besiktas', 'Beşiktaş', 'BJK', '#171a20', '#ffffff'],
    ['basaksehir', 'Başakşehir FK', 'BŞK', '#f07322', '#152f53'],
    ['corum', 'Çorum FK', 'ÇOR', '#be142b', '#18191e'],
    ['erzurumspor', 'Erzurumspor FK', 'ERZ', '#2472bf', '#ffffff'],
    ['eyupspor', 'Eyüpspor', 'EYP', '#572783', '#ffd846'],
    ['fenerbahce', 'Fenerbahçe', 'FB', '#142e65', '#ffdb34'],
    ['galatasaray', 'Galatasaray', 'GS', '#ad182f', '#ffad24'],
    ['gaziantep', 'Gaziantep FK', 'GFK', '#191a1e', '#e12b39'],
    ['genclerbirligi', 'Gençlerbirliği', 'GB', '#df252a', '#222128'],
    ['goztepe', 'Göztepe', 'GÖZ', '#edca29', '#b81f30'],
    ['kasimpasa', 'Kasımpaşa', 'KAS', '#192d5b', '#ffffff'],
    ['kocaelispor', 'Kocaelispor', 'KOC', '#137741', '#1c2021'],
    ['konyaspor', 'Konyaspor', 'KON', '#168340', '#ffffff'],
    ['rizespor', 'Çaykur Rizespor', 'RİZ', '#167a49', '#257bce'],
    ['samsunspor', 'Samsunspor', 'SAM', '#d41f35', '#ffffff'],
    ['trabzonspor', 'Trabzonspor', 'TS', '#781c41', '#65c9e9']
  ].map(([id, name, short, primary, accent]) => ({id, name, short, primary, accent}));
  const byId = new Map(teams.map(team => [team.id, team]));
  const baseSprite = new URL('word-goal-3d/assets/papi-4.webp', document.currentScript?.src || document.baseURI).href;
  const sprites = new Map();

  function preferenceKey(account, player) {
    return 'dm.wordGoal.team:' + encodeURIComponent(account.toLocaleLowerCase('tr')) + ':' + player;
  }

  function savedTeam(account, player = 0) {
    if (!account) return null;
    try { return byId.get(localStorage.getItem(preferenceKey(account, player))) || null; }
    catch { return null; }
  }

  function rememberTeam(account, team, player = 0) {
    if (!account || !byId.has(team?.id)) return;
    try { localStorage.setItem(preferenceKey(account, player), team.id); }
    catch {}
  }

  function flag(team) {
    const design = team.id === 'turkiye'
      ? '<path fill="white" fill-rule="evenodd" d="M18 8a12 12 0 1 0 0 24 12 12 0 1 0 0-24m4 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20"/><path fill="white" d="m37 12 2 5.6h6l-4.8 3.5 1.8 5.7-5-3.5-5 3.5 1.8-5.7-4.8-3.5h6z"/>'
      : `<path fill="${team.accent}" d="M32 0h28v40H12z"/><rect x="15" y="9" width="30" height="22" rx="6" fill="#101924"/><text x="30" y="25" text-anchor="middle" fill="white" font-family="sans-serif" font-size="14" font-weight="bold">${team.short}</text>`;
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40" viewBox="0 0 60 40"><path fill="${team.primary}" d="M0 0h60v40H0z"/>${design}</svg>`);
  }

  function flagImage(team, className = '') {
    const image = document.createElement('img');
    image.className = className;
    image.src = flag(team);
    image.alt = '';
    image.draggable = false;
    return image;
  }

  function picker(host, label, initial, onChange) {
    const caption = document.createElement('span');
    caption.className = 'wg-team-label';
    caption.textContent = label;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const options = document.createElement('div');
    options.className = 'wg-team-options';
    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', label);
    const buttons = teams.map(team => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.team = team.id;
      button.append(flagImage(team), document.createTextNode(team.name));
      button.onclick = () => {
        selected = team;
        render();
        details.open = false;
        summary.focus();
        onChange(team);
      };
      return button;
    });
    let selected = initial;
    function render() {
      summary.setAttribute('aria-label', selected ? label + ': ' + selected.name : label);
      if (selected) summary.replaceChildren(flagImage(selected), document.createTextNode(selected.name));
      else summary.textContent = 'Takım seç';
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.team === selected?.id)));
    }
    render();
    options.append(...buttons);
    details.append(summary, options);
    host.classList.add('wg-team-picker');
    host.replaceChildren(caption, details);
    return {
      select(team) { selected = team; render(); },
      lock(locked) {
        if (locked) details.open = false;
        details.inert = locked;
      }
    };
  }

  function tintSprite(image, team) {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', {willReadFrequently: true});
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const rgb = color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));
    const primary = rgb(team.primary), accent = rgb(team.accent);
    // These sprites use warm red for the torso, blue for the wings and beige for the hat.
    for (let y = 112; y < 173; y++) {
      for (let x = 91; x < 174; x++) {
        const i = 4 * (y * canvas.width + x);
        const [r, g, b, alpha] = pixels.data.subarray(i, i + 4);
        if (!alpha || r - g < 42 || g - b < 8 || r - b < 58) continue;
        const color = y - (x - 128) * .12 >= 134 && y - (x - 128) * .12 < 147 ? accent : primary;
        const shade = Math.min(1.12, .43 + r / 350);
        for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] = color[channel] * shade + 10;
      }
    }
    context.putImageData(pixels, 0, 0);
    return canvas;
  }

  function decoratePitch(pitch, team) {
    if (!team) return;
    const stands = document.createElement('div');
    stands.className = 'wg-team-stands';
    stands.setAttribute('aria-hidden', 'true');
    stands.style.setProperty('--team-primary', team.primary);
    stands.style.setProperty('--team-accent', team.accent);
    for (let i = 0; i < 5; i++) stands.append(flagImage(team));
    const papi = document.createElement('img');
    papi.className = 'wg-team-papi';
    papi.alt = 'Papi · ' + team.name;
    papi.draggable = false;
    papi.src = baseSprite;
    if (!sprites.has(team.id)) {
      sprites.set(team.id, new Promise(resolve => {
        const image = new Image();
        image.onload = () => resolve(tintSprite(image, team).toDataURL());
        image.onerror = () => resolve(baseSprite);
        image.src = baseSprite;
      }));
    }
    sprites.get(team.id).then(src => { papi.src = src; });
    pitch.prepend(stands);
    pitch.append(papi);
  }

  window.dmWordGoalTeams = {byId, savedTeam, rememberTeam, flag, picker, tintSprite, decoratePitch};
})();
