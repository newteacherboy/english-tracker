(() => {
  'use strict';

  const DEFAULT_API = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api';
  const API_URL = window.DM_SMARTBOARD_API || DEFAULT_API;
  const APP_STORE_URL = 'https://apps.apple.com/tr/app/diji-medu-i-ngilizce-%C3%B6%C4%9Fren/id6828143078';
  const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.dijimedu.ingilizce';
  const PENDING_KEY = 'dm_pending_smartboard_v1';
  const PENDING_TTL_MS = 10 * 60 * 1000;

  const root = document.getElementById('ppRoot');
  const params = new URLSearchParams(location.search);
  const teacherMode = params.get('ogretmen') === '1';
  const panelUrl = teacherMode ? '../?ogretmen=1' : '../';

  let currentPairToken = String(params.get('p') || '').trim();
  let currentManualCode = normalizeCode(params.get('kod') || params.get('code') || '');
  let activeToken = '';

  function normalizeCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }

  function formatCode(raw) {
    const clean = normalizeCode(raw);
    return clean.length > 3 ? clean.slice(0, 3) + '-' + clean.slice(3) : clean;
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function detectMobilePlatform() {
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    if (isIOS) return 'ios';
    if (isAndroid) return 'android';
    return 'desktop';
  }

  function isNativeApp() {
    if (params.get('app') === '1') return true;
    try {
      if (window.dmNativeRuntime) return true;
      if (window.Capacitor?.isNativePlatform?.()) return true;
      if (window.webkit?.messageHandlers?.bridge) return true;
    } catch {}
    return false;
  }

  function savePending(pairToken, manualCode, returnToCode = false, intent) {
    const payload = JSON.stringify({
      pairToken: pairToken || '',
      manualCode: manualCode || '',
      returnToCode: !!returnToCode,
      intent,
      web: params.get('web') === '1',
      app: params.get('app') === '1',
      savedAt: Date.now(),
    });
    try { localStorage.setItem(PENDING_KEY, payload); } catch {}
    try { sessionStorage.setItem(PENDING_KEY, payload); } catch {}
  }

  function readPending() {
    for (const store of [sessionStorage, localStorage]) {
      try {
        const raw = store.getItem(PENDING_KEY);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - Number(parsed.savedAt || 0) <= PENDING_TTL_MS) {
          return parsed;
        }
      } catch {}
    }
    return null;
  }

  function clearPending() {
    try { localStorage.removeItem(PENDING_KEY); } catch {}
    try { sessionStorage.removeItem(PENDING_KEY); } catch {}
  }

  // Exiting the pairing screen must never leave an automatic return queued.
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (link && (link.getAttribute('href') === '../' || link.getAttribute('href') === panelUrl)) clearPending();
  });

  // Collect candidate phone session tokens (never creates a new session, never exposes tokens to the board)
  function candidateTokens() {
    const tokens = [];
    const push = t => {
      if (typeof t === 'string' && t.length >= 16 && !tokens.includes(t)) tokens.push(t);
    };
    try {
      const liveTp = JSON.parse(sessionStorage.getItem('dm_tp_session') || 'null');
      if (liveTp && !liveTp.smartboard && liveTp.teacherToken) push(liveTp.teacherToken);
    } catch {}
    try {
      const last = JSON.parse(localStorage.getItem('dm_last_account_v1') || 'null');
      if (last?.kind === 'teacher' && last.token) push(last.token);
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem('dm_teacher_sessions_v1') || '[]');
      if (Array.isArray(saved)) {
        for (const s of saved) if (s?.teacherToken && !s.smartboard) push(s.teacherToken);
      }
    } catch {}
    try { push(sessionStorage.getItem('ing_ogr_token') || ''); } catch {}
    try { push(localStorage.getItem('ing_token') || ''); } catch {}
    return tokens;
  }

  async function api(islem, payload = {}, token = '') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
        body: JSON.stringify({ islem, ...payload, ...(token ? { t: token } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        const err = new Error(data.mesaj || 'İşlem tamamlanamadı.');
        err.status = res.status;
        err.code = data.code;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  function renderStoreRedirect(platform) {
    const isIOS = platform === 'ios';
    const storeUrl = isIOS ? APP_STORE_URL : PLAY_STORE_URL;
    const storeName = isIOS ? 'App Store' : 'Google Play';

    root.innerHTML = `
      <div class="pp-hero">
        <img src="../discovery-assets/papi-merhaba.webp" alt="Papi" width="96" height="96">
        <h1>DijiMedu Uygulamasını İndir</h1>
        <p>Akıllı tahtayı tek dokunuşla açmak için DijiMedu uygulamasını telefonuna yükle.</p>
      </div>
      <div class="pp-warn-box">
        📱 <strong>DijiMedu’yu yükledikten sonra tahtadaki QR kodu tekrar okutun.</strong>
      </div>
      <div class="pp-actions">
        <a id="ppStoreLink" class="pp-btn pp-btn-primary" href="${esc(storeUrl)}">
          ${isIOS ? '' : '▶'} ${esc(storeName)}’a Git
        </a>
        <button id="ppContinueWeb" type="button" class="pp-btn pp-btn-ghost">
          Tarayıcıdan devam et
        </button>
      </div>
    `;

    document.getElementById('ppContinueWeb').onclick = () => {
      const next = new URL(location.href);
      next.searchParams.set('web', '1');
      location.replace(next.href);
    };

    // Attempt automatic store redirect; if blocked by browser, button above remains clickable.
    if (params.get('noRedirect') !== '1') {
      setTimeout(() => {
        try {
          if (document.visibilityState === 'visible') location.href = storeUrl;
        } catch {}
      }, 900);
    }
  }

  function renderManualEntry(errorMsg = '') {
    const hasSession = candidateTokens().length > 0;
    if (hasSession && params.get('kodGir') === '1') {
      clearPending();
    }
    const loginBanner = hasSession ? '' : `
      <div class="pp-warn-box" role="status" style="margin-bottom:14px;text-align:left">
        🔐 <strong>Akıllı tahtayı eşleştirmek için önce giriş yapmalısın.</strong><br>
        <span>Öğretmen hesabınla giriş yaptıktan sonra bu tahta kodu ekranı otomatik olarak açılır.</span>
        <div class="pp-actions" style="margin-top:10px">
          <button id="ppManualTeacherCode" type="button" class="pp-btn pp-btn-primary">🔑 Öğretmen Koduyla Giriş Yap</button>
          <button id="ppManualLogin" type="button" class="pp-btn pp-btn-teal">Giriş Yap</button>
        </div>
      </div>
    `;

    root.innerHTML = `
      <div class="pp-hero">
        <img src="../discovery-assets/papi-merhaba.webp" alt="Papi" width="96" height="96">
        <h1>Tahta Kodunu Gir</h1>
        <p>Akıllı tahtada görünen 6 karakterli kodu aşağıya yaz.</p>
      </div>
      ${loginBanner}
      <form id="ppManualForm" class="pp-code-form">
        <input id="ppCodeInput" class="pp-code-input" type="text" maxlength="7" autocomplete="off"
               autocapitalize="characters" spellcheck="false" placeholder="ABC-123"
               value="${esc(formatCode(currentManualCode))}" aria-label="Tahta kodu" required>
        <p id="ppStatus" class="pp-status" role="status">${esc(errorMsg)}</p>
        <button id="ppManualSubmit" type="submit" class="pp-btn pp-btn-teal">Kodu Doğrula</button>
      </form>
    `;

    const input = document.getElementById('ppCodeInput');
    if (hasSession && params.get('kodGir') === '1') {
      try { input.focus(); } catch {}
    }
    const teacherLoginBtn = document.getElementById('ppManualTeacherCode');
    const normalLoginBtn = document.getElementById('ppManualLogin');
    if (teacherLoginBtn) {
      teacherLoginBtn.onclick = () => {
        savePending('', normalizeCode(input.value), true, 'teacher');
        location.assign('../?ogretmenGiris=1&tahtaDon=1');
      };
    }
    if (normalLoginBtn) {
      normalLoginBtn.onclick = () => {
        savePending('', normalizeCode(input.value), true, 'personal');
        location.assign('../?giris=1&tahtaDon=1');
      };
    }
    input.addEventListener('input', () => {
      const clean = normalizeCode(input.value);
      input.value = formatCode(clean);
    });
    document.getElementById('ppManualForm').addEventListener('submit', e => {
      e.preventDefault();
      const code = normalizeCode(input.value);
      if (code.length !== 6) {
        document.getElementById('ppStatus').textContent = 'Tahtadaki 6 karakterli kodu eksiksiz yaz.';
        return;
      }
      currentPairToken = '';
      currentManualCode = code;
      void inspectFlow();
    });
  }

  function renderPairingExpired(codeStatus) {
    clearPending();
    const copy = {
      expired: {
        title: 'QR Kodunun Süresi Doldu',
        desc: 'Güvenlik için tahta kodları 2 dakika geçerlidir. Tahtadaki güncel QR kodu tekrar okutun veya yeni kodu girin.',
      },
      approved: {
        title: 'Bu Kod Zaten Kullanıldı',
        desc: 'Aynı QR kodu yalnızca bir kez onaylanabilir. Tahtadaki güncel QR kodu tekrar okutun.',
      },
      claimed: {
        title: 'Bu Tahta Zaten Açıldı',
        desc: 'Bu kod daha önce kullanıldı. Yeni bir tahta açmak için tahtadaki güncel QR kodu okutun.',
      },
      revoked: {
        title: 'Bağlantı İptal Edildi',
        desc: 'Tahtadaki yeni QR kodu tekrar okutabilirsiniz.',
      },
      not_found: {
        title: 'Tahta Kodu Bulunamadı',
        desc: 'Kod hatalı veya süresi geçmiş olabilir. Tahtadaki güncel kodu kontrol edip tekrar deneyin.',
      },
    }[codeStatus] || {
      title: 'Tahta Kodu Geçersiz',
      desc: 'Tahtadaki güncel QR kodu tekrar okutun.',
    };

    root.innerHTML = `
      <div class="pp-hero">
        <img src="../discovery-assets/papi-merhaba.webp" alt="Papi" width="96" height="96">
        <h1>${esc(copy.title)}</h1>
        <p>${esc(copy.desc)}</p>
      </div>
      <div class="pp-actions">
        <button id="ppTryManual" type="button" class="pp-btn pp-btn-teal">Elle Kod Gir</button>
        <a class="pp-btn" href="../">Uygulamaya Dön</a>
      </div>
    `;
    document.getElementById('ppTryManual').onclick = () => {
      currentPairToken = '';
      currentManualCode = '';
      renderManualEntry();
    };
  }

  function redirectWithPending(url, intent) {
    savePending(currentPairToken, currentManualCode, false, intent);
    location.assign(url);
  }

  function renderLoginRequired(pairing) {
    root.innerHTML = `
      <div class="pp-hero">
        <img src="../discovery-assets/ogretmen.webp" alt="Öğretmen" width="96" height="96">
        <h1>Öğretmen Hesabınla Giriş Yap</h1>
        <p>Giriş yaptıktan sonra doğrudan <strong>“Bu tahtayı aç”</strong> onayına geri döneceksin.</p>
      </div>
      <div class="pp-info-box">
        <strong>🖥️ ${esc(pairing.boardLabel || 'Akıllı Tahta')}</strong>
        <span>Onay bekleniyor · Tahtada şifre yazılmaz</span>
      </div>
      <div class="pp-actions">
        <button id="ppBtnLogin" type="button" class="pp-btn pp-btn-primary">Giriş Yap</button>
        <button id="ppBtnTeacherCode" type="button" class="pp-btn pp-btn-teal">🔑 Öğretmen Koduyla Giriş Yap</button>
        <button id="ppBtnRegister" type="button" class="pp-btn">🎓 Öğretmen Olarak Üye Ol</button>
        <a class="pp-btn pp-btn-ghost" href="../">Uygulamaya Dön</a>
      </div>
    `;
    document.getElementById('ppBtnLogin').onclick = () => redirectWithPending('../?giris=1&tahtaDon=1', 'personal');
    document.getElementById('ppBtnTeacherCode').onclick = () => redirectWithPending('../?ogretmenGiris=1&tahtaDon=1', 'teacher');
    document.getElementById('ppBtnRegister').onclick = () => redirectWithPending('../?baslangic=1&rol=ogretmen&tahtaDon=1', 'signup');
  }

  function renderNotEligible(pairing, auth) {
    const reason = auth?.reason || 'not_teacher';
    let title = 'Öğretmen Yetkisi Gerekiyor';
    let message = 'Açık olan hesapta öğretmen yetkisi bulunmuyor. Akıllı tahtayı açmak için öğretmen hesabınla giriş yap veya öğretmen olarak üye ol.';

    if (reason === 'teacher_pending') {
      title = 'Öğretmen Onayın Bekliyor';
      message = auth.emailVerified
        ? 'Öğretmen başvurun alındı. Yönetici onayı tamamlandığında akıllı tahtayı açabilirsin.'
        : 'Öğretmen başvurun alındı. Önce e-posta adresini doğrula; yönetici onayı tamamlanınca tahtayı açabilirsin.';
    } else if (reason === 'email_unverified') {
      title = 'E-posta Doğrulaması Gerekiyor';
      message = 'Akıllı tahtayı açmak için önce kişisel hesabındaki e-posta doğrulamasını tamamlamalısın.';
    } else if (reason === 'branch_pending') {
      title = 'Branş Onayı Gerekiyor';
      message = 'Akıllı tahtayı açmak için önce uygulamada İngilizce öğretmeni branş beyanını tamamlamalısın.';
    }

    root.innerHTML = `
      <div class="pp-hero">
        <img src="../discovery-assets/ogretmen.webp" alt="Öğretmen" width="96" height="96">
        <h1>${esc(title)}</h1>
        <p>${esc(message)}</p>
      </div>
      ${auth?.accountName ? `<div class="pp-warn-box">Açık hesap: <strong>${esc(auth.accountName)}</strong></div>` : ''}
      <div class="pp-actions">
        <button id="ppBtnTeacherLogin" type="button" class="pp-btn pp-btn-primary">🔑 Öğretmen Hesabıyla Giriş Yap</button>
        <button id="ppBtnTeacherSignup" type="button" class="pp-btn pp-btn-teal">🎓 Öğretmen Olarak Üye Ol</button>
        ${['teacher_pending', 'email_unverified', 'branch_pending'].includes(reason)
          ? '<button id="ppBtnRecheck" type="button" class="pp-btn">↻ Durumu Tekrar Kontrol Et</button>'
          : ''}
        <a class="pp-btn pp-btn-ghost" href="../">Uygulamaya Dön</a>
      </div>
    `;

    document.getElementById('ppBtnTeacherLogin').onclick = () => redirectWithPending('../?ogretmenGiris=1&tahtaDon=1', 'teacher');
    document.getElementById('ppBtnTeacherSignup').onclick = () => redirectWithPending('../?baslangic=1&rol=ogretmen&tahtaDon=1', 'signup');
    const recheck = document.getElementById('ppBtnRecheck');
    if (recheck) recheck.onclick = () => void inspectFlow();
  }

  function renderConfirm(pairing, auth) {
    root.innerHTML = `
      <div class="pp-hero">
        <img src="../discovery-assets/papi-merhaba.webp" alt="Papi" width="96" height="96">
        <h1>Bu Tahtayı Aç?</h1>
        <p>Onayladığında <strong>${esc(auth.teacherName || 'Öğretmen')}</strong> hesabının <strong>Sınıf Oyunları</strong> sekmesi akıllı tahtada açılır.</p>
      </div>
      <div class="pp-info-box">
        <strong>🖥️ ${esc(pairing.boardLabel || 'Akıllı Tahta')}</strong>
        <span>🔒 Öğrenci raporları, iletişim bilgileri ve hesap ayarları yalnızca telefonunda kalır.</span>
        <span>⏱️ Tahta oturumu 80 dakika sonra otomatik kapanır.</span>
      </div>
      <p id="ppStatus" class="pp-status" role="status"></p>
      <div class="pp-actions">
        <button id="ppApproveBtn" type="button" class="pp-btn pp-btn-primary">✓ Bu tahtayı aç</button>
        <a class="pp-btn" href="../">Vazgeç</a>
      </div>
    `;

    const approveBtn = document.getElementById('ppApproveBtn');
    const statusEl = document.getElementById('ppStatus');
    approveBtn.onclick = async () => {
      approveBtn.disabled = true;
      statusEl.textContent = '';
      try {
        const payload = currentPairToken ? { pairToken: currentPairToken } : { manualCode: currentManualCode };
        const res = await api('smartboardApprove', payload, activeToken);
        clearPending();
        renderApproved(res,true);
      } catch (err) {
        if (['expired', 'already_used', 'revoked', 'not_found'].includes(err.code)) {
          renderPairingExpired(err.code === 'already_used' ? 'approved' : err.code);
          return;
        }
        statusEl.textContent = err.message || 'Tahta açılamadı. Tekrar dene.';
        approveBtn.disabled = false;
      }
    };
  }

  function renderApproved(res,fresh=false) {
    // Reuse only the exact account that approved the pairing.
    try {
      const live=JSON.parse(sessionStorage.getItem('dm_tp_session')||'null');
      const saved=JSON.parse(localStorage.getItem('dm_teacher_sessions_v1')||'[]');
      const teacher=[live,...saved].find(s=>s&&!s.smartboard&&s.teacherToken===activeToken&&s.participant?.token);
      if(teacher && res.pairingId){
        sessionStorage.setItem('dm_tp_session',JSON.stringify({...teacher,route:'home'}));
        sessionStorage.setItem('dm_panel_pair',JSON.stringify({id:res.pairingId,owner:teacher.name,fresh}));
        location.replace('../?ogretmen=1');
        return;
      }
    } catch {}
    window.dmBoardRemote.phone(root, res.pairingId, activeToken,
      () => api('smartboardRevoke', { pairingId: res.pairingId }, activeToken), panelUrl);
  }

  function resumeRemote(id) {
    // Use the same account as the panel that supplied the active board.
    try {
      if (teacherMode) {
        const session = JSON.parse(sessionStorage.getItem('dm_tp_session') || 'null');
        if (!session?.smartboard) {
          activeToken = session?.teacherToken || '';
          if (!activeToken) {
            const last = JSON.parse(localStorage.getItem('dm_last_account_v1') || 'null');
            if (last?.kind === 'teacher') activeToken = last.token || '';
          }
        }
      } else {
        activeToken = sessionStorage.getItem('ing_ogr_token') || localStorage.getItem('ing_token') || '';
      }
    } catch {}
    const validId = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
    if (validId && typeof activeToken === 'string' && activeToken.length >= 16) {
      renderApproved({ pairingId: id });
      return;
    }
    root.innerHTML = `
      <div class="pp-hero">
        <h1>Kumanda açılamadı</h1>
        <p>${validId ? 'Öğretmen paneline dönüp açık tahtanı tekrar seç.' : 'Tahta bağlantısı geçersiz.'}</p>
      </div>
      <div class="pp-actions"><a class="pp-btn pp-btn-teal" href="${panelUrl}">Panele Dön</a></div>
    `;
  }

  async function inspectFlow() {
    if (!currentPairToken && !currentManualCode && params.get('kodGir') !== '1') {
      const pending = readPending();
      if (pending?.pairToken || pending?.manualCode) {
        currentPairToken = pending.pairToken || '';
        currentManualCode = normalizeCode(pending.manualCode || '');
      }
    }

    if (!currentPairToken && !currentManualCode) {
      renderManualEntry();
      return;
    }

    const payload = currentPairToken ? { pairToken: currentPairToken } : { manualCode: currentManualCode };
    const tokens = candidateTokens();
    let result = null;
    activeToken = '';

    // Try each available phone token (teacher session first, then personal learner session)
    // so an expired teacher token automatically falls back to a valid personal token.
    for (const tok of tokens) {
      try {
        const res = await api('smartboardInspect', payload, tok);
        if (res.auth?.eligible) {
          result = res;
          activeToken = tok;
          break;
        }
        if (res.auth?.loggedIn && !result) {
          result = res;
          activeToken = tok;
        }
      } catch {}
    }

    if (!result) {
      try {
        result = await api('smartboardInspect', payload, '');
      } catch (err) {
        renderManualEntry(err.message || 'Sunucuya bağlanılamadı. Tekrar dene.');
        return;
      }
    }

    const pairing = result.pairing || { status: 'not_found' };
    const auth = result.auth || { loggedIn: false, eligible: false };

    let previousId;
    try { previousId = sessionStorage.getItem('dm_remote_id'); } catch {}
    if (pairing.id === previousId && activeToken && ['approved','claimed'].includes(pairing.status)) {
      renderApproved({pairingId:pairing.id});
      return;
    }
    if (pairing.status !== 'pending') {
      renderPairingExpired(pairing.status);
      return;
    }
    if (!auth.loggedIn) {
      renderLoginRequired(pairing);
      return;
    }
    if (!auth.eligible) {
      renderNotEligible(pairing, auth);
      return;
    }
    renderConfirm(pairing, auth);
  }

  if (params.has('kumanda')) {
    resumeRemote(params.get('kumanda'));
    return;
  }

  // Boot: on iPhone/Android mobile web browser (app not installed), redirect to App Store / Google Play
  const platform = detectMobilePlatform();
  const forceWeb = params.get('web') === '1';
  if ((platform === 'ios' || platform === 'android') && !isNativeApp() && !forceWeb) {
    renderStoreRedirect(platform);
    return;
  }

  void inspectFlow();
})();
