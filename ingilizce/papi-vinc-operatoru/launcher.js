(() => {
  'use strict';
  if (window.dmVincOperatoru) return;
  const billing = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';
  const token = () => sessionStorage.getItem('ing_ogr_token') || localStorage.getItem('ing_token') || '';
  let overlay, frame, approvedToken = '', account = '', pending = false, monitor;
  function close() {
    approvedToken = '';
    account = '';
    clearInterval(monitor);
    overlay?.remove();
    overlay = frame = undefined;
    document.body.classList.remove('dm-solo-fullstage');
    window.dmGamesUI?.refresh?.();
  }
  const notice = message => window.DijiMeduPapiFeedback?.notice?.(message);
  function upgrade() {
    if (window.DMSatis?.planlar) window.DMSatis.planlar('papi-vinc-operatoru', 'premium_pro');
    else if (window.dmAndroidBilling?.open) window.dmAndroidBilling.open('papi-vinc-operatoru');
    else notice('Bu oyun Premium Pro üyelerine özel.');
  }
  async function open() {
    if (pending || overlay) return;
    const session = token();
    if (!session) { notice('Oynamak için Dijimedu hesabına giriş yap.'); return; }
    pending = true;
    try {
      const result = await fetch(billing, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-diji-token': session },
        body: JSON.stringify({ action: 'status' })
      });
      const status = await result.json();
      if (token() !== session) return;
      if (!result.ok || status.role !== 'student' || status.plan !== 'premium_pro') {
        if (result.status >= 500 || result.status === 429) notice('Üyelik şu anda doğrulanamadı. Tekrar dene.');
        else upgrade();
        return;
      }
      approvedToken = session;
      account = String(status.student_id || status.studentId ||
        (typeof aktifOgrenciAdi !== 'undefined' ? aktifOgrenciAdi : '') || localStorage.getItem('ing_aktifOgrenci') || 'premium-pro');
      overlay = document.createElement('section');
      overlay.className = 'pha-host-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Papi Vinç Operatörü');
      Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '2147483000', background: '#101d2b' });
      frame = document.createElement('iframe');
      frame.title = 'Papi Vinç Operatörü';
      frame.allow = 'autoplay; fullscreen';
      frame.allowFullscreen = true;
      Object.assign(frame.style, { width: '100%', height: '100%', border: '0' });
      const exit = document.createElement('button');
      exit.type = 'button';
      exit.textContent = '×';
      exit.setAttribute('aria-label', 'Oyundan çık');
      Object.assign(exit.style, { position: 'absolute', right: 'max(8px, env(safe-area-inset-right))', bottom: 'max(8px, env(safe-area-inset-bottom))', zIndex: '1', width: '34px', height: '34px', borderRadius: '50%', border: '1px solid #7891a3', background: '#1c3952', color: '#fff', fontSize: '20px' });
      exit.onclick = close;
      overlay.append(frame, exit);
      document.body.append(overlay);
      document.body.classList.add('dm-solo-fullstage');
      frame.src = 'papi-vinc-operatoru/index.html?v=1';
      monitor = setInterval(() => { if (token() !== approvedToken) close(); }, 1000);
    } catch {
      close();
      notice('Oyun veya üyelik bilgisi yüklenemedi. Tekrar dene.');
    } finally {
      pending = false;
    }
  }
  const authorized = child => Boolean(approvedToken && token() === approvedToken && frame?.contentWindow === child);
  addEventListener('keydown', event => { if (event.key === 'Escape' && overlay) close(); });
  window.dmVincOperatoru = { open, close, authorized, profileKey: child => authorized(child) ? account : '' };
})();
