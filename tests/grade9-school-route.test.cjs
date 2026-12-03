const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const SCHOOL=require('../ingilizce/school-curriculum.js');
const cards=Array.from({length:23},(_,i)=>({en:'sample word '+i,tr:'örnek '+i}));
test('grade nine follows the regular school question sequence with text clues',()=>{
 const standard=SCHOOL.build(cards.slice(0,4),cards,280151,true);
 for(let part=0;part<Math.ceil(cards.length/5);part++){
  const words=SCHOOL.stopWords(cards,part,cards,5),deck=SCHOOL.build(words,cards,290151+part,true);
  assert.equal(words.length,5);
  assert.deepEqual(deck.map(t=>t.kind),standard.map(t=>t.kind));
  assert(deck.every(t=>t.textOnly&&!t.picture&&!t.visualMatch));
  assert.deepEqual(deck[0].cards,words);
  assert.deepEqual(deck[1].cards,words);
  assert.equal(deck[3].listeningFallback,words.find(w=>w.en===deck[3].answer).tr);
  assert.equal(deck[5].papiCheck,true);
  assert.deepEqual(deck[5].pairs,words);
  assert.deepEqual(deck[7].pairs,words);
  assert.deepEqual(deck[11].cards.map(({en,tr})=>({en,tr})),words);
  for(const t of deck){
   const answer=t.kind==='teach'?true:t.kind==='review'?t.cards.map(c=>c.tr):t.kind==='match'?(t.papiCheck?t.pairs.slice(0,1):t.pairs):t.answer;
   assert(SCHOOL.grade(t,answer).correct,t.label);
  }
  const targets=deck.filter(t=>['choice','order','letters'].includes(t.kind)).map(t=>t.explanation.split(' — ')[0]);
  assert.deepEqual(words.map(w=>targets.filter(en=>en===w.en).length).sort(),[1,1,1,2,2]);
 }
 assert.equal(SCHOOL.stopWords(cards,0,cards).length,4);
});
test('browser and server still share one compiler',()=>assert.equal(fs.readFileSync('ingilizce/school-curriculum.js','utf8'),fs.readFileSync('supabase/functions/diji-api/school-curriculum.js','utf8')));
test('grade nine starts at its own first stop and the second remains gated',async()=>{
 const {computeStartPath,schoolStopProblem}=await import('../supabase/functions/diji-api/start-path.mjs');
 const units=[[],[],[],[280151,280152,290151,290152]];
 const profile={version:1,purpose:'school',educationStage:'high',startChoice:'new'};
 const path=computeStartPath({profile,classNo:9,units,done:[]});
 assert.equal(path.startGrade,9);assert.equal(path.maxGrade,9);assert.equal(path.schoolOpen,false);
 assert.equal(schoolStopProblem(path,{units,done:[]},290151),'');
 assert.notEqual(schoolStopProblem(path,{units,done:[]},290152),'');
 assert.equal(schoolStopProblem(path,{units,done:[290151]},290152),'');
 const eighth=computeStartPath({profile:{...profile,educationStage:'middle'},classNo:8,units,done:[280151,280152]});
 assert.equal(eighth.maxGrade,9);
});
