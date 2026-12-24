import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {advance,battle,spawn,deck} from '../ingilizce/papi-kusatma/engine.js'
assert.deepEqual(file('supabase/functions/papi-kusatma/engine.js'),file('ingilizce/papi-kusatma/engine.js'))
for(const n of [2,4]){
 const b=battle(1,n)
 advance(b,1799)
 assert(!b.done)
 advance(b,2000)
 assert(b.done&&b.tick===1800&&b.hp[0]===b.hp[1])
}
for(let stage=1;stage<=10;stage++){
 const b=battle(stage,1),c=battle(stage,1)
 for(let n=0;!b.done;n++){
  spawn(b,0,n%3);spawn(c,0,n%3)
  advance(b,b.tick+35)
  while(c.tick<b.tick)advance(c,c.tick+1)
 }
 assert.deepEqual(c,b)
 assert(b.hp[1]===0&&b.tick<1800)
 const loss=battle(stage,1)
 advance(loss,1800)
 assert(loss.hp[0]<loss.hp[1])
}
const words=[['one','bir'],['two','iki'],['three','üç'],['four','dört'],['ONE','bir']]
for(const q of deck(words)){
 assert.equal(new Set(q.options).size,4)
 assert(words.some(([w,t])=>q.word===w&&q.options[q.key]===t))
}
console.log('siege simulation and deck checks passed')
