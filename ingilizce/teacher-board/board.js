import {playAnswerCue as sound} from './answer-cue.js?v=823';
import {answersForBook,mediaForBook,boardEditions} from './board-data.js?v=20261218-p4';
const grades = ['2', '3', '4', '5', '5c', '6', '6c', '7', '7c', '8', '8c', '9', '10', '11', '12'];
const gradeTitle = key => ({'4m':'4. Sınıf · MEB','7m':'7. Sınıf · MEB','8m':'8. Sınıf · MEB','11y':'11. Sınıf · Yıldırım','11':'11. Sınıf · Spice Up','12':'12. Sınıf · Notifier'})[key] || key.replace(/c$/, '') + '. Sınıf' + (key.endsWith('c') ? ' ÇYD' : '');
function gradeButton(key) {
  const enabled = ['2','3','4','5','5c','6','6c','7','7c','8','8c','9','10','11','12'].includes(key);
  const target = boardEditions[key] ? `data-book-picker="${key}" aria-haspopup="dialog" aria-expanded="false"` : `data-grade="${key}"`;
  return `<button type="button" ${target} class="${key.endsWith('c') ? 'tb-cyd' : ''}" aria-label="${gradeTitle(key)}" ${enabled ? '' : 'disabled'}>
    <span><strong>${parseInt(key, 10)}.</strong> Sınıf${key.endsWith('c') ? ' ÇYD' : ''}</span>${icon(enabled ? 'arrow' : 'lock')}</button>`;
}
const themeArt = ['60 269 506 216', '586 269 499 216', '1106 269 505 216',
  '60 594 506 222', '586 594 499 216', '1106 594 505 222'];
const art = (asset, bounds, css = '') => {
  const [x, y, width, height] = bounds.split(' ');
  const ratio = css === 'tb-grade-papi' ? 'xMaxYMax meet' : 'xMidYMid slice';
  return `<svg class="tb-art ${css}" viewBox="${bounds}" preserveAspectRatio="${ratio}" aria-hidden="true" focusable="false">
    <svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${bounds}" overflow="hidden">
      <image href="${new URL(`./art/${asset}-reference.webp`, import.meta.url).href}" width="1672" height="941"/>
    </svg></svg>`;
};
const tools = [
  ['focus', 'target', 'Etkinlik'], ['hand', 'hand', 'Kaydır'],
  ['pen', 'pen', 'Kalem'], ['marker', 'marker', 'Vurgu'], ['erase', 'erase', 'Silgi'],
];
const glyphs = {
  target: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/><circle cx="12" cy="12" r="3"/>',
  hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6a6 6 0 0 1-6 6h-1c-2 0-4-1-5-3l-4-5a1.5 1.5 0 0 1 2-2l2 2Z"/>',
  pen: '<path d="m4 20 4-1 11-11-3-3L5 16l-1 4Zm10-13 3 3m-1-5 2-2 3 3-2 2"/>',
  marker: '<path d="m4 15 10-10 5 5L9 20l-5 1 1-5m7-9 5 5M3 22h10"/>',
  erase: '<path d="m8 19-4-4a2 2 0 0 1 0-3l8-8a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-7 7H8Zm-2-9 9 9m-2 0h8"/>',
  undo: '<path d="m8 5-5 5 5 5m-5-5h11a5 5 0 0 1 0 10h-2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  book: '<path d="M12 5C9 2 5 2 2 4v15c4-2 7-2 10 1 3-3 6-3 10-1V4c-3-2-7-2-10 1Zm0 0v15"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  full: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
function readPositions(positionKey) {
  try { return JSON.parse(localStorage.getItem(positionKey) || '{}') || {}; }
  catch { return {}; }
}
const zoomLevels = [.75, 1, 1.25, 1.5, 2, 2.5, 3];
const escapeText = value => String(value).replace(/[&<>"']/g,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export async function openBoard({ request, isCurrent, openLesson, editionPage, onClose, initialSelection }) {
  document.querySelector('.teacher-board')?.close();
  await new Promise((resolve, reject) => {
    const css = new URL('./board.css?v=827', import.meta.url).href;
    if (document.querySelector(`link[rel="stylesheet"][href="${css}"]`)?.sheet) return resolve();
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = css;
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(Error('Sunum tasarımı yüklenemedi.')); };
    document.head.append(link);
  });
  if (!isCurrent()) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'teacher-board';
  const markBoard = () => document.documentElement.classList.toggle('dm-board-presenting',!!document.querySelector('dialog.teacher-board[open]'));
  const visibility = new MutationObserver(markBoard);
  visibility.observe(dialog,{attributes:true,attributeFilter:['open']});
  dialog.setAttribute('aria-label', 'Akıllı Tahta Sunumları');
  const previousFocus = document.activeElement;
  const shell = document.createElement('div');
  shell.className = 'tb-shell';
  const surface = document.createElement('div');
  surface.className = 'tb-board-surface';
  surface.append(shell);
  dialog.append(surface);
  document.body.append(dialog);
  let book, theme, pageIndex = 0, area, tool = 'focus', color = '#e83942', thickness = 4;
  let pageLoad = 0, currentStroke, erasing = false, showingPages = false;
  let zoomIndex = 1;
  let positions, positionKey, bookKey;
  const catalogs = new Map();
  const mediaCache = new Map();
  const volume = () => ({'5a':'1. Kitap','5b':'2. Kitap'})[bookKey] || '';
  let bookMedia, media;
  const extraBooks=key=>media?.extraBooks(key)||'';
  const bookTitle = () => volume() ? '5. Sınıf ÇYD · ' + volume() : gradeTitle(bookKey);
  const sectionName = () => ['4', '7', '8','4m','7m','8m'].includes(bookKey) ? 'Ünite' : 'Tema';
  const supplementTitle = () => bookKey === '4' ? 'Alıştırma ve kartlar' : ['7', '8'].includes(bookKey) ? 'Alıştırmalar' : 'Kesme sayfaları';
  const cardArt = (item, css) => item.cover
    ? `<img alt="" class="tb-art ${css}" src="data:image/webp;base64,${item.cover}">`
    : art('theme', themeArt[Math.max(0, item.id - 1) % themeArt.length], css);
  const annotations = new Map();
  const pageUrls = new Map();
  const teacherAnswers = new Map();
  const activityStates = new Map();
  const getPage = () => theme.pages[pageIndex];
  const strokes = () => {
    const number = bookKey + "/" + getPage().number;
    if (!annotations.has(number)) annotations.set(number, []);
    return annotations.get(number);
  };

  // Keep the same paper, canvas and answer state while the native tabs are active.
  let away = false, cleanupTool, savedScroll, wasFull, folded = false;
  let remaining = 300, until = 0, tick;
  function paintClock() {
    const clock = shell.querySelector('[data-clock]');
    clearTimeout(tick);
    if (!clock || !dialog.open || away) return;
    if (until) {
      remaining = Math.max(0,Math.ceil((until-Date.now())/1000));
      if (!remaining) until = 0;
    }
    const value = [Math.floor(remaining/60),remaining%60].map(v=>String(v).padStart(2,'0')).join(':');
    if (clock.textContent !== value) clock.textContent = value;
    const toggle = shell.querySelector('[data-action="timer"]');
    const label = until ? 'Duraklat' : 'Başlat';
    if (toggle.textContent !== label) toggle.textContent = label;
    if (until) tick=setTimeout(paintClock,Math.max(50,until-Date.now()-(remaining-1)*1000+5));
  }
  function lessonTools() {
    return `<aside class="tb-lesson${folded?' tb-folded':''}" aria-label="Ders araçları">
      <div><strong>Ders araçları</strong><button type="button" data-action="fold" aria-label="Araç menüsünü değiştir">${icon(folded?'left':'right')}</button></div>
      ${Number(theme.id)>0 && Number(theme.id)<100 ? [['games','🎮','Sınıfta Oyna','Sınıf oyunları'],['study','📚','Ders Çalış','Konu anlatımı'],['print','🖨️','PDF Çıktı','20 karma soru']].map(([key,art,text,sub])=>
      `<button type="button" data-lesson="${key}" aria-label="${text}" title="${text}"><i aria-hidden="true">${art}</i><span>${text}<small>${parseInt(bookKey,10)>=11?({games:'Harfleri sırala',study:'Kelime kartları',print:'Kelime alıştırması'})[key]:sub}</small></span></button>`).join('') : ''}
      <section><b data-clock></b><button type="button" data-action="timer"></button><button type="button" data-action="timer-reset" aria-label="Süreyi sıfırla">${icon('undo')}</button></section>
    </aside>`;
  }
  function resume() {
    if (!away || !isCurrent() || !dialog.isConnected) return;
    away = false;
    cleanupTool?.();
    cleanupTool = null;
    dialog.showModal();
    paintClock();
    layoutPage();
    const stage = shell.querySelector('.tb-stage');
    stage.scrollTo(...savedScroll);
    if (wasFull && !document.fullscreenElement) fullscreen();
    if (!shell.querySelector('img')?.naturalWidth || bookKey === '2' && !shell.querySelector('.g2-actions')) void showPage();
  }
  dialog.resumeLesson = resume;
  async function visit(route) {
    if (away || !openLesson || !shell.querySelector('.tb-lesson')) return;
    if(parseInt(bookKey,10)>=11)return media.seniorLesson(shell,bookKey,theme,route);
    const stage = shell.querySelector('.tb-stage');
    savedScroll = [stage.scrollLeft,stage.scrollTop];
    wasFull = document.fullscreenElement === surface;
    away = true;
    clearTimeout(tick);
    if (wasFull) await document.exitFullscreen().catch(()=>{});
    if (!isCurrent() || !dialog.open) return;
    dialog.close();
    try {
      cleanupTool = openLesson(route,{grade:parseInt(bookKey,10),unit:Number(theme.id)>0 && Number(theme.id)<100 ? Number(theme.id) : 1,page:getPage().number,resume,isCurrent});
    } catch (err) {
      resume();
      const note = shell.querySelector('.g2-note');
      if (note) note.textContent = err.message;
    }
  }
  function header(title, back) {
    return `<header class="tb-header">${back ? `<button type="button" data-action="back" aria-label="Geri">${icon('left')}<span>Geri</span></button>` : ''}
      <h1>${escapeText(title)}</h1>
      ${theme && !showingPages ? `<button type="button" data-action="fullscreen" aria-label="Tam ekranı değiştir">${icon('full')}</button>` : ''}
      <button type="button" data-action="close" aria-label="Sunumları kapat">${icon('close')}</button></header>`;
  }

  function libraryHeader(returnToPage = false) {
    return `<header class="tb-library-header">
      <div class="tb-brand">${icon('book')}<strong>Diji<b>Medu</b></strong></div>
      <span class="tb-library-name">Akıllı Tahta Sunumları</span>
      ${returnToPage ? `<button type="button" class="tb-library-return" data-action="back">${icon('left')}<span>Sunuma dön</span></button>` : ''}
      <button type="button" data-action="close" aria-label="Sunumları kapat">${icon('close')}</button>
    </header>`;
  }

  function breadcrumb(title) {
    const label = volume() || bookTitle();
    return `<nav class="tb-crumb" aria-label="Konum">
      <button type="button" data-action="grades">Sınıflar</button>${icon('right')}
      ${volume() ? `<button type="button" data-book-picker="5c" aria-haspopup="dialog">5. Sınıf ÇYD</button>${icon('right')}` : ''}
      ${title ? `<button type="button" data-action="themes">${label}</button>${icon('right')}<span aria-current="page">${escapeText(title)}</span>`
        : `<span aria-current="page">${label}</span>`}
    </nav>`;
  }

  function rememberPage() {
    positions[theme.id] = getPage().number;
    positions.lastTheme = theme.id;
    try { localStorage.setItem(positionKey, JSON.stringify(positions)); } catch {}
  }

  function publish(extra={}){
    if(dialog.open && !dialog.following)document.dispatchEvent(new CustomEvent('dm:board-view',{detail:{screen:'presentations',...extra}}));
  }
  function showPagePicker(fromPresentation = false) {
    publish({book:bookKey,unit:Number(theme.id)});
    showingPages = true;
    pageLoad++;
    currentStroke = null;
    const saved = positions[theme.id];
    const savedIndex = theme.pages.findIndex(page => page.number === saved);
    const pageButton = (page, index) => `<button type="button" data-jump="${index}" ${page.number === saved ? 'class="tb-saved-page"' : ''} aria-label="${page.supplement ? 'Ek sayfa' : 'Sayfa'} ${page.number}">${page.number}</button>`;
    dialog.classList.remove('tb-presenting');
    shell.innerHTML = libraryHeader(fromPresentation) + `<main class="tb-library tb-page-library">
      ${breadcrumb(theme.title)}
      <div class="tb-page-layout">
        <section class="tb-page-panel">
          <div class="tb-page-title">${art('page', '66 200 275 216', 'tb-page-papi')}
            <div><h1>Sayfa seç</h1><p>${escapeText(theme.title)}</p>${Number(theme.id)>0&&Number(theme.id)<100&& !['5a','5b'].includes(bookKey) ? `<a href="https://dijimedu.com/blog/akilli-tahta-sunumlari/ac/?book=${encodeURIComponent(bookKey)}&amp;unit=${encodeURIComponent(theme.id)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:5px;color:#b52c43;font-weight:750;font-size:clamp(12px,1.3vw,17px);text-decoration:underline">Kelime PDF’si ve ders rehberi ↗</a>`:''}</div>
          </div>
          <div class="tb-number-grid">${theme.pages.map((page, index) => page.supplement ? '' : pageButton(page, index)).join('')}</div>
          ${theme.pages.some(page => page.supplement) ? `<div class="tb-supplements"><h2>${supplementTitle()}</h2><div class="tb-number-grid">${theme.pages.map((page, index) => page.supplement ? pageButton(page, index) : '').join('')}</div></div>` : ''}
        </section>
        <aside class="tb-page-resume">
          ${bookKey === '2' && theme.id === 1 ? art('page', '1205 233 425 242', 'tb-resume-art') : cardArt(theme, 'tb-resume-art tb-resume-theme')}
          ${savedIndex >= 0 ? `<h2>Kaldığın yer</h2><p>Sayfa ${saved}</p>
            <button type="button" data-jump="${savedIndex}" aria-label="Kaldığın yerden devam et · Sayfa ${saved}">Devam et ${icon('arrow')}</button>`
          : `<h2>İlk sayfa</h2><p>Sayfa ${theme.pages[0].number}</p>
            <button type="button" data-jump="0" aria-label="İlk sayfadan başla">Başla ${icon('arrow')}</button>`}
        </aside>
      </div></main>`;
    dialog.dataset.fromPresentation = String(fromPresentation);
  }

  function nextSection() {
    if (!area) return;
    for (let t = book.themes.indexOf(theme); t < book.themes.length; t++) {
      const unit = book.themes[t];
      for (let p = unit === theme ? pageIndex : 0; p < unit.pages.length; p++) {
        const page = unit.pages[p];
        if (page.supplement && !getPage().supplement) continue;
        const i = page === getPage() ? page.areas.indexOf(area) + 1 : 0;
        if (page.areas[i]) return {unit, p, item:page.areas[i]};
      }
    }
  }

  function clearPageAnswers() {
    activityStates.clear();
    for (const state of teacherAnswers.values()) state.revealed?.clear();
  }

  function moveTo(index) {
    clearPageAnswers();
    showWholePage(index);
  }

  function showWholePage(index) {
    pageIndex = index;
    area = null;
    zoomIndex = 1;
    void showPage();
  }

  function showGrades(error = '') {
    publish();
    theme = null;
    showingPages = false;
    area = null;
    pageLoad++;
    if (document.fullscreenElement === surface) document.exitFullscreen().catch(() => {});
    dialog.classList.remove('tb-presenting');
    shell.innerHTML = libraryHeader() + `<main class="tb-library tb-grade-library" tabindex="-1" autofocus>
      <section class="tb-grade-banner">
        ${art('class', '1154 34 406 348', 'tb-grade-papi')}
        <div><h1>Sınıfını seç</h1><p>İngilizce ders kitapları</p></div>
      </section>
      <div class="tb-grade-grid">${grades.map(gradeButton).join('')}</div>
      <p class="tb-library-status" role="status">${escapeText(error)}</p></main>`;
  }

  function showBookPicker(grade, trigger) {
    const picker = document.createElement('dialog');
    picker.className = 'tb-edition-picker';
    picker.setAttribute('aria-label', gradeTitle(grade) + ' kitap seçimi');
    picker.innerHTML = `<header><h2>${gradeTitle(grade)} · Kitap seç</h2><button type="button" data-dismiss aria-label="Kapat">×</button></header>
      <div class="tb-edition-options">${boardEditions[grade].map(([key, label, subtitle]) =>
        `<button type="button" data-edition="${key}"><strong>${label}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}</button>`
      ).join('')}</div>`;
    picker.onclick = event => {
      event.stopPropagation();
      const option = event.target.closest('button');
      if (!option) return;
      picker.close();
      if (option.dataset.edition) void selectBook(option.dataset.edition);
    };
    const listeners = new AbortController();
    function positionPicker() {
      const anchor = trigger.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = document.documentElement.clientHeight;
      const margin = 10;
      const gap = 7;
      const panelWidth = Math.min(width - 2 * margin, Math.max(224, anchor.width));
      const left = Math.max(margin, Math.min(anchor.left + (anchor.width - panelWidth) / 2, width - panelWidth - margin));
      const above = anchor.top - gap - margin;
      const below = height - anchor.bottom - gap - margin;
      Object.assign(picker.style, {left: left + 'px', width: panelWidth + 'px'});
      const openAbove = above >= picker.scrollHeight || above >= below;
      picker.style.maxHeight = Math.max(0, openAbove ? above : below) + 'px';
      picker.style.top = (openAbove ? Math.max(margin, anchor.top - gap - picker.offsetHeight) : anchor.bottom + gap) + 'px';
    }
    trigger.setAttribute('aria-expanded','true');
    picker.addEventListener('close', () => {
      listeners.abort();
      picker.remove();
      trigger.setAttribute('aria-expanded','false');
      if (trigger.isConnected) trigger.focus({preventScroll:true});
    }, {once:true});
    picker.addEventListener('click', event => {
      if (event.target !== picker) return;
      const bounds = picker.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) picker.close();
    });
    surface.append(picker);
    picker.showModal();
    positionPicker();
    window.addEventListener('resize', positionPicker, {signal:listeners.signal});
  }

  function showThemes() {
    publish({book:bookKey});
    theme = null;
    showingPages = false;
    area = null;
    currentStroke = null;
    erasing = false;
    pageLoad++;
    if (document.fullscreenElement === surface) document.exitFullscreen().catch(() => {});
    dialog.classList.remove('tb-presenting');
    const last = book.themes.find(item => item.id === positions.lastTheme);
    const savedPage = last?.pages.find(item => item.number === positions[last.id]);
    shell.innerHTML = libraryHeader() + `<main class="tb-library tb-theme-library">
      ${breadcrumb()}
      <div class="tb-theme-title"><div><h1>${sectionName()} seç</h1><p>${bookTitle()} İngilizce</p></div>
        ${savedPage ? `<button type="button" class="tb-theme-resume" data-action="resume">Kaldığın yerden devam et ${icon('arrow')}</button>` : ''}
      </div>
      ${extraBooks(bookKey)}<div class="tb-theme-grid">${book.themes.map((item, index) =>
        `<button type="button" data-theme="${index}">
          ${cardArt(item, 'tb-theme-art')}
          <span class="tb-theme-info"><span><small>${item.label ? escapeText(item.label) : sectionName() + ' ' + item.id}</small><strong>${escapeText(item.title)}</strong></span><span class="tb-theme-arrow">${icon('arrow')}</span></span>
        </button>`).join('')}</div>
      </main>`;
  }

  // Cache only in this authenticated dialog. Share requests during rapid zoom and navigation.
  const pendingPages = new Map();
  let disposed=false;
  function releasePage(key) {
    const old=pageUrls.get(key);
    if(old?.owned)URL.revokeObjectURL(old.url);
    pageUrls.delete(key);
  }
  async function pageSource(page) {
    const key=bookKey+'/'+page.number;
    const cached=pageUrls.get(key);
    if(cached && cached.expires>Date.now()){
      pageUrls.delete(key); pageUrls.set(key,cached);
      return cached.url;
    }
    if(pendingPages.has(key))return pendingPages.get(key);
    const source=bookMedia?.edition ? editionPage(bookMedia.assetBook||bookKey,page.number)
      : bookMedia?.pdf ? media.renderBookPage(bookMedia.pdf,page)
      : request('teacherBoardPage',{book:bookKey,page:page.number}).then(data=>data.url);
    const pending=Promise.resolve(source).then(data=>{
      if(disposed||!isCurrent())throw Error('Oturum sona erdi.');
      const owned=data instanceof Blob;
      const url=owned?URL.createObjectURL(data):data;
      releasePage(key);
      while(pageUrls.size>=6)releasePage(pageUrls.keys().next().value);
      pageUrls.set(key,{url,owned,expires:Date.now()+(owned?300000:60000)});
      return url;
    }).finally(()=>pendingPages.delete(key));
    pendingPages.set(key,pending);
    return pending;
  }
  function drawStroke(ctx,stroke) {
    ctx.globalAlpha=stroke.marker ? .28 : 1;
    ctx.strokeStyle=ctx.fillStyle=stroke.color;
    ctx.lineWidth=stroke.thickness*(stroke.marker?3:1);
    ctx.lineCap=ctx.lineJoin='round';
    const points=stroke.points;
    ctx.beginPath();
    ctx.moveTo(points[0][0],points[0][1]);
    if(points.length===1){
      ctx.arc(points[0][0],points[0][1],ctx.lineWidth/2,0,Math.PI*2);
      ctx.fill();
    }else{
      for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  function renderInk() {
    const canvas=shell.querySelector('.tb-original canvas');
    if(!canvas)return;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const stroke of strokes())drawStroke(ctx,stroke);
  }

  function layoutPage() {
    if (!dialog.open || !theme || !dialog.querySelector('.tb-paper')) return;
    const { width, height } = getPage();
    const view = dialog.querySelector('.tb-paper');
    const space = dialog.querySelector('.tb-stage');
    // Keep outer illustrations and QR codes inside the zoomed activity.
    const top = area ? Math.max(0, area.rect[1] - .012) : 0;
    const mappedBottom = area ? area.rect[1] + area.rect[3] : 1;
    const bottom = mappedBottom > .94 ? 1 : Math.min(1, mappedBottom + .016);
    const cropHeight = bottom - top;
    // Only split columns when the book defines side-by-side activities.
    const column = ['6', '9', '10'].includes(bookKey) && area && area.rect[2] < 1;
    const left = column ? Math.max(0, area.rect[0] - .008) : 0;
    const cropWidth = column ? Math.min(1, area.rect[0] + area.rect[2] + .008) - left : 1;
    const actions = space.querySelector('.g2-actions');
    const reserve = actions?.offsetWidth || 0;
    const scale = zoomLevels[zoomIndex] * Math.min((space.clientWidth - 24 - reserve) / (width * cropWidth), (space.clientHeight - 24) / (height * cropHeight));
    if (scale <= 0) return;
    if (actions) {
      actions.style.height = Math.max(1, height * cropHeight * scale) + 'px';
      actions.positionSteps?.();
    }
    Object.assign(view.style, { width: `${width * cropWidth * scale}px`, height: `${height * cropHeight * scale}px` });
    Object.assign(view.firstElementChild.style, {
      width: `${width * scale}px`, height: `${height * scale}px`,
      left: `${-left * width * scale}px`, top: `${-top * height * scale}px`,
    });
  }

  function changeZoom(next) {
    const stage = dialog.querySelector('.tb-stage');
    const paper = dialog.querySelector('.tb-paper');
    if (!stage || !paper) return;
    const box = stage.getBoundingClientRect();
    const before = paper.getBoundingClientRect();
    const anchorX = (box.x + box.width / 2 - before.x) / before.width;
    const anchorY = (box.y + box.height / 2 - before.y) / before.height;
    zoomIndex = Math.max(0, Math.min(zoomLevels.length - 1, next));
    layoutPage();
    const after = paper.getBoundingClientRect();
    stage.scrollLeft += after.x + after.width * anchorX - (box.x + box.width / 2);
    stage.scrollTop += after.y + after.height * anchorY - (box.y + box.height / 2);
    dialog.querySelector('[data-action="fit"]').textContent = `${Math.round(zoomLevels[zoomIndex] * 100)}%`;
    dialog.querySelector('[data-action="zoom-out"]').disabled = zoomIndex === 0;
    dialog.querySelector('[data-action="zoom-in"]').disabled = zoomIndex === zoomLevels.length - 1;
  }

  function syncTool() {
    dialog.dataset.tool = tool;
    for (const button of dialog.querySelectorAll('[data-tool]')) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    }
  }

  async function showPage() {
    if (!isCurrent()) return dialog.close();
    showingPages = false;
    publish({book:bookKey,unit:Number(theme.id),slide:pageIndex+1,focus:getPage().areas.indexOf(area)+1});
    const loadId = ++pageLoad;
    currentStroke = null;
    erasing = false;
    const page = getPage();
    const title = `${bookTitle()} · ${theme.title}`;
    dialog.classList.add('tb-presenting');
    shell.innerHTML = header(title, true) + `<main class="tb-workspace">
      <aside class="tb-tools" aria-label="Tahta araçları">
        <div class="tb-tool-bank">
          ${tools.map(([id, glyph, label]) => `<button type="button" data-tool="${id}" title="${label}" aria-label="${label}">${icon(glyph)}<span>${label}</span></button>`).join('')}
          <button type="button" data-action="undo" aria-label="Son çizimi geri al">${icon('undo')}<span>Geri al</span></button>
        </div>
        <div class="tb-pen-settings">
          <label title="Kalem rengi"><input type="color" data-color aria-label="Kalem rengi" value="${color}"></label>
          <select data-thickness aria-label="Kalem kalınlığı"><option value="4">İnce</option><option value="8">Orta</option><option value="14">Kalın</option></select>
        </div>
      </aside>
      <section class="tb-stage" aria-label="Kitap sayfası" tabindex="0">
        <div class="tb-paper-space"><div class="tb-paper"><div class="tb-original">
          <img draggable="false" alt="Ders kitabı, sayfa ${page.number}">
          <canvas width="${page.width}" height="${page.height}" aria-label="Çizim alanı"></canvas>
          ${area ? '' : page.areas.map((item, index) => {
            const [x, y, w, h] = item.rect.map(value => value * 100);
            return `<button class="tb-area" type="button" data-area="${index}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${escapeText(item.label)} · büyüt"></button>`;
          }).join('')}
        </div></div></div>
      </section>
      ${openLesson ? lessonTools() : ''}
      <p class="tb-page-status"  role="status">Sayfa yükleniyor…</p>
    </main>
    <footer class="tb-footer">
      <nav class="tb-navigation${area ? ' tb-section-nav' : ''}" aria-label="Sayfa gezinme">
        ${area ? `<button type="button" class="tb-nav-step" data-action="whole">${icon('left')}<span>Sayfaya dön</span></button>
          <button type="button" class="tb-page-pill" data-action="pages">${icon('grid')}<span>Sayfa ${page.number}</span></button>
          <button class="tb-nav-step" type="button" data-action="continued" ${nextSection() ? '' : 'disabled'}><span>Sonraki bölüm</span>${icon('right')}</button>` :
          `<button type="button" class="tb-nav-step" data-action="prev" ${pageIndex ? '' : 'disabled'}>${icon('left')}<span>Önceki</span></button>
          <button type="button" class="tb-page-pill" data-action="pages" aria-label="Sayfa seç">${icon('grid')}<span>Sayfa ${page.number}</span></button>
          <button type="button" class="tb-nav-step" data-action="next" ${pageIndex + 1 < theme.pages.length ? '' : 'disabled'}><span>Sonraki</span>${icon('right')}</button>`}
      </nav>
      <div class="tb-zoom" aria-label="Yakınlaştırma">
        <button type="button" data-action="zoom-out" aria-label="Uzaklaştır" ${zoomIndex === 0 ? 'disabled' : ''}>${icon('minus')}</button>
        <button type="button" data-action="fit" aria-label="Ekrana sığdır" title="Ekrana sığdır">${Math.round(zoomLevels[zoomIndex] * 100)}%</button>
        <button type="button" data-action="zoom-in" aria-label="Yakınlaştır" ${zoomIndex === zoomLevels.length - 1 ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
    </footer>`;
    clearTimeout(tick);
    if (shell.querySelector('.tb-lesson')) {
      paintClock();

    }
    dialog.querySelector('[data-thickness]').value = String(thickness);
    syncTool();
    layoutPage();
    if(strokes().length)renderInk();
    const canvas = shell.querySelector('.tb-original canvas');
    const stage = dialog.querySelector('.tb-stage');
    stage.addEventListener('contextmenu', e => {
      if (e.target.closest('.tb-paper') && !e.target.closest('input, textarea, select, [contenteditable]')) {
        e.preventDefault();
      }
    }, true);
    bindAnswerTap(stage, shell, () => tool==='focus' && loadId===pageLoad && dialog.open && isCurrent());
    let pan;
    stage.onpointerdown = e => {
      if (tool !== 'hand' || e.pointerType === 'touch' || e.button !== 0) return;
      pan = [e.clientX + stage.scrollLeft, e.clientY + stage.scrollTop];
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = e => {
      if (!pan) return;
      stage.scrollLeft = pan[0] - e.clientX;
      stage.scrollTop = pan[1] - e.clientY;
    };
    stage.onlostpointercapture = () => { pan = null; };
    let preview,frame=0,bounds,activePointer=null,inkStroke;
    function paintActive(){
      frame=0;
      if(loadId!==pageLoad||!canvas.isConnected)return;
      if(erasing){renderInk();return;}
      if(!inkStroke)return;
      if(!preview){
        preview=canvas.cloneNode(false);
        preview.style.pointerEvents='none';
        preview.setAttribute('aria-hidden','true');
        canvas.after(preview);
      }
      const ctx=preview.getContext('2d');
      ctx.clearRect(0,0,preview.width,preview.height);
      drawStroke(ctx,inkStroke);
    }
    function collect(e){
      const x=(e.clientX-bounds.left)*canvas.width/bounds.width;
      const y=(e.clientY-bounds.top)*canvas.height/bounds.height;
      if(inkStroke)inkStroke.points.push([x,y]);
      else if(erasing){
        const list=strokes();
        let i=list.length-1;
        for(;i>=0;i--){
          const radius=24+list[i].thickness;
          if(list[i].points.some(([sx,sy])=>(sx-x)**2+(sy-y)**2<radius*radius))break;
        }
        if(i<0)return;
        list.splice(i,1);
      }
      if(!frame)frame=requestAnimationFrame(paintActive);
    }
    canvas.onpointerdown=e=>{
      if(['focus','hand'].includes(tool)||!e.isPrimary||e.button!==0||activePointer!==null)return;
      e.preventDefault();
      bounds=canvas.getBoundingClientRect();
      activePointer=e.pointerId;
      canvas.setPointerCapture(activePointer);
      erasing=tool==='erase';
      if(!erasing){
        currentStroke=inkStroke={color,thickness,marker:tool==='marker',points:[]};
        strokes().push(inkStroke);
      }
      collect(e);
    };
    canvas.onpointermove=e=>{
      if(activePointer!==e.pointerId||loadId!==pageLoad)return;
      const events=e.getCoalescedEvents?.();
      if(events?.length)for(const item of events)collect(item);
      else collect(e);
    };
    canvas.onlostpointercapture=e=>{
      if(e.pointerId!==activePointer)return;
      cancelAnimationFrame(frame);frame=0;activePointer=null;
      if(preview){
        preview.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
      }
      if(loadId!==pageLoad)return;
      if(inkStroke)drawStroke(canvas.getContext('2d'),inkStroke);
      else if(erasing)renderInk();
      currentStroke=inkStroke=null;erasing=false;
    };
    const cacheKey = bookKey + '/' + page.number;
    const status = dialog.querySelector('.tb-page-status');
    const img = shell.querySelector('.tb-original img');
    try {
      const url=await pageSource(page);
      if(loadId!==pageLoad||!dialog.open||!isCurrent())return;
      img.decoding='async';
      if(/^https?:/.test(url) && new URL(url).origin!==location.origin && bookKey!=='2'){
        img.crossOrigin='anonymous';
        img.src=url;
        try { await img.decode(); } catch {
          if(loadId!==pageLoad)return;
          img.removeAttribute('crossorigin');
          img.src=url;
        }
      } else img.src=url;
      await img.decode();
      if (loadId === pageLoad && dialog.open && isCurrent()) {
        status.hidden = true;
        rememberPage();
        if((bookKey==='2'||bookKey==='3') && !page.supplement){
          import('./primary-scripts.js?v=20261218-v2').then(({attachScript})=>{
            if(loadId===pageLoad && dialog.open && shell.contains(img)){
              attachScript(shell,bookKey,page.number);
              layoutPage();
            }
          }).catch(error=>console.warn('Metin yüklenemedi',error));
        }
        // Year 2 has custom boundaries for shared illustrations and QR codes.
        if (bookKey !== '2') {
          media.mountBookMedia(shell, bookMedia, theme, page, area, track=>editionPage(bookMedia.assetBook,track,'audio'));
          if(bookKey==='8c'){
            const footer=shell.querySelector('.tb-footer');
            const addJump=(label,unit,number)=>{
              const destination=unit?.pages.findIndex(p=>p.number===number);
              if(!(destination>=0))return;
              const btn=document.createElement('button');
              btn.className='tb-listen';btn.type='button';btn.textContent=label;
              btn.onclick=()=>{theme=unit;moveTo(destination)};
              footer.insertBefore(btn,footer.querySelector('.tb-zoom'));
            };
            for(const n of bookMedia.pages[page.number]?.scripts||[]){
              addJump('Dinleme metni · '+n,book.themes.find(t=>t.id===112),n);
            }
            if(theme.id===112)for(const [n,record] of Object.entries(bookMedia.pages)){
              if(record.scripts?.includes(page.number))addJump('Etkinlik · '+n,book.themes.find(t=>t.pages.some(p=>p.number===Number(n))),Number(n));
            }
          }
          const answers = await answersForBook(bookKey);
          if (loadId !== pageLoad || !dialog.open || !isCurrent()) return;
          media.mountActivityAnswers(shell, {answers,bookKey, page, area, theme, teacherAnswers, layoutPage, sound,
            source: number => pageSource({number,width:page.width})});
          if (bookKey==='12' && !bookMedia.pages[page.number]?.qr?.length) void media.scanCodes(shell,img,page,theme,area);
        }
        if (bookKey !== '2' || page.supplement || page.number < 11 || page.number > 106) {
          if (area) {
            shell.querySelector('.tb-paper').classList.add('tb-focused-frame');
          } else {
            for (const button of shell.querySelectorAll('.tb-area')) {
              const frame = document.createElement('span');
              frame.className = 'tb-activity-frame';
              frame.setAttribute('aria-hidden', 'true');
              // Mirror the exact hit region, including side-by-side columns.
              frame.style.cssText = button.style.cssText;
              button.after(frame);
            }
          }
        } else {
          await import('./grade2.js?v=20261223-word-search').then(({attachGrade2}) => {
            if (loadId === pageLoad && dialog.open && isCurrent() && shell.contains(img)) {
              attachGrade2({shell, page, area, layoutPage, request, isCurrent, activityStates});
            }
          }).catch(error => console.warn('Etkinlik desteği yüklenemedi', error));
        }
      }
    } catch {
      if (loadId === pageLoad && dialog.open) {
        releasePage(cacheKey);
        status.hidden=false;
        status.innerHTML = '<button type="button" data-action="retry">Sayfa açılamadı · Tekrar dene</button>';
        if (bookMedia?.edition || bookMedia?.pdf) status.insertAdjacentHTML('beforeend',extraBooks(bookKey));
        if (bookMedia?.pdf) {
          const fallback = document.createElement('a');
          fallback.href = bookMedia.pdf + '#page=' + (page.pdfPage || page.number);
          fallback.target = '_blank';
          fallback.rel = 'noopener noreferrer';
          fallback.textContent = 'PDF’yi MEB’de aç ↗';
          status.append(fallback);
        }
      }
    }
  }

  function fullscreen() {
    if (document.fullscreenElement === surface) document.exitFullscreen().catch(() => {});
    else if (!document.fullscreenElement) surface.requestFullscreen?.().catch(() => {});
  }

  async function selectBook(key) {
    const loadId = ++pageLoad;
    let status = dialog.querySelector('[role="status"]');
    if (!status) {
      status = document.createElement('div');
      status.setAttribute('role','status');
      (shell.querySelector('.tb-books') || shell.querySelector('main') || shell).append(status);
    }
    status.textContent = 'Kitap yükleniyor…';
    try {
      if (key !== '2') void answersForBook(key).catch(()=>{});
      const bundled = ['6c','7c','8c','8','11','11y','12','4m','7m','8m'].includes(key);
      const [source, remote] = await Promise.all([
        key === '2' ? undefined : mediaCache.get(key) ?? mediaForBook(key).catch(error => {
          if (bundled && key !== '7c') throw error;
        }),
        catalogs.get(key) ?? (bundled ? null : request('teacherBoardCatalog',{book:key})),
        import('./book-media.js?v=20261223-word-search').then(api=>{media=api;})
      ]);
      if (source) mediaCache.set(key,source);
      const catalog = remote ?? source?.catalog ?? await request('teacherBoardCatalog', { book: key });
      if (loadId !== pageLoad || !dialog.open || !isCurrent()) return;
      if (!catalog.themes?.length || Number(catalog.grade) !== parseInt(key, 10)) throw Error('Kitap yüklenemedi.');
      catalogs.set(key, catalog);
      book = catalog;
      bookMedia = source;
      bookKey = key;
      positionKey = `dm_teacher_board_grade${key}_position_v1`;
      positions = { ...readPositions(positionKey) };
      showThemes();
    } catch (error) {
      if (loadId === pageLoad && dialog.open) {
        status.textContent = error.message;
        status.insertAdjacentHTML('beforeend',extraBooks(key));
      }
    }
  }

  dialog.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (!isCurrent()) return dialog.close();
    if (button.dataset.lesson) return visit(button.dataset.lesson);
    if (button.dataset.action === 'timer') {
      until = until ? 0 : Date.now() + (remaining || 300)*1000;
      paintClock(); return;
    }
    if (button.dataset.action === 'timer-reset') {
      remaining = 300; until = 0; paintClock(); return;
    }
    if (button.dataset.action === 'fold') {
      folded = !folded;
      shell.querySelector('.tb-lesson').classList.toggle('tb-folded',folded);
      button.innerHTML = icon(folded?'left':'right');
      layoutPage(); return;
    }
    if (button.dataset.bookPicker) return showBookPicker(button.dataset.bookPicker, button);
    if (button.dataset.grade) return selectBook(button.dataset.grade);
    if (button.dataset.theme !== undefined) {
      theme = book.themes[Number(button.dataset.theme)];
      tool = 'focus';
      showPagePicker();
      return;
    }
    if (button.dataset.jump !== undefined) {
      moveTo(Number(button.dataset.jump));
      if (!document.fullscreenElement) fullscreen();
      return;
    }
    if (button.dataset.area !== undefined) {
      area = getPage().areas[Number(button.dataset.area)];
      zoomIndex = 1;
      void showPage();
      return;
    }
    if (button.dataset.tool) {
      tool = button.dataset.tool;
      syncTool();
      return;
    }
    switch (button.dataset.action) {
      case 'close': dialog.close(); break;
      case 'grades': showGrades(); break;
      case 'themes': showThemes(); break;
      case 'back':
        if (showingPages && dialog.dataset.fromPresentation === 'true') void showPage();
        else if (theme && showingPages) showThemes();
        else if (theme) showPagePicker(true);
        else showGrades();
        break;
      case 'fullscreen': fullscreen(); break;
      case 'resume': {
        const last = book.themes.find(item => item.id === positions.lastTheme);
        const saved = last?.pages.findIndex(item => item.number === positions[last.id]);
        if (last && saved >= 0) {
          theme = last;
          tool = 'focus';
          moveTo(saved);
          if (!document.fullscreenElement) fullscreen();
        }
        break;
      }
      case 'prev': moveTo(pageIndex - 1); break;
      case 'next': moveTo(pageIndex + 1); break;
      case 'pages': showPagePicker(true); break;
      case 'whole': showWholePage(pageIndex); break;
      case 'zoom-out': changeZoom(zoomIndex - 1); break;
      case 'zoom-in': changeZoom(zoomIndex + 1); break;
      case 'fit': changeZoom(1); break;
      case 'continued': {
        const next = nextSection();
        if (!next) break;
        if (next.unit !== theme || next.p !== pageIndex) clearPageAnswers();
        theme = next.unit;
        pageIndex = next.p;
        area = next.item;
        tool = 'focus';
        zoomIndex = 1;
        void showPage();
        break;
      }
      case 'retry': void showPage(); break;
      case 'undo': strokes().pop(); renderInk(); break;
    }
  });
  dialog.addEventListener('change', event => {
    const input = event.target;
    if (input.matches('[data-color]')) color = input.value;
    if (input.matches('[data-thickness]')) thickness = Number(input.value);
  });
  const resize = new ResizeObserver(layoutPage);
  resize.observe(shell);
  const guard = setInterval(() => {
    if (!isCurrent()) {
      if (dialog.open) dialog.close();
      else destroy();
    }
  }, 1000);
  function destroy() {
    disposed=true;
    for(const key of pageUrls.keys())releasePage(key);
    clearInterval(guard);
    clearTimeout(tick);
    cleanupTool?.();
    resize.disconnect();
    if (document.fullscreenElement === surface) document.exitFullscreen().catch(() => {});
    surface.querySelector('.tb-edition-picker[open]')?.close();
    dialog.remove();
    visibility.disconnect();
    markBoard();
    if (isCurrent()) onClose?.();
    previousFocus?.focus();
  }
  dialog.addEventListener('close', () => {
    if (!away && !dialog.open) destroy();
  });
  showGrades();
  dialog.showModal();
  // Optional blog deep link: select only an allowed book, then its actual catalog theme.
  const permitted=['2','3','4','4m','5','5a','5b','6','6c','7','7c','7m','8','8c','8m','9','10','11','11y','12'];
  dialog.followPanel=async target=>{
    dialog.following=true;
    try{
      if(!target.book)return showGrades();
      if(!permitted.includes(target.book))throw Error('Kitap bulunamadı');
      if(bookKey!==target.book)await selectBook(target.book);
      if(bookKey!==target.book)throw Error('Kitap açılamadı');
      if(!target.unit)return showThemes();
      const selected=book.themes.find(t=>Number(t.id)===Number(target.unit));
      if(!selected?.pages?.length)throw Error('Tema bulunamadı');
      const index=target.slide-1;
      const same=theme===selected && index===pageIndex && dialog.classList.contains('tb-presenting')
        && (getPage().areas.indexOf(area)+1)===(target.focus||0);
      theme=selected;tool='focus';
      if(!target.slide)return showPagePicker();
      if(!theme.pages[index])throw Error('Sayfa bulunamadı');
      if(!same){
        clearPageAnswers();pageIndex=index;area=getPage().areas[target.focus-1]||null;zoomIndex=1;
        await showPage();
      }
      if(target.reveal){
        const step=[...dialog.querySelectorAll('.g2-step,[data-guide-step]')].find(b=>
          !b.disabled&&!b.hidden&&(target.reveal==='example'?b.classList.contains('g2-example'):
          target.reveal==='guide'?b.dataset.guideStep===String(target.guide):b.matches('.g2-step:not(.g2-example)')));
        if(!step)throw Error('Cevap hazır değil');
        step.click();
      }
    }finally{dialog.following=false;}
  };
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('.g2-step,[data-guide-step]');
    if(!b||!theme||dialog.following||!dialog.classList.contains('tb-presenting'))return;
    publish({book:bookKey,unit:Number(theme.id),slide:pageIndex+1,focus:getPage().areas.indexOf(area)+1,
      reveal:b.dataset.guideStep!==undefined?'guide':b.classList.contains('g2-example')?'example':'step',guide:Number(b.dataset.guideStep||0)});
  },true);
  if(initialSelection && permitted.includes(initialSelection.book) && Number.isInteger(initialSelection.unit) && initialSelection.unit>0 && initialSelection.unit<100){
    await selectBook(initialSelection.book);
    if(isCurrent() && dialog.open && bookKey===initialSelection.book){
      const selected=book.themes.find(item=>Number(item.id)===initialSelection.unit);
      if(selected?.pages?.length){theme=selected;tool='focus';showPagePicker();}
    }
  }
}

// The stage is recreated on every page/section change. Reuse the existing
// reveal buttons so taps share their progress, sound, undo and reset state.
export function bindAnswerTap(stage, shell, enabled) {
  let start, last = -Infinity;
  const surface = target => target.matches('.tb-stage, .tb-paper-space, .tb-paper, .tb-original, .tb-original > canvas, .tb-original > img');
  const blocked = () => !enabled() || shell.querySelector(
    '.g2-placing, .g2-editor:not([hidden]), .g2-source, .tb-words, details[open], dialog[open]'
  ) || shell.querySelector('.tb-answer-layer')?.style.pointerEvents === 'auto';
  stage.addEventListener('pointerdown', e => {
    start = e.isPrimary && e.button===0 && surface(e.target) && !blocked()
      ? {id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp} : null;
  }, true);
  function track(e) {
    if(start && (e.pointerId!==start.id || Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)) start=null;
  }
  stage.addEventListener('pointermove',track);
  stage.addEventListener('pointerup',track);
  stage.addEventListener('pointercancel',()=>{start=null});
  stage.addEventListener('scroll',()=>{start=null});
  stage.addEventListener('click',e=>{
    const tap=start;
    start=null;
    if(!tap || e.defaultPrevented || !surface(e.target) || blocked() ||
       e.timeStamp-tap.time>650 || e.timeStamp-last<300) return;
    // Year 2 also has per-activity buttons in the full-page view.
    const step=shell.querySelector('.tb-practice > .g2-step:first-child') ||
      shell.querySelector('.g2-actions:not(.tb-practice):not(.tb-step-list) > .g2-step:not(.g2-example):not(:disabled):not([hidden])');
    if(!step || step.hidden || step.disabled)return;
    last=e.timeStamp;
    step.click();
  });
}
