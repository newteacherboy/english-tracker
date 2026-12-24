import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
let handler,stored=null,clock=0,wins=0
globalThis.Deno={env:{get:()=>''},serve:f=>{handler=f}}
await import('../supabase/functions/papi-kusatma/index.ts')
const actor=randomUUID(),run=randomUUID()
globalThis.fetch=async(url,options)=>{
 if(url.includes('portal_sessions'))return Response.json([{role:'student',student_id:actor,expires_at:'2099-01-01'}])
 if(url.includes('word_bank'))return Response.json(Array.from({length:30},(_,i)=>({english:'word'+i,turkish:'kelime'+i})))
 const args=JSON.parse(options.body)
 assert.equal(args.p_actor,actor)
 if(args.p_op==='start')stored={run,state:args.p_state,rev:0}
 if(args.p_op==='save'){
  assert.equal(args.p_rev,stored.rev)
  stored.state=args.p_state;stored.rev++;stored.result=args.p_result
  if(stored.result==='win')wins++
 }
 return Response.json({ok:true,stage:1,quota:1,used:+!!stored,...stored,tick:clock})
}
const call=async (op,args={})=>(await handler(new Request('https://test.invalid',{method:'POST',body:JSON.stringify({op,t:'simulated-account-session',run,...args})}))).json()
assert.equal((await call('status')).used,0)
let r=await call('start')
assert(!r.question.key&&!r.state)
const card=()=>stored.state.cards[stored.state.n%stored.state.cards.length]
r=await call('answer',{rev:0,pick:(card().key+1)%4})
assert.equal(r.lock,40)
clock=39
r=await call('answer',{rev:1,pick:card().key})
assert.equal(r.total,1)
for(clock=40;clock<=1800&&!r.result;clock+=35){
 r=await call('answer',{rev:r.rev,pick:card().key})
 assert(!r.state)
}
assert.equal(r.result,'win')
await call('finish')
assert.equal(wins,1)
console.log('edge handler passed')
