export function course(stage,seed){
 const n=(stage-1)%10,ride=n===5||n===9,world=Math.floor((stage-1)/10)
 let slots=ride?[[-.64,.13,16],[-.18,.26,21],[.06,-.05,17],[.57,.11,19],[.53,-.21,16]]:n===0?[[-.59,.131,16],[0,.14,20],[.57,-.03,14]]:n<4?[[-.58,.19,16],[0,-.006,15],[.55,.21,19],[.27,-.215,12]]:[[-.61,.17,17],[-.24,-.06,14],[.08,.21,20],[.51,-.012,15],[.49,-.25,12]]
 let rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let offset=stage===1?0:(rng()-.5)*.05
 return slots.map(([x,y,d],i)=>({x:x+offset,y:y+offset,d,axis:n||world?(i%2?1:2):0,phase:rng()*6.28,r:.124-world*.005,ride}))
}
export function position(t,stage,clock,aspect){
 const f=.493*t.d
 let x=(t.x+(t.axis===1?.132*Math.sin(clock*(.86+stage*.008)+t.phase):0))*aspect*f
 let y=3.15+(t.y+(t.axis===2?.085*Math.sin(clock*1.14+t.phase):0))*f
 const scale=t.r*f
 if(!t.ride)y=Math.max(scale+.64,y)
 if(x<-.14*f*aspect)y=Math.max(y,3.15+.012*f)
 return {x,y,scale}
}
export const BULL=.20
export const vocab='arrow:ok,bow:yay,target:hedef,forest:orman,river:nehir,castle:kale,sky:gökyüzü,cloud:bulut,ice:buz,water:su,shield:kalkan,gold:altın,treasure:hazine,dragon:ejderha,tree:ağaç,stone:taş,bridge:köprü,mountain:dağ,flight:uçuş,leaf:yaprak,fire:ateş,wind:rüzgâr,lightning:şimşek,feather:tüy,magic:sihir,fast:hızlı,slow:yavaş,bright:parlak,hidden:gizli,freeze:dondurmak,protect:korumak,find:bulmak,choose:seçmek,climb:tırmanmak,reach:ulaşmak,fly:uçmak,jump:zıplamak,win:kazanmak,frozen:donmuş,ancient:antik,island:ada,ship:gemi,sea:deniz,flag:bayrak,temple:tapınak,wall:duvar,winter:kış,snow:kar,knight:şövalye,crown:taç'.split(',').map(s=>s.split(':'))
export function verifyRun(stage,seed,controls){
 if(!Number.isInteger(stage)||stage<1||stage>50||!Number.isInteger(seed)||seed<1||!Array.isArray(controls)||controls.length>11)return null
 const slots=course(stage,seed),quizAt=seed%slots.length+1,hit=new Set()
 let ammo=slots.length+(stage<=30?4:3),asked=false,wrong=false,time=0,clock=0,bonus=false,need=false
 for(let e of controls){
 if(!Array.isArray(e)||e.length>7||wrong)return null
 let [i,x,y,t,a,ms]=e
 if(i==='answer'){
 if(!need||asked)return null
 asked=true;need=false;wrong=x!==vocab[(stage*7+seed)%vocab.length][stage%2];bonus=!wrong&&hit.size<slots.length;continue
 }
 if(need)return null
 if(i==='bonus'){
 if(!bonus||![0,1,2].includes(x))return null
 bonus=false;if(x===0)ammo++;continue
 }
 if(bonus||!ammo||hit.size===slots.length||!Number.isInteger(i)||i< -1||i>=slots.length||![x,y,t,a,ms].every(Number.isFinite)||t<clock||a<1||a>1.26||ms-time<160||ms>10800000||t>ms/1000+.4)return null
 ammo--;time=ms;clock=t
 if(i===-1)continue
 let p=position(slots[i],stage,t,a)
 if(hit.has(i)||Math.hypot(x-p.x,y-p.y)>p.scale*BULL+1e-7)return null
 hit.add(i)
 need=!asked&&hit.size===quizAt
 }
 if(need||bonus||(!wrong&&hit.size!==slots.length&&ammo))return null
 const won=asked&&!wrong&&hit.size===slots.length
 return {won,seed,ticks:Math.max(1,Math.floor(time*.03)),life:won?(ammo>=2?10:ammo?6:1):0}
}
