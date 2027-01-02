/* [11 Kas 2026] Durak başlatma · tasarım A ("mavi baloncuk").
   Parkurdaki bir durağa basınca başlatma kartı tam ekran açılmaz; basılan durağın hemen altında,
   ona okla bağlı mavi bir baloncuk olarak çıkar. Parkur arkada görünmeye devam eder.
   Başlatma işlemi hangi duraktan geldiyse o durağın kimliği haritada yeniden bulunur. */
(()=>{
 'use strict';
 const musicStart = 0.38;
 let audio, audioPanel;
 const audioEnabled = () => {
  if(document.hidden || window.dmAnswerAudio?.enabled?.() === false ||
   window.dmSoundEnabled === false || window.dmSesAcik === false || window.dmSound?.enabled === false) return false;
  try{return localStorage.getItem('dm_sound_muted') !== '1';}catch{return true;}
 };
 let lastTap=-Infinity;
 function tap(){

  const ms=performance.now();if(ms-lastTap<100)return;
  lastTap=ms;
  try{
   if(!audioEnabled())return;
   const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
   if(!audio||audio.state==='closed')audio=new Ctx();
   const play=()=>{
    if(!audioEnabled()||!audio||audio.state!=='running')return;
    const now=audio.currentTime;
    for(const [hz,delay,level] of [[659.25,0,.055],[830.61,.062,.044],[987.77,.119,.034]]){
     const o=audio.createOscillator(),g=audio.createGain(),t=now+delay;
     o.type='sine';o.frequency.setValueAtTime(hz*.96,t);o.frequency.exponentialRampToValueAtTime(hz,t+.024);
     g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.013);
     g.gain.exponentialRampToValueAtTime(.0001,t+.23);
     o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.235);
    }
   };
   if(audio.state==='running')play();
   else{const started=Date.now();void Promise.resolve(audio.resume()).then(()=>{if(Date.now()-started<600)play();}).catch(()=>{});}
  }catch{}
 }
 function startAudio(modal){audioPanel=modal;}
 function stopAudio(modal){
  if(!audioPanel || (modal && modal !== audioPanel)) return;
  audioPanel = null;
 }
 document.addEventListener('visibilitychange',()=>{});
 window.addEventListener('pagehide',()=>stopAudio());
 function stopFor({b,d,chapter}={}){
  const stops=document.querySelectorAll('#tab-dunya .rt-medal-stop,#tab-dunya .dm-adventure-node');
  return [...stops].find(s=>s.getClientRects().length&&(
   chapter!=null?s.dataset.chapter===String(chapter):b!=null&&s.dataset.b===String(b)&&s.dataset.d===String(d)
  ));
 }

 function scroller(el){
  for(let n=el.parentElement;n&&n!==document.body;n=n.parentElement){
   const o=getComputedStyle(n).overflowY;
   if((o==='auto'||o==='scroll')&&n.scrollHeight>n.clientHeight+2)return n;
  }
  return document.scrollingElement||document.documentElement;
 }

 function reserveDockSpace(modal){
  const dock=document.getElementById('bottomNavMobile');
  const bounds=dock?.getBoundingClientRect();
  const badge=dock?.querySelector('.dm-nv2-oyna-disc')?.getBoundingClientRect();
  const top=bounds?.height?Math.min(bounds.top,badge?.height?badge.top:bounds.top):innerHeight;
  modal.style.setProperty('--dm-stop-dock-space',Math.ceil(Math.max(0,innerHeight-top))+'px');
  return top-12;
 }

 function position(modal){
  const card=modal.querySelector('.ml-entry-card');if(!card)return;
  const a=stopFor(modal._popStop);
  modal.classList.add('dmw-sheet');
  card.querySelector('[data-back]')?.style.setProperty('display','grid','important');
  if(a){
   card.querySelector('[data-back]')?.style.setProperty('display','grid','important');
   if(!card.querySelector('.dmw-art')){
    modal.classList.add('dmw-sheet');
    const art=document.createElement('span');art.className='dmw-art dm-route-papi';art.setAttribute('aria-hidden','true');
    art.innerHTML=window.dmStudentIntroPapi?.('merhaba')||'<img src="papi-variants-v1/quest.svg" alt="">';
    card.prepend(art);
    const close=card.querySelector('[data-back]');close?.style.setProperty('display','grid','important');
   }
   const badge=card.querySelector('.ml-entry-badge'),num=a?.querySelector('.dmw-number,.rt-medal-stop-number')?.textContent;
   if(badge&&num)badge.textContent=num+'. Durak';
   const start=card.querySelector('.ml-entry-start'),label=start?.querySelector('.ml-entry-start-label');
   const done=a.classList.contains('is-done'),current=a.classList.contains('rt-medal-start')||a.matches('.dmw-active,.dm-adventure-node.is-current');
   if(label&&(done||current)){const caption=done?'Tekrarla':'Devam et';label.textContent=caption;start.setAttribute('aria-label',caption);}
   return;
  }
  const disc=a?(a.querySelector('.rt-medal-disc')||a):null;
  modal.classList.remove('ml-pop-anchored','ml-pop-above');
  card.style.removeProperty('top');
  card.style.removeProperty('--pop-caret');
  const gap=14,limit=reserveDockSpace(modal);
  if(!disc)return;
  modal.classList.add('ml-pop-anchored');
  const ch=card.offsetHeight,frame=modal.getBoundingClientRect(),sc=scroller(disc);
  const viewportTop=window.visualViewport?.offsetTop||0;
  const screenTop=Math.max(viewportTop+12,frame.top+12);
  const routeTop=sc.matches('.rt-medal-scroll')?sc.getBoundingClientRect().top:frame.top;
  const top=Math.max(screenTop,routeTop+10);
  let r=disc.getBoundingClientRect();
  const bottomPlacement=limit-ch-gap-r.height;
  if(bottomPlacement>=top&&(r.top>bottomPlacement||r.top<top)){
   sc.scrollTop+=r.top-Math.min(bottomPlacement,Math.max(top,r.top));
   r=disc.getBoundingClientRect();
  }
  const below=r.bottom+gap+ch<=limit&&r.top>=top-10;
  const above=r.top-gap-ch>=screenTop&&r.bottom<=limit&&r.top>=top-10;
  if(!below&&!above){modal.classList.remove('ml-pop-anchored');return;}
  modal.classList.toggle('ml-pop-above',!below);
  card.style.top=Math.round((below?r.bottom+gap:r.top-gap-ch)-frame.top)+'px';
  const x=Math.max(24,Math.min(card.offsetWidth-24,r.left+r.width/2-(frame.left+(frame.width-card.offsetWidth)/2)));
  card.style.setProperty('--pop-caret',Math.round(x)+'px');
  const number=a.querySelector('.rt-medal-stop-number')?.textContent.trim();
  const badge=card.querySelector('.ml-entry-badge');
  if(number&&badge)badge.textContent=number+'. Durak';
 }

 function place(modal,stop){
  if(!modal||!modal.classList.contains('ml-entry'))return;
  if(stop)modal._popStop=stop;
  modal.classList.add('ml-pop');
  // Oturum geri oku (play-navigation) bu karta ait değil: kapatmak için kart dışına dokunmak yeter.
  modal.querySelectorAll('.ml-entry-card [data-back],.ml-entry-card .dm-session-back').forEach(b=>b.style.setProperty('display','none','important'));
  if(!modal.dataset.popBound){
   modal.dataset.popBound='1';
   modal.addEventListener('click',e=>{
    if(modal.classList.contains('ml-entry')&&!e.target.closest('.ml-entry-card'))modal.querySelector('.ml-entry-card [data-back]')?.click();
   });
  }
  window.dmPlayNavigation?.sync();
  position(modal);
  requestAnimationFrame(()=>{if(modal.isConnected&&modal.classList.contains('ml-entry'))position(modal);});
 }

 let t=0;
 addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{
  const m=document.querySelector('#dmStoryLesson.ml-entry.ml-pop');if(m)position(m);
 },120);});

 window.dmDurakBaslat={place,startAudio,stopAudio,tap};
})();
