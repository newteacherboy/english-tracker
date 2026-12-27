/* A verified rewarded video unlocks one play in the selected game. */
(() => {
 'use strict';
 const games=new Set(['cloud-flight','word-goal','rally','kartopu','dortnala','zirve','maden','kristal','rush','okcu','kusatma','football']);
 const base=new URL('.',document.currentScript?.src||location.href).href;
 const token=()=>localStorage.getItem('ing_token')||'';
 let current=null; const pending=new Map();
 async function request(op,game,extra={},expected=token()) {
  if(!expected||token()!==expected)throw Error('Hesabına yeniden giriş yap.');
  const url=(typeof apiURL==='string'?apiURL:'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api').replace(/diji-api.*$/,'premium-games');
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({t:expected,game,op,...extra}),signal:AbortSignal.timeout(15000)});
  const d=await r.json();
  if(token()!==expected)throw Error('Öğrenci oturumu değişti.');
  if(!r.ok||d.ok===false)throw Error(d.mesaj||'Oyun hakkın doğrulanamadı. Tekrar dene.');
  return d;
 }
 function close(){current?.close();}
 function open({game,onReady,onPlans}={}) {
  if(!games.has(game)||window.dmTeacherPortalMode||window.dmGuestMode||window.dmAndroidIsTeacher?.()||!token())return;
  close();
  const owner=token(),previous=document.activeElement,veil=document.createElement('dialog');
  veil.className='dmpo-veil';veil.setAttribute('role','dialog');veil.setAttribute('aria-modal','true');veil.setAttribute('aria-labelledby','dmpo-title');
  veil.innerHTML='<section class="dmpo-card"><button type="button" class="dmpo-x" data-close aria-label="Kapat">×</button><div class="dmpo-hero"><img src="'+base+'holiday-splashes/papi-panel.svg" alt="Papi" width="180" height="180"></div><h2 id="dmpo-title">Bugünkü oyun<br>hakkın doldu!</h2><p class="dmpo-copy">Eğlenceye devam etmek için seçimini yap.</p><button type="button" class="dmpo-video" data-video><span aria-hidden="true">▶</span><b>Reklam İzle · 1 Hak Daha Oyna</b></button><p class="dmpo-hint">Reklamı tamamla, 1 oyun hakkı kazan.</p><button type="button" class="dmpo-pro" data-pro><span aria-hidden="true">∞</span><b>Premium Pro ile<br>Sınırsız oyna</b></button><p class="dmpo-hint">Oyun keyfin hiç bitmesin!</p><p class="dmpo-status" role="status" aria-live="polite"></p><button type="button" class="dmpo-later" data-close>Daha sonra</button></section>';
  const video=veil.querySelector('[data-video]'),msg=veil.querySelector('.dmpo-status');
  const key=owner+'|'+game,p=pending.get(key);let busy=false,offerId=p?.expires>Date.now()?p.id:null,recheck=!!offerId;
  if(recheck){video.querySelector('b').textContent='Oyun hakkımı kontrol et';msg.textContent='Reklam ödülün doğrulanıyor.';}
  const alive=()=>current?.node===veil&&veil.isConnected&&token()===owner;
  const dismiss=()=>{veil.close?.();veil.remove();document.removeEventListener('keydown',keys,true);document.removeEventListener('dm:login',login);window.dmViewHistory?.leave?.(veil);if(current?.node===veil)current=null;if(previous?.isConnected)previous.focus({preventScroll:true});};
  const login=()=>{if(token()!==owner)dismiss();};
  function keys(e){if(!alive())return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!busy)dismiss();}if(e.key==='Tab'){const buttons=[...veil.querySelectorAll('button:not(:disabled)')];const i=buttons.indexOf(document.activeElement);e.preventDefault();e.stopImmediatePropagation();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();}}
  current={node:veil,close:dismiss};
  veil.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{if(!busy)dismiss();});
  veil.onclick=e=>{if(e.target===veil&&!busy)dismiss();};
  veil.querySelector('[data-pro]').onclick=()=>{if(busy)return;dismiss();onPlans?.();if(window.DMSatis?.planlar)window.DMSatis.planlar('premium-oyun-hakki','premium_pro');else if(window.dmAndroidBilling?.available)window.dmAndroidBilling.open('premium-oyun-hakki');else window.yoToast?.('Paketleri uygulamanın Mağaza bölümünden görebilirsin.');};
  const enabled=window.dmAndroidPlacements?.rewardEnabled?.()!==false;
  const legacy=typeof window.DijiReklam?.oyunReklamiIzle==='function'&&window.DijiReklam?.reklamGosterilsinMi?.()===true;
  const available=legacy||(typeof window.dmAndroidAds?.show==='function'&&enabled&&!window.dmAdsDisabled);
  if(!available&&!recheck){video.disabled=true;msg.textContent='Ödüllü reklam şu anda kullanılamıyor. Reklam destekli uygulamada tekrar deneyebilirsin.';}
  else if(!recheck&&!legacy&&window.dmAndroidPlacements?.rewardAllowed?.('energy')===false){video.disabled=true;msg.textContent='Bugünkü reklam hakkın da doldu. Yarın tekrar oynayabilirsin.';}
  video.onclick=async()=>{
   if(busy||!alive())return;busy=true;veil.querySelectorAll('button').forEach(b=>b.disabled=true);msg.textContent=recheck?'Oyun hakkın kontrol ediliyor…':'Reklam hazırlanıyor…';
   try{
    if(!recheck){const offer=await request('ad-prepare',game,{},owner);offerId=offer.offerId;if(!alive())return;
     const result=legacy?await window.DijiReklam.oyunReklamiIzle(offerId):await window.dmAndroidAds.show('energy');if(!alive())return;
     if(result.test)throw Error('Test reklamları gerçek oyun hakkı kazandırmaz.');
     if(!result.completed)throw Error('Reklamı tamamladığında 1 oyun hakkı kazanabilirsin.');
     recheck=true;pending.set(key,{id:offerId,expires:Date.now()+15*60000});
     if(typeof result.energy==='number'){window.genelEnerjiKalan=result.energy;window.headerEnerjiGoster?.(result.energy,window.genelEnerjiMax||25);}
    }
    const d=await request('ad-redeem',game,{offerId},owner);if(!alive())return;
    if(!d.claimed){msg.textContent='Reklam ödülün doğrulanıyor. Birazdan hakkını tekrar kontrol et.';video.querySelector('b').textContent='Oyun hakkımı kontrol et';return;}
    pending.delete(key);dismiss();await onReady?.(d);
   }catch(e){if(alive())msg.textContent=e.message||'Reklam açılamadı. Tekrar deneyebilirsin.';}
   finally{busy=false;if(alive())veil.querySelectorAll('button').forEach(b=>b.disabled=false);}
  };
  document.body.append(veil);veil.showModal?.();document.addEventListener('keydown',keys,true);document.addEventListener('dm:login',login);window.dmViewHistory?.track?.(veil,{close:()=>{if(!busy)dismiss();}});veil.querySelector('[data-close]').focus({preventScroll:true});
  return veil;
 }
 function bindFrame(frame,{game,valid,status,onReady,onPlans,match}){
 let observer;
 const refresh=()=>{if(!valid())return;const doc=frame.contentDocument;if(!doc?.body)return;
 const data=status(),target=data?.plan==='free'&&data.remaining===0?[...doc.querySelectorAll('button:not([data-dm-extra-play])')].find(b=>!b.hidden&&b.getClientRects().length&&match(b)):null;
 // The ski game has a dedicated Premium card. Keep the free option outside it.
 const anchor=target?.closest('#promoBody .upgrade')||target;
 for(const old of doc.querySelectorAll('[data-dm-extra-play]'))if(!anchor||old.nextElementSibling!==anchor)old.remove();
 if(!anchor||anchor.previousElementSibling?.matches('[data-dm-extra-play]'))return;
 const b=doc.createElement('button');b.type='button';b.dataset.dmExtraPlay='1';
 b.setAttribute('aria-label','Reklam İzle · 1 Hak Daha Oyna');
 b.innerHTML='<span aria-hidden="true" style="flex:0 0 30px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#ffffff28;font-size:14px;line-height:1">▶</span><span style="min-width:0;white-space:normal;text-align:center;line-height:1.18;overflow-wrap:anywhere">Reklam İzle<br><span style="font-size:.86em;font-weight:800">1 Hak Daha Oyna</span></span>';
 // Do not copy the game's button class: it may enforce nowrap, oversized fonts or a red shadow.
 b.style.cssText='box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:100%;min-width:0;min-height:48px;height:auto;margin:0 0 8px;padding:8px 12px;flex:0 0 auto;background:linear-gradient(155deg,#168c83,#08665d);color:#fff;border:1px solid #70d8c6;border-radius:14px;box-shadow:0 3px 0 #07554f;text-shadow:none;font-family:inherit;font-size:clamp(14px,3.8vw,18px);font-weight:900;line-height:1.18;letter-spacing:normal;white-space:normal;cursor:pointer;pointer-events:auto';
 if(anchor!==target){
  b.style.width='94%';b.style.margin='0';
  if(!doc.getElementById('dm-extra-play-ski-style')){
   const style=doc.createElement('style');style.id='dm-extra-play-ski-style';
   style.textContent='#promoBody > [data-dm-extra-play] + .upgrade{padding:1.1cqh 3cqw 1.4cqh}#promoBody > [data-dm-extra-play] + .upgrade strong{font-size:min(5.05cqw,3cqh)}#promoBody > [data-dm-extra-play] + .upgrade .primary{margin:.8cqh 0 0;min-height:6cqh}#promoBody:has(> [data-dm-extra-play]){gap:.85cqh;padding-bottom:1.5cqw}#promoBody:has(> [data-dm-extra-play]) h2{font-size:min(6.9cqw,4.3cqh)}';
   doc.head.append(style);
  }
 }
 b.onclick=()=>{if(valid())open({game,onReady,onPlans})};anchor.before(b);};
 const loaded=()=>{observer?.disconnect();const doc=frame.contentDocument;if(!doc?.body)return;observer=new MutationObserver(refresh);observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']});refresh()};
 frame.addEventListener('load',loaded);frame.closest('dialog')?.addEventListener('close',()=>observer?.disconnect(),{once:true});return refresh;
 }
 window.dmPremiumPlayOffer={open,close,request,bindFrame};
})();
