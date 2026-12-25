// UI validation only; the authenticated server remains authoritative.
function dmHomeworkValidate(p, today) {
  const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
  if (!p.label?.trim() || p.label.trim().length > 120 || !p.grade || !p.branch) return "Sınıfı ve program adını kontrol edin.";
  if (!["rotate", "weak", "annual"].includes(p.mode) || !p.topics?.some(Boolean)) return "En az bir konu seçin.";
  if (p.mode === "annual" && !p.code) return "Yıllık plan seçin.";
  if (!validDate(p.start) || !validDate(p.end) || p.start > p.end || p.end < today) return "Geçerli bir başlangıç ve bitiş tarihi seçin.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time || "") || p.time > "23:55") return "Geçerli bir Türkiye saati seçin.";
  if (!Number.isInteger(p.duration) || p.duration < 1 || p.duration > 30) return "Teslim süresi 1–30 gün olmalı.";
  if (!p.days?.length || p.days.some(d => !Number.isInteger(d) || d < 1 || d > 7)) return "En az bir gönderim günü seçin.";
  if (p.holidays?.some(d => !validDate(d))) return "Tatil tarihlerini YYYY-AA-GG biçiminde girin.";
  if (p.remind && p.duration < 2) return "Hatırlatma için teslim süresi en az 2 gün olmalı.";
  const first = p.start > today ? p.start : today;
  const stop = new Date(p.end).getTime();
  const excluded = new Set(p.holidays || []);
  let possible = false;
  // Stop early once an eligible weekday is found; bound the scan by the selected period.
  for (let t = new Date(first).getTime(); t <= stop; t += 86400000) {
    const d = new Date(t);
    if (p.days.includes(d.getUTCDay() || 7) && !excluded.has(d.toISOString().slice(0, 10))) { possible = true; break; }
  }
  if (!possible) return "Seçili tarih aralığında tatil dışında gönderim günü bulunmuyor.";
  return "";
}
window.DMHomeworkStudio = function (root, { request, onBack, isOwner }) {
  let closed = false,
    busy = false;
  const active = () => !closed && isOwner();
  const el = (tag, value) => {
    const n = document.createElement(tag);
    if (value != null) n.textContent = value;
    return n;
  };
  const page = el("section"),
    notice = el("div"),
    body = el("div");
  page.className = "dm-studio";
  const style = el(
    "style",
    `.dm-studio{padding:clamp(12px,2.5vw,28px);overflow:auto;max-height:80dvh;max-width:100%;color:#19304a;background:#f3f6fb;border-radius:18px;font:inherit}
 .dm-studio *{box-sizing:border-box}
 .dm-studio :is(input:not([type=checkbox]),select){display:block;width:100%;min-width:0;padding:11px;background:#fff;border:1px solid #bccadd;color:#19304a;border-radius:9px;font:inherit}
 .dm-studio label{display:block;margin:7px 0;font-weight:600;font-size:14px;min-width:0}
 .dm-studio article,.dm-studio form,.dm-studio .panel{padding:clamp(12px,2vw,20px);background:white;border:1px solid #dce5ef;border-radius:14px;margin:10px 0;overflow-wrap:anywhere}
 .dm-studio button{border:1px solid transparent;padding:10px 14px;border-radius:9px;background:#176550;color:white;font-weight:700;margin:4px 6px 4px 0;cursor:pointer;font:inherit;font-weight:700}
 .dm-studio button.secondary{background:#fff;color:#234865;border-color:#c6d6e4}
 .dm-studio button.danger{background:#fff;color:#a53637;border-color:#ecd1d1}
 .dm-studio button:disabled{opacity:.55;cursor:not-allowed}.dm-studio :is(button,input,select,summary):focus-visible{outline:3px solid #60a5fa;outline-offset:2px}
 .dm-studio .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:10px}
 .dm-studio small{display:block;color:#52667b;line-height:1.5}.dm-studio h2{margin:8px 0;font-size:clamp(23px,3vw,32px)}.dm-studio h3{margin:6px 0 12px;font-size:17px}
 .dm-studio .hero{background:#143751;color:white;padding:20px;border-radius:14px;margin:12px 0}.dm-studio .hero p{color:#d6e6ef;margin:8px 0 0;line-height:1.5}
 .dm-studio .stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0}.dm-studio .stat{background:white;border:1px solid #dce5ef;border-radius:12px;padding:12px;min-width:0}.dm-studio .stat strong{display:block;font-size:25px;color:#143751}
 .dm-studio details>summary{padding:14px 16px;background:#e1eee9;color:#125645;border-radius:12px;font-weight:700;cursor:pointer}
 .dm-studio .block{padding:14px 0;border-top:1px solid #e4ebf2;margin-top:12px}.dm-studio .days{display:flex;gap:6px;flex-wrap:wrap}.dm-studio .days label{padding:7px 9px;border:1px solid #ccd9e6;border-radius:8px;margin:0}.dm-studio input[type=checkbox]{accent-color:#176550;margin:0 6px;vertical-align:middle}
 .dm-studio .topicrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:7px 0;border-bottom:1px solid #e4ebf2}.dm-studio .topicrow span{flex:1;min-width:140px}.dm-studio .topicrow button{padding:6px 10px}
 .dm-studio .runstate{display:inline-block;font-size:12px;font-weight:700;padding:4px 8px;border-radius:12px;background:#e1eee9;color:#125645;margin:4px 0}
 .dm-studio .runstate.pending{background:#fff0cf;color:#845600}.dm-studio .runstate.muted{background:#e8edf2;color:#455a6c}
 .dm-studio .preview{background:#edf5f1;border:1px solid #d4e7dc;padding:14px;border-radius:12px;margin:12px 0;line-height:1.5}
 .dm-studio [role=status]:not(:empty){background:#fff2d8;border-radius:10px;padding:12px;margin:10px 0;color:#735018}
 @media(max-width:420px){.dm-studio .stats{gap:5px}.dm-studio .stat{padding:8px}.dm-studio .stat small{font-size:11px}.dm-studio .stat strong{font-size:20px}}
`,
  );
  const button = (label, fn) => {
    let b = el("button", label);
    b.type = "button";
    b.onclick = () => { if (active() && (!busy || label.startsWith("‹"))) fn(); };
    if (/^(‹|Yenile|Düzenle|Vazgeç|Duraklat|↑|↓|Kaldır)/.test(label)) b.className = "secondary";
    if (label === "Atla") b.className = "danger";
    return b;
  };
  function field(parent, label, n) {
    let l = el("label", label + " ");
    l.append(n);
    parent.append(l);
    return n;
  }
  function input(parent, label, type, value) {
    let n = el("input");
    n.type = type;
    n.value = value;
    return field(parent, label, n);
  }
  function select(parent, label, options) {
    let n = el("select");
    for (let [val, text] of options) n.add(new Option(text, val));
    return field(parent, label, n);
  }
  notice.role = "status";
  page.append(
    style,
    button("‹ İçerik Oluştur", onBack),
    (() => { const hero = el("header"); hero.className = "hero"; hero.append(el("h2", "Akıllı Otomatik Ödev"), el("p", "Sınıfını seç, konu ve günleri planla, gönderimleri tek ekrandan takip et.")); return hero; })(),
    notice,
    body,
  );
  root.replaceChildren(page);
  async function run(op = "list", data = {}) {
    if (!active() || busy) return;
    busy = true;
    body.querySelectorAll("button").forEach(b => b.disabled = true);
    notice.textContent = "Yükleniyor…";
    let saved = false;
    try {
      if (op !== "list") { await request(op, data); saved = true; }
      if (!active()) return;
      let state = await request("list");
      if (!active()) return;
      notice.textContent = ({list:"",approve:"Gönderim onayı kaydedildi.",cancel:"Gönderim atlandı.",pause:"Program duraklatıldı.",resume:"Program yeniden etkinleştirildi."})[op] ?? "Program kaydedildi.";
      render(state);
      page.scrollTop = 0;
    } catch (e) {
      if (active()) {
        notice.textContent = saved ? "İşlem kaydedildi ancak liste güncellenemedi. Yenile ile kontrol edin; işlemi tekrar göndermeyin." :
          {
            premium: "Yıllık Öğretmen Premium Pro üyeliği gerekiyor.",
            invalid: "Sınıf, tarih ve konu seçimlerini kontrol et.",
            expired: "Onay süresi doldu veya program duraklatıldı.",
          }[e.message] ||
          "İşlem tamamlanamadı. Oturumu ve bağlantıyı kontrol et.";
        page.scrollTop = 0;
      }
    } finally {
      busy = false;
      if (active()) body.querySelectorAll("button").forEach(b => b.disabled = false);
    }
  }
  function render(state, editing = null) {
    const { classes, catalog, annual, plans, runs, today } = state;
    body.replaceChildren();
    const stats = el("div"); stats.className = "stats";
    for (const [value, title] of [[(plans || []).filter(p => p.enabled).length, "Aktif program"], [(runs || []).filter(r => r.state === "pending").length, "Onay bekliyor"], [(runs || []).filter(r => r.state === "sent").length, "Gönderilen çalışma"]]) {
      const stat = el("div"); stat.className = "stat"; stat.append(el("strong", value), el("small", title)); stats.append(stat);
    }
    body.append(stats);
    const dashboard = el("div");
    dashboard.append(el("h3", "Gönderim takibi"), button("Yenile", () => run()));
    if (!runs?.length) dashboard.append(el("small", "Henüz gönderim kaydı yok."));
    body.append(dashboard);
    for (const r of runs || []) {
      let card = el("article");
      card.append(
        el("strong", r.label + " · " + r.day),
        el("p", r.summary || "Uygun öğrenci veya konu bulunamadı."),
      );
      const status = el("span", ({pending:"Onay bekliyor",sent:"Gönderildi",expired:"Süresi doldu",cancelled:"Atlandı",empty:"Uygun içerik yok"})[r.state] || r.state);
      status.className = "runstate " + (r.state === "pending" ? "pending" : r.state === "sent" ? "" : "muted");
      card.append(status);
      if (r.state === "pending")
        for (const [op, label] of [
          ["approve", "Onayla ve gönder"],
          ["cancel", "Atla"],
        ])
          card.append(
            button(label, () => { if (confirm(op === "approve" ? "Bu ödevi öğrencilere göndermek istiyor musunuz?" : "Bu gönderimi atlamak istiyor musunuz?")) run(op, { id: r.plan, day: r.day, key: r.created_key }); }),
          );
      else
        card.append(
          el(
            "small",
            {
              sent: r.done + " / " + r.total + " tamamlandı",
              expired: "Onay süresi doldu",
              cancelled: "Atlandı",
              empty: "Gönderilmedi",
            }[r.state],
          ),
        );
      dashboard.append(card);
    }
    dashboard.append(el("h3", "Programlarım"));
    if (!plans?.length) dashboard.append(el("small", "Henüz program yok. Yeni program oluşturarak başlayın."));
    for (const p of plans || []) {
      let card = el("article");
      card.append(
        el("strong", p.grade + "-" + p.branch + " · " + p.label),
        el(
          "small",
          p.starts +
            " – " +
            p.ends +
            " · " +
            p.at_time +
            " · " +
            (p.approval ? "Önce onay" : "Onaysız otomatik"),
        ),
        button("Düzenle", () => {
          render(state, p);
          page.scrollTop = 0;
        }),
        button(p.enabled ? "Duraklat" : "Devam et", () => {
          if (p.enabled || confirm("Program yeniden etkinleşecek. Ayarlarına göre ödev gönderilebilir. Devam edilsin mi?")) run(p.enabled ? "pause" : "resume", { id: p.id });
        }),
      );
      const status = el("span", p.enabled ? "Aktif" : "Duraklatıldı"); status.className = "runstate " + (p.enabled ? "" : "muted"); card.prepend(status); card.style.display = "block";
      dashboard.append(card);
    }
    if (!classes?.length || !catalog?.length) {
      body.append(
        el("p", "Önce öğrencisi olan bir sınıf ve aktif ders gerekiyor."),
      );
      return;
    }
    let f = el("form"),
      grid = el("div");
    grid.className = "fields";
    if (editing) stats.after(f);
    else {
      const details = el("details");
      details.open = !plans?.length;
      details.append(el("summary", "Yeni ödev programı oluştur"), f);
      stats.after(details);
    }
    f.append(el("h3", editing ? "Programı düzenle" : "Sınıf ve program"), grid);
    if (editing)
      f.append(
        el(
          "small",
          "Gönderilen ödevler korunur. Bekleyen onay yeniden hazırlanır.",
        ),
        button("Vazgeç", () => render(state)),
      );
    let group = select(
        grid,
        "Sınıf",
        classes.map((c, i) => [i, c.grade + " / " + c.branch]),
      ),
      label = input(grid, "Tema veya ödev adı", "text", "Haftalık tekrar");
    label.required = true;
    label.maxLength = 120;
    let mode = select(grid, "Konu seçimi", [
      ["rotate", "Seçtiğim sırayla"],
      ["weak", "Son testteki eksiklere göre"],
      ["annual", "Yıllık plana göre"],
    ]);
    const timing = el("div"); timing.className = "block"; timing.append(el("h3", "Gönderim takvimi")); const dates = el("div"); dates.className = "fields"; timing.append(dates); f.append(timing);
    let start = input(dates, "İlk haftanın başlangıcı", "date", today),
      end = input(
        dates,
        "Son gün",
        "date",
        new Date(Date.parse(today) + 28 * 86400000).toISOString().slice(0, 10),
      ),
      time = input(dates, "Türkiye saati", "time", "16:00"),
      duration = input(dates, "Teslim süresi (gün)", "number", 3);
    duration.min = 1;
    duration.max = 30;
    time.max = "23:55";
    let days = el("div");
    days.className = "days";
    timing.append(el("small", "Gönderim günlerini seçin"), days);
    let checks = "Pzt Sal Çar Per Cum Cmt Paz"
      .split(" ")
      .map((d, i) => input(days, d, "checkbox", i + 1));
    checks[0].checked = true;
    const topicBlock = el("div"); topicBlock.className = "block"; topicBlock.append(el("h3", "Konu ve etkinlikler"));
    const map = el("div"); topicBlock.append(map); f.insertBefore(topicBlock, timing);
    const names = {
      grammar: "Dil bilgisi",
      comm: "İletişim",
      pron: "Telaffuz",
      vocab: "Kelime",
    };
    const choices = catalog.map((c) => [
      c.id,
      c.level + " · " + (names[c.category] || c.category) + " · " + c.topic_name,
    ]);
    if (editing) {
      group.value = String(
        classes.findIndex(
          (c) => c.grade === editing.grade && c.branch === editing.branch,
        ),
      );
      group.required = true;
      label.value = editing.label;
      mode.value = editing.mode;
      start.value = editing.starts;
      end.value = editing.ends;
      duration.value = editing.duration;
      time.value = editing.at_time.slice(0, 5);
      checks.forEach((n) => (n.checked = editing.weekdays.includes(+n.value)));
    }
    let annualCode, read;
    (mode.onchange = () => {
      map.replaceChildren();
      annualCode = null;
      if (mode.value === "annual") {
        let plan = select(
            map,
            "Plan",
            (annual || []).map((p) => [p.code, [p.code, p.title || p.name || p.label || p.ad].filter(Boolean).join(" · ")]),
          ),
          weeks = el("div");
        weeks.style = "max-height:340px;overflow:auto";
        map.append(
          el(
            "small",
            "Her hafta için bir ders seç. Boş haftalarda ödev gönderilmez.",
          ),
          weeks,
        );
        if (!annual?.length) map.append(el("small", "Yıllık plan bulunamadı. Diğer konu seçim yöntemlerini kullanabilirsiniz."));
        if (editing?.annual_code && Array.from(plan.options).some(o => o.value === editing.annual_code)) plan.value = editing.annual_code;
        (plan.onchange = () => {
          weeks.replaceChildren();
          annualCode = plan.value;
          let rows = [];
          for (let w of annual?.find((p) => p.code === plan.value)?.weeks || [])
            rows[w.hafta - 1] = select(
              weeks,
              w.hafta + ". hafta · " + w.aciklama,
              [["", "Atla"], ...choices],
            );
          if (editing?.annual_code === plan.value)
            rows.forEach((n, i) => {
              n.value = editing.topics[i] || "";
            });
          read = () => Array.from(rows, (n) => n?.value || null);
        })();
      } else {
        if (mode.value === "weak")
          map.append(
            el(
              "small",
              "Seçilen konularda son testi başarısız olan öğrenciye en son eksik konusu verilir. Diğerleri atlanır.",
            ),
          );
        const filter = input(map, "Konu ara", "search", "");
        filter.placeholder = "Örn. geniş zaman, family, A1";
        const topic = select(map, "Ders ve etkinlik", choices), list = el("div"), ids = [];
        const add = button("Konuyu ekle", () => { if (topic.value && !ids.includes(topic.value)) { ids.push(topic.value); draw(); } });
        map.append(add, list);
        function draw() {
          list.replaceChildren();
          if (!ids.length) list.append(el("small", "Henüz konu seçilmedi."));
          ids.forEach((id, i) => {
            const row = el("div"); row.className = "topicrow";
            row.append(el("span", (i+1) + ". " + (choices.find(c => String(c[0]) === id)?.[1] || id)));
            for (const [label, delta] of [["↑", -1], ["↓", 1]]) {
              if (i+delta < 0 || i+delta >= ids.length) continue;
              const b = button(label, () => { [ids[i],ids[i+delta]]=[ids[i+delta],ids[i]]; draw(); });
              b.setAttribute("aria-label", label === "↑" ? "Konuyu yukarı taşı" : "Konuyu aşağı taşı"); row.append(b);
            }
            row.append(button("Kaldır", () => { ids.splice(i,1); draw(); })); list.append(row);
          });
          f.dispatchEvent(new Event("change"));
        }
        filter.oninput = () => {
          const q = filter.value.trim().toLocaleLowerCase("tr");
          topic.replaceChildren();
          for (const [id, name] of choices.filter(c => c[1].toLocaleLowerCase("tr").includes(q))) topic.add(new Option(name,id));
          if (!topic.options.length) topic.add(new Option("Eşleşen konu yok",""));
        };
        if (editing && editing.mode === mode.value) for (const id of editing.topics) if (choices.some(c => String(c[0]) === String(id))) ids.push(String(id));
        read = () => ids;
        draw();
      }
    })();
    const options = el("div"); options.className = "block"; options.append(el("h3", "Onay, tatil ve hatırlatma")); f.append(options);
    let holidays = input(options, "Tatil günleri (virgülle ayır)", "text", "");
    holidays.placeholder = "2027-01-01, 2027-04-23";
    let approval = input(
      options,
      "Göndermeden önce aynı gün onayımı bekle",
      "checkbox",
      "",
    );
    approval.checked = true;
    let remind = input(
      options,
      "Teslimden bir gün önce 16.00’da hatırlat (en az 2 günlük ödev)",
      "checkbox",
      "",
    );
    if (editing) {
      holidays.value = editing.holidays.join(", ");
      approval.checked = editing.approval;
      remind.checked = editing.remind;
    }
    const save = el(
      "button",
      editing ? "Değişiklikleri kaydet" : "Programı kaydet",
    );
    save.type = "submit";
    const preview = el("div"); preview.className = "preview"; preview.setAttribute("aria-live","polite");
    f.append(preview, save);
    const id = editing?.id || crypto.randomUUID();
    function payload() {
      return {
        id, ...classes[group.value], label: label.value.trim(), mode: mode.value,
        code: annualCode, start: start.value, end: end.value, time: time.value,
        duration: +duration.value, days: checks.filter(n => n.checked).map(n => +n.value),
        topics: read?.() || [], holidays: [...new Set(holidays.value.split(",").map(x => x.trim()).filter(Boolean))],
        approval: approval.checked, remind: remind.checked,
      };
    }
    function refreshPreview() {
      const p = payload();
      preview.replaceChildren(el("strong", "Gönderim özeti"),
        el("p", (p.grade ? p.grade + "/" + p.branch : "Sınıf seçin") + " · " + p.topics.filter(Boolean).length + " konu/hafta · " + p.days.map(d => ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"][d-1]).join(", ") + " · " + p.time),
        el("small", p.start + " – " + p.end + " · " + p.duration + " gün teslim süresi · " + (p.approval ? "Önce öğretmen onayı" : "Onaysız otomatik gönderim") + " · " + p.holidays.length + " tatil günü"));
    }
    f.addEventListener("change", refreshPreview);
    f.addEventListener("input", refreshPreview);
    refreshPreview();
    f.onsubmit = (e) => {
      e.preventDefault();
      if (!active() || busy) return;
      const data = payload();
      const error = dmHomeworkValidate(data,today);
      if (error) { notice.textContent = error; page.scrollTop = 0; return; }
      if (!data.approval && !confirm("Bu program seçili günlerde öğretmen onayı olmadan öğrencilere ödev gönderebilir. Devam edilsin mi?")) return;
      run(editing ? "edit" : "create", data);
    };
  }
  run();
  return () => {
    closed = true;
    page.remove();
  };
};

