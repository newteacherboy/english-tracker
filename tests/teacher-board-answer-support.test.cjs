const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = 'ingilizce/teacher-board/';
const src = fs.readFileSync(base + 'answer-support.js', 'utf8');
const load = () => import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
test('prepared answers are book and page scoped and independent of edits', async () => {
 const { getAnswerSupport } = await load();
 const a = getAnswerSupport('3', 15);
 assert.ok(a.lines.length > 0); a.lines.length = 0;
 assert.ok(getAnswerSupport('3', 15).lines.length > 0);
 assert.equal(getAnswerSupport('2', 15).lines.length, 0);
 assert.equal(getAnswerSupport('3', 9999).lines.length, 0);
 assert.notEqual(getAnswerSupport('5', 16).source, getAnswerSupport('5a', 16).source);
 assert.notEqual(getAnswerSupport('5a', 16).source, getAnswerSupport('5b', 16).source);
});
test('answer key URLs match the installed book catalog', async () => {
 const { getAnswerSupport } = await load();
 const index = JSON.parse(fs.readFileSync(base + 'book-media-index.json', 'utf8'));
 for (const book of ['3','4','5','5a','5b','6','7','8','9','10']) {
  const a = getAnswerSupport(book, 9999);
  const id = new URL(a.source).searchParams.get('resourceId');
  assert.ok(index[book].pages[a.sourcePage].qr.some(q => new URL(q.url).searchParams.get('resourceId') === id), book);
 }
});
