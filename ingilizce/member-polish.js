/* Shared answer effects and coin artwork; no scoring or reward mutations. */
(()=>{'use strict';
let context,resuming,lastSound='',soundTurn=0;const played=new Set(),pendingAnswers=new Set();
const effectEnabled=()=>{if(window.dmSoundEnabled===false||window.dmSesAcik===false||window.dmSound?.enabled===false||document.hidden)return false;try{return localStorage.getItem('dm_sound_muted')!=='1';}catch{return true;}};
function prepareAnswerAudio(event){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return null;
  if(!context||context.state==='closed')context=new Audio();
  if(context.state!=='running'&&(!resuming||event?.isTrusted)){
   const attempt=Promise.resolve(context.resume()).catch(()=>{});
   resuming=attempt;
   void attempt.then(()=>{if(resuming===attempt)resuming=null;});
  }
  return context;
 }catch{return null;}
}
function whenAudioRuns(ctx,play,expired=()=>{}){
 const render=()=>{
  if(!effectEnabled())return false;
  try{return play();}catch{return false;}
 };
 if(ctx.state==='running'){
  const ok=render();
  if(!ok)expired();
  return ok;
 }
 if(!resuming){expired();return false;}
 let settled=false;
 const cleanup=()=>{
  settled=true;
  clearTimeout(timer);
  ctx.removeEventListener?.('statechange',check);
 };
 const check=()=>{
  if(settled||ctx.state!=='running')return;
  cleanup();
  if(!render())expired();
 };
 const timer=setTimeout(()=>{cleanup();expired();},900);
 ctx.addEventListener?.('statechange',check);
 void resuming.then(check);
 check();
 return true;
}
window.dmPrepareAnswerAudio=prepareAnswerAudio;
// Unlock in a real gesture before an asynchronous answer arrives (iOS/WebView).
document.addEventListener('pointerdown',prepareAnswerAudio,{capture:true,passive:true});
document.addEventListener('keydown',prepareAnswerAudio,{capture:true});
// Safari/WebView can require touchend or click rather than pointerdown to unlock.
document.addEventListener('touchend',prepareAnswerAudio,{capture:true,passive:true});
document.addEventListener('click',prepareAnswerAudio,{capture:true});
function restoreAnswerAudio(){
 if(context&&!document.hidden)prepareAnswerAudio({isTrusted:true});
}
document.addEventListener('visibilitychange',restoreAnswerAudio);
window.addEventListener('pageshow',restoreAnswerAudio);
window.addEventListener('focus',restoreAnswerAudio);
function playAnswer(correct,kind,options={}){
 if(typeof correct!=='boolean'||options.muted||options.silent||!effectEnabled())return false;
 const key=options.eventId?String(options.eventId):correct+':'+(kind||'answer');
 if(options.eventId?(played.has(key)||pendingAnswers.has(key)):lastSound===key)return false;
 const ctx=prepareAnswerAudio();if(!ctx)return false;
 if(options.eventId)pendingAnswers.add(key);
 else {lastSound=key;const turn=++soundTurn;queueMicrotask(()=>{if(turn===soundTurn)lastSound='';});}
 return whenAudioRuns(ctx,()=>{
  const now=ctx.currentTime+.01;
  const parkur=!!document.getElementById('dmStoryLesson');
  let frequencies=parkur ? [523,659,880] : [523,659,784];
  if(!correct)frequencies=parkur ? [310,196] : [220,155];
  else if(kind==='word')frequencies=[523,659,784,1047];
  else if(kind==='letter')frequencies=[880];
  frequencies.forEach((frequency,index)=>{
   const at=now+index*.082,oscillator=ctx.createOscillator(),gain=ctx.createGain();
   oscillator.type=correct?'sine':'triangle';oscillator.frequency.value=frequency;
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(parkur ? .14 : .06,at+.014);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.16);
   oscillator.connect(gain).connect(ctx.destination);
   oscillator.start(at);oscillator.stop(at+.18);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  });
  if(options.eventId){
   pendingAnswers.delete(key);
   if(played.size>=256)played.delete(played.values().next().value);
   played.add(key);
  }
  return true;
 },()=>{if(options.eventId)pendingAnswers.delete(key);});
}
// Small, original synthesized cues, using the same gesture-unlocked audio context.
const cues={
 answerTap:[[520,0,.055,'triangle']],
 energy:[[440,0,.12,'triangle'],[660,.09,.13,'sine'],[990,.18,.19,'sine']],
 daily:[[523,0,.13,'sine'],[659,.09,.14,'sine'],[784,.18,.14,'sine'],[1047,.27,.23,'triangle']],
 xp:[[523,0,.12,'sine'],[784,.08,.14,'sine'],[1047,.16,.20,'sine']],
 gold:[[1397,0,.12,'triangle'],[2093,.07,.11,'sine'],[1568,.13,.20,'triangle']],
 tap:[[660,0,.055,'sine']],
 matchmakingTick:[[740,0,.065,'sine']],
 matchmakingUrgent:[[940,0,.086,'triangle'],[1190,.09,.08,'sine']],
 raceAccept:[[330,0,.11,'triangle'],[495,.07,.13,'triangle'],[740,.18,.17,'sine']],
 raceInvite:[[392,0,.11,'triangle'],[587,.11,.10,'triangle'],[880,.22,.19,'sine']],
 duelInvite:[[659,0,.14,'sine'],[988,.10,.18,'triangle']],
 duelAccept:[[593,0,.10,'triangle'],[1379,0,.18,'triangle'],[2111,0,.21,'sine'],[946,.13,.17,'triangle']],
 duelStart:[[196,0,.18,'triangle'],[294,.14,.17,'triangle'],[392,.28,.34,'triangle'],[587,.28,.29,'sine']]
};
function playCue(kind){
 if(!effectEnabled()||!cues[kind])return false;
 const ctx=prepareAnswerAudio();
 if(!ctx||((kind==='raceInvite'||kind==='duelInvite'||kind==='matchmakingTick')&&ctx.state!=='running'))return false;
 return whenAudioRuns(ctx,()=>{const begin=ctx.currentTime+.01;for(const [freq,delay,length,type] of cues[kind]){
  const o=ctx.createOscillator(),g=ctx.createGain(),at=begin+delay;
  o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,at);
  g.gain.exponentialRampToValueAtTime(kind==='matchmakingTick'?.023:kind==='duelAccept'?.035:.05,at+.012);
  g.gain.exponentialRampToValueAtTime(.0001,at+length);
  o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+length+.02);
  o.onended=()=>{o.disconnect();g.disconnect();};
 }return true;});
}
function playRaceRev(){
 if(!effectEnabled())return false;
 const ctx=prepareAnswerAudio();
 if(!ctx)return false;
 try{
  const at=ctx.currentTime,engine=ctx.createOscillator(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
  engine.type='sawtooth';
  engine.frequency.setValueAtTime(48,at);
  engine.frequency.exponentialRampToValueAtTime(135,at+.32);
  engine.frequency.exponentialRampToValueAtTime(71,at+.57);
  filter.type='lowpass';
  filter.frequency.setValueAtTime(190,at);
  filter.frequency.exponentialRampToValueAtTime(640,at+.32);
  filter.frequency.exponentialRampToValueAtTime(230,at+.57);
  volume.gain.setValueAtTime(.0001,at);
  volume.gain.exponentialRampToValueAtTime(.10,at+.06);
  volume.gain.exponentialRampToValueAtTime(.065,at+.33);
  volume.gain.exponentialRampToValueAtTime(.0001,at+.58);
  engine.connect(filter).connect(volume).connect(ctx.destination);
  engine.onended=()=>{engine.disconnect();filter.disconnect();volume.disconnect();};
  engine.start(at);engine.stop(at+.59);
  return true;
 }catch{return false;}
}
window.dmAnswerAudio={enabled:effectEnabled,play:playAnswer,cue:playCue,raceRev:playRaceRev};
window.dmAnswerFeedback=function(correct,kind,options={}){if(typeof correct!=='boolean')return;window.dmLastAnswerCorrect=correct;try{navigator.vibrate?.(correct?[90,40,100]:[150,65,180]);}catch{}const el=document.createElement('div');el.className='dm-answer-flash'+(correct?'':' wrong');el.setAttribute('aria-hidden','true');document.body.append(el);setTimeout(()=>el.remove(),600);playAnswer(correct,kind,options);};
window.dmLetterFeedback=kind=>window.dmAnswerFeedback(kind!=='wrong',kind);
if(window.dmParentWorkspace)return;
// Games with their own confirmed-answer callback (Kelime Çarkı) own their sound.
// The two-player match has no local sound layer, so use its authoritative API result.
const transport=window.fetch;window.fetch=function(url,opt){let body;try{body=JSON.parse(opt?.body||'null');}catch{}const task=transport.apply(this,arguments);if(body?.islem==='oyunEslesmeCevap')task.then(r=>r.ok===false?null:r.clone().json()).then(d=>{if(d?.ok===false)return;const choice=d?.question?.choices?.[body.choice];const correct=typeof d?.last?.correct==='boolean'?d.last.correct:d?.answered===true&&d.index===body.index&&typeof choice==='string'&&typeof d.feedback==='string'?choice===d.feedback:null;if(typeof correct==='boolean')window.dmAnswerFeedback(correct,undefined,{eventId:'match:'+body.id+':'+body.index});}).catch(()=>{});return task;};
function install(){for(const [name,correct] of [['dogru',true],['yanlis',false]]){const old=window.OC?.[name];if(typeof old!=='function'||old.dmSharedFeedback)continue;const fn=function(){const result=old.apply(this,arguments);if(window.OC?.aktif?.oyun!=='bosluk'){const native=(window.dmNativeAnswerScopes||[]).some(check=>{try{return check();}catch{return false;}});window.dmAnswerFeedback(correct,undefined,{silent:native});}return result;};fn.dmSharedFeedback=true;fn.dmSelectedAudioWrapped=old.dmSelectedAudioWrapped;window.OC[name]=fn;}}
install();setInterval(install,1500);
function coins(root){if(!window.document||!root||root.nodeType!==1||root.closest('script,style,textarea,option'))return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())if(walker.currentNode.data.includes('🪙')&&!walker.currentNode.parentElement.closest('script,style,textarea,option'))nodes.push(walker.currentNode);for(const node of nodes){const fragment=document.createDocumentFragment(),parts=node.data.split('🪙');parts.forEach((part,i)=>{if(i){const image=document.createElement('img');image.className='dm-gold-icon';image.src='route-assets/coin.svg';image.alt='Altın';fragment.append(image);}fragment.append(document.createTextNode(part));});node.replaceWith(fragment);}}
function letterTitles(root){
 const selector='.dm-letter-word>strong:not([data-centered])';
 const titles=root.matches?.(selector)?[root]:root.querySelectorAll(selector);
 titles.forEach(el=>{el.dataset.centered='1';const match=el.textContent.match(/^(\d+)\.\s*(.*)$/);if(!match)return;el.textContent='';const number=document.createElement('span');number.className='dm-letter-number';number.textContent=match[1];const meaning=document.createElement('span');meaning.textContent=match[2];el.append(number,meaning);});}
letterTitles(document);
coins(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList')for(const node of m.addedNodes){if(node.nodeType===1&&node.isConnected){letterTitles(node);coins(node);}else if(node.nodeType===3&&node.data.includes('🪙'))coins(node.parentElement);}else if(m.target.data.includes('🪙'))coins(m.target.parentElement);}}).observe(document.body,{childList:true,subtree:true,characterData:true});
})();

/* Weekly goal counts all earned XP; view checkpoints contain no credentials. */
(()=>{'use strict';
if(window.dmParentWorkspace)return;
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
window.dmWeeklyXp=(state,now=Date.now())=>{const d=new Date(now+10800000);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);const first=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);const last=d.toISOString().slice(0,10);let xp=0;for(const [day,n] of Object.entries(state?.log||{}))if(day>=first&&day<last&&Number.isFinite(Number(n)))xp+=Math.max(0,Number(n));return Math.max(xp,Number(state?.lig?.xp)||0);};
const key='dm_view_checkpoint';let saved=null,restored=false;try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch{}
const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none';
function checkpoint(){if(!who()||!restored)return;const tab=[...document.querySelectorAll('.dc-fullscreen-overlay.active[id^="tab-"]')].find(visible);const story=document.getElementById('dmStoryLesson');const view={owner:who(),at:Date.now(),tab:tab?.id||'tab-dunya',friends:typeof maSekme==='undefined'?null:maSekme,chapter:story?Number(story.dataset.chapter):null,scrolls:{}};for(const el of document.querySelectorAll('.dc-fullscreen-overlay.active,#dmParkurScroll'))if(el.id)view.scrolls[el.id]=el.scrollTop;try{localStorage.setItem(key,JSON.stringify(view))}catch{}}
async function restore(){if(restored||!who()||!visible(document.getElementById('panel-alani'))||window.dmPapiTour?.active?.())return;restored=true;if(!saved||saved.owner!==who()||Date.now()-saved.at>1800000)return;const view=saved;saved=null;try{if(view.tab==='tab-ilerlemem')window.dmIlerlememAc?.();else if(view.tab==='tab-basarilarim')window.dmBasarilarimAc?.();else if(view.tab==='tab-dolabim')window.dmDolabimAc?.();else if(view.tab==='tab-sanaozel')window.sanaOzelTamEkranAc?.();else document.querySelector('#bottomNavMobile [data-ekran="'+view.tab+'"]')?.click();if(view.tab==='tab-meduakis'&&view.friends)window.maSekmeSec?.(view.friends);if(Number.isInteger(view.chapter)&&view.chapter>=0&&view.chapter<80)await window.dmStoryPath?.open(view.chapter,{started:true});for(const [id,top] of Object.entries(view.scrolls||{})){const e=document.getElementById(id);if(e)e.scrollTop=top;}document.dispatchEvent(new CustomEvent('dm:view-restored'));}catch(e){console.warn('Görünüm geri yüklenemedi',e);}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint();});window.addEventListener('pagehide',checkpoint);document.addEventListener('dm:story-close',checkpoint);document.addEventListener('dm:login',()=>setTimeout(restore,300));setInterval(()=>{if(!document.hidden){restore();checkpoint();}},5000);setTimeout(restore,1000);
const exit=window.cikisYap;if(typeof exit==='function')window.cikisYap=function(){try{localStorage.removeItem(key)}catch{}saved=null;restored=false;return exit.apply(this,arguments);};
window.dmViewCheckpoint={save:checkpoint,restore};
})();
