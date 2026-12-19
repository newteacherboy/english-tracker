const test=require('node:test'),assert=require('node:assert/strict');
const U=require('../ingilizce/unified-route.js');
const school=(no,grade,done=false,available=true)=>({no,b:0,d:no,grade,done,available});
const chapter=(id,cefr,done=false,available=true)=>({id,cefr,title:'1. Durak · Hello',routeNumber:id-999,done,available});
test('catalog de-duplicates bilingual pairs, not distinct meanings, preserving provenance',()=>{
 const p=U.pool([{en:' Apple ',tr:'Elma',grade:1,unit:2},{en:'apple',tr:'meyve',grade:2}], [{id:1000,cefr:'A1',cards:[{en:'APPLE',tr:'elma'}]}]);
 assert.equal(p.size,2);assert.deepEqual(p.get(U.pairKey('apple','elma')).sources.map(s=>s.source),['school','thematic']);
});
test('mixed plan retains every native identity, source, reward ordinal and completion',()=>{
 const a=[school(210151,1,true),school(210152,1),school(250151,5,false,false)];
 const b=[chapter(1000,'A1',true),chapter(1001,'A1'),chapter(1156,'A2',false,false)];
 const {steps,current}=U.plan(a,b,{purpose:'school',grade:1});
 assert.equal(steps.length,6);assert.equal(new Set(steps.map(s=>s.key)).size,6);
 assert.equal(steps.filter(s=>s.done).length,2);
 assert.equal(steps.find(s=>s.no===210152).rewardNumber,2);
 assert.equal(steps.find(s=>s.id===1156).rewardNumber,157);
 assert.equal(steps.find(s=>s.id===1156).available,false);
 assert.equal(steps[current].id,210152);
 assert.deepEqual(steps.filter(s=>s.source==='school').map(s=>s.no),a.map(s=>s.no));
});
test('native progress chooses matching level and preserves locked stops',()=>{
 const a=[school(210151,1),school(250151,5)];
 const b=[chapter(1000,'A1'),{...chapter(1156,'A2'),current:true},chapter(1312,'B1',false,false)];
 const {steps,current}=U.plan(a,b,{purpose:'independent',grade:5});
 assert.equal(steps[current].id,1156);
 assert.equal(steps.find(s=>s.id===1312).available,false);
});
test('alternates native next stop without writing any completion',()=>{
 const a=[school(210151,1,true),school(210152,1)],b=[chapter(1000,'A1')];
 const {steps,current}=U.plan(a,b,{purpose:'school',grade:1});
 assert.equal(steps[current].source,'thematic');assert.equal(a[1].done,false);assert.equal(b[0].done,false);
});
test('mixed source identities cannot collide and replay does not create a completion',()=>{
 const {steps}=U.plan([school(1000,1,true,false)],[chapter(1000,'A1',false,false)]);
 assert.equal(steps.length,2);assert.equal(steps.find(s=>s.source==='school').available,true);
 assert.equal(steps.find(s=>s.source==='thematic').done,false);
});
test('empty pool and plan are safe',()=>{assert.equal(U.pool([],[]).size,0);assert.deepEqual(U.plan([],[]),{steps:[],current:0});});

const data=require('../supabase/functions/thematic-learning/unified-route-content.json');
const schoolData=require('../supabase/functions/diji-api/unified-route-content.json');
const original=require('../ingilizce/thematic-curriculum.json').chapters;
const Core=require('../ingilizce/learning-core.js'),V8=require('../ingilizce/thematic-v8-candidate.js');
const School=require('../ingilizce/school-curriculum.js');
test('frozen server order is shared, complete and gives every fifth/tenth stop the same position',()=>{
 assert.deepEqual(data,schoolData);assert.equal(data.order.length,1835);assert.equal(new Set(data.order).size,1835);
 assert(original.every(c=>data.order.includes(c.id)));assert.equal(Object.keys(data.schoolCandidates).length,80);
 const result=U.plan([{no:210151,grade:1,available:true}],[{id:1000,cefr:'A1',available:true}],{order:data.order});
 assert.deepEqual(result.steps.map(s=>[s.id,s.rewardNumber]),[[1000,1],[210151,4]]);
});
test('all 412 new thematic decks preserve 3 originals and grade one existing school word',()=>{
 for(const c of original){
   const extra=data.thematicExtra[c.id];assert(extra,c.id);
   assert(!c.cards.some(w=>Core.norm(w.en)===Core.norm(extra.en)),c.id);
   const tasks=V8.build({...c,mixedCard:extra},original.find(x=>x.id===c.previousId),3,original);
   assert.equal(tasks.length,14,c.id);assert.equal(tasks[0].lessonCards.length,4,c.id);
   assert(c.cards.every(w=>tasks[0].lessonCards.some(x=>x.en===w.en&&x.tr===w.tr)),c.id);
   assert(tasks.at(-1).cards.some(w=>w.en===extra.en&&w.tr===extra.tr),c.id);
   for(const t of tasks){const a=t.kind==='teach'?true:t.kind==='match'?t.pairs:t.kind==='review'?t.cards.map(c=>c.tr):t.answer;assert(Core.grade(t,a).correct,c.id+' '+t.label);}
 }
});
test('school candidate cards all reference the original thematic content; mixed school decks keep existing words and 10 scored questions',()=>{
 const known=new Set(original.flatMap(c=>c.cards.map(w=>U.pairKey(w.en,w.tr))));
 for(const cards of Object.values(data.schoolCandidates))for(const w of cards)assert(known.has(U.pairKey(w.en,w.tr)));
 const native=[{en:'table',tr:'masa'},{en:'chair',tr:'sandalye'},{en:'cup',tr:'fincan'},{en:'door',tr:'kapı'},{en:'window',tr:'pencere'}];
 for(const g of [1,2,5,8,9,10]){
  const extra=data.schoolCandidates[g+':1'].find(w=>!native.some(n=>School.norm(n.en)===School.norm(w.en)||School.norm(n.tr)===School.norm(w.tr)));
  const base=native.slice(0,g>=9?5:4),words=[...base,extra],tasks=School.build(words,words,200000+g*10000+151,g<9,true);
  assert.equal(tasks.length,12);assert.equal(tasks[0].cards.length,base.length+1);assert.equal(tasks[0].routeMixVersion,1);
  assert(tasks.at(-1).cards.some(w=>w.en===extra.en&&w.tr===extra.tr));
  for(const t of tasks){const a=t.kind==='teach'?true:t.kind==='match'?t.pairs:t.kind==='review'?t.cards.map(c=>c.tr):t.answer;assert(School.grade(t,a).correct,g+' '+t.label);}
 }
});

test('shared frontier opens earlier gaps, leaves future locked, and does not invent completions',async()=>{
 const {unifiedFrontier,unifiedStopAllowed}=await import('../supabase/functions/thematic-learning/unified-access.mjs');
 const order=[1000,210151,1001,210152,1002,210153];
 assert.equal(unifiedFrontier(order,{startCefr:'A1'},[1002],[]),1,'legacy school IDs must not impersonate thematic completion');
 const frontier=unifiedFrontier(order,{startCefr:'A1'},[210152],[]);
 assert.equal(frontier,5);
 assert(unifiedStopAllowed(order,frontier,1001));assert(!unifiedStopAllowed(order,frontier,210153));
 const school=[{no:210151,grade:1,done:false,available:false},{no:210152,grade:1,done:true},{no:210153,grade:1,available:true}];
 const chapters=[{id:1000,cefr:'A1'},{id:1001,cefr:'A1',available:false},{id:1002,cefr:'A1'}];
 const R=require('../ingilizce/unified-route.js').plan(school,chapters,{order,frontier});
 assert.equal(R.steps[R.current].id,1002);assert(R.steps.slice(0,5).every(s=>s.available));assert(!R.steps[5].available);
 assert.equal(R.steps.filter(s=>s.done).length,1);
});

test('named regions preserve the frozen route order, statuses and every stop',()=>{
 const U=require('../ingilizce/unified-route.js');
 const steps=Array.from({length:1835},(_,i)=>({id:i+1000,routeNumber:i+1,available:i<196,done:i<75}));
 const regions=U.regions(steps);
 assert.equal(regions.length,30);
 assert.equal(new Set(regions.map(g=>g.name)).size,30);
 assert.equal(regions[0].name,'Merhaba Limanı');assert.equal(regions.at(-1).name,'Ustalık Zirvesi');
 assert.deepEqual(regions.flatMap(g=>g.rows),steps);
 assert(regions.every(g=>g.rows.length===61||g.rows.length===62));
 assert.equal(regions.find(g=>g.rows.includes(steps[195])).index,3);
 assert.equal(regions.flatMap(g=>g.rows).filter(s=>s.done).length,75);
 assert.equal(regions.flatMap(g=>g.rows).filter(s=>s.available).length,196);
});

test('confirmed frontier, including old gaps, takes precedence over stale local lock/completion hints',()=>{
 const U=require('../ingilizce/unified-route.js');
 const order=[1000,210151,1001,210152,1002];
 const school=[{no:210151,grade:1,available:false},{no:210152,grade:1,done:true}];
 const thematic=[{id:1000,cefr:'A1',available:false},{id:1001,cefr:'A1'},{id:1002,cefr:'A1',available:true}];
 const r=U.plan(school,thematic,{order,frontier:3});
 assert.deepEqual(r.steps.map(s=>s.available),[true,true,true,false,false]);
 assert.equal(r.steps[r.current].id,1001);
 assert.equal(r.steps[0].done,false);assert.equal(r.steps[1].done,false);
});
