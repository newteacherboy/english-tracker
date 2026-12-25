'use strict';

const $ = id => document.getElementById(id);
const goal = 12;
const maxErrors = 2;
const levels = [...Array.from({length:8},(_,i)=>(i+1)+'. Sınıf'),'A1','A2','B1','B2'];
const racers = [
  {name:'Sen', silk:'#f37358', light:'#bf7749', dark:'#62361f'},
  {name:'MaviPapi', silk:'#2c9bb6', light:'#6f5143', dark:'#292324'},
  {name:'YıldızPapi', silk:'#ce8d21', light:'#e1af62', dark:'#9c5d33'},
  {name:'RüzgârPapi', silk:'#8765b9', light:'#a8a8a3', dark:'#52504d'}
].map(racer => ({...racer,progress:0,shown:0}));
const segments = Array.from({length:goal}, () => document.createElement('i'));
$('segments').append(...segments);

const host = window.frameElement;
const request = (action, fields={}) => {
  if (!host?.dmDortnalaRequest) return Promise.reject(Error('Oynamak için Diji Medu hesabından Oyunlar’ı aç.'));
  return host.dmDortnalaRequest({action,...fields});
};
const close = () => {
  if (host?.dmDortnalaClose) host.dmDortnalaClose();
  else location.assign('../');
};
if (host?.dataset.safeTop) document.documentElement.style.setProperty('--safe-top', 'max(env(safe-area-inset-top,0px), '+host.dataset.safeTop+')');
if (host?.dataset.sound === 'off') effects.set(false);

let pendingRun, latest, choicePending, pauseRequested;
let membership, offeredPlan;
let phase = 'intro';
let busy = false;
let paused = false;
let nextAt = 0;
let syncAt = 0;
let raceTime = 0;
let pauseStartedAt = 0;
let previous = performance.now();

function feedback(message, kind='') {
  $('feedback').textContent = message;
  $('feedback').dataset.kind = kind;
}
function updateLevel(index) {
  $('round').textContent = 'Tur ' + (index+1) + ' / ' + levels.length + ' · ' + levels[index];
}
function paintQuota(data) {
  if (!data) return;
  const remaining = data.limit===null ? Infinity : Math.max(0,data.limit-data.used);
  const quota = remaining===Infinity ? 'Bugün sınırsız yarış hakkın var.'
    : remaining ? 'Bugün ' + remaining + ' / ' + data.limit + ' yarış hakkın var.' : 'Bugünkü yarış hakların bitti.';
  $('quota').textContent = $('resultQuota').textContent = quota;
  const exhausted=data.plan==='free'&&remaining===0;
  $('start').disabled = $('again').disabled = !remaining&&!exhausted;
  for(const [id,label] of [['start','Yarışa başla'],['again','Tekrar yarış']]){$(id).textContent=exhausted?'🎬 Reklam İzle · 1 Hak Daha Oyna':label;$(id).dataset.ad=String(exhausted);}
  $('introPremium').hidden=$('resultPremium').hidden=!exhausted;
  $('retry').hidden = true;
  membership = data.plan;
  for (const plan of document.querySelectorAll('[data-plan]')) {
    plan.toggleAttribute('data-current',plan.dataset.plan===membership);
    if (plan instanceof HTMLButtonElement) plan.disabled = membership!=='free';
  }
}
async function loadStatus() {
  $('start').disabled = true;
  $('retry').hidden = true;
  $('quota').textContent = 'Günlük yarış hakların yükleniyor…';
  try {
    const data = await request('status');
    updateLevel(data.nextLevel);
    paintQuota(data);
  } catch (error) {
    $('quota').textContent = error.message;
    $('retry').hidden = !host?.dmDortnalaRequest;
  }
}
function positionRivals() {
  if (!latest?.rivals) return false;
  let finishReached = false;
  latest.rivals.forEach(([start,gap],index) => {
    const earned = Math.max(0,1+Math.floor((raceTime-start)/gap));
    racers[index+1].progress = Math.min(latest.wrong ? goal : goal-1,earned);
    finishReached ||= earned>=goal;
  });
  return finishReached;
}
function updateBoard() {
  const correct = racers[0].progress;
  $('count').textContent = correct + ' / ' + goal;
  $('missCount').textContent = (latest?.wrong||0) + ' / ' + maxErrors + ' hata';
  segments.forEach((segment,index) => segment.classList.toggle('filled',index<correct));
  const rank = 1 + racers.slice(1).filter(racer => racer.progress>correct).length;
  $('racePosition').textContent = phase==='intro' ? '4 yarışçı' : rank + '. sıra / 4';
}
function showQuestion() {
  if (phase!=='play' || !latest?.question) return;
  $('word').textContent = latest.question.word;
  $('answers').replaceChildren(...latest.question.choices.map((word,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    const key = document.createElement('b');
    key.setAttribute('aria-hidden','true');
    key.textContent = 'ABCD'[index];
    button.append(key,word);
    button.onclick = () => void submitAnswer(index);
    return button;
  }));
  feedback('');
}
function paintRound(data) {
  latest = data;
  raceTime = data.elapsed;
  racers[0].progress = data.correct;
  positionRivals();
  updateBoard();
}
async function beginRace() {
  if (busy || phase==='play') return;
  effects.unlock();
  pendingRun ||= crypto.randomUUID();
  busy = true;
  $('start').disabled = $('again').disabled = true;
  const notice = phase==='intro' ? $('quota') : $('resultQuota');
  notice.textContent = 'Yarış hazırlanıyor…';
  try {
    const data = await request('start',{run:pendingRun});
    pendingRun = null;
    busy = false;
    paintQuota(data);
    if (data.limited) return;
    racers.forEach(racer => {racer.progress=0;racer.shown=0;});
    phase = 'play';
    paused = false;
    nextAt = syncAt = 0;
    choicePending = null;
    $('intro').hidden = $('result').hidden = $('pauseSheet').hidden = true;
    $('console').inert = false;
    $('pause').disabled = false;
    updateLevel(data.level);
    paintRound(data);
    if (data.result) showResult(data);
    else showQuestion();
  } catch (error) {
    notice.textContent = error.message + ' Yeniden dene.';
    $('start').disabled = $('again').disabled = false;
  } finally { busy = false; }
}
function gradeChoices(previousQuestion, graded) {
  for (const [index,button] of [...$('answers').children].entries()) {
    if (previousQuestion.choices[index]===graded.answer) button.dataset.result='correct';
    else if (index===graded.choice) button.dataset.result='wrong';
  }
  effects.play(graded.right?'correct':'wrong');
  feedback(graded.right?'Doğru! Atın hızlandı.':'Doğru cevap: '+graded.answer,graded.right?'correct':'wrong');
}
async function submitAnswer(index) {
  if (phase!=='play' || paused || busy || nextAt || !latest?.question) return;
  const question = latest.question;
  choicePending ??= index;
  busy = true;
  effects.unlock();
  for (const button of $('answers').children) button.disabled = true;
  try {
    const data = await request('answer',{run:latest.run,step:latest.step,choice:choicePending});
    choicePending = null;
    paintRound(data);
    if (data.graded) gradeChoices(question,data.graded);
    if (data.result==='win') nextAt=performance.now()+700;
    else if (data.result) showResult(data);
    else nextAt=performance.now()+(data.graded?.right?440:1350);
  } catch (error) {
    feedback(error.message+' Aynı şıkla yeniden dene.');
    const retry = $('answers').children[choicePending];
    if (retry) retry.disabled = false;
  } finally {
    busy = false;
    $('pause').disabled = phase!=='play' || Boolean(latest?.result);
    flushPause();
  }
}
function showResult(data) {
  const won = data.result==='win';
  const correction = data.graded?.right===false ? data.graded.answer
    : $('feedback').dataset.kind==='wrong' ? $('feedback').textContent.replace('Doğru cevap: ','') : '';
  phase = 'result';
  nextAt = 0;
  $('console').inert = true;
  $('pause').disabled = true;
  $('pauseSheet').hidden = true;
  $('place').textContent = won ? 'Birincisin!' : 'Yarışı kaybettin';
  $('resultSign').textContent = won?'🏆':'⚑';
  $('resultSign').toggleAttribute('data-lost',!won);
  $('resultText').textContent = won ? '12 doğruyla finişi ilk geçen sen oldun.'
    : (data.result==='errors'?'2 yanlış yaptın.':data.result==='quit'?'Bu yarış sona erdi.':(racers[data.winner]?.name||'Rakibin')+' finişi senden önce geçti.')+' '+data.correct+' / '+goal+' doğru.';
  $('correction').hidden = !correction;
  $('correction').textContent = correction ? 'Doğru cevap: ' + correction : '';
  $('reward').hidden = !won;
  $('rewardXp').textContent = data.xp>0 ? '+'+data.xp+' XP' : 'XP kaydı doğrulanamadı';
  $('rewardGold').hidden = !(data.gold>0);
  $('rewardGold').textContent = '+'+(data.gold||0)+' Altın';
  $('rewardTeam').hidden = !(data.teamPoints>0);
  $('rewardTeam').textContent = '+'+(data.teamPoints||0)+' Takım Puanı';
  $('again').textContent = won ? (data.nextLevel===0?'Baştan yarış':'Sonraki tur · '+levels[data.nextLevel]) : 'Tekrar yarış';
  $('result').hidden = false;
  paintQuota(data);
  ($('again').disabled ? $('home') : $('again')).focus({preventScroll:true});
  effects.play(won?'win':'loss', data.result==='errors'?.36:0);
}
function showMenu() {
  phase = 'intro';
  latest = null;
  paused = false;
  $('intro').hidden = false;
  $('console').inert = true;
  $('pause').disabled = true;
  $('result').hidden = $('pauseSheet').hidden = true;
  $('word').textContent = '–';
  $('answers').replaceChildren();
  feedback('');
  racers.forEach(racer => {racer.progress=0;racer.shown=0;});
  updateBoard();
  void loadStatus();
}
function flushPause() {
  if (!pauseRequested) return;
  pauseRequested = false;
  void changePause('pause');
}
async function changePause(action) {
  if (phase!=='play' || latest?.result) return;
  if (busy) {
    if (action==='pause') pauseRequested = true;
    return;
  }
  const wasPaused = paused;
  const requestedAt = performance.now();
  if (action==='pause') {
    paused = true;
    $('pauseStatus').textContent = 'Yarış duraklatılıyor…';
    $('pauseSheet').hidden = false;
  }
  busy = true;
  $('pause').disabled = $('resume').disabled = $('quit').disabled = true;
  $('console').inert = true;
  try {
    const data = await request(action,{run:latest.run});
    paintRound(data);
    if (data.result) {showResult(data);return;}
    paused = data.paused;
    if (wasPaused && !paused && nextAt) nextAt += performance.now()-pauseStartedAt;
    if (!wasPaused && paused) pauseStartedAt = requestedAt;
    $('pauseStatus').textContent = '';
    $('pauseSheet').hidden = !paused;
  } catch (error) {
    paused = wasPaused;
    $('pauseSheet').hidden = !paused;
    if (paused) $('pauseStatus').textContent = error.message;
    else feedback(error.message);
  } finally {
    if (phase==='play') $('console').inert = paused;
    $('pause').disabled = phase!=='play';
    $('resume').disabled = $('quit').disabled = false;
    busy = false;
    if (phase==='play') (paused?$('resume'):$('pause')).focus({preventScroll:true});
  }
}
async function syncRace() {
  busy = true;
  syncAt = performance.now()+1400;
  try {
    const data = await request('sync',{run:latest.run});
    paintRound(data);
    if (data.result) showResult(data);
  } catch {}
  finally { busy = false; flushPause(); }
}
async function quitRace() {
  if (busy || !paused) return;
  busy = true;
  $('resume').disabled = $('quit').disabled = true;
  try { await request('quit',{run:latest.run}); }
  catch (error) { $('pauseStatus').textContent = error.message;return; }
  finally {
    busy = false;
    $('resume').disabled = $('quit').disabled = false;
  }
  showMenu();
}
function updateSound() {
  const enabled = effects.enabled;
  $('sound').setAttribute('aria-pressed',String(enabled));
  $('sound').setAttribute('aria-label',enabled?'Sesi kapat':'Sesi aç');
  $('sound').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z'+(enabled?'m12-1a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14':'m4-9 5 6m0-6-5 6')+'"/></svg>';
}
$('sound').onclick = () => {effects.set(!effects.enabled);updateSound();};
$('start').onclick = $('again').onclick = e => {if(e.currentTarget.dataset.ad==='true')host?.dmDortnalaOffer?.(()=>{void loadStatus();});else void beginRace();};
$('introPremium').onclick=$('resultPremium').onclick=()=>host?.dmDortnalaPlans?.('premium_pro');
$('retry').onclick = () => void loadStatus();
$('pause').onclick = () => void changePause('pause');
$('resume').onclick = () => {
  effects.unlock();
  $('pauseStatus').textContent='';
  void changePause('resume');
};
$('quit').onclick = () => void quitRace();
$('home').onclick = showMenu;
$('close').onclick = () => {
  if (phase==='play' && !paused) void changePause('pause');
  else if (phase!=='play') close();
};
for (const plan of document.querySelectorAll('button[data-plan]')) {
  plan.onclick = () => {
    if (membership!=='free') return;
    offeredPlan = plan.dataset.plan;
    $('upgradeTitle').textContent = offeredPlan==='pro' ? 'Pro ile daha çok yarış' : 'Premium ile sınırsız yarış';
    $('upgradeDescription').textContent = offeredPlan==='pro' ? 'Pro ile günde 5 yarış hakkın olur.' : 'Premium ile Papi Dörtnala’yı sınırsız oyna.';
    $('upgrade').showModal();
  };
}
$('plansLink').onclick = () => {
  $('upgrade').close();
  host?.dmDortnalaPlans?.(offeredPlan);
};
window.dmDortnalaBack = () => {
  if (phase==='intro' || phase==='result') close();
  else if (paused) void changePause('resume');
  else void changePause('pause');
};
document.addEventListener('keydown',event => {
  if ($('upgrade').open) return;
  if (event.key==='Escape') {event.preventDefault();window.dmDortnalaBack();return;}
  if (event.repeat || phase!=='play' || paused || busy || nextAt || event.key.length!==1) return;
  const index = 'abcd'.indexOf(event.key.toLowerCase());
  if (index>=0) $('answers').children[index]?.click();
});
document.addEventListener('visibilitychange',() => {
  if (document.hidden && !paused && phase==='play' && !busy && !latest.result) void changePause('pause');
});

function step(now) {
  const elapsed = Math.min(.065,(now-previous)/1000);
  previous = now;
  if (phase==='play' && !paused && !document.hidden) {
    raceTime += elapsed;
    if (!latest.result) effects.hoof();
    if (nextAt && now>=nextAt && !busy) {
      nextAt=0;
      if (latest.result) showResult(latest);
      else showQuestion();
    }
    if (phase==='play' && !latest.result && positionRivals() && latest.wrong && !busy && now>=syncAt) void syncRace();
    updateBoard();
  }
  if (!paused && !document.hidden && phase!=='intro') {
    for (const racer of racers) racer.shown += (reducedMotion.matches?1:Math.min(1,elapsed*9))*(racer.progress-racer.shown);
  }
  render();
  requestAnimationFrame(step);
}
$('console').inert = true;
updateBoard();
updateSound();
void loadStatus();
requestAnimationFrame(step);
