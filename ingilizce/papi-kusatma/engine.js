// Both clients and the authoritative service simulate one tick every 50 ms.
export function battle(stage,mode){
 const level=Math.min(2,Math.floor((stage-1)/3)),max=(400+level*100)*(mode===4?2:1)
 return {stage,mode,level,max,hp:[max,max],units:[],tick:0,bot:110,seq:0,done:false}
}
export function spawn(b,s,k){
 const life=[34,22,76][k]*(1+.28*b.level)
 b.units.push({x:s?998:202,s,k,y:290+((b.tick*17+k*9+s*11)%48),life,h:life,cd:0,slow:0,hit:0})
}
export function advance(b,to,impact=()=>{}){
 const {level,hp}=b,dt=.05
 while(!b.done && b.tick<to){
  b.tick++
  if(b.mode===1 && b.tick>=b.bot){
   spawn(b,1,[0,1,0,2,1,2][b.seq++%6])
   b.bot+=Math.max(54,118-6*b.stage)
  }
  for(const u of b.units){
   if(u.h<=0)continue
   const dir=u.s?-1:1,t=1-u.s,x=t?1015:185
   let target=null,dist=Math.abs(x-u.x)
   for(const v of b.units)if(v.s===t&&v.h>0&&Math.abs(v.x-u.x)<dist){target=v;dist=Math.abs(v.x-u.x)}
   u.cd--;u.slow--;u.hit--;u.walk=dist>(u.k===1?188:43)
   if(u.walk)u.x+=dir*dt*[120,87,69][u.k]*(u.slow>0?.6:1)
   else if(u.cd<=0){
    u.cd=[15,23,27][u.k]
    const dmg=[10,12,23][u.k]*(1+.28*level)
    if(target){
     target.h-=dmg;target.hit=3
     if(level===1)target.slow=30
     if(level===2)for(const v of b.units)if(v!==target&&v.s===t&&Math.abs(v.x-target.x)<66)v.h-=dmg*.4
    }else hp[t]=Math.max(0,hp[t]-[4,4,9][u.k]-level)
    impact({x:u.x,y:u.y-32,X:target?target.x:x,Y:target?target.y-25:260,life:.35})
   }
  }
  b.units=b.units.filter(u=>u.h>0)
  b.done=b.tick>=1800||Math.min(...hp)<=0
 }
}
export function shuffle(a){
 a=a.slice()
 for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function deck(rows,reverse=false){
 const seen=new Set(),translations=new Set(),items=[]
 for(let [en,tr] of shuffle(rows)){
  en=String(en||'').trim();tr=String(tr||'').trim()
  const e=en.toLowerCase(),t=tr.toLocaleLowerCase('tr')
  if(!e||!t||seen.has(e)||translations.has(t)||en.length>60||tr.length>70)continue
  seen.add(e);translations.add(t);items.push(reverse?[tr,en]:[en,tr])
 }
 if(items.length<4)throw Error('Bu ünitede yeterli farklı kelime yok.')
 return items.map(([word,a])=>{
  const options=shuffle([a,...shuffle(items.filter(x=>x[1]!==a)).slice(0,3).map(x=>x[1])])
  return {word,options,key:options.indexOf(a)}
 })
}
