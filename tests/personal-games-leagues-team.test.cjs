'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('game-result.css keeps solid card background and game-result.js blocks Teacher Portal mode', () => {
  const css = fs.readFileSync('ingilizce/game-result.css', 'utf8');
  assert.match(css, /\.dm-gr-card\s*\{[\s\S]*background:\s*linear-gradient\([\s\S]*!important/);
  assert.doesNotMatch(css, /\.dm-gr-card\s*\{[^}]*background:\s*transparent/);

  const code = fs.readFileSync('ingilizce/game-result.js', 'utf8');
  const teacherSandbox = { window: { dmTeacherPortalMode: true } };
  vm.runInNewContext(code, teacherSandbox);
  assert.equal(teacherSandbox.window.dmGameResult.open({ game: 'surf', title: 'Test' }), null);

  const studentSandbox = { window: { dmTeacherPortalMode: false } };
  vm.runInNewContext(code, studentSandbox);
  assert.deepEqual(
    Object.keys(studentSandbox.window.dmGameResult.THEMES),
    ['surf', 'sapan', 'goal', 'balikci', 'hazine', 'kafa', 'vinc']
  );
});

test('All 7 live personal games wire dmGameResult and teacher classroom games remain untouched', () => {
  for (const file of [
    'ingilizce/papi-dalga-sorfu.js',
    'ingilizce/papi-sapan-firtinasi.js',
    'ingilizce/word-goal-3d/game.js',
    'ingilizce/papi-kelime-avi/index.html',
    'ingilizce/papi-hazine-avi/src/game-main.mjs',
    'ingilizce/papi-kafa-kupasi/solo.html',
    'ingilizce/papi-vinc-operatoru/index.html'
  ]) {
    const src = fs.readFileSync(file, 'utf8');
    assert.match(src, /dmGameResult/, file + ' should integrate dmGameResult');
  }
  const kale = fs.readFileSync('ingilizce/kale-savaslari-3d/game.js', 'utf8');
  assert.doesNotMatch(kale, /dmGameResult/);
});

test('League rankings default to All-Time first and allow switching to Weekly', () => {
  const league = fs.readFileSync('ingilizce/league-ui.js', 'utf8');
  assert.match(league, /let mode='alltime'/);
  assert.match(league, /mode='alltime';selected=null/);
  assert.doesNotMatch(league, /if\(mode==='alltime'&&accessLevel\(\)<15\)/);

  const friends = fs.readFileSync('ingilizce/friends-ui.js', 'utf8');
  assert.match(friends, /setPeriod\('alltime'\)/);
});

test('Team game shelf uses the personal game launchers', () => {
  const team = fs.readFileSync('ingilizce/activity-ui.js', 'utf8');
  for (const title of [
    'Papi Balıkçı',
    'Papi Dalga Sörfü',
    'Kelime Golü 3D',
    'Papi Sapan Fırtınası',
    'Papi Farm',
    'Papi Hazine Avı',
    'Papi Dörtnala',
    'Papi Kafa Kupası',
    'Papi Vinç Operatörü',
    'Papi Kartopu'
  ]) {
    assert.ok(team.includes('label:\'' + title + '\''), 'Missing team premium game: ' + title);
  }
});
