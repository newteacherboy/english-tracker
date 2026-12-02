const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const SCHOOL=require('../ingilizce/school-curriculum.js');
const cards=Array.from({length:23},(_,i)=>({en:'sample word '+i,tr:'örnek '+i}));
test('grade nine has five teaching cards and two assessed targets per card, even at the end of a theme',()=>{
 for(let part=0;part<Math.ceil(cards.length/5);part++){
  const words=SCHOOL.stopWords(cards,part,cards,5),deck=SCHOOL.build(words,cards,290151+part,true);
  assert.equal(words.length,5);assert.equal(deck.length,12);assert(deck.every(t=>t.textOnly&&!t.picture&&!t.visualMatch));
  const counts=new Map(words.map(w=>[w.en,0]));
  for(const t of deck){const answer=t.kind==='teach'?true:t.kind==='review'?t.cards.map(c=>c.tr):t.answer;
   assert(SCHOOL.grade(t,answer).correct);
   if(t.kind==='teach')continue;
   const key=t.kind==='review'?t.cards[0].en:t.explanation.split(' — ')[0];counts.set(key,counts.get(key)+1);
  }
  assert.deepEqual([...counts.values()],[2,2,2,2,2]);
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
