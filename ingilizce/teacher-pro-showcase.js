/* DijiMedu Öğretmen Premium Pro — Tam Ekran Görsel Bento Vitrin (PC sıfır kaydırma, Mobil kart destesi).
   Premium Pro olmayan öğretmenlere günün ilk girişinde bir kez gösterilir. */
(() => {
  'use strict';
  if (window.DMTeacherProShowcase) return;

  const STORAGE_KEY = 'dm_teacher_pro_bento_day_v1';
  const BILLING_API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function seenToday(scope = '') {
    try {
      return localStorage.getItem(STORAGE_KEY + (scope ? ':' + scope : '')) === todayKey();
    } catch { return false; }
  }

  function markSeenToday(scope = '') {
    try {
      localStorage.setItem(STORAGE_KEY + (scope ? ':' + scope : ''), todayKey());
    } catch {}
  }

  async function isNonPremiumTeacher(credential) {
    if (!credential) return false;
    try {
      const r = await fetch(BILLING_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-diji-token': credential },
        body: JSON.stringify({ action: 'status' }),
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) return false;
      const d = await r.json();
      if (d?.ok !== true || d?.role !== 'teacher') return false;
      return d.plan !== 'premium_pro' && d.purchasePlan !== 'premium_pro';
    } catch {
      return false;
    }
  }

  const CSS = `
dialog#dmTeacherProShowcase{position:fixed;inset:0;margin:0;padding:0;border:0;width:100vw;max-width:none;height:100dvh;max-height:none;overflow:hidden;z-index:2147483645;background:#faf7ff;color:#1e1348;font-family:"DMStudio","Nunito",system-ui,-apple-system,sans-serif;-webkit-tap-highlight-color:transparent}
dialog#dmTeacherProShowcase::backdrop{background:rgba(24,12,56,.62)}
dialog#dmTeacherProShowcase *{box-sizing:border-box;min-width:0}
@keyframes dmpbFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes dmpbWave{0%,100%{transform:scaleY(.55)}50%{transform:scaleY(1.15)}}
@keyframes dmpbShine{0%{transform:translateX(-140%) skewX(-22deg)}100%{transform:translateX(280%) skewX(-22deg)}}
@keyframes dmpbFade{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){dialog#dmTeacherProShowcase *{animation:none!important;transition:none!important}}

.dmpb-shell{
  width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:12px;
  padding:calc(14px + env(safe-area-inset-top,0px)) calc(18px + env(safe-area-inset-right,0px)) calc(14px + env(safe-area-inset-bottom,0px)) calc(18px + env(safe-area-inset-left,0px));
  background:radial-gradient(circle at 6% 0%,#fde68a77 0%,transparent 36%),radial-gradient(circle at 96% 8%,#c4b5fd88 0%,transparent 38%),radial-gradient(circle at 50% 100%,#a7f3d055 0%,transparent 40%),linear-gradient(180deg,#faf7ff 0%,#fff 50%,#f5f0ff 100%);
  animation:dmpbFade .28s ease-out;overflow:hidden;
}
.dmpb-in{width:min(100%,1220px);height:100%;margin:0 auto;display:flex;flex-direction:column;justify-content:space-between;gap:12px;min-height:0}

/* Üst başlık */
.dmpb-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex:none}
.dmpb-badge{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;background:linear-gradient(90deg,#3c168f,#6d28d9);color:#fcd34d;font:900 11px/1 system-ui;letter-spacing:.04em;box-shadow:0 4px 12px rgba(60,22,143,.22);white-space:nowrap;flex:none}
.dmpb-titlebox{text-align:center;min-width:0}
.dmpb-titlebox h1{margin:0;font:900 clamp(20px,2.3vw,29px)/1.12 "DMStudio","Nunito",system-ui;letter-spacing:-.03em;color:#1e1348}
.dmpb-titlebox h1 span{background:linear-gradient(90deg,#6d28d9,#db2777,#ea580c);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.dmpb-titlebox p{margin:3px 0 0;font:700 12px/1.3 "Nunito",system-ui;color:#554880}
.dmpb-close{width:38px;height:38px;border-radius:50%;border:1px solid #ddd2fa;background:#fff;color:#2b1055;font:800 16px/1 system-ui;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px rgba(43,16,85,.1);flex:none}
.dmpb-close:hover{background:#f3ecff}

/* PC BENTO (Sıfır Kaydırma) */
.dmpb-desk{flex:1;min-height:0;display:grid;grid-template-rows:1.08fr .92fr;gap:12px}
.dmpb-row-top{display:grid;grid-template-columns:7fr 5fr;gap:12px;min-height:0}
.dmpb-row-bot{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;min-height:0}
.dmpb-card{border-radius:22px;padding:15px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;overflow:hidden;min-height:0;box-shadow:0 8px 22px rgba(43,16,85,.09)}
.dmpb-card h3{margin:0;font:900 15.5px/1.15 "DMStudio","Nunito",system-ui}
.dmpb-card p{margin:2px 0 0;font:600 11.5px/1.3 "Nunito",system-ui}
.dmpb-tag{display:inline-block;padding:3px 8px;border-radius:999px;font:900 9.5px/1 system-ui;letter-spacing:.03em;vertical-align:middle}

/* Kart 1: Sınav */
.dmpb-exam{background:linear-gradient(135deg,#1b0e42,#341678 52%,#4f20b8);color:#fff}
.dmpb-exam p{color:rgba(243,232,255,.9)}
.dmpb-exam .dmpb-tag{background:#fbbf24;color:#2b1055;margin-left:6px}
.dmpb-exam-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;flex:1;min-height:0}
.dmpb-ex{border-radius:14px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;gap:6px;box-shadow:0 6px 14px rgba(0,0,0,.16)}
.dmpb-ex-h{display:flex;align-items:center;justify-content:space-between;font:900 9px/1 system-ui}
.dmpb-ex-f{font:900 10px/1 system-ui;text-align:center}
.dmpb-ex-w{background:#fff;color:#1e1b4b;border-top:4px solid #7c3aed}
.dmpb-ex-w .dmpb-ex-h span:first-child{background:#ede9fe;color:#6d28d9;padding:3px 6px;border-radius:6px}
.dmpb-ex-w .dmpb-ex-h span:last-child{color:#059669}
.dmpb-paper{background:#f8f7ff;border:1px solid #e9e2ff;border-radius:9px;padding:7px;display:flex;flex-direction:column;gap:4px}
.dmpb-paper-h{display:flex;justify-content:space-between;font:900 8px/1 system-ui;color:#4c1d95}
.dmpb-paper i{display:block;height:6px;border-radius:4px;background:#ddd6fe}
.dmpb-paper i:last-child{width:78%;background:#e2e8f0}
.dmpb-ex-l{background:linear-gradient(180deg,#0ea5e9,#1d4ed8);color:#fff;border-top:4px solid #67e8f9}
.dmpb-ex-l .dmpb-ex-h span:first-child{background:rgba(255,255,255,.22);padding:3px 6px;border-radius:6px}
.dmpb-wave{background:rgba(0,0,0,.2);border-radius:9px;padding:8px 6px;display:flex;align-items:center;justify-content:center;gap:4px;height:48px}
.dmpb-wave span{width:4px;border-radius:99px;background:#fff;transform-origin:center;animation:dmpbWave 1.3s ease-in-out infinite}
.dmpb-wave span:nth-child(1){height:14px;background:#a5f3fc}
.dmpb-wave span:nth-child(2){height:26px;animation-delay:.12s}
.dmpb-wave span:nth-child(3){height:34px;background:#fde047;animation-delay:.24s}
.dmpb-wave span:nth-child(4){height:22px;animation-delay:.36s}
.dmpb-wave span:nth-child(5){height:30px;background:#a5f3fc;animation-delay:.48s}
.dmpb-ex-s{background:linear-gradient(180deg,#fdf2f8,#fce7f3);color:#831843;border-top:4px solid #ec4899}
.dmpb-ex-s .dmpb-ex-h span:first-child{background:#fbcfe8;color:#9d174d;padding:3px 6px;border-radius:6px}
.dmpb-speak{background:#fff;border:1px solid #fbcfe8;border-radius:9px;padding:7px;display:flex;flex-direction:column;gap:4px}
.dmpb-speak q{font:800 8.5px/1.2 system-ui;color:#831843}
.dmpb-speak div{display:flex;justify-content:space-between;font:900 9px/1 system-ui}

/* Kart 2: Yıllık Plan */
.dmpb-annual{background:linear-gradient(135deg,#064e3b,#0f766e 55%,#0d9488);color:#fff}
.dmpb-annual p{color:rgba(240,253,250,.9)}
.dmpb-annual .dmpb-tag{background:#6ee7b7;color:#064e3b;margin-left:6px}
.dmpb-tl{background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:11px;display:flex;flex-direction:column;gap:10px}
.dmpb-steps{position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 10px}
.dmpb-steps:before{content:"";position:absolute;left:24px;right:24px;top:13px;height:4px;border-radius:99px;background:rgba(255,255,255,.22)}
.dmpb-steps:after{content:"";position:absolute;left:24px;width:44%;top:13px;height:4px;border-radius:99px;background:linear-gradient(90deg,#6ee7b7,#fcd34d)}
.dmpb-step{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:3px;font:800 9px/1 system-ui;color:#ccfbf1}
.dmpb-step b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:900 11px/1 system-ui;background:rgba(255,255,255,.22);color:#fff}
.dmpb-step.done b{background:#34d399;color:#064e3b}
.dmpb-step.now b{width:30px;height:30px;background:#fcd34d;color:#2b1055;box-shadow:0 0 0 4px rgba(252,211,77,.28)}
.dmpb-step.now{color:#fde68a}
.dmpb-auto-pills{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dmpb-auto-pill{background:#fff;color:#064e3b;border-radius:10px;padding:7px 8px;display:flex;align-items:center;gap:7px;box-shadow:0 4px 10px rgba(0,0,0,.14)}
.dmpb-auto-pill span{font-size:16px}
.dmpb-auto-pill b{display:block;font:900 10px/1.1 system-ui}
.dmpb-auto-pill small{display:block;font:700 8.5px/1.1 system-ui;color:#0f766e}

/* Alt 4 Kart */
.dmpb-mat{background:linear-gradient(135deg,#eff6ff,#e0e7ff 55%,#f3e8ff);border:1px solid #c7d2fe;color:#1e1b4b}
.dmpb-mat p{color:#3730a3}
.dmpb-fan{position:relative;height:96px;display:flex;align-items:flex-end;justify-content:center}
.dmpb-leaf{width:64px;height:78px;border-radius:12px;padding:6px;box-shadow:0 4px 10px rgba(30,27,75,.12);display:flex;flex-direction:column;justify-content:space-between}
.dmpb-leaf.l1{background:#ede9fe;border:1.5px solid #c4b5fd;transform:rotate(-12deg);margin-right:-16px}
.dmpb-leaf.l2{position:relative;z-index:2;width:82px;height:92px;background:#fff;border:2px solid #fbbf24;box-shadow:0 8px 18px rgba(30,27,75,.16);animation:dmpbFloat 3.2s ease-in-out infinite}
.dmpb-leaf.l3{background:#d1fae5;border:1.5px solid #6ee7b7;transform:rotate(12deg);margin-left:-16px}
.dmpb-leaf b{font:900 7.5px/1.1 system-ui;display:block;text-align:center}
.dmpb-leaf i{display:block;height:4px;border-radius:4px;background:rgba(99,102,241,.28)}

.dmpb-id{background:linear-gradient(135deg,#fffbeb,#fef3c7 55%,#fde68a);border:1px solid #fcd34d;color:#5c2d00}
.dmpb-id p{color:#78350f}
.dmpb-cert{background:#fff;border:3px double #f59e0b;border-radius:12px;padding:8px;box-shadow:0 4px 10px rgba(120,53,15,.1)}
.dmpb-cert-h{display:flex;align-items:center;justify-content:space-between;font:900 7.5px/1 system-ui;color:#b45309}
.dmpb-cert-logo{width:20px;height:20px;border-radius:50%;background:#4f46e5;color:#fff;font:900 6.5px/1 system-ui;display:grid;place-items:center}
.dmpb-cert-mid{text-align:center;border-top:1px solid #fde68a;border-bottom:1px solid #fde68a;padding:4px 0;margin:4px 0}
.dmpb-cert-mid b{display:block;font:900 10.5px/1.1 system-ui;color:#1e1b4b}
.dmpb-cert-mid small{font:700 7.5px/1 system-ui;color:#92400e}
.dmpb-cert-f{display:flex;justify-content:space-between;font:700 7.5px/1 system-ui;color:#64748b}
.dmpb-cert-f em{color:#6d28d9;font-weight:900}

.dmpb-gift{background:linear-gradient(135deg,#fff1f2,#ffe4e6 55%,#fbcfe8);border:1px solid #f9a8d4;color:#831843}
.dmpb-gift p{color:#9d174d}
.dmpb-ticket{background:linear-gradient(90deg,#be185d,#db2777,#7c3aed);color:#fff;border-radius:14px;padding:10px;box-shadow:0 6px 14px rgba(190,24,93,.25);-webkit-mask-image:radial-gradient(circle 7px at 0 50%,transparent 98%,#000 100%),radial-gradient(circle 7px at 100% 50%,transparent 98%,#000 100%);-webkit-mask-composite:source-in;mask-composite:intersect}
.dmpb-ticket-h{display:flex;justify-content:space-between;font:900 8px/1 system-ui;color:#fde047;border-bottom:1px dashed rgba(255,255,255,.35);padding-bottom:5px;margin-bottom:6px}
.dmpb-ticket-b{display:flex;align-items:center;gap:8px}
.dmpb-ticket-i{width:32px;height:32px;border-radius:9px;background:#fcd34d;color:#2b1055;display:grid;place-items:center;font-size:17px;flex:none}
.dmpb-ticket-b b{display:block;font:900 12px/1.1 system-ui}
.dmpb-ticket-b small{display:block;font:700 8.5px/1.2 system-ui;color:#fce7f3}

.dmpb-pro{background:linear-gradient(135deg,#eef2ff,#e0e7ff 55%,#ddd6fe);border:1px solid #a5b4fc;color:#1e1b4b}
.dmpb-pro p{color:#312e81}
.dmpb-split{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.dmpb-inf{border-radius:12px;background:linear-gradient(135deg,#4c1d95,#7c3aed);color:#fff;padding:8px;text-align:center;display:flex;flex-direction:column;justify-content:center;gap:2px}
.dmpb-inf strong{font:900 22px/1 system-ui;color:#fcd34d}
.dmpb-inf span{font:800 8.5px/1.1 system-ui}
.dmpb-chart{border-radius:12px;background:#fff;border:1px solid #c7d2fe;padding:8px;display:flex;flex-direction:column;justify-content:space-between;gap:4px}
.dmpb-bars{display:flex;align-items:flex-end;justify-content:space-between;gap:3px;height:30px}
.dmpb-bars i{flex:1;border-radius:4px 4px 0 0;background:#a5b4fc}
.dmpb-bars i:nth-child(1){height:38%;background:#c7d2fe}
.dmpb-bars i:nth-child(2){height:62%;background:#818cf8}
.dmpb-bars i:nth-child(3){height:48%;background:#a5b4fc}
.dmpb-bars i:nth-child(4){height:100%;background:#10b981}
.dmpb-chart span{font:900 8px/1 system-ui;text-align:center;color:#1e1b4b}

/* Alt CTA */
.dmpb-foot{display:flex;align-items:center;justify-content:center;gap:16px;flex:none}
.dmpb-cta{position:relative;overflow:hidden;border:0;border-radius:18px;padding:12px 28px;background:linear-gradient(180deg,#fff094,#ffcb2f 52%,#f59e0b);color:#2b1055;font:900 15px/1.15 "DMStudio","Nunito",system-ui;box-shadow:0 5px 0 #b45309,0 10px 22px rgba(245,158,11,.35);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px}
.dmpb-cta:after{content:"";position:absolute;inset:0 auto 0 -45%;width:34%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.58),transparent);animation:dmpbShine 2.8s infinite}
.dmpb-cta em{font-style:normal;background:rgba(43,16,85,.12);padding:4px 8px;border-radius:8px;font:800 11px/1 system-ui}
.dmpb-skip{border:0;background:none;color:#6b5e94;font:800 13px/1.2 "Nunito",system-ui;cursor:pointer;padding:8px 6px}
.dmpb-skip:hover{color:#1e1348}

/* MOBİL ÖZEL DESTE (Varsayılan masaüstünde gizli) */
.dmpb-mob{display:none}
@media(max-width:920px),(max-height:610px){
  .dmpb-shell{padding:calc(10px + env(safe-area-inset-top,0px)) 14px calc(10px + env(safe-area-inset-bottom,0px))}
  .dmpb-in{gap:8px}
  .dmpb-head{flex-wrap:wrap;gap:6px}
  .dmpb-titlebox{order:3;width:100%}
  .dmpb-titlebox h1{font-size:clamp(21px,6vw,27px)}
  .dmpb-titlebox p{font-size:11.5px}
  .dmpb-desk{display:none}
  .dmpb-mob{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}
  .dmpb-pills{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:none;padding-bottom:2px}
  .dmpb-pills::-webkit-scrollbar{display:none}
  .dmpb-pills button{border:1px solid #ddd2fa;background:#fff;color:#4c4078;border-radius:999px;padding:6px 11px;font:800 11.5px/1 system-ui;white-space:nowrap;cursor:pointer;flex:none}
  .dmpb-pills button[aria-selected=true]{background:#5b23c5;color:#fff;border-color:#5b23c5;box-shadow:0 3px 10px rgba(91,35,197,.25)}
  .dmpb-stage{flex:1;min-height:0;display:flex;flex-direction:column;touch-action:pan-y}
  .dmpb-stage .dmpb-card{flex:1;padding:16px;border-radius:24px;gap:12px}
  .dmpb-stage .dmpb-card h3{font-size:19px}
  .dmpb-stage .dmpb-card p{font-size:12.5px}
  .dmpb-mrows{display:flex;flex-direction:column;gap:8px;margin:auto 0}
  .dmpb-mrow{border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 4px 12px rgba(0,0,0,.14)}
  .dmpb-mrow-i{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;font-size:18px;flex:none}
  .dmpb-mrow-t{flex:1}
  .dmpb-mrow-t b{display:block;font:900 12.5px/1.2 system-ui}
  .dmpb-mrow-t small{display:block;font:700 10.5px/1.25 system-ui;opacity:.85}
  .dmpb-mrow-r{font:900 10.5px/1 system-ui;white-space:nowrap}
  .dmpb-nav{display:flex;align-items:center;justify-content:space-between;flex:none}
  .dmpb-nav button.dmpb-arrow{border:1px solid #ddd2fa;background:#fff;color:#3c168f;border-radius:999px;padding:6px 12px;font:800 11.5px/1 system-ui;cursor:pointer}
  .dmpb-dots{display:flex;gap:6px;align-items:center}
  .dmpb-dots button{border:0;height:8px;width:8px;border-radius:99px;background:#d8c8fb;padding:0;cursor:pointer;transition:width .2s}
  .dmpb-dots button[aria-current=true]{width:22px;background:#5b23c5}
  .dmpb-foot{flex-direction:column;gap:6px}
  .dmpb-cta{width:100%;padding:13px 16px;font-size:14.5px;flex-direction:column;gap:3px}
  .dmpb-cta em{background:none;padding:0;font-size:11px;color:#5b2c06}
  .dmpb-skip{font-size:12px;padding:4px}
}
`;

  const MOB_SLIDES = [
    {
      pill: '📋 Sınav',
      html: `<article class="dmpb-card dmpb-exam">
        <div><span class="dmpb-tag" style="margin:0 0 6px">⚡ MEB KAZANIMLI YENİ SİSTEM</span><h3>Akıllı Sınav Üretici</h3><p>5–12. sınıf <strong>Yazılı, Dinleme ve Konuşma</strong> sınavların dakikalar içinde A4 PDF!</p></div>
        <div class="dmpb-mrows">
          <div class="dmpb-mrow" style="background:#fff;color:#1e1b4b"><span class="dmpb-mrow-i" style="background:#ede9fe">📝</span><div class="dmpb-mrow-t"><b>Yazılı Sınav · MEB Senaryolu</b><small>A4 PDF + anında cevap anahtarı</small></div><span class="dmpb-mrow-r" style="color:#059669">PDF ✓</span></div>
          <div class="dmpb-mrow" style="background:linear-gradient(90deg,#0ea5e9,#2563eb);color:#fff"><span class="dmpb-mrow-i" style="background:rgba(255,255,255,.2)">🎧</span><div class="dmpb-mrow-t"><b>Dinleme Sınavı · Stüdyo Ses</b><small>Hazır MP3 ses kaydı + soru kâğıdı</small></div><span class="dmpb-mrow-r" style="color:#fde047">▶ MP3</span></div>
          <div class="dmpb-mrow" style="background:#fdf2f8;color:#831843"><span class="dmpb-mrow-i" style="background:#fbcfe8">🎤</span><div class="dmpb-mrow-t"><b>Konuşma Sınavı · Rubrikli</b><small>Konuşma kartları + puanlama ölçeği</small></div><span class="dmpb-mrow-r" style="color:#f59e0b">★★★★★</span></div>
        </div>
      </article>`
    },
    {
      pill: '🗓️ Ödev & Plan',
      html: `<article class="dmpb-card dmpb-annual">
        <div><span class="dmpb-tag" style="margin:0 0 6px">🆕 OTOMATİK ÖDEV + YILLIK PLAN</span><h3>Akıllı Otomatik Ödev &amp; Yıllık Plan</h3><p>Sınıf, konu ve gününü seç veya MEB yıllık planını bağla; her hafta ödevlerin ve ders PDF'lerin kendiliğinden hazır olsun!</p></div>
        <div class="dmpb-tl" style="margin:auto 0;padding:14px;gap:14px">
          <div class="dmpb-steps"><div class="dmpb-step done"><b>✓</b>Hafta 14</div><div class="dmpb-step now"><b>15</b>Bu Hafta</div><div class="dmpb-step"><b>16</b>Sıradaki</div></div>
          <div class="dmpb-auto-pills">
            <div class="dmpb-auto-pill"><span>🚀</span><div><b>Otomatik Ödev Gitti!</b><small>5/A · 28 öğrenci</small></div></div>
            <div class="dmpb-auto-pill"><span>📄</span><div><b>PDF Hazır!</b><small>Ünite 5 Föyü</small></div></div>
          </div>
        </div>
      </article>`
    },
    {
      pill: '✦ Materyal',
      html: `<article class="dmpb-card dmpb-mat">
        <div><span class="dmpb-tag" style="background:#4f46e5;color:#fff;margin-bottom:6px">✦ AKILLI MATERYAL ASİSTANI</span><h3>Renkli Föy &amp; Çalışma Kâğıtları</h3><p>Çalışma kâğıdı, ders anlatım föyü ve görselli tema föylerini planla, tek tıkla baskıya hazır PDF indir.</p></div>
        <div class="dmpb-fan" style="height:140px;margin:auto 0">
          <div class="dmpb-leaf l1" style="width:82px;height:106px"><b>Çalışma Kâğıdı</b><i></i><i></i></div>
          <div class="dmpb-leaf l2" style="width:108px;height:128px"><b style="color:#b45309">Görselli Tema Föyü</b><svg viewBox="0 0 80 42" style="width:100%;border-radius:7px;background:#e0f2fe"><circle cx="62" cy="11" r="6" fill="#facc15"/><path d="M0 42 L24 18 L46 42 Z" fill="#10b981"/><path d="M32 42 L56 20 L80 42 Z" fill="#059669"/></svg><b style="color:#059669">Resimli PDF ✓</b></div>
          <div class="dmpb-leaf l3" style="width:82px;height:106px"><b>Konu Föyü</b><i></i><i></i></div>
        </div>
      </article>`
    },
    {
      pill: '🏅 Logo',
      html: `<article class="dmpb-card dmpb-id">
        <div><span class="dmpb-tag" style="background:#d97706;color:#fff;margin-bottom:6px">🏅 KURUMSAL İMZAN</span><h3>Materyal Kimliğim</h3><p>Ürettiğin her PDF'te okul logon ve adın parlasın; öğrencilerine özel tasarım başarı belgeleri hazırla!</p></div>
        <div class="dmpb-cert" style="padding:14px;margin:auto 0">
          <div class="dmpb-cert-h"><span class="dmpb-cert-logo" style="width:28px;height:28px;font-size:8px">LOGO</span><span style="font-size:10px">★ BAŞARI BELGESİ ★</span><span style="font-size:18px">🎖️</span></div>
          <div class="dmpb-cert-mid" style="padding:10px 0;margin:8px 0"><b style="font-size:15px">Zeynep Demir</b><small style="font-size:10.5px">Haftanın İngilizce Yıldızı</small></div>
          <div class="dmpb-cert-f" style="font-size:9.5px"><span>Atatürk Ortaokulu</span><em>Öğrt. İmza</em></div>
        </div>
      </article>`
    },
    {
      pill: '🎁 Hediye',
      html: `<article class="dmpb-card dmpb-gift">
        <div><span class="dmpb-tag" style="background:#db2777;color:#fff;margin-bottom:6px">🎁 SINIF MOTİVASYONU</span><h3>Öğrencine 5 Gün Pro Hediye Et</h3><p>Her ay seçtiğin bir öğrencine 5 günlük Premium Pro hediye et; sınıfın yıldızını ödüllendir!</p></div>
        <div class="dmpb-ticket" style="padding:16px;margin:auto 0">
          <div class="dmpb-ticket-h" style="font-size:10px"><span>★ VIP ÖĞRENCİ HEDİYE BİLETİ</span><span>AYDA 1</span></div>
          <div class="dmpb-ticket-b" style="gap:12px"><span class="dmpb-ticket-i" style="width:46px;height:46px;font-size:26px">🎁</span><div><b style="font-size:16px">5 Gün Premium Pro</b><small style="font-size:11px">Tek tıkla öğrenci hesabına tanımla</small></div></div>
        </div>
      </article>`
    },
    {
      pill: '⭐ Kişisel Pro',
      html: `<article class="dmpb-card dmpb-pro">
        <div><span class="dmpb-tag" style="background:#5b21b6;color:#fde047;margin-bottom:6px">⭐ HEPSİ DAHİL</span><h3>Kişisel Pro + Sınırsız Sınıf</h3><p>Kendi kişisel parkurunda sınırsız enerji &amp; tüm oyunlar + sınırsız sınıf ve 30 günlük PDF/CSV raporlar!</p></div>
        <div class="dmpb-split" style="gap:10px;margin:auto 0">
          <div class="dmpb-inf" style="padding:16px"><strong style="font-size:34px">∞</strong><span style="font-size:11px">Kişisel Parkur<br>Sınırsız Oyun</span></div>
          <div class="dmpb-chart" style="padding:14px"><div class="dmpb-bars" style="height:56px"><i></i><i></i><i></i><i></i></div><span style="font-size:10px">Sınırsız Sınıf · 30g PDF</span></div>
        </div>
      </article>`
    }
  ];

  function open({ isValid, onExplore }) {
    if (document.getElementById('dmTeacherProShowcase') || document.querySelector('dialog[open]')) return false;
    const dialog = document.createElement('dialog');
    dialog.id = 'dmTeacherProShowcase';
    dialog.setAttribute('aria-label', 'Öğretmen Premium Pro Tanıtımı');
    dialog.innerHTML = `<style>${CSS}</style>
      <div class="dmpb-shell"><div class="dmpb-in">
        <header class="dmpb-head">
          <span class="dmpb-badge">♛ ÖĞRETMEN PREMIUM PRO</span>
          <div class="dmpb-titlebox">
            <h1>Ücretsizle harikasın. <span>Pro ile efsane ol!</span></h1>
            <p>Temel araçlar hep ücretsiz — ama bu süper güçleri kaçırmak istemeyeceksin.</p>
          </div>
          <button type="button" class="dmpb-close" data-close aria-label="Kapat">✕</button>
        </header>

        <div class="dmpb-desk">
          <div class="dmpb-row-top">
            <article class="dmpb-card dmpb-exam">
              <div><h3>Akıllı Sınav Üretici<span class="dmpb-tag">MEB KAZANIMLI</span></h3><p>5–12. sınıf <strong>Yazılı, Dinleme ve Konuşma</strong> sınavları + cevap anahtarı tek tıkla!</p></div>
              <div class="dmpb-exam-grid">
                <div class="dmpb-ex dmpb-ex-w"><div class="dmpb-ex-h"><span>YAZILI</span><span>A4 PDF</span></div><div class="dmpb-paper"><div class="dmpb-paper-h"><span>MEB Senaryo</span><span style="color:#d97706">100P</span></div><i></i><i></i></div><div class="dmpb-ex-f">Cevap Anahtarlı ✓</div></div>
                <div class="dmpb-ex dmpb-ex-l"><div class="dmpb-ex-h"><span>DİNLEME</span><span>MP3</span></div><div class="dmpb-wave"><span></span><span></span><span></span><span></span><span></span></div><div class="dmpb-ex-f">Stüdyo Ses Kaydı 🎧</div></div>
                <div class="dmpb-ex dmpb-ex-s"><div class="dmpb-ex-h"><span>KONUŞMA</span><span>RUBRİK</span></div><div class="dmpb-speak"><q>Describe your routine…</q><div><span style="color:#f59e0b">★★★★★</span><span style="color:#059669">25/25</span></div></div><div class="dmpb-ex-f">Ölçek &amp; Kartlar 🎤</div></div>
              </div>
            </article>

            <article class="dmpb-card dmpb-annual">
              <div><h3>Akıllı Otomatik Ödev &amp; Yıllık Plan<span class="dmpb-tag">YENİ</span></h3><p>Sınıf, konu ve gün seç veya yıllık planı bağla; her hafta ödevlerin ve PDF'lerin otomatik hazırlansın.</p></div>
              <div class="dmpb-tl">
                <div class="dmpb-steps"><div class="dmpb-step done"><b>✓</b>Hafta 14</div><div class="dmpb-step now"><b>15</b>Bu Hafta</div><div class="dmpb-step"><b>16</b>Sıradaki</div></div>
                <div class="dmpb-auto-pills">
                  <div class="dmpb-auto-pill"><span>🚀</span><div><b>Otomatik Ödev!</b><small>5/A · 28 öğrenci</small></div></div>
                  <div class="dmpb-auto-pill"><span>📄</span><div><b>PDF Hazır!</b><small>Ünite Föyü</small></div></div>
                </div>
              </div>
            </article>
          </div>

          <div class="dmpb-row-bot">
            <article class="dmpb-card dmpb-mat">
              <div><h3>✦ Materyal Asistanı</h3><p>Çalışma kâğıdı, konu ve görselli tema föyleri tek tıkla PDF.</p></div>
              <div class="dmpb-fan">
                <div class="dmpb-leaf l1"><b>Çalışma</b><i></i><i></i></div>
                <div class="dmpb-leaf l2"><b style="color:#b45309">Tema Föyü</b><svg viewBox="0 0 80 38" style="width:100%;border-radius:5px;background:#e0f2fe"><circle cx="62" cy="11" r="6" fill="#facc15"/><path d="M0 38 L24 16 L46 38 Z" fill="#10b981"/><path d="M32 38 L56 18 L80 38 Z" fill="#059669"/></svg><b style="color:#059669">Renkli PDF ✓</b></div>
                <div class="dmpb-leaf l3"><b>Konu Föyü</b><i></i><i></i></div>
              </div>
            </article>

            <article class="dmpb-card dmpb-id">
              <div><h3>🏅 Materyal Kimliğim</h3><p>PDF'lerde okul logon, adın ve özel öğrenci başarı belgeleri.</p></div>
              <div class="dmpb-cert">
                <div class="dmpb-cert-h"><span class="dmpb-cert-logo">LOGO</span><span>BAŞARI BELGESİ</span><span>🎖️</span></div>
                <div class="dmpb-cert-mid"><b>Zeynep Demir</b><small>Haftanın Yıldızı</small></div>
                <div class="dmpb-cert-f"><span>Atatürk O.O.</span><em>Öğrt. İmza</em></div>
              </div>
            </article>

            <article class="dmpb-card dmpb-gift">
              <div><h3>🎁 Öğrencine Hediye</h3><p>Her ay 1 öğrencine 5 günlük Premium Pro hediye et!</p></div>
              <div class="dmpb-ticket">
                <div class="dmpb-ticket-h"><span>★ VIP BİLET</span><span>1 / AY</span></div>
                <div class="dmpb-ticket-b"><span class="dmpb-ticket-i">🎁</span><div><b>5 Gün Pro</b><small>Anında tanımla</small></div></div>
              </div>
            </article>

            <article class="dmpb-card dmpb-pro">
              <div><h3>⭐ Kişisel Pro + ∞</h3><p>Sınırsız enerji &amp; oyunlar, sınırsız sınıf ve 30 günlük rapor.</p></div>
              <div class="dmpb-split">
                <div class="dmpb-inf"><strong>∞</strong><span>Kişisel Pro</span></div>
                <div class="dmpb-chart"><div class="dmpb-bars"><i></i><i></i><i></i><i></i></div><span>30g PDF</span></div>
              </div>
            </article>
          </div>
        </div>

        <div class="dmpb-mob">
          <div class="dmpb-pills" role="tablist" data-mob-pills></div>
          <div class="dmpb-stage" data-mob-stage></div>
          <div class="dmpb-nav">
            <button type="button" class="dmpb-arrow" data-prev>‹ Önceki</button>
            <div class="dmpb-dots" data-mob-dots></div>
            <button type="button" class="dmpb-arrow" data-next>Sonraki ›</button>
          </div>
        </div>

        <footer class="dmpb-foot">
          <button type="button" class="dmpb-cta" data-explore>
            <span>♛ Öğretmen Premium Pro'ya Geç</span>
            <em>Yıllık %29 avantaj · İstediğin zaman iptal</em>
          </button>
          <button type="button" class="dmpb-skip" data-close>Şimdi değil, ücretsiz devam et</button>
        </footer>
      </div></div>`;

    let idx = 0, touchX = null;
    const pillsHost = dialog.querySelector('[data-mob-pills]');
    const stageHost = dialog.querySelector('[data-mob-stage]');
    const dotsHost = dialog.querySelector('[data-mob-dots]');

    function renderMob() {
      pillsHost.innerHTML = MOB_SLIDES.map((s, i) => `<button type="button" role="tab" aria-selected="${i === idx}" data-go="${i}">${s.pill}</button>`).join('');
      stageHost.innerHTML = MOB_SLIDES[idx].html;
      dotsHost.innerHTML = MOB_SLIDES.map((_, i) => `<button type="button" aria-label="Özellik ${i + 1}" aria-current="${i === idx}" data-go="${i}"></button>`).join('');
      pillsHost.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
    const go = n => { idx = (n + MOB_SLIDES.length) % MOB_SLIDES.length; renderMob(); };
    renderMob();

    dialog.addEventListener('click', e => {
      const g = e.target.closest('[data-go]');
      if (g) { go(Number(g.dataset.go)); return; }
      if (e.target.closest('[data-prev]')) { go(idx - 1); return; }
      if (e.target.closest('[data-next]')) { go(idx + 1); return; }
      if (e.target.closest('[data-close]')) { dialog.close(); return; }
      if (e.target.closest('[data-explore]')) {
        dialog.close();
        if (typeof onExplore === 'function') onExplore();
      }
    });
    stageHost.addEventListener('touchstart', e => { touchX = e.touches?.[0]?.clientX ?? null; }, { passive: true });
    stageHost.addEventListener('touchend', e => {
      if (touchX == null) return;
      const dx = (e.changedTouches?.[0]?.clientX ?? touchX) - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? idx + 1 : idx - 1);
    }, { passive: true });

    document.body.append(dialog);
    const guard = setInterval(() => {
      if (typeof isValid === 'function' && !isValid()) dialog.close();
    }, 600);
    dialog.addEventListener('close', () => { clearInterval(guard); dialog.remove(); }, { once: true });

    try {
      dialog.showModal();
      return true;
    } catch {
      clearInterval(guard);
      dialog.remove();
      return false;
    }
  }

  async function maybeShow({ credential, scope = '', isValid, onExplore }) {
    if (!credential || seenToday(scope) || document.querySelector('dialog[open]')) return false;
    if (typeof isValid === 'function' && !isValid()) return false;
    const eligible = await isNonPremiumTeacher(credential);
    if (!eligible || seenToday(scope) || document.querySelector('dialog[open]')) return false;
    if (typeof isValid === 'function' && !isValid()) return false;
    const shown = open({ isValid, onExplore });
    if (shown) markSeenToday(scope);
    return shown;
  }

  window.DMTeacherProShowcase = { maybeShow, open, seenToday };
})();
