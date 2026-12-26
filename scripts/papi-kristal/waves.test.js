import test from 'node:test'
import assert from 'node:assert/strict'
import {formation, strength, interval, waveCount} from './waves.js'
import {verifyRun} from './verify.js'
import fixtures from './fixtures.json' with {type:'json'}

test('All stages increase pressure and end with one dragon',()=>{
 assert.equal(waveCount,10)
 for(let stage=1;stage<=50;stage++){
  let last=0
  for(let w=1;w<=waveCount;w++){
   const pack=formation(stage,w)
   assert.equal(pack.split('5').length-1,w===10?1:0)
   const hp=[...pack].reduce((sum,k)=>sum+strength(stage,w,+k,0),0)
   assert.ok(hp>last,stage+'/'+w)
   if(w>1)assert.ok(interval(stage,w)<interval(stage,w-1))
   last=hp
  }
 }
})
for(const {n,c,result} of fixtures)test('Ten-wave replay, stage '+n,()=>{
 const {wave,...expected}=result
 assert.equal(wave,10)
 assert.equal(expected.won,true)
 assert.deepEqual(verifyRun(n,1,c),expected)
 assert.equal(verifyRun(n,1,c.slice(0,c.findLastIndex(row=>row[1]==='wave'))),null)
})
