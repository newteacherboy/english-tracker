import {course,BIOMES,clamp,rng} from './course.js'
import {makeWorld} from './world.js'
import {makeFallback} from './fallback.js'
const $=id=>document.getElementById(id),game=$('game')
const labels=['İlk Keşif','Kayıp Geçit','Kristal Akını','Derin Raylar','Köstebek Yarışı','Kırık Köprü','Gizemli Tünel','Hızlı Vagon','Maden Labirenti','Büyük Hazine']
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
const bridge=window.frameElement?.maden
let save={unlock:1,selected:1,bests:{},sound:window.frameElement?.dataset.sound!=='off'}
let remaining=null,busy=false,run,ticks=0,controls=[],acc=0,pending=null
function record(cmd){controls.push([ticks,cmd])}
const persist=()=>{}
function sync(x){
 remaining=x.remaining;save.selected=x.selected;save.bests=Object.fromEntries(Object.entries(x.bests||{}).map(([n,v])=>[n,v.score]))
 save.unlock=Math.min(50,1+Math.max(0,...Object.keys(save.bests).map(Number)))
}
if(bridge)sync(bridge.initial)
let selected=clamp(save.selected||1,1,save.unlock),page=Math.floor((selected-1)/10),s=null,c=null,mode='map',view,questionQueue=[],q=null,answering=false,returnTimer=0,roundId=0,previous=0,msgUntil=0,now=0
let audio=null,rolling=null,readyTime=0,pausedMode='run',last=0
const active=id=>!$(id).classList.contains('hidden')
function screen(id){for(const k of ['map','hud','quiz','result','modal'])$(k).classList.toggle('hidden',k!==id);if(id==='quiz'||id==='modal')$('hud').classList.remove('hidden')}
function speak(freq,d=.15,type='sine',volume=.072,slide=0){
 if(!save.sound||!audio||audio.state!=='running')return
 try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+d);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d+.02)}catch{}
}
function unlock(){if(!save.sound)return;try{if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}}
function sound(on){save.sound=on;persist();$('sound').textContent=on?'♫':'♪';$('sound').setAttribute('aria-label',on?'Sesi kapat':'Sesi aç');$('mute').textContent=on?'Sesi kapat':'Sesi aç';if(!on)audio?.suspend().catch(()=>{});else unlock()}
function tune(kind){
 if(kind==='gem'){speak(840,.09,'sine',.045,480)}
 else if(kind==='good'){[523,659,784].forEach((n,i)=>setTimeout(()=>{if(mode!=='map'&&!document.hidden)speak(n,.19,'triangle',.055)},i*76))}
 else if(kind==='hit')speak(210,.24,'triangle',.12,-140)
 else if(kind==='jump')speak(310,.23,'sine',.06,420)
 else if(kind==='quiz')speak(650,.25,'triangle',.07,440)
 else if(kind==='win'){[440,550,660,880].forEach((n,i)=>setTimeout(()=>{if(mode==='win')speak(n,.28,'triangle',.08)},i*110))}
}
function message(text,d=1.6){$('message').textContent=text;$('message').style.display='block';msgUntil=now+d}
function flash(color='#ffefb0'){let el=$('flash');el.style.background=color;el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:.6},{opacity:0}],{duration:430,easing:'ease-out'})}
function renderMap(){
 mode='map';s=null;screen('map');$('wallet').textContent=remaining??'∞';$('biome').textContent=BIOMES[page].name;$('range').textContent=(page*10+1)+'–'+(page*10+10)+'. Bölümler';$('prev').disabled=page===0;$('next').disabled=page===4
 // Zig-zag supports ten chapter nodes, with separate locked and completed states.
 const points=[[40,90],[66,80],[33,70],[22,59],[55,50],[78,41],[50,33],[23,24],[49,13],[72,5]]
 const nodes=$('nodes');nodes.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+points.map(a=>a.join(',')).join(' ')+'" fill="none" stroke="#2d1742" stroke-width="4.1" stroke-linejoin="round"/><polyline points="'+points.map(a=>a.join(',')).join(' ')+'" fill="none" stroke="#ffca82" stroke-width="1.6" stroke-dasharray="1.4 1.4" stroke-linecap="round"/></svg>'
 points.forEach(([x,y],i)=>{
  const n=page*10+i+1,b=document.createElement('button'),locked=n>save.unlock,best=save.bests[n]||0
  b.className='node'+(locked?' locked':'')+(n===selected?' selected':'');b.style.left=x+'%';b.style.top=y+'%';b.textContent=n
  b.setAttribute('aria-label','Bölüm '+n+(locked?', kilitli':', '+best+' yıldız'))
  if(locked){b.disabled=true;b.innerHTML=n+'<span class="tiny">🔒</span>'}
  else{b.innerHTML=n+'<span class="tiny">'+('★'.repeat(best)+'☆'.repeat(3-best))+'</span>';b.onclick=()=>{selected=n;save.selected=n;persist();renderMap()}}
  nodes.append(b)
 })
 const lockedWorld=page*10+1>save.unlock;const laneSel=Math.floor((selected-1)/10)===page?selected:page*10+1;$('pist').textContent='BÖLÜM '+laneSel;$('name').textContent=labels[(laneSel-1)%10];$('best').textContent=lockedWorld?'Önceki madenleri tamamla!':save.bests[laneSel]?'Rekor '+save.bests[laneSel]+' / 3 yıldız':'Kristalleri topla, finişe ulaş!';$('play').disabled=lockedWorld;$('play').textContent=lockedWorld?'Kilitli':'▶ Oyna'
}
function setup(seed){
 roundId++;ticks=0;controls=[];acc=0;clearTimeout(returnTimer);answering=false
 const n=selected,runSeed=seed??crypto.getRandomValues(new Uint32Array(1))[0]
 c=course(n,runSeed);view.setup(c);s={d:0,lane:0,target:0,life:3,coins:0,speed:0,air:0,tuck:0,shield:0,turbo:0,magnet:0,double:0,slush:0,fog:0,reverse:0,invuln:0,hitFlash:0,hits:0,elapsed:0,mode:'ready',rival:null,nextRival:9,events:c.events,seed:runSeed,correct:0,prevD:0}
 questionQueue=QUESTIONS.map((_,i)=>i);const r=rng(runSeed^0x32);for(let i=questionQueue.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[questionQueue[i],questionQueue[j]]=[questionQueue[j],questionQueue[i]]}
 readyTime=2.5;mode='ready';screen('hud');$('question').textContent='';$('count').textContent='3';$('message').style.display='none';view.draw(s,now,.016);hud()
}
function setMode(m){mode=m;if(s)s.mode=m}
function limit(){
 mode='limit';screen('modal');$('hud').classList.add('hidden')
 $('modalTitle').textContent='⛏️ Bugünlük mola!'
 $('modalText').textContent='Bugünkü oyun hakkın bitti. Yarın tekrar gel veya Premium Pro ile sınırsız oyna.'
 $('resume').textContent='Premium Pro paketleri';$('resume').onclick=()=>bridge.plans();$('mute').hidden=true
 $('exit').onclick=()=>{ $('resume').textContent='Devam et';$('resume').onclick=resume;$('mute').hidden=false;$('exit').onclick=exit;renderMap() }
}
async function start(){
 if(!view||busy)return
 unlock();if(!bridge){if(__TEST__)setup();return}
 if(remaining===0&&Date.now()<Date.parse(bridge.initial.day+'T00:00:00+03:00')+86400000)return limit()
 busy=true;game.inert=true
 try{
  if(!pending||pending.stage!==selected)pending={op:'start',run:crypto.randomUUID(),stage:selected}
  const x=await bridge.call(pending)
  pending=null
  if(x.code==='limit'){remaining=0;return limit()}
  if(x.code==='early')return bridge.plans()
  run=x.run;sync(x);setup(x.seed)
 }catch(e){renderMap();$('best').textContent='Bağlantıyı kontrol edip tekrar dene.'}
 finally{busy=false;game.inert=false}
}
function hud(){
 if(!s)return
 $('life').innerHTML=[0,1,2].map(i=>'<span class="'+(i>=s.life?'dead':'')+'">♥</span>').join('')
 $('coins').textContent=s.coins;$('fill').style.width=clamp(s.d/c.len*100,0,100)+'%';$('speed').textContent=Math.round(s.speed*3.6)+' km/sa';$('meter').textContent=Math.floor(s.d)+' / '+Math.round(c.len)+' m'
 const p=['shield','turbo','magnet','double','slush','fog','reverse'].find(k=>s[k]>0)
 $('power').textContent=p?rewardNames[p]+' · '+Math.ceil(s[p])+' sn':''
 const next=s.events.find(o=>!o.used&&o.l===Math.round(s.target)&&o.d>s.d&&o.d-s.d<22&&['rock','beam','gap','quiz','bat','slush','fog','reverse'].includes(o.type))
 $('hint').textContent=next?({rock:'Kayadan kaç veya zıpla!',beam:'Eğil veya ray değiştir!',gap:'Kırık ray! Zıpla!',quiz:'? küpünü yakala!',bat:'Yarasadan kaç!',slush:'Çamura dikkat!',fog:'Sisli raydan uzak dur!',reverse:'Mor tuzağa dikkat!'}[next.type]):s.d<26?'◀ ▶ Ray değiştir · ↑ Atla · ↓ Eğil':s.rival?'Köstebeği geç!':'Kristalleri takip et!'
 $('vignette').style.background=s.fog>0?'linear-gradient(#e2d5fd88,#d7bfff22 65%,#1c102b55)':''
}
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
function openQuiz(){
 setMode('quiz');screen('quiz');tune('quiz');answering=false
 if(!questionQueue.length)questionQueue=QUESTIONS.map((_,i)=>i)
 q=QUESTIONS[questionQueue.shift()];$('question').textContent=q[0];$('qfeedback').textContent='Doğru cevapla özel güç kazan!';$('skip').disabled=false
 const opts=[...q[2]];for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
 $('answers').innerHTML='';opts.forEach(([word,emoji])=>{let b=document.createElement('button');b.className='answer';b.dataset.word=word;b.innerHTML=(emoji?'<span class="pic">'+emoji+'</span>':'')+'<span>'+word+'</span>';b.onclick=()=>answer(word);$('answers').append(b)})
}
function answer(word){
 if(mode!=='quiz'||answering)return;record(word);answering=true;$('skip').disabled=true
 const correct=word===q[1],run=roundId
 for(const b of $('answers').children){b.disabled=true;if(b.dataset.word===q[1])b.classList.add('good');else if(b.dataset.word===word)b.classList.add('bad')}
 if(correct){s.correct++;s.coins+=5;tune('good');$('qfeedback').textContent='Harika! +5 kristal ve kalkan kazandın!'}
 else{tune('hit');$('qfeedback').textContent='Doğru cevap '+q[1]+'. Bir sonraki kutuda tekrar dene!'}
 returnTimer=setTimeout(()=>{if(roundId!==run||mode!=='quiz')return;resumeQuiz(correct)},correct?950:1450)
}
function resumeQuiz(correct){if(mode!=='quiz')return;clearTimeout(returnTimer);if(correct){s.shield=8;s.magnet=5}setMode('ready');readyTime=1.05;screen('hud');s.invuln=.9}
function tick(dt){
 if(!s)return
 if(mode==='ready'){readyTime-=dt;$('count').textContent=readyTime>.1?Math.ceil(readyTime):'BAŞLA!';if(readyTime<=-.35){setMode('run');$('count').textContent='';if(!ticks)s.speed=11;message('Haydi Papi!',1.2);speak(480,.18,'triangle',.075,300)}return}
 if(mode!=='run')return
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
 if(Math.floor(a.elapsed*2)!==Math.floor((a.elapsed-dt)*2)&&save.sound){speak(60+Math.random()*18,.075,'triangle',.018,-8);speak(130,.04,'square',.009,-45)}
}
function finish(won){
 if(mode!=='run')return
 setMode(won?'win':'fail');tune(won?'win':'hit')
 $('finishedTitle').textContent='BÖLÜM '+selected+' · '+BIOMES[page].name
 $('verdict').textContent=won?'Papi başardı!':'Vagon durdu!'
 $('total').textContent=s.coins;$('stars').textContent='';$('xp').textContent=$('gold').textContent='…'
 $('ranking').textContent='';screen('result')
 const payload={op:'finish',run,stage:selected,seed:s.seed,controls}
 async function collect(){
  if(busy||!bridge)return
  busy=true;$('goal').textContent='Tur doğrulanıyor…';$('again').disabled=$('mapBack').disabled=true
  try{
   const x=await bridge.call(payload),r=x.receipt
   if(!r)throw Error('Tur doğrulanamadı.')
   sync(x);$('stars').textContent='★'.repeat(r.stars)+'☆'.repeat(3-r.stars);$('xp').textContent='+'+r.xp;$('gold').textContent='+'+r.gold
   $('goal').textContent=(r.stars===3?'Harika bir sürüş!':'Üç yıldız için hasarsız bitir ve '+(16+Math.floor(selected*.45))+' kristal topla.')+(remaining===null?'':' Kalan hak '+remaining)
   $('ranking').replaceChildren()
   for(const [i,o] of x.leaders.entries()){
    let row=document.createElement('div'),l=document.createElement('span'),v=document.createElement('small')
    l.textContent=(i+1)+'. '+(o.me?'Sen':o.name);v.textContent=o.stars+' ★ · '+o.seconds+' sn';row.append(l,v);$('ranking').append(row)
   }
   if(!x.leaders.length)$('ranking').textContent='Henüz bitiren yok.'
   $('again').textContent=remaining===0?'Oyun hakları':won&&selected<50?'Sonraki bölüm':'Tekrar oyna'
   $('again').onclick=()=>{selected=x.selected;page=Math.floor((selected-1)/10);start()}
  }catch(e){$('goal').textContent='Sonuç kaydedilemedi. '+e.message;$('again').textContent='Kaydı tekrar dene';$('again').onclick=collect}
  finally{busy=false;$('again').disabled=$('mapBack').disabled=false}
 }
 collect()
}
function pause(){if(!s||!['run','ready'].includes(mode))return;pausedMode=mode;setMode('paused');screen('modal');$('modalTitle').textContent='Duraklatıldı';$('modalText').textContent='Haritaya dönersen bu tur biter ve hakkın geri verilmez.'}
function resume(){if(mode!=='paused')return;unlock();setMode('ready');readyTime=1.1;screen('hud')}
$('leave').onclick=()=>bridge?.close()
window.dmMadenBack=()=>{if(busy)return;if(mode==='map')bridge?.close();else if(mode==='paused')resume();else if(mode==='limit')$('exit').click();else if(['win','fail'].includes(mode))exit();else if(mode==='quiz'){if(confirm('Tur sona erecek. Haritaya dönmek istiyor musun?'))exit()}else pause()}
function exit(){if(!s||busy)return;roundId++;clearTimeout(returnTimer);renderMap()}
$('sound').onclick=()=>sound(!save.sound);$('mute').onclick=()=>sound(!save.sound);$('prev').onclick=()=>{page--;renderMap()};$('next').onclick=()=>{page++;renderMap()};$('play').onclick=()=>{if(page!==Math.floor((selected-1)/10)){selected=clamp(page*10+1,1,save.unlock);page=Math.floor((selected-1)/10)}start()};$('pause').onclick=pause;$('resume').onclick=resume;$('exit').onclick=exit;$('skip').onclick=()=>{if(!answering&&mode==='quiz'){record('skip');resumeQuiz(false)}};$('mapBack').onclick=exit
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>move(+b.dataset.move));$('jump').onclick=jump;$('tuck').onclick=tuck
let touch=null
game.addEventListener('pointerdown',e=>{if(e.target.closest('button')||!s||!['ready','run'].includes(mode))return;touch={x:e.clientX,y:e.clientY,id:e.pointerId};game.setPointerCapture?.(e.pointerId);unlock()})
game.addEventListener('pointerup',e=>{if(!touch||touch.id!==e.pointerId)return;let dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;if(Math.abs(dx)>Math.abs(dy))move(Math.sign(dx));else dy<0?jump():tuck()})
game.addEventListener('pointercancel',()=>touch=null)
document.addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown',' ','escape','a','d','w','s','p'].includes(k)&&mode!=='map'){e.preventDefault();unlock();if(['arrowleft','a'].includes(k))move(-1);else if(['arrowright','d'].includes(k))move(1);else if(['arrowup','w',' '].includes(k))jump();else if(['arrowdown','s'].includes(k))tuck();else if(mode==='paused')resume();else pause()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(['run','ready'].includes(mode))pause();audio?.suspend().catch(()=>{});touch=null}else if(mode==='quiz'&&save.sound)unlock()})
window.addEventListener('resize',()=>view?.resize())
let lastHud=0
function frame(ms){
 requestAnimationFrame(frame);if(document.hidden)return;const dt=clamp((ms-last)/1000,0,.20);last=ms;now+=dt
 if(!view||!s)return
 acc+=dt;while(acc>=1/60){tick(1/60);acc-=1/60}
 if(s&&(mode==='run'||mode==='ready'||mode==='quiz'||mode==='paused'||mode==='win'||mode==='fail')){if(mode==='run'||mode==='ready'||((mode==='quiz'||mode==='win'||mode==='fail')&&now-lastHud>.1))view.draw(s,now,dt);if(now-lastHud>.1){hud();lastHud=now}}
 if(msgUntil<now)$('message').style.display='none'
}
try{try{view=makeWorld($('world'))}catch{const cv=$('world').cloneNode();$('world').replaceWith(cv);view=makeFallback(cv);game.dataset.renderer='canvas'}view.resize();$('sound').textContent=save.sound?'♫':'♪';$('mute').textContent=save.sound?'Sesi kapat':'Sesi aç';renderMap();if(bridge){window.frameElement.dataset.ready='true';if(remaining===0)limit()}else if(!__TEST__){$('play').disabled=true;$('best').textContent='Diji-Medu oyunlarından aç.';$('leave').onclick=()=>location.replace('../')};$('loading').classList.add('hidden');requestAnimationFrame(frame)}catch(err){$('loading').innerHTML='<b>3D oyun açılamadı</b><small>WebGL destekli bir tarayıcıda tekrar aç.</small>';console.error(err)}
if(__TEST__)window.qa={start:seed=>setup(seed),get:()=>({mode,stage:selected,s,c,ticks,controls}),move,jump,tuck,tick,draw:()=>{view.draw(s,now,.03);hud()},answer,skip:()=>resumeQuiz(false),finish,pause,resume,map:renderMap,select:n=>{selected=n;page=Math.floor((n-1)/10);renderMap()},hold:()=>{document.hidden},view:()=>view}
