/* DijiMedu: one account-selected route, using the existing two progress engines. */
(()=>{'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Y=()=>typeof yo!=='undefined'&&yo?yo:null,who=()=>typeof aktifOgrenciAdi!=='undefined'?String(aktifOgrenciAdi||''):'';
const img=(name,cls='')=>'<img class="'+cls+'" src="route-assets/'+name+'" alt="" decoding="async">';
const art=(name,cls='')=>img(name+'.svg',cls);
const tell=m=>window.yoToast?.(m);
const hasSchoolGrade=n=>Number.isInteger(n)&&n>=1&&n<=10;
const schoolFocusKey=()=>who()?'dm_school_profile_grade:'+who().toLocaleLowerCase('tr'):'';
function schoolProfileFocus(){
 try{return Number(localStorage.getItem(schoolFocusKey()))||0;}catch{return 0;}
}
function setSchoolProfileFocus(grade){
 const key=schoolFocusKey();
 if(!key)return;
 try{if(hasSchoolGrade(grade))localStorage.setItem(key,String(grade));else localStorage.removeItem(key);}catch{}
}
document.addEventListener('dm:kisisel-bilgiler',e=>{
 if(e.detail?.gradeChanged){setSchoolProfileFocus(e.detail.learnerProfile?.purpose==='school'?Number(e.detail.sinif):0);if(unified()&&document.querySelector('#tab-dunya.active .rt-root'))refreshLearning();}
});
document.addEventListener('dm:school-lesson-completed',e=>{
 const grade=schoolProfileFocus();
 if(!grade||routeMap?.owner!==who()||(routeMap.learn&&!routeMap.unified))return;
 const first=routeMap.steps.find(step=>(!routeMap.unified||step.source==='school')&&schoolInfo(step).grade===grade);
 if(first?.no===e.detail?.stopNo)setSchoolProfileFocus(0);
});
let preview=null,latest=null,epoch=0,sceneOwner='';
/* 1–8. sınıf öğrencileri Öğrenme Yolu'na seviye testinden sonra geçer (sunucu: startPath.learningRoute). */
const unified=()=>!!who()&&window.DMUnifiedRoute?.enabled()===true;
const learningNeedsTest=()=>window.dmProgression?.status?.()?.startPath?.learningRoute==='needs-test';
function purpose(){if(preview)return preview;return Y()?.dmLearningPurpose==='independent'&&!learningNeedsTest()?'independent':'school';}
/* Öğrenme Yolu'nu seçmiş ama (kural sonrası) testi olmayan sınıf öğrencileri: uygulamaya girince
   seçim Okul Yolum olarak kaydedilir ve doğrudan Macera parkuru açılır. Öbür tarafa geçmek isteyen testi çözer. */
let learningRedirectOwner='';
document.addEventListener('dm:progression-status',async()=>{const owner=who();if(unified()||!owner||learningRedirectOwner===owner||Y()?.dmLearningPurpose!=='independent'||!learningNeedsTest())return;learningRedirectOwner=owner;
 const ok=await setPurpose('school',{reopen:true});
 if(ok&&owner===who())tell('Okul Yolum’dasın. Öğrenme Yolu’na geçmek için önce 24 soruluk seviye testini çözmelisin.');
});
function askLearningTest(){
 // Zorunlu: Öğrenme Yolu'na geçmek isteyen sınıf öğrencisine doğrudan seviye testi açılır.
 const owner=who(),done=()=>{document.removeEventListener('dm:start-point-chosen',chosen);};
 const chosen=e=>{if(e.detail?.owner&&e.detail.owner!==owner)return;done();document.addEventListener('dm:progression-status',()=>{if(owner===who()&&!learningNeedsTest())setPurpose('independent');},{once:true});window.dmProgression?.refresh?.(true);};
 document.addEventListener('dm:start-point-chosen',chosen);
 const v=window.dmStartPlacement?.open?.({source:'learning-route'});
 if(!v){done();tell('Öğrenme Yolu için önce seviye testini çözmen gerekiyor. Test şu an açılamadı; Profil › Seviye Testi’nden deneyebilirsin.');}
}
function week(){const d=new Date(Date.now()+10800000);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
function heading(o={}){return '<header class="rt-top"><h1>'+ (purpose()==='school'?'Okul Yolum':'Öğrenme Yolum')+'</h1><div class="rt-wallet"><button type="button" data-rt-wallet="energy" aria-label="Enerji bilgileri">⚡ <b data-dm-energy>'+esc(o.energy??'–')+'</b></button><button type="button" data-rt-wallet="gold" aria-label="Mağaza ve altın">🪙 <b data-dm-gold>'+esc(o.gold??Y()?.altin??0)+'</b></button></div></header>';}
let weeklyClaimOwner='',weeklyError='';
function weekly(){return window.dmRouteMissions?.markup('weekly')||'<section class="rt-week rt-card"><p>Haftalık görevler hazırlanıyor…</p></section>';}

async function claimWeekly(){const owner=who();if(!owner||weeklyClaimOwner)return;weeklyClaimOwner=owner;weeklyError='';refreshCards();try{
 const r=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'haftalikHedefOdulAl',ogrenci:owner,t:localStorage.getItem('ing_token')||''})}),d=await r.json();if(!r.ok||!d.ok||!d.haftaHedef)throw Error(d.mesaj||d.message||'Ödül şu an alınamadı. Tekrar dene.');if(owner!==who())return;
 if(d.yo&&window.dmApplyRewardState)window.dmApplyRewardState(d.yo,owner);else if(Number.isFinite(Number(d.altin)))Y().altin=Number(d.altin);
 Y().haftaHedef=d.haftaHedef;window.yoKaydet?.();if(d.newlyAwarded)tell('🎉 Hedef tamamlandı! +'+(d.awardedGold||0)+' altın');
 }catch(e){if(owner===who())weeklyError=e.message;}finally{if(weeklyClaimOwner===owner)weeklyClaimOwner='';if(owner===who())refreshCards();}}

function tasks(){return window.dmRouteMissions?.markup('daily')||'<section class="rt-tasks rt-card"><p>Günlük görevler hazırlanıyor…</p></section>';}

function schoolInfo(s){const label=String(s?.label||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'),grade=/(\d+)\.\s*sinif/.exec(label),unit=/(\d+)\.\s*unite/.exec(label),part=/·\s*(\d+)\s*\/\s*(\d+)/.exec(label);const explicit=Number(s?.classNo??s?.sinif??s?.grade),parsed=Number(grade?.[1]),encoded=Math.floor((Number(s?.no)-200000)/10000);return {grade:[explicit,parsed,encoded].find(hasSchoolGrade)||1,unit:s?.unitNo??s?.unite??unit?.[1]??'Karışık',part:Number(s?.part??part?.[1]??1),count:Number(part?.[2]||1)};}

function node(s,i,current,learn){
 const state=s.done?'done':s.current||i===current?'current':s.available?'open':'locked',label=learn?s.cefr+' · '+s.title:s.label;
 const attrs=learn?'data-rt="chapter" data-chapter="'+s.id+'"':'data-rt="school-stop" data-b="'+s.b+'" data-d="'+s.d+'"';
 const visual=learn?(state==='current'?icon('play'):icon(['book','chat','bulb','atom','leaf'][i%5])):'<b class="rt-tile-number">'+routeNumber(s,i,false)+'</b>'+(state==='locked'?'<i class="rt-tile-lock">'+icon('lock')+'</i>':'');
 return '<button type="button" class="rt-node '+state+(learn?'':' dm-adventure-node')+'" '+attrs+' aria-label="'+esc((label||'Bölüm')+(state==='done'?', tamamlandı':state==='current'?', sıradaki':state==='locked'?', kilitli':', açık'))+'" '+(!s.available?'disabled':'')+' '+(state==='current'?'aria-current="step"':'')+'><span class="rt-tile-art" aria-hidden="true">'+visual+'</span></button>';
}
function chestReady(){return (window.dmActiveTime?.unclaimed?.().length||0)>0||Object.values(window.dmProgression?.status?.()?.chests||{}).some(state=>state==='ready');}
function chestMarkup(){const ready=chestReady();return '<button type="button" class="rt-map-chest'+(ready?' is-ready':'')+'" data-rt="chests" aria-label="'+(ready?'Kazandığın sandığı aç':'Parkur sandıklarını göster')+'">'+img('chest-three.svg','rt-chest-art')+'<span class="rt-v3-chest-label">Sandık</span><span class="rt-chest-open"'+(ready?'':' hidden')+'>AÇ</span></button>';}
/* Harita yan kartlarındaki rozetler: Planım bitmediyse kırmızı 1, Görevler bitmediyse kırmızı nokta,
   alınacak görev ödülü varsa yeşil sayı, açılacak sandık varsa yeşil sayı. */
function toolBadge(button,kind,text,label){if(!button)return;let b=button.querySelector(':scope>.rt-tool-badge');if(!kind){b?.remove();button.removeAttribute('data-badge');return;}
 if(!b){b=document.createElement('span');b.className='rt-tool-badge';button.append(b);}b.className='rt-tool-badge is-'+kind+(text?'':' is-dot');b.textContent=text;b.setAttribute('aria-label',label);b.setAttribute('role','status');button.dataset.badge=kind;}
function paintToolBadges(){
 const plan=window.dmLearningCompanion?.planState?.(),missions=window.dmRouteMissions?.badge?.(),chests=Object.values(window.dmProgression?.status?.()?.chests||{}).filter(state=>state==='ready').length+(window.dmActiveTime?.unclaimed?.().length||0);
 document.querySelectorAll('.rt-v3-tools,.rt-medal-tools').forEach(tools=>{
  const p=tools.querySelector('[data-rt="plan"]'),m=tools.querySelector('[data-rt="missions"]'),c=tools.querySelector('[data-rt="chests"]');
  if(tools.classList.contains('rt-medal-tools')){
   const remaining=plan?Math.max(0,plan.total-plan.done):0, pending=missions?.remaining||0;
   toolBadge(p,plan?.claimable||remaining?'red':'','',plan?.claimable?'Plan ödülün hazır':'Bugünkü planın tamamlanmadı');
   toolBadge(m,missions?.claimable||pending?'red':'','',missions?.claimable?'Alınabilir görev ödülü var':'Tamamlanmamış görevlerin var');
   return;
  }
  toolBadge(p,plan&&plan.done<plan.total?'red':'',plan&&plan.done<plan.total?'1':'','Bugünkü planın tamamlanmadı');
  if(missions?.claimable)toolBadge(m,'green',String(missions.claimable),missions.claimable+' görev ödülü alınmayı bekliyor');
  else toolBadge(m,missions?.open?'red':'','','Tamamlanmamış görevlerin var');
  toolBadge(c,chests?'green':'',chests?String(chests):'',chests+' sandık açılmayı bekliyor');
  const open=c?.querySelector('.rt-chest-open');if(open)open.hidden=true;
 });
}
if(typeof document!=='undefined'&&typeof document.createElement==='function'&&document.head&&!document.getElementById('rtToolBadgeStyle')){const st=document.createElement('style');st.id='rtToolBadgeStyle';st.textContent='body #tab-dunya :is(.rt-v3-tools,.rt-medal-tools)>button .rt-tool-badge{position:absolute;top:-7px;right:6px;min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:11px;display:flex;align-items:center;justify-content:center;font:800 12px/1 system-ui,sans-serif;color:#fff;border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.18);z-index:2;pointer-events:none}body #tab-dunya :is(.rt-v3-tools,.rt-medal-tools)>button .rt-tool-badge.is-red{background:#e5484d}body #tab-dunya :is(.rt-v3-tools,.rt-medal-tools)>button .rt-tool-badge.is-green{background:#1f9d55}body #tab-dunya :is(.rt-v3-tools,.rt-medal-tools)>button .rt-tool-badge.is-dot{min-width:14px;width:14px;height:14px;padding:0;top:-4px;right:10px}';document.head.append(st);}
if(typeof setInterval==='function')setInterval(()=>{if(!document.hidden&&document.querySelector('.rt-v3-tools,.rt-medal-tools'))paintToolBadges();},2000);
window.dmPaintToolBadges=paintToolBadges;
function paintChests(){const ready=chestReady();document.querySelectorAll('.rt-map-chest').forEach(b=>{b.classList.toggle('is-ready',ready);b.setAttribute('aria-label',ready?'Kazandığın sandığı aç':'Parkur sandıklarını göster');const label=b.querySelector('.rt-chest-open');if(label)label.hidden=true;});document.querySelectorAll('.rt-medal-chest').forEach(b=>{b.classList.toggle('is-ready',ready);b.querySelector('span').textContent=ready?'Ödülü al':'Sandıklarım';});paintToolBadges();}
document.addEventListener('dm:time',paintChests);
document.addEventListener('dm:companion-summary',paintToolBadges);
document.addEventListener('dm:progression-status',paintChests);
async function refreshChests(force=false){await window.dmProgression?.refresh?.(force);paintChests();}
function routeTitle(s,learn){
 if(learn)return String(s?.title||'Öğrenme durağı').replace(/^\d+\.\s*Durak\s*·\s*/i,'');
 return window.dmParkurDurakAdi?.(s.b,s.d)||('Kelime çalışması · '+schoolInfo(s).part);
}
function routeNumber(s,i,learn){if(learn)return Number(/^([0-9]+)\./.exec(s.title||'')?.[1]||i+1);const group=(latest?.allSteps||latest?.steps||[]).filter(x=>schoolInfo(x).grade===schoolInfo(s).grade),at=group.findIndex(x=>x.b===s.b&&x.d===s.d);return at>=0?at+1:Number(s.d??i)+1;}
function routeGroup(s,learn){const info=schoolInfo(s);return learn?(s.theme||s.cefr+' · Öğrenme Yolu'):(info.grade+'. Sınıf · Ünite '+info.unit);}
let routeMap=null,mapSerial=0,mapResize=null;
const ROW=144,TOP=78;
function mapX(i,learn){return (learn?[40,30,40,42,40]:[49,39,49,59,49])[i%5];}
/* Her durağın üstünde başarıya göre 3 yıldız: Okul Yolum yo.baYildiz[durak no], Öğrenme Yolum yo.mlYildiz[bölüm id].
   Kaydı olmayan eski tamamlanmış duraklar en az 1 yıldız gösterir; tamamlanmamış duraklarda yıldızlar boştur. */
function stopStars(step,learn){if(step.source)learn=step.source==='thematic';const y=typeof yo!=='undefined'&&yo?yo:null,saved=Number(learn?y?.mlYildiz?.[step.id]:y?.baYildiz?.[step.no])||0;return step.done?Math.max(1,Math.min(3,saved)):0;}
function starsMarkup(step,learn){const n=stopStars(step,learn);return '<span class="rt-v3-stars'+(n?' is-earned':'')+'" role="img" aria-label="'+n+' / 3 yıldız">'+[0,1,2].map(i=>'<i class="'+(i<n?'on':'')+'">'+(i<n?'★':'☆')+'</i>').join('')+'</span>';}
if(typeof document!=='undefined'&&typeof document.createElement==='function'&&document.head&&!document.getElementById('rtStopStarStyle')){const st=document.createElement('style');st.id='rtStopStarStyle';st.textContent='body #tab-dunya .rt-v3-stop .rt-v3-stars{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);display:flex;gap:1px;pointer-events:none;z-index:3}body #tab-dunya .rt-v3-stop .rt-v3-stars i{font-style:normal;font-size:12px;line-height:1;color:#d9d6e3;text-shadow:0 1px 0 #fff}body #tab-dunya .rt-v3-stop .rt-v3-stars i.on{color:#f5b301;text-shadow:0 1px 0 #b7790033}body #tab-dunya .rt-v3-stop .rt-v3-stars i:nth-child(2){transform:translateY(-3px)}';document.head.append(st);}
function mapRows(map,from,to){
 const {steps,current,learn}=map,visible=steps.slice(from,to),point=i=>[mapX(i,learn),TOP+i*ROW];
 const first=Math.max(0,from-1),last=Math.min(steps.length,to+1);
 const curve=Array.from({length:last-first},(_,k)=>first+k).map((i,k)=>{const [x,y]=point(i),[px,py]=point(i-1);return k?'C'+px+' '+(py+ROW/2)+' '+x+' '+(y-ROW/2)+' '+x+' '+y:'M'+x+' '+y;}).join(' ');
 return '<svg class="rt-flow-trail" viewBox="0 0 100 '+map.height+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+curve+'"/></svg>'+visible.map((step,k)=>{
  const i=from+k,state=step.done?'done':i===current?'current':step.available?'open':'locked',prev=steps[i-1],group=routeGroup(step,learn),boundary=!prev||group!==routeGroup(prev,learn);
  return (boundary?'<div class="rt-flow-theme" style="top:'+(TOP+i*ROW-61)+'px"><b>'+esc(group)+'</b></div>':'')+'<div class="rt-stop rt-v3-stop '+state+'" data-route-index="'+i+'" style="--x:'+mapX(i,learn)+'%;--y:'+(TOP+i*ROW)+'px">'+node(step,i,current,learn)+(learn?'<span class="rt-v3-number" aria-hidden="true">'+routeNumber(step,i,true)+'</span>':'')+(step.done?'<span class="rt-v3-check" aria-hidden="true">✓</span>':'')+starsMarkup(step,learn)+'<span class="rt-stop-label">'+esc(routeTitle(step,learn))+'</span>'+(i===current?'<img class="rt-flow-papi" src="route-assets/'+(learn?'papi-english.webp':'papi-school.webp')+'" alt="Papi">':'')+'</div>';
 }).join('');
}
function pathMarkup(steps,current,learn){
 const active=steps[current],all=learn?steps:(latest?.allSteps||steps);
 const focus=learn?current:Math.max(0,all.findIndex(x=>x.b===active?.b&&x.d===active?.d));
 const group=all.filter(x=>learn?x.cefr===active?.cefr:schoolInfo(x).grade===schoolInfo(active).grade),done=group.filter(x=>x.done).length,total=group.length,info=schoolInfo(active),level=learn?(active?.cefr||'A1'):info.grade+'. Sınıf';
 const map={steps:all,current:focus,learn,key:++mapSerial,height:Math.max(300,TOP+all.length*ROW),from:Math.max(0,focus-5),to:Math.min(all.length,focus+9)};routeMap=map;
 return '<section class="rt-path rt-v3-map" data-route-map="'+map.key+'" aria-label="'+esc(level)+' · Öğrenme durakları"><header class="rt-v3-summary"><button type="button" class="rt-v3-level" data-rt="all" aria-label="'+(learn?'Öğrenme Yolum':'Okul Yolum')+' tüm durakları göster">'+icon('book')+'<span><b>'+esc(level)+(learn?'':' · Ünite '+info.unit)+'</b><small>'+done+' / '+total+' durak tamamlandı</small><progress value="'+done+'" max="'+Math.max(1,total)+'" aria-label="'+esc(level)+' ilerlemesi"></progress></span></button><button type="button" class="rt-v3-switch" data-rt="switch-route" aria-label="Parkur değiştir">'+icon('switch')+'</button></header><div class="rt-v3-canvas"><div class="rt-v3-art" aria-hidden="true"></div><div class="rt-v3-scroll" tabindex="0" role="region" aria-label="'+(learn?'Öğrenme Yolu':'Okul Yolum')+' · tüm durakları kaydırarak keşfet"><div class="rt-flow-world" style="height:'+map.height+'px">'+mapRows(map,map.from,map.to)+'</div></div><aside class="rt-v3-tools" aria-label="Parkur araçları"><button type="button" data-rt="plan">'+icon('calendar')+'<span>Planım</span><small>Bugünün dersleri</small></button><button type="button" data-rt="missions">'+icon('tasks')+'<span>Görevler</span><small>Günlük ve haftalık</small></button>'+chestMarkup()+'</aside></div><div class="rt-continue">'+(active?.available?'<button type="button" class="rt-start '+(learn?'':'dm-map-continue')+'" '+(learn?'data-rt="continue"':'data-rt="school-stop" data-b="'+active.b+'" data-d="'+active.d+'"')+'>'+icon('play')+' Devam et</button>':'<span class="rt-v3-empty">Parkurun hazırlanıyor…</span>')+'</div></section>';
}
const medalParrot='<svg class="rt-medal-parrot" viewBox="0 0 64 64" aria-hidden="true"><path class="rt-medal-feather" d="M19 24c-7-3-6-9 3-10l9 1c-9-5-5-13 4-11 7 2 13 7 14 14-3 5-11 7-19 8z"/><path class="rt-medal-head" d="M47 20c-10-4-24 1-32 9l-7 9 8-1c-5 6-6 15 0 20l5-3c6 7 19 9 29 3l-4-7 5-14c3-7 1-12-4-16z"/><path class="rt-medal-cheek" d="M43 35c-6 2-8 7-7 12 1 6 5 9 10 12l4-2-4-8 7-10z"/><path class="rt-medal-beak" d="M50 32c9-1 14 7 11 15l-3 7c-2-5-6-7-13-7-2-6 0-12 5-15z"/><circle cx="34" cy="36" r="6"/><circle class="rt-medal-eye" cx="35" cy="36" r="1.4" fill="currentColor" stroke="none"/></svg>';
function medalLayout(steps,learn,top,row){
 const unitNames=new Map();
 if(!learn)for(const word of window.masterKelimeHavuzu||[]){
  const key=Number(word.sinif)+':'+Number(word.unite),name=String(word.unit_name||word.unit_title||'').trim();
  if(name&&!unitNames.has(key))unitNames.set(key,name);
 }
 let previousKey,extra=0;
 return steps.map((step,i)=>{
  const {grade,unit}=schoolInfo(step),unitNumber=Number(unit);
  const title=learn?(step.topicTitle||step.theme):unitNames.get(grade+':'+unitNumber);
  const key=learn?JSON.stringify([step.cefr,step.theme,step.topic??title]):grade+':'+(unitNumber||'mixed');
  const section=learn?[step.cefr,step.theme===title?'':step.theme].filter(Boolean).join(' · '):
   grade+'. Sınıf · '+(unitNumber?unitNumber+'. Ünite':'Karışık üniteler');
  const boundary=i>0&&key!==previousKey;
  previousKey=key;
  if(boundary)extra+=60;
  const y=top+i*row+extra;
  const dividerY=y-(row+60)/2;
  return {y,key,divider:boundary?{y:dividerY,section,title}:null};
 });
}
function medalDivider(divider){
 if(!divider)return '';
 const {y,section,title}=divider;
 return '<h2 class="rt-medal-divider" style="top:'+y+'px"><span>'+
  (section&&title?'<small>'+esc(section)+'</small>':'')+
  '<strong>'+esc(title||section)+'</strong></span></h2>';
}
// The server credits the box in the same transaction as the lesson.
// Only look up a receipt for a milestone, since the result screen can precede the credit.
const islandPending=new Set();
function islandResult(stop,learn,attempt=0){
 const owner=who(),map=routeMap;
 if(!owner||!stop||!map||map.owner!==owner||(!map.unified&&map.learn!==learn)||!window.supabaseClient?.rpc)return;
 const index=map.steps.findIndex(x=>(!map.unified||x.source===(learn?'thematic':'school'))&&Number(learn?x.id:x.no)===Number(stop));
 if(index<0||(map.unified?!map.steps[index].rewardNumber||map.steps[index].rewardNumber%5!==0:map.layout[index].number%5!==0))return;
 const key='dm:island:'+owner+':'+stop;
 if(islandPending.has(key))return;
 let token;try{token=localStorage.getItem('ing_token');if(!token||localStorage.getItem(key))return;}catch{return;}
 islandPending.add(key);
 async function read(){
  let retry=false;
  try{
   if(who()!==owner||localStorage.getItem('ing_token')!==token)return;
   const {data:r}=await window.supabaseClient.rpc('dm_island_receipt',{p_token:token,p_stop:Number(stop)});
   if(!r){
    if(++attempt<4&&who()===owner){retry=true;setTimeout(read,1000*attempt);return;}
    return;
   }
   if(who()!==owner||localStorage.getItem('ing_token')!==token||String(r.owner).toLocaleLowerCase('tr')!==owner.toLocaleLowerCase('tr')||localStorage.getItem(key))return;
   const label={xp:'500 XP',gold:'300 altın',duel:'1 canlı düello hakkı',papizzle:'1 Premium oyun hakkı'}[r.prize]||'Nadir Papi';
   const note=r.prize==='duel'?'Bugün kullanabilirsin.':r.prize==='papizzle'?'Bugün Papizzle’da kullanabilirsin.':r.prize.startsWith('gold-')?'Papi koleksiyonuna eklendi.':'Hesabına eklendi.';
   const dialog=document.createElement('dialog');dialog.id='dmIslandPrize';
   dialog.innerHTML='<div>'+Number(r.number)+'. durak · '+(r.number%10?'Sürpriz kutu':'Altın kutu')+'</div><img alt="" src="worlds/prize.webp"><strong>'+label+'</strong><small>'+note+'</small><button type="button">Harika!</button>';
   dialog.querySelector('button').onclick=()=>dialog.close();
   dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
   localStorage.setItem(key,'1');window.dmProgression?.refresh?.(true);
  }catch{}finally{if(!retry)islandPending.delete(key);}
 }
 setTimeout(read,learn?100:850);
}
document.addEventListener('dm:school-lesson-completed',e=>islandResult(e.detail?.stopNo,false));
document.addEventListener('dm:learning-progress',e=>{if(e.detail?.completed)islandResult(e.detail.chapter,true)});

function medalRow(map,step,i){
 const {current,learn}=map;
 const active=i===current,locked=!step.available,start=active&&!locked,n=map.layout[i].number;
 // Öğrenme Yolu: her durak yeni başlangıç olarak seçilebilir; Okul Yolum etkilenmez.
 const lessonLearn=step.source?step.source==='thematic':learn;
 const sectionStart=learn&&!map.unified&&!active;

 const action=lessonLearn?'data-rt="chapter" data-chapter="'+step.id+'"':'data-rt="school-stop" data-b="'+step.b+'" data-d="'+step.d+'"';
 const caption=step.done?'Tekrar et':'Devam et';
 const label=n+'. Durak · '+routeTitle(step,learn)+(locked?' · Kilitli':step.done?' · '+stopStars(step,learn)+' yıldız':'');
 const rewardNumber=map.unified?step.rewardNumber:(step.rewardNumber||n);
 const gift=rewardNumber>0&&rewardNumber%5===0, gold=rewardNumber>0&&rewardNumber%10===0;
 const sprite=gift?(locked?'closed':step.done?'prize':'surprise'):(locked?'sleeping':step.done?'won':'active');
 const stars=stopStars(step,learn);
 return '<div class="dmw-row '+(i%2?'dmw-low ':'dmw-high ')+(sprite==='active'?'dmw-active':sprite)+(gold?' gold':'')+(gift?' gift':'')+(active?' is-current':'')+(i===map.steps.length-1?' last':'')+'" data-index="'+i+'" style="--index:'+i+'">'+
  (i===map.steps.length-1?'':'<svg class="dmw-bend" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0 C85 0 15 100 100 100" fill="none" stroke="#bd96f3" stroke-linecap="round" stroke-dasharray=".1 10" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>')+
  '<button type="button" class="rt-medal-stop'+(start?' rt-medal-start':'')+(locked?' is-locked':step.done?' is-done':'')+'" '+
  (start&&lessonLearn?'data-rt="continue" data-chapter="'+step.id+'"':action)+(locked?' data-locked="1" data-next="'+(map.steps[current]&&map.steps[current].available?map.layout[current].number:'')+'" aria-disabled="true"':'')+(active?' aria-current="step"':'')+
  ' aria-label="'+esc((start?caption+' · ':'')+label)+'">'+
  '<span class="papi-pose"><img src="worlds/'+sprite+'.webp" alt="" draggable="false" decoding="async" '+(active?'fetchpriority="high"':'')+'>'+
  '<span class="dmw-number rt-medal-stop-number" aria-hidden="true">'+n+'</span>'+
  (step.done&&(gift||stars<3)?'<span class="dmw-stars" aria-hidden="true">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</span>':'')+
  '</span>'+(start?'<span class="dmw-cta">'+caption+'</span>':'')+
  '</button>'+
  (sectionStart?'<button type="button" class="dmw-jump" data-rt="start-here" data-chapter="'+step.id+'" aria-label="'+esc('Buradan devam et · '+routeTitle(step,learn))+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 3v18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6 4c4-3 8 3 13 0v11c-5 3-9-3-13 0z"/></svg></button>':'')+
  '</div>';
}
function medalRows(map,from,to){
 return map.steps.slice(from,to).map((step,k)=>{
  const index=from+k;
  if(index===map.current)return '';
  return '<div data-stop-index="'+index+'">'+medalRow(map,step,index)+'</div>';
 }).join('');
}
function updateMedalWindow(windowEl,map,from,to){
 // Keep overlapping stops and badge buttons mounted while their window shifts.
 for(const entry of Array.from(windowEl.children)){
  const index=Number(entry.dataset.stopIndex);
  if(index<from||index>=to)entry.remove();
 }
 if(to<=from)return;
 const first=windowEl.firstElementChild,last=windowEl.lastElementChild;
 if(!first){windowEl.insertAdjacentHTML('beforeend',medalRows(map,from,to));return;}
 const start=Number(first.dataset.stopIndex),end=Number(last.dataset.stopIndex)+1;
 if(from<start)windowEl.insertAdjacentHTML('afterbegin',medalRows(map,from,start));
 if(end<to)windowEl.insertAdjacentHTML('beforeend',medalRows(map,end,to));
}
function medalSectionProgress(map){
 if(map.unified){const group=window.DMUnifiedRoute.regions(map.steps).find(g=>g.rows.includes(map.steps[map.current]))?.rows||[];return group.length?{total:group.length,done:group.filter(s=>s.done).length}:null;}
 const section=map.layout[map.current];
 if(!section)return null;
 let from=map.current,to=map.current+1;
 while(map.layout[from-1]?.key===section.key)from--;
 while(map.layout[to]?.key===section.key)to++;
 return {total:to-from,done:map.steps.slice(from,to).filter(step=>step.done).length};
}
function medalRouteMarkup(steps,current,learn,isUnified=false){
 const active=steps[current],title=learn?'Öğrenme Yolum':'Okul Yolum',info=schoolInfo(active);
 const region=isUnified?window.DMUnifiedRoute.regions(steps).find(g=>g.rows.includes(active)):null;
 const subtitle=isUnified?[region?.name,active?.theme].filter(Boolean).join(' · '):learn?[active?.cefr,active?.theme].filter(Boolean).join(' · '):active?info.grade+'. Sınıf · '+(Number(info.unit)?info.unit+'. Ünite':info.unit):'';
 const previous=routeMap,owner=who(),prior=previous?.steps[previous.current];
 const sameStop=(a,b)=>a&&b&&(isUnified?a.key===b.key:learn?a.id===b.id:a.b===b.b&&a.d===b.d);
 const completed=previous?.learn===learn&&!!previous.unified===isUnified&&previous.owner===owner&&prior&&!prior.done
  ?steps.findIndex(step=>step.done&&sameStop(step,prior)):-1;
 const map={steps,current,learn,unified:isUnified,owner,token:routeToken(),key:++mapSerial,top:56,row:80,from:Math.max(0,current-5),to:Math.min(steps.length,current+9),renderRows:medalRows,celebrate:completed};
 map.layout=medalLayout(steps,learn,map.top,map.row);
 if(isUnified){const groups=window.DMUnifiedRoute.regions(steps),byStep=new Map(groups.flatMap(g=>g.rows.map(step=>[step,g.name])));map.layout.forEach((v,i)=>{if(v.divider)v.divider.section=byStep.get(steps[i])||'Öğrenme Yolum';});}
 const counts=new Map();
 map.layout.forEach((v,i)=>{
  const grade=schoolInfo(steps[i]).grade;
  counts.set(grade,(counts.get(grade)||0)+1);
  v.number=isUnified?(steps[i].routeNumber||i+1):learn?routeNumber(steps[i],i,true):counts.get(grade);
 });

 map.height=(map.layout.at(-1)?.y??map.top)+map.row+55;
 routeMap=map;
 const progress=medalSectionProgress(map);
 if(completed>=0&&(isUnified?steps[completed].rewardNumber>0&&steps[completed].rewardNumber%5===0:map.layout[completed]?.number%5===0)){const thematic=isUnified?steps[completed].source==='thematic':learn;islandResult(thematic?steps[completed].id:steps[completed].no,thematic);}
 const progressLabel=progress?progress.done+' / '+progress.total+' durak tamamlandı':'';
 const progressMarkup=progress?'<span class="rt-route-progress" aria-hidden="true"><progress max="'+progress.total+'" value="'+progress.done+'"></progress><span>'+progressLabel+'</span></span>':'';
 // [24 Kas 2026] Parkurdaki Sürpriz Yumurta (her 3 durakta çatlayan) tamamen kaldırıldı; sunucuya istek atılmaz.

 return '<section class="bi-scene rt-medal-route'+(learn?'':' rt-medal-school')+'" data-route-map="'+map.key+'" aria-label="'+title+'">'+
  '<header class="rt-medal-header"><div class="rt-medal-unit"><button type="button" class="rt-route-explorer" data-rt="all" aria-label="'+esc([title,subtitle,progress?progressLabel+' tamamlandı':'','Tüm durakları göster'].filter(Boolean).join(' · '))+'"><span class="rt-route-copy"><span class="rt-route-name">'+title+'</span><span class="rt-route-subtitle">'+esc(subtitle)+'</span>'+progressMarkup+'</span><span class="rt-route-chevron" aria-hidden="true">⌄</span></button>'+(isUnified?'':'<button type="button" data-rt="switch-route" aria-label="Parkur değiştir">'+icon('route')+'<span>Rota değiştir</span><span aria-hidden="true">›</span></button>')+'</div>'+
  '<details class="rt-agenda"><summary><span class="rt-quick-icon rt-agenda-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="dmAgPurple" x2=".8" y2="1"><stop stop-color="#d4adff"/><stop offset=".5" stop-color="#9265ff"/><stop offset="1" stop-color="#6636dc"/></linearGradient><linearGradient id="dmAgPink" x2="0" y2="1"><stop stop-color="#ff898b"/><stop offset="1" stop-color="#f53663"/></linearGradient></defs><circle cx="50" cy="50" r="49" fill="url(#dmAgPurple)"/><g transform="rotate(-9 50 50)"><rect x="15" y="19" width="70" height="68" rx="14" fill="#4c23b2"/><rect x="15" y="15" width="70" height="66" rx="13" fill="#c3ddff"/><rect x="15" y="14" width="70" height="61" rx="13" fill="#fff"/><path d="M15 37V26Q15 14 28 14H72Q85 14 85 26V37" fill="url(#dmAgPink)"/><path stroke="#aa2b4c" stroke-width="12" stroke-linecap="round" d="M33 14V25M67 14V25"/><path stroke="#ffcf35" stroke-width="9" stroke-linecap="round" d="M33 9V23M67 9V23"/><path stroke="#fff8a6" stroke-width="3" stroke-linecap="round" d="M32 9V17M66 9V17"/><path stroke="#ac99ec" stroke-width="8" stroke-linecap="round" d="M30 49h1m14 0h1m14 0h1M30 63h1m14 0h1"/></g><circle cx="77" cy="74" r="21" fill="#008d92" stroke="white" stroke-width="4"/><circle cx="77" cy="72" r="19" fill="#10d6ae"/><path fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="m67 73 7 7 13-15"/><path fill="#fff69e" d="m10 6 3 9 9 3-9 3-3 9-3-9-7-3 7-3Z"/></svg></span><span class="rt-quick-label">Ajandam</span></summary>'+
   '<div class="rt-medal-tools rt-agenda-actions">'+
   '<button type="button" data-rt="plan" aria-label="Planım">'+icon('calendar')+'<span>Plan</span></button>'+
   '<button type="button" data-rt="missions" aria-label="Haftalık Görevler">'+icon('tasks')+'<span>Görevler</span></button>'+
   '</div></details></header>'+
  (steps.length?'<div class="rt-medal-scroll" tabindex="0" role="region" aria-label="Öğrenme durakları, diğer duraklar için kaydır"><div class="rt-medal-world" style="height:'+map.height+'px"><div class="rt-medal-window">'+medalRows(map,map.from,current)+'</div>'+medalRow(map,active,current)+'<div class="rt-medal-window">'+medalRows(map,current+1,map.to)+'</div></div></div>'+
  '<button type="button" class="rt-medal-return" hidden aria-label="Güncel durağa dön"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button>':'<div class="rt-route-area" role="status" aria-label="Öğrenme yolu hazırlanıyor"><div class="dm-route-skeleton" aria-hidden="true"><span></span><div><i></i><i></i><i></i></div></div></div>')+'</section>';
}
// Keep the active button mounted and recycle only its immediate neighbours.
function horizontalRoute(el,map,scroll,world){
 const rail=document.createElement('div');
 rail.className='dmw-view';
 scroll.before(rail);rail.append(scroll);
 const back=el.querySelector('.rt-medal-return');
 const windows=world.querySelectorAll('.rt-medal-window');
 let spacing=0,frame=0,selected=map.current;
 const valid=()=>el.isConnected&&routeMap===map;
 function draw(){
  frame=0;if(!valid()||!spacing)return;
  const offset=scroll.scrollLeft/spacing;
  selected=Math.max(0,Math.min(map.steps.length-1,Math.round(offset)));
  const from=Math.max(0,selected-6),to=Math.min(map.steps.length,selected+7);
  if(from!==map.from||to!==map.to){
   updateMedalWindow(windows[0],map,from,Math.min(to,map.current));
   updateMedalWindow(windows[1],map,Math.max(from,map.current+1),to);
   map.from=from;map.to=to;
  }
  back.hidden=Math.abs(offset-map.current)<1.1;
  back.style.setProperty('--toward',offset>map.current?'-90deg':'90deg');
  const label=rail.querySelector('.dmw-caption');
  const item=map.steps[selected],info=schoolInfo(item);
  const title=map.learn?(item.topicTitle||item.theme):window.DMSchoolCurriculum?.themeName?.(info.grade,Number(info.unit));
  const text=title||routeTitle(item,map.learn);
  if(label.textContent!==text)label.textContent=text;
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function go(n){scroll.scrollTo({left:n*spacing,behavior:Math.abs(n-selected)>5||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 function size(){
  if(!valid()||!scroll.clientWidth||!scroll.clientHeight)return;
  spacing=scroll.clientWidth*.35;
  world.style.setProperty('--step',spacing+'px');
  world.style.setProperty('--origin',scroll.clientWidth/2+'px');
  world.style.width=(scroll.clientWidth+spacing*(map.steps.length-1))+'px';
  scroll.scrollLeft=selected*spacing;draw();map.celebrate=-1;
 }
 rail.insertAdjacentHTML('beforeend','<span class="dmw-caption"></span>');
 scroll.dataset.bound='1';
 scroll.setAttribute('aria-label','Duraklar · sağa veya sola kaydır');
 scroll.addEventListener('scroll',schedule,{passive:true});
 scroll.addEventListener('keydown',e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();go(selected+(e.key==='ArrowRight'?1:-1))}
 });
 scroll.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
  e.preventDefault();scroll.scrollLeft+=e.deltaY*(e.deltaMode?30:1);
 },{passive:false});
 let drag=null,ignore=false;
 scroll.addEventListener('pointerdown',e=>{ignore=false;if(e.pointerType==='mouse'&&!e.button)drag=[e.clientX,scroll.scrollLeft]});
 scroll.addEventListener('pointermove',e=>{
  if(!drag||!e.buttons)return;
  if(Math.abs(e.clientX-drag[0])>5){ignore=true;scroll.setPointerCapture(e.pointerId);scroll.scrollLeft=drag[1]+drag[0]-e.clientX}
 });
 scroll.addEventListener('pointerup',()=>{drag=null});
 scroll.addEventListener('pointercancel',()=>{drag=null});
 scroll.addEventListener('click',e=>{
  if(ignore&&e.detail){e.preventDefault();e.stopPropagation();return}
  const b=e.target.closest('.rt-medal-stop');if(!b)return;
  const row=b.closest('.dmw-row');
  window.dmDurakBaslat?.tap?.();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   b.querySelector('.papi-pose')?.animate?.([{translate:'0 0'},{translate:'0 -9px'},{translate:'0 0'}],{duration:310,easing:'ease-out'});
  go(+row.dataset.index);
 },true);
 back.onclick=()=>{go(map.current);schedule()};
 mapResize?.disconnect();size();
 if(typeof ResizeObserver==='function'){mapResize=new ResizeObserver(size);mapResize.observe(scroll)}
 else requestAnimationFrame(size);
}

function mountScrollable(root){
 const el=root?.querySelector?.('[data-route-map]');if(!el?.querySelector||!routeMap||Number(el.dataset.routeMap)!==routeMap.key)return;
 const map=routeMap,scroll=el.querySelector('.rt-v3-scroll,.rt-medal-scroll'),world=el.querySelector('.rt-flow-world,.rt-medal-world');if(!scroll||scroll.dataset.bound)return;
 if(world.querySelector('.dmw-row'))return horizontalRoute(el,map,scroll,world);
 const row=map.row||ROW,top=map.top||TOP,renderRows=map.renderRows||mapRows;
 const back=el.querySelector('.rt-medal-return'),currentTile=el.querySelector('[aria-current="step"] .rt-medal-disc'),windows=world.querySelectorAll('.rt-medal-window');
 scroll.dataset.bound='1';let queued=false;
 function firstAt(y){
  const i=map.layout.findIndex(stop=>stop.y>=y);
  return i===-1?map.steps.length:i;
 }
 function draw(){
  queued=false;if(!el.isConnected||map!==routeMap)return;
  const viewTop=scroll.scrollTop,viewBottom=viewTop+scroll.clientHeight;
  const from=map.layout?Math.max(0,firstAt(viewTop)-4):Math.max(0,Math.floor((viewTop-top)/row)-4);
  const to=Math.min(map.steps.length,(map.layout?firstAt(viewBottom):Math.ceil(viewBottom/row))+5);
  if(from!==map.from||to!==map.to){
   map.from=from;map.to=to;
   if(windows.length){
    updateMedalWindow(windows[0],map,from,Math.min(to,map.current));
    updateMedalWindow(windows[1],map,Math.max(from,map.current+1),to);
   }else world.innerHTML=renderRows(map,from,to);
  }
  if(back&&currentTile){
   const bounds=scroll.getBoundingClientRect(),tile=currentTile.getBoundingClientRect();
   back.hidden=tile.bottom>bounds.top&&tile.top<bounds.bottom;
   back.classList.toggle('is-below',tile.top>=bounds.bottom);
  }
 }
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(draw);}
 scroll.addEventListener('scroll',schedule,{passive:true});
 const destination=()=>{
  const target=(map.layout?.[map.current]?.y??top+map.current*row)-scroll.clientHeight*(back ? .34 : .45);
  const firstStop=map.layout?.[0]?.y??top;
  // Leave room for the first stop and its stars when starting near the top.
  return target<firstStop+54?0:target;
 };
 const focus=()=>{if(!el.isConnected||map!==routeMap)return;scroll.scrollTop=destination();draw();map.celebrate=-1;};
 if(back)back.onclick=()=>{
  scroll.scrollTo({top:destination(),behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  currentTile?.closest('button')?.focus({preventScroll:true});
 };
 let positioned=scroll.clientHeight>0;
 if(positioned)focus();
 mapResize?.disconnect();
 if(typeof ResizeObserver==='function'){
  mapResize=new ResizeObserver(()=>{
   if(!scroll.clientHeight)return;
   if(!positioned){positioned=true;focus();}else schedule();
  });
  mapResize.observe(scroll);
 }else if(!positioned)requestAnimationFrame(focus);
}
function icon(name){const paths={play:'M8 4l12 8-12 8z',lock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',chat:'M3 4h18v13H9l-6 4zM7 8h10M7 12h6',bulb:'M9 18h6M9 21h6M8 14a7 7 0 1 1 8 0l-1 4H9z',atom:'M12 10v4M10 12h4M3 7c4-7 22 4 18 10S-1 13 3 7M3 17C-1 11 17 0 21 7S7 24 3 17',leaf:'M4 20C1 7 10 2 21 3c0 11-5 19-17 17zM4 20L17 7',book:'M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3zM12 6v15',map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15',route:'M5 18c-3-4-3-7 0-7s3 3 0 7zm14-8c-3-4-3-7 0-7s3 3 0 7zM5 18h3a4 4 0 0 0 4-4 4 4 0 0 1 4-4h3',switch:'M4 7h16l-4-4M20 17H4l4 4',calendar:'M5 5h14v16H5zM8 3v4M16 3v4M5 10h14M9 14h2M14 14h2M9 17h2',tasks:'M9 5H5v16h14V5h-4M9 3h6v5H9zM8 14l2 2 5-5'};return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';}
function missionsDialog(period='daily'){
 const view=dialog('Görevlerim','<div class="rt-v3-mission-tabs" role="tablist" aria-label="Görev dönemi"><button type="button" role="tab" aria-selected="true" data-mission-tab="daily">Günlük</button><button type="button" role="tab" aria-selected="false" data-mission-tab="weekly">Haftalık</button></div><div data-mission-panel="daily">'+(window.dmRouteMissions?.passport('daily')||tasks())+'</div><div data-mission-panel="weekly" hidden>'+(window.dmRouteMissions?.passport('weekly')||weekly())+'</div>');
 view.el.classList.add('mp-missions');
 if(period==='weekly'){view.el.querySelectorAll('[data-mission-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.missionTab===period)));view.el.querySelectorAll('[data-mission-panel]').forEach(p=>p.hidden=p.dataset.missionPanel!==period);}
 view.el.addEventListener('click',e=>{const tab=e.target.closest('[data-mission-tab]');if(tab){view.el.querySelectorAll('[data-mission-tab]').forEach(b=>b.setAttribute('aria-selected',String(b===tab)));view.el.querySelectorAll('[data-mission-panel]').forEach(p=>p.hidden=p.dataset.missionPanel!==tab.dataset.missionTab);return;}const task=e.target.closest('[data-rt="task"]');if(task){view.close();runTask(task.dataset.event);}});
}
function runTask(ev){if(ev==='review')window.dmWrongWords?.review?.();else if(['game','oyun','yildiz3'].includes(ev))window.aktivitelerTamEkranAc?.();else if(ev==='ders')window.dersCalisTamEkranAc?.();else window.dmLearningRoute.continue();}
let lastRenderedSchoolGrade=0;
document.addEventListener('dm:progression-status',e=>{const grade=Number(e.detail?.startPath?.startGrade);if(!who()||e.detail?.owner&&e.detail.owner!==who()||!hasSchoolGrade(grade)||lastRenderedSchoolGrade===grade||purpose()!=='school'||!document.querySelector('#tab-dunya.active #dmParkurScroll .rt-root'))return;lastRenderedSchoolGrade=grade;window.dunyaAc?.();});
function scene(o={}){
 if(unified()){
  latest=o;sceneOwner=who();
  // Keep the same authenticated account's last confirmed map visible while refreshing.
  const cached=routeMap?.unified&&routeMap.owner===who()&&routeMap.token===routeToken()&&routeMap.steps.length?routeMap:null;
  const markup=medalRouteMarkup(cached?.steps||[],cached?.current||0,true,true);
  if(cached)routeMap.catalog=cached.catalog;
  return '<div class="rt-root rt-english" data-route-design="3">'+markup+'</div>';
 }
 latest=o;sceneOwner=who();const learn=purpose()==='independent',grade=chosenSchoolGrade();if(!learn)lastRenderedSchoolGrade=grade;
 const steps=learn?(o.steps||[]):(o.allSteps?.length?o.allSteps:o.steps||[]);
 const original=(o.steps||[])[Number(o.current)||0];
 let current=steps.findIndex(x=>x.b===original?.b&&x.d===original?.d);
 if(!learn&&grade){
  let requested=schoolProfileFocus()===grade?steps.findIndex(x=>schoolInfo(x).grade===grade):-1;
  if(requested<0)requested=steps.findIndex(x=>schoolInfo(x).grade>=grade&&x.available&&!x.done);
  if(requested<0){for(let i=steps.length-1;i>=0;i--)if(schoolInfo(steps[i]).grade===grade&&steps[i].available){requested=i;break;}}
  if(requested<0)requested=steps.findIndex(x=>schoolInfo(x).grade===grade);
  if(requested>=0)current=requested;
 }
 current=Math.max(0,Math.min(steps.length-1,current));
 const overview=learn?window.dmStoryPath?.currentOverview?.():null;
 const route=learn?overview?.chapters||[]:steps;
 const active=learn?Math.max(0,route.findIndex(c=>c.current)):current;
 return '<div class="rt-root '+(learn?'rt-english':'rt-school')+'" data-route-design="3">'+medalRouteMarkup(route,active,learn)+'</div>';
}

function unifiedPlan(info){
 const bank=window.masterKelimeHavuzu||[],names=new Map();
 for(const w of bank){const key=Number(w.sinif)+':'+Number(w.unite),name=String(w.unit_name||w.unit_title||'').trim();if(name&&!names.has(key))names.set(key,name);}
 const school=(latest?.allSteps||[]).map(s=>{const theme=s.mixed?'Kelime tekrarı':names.get(s.grade+':'+s.unit)||window.DMSchoolCurriculum?.themeName?.(s.grade,s.unit)||'Kelime ve ifadeler';return {...s,title:theme+' · '+s.part,theme,topicTitle:theme,topic:s.grade+':'+s.unit};});
 const catalog=window.DMUnifiedRoute.pool(bank,info.chapters);
 const result=window.DMUnifiedRoute.plan(school,info.chapters,{grade:chosenSchoolGrade(),purpose:purpose(),order:info.routeOrder,frontier:info.routeFrontier});
 // Both sources address one bilingual catalog; native lessons retain their saved question and reward IDs.
 for(const step of result.steps){step.pairKeys=(step.pairs||step.cards||[]).map(w=>{const p=window.DMUnifiedRoute.pair(w);return window.DMUnifiedRoute.pairKey(p.en,p.tr);}).filter(k=>catalog.has(k));delete step.pairs;delete step.cards;delete step.reference;}
 return {...result,catalog};
}
// Startup reads can fail while the saved account and connection are being restored.
const routeToken=()=>{try{return localStorage.getItem('ing_token')||'';}catch{return '';}};
const retryDelays=[350,1000,2200];
async function readRouteOverview(valid,force,requireSchool=false){
 let failure;
 for(let attempt=0;attempt<=retryDelays.length;attempt++){
  if(!valid())return null;
  try{
   if(requireSchool&&!latest?.allSteps?.length){
    if(attempt===0)void Promise.resolve(window.dunyaAc?.()).catch(()=>{});
    throw Error('Okul durakları hazırlanıyor.');
   }
   const info=await window.dmStoryPath.overview({force:force||attempt>0});
   if(!valid())return null;
   if(requireSchool&&!unified())return info;
   if(!info?.chapters?.length)throw Error('Parkur içerikleri henüz hazır değil.');
   if(requireSchool&&(!Array.isArray(info.routeOrder)||!info.routeOrder.length||!Number.isInteger(info.routeFrontier)||info.routeFrontier<1||info.routeFrontier>info.routeOrder.length))throw Error('Ortak parkur ilerlemesi henüz doğrulanamadı.');
   return info;
  }catch(error){failure=error;if(!valid())return null;}
  if(attempt<retryDelays.length)await new Promise(resolve=>setTimeout(resolve,retryDelays[attempt]));
 }
 throw failure;
}
function routeCurrent(root,owner,token,turn){
 const tab=document.getElementById('tab-dunya');
 return root.isConnected&&owner===who()&&token===routeToken()&&turn===epoch&&(!tab||tab.classList.contains('active'));
}
function routeLoadError(root,error){
 if(root.querySelector('.rt-medal-stop'))return; // A failed refresh must not erase a valid existing map.
 console.warn('Öğrenme yolu yüklenemedi:',error?.message||error);
 const area=root.querySelector('.rt-route-area');
 if(area)area.innerHTML='<p>Öğrenme yolun yüklenemedi.</p><button type="button" data-rt="retry">Tekrar dene</button>';
}
async function paintUnified(root,force=false){
 const owner=who(),token=routeToken(),turn=++epoch,valid=()=>routeCurrent(root,owner,token,turn);
 try{
  const info=await readRouteOverview(valid,force||!window.DMUnifiedRoute.confirmed(),true);
  if(!valid())return;
  if(!unified()){void window.dunyaAc?.();return;}
  if(!info)return;
  const plan=unifiedPlan(info);
  if(routeMap?.owner===owner&&routeMap.unified&&root.querySelector('[data-route-map="'+routeMap.key+'"]')&&JSON.stringify(routeMap.steps)===JSON.stringify(plan.steps)&&routeMap.current===plan.current)return;
  const markup=medalRouteMarkup(plan.steps,plan.current,true,true);
  root.querySelectorAll('.rt-route-area,.rt-medal-route').forEach(el=>el.remove());
  root.insertAdjacentHTML('beforeend',markup);
  routeMap.catalog=plan.catalog;
  paintToolBadges();fit();mountScrollable(root);
 }catch(e){if(valid())routeLoadError(root,e);}
}
function openUnifiedStep(s){if(!s?.available)return;if(s.source==='school')window.dmSchoolStopOpen?.(s.b,s.d);else window.dmStoryPath.open(s.id).catch(e=>tell(e.message));}
function openUnifiedExplorer(){
 const map=routeMap;if(!unified()||!map?.unified||map.owner!==who()||!map.steps.length)return false;
 const current=map.steps[map.current],groups=window.DMUnifiedRoute.regions(map.steps).filter(g=>g.rows.length),currentRegion=groups.find(g=>g.rows.includes(current))?.index??0,poses=['active','won','surprise','prize'];
 const {el,close}=dialog('Öğrenme Yolum','<div class="urx"><div class="urx-summary"><span>Yolculuğun</span><strong>'+map.steps.filter(s=>s.done).length+' / '+map.steps.length+' durak</strong><progress max="'+map.steps.length+'" value="'+map.steps.filter(s=>s.done).length+'"></progress><button type="button" data-focus>Güncel bölgeme git <span>→</span></button></div><div class="urx-stages"></div></div>');
 el.classList.add('urx-dialog');
 let level=null,page=0;const limit=20;
 const byLevel=code=>groups.find(g=>g.index===code)?.rows||[];
 function jump(){level=currentRegion;page=Math.max(0,Math.floor(byLevel(level).indexOf(current)/limit));render();el.querySelector('[aria-current="step"]')?.scrollIntoView({block:'center'});}
 function render(){
  const stages=el.querySelector('.urx-stages');
  stages.innerHTML=groups.map(({index:code,name:title,rows})=>{
   const done=rows.filter(s=>s.done).length,active=code===level,here=code===currentRegion,open=rows.some(s=>s.available),sprite=here?'active':done===rows.length?'won':open?poses[code%4]:'sleeping';
   const expanded=active?'<div class="urx-stage-body"><div class="urx-range"><button type="button" data-prev aria-label="Önceki duraklar" '+(page===0?'disabled':'')+'>‹</button><span>Duraklar '+(rows[page*limit]?.routeNumber||0)+'–'+(rows[Math.min(rows.length,(page+1)*limit)-1]?.routeNumber||0)+'</span><button type="button" data-next aria-label="Sonraki duraklar" '+((page+1)*limit>=rows.length?'disabled':'')+'>›</button></div><div class="urx-stops">'+rows.slice(page*limit,(page+1)*limit).map(s=>{
    const activeStop=s===current,style=s.done?'done':activeStop?'current':s.available?'practice':'locked',status=s.done?'Tamamlandı':activeStop?'Devam et':s.available?'Çalış':'Kilitli';
    const image=s.done?'won':!s.available?'sleeping':s.rewardNumber%5===0?'surprise':'active';
    const title=routeTitle(s,true).replace(/\s*·\s*/g,' · ');
    return '<button type="button" class="urx-stop '+style+'" data-step="'+map.steps.indexOf(s)+'" '+(s.available?'':'disabled')+(activeStop?' aria-current="step"':'')+'><span class="urx-stop-art"><img src="worlds/'+image+'.webp" alt="" loading="lazy"><b>'+s.routeNumber+'</b></span><span class="urx-stop-copy"><strong>'+esc(title)+'</strong><small>'+status+'</small></span><span class="urx-indicator" aria-hidden="true">'+(s.done?'✓':s.available?'›':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>')+'</span></button>';
   }).join('')+'</div></div>':'';
   return '<section class="urx-stage '+['a1','a2','b1','b2','rose'][code%5]+(active?' expanded':'')+(here?' urx-here':'')+(!open?' urx-not-started':'')+'"><button type="button" class="urx-stage-head" data-level="'+code+'" aria-expanded="'+active+'"><span class="urx-stage-copy"><span class="urx-level">Bölge '+(code+1)+' · '+rows[0].routeNumber+'–'+rows.at(-1).routeNumber+'</span><strong>'+esc(title)+'</strong><span class="urx-level-progress"><progress max="'+Math.max(1,rows.length)+'" value="'+done+'"></progress><small>'+done+' / '+rows.length+' durak</small></span><span class="urx-stage-state">'+(here?'Şu an buradasın':done===rows.length&&done?'Tamamlandı':open?'Çalışmaya açık':'Henüz başlamadın')+'</span></span><img class="urx-papi" src="worlds/'+sprite+'.webp" alt=""><span class="urx-chevron">'+(active?'⌃':'⌄')+'</span></button>'+expanded+'</section>';
  }).join('');
  stages.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{const code=Number(b.dataset.level);if(level===code){level=null;page=0;}else{level=code;page=code===currentRegion?Math.max(0,Math.floor(byLevel(code).indexOf(current)/limit)):0;}render();});
  stages.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{if(who()!==map.owner)return close();const step=map.steps[Number(b.dataset.step)];close();openUnifiedStep(step);});
  const prev=stages.querySelector('[data-prev]'),next=stages.querySelector('[data-next]');
  if(prev)prev.onclick=()=>{page--;render();};if(next)next.onclick=()=>{page++;render();};
 }
 el.querySelector('[data-focus]').onclick=jump;
 render();return true;
}
async function paintLearning(root,force=false){
 const owner=who(),token=routeToken(),turn=++epoch,valid=()=>routeCurrent(root,owner,token,turn)&&purpose()==='independent';
 try{
  const info=await readRouteOverview(valid,force);
  if(!valid()||!info)return;
  const current=Math.max(0,info.chapters.findIndex(c=>c.current));
  const signature=JSON.stringify(info.chapters);
  if(routeMap?.owner===owner&&routeMap.learn&&root.querySelector('[data-route-map="'+routeMap.key+'"]')&&JSON.stringify(routeMap.steps)===signature)return;
  root.querySelectorAll('.rt-route-area,.rt-medal-route').forEach(el=>el.remove());
  root.insertAdjacentHTML('beforeend',medalRouteMarkup(info.chapters,current,true));
  paintToolBadges();
  fit();mountScrollable(root);
 }catch(e){if(valid())routeLoadError(root,e);}
}
let cardStamp='';const routeToolsVisible=()=>!document.documentElement.classList.contains('dm-game-playing')&&!!document.querySelector('#tab-dunya.active .rt-root,.mp-missions');
if(typeof window.setInterval==='function')window.setInterval(()=>{if(document.hidden||!routeToolsVisible())return;const stamp=JSON.stringify([Y()?.haftaHedef,Y()?.lig?.xp,tasks()]);if(stamp!==cardStamp){cardStamp=stamp;refreshCards();}},5000);
function refreshCards(){if(!routeToolsVisible())return;paintChests();document.querySelectorAll('.mp-missions [data-mission-panel]').forEach(p=>{const html=window.dmRouteMissions?.passport(p.dataset.missionPanel)||'';if(p.dataset.dmLastMarkup!==html){p.dataset.dmLastMarkup=html;p.innerHTML=html;}});document.querySelectorAll('.rt-week').forEach(el=>{const html=weekly();if(el.outerHTML!==html)el.outerHTML=html;});document.querySelectorAll('.rt-tasks').forEach(el=>{const html=tasks();if(el.outerHTML!==html)el.outerHTML=html;});}
let routeSaveInProgress=false;
function chosenSchoolGrade(){const sp=window.dmProgression?.status?.()?.startPath;const authoritative=Number(sp?.startGrade);if(hasSchoolGrade(authoritative))return authoritative;const profileFocus=schoolProfileFocus();if(hasSchoolGrade(profileFocus))return profileFocus;const cache=typeof globalDataCache!=='undefined'&&Array.isArray(globalDataCache)?globalDataCache:[],student=cache.find(x=>String(x.ogrenci||'').trim().toLocaleLowerCase('tr')===who().trim().toLocaleLowerCase('tr')),accountGrade=Number(student?.Sinif);if(hasSchoolGrade(accountGrade))return accountGrade;const remembered=Number(Y()?.dmSchoolStartGrade);return hasSchoolGrade(remembered)?remembered:0;}

function selectSchoolGrade(){
 return new Promise(resolve=>{
  const {el,close}=dialog('Okul Yolum · Sınıfını seç','<p>Hangi sınıftan başlamak istersin? Seçimin diğer parkurdaki ilerlemeni ve ödüllerini silmez.</p><div class="rt-choices rt-grade-choices">'+Array.from({length:8},(_,i)=>'<button type="button" data-school-grade="'+(i+1)+'">'+(i+1)+'. Sınıf</button>').join('')+'</div><p class="rt-status">Sınıfını daha sonra Parkur Değiştir bölümünden değiştirebilirsin.</p>');
  let finished=false;
  const finish=n=>{if(finished)return;finished=true;close();resolve(n);};
  el.querySelectorAll('[data-school-grade]').forEach(b=>b.onclick=()=>finish(Number(b.dataset.schoolGrade)));
  el.querySelector('.rt-close').addEventListener('click',()=>finish(null));
  el.addEventListener('click',e=>{if(e.target===el)finish(null);});
  el.addEventListener('keydown',e=>{if(e.key==='Escape')finish(null);});
 });
}
async function setPurpose(p,{save=true,reopen=true,schoolGrade=null,chooseGrade=false}={}){
 if(!['school','independent'].includes(p)||routeSaveInProgress)return false;
 const owner=who();
 if(!Y()||!owner){tell('Hesap bilgilerin hazırlanıyor, kısa süre sonra tekrar dene.');return false;}
 if(p==='independent'&&window.dmProgression&&!window.dmProgression.status?.()){
  // Başlangıç bilgisi henüz gelmediyse (açılışın ilk saniyeleri) karar vermeden önce bekle.
  await new Promise(done=>{const t=setTimeout(done,4000);document.addEventListener('dm:progression-status',()=>{clearTimeout(t);done();},{once:true});window.dmProgression?.refresh?.(true);});
  if(owner!==who())return false;
 }
 if(p==='independent'&&learningNeedsTest()){askLearningTest();return false;}
 routeSaveInProgress=true;
 let state=null,previous=null,changed=false;
 try{
  // Readiness includes the initial server version, not merely the local yo
  // object. Do not change any route selection before this resolves.
  if(save&&typeof window.dmMemberSaveReady==='function')await window.dmMemberSaveReady(owner);
  else if(save&&typeof window.dmPrepareMemberState==='function')await window.dmPrepareMemberState();
  if(owner!==who())return false;
  state=Y();
  if(!state)return false;
  previous=state.dmLearningPurpose;
  preview=null;
  if(previous===p){if(reopen)await window.dunyaAc?.();return true;}
  state.dmLearningPurpose=p;changed=true;
  window.yoKaydet?.();
  if(save){
   if(typeof window.yoHemenKaydet!=='function')throw Error('Kaydetme bağlantısı henüz hazır değil.');
   let saved=false,lastError=null;
   for(let attempt=0;attempt<3;attempt++){
    if(owner!==who()||Y()!==state)return false;
    if(attempt)await new Promise(resolve=>setTimeout(resolve,300*attempt));
    try{
     await window.yoHemenKaydet(true);
     saved=true;break;
    }catch(e){lastError=e;}
   }
   if(!saved)throw lastError||Error('Kaydetme işlemi tamamlanamadı.');
   if(owner!==who()||Y()!==state)return false;
  }
  if(reopen)await window.dunyaAc?.();
  return true;
 }catch(e){
  if(changed&&owner===who()&&Y()===state){
   state.dmLearningPurpose=previous;
   window.yoKaydet?.();
  }
  tell(e?.message||'Parkur seçimin kaydedilemedi. Bağlantını kontrol edip tekrar deneyebilirsin.');
  return false;
 }finally{routeSaveInProgress=false;}
}
const rtBackSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
function dialog(title,html){const parent=window.dmViewHistory?.capture();document.getElementById('rtDialog')?.remove();const prior=document.activeElement,el=document.createElement('div');el.id='rtDialog';el.className='rt-overlay dm-parkur-subpage';el.innerHTML='<section class="rt-dialog" role="dialog" aria-modal="true" aria-labelledby="rtDialogTitle"><header class="dm-subpage-bar"><button type="button" class="rt-close dm-subpage-back" aria-label="Parkura dön">'+rtBackSvg+'</button><h2 id="rtDialogTitle">'+esc(title)+'</h2></header><div class="dm-subpage-body">'+html+'</div></section>';const close=()=>{el.remove();window.dmViewHistory?.leave(el);prior?.focus?.({preventScroll:true});};el.onclick=e=>{if(e.target===el||e.target.closest('.rt-close'))close();};el.onkeydown=e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const f=[...el.querySelectorAll('button,a,input')].filter(b=>!b.disabled&&b.getClientRects().length),i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length]?.focus();}};document.body.append(el);window.dmViewHistory?.track(el,{parent,close});el.querySelector('button').focus();return {el,close};}
function startHere(b){
 const id=Number(b.dataset.chapter);
 const {el,close}=dialog('Buradan devam et','<button type="button" class="rt-jump-continue" data-jump-yes>Buradan devam et</button>');
 el.classList.add('rt-jump-overlay');
 const card=el.querySelector('.rt-dialog');
 card.classList.add('rt-jump-card');card.removeAttribute('aria-labelledby');card.setAttribute('aria-label','Buradan devam et');
 card.querySelectorAll('.rt-close,h2').forEach(node=>node.remove());
 el.onclick=e=>{e.stopPropagation();if(!e.target.closest('[data-jump-yes]'))close();};
 const button=el.querySelector('[data-jump-yes]');
 button.onclick=async()=>{close();const api=window.dmThematicLearning||window.dmStoryPath;if(typeof api?.startHere!=='function'){tell('Bu özellik şu an açılamadı. Sayfayı yenile.');return;}try{await api.startHere(id);refreshLearning();}catch(error){tell(error?.message||'Başlangıç durağı kaydedilemedi. Yeniden dene.');}};
 button.focus({preventScroll:true});
}

function goal(){const {el,close}=dialog('Haftalık hedefini seç','<img class="dm-goal-papi" src="holiday-splashes/papi-panel.svg" alt="Papi"><p>Kendine uygun bir hedef seç. Her küçük adım sayılır!</p><div class="rt-choices">'+[1000,1500,2500].map((n,i)=>'<button type="button" data-goal="'+n+'"><span>'+['🌱','🚀','🏆'][i]+'</span><strong>'+n+' XP</strong><small>'+['Rahat başlangıç','Dengeli ilerleme','Büyük hedef'][i]+'</small></button>').join('')+'</div><p class="rt-status" role="status"></p>');el.querySelectorAll('[data-goal]').forEach(b=>b.onclick=async()=>{const owner=who();el.querySelectorAll('[data-goal]').forEach(x=>x.disabled=true);try{if(!Y()||!owner)throw Error('Hesap bilgilerin hazırlanıyor.');const r=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'haftalikHedefSec',ogrenci:owner,xp:Number(b.dataset.goal),t:localStorage.getItem('ing_token')||''})}),d=await r.json();if(!r.ok||!d.ok||!d.haftaHedef)throw Error(d.mesaj||'Hedef kaydedilemedi.');if(owner!==who()){close();return;}Y().haftaHedef=d.haftaHedef;window.yoKaydet?.();refreshCards();close();}catch(e){el.querySelector('.rt-status').textContent=e.message;el.querySelectorAll('[data-goal]').forEach(x=>x.disabled=false);}});}
function allSchool(){if(window.dmSchoolJourney?.open){window.dmSchoolJourney.open(latest?.allSteps||latest?.steps||[]);return;}const {el,close}=dialog('Okul Yolum','<div class="rt-all">'+(latest?.allSteps||latest?.steps||[]).map(s=>'<button type="button" data-b="'+s.b+'" data-d="'+s.d+'" '+(!s.available?'disabled':'')+'>'+esc(s.label)+' '+(s.done?'✓':s.available?'▶':'🔒')+'</button>').join('')+'</div><small>1–8. sınıf · tüm üniteler ve bölümler</small>');el.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const original=document.querySelector('.rt-root .dm-adventure-node[data-b="'+b.dataset.b+'"][data-d="'+b.dataset.d+'"]');if(original){close();original.click();}else{const host=$('dmParkurScroll');const trigger=document.createElement('button');trigger.className='dm-adventure-node';trigger.dataset.b=b.dataset.b;trigger.dataset.d=b.dataset.d;host.append(trigger);window.dmSchoolStopOpen?.(+b.dataset.b,+b.dataset.d);trigger.remove();close();}});}
let clearParkurNotice=()=>{};
function lockedStop(b){
 clearParkurNotice();
 const tab=b.closest('#tab-dunya.active'),rail=b.closest('.dmw-view');
 if(!tab||!rail||document.hidden)return;
 try{navigator.vibrate?.([40,40,40]);}catch{}
 b.classList.remove('is-shaking');void b.offsetWidth;b.classList.add('is-shaking');setTimeout(()=>b.classList.remove('is-shaking'),500);
 const msg=document.createElement('div');
 msg.className='dmw-lock-notice';msg.setAttribute('role','status');
 msg.innerHTML='<img src="worlds/pencil.webp" alt=""><span><strong>Bu durak henüz kilitli.</strong><span></span></span>';
 msg.lastElementChild.lastElementChild.textContent=b.dataset.next?'Önce '+b.dataset.next+'. durağı tamamla.':'Önceki durakları tamamla.';
 rail.appendChild(msg);
 const observer=new MutationObserver(()=>{if(!tab.classList.contains('active')||tab.hidden||tab.getAttribute('aria-hidden')==='true'||!msg.isConnected)close()});
 observer.observe(tab,{attributes:true,attributeFilter:['class','hidden','aria-hidden'],childList:true,subtree:true});
 const timer=setTimeout(close,2800);
 function close(){
  observer.disconnect();clearTimeout(timer);msg.remove();
  document.removeEventListener('click',close,true);
  document.removeEventListener('visibilitychange',close);
  if(clearParkurNotice===close)clearParkurNotice=()=>{};
 }
 clearParkurNotice=close;
 document.addEventListener('click',close,true);
 document.addEventListener('visibilitychange',close);
}
function mount(host){const root=host?.querySelector('.rt-root');if(!root)return;if(!host.dataset.rtBound){host.dataset.rtBound='1';host.addEventListener('click',e=>{const b=e.target.closest('[data-rt]');if(!b||b.disabled)return;if(b.dataset.locked){e.preventDefault();e.stopPropagation();lockedStop(b);return;}const agenda=b.closest?.('.rt-agenda');if(agenda){agenda.open=false;agenda.querySelector('summary').focus({preventScroll:true});}const action=b.dataset.rt;if(action==='school-stop'){if(!b.onclick)window.dmSchoolStopOpen?.(Number(b.dataset.b),Number(b.dataset.d));return;}if(action==='start-here'){e.preventDefault();e.stopPropagation();startHere(b);return;}if(action==='plan'){window.dmLearningCompanion?.openPlan?.();return;}if(action==='missions'){missionsDialog(agenda?'weekly':'daily');return;}if(action==='chests'){window.dmProgression?.chests?.();return;}if(action==='all'){e.preventDefault();e.stopPropagation();if(unified()){if(!openUnifiedExplorer())tell('Parkurun hazırlanıyor…');return;}if(purpose()==='independent'){if(typeof window.dmStoryPath?.openAll==='function')window.dmStoryPath.openAll();else tell('Bölüm listesi yüklenemedi.');}else allSchool();return;}if(action==='other-route'){e.preventDefault();e.stopPropagation();b.disabled=true;Promise.resolve(setPurpose(purpose()==='independent'?'school':'independent')).finally(()=>{if(b.isConnected)b.disabled=false;});return;}if(action==='switch-route'){e.preventDefault();e.stopPropagation();window.dmMemberExperience?.chooseRoute(true);}else if(action==='goal')goal();else if(action==='claim-goal')claimWeekly();else if(action==='retry'){const currentRoot=host.querySelector('.rt-root');if(!currentRoot)return;if(unified()&&!latest?.allSteps?.length)void window.dunyaAc?.();else if(unified())void paintUnified(currentRoot,true);else void paintLearning(currentRoot,true);}else if(action==='continue'||action==='chapter')window.dmStoryPath.open(Number(b.dataset.chapter)).catch(e=>tell(e.message));else if(action==='all')purpose()==='independent'?window.dmStoryPath.openAll():allSchool();else if(action==='task'){const ev=b.dataset.event;runTask(ev);}});}refreshChests();fit();mountScrollable(root);if(unified())return paintUnified(root);if(purpose()==='independent')return paintLearning(root);}
function fit(){const host=$('dmParkurScroll');if(!host?.querySelector('.rt-root'))return;const nav=$('bottomNavMobile'),vp=window.visualViewport;host.style.setProperty('--rt-space',Math.max(280,(nav?.getBoundingClientRect().top||(vp?.height||innerHeight))-host.getBoundingClientRect().top-10)+'px');}
/* Remove superseded header tabs even if legacy scripts regenerate them after login. */
function removeLegacyTopTabs(){const screen=document.getElementById('tab-dunya');if(!screen)return;screen.querySelectorAll('.dm-parkur-tabs,#pkSekmeler').forEach(el=>el.remove());}
const oldTabScreen=document.getElementById('tab-dunya');if(oldTabScreen){removeLegacyTopTabs();new MutationObserver(removeLegacyTopTabs).observe(oldTabScreen,{childList:true,subtree:true});}
window.dmOpenMissions=missionsDialog;window.dmRefreshRouteCards=refreshCards;window.dmParkurBaslik=heading;window.dmParkurSahne=scene;window.dmParkurMapMount=mount;
window.dmLearningRoute={purpose, set:setPurpose,preview:async p=>{preview=p;await window.dunyaAc?.();},openUnifiedExplorer,continue:()=>unified()&&routeMap?.unified?openUnifiedStep(routeMap.steps[routeMap.current]):purpose()==='independent'?window.dmStoryPath.continueRoute():document.querySelector('#tab-dunya .rt-medal-school .rt-medal-start,.bi-continue,.rt-start')?.click(),settings:()=>{if(unified()){if(!openUnifiedExplorer())void window.dunyaAc?.();return;}const {el,close}=dialog('Öğrenme Yolum','<p>Yolunu değiştirsen de iki parkurdaki ilerlemen korunur.</p><div class="rt-choices"><button data-purpose="school">'+art('book')+'Okul Yolum<small>1. sınıftan 8. sınıfa</small></button><button data-purpose="independent">'+art('path')+'İngilizce Yolum<small>Tematik günlük İngilizce</small></button></div>');el.querySelectorAll('[data-purpose]').forEach(b=>{b.setAttribute('aria-pressed',String(purpose()===b.dataset.purpose));b.onclick=async()=>{close();await setPurpose(b.dataset.purpose,{chooseGrade:b.dataset.purpose==='school'});};});}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-rt-wallet]');if(b)(b.dataset.rtWallet==='gold'?window.magazaAc:window.dijiEnerjiPaneliAc)?.();});
function refreshLearning(){if(unified()){document.querySelectorAll('.rt-root').forEach(root=>paintUnified(root,true));return;}if(purpose()!=='independent')return;document.querySelectorAll('.rt-root').forEach(root=>paintLearning(root,true));}
document.addEventListener('dm:learning-progress',e=>{if(e.detail?.owner===who()){refreshLearning();refreshChests(true);}});document.addEventListener('dm:story-close',refreshLearning);
let routeFrame=0;
function reconcileVisibleRoute(){
 if(routeFrame||document.documentElement.classList.contains('dm-game-playing')||!$('tab-dunya')?.classList.contains('active'))return;
 routeFrame=requestAnimationFrame(()=>{
  routeFrame=0;const host=$('dmParkurScroll'),screen=$('tab-dunya'),root=host?.querySelector('.rt-root');
  if(!root||!screen?.classList.contains('active')||!screen.getClientRects().length||sceneOwner!==who()||!latest)return;
  const learn=unified()||purpose()==='independent';
  if(root.classList.contains('rt-english')!==learn||!!routeMap?.unified!==unified()){void window.dunyaAc?.();return;}
  if(!routeMap){
   root.outerHTML=scene(latest);mount(host);
  }else{fit();mountScrollable(root);}
 });
}
document.addEventListener('dm:state',()=>{preview=null;refreshCards();reconcileVisibleRoute();});
document.addEventListener('dm:login',()=>{weeklyClaimOwner='';weeklyError='';preview=null;lastRenderedSchoolGrade=0;if(sceneOwner!==who()){latest=null;routeMap=null;mapResize?.disconnect();epoch++;}reconcileVisibleRoute();});window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
// School route uses its own theme and expanded grade/unit navigator.
if(typeof document!=='undefined'&&document.createElement&&document.head&&!document.querySelector('script[data-dm-school-journey]')){const loader=document.createElement('script');loader.src='school-journey.js?v=20261210-panel-back';loader.defer=true;loader.dataset.dmSchoolJourney='1';document.head.append(loader);}
})();
