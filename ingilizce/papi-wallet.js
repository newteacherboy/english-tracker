/* One compact status strip, reused across the six destinations. No economy writes. */
(()=>{'use strict';
const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const hud=document.createElement('div');hud.className='dm-papi-wallet dm-unified-wallet';hud.setAttribute('aria-label','Enerji, altın, XP, günlük enerji hediyesi ve bildirimler');
hud.innerHTML='<i class="dm-pw-art dm-pw-papi" aria-hidden="true"></i>'+['energy','gold','xp'].map(key=>'<button type="button" data-pw="'+key+'"><i class="dm-pw-art dm-pw-'+key+'" aria-hidden="true"></i><span class="dm-pw-copy"><b data-pw-value></b>'+'</span></button>').join('');
hud.querySelector('.dm-pw-energy').innerHTML='<span class="dm-pw-battery-fill"></span>';
const daily=document.createElement('button');daily.type='button';daily.className='dm-daily-streak-button';daily.dataset.dmDailyStreak='';daily.hidden=true;
daily.classList.add('dm-dg-button');daily.setAttribute('aria-label','Günlük enerji hediyesi');daily.onclick=()=>window.DijiDailyGift?.open();
const buttons=Object.fromEntries([...hud.querySelectorAll('[data-pw]')].map(e=>[e.dataset.pw,e]));
buttons.energy.onclick=()=>window.dijiEnerjiPaneliAc?.();buttons.gold.onclick=()=>window.magazaAc?.();buttons.xp.onclick=()=>window.dmIlerlememAc?.();
const activity='#dmStoryLesson,#bzPerde #bzAlan,.game-modal-overlay,#wordWheel,#papiCards,#harfBahcesiOverlay,#baOyunEkrani,#kpKelimeOyunEkrani,#kmPanel .km-sec,#seviyeDisLinkOverlay';
const profileScreens='#tab-ilerlemem.active,#tab-basarilarim.active,#tab-sanaozel.active,.dg-library,#dmWordReview';
const eligibleHost=e=>visible(e)&&!e.closest('[inert],[aria-hidden="true"],[data-dm-nav-suspended]');
const selectors=['#tab-dunya .rt-medal-header','#tab-dunya .rt-top','#tab-aktiviteler .gg-brand','#tab-meduakis.active.fr-home-view .fr-wallet-host','#tab-derscalis .su-levels-heading','#tab-magaza .ds-header','.dc-fullscreen-overlay.active header'];
const finite=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
const format=n=>finite(n).toLocaleString('tr-TR');
const compact=n=>finite(n)>=10000?new Intl.NumberFormat('tr-TR',{notation:'compact',maximumFractionDigits:1}).format(finite(n)):format(n);
function detach(){window.dmNotificationCenter?.detach();hud.parentElement?.classList.remove('dm-has-wallet');hud.remove();}
function run(){
 if(typeof aktifOgrenciAdi==='undefined'||!aktifOgrenciAdi){detach();return;}
 if([...document.querySelectorAll(activity)].some(visible)||[...document.querySelectorAll(profileScreens)].some(eligibleHost)){detach();return;}
 const friends=document.getElementById('tab-meduakis');
 const duel=document.getElementById('dmDuelHome');
 if(visible(duel)){detach();return;}
 const friendsOpen=visible(friends);
 const shop=document.querySelector('#tab-magaza.active');
 const shopOpen=eligibleHost(shop);
 const host=shopOpen?shop.querySelector('.ds-header'):friendsOpen?friends.querySelector('.fr-wallet-host'):selectors.flatMap(s=>[...document.querySelectorAll(s)]).find(eligibleHost);
 if(!host||(!shopOpen&&friendsOpen&&!friends.classList.contains('fr-home-view'))){detach();return;}
 const mode=shopOpen?'shop':friendsOpen&&friends.classList.contains('fr-team-view')?'compact':'full';
 const compactHud=mode==='compact';
 const routeHud=host.matches('#tab-dunya .rt-medal-header');
 hud.classList.toggle('dm-parkur-wallet',routeHud);
 hud.dataset.walletMode=mode;
 hud.classList.toggle('dm-wallet-energy-xp',compactHud);
 hud.setAttribute('aria-label',({shop:'Altın ve enerji',compact:'Enerji ve XP',full:'Enerji, altın, XP, günlük enerji hediyesi ve bildirimler'})[mode]);
 if(routeHud)hud.setAttribute('aria-label','Enerji, altın, günlük enerji hediyesi ve bildirimler');
 buttons.gold.hidden=compactHud;
 buttons.xp.hidden=mode==='shop'||routeHud;
 if(hud.parentElement!==host){detach();host.prepend(hud);host.classList.add('dm-has-wallet');window.dispatchEvent(new Event('resize'));}
 const dailyVisible=mode==='full'&&!!window.DijiDailyGift&&!window.dmGuestMode&&!['teacher','dijimedu_demo'].includes(String(aktifOgrenciAdi).toLowerCase())&&!window.dmTeacherPortalMode&&(!window.siniftaOynananOgrenci);
 if(dailyVisible){daily.hidden=false;if(daily.parentElement!==hud)hud.append(daily);}else{daily.remove();}
 const bellVisible=mode==='full'&&dailyVisible&&!!window.dmNotificationCenter;
 if(bellVisible)window.dmNotificationCenter.mount(hud);else window.dmNotificationCenter?.detach();
 hud.classList.toggle('dm-has-daily-streak',dailyVisible);hud.classList.toggle('dm-has-center',bellVisible);window.DijiDailyGift?.decorateButton(daily);if(dailyVisible)window.DijiDailyGift?.onParkurVisible();
 const y=typeof yo==='undefined'?{}:yo||{},level=window.dmProgression?.level?.()||1;
 const energy=window.genelEnerjiKalan,held=key=>window.dmRewardFx?.held?.(key)||0;
 const displayedEnergy=energy==null?null:finite(energy-held('energy'));
 const capacity=Number(window.genelEnerjiMax)||30;
 if(routeHud){
  const charge=Math.min(100,displayedEnergy/capacity*100)+'%';
  if(hud.style.getPropertyValue('--dm-battery-charge')!==charge)hud.style.setProperty('--dm-battery-charge',charge);
 }
 const values={energy:displayedEnergy==null?'—':format(displayedEnergy),gold:compact(finite(y.altin)-held('gold')),xp:compact(finite(y.totalXp)-held('xp'))};
 const labels={energy:'Enerji paketleri · '+values.energy+(routeHud&&displayedEnergy!=null?' / '+format(capacity):''),gold:'Altınlarım ve mağaza · '+format(y.altin)+' altın',xp:'XP ve ilerlemem · '+format(y.totalXp)+' XP · Seviye '+level};
 for(const [key,value] of Object.entries(values)){
  const button=buttons[key],text=button.querySelector('[data-pw-value]');
  if(text.textContent!==value)text.textContent=value;
  if(button.getAttribute('aria-label')!==labels[key]){
   button.setAttribute('aria-label',labels[key]);
   button.title=labels[key];
  }
 }

}
function refresh(){run();if(typeof aktifOgrenciAdi!=='undefined'&&aktifOgrenciAdi)window.dmDayNightTheme?.updateHint();}
let queued=false;function schedule(){if(queued||document.hidden)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}
// Destination changes update in the next frame; value-only changes retain the icon DOM.
const relevant=selectors.join(',')+','+activity+','+profileScreens+',.dc-fullscreen-overlay,#panel-alani,#dmDuelHome';
new MutationObserver(ms=>{if(ms.some(m=>{
 if(hud.contains(m.target)||m.target===hud)return false;
 if(m.type==='attributes')return m.target.matches?.(relevant);
 const nodes=[...m.addedNodes,...m.removedNodes].filter(n=>n.nodeType===1&&n!==hud);
 return nodes.some(n=>n.matches(relevant)||n.querySelector(relevant))||nodes.length>0&&m.target.matches?.(relevant);
} ))schedule();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden','inert','aria-hidden','data-dm-nav-suspended']});
setInterval(()=>{if(!document.hidden)refresh();},1000);
for(const name of ['dm:login','dm:state','dm:view-restored','dm:duel-home-close'])document.addEventListener(name,schedule);
document.addEventListener('visibilitychange',schedule);
window.DijiMeduPapiWallet={refresh};refresh();
})();
