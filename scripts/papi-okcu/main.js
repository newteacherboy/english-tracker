import {places} from './places'
import {course,position,BULL,vocab} from './logic'
import {fallback} from './fallback'
import * as T from 'three'
import {V,mat,group,add,obj,rod,ring,line,ball,box,pi,clamp,mix,shade,papi,surface} from './art'
const $=s=>document.getElementById(s),cv=$('view'),sin=Math.sin,cos=Math.cos,R=Math.random,pick=a=>a[Math.floor(R()*a.length)]
const names=['Zümrüt Ormanı','Kayıp Tapınak','Buz Krallığı','Korsan Adası','Gökyüzü Krallığı'],bows=['Orman Yayı','Güneş Yayı','Buz Yayı','Mercan Yayı','Yıldırım Yayı'],gems=[0x11d69a,0xffb323,0x74f5ff,0xff5d43,0xc080ff],wood=0x864228,bark=0x592847,gold=0xffb22d,cream=0xffebb7,deep=0x173649
const renderer=fallback(cv)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.08,165),ambient=new T.HemisphereLight(0xfffceb,0xa2b8fd,1.8)
scene.add(ambient)
for(let [x,y,z,i] of [[-7,10,5,2.3],[4,6,-5,1.7]])add(new T.DirectionalLight(i>2?0xffedc7:0xfff9f4,i),scene,x,y,z)
const rock=new T.DodecahedronGeometry(1),gem=new T.OctahedronGeometry(),unit=V(0,1,0),light=c=>mat(c,-1)
const stone=(p,c,x,y,z,a,b=a,d=a)=>obj(p,rock,c,x,y,z,a,b,d)
function stick(p,c,a,b,r){let m=rod(p,c,0,0,0,r,r,1,8);return link(m,a,b)}
function link(m,a,b){m.position.copy(a).lerp(b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(unit,b.clone().sub(a).normalize());return m}
function batch(g){
 let map=new Map();g.updateMatrixWorld(true)
 g.traverse(o=>{if(!o.isMesh)return;let k=o.geometry.uuid+o.material.uuid;if(!map.has(k))map.set(k,[]);map.get(k).push(o)})
 g.clear()
 for(let arr of map.values()){let o=arr[0],m=new T.InstancedMesh(o.geometry,o.material,arr.length);arr.forEach((a,i)=>m.setMatrixAt(i,a.matrixWorld));g.add(m)}
}
function remove(g){if(!g)return;g.traverse(o=>{if(o.isInstancedMesh)o.dispose()});g.removeFromParent()}
let save={best:{},unlock:1,last:1,sound:true},audio
try{Object.assign(save,JSON.parse(localStorage.archerV1||'{}'))}catch{}
function persist(){if(bridge)return;try{localStorage.archerV1=JSON.stringify(save)}catch{}}
function fx(hz,end,d=.18,vol=.055,kind='triangle'){
 if(!audio||!save.sound)return
 let a=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;a.type=kind;a.connect(g);g.connect(audio.destination);a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);a.start();a.stop(t+d)
}
document.addEventListener('pointerdown',()=>{try{if(!audio)audio=new AudioContext();audio.resume()}catch{}},{capture:true})
let stage,world,env,water,clouds,falls,field,scroll,targets=[],spark=[],total,ammo,points,combo,remaining,flight,held=null,clock=0,previous=0,draw=0,drag,aim={x:0,y:0},mode='ready',power='',powerLeft=0,perfect=0,qIndex=Math.floor(Math.random()*50),bonus=false,ride=false,boss=false,wait=0,sky,heroX,basecam=V(0,3.15,6.4),wind,shake=0,pole,over=false
const actor=group(scene),bird=papi(actor);bird.helmet.visible=false;bird.outfit([gold,0xb72745])
const green=0x17604c,hat=group(bird.head,0,.32,0)
let brim=rod(hat,green,0,.04,0,.77,.73,.12,25);brim.scale.z=1.06
ball(hat,green,0,.23,0,.657,.428,.652)
rod(hat,wood,0,.145,0,.67,.7,.114,24)
let feather=group(hat,.43,.26,-.33);feather.rotation.z=-.49
for(let i=0;i<8;i++)ball(feather,i%2?0xff3451:0xde1a41,sin(i*.41)*.08,i*.104,0,.122*(1-i*.077),.156,.062,9).rotation.z=-.33
stick(feather,cream,V(0,0,-.062),V(.05,.64,-.062),.018)
obj(hat,gem,gold,.43,.2,-.5,.15,.17,.11)
let quiver=group(bird.body,.32,.43,-.45);quiver.rotation.z=-.48
rod(quiver,wood,0,.01,0,.22,.18,.95,10);for(let y of [-.4,.44])rod(quiver,gold,0,y,0,.225,.22,.09,10)
for(let i=-1;i<=1;i++){let x=i*.116,y=.69+.09*i;rod(quiver,cream,x,y,0,.024,.024,.71,8);obj(quiver,gem,0xff4959,x,y+.23,0,.08,.2,.076)}
for(let j of [-1,1])ball(bird.body,0xff9e22,j*.242,.095,.16,.155,.12,.29,14)
let cape=group(bird.body,0,.72,-.34)
for(let i=-2;i<=2;i++)ball(cape,i%2?0xbd173f:0xe6243d,i*.17,-.4,0,.162,.66-.06*Math.abs(i),.093,10)
const bow=group(scene),limbs=[],cords=[]
for(let a of [-1,1]){
 let limb=group(bow);limbs.push(limb)
 line(limb,wood,[[0,0,0],[.055,.35*a,-.12],[.04,.84*a,.04],[0,1.09*a,.23],[0,1.22*a,.16]],.055)
 line(limb,gold,[[0,.22*a,0],[.057,.41*a,-.072],[.043,.77*a,.05],[.02,.89*a,.12]],.031)
 obj(limb,gem,gold,.026,.88*a,.074,.088,.233,.078);obj(limb,gem,gold,0,1.2*a,.17,.08,.132,.07)
 cords.push(rod(bow,light(0xfff7d2),0,0,0,.007,.007,1,6))
}
rod(bow,deep,0,0,0,.064,.064,.48);for(let j=-2;j<=2;j++)rod(bow,gold,0,j*.082,0,.066,.066,.023)
let jewel=obj(bow,gem,0x22f3ca,.045,.26,-.015,.106,.155,.132)
function arrow(p){
 let a=group(p);rod(a,0xfcbb56,0,0,0,.018,.018,1.28,8).rotation.x=pi/2
 rod(a,0xcbf9ff,0,0,-.7,.005,.075,.22,6).rotation.x=-pi/2
 for(let i=0;i<3;i++)obj(a,gem,0xee2847,0,0,.51,.014,.092,.183).rotation.z=i*pi/3
 return a
}
const nock=arrow(scene),missile=arrow(scene);missile.visible=false
const dragon=group(scene),wings=[]
const neck=group(dragon,.26,.14,-1.43)
ball(neck,0x7648ad,0,.06,0,.54,.76,.6)
ball(neck,0x9454c8,0,.51,-.32,.68,.55,.85)
for(let a of [-1,1]){
 rod(neck,gold,a*.39,1,-.085,.023,.156,.74,8).rotation.z=-a*.42
 ball(neck,0xffd956,a*.61,.55,-.42,.088,.147,.154)
 obj(neck,gem,0x432065,a*.39,.66,.14,.21,.31,.17)
}
const streaks=Array.from({length:34},(_,i)=>{let m=box(scene,light(0xffffff),0,0,0,.012,.016,.88);return m})

ball(dragon,0x7141ae,0,-.27,.22,1.19,.62,2.24)
for(let a of [-1,1]){
 let w=group(dragon,a*.76,-.1,.3);wings.push(w)
 for(let j=0;j<5;j++){let k=group(w);k.rotation.y=a*(.8-j*.35);stone(k,j%2?0x992f98:0xb547a9,a*1.8,0,0,2.41,.107,.75)
 stick(k,0x482b81,V(0,0,0),V(a*3.86,.17,0),.079)}
}
for(let j=0;j<5;j++)obj(dragon,gem,gold,0,.27,-1.18+j*.43,.21,.54,.3)
const bullGeo=new T.CircleGeometry(BULL,48),bullMat=new T.MeshBasicMaterial({color:0xffda19,depthTest:false,depthWrite:false,transparent:true,fog:false})
let quizAt,eliminated,passed
const skyMotes=Array.from({length:48},()=>{let m=obj(scene,gem,light(0xffeb84),R()*21-10,.7+R()*9,-R()*19,.034,.034,.034);return m})
const rings=[0xf8e6a2,0xdf273b,0xfff8d8,0xe72c39,0xfffcde,0xe01f37]
function target(x,y,d,r,kind,axis=0){
 let g=group(field),face=group(g),post=group(field),rotor
 let t={g,face,post,x,y,d,r,kind,axis,phase:R()*6.28,hit:false,at:0}
 if(kind==='balloon'){
 let c=[0xfe4761,0xff911b,0xb344fb,0x13cbb4][targets.length%4];ball(face,c,0,0,0,.92,1,.83);rod(face,c,0,-1,0,.06,.18,.23);ball(face,light(0xfff1d5),-.29,.39,.68,.138,.223,.035)
 line(face,cream,[[0,-1,0],[.15,-1.45,0],[-.1,-2,0]],.021)
 }else if(kind==='crystal'){
 obj(face,gem,gems[world],0,0,0,.81,1.24,.63);obj(face,gem,light(0xfff8bd),0,0,.53,.33,.59,.19);rotor=ring(face,gold,0,0,0,1.09,.058)
 }else{
 let disk=rod(face,wood,0,0,-.16,1.055,1.055,.29,36);disk.rotation.x=pi/2
 rings.forEach((c,j)=>{let r=[1,.94,.766,.585,.42,.275][j];rod(face,c,0,0,.01+j*.017,r,r,.037,48).rotation.x=pi/2})
 for(let i=0;i<10;i++)ball(face,gold,1.005*sin(i*.6283),1.005*cos(i*.6283),.012,.039,.039,.04,6)
 if(kind==='shield'){
 rotor=group(face,0,0,.14);for(let j of [-1,1]){box(rotor,deep,.61*j,0,0,.51,1.36,.17,.079);obj(rotor,gem,gold,.61*j,0,.11,.183,.34,.1)}}
 }
 t.bull=BULL;obj(g,bullGeo,bullMat,0,0,0).renderOrder=99
 t.rotor=rotor;targets.push(t)
 if(!ride&&['shield','disc'].includes(kind)){
 rod(post,wood,0,.51,0,.097,.153,1,8)
 rod(post,wood,0,.099,0,1.05,.86,.16,9)
 rod(post,0x39a34d,0,.193,0,.97,1.05,.07,9)
 for(let j of [-1,1])stone(post,0x9fc53b,j*.62,.25,0,.29,.1,.32)
 }else post.visible=false
}
function setTargets(){
 remove(field);field=group(scene);targets=[]
 let n=(stage-1)%10,kind=n===9?'crystal':n===2||n===6?'balloon':n===4||n===8?'shield':n===7?'crystal':'disc'
 let slots=course(stage,seed)
 for(let slot of slots){target(slot.x,slot.y,slot.d,slot.r,kind,slot.axis);Object.assign(targets.at(-1),slot)}
 total=remaining=slots.length;quizAt=1+seed%total;eliminated='';passed=false;ammo=total+(world<3?4:3)
 aim={x:0,y:n===0?.14:.03}
}
function moveTargets(){
 for(let t of targets){
 const {x,y,scale}=position(t,stage,clock,Math.min(1.26,cam.aspect)),z=6.4-t.d
 t.center=V(x,y,z);t.radius=scale
 t.g.position.copy(t.center);t.g.scale.setScalar(scale);t.post.position.set(x,0,z-.22);t.post.scale.y=y*.94
 t.face.rotation.y=-x/t.d*.44
 if(t.rotor)t.rotor.rotation.z=clock*.84
 if(t.hit){let k=clamp((performance.now()-t.at)*.0032,0,1);t.g.rotation.x=-k*1.57;t.g.scale.multiplyScalar(1-k);t.post.scale.y*=1-k;t.g.visible=t.post.visible=k<1&&t.kind==='disc'}
 }}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
function rayPoint(x,y,d){let f=d*Math.tan(cam.fov*pi/360);return V(x*f*cam.aspect,y*f,-d).applyQuaternion(cam.quaternion).add(cam.position)}
function camera(){
 cam.position.copy(basecam);cam.rotation.set(0,0,0);cam.fov=53-1.48*draw
 if(ride){cam.position.y+=.16*sin(clock*1.09);cam.rotation.z=.017*sin(clock*.95)}
 cam.position.x+=shake*(R()-.5);cam.position.y+=shake*(R()-.5);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function lineUp(){
 const px=-.56*Math.min(1,1.32/cam.aspect),mobile=cam.aspect<.8
 const mag=clamp(cam.aspect*1.27,.56,1),sc=(.62-.035*draw)*mag
 let g=rayPoint(px,ride?-.89:-1.03,3.18)
 actor.position.copy(g);actor.position.y-=.21*sc;actor.rotation.y=pi-.39-aim.x*.27;actor.scale.setScalar(sc)
 bird.animate(clock,{lean:-aim.x*.36,glide:.15})
 bird.head.rotation.x=.085+aim.y*.34;bird.head.rotation.y=-.06-aim.x*.27
 bird.wings[0].rotation.z=.64+.43*draw;bird.wings[1].rotation.x=-1.22
 cape.rotation.x=.19+.095*sin(clock*4)
 let p=rayPoint(px+(mobile?.358:.237*1.43/cam.aspect),(ride?-.53:-.64)+aim.y*.17,3.85)
 bow.position.copy(p);bow.rotation.set(.08+aim.y*.28,-aim.x*.36,-.16-.07*draw);bow.scale.setScalar(.63*mag+.11)
 let back=V(0,.045,.35+draw*.68)
 for(let [i,s] of [-1,1].entries()){limbs[i].rotation.x=s*.18*draw;link(cords[i],V(0,1.21*s,.17+.215*draw),back)}
 bow.updateMatrixWorld();let start=bow.localToWorld(back.clone()),forward=rayPoint(aim.x,aim.y,17).sub(start).normalize()
 nock.position.copy(start).addScaledVector(forward,.61);nock.lookAt(nock.position.clone().sub(forward));nock.visible=!flight
 actor.visible=bow.visible=true;dragon.visible=ride;dragon.position.copy(actor.position);dragon.position.y-=.34;dragon.scale.setScalar(.73*mag+.18);neck.rotation.x=.1*sin(clock*3);dragon.rotation.z=.068*sin(clock*1.7);wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*.39*sin(clock*3.7))
 jewel.material=mat(power?0xff6efc:gems[world])
}
let slow=0,ice=0,extra=[],told=0
function hint(t){$('hint').textContent=t}
function notify(t,sec=1.45){$('notice').textContent=t;$('notice').style.opacity=1;told=performance.now()+sec*1000}
function hud(){
 $('step').textContent='BÖLÜM '+String(stage).padStart(2,'0')+' / 50';$('land').textContent=places[stage-1]
 $('arrows').textContent=ammo;$('targets').innerHTML=Array.from({length:total},(_,j)=>'<i class="'+(j<total-remaining?'hit':'')+'"></i>').join('')
 $('goal').textContent=(total-remaining)+' / '+total+' hedef'
 $('score').textContent=(points?points+' puan':'')+(combo>=2?'  ·  '+combo+'× seri':'')
 $('symbol').textContent='◎';$('spell').textContent='KURAL'
 $('sound').classList.toggle('off',!save.sound);$('sound').setAttribute('aria-label',save.sound?'Sesi kapat':'Sesi aç')
}
function reset(n){
 stage=n;save.last=n;persist();world=Math.floor((n-1)/10);ride=[5,9].includes((n-1)%10);boss=n%10===0
 mode='ready';bonus=false;over=false;wait=points=perfect=combo=slow=ice=shake=draw=0;clock=0;power='';held=flight=null
 for(let x of [...extra,...spark])x.m.removeFromParent();extra=[];spark=[];missile.visible=false
 $('modal').hidden=true;$('notice').style.opacity=0
 setTargets();moveTargets();camera();lineUp();hud();hint('Sarıya basılı tut · Bırak')
 if(stage>1)notify(ride?(boss?'Ejderha uçuşu • Kristalleri kır!':'Ejderha sırtında!'):['Hedefleri vur!','Hareketli hedefler','Balonları patlat!','Seriyi koru!','Kalkanın boşluğunu bul!','','Balon geçidi','Kristalleri kır!','Dönen kalkanlar'][((stage-1)%10)])
}
function bits(at,c,n){
 for(let j=0;j<n;j++){let m=obj(scene,gem,light(j%3?c:0xffec93),at.x,at.y,at.z,.084,.167,.092);spark.push({m,v:V(R()*9-4.5,R()*8-1,R()*8-4),age:.55+R()*.4})}
}
function fire(){
 held=null;ammo--;let a=nock.position.clone(),strength=draw
 let focus=rayPoint(aim.x,aim.y,17),best=Infinity,near
 for(let t of targets){if(t.hit)continue;let p=t.center.clone().project(cam),score=Math.hypot((p.x-aim.x)*cam.aspect,p.y-aim.y);if(score<best){near=t;best=score}}
 let z=near?near.center.z:focus.z,way=focus.clone().sub(cam.position);let end=cam.position.clone().addScaledVector(way,(z-cam.position.z)/way.z)
 let duration=clamp(a.distanceTo(end)/(19+strength*31),.25,1.3)
 end.y-=Math.max(0,.66-strength)*2.4
 let arrows=[{m:missile,x:0}]
 for(let o of arrows){o.m.visible=true;o.m.position.copy(a);o.old=a.clone()}
 let cinema=!!near&&best<.048&&strength>.77
 flight={a,end,arrows,duration,t:0,cinema,any:false,near}
 draw=0;mode='flight';hud();hint(cinema?'Ok kamerası':'Ok uçuyor…');fx(590,64,.29,.085)
}
function hit(t,k){
 if(t.hit)return
 if(k>t.bull){flight.blocked=true;bits(t.center,cream,5);notify('Sarı merkezi kaçırdın!');fx(230,90);return}
 t.hit=true;t.at=performance.now();bits(t.center,gold,29)
 remaining--;combo++;flight.any=true;perfect++
 let pts=150+Math.min(5,combo-1)*20;points+=pts
 notify('Tam isabet!  +'+pts,1.15);shake=.065
 fx(190,55,.16,.13);fx(1000,1620,.29,.05)
}
function fly(dt){
 let f=flight;f.t+=dt/f.duration*(f.cinema?.49:1)
 for(let o of f.arrows){
 if(o.done)continue
 let t=f.t,p=f.a.clone().lerp(f.end,t);p.x+=o.x*t;p.y+=1.8*t*(1-t)
 let dir=p.clone().sub(o.old);o.m.position.copy(p);o.m.lookAt(p.clone().sub(dir))
 if(t<1.7)bits(p,power?0x38eeff:0xffbd3a,1)
 for(let u of targets){
 if(u.hit||o.old.z<u.center.z||p.z>u.center.z)continue
 let v=o.old.clone().lerp(p,(o.old.z-u.center.z)/(o.old.z-p.z||1)).sub(u.center),r=v.length()/u.radius
 if(r>1.05)continue
 if(u.kind==='shield'&&Math.abs(v.x*cos(u.rotor.rotation.z)+v.y*sin(u.rotor.rotation.z))>.35*u.radius){
 bits(p,cream,11);fx(230,90);notify('Kalkan! Ortayı hedefle.');f.blocked=true
  }else {if(r<=BULL)f.proof=[targets.indexOf(u),v.x+u.center.x,v.y+u.center.y,clock,Math.min(cam.aspect,1.26)];hit(u,r)}
 o.done=true;o.m.visible=false;break
 }
 o.old.copy(p);if(p.z<-22||p.y<-.6)o.done=true
 }
 if(f.cinema&&f.t<1.04){
 let k=clamp(f.t*3,0,1);k=k*k*(3-2*k)
 actor.visible=bow.visible=dragon.visible=false;cam.position.lerp(f.arrows[0].old.clone().add(V(1.35,.84,3.35)),k)
 cam.lookAt(f.end);cam.updateMatrixWorld()
 }
 if(f.arrows.every(a=>a.done)||f.t>=2.05){
 missile.visible=false;for(let o of extra)o.m.removeFromParent();extra=[]
 if(!f.any){combo=0;if(!f.blocked)notify('Iskaladın',.74)}
 controls.push([...(f.proof||[-1,0,0,clock,Math.min(cam.aspect,1.26)]),performance.now()-started]);flight=null;camera();hud();hint('Sarıya basılı tut · Bırak')
 if(f.any&&perfect===quizAt&&!passed)quiz()
 else if(!remaining||!ammo){mode='ending';wait=.76}
 else mode='ready'
 }
}
function panel(k,title,body=''){$('modal').hidden=false;$('box').innerHTML='<small>'+k+'</small><h2>'+title+'</h2>'+body;$('box').scrollTop=0}
function btn(t,fn,cl='',el=$('box')){let b=document.createElement('button');b.className=cl;b.textContent=t;b.onclick=fn;el.append(b);return b}
function resume(){$('modal').hidden=true;mode='ready';previous=performance.now();hud()}
function quiz(){
 mode='quiz';let idx=(stage*7+qIndex++)%vocab.length,q=vocab[idx],flip=stage%2
 panel('TAM İSABET • ELEME SORUSU',q[1-flip],'<p>'+(flip?'Türkçe':'İngilizce')+' karşılığını seç. Yanlış cevap verirsen elenirsin.</p>')
 let choices=[q,vocab[(idx+4)%vocab.length],vocab[(idx+12)%vocab.length]];for(let i=2;i>0;i--){let j=Math.floor(R()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
 for(let v of choices)btn(v[flip],()=>{
 if(mode!=='quiz')return
 controls.push(['answer',v[flip]])
 if(v!==q){eliminated=q.join(' = ');over=true;result();return}
 passed=true;fx(645,1350,.4)
 if(!remaining){over=true;result();return}
 if(!ammo){controls.push(['bonus',0]);ammo++;resume();notify('Doğru! +1 ok');return}
 mode='reward';panel('DOĞRU CEVAP','Bonusunu seç')
 for(let [label,apply] of [['+1 ok',()=>ammo++],['7 saniye dondur',()=>ice=7],['10 saniye yavaşlat',()=>slow=10]])btn(label,()=>{controls.push(['bonus',label.startsWith('+')?0:label[0]==='7'?1:2]);apply();resume();notify(label)})
 })
}
const bridge=window.frameElement?.okcu
let profile=bridge?.initial,seed=1,controls=[],run,started=0,busy=false,paid=null
const launch=Date.parse('2027-01-14T11:15:00+03:00')
function full(){
 try{let el=bridge?window.frameElement.closest('dialog'):document.documentElement
 if(bridge){bridge.full?.();return}
 const fs=el.requestFullscreen||el.webkitRequestFullscreen
 Promise.resolve(fs?.call(el)).catch(()=>{}).finally(()=>screen.orientation?.lock?.('landscape')?.catch(()=>{}))
 }catch{}
}
function leave(){if(bridge)bridge.close();else {document.exitFullscreen?.().catch(()=>{});location.reload()}}
function refresh(r){
 profile=r;save.best={};save.unlock=1
 for(let [key,b] of Object.entries(r.bests||{})){save.best[key]=b.score;save.unlock=Math.max(save.unlock,Math.min(+key+1,50))}
}
function lobby(){
 mode='lobby'
 if(profile?.remaining===0){panel('BUGÜNLÜK BU KADAR','Yayını dinlendir!','<p>Yarın yeniden oynayabilirsin.</p>');btn('Sınırsız oynamak için Premium Pro ol',bridge.plans,'primary');btn('Oyunlara dön',leave);return}
 const n=bridge?profile.selected:Math.min(save.last,save.unlock)
 panel('PAPİ • EFSANE OKÇU','Yayını hazırla!','<p>Her hedefi sarı merkezinden vur. Tam isabette çıkan soruyu yanlış yanıtlarsan elenirsin.</p><small>'+(bridge?(profile.limit==null?'Sınırsız oyun':'Bugün '+profile.remaining+' hakkın var. Her bölüm 1 hak.'):'Deneme oyunu • Ödüller hesaba eklenmez')+'</small>')
 btn(n+'. '+places[n-1]+'  ▶',()=>start(n),'primary')
 btn('Bölümler',()=>map(Math.floor((n-1)/10)))
 if(bridge)btn('Oyunlara dön',leave,'flat')
}
async function start(n,id=crypto.randomUUID()){
 if(busy||innerHeight>=innerWidth||n>save.unlock)return
 full()
 if(profile?.remaining===0)return lobby()
 busy=true;mode='loading';panel('PAPİ • EFSANE OKÇU','Yay hazırlanıyor…')
 try{
 if(bridge){
 let r=await bridge.call({op:'start',stage:n,run:id})
 if(r.code==='limit'){profile.remaining=0;return lobby()}
 if(!r.ok)throw Error('Oyun henüz açılmadı.')
 refresh(r);seed=r.seed
 }else seed=1+Math.floor(Math.random()*2147483645)
 run=id;started=performance.now();controls=[];paid=null;qIndex=seed;reset(n)
 }catch(e){panel('OYUN',e.message);btn('Tekrar dene',()=>start(n,id));btn('Çık',leave)}
 finally{busy=false}
}
async function result(){
 if(busy)return
 mode='result'
 const won=remaining===0&&perfect===total&&passed&&!eliminated
 if(bridge&&!paid){
 busy=true;panel('SONUÇ','Atışlar kontrol ediliyor…')
 try{
 const r=await bridge.call({op:'finish',run,stage,seed,controls})
 if(!r.receipt||r.receipt.won!==won)throw Error('Tur doğrulanamadı.')
 refresh(r);paid=r
 }catch(e){panel('SONUÇ',e.message);btn('Tekrar dene',result);btn('Çık',leave);return}
 finally{busy=false}
 }
 const stars=paid?.receipt.stars??(won?1+Number(ammo>=1)+Number(ammo>=2):0)
 if(won&&!bridge){save.best[stage]=Math.max(save.best[stage]||0,stars);save.unlock=Math.max(save.unlock,Math.min(50,stage+1));persist()}
 panel('BÖLÜM '+stage+' • '+places[stage-1],won?stage===50?'Efsane Okçu!':'Bölüm tamamlandı!':eliminated?'Elendin!':'Okların bitti','<div class="stars">'+('★'.repeat(stars)+'☆'.repeat(3-stars))+'</div><p>'+points+' puan • '+perfect+' tam isabet<br>'+(bridge?'':'Deneme • ')+stars*100+' XP • '+[0,25,50,100][stars]+' altın</p><p>'+(eliminated?'Yanlış cevap. Doğrusu<br><b>'+eliminated+'</b>':stars===3?'Harika atışlar!':'3 yıldız için en az 2 ok artır.')+'</p>')
 if(paid){
 const list=document.createElement('div');list.className='leaders';list.textContent='Bölümün ilk 5 oyuncusu'
 for(const [i,a] of paid.leaders.entries()){
 const row=document.createElement('div');row.textContent=(i+1)+'. '+(a.me?'Sen':a.name)+' • '+a.stars+' ★ • '+a.seconds+' sn';list.append(row)}
 if(!paid.leaders.length)list.append(' • Henüz derece yok')
 $('box').append(list)
 }
 if(profile?.remaining===0)btn('Günlük hakların bitti',lobby,'primary')
 else{
 if(won&&stage<50)btn('Sonraki bölüm',()=>start(stage+1),'primary')
 btn('Tekrar oyna',()=>start(stage),won?'':'primary')
 }
 btn('Bölümler',()=>map(world),'flat');btn('Çık',leave,'flat')
 fx(won?490:310,won?1350:105,.63)
}
function quit(){
 if(mode==='confirm')return leave()
 if(mode==='loading'||busy)return
 if(over||mode==='lobby'||!run)return leave()
 let old=mode,children=[...$('box').childNodes],wasHidden=$('modal').hidden
 cancel();mode='confirm'
 panel('OYUNDAN ÇIK','Tur bitsin mi?','<p>Çıkarsan bu turdaki ilerlemen kaybolur.'+(bridge&&profile.limit!==null?' Kullandığın hak geri verilmez.':'')+'</p>')
 btn('Devam et',()=>{$('box').replaceChildren(...children);$('modal').hidden=wasHidden;mode=old;previous=performance.now()},'primary')
 btn('Çık',leave)
}
function map(w,trial=false){
 mode='map';panel('PAPİ • EFSANE OKÇU','Bölümler','<div id="pages"><button id="prev">‹</button><span>'+names[w]+'</span><button id="next">›</button></div><div class="grid" id="grid"></div><p>'+bows[w]+' • '+(w*10+1)+'–'+(w*10+10)+'. bölümler</p>')
 $('prev').disabled=w===0;$('next').disabled=w===4;$('prev').onclick=()=>map(w-1);$('next').onclick=()=>map(w+1)
 for(let j=1;j<=10;j++){let n=w*10+j,b=btn(n,()=>start(n),stage===n?'primary':'',$('grid'));let s=document.createElement('small');b.disabled=n>save.unlock;s.textContent=b.disabled?'🔒':'★'.repeat(save.best[n]||0)||'·';b.title=places[n-1];b.append(s)}
 btn('Geri',()=>over?result():lobby(),'flat')
}
function pause(){
 if(!$('modal').hidden||mode!=='ready')return
 cancel()
 panel('PAPİ • EFSANE OKÇU','Duraklatıldı','<p>Hedefe basılı tut veya boş alandan sürükle. Güç çubuğu dolunca bırak. Kısa atışlar aşağı düşer.</p><p>Yalnızca sarı merkeze gelen oklar sayılır. Her bölümde rastgele bir tam isabette soru çıkar. Yanlış yanıtlarsan elenirsin.</p>')
 btn('Devam et',()=>{$('modal').hidden=true;previous=performance.now()},'primary')
 btn('Oyundan çık',quit)
}
function cancel(){if(held!==null){held=null;draw=0;hint('Sarıya basılı tut · Bırak')}}
$('level').onclick=()=>{if(mode==='ready'){cancel();pause()}}
$('pause').onclick=pause
$('sound').onclick=()=>{save.sound=!save.sound;persist();hud();fx(370,700)}
$('magic').onclick=()=>notify('Sarı merkezi vur. Soruda hata yaparsan elenirsin!',3)
function constrain(){aim.x=clamp(aim.x,-.94,.94);aim.y=clamp(aim.y,-.8,.69)}
cv.onpointerdown=e=>{
 if(held!==null||mode!=='ready'||e.button!==0||!$('modal').hidden)return
 cv.setPointerCapture(e.pointerId);held=e.pointerId;draw=0
 const x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2
 if(y>-.42&&y<.7)aim={x,y}
 drag={start:performance.now(),stamp:e.timeStamp,x:e.clientX,y:e.clientY,a:aim.x,b:aim.y};constrain();fx(105,245,.57,.03);hint('Yayı ger…')
}
cv.onpointermove=e=>{
 if(held!==e.pointerId)return
 aim.x=drag.a+(e.clientX-drag.x)*2/innerWidth;aim.y=drag.b-(e.clientY-drag.y)*2/innerHeight;constrain()
}
cv.onpointerup=e=>{
 if(held!==e.pointerId)return
 draw=Math.min(1,Math.max(draw,(e.timeStamp-drag.stamp)*.00138,(performance.now()-drag.start)*.00138));if(draw<.13){cancel();notify('Biraz daha uzun basılı tut.',1);return}
 camera();lineUp();fire()
}
cv.onpointercancel=cancel;cv.onlostpointercapture=e=>{if(e.pointerId===held)cancel()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio?.suspend()}else previous=performance.now()})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('modal').hidden)pause()})
window.addEventListener('resize',()=>{cancel();resize()})
function frame(ms){
 requestAnimationFrame(frame)
 let dt=Math.min(.095,Math.max(0,(ms-previous)/1000));previous=ms
 if(!$('modal').hidden||innerHeight>=innerWidth)return
 if(held!==null){draw=Math.min(1,Math.max(0,ms-drag.start)*.00138);if(draw>.73)hint('Şimdi bırak!')}
 if(ms>told)$('notice').style.opacity=0
 if(mode==='ending'&&(wait-=dt)<=0){over=true;result();return}
 ice=Math.max(0,ice-dt);slow=Math.max(0,slow-dt);shake*=Math.exp(-dt*14)
 let pace=ice>0?.0001:slow>0?.29:1
 clock+=dt*pace*(flight?.cinema?.49:1)
 if(held===null&&mode==='ready'&&(slow>0||ice>0))hint((ice>0?'Buz':'Zaman')+' • '+Math.ceil(Math.max(ice,slow))+' sn')
 else if(held===null&&mode==='ready'&&$('hint').textContent.includes(' sn'))hint('Sarıya basılı tut · Bırak')
 camera();moveTargets();lineUp()
 streaks.forEach((m,i)=>{m.visible=ride&&!flight?.cinema;if(m.visible)m.position.set((i%2?-1:1)*(2.25+sin(i*5))*Math.min(1,cam.aspect*1.65),.7+sin(i*7)*.91,-15+(clock*12+i*2.33)%21)})
 if(flight)fly(dt)
 for(let j=spark.length-1;j>=0;j--){let a=spark[j];a.age-=dt;a.v.y-=dt*9.8;a.m.position.addScaledVector(a.v,dt);a.m.rotation.z+=dt*6;a.m.scale.multiplyScalar(Math.exp(-dt*2.9));if(a.age<0){spark.splice(j,1);a.m.removeFromParent()}}
 for(let [i,m] of skyMotes.entries()){m.position.y+=dt*(ride?2:.29);m.position.x+=sin(i+clock)*dt*.36;if(m.position.y>9)m.position.y=.42}
 $('aim').style.left=(aim.x+1)*50+'%';$('aim').style.top=(1-aim.y)*50+'%';$('aim').hidden=mode!=='ready'
 $('charge').style.strokeDashoffset=138.23*(1-draw);$('fill').style.width=draw*100+'%'
 renderer.render(scene,cam,{stage,world,ride,clock,targets,draw,aim,flight,spark})
}
resize()
if(bridge){document.body.classList.add('app');refresh(profile);save.sound=window.frameElement.dataset.sound!=='off';window.frameElement.dataset.ready='1'}
window.dmOkcuBack=quit
stage=1;world=0;const savedLevel=save.last;reset(1);save.last=savedLevel;persist();renderer.render(scene,cam,{stage,world,ride,clock,targets,draw,aim,flight,spark})
mode='lobby'
async function verifyOpening(){
 try{
 const r=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-okcu',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"clock"}',signal:AbortSignal.timeout(9000)})
 const info=await r.json()
 if(!info.ok||!(Date.parse(info.serverNow)>=Date.parse(info.launchAt)))throw Error()
 document.body.classList.remove('waiting');lobby()
 }catch{panel('PAPİ • EFSANE OKÇU','Açılış bekleniyor','<p>14 Ocak 2027 saat 11.15’te açılıyor. Bağlantını ve cihaz saatini kontrol et.</p>');btn('Tekrar dene',verifyOpening)}
}
function gate(){
 const left=Math.ceil((launch-Date.now())/1000)
 if(bridge){lobby();return}
 if(left<=0){verifyOpening();return}
 document.body.classList.add('waiting')
 panel('14 OCAK 2027 • 11.15 TSİ','Papi Efsane Okçu','<p>50 farklı sahnede sarı merkezi vur, İngilizce sorusunu bil ve bölümün ilk 5 oyuncusu arasına gir!</p><div id="count"></div><p>Herkes için aynı anda açılacak.</p>')
 function tick(){
 const l=Math.max(0,Math.ceil((launch-Date.now())/1000))
 if(!l)return verifyOpening()
 $('count').textContent=Math.floor(l/86400)+' gün '+[l/3600,l/60,l].map((v,i)=>String(Math.floor(v)%(i?60:24)).padStart(2,'0')).join(' : ')
 setTimeout(tick,1000)
 }
 tick()
}
gate()
$('turnExit').onclick=quit
window.addEventListener('resize',()=>{if(innerHeight>=innerWidth)cancel();if(!$('modal').hidden){camera();moveTargets();renderer.render(scene,cam,{stage,world,ride,clock,targets,draw,aim,flight,spark})}})
requestAnimationFrame(frame)
