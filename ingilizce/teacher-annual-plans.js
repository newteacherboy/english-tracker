/* Diji-Medu Öğretmen Premium Pro — 2026-2027 İngilizce Yıllık Planlar & Haftalık Kazanımlar */
(function (global) {
  'use strict';

  const DATA_URL = 'data/annual-plans-2026-2027.json?v=20261228-1';
  const PREFS_LS_KEY = 'dm_annual_plans_prefs_v1';
  const META_LS_KEY = 'dm_annual_plans_meta_v1';
  const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const DAY_LONG = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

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

  function isoDowTR(ymd) {
    const d = new Date(ymd + 'T12:00:00Z');
    return d.getUTCDay() || 7; // 1=Pzt..7=Paz
  }

  function findWeekIndexForDate(plan, ymd) {
    const weeks = plan?.weeks || [];
    if (!weeks.length) return 0;
    for (let i = 0; i < weeks.length; i++) {
      if (ymd >= weeks[i].start && ymd <= weeks[i].end) return i;
    }
    if (ymd < weeks[0].start) return 0;
    if (ymd > weeks[weeks.length - 1].end) return weeks.length - 1;
    // Weekend between Fri and Mon: snap to next upcoming week
    for (let i = 0; i < weeks.length; i++) {
      if (weeks[i].start >= ymd) return i;
    }
    return 0;
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = 'Kopyalandı ✓';
      setTimeout(() => { if (btn.isConnected) btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove();
    cb();
  }

  function readCachedPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_LS_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      return p && typeof p === 'object' ? p : null;
    } catch { return null; }
  }

  function writeCachedPrefs(prefs) {
    try { localStorage.setItem(PREFS_LS_KEY, JSON.stringify(prefs)); } catch {}
  }

  function readSavedMeta() {
    try { return JSON.parse(localStorage.getItem(META_LS_KEY) || '{}') || {}; } catch { return {}; }
  }

  function writeSavedMeta(meta) {
    try { localStorage.setItem(META_LS_KEY, JSON.stringify(meta)); } catch {}
  }

  function timeOptions() {
    const out = [];
    for (let h = 7; h <= 21; h++) {
      for (const m of ['00', '15', '30', '45']) {
        out.push(`${String(h).padStart(2, '0')}:${m}`);
      }
    }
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

    const wrap = el('section', 'dm-ap-studio');
    wrap.append(el('p', '', '2026–2027 yıllık planları yükleniyor...'));
    root.replaceChildren(wrap);

    let data;
    try {
      data = await loadDataset();
    } catch (e) {
      if (!active()) return () => {};
      wrap.replaceChildren(el('p', 'dm-ap-status err', e.message || 'Plan verisi yüklenemedi.'));
      return () => { closed = true; };
    }
    if (!active()) return () => {};

    const plans = data.plans || [];
    const byId = new Map(plans.map(p => [p.id, p]));
    const today = todayTR();
    const holidayMap = new Map((data.holidays || []).map(h => [h.date, h.name]));

    let activeTab = 'browse'; // 'browse' | 'schedule'
    let selectedGrade = 8;
    let selectedPlanId = '8-normal';
    let selectedWeekIdx = 0;
    let tableSearch = '';
    let showAllTable = false;

    // Load saved teacher metadata (pre-fill from Materyal Kimliğim if empty)
    const meta = Object.assign({ school: '', teacher: '', principal: '', approvalDate: '14 / 09 / 2026' }, readSavedMeta());
    if (identityRequest && (!meta.school || !meta.teacher)) {
      identityRequest('get', {}).then(res => {
        const p = res?.profile || res?.identity || {};
        let changed = false;
        if (!meta.school && p.school) { meta.school = p.school; changed = true; }
        if (!meta.teacher && p.teacher) { meta.teacher = p.teacher; changed = true; }
        if (changed) { writeSavedMeta(meta); if (active()) render(); }
      }).catch(() => {});
    }

    // Load teacher schedule & notification preferences
    let prefs = Object.assign(
      { popup_enabled: false, push_enabled: false, notify_time: '08:00', schedule: [] },
      readCachedPrefs() || {}
    );

    if (request) {
      request('get', {}).then(res => {
        if (res?.ok && res.prefs) {
          prefs = Object.assign({ popup_enabled: false, push_enabled: false, notify_time: '08:00', schedule: [] }, res.prefs);
          writeCachedPrefs(prefs);
          // Default view to teacher's first scheduled plan if available
          if (prefs.schedule?.length && byId.has(prefs.schedule[0].planId)) {
            const fp = byId.get(prefs.schedule[0].planId);
            selectedGrade = fp.grade;
            selectedPlanId = fp.id;
            selectedWeekIdx = findWeekIndexForDate(fp, today);
          }
          if (active()) render();
        }
      }).catch(() => {});
    }

    // Initial week selection
    selectedWeekIdx = findWeekIndexForDate(byId.get(selectedPlanId) || plans[0], today);

    function plansForGrade(g) {
      return plans.filter(p => p.grade === g);
    }

    function selectGrade(g) {
      selectedGrade = g;
      const list = plansForGrade(g);
      if (!list.some(p => p.id === selectedPlanId) && list.length) {
        selectedPlanId = list[0].id;
      }
      selectedWeekIdx = findWeekIndexForDate(byId.get(selectedPlanId), today);
      render();
    }

    function selectPlan(pid) {
      const p = byId.get(pid);
      if (!p) return;
      selectedGrade = p.grade;
      selectedPlanId = p.id;
      selectedWeekIdx = findWeekIndexForDate(p, today);
      render();
    }

    function render() {
      if (!active()) return;
      wrap.replaceChildren();

      // Top bar
      const top = el('div', 'dm-ap-topbar');
      const backBtn = el('button', 'dm-ap-back', '← İçerik Oluştur');
      backBtn.type = 'button';
      backBtn.onclick = () => { closed = true; onBack?.(); };

      const tabs = el('div', 'dm-ap-tabs');
      const tBrowse = el('button', 'dm-ap-tab' + (activeTab === 'browse' ? ' active' : ''), '📅 Yıllık Plan & Kazanımlar');
      tBrowse.type = 'button';
      tBrowse.onclick = () => { activeTab = 'browse'; render(); };
      const tSched = el('button', 'dm-ap-tab' + (activeTab === 'schedule' ? ' active' : ''), '🔔 Ders Programım & Bildirimler');
      tSched.type = 'button';
      tSched.onclick = () => { activeTab = 'schedule'; render(); };
      tabs.append(tBrowse, tSched);
      top.append(backBtn, tabs);
      wrap.append(top);

      // Hero
      const hero = el('div', 'dm-ap-hero');
      const hLeft = el('div');
      hLeft.append(
        el('h2', '', '2026–2027 İngilizce Yıllık Planlar & Haftalık Kazanımlar'),
        el('p', '', '2–12. sınıf MEB, Türkiye Yüzyılı Maarif Modeli, Seçmeli, DYK (1 Eylül / 14 Eylül) ve BEP planları — defter özeti, Word/PDF indirme ve ders günü bildirimleri.')
      );
      const todayBadge = holidayMap.has(today)
        ? `🏖️ Bugün: ${holidayMap.get(today)}`
        : `📆 2026–2027 · ${plans.length} Hazır Plan`;
      hero.append(hLeft, el('span', 'dm-ap-hero-badge', todayBadge));
      wrap.append(hero);

      if (activeTab === 'browse') renderBrowse();
      else renderSchedule();
    }

    function renderBrowse() {
      const plan = byId.get(selectedPlanId) || plans[0];
      const weeks = plan.weeks || [];
      const curIdx = Math.max(0, Math.min(selectedWeekIdx, weeks.length - 1));
      const week = weeks[curIdx];
      const todayWeekIdx = findWeekIndexForDate(plan, today);

      // Selector card
      const selCard = el('div', 'dm-ap-card');
      selCard.append(el('span', 'dm-ap-label', '1. Sınıf Seçin (2–12. Sınıf)'));
      const gRow = el('div', 'dm-ap-grades');
      for (let g = 2; g <= 12; g++) {
        const b = el('button', 'dm-ap-pill' + (g === selectedGrade ? ' active' : ''), `${g}. Sınıf`);
        b.type = 'button';
        b.onclick = () => selectGrade(g);
        gRow.append(b);
      }
      selCard.append(gRow);

      selCard.append(el('span', 'dm-ap-label', '2. Plan Türü Seçin'));
      const tRow = el('div', 'dm-ap-types');
      for (const p of plansForGrade(selectedGrade)) {
        const b = el('button', 'dm-ap-type-pill' + (p.id === plan.id ? ' active' : ''), `${p.typeLabel} (${p.weeklyHours} saat)`);
        b.type = 'button';
        b.onclick = () => selectPlan(p.id);
        tRow.append(b);
      }
      selCard.append(tRow);
      wrap.append(selCard);

      // Week Navigator
      const nav = el('div', 'dm-ap-week-nav');
      const left = el('div', 'dm-ap-week-nav-left');

      const prevBtn = el('button', 'dm-ap-btn', '← Önceki Hafta');
      prevBtn.type = 'button';
      prevBtn.disabled = curIdx <= 0;
      prevBtn.onclick = () => { selectedWeekIdx = Math.max(0, curIdx - 1); render(); };

      const weekSel = el('select', 'dm-ap-select');
      weeks.forEach((w, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        const prefix = w.isHoliday ? '🏖️ TATİL' : `${w.weekNo}. Hafta`;
        opt.textContent = `${prefix} · ${w.dateLabel} — ${(w.theme || '').slice(0, 44)}`;
        if (i === curIdx) opt.selected = true;
        weekSel.append(opt);
      });
      weekSel.onchange = () => { selectedWeekIdx = Number(weekSel.value) || 0; render(); };

      const nextBtn = el('button', 'dm-ap-btn', 'Sonraki Hafta →');
      nextBtn.type = 'button';
      nextBtn.disabled = curIdx >= weeks.length - 1;
      nextBtn.onclick = () => { selectedWeekIdx = Math.min(weeks.length - 1, curIdx + 1); render(); };

      left.append(prevBtn, weekSel, nextBtn);

      const todayBtn = el('button', 'dm-ap-btn dm-ap-btn-primary', 'Bu Haftaya Dön');
      todayBtn.type = 'button';
      todayBtn.onclick = () => { selectedWeekIdx = todayWeekIdx; render(); };
      nav.append(left, todayBtn);
      wrap.append(nav);

      // Current Week Content
      if (week.isHoliday) {
        const hol = el('div', 'dm-ap-holiday-banner');
        hol.append(
          el('strong', '', `🏖️ ${week.holidayName || week.theme}`),
          el('div', '', `${week.month} · ${week.dateLabel} — Bu hafta resmî/ara tatil kapsamındadır, ders işlenmez.`)
        );
        if (week.specialDays?.length) {
          const sr = el('div', 'dm-ap-special-row');
          week.specialDays.forEach(sd => sr.append(el('span', 'dm-ap-chip', `★ ${sd}`)));
          hol.append(sr);
        }
        wrap.append(hol);
      } else {
        // Notebook summary card (Deftere Yazılacak Kazanım)
        const nb = el('div', 'dm-ap-notebook');
        const nbHead = el('div', 'dm-ap-notebook-head');
        nbHead.append(el('span', 'dm-ap-notebook-title', `✍️ Sınıf Defterine Yazılacak Kazanım (${week.weekNo}. Hafta · ${week.dateLabel})`));
        const copyBtn = el('button', 'dm-ap-btn dm-ap-btn-emerald', '📋 Defter Metnini Kopyala');
        copyBtn.type = 'button';
        copyBtn.onclick = () => copyText(week.notebookSummary || week.theme, copyBtn);
        nbHead.append(copyBtn);
        nb.append(nbHead, el('p', 'dm-ap-notebook-text', week.notebookSummary || week.theme));

        if (week.holidayName || (week.specialDays && week.specialDays.length)) {
          const sr = el('div', 'dm-ap-special-row');
          if (week.holidayName) sr.append(el('span', 'dm-ap-chip', `⚠️ ${week.holidayName}`));
          (week.specialDays || []).forEach(sd => sr.append(el('span', 'dm-ap-chip', `★ ${sd}`)));
          nb.append(sr);
        }
        wrap.append(nb);

        // 2-column Week Details
        const grid = el('div', 'dm-ap-grid');

        const leftCol = el('div', 'dm-ap-card');
        leftCol.append(el('h3', '', `${week.theme}`));
        if (week.subThemes) {
          const subChip = el('div', 'dm-ap-special-row');
          subChip.append(el('span', 'dm-ap-chip dm-ap-chip-info', `Alt Konular: ${week.subThemes}`));
          subChip.append(el('span', 'dm-ap-chip dm-ap-chip-info', `${week.hours} Ders Saati`));
          leftCol.append(subChip);
        }
        const outHead = el('span', 'dm-ap-label', 'Haftalık Kazanımlar / Öğrenme Çıktıları');
        outHead.style.marginTop = '12px';
        leftCol.append(outHead);
        const ul = el('ul', 'dm-ap-outcomes');
        (week.outcomes || []).forEach(o => ul.append(el('li', '', o)));
        leftCol.append(ul);

        const rightCol = el('div', 'dm-ap-card');
        rightCol.append(el('h3', '', 'Öğretmen Rehberi & Ders İçeriği'));
        const addKv = (k, v) => {
          if (!v) return;
          const kv = el('div', 'dm-ap-kv');
          kv.append(el('strong', '', k), el('p', '', v));
          rightCol.append(kv);
        };
        addKv('🎯 Hedef Kelimeler (Vocabulary)', week.vocabulary);
        addKv('📐 Dil Bilgisi & İfade Kalıpları', week.grammar);
        addKv('🧩 Önerilen Etkinlikler & Performans Görevi', week.activities);
        if (week.assessment && week.assessment !== week.activities) addKv('✅ Ölçme ve Değerlendirme', week.assessment);
        if (week.sels) addKv('🌱 Sosyal-Duygusal Öğrenme (SELS)', week.sels);
        if (week.values) addKv('💎 Değerler (Values)', week.values);
        if (week.literacy) addKv('📚 Okuryazarlık Becerileri (Literacy)', week.literacy);

        grid.append(leftCol, rightCol);
        wrap.append(grid);
      }

      // Export & Customization Card (Word .docx & Print/PDF)
      const exp = el('div', 'dm-ap-export-box');
      exp.append(
        el('strong', '', `📥 Yıllık Planı İndir / Yazdır — ${plan.title}`),
        el('div', '', 'Bilgilerinizi doldurup okulunuza özel Word (.docx) veya PDF çıktısını hemen indirebilirsiniz.')
      );
      const fields = el('div', 'dm-ap-export-fields');
      const mkField = (placeholder, key) => {
        const inp = el('input', 'dm-ap-input');
        inp.type = 'text';
        inp.placeholder = placeholder;
        inp.value = meta[key] || '';
        inp.oninput = () => { meta[key] = inp.value; writeSavedMeta(meta); };
        return inp;
      };
      fields.append(
        mkField('Okul Adı (ör. Cumhuriyet Ortaokulu)', 'school'),
        mkField('Öğretmen Adı Soyadı', 'teacher'),
        mkField('Okul Müdürü Adı Soyadı', 'principal')
      );
      exp.append(fields);

      const expActions = el('div', 'dm-ap-export-actions');
      const docxBtn = el('button', 'dm-ap-btn dm-ap-btn-primary', '📄 Word (.docx) İndir');
      docxBtn.type = 'button';
      docxBtn.onclick = () => {
        if (global.DMAnnualPlansExport?.downloadDocx) {
          global.DMAnnualPlansExport.downloadDocx(plan, meta);
        }
      };
      const printBtn = el('button', 'dm-ap-btn dm-ap-btn-emerald', '🖨️ Yazdır / PDF Kaydet');
      printBtn.type = 'button';
      printBtn.onclick = () => {
        if (global.DMAnnualPlansExport?.printPlan) {
          global.DMAnnualPlansExport.printPlan(plan, meta);
        }
      };
      const toggleTblBtn = el('button', 'dm-ap-btn', showAllTable ? '▲ Tüm Yıl Tablosunu Gizle' : `📋 Tüm Yıllık Plan Tablosunu Göster (${weeks.length} Satır)`);
      toggleTblBtn.type = 'button';
      toggleTblBtn.onclick = () => { showAllTable = !showAllTable; render(); };

      expActions.append(docxBtn, printBtn, toggleTblBtn);
      exp.append(expActions);
      wrap.append(exp);

      // Full year table (collapsible + searchable)
      if (showAllTable) {
        const tblCard = el('div', 'dm-ap-card');
        const searchInp = el('input', 'dm-ap-input');
        searchInp.type = 'search';
        searchInp.placeholder = 'Ünite, tema, kazanım veya tarih ara...';
        searchInp.value = tableSearch;
        searchInp.oninput = () => { tableSearch = searchInp.value; renderTableBody(); };
        tblCard.append(searchInp);

        const tWrap = el('div', 'dm-ap-table-wrap');
        const tbl = el('table', 'dm-ap-table');
        tbl.innerHTML = '<thead><tr><th>Hafta / Tarih</th><th>Saat</th><th>Ünite / Tema</th><th>Defter Özeti & Özel Günler</th></tr></thead>';
        const tbody = document.createElement('tbody');
        tbl.append(tbody);
        tWrap.append(tbl);
        tblCard.append(tWrap);
        wrap.append(tblCard);

        const renderTableBody = () => {
          tbody.replaceChildren();
          const q = tableSearch.trim().toLowerCase();
          weeks.forEach((w, i) => {
            const hay = `${w.month} ${w.dateLabel} ${w.theme} ${w.subThemes} ${w.notebookSummary} ${(w.specialDays || []).join(' ')}`.toLowerCase();
            if (q && !hay.includes(q)) return;
            const tr = document.createElement('tr');
            if (w.isHoliday) tr.className = 'is-holiday';
            else if (i === curIdx) tr.className = 'is-current';
            tr.style.cursor = 'pointer';
            tr.onclick = () => { selectedWeekIdx = i; render(); wrap.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

            const td1 = el('td', '', `${w.weekNo ? w.weekNo + '. Hafta · ' : ''}${w.dateLabel}`);
            const td2 = el('td', '', String(w.hours || 0));
            const td3 = el('td', '', w.theme || '');
            const td4 = el('td', '', w.notebookSummary + (w.specialDays?.length ? ` ★ ${w.specialDays.join(', ')}` : ''));
            tr.append(td1, td2, td3, td4);
            tbody.append(tr);
          });
        };
        renderTableBody();
      }
    }

    function renderSchedule() {
      const card = el('div', 'dm-ap-card');
      card.append(
        el('h3', '', '🔔 Ders Günü Bildirimleri & Açılış Ekranı Tercihleri'),
        el('p', '', 'Dersiniz olan günleri ve tercih ettiğiniz bildirim saatini seçin. Resmî tatillerde ve ara tatillerde bildirim gönderilmez.')
      );

      // Opt-in daily popup toggle
      const r1 = el('label', 'dm-ap-toggle-row');
      const r1Text = el('div');
      r1Text.append(
        el('strong', '', 'Uygulamaya girince bugünkü kazanımları göster (Günde 1 kez)'),
        el('small', '', 'Sadece dersiniz olan günlerde, uygulamayı ilk açtığınızda “Bugün Deftere Yazılacak Kazanımlar” kartı açılır. “Bugün tekrar gösterme” ile kapatabilirsiniz.')
      );
      const cbPopup = document.createElement('input');
      cbPopup.type = 'checkbox';
      cbPopup.className = 'dm-ap-switch';
      cbPopup.checked = !!prefs.popup_enabled;
      cbPopup.onchange = () => { prefs.popup_enabled = cbPopup.checked; };
      r1.append(r1Text, cbPopup);
      card.append(r1);

      // Push notification toggle
      const r2 = el('label', 'dm-ap-toggle-row');
      const r2Text = el('div');
      r2Text.append(
        el('strong', '', 'Ders günlerinde cihaza bildirim (Push) gönder'),
        el('small', '', 'Mobil uygulamada bildirim izni verdiyseniz seçtiğiniz saatte o günkü sınıflarınızın defter kazanımı bildirimi gelir.')
      );
      const cbPush = document.createElement('input');
      cbPush.type = 'checkbox';
      cbPush.className = 'dm-ap-switch';
      cbPush.checked = !!prefs.push_enabled;
      cbPush.onchange = () => { prefs.push_enabled = cbPush.checked; };
      r2.append(r2Text, cbPush);
      card.append(r2);

      // Preferred notification time picker
      const r3 = el('div', 'dm-ap-toggle-row');
      const r3Text = el('div');
      r3Text.append(
        el('strong', '', 'Tercih Ettiğiniz Bildirim Saati (Türkiye Saati)'),
        el('small', '', 'Ders günlerinde cihaz bildiriminin gönderileceği saati seçin.')
      );
      const timeSel = el('select', 'dm-ap-select');
      for (const t of timeOptions()) {
        const o = document.createElement('option');
        o.value = t;
        o.textContent = t;
        if (t === (prefs.notify_time || '08:00')) o.selected = true;
        timeSel.append(o);
      }
      timeSel.onchange = () => { prefs.notify_time = timeSel.value; };
      r3.append(r3Text, timeSel);
      card.append(r3);

      // Schedule list
      const schedTitle = el('h3', '', '📅 Haftalık Ders Programım');
      schedTitle.style.marginTop = '16px';
      card.append(schedTitle);

      if (!Array.isArray(prefs.schedule)) prefs.schedule = [];

      // Add new class form
      const addBox = el('div', 'dm-ap-export-box');
      addBox.append(el('span', 'dm-ap-label', 'Yeni Ders / Sınıf Ekle'));
      const addGrid = el('div', 'dm-ap-export-fields');

      const planSel = el('select', 'dm-ap-select');
      plans.forEach(p => {
        const o = document.createElement('option');
        o.value = p.id;
        o.textContent = `${p.grade}. Sınıf · ${p.typeLabel}`;
        if (p.id === selectedPlanId) o.selected = true;
        planSel.append(o);
      });

      const labelInp = el('input', 'dm-ap-input');
      labelInp.type = 'text';
      labelInp.placeholder = 'Şube / Etiket (ör. 8/A, 11-Dil DYK)';

      const addBtn = el('button', 'dm-ap-btn dm-ap-btn-emerald', '+ Programa Ekle');
      addBtn.type = 'button';
      addBtn.onclick = () => {
        const p = byId.get(planSel.value);
        if (!p) return;
        prefs.schedule.push({
          planId: p.id,
          shortTitle: `${p.grade}. Sınıf ${p.typeLabel}`,
          label: labelInp.value.trim(),
          days: [1, 3], // Default Pzt, Çar — teacher toggles easily below
        });
        labelInp.value = '';
        render();
      };
      addGrid.append(planSel, labelInp, addBtn);
      addBox.append(addGrid);
      card.append(addBox);

      // Existing scheduled items
      if (!prefs.schedule.length) {
        card.append(el('p', '', 'Henüz ders eklemediniz. Yukarıdan sınıf ve plan seçip “+ Programa Ekle” butonuna tıklayın.'));
      } else {
        prefs.schedule.forEach((item, idx) => {
          const row = el('div', 'dm-ap-sched-item');
          const info = el('div');
          const p = byId.get(item.planId);
          info.append(
            el('strong', '', item.label ? `${item.label} — ${p ? p.grade + '. Sınıf ' + p.typeLabel : item.planId}` : (p ? p.title : item.planId)),
            el('div', '', 'Dersin olduğu günleri seçin:')
          );

          const daysBox = el('div', 'dm-ap-days');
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
            daysBox.append(db);
          });

          const delBtn = el('button', 'dm-ap-btn', 'Sil');
          delBtn.type = 'button';
          delBtn.onclick = () => { prefs.schedule.splice(idx, 1); render(); };

          row.append(info, daysBox, delBtn);
          card.append(row);
        });
      }

      // Save & Preview row
      const actions = el('div', 'dm-ap-export-actions');
      actions.style.marginTop = '14px';
      const saveBtn = el('button', 'dm-ap-btn dm-ap-btn-primary', '💾 Tercihleri Kaydet');
      saveBtn.type = 'button';
      const status = el('span', 'dm-ap-status', '');

      saveBtn.onclick = async () => {
        saveBtn.disabled = true;
        status.className = 'dm-ap-status';
        status.textContent = 'Kaydediliyor...';
        writeCachedPrefs(prefs);
        try {
          if (request) {
            const res = await request('save', prefs);
            if (!res?.ok) throw Error(res?.error || 'Kaydedilemedi.');
            if (res.prefs) { prefs = res.prefs; writeCachedPrefs(prefs); }
          }
          status.textContent = 'Kaydedildi ✓ Ders günlerinde tercihleriniz geçerli olacak.';
        } catch (e) {
          status.className = 'dm-ap-status err';
          status.textContent = 'Yerel olarak kaydedildi, sunucu eşitlemesi başarısız: ' + (e.message || '');
        } finally {
          saveBtn.disabled = false;
        }
      };

      const previewBtn = el('button', 'dm-ap-btn dm-ap-btn-amber', '👁️ Bugünkü Açılış Kartını Önizle');
      previewBtn.type = 'button';
      previewBtn.onclick = () => showDailyPopup(data, prefs, true);

      actions.append(saveBtn, previewBtn, status);
      card.append(actions);
      wrap.append(card);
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

    // Mark shown for today once opened (unless preview)
    if (!forcePreview) {
      try { localStorage.setItem(seenKey, '1'); } catch {}
    }

    const backdrop = el('div', 'dm-ap-daily-backdrop');
    const card = el('div', 'dm-ap-daily-card');

    const head = el('div', 'dm-ap-daily-head');
    const hLeft = el('div');
    hLeft.append(
      el('h3', '', '📅 Bugün Deftere Yazılacak Kazanımlar'),
      el('small', '', `${today} · ${DAY_LONG[dow - 1] || ''} — Diji-Medu Öğretmen Premium Pro`)
    );
    const closeX = el('button', 'dm-ap-btn', '✕');
    closeX.type = 'button';
    closeX.onclick = () => backdrop.remove();
    head.append(hLeft, closeX);
    card.append(head);

    todayClasses.forEach(item => {
      const plan = byId.get(item.planId);
      const wIdx = findWeekIndexForDate(plan, today);
      const w = plan.weeks[wIdx];
      const box = el('div', 'dm-ap-daily-item');
      const top = el('div', 'dm-ap-daily-item-top');
      const label = item.label ? `${item.label} · ${plan.grade}. Sınıf ${plan.typeLabel}` : plan.title;
      top.append(el('strong', '', `${label} (${w.weekNo ? w.weekNo + '. Hafta' : 'Tatil'})`));
      const cBtn = el('button', 'dm-ap-btn dm-ap-btn-emerald', '📋 Kopyala');
      cBtn.type = 'button';
      cBtn.onclick = () => copyText(w.notebookSummary || w.theme, cBtn);
      top.append(cBtn);
      box.append(top, el('p', '', w.notebookSummary || w.theme));
      card.append(box);
    });

    const foot = el('div', 'dm-ap-daily-foot');
    const dismissBtn = el('button', 'dm-ap-btn', 'Bugün tekrar gösterme');
    dismissBtn.type = 'button';
    dismissBtn.onclick = () => {
      try { localStorage.setItem(seenKey, '1'); } catch {}
      backdrop.remove();
    };
    const openBtn = el('button', 'dm-ap-btn dm-ap-btn-primary', 'Yıllık Planları Aç →');
    openBtn.type = 'button';
    openBtn.onclick = () => {
      backdrop.remove();
      if (typeof global.dmOpenAnnualPlans === 'function') global.dmOpenAnnualPlans();
    };
    foot.append(dismissBtn, openBtn);
    card.append(foot);

    backdrop.append(card);
    backdrop.onclick = e => { if (e.target === backdrop) backdrop.remove(); };
    document.body.append(backdrop);
  }

  global.DMAnnualPlansDailyCheck = async function () {
    const prefs = readCachedPrefs();
    if (!prefs || !prefs.popup_enabled || !Array.isArray(prefs.schedule) || !prefs.schedule.length) return;
    const today = todayTR();
    if (localStorage.getItem('dm_annual_daily_seen_' + today) === '1') return;
    const dow = isoDowTR(today);
    const hasToday = prefs.schedule.some(item => Array.isArray(item.days) && item.days.includes(dow));
    if (!hasToday) return;
    try {
      const data = await loadDataset();
      showDailyPopup(data, prefs, false);
    } catch {}
  };
})(typeof window !== 'undefined' ? window : globalThis);
