/* =====================================================================
   DijiMedu · Kişisel Bilgiler
   Açmak için: kisiselBilgilerAc()
   index.html'de account-settings.js satırının ALTINA ekleyin:
   <script src="kisisel-bilgiler.js?v=1"></script>
   ===================================================================== */
(function () {
  const API = "https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api";

  const css = `
  .kb-perde{--kb-paper:white;--kb-ink:#271b4b;--kb-muted:#655b7a;--kb-line:#e7e0f3;--kb-soft:#f6f2fd;box-sizing:border-box;position:fixed;inset:0;z-index:2147483605;background:#21164088;display:grid;place-items:center;font-family:inherit}
  .kb-kutu{box-sizing:border-box;background:var(--kb-paper);width:min(100%,490px);height:100%;max-height:100dvh;display:flex;flex-direction:column;overflow:hidden;padding:max(12px,env(safe-area-inset-top,0px)) 18px 0;color:var(--kb-ink)}
  @media(min-width:640px){.kb-kutu{height:min(90dvh,880px);border-radius:22px}}
  .kb-bas{display:flex;align-items:center;gap:9px;flex:none;padding:2px 0 10px;border-bottom:1px solid var(--kb-line)}
  .kb-bas h3{margin:0;font:900 22px/1.15 Nunito,system-ui,sans-serif;color:var(--kb-ink)}
  .kb-x{order:-1;display:grid;place-items:center;flex:none;border:0;background:none;color:var(--kb-ink);width:44px;height:44px;border-radius:10px;cursor:pointer}
  .kb-icerik{flex:auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 2px 16px}
  .kb-altbar{flex:none;padding:9px 0 max(10px,env(safe-area-inset-bottom,0px));background:var(--kb-paper);border-top:1px solid var(--kb-line)}
  .kb-actions{display:flex;gap:8px}
  .kb-actions>button{flex:1;min-width:0}
  .kb-perde button[hidden],.kb-grup[hidden],.kb-iki[hidden]{display:none!important}
  .kb-mesaj{margin:0 0 7px;font-size:13px;font-weight:700}
  .kb-mesaj:empty{display:none}
  .kb-mesaj.hata{color:#bb263e}.kb-mesaj.tamam{color:#087050}
  .kb-grup{border:0;border-bottom:1px solid var(--kb-line);padding:0 0 14px;margin-bottom:14px}
  .kb-grup h4{margin:0 0 12px;font:900 16px/1.2 Nunito,system-ui,sans-serif;color:var(--kb-ink)}
  .kb-alan{margin-bottom:10px}
  .kb-alan:last-child{margin-bottom:0}
  .kb-alan label{display:block;font-size:13px;font-weight:800;margin-bottom:4px;color:var(--kb-ink)}
  .kb-alan input,.kb-alan select{width:100%;min-height:44px;box-sizing:border-box;border:1px solid var(--kb-line);border-radius:10px;padding:8px 11px;font:inherit;font-size:16px;color:var(--kb-ink);background:var(--kb-paper)}
  .kb-alan :is(input,select):focus-visible,.kb-kaydet:focus-visible,.kb-x:focus-visible{outline:2px solid #8051c5;outline-offset:1px}
  .kb-alan input[readonly]{background:var(--kb-soft);color:var(--kb-muted)}
  .kb-ipucu{font-size:12px;color:var(--kb-muted);margin:4px 0}
  .kb-iki{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .kb-sifre{display:none}.kb-sifre.acik{display:block}
  .kb-kaydet,.kb-cikis,.kb-placement{min-height:46px;border-radius:12px;padding:8px 11px;font:800 14px Nunito,system-ui,sans-serif;cursor:pointer}
  .kb-kaydet{border:0;background:#6945b3;color:white}
  .kb-perde.kb-combined .kb-icerik{padding-top:14px}.kb-combined .kb-grup{border:1px solid var(--kb-line);border-radius:19px;padding:14px;margin-bottom:13px;background:var(--kb-paper);box-shadow:0 3px 0 var(--kb-soft)}
  .kb-profile-hero{display:flex;align-items:center;gap:14px;padding:15px;border-radius:22px;background:linear-gradient(120deg,#efe9ff,#ded0fb);color:#33215b;margin-bottom:14px}.kb-profile-hero .kb-current-avatar{display:grid;place-items:center;width:86px;height:86px;border:3px solid white;border-radius:50%;background:#fff9;overflow:hidden;flex:none}.kb-current-avatar img,.kb-current-avatar svg{width:100%;height:100%;object-fit:contain}.kb-profile-hero strong{display:block;font-size:20px;overflow-wrap:anywhere}.kb-profile-hero small{display:block;font-weight:700;margin-top:4px;overflow-wrap:anywhere}.kb-profile-hero>div:last-child{min-width:0}
  .kb-avatar-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.kb-avatar-grid button{display:grid;justify-items:center;gap:4px;border:1px solid var(--kb-line);border-radius:15px;background:var(--kb-soft);color:var(--kb-ink);padding:6px 2px 8px;cursor:pointer;font:800 11px Nunito,system-ui,sans-serif}.kb-avatar-grid button[aria-pressed="true"]{border:2px solid #8059c8;background:#ede4ff;color:#4a2d85;padding:5px 1px 7px}.kb-avatar-grid img{width:64px;height:64px;max-width:100%;object-fit:contain}.kb-avatar-more{margin-top:12px;width:100%;min-height:42px;border:1px solid var(--kb-line);border-radius:12px;background:var(--kb-soft);color:var(--kb-ink);font:800 13px Nunito,system-ui,sans-serif;cursor:pointer}.kb-route-note{margin-top:10px;border:1px solid #c6e9dd;background:#ecfbf4;color:#245948;border-radius:12px;padding:11px;font-size:12px;line-height:1.45}.kb-route-note b{display:block;font-size:13px;margin-bottom:3px}
  .kb-combined .kb-grup>summary{cursor:pointer;font:900 15px Nunito,system-ui,sans-serif;color:var(--kb-ink)}.kb-combined .kb-grup>summary+div{margin-top:12px}
  .kb-cikis,.kb-placement{border:1px solid var(--kb-line);background:var(--kb-soft);color:var(--kb-ink)}
  .kb-kaydet:disabled{opacity:.55;cursor:default}
  .kb-yukleniyor{padding:24px 0;color:var(--kb-muted)}
  html[data-dm-theme="night"] .kb-perde{--kb-paper:#221a33;--kb-ink:#f4ebff;--kb-muted:#d4c5e5;--kb-line:#514264;--kb-soft:#302443;color-scheme:dark}
  html[data-dm-theme="night"] .kb-mesaj.hata{color:#ff9aa8}
  html[data-dm-theme="night"] .kb-mesaj.tamam{color:#85e7bb}`;

  function stilEkle() {
    if (document.getElementById("kbStil")) return;
    const s = document.createElement("style"); s.id = "kbStil"; s.textContent = css; document.head.appendChild(s);
  }
  async function istek(govde) {
    let r; try { r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({...govde,t:localStorage.getItem('ing_token')||''}) }); } catch(e) { return {ok:false,mesaj:'İnternet bağlantını kontrol edip tekrar dene.'}; }
    let d = null; try { d = await r.json(); } catch (e) {}
    return d || { ok: false, mesaj: "Sunucuya ulaşılamadı. İnternet bağlantını kontrol et." };
  }
  const telGoster = t => { const d = String(t || "").replace(/\D/g, ""); return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : String(t || ""); };
  const telSade = t => {
    const d = String(t || "").replace(/\D/g, "");
    return /^5\d{9}$/.test(d) ? "0"+d : /^905\d{9}$/.test(d) ? "0"+d.slice(2) : d;
  };

  window.kisiselBilgilerAc = async function (secenek = {}) {
    const ownerToken=localStorage.getItem('ing_token')||'';
    const returnView=window.dmViewHistory?.capture();stilEkle();
    document.querySelectorAll(".kb-perde").forEach(x => x.remove());
    const perde = document.createElement("div");
    const combined=!secenek.zorunlu&&!window.dmGuestMode&&!window.dmTeacherPortalMode;
    perde.className = "kb-perde"+(combined?" kb-combined":"");
    perde.setAttribute("role", "dialog"); perde.setAttribute("aria-modal", "true"); perde.setAttribute("aria-labelledby", "kbBaslik");
    const headerMarkup = '<header class="kb-bas"><h3 id="kbBaslik" tabindex="-1">'+(combined?'Profilimi düzenle':'Kişisel Bilgiler')+'</h3><button type="button" class="kb-x" aria-label="Geri dön"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button></header>';
    perde.innerHTML = '<div class="kb-kutu">'+headerMarkup+'<div class="kb-yukleniyor">Bilgilerin yükleniyor…</div></div>';
    document.body.appendChild(perde);
    let removeAvatarListener=()=>{};
    const kapat = (force=false) => { if(force!==true && secenek.zorunlu && window.dmContactFrozen)return; removeAvatarListener();perde.remove();window.dmViewHistory?.leave(perde); document.removeEventListener("keydown", esc);document.removeEventListener('dm:contact-exit',forceClose); };
    const forceClose=()=>kapat(true);
    const logout=()=>{if((localStorage.getItem('ing_token')||'')!==ownerToken){forceClose();return;}if(!window.dmContactPolicy?.logout(ownerToken))window.cikisYap?.();};
    document.addEventListener('dm:contact-exit',forceClose);
    const esc = e => { if(document.querySelector('dialog.dm-papi-profile[open]'))return; if (e.key === "Escape") kapat(); if(e.key==='Tab' && secenek.zorunlu && window.dmContactFrozen){const list=[...perde.querySelectorAll('button:not([hidden]):not([disabled]),input:not([readonly]),select')];const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}} };
    window.dmViewHistory?.track(perde,{parent:returnView,close:kapat});document.addEventListener("keydown", esc);
    perde.addEventListener("click", e => { if (e.target === perde) kapat(); });
    perde.querySelector(".kb-x").onclick = kapat;
    if(secenek.zorunlu)perde.querySelector('.kb-x').hidden=true;

    const d = await istek({ islem: "kisiselBilgilerim" });
    if(!perde.isConnected||(localStorage.getItem('ing_token')||'')!==ownerToken)return;
    const kutu = perde.querySelector(".kb-kutu");
    if (!d.ok) { kutu.querySelector(".kb-yukleniyor").textContent = d.mesaj || "Bilgiler alınamadı."; const tekrar=document.createElement('button');tekrar.className='kb-kaydet';tekrar.textContent='Tekrar dene';tekrar.onclick=()=>window.kisiselBilgilerAc(secenek);kutu.appendChild(tekrar);return; }

    kutu.innerHTML = `
      ${headerMarkup}
      ${combined?`<div class="kb-profile-hero"><div class="kb-current-avatar" id="kbAvatarPreview"></div><div><strong id="kbHeroName"></strong><small id="kbHeroUser"></small></div></div><div class="kb-grup"><h4>Avatarını seç</h4><p class="kb-ipucu">Başlangıç Papileri</p><div class="kb-avatar-grid" id="kbAvatarGrid"></div><button type="button" class="kb-avatar-more" id="kbMoreAvatars">Diğer koleksiyonlar ve karakterim →</button></div>`:''}
      <div class="kb-grup"><h4>Kişisel bilgiler</h4>
        <div class="kb-alan"><label for="kbKul">Kullanıcı adı</label><input id="kbKul" readonly aria-describedby="kbKulHelp"><p class="kb-ipucu" id="kbKulHelp">Giriş için kullanılır.</p></div>
        <div class="kb-alan"><label for="kbAd">Ad soyad <span style="font-weight:600;color:#8a7cb8">(isteğe bağlı)</span></label><input id="kbAd" maxlength="60" autocomplete="name"></div>
      </div>
      <div class="kb-grup"><h4>Öğrenme tercihlerim</h4>
        <div class="kb-alan"><label for="kbPurpose">Öğrenme amacım</label><select id="kbPurpose"><option value="school">Okul derslerim için</option><option value="independent">Kendim için</option></select></div>
        <div class="kb-alan"><label for="kbAge">Yaş aralığım</label><select id="kbAge" aria-describedby="kbAgeHelp"><option value="">Seç</option><option value="under13">13 yaş altı</option><option value="teen">13–17 yaş</option><option value="adult">18 yaş ve üzeri</option></select><p class="kb-ipucu" id="kbAgeHelp">Profilimde paylaşılmaz.</p></div>
        <div class="kb-alan"><label for="kbGoal">Öğrenme hedefim</label><select id="kbGoal"><option value="daily">Günlük yaşam</option><option value="travel">Seyahat</option><option value="school">Derslerime destek</option><option value="exam">Sınava hazırlık</option></select></div>
      </div>
      ${combined?'<div class="kb-route-note"><b>Parkur başlangıcı</b>Öğrenme amacı ve sınıf bilgisi başlangıç konumunu etkileyebilir. Tamamlanan duraklar korunur. Avatar, ad, yaş, hedef ve iletişim bilgileri ilerlemeni değiştirmez.</div>':''}
      <div class="kb-grup kb-teacher-link"><h4 id="kbTeacherHeading">🎒 Sınıfıma katıl</h4><p id="kbCurrentTeacher" style="font-weight:800;margin:0 0 8px"></p><p id="kbTeacherStatus" class="kb-ipucu" role="status"></p><p class="kb-ipucu">Öğretmeninin öğrenci davet kodunu gir veya davet bağlantısını yapıştır. Değişiklik için yeni öğretmeninin öğrencilere verdiği davet kodunu kullan.</p><div class="kb-alan"><label for="kbTeacherCode">Öğretmen davet kodu</label><input id="kbTeacherCode" maxlength="200" autocapitalize="characters" autocomplete="off" placeholder="Kod veya davet bağlantısı"></div><button type="button" id="kbTeacherConnect" class="kb-kaydet" style="margin-top:10px;background:#087f73">Öğretmenime bağlan</button><button type="button" id="kbTeacherCancel" class="kb-kaydet" hidden>İsteği geri çek</button><p id="kbTeacherFeedback" class="kb-mesaj" style="margin-top:8px" role="status" aria-live="polite"></p></div>
      <div class="kb-grup" id="kbEducation"><h4>Eğitim bilgilerim</h4>
        <div class="kb-alan"><label for="kbStage">Eğitim kademem</label><select id="kbStage"><option value="">Seç</option><option value="primary">İlkokul</option><option value="middle">Ortaokul</option><option value="high">Lise</option><option value="university">Üniversite</option><option value="graduate">Mezun</option></select></div>
        <div class="kb-alan"><label for="kbOkul">Okul adı <span style="font-weight:600;color:#8a7cb8">(isteğe bağlı)</span></label><input id="kbOkul" maxlength="120"></div>
        <div class="kb-iki">
          <div class="kb-alan"><label for="kbSinif">Sınıf (ilkokul, ortaokul ve lisede zorunlu)</label><select id="kbSinif" required><option value="">Sınıfını seç</option>${Array.from({length:12},(_,i)=>i+1).map(n => `<option value="${n}">${n}. sınıf</option>`).join("")}</select></div>
          <div class="kb-alan"><label for="kbSube">Şube</label><input id="kbSube" maxlength="10" autocapitalize="characters"></div>
        </div>
        <div class="kb-ipucu" id="kbSinifIpucu"></div>
      </div>
      <div class="kb-grup"><h4 id="kbContactTitle">İletişim bilgilerim</h4>
        <div class="kb-alan"><label for="kbTel">Telefon (isteğe bağlı)</label><input id="kbTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="05XX XXX XX XX"></div>
        <div class="kb-alan"><label for="kbMail">E-posta adresi</label><input id="kbMail" type="email" inputmode="email" autocomplete="email"></div>
        <div class="kb-email-help" style="margin:8px 0 14px;padding:12px;border:2px solid #bce6d1;border-radius:14px;background:#ecfff5">
          <strong style="color:#135d4f;font-size:15px">✉ E-posta doğrulama yardımı</strong>
          <p style="margin:6px 0 10px;font-size:14px;color:#245568;line-height:1.5">Gmail, Outlook ve diğer e-posta uygulamalarında doğrulama mesajını bulmayı görsellerle öğren.</p>
          <button id="kbEmailGuideButton" type="button" style="width:100%;min-height:45px;border:0;border-radius:12px;background:#0d957f;color:white;font-size:15px;font-weight:800">📖 Görselli rehberi aç</button>
        </div>
        <div class="kb-ipucu">E-posta adresin hesap güvenliği için kullanılır. Mevcut iletişim bilgilerini değiştirirken şifren istenir.</div>
      </div>
      <div class="kb-grup kb-sifre" id="kbSifreGrup">
        <div class="kb-alan"><label for="kbSifre">Mevcut şifren</label><input id="kbSifre" type="password" autocomplete="current-password"></div>
        <div class="kb-ipucu" id="kbSifreIpucu">Telefon veya e-postayı değiştirmek için şifreni yaz.</div>
      </div>
      <div class="kb-mesaj" id="kbMesaj" role="status" aria-live="polite"></div>
      <button class="kb-kaydet" id="kbKaydet">Değişiklikleri kaydet</button>`;
    const saveButton = kutu.querySelector('#kbKaydet');
    const feedback = kutu.querySelector('#kbMesaj');
    const header = kutu.querySelector('.kb-bas');
    const footer = document.createElement('footer');
    footer.className = 'kb-altbar';
    const actions = document.createElement('div');
    actions.className = 'kb-actions';
    const body = document.createElement('div');
    body.className = 'kb-icerik';
    for (const element of [...kutu.children]) {
      if (element!==header && element!==saveButton && element!==feedback) body.appendChild(element);
    }
    body.insertBefore(body.querySelector('#kbEducation'),body.querySelector('.kb-teacher-link'));
    if(combined){
      const note=body.querySelector('.kb-route-note');body.insertBefore(note,body.querySelector('.kb-teacher-link'));
      const wrapDetails=(el,label)=>{const details=document.createElement('details');details.className='kb-grup';const summary=document.createElement('summary');summary.textContent=label;details.append(summary);el.classList.remove('kb-grup');el.querySelector('h4')?.setAttribute('hidden','');el.before(details);details.append(el);return details;};
      wrapDetails(body.querySelector('.kb-teacher-link'),'Öğretmen davet kodu');
      const contact=wrapDetails(body.querySelector('#kbContactTitle').closest('.kb-grup'),'İletişim bilgileri');
      if(!d.email)contact.open=true;
    }
    actions.append(saveButton);
    footer.append(feedback,actions);
    kutu.append(body,footer);
    try { document.activeElement?.blur?.(); } catch {}
    kutu.querySelector(".kb-x").onclick = kapat;
    if(secenek.zorunlu)kutu.querySelector('.kb-x').hidden=true;

    const $ = id => kutu.querySelector("#" + id);
    let mevcut = d, sifreZorunlu = false, teacherRequest = null, teacherBusy = false;
    const sameAccount = () => perde.isConnected && (localStorage.getItem('ing_token')||'') === ownerToken;
    let selectedAvatar=window.dmPapiProfile?.current?.()||'';
    const starterNames=['Klasik','Yağmurlu','Bahçıvan','Piknikçi','Kış','Kitap Kurdu'];
    function drawAvatar(){if(!combined)return;const currentId=selectedAvatar||window.dmPapiProfile?.current?.();const avatar=$('kbAvatarPreview');avatar.innerHTML=window.dmPapiProfile?.markup?.(currentId,90)||window.karakterSvg?.(mevcut.kullaniciAdi,90)||'<img src="route-assets/papi-profile.png" alt="Papi">';$('kbHeroName').textContent=$('kbAd').value.trim()||mevcut.kullaniciAdi||'Papi';$('kbHeroUser').textContent='@'+(mevcut.kullaniciAdi||'');$('kbAvatarGrid').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.avatar===selectedAvatar)));}
    if(combined){$('kbAvatarGrid').innerHTML=starterNames.map((name,i)=>'<button type="button" data-avatar="free-'+(i+1)+'" aria-pressed="false">'+(window.dmPapiProfile?.markup?.('free-'+(i+1),64,true)||'<img src="avatar-assets/papi/free-'+(i+1)+'.webp" alt="">')+'<span>'+name+'</span></button>').join('');$('kbAvatarGrid').onclick=e=>{const b=e.target.closest('[data-avatar]');if(b&&!$('kbKaydet').disabled){selectedAvatar=b.dataset.avatar;drawAvatar();}};$('kbAd').addEventListener('input',drawAvatar);$('kbMoreAvatars').onclick=()=>{if(!$('kbKaydet').disabled)window.dmPapiProfile?.open?.();};}
    const avatarChanged=()=>{if(sameAccount()){selectedAvatar=window.dmPapiProfile?.current?.()||'';drawAvatar();}};
    if(combined){document.addEventListener('dm:papi-avatar-changed',avatarChanged);removeAvatarListener=()=>document.removeEventListener('dm:papi-avatar-changed',avatarChanged);}
    async function saveAvatar(){if(!combined||!selectedAvatar||selectedAvatar===window.dmPapiProfile?.current?.())return;
      if(!/^free-[1-6]$/.test(selectedAvatar))return;
      const avatarId=selectedAvatar,owner=typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi;
      if(!owner||!sameAccount())throw Error('Hesabın değişti. Tekrar giriş yap.');
      await window.dmMemberSaveReady?.(owner);
      if(!sameAccount())return;
      const result=await istek({islem:'papiAvatar',ogrenci:owner,action:'select',avatar:avatarId});
      if(!sameAccount())return;
      if(!result.ok||result.yo?.karakter?.papi!==avatarId)throw Error(result.mesaj||'Avatar kaydedilemedi.');
      if(typeof yo!=='undefined'&&yo)yo.karakter=result.yo.karakter;
      selectedAvatar=avatarId;window.dmApplyRewardState?.(result.yo,owner);window.yoAvatarUygula?.();window.dmStoreFront?.refresh?.();drawAvatar();
    }

    function renderTeacherChange() {
      const linked = mevcut.ogretmenBagli;
      const pending = teacherRequest?.status === 'pending';
      const teacher = teacherRequest?.teacher || 'Yeni öğretmen';
      $("kbTeacherHeading").textContent = linked ? "🎒 Öğretmen değiştir" : "🎒 Sınıfıma katıl";
      $("kbTeacherConnect").textContent = linked ? "Bağlanma isteği gönder" : "Öğretmenime bağlan";
      $("kbTeacherConnect").disabled = teacherBusy || pending;
      $("kbTeacherCode").disabled = teacherBusy || pending;
      $("kbCurrentTeacher").textContent = linked ? "Mevcut öğretmenim: " + (mevcut.ogretmenAdi || "Bağlı öğretmen") : "Henüz bir öğretmene bağlı değilsin.";
      $("kbTeacherCancel").hidden = !pending;
      $("kbTeacherCancel").disabled = teacherBusy;
      $("kbTeacherStatus").textContent = !linked ? "Bağımsız öğreniyorsun. Öğretmen kodu isteğe bağlı."
        : pending ? teacher + " için onay bekleniyor. Bu sırada mevcut öğretmenine bağlısın."
        : teacherRequest?.status === 'approved' ? "Son isteğin onaylandı. Bağlandığın öğretmen " + teacher + "."
        : teacherRequest?.status === 'rejected' ? "Son isteğin reddedildi. Mevcut öğretmenine bağlısın."
        : "Yeni öğretmen onayladığında bağlantın değişir.";
    }
    async function refreshTeacherChange() {
      const result = await istek({islem:'teacherChangeStatus'});
      if (!sameAccount()) return;
      if (result.ok) teacherRequest = result.request;
      renderTeacherChange();
    }
    function doldur(x) {
      $("kbKul").value = x.kullaniciAdi || "";
      $("kbAd").value = x.adSoyad || "";
      $("kbOkul").value = x.okul || "";
      const pref=x.learnerProfile||{purpose:x.sinif?'school':'independent',educationStage:Number(x.sinif)<=4?'primary':Number(x.sinif)<=8?'middle':'high',ageBand:'',goal:'daily'};
      $("kbPurpose").value=pref.purpose;$("kbAge").value=pref.ageBand||'';$("kbGoal").value=pref.goal||'daily';$("kbStage").value=pref.educationStage||'';
      $("kbSinif").value=String(x.sinif||''); education(false);
      $("kbSube").value = String(x.sube || "").toLocaleUpperCase("tr-TR");renderTeacherChange();
      $("kbTel").value = telGoster(x.telefon);
      $("kbMail").value = x.email || "";
      $("kbSifre").value = "";
      $("kbSinifIpucu").textContent = x.ogretmenBagli ? "Sınıfını değiştirirsen öğretmenine bilgi verilir." : "";
      if (x.googleBagli) $("kbSifreIpucu").textContent = "Google ile kayıt olduysan şifren yoktur; öğretmeninden şifre belirlemesini iste.";
      sifreGoster();drawAvatar();
    }
    function education(reset=false){const school=$("kbPurpose").value==='school',stage=$("kbStage").value,bounds={primary:[1,4],middle:[5,8],high:[9,12],university:[0,0]}[stage]||[0,0];$("kbEducation").hidden=!school;for(const o of $("kbSinif").options)o.hidden=!!o.value&&(Number(o.value)<bounds[0]||Number(o.value)>bounds[1]);$("kbSinif").closest('.kb-iki').hidden=!stage||['university','graduate'].includes(stage);if(reset||$("kbSinif").selectedOptions[0]?.hidden)$("kbSinif").value='';$("kbContactTitle").textContent=$("kbAge").value==='adult'?'İletişim bilgilerim':'Veli iletişim bilgileri';}
    for(const id of ['kbPurpose','kbStage','kbAge'])$(id).addEventListener('change',()=>education(id==='kbStage'));
    
    const iletisimDegisti = () => (Boolean(telSade(mevcut.telefon)) && telSade($("kbTel").value) !== telSade(mevcut.telefon)) || (Boolean(String(mevcut.email||'').trim()) && $("kbMail").value.trim().toLowerCase() !== String(mevcut.email || "").trim().toLowerCase());
    function sifreGoster() {
      const gerekli = sifreZorunlu || iletisimDegisti(), grup = $("kbSifreGrup");
      grup.classList.toggle("acik", gerekli);
      grup.hidden = !gerekli;
      grup.style.display = gerekli ? "block" : "none";
    }
    function sifreIste() {
      sifreZorunlu = true; sifreGoster();
      $("kbSifre").scrollIntoView?.({block:"center",behavior:"smooth"});
      $("kbSifre").focus();
    }
    $("kbTel").addEventListener("input", sifreGoster);
    $("kbMail").addEventListener("input", sifreGoster);
    $("kbEmailGuideButton")?.addEventListener("click",()=>window.dmEmailGuide?.open("profile"));
    doldur(d);
    if (d.ogretmenBagli) void refreshTeacherChange();

    const mesaj = (t, tur) => { const m = $("kbMesaj"); m.textContent = t || ""; m.className = "kb-mesaj" + (tur ? " " + tur : ""); };
    const teacherMesaj = (t, tur) => { const m = $("kbTeacherFeedback"); m.textContent = t || ""; m.className = "kb-mesaj" + (tur ? " " + tur : ""); };
    $("kbTeacherCode").addEventListener("input",()=>teacherMesaj(""));
    async function changeTeacher(islem, data) {
      if (!sameAccount() || teacherBusy) return;
      teacherBusy = true;
      teacherMesaj("");
      renderTeacherChange();
      const result = await istek({islem, ...data});
      if (!sameAccount()) return;
      if (result.ok) {
        $("kbTeacherCode").value = "";
        await refreshTeacherChange();
      }
      if (!sameAccount()) return;
      teacherBusy = false;
      renderTeacherChange();
      teacherMesaj(result.ok ? (islem === 'teacherChangeCancel' ? 'İstek geri çekildi.' : 'Bağlanma isteği gönderildi.') : (result.mesaj || "İşlem tamamlanamadı."), result.ok || result.alreadyLinked ? 'tamam' : 'hata');
    }
    $("kbTeacherCancel").onclick = () => changeTeacher('teacherChangeCancel', {id:teacherRequest?.id});
    $("kbTeacherConnect").onclick = async () => {
      if (!sameAccount() || teacherBusy) return;
      const code=window.dmTeacherInvites?.parse($("kbTeacherCode").value)||$("kbTeacherCode").value.trim().toUpperCase();
      if(!/^[A-Z0-9]{1,10}$/.test(code)){
        $("kbTeacherStatus").textContent = "Öğretmen davet kodunu kontrol et.";
        return teacherMesaj("Öğretmen davet kodunu kontrol et.", "hata");
      }
      if(mevcut.ogretmenBagli) return changeTeacher("teacherChangeRequest", {code});
      teacherBusy = true;
      renderTeacherChange();
      $("kbTeacherConnect").textContent = "Bağlanıyor…";
      const result = await istek({ islem: "ogretmenKoduBagla", ogrenci: mevcut.kullaniciAdi || "", kod: code });
      if (!sameAccount()) return;
      teacherBusy = false;
      if (result.ok) {
        mevcut.ogretmenBagli = true;
        mevcut.ogretmenAdi = result.ogretmen || "";
        $("kbTeacherCode").value = "";
        renderTeacherChange();
        const okMsg = result.ogretmen ? `${result.ogretmen} adlı öğretmenin sınıfına bağlandın!` : "Öğretmenine bağlandın!";
        $("kbTeacherStatus").textContent = okMsg;
        teacherMesaj(okMsg, "tamam");
        document.dispatchEvent(new CustomEvent("dm:kisisel-bilgiler", { detail: { ...mevcut, gradeChanged: false } }));
        document.dispatchEvent(new Event("dm:state"));
      } else {
        renderTeacherChange();
        const errMsg = result.mesaj || "Öğretmene bağlanılamadı.";
        $("kbTeacherStatus").textContent = errMsg;
        teacherMesaj(errMsg, result.alreadyLinked ? "tamam" : "hata");
      }
    };
    $("kbKaydet").onclick = async () => {
      if((localStorage.getItem('ing_token')||'')!==ownerToken){forceClose();return;}
      const govde = {
        islem: "kisiselBilgiGuncelle",
        adSoyad: $("kbAd").value.trim(), okul: $("kbOkul").value.trim(),
        ...($("kbPurpose").value==='school'?{sinif:!$("kbStage").value||['university','graduate'].includes($("kbStage").value)||!$("kbSinif").value?null:Number($("kbSinif").value),sube:$("kbSube").value.trim().toLocaleUpperCase("tr-TR")}:{}),
        learnerProfile:{version:1,purpose:$("kbPurpose").value,ageBand:$("kbAge").value,educationStage:$("kbPurpose").value==='school'?$("kbStage").value:'',goal:$("kbGoal").value,startChoice:mevcut.learnerProfile?.startChoice||'new',knownLevel:mevcut.learnerProfile?.knownLevel||'A1'},
        telefon: $("kbTel").value.trim(), email: $("kbMail").value.trim()
      };
      if (!govde.learnerProfile.ageBand) return mesaj("Yaş aralığını seç.", "hata");
      if (govde.learnerProfile.purpose==='school' && ['primary','middle','high'].includes(govde.learnerProfile.educationStage) && !govde.sinif) return mesaj("Sınıfını seç.", "hata");
      if (!govde.email) {const details=$("kbMail").closest("details");if(details)details.open=true;return mesaj("E-posta adresi boş bırakılamaz.", "hata");}

      sifreGoster();
      if (sifreZorunlu || iletisimDegisti() || $("kbSifre").value) {
        govde.mevcutSifre = $("kbSifre").value;
        if (!govde.mevcutSifre) { sifreIste(); return mesaj("Telefon veya e-postayı değiştirmek için mevcut şifreni yaz.", "hata"); }
      }
      const b = $("kbKaydet"); b.disabled = true; b.textContent = "Kaydediliyor…"; mesaj("");
      const r = await istek(govde);
      if(!perde.isConnected||(localStorage.getItem('ing_token')||'')!==ownerToken)return;
      if (!r.ok){b.disabled=false;b.textContent="Değişiklikleri kaydet";}
      if (!r.ok) { if (r.sifreGerekli) { $("kbSifre").value = ""; sifreIste(); } return mesaj(r.mesaj || "Kaydedilemedi.", "hata"); }
      const oldPurpose=mevcut.learnerProfile?.purpose,oldStage=mevcut.learnerProfile?.educationStage;
      const oldGrade = Number(mevcut.sinif || 0);
      mevcut = r; sifreZorunlu = false; doldur(r);
      const schoolGrade = r.learnerProfile?.purpose === 'school' ? Number(r.sinif) : 0;
      const gradeChanged = oldGrade !== Number(r.sinif || 0);
      const schoolRoute = Number.isInteger(schoolGrade) && schoolGrade >= 1 && schoolGrade <= 10;
      window.dmLearnerProfile=r.learnerProfile;
      mesaj(r.mesaj || "Bilgilerin kaydedildi.", "tamam");
      document.dispatchEvent(new CustomEvent("dm:kisisel-bilgiler", { detail: { ...r, gradeChanged } }));
      if (!window.DMUnifiedRoute?.enabled() && (oldPurpose !== r.learnerProfile?.purpose || oldStage !== r.learnerProfile?.educationStage || gradeChanged)) {
        await window.dmLearningRoute?.set?.(schoolRoute ? 'school' : 'independent', {reopen:false});
      }
      if (!perde.isConnected || (localStorage.getItem('ing_token')||'') !== ownerToken) return;
      try{await saveAvatar();if(sameAccount())mesaj('Değişikliklerin kaydedildi.','tamam');}catch(e){if(sameAccount())mesaj('Kişisel bilgilerin kaydedildi; avatar kaydedilemedi. '+(e.message||''),'hata');}finally{if(sameAccount()){b.disabled=false;b.textContent='Değişiklikleri kaydet';}}
      if(secenek.zorunlu) { window.dmContactFrozen=false; kapat(); }
    };
    $("kbBaslik").focus({preventScroll:true});
  };
})();
