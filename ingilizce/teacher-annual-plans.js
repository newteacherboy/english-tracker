/* Diji-Medu Öğretmen Premium Pro — 2026-2027 İngilizce Yıllık Planlar & Haftalık Kazanımlar (Modern Mobil Tasarım) */
(function (global) {
  'use strict';

  const DATA_URL = 'data/annual-plans-2026-2027.json?v=20261228-1';
  const PREFS_LS_KEY = 'dm_annual_plans_prefs_v1';
  const META_LS_KEY = 'dm_annual_plans_meta_v1';
  const FAVS_LS_KEY = 'dm_annual_plans_favs_v1';
  const NOTES_LS_KEY = 'dm_annual_plans_notes_v1';
  const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const DAY_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  // Distinct pastel book palette for Grades 2..12
  const GRADE_COLORS = {
    2:  { main: '#14b8a6', dark: '#0f766e', bg: '#f0fdfa', bd: '#ccfbf1', tag: 'Maarif' },
    3:  { main: '#eab308', dark: '#a16207', bg: '#fefce8', bd: '#fef08a', tag: 'Maarif' },
    4:  { main: '#2563eb', dark: '#1d4ed8', bg: '#eff6ff', bd: '#dbeafe', tag: 'MEB' },
    5:  { main: '#9333ea', dark: '#7e22ce', bg: '#faf5ff', bd: '#f3e8ff', tag: 'Maarif' },
    6:  { main: '#ec4899', dark: '#be185d', bg: '#fdf2f8', bd: '#fce7f3', tag: 'Maarif' },
    7:  { main: '#16a34a', dark: '#15803d', bg: '#f0fdf4', bd: '#dcfce7', tag: 'MEB' },
    8:  { main: '#f97316', dark: '#c2410c', bg: '#fff7ed', bd: '#ffedd5', tag: 'LGS·DYK' },
    9:  { main: '#4f46e5', dark: '#3730a3', bg: '#eef2ff', bd: '#e0e7ff', tag: 'Maarif' },
    10: { main: '#b45309', dark: '#92400e', bg: '#fffbeb', bd: '#fde68a', tag: 'Maarif' },
    11: { main: '#0284c7', dark: '#0369a1', bg: '#f0f9ff', bd: '#e0f2fe', tag: 'YDT·DYK' },
    12: { main: '#64748b', dark: '#334155', bg: '#f8fafc', bd: '#e2e8f0', tag: 'YDT·DYK' },
  };

  const ICONS = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    chevLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    chevRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    chevDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    hour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14M5 2h14M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
  };

  function bookSvg(main, dark) {
    return `<svg class="dm-ap-book-svg" viewBox="0 0 40 40" fill="none">
      <rect x="8" y="4" width="24" height="32" rx="4" fill="${main}"/>
      <path d="M8 8a4 4 0 0 1 4-4h3v32h-3a4 4 0 0 1-4-4V8z" fill="${dark}" opacity=".35"/>
      <rect x="11" y="29" width="21" height="5" rx="2" fill="#ffffff" opacity=".88"/>
      <path d="M24 4h5v9l-2.5-2-2.5 2V4z" fill="#fb923c"/>
    </svg>`;
  }

  let datasetPromise = null;
  function loadDataset() {
    if (!datasetPromise) {
      datasetPromise = fetch(DATA_URL, { cache: 'default' })
        .then(r => { if (!r.ok) throw Error('Yıllık plan verisi yüklenemedi.'); return r.json(); })
        .catch(e => { datasetPromise = null; throw e; });
    }
    return datasetPromise;
  }

  function todayTR() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      const get = t => parts.find(p => p.type === t)?.value || '';
      return `${get('year')}-${get('month')}-${get('day')}`;
    } catch {
      return new Date(Date.now() + 10800000).toISOString().slice(0, 10);
    }
  }

  function isoDowTR(ymd) { return new Date(ymd + 'T12:00:00Z').getUTCDay() || 7; }

  function findWeekIndexForDate(plan, ymd) {
    const weeks = plan?.weeks || [];
    if (!weeks.length) return 0;
    for (let i = 0; i < weeks.length; i++) if (ymd >= weeks[i].start && ymd <= weeks[i].end) return i;
    if (ymd < weeks[0].start) return 0;
    if (ymd > weeks[weeks.length - 1].end) return weeks.length - 1;
    for (let i = 0; i < weeks.length; i++) if (weeks[i].start >= ymd) return i;
    return 0;
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = 'Kopyalandı ✓';
      setTimeout(() => { if (btn.isConnected) btn.textContent = old; }, 1500);
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove(); cb();
  }

  const readJson = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
  const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function timeOptions() {
    const out = [];
    for (let h = 7; h <= 21; h++) for (const m of ['00', '15', '30', '45']) out.push(`${String(h).padStart(2, '0')}:${m}`);
    return out;
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // =========================================================================
  // MAIN STUDIO VIEW: window.DMAnnualPlansStudio
  // =========================================================================
  global.DMAnnualPlansStudio = async function (root, { request, identityRequest, onBack, isOwner }) {
    let closed = false;
    const active = () => !closed && (!isOwner || isOwner());

    const app = el('section', 'dm-ap-app');
    app.append(el('div', 'dm-ap-body', '2026–2027 yıllık planları yükleniyor...'));
    root.replaceChildren(app);

    let data;
    try { data = await loadDataset(); }
    catch (e) {
      if (!active()) return () => {};
      app.replaceChildren(el('div', 'dm-ap-body', e.message || 'Plan verisi yüklenemedi.'));
      return () => { closed = true; };
    }
    if (!active()) return () => {};

    const plans = data.plans || [];
    const byId = new Map(plans.map(p => [p.id, p]));
    const today = todayTR();
    const holidayMap = new Map((data.holidays || []).map(h => [h.date, h.name]));

    // Navigation state: 'home' | 'detail' | 'favorites' | 'schedule' | 'downloads' | 'calendar'
    let screen = 'home';
    let selectedGrade = 8;
    let selectedPlanId = '8-normal';
    let selectedWeekIdx = 0;
    let openAcc = new Set(['notebook']); // Default open: Defter Özeti
    let editingNote = false;
    let homeSearch = '';

    const favs = new Set(readJson(FAVS_LS_KEY, []));
    const notes = readJson(NOTES_LS_KEY, {});
    const meta = Object.assign({ school: '', teacher: '', principal: '', approvalDate: '14 / 09 / 2026' }, readJson(META_LS_KEY, {}));
    let prefs = Object.assign({ popup_enabled: false, push_enabled: false, notify_time: '08:00', schedule: [] }, readJson(PREFS_LS_KEY, {}));

    if (identityRequest && (!meta.school || !meta.teacher)) {
      identityRequest('get', {}).then(res => {
        const p = res?.profile || res?.identity || {};
        let ch = false;
        if (!meta.school && p.school) { meta.school = p.school; ch = true; }
        if (!meta.teacher && p.teacher) { meta.teacher = p.teacher; ch = true; }
        if (ch) { writeJson(META_LS_KEY, meta); if (active() && screen === 'downloads') render(); }
      }).catch(() => {});
    }

    if (request) {
      request('get', {}).then(res => {
        if (res?.ok && res.prefs) {
          prefs = Object.assign({ popup_enabled: false, push_enabled: false, notify_time: '08:00', schedule: [] }, res.prefs);
          writeJson(PREFS_LS_KEY, prefs);
          if (active() && screen === 'schedule') render();
        }
      }).catch(() => {});
    }

    const plansForGrade = g => plans.filter(p => p.grade === g);
    const noteKey = (pid, slot) => `${pid}__${slot}`;

    function openGrade(g, pid) {
      selectedGrade = g;
      const list = plansForGrade(g);
      selectedPlanId = (pid && byId.has(pid)) ? pid : (list[0]?.id || plans[0].id);
      selectedWeekIdx = findWeekIndexForDate(byId.get(selectedPlanId), today);
      editingNote = false;
      screen = 'detail';
      render();
      app.scrollIntoView({ behavior: 'instant', block: 'start' });
    }

    function openPlanWeek(pid, wIdx) {
      const p = byId.get(pid);
      if (!p) return;
      selectedGrade = p.grade;
      selectedPlanId = p.id;
      selectedWeekIdx = Math.max(0, Math.min(wIdx, p.weeks.length - 1));
      editingNote = false;
      screen = 'detail';
      render();
    }

    function openSheet(title, subtitle, buildBody) {
      const bd = el('div', 'dm-ap-daily-backdrop');
      const card = el('div', 'dm-ap-daily-card');
      const hd = el('div', 'dm-ap-daily-head');
      const hl = el('div');
      hl.append(el('h3', '', title));
      if (subtitle) hl.append(el('small', '', subtitle));
      const x = el('button', 'dm-ap-icon-btn', '✕');
      x.type = 'button'; x.onclick = () => bd.remove();
      hd.append(hl, x);
      card.append(hd);
      buildBody(card, () => bd.remove());
      bd.append(card);
      bd.onclick = e => { if (e.target === bd) bd.remove(); };
      document.body.append(bd);
    }

    function render() {
      if (!active()) return;
      app.replaceChildren();
      renderHeader();
      const body = el('div', 'dm-ap-body');
      app.append(body);

      if (screen === 'home') renderHome(body);
      else if (screen === 'detail') renderDetail(body);
      else if (screen === 'favorites') renderFavorites(body);
      else if (screen === 'schedule') renderSchedule(body);
      else if (screen === 'downloads') renderDownloads(body);
      else if (screen === 'calendar') renderCalendar(body);

      renderBottomNav();
    }

    function renderHeader() {
      const hdr = el('header', 'dm-ap-header');
      const leftBtn = el('button', 'dm-ap-icon-btn');
      leftBtn.type = 'button';
      leftBtn.innerHTML = ICONS.back;
      leftBtn.title = screen === 'home' ? 'İçerik Oluştur\'a Dön' : 'Geri';
      leftBtn.onclick = () => {
        if (screen === 'detail' || screen === 'calendar') { screen = 'home'; render(); }
        else { closed = true; onBack?.(); }
      };

      let centerEl;
      const rightBox = el('div', 'dm-ap-header-actions');

      if (screen === 'detail') {
        const plan = byId.get(selectedPlanId) || plans[0];
        centerEl = el('div', 'dm-ap-header-title', `${plan.grade}. Sınıf · ${plan.typeLabel}`);
        const isFav = favs.has(plan.id);
        const favBtn = el('button', 'dm-ap-icon-btn');
        favBtn.type = 'button';
        favBtn.title = isFav ? 'Favorilerden Çıkar' : 'Favorilere Ekle';
        favBtn.innerHTML = isFav ? ICONS.starFill : ICONS.star;
        favBtn.onclick = () => {
          if (favs.has(plan.id)) favs.delete(plan.id); else favs.add(plan.id);
          writeJson(FAVS_LS_KEY, Array.from(favs));
          render();
        };

        const moreBtn = el('button', 'dm-ap-icon-btn');
        moreBtn.type = 'button';
        moreBtn.title = 'İndir ve Seçenekler';
        moreBtn.innerHTML = ICONS.more;
        moreBtn.onclick = () => openSheet(plan.title, 'Yıllık Plan İşlemleri', (box, close) => {
          const items = [
            ['📄 Word (.docx) Olarak İndir', () => { close(); global.DMAnnualPlansExport?.downloadDocx(plan, meta); }],
            ['🖨️ Yazdır / PDF Olarak Kaydet', () => { close(); global.DMAnnualPlansExport?.printPlan(plan, meta); }],
            ['⚙️ Okul / Öğretmen Bilgilerini Düzenle', () => { close(); screen = 'downloads'; render(); }],
            ['📆 Bu Haftaya Dön', () => { close(); selectedWeekIdx = findWeekIndexForDate(plan, today); render(); }],
            ['📋 Tüm Haftaları Listele', () => { close(); openWeekJumper(plan); }],
          ];
          items.forEach(([lbl, fn]) => {
            const b = el('button', 'dm-ap-sheet-row', lbl);
            b.type = 'button'; b.onclick = fn; box.append(b);
          });
        });
        rightBox.append(favBtn, moreBtn);
      } else {
        centerEl = el('div', 'dm-ap-brand-title');
        centerEl.append(
          el('strong', '', 'diji-medu'),
          el('span', '', 'KAZANIM CEP\'TE · 2026-2027')
        );
        const bellBtn = el('button', 'dm-ap-icon-btn');
        bellBtn.type = 'button';
        bellBtn.title = 'Ders Programım & Bildirimler';
        bellBtn.innerHTML = ICONS.bell;
        bellBtn.onclick = () => { screen = 'schedule'; render(); };
        rightBox.append(bellBtn);
      }

      hdr.append(leftBtn, centerEl, rightBox);
      app.append(hdr);
    }

    // -----------------------------------------------------------------------
    // SCREEN 1: ANA SAYFA (4-Column Book Grid + Search + Bu Hafta)
    // -----------------------------------------------------------------------
    function renderHome(body) {
      // Search bar
      const sWrap = el('div', 'dm-ap-search-wrap');
      sWrap.innerHTML = ICONS.search;
      const sInp = el('input', 'dm-ap-search');
      sInp.type = 'search';
      sInp.placeholder = 'Plan, ünite, DYK veya kazanım ara...';
      sInp.value = homeSearch;
      const resBox = el('div', 'dm-ap-search-results');
      resBox.hidden = true;

      const updateSearch = () => {
        const q = homeSearch.trim().toLowerCase();
        if (q.length < 2) { resBox.hidden = true; return; }
        const hits = [];
        for (const p of plans) {
          if (`${p.grade}. sınıf ${p.title} ${p.typeLabel}`.toLowerCase().includes(q)) {
            hits.push({ p, wIdx: findWeekIndexForDate(p, today), sub: `${p.typeLabel} · ${p.weeklyHours} saat` });
          }
          for (let i = 0; i < p.weeks.length && hits.length < 12; i++) {
            const w = p.weeks[i];
            if (!w.isHoliday && `${w.theme} ${w.subThemes}`.toLowerCase().includes(q)) {
              hits.push({ p, wIdx: i, sub: `${w.weekNo}. Hafta (${w.dateLabel}) · ${w.theme}` });
              break;
            }
          }
          if (hits.length >= 12) break;
        }
        resBox.replaceChildren();
        if (!hits.length) {
          resBox.append(el('div', 'dm-ap-search-hit', 'Eşleşen plan veya ünite bulunamadı.'));
        } else {
          hits.forEach(h => {
            const b = el('button', 'dm-ap-search-hit');
            b.type = 'button';
            b.append(el('strong', '', `${h.p.grade}. Sınıf · ${h.p.typeLabel}`), el('small', '', h.sub));
            b.onclick = () => openPlanWeek(h.p.id, h.wIdx);
            resBox.append(b);
          });
        }
        resBox.hidden = false;
      };
      sInp.oninput = () => { homeSearch = sInp.value; updateSearch(); };
      sWrap.append(sInp, resBox);
      body.append(sWrap);
      if (homeSearch.trim().length >= 2) updateSearch();

      // Section: Hızlı Kazanım Görüntüle
      const sh1 = el('div', 'dm-ap-sec-head');
      sh1.append(el('h3', '', 'Hızlı Kazanım Görüntüle'));
      const allBtn = el('button', 'dm-ap-link-btn', 'İndir / Word >');
      allBtn.type = 'button';
      allBtn.onclick = () => { screen = 'downloads'; render(); };
      sh1.append(allBtn);
      body.append(sh1);

      const grid = el('div', 'dm-ap-grade-grid');
      for (let g = 2; g <= 12; g++) {
        const pal = GRADE_COLORS[g];
        const tile = el('button', 'dm-ap-grade-tile');
        tile.type = 'button';
        tile.style.setProperty('--tile-bg', pal.bg);
        tile.style.setProperty('--tile-bd', pal.bd);
        tile.innerHTML = bookSvg(pal.main, pal.dark);
        tile.append(el('strong', '', `${g}. Sınıf`), el('span', 'dm-ap-grade-tag', pal.tag));
        tile.onclick = () => openGrade(g);
        grid.append(tile);
      }
      body.append(grid);

      // Section: Bu Hafta
      const refPlan = byId.get('8-normal') || plans[0];
      const curW = refPlan.weeks[findWeekIndexForDate(refPlan, today)];
      const sh2 = el('div', 'dm-ap-sec-head');
      sh2.append(el('h3', '', 'Bu Hafta'));
      const calBtn = el('button', 'dm-ap-link-btn', 'İş Takvimi >');
      calBtn.type = 'button';
      calBtn.onclick = () => { screen = 'calendar'; render(); };
      sh2.append(calBtn);
      body.append(sh2);

      const tw = el('button', 'dm-ap-thisweek-card');
      tw.type = 'button';
      const ic = el('div', 'dm-ap-soft-icon'); ic.innerHTML = ICONS.cal;
      const inf = el('div', 'dm-ap-thisweek-info');
      const titleText = holidayMap.has(today)
        ? `🏖️ ${holidayMap.get(today)}`
        : (curW.isHoliday ? `🏖️ ${curW.holidayName}` : `${curW.weekNo}. eğitim haftası`);
      inf.append(el('strong', '', titleText), el('small', '', `${curW.dateLabel} · 2026–2027 MEB Takvimi`));
      const arr = el('span', 'dm-ap-chev'); arr.innerHTML = ICONS.chevRight;
      tw.append(ic, inf, arr);
      tw.onclick = () => { screen = 'calendar'; render(); };
      body.append(tw);

      // Quick teacher schedule shortcut if configured
      if (prefs.schedule?.length) {
        const sh3 = el('div', 'dm-ap-sec-head');
        sh3.append(el('h3', '', 'Derslerim (Hızlı Erişim)'));
        const editSch = el('button', 'dm-ap-link-btn', 'Düzenle >');
        editSch.type = 'button'; editSch.onclick = () => { screen = 'schedule'; render(); };
        sh3.append(editSch);
        body.append(sh3);

        prefs.schedule.slice(0, 4).forEach(item => {
          const p = byId.get(item.planId);
          if (!p) return;
          const w = p.weeks[findWeekIndexForDate(p, today)];
          const row = el('button', 'dm-ap-thisweek-card');
          row.type = 'button';
          const ic2 = el('div', 'dm-ap-soft-icon'); ic2.innerHTML = ICONS.theme;
          const inf2 = el('div', 'dm-ap-thisweek-info');
          inf2.append(
            el('strong', '', item.label ? `${item.label} · ${p.grade}. Sınıf ${p.typeLabel}` : p.title),
            el('small', '', `${w.weekNo ? w.weekNo + '. Hafta · ' : ''}${w.theme}`)
          );
          const arr2 = el('span', 'dm-ap-chev'); arr2.innerHTML = ICONS.chevRight;
          row.append(ic2, inf2, arr2);
          row.onclick = () => openGrade(p.grade, p.id);
          body.append(row);
        });
      }
    }

    // -----------------------------------------------------------------------
    // SCREEN 2: PLAN DETAY (3-Card Week Carousel + Accordion + Not Ekle FAB)
    // -----------------------------------------------------------------------
    function openWeekJumper(plan) {
      openSheet(`${plan.grade}. Sınıf · Hafta Seç`, `${plan.typeLabel} (${plan.weeks.length} Hafta)`, (box, close) => {
        plan.weeks.forEach((w, i) => {
          const b = el('button', 'dm-ap-sheet-row' + (i === selectedWeekIdx ? ' active' : '') + (w.isHoliday ? ' hol' : ''));
          b.type = 'button';
          const left = el('span', '', `${w.isHoliday ? '🏖️ Tatil' : w.weekNo + '. Hafta'} · ${w.dateLabel}`);
          const right = el('small', '', (w.theme || '').slice(0, 28));
          b.append(left, right);
          b.onclick = () => { selectedWeekIdx = i; close(); render(); };
          box.append(b);
        });
      });
    }

    function renderDetail(body) {
      const plan = byId.get(selectedPlanId) || plans[0];
      const gradePlans = plansForGrade(plan.grade);
      const weeks = plan.weeks || [];
      const curIdx = Math.max(0, Math.min(selectedWeekIdx, weeks.length - 1));
      const todayIdx = findWeekIndexForDate(plan, today);
      const week = weeks[curIdx];

      // Plan Type Pills (Normal / Maarif / Seçmeli / DYK 1 Eyl / DYK 14 Eyl / BEP)
      if (gradePlans.length > 1) {
        const strip = el('div', 'dm-ap-type-strip');
        gradePlans.forEach(p => {
          const b = el('button', 'dm-ap-type-chip' + (p.id === plan.id ? ' active' : ''), p.typeLabel);
          b.type = 'button';
          b.onclick = () => {
            selectedPlanId = p.id;
            selectedWeekIdx = findWeekIndexForDate(p, today);
            editingNote = false;
            render();
          };
          strip.append(b);
        });
        body.append(strip);
      }

      // 3-Card Week Carousel + Progress Bar
      const car = el('div', 'dm-ap-carousel-card');
      const row = el('div', 'dm-ap-carousel-row');

      const prevArrow = el('button', 'dm-ap-nav-circle');
      prevArrow.type = 'button'; prevArrow.innerHTML = ICONS.chevLeft;
      prevArrow.disabled = curIdx <= 0;
      prevArrow.onclick = () => { selectedWeekIdx = Math.max(0, curIdx - 1); editingNote = false; render(); };

      const makeWeekTile = (idx, isCenter) => {
        if (idx < 0 || idx >= weeks.length) return el('div', 'dm-ap-wcard is-empty');
        const w = weeks[idx];
        const shortDate = (w.dateLabel || '').replace(/\s*202[67]/g, '');
        const b = el('button', 'dm-ap-wcard' + (isCenter ? ' is-active' : '') + (w.isHoliday ? ' is-holiday' : ''));
        b.type = 'button';
        b.append(
          el('strong', '', w.isHoliday ? 'Tatil' : `${w.weekNo}. Hafta`),
          el('small', '', shortDate)
        );
        if (!isCenter && idx < todayIdx && !w.isHoliday) {
          b.append(el('span', 'dm-ap-done-dot', '✓'));
        }
        b.onclick = () => {
          if (isCenter) openWeekJumper(plan);
          else { selectedWeekIdx = idx; editingNote = false; render(); }
        };
        return b;
      };

      const nextArrow = el('button', 'dm-ap-nav-circle');
      nextArrow.type = 'button'; nextArrow.innerHTML = ICONS.chevRight;
      nextArrow.disabled = curIdx >= weeks.length - 1;
      nextArrow.onclick = () => { selectedWeekIdx = Math.min(weeks.length - 1, curIdx + 1); editingNote = false; render(); };

      row.append(prevArrow, makeWeekTile(curIdx - 1, false), makeWeekTile(curIdx, true), makeWeekTile(curIdx + 1, false), nextArrow);
      car.append(row);

      const pct = Math.round(((curIdx + 1) / Math.max(1, weeks.length)) * 100);
      const track = el('div', 'dm-ap-progress-track');
      const fill = el('div', 'dm-ap-progress-fill');
      fill.style.width = `${pct}%`;
      track.append(fill);
      car.append(track);
      body.append(car);

      // Holiday Week Banner OR Clean Accordion Stack
      if (week.isHoliday) {
        const hb = el('div', 'dm-ap-holiday-box');
        hb.append(
          el('strong', '', `🏖️ ${week.holidayName || week.theme}`),
          el('div', '', `${week.month} · ${week.dateLabel} — Resmî/ara tatil haftasıdır, ders işlenmez.`)
        );
        if (week.specialDays?.length) {
          const bgs = el('div', 'dm-ap-badges');
          week.specialDays.forEach(sd => bgs.append(el('span', 'dm-ap-badge', `★ ${sd}`)));
          hb.append(bgs);
        }
        body.append(hb);
      } else {
        const acc = el('div', 'dm-ap-accordion');

        const addSection = (id, iconHtml, title, subtitle, renderContent) => {
          const isOpen = openAcc.has(id);
          const item = el('div', 'dm-ap-acc-item' + (isOpen ? ' open' : ''));
          const head = el('button', 'dm-ap-acc-head');
          head.type = 'button';
          const ic = el('div', 'dm-ap-soft-icon'); ic.innerHTML = iconHtml;
          const titles = el('div', 'dm-ap-acc-titles');
          titles.append(el('strong', '', title), el('span', '', subtitle || 'Detayları görmek için dokunun'));
          const chev = el('span', 'dm-ap-chev'); chev.innerHTML = ICONS.chevDown;
          head.append(ic, titles, chev);
          head.onclick = () => {
            if (openAcc.has(id)) openAcc.delete(id); else openAcc.add(id);
            render();
          };
          item.append(head);

          if (isOpen) {
            const bWrap = el('div', 'dm-ap-acc-body');
            const inner = el('div', 'dm-ap-acc-inner');
            renderContent(inner);
            bWrap.append(inner);
            item.append(bWrap);
          }
          acc.append(item);
        };

        // 1. Defter Özeti
        addSection('notebook', ICONS.pen, 'Defter Özeti (Sınıf Defteri)', week.notebookSummary, inner => {
          inner.append(el('div', '', week.notebookSummary || week.theme));
          if (week.holidayName || week.specialDays?.length) {
            const bgs = el('div', 'dm-ap-badges');
            if (week.holidayName) bgs.append(el('span', 'dm-ap-badge', `⚠️ ${week.holidayName}`));
            (week.specialDays || []).forEach(sd => bgs.append(el('span', 'dm-ap-badge', `★ ${sd}`)));
            inner.append(bgs);
          }
          const cr = el('div', 'dm-ap-copy-row');
          const cBtn = el('button', 'dm-ap-pill-btn', '📋 Defter Metnini Kopyala');
          cBtn.type = 'button';
          cBtn.onclick = () => copyText(week.notebookSummary || week.theme, cBtn);
          const hrTag = el('span', 'dm-ap-pill-btn soft', `${week.hours} Ders Saati`);
          cr.append(cBtn, hrTag);
          inner.append(cr);
        });

        // 2. Theme / Unit
        addSection('theme', ICONS.theme, 'Theme / Ünite', week.theme, inner => {
          inner.append(el('strong', '', week.theme));
          if (week.subThemes) inner.append(el('div', '', week.subThemes));
        });

        // 3. Language Skills and Learning Outcomes
        const firstOut = (week.outcomes && week.outcomes[0]) ? week.outcomes[0].slice(0, 60) : 'Haftalık kazanımlar';
        addSection('outcomes', ICONS.clip, 'Kazanımlar & Öğrenme Çıktıları', firstOut, inner => {
          const ul = document.createElement('ul');
          (week.outcomes || []).forEach(o => ul.append(el('li', '', o)));
          inner.append(ul);
        });

        // 4. Functions, Vocabulary & Grammar
        if (week.vocabulary || week.grammar) {
          addSection('lang', ICONS.target, 'Kelimeler & Dil Bilgisi Yapıları', (week.grammar || week.vocabulary || '').slice(0, 60), inner => {
            if (week.grammar) {
              const g = el('div', ''); g.style.marginBottom = '8px';
              g.append(el('strong', '', 'Dil Bilgisi / İfadeler: '), el('span', '', week.grammar));
              inner.append(g);
            }
            if (week.vocabulary) {
              const v = el('div', '');
              v.append(el('strong', '', 'Hedef Kelimeler: '), el('span', '', week.vocabulary));
              inner.append(v);
            }
          });
        }

        // 5. Suggested Contexts, Tasks & Assessment (+ Maarif SELS/Values)
        if (week.activities || week.assessment || week.sels) {
          addSection('tasks', ICONS.hour, 'Etkinlikler, Görevler & Ölçme', (week.activities || week.assessment || '').slice(0, 60), inner => {
            if (week.activities) {
              const a = el('div', ''); a.style.marginBottom = '6px';
              a.append(el('strong', '', 'Etkinlikler: '), el('span', '', week.activities));
              inner.append(a);
            }
            if (week.assessment && week.assessment !== week.activities) {
              const s = el('div', ''); s.style.marginBottom = '6px';
              s.append(el('strong', '', 'Ölçme: '), el('span', '', week.assessment));
              inner.append(s);
            }
            if (week.sels) inner.append(el('div', '', `SELS: ${week.sels}`));
            if (week.values) inner.append(el('div', '', `Değerler: ${week.values}`));
            if (week.literacy) inner.append(el('div', '', `Okuryazarlık: ${week.literacy}`));
          });
        }

        body.append(acc);
      }

      // Personal Weekly Note Card
      const nKey = noteKey(plan.id, week.slot);
      const savedNote = notes[nKey] || '';
      const nCard = el('div', 'dm-ap-note-card');
      const nIc = el('div', 'dm-ap-soft-icon'); nIc.innerHTML = ICONS.pen;
      const nContent = el('div', ''); nContent.style.flex = '1';

      if (editingNote) {
        const ed = el('div', 'dm-ap-note-editor');
        const ta = document.createElement('textarea');
        ta.placeholder = 'Ör. 8/A sınıfında 2. saat tamamlandı, haftaya çalışma kâğıdı dağıtılacak...';
        ta.value = savedNote;
        const rowBtns = el('div', 'dm-ap-copy-row');
        const saveN = el('button', 'dm-ap-pill-btn', 'Notu Kaydet');
        saveN.type = 'button';
        saveN.onclick = () => {
          const val = ta.value.trim();
          if (val) notes[nKey] = val; else delete notes[nKey];
          writeJson(NOTES_LS_KEY, notes);
          editingNote = false;
          render();
        };
        const cancelN = el('button', 'dm-ap-pill-btn soft', 'Vazgeç');
        cancelN.type = 'button';
        cancelN.onclick = () => { editingNote = false; render(); };
        rowBtns.append(saveN, cancelN);
        ed.append(ta, rowBtns);
        nContent.append(ed);
      } else {
        const pNote = el('p', savedNote ? 'has-note' : '', savedNote || 'Bu hafta ile ilgili kişisel notlarını ekleyebilirsin');
        pNote.style.cursor = 'pointer';
        pNote.onclick = () => { editingNote = true; render(); };
        nContent.append(pNote);
      }
      nCard.append(nIc, nContent);
      body.append(nCard);

      // Bottom week indicator ("16 / 41 Hafta")
      const wc = el('div', 'dm-ap-week-counter');
      const dots = el('div', 'dm-ap-dots');
      for (let d = 0; d < 5; d++) {
        const activeDot = Math.min(4, Math.floor((curIdx / Math.max(1, weeks.length - 1)) * 4.99));
        dots.append(el('span', d === activeDot ? 'active' : ''));
      }
      const cntBtn = el('button', '', `${curIdx + 1} / ${weeks.length} Hafta ▾`);
      cntBtn.type = 'button';
      cntBtn.onclick = () => openWeekJumper(plan);
      wc.append(dots, cntBtn);
      body.append(wc);

      // Floating Green "Not Ekle" FAB
      const fab = el('button', 'dm-ap-fab');
      fab.type = 'button';
      fab.innerHTML = `${ICONS.pen}<span>${savedNote ? 'Notu Düzenle' : 'Not Ekle'}</span>`;
      fab.onclick = () => { editingNote = !editingNote; render(); };
      app.append(fab);
    }

    // -----------------------------------------------------------------------
    // SCREEN 3: FAVORİLER
    // -----------------------------------------------------------------------
    function renderFavorites(body) {
      const sh = el('div', 'dm-ap-sec-head');
      sh.append(el('h3', '', 'Favori Yıllık Planlarım'));
      body.append(sh);

      const favList = Array.from(favs).map(id => byId.get(id)).filter(Boolean);
      if (!favList.length) {
        const empty = el('div', 'dm-ap-card');
        empty.append(
          el('h4', '', 'Henüz favori plan eklemediniz'),
          el('div', '', 'Sık baktığınız sınıfların sağ üstündeki ⭐ yıldız simgesine dokunarak buraya sabitleyebilirsiniz.')
        );
        body.append(empty);
        return;
      }

      favList.forEach(p => {
        const w = p.weeks[findWeekIndexForDate(p, today)];
        const row = el('button', 'dm-ap-thisweek-card');
        row.type = 'button';
        const ic = el('div', 'dm-ap-soft-icon'); ic.innerHTML = ICONS.starFill;
        const inf = el('div', 'dm-ap-thisweek-info');
        inf.append(
          el('strong', '', `${p.grade}. Sınıf · ${p.typeLabel}`),
          el('small', '', `${w.weekNo ? w.weekNo + '. Hafta · ' : ''}${w.theme}`)
        );
        const arr = el('span', 'dm-ap-chev'); arr.innerHTML = ICONS.chevRight;
        row.append(ic, inf, arr);
        row.onclick = () => openGrade(p.grade, p.id);
        body.append(row);
      });
    }

    // -----------------------------------------------------------------------
    // SCREEN 4: PROGRAMIM & BİLDİRİMLER
    // -----------------------------------------------------------------------
    function renderSchedule(body) {
      const sh = el('div', 'dm-ap-sec-head');
      sh.append(el('h3', '', 'Ders Programım & Bildirimler'));
      body.append(sh);

      const prefCard = el('div', 'dm-ap-card');
      prefCard.append(el('h4', '', 'Hatırlatma Tercihleri'));

      // Opt-in daily opening card
      const r1 = el('label', 'dm-ap-toggle-row');
      const r1t = el('div');
      r1t.append(
        el('strong', '', 'Ders günlerinde açılışta kazanımları göster (Günde 1 kez)'),
        el('small', '', 'Sadece dersi olan günlerde açılır; “Bugün tekrar gösterme” ile kapatılabilir.')
      );
      const cbPopup = document.createElement('input');
      cbPopup.type = 'checkbox'; cbPopup.className = 'dm-ap-switch';
      cbPopup.checked = !!prefs.popup_enabled;
      cbPopup.onchange = () => { prefs.popup_enabled = cbPopup.checked; };
      r1.append(r1t, cbPopup);

      // Push notification toggle
      const r2 = el('label', 'dm-ap-toggle-row');
      const r2t = el('div');
      r2t.append(
        el('strong', '', 'Ders günlerinde cihaza bildirim (Push) gönder'),
        el('small', '', 'Resmî tatillerde ve ara tatillerde bildirim otomatik durdurulur.')
      );
      const cbPush = document.createElement('input');
      cbPush.type = 'checkbox'; cbPush.className = 'dm-ap-switch';
      cbPush.checked = !!prefs.push_enabled;
      cbPush.onchange = () => { prefs.push_enabled = cbPush.checked; };
      r2.append(r2t, cbPush);

      // Notification time
      const r3 = el('div', 'dm-ap-toggle-row');
      const r3t = el('div');
      r3t.append(el('strong', '', 'Bildirim Saati (TR)'), el('small', '', 'Tercih ettiğiniz saati seçin.'));
      const tSel = el('select', 'dm-ap-select');
      tSel.style.width = '110px';
      timeOptions().forEach(t => {
        const o = document.createElement('option');
        o.value = t; o.textContent = t;
        if (t === (prefs.notify_time || '08:00')) o.selected = true;
        tSel.append(o);
      });
      tSel.onchange = () => { prefs.notify_time = tSel.value; };
      r3.append(r3t, tSel);

      prefCard.append(r1, r2, r3);
      body.append(prefCard);

      // Add class card
      const addCard = el('div', 'dm-ap-card');
      addCard.append(el('h4', '', 'Haftalık Ders Ekle'));
      const fg = el('div', 'dm-ap-form-grid');
      const pSel = el('select', 'dm-ap-select');
      plans.forEach(p => {
        const o = document.createElement('option');
        o.value = p.id; o.textContent = `${p.grade}. Sınıf · ${p.typeLabel}`;
        if (p.id === selectedPlanId) o.selected = true;
        pSel.append(o);
      });
      const lblInp = el('input', 'dm-ap-input');
      lblInp.type = 'text'; lblInp.placeholder = 'Şube / Not (ör. 8/A, 11-Dil DYK)';
      fg.append(pSel, lblInp);
      const addBtn = el('button', 'dm-ap-pill-btn', '+ Programa Ekle');
      addBtn.type = 'button';
      addBtn.onclick = () => {
        const p = byId.get(pSel.value);
        if (!p) return;
        if (!Array.isArray(prefs.schedule)) prefs.schedule = [];
        prefs.schedule.push({ planId: p.id, shortTitle: `${p.grade}. Sınıf ${p.typeLabel}`, label: lblInp.value.trim(), days: [1, 3] });
        lblInp.value = '';
        render();
      };
      addCard.append(fg, addBtn);
      body.append(addCard);

      // Scheduled list
      (prefs.schedule || []).forEach((item, idx) => {
        const p = byId.get(item.planId);
        const c = el('div', 'dm-ap-card');
        const top = el('div', 'dm-ap-daily-item-top');
        top.append(el('strong', '', item.label ? `${item.label} · ${p ? p.grade + '. Sınıf ' + p.typeLabel : item.planId}` : (p ? p.title : item.planId)));
        const del = el('button', 'dm-ap-pill-btn soft', 'Sil');
        del.type = 'button'; del.onclick = () => { prefs.schedule.splice(idx, 1); render(); };
        top.append(del);

        const dBox = el('div', 'dm-ap-days');
        DAY_NAMES.forEach((dn, dIdx) => {
          const dow = dIdx + 1;
          const on = Array.isArray(item.days) && item.days.includes(dow);
          const db = el('button', 'dm-ap-day-btn' + (on ? ' active' : ''), dn);
          db.type = 'button';
          db.onclick = () => {
            const set = new Set(item.days || []);
            if (set.has(dow)) set.delete(dow); else set.add(dow);
            item.days = Array.from(set).sort((a, b) => a - b);
            render();
          };
          dBox.append(db);
        });
        c.append(top, dBox);
        body.append(c);
      });

      // Save + Preview
      const saveRow = el('div', 'dm-ap-copy-row');
      const saveBtn = el('button', 'dm-ap-pill-btn', '💾 Tercihleri Kaydet');
      saveBtn.type = 'button';
      const prevBtn = el('button', 'dm-ap-pill-btn amber', '👁️ Açılış Kartını Önizle');
      prevBtn.type = 'button';
      prevBtn.onclick = () => showDailyPopup(data, prefs, true);
      const status = el('span', 'dm-ap-status', '');

      saveBtn.onclick = async () => {
        saveBtn.disabled = true; status.className = 'dm-ap-status'; status.textContent = 'Kaydediliyor...';
        writeJson(PREFS_LS_KEY, prefs);
        try {
          if (request) {
            const res = await request('save', prefs);
            if (!res?.ok) throw Error(res?.error || 'Sunucu hatası');
            if (res.prefs) { prefs = res.prefs; writeJson(PREFS_LS_KEY, prefs); }
          }
          status.textContent = 'Kaydedildi ✓ Ders günlerinde tercihleriniz aktif.';
        } catch (e) {
          status.className = 'dm-ap-status err';
          status.textContent = 'Yerel kaydedildi, sunucu eşitlemesi başarısız: ' + (e.message || '');
        } finally { saveBtn.disabled = false; }
      };
      saveRow.append(saveBtn, prevBtn);
      body.append(saveRow, status);
    }

    // -----------------------------------------------------------------------
    // SCREEN 5: İNDİR / PLANLAR (Word .docx & Print/PDF Merkezi)
    // -----------------------------------------------------------------------
    function renderDownloads(body) {
      const sh = el('div', 'dm-ap-sec-head');
      sh.append(el('h3', '', 'Yıllık Plan İndir (Word & PDF)'));
      body.append(sh);

      const metaCard = el('div', 'dm-ap-card');
      metaCard.append(el('h4', '', 'Okul & İmza Bilgileri (Tüm Çıktılara Otomatik Eklenir)'));
      const fg = el('div', 'dm-ap-form-grid');
      const mk = (ph, k) => {
        const i = el('input', 'dm-ap-input');
        i.type = 'text'; i.placeholder = ph; i.value = meta[k] || '';
        i.oninput = () => { meta[k] = i.value; writeJson(META_LS_KEY, meta); };
        return i;
      };
      fg.append(mk('Okul Adı', 'school'), mk('Öğretmen Adı Soyadı', 'teacher'), mk('Okul Müdürü Adı Soyadı', 'principal'), mk('Onay Tarihi (ör. 14 / 09 / 2026)', 'approvalDate'));
      metaCard.append(fg);
      body.append(metaCard);

      // Grade filter strip
      const strip = el('div', 'dm-ap-type-strip');
      for (let g = 2; g <= 12; g++) {
        const b = el('button', 'dm-ap-type-chip' + (g === selectedGrade ? ' active' : ''), `${g}. Sınıf`);
        b.type = 'button';
        b.onclick = () => { selectedGrade = g; render(); };
        strip.append(b);
      }
      body.append(strip);

      plansForGrade(selectedGrade).forEach(p => {
        const c = el('div', 'dm-ap-card');
        c.append(el('h4', '', p.title));
        const sub = el('div', '', `${p.typeLabel} · Haftalık ${p.weeklyHours} saat · ${p.weeks.length} hafta`);
        sub.style.cssText = 'font-size:13px;color:#64746b;margin-bottom:10px';
        const row = el('div', 'dm-ap-copy-row');
        const bDocx = el('button', 'dm-ap-pill-btn', '📄 Word (.docx) İndir');
        bDocx.type = 'button'; bDocx.onclick = () => global.DMAnnualPlansExport?.downloadDocx(p, meta);
        const bPdf = el('button', 'dm-ap-pill-btn soft', '🖨️ Yazdır / PDF');
        bPdf.type = 'button'; bPdf.onclick = () => global.DMAnnualPlansExport?.printPlan(p, meta);
        row.append(bDocx, bPdf);
        c.append(sub, row);
        body.append(c);
      });
    }

    // -----------------------------------------------------------------------
    // SCREEN 6: 2026–2027 İŞ TAKVİMİ & RESMÎ TATİLLER
    // -----------------------------------------------------------------------
    function renderCalendar(body) {
      const sh = el('div', 'dm-ap-sec-head');
      sh.append(el('h3', '', '2026–2027 MEB İş Takvimi & Tatiller'));
      body.append(sh);

      const ref = byId.get('8-normal') || plans[0];
      const c = el('div', 'dm-ap-card');
      ref.weeks.forEach((w, i) => {
        if (!w.isHoliday && !w.holidayName && !(w.specialDays && w.specialDays.length)) return;
        const row = el('div', 'dm-ap-sheet-row' + (w.isHoliday ? ' hol' : ''));
        const l = el('div');
        l.append(el('strong', '', `${w.dateLabel}`), el('div', '', w.isHoliday ? `🏖️ ${w.holidayName}` : (w.holidayName || w.specialDays.join(' · '))));
        row.append(l);
        c.append(row);
      });
      body.append(c);
    }

    // -----------------------------------------------------------------------
    // BOTTOM NAVIGATION BAR (4 Tabs)
    // -----------------------------------------------------------------------
    function renderBottomNav() {
      const nav = el('nav', 'dm-ap-bottom-nav');
      const tabs = [
        ['home', 'Ana Sayfa', ICONS.home],
        ['favorites', 'Favoriler', ICONS.star],
        ['schedule', 'Programım', ICONS.cal],
        ['downloads', 'Dosyalar', ICONS.folder],
      ];
      tabs.forEach(([key, label, svg]) => {
        const isAct = screen === key || (key === 'home' && (screen === 'detail' || screen === 'calendar'));
        const b = el('button', 'dm-ap-nav-item' + (isAct ? ' active' : ''));
        b.type = 'button';
        b.innerHTML = `${svg}<span>${label}</span>`;
        b.onclick = () => { screen = key; render(); };
        nav.append(b);
      });
      app.append(nav);
    }

    render();
    return () => { closed = true; };
  };

  // =========================================================================
  // OPT-IN DAILY OPENING CARD (Günde 1 kez, "Bugün tekrar gösterme")
  // =========================================================================
  function showDailyPopup(data, prefs, forcePreview = false) {
    if (document.querySelector('.dm-ap-daily-backdrop')) return;
    const today = todayTR();
    const seenKey = 'dm_annual_daily_seen_' + today;
    if (!forcePreview && localStorage.getItem(seenKey) === '1') return;

    const holidayMap = new Map((data.holidays || []).map(h => [h.date, h.name]));
    if (!forcePreview && holidayMap.has(today)) return;

    const dow = isoDowTR(today);
    const byId = new Map((data.plans || []).map(p => [p.id, p]));
    const todayClasses = (prefs.schedule || []).filter(item => {
      if (!byId.has(item.planId)) return false;
      return forcePreview ? true : (Array.isArray(item.days) && item.days.includes(dow));
    });
    if (!todayClasses.length) return;

    if (!forcePreview) { try { localStorage.setItem(seenKey, '1'); } catch {} }

    const bd = el('div', 'dm-ap-daily-backdrop');
    const card = el('div', 'dm-ap-daily-card');
    const head = el('div', 'dm-ap-daily-head');
    const hl = el('div');
    hl.append(
      el('h3', '', '📅 Bugün Deftere Yazılacak Kazanımlar'),
      el('small', '', `${today} · ${DAY_LONG[dow - 1] || ''} — Diji-Medu`)
    );
    const closeX = el('button', 'dm-ap-icon-btn', '✕');
    closeX.type = 'button'; closeX.onclick = () => bd.remove();
    head.append(hl, closeX);
    card.append(head);

    todayClasses.forEach(item => {
      const plan = byId.get(item.planId);
      const w = plan.weeks[findWeekIndexForDate(plan, today)];
      const box = el('div', 'dm-ap-daily-item');
      const top = el('div', 'dm-ap-daily-item-top');
      const label = item.label ? `${item.label} · ${plan.grade}. Sınıf ${plan.typeLabel}` : plan.title;
      top.append(el('strong', '', `${label} (${w.weekNo ? w.weekNo + '. Hafta' : 'Tatil'})`));
      const cBtn = el('button', 'dm-ap-pill-btn', '📋 Kopyala');
      cBtn.type = 'button'; cBtn.onclick = () => copyText(w.notebookSummary || w.theme, cBtn);
      top.append(cBtn);
      box.append(top, el('p', '', w.notebookSummary || w.theme));
      card.append(box);
    });

    const foot = el('div', 'dm-ap-daily-foot');
    const dismissBtn = el('button', 'dm-ap-pill-btn soft', 'Bugün tekrar gösterme');
    dismissBtn.type = 'button';
    dismissBtn.onclick = () => { try { localStorage.setItem(seenKey, '1'); } catch {} bd.remove(); };
    const openBtn = el('button', 'dm-ap-pill-btn', 'Yıllık Planları Aç →');
    openBtn.type = 'button';
    openBtn.onclick = () => { bd.remove(); global.dmOpenAnnualPlans?.(); };
    foot.append(dismissBtn, openBtn);
    card.append(foot);

    bd.append(card);
    bd.onclick = e => { if (e.target === bd) bd.remove(); };
    document.body.append(bd);
  }

  global.DMAnnualPlansDailyCheck = async function () {
    const prefs = readJson(PREFS_LS_KEY, null);
    if (!prefs || !prefs.popup_enabled || !Array.isArray(prefs.schedule) || !prefs.schedule.length) return;
    const today = todayTR();
    if (localStorage.getItem('dm_annual_daily_seen_' + today) === '1') return;
    const dow = isoDowTR(today);
    if (!prefs.schedule.some(item => Array.isArray(item.days) && item.days.includes(dow))) return;
    try { const data = await loadDataset(); showDailyPopup(data, prefs, false); } catch {}
  };
})(typeof window !== 'undefined' ? window : globalThis);
