// Pure deterministic simulation. Shared by the Three.js client and the Edge verifier.
const pi=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
export function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const worlds=['Kar Vadisi','Donmuş Göl','Buz Mağarası','Gece Ormanı','Fırtına Zirvesi']
const names=['Çam Patikası','Kütük Geçidi','Uçan Kanatlar','Buz Kemeri','Çığdan Kaçış','Kırmızı Bayrak','Teleferik Yolu','Keskin Viraj','Kayıp Kulübe','Büyük Çığ',
'Göl Kıyısı','İnce Buz','Buz Adaları','Sisli Koy','Kıyıya Kaçış','Kaygan Dönüş','Beyaz Rıhtım','Kristal Kıyı','Göl Yarışı','Kopan Buz',
'Mavi Tünel','Kristal Kapı','Buz Sarkıtları','Derin Geçit','Dağ Çöküyor','Gizli Kemer','Donuk Yankı','Kayıp Rota','Işık Süzmesi','Son Çıkış',
'İlk Yıldız','Fenerli Patika','Mor Zirveler','Ay Işığı','Gece Kaçışı','Kara Çamlar','Kuzey Işığı','Sessiz Yol','Kutupyıldızı','Karanlık Çığ',
'Bulutların Üstü','Beyaz Rüzgâr','Sis Duvarı','Yüksek Uçuş','Zirve Kaçışı','Sonsuz Viraj','Buz Fırtınası','Son Rampa','Kartal Yuvası','Son Çığ']
export function layout(n,seed=0){
 let world=Math.floor((n-1)/10),step=(n-1)%10+1,r=random((n*731)^(seed>>>0)),boss=n%5===0, len=370+step*25+world*41
 let bear=[1,3].includes(n%5),rival=[1,2].includes(n%5)
 let goal=8+Math.floor(n*.29),base=11+.36*step+world*.86+(boss?1.66:0),phase=r()*pi*2
 let c=d=>(5.5+world*.45)*Math.sin(d/(24-step*.43)+phase)+2.2*Math.sin(d/13+phase/2)
 let h=d=>-.152*d+1.14*Math.sin(d/18+phase)+.36*Math.sin(d/9)
 let items=[],put=(type,d,x,v=0)=>items.push({type,d,x,v,used:false,off:false})
 let qa=[n===1?57:Math.round(.18*len),Math.round(.61*len)]
 if(n>5 && !boss)qa.push(Math.round(len*.868))
 for(let i=0;i<qa.length;i++)put('bonus',qa[i],(i%2===0?1:-1)*(n===1?1.67:2.65),i)
 let ramp=[Math.round(len*.32),Math.round(len*.745)]
 if(n===3||n>10)ramp.push(Math.round(.46*len))
 for(let j=0;j<ramp.length;j++)put('ramp',ramp[j],j%2===0?-.35:1.5)
 let skip=(d)=>qa.some(v=>Math.abs(v-d)<16)||ramp.some(v=>d>v-16&&d<v+20)||Math.abs(d-len*.5)<9
 for(let d=boss||bear?54:30;d<len-15;d+=Math.max(14,26-step*.55-world*1.5)+r()*6){
  if(skip(d))continue
  let x=r()<.5?-2.86:2.86
  let typ=['rock','log','tree','rock','bar'][Math.floor(r()*5)]
  if(d<=35){x=-3.45;typ=n===2?'log':'rock'}
  else if(n>1&&r()<.34&&typ!=='bar')x=(r()-.5)*1.6
  if(typ==='bar')x=Math.sign(x)*1.86
  if(n===1&&typ==='bar')typ='log'
  put(typ,d,x)
  if(n>3&&Math.abs(x)>2 && r()<.22+world*.06)put('rock',d+1,-x)
 }
 // Timed pickups occupy distinct approach windows. Purple traps are always avoidable.
 const newItems=['double','slush','boost','slick','heart','guard']
 const pickupHeights=[.102,.248,.404,.552,.691,.829]
 function clearSlot(target,minGap){
 for(let i=0;i<=19;i++){
  const d=Math.round(target)+(i%2?1:-1)*Math.ceil(i/2)
  if(d<32||d>len-21||items.some(o=>Math.abs(o.d-d)<(o.type==='bonus'?15:o.type==='ramp'?13:minGap)))continue
  return d
 }
 }
 for(let j=0;j<6;j++){
 const d=clearSlot(pickupHeights[j]*len,9.2)
 if(!d)continue
 const side=(j%2===0?1:-1)*(n%2?1:-1)
 put(newItems[j],d,side*(j===0?1.36:j===1||j===3?2.54:2.08))
 }
 for(let frac of [.433,.93]){
 let d=clearSlot(frac*len,10.6)
 if(d)put('roller',d,0,(n%2?1:-1))
 }
 // Alternate clear corridors with lines of star coins.
 for(let j=0,d=13;d<len-8;d+=4.65,j++){
  if(j%7>4)continue
  let x=d<29?0:3.1*Math.sin((d-26)/19+phase)
  for(let v of items){
   if(v.type==='bonus'&&Math.abs(v.d-d)<12)x=v.x
   if(v.type==='ramp'&&Math.abs(v.d-d)<16)x=v.x
   if(['tree','rock','log','bar'].includes(v.type)&&Math.abs(v.d-d)<10&&Math.abs(v.x-x)<(v.type==='bar'?3:2.2))x=v.x>0?-1.6:1.6
  }
  if(items.some(v=>Math.abs(v.d-d)<4.2&&v.type==='bonus'||Math.abs(v.d-d)<3.45&&['double','slush','slick','guard','heart','boost','roller'].includes(v.type)))continue
  const rd=ramp.find(v=>d>v-5&&d<v+16)
  put('coin',d,x,rd==null?0:d<rd?(d-rd+5)*.245:1.19+Math.max(0,Math.sin((d-rd)/16*pi))*2.05)
 }
 put('check',len*.5,0);put('end',len,0)
 items.sort((a,b)=>a.d-b.d)
 return {n,seed,bear,rival,world,name:names[n-1],step,len,goal,boss,items,base,h,c}
}
export const pickups=['double','slush','boost','slick','heart','guard']
export function rollerX(it,elapsed){return it.v*4.05*Math.sin(elapsed*1.61+it.d*.084)}

const questions=[
 ['Which one opens the gate?','key','mitten','mug','Geçit açıldı','tunnel'],
 ['Which one keeps your hand warm?','mitten','key','snowman','Buz kalkanı','shield'],
 ['Which one can you drink from?','mug','carrot','tree','Jeton mıknatısı','mag'],
 ['Which one rings?','bell','gift','carrot','Turbo','turbo'],
 ['What can you wear on your head?','hat','tree','mug','Bir can daha','life'],
 ['Which one has five points?','star','bell','gift','Uzun uçuş','flight'],
 ['Which one has a ribbon?','gift','snowman','star','Jeton mıknatısı','mag'],
 ['Which one grows in the forest?','tree','key','hat','Buz kalkanı','shield'],
 ['Which one is a vegetable?','carrot','gift','bell','Turbo','turbo'],
 ['Which one is made of snow?','snowman','mitten','hat','Uzun uçuş','flight']
]
const variants=[
 ['What fits in the lock?', 'What do we need to unlock the gate?', 'Find the key to the secret path.'],
 ['Find the red mitten.', 'Which one covers your fingers?', 'My hand is cold. What should I wear?'],
 ['Find the blue mug.', 'Which one has a handle?', 'I want hot chocolate. What do I need?'],
 ['Which one makes a ringing sound?', 'Can you find the golden bell?', 'Which one goes ding-dong?'],
 ['Find the purple hat.', 'What keeps your ears warm?', 'Which one has a pom-pom on top?'],
 ['Find the golden star.', 'Which shape can you see in the night sky?', 'Which one belongs at the top of a Christmas tree?'],
 ['Find the red present.', 'Which one can I unwrap?', 'Look for the box with a bow.'],
 ['Which one has branches?', 'What has roots and green needles?', 'Find the evergreen tree.'],
 ['Find the orange carrot.', 'Which food grows underground?', 'What makes a good nose for a snowman?'],
 ['Find the snowman.', 'Which one melts in the sun?', 'What can you build with snow?']
]
const distractors=[
 [['bell','mug'],['tree','gift'],['star','carrot']],
 [['tree','bell'],['key','mug'],['star','carrot']],
 [['snowman','star'],['carrot','tree'],['hat','gift']],
 [['snowman','tree'],['gift','mug'],['key','mitten']],
 [['tree','key'],['bell','mug'],['carrot','gift']],
 [['mug','gift'],['mitten','key'],['carrot','snowman']],
 [['key','hat'],['mitten','tree'],['bell','star']],
 [['snowman','mug'],['key','gift'],['star','bell']],
 [['mitten','tree'],['gift','hat'],['star','key']],
 [['mug','bell'],['tree','mitten'],['gift','hat']]
]
export function newRun(l){
 return {l,d:0,x:0,v:0,target:0,y:0,vy:0,air:false,tuck:0,hold:false,glide:0,speed:l.base*.67,coins:0,marks:0,double:0,slush:0,slick:0,pace:0,bearGap:1,bearCaught:false,fox:null,pushes:0,paid:false,life:3,inv:0,hurt:0,hits:0,shield:0,mag:0,turbo:0,flight:0,tunnel:0,elapsed:0,gap:1,land:0,turn:0,skim:0,cam:0,shake:0,questions:0,quest:null,done:false,hitBySnow:false}
}
export function ask(s,item){
 let i=item.v===0?(s.l.n%2===1?0:1+(s.l.n*3)%9):1+((s.l.n*2+item.v*5+2)%9)
 if(item.v&&s.lastQuestion===i)i=i%9+1
 s.lastQuestion=i
 let [text,answer,a,b,label,power]=questions[i]
 const variant=s.l.n===1?0:(Math.floor(s.l.n/2)+item.v*3+Math.floor(s.l.n/9))%4
 if(variant){text=variants[i][variant-1];[a,b]=distractors[i][variant-1]}
 let ids=[answer,a,b],r=random((475*s.l.n+19*item.v)^s.l.seed)
 for(let k=2;k>0;k--){let j=Math.floor(r()*(k+1));[ids[k],ids[j]]=[ids[j],ids[k]]}
 s.quest={text,answer,ids,label,power,selected:null}
 return s.quest
}
export function award(s){
 let {power}=s.quest
 s.questions++
 if(power==='tunnel'){s.tunnel=s.d+9;s.shield=Math.max(s.shield,4.7);s.mag=4.6;s.turbo=3.7}
 else if(power==='life'){if(s.life>=3){s.coins+=5;s.quest.label='+5 jeton'}else s.life++}
 else s[power]=power==='turbo'?4.5:power==='shield'?11:8
}
export function jump(s,event,ramp=false){
 if(!s.air||ramp){
  s.vy=(ramp?9.6:7.88)+(s.flight>0?2.5:0);s.air=true;s.tuck=0
  event('jump',ramp)
 }
}
export function canPush(s){
 const f=s?.fox
 return !!f&&f.state==='racing'&&Math.abs(f.x-s.x)<2.09&&Math.abs(f.lead)<1.96&&!s.air&&!s.done&&!s.quest
}
export function pushFox(s,event){
 if(!canPush(s))return false
 const f=s.fox
 f.state='tumble';f.clock=0;f.side=Math.sign(f.x-s.x)||1;f.startX=f.x;f.startLead=f.lead
 s.pushes++;s.shake=.143;s.turbo=Math.max(s.turbo,1.7);s.bearGap=clamp(s.bearGap+.18)
 event('push')
 return true
}
function rival(s,dt,event){
 if(!s.l.rival||s.d<s.l.len*.204)return
 if(!s.fox){
  const side=s.x>1?-1:1
  s.fox={state:'racing',side,x:s.x+1.82*side,clock:0,lead:8.4}
  event('fox')
 }
 const f=s.fox;f.clock+=dt
 if(f.state==='gone')return
 if(f.state==='tumble'){
  let a=clamp(f.clock/.85)
  f.x=mix(f.startX,clamp(f.startX+f.side*.58,-5.54,5.54),1-(1-a)**2)
  f.lead=f.startLead+4.45*Math.sin(a*1.52)-Math.max(0,f.clock-.69)**2*11
  if(f.clock>1.55)f.state='gone'
  return
 }
 if(f.clock>6.6||s.d>s.l.len*.47)f.state='overtake'
 if(f.state==='overtake'){
  f.lead+=dt*8.2
  if(f.lead>32)f.state='gone'
  return
 }
 const closing=clamp(f.clock/2.04)
 let desired=clamp(s.x+f.side*(1.32+.115*Math.cos(f.clock*4)),-4.7,4.7)
 if(s.x*f.side>3.88&&Math.abs(f.x-s.x)<.55)f.side*=-1
 f.x=mix(f.x,desired,1-Math.exp(-dt*2.7))
 f.lead=8.35*(1-closing)**2+.69+.37*Math.sin(f.clock*2.33)
 if(canPush(s)&&Math.abs(s.x-f.x)<1.08&&s.v*(f.x-s.x)>1.15)pushFox(s,event)
}
export function step(s,dt,input,event){
 if(s.done||s.quest)return
 let {l}=s
 s.elapsed+=dt
 for(let a of ['inv','hurt','shield','mag','turbo','flight','shake','tuck','land','double','slush','slick'])s[a]=Math.max(0,s[a]-dt)
 const prev=s.d,sl=l.h(s.d)-l.h(s.d+1)
 let steer=input.dir
 if(steer)s.target=clamp(s.target+steer*dt*10,-5.14,5.14)
 let ice=l.world===1||s.slick>0,since=s.target-s.x
 s.v=mix(s.v,clamp(since*9,-10.7,10.7),1-Math.exp(-dt*(s.slick>0?3.1:ice?6.1:13.5)))
 s.x=clamp(s.x+s.v*dt,-5.15,5.15)
 let bend=(l.c(s.d+6)-2*l.c(s.d)+l.c(s.d-6))*.8
 s.turn=mix(s.turn,clamp(s.v*.092+bend,-1,1),1-Math.exp(-dt*8))
 s.pace=clamp(s.elapsed/(l.len/l.base*.94))
 const cruising=l.base*(.88+.46*s.pace)
 let limit=Math.min(26,(cruising+(sl-.151)*8+.36*Math.sin(s.d*.037))*(s.slush>0?.61:s.turbo>0?1.31:1)+(s.tuck>0?1.51:0))
 s.speed=mix(s.speed,limit,1-Math.exp(-dt*(s.hurt>0?.35:1.31)))
 s.d=Math.min(l.len,s.d+s.speed*dt)
 s.glide=mix(s.glide,s.air&&input.hold&&s.vy<3?1:0,1-Math.exp(-dt*10))
 if(s.air){
  s.vy-=dt*(18.3-13.5*s.glide)
  if(s.glide>.65)s.vy=Math.max(-3.4,s.vy)
  s.y+=s.vy*dt
  if(s.y<=0){s.air=false;s.y=s.vy=0;s.land=.28;event('land')}
 }else s.y=0
 rival(s,dt,event)
 if(l.bear&&s.elapsed>2.36){
  s.bearGap=clamp(s.bearGap+dt*((s.speed/cruising-1)*.18-.021+(s.glide>.3?.054:0)))
  if(s.bearGap<=0){s.bearCaught=true;s.done=true;event('fail');return}
 }
 if(l.boss && s.elapsed>2.15){
  s.gap=clamp(s.gap+dt*((s.speed/cruising-1)*.176-.019+(s.glide>.35?.05:0)),0,1)
  if(s.gap<=.002){s.done=true;s.hitBySnow=true;event('fail');return}
 }
 for(let it of l.items){
  let dz=it.d-s.d
  if(dz>6.4)break
  if(it.used||dz< -1.7)continue
  let type=it.type,ox=type==='roller'?rollerX(it,s.elapsed):it.x,dx=Math.abs(s.x-ox)
  if(pickups.includes(type)){
    if(dz>.91||s.y>1.74||dx>1.064)continue
    it.used=true
    if(type==='slush'||type==='slick'){
      if(s.shield>0){s.shield=0;event('protect');continue}
      s[type]=type==='slush'?2.64:2.22;s.shake=.11;event('trap',type)
    }else{
      if(type==='heart'){
       if(s.life<3)s.life++
       else{s.shield=Math.max(6,s.shield);type='guard'}
      }else if(type==='double')s.double=5.1
      else if(type==='boost'){s.turbo=2.9;s.slush=0;s.bearGap=clamp(s.bearGap+.175)}
      else s.shield=Math.max(s.shield,7)
      event('pickup',type)
    }
    continue
  }
  if(type==='ramp'){
   if(!s.air&&dz>0&&dz<=5&&dx<1.78)s.y=(5-dz)*.232
   if(dz<=0&&it.d>=prev&&dx<1.77&&!s.air){it.used=true;s.y=1.2;jump(s,event,true)}
   continue
  }
  if(type==='check'&&dz<=0){
   it.used=true;event('check');continue
  }
  if(type==='coin'&&dz<.91&&(s.mag>0||dx<1.03&&Math.abs(s.y-it.v)<1.76)){
   s.coins+=s.double>0?2:1;if(l.bear)s.bearGap=clamp(s.bearGap+.01);if(l.boss)s.gap=clamp(s.gap+.007);it.used=true;event('coin');continue
  }
  if(type==='bonus'&&dz<.95&&dx<1.21&&s.y<2.18){
   it.used=true;ask(s,it);event('quiz');return
  }
  const width={roller:1.18,rock:1.19,log:2.125,tree:1.12,bar:2.54}[type]
  if(!width||dz>.53||dx>width||s.inv>0)continue
  if(type==='roller'&&s.y>1.56||type==='bar'&&s.tuck>0&&!s.air||type==='log'&&s.y>1.06||type==='rock'&&s.y>1.45||type==='tree'&&s.y>4.1||type==='bar'&&s.y>2.82)continue
  it.used=true
  if(s.shield>0){if(!s.tunnel||s.d>s.tunnel+38)s.shield=0;s.inv=.87;event('protect');continue}
  s.hits++;s.life--;s.hurt=.58;s.inv=1.98;s.shake=.42;s.speed*=.49
  if(l.boss)s.gap-=.201
  if(l.bear)s.bearGap-=.186
  s.target=clamp(ox+(s.x>=ox?1:-1)*(width+.38),-5.1,5.1)
  event('hit')
  if(s.life<=0){s.done=true;event('fail');return}
 }
 if(s.d>=l.len){s.done=true;event('win')}
}
export function stars(s){return [true,s.coins>=s.l.goal,s.hits===0]}


// One simulation tick per 1/90 s. The client sends controls, never a score.
// Bits 0..13 hold the target in millimetres, remaining bits hold control edges.
export const TICK=1/90
export function tickCode(s,input){
 const x=clamp(s.target+input.dir*TICK*10,-5.14,5.14)
 return Math.round(5140+x*1000)|(input.hold?16384:0)|(input.jump?32768:0)|(input.duck?65536:0)|(input.push?131072:0)
}
export function drive(s,code,event){
 s.target=((code&16383)-5140)/1000
 if(code&32768)jump(s,event)
 if(code&65536){s.tuck=1.24;if(s.air)s.vy=-9;else event('jump')}
 if(code&131072)pushFox(s,event)
 step(s,TICK,{dir:0,hold:!!(code&16384)},event)
}
export function verifyRun(stage,seed,controls){
 if(!Number.isInteger(stage)||stage<1||stage>50||!Number.isInteger(seed)||seed<1||seed>2147483646||
   !Array.isArray(controls)||!controls.length||controls.length>10803)return null
 const s=newRun(layout(stage,seed))
 let ticks=0
 const noop=()=>{}
 for(const code of controls){
  if(!Number.isInteger(code)||s.done)return null
  if(s.quest){
   if(code> -1||code< -4)return null
   if(s.quest.ids[-code-1]===s.quest.answer)award(s)
   s.quest=null;s.inv=Math.max(1,s.inv)
  }else{
   if(code<0||code>262143||(code&16383)>10280)return null
   drive(s,code,noop);ticks++
  }
 }
 if(!s.done||s.quest||ticks>10800)return null
 return {seed,ticks,hits:s.hits,coins:s.coins,won:s.d>=s.l.len&&s.life>0&&!s.bearCaught&&!s.hitBySnow}
}
