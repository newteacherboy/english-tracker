const grades = Array.from({ length: 12 }, (_, index) => index + 1);
const colors = ['#ffe8e5', '#e2f3ff', '#ebe5ff', '#e0f6ea', '#fff0cc', '#ffe5f2'];
const tools = [
  ['focus', '↗', 'Etkinliği büyüt'], ['pen', '✎', 'Kalem'],
  ['marker', '▰', 'Fosforlu kalem'], ['erase', '◇', 'Silgi'],
];
const escapeText = value => String(value).replace(/[&<>"']/g,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export async function openBoard({ request, isCurrent }) {
  document.querySelector('.teacher-board')?.close();
  await new Promise((resolve, reject) => {
    const css = new URL('./board.css', import.meta.url).href;
    if (document.querySelector(`link[href="${css}"]`)?.sheet) return resolve();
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
  dialog.setAttribute('aria-label', 'Akıllı Tahta Sunumları');
  const previousFocus = document.activeElement;
  const shell = document.createElement('div');
  shell.className = 'tb-shell';
  dialog.append(shell);
  document.body.append(dialog);
  let book, theme, pageIndex = 0, area, tool = 'focus', color = '#e83942', thickness = 4;
  let pageLoad = 0, currentStroke, erasing = false;
  const annotations = new Map();
  const pageUrls = new Map();
  const getPage = () => theme.pages[pageIndex];
  const strokes = () => {
    const number = getPage().number;
    if (!annotations.has(number)) annotations.set(number, []);
    return annotations.get(number);
  };

  function header(title, back) {
    return `<header class="tb-header">${back ? '<button type="button" data-action="back">‹ Geri</button>' : ''}
      <h1>${escapeText(title)}</h1>
      ${theme && book ? '<button type="button" data-action="fullscreen" aria-label="Tam ekranı değiştir">⛶</button>' : ''}
      <button type="button" data-action="close" aria-label="Sunumları kapat">✕</button></header>`;
  }

  function showGrades(error = '') {
    theme = null;
    dialog.classList.remove('tb-presenting');
    shell.innerHTML = header('Akıllı Tahta Sunumları', false) + `<main class="tb-menu">
      <div><h2>Sınıfını seç</h2><p>İngilizce ders kitabı</p></div>
      <div class="tb-grid">${grades.map(grade => `<button type="button" data-grade="${grade}" style="--card:${colors[(grade-1)%colors.length]}" ${grade === 2 ? '' : 'disabled'}>${grade}. Sınıf</button>`).join('')}</div>
      <p role="status">${escapeText(error)}</p></main>`;
  }

  function showThemes() {
    theme = null;
    area = null;
    currentStroke = null;
    erasing = false;
    pageLoad++;
    if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
    dialog.classList.remove('tb-presenting');
    shell.innerHTML = header('2. Sınıf · Akıllı Tahta Sunumları', true) + `<main class="tb-menu">
      <h2>Tema seç</h2><div class="tb-grid tb-themes">${book.themes.map((item, index) =>
        `<button type="button" data-theme="${index}" style="--card:${colors[index]}"><span>Tema ${item.id}</span>${escapeText(item.title)} <span aria-hidden="true">▶</span></button>`).join('')}</div></main>`;
  }

  function renderInk() {
    const canvas = dialog.querySelector('canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of strokes()) {
      ctx.globalAlpha = stroke.marker ? .28 : 1;
      ctx.strokeStyle = ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.thickness * (stroke.marker ? 3 : 1);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      const [first, ...rest] = stroke.points;
      ctx.moveTo(first[0], first[1]);
      for (const [x, y] of rest) ctx.lineTo(x, y);
      if (!rest.length) {
        ctx.arc(first[0], first[1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function layoutPage() {
    if (!theme || !dialog.querySelector('.tb-paper')) return;
    const { width, height } = getPage();
    const view = dialog.querySelector('.tb-paper');
    const space = dialog.querySelector('.tb-stage');
    // Keep outer illustrations and QR codes inside the zoomed activity.
    const top = area ? Math.max(0, area.rect[1] - .012) : 0;
    const mappedBottom = area ? area.rect[1] + area.rect[3] : 1;
    const bottom = mappedBottom > .94 ? 1 : Math.min(1, mappedBottom + .016);
    const cropHeight = bottom - top;
    const scale = Math.min((space.clientWidth - 16) / width, (space.clientHeight - 16) / (height * cropHeight));
    if (scale <= 0) return;
    Object.assign(view.style, { width: `${width * scale}px`, height: `${height * cropHeight * scale}px` });
    Object.assign(view.firstElementChild.style, {
      width: `${width * scale}px`, height: `${height * scale}px`,
      left: '0px', top: `${-top * height * scale}px`,
    });
  }

  function syncTool() {
    dialog.dataset.tool = tool;
    for (const button of dialog.querySelectorAll('[data-tool]')) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    }
  }

  async function showPage() {
    if (!isCurrent()) return dialog.close();
    const loadId = ++pageLoad;
    currentStroke = null;
    erasing = false;
    const page = getPage();
    const title = `2. Sınıf · ${theme.title}`;
    dialog.classList.add('tb-presenting');
    shell.innerHTML = header(title, true) + `<main class="tb-workspace">
      <aside class="tb-tools" aria-label="Tahta araçları">
        ${tools.map(([id, icon, label]) => `<button type="button" data-tool="${id}" title="${label}" aria-label="${label}">${icon}</button>`).join('')}
        <label title="Kalem rengi"><input type="color" data-color aria-label="Kalem rengi" value="${color}"></label>
        <select data-thickness aria-label="Kalem kalınlığı"><option value="4">İnce</option><option value="8">Orta</option><option value="14">Kalın</option></select>
        <button type="button" data-action="undo" title="Geri al" aria-label="Son çizimi geri al">↶</button>
      </aside>
      <section class="tb-stage" aria-label="Kitap sayfası">
        <div class="tb-paper"><div class="tb-original">
          <img draggable="false" alt="Ders kitabı, sayfa ${page.number}">
          <canvas width="${page.width}" height="${page.height}" aria-label="Çizim alanı"></canvas>
          ${area ? '' : page.areas.map((item, index) => {
            const [x, y, w, h] = item.rect.map(value => value * 100);
            return `<button class="tb-area" type="button" data-area="${index}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${escapeText(item.label)} · büyüt"><span>${escapeText(item.label)} ↗</span></button>`;
          }).join('')}
        </div></div>
        <p class="tb-page-status" role="status">Sayfa yükleniyor…</p>
      </section>
    </main>
    <footer class="tb-footer">
      ${area ? `<button type="button" data-action="whole">‹ Sayfaya dön</button>
        <span>${escapeText(area.label)} · Sayfa ${page.number}</span>
        ${theme.pages[pageIndex+1]?.areas.some(item => item.id === area.id) ? '<button type="button" data-action="continued">Etkinliğin devamı ›</button>' : ''}` :
        `<button type="button" data-action="prev" ${pageIndex ? '' : 'disabled'}>‹ Önceki</button>
        <select data-page aria-label="Sayfaya git">${theme.pages.map((item, index) =>
          `<option value="${index}" ${index === pageIndex ? 'selected' : ''}>${item.supplement ? 'Kesme sayfası' : 'Sayfa'} ${item.number} · ${index+1}/${theme.pages.length}</option>`).join('')}</select>
        <button type="button" data-action="next" ${pageIndex + 1 < theme.pages.length ? '' : 'disabled'}>Sonraki ›</button>`}
    </footer>`;
    dialog.querySelector('[data-thickness]').value = String(thickness);
    syncTool();
    layoutPage();
    renderInk();
    const canvas = dialog.querySelector('canvas');
    const point = e => {
      const rect = canvas.getBoundingClientRect();
      return [(e.clientX - rect.left) * canvas.width / rect.width, (e.clientY - rect.top) * canvas.height / rect.height];
    };
    function eraseAt([x, y]) {
      const list = strokes();
      const hit = list.findLastIndex(stroke => stroke.points.some(([sx, sy]) => Math.hypot(sx-x, sy-y) < 24 + stroke.thickness));
      if (hit >= 0) list.splice(hit, 1);
    }
    canvas.onpointerdown = e => {
      if (tool === 'focus' || !e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      if (tool === 'erase') {
        erasing = true;
        eraseAt(point(e));
      } else {
        currentStroke = { color, thickness, marker: tool === 'marker', points: [point(e)] };
        strokes().push(currentStroke);
      }
      renderInk();
    };
    canvas.onpointermove = e => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      if (currentStroke) currentStroke.points.push(point(e));
      if (erasing) eraseAt(point(e));
      renderInk();
    };
    canvas.onlostpointercapture = () => { currentStroke = null; erasing = false; };
    const status = dialog.querySelector('.tb-page-status');
    const img = dialog.querySelector('img');
    try {
      let signedPage = pageUrls.get(page.number);
      if (!signedPage || signedPage.expires < Date.now()) {
        const { url } = await request('teacherBoardPage', { page: page.number });
        signedPage = { url, expires: Date.now() + 60000 };
        pageUrls.set(page.number, signedPage);
      }
      if (loadId !== pageLoad || !dialog.open || !isCurrent()) return;
      img.src = signedPage.url;
      await img.decode();
      if (loadId === pageLoad) status.hidden = true;
    } catch {
      pageUrls.delete(page.number);
      if (loadId === pageLoad) status.innerHTML = '<button type="button" data-action="retry">Sayfa açılamadı · Tekrar dene</button>';
    }
  }

  function fullscreen() {
    if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
    else if (!document.fullscreenElement) shell.requestFullscreen?.().catch(() => {});
  }

  dialog.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (!isCurrent()) return dialog.close();
    if (button.dataset.grade) {
      button.disabled = true;
      dialog.querySelector('[role="status"]').textContent = 'Temalar yükleniyor…';
      try {
        book ??= await request('teacherBoardCatalog');
        if (dialog.open && isCurrent()) showThemes();
      } catch (error) {
        if (dialog.open) showGrades(error.message);
      }
      return;
    }
    if (button.dataset.theme !== undefined) {
      theme = book.themes[Number(button.dataset.theme)];
      pageIndex = 0;
      tool = 'focus';
      void showPage();
      fullscreen();
      return;
    }
    if (button.dataset.area !== undefined) {
      area = getPage().areas[Number(button.dataset.area)];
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
      case 'back': theme ? showThemes() : showGrades(); break;
      case 'fullscreen': fullscreen(); break;
      case 'prev': pageIndex--; void showPage(); break;
      case 'next': pageIndex++; void showPage(); break;
      case 'whole': area = null; void showPage(); break;
      case 'continued': {
        const id = area.id;
        pageIndex++;
        area = getPage().areas.find(item => item.id === id);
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
    if (input.matches('[data-page]')) { pageIndex = Number(input.value); void showPage(); }
  });
  const resize = new ResizeObserver(layoutPage);
  resize.observe(shell);
  const guard = setInterval(() => { if (!isCurrent()) dialog.close(); }, 1000);
  dialog.addEventListener('close', () => {
    clearInterval(guard);
    resize.disconnect();
    if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
    dialog.remove();
    previousFocus?.focus();
  }, { once: true });
  showGrades();
  dialog.showModal();
}
