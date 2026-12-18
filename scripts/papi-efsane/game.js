import * as T from 'three';
import {makeCutePapi,posePapi} from './cute-papi.js';
import portrait64 from './assets/cute-papi.png';
const portrait='data:image/png;base64,'+portrait64;
const $=id=>document.getElementById(id), hide=(id,v=true)=>$(id).classList.toggle('hidden',v), app=$('app');
const bridge=window.frameElement?.efsane||null;
let run=null,seed=0,controls=[],pendingStart=false,finishPending=false,remaining=0;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bonusIndex=(seed,correct)=>((seed+Math.imul(correct,2654435761))>>>0)%3;

const levels=[['Runik Orman','Orman Muhafızı','♣',50,12,0x43e3b5],['Kristal Mağara','Kristal Golem','◆',75,15,0x52b9ff],['Kızıl Geçit','Alev Muhafızı','♨',100,19,0xff8143],['Buz Kalesi','Buz Ejderi','❄',130,23,0x93e6ff],['Karanlık Taht','Runik Kral','♛',165,28,0xc797ff]];
const cards=[
{id:'fire',name:'Alev Papi',symbol:'🔥',cost:2,power:26,desc:'26 hasar',color:'#d98753',glow:'#cf4f2c',event:'Alev kristalini uyandır'},
{id:'shield',name:'Kalkan Papi',symbol:'🛡',cost:1,power:22,desc:'22 kalkan',color:'#74c5ff',glow:'#2062b0',event:'Runik kalkanı çöz'},
{id:'heal',name:'Şifa Papi',symbol:'✚',cost:1,power:25,desc:'+25 can',color:'#75e4a6',glow:'#219659',event:'Şifa iksirini hazırla'},
{id:'storm',name:'Fırtına Papi',symbol:'⚡',cost:3,power:42,desc:'42 hasar',color:'#c8a0ff',glow:'#7d4ad4',event:'Fırtına taşını etkinleştir'},
{id:'ice',name:'Buz Papi',symbol:'❄',cost:2,power:33,desc:'33 hasar + 6 kalkan',color:'#8be7f9',glow:'#347d9f',event:'Buz mührünü aç'},
{id:'sun',name:'Güneş Papi',symbol:'☀',cost:2,power:38,desc:'38 hasar + 8 can',color:'#ffdf84',glow:'#c69631',event:'Güneş rününü aç'}];
const questions=[
[['fire','Ateş','Su','Taş','Rüzgâr'],['shield','Kalkan','Kılıç','Anahtar','Kapı'],['heal','İyileştirmek','Koşmak','Saklamak','Yakmak'],['storm','Fırtına','Yağmur','Güneş','Kar'],['forest','Orman','Deniz','Şehir','Köprü'],['open','Açmak','Kapatmak','Bulmak','Düşmek'],['treasure','Hazine','Yol','Kuş','Ev']],
[['crystal','Kristal','Bulut','Kâğıt','Toprak'],['protect','Korumak','Kırmak','Kaybetmek','Atlamak'],['brave','Cesur','Yorgun','Sessiz','Soğuk'],['cave','Mağara','Ova','Pazar','Sahil'],['light','Işık','Gölge','Ses','Koku'],['find','Bulmak','Unutmak','Satmak','Beklemek']],
[['The door is locked.','Kapı kilitli.','Kapı açık.','Kapı kırık.','Kapı büyük.'],['dangerous','Tehlikeli','Güvenli','Kolay','Yavaş'],['Use the key.','Anahtarı kullan.','Kılıcı al.','Kitabı aç.','Kapıyı kapat.'],['escape','Kaçmak','Uçmak','Toplamak','Yüzmek'],['stronger','Daha güçlü','Daha küçük','Daha eski','Daha hızlı']],
[['Protect your friend.','Arkadaşını koru.','Arkadaşını çağır.','Düşmanını koru.','Arkadaşını bekle.'],['The ice is melting.','Buz eriyor.','Yağmur yağıyor.','Buz büyüyor.','Ateş sönüyor.'],['I need a potion.','Bir iksire ihtiyacım var.','Bir kılıcım var.','Bir hazine buldum.','Bir kapı açtım.'],['avoid','Kaçınmak','Yaklaşmak','Davet etmek','Dinlemek']],
[['If you are ready, attack.','Hazırsan saldır.','Yorgunsan bekle.','Hazırsan kaç.','Korkuyorsan saldır.'],['The king has lost his crown.','Kral tacını kaybetti.','Kral tahtını buldu.','Kral taç takıyor.','Kral savaşı kazandı.'],['defeat','Yenmek','Affetmek','Gizlemek','Onarmak'],['You must defend the castle.','Kaleyi savunmalısın.','Kaleye gitmelisin.','Kaleyi yıkmalısın.','Kaleden kaçmalısın.']]
];
let save={gold:0,lives:5,stars:[0,0,0,0,0],scores:[],unlocked:0},selected=0,phase='home',state,muted=false,audio,token=0,modalKind='',qIndex=0;
function applyServer(r){
 if(!r||!r.ok)return;remaining=r.remaining;save.gold=Number(r.earnedGold)||0;
 save.stars=[1,2,3,4,5].map(i=>Math.max(0,Math.min(3,Number(r.bests?.[i]?.score)||0)));
 save.unlocked=Math.min(4,save.stars.findIndex(n=>!n)<0?4:save.stars.findIndex(n=>!n));
 save.scores=Array.isArray(r.leaders)?r.leaders:[];save.lives=remaining===null?5:Math.max(0,remaining);
}
if(bridge){applyServer(bridge.initial);selected=Math.min(save.unlocked,Math.max(0,(bridge.initial.selected||1)-1));muted=window.frameElement.dataset.sound==='off'}
const persist=()=>{};
function sound(type='tap'){if(muted)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const notes={tap:[480],good:[520,660,880],bad:[220,150],hit:[420,300,360],win:[392,523,659,784],magic:[390,780,1170],shield:[330,440],bonus:[660,990,1320]}[type]||[440];notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.075;o.type=type==='hit'?'triangle':'sine';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.095,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.25)})}catch{}}
function speak(word){if(muted||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(word);u.lang='en-US';u.rate=.86;speechSynthesis.cancel();speechSynthesis.speak(u)}
// Three.js arena
const scene=new T.Scene();scene.background=new T.Color(0x102d43);scene.fog=new T.FogExp2(0x102d43,.045);
const cam=new T.PerspectiveCamera(43,1,.1,95);const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('world').append(renderer.domElement);
scene.add(new T.HemisphereLight(0xbdeeff,0x304144,1.65));const key=new T.DirectionalLight(0xffedce,2.65);key.position.set(-5,10,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.2,far:28});scene.add(key);const fill=new T.DirectionalLight(0x59baff,1.1);fill.position.set(4,4,-5);scene.add(fill);const front=new T.DirectionalLight(0xbaf9e7,1.45);front.position.set(0,5,9);scene.add(front);
const mat=(c,r=.68,m=0,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e||0,emissiveIntensity:e?.55:0});
function mesh(geo,material,parent=scene,x=0,y=0,z=0,shadow=true){const m=new T.Mesh(geo,material);m.position.set(x,y,z);if(shadow){m.castShadow=true;m.receiveShadow=true}parent.add(m);return m}
let stone=mat(0x43566b,.9),rim=mat(0xcba56a,.35,.6),dark=mat(0x213b4a,.85);let arena=new T.Group();scene.add(arena);
mesh(new T.CylinderGeometry(6.3,6.8,.8,12),stone,arena,0,-.44,0);mesh(new T.CylinderGeometry(5.9,5.9,.12,48),dark,arena,0,0,0);
const ground=mesh(new T.PlaneGeometry(200,200),mat(0x132d3b),scene,0,-.9,0,false);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
const runeMat=mat(0x54c6bc,.4,.1,0x43bca9);
for(let r of [2.25,3.85,5.45]){let ring=mesh(new T.TorusGeometry(r,.027,8,72),runeMat,arena,0,.09,0,false);ring.rotation.x=Math.PI/2}
for(let i=0;i<24;i++){let a=i*Math.PI*2/24;let slab=mesh(new T.BoxGeometry(.7,.13,.39),i%3?stone:rim,arena,Math.sin(a)*5.55,.1,Math.cos(a)*5.55);slab.rotation.y=a;let rune=mesh(new T.BoxGeometry(.09,.025,.43),runeMat,arena,Math.sin(a)*3.55,.1,Math.cos(a)*3.55,false);rune.rotation.y=a}
const crystals=[];for(let i=0;i<11;i++){let a=i*Math.PI*2/11+.3,x=Math.cos(a)*7,z=Math.sin(a)*7;let pillar=new T.Group();pillar.position.set(x,-.3,z);arena.add(pillar);if(z>4.8) pillar.visible=false;mesh(new T.CylinderGeometry(.49,.7,.35,6),dark,pillar,0,.16,0);mesh(new T.CylinderGeometry(.24,.38,1.65,6),stone,pillar,0,1,0);mesh(new T.CylinderGeometry(.47,.28,.22,6),rim,pillar,0,1.92,0);let gem=mesh(new T.OctahedronGeometry(.41),runeMat,pillar,0,2.45,0,false);gem.scale.y=1.6;crystals.push(gem)}
// Distant floating rocky islands, fir silhouettes and a monumental gate.
for(let i=0;i<18;i++){let a=i*2.399,r=12+i%5*2.6,x=Math.cos(a)*r,z=Math.sin(a)*r;let rock=mesh(new T.DodecahedronGeometry(1.5+i%3*.5,0),mat(i%2?0x244053:0x26394c),scene,x,-.55,z);rock.scale.y=1.8;if(i%3!==0){mesh(new T.CylinderGeometry(.12,.2,2.5,6),dark,scene,x,1,z);for(let j=0;j<3;j++)mesh(new T.ConeGeometry(1.1-j*.19,1.6,7),mat(0x235e5b),scene,x,1.5+j*.8,z)}}
for(let s of [-1,1]){mesh(new T.BoxGeometry(1,.9,1),stone,arena,s*2,0,-6);mesh(new T.CylinderGeometry(.43,.55,3.6,7),stone,arena,s*2,1.9,-6);mesh(new T.BoxGeometry(1,.25,1),rim,arena,s*2,3.75,-6)}
const arch=mesh(new T.TorusGeometry(2,.28,8,32,Math.PI),stone,arena,0,3.6,-6);mesh(new T.OctahedronGeometry(.6),runeMat,arena,0,5.1,-5.9,false);
const pA=new T.Group(),pB=new T.Group();scene.add(pA,pB);
function pedestal(parent,col){const g=new T.Group();parent.add(g);mesh(new T.CylinderGeometry(1.04,1.18,.18,36),mat(0x233e50,.5,.4),g,0,.09,0);const ring=mesh(new T.TorusGeometry(1.01,.045,8,48),mat(col,.35,.5,col),g,0,.2,0,false);ring.rotation.x=Math.PI/2;return g}
const aStand=pedestal(scene,0x55f6ce),bStand=pedestal(scene,0xff6a73);
const heroBase=new T.Vector3(-1.25,.22,1.25),enemyBase=new T.Vector3(1.25,.22,-1.25);let hero,enemy,heroRig,enemyRig,modelReady=false;
const artifact=new T.Group();scene.add(artifact);artifact.visible=false;artifact.position.set(0,2.7,0);
const artifactCore=mesh(new T.IcosahedronGeometry(.43,1),mat(0xffd370,.2,.35,0xffb742),artifact,0,0,0,false);
const artifactRing=mesh(new T.TorusGeometry(.71,.045,8,48),new T.MeshBasicMaterial({color:0xffe8ae}),artifact,0,0,0,false);
const artifactRing2=mesh(new T.TorusGeometry(.78,.025,8,48),new T.MeshBasicMaterial({color:0xffe8ae}),artifact,0,0,0,false);artifactRing2.rotation.y=Math.PI/2;
const motes=new Float32Array(100*3);for(let i=0;i<100;i++){motes[i*3]=(Math.random()-.5)*18;motes[i*3+1]=Math.random()*7;motes[i*3+2]=(Math.random()-.5)*18}const moteGeo=new T.BufferGeometry();moteGeo.setAttribute('position',new T.BufferAttribute(motes,3));const moteCloud=new T.Points(moteGeo,new T.PointsMaterial({color:0xa8f3d9,size:.06,transparent:true,opacity:.75}));scene.add(moteCloud);
const fx=[];const sphereGeo=new T.SphereGeometry(.09,7,6);
function burst(position,color,count=28){for(let i=0;i<count;i++){let p=mesh(sphereGeo,new T.MeshBasicMaterial({color,transparent:true}),scene,position.x,position.y,position.z,false);let v=new T.Vector3((Math.random()-.5)*5,Math.random()*4+.5,(Math.random()-.5)*5);fx.push({p,v,life:.45+Math.random()*.6,max:1})}}
function ringAt(pos,color){let p=mesh(new T.TorusGeometry(.6,.055,7,40),new T.MeshBasicMaterial({color,transparent:true,opacity:1}),scene,pos.x,.23,pos.z,false);p.rotation.x=Math.PI/2;fx.push({p,life:.65,max:.65,ring:true})}
function projectile(from,to,color){let p=mesh(new T.IcosahedronGeometry(.32,1),new T.MeshBasicMaterial({color}),scene,from.x,from.y+1.4,from.z,false);let end=to.clone().add(new T.Vector3(0,1.1,0));fx.push({p,life:.42,max:.42,from:p.position.clone(),end,color})}
let action=null,hitReaction=null,shake=0,homeTime=0,sceneTime=0,previous=performance.now();
function animateAction(who,kind,color){action={who,kind,at:sceneTime,color,hit:false};if(kind==='shield'||kind==='heal'||kind==='bonus'){ringAt(heroBase,color);burst(heroBase.clone().add(new T.Vector3(0,1,0)),color,25)}else{projectile(who==='hero'?heroBase:enemyBase,who==='hero'?enemyBase:heroBase,color)}}
heroRig=makeCutePapi(false);enemyRig=makeCutePapi(true);hero=heroRig.model;enemy=enemyRig.model;pA.add(hero);pB.add(enemy);modelReady=true;hide('loading');
const resize=()=>{let w=app.clientWidth,h=app.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};window.addEventListener('resize',resize);resize();
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.09,(now-previous)/1000);previous=now;sceneTime+=dt;let t=sceneTime;const home=phase==='home';homeTime+=(home?1:-1)*dt*3;homeTime=T.MathUtils.clamp(homeTime,0,1);
let targetA=heroBase.clone().lerp(new T.Vector3(0,.22,.45),homeTime),targetB=enemyBase.clone();pA.position.copy(targetA);pB.position.copy(targetB);pB.visible=homeTime<.7;bStand.visible=pB.visible;aStand.position.set(targetA.x,0,targetA.z);bStand.position.set(targetB.x,0,targetB.z);
pA.rotation.y=T.MathUtils.lerp(.40,.06,homeTime);pB.rotation.y=-.25;pA.rotation.z=0;pB.rotation.z=0;
if(modelReady){posePapi(heroRig,t,0);posePapi(enemyRig,t,1.4)}
if(action){let e=t-action.at,g=action.who==='hero'?pA:pB,other=action.who==='hero'?pB:pA,rig=action.who==='hero'?heroRig:enemyRig;
 let isAttack=!['shield','heal','bonus'].includes(action.kind);
 if(e<.75){let u=e/.75;posePapi(rig,t,0,isAttack?'attack':action.kind==='shield'?'guard':'happy',u);
 g.position.y+=Math.sin(Math.PI*u)*(isAttack?.28:.23);
 if(isAttack&&e<.42)g.position.lerp(other.position,Math.sin(e/.42*Math.PI)*.11);
 if(isAttack&&e>.34&&!action.hit){action.hit=true;hitReaction={who:action.who==='hero'?'enemy':'hero',at:t,blocked:action.blocked};burst(other.position.clone().add(new T.Vector3(0,1.28,0)),action.blocked?0xa9e8ff:0xffe28b,12);ringAt(other.position,action.blocked?0xb5eaff:0xffd484);sound(action.blocked?'shield':'hit')}
 }else action=null;
}
if(hitReaction){let u=(t-hitReaction.at)/.65;if(u<1){let g=hitReaction.who==='hero'?pA:pB,rig=hitReaction.who==='hero'?heroRig:enemyRig;
 posePapi(rig,t,1,hitReaction.blocked?'guard':'hit',u);
 if(!hitReaction.blocked){let hop=Math.sin(Math.PI*u)*Math.exp(-u*.65),direction=hitReaction.who==='hero'?-1:1;g.position.x+=direction*.20*hop;g.position.z-=direction*.14*hop;g.position.y+=.12*hop;g.rotation.z=-direction*.07*hop;}
 }else hitReaction=null}
for(let i=fx.length-1;i>=0;i--){let f=fx[i];f.life-=dt;if(f.life<0){scene.remove(f.p);f.p.material.dispose();if(f.ring||f.from)f.p.geometry.dispose();fx.splice(i,1);continue}if(f.ring){f.p.scale.setScalar(1+(1-f.life/f.max)*4);f.p.material.opacity=f.life/f.max}else if(f.from){let k=1-f.life/f.max;f.p.position.copy(f.from).lerp(f.end,k);f.p.position.y+=Math.sin(k*Math.PI)*.5;if(Math.random()>.6)burst(f.p.position,f.color,1)}else{f.v.y-=dt*5;f.p.position.addScaledVector(f.v,dt);f.p.material.opacity=Math.min(1,f.life*2);f.p.scale.setScalar(Math.max(.1,f.life))}}
artifact.rotation.y=t*1.2;artifactRing.rotation.x=t*.9;artifact.position.y=2.65+Math.sin(t*2)*.18;moteCloud.rotation.y=t*.018;crystals.forEach((g,i)=>{g.rotation.y=t*.35+i;g.position.y=2.45+Math.sin(t*1.5+i)*.13});
let cameraTarget=new T.Vector3(2.6,5.7,15.2).lerp(new T.Vector3(0,3.45,9.8),homeTime);if(action)cameraTarget.z-=.28*Math.sin(Math.min(1,(t-action.at)/.75)*Math.PI);if(shake>0){cameraTarget.x+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt*.7)}cam.position.lerp(cameraTarget,Math.min(1,dt*5));cam.lookAt(0,.88+homeTime*.74,-.15);renderer.render(scene,cam)}
cam.position.set(0,3.8,9.8);requestAnimationFrame(frame);
// gameplay state and UI
function refreshHome(){phase='home';hide('home',false);hide('battle');hide('hud');$('homeGold').textContent=save.gold;$('lives').textContent=remaining===null?'∞':remaining;$('starTotal').textContent='★ '+save.stars.reduce((a,b)=>a+b,0)+'/15';$('levels').innerHTML=levels.map((l,i)=>'<button class="level '+(i===selected?'selected':'')+'" data-level="'+i+'" '+(i>save.unlocked?'disabled':'')+'><span class="node">'+(i>save.unlocked?'🔒':l[4]===28?'♛':l[2])+'</span><small>'+l[0].split(' ')[0]+'</small><span class="stars">'+('★'.repeat(save.stars[i])+'☆'.repeat(3-save.stars[i]))+'</span></button>').join('');$('start').innerHTML=remaining===null||remaining>0?'ARENAYA GİR <span>➜</span>':'OYUN HAKKIN DOLDU · Premium Pro';document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{selected=+b.dataset.level;sound();refreshHome()});runeMat.color.setHex(levels[selected][5]);runeMat.emissive.setHex(levels[selected][5]);let tint=new T.Color(levels[selected][5]);scene.background.copy(new T.Color(0x102d43).lerp(tint,.10));scene.fog.color.copy(scene.background)}
function cardHTML(c,disabled=false){return '<button class="card" data-card="'+c.id+'" style="--edge:'+c.color+';--glow:'+c.glow+'" '+(disabled?'disabled':'')+'><span class="cost">'+c.cost+'</span><span class="art"><img src="'+portrait+'" alt=""><strong>'+c.symbol+'</strong></span><b>'+c.name+'</b><small>'+c.desc+'</small></button>'}
async function begin(){if(!modelReady||pendingStart)return;if(!bridge){modal('<h2>Diji-Medu hesabınla oyna</h2><p>Oyuna uygulamanın Lansmanlar bölümünden giriş yap.</p>','offline');return}
 if(remaining===0){bridge.plans();return}
 pendingStart=true;$('start').disabled=true;
 try{let id=crypto.randomUUID(),r=await bridge.call({op:'start',run:id,stage:selected+1});if(!r.ok){if(r.code==='limit'||r.code==='early'){bridge.plans();return}throw Error('Tur başlatılamadı.')}
  run=id;seed=r.seed;controls=[];applyServer(r);
 }catch(e){modal('<h2>Bağlantı hatası</h2><p>'+escape(e.message||'Tekrar dene.')+'</p>','offline');return}
 finally{pendingStart=false;$('start').disabled=false}
 token++;action=null;hitReaction=null;state={hp:100,max:levels[selected][3],enemy:levels[selected][3],mana:3,shield:0,turn:1,correct:0,wrong:0,busy:false,bonus:false};qIndex=0;phase='battle';runeMat.color.setHex(levels[selected][5]);runeMat.emissive.setHex(levels[selected][5]);scene.background.copy(new T.Color(0x102d43).lerp(new T.Color(levels[selected][5]),.10));scene.fog.color.copy(scene.background);hide('home');hide('hud',false);hide('battle',false);$('message').textContent='Bir kart seç ve İngilizce büyüyü etkinleştir.';update();banner(levels[selected][0].toUpperCase());sound('magic')}
function update(){if(!state)return;let s=state;$('hp').textContent=s.hp;$('mana').textContent=s.mana;$('gold').textContent=save.gold;$('enemyName').textContent=levels[selected][1];$('enemyHP').textContent=s.enemy+' / '+s.max;$('enemyBar').style.width=100*s.enemy/s.max+'%';$('intent').textContent='⚔ Rakibin sıradaki saldırısı: '+damage();$('shieldTag').textContent=s.shield?'🛡 '+s.shield:'';$('stageLabel').textContent='BÖLÜM '+(selected+1)+' · '+levels[selected][0].toUpperCase();$('turnLabel').textContent='TUR '+s.turn;$('pass').disabled=s.busy;$('hand').innerHTML=hand().map(c=>cardHTML(c,s.busy||c.cost>s.mana)).join('');document.querySelectorAll('#hand [data-card]').forEach(b=>b.onclick=()=>choose(cards.find(c=>c.id===b.dataset.card)))}
function hand(){return [cards[0],cards[1],cards[2],cards[selected>=3?5:selected>=1?4:3]]}
function damage(){return levels[selected][4]+(state.turn%3===0?7:0)}
function banner(t){$('banner').textContent=t;$('banner').classList.remove('show');void $('banner').offsetWidth;$('banner').classList.add('show')}
function floating(t,color='#ffdc8e'){$('float').textContent=t;$('float').style.color=color;$('float').classList.remove('pop');void $('float').offsetWidth;$('float').classList.add('pop')}
function modal(html,kind,closable=true){modalKind=kind;$('modal').classList.toggle('questionMode',kind==='question');$('sheetContent').innerHTML=html;hide('modal',false);hide('close',!closable)}
function close(){hide('modal');artifact.visible=false;modalKind=''}
function choose(c){if(phase!=='battle'||state.busy||c.cost>state.mana)return;state.busy=true;update();sound();ask(c)}
function questionFor(c){let bank=questions[selected];if(selected===0&&state.correct+state.wrong===0){let n={fire:0,shield:1,heal:2,storm:3,ice:4,sun:6}[c.id];let q=bank[n];qIndex=n+1;return q}return bank[qIndex++%bank.length]}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function ask(c){artifact.visible=true;artifactCore.material.color.set(c.color);artifactCore.material.emissive.set(c.color);artifactRing.material.color.set(c.color);artifactRing2.material.color.set(c.color);let q=questionFor(c);const right=q[1];let opts=shuffle(q.slice(1));modal('<div class="qhead"><img src="'+portrait+'" alt="Papi"><div><small>'+c.symbol+' '+c.event.toUpperCase()+'</small><h2>'+q[0]+'</h2><button class="secondary" id="listen" style="padding:5px;margin:0;font-size:12px">♫ Dinle</button></div></div><p>Türkçe karşılığını seç.</p><div class="options">'+opts.map(v=>'<button class="option">'+v+'</button>').join('')+'</div><div id="feedback" aria-live="polite"></div>','question',false);$('listen').onclick=()=>speak(q[0]);speak(q[0]);let answered=false;document.querySelectorAll('.option').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;let correct=b.textContent===right;controls.push([c.id,q.slice(1).indexOf(b.textContent)]);document.querySelectorAll('.option').forEach(x=>{x.disabled=true;if(x.textContent===right)x.classList.add('right')});if(!correct)b.classList.add('wrong');$('feedback').textContent=correct?'Doğru! Kartın gücü açıldı.':'Doğru cevap: '+right+' · Kart enerjisi korunur.';sound(correct?'good':'bad');let key=token;setTimeout(()=>{if(key!==token)return;close();resolve(c,correct)},correct?450:1100)})}
function resolve(c,correct){if(phase!=='battle')return;let s=state;if(!correct){s.wrong++;$('message').textContent='Rakip karşı saldırıya hazırlanıyor!';enemyTurn();return}
s.correct++;s.mana-=c.cost;let color=new T.Color(c.color).getHex();if(c.id==='shield'){s.shield+=c.power;floating('+'+c.power+' 🛡','#8ee8ff');animateAction('hero','shield',color);sound('shield')}else if(c.id==='heal'){s.hp=Math.min(100,s.hp+c.power);floating('+'+c.power+' ❤','#8cffae');animateAction('hero','heal',color);sound('magic')}else{s.enemy=Math.max(0,s.enemy-c.power);if(c.id==='ice')s.shield+=6;if(c.id==='sun')s.hp=Math.min(100,s.hp+8);floating('−'+c.power,'#ffe1a2');animateAction('hero','attack',color);sound('magic')}
$('message').textContent=c.name+' gücünü kullandı!';update();let k=token;setTimeout(()=>{if(k!==token||phase!=='battle')return;if(s.enemy<=0){finish(true);return}if(s.correct%3===0){bonus();return}s.busy=false;if(s.mana===0)enemyTurn();else{ $('message').textContent='Başka kart kullan veya turu bitir.';update()}},730)}
function bonus(){let s=state;let choices=[['✦','Mana Kristali','+2 mana',()=>s.mana=Math.min(4,s.mana+2)],['❤','Yaşam İksiri','+20 can',()=>s.hp=Math.min(100,s.hp+20)],['◆','Kalkan Kristali','+15 kalkan',()=>{s.shield+=15}]];let b=choices[bonusIndex(seed,s.correct)];modal('<div class="resultStars">'+b[0]+'</div><h2>Sürpriz ödül!</h2><p>'+b[1]+' · '+b[2]+'</p><button class="primary" id="claim">ÖDÜLÜ AL</button>','bonus',false);$('claim').onclick=()=>{b[3]();close();sound('bonus');animateAction('hero','bonus',0xffd15b);s.busy=false;$('message').textContent='Bonus alındı!';update();if(s.mana===0)enemyTurn()}}
function enemyTurn(){if(phase!=='battle')return;let s=state;s.busy=true;update();let d=damage(),blocked=Math.min(d,s.shield);s.shield-=blocked;s.hp=Math.max(0,s.hp-d+blocked);animateAction('enemy','attack',0xff97ad);if(action)action.blocked=blocked===d;floating(blocked===d?'ENGELLENDİ':'−'+(d-blocked),'#ff8297');$('message').textContent='Rakip saldırdı.';let k=token;setTimeout(()=>{if(k!==token)return;if(s.hp<=0){finish(false);return}s.turn++;s.mana=4;s.busy=false;$('message').textContent='Yeni tur! Mana yenilendi.';banner('TUR '+s.turn);update()},760)}
async function finish(win){
 if(finishPending||!run||!bridge)return;phase='result';state.busy=true;update();finishPending=true;
 modal('<h2>Maç doğrulanıyor…</h2><p>Ödüllerin hesabına işleniyor.</p>','result',false);
 let r;try{r=await bridge.call({op:'finish',run,stage:selected+1,seed,controls});if(!r.ok||!r.receipt)throw Error('Maç doğrulanamadı.');}
 catch(e){finishPending=false;modal('<h2>Bağlantı kurulamadı</h2><p>Ödül kaydı tamamlanmadı. Aynı maçı tekrar doğrulamayı deneyebilirsin.</p><button id="retry" class="primary">Tekrar dene</button><button id="backHome" class="secondary">Haritaya dön</button>','result',false);$('retry').onclick=()=>finish(win);$('backHome').onclick=()=>{close();refreshHome()};return}
 finishPending=false;applyServer(r);let n=r.receipt.stars,gold=r.receipt.gold,xp=r.receipt.xp;win=r.receipt.won;run=null;
 sound(win?'win':'bad');if(win)burst(heroBase.clone().add(new T.Vector3(0,2,0)),0xffd15b,65);
 modal('<div class="resultStars">'+('★'.repeat(n)+'☆'.repeat(3-n))+'</div><h2>'+(win?'Zafer!':'Tekrar dene!')+'</h2><p>'+state.correct+' doğru · '+state.wrong+' yanlış · '+state.hp+' kalan can</p><div class="loot"><span>◆ +'+gold+' altın</span><span>✦ +'+xp+' XP</span></div><button id="next" class="primary">'+(win&&selected<4?'SONRAKİ BÖLÜM':'TEKRAR OYNA')+'</button><button id="backHome" class="secondary">Haritaya dön</button>','result',false);
 $('next').onclick=()=>{if(win&&selected<4)selected++;close();refreshHome();begin()};$('backHome').onclick=()=>{close();refreshHome()};
}
function showCards(){modal('<h2>Efsane kartları</h2><p>Kart yetenekleri doğru cevapla etkinleşir. Bölüm 2: Buz Papi · Bölüm 4: Güneş Papi.</p><div class="collectionGrid">'+cards.map(c=>cardHTML(c,c.id==='ice'&&save.unlocked<1||c.id==='sun'&&save.unlocked<3)).join('')+'</div><p id="cardInfo">Kart bilgisi için dokun.</p>','collection');document.querySelectorAll('.collectionGrid [data-card]').forEach(b=>b.onclick=()=>{let c=cards.find(c=>c.id===b.dataset.card);$('cardInfo').textContent=c.name+' · '+c.cost+' mana · '+c.desc;sound()})}
async function rank(){if(!bridge)return;modal('<h2>Arena sıralaması</h2><p>Yükleniyor…</p>','ranking');
 try{let r=await bridge.call({op:'status',stage:selected+1});if(!r.ok)throw Error();if(modalKind!=='ranking')return;
 let rows=r.leaders||[];modal('<h2>Arena sıralaması</h2><p>'+escape(levels[selected][0])+' · En iyi 5 gerçek oyuncu</p>'+(rows.length?rows.map((x,i)=>'<div class="listRow"><b>'+(i+1)+'. '+(x.me?'Sen':escape(x.name))+'</b><span>'+x.stars+' ★ · '+x.seconds+' sn</span></div>').join(''):'<p>Henüz skor yok. İlk sen ol!</p>'),'ranking');
 }catch{if(modalKind==='ranking')modal('<h2>Sıralama</h2><p>Şimdi yüklenemedi. Tekrar dene.</p>','ranking')}}
$('start').onclick=begin;$('pass').onclick=()=>{if(!state.busy&&phase==='battle'){controls.push(['pass']);enemyTurn()}};$('deckBtn').onclick=showCards;$('collection').onclick=showCards;$('ranking').onclick=rank;$('close').onclick=close;$('help').onclick=()=>modal('<h2>Nasıl oynanır?</h2><p>1. Kart seç: alev ve fırtına saldırır, kalkan hasarı engeller, şifa can verir.</p><p>2. İngilizce kelimeyi veya cümleyi doğru çevir. Kart enerjisi yalnızca doğru cevapta harcanır. Yanlış cevapta rakip saldırır.</p><p>3. Turunu bitirdiğinde rakip saldırır, ardından 4 mana ile devam edersin. Her 3 doğru cevapta sürpriz ödül açılır.</p><p>4. Bölümü bitir; can ve hata durumuna göre 1–3 yıldız kazan. Her başlatılan maç günlük oyun hakkını kullanır. Premium Pro sınırsızdır.</p>','help');
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'♩':'♫';$('sound').setAttribute('aria-label',muted?'Sesi aç':'Sesi kapat');if(muted&&window.speechSynthesis)speechSynthesis.cancel();else sound()};
$('mapBtn').onclick=()=>{if(phase==='home'){bridge?.close();return}if(phase==='result')return;if(state.busy)return;modal('<h2>Arenadan ayrıl?</h2><p>Bu maçın ilerlemesi kaybolacak.</p><button class="primary" id="leave">HARİTAYA DÖN</button><button class="secondary" id="stay">Devam et</button>','leave');$('leave').onclick=()=>{token++;close();refreshHome()};$('stay').onclick=close};
window.addEventListener('webglcontextlost',e=>{e.preventDefault();$('loading').textContent='Grafik bağlantısı kesildi. Sayfayı yeniden açın.';hide('loading',false)});refreshHome();

window.dmEfsaneBack=()=>{if(phase==='home')bridge?.close();else if(!state?.busy)$('mapBtn').click();};
if(!bridge){$('loading').textContent='Diji-Medu uygulamasındaki Lansmanlar bölümünden giriş yap.';hide('loading',false)}
