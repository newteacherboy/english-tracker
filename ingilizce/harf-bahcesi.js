(function () {
  'use strict';
  const KEY = 'harfbahcesi', COLS = 6, ROWS = 4;
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const en = k => String(k.ingilizce || k.en || '').trim().toLowerCase();
  const tr = k => String(k.turkce || k.tr || '').trim();
  const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  function pool(items) { const seen=new Set(); return items.filter(k=>{const w=en(k);if(!/^[a-z]{2,12}$/.test(w)||!tr(k)||seen.has(w))return false;seen.add(w);return true;}); }
  function adjacent(a,b) { return a!==b && Math.abs(a%COLS-b%COLS)<=1 && Math.abs(Math.floor(a/COLS)-Math.floor(b/COLS))<=1; }
  function board(words) {
    let route=Array.from({length:ROWS},(_,r)=>Array.from({length:COLS},(_,c)=>r*COLS+(r%2?COLS-1-c:c))).flat();
    for(let round=0;round<80;round++){
      if(Math.random()<.5)route.reverse();
      const neighbors=route.map((cell,i)=>i>1&&adjacent(route[0],cell)?i:-1).filter(i=>i>1);
      const at=neighbors[Math.floor(Math.random()*neighbors.length)];if(at!==undefined)route=[...route.slice(0,at).reverse(),...route.slice(at)];
    }
    const total=words.reduce((n,w)=>n+en(w).length,0);let offset=Math.floor(Math.random()*(COLS*ROWS-total+1));
    const letters=Array.from({length:COLS*ROWS},()=> 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random()*26)]),paths=[];
    for(const w of words){const path=route.slice(offset,offset+en(w).length);path.forEach((p,i)=>letters[p]=en(w)[i]);paths.push(path);offset+=en(w).length;}
    return {letters,paths};
  }
  window.dmHarfBahcesiCore = Object.freeze({pool,board,adjacent,en,tr});
  let overlay=null,body=null,state=null,timer=null,owner='',previous=null,starting=false;
  window.dmHarfBahcesiScope=()=>({classNo:state?.classNo||0,units:state?.units?.slice()||[]});
  const who=()=>typeof aktifOgrenciAdi!=='undefined'?aktifOgrenciAdi:'';
  const classroom=()=>typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci;
  const name=()=>classroom()?siniftaOynananOgrenci:who();
  function close() { clearInterval(timer);timer=null;overlay?.remove();overlay=null;body=null;state=null;previous?.focus?.(); }
  function message(text) { const p=overlay?.querySelector('.hb-status');if(p)p.textContent=text; }
  function chooseClass(n) {
    state.classNo=n;overlay.querySelectorAll('.sinif-btn').forEach(b=>b.classList.toggle('active',Number(b.dataset.class)===n));
    genericSinifGuncelle(n,'hbUnits',u=>state.units=u);
  }
  window.harfBahcesiAc=function() {
    if(!(window.dmTeacherPortalMode||typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher'||typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci))return window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
    if(window.dmSoloLevels?.needs(KEY))return window.dmSoloLevels.open(KEY,()=>window.harfBahcesiAc());
    if(window.dmFeatureEnabled?.('oyun_harfbahcesi')===false || genelOyunGirisEngelliMi())return;
    close();owner=who();previous=document.activeElement;
    overlay=document.createElement('div');overlay.className='hb-overlay game-modal-overlay';overlay.id='harfBahcesiOverlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','hbTitle');
    overlay.innerHTML=`<section class="hb-card"><header><div><small>PAPİ'NİN KELİME BAHÇESİ</small><h2 id="hbTitle">🌿 Harf Bahçesi</h2></div><button type="button" class="dm-local-game-pause" data-pause aria-label="Oyunu duraklat" hidden>Ⅱ</button><button type="button" data-close aria-label="Oyundan çık">‹</button></header><div class="hb-body"></div></section>`;
    document.body.append(overlay);body=overlay.querySelector('.hb-body');overlay.querySelector('[data-close]').onclick=close;
    overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const a=[...overlay.querySelectorAll('button:not(:disabled),input,select')].filter(x=>x.getClientRects().length);if(!a.length)return;const first=a[0],last=a.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
    state={classNo:1,units:[1],ended:false,runId:crypto.randomUUID()};
    const level=window.dmSoloLevels?.scope(KEY);if(level){state.classNo=level.classNo;state.units=level.units;body.innerHTML='<p class="hb-status"></p><button data-start>Başlat</button>';body.querySelector('[data-start]').onclick=start;return;}
    body.innerHTML=`<div class="hb-intro"><img src="papi-variants-v1/student.svg" alt="Papi"><p>Türkçe ipucundan İngilizce kelimeyi bul. Bitişik harflere sırayla dokun ya da parmağını kaydır!</p></div><p>En fazla 12 kelime · Süre + doğruluk puanı · 3 ⚡<br><small>İlk denemede +100; düzeltince +50. Hız bonusu eklenir; yanlış −40 puan ve turdan −3 XP.</small></p><h3>Sınıfını seç</h3><div id="hbClasses" class="hb-classes">${Array.from({length:8},(_,i)=>`<button type="button" class="sinif-btn" data-class="${i+1}">${i+1}. Sınıf</button>`).join('')}</div><h3>Ünitelerini seç</h3><div id="hbUnits" class="unite-secim-box hb-units"></div><p class="hb-status" role="status"></p><button class="hb-primary" type="button" data-start>Bahçeye gir 🌱</button>`;
    overlay.querySelectorAll('[data-class]').forEach(b=>b.onclick=()=>chooseClass(Number(b.dataset.class)));
    sinifGridKisitlamaUygula('hbClasses',n=>state.classNo=n,chooseClass);
    overlay.querySelector('[data-start]').onclick=start;overlay.querySelector('[data-close]').focus();
  };
  async function start() {
    if(!(window.dmTeacherPortalMode||typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher'||typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci))return window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
    if(starting||!state||state.ended||!overlay)return;
    if(window.dmFeatureEnabled?.('oyun_harfbahcesi')===false)return message('Bu oyun şu anda kapalı.');
    const available=pool(oyunHavuzGetir(state.classNo,state.units));
    if(!available.length)return message('Seçili ünitelerde bu oyuna uygun kelime yok. Başka bir ünite seç.');
    if(!name())return message('Önce öğrenci hesabına giriş yap veya Sınıf Oyun Modu’nda öğrenci seç.');
    const current=state,currentOverlay=overlay,student=name(),button=overlay.querySelector('[data-start]');
    starting=true;button.disabled=true;message('Bahçe hazırlanıyor…');
    try {
      if(!classroom()) {
        if(typeof window.genelEnerjiKalan==='number'&&window.genelEnerjiKalan<3)throw Error('Oynamak için 3 enerji gerekli.');
        const r=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'enerjiDegistir',ogrenci:student,fark:-3,sebep:'oyun',oyun:KEY,runId:current.runId})});
        const d=await r.json();if(!r.ok||d.ok===false||d.status==='error'||(Number(d.eklenen)!==-3&&!(window.dmTeacherPortalMode&&d.rankingOnly===true)))throw Error(d.mesaj||'Enerji doğrulanamadı. Tekrar dene.');
        if(typeof headerEnerjiGoster==='function')headerEnerjiGoster(d.enerjiKalan,d.enerjiMax);
        if(Number(d.eklenen)===-3&&typeof genelEnerjiDegisimGoster==='function')genelEnerjiDegisimGoster(-3);
      }
      if(state!==current||overlay!==currentOverlay||who()!==owner)return;
      Object.assign(state,{words:OC.kelimeSec(KEY,available,12),index:0,done:0,solved:new Set(),selected:[],misses:new Set(),started:Date.now(),student});
      OC.basla(KEY);state.runId=OC.aktif.runId;newBoard();
      const pauseButton=overlay.querySelector('[data-pause]');
      pauseButton.hidden=false;
      pauseButton.onclick=()=>window.dmLocalGamePause?.(overlay,body,elapsed=>{
        state.started+=elapsed;
        if(OC.aktif?.runId===state.runId)OC.aktif.bas+=elapsed;
      });
      timer=setInterval(()=>{if(who()!==owner||!overlay){close();return;}if(body.inert)return;const t=overlay.querySelector('[data-time]');if(t)t.textContent=OC.sure()+' sn';},1000);
    } catch(e) { if(state===current&&overlay===currentOverlay){message(e.message);button.disabled=false;window.DijiMeduPapiFeedback?.energyDenied(e);} }
    finally {starting=false;}
  }
  function newBoard() {state.pair=state.words.slice(state.index,state.index+1);state.grid=board(state.pair);state.selected=[];state.solved=new Set();overlay?.classList.add("hb-playing");paint();}
  function text() {return state.selected.map(i=>state.grid.letters[i]).join('');}
  function paint() {
    const s=state;
    body.innerHTML=`<div class="hb-meta"><b>${s.done}/${s.words.length} kelime</b><span>${OC.puan()} puan</span><span data-time>${OC.sure()} sn</span></div><progress max="${s.words.length}" value="${s.done}" aria-label="Bulunan kelimeler"></progress><div class="hb-hints">${s.pair.map((k,i)=>`<div class="${s.solved.has(i)?'hb-solved':''}"><span>${esc(tr(k))}</span><b lang="en">${s.solved.has(i)?esc(en(k).toUpperCase()):'•'.repeat(en(k).length)}</b></div>`).join('')}</div><div class="hb-grid" aria-label="Harf bahçesi">${s.grid.letters.map((h,i)=>`<button type="button" data-cell="${i}" lang="en" aria-label="${h.toUpperCase()}, ${Math.floor(i/COLS)+1}. satır ${i%COLS+1}. sütun">${h.toUpperCase()}</button>`).join('')}</div><div class="hb-selection" lang="en" aria-live="polite">Harfleri birleştir</div><div class="hb-actions"><button type="button" data-clear>Temizle</button><button type="button" data-skip>Pas geç</button></div><p class="hb-status" role="status">Yatay, dikey veya çapraz komşu harfleri birleştir. Bir harfi aynı kelimede iki kez kullanamazsın.</p><button type="button" class="hb-next" data-next hidden>${s.index+1>=s.words.length?'Sonucumu gör 🌟':'Sonraki bahçe →'}</button>`;
    body.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>select(Number(b.dataset.cell)));
    body.querySelector('[data-clear]').onclick=()=>{s.selected=[];selection();};
    body.querySelector('[data-skip]').onclick=()=>{if(s.locked)return;s.selected=[-1];check();};
    body.querySelector('[data-next]').onclick=()=>{if(s.solved.size!==s.pair.length)return;s.index+=1;if(s.index>=s.words.length)finish();else newBoard();};
    let pointer=null,moved=false,startIndex=-1;
    const grid=body.querySelector('.hb-grid');
    grid.onpointerdown=e=>{const b=e.target.closest('[data-cell]');if(!b||state.locked||e.button!==0)return;pointer=e.pointerId;moved=false;startIndex=Number(b.dataset.cell);state.selected=[];select(startIndex);grid.setPointerCapture(pointer);e.preventDefault();};
    grid.onpointermove=e=>{if(e.pointerId!==pointer)return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');if(b&&grid.contains(b)){const i=Number(b.dataset.cell);if(i!==startIndex)moved=true;select(i);}};
    grid.onpointerup=e=>{if(e.pointerId!==pointer)return;pointer=null;e.preventDefault();if(state.selected.length)check();};
    grid.onpointercancel=()=>{pointer=null;state.selected=[];selection();};
    grid.addEventListener('click',e=>{if(e.detail){e.stopImmediatePropagation();e.preventDefault();}},true);
    body.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>{select(Number(b.dataset.cell));if(state.selected.length===en(state.pair[0]).length)check();});
    selection();if(s.solved.size===s.pair.length){body.querySelector('[data-next]').hidden=false;body.querySelectorAll('[data-check],[data-skip]').forEach(b=>b.disabled=true);}
  }
  function select(i) {
    if(!state||state.ended||state.solved.size===state.pair.length)return;
    const a=state.selected;
    if(a.at(-2)===i){a.pop();selection();return;}
    if(a.includes(i)||a.length>=12)return;
    if(a.length&&!adjacent(a.at(-1),i))return;
    a.push(i);selection();
  }
  function selection() {
    body.querySelector('.hb-selection').textContent=text().toUpperCase()||'Harfleri birleştir';
    body.querySelectorAll('[data-cell]').forEach(b=>{const i=Number(b.dataset.cell);b.classList.toggle('hb-picked',state.selected.includes(i));b.classList.toggle('hb-found',[...state.solved].some(j=>state.grid.paths[j].includes(i)));b.setAttribute('aria-pressed',String(state.selected.includes(i)));});
  }
  function check() {
    const s=state;if(!s||s.ended||s.locked||!s.selected.length||s.solved.size===s.pair.length)return;s.locked=true;
    const word=text(),ok=en(s.pair[0])===word,selected=s.selected.slice();
    window.dmVerifiedGames?.record(s.pair[0],word,s.runId);
    if(ok){OC.dogru(1);s.solved.add(0);window.genelSesEfektiCal?.('dogru');}
    else{OC.yanlis();if(!classroom())window.dmWrongWords?.add(s.pair[0]);window.genelSesEfektiCal?.('yanlis');}
    body.querySelectorAll('[data-cell]').forEach(b=>{b.disabled=true;if(selected.includes(Number(b.dataset.cell)))b.classList.add(ok?'hb-found':'hb-error');});
    message(ok?'🌸 Doğru!':'Doğru kelime: '+en(s.pair[0]).toUpperCase());s.done++;
    setTimeout(()=>{if(state!==s||!overlay)return;s.index++;s.locked=false;if(s.index>=s.words.length)finish();else newBoard();},ok?650:1000);
  }
  async function finish() {
    if(overlay)overlay.querySelector('[data-pause]').hidden=true;
    if(!state||state.ended)return;state.ended=true;clearInterval(timer);timer=null;
    const s=state,result=OC.sonlandir(KEY),savedOverlay=overlay;
    body.innerHTML='<p class="hb-status" role="status">Sonucun kaydediliyor…</p>';
    let saved=classroom(),failure='';
    if(!classroom())try {const r=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'harfBahcesiLiderlikKaydet',isim:s.student,sinif:s.classNo+'. Sınıf',unite:s.units.join(', ')+'. Ünite',puan:result.puan,dogru:result.dogru,yanlis:result.yanlis,suresaniye:result.sure,puanSurum:3,puanTemel:result.temelPuan,runId:s.runId})});const d=await r.json();if(!r.ok||d.status!=='success')throw Error(d.mesaj||d.message||'Sunucuya ulaşılamadı');saved=true;}catch(e){failure=e.message;}
    if(overlay!==savedOverlay||state!==s||who()!==owner)return;
    body.innerHTML=`<div class="hb-finish">${window.DMPapi?window.DMPapi.tag(window.DMPapi.resultMood({dogru:result.dogru,yanlis:Math.max(0,s.words.length-result.dogru)})):'<img src="papi-variants-v1/reward.svg" alt="Kutlayan Papi">'}<h3>${result.dogru===s.words.length?'Bahçen çiçek açtı!':'Her kelime yeni bir filiz!'}</h3><p>${saved?'Sonucun kaydedildi.':'Sonuç kaydedilemedi: '+esc(failure)}</p>${!saved?'<button type="button" class="hb-primary" data-retry-save>Kaydı tekrar dene</button>':''}<p>${result.dogru} doğru · ${result.yanlis} yanlış · ${result.puan} puan · ${result.sure} sn</p><button type="button" class="hb-primary" data-result ${saved?'':'disabled'}>Sonucumu gör</button></div>`;
    const retry=body.querySelector('[data-retry-save]');if(retry)retry.onclick=()=>{s.ended=false;finish();};
    const showResult=()=>{if(s.shown)return;s.shown=true;close();genelSonucEkraniGoster({oyunAdi:'🌿 Harf Bahçesi',oyunKey:KEY,runId:s.runId,puanSurum:3,xp:result.xp,rewardScope:{classNo:s.classNo,units:s.units},leaderboardSaved:saved,isim:s.student,puan:result.puan,dogru:result.dogru,yanlis:result.yanlis,sureSaniye:result.sure,yildiz:result.yildiz,siralamaYok:classroom(),devamFn:()=>{},tekrarFn:window.harfBahcesiAc});if(saved&&!classroom())fetch(apiURL+'?islem=harfBahcesiLiderlikTumunuGetir&sinif='+s.classNo+'&donem=hafta').then(r=>r.json()).then(l=>{if(Array.isArray(l))genelSonucSiralamaCiz(l,s.student);}).catch(()=>{const el=document.getElementById('gsoSiralama');if(el)el.textContent='Sıralama şu anda yüklenemedi.';});};
    body.querySelector('[data-result]').onclick=showResult;
    if(saved)showResult();
  }
  function addCard(){const grid=document.querySelector('#tab-aktiviteler .az-grid2x2');if(!grid||document.getElementById('hbActivityCard'))return;const b=document.createElement('button');b.type='button';b.id='hbActivityCard';b.className='az-gcard dm-toy-card';b.style.setProperty('--toy-bg','#cdeeb6');b.style.setProperty('--toy-edge','#99c57d');b.dataset.dmParty='solo';b.setAttribute('onclick','harfBahcesiAc()');b.innerHTML='<div class="az-gcard-icon"><img class="dm-garden-art" src="garden-icon.svg" alt=""></div><div class="az-gcard-title">Harf Bahçesi</div><div class="ak-acik">Komşu harfleri birleştir, kelimeleri çiçeklendir</div><span class="ak-etiket">🔤 Yazım · En fazla 12 kelime · 3 ⚡</span>';grid.append(b);}
  addCard();setTimeout(addCard,1800);
})();
