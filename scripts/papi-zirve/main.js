import {clamp} from './art.js'
import {view} from './view.js'
import {layout,worlds} from './course.js'
import {newRun,canPush,award,drive,tickCode,TICK} from '../../supabase/functions/papi-zirve/engine.js'
import {sound,volume,unlock,ambience} from './sound.js'
import {plans,prizes,rights,accept} from './ledger.js'
const $=id=>document.getElementById(id),on=(id,f)=>$(id).onclick=f,icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>'
const vis=(id,b)=>$(id).classList.toggle('off',!b)
const note=(id,txt)=>{if($(id).textContent!==String(txt))$(id).textContent=txt}
const svgStars=ar=>ar.map(ok=>'<svg class="'+(ok?'':'empty')+'"><use href="#star"/></svg>').join('')
const pad=n=>('0'+n).slice(-2)
const fmt=n=>n.toFixed(1).replace('.',',')
const gear=[
 ['Kiraz kırmızısı',0,'ski',0xf31935],['Buz kayakları',25,'ski',0x13cbff],['Altın kayaklar',45,'ski',0xffbf0e],
 ['Kırmızı atkı',0,'scarf',0xe92235],['Mor atkı',12,'scarf',0x7d34fd],['Limon atkı',18,'scarf',0xffae05],
 ['Kar izi',0,'trail',0xffffff],['Yıldız izi',30,'trail',0xffbb24]
]
let offerIn=0,waiting=false,ticket=null,trace=[],accum=0,dayTimer
const host=window.frameElement?.zirve
const save={plan:'free',remaining:0,day:'',league:0,n:1,wallet:0,bests:{},sound:window.frameElement?.dataset.sound!=='off',owned:[0,3,6],ski:0,scarf:3,trail:6}
function sync(data){
 accept(save,data)
 save.owned=gear.map((g,id)=>save.wallet>=g[1]?id:-1).filter(id=>id>=0)
 try{
  const pref=JSON.parse(localStorage.getItem('dm.zirve.outfit')||'{}')
  for(const k of ['ski','scarf','trail'])if(save.owned.includes(pref[k])&&gear[pref[k]][2]===k)save[k]=pref[k]
 }catch{}
 clearTimeout(dayTimer)
 const until=Date.parse(data.day+'T00:00:00+03:00')+86400000-Date.parse(data.serverNow)
 if(until>0&&until<=86401000)dayTimer=setTimeout(recheck,until+1100)
}
function store(){
 try{const {ski,scarf,trail}=save;localStorage.setItem('dm.zirve.outfit',JSON.stringify({ski,scarf,trail}))}catch{}
}
async function recheck(){
 if(!host||waiting||!['map','win','fail'].includes(mode))return
 try{
  const lastTicket=ticket,reply=await host.call({op:'status'})
  if(waiting||ticket!==lastTicket||!['map','win','fail'].includes(mode))return
  if(reply.code==='early'){host.close();return}
  sync(reply);refreshBalance()
  if(mode!=='map')labelAction()
  if(dialog==='limit'&&rights(save)>0)closeBox()
 }catch{}
}
function newId(){
 if(crypto.randomUUID)return crypto.randomUUID()
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 bytes[6]=bytes[6]&15|64;bytes[8]=bytes[8]&63|128
 return Array.from(bytes,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('')
}

const labels={key:'Anahtar',mitten:'Eldiven',mug:'Kupa',hat:'Bere',gift:'Hediye',tree:'Çam',bell:'Çan',star:'Yıldız',snowman:'Kardan adam',carrot:'Havuç'}
let s=null,selected=clamp(save.n|0,1,50),mode='map',dialog='',idx=0,view3,finished=false
let msgUntil=0,last=0,answerDelay=0,returnTime=0,qaHold=false,frameCount=0,totalTime=0
const input={dir:0,hold:false,left:false,right:false,jump:false,duck:false,push:false}
let pointer=null,pressed=false
function clearInput(){pointer=null;pressed=false;Object.assign(input,{dir:0,hold:false,left:false,right:false,jump:false,duck:false,push:false})}
function show(m){
 mode=m;$('game').dataset.mode=m
 vis('home',m==='map');vis('hud',m==='ready'||m==='run')
 vis('quiz',m==='quiz');vis('results',m==='win'||m==='fail')
 if(m!=='run')clearInput()
 if(m!=='run')ambience(s,false)
}
function applyGear(){view3.outfit([gear[save.ski][3],gear[save.scarf][3]]);if(s)s.trail=save.trail===7}
function audioLabels(){
 volume(save.sound)
 document.querySelectorAll('.audio').forEach(el=>{el.innerHTML=icon(save.sound?'sound':'muted');el.title=save.sound?'Sesi kapat':'Sesi aç';el.setAttribute('aria-label',el.title);el.onclick=()=>{save.sound=!save.sound;audioLabels();sound('tap');store()}})
}
function map(n=selected){
 offerIn=0;closeBox();show('map');clearInput();view3.clear()
 select(n);audioLabels();applyGear()
}
function select(n){
 selected=clamp(n,1,50);idx=Math.floor((selected-1)/5)
 let l=layout(selected),start=idx*5+1
 $('world').textContent=worlds[l.world]
 $('mapart').style.filter=['none','hue-rotate(-13deg) saturate(.91)','hue-rotate(-5deg) brightness(.83)','brightness(.61) hue-rotate(24deg)','grayscale(.43) brightness(.89)'][l.world]
 $('range').textContent=pad(start)+' – '+pad(start+4)+' / 50'
 $('prev').disabled=idx===0;$('nextPage').disabled=idx===9
 refreshBalance()
 note('challenge',l.boss?'Çığdan kaç':l.rival&&l.bear?'Ayı ve tilki':l.bear?'Ayı peşinde':l.rival?'Tilki yarışı':'Serbest iniş')
 const coords=[[62,60.8],[24.8,47.7],[69.6,37.6],[33,27.8],[70.8,18.4]]
 $('nodes').innerHTML=coords.map(([x,y],i)=>{
 const j=start+i,record=save.bests[j]
 return '<button data-level="'+j+'" aria-label="'+j+'. bölüm, '+layout(j).name+'" style="left:'+x+'%;top:'+y+'%" class="node '+(j===selected?'selected':'')+'">'+j+'<div class="badges">'+(record?svgStars(record.stars):'')+'</div></button>'
 }).join('')
 note('levelLabel','BÖLÜM '+pad(selected)+'   •   '+l.len+' m')
 note('levelName',l.name)
 let record=save.bests[n]
 note('record',record?'En iyi süre '+fmt(record.time)+' sn':l.boss?'Çığı geride bırak!':l.goal+' jeton topla, can kaybetme')
}
function brief(v){return v<10000?String(v):v<1000000?Math.floor(v/1000)+' B':Math.floor(v/1000000)+' M'}
function refreshBalance(){
 const count=rights(save),name=plans[save.plan].name
 $('plans').innerHTML='<span>'+name+'</span> '+(count===Infinity?'∞':count+'/'+plans[save.plan].limit)+' '+icon('next')
 $('wallet').lastElementChild.innerHTML=brief(save.wallet)+' <i></i> '+brief(save.league)+' XP'
 if(mode==='map')$('playNow').innerHTML=count?icon('play')+'Oyna':'Haklar'
}
function plansPanel(){
 const n=rights(save)
 modal('plans','<small>OYUN HAKLARIM</small><h2>'+plans[save.plan].name+'</h2><p class="center">'+(n===Infinity?'Sınırsız oynayabilirsin.':'Bugün '+n+' hakkın kaldı. Haklar gece yarısı yenilenir.')+'</p><p class="center">Free günde 1, Pro günde 3 oyun hakkı verir. Premium Pro ile sınırsız oynayabilirsin.</p><p class="center">Her yeni bölüm ve tekrar bir hak kullanır.</p>'+(n===Infinity?'':'<button class="primary" id="packages">Paketleri gör</button>')+'<div><button class="chip dark" id="points">Ödül tablosu</button></div>')
 if($('packages'))on('packages',host.plans)
 on('points',()=>prizePanel(true))
}
function offer(){
 if(dialog==='limit'||waiting)return
 if(rights(save)>0){refreshBalance();return}
 offerIn=0;view3.clear()
 modal('limit','<div class="promoSky"><i>✦</i><i>✦</i><i>✦</i></div><div id="promoBody"><small>'+plans[save.plan].name+'  •  HAKLARIN 00.00’DA YENİLENİR</small><h2>Bugünkü hakların bitti!</h2><p>Papi yarın yine pistte seni bekliyor.</p><div class="upgrade"><strong>Sınırsız oynamak için<br>hemen Premium Pro ol!</strong><button id="packages" class="primary">Paketleri gör '+icon('next')+'</button></div><button id="later">'+(mode==='map'?'Haritaya dön':'Sonuca dön')+'</button></div>')
 $('game').classList.add('promotion')
 on('packages',host.plans);on('later',closeBox)
}

function prizePanel(back=false){
 modal('prizes','<small>ÖDÜL TABLOSU</small><h2>Pist ödülleri</h2><div class="giftrows">'+prizes.slice(1).map((v,i)=>'<div><span>'+svgStars(Array(i+1).fill(true))+'</span><b>'+v.xp+' XP</b><strong>'+icon('coin')+' '+v.gold+'</strong></div>').join('')+'</div><p>Finişe varınca bir yıldız kazanırsın. Jeton hedefini tutturursan ve can kaybetmezsen birer yıldız daha alırsın.</p><p>Bu oyunda kazandığın toplam '+save.league+' XP ve '+save.wallet+' altın.</p><small>XP ve altın hesabına eklenir. Lig sıralaması için günlük puan sınırları geçerlidir.</small><button class="primary" id="pointsReturn">'+(back?'Planlara dön':'Tamam')+'</button>')
 on('pointsReturn',back?plansPanel:closeBox)
}

function labelAction(){
 const ok=mode==='win',lastStage=ok&&selected===50
 const locked=rights(save)<=0&&!lastStage
 $('advance').innerHTML=locked?'Premium Pro':ok?(lastStage?'Harita':'Devam')+icon('next'):'Tekrar oyna'
 $('advance').classList.toggle('upgradeButton',locked)
 vis('replay',ok&&!locked)
}
async function start(n=selected,run=newId()){
 if(waiting)return
 if(rights(save)<=0){
  if(['run','ready'].includes(mode))map(selected)
  offer();return
 }
 waiting=true;offerIn=0
 modal('starting','<h2>Pist hazırlanıyor…</h2><p class="center">Bölüm '+pad(n)+'</p>')
 $('dismiss').hidden=true
 try{
  const response=await host.call({op:'start',stage:n,run})
  if(response.code==='early'){host.close();return}
  if(response.code==='limit'){
   save.remaining=0;save.plan=response.plan
   waiting=false;map(selected);offer();return
  }
  if(response.run!==run||!response.seed)throw Error('Tur başlatılamadı.')
  sync(response)
  const level=layout(n,response.seed),next=newRun(level)
  view3.level(level)
  ticket={run,stage:n,seed:response.seed};trace=[];accum=0
  closeBox();selected=n;s=next
  show('ready');clearInput();applyGear()
  note('message','');note('tip','');note('count','');s.count=2.35;s.index=10;msgUntil=-1;finished=false;returnTime=0
  hud(true);frameCount=0;totalTime=0
 }catch{
  map(selected)
  modal('network','<h2>Piste bağlanılamadı</h2><p class="center">Aynı turu ek hak harcamadan yeniden başlatmayı dene.</p><button id="sameRun" class="primary">Tekrar dene</button>')
  on('sameRun',()=>start(n,run))
 }finally{waiting=false}
}

function leave(retry){
 const remain=rights(save)
 modal('exit','<h2>'+(retry?'Baştan başla?':'Pistten ayrıl?')+'</h2><p class="center">Bu tur sona erecek.'+(remain===Infinity?'':' Kullandığın oyun hakkı geri gelmeyecek.')+(retry&&remain!==Infinity?(remain>0?' Yeni tur bir hak kullanacak.':' Bugünkü hakların tükendi.'):'')+'</p><button class="primary" id="stay">Kaymaya devam et</button><button class="chip dark" id="quit">'+(retry&&remain?'Yeniden başla':'Haritaya dön')+'</button>')
 on('stay',resume);on('quit',()=>{if(retry&&remain)start();else{map();if(!remain)offer()}})
}

function closeBox(){game.classList.remove('promotion');dialog='';vis('dialog',false);$('box').innerHTML='';last=performance.now();clearInput()}
function modal(id,html){
 dialog=id;vis('dialog',true);clearInput();ambience(s,false)
 $('box').innerHTML='<button class="round dark" aria-label="Kapat" id="dismiss">'+icon('close')+'</button>'+html
 on('dismiss',()=>id==='guide'&&['run','ready'].includes(mode)?pause():resume())
}
function resume(){
 const re=!!dialog&&mode==='run';closeBox()
 if(re){returnTime=1.3;note('count','Hazır!');note('tip','')}
}
function guide(){
 modal('guide','<h2>Nasıl oynanır?</h2><p><b>Dönüş</b> • Parmağını pistte sağa sola sürükle. Bilgisayarda ok tuşlarını kullan.</p><p><b>Zıpla</b> • Yukarı kaydır veya boşluğa bas. Havada basılı tutarsan Papi kanatlarını açar.</p><p><b>Eğil</b> • Kırmızı bariyerin altından geçmek için aşağı kaydır veya ↓ tuşuna bas.</p><p><b>Altın kutu</b> • İstersen ? kutusuna gir. İngilizce soruyu çözerek bir güç kazan. Yanlış cevap can götürmez.</p><p><b>Tilki ve ayı</b> • Tilki yanına gelince ona doğru kay, İt! düğmesine veya F tuşuna bas. Jeton topladıkça ayıdan uzaklaşırsın.</p><p><b>Pistte</b> • Yeşil ×2 çift jeton verir. Kalp can, yıldırım hız, kalkan koruma sağlar. Mor tuzaklardan kaç. Kartopunun üzerinden atla.</p><p><b>Üç yıldız</b> • Finişe var, jeton hedefine ulaş, hiç can kaybetme. Son canın biterse tur sona erer.</p><p>Her yeni pist veya tekrar bir oyun hakkı kullanır.</p><button class="primary" id="got">Anladım</button>')
 on('got',()=>['run','ready'].includes(mode)?pause():closeBox())
}
function pause(){
 if(!['ready','run'].includes(mode))return
 modal('pause','<small>BÖLÜM '+pad(selected)+'</small><h2>'+s.l.name+'</h2><p style="text-align:center">Hedefin '+s.l.goal+' jeton toplamak ve can kaybetmeden finişe ulaşmak.</p><button class="primary" id="continue">'+icon('play')+'Devam et</button><div class="row"><button class="round dark" id="backmap" aria-label="Harita">'+icon('map')+'</button><button class="round dark" id="again" aria-label="Yeniden başla">'+icon('retry')+'</button><button class="round dark audio"></button><button class="round dark" id="help" aria-label="Nasıl oynanır">?</button></div>')
 on('backmap',()=>leave(false));on('again',()=>leave(true));on('continue',resume);on('help',guide);audioLabels()
}
function shop(info=''){
 modal('shop','<h2>Ekipman</h2><div class="row">'+icon('coin')+' '+save.wallet+' altın</div><div id="equipment">'+gear.map(([name,price,type,c],j)=>'<button data-equip="'+j+'" class="'+(save[type]===j?'worn':'')+'"><i style="background:#'+c.toString(16).padStart(6,'0')+'"></i>'+name+'<small>'+(save[type]===j?'Takılı':save.owned.includes(j)?'Kullan':icon('coin')+price+' altın')+'</small></button>').join('')+'</div><p style="text-align:center;margin-bottom:0">'+(info||'Bu oyunda altın kazandıkça ekipman açılır. Hesabından altın düşmez.')+'</p>')
 $('equipment').onclick=e=>{
 let b=e.target.closest('button[data-equip]');if(!b)return
 let id=+b.dataset.equip,[name,cost,type]=gear[id]
 if(!save.owned.includes(id)){
 if(save.wallet<cost){shop((cost-save.wallet)+' altın daha topla.');return}
 return
 }
 save[type]=id;applyGear();store();select(selected);shop(name+' seçildi.')
 }
}
function msg(text,sec=1.7){
 note('message',text);msgUntil=s.elapsed+sec
 $('message').animate([{opacity:0,transform:'scale(.87)'},{opacity:1,transform:'scale(1)'}],{duration:177})
}
function hud(force=false){
 let l=s.l
 if(force||s.lastLife!==s.life){
 $('lives').innerHTML=[0,1,2].map(i=>'<svg class="'+(i>=s.life?'empty':'')+'"><use href="#heart"/></svg>').join('')
 s.lastLife=s.life
 }
 let score=$('score').lastElementChild
 let count=s.coins>=l.goal?s.coins+' ✓':s.coins+'/'+l.goal
 if(score.textContent!==count)score.textContent=count
 if(s.lastSpeed!==Math.round(s.speed*3.6)||force){
 s.lastSpeed=Math.round(s.speed*3.6);$('speed').innerHTML=s.lastSpeed+' <small>km/sa</small>'
 }
 $('fill').style.width=(s.d/l.len*100)+'%'
 note('distance',Math.floor(s.d)+' / '+l.len+' m')
 let power=s.slush>0?'Yavaşladın '+Math.ceil(s.slush):s.slick>0?'Kaygan '+Math.ceil(s.slick):s.double>0?'Çift jeton '+Math.ceil(s.double):s.tunnel&&s.d<s.tunnel+39?'Buz geçidi':s.flight>0?'Uzun uçuş '+Math.ceil(s.flight):s.mag>0?'Mıknatıs '+Math.ceil(s.mag):s.shield>0?'Kalkan '+Math.ceil(s.shield):s.turbo>0?'Turbo '+Math.ceil(s.turbo):l.boss?'Çığ '+Math.max(0,Math.round(35*s.gap))+' m':l.bear?'Ayı '+Math.max(1,Math.ceil(15*s.bearGap))+' m':''
 note('bonus',power)
 vis('danger',l.boss||l.bear);if(l.boss||l.bear){
 const value=Math.max(0,l.bear?s.bearGap:s.gap),bar=$('danger').firstElementChild
 bar.style.width=value*100+'%';bar.style.background=value<.34?'#ff383e':value<.63?'#ffbc27':'#0cd9be'
 }
 vis('push',mode==='run'&&canPush(s)&&returnTime<=0)
 if(s.elapsed>msgUntil)note('message','')
 let hint=''
 if(mode==='run'&&returnTime<=0){
 let next=l.items.find(it=>it.d>s.d&&it.d-s.d<21&&!it.used&&['bar','log','ramp','bonus','roller','slush','slick'].includes(it.type))
 if((l.boss||l.bear)&&s.elapsed<2.66)hint='Hızını koru!'
 else if(canPush(s))hint='Tilki yanında. Şimdi it!'
 else if(l.bear&&s.bearGap<.23)hint='Jeton topla, ayıdan uzaklaş!'
 else if(l.boss&&s.gap<.23)hint='Jeton topla, çığdan uzaklaş!'
 else if(s.air&&s.glide<.33)hint='Süzülmek için basılı tut'
 else if(next){
 hint=next.type==='roller'?'Kartopunun üzerinden atla':next.type==='slush'||next.type==='slick'?'Mor tuzaktan kaç':next.type==='bonus'?'? kutusuyla güç kazan':next.type==='ramp'?'Mavi rampadan atla':next.type==='bar'?'Eğilmek için aşağı kaydır':'Zıplamak için yukarı kaydır'
 }else if(s.elapsed<3.44&&selected<=2)hint='Yön vermek için sağa sola sürükle'
 }
 note('tip',hint)
}
function openQuiz(){
 show('quiz');answerDelay=0;let q=s.quest;view3.quiz(q)
 $('prompt').innerHTML='<small>BONUS SORU</small>'+q.text
 $('opts').innerHTML=q.ids.map((k,i)=>'<button aria-label="'+labels[k]+'" data-id="'+k+'"><span>'+['A','B','C'][i]+'</span></button>').join('')
 note('feedback','');vis('skip',true)
}
function answer(id){
 if(mode!=='quiz'||s.quest.selected!==null)return
 trace.push(id==='skip'?-4:-1-s.quest.ids.indexOf(id))
 if(id==='skip'){resumeSki();return}
 let q=s.quest;q.selected=id
 let right=id===q.answer
 if(right){award(s);sound('right');view3.burst('right')}
 else sound('miss')
 note('feedback',right?'Doğru! '+q.label:'Doğrusu '+q.answer+' • '+labels[q.answer])
 for(let btn of $('opts').children){
  btn.disabled=true
  if(btn.dataset.id===q.answer)btn.classList.add('yes')
  else if(btn.dataset.id===id)btn.classList.add('no')
  btn.querySelector('span').textContent=labels[btn.dataset.id]
 }
 vis('skip',false);answerDelay=right?1.61:2.13
}
function resumeSki(){
 s.quest=null;show('run');s.inv=Math.max(1,s.inv);clearInput();returnTime=.86;note('count','Hazır!');last=performance.now()
}
function leaderboard(entries){
 const host=$('topFive')
 host.replaceChildren()
 const head=document.createElement('div');head.className='lbhead'
 head.innerHTML='<b>Bölümün ilk 5’i</b><small>Yıldız · Süre</small>'
 host.append(head)
 if(!entries?.length){
  const empty=document.createElement('span')
  empty.textContent='Bu pistte henüz finişe ulaşan yok.'
  host.append(empty);return
 }
 entries.slice(0,5).forEach((e,i)=>{
  const row=document.createElement('div')
  row.className='lbrow'+(e.me?' myrun':'')
  const rank=document.createElement('b');rank.textContent=String(i+1)
  const name=document.createElement('span');name.textContent=e.me?'Sen · '+e.name:e.name
  const icons=document.createElement('span');icons.innerHTML=svgStars([1,2,3].map(k=>k<=e.stars))
  icons.setAttribute('aria-label',e.stars+' yıldız')
  const time=document.createElement('small');time.textContent=Number(e.seconds).toFixed(2).replace('.',',')+' sn'
  row.append(rank,name,icons,time);host.append(row)
 })
}
function result(win){
 if(finished)return
 finished=true;show(win?'win':'fail')
 const l=s.l
 note('verdict',win?(l.boss?'Zirve senin!':'Pist tamam!'):(s.bearCaught?'Ayı yakaladı!':s.hitBySnow?'Çığ yakaladı!':'Canın bitti!'))
 $('wonStars').innerHTML=win?svgStars(Array(3).fill(false)):''
 note('rname',pad(l.n)+'  •  '+l.name)
 $('rsummary').innerHTML='<span>'+s.coins+' jeton</span>'+icon('flag')+'<span>'+Math.floor(s.d)+' m</span>'+fmt(s.elapsed)+' sn'
 $('earnings').classList.toggle('lost',!win)
 view3.clear();if(win)view3.burst('win')
 void settle()
}
async function settle(){
 if(waiting)return
 waiting=true
 vis('resultnav',false)
 note('earnings','Sonuç kaydediliyor…');note('prize','');note('topFive','Sıralama yükleniyor…')
 try{
  const response=await host.call({op:'finish',...ticket,controls:trace})
  const r=response.receipt
  if(!r||r.run!==ticket.run||r.won!==(mode==='win'))throw Error()
  sync(response)
  $('wonStars').innerHTML=r.won?svgStars([1,2,3].map(k=>k<=r.stars)):''
  $('earnings').innerHTML=r.won?'<span>+'+r.xp+' XP</span><span>'+icon('coin')+' +'+r.gold+' altın</span>':'0 XP · 0 altın'
  const extra=r.won?r.stars===3?'Kusursuz iniş!':s.coins<s.l.goal?'Bir yıldız için '+s.l.goal+' jetona ulaş.':'Son yıldız için hiç can kaybetme.':s.bearCaught?'Jeton topla ve hızlan.':s.hitBySnow?'Çığ sana yetişti.':'Üç canını da kaybettin.'
  note('prize',extra);leaderboard(response.leaders)
  labelAction();vis('resultnav',true)
  if(!rights(save))offerIn=10
 }catch{
  note('earnings','Sonuç doğrulanamadı')
  note('prize','Aynı turu tekrar göndermek hak harcamaz.')
  $('topFive').innerHTML='<button id="retrySave" class="chip dark">Yeniden gönder</button>'
  on('retrySave',settle)
  vis('resultnav',true);vis('replay',false)
  $('advance').disabled=true;note('advance','Kayıt bekliyor')
 }finally{waiting=false;if(!$('retrySave'))$('advance').disabled=false}
}

function event(type,arg){
 sound(type)
 switch(type){
 case 'quiz':openQuiz();break
 case 'coin':view3.burst('coin');$('score').animate([{scale:1.14},{scale:1}],{duration:182});break
 case 'check':msg('Yarı yol! Hızlanıyorsun.',1.18);break
 case 'bear':msg('Ayı peşinde!',1.56);break
 case 'fox':msg('Tilki yarışa katıldı!',1.18);break
 case 'push':msg('Tilki düştü! Turbo kazandın!',1.33);view3.burst('right');break
 case 'trap':msg(arg==='slush'?'Derin kar yavaşlattı!':'Dikkat, kaygan buz!',1.2);break
 case 'pickup':msg(({heart:'+1 can',double:'Çift jeton!',boost:'Turbo!',guard:'Buz kalkanı!'})[arg],1.21);view3.burst('right');break
 case 'jump':if(arg)msg('Kanatlarını aç!',1.1);break
 case 'win':case 'fail':result(type==='win');break
 case 'hit':view3.flash(type);view3.burst(type);msg('Bir can gitti',.92);break
 case 'protect':view3.flash(type);msg('Kalkan korudu!',.94);break
 }
}
function ready(dt){
 s.count-=dt
 let k=Math.max(1,Math.ceil(s.count*1.55))
 if(k!==s.index){s.index=k;note('count',k===1?'Başla!':String(Math.min(3,k-1)));sound(k===1?'go':'tick');$('count').animate([{transform:'scale(1.4)'},{transform:'scale(1)'}],{duration:357})}
 if(s.count<=0){show('run');note('count','');note('message','');if(s.l.boss)msg('Çığdan kaç!',1.93);else if(s.l.bear)event('bear')}
}
function tick(dt){
 if(dialog)return
 if((mode==='win'||mode==='fail')&&offerIn>0){offerIn-=dt;if(offerIn<=0)offer()}
 if(mode==='ready')ready(dt)
 else if(mode==='run'){
 if(returnTime>0){
  returnTime-=dt
  if(returnTime<=0)note('count','')
 }else{
  input.dir=Number(input.right)-Number(input.left)
  input.hold=pressed||!!pointer
  accum+=dt
  while(accum>=TICK&&mode==='run'){
   const code=tickCode(s,input);trace.push(code);drive(s,code,event)
   input.jump=input.duck=input.push=false;accum-=TICK
  }
 }
 }else if(mode==='quiz'&&answerDelay>0){
 answerDelay-=dt;if(answerDelay<=0)resumeSki()
 }
}
function render(dt){
 let active=mode==='run'&&!dialog&&returnTime<=0
 if(mode==='run'||mode==='ready')hud()
 ambience(s,active)
 view3.render(dialog==='limit'?'promo':mode,s,dt)
}
function frame(now){
 requestAnimationFrame(frame)
 if(qaHold||document.hidden)return
 if(dialog&&dialog!=='shop'&&dialog!=='limit'){last=now;return}
 if((mode==='map'||dialog)&&now-last<30)return
 let real=Math.max(0,(now-last)/1000),dt=Math.min(.073,real);last=now
 if(mode==='run'&&real<.65){
 totalTime+=real
 if(++frameCount>=40){if(totalTime>1.52)view3.lower();frameCount=0;totalTime=0}
 }
 tick(dt);render(dt)
}
function goUp(){if(mode==='run'&&!dialog&&returnTime<=0)input.jump=true}
function crouch(){if(mode==='run'&&!dialog&&returnTime<=0)input.duck=true}
const game=$('game')
game.addEventListener('pointerdown',e=>{
 unlock()
 if(mode!=='run'||dialog||e.target.closest('button')||pointer||e.button>0)return
 e.preventDefault()
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,origin:s.target}
 game.setPointerCapture?.(e.pointerId)
})
game.addEventListener('pointermove',e=>{
 if(!pointer||e.pointerId!==pointer.id||mode!=='run'||dialog)return
 let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
 s.target=clamp(pointer.origin+dx/game.clientWidth*13.6,-5.14,5.14)
 if(Math.abs(dy)>Math.min(36,game.clientHeight*.046)){
 if(dy<0)goUp();else crouch()
 pointer.y=e.clientY
 }
})
for(let name of ['pointerup','pointercancel','lostpointercapture'])game.addEventListener(name,e=>{if(e.pointerId===pointer?.id)pointer=null})
document.addEventListener('keydown',e=>{
 unlock();let k=e.code
 if(waiting)return
 if(e.target.tagName==='BUTTON'&&(k==='Enter'||k==='Space')&&mode!=='run')return
 if(['ArrowLeft','ArrowRight','Space','ArrowDown','ArrowUp','Enter'].includes(k))e.preventDefault()
 if(dialog){if(k==='Escape'||k==='KeyP')resume();return}
 if(k==='Escape'&&mode!=='run'&&mode!=='ready'){window.dmZirveBack();return}
 if(k==='Escape'||k==='KeyP'){pause();return}
 if(mode==='map'){
 if(k==='ArrowLeft'||k==='ArrowDown')select(selected-1)
 if(k==='ArrowRight'||k==='ArrowUp')select(selected+1)
 if(k==='Enter'||k==='Space')start();return
 }
 if(mode==='quiz'&&!e.repeat){let i=Math.max(['KeyA','KeyB','KeyC'].indexOf(k),['Digit1','Digit2','Digit3'].indexOf(k));if(i>=0)answer(s.quest.ids[i]);if(k==='KeyS')answer('skip');return}
 if(k==='KeyF'&&!e.repeat&&mode==='run'&&returnTime<=0)input.push=canPush(s)
 if(k==='ArrowLeft'||k==='KeyA')input.left=true
 if(k==='ArrowRight'||k==='KeyD')input.right=true
 if(['Space','KeyW','ArrowUp'].includes(k)&&!e.repeat){pressed=true;goUp()}
 if(k==='ArrowDown'||k==='KeyS')crouch()
})
document.addEventListener('keyup',e=>{
 if(['Space','KeyW','ArrowUp'].includes(e.code))pressed=false
 if(['ArrowLeft','KeyA'].includes(e.code))input.left=false
 if(['ArrowRight','KeyD'].includes(e.code))input.right=false
})
window.dmZirveBack=()=>{
 if(waiting)return
 if(dialog){resume();return}
 if(mode==='map'){host.close();return}
 if(mode==='win'||mode==='fail'){map();return}
 if(mode==='quiz'){answer('skip');return}
 pause()
}
on('exitGame',()=>host.close())
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!dialog)pause();ambience(s,false)}else recheck();last=performance.now()})
window.addEventListener('blur',()=>{clearInput();if(!dialog)pause()})
game.addEventListener('contextmenu',e=>e.preventDefault())
game.addEventListener('click',e=>{let btn=e.target.closest('button');if(btn&&!btn.closest('#opts')&&!btn.classList.contains('audio'))sound('tap')},true)
on('plans',plansPanel);on('wallet',()=>prizePanel())
// A touch can finish without a synthetic click immediately after a swipe.
// Both actions ignore a second event once the first one is handled.
function actionTap(id,callback){
 const root=$(id)
 let pressedItem=null
 root.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen')pressedItem={pointer:e.pointerId,item:e.target.closest('button')}
 })
 root.addEventListener('pointercancel',()=>{pressedItem=null})
 root.addEventListener('pointerup',e=>{
  if(pressedItem?.pointer!==e.pointerId)return
  const item=pressedItem.item
  pressedItem=null
  if(item&&!item.disabled&&document.elementFromPoint(e.clientX,e.clientY)?.closest('button')===item)callback(item)
 })
 root.onclick=e=>{const item=e.target.closest('button');if(item&&!item.disabled)callback(item)}
}
actionTap('push',()=>{if(mode==='run'&&!dialog&&returnTime<=0)input.push=canPush(s)})
on('nodes',e=>{let b=e.target.closest('[data-level]');if(b)select(+b.dataset.level)})
on('prev',()=>select(idx*5-4));on('nextPage',()=>select(idx*5+6))
on('playNow',()=>start());on('stop',pause);on('how',guide);on('closet',()=>shop())
actionTap('opts',b=>answer(b.dataset.id))
on('skip',()=>answer('skip'));on('homeOut',()=>map());on('replay',()=>start())
on('advance',()=>{if(mode==='win'){if(selected<50)start(selected+1);else map()}else start(selected)})
async function init(){
 try{
 if(!host?.initial?.ok){
  $('boot').textContent='Oyunu Diji-Medu’daki Oyunlar bölümünden aç.'
  return
 }
 sync(host.initial);selected=clamp(save.n,1,50)
 const safe=parseFloat(window.frameElement.dataset.safeTop)
 if(safe>0&&safe<125)$('game').style.setProperty('--safe',safe+'px')
 view3=view();map()
 await document.fonts.ready
 view3.render(mode,s,0)
 $('boot').remove();window.frameElement.dataset.ready='1'
 window.frameElement.parentNode.querySelector('.zz-close-loading')?.remove()
 if(!rights(save))offer()
 last=performance.now()
 if(__TEST__){
 window.qa={wallet:()=>save,push:()=>input.push=canPush(s),modal:()=>dialog,music:()=>ambience(s,mode==="run"&&!dialog&&returnTime<=0),setPressed:b=>{pressed=b},start,map,select,jump:goUp,advance:dt=>{for(let i=0;i<dt*60;i++)tick(1/60)},state:()=>s,show,mode:()=>mode,draw:render,event,input,stats:view3.stats,answer,hold:b=>{qaHold=b;last=performance.now()},resume:resumeSki}
 }
 requestAnimationFrame(frame)
 }catch(e){console.error(e);$('boot').innerHTML='<span>3D görüntü açılamadı</span><small>Bu dosyayı WebGL 2 destekleyen Chrome veya Safari tarayıcısında aç.</small>'}
}
init()
