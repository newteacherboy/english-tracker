// Generated from the client simulation. Only the server may issue rewards.
export function verifyRun(stage,seed,controls,ticks){
 if(!Number.isInteger(stage)||stage<1||stage>20||!Number.isInteger(seed)||seed<1||seed>2147483646||
    !Array.isArray(controls)||controls.length>4000||!Number.isInteger(ticks)||ticks<0||ticks>54000)return null
 const level=stage-1,{sin,cos,abs,max,min,exp}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,f)=>a+(b-a)*f
 const window={},on=false,$=()=>({}),sound=()=>{},note=sound,burst=sound,hunt=Array(20).fill([''])
 const gifts=Object.fromEntries('shield magnet slow double heart cache smoke turbo'.split(' ').map(k=>[k,[]]))
 let slow=0,double=0,heart=0,patrol=0,nextPatrol=5.1,elapsed=0,hasDistance=false
 function put(type,l,d,h=0){let a={type,l,d,h,base:l*laneX,o:{position:{}}};items.push(a);return a}
 function recycle(i){items.splice(i,1)}
const small=['low','logs','cones','ice','barrels','tire','box'],tall=['high','pipe','laser','sign'],walls=['bus','lorry','rock','cargo']
const layouts=[
 'ORMMRO','BWWWBB','OFNNOF','SDDSSR','IIIRRI','BFWWFB','RNNRRS','FDDDFB','RMMXXR','BFRRFB',
 'INNNII','FFBBNF','XXRMMX','RRMWWR','FWWBFF','LLNNLL','DDRMRD','BIRRIB','WWWWWW','XXMXXM'
]
const section=(n,d)=>layouts[n][((Math.floor((d+20)/40)%6)+6)%6]
const onRail=(n,d)=>'RMN'.includes(section(n,d))
const meterGoal=(n=level)=>900+125*n
const coinGoal=(n=level)=>5*Math.round(meterGoal(n)*(.305+.0035*n)/5)
function bonus(type){
 let name=gifts[type][0]
 if(type==='turbo'){
 boost=3.4;slow=0
 name='TURBO  ×1,7';sound(128,840,.67,.047)
 }
 if(type==='shield'){shield=16;name='Kalkan • 1 darbe'}
 if(type==='magnet')magnet=10
 if(type==='slow'){if(boost>0){boost+=1;name='Turbo +1 sn'}else slow=6}
 if(type==='double')double=12
 if(type==='heart'){if(heart){coins+=15;name='+15 altın'}heart=1}
 if(type==='cache'){coins+=20;name='+20 altın'}
 if(type==='smoke'){risk=patrol=0;name="Takipçiyi atlattın"}
 burst(12,gifts[type][1]);note(name,1.08);sound(392,1260,.35)
}

let lastContact=null,current=0,boost=0,collisions=0,stumbleTime=0,pace=0,topSpeed=0
function naturalSpeed(level,elapsed,coins){
 return 10+.35*level+4.8*(1-exp(-elapsed/51))+4.2*(1-exp(-coins/260))
}
let mode='start',t=0,dist=0,speed=10,x=0,lane=0,y=0,vy=0,ground=0,slide=0,curl=0,land=0,phase=0,lean=0,risk=0,shield=0,magnet=0,coins=0,words=0,attempts=0,toast=0,fall=0,intro=0,sector=0,buffer=0,shake=0,camX=0,camY=0,gate=null
const laneX=3.1,items=[],pool={},debris=[],vocab=[['apple','elma'],['bridge','köprü'],['train','tren'],['moon','ay'],['cloud','bulut'],['bird','kuş'],['road','yol'],['river','nehir'],['light','ışık'],['star','yıldız'],['city','şehir'],['rain','yağmur']]
walls.push('express','metro','cart','fan','reef','iceberg','slag')
small.push('fence');tall.push('arch','duct')
function row(l,d,n=5,h=.95){for(let i=0;i<n;i++)put('coin',l,d+1.65*i,h)}
// Alternating rows leave one clear lane, reward a jump or slide, or force a ramp.
const rows=[
 [20,39,60,79,96,143,161,180,199,218,236],
 [18,35,52,70,86,101,140,157,174,191,208,225],
 [16,32,48,64,80,96,138,154,170,186,202,218,234],
 [14,28,43,58,73,88,102,138,153,168,183,198,213,228]
]
const localSets=[
 ['low','cones','sign'],['logs','barrels','pipe'],['logs','fence','high'],['box','low','arch'],
 ['ice','ice','laser'],['fence','barrels','sign'],['tire','cones','pipe'],['box','logs','high'],
 ['cones','tire','laser'],['logs','fence','high'],['ice','barrels','laser'],['logs','low','sign'],
 ['tire','box','laser'],['barrels','box','duct'],['logs','cones','sign'],['barrels','tire','pipe'],
 ['box','low','arch'],['tire','ice','high'],['barrels','ice','duct'],['low','tire','laser']
]
const sequences=[
 'JSRGJG','GSJGRG','JGSGJG','SGRGJG','GJGSRG',
 'RGSGJG','SGJGSG','JGRGSG','GSJGRG','RGJGSG',
 'JSGRGJ','GSGJGJ','RGJSGS','JGRGJS','SGJGRG',
 'GJSJRG','JSGJGS','GJRGJS','SJGJRG','JGSGJS'
]
const scenic=['lorry','reef','cart','rock','iceberg','reef','rock','cart','fan','cargo','iceberg','rock','fan','lorry','reef','slag','rock','cargo','reef','fan']
function pack(k){
 let state=(seed^Math.imul(k+1,0x9e3779b9))>>>0
 const draw=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296}
 const d=k*240,stage=min(3,Math.floor(level/6)+(k>=3?1:0))
 const set=localSets[level],track=rows[stage],phase=(level*7+k*3)%11
 const mirror=k&&draw()<.5?-1:1
 let route=0,prev='gap',idx=0
 const wordIndex=(level*7+k*5)%vocab.length,answer=Math.floor(draw()*3)-1
 for(let l=-1;l<=1;l++){
 let j=l===answer?wordIndex:(wordIndex+3+(l+1)*2)%vocab.length
 let gate=put(vocab[j][1],l,d+120)
 gate.quiz={word:vocab[wordIndex],correct:answer};gate.center=l===0
 }
 const giftsList=['magnet','cache','slow','double','shield','smoke','heart']
 row(0,d+4,4)
 for(const z of track){
 const first=level===0&&!k,rail=onRail(level,z),j=idx++
 let category=({J:'jump',S:'slide',R:'ramp',G:'gap'})[sequences[level][(j+k*5)%6]]
 if(prev==='jump'&&category==='jump')category='slide'
 if((z>=98&&z<=140||z<=17||z>=225)&&category==='ramp')category='gap'
 if(z>120&&track[j-1]<120){route=answer;category='gap'}
 else if(first&&j<2)route=0
 else if(prev!=='ramp'&&category!=='slide')route=route===0?((j+phase)%4<2?mirror:-mirror):0
 if(first&&j===2)route=1
 if(prev==='ramp')category='gap'
 const stagger=!first&&z>20&&z<225&&z!==138&&z!==101&&z!==102?((level+j+k)%3-1)*.75:0
 const pos=d+z+stagger,low=(j%3===0?small[(j+k+level)%small.length]:set[(k+j)%2])
 const high=j%3?set[2]:tall[(level+j+k)%4]
 const others=[-1,0,1].filter(l=>l!==route)
 if((j+k+level)%2)others.reverse()
 const wallType=rail?((j+k)%4===3?'cart':j%2?'metro':'express'):(j+k)%3!==1?scenic[level]:['rock','cargo','lorry','bus'][(j+phase)%4]
 let obstacleA=put(wallType,others[0],pos)
 // Oncoming trains start further away and reach their assigned row exactly.
 if(rail||wallType==='bus')obstacleA.travel=rail?.28:.145
 if(category==='gap'||category==='ramp'){
 put((j+phase)%2?low:high,others[1],pos)
 }else if(!(first&&j===0)&&(stage>0||j%3)){
 put((stage>1&&j%3===1)?'cargo':category==='jump'?high:low,others[1],pos)
 }
 if(category==='jump')put(low,route,pos)
 if(category==='slide')put(high,route,pos)
 if(category==='ramp')put('ramp',route,pos)
 const height=category==='jump'?2.04:category==='slide'?.53:category==='ramp'?3.57:.95
 row(route,pos+(category==='ramp'?0:-3.3),5,height)
 if(j===2||j===track.length-2)put(giftsList[(phase+j+k)%7],route,pos+4.9,category==='ramp'?3.68:1)
 if(z>120&&track[j-1]<120&&k%2===0)put('turbo',route,pos-6,1.13)
 if(j===0&&k%2===1)put('turbo',route,pos+5.6,1.12)
 if(category==='gap'&&j%3===0)row(others[1],pos-2.4,4,(j+phase)%2?2:.51)
 prev=category
 }
}
function act(k){
 if(mode!=='run'||!['Left','Right','Up','Down'].includes(k)||controls.length>=4000)return

 if(mode!=='run')return
 if(k==='Left'||k==='Right')lane=clamp(lane+(k==='Left'?-1:1),-1,1)
 if(k==='Up'){buffer=.165;slide=0}
 if(k==='Down'){buffer=0;slide=.72;vy=min(vy,-13)}
}
function crash(a){
 if(a.used||mode!=='run')return
 a.used=true
 if(a.d!=null){
 if(lastContact===a.d)return
 lastContact=a.d
 }
 const fast=boost>0||pace>.25
 boost=pace=0;shake=.31;stumbleTime=fast?.66:.44
 burst(17,0xff9933);sound(196,42,.29,.08)
 if(shield>0){shield=0;note('Kalkan kırıldı!',1);return}
 collisions++
 if(risk>0&&heart){heart=0;risk=0;note('İkinci şans!',1.15);return}
 if(risk>0){mode='fall';fall=0;toast=0;gate=null;$('play').hidden=true;window.speechSynthesis?.cancel();sound(760,95,.86);return}
 risk=12+level*.25
 note(fast?'Turbo kesildi!':hunt[level][0]+' yaklaştı!',1.1)
}
function run(dt){
 elapsed+=dt;double-=dt;slow-=dt;patrol-=dt
 if(elapsed>=nextPatrol){nextPatrol=elapsed+12+Math.random()*6;patrol=3.65;if(!risk&&!gate&&boost<=0&&toast<=0){sound(185+level*12,420+level*10,.24,.025);note(hunt[level][0]+' peşinde!',1.04)}}
 stumbleTime=max(0,stumbleTime-dt)
 boost=max(0,boost-dt)
 pace=mix(pace,boost>0?1:0,1-exp(-dt*9))
 speed=naturalSpeed(level,elapsed,coins)*(1+.7*pace)*(slow>0?.62:1)*(stumbleTime>0?.62:1)
 topSpeed=max(topSpeed,speed)
 dist+=speed*dt;phase+=dt*(13+min(speed,27)*.39)
 if(dist>(sector+1)*240){sector++;pack(sector+1)}
 const dx=lane*laneX-x;x+=dx*(1-exp(-dt*(13+speed*.14)));lean=mix(lean,clamp(dx*.74,-1,1),1-exp(-12*dt))
 slide-=dt;risk=max(0,risk-dt);shield-=dt;magnet-=dt;toast-=dt;shake=max(0,shake-dt);land=max(0,land-dt)
 let floor=0
 for(let a of items)if(!a.used&&a.type==='ramp'&&abs(a.base-x)<1.37){
 const r=a.d-dist
 if(r<=7&&r>=-8){let h=2.65*clamp(1-r/7)
 if(y>=h-.27)floor=h;else if(r<6.3)crash(a)}
 }
 if(buffer>0&&y<=floor+.08&&vy<=0){vy=10.8*max(1,speed/18);buffer=0;sound(300,755,.19,.025)}
 buffer-=dt;vy-=26*max(1,speed/18)**2*dt;y+=vy*dt
 if(y<=floor){if(vy< -4){land=.18;sound(116,46,.085,.025)}y=floor;vy=0}
 ground=floor
 curl=mix(curl,slide>0?1:0,1-exp(-dt*24))
 for(let i=items.length-1;i>=0;i--){
 let a=items[i],{type,o,base}=a
 
 let z=dist-a.d;if(a.travel)z+=a.travel*min(0,z);o.position.z=z
 if(z>16){recycle(i);continue}
 o.visible=z> -96&&!a.used&&(type==='ramp'||z<(walls.includes(type)?.51:1.5))
 if(a.used||z< -64)continue
 if(mode!=='run')return
 let delta=abs(x-base)
 if(a.quiz){
 if(z>1.4)o.visible=false
 if(!a.center)continue
 if(z>=-max(34,naturalSpeed(level,elapsed,coins)*2.25)&&z<0&&!a.asked){
 a.asked=true;gate=a.quiz;$('task').textContent=gate.word[0]+'  →  ?'
 if(on&&window.speechSynthesis){let v=new SpeechSynthesisUtterance(gate.word[0]);v.lang='en-US';v.rate=.86;window.speechSynthesis.speak(v)}
 }
 if(z>=0&&gate){attempts++;let ok=Math.round(x/laneX)===gate.correct
 if(ok){coins+=15;words++;burst(16,0xffde24);sound(490,1260,.3)}
 else{sound(264,152,.21);slow=max(slow,.72)}
 note((ok?'✓  +15   ':'')+gate.word.join(' = '));gate=null}
 continue
 }
 if(type==='coin'||gifts[type]){
 const pull=magnet>0&&type==='coin'&&z> -6
 if(pull){o.position.x=mix(base,x,clamp(1+z/6));o.position.y=mix(a.h,y+1,clamp(1+z/6))}
 if(abs(z)<.82&&(pull||delta<1.03&&abs(a.h-y-(curl>.5?.48:1.06))<1.17)){
 if(type==='coin'){coins+=double>0?2:1;sound(880,1330,.085,.018);burst(3,0xffe137)}
 else bonus(type)
 recycle(i)
 }
 }else if(delta<1.52&&type!=='ramp'){
 let depth=type==='express'||type==='metro'?5:type==='bus'?4:type==='car'?2.25:walls.includes(type)?1.86:.24
 if(z<.52&&z> -depth-.25&&(small.includes(type)?y<1.14:tall.includes(type)?y>1||curl<.58:walls.includes(type)?true:y<1.61))crash(a)
 }
 }
 if(mode!=='run')return
 if(dist>=meterGoal()){
 if(coins>=coinGoal()){mode='celebrate';fall=0;gate=null;$('play').hidden=true;burst(44,0xffca27);sound(470,1330,.66);return}
 if(!hasDistance){hasDistance=true;note('Mesafe tamam! '+(coinGoal()-coins)+' altın daha topla',2)}
 }
}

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
