(() => {
  const end = Date.parse('2027-01-01T00:00:00+03:00');
  if (Date.now() < end-86400000 || Date.now() >= end || !window.HTMLDialogElement?.prototype.showModal) return;
  const url = new URL('seneye.mp4', document.currentScript.src);
  const visible = el => el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  function account() {
    if (window.dmTeacherPortalMode || window.dmGuestMode || window.dmAccountSwitchPending ||
        typeof aktifOgrenciAdi === 'undefined' || !aktifOgrenciAdi ||
        (typeof siniftaOynananOgrenci !== 'undefined' && siniftaOynananOgrenci) ||
        !localStorage.getItem('ing_token') || sessionStorage.getItem('ing_ogr_token')) return '';
    const name = String(aktifOgrenciAdi).trim().toLowerCase();
    return !name || ['teacher','dijimedu_demo'].includes(name) ? '' : 'dm:seneye27:'+name;
  }
  function ready(){
    return !document.hidden && visible(document.querySelector('#tab-dunya.active .rt-medal-route')) &&
      !window.dmViewHistory?.hasOpenPanel?.() && !window.dmPapiNotices?.blocked?.() &&
      !window.dmPapiNotices?.inActivity?.() && !window.dmNoticeSurface?.busy?.() &&
      ![...document.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],#dmBootSplash,#login-container,#dmDuelHome,.game-overlay,.dm-perde,#oturumYuklemeOverlay,.dc-fullscreen-overlay.active:not(#tab-dunya)')].some(visible);
  }
  const timer = setInterval(() => {
    if (Date.now() >= end) return clearInterval(timer);
    try {
      const key = account();
      if (!key || !ready()) return;
      clearInterval(timer);
      if (localStorage.getItem(key)) return;
      const d = document.createElement('dialog');
      d.setAttribute('aria-label','Papi’den yılbaşı sürprizi');
      d.style.cssText='position:fixed;inset:0;margin:auto;padding:0;border:none;width:min(92vw,68vh,470px);background:#131944;border-radius:26px;overflow:hidden;box-shadow:0 16px 80px #12163b80';
      d.innerHTML='<video playsinline aria-label="Papi yürüyüp Seneye görüşürüz diyor" style="display:block;width:100%;aspect-ratio:4/5"></video><button aria-label="Kapat" style="position:absolute;right:8px;top:8px;border:none;border-radius:50%;background:#141336aa;color:white;width:40px;height:40px;font-size:24px">×</button>';
      const video = d.firstChild;
      const timeout = setTimeout(close,12000);
      function close(){
        clearTimeout(timeout);
        video.pause();
        d.remove();
      }
      d.onclose = d.lastChild.onclick = video.onended = video.onerror = close;
      video.onloadeddata = () => {
        try {
          if (Date.now()>=end || account()!==key || !ready() || localStorage.getItem(key) || !d.isConnected) return close();
          d.showModal();
          localStorage.setItem(key,'1');
          video.play().catch(()=>{
            if(!d.open || !d.isConnected)return;
            video.muted=true;
            video.play().catch(close);
          });
        } catch {close()}
      };
      document.body.append(d);
      video.preload='auto';
      video.src=url.href;
    } catch {clearInterval(timer)}
  },1200);
})();