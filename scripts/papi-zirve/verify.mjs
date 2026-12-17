import assert from 'node:assert/strict'
import {layout,newRun,drive,tickCode,verifyRun,award,canPush} from '../../supabase/functions/papi-zirve/engine.js'
import {rights,accept} from './ledger.js'

const profile={}
for(const [plan,remaining,expected] of [['free',1,1],['free',0,0],['pro',3,3],['premium_pro',null,Infinity]]){
 accept(profile,{plan,remaining});assert.equal(rights(profile),expected)
}
let won=0,failed=0,questions=0,pushed=0
for(let n=1;n<=50;n++){
 for(const seed of [31435,29718238,2147480103]){
  const s=newRun(layout(n,seed)),controls=[]
  for(let i=0;!s.done&&i<10800;i++){
   if(s.quest){
    controls.push(-1-s.quest.ids.indexOf(s.quest.answer));questions++
    award(s);s.quest=null;s.inv=Math.max(s.inv,1)
   }
   let next=s.l.items.find(o=>o.d>s.d-.4&&!o.used&&!['coin','check','end','slush','slick','heart','boost','guard','double'].includes(o.type))
   s.target=s.l.items.find(q=>q.type==='coin'&&q.d>s.d+.85&&!q.used)?.x||0
   const input={dir:0,hold:s.air,push:canPush(s)}
   if(input.push)pushed++
   if(next&&next.d-s.d<16){
    if(['bonus','ramp'].includes(next.type))s.target=next.x
    if(next.type==='roller'&&next.d-s.d<7&&!s.air)input.jump=true
    if(next.type==='bar'&&next.d-s.d<5)input.duck=true
    if(['rock','tree','log'].includes(next.type))s.target=Math.abs(next.x)>2.4?0:next.x>0?-3:3
   }
   const code=tickCode(s,input);controls.push(code);drive(s,code,()=>{})
  }
  assert(s.done)
  const result=verifyRun(n,seed,controls)
  assert(result)
  const expectWin=s.life>0&&!s.bearCaught&&!s.hitBySnow&&s.d>=s.l.len
  assert.deepEqual(result,{seed,coins:s.coins,hits:s.hits,ticks:Math.round(90*s.elapsed),won:expectWin})
  if(expectWin)won++;else failed++
  assert.equal(verifyRun(n,seed,controls.slice(0,-1)),null)
  assert.equal(verifyRun(n,seed,[...controls,5140]),null)
 }
}
assert.equal(verifyRun(1,1,[999999]),null)
assert.equal(verifyRun(1,1,[-2]),null)
assert.equal(verifyRun(1,1,Array(10804).fill(5140)),null)
assert.equal(verifyRun(1,1,[]),null)
assert(questions&&pushed)
console.log('Replayed 150 descents',{won,failed,questions,pushed})
