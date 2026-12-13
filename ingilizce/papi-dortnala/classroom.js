'use strict';

const $ = id => document.getElementById(id);
const goal = 15;
const doubleTapWindow = 500;
const horses = [
  {silk:'#f37358', light:'#bf7749', dark:'#62361f'},
  {silk:'#2c9bb6', light:'#6f5143', dark:'#292324'},
  {silk:'#ce8d21', light:'#e1af62', dark:'#9c5d33'},
  {silk:'#8765b9', light:'#a8a8a3', dark:'#52504d'}
];
const bank = new Map();
const normalize = (text, locale) => text.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase(locale);
const orderNumbers = (a,b) => a-b;
const portal = window.parent !== window ? window.parent.dmPapiDortnalaClassroom : null;

let playerCount = 2;
let grade;
let selectedUnits;
let pool = [];
let racers = [];
let phase = 'setup';
let raceTime = 0;
let frame;
let startedAt;
let previousFrame;
let finishAt;
let winner;

function shuffle(items) {
  const result = [...items];
  for (let i=result.length-1;i>0;i--) {
    const other = Math.floor(Math.random()*(i+1));
    [result[i],result[other]] = [result[other],result[i]];
  }
  return result;
}

function registerWords(rows) {
  bank.clear();
  for (const row of rows) {
    const classNumber = Number(row.sinif ?? row.class_no);
    const unitNumber = Number(row.unite ?? row.unit_no);
    const en = String(row.ingilizce ?? row.english ?? '').trim();
    const tr = String(row.turkce ?? row.turkish ?? '').trim();
    if (!Number.isInteger(classNumber) || classNumber<1 || classNumber>8 ||
        !Number.isInteger(unitNumber) || unitNumber<1 || !en || !tr) continue;
    if (!bank.has(classNumber)) bank.set(classNumber,new Map());
    const units = bank.get(classNumber);
    if (!units.has(unitNumber)) units.set(unitNumber,{title:'',words:[]});
    const entry = units.get(unitNumber);
    entry.title ||= row.unit_title || row.unit_name || '';
    entry.words.push({en,tr,enKey:normalize(en,'en'),trKey:normalize(tr,'tr')});
  }
}

function updatePool() {
  const units = bank.get(grade);
  const selectedWords = [...selectedUnits].flatMap(unit => units.get(unit).words);
  const words = [...units.values()].flatMap(entry => entry.words);
  const translations = new Map(words.map(word => [word.trKey,word.tr]));
  const meanings = new Map();
  for (const {enKey,trKey} of words) {
    if (!meanings.has(enKey)) meanings.set(enKey,new Set());
    meanings.get(enKey).add(trKey);
  }
  const uniquePrompts = new Map(selectedWords.map(word => [word.enKey,word]));
  const unitOptions = new Map(selectedWords.map(word => [word.trKey,word.tr]));
  pool = [...uniquePrompts.values()].flatMap(word => {
    const accepted = meanings.get(word.enKey);
    const primary = [...unitOptions].filter(([key]) => !accepted.has(key)).map(([,text]) => text);
    const reserve = [...translations].filter(([key]) => !unitOptions.has(key) && !accepted.has(key)).map(([,text]) => text);
    return primary.length+reserve.length >= 3 ? [{...word,primary,reserve}] : [];
  });
  $('start').disabled = !pool.length;
  $('setup-status').textContent = pool.length ? '' : selectedUnits.size
    ? 'Seçili ünitelerde dört seçenekli soru hazırlamaya yetecek kelime bulunamadı.'
    : 'Yarışı başlatmak için en az bir ünite seç.';
}

function pickButtons(id, values, isSelected, label, select) {
  const container = $(id);
  container.replaceChildren(...values.map((value,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label(value);
    button.setAttribute('aria-pressed',String(isSelected(value)));
    button.onclick = () => {
      select(value);
      container.children[index]?.focus({preventScroll:true});
    };
    return button;
  }));
}

function showPicks() {
  pickButtons('player-picks',[2,3,4],value => value===playerCount,value => value+' kişi',value => {
    playerCount = value;
    showPicks();
  });
  const grades = [...bank.keys()].sort(orderNumbers);
  if (!grades.length) return;
  pickButtons('grade-picks',grades,value => value===grade,value => value+'. Sınıf',value => {
    if (grade!==value) {
      grade = value;
      selectedUnits = undefined;
    }
    showPicks();
  });
  const units = [...bank.get(grade).keys()].sort(orderNumbers);
  selectedUnits ??= new Set([units[0]]);
  pickButtons('unit-picks',units,value => selectedUnits.has(value),value => value+'. Ünite',value => {
    if (selectedUnits.has(value)) selectedUnits.delete(value);
    else selectedUnits.add(value);
    showPicks();
  });
  updatePool();
}

async function loadWords() {
  $('retry').hidden = true;
  $('setup-status').textContent = 'Kelimeler yükleniyor…';
  try {
    if (!portal) {
      $('setup-status').textContent = 'Yarışı açmak için öğretmen panelinden Sınıfta Oyna’ya gir.';
      return;
    }
    registerWords(await portal.words());
    grade = Math.min(...bank.keys());
    selectedUnits = undefined;
    if (!Number.isFinite(grade)) throw Error('Kelime havuzu boş');
    showPicks();
  } catch {
    $('setup-status').textContent = 'Sınıf kelimeleri yüklenemedi.';
    $('retry').hidden = false;
  }
}

function nextQuestion(racer) {
  if (!racer.deck.length) {
    racer.deck = shuffle(pool);
    if (racer.deck.length>1 && racer.deck.at(-1)===racer.question) {
      [racer.deck[0],racer.deck[racer.deck.length-1]] = [racer.deck.at(-1),racer.deck[0]];
    }
  }
  const question = racer.question = racer.deck.pop();
  const distractors = shuffle(question.primary).slice(0,3);
  distractors.push(...shuffle(question.reserve).slice(0,3-distractors.length));
  racer.prompt.textContent = question.en;
  racer.feedback.textContent = '';
  const hadFocus = racer.choices.contains(document.activeElement);
  racer.choices.replaceChildren(...shuffle([question.tr,...distractors]).map(answer => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = answer;
    // Browsers can skip click events for additional fingers on a shared board.
    button.onpointerdown = event => {
      if (event.pointerType!=='touch' || event.button!==0) return;
      event.preventDefault();
      choose(racer,button);
    };
    button.onclick = event => {
      if (event.detail===0 || (event.pointerType!=='touch' && event.detail===1)) choose(racer,button);
    };
    return button;
  }));
  if (hadFocus) racer.choices.firstElementChild.focus({preventScroll:true});
}

function makeRacer(horse, index) {
  const element = $('station').content.firstElementChild.cloneNode(true);
  const name = (index+1)+'. Oyuncu';
  element.setAttribute('aria-label',name);
  element.style.setProperty('--silk',horse.silk);
  element.querySelector('.name').textContent = name;
  const racer = {
    ...horse,index,name,element,deck:[],progress:0,shown:0,wrong:0,blocked:false,
    score:element.querySelector('.score'),prompt:element.querySelector('.prompt'),
    choices:element.querySelector('.choices'),feedback:element.querySelector('.feedback')
  };
  racer.score.textContent = '0 / '+goal;
  nextQuestion(racer);
  return racer;
}

function choose(racer, button) {
  if (phase!=='play' || racer.blocked || !button.isConnected || button.parentElement!==racer.choices) return;
  racer.blocked = true;
  const right = racer.question.tr;
  const correct = button.textContent===right;
  for (const option of racer.choices.children) {
    option.setAttribute('aria-disabled','true');
    if (option.textContent===right) option.dataset.state = 'correct';
  }
  effects.play(correct ? 'correct' : 'wrong');
  if (correct) {
    racer.progress++;
    racer.score.textContent = racer.progress+' / '+goal;
    racer.feedback.textContent = 'Doğru!';
    if (racer.progress===goal) {
      winner = racer;
      phase = 'finish';
      finishAt = performance.now()+600;
      stopQuestions();
      return;
    }
  } else {
    racer.wrong++;
    button.dataset.state = 'wrong';
    racer.feedback.textContent = 'Doğru cevap: '+right;
  }
  racer.timer = setTimeout(() => {
    if (phase!=='play') return;
    nextQuestion(racer);
    racer.blocked = false;
  },correct ? doubleTapWindow : 1000);
}

function stopQuestions() {
  for (const racer of racers) {
    clearTimeout(racer.timer);
    for (const option of racer.choices.children) option.setAttribute('aria-disabled','true');
  }
}

function draw(now) {
  if (now-previousFrame >= 30) {
    raceTime = (now-startedAt)/1000;
    const step = Math.min((now-previousFrame)/70,1);
    previousFrame = now;
    for (const racer of racers) {
      racer.shown += (racer.progress-racer.shown)*step;
    }
    render();
    if (phase==='play' && !document.hidden) effects.hoof();
  }
  if (phase==='finish' && now>=finishAt) {
    showResults();
    return;
  }
  frame = requestAnimationFrame(draw);
}

function topicLabel() {
  const units = [...selectedUnits].sort(orderNumbers);
  const scope = grade+'. Sınıf · '+units.map(unit => unit+'.').join(', ')+' Ünite';
  const title = units.length===1 ? bank.get(grade).get(units[0]).title : '';
  return scope+(title ? ' · '+title : '');
}

function showScreen(id) {
  for (const screen of ['setup','race','summary']) $(screen).hidden = screen!==id;
  window.scrollTo(0,0);
}

function start(event) {
  event.preventDefault();
  if (!pool.length || phase==='play' || phase==='finish') return;
  effects.unlock();
  racers = horses.slice(0,playerCount).map(makeRacer);
  $('stations').style.setProperty('--players',playerCount);
  $('stations').replaceChildren(...racers.map(racer => racer.element));
  $('race-topic').textContent = topicLabel();
  phase = 'play';
  startedAt = previousFrame = performance.now();
  showScreen('race');
  $('race-close').focus({preventScroll:true});
  frame = requestAnimationFrame(draw);
}

function showResults() {
  phase = 'summary';
  effects.play('win');
  $('winner').textContent = winner.name;
  $('winner-score').textContent = goal+' / '+goal+' doğru';
  $('result-topic').textContent = topicLabel();
  const ranked = [...racers].sort((a,b) => b.progress-a.progress || a.wrong-b.wrong || a.index-b.index);
  let place = 0;
  $('ranking').replaceChildren(...ranked.map((racer,index) => {
    const previous = ranked[index-1];
    if (!previous || previous.progress!==racer.progress || previous.wrong!==racer.wrong) place = index+1;
    const row = document.createElement('tr');
    row.style.setProperty('--silk',racer.silk);
    for (const [column,value] of [place+'.',racer.name,racer.progress,racer.wrong].entries()) {
      const cell = document.createElement(column===1 ? 'th' : 'td');
      if (column===1) cell.scope = 'row';
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  }));
  showScreen('summary');
  $('winner').focus();
}

function close() {
  if (!portal) {
    location.assign('../');
    return;
  }
  if ((phase==='play' || phase==='finish') && !window.confirm('Yarış bitmeden çıkmak istiyor musun?')) return;
  cancelAnimationFrame(frame);
  stopQuestions();
  portal.close();
}

$('setup').onsubmit = start;
$('again').onclick = start;
$('retry').onclick = loadWords;
$('settings').onclick = () => {
  phase = 'setup';
  showScreen('setup');
  $('start').focus();
};
$('sound').onclick = () => {
  effects.set(!effects.enabled);
  $('sound').textContent = effects.enabled ? 'Ses açık' : 'Ses kapalı';
  $('sound').setAttribute('aria-pressed',String(effects.enabled));
};
for (const id of ['setup-close','race-close','result-close']) $(id).onclick = close;
showPicks();
loadWords();
