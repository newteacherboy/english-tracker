/* Öğretmen Premium Pro: günlük ilk gösterimde sıradaki tasarımı aç. */
(() => {
  'use strict';
  if (window.DMTeacherProShowcase) return;

  const STORAGE_KEY = 'dm_teacher_pro_launch_v2';
  const BILLING_API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  const memory = new Map();
  function state(scope) {
    const key = STORAGE_KEY + ':' + scope;
    try { return JSON.parse(localStorage.getItem(key)) || memory.get(key) || {}; }
    catch { return memory.get(key) || {}; }
  }
  function remember(scope, variant) {
    const key = STORAGE_KEY + ':' + scope;
    const value = {day: todayKey(), last: variant};
    memory.set(key,value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function seenToday(scope) { return state(scope).day === todayKey(); }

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
      return (d.purchasePlan || d.plan) && ![d.purchasePlan,d.plan].includes('premium_pro');
    } catch {
      return false;
    }
  }

  const base = new URL('.',document.currentScript.src);
  const css = `
#dmTeacherProShowcase {
  position:fixed; inset:0; margin:auto; padding:0; border:0; width:100vw; max-width:none;
  height:100vh;height:100dvh;max-height:none; background:#fff;overflow:hidden;
  box-sizing:border-box; padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);
  font-family:DMStudio,Nunito,Arial,sans-serif; color:#25184a;
}
#dmTeacherProShowcase::backdrop{background:#151631ad}
#dmTeacherProShowcase[open]{display:flex;align-items:center;justify-content:center}
#dmTeacherProShowcase .tpv-page{display:flex;flex-direction:column;width:min(100%,calc(47dvh - 23px));min-width:min(100%,340px);height:100%;max-width:600px;position:relative}
#dmTeacherProShowcase .tpv-content{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:none}
#dmTeacherProShowcase .tpv-visual{position:relative;overflow:hidden;container-type:inline-size}
#dmTeacherProShowcase .tpv-art{position:absolute;left:0;width:100%;height:auto;max-width:none;pointer-events:none}
#dmTeacherProShowcase .tpv-head{aspect-ratio:862/841}
#dmTeacherProShowcase .tpv-rest{aspect-ratio:862/794}
#dmTeacherProShowcase .tpv-rest img{top:-105.92%}
#dmTeacherProShowcase .tpv-b .tpv-head{aspect-ratio:852/996}
#dmTeacherProShowcase .tpv-b .tpv-rest{aspect-ratio:852/669}
#dmTeacherProShowcase .tpv-b .tpv-rest img{top:-148.88%}
#dmTeacherProShowcase h2{box-sizing:border-box;position:absolute;inset:10% 0 auto;height:20.4%;display:flex;align-items:center;margin:0;padding:0 6%;background:linear-gradient(105deg,#21156a,#4324b7 70%,#301797);color:white;text-align:left;font:900 6.9cqw/1.04 DMStudio,Nunito,Arial,sans-serif;letter-spacing:-.24cqw;text-transform:none}
#dmTeacherProShowcase button{cursor:pointer;border:none;box-sizing:border-box;font-family:inherit;min-height:44px;box-shadow:none;margin:0}
#dmTeacherProShowcase .tpv-close{border-radius:50%;outline:none;position:absolute;top:0;right:0;width:max(44px,11%);height:11%;padding:0;background:transparent}
#dmTeacherProShowcase .tpv-close:focus-visible{box-shadow:inset 0 0 0 2px #918ac277}
#dmTeacherProShowcase .tpv-footer{display:grid;padding:6px 4% 0;flex:none;background:white}
#dmTeacherProShowcase .tpv-buy{background:linear-gradient(110deg,#ff6856,#ee4245);border-radius:40px;color:white;font-size:clamp(18px,2.5dvh,24px);font-weight:900;min-height:clamp(46px,6dvh,58px);position:relative}
#dmTeacherProShowcase .tpv-b .tpv-buy{background:#00695f}
#dmTeacherProShowcase .tpv-buy:after{content:'→';position:absolute;right:7%}
#dmTeacherProShowcase .tpv-later{background:white;color:#645679;font-weight:750;font-size:15px;text-decoration:underline}
@media(min-aspect-ratio:11/10){
 #dmTeacherProShowcase .tpv-page{min-width:0;width:min(96vw,133dvh);max-width:1300px;height:auto;display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:0 2%}
 #dmTeacherProShowcase .tpv-content{display:contents}
 #dmTeacherProShowcase .tpv-head{grid-row:1/3;align-self:center;border-radius:20px}
 #dmTeacherProShowcase .tpv-footer{grid-column:2}
}
@media(max-height:490px){
 #dmTeacherProShowcase .tpv-page{min-width:0;width:94vw;max-height:100%;overflow:auto;display:flex}
 #dmTeacherProShowcase .tpv-content{display:grid;grid-template-columns:1fr 1fr;width:100%}
 #dmTeacherProShowcase .tpv-footer{display:flex;justify-content:center;gap:20px;width:100%}
 #dmTeacherProShowcase .tpv-buy{width:55%}
}
`;
  async function openVariant(variant, {isValid, onExplore}) {
    const a = variant === 'a';
    const art = new Image();
    art.src = new URL('teacher-assets/pro-' + variant + '-1228.webp?v=2', base).href;
    await art.decode();
    if (isValid && !isValid()) return false;
    document.getElementById('dmTeacherProShowcase')?.remove();
    const dialog = document.createElement('dialog');
    dialog.id = 'dmTeacherProShowcase';
    dialog.setAttribute('aria-label', 'DijiMedu Öğretmen Premium Pro');
    dialog.innerHTML = `<style>${css}</style><div class="tpv-page tpv-${variant}">
      <div class="tpv-content"><div class="tpv-visual tpv-head">
        ${a ? '<h2>Tek tuşla yeni sistem<br>sınavlar hazır olsun</h2>' : ''}
        <button class="tpv-close" aria-label="Kapat" autofocus></button>
      </div><div class="tpv-visual tpv-rest"></div></div>
      <div class="tpv-footer"><button class="tpv-buy">${a ? 'Hemen Şimdi Al' : 'Hemen Premium Ol'}</button>
      <button class="tpv-later">Şimdi değil</button></div></div>`;
    art.className = 'tpv-art';
    art.alt = a ? 'Yeni sisteme uyumlu Akıllı Sınav Üretici. Yazılı, dinleme ve konuşma sınavları cevap anahtarıyla hazır.' : 'Siz planlayın, ödevler yola çıksın. Yıllık Plan ve Otomatik Ödev Gönderimi.';
    const rest = art.cloneNode();
    rest.alt = (a ? 'Yıllık Plan ve Otomatik Ödev Gönderimi.' : 'Yeni sisteme uyumlu Akıllı Sınav Üretici.') + ' Toplu Veli Özeti, Materyal Kimliğim, sınırsız sınıf ve raporlar, kişisel Premium Pro, her ay bir öğrenciye 5 günlük Pro hediyesi.';
    dialog.querySelector('.tpv-head').prepend(art);
    dialog.querySelector('.tpv-rest').append(rest);
    dialog.querySelectorAll('.tpv-close,.tpv-later').forEach(b => b.onclick = () => dialog.close());
    dialog.querySelector('.tpv-buy').onclick = () => {
      const valid = !isValid || isValid();
      dialog.close();
      if (valid && onExplore) onExplore();
    };
    document.body.append(dialog);
    try { dialog.showModal(); } catch { dialog.remove(); return false; }
    const guard = setInterval(() => { if (isValid && !isValid()) dialog.close(); }, 500);
    dialog.onclose = () => { clearInterval(guard); dialog.remove(); };
    return true;
  }

  let pending = false;
  async function maybeShow({credential,scope,isValid,onExplore}) {
    if (!credential || !scope || pending || seenToday(scope)) return;
    const ready = () => isValid() && !seenToday(scope) && !document.querySelector('dialog[open]');
    if (!ready()) return;
    pending = true;
    try {
      if (!await isNonPremiumTeacher(credential) || !ready()) return;
      const variant = state(scope).last === 'a' ? 'b' : 'a';
      const opened = await openVariant(variant, {isValid: ready, onExplore});
      if (opened) remember(scope, variant);
      return opened;
    } finally { pending=false; }
  }

  async function showRandom({isValid, onExplore}) {
    if (pending) return false;
    pending = true;
    try {
      const variant = Math.random() < 0.5 ? 'a' : 'b';
      return await openVariant(variant, {isValid, onExplore});
    } finally { pending = false; }
  }

  window.DMTeacherProShowcase={maybeShow,showRandom,seenToday};
})();
