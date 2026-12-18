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
const QUESTIONS=[
 ['Which one is a key?','key',[['key','🔑'],['apple','🍎'],['book','📘']]],
 ['Find the crystal.','crystal',[['crystal','💎'],['ball','⚽'],['banana','🍌']]],
 ['Which animal can fly?','bird',[['bird','🐦'],['cat','🐈'],['fish','🐟']]],
 ['Find the star.','star',[['star','⭐'],['flower','🌻'],['leaf','🍃']]],
 ['Which one is a light?','lamp',[['lamp','💡'],['clock','⏰'],['car','🚗']]],
 ['What is red?','apple',[['apple','🍎'],['lemon','🍋'],['grapes','🍇']]],
 ['Where is the moon?','moon',[['moon','🌙'],['sun','☀️'],['tree','🌲']]],
 ['Which one is a book?','book',[['book','📗'],['hat','🎩'],['shoe','👟']]],
 ['Pick the helmet.','helmet',[['helmet','⛑️'],['cup','☕'],['umbrella','☂️']]],
 ['Which one is a bridge?','bridge',[['bridge','🌉'],['mountain','⛰️'],['cloud','☁️']]],
 ['Which one is a tool?','hammer',[['hammer','🔨'],['cake','🍰'],['sock','🧦']]],
 ['What is yellow?','banana',[['banana','🍌'],['cherry','🍒'],['blueberry','🫐']]],
 ['“Hızlı” means…','fast',[['fast',''],['slow',''],['small','']]],
 ['“Karanlık” means…','dark',[['dark',''],['cold',''],['short','']]],
 ['Choose the opposite of “up”.','down',[['down',''],['left',''],['open','']]]
]
const rewardNames={magnet:'Kristal mıknatısı',shield:'Buz kalkanı',turbo:'Turbo',heart:'Ekstra can',double:'Çift kristal',slush:'Yavaşladın!',fog:'Sisli geçit!',reverse:'Ters kontroller!'}

export function verifyRun(selected,runSeed,controls){
 if(!Number.isInteger(runSeed)||runSeed<1||runSeed>2147483646||!Array.isArray(controls)||controls.length>3200)return null
 let c,s,questionQueue,mode='run',ticks=0,i=0,q
 const record=()=>{},speak=record,flash=record,message=record,tune=record
 c=course(selected,runSeed);s={d:0,lane:0,target:0,life:3,coins:0,speed:0,air:0,tuck:0,shield:0,turbo:0,magnet:0,double:0,slush:0,fog:0,reverse:0,invuln:0,hitFlash:0,hits:0,elapsed:0,mode:'ready',rival:null,nextRival:9,events:c.events,seed:runSeed,correct:0,prevD:0}
 questionQueue=QUESTIONS.map((_,i)=>i);const r=rng(runSeed^0x32);for(let i=questionQueue.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[questionQueue[i],questionQueue[j]]=[questionQueue[j],questionQueue[i]]}

 s.speed=11
 function finish(won){mode=won?'win':'fail'}
 function openQuiz(){mode='quiz';if(!questionQueue.length)questionQueue=QUESTIONS.map((_,i)=>i);q=QUESTIONS[questionQueue.shift()]}
 function move(dir){if(!s||mode!=='run')return;record(dir===1?'r':'l');s.target=clamp(s.target+dir*(s.reverse>0?-1:1),-1,1);speak(190,.075,'triangle',.025,45)}
function jump(){if(!s||mode!=='run'||s.air>0)return;record("u");s.air=.78;s.tuck=0;tune('jump')}
function tuck(){if(!s||mode!=='run'||s.air>0)return;record("d");s.tuck=.95;speak(135,.1,'triangle',.035,-44)}
function power(kind){
 if(kind==='heart'){s.life=Math.min(3,s.life+1)}
 else if(kind==='shield')s.shield=8
 else if(kind==='slush'||kind==='fog'||kind==='reverse')s[kind]=3.2
 else s[kind]=7
 message(rewardNames[kind]);tune(['slush','fog','reverse'].includes(kind)?'hit':'good');flash(['slush','fog','reverse'].includes(kind)?'#bd70ff':'#fff1a2')
}
function damage(){
 if(s.invuln>0)return
 if(s.shield>0){s.shield=0;s.invuln=.85;message('Kalkan seni korudu!');flash('#8afff2');return}
 s.life--;s.hits++;s.invuln=1.15;s.hitFlash=1;s.speed*=.68;tune('hit');flash('#ff536f');message('Bir can gitti!')
 if(s.life<=0)finish(false)
}

 function tick(dt){
 ticks++;const a=s;for(const k of ['air','tuck','shield','turbo','magnet','double','slush','fog','reverse','invuln','hitFlash'])a[k]=Math.max(0,a[k]-dt)
 const desired=(11+selected*.075+Math.min(9,a.elapsed*.29))*(a.turbo>0?1.32:1)*(a.slush>0?.55:1)
 a.speed+=(desired-a.speed)*Math.min(1,dt*2.2)
 a.lane+=(a.target-a.lane)*Math.min(1,dt*10.5)
 a.prevD=a.d;a.d+=a.speed*dt;a.elapsed+=dt
 if(a.elapsed>a.nextRival&&!a.rival&&a.d<c.len-38){a.rival={d:a.d+15,lane:a.target===1?0:1,passed:false};message('Rakip köstebek geldi!');a.nextRival=a.elapsed+22}
 if(a.rival){const r=a.rival;if(r.fall){r.fall+=dt;r.d+=r.v*dt;r.v*=Math.exp(-dt*1.12);if(r.fall>1.52)a.rival=null}
  else {r.d+=Math.max(6,a.speed*.80+Math.sin(a.elapsed)*2)*dt;r.lane+=(Math.sin(a.elapsed*.48)*.9-r.lane)*dt*.26
  if(!r.passed&&a.d>r.d+1.4){r.passed=true;a.coins+=4;message('Rakibi geçtin! +4 kristal');tune('good')}
  if(!r.passed&&Math.abs(r.d-a.d)<1.1&&Math.abs(r.lane-a.lane)<.50){r.fall=.001;r.v=a.speed*1.09;r.side=r.lane>=a.lane?1:-1;r.passed=true;damage()}
  if(r.d<a.d-14||r.d>c.len+2)a.rival=null}
 }
 if(mode!=='run')return
 for(const o of a.events){
  if(o.used)continue
  const behind=o.d<a.d-.85,near=o.d>=a.prevD-.25&&o.d<=a.d+.67,side=Math.abs(o.l-a.lane)
  if(o.type==='gem'&&a.magnet>0&&Math.abs(o.d-a.d)<3.1){o.used=true;a.coins+=a.double>0?2:1;tune('gem');continue}
  if(near&&side<.57){
   o.used=true
   if(o.type==='gem'){a.coins+=a.double>0?2:1;tune('gem')}
   else if(o.type==='quiz'){openQuiz();break}
   else if(['rock','gap','beam','bat'].includes(o.type)){
    const jumpHeight=a.air>0?Math.sin(Math.PI*a.air/.78):0
    if(o.type==='beam'&&a.tuck>.12||['rock','gap'].includes(o.type)&&jumpHeight>.40){a.coins++;message('Güzel hamle! +1 kristal',.75)}
    else damage()
   }else power(o.type)
   if(mode!=='run')break
  }else if(behind)o.used=true
 }
 if(a.d>=c.len&&mode==='run')finish(true)

 }
 while(ticks<7200){
  while(i<controls.length&&controls[i]?.[0]===ticks){
   const item=controls[i++];if(!Array.isArray(item)||item.length!==2)return null
   const cmd=item[1]
   if(mode==='quiz'){
    if(cmd!=='skip'&&!q[2].some(x=>x[0]===cmd))return null
    if(cmd===q[1]){s.coins+=5;s.shield=8;s.magnet=5}
    mode='run';s.invuln=.9
   }else if(cmd==='l'||cmd==='r')move(cmd==='l'?-1:1)
   else if(cmd==='u')jump()
   else if(cmd==='d')tuck()
   else return null
  }
  if(mode!=='run')return null
  tick(1/60)
  if(mode==='win'||mode==='fail')return i===controls.length?{won:mode==='win',ticks,seed:runSeed,hits:s.hits,coins:s.coins}:null
 }
 return null
}
