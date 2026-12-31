/* Diji-Medu Öğretmen Premium Pro — 2026-2027 Yıllık Plan & Haftalık Kazanım Rehberi (Özgün 3D Papi Tasarımı) */
(function (global) {
  'use strict';

  const DATA_URL = 'data/annual-plans-2026-2027.json?v=20261228-functions-2';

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

  const boardMemory=new Map();
  const readJson = (k, fb) => { if(global.dmSmartboardMode)return boardMemory.get(k)??fb; try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
  const writeJson = (k, v) => { if(global.dmSmartboardMode){boardMemory.set(k,v);return;} try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function timeOptions() {
    const out = [];
    for (let h = 0; h <= 23; h++) for (const m of ['00', '15', '30', '45']) out.push(`${String(h).padStart(2, '0')}:${m}`);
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

  function notebookOutcomeParts(value) {
    const raw=String(value||'').trim();
    const m=raw.match(/^((?:ENG|E|DYK|BEP)\.?\d+(?:\.[A-Za-z0-9]+)+)\.?\s*(?:\([^)]+\))?\s*[:.]?\s+([\s\S]+)$/);
    return m ? {code:m[1],description:m[2]} : {code:'',description:raw};
  }
  function isMaarif(plan) {
    return plan.type==='maarif'||(!plan.type&&/maarif/i.test(plan.typeLabel||''));
  }
  function notebookItems(plan,week) {
    if(week.isHoliday)return [];
    if(isMaarif(plan))return (week.outcomes||[]).filter(o=>notebookOutcomeParts(o).code.startsWith('ENG.'));
    return String(week.subThemes||'').split(/\s*·\s*/).map(v=>v.trim()).filter(Boolean);
  }
  function notebookText(plan, week, selected=notebookItems(plan,week)) {
    if(!selected.length)return '';
    if(isMaarif(plan)){
      const codes=[...new Set(selected.map(notebookOutcomeParts).map(x=>x.code).filter(x=>x.startsWith('ENG.')))];
      return codes.length?'Learning outcome numbers "'+codes.join(', ')+'" have been covered.':'';
    }
    return 'Students will be able to "'+selected.join(' · ').replace(/[.\s]+$/,'').replace(/"/g,"'")+'".';
  }
  global.DMAnnualNotebookText=notebookText;

  // =========================================================================
  // MAIN STUDIO VIEW: window.DMAnnualPlansStudio
  // =========================================================================
  global.DMAnnualPlansStudio = async function (root, { request, identityRequest, onBack, isOwner, account = "", free=false, upgrade, initialPlanId }) {
    let closed = false;
    const active = () => !closed && root.isConnected && (!isOwner || isOwner());

    const app = el('section', 'dm-ap-app');
    app.style.cssText='max-width:none;padding-bottom:0;background:#f6f6fc';
    app.append(el('div', 'dm-ap-body', '2026–2027 yıllık planları yükleniyor...'));
    root.replaceChildren(app);

    let data;
    try { data = await loadDataset(); }
    catch (e) {
      if (!active()) return () => {};
      const exit=el('button','dm-ap-btn','Geri');exit.onclick=onBack;
      app.replaceChildren(el('div','dm-ap-body',e.message || 'Plan verisi yüklenemedi.'),exit);
      return () => { closed = true; };
    }
    if (!active()) return () => {};

    const plans = data.plans || [];
    const byId = new Map(plans.map(p => [p.id, p]));
    const today = todayTR();

    let screen='home',selectedGrade=5,selectedPlanId='5-maarif';
    const host=el('div','');host.style.flex='1';app.replaceChildren(host);
    const ui=host.attachShadow({mode:'open'});
    const panel=el('div','dm-ap-body dm-ap-tool-panel');panel.hidden=true;app.append(panel);
    const style=el('style','',`
*{box-sizing:border-box}:host{display:block;margin:0;font:15px/1.45 "Nunito","Segoe UI",Arial,sans-serif;color:#192b45;background:#e7eef3;--red:#d84037;--line:#e6ebef;--grey:#566b83}button,input,select{color:inherit;font:inherit;border:0;min-height:44px;border-radius:14px;padding:9px 12px;background:white}button{cursor:pointer;font-weight:750;display:flex;align-items:center;justify-content:center;gap:7px;touch-action:manipulation}button:active{transform:scale(.97)}button:disabled{opacity:.35}button:hover{filter:brightness(.97)}svg{width:21px;height:21px;flex:none}h1,h2,h3,p{margin:0}h1{font-size:24px;letter-spacing:-.8px}h2{font-size:21px;letter-spacing:-.6px}h3{font-size:17px}.flex,header,nav{display:flex;align-items:center;gap:9px}.between,header{justify-content:space-between}.small,small{font-size:13px;color:var(--grey);font-weight:600}.app{max-width:540px;min-height:100%;margin:auto;background:#f5f7fa;padding:calc(16px + env(safe-area-inset-top)) 17px calc(100px + env(safe-area-inset-bottom));position:relative}header{margin-bottom:16px}header small{color:var(--red);font-size:14px;font-weight:900;letter-spacing:-.4px}header button,.round{width:44px;border:1px solid var(--line);padding:0}.bar{display:flex;gap:7px;overflow:auto;scrollbar-width:none;margin:0 -17px;padding:0 17px 4px}.bar button{flex:none;background:white;border:1px solid var(--line);font-size:14px;min-width:50px}.bar .sel{background:#213957;color:white;border-color:#213957}.card{background:white;border-radius:20px;border:1px solid var(--line);padding:16px;margin-top:13px;box-shadow:0 3px 9px #182e4404}.plan{padding:12px 13px 14px;touch-action:pan-y}.planpick{background:transparent;justify-content:space-between;text-align:left;padding:0 3px;font-size:18px;letter-spacing:-.3px;min-width:0;flex:1}.planpick span{min-width:0;overflow-wrap:anywhere}.planpick small{display:block;font-size:13px;letter-spacing:0}.star{color:#bc7406;background:#fff6e4;width:44px;padding:0}.hero{position:relative;margin-top:12px;border-radius:16px;overflow:hidden;background:radial-gradient(circle at 91% 91%,#226d80 0 22%,transparent 22.4%),radial-gradient(circle at 93% 94%,#1b566d 0 32%,transparent 32.4%),linear-gradient(115deg,#122f4e,#17465e);padding:17px;color:white}.hero h2{font-size:25px;line-height:1.12;margin:10px 0 7px;max-width:74%;overflow-wrap:anywhere}.hero p{max-width:73%;font-size:14px;color:#e6f5ff}.tag{font-weight:800;font-size:12px;color:#9ff0de}.hero .pi-svg{position:absolute;width:31%;height:auto;right:-2%;bottom:4px;transform:rotate(7deg)}.p-lid,.p-eyeHappy,.p-eyeClosed,.p-fx,.p-glasses{display:none}.week{font-size:15px;line-height:1.28;flex:1;display:block;padding:0}.week small{display:block;font-size:12px;margin-top:3px}.date{margin-top:14px}.date .round{background:#eef3f8;border:none}.jump{font-size:13px;margin:0 auto -9px;color:var(--red)}.note{font-size:15px;color:#354c64;line-height:1.5;margin:11px 0 14px;overflow-wrap:anywhere}.primary{background:#e4473f;color:white;width:100%;min-height:48px;font-size:16px;box-shadow:0 5px 10px #ca46321a}.link{background:none;color:var(--red);font-size:14px;padding:0 5px}.row{width:100%;text-align:left;justify-content:flex-start;line-height:1.4;padding:12px 4px;gap:12px}.row+.row{border-top:1px solid var(--line);border-radius:0}.row span{flex:1}.row small{display:block;margin-top:3px}.row i,.badge{display:grid;place-items:center;background:#e6f5ef;color:#147561;width:38px;height:38px;border-radius:12px;font-style:normal;font-size:14px;flex:none}.actions{padding:4px 13px}.actions button:nth-child(2) i{background:#eeeaff;color:#6b56ac}nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);background:white;width:min(100%,540px);padding:8px 9px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--line);box-shadow:0 -6px 25px #17364508;z-index:3;gap:3px}nav button{flex:1;flex-direction:column;gap:3px;font-size:12px;color:#64758a;padding:6px 0}nav .sel,.sel{background:#ffebe8;color:#bc342f}nav svg{width:23px;height:23px}dialog{padding:0;margin:auto auto 0;border:0;border-radius:24px 24px 0 0;width:min(100%,540px);max-width:100%;max-height:88dvh;color:inherit;overscroll-behavior:contain}dialog::backdrop{background:#10294370}body:has(dialog[open]){overflow:hidden}.head{position:sticky;top:0;background:white;z-index:1;padding:12px 18px 6px}.head button{background:#f1f4f8}.contents{padding:8px 18px calc(18px + env(safe-area-inset-bottom))}.search{width:100%;background:#f1f5f8;margin:6px 0 12px}.sub{font-size:13px;color:var(--grey);margin:14px 0 6px;font-weight:800}.result{font-size:15px;padding:12px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.result b{display:block;color:#137666;margin-bottom:4px}.pop{position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#143e47;color:white;border-radius:28px;padding:12px 20px;white-space:nowrap;z-index:5}.pop:empty,[hidden]{display:none!important}.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:12px 0}.grid button{background:#f2f6fa;padding:6px}.grid button.sel{background:#223b5a;color:white}.grid+input{border:1px solid var(--line);width:100%;margin-bottom:14px}.hint{text-align:center;font-size:12px;color:#697d90;margin-top:14px}.print{display:none}.field{width:100%;padding:12px;border:1px solid var(--line);height:140px;font:inherit}
@media(min-width:750px){.app{max-width:900px;padding:30px 35px 110px}.layout{display:grid;grid-template-columns:1.08fr 1fr;gap:16px;align-items:start}nav{width:900px;max-width:100%;justify-content:center}nav button{max-width:155px;flex-direction:row;font-size:15px;gap:9px}dialog{margin:auto;border-radius:24px}.hero{min-height:200px}.hero h2{margin-top:20px}.hero p{font-size:16px}.hint{margin-top:28px}}
@media(max-width:355px){.app{padding-inline:11px}.bar{margin-inline:-11px;padding-inline:11px}.hero{padding:13px}.week small{font-size:11px}.flex{gap:6px}.hero h2{font-size:21px}}

#start{max-width:560px;margin:auto}.intro{border-radius:22px;background:linear-gradient(118deg,#133052,#195a68);position:relative;padding:22px;color:white;margin:14px 0 24px}.intro h2{font-size:23px;letter-spacing:-.6px;line-height:1.17;max-width:72%}.intro p{color:#d0edf0;max-width:72%;margin-top:7px;font-size:14px}.intro .pi-svg{position:absolute;right:0;bottom:4%;width:28%;height:90%}
#start h3{display:flex;align-items:center;gap:10px;margin-bottom:12px}#start h3 b{border-radius:10px;background:#ffe4df;color:#b13228;display:grid;place-items:center;font-size:14px;width:28px;height:28px}
#levels{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:23px}#levels button{display:block;border:1px solid #e2e8ee;padding:8px 1px;font-size:19px;line-height:1.2}#levels small{display:block;font-size:12px;margin-top:3px}#levels .sel{background:#dc453a;color:white;border-color:#dc453a;box-shadow:0 3px 8px #c34a352b}#levels .sel small{color:#fff}
#options{display:grid;gap:9px}#options button{border:1px solid #e1e9ec;padding:12px;border-radius:16px;gap:9px}#options i{background:#e0f4ef}#options button:nth-child(2) i{background:#f1eafa;color:#7450a1}#options button:nth-child(n+3) i{background:#fff1df;color:#955323}#options p{padding:18px;border:1px dashed #c6d2df;border-radius:14px;text-align:center;color:#52647b}
.app:has(#start:not([hidden]))>:not(header):not(#start),.app:has(#start:not([hidden])) header .flex,#grades,#out{display:none}
.app:has(#start:not([hidden])){max-width:610px;padding-bottom:calc(100px + env(safe-area-inset-bottom))}
#learning article{padding:14px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}
#learning article:last-child{padding-bottom:2px}#learning article b{display:inline-block;color:#116957;background:#e5f5f1;padding:4px 9px;font-size:13px;border-radius:8px;margin-bottom:8px}
#learning h3{margin-bottom:12px}.app[hidden]{display:none!important}#learning .goal-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px}#learning .goal-toolbar h3{flex:1 1 auto;margin:0}#learning .goal-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#learning .goal-actions button{font-size:13px;min-height:44px;padding:7px 10px}#notifyPrefs{background:#fff4dc;color:#9c5511;border:1px solid #f3dbad;border-radius:12px}#notifyPrefs svg{width:18px;height:18px}@media(max-width:480px){#learning .goal-toolbar{align-items:flex-start}#learning .goal-actions{width:100%;justify-content:space-between}#learning .goal-actions button{font-size:12px;padding:6px 8px}}#learning .flex{margin-bottom:8px}#learning .flex h3{margin:0}#learning p{font-size:16px;line-height:1.5}.plan{margin-top:0}#swipe .hero{padding:12px 15px;min-height:0;margin-top:10px}#swipe .hero h2{font-size:22px;margin:4px 0}#swipe .hero p{max-width:100%;font-size:13px}#swipe .hero svg{display:none}
#swipe .date{margin-top:10px}#swipe .planpick small{color:var(--red)}#swipe .planpick{font-size:16px;justify-content:flex-start}#learncopy{display:none}#out+button{border:0}#quick{margin-bottom:15px}#quick button{color:#b3342d;width:100%;border:1px solid #f8d0ca}
@media(min-width:750px){#learning{margin-top:0}.plan{position:sticky;top:20px}}

:host{background:#f5f7fa;display:block;min-height:100%;width:100%;color-scheme:light}
.app{padding-top:calc(12px + env(safe-area-inset-top));overflow-wrap:anywhere}
header{gap:6px}header h1{font-size:21px}
#exit{border:0;background:transparent;width:35px}#download{margin:0 0 15px;min-height:48px}
#swipe .hero{margin:6px 0}#swipe .date{margin:7px 0 0}
#done{margin-top:12px;border:1px solid #d9e5ec;background:#fff;padding:8px 10px;border-radius:15px}
#done[aria-pressed=true]{background:#e1f6eb;color:#13604a;border-color:#c1e9d5}
#done span{font-size:14px}#done i{height:30px;width:30px}
#learning{margin-top:13px}
#extra{padding:12px 0;border-bottom:1px solid #e6ebef}
#extra summary{cursor:pointer;font-weight:750;padding:6px 0}
#extra p{margin:6px 0 12px;white-space:pre-line}
#extra textarea{height:100px;border-radius:12px}
#extra label{font-weight:750}
#sheet{z-index:5}
@media(min-width:750px){.layout{grid-template-columns:1fr 1.06fr}.plan{position:static}.left{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;grid-column:1/-1;align-items:start}.left .card{margin:0}.left .plan{grid-row:1/3}#done{grid-column:2}.layout>div:last-child{grid-column:1/-1}#learning{margin-top:0}}
@media(max-width:365px){header small{font-size:11px}header h1{font-size:18px}#start h3{font-size:16px}}
`);
    style.textContent+="\n:host{--red:#0d756c;--line:#dfe8e6;background:#f4f7f6;color:#132f36}\n.app{background:#f4f7f6;max-width:1060px}\nheader small{color:#0d756c}header h1{font-size:24px;font-weight:900}\n#swipe .hero{background:#153d46;border-radius:13px;padding:16px}\n#swipe .hero h2{max-width:100%;font-size:23px}#swipe .hero p{color:#d4eeeb}\n.notebook-card{background:#fffdf7;border:1px solid #e4d9bd;padding:20px;border-radius:20px;box-shadow:0 8px 24px #183a3910}\n.notebook-eyebrow{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;color:#696657;font-weight:750;font-size:12px}\n#notebookTitle{font-size:21px;color:#183e45;line-height:1.25;margin-top:12px}\n.notebook-hint{font-size:13px;color:#6c716c;margin-top:7px}\n.notebook-paper{margin:17px 0;background:repeating-linear-gradient(180deg,#fffdf9 0,#fffdf9 31px,#e9e2cf 32px);border-left:3px solid #d79977;padding:4px 15px 5px 18px;border-radius:3px 9px 9px 3px}\n#summary{font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:32px;margin:0;color:#183238;white-space:pre-wrap;overflow-wrap:anywhere;font-weight:500}\n.notebook-card #copy{background:#127568;min-height:48px;box-shadow:none}\n#learning{border-radius:20px;padding:18px;background:#fff}\n#learning article{padding:10px 0}.goal-choice{display:flex;align-items:flex-start;gap:12px;cursor:pointer}\n.goal-choice input{min-height:0;width:22px;height:22px;margin:3px 0 0;accent-color:#127568;flex:none;padding:0}\n.goal-detail{min-width:0;flex:1}#learning article b{background:#dbf1ed;color:#0c665e;font-weight:850;padding:4px 8px}\n#learning p{font-size:15px;line-height:1.48}\n#notifyPrefs{background:#edf7f5;border-color:#cde8e2;color:#12685d}\nnav .sel,.sel{background:#e1f2ef;color:#096b60}\n@media(min-width:750px){.app{padding:24px 26px 110px}.left{grid-template-columns:minmax(245px,.8fr) minmax(0,1.45fr);gap:12px 18px}.left .plan{grid-row:1/3;align-self:start}.notebook-card{min-width:0}#done{margin-top:0}nav{width:min(100%,1060px)}}\n@media(max-width:480px){.notebook-card{padding:16px}#summary{font-size:17px}.notebook-eyebrow{font-size:12px}.goal-choice{gap:9px}}\n";
    style.textContent+="\n:host{--red:#d14c39;--line:#f1dfd6;color:#263343;background:#faf5ef}.app{background:#faf5ef}\nheader small{color:#bd4a35}.card{border-radius:16px;border-color:#eaded7}.plan{background:#fff}.notebook-card{background:white;border:0;border-top:6px solid #d14c39;box-shadow:0 8px 30px #56413414;border-radius:14px}\n.notebook-paper{background:#fff5eb;border:0;border-radius:14px;padding:18px 20px}.notebook-eyebrow{color:#b74732}#notebookTitle{font-size:24px;color:#202b3c}#summary{font-family:system-ui,sans-serif;font-size:19px;line-height:1.6;font-weight:650;color:#262f42}\n.notebook-card #copy{background:#d14c39}#swipe .hero{background:#253d60}#learning{border-color:#eaded7}#learning article b{background:#fce6dc;color:#a23d2c}#notifyPrefs{background:#fff0df;border-color:#efdbc5;color:#8f4b19}.goal-choice input{accent-color:#d14c39}nav .sel{background:#fbe2dd;color:#ad3c2b}\n@media(min-width:750px){.left{display:contents}.layout{grid-template-columns:1fr 1fr;gap:16px}.left .plan{grid-column:1/-1;grid-row:1;display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:12px;align-items:center}.plan .hero{margin:0!important}.plan .date{margin:0!important}.plan .jump{grid-column:3}.notebook-card{grid-column:1/-1;grid-row:2}#done{grid-column:1/-1;grid-row:3}.layout>div:last-child{grid-column:1/-1;grid-row:4}#goals{display:grid;grid-template-columns:1fr 1fr;gap:0 24px}.notebook-card .primary{max-width:330px}}\n\n.function-choices{grid-column:1/-1;background:#fff5eb;padding:14px;border-radius:12px;margin:4px 0 12px}.function-choices strong{display:block;margin-bottom:10px}.function-choices .goal-choice{padding:7px 0;align-items:center}#swipe .hero h2{max-width:100%}.notebook-hint{color:#536075}\n";
    ui.innerHTML=`<div class=app><header><button id=exit aria-label="Geri"></button><div style="flex:1"><small>DijiMedu　·　2026–2027</small><h1>Kazanımlar</h1></div><div class=flex><button id=find aria-label="Planlarda ara"></button><button id=pdf aria-label="Yıllık Plan İndir"></button></div></header><section id=start><div class=intro><h2>Bu hafta ne işleyeceğiz?</h2><p>Haftanın kazanımlarını görmek için planınızı seçin.</p></div><button class=primary id=download>Yıllık Plan İndir</button><div id=quick></div><h3><b>1</b> Sınıfınızı seçin</h3><div id=levels></div><h3 id=step><b>2</b> Plan türünü seçin</h3><div id=options aria-live=polite></div></section>

<div class=layout><div class=left><section class="card plan" id=swipe><div class=flex><button class=planpick id=choose></button><button id=star class=star aria-label="Favorilere ekle"></button></div>
<div class=hero><div class=tag id=topic></div><h2 id=theme></h2><p id=subject></p><svg class="pi-svg" viewBox="0 0 400 440" aria-hidden="true"><defs><radialGradient id="pib" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#5FE3D5"/><stop offset=".55" stop-color="#22BFB2"/><stop offset="1" stop-color="#128E8F"/></radialGradient><linearGradient id="piw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1DAFA6"/><stop offset=".7" stop-color="#1688A3"/><stop offset="1" stop-color="#6A47E8"/></linearGradient><linearGradient id="pic" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5B33D6"/><stop offset="1" stop-color="#A47CFF"/></linearGradient><linearGradient id="pik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC14D"/><stop offset="1" stop-color="#FF8A1C"/></linearGradient><radialGradient id="pig" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#D4FFF6"/><stop offset="1" stop-color="#8FE8DA"/></radialGradient><clipPath id="piL"><ellipse cx="168" cy="186" rx="25" ry="28"/></clipPath><clipPath id="piR"><ellipse cx="232" cy="186" rx="25" ry="28"/></clipPath></defs><ellipse class="p-shadow" cx="200" cy="372" rx="78" ry="11" fill="#1B1F3B" opacity=".12"/><g class="p-root"><g class="p-tilt"><g stroke="#FF9F1C" stroke-width="8" stroke-linecap="round" fill="none"><path d="M176 345 l-10 19 M176 345 l0 21 M176 345 l10 19"/><path d="M224 345 l-10 19 M224 345 l0 21 M224 345 l10 19"/></g><path d="M232 318 C 262 330, 282 352, 286 372 C 266 368, 246 352, 228 334 Z" fill="#6A47E8"/><path d="M222 324 C 246 342, 258 364, 258 384 C 240 374, 226 356, 214 336 Z" fill="#1688A3"/><g class="p-body"><g class="p-crest"><g class="p-crestIn"><path d="M186 124 C 168 104, 156 84, 154 64 C 172 72, 190 94, 198 120 Z" fill="#6236D9"/><path d="M214 120 C 226 98, 240 84, 254 76 C 250 96, 236 114, 220 126 Z" fill="#6236D9"/><path d="M190 124 C 182 92, 190 58, 206 38 C 216 64, 216 98, 210 124 Z" fill="url(#pic)"/><path d="M203 52 C 198 72, 198 92, 201 110" stroke="#C9B3FF" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/></g></g><path d="M200 110 C 264 110, 294 150, 294 210 L 292 272 C 290 322, 254 348, 200 348 C 146 348, 110 322, 108 272 L 106 210 C 106 150, 136 110, 200 110 Z" fill="url(#pib)"/><path d="M200 236 C 242 236, 264 268, 260 302 C 256 332, 232 344, 200 344 C 168 344, 144 332, 140 302 C 136 268, 158 236, 200 236 Z" fill="url(#pig)"/><path d="M172 276 q10 8 20 0 M208 276 q10 8 20 0 M188 300 q12 9 24 0 M164 304 q8 7 16 0 M220 304 q8 7 16 0" stroke="#5FCFC0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/><ellipse cx="200" cy="190" rx="82" ry="50" fill="#C9FFF4" opacity=".55"/><path d="M146 140 C 160 126, 178 120, 194 120" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".45"/><g class="p-eyeOpen"><ellipse cx="168" cy="186" rx="25" ry="28" fill="#fff"/><g class="p-pupil"><circle cx="171" cy="190" r="13" fill="#1B1F3B"/><circle cx="176" cy="184" r="4.8" fill="#fff"/><circle cx="166" cy="196" r="2" fill="#fff"/></g><g clip-path="url(#piL)"><rect class="p-lid" x="140" y="100" width="56" height="58" fill="#1FB3A6"/></g></g><g class="p-eyeOpen"><ellipse cx="232" cy="186" rx="25" ry="28" fill="#fff"/><g class="p-pupil"><circle cx="235" cy="190" r="13" fill="#1B1F3B"/><circle cx="240" cy="184" r="4.8" fill="#fff"/><circle cx="230" cy="196" r="2" fill="#fff"/></g><g clip-path="url(#piR)"><rect class="p-lid" x="204" y="100" width="56" height="58" fill="#1FB3A6"/></g></g><g class="p-eyeHappy" stroke="#1B1F3B" stroke-width="7" stroke-linecap="round" fill="none"><path d="M148 196 Q168 170 188 196"/><path d="M212 196 Q232 170 252 196"/></g><g class="p-eyeClosed" stroke="#1B1F3B" stroke-width="6" stroke-linecap="round" fill="none"><path d="M148 190 Q168 204 188 190"/><path d="M212 190 Q232 204 252 190"/></g><path class="p-brow p-browL" d="M146 152 Q166 141 186 149" stroke="#6236D9" stroke-width="8" stroke-linecap="round" fill="none"/><path class="p-brow p-browR" d="M214 149 Q234 141 254 152" stroke="#6236D9" stroke-width="8" stroke-linecap="round" fill="none"/><ellipse class="p-cheek" cx="138" cy="224" rx="13" ry="8" fill="#FF7AA8" opacity=".45"/><ellipse class="p-cheek" cx="262" cy="224" rx="13" ry="8" fill="#FF7AA8" opacity=".45"/><ellipse class="p-mouth" cx="200" cy="234" rx="13" ry="9" fill="#7A2340"/><path class="p-jaw" d="M185 226 C 190 248, 210 248, 215 226 C 208 232, 192 232, 185 226 Z" fill="#E0730A"/><path d="M181 207 C 188 197, 212 197, 219 207 C 227 220, 220 240, 204 250 C 199 253, 195 249, 197 243 C 192 232, 183 221, 181 207 Z" fill="url(#pik)"/><path d="M190 206 C 196 202, 206 202, 210 206" stroke="#FFE2A8" stroke-width="4" stroke-linecap="round" fill="none"/><g class="p-glasses"><rect x="128" y="168" width="144" height="10" fill="#111"/><path d="M138 178 h56 v18 h-8 v8 h-40 v-8 h-8 Z" fill="#111"/><path d="M206 178 h56 v18 h-8 v8 h-40 v-8 h-8 Z" fill="#111"/><g fill="#fff"><rect x="148" y="182" width="8" height="8"/><rect x="156" y="190" width="8" height="8"/><rect x="216" y="182" width="8" height="8"/><rect x="224" y="190" width="8" height="8"/></g></g></g><g class="p-wingL"><path d="M122 210 C 90 214, 76 252, 82 288 C 86 306, 106 306, 114 292 C 122 272, 128 240, 122 210 Z" fill="url(#piw)"/><path d="M100 250 q8 10 18 8 M94 272 q8 9 18 6" stroke="#0F7A86" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></g><g class="p-wingR"><path d="M278 210 C 310 214, 324 252, 318 288 C 314 306, 294 306, 286 292 C 278 272, 272 240, 278 210 Z" fill="url(#piw)"/><path d="M300 250 q-8 10 -18 8 M306 272 q-8 9 -18 6" stroke="#0F7A86" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></g></g></g><g class="p-fx p-sparkles" fill="#FFC93C"><path d="M70 120 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 Z"/><path style="animation-delay:.25s" d="M330 100 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5 Z"/><path style="animation-delay:.5s" fill="#A47CFF" d="M346 250 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 Z"/><path style="animation-delay:.4s" fill="#A47CFF" d="M54 260 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 Z"/></g><g class="p-fx p-exclaim"><text x="300" y="110" font-family="Nunito,system-ui,sans-serif" font-weight="900" font-size="58" fill="#FF6B4A">!</text></g><path class="p-fx p-tear" d="M150 214 C 150 214, 140 228, 140 234 a10 10 0 0 0 20 0 C 160 228, 150 214, 150 214 Z" fill="#7FD3FF"/><path class="p-fx p-heart" d="M330 170 c-8 -12 -26 -6 -24 8 c2 10 14 18 24 26 c10 -8 22 -16 24 -26 c2 -14 -16 -20 -24 -8 Z" fill="#FF5C8A"/><g class="p-fx p-question" font-family="Nunito,system-ui,sans-serif" font-weight="900" fill="#7C4DFF"><text x="292" y="110" font-size="46">?</text><text x="322" y="78" font-size="30">?</text></g><g class="p-fx p-zzz" font-family="Nunito,system-ui,sans-serif" font-weight="900" fill="#5A31CC"><text x="270" y="120" font-size="30">Z</text><text x="270" y="120" font-size="24">z</text><text x="270" y="120" font-size="20">z</text></g><g class="p-fx p-confetti"><rect x="80" y="40" width="10" height="16" rx="2" fill="#FFC93C"/><rect x="140" y="20" width="10" height="16" rx="2" fill="#7C4DFF" style="animation-delay:.3s"/><rect x="250" y="30" width="10" height="16" rx="2" fill="#FF5C8A" style="animation-delay:.6s"/><rect x="320" y="50" width="10" height="16" rx="2" fill="#2EC4B6" style="animation-delay:.15s"/><rect x="200" y="10" width="10" height="16" rx="2" fill="#FF9F1C" style="animation-delay:.9s"/><rect x="40" y="90" width="10" height="16" rx="2" fill="#2EC4B6" style="animation-delay:1.1s"/><rect x="350" y="110" width="10" height="16" rx="2" fill="#FFC93C" style="animation-delay:.45s"/></g></svg>
</div>
<div class="flex date"><button class=round id=prev aria-label="Önceki hafta"></button><button class=week id=week></button><button class=round id=next aria-label="Sonraki hafta"></button></div><button class=jump id=today>Bu haftaya dön</button></section>
<section class="card notebook-card"><div class="notebook-eyebrow"><span id=entryDate></span><span id=hours></span></div><h3 id=notebookTitle>Deftere yazılacak kazanım</h3><p class="notebook-hint" id=entryHint></p><div class="notebook-paper"><p class=note id=summary aria-live="polite"></p></div><button class=primary id=copy></button></section>
<button class=row id=done></button></div><div><section class=card id=learning><div class="goal-toolbar"><h3 id=amount>Kazanımlar</h3><div class="goal-actions"><button type=button id=notifyPrefs>Bildirim Tercihleri</button><button class=link id=allcopy>Tümünü kopyala</button></div></div><div id=goals></div><details id=extra><summary>Ders içeriği ve notlarım</summary><div id=fields></div></details></section></div></div></div><nav id=nav aria-label="Yıllık plan menüsü"></nav>
<dialog id=sheet><div class="flex between head"><h2 id=title></h2><button class=round id=close aria-label=Kapat></button></div><div class=contents id=content></div></dialog><div class=pop id=msg role=status></div><div class=print id=printPage></div>
`;
    style.textContent+=`
:host{--red:#6037cd;--line:#e8e5f4;color:#211b41;background:#f6f6fc;font-family:DMStudio,system-ui,sans-serif}
.app,.app:has(#start:not([hidden])){background:none;padding:14px 16px 32px;max-width:1050px}
header,#nav{max-width:1018px;margin:auto}
header{padding:calc(12px + env(safe-area-inset-top)) 16px 12px}
header h1{letter-spacing:-.9px;font-size:23px}
header small{font-size:12px;color:#6541c2;letter-spacing:.2px}
header:has(+ #nav + .app #start:not([hidden])) .flex,header:has(+ #nav + .app[hidden]) .flex{display:none}
#exit{width:40px;background:white;border:1px solid var(--line)}
#nav{position:sticky;inset:0 auto auto;transform:none;width:calc(100% - 28px);padding:4px;gap:3px;background:#eae8f6;border:0;border-radius:17px;box-shadow:0 0 0 5px #f6f6fc}
#nav button{max-width:none;flex-direction:row;gap:5px;font-size:clamp(11px,3.1vw,14px);background:none;border-radius:13px;min-height:41px;color:#635e7c}
#nav svg{width:17px;height:17px}
#nav .sel{background:white;color:#5625c6;box-shadow:0 2px 7px #30197215}
#start .intro,#swipe .hero{isolation:isolate;overflow:hidden;background:radial-gradient(circle at 90% 115%,#a98aff 0 19%,#ffffff17 19.3% 29%,transparent 29.3%),linear-gradient(115deg,#30206e,#673bda 72%,#9166fa);border-radius:24px;box-shadow:0 9px 20px #4823a21c;margin:3px 0 16px;padding:20px}
.intro h2{font-size:clamp(22px,6vw,29px);letter-spacing:-.8px;max-width:69%}.intro p{color:#ede8ff;font-size:13px;max-width:68%}
.intro .pi-svg{width:34%;bottom:3%;right:0;filter:drop-shadow(0 6px 7px #21124855)}
.intro:before{content:'✦';position:absolute;right:28%;top:12%;color:#ffdf80;font-size:22px}
#download{background:#eee9ff;color:#5025b5;border:1px solid #dfd5ff;box-shadow:none;margin:16px 0}
#quick:empty{display:none}#quick button{color:#52379e;border-color:#e1daf7;min-height:46px}
#start h3{font-size:17px;letter-spacing:-.4px}#start h3 b{background:#e7dfff;color:#592ac8}
#levels{grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:20px}
#levels button{border-radius:15px;border-color:var(--line);padding:10px 0;font-size:18px}
#levels small{font-size:11px}
#levels .sel,#copy{background:linear-gradient(125deg,#7346ee,#5227bf);box-shadow:0 5px 12px #5634bf2b;border-color:transparent}
#options button,.card,#done{border-radius:20px;border:1px solid var(--line);box-shadow:0 4px 14px #31207106}
#options button{padding:13px;gap:14px}#options i{width:44px;height:44px;border-radius:15px}
#swipe .hero{margin:12px 0;padding:18px}#swipe .hero .tag{color:#ffe899}#swipe .hero h2{font-size:26px;letter-spacing:-.7px}
#swipe .hero p{color:white;line-height:1.5}
#swipe .round{background:#eee9ff;color:var(--red)}
.notebook-card{border-top:0}.notebook-eyebrow{color:#633ac6}#notebookTitle{font-size:20px;letter-spacing:-.5px}
.notebook-paper{background:repeating-linear-gradient(#f5f3ff 0 27px,#e7e2f9 27px 28px);padding:12px 15px}
#summary{font-size:16px;line-height:28px;font-weight:600}
#learning article b,.function-choices{color:#5134a4;background:#f1ecff}.goal-choice input{accent-color:var(--red)}
#step{scroll-margin-top:65px}
button:active{scale:.97}
@media(max-width:360px){#nav svg{display:none}header h1{font-size:19px}header small{font-size:10px}#levels{gap:4px}}
@media(min-width:750px){#start{display:grid;grid-template-columns:1fr 1fr;gap:12px 28px;max-width:none;align-items:start}#start[hidden]{display:none}#start .intro,#quick,#download{grid-column:1}#start h3,#levels,#options{grid-column:2}#start h3:first-of-type{grid-row:1}#levels{grid-row:2}#start .intro{grid-row:1/3;min-height:180px;padding:28px}#quick{grid-row:3}#download{grid-row:4;margin:0}#start h3{margin:0}#levels{margin:0}#swipe .hero{margin:0}#start #options{grid-row:4}#step{grid-row:3}}
`;
    ui.prepend(style,ui.querySelector('header'),ui.querySelector('#nav'));
    const favs = new Set(readJson(FAVS_LS_KEY, []));
    const notes = readJson(NOTES_LS_KEY, {});
    const meta = Object.assign({ school: '', teacher: '', principal: '', approvalDate: '14 / 09 / 2026' }, readJson(META_LS_KEY, {}));
    let prefs = Object.assign({ popup_enabled: false, push_enabled: false, notify_time: '08:00', schedule: [] }, {});

    if (!free && identityRequest && (!meta.school || !meta.teacher)) {
      identityRequest('get', {}).then(res => {
        const p = res?.profile || res?.identity || {};
        let ch = false;
        if (!meta.school && p.school) { meta.school = p.school; ch = true; }
        if (!meta.teacher && p.teacher) { meta.teacher = p.teacher; ch = true; }
        if (ch) { writeJson(META_LS_KEY, meta); if (active() && screen === 'downloads' && !panel.querySelector('details[open]')) render(); }
      }).catch(() => {});
    }

    let prefsLoading=!!request, prefsLoadError=false;
    function loadPreferences(){
      if(!request)return;
      prefsLoading=true;prefsLoadError=false;
      request('get', {}).then(res => {
        if(!res?.ok||!res.prefs)throw Error('Tercihler yüklenemedi.');
        if (res?.ok && res.prefs && !scheduleEdited) {
          prefs = Object.assign({ popup_enabled: false, push_enabled: false, notify_time: '08:00', schedule: [] }, res.prefs);

        }
      }).catch(()=>{prefsLoadError=true}).finally(()=>{prefsLoading=false;if(active()&&screen==='schedule')render()});
    }
    loadPreferences();

    const plansForGrade = g => plans.filter(p => p.grade === g);
    const noteKey = (pid, slot) => `${pid}__${slot}`;


    let previous='home',scheduleEdited=false,focusNotifications=false;
    function syncNav(key){for(const b of ui.querySelectorAll('#nav button')){const selected=b.dataset.tab===key;b.classList.toggle('sel',selected);if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
    function restorePlanner(){if(!panel.hidden){screen=previous;panel.hidden=true;ui.querySelector('.app').hidden=false;host.style.flex='1';host.style.minHeight='';}syncNav('goals');root.scrollTop=0;}
    function openTool(next,notifications=false){
      if(global.dmSmartboardMode&&next==='schedule'){global.yoToast?.('Ders programını ve bildirimleri telefonundan düzenleyebilirsin.');return;}
      if(free&&!['downloads','schedule'].includes(next)){upgrade();return}
      if(panel.hidden)previous=screen;
      screen=next;ui.querySelector('.app').hidden=true;host.style.flex='0 0 auto';host.style.minHeight='0';panel.hidden=false;
      focusNotifications=notifications;
      syncNav(next==='schedule'?'program':next==='calendar'?'calendar':'goals');
      render();root.scrollTop=0;
    }
    function render(){
      if(!active()||panel.hidden)return;
      const bar=el('div','dm-ap-btn-row');
      const back=el('button','dm-ap-btn soft','‹ Geri');back.type='button';
      back.onclick=restorePlanner;
      bar.append(back,el('h3','',({downloads:'Yıllık Plan İndir',calendar:'Akademik takvim',schedule:'Ders programım'})[screen]));
      panel.classList.toggle('dm-ap-schedule-panel',screen==='schedule');panel.replaceChildren(bar);
      if(screen==='downloads')renderDownloads(panel);
      if(screen==='schedule')renderSchedule(panel);
      if(screen==='calendar')renderCalendar(panel);
      if(screen==='schedule'&&focusNotifications&&!prefsLoading&&!prefsLoadError){focusNotifications=false;requestAnimationFrame(()=>{if(active()&&screen==='schedule')panel.querySelector('#dm-ap-notifications')?.scrollIntoView({block:'start'})})}
    }

    function mountPlanner(dataset,records){
      const data=records.map(p=>[p.grade,p.typeLabel,p.weeks.map(w=>[w.weekNo,w.start,w.end,w.dateLabel,w.hours,w.theme,w.subThemes,w.outcomes||[],w.notebookSummary,w.holidayName])]);
      const $=s=>ui.getElementById(s),paths={find:'M17 17l5 5M19 10a9 9 0 1 1-18 0 9 9 0 1 1 18 0',pdf:'M6 8V3h12v5M6 17H2V9h20v8h-4M6 14h12v8H6zM17 11h1',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6L6 18',down:'M6 9l6 6 6-6',star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',copy:'M9 8h11v13H9zM5 16H3V3h12v2',book:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-4-3-10 1v14',cal:'M3 5h18v16H3zM3 10h18M8 2v5M16 2v5M8 15h2M14 15h2',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',check:'M5 12l5 5L20 6',box:'M3 3h18v18H3zM7 12l4 4 6-8',empty:'M3 3h18v18H3z'};
      const icon=(k,fill=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="'+(fill?'currentColor':'none')+'"><path d="'+paths[k]+'"/></svg>',esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),put=(k,t)=>$(k).textContent=t;
      for(let k of ['find','pdf','prev','next','close'])$(k).innerHTML=icon(k);
      
      const storageKey='dm-ap-progress:'+dataset.academicYear+':'+account;
      const saved=account?readJson(storageKey,{}):{};
      const state={p:Math.max(0,records.findIndex(p=>p.id===saved.lastPlan)),visited:byId.has(saved.lastPlan),
       fav:records.flatMap((p,i)=>favs.has(p.id)?[i]:[]),done:Array.isArray(saved.done)?saved.done:[],last:{}};
      let timer;
      function save(){
       if(account)writeJson(storageKey,{lastPlan:records[state.p].id,done:state.done});
       writeJson(FAVS_LS_KEY,state.fav.map(i=>records[i].id));
      }
      const ref=todayTR();
      const plan=()=>data[state.p],weeks=()=>plan()[2],current=()=>{let i=weeks().findIndex(w=>w[2]>=ref);return i<0?weeks().length-1:i},name=i=>data[i][0]+'. sınıf · '+data[i][1],num=w=>w[0]?w[0]+'. hafta':'Tatil',topic=w=>w[5]||w[9]||'Etkinlik haftası',key=()=>records[state.p].id+'-'+records[state.p].weeks[idx].slot;
      let idx=state.last[state.p]??current(), selectionKey='', selectedOutcomes=new Set();
      function toast(t){put('msg',t);clearTimeout(timer);timer=setTimeout(()=>put('msg',''),2000)}
      function btn(parent,label,fn,cl='row'){let b=document.createElement('button');b.type='button';b.className=cl;b.innerHTML=label;b.onclick=fn;parent.append(b);return b}
      function row(el,a,b,fn,s='next',active=false){return btn(el,'<span>'+esc(a)+'<small>'+esc(b)+'</small></span>'+icon(s),fn,'row'+(active?' sel':''))}
      function toggle(arr,id){if(arr.includes(id))arr.splice(arr.indexOf(id),1);else arr.push(id);save()}
      function render(i){if(!active())return;idx=i;state.last[state.p]=i;save();const [grade,label,ws]=plan(),w=ws[i],fav=state.fav.includes(state.p),done=state.done.includes(key());
      $('choose').innerHTML='<span>'+esc(label)+'<small>'+grade+'. sınıf · Planı değiştir</small></span>'+icon('down');$('star').innerHTML=icon('star',fav);$('star').setAttribute('aria-pressed',fav);$('star').setAttribute('aria-label',fav?'Favorilerden çıkar':'Favorilere ekle');
      let parts=topic(w).split(': ');put('topic',(parts.length>1?parts.shift():'İngilizce')+(idx===current()?'   ·   Bu hafta':''));put('theme',parts.join(': '));put('subject',w[6]||'');put('hours',w[4]?w[4]+' ders saati':'');
      $('week').innerHTML=num(w)+' ⌄<small>'+esc(w[3])+'</small>';$('prev').disabled=!i;$('next').disabled=i===ws.length-1;$('today').hidden=i===current();
      const selectionId=key();
      if(selectionId!==selectionKey){selectionKey=selectionId;selectedOutcomes=new Set(notebookItems(records[state.p],records[state.p].weeks[i]).map((_,i)=>i));}
      const realWeek=records[state.p].weeks[i],isCurrent=ref>=realWeek.start&&ref<=realWeek.end,holiday=dataset.holidays?.find(h=>h.date===ref);
      put('entryDate',isCurrent?new Intl.DateTimeFormat('tr-TR',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Istanbul'}).format(new Date(ref+'T12:00:00Z')):w[3]);
      put('notebookTitle',isCurrent&&!holiday?'Bugün deftere yazılacak kazanım':'Deftere yazılacak kazanım');
      put('entryHint',isCurrent&&holiday?holiday.name+' · Bugün resmî tatil.':(isMaarif(records[state.p])?'Haftanın kazanım kodları · İşlediklerinizi aşağıdan seçin.':'Haftanın dil işlevleri · İşlediklerinizi aşağıdan seçin.'));
      refreshNotebook();
      $('copy').innerHTML=icon('copy')+'Defter metnini kopyala';
      $('done').innerHTML='<i>'+icon(done?'box':'empty')+'</i><span>'+(done?'Hafta tamamlandı':'Tamamlandı olarak işaretle')+'</span>';$('done').setAttribute('aria-pressed',done);goals(w);extra()}
      function refreshNotebook(){
       const p=records[state.p],w=p.weeks[idx],available=notebookItems(p,w),items=available.filter((_,i)=>selectedOutcomes.has(i));
       put('summary',notebookText(p,w,items)||(available.length?'Kopyalamak için aşağıdan seçim yapın.':w.holidayName||'Bu hafta için kayıtlı kazanım yok.'));
       $('copy').disabled=!items.length;
      }
      function select(p,i){screen='detail';$('start').hidden=true;state.p=p;selectedGrade=records[p].grade;selectedPlanId=records[p].id;$('sheet').close();render(i??state.last[p]??current());root.scrollTop=0}
      function modal(t,n=0){put('title',t);let x=$('content');x.replaceChildren();[...$('nav').children].forEach((b,i)=>b.classList.toggle('sel',i===n));if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0;return x}
      $('close').onclick=()=>$('sheet').close();$('sheet').onclose=()=>syncNav(screen==='schedule'?'program':screen==='calendar'?'calendar':'goals');
      $('sheet').onclick=e=>{if(e.target===$('sheet')&&e.clientY<$('sheet').getBoundingClientRect().top)$('sheet').close()};
      $('star').onclick=()=>{toggle(state.fav,state.p);render(idx);toast(state.fav.includes(state.p)?'Plan favorilere eklendi':'Favorilerden çıkarıldı')};
      $('done').onclick=()=>{toggle(state.done,key());render(idx);if(!account)toast('Yalnızca bu oturum için işaretlendi')};
      $('prev').onclick=()=>render(idx-1);$('next').onclick=()=>render(idx+1);$('today').onclick=()=>render(current());
      let touch;$('swipe').ontouchstart=e=>touch=e.touches[0];$('swipe').ontouchend=e=>{if(!touch)return;let x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY;if(Math.abs(x)>55&&Math.abs(x)>2*Math.abs(y))$(x>0?'prev':'next').click();touch=null};
      $('copy').onclick=async()=>{let t=$('summary').textContent;try{await navigator.clipboard.writeText(t);toast('Defter metni kopyalandı')}catch{let a=document.createElement('textarea');a.className='field';a.value=t;modal('Defter metnini kopyalayın').append(a);a.select();try{if(document.execCommand('copy')){$('sheet').close();toast('Defter metni kopyalandı')}}catch{}}};
      function sub(el,t){let h=document.createElement('div');h.className='sub';h.textContent=t;el.append(h)}
      function search(x,placeholder,fn){let q=document.createElement('input');q.type='search';q.className='search';q.placeholder=placeholder;q.setAttribute('aria-label',placeholder);let z=document.createElement('div');x.append(q,z);q.oninput=()=>{z.replaceChildren();fn(z,q.value.trim().toLowerCase());if(!z.children.length)sub(z,'Sonuç bulunamadı.')};q.oninput()}

      function calendar(){let x=modal('Hafta seç',1);if(!free)btn(x,'Tatiller ve özel günler',()=>{$('sheet').close();openTool('calendar')},'link');btn(x,'Bu haftaya git',()=>select(state.p,current()),'link');search(x,'Hafta, tarih veya konu ara',(z,q)=>weeks().forEach((w,j)=>{if([num(w),w[3],topic(w),w[6]].join(' ').toLowerCase().includes(q))row(z,num(w)+' · '+w[3],topic(w),()=>select(state.p,j),state.done.includes(records[state.p].id+'-'+records[state.p].weeks[j].slot)?'check':'next',j===idx)}))}
      $('week').onclick=calendar;
      $('find').onclick=()=>{let x=modal('Konu ve kazanım ara');search(x,'Örn. Family Life, ENG.5.3',(z,q)=>{if(!q){sub(z,'Tüm planlarda konu, kelime veya kazanım kodu arayın.');return}data.forEach((p,j)=>p[2].forEach((w,k)=>{if([w[5],w[6],...w[7]].join(' ').toLowerCase().includes(q))row(z,name(j)+' · '+num(w),topic(w)+' · '+w[3],()=>select(j,k))}))})};
      
      $('pdf').onclick=()=>{
        const view=modal('Yazdır ve indir');
        const p=records[state.p],w=p.weeks[idx];
        row(view,'Seçili hafta PDF indir',w.dateLabel,async()=>{
          try{const msg=await global.DMAnnualPlansExport.downloadPdf({...p,weeks:[w]},meta,active);$('sheet').close();toast(msg)}
          catch(e){put('title',e.message)}
        },'pdf');
        row(view,'Yıllık Plan İndir',name(state.p),()=>{$('sheet').close();selectedGrade=p.grade;openTool('downloads')},'pdf');
      };
      $('start').append($('download'));
      $('download').onclick=()=>openTool('downloads');
      $('download').insertAdjacentHTML('afterbegin',icon('pdf'));
      $('exit').innerHTML=icon('prev');
      $('exit').onclick=()=>{if(!panel.hidden)restorePlanner();else if($('start').hidden)back();else onBack()};
      [['book','Kazanımlar','goals',()=>{restorePlanner();if(state.visited&&screen==='detail')select(state.p,state.last[state.p]??current());}],['cal','Takvim','calendar',()=>{restorePlanner();if(!$('start').hidden){openTool('calendar');return}calendar()}],['clock','Program','program',()=>openTool('schedule')]].forEach(([k,t,key,f],i)=>{const b=btn($('nav'),icon(k)+t,f,i?'':'sel');b.dataset.tab=key});syncNav('goals');
      $('notifyPrefs').insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>');$('notifyPrefs').onclick=()=>openTool('schedule',true);
      const mascot=ui.querySelector('.hero .pi-svg');$('start').firstElementChild.append(mascot);
      function start(g){screen='home';
       $('start').hidden=false;putHeader('Yıllık Planlar');$('quick').replaceChildren();
       if(state.visited)btn($('quick'),icon('clock')+'Son plan · '+esc(name(state.p)),()=>openPlan(state.p));
       for(const p of state.fav.filter(p=>!state.visited||p!==state.p))btn($('quick'),icon('star')+'Favori · '+esc(name(p)),()=>openPlan(p));
       levels(g);root.scrollTop=0
      }
      function putHeader(t){ui.querySelector('h1').textContent=t}
      function levels(g){if(g)selectedGrade=g;
       $('levels').replaceChildren();$('options').replaceChildren();
       for(let j=2;j<=12;j++){
       let b=btn($('levels'),j+'.<small>sınıf</small>',()=>{levels(j);if($('options').getBoundingClientRect().bottom>innerHeight)$('step').scrollIntoView({behavior:'smooth',block:'start'})},g===j?'sel':'');
       b.setAttribute('aria-pressed',j===g);b.setAttribute('aria-label',j+'. sınıf')
       }
       if(!g){$('options').innerHTML='<p>Önce sınıfınızı seçin.</p>';return}
       data.forEach(([grade,label,ws],p)=>{if(grade!==g)return;
       let b=btn($('options'),'<i>'+icon(label.includes('BEP')?'list':label.includes('DYK')?'clock':'book')+'</i><span>'+esc(label)+'<small>'+grade+'. sınıf · '+ws.length+' hafta</small></span>'+icon('next'),()=>openPlan(p));
       b.dataset.plan=p})
      }
      
      function openPlan(p){state.visited=true;state.p=p;select(p,current())}
      function back(){start(plan()[0])}
      $('choose').onclick=back;
      function goals(w){
       putHeader('Kazanımlar');$('choose').innerHTML=icon('prev')+'<span>'+esc(name(state.p))+'<small>Planı değiştir</small></span>';
       put('amount','Kazanımlar ('+w[7].length+')');$('goals').replaceChildren();$('allcopy').hidden=!w[7].length;
       if(!w[7].length)put('goals',w[9]||'Bu hafta için kayıtlı kazanım yok.');
       const p=records[state.p],week=p.weeks[idx],available=notebookItems(p,week);
       const addChoice=(parent,label,index,detail)=>{const choice=el('label','goal-choice'),cb=el('input','');cb.type='checkbox';cb.checked=selectedOutcomes.has(index);cb.setAttribute('aria-label',label+' deftere eklensin');cb.onchange=()=>{cb.checked?selectedOutcomes.add(index):selectedOutcomes.delete(index);refreshNotebook()};choice.append(cb,detail);parent.append(choice);};
       if(!isMaarif(p)&&available.length){
         const group=el('div','function-choices');group.append(el('strong','','Deftere yazılacak dil işlevleri'));
         available.forEach((label,n)=>addChoice(group,label,n,el('span','',label)));
         $('goals').append(group);
       }
       w[7].forEach(o=>{const box=el('article','goal-entry'),part=notebookOutcomeParts(o),detail=el('div','goal-detail');if(part.code)detail.append(el('b','',part.code));detail.append(el('p','',part.description));
         const index=isMaarif(p)?available.indexOf(o):-1;
         if(index>=0)addChoice(box,part.code,index,detail);else box.append(detail);
         $('goals').append(box)});

      }
      $('allcopy').onclick=async()=>{let t=weeks()[idx][7].join('\n\n');try{await navigator.clipboard.writeText(t);toast('Kazanımlar kopyalandı')}catch{let a=document.createElement('textarea');a.className='field';a.value=t;modal('Kazanımları kopyalayın').append(a);a.select()}};
      
      function extra(){
       const plan=records[state.p], w=plan.weeks[idx], fields=$('fields');
       $('extra').open=false;fields.replaceChildren();
       for(const [name,value] of [['Özel günler',[w.holidayName,...(w.specialDays||[])].filter(Boolean).join(' · ')],['Hedef kelimeler',w.vocabulary],['Dil bilgisi',w.grammar],['Etkinlikler',w.activities],['Değerlendirme',w.assessment],['Sosyal ve duygusal öğrenme',w.sels],['Değerler',w.values],['Okuryazarlık',w.literacy]]){
        if(value)fields.append(el('strong','',name),el('p','',value));
       }
       const id=noteKey(plan.id,w.slot), ta=el('textarea','field');
       ta.value=notes[id]||'';ta.placeholder='Bu haftaya ait notunuz';ta.setAttribute('aria-label','Haftalık not');
       fields.append(ta);
       btn(fields,'Notumu kaydet',()=>{if(ta.value.trim())notes[id]=ta.value.trim();else delete notes[id];writeJson(NOTES_LS_KEY,notes);toast('Not kaydedildi')},'link');
      }
      if(free){
       style.textContent+=' .notebook-card,#done,#extra,#quick,.card[hidden]{display:none!important}';
       ui.addEventListener('click',e=>{
        const button=e.target.closest('button');
        if(!button)return;
        if(button.id==='pdf'){e.stopImmediatePropagation();openTool('downloads');return}
        if(['star','done','allcopy','find'].includes(button.id)||button.dataset.tab==='calendar'){
         e.stopImmediatePropagation();upgrade();
        }
       },true);
       $('allcopy').append(' · Pro');

      }
      start(state.visited?plan()[0]:records[0]?.grade);
      if(initialPlanId&&byId.has(initialPlanId))openPlan(records.findIndex(p=>p.id===initialPlanId));
      return ()=>{clearTimeout(timer);if($('sheet').open)$('sheet').close()};
    }
    const dispose=mountPlanner(data,plans);
    function renderSchedule(body) {
      body.classList.add('dm-ap-schedule-panel');
      if(!request){body.append(el('p','dm-ap-schedule-note','Hesaba bağlı bildirim ayarları bu oturumda kullanılamıyor.'));return;}
      if(prefsLoading){body.append(el('p','dm-ap-schedule-note','Ders programınız ve bildirim tercihleriniz yükleniyor…'));return;}
      if(prefsLoadError){
        const retry=el('button','dm-ap-btn','Tekrar dene');retry.type='button';retry.onclick=()=>{loadPreferences();render()};
        body.append(el('p','dm-ap-status err','Mevcut tercihleriniz okunamadı. Yeniden deneyin; kayıtlı ayarlarınızı değiştirmedik.'),retry);return;
      }
      const schedule=Array.isArray(prefs.schedule)?prefs.schedule:(prefs.schedule=[]);
      const change=()=>{scheduleEdited=true;};
      const intro=el('p','dm-ap-schedule-note','Ders verdiğiniz sınıfları ve günleri ekleyin. Haftanın kazanımlarını ders günlerinizde hatırlatalım.');
      body.append(intro);
      const section=el('div','dm-ap-schedule-layout');body.append(section);
      const left=el('div','dm-ap-schedule-column'),right=el('div','dm-ap-schedule-column');section.append(left,right);
      const addCard=el('section','dm-ap-card dm-ap-schedule-card');
      addCard.append(el('h4','','Ders ekle'),el('p','dm-ap-schedule-note','Bir plan seçin, şubenizi yazın ve ders yaptığınız günleri işaretleyin.'));
      const fg=el('div','dm-ap-form-grid');
      const pSel=el('select','dm-ap-select');pSel.setAttribute('aria-label','Sınıf ve yıllık plan');
      plans.forEach(p=>{const o=el('option','',p.grade+'. Sınıf · '+p.typeLabel);o.value=p.id;o.selected=p.id===selectedPlanId;pSel.append(o)});
      const lblInp=el('input','dm-ap-input');lblInp.type='text';lblInp.maxLength=60;lblInp.placeholder='Örn. 5/A';lblInp.setAttribute('aria-label','Şube veya ders adı');
      const field=(name,input)=>{const label=el('label','dm-ap-schedule-field');label.append(el('strong','',name),input);return label};
      fg.append(field('Sınıf ve plan',pSel),field('Şube (isteğe bağlı)',lblInp));addCard.append(fg,el('strong','dm-ap-field-label','Ders günleri'));
      const selectedDays=new Set();
      function dayButtons(days,callback){
        const box=el('div','dm-ap-days');
        DAY_NAMES.forEach((dn,i)=>{const day=i+1;const b=el('button','dm-ap-day-btn'+(days.has(day)?' active':''),dn);b.type='button';b.setAttribute('aria-label',DAY_LONG[i]);b.setAttribute('aria-pressed',String(days.has(day)));
          b.onclick=()=>{if(days.has(day))days.delete(day);else days.add(day);b.classList.toggle('active',days.has(day));b.setAttribute('aria-pressed',String(days.has(day)));callback()};box.append(b)});
        return box;
      }
      addCard.append(dayButtons(selectedDays,()=>{}));
      const addBtn=el('button','dm-ap-btn teal dm-ap-wide','+ Dersi programa ekle');addBtn.type='button';
      const addStatus=el('p','dm-ap-status');addStatus.setAttribute('role','status');
      addBtn.onclick=()=>{
        const p=byId.get(pSel.value),label=lblInp.value.trim(),days=[...selectedDays].sort((a,b)=>a-b);
        if(!p||!days.length){addStatus.className='dm-ap-status err';addStatus.textContent='En az bir ders günü seçin.';return}
        if(schedule.length>=25){addStatus.className='dm-ap-status err';addStatus.textContent='En fazla 25 ders ekleyebilirsiniz.';return}
        const existing=schedule.find(item=>item.planId===p.id&&(item.label||'').trim().toLocaleLowerCase('tr')===label.toLocaleLowerCase('tr'));
        if(existing){existing.days=[...new Set([...(existing.days||[]),...days])].sort((a,b)=>a-b)}
        else schedule.push({planId:p.id,shortTitle:p.grade+'. Sınıf '+p.typeLabel,label,days});
        change();render();
      };
      addCard.append(addBtn,addStatus);left.append(addCard);
      const list=el('section','dm-ap-card dm-ap-schedule-card');
      list.append(el('h4','','Haftalık programım · '+schedule.length+' ders'));
      if(!schedule.length)list.append(el('p','dm-ap-empty','Henüz ders eklenmedi. Yukarıdaki formdan başlayabilirsiniz.'));
      for(const [idx,item] of schedule.entries()){
        const p=byId.get(item.planId),entry=el('div','dm-ap-scheduled-entry');
        const top=el('div','dm-ap-daily-item-top');
        const titles=el('div','dm-ap-scheduled-title');
        titles.append(el('strong','',item.label||p?.title||item.planId),el('small','',p?p.grade+'. Sınıf · '+p.typeLabel:item.planId));top.append(titles);
        const del=el('button','dm-ap-btn soft','Sil');del.type='button';del.setAttribute('aria-label',(item.label||p?.title||item.planId)+' dersini sil');del.onclick=()=>{schedule.splice(idx,1);change();render()};top.append(del);entry.append(top);
        const days=new Set(Array.isArray(item.days)?item.days:[]);
        entry.append(dayButtons(days,()=>{item.days=[...days].sort((a,b)=>a-b);change()}));list.append(entry);
      }
      left.append(list);
      const slotsKey='dm-ap-progress:'+data.academicYear+':'+account+':slots';
      const slots=account?readJson(slotsKey,[]):[];
      if(Array.isArray(slots)&&slots.some(a=>byId.has(a.id))){
        const old=el('details','dm-ap-card dm-ap-schedule-card');old.append(el('summary','','Önceki cihaz ders saatleri'));
        old.append(el('p','dm-ap-schedule-note','Önceden kaydedilen saatler bu cihazda saklanır. Günlerini haftalık programa aktarabilirsiniz; bildirim saati aşağıda ayrıca seçilir.'));
        slots.filter(a=>byId.has(a.id)).forEach(a=>old.append(el('p','dm-ap-schedule-note',DAY_NAMES[a.d]+' · '+a.t+' · '+byId.get(a.id).title)));
        const transfer=el('button','dm-ap-btn soft','Günleri programa aktar');transfer.type='button';transfer.onclick=()=>{
          for(const a of slots){const p=byId.get(a.id);if(!p||a.d<0||a.d>6)continue;let item=schedule.find(i=>i.planId===a.id&&!i.label);if(!item){if(schedule.length>=25)continue;item={planId:a.id,shortTitle:p.grade+'. Sınıf '+p.typeLabel,label:'',days:[]};schedule.push(item)}item.days=[...new Set([...(item.days||[]),a.d+1])].sort((a,b)=>a-b)}
          change();render()
        };old.append(transfer);left.append(old);
      }
      const prefCard=el('section','dm-ap-card dm-ap-schedule-card dm-ap-notification-card');prefCard.id='dm-ap-notifications';
      prefCard.append(el('h4','','Bildirim Tercihleri'),el('p','dm-ap-schedule-note','Yalnızca programınızda ders olan günlerde hatırlatma alın.'));
      function togglePref(title,description,key){
        const row=el('label','dm-ap-toggle-row'),copy=el('div');copy.append(el('strong','',title),el('small','',description));
        const cb=el('input','dm-ap-switch');cb.type='checkbox';cb.checked=!!prefs[key];cb.setAttribute('aria-label',title);
        cb.onchange=()=>{prefs[key]=cb.checked;change();if(key==='push_enabled')time.disabled=!cb.checked};
        row.append(copy,cb);prefCard.append(row);return cb;
      }
      togglePref('Uygulamayı açınca göster','O günün kazanımları girişte bir kez gösterilir.','popup_enabled');
      const push=togglePref('Cihaz bildirimi gönder','Bildirim izni açık, kayıtlı cihazlara gönderilir. Resmî tatillerde gönderilmez.','push_enabled');
      const time=el('select','dm-ap-select');time.setAttribute('aria-label','Bildirim saati (Türkiye)');
      for(const t of timeOptions()){const o=el('option','',t);o.value=t;o.selected=t===(prefs.notify_time||'08:00');time.append(o)}
      time.disabled=!push.checked;time.onchange=()=>{prefs.notify_time=time.value;change()};
      prefCard.append(field('Bildirim saati (Türkiye)',time));
      const preview=el('button','dm-ap-btn soft dm-ap-wide','Açılış kartını önizle');preview.type='button';
      const previewStatus=el('p','dm-ap-status');previewStatus.setAttribute('role','status');
      preview.onclick=()=>{if(!schedule.some(x=>Array.isArray(x.days)&&x.days.length&&byId.has(x.planId))){previewStatus.textContent='Önce en az bir ders ekleyin.';return}showDailyPopup(data,prefs,true)};
      prefCard.append(preview,previewStatus);right.append(prefCard);
      const saveCard=el('section','dm-ap-card dm-ap-schedule-card');
      saveCard.append(el('h4','','Programı ve tercihleri kaydet'),el('p','dm-ap-schedule-note','Eklediğiniz dersler ve bildirim ayarları birlikte hesabınıza kaydedilir.'));
      const saveBtn=el('button','dm-ap-btn dm-ap-wide','Kaydet');saveBtn.type='button';
      const status=el('p','dm-ap-status');status.setAttribute('role','status');
      saveBtn.onclick=async()=>{
        if(!schedule.every(x=>Array.isArray(x.days)&&x.days.length)){status.className='dm-ap-status err';status.textContent='Her ders için en az bir gün seçin.';return}
        if((prefs.popup_enabled||prefs.push_enabled)&&!schedule.length){status.className='dm-ap-status err';status.textContent='Hatırlatma almak için önce bir ders ekleyin.';return}
        const snapshot=JSON.parse(JSON.stringify(prefs));
        let deviceNote='';
        const controls=[...section.querySelectorAll('button,input,select')].filter(x=>!x.disabled);controls.forEach(x=>x.disabled=true);
        status.className='dm-ap-status';status.textContent='Kaydediliyor…';
        try{
          if(snapshot.push_enabled&&global.dmTeacherPushReady){
            deviceNote=await global.dmTeacherPushReady();
            if(!active())return;
          }
          if(request){const res=await request('save',snapshot);if(!res?.ok)throw Error(res?.error||'Sunucu hatası');prefs=res.prefs||snapshot}
          else prefs=snapshot;
          scheduleEdited=false;
          if(active()&&screen==='schedule'){schedule.splice(0,schedule.length,...(prefs.schedule||[]));prefs.schedule=schedule;status.textContent=request?'Kaydedildi ✓ Program ve bildirim tercihleriniz güncellendi.'+deviceNote:'Bu cihazda kaydedildi.'}
        }catch(e){status.className='dm-ap-status err';status.textContent='Kaydedilemedi. Lütfen tekrar deneyin.';}
        finally{controls.forEach(x=>x.disabled=false);time.disabled=!push.checked}
      };
      saveCard.append(saveBtn,status);right.append(saveCard);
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
      const details=el('details','dm-ap-card');details.append(el('summary','','Okul ve imza bilgileri'),mc);if(!free)body.append(details);

      const strip = el('div', 'dm-ap-pills-wrap');strip.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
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
        const b2=el('button','dm-ap-btn teal','PDF indir');
        const status=el('p','');status.setAttribute('role','status');
        const info=free?{}:meta;
        row.style.flexWrap='wrap';
        for(const [button,method] of [[b1,'downloadDocx'],[b2,'downloadPdf']]){
          button.type='button';button.onclick=async()=>{
            if(!active()||button.disabled)return;
            const label=button.textContent;
            button.disabled=true;button.textContent='Hazırlanıyor…';status.textContent='';
            try{status.textContent=await global.DMAnnualPlansExport[method](p,info,()=>active()&&button.isConnected)}
            catch(e){status.textContent=e.message||'Dosya hazırlanamadı.'}
            finally{button.disabled=false;button.textContent=label}
          };
          row.append(button);
        }
        if(!global.Capacitor?.isNativePlatform?.()){
          const print=el('button','dm-ap-btn soft','Yazdır');
          print.type='button';print.onclick=()=>global.DMAnnualPlansExport.printPlan(p,info);
          row.append(print);
        }
        c.append(sub,row,status);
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

    return () => { closed=true;dispose();app.remove(); };
  };

  function showDailyPopup(data, prefs, forcePreview = false, scope = '') {
    if (document.querySelector('.dm-ap-daily-backdrop')) return;
    const today = todayTR();
    const seenKey = 'dm_annual_daily_seen_' + today + (scope?':'+scope:'');
    if (!forcePreview && localStorage.getItem(seenKey) === '1') return;

    const holidayMap = new Map((data.holidays || []).map(h => [h.date, h.name]));
    if (!forcePreview && holidayMap.has(today)) return;

    const dow = isoDowTR(today);
    const byId = new Map((data.plans || []).map(p => [p.id, p]));
    const todayClasses = (prefs.schedule || []).filter(item => {
      const p=byId.get(item.planId);if(!p)return false;
      const week=p.weeks[findWeekIndexForDate(p,today)];
      return forcePreview ? !!week : !!week&&!week.isHoliday&&today>=week.start&&today<=week.end&&Array.isArray(item.days)&&item.days.includes(dow);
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
      const text=notebookText(plan,w)||w.holidayName||'Bu hafta için kayıtlı kazanım yok.';
      const box = el('div', 'dm-ap-daily-item');
      const top = el('div', 'dm-ap-daily-item-top');
      const label = item.label ? `${item.label} · ${plan.grade}. Sınıf ${plan.typeLabel}` : plan.title;
      top.append(el('strong', '', `${label} (${w.weekNo ? w.weekNo + '. Hafta' : 'Tatil'})`));
      const cBtn = el('button', 'dm-ap-copy-btn', '📋 Kopyala');
      cBtn.type = 'button'; cBtn.onclick = () => copyText(text, cBtn);
      top.append(cBtn);
      box.append(top, el('p', '', text));
      card.append(box);
    });

    const foot = el('div', 'dm-ap-daily-foot');
    const dismissBtn = el('button', 'dm-ap-btn soft', forcePreview?'Önizlemeyi kapat':'Bugün tekrar gösterme');
    dismissBtn.type = 'button';
    dismissBtn.onclick = () => { if(!forcePreview){try { localStorage.setItem(seenKey, '1'); } catch {}} bd.remove(); };
    const openBtn = el('button', 'dm-ap-btn', 'Kazanımları Aç →');
    openBtn.type = 'button';
    openBtn.onclick = () => { bd.remove(); global.dmOpenAnnualPlans?.(todayClasses[0]?.planId); };
    foot.append(dismissBtn);if(!forcePreview)foot.append(openBtn);
    card.append(foot);

    bd.append(card);
    bd.onclick = e => { if (e.target === bd) bd.remove(); };
    (document.querySelector('#dmWorksheetDialog[open] .dm-ap-app') || document.body).append(bd);
  }

  global.DMAnnualPlansDailyCheck = async function (verifiedPrefs, scope = '', isCurrent = () => true) {
    const prefs = verifiedPrefs;
    if (!prefs || !prefs.popup_enabled || !Array.isArray(prefs.schedule) || !prefs.schedule.length) return;
    const today = todayTR();
    if (localStorage.getItem('dm_annual_daily_seen_' + today + (scope?':'+scope:'')) === '1') return;
    const dow = isoDowTR(today);
    if (!prefs.schedule.some(item => Array.isArray(item.days) && item.days.includes(dow))) return;
    try { const data = await loadDataset(); if(isCurrent())showDailyPopup(data, prefs, false, scope); } catch {}
  };
})(typeof window !== 'undefined' ? window : globalThis);
