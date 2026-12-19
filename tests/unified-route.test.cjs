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
