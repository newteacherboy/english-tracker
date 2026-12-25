/* Papi Kartları: timed translation reveal with self-assessment scores. */
(()=>{'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const roundSize=12, revealDelay=5000;
 let revealTimer, resumeReveal;
 function clearReveal(){clearTimeout(revealTimer);resumeReveal=null;}
 let root,origin,run=0,loading=false,words=[],grade='',unit='',queue=[],revealed=false,displayName='',session=null,preferences=null;
 function close(){clearReveal();run++;loading=false;if('speechSynthesis'in window)window.speechSynthesis.cancel();root?.remove();root=null;document.body.classList.remove('pc-active');origin?.focus();}
 function frame(){if(root)close();origin=document.activeElement;root=document.createElement('section');root.id='papiCards';root.className='pc-overlay';root.classList.toggle('pc-class-art',!!window.dmTeacherPortalMode);root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','pcTitle');root.innerHTML='<div class="pc-shell"><header class="pc-header"><div><span class="pc-brand">DijiMedu</span><h1 id="pcTitle">Papi Kartları</h1></div><button type="button" class="dm-local-game-pause" data-pause aria-label="Oyunu duraklat" hidden>Ⅱ</button><button class="pc-close" aria-label="Papi Kartlarını kapat">✕</button></header><main class="pc-body"></main></div>';root.querySelector('.pc-close').onclick=close;root.dmGameFrameActions={back:()=>{if(body()?.querySelector('.pc-setup')||loading)close();else{root.querySelector('.dm-game-pause-sheet button')?.click();setup();}}};document.body.append(root);document.body.classList.add('pc-active');root.querySelector('.pc-close').focus();return root.querySelector('.pc-body');}
 function pause(){
  if(!session||!queue.length||root.dataset.musicPaused==='true'||!window.dmLocalGamePause)return;
  window.speechSynthesis?.cancel();
  clearTimeout(revealTimer);
  window.dmLocalGamePause(root,body(),elapsed=>{
   session.started+=elapsed;
   resumeReveal?.(elapsed);
  });
 }
 function body(){return root?.querySelector('.pc-body');}
 function say(text){if(!('speechSynthesis'in window)){notice('Bu tarayıcıda sesli okuma desteklenmiyor. Anlamı yine çalışabilirsin.');return;}try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.85;const voice=window.speechSynthesis.getVoices().find(v=>/^en[-_]/i.test(v.lang));if(voice)u.voice=voice;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))notice('Ses açılamadı. Hoparlöre dokunarak tekrar deneyebilirsin.');};window.speechSynthesis.speak(u);}catch(e){notice('Ses açılamadı. Hoparlöre dokunarak tekrar deneyebilirsin.');}}
 function notice(text){const n=root?.querySelector('.pc-notice');if(n)n.textContent=text;}
 function scopeWords(pool){const seen=new Set();return pool.filter(k=>String(Number(k.sinif))===grade&&unit.split(',').includes(String(Number(k.unite)))).map(k=>({en:String(k.ingilizce||k.en||'').trim(),tr:String(k.turkce||k.tr||'').trim()})).filter(k=>{const id=k.en.toLocaleLowerCase('en');if(!k.en||!k.tr||seen.has(id))return false;seen.add(id);return true;});}
 function setup(){const b=body();if(!b)return;clearReveal();
  if(preferences){
   const saved=preferences.load();
   grade=String(saved?.grade||'');unit=String(saved?.units?.join(',')||saved?.unit||'');
   displayName=typeof saved?.name==='string'?saved.name.slice(0,40):'';
  }window.speechSynthesis?.cancel();queue=[];session=null;root.querySelector('[data-pause]').hidden=true;const pool=window.masterKelimeHavuzu||[],grades=[...new Set(pool.map(k=>Number(k.sinif)).filter(n=>Number.isInteger(n)&&n>0&&n<=12))].sort((a,b)=>a-b);if(!grades.includes(Number(grade))){grade=String(grades[0]||'');if(preferences)unit='';}b.innerHTML='<section class="pc-setup-card dm-cs-card"><div class="dm-cs-head"><div class="dm-cs-head-left"><div class="dm-cs-icon" aria-hidden="true">🃏</div><div><div class="dm-cs-eyebrow"><span>DİJİ MEDU · SINIFTA OYNA</span><span class="dm-cs-badge">Kart başına 5 sn · 100 Puan</span></div><h2 class="dm-cs-title">Papi Kartları</h2><p class="dm-cs-sub">Kelimeyi dinle, anlamını düşün ve kendini değerlendir.</p></div></div><button type="button" class="dm-cs-close" data-pc-setup-close aria-label="Oyunu kapat">✕ Kapat</button></div><form class="pc-setup"><div class="pc-setup-grid"><label>🎓 Sınıf<select id="pcGrade">'+grades.map(g=>`<option value="${g}" ${String(g)===grade?'selected':''}>${g}. Sınıf</option>`).join('')+'</select></label><label class="is-special">📚 Ünite<select id="pcUnit" aria-label="Ünite"></select><div id="pcUnitChips" role="group" aria-label="Birden fazla ünite seç" hidden></div></label><label>✏️ İsim (isteğe bağlı)<input id="pcName" maxlength="40" autocomplete="off" placeholder="İstediğin ismi yazabilirsin"></label></div><p class="pc-count" role="status"></p><p class="pc-note">Anlam 5 saniye sonra kendiliğinden açılır. Her kartı bir kez değerlendir. Tur sonunda 100 üzerinden puanını gör. Altın, XP veya hediye verilmez.</p><div class="pc-setup-actions"><button class="pc-start" type="submit">🃏 Kartları Aç →</button><button class="pc-change pc-view-ranking" type="button">🏆 Bu ünitenin sıralaması</button></div><div class="pc-ranking" aria-live="polite"></div></form><p class="pc-notice dm-cs-status" role="status"></p></section>';b.querySelector('#pcName').value=displayName;const sc=b.querySelector('[data-pc-setup-close]');if(sc)sc.onclick=close;const form=b.querySelector('form'),g=b.querySelector('#pcGrade'),u=b.querySelector('#pcUnit');const chips=b.querySelector('#pcUnitChips'),multi=!!window.dmTeacherPortalMode;u.multiple=multi;u.hidden=multi;chips.hidden=!multi;function updateUnits(){const previous=grade===g.value?unit:'';grade=g.value;const units=[...new Set(pool.filter(k=>Number(k.sinif)===Number(grade)).map(k=>Number(k.unite)).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>a-b);unit=previous;u.replaceChildren(...(multi?[]:[new Option('Ünite seç','')]),...units.map(n=>new Option(window.DMSchoolCurriculum?.unitLabel(Number(grade),n)||n+'. Ünite',n,false,unit.split(',').includes(String(n)))));if(!unit)u.selectedIndex=multi?-1:0;
  chips.replaceChildren(...Array.from(u.options).filter(o=>o.value).map(o=>{const x=document.createElement('button');x.type='button';x.textContent=o.textContent;x.dataset.unit=o.value;x.onclick=()=>{o.selected=!o.selected;updateCount()};return x}));updateCount();}function updateCount(){unit=multi?Array.from(u.options).filter(o=>o.selected&&o.value).map(o=>o.value).join(','):u.value;for(const x of chips.children)x.setAttribute('aria-pressed',String(unit.split(',').includes(x.dataset.unit)));words=scopeWords(pool);b.querySelector('.pc-view-ranking').hidden=unit.includes(',');b.querySelector('.pc-count').textContent=words.length?Math.min(roundSize,words.length)+' kelimelik tur':'Bu ünitede kelime bulunamadı.';b.querySelector('.pc-start').disabled=!words.length;}b.querySelector('.pc-view-ranking').onclick=()=>unit&&ranking({grade:Number(grade),unit:Number(unit)},b);g.onchange=updateUnits;u.onchange=updateCount;form.onsubmit=e=>{e.preventDefault();if(!words.length)return;displayName=b.querySelector('#pcName').value.trim();start();};updateUnits();}
 function draw(){
  clearReveal();
  const b=body();if(!b)return;if(!queue.length){finish();return;}
  revealed=false;
  const word=words[queue[0]],classArt=root.classList.contains('pc-class-art');
  b.innerHTML=`<div class="pc-progress"><span>${esc(grade)}. Sınıf · ${esc(unit)}. Ünite</span><b>${session.total-queue.length+1} / ${session.total}</b></div><progress max="${session.total}" value="${session.total-queue.length}" aria-label="Değerlendirilen kartlar"></progress>
   <p class="pc-hint">Anlamı açılana kadar kelimeyi düşün.</p>
   <div class="pc-deck"><img class="pc-perched" src="papi-welcome-v2.png" alt="Papi" width="90" height="99"><article class="pc-card">
   <span class="pc-leaf pc-leaf-top" aria-hidden="true">🌿</span>
   <div class="pc-word"><strong lang="en" tabindex="-1">${esc(word.en)}</strong>${classArt?'<span class="pc-art-slot" hidden></span>':''}<p class="pc-meaning" id="pcMeaning" lang="tr" aria-live="polite"></p></div>
   <button type="button" class="pc-speaker" aria-label="İngilizce kelimeyi dinle">🔊</button>
   <div class="pc-answer"><p class="pc-countdown" role="timer">5 saniye</p><div class="pc-actions" hidden><button type="button" class="pc-again"><span aria-hidden="true">✕</span>Tekrar çalış</button><button type="button" class="pc-known"${classArt?' aria-label="Biliyorum, sonraki kart"':''}><span aria-hidden="true">✓</span>${classArt?'Sonraki kart':'Biliyorum'}</button></div></div>
   <span class="pc-leaf pc-leaf-bottom" aria-hidden="true">🌿</span></article></div>
   <p class="pc-note">${queue.length} kart kaldı</p><button class="pc-change" type="button">Sınıf / ünite değiştir</button><p class="pc-notice" role="status"></p>`;
  const countdown=b.querySelector('.pc-countdown'),actions=b.querySelector('.pc-actions');
  let deadline=performance.now()+revealDelay;
  function tick(){
   if(!countdown.isConnected)return;
   const remaining=deadline-performance.now();
   if(remaining>0){
    const seconds=Math.ceil(remaining/1000);
    countdown.textContent=seconds+' saniye';
    revealTimer=setTimeout(tick,Math.ceil(remaining-(seconds-1)*1000));
    return;
   }
   clearReveal();
   revealed=true;
   b.querySelector('.pc-meaning').textContent=word.tr;
   if(classArt)window.DMWordImagePool?.attachGameArt?.(b.querySelector('.pc-art-slot'),word.tr,word.en);
   countdown.hidden=true;
   actions.hidden=false;
  }
  resumeReveal=elapsed=>{deadline+=elapsed;tick();};
  tick();
  b.querySelector('.pc-word strong').focus({preventScroll:true});
  b.querySelector('.pc-speaker').onclick=()=>say(word.en);
  b.querySelector('.pc-again').onclick=()=>judge(false);
  b.querySelector('.pc-known').onclick=()=>judge(true);
  b.querySelector('.pc-change').onclick=setup;
 }
 function judge(yes){
  if(!revealed||body()?.inert||!queue.length)return;
  window.speechSynthesis?.cancel();
  const word=words[queue.shift()];
  window.dmAnswerFeedback?.(yes,undefined,{eventId:'papi-card:'+session.runId+':'+session.total+':'+queue.length});
  if(yes)session.correct++;
  else window.dmWrongWords?.add(word);
  draw();
 }
 const lastDecks=new Map();
 function shuffle(order){
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
 }
 function shuffledDeck(){
  const key='dm_papi_recent_round:'+grade+':'+unit;
  let previous=lastDecks.get(key)||[];
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(Array.isArray(saved))previous=saved;
  }catch{}
  const recent=new Set(previous);
  const order=shuffle(words.map((_,i)=>i));
  const fresh=order.filter(i=>!recent.has(words[i].en));
  const repeated=order.filter(i=>recent.has(words[i].en));
  const deck=shuffle([...fresh,...repeated].slice(0,roundSize));
  if(deck.length>1&&words[deck[0]].en===previous[0]){
   const j=1+Math.floor(Math.random()*(deck.length-1));
   [deck[0],deck[j]]=[deck[j],deck[0]];
  }
  const selected=deck.map(i=>words[i].en);
  lastDecks.set(key,selected);
  try{localStorage.setItem(key,JSON.stringify(selected));}catch{}
  return deck;
 }
 function start(){const button=root.querySelector('[data-pause]');button.hidden=false;button.onclick=pause;queue=shuffledDeck();session={runId:crypto.randomUUID(),name:displayName,grade:Number(grade),unit:Number(unit.split(',')[0]),units:unit.split(',').map(Number),total:queue.length,correct:0,started:Date.now(),saved:false,saving:false};draw();preferences?.save({grade:session.grade,unit:session.unit,units:session.units,name:session.name});}
 async function request(payload){if(typeof apiURL==='undefined')throw Error('Önizlemede sonuç kaydedilmez.');const r=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.mesaj||d.message||'Sunucuya ulaşılamadı.');return d;}
 function finish(){const b=body(),s=session;if(!s)return;root.querySelector('[data-pause]').hidden=true;const correct=s.correct;s.payload=s.payload||{islem:'papiKartSonucKaydet',runId:s.runId,isim:s.name,sinif:s.grade,unite:s.unit,turBoyutu:roundSize,toplam:s.total,biliyorum:correct,tekrar:s.total-correct,suresaniye:Math.round((Date.now()-s.started)/1000)};b.innerHTML='<img class="pc-finish-papi" src="papi-welcome-v2.png" alt="Mutlu Papi" width="110" height="121"><h2>Turu tamamladın!</h2><p class="pc-sub">'+Math.round(correct/s.total*100)+' / 100 puan</p><p class="pc-note">'+correct+' doğru · '+(s.total-correct)+' yanlış.<br>Bu puan, kendi değerlendirmene göre hesaplandı.</p><p class="pc-save-status" role="status"></p><button class="pc-start pc-save" hidden>Kaydı tekrar dene</button><div class="pc-ranking" aria-live="polite"></div><button class="pc-start pc-repeat">Yeni tur başlat</button><button class="pc-change">Başka ünite seç</button>';
 if(window.dmTeacherPortalMode) window.dmGuardClassroomResult?.(root);
 b.querySelector('.pc-repeat').onclick=start;b.querySelector('.pc-change').onclick=setup;b.querySelector('.pc-save').onclick=()=>save(s,b);if(s.units.length>1){b.querySelector('.pc-save-status').textContent='Karma ünite turu · sonuç yalnızca bu sınıf ekranında gösterilir.';}else save(s,b);}
 async function save(s,b){if(s.saving||s.saved)return;s.saving=true;const label=b.querySelector('.pc-save-status'),retry=b.querySelector('.pc-save');label.textContent='Sonucun kaydediliyor…';retry.hidden=true;try{const d=await request(s.payload);s.saved=true;window.dmGameAssignmentResult?.({oyunKey:'papi_kartlari',sinif:s.grade,unite:s.unit,puan:d.puan||0,yildiz:s.payload.biliyorum/s.payload.toplam>=.9?3:s.payload.biliyorum/s.payload.toplam>=.7?2:1});label.textContent='Sonucun kaydedildi: '+d.isim;if(label.isConnected)await ranking(s,b);}catch(e){label.textContent='Kaydedilemedi: '+e.message;retry.hidden=false;}finally{s.saving=false;}}
 async function ranking(s,b){const el=b.querySelector('.pc-ranking');try{const d=await request({islem:'papiKartSiralamaGetir',sinif:s.grade,unite:s.unit});el.innerHTML='<h3>Papi Kartları sıralaması</h3><p class="pc-note">Bu sınıf ve ünite · En iyi öz değerlendirme puanı</p><ol>'+d.liste.map(r=>'<li><span>'+esc(r.isim)+'</span><b>'+esc(r.puan)+' puan</b></li>').join('')+'</ol>';if(!d.liste.length)el.innerHTML+='<p>Henüz sonuç yok.</p>';}catch(e){el.textContent='Sıralama yüklenemedi.';const button=document.createElement('button');button.className='pc-change';button.textContent='Sıralamayı tekrar yükle';button.onclick=()=>ranking(s,b);el.append(button);}}
 async function open(){if(window.dmTeacherPortalMode&&!await window.dmTeacherPortal?.beforeGame('cards',[]))return;preferences=window.dmTeacherDevice?.gameSettings?.('papi-cards');frame();const b=body(),ticket=++run;b.innerHTML='<p class="pc-sub" role="status">Papi kelime desteni hazırlıyor…</p>';loading=true;try{if(!(window.masterKelimeHavuzu||[]).length&&typeof window.dijiKelimeHavuzunuYukle==='function')await window.dijiKelimeHavuzunuYukle();if(ticket!==run||!root)return;loading=false;if(!(window.masterKelimeHavuzu||[]).length){b.innerHTML='<p class="pc-sub" role="alert">Kelime destesi henüz yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.</p><button class="pc-start">Tekrar dene</button>';b.querySelector('button').onclick=open;return;}setup();}catch(e){if(ticket!==run||!root)return;loading=false;b.innerHTML='<p class="pc-sub" role="alert">Kelimeler yüklenemedi.</p><button class="pc-start">Tekrar dene</button>';b.querySelector('button').onclick=open;}}
 function mount(){const grid=document.querySelector('#tab-aktiviteler .az-grid2x2');if(!grid||grid.querySelector('#papiCardsActivity'))return;const btn=document.createElement('button');btn.id='papiCardsActivity';btn.type='button';btn.className='az-gcard dm-toy-card';btn.dataset.dmParty='free';btn.style.setProperty('--toy-bg','#e6efdc');btn.style.setProperty('--toy-edge','#afcba4');btn.innerHTML='<div class="az-gcard-icon"><img src="papi-welcome-v2.png" alt="" width="60" height="66" style="max-height:64px;object-fit:contain"></div><div class="az-gcard-title">Papi Kartları</div><div class="ak-acik">Anlamı düşün, kendini değerlendir</div><div class="ak-etiket">12 kelimeye kadar · Puanlı tur</div>';btn.onclick=open;grid.append(btn);}
 document.addEventListener('keydown',e=>{if(!root)return;if(e.key==='Escape'){e.preventDefault();close();return;}if(e.key==='Tab'){const list=[...root.querySelectorAll('button:not(:disabled),input,select,summary,[tabindex="0"]')].filter(x=>x.getClientRects().length);if(!list.length)return;const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
 window.dmPapiCards={open,close};mount();const host=document.getElementById('tab-aktiviteler');if(host)new MutationObserver(mount).observe(host,{childList:true,subtree:true});
})();
