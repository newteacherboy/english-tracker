'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
test('optional game downloads launch together and remain idempotent',async()=>{
 const scripts=[],ctx={window:{},document:{getElementById:()=>null,head:{append(el){scripts.push(el)}},createElement:()=>({remove(){}}),dispatchEvent:()=>{}},Event,Set,Promise};
 ctx.window.yoToast=()=>{};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ingilizce/lazy-games.js'),'utf8'),ctx);
 const first=ctx.window.dmLazyGames.ready();
 assert.equal(scripts.length,3,'network fetches should begin together');
 assert.ok(scripts.some(s=>s.src.startsWith('solo-arcade.js?')),'arcade module must be loaded');
 assert.ok(!scripts.some(s=>s.src.startsWith('harf-bahcesi.js?')),'retired garden must not load for students');
 assert.ok(!scripts.some(s=>s.src.includes('kelime-rallisi')),'retired rally must not load for students');
 assert.ok(!scripts.some(s=>s.src.includes('meteor.js')),'retired Meteor does not load');
 assert.ok(scripts.every(s=>s.async===false),'evaluation order must remain stable');
 scripts.forEach(s=>s.onload());
 await first;
 await ctx.window.dmLazyGames.ready();
 assert.equal(scripts.length,3,'completed resources should not reload');
});

test('classroom shelf leaves engines idle and opens only the selected classroom game',async()=>{
 const scripts=[],calls=[],ctx={window:{dmTeacherPortalMode:true},document:{getElementById:()=>({classList:{contains:()=>true}}),querySelector:()=>null,head:{append(el){if(el.src)scripts.push(el)}},createElement:()=>({dataset:{},remove(){}}),dispatchEvent:()=>{}},MutationObserver:class{observe(){}},Event,Set,Promise};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ingilizce/lazy-games.js'),'utf8'),ctx);
 const w=ctx.window;
 await w.dmLazyGames.ready();
 assert.equal(scripts.length,0);
 const first=w.dmWordWheel.openFromCard();
 assert.deepEqual(scripts.map(s=>s.src.split('?')[0]),['word-wheel.js']);
 w.dmWordWheel={openFromCard:()=>calls.push('wheel')};
 scripts[0].onload();
 await first;
 await w.dmWordWheel.openFromCard();
 assert.deepEqual(calls,['wheel','wheel']);
 assert.equal(scripts.length,1);
 const next=w.dmPapiCards.open();
 assert.deepEqual(scripts.map(s=>s.src.split('?')[0]),['word-wheel.js','papi-cards.js']);
 w.dmPapiCards={open:()=>calls.push('cards')};
 scripts[1].onload();
 await next;
 assert.deepEqual(calls,['wheel','wheel','cards']);

 assert.equal(w.dmLazyGames.loadCategory('konu'),undefined);
 const catalog=w.dmLazyGames.loadCategory('all');
 const names=scripts.slice(2).map(s=>s.src.split('?')[0]);
 assert.deepEqual(names,['solo-arcade.js','harf-bahcesi.js','kelime-rallisi.js','mola-chapters.js','mola-core.js','mola-vakti.js']);
 assert.equal(w.dmLazyGames.loadCategory('all'),catalog);
 scripts.slice(2).forEach(s=>s.onload());
 await catalog;
});
