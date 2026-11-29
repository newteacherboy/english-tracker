const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('resource popups do not schedule background work or change balances',async()=>{
 const window={};const yo={totalXp:123,altin:45};
 const context={window,yo,matchMedia:()=>({matches:false})};
 vm.runInNewContext(fs.readFileSync('ingilizce/odul-animasyon.js','utf8'),context);
 window.dmRewardFx.result({xp:5,gold:3},'finished');
 window.dmRewardFx.capture({daily:true,amount:5});
 window.dmRewardFx.sync('xp','gold');
 await window.dmRewardFx.fly({kind:'gold',amount:3});
 assert.deepEqual(yo,{totalXp:123,altin:45});
 assert.equal(typeof window.dmRewardFx.combo,'function');
 assert.equal(typeof window.dmRewardFx.countUp,'function');
});
