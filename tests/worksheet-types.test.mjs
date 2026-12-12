import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {worksheetAssignment,gradeWorksheet} from '../supabase/functions/diji-api/worksheet-homework.mjs';
const require=createRequire(import.meta.url),Q=require('../ingilizce/teacher-worksheet-questions.js');
const curriculum=JSON.parse(readFileSync(new URL('../ingilizce/thematic-curriculum.json',import.meta.url),'utf8'));
test('worksheet types stay within the requested selection and keep PDF and assignment answers aligned',()=>{
 for(const level of Q.levels){
  const units=Q.levelThemes(curriculum,level).map(t=>t.id),words=Q.levelWords(curriculum,level,units);
  const types=Q.types.filter(t=>!t.visual).map(t=>t.id),pool=Q.makeTypedPool(words,{selectedTypes:types});
  for(const selectedTypes of [types,['matchText'],['scramble']]){
   const qs=Q.takeTyped(pool,units,20,selectedTypes);if(!qs.length)continue;
   assert.equal(new Set(qs.map(q=>q.targetId)).size,qs.length);
   assert(qs.every(q=>selectedTypes.includes(q.type)));
   const deck=Q.assignmentDeck(qs),printed=Q.printable(qs);
   assert.equal(deck.length,printed.answers.length);
   for(const [i,a] of printed.answers.entries())assert.equal(deck[i].choices[deck[i].correct],a.answer);
   const assignment=worksheetAssignment({grade:3,level,questions:deck});assert(assignment);
   assert.equal(gradeWorksheet(assignment.payload,deck.map(q=>q.correct)).score,100);
  }
 }
});

test('validated sentence blanks use the original correct option',()=>{
 const words=[{id:'s1',en:'I like apples.',tr:'Elmaları severim.',unit:1}];
 const blanks=[{targets:['I like apples.'],question:{prompt:'I like ___.',hint:'Elmaları severim.',answer:'apples',choices:['apples','pears','oranges']}}];
 const pool=Q.makeTypedPool(words,{selectedTypes:['blank'],blanks});
 assert.equal(pool.length,1);
 const deck=Q.assignmentDeck(pool);
 assert.equal(deck[0].choices[deck[0].correct],'apples');
});

test('fresh sets prefer unused targets and retain the answer among three primary school options',()=>{
 const selectedTypes=['enTr'];
 const words=Array.from({length:24},(_,i)=>({unit:1,id:String(i),en:'word'+i,tr:'anlam'+i}));
 const pool=Q.makeTypedPool(words,{grade:3,selectedTypes});
 const previous=Q.takeTyped(pool,[1],10,selectedTypes).map(q=>[q.targetId,q.type]);
 const variants=Q.freshSets(pool,[1],10,selectedTypes,[previous]);
 assert.equal(variants.length,4);
 for(const {set,score} of variants){
  assert.equal(score,0);
  assert.equal(new Set(set.map(q=>q.targetId)).size,10);
  assert(set.every(q=>q.choices.length===3&&q.choices.includes(q.answer)));
 }
});
