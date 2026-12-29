import {waveCount,formation,strength,interval,tips} from './waves.js'
import * as T from 'three'
import {papi,box,rod,ball,obj,mat,pi,group,shade,ring,V,clamp} from './art'
const $=id=>document.getElementById(id),sin=Math.sin,cos=Math.cos,rand=Math.random,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=(x,z)=>({x,z})
const worlds=['Büyülü Orman','Çöl Krallığı','Buzul Vadisi','Lav Dağları','Karanlık İmparatorluk']
const palette=[[0x8fcb52,0x206849,0x49a141,0xf3c478,0x31cadd],[0xf0bb67,0x397a58,0x65a541,0xffdc94,0x30c7c6],[0xc2edff,0x417fa6,0xe4faff,0x82bce4,0x39b3ed],[0x584159,0x301f44,0xab4241,0xaf7261,0xff6020],[0x64548d,0x312764,0x9152b4,0xb493ae,0x5f94fa]]
const types=['Okçu','Ateş','Buz','Şimşek','Mancınık','Büyücü'],descs=['Seri atış, zırha zayıf','Alan hasarı','Yavaşlatır, hasarı %45 artırır','Zincir saldırısı','Uzak alan hasarı','Zırha ve ejderhaya güçlü'],cost=[60,95,70,120,135,105],colors=[0x71c341,0xfd5327,0x62edff,0xffcc1c,0xa98461,0xb65eff],range=[3.95,3.55,3.6,4,5.6,3.9],dmg=[9,21,8,17,37,15],delay=[.44,1.22,.75,1,1.95,.99]
let save={stage:1,bests:{},xp:0,gold:0,sound:true}
const bridge=window.frameElement?.kristal
let ticks=0,controls=[],acc=0,attempt=null,busy=false,remaining=null,day='',pending=null
function sync(x){
 save.bests=Object.fromEntries(Object.entries(x.bests||{}).map(([k,v])=>[k,v.score]));save.stage=Math.min(50,1+Math.max(0,...Object.keys(save.bests).map(Number)))
 save.xp=x.earnedXp||0;save.gold=x.earnedGold||0;remaining=x.remaining;day=x.day
}
if(bridge){sync(bridge.initial);save.sound=window.frameElement.dataset.sound!=='off'}
function record(...row){controls.push([ticks,...row])}
function limit(){panel('PAPİ • KRİSTAL KALESİ','Kale bugün güvende!','<p>Günlük hakkın bitti. Yarın yeniden oyna veya Premium Pro ile sınırsız devam et.</p>');btn('Premium Pro paketleri',()=>bridge.plans(),'big');btn('Çıkış',()=>bridge.close(),'quiet')}
function leave(){if(busy)return;if(attempt&&mode!=='over'){panel('SAVAŞ SÜRÜYOR','Kaleden ayrılmak istiyor musun?','<p>Başladığın savaşın hakkı geri verilmez.</p>');btn('Devam et',close,'big');btn('Çıkış',()=>bridge.close())}else bridge?.close()}
window.dmKristalBack=()=>{if(busy)return;if(!$('overlay').hidden){if(mode==='over'||$('panel').dataset.quiz==='yes')return;let first=$('panel').querySelector('button');if(first?.textContent==='Premium Pro paketleri')bridge?.close();else close()}else pause()}
function castleMixer(enabled){
 let ctx,bus,music,loading=false,bank=[],next=[],active=0
 const overlay=document.getElementById('overlay')
 // Pitch sweep, duration, noise fraction, optional overtone. Launch / contact pairs.
 const sounds=[
  [960,260,.105,.52],[285,96,.095,.64],
  [190,580,.19,.82],[165,52,.29,.78],
  [940,1810,.13,.1,1.5],[2150,1480,.21,.24,1.34],
  [1530,230,.095,.77],[480,88,.16,.85],
  [146,61,.23,.43],[107,38,.39,.68],
  [350,980,.22,.05,1.5],[860,404,.28,.09,1.25],
  [520,740,.095,.08],[320,190,.09,.3]
 ]
 function render([start,end,d,mix,harm],id){
  const b=ctx.createBuffer(1,Math.ceil(d*ctx.sampleRate),ctx.sampleRate),data=b.getChannelData(0)
  let phase=0,noise=0
  for(let j=0;j<data.length;j++){
   const t=j/data.length,f=start*Math.pow(end/start,t),k=id===6||id===7 ? .87:Math.min(.65,5*f/ctx.sampleRate)
   phase+=2*Math.PI*f/ctx.sampleRate
   noise+=k*(2*Math.random()-1-noise)
   const env=Math.min(1,j/(ctx.sampleRate*.003))*(1-t)**2
   const tone=Math.sin(phase)+(harm ? .48*Math.sin(phase*harm):0)
   data[j]=env*((1-mix)*tone+mix*noise*1.8)*(id===9 ? .115:.066)
  }
  return b
 }
 function syncAudio(){
  if(!ctx)return
  const on=enabled()&&!document.hidden&&overlay.hidden
  bus.gain.setTargetAtTime(on?1:0,ctx.currentTime,.009)
  if(!on||loading||music)return
  loading=true
  fetch('forest.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
   .then(data=>ctx.decodeAudioData(data)).then(buffer=>{
    const level=ctx.createGain()
    level.gain.value=.22
    level.connect(bus)
    music=ctx.createBufferSource()
    music.buffer=buffer
    music.loop=true
    music.connect(level)
    music.start()
   }).catch(()=>{loading=false})
 }
 function unlock(){
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    bus=ctx.createGain()
    bus.connect(ctx.destination)
    bank=sounds.map(render)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   syncAudio()
  }catch{}
  return ctx
 }
 function play(id,delay=0){
  if(!bank[id]||!enabled()||document.hidden||!overlay.hidden||active>=12)return
  const time=ctx.currentTime+delay
  if(time<next[id])return
  next[id]=time+.055
  const source=ctx.createBufferSource()
  source.buffer=bank[id]
  source.playbackRate.value=.96+.08*Math.random()
  source.connect(bus)
  active++
  source.onended=()=>{active--;source.disconnect()}
  source.start(time)
 }
 new MutationObserver(syncAudio).observe(overlay,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',syncAudio)
 document.addEventListener('keydown',unlock,{capture:true})
 return {unlock,syncAudio,play}
}
const battleSound=castleMixer(()=>save.sound)
let audio
function fx(hz,d=.13,end=hz*1.5,vol=.035){if(!audio||!save.sound)return;let t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+d);o.start();o.stop(t+d)}
document.addEventListener('pointerdown',()=>{audio=battleSound.unlock()},{capture:true})
const renderer=new T.WebGLRenderer({antialias:true,alpha:true}),cam=new T.OrthographicCamera(-8,8,10,-10,.1,175),scene=new T.Scene()
$('field').append(renderer.domElement)
function light(p){p.add(new T.HemisphereLight(0xfff9ed,0xb4a9eb,1.72));let l=new T.DirectionalLight(0xfff1cb,2.22);l.position.set(-6,10,4);p.add(l);l=new T.DirectionalLight(0xd5f6ff,.84);l.position.set(3,4,-5);p.add(l)}
light(scene)
const rock=new T.DodecahedronGeometry(1),gem=new T.OctahedronGeometry(1),wood=0x874228,stone=0xb6bac2,dark=0x414556,gold=0xffbe22,roof=0x326ceb
function crystal(g,c,x,y,z,k){return obj(g,gem,c,x,y,z,k,k*1.8,k)}
function tower(p,i,lv){
 let g=group(p),c=colors[i]
 rod(g,dark,0,.16,0,.77,.88,.32,10);rod(g,stone,0,.72,0,.56,.69,1.06,10)
 for(let a=0;a<6;a++){let b=a*pi/3;box(g,wood,.56*sin(b),.79,.56*cos(b),.135,.98,.135)}
 rod(g,wood,0,1.23,0,.78,.7,.26,10);rod(g,lv>1?gold:0xffd391,0,1.37,0,.79,.79,.12,10)
 for(let a=0;a<lv;a++)crystal(g,gold,(a-(lv-1)/2)*.25,.83,.66,.115)
 if(i===0){rod(g,wood,0,1.7,0,.46,.53,.67,8);box(g,0x391f22,0,1.75,.49,.18,.4,.09);rod(g,c,0,2.36,0,.05,.95,.91,8);rod(g,0x378039,0,2,0,.85,.96,.13,8)}
 else if(i===4){for(let a of [-1,1])box(g,wood,a*.46,1.73,0,.24,.67,.85);let o=group(g,0,1.98,0);o.rotation.x=.89;rod(o,0x37435c,0,0,0,.4,.5,1.55);rod(o,gold,0,.61,0,.46,.46,.18);rod(o,0x18172a,0,.79,0,.32,.32,.05)}
 else {for(let a of [-1,1])rod(g,lv===3?gold:dark,a*.53,1.83,0,.08,.21,1,6).rotation.z=-a*.35
 crystal(g,c,0,2.04,0,.52);crystal(g,mat(0xfffcd3,-1),0,2.05,.36,.19)
 if(i===1)for(let a of [-1,1])crystal(g,0xffaa14,a*.33,2,0,.24).rotation.z=-a*.3
 if(i===2)for(let a of [-1,1])crystal(g,c,a*.31,2.33,0,.2).rotation.z=-a*.52
 if(i===3)ring(g,gold,0,2.03,0,.68,.065)
 if(i===5)ring(g,0xff82fb,0,2.15,0,.69,.068).rotation.x=1.26}
 if(lv>1)rod(g,gold,0,.43,0,.72,.74,.14,10)
 if(lv>2)for(let a of [-1,1])crystal(g,c,a*.78,1.73,0,.215)
 g.scale.setScalar(.88+.08*lv);return g
}
let icons=[]
{let s=new T.Scene(),camera=new T.OrthographicCamera(-1.92,1.92,1.92,-1.92,.1,30);camera.position.set(4,5,9);camera.lookAt(0,1.45,0);light(s);renderer.setSize(120,120,false)
for(let i=0;i<6;i++){let obj=tower(s,i,2);renderer.render(s,camera);icons.push(renderer.domElement.toDataURL());obj.removeFromParent()}}
let root,land,hero,bird,castleGem,trees,river,stage,world,paths,pads,units,shots,items,particles,wave,waves,spawn,waiting,life,cash,charge,rate=1,boost,freeze,heroTime,storm,selected,pick,mode,progress=0,anim=0,time=0,unitId=0,dim,marker,topY,shield,quizN=0,chestGiven
function batch(g){
 let map=new Map();g.updateMatrixWorld(true)
 g.traverse(o=>{if(!o.isMesh)return;let k=o.geometry.uuid+o.material.uuid;if(!map.has(k))map.set(k,[]);map.get(k).push(o)})
 g.clear()
 for(let arr of map.values()){let o=arr[0],m=new T.InstancedMesh(o.geometry,o.material,arr.length);arr.forEach((a,i)=>m.setMatrixAt(i,a.matrixWorld));g.add(m)}
}
function size(){
 const W=innerWidth,H=innerHeight,wide=W>H&&H<=590,A=wide?12:$('wave').getBoundingClientRect().bottom+9,B=wide?H-9:$('actions').getBoundingClientRect().top-6
 dim=Math.min(W*(wide?.46:.99)/14.6,(B-A)/16.8)
 let offset=(H/2-(A+B)/2)/dim/.8
 cam.left=-W/2/dim;cam.right=-cam.left;cam.top=H/2/dim;cam.bottom=-cam.top
 cam.position.set(0,64,48+offset);cam.lookAt(0,0,offset);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));renderer.setSize(W,H,false)
 topY=(A+B)/2
 for(let o of [...pads,...items])place(o)
}
function place(o){let b=o.btn;b.style.left=(innerWidth/2+o.x*dim)+'px';b.style.top=(topY+(.8*o.z-(o.kind!=null?.8:.18))*dim)+'px';if(!o.item)b.style.width=b.style.height=clamp(dim*(o.kind!=null?2:1.22),28,59)+'px'}
function tree(x,z,k,r){
 const g=group(land,x,0,z),p=palette[world];g.scale.setScalar(k)
 rod(g,wood,0,.56,0,.16,.24,1.12,6)
 for(let i=0;i<3;i++)rod(g,i===0?p[1]:i===2?p[2]:new T.Color(p[1]).lerp(new T.Color(p[2]),.56),0,1.18+i*.62,0,.07,1.02-.19*i,1.52,7).rotation.y=i+.1*x
 shade(land,2.9*k,2*k,x+.25,.028,z,.37)
}
function fort(x,z){
 const g=group(land,x,0,z);shade(g,6,4)
 box(g,dark,0,.63,0,3.1,1.35,1.32);box(g,0xffe6b1,0,.89,.16,2.8,1.38,1.12)
 for(let a of [-1,1]){
 let t=group(g,a*1.33,0,0);rod(t,stone,0,1,0,.55,.68,2,10);rod(t,dark,0,.2,0,.72,.76,.35,10);rod(t,0xffe6b1,0,2,0,.73,.72,.42,10);rod(t,roof,0,2.77,0,.06,.88,1.32,10);rod(t,0x294eae,0,2.22,0,.87,.96,.16,10);rod(t,0x659cff,0,2.65,0,.53,.66,.19,10);rod(t,gold,0,2.14,0,.92,.92,.12,10)
 box(t,dark,0,1.38,.57,.16,.57,.12);rod(t,gold,0,3.74,0,.035,.035,.9);box(t,0xff3953,.31,3.92,0,.6,.36,.06)
 }
 box(g,wood,0,.55,.76,1,1.2,.15);ball(g,wood,0,1.12,.76,.5,.46,.075)
 for(let i of [-1,1])box(g,gold,0,.72+i*.29,.87,1,.11,.06)
 rod(g,gold,0,1.63,0,.66,.73,.17);castleGem=crystal(root,0x31e9ff,x,2.68,z,.64);crystal(g,mat(0xe0ffff,-1),0,3.02,.3,.16)
}
function setup(n){
 attempt=pending=null;ticks=0;controls=[];acc=0;time=0

 clearRange();if(root){root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});root.removeFromParent()}
 root=group(scene);land=group(root);stage=n;world=Math.floor((n-1)/10);wave=0;waves=waveCount;life=10;cash=180+world*20;charge=boost=freeze=storm=heroTime=0;units=[];shots=[];items=[];particles=[];rate=1;selected=pick=null;mode='prep';quizN=0
 $('overlay').hidden=true;$('marks').replaceChildren();$('toast').style.opacity=0
 let seed=n*737,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),side=n%2?1:-1,p=palette[world]
 scene.background=new T.Color(p[0])
 box(land,p[0],0,-.38,0,135,.75,84)
 const bend=.76*sin(stage*2.17),drift=.65*cos(stage*1.56)
 const f=(x,z)=>V(side*(x+(z<-5?bend:z<2?drift:0)),0,z+(Math.abs(z+.34)<.1?bend*.5:0)),h=(n%5-2)*.38
 const pts=[f(-4.65,-11),f(-4.65,-7.1),f(-3.45,-5.9+h),f(3.5,-5.9+h),f(4.68,-4.8+h),f(4.68,-1.45),f(3.4,-.34),f(-3.5,-.34),f(-4.7,1),f(-4.7,3.66-h),f(-3.55,4.98-h),f(-.7,4.98-h),f(.5,6.1),f(.5,8.36)]
 paths=[new T.CatmullRomCurve3(pts,false,'catmullrom',.29)]
 if(world>=1)paths.push(new T.CatmullRomCurve3([f(11,-3.1),f(6.3,-3.1),f(4.68,-2.58),...pts.slice(5)],false,'catmullrom',.29))
 if(world>=3)paths.push(new T.CatmullRomCurve3([f(-11,2.7),f(-6,2.7),...pts.slice(9)],false,'catmullrom',.29))
 let roads=[]
 for(let i=0;i<470;i++){
 let x=r()*48-24,z=r()*36-18,k=.24+r()*1.4
 let c=new T.Color(p[0]).multiplyScalar(.82+Math.floor(r()*4)*.07)
 obj(land,rock,c,x,.001,z,k,.006,k*.7)
 }

 paths.forEach((path,j)=>{
 let length=path.getLength()
 for(let i=0;i<=length*3.5;i++){let a=path.getPointAt(i/length/3.5);if(j&&roads.some(q=>Math.hypot(q.x-a.x,q.z-a.z)<.22))continue
 roads.push(a);rod(land,0xb2834e,a.x,.004+i*.00007,a.z,1.07,1.07,.038,12);rod(land,p[3],a.x,.033+i*.00007,a.z,.961,.961,.038,12)
 for(let b=0;b<2;b++)obj(land,rock,b?0xe8ae68:0xffdc9e,a.x+r()*1.3-.65,.081,a.z+r()*1.3-.65,.04+r()*.11,.012,.055)
 }})
 const waterX=side*7.89
 river=group(root)
 for(let i=-30;i<30;i++){let x=waterX+sin(i*.47)*.84
 rod(land,0xe5c78a,x,.005,i,1.74,1.74,.045,14);rod(land,p[4],x,.036,i,1.53,1.53,.042,14)
 for(let j=0;j<2;j++)box(river,0xb5f7ff,x+r()*2-1,.071,i+r(),.18+r()*.36,.016,.05)
 }
 batch(river)
 if(world>=1)for(let j=0;j<14;j++)box(land,j%2?wood:0xbd7141,side*(5.6+j*.33),.09,-3.1,.311,.16,2)
 for(let i=0;i<570;i++){
 let x=r()*54-27,z=r()*39-20
 if(Math.abs(x)<5.96||Math.abs(x-waterX-sin(z*.47)*.84)<1.75||world>=1&&Math.abs(z+3.1)<1.9||world>=3&&Math.abs(z-2.7)<1.9)continue
 tree(x,z,.53+r()*.8,r)
 }
 for(let i=0;i<530;i++){
 let x=r()*27-13.5,z=r()*25-12.5
 if(roads.some(q=>Math.hypot(q.x-x,q.z-z)<1.13)||Math.abs(x-waterX-sin(z*.47)*.84)<1.65)continue
 let k=.05+r()*.16
 obj(land,rock,i%4===0?0xffef7e:i%3===0?0xffffff:p[2],x,.05,z,k,k*.88,k)
 if(i%6===0)obj(land,rock,0x788596,x,.02,z,k*2.5,k*1.9,k*2)
 }
 for(let j of [-1,1]){
 for(let i=0;i<14;i++)tree(j*(.5+i*.61),10.89+r()*1.19,.49+r()*.56,r)
 for(let i=0;i<6;i++)if(world===0||i!==2&&i!==3)tree(j*(5.65+r()*.58),-8.5+i*3.16,.42+r()*.47,r)
 }
 for(let i=0;i<8;i++)tree(side*(-2.2+i*.93),-8.34-r()*.6,.32+r()*.31,r)
 for(let i=0;i<30;i++){
 let x=r()*14-7,z=r()*19-9.5
 if(roads.some(q=>Math.hypot(q.x-x,q.z-z)<1.43))continue
 for(let j=-1;j<=1;j++)rod(land,p[2],x+.1*j,.15,z,.006,.063,.32,4).rotation.z=-j*.49
 }
 for(let i=-16;i<=16;i++)if(Math.abs(i+side*4.65)>1.8)tree(i,-10.4-r(),.68+r()*.47,r)
 for(let a of [-1,1]){let x=side*(-4.65+bend)+a*1.24;rod(land,wood,x,1,-8.58,.12,.16,2);box(land,0xf34332,x,1.6,-8.52,.64,.96,.12);crystal(land,gold,x,1.6,-8.39,.16)}
 for(let i=0;i<3;i++)for(let a of [-1,1])box(land,0xfff4be,side*(-4.65+bend)+a*.23,.08,-8.67+i*.48,.58,.06,.14).rotation.y=a*.55
 fort(side*.5,8.46)
 pads=[[-4.45,-3.12+h*.4],[-.8,-3.1+h*.5],[2.3,-3.05+h*.4],[-2.24,2.26-h*.4],[1.17,2.38-h*.4],[4.78,2.44],[-2.87,7.79],[4.47,6.98]].map(([u,z],index)=>{
 let x=side*u,g=group(land,x,0,z);shade(g,2.8,2.7)
 rod(g,0x775631,0,.12,0,.95,1,.27,10);rod(g,0xffe0a1,0,.27,0,.88,.94,.14,10);rod(g,0xba9157,0,.35,0,.72,.72,.03,10)
 let btn=document.createElement('button');btn.className='pad';btn.textContent='+';btn.setAttribute('aria-label','Kule yeri '+(index+1));$('marks').append(btn)
 let pad={x,z,btn,index,kind:null};btn.onclick=()=>choose(pad);return pad})
 batch(land)
 hero=group(root,side*3.42,0,5.65);bird=papi(hero);bird.root.scale.setScalar(1.09);bird.root.rotation.x=-.61;bird.root.position.y=.53
 for(let j=-1;j<=1;j++)rod(bird.head,gold,j*.38,.67,.14,.01,.17,j===0?.6:.43,5)
 crystal(bird.head,0x337cff,0,.46,.63,.125)
 let armor=group(bird.body);armor.name='armor';armor.visible=false
 ball(armor,gold,0,.55,.05,.59,.48,.5,12)
 for(let j of [-1,1])ball(armor,gold,j*.51,.76,.03,.29,.22,.34,10)
 crystal(armor,0x3bcbff,0,.6,.55,.16)
 ;shade(hero,2,1.5);shield=ring(hero,gold,0,1.6,0,.72,.109);shield.rotation.x=pi/2;shield.visible=false
 $('stage').textContent='BÖLÜM '+stage+' / 50';$('name').textContent=worlds[world];$('speed').textContent='1×';$('sound').textContent=save.sound?'♫':'×'
 ui();size()
}
let toastTimer
function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,2100)}
function clearPick(){clearRange();selected=pick=null}
function highlight(a){
 marker?.removeFromParent()
 let k=range[a.kind]+.33*(a.lv-1)
 marker=ring(root,mat(0xffff93,-1),a.x,.16,a.z,k,.045);marker.rotation.x=pi/2
}
function choose(a){
 if(selected===a){clearPick();ui();return}
 clearRange()
 if(a.kind!=null){clearPick();selected=a;highlight(a)}
 else if(pick!=null){build(a,pick);return}
 else selected=a
 ui()
}
function clearRange(){if(marker){marker.geometry.dispose();marker.removeFromParent();marker=null}}
function build(a,i){
 if(cash<cost[i])return toast('Savaş altını yetersiz.')
 record("build",a.index,i);cash-=cost[i];a.kind=i;a.lv=1;a.cd=.1;a.paid=cost[i];a.btn.textContent='';a.btn.setAttribute('aria-label',types[i]+' kulesi');a.btn.className='placed';refresh(a)
}
function refresh(a){
 a.mesh?.removeFromParent()
 if(a.kind!=null){a.mesh=tower(root,a.kind,a.lv);a.mesh.position.set(a.x,.32,a.z)}
 place(a);burst(a,0xffd344);fx(460);clearPick();ui()
}
function update(){
 $('money').textContent=cash;$('hp').textContent=life+' / 10';$('wave').textContent='Dalga '+wave+' / '+waves
 $('energy').style.setProperty('--pct',charge+'%');$('ult').classList.toggle('lit',charge>=100)
 $('send').textContent=mode==='run'?'⚔  '+(waiting+units.length)+' düşman':wave?'›  '+(wave+1)+'. dalgayı başlat':'›  İlk dalgayı başlat'
}
function ui(){
 update()
 let shop=$('shop');shop.replaceChildren()
 for(let a of pads)a.btn.classList.toggle('on',a.kind==null&&(selected===a||pick!=null))
 let a=selected,k=a?.kind
 if(k!=null){
 let price=Math.ceil(cost[k]*a.lv*.72),refund=Math.floor(a.paid*.72)
 $('hint').textContent=types[k]+' • Seviye '+a.lv+' / 3 • '+descs[k]
 for(let [title,fn] of [[a.lv===3?'En üst seviye':'Yükselt · '+price,()=>{if(cash<price)return toast('Savaş altını yetersiz.');record("up",a.index);cash-=price;a.paid+=price;a.lv++;refresh(a)}],['Sat · +'+refund,()=>{record("sell",a.index);cash+=refund;a.kind=null;a.btn.className='pad';a.btn.textContent='+';a.btn.setAttribute('aria-label','Kule yeri '+(a.index+1));refresh(a)}],['Kapat',()=>{clearPick();ui()}]]){
 let b=document.createElement('button');b.className='upgrade';b.textContent=title;b.disabled=title==='En üst seviye';b.onclick=fn;shop.append(b)}
 }else{
 $('hint').textContent=pick!=null?descs[pick]+' • Bir + noktasına dokun':a?'Kurmak istediğin kuleyi seç':mode==='prep'&&pads.some(t=>t.kind!=null)?tips[wave]:pads.some(t=>t.kind!=null)?'Kuleye dokunarak yükselt veya sat':'Kule kurmak için bir + noktasına dokun'
 types.forEach((n,i)=>{let b=document.createElement('button');b.className=pick===i?'picked':'';b.innerHTML='<img alt="" src="'+icons[i]+'">'+n+'<b><i class="coin"></i> '+cost[i]+'</b>';b.onclick=()=>{if(cash<cost[i])return toast(descs[i]+' • '+cost[i]+' altın gerekiyor.');if(selected)build(selected,i);else{pick=pick===i?null:i;ui()}};shop.append(b)})}
}
$('field').onclick=()=>{clearPick();ui()}
function enemy(kind,lane){
 let path=paths[lane],g=group(root),m=group(g),c=[0x65ba43,0x647ba2,0x9295a8,0x73379b,0x16b292,0xe63e35][kind],scale=[.9,.96,1.23,.84,.95,1.55][kind],fly=kind===3||kind===5
 m.scale.setScalar(scale);shade(g,scale*1.7,scale*1.4,0,.11,0,.46)
 obj(m,rock,c,0,.7,0,.41,.47,.35);ball(m,c,0,1.18,0,.49,.44,.435,10)
 let wings=[]
 for(let a of [-1,1]){
 let ear=rod(m,kind===5?gold:c,a*.44,1.47,0,.01,.19,.49,5);ear.rotation.z=-a*.7
 ball(m,0xfffae7,a*.185,1.19,.385,.121,.118,.078,8);ball(m,0x201530,a*.18,1.19,.45,.06,.08,.044,8)
 box(m,dark,a*.16,1.32,.42,.25,.065,.08).rotation.z=a*.3
 if(fly){let wing=group(m,a*.38,.96,0);wings.push(wing);obj(wing,gem,c,a*.41,0,0,.67,.36,.096)}
 else obj(m,rock,kind===2?stone:wood,a*.24,.26,0,.19,.22,.25)
 }
 if(kind===1)ball(m,0x222333,0,1,.5,.19,.17,.18,8)
 if(kind===2){box(m,dark,0,1.56,0,1,.27,.9);box(m,0xd4b376,0,.65,.28,.75,.6,.18)}
 if(kind===4){rod(m,0x277293,0,1.79,0,.05,.63,.65,7);box(m,0xffffff,0,.8,.39,.34,.085,.1);box(m,0xffffff,0,.8,.39,.09,.34,.1)}
 if(kind===5){ball(m,0xff9925,0,1,.45,.34,.18,.29,10);for(let a of [-1,1])rod(m,0xfffacb,a*.17,.8,.55,.09,.01,.22,6)}
 if(!fly){m.scale.setScalar(1);batch(m);m.scale.setScalar(scale)}
 let bar=group(g,0,scale*2+.31+(fly?.42:0),0);bar.rotation.x=-.92
 box(bar,mat(0x352337,-1),0,0,0,1.08,.165,.03)
 let hpbar=box(bar,mat(0x69ff65,-1),0,0,.033,1,.098,.02)
 let hp=strength(stage,wave,kind,lane)
 const u={id:unitId++,path,len:path.getLength(),s:0,kind,hp,max:hp,speed:[1.65,2.78,1.13,2.02,1.42,1.05][kind]*(1+.002*stage),slow:0,g,m,hpbar,wings,fly,heal:2,...pos(path.points[0].x,path.points[0].z)}
 units.push(u)
}
function burst(a,c,n=9){
 for(let j=0;j<n;j++){let o=obj(root,gem,mat(c,-1),a.x,1,a.z,.13,.17,.13);particles.push({o,life:.5,vx:rand()*5-2.5,vz:rand()*5-2.5,vy:rand()*5})}
}
function zap(a,b,c){
 const g=group(root),v=V(a.x,a.y??2.1,a.z),to=V(b.x,1,b.z)
 for(let i=1;i<=5;i++){let p=V(a.x,a.y??2.1,a.z).lerp(to,i/5);if(i<5)p.x+=rand()*.6-.3
 let bolt=box(g,mat(c,-1),(p.x+v.x)/2,(v.y+p.y)/2,(v.z+p.z)/2,.085,.085,v.distanceTo(p));bolt.lookAt(p);v.copy(p)}
 particles.push({o:g,life:.16})
}
function retire(g){g.traverse(o=>{if(o.isInstancedMesh)o.dispose()});g.removeFromParent()}
function hit(u,d){
 if(u.hp<=0)return
 u.hp-=d*(u.slow>0?1.45:1)
 if(u.hp<=0){
 cash+=u.kind===5?45:5;burst(u,0xffdd47,5);retire(u.g);fx(390,.07,180,.012);update()
 }else{u.hpbar.scale.x=u.hp/u.max;u.hpbar.position.x=(u.hp/u.max-1)/2;u.m.rotation.x=-.18}
}
function fire(a,u,i,lv){
 let power=(dmg[i]||12)*(1+(lv-1)*.82),c=colors[i]||0xffda47
 battleSound.play(2*i)
 if(i===3){
 battleSound.play(7,.04)
 let v=u;zap(a,u,0x89ffff);hit(v,power)
 let done=[v];for(let j=0;j<2;j++){let b=units.find(x=>!done.includes(x)&&x.hp>0&&dist(v,x)<2.8);if(!b)break;done.push(b);battleSound.play(7,.04+.065*done.length);zap(v,b,0x89ffff);hit(b,power*.65);v=b}return
 }
 let o=obj(root,gem,mat(c,-1),a.x,2,a.z,.18,.2,.18)
 shots.push({o,a,u,i,t:0,power,c,duration:dist(a,u)/(i===4?8:17)})

}
function chest(){
 let path=paths[0],p=path.getPointAt(.16+.17*((wave-1)%4));if(items.length>=3)items.shift().btn.remove();let btn=document.createElement('button')
 let a={x:p.x,z:p.z,item:true,btn};items.push(a);btn.className='chest';btn.textContent='?';btn.setAttribute('aria-label','Soru sandığı');btn.onclick=()=>{if($('overlay').hidden){items.splice(items.indexOf(a),1);btn.remove();question()}};$('marks').append(btn);place(a);fx(750);toast('Soru sandığı! Güç kazanmak için dokun.')
}
$('send').onclick=async()=>{
 if(busy||mode==='over')return
 if(mode==='run')return toast('Düşmanları kaleye ulaşmadan durdur!')
 if(!pads.some(a=>a.kind!=null))return toast('Önce bir kule kur.')
 if(!attempt&&bridge){
  busy=true;$('app').inert=true;$('send').textContent='Bağlanıyor…'
  try{
   pending??={op:'start',stage,run:crypto.randomUUID()}
   const x=await bridge.call(pending)
   if(x.code==='limit'){pending=null;remaining=0;day=x.day;return limit()}
   if(x.code==='early')return bridge.plans()
   sync(x);attempt=x;pending=null
  }catch(e){toast(e.message);return}
  finally{busy=false;$('app').inert=false;update()}
 }
 record('wave');clearPick();wave++;waiting=formation(stage,wave).length;spawn=0;chestGiven=false;mode='run';ui();fx(320,.4,640)
}
$('speed').onclick=()=>{rate=3-rate;$('speed').textContent=rate+'×'}
$('ult').onclick=()=>{
 if(charge<100)return toast('İki doğru cevapla yıldırımı doldur.')
 if(!units.length)return toast('Düşmanların gelmesini bekle.')
 record("bolt");charge=0;storm=2;fx(1000,.8,40);for(let u of units){zap({x:u.x-1,z:u.z,y:12},u,0xfff499);hit(u,155+stage*4)}update()
}
function tick(dt){
 if(mode!=='run')return
 ticks++;time+=dt;spawn-=dt;boost-=dt;freeze-=dt;storm-=dt;heroTime-=dt
 if(waiting&&spawn<=0){const pack=formation(stage,wave),index=pack.length-waiting,kind=Number(pack[index])
 enemy(kind,kind===5?0:(index+stage+wave)%paths.length);waiting--;spawn=interval(stage,wave)
 if(!chestGiven&&index===2){chestGiven=true;chest()}}
 for(let u of units){
 if(u.hp<=0)continue
 u.s+=dt*u.speed*(freeze>0?0:u.slow>0?(u.kind===5?.78:.39):1);u.slow-=dt
 if(u.s>=u.len){life=Math.max(0,life-(u.kind===5?10:u.kind===2?2:1));u.hp=0;retire(u.g);fx(155,.34,45);update();if(!life)return result(false);continue}
 let p=u.path.getPointAt(u.s/u.len),dir=u.path.getTangentAt(u.s/u.len)
 u.x=p.x;u.z=p.z;u.g.position.copy(p);u.m.rotation.y=Math.atan2(dir.x,dir.z);u.m.rotation.x*=.85
 u.m.position.y=.13+(u.fly?.57:.03)+.12*Math.abs(sin(time*7+u.id));u.m.rotation.z=.1*sin(time*9+u.id)
 u.wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*sin(time*13)*.7)
 if(u.kind===4&&freeze<=0&&(u.heal-=dt)<=0){u.heal=2.5;for(let v of units)if(v.hp>0&&dist(v,u)<2.7){v.hp=Math.min(v.max,v.hp+v.max*.1);v.hpbar.scale.x=v.hp/v.max;burst(v,0x66ffad,2)}}
 }
 units=units.filter(v=>v.hp>0).sort((a,b)=>(a.len-a.s)-(b.len-b.s))
 for(let a of pads){
 let i=a.kind;if(i==null)continue
 a.cd-=dt*(boost>0?2:1);if(a.cd>0)continue
 let u=units.find(v=>v.hp>0&&(!v.fly||i!==4)&&dist(a,v)<range[i]+.33*(a.lv-1))
 if(u){fire(a,u,i,a.lv);a.cd=delay[i];a.mesh.rotation.y=Math.atan2(u.x-a.x,u.z-a.z)}
 }
 let victim=units.find(u=>u.hp>0),dest=victim?{x:clamp(victim.x+1.42,-5.5,5.5),z:victim.z+1.13}:{x:3,z:5}
 let h=hero.position;h.x+=(dest.x-h.x)*Math.min(1,dt*1.55);h.z+=(dest.z-h.z)*Math.min(1,dt*1.55)
 if(victim&&heroTime<=0&&dist(h,victim)<4){fire({...pos(h.x,h.z)},victim,6,1);heroTime=.85}
 for(let j=shots.length-1;j>=0;j--){
 let s=shots[j],{a,o,u,i,power}=s;s.t+=dt/Math.max(.08,s.duration);let t=Math.min(1,s.t)
 o.position.set(a.x+(u.x-a.x)*t,2.24-t+sin(pi*t)*(i===4?2:.31),a.z+(u.z-a.z)*t)
 if(t===1){o.removeFromParent();shots.splice(j,1);if(u.hp>0||i===1||i===4)battleSound.play(2*i+1);if(i===2)u.slow=1.75;if(i===5)u.s=Math.max(0,u.s-(u.kind===5?.22:1.12))
 if(i===1||i===4){for(let v of units)if((i!==4||!v.fly)&&dist(u,v)<(i===4?2.35:1.65))hit(v,power);burst(u,s.c,5)}else hit(u,u.kind===2&&i===0?power*.3:i===5&&(u.kind===2||u.kind===5)?power*2.1:power)}
 }
 if(!waiting&&!units.length&&!shots.length){
 if(wave===waves)return result(true)
 mode='prep';cash+=35;toast('Dalga tamam! +35 savaş altını');fx(480,.26,870);ui()
 }
}
const words='castle:kale,shield:kalkan,fire:ateş,ice:buz,forest:orman,bridge:köprü,river:nehir,arrow:ok,stone:taş,wolf:kurt,dragon:ejderha,bat:yarasa,gold:altın,sky:gökyüzü,snow:kar,tree:ağaç,light:ışık,bird:kuş,flower:çiçek,water:su,desert:çöl,forest path:orman yolu,enemy:düşman,friend:arkadaş,king:kral,queen:kraliçe,tower:kule,treasure:hazine,lightning:yıldırım,storm:fırtına,danger:tehlike,protect:korumak,attack:saldırmak,freeze:dondurmak,choose:seçmek,escape:kaçmak,climb:tırmanmak,fly:uçmak,win:kazanmak,build:inşa etmek,hidden:gizli,powerful:güçlü,heavy:ağır,quick:hızlı,weak:zayıf,brave:cesur,ancient:antik,bright:parlak,magical:büyülü,deep:derin'.split(',').map(s=>s.split(':'))
function panel(tag,title,body=''){
 $('panel').classList.remove('paused');$('panel').dataset.quiz='no';$('overlay').hidden=false;$('panel').innerHTML='<small>'+tag+'</small><h2>'+title+'</h2>'+body;$('panel').scrollTop=0
}
function btn(title,fn,style=''){let b=document.createElement('button');b.textContent=title;b.className=style;b.onclick=fn;$('panel').append(b);return b}
function close(){$('overlay').hidden=true}
function question(){
 let i=(stage*3+quizN++*7)%Math.min(50,20+world*8),q=words[i],reverse=quizN%2===0
 panel('SORU SANDIĞI',q[+reverse],'<p id="feedback">'+(reverse?'İngilizce karşılığını seç.':'Türkçe karşılığını seç.')+'</p>')
 $('panel').dataset.quiz='yes'
 let options=[q,words[(i+3)%50],words[(i+11)%50]];for(let j=2;j>=1;j--){let k=Math.floor(rand()*(j+1));[options[k],options[j]]=[options[j],options[k]]}
 for(let w of options){let b=btn(w[+!reverse],()=>{
 let ok=w===q;for(let x of $('panel').querySelectorAll('button')){x.onclick=null;if(x.textContent===q[+!reverse])x.className='good'}
 if(ok){charge=Math.min(100,charge+50);update();fx(620);powers(w[+!reverse])}
 else{record('quiz',w[+!reverse],-1);b.className='bad';$('feedback').textContent=q.join(' = ');fx(200,.18,90);btn('Savaşa dön',close,'big')}
 })}
 btn('Sandığı geç',()=>{record('quiz','',-1);close()},'quiet')
}
function powers(answer){
 panel('DOĞRU CEVAP • YILDIRIM %'+charge,'Gücünü seç')
 $('panel').dataset.quiz='yes';let choices=[['Meteor yağmuru',()=>{for(let u of units){zap({x:u.x-3,z:u.z,y:10},u,0xff7111);hit(u,45+stage*2);burst(u,0xff8811)}}],['6 saniye dondur',()=>freeze=6],['12 saniye çift atış hızı',()=>boost=12]]
 if(life<10)choices[wave%3]=['Kaleyi onar • +3 can',()=>life=Math.min(10,life+3)]
 for(let [index,[name,fn]] of choices.entries())btn(name,()=>{record('quiz',answer,name.startsWith('Kaleyi')?3:index);fn();fx(500);close();toast(name);update()})
}
function result(win){
 mode='over';fx(win?475:230,.6,win?1150:60)
 const payload={op:'finish',stage,run:attempt?.run,seed:attempt?.seed,controls}
 async function collect(){
  if(busy)return
  busy=true;panel('BÖLÜM '+stage,'Sonuç kaydediliyor…')
  try{
   const x=await bridge.call(payload),r=x.receipt
   if(!r)throw Error('Tur doğrulanamadı.')
   sync(x)
   panel('BÖLÜM '+stage+' • '+worlds[world],r.won?'Kale kurtuldu!':'Kale düştü!', '<div class="stars">'+('★'.repeat(r.stars)+'☆'.repeat(3-r.stars))+'</div><p>+'+r.xp+' lig XP • +'+r.gold+' altın<br>Kalan can '+life+' / 10 • Hak '+(remaining??'∞')+'</p><small>BÖLÜMDE İLK 5</small>')
   const list=document.createElement('p')
   list.style.whiteSpace='pre-line';list.textContent=x.leaders.map((o,i)=>(i+1)+'. '+(o.me?'Sen':o.name)+'  •  '+o.stars+' ★  '+o.seconds+' sn').join('\n')||'Henüz tamamlayan yok.'
   $('panel').append(list)
   if(remaining===0)btn('Oyun hakları',limit,'big')
   else{if(r.won&&stage<50)btn('Sonraki bölüm',()=>setup(stage+1),'big');btn('Tekrar oyna',()=>setup(stage))}
   btn('Bölümler',()=>levels(world),'quiet')
  }catch(e){panel('BAĞLANTI','Sonuç kaydedilemedi');$('panel').append(document.createTextNode(e.message));btn('Kaydı tekrar dene',collect,'big')}
  finally{busy=false;btn('Çıkış',leave,'quiet')}
 }
 collect()
}
function levels(w){
 panel('KRİSTAL KALESİ • '+(w+1)+' / 5','Bölümler','<div class="bar"><button id="prev">‹</button>'+worlds[w]+'<button id="next">›</button></div><div class="levels" id="list"></div>')
 $('prev').disabled=w===0;$('next').disabled=w===4;$('prev').onclick=()=>levels(w-1);$('next').onclick=()=>levels(w+1)
 for(let i=1;i<=10;i++){let n=w*10+i,b=document.createElement('button');b.disabled=n>save.stage;b.innerHTML=n+'<small>'+(b.disabled?'🔒':'★'.repeat(save.bests[n]||0)+'☆'.repeat(3-(save.bests[n]||0)))+'</small>';if(n===stage)b.className='good';b.onclick=()=>{if(n===stage&&mode!=='over')close();else confirmStage(n)};$('list').append(b)}
 let p=document.createElement('p');p.textContent='Kale ödüllerin • '+save.xp+' XP • '+save.gold+' altın';$('panel').append(p)
 btn('Geri',()=>mode==='over'?setup(save.stage):close(),'quiet')
}
function confirmStage(n){if(remaining===0&&Date.now()<Date.parse(day+'T00:00:00+03:00')+86400000&&!attempt)return limit();if(!wave||mode==='over')return setup(n);panel('BÖLÜM '+n,'Baştan başlansın mı?','<p>Devam eden savaş sona erecek. Hakkın geri verilmez.</p>');btn('Başla',()=>setup(n),'big');btn('Vazgeç',close)}
function pause(){
 if(!$('overlay').hidden)return
 const target=mode==='run'?wave:wave+1
 panel('BÖLÜM '+stage+'  •  '+worlds[world],'Savaş duraklatıldı',`
  <div class="battleStats">
   <span>Dalga<b>${wave} / ${waves}</b></span>
   <span>Kale canı<b>${life} / 10</b></span>
   <span>Altın<b>${cash}</b></span>
  </div>
  <div class="battleTip"><small>${target}. DALGA  •  ${formation(stage,target).length} DÜŞMAN</small>
   <strong>${tips[target-1]}</strong>
   <div>${target===10?'Büyücü ejderhaya güçlü vurur. Mancınık uçanları vuramaz.':'Sandıkları aç. İki doğru cevapla yıldırımı doldur.'}</div>
  </div>
  <div class="attempts">★ ★ ★ için 10 can &nbsp; · &nbsp; Kalan hak ${remaining??'∞'}</div>`)
 $('panel').classList.add('paused')
 btn('▶  Devam et',close,'big')
 btn('↻  Yeniden başlat',()=>confirmStage(stage))
 btn('Bölümler',()=>levels(world))
 btn('Çıkış',leave,'exit')
}
$('pause').onclick=pause;$('map').onclick=()=>levels(world);$('sound').onclick=()=>{save.sound=!save.sound;$('sound').textContent=save.sound?'♫':'×';battleSound.syncAudio();fx(700)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()})
window.addEventListener('resize',size)
let last=0,lastHUD=0
function frame(ms){
 requestAnimationFrame(frame)
 let dt=Math.min(.18,(ms-last)/1000);last=ms
 if(!$('overlay').hidden)return
 anim+=dt
 acc+=dt*rate;while(acc>=1/30){tick(1/30);acc-=1/30}
 hero.position.y=.18+.12*sin(anim*4)+(storm>0?1.6:0);shield.visible=storm>0;bird.body.getObjectByName("armor").visible=storm>0
 bird.animate(anim,{emotion:mode==='prep'?'wave':'ski',glide:mode==='run'?.77:0})
 castleGem.rotation.y=anim*1.6;castleGem.position.y=2.7+.14*sin(anim*3);river.position.z=.19*sin(anim*2)
 for(let j=particles.length-1;j>=0;j--){let a=particles[j];a.life-=dt;if(a.life<0){a.o.removeFromParent();particles.splice(j,1);continue}if(a.vx!=null){a.vy-=dt*18;a.o.position.addScaledVector(V(a.vx,a.vy,a.vz),dt);a.o.rotation.z+=dt*7}}
 if(ms-lastHUD>250){lastHUD=ms;update()}
 renderer.render(scene,cam)
}
if(bridge||__TEST__){
 setup(Math.min(save.stage,bridge?.initial.selected||save.stage));requestAnimationFrame(frame)
 if(bridge){window.frameElement.dataset.ready='1';if(remaining===0)limit();else if(remaining!=null)toast('İlk dalgada 1 hak kullanılır. Kalan hak '+remaining)}
}else{panel('DİJİ-MEDU','Öğrenci hesabınla oyna');btn('Uygulamaya dön',()=>location.replace('../'),'big')}
if(__TEST__)window.qa={setup,tick,question,get:()=>({ticks,controls,cash,units,life,wave,waves,mode,pads,items,charge,paths,renderer}),build,choose,result,close}

