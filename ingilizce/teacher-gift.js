window.DMTeacherGift = async function (root, { request, isOwner, onBack }) {
  const el = (tag, text) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    return n;
  };
  const box = el("section"),
    back = el("button", "‹ İçerik Oluştur"),
    content = el("article"),
    status = el("p");
  box.style =
    "padding:18px;background:white;color:#192f49;overflow:auto;max-height:80dvh;border-radius:18px";
  back.onclick = onBack;
  status.role = "status";
  box.append(
    back,
    el("h2", "Öğrencime 5 gün Premium Pro"),
    el(
      "p",
      "Türkiye saatine göre her takvim ayında bir öğrenci seçebilirsin. Kullanılmayan hak devretmez. Mevcut Premium Pro süresi varsa hediye sonuna eklenir.",
    ),
    content,
    status,
  );
  root.replaceChildren(box);
  async function load(op = "status", data) {
    if (!isOwner() || !box.isConnected) return;
    status.textContent = "Yükleniyor…";
    try {
      const { period, students, gift } = await request(op, data);
      if (!isOwner() || !box.isConnected) return;
      status.textContent = "";
      content.replaceChildren();
      if (gift) {
        const date = (t) =>
          new Date(t).toLocaleString("tr-TR", {
            timeZone: "Europe/Istanbul",
            dateStyle: "medium",
            timeStyle: "short",
          });
        content.append(
          el(
            "strong",
            (gift.name || "Öğrenci") + " · Bu ayın hediyesi verildi",
          ),
          el("p", date(gift.start) + " – " + date(gift.end)),
        );
        return;
      }
      if (!students?.length) {
        status.textContent = "Hediye verebileceğin kayıtlı öğrenci yok.";
        return;
      }
      let select = el("select"),
        send = el("button", "Hediye ver");
      select.setAttribute("aria-label", "Öğrenci");
      select.style = "width:100%;padding:12px";
      select.add(new Option("Öğrenci seç", ""));
      students.forEach((s) => select.add(new Option(s.label, s.id)));
      send.style =
        "margin-top:14px;padding:12px;border:none;border-radius:12px;background:#df384b;color:white";
      send.disabled = true;
      select.onchange = () => (send.disabled = !select.value);
      send.onclick = () => {
        if (
          select.value &&
          confirm(
            select.selectedOptions[0].text +
              " için bu ayın hakkını kullanmak istiyor musun?",
          )
        ) {
          send.disabled = true;
          select.disabled = true;
          load("grant", { period, id: select.value });
        }
      };
      content.append(select, send);
    } catch (e) {
      status.textContent =
        {
          used: "Bu ayın hediyesi zaten verildi.",
          premium: "Yıllık Öğretmen Premium Pro üyeliği gerekiyor.",
          missing: "Öğrenci artık listede değil.",
          unlimited: "Öğrencinin süresiz üyeliği var.",
        }[e.message] || "İşlem doğrulanamadı. Hediye durumunu yenile.";
      let retry = el("button", "Yenile");
      retry.onclick = () => load();
      content.replaceChildren(retry);
    }
  }
  await load();
  return () => box.remove();
};
