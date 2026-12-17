import {layout} from '../../supabase/functions/papi-zirve/engine.js'
import {step,jump,ask,award,newRun,stars} from '../../supabase/functions/papi-zirve/engine.js'
import assert from 'node:assert/strict'
let powers=new Set,all=[],passive=[],events={},mon=[]
for(let n=1;n<=50;n++){
 const l=layout(n)
 const q=l.items.filter(i=>i.type==='bonus')
 assert(q.length>=2&&q.length<=3)
 assert(l.items.filter(i=>i.type==='coin').length>=l.goal)
 assert(l.items.filter(i=>i.type==='check').length===1)
 assert(l.boss===(n%5===0))
 for(let it of q){
  let s=newRun(l),q=ask(s,it);assert(q.ids.includes(q.answer));award(s);powers.add(q.power)
  assert(s.life===3);assert(s.questions===1)
 }
 for(let mode=0;mode<3;mode++){
 let s=newRun(layout(n)),hold=false,sid=0
 function event(type,k){
 events[type]=(events[type]||0)+1
 if(type==='quiz'){if(mode===2)award(s);s.quest=null}
 if(type==='jump'&&k&&mode)hold=true
 if(type==='land')hold=false
 }
 let dt=1/80
 for(let i=0;i<8500&&!s.done;i++){
 let next=s.l.items.find(q=>q.d>=s.d-.35&&!q.used&&!['coin','check','end','slush','slick','boost','double','guard','heart'].includes(q.type))
 const aim=s.l.items.find(q=>q.d>=s.d+.85&&!q.used&&q.type==='coin')
 if(mode){
 s.target=aim?.x||0
 if(next&&next.d-s.d<16){
 let dd=next.d-s.d
 if(s.l.items.some(it=>it.type==='rock'&&it.d===next.d+1&&Math.abs(it.x+next.x)<.01)){s.target=0}
 else if(next.type==='bonus'){
   s.target=mode===2?next.x:-next.x*.55
 }else if(next.type==='roller'){if(dd>4&&dd<7&&!s.air)jump(s,event)}
 else if(next.type==='ramp')s.target=next.x
 else if(next.type==='bar'){if(dd<7)s.tuck=1.21}
 else if(next.type==='tree'||next.type==='rock'||next.type==='log')s.target=Math.abs(next.x)>2.4?0:next.x>0?-3:3
 }
 }
 step(s,dt,{hold,dir:0},event)
 if(!Number.isFinite(s.x+s.d+s.v+s.speed))throw new Error("nan")
 }
 if(!mode)passive.push(s.d>=s.l.len?n:0)
 else (mode===1?all:mon).push([n,s.d>=l.len?1:0,s.hits,s.coins,s.questions,s.l.goal,Math.round(s.elapsed),stars(s).every(Boolean)])
 }
}
console.log('effects',powers,'events',events)
console.log('Passive cleared',passive.filter(Boolean).length)
for(let [i,k] of [all,mon].entries()){
 console.log(i?'Bonus runs':'No rewards',k.filter(a=>a[1]===1).length,'perfect',k.filter(a=>a[7]).length,'short coins',k.filter(a=>a[3]<a[5]).map(a=>a[0]),'failed',k.filter(a=>a[1]===0))
 console.log('example',k[0],k[4],k[49])
}

assert.equal(all.length,50)
assert.equal(mon.length,50)
assert.equal(powers.size,6)
for(const result of all.concat(mon))assert.equal(result[1],1,'Pist tamamlanamadı '+result[0])
