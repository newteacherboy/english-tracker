export const BIOMES=[
 {name:'Zümrüt Vadisi',bg:0x201a3b,rock:0x543654,dark:0x3a2541,crystal:0xae49f4,accent:0x2fe5a1,water:0x2acec8,lamp:0xffc46f},
 {name:'Mor Kristal Mağarası',bg:0x25113c,rock:0x633f83,dark:0x3e275d,crystal:0xe861ff,accent:0x946bff,water:0x9548dc,lamp:0xffbf69},
 {name:'Buzul Madeni',bg:0x122b4b,rock:0x38618c,dark:0x294766,crystal:0x6befff,accent:0xd9efff,water:0x27a8fa,lamp:0xeaffff},
 {name:'Lav Krallığı',bg:0x321425,rock:0x6c3a3e,dark:0x401e34,crystal:0xff6b47,accent:0xffc45c,water:0xf45e18,lamp:0xffd064},
 {name:'Elmas Krallığı',bg:0x251d45,rock:0x56518a,dark:0x3b315e,crystal:0x79f4f8,accent:0xffd780,water:0x3cd8df,lamp:0xffeb99}
]
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function course(stage,seed){
 const r=rng(seed),phase=r()*6.28,phase2=r()*6.28,len=240+stage*3.3,biome=BIOMES[Math.floor((stage-1)/10)]
 // Continuous curves through independent junctions: each of three lanes stays connected.
 const forks=[]
 for(let d=38;d<len-25;d+=40+r()*25)forks.push({d,sign:r()<.5?-1:1,w:1.1+r()*1.8})
 const split=d=>forks.reduce((sum,f)=>sum+(Math.abs(d-f.d)<15?f.w*Math.pow(Math.cos((d-f.d)/15*Math.PI*.5),2):0),0)
 const center=d=>Math.sin(d*.039+phase)*3.7+Math.sin(d*.066+phase2)*1.5
 const height=d=>Math.sin(d*.055+phase2)*.75+Math.sin(d*.021)*1.25
 const x=(d,l)=>center(d)+l*(2.65+split(d))
 const events=[]
 const e=(d,l,type)=>events.push({d,l,type,used:false})
 let prev=0
 for(let d=13;d<len-10;d+=8.3+r()*5.9){
  let l=clamp(prev+(r()<.42?(r()<.5?-1:1):0),-1,1);prev=l
  for(let j=0;j<4;j++)e(d+j*1.25,l,'gem')
  if(d<18)continue
  const slot=d+5.7,free=l,other=[-1,0,1].filter(n=>n!==free),chance=r()
  if(chance<.2)e(slot,free,'quiz')
  else if(chance<.38)e(slot,free,['magnet','shield','turbo','heart','double'][Math.floor(r()*5)])
  else if(chance<.82)e(slot,other[Math.floor(r()*2)],['rock','gap','beam','slush','fog','reverse','bat'][Math.floor(r()*7)])
  else e(slot,other[0],'rock'),e(slot,other[1],r()<.5?'beam':'gap')
 }
 // At least one optional bonus question in every run, early in play.
 e(31,0,'quiz'); e(49,1,'magnet');e(62,-1,'shield')
 // Remove competing objects within the same lane around protected objects.
 for(const special of events.filter(o=>o.type==='quiz'))for(const o of events)if(o!==special&&o.l===special.l&&Math.abs(o.d-special.d)<4&&o.type!=='gem'&&o.type!=='quiz')o.used=true
 return {stage,seed,len,biome,events:events.filter(o=>!o.used).sort((a,b)=>a.d-b.d),forks,x,height,center}
}
