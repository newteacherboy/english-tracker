"use strict";
const byId = id => document.getElementById(id);
const colors = ["Mavi","Turuncu"];
const QUESTION_MS = 5000;
const bank = new Map();
const normalize = text => String(text ?? "").normalize("NFKC").trim().toLocaleLowerCase("en");
const wordKey = text => normalize(text).replace(/\s+/g," ");

function registerWords(rows) {
  bank.clear();
  for (const row of rows) {
    const grade = Number(row.sinif ?? row.class_no);
    const unit = Number(row.unite ?? row.unit_no);
    const en = String(row.ingilizce ?? row.english ?? "").trim();
    const tr = String(row.turkce ?? row.turkish ?? "").trim();
    if (!Number.isInteger(grade) || grade < 1 || !Number.isInteger(unit) || unit < 1 || !en || !tr) continue;
    if (!bank.has(grade)) bank.set(grade, new Map());
    const units = bank.get(grade);
    if (!units.has(unit)) units.set(unit,{number:unit,title:row.unit_title || row.unit_name || "",words:[]});
    const entry = units.get(unit);
    if (!entry.title) entry.title = row.unit_title || row.unit_name || "";
    entry.words.push({en,tr});
  }
}

async function getWords() {
  const portal = window.parent !== window ? window.parent.dmPapiBalonClassroom : null;
  if (portal) {
    try {
      const rows = await portal.words();
      if (Array.isArray(rows) && rows.length) return rows;
    } catch {}
  }
  const catalog = new URL("../data/public-catalog/",location.href);
  const manifest = await fetchJson(new URL("manifest.json",catalog));
  if (!/^[a-f0-9]{64}\.json$/.test(manifest.words?.file)) throw Error("Kelime kataloğu bulunamadı");
  return fetchJson(new URL(manifest.words.file,catalog));
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = window.setTimeout(()=>controller.abort(),10000);
  try {
    const response = await fetch(url,{signal:controller.signal});
    if (!response.ok) throw Error("Kelime kataloğu yüklenemedi");
    return await response.json();
  } finally {
    window.clearTimeout(timeout);
  }
}

function listUnits() {
  return [...(bank.get(Number(grade.value))?.values() ?? [])].sort((a,b)=>a.number-b.number);
}
const grade = byId("grade"), units = byId("units"), allUnits = byId("all-units");
const setup = byId("setup"), start = byId("start"), reset = byId("reset"), demo = byId("demo"), retry = byId("retry");
const settings = byId("settings"), fullscreen=byId("full");
const panels = [byId("panel0"),byId("panel1")], hints = [byId("hint0"),byId("hint1")];
const sides = [...document.querySelectorAll(".side")];
const cues = sides.map(side=>side.querySelector(".cue"));
const teamBoards = [...document.querySelectorAll(".team-players")];
const players = teamBoards.flatMap((board,team)=>[...board.children].map((area,player)=>({
  team,player,area,hint:area.querySelector(".team-hint"),panel:area.querySelector(".panel"),cue:area.querySelector(".cue")
})));
const track=byId("track"), balloon=byId("balloon"), effects=byId("effects"), papi=byId("papi");
const status=byId("status");
let mode=2, chosen=new Set(), air=0, limit=20, turn=0, streak=0, opening=0;
let answered=[0,0], wrongRuns, deck=[], question;
let wave=[], advanceAfter=0;
let questionPool=[], distractorsByField;
let phase="idle", muted=false, audioContext, deadline=0, frame=0, pending=0, sample=false;
let history = new Set();
try { history = new Set(JSON.parse(localStorage.getItem("papi-balloon-seen-v2") || "[]")); } catch {}
const setStatus = message => {status.textContent=message;};
function shuffle(items) {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function selectedPool() {
  const allUnits = listUnits();
  const selected = allUnits.filter(unit=>chosen.has(unit.number));
  if (!selected.length) return [];
  const gradeWords = allUnits.flatMap(unit=>unit.words);
  const relations = {en:new Map(),tr:new Map()};
  for (const row of gradeWords) {
    for (const [from,to] of [["en","tr"],["tr","en"]]) {
      const key = wordKey(row[from]);
      if (!relations[from].has(key)) relations[from].set(key,new Set());
      relations[from].get(key).add(wordKey(row[to]));
    }
  }
  distractorsByField = Object.fromEntries(["en","tr"].map(field=>[
    field,[...new Map(gradeWords.map(row=>[wordKey(row[field]),row[field]])).entries()]
  ]));
  const unique = new Map();
  for (const unit of selected) {
    const unitOptions = Object.fromEntries(["en","tr"].map(field=>[
      field,[...new Map(unit.words.map(row=>[wordKey(row[field]),row[field]])).entries()]
    ]));
    for (const {en,tr} of unit.words) {
      for (const [from, to, prompt, answer, label] of [
        ["en","tr",en,tr,"Türkçe karşılığını seç"],["tr","en",tr,en,"İngilizce karşılığını seç"]
      ]) {
        const key = wordKey(prompt), id = to+":"+key;
        const acceptable = relations[from].get(key);
        if (!unique.has(id) && distractorsByField[to].length-acceptable.size>=3) {
          unique.set(id,{id,prompt,label,answer,acceptable,field:to,unitOptions:unitOptions[to]});
        }
      }
      const characters = Array.from(en);
      const positions = characters.flatMap((char,i)=>/[a-z]/i.test(char)?[i]:[]);
      const gaps = new Set([positions[Math.floor(positions.length/3)],positions[Math.floor(positions.length*2/3)]]);
      for (const gap of gaps) {
        if (gap===undefined) continue;
        const answer = characters[gap].toUpperCase();
        const prompt = characters.map((character,i)=>i===gap?"_":character).join("");
        const id = "gap:"+wordKey(prompt)+":"+wordKey(tr);
        if (!unique.has(id)) unique.set(id,{id,prompt,label:"Eksik harfi seç · "+tr,answer});
      }
    }
  }
  return [...unique.values()];
}

function alternatives(item) {
  if (!item.field) return shuffle([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(letter=>letter!==item.answer)).slice(0,3);
  const preferred = shuffle(item.unitOptions);
  const gradeOptions = shuffle(distractorsByField[item.field]);
  const options = new Map();
  for (const [key,value] of [...preferred,...gradeOptions]) {
    if (!item.acceptable.has(key)) options.set(key,value);
    if (options.size===3) break;
  }
  return [...options.values()];
}

function refreshSelection() {
  const total = listUnits().length;
  questionPool = selectedPool();
  const count = questionPool.length;
  const threshold = mode===2?20:40;
  byId("pool-count").textContent=count+" benzersiz soru";
  byId("required").textContent=threshold+" toplam doğru cevap";
  byId("mistake-rule").textContent="Üst üste "+(mode===4?7:3)+" hata yapan oyuncu balonu kendi tarafında patlatır.";
  byId("mode2").setAttribute("aria-pressed",String(mode===2));
  byId("mode4").setAttribute("aria-pressed",String(mode===4));
  allUnits.disabled=!total;
  allUnits.setAttribute("aria-pressed",String(total>0 && chosen.size===total));
  allUnits.textContent=(total>0 && chosen.size===total?"✓ ":"")+"Tüm Üniteler";
  for(const button of units.children) button.setAttribute("aria-pressed",String(chosen.has(Number(button.dataset.unit))));
  start.disabled=count<threshold;
  start.textContent=count>0 && count<threshold?"Daha Fazla Ünite Seç":"🎈 Oyunu Başlat";
}
function chooseGrade() {
  const current=listUnits();
  chosen=new Set(current.map(unit=>unit.number));
  units.replaceChildren();
  for(const unit of current){
    const button=document.createElement("button");
    button.type="button";
    button.dataset.unit=unit.number;
    button.textContent="Ünite "+unit.number+(unit.title?": "+unit.title:"");
    button.addEventListener("click",()=>{
      if(chosen.size===current.length && current.length>1) chosen=new Set([unit.number]);
      else if(chosen.has(unit.number)) chosen.delete(unit.number);
      else chosen.add(unit.number);
      refreshSelection();
    });
    units.append(button);
  }
  refreshSelection();
}
async function loadBank() {
  grade.disabled=true; allUnits.disabled=true; start.disabled=true; retry.hidden=true;
  byId("pool-count").textContent="Sorular yükleniyor…";
  try {
    registerWords(await getWords());
    if (!bank.size) throw Error("Boş kelime kataloğu");
    grade.replaceChildren();
    for(const name of [...bank.keys()].sort((a,b)=>a-b)){
      const option=document.createElement("option");
      option.value=name; option.textContent=name+". Sınıf";
      grade.append(option);
    }
    grade.value=String(bank.has(7)?7:Math.min(...bank.keys()));
    grade.disabled=false;
    chooseGrade();
  } catch {
    byId("pool-count").textContent="Sorular yüklenemedi";
    retry.hidden=false;
  }
}
grade.addEventListener("change",chooseGrade);
retry.addEventListener("click",loadBank);
allUnits.addEventListener("click",()=>{
  const current=listUnits();
  chosen=new Set(chosen.size===current.length?[]:current.map(unit=>unit.number));
  refreshSelection();
});
for(const value of [2,4]) byId("mode"+value).addEventListener("click",()=>{mode=value;if(bank.size)refreshSelection();});

function unlockAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!audioContext && Audio) audioContext = new Audio();
  if (audioContext?.state === "suspended") audioContext.resume().catch(()=>{});
}
function tone(frequency, offset, length, amplitude, end=frequency) {
  const oscillator=audioContext.createOscillator(), gain=audioContext.createGain();
  const time=audioContext.currentTime+offset;
  oscillator.frequency.setValueAtTime(frequency,time);
  oscillator.frequency.exponentialRampToValueAtTime(end,time+length);
  gain.gain.setValueAtTime(.001,time);
  gain.gain.exponentialRampToValueAtTime(amplitude,time+.012);
  gain.gain.exponentialRampToValueAtTime(.001,time+length);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(time);
  oscillator.stop(time+length);
}
function soundPop() {
  if(muted || audioContext?.state!=="running") return;
    const length=Math.floor(audioContext.sampleRate*.38);
    const buffer=audioContext.createBuffer(1,length,audioContext.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<length;i++) data[i]=(Math.random()*2-1)*Math.exp(-i/(length*.14));
    const source=audioContext.createBufferSource(), filter=audioContext.createBiquadFilter();
    filter.type="lowpass"; filter.frequency.value=3800;
    source.buffer=buffer;
    source.connect(filter).connect(audioContext.destination);
    source.start();
    tone(118,0,.24,.25,40); tone(660,.17,.18,.1); tone(880,.28,.2,.1);
}


function clearScheduled() {
  cancelAnimationFrame(frame);
  window.clearTimeout(pending);
}
function placeBalloon() {
  track.classList.toggle("right",turn===0);
  track.classList.toggle("danger",air>=limit-3 && phase!=="finished");
  balloon.style.setProperty("--size",(.62+1.02*air/limit).toFixed(3));
}
function scoreboard() {
  byId("blue").textContent=answered[0];
  byId("orange").textContent=answered[1];
  byId("round").textContent=air+" / "+limit+" doğru";
}
function writePanel(panel,title,subtitle) {
  const heading=document.createElement("h2"), detail=document.createElement("p");
  heading.className="prompt"; heading.textContent=title;
  detail.className="question-meta"; detail.textContent=subtitle;
  panel.replaceChildren(heading,detail);
  return detail;
}
function simplePanel(index,title,subtitle) {
  return writePanel(panels[index],title,subtitle);
}
function setTeamLayout(on) {
  document.body.classList.toggle("team-mode",on);
  for(const [i,board] of teamBoards.entries()){
    board.hidden=!on;
    panels[i].hidden=on;
    hints[i].hidden=on;
  }
}
function takeQuestion() {
  const item=deck.pop();
  if(!sample){
    history.delete(item.id);
    history.add(item.id);
  }
  return item;
}
function saveHistory() {
  if(sample) return;
  try {localStorage.setItem("papi-balloon-seen-v2",JSON.stringify([...history].slice(-2000)));} catch {}
}
function drawQuestion(panel,item,submitAnswer,allowMultiTouch=false) {
  const detail=writePanel(panel,item.prompt,item.label);
  const options=document.createElement("div");
  options.className="options";
  let correct;
  for(const label of shuffle([item.answer,...alternatives(item)])){
    const button=document.createElement("button");
    button.type="button"; button.className="answer"; button.textContent=label; button.disabled=sample;
    if(label===item.answer) correct=button;
    button.addEventListener("click",event=>{if(event.button===0) submitAnswer(button);});
    if(allowMultiTouch){
      button.addEventListener("pointerdown",event=>{
        if(event.pointerType!=="touch" || event.button!==0 || button.disabled) return;
        event.preventDefault();
        submitAnswer(button);
      });
    }
    options.append(button);
  }
  panel.append(options);
  return {correct,detail,buttons:[...options.children]};
}
function createClock(hint,name,misses,mistakeLimit) {
  const label=document.createElement("span");
  label.className="player"; label.textContent=name+(misses?" · "+misses+"/"+mistakeLimit+" hata":"");
  const timer=document.createElement("div"), fill=document.createElement("span");
  timer.className="timer"; timer.setAttribute("role","progressbar");
  timer.setAttribute("aria-label",name+" kalan cevap süresi");
  timer.setAttribute("aria-valuemin","0"); timer.setAttribute("aria-valuemax","5");
  timer.append(fill); hint.replaceChildren(label,timer);
  return {timer,fill,resolved:false};
}
function runClock(clocks,onExpired) {
  deadline=performance.now()+QUESTION_MS;
  let previousSeconds=-1;
  function update(now) {
    if(phase!=="playing") return;
    const remaining=Math.max(0,deadline-now), seconds=Math.ceil(remaining/1000);
    for(const clock of clocks){
      if(clock.resolved) continue;
      clock.fill.style.setProperty("--remaining",String(remaining/QUESTION_MS));
      if(seconds!==previousSeconds) clock.timer.setAttribute("aria-valuenow",String(seconds));
    }
    previousSeconds=seconds;
    if(remaining===0) onExpired();
    else frame=requestAnimationFrame(update);
  }
  update(performance.now());
}
function revealAnswer(view,button,correctAnswer) {
  for(const option of view.buttons) option.disabled=true;
  view.correct.classList.add("good");
  const good=button===view.correct;
  if(!good){
    button?.classList.add("bad");
    view.detail.textContent=(button?"":"Süre doldu · ")+"Doğru cevap: "+correctAnswer;
  }
  return good;
}
function addCorrect(team) {
  air++; answered[team]++;
  scoreboard();
  papi.classList.remove("pumping");
  void papi.offsetWidth;
  papi.classList.add("pumping");
  turn=team;
  placeBalloon();
}
function endQuestionPool() {
  setTeamLayout(false);
  phase="finished";
  clearSides();
  for(const hint of hints) hint.replaceChildren();
  for(let i=0;i<2;i++) simplePanel(i,"Soru havuzu bitti","Daha fazla ünite seçerek yeni maç açabilirsin.");
  setStatus(air+" doğru cevap verildi. Bu maçta hiçbir soru tekrarlanmadı.");
  settings.textContent="Oyun Ayarları";
  reset.hidden=false; demo.hidden=false;
}
function clearSides() {
  for(const side of sides) side.classList.remove("lost","active","feedback-good","feedback-bad");
}
function showArena() {
  setup.hidden=true;
  document.body.classList.remove("setup-open");
  document.body.classList.add("in-game");
}
function prepareIdle() {
  clearScheduled();
  phase="idle";
  setTeamLayout(false);
  const ready=questionPool.length>=(mode===2?20:40);
  air=0; limit=mode===2?20:40; turn=0; answered=[0,0];
  effects.replaceChildren();
  track.classList.remove("burst");
  clearSides(); placeBalloon(); scoreboard();
  for(const [i,hint] of hints.entries()){
    hint.replaceChildren();
    simplePanel(i,colors[i],i===0?"Ekranın solunda hazır ol.":"Ekranın sağında hazır ol.");
  }
  setStatus("Maç ayarlarını seçerek başlayın.");
  settings.textContent="Oyun Ayarları";
  reset.hidden=true; demo.hidden=!ready;
}
function beginMatch(isDemo) {
  const pool=questionPool, threshold=mode===2?20:40;
  if(pool.length<threshold) return;
  unlockAudio(); clearScheduled(); showArena();
  const seen=shuffle(pool.filter(item=>history.has(item.id)));
  const unseen=shuffle(pool.filter(item=>!history.has(item.id)));
  deck=[...seen,...unseen];
  phase="playing"; sample=isDemo; limit=threshold; air=sample?limit-3:0;
  streak=0; answered=sample?[Math.ceil(air/2),Math.floor(air/2)]:[0,0];
  wrongRuns=[[0,0],[0,0]]; turn=opening;
  if(!sample) opening=1-opening;
  effects.replaceChildren(); track.classList.remove("burst");
  clearSides(); placeBalloon(); scoreboard();
  settings.textContent="Maçı Bitir"; reset.hidden=true; demo.hidden=true;
  setTeamLayout(mode===4);
  if(mode===4) nextWave();
  else nextQuestion();
}
function nextQuestion() {
  clearScheduled();
  if(!deck.length){endQuestionPool();return;}
  question=takeQuestion();
  saveHistory();
  phase="playing";
  clearSides(); sides[turn].classList.add("active");
  const playerName=colors[turn];
  const clock=createClock(hints[turn],playerName,wrongRuns[turn][0],3);
  const opposingPanel=1-turn;
  hints[opposingPanel].textContent=air>=limit-3?"Patlamak üzere!":"Balon burada";
  simplePanel(opposingPanel,colors[opposingPanel],"Sıranı bekle");
  const view=drawQuestion(panels[turn],question,button=>submit(button,view));
  setStatus(sample?"Patlama gösterimi · son 3 doğru":playerName+" sırası");
  runClock([clock],()=>submit(null,view));
  if(sample) pending=window.setTimeout(()=>submit(view.correct,view),850);
}
function submit(button,view) {
  if(phase!=="playing") return;
  if(!sample && performance.now()>=deadline) button=null;
  phase="feedback"; clearScheduled();
  const good=revealAnswer(view,button,question.answer);
  cues[turn].textContent=good?"✓":"✕";
  sides[turn].classList.add(good?"feedback-good":"feedback-bad");
  if(good){
    wrongRuns[turn][0]=0; streak++;
    addCorrect(turn);
    setStatus("Doğru cevap · "+air+" / "+limit);
    if(air===limit) pending=window.setTimeout(()=>finishMatch(1-turn),480);
    else pending=window.setTimeout(nextQuestion,450);
    return;
  }
  setStatus((button?"Yanlış cevap.":"Süre doldu.")+" Doğru cevap: "+question.answer);
  const playerMisses=++wrongRuns[turn][0];
  if(playerMisses===3) queueBurst(turn,"Üst üste 3 hata",1400);
  else pending=window.setTimeout(pass,1400);
}
// Fit the text, not the panel: all four cards keep identical tracks.
// Only measure at wave setup, on feedback text changes and on viewport resize.
function fitTeamText(element) {
  if (!element || !element.clientHeight || !element.clientWidth) return;
  let copy=element.querySelector(".fit-copy");
  if(!copy){
    copy=document.createElement("span");
    copy.className="fit-copy";
    copy.textContent=element.textContent;
    element.replaceChildren(copy);
  }
  copy.style.fontSize="";
  const style=getComputedStyle(element);
  const room=element.clientHeight-parseFloat(style.paddingTop||0)-parseFloat(style.paddingBottom||0);
  let size=parseFloat(style.fontSize);
  while(copy.scrollHeight>room+1 && size>8){
    size=Math.max(8,size-1);
    copy.style.fontSize=size+"px";
  }
}
function fitTeamWave() {
  if(!document.body.classList.contains("team-mode"))return;
  for(const {panel} of players){
    for(const element of panel.querySelectorAll(".prompt,.question-meta,.answer"))fitTeamText(element);
  }
}
let teamFitFrame=0;
window.addEventListener("resize",()=>{
  if(!document.body.classList.contains("team-mode"))return;
  cancelAnimationFrame(teamFitFrame);
  teamFitFrame=requestAnimationFrame(fitTeamWave);
});
function nextWave() {
  clearScheduled();
  const active=players.filter(player=>player.team===turn);
  if(deck.length<active.length){endQuestionPool();return;}
  phase="playing"; advanceAfter=0;
  for(const player of players){
    const {area,panel,hint,cue}=player;
    area.classList.remove("feedback-good","feedback-bad","active");
    cue.textContent="";
    if(player.team!==turn){
      hint.textContent=colors[player.team]+" · Oyuncu "+(player.player+1);
      writePanel(panel,"Sıranızı bekleyin",colors[turn]+" takımı oynuyor.");
    }
  }
  wave=active.map(player=>{
    const {team,area,panel,hint}=player;
    area.classList.add("active");
    const name=colors[team]+" · Oyuncu "+(player.player+1);
    const slot={...player,question:takeQuestion(),clock:createClock(hint,name,wrongRuns[team][player.player],7)};
    slot.view=drawQuestion(panel,slot.question,button=>submitTeamAnswer(slot,button),true);
    return slot;
  });
  fitTeamWave();
  saveHistory();
  setStatus(sample?"Patlama gösterimi · son 3 doğru":colors[turn]+" takımı cevaplıyor. İlk hatada balon karşıya geçer.");
  runClock(wave.map(slot=>slot.clock),expireWave);
  if(sample){
    pending=window.setTimeout(()=>{
      for(const slot of wave) submitTeamAnswer(slot,slot.view.correct);
    },850);
  }
}
function recordTeamAnswer(slot,button) {
  slot.clock.resolved=true;
  slot.clock.fill.style.setProperty("--remaining","0");
  slot.clock.timer.setAttribute("aria-valuenow","0");
  const good=revealAnswer(slot.view,button,slot.question.answer);
  if(!good)fitTeamText(slot.view.detail);
  slot.cue.textContent=good?"✓":"✕";
  slot.area.classList.add(good?"feedback-good":"feedback-bad");
  const {team,player}=slot;
  advanceAfter=Math.max(advanceAfter,performance.now()+(good?450:1400));
  if(good){
    wrongRuns[team][player]=0;
    addCorrect(team);
  } else {
    wrongRuns[team][player]++;
  }
  return good;
}
function submitTeamAnswer(slot,button) {
  if(phase!=="playing" || slot.clock.resolved || !wave.includes(slot)) return;
  if(!sample && performance.now()>=deadline){expireWave();return;}
  resolveTeamAnswer(slot,button);
}
function resolveTeamAnswer(slot,button) {
  const good=recordTeamAnswer(slot,button);
  if(!good && wrongRuns[slot.team][slot.player]===7){
    queueTeamLoss(slot);
  } else if(!good){
    completeWave(true);
  } else if(air===limit){
    phase="feedback"; clearScheduled();
    for(const current of wave) current.view.buttons.forEach(button=>button.disabled=true);
    pending=window.setTimeout(()=>finishMatch(1-slot.team),480);
  } else if(wave.every(player=>player.clock.resolved)){
    completeWave(false);
  }
}
function expireWave() {
  const slot=wave.find(player=>!player.clock.resolved);
  if(slot)resolveTeamAnswer(slot,null);
}
function completeWave(switchTeam) {
  phase="feedback"; clearScheduled();
  for(const slot of wave) slot.view.buttons.forEach(button=>button.disabled=true);
  if(switchTeam){
    turn=1-turn;
    placeBalloon();
    setStatus(colors[turn]+" takımının sırası.");
  }
  pending=window.setTimeout(nextWave,Math.max(0,advanceAfter-performance.now()));
}
function queueTeamLoss(slot) {
  for(const current of wave) current.view.buttons.forEach(button=>button.disabled=true);
  queueBurst(slot.team,"Oyuncu "+(slot.player+1)+" · Üst üste 7 hata",1400);
}
function queueBurst(loser,reason,delay) {
  phase="feedback"; clearScheduled();
  track.classList.toggle("right",loser===1);
  track.classList.add("danger");
  pending=window.setTimeout(()=>finishMatch(loser,reason),delay);
}
function pass() {
  turn=1-turn; streak=0;
  clearSides(); placeBalloon();
  for(const hint of hints) hint.replaceChildren();
  hints[turn].textContent=colors[turn]+" hazırlan";
  hints[1-turn].textContent="Balon burada";
  pending=window.setTimeout(nextQuestion,350);
}

function scatter(loser) {
  const bounds=effects.getBoundingClientRect(), origin=balloon.getBoundingClientRect();
  const x=origin.left+origin.width/2-bounds.left, y=origin.top+origin.height/2-bounds.top;
  const ring=document.createElement("div");
  ring.className="ring"; ring.style.setProperty("--x",x+"px"); ring.style.setProperty("--y",y+"px");
  effects.append(ring);
  const startX=loser===0?.04:.56, endX=loser===0?.44:.96;
  for(let i=0;i<30;i++) {
    const piece=document.createElement("i");
    const px=bounds.width*(startX+(endX-startX)*Math.random());
    const py=bounds.height*(.065+.84*Math.random());
    piece.className="piece";
    for(const [name,value] of Object.entries({
      "--end-x":px+"px","--end-y":py+"px","--dx":(x-px)+"px","--dy":(y-py)+"px",
      "--w":(10+Math.random()*32)+"px","--h":(7+Math.random()*20)+"px",
      "--spin":Math.random()*360+"deg","--paint":["#ff82b2","#fc3d82","#ffaecb","#f95397"][i%4]
    })) piece.style.setProperty(name,value);
    effects.append(piece);
  }
  const stamp=document.createElement("div");
  stamp.className="stamp"; stamp.textContent="PAT!";
  stamp.style.setProperty("--x",loser===0?"23%":"77%");
  effects.append(stamp);
}


function finishMatch(loser, reason="") {
  phase="finished"; clearScheduled();
  scatter(loser);
  track.classList.add("burst"); track.classList.remove("danger");
  clearSides(); setTeamLayout(false);
  const winner=1-loser;
  sides[loser].classList.add("lost");
  hints[loser].textContent="Balon patladı";
  hints[winner].textContent="Kazanan";
  simplePanel(loser,"Balon patladı!",reason||"Balon parçaları bu tarafta.");
  simplePanel(winner,colors[winner]+" kazandı!",air+" toplam doğru cevap");
  setStatus(colors[winner]+" tarafı maçı kazandı!");
  soundPop();
  settings.textContent="Oyun Ayarları";
  reset.hidden=false; demo.hidden=false;
}
start.addEventListener("click",()=>beginMatch(false));
reset.addEventListener("click",()=>beginMatch(false));
demo.addEventListener("click",()=>beginMatch(true));
settings.addEventListener("click",()=>{
  prepareIdle();
  setup.hidden=false;
  document.body.classList.add("setup-open");
  document.body.classList.remove("in-game");
  start.focus();
});
const classroom = window.parent !== window ? window.parent.dmPapiBalonClassroom : null;
const exit = byId("exit");
exit.hidden=!classroom;
exit.addEventListener("click",()=>classroom?.close());
byId("close").addEventListener("click",()=>{
  if (classroom) classroom.close();
  else {prepareIdle();showArena();settings.focus();}
});
byId("sound").addEventListener("click",event=>{
  muted=!muted;
  event.currentTarget.setAttribute("aria-pressed",String(!muted));
  event.currentTarget.textContent=muted?"Ses kapalı":"Ses açık";
  if(!muted) unlockAudio();
});
fullscreen.addEventListener("click",async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else setStatus("Tarayıcınızın tam ekran seçeneğini kullanın.");
  }catch{setStatus("Tarayıcınızın tam ekran seçeneğini kullanın.");}
});
document.addEventListener("fullscreenchange",()=>{
  fullscreen.textContent=document.fullscreenElement?"Tam ekrandan çık":"Tam ekran";
});
for(const name of ["contextmenu","selectstart","dragstart","gesturestart"]){
  document.addEventListener(name,event=>event.preventDefault(),{capture:true});
}
document.querySelector(".app").addEventListener("pointerdown",event=>{
  if(event.button!==0) event.preventDefault();
}, {capture:true});
prepareIdle();

loadBank();
