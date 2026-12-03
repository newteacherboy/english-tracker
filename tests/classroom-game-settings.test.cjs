'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');

function fixture(file) {
  const { window: w } = new JSDOM('<body></body>', {
    url: 'https://classroom.test/ingilizce/?baslangic=1',
    runScripts: 'outside-only'
  });
  const load = (name, edit = source => source) => w.eval(edit(readFileSync('ingilizce/' + name, 'utf8')));
  load('teacher-portal-boot.js');
  w.dmTeacherPortalMode = true;
  w.sessionStorage.setItem('dm_tp_session', JSON.stringify({ name: 'Teacher A' }));
  w.dmTeacherPortal = { beforeGame: async () => true };
  w.eval("var aktifOgrenciAdi='Önizleme',apiURL='/fixture';");
  w.masterKelimeHavuzu = [2, 5].flatMap(sinif => [1, 2, 3].flatMap(unite =>
    ['yellow', 'green', 'white', 'purple'].map((word, i) => ({
      sinif, unite, ingilizce: word + sinif + unite, turkce: ['sarı', 'yeşil', 'beyaz', 'mor'][i] + sinif + unite
    }))));
  load(file, source => source.replace("await import('./word-wheel-vocabulary.js?v=1')", '({ WHEEL_VOCABULARY: [] })'));
  const $ = selector => w.document.querySelector(selector);
  const select = (selector, value) => {
    const field = $(selector);
    field.value = value;
    field.dispatchEvent(new w.Event('change', { bubbles: true }));
  };
  return { w, $, select };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test('settings persist per teacher and game, independent of the preview participant', () => {
  const { w } = fixture('cumle-yarisi.js');
  try {
    const settings = w.dmTeacherDevice.gameSettings('sentence-race');
    settings.save({ classNo: 5 });
    w.sessionStorage.setItem('dm_tp_session', JSON.stringify({ name: 'Teacher A', participant: { name: 'Another' } }));
    assert.equal(w.dmTeacherDevice.gameSettings('sentence-race').load().classNo, 5);
    assert.equal(w.dmTeacherDevice.gameSettings('word-goal').load(), null);
    w.sessionStorage.setItem('dm_tp_session', JSON.stringify({ name: 'Teacher B' }));
    assert.equal(w.dmTeacherDevice.gameSettings('sentence-race').load(), null);
    settings.save({ classNo: 2 });
    assert.equal(settings.load().classNo, 5);
    w.dmTeacherPortalMode = false;
    assert.equal(w.dmTeacherDevice.gameSettings('sentence-race'), null);
  } finally { w.close(); }
});

test('Cümle Yarışı restores class, multiple units, player count and sound', () => {
  const { w, $, select } = fixture('cumle-yarisi.js');
  try {
    w.dmSentenceRace.open();
    select('[data-class]', '5');
    select('[data-players]', '4');
    $('[data-unit="2"]').click();
    $('[data-unit="3"]').click();
    $('[data-sound]').checked = false;
    $('[data-start]').click();
    assert.equal(w.document.querySelectorAll('[data-side]').length, 4);
    $('.dm-sr-overlay').dmGameFrameActions.back();
    assert.equal($('[data-class]').value, '5');
    assert.equal($('[data-players]').value, '4');
    assert.equal($('[data-sound]').checked, false);
    assert.deepEqual([...w.document.querySelectorAll('[data-unit].selected')].map(b => b.dataset.unit), ['2', '3']);
    $('[data-unit="3"]').click();
    w.dmSentenceRace.close();
    w.dmSentenceRace.open();
    assert.equal($('[data-unit="3"]').getAttribute('aria-pressed'), 'true', 'an abandoned edit is not persisted');
  } finally { w.close(); }
});

test('Kelime Golü restores the class, selected units, names and sound after a match', async () => {
  const { w, $, select } = fixture('kelime-golu.js');
  try {
    let now = 1000, update;
    w.Date.now = () => now;
    w.setInterval = fn => { update = fn; return 1; };
    w.dmKelimeGolu.open('duo');
    select('[data-grade]', '5');
    $('[data-units] input[value="1"]').click();
    $('[data-units] input[value="2"]').click();
    $('[data-units] input[value="3"]').click();
    $('[data-name="0"]').value = 'Mavi';
    $('[data-name="1"]').value = 'Kırmızı';
    $('[data-sound]').click();
    $('[data-start]').click();
    await settle();
    now += 101000;
    update();
    $('[data-again]').click();
    assert.equal($('[data-grade]').value, '5');
    assert.deepEqual([...w.document.querySelectorAll('[data-units] input:checked')].map(b => b.value), ['2', '3']);
    assert.equal($('[data-name="0"]').value, 'Mavi');
    assert.equal($('[data-name="1"]').value, 'Kırmızı');
    assert.equal($('[data-sound]').getAttribute('aria-pressed'), 'false');
  } finally { w.close(); }
});

test('Papi Kartları restores the chosen class, unit and name when reopened', async () => {
  const { w, $, select } = fixture('papi-cards.js');
  try {
    await w.dmPapiCards.open();
    select('#pcGrade', '5');
    select('#pcUnit', '2');
    $('#pcName').value = 'Sınıf Mavisi';
    $('.pc-setup').dispatchEvent(new w.Event('submit', { cancelable: true }));
    assert.ok($('.pc-card'));
    w.dmPapiCards.close();
    await w.dmPapiCards.open();
    assert.equal($('#pcGrade').value, '5');
    assert.equal($('#pcUnit').value, '2');
    assert.equal($('#pcName').value, 'Sınıf Mavisi');
    w.dmPapiCards.close();
    w.masterKelimeHavuzu = w.masterKelimeHavuzu.filter(word => word.sinif !== 5);
    await w.dmPapiCards.open();
    assert.equal($('#pcGrade').value, '2');
    assert.equal($('#pcUnit').value, '');
  } finally { w.close(); }
});

test('Kelime Çarkı restores choices after a successful start and ignores rejected starts', async () => {
  const { w, $, select } = fixture('word-wheel.js');
  try {
    let reject = false;
    w.fetch = async (_url, options) => {
      const body = JSON.parse(options.body);
      const players = (body.names || []).map(name => ({ name, score: 0, correct: 0, wrong: 0 }));
      const reply = body.islem === 'kelimeCarkiBaslat'
        ? { ok: !reject, runId: 'fixture', finished: true, mode: body.mode, sinif: body.sinif, unite: body.unite, players }
        : { ok: true, liste: [] };
      return { ok: true, json: async () => reply };
    };
    await w.dmWordWheel.open();
    select('#wwGrade', '5');
    select('#wwUnit', '2');
    $('[data-mode="2"]').click();
    $('#wwName1').value = 'Mavi';
    $('#wwName2').value = 'Kırmızı';
    $('.ww-setup').dispatchEvent(new w.Event('submit', { cancelable: true }));
    await settle();
    $('.ww-new').click();
    assert.equal($('#wwGrade').value, '5');
    assert.equal($('#wwUnit').value, '2');
    assert.equal($('#wwName1').value, 'Mavi');
    assert.equal($('#wwName2').value, 'Kırmızı');
    assert.ok($('[data-mode="2"]').classList.contains('selected'));
    reject = true;
    select('#wwUnit', '3');
    $('.ww-setup').dispatchEvent(new w.Event('submit', { cancelable: true }));
    await settle();
    w.dmWordWheel.close();
    await w.dmWordWheel.open();
    assert.equal($('#wwUnit').value, '2');
  } finally { w.close(); }
});
