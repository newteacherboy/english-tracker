(() => {
 'use strict';
 const kinds=['level','avatar','achievement','champion','reward','feature','admin','promo','reminder'];
 const labels=['Seviye atlama','Yeni avatar','Başarı ve sertifika','Lig ve takım','Günlük ve haftalık ödül','Özellik tanıtımı','Yönetici duyurusu','Abonelik önerisi','Hatırlatma'];
 const defaults={limit:2,quiet:90,first:4,every:5,rules:kinds.map((id,i)=>({id,enabled:true,minutes:[0,0,0,0,0,0,10,4320,30][i]}))};
 const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/splash-settings';
 const name=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
 const visible=e=>!!e?.getClientRects().length&&!e.hidden&&getComputedStyle(e).visibility!=='hidden';
 const award=k=>kinds.indexOf(k)<5;
 const queue=new Map();
 let policy=defaults,owner='',state={},active=null,used=0,settle=0,ready=false;
 function save(){try{localStorage.setItem('dmScreens1:'+owner,JSON.stringify(state))}catch{}}
 function sync(){
  if(owner===name()&&state.last)return;
  if(active?.id==='duyuruOverlay')active.style.display='none';else active?.remove();
  owner=name();queue.clear();active=null;used=0;settle=Date.now()+2000;
  state={last:{},visited:[],stops:0};
  try{Object.assign(state,JSON.parse(localStorage.getItem('dmScreens1:'+owner)))}catch{}
 }
 async function refresh(){
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),4500);
  try{
   const data=await (await fetch(endpoint+'?screens=1',{signal:c.signal})).json();
   if(data.ok&&data.screens?.rules?.length===kinds.length)policy=data.screens;
  }catch{}finally{ready=true;clearTimeout(timer)}
 }
 function begin(){
  sync();used=0;settle=Date.now()+2400;
  for(const [key,item] of queue)if(item.kind==='feature'||(award(item.kind)&&!item.inGame&&item.kind!=='level'&&item.kind!=='avatar')){
   queue.delete(key);if(!item.valid||item.valid())item.archive?.();
  }
 }
 function offer(kind,key,show,archive,valid){
  sync();if(!owner)return;
  if(!queue.size)settle=Math.max(settle,Date.now()+400);
  const inGame=award(kind)&&(document.documentElement.matches('.dm-game-playing')||!!document.getElementById('dmStoryLesson')||document.body.matches('.dm-play-session,.dm-game-viewport'));
  queue.set(key,{kind,key,show,archive,valid,inGame});
 }
 function blocked(){
  return document.hidden||window.dmTeacherPortalMode||window.dmGuestMode||
   document.documentElement.matches('.dm-game-playing,.dm-teacher-portal')||
   document.body.matches('.dm-game-viewport,.fg-game-locked,.dm-play-session,.dm-solo-fullstage')||
   document.getElementById('dmDailyChest14')?.shadowRoot?.querySelector('dialog[open]')||
   window.dmPapiNotices?.inActivity?.()||window.dmPapiTour?.active?.()||
   window.dmRoutePracticeFlight?.active?.()||window.dmPapiJourney?.active?.()||window.dmNoticeSurface?.busy?.()||
   !visible(document.getElementById('panel-alani'))||
   [...document.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],#dmStoryLesson,#genelSonucOverlay.acik,#dmLevelUp,#dmLegendFrame,#dmBootSplash,#oturumYuklemeOverlay,.dm-profile-section.active,.game-modal-overlay,.bz-oyun,input:focus,textarea:focus')].some(e=>!e.closest('.dm-notice-waiting')&&visible(e));
 }
 function release(){
  if(!active||active.isConnected&&active.style.display!=='none'&&(!active.matches('dialog')||active.open))return;
  active=null;settle=Date.now()+900;state.quiet=Date.now()+policy.quiet*1000;save();
 }
 function pump(){
  sync();release();
  if(!owner||!ready||active||!queue.size||Date.now()<settle||blocked())return;
  if(window.dmLevelBusy?.()&&!queue.has('level')&&!queue.has('avatar'))return;
  const now=Date.now();
  for(const rule of policy.rules){
   const k=rule.id;
   for(const item of queue.values()){
    if(item.kind!==k)continue;
    if(item.valid&&!item.valid()){queue.delete(item.key);continue}
    const cooling=!!state.last[k]&&now-state.last[k]<rule.minutes*60000;
    if(!rule.enabled||award(k)&&(cooling||used>=policy.limit)){
     queue.delete(item.key);item.archive?.();continue;
    }
    if(cooling||!award(k)&&now<state.quiet)continue;
    queue.delete(item.key);
    let el;
    try{el=item.show()}catch(error){console.error('Otomatik ekran açılamadı',k,error);continue}
    if(!el?.isConnected)continue;
    active=el;if(award(k))used++;
    state.last[k]=now;save();return;
   }
  }
 }
 function visit(id){
  sync();if(!owner||state.visited.includes(id))return;
  state.visited.push(id);save();
 }
 const features=[
  ['magaza','Mağaza','Biriktirdiğin altınlarla yeni Papi avatarlarını keşfet.'],
  ['derscalis','Ders Çalış','İngilizce konularını örnek cümlelerle tekrar et.'],
  ['aktiviteler','Oyunlar','Öğrendiğin kelimeleri oyunlarda dene.'],
  ['meduakis','Takımım','Takım arkadaşlarınla birlikte puan topla.']
 ];
 document.addEventListener('click',e=>{
  const tab=e.target.closest?.('[data-ekran]')?.dataset.ekran;
  if(tab)visit(tab.replace(/^tab-/,''));
 },true);
 function route(n){
  sync();if(!owner||n<=state.stops)return;
  state.stops=n;save();
  if(!state.completedAt||Date.now()-state.completedAt>60000)return;
  suggest();
 }
 function suggest(){
  offer('feature','explore',()=>{
   if(state.stops<policy.first||state.stops-(state.suggested||-policy.every)<policy.every)return;
   const entry=features.find(([id])=>!state.visited.includes(id)&&document.querySelector('#bottomNavMobile [data-ekran="tab-'+id+'"]'));
   if(!entry)return;
   const [id,title,copy]=entry,el=document.createElement('dialog');
   el.style.cssText='box-sizing:border-box;width:min(90vw,340px);border:none;border-radius:26px;padding:24px;text-align:center;color:#263451;font:600 16px system-ui;box-shadow:0 16px 64px #15234344';
   el.innerHTML='<img width="86" src="papi-variants-v1/student.svg" alt=""><h2>'+title+'</h2><p>'+copy+'</p><button style="background:#e63b58;color:white;border:none;border-radius:16px;padding:14px 24px;font:inherit">Keşfet</button> <button style="background:none;border:0;padding:14px;color:inherit">Şimdi değil</button>';
   el.onclose=()=>el.remove();
   el.lastChild.onclick=()=>el.close();
   el.querySelector('button').onclick=()=>{el.close();document.querySelector('#bottomNavMobile [data-ekran="tab-'+id+'"]')?.click()};
   document.body.append(el);el.showModal();state.suggested=state.stops;visit(id);return el;
  });
 }
 function completed(){sync();state.completedAt=Date.now();save();suggest()}
 document.addEventListener('dm:lesson-completed',()=>{begin();completed()});
 document.addEventListener('dm:duel-finished',begin);
 document.addEventListener('dm:logout',()=>{
  owner='';state={};queue.clear();
  if(active?.id==='duyuruOverlay')active.style.display='none';else active?.remove();
  active=null;document.getElementById('dmScreensEditor')?.remove();
 });
 function interval(kind){
  const rule=policy.rules.find(r=>r.id===kind);
  return rule?.enabled?rule.minutes*60000:Infinity;
 }
 window.dmScreens={offer,begin,completed,route,visit,admin,interval};
 setInterval(pump,400);
 setInterval(()=>{if(!document.hidden)refresh()},600000);refresh();
 async function admin(token){
  if(!token||document.getElementById('dmScreensEditor'))return;
  const el=document.createElement('dialog');el.id='dmScreensEditor';
  el.style.cssText='border:0;border-radius:22px;box-sizing:border-box;width:min(96vw,660px);max-height:84dvh;overflow:auto;background:white;color:#233653;padding:20px;font:15px system-ui';
  el.innerHTML='<style>#dmScreensEditor button{padding:9px;border:0;border-radius:10px;background:#f1f4fa;color:#24314e;font-weight:bold;cursor:pointer}#dmScreensEditor input[type=number]{padding:7px;border:1px solid #bbcadc;border-radius:8px;width:72px}#dmScreensEditor label,#dmScreensEditor section{display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid #edf1f7}#dmScreensEditor span{flex:1;min-width:0;overflow-wrap:anywhere}#dmScreensEditor input{box-sizing:border-box}</style><button style="float:right">Kapat</button><h2>Ekran gösterimleri</h2><p>Oyun ve sonuç ekranları her zaman önce gelir. Bu ayarlar otomatik gösterimleri etkiler. Kazanımlar korunur.</p><form hidden></form><p role="status">Yükleniyor…</p>';
  el.querySelector('button').onclick=()=>el.close();el.onclose=()=>el.remove();
  document.body.append(el);el.showModal();
  const form=el.querySelector('form'),msg=el.lastChild;
  const data=await fetch(endpoint+'?screens=1').then(r=>r.json()).catch(()=>null);
  if(!data?.ok||!('screens' in data)){msg.textContent='Gösterim ayarları sunucuya bağlanamadı.';return}
  const draft=JSON.parse(JSON.stringify(data.screens||defaults));
  function draw(){
   form.innerHTML='';
   for(const [key,label,min,max] of [['limit','İşlem başına kutlama',0,2],['quiet','Kapanıştan sonra sessiz süre (sn)',5,3600],['first','İlk tanıtımın yapılacağı durak',4,9999],['every','Tanıtımlar arası durak sayısı',1,9999]]){
    form.insertAdjacentHTML('beforeend','<label><span>'+label+'</span><input type="number" required min="'+min+'" max="'+max+'" value="'+draft[key]+'"></label>');
    form.lastChild.lastChild.oninput=e=>draft[key]=e.target.valueAsNumber;
   }
   form.insertAdjacentHTML('beforeend','<h3>Öncelik ve en kısa aralık (dk)</h3><p>0 ek bekleme koymaz. Tek seferlik ödüller ve üyelik koşulları korunur.</p>');
   draft.rules.forEach((r,i)=>{
    const row=document.createElement('section'),name=labels[kinds.indexOf(r.id)];
    row.innerHTML='<input type="checkbox" aria-label="'+name+'"><span>'+(i+2)+'. '+name+'</span><input aria-label="'+name+' dakika" required type="number" min="0" max="525600" value="'+r.minutes+'"><button type="button" aria-label="Yukarı">↑</button><button type="button" aria-label="Aşağı">↓</button>';
    const [on,,minutes,up,down]=row.children;on.checked=r.enabled;on.onchange=()=>r.enabled=on.checked;minutes.oninput=()=>r.minutes=minutes.valueAsNumber;
    up.disabled=!i;down.disabled=i===draft.rules.length-1;
    for(const [b,d] of [[up,-1],[down,1]])b.onclick=()=>{if(!form.reportValidity())return;draft.rules.splice(i,1);draft.rules.splice(i+d,0,r);draw()};
    form.append(row);
   });
   form.insertAdjacentHTML('beforeend','<button style="background:#da3151;color:white;width:100%;margin-top:12px">Kaydet</button>');
  }
  draw();form.hidden=false;msg.textContent='';
  form.onsubmit=async e=>{
   e.preventDefault();form.lastChild.disabled=true;msg.textContent='Kaydediliyor…';
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({teacherToken:token,screens:draft})}).then(r=>r.json()).catch(()=>null);
   if(res?.ok&&res.screens){policy=res.screens;msg.textContent='Ayarlar kaydedildi.'}
   else msg.textContent=res?.message||'Kaydedilemedi. Yeniden dene.';
   form.lastChild.disabled=false;
  };
 }
})();
