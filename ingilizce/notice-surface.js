/* Shared Papi notice surfaces: one visible bottom sheet.
   Existing nodes/handlers are retained; account state and read receipts stay with their owner. */
(()=>{'use strict';
const SELECTOR='#duyuruOverlay,#dmWeeklyPanel,#dmNudge,#dmPlacementInvite,#dmEmailVerification,#dmEmailGuide,#dmLeagueMomentum,#dmHabitGreet,#dmHabitBreak,#dmWeekDone,.dm-notification,.cb-kart,.tv-kart,.bk-kart,.yo-davet,#dmInlineNotice,.yo-toast,.uy-serit,.dm-leader-bonus,#medu-offline-notice,#cpBanner,#dm-app-update,.dm-papi-feedback.is-energy,.dm-friends-welcome,[data-papi-notice],#dmLevelAccess,#dmTeacherMessageNotice,.dm-compact-invite';
const PANEL='.duy3-card,.dm-weekly-card,.dm-nudge-card,.dm-member-sheet,.dm-momentum-panel,.wd-card,.dm-papi-feedback-card,.dm-safety-card,.deg-dialog,.dv-kart,.dm-level-access,.zk-pop,.dm-teacher-message-card';
const CLOSE='.duy3-close,.dm-member-close,.dm-final-close,.dm-momentum-close,.dm-habit-x,.dm-notif-close,.dm-nudge-x,.dm-safety-close,.deg-close,.cb-x,.tv-x,.dm-papi-feedback-close,.ld-invite-no,[data-notice-close],button[aria-label="Kapat"],button[aria-label="Duyuruyu kapat"],button[aria-label*="kapat"]';
const actor=()=>window.dmTeacherPortalSession?.teacherToken||localStorage.getItem('ing_token')||sessionStorage.getItem('ing_ogr_token')||'';
const records=new Map();let disposed=false;let active=null,owner=actor(),sequence=0,nextAt=0,scheduled=false,audio=null,unlocked=false,lastSound=0;
const visible=e=>!!e?.isConnected&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
const operational=e=>e.matches('#medu-offline-notice,#cpBanner,.dm-papi-feedback.is-energy')||/hata|başarısız|yetersiz|bulunamadı|bağlantı|enerji.{0,24}(bitti|gerekli|yok)/i.test((e.textContent||'').slice(0,700));
const requested=e=>e.isConnected&&!e.hidden&&e.style.display!=='none'&&(!e.matches('#duyuruOverlay')||e.style.display==='flex');
function muted(){return window.dmSoundEnabled===false||window.dmSesAcik===false||localStorage.getItem('dm_sound_muted')==='1';}
function audioContext(){
 if(muted())return null;
 try{const Audio=window.AudioContext||window.webkitAudioContext;return Audio?(audio ||= new Audio()):null;}catch{return null;}
}
function unlock(){
 unlocked=true;
 const context=audioContext();
 if(!context)return;
 const play=()=>window.dmLeagueCelebration?.playWhenVisible();
 if(context.state==='running')play();
 else void context.resume().then(play).catch(()=>{});
}
function sound(kind){
 if(!unlocked||muted()||kind==='open'&&Date.now()-lastSound<100)return;
 try{if(!audioContext())return;if(audio.state!=='running'){void audio.resume().catch(()=>{});if(audio.state!=='running')return;}
 lastSound=Date.now();const now=audio.currentTime;
 (kind==='open'?[660,880]:kind==='action'?[784,1047]:[660,520]).forEach((frequency,i)=>{const osc=audio.createOscillator(),gain=audio.createGain(),at=now+i*.075;osc.type='sine';osc.frequency.setValueAtTime(frequency,at);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.025,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+.105);osc.connect(gain);gain.connect(audio.destination);osc.start(at);osc.stop(at+.12);osc.onended=()=>{osc.disconnect();gain.disconnect();};});
 }catch{/* Audio availability never blocks the notice. */}
}
function edge(el){return el.dataset.noticeEdge|| (el.matches('.dm-notification,.cb-kart,.tv-kart,.bk-kart,.yo-davet,#dmInlineNotice,.yo-toast,.uy-serit,.dm-leader-bonus,#medu-offline-notice,#cpBanner,#dm-app-update,#dmHabitGreet')?'top':'bottom');}
const systemFeedback=text=>/bağlantı|çevrimdışı|sunucu|oturum|hesap|e-posta|güncelleme|kaydedilemedi|profil.{0,30}kaydedil|işlem.{0,30}(tamamlan|başarısız)|🔒|seviyede açılır|seviyesinde açılır|kilitli/i.test(text);
function systemRibbon(el){
 return el.matches('#dm-app-update,#medu-offline-notice,#cpBanner')||
  el.dataset.noticeKind==='system'||el.matches('#dmInlineNotice,.yo-toast')&&systemFeedback(el.textContent||'');
}
function decorate(el) {
 const existing=el.querySelector('.dm-notice-panel');
 if(el.dataset.noticeSurface==='papi-v3'&&existing)return {
  panel:existing,close:existing.querySelector('.dm-notice-close'),progress:existing.querySelector('.dm-notice-progress')
 };
 let panel=el.querySelector(PANEL);
 if(!panel){panel=document.createElement('section');while(el.firstChild)panel.append(el.firstChild);el.append(panel);}
 const invite=el.matches('.dm-compact-invite');
 const size=el.dataset.noticeSize||(invite||el.matches('#dmLevelAccess,.dm-papi-feedback.is-energy')?'balanced':edge(el)==='top'?'compact':'detailed');
 const mood=el.dataset.noticeMood||(invite?'excited':el.id==='dmLevelAccess'?'curious':el.matches('.dm-papi-feedback.is-energy')?'concerned':
  /hata|yetersiz|çevrimdışı|bulunamadı|enerji.{0,24}(bitti|gerekli|yok)/i.test(el.textContent)?'concerned':
  /tebrik|ödül|kazandın|bağlantı.{0,20}kuruldu/i.test(el.textContent)?'happy':'calm');
 el.dataset.noticeSize=size;el.dataset.noticeMood=mood;
 panel.classList.add('dm-notice-panel');
 const content=document.createElement('div');content.className='dm-notice-copy';
 while(panel.firstChild)content.append(panel.firstChild);
 const hero=document.createElement('div');hero.className='dm-notice-hero';hero.setAttribute('aria-hidden','true');
 hero.innerHTML=window.dmPapiSplash?.characterMarkup?.()||
  '<img src="holiday-splashes/papi-panel.svg" alt="" width="281" height="366">';
 let close=content.querySelector(CLOSE);
 if(!close){
  close=document.createElement('button');close.type='button';close.textContent='×';
  close.onclick=event=>{event.stopPropagation();if(el.id==='duyuruOverlay')window.duyuruKapat?.();else el.remove();};
 }else if(close.matches('.ld-invite-no,.dm-papi-feedback-close,[data-notice-keep-close]')){
  const secondary=close;
  close=document.createElement('button');close.type='button';close.textContent='×';
  close.onclick=()=>secondary.click();
 }
 close.classList.add('dm-notice-close');close.setAttribute('aria-label','Duyuruyu kapat');
 close.remove();
 if(!content.querySelector('h2,h3,strong,b')){
  const title=document.createElement('h2');title.textContent=el.dataset.noticeTitle||'Papi’den bildirim';content.prepend(title);
 }
 const footer=document.createElement('div');footer.className='dm-notice-actions';
 for(const action of [...content.children]){
  if(action.matches('button,a[data-notice-action],.ld-invite-actions,.dm-energy-options'))footer.append(action);
 }
 if(!footer.childElementCount&&!content.querySelector('button,a[href]')&&el.id!=='dm-app-update'){
  const done=document.createElement('button');done.type='button';done.textContent='Tamam';done.onclick=()=>close.click();footer.append(done);
 }
 const primary=footer.querySelector('[data-early-plan],.ld-invite-yes,.zk-btn,.duy3-btn,.dm-final-ready,.dm-energy-premium,[data-notice-primary]')||footer.querySelector('button,a');
 primary?.classList.add('dm-notice-primary');
 const progress=document.createElement('div');progress.className='dm-notice-progress';
 progress.setAttribute('aria-hidden','true');progress.hidden=!invite&&edge(el)!=='top'&&el.id!=='duyuruOverlay';
 const existingBar=content.querySelector('.ld-invite-bar');
 if(existingBar){progress.append(existingBar.firstElementChild);existingBar.remove();}
 else progress.append(document.createElement('i'));
 if(el.id==='dm-app-update'){close.disabled=true;close.hidden=true;progress.hidden=true;}
 panel.append(hero,content,footer,progress,close);
 el.classList.add('dm-notice-managed','dm-notice-sheet');
 el.dataset.noticeSurface='papi-v3';
 el.addEventListener('click',event=>{
  const b=event.target.closest?.('button,a[data-notice-action]');
  if(active===el&&b&&!b.disabled&&event.isTrusted)sound(b===close?'close':'action');
 },true);
 return {panel,close,progress};
}
function adopt(el){
 if(!el?.matches?.(SELECTOR)||records.has(el)||!requested(el))return;
 if(edge(el)==='top'&&!systemRibbon(el)){
  if(el.matches('.cb-kart'))el.querySelector('.cb-x')?.click();
  el.remove();return;
 }
 // Top notices belong to the app viewport, never to a tab's hidden/stacked tree.
 if(edge(el)==='top'&&el.parentElement!==document.body)document.body.append(el);
 const r={...decorate(el),el,owner:actor(),order:sequence++,started:false,priority:el.matches('.dm-papi-feedback.is-energy')?0:el.id==='duyuruOverlay'?1:el.dataset.noticePriority==='0'?0:operational(el)?2:3};records.set(el,r);
 el.classList.add('dm-notice-waiting');el.setAttribute('aria-hidden','true');schedule();
 if(edge(el)==='top'&&el.id!=='dm-app-update'){
  // Time is counted only while the ribbon is actually visible; game/background pauses it.
  const requestedMs=Number(el.dataset.noticeLifetime),lifetime=requestedMs>0?Math.min(5000,requestedMs):5000;
  r.lifetime=lifetime;
  later(el,()=>{if(records.has(el)){if(r.close?.isConnected&&!r.close.disabled)r.close.click();else el.remove();}},lifetime);
 }
}
function externalDialog(el){return [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],.rubric-modal,.rubric-overlay,.kb-perde,#dmEmailGuide')].some(d=>!d.closest('.dm-notice-managed')&&!el.contains(d)&&visible(d));}
function blocked(el){
 if(document.hidden||window.dmPapiTour?.active?.()||window.dmRoutePracticeFlight?.active?.()||window.dmContactFrozen)return true;
 // No top banners during any live game, route or parkur exercise, even urgent ones.
 if(edge(el)==='top'&&(window.dmPapiNotices?.inActivity?.()||document.body.classList.contains('dm-game-viewport')||document.body.classList.contains('fg-game-locked')||document.body.classList.contains('dm-play-session')))return true;
 const urgent=operational(el);
 if(!urgent&&(window.dmPapiNotices?.inActivity?.()||[...document.querySelectorAll('input:focus,textarea:focus,select:focus')].some(input=>!el.contains(input))))return true;
 if(!el.matches('.dm-papi-feedback.is-energy')&&!(urgent&&window.dmPapiNotices?.inActivity?.())&&externalDialog(el))return true;
 return false;
}
function hide(el){window.dmLeagueCelebration?.stop(el);el.classList.remove('dm-notice-visible');el.classList.add('dm-notice-waiting');el.setAttribute('aria-hidden','true');}
function reset(){for(const [el]of records){window.dmLeagueCelebration?.stop(el);if(el.id==='duyuruOverlay'){el.style.display='none';hide(el);}else if(el.dmNoticeDiscard)el.dmNoticeDiscard();else el.remove();}records.clear();active=null;nextAt=0;owner=actor();}
function queueSapanLaunch(){
 const game=window.dmSapanFirtinasi;
 if(!owner||document.hidden||!game?.isLaunchOpen?.()||game.launchLabel?.()!==''||
    typeof window.papiSapanFirtinasiAc!=='function'||document.getElementById('dmSapanLaunchNotice'))return;
 const home=window.dmTeacherPortalMode
  ?document.querySelector('#tpTeacherHome.is-visible,#tpDashboard.is-visible')
  :document.getElementById('panel-alani');
 if(!visible(home))return;
 const name=window.dmTeacherPortalMode?window.dmTeacherPortalSession?.name:
  typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi;
 const account=String(name||'').trim().toLocaleLowerCase('tr-TR');
 if(!account)return;
 const key='dm_sapan_launch_seen_v1:'+(window.dmTeacherPortalMode?'teacher:':'')+encodeURIComponent(account);
 if(localStorage.getItem(key))return;
 const el=document.createElement('aside');
 el.id='dmSapanLaunchNotice';
 el.dataset.papiNotice='';el.dataset.noticeEdge='bottom';el.dataset.noticeMood='excited';
 const title=document.createElement('h2');title.textContent='Papi Sapan Fırtınası yayında!';
 const copy=document.createElement('p');copy.textContent='Sapanı ger, doğru kelimeyi vur ve kuleleri yık!';
 const play=document.createElement('button');play.type='button';play.dataset.noticePrimary='';play.textContent='Oyna';
 play.onclick=()=>{el.remove();void window.papiSapanFirtinasiAc();};
 el.append(title,copy,play);document.body.append(el);adopt(el);
 records.get(el).onShow=()=>localStorage.setItem(key,'1');
}
function pump(){
 if(disposed)return;scheduled=false;if(owner!==actor()){reset();return;}
 queueSapanLaunch();
 for(const [el]of records)if(!requested(el)){window.dmLeagueCelebration?.stop(el);if(active===el){active=null;nextAt=Date.now()+600;}el.classList.remove('dm-notice-visible','dm-notice-waiting');el.removeAttribute('aria-hidden');records.delete(el);}
 if(active&&!active.matches('.dm-papi-feedback.is-energy')&&[...records.keys()].some(e=>e.matches('.dm-papi-feedback.is-energy')&&requested(e)&&!blocked(e))){hide(active);active=null;}
 if(active){if(blocked(active)||active.classList.contains('dm-papi-held')){hide(active);active=null;}else return;}
 if(Date.now()<nextAt)return;
 const candidate=[...records.values()].filter(r=>r.owner===owner&&!blocked(r.el)&&!r.el.classList.contains('dm-papi-held')).sort((a,b)=>a.priority-b.priority||a.order-b.order)[0];
 if(!candidate)return;active=candidate.el;active.classList.remove('dm-notice-waiting');active.classList.add('dm-notice-visible');active.removeAttribute('aria-hidden');
 if(!candidate.started){
  candidate.started=true;
  candidate.onShow?.();
  if(active.dataset.noticeCelebration==='league'&&window.dmLeagueCelebration){
   window.dmLeagueCelebration.start(active,candidate.panel.querySelector('.dm-notice-hero'),candidate.panel);
  }else if(!active.matches('.dm-compact-invite'))sound('open');
 }
 // Do not take focus from typing or gameplay; bottom panels behave as dialogs.
 if(active.dataset.noticeSize!=='compact'){
  const dialog=candidate.panel.matches('[role="dialog"]')?candidate.panel:active;
  dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
  const title=candidate.panel.querySelector('.dm-notice-copy :is(h1,h2,h3,b)');
  if(title){title.id ||= 'dmNoticeTitle-'+candidate.order;dialog.setAttribute('aria-labelledby',title.id);}
  if(!active.contains(document.activeElement)&&!candidate.close.disabled)candidate.close.focus({preventScroll:true});
 }
}
function schedule(){if(disposed||scheduled||!records.size&&!active)return;scheduled=true;requestAnimationFrame(pump);}
function isVisible(el){return active===el&&requested(el)&&!document.hidden&&!blocked(el)&&!el.classList.contains('dm-papi-held')&&visible(el);}
function later(el,run,delay){let left=Math.max(0,delay),last=Date.now();const tick=()=>{if(disposed||!el.isConnected)return;const now=Date.now(),delta=Math.min(500,now-last);last=now;if(records.has(el)?isVisible(el):visible(el)&&!document.hidden&&!window.dmPapiNotices?.inActivity?.())left-=delta;if(records.has(el))progress(el,left/Math.max(1,delay));if(left<=0){run();return;}setTimeout(tick,100);};return setTimeout(tick,100);}
function progress(el,ratio){const r=records.get(el);if(!r)return;const fraction=Math.max(0,Math.min(1,ratio));r.progress.firstChild.style.width=fraction*100+'%';const timer=r.panel.querySelector('.dm-notice-timer');if(timer){const seconds=Math.max(0,Math.ceil(fraction*(r.lifetime||5000)/1000));timer.textContent=seconds+' sn';}}
function notify(message,{title='Papi’den bildirim',edge='top',duration=5000,kind='system'}={}){
 const text=String(message??'').trim();if(!text||edge==='top'&&kind!=='system'&&!systemFeedback(text))return null;
 const duplicate=[...records.keys()].find(e=>e.dataset.noticeMessage===text);if(duplicate)return duplicate;
 const el=document.createElement('aside');el.dataset.papiNotice='';el.dataset.noticeKind='system';el.dataset.noticeMessage=text;el.dataset.noticeTitle=title;el.dataset.noticeEdge=edge;el.setAttribute('role','status');
 if(edge==='top')el.dataset.noticeLifetime=String(duration>0?Math.min(5000,duration):5000);
 const p=document.createElement('p');p.textContent=text;el.append(p);document.body.append(el);adopt(el);if(edge!=='top'&&duration>0)later(el,()=>el.remove(),duration);return el;
}
function scan(node){if(node.nodeType!==1)return;adopt(node);for(const el of node.querySelectorAll(SELECTOR))adopt(el);}
const observer=new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList')for(const node of m.addedNodes)scan(node);else if(m.target.matches?.(SELECTOR))adopt(m.target);}schedule();});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
function destroy(){for(const [el]of records)window.dmLeagueCelebration?.stop(el);disposed=true;observer.disconnect();clearInterval(pulse);records.clear();active=null;}
function gameReward({game,xp=0,gold=0,energy=0,farmCoins=0}={}){
  const rows=[[xp,'XP','💎'],[gold,'Altın','🪙'],[energy,'Enerji','⚡'],[farmCoins,'Çiftlik parası','🌾']].filter(([v])=>Number.isFinite(Number(v))&&Number(v)>0);
  if(!rows.length)return null;
  const el=document.createElement('aside');el.dataset.papiNotice='';el.dataset.noticeEdge='bottom';el.dataset.noticeMood='happy';el.dataset.noticeSize='detailed';el.dataset.noticePriority='0';
  const h=document.createElement('h2');h.textContent='Harika iş çıkardın!';
  const p=document.createElement('p');p.textContent=String(game||'Oyun')+' · Kazandığın ödüller';
  const list=document.createElement('div');list.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 0';
  for(const [value,label,icon] of rows){const item=document.createElement('strong');item.style.cssText='border:1px solid #cbb8ed;border-radius:14px;padding:10px 14px;font-size:18px';item.textContent=icon+' +'+Number(value).toLocaleString('tr-TR')+' '+label;list.append(item);}
  const status=document.createElement('p');status.textContent='Ödüllerin ve kaydedilen ilerlemen hesabında korunuyor.';
  const done=document.createElement('button');done.type='button';done.dataset.noticePrimary='';done.textContent='Devam Et';done.onclick=()=>el.remove();
  el.append(h,p,list,status,done);document.body.append(el);adopt(el);return el;
 }
 window.dmNoticeSurface={adopt,audioContext,notify,gameReward,isVisible,later,progress,reset,destroy,busy:()=>!!active};
function install(){if(disposed)return;for(const name of ['maToast','dcToastGoster'])if(typeof window[name]==='function'&&!window[name].dmNoticeWrapped){const fn=message=>notify(message,{kind:'feedback'});fn.dmNoticeWrapped=true;window[name]=fn;}scan(document.body);}
for(const event of ['pointerdown','touchend','click'])document.addEventListener(event,unlock,{capture:true,passive:true});document.addEventListener('keydown',unlock,true);
document.addEventListener('keydown',e=>{
 if(!active)return;
 const r=records.get(active);
 if(e.key==='Escape'&&r?.close&&!r.close.disabled){e.preventDefault();e.stopImmediatePropagation();sound('close');r.close.click();}
 if(e.key!=='Tab'||active.dataset.noticeSize==='compact')return;
 const controls=[...r.panel.querySelectorAll('button:not(:disabled),a[href],input,select,textarea')].filter(visible);
 if(!controls.length)return;
 const index=controls.indexOf(document.activeElement);
 if(index<0||e.shiftKey&&index===0||!e.shiftKey&&index===controls.length-1){
  e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus();
 }
},true);
document.addEventListener('dm:login',()=>{if(owner!==actor())reset();install();});document.addEventListener('DOMContentLoaded',install,{once:true});document.addEventListener('visibilitychange',schedule);install();const pulse=setInterval(pump,250);window.addEventListener('pagehide',e=>{if(!e.persisted)destroy();});
})();
