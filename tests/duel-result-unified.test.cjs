'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('duel-result.js renders Prototype B markup for win, draw, and lose with rewards and crown', () => {
  const code = fs.readFileSync('ingilizce/duel-result.js', 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  const { markup } = sandbox.window.dmDuelResult;

  const winHtml = markup({
    outcome: 'win', gameBadge: '🎯 Sapan Düellosu', meta: '5 Soru',
    myName: 'Mert', opponentName: 'Papi', myScore: '42 XP', theirScore: '29 XP',
    xp: 300, gold: 50, teamPoints: 15
  });
  assert.match(winHtml, /dm-dr-banner is-win/);
  assert.match(winHtml, /KAZANDIN!/);
  assert.match(winHtml, /dm-dr-crown/);
  assert.match(winHtml, /\+300 XP/);
  assert.match(winHtml, /\+50 Altın/);
  assert.match(winHtml, /\+15 Takım/);

  const drawHtml = markup({ outcome: 'draw', opponentName: 'Ali', myScore: '20 XP', theirScore: '20 XP' });
  assert.match(drawHtml, /dm-dr-banner is-draw/);
  assert.match(drawHtml, /BERABERE!/);
  assert.doesNotMatch(drawHtml, /dm-dr-crown/);

  const loseHtml = markup({ outcome: 'lose', opponentName: 'Papi', myScore: '10 XP', theirScore: '35 XP' });
  assert.match(loseHtml, /dm-dr-banner is-lose/);
  assert.match(loseHtml, /İYİ MÜCADELE!/);
  assert.match(loseHtml, /🦜/);
});

test('All duel controllers and index.html wire dmDuelResult Prototype B', () => {
  const html = fs.readFileSync('ingilizce/index.html', 'utf8');
  assert.match(html, /duel-result\.css\?v=/);
  assert.match(html, /duel-result\.js\?v=/);

  for (const file of ['ingilizce/live-duel.js', 'ingilizce/sapan-duel.js', 'ingilizce/live-word-race.js']) {
    const src = fs.readFileSync(file, 'utf8');
    assert.match(src, /dmDuelResult/, file + ' should use unified dmDuelResult');
  }
});
