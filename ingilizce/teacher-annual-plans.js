/* Diji-Medu Öğretmen Premium Pro — 2026-2027 Yıllık Plan & Haftalık Kazanım Rehberi (Özgün 3D Papi Tasarımı) */
(function (global) {
  'use strict';

  const DATA_URL = 'data/annual-plans-2026-2027.json?v=20261228-functions-2';
  const PREFS_LS_KEY = 'dm_annual_plans_prefs_v1';
  const META_LS_KEY = 'dm_annual_plans_meta_v1';
  const FAVS_LS_KEY = 'dm_annual_plans_favs_v1';
  const NOTES_LS_KEY = 'dm_annual_plans_notes_v1';
  const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const DAY_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  const GRADE_META = {
    2:  { level: 'ilkokul', sub: 'İlkokul', badges: ['Maarif', 'BEP'], accent: '#7c3aed' },
    3:  { level: 'ilkokul', sub: 'İlkokul', badges: ['Maarif', 'BEP'], accent: '#7c3aed' },
    4:  { level: 'ilkokul', sub: 'İlkokul', badges: ['MEB', 'BEP'], accent: '#2563eb' },
    5:  { level: 'ortaokul', sub: 'Ortaokul', badges: ['Maarif', 'Seçmeli', 'BEP'], accent: '#7c3aed' },
    6:  { level: 'ortaokul', sub: 'Ortaokul', badges: ['Maarif', 'Seçmeli', 'BEP'], accent: '#7c3aed' },
    7:  { level: 'ortaokul', sub: 'Ortaokul', badges: ['MEB', 'Seçmeli', 'BEP'], accent: '#0d9488' },
    8:  { level: 'ortaokul', sub: 'Ortaokul · LGS', badges: ['MEB', 'Seçmeli', 'DYK', 'BEP'], accent: '#ea580c' },
    9:  { level: 'lise', sub: 'Lise', badges: ['Maarif', 'BEP'], accent: '#6d28d9' },
    10: { level: 'lise', sub: 'Lise', badges: ['Maarif', 'BEP'], accent: '#6d28d9' },
    11: { level: 'lise', sub: 'Lise · YDT', badges: ['MEB', 'DYK', 'BEP'], accent: '#0284c7' },
    12: { level: 'lise', sub: 'Lise · YDT', badges: ['MEB', 'DYK', 'BEP'], accent: '#0284c7' },
  };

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

  function splitOutcomeCode(str) {
    const m = String(str || '').trim().match(/^((?:ENG|E|DYK|BEP)\.[0-9A-Za-z.]+)[:.\s]+(.*)$/);
    return m ? [m[1], m[2]] : ['', str];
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

    let screen = 'home'; // 'home' | 'detail' | 'schedule' | 'downloads' | 'calendar'
    let levelFilter = 'all'; // 'all' | 'ilkokul' | 'ortaokul' | 'lise'
    let selectedGrade = 8;
    let selectedPlanId = '8-normal';
    let selectedWeekIdx = findWeekIndexForDate(byId.get(selectedPlanId) || plans[0], today);
    let innerTab = 'outcomes'; // 'outcomes' | 'lang' | 'tasks'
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
          if (active() && (screen === 'schedule' || screen === 'home')) render();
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
      screen = 'detail';
      render();
    }

    function openPlanWeek(pid, wIdx) {
      const p = byId.get(pid);
      if (!p) return;
      selectedGrade = p.grade;
      selectedPlanId = p.id;
      selectedWeekIdx = Math.max(0, Math.min(wIdx, p.weeks.length - 1));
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

    function openWeekJumper(plan) {
      openSheet(`${plan.grade}. Sınıf · Hafta Seç`, `${plan.typeLabel} (${plan.weeks.length} Hafta)`, (box, close) => {
        plan.weeks.forEach((w, i) => {
          const b = el('button', 'dm-ap-sheet-row' + (i === selectedWeekIdx ? ' active' : '') + (w.isHoliday ? ' hol' : ''));
          b.type = 'button';
          b.append(
            el('span', '', `${w.isHoliday ? '🏖️ Tatil' : w.weekNo + '. Hafta'} · ${w.dateLabel}`),
            el('small', '', (w.theme || '').slice(0, 28))
          );
          b.onclick = () => { selectedWeekIdx = i; close(); render(); };
          box.append(b);
        });
      });
    }

    function render() {
      if (!active()) return;
      app.replaceChildren();
      renderHeader();
      const body = el('div', 'dm-ap-body');
      app.append(body);

      if (screen === 'home') renderHome(body);
      else if (screen === 'detail') renderDetail(body);
      else if (screen === 'schedule') renderSchedule(body);
      else if (screen === 'downloads') renderDownloads(body);
      else if (screen === 'calendar') renderCalendar(body);

      renderDock();
    }

    function renderHeader() {
      const hdr = el('header', 'dm-ap-header');
      const backBtn = el('button', 'dm-ap-icon-btn', '←');
      backBtn.type = 'button';
      backBtn.onclick = () => {
        if (screen === 'detail' || screen === 'calendar') { screen = 'home'; render(); }
        else { closed = true; onBack?.(); }
      };

      const center = el('div', 'dm-ap-header-center');
      const right = el('div', 'dm-ap-header-right');

      if (screen === 'detail') {
        const plan = byId.get(selectedPlanId) || plans[0];
        center.append(
          el('strong', '', `${plan.grade}. Sınıf · İngilizce`),
          el('span', '', `${plan.typeLabel} · ${plan.weeklyHours} Saat`)
        );
        const isFav = favs.has(plan.id);
        const fBtn = el('button', 'dm-ap-icon-btn' + (isFav ? ' fav-on' : ''), isFav ? '★' : '☆');
        fBtn.type = 'button';
        fBtn.title = isFav ? 'Favorilerden çıkar' : 'Favorilere ekle';
        fBtn.onclick = () => {
          if (favs.has(plan.id)) favs.delete(plan.id); else favs.add(plan.id);
          writeJson(FAVS_LS_KEY, Array.from(favs));
          render();
        };
        const dlBtn = el('button', 'dm-ap-head-cta', '📥 İndir');
        dlBtn.type = 'button';
        dlBtn.onclick = () => openSheet(plan.title, 'Word (.docx) veya PDF İndir', (box, close) => {
          const b1 = el('button', 'dm-ap-sheet-row', '📄 Word (.docx) Olarak İndir');
          b1.type = 'button'; b1.onclick = () => { close(); global.DMAnnualPlansExport?.downloadDocx(plan, meta); };
          const b2 = el('button', 'dm-ap-sheet-row', '🖨️ Yazdır / PDF Olarak Kaydet');
          b2.type = 'button'; b2.onclick = () => { close(); global.DMAnnualPlansExport?.printPlan(plan, meta); };
          const b3 = el('button', 'dm-ap-sheet-row', '⚙️ Okul / Öğretmen / Müdür Bilgilerini Düzenle');
          b3.type = 'button'; b3.onclick = () => { close(); screen = 'downloads'; render(); };
          box.append(b1, b2, b3);
        });
        right.append(fBtn, dlBtn);
      } else {
        const titleMap = {
          home: ['Diji-Medu Öğretmen Pro', '2026–2027 Yıllık Plan Rehberi'],
          schedule: ['Ders Programım & Bildirimler', 'Haftalık Hatırlatma Ayarları'],
          downloads: ['Word (.docx) & PDF Merkezi', 'Okulunuza Özel Yıllık Planlar'],
          calendar: ['2026–2027 MEB İş Takvimi', 'Resmî Tatiller & Belirli Günler'],
        }[screen] || ['Diji-Medu', 'Yıllık Planlar'];
        center.append(el('strong', '', titleMap[0]), el('span', '', titleMap[1]));

        const bellBtn = el('button', 'dm-ap-icon-btn', '🔔');
        bellBtn.type = 'button';
        bellBtn.title = 'Ders Programım & Bildirimler';
        bellBtn.onclick = () => { screen = 'schedule'; render(); };
        right.append(bellBtn);
      }

      hdr.append(backBtn, center, right);
      app.append(hdr);
    }

    // -----------------------------------------------------------------------
    // 1. HOME SCREEN (3D Papi Hero + Search + Kademe Bento + Bugünkü Derslerim)
    // -----------------------------------------------------------------------
    function renderHome(body) {
      const refPlan = byId.get('8-normal') || plans[0];
      const curW = refPlan.weeks[findWeekIndexForDate(refPlan, today)];

      // 3D Papi Hero Card
      const hero = el('div', 'dm-ap-papi-hero');
      const copy = el('div', 'dm-ap-papi-copy');
      const statusText = holidayMap.has(today)
        ? `🏖️ ${holidayMap.get(today)}`
        : (curW.isHoliday ? `🏖️ ${curW.holidayName}` : `${curW.weekNo}. Eğitim Haftası`);
      copy.append(
        el('span', 'dm-ap-hero-pill', statusText),
        el('h2', '', 'Hangi sınıfın haftasına bakıyoruz?'),
        el('p', '', `${curW.dateLabel} · ${plans.length} hazır MEB, Maarif, Seçmeli, DYK ve BEP planı`)
      );
      const hBtn = el('button', 'dm-ap-hero-btn', 'Bu Haftayı Aç →');
      hBtn.type = 'button';
      hBtn.onclick = () => openGrade(selectedGrade, selectedPlanId);
      copy.append(hBtn);

      const papiImg = document.createElement('img');
      papiImg.className = 'dm-ap-papi-img';
      papiImg.src = 'ders-vadi/papi-kitap.png';
      papiImg.alt = 'Diji-Medu 3D Papi';
      papiImg.onerror = () => { papiImg.src = 'discovery-assets/papi-merhaba.webp'; };
      hero.append(copy, papiImg);
      body.append(hero);

      // Search
      const sWrap = el('div', 'dm-ap-search-wrap');
      sWrap.append(el('span', 'dm-ap-search-ico', '🔍'));
      const sInp = el('input', 'dm-ap-search');
      sInp.type = 'search';
      sInp.placeholder = 'Ünite, kazanım, DYK veya BEP ara...';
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
        if (!hits.length) resBox.append(el('div', 'dm-ap-search-hit', 'Eşleşen plan veya ünite bulunamadı.'));
        else hits.forEach(h => {
          const b = el('button', 'dm-ap-search-hit');
          b.type = 'button';
          b.append(el('strong', '', `${h.p.grade}. Sınıf · ${h.p.typeLabel}`), el('small', '', h.sub));
          b.onclick = () => openPlanWeek(h.p.id, h.wIdx);
          resBox.append(b);
        });
        resBox.hidden = false;
      };
      sInp.oninput = () => { homeSearch = sInp.value; updateSearch(); };
      sWrap.append(sInp, resBox);
      body.append(sWrap);
      if (homeSearch.trim().length >= 2) updateSearch();

      // Kademe Filter + Bento Grade Grid
      const sh = el('div', 'dm-ap-sec-head');
      sh.append(el('h3', '', 'Sınıf Seçin'));
      const calLink = el('button', 'dm-ap-link', '📅 İş Takvimi & Tatiller →');
      calLink.type = 'button'; calLink.onclick = () => { screen = 'calendar'; render(); };
      sh.append(calLink);
      body.append(sh);

      const lp = el('div', 'dm-ap-pills');
      [['all', 'Tümü (2–12)'], ['ilkokul', 'İlkokul (2–4)'], ['ortaokul', 'Ortaokul (5–8)'], ['lise', 'Lise (9–12)']].forEach(([k, lbl]) => {
        const b = el('button', 'dm-ap-pill' + (levelFilter === k ? ' active' : ''), lbl);
        b.type = 'button'; b.onclick = () => { levelFilter = k; render(); };
        lp.append(b);
      });
      body.append(lp);

      const bento = el('div', 'dm-ap-bento');
      for (let g = 2; g <= 12; g++) {
        const gm = GRADE_META[g];
        if (levelFilter !== 'all' && gm.level !== levelFilter) continue;
        const card = el('button', 'dm-ap-grade-card');
        card.type = 'button';
        const top = el('div', 'dm-ap-grade-top');
        const num = el('span', 'dm-ap-grade-num', `${g}.`);
        num.style.color = gm.accent;
        top.append(num, el('span', 'dm-ap-grade-sinif', 'Sınıf'));

        const bot = el('div');
        bot.append(el('div', 'dm-ap-grade-sub', gm.sub));
        const br = el('div', 'dm-ap-badge-row');
        gm.badges.forEach(t => br.append(el('span', 'dm-ap-mini-badge', t)));
        bot.append(br);

        card.append(top, bot);
        card.onclick = () => openGrade(g);
        bento.append(card);
      }
      body.append(bento);

      // Quick access: Favoriler or Derslerim
      const quickItems = [];
      (prefs.schedule || []).forEach(s => {
        const p = byId.get(s.planId);
        if (p) quickItems.push({ p, label: s.label ? `${s.label} · ${p.grade}. Sınıf ${p.typeLabel}` : p.title });
      });
      favs.forEach(fid => {
        if (quickItems.some(q => q.p.id === fid)) return;
        const p = byId.get(fid);
        if (p) quickItems.push({ p, label: `★ ${p.grade}. Sınıf · ${p.typeLabel}` });
      });

      if (quickItems.length) {
        const qCard = el('div', 'dm-ap-card');
        const qh = el('div', 'dm-ap-sec-head');
        qh.append(el('h3', '', '📌 Derslerim & Favorilerim'));
        const ed = el('button', 'dm-ap-link', 'Programı Düzenle');
        ed.type = 'button'; ed.onclick = () => { screen = 'schedule'; render(); };
        qh.append(ed);
        qCard.append(qh);

        quickItems.slice(0, 5).forEach(({ p, label }) => {
          const w = p.weeks[findWeekIndexForDate(p, today)];
          const row = el('button', 'dm-ap-quick-row');
          row.type = 'button';
          const left = el('div');
          left.append(el('strong', '', label), el('small', '', `${w.weekNo ? w.weekNo + '. Hafta · ' : ''}${w.theme}`));
          row.append(left, el('span', 'dm-ap-quick-tag', 'Defter →'));
          row.onclick = () => openGrade(p.grade, p.id);
          qCard.append(row);
        });
        body.append(qCard);
      }
    }

    // -----------------------------------------------------------------------
    // 2. DETAIL SCREEN (Timeline + Always-Visible Defter + 3-Tab Guide + Papi Tip)
    // -----------------------------------------------------------------------
    function renderDetail(body) {
      const plan = byId.get(selectedPlanId) || plans[0];
      const gradePlans = plansForGrade(plan.grade);
      const weeks = plan.weeks || [];
      const curIdx = Math.max(0, Math.min(selectedWeekIdx, weeks.length - 1));
      const todayIdx = findWeekIndexForDate(plan, today);
      const week = weeks[curIdx];

      // Plan type pills
      if (gradePlans.length > 1) {
        const strip = el('div', 'dm-ap-pills');
        gradePlans.forEach(p => {
          const b = el('button', 'dm-ap-pill' + (p.id === plan.id ? ' active' : ''), p.typeLabel);
          b.type = 'button';
          b.onclick = () => {
            selectedPlanId = p.id;
            selectedWeekIdx = findWeekIndexForDate(p, today);
            render();
          };
          strip.append(b);
        });
        body.append(strip);
      }

      // Diji-Medu Timeline Week Selector
      const tl = el('div', 'dm-ap-timeline');
      const tlTop = el('div', 'dm-ap-tl-top');
      tlTop.append(el('span', 'dm-ap-tl-month', `${(week.month || '').toUpperCase()} · ${plan.academicYear}`));
      const tlAct = el('div', 'dm-ap-tl-actions');
      if (curIdx !== todayIdx) {
        const tb = el('button', 'dm-ap-tl-chip', 'Bu Hafta');
        tb.type = 'button'; tb.onclick = () => { selectedWeekIdx = todayIdx; render(); };
        tlAct.append(tb);
      }
      const jmp = el('button', 'dm-ap-tl-chip', `${curIdx + 1} / ${weeks.length} ▾`);
      jmp.type = 'button'; jmp.onclick = () => openWeekJumper(plan);
      tlAct.append(jmp);
      tlTop.append(tlAct);

      const tlMain = el('div', 'dm-ap-tl-main');
      const prev = el('button', 'dm-ap-tl-nav', '‹');
      prev.type = 'button'; prev.disabled = curIdx <= 0;
      prev.onclick = () => { selectedWeekIdx = Math.max(0, curIdx - 1); render(); };

      const mid = el('div', 'dm-ap-tl-center');
      mid.onclick = () => openWeekJumper(plan);
      const shortDate = (week.dateLabel || '').replace(/\s*202[67]/g, '');
      mid.append(
        el('strong', '', week.isHoliday ? `🏖️ ${week.holidayName || 'Tatil'}` : `${week.weekNo}. Hafta · ${shortDate}`),
        el('small', '', week.theme || '')
      );

      const next = el('button', 'dm-ap-tl-nav', '›');
      next.type = 'button'; next.disabled = curIdx >= weeks.length - 1;
      next.onclick = () => { selectedWeekIdx = Math.min(weeks.length - 1, curIdx + 1); render(); };
      tlMain.append(prev, mid, next);

      const bar = el('div', 'dm-ap-tl-bar');
      const fill = el('div', 'dm-ap-tl-fill');
      fill.style.width = `${Math.round(((curIdx + 1) / Math.max(1, weeks.length)) * 100)}%`;
      bar.append(fill);
      tl.append(tlTop, tlMain, bar);
      body.append(tl);

      if (week.isHoliday) {
        const hb = el('div', 'dm-ap-holiday-box');
        hb.append(
          el('strong', '', `🏖️ ${week.holidayName || week.theme}`),
          el('div', '', `${week.month} · ${week.dateLabel} — Resmî/ara tatil haftasıdır, ders işlenmez.`)
        );
        if (week.specialDays?.length) {
          const sp = el('div', 'dm-ap-specials');
          week.specialDays.forEach(s => sp.append(el('span', 'dm-ap-sp-chip', `★ ${s}`)));
          hb.append(sp);
        }
        body.append(hb);
        return;
      }

      // Always-Visible Defter Özeti Card
      const def = el('div', 'dm-ap-defter');
      const dh = el('div', 'dm-ap-defter-head');
      dh.append(el('span', 'dm-ap-defter-title', `✍️ SINIF DEFTERİNE YAZILACAK (${week.hours} SAAT)`));
      const cBtn = el('button', 'dm-ap-copy-btn', '📋 Kopyala');
      cBtn.type = 'button'; cBtn.onclick = () => copyText(week.notebookSummary || week.theme, cBtn);
      dh.append(cBtn);
      def.append(dh, el('p', '', week.notebookSummary || week.theme));
      if (week.holidayName || week.specialDays?.length) {
        const sp = el('div', 'dm-ap-specials');
        if (week.holidayName) sp.append(el('span', 'dm-ap-sp-chip', `⚠️ ${week.holidayName}`));
        (week.specialDays || []).forEach(s => sp.append(el('span', 'dm-ap-sp-chip', `★ ${s}`)));
        def.append(sp);
      }
      body.append(def);

      // 3-Tab Teacher Guide Card
      const gCard = el('div', 'dm-ap-card');
      const tabs = el('div', 'dm-ap-inner-tabs');
      [['outcomes', 'Kazanımlar'], ['lang', 'Kelime & Yapı'], ['tasks', 'Etkinlik & Not']].forEach(([k, l]) => {
        const b = el('button', 'dm-ap-inner-tab' + (innerTab === k ? ' active' : ''), l);
        b.type = 'button'; b.onclick = () => { innerTab = k; render(); };
        tabs.append(b);
      });
      gCard.append(tabs);

      if (innerTab === 'outcomes') {
        if (week.subThemes) {
          const st = el('div', ''); st.style.cssText = 'font-size:12.5px;color:#5d537a;margin-bottom:10px;font-weight:600';
          st.textContent = `Alt Konular: ${week.subThemes}`;
          gCard.append(st);
        }
        (week.outcomes || []).forEach(o => {
          const [code, text] = splitOutcomeCode(o);
          const item = el('div', 'dm-ap-outcome-item');
          if (code) item.append(el('span', 'dm-ap-code-tag', code));
          item.append(el('div', '', text));
          gCard.append(item);
        });
      } else if (innerTab === 'lang') {
        if (week.vocabulary) {
          gCard.append(el('span', 'dm-ap-sub-label', 'Hedef Kelimeler (Vocabulary)'));
          const vc = el('div', 'dm-ap-vocab-chips');
          week.vocabulary.split(',').map(s => s.trim()).filter(Boolean).forEach(wrd => vc.append(el('span', 'dm-ap-vchip', wrd)));
          gCard.append(vc);
        }
        if (week.grammar) {
          const gb = el('div', 'dm-ap-grammar-box');
          gb.append(el('strong', '', 'Dil Bilgisi & İfade Kalıpları'), el('div', '', week.grammar));
          gCard.append(gb);
        }
        if (!week.vocabulary && !week.grammar) gCard.append(el('div', '', 'Bu hafta genel tekrar / etkinlik haftasıdır.'));
      } else {
        if (week.activities) {
          const a = el('div', 'dm-ap-outcome-item');
          a.append(el('span', 'dm-ap-sub-label', 'Önerilen Etkinlikler & Performans Görevi'), el('div', '', week.activities));
          gCard.append(a);
        }
        if (week.assessment && week.assessment !== week.activities) {
          const s = el('div', 'dm-ap-outcome-item');
          s.append(el('span', 'dm-ap-sub-label', 'Ölçme & Değerlendirme'), el('div', '', week.assessment));
          gCard.append(s);
        }
        if (week.sels || week.values || week.literacy) {
          const m = el('div', 'dm-ap-outcome-item');
          m.append(el('span', 'dm-ap-sub-label', 'Maarif Bileşenleri (SELS · Değerler · Okuryazarlık)'));
          if (week.sels) m.append(el('div', '', `• SELS: ${week.sels}`));
          if (week.values) m.append(el('div', '', `• Değerler: ${week.values}`));
          if (week.literacy) m.append(el('div', '', `• Okuryazarlık: ${week.literacy}`));
          gCard.append(m);
        }

        // Personal Weekly Note
        const nKey = noteKey(plan.id, week.slot);
        const nLabel = el('span', 'dm-ap-sub-label', 'Kişisel Haftalık Notum');
        nLabel.style.marginTop = '12px';
        const ta = document.createElement('textarea');
        ta.className = 'dm-ap-textarea';
        ta.placeholder = 'Ör. 8/A sınıfında 2. saat işlendi, haftaya çalışma kâğıdı dağıtılacak...';
        ta.value = notes[nKey] || '';
        const nRow = el('div', 'dm-ap-btn-row');
        const saveNoteBtn = el('button', 'dm-ap-btn soft', '💾 Notu Kaydet');
        saveNoteBtn.type = 'button';
        saveNoteBtn.onclick = () => {
          const v = ta.value.trim();
          if (v) notes[nKey] = v; else delete notes[nKey];
          writeJson(NOTES_LS_KEY, notes);
          saveNoteBtn.textContent = 'Not Kaydedildi ✓';
          setTimeout(() => { if (saveNoteBtn.isConnected) saveNoteBtn.textContent = '💾 Notu Kaydet'; }, 1500);
        };
        nRow.append(saveNoteBtn);
        gCard.append(nLabel, ta, nRow);
      }
      body.append(gCard);

      // Papi Tip Row
      const tip = el('div', 'dm-ap-papi-tip');
      const tImg = document.createElement('img');
      tImg.src = 'discovery-assets/papi-merhaba.webp';
      tImg.alt = 'Papi';
      const tp = document.createElement('p');
      tp.innerHTML = '<strong>Papi İpucu:</strong> Sağ üstteki <strong>İndir</strong> butonundan okulunuza özel Word (.docx) veya PDF yıllık plan çıktısını hemen alabilirsiniz.';
      tip.append(tImg, tp);
      body.append(tip);
    }

    // -----------------------------------------------------------------------
    // 3. SCHEDULE & NOTIFICATIONS SCREEN
    // -----------------------------------------------------------------------
    function renderSchedule(body) {
      const prefCard = el('div', 'dm-ap-card');
      prefCard.append(el('h4', '', '🔔 Bildirim & Açılış Tercihleri'));

      const r1 = el('label', 'dm-ap-toggle-row');
      const r1t = el('div');
      r1t.append(el('strong', '', 'Girişte bugünkü kazanımları göster (Günde 1 kez)'), el('small', '', 'Sadece dersiniz olan günlerde açılır; “Bugün tekrar gösterme” ile kapatılır.'));
      const cbPopup = document.createElement('input');
      cbPopup.type = 'checkbox'; cbPopup.className = 'dm-ap-switch'; cbPopup.checked = !!prefs.popup_enabled;
      cbPopup.onchange = () => { prefs.popup_enabled = cbPopup.checked; };
      r1.append(r1t, cbPopup);

      const r2 = el('label', 'dm-ap-toggle-row');
      const r2t = el('div');
      r2t.append(el('strong', '', 'Ders günlerinde cihaza bildirim (Push) gönder'), el('small', '', 'Resmî tatillerde ve ara tatillerde bildirim otomatik durur.'));
      const cbPush = document.createElement('input');
      cbPush.type = 'checkbox'; cbPush.className = 'dm-ap-switch'; cbPush.checked = !!prefs.push_enabled;
      cbPush.onchange = () => { prefs.push_enabled = cbPush.checked; };
      r2.append(r2t, cbPush);

      const r3 = el('div', 'dm-ap-toggle-row');
      const r3t = el('div');
      r3t.append(el('strong', '', 'Bildirim Saati (TR)'), el('small', '', 'Tercih ettiğiniz saati seçin.'));
      const tSel = el('select', 'dm-ap-select'); tSel.style.width = '112px';
      timeOptions().forEach(t => {
        const o = document.createElement('option'); o.value = t; o.textContent = t;
        if (t === (prefs.notify_time || '08:00')) o.selected = true;
        tSel.append(o);
      });
      tSel.onchange = () => { prefs.notify_time = tSel.value; };
      r3.append(r3t, tSel);
      prefCard.append(r1, r2, r3);
      body.append(prefCard);

      // Add class
      const addCard = el('div', 'dm-ap-card');
      addCard.append(el('h4', '', '📅 Haftalık Ders Programına Ekle'));
      const fg = el('div', 'dm-ap-form-grid');
      const pSel = el('select', 'dm-ap-select');
      plans.forEach(p => {
        const o = document.createElement('option'); o.value = p.id; o.textContent = `${p.grade}. Sınıf · ${p.typeLabel}`;
        if (p.id === selectedPlanId) o.selected = true;
        pSel.append(o);
      });
      const lblInp = el('input', 'dm-ap-input');
      lblInp.type = 'text'; lblInp.placeholder = 'Şube / Etiket (ör. 8/A, 11-Dil DYK)';
      fg.append(pSel, lblInp);
      const addBtn = el('button', 'dm-ap-btn teal', '+ Programa Ekle');
      addBtn.type = 'button';
      addBtn.onclick = () => {
        const p = byId.get(pSel.value);
        if (!p) return;
        if (!Array.isArray(prefs.schedule)) prefs.schedule = [];
        prefs.schedule.push({ planId: p.id, shortTitle: `${p.grade}. Sınıf ${p.typeLabel}`, label: lblInp.value.trim(), days: [1, 3] });
        lblInp.value = ''; render();
      };
      addCard.append(fg, addBtn);
      body.append(addCard);

      (prefs.schedule || []).forEach((item, idx) => {
        const p = byId.get(item.planId);
        const c = el('div', 'dm-ap-card');
        const top = el('div', 'dm-ap-daily-item-top');
        top.append(el('strong', '', item.label ? `${item.label} · ${p ? p.grade + '. Sınıf ' + p.typeLabel : item.planId}` : (p ? p.title : item.planId)));
        const del = el('button', 'dm-ap-btn soft', 'Sil');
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

      const bRow = el('div', 'dm-ap-btn-row');
      const saveBtn = el('button', 'dm-ap-btn', '💾 Tercihleri Kaydet');
      saveBtn.type = 'button';
      const prevBtn = el('button', 'dm-ap-btn amber', '👁️ Açılış Kartını Önizle');
      prevBtn.type = 'button'; prevBtn.onclick = () => showDailyPopup(data, prefs, true);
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
      bRow.append(saveBtn, prevBtn);
      body.append(bRow, status);
    }

    // -----------------------------------------------------------------------
    // 4. DOWNLOADS SCREEN (Word .docx & Print/PDF Center)
    // -----------------------------------------------------------------------
    function renderDownloads(body) {
      const mc = el('div', 'dm-ap-card');
      mc.append(el('h4', '', '🏫 Okul & İmza Bilgileri (Tüm Çıktılara Eklenir)'));
      const fg = el('div', 'dm-ap-form-grid');
      const mk = (ph, k) => {
        const i = el('input', 'dm-ap-input'); i.type = 'text'; i.placeholder = ph; i.value = meta[k] || '';
        i.oninput = () => { meta[k] = i.value; writeJson(META_LS_KEY, meta); };
        return i;
      };
      fg.append(mk('Okul Adı', 'school'), mk('Öğretmen Adı Soyadı', 'teacher'), mk('Okul Müdürü Adı Soyadı', 'principal'), mk('Onay Tarihi (ör. 14 / 09 / 2026)', 'approvalDate'));
      mc.append(fg);
      body.append(mc);

      const strip = el('div', 'dm-ap-pills-wrap');
      for (let g = 2; g <= 12; g++) {
        const b = el('button', 'dm-ap-pill' + (g === selectedGrade ? ' active' : ''), `${g}. Sınıf`);
        b.type = 'button'; b.onclick = () => { selectedGrade = g; render(); };
        strip.append(b);
      }
      body.append(strip);

      plansForGrade(selectedGrade).forEach(p => {
        const c = el('div', 'dm-ap-card');
        c.append(el('h4', '', p.title));
        const sub = el('div', '', `${p.typeLabel} · Haftalık ${p.weeklyHours} saat · ${p.weeks.length} hafta`);
        sub.style.cssText = 'font-size:12.5px;color:#665c85;margin-bottom:8px';
        const row = el('div', 'dm-ap-btn-row');
        const b1 = el('button', 'dm-ap-btn', '📄 Word (.docx) İndir');
        b1.type = 'button'; b1.onclick = () => global.DMAnnualPlansExport?.downloadDocx(p, meta);
        const b2 = el('button', 'dm-ap-btn teal', '🖨️ Yazdır / PDF');
        b2.type = 'button'; b2.onclick = () => global.DMAnnualPlansExport?.printPlan(p, meta);
        row.append(b1, b2);
        c.append(sub, row);
        body.append(c);
      });
    }

    // -----------------------------------------------------------------------
    // 5. ACADEMIC CALENDAR & HOLIDAYS
    // -----------------------------------------------------------------------
    function renderCalendar(body) {
      const ref = byId.get('8-normal') || plans[0];
      const c = el('div', 'dm-ap-card');
      c.append(el('h4', '', '2026–2027 Resmî Tatiller & Belirli Günler'));
      ref.weeks.forEach(w => {
        if (!w.isHoliday && !w.holidayName && !(w.specialDays && w.specialDays.length)) return;
        const row = el('div', 'dm-ap-sheet-row' + (w.isHoliday ? ' hol' : ''));
        const l = el('div');
        l.append(el('strong', '', w.dateLabel), el('div', '', w.isHoliday ? `🏖️ ${w.holidayName}` : (w.holidayName || w.specialDays.join(' · '))));
        row.append(l);
        c.append(row);
      });
      body.append(c);
    }

    // -----------------------------------------------------------------------
    // FLOATING DARK-VIOLET PILL DOCK
    // -----------------------------------------------------------------------
    function renderDock() {
      const dock = el('nav', 'dm-ap-dock');
      [['home', 'Planlar', '📚'], ['detail', 'Haftam', '✨'], ['schedule', 'Program', '🔔'], ['downloads', 'İndir', '📥']].forEach(([k, l, ic]) => {
        const isAct = screen === k || (k === 'home' && screen === 'calendar');
        const b = el('button', 'dm-ap-dock-btn' + (isAct ? ' active' : ''));
        b.type = 'button';
        b.append(el('span', '', ic), el('span', '', l));
        b.onclick = () => { screen = k; render(); };
        dock.append(b);
      });
      app.append(dock);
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
      el('small', '', `${today} · ${DAY_LONG[dow - 1] || ''} — Diji-Medu Öğretmen Pro`)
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
      const cBtn = el('button', 'dm-ap-copy-btn', '📋 Kopyala');
      cBtn.type = 'button'; cBtn.onclick = () => copyText(w.notebookSummary || w.theme, cBtn);
      top.append(cBtn);
      box.append(top, el('p', '', w.notebookSummary || w.theme));
      card.append(box);
    });

    const foot = el('div', 'dm-ap-daily-foot');
    const dismissBtn = el('button', 'dm-ap-btn soft', 'Bugün tekrar gösterme');
    dismissBtn.type = 'button';
    dismissBtn.onclick = () => { try { localStorage.setItem(seenKey, '1'); } catch {} bd.remove(); };
    const openBtn = el('button', 'dm-ap-btn', 'Yıllık Planları Aç →');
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
