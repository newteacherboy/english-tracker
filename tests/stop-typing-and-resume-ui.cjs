const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const curriculum = require('../ingilizce/school-curriculum.js');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.DIJI_CHROMIUM, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const words = [
      { en: 'desk', tr: 'sıra' }, { en: 'crayon', tr: 'boya kalemi' },
      { en: 'Come to the board.', tr: 'Tahtaya gel.' }, { en: 'classroom', tr: 'sınıf' }
    ];
    let cursor = 9;
    const tasks = curriculum.build(words, words, 240151, true);
    const root = path.resolve(__dirname, '../ingilizce');
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api') {
        const answers = Object.fromEntries(Array.from({ length: cursor }, (_, i) =>
          [i, { complete: true, correct: true, firstCorrect: true, misses: 0 }]));
        return route.fulfill({ json: { ok: true, tasks, words, answers } });
      }
      if (url.pathname === '/') {
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
          <meta name="viewport" content="width=device-width,initial-scale=1">
          <link rel="stylesheet" href="thematic-learning.css">
          <link rel="stylesheet" href="learning-question-v1.css">
          <link rel="stylesheet" href="parkur-question-parity.css">
          <section id="tab-dunya" style="height:3000px">Parkur durakları</section>
          <script>
            let aktifOgrenciAdi = 'Ada', yo = { altin: 0 }, apiURL = '/api';
            localStorage.setItem('ing_token','fixture');
            window.DijiScoreRules = { calculate: ({base}) => ({puan:base}) };
            window.headerEnerjiYukle = async () => { window.genelEnerjiKalan = 19; };
            window.headerEnerjiGoster = energy => {
              (window.energyPaints ??= []).push(energy);
              window.genelEnerjiKalan = energy;
            };
            window.SpeechRecognition = function FixtureRecognition() {};
            const viewport = new EventTarget();
            Object.assign(viewport, { height: 844, offsetTop: 0, scale: 1 });
            Object.defineProperty(window, 'visualViewport', { value: viewport });
          </script>` + ['app-js/i18-kullanici.js', 'learning-core.js', 'verified-games.js', 'thematic-learning.js',
          'school-curriculum.js', 'school-lesson.js'].map(file => `<script src="${file}"></script>`).join('') });
      }
      const file = path.join(root, url.pathname.slice(1));
      return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
    });
    await page.goto('https://school.test/');
    const openStop = () => page.evaluate(async cards => {
      localStorage.removeItem('dm_school_shared_v1:Ada:240151');
      await dmSchoolLesson.start({ D: { no: 240151, sinif: 4, unite: 1, kelimeler: cards },
        b: 0, d: 2, pool: cards, onFinish: () => {} });
    }, words);
    await page.evaluate(() => {
      window.answerEffects = 0;
      for (const method of ['dogru', 'yanlis']) {
        const original = OC[method];
        OC[method] = function (...args) { window.answerEffects++; return original.apply(this, args); };
      }
    });
    await openStop();
    assert.deepEqual(await page.evaluate(() => [answerEffects, energyPaints, OC.aktif.dogru]), [0, [19], 7]);
    await page.locator('.ml-entry-start').click();
    assert.equal(await page.locator('.ml-progress span').textContent(), '8 / 11 soru');
    assert.equal(await page.locator('.ml-task [data-stop-picture], .ml-task .ml-image-choices').count(), 0);
    assert.equal(await page.locator('.ml-task .ml-speaker').count(), 1);
    assert.equal(await page.locator('.ml-task [data-answer]').count(), tasks[9].options.length);

    await page.evaluate(() => dmThematicLearning.close(true));
    cursor = tasks.length;
    await openStop();
    await page.locator('.ml-entry-start').click();
    await page.locator('[data-speaking-write]').click();
    const input = page.locator('.ml-speaking-form input');
    await input.pressSequentially('de');
    await page.evaluate(() => {
      Object.assign(visualViewport, { height: 360, offsetTop: 125 });
      visualViewport.dispatchEvent(new Event('resize'));
      visualViewport.dispatchEvent(new Event('scroll'));
    });
    await page.waitForFunction(() => document.querySelector('#dmStoryLesson').style.getPropertyValue('--ml-view-top') === '125px');
    assert.equal(await input.inputValue(), 'de');
    assert.equal(await input.evaluate(element => element === document.activeElement), true);
    const layout = await page.locator('#dmStoryLesson').evaluate(dialog => {
      const form = dialog.querySelector('form').getBoundingClientRect();
      return { top: dialog.getBoundingClientRect().top, bottom: form.bottom,
        mapOpacity: getComputedStyle(document.querySelector('#tab-dunya')).opacity };
    });
    assert.equal(layout.top, 125);
    assert(layout.bottom <= 125 + 360, JSON.stringify(layout));
    assert.equal(layout.mapOpacity, '0');
    await input.pressSequentially('sk');
    await page.locator('.ml-speaking-form button').click();
    assert.equal(await page.locator('[data-speaking-count]').textContent(), '2 / 4 kart');
    await page.evaluate(() => dmThematicLearning.close(true));
    assert.equal(await page.locator('#tab-dunya').evaluate(map => getComputedStyle(map).opacity), '1');
    assert.deepEqual(errors, []);
    console.log('PASS stop resume, text-only translation and final typing during viewport pan/resize');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
