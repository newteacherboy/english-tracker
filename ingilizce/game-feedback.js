(function(){'use strict';
const name=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||''),rankedPlayer=()=>name()&&name().toLowerCase()!=='teacher'&&!(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci),key=()=> 'dm_game_pending:'+name().toLowerCase(),reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const student=()=>!window.dmTeacherPortalMode&&rankedPlayer();
const scopes=new Map(),inflight=new Set(),scoreStatus=new Map();let activeRun='',speechTimer,voiceGeneration=0;
function scope(game){if(window.dmSoloLevels?.scope(game))return window.dmSoloLevels.scope(game);if(['canavar','kule','fener'].includes(game)&&window.dmSoloArcade?.scope(game))return window.dmSoloArcade.scope(game);if(game==='harfbahcesi'&&window.dmHarfBahcesiScope)return window.dmHarfBahcesiScope();if(window.dmSelectedIntro?.key===game)return {classNo:Number(dmSelectedIntro.classNo),units:game==='cumle'?[...new Set((window.masterKelimeHavuzu||[]).filter(w=>Number(w.sinif)===Number(dmSelectedIntro.classNo)).map(w=>Number(w.unite)).filter(u=>u>0))]:dmSelectedIntro.units.slice()};const prefixes={ky:'ky',jp:'jp',hafiza:'hafiza',bosluk:'bosluk',yagmur:'yagmur',asmaca:'asmaca',kelimebul:'kelimebul',eslestirme:'es',tren:'tren'};const prefix=prefixes[game];const root=prefix&&document.getElementById(prefix+'SinifGrid');const selected=root?.querySelector('.sinif-btn.active,.sinif-btn.secili');const classNo=Number(selected?.textContent.match(/\d+/)?.[0]||0);const box=prefix&&document.getElementById(prefix+'UniteBox');const units=[...(box?.querySelectorAll('.unite-chip.active,.unite-chip.selected,.unite-chip.secili')||[])].map(x=>Number(x.textContent.match(/\d+/)?.[0])).filter(Number.isFinite);return {classNo,units:units.length?units:[0]};}
window.dmGameScope=scope;
function read(){try{return JSON.parse(localStorage.getItem(key())||'[]');}catch{return [];}}
function stash(o){const q=read();if(!q.some(x=>x.runId===o.runId)){q.push(o);localStorage.setItem(key(),JSON.stringify(q.slice(-100)));}}
function remove(id){localStorage.setItem(key(),JSON.stringify(read().filter(x=>x.runId!==id)));}
function count(el,total,prefix=''){if(!el)return;const start=performance.now(),tick=now=>{const ratio=reduced()?1:Math.min(1,(now-start)/950),n=Math.round(total*(1-Math.pow(1-ratio,3)));el.textContent=prefix+n.toLocaleString('tr-TR');if(ratio<1&&el.isConnected)requestAnimationFrame(tick);};requestAnimationFrame(tick);}
function resultStatus(text){const e=document.getElementById('dmRewardStatus');if(e)e.textContent=text;}
function recoveryKey(){return 'dm_parkur_recovery:'+name().toLowerCase();}
function rememberRecovery(o){try{localStorage.setItem(recoveryKey(),JSON.stringify(o));}catch{}}
function pendingRecovery(){try{return JSON.parse(localStorage.getItem(recoveryKey())||'null');}catch{return null;}}
function clearRecovery(o){try{const pending=pendingRecovery();if(!o||pending?.runId===o.runId)localStorage.removeItem(recoveryKey());}catch{}document.getElementById('dmParkurRecoveryReminder')?.remove();}
function recoveryReminder(){
 document.getElementById('dmParkurRecoveryReminder')?.remove();
 const pending=pendingRecovery();
 if(!pending||!student())return;
 const el=document.createElement('div');el.id='dmParkurRecoveryReminder';el.className='dm-parkur-recovery-reminder';
 const b=document.createElement('button');b.type='button';b.textContent='📖 Parkur pekiştirmesine devam et →';
 b.onclick=()=>{el.remove();claim(pending);};el.append(b);document.body.append(el);
}
function renderRecovery(o,data){
 if(!student()||!o||!data?.recovery)return;
 document.getElementById('dmParkurRecovery')?.remove();
 const overlay=document.createElement('section');overlay.id='dmParkurRecovery';overlay.className='dm-parkur-recovery-overlay';
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Parkur pekiştirmesi');
 const card=document.createElement('div');card.className='dm-parkur-recovery-panel';
 const heading=document.createElement('h2');heading.textContent='🪶 Papi ile güçlen!';
 const note=document.createElement('p');note.textContent='Üç kısa soruyla parkuru tamamlayabilirsin. İlk deneme ödülün %30 olur.';
 const progress=document.createElement('p');progress.className='dm-parkur-recovery-progress';
 const question=document.createElement('h3');question.lang='tr';
 const choices=document.createElement('div');choices.className='dm-parkur-recovery-choices';
 const feedback=document.createElement('p');feedback.className='dm-parkur-recovery-feedback';feedback.setAttribute('role','status');
 const later=document.createElement('button');later.type='button';later.className='dm-parkur-recovery-later';later.textContent='Daha sonra devam et';
 const close=()=>{overlay.remove();recoveryReminder();};
 later.onclick=close;
 card.append(heading,note,progress,question,choices,feedback,later);overlay.append(card);document.body.append(overlay);
 function paint(current){
  const q=current.recovery;if(!q){close();return;}
  progress.textContent='Pekiştirme '+(Number(q.step)+1)+' / 3';
  question.textContent=q.prompt||'Doğru İngilizceyi seç';
  choices.replaceChildren();feedback.textContent='';
  for(const answer of q.options||[]){
   const b=document.createElement('button');b.type='button';b.lang='en';b.textContent=answer;
   b.onclick=async()=>{
    choices.querySelectorAll('button').forEach(x=>x.disabled=true);
    feedback.textContent='Yanıt kontrol ediliyor…';
    try{
     const res=await fetch(apiURL,{method:'POST',body:JSON.stringify({
       islem:'seviyeParkurPekistirme',ogrenci:name(),t:localStorage.getItem('ing_token')||'',
       runId:o.runId,stopNo:o.stopNo,classNo:o.classNo,step:q.step,answer
     })});
     const result=await res.json();if(!res.ok||!result.ok)throw Error(result.mesaj||'Pekiştirme kaydedilemedi.');
     if(!overlay.isConnected)return;
     if(result.completed){
      overlay.remove();feedback.textContent='';
      stash(o);void claim(o);return;
     }
     paint({recovery:result.recovery});
     feedback.textContent=result.stale?'Güncel soruya geçildi.':result.correct?'Harika! Yeni soruya geçtin.':'Bu seçenek doğru değil. Tekrar deneyebilirsin.';
    }catch(e){feedback.textContent=e.message;choices.querySelectorAll('button').forEach(x=>x.disabled=false);}
   };choices.append(b);
  }
 }
 paint(data);const first=choices.querySelector('button');first?.focus({preventScroll:true});
}
function showReward(d,run){if(activeRun!==run)return;const e=document.getElementById('dmRewardCards');if(e){e.hidden=false;count(e.querySelector('[data-xp]'),d.xp,'+');count(e.querySelector('[data-gold]'),d.gold,'+');e.querySelector('.dm-earned-fill').style.width=d.xp?'100%':'0%';}resultStatus(d.reason==='already_practiced'?'Ödülün hesabına işlendi. Her oyun ödül kazandırır; günün ilk oyunları daha çok XP verir.':d.game!=='ba'&&Number.isInteger(d.fairPercent)?('Başarı ödülü: %'+d.fairPercent+' · +'+Number(d.xp||0)+' XP · +'+Number(d.gold||0)+' altın'+(d.fairPercent===35?' · Pratik yaptığın için küçük bir ödül!':'')):d.reason==='incomplete'?'Ödül kaydı için 12 sorunun tamamlanması gerekiyor.':d.reason==='practice_unavailable'?'Bu ünitede pekiştirme henüz hazır değil; daha sonra yeniden deneyebilirsin.':d.reason==='needs_recovery'?'Bölümü geçmek için Papi ile üç kısa pekiştirme sorusu çöz.':d.fairPercent?'İlk deneme '+d.firstCorrect+'/12 doğru · %'+d.fairPercent+' başarı ödülü hesabına eklendi.':d.reason==='cooldown'?'Bu ünite için ödülünü aldın. Yeni ödül: '+new Date(d.nextRewardAt).toLocaleString('tr-TR')+'. Bu tur yalnızca sıralamaya kaydedilir.':d.reason==='already_completed'?'Bu parkur bölümünün ilk geçiş ödülünü aldın. Tekrarında XP ve altın verilmez.':d.reason==='no_correct'?'Bu tur XP ve altın kazanılmadı.':'XP ve altının hesabına kaydedildi.');}
function applyRewardState(server,owner=name()){
 if(owner!==name()||typeof yo==='undefined'||!server)return false;
 const incoming=Number(server.dmRewardVersion||0),current=Number(yo.dmRewardVersion||0);
 if(incoming<current)return false;
 window.dmRewardFx?.capture();
 for(const k of ['altin','totalXp','guncelleme','dmRewardVersion','xpGun','log','lig'])if(server[k]!==undefined)yo[k]=server[k];
 DijiProgressRules.migrate(yo);
 // The server already committed this state. A full device cache must not turn it into a failed save.
 try { localStorage.setItem('ing_yo_'+owner,JSON.stringify(yo)); }
 catch (error) { if (error?.name!=='QuotaExceededError') throw error; }
 window.yoArayuzTazele?.();window.dmProgressPanel?.paint?.();window.dmRewardFx?.capture();return true;
}
window.dmApplyRewardState=applyRewardState;
/* [Kota 27 Eki 2026] Başarısız ödül istekleri her 15 sn'de sonsuza dek tekrar gönderilmesin:
   ağ/sunucu hatalarında artan bekleme (15 sn → en fazla 10 dk); sunucunun kesin reddinde (400/403/404/409/422)
   3 denemeden sonra bekleyen kayıt bırakılır. */
const claimFails=new Map();
function claimDue(o){const f=claimFails.get(o.runId);return !f||Date.now()>=f.next;}
function claimFailed(o,status){const f=claimFails.get(o.runId)||{n:0,next:0};f.n++;f.next=Date.now()+Math.min(600000,15000*2**(f.n-1));claimFails.set(o.runId,f);
 if([400,403,404,409,422].includes(status)&&f.n>=3){remove(o.runId);claimFails.delete(o.runId);return true;}return false;}
async function claim(o){if(!student()||inflight.has(o.runId))return;inflight.add(o.runId);const owner=name();let httpStatus=0;try{const r=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'seviyeOyunOdulu',ogrenci:owner,t:localStorage.getItem('ing_token')||'',...o}),keepalive:true});httpStatus=r.status;const d=await r.json();if(!r.ok||!d.ok)throw Error(d.mesaj||'Ödül kaydedilemedi');claimFails.delete(o.runId);if(owner!==name())return;remove(o.runId);if(d.reason==='needs_recovery'){rememberRecovery(o);if(activeRun===o.runId)renderRecovery(o,d);else recoveryReminder();}else if(d.reason!=='incomplete'&&d.reason!=='practice_unavailable')clearRecovery(o);if(d.yo){applyRewardState(d.yo,owner);window.dmProgression?.refresh(true);}if(d.nextStart?.ok)window.dmVerifiedGames?.prefetch?.(owner,d.nextStart);window.dmRewardFx?.result({xp:d.xp,gold:d.gold},'game:'+o.runId);showReward(d,o.runId);document.dispatchEvent(new CustomEvent('dm:reward-result',{detail:{runId:o.runId,game:o.game,stopNo:o.stopNo,ok:true,xp:d.xp,gold:d.gold,reason:d.reason}}));}catch(e){const dropped=claimFailed(o,httpStatus);document.dispatchEvent(new CustomEvent('dm:reward-result',{detail:{runId:o.runId,ok:false,error:e.message,dropped}}));console.warn('[Ödül kaydı]',o.game,o.stopNo||'',e.message);if(activeRun===o.runId)resultStatus('Ödül kaydedilemedi: '+e.message+(dropped?'.':'. Kaydın saklandı; tekrar denenecek.'));}finally{inflight.delete(o.runId);}}
window.ocOdulVer=function(o){if(!student()||!o?.runId||o.puanSurum!==3)return null;
if(o.oyunKey==='ba'&&inflight.has(o.runId))return {pending:true,al:0,xp:0};
// Harf Adasi replaces the old letter-click handlers. Legacy result wrappers can
// overwrite its correct/incorrect counts with zero, so use the authoritative
// OC result for the SAME run before sending the server reward claim.
if(o.oyunKey==='asmaca'){
 const verified=window.OC?.sonuc?.('asmaca');
 if(verified?.runId===o.runId&&Number.isFinite(Number(verified.dogru))&&Number.isFinite(Number(verified.yanlis))){
  o={...o,dogru:Number(verified.dogru),yanlis:Number(verified.yanlis)};
 }
}
const s=o.rewardScope||scopes.get(o.runId)||scope(o.oyunKey);const data={runId:o.runId,game:o.oyunKey,classNo:s.classNo,units:s.units,stopNo:s.stopNo||o.parkurStopNo,correct:o.oyunKey==='ba'&&!o.parkurGecti?0:o.dogru,wrong:o.yanlis,seconds:Math.max(.01,Number(o.sureSaniye||o.sure)),firstClear:!!o.parkurIlk,fairProtocol:o.oyunKey==='ba'?2:undefined,stars:o.parkurYildiz||o.yildiz,nextStart:o.oyunKey==='ba'&&o.parkurSonraki?.stopNo&&window.dmVerifiedGames?.prefetch?{...o.parkurSonraki,game:'ba',schoolVersion:9,runId:crypto.randomUUID()}:undefined,boost:1};stash(data);claimPromises.set(data.runId,claim(data));if(claimPromises.size>20)claimPromises.delete(claimPromises.keys().next().value);return {pending:true,al:0,xp:0};};
const claimPromises=new Map();
const original=window.fetch;window.fetch=async function(url,opt){let body;try{body=JSON.parse(opt?.body||'null');}catch{}if(body?.islem==='ekVeriKaydet'&&body.anahtar==='yo'){try{const v=typeof body.deger==='string'?JSON.parse(body.deger):body.deger;DijiProgressRules.migrate(v);body.deger=JSON.stringify(v);opt={...opt,body:JSON.stringify(body)};}catch{}}if(body&&/LiderlikKaydet$/.test(body.islem)&&!body.runId){const code=({kelimeLiderlikKaydet:'ky',jeopardyLiderlikKaydet:'jp',konusmaLiderlikKaydet:'kp'}[body.islem])||body.islem.replace('LiderlikKaydet','');const result=window.OC?.sonlandir(code);if(result?.runId){body.runId=result.runId;opt={...opt,body:JSON.stringify(body)};}}if(body?.runId&&/LiderlikKaydet$/.test(body.islem)){const s={classNo:Number(String(body.sinif||'').match(/\d+/)?.[0]||0),units:(String(body.unite||'').match(/\d+/g)||['0']).map(Number)};scopes.set(body.runId,s);}const r=await original.call(this,url,opt);if(body&&/LiderlikKaydet$/.test(body.islem)){r.clone().json().then(d=>{const message=r.ok&&d.status==='success'&&!d.kuyrukta?'✓ Sonucun liderlik tablosuna kaydedildi. En iyi skorun sıralanır.':'Sonuç kaydı tamamlanamadı. Bağlantı geldiğinde yeniden denenecek.';if(body.runId)scoreStatus.set(body.runId,message);if(body.runId&&body.runId!==activeRun)return;const el=document.getElementById('dmLeaderboardStatus');if(el)el.textContent=message;}).catch(()=>{});}return r;};
const oldResult=window.genelSonucEkraniGoster;window.genelSonucEkraniGoster=function(o){if(['dikte','cumle'].includes(o?.oyunKey)){o.siralamaYok=false;o.isim=name();}const r=oldResult.apply(this,arguments);/* [Kota 29 Eki 2026] Oyun sonu kaydı ödül işlendikten sonra tek sefer: ödülden önce gönderilen kayıt sunucudaki yeni XP ile çakışıp (409) yeniden gönderiliyordu. */const saveRun=o?.runId;setTimeout(()=>{const pending=saveRun&&claimPromises.get(saveRun);if(pending)Promise.resolve(pending).catch(()=>{}).finally(()=>setTimeout(()=>window.yoHemenKaydet?.(false),300));else setTimeout(()=>window.yoHemenKaydet?.(false),800);},0);return decorateResult(o,r);};
function decorateResult(o,r){activeRun=o?.runId||'';const card=document.querySelector('#genelSonucOverlay .gso-kart');if(!card)return r;card.classList.add('dm-result-card');const mascot=card.querySelector('.gso-maskot,.gso-avatar,.gso-kus');if(window.DMPapi){const mood=o?.parkurGecti===false?'teselli':window.DMPapi.resultMood({dogru:o?.dogru,yanlis:o?.yanlis,yildiz:Number(o?.parkurYildiz)||undefined});const host='<span class="dm-result-papi dm-papi-host">'+window.DMPapi.html(mood,'Papi',{tap:true,ms:mood==='teselli'?0:3600,then:'mutlu'})+'</span>';if(mascot)mascot.innerHTML=host;else{card.querySelector('.dm-result-papi')?.remove();card.querySelector('#gsoBaslik')?.insertAdjacentHTML('beforebegin',host);}const svg=card.querySelector('.dm-result-papi svg.dmp');if(svg&&mood==='teselli')window.DMPapi.sequence(svg,[['uzgun',1300],['teselli',3000]],'mutlu');}else if(mascot)mascot.innerHTML='<img class="dm-result-papi" src="holiday-splashes/papi-panel.svg" alt="Kutlayan Papi">';else{let p=card.querySelector('.dm-result-papi');if(!p){p=document.createElement('img');p.className='dm-result-papi';p.src='holiday-splashes/papi-panel.svg';p.alt='Kutlayan Papi';card.querySelector('#gsoBaslik')?.before(p);}}
card.querySelector('#dmRewardCards')?.remove();card.querySelector('#dmRewardStatus')?.remove();card.querySelector('#dmLeaderboardStatus')?.remove();card.querySelector('#ekOdulSerit')?.remove();const xp=document.createElement('div');xp.id='dmRewardCards';xp.className='dm-reward-cards';xp.hidden=false;xp.innerHTML='<div><small>KAZANILAN XP</small><strong data-xp>…</strong><div class="dm-earned-track"><i class="dm-earned-fill"></i></div></div><div><small>KAZANILAN ALTIN</small><strong data-gold>…</strong></div>';card.querySelector('.gso-istat')?.before(xp);const status=document.createElement('p');status.id='dmRewardStatus';status.className='dm-result-status';status.setAttribute('role','status');status.textContent=student()?'Ödülün hesabına kaydediliyor…':'Sınıf etkinliği · öğrenci hesabına ödül yazılmaz.';xp.after(status);const lb=document.createElement('p');lb.id='dmLeaderboardStatus';lb.className='dm-result-status';lb.textContent=o?.siralamaYok?'Parkur ilerlemen durak haritasında gösterilir.':scoreStatus.get(activeRun)|| (o?.leaderboardSaved?'✓ Sonucun liderlik tablosuna kaydedildi.':'Sonucun sıralamaya kaydediliyor…');status.after(lb);count(document.getElementById('gsoPuan'),Number(o?.puan)||0);if(['dikte','cumle'].includes(o?.oyunKey)&&rankedPlayer())saveExtraLeaderboard(o);if(o?.savedReward){window.dmRewardFx?.result(o.savedReward,'saved:'+activeRun);count(xp.querySelector('[data-xp]'),Math.max(0,Number(o.savedReward.xp)||0),'+');count(xp.querySelector('[data-gold]'),Math.max(0,Number(o.savedReward.gold)||0),'+');status.textContent='Ödülün hesabına kaydedildi.';lb.textContent=o.resultNote||'İlerlemen sohbet haritana kaydedildi.';}else if(!student()){count(xp.querySelector('[data-xp]'),0,'+');count(xp.querySelector('[data-gold]'),0,'+');}return r;};
window.genelSonucEkraniGoster._oc=oldResult._oc;
// Presentation only: dialogue rewards were already committed by papi-chat.
window.dmShowSavedResult=o=>decorateResult(o,window.dmResultPresentation(o));
async function saveExtraLeaderboard(o){const run=o.runId,s=o.rewardScope||scope(o.oyunKey);try{const r=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:o.oyunKey+'LiderlikKaydet',isim:name(),runId:run,sinif:s.classNo+'. Sınıf',unite:s.units.join(','),dogru:o.dogru,yanlis:o.yanlis,puan:o.puan,puanTemel:o.temelPuan,puanSurum:3,suresaniye:o.sureSaniye})});const d=await r.json();if(!r.ok||d.status!=='success')return;const list=await fetch(apiURL+'?islem='+o.oyunKey+'LiderlikTumunuGetir&sinif='+encodeURIComponent(s.classNo+'. Sınıf')+'&donem=hafta&puanSurum=3&_='+Date.now()).then(r=>r.json());if(activeRun===run)window.genelSonucSiralamaCiz?.(Array.isArray(list)?list:list.liste||[],name());}catch{if(activeRun===run){const e=document.getElementById('dmLeaderboardStatus');if(e)e.textContent='Sıralama bağlantısı tamamlanamadı. Sonucun tekrar denenecek.';}}}
window.genelKomboGoster=function(n){if(!n||n%5!==0)return;document.querySelector('.dm-combo-celebration')?.remove();window.genelSesEfektiCal?.('kombo',n);if(window.dmRewardFx?.combo){window.dmRewardFx.combo(document.body,{streak:n});return;}const e=document.createElement('div');e.className='dm-combo-celebration';e.setAttribute('role','status');e.innerHTML='<div class="dm-combo-orbit"></div><img src="holiday-splashes/papi-panel.svg" alt="Kutlayan Papi"><div><small>HARİKA SERİ!</small><strong>'+n+' KOMBO</strong><span>Papi seninle gurur duyuyor!</span></div>';document.body.append(e);setTimeout(()=>e.remove(),2100);};
// Start speech in the click handler: deferring speak can lose mobile user activation.
function listeningStatus(message,utterance){
 const area=document.querySelector('#bzAlan[data-rq-kind="dinleSec"],#bzAlan[data-rq-kind="patternListen"],.ds-task[data-rq-kind="dinleSec"],.ds-task[data-rq-kind="patternListen"]');
 const button=area?.querySelector('.rq-listen');
 if(button){
  let fallback=area.querySelector('.dm-route-audio-fallback');
  if(!fallback){fallback=document.createElement('span');fallback.className='dm-route-audio-fallback';fallback.setAttribute('role','status');fallback.lang='en';fallback.style.cssText='display:block;text-align:center;font-weight:800;margin:6px 0;overflow-wrap:anywhere';button.after(fallback);}
  const word=String(utterance||'').trim();
  fallback.textContent=message&&word?word:'';
  fallback.hidden=!fallback.textContent;
  if(message&&word)return;
 }
 const target=document.getElementById('bzD1')?.parentElement||document.querySelector('.yo-dikte-dinle');
 if(!target){if(message)window.yoToast?.(message);return;}
 let el=target.parentElement.querySelector('.dm-listening-status');
 if(!el){el=document.createElement('p');el.className='dm-listening-status';el.setAttribute('role','status');el.style.cssText='font-size:13px;line-height:1.4;color:inherit;margin:8px 0';target.after(el);}
 el.textContent=message;el.hidden=!message;
}
let cachedEnglishVoice=null,englishVoiceResolved=false;
function refreshEnglishVoice(){
 try{
  const voices=window.speechSynthesis?.getVoices?.()||[];
  if(!voices.length)return cachedEnglishVoice;
  cachedEnglishVoice=voices.find(v=>/^en[-_]US/i.test(v.lang)&&v.localService)
   ||voices.find(v=>/^en/i.test(v.lang)&&v.localService)
   ||voices.find(v=>/^en[-_]US/i.test(v.lang))
   ||voices.find(v=>/^en/i.test(v.lang))
   ||null;
  englishVoiceResolved=true;
  return cachedEnglishVoice;
 }catch{return cachedEnglishVoice;}
}
function englishVoice(){
 if(englishVoiceResolved)return cachedEnglishVoice;
 return refreshEnglishVoice();
}
if('speechSynthesis'in window){setTimeout(refreshEnglishVoice,0);window.speechSynthesis.addEventListener?.('voiceschanged',refreshEnglishVoice);}
// Kural (28 Ekim 2026): oyunlarda seslendirme yalnızca Kulak Dedektifi'nde var.
// Diğer bütün oyunlar açıkken İngilizce kelime/cümle okuması yapılmaz; ses efektleri ve müzik etkilenmez.
const VOICE_FREE_GAME_ROOTS=['kelimeGolu','kelimeYarismaOverlay','jpOyunOverlay','boslukOyunOverlay','hafizaOyunOverlay','yagmurOyunOverlay','asmacaOyunOverlay','kelimebulOyunOverlay','esOyunOverlay','trenOyunOverlay','baOyunEkrani','rallyGame','kgOverlay','mvOverlay','harfBahcesiOverlay'];
function gameShown(el){if(!el||!el.getClientRects().length)return false;const s=getComputedStyle(el);return s.display!=='none'&&s.visibility!=='hidden';}
window.dmGameVoiceBlocked=function(){
 try{
  const yo=document.getElementById('yoModal');
  if(yo?.classList.contains('acik')&&gameShown(yo)){
   const active=window.OC?.aktif,game=yo.dataset.dmSelectedGame||(active&&!active.bitti?active.oyun:'');
   if(game==='dikte')return false;
   if(game==='cumle')return true;
  }
  return VOICE_FREE_GAME_ROOTS.some(id=>gameShown(document.getElementById(id)));
 }catch{return false;}
};
// All existing cards, games and lessons use this shared native speech path.
let installedSynth;
function installSpeechPlayback(){
 const synth=window.speechSynthesis;
 if(!synth||installedSynth===synth||typeof window.SpeechSynthesisUtterance!=='function')return;
 if(installedSynth)installedSynth.cancel();
 installedSynth=synth;
 const nativeSpeak=synth.speak.bind(synth),nativeCancel=synth.cancel.bind(synth);
 let pendingSpeakTimer=0,lastNativeCancelAt=0,activePart=null;
 function cancelNativeIfBusy(){
  try{
   if(synth.speaking||synth.pending||synth.paused){
    lastNativeCancelAt=Date.now();
    nativeCancel();
   }
  }catch{}
 }
 // Short utterances prevent speech engines from stopping during long passages.
 function speakInParts(u,ticket){
  const lines=u.text.trim().split(/(?<=[.!?])\s+/).flatMap(sentence=>
   sentence.length<=110?[sentence]:sentence.match(/.{1,110}(?:\s+|$)|\S+/g).map(part=>part.trim()));
  let index=0,retried=false,announced=false;
  function next(){
   if(ticket!==voiceGeneration)return;
   const part=new window.SpeechSynthesisUtterance(lines[index]);
   activePart=part;
   for(const key of ['lang','rate','pitch','volume'])part[key]=u[key];
   if(u.voice)part.voice=u.voice;
   const current=()=>activePart===part&&ticket===voiceGeneration;
   function fail(event){
    if(!current())return;
    activePart=null;
    clearTimeout(pendingSpeakTimer);
    if(retried){cancelNativeIfBusy();u.onerror?.(event);return;}
    retried=true;
    cancelNativeIfBusy();
    pendingSpeakTimer=setTimeout(next,120);
   }
   part.onstart=()=>{
    if(!current())return;
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer=setTimeout(()=>fail({error:'synthesis-failed'}),completionBudget(part));
    if(!announced){announced=true;u.onstart?.();}
   };
   part.onerror=fail;
   part.onend=()=>{
    if(!current())return;
    activePart=null;
    clearTimeout(pendingSpeakTimer);
    retried=false;
    if(++index===lines.length){u.onend?.();return;}
    pendingSpeakTimer=setTimeout(next,0);
   };
   pendingSpeakTimer=setTimeout(()=>fail({error:'synthesis-unavailable'}),3500);
   try{nativeSpeak(part);}catch{fail({error:'synthesis-failed'});}
  }
  next();
 }
 function completionBudget(u){
  return Math.max(6000,String(u.text).length*180/Math.max(.35,Number(u.rate)||1));
 }
 function startNativeSpeak(u,ticket){
  const run=()=>{
   if(ticket!==voiceGeneration)return;
   pendingSpeakTimer=0;
   try{
    if(!/^tr/i.test(u.lang||'')){
     const voice=englishVoice();
     u.lang=voice?.lang||u.lang||'en-US';
     u.voice=voice||u.voice||null;
    }
    if(synth.paused)synth.resume();
    if(u.voice&&u.voice.localService===false&&Number(u.pitch)>1.05)u.pitch=1;
    // Keep a strong reference so mobile WebKit never GCs the utterance mid-speech.
    activePart=u;
    if(u.dmPapiDialogue===true||u.text.length>110){
     clearTimeout(speechTimer);
     speakInParts(u,ticket);
    }else nativeSpeak(u);
   }catch{u.onerror?.({error:'synthesis-failed'});}
  };
  const wasBusy=!!(synth.speaking||synth.pending||synth.paused);
  if(wasBusy)cancelNativeIfBusy();
  const elapsed=Date.now()-lastNativeCancelAt;
  // iOS/Android AVSpeechSynthesizer needs ~180ms after cancel() so the new utterance isn't aborted mid-word.
  if(wasBusy||(lastNativeCancelAt&&elapsed<180)){
   clearTimeout(pendingSpeakTimer);
   pendingSpeakTimer=setTimeout(run,wasBusy?180:Math.max(60,180-elapsed));
  }else if(u.dmSurfPrompt===true){
   clearTimeout(pendingSpeakTimer);
   pendingSpeakTimer=setTimeout(run,24);
  }else{
   run();
  }
 }
 synth.cancel=function(){
  voiceGeneration++;
  clearTimeout(speechTimer);
  clearTimeout(pendingSpeakTimer);pendingSpeakTimer=0;
  window.dmSharedVoice?.cancel();
  activePart=null;window.dmCurrentUtterance=null;
  cancelNativeIfBusy();
 };
 synth.speak=function(u){
  if(!u||!String(u.text||'').trim())return;
  const papiDialogue=u.dmPapiDialogue===true&&!!document.querySelector('#tab-sohbet.active .ys-call');
  const surfPrompt=u.dmSurfPrompt===true&&!!document.querySelector('#dmDalgaSorfuOverlay:not([hidden]) #dsGameScreen:not(.ds-hidden)');
  if(!papiDialogue&&!surfPrompt&&window.dmGameVoiceBlocked()){u.onerror?.({error:'canceled'});return;}
  voiceGeneration++;clearTimeout(speechTimer);clearTimeout(pendingSpeakTimer);pendingSpeakTimer=0;activePart=null;
  const ticket=voiceGeneration;
  try{
   u.volume=Number.isFinite(u.volume)?Math.min(1,Math.max(0,u.volume)):1;
   const onstart=u.onstart,onend=u.onend,onerror=u.onerror;let started=false,settled=false,fellBackToNative=false;
   const shared=window.dmSharedVoice,turkish=/^tr(?:[-_]|$)/i.test(u.lang||'');
   const current=()=>ticket===voiceGeneration&&!settled;
   function settle(){
    settled=true;
    clearTimeout(speechTimer);
    if(window.dmCurrentUtterance===u)window.dmCurrentUtterance=null;
   }
   u.onstart=function(e){
    if(!current())return;
    clearTimeout(speechTimer);
    // Recorded audio is watched by actual media progress in shared-voice.js.
    if(fellBackToNative&&u.dmPapiDialogue!==true&&u.text.length<=110)speechTimer=setTimeout(()=>{
     if(!current())return;
     u.onerror({error:'synthesis-failed'});
     if(ticket===voiceGeneration)cancelNativeIfBusy();
    },completionBudget(u));
    if(!started){started=true;listeningStatus('');onstart?.call(this,e);}
   };
   u.onend=function(e){
    if(!current())return;
    settle();onend?.call(this,e);
   };
   function watchStart(){
    clearTimeout(speechTimer);
    speechTimer=setTimeout(()=>{
     if(!current())return;
     if(!fellBackToNative&&!turkish){fallBackToNative();return;}
     shared?.cancel(u);
     u.onerror({error:'speech-start-timeout'});
     if(ticket===voiceGeneration)cancelNativeIfBusy();
    },4500);
   }
   function fallBackToNative(){
    if(!current()||fellBackToNative)return;
    fellBackToNative=true;
    shared?.cancel(u);
    watchStart();
    startNativeSpeak(u,ticket);
   }
   u.onerror=function(e){
    if(!current())return;
    if(!turkish&&!fellBackToNative&&['audio-unavailable','audio-stalled','not-allowed'].includes(e?.error)){
     fallBackToNative();
     return;
    }
    settle();
    if(!['canceled','interrupted'].includes(e?.error)){
     listeningStatus(e?.error==='speech-start-timeout'?'Ses başlamadı. Bağlantını ve medya sesini kontrol edip Dinle düğmesine tekrar dokun.':e?.error==='turkish-recording-missing'?'Bu Türkçe ses kaydı henüz hazır değil.':e?.error==='not-allowed'?'Sesi başlatmak için Dinle düğmesine tekrar dokun.':['voice-unavailable','language-unavailable','synthesis-unavailable'].includes(e?.error)?'İngilizce okuma sesi bulunamadı. Telefonun metinden sese ayarlarında İngilizce sesini etkinleştirip tekrar dene.':'Ses açılamadı. Telefonun medya sesini kontrol edip Dinle düğmesine tekrar dokun.',u.text);
    }
    onerror?.call(this,e);
   };
   window.dmCurrentUtterance=u;listeningStatus('');
   // Only verified recordings are used for Turkish learning audio.
   if(!shared?.urlFor(String(u.text||''),u.lang)){
    shared?.cancel();
    if(turkish){cancelNativeIfBusy();u.onerror({error:'turkish-recording-missing'});return;}
    fallBackToNative();
    return;
   }
   watchStart();
   cancelNativeIfBusy();
   if(!shared.play(u)){
    if(turkish)u.onerror({error:'audio-unavailable'});
    else fallBackToNative();
   }
  }catch{u.onerror?.({error:'synthesis-failed'});}
 };
}
installSpeechPlayback();
window.addEventListener?.('dm:native-speech-ready',installSpeechPlayback);
window.dmListen=function(text,slow=false){
 const value=String(text||'').trim();if(!value)return;
 if(!('speechSynthesis'in window)||typeof window.SpeechSynthesisUtterance!=='function'){listeningStatus('Bu cihazda sesli okuma desteklenmiyor. Chrome ile açıp tekrar dene.',value);return;}
 const u=new window.SpeechSynthesisUtterance(value);u.lang='en-US';u.rate=slow?.35:.85;u.pitch=1;
 window.speechSynthesis.cancel();window.speechSynthesis.speak(u);
};

window.addEventListener('online',()=>read().forEach(claim));window.addEventListener('dm:story-close',recoveryReminder);setTimeout(recoveryReminder,3000);setInterval(()=>{if(navigator.onLine&&student())read().filter(claimDue).forEach(claim);},15000);
})();
