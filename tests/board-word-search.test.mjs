import test from 'node:test';
import assert from 'node:assert/strict';
import {wordSearchSteps,wordSearchInk} from '../ingilizce/teacher-board/word-search.js';
test('grade 2 classroom life page 35 has fourteen ordered answers, excluding the printed example',()=>{
  const steps=wordSearchSteps('2',35,0);
  assert.equal(steps.length,14);
  assert.equal(steps[0].value,'sharpener');
  assert.equal(steps.at(-1).value,'book');
  assert.equal(new Set(steps.map(s=>s.value)).size,14);
  assert.ok(!steps.some(s=>s.value==='glue'));
  for(const step of steps){
    const [x1,y1,x2,y2]=step.path;
    assert.ok([x1,x2].every(x=>x>=0&&x<=308));
    assert.ok([y1,y2].every(y=>y>=0&&y<=435));
    assert.equal(1+Math.round(Math.max(Math.abs(x2-x1)/15.2,Math.abs(y2-y1)/17.55)),step.value.length);
    assert.match(wordSearchInk(step),/^<line /);
  }
});
test('unregistered editions or activity regions are never given an unrelated puzzle',()=>{
  for(const args of [['3',35,0],['2',34,0],['2',35,1],['8m',35,0]])assert.deepEqual(wordSearchSteps(...args),[]);
});
