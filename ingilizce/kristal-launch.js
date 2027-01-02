// Papi Kristal Kalesi. The server owns the global unlock time and account limits.
(() => {
 'use strict';
 const api='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-kristal';
 const cover='games-assets/voxel-v1/kristal.webp';
 const title='Papi Kristal Kalesi';
 const token=()=>sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token')||'';
 const owner=()=>typeof aktifOgrenciAdi!=='undefined'?String(aktifOgrenciAdi||''):'';
 const toast=message=>window.yoToast?.(message);
 let launch=Date.parse('2027-01-08T07:35:00+03:00'),offset=0;
 const now=()=>Date.now()+offset;
 let popup=null,pending=false,clockPromise=null,clockChecked=0;
 function stamp(result){
  const at=Date.parse(result.launchAt),clock=Date.parse(result.serverNow);
  if(!Number.isFinite(at)||!Number.isFinite(clock))return;
  launch=at;offset=clock-Date.now();clockChecked=Date.now();
 }
 async function request(body){
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),17000);
  try{
   const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:abort.signal});
   const result=await response.json();
   if(!response.ok||!result?.ok&&!['early','limit','energy'].includes(result?.code)){
    let message=({account:'Kişisel öğrenci hesabına tekrar giriş yap.',closed:'Bu tur kapanmış. Haritadan yeni bir tur başlat.',verification:'Tur doğrulanamadı. Lütfen yeniden dene.',upgrade:'Yeni kale sürümü hazır. Uygulamayı yenileyip tekrar aç.',funds:'Yeterli kale altının yok.'})[result?.code];
    throw Error(message||'Kaleye bağlanılamadı. Tekrar dene.');
   }
   stamp(result);
   return result;
  }finally{clearTimeout(timeout);}
 }
 function syncClock(){
  if(Math.abs(Date.now()-clockChecked)<300000)return;
  if(!clockPromise)clockPromise=request({op:'clock'}).catch(()=>{}).finally(()=>{clockPromise=null;});
  return clockPromise;
 }
 function premium(source='papi-kristal-erken-erisim'){
  if(window.DMSatis?.planlar)return window.DMSatis.planlar(source,'premium_pro');
  if(window.dmAndroidBilling?.open)return window.dmAndroidBilling.open(source);
  toast('Paketler yüklenemedi. Lütfen tekrar dene.');
 }
 function mount(dialog,same,back){
  const original=document.activeElement;
  const close=()=>{if(dialog.open)dialog.close();};
  const guard=setInterval(()=>{if(!same())close();},1200);
  dialog.addEventListener('cancel',e=>{e.preventDefault();back();});
  dialog.addEventListener('close',()=>{
   clearInterval(guard);document.removeEventListener('dm:logout',close);
   window.dmViewHistory?.leave(dialog);dialog.remove();if(popup===dialog)popup=null;
   if(!document.querySelector('dialog[open]'))original?.focus({preventScroll:true});
  },{once:true});
  document.addEventListener('dm:logout',close);
  document.body.append(dialog);dialog.showModal();popup=dialog;
  window.dmViewHistory?.track(dialog,{close,back});
 }
 function upsell(same){
  const d=document.createElement('dialog');
  d.className='zz-offer';d.setAttribute('aria-labelledby','zzTitle');
  d.innerHTML='<img src="'+cover+'" alt=""><div><small>ERKEN ERİŞİM</small><h2 id="zzTitle">Şimdi oynamak için Premium Pro ol</h2><p>Genel açılışı beklemeden Papi ile kaleye gir. Premium Pro ile oyun hakkın sınırsız.</p><button type="button" class="zz-packages">Paketleri gör</button><button type="button" class="zz-cancel">Şimdi değil</button></div>';
  d.querySelector('.zz-packages').onclick=()=>{if(!d.open||!same())return;d.close();premium();};
  d.querySelector('.zz-cancel').onclick=()=>d.close();
  mount(d,same,()=>d.close());
 }
 async function open(){
  if(pending||popup)return;
  const user=owner(),session=token();
  const same=()=>user===owner()&&session===token()&&!window.dmTeacherPortalMode&&!window.dmGuestMode;
  if(!same()||!session||!user||user.toLowerCase()==='teacher'){toast('Oynamak için kişisel öğrenci hesabına giriş yap.');return;}
  const controls=document.querySelectorAll('.zz-launch button');
  pending=true;controls.forEach(b=>{b.disabled=true;b.setAttribute('aria-busy','true');});
  try{
   const first=await request({op:'status',t:session});
   if(!same())return;
   if(first.code==='early'){upsell(same);return;}
   if(first.ok&&first.energyMode===true&&first.remaining===0){window.DMSatis?.enerji?.('papi-kristal');return;}
   if(first.ok&&!first.energyMode&&first.plan==='free'&&first.remaining===0&&window.dmPremiumPlayOffer){window.dmPremiumPlayOffer.open({game:'kristal',onReady:()=>{if(same())void open();}});return;}
   let latest=first;
   const d=document.createElement('dialog'),frame=document.createElement('iframe');
   d.className='zz-ski';d.setAttribute('aria-label',title);
   frame.title=title;frame.allow='autoplay';frame.dataset.sound=(window.dmSoundEnabled===false||window.dmSesAcik===false)?'off':'on';
   frame.dataset.safeTop=getComputedStyle(document.documentElement).getPropertyValue('--dm-ios-top-safe').trim();
   const back=()=>{if(!frame.contentWindow?.dmKristalBack)d.close();else frame.contentWindow.dmKristalBack();};
   const valid=()=>same()&&d.open;
   frame.kristal={
    initial:first,close:()=>d.close(),
    plans:()=>{if(valid()){d.close();if(latest.energyMode)window.DMSatis?.enerji?.('papi-kristal');else premium('papi-kristal-hak');}},
    call:async fields=>{
     if(!valid())throw Error('Oturum değişti.');
     const res=await request({...fields,t:session});
     if(!same())throw Error('Oturum değişti.');
     latest={...latest,...res};
     if(res.energyMode&&Number.isFinite(res.energy))window.headerEnerjiGoster?.(res.energy,window.genelEnerjiMax);
     if(res.code==='energy'&&valid()){d.close();window.DMSatis?.enerji?.('papi-kristal');throw Error('Oynamak için 15 enerji gerekli.');}
     if(res.yo)window.dmApplyRewardState?.(res.yo,user);
     const {yo,...game}=res;
     return game;
    }
   };
   d.innerHTML='<button class="zz-close-loading" type="button" aria-label="Oyunlara dön">‹ Oyunlara dön</button>';
   d.firstChild.onclick=()=>d.close();
   frame.addEventListener('load',()=>{if(frame.dataset.ready==='1'&&typeof frame.contentWindow?.dmKristalBack==='function')d.querySelector('.zz-close-loading')?.remove();});
   frame.src='papi-kristal/index.html?v=20261229-kristal-audio1';
   d.append(frame);
   mount(d,same,back);
   if(!first.energyMode)window.dmPremiumPlayOffer?.bindFrame(frame,{game:'kristal',valid,status:()=>latest,match:b=>b.textContent.trim()==='Premium Pro paketleri',onPlans:()=>{if(valid())d.close();},onReady:async()=>{if(!valid())return;const next=await request({op:'status',t:session});if(valid()){latest=next;frame.kristal.initial=next;frame.contentWindow.location.reload();}}});
  }catch(e){if(same())toast(e.name==='AbortError'?'Arena bağlantısı zaman aşımına uğradı. Tekrar dene.':e.message);}
  finally{pending=false;controls.forEach(b=>{b.disabled=false;b.removeAttribute('aria-busy');});}
 }
 function card(markup,paint){
  const el=document.createElement('div');
  el.className='papi-farm-launch launch-exclusive zz-launch';
  el.dataset.ggSource='papi-kristal';
  el.setAttribute('role','group');el.setAttribute('aria-label',title);
  el.innerHTML='<img src="'+cover+'" loading="lazy" decoding="async" alt=""><span class="farm-launch-shade"></span><span class="farm-launch-copy"><span class="farm-launch-tag">YENİ OYUN</span><strong>'+title+'</strong><span class="farm-launch-caption"></span>'+markup()+'<span class="launch-cta-row"><button type="button"></button></span></span>';
  const cta=el.querySelector('button'),caption=el.querySelector('.farm-launch-caption');
  const update=()=>{
   const remaining=Math.max(0,Math.ceil((launch-now())/1000));
   paint(el,remaining);
   if(el.dataset.playable===String(!remaining))return;
   el.dataset.playable=String(!remaining);
   cta.className=remaining?'launch-premium-pro':'farm-launch-play';
   cta.textContent=remaining?'Erken Erişim':'Oyna';
   caption.textContent=remaining?'Herkese açılmasına kalan süre':'Kulelerini kur, 50 bölümde kaleni savun!';
  };
  cta.onclick=open;update();
  queueMicrotask(()=>{
   if(!el.isConnected)return;
   Promise.resolve(syncClock()).then(update);
   const id=setInterval(()=>{
    if(!el.isConnected){clearInterval(id);return;}
    update();if(now()>=launch&&!clockPromise)clearInterval(id);
   },1000);
  });
  return el;
 }
 window.dmKristal={open,card,get launchAt(){return launch-offset;}};
})();

