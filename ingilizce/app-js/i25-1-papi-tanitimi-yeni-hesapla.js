
(function () {
  const $ = id => document.getElementById(id);
  const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kucuk = x => String(x || '').trim().toLocaleLowerCase('tr');
  const yoVar = () => typeof yo !== 'undefined' && yo && typeof yoHazirMi === 'function' && yoHazirMi();
  const OGRT = () => { try { return sessionStorage.getItem('ing_ogr_token') || ''; } catch (e) { return ''; } };
  const toast = m => { if (typeof yoToast === 'function') yoToast(m); };
  const OYUN = [['ky', '🔬', 'Kelime Laboratuvarı', 'kelimeYarismasiAc'], ['jp', '🎈', 'Risk Balonları', 'jpOyunAc'], ['bosluk', '✏️', 'Eksik Harf', 'boslukOyunAc'], ['hafiza', '🃏', 'Hafıza Sandığı', 'hafizaOyunAc'],
    ['yagmur', '🌪️', 'Hız Fırtınası', 'yagmurOyunAc'], ['kelimebul', '🔐', 'Şifre Kırıcı', 'kelimebulOyunAc'], ['eslestirme', '🔗', 'Eş Bul', 'esOyunAc'],
    ['tren', '🚂', 'Kelime Treni', 'trenOyunAc'], ['dikte', '🎧', 'Kulak Dedektifi', 'dikteAc'], ['cumle', '🧱', 'Cümle Ustası', 'cumleAc']];
  const KAT_AD = { grammar: 'Dil Bilgisi', vocab: 'Kelime', comm: 'İletişim', pron: 'Telaffuz' };
  const kisaTarih = t => { try { return new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };

  /* ===================================================================
     1) PAPİ TANITIMI: yeni hesaplarda en fazla iki giriş
     =================================================================== */
  // Guided onboarding retired; member-experience owns the route chooser.

  /* ===================================================================
     2) ÖĞRETMEN: Ödev Ver
     =================================================================== */
  let konuIstek, renderNumber = 0;
  const secilenler = new Map();
  const icerikAnahtari = item => JSON.stringify([item.kind, item.level, item.category, item.topic, item.storyId]);
  function menuyeEkle() {
    let menu = document.querySelector('#ogretmenMenuModal .rubric-content');
    if (!menu || $('odMenuBtn')) return;
    let b = document.createElement('button'); b.className = 'ogretmen-menu-btn'; b.id = 'odMenuBtn'; b.type = 'button';
    b.innerHTML = '<span>📝 Ödev Ver (sınıf · şube)</span>'; b.onclick = () => odevEkraniAc();
    let ilk = menu.querySelector('.ogretmen-menu-btn'); if (ilk) ilk.insertAdjacentElement('beforebegin', b); else menu.appendChild(b);
  }
  menuyeEkle(); setInterval(menuyeEkle, 3000);
  function ogrenciler() { return (Array.isArray(globalDataCache) ? globalDataCache : []).filter(u => u && u.ogrenci && kucuk(u.ogrenci) !== 'teacher' && (!u.durum || /approved|onay|aktif/i.test(u.durum) || u.durum === 'approved')); }
  function subeleriDoldur() {
    let s = Number($('odSinif').value), subeler = [...new Set(ogrenciler().filter(u => Number(u.Sinif || u.sinif) === s).map(u => String(u.sube || u.Sube || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    $('odSube').innerHTML = '<option value="">Tüm şubeler</option>' + subeler.map(x => `<option value="${kac(x)}">${kac(x)} şubesi</option>`).join('');
    hedefSay();
  }
  function hedefSay() {
    let s = Number($('odSinif').value), sb = kucuk($('odSube').value);
    let n = ogrenciler().filter(u => Number(u.Sinif || u.sinif) === s && (!sb || kucuk(u.sube || u.Sube) === sb)).length;
    $('odHedefSayi').innerText = `👥 Bu ödev ${n} öğrenciye gidecek`;
  }
  async function dersKonulari() {
    konuIstek ||= fetch(`${apiURL}?islem=dersKonulariGetir`).then(async response => {
      const data = await response.json();
      if (!response.ok || !Array.isArray(data)) throw Error('Konular yüklenemedi.');
      return data;
    }).catch(error => {
      konuIstek = null;
      if (typeof dcTumKonularCache !== 'undefined' && dcTumKonularCache.length) return dcTumKonularCache;
      throw error;
    });
    return konuIstek;
  }
  function secimleriGoster() {
    $('odModal').dispatchEvent(new Event('dm:homework-selection'));
    $('odKonuSay').textContent = secilenler.size ? `${secilenler.size} içerik seçili` : '';
    $('odSecilenler').replaceChildren(...[...secilenler].map(([key, item]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'od-cip sec';
      button.textContent = item.label + ' ×';
      button.setAttribute('aria-label', item.label + ' seçimini kaldır');
      button.onclick = () => { secilenler.delete(key); konulariDoldur(); };
      return button;
    }));
  }
  async function konulariDoldur() {
    const render = ++renderNumber, alan = $('odKonular');
    const kind = $('odIcerik').value, level = $('odSeviye').value, category = $('odKategori').value;
    const search = kucuk($('odKonuAra').value);
    $('odKategoriAlan').hidden = kind !== 'ders';
    secimleriGoster();
    let items;
    if (kind === 'ders') {
      if (!konuIstek) alan.innerHTML = '<div class="od-etiket">Konular yükleniyor…</div>';
      try {
        const lessons = await dersKonulari();
        items = lessons.filter(k => String(k.seviye) === level && String(k.kategori) === category)
          .sort((a, b) => (Number(a.siraNo) || 0) - (Number(b.siraNo) || 0))
          .map(k => ({kind, level, category, topic:k.konuAdi, label:k.konuAdi}));
      } catch (error) {
        if (render === renderNumber) alan.innerHTML = '<div class="od-etiket">Konular yüklenemedi. <button type="button" class="od-cip">Tekrar dene</button></div>';
        if (render === renderNumber) alan.querySelector('button').onclick = konulariDoldur;
        return;
      }
    } else {
      items = (window.DMLearningDialogues || []).filter(s => s.level === level && (s.type === 'story') === (kind === 'hikaye'))
        .map(s => ({kind, level, storyId:s.id, label:s.title}));
    }
    if (render !== renderNumber) return;
    items = items.filter(item => kucuk(item.label).includes(search));
    alan.innerHTML = items.length ? items.map((item, index) => {
      const picked = secilenler.has(icerikAnahtari(item));
      return `<label class="od-cb${picked ? ' sec' : ''}"><input type="checkbox" data-content="${index}" ${picked ? 'checked' : ''}>${kac(item.label)}</label>`;
    }).join('') : '<div class="od-etiket">Bu seçimle eşleşen içerik bulunamadı.</div>';
    alan.querySelectorAll('[data-content]').forEach(box => box.onchange = () => {
      const item = items[Number(box.dataset.content)], key = icerikAnahtari(item);
      if (box.checked) secilenler.set(key, item); else secilenler.delete(key);
      box.parentElement.classList.toggle('sec', box.checked);
      secimleriGoster();
    });
  }
  async function odevEkraniAc({ownedClasses=false, content=null}={}) {
    if (!OGRT()) { if (typeof ogretmenPaneliAc === 'function') ogretmenPaneliAc(); return; }
    if (!ownedClasses && (!Array.isArray(globalDataCache) || globalDataCache.length <= 1)) { if (typeof listeYenile === 'function') await listeYenile(); }
    secilenler.clear();
    if (!ownedClasses) {
      $('odSinif').innerHTML = Array.from({length:12}, (_, i) => `<option value="${i + 1}">${i + 1}. sınıf</option>`).join('');
      const grades = ogrenciler().map(u => Number(u.Sinif || u.sinif)).filter(Boolean);
      if (grades.length) $('odSinif').value = String([...grades].sort((a, b) => grades.filter(x => x === b).length - grades.filter(x => x === a).length)[0]);
      $('odSinif').onchange = subeleriDoldur; $('odSube').onchange = hedefSay;
      subeleriDoldur();
    }
    if (!ownedClasses) delete $('odModal').dataset.teacherPage;
    $('odModal').dataset.ownedClasses = String(ownedClasses);
    $('odIcerik').value = content?.kind || 'ders';
    if (content?.level) $('odSeviye').value = content.level;
    if (content?.category) $('odKategori').value = content.category;
    if (content) secilenler.set(icerikAnahtari(content), content);
    $('odKonuAra').value = '';
    $('odSonuc').className = 'od-sonuc'; $('odNot').value = ''; $('odSon').value = '';
    void konulariDoldur(); gorunum('yeni');
    const menu = $('ogretmenMenuModal'), modal = $('odModal');
    const returnToMenu = !content && getComputedStyle(menu).display !== 'none';
    $('odKapat').onclick = () => { modal.style.display = 'none'; if (returnToMenu) menu.style.display = 'flex'; };
    menu.style.display = 'none'; modal.style.display = 'flex';
  }
  window.odevEkraniAc = odevEkraniAc;
  window.dmHomeworkSelection = {
    items: () => [...secilenler.values()],
    remove: items => { items.forEach(item => secilenler.delete(icerikAnahtari(item))); void konulariDoldur(); }
  };
  function gorunum(g) {
    $('odModal').querySelectorAll('.od-sekmeler button').forEach(b => b.classList.toggle('aktif', b.dataset.g === g));
    $('odYeni').style.display = g === 'yeni' ? '' : 'none'; $('odListe').style.display = g === 'liste' ? '' : 'none';
    $('odModal').dataset.view = g;
    if (g === 'liste') verilenleriGoster();
  }
  $('odModal').querySelectorAll('.od-sekmeler button').forEach(b => b.onclick = () => gorunum(b.dataset.g));
  $('odSinif').onchange = subeleriDoldur; $('odSube').onchange = hedefSay;
  $('odKonuAra').oninput = konulariDoldur;
  for (const id of ['odIcerik', 'odSeviye', 'odKategori']) $(id).onchange = konulariDoldur;
  $('odVer').onclick = async () => {
    const items = window.dmHomeworkSelection.items();
    const odevler = items.map(({kind, level, category, topic, storyId}) => ({tur:kind,seviye:level,kategori:category,konu:topic,storyId}));
    let sonuc = $('odSonuc');
    if (!odevler.length) { sonuc.className = 'od-sonuc kotu'; sonuc.textContent = 'En az bir konu anlatımı, hikâye veya diyalog seç.'; return; }
    let sinif = $('odSinif').value, sube = $('odSube').value;
    if (!confirm(`${sinif}. sınıf ${sube ? sube + ' şubesi' : '(tüm şubeler)'} için ${odevler.length} ödev verilsin mi?`)) return;
    let b = $('odVer'); b.disabled = true; b.textContent = 'Gönderiliyor…';
    let d = null; try { let r = await fetch(apiURL, { method: 'POST', body: JSON.stringify({ islem: 'odevVer', sinif, sube, odevler, sonTarih: $('odSon').value, not: $('odNot').value }) }); d = await r.json(); } catch (e) {}
    b.disabled = false; b.textContent = '📝 Ödevi ver';
    if (d && d.ok) { sonuc.className = 'od-sonuc iyi'; sonuc.textContent = `✅ ${d.eklenen} ödev ${d.ogrenciSayisi} öğrenciye verildi. Öğrenciler Sana Özel → Ödevlerim'de görecek.`; window.dmHomeworkSelection.remove(items); document.dispatchEvent(new Event('dm:teacher-classroom-changed')); }
    else { sonuc.className = 'od-sonuc kotu'; sonuc.textContent = (d && (d.mesaj || d.message)) || 'Ödev verilemedi. Öğretmen oturumunu ve internetini kontrol et.'; }
  };
  let homeworkListGeneration=0;
  async function verilenleriGoster() {
    const generation=++homeworkListGeneration, alan=$('odListe'), teacherToken=OGRT();
    const current=()=>generation===homeworkListGeneration&&teacherToken===OGRT();
    alan.innerHTML='<div class="od-etiket">Yükleniyor…</div>';
    let d;
    try {
      const r=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'odevListesiOgretmen',t:teacherToken})});
      d=await r.json();
      if(!r.ok||!d.ok||!Array.isArray(d.liste))throw Error(d.mesaj||'Ödevler yüklenemedi.');
    } catch(e) {
      if(!current())return;
      alan.textContent=e.message||'Ödevler yüklenemedi.';
      const retry=document.createElement('button');retry.type='button';retry.textContent='Tekrar dene';retry.onclick=verilenleriGoster;alan.append(retry);return;
    }
    if(!current())return;
    const l=d.liste;
    if(!l.length){alan.innerHTML='<div class="od-etiket" style="padding:10px">Henüz verilmiş aktif ödev yok.</div>';return;}
    const type=o=>o.tur==='listenPick'?'Dinle ve Seç':o.tur==='worksheet'?'Çalışma Kâğıdı (PDF)':o.lessonBook?'Ders Anlatım Föyü (PDF)':({ders:'Konu Anlatımı',hikaye:'Hikâye',diyalog:'Diyalog'}[o.tur]||'Ödev');
    alan.innerHTML=l.map(o=>{
      const y=o.yapanlar.length,h=o.hedef||0,p=h?Math.round(y/h*100):0;
      const scores=new Map((o.sonuclar||[]).map(r=>[r.ogrenci,r.puan]));
      const done=o.yapanlar.map(name=>kac(name)+(scores.get(name)!=null?' · '+Number(scores.get(name))+'/100':'')).join('<br>')||'—';
      return `<details class="od-verilen-kart od-assignment-collapse"><summary class="od-assignment-summary"><span class="od-assignment-name"><small class="od-type-label">${kac(type(o))}</small><b>${kac(o.baslik)}</b><small class="od-assignment-class">${kac(o.sinif)}. sınıf ${o.sube?kac(o.sube)+' şubesi':'· tüm şubeler'}</small></span><span class="od-assignment-count">${y}/${h} tamamlandı</span><span class="od-assignment-chevron" aria-hidden="true"></span></summary>
        <div class="od-assignment-body"><div class="od-assignment-date">Atanma: ${kisaTarih(o.atandi)}${o.sonTarih?' · Son teslim: '+kisaTarih(o.sonTarih):''}</div>
        <div class="ilerleme"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div><span>✅ ${y}/${h} öğrenci yaptı</span>
        <div class="od-assignment-students"><strong>✅ Tamamlayanlar</strong><div>${done}</div><strong>⏳ Bekleyenler</strong><div>${o.yapmayanlar.map(kac).join(', ')||'—'}</div></div>
        <button type="button" data-sil="${kac(o.id)}" aria-label="Ödevi kaldır">🗑️ Kaldır</button></div></details>`;
    }).join('');
    alan.querySelectorAll('[data-sil]').forEach(b=>b.onclick=async()=>{
      if(!confirm('Bu ödev kaldırılsın mı? Öğrencilerin listesinden de silinir.'))return;
      try{
        const response=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'odevSil',t:teacherToken,id:b.dataset.sil})});
        const result=await response.json();if(!response.ok||!result.ok)throw Error(result.mesaj||'Ödev kaldırılamadı.');
        document.dispatchEvent(new Event('dm:teacher-classroom-changed'));
      }catch(e){toast(e.message||'Ödev kaldırılamadı.');}
      if(current())verilenleriGoster();
    });
  }

  /* ===================================================================
     3) ÖĞRENCİ: Ödevlerim + otomatik tamamlama
     =================================================================== */
  let odevler = [], odevZaman = 0, odevKisi = '', odevIstek = null, odevHatasi = '';
  const ogrenciAdi = () => (typeof aktifOgrenciAdi !== 'undefined' && aktifOgrenciAdi) || '';
  async function odevIstegi(kisi, token, assignmentId) {
    const args = new URLSearchParams({islem:'odevlerim', ogrenci:kisi, t:token});
    if (assignmentId) args.set('assignmentId', assignmentId);
    const response = await fetch(apiURL + '?' + args, {cache:'no-store'});
    const result = await response.json();
    if (!response.ok || !result.ok || !Array.isArray(result.liste)) throw Error(result.mesaj || 'Ödevler yüklenemedi.');
    return result.liste;
  }
  /* [Kota 29 Eki 2026] Oyun sonu ödev otomatik tamamlama kontrolü 10 dk'lık listeyi kullanır (her oyunda yeni istek yok). */
  async function odevleriYukle(zorla, sure = 30000) {
    const kisi = ogrenciAdi(), token = localStorage.getItem('ing_token');
    const hesap = kisi + '|' + token;
    const guncel = () => hesap === odevKisi && kisi === ogrenciAdi() && token === localStorage.getItem('ing_token');
    if (hesap !== odevKisi) { odevKisi = hesap; odevler = []; odevZaman = 0; odevIstek = null; odevHatasi = ''; $('odoKart')?.remove(); }
    if (!kisi || !token || kucuk(kisi) === 'teacher') return [];
    if (!zorla && Date.now() - odevZaman < sure) return odevler;
    if (odevIstek) return odevIstek;
    const istek = (async () => {
      try {
        const liste = await odevIstegi(kisi, token);
        if (guncel()) { odevler = liste; odevHatasi = ''; }
      } catch (error) {
        if (guncel()) odevHatasi = error.message || 'Ödevler yüklenemedi.';
      }
      if (guncel()) odevZaman = Date.now();
      return guncel() ? odevler : [];
    })();
    odevIstek = istek;
    try { return await istek; } finally { if (odevIstek === istek) odevIstek = null; }
  }
  function kalanGun(o) {
    let gecen = Math.floor((Date.now() - Date.parse(o.atandi)) / 86400000), kalan = 5 - (gecen % 5);
    return kalan <= 1 ? '⚠️ yarın −1 puan' : `−1 puana ${kalan} gün`;
  }
  function odevBitis(o) {
    if (!o.sonTarih) return null;
    // Tarih alanı Türkiye'de belirtilen günün sonuna kadar geçerlidir.
    const tarih = String(o.sonTarih);
    const bitis = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(tarih) ? tarih + 'T23:59:59+03:00' : tarih);
    return Number.isFinite(bitis) ? bitis : null;
  }
  function odevSayaclariniGuncelle() {
    document.querySelectorAll('#odoKart [data-od-bitis]').forEach(e => {
      const kalan = Math.max(0, Math.ceil((Number(e.dataset.odBitis) - Date.now()) / 1000));
      const gun = Math.floor(kalan / 86400), saat = Math.floor(kalan % 86400 / 3600), dakika = Math.floor(kalan % 3600 / 60), saniye = kalan % 60;
      e.textContent = kalan ? `${gun ? gun + ' gün · ' : ''}${String(saat).padStart(2,'0')}:${String(dakika).padStart(2,'0')}:${String(saniye).padStart(2,'0')} kaldı` : 'Teslim süresi doldu';
      e.classList.toggle('gecikti', kalan === 0);
    });
  }
  async function kartCiz() {
    const kisi = ogrenciAdi(), token = localStorage.getItem('ing_token');
    const p = document.querySelector('#tab-sanaozel .dc-focus-card') || $('soPanel'); if (!p) return;
    let k = $('odoKart');
    if (!k) { k = document.createElement('div'); k.id = 'odoKart'; k.className = 'odo-kart'; k.hidden = true; p.prepend(k); }
    else if (k.parentElement !== p) p.prepend(k);
    let l = await odevleriYukle();
    if (kisi !== ogrenciAdi() || token !== localStorage.getItem('ing_token')) return;
    // Hesap değişimi önbelleği temizlerken eski kart da kaldırılmış olabilir.
    if (!k.isConnected) { k = $('odoKart'); if (!k) { k = document.createElement('div'); k.id = 'odoKart'; k.className = 'odo-kart'; p.prepend(k); } }
    k.hidden = false;
    if (!l.length || odevHatasi) {
      k.innerHTML = '<p role="status">' + kac(odevHatasi || 'Henüz atanmış ödevin yok.') + '</p>';
      if (odevHatasi) {
        const retry = document.createElement('button');
        retry.type = 'button'; retry.textContent = 'Tekrar dene';
        retry.onclick = () => window.dmOdevYenile();
        k.append(retry);
      }
      if (!l.length) return;
    } else {
      k.replaceChildren();
    }
    let bekleyen = l.filter(o => !o.yapildi).length;
    k.insertAdjacentHTML('beforeend', `<h3>Öğretmenimin Ödevleri <small>${bekleyen ? bekleyen + ' bekliyor' : 'Hepsi tamamlandı'}</small></h3>` + [...l].sort((a,b) => Number(!!a.yapildi) - Number(!!b.yapildi)).map(o => {
      const bitis = odevBitis(o);
      const durum = o.yapildi ? ('✓ Tamamlandı'+(['worksheet','listenPick'].includes(o.tur)&&o.puan!=null?' · '+Number(o.puan)+'/100':'')) : bitis !== null ? `<span class="odo-sayac" data-od-bitis="${bitis}" role="timer" aria-label="Ödev teslimine kalan süre"></span>` : 'Son tarih belirtilmedi';
      return `<div class="odo-satir${o.yapildi ? ' bitti' : ''}"><span class="m"><b>${kac(o.baslik)}</b><small>${o.tur==='worksheet'?Number(o.veri?.questions?.length||0)+' soru · ':''}${durum}</small>${o.not ? '<small class="odo-not">' + kac(o.not) + '</small>' : ''}</span><button type="button" data-od="${kac(o.id)}">${o.yapildi ? 'Tekrar' : o.tur==='worksheet'?'Çöz':'Başla'}</button></div>`;
    }).join(''));
    odevSayaclariniGuncelle();
    k.querySelectorAll('[data-od]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      try { await odevBaslat(l.find(o => String(o.id) === b.dataset.od)); } finally { if (b.isConnected) b.disabled = false; }
    });
  }
  window.dmOdevKartCiz = kartCiz;
  window.dmOdevYenile = async () => { await odevleriYukle(true); return kartCiz(); };
  window.dmOdevAc = async function (targetId) {
    const kisi = ogrenciAdi(), token = localStorage.getItem('ing_token');
    if (!kisi || !token || kucuk(kisi) === 'teacher' || window.dmTeacherPortalMode) return false;
    window.sanaOzelTamEkranAc?.();
    const liste = await odevleriYukle(true);
    if (kisi !== ogrenciAdi() || token !== localStorage.getItem('ing_token')) return false;
    await kartCiz();
    if (!targetId) return !odevHatasi;
    const ayniOdev = o => String(o.id) === String(targetId);
    let found = liste.find(ayniOdev);
    if (!found && !odevHatasi) {
      try { found = (await odevIstegi(kisi, token, targetId)).find(ayniOdev); }
      catch (error) { toast(error.message); return false; }
    }
    if (kisi !== ogrenciAdi() || token !== localStorage.getItem('ing_token')) return false;
    if (!found) {
      toast(odevHatasi || 'Bu ödev artık hesabında görünmüyor.');
      return false;
    }
    await odevBaslat(found);
    return true;
  };
  // Veli paneli ve cihaz bildirimi aynı ödev açılışını kullanır.
  let pendingHwLaunch = false;
  async function gelenOdeviAc() {
    if (pendingHwLaunch || !ogrenciAdi() || !localStorage.getItem('ing_token') || window.dmTeacherPortalMode) return;
    const urlId = new URLSearchParams(location.search).get('odev');
    const storedId = sessionStorage.getItem('dm_open_homework_id_v1');
    const targetId = urlId || storedId;
    if (!/^\d+$/.test(targetId || '')) return;
    pendingHwLaunch = true;
    try {
      if (storedId === targetId) sessionStorage.removeItem('dm_open_homework_id_v1');
      if (urlId) {
        const u = new URL(location.href);
        u.searchParams.delete('odev');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
      await window.dmOdevAc(targetId);
    } finally {
      pendingHwLaunch = false;
    }
  }
  document.addEventListener('dm:homework-push', gelenOdeviAc);
  document.addEventListener('dm:login', () => setTimeout(gelenOdeviAc, 700));
  document.addEventListener('dm:boot-ready', () => setTimeout(gelenOdeviAc, 700));
  setTimeout(gelenOdeviAc, 1800);
  let sonGor = false;
  setInterval(() => {
    const eski = $('tab-sanaozel'), gor = !!(eski && eski.classList.contains('active') && eski.getClientRects().length && getComputedStyle(eski).display !== 'none');
    if (gor) {
      if (!sonGor) void window.dmOdevYenile(); else if (!$('odoKart') || Date.now() - odevZaman >= 30000) void kartCiz();
      odevSayaclariniGuncelle();
    }
    sonGor = gor;
  }, 1000);
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  /* [v4.8] Ödevden açılan oyun enerji harcamaz. Muafiyet, ödevin açtığı oyun penceresi açık kaldığı sürece geçerli. */
  const pencereAcik = x => !!x && x.isConnected && x.getClientRects().length > 0 && getComputedStyle(x).display !== 'none';
  function odevMuafBaslat() {
    const m = { bitis: Date.now() + 3600000, el: null, uyarildi: false };
    window.__odevEnerjiMuaf = m;
    setTimeout(() => {
      m.el = [...document.querySelectorAll('.game-modal-overlay, #yoModal.acik')].filter(pencereAcik).pop() || null;
      if (!m.el) m.bitis = Date.now() + 180000;   /* pencere bulunamazsa 3 dakika */
    }, 500);
  }
  window.dmOdevEnerjiMuaf = function () {
    const m = window.__odevEnerjiMuaf;
    if (!m || Date.now() > m.bitis) return false;
    if (m.el && !pencereAcik(m.el)) { window.__odevEnerjiMuaf = null; return false; }
    if (!m.uyarildi) { m.uyarildi = true; toast('📝 Ödev oyunu: enerji harcanmaz'); }
    return true;
  };
  function worksheetOpen(o){
    if(document.getElementById('dmWorksheetStudent'))return;
    const qs=o.veri?.questions,account=ogrenciAdi(),token=localStorage.getItem('ing_token');
    if(!Array.isArray(qs)||!qs.length){toast('Çalışma kâğıdı yüklenemedi.');return;}
    const dialog=document.createElement('dialog');dialog.id='dmWorksheetStudent';dialog.setAttribute('aria-label','Çalışma kâğıdı');
    const style=document.createElement('style');style.textContent='#dmWorksheetStudent{position:fixed;inset:0;margin:0;box-sizing:border-box;width:100%;height:100dvh;max-width:none;max-height:none;background:#fff;color:#182b36;border:0;padding:max(14px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));font:600 16px/1.5 system-ui;overflow:auto}#dmWorksheetStudent>section{max-width:620px;margin:auto;display:grid;gap:14px}#dmWorksheetStudent h2,#dmWorksheetStudent p{margin:0;color:inherit}#dmWorksheetStudent button{width:100%;min-height:48px;border:1px solid #d9e1e4;border-radius:12px;padding:12px;background:#fff;color:#182b36;text-align:left;font:700 16px system-ui;white-space:normal;overflow-wrap:anywhere}#dmWorksheetStudent button[aria-pressed=true],#dmWorksheetStudent .ws-main{background:#c4313b;border-color:#c4313b;color:white;text-align:center}#dmWorksheetStudent button:disabled{opacity:.55}#dmWorksheetStudent img{max-width:100%;max-height:210px;object-fit:contain;margin:auto}#dmWorksheetStudent article{border:1px solid #dde4e6;padding:12px;border-radius:12px;overflow-wrap:anywhere}#dmWorksheetStudent header,#dmWorksheetStudent footer{display:flex;gap:10px;align-items:center}#dmWorksheetStudent header button{width:auto}#dmWorksheetStudent progress{width:100%;accent-color:#c4313b}';
    style.textContent+=`
     html:has(#dmWorksheetStudent[open]),body:has(#dmWorksheetStudent[open]){overflow:hidden}
     #dmWorksheetStudent{height:100vh;height:100dvh;overscroll-behavior:contain;overflow-wrap:anywhere}
     #dmWorksheetStudent>section{min-height:100%;grid-template-columns:minmax(0,1fr);align-content:start;gap:12px}
     #dmWorksheetStudent h2{font:800 20px/1.35 system-ui}
     #dmWorksheetStudent header h2{font-size:16px;flex:1}
     #dmWorksheetStudent .ws-jump{display:flex;gap:6px;overflow:auto;padding:2px}
     #dmWorksheetStudent .ws-jump button{flex:0 0 39px;min-height:39px;padding:5px;text-align:center;border-radius:50%}
     #dmWorksheetStudent .ws-jump button.done{background:#def6ef;color:#126450}
     #dmWorksheetStudent .ws-jump button[aria-current=true]{border:2px solid #c4313b}
     #dmWorksheetStudent footer{position:sticky;bottom:0;background:white;padding:8px 0}
     #dmWorksheetStudent img{max-height:min(25dvh,210px)}
     #dmWorksheetStudent article[data-ok=true]{border-left:5px solid #198168}
     #dmWorksheetStudent article[data-ok=false]{border-left:5px solid #c4313b}
     #dmWorksheetStudent, #dmWorksheetStudent *{box-sizing:border-box}
     #dmWorksheetStudent>section{width:100%;min-width:0}
     #dmWorksheetStudent .ws-question{display:grid;gap:12px;padding:18px;background:#f6f8fb;border:1px solid #dfe5eb;border-radius:18px;min-width:0}
     #dmWorksheetStudent .ws-question h2{white-space:pre-wrap;font-size:clamp(20px,5vw,26px);line-height:1.35;overflow-wrap:anywhere}
     #dmWorksheetStudent .ws-hint{font-size:14px;color:#556775;font-weight:500}
     #dmWorksheetStudent .ws-choices{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
     #dmWorksheetStudent .ws-choice{display:grid;grid-template-columns:30px minmax(0,1fr);align-items:center;gap:10px;min-height:54px;line-height:1.4}
     #dmWorksheetStudent .ws-letter{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#e8edf2;color:#24394b;font-size:14px}
     #dmWorksheetStudent .ws-choice[aria-pressed=true] .ws-letter{background:#fff;color:#b52b38}
     #dmWorksheetStudent footer>*{flex:1;min-width:0;text-align:center}
     #dmWorksheetStudent .ws-jump{min-width:0;scrollbar-width:thin}
     #dmWorksheetStudent .ws-question img{display:block;width:auto;max-width:100%;height:auto}

    `;
    const root=document.createElement('section');dialog.append(style,root);document.body.append(dialog);
    const answers=Array(qs.length).fill(null);let cursor=0,busy=false,result=null;
    const draftKey=JSON.stringify(['dmWS',account,o.id,o.atandi]);
    try{
     const draft=JSON.parse(sessionStorage.getItem(draftKey));
     if(Array.isArray(draft?.answers)&&draft.answers.length===qs.length&&draft.answers.every((a,i)=>a===null||Number.isInteger(a)&&a>=0&&a<qs[i].choices.length)){
      answers.splice(0,qs.length,...draft.answers);
      if(Number.isInteger(draft.cursor)&&qs[draft.cursor])cursor=draft.cursor;
     }
    }catch{}
    const valid=()=>dialog.open&&account===ogrenciAdi()&&token===localStorage.getItem('ing_token');
    const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
    const button=(label,fn,cls)=>{const b=node('button',label,cls);b.type='button';b.onclick=()=>{if(valid()&&!busy)fn();};return b;};
    const leave=()=>{if(!result&&answers.some(a=>a!==null)&&!confirm('Cevapların henüz gönderilmedi. Çıkmak istiyor musun?'))return;dialog.close();};
    dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)leave();});
    const watch=setInterval(()=>{if(!valid()&&dialog.open)dialog.close();},500);
    dialog.addEventListener('close',()=>{clearInterval(watch);dialog.remove();if(account===ogrenciAdi()&&token===localStorage.getItem('ing_token'))void kartCiz();},{once:true});
    const status=node('p','');status.setAttribute('role','status');
    async function submit(){
      if(busy||answers.some(a=>a===null))return;
      busy=true;draw();status.textContent='Cevaplar değerlendiriliyor…';
      try{
       const response=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'odevTamamla',ogrenci:account,id:o.id,answers})});
       const data=await response.json();if(!response.ok||!data.ok)throw Error(data.mesaj||'Ödev kaydedilemedi.');
       if(!valid())return;
       result=data;try{sessionStorage.removeItem(draftKey);}catch{}dialog.scrollTop=0;o.yapildi=true;o.puan=data.recordedScore;
       status.textContent='';void window.dmOdevYenile();
      }catch(e){if(valid())status.textContent=e.message||'Bağlantı hatası. Tekrar dene.';}
      finally{busy=false;if(valid())draw();}
    }
    function draw(){
     root.replaceChildren();const header=node('header');const back=button('‹ Geri',leave);back.disabled=busy;header.append(back,node('h2',result?'Çalışma Kâğıdı Sonucun':o.baslik||'Çalışma Kâğıdı'));root.append(header);
     if(result){
      root.append(node('h2',result.score+' / 100'),node('p',result.correct+' doğru · '+result.wrong+' yanlış'),node('p','Öğretmen raporundaki ilk teslim puanı: '+result.recordedScore+' / 100'));
      for(const r of result.review||[]){const q=qs[r.number-1],card=node('article');card.dataset.ok=String(r.ok);card.append(node('p',r.number+'. '+q.prompt));if(q.image){const img=node('img');img.src=q.image;img.alt='Soru görseli';card.append(img);}card.append(node('p',(r.ok?'✓ Doğru':'✕ Yanlış')+' · Cevabın: '+q.choices[r.selected]),node('p','Doğru cevap: '+q.choices[r.correct]));root.append(card);}
      root.append(button('Ödevlerime Dön',()=>dialog.close(),'ws-main'));return;
     }
     const q=qs[cursor],progress=node('progress');progress.max=qs.length;progress.value=answers.filter(a=>a!==null).length;
     if(answers.some(a=>a!==null))try{sessionStorage.setItem(draftKey,JSON.stringify({answers,cursor}));}catch{}
     const jump=node('nav',undefined,'ws-jump');jump.setAttribute('aria-label','Sorular');
     const go=i=>{cursor=i;status.textContent='';draw();dialog.scrollTop=0;};
     answers.forEach((a,i)=>{
      const b=button(String(i+1),()=>go(i),a===null?'':'done');
      b.setAttribute('aria-current',String(i===cursor));b.setAttribute('aria-label',(i+1)+'. soru, '+(a===null?'boş':'yanıtlandı'));jump.append(b);
     });
     root.append(jump);jump.scrollLeft=Math.max(0,jump.children[cursor].offsetLeft-jump.clientWidth/2);
     root.append(node('p',(cursor+1)+' / '+qs.length+' soru · '+answers.filter(a=>a!==null).length+' cevaplandı'),progress);
     const card=node('article',undefined,'ws-question');card.append(node('h2',q.prompt));
     if(q.hint)card.append(node('p',q.hint,'ws-hint'));
     if(q.image){const img=node('img');img.src=q.image;img.alt='Soru görseli';card.append(img);}
     const choices=node('div',undefined,'ws-choices');
     for(const [i,choice] of q.choices.entries()){const b=button('',()=>{answers[cursor]=i;status.textContent="";draw();},'ws-choice');b.append(node('span',String.fromCharCode(65+i),'ws-letter'),node('span',choice));b.setAttribute('aria-pressed',String(answers[cursor]===i));b.disabled=busy;choices.append(b);}card.append(choices);root.append(card);
     const missing=answers.indexOf(null),last=cursor===qs.length-1;
     const foot=node('footer'),prev=button('Önceki',()=>go(cursor-1)),next=button(last?(missing<0?'Ödevi Teslim Et':'Boş soruya dön'):'Sonraki',()=>{if(!last)go(cursor+1);else if(missing>=0)go(missing);else void submit();},'ws-main');
     prev.disabled=busy||cursor===0;next.disabled=busy||(last&&missing===cursor);foot.append(prev,next);
     if(!last&&missing<0)root.append(button('Ödevi Teslim Et',()=>void submit(),'ws-main'));
     root.append(status,foot);
    }
    dialog.showModal();draw();
  }
  async function odevBaslat(o) {
    if (!o) return;
    if(o.tur==='listenPick'){
      const account=ogrenciAdi(),token=localStorage.getItem('ing_token');
      const valid=()=>!!account&&!!token&&account===ogrenciAdi()&&token===localStorage.getItem('ing_token')&&!window.dmTeacherPortalMode;
      try{
        const game=await import('../teacher-listen-pick.js?v=4');
        if(!valid())return;
        await game.open(valid,o.veri.grade,{data:o.veri,complete:async answers=>{
          if(!valid())throw Error('Öğrenci oturumu değişti.');
          const res=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'odevTamamla',ogrenci:account,id:o.id,answers})});
          const result=await res.json();
          if(!res.ok||!result.ok)throw Error(result.mesaj||'Ödev kaydedilemedi.');
          if(valid()){o.yapildi=true;o.puan=result.recordedScore;void window.dmOdevYenile();}
          return result;
        }});
      }catch(e){toast('Dinle ve Seç ödevi açılamadı. Tekrar dene.');}
      return;
    }
    if(o.tur==='worksheet')return worksheetOpen(o);
    if (o.tur === 'hikaye' || o.tur === 'diyalog') {
      const openStory = window.dmLearningCompanion?.openStory;
      if (!openStory) { toast('Bu içerik şu an açılamadı. Sayfayı yenileyip tekrar dene.'); return; }
      const account = ogrenciAdi(), token = localStorage.getItem('ing_token');
      return openStory(o.veri?.storyId, {
        onComplete: o.yapildi ? undefined : async () => {
          if (account !== ogrenciAdi() || token !== localStorage.getItem('ing_token')) return;
          if (!await tamamla(o, 0, 0)) throw Error('Ödev teslimi kaydedilemedi.');
        },
        onBack: () => window.sanaOzelTamEkranAc?.()
      });
    }
    window.__aktifOdev = o;
    /* Ödevden açılan konu ve oyun seviye kilidine takılmaz (öğretmen bilerek verdi) */
    window.__odevAcilisBitis = Date.now() + 8000;
    if (typeof sanaOzelTamEkranKapat === 'function') try { sanaOzelTamEkranKapat(); } catch (e) {}
    if (o.tur === 'ders') {
      let v = o.veri || {};
      if (typeof dersCalisTamEkranAc === 'function') dersCalisTamEkranAc();
      /* Ders Çalış öğrencide yalnızca ödevden açılır: geri/çıkış Ödevlerim'e döner (ders-odev-modu.js). */
      window.dmDersOdevModu?.start();
      try {
        if (typeof dcSeviyeSec === 'function') dcSeviyeSec(v.seviye, v.seviye);
        if (typeof dcKategoriSec === 'function') await dcKategoriSec(v.kategori, KAT_AD[v.kategori] || v.kategori);
        if (window.__aktifOdev === o && $('tab-derscalis')?.classList.contains('active')) dcKonuAc(v.konu, {homework:true});
      } catch (e) { toast('Ödev konusu yüklenemedi. Tekrar dene.'); }
      return;
    }
    let v = o.veri || {}, oy = (window.dmAssignmentGames?.(OYUN)||OYUN).find(x => x[0] === v.oyun);
    if (!oy || typeof window[oy[3]] !== 'function') { toast('Bu oyun şu an açılamadı.'); return; }
    odevMuafBaslat();
    window[oy[3]]();
    if (['dikte', 'cumle'].includes(v.oyun)) { toast(`📝 Ödev: ${oy[2]} · hedef ${'⭐'.repeat(v.hedefYildiz || 1)}`); return; }
    await bekle(450);
    /* ödevin sınıf ve ünitelerini oyunda seç */
    let kat = [...document.querySelectorAll('.game-modal-overlay')].filter(x => x.getClientRects().length && getComputedStyle(x).display !== 'none').pop();
    if (kat) {
      let sb = [...kat.querySelectorAll('.sinif-btn')].find(b => b.textContent.trim().startsWith(v.sinif + '.'));
      if (sb && !sb.disabled) { sb.click(); await bekle(250); }
      if (v.uniteler && v.uniteler.length) {
        kat.querySelectorAll('.unite-secim-box .unite-chip, .unite-secim-box button').forEach(c => {
          let n = parseInt(c.textContent), ist = v.uniteler.includes(n), secili = c.classList.contains('selected') || c.classList.contains('active');
          if (!isNaN(n) && ist !== secili) c.click();
        });
      }
    }
    toast(`📝 Ödev: ${v.sinif}. sınıf${v.uniteler && v.uniteler.length ? ' · ' + v.uniteler.join(', ') + '. ünite' : ''} · hedef ${'⭐'.repeat(v.hedefYildiz || 1)}`);
  }
  async function tamamla(o, puan, yildiz) {
    const account = ogrenciAdi();
    try {
      const response = await fetch(apiURL, { method: 'POST', body: JSON.stringify({ islem: 'odevTamamla', ogrenci: account, id: o.id, puan, yildiz }) });
      const data = await response.json();
      if (!response.ok || !data?.ok) return false;
      if (account !== ogrenciAdi()) return true;
      o.yapildi = true; o.yildiz = yildiz || 0;
      toast(`✅ Ödev tamamlandı: ${o.baslik}`);
      if (typeof odulGoster === 'function') setTimeout(() => {
        if (account === ogrenciAdi()) odulGoster({ ikon: '📝', baslik: 'Ödevini tamamladın!', alt: o.baslik });
      }, 2800);
      kartCiz();
      return true;
    } catch (e) { return false; }
  }
  window.dmGameAssignmentResult=async ({oyunKey,puan=0,yildiz=0,sinif,unite})=>{const list=await odevleriYukle(false,600000);for(const o of list){if(!o.yapildi&&o.tur==='oyun'&&o.veri?.oyun===oyunKey&&yildiz>=(o.veri.hedefYildiz||1)&&(!sinif||Number(o.veri.sinif)===Number(sinif))&&(!o.veri.uniteler?.length||o.veri.uniteler.includes(Number(unite))))await tamamla(o,puan,yildiz);}};
  /* Ders Çalış: konu geçilince */
  let orgDc = window.dcOdulVer;
  if (typeof orgDc === 'function') window.dcOdulVer = function () {
    let r = orgDc.apply(this, arguments);
    try {
      let sv = typeof dcAktifSeviye !== 'undefined' ? dcAktifSeviye : '', kt = typeof dcAktifKategori !== 'undefined' ? dcAktifKategori : '', kn = typeof dcAktifKonu !== 'undefined' ? dcAktifKonu : '';
      odevleriYukle(false, 600000).then(l => l.filter(o => !o.yapildi && o.tur === 'ders' && o.veri && o.veri.konu === kn && (!o.veri.seviye || o.veri.seviye === sv) && (!o.veri.kategori || o.veri.kategori === kt)).forEach(o => tamamla(o, 0, 0)));
    } catch (e) {}
    return r;
  };
  /* Mini oyunlar: hedef yıldıza ulaşılınca */
  let orgGso = window.genelSonucEkraniGoster;
  if (typeof orgGso === 'function') {
    window.genelSonucEkraniGoster = function (o) {
      let r = orgGso.apply(this, arguments);
      try {
        let key = o && o.oyunKey, s = key && window.OC ? OC.sonuc(key) : null;
        if (key && s && s.yildiz) odevleriYukle(false, 600000).then(l => l.filter(x => !x.yapildi && x.tur === 'oyun' && x.veri && x.veri.oyun === key && s.yildiz >= (x.veri.hedefYildiz || 1)).forEach(x => tamamla(x, s.puan, s.yildiz)));
      } catch (e) {}
      return r;
    };
    window.genelSonucEkraniGoster._oc = orgGso._oc;
  }
})();
