(function(){'use strict';
const C=window.DijiProgressionCatalog,R=window.DijiProgressRules;
let paintKey='',paintFrame=0,leagueData=[],actor='',status=null,busy=false,lastRefresh=0,refreshAgain=false,baseline=0,pending=null,levelEnergy=null,energyChecked=0,wraps=new Map();
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
const student=()=>!!who()&&who().toLowerCase()!=='teacher'&&!window.dmGuestMode;
const ready=()=>student()&&typeof yo!=='undefined'&&!!yo&&typeof yoHazirMi==='function'&&yoHazirMi();
const level=()=>ready()?R.progress(R.migrate(yo)).level:1;
const toast=m=>window.yoToast?.(m);
const retiredCodes=new Set(['oyun_jeopardy','oyun_kelimebul','oyun_dikte','oyun_canavar','oyun_harfbahcesi','oyun_tren','oyun_cumle']);
const classroom=()=>!!window.dmTeacherPortalMode||who().toLowerCase()==='teacher'||(typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci);
const retired=code=>code==='oyun_kule'||!classroom()&&retiredCodes.has(code);
const retiredBenefits=new Set(['Risk Balonları','Şifre Kırıcı','Dikte','Kulak Dedektifi','Canavar Avcısı','Harf Bahçesi','Kelime Treni','Cümle Ustası']);
const benefits=level=>(level?.benefits||[]).filter(b=>b!=='Dengesiz Kule'&&(classroom()||!retiredBenefits.has(b)));
let accessOwner='';
const earlyAccess=()=>ready()&&accessOwner===who()&&status?.levelEarlyAccess===true;
function levelLock(message){
 document.getElementById('dmLevelAccess')?.remove();
 const prior=document.activeElement,el=document.createElement('div');el.id='dmLevelAccess';el.className='dm-progress-overlay';
 el.innerHTML='<section class="dm-progress-sheet dm-level-access" role="dialog" aria-modal="true" aria-labelledby="dmLevelAccessTitle"><button class="dm-progress-close" aria-label="Kapat">×</button><div class="dm-access-art"><img src="holiday-splashes/papi-panel.svg" alt="Papi" width="160" height="160"><span aria-hidden="true">🔒</span></div><h2 id="dmLevelAccessTitle">Yeni maceralar seni bekliyor!</h2><p class="dm-level-access-reason"></p><div class="dm-access-info"><span aria-hidden="true">👑</span><div><b>Beklemeden keşfet</b><p>Premium Pro ile bu özelliği hemen kullanabilirsin.</p></div></div><button class="dm-progress-go" data-early-plan>Premium Pro ile Aç</button><button class="dm-level-access-later">Seviye kazanarak devam et</button></section>';
 el.querySelector('.dm-level-access-reason').textContent=message;document.body.append(el);
 const close=()=>{el.remove();prior?.focus?.();};el.querySelector('.dm-progress-close').onclick=close;el.querySelector('.dm-level-access-later').onclick=close;
 el.querySelector('[data-early-plan]').onclick=()=>{close();if(window.DMSatis?.planlar)window.DMSatis.planlar('seviye-kilidi','premium_pro');else window.dmAndroidOpenPlans?.('seviye-kilidi');};
 el.onclick=e=>{if(e.target===el)close();};dialogKeys(el,close);el.querySelector('[data-early-plan]').focus();
}

function allowed(code){if(retired(code))return false;/* Chat access is checked by its server, independently of earned level. */if(code==='papi_sohbet'||code==='oyun_kule')return true;if(window.dmTeacherPortalMode)return true;if(['parkur','ders','aktiviteler','akis','magaza','medupro'].includes(code))return true;if(code==='magaza'||code==='karakter'&&C.gates.karakter===1)return true;if(window.dmPapiTour?.preview())return true;if(!student())return true;if(!ready())return code==='gunluk_gorev'||code==='haftalik_hedef';if(earlyAccess())return true;if(code==='akis')return !!status?.feed;return level()>=(C.gates[code]||1);}
function need(code){return code==='akis'?'Ana parkurda 3. durağa ulaşınca açılır.':(C.gates[code]||1)+'. seviyede açılır.';}
const odevAcilisi=()=>Date.now()<(window.__odevAcilisBitis||0);
function requireFeature(code){if(retired(code)){toast('Bu oyun artık bu hesapta sunulmuyor.');return false;}if(allowed(code)||odevAcilisi())return true;levelLock('Bu özellik '+need(code));return false;}
function itemAllowed(o,quiet=false){const owns=ready()?new Set(yo.karakter?.sahip||[]):new Set(),has=(o.parca||[o]).every(x=>owns.has(x.atolye?x.kat+':'+x.itemId:'d:'+x.id));const ok=!student()||ready()&&(has||earlyAccess()||level()>=C.itemLevel(o));if(!ok&&!quiet)levelLock('Bu ürün '+C.itemLevel(o)+'. seviyede açılır.');return ok;}
async function api(op,data={},force=false){const r=await fetch(apiURL,{method:'POST',...(force?{cache:'reload'}:{}),body:JSON.stringify({islem:op,ogrenci:who(),t:localStorage.getItem('ing_token')||'',...data})});const d=await r.json();if(!r.ok||d.ok===false)throw Error(d.mesaj||d.message||'İşlem tamamlanamadı');return d;}
async function sync(){const owner=who();if(!ready())throw Error('Öğrenci verisi henüz yüklenmedi.');if(typeof window.dmMemberSaveReady==='function')await window.dmMemberSaveReady(owner);if(owner!==who()||!ready())throw Error('Hesap değişti. İşlemi yeniden aç.');R.migrate(yo);const d=await api('ekVeriKaydet',{anahtar:'yo',deger:JSON.stringify(yo)});if(d.status==='bekliyor')throw Error('Verilerin sunucudan yüklenemedi. Lütfen tekrar dene.');return d;}
async function refresh(force=false){
 if(busy){if(force)refreshAgain=true;return;}
 /* [12 Kas 2026] Supabase yükü: kendiliğinden yenileme 5 dk yerine 10 dk; ders/test sonrası zorunlu yenileme aynen. */if(document.hidden&&!force||!ready()||!force&&Date.now()-lastRefresh<600000)return;
 busy=true;const owner=who();
 try{
  const d=await api('seviyeDurumu',{},force);
  if(owner!==who())return;
  status=d;accessOwner=owner;if(d.yo)window.dmApplyRewardState?.(d.yo,owner);
  const earned=d.yo?.dmLevelEnergy?.level;
  if(!window.dmTeacherPortalMode&&earned>energyChecked){
   const {levelEnergy:reward}=await api('seviyeEnerjiDoldur',{level:earned});
   if(owner!==who()||window.dmTeacherPortalMode)return;
   energyChecked=earned;
   if(reward){
    window.headerEnerjiGoster?.(reward.energy,reward.max);
    if(reward.level>baseline||pending||document.getElementById('dmLevelUp')?.dataset.level===String(reward.level))levelEnergy=reward;
   }
  }
  lastRefresh=Date.now();window.dmStudyUI?.refresh();
  document.dispatchEvent(new CustomEvent('dm:progression-status',{detail:{owner,startPath:d.startPath||null}}));
  if(d.level>=5){try{leagueData=(await api('seviyeLigListesi',{kapsam:'weekly'})).liste||[];}catch{}}
  paint();
 }catch(e){}finally{busy=false;if(refreshAgain){refreshAgain=false;refresh(true);}}
}
function install(){for(const [fn,code] of Object.entries(C.functions)){const old=window[fn];if(typeof old!=='function'||old===wraps.get(fn))continue;const wrapped=function(){if(!requireFeature(code))return;if(!window.dmTeacherPortalMode&&student()&&fn.endsWith('Baslat')&&code.startsWith('oyun_')&&typeof window.genelEnerjiKalan==='number'&&window.genelEnerjiKalan<3&&!window.dmOdevEnerjiMuaf?.()){window.DijiMeduPapiFeedback?.energy();return;}return old.apply(this,arguments);};Object.assign(wrapped,old);wraps.set(fn,wrapped);window[fn]=wrapped;}
 for(const fn of ['dcSeviyeSec']){const old=window[fn];if(typeof old==='function'&&old!==wraps.get(fn)){const w=function(kod){if(student()&&!window.dmTeacherPortalMode){const code=String(kod).toUpperCase(),idx=['A1','A2','B1','B2'].indexOf(code),n=[1,9,16,23][idx];if(idx>=0&&(odevAcilisi()||status?.studyAccess?.[code]!==false))return old.apply(this,arguments);if(idx>=0){toast('🔒 '+code+' konuları, '+(status?.startPath?.maxCefr||'önceki seviye')+' konularının tamamı bitince veya başlangıç testiyle açılır.');return;}if(idx<0||level()<n){toast('🔒 '+n+'. seviyede açılır.');return;}if(idx>0&&!status?.lessons?.[code]){toast('🔒 Önce '+['A1','A2','B1'][idx-1]+' derslerinin tamamını bitir.');refresh(true);return;}}return old.apply(this,arguments);};Object.assign(w,old);window[fn]=w;wraps.set(fn,w);}}
 const avatar=window.maAvatar;if(typeof avatar==='function'&&avatar!==wraps.get('maAvatar')&&!avatar.__dmSeviye){const w=function(o){const name=o?.id==='ben'?who():o?.ad||o?.id;const raw=typeof maSosyalListe!=='undefined'?maSosyalListe.find(x=>String(x.ogrenci).toLowerCase()===String(name).toLowerCase()):null;const n=String(name).toLowerCase()===who().toLowerCase()?level():raw?C.level(raw.totalXp||0):o?.playerLevel;const html=avatar.apply(this,arguments);if(typeof html==='string'&&html.includes('dm-mini-level'))return html;const r=n>=100?6:Math.floor((n-41)/10);const decor=Number.isInteger(n)&&n>=41?' data-legend="'+r+'" style="--frame-x:'+r%3*50+'%;--frame-y:'+Math.floor(r/3)*46.84+'%"':'';return Number.isInteger(n)?'<span class="dm-avatar-level"'+decor+'>'+html+'<small class="dm-mini-level" aria-label="Seviye '+n+'">Sv. '+n+'</small></span>':html;};w.__dmSeviye=true;window.maAvatar=w;wraps.set('maAvatar',w);}
 const old=window.maSekmeSec;if(typeof old==='function'&&old!==wraps.get('maSekmeSec')){const w=function(s){if(['akis','kesfet','lig','vitrin'].includes(s)&&!requireFeature(s))return;return old.apply(this,arguments);};Object.assign(w,old);window.maSekmeSec=w;wraps.set('maSekmeSec',w);}
 for(const fn of ['maOlayGonder','maBildirimGonder']){const old=window[fn];if(typeof old==='function'&&old!==wraps.get(fn)){const w=function(target,tur){if(!requireFeature(tur==='takip'?'takip':'tebrik'))return;return old.apply(this,arguments);};Object.assign(w,old);window[fn]=w;wraps.set(fn,w);}}
}
function mark(el,code){if(el.id==='towerActivity'||el.id==='kelimeGoluSolo'){el.classList.remove('dm-level-locked');delete el.dataset.dmLevelLock;el.removeAttribute('aria-disabled');el.removeAttribute('title');return;}const locked=!allowed(code);el.classList.toggle('dm-level-locked',locked);if(locked){el.dataset.dmLevelLock=code;el.setAttribute('aria-disabled','true');el.title=need(code);}else if(el.dataset.dmLevelLock){delete el.dataset.dmLevelLock;el.removeAttribute('aria-disabled');el.removeAttribute('title');}}
function paint(){if(!student()){document.body.classList.remove('dmLegendEntrance');return;}if(ready())window.dmLegendDecorate?.(level(),yo.totalXp);document.querySelectorAll('.dm-avatar-level .dm-avatar-level').forEach(x=>{x.querySelectorAll(':scope > .dm-mini-level').forEach(b=>b.remove());x.replaceWith(...x.childNodes);});for(const f of C.features)for(const selector of f.selectors)document.querySelectorAll(selector).forEach(e=>mark(e,f.code));
 document.querySelectorAll('[onclick]').forEach(e=>{const match=(e.getAttribute('onclick')||'').match(/\b([A-Za-z_$][\w$]*)\s*\(/);if(match&&C.functions[match[1]])mark(e,C.functions[match[1]]);});
 document.querySelectorAll('[data-dm-goals]').forEach(e=>{const code=e.dataset.dmGoals==='daily'?'gunluk_gorev':'haftalik_hedef';mark(e,code);e.querySelectorAll('button').forEach(b=>mark(b,code));});
 document.querySelectorAll('[data-social]').forEach(e=>{const code={message:'hazir_mesaj',duel:'duello',gift:'enerji_hediye'}[e.dataset.social];if(code)mark(e,code);});
 document.querySelectorAll('.ka-cins,#kaKaristir').forEach(e=>mark(e,'karakter'));
 document.querySelectorAll('#dlSekmeler [data-s]').forEach(e=>{e.classList.remove('dm-level-locked');delete e.dataset.dmCategoryLevel;e.removeAttribute('aria-disabled');});
 document.querySelectorAll('.so-hedef button').forEach(e=>mark(e,'haftalik_hedef'));
 document.querySelectorAll('#soPanel [id*="Gorev"],#yoGorevler').forEach(e=>mark(e,'gunluk_gorev'));
 document.querySelectorAll('#yoDikteKart').forEach(e=>mark(e,'oyun_dikte'));
 document.querySelectorAll('#yoCumleKart').forEach(e=>mark(e,'oyun_cumle'));
 document.querySelectorAll('#dmUcusteKart,#dmRotaKart').forEach(e=>mark(e,'iki_kisilik'));
 document.querySelectorAll('#bottomNavMobile [data-ekran]').forEach(e=>{const code={'tab-derscalis':'ders','tab-aktiviteler':'aktiviteler','tab-meduakis':'akis','tab-magaza':'magaza'}[e.dataset.ekran];if(code)mark(e,code);});
 document.querySelectorAll('[data-dm-league-level]').forEach(e=>e.classList.toggle('dm-level-locked',!earlyAccess()&&level()<Number(e.dataset.dmLeagueLevel)));
}
document.addEventListener('click',e=>{if(window.dmTeacherPortalMode||!student())return;const b=e.target.closest('[data-dm-level-lock],[data-dm-category-level],[data-dm-league-level],[data-s],[data-nav],[data-social]');if(!b)return;if(b.dataset.dmLeagueLevel&&!earlyAccess()&&level()<Number(b.dataset.dmLeagueLevel)){e.preventDefault();e.stopImmediatePropagation();levelLock('Bu lig '+b.dataset.dmLeagueLevel+'. seviyede açılır.');return;}if(b.dataset.dmCategoryLevel&&!earlyAccess()&&level()<Number(b.dataset.dmCategoryLevel)){e.preventDefault();e.stopImmediatePropagation();levelLock('Bu kategori '+b.dataset.dmCategoryLevel+'. seviyede açılır.');return;}const code=b.dataset.dmLevelLock||({meduakis:'akis',ders:'ders',aktiviteler:'aktiviteler',magaza:'magaza'}[b.dataset.nav])||(['akis','kesfet','lig','vitrin'].includes(b.dataset.s)?b.dataset.s:null);if(code&&!allowed(code)){e.preventDefault();e.stopImmediatePropagation();requireFeature(code);}},true);
function sprite(l){const stage=l<=5?'baby':l<=14?'reader':l<=29?'explorer':'master';return '<div class="dm-papi-stage '+stage+'"><i role="img" aria-label="Papi papağan"></i><span class="dm-papi-prop">'+C.levels[l-1].prop+'</span></div>';}
function badges(l){return C.levels.slice(0,l).filter(x=>x.benefits.some(b=>b.includes('rozeti')));}
function panel(){if(!ready()){toast('Seviye bilgilerin yükleniyor. Birazdan tekrar dene.');return;}document.getElementById('dmProgressOverlay')?.remove();const p=R.progress(R.migrate(yo)),info=C.levels[p.level-1],el=document.createElement('div');el.id='dmProgressOverlay';el.className='dm-progress-overlay';el.innerHTML='<section class="dm-progress-sheet" role="dialog" aria-modal="true" aria-labelledby="dmProgressTitle"><button class="dm-progress-close" aria-label="Kapat">×</button><button type="button" style="background:linear-gradient(120deg,#462992,#773be8);color:white;border:0;border-radius:18px;padding:13px 20px;font-weight:900" onclick="window.dmLegendsOpen()">✦ Efsaneler Yolculuğu ›</button>'+sprite(p.level)+'<h2 id="dmProgressTitle">'+info.name+'</h2><p class="dm-progress-caption-v2">Kalıcı seviyen öğrenme yolculuğunu gösterir. XP biriktirdikçe yeni özellikler açılır.</p><b>Seviye '+p.level+' · '+p.xp.toLocaleString('tr-TR')+' XP</b><div class="dm-progress-numbers"><span><b>'+p.xp.toLocaleString('tr-TR')+'</b>Toplam kazanılan XP</span><span><b>'+(p.next===null?'✓':p.remaining)+'</b>Sonraki seviyeye kalan XP</span></div><div class="dm-progress-track"><i style="width:'+p.ratio*100+'%"></i></div><p>'+(p.next===null?'Yolculuğun zirvesindesin!':p.remaining+' XP sonra '+(p.level+1)+'. seviye')+'</p><div class="dm-next-unlocks">'+(p.next===null?'🏆 Efsane Papağan':['Bir sonraki seviyede açılacaklar'].concat(benefits(C.levels[p.level])).map(x=>'<p>🔓 '+x+'</p>').join(''))+'</div><details class="dm-earned-badges"><summary>🪶 Kazandığın seviye rozetleri</summary><small>Tüyler, ulaştığın özel seviyelerin hatıra rozetleridir. Harcanmaz ve XP yerine geçmez.</small>'+badges(p.level).map(x=>'<p>'+x.prop+' '+x.name+'</p>').join('')+'</details><p class="dm-mystery">'+(p.next===null?'':Array.from({length:Math.min(4,39-p.level)},()=>'<span>🔒 ?</span>').join(''))+'</p><p class="dm-mystery-caption">Daha sonraki seviyelerin sürprizleri şimdilik gizli.</p><button data-chests class="dm-progress-go">Sandıklarım</button></section>';document.body.append(el);const prior=document.activeElement;const close=()=>{el.remove();prior?.focus?.();};el.querySelector('.dm-progress-close').onclick=close;if(window.dmJourney26&&!window.dmTeacherPortalMode){
 const btn=document.createElement('button');btn.className='dm-progress-go';btn.textContent='Başarılarım';btn.onclick=()=>{close();window.dmJourney26.gallery(badges(p.level),p.level)};
 el.querySelector('.dm-progress-go').before(btn);
}
el.querySelector('[data-chests]').onclick=()=>{close();chests();};dialogKeys(el,close);el.querySelector('button').focus();}
function dialogKeys(el,close){el.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const b=[...el.querySelectorAll('button:not([hidden]):not(:disabled)')],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length]?.focus();}});}
/* Native WebAudio notes: never call TTS, never download narration or run a soundtrack.
   Prime on a real interaction for iOS; auto celebration remains gracefully silent
   when the browser forbids playback. Respect both app-level mute preferences. */
let levelSoundContext=null;
function levelSoundAllowed(){
 try{return !document.hidden&&window.dmSoundEnabled!==false&&window.dmSesAcik!==false&&localStorage.getItem('dm_sound_muted')!=='1'&&localStorage.getItem('sesKapali')!=='1';}
 catch{return !document.hidden&&window.dmSoundEnabled!==false&&window.dmSesAcik!==false;}
}
function primeLevelSound(){
 if(!levelSoundAllowed())return;
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 try{
  if(!levelSoundContext)levelSoundContext=new Audio();
  if(levelSoundContext.state==='suspended')void levelSoundContext.resume().catch(()=>{});
 }catch{} // browser restrictions must not block progression
}
document.addEventListener('pointerdown',primeLevelSound,true);
document.addEventListener('keydown',primeLevelSound,true);
function levelSound(kind){
 if(!levelSoundAllowed())return false;
 primeLevelSound();
 const audio=levelSoundContext;if(!audio||audio.state!=='running')return false;
 const fly=kind==='fly';
 // Bright but brief nonverbal flight: a soft rising whoosh under a five-note chime.
 // Browsers may decline autoplay; never force audio or bypass mute controls.
 const notes=fly?[392,523.25,659.25,783.99,1046.5]:
  kind==='number'?[523.25,783.99,1046.5]:
  [659.25,880];
 const gap=fly?.11:kind==='number'?.087:.055;
 const volume=fly?.075:kind==='unlock'?.026:.036;
 try{
  const now=audio.currentTime;
  if(fly){
   const swoosh=audio.createOscillator(),envelope=audio.createGain();
   swoosh.type='triangle';
   swoosh.frequency.setValueAtTime(170,now);
   swoosh.frequency.exponentialRampToValueAtTime?.(610,now+.5);
   envelope.gain.setValueAtTime(.0001,now);
   envelope.gain.exponentialRampToValueAtTime(.046,now+.07);
   envelope.gain.exponentialRampToValueAtTime(.0001,now+.53);
   swoosh.connect(envelope);envelope.connect(audio.destination);
   swoosh.start(now);swoosh.stop(now+.55);
   swoosh.onended=()=>{try{swoosh.disconnect();envelope.disconnect();}catch{}};
  }
  notes.forEach((hz,i)=>{
   const osc=audio.createOscillator(),gain=audio.createGain(),t=now+i*gap;
   osc.type=fly?'triangle':'sine';
   osc.frequency.setValueAtTime(hz,t);
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(volume,t+.02);
   gain.gain.exponentialRampToValueAtTime(.0001,t+(fly?.24:.15));
   osc.connect(gain);gain.connect(audio.destination);
   osc.start(t);osc.stop(t+(fly?.26:.17));
   osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch{}};
  });
  return true;
 }catch{return false;} // audio must never block reward flow
}
function playLevelEnergy(el,reward,close,later,reduced){
 el.className='dm-level-up dm-level-energy';
 el.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="dmLevelUpTitle" tabindex="-1"><div class="dm-energy-cell" aria-hidden="true"><div class="dm-energy-track"><i></i></div><b>ϟ</b></div><h2 id="dmLevelUpTitle">Enerji doluyor</h2><p class="dm-energy-count"><b></b> / '+reward.max+'</p><p class="dm-energy-announcement dm-flight-sr-only" role="status"></p></section>';
 const panel=el.querySelector('section'),battery=el.querySelector('.dm-energy-cell');
 const fill=el.querySelector('.dm-energy-track i'),counter=el.querySelector('.dm-energy-count b');
 panel.focus({preventScroll:true});
 const setEnergy=value=>{counter.textContent=value;fill.style.transform='scaleX('+value/reward.max+')';};
 setEnergy(reward.before);
 const fly=()=>{
  const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&getComputedStyle(e).visibility==='visible';};
  if(!battery.animate){later(close,1800);return;}
  let target=[...document.querySelectorAll('.dm-unified-wallet [data-pw="energy"]')].find(visible)
   ||[...document.querySelectorAll('#headerEnerjiBadge')].find(visible);
  if(!target){
   target=document.createElement('div');target.className='dm-energy-fallback';
   target.textContent='ϟ '+reward.energy+'/'+reward.max;el.append(target);
  }
  const source=battery.getBoundingClientRect(),end=target.getBoundingClientRect();
  const startX=source.left+source.width/2,startY=source.top+source.height/2;
  const dx=end.left+end.width/2-startX,dy=end.top+end.height/2-startY;
  el.classList.add('dm-energy-flying');
  for(const [i,offset] of [-100,-70,-38,0,36,68,99].entries()){
   const star=document.createElement('span');star.className='dm-energy-star';star.setAttribute('aria-hidden','true');
   star.textContent=i%2?'✧':'✦';star.style.left=startX+'px';star.style.top=startY+'px';el.append(star);
   star.animate([
    {transform:'translate(-50%,-50%) scale(.5)',opacity:0},
    {transform:'translate(calc(-50% + '+(dx*.45+offset)+'px),calc(-50% + '+(dy*.35-35)+'px)) scale(1.15)',opacity:1,offset:.46},
    {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.28)',opacity:0}
   ],{duration:850,delay:i*35,easing:'ease-in-out',fill:'both'});
  }
  later(()=>target.animate([{filter:'brightness(1)'},{filter:'brightness(1.65) drop-shadow(0 0 9px #e9ff8a)'},{filter:'brightness(1)'}],{duration:500}),990);
  later(close,1800);
 };
 const full=()=>{
  setEnergy(reward.energy);el.classList.add('dm-energy-full');
  el.querySelector('h2').textContent='Enerjin tamamen doldu!';
  el.querySelector('[role="status"]').textContent='Enerjin '+reward.energy+' / '+reward.max+'.';
  later(reduced?close:fly,reduced?2500:1500);
 };
 if(reduced||reward.before===reward.energy){full();return;}
 const started=performance.now();
 function tick(now){
  if(!el.isConnected||!el.classList.contains('dm-level-energy'))return;
  const ratio=Math.min(1,(now-started)/1200);
  setEnergy(reward.before+Math.floor((reward.energy-reward.before)*ratio));
  if(ratio<1)requestAnimationFrame(tick);else full();
 }
 requestAnimationFrame(tick);
}
// Keep one owner of the screen, including the energy refill and handoff.
let milestone=null, resumeAt=0;
const legendsActive=()=>window.dmLegendBusy?.()||!!document.getElementById('dmLegendFrame');
window.dmLevelBusy=()=>!!(pending||milestone||document.getElementById('dmLevelUp'))||
 performance.now()<resumeAt||(ready()&&actor===who()&&level()>baseline);
function celebrate(from,to,preview=false){
 if(legendsActive()||milestone||performance.now()<resumeAt||document.getElementById('dmLevelUp'))return;
 if(to>40 && window.dmLegendsOpen && !preview){window.dmLegendsOpen(to);return;}
 if(document.getElementById('dmLevelUp')||!C.levels[to-1])return;
 const info=C.levels[to-1],el=document.createElement('div');
 const unlocked=C.levels.slice(Math.max(0,from),to).flatMap(x=>benefits(x).map(benefit=>({level:x.level,name:x.name,prop:x.prop,benefit})));
 const prior=document.activeElement,timers=[],reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const later=(fn,ms)=>{timers.push(setTimeout(()=>{if(el.isConnected)fn();},ms));};
 const skin="*{box-sizing:border-box}.scene{margin:0;background:#130d41;color:white;font:700 17px Nunito,system-ui,sans-serif;text-align:center;--gold:#ffce43;--ui:#d6d5ff;--hue:#8754ff;--dark:#281869}button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;transition:background .2s,translate .2s}button:hover{translate:0 -2px}button:active{translate:0 2px}button:focus-visible{outline:3px solid var(--gold);outline-offset:3px}\nsvg{vertical-align:middle}#land,canvas,.sky,.rays,.sceneBg{position:fixed;inset:0;pointer-events:none;width:100%;height:100%}#land{z-index:-2;overflow:hidden}canvas{z-index:-1}\n.sky{background:radial-gradient(ellipse at 50% 42%,#9860ff 0%,#5428be 30%,#251273 60%,#120d42 89%)}.rays{background:repeating-conic-gradient(from 0deg at center,#fff2 0deg,transparent 10deg,transparent 18deg);inset:auto;width:160vmax;height:160vmax;top:39%;left:50%;translate:-50% -50%;opacity:.65;animation:spin 80s linear infinite;mask-image:radial-gradient(closest-side,#000,transparent 61%)}\n@keyframes spin{to{rotate:360deg}}\n.scene.ice{--gold:#8cfbff;--dark:#023c66;--ui:#cff8ff;--hue:#37dfff}.ice .sky{background:radial-gradient(ellipse at 48% 40%,#81fbfc,#147cb8 36%,#0c346c 62%,#091b46 88%)}.scene.gold{--gold:#ffcb41;--dark:#55192a;--ui:#ffe2d5;--hue:#ff7740}.gold .sky{background:radial-gradient(ellipse at center,#ffb441,#ae3142 40%,#5d112e 67%,#2c0924)}\n@keyframes wave{from{transform:rotate(-32deg)}to{transform:rotate(19deg)}}@keyframes talk{50%{transform:scaleY(.35)}}@keyframes blink{0%,42%,46%,89%,93%,100%{transform:scaleY(1)}44%,91%{transform:scaleY(.05)}}@keyframes nod{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}@keyframes fly{0%,100%{transform:translateY(-6px)}50%{transform:translateY(10px)}}.art{width:min(94vw,74svh,780px);aspect-ratio:1.38;position:relative;isolation:isolate}\n.crestArt{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.bird{position:absolute;width:43%;height:51%;left:28.5%;top:-1%;overflow:visible;filter:drop-shadow(0 7px 0 #29134140);animation:arrival .9s cubic-bezier(.2,1.28,.5,1) both}.ice .bird{animation-name:glide}.gold .bird{animation-name:curtain}\n.head,.crest{animation:nod 2.8s infinite}.eye{animation:blink 4s infinite;transform-origin:0 -4px}.mouth{animation:talk .23s 4 .9s;transform-origin:0 20px}.left,.right{transform-origin:-75px 0;animation:wave .7s ease-in-out infinite alternate}.right{animation-delay:-.35s}.fly{animation:fly 2.4s ease-in-out infinite}\n@keyframes arrival{from{transform:translate(-110%,-70%) rotate(-40deg) scale(.2);opacity:0}60%{transform:translate(12%,-15%) rotate(12deg)}}@keyframes glide{from{translate:155% 70%;rotate:48deg;opacity:0}}@keyframes curtain{from{scale:.1;translate:0 -70%;opacity:0}}\n.stretch,.seal,.ribbon,.gem,.spark{transform-box:fill-box;transform-origin:center;animation:pop .59s .46s cubic-bezier(.22,1.5,.5,1) both}.seal{animation-delay:.21s}.ice .seal{animation-name:iceOpen}.gold .seal{animation-name:flip}.ribbon{animation-delay:.8s}.stretch{animation-name:spread;transform-origin:right center}.gem{animation-delay:.67s}.spark{animation:twinkle 2s infinite alternate ease-in-out}.shine{animation:shine 4s 1.2s infinite both}\n@keyframes shine{0%{translate:-300px 0}40%,100%{translate:350px 0}}@keyframes spread{from{scale:.06 .45;rotate:35deg}}@keyframes pop{from{scale:.25;opacity:0}}@keyframes iceOpen{from{scale:.3;rotate:-135deg;opacity:0}}@keyframes flip{from{transform:rotateY(180deg) scale(.2);opacity:0}}@keyframes twinkle{0%{scale:.4;opacity:.2}65%{scale:1.16;opacity:1}100%{scale:.82}}\nh1{font-size:clamp(34px,6svh,68px);-webkit-text-stroke:.035em;letter-spacing:-.032em;line-height:1.12;margin:0 0 13px;text-shadow:0 5px 0 #190c484f;animation:up .5s .86s both}\n.rewards{display:flex;justify-content:center;flex-wrap:wrap;gap:7px 14px;max-width:min(680px,95vw);color:var(--ui);font-size:clamp(16px,2.3svh,21px)}\n.rewards span{animation:up .44s both}.rewards svg{color:var(--gold);flex:none}.rewards b{color:white}\n.next{color:#412403;background:linear-gradient(#ffe676,#ffbf27);box-shadow:0 6px #d87b13,0 10px 26px #13062b50;border-radius:19px;width:min(65vw,320px);font-size:20px;padding:15px 9px;-webkit-text-stroke:.45px}.ice .next{background:linear-gradient(#e8ffff,#74efff);color:#093766;box-shadow:0 6px #0a9db5,0 10px 26px #13062b50}\n@keyframes up{from{translate:0 16px;opacity:0}}\n.bird{top:-7.5%}\ndialog.scene{padding:0;border:0;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;isolation:isolate;overflow:auto;overscroll-behavior:contain;z-index:2147483646}\n.scene::backdrop{background:#130d41}\n.forest .sky{background:radial-gradient(ellipse at 50% 37%,#83e873,#08765b 36%,#012833 76%)}\n.reef .sky{background:radial-gradient(ellipse at top,#5affed,#0572aa 42%,#091043 87%)}\n.lava .sky{background:radial-gradient(ellipse at 50% 42%,#ffbd47,#b42f25 36%,#300e33 77%)}\n.forest .bird{animation-name:leaf}.reef .bird{animation-name:dive}.lava .bird{animation-name:launch}\n@keyframes leaf{from{translate:-90% -90%;rotate:-45deg}55%{translate:20% -20%;rotate:25deg}}\n@keyframes dive{from{translate:0 145%;opacity:0}63%{translate:0 -36%;rotate:15deg}}\n@keyframes launch{from{scale:0;rotate:320deg}65%{scale:1.2}}\nmain{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;padding:calc(64px + env(safe-area-inset-top)) 12px calc(26px + env(safe-area-inset-bottom))}\n.art{display:block;width:min(97vw,64vh,760px);padding:0;flex:none}\n.skip{position:fixed;right:max(15px,env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));background:#130d4166;border:1px solid #fff6;border-radius:25px;padding:11px 19px;z-index:5}\nh1{font-size:clamp(24px,min(7.8vw,5.5vh),58px)}\n.rewards{max-width:min(540px,92vw);max-height:19vh;overflow:auto;overscroll-behavior:contain;position:relative;display:grid;justify-content:stretch;gap:6px;font-size:clamp(14px,2.1vh,20px);border-radius:18px}\n.rewards span{display:flex;align-items:center;justify-content:center;gap:10px;background:#10082869;padding:10px 16px;border:1px solid #fff3;border-radius:16px}\n.next{margin-top:clamp(14px,3vh,34px);width:min(86vw,340px);font-size:clamp(16px,2.6vh,21px);animation:up .35s both}\n.wait{visibility:hidden}\n.milestone:before{content:\"\";position:absolute;inset:10% 21%;border:4px solid #fff2ac;border-radius:50%;animation:halo 1.2s .48s 2 both}\n@keyframes halo{0%{scale:.1;opacity:0}32%{opacity:.9}100%{scale:2.2;opacity:0}}\n.movie{position:fixed;inset:0;pointer-events:none;display:grid;place-items:center;background:radial-gradient(circle,#683ba4,#170c3d);animation:out 1.5s both;z-index:3}\n.movie svg{position:absolute;width:min(62vw,46vh);height:auto;filter:drop-shadow(0 0 25px #ffcf644f);animation:launch 1.14s both}\n.movie .pair{width:min(39vw,38vh);left:50%;top:50%;translate:-96% -50%;animation:meet 1s both}\n.movie .mate{translate:-4% -50%;animation-name:join;filter:hue-rotate(60deg)}\n@keyframes meet{from{transform:translate(-130%,60%) rotate(-40deg)}}\n@keyframes join{from{transform:translate(130%,60%) rotate(40deg)}}\n@keyframes out{70%{opacity:1}100%{opacity:0;visibility:hidden}}\n.movie .crown{animation:curtain 1s both}\n.legend .bird{animation:transformGold 2.5s both}\n@keyframes transformGold{0%,45%{scale:.2;filter:brightness(4)}75%{scale:1.16;filter:brightness(1.3)}100%{filter:sepia(1) saturate(3.5) drop-shadow(0 0 6px gold)}}\n@media(max-height:710px){.art{width:min(94vw,51vh)}main{padding-top:50px}.next{padding:11px}.rewards{max-height:16vh}}\n@media(max-height:490px) and (orientation:landscape){main{display:grid;grid-template-columns:45% 50%;align-content:center;justify-items:center;padding:48px 12px 20px}.art{grid-row:1/4;width:min(46vw,80vh)}.rewards{max-height:30vh}h1{margin-bottom:6px}}\n@media(prefers-reduced-motion:reduce){.movie,.milestone:before{display:none}*{animation:none!important;transition:none!important}}\ndialog.scene{overflow-x:hidden;scrollbar-width:none}\n.scene:focus{outline:none}\n.rewards{scrollbar-width:thin;scrollbar-color:#ffffff96 transparent}\n.rewards:empty{overflow:hidden}\n.art{border-radius:45%;outline-offset:0}\n.art:focus-visible{outline:2px dashed #fff8}\nmain{overflow:hidden}\n@media(prefers-reduced-motion:reduce){.legend .bird{filter:sepia(1) saturate(4)}}\nmain:focus{outline:none}\n.milestone{overflow:visible}.milestone:before{pointer-events:none}.scene:has(.movie) .art{animation:up .4s 1s both}.scene:has(.movie) .seal,.scene:has(.movie) .stretch{animation-delay:1.2s}.scene:has(.movie) .ribbon,.scene:has(.movie) .gem,.scene:has(.movie) h1{animation-delay:1.68s}.scene:has(.movie):not(.legend) .art .bird{animation-delay:1s}";
const paths={orbit:'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M6 12Q-5 25 13 15T18 8',ice:'M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M18 19l-1-4 4-2',gold:'M3 7l4 4 5-7 5 7 4-4-2 11H5L3 7ZM6 21h12',sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6M16 15l6-6',full:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',again:'M4 11a8 8 0 1 1 2 7M4 4v7h7',open:'M7 10V7a5 5 0 0 1 10 0M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 14v3',down:'M6 9l6 6 6-6',compare:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M12 4v16'}
const icon=(name,s=21)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>'
const wing='<path fill="#029aae" d="M-66 14C-100 44-148 6-160-21Q-168-42-148-34L-97-13Z"/><path fill="#16d4c5" d="M-63 21C-115 36-158-23-163-50Q-167-72-144-58Q-112-35-83-41Z"/><path fill="#5df2da" d="M-162-47Q-166-72-144-58Q-112-35-83-41L-91-27Q-134-32-162-47"/>'
function papi(mood=''){return `<svg class="bird ${mood}" viewBox="-185 -170 370 340" overflow="visible">
<defs><linearGradient id="body" x2="0" y2="1"><stop stop-color="#40e6cd"/><stop offset=".6" stop-color="#04c6be"/><stop offset="1" stop-color="#0096ab"/></linearGradient><linearGradient id="bill" x2="0" y2="1"><stop stop-color="#ffe458"/><stop offset="1" stop-color="#ff9822"/></linearGradient></defs>
<g class="fly"><g class="left">${wing}</g><g transform="scale(-1 1)"><g class="right">${wing}</g></g>
<g class="feet" fill="#ffad24" stroke="#e98420" stroke-width="4"><rect x="-59" y="94" width="43" height="36" rx="18" transform="rotate(-14 -40 110)"/><rect x="16" y="94" width="43" height="36" rx="18" transform="rotate(14 40 110)"/></g>
<path d="M-86 9Q-87-59 0-59T86 9L80 61C75 147-75 147-80 61Z" fill="url(#body)"/>
<ellipse cy="65" rx="57" ry="46" fill="#82f5d8"/><path fill="#ffa723" d="M-62 30Q0 87 62 30L60 43Q0 102-60 43Z"/><circle cy="72" r="23" fill="#ffb021" stroke="#ffe964" stroke-width="6"/><path fill="white" d="M-3 56L-13 75H-2L-6 89L14 67H3L8 56Z"/>
<g class="head"><g class="crest"><path d="M-20-82Q-78-154-22-124L-10-115Q-10-179 13-150Q25-141 12-115Q60-153 43-119L16-79Z" fill="#5126ba"/><path d="M-8-134Q2-170 13-145L7-114Z" fill="#b898ff"/></g>
<path fill="url(#body)" d="M-103 1C-103-75-54-101 0-101S103-75 103 1C103 88-103 88-103 1"/>
<path d="M-72-54Q-55-78-22-82" stroke="#87ffe3" fill="none" stroke-width="9" stroke-linecap="round"/>
<path fill="#66f2d7" d="M0-33C-86-102-126 46-33 46H33C126 46 86-102 0-33"/>
${[1,-1].map(s=>`<g transform="scale(${s} 1)"><ellipse cx="-70" cy="22" rx="13" ry="7" fill="#ff9698"/><path d="M-61-51Q-46-63-30-56" fill="none" stroke="#253054" stroke-width="8" stroke-linecap="round"/><g class="eye"><ellipse cx="-36" cy="-4" rx="32" ry="36" fill="white"/><ellipse cx="-30" cy="-2" rx="21" ry="26" fill="#192349"/><circle cx="-36" cy="-13" r="8" fill="white"/><circle cx="-23" cy="6" r="4" fill="#b5eaff"/></g></g>`).join('')}
<g class="mouth"><path d="M-25 20Q0 88 25 20Z" fill="#fc8126"/><path d="M-19 22Q0 74 19 22" fill="#591d49"/><path d="M-11 41Q0 30 11 41Q0 55-11 41" fill="#ff6975"/></g><path d="M-28 19C-28-3 28-3 28 19Q0 30-28 19" fill="url(#bill)"/><path stroke="#fff6a4" stroke-width="5" stroke-linecap="round" d="M-13 12L-7 10"/></g></g></svg>`}

function sparkle(x,y,r,delay=0){return '<path class="spark" style="animation-delay:-'+delay+'s" transform="translate('+x+' '+y+')" d="M0 -'+r+' Q1 -1 '+r+' 0 Q1 1 0 '+r+' Q-1 1 -'+r+' 0 Q-1 -1 0 -'+r+'" fill="#fff9c0"/>'}
function crest(){
const ice=theme===1,red=theme===2,light=ice?'#edffff':'#fff9a0',mid=ice?'#83ebff':'#ffcf36',dark=ice?'#328cc8':'#ef8320',edge=ice?'#245399':'#ae490b'
const feather=ice?'<path d="M247 339L173 321 64 179 208 208Z M245 349L133 342 73 277 205 287Z M258 367L171 389 127 350Z" fill="url(#rim)" stroke="#c4ffff" stroke-width="5"/><path fill="#fff8" d="M64 179L220 290 208 208ZM73 277L190 328 205 287Z"/>':red?Array.from({length:7},(_,i)=>'<g transform="translate('+(178-72*Math.sin(i*.49))+' '+(395-i*38)+') rotate('+(i*19-63)+')"><path d="M0 0 Q-55 0 -51 -62 Q3 -50 0 0M0 0Q-2 -53 43 -73Q60 -17 0 0" fill="url(#rim)" stroke="'+edge+'" stroke-width="1"/></g>').join(''):'<path d="M247 226C144 228 104 177 39 157Q55 227 111 248L76 244Q88 299 143 312L115 314Q142 371 239 358Z" fill="url(#rim)" stroke="'+edge+'" stroke-width="8" stroke-linejoin="round"/><path d="M45 164Q133 213 239 233L230 271Q94 271 45 164M84 252Q167 283 230 282L228 313Q112 308 84 252M125 319Q184 332 231 323L235 347Q153 351 125 319" fill="url(#feather)"/><path d="M50 171Q123 229 217 238M93 261Q148 286 217 290M140 326Q177 338 218 333" fill="none" stroke="'+light+'" stroke-width="6" stroke-linecap="round"/>'
const wings='<g class="stretch">'+feather+'</g>'
const ring=ice?'<polygon points="350,147 452,186 500,296 454,406 350,442 246,406 200,296 248,186" fill="url(#rim)" stroke="#cdffff" stroke-width="5"/>':''
return `<svg class="crestArt" viewBox="0 0 700 507" aria-hidden="true">
<defs>
<linearGradient id="rim" x2=".25" y2="1"><stop stop-color="${light}"/><stop offset=".3" stop-color="${mid}"/><stop offset=".5" stop-color="${dark}"/><stop offset=".68" stop-color="${mid}"/><stop offset=".85" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<linearGradient id="feather" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".56" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<radialGradient id="gem" cx=".45" cy=".18" r=".9"><stop stop-color="${['#ad81ff','#39dbff','#ff816a','#b2ff64','#70ffff','#ffb641'][theme]}"/><stop offset=".72" stop-color="${['#6021ce','#1761e3','#d01447','#039855','#0685cf','#ec4022'][theme]}"/><stop offset="1" stop-color="${['#33067f','#11359b','#8f0835','#015348','#083797','#8a1735'][theme]}"/></radialGradient>
<clipPath id="disk"><circle cx="350" cy="292" r="110"/></clipPath>
</defs>
${wings}<g transform="translate(700 0) scale(-1 1)">${wings}</g>
<g class="seal">${ring}<circle cx="350" cy="302" r="136" fill="${edge}"/><circle cx="350" cy="292" r="134" fill="url(#rim)" stroke="${light}" stroke-width="5"/>
<circle cx="350" cy="292" r="113" fill="url(#gem)" stroke="${edge}" stroke-width="6"/>
<circle cx="350" cy="292" r="105" stroke="white" stroke-opacity=".35" fill="none" stroke-dasharray="3 10" stroke-width="4"/>
<path d="M253 268Q280 152 414 208Q465 242 443 266Q351 218 253 268" fill="#fff2"/>
<g class="gem" text-anchor="middle" font-weight="1000" font-size="134" stroke-linejoin="round" letter-spacing="-6"><text x="347" y="345" stroke="#1b104d80" stroke-width="10" fill="#1b104d80">${num}</text><text x="347" y="335" fill="white" stroke="white" stroke-width="6">${num}</text></g>
<g clip-path="url(#disk)"><path class="shine" d="M355 150h55L310 438h-55Z" fill="#fff5"/></g>
</g>
<g class="ribbon" stroke-linejoin="round"><path fill="${dark}" stroke="${edge}" stroke-width="5" d="M219 372L117 357 141 405 111 439 221 452 263 420H437L479 452 589 439 559 405 583 357 481 372Z"/>
<path fill="${edge}" d="M171 420L221 451 234 409H466L479 451 529 420Z"/>
<path fill="url(#feather)" stroke="${edge}" stroke-width="6" d="M168 354Q350 333 532 354L526 424Q350 409 174 424Z"/>
<path fill="none" stroke="${light}" stroke-width="5" d="M172 357Q350 337 528 357"/>
<text x="350" y="398" font-size="32" letter-spacing="1" stroke-width="1.65" stroke="var(--dark)" fill="var(--dark)" text-anchor="middle">SEVİYE ATLADIN!</text></g>
${sparkle(226,207,23)+sparkle(485,293,21,1)+sparkle(167,129,16,1.5)+sparkle(522,113,24,.8)+sparkle(330,426,14,1.3)+sparkle(85,342,15,1.8)}
</svg>`}


 const num=to,theme=[0,3,4,0,1,5,2,3,4,0,5,1,3,2,4,5,0,3,1,5,2,4,1,0,3,5,4,2,0,3,1,4,5,1,2,0,3,4,5,2][to-1]??to%6;
 const big=to%5===0, movie=to%10===0&&!reduced;
 el.id='dmLevelUp';if(!preview)el.dataset.level=String(to);
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
 el.append(host);
 const sword='<path d="M-6 32V-53L0-68L6-53V32" fill="#efffff"/><path d="M0-59L6-53V30H0" fill="#73dfff"/><path stroke="#ffcb32" stroke-width="9" d="M-20 29H20M0 29V58"/>';
 const intro=to===30?papi('pair')+papi('pair mate').replaceAll('body','mateBody').replaceAll('bill','mateBill'):
 '<svg class="'+(to===40?'crown':'')+'" viewBox="-85 -85 170 170">'+(to===10?'<circle r="66" fill="#25115e" stroke="#ffc145" stroke-width="9"/><path fill="#fffcd8" d="M0-53L9-9L53 0L9 9L0 53L-9 9L-53 0L-9-9Z"/><path fill="#ff545c" d="M43-43L8 8L-8-8Z"/><path fill="#5ff" d="M-43 43L8 8L-8-8Z"/>':to===20?'<g transform="rotate(44)">'+sword+'</g><g transform="rotate(-44)">'+sword+'</g>':'<path fill="#ffbf21" stroke="#fff593" stroke-width="6" d="M-47 33L-65-40L-26-14L0-61L26-14L65-40L47 33ZM-48 48H48"/><path fill="#ef3665" d="M0-20L13 0L0 17L-13 0Z"/>')+'</svg>';
 root.innerHTML='<style>'+skin+'</style><dialog aria-label="Seviye atladın! '+to+'. seviye, '+info.name+'" class="scene '+['orbit','ice','gold','forest','reef','lava'][theme]+(to===40?' legend':'')+'"><div id="land" aria-hidden="true">'+decor()+'</div><canvas aria-hidden="true"></canvas><main tabindex="-1" autofocus><button class="art '+(big?'milestone':'')+'" aria-label="Seviye '+to+'. Kazanımları göster">'+papi()+crest()+'</button><h1>'+info.name+'</h1><div class="rewards" aria-live="polite"></div><button class="next wait" disabled>Yolculuğa devam et</button></main>'+(movie?'<div class="movie" aria-hidden="true">'+intro+'</div>':'')+'<button class="skip" aria-label="Kutlamayı geç">Geç</button></dialog>';
 const dialog=root.querySelector('dialog'),main=root.querySelector('main'),cards=root.querySelector('.rewards'),nextButton=root.querySelector('.next');
 document.body.append(el);
 if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
 main.focus({preventScroll:true});
 let start=performance.now()+(movie?960:0),burst=false,pieces=[],stopped=false;

function decor(){
const galaxy=`<defs><radialGradient id="planet" cx=".72" cy=".18" r=".8"><stop stop-color="#dbb0ff"/><stop offset=".28" stop-color="#a35bfa"/><stop offset=".78" stop-color="#532bcc"/><stop offset="1" stop-color="#36118c"/></radialGradient><linearGradient id="floor" x2="0" y2="1"><stop stop-color="#864dee"/><stop offset="1" stop-color="#130e43"/></linearGradient></defs>
<g transform="translate(180 214) rotate(-30)" opacity=".9"><ellipse rx="111" ry="21" stroke="#cc98ff" fill="none" stroke-width="13"/><circle r="65" fill="url(#planet)"/><path d="M-111 0A111 21 0 0 0 111 0" fill="none" stroke="#cf9afe" stroke-width="13"/></g>
<circle cx="1241" cy="370" r="48" fill="url(#planet)"/><circle cx="1165" cy="260" r="12" fill="#ffad66"/>
<path d="M0 686Q147 657 265 762T674 887H0M1400 591Q1228 640 1130 781T716 878H1400" fill="url(#floor)" opacity=".44"/>`
const snow=[0,1].map(j=>'<g transform="translate('+1400*j+' 0) scale('+(1-2*j)+' 1)"><path d="M0 257L263 510 354 436 692 863H0" fill="#306cc0"/><path fill="#90dafa" d="M0 257L263 510 0 423M354 436L440 584 326 531 255 557"/><path fill="#124594" d="M354 436L440 584 692 863 326 732"/><path d="M0 723L139 340 490 850H0" fill="#4faff4"/><path d="M139 340L490 850 206 765" fill="#1a53a2"/><path d="M139 340L256 511 186 482 164 552 108 483 66 528" fill="white"/><path d="M0 648 Q173 709 520 795T700 870H0" fill="#083274"/></g>').join('')
const royal=[0,1].map(j=>'<g transform="translate('+1400*j+' 0) scale('+(1-2*j)+' 1)"><path d="M180 0L370 840H950L220 0" fill="#fff8bd1c"/><path d="M0 0H510Q373 278 98 333Q176 515 226 850H0" fill="#8a0f39" stroke="#ffbd4899" stroke-width="8"/>'+Array.from({length:6},(_,i)=>'<path d="M'+(80*i)+' 0Q'+(47*i)+' 250 80 330L'+(30*i)+' 850" fill="none" stroke="#f9364933" stroke-width="32"/>').join('')+'<path d="M0 336L105 310L110 342L0 370" fill="#f2a432"/></g>').join('')
const shore=[
'<path fill="#073439" d="M0 0H170Q55 260 142 560L324 850H0Z"/><path fill="#0e6754" d="M0 0H480Q490 84 345 76Q302 205 174 158Q125 267 0 232Z"/><path fill="#14916a" d="M0 0H354Q286 102 200 58Q82 180 0 135Z"/><path d="M0 574Q134 539 256 715Q511 700 615 850H0Z" fill="#042d37"/><g fill="#47cb84"><path d="M186 760Q36 756 28 636Q156 641 186 760M190 761Q135 649 233 588Q275 670 190 761M202 770Q288 657 367 709Q316 785 202 770"/></g>',
'<path d="M40 0H210L640 780ZM270 0H341L719 685Z" fill="#abfffb22"/><path d="M0 648Q200 592 374 796L690 850H0" fill="#064173"/><g stroke="#ff859b" stroke-width="27" stroke-linecap="round" fill="none"><path d="M148 812Q79 657 143 481M119 655Q48 625 42 569M115 709Q254 655 224 564M128 555Q187 538 185 492"/></g><path fill="#102862" d="M0 721Q180 690 377 808L700 850H0"/><path d="M245 779Q163 748 186 693Q221 680 246 731Q234 642 276 670Q314 686 278 740Q360 680 361 733Q337 791 245 779" fill="#ffbc71"/>',
'<circle cx="190" cy="228" r="112" fill="#ffcf7266"/><path fill="#8f2539" d="M0 425L213 320L315 328L695 850H0"/><path fill="#ff7731" d="M0 425L213 320L315 328L446 508L301 394L274 456L259 358L111 492L166 379Z"/><path fill="#ffdf6a" d="M170 340L213 320L315 328L369 400L301 368L275 395L242 344L187 379Z"/><path d="M0 455L216 647L315 570L608 850H0" fill="#421534"/><path fill="#e84824" d="M0 481L208 676L326 613L196 730Z"/><path fill="#220e2d" d="M0 591L148 782L353 729L706 850H0"/>'
];
const landscape=theme<3?'':[0,1].map(j=>'<g transform="translate('+1400*j+' 0) scale('+(1-2*j)+' 1)">'+shore[theme-3]+'</g>').join('');

return '<div class="sky"></div><div class="rays"></div><svg class="sceneBg" viewBox="0 0 1400 850" preserveAspectRatio="none">'+[galaxy,snow,royal,landscape,landscape,landscape][theme]+'</svg>'
}
const cv=root.querySelector('canvas'),g=cv.getContext('2d')
let W,H,stars=[],frame
function resize(){
 let d=Math.min(devicePixelRatio,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)
 stars=Array.from({length:Math.min(175,W/5)},()=>[Math.random()*W,Math.random()*H,Math.random()*2.3+.55,Math.random()*10])
}
function boom(){
 const rect=main.querySelector('.art').getBoundingClientRect()
 const colors=[['#fe91fc','#74efff','#ffde53','#ffffff'],['#b6ffff','#71afff','#fff','#94d5ff'],['#ffdd72','#fe7a60','#fff5c0','#fff'],['#afff44','#93fff9','#ffda65','#f5ffe4'],['#48fffc','#ff8795','#fff','#ffec6e'],['#ff5f32','#ffcc62','#fff','#ffa223']][theme]
 pieces=Array.from({length:big?170:82},(_,i)=>{let angle=Math.random()*6.28,v=(.24+Math.random()*.77)*Math.min(W*.8,H*.92)
 return {x:rect.left+rect.width/2,y:rect.top+rect.height*.57,vx:v*Math.cos(angle),vy:v*Math.sin(angle)-155,r:Math.random()*5+3,col:colors[i%4]}})
}
function draw(t){
 let elapsed=(t-start)/1000
 if(stopped||!el.isConnected)return;g.clearRect(0,0,W,H)
 for(let [x,y,r,a] of stars){
  if(theme===1)y=(y+(t/1000)*(18+r*12))%H
  if(theme>=2)y=H-((y+(t/1000)*(20+r*10))%H)
  g.globalAlpha=.53+.36*Math.sin(a+t/690)
  g.fillStyle=['white','white','#ffdc65','#edff76','#fff','#ffb036'][theme]
  if(theme===4){g.strokeStyle='#9effff';g.lineWidth=1.6;g.beginPath();g.arc(x+14*Math.sin(t/800+a),y,3*r,0,6.29);g.stroke();continue}
  if(theme===3){x+=28*Math.sin(a+t/630);r*=1.7}
  if(theme===5){g.fillRect(x+10*Math.cos(t/460+a),y,r,4*r);continue}
  if(r>2.3&&theme!==1){g.font='19px system-ui';g.fillText('✦',x,y)}else{g.beginPath();g.arc(x,y,r,0,6.29);g.fill()}
 }
 if(theme===0&&!reduced){for(let i=0;i<3;i++){
 let k=((t/1000+i*2.3)%6)/1.5
 if(k>1)continue
 let x=W*(.36+i*.37)-k*W*.42,y=k*H*.42;
 let ray=g.createLinearGradient(x,y,x+140,y-65);ray.addColorStop(0,'white');ray.addColorStop(1,'#ffffff00');g.strokeStyle=ray;g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+140,y-65);g.stroke()}}
 if(!reduced&&elapsed>.77&&!burst){burst=true;boom()}
 let f=elapsed-.77
 if(f>=0&&f<2.8)for(let p of pieces){
 let x=p.x+p.vx*(1-Math.exp(-1.6*f))/.99,y=p.y+p.vy*f+360*f*f
 g.save();g.globalAlpha=Math.min(1,(2.8-f)*2);g.translate(x,y);g.rotate(f*p.r);g.fillStyle=p.col;g.fillRect(-p.r/2,-p.r,p.r,p.r*2*Math.cos(f*7));g.restore()
 }
 if(!stopped&&elapsed<12&&!reduced)frame=requestAnimationFrame(draw)
}
 const takeEnergy=()=>{
  if(preview||levelEnergy?.level!==to)return null;
  const reward=levelEnergy;levelEnergy=null;return reward;
 };
 const stop=()=>{
  stopped=true;cancelAnimationFrame(frame);window.removeEventListener('resize',resize);
  timers.forEach(clearTimeout);observer.disconnect();dialog.close?.();
 };
 const observer=new MutationObserver(()=>{if(!el.isConnected)stop()});
 observer.observe(document.body,{childList:true});
 const close=()=>{
  if(!el.isConnected)return;
  takeEnergy();stop();el.remove();
  resumeAt=performance.now()+350;
  if(!preview&&[5,10,20,30,40].includes(to))milestone=to;
  prior?.focus?.({preventScroll:true});
 };
 dialog.oncancel=e=>{e.preventDefault();close()};
 root.querySelector('.skip').onclick=close;
 nextButton.onclick=()=>{
  nextButton.disabled=true;
  const deadline=performance.now()+1500;
  const advance=()=>{
   if(stopped)return;
   const reward=takeEnergy();
   if(reward){stop();playLevelEnergy(el,reward,close,later,reduced);return}
   if(!preview&&busy&&performance.now()<deadline)later(advance,100);else close();
  };
  advance();
 };
 let started=false;
 function reveal(){
  if(started||stopped)return;
  started=true;
  const finish=()=>{nextButton.disabled=false;nextButton.classList.remove('wait')};
  if(!unlocked.length)finish();
  unlocked.forEach(({level,benefit},i)=>{
   const add=()=>{
    const row=document.createElement('span');row.innerHTML=icon('open')+'<b></b>';
    row.lastChild.textContent=(to-from>1?level+'. seviye · ':'')+benefit;
    cards.append(row);cards.scrollTop=cards.scrollHeight;
    if(i<4&&!reduced)levelSound('unlock');
    if(i===unlocked.length-1)finish();
   };
   if(reduced)add();else later(add,i*Math.min(390,2200/unlocked.length));
  });
 }
 const art=main.querySelector('.art');
 art.onclick=()=>{root.querySelector('.movie')?.remove();reveal()};
 if(g&&!reduced){resize();window.addEventListener('resize',resize);frame=requestAnimationFrame(draw)}
 levelSound('fly');
 if(reduced)reveal();else{
  if(big)later(()=>levelSound('fly'),movie?1020:510);
  later(()=>levelSound('number'),movie?1790:830);
  later(reveal,movie?2300:1260);
 }
}
function chestReward(gold){
 if(window.dmJourney26 && !window.dmTeacherPortalMode && Number(gold)>0)return window.dmJourney26.chest(Number(gold));
 document.getElementById('dmChestReward')?.remove();
 const el=document.createElement('div');el.id='dmChestReward';el.className='dm-progress-overlay dm-chest-reward';
 el.innerHTML='<section class="dm-progress-sheet" role="dialog" aria-modal="true" aria-labelledby="dmChestRewardTitle"><div class="dm-chest-rays" aria-hidden="true">✦ ✨ ✦</div><div class="dm-chest-prize" aria-hidden="true">🧰</div><h2 id="dmChestRewardTitle">Sandığın açıldı!</h2><p class="dm-chest-gold"></p><p>Ödülün hesabına eklendi.</p><button class="dm-level-continue">Harika!</button></section>';
 el.querySelector('.dm-chest-gold').textContent='+'+Number(gold||0).toLocaleString('tr-TR')+' altın';
 const prior=document.activeElement,close=()=>{el.remove();prior?.focus?.();};el.querySelector('button').onclick=close;dialogKeys(el,close);document.body.append(el);el.querySelector('button').focus();
 setTimeout(()=>{if(el.isConnected){el.classList.add('is-open');el.querySelector('.dm-chest-prize').textContent='🪙';}},400);
}
async function chests(){await window.dmActiveTime?.flush?.();const timeChests=window.dmActiveTime?.unclaimed?.()||[];if(!timeChests.length&&!requireFeature('sandik'))return;await refresh(true);const el=document.createElement('div');el.className='dm-progress-overlay';el.id='dmChestPanel';el.innerHTML='<section class="dm-progress-sheet" role="dialog" aria-modal="true" aria-labelledby="dmChestTitle"><button class="dm-progress-close" aria-label="Kapat">×</button><header class="mp-chest-hero">'+(window.dmStudentIntroPapi?.('saskin')||'')+'<div><h2 id="dmChestTitle">Hazine Sandıklarım</h2><p>İlerle, keşfet, hazineni aç!</p></div></header><p class="mp-chest-note">Her sandık bir kez açılır. Seviyen ve parkur ilerlemen birlikte değerlendirilir.</p>'+C.chests.map(c=>{const state=status?.chests?.[c.id];return '<article class="dm-chest-row mp-chest-'+c.id+'" data-state="'+(state||'locked')+'"><img class="mp-chest-art" src="journey26/chest.webp" alt=""><div><b>'+c.name+'</b><span class="mp-chest-gold"><i class="ap-resource ap-gold" aria-hidden="true"></i>'+c.gold+' Altın</span><small>Seviye '+c.level+' · '+({bronze:'Ana parkurda ilk 3 durak',silver:'Ana parkurun yarısı',gold:'İlk 2 parkur tamam',crystal:'İlk 3 parkur tamam',legend:'Tüm parkurlar tamam'}[c.id])+'</small></div><button data-chest="'+c.id+'" '+(state==='ready'?'':'disabled')+'>'+(state==='claimed'?'Alındı':state==='ready'?'Aç':'Kilitli')+'</button></article>';}).join('')+'<div data-time-chest-list></div></section>';document.body.append(el);const close=()=>el.remove();const renderTime=()=>{const box=el.querySelector('[data-time-chest-list]');if(!box)return;box.replaceChildren();const ids=window.dmActiveTime?.unclaimed?.()||[];if(ids.length){const h=document.createElement('h3');h.textContent='Aktif süre sandıkları';box.append(h);}for(const index of ids){const row=document.createElement('article');row.className='dm-chest-row';const label=document.createElement('b');label.textContent='🎁 '+index+'. süre sandığı · 100 aktif dakika';const b=document.createElement('button');b.textContent='Aç';b.onclick=()=>window.dmActiveTime.openChest(index);row.append(label,b);box.append(row);}};renderTime();const updateTime=()=>{if(!el.isConnected){document.removeEventListener('dm:time',updateTime);return;}renderTime();};document.addEventListener('dm:time',updateTime);el.querySelector('.dm-progress-close').onclick=close;dialogKeys(el,close);el.querySelectorAll('[data-chest]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await sync();const d=await api('seviyeSandikAc',{sandik:b.dataset.chest});if(d.yo){Object.assign(yo,d.yo);window.yoKaydet?.();window.yoGoster?.();}chestReward(d.gold);status=null;lastRefresh=0;await refresh(true);b.textContent='Alındı';b.closest('.dm-chest-row').dataset.state='claimed';}catch(e){toast(e.message);b.disabled=false;}});el.querySelector('button').focus();}
window.maLigSiralama=function(){const liste=leagueData.map(o=>({ad:o.name,sinif:String(o.class||''),puan:0,xp:o.xp,sira:o.rank,kod:o.league,benMi:o.name.toLowerCase()===who().toLowerCase()}));return {liste,harita:Object.fromEntries(liste.map(x=>[x.ad.toLowerCase(),x]))};};
document.addEventListener('dm:kisisel-bilgiler',()=>{status=null;lastRefresh=0;refresh(true);});
document.addEventListener('dm:starting-placement-complete',()=>refresh(true));
window.addEventListener('dm:plan',()=>{status=null;accessOwner='';paint();refresh(true);});
window.dmProgression={achievements:()=>{if(!ready()||classroom())return;const l=level();window.dmJourney26?.gallery(badges(l),l)},paint,allowed,require:requireFeature,level,earlyAccess,levelLock,itemAllowed,refresh,chests,status:()=>status,statusFor:owner=>owner&&accessOwner===owner?status:null,parkur:()=>true,quota:()=>0,sync,previewAnimation:()=>celebrate(Math.max(0,level()-1),level(),true)};
window.dolapSandikAc=window.bcSandikAc=window.sandikTorenAc=chests;
/* Uygulamanın kendiliğinden açtığı Medu Akış: kilitliyse uyarı göstermeden Parkur'da kal */
window.dmOtomatikAkisAc=function(parkuraDon){if(!student()||allowed('akis'))return window.meduAkisAc?.();if(!status)refresh(true);if(parkuraDon)window.dunyaAc?.();};
const progressOpen=()=>{const b=document.getElementById('dmLevelBadge');if(b)b.onclick=panel;window.dmProgressPanel=Object.assign(window.dmProgressPanel||{},{open:panel});};
const originalFetch=window.fetch;window.fetch=async function(url,opt){const owner=who(),r=await originalFetch.apply(this,arguments);if(opt?.body&&typeof opt.body==='string'&&opt.body.includes('"dersTestSonucKaydet"')&&r.ok){r.clone().json().then(d=>{if(owner!==who())return;if(d.eklenenEnerji>0){window.headerEnerjiGoster?.(d.enerjiKalan,d.enerjiMax);toast('📘 İlk başarılı ders: +'+d.eklenenEnerji+' enerji');}refresh(true);}).catch(()=>{});}return r;};
const gamePlaying=()=>document.documentElement.classList.contains('dm-game-playing');
setInterval(()=>{if(document.hidden||gamePlaying())return;install();progressOpen();const name=ready()?who():'';if(name!==actor){leagueData=[];document.getElementById('dmLevelUp')?.remove();document.getElementById('dmChestPanel')?.remove();actor=name;status=null;lastRefresh=0;baseline=name?level():0;pending=null;milestone=null;resumeAt=0;levelEnergy=null;energyChecked=0;}const key=[name,level(),status?.feed,JSON.stringify(status?.lessons||{}),!!window.dmPapiTour?.preview()].join('|');if(key!==paintKey){paintKey=key;queuePaint();}if(!name)return;refresh();const now=level();if([5,10,14].includes(now)){const k='dm_store_hint:'+actor+':'+now;if(!localStorage.getItem(k)){localStorage.setItem(k,'1');toast('🪙 Altınların birikiyor! Mağazadaki başlangıç ürünlerini şimdi keşfedebilirsin.');}}if(now>baseline){pending={from:pending?.from??baseline,to:now};baseline=now;refresh(true);}if((pending||milestone)&&!document.getElementById('bdRozetKutlama')&&!window.dmGraduationBusy?.()&&!legendsActive()&&performance.now()>=resumeAt&&!window.dmPapiJourney?.active?.()&&!window.dmPapiNotices?.blocked()&&!document.hidden&&!document.getElementById('dmLevelUp')&&!Array.from(document.querySelectorAll('#genelSonucOverlay,#dmGoalAnnouncement,#dmWeeklyPanel')).some(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')){
 // Consume only when the previous ceremony has left the DOM. Keep later XP queued.
 const avatar=milestone, p=pending, account=actor;
 const kind=avatar?'avatar':'level';
 const clear=()=>{if(avatar)milestone=null;else pending=null};
 window.dmScreens.offer(kind,kind,()=>{
  if(legendsActive()||performance.now()<resumeAt)return;
  if(avatar){
   if(!window.dmLegendsOpen||window.dmLegendsOpen(avatar)===false)return;
   clear();
  }else{clear();celebrate(p.from,p.to)}
  return document.getElementById('dmLevelUp')||document.getElementById('dmLegendFrame');
 },clear,()=>actor===account&&(avatar?milestone===avatar:pending===p));
}},1000);
function queuePaint(){if(paintFrame||gamePlaying())return;paintFrame=requestAnimationFrame(()=>{paintFrame=0;if(gamePlaying())return;install();paint();progressOpen();});}
// Newly mounted controls need a gate once, not a full-document scan every 700 ms.
if(typeof MutationObserver==='function')new MutationObserver(records=>{if(gamePlaying())return;if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('button,[onclick],[data-dm-goals],[data-social]')||n.querySelector?.('button,[onclick],[data-dm-goals],[data-social]')))))queuePaint();}).observe(document.getElementById('panel-alani')||document.body,{childList:true,subtree:true});
if(typeof MutationObserver==='function'){let playing=gamePlaying();new MutationObserver(()=>{const now=gamePlaying();if(playing&&!now)queuePaint();playing=now;}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});}
for(const event of ['dm:login','dm:state','visibilitychange'])document.addEventListener(event,()=>{paintKey='';if(!document.hidden)queuePaint();});
install();paint();progressOpen();
})();
