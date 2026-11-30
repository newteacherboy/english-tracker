const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Learning Path resolves every bilingual curriculum card and example', async () => {
  const root = path.join(__dirname, '../ingilizce');
  const curriculum = require(path.join(root, 'thematic-curriculum.json'));
  const manifest = require(path.join(root, 'parkur-word-pool-v1.json'));
  const window = {fetch: async () => ({ok: true, json: async () => manifest})};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'route-questions.js'), 'utf8'), {window});
  const pool = window.DMWordImagePool;
  const checked = new Set();
  for (const chapter of curriculum.chapters) {
    for (const card of [...chapter.cards, ...chapter.examples, ...(chapter.themeReview || [])]) {
      const url = await pool.resolve(card.en, card.tr);
      assert.ok(url, 'Missing image in stop ' + chapter.routeNumber + ': ' + card.en);
      if (!url.startsWith('assets/') || checked.has(url)) continue;
      assert.ok(fs.statSync(path.join(root, url)).size > 0, url);
      checked.add(url);
    }
  }
  const art = (en, tr) => pool.resolve(en, tr);
  assert.match(await art('There are two sheep.', 'İki koyun var.'), /there-are-two-sheep-/);
  assert.match(await art('The chicken is on the farm.', 'Tavuk çiftlikte.'), /the-chicken-is-on-the-farm-/);
  assert.equal(await art('There are two sheep.', 'İki tavuk var.'), null);
  assert.notEqual(await art('train', 'tren'), await art('train', 'antrenman yapmak'));
});
