import * as T from './vendor/three.module.min.js';
const $=id=>document.getElementById(id),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=T.MathUtils.lerp,ease=x=>1-Math.pow(1-clamp(x),3),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const teams=window.dmWordGoalTeams;
const embeddedScene=parent!==window&&new URLSearchParams(location.search).get('sahne')==='1';
if(embeddedScene)document.body.classList.add('embedded-scene');
const teamStorage='dm-word-goal-3d-kit';
let selectedTeam=null, manuallySelected=false;
let crowdBodies=[],clothMaterial;
const teamPicker=teams.picker($('team-picker'),'Takımını seç',null,team=>{
 manuallySelected=true;
 setTeam(team);
 tellParent('team-selected',{teamId:team.id});
});
function setTeam(team){
 selectedTeam=team;
 teamPicker.select(team);
 if(papi&&renderer.isWebGLRenderer) paintKit(papi.main,team);
 const color=new T.Color();
 for(const {mesh,count} of crowdBodies){
  for(let i=0;i<count;i++) mesh.setColorAt(i,color.set(i%3===0?team.accent:team.primary));
  mesh.instanceColor.needsUpdate=true;
 }
 if(clothMaterial){
  const previous=clothMaterial.map;
  clothMaterial.map=new T.TextureLoader().load(teams.flag(team));
  clothMaterial.map.colorSpace=T.SRGBColorSpace;
  previous?.dispose();
 }
 $('start').disabled=!loaded||statusBusy||requestBusy;
}
function restoreTeam(runId){
 try{
  const saved=JSON.parse(localStorage.getItem(teamStorage)||'null');
  const team=saved?.runId===runId&&teams.byId.get(saved.team);
  if(team&&team!==selectedTeam){setTeam(team);tellParent('team-restored',{teamId:team.id});}
 }catch{}
}
function saveTeam(runId){
 try{localStorage.setItem(teamStorage,JSON.stringify({runId,team:selectedTeam.id}));}catch{}
}
const W=8.1,H=3.6,GZ=-8.8,BZ=4.2,STARTZ=7.2;
let exitXp=0,exiting=false;
let goalTime=60,goalTick=0,goalRound=1,goalSecondsShown=-1,goalExpiry='';
const goalTimeKey=runId=>'dm-goal-round:'+runId;
function storeGoalTime(){
 if(!session)return;
 try{sessionStorage.setItem(goalTimeKey(session.runId),JSON.stringify({goals,time:goalTime}));}catch{}
}
function restoreGoalTime(){
 goalTime=60;goalTick=0;goalRound=Math.floor(goals/5)+1;goalSecondsShown=-1;goalExpiry='';
 try{
  const saved=JSON.parse(sessionStorage.getItem(goalTimeKey(session.runId)));
  if(saved?.goals===goals&&Number.isFinite(saved.time))goalTime=clamp(saved.time,0,60);
 }catch{}
}
function goalClock(now){
 if(embeddedScene||!running||mode!=='ready'||exiting){goalTick=0;return;}
 if(goalTick)goalTime=Math.max(0,goalTime-Math.max(0,now-goalTick)/1000);
 goalTick=now;
 const seconds=Math.ceil(goalTime);
 if(seconds!==goalSecondsShown){
  goalSecondsShown=seconds;
  const hud=$('goal-round');
  hud.hidden=false;hud.toggleAttribute('data-urgent',seconds<=10);
  $('goal-round-count').textContent='Tur '+goalRound+' · '+goals%5+'/5 gol';
  $('goal-round-time').textContent=seconds+' sn';
  storeGoalTime();
 }
 if(!seconds)void expireGoal();
}
async function expireGoal(){
 if(requestBusy||!session)return;
 const runId=session.runId;
 goalExpiry='Süre doldu. '+(5-goals%5)+' gol daha gerekiyordu.';
 mode='expired';requestBusy=true;storeGoalTime();
 $('targets').hidden=true;
 window.speechSynthesis?.cancel();
 try{
  apply(await request('finish',{runId}).catch(()=>request('finish',{runId})));
  try{sessionStorage.removeItem(goalTimeKey(runId));}catch{}
  menu('timeout');
 }catch{
  $('targets').hidden=false;
  $('hint').textContent='Süre doldu. Sonucu kaydetmek için bir seçeneğe dokun.';
  targets.forEach(button=>{button.disabled=false;});
 }finally{requestBusy=false;}
}
let runXp=0,remaining=0,limit=2,premium=false,serverSession=null,requestBusy=false,statusBusy=false,adAvailable=false,adBusy=false,adMessage='';
let sound=true,audio,renderer,scene,camera,papi,keeper,ball,net,goalLights,targets=[],words=[],question=null,shot=null,mode='menu',running=false,level=1,goals=0,progressGoals=0,used=0,best=0,session=null,loaded=false;
let positions=[[-1.8,2.1],[1.9,1.2]],crowdMeshes=[],flags=[],crowdMood=0,crowdUntil=0;
const random=(a,b)=>a+(b-a)*Math.random();
function randomTargets(){return [[random(-2.65,-2.2),random(1.75,2.18)],[random(2.2,2.65),random(1.75,2.18)]]}
const token=localStorage.getItem('ing_token')||'';
const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/word-goal-3d';
async function request(op,extra={}){if(!token||localStorage.getItem('ing_token')!==token)throw Error('Hesabına yeniden giriş yap.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({t:token,op,...extra}),signal:controller.signal});const d=await r.json();if(Number.isFinite(d.energy)&&d.energy>=0&&localStorage.getItem('ing_token')===token)tellParent('energy-state',{energy:d.energy});if(!r.ok||d.ok===false)throw Error(d.message||'Oyun hakkı doğrulanamadı.');return d}finally{clearTimeout(timer)}}
function apply(d){serverSession=d;runXp=Math.max(0,Number(d.runXp)||0);if(d.yo)tellParent('reward-state',{yo:d.yo});remaining=Number(d.remaining)||0;limit=Number(d.limit)||2;premium=d.premium===true;goals=Number(d.goals)||0;progressGoals=Number(d.totalGoals)||0;best=Number(d.best)||0;session=d.runId?{runId:d.runId,question:d.question}:null;if(session&&!selectedTeam)restoreTeam(session.runId);update()}
function update(){level=1+Math.floor(progressGoals/5);$('level').textContent=String(level).padStart(2,'0');$('goals').textContent=goals;$('rights').textContent=premium?'∞':remaining+'/'+limit;$('modal-rights').textContent=premium?'∞':remaining+' / '+limit;$('best').textContent=best;$('level-progress').style.width=(progressGoals%5*20)+'%'}
function normalizeQuestion(q){
 const positions=q.options.length===4?[[-2.65,2.62],[2.65,2.62],[-2.65,.96],[2.65,.96]]:randomTargets();
 return {...q,positions};
}
function tellParent(type,extra={}){if(parent!==window)parent.postMessage({channel:'dm-word-goal-3d',type,...extra},location.origin)}
function offerVisibility(){const exhausted=!!serverSession&&!premium&&!session&&remaining<=0;const offers=$('offers');offers.hidden=!exhausted;$('ad-play').hidden=false;$('ad-play').disabled=adBusy||!adAvailable;$('ad-status').textContent=adMessage||(!adAvailable?'Bu cihazda ödüllü reklam kullanılamıyor.':'')}
async function reloadStatus(){if(statusBusy||requestBusy||running)return;statusBusy=true;$('start').disabled=true;try{apply(await request('status'));menu(remaining<=0&&!session&&!premium?'limit':'menu')}catch(e){serverSession=null;$('rights').textContent='—';$('modal-rights').textContent='—';$('desc').textContent=e.message||'Bağlantı sorunu.';$('start').textContent='TEKRAR DENE';$('start').hidden=false;$('start').disabled=false;offerVisibility()}finally{statusBusy=false}}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.channel!=='dm-word-goal-3d')return;let d=e.data;if(d.type==='team-preference'&&!manuallySelected){
 const team=teams.byId.get(d.teamId);
 if(team&&team!==selectedTeam)setTeam(team);
}if(d.type==='capabilities'){adAvailable=d.ads===true;offerVisibility()}if(d.type==='ad-state'){adBusy=!!d.busy;adMessage=String(d.message||'');offerVisibility();if(d.ready&&!running)reloadStatus()}})
$('ad-play').onclick=()=>{if(!adBusy&&adAvailable){adBusy=true;adMessage='Reklam hakkı kontrol ediliyor…';offerVisibility();tellParent('ad')}};
$('plan-info').onclick=()=>tellParent('plans');
function requestExit(){
 if(exiting)return;if(!running&&!requestBusy)return tellParent('close',{xp:exitXp});
 const message=(premium?'':'Başlatılan oyun hakkı kullanılmıştır. ')+'Kayıtlı turundan daha sonra devam edebilirsin; onaylanan XP korunur.';
 const exit=async()=>{if(exiting)return;storeGoalTime();exiting=true;while(requestBusy)await new Promise(resolve=>setTimeout(resolve,50));if(shot?.result?.yo)tellParent('reward-state',{yo:shot.result.yo});tellParent('close',{xp:exitXp});};
 try{if(parent!==window&&typeof parent.dmConfirmGameExit==='function')return parent.dmConfirmGameExit({message,onExit:exit});}catch{}
 if(window.confirm(message))exit();
}
window.dmGoalExitRequest=requestExit;
$('exit-game').onclick=requestExit;$('back-games').onclick=requestExit;
if(embeddedScene)window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.channel!=='dm-word-goal-scene'||!loaded)return;
 const d=e.data;
 switch(d.type){
  case 'question': {
   const team=teams.byId.get(d.teamId);
   if(team&&team!==selectedTeam)setTeam(team);
   sound=d.sound===true;
   showQuestion(d);
   break;
  }
  case 'pause':
   if(mode==='ready'||mode==='paused'){
    mode=d.paused?'paused':'ready';
    targets.forEach(button=>{button.disabled=!!d.paused;});
    if(d.paused)window.speechSynthesis?.cancel();
   }
   break;
  case 'sound':
   sound=d.enabled===true;
   if(!sound){window.speechSynthesis?.cancel();stopCrowd();}
   break;
  case 'shot':
   if(d.pick>=0&&targets[d.pick])startShot(d.pick,d.correct,question);
   else {$('targets').hidden=true;mode='checking';}
   break;
 }
});
function showQuestion(q){
 q=normalizeQuestion(q);shot=null;question=q;positions=q.positions;
 $('word').textContent=q.en;
 $('hint').textContent='Kaledeki doğru anlamı seç';
 $('caption').textContent='5 gol = 1 seviye • Bir yanlışta tur biter';
 $('feedback').className='';
 const board=$('targets');
 board.hidden=false;
 targets=q.options.map((value,i)=>{
  const button=document.createElement('button');
  button.className='target';
  button.type='button';
  const optionLetter='ABCD'[i];
  button.setAttribute('aria-label',optionLetter+'. '+value);
  button.dataset.word=value;

  const rim=document.createElement('i');
  rim.className='crest-rim';
  rim.setAttribute('aria-hidden','true');
  const art=document.createElement('img');
  art.className='crest-art';
  art.alt='';
  art.decoding='async';
  rim.append(art);
  const letter=document.createElement('span');
  letter.className='crest-letter';
  letter.textContent=optionLetter;
  letter.setAttribute('aria-hidden','true');
  const text=document.createElement('span');
  text.className='target-label';
  text.textContent=value;
  const ballIcon=document.createElement('span');
  ballIcon.className='crest-ball';
  ballIcon.textContent='⚽';
  ballIcon.setAttribute('aria-hidden','true');
  button.append(rim,letter,text,ballIcon);
  button.addEventListener('click',()=>choose(i));

  art.addEventListener('load',()=>{
   if(question!==q||!button.isConnected)return;
   button.classList.add('has-art');
   fitTarget(button,parseFloat(button.style.width));
  },{once:true});
  // Both answer options contain only a Turkish caption.
  window.DMWordImagePool?.resolveTranslation?.(value,256).then(path=>{
   if(path&&question===q&&button.isConnected)art.src=new URL(path,new URL('../',document.baseURI)).href;
  }).catch(()=>{});
  return button;
 });
 board.replaceChildren(...targets);
 updateProjection();update();mode='ready';resetPose();if(!embeddedScene)speak();
}
async function start(){
 if(!loaded||running||requestBusy||statusBusy)return;
 if(!serverSession){await reloadStatus();return;}
 if(!selectedTeam)return;
 requestBusy=true;teamPicker.lock(true);$('start').disabled=true;
 if(sound)primeCrowd();
 try{
  if(!session&&remaining<=0&&!premium){
   apply(await request('status'));
   if(!session&&remaining<=0&&!premium){menu('limit');return;}
  }
  apply(await request('start'));
  if(!session?.question)throw Error('Tur hazırlanamadı.');
  saveTeam(session.runId);
  restoreGoalTime();running=true;$('overlay').hidden=true;showQuestion(session.question);cue('whistle');
 }catch(e){
  $('desc').textContent=e.message||'Tekrar dene.';$('start').textContent='TEKRAR DENE';$('start').hidden=false;$('start').disabled=false;
 }finally{requestBusy=false;teamPicker.lock(false);}
}
function menu(kind='menu',q=null){
running=false;mode='menu';$('goal-round').hidden=true;$('targets').hidden=true;$('targets').replaceChildren();targets=[];$('overlay').hidden=false;
const result=kind==='wrong'||kind==='timeout';$('overlay').querySelector('.modal').classList.toggle('is-result',result);$('overlay').querySelector('.modal').scrollTop=0;
$('badge').textContent=result?'🏆':'⚽';$('eyebrow').textContent='KELİME GOLÜ • STADYUM';$('title').innerHTML=result?(kind==='timeout'?'Süre doldu!':'Maç tamamlandı!'):kind==='limit'?'Bugünlük bu kadar!':'Papi ile<br>gole koş!';
$('desc').textContent=result?(goals>0?'Harika oynadın, Papi!':'Bir sonraki maçta tekrar deneyebilirsin, Papi!'):kind==='limit'?'Bugünkü oyun haklarını kullandın. Haklar yarın yenilenir.':'Kale içindeki doğru anlamı seç. Papi koşsun, şut çeksin ve kaleciyi geçsin!';
$('intro-stats').hidden=result;$('result-stats').hidden=!result;$('back-games').hidden=!result;
$('correct-count').textContent=goals;$('result-goals').textContent=goals;$('result-xp').textContent='+'+runXp+' XP';
$('start').textContent=session?'TURA DEVAM ET':result?'TEKRAR OYNA':'MAÇA BAŞLA';$('start').hidden=!session&&remaining<=0&&!premium;$('team-picker').hidden=$('start').hidden;$('start').disabled=!loaded||!selectedTeam;
$('minor').textContent=result?(kind==='timeout'?goalExpiry:q?q.en+' = '+q.tr:'Seviye ilerlemen korunur.'):'Her 5 golde bir seviye. Yanlış cevapta tur sona erer.';offerVisibility();update();
if(result&&!embeddedScene&&window.dmGameResult&&!window.dmGameResult.isTeacherMode()){
 $('overlay').hidden=true;
 const canPlay=!!(session||remaining>0||premium);
 const canAd=!canPlay&&adAvailable&&!adBusy;
 window.dmGameResult.open({
  game:'goal',
  tag:'Tur '+goalRound,
  title:kind==='timeout'?'SÜRE DOLDU!':goals>=5?'GOOOOL ŞAMPİYONU!':goals>0?'HARİKA MAÇTI!':'BİR DAHAKİ SEFERE!',
  quote:kind==='timeout'?goalExpiry:q?(q.en+' = '+q.tr):'Seviye ilerlemen korunur.',
  stats:[
   {icon:'⚽',value:goals,label:'Atılan Gol'},
   {icon:'🏆',value:'Sv. '+level,label:'Seviye'},
   {icon:'🥇',value:best,label:'Rekor'}
  ],
  highlight:{
   icon:'🧤',
   title:goals>=best&&goals>0?'Yeni Kişisel Rekor!':'Stadyum Performansı',
   desc:'Her 5 golde yeni seviyeye çıkarsın!'
  },
  rewards:{xp:runXp},
  primaryLabel:'⚽ Tekrar Oyna',
  onPrimary:canPlay?()=>start():null,
  extraLabel:'🎬 Reklam İzle (+1 Hak)',
  onExtra:canAd?()=>$('ad-play').click():null,
  closeLabel:'Oyunlara Dön',
  onClose:()=>tellParent('close')
 });
}}
function cue(kind){if(!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let t=audio.currentTime;if(kind==='kick'||kind==='save'){let n=audio.createBuffer(1,Math.round(audio.sampleRate*.10),audio.sampleRate),a=n.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/a.length*6);let source=audio.createBufferSource(),f=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=n;f.type='lowpass';f.frequency.value=kind==='kick'?500:270;gain.gain.value=.45;source.connect(f).connect(gain).connect(audio.destination);source.start()}else{let notes=kind==='goal'?[523,659,784,1047]:[1100,1500];notes.forEach((hz,i)=>{let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=hz;o.type=kind==='goal'?'triangle':'sine';let z=t+i*.09;g.gain.setValueAtTime(.001,z);g.gain.exponentialRampToValueAtTime(.06,z+.02);g.gain.exponentialRampToValueAtTime(.001,z+.18);o.connect(g).connect(audio.destination);o.start(z);o.stop(z+.19)})}}catch{}}
const crowdAudio={goal:new Audio('assets/crowd-goal.mp3'),save:new Audio('assets/crowd-save.mp3')},crowdBuffers={};let activeCrowd=null,crowdGain=null;
for(const x of Object.values(crowdAudio)){x.preload='auto';x.volume=.68}
function primeCrowd(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});for(const name of ['goal','save'])if(!crowdBuffers[name]){crowdBuffers[name]=fetch('assets/crowd-'+name+'.mp3').then(r=>{if(!r.ok)throw Error('Crowd sound');return r.arrayBuffer()}).then(b=>audio.decodeAudioData(b)).catch(()=>null)}}catch{}}
function stopCrowd(){try{activeCrowd?.stop()}catch{}activeCrowd=null;for(const x of Object.values(crowdAudio)){x.pause();x.currentTime=0}}
function cheer(good){crowdMood=good?1:-1;crowdUntil=performance.now()+2200;if(!sound)return;stopCrowd();for(const x of Object.values(crowdAudio))x.volume=.68;primeCrowd();const name=good?'goal':'save';Promise.resolve(crowdBuffers[name]).then(buffer=>{if(!sound)return;if(buffer&&audio?.state==='running'){const src=audio.createBufferSource(),gain=audio.createGain();src.buffer=buffer;gain.gain.value=.58;src.connect(gain).connect(audio.destination);src.start();activeCrowd=src;crowdGain=gain}else crowdAudio[name].play().catch(()=>{})})}
function speak(){if(!question||!sound||!window.speechSynthesis)return;try{if(crowdGain&&audio){crowdGain.gain.setTargetAtTime(.22,audio.currentTime,.10)}for(const x of Object.values(crowdAudio))x.volume=.35;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(question.en);u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)}catch{}}
$('listen').onclick=speak;$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'◖))':'×';if(!sound){if(window.speechSynthesis)speechSynthesis.cancel();stopCrowd()}};$('start').onclick=start;
function tellSceneParent(type,extra={}){parent.postMessage({channel:'dm-word-goal-scene',type,...extra},location.origin);}
function choose(i){
 if(mode!=='ready'||!targets[i])return;
 if(!embeddedScene){shoot(i);return;}
 tellSceneParent('pick',{pick:i});
}
document.addEventListener('keydown',e=>{if(['1','2','3','4'].includes(e.key))choose(Number(e.key)-1)});
function startShot(i,correct,q,result){
 window.speechSynthesis?.cancel();
 targets.forEach((button,index)=>{button.disabled=true;button.classList.toggle('chosen',index===i);});
 if(sound)primeCrowd();
 mode='shot';$('hint').textContent='Papi şut için koşuyor…';
 shot={time:performance.now(),i,correct,q,result,hit:false,done:false,keeperX:keeper.root.position.x,ax:positions[i][0],ay:positions[i][1]};
}
async function shoot(i){if(mode==='expired'){await expireGoal();return;}if(!embeddedScene&&running&&mode==='ready'){goalClock(performance.now());if(!goalTime)return;}if(exiting||mode!=='ready'||!session||!question||!targets[i]||requestBusy)return;requestBusy=true;mode='checking';if(window.speechSynthesis)speechSynthesis.cancel();targets.forEach((b,k)=>{b.disabled=true;if(k===i)b.classList.add('chosen')});$('hint').textContent='Şut hazırlanıyor…';const q=question;try{const payload={questionId:q.id,pick:i};const result=await request('answer',payload).catch(()=>request('answer',payload));const correct=result.correct===true;if(correct)exitXp+=Math.max(0,(Number(result.runXp)||0)-runXp);startShot(i,correct,{...q,tr:result.answer},result)}catch(e){$('hint').textContent=e.message||'Bağlantı sorunu.';mode='ready';targets.forEach(b=>{b.disabled=false;b.classList.remove('chosen')})}finally{requestBusy=false}}
function feedback(text,good){$('feedback').textContent=text;$('feedback').className='show '+(good?'good':'bad')}
function resolve(){const s=shot;if(!s||s.done)return;s.done=true;if(embeddedScene){feedback(s.correct?'GOOOOL!':'KURTARIŞ!',s.correct);cheer(s.correct);cue(s.correct?'goal':'save');return;}apply(s.result);if(s.correct){feedback(progressGoals%5===0?'LEVEL '+(1+Math.floor(progressGoals/5))+'!':'GOOOOL!',true);cheer(true);cue('goal');$('hint').textContent='Harika şut!'}else{feedback('KURTARIŞ!',false);cheer(false);cue('save');$('hint').textContent=s.q.en+' = '+s.q.tr}}
function finishShot(){const s=shot;if(!s)return;shot=null;if(embeddedScene){mode='checking';resetPose();return;}if(s.correct&&session){
 if(goals%5===0){goalRound++;goalTime=60;goalSecondsShown=-1;}
 storeGoalTime();
 showQuestion(session.question);
 if(goals%5===0)$('hint').textContent='Tur tamamlandı! Sonraki tur başladı.';
 }else{menu('wrong',s.q);resetPose()}}
const mat=(color,roughness=.62,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
const sphere=new T.SphereGeometry(1,24,18),cube=new T.BoxGeometry(1,1,1);
const mesh=(geo,material,parent,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
const ell=(p,m,x,y,z,a,b,c)=>mesh(sphere,m,p,x,y,z,a,b,c);
const box=(p,m,x,y,z,a,b,c)=>mesh(cube,m,p,x,y,z,a,b,c);
function limb(parent,m,from,to,r1,r2=r1){const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a),part=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),18),m);part.position.copy(a.add(b).multiplyScalar(.5));part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());part.castShadow=part.receiveShadow=true;parent.add(part);return part;}
const IS_ANDROID=/Android/i.test(navigator.userAgent||''),IS_MOBILE=IS_ANDROID||/iPhone|iPad|iPod/i.test(navigator.userAgent||'')||(typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches),IS_LOW_END=IS_ANDROID&&((navigator.hardwareConcurrency||4)<=6||(navigator.deviceMemory||4)<=4);
const browserMode=window.dmPerf?.browserMode===true,lightRenderer=IS_LOW_END||browserMode;
function makeGround(){const c=document.createElement('canvas'),sz=IS_MOBILE||browserMode?256:512,strokes=IS_MOBILE||browserMode?5500:21000;c.width=c.height=sz;const ctx=c.getContext('2d');ctx.fillStyle='#408a45';ctx.fillRect(0,0,sz,sz);let seed=994;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let i=0;i<strokes;i++){let x=rnd()*sz,y=rnd()*sz,g=Math.floor(rnd()*30);ctx.strokeStyle='rgba('+ (33+g)+','+(99+g)+','+(44+g)+','+(.18+rnd()*.29)+')';ctx.lineWidth=.7+rnd();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rnd()-.5)*2,y+2+rnd()*5);ctx.stroke()}const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(20,24);tex.anisotropy=IS_MOBILE?1:Math.min(8,renderer.capabilities.getMaxAnisotropy());const ground=new T.Mesh(new T.PlaneGeometry(58,56),mat('#b7cfae',.96,{map:tex}));ground.rotation.x=-Math.PI/2;ground.position.z=3;ground.receiveShadow=true;scene.add(ground);const stripe=mat('#c2e0a7',.95,{transparent:true,opacity:.13,depthWrite:false});for(let i=-6;i<=6;i+=2){const m=mesh(new T.PlaneGeometry(55,4),stripe,scene,0,.012,i*4);m.rotation.x=-Math.PI/2;m.castShadow=false}
 const white=mat('#eefbea',.83);function line(x1,z1,x2,z2,width=.085){let g=box(scene,white,(x1+x2)/2,.026,(z1+z2)/2,width,.015,Math.hypot(x2-x1,z2-z1));g.rotation.y=Math.atan2(x2-x1,z2-z1);g.castShadow=false;}
 line(-25,GZ,25,GZ);line(-16,GZ,-16,8.8);line(16,GZ,16,8.8);line(-16,8.8,16,8.8);line(-9.6,GZ,-9.6,-2.3);line(9.6,GZ,9.6,-2.3);line(-9.6,-2.3,9.6,-2.3);
 const circle=mesh(new T.RingGeometry(.14,.23,36),white,scene,0,.034,BZ);circle.rotation.x=-Math.PI/2;circle.castShadow=false;let pts=[];for(let i=0;i<=64;i++){let a=Math.PI*i/64;pts.push(new T.Vector3(5.25*Math.cos(a),.04,8.8+5.25*Math.sin(a)))}scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xf5fff0})));
}
function stadium(){const concrete=mat('#243e52'),rail=mat('#7797a6',.36),dark=mat('#142a3c'),band=mat('#10756d',.5),back=mat('#39576a');box(scene,dark,0,1.6,-17,58,3.2,2);box(scene,band,0,2.8,-15.9,58,.45,.16);
 // Tiered bowl: 3 sides, rich alternating seats and thousands of small spectators.
 const colors=['#154559','#217c80','#3b7e9b','#446477','#d6b05d','#e7e2c8','#c85e5c'];let seed=8;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const seats=[],people=[];
 for(let row=0;row<9;row++){let y=1.1+row*.66,z=-17-row*.89;box(scene,concrete,0,y-.25,z,61,.58,1.1);box(scene,back,0,y+.05,z-.42,61,.12,.11);for(let x=-28;x<29;x+=.67){if(Math.abs(x)%8<.62)continue;seats.push([x,y+.16,z,colors[(row+Math.floor((x+30)/7))%4]]);if(rnd()<.77)people.push([x,y+.60,z+.11,colors[Math.floor(rnd()*colors.length)]])}
 for(let side of [-1,1]){const xx=side*(25.8+row*.8);box(scene,concrete,xx,y-.25,5,1.1,.58,43);for(let zz=-15;zz<25;zz+=.73){if(Math.abs(zz)%8<.6)continue;seats.push([xx,y+.16,zz,colors[row%4]]);if(rnd()<.7)people.push([xx,y+.60,zz,colors[Math.floor(rnd()*colors.length)]])}}}
 const dummy=new T.Object3D();function instances(list,geo,sc){const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.8}),list.length);list.forEach(([x,y,z,c],i)=>{dummy.position.set(x,y,z);dummy.scale.set(...sc);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(c))});scene.add(m);return m;}
 instances(seats,cube,[.53,.30,.43]);const crowdGeo=new T.SphereGeometry(1,7,5);const crowd=browserMode?people.filter((p,i)=>i%2===0):people;const animated=crowd.filter((p,i)=>i%7===0),still=crowd.filter((p,i)=>i%7!==0);const stillBodies=instances(still,crowdGeo,[.22,.34,.22]);instances(still.map(p=>[p[0],p[1]+.37,p[2],'#ca9a79']),crowdGeo,[.135,.15,.135]);const bodyInst=instances(animated,crowdGeo,[.22,.34,.22]),headInst=instances(animated,crowdGeo,[.135,.15,.135]);crowdBodies=[{mesh:stillBodies,count:still.length},{mesh:bodyInst,count:animated.length}];crowdMeshes.push({mesh:bodyInst,rows:animated,scale:[.22,.34,.22],offset:0},{mesh:headInst,rows:animated,scale:[.135,.15,.135],offset:.37});headInst.material=new T.MeshStandardMaterial({color:'#dcae83',roughness:.8});for(let j=0;j<animated.length;j++)headInst.setColorAt(j,new T.Color('#ffffff'));headInst.instanceColor.needsUpdate=true;
 const flagTexture=new T.TextureLoader().load('assets/papi-flag.png');flagTexture.colorSpace=T.SRGBColorSpace;clothMaterial=new T.MeshStandardMaterial({map:flagTexture,color:'#ffffff',roughness:.85,side:T.DoubleSide});const flagPole=mat('#ffffff',.4);for(const [x,y,z] of [[-6.7,3.5,-17.8],[6.5,3.5,-17.8],[-10,4.8,-20],[10.4,4.9,-20],[-3.5,5.7,-22],[3.9,5.6,-22],[-13,5.5,-21],[13,5.5,-21]]){const g=new T.Group();g.position.set(x,y,z);scene.add(g);limb(g,flagPole,[0,0,0],[0,1.9,0],.035);const geo=new T.PlaneGeometry(1.35,1.02,12,7);const f=mesh(geo,clothMaterial,g,.69,1.33,0);f.castShadow=false;flags.push({group:g,cloth:f,phase:rnd()*6.28});}

 box(scene,rail,0,7.55,-25.1,62,.12,.15);
 // stadium fascia and decorative signage
 const c=document.createElement('canvas');c.width=1024;c.height=128;let cx=c.getContext('2d');cx.fillStyle='#185e63';cx.fillRect(0,0,1024,128);cx.fillStyle='#f0f9da';cx.font='900 55px Arial';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('DİJİMEDU   •   KELİME GOLÜ',512,64);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;mesh(new T.PlaneGeometry(17,1.75),new T.MeshStandardMaterial({map:texture,emissive:'#234d49',emissiveIntensity:.26}),scene,0,3.05,-15.76);
 for(let x of [-23,23]){let z=-22;limb(scene,rail,[x,0,z],[x,13,z],.13,.09);box(scene,dark,x,13,z,4.2,1.8,.45);for(let ix=0;ix<6;ix++)for(let iy=0;iy<3;iy++)box(scene,mat('#ecfff8',.35,{emissive:'#d6ffea',emissiveIntensity:2}),x-1.68+ix*.67,12.46+iy*.53,z+.28,.52,.37,.10)}
}
function makeGoal(){let white=mat('#f5fcff',.27,{metalness:.09}),side=mat('#c8e2df',.38);let r=.075;limb(scene,white,[-W/2,0,GZ],[-W/2,H,GZ],r);limb(scene,white,[W/2,0,GZ],[W/2,H,GZ],r);limb(scene,white,[-W/2,H,GZ],[W/2,H,GZ],r);for(let x of [-W/2,W/2]){limb(scene,side,[x,H,GZ],[x,H-.16,GZ-1.9],.048);limb(scene,side,[x,H-.16,GZ-1.9],[x,0,GZ-2.35],.048);limb(scene,side,[x,0,GZ-2.35],[x,0,GZ],.045)}
 let group=new T.Group();let verts=[];const add=(a,b)=>verts.push(...a,...b);const backZ=y=>GZ-2.35+.45*y/H;let nx=42,ny=17;for(let i=0;i<=nx;i++){let x=-W/2+W*i/nx;add([x,0,backZ(0)],[x,H-.16,backZ(H)]);add([x,H,GZ],[x,H-.16,backZ(H)])}for(let j=0;j<=ny;j++){let y=j*(H-.16)/ny;add([-W/2,y,backZ(y)],[W/2,y,backZ(y)]);for(let x of [-W/2,W/2])add([x,y,GZ],[x,y,backZ(y)])}for(let k=0;k<=10;k++){let t=k/10,z=lerp(GZ,GZ-1.9,t);add([-W/2,H-.16*t,z],[W/2,H-.16*t,z]);for(let x of [-W/2,W/2])add([x,0,lerp(GZ,GZ-2.35,t)],[x,H-.16*t,z])}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));net=new T.LineSegments(g,new T.LineBasicMaterial({color:0xe6f9f5,transparent:true,opacity:.57}));scene.add(net);goalLights=[[0,0],[0,0]].map(([x,y])=>{let ring=mesh(new T.TorusGeometry(.29,.025,8,32),new T.MeshBasicMaterial({color:0xdef6a3,transparent:true,opacity:.73}),scene,x,y,GZ-.3);ring.visible=false;return ring});
}
function makeBall(){let g=new T.Group();let base=ell(g,mat('#f6f5e9',.45),0,0,0,.235,.235,.235);const ico=new T.IcosahedronGeometry(1,0);const arr=ico.attributes.position.array,points=[];for(let i=0;i<arr.length;i+=3){let v=new T.Vector3(arr[i],arr[i+1],arr[i+2]).normalize();if(!points.some(p=>p.distanceTo(v)<.01))points.push(v)}for(let v of points){let x=new T.Vector3(1,0,0);if(Math.abs(v.dot(x))>.9)x.set(0,1,0);x.cross(v).normalize();let y=v.clone().cross(x);let verts=[...v.clone().multiplyScalar(.237).toArray()];for(let k=0;k<=5;k++){let a=k*Math.PI*2/5,p=v.clone().multiplyScalar(.94).addScaledVector(x,Math.cos(a)*.34).addScaledVector(y,Math.sin(a)*.34).normalize().multiplyScalar(.237);verts.push(...p.toArray())}let triangles=[];for(let j=1;j<6;j++)triangles.push(0,j,j+1);let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setIndex(triangles);geom.computeVertexNormals();let patch=new T.Mesh(geom,mat('#203445',.4,{side:T.DoubleSide}));g.add(patch)}g.position.set(0,.235,BZ);scene.add(g);return g}
async function papiPart(name){let res=await fetch('assets/'+name+'.bin');if(!res.ok)throw Error('Papi model');let b=await res.arrayBuffer(),v=new DataView(b),pos=[],norms=[],colors=[],kit=[];for(let i=0;i<b.byteLength;i+=12){let x=v.getInt16(i,true)/1000,y=v.getInt16(i+2,true)/1000,z=v.getInt16(i+4,true)/1000;pos.push(x,z,-y);norms.push(v.getInt8(i+6)/127,v.getInt8(i+8)/127,-v.getInt8(i+7)/127);let c=new T.Color().setRGB(v.getUint8(i+9)/255,v.getUint8(i+10)/255,v.getUint8(i+11)/255,T.SRGBColorSpace);colors.push(c.r,c.g,c.b);
 // The original torso is a distinct material color in the packed model.
 if(name==='papi'&&v.getUint8(i+9)===231&&v.getUint8(i+10)===87&&v.getUint8(i+11)===67)kit.push(pos.length/3-1)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norms,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.52,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;m.userData.kit=kit;return m}
async function makePapi(){let root=new T.Group(),body=new T.Group();root.add(body);let [main,left,right]=await Promise.all(['papi','papiLeft','papiRight'].map(papiPart));body.add(main,left,right);root.rotation.y=Math.PI;root.scale.setScalar(1.19);scene.add(root);return {root,body,main,left,right}}
function paintKit(body,team){
 const {color,position}=body.geometry.attributes;
 const base=new T.Color(team.primary),trim=new T.Color(team.accent),shade=new T.Color();
 for(const vertex of body.userData.kit){
  const height=position.getY(vertex);
  const stripe=smooth((height-.59)/.075)*smooth((.82-height)/.075);
  shade.copy(base).lerp(trim,stripe);
  color.setXYZ(vertex,shade.r,shade.g,shade.b);
 }
 color.needsUpdate=true;
}
function makeKeeper(){let root=new T.Group(),body=new T.Group();root.add(body);const blue=mat('#1761b8',.68),blueDark=mat('#15457d'),trim=mat('#e6f5fd',.5),skin=mat('#d79a68',.64),hair=mat('#55341f',.82),white=mat('#f9f9ef'),glove=mat('#e4ebed',.48),shoe=mat('#e7f0e8',.5),black=mat('#253646',.45);
 // Tapered athletic torso and rounded kit.
 ell(body,blue,0,1.43,0,.34,.50,.215);ell(body,blueDark,0,1.04,0,.30,.20,.20);ell(body,skin,0,1.84,.01,.115,.16,.12);ell(body,trim,0,1.8,.015,.16,.06,.15);
 let head=new T.Group();head.position.set(0,2.10,0.01);body.add(head);ell(head,skin,0,0,0,.245,.29,.222);ell(head,hair,0,.13,-.027,.258,.21,.23);for(let k=0;k<7;k++)ell(head,hair,-.17+k*.054,.20+.025*Math.sin(k),.107,.075,.070,.10);for(let side of [-1,1]){ell(head,skin,side*.25,0,.008,.047,.078,.055);ell(head,white,side*.088,.015,.199,.063,.049,.026);ell(head,black,side*.088,.015,.222,.026,.029,.012);ell(head,hair,side*.09,.078,.198,.071,.016,.018)}ell(head,skin,0,-.04,.226,.045,.055,.045);ell(head,mat('#743e32'),0,-.112,.193,.075,.022,.017);
 let arms=[],legs=[];for(let side of [-1,1]){
 const arm=new T.Group();arm.position.set(side*.33,1.66,0);body.add(arm);
 ell(arm,blue,side*.105,-.075,0,.17,.17,.15);limb(arm,blue,[0,0,0],[side*.22,-.14,0],.13,.115);ell(arm,trim,side*.24,-.155,0,.13,.07,.13);limb(arm,skin,[side*.26,-.16,0],[side*.44,-.20,.08],.104,.092);ell(arm,glove,side*.53,-.17,.135,.115,.14,.084);ell(arm,glove,side*.45,-.13,.17,.068,.10,.06);for(let j=0;j<4;j++)ell(arm,glove,side*(.50+j*.044),-.055-j*.013,.13,.033,.074,.04);arms.push(arm);
 let leg=new T.Group();leg.position.set(side*.15,1.02,0);body.add(leg);limb(leg,blueDark,[0,0,0],[side*.09,-.36,.02],.145,.12);ell(leg,skin,side*.1,-.42,.014,.12,.14,.12);limb(leg,blue,[side*.10,-.43,.01],[side*.13,-.85,.04],.105,.081);ell(leg,trim,side*.12,-.58,.028,.105,.035,.105);ell(leg,shoe,side*.13,-.91,.115,.12,.086,.23);legs.push(leg)}
 root.position.set(0,0,GZ+.48);root.scale.setScalar(1.13);scene.add(root);return {root,body,arms,legs,head}
}
function resetPose(){if(!papi)return;papi.root.position.set(-.8,0,STARTZ);papi.root.rotation.set(0,Math.PI,0);papi.body.position.y=0;papi.body.rotation.set(0,0,0);papi.left.position.set(0,0,0);papi.right.position.set(0,0,0);papi.left.rotation.set(0,0,0);papi.right.rotation.set(0,0,0);ball.position.set(0,.235,BZ);ball.rotation.set(0,0,0);keeper.root.position.set(0,0,GZ+.48);keeper.body.rotation.set(0,0,0);keeper.arms.forEach((a,i)=>a.rotation.set(0,0,i===0?-.2:.2));keeper.legs.forEach((a,i)=>a.rotation.set(0,0,i===0?-.07:.07));net.position.set(0,0,0);goalLights.forEach(x=>x.visible=false);}
// Fit complete words inside the crest and its narrower picture caption.
const measureTarget=document.createElement('canvas').getContext('2d');
function targetLayouts(value){const tokens=String(value).trim().split(/\s+/);let layouts=[];function visit(start,lines){if(start===tokens.length){layouts.push(lines);return}if(lines.length===4)return;for(let end=start+1;end<=tokens.length;end++)visit(end,[...lines,tokens.slice(start,end).join(' ')])}visit(0,[]);return layouts}
function fitTarget(button,size){
 const label=button.querySelector('.target-label'),value=button.dataset.word||label.textContent;
 const style=getComputedStyle(label),family=style.fontFamily,weight=style.fontWeight||'900';
 const hasArt=button.classList.contains('has-art');
 const maxHeight=size*(hasArt ? 0.24 : 0.43),maxWidth=size*(hasArt ? 0.67 : 0.76);
 const layouts=targetLayouts(value).filter(lines=>lines.length<=3);let fitted=null;
 for(let font=Math.min(26,size*(hasArt ? 0.155 : 0.218));font>=4;font-=.25){measureTarget.font=weight+' '+font+'px '+family;const lh=font*1.1;let best=null;
  for(const lines of layouts){if(lines.length*lh>maxHeight)continue;const widest=Math.max(...lines.map(line=>measureTarget.measureText(line).width));if(widest>maxWidth)continue;
   if(!best||lines.length<best.lines.length||lines.length===best.lines.length&&widest<best.widest)best={font,lh,lines,widest};
  }if(best){fitted=best;break}
 }
 if(!fitted){const font=Math.max(1,Math.min(4,maxWidth/(measureTarget.measureText(value).width||1)*4));fitted={font,lh:font*1.1,lines:[value]}}
 label.style.fontSize=fitted.font+'px';label.style.lineHeight=fitted.lh+'px';label.replaceChildren(...fitted.lines.map(line=>{const span=document.createElement('span');span.className='target-line';span.textContent=line;return span}));
 button.querySelector('.crest-letter').style.fontSize=Math.max(7,size*.13)+'px';button.querySelector('.crest-ball').style.fontSize=Math.max(7,size*.17)+'px';
}
function updateProjection(){if(!camera||!renderer)return;const w=$('scene').clientWidth,h=$('scene').clientHeight;const project=(x,y)=>new T.Vector3(x,y,GZ+.25).project(camera);const toPx=v=>[(v.x+1)*w*.5,(1-v.y)*h*.5];const top=toPx(project(0,H))[1],bottom=toPx(project(0,0))[1],left=toPx(project(-W/2,0))[0],right=toPx(project(W/2,0))[0];const goalHeight=bottom-top,goalWidth=right-left;const size=Math.round(Math.max(30,Math.min(158,goalHeight*(targets.length===4?.43:.81),goalWidth*.33,w*.34)));positions.forEach(([x,y],i)=>{const v=toPx(project(x,y)),b=targets[i];if(!b)return;const center=(left+right)/2,pad=size/2+3;const minX=i%2===0?left+pad:center+pad;const maxX=i%2===0?center-pad:right-pad;b.style.width=b.style.height=size+'px';b.style.left=clamp(v[0],minX,maxX)+'px';b.style.top=clamp(v[1],top+pad,bottom-pad)+'px';fitTarget(b,size)});}
function resize(){let w=$('scene').clientWidth,h=$('scene').clientHeight;camera.aspect=w/h;camera.fov=Math.max(32,2*Math.atan(8.85/(2*26.4*camera.aspect))*180/Math.PI);camera.position.set(0,3.15,17.6);camera.lookAt(0,2.25,-3.9);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);if(browserMode){const ratio=window.dmPerf.gameDpr(w,h,1);if(renderer.getPixelRatio?.()!==ratio)renderer.setPixelRatio(ratio);}renderer.setSize(w,h,false);updateProjection()}
const crowdDummy=new T.Object3D();let lastCrowd=0;function animateCrowd(ms){if(ms-lastCrowd<(IS_MOBILE?120:67))return;lastCrowd=ms;const t=ms/1000,mood=ms<crowdUntil?crowdMood:0,amp=mood===1?.24:mood===-1?.045:.085;for(const {mesh,rows,scale,offset} of crowdMeshes){rows.forEach(([x,y,z],i)=>{const phase=t*(mood===1?8:3.3)+i*.81;crowdDummy.position.set(x+Math.sin(phase)*.035,y+offset+Math.abs(Math.sin(phase))*amp,z);crowdDummy.scale.set(...scale);crowdDummy.rotation.set(0,0,Math.sin(phase)*.10);crowdDummy.updateMatrix();mesh.setMatrixAt(i,crowdDummy.matrix)});mesh.instanceMatrix.needsUpdate=true}for(const {group,cloth,phase} of flags){group.rotation.z=Math.sin(t*2.8+phase)*(mood===1?.35:.15);if(!IS_LOW_END){const a=cloth.geometry.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i)+.675;a.setZ(i,Math.sin(x*6-t*5+phase)*.22*x/.675)}a.needsUpdate=true;if(!IS_MOBILE)cloth.geometry.computeVertexNormals()}}}
let animationFrame=0;
function startDrawing(){if(loaded&&!document.hidden&&!animationFrame)animationFrame=requestAnimationFrame(animation);}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){goalTick=0;storeGoalTime();cancelAnimationFrame(animationFrame);animationFrame=0;}
 else startDrawing();
});
function animation(ms){animationFrame=0;if(!loaded||document.hidden)return;startDrawing();goalClock(ms);const t=ms*.001;if(!browserMode)animateCrowd(ms);if(!shot){keeper.root.position.x=Math.sin(t*(embeddedScene?1.9:Math.min(3.9,1.9+(goalRound-1)*.25)))*.74;keeper.body.position.y=.025*Math.sin(t*6);keeper.arms[0].rotation.z=-.14+.12*Math.sin(t*3);keeper.arms[1].rotation.z=.14-.12*Math.sin(t*3);if(mode==='ready'||mode==='menu')papi.body.position.y=.025*Math.sin(t*4)}else{const s=shot,elapsed=(ms-s.time)/1000;
 const run=clamp(elapsed/1.02);const p=smooth(run);papi.root.position.set(lerp(-.8,-.20,p),0,lerp(STARTZ,BZ+.48,p));papi.root.rotation.y=Math.PI-.12*(1-p);let stride=elapsed*19;
 if(elapsed<1.02){papi.body.position.y=Math.abs(Math.sin(stride))*.11;papi.body.rotation.x=-.14;papi.left.position.set(0,Math.max(0,Math.sin(stride))*.14,Math.sin(stride)*.22);papi.right.position.set(0,Math.max(0,-Math.sin(stride))*.14,-Math.sin(stride)*.22)}else{let k=clamp((elapsed-1.02)/.42);papi.body.position.y=Math.sin(k*Math.PI)*.13;papi.body.rotation.x=-.14+Math.sin(k*Math.PI)*.30;papi.left.position.set(0,.04,0);papi.right.position.set(0,.13*Math.sin(k*Math.PI),-.52*Math.sin(k*Math.PI));papi.right.rotation.x=-.75*Math.sin(k*Math.PI);papi.root.position.z=BZ+.48-.34*k}
 if(elapsed>=1.13&&!s.hit){s.hit=true;$('targets').hidden=true;cue('kick');$('hint').textContent='Şut!'}
 const flight=clamp((elapsed-1.13)/.72),dive=clamp((elapsed-1.24)/.66),dir=Math.sign(s.ax);const catchX=s.correct?s.ax*.68:s.ax;let catchY=s.correct?Math.max(.15,s.ay-.45):s.ay;let jump=Math.max(0,catchY-1.45);keeper.root.position.x=lerp(s.keeperX,catchX*.74,ease(dive));keeper.root.position.y=jump*Math.sin(dive*Math.PI*.72)*.9;keeper.body.rotation.z=-dir*(s.correct?.74:.92)*smooth(dive);keeper.body.position.y=.015;keeper.arms[0].rotation.z=dir<0?-.85*ease(dive):.12;keeper.arms[1].rotation.z=dir>0?.85*ease(dive):-.12;keeper.legs[0].rotation.x=.25*dive;keeper.legs[1].rotation.x=-.35*dive;
 if(elapsed>=1.13){ball.position.set(lerp(0,s.ax,flight),lerp(.235,s.ay,flight)+.44*Math.sin(Math.PI*flight),lerp(BZ,GZ+(s.correct?-1.1:.52),flight));ball.rotation.x=flight*12;ball.rotation.z=flight*-dir*5}
 if(elapsed>=1.85){const aft=clamp((elapsed-1.85)/.55);if(s.correct){ball.position.y=lerp(s.ay,.23,ease(aft));ball.position.z=GZ-1.2-.4*aft;net.position.z=-.17*Math.sin(aft*Math.PI*4)*Math.exp(-aft*2)}else{ball.position.set(s.ax,s.ay,GZ+.52);keeper.root.position.y=jump*(1-aft)*.8;keeper.body.rotation.z=dir*-.92}if(!s.done)resolve()}
 if(elapsed>=2.62)finishShot();
 }
 renderer.render(scene,camera);
}
async function makeFallback(){
 const root=$('scene'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');root.append(canvas);
 const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src='assets/'+src});
 const [stadium,sheet,papiBack,papiRun0,papiRun1,flagIcon]=await Promise.all(['stadium.webp','goal-sprites.png','papi-4.webp','papi-4-0.webp','papi-4-1.webp','papi-flag.png'].map(load));
 // Re-use the original stadium's empty net area behind the independently animated goalkeeper.
 const clean=document.createElement('canvas');clean.width=1536;clean.height=1024;let cc=clean.getContext('2d');cc.drawImage(stadium,0,0);cc.drawImage(stadium,325,390,300,315,625,390,300,315);
 
 let width=1,height=1,dpr=1,background=null,backgroundKey='',stadiumRect=null;const fans=[];for(let i=0;i<65;i++){const x=40+i*22.6,y=180+Math.sin(i*.77)*14;fans.push({x,y,phase:i*1.23,color:['#e8c264','#338cc5','#d85b4b','#f4e2b7'][i%4]})}
 const baseSprites=[papiBack,papiRun1,papiRun0];
 let teamSprites=baseSprites,kitTeam=null,selectedFlag=null;
 function applyCanvasKit(){
  if(!selectedTeam||kitTeam===selectedTeam)return;
  kitTeam=selectedTeam;
  teamSprites=baseSprites.map(sprite=>teams.tintSprite(sprite,kitTeam));
  selectedFlag=new Image();
  selectedFlag.src=teams.flag(kitTeam);
 }
 const point=(x,y,z)=>{let p=new T.Vector3(x,y,z).project(camera);return [(p.x+1)*width/2,(1-p.y)*height/2]};
 function groundShadow(x,y,w,h){ctx.save();ctx.fillStyle='rgba(0,28,24,.24)';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();ctx.restore()}
 function drawBackground(){let [left,top]=point(-W/2,H,GZ),[right,bottom]=point(W/2,0,GZ);let gx=right-left,gy=bottom-top;const sx=gx/1354,sy=gy/467,imgX=left-79*sx,imgY=top-228*sy,imgW=1536*sx,imgH=1024*sy;stadiumRect={imgX,imgY,sx,sy};
   // Stretch only the distant crowd/sky and near-field grass, not the goal itself.
   const c=document.createElement('canvas');c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);let g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
   g.fillStyle='#9ac7d4';g.fillRect(0,0,width,height);let topY=Math.max(0,imgY);
   if(imgY>0){const sky=g.createLinearGradient(0,0,0,imgY);sky.addColorStop(0,'#3a7cb3');sky.addColorStop(1,'#7bb5e8');g.fillStyle=sky;g.fillRect(0,0,width,imgY+2);}
   g.drawImage(clean,0,0,1536,1024,imgX,imgY,imgW,imgH);
   if(imgX>0){g.drawImage(clean,0,0,80,1024,0,imgY,imgX+1,imgH);g.drawImage(clean,1456,0,80,1024,imgX+imgW-1,imgY,Math.max(1,width-imgX-imgW+1),imgH)}
   let end=imgY+imgH;if(end<height)g.drawImage(stadium,0,821,1536,203,0,end-1,width,height-end+1);
   // Perspective grass stripe and penalty spot on the foreground.
   const [bx,by]=point(0,.015,BZ);g.fillStyle='rgba(253,255,244,.9)';g.beginPath();g.ellipse(bx,by,Math.max(3,width*.014),Math.max(1,width*.005),0,0,6.283);g.fill();
   return c;
 }
 return {domElement:canvas,capabilities:{getMaxAnisotropy:()=>1},setPixelRatio(v){dpr=Math.min(v,1.5)},setSize(w,h){width=w;height=h;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);background=null},shadowMap:{},render(){
   applyCanvasKit();
   if(!background||backgroundKey!==width+'x'+height){background=drawBackground();backgroundKey=width+'x'+height}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.drawImage(background,0,0,width,height);
   if(!browserMode&&stadiumRect){const {imgX,imgY,sx,sy}=stadiumRect,t=performance.now()*.001,mood=performance.now()<crowdUntil?crowdMood:0;const speed=mood===1?8:3,amp=mood===1?7:mood===-1?1.4:3.4;
    for(const [i,f] of fans.entries()){const fanColor=kitTeam?(i%3===0?kitTeam.accent:kitTeam.primary):f.color;const fx=imgX+f.x*sx,fy=imgY+f.y*sy+Math.sin(t*speed+f.phase)*amp*sy,sz=Math.max(1.5,6*sx);ctx.fillStyle=fanColor;ctx.beginPath();ctx.ellipse(fx,fy+sz,sz*.83,sz*1.23,0,0,6.283);ctx.fill();ctx.fillStyle='#d8ac86';ctx.beginPath();ctx.arc(fx,fy-sz*.3,sz*.55,0,6.283);ctx.fill();ctx.strokeStyle=fanColor;ctx.lineWidth=Math.max(1,2.2*sx);for(let d of [-1,1]){ctx.beginPath();ctx.moveTo(fx+d*sz*.4,fy+sz*.6);ctx.lineTo(fx+d*sz*1.22,fy-sz*(mood===1?.9:.38)+Math.sin(t*speed+f.phase+d)*sz*.6);ctx.stroke()}}
    for(let i=0;i<7;i++){let fx=imgX+(100+i*224)*sx,fy=imgY+(215+Math.sin(i*1.55)*18)*sy,fw=Math.max(18,100*sx),fh=fw*.71,angle=Math.sin(t*(mood===1?5:2.6)+i*1.24)*(mood===1?.31:.14);ctx.save();ctx.translate(fx,fy);ctx.rotate(angle);ctx.strokeStyle='#eeeada';ctx.lineWidth=Math.max(1,sx*4);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-fh*1.55);ctx.stroke();ctx.fillStyle=kitTeam?kitTeam.primary:i%2?'#e9f7d9':'#e9edff';ctx.beginPath();ctx.moveTo(0,-fh*1.5);ctx.quadraticCurveTo(fw*.51,-fh*1.75+Math.sin(t*5+i)*fh*.16,fw,-fh*1.46);ctx.lineTo(fw,-fh*.62);ctx.quadraticCurveTo(fw*.49,-fh*.82+Math.sin(t*5+i)*fh*.16,0,-fh*.64);ctx.closePath();ctx.fill();ctx.save();ctx.clip();if(selectedFlag?.complete&&selectedFlag.naturalWidth)ctx.drawImage(selectedFlag,0,-fh*1.55,fw,fh);else if(!kitTeam)ctx.drawImage(flagIcon,fw*.25,-fh*1.44,fw*.51,fw*.51);ctx.restore();ctx.restore()}
   }
   let [kx,ky]=point(keeper.root.position.x,keeper.root.position.y,GZ+.48),[kx2,kt]=point(keeper.root.position.x,keeper.root.position.y+2.6,GZ+.48),kh=Math.max(26,ky-kt),kw=kh*.86;let dive=shot&&shot.hit,dir=shot?Math.sign(shot.ax):1;
   groundShadow(kx,point(keeper.root.position.x,0,GZ+.48)[1],kw*.34,kh*.035);
   if(dive){let d=clamp((performance.now()-shot.time-1240)/660);let w=kh*(1+.18*d),h=w*.68;ctx.save();ctx.translate(kx,ky-kh*.60);if(dir<0)ctx.scale(-1,1);ctx.rotate(-.15*d);ctx.drawImage(sheet,686,89,766,488,-w*.35,-h*.5,w,h);ctx.restore()}
   else{ctx.drawImage(sheet,65,3,610,709,kx-kw/2,ky-kh,kw,kh)}
   let [px,py]=point(papi.root.position.x,0,papi.root.position.z),[,pt]=point(papi.root.position.x,2.05,papi.root.position.z),ph=Math.max(32,py-pt),pw=ph;
   groundShadow(px,py,pw*.23,ph*.065);let step=shot&&!shot.hit,frame=step?1+(Math.floor((performance.now()-shot.time)/130)%2):0,sp=teamSprites[frame];ctx.save();ctx.translate(px,py-ph*.52-papi.body.position.y*ph*.34);ctx.rotate(shot&&shot.hit?-.14:0);ctx.drawImage(sp,-pw*.72,-ph*.78,pw*1.44,ph*1.44);ctx.restore();
   let [bx,by]=point(ball.position.x,ball.position.y,ball.position.z),[,bt]=point(ball.position.x,ball.position.y+.47,ball.position.z),diam=Math.max(9,by-bt),[sx,sy]=point(ball.position.x,.015,ball.position.z);groundShadow(sx,sy,diam*.49,diam*.13);ctx.save();ctx.translate(bx,by);ctx.rotate(ball.rotation.x*.3);ctx.drawImage(sheet,1472,3,691,712,-diam/2,-diam/2,diam,diam);ctx.restore();
   if(shot&&shot.done&&shot.correct){let [gx,gy]=point(shot.ax,shot.ay,GZ);ctx.strokeStyle='rgba(232,255,177,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(gx,gy,diam*1.7,0,Math.PI*2);ctx.stroke()}
 }};
}
async function init(){try{
 scene=new T.Scene();scene.background=new T.Color('#a4cbd2');scene.fog=new T.Fog('#a6c9ca',42,95);camera=new T.PerspectiveCamera(48,1,.1,130);let hasGL=false;try{const probe=document.createElement('canvas');const gl=probe.getContext('webgl2');hasGL=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}if(hasGL){try{renderer=new T.WebGLRenderer({antialias:!lightRenderer,alpha:false,powerPreference:'high-performance'})}catch{renderer=await makeFallback()}}else renderer=await makeFallback();if(!browserMode)renderer.setPixelRatio(Math.min(devicePixelRatio||1,IS_LOW_END?1:IS_MOBILE?1.25:1.75));renderer.shadowMap.enabled=!lightRenderer;renderer.shadowMap.type=IS_MOBILE?T.BasicShadowMap:T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;$('scene').append(renderer.domElement);
 scene.add(new T.HemisphereLight('#e2f8ff','#4d7652',2.0));const sun=new T.DirectionalLight('#fff0d0',3.0);sun.position.set(-12,21,8);sun.castShadow=!lightRenderer;const shRes=IS_MOBILE?512:1024;sun.shadow.mapSize.set(shRes,shRes);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;sun.shadow.normalBias=.025;scene.add(sun);const fill=new T.DirectionalLight('#c2e3ff',1.2);fill.position.set(10,8,-17);scene.add(fill);
 if(renderer.isWebGLRenderer){makeGround();stadium()}makeGoal();ball=makeBall();papi=await makePapi();keeper=makeKeeper();loaded=true;resetPose();resize();window.addEventListener('resize',resize);$('loading').hidden=true;startDrawing();if(embeddedScene)tellSceneParent('ready');else{tellParent('ready');await reloadStatus();}
 }catch(e){if(embeddedScene)tellSceneParent('error');console.error(e);$('loading').textContent='Stadyum açılamadı. Çıkış düğmesiyle oyunlara dönüp tekrar deneyebilirsin.'}}
init();
