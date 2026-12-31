/* The Parkur status strip reads the existing balance and reward state. */
(()=>{'use strict';
const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const hud=document.createElement('div');hud.className='dm-papi-wallet dm-unified-wallet';hud.setAttribute('aria-label','Enerji, altın, XP, günlük enerji hediyesi ve bildirimler');
hud.innerHTML='<i class="dm-pw-art dm-pw-papi" aria-hidden="true"></i>'+['energy','gold','xp'].map(key=>'<button type="button" data-pw="'+key+'"><i class="dm-pw-art dm-pw-'+key+'" aria-hidden="true"></i><span class="dm-pw-copy"><b data-pw-value></b>'+'</span></button>').join('');
hud.querySelector('.dm-pw-energy').innerHTML='<span class="dm-pw-battery-fill"></span>';
const vault=document.createElement('button');vault.type='button';vault.className='dm-vault26';vault.setAttribute('aria-label','Sandıklarım ve başarılar');vault.innerHTML='<img width="34" height="34" alt="" src="journey26/chest.webp">';
let vaultDialog=null;
function closeVault(){vaultDialog?.close();vaultDialog?.remove();vaultDialog=null;}
function vaultOpen(){
 if(vaultDialog||!vault.isConnected||window.dmGuestMode||window.dmTeacherPortalMode||window.siniftaOynananOgrenci)return;
 const session=sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token');
 if(!session||typeof aktifOgrenciAdi==='undefined'||['teacher','dijimedu_demo'].includes(String(aktifOgrenciAdi).toLowerCase()))return;
 const owner=String(aktifOgrenciAdi);const d=document.createElement('dialog');d.className='dm-vault-dialog';d.setAttribute('aria-labelledby','dmVaultTitle');vaultDialog=d;
 d.innerHTML='<div class="dm-vault-head"><h2 id="dmVaultTitle">Yolculuğum</h2><button type="button" aria-label="Kapat" data-vault-close>×</button></div><section class="dm-vault-hero"><div><small>PARKUR HAZİNELERİ</small><h3></h3><p>Her adım bir başarı!</p></div><div class="dm-vault-bird">'+(window.dmStudentIntroPapi?.('merhaba')||'')+'</div></section><div class="dm-vault-options"></div>';
 const l=window.dmProgression?.level?.();d.querySelector('h3').textContent=Number.isFinite(l)?l+'. seviye':'Yolum';
 const opts=[['Hazine sandıklarım',window.dmProgression?.chests],['Seviye ve başarılarım',window.dmProgressPanel?.open],['Ajandam',window.dmLearningCompanion?.openPlan],['Başarı belgelerim',window.dmGraduations?.openLibrary]];
 for(const [name,fn] of opts){if(typeof fn!=='function')continue;const b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{const same=session===(sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token'))&&typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi)===owner&&!window.dmGuestMode&&!window.dmTeacherPortalMode&&!window.siniftaOynananOgrenci;closeVault();if(same)void fn();};d.querySelector('.dm-vault-options').append(b);}
 d.querySelector('[data-vault-close]').onclick=closeVault;d.oncancel=e=>{e.preventDefault();closeVault();};d.onclose=()=>{if(vaultDialog===d){d.remove();vaultDialog=null;}};document.body.append(d);d.showModal();
}
for(const event of ['dm:logout','dm:login','dm:duel-home-close'])document.addEventListener(event,closeVault);
vault.onclick=vaultOpen;
const daily=document.createElement('button');daily.type='button';daily.className='dm-daily-streak-button';daily.dataset.dmDailyStreak='';daily.hidden=true;
daily.classList.add('dm-dg-button');daily.setAttribute('aria-label','Günlük enerji hediyesi');daily.onclick=()=>window.DijiDailyGift?.open();
const buttons=Object.fromEntries([...hud.querySelectorAll('[data-pw]')].map(e=>[e.dataset.pw,e]));
buttons.energy.onclick=()=>window.dijiEnerjiPaneliAc?.();buttons.gold.onclick=()=>window.dmJourney26 ? window.dmJourney26.coins() : window.magazaAc?.();buttons.xp.onclick=()=>window.dmIlerlememAc?.();
function addLabIcon(button,kind){
 if(!button||button.querySelector('.dm-lab-art'))return;
 const icon=document.createElement('span');
 icon.className='dm-lab-art dm-lab-'+kind;
 icon.setAttribute('aria-hidden','true');
 icon.innerHTML='<i class="dm-lab-a"></i><i class="dm-lab-b"></i><i class="dm-lab-c"></i><span class="dm-lab-spark">✦</span>';
 button.prepend(icon);
}
addLabIcon(buttons.energy,'potion');
addLabIcon(buttons.gold,'ingot');
const activity='#dmStoryLesson,#bzPerde #bzAlan,.game-modal-overlay,#wordWheel,#papiCards,#harfBahcesiOverlay,#baOyunEkrani,#kpKelimeOyunEkrani,#kmPanel .km-sec,#seviyeDisLinkOverlay';
const profileScreens='#tab-ilerlemem.active,#tab-basarilarim.active,#tab-sanaozel.active,.dg-library,#dmWordReview';
const eligibleHost=e=>visible(e)&&!e.closest('[inert],[aria-hidden="true"],[data-dm-nav-suspended]');
const selectors=['#tab-dunya.active .rt-medal-header'];
const finite=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
const format=n=>finite(n).toLocaleString('tr-TR');
const compact=n=>finite(n)>=10000?new Intl.NumberFormat('tr-TR',{notation:'compact',maximumFractionDigits:1}).format(finite(n)):format(n);
function detach(){closeVault();window.dmNotificationCenter?.detach();hud.parentElement?.classList.remove('dm-has-wallet');hud.remove();}
function run(){
 if(typeof aktifOgrenciAdi==='undefined'||!aktifOgrenciAdi){detach();return;}
 if([...document.querySelectorAll(activity)].some(visible)||[...document.querySelectorAll(profileScreens)].some(eligibleHost)){detach();return;}
 if(visible(document.getElementById('dmDuelHome'))){detach();return;}
 const host=selectors.flatMap(selector=>[...document.querySelectorAll(selector)]).find(eligibleHost);
 if(!host){detach();return;}
 hud.dataset.walletMode='full';
 hud.classList.add('dm-parkur-wallet');
 hud.setAttribute('aria-label','Enerji, altın, günlük enerji hediyesi ve bildirimler');
 buttons.xp.hidden=true;
 if(hud.parentElement!==host){detach();host.prepend(hud);host.classList.add('dm-has-wallet');window.dispatchEvent(new Event('resize'));}
 const personal=!window.dmGuestMode&&!['teacher','dijimedu_demo'].includes(String(aktifOgrenciAdi).toLowerCase())&&!window.dmTeacherPortalMode&&(!window.siniftaOynananOgrenci);
 const dailyVisible=personal&&!!window.DijiDailyGift;
 if(personal&&window.dmProgression?.chests){if(vault.parentElement!==hud)buttons.xp.after(vault)}else vault.remove();
 if(dailyVisible){daily.hidden=false;if(daily.parentElement!==hud)hud.append(daily);}else{daily.remove();}
 const bellVisible=personal&&!!window.dmNotificationCenter;
 if(bellVisible)window.dmNotificationCenter.mount(hud);else window.dmNotificationCenter?.detach();
 hud.classList.toggle('dm-has-daily-streak',dailyVisible);hud.classList.toggle('dm-has-center',bellVisible);window.DijiDailyGift?.decorateButton(daily);if(dailyVisible)window.DijiDailyGift?.onParkurVisible();
 if(dailyVisible)addLabIcon(daily,'capsule');

 const y=typeof yo==='undefined'?{}:yo||{},level=window.dmProgression?.level?.()||1;
 const energy=window.genelEnerjiKalan,held=key=>window.dmRewardFx?.held?.(key)||0;
 const displayedEnergy=energy==null?null:finite(energy-held('energy'));
 const capacity=Number(window.genelEnerjiMax)||30;
 const charge=Math.min(100,displayedEnergy/capacity*100)+'%';
 if(hud.style.getPropertyValue('--dm-battery-charge')!==charge)hud.style.setProperty('--dm-battery-charge',charge);
 const values={energy:displayedEnergy==null?'—':format(displayedEnergy),gold:compact(finite(y.altin)-held('gold')),xp:compact(finite(y.totalXp)-held('xp'))};
 const labels={energy:'Enerji paketleri · '+values.energy+(displayedEnergy!=null?' / '+format(capacity):''),gold:'Altınlarım · '+format(y.altin)+' altın',xp:'XP ve ilerlemem · '+format(y.totalXp)+' XP · Seviye '+level};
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
