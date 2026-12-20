// Timed student invitations. Each game has its own server-side impression budget.
(() => {
 'use strict';
 const bow=document.currentScript?.dataset.game==='okcu';
 const castle=document.currentScript?.dataset.game==='kristal';
 const game=bow?'okcu':castle?'kristal':'maden';
 const launcher=()=>bow?window.dmOkcu:castle?window.dmKristal:window.dmMaden;
 const end=Number(document.currentScript?.dataset.end);
 if(!end)return;
 if(Date.now()>=end||window.dmTeacherPortalMode||!window.HTMLDialogElement?.prototype.showModal)return;
 const api='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-'+game+'-invite';
 const poster='papi-'+game+'/cover.webp?v=1';
 const day=ms=>new Date(ms+10800000).toISOString().slice(0,10);
 const visible=el=>!!el?.isConnected&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
 const park=document.getElementById('tab-dunya');
 const owner=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'').trim().toLowerCase();
 function session(){
  try{
   if(window.dmTeacherPortalMode||window.dmGuestMode||window.dmAccountSwitchPending||
     (typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)||
     ['','teacher','dijimedu_demo'].includes(owner())||sessionStorage.getItem('ing_ogr_token'))return '';
   return localStorage.getItem('ing_token')||'';
  }catch{return '';}
 }
 function onHome(){
  return !document.hidden&&park?.classList.contains('active')&&visible(park)&&!visible(document.getElementById('dmDuelHome'));
 }
 const blockers='dialog[open],[role="dialog"],[aria-modal="true"],.game-overlay,.game-modal-overlay,.dm-perde,.dmu-veil,.dmb-veil,#dmBootSplash,#login-container,#oturumYuklemeOverlay,#dmProPromoSheet,#dmPapiTour,#dmPapiFirstStart,.dg-layer,#genelSonucOverlay.acik,.dc-fullscreen-overlay.active:not(#tab-dunya)';
 let lastInput=Date.now(),active=null,popup=null,expiry,stopped=false,assets=null;
 const touched=()=>{lastInput=Date.now();};
 function ready(){
  if(!onHome()||window.dmViewHistory?.hasOpenPanel?.()||Date.now()<(window.dmNextGameInvite||0)||!launcher()?.open||navigator.onLine===false||Date.now()-lastInput<2500||
    document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')||
    document.body.matches('.dm-play-session,.dm-game-viewport,.fg-game-locked,.kg-active,.dm-solo-fullstage')||
    window.dmPapiNotices?.blocked?.()||window.dmPapiNotices?.inActivity?.()||window.dmNoticeSurface?.busy?.()||
    window.dmPapiTour?.active?.()||window.dmRoutePracticeFlight?.active?.())return false;
  return ![...document.querySelectorAll(blockers)].some(visible);
 }
 const current=s=>!stopped&&active===s&&owner()===s.name&&session()===s.token&&Date.now()<end;
 function read(s){
  try{return JSON.parse(localStorage.getItem(s.key)||'null');}catch{return null;}
 }
 function save(s,info){
  try{localStorage.setItem(s.key,JSON.stringify(info));}catch{}
 }
 function uuid(){
  return crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>
    (+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
 }
 async function request(s,op,lease){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),9000);
  try{
   const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
    body:JSON.stringify({op,t:s.token,lease}),keepalive:op==='shown',signal:abort.signal});
   if(r.status>=500||r.status===429)throw Error('retry');
   return await r.json();
  }finally{clearTimeout(timer);}
 }
 async function receipt(s,mark,attempt=0){
  try{
   const res=await request(s,'shown',mark.lease);
   if(!res.ok&&res.code!=='lease')throw Error('retry');
   if(read(s)?.lease===mark.lease)save(s,{day:mark.day,done:mark.done});
  }catch{
   const delay=[1200,4500,12000,20000][attempt];
   if(delay&&Date.now()+delay<end)setTimeout(()=>{if(current(s))void receipt(s,mark,attempt+1);},delay);
  }
 }
 function prepare(){
  if(assets)return assets;
  assets=new Promise((resolve,reject)=>{
   const css=document.createElement('link'),img=new Image();
   let count=0;
   const loaded=()=>{if(++count===2){clearTimeout(deadline);resolve();}};
   const fail=()=>{clearTimeout(deadline);css.remove();assets=null;reject(Error('assets'));};
   const deadline=setTimeout(fail,10000);
   css.rel='stylesheet';css.href='maden-invite.css?v=20261219-1';
   css.onload=img.onload=loaded;css.onerror=img.onerror=fail;
   document.head.append(css);img.src=poster;
  });
  return assets;
 }
 function present(s,r,now){
  const d=document.createElement('dialog'),original=document.activeElement;
  d.id='dmMadenInvite';d.dataset.game=game;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.setAttribute('aria-labelledby','zi-title');d.setAttribute('aria-describedby','zi-desc zi-offer');
  d.innerHTML=`
   <div class="zi-wrap">
    <div class="zi-media" aria-hidden="true">
     <img src="${poster}" alt=""><video muted playsinline disablepictureinpicture disableremoteplayback preload="none"></video>
     <span class="zi-tag"><svg viewBox="0 0 24 24"><path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></svg>YENİ OYUN</span>
    </div>
    <button type="button" class="zi-close" aria-label="Tanıtımı kapat" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    <section class="zi-info">
     <h2 id="zi-title"><span>Papi</span> ${bow?'Efsane Okçu':castle?'Kristal Kalesi':'Kristal Madeni'}</h2>
     <p id="zi-desc">${bow?'50 ayrı manzara, tek hedef! Sarı merkezi vur ve İngilizce sorusunu doğru yanıtla.':castle?'Kulelerini kur, soru sandıklarını aç ve Papi ile kristali koru!':'Vagona atla, köstebeği geç! Soru kutularını yakala, İngilizce soruları çöz ve güç kazan.'}</p>
     <div class="zi-reward"><span aria-label="3 yıldız"><svg aria-hidden="true" viewBox="0 0 78 32"><path id="zi-star" d="M13 1l4 8 9 1-6.5 6.5L21 26l-8-4-8 4 1.5-9.5L0 10l9-1Z" transform="translate(1 3) scale(.88)"/><use href="#zi-star" x="52"/><path d="M39 1l5 10 10 1-7.5 7.5 2 11-9.5-5-9.5 5 2-11L24 12l10-1Z"/></svg></span><b>300 XP</b><i></i><span class="zi-coin" aria-hidden="true"></span><b>100 altın</b></div>
     <p id="zi-offer"></p>
     <button type="button" class="zi-go"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
     <button type="button" class="zi-later">Şimdi değil</button>
    </section>
   </div>`;
  const $=sel=>d.querySelector(sel),video=$('video'),go=$('.zi-go');
  const opening=Date.parse(r.launchAt),ending=Date.parse(r.endAt);
  function update(){
   const early=now()<opening,premium=r.plan==='premium_pro';
   $('#zi-offer').textContent=bow?'14 Ocak saat 11.15’te herkes için açılıyor.':castle?(premium?'Premium Pro ile kaleye şimdi girebilirsin.':'8 Ocak saat 07.35’te herkese açılıyor. Premium Pro ile şimdi oyna.'):(premium?'Premium Pro ile 50 bölümde erken erişimin açık.':'2 Ocak saat 08.33’te herkese açılıyor. Premium Pro ile şimdi oyna.');
   $('.zi-go span').textContent=bow?'Anladım':early&&!premium?'Erken erişim':'Hemen oyna';
  }
  update();
  let timer,unlock,finish;
  const close=()=>{
   if(popup!==close)return;
   window.dmNextGameInvite=Date.now()+120000;popup=null;clearInterval(timer);clearTimeout(unlock);clearTimeout(finish);
   video.pause();video.removeAttribute('src');video.load();
   if(d.open)d.close();
   d.remove();window.dmViewHistory?.leave(d);
   if(original?.isConnected&&document.activeElement===document.body)original.focus({preventScroll:true});
  };
  $('.zi-close').onclick=$('.zi-later').onclick=close;
  d.oncancel=e=>{e.preventDefault();close();};d.onclose=close;
  go.onclick=()=>{
   const play=current(s)&&now()<ending&&d.open;
   close();if(play&&!bow)void launcher().open();
  };
  document.body.append(d);
  try{d.showModal();}catch(err){d.remove();throw err;}
  window.dmNextGameInvite=Date.now()+120000;popup=close;s.finished=true;
  const mark={day:r.day,done:r.done,lease:s.lease};
  save(s,mark);void receipt(s,mark);
  timer=setInterval(()=>{if(!current(s)||!onHome()||now()>=ending)close();},1000);
  finish=setTimeout(close,Math.max(0,ending-now()));
  if(now()<opening)unlock=setTimeout(update,opening-now()+40);
  window.dmViewHistory?.track(d,{close,back:close});
 }
 function schedule(s,delay){
  clearTimeout(s.timer);
  if(current(s)&&!s.finished&&!document.hidden)s.timer=setTimeout(()=>void check(s),delay);
 }
 async function check(s){
  s.timer=0;
  if(!current(s)||s.finished||s.pending)return;
  if(!onHome()){if(park?.classList.contains('active'))schedule(s,5500);return;}
  if(!ready()){schedule(s,2500);return;}
  s.pending=true;
  try{
   const at=performance.now(),r=await request(s,'reserve',s.lease);
   if(!current(s))return;
   if(r.ended){stop();return;}
   if(!r.ok){s.finished=true;return;}
   if(r.busy){schedule(s,24000);return;}
   if(!r.show){
    if(!r.day){schedule(s,30000);return;}
    save(s,{day:r.day,done:r.done});
    s.finished=true;return;
   }
   const now=()=>Date.parse(r.serverNow)+performance.now()-at;
   await prepare();
   if(!current(s))return;
   if(!ready()||now()>=Date.parse(r.endAt)||day(now())!==r.day||performance.now()-at>25000){
    schedule(s,3500);return;
   }
   present(s,r,now);
  }catch{
   if(++s.errors<4)schedule(s,15000*s.errors);
  }finally{s.pending=false;}
 }
 function clear(){
  if(active)clearTimeout(active.timer);
  active=null;popup?.();
 }
 function enter(){
  if(stopped||Date.now()>=end){stop();return;}
  const token=session(),name=owner(),today=day(Date.now());
  if(active&&(active.name!==name||active.token!==token||active.day!==today))clear();
  if(!token||document.hidden||active)return;
  const s=active={name,token,day:today,key:(bow?'dm_okcu_20270107:':castle?'dm_ki_20270101:':'dm_mi_20261226:')+name,lease:uuid(),errors:0};
  const old=read(s);
  if(old?.lease)void receipt(s,old);
  if(old?.done||old?.day===today){s.finished=true;return;}
  schedule(s,bow?13500:castle?11500:9500);
 }
 function homeChanged(){
  enter();
  if(!onHome()){popup?.();return;}
  if(active&&!active.finished&&!active.pending&&!active.timer)schedule(active,4000);
 }
 function foreground(){
  if(document.hidden)clear();else enter();
 }
 const watch=new MutationObserver(homeChanged);
 const events=[[document,'dm:login',enter],[document,'dm:state',enter],[document,'dm:boot-ready',enter],
  [document,'dm:logout',clear],[document,'visibilitychange',foreground],[window,'pageshow',enter],
  [window,'pagehide',clear],[window,'online',homeChanged],
  ...['pointerdown','keydown','wheel','touchmove'].map(k=>[document,k,touched])];
 function stop(){
  stopped=true;clear();clearTimeout(expiry);watch.disconnect();
  for(const [target,event,fn] of events)target.removeEventListener(event,fn,true);
 }
 for(const [target,event,fn] of events)target.addEventListener(event,fn,{passive:true,capture:true});
 if(park)watch.observe(park,{attributes:true,attributeFilter:['class','style']});
 expiry=setTimeout(stop,Math.min(2147483647,end-Date.now()));
 enter();
})();
