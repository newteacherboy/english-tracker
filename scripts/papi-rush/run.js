import {questions} from './questions'
import {runnerMix} from './mix'
const music=runnerMix()
import {environment,onRail,trains,cargoModels} from './tracks'
import {hunt,createHunter,trapSet} from './hunters'
import {routes,mapLevel} from './city'
import {cast,costumes,gifts,small,tall,walls,extras} from './gear'
import * as T from 'three'
import {scene,cam,rend,blocks,vehicle,obstacle,label,batch} from './city'
import {group,box,ball,rod,mat,shade,pi,obj,ring,papi,clamp,mix} from './bird'
const $=id=>document.getElementById(id),{sin,cos,abs,max,min,exp}=Math
let audio,on=true
function sound(f,end,d=.12,volume=.04){
 if(!audio||!on)return
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+d+.02)
}
function speaker(){
 $('audio').innerHTML='<svg viewBox="0 0 24 24" width="25" stroke="white" stroke-width="2" fill="none" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="white"/><path d="'+(on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6M16 15l6-6')+'"/></svg>'
}
speaker()
$('audio').onclick=()=>{on=!on;speaker();mixFrame();sound(560,840)}
const hero=group(scene),bird=papi(hero),shadow=shade(scene,2.8,1.9,0,.04,0,.78)
const shoes=[],dark=0x132451,white=0xfff9eb,red=0xf52e42,blue=0x00cbda
for(let s of [-1,1]){
 let leg=group(bird.hips,s*.23,.31,0),knee=group(leg,0,-.24,0),boot=group(knee,0,-.24,.04)
 shoes.push({leg,knee,boot})
 ball(leg,0x01a5b3,0,-.09,0,.155,.234,.167)
 rod(knee,0xffad1d,0,-.13,0,.075,.077,.26)
 ball(boot,red,0,0,.072,.186,.16,.29)
 box(boot,white,0,-.094,.079,.37,.109,.61,.054)
 box(boot,dark,0,-.149,.079,.34,.038,.54,.015)
 box(boot,white,0,.1,.13,.29,.044,.06,.02)
 for(let i=0;i<2;i++)box(boot,white,.168*s,0,.01+i*.1,.028,.13,.055,.01).rotation.x=-.4
 let ear=group(bird.head,s*.604,.006,-.042)
 rod(ear,dark,0,0,0,.258,.258,.152,28).rotation.z=pi/2
 rod(ear,0xffb01d,.095*s,0,0,.206,.206,.09,28).rotation.z=pi/2
 rod(ear,white,.148*s,0,0,.096,.096,.018,24).rotation.z=pi/2
}
ring(bird.head,dark,0,.002,-.088,.596,.065).scale.y=1.06
bird.crest.forEach(k=>k.position.z=.094)
const aura=obj(hero,new T.SphereGeometry(1.44,32,20),new T.MeshPhongMaterial({color:0x27ddff,transparent:true,opacity:.23,depthWrite:false}),0,1.27,0)
hero.traverse(o=>{if(o.isMesh&&o!==aura&&!o.material.transparent)o.castShadow=true})
const drone=group(scene),props=[]
ball(drone,white,0,0,0,.84,.61,.65)
box(drone,dark,0,.02,.48,1.28,.54,.51,.24)
for(let s of [-1,1]){
 box(drone,mat(0xff1636,-1),.255*s,0,.752,.32,.091,.05,.02).rotation.z=s*.21
 let prop=group(drone,s*.91,.16,0);props.push(prop)
 rod(prop,dark,0,0,0,.341,.28,.19)
 box(prop,white,0,.15,0,1.12,.049,.14)
 ball(prop,mat(0x00ecff,-1),0,-.15,0,.19,.15,.19)
}
const gem=group(scene)
const jewel=obj(gem,new T.OctahedronGeometry(.38),0x22d9ff,0,0,0)
jewel.scale.y=1.37
ring(gem,mat(0x92ffff,-1),0,0,0,.54,.018).rotation.x=.65
ring(gem,mat(0xffd84a,-1),0,0,0,.5,.016).rotation.x=-.65
const beam=new T.Mesh(new T.ConeGeometry(.77,1,20,1,true),new T.MeshBasicMaterial({color:0xff1636,opacity:.21,transparent:true,side:T.DoubleSide,depthWrite:false}))
scene.add(beam)
const bridge=window.frameElement.rush
let save={},pending=null,runId,seed=1,ticks=0,acc=0,controls=[],retry=null
function sync(res){
 const cleared=Object.keys(res.bests).map(i=>Number(i)-1)
 save={money:res.wallet,level:res.selected-1,open:min(19,max(0,...cleared.map(i=>i+1))),owned:res.owned,skin:res.skin,cleared,records:Object.fromEntries(Object.entries(res.records).map(([i,d])=>[i-1,d]))}
 $('go').textContent='▶  Koşuya başla  •  '+(res.remaining==null?'∞':res.remaining+' hak')
}
sync(bridge.initial)
on=window.frameElement.dataset.sound!=='off';speaker()
$('brand').onclick=bridge.close
window.dmRushBack=()=>{if(mode==='start')bridge.close();else if(mode==='run')pause();else if(['shop','maps','pause','end','win','limit','error'].includes(mode))menu()}
function recordInput(k){
 if(controls.length<4000)controls.push([ticks,k])
}
let level=save.level,preview=save.skin,settled=false,slow=0,double=0,heart=0,patrol=0,nextPatrol=0,elapsed=0,hasDistance=false
const dress=costumes(bird,hero)
dress(save.skin)
const meterGoal=(n=level)=>900+125*n
const coinGoal=(n=level)=>5*Math.round(meterGoal(n)*(.305+.0035*n)/5)
function persist(){$('wallet').textContent=save.money}
function busy(state){
 $('ui').inert=state
 $('wait').hidden=!state
}
function failure(e,again){
 mode='error';retry=again;busy(false)
 popup('İşlem tamamlanamadı','', 'Tekrar dene')
 $('msg').textContent=e.name==='AbortError'?'Bağlantı zaman aşımına uğradı.':e.message
}
async function finish(win,quit=false){
 mode='saving';busy(true)
 let result
 try{
 result=await bridge.call({op:'finish',stage:level+1,run:runId,seed,ticks,controls})
 if(!result.receipt)throw Error('Koşu kaydedilemedi.')
 }catch(e){return failure(e,()=>finish(win,quit))}
 busy(false)
 win=result.receipt.won
 const record=Math.floor(dist)>(save.records[level]||0)
 sync(result)
 if(quit)return menu()
 mode=win?'win':'end';$('play').hidden=true
 const title=win?level===19?'Dünya turu bitti!':'Harita tamam!':'Yakalandın!'
 const next=win&&level<19?'Sonraki harita  ›':'Tekrar koş'
 const heroIcon=win?
 '<path fill="#ffe865" d="M24 15h52v14Q74 53 55 57v10h12l5 9H28l5-9h12V57Q26 53 24 29Z"/><path d="M25 21H12q0 23 21 23M75 21h13q0 23-21 23" fill="none" stroke="#ffbf2c" stroke-width="6"/><path fill="#d57702" d="m50 20 5 10 11 1-8 8 2 11-10-6-10 6 2-11-8-8 11-1Z"/>':
 '<path fill="#fff5c8" d="M24 68V10h5v58Z"/><path fill="#fff" d="M29 14h52v36H29Z"/><path fill="#1b2651" d="M29 14h13v12H29zm26 0h13v12H55zM42 26h13v12H42zm26 0h13v12H68zM29 38h13v12H29zm26 0h13v12H55z"/><path stroke="#ff555a" stroke-width="9" stroke-linecap="round" d="m58 46 20 20m0-20L58 66"/>'
 const goal=(label,value,total,unit)=>`<div class="goal"><div><b>${label} ${value>=total?'✓':''}</b><strong>${value}<span> / ${total}${unit}</span></strong></div><div class="gauge"><i style="width:${min(100,value*100/total)}%"></i></div></div>`
 const sub=win?level===19?'20 haritayı da tamamladın!':'Sırada '+routes[level+1][0]:hunt[level][0]+' • '+collisions+' çarpışma'
 const content=`<div class="subline">${sub}</div>
 <div class="scorecard">${goal('Mesafe',Math.floor(dist),meterGoal(),' m')}${goal('Altın',coins,coinGoal(),'')}
 <div class="stats"><div>En hızlı<b>${Math.round(topSpeed*3.6)} <i>km/sa</i></b></div><div>Doğru kelime<b>${words} / ${attempts}</b></div><div>${record?'Yeni rekor':'Rekor'}<b>${save.records[level]} <i>m</i></b></div></div>
 </div><div class="payout"><b><i class="gold"></i>+${coins} altın</b><span>Cüzdan &nbsp; ${save.money}</span></div>`
 popup(title,'',next)
 $('modal').className='score '+(win?'victory':'caught')
 $('medal').innerHTML='<svg viewBox="0 0 100 86">'+heroIcon+'</svg>'
 $('msg').innerHTML=content+(win?'<div class="subline">'+ '★'.repeat(result.receipt.stars)+' &nbsp; +'+result.receipt.xp+' XP • +'+result.receipt.gold+' DijiMedu altını</div>':'')
 if(Array.isArray(result.leaders))showLeaders(result.leaders)
 $('modal').querySelector('small').textContent=String(level+1).padStart(2,'0')+' / 20   •   '+routes[level][0]
 $('modal').querySelector('article').scrollTop=0
}
function showLeaders(list){
 const board=document.createElement('section')
 board.className='leaders'
 board.innerHTML='<header><b>Haritanın en iyi 5 koşucusu</b><span>Rekor</span></header>'
 if(!list.length)board.append('İlk mesafe rekorunu sen kır!')
 list.slice(0,5).forEach((p,i)=>{
  const row=document.createElement('div')
  row.className=p.me?'mine':''
  row.innerHTML='<b></b><span></span><strong></strong>'
  row.firstChild.textContent=i+1
  row.children[1].textContent=p.name
  if(p.me){const tag=document.createElement('em');tag.textContent='Sen';row.children[1].after(tag)}
  row.lastChild.textContent=p.meters.toLocaleString('tr-TR')+' m'
  board.append(row)
 })
 $('msg').append(board)
}
function front(){
 $('marketTag').hidden=$('shop').hidden=$('worlds').hidden=$('back').hidden=true
 $('bank').hidden=false
 $('wallet').textContent=save.money
 dress(save.skin)
 mapLevel(level)
 $('record').innerHTML=(level+1)+' / 20 &nbsp; '+routes[level][0]+'<br><b>'+meterGoal()+' m &nbsp; • &nbsp; '+coinGoal()+' altın</b>'
}
$('maps').onclick=()=>{
 mode='maps';$('start').hidden=$('bank').hidden=$('audio').hidden=true
 $('back').hidden=$('worlds').hidden=false
 const g=$('collection');g.replaceChildren()
 routes.forEach(([name,color],i)=>{
 let b=document.createElement('button')
 b.style.setProperty('--c','#'+color.toString(16).padStart(6,'0')+'88')
 b.disabled=i>save.open;b.className=i===level?'chosen':''
 let state=b.disabled?'KİLİTLİ':save.cleared.includes(i)?'✓ GEÇİLDİ':'AÇIK'
 b.innerHTML='<span>'+String(i+1).padStart(2,'0')+' • '+state+'</span><b>'+name+'</b><i>'+meterGoal(i)+' m  •  '+coinGoal(i)+' altın</i><em>'+hunt[i][0]+' • '+Math.round(naturalSpeed(i,0,0)*3.6)+' km/sa</em>'
 b.onclick=()=>{level=save.level=i;persist();menu()}
 g.append(b)})
 $('worlds').scrollTop=0
}
function showcase(){
 let [name,price,,,description]=cast[preview],owned=save.owned.includes(preview)
 dress(preview);$('skin').textContent=name
 $('bio').textContent=description
 $('counter').textContent=(preview+1)+' / '+cast.length+'  •  '+save.owned.length+' karakter senin'
 $('buy').textContent=owned?save.skin===preview?'Seçili ✓':'Karakteri seç':price+' altın • Satın al'
}
$('market').onclick=()=>{
 mode='shop';preview=save.skin;$('start').hidden=true;$('marketTag').hidden=$('shop').hidden=$('back').hidden=false;showcase()
}
$('left').onclick=()=>{preview=(preview+cast.length-1)%cast.length;showcase()}
$('right').onclick=()=>{preview=(preview+1)%cast.length;showcase()}
$('buy').onclick=async()=>{
 if(mode!=='shop'||save.skin===preview)return
 const price=cast[preview][1]
 if(!save.owned.includes(preview)&&save.money<price){$('bio').textContent=(price-save.money)+' altın daha topla';return}
 mode='buy';busy(true)
 try{
 const res=await bridge.call({op:'buy',stage:preview+1,run:crypto.randomUUID()})
 if(!res.ok)return bridge.close()
 sync(res);persist();showcase();sound(469,1050,.37)
 }catch(e){$('bio').textContent=e.message}
 finally{busy(false);mode='shop'}
}
$('back').onclick=()=>menu()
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

const hunters=[],snare=trapSet(scene)
let lastContact=null,current=0,boost=0,collisions=0,stumbleTime=0,pace=0,topSpeed=0
function naturalSpeed(level,elapsed,coins){
 return 10+.35*level+4.8*(1-exp(-elapsed/51))+4.2*(1-exp(-coins/260))
}
function selectHunter(){
 if(current&&hunters[current])hunters[current].root.visible=false
 current=level
 if(current&&!hunters[current]){
 let h=createHunter(current);hunters[current]=h;scene.add(h.root)
 }
}
const streaks=group(scene),flash=new T.MeshBasicMaterial({color:0xffec68,transparent:true,opacity:.75,depthWrite:false})
for(let i=0;i<30;i++)box(streaks,flash,0,0,0,.038,.044,1.95)
function rushFX(){
 streaks.visible=mode==='run'&&boost>0
 if(!streaks.visible)return
 flash.opacity=.72*pace
 streaks.children.forEach((o,i)=>o.position.set((i%2?1:-1)*(2.58+1.36*sin(i*4))+x*.74,1.91+1.83*cos(i*5),((i*3.96+t*41)%19)-14))
}
let mode='start',t=0,dist=0,speed=10,x=0,lane=0,y=0,vy=0,ground=0,slide=0,curl=0,land=0,phase=0,lean=0,risk=0,shield=0,magnet=0,coins=0,words=0,attempts=0,toast=0,fall=0,intro=0,sector=0,buffer=0,shake=0,camX=0,camY=0,gate=null
const laneX=3.1,items=[],pool={},debris=[]
const quiz=questions(bridge.owner||'guest')
const templates={}
for(let type of ['coin','low','high','ramp','shield','magnet','bus','car'])templates[type]=type==='bus'?vehicle(true,0xefa420):type==='car'?vehicle(false):obstacle(type)
extras(templates);trains(templates);cargoModels(templates)
walls.push('express','metro','cart','fan','reef','iceberg','slag')
small.push('fence');tall.push('arch','duct')
const signs=[]
for(let i=0;i<6;i++){
 const word='quiz'+i
 let g=new T.Group()
 for(let s of [-1,1])box(g,mat(0x49ecff,-1),s*1.475,1.85,0,.09,3.7,.13)
 box(g,0x0b2b68,0,3.34,0,2.95,1.07,.26,.07)
 const sign=label(g,word,0,3.35,.14,2.8,.91,'#113278')
 signs.push(sign.material.map)
 rend.initTexture(sign.material.map)
 templates[word]=batch(g)
}
function put(type,l,d,h=0){
 let list=pool[type]??=[],o=list.pop()||templates[type].clone()
 scene.add(o);let a={type,o,l,d,h,base:l*laneX};o.position.set(a.base,h,dist-d);items.push(a);return a
}
function recycle(i){let a=items[i];a.o.removeFromParent();pool[a.type].push(a.o);items.splice(i,1)}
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
 const answer=Math.floor(draw()*3)-1
 quizRow(k,answer,d)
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
function quizRow(k,answer,d){
 const {correct,options}=quiz.row(answer)
 if(mode==='loading'||mode==='run')music.preload(correct[0],correct[2])
 for(let l=-1;l<=1;l++){
  const i=3*(k%2)+l+1,map=signs[i],canvas=map.image,ctx=canvas.getContext('2d')
  const w=canvas.width,h=canvas.height
  ctx.fillStyle='#113278';ctx.fillRect(0,0,w,h)
  ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 106px Arial'
  ctx.fillText(options[l+1][1],w/2,h*.535,w*.94);map.needsUpdate=true
  const item=put('quiz'+i,l,d+120)
  item.quiz={word:correct.slice(0,2),correct:answer};item.center=l===0
 }
}
function reset(){
 quiz.reset();lastQuestion=null
 ticks=acc=0;controls=[];gate=null
 selectHunter()
 lastContact=null;boost=collisions=stumbleTime=pace=0;topSpeed=naturalSpeed(level,0,0)
 $('pace').classList.remove('boost')

 music.stop()
 start=null
 settled=hasDistance=false;slow=double=heart=patrol=elapsed=0;nextPatrol=5.1
 $('meters').classList.remove('done');$('money').parentElement.classList.remove('done')

 while(items.length)recycle(0)
 dist=x=lane=y=vy=ground=slide=curl=land=phase=lean=risk=shield=magnet=coins=words=attempts=toast=fall=intro=sector=buffer=shake=camX=camY=0;speed=topSpeed;gate=null
 for(let p of debris)p.life=0
 pack(0);pack(1)
 $('task').hidden=$('effect').hidden=$('toast').hidden=true
}
function note(str,d=1.55){$('toast').textContent=str;toast=d}
function activateSound(){
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();music.prepare(audio);music.load()}catch{}
}
function mixFrame(){
 music.update(on&&!document.hidden&&['intro','run'].includes(mode),gate)
}
window.addEventListener('pagehide',()=>music.stop())
async function launch(){
 if(!['start','win','end','error'].includes(mode))return
 mode='loading';busy(true)
 const stage=level+1
 if(pending?.stage!==stage)pending={op:'start',stage,run:crypto.randomUUID()}
 activateSound()
 try{
 const res=await bridge.call(pending)
 pending=null;busy(false)
 if(!res.ok){
 mode='limit'
 return popup(res.code==='early'?'Erken erişim':'Bugünkü hakkın bitti',res.code==='early'?'Erken erişim Premium Pro üyelerine açık.':'Hakların gece yarısı yenilenir. Premium Pro ile sınırsız koşabilirsin.','Premium Pro paketleri')
 }
 seed=res.seed;runId=res.run;sync(res)
 }catch(e){return failure(e,launch)}
 
 mapLevel(level);reset();$('bank').hidden=true;mode='intro';$('modal').hidden=$('start').hidden=true;$('play').hidden=false
 sound(310,960,.5)
}
function menu(){if(mode==='pause')return finish(false,true);reset();front();$('audio').hidden=false;mode='start';$('play').hidden=$('modal').hidden=true;$('start').hidden=false}
function pause(){
 if(mode==='pause'){mode='run';mixFrame();$('modal').hidden=true;return}
 if(mode!=='run')return
 mode='pause';mixFrame();popup(routes[level][0],Math.floor(dist)+' / '+meterGoal()+' m • '+coins+' / '+coinGoal()+' altın<br>'+hunt[level][0]+' • '+Math.round(speed*3.6)+' km/sa<br>↑ Zıpla &nbsp; • &nbsp; ↓ Kay &nbsp; • &nbsp; ← → Şerit değiştir<br>Altın topladıkça hızlanırsın. Turbo 3,4 sn hız verir. Çarparsan turbo biter. Kalkan tek darbeyi karşılar.<br>İki hedefi aynı koşuda tamamla.','Devam et')
}
function popup(h,m,b){$('modal').className='';$('modal').querySelector('small').textContent='PAPI RUSH • 3D';$('heading').textContent=h;$('msg').innerHTML=m;$('resume').textContent=b;$('modal').hidden=false}
$('pause').onclick=pause;$('resume').onclick=()=>{if(mode==='error')return retry();if(mode==='limit')return bridge.plans();if(mode==='pause')return pause();if(mode==='win'&&level<19){save.level=++level;persist()}launch()};$('go').onclick=launch;$('home').onclick=menu
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause();mixFrame()})
function act(k){
 if(mode!=='run'||!['Left','Right','Up','Down'].includes(k)||controls.length>=4000)return
 recordInput(k)
 if(mode!=='run')return
 if(k==='Left'||k==='Right')lane=clamp(lane+(k==='Left'?-1:1),-1,1)
 if(k==='Up'){buffer=.165;slide=0}
 if(k==='Down'){buffer=0;slide=.72;vy=min(vy,-13)}
}
for(let b of document.querySelectorAll('[data-k]'))b.onclick=()=>act(b.dataset.k)
document.addEventListener('keydown',e=>{
 if(e.repeat)return
 if(mode==='shop'||mode==='maps'){if(e.code==='Escape')menu();if(mode==='shop'){if(e.code==='ArrowRight')$('right').click();if(e.code==='ArrowLeft')$('left').click()}return}
 if(e.target.tagName==='BUTTON'&&e.code==='Enter'&&mode!=='run')return
 let k=e.code;if(k==='Escape'||k==='KeyP')return pause()
 if(k==='Space'||k==='Enter'){e.preventDefault();if(mode==='win'||mode==='end')return $('resume').click();if(mode==='start')return launch();if(mode==='pause')return pause()}
 act(({KeyW:'Up',Space:'Up',KeyS:'Down',KeyA:'Left',KeyD:'Right'})[k]||k.replace('Arrow',''))
})
let start
document.addEventListener('pointerdown',e=>{if(mode==='run'&&!e.target.closest('button'))start=[e.clientX,e.clientY]})
document.addEventListener('pointermove',e=>{if(!start)return
 let dx=e.clientX-start[0],dy=e.clientY-start[1]
 if(max(abs(dx),abs(dy))>22){act(abs(dx)>abs(dy)?dx<0?'Left':'Right':dy<0?'Up':'Down');start=null}})
document.addEventListener('pointerup',()=>start=null)
document.addEventListener('pointercancel',()=>start=null)
function burst(n,c){
 for(let j=0;j<n;j++){
 let p=debris.find(p=>p.life<=0)
 if(!p){p={o:box(scene,c,0,0,0,.12,.12,.12)};debris.push(p)}
 p.o.material=mat(c,-1);p.o.position.set(x,y+.9,0);p.life=.48;p.vx=Math.random()*9-4.5;p.vy=Math.random()*6;p.vz=Math.random()*7-1
 }}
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
 if(risk>0){mode='fall';fall=0;toast=0;gate=null;$('play').hidden=true;sound(760,95,.86);return}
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
 a.asked=true;gate=a.quiz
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
function pose(dt){
 const home=['start','maps','shop'].includes(mode),q=home?0:mode==='intro'?clamp(intro/1.25):1,e=q*q*(3-2*q),f=mode==='fall'?clamp(fall/.88):0
 const stride=sin(phase),air=clamp((y-ground)*1.6),running=e*(1-air)*(1-curl)*(1-f)
 bird.animate(t,{emotion:mode==='celebrate'?'win':home?'wave':f?'fail':'ski',fast:e,lean:-lean,jump:air,glide:air*.8,hurt:stumbleTime})
 let hop=(.5-.5*cos(phase*2+.94))*.092*running
 bird.hips.position.y=.367+hop-.13*sin(land*pi/.18)-.19*curl
 bird.body.rotation.z=.062*stride*running+stumbleTime*.47*sin(t*19)
 bird.body.rotation.y=.15*stride*running
 bird.body.rotation.x+=.13*e+stumbleTime+.14*pace
 bird.head.rotation.x+=.43*curl-.11*e+.052*sin(phase*2)*running-.08*vy*.13
 bird.head.rotation.y+=home?.23*sin(t*1.4):risk>10.6+level*.25?1.25*sin((12+level*.25-risk)*2.24):0
 for(let i=0;i<2;i++){
 const {leg,knee,boot}=shoes[i],s=i*2-1,z=s*stride
 leg.rotation.x=(-z*.96-.29)*running+air*(s*.65-.32)-curl*1.52
 knee.rotation.x=(.19+1.32*max(0,-s*cos(phase)))*running+air*.96+curl*.56
 boot.rotation.x=-.7*(leg.rotation.x+knee.rotation.x)
 let planted=clamp((s*cos(phase)+.22)*2.3)*running
 knee.position.y=-.24-planted*(.041+hop*.65+.12*z*z)
 boot.rotation.x*=1-.8*planted
 bird.wings[i].rotation.x+=s*stride*1.04*running+curl*.7
 }
 hero.position.set(x,y+curl*.57+sin(pi*f)*1.08+f*.6,0)
 hero.rotation.order='YXZ'
 hero.rotation.y=pi*e+lean*.38-.14*(1-e)+f*.56
 hero.rotation.x=-curl*1.54+f*4.67
 hero.rotation.z=lean*.26+f*.28
 let ss=1-.18*air;shadow.position.set(x,ground+.035,0);shadow.scale.set(2.8*ss,1.9*ss,1)
 aura.visible=shield>0&&(shield>3||sin(t*12)>0);aura.material.color.set(0x27ddff)
 gem.visible=mode==='intro'&&q<.75
 gem.position.set(-1.25*(1-e),1.74+sin(q*pi)*.6,.78)
 gem.rotation.y=t*6;gem.scale.setScalar(1-clamp((q-.43)*3.2))
 beam.visible=mode==='intro'&&q>.22&&q<.87
 const caught=mode==='fall',pursue=mode==='run'&&(patrol>0||risk>0)&&boost<=0
 const grab=clamp((fall-.39)/.8),lift=clamp((fall-1.13)/1.22)
 const kind=hunt[current][3],hover=['beam','wind','bubble','spores','petals','fire'].includes(kind)
 const rise=lift*lift*(3-2*lift)*(hover?1:0)
 let side=x>0?-1:1
 if(caught){
 const stumble=clamp(fall/.56),turn=clamp((fall-.16)/.74)
 const sink=['sand','roots','honey'].includes(kind)?-.51*lift:0
 hero.position.set(x,.12*stumble+1.55*rise+sin(t*8)*.05*grab+sink,0)
 hero.rotation.set(.68*sin(pi*stumble)-.14*grab,pi*(1+turn)+(kind==='wind'?lift*2*pi:0),.13*sin(t*12)*grab)
 bird.head.rotation.x=-.48*grab;bird.head.rotation.y=.26*sin(t*7)
 bird.wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*(1.37+.47*sin(t*18))})
 shoes.forEach(({leg},i)=>leg.rotation.x=(i?1:-1)*.76*sin(t*14))
 for(let a of items)if(a.d<dist+4)a.o.visible=false
 }
 snare(current,t,hero,caught?grab:0,rise)
 const h=hunters[current],hunter=current?h.root:drone,alt=current?h.alt:1.9
 drone.visible=false
 hunter.visible=mode==='start'||mode==='intro'||pursue||caught
 const near=risk>0?1:clamp(min(3.65-patrol,patrol)*1.65)
 hunter.position.set(home?1.47+.1*sin(t):x+1.57,home?2.16+sin(t*3)*.13:2.2+sin(t*5)*.17,home?-2.5:mix(-2.5,1.1,e))
 if(pursue){
 let px=side*(1.38+.16*sin(5*t+current)+(1-near)*2.76)
 hunter.position.set(x*.75+px,alt<1.3?alt*.78:alt+.21*sin(t*4),.78+.36*cos(t*3+current)+1.68*(1-near))
 }
 if(caught){
 if(hover)hunter.position.set(x+side*1.5*(1-grab),2+2.04*grab+1.55*rise,1.23*(1-grab))
 else hunter.position.set(x+side*(1.46+.19*grab),alt+.15*grab+.38*sin(pi*grab),.81-1.55*grab)
 }
 beam.visible=kind==='beam'&&(beam.visible||caught&&fall>.41)
 let target=caught?new T.Vector3(x,.07+1.55*rise,0):new T.Vector3(0,1,0)
 beam.material.color.set(caught?hunt[current][1]:0xff1636)
 beam.position.lerpVectors(target,hunter.position,.5)
 beam.scale.set(caught?grab*1.81:1,hunter.position.distanceTo(target),caught?grab*1.81:1)
 beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),hunter.position.clone().sub(target).normalize())
 hunter.rotation.y=caught?-.4*side*(hover?1-grab:1):home?-.44:pursue?-.39*side:pi+.38
 hunter.rotation.z=alt>1.3?.088*sin(t*3):0
 hunter.scale.setScalar(caught?.91:home?.635:pursue?.78:.56)
 if(current&&hunter.visible)h.update(t,pursue)
 else if(!current)props.forEach(a=>a.rotation.y=t*31)
 rushFX()
 environment(level,dist)
 for(let i=0;i<blocks.length;i++){let b=blocks[i];b.position.z=((dist-i*40+2080)%240)-160;b.visible=b.position.z<33&&b.position.z> -126}
 for(let a of items)if(a.type==='coin'||gifts[a.type])a.o.rotation.y=.72*sin(t*4+a.d*.19)
 for(let p of debris){p.life-=dt;p.o.visible=p.life>0;p.o.position.x+=p.vx*dt;p.o.position.y+=(p.vy-=dt*16)*dt;p.o.position.z+=p.vz*dt;p.o.rotation.z+=dt*10}
 let aspect=innerWidth/innerHeight
 camX=mix(camX,x*.76,1-exp(-dt*6));camY=mix(camY,y*.55,1-exp(-dt*6))
 let cz=mix(max(6.47,2.95/aspect),max(6.3,3.92/aspect),e)
 cam.position.set(camX+shake*sin(t*91),mix(1.67,4.1,e)+camY+shake*cos(t*87)+hop*.28,cz)
 cam.lookAt(camX*.81,mix(1.49,.42,e)+camY*.75,-4*e);cam.rotateZ(-lean*.04)
 cam.fov=mix(56,62+speed*.22+5*pace,e)
 if(home&&innerHeight>570){cam.position.y=1.05;cam.lookAt(0,1.12,0)}
 if(caught){
 cam.position.set(x+side*(hover?1.2-grab:.78),2.5+rise,max(hover?7.45:5.82,3.35/aspect))
 cam.lookAt(x+(hover?0:side*.5),hover?2.04+rise*1.54:1.39,0);cam.fov=55
 }
 if(mode==='celebrate'){
 hero.rotation.set(0,pi+pi*clamp(fall*1.72),0);hero.position.set(x,abs(sin(fall*6))*.6,0)
 cam.position.set(x,1.71,5.45);cam.lookAt(x,1.52,0)
 for(let a of items)if(a.d<dist+3)a.o.visible=false
 }
 cam.updateProjectionMatrix()
}
function resize(){rend.setPixelRatio(min(devicePixelRatio,1.65,1500/innerWidth));rend.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight}
window.addEventListener('resize',()=>{resize();rend.render(scene,cam)})
resize();window.frameElement.dataset.ready='1'
function setText(id,value){
 const el=$(id),str=String(value)
 if(el.textContent!==str)el.textContent=str
}
let lastQuestion=null,last=performance.now()
menu()
function frame(now){
 requestAnimationFrame(frame)
 let dt=min(.1,(now-last)/1000);last=now
 if(['pause','end','win','maps','error','saving','loading','buy','limit'].includes(mode))return
 t+=dt
 if(mode==='intro'){let prev=intro;intro+=dt;if(prev<.72&&intro>=.72){burst(16,0x53faff);sound(970,380,.37,.033)}if(intro>=1.25){mode='run';note(level?hunt[level][0]+' peşinde!':'↑  Zıpla',1.05)}}
 if(mode==='run'){
 acc+=dt
 while(acc>=1/90&&mode==='run'){run(1/90);ticks++;acc-=1/90
 if(ticks>=54000&&mode==='run'){mode='fall';fall=0}
 }
 if(!level&&dist>26&&dist<32&&toast<=0)note('↓  Kay',1.22)
 if(!level&&dist>43&&dist<49&&toast<=0)note('→  Rampaya çık',1.3)
 }
 if(gate&&lastQuestion!==gate){
  lastQuestion=gate
  const asked=gate.word[0]
  setTimeout(()=>quiz.seen(asked),0)
 }
 mixFrame()
 if(mode==='fall'){
 if(fall<.47&&fall+dt>=.47)sound(184,642,1.18,.041)
 fall+=dt;shake=0;curl*=exp(-dt*15)
 if(fall>=2.94){finish(false);return}
 }
 if(mode==='celebrate'){fall+=dt;if(fall>1.53){finish(true);return}}
 setText('meters',Math.floor(dist)+' / '+meterGoal()+' m')
 setText('money',coins+' / '+coinGoal())
 $('meters').classList.toggle('done',dist>=meterGoal())
 $('money').parentElement.classList.toggle('done',coins>=coinGoal())
 $('toast').hidden=toast<=0;if(gate)setText('task',gate.word[0]+'  →  ?');$('task').hidden=!gate
 $('pace').classList.toggle('boost',boost>0)
 setText('velocity',Math.round(speed*3.6))
 $('bar').style.width=min(100,100*speed/42)+'%'
 setText('speedtag',boost>0?'TURBO '+boost.toFixed(1).replace('.',',')+' sn':slow>0?'YAVAŞ':'km/sa')
 let statuses=[heart?'♥ +1':'',double>0?'×2 '+Math.ceil(double)+' sn':'',slow>0?'Yavaş '+Math.ceil(slow)+' sn':'',risk>0?hunt[level][0]+' '+Math.ceil(risk)+' sn':'',shield>0?'Kalkan '+Math.ceil(shield)+' sn':'',magnet>0?'Mıknatıs '+Math.ceil(magnet)+' sn':''].filter(Boolean)
 $('effect').hidden=!statuses.length;setText('effect',statuses.join(' • '))
 pose(dt);rend.render(scene,cam)
}
requestAnimationFrame(frame)
