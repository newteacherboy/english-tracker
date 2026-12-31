/* Daily energy gift — one status read per Turkish day, explicit atomic claim. */
(()=>{'use strict';
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'').trim();
const token=()=>localStorage.getItem('ing_token')||'';
const eligible=()=>!!who()&&!!token()&&!['teacher','dijimedu_demo'].includes(who().toLowerCase())&&!window.dmGuestMode&&!window.dmTeacherPortalMode&&!(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci);
const date=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const key=()=> 'dm_daily_energy_v2:'+who().toLocaleLowerCase('tr');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gift=()=>'<span class="dm-dg-box" aria-hidden="true"><svg viewBox="0 0 100 100"><path fill="#ff9b98" d="M48 27C23 25 11 10 26 7c12-3 23 8 24 20C51 11 64 4 76 8c14 5 1 20-24 20Z"/><path fill="#dc414d" d="M15 37h70v45Q85 91 76 91H24q-9 0-9-9Z"/><path fill="#fa626b" d="M20 39h59v39q0 8-8 8H28q-8 0-8-8Z"/><rect x="9" y="29" width="82" height="20" rx="7" fill="#ff8586"/><path d="M42 29h16v62H42z" fill="#fff0ee"/><path d="M44 29h6v62h-6z" fill="#ffd4d0"/><path d="M16 34h66" stroke="#ffd0ce" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="27" r="6" fill="#fff2ed"/></svg><i>✦</i><i>✧</i><i>✦</i></span>';
let owner='',state=null,request=null,lastError=0,layer=null,origin=null,bubble=null,reminded='',epoch=0,busy=false,error='',latestAdded=0,celebrate=false,shieldConfirmation=false,shieldMessage='',shieldView=false;
function playDailySound(claiming){
 const audio=window.dmNoticeSurface?.audioContext?.();
 if(!audio)return;
 const play=()=>{
  if(audio.state!=='running'||document.hidden)return;
  const now=audio.currentTime;
  const frequencies=claiming?[659.25,880,1318.51]:[523.25,783.99];
  frequencies.forEach((frequency,index)=>{
   const at=now+index*.065;
   const tone=audio.createOscillator(),gain=audio.createGain();
   tone.type=claiming?'triangle':'sine';
   tone.frequency.value=frequency;
   gain.gain.setValueAtTime(.0001,at);
   gain.gain.exponentialRampToValueAtTime(.055,at+.014);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.18);
   tone.connect(gain);
   gain.connect(audio.destination);
   tone.start(at);
   tone.stop(at+.19);
   tone.onended=()=>{tone.disconnect();gain.disconnect();};
  });
 };
 try{
  if(audio.state==='running')play();
  else void audio.resume().then(play).catch(()=>{});
 }catch{ /* Sound does not interrupt the reward. */ }
}
function closeBubble(){bubble?.remove();bubble=null;}
function close(){layer?.remove();layer=null;latestAdded=0;celebrate=false;shieldConfirmation=false;shieldMessage='';shieldView=false;if(origin?.isConnected)origin.focus({preventScroll:true});origin=null;}
function reset(){const id=who()+'|'+token();if(id===owner)return;owner=id;epoch++;close();closeBubble();state=null;request=null;busy=false;error='';lastError=0;latestAdded=0;reminded='';if(eligible())try{const v=JSON.parse(localStorage.getItem(key())||'null');if(v?.day===date())state=v;}catch{}}
function save(d){state=d;try{localStorage.setItem(key(),JSON.stringify(d));}catch{}}
function decorateButton(button){if(!button)return;reset();if(!button.querySelector('.dm-dg-box')){button.classList.remove('dm-tuy-button');button.classList.add('dm-dg-button');button.innerHTML=gift()+'<b data-daily-count>·</b>';}
 const value=state?.day===date()?state.claimed?'✓':'+'+state.amount:'·';const label=state?.claimed?'Günlük enerji hediyen alındı':'Günlük enerji hediyesi'+(state?' · '+state.amount+' enerji':'');const n=button.querySelector('[data-daily-count]');if(n.textContent!==value)n.textContent=value;button.setAttribute('aria-label',label);button.title=label;button.classList.toggle('is-claimed',!!state?.claimed);}
function decorateAll(){document.querySelectorAll('[data-dm-daily-streak]').forEach(decorateButton);}
async function call(action){
 const u=typeof apiURL==='string'?apiURL.replace(/\/diji-api(?:\?.*)?$/,'/papi-rewards'):'';
 if(!u.endsWith('/papi-rewards'))throw Error('Bağlantı kurulamadı.');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,t:token()}),signal:controller.signal});const d=await r.json();
 if(!r.ok||!d?.ok||!Number.isInteger(d.cycleDay)||d.cycleDay<1||d.cycleDay>15)throw Error(d?.mesaj||'Hediye yüklenemedi. Tekrar dene.');return d;}
 finally{clearTimeout(timeout);}
}
function showReminder(){if(window.dmPapiNotices?.quietAnnouncements?.()||!eligible()||!state||state.day!==date()||state.claimed||layer||document.hidden||!document.getElementById('tab-dunya')?.classList.contains('active')||document.querySelector('[role="dialog"][aria-modal="true"],#dmStoryLesson'))return;
 const mark=key()+':notice:'+date();if(reminded===mark)return;try{if(localStorage.getItem(mark))return;}catch{}const b=document.querySelector('#tab-dunya [data-dm-daily-streak]');if(!b||!b.getClientRects().length)return;
 reminded=mark;try{localStorage.setItem(mark,'1');}catch{}closeBubble();bubble=document.createElement('div');bubble.className='dm-dg-reminder';bubble.setAttribute('role','status');bubble.innerHTML='<span>Günlük enerji hediyen hazır.</span><button type="button" aria-label="Hatırlatmayı kapat">×</button>';document.body.append(bubble);const r=b.getBoundingClientRect();bubble.style.top=Math.min(innerHeight-95,r.bottom+8)+'px';bubble.style.right=Math.max(8,innerWidth-r.right-8)+'px';bubble.querySelector('button').onclick=closeBubble;setTimeout(closeBubble,7500);
}
async function check(options={}){reset();if(!eligible())return;if(busy)return state;if(state?.day===date()&&!options.force){showReminder();return state;}if(request)return request;if(!options.force&&Date.now()-lastError<60000)return;
 const at=epoch;const task=(async()=>{try{const d=await call('daily_status');if(at!==epoch)return;save(d);error='';decorateAll();if(layer)render();else showReminder();return d;}catch(e){if(at===epoch){lastError=Date.now();error=e.message;if(layer)render();}}})();request=task;if(layer)render();try{return await task;}finally{if(request===task){request=null;if(layer)render();}}}
function shieldIcon(){
 return '<svg class="dm-dg-shield-icon" viewBox="0 0 72 80" aria-hidden="true"><path d="M36 3C26 9 17 13 7 16v23c0 15 12 28 29 38 17-10 29-23 29-38V16C55 13 46 9 36 3Z" fill="#6644ba"/><path d="M36 3C26 9 17 13 7 16v21c0 15 12 28 29 38 17-10 29-23 29-38V16C55 13 46 9 36 3Z" fill="#7e66dc" stroke="#b3bcfb" stroke-width="2"/><path d="M36 10c-8 5-16 8-23 11v16c0 11 8 22 23 32 15-10 23-21 23-32V21c-7-3-15-6-23-11Z" fill="#546ade"/><path d="M36 10c-8 5-16 8-23 11v16c0 11 8 22 23 32Z" fill="#52b7f9"/><path d="m24 36 9 10 15-18" fill="none" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function shieldSection(d){
 if(!Number.isInteger(d?.shieldCount))return '';
 const count=d.shieldCount;
 const adReady=typeof window.dmWatchShieldAd==='function'&&window.dmAndroidPlacements?.rewardEnabled?.()!==false&&window.DijiReklam?.reklamGosterilsinMi?.()!==false;
 const free=d.plan==='free';
 const nextPlan=d.plan==='pro'?'premium_pro':'pro';
 const canCompare=['free','pro'].includes(d.plan)&&typeof window.DMSatis?.planlar==='function';
 const action=d.shieldUsed?'<span class="dm-dg-shield-state">✓ Korundu</span>':
   count>0?(d.missedDays===1?'<button type="button" data-dg-shield="use">Kullan</button>':''):
   free?(adReady?'<button type="button" data-dg-shield="ad">Reklam izle · +1</button>':''):
   '<button type="button" data-dg-shield="buy">150 altın</button>';
 return '<div class="dm-dg-shield"><div class="dm-dg-shield-row">'+shieldIcon()+
  '<div><b>Seri kalkanı</b><small>'+(count?'Çantanda '+count+' kalkan var':'Çantanda kalkan yok')+'</small></div>'+action+'</div>'+
  (free&&!count&&!adReady?'<p class="dm-dg-shield-note">Reklamla kalkan kazanmak için DijiMedu’yu telefon uygulamasından aç.</p>':'')+
  '<details class="dm-dg-shield-rules"><summary>Nasıl alınır?</summary><p>Free hesaplara bir kez 1 kalkan hediye edilir. Çantan boşaldığında tamamladığın her reklam 1 kalkan kazandırır.</p><p>Pro her ay 2, Premium Pro her ay 5 kalkan içerir. Mağazadan 150 altına bir kalkan da alabilirsin.</p><p>Kalkan, kaçırdığın tek bir günü korur. Kalkan kullanmazsan veya iki gün üst üste kaçırırsan enerji serin 1. günden başlar.</p></details>'+
  (canCompare?'<button type="button" class="dm-dg-shield-upgrade" data-dg-plan="'+nextPlan+'"><span>'+(free?'Pro 2 · Premium Pro 5 kalkan / ay':'Premium Pro ile ayda 5 kalkan')+'</span><b>Paketleri incele ›</b></button>':'')+
  (shieldMessage?'<p class="dm-dg-shield-note" role="status">'+esc(shieldMessage)+'</p>':'')+
  '</div>';
}
async function shieldAction(action){
 reset();
 if(!eligible()||busy||request||state?.day!==date())return;
 const at=epoch;
 busy=true;error='';shieldMessage='';render();
 try{
  if(action==='use'){
   const d=await call('shield_use');
   if(at!==epoch)return;
   save(d);
   if(layer)shieldConfirmation=true;
  }else if(action==='ad'){
   const result=await window.dmWatchShieldAd();
   if(at!==epoch)return;
   if(result?.test||!result?.completed){shieldMessage='1 kalkan kazanmak için reklamı sonuna kadar izle.';return;}
   const d=await call('daily_status');
   if(at!==epoch)return;
   save(d);
   shieldMessage=d.shieldCount>0?'1 kalkan çantana eklendi.':'Reklam doğrulanıyor. Kalkan hazır olduğunda çantanda görünecek.';
  }else if(action==='buy'){
   const result=await window.dmEkonomi?.islem('dondurucuAl');
   if(!result?.ok)throw Error(result?.mesaj||'Seri kalkanı alınamadı.');
   if(at!==epoch)return;
   const d=await call('daily_status');
   if(at!==epoch)return;
   save(d);
   shieldMessage='1 kalkan çantana eklendi.';
  }
  decorateAll();
 }catch(e){if(at===epoch)error=e.message;}
 finally{if(at===epoch){busy=false;render();}}
}
function render(){if(!layer)return;const d=state?.day===date()?state:null;const panel=layer.querySelector('section');
 panel.classList.toggle('dm-dg-win',!!(celebrate&&d?.claimed));
 if(celebrate&&d?.claimed){
  const papi=window.dmStudentIntroPapi?.('cosku')||'<img src="holiday-splashes/papi-panel.svg" alt="">';
  panel.innerHTML='<button type="button" class="dm-dg-close" aria-label="Kapat">×</button><h2 id="dmDailyEnergyTitle">Tebrikler</h2><div class="dm-dg-orbit"><i>✦</i><i>⚡</i><i>✦</i><i>⚡</i>'+papi+'</div><h3>Hediye alındı</h3><strong class="dm-dg-win-amount" role="status">⚡ +'+latestAdded+' enerji</strong><footer class="dm-dg-actions"><button type="button" class="dm-dg-claim">Takvime dön</button></footer>';
  panel.querySelector('.dm-dg-close').onclick=close;panel.querySelector('.dm-dg-claim').onclick=()=>{celebrate=false;render()};panel.querySelector('.dm-dg-claim').focus({preventScroll:true});return;
 }
 if(shieldConfirmation&&d){
  panel.innerHTML='<span class="dm-dg-grip"></span><button type="button" class="dm-dg-close" aria-label="Kapat">×</button>'+
   '<div class="dm-dg-content dm-dg-protection"><h2 id="dmDailyEnergyTitle">Günlük enerji</h2>'+
   '<div class="dm-dg-shield-stage"><i aria-hidden="true">✦</i>'+shieldIcon()+'<i aria-hidden="true">✧</i></div>'+
   '<strong role="status" class="dm-dg-amount" tabindex="-1">Serin korundu!</strong><p>Kaçırdığın günü seri kalkanın korudu.</p>'+
   '<div class="dm-dg-next">Çantanda <b>'+d.shieldCount+' kalkan</b> kaldı.</div></div>'+
   '<footer class="dm-dg-actions"><button type="button" class="dm-dg-claim">Devam et</button></footer>';
  panel.querySelector('.dm-dg-close').onclick=close;
  panel.querySelector('.dm-dg-claim').onclick=()=>{shieldConfirmation=false;render();panel.querySelector('.dm-dg-claim')?.focus();};
  panel.querySelector('.dm-dg-amount').focus({preventScroll:true});
  return;
 }
 if(shieldView&&d){
  const papi=window.dmStudentIntroPapi?.('havali')||'<img src="holiday-splashes/papi-panel.svg" alt="">';
  panel.innerHTML='<button type="button" class="dm-dg-close" aria-label="Kapat">×</button><div class="dm-dg-content dm-dg-shield-page"><h2 id="dmDailyEnergyTitle">Seri kalkanı</h2><div class="dm-dg-shield-hero"><div><b>'+(Number.isInteger(d.shieldCount)?esc(d.shieldCount)+' kalkanın var':'Kalkan bilgisi alınamadı')+'</b><p>Bir gün kaçırırsan serini kaldığın yerden sürdür.</p></div><span>'+papi+'</span></div>'+(!d.missedDays?'<p class="dm-dg-shield-hint">Bugün kalkan kullanmana gerek yok. Kalkanını kaçırdığın bir gün için saklayabilirsin.</p>':'')+shieldSection(d)+(error?'<p role="status" class="dm-dg-error">'+esc(error)+'</p>':'')+'<button type="button" class="dm-dg-back-calendar">Günlük hediyeye dön</button></div>';
  const action=panel.querySelector('[data-dg-shield]');if(action){action.disabled=busy||!!request;action.onclick=()=>void shieldAction(action.dataset.dgShield);}
  const plan=panel.querySelector('[data-dg-plan]');if(plan)plan.onclick=()=>{close();void window.DMSatis.planlar('gunluk-enerji-kalkani',plan.dataset.dgPlan)};
  panel.querySelector('.dm-dg-close').onclick=close;panel.querySelector('.dm-dg-back-calendar').onclick=()=>{shieldView=false;render()};return;
 }
 const recoverable=d?.missedDays===1&&!d.claimed;
 const day=recoverable?d.lastCycleDay:d?.cycleDay||1;
 const cells=Array.from({length:15},(_,i)=>{const n=i+1;return '<li class="'+(n===day?'is-today ':'')+(n<day||n===day&&(d?.claimed||recoverable)?'is-done':'')+'"><small>'+n+'. gün</small><b>+'+(n*2)+'</b>'+((n<day||n===day&&(d?.claimed||recoverable))?'<i aria-label="Alındı">✓</i>':'')+'</li>';}).join('');
 const ready=!!d&&!d.claimed&&!busy&&!request;
 const amount=d?.claimed?(d.unlimited?'Günlük hediye kaydedildi':latestAdded>0?'Enerjin eklendi!':'Bugünkü hediye alındı'):(recoverable?'Serini koruyabilirsin':d?'+'+d.amount+' enerji':'');
 const label=busy?'İşleniyor…':request?'Kontrol ediliyor…':d?.claimed?'Tamam':!d?'Tekrar dene':recoverable?'1. günden yeniden başla':d.unlimited?'Günlük hediyeyi al':'⚡ +'+d.amount+' enerjiyi al';
 panel.innerHTML='<span class="dm-dg-grip"></span><button type="button" class="dm-dg-close" aria-label="Kapat">×</button>'+
 '<div class="dm-dg-content"><div class="dm-dg-hero">'+(window.dmStudentIntroPapi?.(busy?'dusunme':d?.claimed?'cosku':recoverable?'teselli':'merhaba')||gift())+'</div><h2 id="dmDailyEnergyTitle">Günlük enerji</h2>'+
 (d?'<strong class="dm-dg-amount">'+esc(amount)+'</strong><p class="dm-dg-day">'+day+'. gün'+(recoverable?' tamamlandı':'')+' · 15 günlük döngü</p>':'<p role="status">Hediye yükleniyor…</p>')+
 (d?.claimed&&latestAdded>0?'<p class="dm-dg-balance" role="status">+'+latestAdded+' enerji · Toplam '+esc(d.enerjiKalan)+'</p>':'')+
 (d?'<ol class="dm-dg-days" aria-label="15 günlük ödüller">'+cells+'</ol><p class="dm-dg-caption">'+(d.unlimited?'Sınırsız enerji planında enerji azalmaz. Hediyeyi alarak bugünün kaydını tamamlayabilirsin; enerji bakiyen değişmez.':'Hediye, normal enerji sınırının üzerine eklenir.')+'</p>'+
 (recoverable?'<div class="dm-dg-next">Dünkü hediyeni kaçırdın.</div>':'<div class="dm-dg-next">Yarınki hediye <b>+'+d.nextAmount+' enerji</b></div>')+
 (d.missedDays>=2?'<p class="dm-dg-restart" role="status"><b>Serin yeniden başladı</b>Üst üste gün kaçırdığın için günlük enerji serin 1. güne döndü.</p>':'')+
 '<button type="button" class="dm-dg-shield-entry">'+shieldIcon()+'<span>Seri kalkanı <small>'+(Number.isInteger(d.shieldCount)?esc(d.shieldCount)+' kalkan':'Bilgi alınamadı')+'</small></span>›</button>':'')+'</div>'+
 '<footer class="dm-dg-actions">'+(error?'<p class="dm-dg-error" role="status">'+esc(error)+'</p>':'')+
 '<button type="button" class="dm-dg-claim'+(ready?' is-ready':'')+'" '+(busy||request||!d&&!error?'disabled':'')+'>'+esc(label)+'</button></footer>';
 if(celebrate){
  celebrate=false;
  panel.querySelector('.dm-dg-hero')?.classList.add('dm-dg-celebrate');
  panel.querySelector('.dm-dg-balance')?.classList.add('dm-dg-celebrate-balance');
  panel.querySelector('.dm-dg-claim')?.focus?.({preventScroll:true});
 }
 const shieldEntry=panel.querySelector('.dm-dg-shield-entry');if(shieldEntry)shieldEntry.onclick=()=>{shieldView=true;render()};
 const shieldButton=panel.querySelector('[data-dg-shield]');
 if(shieldButton){
  shieldButton.disabled=busy||!!request;
  shieldButton.onclick=()=>void shieldAction(shieldButton.dataset.dgShield);
 }
 const planButton=panel.querySelector('[data-dg-plan]');
 if(planButton)planButton.onclick=()=>{close();void window.DMSatis.planlar('gunluk-enerji-kalkani',planButton.dataset.dgPlan);};
 panel.querySelector('.dm-dg-close').onclick=close;panel.querySelector('.dm-dg-claim').onclick=()=>d?.claimed?close():d?void claim():void check({force:true});const list=panel.querySelector('.dm-dg-days');const today=list?.querySelector('.is-today');if(today)list.scrollLeft=Math.max(0,today.offsetLeft-list.offsetLeft-list.clientWidth/3);
}
async function claim(){reset();if(!eligible()||busy||request||state?.day!==date()||state?.claimed)return;playDailySound(true);busy=true;error='';const at=epoch;render();try{const d=await call('daily_claim');if(at!==epoch)return;save(d);latestAdded=(Number(d.added)||0)+(Number(d.oldCredit)||0);celebrate=!!layer&&latestAdded>0;if(typeof d.enerjiKalan==='number'){window.headerEnerjiGoster?.(d.enerjiKalan,d.enerjiMax);window.genelEnerjiKalan=d.enerjiKalan;window.genelEnerjiMax=d.enerjiMax;try{kpEnerjiKalan=d.enerjiKalan;kpEnerjiMax=d.enerjiMax;}catch{}window.DijiMeduPapiWallet?.refresh();}decorateAll();}catch(e){if(at===epoch)error=e.message;}finally{if(at===epoch){busy=false;render();}}}
function open(){reset();if(!eligible())return;closeBubble();if(!layer){playDailySound(false);origin=document.activeElement;layer=document.createElement('div');layer.className='dm-dg-layer';layer.innerHTML='<section class="dm-dg-sheet" role="dialog" aria-modal="true" aria-labelledby="dmDailyEnergyTitle" tabindex="-1"></section>';document.body.append(layer);layer.onclick=e=>{if(e.target===layer)close();};}render();layer.querySelector('section').focus({preventScroll:true});void check({force:true});}
document.addEventListener('keydown',e=>{if(!layer)return;if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const bs=[...layer.querySelectorAll('button:not(:disabled),summary')];if(!bs.length)return;if(e.shiftKey&&document.activeElement===bs[0]){e.preventDefault();bs.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===bs.at(-1)){e.preventDefault();bs[0].focus();}}});
document.addEventListener('dm:login',()=>{reset();void check();});document.addEventListener('dm:logout',()=>{epoch++;owner='';state=null;request=null;close();closeBubble();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check();else closeBubble();});
window.DijiDailyGift={check,open,decorateButton,onParkurVisible:()=>{reset();if(eligible()&&state?.day!==date())void check();else showReminder();},state:()=>state};
window.gunlukEnerjiBonusuKontrolEt=()=>check();
reset();window.DijiMeduPapiWallet?.refresh();
})();

