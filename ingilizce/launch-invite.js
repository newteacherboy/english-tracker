// Student home only. Access, quota and rewards remain with the original game launchers.
(() => {
 'use strict';
 if(!window.HTMLDialogElement?.prototype.showModal)return;
 const DAY=86400000;
 const descriptions={
  'papi-kingdom':'50 bölümde elmasları topla, 10 mührü aç ve Nox’un susturduğu krallığı kurtar!',
  'papi-rush':'20 haritada trenlerden kaç, doğru kelimenin olduğu şeride geç ve altınları topla!',
  'papi-maden':'Vagona atla, köstebeği geç! Soru kutularını yakala, İngilizce soruları çöz ve güç kazan.',
  'papi-kristal':'Kulelerini kur, soru sandıklarını aç ve Papi ile kristali koru!',
  'papi-okcu':'50 ayrı manzara, tek hedef! Sarı merkezi vur ve İngilizce sorusunu doğru yanıtla.',
  'papi-kusatma':'90 saniyede rakip kaleyi kuşat. Doğru cevaplarla saldırını güçlendir!',
  'papi-sapan':'Sapanı ger, kelimeleri çöz ve kuleleri devir!',
  'papi-farm':'Kendi çiftliğini kur ve Papi ile yeni kelimeler keşfet.',
  'papi-hazine-avi':'Adaları keşfet, İngilizce soruları çöz ve gizli hazineleri topla!',
  'papi-kafa-kupasi':'Sahaya çık, kafa gollerini at ve kupaya uzan!',
  'papi-dortnala':'Doğru kelimeyi seç, hızlan ve bitiş çizgisini ilk sen geç!',
  papiDalgaSorfuPremium:'Papi ile dalgalara meydan oku ve kelime bilginle rekorunu geliştir!',
  kelimeGoluSolo:'Doğru kelimeyi bul, şutunu çek ve kaleciyi geç!',
  papizzleActivity:'Parçaları birleştir, resmi tamamla ve kelimeleri keşfet!',
  premiumWordMatchActivity:'İngilizce kelimeleri anlamlarıyla eşleştir ve hızını sınayarak ilerle!'
 };
 const rewards={'papi-kingdom':[300,50],'papi-rush':[300,100],'papi-maden':[300,100],'papi-kristal':[300,100],'papi-okcu':[300,100],'papi-kusatma':[300,50]};
 function rotation(games,seen,now,known){
  const added=g=>!!known&&!known.includes(g.id);
  const rank=g=>seen[g.id]||0;
  return games.filter(g=>g.id&&g.label&&g.play&&(!g.at||g.at<=now+7*DAY))
   .sort((a,b)=>rank(a)-rank(b)||Number(b.at>now)-Number(a.at>now)||Number(added(b))-Number(added(a))||
    (a.at>now?a.at-b.at:(b.at||0)-(a.at||0)));
 }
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

 let lastInput=Date.now(),popup=null,busy=false,assets=null;
 const touched=()=>{lastInput=Date.now();};
 function ready(){
  if(!onHome()||window.dmViewHistory?.hasOpenPanel?.()||Date.now()<(window.dmNextGameInvite||0)||!window.dmGameAnnouncementCatalog||navigator.onLine===false||Date.now()-lastInput<2500||
    document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')||
    document.body.matches('.dm-play-session,.dm-game-viewport,.fg-game-locked,.kg-active,.dm-solo-fullstage')||
    window.dmPapiNotices?.blocked?.()||window.dmPapiNotices?.inActivity?.()||window.dmNoticeSurface?.busy?.()||
    window.dmPapiTour?.active?.()||window.dmRoutePracticeFlight?.active?.())return false;
  return ![...document.querySelectorAll(blockers)].some(visible);
 }

 function prepare(){
  if(assets)return assets;
  assets=new Promise((resolve,reject)=>{
   const css=document.createElement('link');

   const loaded=()=>{clearTimeout(deadline);resolve();};
   const fail=()=>{clearTimeout(deadline);css.remove();assets=null;reject(Error('assets'));};
   const deadline=setTimeout(fail,10000);
   css.rel='stylesheet';css.href='maden-invite.css?v=20261219-1';
   css.onload=loaded;css.onerror=fail;
   document.head.append(css);
  });
  return assets;
 }

 function present(g,current,record){
  const game=g.id;
  const d=document.createElement('dialog'),original=document.activeElement;
  d.id='dmMadenInvite';d.dataset.game=game;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.setAttribute('aria-labelledby','zi-title');d.setAttribute('aria-describedby','zi-desc zi-offer');
  d.innerHTML=`
   <div class="zi-wrap">
    <div class="zi-media" aria-hidden="true">
     <img alt="">
     <span class="zi-tag"><svg viewBox="0 0 24 24"><path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></svg><b></b></span>
    </div>
    <button type="button" class="zi-close" aria-label="Tanıtımı kapat" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    <section class="zi-info">
     <h2 id="zi-title"></h2>
     <p id="zi-desc"></p>
     <div class="zi-reward"><span aria-label="3 yıldız"><svg aria-hidden="true" viewBox="0 0 78 32"><path id="zi-star" d="M13 1l4 8 9 1-6.5 6.5L21 26l-8-4-8 4 1.5-9.5L0 10l9-1Z" transform="translate(1 3) scale(.88)"/><use href="#zi-star" x="52"/><path d="M39 1l5 10 10 1-7.5 7.5 2 11-9.5-5-9.5 5 2-11L24 12l10-1Z"/></svg></span><b>300 XP</b><i></i><span class="zi-coin" aria-hidden="true"></span><b>100 altın</b></div>
     <p id="zi-offer"></p>
     <button type="button" class="zi-go"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
     <button type="button" class="zi-later">Şimdi değil</button>
    </section>
   </div>`;

  const $=sel=>d.querySelector(sel),go=$('.zi-go'),title=$('#zi-title');
  const img=$('img');
  img.src=g.art;
  if(g.crop){
   const [x,y,w,h,width,height]=g.crop.split(',').map(Number);
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   const image=document.createElementNS(svg.namespaceURI,'image');
   svg.setAttribute('viewBox',[x,y,w,h].join(' '));
   svg.setAttribute('preserveAspectRatio','xMidYMid slice');
   svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:hidden';
   image.setAttribute('href',g.art);image.setAttribute('width',width);image.setAttribute('height',height);
   svg.append(image);img.replaceWith(svg);
  }
  if(/^Papi\s/i.test(g.label)){
   const logo=document.createElement('span');logo.textContent='Papi';title.append(logo);
  }
  title.append(g.label.replace(/^Papi\s+/i,''));
  $('#zi-desc').textContent=descriptions[game]||g.description||'İngilizce kelimeleri oyunla pekiştir. İlk tur için hazır mısın?';
  const reward=rewards[game];
  if(reward){
   const values=d.querySelectorAll('.zi-reward b');
   values[0].textContent=reward[0]+' XP';values[1].textContent=reward[1]+' altın';
   if(game==='papi-kusatma')$('.zi-reward span').textContent='Zafer';
  }else $('.zi-reward').remove();
  const upcoming=!g.released&&g.at>Date.now();
  const pro=(window.dmAndroidPlan?.plan||window.DMSatis?.plan?.())==='premium_pro';
  $('.zi-tag b').textContent=g.released?'YAYINDA':upcoming?'YAKINDA':g.at>Date.now()-7*DAY?'YENİ OYUN':'PREMIUM OYUN';
  const date=upcoming?new Date(g.at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'';
  $('#zi-offer').textContent=g.id==='papi-kingdom'?(upcoming?'25 Ocak 2027 · 14.00 · Sadece Premium Pro. Erken erişim yok.':'Sadece Premium Pro üyelerine açık.') : g.released?'Bekleyiş bitti! Hadi, şimdi oyna.':upcoming?
   (g.early&&pro?'Premium Pro ile erken erişimin açık.':date+' itibarıyla herkese açılıyor.'+(g.early?' Premium Pro ile şimdi oyna.':'')):
   (pro?'Premium Pro ile oynamaya hazırsın.':'Hazırsan Papi seni bekliyor!');
  $('.zi-go span').textContent=g.released?'Şimdi oyna':upcoming&&!g.early?'Anladım':upcoming&&!pro?'Erken erişim':'Hemen oyna';
  let timer;
  const close=()=>{
   if(popup!==close)return;
   window.dmNextGameInvite=Date.now()+120000;popup=null;clearInterval(timer);
   if(d.open)d.close();
   d.remove();window.dmViewHistory?.leave?.(d);
   if(original?.isConnected&&document.activeElement===document.body)original.focus({preventScroll:true});
  };
  $('.zi-close').onclick=$('.zi-later').onclick=close;
  d.oncancel=e=>{e.preventDefault();close();};d.onclose=close;

  go.onclick=()=>{
   const play=current()&&d.open&&onHome()&&(!upcoming||g.early);
   close();if(play)g.play();
  };
  document.body.append(d);
  try{d.showModal();}catch(err){d.remove();throw err;}
  popup=close;
  timer=setInterval(()=>{if(!current()||!onHome()||upcoming&&Date.now()>=g.at)close();},1000);
  try{record();}catch(err){close();throw err;}
  window.dmViewHistory?.track?.(d,{close,back:close});
 }

 function preload(src){
  return new Promise(resolve=>{
   const image=new Image(),timeout=setTimeout(()=>resolve(false),6000);
   image.onload=image.onerror=e=>{clearTimeout(timeout);resolve(e.type==='load');};
   image.src=src;
  });
 }
 async function releaseRequest(t,op,games,id){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),11000);
  try{
   const res=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/game-release-view',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',keepalive:op==='shown',
    signal:controller.signal,body:JSON.stringify({t,op,games,id})
   });
   const data=await res.json();
   if(!res.ok||!data.ok)throw Error('release');
   return data;
  }finally{clearTimeout(timeout);}
 }
 async function confirmShown(token,game,id){
  for(const ms of [0,1500,6000,15000]){
   if(ms)await new Promise(resolve=>setTimeout(resolve,ms));
   try{await releaseRequest(token,'shown',[game],id);return;}catch{}
  }
 }
 let timer,epoch=0;
 function schedule(delay=15000){
  clearTimeout(timer);
  if(!document.hidden&&onHome())timer=setTimeout(check,delay);
 }
 async function check(){
  if(busy||popup||!onHome())return;
  const token=session(),user=owner(),start=epoch;
  if(!token){schedule(60000);return;}
  const current=()=>epoch===start&&user===owner()&&token===session();
  const key='dm:game-invite:v1:'+user;
  const read=()=>JSON.parse(localStorage.getItem(key)||'{}')||{};
  const wait=()=>Math.max(0,(Number(read().last)||0)+DAY-Date.now());
  busy=true;
  let delay=30000;
  try{
   if(wait()){delay=wait()+100;return;}
   if(!ready())return;
   const games=window.dmGameAnnouncementCatalog({automatic:true});
   const now=Date.now(),state=read();
   const active=games.filter(g=>g.id&&g.play&&g.label);
   // Dated launches leave the recurring pool permanently when their countdown ends.
   const live=active.filter(g=>g.at&&g.at<=now&&!state.released?.includes(g.id)).sort((a,b)=>b.at-a.at);
   const regular=rotation(active.filter(g=>!g.at||g.at>now),state.seen||{},now,state.known);
   const preview=regular.find(g=>g.at>now&&!(state.seen?.[g.id]>=g.at-7*DAY));
   const candidates=[];
   let lease=null,committed=false;
   if(live.length&&(!preview||live[0].at>now-7*DAY)){
    const id=crypto.randomUUID();
    const result=await releaseRequest(token,'reserve',live.map(g=>g.id),id);
    if(!current())return;
    if(result.wait){delay=result.wait+250;return;}
    if(result.seen?.length)localStorage.setItem(key,JSON.stringify({...read(),released:[...new Set([...(read().released||[]),...result.seen])]}));
    const game=live.find(g=>g.id===result.game);
    if(game){lease={id,game:game.id};candidates.push({...game,released:true});}
   }
   if(!lease)candidates.push(...(preview?[preview]:regular));
   if(!candidates.length){delay=3600000;return;}
   try{
   await prepare();
   for(const game of candidates){
    if(!current()||!ready()||wait())return;
    const scene=window.dmGameNotices?.inviteArtwork?.(game.id);
    if(scene&&await preload(scene.art))Object.assign(game,scene);
    else{
     if(!game.art)game.art='holiday-splashes/papi-panel.svg';
     if(!await preload(game.art))continue;
    }
    const show=()=>{
     if(!current()||!ready()||wait())return;
     if(!game.released&&game.at&&game.at<=Date.now())return;
     present(game,current,()=>{
      const now=Date.now();
      const data=read();
      if(lease){
       committed=true;
       void confirmShown(token,game.id,lease.id);
       data.released=[...new Set([...(data.released||[]),game.id])];
      }
      localStorage.setItem(key,JSON.stringify({...data,last:now,known:games.map(g=>g.id),seen:{...data.seen,[game.id]:now}}));
     });
     delay=DAY+100;
    };
    if(navigator.locks)await navigator.locks.request(key,show);else show();
    return;
   }
   delay=3600000;
   }finally{
    if(lease&&!committed)void releaseRequest(token,'cancel',[lease.game],lease.id).catch(()=>{});
   }
  }catch{delay=300000;}
  finally{busy=false;schedule(start===epoch?delay:15000);}
 }
 function reset(){
  epoch++;popup?.();touched();schedule();
 }
 for(const event of ['pointerdown','keydown','wheel','touchmove'])
  document.addEventListener(event,touched,{passive:true,capture:true});
 for(const event of ['dm:login','dm:logout','visibilitychange','dm:boot-ready'])
  document.addEventListener(event,reset);
 window.addEventListener('pageshow',reset);
 window.addEventListener('pagehide',reset);
 if(park)new MutationObserver(()=>{if(!onHome())reset();else schedule();})
  .observe(park,{attributes:true,attributeFilter:['class']});
 schedule();
})();
