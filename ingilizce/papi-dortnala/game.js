'use strict';

if(new URLSearchParams(location.search).has('embedded')) document.documentElement.classList.add('embedded');

const get = id => document.getElementById(id);
const gates = [
  ['Horse', 'At', 'Kedi'], ['Jump', 'Zıpla', 'Dur'], ['Road', 'Yol', 'Nehir'],
  ['Fast', 'Hızlı', 'Yavaş'], ['Tree', 'Ağaç', 'Çiçek'], ['Bridge', 'Köprü', 'Ev'],
  ['Fence', 'Çit', 'Kapı'], ['Hill', 'Tepe', 'Vadi'], ['Field', 'Tarla', 'Göl'],
  ['Forest', 'Orman', 'Şehir'], ['Turn', 'Dön', 'Otur'], ['Ahead', 'İleride', 'Geride'],
  ['River', 'Nehir', 'Dağ'], ['Across', 'Karşıya', 'Yukarı'], ['Finish', 'Bitiş', 'Başlangıç']
];
const target = 5;
let turn, cleared, gateIndex, deadline, clock, transition, running;
const controls = get('action');

function button(label, action) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.onclick = action;
  return el;
}

function tick() {
  if (!running) return false;
  const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
  const goal='Tur '+turn+' · '+cleared+'/'+target+' kapı';
  if(get('gate-count').textContent!==goal)get('gate-count').textContent=goal;
  if(get('gate-time').textContent!==left+' sn')get('gate-time').textContent=left+' sn';
  get('progress').toggleAttribute('data-urgent',left<=10);
  if (left) return true;
  finish();
  return false;
}

function nextGate() {
  if (!tick()) return;
  const [word, answer, distractor] = gates[gateIndex % gates.length];
  get('prompt').textContent = word;
  const choices = Math.random() < .5 ? [answer, distractor] : [distractor, answer];
  controls.replaceChildren(...choices.map(choice => button(choice, () => {
    if (!tick()) return;
    if (choice !== answer) {
      get('feedback').textContent = 'Bu kapı yanlış. Diğer kapıyı dene.';
      [...controls.children].find(el => el.textContent === choice).disabled = true;
      return;
    }
    cleared++;
    gateIndex++;
    get('feedback').textContent = 'Doğru kapı!';
    if (cleared === target) {
      get('prompt').textContent = 'Bitiş çizgisi';
      controls.replaceChildren(button('Bitişe ulaş', () => {
        if (!tick()) return;
        clearInterval(clock);
        running = false;
        controls.replaceChildren();
        get('feedback').textContent = 'Tur tamamlandı! Sıradaki parkur hazırlanıyor…';
        transition = setTimeout(() => beginTurn(turn + 1), 1000);
      }));
    } else if (turn >= 2 && cleared % 2 === 0) showObstacle();
    else nextGate();
  })));
}

function showObstacle() {
  get('prompt').textContent = 'Önünde bir çit var';
  controls.replaceChildren(button('Zıpla', () => {
    if (!tick()) return;
    controls.replaceChildren();
    get('rider').classList.add('jump');
    transition = setTimeout(() => {
      get('rider').classList.remove('jump');
      nextGate();
    }, 420);
  }));
}

function beginTurn(next) {
  clearTimeout(transition);
  clearInterval(clock);
  turn = next;
  cleared = 0;
  if (turn === 1) gateIndex = Math.floor(Math.random() * gates.length);
  deadline = performance.now() + 60000;
  running = true;
  get('intro').hidden = true;
  get('race').hidden = false;
  get('progress').hidden = false;
  get('rider').hidden = false;
  get('track').classList.add('running');
  get('feedback').textContent = '';
  clock = setInterval(tick, 150);
  nextGate();
}

function finish() {
  clearTimeout(transition);
  clearInterval(clock);
  running = false;
  get('track').classList.remove('running');
  get('rider').classList.remove('jump');
  const reason = cleared === target
    ? 'Bitiş çizgisine ulaşmadan süre doldu.'
    : 'Süre doldu. ' + (target - cleared) + ' doğru kapı daha gerekiyordu.';
  get('feedback').textContent = reason;
  controls.replaceChildren(button('Tekrar oyna', () => beginTurn(1)));
  window.dmGameResult?.open({
    game:'dortnala', badge:'🏇 Papi Dörtnala', emblem:'🏇', tag:'Tur '+turn, title:'Süre doldu', quote:reason,
    stats:[{icon:'🏇',value:cleared+'/'+target,label:'Doğru kapı'}],
    primaryLabel:'Tekrar oyna', onPrimary:()=>beginTurn(1),
    closeLabel:'Oyunlara dön', onClose:closeGame
  });
}
function closeGame() {
  if (window.frameElement?.dmDortnalaClose) window.frameElement.dmDortnalaClose();
  else location.href = '../';
}
get('close').onclick = closeGame;
get('start').onclick = () => beginTurn(1);
