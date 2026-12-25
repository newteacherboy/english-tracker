"use strict";
const byId = id => document.getElementById(id);
const colors = ["Mavi","Turuncu"];
const MATCH_MS = 60000, TARGET = 30;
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
const tracks=[byId("track0"),byId("track1")], balloons=tracks.map(t=>t.querySelector(".balloon")), effects=byId("effects"), papi=byId("papi");
const status=byId("status");
let mode=2, chosen=new Set(), answered=[0,0], slots=[], questionPool=[], distractorsByField;
let phase="idle", muted=false, audioContext, deadline=0, frame=0;
let timers=new Set();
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
  const threshold = TARGET;
  byId("pool-count").textContent=count+" benzersiz soru";
  byId("required").textContent=threshold+" doğru / takım";
  byId("mistake-rule").textContent="İlk 30 doğruya ulaşan kazanır; süre 60 saniye.";
  byId("mode2").setAttribute("aria-pressed",String(mode===2));
  byId("mode4").setAttribute("aria-pressed",String(mode===4));
  allUnits.disabled=!total;
  allUnits.setAttribute("aria-pressed",String(total>0 && chosen.size===total));
  allUnits.textContent=(total>0 && chosen.size===total?"✓ ":"")+"Tüm Üniteler";
  for(const button of units.children) button.setAttribute("aria-pressed",String(chosen.has(Number(button.dataset.unit))));
  start.disabled=count===0;
  start.textContent="🎈 Oyunu Başlat";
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
    for(let i=0;i<length;i++) data[i]=(Math.random()*2-1)*.55*Math.exp(-i/(length*.14));
    const source=audioContext.createBufferSource(), filter=audioContext.createBiquadFilter();
    filter.type="lowpass"; filter.frequency.value=3800;
    source.buffer=buffer;
    source.connect(filter).connect(audioContext.destination);
    source.start();
    tone(118,0,.24,.25,40); tone(660,.17,.18,.1); tone(880,.28,.2,.1);
}


function clearScheduled(){
 cancelAnimationFrame(frame);for(const t of timers)clearTimeout(t);timers.clear();
}
function later(fn,ms){const t=setTimeout(()=>{timers.delete(t);fn()},ms);timers.add(t)}
function scoreboard(){
 byId("blue").textContent=answered[0]+" / 30";
 byId("orange").textContent=answered[1]+" / 30";
 for(let i=0;i<2;i++){
  balloons[i].style.setProperty("--size",(.72+1.1*answered[1-i]/TARGET).toFixed(3));
  tracks[i].classList.toggle("danger",answered[1-i]>=27&&phase==="playing");
 }
}
function inflation(){
 if(muted||audioContext?.state!=="running")return;
 const n=Math.floor(audioContext.sampleRate*.22),buf=audioContext.createBuffer(1,n,audioContext.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)*.19;
 const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter();
 filter.type="bandpass";filter.frequency.setValueAtTime(580,audioContext.currentTime);filter.frequency.linearRampToValueAtTime(1450,audioContext.currentTime+.22);
 source.buffer=buf;source.connect(filter).connect(audioContext.destination);source.start();tone(240,0,.22,.055,490);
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
function drawQuestion(panel,item,submitAnswer,allowMultiTouch=false) {
  const detail=writePanel(panel,item.prompt,item.label);
  const options=document.createElement("div");
  options.className="options";
  let correct;
  for(const label of shuffle([item.answer,...alternatives(item)])){
    const button=document.createElement("button");
    button.type="button"; button.className="answer"; button.textContent=label; button.disabled=false;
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
function clearSides(){for(const side of sides)side.classList.remove("lost","active","feedback-good","feedback-bad")}
function showArena(){setup.hidden=true;document.body.classList.remove("setup-open");document.body.classList.add("in-game")}
function prepareIdle(){
 clearScheduled();phase="idle";slots=[];setTeamLayout(false);
 answered=[0,0];effects.replaceChildren();tracks.forEach(t=>t.classList.remove("burst","danger"));clearSides();scoreboard();
 byId("round").textContent="1:00";
 for(let i=0;i<2;i++){hints[i].replaceChildren();simplePanel(i,colors[i],"Hazır ol!")}
 settings.textContent="Oyun Ayarları";reset.hidden=true;demo.hidden=true;
}
function beginMatch(){
 if(!questionPool.length)return;
 unlockAudio();clearScheduled();showArena();
 phase="playing";answered=[0,0];deadline=performance.now()+MATCH_MS;
 effects.replaceChildren();tracks.forEach(t=>t.classList.remove("burst","danger"));clearSides();scoreboard();
 settings.textContent="Maçı Bitir";reset.hidden=true;demo.hidden=true;
 setTeamLayout(mode===4);
 slots=(mode===4?players:sides.map((area,team)=>({area,team,player:0,panel:panels[team],hint:hints[team],cue:cues[team]}))).map(p=>({...p,deck:[],correct:0,total:0,locked:false}));
 for(const slot of slots)ask(slot);
 setStatus("İki takım aynı anda oynuyor · İlk 30 doğru kazanır!");
 function tick(now){
  if(phase!=="playing")return;
  const left=Math.max(0,deadline-now),sec=Math.ceil(left/1000);
  byId("round").textContent=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
  if(!left){finishMatch(answered[0]===answered[1]?null:answered[0]<answered[1]?0:1,"Süre doldu");return}
  frame=requestAnimationFrame(tick);
 }
 tick(performance.now());
}
function ask(slot){
 if(phase!=="playing")return;
 if(!slot.deck.length){slot.deck=shuffle(questionPool);if(slot.deck.length>1&&slot.deck.at(-1)===slot.question)[slot.deck[0],slot.deck[slot.deck.length-1]]=[slot.deck.at(-1),slot.deck[0]];}
 slot.question=slot.deck.pop();slot.locked=false;
 slot.area.classList.remove("feedback-good","feedback-bad");
 slot.hint.textContent=colors[slot.team]+(mode===4?" · Oyuncu "+(slot.player+1):"")+" · "+slot.correct+" doğru";
 slot.view=drawQuestion(slot.panel,slot.question,button=>answer(slot,button),true);
}
function answer(slot,button){
 if(phase!=="playing"||slot.locked||button.disabled)return;
 if(performance.now()>=deadline){finishMatch(answered[0]===answered[1]?null:answered[0]<answered[1]?0:1,"Süre doldu");return;}
 slot.locked=true;slot.total++;
 const good=revealAnswer(slot.view,button,slot.question.answer);
 slot.cue.textContent=good?"✓":"✕";slot.area.classList.add(good?"feedback-good":"feedback-bad");
 if(good){
  slot.correct++;answered[slot.team]++;scoreboard();inflation();
  papi.classList.remove("pumping");void papi.offsetWidth;papi.classList.add("pumping");
  if(answered[slot.team]>=TARGET){finishMatch(1-slot.team,"30 doğruya ulaşıldı");return}
 }
 later(()=>ask(slot),good?230:650);
}
function scatter(loser){
 const bounds=effects.getBoundingClientRect(),origin=balloons[loser].getBoundingClientRect();
 const x=origin.left+origin.width/2-bounds.left,y=origin.top+origin.height/2-bounds.top;
 const ring=document.createElement("div");ring.className="ring";ring.style.setProperty("--x",x+"px");ring.style.setProperty("--y",y+"px");effects.append(ring);
 const flash=document.createElement("div");flash.className="burst-flash";flash.style.setProperty("--x",x+"px");flash.style.setProperty("--y",y+"px");effects.append(flash);
 const paints=loser===0?["#6ee6ff","#1ca8eb","#b0f4ff","#2878bc"]:["#ffdb82","#ff7548","#ffb755","#b93c24"];
 for(let i=0;i<75;i++){
  const piece=document.createElement("i"),px=bounds.width*Math.random(),py=bounds.height*Math.random();piece.className="piece";
  for(const [name,value] of Object.entries({"--end-x":px+"px","--end-y":py+"px","--dx":(x-px)+"px","--dy":(y-py)+"px","--w":(9+Math.random()*36)+"px","--h":(7+Math.random()*20)+"px","--spin":Math.random()*360+"deg","--paint":paints[i%4]}))piece.style.setProperty(name,value);
  effects.append(piece);
 }
}
function finishMatch(loser,reason){
 if(phase!=="playing")return;
 phase="finished";clearScheduled();slots.forEach(s=>s.view.buttons.forEach(b=>b.disabled=true));clearSides();setTeamLayout(false);
 for(let i=0;i<2;i++){
  hints[i].textContent=colors[i]+" · "+answered[i]+" doğru";
  simplePanel(i,loser===null?"Berabere":loser===i?"Balon patladı!":"Kazanan "+colors[i],reason+" · "+answered[i]+" doğru");
 }
 if(loser!==null){scatter(loser);tracks[loser].classList.add("burst");sides[loser].classList.add("lost");soundPop()}
 setStatus(loser===null?"Beraberlik! İki balon da sağlam.":colors[1-loser]+" kazandı!");
 settings.textContent="Oyun Ayarları";reset.hidden=false;demo.hidden=true;
}
start.addEventListener("click",()=>{if(!document.fullscreenElement&&!window.parent.document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});beginMatch()});
reset.addEventListener("click",()=>beginMatch());
demo.addEventListener("click",()=>beginMatch());
settings.addEventListener("click",()=>{
  if(phase==="playing"){finishMatch(answered[0]===answered[1]?null:answered[0]<answered[1]?0:1,"Maç bitirildi");return;}
  prepareIdle();
  setup.hidden=false;
  document.body.classList.add("setup-open");
  document.body.classList.remove("in-game");
  start.focus();
});
const classroom = window.parent !== window ? window.parent.dmPapiBalonClassroom : null;
const exit = byId("exit");
exit.hidden=false;
exit.addEventListener("click",()=>classroom?classroom.close():location.assign("../"));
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
