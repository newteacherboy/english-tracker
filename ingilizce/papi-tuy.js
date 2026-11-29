/* Daily energy gift — one status read per Turkish day, explicit atomic claim. */
(()=>{'use strict';
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'').trim();
const token=()=>localStorage.getItem('ing_token')||'';
const eligible=()=>!!who()&&!!token()&&!['teacher','dijimedu_demo'].includes(who().toLowerCase())&&!window.dmGuestMode&&!window.dmTeacherPortalMode&&!(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci);
const date=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const key=()=> 'dm_daily_energy_v2:'+who().toLocaleLowerCase('tr');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gift=()=>'<span class="dm-dg-box" aria-hidden="true"><svg viewBox="0 0 100 100"><path fill="#ff9b98" d="M48 27C23 25 11 10 26 7c12-3 23 8 24 20C51 11 64 4 76 8c14 5 1 20-24 20Z"/><path fill="#dc414d" d="M15 37h70v45Q85 91 76 91H24q-9 0-9-9Z"/><path fill="#fa626b" d="M20 39h59v39q0 8-8 8H28q-8 0-8-8Z"/><rect x="9" y="29" width="82" height="20" rx="7" fill="#ff8586"/><path d="M42 29h16v62H42z" fill="#fff0ee"/><path d="M44 29h6v62h-6z" fill="#ffd4d0"/><path d="M16 34h66" stroke="#ffd0ce" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="27" r="6" fill="#fff2ed"/></svg><i>✦</i><i>✧</i><i>✦</i></span>';
let owner='',state=null,request=null,lastError=0,layer=null,origin=null,bubble=null,reminded='',epoch=0,busy=false,error='',latestAdded=0,celebrate=false;
function closeBubble(){bubble?.remove();bubble=null;}
function close(){layer?.remove();layer=null;latestAdded=0;celebrate=false;if(origin?.isConnected)origin.focus({preventScroll:true});origin=null;}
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
function showReminder(){if(!eligible()||!state||state.day!==date()||state.claimed||layer||document.hidden||!document.getElementById('tab-dunya')?.classList.contains('active')||document.querySelector('[role="dialog"][aria-modal="true"],#dmStoryLesson'))return;
 const mark=key()+':notice:'+date();if(reminded===mark)return;try{if(localStorage.getItem(mark))return;}catch{}const b=document.querySelector('#tab-dunya [data-dm-daily-streak]');if(!b||!b.getClientRects().length)return;
 reminded=mark;try{localStorage.setItem(mark,'1');}catch{}closeBubble();bubble=document.createElement('div');bubble.className='dm-dg-reminder';bubble.setAttribute('role','status');bubble.innerHTML='<span>Günlük enerji hediyen hazır.</span><button type="button" aria-label="Hatırlatmayı kapat">×</button>';document.body.append(bubble);const r=b.getBoundingClientRect();bubble.style.top=Math.min(innerHeight-95,r.bottom+8)+'px';bubble.style.right=Math.max(8,innerWidth-r.right-8)+'px';bubble.querySelector('button').onclick=closeBubble;setTimeout(closeBubble,7500);
}
async function check(options={}){reset();if(!eligible())return;if(busy)return state;if(state?.day===date()&&!options.force){showReminder();return state;}if(request)return request;if(!options.force&&Date.now()-lastError<60000)return;
 const at=epoch;const task=(async()=>{try{const d=await call('daily_status');if(at!==epoch)return;save(d);error='';decorateAll();if(layer)render();else showReminder();return d;}catch(e){if(at===epoch){lastError=Date.now();error=e.message;if(layer)render();}}})();request=task;if(layer)render();try{return await task;}finally{if(request===task){request=null;if(layer)render();}}}
function render(){if(!layer)return;const d=state?.day===date()?state:null,day=d?.cycleDay||1;const panel=layer.querySelector('section');
 const cells=Array.from({length:15},(_,i)=>{const n=i+1;return '<li class="'+(n===day?'is-today ':'')+(n<day||n===day&&d?.claimed?'is-done':'')+'"><small>'+n+'. gün</small><b>+'+(n*2)+'</b>'+((n<day||n===day&&d?.claimed)?'<i aria-label="Alındı">✓</i>':'')+'</li>';}).join('');
 const ready=!!d&&!d.claimed&&!busy&&!request;
 const amount=d?.claimed?(d.unlimited?'Günlük hediye kaydedildi':latestAdded>0?'Enerjin eklendi!':'Bugünkü hediye alındı'):(d?'+'+d.amount+' enerji':'');
 const label=busy?'Ekleniyor…':request?'Kontrol ediliyor…':d?.claimed?'Tamam':!d?'Tekrar dene':d.unlimited?'Günlük hediyeyi al':'⚡ +'+d.amount+' enerjiyi al';
 panel.innerHTML='<span class="dm-dg-grip"></span><button type="button" class="dm-dg-close" aria-label="Kapat">×</button>'+
 '<div class="dm-dg-content"><div class="dm-dg-hero">'+gift()+'</div><h2 id="dmDailyEnergyTitle">Günlük enerji</h2>'+
 (d?'<strong class="dm-dg-amount">'+esc(amount)+'</strong><p class="dm-dg-day">'+day+'. gün · 15 günlük döngü</p>':'<p role="status">Hediye yükleniyor…</p>')+
 (d?.claimed&&latestAdded>0?'<p class="dm-dg-balance" role="status">+'+latestAdded+' enerji · Toplam '+esc(d.enerjiKalan)+'</p>':'')+
 (d?'<ol class="dm-dg-days" aria-label="15 günlük ödüller">'+cells+'</ol><p class="dm-dg-caption">'+(d.unlimited?'Sınırsız enerji planında enerji azalmaz. Hediyeyi alarak bugünün kaydını tamamlayabilirsin; enerji bakiyen değişmez.':'Hediye, normal enerji sınırının üzerine eklenir.')+'</p><div class="dm-dg-next">ⓘ Yarınki hediye: <b>+'+d.nextAmount+' enerji</b></div>':'')+'</div>'+
 '<footer class="dm-dg-actions">'+(error?'<p class="dm-dg-error" role="status">'+esc(error)+'</p>':'')+
 '<button type="button" class="dm-dg-claim'+(ready?' is-ready':'')+'" '+(busy||request||!d&&!error?'disabled':'')+'>'+esc(label)+'</button></footer>';
 if(celebrate){
  celebrate=false;
  panel.querySelector('.dm-dg-hero').classList.add('dm-dg-celebrate');
  panel.querySelector('.dm-dg-balance')?.classList.add('dm-dg-celebrate-balance');
  panel.querySelector('.dm-dg-claim').focus({preventScroll:true});
 }
 panel.querySelector('.dm-dg-close').onclick=close;panel.querySelector('.dm-dg-claim').onclick=()=>d?.claimed?close():d?void claim():void check({force:true});const list=panel.querySelector('.dm-dg-days');const today=list?.querySelector('.is-today');if(today)list.scrollLeft=Math.max(0,today.offsetLeft-list.offsetLeft-list.clientWidth/3);
}
async function claim(){reset();if(!eligible()||busy||request||state?.day!==date()||state?.claimed)return;busy=true;error='';const at=epoch;render();try{const d=await call('daily_claim');if(at!==epoch)return;save(d);latestAdded=(Number(d.added)||0)+(Number(d.oldCredit)||0);celebrate=!!layer&&latestAdded>0;if(typeof d.enerjiKalan==='number'){window.headerEnerjiGoster?.(d.enerjiKalan,d.enerjiMax);window.genelEnerjiKalan=d.enerjiKalan;window.genelEnerjiMax=d.enerjiMax;try{kpEnerjiKalan=d.enerjiKalan;kpEnerjiMax=d.enerjiMax;}catch{}window.DijiMeduPapiWallet?.refresh();}decorateAll();}catch(e){if(at===epoch)error=e.message;}finally{if(at===epoch){busy=false;render();}}}
function open(){reset();if(!eligible())return;closeBubble();if(!layer){origin=document.activeElement;layer=document.createElement('div');layer.className='dm-dg-layer';layer.innerHTML='<section class="dm-dg-sheet" role="dialog" aria-modal="true" aria-labelledby="dmDailyEnergyTitle" tabindex="-1"></section>';document.body.append(layer);layer.onclick=e=>{if(e.target===layer)close();};}render();layer.querySelector('section').focus({preventScroll:true});void check({force:true});}
document.addEventListener('keydown',e=>{if(!layer)return;if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const bs=[...layer.querySelectorAll('button:not(:disabled)')];if(!bs.length)return;if(e.shiftKey&&document.activeElement===bs[0]){e.preventDefault();bs.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===bs.at(-1)){e.preventDefault();bs[0].focus();}}});
document.addEventListener('dm:login',()=>{reset();void check();});document.addEventListener('dm:logout',()=>{epoch++;owner='';state=null;request=null;close();closeBubble();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check();else closeBubble();});
window.DijiDailyGift={check,open,decorateButton,onParkurVisible:()=>{reset();if(eligible()&&state?.day!==date())void check();else showReminder();},state:()=>state};
window.gunlukEnerjiBonusuKontrolEt=()=>check();
reset();window.DijiMeduPapiWallet?.refresh();
})();
