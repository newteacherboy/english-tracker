import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {worksheetAssignment,worksheetPublic} from '../supabase/functions/diji-api/worksheet-homework.mjs';
const require=createRequire(import.meta.url),Q=require('../ingilizce/teacher-worksheet-questions.js');
const curriculum=JSON.parse(readFileSync(new URL('../ingilizce/thematic-curriculum.json',import.meta.url),'utf8'));
test('all four learning levels offer theme-scoped unique worksheet questions',()=>{
 for(const level of Q.levels){
  const themes=Q.levelThemes(curriculum,level),units=themes.map(t=>t.id),words=Q.levelWords(curriculum,level,units);
  assert(themes.length>0);assert(words.every(q=>q.level===level&&units.includes(q.unit)));
  assert.equal(new Set(words.map(q=>q.id)).size,words.length);
  assert.equal(Q.takeBalanced(Q.makePool(words),units,50).length,50);
  assert(Q.levelWords(curriculum,level,[units[0]]).every(q=>q.unit===units[0]));
 }
});
test('digital worksheet CEFR is validated and independent of recipient grade',()=>{
 const questions=[{kind:'quiz',prompt:'book',choices:['kitap','elma','kalem'],correct:0}];
 const assignment=worksheetAssignment({grade:3,level:'B2',questions});
 assert.equal(assignment.payload.level,'B2');assert.equal(assignment.payload.grade,3);
 assert.equal(worksheetPublic(assignment.payload).level,'B2');
 assert(!('correct' in worksheetPublic(assignment.payload).questions[0]));
 assert.equal(worksheetAssignment({grade:3,level:'C1',questions}),null);
 assert.equal(worksheetAssignment({grade:0,level:'A1',questions}),null);
});
