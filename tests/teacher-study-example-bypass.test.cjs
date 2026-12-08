'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function extractDcSekmeSec() {
  const src = fs.readFileSync('ingilizce/app-js/i01-raporlarimac.js', 'utf8');
  const start = src.indexOf('function dcSekmeSec(tab, btn)');
  const end = src.indexOf('// ===== ARAMA =====', start);
  assert.ok(start > 0 && end > start, 'dcSekmeSec function should be present');
  return src.slice(start, end);
}

function runDcSekmeSec({ teacherPortal, homeworkActive, listenedCount, totalCount }) {
  const fnCode = extractDcSekmeSec();
  let toast = '';
  const tabClasses = new Set();
  const btnClasses = new Set();
  const btn = { classList: { add: c => btnClasses.add(c), remove: c => btnClasses.delete(c) }, style: {} };
  const sandbox = {
    window: {
      dmTeacherPortalMode: teacherPortal,
      dmDersOdevModu: { active: () => homeworkActive }
    },
    dcSesDurdur: () => {},
    dcAktifKonuTamamlanmisMi: false,
    dcAnlatimOnaylandiMi: true,
    dcOrnekDinlenenSet: new Set(Array.from({ length: listenedCount }, (_, i) => i)),
    dcOrnekToplamSayisi: totalCount,
    dcAktifKategori: 'grammar',
    dcKategoriRenkleri: { grammar: { accent: '#f59e0b' } },
    dcToastGoster: msg => { toast = msg; },
    document: {
      querySelectorAll: () => [],
      getElementById: () => ({ classList: { add: c => tabClasses.add(c) } })
    }
  };
  vm.runInNewContext(fnCode + '\ndcSekmeSec("test", btn);', { ...sandbox, btn });
  return { openedTest: tabClasses.has('active'), toast };
}

test('Teacher panel Study allows opening Test without listening to all example sentences', () => {
  const res = runDcSekmeSec({ teacherPortal: true, homeworkActive: false, listenedCount: 0, totalCount: 5 });
  assert.equal(res.openedTest, true);
  assert.equal(res.toast, '');
});

test('Student homework Study still requires listening to all example sentences', () => {
  const studentRes = runDcSekmeSec({ teacherPortal: false, homeworkActive: true, listenedCount: 0, totalCount: 5 });
  assert.equal(studentRes.openedTest, false);
  assert.match(studentRes.toast, /tüm örnek cümleleri dinlemelisin/);

  const homeworkFlagRes = runDcSekmeSec({ teacherPortal: true, homeworkActive: true, listenedCount: 2, totalCount: 5 });
  assert.equal(homeworkFlagRes.openedTest, false);
  assert.match(homeworkFlagRes.toast, /tüm örnek cümleleri dinlemelisin/);

  const studentDoneRes = runDcSekmeSec({ teacherPortal: false, homeworkActive: true, listenedCount: 5, totalCount: 5 });
  assert.equal(studentDoneRes.openedTest, true);
});

test('study-ui.js gates example bypass strictly on dmTeacherPortalMode && !dmDersOdevModu.active()', () => {
  const src = fs.readFileSync('ingilizce/study-ui.js', 'utf8');
  assert.match(src, /const teacherDirectStudy=\(\)=>!!window\.dmTeacherPortalMode&&!window\.dmDersOdevModu\?\.active\?\.\(\);/);
  assert.match(src, /listened=detailReady&&\(teacherBypass\|\|dcOrnekDinlenenSet\.size>=dcOrnekToplamSayisi\)/);
});
