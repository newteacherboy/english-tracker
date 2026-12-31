/* Compact, anchored user card. Opening it never navigates or redraws Friends. */
(()=>{'use strict';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
 const token=()=>localStorage.getItem('ing_token')||'';
 const norm=x=>String(x||'').trim().toLocaleLowerCase('tr');
 const leagues={yerel:'Yerel Lig',super:'Süper Lig',sampiyon:'Şampiyonlar Ligi'};
 const icons={message:'<rect x="3" y="4" width="18" height="14" rx="4"/><path d="m7 18-3 3v-5M8 9h8M8 13h5"/>',gift:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M3 6h18v4H3zM12 6v15M12 6C5 7 4 0 8 2c3 0 4 4 4 4Zm0 0c7 1 8-6 4-4-3 0-4 4-4 4Z"/>',duel:'<path d="m4 3 17 17M20 3 3 20M3 3l2 6 4-4-6-2Zm18 0-2 6-4-4 6-2ZM3 17l4 4M17 21l4-4"/>',follow:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M20 8v8M16 12h8"/>',congratulate:'<path d="M12 2l2.4 5.2L20 8l-4.1 3.8 1 5.7L12 14.8 7.1 17.5l1-5.7L4 8l5.6-.8L12 2z"/>',block:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',report:'<path d="M5 22V3c6-5 8 5 15 0v12c-7 5-9-5-15 0"/>'};
 const PUSH_URL='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/push';
 const RPC_URL='https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/';
 const RPC_KEY='sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF';
 const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k==='team-gift'?'gift':k]+'</svg>';
 let view=null,lastAnchor=null,cacheOwner='',cache=new Map();
 function setBlock(v,state){v.blocked=!!state.blocked;v.mine=!!state.mine;v.el.querySelector('[data-user-action="block"] span').textContent=v.mine?'Engeli Kaldır':'Engelle';paintActions(v);}
 function close(restore=true){if(!view)return;const v=view;view=null;v.controller.abort();v.el.remove();v.anchorEl?.removeAttribute('aria-expanded');if(restore&&v.origin?.isConnected)v.origin.focus?.({preventScroll:true});}
 function alive(v){return view===v&&v.owner===who()&&v.token===token()&&v.el.isConnected;}
 function place(v){
  if(!alive(v))return;
  const viewport=window.visualViewport,w=viewport?.width||innerWidth,h=viewport?.height||innerHeight,left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0;
  const r=v.anchorEl?.isConnected?v.anchorEl.getBoundingClientRect():v.rect;
  const safeTop=parseFloat(getComputedStyle(v.el).getPropertyValue('--uc-safe-top'))||0;
  const insetTop=Math.max(12,safeTop+8);
  if(v.ranking){const width=Math.min(480,w-16);v.el.style.width=width+'px';v.el.style.maxHeight=Math.max(120,h-insetTop-8)+'px';v.el.style.left=(left+(w-width)/2)+'px';v.el.style.top=Math.max(top+insetTop,top+h-v.el.offsetHeight)+'px';return;}
  v.el.style.maxHeight=Math.max(120,h-insetTop-16)+'px';v.el.style.width=Math.min(288,w-32)+'px';
  const box=v.el.getBoundingClientRect(),x=Math.max(left+12,Math.min(r.right+8,left+w-box.width-12));
  const y=Math.max(top+insetTop,Math.min(r.top-box.height+24,top+h-box.height-16));
  v.el.style.left=x+'px';v.el.style.top=y+'px';
  v.el.dataset.arrow=r.left+r.width/2<x?'left':'bottom';
  v.el.style.setProperty('--tip-y',Math.max(28,Math.min(box.height-28,r.top+r.height/2-y))+'px');
  v.el.style.setProperty('--tip-x',Math.max(22,Math.min(box.width-22,r.left+r.width/2-x))+'px');
 }
 function character(data){
  const k=data.character;
  const papi=window.dmPapiProfile?.markup(k?.papi,124);
  if(papi)return papi;
  try{if(k?.cins&&k.s&&window.dolapTamBoySVG)return window.dolapTamBoySVG({...window.KA_VARSAYILAN?.[k.cins],...k.s},k.cins,124);
  }catch{}
  return (window.dmStarterAvatar?.(data.name,124)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
 }
 const button=(action,label,cls='')=>'<button type="button" class="uc-action '+cls+'" data-user-action="'+action+'" aria-disabled="true">'+icon(action)+'<span>'+label+'</span></button>';
 const actionFeatures={message:'hazir_mesaj',gift:'enerji_hediye',duel:'duello',follow:'takip'};
 const ownReasons={message:'Kendine mesaj gönderemezsin.',gift:'Kendine hediye gönderemezsin.',duel:'Kendinle düello yapamazsın.',follow:'Kendini takip edemezsin.',congratulate:'Kendini tebrik edemezsin.',block:'Kendi hesabını engelleyemezsin.',report:'Kendini bildiremezsin.'};
 function unavailable(v,b){
  if(b.dataset.busy)return 'İşlemin tamamlanmasını bekle.';
  if(v.error)return v.error;
  if(!v.data)return 'Kullanıcı bilgileri yükleniyor. Biraz sonra tekrar dene.';
  const action=b.dataset.userAction;
  if(norm(v.id)===norm(v.owner))return ownReasons[action];
  if(v.blocked&&(actionFeatures[action]||action==='team-gift'||action==='congratulate'))return 'Engel kaldırılana kadar bu işlem kapalı.';
  if(action==='congratulate'&&v.congratulated)return 'Bugün bu arkadaşını zaten tebrik ettin! 🎉';
  if(action==='block'&&v.blocked&&!v.mine)return 'Bu engeli yalnızca engelleyen kişi kaldırabilir.';
  if(action==='team-gift')return v.gift?.sent?'Bugün bu takım arkadaşına enerji gönderdin.':'';
  const feature=actionFeatures[action];
  if(feature&&window.dmFeatureEnabled?.(feature)===false)return 'Bu özellik şu anda kullanıma kapalı.';
  if(feature&&window.dmProgression?.allowed?.(feature)===false){
   const required=Number(window.DijiProgressionCatalog?.gates?.[feature]),level=Number(window.dmProgression?.level?.());
   return required?'Bu işlem '+required+'. seviyede açılır.'+(level?' Şu an '+level+'. seviyedesin.':''):'Bu işlem şu an hesabın için açık değil.';
  }
  return '';
 }
 function paintActions(v){v.el.querySelectorAll('[data-user-action]').forEach(b=>{const reason=unavailable(v,b);b.disabled=false;b.setAttribute('aria-disabled',String(!!reason));if(reason)b.title=reason;else b.removeAttribute('title');});}
 function notice(v,message){
  if(!alive(v))return;const n=v.el.querySelector('.uc-notice');n.hidden=false;n.textContent=message;
  (window.yoToast||window.maToast)?.(message);place(v);
 }
 function paintGift(v,result){
  const b=v.el.querySelector('[data-user-action="team-gift"]');
  if(!result.eligible){b?.remove();v.gift=null;place(v);return;}
  v.gift=result;
  if(!b)v.el.querySelector('.uc-actions').insertAdjacentHTML('beforeend',button('team-gift','','uc-team-gift'));
  const control=v.el.querySelector('[data-user-action="team-gift"]');
  control.querySelector('span').textContent=result.sent?'✓ '+result.amount+' enerji gönderildi':result.amount+' Enerji Hediye Et';
  paintActions(v);place(v);
 }
 async function open(id,anchor,{teamMember}={}){

  id=id==='ben'?who():String(id||'').trim();if(!id)return;
  const anchorEl=anchor?.getBoundingClientRect?anchor:lastAnchor?.el;
  const rect=anchor?.left!==undefined?anchor:anchorEl?.getBoundingClientRect?.()||lastAnchor?.rect||{left:20,right:52,top:innerHeight*.7,width:32,height:32};
  const origin=anchorEl?.matches?.('button,a,[tabindex]')?anchorEl:document.activeElement;
  close(false);
  const account=who()+'|'+token();if(cacheOwner!==account){cache.clear();cacheOwner=account;}
  const el=document.createElement('section');el.id='dmUserCard';el.className='dm-user-card';el.setAttribute('role','dialog');el.setAttribute('aria-modal','false');el.setAttribute('aria-labelledby','dmUserCardName');
  el.innerHTML='<button type="button" class="uc-close" aria-label="Bilgi kartını kapat">×</button><div class="uc-identity"><div class="uc-character" aria-label="Profil resmi"></div><div class="uc-details"><h2 id="dmUserCardName">'+esc(id)+'</h2><div class="uc-stats" aria-live="polite">Yükleniyor…</div></div></div><div class="uc-actions">'+button('congratulate','🎉 Tebrik Et','uc-congratulate')+button('duel','Düelloya Davet Et','uc-primary')+button('follow','Takip Et','uc-follow')+'</div><footer>'+button('block','Engelle')+button('report','Kullanıcıyı Bildir')+'</footer><p class="uc-notice" role="status" hidden></p>';
  const ranking=!!anchorEl?.closest?.('.dm-r66,.r66-layer');if(ranking){el.classList.add('r66-user-card');el.insertAdjacentHTML('afterbegin','<h2 class="r66-card-title">Oyuncu kartı</h2>');}
  const v={el,ranking,anchorEl,rect,origin,owner:who(),token:token(),id,controller:new AbortController(),data:null,error:'',teamMember};view=v;(anchorEl?.closest('dialog[open]')||document.body).append(el);anchorEl?.setAttribute('aria-expanded','true');
  el.querySelector('.uc-close').onclick=()=>close();el.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-user-action]');if(b)void act(v,b);});
  paintActions(v);place(v);el.querySelector('.uc-close').focus({preventScroll:true});
  try{
   let data=cache.get(id);if(!data||Date.now()-data.at>30000){
    const response=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:v.controller.signal,body:JSON.stringify({islem:'kullaniciBilgiKarti',kullanici:id,t:v.token})});
    data=await response.json();if(!response.ok||data.ok===false){
     const state=await window.dmMeduPro.api('sosyalDurum',{alici:id}).catch(()=>null);if(!alive(v))return;
     if(state?.mine){v.data={name:id};el.querySelector('.uc-stats').textContent='Engellediğin kullanıcı';setBlock(v,state);place(v);return;}
     throw Error(data.mesaj||'Kullanıcı bilgisi alınamadı.');
    }
    if(!alive(v))return;data={...data,at:Date.now()};cache.set(id,data);if(cache.size>30)cache.delete(cache.keys().next().value);
   }
   if(!alive(v))return;v.data=data;v.id=data.name;
   el.querySelector('#dmUserCardName').textContent=data.name;
   const portrait=el.querySelector('.uc-character');
   portrait.innerHTML=character(data);window.dmMemberAvatar?.bind(portrait,data.name,data.membership_tier);
   const label=window.dmMemberAvatar?.label(data.name,data.membership_tier);
   if(label)el.querySelector('#dmUserCardName').insertAdjacentHTML('afterend',label);
   el.querySelector('.uc-stats').innerHTML='<span><i aria-hidden="true">🏆</i>'+esc(leagues[data.league]||'Lig henüz açılmadı')+'</span><span><i aria-hidden="true">🔥</i>'+Math.max(0,Number(data.streak)||0)+' gün seri</span><span><i aria-hidden="true">▥</i>'+Math.max(1,Number(data.level)||1)+'. seviye</span>';
   if(v.ranking&&v.anchorEl?.dataset?.r66Rank&&v.anchorEl?.dataset?.r66Xp){
    const rank=document.createElement('p');rank.className='r66-card-rank';rank.textContent=v.anchorEl.dataset.r66Rank+'. sıra · '+v.anchorEl.dataset.r66Xp+' XP';el.querySelector('#dmUserCardName').insertAdjacentElement('afterend',rank);
   }
   const own=norm(v.id)===norm(v.owner);setBlock(v,{});
   const following=typeof maTakip!=='undefined'&&maTakip.has(v.id);el.querySelector('[data-user-action="follow"] span').textContent=following?'Takip Ediliyor':'Takip Et';
   if(own){const n=el.querySelector('.uc-notice');n.hidden=false;n.textContent='Bu senin bilgi kartın.';}place(v);
   if(teamMember&&!own){
    try{
     const gift=await window.dmTeam.energyGift(teamMember);
     if(alive(v)&&!v.blocked)paintGift(v,gift);
    }catch(e){if(!v.blocked)notice(v,e.message);}
   }
  }catch(e){if(!alive(v)||e.name==='AbortError')return;v.error=e.message;el.querySelector('.uc-stats').textContent=e.message;paintActions(v);place(v);}
 }
 async function act(v,b){
  if(!alive(v))return;const reason=unavailable(v,b);if(reason){const feature={message:'hazir_mesaj',gift:'enerji_hediye',duel:'duello',follow:'takip'}[b.dataset.userAction];if(feature&&window.dmProgression?.allowed?.(feature)===false&&norm(v.id)!==norm(who())&&!v.blocked)window.dmProgression.require(feature);notice(v,reason);return;}
  const action=b.dataset.userAction,id=v.id,feature=actionFeatures[action];
  if(feature&&window.dmProgression?.require&&!window.dmProgression.require(feature)){notice(v,'Bu işlem şu an hesabın için açık değil.');return;}
  if(action==='duel'){close(false);return window.dmWordRace?.chooseTarget?.(id);}
  if(action==='report'){close(false);return window.dmSocialSafety?.report('user',id);}
  b.dataset.busy='true';b.setAttribute('aria-busy','true');paintActions(v);
  try{
   if(action==='congratulate'){
    const r=await fetch(RPC_URL+'dm_student_congratulate',{method:'POST',headers:{'Content-Type':'application/json',apikey:RPC_KEY},body:JSON.stringify({p_token:v.token,p_target:id}),signal:AbortSignal.timeout(10000)});
    const res=await r.json().catch(()=>({}));
    if(!alive(v))return;
    if(!r.ok||res?.ok===false)throw Error(res?.message||'Tebrik gönderilemedi.');
    v.congratulated=true;
    b.classList.add('is-sent');
    b.querySelector('span').textContent='✨ Tebrik Edildi!';
    if(!res.already&&res.id){
     fetch(PUSH_URL,{method:'POST',headers:{'Content-Type':'application/json','x-diji-token':v.token},body:JSON.stringify({action:'congratulate',congratsId:res.id})}).catch(()=>{});
    }
    notice(v,res.already?res.message:id+' tebrik edildi! 🎉');
   }else if(action==='team-gift'){
    const gift=await window.dmTeam.energyGift(v.teamMember,v.gift.amount);
    if(!alive(v))return;
    paintGift(v,gift);
    notice(v,gift.sent?gift.amount+' enerji hediye edildi.':gift.message||'Bu üyeye artık enerji gönderemezsin.');
   }else if(action==='follow'){
    await window.maTakipDegistir(id);
    if(alive(v)){const t=typeof maTakip!=='undefined'&&maTakip.has(id);b.innerHTML=icon('follow')+'<span>'+(t?'Takip Ediliyor':'Takip Et')+'</span>';}
   }else if(action==='block'){
    const removing=v.mine;
    await window.dmMeduPro.api(removing?'ogrenciEngelKaldir':'ogrenciEngelle',{alici:id});if(!alive(v))return;
    if(!removing&&typeof maTakip!=='undefined')maTakip.delete(id);cache.clear();
    if(removing){close(false);window.maTumGetir?.();window.maToast?.('Engel kaldırıldı.');return;}
    setBlock(v,{blocked:true,mine:true});paintGift(v,{eligible:false});v.el.querySelector('.uc-stats').textContent='Engellediğin kullanıcı';v.el.querySelector('.uc-character').removeAttribute('data-dm-avatar');v.el.querySelector('.uc-character').replaceChildren();v.el.querySelector('.dm-avatar-label')?.remove();
    v.el.querySelector('[data-user-action="follow"] span').textContent='Takip Et';window.maCiz?.();notice(v,'Kullanıcı engellendi.');
   }
  }catch(e){notice(v,e.message);}
  finally{if(alive(v)){delete b.dataset.busy;b.removeAttribute('aria-busy');paintActions(v);}}
 }
 document.addEventListener('click',e=>{
  if(view&&!view.el.contains(e.target))close(false);
  const el=e.target.closest?.('[data-person],[data-o],[data-lig-person]');
  lastAnchor=el?{el,rect:el.getBoundingClientRect()}:null;
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&view){e.preventDefault();e.stopImmediatePropagation();close();}},true);
 document.addEventListener('scroll',e=>{if(view&&!view.el.contains(e.target))close(false);},true);
 window.addEventListener('resize',()=>{if(view)place(view);});window.visualViewport?.addEventListener('resize',()=>{if(view)place(view);});
 document.addEventListener('dm:login',()=>{close(false);cache.clear();});
 document.addEventListener('dm:state',()=>{cache.clear();if(view&&(!alive(view)||!document.getElementById('tab-meduakis')?.classList.contains('active')))close(false);});
 const root=document.getElementById('tab-meduakis');if(root)new MutationObserver(()=>{if(view&&!root.classList.contains('active'))close(false);}).observe(root,{attributes:true,attributeFilter:['class']});
 window.dmUserCard={open,close,invalidate:()=>{cache.clear();close(false);}};
})();
