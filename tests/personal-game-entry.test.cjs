const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../ingilizce/personal-game-entry.js','utf8');
function fixture(results){
 let calls=[],token='student-token',seq=0,wallet=[];
 const window={headerEnerjiGoster:(value,max)=>wallet.push([value,max]),yoToast(){},genelEnerjiBittiGoster(){}};
 const context={window,sessionStorage:{getItem:()=>''},localStorage:{getItem:()=>token},crypto:{randomUUID:()=>String(++seq)},AbortSignal,document:{addEventListener(){}},fetch:async(_url,req)=>{
  calls.push(JSON.parse(req.body)); const result=results.shift(); if(result instanceof Error)throw result;
  return {ok:result.ok,status:result.ok?200:409,json:async()=>result};
 }};
 vm.runInNewContext(source,context);
 return {window,calls,wallet,change:()=>token='other'};
}
test('new launch charges exactly once; uncertain retry retains request key',async()=>{
 const f=fixture([Error('offline'),{ok:true,energy:20,energyMax:25},{ok:true,energy:15,energyMax:25}]);
 assert.equal(await f.window.dmPersonalGameEntry('farm'),false);
 assert.equal(await f.window.dmPersonalGameEntry('farm'),true);
 assert.equal(f.calls[0].entryId,f.calls[1].entryId);
 assert.equal(await f.window.dmPersonalGameEntry('farm'),true);
 assert.notEqual(f.calls[1].entryId,f.calls[2].entryId);
 assert.deepEqual(f.wallet,[[20,25],[15,25]]);
});
test('insufficient energy and classroom mode deny launch',async()=>{
 const f=fixture([{ok:false,code:'energy',energy:4,energyMax:25}]);
 assert.equal(await f.window.dmPersonalGameEntry('balikci'),false);
 f.window.dmTeacherPortalMode=true;
 assert.equal(await f.window.dmPersonalGameEntry('farm'),false);
 assert.equal(f.calls.length,1);
 assert.deepEqual(f.wallet,[[4,25]]);
});
test('invalid game and wrong account are not charged',async()=>{
 const f=fixture([]);
 assert.equal(await f.window.dmPersonalGameEntry('parkur'),false);
 assert.equal(await f.window.dmPersonalGameEntry('farm','old-account'),false);
 assert.equal(f.calls.length,0);
});
