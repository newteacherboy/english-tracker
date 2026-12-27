from pathlib import Path as P
s=P('run.js').read_text()
def part(a,b):return s[s.index(a):s.index(b,s.index(a))]
def line(f,key):return next(l for l in P(f).read_text().splitlines() if key in l).replace('export ','')+'\n'
out="""// Generated from the client simulation. Only the server may issue rewards.
export function verifyRun(stage,seed,controls,ticks){
 if(!Number.isInteger(stage)||stage<1||stage>20||!Number.isInteger(seed)||seed<1||seed>2147483646||
    !Array.isArray(controls)||controls.length>4000||!Number.isInteger(ticks)||ticks<0||ticks>54000)return null
 const level=stage-1,{sin,cos,abs,max,min,exp}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,f)=>a+(b-a)*f
 const window={},on=false,$=()=>({}),sound=()=>{},note=sound,burst=sound,hunt=Array(20).fill([''])
 const gifts=Object.fromEntries('shield magnet slow double heart cache smoke turbo'.split(' ').map(k=>[k,[]]))
 let slow=0,double=0,heart=0,patrol=0,nextPatrol=5.1,elapsed=0,hasDistance=false
 function put(type,l,d,h=0){let a={type,l,d,h,base:l*laneX,o:{position:{}}};items.push(a);return a}
 // Only the seeded answer lane affects the replay. The client supplies the localized labels.
 function quizRow(k,answer,d){
  for(let l=-1;l<=1;l++){
   const item=put('quiz',l,d+120)
   item.quiz={word:['',''],correct:answer};item.center=l===0
  }
 }
 function recycle(i){items.splice(i,1)}
"""
out+=line('gear.js','const small=')+P('tracks.js').read_text().split('// Each')[1].split('const layouts')[1].split('const metal')[0].replace('export ','').join(['const layouts',''])
out+=part('const meterGoal','function persist')+part('function bonus','const hunters')+part('let lastContact','function selectHunter')+part("let mode='start'","const quiz=questions")+part("walls.push(","const signs=")+part('function row(','function quizRow(')+part('function act(k)','for(let b of document').replace(' recordInput(k)','')+part('function crash','function pose')
out+="""
 mode='run'
 pack(0);pack(1)
 let i=0
 for(let tick=0;tick<ticks;tick++){
   if(mode!=='run')return null
   while(i<controls.length&&controls[i]?.[0]===tick){
     const pair=controls[i++]
     if(!Array.isArray(pair)||pair.length!==2||!['Left','Right','Up','Down'].includes(pair[1]))return null
     act(pair[1])
   }
   run(1/90)
 }
 if(i!==controls.length)return null
 const won=mode==='celebrate'
 return {won,stars:won?1+Number(attempts>0&&words>=attempts*.8)+Number(!collisions):0,meters:Math.floor(dist),coins,seed,ticks}
}
"""
P('engine.js').write_text(out)
