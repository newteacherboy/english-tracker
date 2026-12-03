const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const browser=require('../ingilizce/school-curriculum.js');
const server=require('../supabase/functions/diji-api/school-curriculum.js');
const migration=fs.readFileSync('supabase/migrations/20261202214600_grade10_stepwise_curriculum.sql','utf8');
const rows=JSON.parse(migration.split('$stepwise$')[1]);
const grouped=Array.from({length:8},(_,i)=>rows.filter(w=>w.unit_no===i+1));

test('every STEPWISE term is covered by a distinct five-card, text-only stop with the standard question sequence',()=>{
 const seenStops=new Set();
 for(const [i,bank] of grouped.entries()){
  const unit=i+1;
  const pool=bank.map(w=>({en:w.english,tr:w.turkish})).sort((a,b)=>a.en.localeCompare(b.en,'en'));
  assert.equal(new Set(pool.map(w=>browser.norm(w.en))).size,bank.length);
  assert.ok(bank.every(w=>w.english.trim()&&w.turkish.trim()&&w.source_pages));
  assert.ok(bank.filter(w=>w.type==='pattern'&&w.english.split(/\s+/).length<=9).length>=8);
  assert.match(browser.unitLabel(10,unit),new RegExp('^'+unit+'\\. Tema · '));
  const covered=new Set();
  for(let part=0;part<Math.ceil(pool.length/5);part++){
   const stop=300000+unit*100+51+part;
   assert(!seenStops.has(stop));seenStops.add(stop);
   const cards=browser.stopWords(pool,part,[],5);
   assert.equal(new Set(cards.map(w=>w.en)).size,5);
   assert(cards.every(w=>pool.includes(w)));
   cards.forEach(w=>covered.add(w.en));
   const tasks=browser.build(cards,pool,stop,true);
   assert.deepEqual(tasks,server.build(cards,pool,stop,true));
   assert.equal(tasks.length,12);
   assert.deepEqual(tasks[0].cards,cards);
   assert.deepEqual(tasks[1].cards,cards);
   assert(tasks.every(t=>t.textOnly&&t.schoolVersion===9&&!t.picture&&!t.visualMatch));
   const standard=browser.build(cards.slice(0,4),pool,280151,true);
   assert.deepEqual(tasks.map(t=>t.kind),standard.map(t=>t.kind));
   assert.equal(tasks[5].papiCheck,true);
   assert.deepEqual(tasks[11].cards.map(({en,tr})=>({en,tr})),cards);
   const targets=[];
   for(const task of tasks.slice(2)){
    if(['choice','order','letters'].includes(task.kind))targets.push(task.explanation.split(' — ')[0]);
    const answer=task.kind==='review'?task.cards.map(c=>c.tr):task.kind==='match'?(task.papiCheck?task.pairs.slice(0,1):task.pairs):task.answer;
    assert(server.grade(task,answer).correct);
    if(task.options){
     assert(task.options.includes(answer));
     assert.equal(new Set(task.options.map(browser.norm)).size,task.options.length);
    }
    if(task.kind==='letters')assert(cards.some(w=>w.en===task.answer));
   }
   assert.deepEqual(cards.map(w=>targets.filter(en=>en===w.en).length).sort(),[1,1,1,2,2]);
  }
  assert.equal(covered.size,pool.length);
 }
 assert.equal(seenStops.size,131);
});

test('grade 10 begins at its own first stop and follows grade 9 without opening grade 11',async()=>{
 const {computeStartPath,schoolStopProblem}=await import('../supabase/functions/diji-api/start-path.mjs');
 const units=[[],[],[],[280151,290151,290152,300151,300152]];
 const profile={version:1,purpose:'school',educationStage:'high',startChoice:'new'};
 const path=(grade,done=[],p=profile)=>computeStartPath({profile:p,classNo:grade,units,done});
 assert.equal(path(10).startGrade,10);
 assert.equal(path(9,[290151]).maxGrade,9);
 assert.equal(path(9,[290151,290152]).maxGrade,10);
 assert.equal(path(10,units[3]).maxGrade,10);
 assert.equal(path(11).maxGrade,8);
 assert.equal(path(9,[290151,290152],null).maxGrade,10);
 assert.equal(schoolStopProblem(path(10),{units,done:[]},300151),'');
 assert.notEqual(schoolStopProblem(path(10),{units,done:[]},300152),'');
 assert.equal(schoolStopProblem(path(10,[300151]),{units,done:[300151]},300152),'');
});

test('legacy and current registration accept grade 10 while levels append after the existing catalogue',async()=>{
 const {learnerClass}=await import('../supabase/functions/diji-api/learner-profile.mjs');
 const {catalog,soloGames}=await import('../supabase/functions/diji-api/solo-levels.mjs');
 const profile={version:1,purpose:'school',educationStage:'high'};
 assert.equal(learnerClass(profile,10,{requireHighGrade:true}),10);
 assert.equal(learnerClass({version:0,purpose:'school'},'10'),10);
 assert.equal(learnerClass(profile,12),12);
 assert.throws(()=>learnerClass(profile,null,{requireHighGrade:true}));
 const old=JSON.parse(fs.readFileSync('ingilizce/data/public-catalog/'+
  JSON.parse(fs.readFileSync('ingilizce/data/public-catalog/manifest.json')).words.file));
 const grade10=rows.map(w=>({...w,class_no:10}));
 for(const game of soloGames){
  const earlier=catalog(game,old.filter(w=>w.sinif!==10));
  const extended=catalog(game,[...old.filter(w=>w.sinif!==10),...grade10]);
  assert.deepEqual(extended.slice(0,earlier.length),earlier,game);
  assert(extended.length>earlier.length,game);
  assert(extended.slice(earlier.length).every(s=>s.classNo===10),game);
 }
});
