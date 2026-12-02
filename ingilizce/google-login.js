/* Optional Google student login. Legacy login remains the default and fallback. */
(function () {
  'use strict';
  document.addEventListener('input',e=>{if(e.target?.id==='googleYeniSube')e.target.value=e.target.value.toLocaleUpperCase('tr-TR');});
  const $ = id => document.getElementById(id);
  let linking = false;
  // Play Store (TWA) içinde Google girişi gösterilmez: Aileler politikası çocuklara yönelik uygulamada OAuth girişini kısıtlıyor.
  const androidUygulama = (() => {
    // App Store (iOS) uygulamasında da aynı kural: Google, uygulama içi tarayıcıdan girişi zaten engelliyor.
    try { if (window.Capacitor?.isNativePlatform?.()) return true; } catch (_) {}
    try {
      if (document.referrer.startsWith('android-app://') || new URLSearchParams(location.search).get('kaynak') === 'android') sessionStorage.setItem('dm_android_uygulama', '1');
      // A previous TWA visit must never hide Google login in a normal browser tab.
      return document.referrer.startsWith('android-app://') || new URLSearchParams(location.search).get('kaynak') === 'android';
    } catch (_) { return false; }
  })();
  window.dmAndroidUygulama = androidUygulama;
  let busy = false;
  let googleConfigured = null;
  const legacyLogin = window.girisYap;
  const legacyLogout = window.cikisYap;
  const subtitle = $('girisSubtitle');
  const originalSubtitle = subtitle.textContent;
  const area = document.createElement('div');
  area.hidden = androidUygulama;
  area.id = "dmGoogleLoginArea";
  area.style.marginTop = '14px';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dm-google-login';
  button.setAttribute('aria-label', 'Google ile giriş yap');
  button.innerHTML = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.43h11a9.4 9.4 0 0 1-4.08 6.18v5.14h6.6c3.86-3.55 6.09-8.77 6.09-14.83z"/><path fill="#34A853" d="M24 44c5.5 0 10.11-1.82 13.52-4.96l-6.6-5.14c-1.82 1.22-4.15 1.95-6.92 1.95-5.32 0-9.82-3.59-11.44-8.42H5.74v5.3A20 20 0 0 0 24 44z"/><path fill="#FBBC05" d="M12.56 27.43A12 12 0 0 1 11.93 24c0-1.19.21-2.34.63-3.43v-5.3H5.74A20 20 0 0 0 4 24c0 3.23.77 6.29 1.74 8.73l6.82-5.3z"/><path fill="#EA4335" d="M24 12.15c3 0 5.7 1.03 7.82 3.07l5.86-5.86A19.69 19.69 0 0 0 24 4 20 20 0 0 0 5.74 15.27l6.82 5.3C14.18 15.74 18.68 12.15 24 12.15z"/></svg><span>Google ile giriş yap</span>';
  button.style.cssText = 'width:100%;min-height:52px;padding:14px 16px;border:2px solid #4285f4;border-radius:14px;background:#fff;color:#202124;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:12px;box-shadow:0 4px 16px rgba(66,133,244,.25)';
  const loginStyle = document.createElement('style');
  loginStyle.textContent = "\n#login-container { background:#fff!important;color:#123944!important;border:1px solid #e2e8ec!important;box-shadow:0 12px 36px rgba(15,60,70,.09)!important;max-width:430px!important;width:calc(100% - 28px)!important;padding:28px 22px!important;border-radius:22px!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,Arial,sans-serif!important;}\n#login-container [hidden] { display:none!important; }\n#login-container .dm-logo-row { margin-bottom:26px!important;gap:12px!important; }\n#login-container .dm-logo-icon { width:58px!important;height:58px!important; }\n#login-container .dm-logo-word {font-size:28px!important;color:#0c6c77!important;}\n#login-container .dm-diji {color:#0c6c77!important;}\n#login-container .dm-medu {color:#079aaa!important;}\n#login-container .dm-logo-tag {font-size:10px!important;letter-spacing:1.4px;color:#37616b!important;}\n#login-container h2 { font-family:system-ui,-apple-system,BlinkMacSystemFont,Arial,sans-serif!important;font-weight:700!important;letter-spacing:normal!important;font-size:27px!important;line-height:1.25!important;color:#123944!important;margin:0 0 10px!important; }\n#login-container .subtitle {font-size:14px!important;line-height:1.6!important;color:#657786!important;margin-bottom:24px!important;}\n#login-container .form-group {margin:0 0 16px!important;text-align:left!important;}\n#login-container .form-group label {display:block!important;font-size:13px!important;font-weight:600!important;color:#344d61!important;margin-bottom:7px!important;}\n#login-container .form-group input,#login-container .form-group select {width:100%!important;min-width:0!important;min-height:48px!important;padding:12px 13px!important;border:1px solid #d5dfe5!important;border-radius:9px!important;background:#fdfefe!important;color:#263d4d!important;font-family:inherit!important;font-size:16px!important;box-shadow:none!important;box-sizing:border-box!important;}\n#login-container input::placeholder {color:#8795a6!important;font-size:14px!important;}\n#login-container input:focus,#login-container select:focus {outline:2px solid #80cad0!important;outline-offset:1px;}\n#login-container .btn-giris {min-height:48px!important;border-radius:9px!important;background:#07838c!important;color:white!important;border:0!important;box-shadow:none!important;font-size:15px!important;font-weight:700!important;padding:13px!important;width:100%!important;}\n#login-container .dm-google-login {min-height:48px!important;padding:0!important;border:1px solid #dadce0!important;border-radius:9px!important;box-shadow:none!important;font-size:14px!important;background:#fff!important;color:#202124!important;}\n#login-container .dm-google-login:hover {background:#f0f5ff!important;}\n#login-container .dm-google-login:disabled {opacity:.65;cursor:wait;}\n#login-container .dm-login-actions {display:flex;flex-direction:column;gap:10px;margin-top:14px;}\n#login-container .dm-login-actions button {width:100%;min-height:46px;padding:12px;border-radius:9px;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;}\n#login-container .dm-register-action {background:#fff!important;color:#07838c!important;border:1px solid #07838c!important;}\n#login-container .dm-forgot-action {background:transparent!important;color:#315475!important;border:0!important;text-decoration:underline;font-size:13px!important;min-height:40px!important;}\n#login-container a {color:#217982!important;}\n#login-container > a[href=\"gizlilik.html\"] {border-top:1px solid #e5ebef;padding-top:18px!important;margin-top:22px!important;font-size:12px!important;color:#5a7184!important;text-decoration:none!important;}\n#login-container #mesaj {font-size:13px!important;line-height:1.5;color:#a43030;}\n#login-container .dm-divider {display:flex;align-items:center;gap:12px;margin:18px 0 0;color:#80909e;font-size:12px;}\n#login-container .dm-divider:before,#login-container .dm-divider:after {content:\"\";height:1px;flex:1;background:#e2e8ed;}\n#login-container .dm-registration {margin-top:8px!important;text-align:left;}\n#login-container .dm-verified {font-size:13px;color:#2b6850;background:#edf9f1;padding:12px;border-radius:9px;margin-bottom:12px;}\n#login-container .dm-form-intro {font-size:13px;color:#657786;line-height:1.5;margin-bottom:18px;}\n#login-container .dm-section {font-size:11px;font-weight:700;color:#778698;letter-spacing:.9px;margin:18px 0 13px;}\n#login-container .dm-field-row {display:grid;grid-template-columns:1fr 1fr;gap:12px;}\n#login-container .dm-optional {float:right;font-size:10px;background:#eef1f5;color:#667b89;padding:3px 6px;border-radius:8px;}\n#login-container .dm-consent {display:flex;align-items:flex-start;gap:10px;background:#f3f6f8;padding:12px;border-radius:10px;margin:8px 0 16px;font-size:11px!important;line-height:1.6;color:#566b7c;}\n#login-container .dm-consent input {width:18px!important;height:18px!important;min-height:18px!important;flex-shrink:0;margin-top:2px;padding:0!important;accent-color:#07838c;}\n#login-container .dm-consent small {display:block;font-size:10px;margin-top:5px;}\n#login-container .dm-link-button {background:transparent!important;border:0!important;color:#315475!important;font-family:inherit;font-size:12px;text-decoration:underline;cursor:pointer;min-height:40px;padding:8px;}\n#login-container .dm-existing-account {display:block;margin:2px auto 0;}\n#login-container button:focus-visible {outline:3px solid #80cad0;outline-offset:3px;}\n";
  document.head.append(loginStyle);
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Giriş ekranına dön';
  cancel.className = 'dm-link-button';
  cancel.hidden = true;
  cancel.style.cssText = 'margin-top:10px;background:transparent;border:0;color:inherit;cursor:pointer';
  const create = document.createElement('button');
  create.type = 'button';
  create.textContent = 'Hesabım yok, yeni öğrenci kaydı oluştur';
  create.hidden = true;
  create.style.cssText = button.style.cssText + ';margin-top:12px;background:#eef6ff';
  const registration = document.createElement('form');
  registration.hidden = true;
  registration.className = 'dm-registration';
  registration.innerHTML = `
    <div class="dm-verified">✓ Google hesabın doğrulandı.</div>
    <p class="dm-form-intro">Öğrenci ve veli bilgilerini tamamla.</p>
    <div class="dm-register-step" data-register-step="0"><h3 class="dm-section">1 / 3 · ÖĞRENCİ BİLGİLERİ</h3>
    <div class="form-group"><label for="googleYeniKullanici">Kullanıcı adı (takma ad)</label><input id="googleYeniKullanici" required minlength="3" maxlength="20" pattern="[A-Za-z0-9çğıöşüÇĞİÖŞÜ._\\-]{3,20}" autocapitalize="off" spellcheck="false" placeholder="ör. yildiz42" title="3-20 karakter, boşluksuz; harf, rakam, nokta, alt çizgi ya da tire"><small style="display:block;font-size:11px;color:#64748b;margin-top:3px">Liglerde herkes bunu görür. Gerçek adını yazma.</small></div><div class="form-group"><label for="googleYeniAd">Öğrencinin adı soyadı</label><input id="googleYeniAd" required minlength="3" maxlength="60" autocomplete="name" placeholder="Ad ve soyad"><small style="display:block;font-size:11px;color:#64748b;margin-top:3px">Sadece öğretmen görür.</small></div>
    <div class="form-group"><label for="googleYeniOgrenim">Öğrenme amacın</label><select id="googleYeniOgrenim"><option value="school">Okul derslerim için (1–10. sınıf)</option><option value="independent">Kendim için İngilizce öğreniyorum</option></select></div>
    <div id="googleYeniOkulAlanlari">
    <div class="dm-field-row">
      <div class="form-group"><label for="googleYeniSinif">Sınıf</label><select id="googleYeniSinif" required><option value="">Seçin</option>${Array.from({length:10}, (_, i) => `<option value="${i+1}">${i+1}. sınıf</option>`).join('')}</select></div>
      <div class="form-group"><label for="googleYeniSube">Şube</label><input id="googleYeniSube" required maxlength="10" placeholder="Örn: A"></div>
    </div>
    </div>
    </div><div class="dm-register-step" data-register-step="1" hidden><h3 class="dm-section">2 / 3 · VELİ BİLGİLERİ</h3>
    <div class="form-group"><label for="googleYeniTelefon">Veli cep telefonu</label><input id="googleYeniTelefon" type="tel" required placeholder="05XX XXX XX XX" autocomplete="tel"></div>
    <div class="form-group"><label for="googleYeniEmail">Veli e-posta adresi</label><input id="googleYeniEmail" type="email" required maxlength="120" autocomplete="email" placeholder="ornek@email.com"></div>
    <div class="form-group"><label for="googleYeniKod">Öğretmen kodu <span class="dm-optional">İsteğe bağlı</span></label><input id="googleYeniKod" maxlength="10" placeholder="Varsa öğretmeninin kodu"></div>
    </div><div class="dm-register-step" data-register-step="2" hidden><h3 class="dm-section">3 / 3 · ONAY VE TAMAMLAMA</h3><label class="dm-consent"><input id="googleYeniOnay" type="checkbox" required><span><a href="gizlilik.html" target="_blank" rel="noopener">Gizlilik Politikası ve KVKK Aydınlatma Metni’ni</a> okudum ve bilgi edindim. <a href="kullanim-kosullari.html" target="_blank" rel="noopener">Kullanım koşullarını</a> kabul ediyorum. Çocuğun yasal temsilcisi olarak bu kayıt talebini iletiyorum.<small>Bu beyan genel açık rıza veya yurt dışı aktarım izni değildir.</small></span></label>
    <label class="dm-consent"><input id="googleYeniPapiMail" type="checkbox"><span>🦜 Papi'den İngilizce ilerleme özetleri, haftalık lig haberleri ve öğrenme hatırlatmaları almak istiyorum.<small>İsteğe bağlıdır. Öğrenci ve veli e-posta adresleri ayrıca doğrulanır; istediğimiz zaman abonelikten çıkabiliriz.</small></span></label>
    </div><div class="dm-register-navigation"><button type="button" id="googleYeniGeri" class="dm-link-button">← Geri</button><button type="button" id="googleYeniIleri" class="btn-giris">İleri →</button><button id="googleYeniGonder" type="submit" class="btn-giris" hidden>Kaydı tamamla ve giriş yap</button></div>
    <p id="googleYeniMesaj" role="status" style="font-size:12px"></p>
    <button id="googleMevcutHesap" type="button" class="dm-link-button dm-existing-account">Hesabım Var · Giriş Yap</button>`;
  // The new-account helper stays detached; Google return opens the form directly.
  area.append(button, registration, cancel);

  $('loginForm').after(area);
  // One form, three accessible stages. Values persist when navigating back.
  const registrationSteps = [...registration.querySelectorAll('[data-register-step]')];
  let registrationStep = 0;
  function displayRegistrationStep(index) {
    registrationStep = Math.max(0, Math.min(index, registrationSteps.length - 1));
    registrationSteps.forEach((step, i) => {
      step.hidden = i !== registrationStep;
      step.querySelectorAll('input,select,textarea').forEach(input => { input.disabled = i !== registrationStep; });
    });
    $('googleYeniGeri').hidden = registrationStep === 0;
    $('googleYeniIleri').hidden = registrationStep === registrationSteps.length - 1;
    $('googleYeniGonder').hidden = registrationStep !== registrationSteps.length - 1;
    $('googleYeniMesaj').textContent = '';
  }
  $('googleYeniGeri').onclick = () => { if (!busy) displayRegistrationStep(registrationStep - 1); };
  $('googleYeniIleri').onclick = () => {
    if (busy) return;
    const fields = [...registrationSteps[registrationStep].querySelectorAll('input,select,textarea')];
    if (fields.some(field => !field.reportValidity())) return;
    displayRegistrationStep(registrationStep + 1);
    registrationSteps[registrationStep].querySelector('input:not([type="checkbox"]),select')?.focus();
  };
  displayRegistrationStep(0);

  // Keep existing registration/password handlers and place their controls directly after Google.
  const loginCard = $('login-container');
  const heading = loginCard.querySelector('h2');
  heading.textContent = 'Hoş geldin';
  subtitle.textContent = 'Öğrenmeye kaldığın yerden devam et.';
  const loginSubtitle = subtitle.textContent;
  for (const [id, text] of [['ogrenci', 'Kullanıcı adı'], ['sifre', 'Şifre']]) {
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = text;
    $(id).before(label);
  }
  const divider = document.createElement('div');
  divider.className = 'dm-divider';
  divider.textContent = 'veya';
  area.prepend(divider);
  const actions = document.createElement('div');
  actions.className = 'dm-login-actions';
  const registerLink = loginCard.querySelector('[onclick="kayitOlAc()"]');
  const forgotLink = loginCard.querySelector('[onclick="sifremiUnuttumAc()"]');
  if (registerLink && forgotLink) {
    const oldActions = registerLink.parentElement;

    for (const [link, className] of [[registerLink, 'dm-register-action'], [forgotLink, 'dm-forgot-action']]) {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = className;
      action.textContent = link.textContent;
      action.onclick = () => link.click();
      actions.append(action);
    }
    area.after(actions);
    oldActions.hidden = true;
    oldActions.style.display = 'none';
  }
  loginCard.querySelectorAll('a[href="hesap-sil.html"]').forEach(link => link.remove());


  function message(text) {
    $('mesaj').className = 'error';
    $('mesaj').textContent = text;
  }
  function reset() {
    linking = false;
    subtitle.textContent = loginSubtitle;
    heading.textContent = 'Hoş geldin';
    actions.hidden = false;
    divider.hidden = false;
    $('girisBtn').textContent = 'Giriş Yap';
    cancel.hidden = true;
    button.hidden = false;
    create.hidden = true;
    registration.hidden = true;
    $('loginForm').hidden = false;
    sessionStorage.removeItem('diji_google_pending');
  }
  async function googleRequest(operation, credentials) {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error || !data.session) throw new Error('Google oturumu alınamadı. Tekrar dene.');
    const response = await fetch(apiURL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
      body: JSON.stringify(Object.assign({ islem: operation }, credentials || {}))
    });
    return response.json();
  }
  function enter(result) {
    if (!result.ok || !result.token || result.rol !== 'ogrenci') throw new Error('Öğrenci oturumu oluşturulamadı.');
    // Use the exact existing portal session path; learning data stays on the server.
    window.dmSavedSessions?.remember();
    window.dmSavedSessions?.remember({name:result.ogrenci,token:result.token,role:result.rol,google:true});
    localStorage.setItem('ing_token', result.token);
    localStorage.setItem('ing_oturumAcik', 'true');
    localStorage.setItem('ing_aktifOgrenci', result.ogrenci);
    localStorage.setItem('ing_google_auth', 'true');
    localStorage.setItem('ing_toplamSaniye', '0');
    sessionStorage.removeItem('ing_oturum_bitti');
    sessionStorage.removeItem('ing_ogr_token');
    sessionStorage.removeItem('diji_google_pending');
    location.replace(location.pathname);
  }
  async function receive() {
    try {
      const result = await googleRequest('googleGiris');
      if (result.ok) return enter(result);
      if (!result.baglantiGerekli) throw new Error(result.mesaj || 'Google ile giriş yapılamadı.');
      linking = true;
      area.hidden = false;
      button.hidden = true;
      cancel.hidden = false;
      create.hidden = false;
      subtitle.textContent = 'Google hesabını bağlamak için mevcut öğrenci kullanıcı adını ve şifreni bir kez yaz.';
      $('girisBtn').disabled = false;
      $('girisBtn').textContent = 'Hesabımı bağla ve giriş yap';
      message(result.mesaj);
      await create.onclick();
    } catch (error) {
      reset();
      message(error.message || 'Google ile giriş yapılamadı. Mevcut girişini kullanabilirsin.');
    }
  }
  button.onclick = async function () {
    if (busy) return;
    if (!window.supabaseClient?.auth) { message('Google bağlantısı yüklenemedi. Sayfayı yenileyip tekrar deneyin.'); return; }
    if (googleConfigured === false) { message('Google ile giriş yapılandırması şu anda kullanılamıyor. Kullanıcı adı ve şifrenle giriş yapabilirsin.'); return; }
    button.disabled = true;
    try {
      sessionStorage.setItem('diji_google_pending', '1');
      const callback = new URL(location.pathname, location.origin);
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: callback.href, queryParams: { prompt: 'select_account' } }
      });
      if (error) throw error;
    } catch (error) {
      reset();
      message('Google ile giriş başlatılamadı. Mevcut kullanıcı adı ve şifrenle giriş yapabilirsin.');
      button.disabled = false;
    }
  };
  create.onclick = async function () {
    if (busy) return;
    if(window.dmFirstDiscovery?.openGoogleRegistration){window.dmFirstDiscovery.openGoogleRegistration();return;}
    linking = false;
    $('loginForm').hidden = true;
    create.hidden = true;
    registration.hidden = false;
    button.hidden = true;
    divider.hidden = true;
    actions.hidden = true;
    heading.textContent = 'Kaydını tamamla';
    registration.reset();
    displayRegistrationStep(0);
    subtitle.textContent = 'Google ile yeni öğrenci kaydı';
    $('mesaj').textContent = '';
    const { data } = await supabaseClient.auth.getSession();
    const name = data?.session?.user?.user_metadata?.full_name || '';
    // Display-only suggestion; identity and account ownership are verified by the server.
    $('googleYeniAd').value = String(name).slice(0,60);
    $('googleYeniKod').value = new URLSearchParams(location.search).get('kod') || '';
    $('googleYeniKullanici').focus();
  };
  $('googleMevcutHesap').onclick = function () {
    linking = true;
    registration.hidden = true;
    displayRegistrationStep(0);
    $('loginForm').hidden = false;
    heading.textContent = 'Hesabını bağla';
    subtitle.textContent = 'Mevcut öğrenci kullanıcı adını ve şifreni bir kez yaz.';
    $('girisBtn').textContent = 'Hesabımı bağla ve giriş yap';
    $('mesaj').textContent = '';
    $('ogrenci').focus();
  };
  registration.onsubmit = async function (event) {
    event.preventDefault();
    if (busy || !registration.reportValidity()) return;
    busy = true;
    const submit = $('googleYeniGonder'), resultText = $('googleYeniMesaj');
    submit.disabled = true;
    cancel.disabled = true;
    resultText.textContent = 'Kaydın oluşturuluyor…';
    try {
      const result = await googleRequest('googleKayit', {
        ogrenciAdi: $('googleYeniKullanici').value.trim(), adSoyad: $('googleYeniAd').value.trim(), ogrenimTuru: $('googleYeniOgrenim').value, sinif: $('googleYeniOgrenim').value === 'independent' ? null : $('googleYeniSinif').value,
        sube: $('googleYeniOgrenim').value === 'independent' ? null : $('googleYeniSube').value.trim().toLocaleUpperCase('tr-TR'), telefon: $('googleYeniTelefon').value.trim(),
        email: $('googleYeniEmail').value.trim(), ogretmenKodu: $('googleYeniKod').value.trim(),
        kvkkOnay: $('googleYeniOnay').checked
      });
      if (!result.ok || !result.kayitOlustu) throw new Error(result.mesaj || 'Kayıt tamamlanamadı.');
      if ($('googleYeniPapiMail')?.checked) {
        try {
          const auth = await supabaseClient.auth.getSession();
          const token = auth.data?.session?.access_token;
          if (token) {
            await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-progress-optin', {
              method:'POST',
              headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
              body:JSON.stringify({subscribe:true})
            });
          }
        } catch (err) { console.warn('Papi abonelik isteği sonraki girişte yeniden denenebilir.',err); }
      }
      // Google signup redirects to the app: keep the new-account guide intent
      // across this one navigation, never for ordinary returning sign-ins.
      if(result.ogrenci)sessionStorage.setItem('dm_email_signup_pending',String(result.ogrenci).trim().toLocaleLowerCase('tr'));
      enter(result);
    } catch (error) { resultText.textContent = error.message || 'Bağlantı hatası. Tekrar dene.'; }
    finally { busy = false; submit.disabled = false; cancel.disabled = false; }
  };
  $('googleYeniOgrenim').addEventListener('change',()=>{
    const independent=$('googleYeniOgrenim').value==='independent';
    $('googleYeniOkulAlanlari').hidden=independent;
    $('googleYeniSinif').required=!independent;
    $('googleYeniSube').required=!independent;
    if(independent)$('googleYeniKod').value='';
  });
  cancel.onclick = async function () {
    if (busy) return;
    reset();
    $('sifre').value = '';
    registration.reset();
    $('mesaj').textContent = '';
    await supabaseClient.auth.signOut({ scope: 'local' });
  };
  window.girisYap = async function (event) {
    if (!linking) return legacyLogin.apply(this, arguments);
    if (event) event.preventDefault();
    if (busy) return;
    const username = $('ogrenci').value.trim();
    const password = $('sifre').value.trim();
    if (!username || !password) return message('Kullanıcı adı ve şifreni yaz.');
    busy = true;
    $('girisBtn').disabled = true;
    cancel.disabled = true;
    try {
      const result = await googleRequest('googleBagla', { ogrenci: username, sifre: password });
      if (!result.ok) throw new Error(result.mesaj || 'Hesap bağlanamadı.');
      enter(result);
    } catch (error) { message(error.message || 'Bağlantı hatası. Tekrar dene.'); }
    finally { busy = false; $('sifre').value = ''; $('girisBtn').disabled = false; cancel.disabled = false; }
  };
  // Starting a Google account change preserves the existing portal token until
  // the newly authenticated account has been verified by the existing server flow.
  window.dmGoogleHesapDegistir = async function () {
    if (busy || !supabaseClient?.auth || androidUygulama) return false;
    const accepted = window.confirm('Başka bir Google hesabıyla giriş yapılsın mı? Yeni hesap doğrulanana kadar mevcut öğrenci kaydın korunur.');
    if (!accepted) return false;
    try {
      const callback = new URL(location.pathname, location.origin);
      sessionStorage.setItem('diji_google_pending', '1');
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:callback.href, queryParams:{prompt:'select_account'}}
      });
      if (error) throw error;
      return true;
    } catch (error) {
      sessionStorage.removeItem('diji_google_pending');
      message('Hesap değiştirme başlatılamadı. Mevcut hesabın açık kaldı.');
      return false;
    }
  };
  window.cikisYap = async function () {
    if (localStorage.getItem('ing_google_auth') === 'true') {
      // Clear only this app's Google Auth storage, including when offline.
      try { await supabaseClient.auth.signOut({ scope: 'local' }); } catch (_) {}
      localStorage.removeItem('ing_google_auth');
    }
    return legacyLogout.apply(this, arguments);
  };
  (async function initialize() {
    if(!window.supabaseClient?.auth){area.hidden=false;googleConfigured=false;return;}
    const parameters = new URLSearchParams(location.search);
    if (['google','apple'].includes(parameters.get('kesifKayit'))) return;
    if (parameters.get('google_return') === '1' || sessionStorage.getItem('diji_google_pending') === '1') {
      // Let supabase-js parse the OAuth callback before removing URL parameters.
      await supabaseClient.auth.getSession();
      history.replaceState(null, '', location.pathname);
      if (sessionStorage.getItem('diji_google_pending') === '1') return receive();
    }
    if (androidUygulama) { area.hidden = true; return; }
    try {
      const [settings, readiness] = await Promise.all([
        fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_ANON_KEY } }).then(r => r.json()),
        Promise.resolve({ hazir: true })   /* [Kota] Google tablosu kalıcı; her açılışta sunucuya sorulmaz */
      ]);
      googleConfigured = !!(settings.external?.google && readiness.hazir);
      area.hidden = false;
    } catch (_) { googleConfigured = null; area.hidden = false; }
  })().catch(() => { reset(); message('Google ile giriş tamamlanamadı. Mevcut girişini kullanabilirsin.'); });
})();

/* Papi e-posta davet penceresi geçici olarak kapalı; kullanıcı tercihleri korunuyor. */
