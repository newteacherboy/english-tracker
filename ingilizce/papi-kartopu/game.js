(() => {
'use strict';
const launchAt=Date.parse('2026-12-13T16:00:00+03:00');
const api='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-kartopu';
const title='Papi Kartopu Düellosu';
const token=()=>sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token')||'';
const teacherToken=()=>{
 try{return JSON.parse(sessionStorage.getItem('dm_tp_session')||'null')?.teacherToken||'';}
 catch{return '';}
};
const username=()=>typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const normal=value=>String(value??'').trim().replace(/\s+/g,' ').toLowerCase();
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stages=['A1','A2','B1','B2'];
const stageName=stage=>stage<=10?stage+'. Sınıf':stages[stage-11];
const playerColors=['#335eb1','#b23d43','#6646ab','#23735f'];
let session=null, season='winter', resultPanel=null, clockOffset=0, sfxCtx=null;
const now=()=>Date.now()+clockOffset;
function isMuted(){
 return window.dmSoundEnabled===false||window.dmSesAcik===false||localStorage.getItem('dm_sound_muted')==='1';
}
function playSfx(good){
 if(isMuted())return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!sfxCtx)sfxCtx=new AC();
  if(sfxCtx.state==='suspended')void sfxCtx.resume().catch(()=>{});
  const t=sfxCtx.currentTime;
  if(good){
   // Crisp "tik / ding" positive chime
   [[880,0,.09,.18],[1318.5,.065,.18,.2]].forEach(([freq,delay,dur,vol])=>{
    const osc=sfxCtx.createOscillator(),gain=sfxCtx.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(freq,t+delay);
    gain.gain.setValueAtTime(.0001,t+delay);
    gain.gain.exponentialRampToValueAtTime(vol,t+delay+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+delay+dur);
    osc.connect(gain);gain.connect(sfxCtx.destination);
    osc.start(t+delay);osc.stop(t+delay+dur+.02);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
   });
  }else{
   // Distinct low "dong" wrong answer tone
   [[245,0,.16,.2],[165,.09,.28,.22]].forEach(([freq,delay,dur,vol])=>{
    const osc=sfxCtx.createOscillator(),gain=sfxCtx.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(freq,t+delay);
    osc.frequency.exponentialRampToValueAtTime(freq*.88,t+delay+dur);
    gain.gain.setValueAtTime(.0001,t+delay);
    gain.gain.exponentialRampToValueAtTime(vol,t+delay+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,t+delay+dur);
    osc.connect(gain);gain.connect(sfxCtx.destination);
    osc.start(t+delay);osc.stop(t+delay+dur+.02);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
   });
  }
 }catch{}
}

function playSplatSfx(){
 if(isMuted())return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!sfxCtx)sfxCtx=new AC();
  if(sfxCtx.state==='suspended')void sfxCtx.resume().catch(()=>{});
  const t=sfxCtx.currentTime;
  // Soft snowy impact thud
  const osc=sfxCtx.createOscillator(),g=sfxCtx.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(150,t);osc.frequency.exponentialRampToValueAtTime(48,t+.16);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.28,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.18);
  osc.connect(g);g.connect(sfxCtx.destination);osc.start(t);osc.stop(t+.2);
  osc.onended=()=>{osc.disconnect();g.disconnect();};
  // Crisp snow splat noise burst
  const len=Math.floor(sfxCtx.sampleRate*.22),buf=sfxCtx.createBuffer(1,len,sfxCtx.sampleRate),ch=buf.getChannelData(0);
  for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/len,1.6);
  const src=sfxCtx.createBufferSource();src.buffer=buf;
  const flt=sfxCtx.createBiquadFilter();flt.type='bandpass';flt.frequency.setValueAtTime(1400,t);flt.Q.setValueAtTime(.8,t);
  const ng=sfxCtx.createGain();ng.gain.setValueAtTime(.32,t);ng.gain.exponentialRampToValueAtTime(.001,t+.22);
  src.connect(flt);flt.connect(ng);ng.connect(sfxCtx.destination);src.start(t);
  src.onended=()=>{src.disconnect();flt.disconnect();ng.disconnect();};
 }catch{}
}
async function playSnowballSplat(s){
 if(session!==s)return;
 const layer=document.createElement('div');
 layer.className='kt-splat-layer';
 layer.setAttribute('aria-hidden','true');
 layer.innerHTML='<div class="kt-splat-ball"></div><div class="kt-splat-hit">'+
  '<svg viewBox="0 0 360 360" class="kt-splat-svg">'+
   '<defs><radialGradient id="ktSnowGrad" cx="42%" cy="35%" r="65%"><stop offset="0%" stop-color="#ffffff"/><stop offset="72%" stop-color="#edf6ff"/><stop offset="100%" stop-color="#c9e2f8"/></radialGradient></defs>'+
   '<g fill="url(#ktSnowGrad)" stroke="#d6eafb" stroke-width="4">'+
    '<path d="M180 56 C206 54 218 88 242 84 C268 79 286 108 274 134 C298 148 310 182 286 202 C298 228 272 258 246 248 C236 278 206 298 182 280 C156 302 122 284 116 254 C86 262 62 232 76 206 C50 188 60 150 86 138 C74 112 96 82 124 90 C142 64 160 58 180 56 Z"/>'+
    '<circle cx="72" cy="86" r="14"/><circle cx="292" cy="96" r="12"/><circle cx="304" cy="248" r="15"/><circle cx="66" cy="264" r="11"/><circle cx="192" cy="316" r="13"/><circle cx="144" cy="38" r="9"/><circle cx="244" cy="48" r="8"/><circle cx="322" cy="168" r="10"/><circle cx="40" cy="176" r="9"/>'+
   '</g>'+
   '<g class="kt-splat-drips" fill="#f4faff">'+
    '<path d="M138 266 c0 18 14 26 14 40 a7 7 0 0 1-14 0 c0-14 0-22 0-40z"/>'+
    '<path d="M214 264 c0 22 12 34 12 52 a6 6 0 0 1-12 0 c0-18 0-30 0-52z"/>'+
    '<path d="M174 278 c0 16 10 24 10 38 a5 5 0 0 1-10 0 c0-14 0-22 0-38z"/>'+
   '</g>'+
  '</svg>'+
 '</div>';
 s.root.append(layer);
 await wait(190);
 if(session!==s)return;
 layer.classList.add('is-splat');
 s.root.querySelector('.kt-game')?.classList.add('kt-shake');
 playSplatSfx();
 await wait(1050);
 layer.remove();
}
function shuffle(items){
 const copy=items.slice();
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}
function classroomBank(rows){
 return rows.map(row=>({grade:Number(row.sinif),unit:Number(row.unite),
  en:String(row.ingilizce||row.en||'').trim(),tr:String(row.turkce||row.tr||'').trim()}))
  .filter(row=>row.en&&row.tr&&row.grade>=1&&row.grade<=10&&row.unit>0);
}
function deckFor(bank,grade,units){
 const entries=bank.filter(word=>word.grade===grade&&units.includes(word.unit));
 const meanings=new Map();
 for(const word of entries){
  const key=normal(word.en);
  if(!meanings.has(key))meanings.set(key,new Set());
  meanings.get(key).add(normal(word.tr));
 }
 const choices=new Map();
 const shuffled=shuffle(entries);
 for(const [i,word] of shuffled.entries()){
  const key=normal(word.en);
  if(choices.has(key))continue;
  let distractor;
  for(let offset=1;offset<shuffled.length;offset++){
   const other=shuffled[(i+offset)%shuffled.length];
   if(!meanings.get(key).has(normal(other.tr))){distractor=other;break;}
  }
  if(distractor)choices.set(key,{en:word.en,tr:word.tr,options:shuffle([word.tr,distractor.tr])});
 }
 return [...choices.values()];
}
async function call(op,owner,data={}){
 const started=Date.now();
 const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({t:owner,op,...data}),signal:AbortSignal.timeout(10000),keepalive:op==='answer'});
 const result=await response.json();
 if(owner!==(op==='classroom'?teacherToken():token()))throw Error('Oturum değişti.');
 if(op!=='classroom')window.dmPersonalGameEnergyState?.(result,owner);
 if(result.serverNow)clockOffset=Date.parse(result.serverNow)-(started+Date.now())/2;
 if(!response.ok)throw Error(result.message||'Oyun sunucusuna ulaşılamadı.');
 return result;
}
function plans(source='papi-kartopu'){
 if(window.DMSatis?.planlar)window.DMSatis.planlar(source,'premium_pro');
 else if(window.dmAndroidBilling?.open)window.dmAndroidBilling.open(source);
 else window.yoToast?.('Paketler şu anda yüklenemedi.');
}
function close(){
 resultPanel?.close();
 resultPanel=null;
 if(!session)return;
 const {root,arena,clock,origin}=session;
 session=null;
 clearInterval(clock);
 arena?.stop();
 root.remove();
 window.dmViewHistory?.leave?.(root);
 origin?.focus?.({preventScroll:true});
}
function requestClose(s){
 if(s!==session)return;
 if(!s.question)return close();
 const message='Bu tur sona erecek. Onaylanan XP hesabında kalır ve başlattığın oyun hakkı kullanılmış sayılır.';
 const retrack=()=>{if(s===session&&s.root?.isConnected)window.dmViewHistory?.track?.(s.root,{close:()=>requestClose(s)});};
 if(window.dmConfirmGameExit)window.dmConfirmGameExit({message,onExit:close,onStay:retrack});
 else if(window.confirm(message))close();
 else retrack();
}
function mount(classroom){
 close();
 const root=document.createElement('section');
 root.id='dmKartopu';
 root.className='game-modal-overlay kt-overlay'+(classroom?' kt-classroom':'');
 root.setAttribute('role','dialog');
 root.setAttribute('aria-modal','true');
 root.setAttribute('aria-label',title);
 const s={root,classroom,origin:document.activeElement,owner:token(),user:username()};
 session=s;
 document.body.append(root);
 window.dmViewHistory?.track?.(root,{close:()=>requestClose(s)});
 root.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();requestClose(s);return;}
  if(!s.classroom&&(event.key==='1'||event.key==='2')&&!event.repeat&&s.question){
   event.preventDefault();void answer(s,Number(event.key)-1);
  }
 });
 return s;
}
const seasonControls=()=>'<div class="kt-season" role="group" aria-label="Mevsim"><button type="button" data-season="winter">❄️ Kış</button><button type="button" data-season="summer">☀️ Yaz</button></div>';
function bindSeason(s){
 const update=()=>{
  s.arena?.season(season);
  s.root.classList.toggle('kt-warm',season==='summer');
  s.root.querySelectorAll('[data-season]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.season===season)));
 };
 s.root.querySelectorAll('[data-season]').forEach(button=>button.onclick=()=>{season=button.dataset.season;update();});
 update();
}
function arenaMarkup(extra){
 return '<div class="kt-game"><header class="kt-game-head"><div class="kt-head-left"><button type="button" data-kartopu-exit class="kt-back-btn" aria-label="Oyundan çık">‹</button><button type="button" data-pause class="kt-pause-btn" aria-label="Oyunu duraklat">⏸</button></div>'+
  '<div class="kt-heading"><strong>'+title+'</strong><small data-meta></small></div>'+seasonControls()+'</header>'+
  '<div class="kt-stage"><canvas aria-hidden="true"></canvas>'+extra+'</div></div>';
}
function togglePause(s){
 if(session!==s||s.finished)return;
 const existing=s.root.querySelector('.kt-pause-overlay');
 if(existing){
  existing.remove();
  if(s.pausedLeft!=null){
   s.endsAt=performance.now()+s.pausedLeft;
   s.pausedLeft=null;
  }
  s.paused=false;
  return;
 }
 s.paused=true;
 if(s.classroom&&s.endsAt)s.pausedLeft=Math.max(0,s.endsAt-performance.now());
 const overlay=document.createElement('div');
 overlay.className='kt-pause-overlay';
 overlay.setAttribute('role','dialog');
 overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-label','Oyun duraklatıldı');
 overlay.innerHTML='<div class="kt-pause-card"><h3>⏸ Oyun Duraklatıldı</h3><p>Hazır olduğunda kaldığın yerden devam edebilirsin.</p><div class="kt-pause-actions"><button type="button" class="kt-main" data-resume>▶ Devam Et</button><button type="button" class="kt-pause-exit" data-exit>Oyundan Çık</button></div></div>';
 overlay.querySelector('[data-resume]').onclick=()=>togglePause(s);
 overlay.querySelector('[data-exit]').onclick=()=>{overlay.remove();s.paused=false;requestClose(s);};
 s.root.append(overlay);
}
function connectArena(s,count){
 s.arena?.stop();
 s.arena=window.dmKartopuArena(s.root.querySelector('canvas'));
 s.arena.players(count,s.classroom);
 bindSeason(s);
 const backBtn=s.root.querySelector('[data-kartopu-exit]');
 if(backBtn)backBtn.onclick=()=>requestClose(s);
 const pauseBtn=s.root.querySelector('[data-pause]');
 if(pauseBtn)pauseBtn.onclick=()=>togglePause(s);
}
function intro(s,access){
 const quotaText=access.remaining===null?'✨ Sınırsız oyun hakkı':'❄️ Bugün kalan hak: '+access.remaining;
 s.root.innerHTML='<div class="kt-intro">'+
  '<div class="kt-intro-hero">'+
   '<img src="games-assets/launch-kartopu.webp" alt="">'+
   '<div class="kt-intro-shade" aria-hidden="true"></div>'+
   '<div class="kt-intro-snow" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>'+
   '<button type="button" data-close class="kt-intro-close" aria-label="Oyunu kapat">✕</button>'+
   '<div class="kt-intro-hero-copy">'+
    '<span class="kt-intro-badge">❄️ KIŞ ARENASI · KELİME DÜELLOSU</span>'+
    '<h2>'+title+'</h2>'+
   '</div>'+
  '</div>'+
  '<div class="kt-intro-body">'+
   '<p class="kt-intro-lead">İngilizce kelimeyi oku, doğru Türkçe anlamı seç ve kartopunu hedefe fırlat!</p>'+
   '<div class="kt-intro-rules" aria-label="Oyun kuralları">'+
    '<div class="kt-rule-card"><span class="kt-rule-icon" aria-hidden="true">🎯</span><strong>+3 XP</strong><small>Her doğru atış</small></div>'+
    '<div class="kt-rule-card"><span class="kt-rule-icon" aria-hidden="true">❤️</span><strong>2 Hak</strong><small>Hata limiti</small></div>'+
    '<div class="kt-rule-card"><span class="kt-rule-icon" aria-hidden="true">⏱️</span><strong>60 sn</strong><small>Tur süresi</small></div>'+
   '</div>'+
   '<div class="kt-intro-row">'+
    '<span class="kt-intro-quota" data-status role="status"></span>'+
    seasonControls()+
   '</div>'+
   '<button class="kt-main kt-intro-cta" type="button" data-start>❄️ Oyuna Başla <span aria-hidden="true">▶</span></button>'+
  '</div>'+
 '</div>';
 s.root.querySelector('[data-close]').onclick=close;
 s.root.querySelector('[data-status]').textContent=quotaText;
 bindSeason(s);
 const startButton=s.root.querySelector('[data-start]');
 startButton.onclick=async()=>{
  if(startButton.disabled)return;
  startButton.disabled=true;
  try{window.dmSharedVoice?.unlock?.();}catch{}
  s.runId ||= crypto.randomUUID();
  try {
   const reply=await call('start',s.owner,{runId:s.runId});
   if(session!==s)return;
   if(reply.code==='limit'){soloResult(s,reply,true);return;}
   if(reply.code==='early'){close();plans('papi-kartopu-erken-erisim');return;}
   if(!reply.ok)throw Error(reply.message);
   s.totals=reply;
   renderSolo(s,reply.question);
  }catch(error){
   if(session!==s)return;
   s.root.querySelector('[data-status]').textContent=error.message;
   startButton.disabled=false;
  }
 };
 startButton.focus();
}
function renderSolo(s,question){
 s.root.innerHTML=arenaMarkup('<div class="kt-personal-meters"><div class="kt-xp-hud" data-xp-hud aria-live="polite"><span class="kt-xp-icon" aria-hidden="true">⚡</span><strong data-xp-val>0 XP</strong><span class="kt-xp-float" data-xp-float aria-hidden="true">+3 XP</span></div><div class="dm-round-hud" data-round><span data-round-goal></span><b class="dm-round-time" data-round-time role="timer"></b></div></div>'+
  '<strong class="kt-prompt" data-word lang="en"></strong>'+
  '<div class="kt-targets"><button type="button" data-pick="0"></button><button type="button" data-pick="1"></button></div>')+
  '<div class="kt-feedback" role="status" data-feedback></div><button type="button" class="kt-main kt-retry" data-retry hidden>Atışı yeniden gönder</button>';
 connectArena(s,1);
 s.root.querySelectorAll('[data-pick]').forEach(button=>button.onclick=()=>answer(s,Number(button.dataset.pick)));
 s.root.querySelector('[data-retry]').onclick=()=>answer(s,s.pendingPick,true);
 s.round=1;s.roundStart=s.totals.correctCount||0;s.roundTime=60;s.clockTick=performance.now();
 s.clock=setInterval(()=>tickSoloRound(s),100);
 showQuestion(s,question);
}
const roundTarget=s=>s.round===1?5:7;
function paintSoloRound(s){
 const count=(s.totals.correctCount||0)-s.roundStart;
 const seconds=Math.ceil(s.roundTime);
 const goal=s.root.querySelector('[data-round-goal]');
 const timer=s.root.querySelector('[data-round-time]');
 const label='Tur '+s.round+' · '+count+'/'+roundTarget(s)+' doğru';
 if(goal.textContent!==label)goal.textContent=label;
 if(timer.textContent!==seconds+' sn'){
  timer.textContent=seconds+' sn';
  s.root.querySelector('[data-round]').toggleAttribute('data-urgent',seconds<=10);
 }
}
function tickSoloRound(s){
 if(session!==s)return;
 const now=performance.now(),elapsed=(now-s.clockTick)/1000;
 s.clockTick=now;
 if(s.paused||s.locked||document.hidden)return;
 s.roundTime=Math.max(0,s.roundTime-elapsed);
 paintSoloRound(s);
 if(!s.roundTime){
  const missing=roundTarget(s)-((s.totals.correctCount||0)-s.roundStart);
  soloResult(s,s.totals,false,'Süre doldu. '+missing+' doğru atış daha gerekiyordu.');
 }
}
function updateSoloXp(s,gained=false){
 const hud=s.root.querySelector('[data-xp-hud]');
 const val=s.root.querySelector('[data-xp-val]');
 if(!hud||!val)return;
 val.textContent=(s.totals?.runXp||0)+' XP';
 if(gained){
  hud.classList.remove('is-pop');
  void hud.offsetWidth;
  hud.classList.add('is-pop');
 }
}
function showQuestion(s,question){
 if(!question){soloResult(s,s.totals);return;}
 s.question=question;
 s.locked=false;
 s.shownAt=performance.now();
 s.clockTick=s.shownAt;
 const meta=stageName(question.stage)+' · '+(2-s.totals.wrongCount)+' hata hakkı';
 paintSoloRound(s);
 s.root.querySelector('[data-meta]').textContent=meta;
 updateSoloXp(s,false);
 s.root.querySelector('[data-word]').textContent=question.en;
 s.root.querySelector('[data-feedback]').textContent='Türkçe anlamı seç.';
 s.root.querySelectorAll('[data-pick]').forEach((button,i)=>{
  button.disabled=false;button.className='';button.textContent=question.options[i];
 });
}
async function answer(s,pick,retry=false){
 if(session!==s||!s.question||s.paused||(s.locked&&!retry))return;
 if(!retry)tickSoloRound(s);
 if(session!==s)return;
 s.locked=true;
 s.pendingPick=pick;
 const q=s.question;
 const buttons=[...s.root.querySelectorAll('[data-pick]')];
 const retryButton=s.root.querySelector('[data-retry]');
 retryButton.hidden=true;
 buttons.forEach(button=>button.disabled=true);
 const feedback=s.root.querySelector('[data-feedback]');
 feedback.textContent='Atış hazırlanıyor…';
 try{
  await wait(Math.max(0,680-(performance.now()-s.shownAt)));
  if(session!==s)return;
  const payload={runId:s.runId,questionId:q.id,pick};
  let reply=await call('answer',s.owner,payload);
  if(reply.code==='wait'){await wait(650);reply=await call('answer',s.owner,payload);}
  if(!reply.ok){const error=Error(reply.message);error.final=reply.code!=='wait';throw error;}
  if(reply.yo)window.dmApplyRewardState?.(reply.yo,s.user);
  if(session!==s)return;
  s.totals=reply;
  playSfx(!!reply.correct);
  if(reply.correct){
   buttons[pick].classList.add('kt-is-correct');
   updateSoloXp(s,true);
  }else{
   buttons[pick].classList.add('kt-miss');
   buttons.find(button=>button.textContent===reply.answer)?.classList.add('kt-is-correct');
  }
  const duration=s.arena.throw(0,pick,reply.correct);
  await wait(duration);
  if(session!==s)return;
  if(reply.correct)feedback.textContent='İsabet! +3 XP';
  else feedback.textContent='Doğru cevap: '+reply.answer;
  await wait(reply.correct?420:1400);
  if(session!==s)return;
  if(reply.done){
   if(!reply.complete)await playSnowballSplat(s);
   if(session!==s)return;
   soloResult(s,reply);
  }
  else {
   if(reply.correctCount-s.roundStart>=roundTarget(s)){
    s.round++;s.roundStart=reply.correctCount;s.roundTime=60;
    feedback.textContent='Tur tamamlandı! Tur '+s.round+' başlıyor…';
    await wait(850);
   }
   if(session===s)showQuestion(s,reply.question);
  }
 }catch(error){
  if(session!==s)return;
  if(error.final){soloResult(s,s.totals,false,error.message);return;}
  feedback.textContent='Atış doğrulanamadı. Aynı cevabı yeniden gönder.';
  retryButton.hidden=false;
 }
}
function soloResult(s,reply,blocked=false,message=''){
 if(session!==s)return;
 const limited=reply.remaining===0;
 const correct=reply.correctCount||0,wrong=reply.wrongCount||0,xp=reply.runXp||0;
 close();
 resultPanel=window.dmGameResult?.open({
  game:'kartopu',title:blocked?'Bugünkü hakların doldu':reply.complete?'B2 tamamlandı!':message.startsWith('Süre doldu')?'Süre doldu':'Tur tamamlandı!',
  quote:message||(blocked?'Hakların Türkiye saatiyle gece yarısı yenilenir.':reply.complete?'Tüm kelime seviyelerini tamamladın.':'İlerlemen hesabına kaydedildi.'),
  stats:blocked?[]:[{icon:'🎯',value:correct,label:'Doğru'},{icon:'✕',value:wrong,label:'Yanlış'},
   {icon:'🏆',value:s.round||1,label:'Ulaşılan Tur'}],
  rewards:{xp},onExtra:limited&&reply.plan==='free'?()=>window.dmPremiumPlayOffer?.open({game:'kartopu',onReady:()=>openSolo()}):undefined,extraLabel:'🎬 Reklam İzle · 1 Hak Daha Oyna',showPremium:limited,premiumLabel:'Premium Pro ile Sınırsız Oyna',
  highlight:{icon:'❄️',title:reply.remaining===null?'Sınırsız oyun':'Bugün '+(reply.remaining??0)+' oyun hakkı kaldı'},
  onPrimary:limited?undefined:()=>openSolo(),onPremium:()=>plans('papi-kartopu-sonuc'),
  onClose:()=>s.origin?.focus?.({preventScroll:true})
 });
}
async function openSolo(earlyClick=false){
 if(window.dmTeacherPortalMode||session)return;
 const owner=token();
 if(!owner){
  if(earlyClick)plans('papi-kartopu-erken-erisim');
  else window.yoToast?.('Kişisel öğrenci hesabına giriş yap.');
  return;
 }
 const s=mount(false);
 s.root.innerHTML='<div class="kt-intro"><div class="kt-intro-loading"><button type="button" data-close class="kt-intro-close" aria-label="Kapat">✕</button><p role="status">❄️ Oyun hakkın kontrol ediliyor…</p></div></div>';
 s.root.querySelector('[data-close]').onclick=close;
 try{
  const reply=await call('status',owner);
  if(session!==s)return;
  if(reply.code==='early'){close();plans('papi-kartopu-erken-erisim');return;}
  if(!reply.ok)throw Error(reply.message);
  if(reply.remaining===0){soloResult(s,reply,true);return;}
  intro(s,reply);
 }catch(error){
  if(session===s){close();window.yoToast?.(error.message||'Oyun açılmadı. Tekrar dene.');}
 }
}

async function openClassroom(scope={}){
 if(!window.dmTeacherPortalMode||session)return;
 const s=mount(true);
 s.root.innerHTML='<div class="dm-cs-card"><button type="button" class="dm-cs-close" data-close>✕ Kapat</button><p role="status">Sınıf kelimeleri yükleniyor…</p></div>';
 s.root.querySelector('[data-close]').onclick=close;
 try{
  const cached=window.masterKelimeHavuzu||[];
  const [rows,teacher]=await Promise.all([
   cached.length?cached:window.dijiKelimeHavuzunuYukle?.(),
   call('classroom',teacherToken())
  ]);
  if(session!==s||!window.dmTeacherPortalMode)return;
  const school=classroomBank(rows||[]);
  if(!school.length)throw Error('Okul kelimeleri yüklenemedi. Tekrar dene.');
  const gradeSeven=(teacher.words||[]).map(row=>({sinif:row.class_no,unite:row.unit_no,en:row.english,tr:row.turkish}));
  s.bank=gradeSeven.length?[...school.filter(word=>word.grade!==7),...classroomBank(gradeSeven)]:school;
  if(!s.bank.length)throw Error('Kelime havuzu yüklenemedi. Bağlantıyı kontrol edip tekrar dene.');
  s.scope=scope;
  setupClassroom(s);
 }catch(error){
  if(session===s)s.root.querySelector('[role="status"]').textContent=error.message;
 }
}
function setupClassroom(s){
 const grades=[...new Set(s.bank.map(row=>row.grade))].sort((a,b)=>a-b);
 s.root.innerHTML='<form class="dm-cs-card kt-setup"><div class="dm-cs-head"><div class="dm-cs-head-left">'+
  '<div class="dm-cs-icon" aria-hidden="true">❄️</div><div><div class="dm-cs-eyebrow">DİJİMEDU · SINIFTA OYNA</div>'+
  '<h2 class="dm-cs-title">'+title+'</h2><p class="dm-cs-sub">45 saniyede en çok doğru cevabı veren kazanır.</p></div></div>'+
  '<button type="button" class="dm-cs-close" data-close>✕ Kapat</button></div>'+
  '<div class="dm-cs-grid"><label class="dm-cs-field"><span>🎓 Sınıf</span><select name="grade">'+
  grades.map(n=>'<option value="'+n+'">'+n+'. Sınıf</option>').join('')+'</select></label>'+
  '<label class="dm-cs-field"><span>Oyuncu sayısı</span><select name="players"><option value="1">1 oyuncu</option><option value="2" selected>2 oyuncu</option><option value="3">3 oyuncu</option><option value="4">4 oyuncu</option></select></label></div>'+
  '<fieldset class="dm-cs-units-box"><legend class="dm-cs-units-head">📚 Üniteler</legend><div class="kt-units" data-units></div></fieldset>'+
  '<div class="dm-cs-teams" data-names></div>'+seasonControls()+
  '<p class="dm-cs-note">Yanlış cevapta doğru seçenek 2 saniye gösterilir. Diğer oyuncular o sırada atış yapabilir.</p>'+
  '<div class="dm-cs-footer"><p class="dm-cs-status" role="status" data-status></p><button class="kt-main" type="submit">Maçı Başlat</button></div></form>';
 const form=s.root.querySelector('form');
 const grade=form.elements.grade, players=form.elements.players;
 const preferred=Number(s.scope.classNo);
 if(grades.includes(preferred))grade.value=String(preferred);
 if([1,2,3,4].includes(Number(s.scope.players)))players.value=String(s.scope.players);
 function fillUnits(selected=[]){
  const units=[...new Set(s.bank.filter(word=>word.grade===Number(grade.value)).map(word=>word.unit))].sort((a,b)=>a-b);
  form.querySelector('[data-units]').innerHTML=units.map((unit,i)=>'<label><input type="checkbox" name="unit" value="'+unit+'" '+((selected.length?selected.includes(unit):i===0)?'checked':'')+'> '+unit+'. Ünite</label>').join('');
 }
 function fillNames(saved=[]){
  const previous=[...form.querySelectorAll('[data-name]')].map(input=>input.value);
  form.querySelector('[data-names]').innerHTML=Array.from({length:Number(players.value)},(_,i)=>
   '<label class="dm-cs-team-box"><span>'+(i+1)+'. Oyuncu</span><input type="text" data-name maxlength="24" placeholder="'+(i+1)+'. Oyuncu" value="'+escape(previous[i]||saved[i]||'')+'"></label>').join('');
 }
 fillUnits(s.scope.units||[]);fillNames(s.scope.names||[]);
 grade.onchange=()=>fillUnits();
 players.onchange=()=>fillNames();
 bindSeason(s);
 form.querySelector('[data-close]').onclick=close;
 form.onsubmit=event=>{
  event.preventDefault();
  const units=new FormData(form).getAll('unit').map(Number),count=Number(players.value);
  const names=[...form.querySelectorAll('[data-name]')].map((input,i)=>input.value.trim()||(i+1)+'. Oyuncu');
  const deck=deckFor(s.bank,Number(grade.value),units);
  if(!units.length||deck.length<count*2){
   form.querySelector('[data-status]').textContent='Bu maç için en az '+count*2+' farklı kelime içeren üniteler seç.';
   return;
  }
  s.scope={classNo:Number(grade.value),units,names,players:count};
  startClassroom(s,deck,names);
 };
}
function startClassroom(s,deck,names){
 s.deck=deck;s.finished=false;
 s.players=names.map(name=>({name,correct:0,wrong:0,locked:false}));
 s.root.innerHTML=arenaMarkup('<div class="kt-timer-badge" data-timer aria-live="off">⏱ 45 sn</div><div class="kt-lanes" style="--players:'+names.length+'">'+names.map((name,i)=>
  '<section class="kt-lane" style="--team:'+playerColors[i]+'" aria-label="'+escape(name)+'">'+
  '<header><strong>'+escape(name)+'</strong><b data-score>0</b></header><strong data-word></strong>'+
  '<div class="kt-options"><button type="button" data-pick="0"></button><button type="button" data-pick="1"></button></div>'+
  '<small data-comment role="status"></small></section>').join('')+'</div>');
 connectArena(s,names.length);
 const controls=s.root.querySelector('.kt-lanes');
 s.root.querySelector('.kt-game').addEventListener('contextmenu',event=>event.preventDefault());
 controls.addEventListener('touchend',event=>{
  for(const touch of event.changedTouches){
   const button=touch.target.closest('[data-pick]');
   if(!button||!controls.contains(button))continue;
   event.preventDefault();
   const area=button.getBoundingClientRect();
   if(touch.clientX>=area.left&&touch.clientX<=area.right&&touch.clientY>=area.top&&touch.clientY<=area.bottom){
    button.click();
   }
  }
 },{passive:false});
 s.lanes=[...s.root.querySelectorAll('.kt-lane')];
 s.lanes.forEach((lane,i)=>{
  lane.querySelectorAll('[data-pick]').forEach(button=>button.onclick=()=>classAnswer(s,i,Number(button.dataset.pick)));
  assignQuestion(s,i);
 });
 s.endsAt=performance.now()+45000;
 const timerEl=s.root.querySelector('[data-timer]');
 const metaEl=s.root.querySelector('[data-meta]');
 const tick=()=>{
  if(s.paused)return;
  const left=Math.max(0,Math.ceil((s.endsAt-performance.now())/1000));
  if(metaEl)metaEl.textContent=left+' sn';
  if(timerEl){
   timerEl.textContent='⏱ '+left+' sn';
   timerEl.classList.toggle('is-urgent',left<=10);
  }
  if(!left)classResult(s);
 };
 tick();s.clock=setInterval(tick,80);
}
function nextClassroomQuestion(s,playerIndex){
 if(!s.deck.length&&s.bank&&s.scope){
  const fresh=deckFor(s.bank,s.scope.classNo,s.scope.units);
  const activeWords=new Set((s.players||[]).map(p=>p.question?.en).filter(Boolean));
  const nonDup=fresh.filter(q=>!activeWords.has(q.en));
  const dup=fresh.filter(q=>activeWords.has(q.en));
  s.deck=[...nonDup,...dup];
 }
 const prevWord=s.players?.[playerIndex]?.question?.en;
 if(s.deck.length>1&&prevWord&&s.deck[0].en===prevWord){
  s.deck.push(s.deck.shift());
 }
 return s.deck.shift()||null;
}
function assignQuestion(s,i){
 const player=s.players[i],lane=s.lanes[i];
 player.question=nextClassroomQuestion(s,i);
 player.locked=false;
 lane.querySelector('[data-word]').textContent=player.question?.en||'Kelime hazırlanıyor…';
 lane.querySelector('[data-comment]').textContent='';
 lane.querySelectorAll('[data-pick]').forEach((button,pick)=>{
  button.disabled=!player.question;button.textContent=player.question?.options[pick]||'—';button.className='';
 });
}
function classAnswer(s,i,pick){
 if(session!==s||s.finished)return;
 if(performance.now()>=s.endsAt){classResult(s);return;}
 const player=s.players[i],q=player.question,lane=s.lanes[i];
 if(player.locked||!q)return;
 player.locked=true;
 const buttons=[...lane.querySelectorAll('[data-pick]')];
 buttons.forEach(button=>button.disabled=true);
 const good=q.options[pick]===q.tr;
 playSfx(good);
 const duration=s.arena.throw(i,pick,good);
 if(good){
  lane.querySelector('[data-score]').textContent=++player.correct;
  buttons[pick].classList.add('kt-is-correct');
  lane.querySelector('[data-comment]').textContent='İsabet!';
 }else{
  player.wrong++;
  buttons[pick].classList.add('kt-miss');
  buttons[1-pick].classList.add('kt-is-correct');
  lane.querySelector('[data-comment]').textContent='Doğru: '+q.tr;
 }
 setTimeout(()=>{
  if(session===s&&!s.finished&&performance.now()<s.endsAt)assignQuestion(s,i);
 },good?duration:2000);
}
function classResult(s){
 if(s.finished)return;
 s.finished=true;
 clearInterval(s.clock);s.arena.stop();s.arena=null;
 const compareScores=(a,b)=>b.correct-a.correct||a.wrong-b.wrong;
 const ranking=[...s.players].sort(compareScores);
 const leaders=ranking.filter(player=>compareScores(player,ranking[0])===0);
 const winner=leaders.length===1?leaders[0]:null;
 const resultTitle=winner?escape(winner.name)+' kazandı!':'Berabere!';
 const rows=ranking.map(player=>{
  const rank=ranking.findIndex(other=>compareScores(player,other)===0)+1;
  const color=playerColors[s.players.indexOf(player)];
  return `<tr class="${rank===1?'kt-board-leader':''}" style="--team:${color}">
   <td><span class="kt-board-place">${rank}</span></td>
   <th scope="row">${escape(player.name)}</th>
   <td class="kt-board-correct">${player.correct}</td>
   <td class="kt-board-wrong">${player.wrong}</td>
  </tr>`;
 }).join('');
 s.root.innerHTML=`<section class="kt-board-result" aria-labelledby="kt-board-title">
  <header class="kt-board-hero">
   <div class="kt-board-hero-copy">
    <p>Papi Kartopu</p>
    <span class="kt-board-trophy" aria-hidden="true">${winner?'🏆':'❄️'}</span>
    <h2 id="kt-board-title" tabindex="-1">${resultTitle}</h2>
    <p class="kt-board-best">${ranking[0].correct} doğru cevap</p>
   </div>
  </header>
  <div class="kt-board-standings">
   <h3>Maç Sonuçları</h3>
   <table aria-label="Oyuncu sıralaması">
    <thead><tr><th scope="col"><span aria-label="Sıra">#</span></th><th scope="col">Oyuncu</th><th scope="col">Doğru</th><th scope="col">Yanlış</th></tr></thead>
    <tbody>${rows}</tbody>
   </table>
   <div class="kt-board-actions">
    <button type="button" class="kt-main" data-again>Rövanş</button>
    <button type="button" data-close>Oyunlara Dön</button>
   </div>
  </div>
 </section>`;
 s.root.querySelector('.kt-board-result').addEventListener('contextmenu',event=>event.preventDefault());
 s.root.querySelector('#kt-board-title').focus({preventScroll:true});
 s.root.querySelector('[data-again]').onclick=()=>setupClassroom(s);
 s.root.querySelector('[data-close]').onclick=close;
 window.dmGuardClassroomResult?.(s.root);
}

document.addEventListener('dm:logout',close);
document.addEventListener('dm:teacher-classroom-changed',()=>{if(session&&session.classroom!==!!window.dmTeacherPortalMode)close();});
window.dmKartopu={launchAt,now,openSolo,openClassroom,close};
})();
