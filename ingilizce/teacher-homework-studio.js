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
    `.dm-studio{padding:16px;overflow:auto;max-height:80dvh;max-width:100%;color:#192f49;background:#f6f8fe;border-radius:18px}
 .dm-studio :is(input:not([type=checkbox]),select){display:block;width:100%;min-width:0;padding:10px;background:white;border:1px solid #ccd6e3;color:#192f49;border-radius:10px;box-sizing:border-box}
 .dm-studio label{display:block;margin:8px 0;font-weight:600;font-size:14px}
 .dm-studio article,.dm-studio form{padding:14px;background:white;border-radius:16px;margin:10px 0;overflow-wrap:anywhere}
 .dm-studio button{border:0;padding:11px;border-radius:12px;background:#df384b;color:white;font-weight:bold;margin:4px}
 .dm-studio .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:8px}
 .dm-studio small{display:block;color:#52667b}.dm-studio h2{margin:12px 0}`,
  );
  const button = (label, fn) => {
    let b = el("button", label);
    b.type = "button";
    b.onclick = fn;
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
    el("h2", "Akıllı Otomatik Ödev"),
    notice,
    body,
  );
  root.replaceChildren(page);
  async function run(op = "list", data = {}) {
    if (!active() || busy) return;
    busy = true;
    notice.textContent = "Yükleniyor…";
    try {
      if (op !== "list") await request(op, data);
      if (!active()) return;
      let state = await request("list");
      if (!active()) return;
      notice.textContent = op === "list" ? "" : "Kaydedildi.";
      render(state);
      page.scrollTop = 0;
    } catch (e) {
      if (active()) {
        notice.textContent =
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
    }
  }
  function render(state, editing = null) {
    const { classes, catalog, annual, plans, runs, today } = state;
    body.replaceChildren(button("Yenile", () => run()));
    for (const r of runs || []) {
      let card = el("article");
      card.append(
        el("strong", r.label + " · " + r.day),
        el("p", r.summary || "Uygun öğrenci veya konu bulunamadı."),
      );
      if (r.state === "pending")
        for (const [op, label] of [
          ["approve", "Onayla ve gönder"],
          ["cancel", "Atla"],
        ])
          card.append(
            button(label, () =>
              run(op, { id: r.plan, day: r.day, key: r.created_key }),
            ),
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
      body.append(card);
    }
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
            (p.approval ? "Onaylı" : "Otomatik"),
        ),
        button("Düzenle", () => {
          render(state, p);
          page.scrollTop = 0;
        }),
        button(p.enabled ? "Duraklat" : "Devam et", () =>
          run(p.enabled ? "pause" : "resume", { id: p.id }),
        ),
      );
      body.append(card);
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
    if (editing) body.prepend(f);
    else {
      const details = el("details");
      details.open = !plans?.length;
      details.append(el("summary", "Yeni ödev programı oluştur"), f);
      body.prepend(details);
    }
    f.append(el("h3", editing ? "Programı düzenle" : "Yeni program"), grid);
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
    let start = input(grid, "İlk haftanın başlangıcı", "date", today),
      end = input(
        grid,
        "Son gün",
        "date",
        new Date(Date.parse(today) + 28 * 86400000).toISOString().slice(0, 10),
      ),
      time = input(grid, "Türkiye saati", "time", "16:00"),
      duration = input(grid, "Teslim süresi (gün)", "number", 3);
    duration.min = 1;
    duration.max = 30;
    time.max = "23:55";
    let days = el("div");
    days.style = "display:flex;gap:10px;flex-wrap:wrap";
    f.append(days);
    let checks = "Pzt Sal Çar Per Cum Cmt Paz"
      .split(" ")
      .map((d, i) => input(days, d, "checkbox", i + 1));
    checks[0].checked = true;
    const map = el("div");
    f.append(map);
    const names = {
      grammar: "Dil bilgisi",
      comm: "İletişim",
      pron: "Telaffuz",
      vocab: "Kelime",
    };
    const choices = catalog.map((c) => [
      c.id,
      c.level + " · " + names[c.category] + " · " + c.topic_name,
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
            (annual || []).map((p) => [p.code, p.code]),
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
        if (editing?.annual_code) plan.value = editing.annual_code;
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
        const topic = select(map, "Ders ve etkinlik", choices),
          list = el("div"),
          ids = [];
        map.append(
          button("Konuyu ekle", () => {
            if (ids.includes(topic.value)) return;
            let id = topic.value;
            ids.push(id);
            let b = button(topic.selectedOptions[0].text + " ×", () => {
              ids.splice(ids.indexOf(id), 1);
              b.remove();
            });
            list.append(b);
          }),
          list,
        );
        if (editing && editing.mode === mode.value)
          for (const id of editing.topics) {
            topic.value = id;
            if (topic.value) map.querySelector("button").click();
          }
        read = () => ids;
      }
    })();
    let holidays = input(f, "Tatil günleri (virgülle ayır)", "text", "");
    holidays.placeholder = "2027-01-01, 2027-04-23";
    let approval = input(
      f,
      "Göndermeden önce aynı gün onayımı bekle",
      "checkbox",
      "",
    );
    approval.checked = true;
    let remind = input(
      f,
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
    f.append(save);
    const id = editing?.id || crypto.randomUUID();
    f.onsubmit = (e) => {
      e.preventDefault();
      let topics = read();
      if (!topics.some(Boolean) || !checks.some((n) => n.checked)) {
        notice.textContent = "En az bir konu ve gün seç.";
        page.scrollTop = 0;
        return;
      }
      run(editing ? "edit" : "create", {
        id,
        ...classes[group.value],
        label: label.value,
        mode: mode.value,
        code: annualCode,
        start: start.value,
        end: end.value,
        time: time.value,
        duration: +duration.value,
        days: checks.filter((n) => n.checked).map((n) => +n.value),
        topics,
        holidays: holidays.value
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
        approval: approval.checked,
        remind: remind.checked,
      });
    };
  }
  run();
  return () => {
    closed = true;
    page.remove();
  };
};
