/* Kelime Golü. Soccer presentation of the validated word-choice protocol (ky).
   Solo deliberately uses the existing OC, energy, verified answers and reward
   ledger, rather than creating a second client-side economy. Classroom mode
   never calls OC, energy, rewards, or account/leaderboard endpoints. */
(()=>{'use strict';
const PROTOCOL='ky',TOTAL=12,CLASS_SECONDS=100,CLASS_GOALS=12;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const en=w=>String(w.ingilizce||w.en||'').trim(),tr=w=>String(w.turkce||w.tr||'').trim();
const norm=v=>String(v).normalize('NFKC').toLocaleLowerCase('tr').replace(/\s+/g,' ').trim();
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function words(bank){const seen=new Set();return bank.filter(w=>{const k=en(w).toLowerCase();if(!k||!tr(w)||seen.has(k))return false;seen.add(k);return true;});}
function answerWords(word,bank){const seen=new Set([norm(tr(word))]);const wrong=shuffle(bank).filter(w=>{const k=norm(tr(w));if(!k||seen.has(k))return false;seen.add(k);return true;}).slice(0,3);if(wrong.length!==3)throw Error('Dört farklı anlam için başka bir ünite daha seç.');return shuffle([word,...wrong]);}
function options(word,bank){return answerWords(word,bank).map(tr);}
// [12 Kas 2026] İki kişilik: oyunculara farklı kelimeler. Ünitede yeterli kelime varsa iki liste tamamen ayrı;
// yoksa ikinci oyuncu önce kullanılmayan kelimeleri, sonra birincinin listesini yarım tur kaydırılmış alır (aynı sırada aynı kelime gelmez).
function decks(bank){const a=shuffle(words(bank)),n=Math.min(TOTAL,a.length),first=a.slice(0,n),second=a.slice(n,2*n),r=second.length;let shift=Math.max(1,Math.floor(n/2));if(n>1&&((shift-r)%n+n)%n===0)shift++;for(let k=r;k<n;k++)second.push(first[(k-r+shift)%n]);return [first,second];}
// Shared shuffled queue: exhaust unique words before recycling, never show
// the same word on both active pitches, and avoid consecutive repeats.
function classroomWord(match,player){
 const queue=match.questionQueue,pool=match.bank;
 if(!queue.length)queue.push(...shuffle(pool));
 const active=match.players.filter(p=>p!==player).map(p=>p.words[p.index]);
 const previous=player.words[player.index-1];
 const eligible=w=>!active.includes(w);
 let at=queue.findIndex(w=>eligible(w)&&w!==previous);
 if(at<0)at=queue.findIndex(eligible);
 if(at>=0)return queue.splice(at,1)[0];
 const alternatives=shuffle(pool.filter(eligible));
 return alternatives.find(w=>w!==previous)||alternatives[0];
}
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
const practice=()=>!!window.dmTeacherPortalMode||who().toLowerCase()==='teacher'||typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci;
const pupil=()=>typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci?String(siniftaOynananOgrenci):who();
let root=null,session=null,tick=null,origin=null,epoch=0,soundOn=true;
(window.dmNativeAnswerScopes ||= []).push(()=>!!root?.isConnected&&!!session);
const timers=new Set();
function later(fn,ms){const ticket=epoch;const id=setTimeout(()=>{timers.delete(id);if(ticket===epoch&&root)fn();},ms);timers.add(id);}
// A goal needs its own stadium cue, not the generic correct-answer ping.
let audioContext=null;
function goalSound(delay=0){
 if(!soundOn||window.dmAnswerAudio?.enabled()===false)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){window.genelSesEfektiCal?.('dogru');return;}
  audioContext=audioContext||new Audio();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  const start=audioContext.currentTime+Math.max(0,delay)+0.02;
  // Three celebratory horn notes with a soft crowd-like noise layer.
  [392,494,587,784].forEach((frequency,i)=>{
   const t=start+i*.105,osc=audioContext.createOscillator(),gain=audioContext.createGain();
   osc.type='triangle';osc.frequency.setValueAtTime(frequency,t);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.018);
   gain.gain.exponentialRampToValueAtTime(.0001,t+.23);
   osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.24);
  });
 }catch(e){window.genelSesEfektiCal?.('dogru');}
}
function effect(good){if(!soundOn||window.dmAnswerAudio?.enabled()===false)return;if(good)goalSound();else window.genelSesEfektiCal?.('yanlis');}
const keeperMarkup=()=>`<svg viewBox="0 0 140 160" aria-hidden="true"><ellipse cx="68" cy="151" rx="49" ry="7" fill="#052b20" opacity=".35"/><g stroke="#12304b" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M52 105 33 143M84 105 109 143"/><path d="M48 66 20 89 9 79M90 66 118 41 131 48"/></g><g fill="#fff4dd" stroke="#173453" stroke-width="3"><circle cx="9" cy="79" r="11"/><circle cx="131" cy="48" r="11"/><circle cx="70" cy="30" r="21"/></g><path d="M47 58 Q70 52 94 60 L94 109 Q69 123 45 108Z" fill="#ffca39" stroke="#133a59" stroke-width="4"/><path d="M55 73 85 73M70 65 70 102" stroke="#fff" stroke-width="5" opacity=".7"/><path d="M46 109 44 129 96 129 94 109" fill="#183c78"/><path d="M33 143 20 151M109 143 123 151" stroke="#101d36" stroke-width="12" stroke-linecap="round"/></svg>`;
function cleanup(){epoch++;clearInterval(tick);tick=null;for(const id of timers)clearTimeout(id);timers.clear();}
function close(){const s=session;cleanup();root?.remove();root=null;session=null;if(s?.mode==='solo'&&s.runId&&window.OC?.aktif?.runId===s.runId&&!OC.aktif.bitti)OC.aktif.bitti=true;window.dmPlayNavigation?.sync?.();window.dmGameViewport?.sync?.();origin?.focus?.();}
function status(text){const el=root?.querySelector('[data-status]');if(el)el.textContent=text;}
function unitsFor(cls){return [...new Set((window.masterKelimeHavuzu||[]).filter(w=>Number(w.sinif)===cls).map(w=>Number(w.unite)).filter(n=>n>0))].sort((a,b)=>a-b);}
function locked(cls,unit){return session?.mode==='solo'?window.dmGameAccess?.reason?.(cls,unit)||'':'';}
function fillUnits(){const s=session;s.units=[];const box=root.querySelector('[data-units]');box.innerHTML=unitsFor(s.classNo).map(n=>`<label class="kg-unit"><input type="checkbox" value="${n}" ${locked(s.classNo,n)?'disabled':''}>${window.DMSchoolCurriculum?.unitLabel(s.classNo,n)||n+'. Ünite'}</label>`).join('');const first=box.querySelector('input:not(:disabled)');if(first)first.checked=true;box.onchange=()=>{s.units=[...box.querySelectorAll('input:checked')].map(b=>Number(b.value));};box.onchange();}
function open(mode='solo',scope=null){
 if(mode==='solo'&&window.dmPremiumSkillGames)return window.dmPremiumSkillGames.open('word-goal');
 if(mode==='solo'&&window.dmFeatureEnabled?.('oyun_kelime')===false)return;
 if(mode==='solo'&&!practice()&&window.dmProgression?.allowed?.('oyun_kelime')===false){window.dmProgression?.require?.('oyun_kelime');return;}
 close();origin=document.activeElement;const solo=mode==='solo',classroom=!solo&&!!window.dmTeacherPortalMode;
 const preferences=classroom?window.dmTeacherDevice?.gameSettings?.('word-goal'):null;
 const saved=preferences?.load();
 if(preferences)soundOn=saved?.soundOn!==false;
 session={mode:solo?'solo':'duo',owner:who(),classNo:1,units:[],phase:'setup',classroom,teams:[],players:[],starting:false,scope:scope||saved,preferences};
 root=document.createElement('section');root.id='kelimeGolu';root.className='kg-overlay game-modal-overlay';root.classList.toggle('kg-teacher-classroom',session.classroom);root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Kelime Golü');
 root.innerHTML=`<header class="kg-header"><button type="button" class="kg-back" data-back aria-label="Geri dön">‹</button><div><small>DİJİ MEDU · ${solo?'TEK KİŞİLİK':'KAPIŞMA'}</small><h2>Kelime <span>Golü</span> ⚽</h2></div><button type="button" class="dm-local-game-pause" data-pause aria-label="Oyunu duraklat" hidden>Ⅱ</button><button type="button" data-sound aria-label="Sesi kapat" aria-pressed="true">🔊</button><button type="button" data-exit aria-label="Oyunu kapat">×</button></header><main class="kg-main"></main>`;
 document.body.append(root);root.querySelector('[data-exit]').onclick=close;root.querySelector('[data-back]').onclick=()=>session?.phase==='setup'?close():open(mode);root.querySelector('[data-sound]').onclick=e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'🔊':'🔇';e.currentTarget.setAttribute('aria-pressed',String(soundOn));e.currentTarget.setAttribute('aria-label',soundOn?'Sesi kapat':'Sesi aç');};
 const soundButton=root.querySelector('[data-sound]');
 soundButton.textContent=soundOn?'🔊':'🔇';
 soundButton.setAttribute('aria-pressed',String(soundOn));
 soundButton.setAttribute('aria-label',soundOn?'Sesi kapat':'Sesi aç');
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const list=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled),select,summary')].filter(x=>x.getClientRects().length);const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
 root.querySelector('[data-pause]').onclick=pause;
 setup();
 if(!(window.masterKelimeHavuzu||[]).length&&typeof dijiKelimeHavuzunuYukle==='function'){const current=session;root.querySelector('[data-start]').disabled=true;status('Kelime havuzu yükleniyor…');Promise.resolve().then(()=>dijiKelimeHavuzunuYukle()).then(()=>{if(session!==current||current.phase!=='setup')return;setup();if(!(window.masterKelimeHavuzu||[]).length)status('Kelime havuzu yüklenemedi. Bağlantını kontrol edip oyunu yeniden aç.');}).catch(()=>{if(session===current){status('Kelime havuzu yüklenemedi. Oyunu yeniden açıp tekrar dene.');root.querySelector('[data-start]').disabled=false;}});}
 window.dmViewHistory?.track?.(root,{close});root.querySelector('[data-back]').focus();
}
function setup(){const s=session,solo=s.mode==='solo';const bank=window.masterKelimeHavuzu||[];const grades=[...new Set(bank.map(w=>Number(w.sinif)).filter(n=>n>=1&&n<=10))].sort((a,b)=>a-b);const allowed=grades.filter(n=>!locked(n,0)),preferred=s.scope?.classNo||window.dmGameAccess?.rule?.()?.cls;s.classNo=allowed.includes(preferred)?preferred:allowed[0]||1;
 root.querySelector('.kg-main').innerHTML=`<div class="kg-setup dm-cs-card"><div class="dm-cs-head"><div class="dm-cs-head-left"><div class="dm-cs-icon" aria-hidden="true">⚽</div><div><div class="dm-cs-eyebrow"><span>DİJİ MEDU · SINIFTA OYNA</span><span class="dm-cs-badge">${solo?'12 Kelime':s.classroom?'100 sn · İlk 12 Gol':'12’şer Şut · 15 sn'}</span></div><h3 class="dm-cs-title">Kelime Golü</h3><p class="dm-cs-sub">${solo?'Köşeni seç, golünü at! Topun üzerindeki İngilizce kelimenin doğru anlamını seç.':'İki oyuncu, aynı anda iki kale! Doğru anlamı seç ve golünü at.'}</p></div></div><button type="button" class="dm-cs-close" data-kg-setup-close aria-label="Oyunu kapat">✕ Kapat</button></div><div class="kg-form">${s.classroom?'':`<div class="dm-game-modes" role="group" aria-label="Oyuncu sayısı"><button type="button" data-kg-mode="solo" aria-pressed="${solo}"><strong>👤 Tek Kişilik</strong><small>Bireysel skor yarışı</small></button><button type="button" data-kg-mode="duo" aria-pressed="${!solo}"><strong>⚽ İki Kişilik</strong><small>Aynı anda iki kale</small></button></div>`}${solo?'':`<div class="kg-names dm-cs-teams"><label class="dm-cs-team-box is-blue"><span>🔵 Mavi oyuncu</span><input type="text" data-name="0" maxlength="24" value="1. Oyuncu"></label><label class="dm-cs-team-box is-red"><span>🔴 Turuncu oyuncu</span><input type="text" data-name="1" maxlength="24" value="2. Oyuncu"></label></div>`}<div class="dm-cs-grid"><label class="dm-cs-field"><span>🎓 Sınıf</span><select data-grade>${grades.map(n=>`<option value="${n}" ${locked(n,0)?'disabled':''}>${n}. Sınıf</option>`).join('')}</select></label></div><fieldset class="dm-cs-units-box"><legend class="dm-cs-units-head"><span>📚 Üniteler (Birden fazla seçebilirsin)</span></legend><div data-units class="kg-units"></div></fieldset>${s.classroom?'':`<div class="${solo?'':'wg-team-pair'}">${Array.from({length:solo?1:2},(_,i)=>`<div data-team-picker="${i}"></div>`).join('')}</div>`}<p class="kg-rules dm-cs-note">${solo?(practice()?'Öğretmen etkinliği · enerji ve hesap ödülü yok':'Diğer tek kişilik oyunlarla aynı enerji ve ödül kuralları · giriş 3 ⚡')+' · 12 kelime · Doğru +100 · Yanlış −40 · Seri ve hız bonusu':s.classroom?'100 saniye · İlk 12 golü atan kazanır · Gol +10 · Yanlış −5 · Süre dolarsa en çok golü atan kazanır':'12’şer şut · Her şuta 15 saniye · Gol +10 · Yanlış −5 · Enerji ve joker harcanmaz'}</p><div class="dm-cs-footer"><p data-status role="status" class="dm-cs-status"></p><button class="kg-primary" type="button" data-start>⚽ Maçı Başlat</button></div></div></div>`;
 const grade=root.querySelector('[data-grade]');grade.value=String(s.classNo);grade.onchange=()=>{s.classNo=Number(grade.value);fillUnits();};fillUnits();
 const setupClose=root.querySelector('[data-kg-setup-close]');if(setupClose)setupClose.onclick=close;
 if(Array.isArray(s.scope?.units)&&(!s.scope.classNo||Number(s.scope.classNo)===s.classNo)){
  const inputs=[...root.querySelectorAll('[data-units] input:not(:disabled)')];
  if(inputs.some(input=>s.scope.units.includes(Number(input.value)))){
   for(const input of inputs)input.checked=s.scope.units.includes(Number(input.value));
   root.querySelector('[data-units]').onchange();
  }
 }
 if(s.classroom&&Array.isArray(s.scope?.names)){
  root.querySelectorAll('[data-name]').forEach((input,i)=>{
   if(typeof s.scope.names[i]==='string')input.value=s.scope.names[i].slice(0,24);
  });
 }
 const teams=window.dmWordGoalTeams;
 s.teamPickers=[...root.querySelectorAll('[data-team-picker]')].map((host,i)=>{
  s.teams[i] ||= teams.savedTeam(s.owner,i);
  return teams.picker(host,solo?'Takımını seç':`${i+1}. oyuncunun takımı`,s.teams[i],team=>{
   s.teams[i]=team;
   teams.rememberTeam(s.owner,team,i);
   status('');
  });
 });
 root.querySelectorAll('[data-kg-mode]').forEach(button=>button.onclick=()=>{
  if(!s.starting&&s.mode!==button.dataset.kgMode)open(button.dataset.kgMode,{classNo:s.classNo,units:s.units.slice()});
 });
 root.querySelector('[data-start]').onclick=start;
}
async function start(){const s=session;if(!s||s.starting||s.phase!=='setup')return;
 if(!s.units.length)return status('En az bir ünite seç.');
 if(!s.teamPickers.every((_,i)=>s.teams[i]))return status(s.mode==='solo'?'Önce takımını seç.':'İki oyuncu da takımını seçmeli.');
 const bank=words((window.masterKelimeHavuzu||[]).filter(w=>Number(w.sinif)===s.classNo&&s.units.includes(Number(w.unite))));
 if(bank.length<4||new Set(bank.map(w=>norm(tr(w)))).size<4)return status('En az dört farklı kelime ve anlam içeren üniteler seç.');
 if(s.mode==='solo'&&s.units.some(u=>locked(s.classNo,u)))return status('Seçtiğin sınıf veya ünite henüz açık değil.');
 if(s.mode==='solo'&&!pupil())return status('Önce öğrenci hesabına giriş yap veya öğretmen modunu aç.');
 const button=root.querySelector('[data-start]');s.starting=true;button.disabled=true;s.teamPickers.forEach(picker=>picker.lock(true));status('Saha hazırlanıyor…');
 try{
  let selected;
  if(s.mode==='solo'){
   if(!practice()&&!window.dmOdevEnerjiMuaf?.()&&typeof window.genelEnerjiKalan==='number'&&window.genelEnerjiKalan<3){window.genelEnerjiBittiGoster?.();throw Error('Oynamak için 3 enerji gerekli.');}
   if(!window.OC||!window.dmVerifiedGames)throw Error('Oyun sistemi yükleniyor. Biraz sonra tekrar dene.');
   // Reuse the exact server-validated multiple-choice engine and its reward bucket.
   selected=OC.kelimeSec(PROTOCOL,bank,OC.SORU);
   const prior=window.dmSelectedIntro;window.dmSelectedIntro={key:PROTOCOL,classNo:s.classNo,units:s.units.slice()};
   try{OC.basla(PROTOCOL);}finally{window.dmSelectedIntro=prior;}
   s.runId=OC.aktif.runId;s.rewardScope={classNo:s.classNo,units:s.units.slice()};OC.aktif.rewardScope=s.rewardScope;
   if(!practice()){
    await window.dmVerifiedGames.start(PROTOCOL,s.runId,s.rewardScope,selected);
    if(session!==s||s.owner!==who())return;
    // Shared energy entry handles classroom exemptions and the existing free ticket.
    const energy=await window.genelEnerjiHarca(-3);
    if(energy&&(energy.ok===false||energy.status==='error'||Number(energy.eklenen)>-3))throw Error(energy.mesaj||'Enerji doğrulanamadı. Tekrar dene.');
   }
  }else selected=s.classroom?[[],[]]:decks(bank);
  if(session!==s||s.owner!==who())return;
  s.bank=bank;s.started=Date.now();s.phase='play';
  if(s.classroom){s.endsAt=s.started+CLASS_SECONDS*1000;s.questionQueue=shuffle(bank);}
  const lists=s.mode==='solo'?[selected]:selected;
  s.players=lists.map((list,i)=>({name:s.mode==='solo'?pupil():root.querySelector(`[data-name="${i}"]`).value.trim()||`${i+1}. Oyuncu`,words:list,index:0,correct:0,wrong:0,score:0,locked:false,finished:false}));
  play();
  s.preferences?.save({classNo:s.classNo,units:s.units,names:s.players.map(p=>p.name),soundOn});
  if(s.phase==='play')tick=setInterval(update,150);
 }catch(e){if(session===s){status(e.message);button.disabled=false;}}
 finally{if(session===s){s.starting=false;s.teamPickers.forEach(picker=>picker.lock(false));}}
}
const ballMarkup=()=>`<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="kgBallShade"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f3f5fb"/><stop offset="1" stop-color="#9caec6"/></radialGradient></defs><circle cx="60" cy="60" r="58" fill="url(#kgBallShade)" stroke="#d4e0eb" stroke-width="2"/><g fill="#153d78" stroke="#617eac" stroke-width="1.5"><path d="m49 3 22 0 9 17-20 13-20-13zM4 39l16-6 9 21-10 23L3 71zM100 33l16 6 1 32-16 6-10-23zM29 94l24 8 2 15-28-9-13-13zM67 102l24-8 15 1-13 13-28 9z"/></g><path d="m40 20-20 13m60-13 20 13M19 77l10 17m72-17-10 17M53 102l14 0" stroke="#bcc9d9" stroke-width="2" fill="none"/></svg>`;
function play(){root.querySelector('[data-pause]').hidden=false;root.classList.toggle('kg-duo',session.mode==='duo');root.querySelector('.kg-main').innerHTML=`<div class="kg-pitches">${session.players.map((p,i)=>`<section class="kg-player" data-player="${i}"><div class="kg-player-head"><b>${esc(p.name)}</b><strong data-score>0 PUAN</strong><span data-progress></span><span data-clock></span></div><div class="kg-pitch"><div class="kg-goal-targets">${[0,1,2,3].map(n=>`<button type="button" class="kg-target kg-target-${n}" data-target="${n}"></button>`).join('')}</div><div class="kg-goalkeeper" hidden>${keeperMarkup()}</div><div class="kg-ball">${ballMarkup()}<b lang="en" data-word></b></div><div class="kg-feedback" role="status" aria-live="polite"></div></div><div class="kg-help">Doğru anlamın olduğu köşeye dokun!</div></section>`).join('')}</div>`;
 session.players.forEach((p,i)=>{
  if(!session.classroom)window.dmWordGoalTeams.decoratePitch(root.querySelector(`[data-player="${i}"] .kg-pitch`),session.teams[i]);
  root.querySelectorAll(`[data-player="${i}"] [data-target]`).forEach(b=>b.onclick=()=>shoot(i,Number(b.dataset.target)));question(i);});update();
}
async function showClassroomAnswer(button,word){
 const caption=document.createElement('span');
 caption.className='kg-answer-caption';
 caption.textContent=tr(word);
 button.replaceChildren(caption);
 const pool=window.DMWordImagePool;
 try{
  const src=await pool?.resolve?.(en(word),tr(word),256)||await pool?.resolveTranslation?.(tr(word),256);
  if(!src||!caption.isConnected)return;
  const image=new Image();
  image.className='kg-answer-art';
  image.alt='';
  image.draggable=false;
  image.addEventListener('load',()=>{
   if(caption.isConnected)button.prepend(image);
  },{once:true});
  image.src=src;
 }catch{}
}
function question(i){const s=session,p=s.players[i],panel=root.querySelector(`[data-player="${i}"]`);
 if(s.classroom){
  if(Date.now()>=s.endsAt){finish('time');return;}
  p.words[p.index]=classroomWord(s,p);
  if(!p.words[p.index]){finish('questions');return;}
 }
 if(p.index>=p.words.length){p.finished=true;panel.querySelectorAll('[data-target]').forEach(b=>b.disabled=true);panel.querySelector('.kg-ball').hidden=true;panel.querySelector('.kg-feedback').textContent='🏁 Şutların tamamlandı!';if(s.players.every(x=>x.finished))finish();return;}
 const choices=answerWords(p.words[p.index],s.bank);
 p.options=choices.map(tr);p.locked=false;p.deadline=s.classroom?s.endsAt:Date.now()+15000;
 panel.querySelectorAll('[data-target]').forEach((b,n)=>{
  if(s.classroom)void showClassroomAnswer(b,choices[n]);
  else b.textContent=p.options[n];
  b.disabled=false;b.classList.remove('kg-correct','kg-wrong');
 });
 const ball=panel.querySelector('.kg-ball');ball.style.transform='';ball.classList.remove('kg-flying');ball.hidden=false;panel.querySelector('[data-word]').textContent=en(p.words[p.index]);panel.querySelector('.kg-feedback').textContent='';const keeper=panel.querySelector('.kg-goalkeeper');keeper.hidden=true;keeper.classList.remove('kg-diving');keeper.style.removeProperty('--kg-dive-x');keeper.style.removeProperty('--kg-dive-y');panel.querySelector('.kg-pitch').classList.remove('kg-goal');
 panel.querySelector('[data-progress]').textContent=s.classroom?`⚽ ${p.correct}/${CLASS_GOALS} gol`:`Şut ${p.index+1}/${p.words.length}`;
}
function shoot(i,n){const s=session,p=s?.players[i];if(!s||s.phase!=='play'||s.paused||!p||p.locked||p.finished||s.owner!==who())return;
 if(s.classroom&&Date.now()>=s.endsAt){finish('time');return;}
 p.locked=true;const word=p.words[p.index],answer=n===null?null:p.options[n],good=answer!==null&&norm(answer)===norm(tr(word));
 const panel=root.querySelector(`[data-player="${i}"]`),pitch=panel.querySelector('.kg-pitch'),ball=panel.querySelector('.kg-ball');
 // Unlock the audio context synchronously in the shot click gesture.
 if(good&&soundOn)goalSound(.55); // Schedule while the direct user tap still grants iOS audio permission.
 panel.querySelectorAll('[data-target]').forEach(b=>b.disabled=true);
 if(s.mode==='solo'){window.dmVerifiedGames.record(word,answer,s.runId);if(good){OC.dogru(1);p.correct++;}else{OC.yanlis(false);p.wrong++;window.dmWrongWords?.add(word);}p.score=OC.puan();}
 else{p.score+=good?10:-5;good?p.correct++:p.wrong++;}
 if(s.classroom&&p.correct>=CLASS_GOALS){finish('goals',i);return;}
 if(!good&&n!==null){
  const keeper=panel.querySelector('.kg-goalkeeper'),target=panel.querySelector(`[data-target="${n}"]`);
  const pitchRect=pitch.getBoundingClientRect(),t=target.getBoundingClientRect();
  const startX=pitchRect.width*.5,startY=pitchRect.height*.43;
  keeper.style.left=startX+'px';keeper.style.top=startY+'px';
  keeper.style.setProperty('--kg-dive-x',(t.left+t.width/2-pitchRect.left-startX)+'px');
  keeper.style.setProperty('--kg-dive-y',(t.top+t.height/2-pitchRect.top-startY)+'px');
  keeper.style.setProperty('--kg-dive-rotate',(n%2===0?'-28deg':'28deg'));
  keeper.hidden=false;keeper.classList.add('kg-diving');
 }
 if(n!==null){const target=panel.querySelector(`[data-target="${n}"]`),a=ball.getBoundingClientRect(),b=target.getBoundingClientRect();ball.classList.add('kg-flying');ball.style.transform=`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height/2-a.top-a.height/2}px) scale(.24) rotate(300deg)`;}
 later(()=>{
  if(session!==s||s.phase!=='play')return;
  if(!good)effect(false);pitch.classList.toggle('kg-goal',good);
  panel.querySelectorAll('[data-target]').forEach((b,j)=>{b.classList.toggle('kg-correct',norm(p.options[j])===norm(tr(word)));b.classList.toggle('kg-wrong',j===n&&!good);});
  
  panel.querySelector('[data-score]').textContent=p.score+' PUAN';
  panel.querySelector('.kg-feedback').textContent=good?(s.mode==='duo'?'GOOOL! +10':'GOOOL! ⚽'):(n===null?'Süre doldu! ':s.mode==='duo'?'Kurtarış! −5 · ':'Kurtarış! ')+en(word)+' = '+tr(word);
  later(()=>{if(session!==s||s.phase!=='play')return;p.index++;question(i);},good?750:1600);
 },550);
}
function update(){const s=session;if(!root||!s||s.phase!=='play')return;if(who()!==s.owner){close();return;}root.querySelector('[data-pause]').disabled=s.players.some(p=>p.locked&&!p.finished);if(s.paused)return;if(s.classroom&&Date.now()>=s.endsAt){finish('time');return;}s.players.forEach((p,i)=>{if(p.finished)return;const el=root.querySelector(`[data-player="${i}"] [data-clock]`);el.textContent=s.mode==='solo'?`⏱ ${Math.floor((Date.now()-s.started)/1000)} sn`:`⏱ ${Math.max(0,Math.ceil((p.deadline-Date.now())/1000))} sn`;if(!s.classroom&&s.mode==='duo'&&!p.locked&&Date.now()>=p.deadline)shoot(i,null);});}
function pause(){
 const s=session;
 if(!window.dmLocalGamePause||s?.phase!=='play'||s.paused||s.players.some(p=>p.locked&&!p.finished))return;
 s.paused=true;
 window.dmLocalGamePause(root,root.querySelector('.kg-main'),elapsed=>{
  s.paused=false;s.started+=elapsed;if(s.classroom)s.endsAt+=elapsed;
  for(const p of s.players)p.deadline+=elapsed;
  if(s.mode==='solo'&&OC.aktif?.oyun===PROTOCOL)OC.aktif.bas+=elapsed;
  update();
 });
}
function finish(reason,first){const s=session;if(!s||s.phase!=='play')return;s.phase='result';root.querySelector('[data-pause]').hidden=true;cleanup();
 if(s.mode==='solo'){
  const result=OC.sonlandir(PROTOCOL),p=s.players[0];
  window.genelSonucEkraniGoster({oyunAdi:'⚽ Kelime Golü',isim:p.name,...result,sureSaniye:result.sure,oyunKey:PROTOCOL,rewardScope:s.rewardScope,siralamaYok:practice()&&!window.dmTeacherPortalMode,devamFn:close,tekrarFn:()=>open('solo')});
  // The established word-choice leaderboard validates this same run and score.
  if(!practice()||window.dmTeacherPortalMode)saveScore(s,result).catch(()=>{});
 }else{
  const [a,b]=s.players;
  const aValue=s.classroom?a.correct:a.score,bValue=s.classroom?b.correct:b.score;
  const winner=reason==='goals'?s.players[first].name+' kazandı!':aValue===bValue?'Berabere!':(aValue>bValue?a.name:b.name)+' kazandı!';
  const summary=s.classroom?(reason==='goals'?'12 gole ulaşıldı!':reason==='time'?'100 saniye doldu. Sonucu gol sayıları belirledi.':'Soru havuzu kullanılamadı. Sonucu gol sayıları belirledi.'):' ';
  root.querySelector('.kg-main').innerHTML=`<div class="kg-results">${!s.classroom&&window.DMPapi?window.DMPapi.tag('alkis','kg-trophy'):'<div class="kg-trophy">🏆</div>'}<h3>${esc(winner)}</h3>${s.classroom?`<p>${esc(summary)}</p>`:''}<div class="kg-result-grid">${s.players.map(p=>`<article><h4>${esc(p.name)}</h4><strong>${p.score} puan</strong><p>${p.correct} gol · ${p.wrong} yanlış</p></article>`).join('')}</div><p>Enerji ve joker harcanmadı. Hesaplara XP veya altın yazılmaz.</p><button type="button" class="kg-primary" data-again>Rövanş ⚽</button><button type="button" data-done>Oyunlara dön</button></div>`;
  if(s.classroom) window.dmGuardClassroomResult?.(root);
  root.querySelector('[data-again]').onclick=()=>open('duo');root.querySelector('[data-done]').onclick=close;
 }
}
async function saveScore(s,result){
 const body={islem:'kelimeLiderlikKaydet',isim:s.owner,sinif:s.classNo+'. Sınıf',unite:s.units.join(',')+'. Ünite',runId:s.runId,puan:result.puan,dogru:result.dogru,yanlis:result.yanlis,suresaniye:result.sure,puanTemel:result.temelPuan,puanSurum:3};
 const r=await fetch(apiURL,{method:'POST',body:JSON.stringify(body)});const d=await r.json();if(!r.ok||d.status!=='success')return;
 if(who()!==s.owner)return;
 const list=await fetch(apiURL+'?islem=kelimeLiderlikTumunuGetir&sinif='+encodeURIComponent(body.sinif)+'&donem=hafta&puanSurum=3').then(x=>x.json());
 if(session===s&&who()===s.owner)window.genelSonucSiralamaCiz?.(Array.isArray(list)?list:list.liste||[],s.owner);
}
function mount(){const grid=document.querySelector('#tab-aktiviteler .az-grid2x2');if(!grid)return;
 for(const [id,mode] of [['kelimeGoluSolo','solo'],['kelimeGoluDuo','duo']])if(!document.getElementById(id)){const b=document.createElement('button');b.type='button';b.id=id;b.className='az-gcard';b.setAttribute('onclick',mode==='solo'?'kelimeGoluAc()':'kelimeGoluKapismaAc()');b.innerHTML='<span class="az-gcard-title">Kelime Golü</span>';grid.append(b);}
 window.dmGamesUI?.refresh?.();
}
window.kelimeGoluAc=()=>open('solo');window.kelimeGoluKapismaAc=()=>open('duo');
window.dmKelimeGolu={open,close};window.dmKelimeGoluCore=Object.freeze({words,options,decks,norm,classroomWord});
mount();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
})();
