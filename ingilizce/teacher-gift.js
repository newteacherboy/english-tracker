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
  const style = el("style", `
  #dmWorksheetDialog:has(.giftB){background:#e7dff8}
  .giftB{height:100%;overflow:auto;display:flex;padding:16px 10px;box-sizing:border-box;background:radial-gradient(ellipse at top,#f9f6ff,#dcd0f6);color:#201044;font:700 16px/1.35 system-ui,sans-serif}
  .giftB .giftCard{margin:auto;width:min(100%,414px);box-sizing:border-box;position:relative;background:white;border-radius:32px;padding:clamp(16px,5vw,26px);box-shadow:0 12px 36px #56319d30;container-type:inline-size;overflow-wrap:anywhere}
  #dmWorksheetDialog .giftB h2{font:1000 30px/1.07 system-ui,sans-serif;font-size:10cqw;letter-spacing:-.05em;color:#190c3a;margin:0;position:relative;z-index:1}
  .giftB h2 b{display:block;color:#8313df;font-weight:inherit}
  #dmWorksheetDialog .giftB button.closeGift{position:absolute;right:13px;top:12px;z-index:2;border:0;border-radius:50%;width:42px;height:42px;min-height:42px;box-shadow:0 3px 10px #49106533;font:900 30px/1 system-ui;color:#580c93;padding:0;background:white}
  /* Viewport onto the illustrated ticket in the approved 1536 x 1024 artwork. */
  .giftB .ticket{width:107%;margin:-10% -3.5% 2%;aspect-ratio:628/333;background:url("teacher-gift-b.webp") 88.55% 30.68%/244.586% auto no-repeat;clip-path:polygon(0 29%,55% 29%,63% 0,100% 0,100% 100%,0 100%);display:grid;place-items:center}
  .giftB .ticket span{font-size:0}
  .giftB .ticket.missing{clip-path:none;margin:16px 0;width:100%;aspect-ratio:3;background:#7524dd;border-radius:18px;color:white}
  .giftB .ticket.missing span{font-size:21px}
  .giftB article{display:grid;gap:10px;background:white;color:inherit}
  .giftB .available{justify-self:center;background:#d7ffdf;color:#11582b;border-radius:30px;padding:7px 14px;font-size:clamp(13px,5cqw,18px);font-weight:850}
  .giftB label{display:grid;gap:6px;font-size:19px;font-weight:850}
  #dmWorksheetDialog .giftB select{width:100%;min-width:0;border:2px solid #c4a2f6;border-radius:16px;padding:12px 10px 12px 48px;color:#291544;background:transparent;font-size:16px;text-overflow:ellipsis;height:56px}
  .giftB .recipient{position:relative;min-width:0}
  .giftB .recipient:before{content:"";position:absolute;pointer-events:none;left:7px;top:9px;width:38px;height:38px;border-radius:50%;background:url("teacher-gift-b.webp") 59.27% 76.85%/1400% auto no-repeat}
  #dmWorksheetDialog .giftB button.actionGift{margin:7px 0;width:100%;background:linear-gradient(#af39fa,#8107dc);color:white;border:0;box-shadow:0 5px #5907af,0 9px 14px #8a1be841;border-radius:30px;font-size:21px;font-weight:900;min-height:56px;display:flex;align-items:center;justify-content:center;gap:10px}
  #dmWorksheetDialog .giftB button.actionGift:disabled{opacity:.55;cursor:default}
  .giftB p{margin:6px 0;text-align:center}
  .giftB p:empty{display:none}
  .giftB details{margin-top:13px;text-align:center;color:#635476;font-size:13px}
  .giftB summary{cursor:pointer}
  `);
  const card=el("div"), title=el("h2","Bir öğrencini"), ticket=el("div"), rules=el("details");
  box.className="giftB";
  card.className="giftCard";
  title.append(el("b","mutlu et!"));
  ticket.className="ticket";
  ticket.append(el("span","5 Günlük Premium Pro"));
  const art=new Image();
  art.onerror=()=>ticket.classList.add("missing");
  art.src="teacher-gift-b.webp";
  back.className="closeGift";
  back.setAttribute("aria-label","İçerik Oluştur’a dön");
  back.textContent="×";
  back.onclick = onBack;
  status.role = "status";
  rules.append(el("summary","Hediye koşulları"),el("p","Her takvim ayında Türkiye saatine göre bir öğrenciye 5 gün hediye edebilirsin. Kullanılmayan hak devretmez. Hediye, varsa mevcut Premium Pro süresinin sonuna eklenir."));
  card.append(back,title,ticket,content,status,rules);
  box.append(style,card);
  root.replaceChildren(box);
  back.focus({preventScroll:true});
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
      const badge=el("div","✓  Bu ay 1 hediye hakkın var");
      badge.className="available";
      let select = el("select"),
        send = el("button", "Hediye Et");
      select.setAttribute("aria-label", "Öğrenci");
      const label=el("label","Öğrencin"), field=el("div");
      field.className="recipient";
      field.append(select);
      label.append(field);
      select.add(new Option("Öğrenci seç", ""));
      students.forEach((s) => select.add(new Option(s.label, s.id)));
      send.className="actionGift";
      send.insertAdjacentHTML("afterbegin",'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h18v4H3zM5 12v10h14V12M12 8v14M12 8C1 8 5-4 12 8C19-4 23 8 12 8Z"/></svg>');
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
      content.append(badge,label,send);
    } catch (e) {
      if (!isOwner() || !box.isConnected) return;
      status.textContent =
        {
          used: "Bu ayın hediyesi zaten verildi.",
          premium: "Yıllık Öğretmen Premium Pro üyeliği gerekiyor.",
          missing: "Öğrenci artık listede değil.",
          unlimited: "Öğrencinin süresiz üyeliği var.",
        }[e.message] || "İşlem doğrulanamadı. Hediye durumunu yenile.";
      let retry = el("button", "Yenile");
      retry.onclick = () => { retry.disabled=true; load(); };
      content.replaceChildren(retry);
    }
  }
  await load();
  return () => box.remove();
};
