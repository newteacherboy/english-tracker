import {battle,spawn,advance,deck} from './engine.js'
const $=id=>document.getElementById(id),ctx=document.querySelector('canvas').getContext('2d')
const demo=null
let classroom=new URLSearchParams(location.search).has('classroom')
const host=classroom?parent.dmSiegeClassroom:window.frameElement
const rpc=host?.dmSiegeRequest
const names=[['Kılıçlı','Okçu','Muhafız'],['Buz şövalyesi','Buz okçusu','Buz devi'],['Alev şövalyesi','Büyücü','Lav devi']]
const colors=['#147afe','#ed3457'], keys=['1234','qwer','asdf','zxcv']
const arenas=['Çam Vadisi','Buz Geçidi','Lav Kalesi']
let b,level,hp,max,units,fx=[],age=0,mode,players=[],state,bank=[],pool=[],stage=1,origin,busy=false,active=false,quiet=false,lastImpact=-500
const online=()=>!classroom&&!demo
const sounds=[null,5,4].map(i=>i?new Audio(i+'.mp3'):null);let audioCtx;
function softChime(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audioCtx??=new A();audioCtx.resume().catch(()=>{});const t=audioCtx.currentTime;[523.25,659.25].forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain(),a=t+i*.045;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(.045,a+.025);g.gain.exponentialRampToValueAtTime(.001,a+.2);o.connect(g).connect(audioCtx.destination);o.start(a);o.stop(a+.21)})}catch{}}
function sound(i){
 if(quiet)return
 if(i===0){softChime();return}
 if(i===2){if(performance.now()-lastImpact<260)return;lastImpact=performance.now()}
 const a=sounds[i];a.volume=[.78,.45,.22][i];a.currentTime=0;a.play().catch(()=>{})
}
$('sound').onclick=()=>{quiet=!quiet;$('sound').textContent=quiet?'Ses kapalı':'Ses açık';if(!quiet)sound(0)}
$('screen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
$('exit').onclick=()=>{if(demo)home();else if(classroom)host?.close();else host?.dmSiegeClose?.()}
document.addEventListener('contextmenu',e=>{if(classroom)e.preventDefault()})
function options(id,rows){$(id).replaceChildren(...rows.map(([v,t])=>new Option(t,v)))}
function loadUnits(){
 const g=+$('grade').value
 const box=$('unit');box.replaceChildren();for(const [,u,t] of bank.filter(a=>a[0]===g)){const b=document.createElement('button');b.type='button';b.dataset.unit=u;b.textContent=u+'. ünite'+(t?' · '+t:'');b.setAttribute('aria-pressed','false');b.onclick=()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));box.append(b)}
}
$('grade').onchange=loadUnits
function collect(rows){
 const groups=new Map()
 for(const r of rows){
  const g=Number(r.sinif??r.class_no),u=Number(r.unite??r.unit_no)
  if(!(g>0&&u>0))continue
  const key=g+'-'+u
  if(!groups.has(key))groups.set(key,[g,u,r.unit_title||r.unit_name||r.extra?.unit_name||'',[]])
  groups.get(key)[3].push([r.ingilizce??r.english,r.turkce??r.turkish])
 }
 return [...groups.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
}
function problem(e){
 $('error').textContent=e.message||'Bağlantı kurulamadı.'
 $('retry').hidden=false
}
$('retry').onclick=()=>active&&online()?sync('finish'):home()
$('demo').hidden=!demo
$('solo').onclick=()=>{classroom=false;home()}
$('class').onclick=()=>{classroom=true;home()}
function full(s){return s.quota!=null&&s.used>=s.quota}
async function home(){
 active=false;busy=false;$('modal').close();$('home').hidden=false;$('game').hidden=true
 $('stage').textContent='';$('error').textContent='';$('retry').hidden=true
 $('label').textContent=(demo?'ÖN İZLEME · ':'')+(classroom?'SINIFTA OYNA':'TEK KİŞİLİK · PAPİ’YE KARŞI')
 $('bonus').textContent=classroom?'TAKIM MÜCADELESİ':'300 XP + 50 ALTIN'
 $('opts').hidden=!classroom;$('start').disabled=true;$('info').textContent='Hazırlanıyor…'
 $('start').textContent='Maçı başlat →';$('start').dataset.ad='false';$('quotaPremium').hidden=true
 try{
  if(classroom){
   if(!bank.length)bank=demo||collect(await host.words())
   if(!bank.length)throw Error('Kelime havuzu yüklenemedi.')
   if(!$('grade').options.length){options('grade',[...new Set(bank.map(r=>r[0]))].map(g=>[g,g+'. sınıf']));loadUnits()}
   $('info').textContent=''
  }else{
   if(!demo&&!rpc)throw Error('Oyunlar menüsünden kişisel hesabınla aç.')
   state=demo?{stage,quota:null}:await rpc({op:'status'})
   stage=state.b?.stage||state.stage
   $('info').textContent='Bölüm '+stage+' · '+arenas[Math.min(2,Math.floor((stage-1)/3))]+' · '+(demo?'Deneme maçı':state.quota==null?'Sınırsız':(state.quota-state.used)+' hak kaldı')
   if(state.run&&!state.result)$('start').textContent='Devam et →'
   else if(!demo&&full(state)){if(state.plan==='free'&&host?.dmSiegeOffer){$('start').textContent='🎬 Reklam İzle · 1 Hak Daha Oyna';$('start').dataset.ad='true';$('quotaPremium').hidden=false;}else{$('start').textContent='Yarın tekrar gel';return}}
  }
  $('start').disabled=false
 }catch(e){problem(e)}
}
$('quotaPremium').onclick=()=>host?.dmSiegePlans?.();
$('start').onclick=async()=>{
 if($('start').dataset.ad==='true'){host?.dmSiegeOffer?.(()=>home());return}
 if(classroom&&!document.fullscreenElement&&!parent.document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});
 if(classroom&&!quiet)softChime();
 $('start').disabled=true;$('error').textContent='';$('retry').hidden=true
 mode=classroom?+$('count').value:1
 try{
  if(online()){
   state=await rpc(state.run&&!state.result?{op:'finish',run:state.run}:{op:'start',run:crypto.randomUUID()})
   b=state.b
  }else{
   const g=classroom?+$('grade').value:stage,selected=classroom?[...$('unit').querySelectorAll('[aria-pressed=true]')].map(b=>+b.dataset.unit):[];
   pool=(demo||bank).filter(a=>a[0]===g&&(!selected.length||selected.includes(a[1]))).flatMap(a=>a[3])
   deck(pool)
   b=battle(classroom?1+3*$('arena').selectedIndex:stage,mode)
  }
  level=b.level;max=b.max;fx=[];origin=performance.now()-b.tick*50
  $('game').hidden=false;$('home').hidden=true
  $('stage').textContent=arenas[level]+' · '+(classroom?$('grade').selectedOptions[0].text+' / '+([...$('unit').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.unit).join(', ')||'Tüm')+' üniteler':'Bölüm '+b.stage)
  $('blue').textContent=classroom?'Mavi':'Sen';$('red').textContent=classroom?'Kırmızı':'Papi'
  $('tip').textContent=['Her doğru cevap bir asker çıkarır.','Buz birlikleri rakiplerini yavaşlatır.','Alev birlikleri çevredeki askerlere de vurur.'][level]
  const c=$('cards');c.className=mode===1?'solo':mode===4?'four':'';c.style.gridTemplateColumns='repeat('+mode+',minmax(0,1fr))';c.replaceChildren()
  players=Array.from({length:mode},(_,i)=>{
   const d=document.createElement('div'),s=Math.floor(i*2/mode)
   d.className='card';d.style.setProperty('--c',s?'#ff8093':'#68d8ff');c.append(d)
   return {d,i,s,score:online()?state.score:0,total:online()?state.total:0,lock:0,cards:[]}
  })
  active=true
  if(online()&&state.result){finish();return}
  players.forEach(ask);sound(0)
 }catch(e){$('start').disabled=false;problem(e)}
}
function ask(p){
 if(!online()&&!p.cards.length)p.cards=deck(pool,!classroom&&b.stage>=7)
 const q=online()?state.question:p.cards.pop()
 if(!q)return
 p.q=q;p.lock=0;p.wrong=false
 p.d.innerHTML='<div class=line><span></span><b></b></div><h2></h2><div class=answers></div>'
 p.d.querySelector('span').textContent=(mode===1?'Sen':'Oyuncu '+(p.i+1))+' · '+p.score+'/'+p.total
 p.d.querySelector('b').textContent='+ '+names[level][p.score%3]
 p.d.querySelector('h2').textContent=q.word
 q.options.forEach((v,j)=>{
  const a=document.createElement('button'),k=document.createElement('span')
  k.textContent=keys[p.i][j].toUpperCase();a.append(k,v)
  a.onclick=()=>answer(p,j)
  a.onpointerdown=e=>{if(e.pointerType==='touch'){e.preventDefault();answer(p,j)}}
  p.d.querySelector('.answers').append(a)
 })
}
function feedback(p,j,key){
 const bs=p.d.querySelectorAll('button')
 bs[key].className='ok';p.wrong=j!==key
 if(p.wrong)bs[j].className='bad'
 p.d.querySelector('b').textContent=p.wrong?'2 sn bekle':'✓ '+names[level][(p.score-1)%3]
 sound(+p.wrong)
}
async function sync(op,pick){
 if(busy||!active)return
 busy=true
 const rev=state.rev,p=players[0]
 try{
  const next=await rpc({op,run:state.run,rev,pick})
  if(!active)return
  $('error').textContent='';$('retry').hidden=true
  state=next;b=state.b;origin=performance.now()-state.tick*50
  p.score=state.score;p.total=state.total
  if(state.result){finish();return}
  if(state.last?.rev===rev&&state.rev!==rev){
   feedback(p,state.last.pick,state.last.key);p.lock=state.lock
  }else if(!p.lock)ask(p)
 }catch(e){problem(e)}
 finally{busy=false}
}
function answer(p,j){
 if(!active||p.lock||b.done||performance.now()-origin>=90000)return
 if(online()){sync('answer',j);return}
 p.total++
 if(j===p.q.key)spawn(b,p.s,p.score++%3)
 feedback(p,j,p.q.key)
 p.lock=b.tick+(p.wrong?40:14)
}
document.onkeydown=e=>{
 if(!active||e.repeat||e.altKey||e.ctrlKey)return
 players.forEach(p=>{const j=keys[p.i].indexOf(e.key.toLowerCase());if(j>=0)answer(p,j)})
}
function finish(){
 active=false
 const win=b.hp[0]>b.hp[1],tie=b.hp[0]===b.hp[1]
 $('crest').textContent=tie?'⚖️':win||classroom?'🏆':'🛡️'
 $('reason').textContent=(Math.min(...b.hp)===0?'KALE YIKILDI':'SÜRE DOLDU')+' · '+Math.ceil(b.tick/20)+' SN'
 $('result').textContent=tie?'Berabere!':classroom?(win?'Mavi':'Kırmızı')+' takım kazandı!':win?'Zafer senin!':'Papi kazandı!'
 $('stats').innerHTML='<div class=summary><div style="color:#6cdfff">'+b.hp[0]+'<small>MAVİ KALE</small></div><div style="color:#ff8e9d">'+b.hp[1]+'<small>KIRMIZI KALE</small></div></div>'+players.map(p=>'<div class=line><span>'+(classroom?'Oyuncu '+(p.i+1):'Sonucun')+'</span><span>'+p.score+' doğru · '+(p.total-p.score)+' yanlış</span></div>').join('')
 $('prize').textContent=win&&!classroom?(demo?'Deneme ödülü':'Hesabına eklendi')+' · +300 XP · +50 altın':''
 if(!classroom)stage=demo?Math.min(10,stage+Number(win)):state.stage
 const blocked=online()&&full(state)
 const ad=blocked&&state.plan==='free'&&!!host?.dmSiegeOffer;$('go').disabled=blocked&&!ad;$('go').dataset.ad=String(ad);$('resultPremium').hidden=!ad;$('go').textContent=ad?'🎬 Reklam İzle · 1 Hak Daha Oyna':blocked?'Bugünkü hakların bitti':win&&!classroom&&b.stage<10?'Sonraki bölüm →':'Tekrar oyna'
 $('modal').showModal()
}
$('back').onclick=home;$('modal').oncancel=e=>{e.preventDefault();home()}
$('resultPremium').onclick=()=>host?.dmSiegePlans?.();
$('go').onclick=async()=>{if($('go').dataset.ad==='true'){host?.dmSiegeOffer?.(()=>home());return}await home();if(!$('start').disabled)$('start').click()}
let last=performance.now()
function loop(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(active){
  advance(b,Math.floor((now-origin)/50),f=>{fx.push(f);sound(2)})
  hp=b.hp;units=b.units
  draw(dt)
  hp.forEach((v,i)=>{$('h'+i).textContent=v;$('e'+i).style.width=v/max*100+'%'})
  const seconds=Math.ceil((1800-b.tick)/20)
  $('clock').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  for(const p of players)if(p.lock){
   if(b.tick>=p.lock)ask(p)
   else if(p.wrong)p.d.querySelector('b').textContent=Math.ceil((p.lock-b.tick)/20)+' sn bekle'
  }
  if(b.done){
   if(!online())finish()
   else if(!busy&&$('retry').hidden)sync('finish')
  }
 }
 requestAnimationFrame(loop)
}
const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},poly=(c,...a)=>{ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);ctx.closePath();ctx.fill()},oval=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill()}
function block(x,y,w,h,c,s='#0003',top='#fff5',d=8){rect(x,y,w,h,c);poly(c,x,y,x+d,y-d,x+w+d,y-d,x+w,y);poly(top,x,y,x+d,y-d,x+w+d,y-d,x+w,y);poly(c,x+w,y,x+w+d,y-d,x+w+d,y+h-d,x+w,y+h);poly(s,x+w,y,x+w+d,y-d,x+w+d,y+h-d,x+w,y+h)}
function scene(){
let l=level,g=ctx.createLinearGradient(0,0,0,260);g.addColorStop(0,['#48b9f7','#677fd2','#662560'][l]);g.addColorStop(1,['#fff7ca','#ffebfa','#ffad57'][l]);rect(0,0,1200,420,g)
oval(770,111,51,51,'#fff9b944');oval(770,111,37,37,'#fff6b5')
for(let i=0;i<8;i++){let x=(i*287+age*6)%1400-120,y=62+i*57%85;rect(x,y,120,13,'#fff9');rect(x+29,y-15,66,15,'#fff9')}
for(let i=0;i<12;i++){let x=i*119-40,y=80+i*73%94;poly(['#7fbfc6','#98aedb','#aa5062'][l],x-162,253,x,y,x+178,253);poly('#2a36633b',x, y,x+178,253,x+18,253);poly('#fffc',x-44,y+47,x,y,x+52,y+50,x+16,y+36,x,y+52,x-15,y+37)}
let grass=['#92d452','#deffff','#885467'][l],dark=['#386c49','#679ec8','#432d51'][l]
rect(0,215,1200,205,dark);rect(0,234,1200,186,grass)
for(let i=0;i<45;i++){let x=i*137%1220,y=213+i*39%59;tree(x,y,.4+i%6*.11)}
poly(l==2?'#ff692d':'#32bbde',568,234,630,234,726,420,465,420)
for(let i=0;i<28;i++){let y=234+i*7;rect(590+Math.sin(i*77+age)*(.5*(y-234)+20),y,20,3,'#fffa')}
rect(0,282,1200,69,['#d8ac68','#a3c9ea','#593e55'][l]);rect(0,285,1200,56,['#f3d791','#c6e7ff','#ba7566'][l])
for(let i=0;i<90;i++)rect(i*173%1200,288+i*13%51,7+i%16,4,'#53383718')
for(let i=0;i<10;i++)block(478+i*24,281,22,67,'#bd7946','#693821','#ffd88d',5)
for(let x of [475,706])for(let y of [270,333])block(x,y,16,31,'#794732')
for(let i=0;i<55;i++){let x=i*83%1200,y=365+i*19%55;if(x>440&&x<746)continue;oval(x,y,14,4,'#152d491f');if(i%7==0)tree(x,y+20,1.1);else if(i%3==0)block(x,y-10,18,11,'#8994a8');else{rect(x,y-6,4,9,dark);rect(x-3,y-9,9,6,i%2?'#fff':'#ffbd32')}}
}
function tree(x,y,k){ctx.save();ctx.translate(x,y);ctx.scale(k,k);rect(-5,-20,10,21,'#694336');for(let j=0;j<3;j++){let w=30-j*6,b=-12-j*20;poly(['#18835d','#5595b2','#743152'][level],-w,b,0,b-45,w,b);poly('#10274044',0,b-45,w,b,0,b);poly(level==1?'#fff':'#efff9744',-w,b,0,b-45,-6,b)}ctx.restore()}
function castle(s){
ctx.save();ctx.translate(s?1070:130,311);if(s)ctx.scale(-1,1)
oval(0,0,115,22,'#11234744')
let c=colors[s],stone=['#ffe2a9','#caefff','#87809f'][level],shade=['#bc8156','#749acf','#4c4566'][level]
if(!hp[s]){for(let i=0;i<14;i++)block(i*13-90,-i*17%35,22,19,stone,shade);ctx.restore();return}
function tower(x,y,w,h,roof){
block(x,y,w,h,stone,shade,'#fff7',13)
for(let j=1;j<h/16;j++){rect(x,y+j*16,w,2,'#0001');rect(x+(j%2?9:26),y+j*16-14,2,14,'#0001')}
block(x-4,y-6,w+8,14,shade);block(x-4,y-13,w+8,13,stone,shade)
if(roof){poly(c,x-10,y-13,x+w/2,y-64,x+w+12,y-13);poly('#12204255',x+w/2,y-64,x+w+12,y-13,x+w*.62,y-13)}
else for(let j=0;j<3;j++)block(x-4+j*(w-6)/2,y-26,14,14,stone,shade)
rect(x+w/2-5,y+15,10,24,'#33304a')}
let y=-122-level*12
rect(0,y-85,5,87,'#493753');let f=Math.sin(age*4)*5;poly(c,4,y-85,61,y-81+f,46,y-66,61,y-52+f,4,y-55);poly('#ffffbc',22,y-78,31,y-69,22,y-61,13,y-69)
tower(-35,y,70,-y-15,level==2);block(-77,-69,152,67,stone,shade)
for(let x of [-86,40])tower(x,-86-level*5,42,86+level*5,level>0)
oval(0,-38,24,23,'#493044');rect(-24,-38,48,39,'#493044');for(let i=-18;i<=18;i+=9)rect(i,-44,4,42,'#785042')
poly(c,-18,-96,18,-96,18,-75,0,-63,-18,-75);poly('#ffe67b',0,-94,9,-83,0,-73,-9,-83)
if(hp[s]<max*.5)poly('#43334b',-74,-49,-57,-30,-65,-25,-49,-9,-59,-26,-51,-31)
ctx.restore()}
function knight(u){
let {x,y,s,k}=u,c=colors[s],a=['#c2d6e6','#79f7ff','#ffb341'][level],bob=u.walk?Math.sin(age*17+x*.02)*4:0
ctx.save();ctx.translate(x,y);oval(0,1,23,6,'#20345544');let z=[1,.91,1.34][k];ctx.scale(s?-z:z,z);ctx.translate(0,-Math.abs(bob))
rect(-12,-14,10,14+bob,'#30304c');rect(4,-14,10,14-bob,'#30304c');poly(c,-9,-34,-25,-13+bob,-8,-9);block(-13,-31,26,18,c)
block(-15,-52,30,23,u.hit>0?'white':k==1?c:a,'#455176','#fff9',5);rect(-6,-44,22,10,'#1b233e');rect(0,-42,3,5,'white');rect(10,-42,3,5,'white')
if(k==1)poly(c,-17,-50,-6,-70,17,-50);else block(-7,-60,10,9,c)
if(level)for(let i of [-1,1])poly(a,i*9,-51,i*19,-68,i*18,-46)
ctx.save();ctx.translate(17,-21);ctx.rotate(u.cd>12?1.05:.25)
if(k==1){rect(2,-29,4,39,'#673622');if(level==2)oval(4,-28,9,9,'#ffba38');else{ctx.strokeStyle='#843b18';ctx.lineWidth=4;ctx.beginPath();ctx.arc(-3,-9,20,-1.3,1.3);ctx.stroke()}}
else{block(0,-29,6,33,a,'#7982a6','#fff',3);rect(-6,-7,19,5,'#ffc538');if(k==2)block(-9,-32,25,17,a)}
ctx.restore();block(-18,-29,18,20,c,'#263854','#fff8',3);rect(-11,-25,4,12,'#ffe49c')
rect(-16,-77,34,5,'#17223e');rect(-15,-76,32*u.h/u.life,3,u.slow>0?'cyan':'#8aff63');ctx.restore()}

function draw(dt){
 age+=dt
 fx=fx.filter(f=>(f.life-=dt)>0)
 scene();castle(0);castle(1)
 for(const u of units.slice().sort((a,b)=>a.y-b.y))knight(u)
for(let f of fx){let t=Math.min(1,(.35-f.life)*5),x=f.x+(f.X-f.x)*t,y=f.y+(f.Y-f.y)*t-45*Math.sin(t*3.14);oval(x,y,9,9,'#ffac31');oval(x,y,5,5,'white');if(t==1)for(let j=0;j<9;j++)rect(x+Math.cos(j*7)*30,y+Math.sin(j*7)*30,7,7,'#fff498')}
}
home();requestAnimationFrame(loop)
