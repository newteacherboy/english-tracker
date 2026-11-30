/* Papi tanıtımları.
   1) İlk tanıtım: yeni hesaplarda yol ve karakter (cinsiyet) seçiminden sonra bir kez;
      altı ana sekmeyi üç adımda tanıtır.
   2) Ortak tur motoru (window.dmPapiIntro.run): papi-sayfa-turlari.js sayfa turlarını
      bununla çalıştırır. Adım, hedefi ışıkla gösterir; hedef yoksa ortada kart açar.
   Ekonomiye ve sunucuya dokunmaz. Tetikleyici: index.html karakter seçimi
   "dm:first-character-chosen" / "dm:first-character-skipped". */
(()=>{'use strict';
if(window.dmPapiIntro)return;
const ROOT_ID='dmPapiTour';
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
const Y=()=>typeof yo!=='undefined'&&yo?yo:null;
const seenKey=o=>'dm_papi_tanitim_v1:'+o.toLowerCase();
const candidateKey=o=>'dm_papi_tanitim_aday:'+o.toLowerCase();
const store={
 get(k,s=localStorage){try{return s.getItem(k);}catch{return null;}},
 set(k,v,s=localStorage){try{s.setItem(k,v);}catch{}}
};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* Small synthesized cues: no external sound files, downloads or reward side effects. */
let audioCtx=null,activeVoices=[];
function soundAllowed(){
 try{return window.dmSoundEnabled!==false&&window.dmSesAcik!==false&&localStorage.getItem('dm_sound_muted')!=='1'&&localStorage.getItem('sesKapali')!=='1';}
 catch{return true;}
}
function cue(kind){
 if(!soundAllowed()||document.hidden)return;
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 try{
  if(!audioCtx)audioCtx=new C();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  if(audioCtx.state!=='running')return; // respect mobile autoplay restrictions
  activeVoices.forEach(v=>{try{v.stop();}catch{}});activeVoices=[];
  const notes=kind==='welcome'?[523,659,784]:kind==='finish'?[523,659,784,1047]:kind==='back'?[520,390]:kind==='select'?[660,880]:kind==='discovery'?[440,587,740]:[620,790];
  const t=audioCtx.currentTime;
  notes.forEach((hz,i)=>{
   const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),start=t+i*.065;
   osc.type=kind==='discovery'?'sine':'triangle';osc.frequency.setValueAtTime(hz,start);
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.035,start+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.145);
   osc.connect(gain).connect(audioCtx.destination);osc.start(start);osc.stop(start+.15);activeVoices.push(osc);
   osc.onended=()=>{activeVoices=activeVoices.filter(v=>v!==osc);osc.disconnect();gain.disconnect();};
  });
 }catch{} // audio must never block onboarding
}
function stepCue(step,i){return step.sound|| (i===0?'welcome':i===list.length-1?'finish':/Parkur|Oyunlar|Mağaza/.test(step.title||'')?'discovery':'next');}
const BLOCKERS='#dmRouteChoice,#dmCharacterBuilder,.ka-perde,#dmPlacementExam,#dmStartPlacement,#dmStartingChoice,#dmPlacementInvite,#dmEmailVerification,#dmEmailGuide,#bzPerde,#dmStoryLesson,#mlThemeList,.game-modal-overlay,.dc-fullscreen-overlay.active,#yoModal.acik,#genelSonucOverlay.acik,.sa-perde,.rt-profile-backdrop,#dmBagPage,#yardimModal[style*="flex"]';
function introSteps(){
 const school=Y()?.dmLearningPurpose==='school';
 return [
  {center:true,img:'papi-merhaba',title:'Papi ile Dijimedu’yu keşfet',sections:[
   ['Parkur',school?'Sınıfına ve ünitene göre durakları tamamla.':'İngilizce seviyene uygun temalarda ilerle.','Yeni kelimeleri dinle, soruları çöz, kaldığın yerden devam et.'],
   ['Oyunlar','Kelime Golü, Dalga Sörfü ve Sapan Fırtınası gibi oyunlarla İngilizceni pekiştir.','Oynadıkça uygun oyunlarda XP ve altın kazan.']
  ]},
  {center:true,img:'papi-merhaba',title:'Arkadaşlarınla yarış',sections:[
   ['Düello','Canlı Düello, Canlı Kelime Yarışı ve Sapan Düellosu’nda rakip bul.','Arkadaşına meydan oku veya Papi’ye karşı oyna.'],
   ['Takımım','Takım kur ya da bir takıma katıl.','Takım arkadaşlarınla görevleri tamamla ve takım yarışlarına katıl.']
  ]},
  {center:true,img:'papi-kutlama',title:'İlerlemeni takip et',sections:[
   ['Sıralamam','Ligler, Düello ve Takımlar sıralamalarına bak.','Liglerde haftalık ve açıldığında tüm zamanlar sıralamasını incele.'],
   ['Profil','Seviyeni, rozetlerini ve ilerlemeni gör, hesabını yönet.','İngilizce başlangıç seviyeni ölçmek istediğinde Seviye Testi’ni aç.']
  ],next:'Parkura dön',finishAction:'parkur'}
 ];
}

/* ---------- Ortak tur motoru ---------- */
let root=null,index=0,list=[],owner='',before=null,options={},serial=0;
function isOpen(){return !!root&&root.isConnected;}
// papi-flow.js holds other notices while a Papi tour is active.
if(window.dmPapiTour){const previous=window.dmPapiTour.active;window.dmPapiTour.active=()=>isOpen()||!!previous?.();}

function idle(){
 const o=who();
 if(!o||o.toLowerCase()==='teacher'||window.dmGuestMode)return false;
 if(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)return false;
 const y=Y();if(!y||(window.yoHazirMi&&!window.yoHazirMi()))return false;
 if(document.getElementById('panel-alani')?.style.display!=='block')return false;
 if(isOpen()||[...document.querySelectorAll(BLOCKERS)].some(visible))return false;
 return true;
}
function run(steps,opts={}){
 if(isOpen()||!who())return false;
 owner=who();list=steps;index=0;options=opts;before=document.activeElement;serial++;
 root=document.createElement('div');root.id=ROOT_ID;root.className='dm-intro';root.classList.toggle('dm-intro-overview',!!steps[0]?.sections);root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',opts.label||'Papi ile tanıtım');
 root.innerHTML='<div class="dm-intro-dim" data-intro-dim></div><div class="dm-intro-ring" data-intro-ring hidden></div><section class="dm-intro-card" data-intro-card aria-live="polite"></section>';
 document.body.append(root);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close('skip');}if(e.key==='Tab'){const f=[...root.querySelectorAll('button')];const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length]?.focus();}});
 addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place);
 show(0);
 return true;
}
function close(reason){
 if(!root)return;removeEventListener('resize',place);window.visualViewport?.removeEventListener('resize',place);
 activeVoices.forEach(v=>{try{v.stop();}catch{}});activeVoices=[];root.remove();root=null;serial++;
 const done=options.onClose;options={};
 try{done?.(reason);}catch(e){console.warn('[Papi tanıtım]',e);}
 if(!document.querySelector('.rt-profile-backdrop'))before?.focus?.({preventScroll:true});
}
function target(step){
 if(!step.target)return null;
 return [...document.querySelectorAll(step.target)].find(visible)||null;
}
async function show(i){
 if(!isOpen())return;
 if(who()!==owner)return close('owner');
 const mine=++serial;index=i;const step=list[i];
 root.classList.add('is-busy'); // Hide the previous card while this step gets ready.
 if(typeof step.before==='function'){try{await step.before();}catch(e){console.warn('[Papi tanıtım]',e);}if(mine!==serial||!isOpen())return;}
 if(step.target&&!step.center){
  // Wait briefly for the page to draw the section; skip quietly if it never appears.
  let el=null;for(let t=0;t<(step.waitMs??2400);t+=150){el=target(step);if(el)break;await wait(150);if(mine!==serial||!isOpen())return;}
  // Missing sections are dropped so the step counter stays accurate.
  if(!el&&step.optional!==false){list.splice(i,1);return i<list.length?show(i):finish(list[i-1]);}
  el?.scrollIntoView?.({block:'center',inline:'nearest'});await wait(260);if(mine!==serial||!isOpen())return;
 }
 root.classList.remove('is-busy');paint();cue(stepCue(step,i));
}
function next(i){
 const n=i+1;if(n>=list.length)return finish(list[i]);
 show(n);
}
function finish(step){
 const action=step?.finishAction;close('done');cue('finish');
 if(action==='parkur')window.dunyaAc?.();
 if(action==='start'){const go=[...document.querySelectorAll('.rt-start')].find(visible);if(go)go.click();else window.dunyaAc?.();}
}
function paint(){
 if(!isOpen())return;
 const step=list[index],card=root.querySelector('[data-intro-card]'),el=target(step),center=step.center||!el;
 root.classList.toggle('is-center',center);
 const shown=list.filter(s=>!s.noDots),pos=shown.indexOf(step);
 const dots=shown.map((s,i)=>'<i class="'+(s===step?'is-current':i<pos?'is-done':'')+'"></i>').join('');
 const counter=pos>=0?(pos+1)+' / '+shown.length:'';
 const last=index===list.length-1;
 const nextLabel=step.next||(last?'Tamam':'İleri');
 if(step.sections){
  card.innerHTML='<div class="dm-intro-overview-head"><img src="discovery-assets/'+step.img+'.webp" alt="" decoding="async"><div><small>Adım '+counter+'</small><h2>'+esc(step.title)+'</h2></div></div>'+
   '<div class="dm-intro-sections">'+step.sections.map(([label,...features])=>'<section><h3>'+esc(label)+'</h3><ul>'+features.map(feature=>'<li>'+esc(feature)+'</li>').join('')+'</ul></section>').join('')+'</div>'+
   '<div class="dm-intro-dots" aria-hidden="true">'+dots+'</div><button type="button" class="dm-intro-primary" data-intro-next>'+esc(nextLabel)+'</button><button type="button" class="dm-intro-link" data-intro-skip>Turu geç</button>';
 }else if(center){
  card.innerHTML=(step.img?'<img class="dm-intro-hero" src="discovery-assets/'+step.img+'.webp" alt="" decoding="async">':'')+
   '<h2>'+esc(step.title)+'</h2><p>'+esc(step.text)+'</p>'+(step.tip?'<span class="dm-intro-tip">'+esc(step.tip)+'</span>':'')+
   '<button type="button" class="dm-intro-primary" data-intro-next>'+esc(nextLabel)+'</button>'+
   '<button type="button" class="dm-intro-link" data-intro-skip>'+esc(step.secondary||'Geç')+'</button>'+
   (step.noDots?'':'<div class="dm-intro-dots" aria-hidden="true">'+dots+'</div>');
 }else{
  card.innerHTML='<div class="dm-intro-head"><img src="discovery-assets/papi-merhaba.webp" alt="" decoding="async"><div><small>'+counter+'</small><h2>'+esc(step.title)+'</h2></div></div>'+
   '<p>'+esc(step.text)+'</p>'+(step.tip?'<span class="dm-intro-tip">'+esc(step.tip)+'</span>':'')+
   '<div class="dm-intro-foot"><div class="dm-intro-dots" aria-hidden="true">'+dots+'</div><button type="button" class="dm-intro-link" data-intro-skip>Geç</button><button type="button" class="dm-intro-primary" data-intro-next>'+esc(nextLabel)+'</button></div>';
 }
 card.querySelector('[data-intro-next]').onclick=()=>{cue('select');next(index);};
 card.querySelector('[data-intro-skip]').onclick=()=>close('skip');
 place();
 card.querySelector('[data-intro-next]').focus({preventScroll:true});
}
function place(){
 if(!isOpen())return;
 const step=list[index],ring=root.querySelector('[data-intro-ring]'),card=root.querySelector('[data-intro-card]'),dim=root.querySelector('[data-intro-dim]'),el=target(step);
 card.style.top=card.style.bottom='';
 if(step.center||!el){ring.hidden=true;dim.hidden=false;return;}
 const r=el.getBoundingClientRect(),pad=6,vh=window.visualViewport?.height||innerHeight;
 ring.hidden=false;dim.hidden=true;
 Object.assign(ring.style,{left:(r.left-pad)+'px',top:(r.top-pad)+'px',width:(r.width+pad*2)+'px',height:(r.height+pad*2)+'px'});
 const nav=document.getElementById('bottomNavMobile'),navTop=visible(nav)?nav.getBoundingClientRect().top:vh;
 const above=vh-r.top+pad+14,below=r.bottom+pad+14;
 if(r.height>vh*.5)card.style.bottom=Math.max(12,vh-navTop+12)+'px';
 else if(r.top+r.height/2>vh/2)card.style.bottom=Math.max(12,above)+'px';
 else if(below+240<navTop)card.style.top=below+'px';
 else card.style.bottom=Math.max(12,vh-navTop+12)+'px';
}

/* ---------- İlk tanıtım: tetikleme ----------
   Yeni üye karakter cinsiyetini seçip kaydettiği (ya da "Sonra seçerim" dediği) anda açılır.
   Parkur seçimine bağlı değildir: yol üyelikte belirlenir. Bekleyen tanıtım cihaza kalıcı
   yazılır; uygulama kapanıp açılsa da kaçmaz. Tanıtım açıkken papi-flow.js diğer tüm
   bildirimlerin ilk oturumda açılmasını önler. */
const pendingKey=o=>'dm_papi_tanitim_bekliyor:'+o.toLowerCase();
const pending=o=>store.get(pendingKey(o))==='1'||store.get(candidateKey(o),sessionStorage)==='1';
const ONLY_FIRST='.ka-perde,#dmCharacterBuilder';
let timer=0;
function introEligible(){
 if(window.dmTeacherPortalMode)return false;
 const o=who();if(!o||store.get(seenKey(o))==='1'||!pending(o))return false;
 if(o.toLowerCase()==='teacher'||window.dmGuestMode)return false;
 if(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)return false;
 if(!Y()||(window.yoHazirMi&&!window.yoHazirMi())||isOpen())return false;
 return ![...document.querySelectorAll(ONLY_FIRST)].some(visible);
}
function poll(){if(introEligible())startIntro();}
function arm(){const o=who();if(!o||store.get(seenKey(o))==='1')return;store.set(pendingKey(o),'1');clearInterval(timer);timer=setInterval(poll,250);setTimeout(poll,0);}
document.addEventListener('dm:first-character-chosen',arm);
document.addEventListener('dm:first-character-skipped',arm);
if(who()&&pending(who())&&store.get(seenKey(who()))!=='1')timer=setInterval(poll,250);
document.addEventListener('dm:login',()=>{clearInterval(timer);timer=0;setTimeout(()=>{const o=who();if(o&&pending(o)&&store.get(seenKey(o))!=='1')timer=setInterval(poll,250);},500);});
function startIntro(){
 const o=who();if(!o)return;
 clearInterval(timer);timer=0;
 store.set(seenKey(o),'1'); // Once per account on this device, even if closed mid-way.
 const y=Y();if(y&&!y.dmPapiIlkTanitim){y.dmPapiIlkTanitim=Date.now();try{window.yoKaydet?.();}catch{}}
 try{localStorage.removeItem(pendingKey(o));}catch{}
 store.set(candidateKey(o),'1',sessionStorage); // papi-sayfa-turlari: bu oturum 1. oturum sayılır.
 run(introSteps(),{label:'Papi ile uygulama tanıtımı',onClose:()=>document.dispatchEvent(new CustomEvent('dm:papi-intro-done'))});
}
window.dmPapiIntro={run,active:isOpen,idle,close:()=>close('api'),seen:o=>store.get(seenKey(String(o||who())))==='1'||(!!Y()?.dmPapiIlkTanitim&&String(o||who()).toLowerCase()===who().toLowerCase()),start:()=>{const o=who();if(o)store.set(candidateKey(o),'1',sessionStorage);startIntro();}};
})();
