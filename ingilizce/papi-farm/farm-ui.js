(async function(){
'use strict';
const F=window.PapiFarm,$=id=>document.getElementById(id);
const API='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-farm';
document.documentElement.classList.toggle('farm-embedded',new URLSearchParams(location.search).get('embedded')==='1');
// iOS long-press should never show Copy / Look Up / Translate over the farm.
function guardFarmSelection(e){
 const target=e.target instanceof Element?e.target:e.target?.parentElement;
 if(target?.closest('textarea,[contenteditable=true],input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range])'))return;
 if(e.cancelable)e.preventDefault();
}
for(const event of ['contextmenu','selectstart','dragstart'])document.addEventListener(event,guardFarmSelection,{capture:true});

const token=localStorage.getItem('ing_token')||'';
let revision=0,maps=['spring'],state,busy=false,exiting=false,sessionXp=0,sessionCoins=0;
const settingsKey='diji-papi-farm-settings';
const seenKey='diji-farm-coach-v2:'+ (localStorage.getItem('ing_aktifOgrenci')||'device');
let seen={};try{seen=JSON.parse(localStorage.getItem(seenKey)||'{}')||{}}catch{}
let prefs={};try{prefs=JSON.parse(localStorage.getItem(settingsKey)||'{}')}catch{}
async function request(body){if(localStorage.getItem('ing_token')!==token)throw Error('Account changed. Reopen the farm.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{let r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,t:token}),signal:controller.signal});return await r.json()}finally{clearTimeout(timer)}}
function accept(data){
 if(localStorage.getItem('ing_token')!==token)return;
 const host=window.parent;
 if(host!==window&&data.yo){
  try{
   host.dmApplyRewardState?.(data.yo);
  }catch{}
 }
 if(data.state){state=F.validate(data.state);state.settings={...state.settings,...prefs};revision=data.revision;maps=Array.isArray(data.maps)?data.maps:data.premium===true?Object.keys(F.REGIONS):['spring']}}
try{const data=await request({op:'load'});if(!data.ok)throw Error(data.message);accept(data)}catch(e){document.querySelector('.app').innerHTML='';let error=document.createElement('section');error.style.cssText='padding:32px;text-align:center;font:16px system-ui';error.textContent=e.message||'Farm unavailable. Please reopen it.';document.querySelector('.app').append(error);return}
window.dmFarmExitRewards=async()=>{exiting=true;while(busy)await new Promise(resolve=>setTimeout(resolve,50));if(localStorage.getItem('ing_token')!==token)return null;return {game:'Papi Çiftliği',xp:sessionXp,farmCoins:sessionCoins};};
let displayCoins=state.coins,displayXp=state.xp,walletAnimation=0,coachTimer=0;
let mode='plant',selected=-1,swapFrom=-1,sheetType='',lastFocus=null,toastTimeout=0,saveFailed=false,toolBusy=false;
const hot=$('hotspots'),cropLayer=$('crop-images'),bedLayer=$('extra-beds'),plotButtons=[],cropImages=[],bedImages=[],mineButtons=[],animalButtons=[],animalImages=[],structureImages={},structureButtons={};
const weather=$('weather');for(let i=0;i<18;i++){const p=document.createElement('i');p.style.setProperty('--px',((i*37)%100)+'%');p.style.setProperty('--delay',(-i*.7)+'s');p.style.setProperty('--dur',(6+(i%6)*1.1)+'s');p.style.setProperty('--drift',((i%2?1:-1)*(20+i*3))+'px');weather.append(p)}
const hint=(en,tr)=>state.settings.help&&tr?en+' · '+tr:en;
const elem=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const actionButton=(text,fn,cls='primary')=>{const b=elem('button',cls,text);b.type='button';b.onclick=fn;return b};
for(let i=0;i<F.PLOT_INFO.length;i++){
 let p=elem('button','plot');p.dataset.plot=i;let label=elem('span','plot-label');label.append(elem('i'),elem('span'));p.append(label);hot.append(p);p.addEventListener('click',()=>selectPlot(i));plotButtons.push(p);
 let im=elem('img','crop-img');im.alt='';im.hidden=true;cropLayer.append(im);cropImages.push(im);let bed=elem('img','extra-bed');bed.src='assets/'+(i<6?'starterBed':'bed')+'.webp';bed.alt='';bed.hidden=true;bedLayer.append(bed);bedImages.push(bed)
}
for(let key of ['home','barn','pen']){let im=elem('img','structure-image');im.src='assets/life-'+key+'.webp';im.alt='';im.hidden=true;$('structure-layer').append(im);structureImages[key]=im;if(key!=='pen'){let b=actionButton('Build '+F.STRUCTURES[key].en,()=>buildStructure(key),'build-marker');$('build-markers').append(b);structureButtons[key]=b}}
F.MINE_NODES.forEach((node,i)=>{let b=actionButton('',()=>{if(state.region!=='winter')return;FarmScene.walkTo([node.x,node.y],()=>{if(state.region==='winter')doAction('mine',i,node.item)})},'mine-button');b.hidden=true;$('mine-markers').append(b);mineButtons.push(b)});
F.ANIMAL_SLOTS.forEach((pos,i)=>{let im=elem('img','animal-img');im.alt='';im.hidden=true;$('animal-layer').append(im);animalImages.push(im);let b=actionButton('',()=>collectAnimal(i),'animal-marker');b.hidden=true;$('animal-markers').append(b);animalButtons.push(b)});
function save(){prefs={...state.settings};try{localStorage.setItem(settingsKey,JSON.stringify(prefs))}catch{}}
function notify(t,error=false){let e=$('toast');e.textContent=t;e.classList.toggle('error',error);e.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>e.classList.remove('show'),3300)}
function setText(id,v){$(id).textContent=v}
function levelTitle(l){return l<3?'New Farmer':l<7?'Garden Grower':l<15?'Farm Explorer':l<25?'Harvest Expert':l<40?'Nature Keeper':'Master Farmer'}
function renderXP(){const li=F.levelInfo({xp:Math.round(displayXp)});setText('level',li.level);setText('level-title',levelTitle(li.level));setText('xp-text',li.next?li.progress+' / '+li.next+' Farm XP':'Max level');$('xp-bar').style.width=(li.next?li.progress/li.next*100:100)+'%'}
function render(){let li=F.levelInfo(state),l=li.level;setText('region-name',F.REGIONS[state.region].name+' · '+F.REGIONS[state.region].season);setText('coins',Math.round(displayCoins));setText('level',l);setText('level-title',levelTitle(l));renderXP();
 let g=F.tutorial(state),q=F.TASKS[state.task],t=g||q;setText('task-number',g?'GUIDE '+g.n+'/'+F.GUIDE_STEPS:q?String(state.task+1).padStart(2,'0'):'✓');setText('task-text',t?t.text:'Great job, farmer!');setText('task-help',t?t.tr:'Çiftliğini özgürce geliştir.');$('task-help').hidden=!state.settings.help&&!g;$('hint').setAttribute('aria-pressed',String(state.settings.help));$('hint').classList.toggle('active',state.settings.help);setText('task-count',g?g.n+' / '+F.GUIDE_STEPS:q?state.taskProgress+' / '+q.count:'Complete');setText('task-reward',g?'Learn':q?'+'+q.xp+' coins':'✓');$('task-bar').style.width=(g?(g.n-1)/F.GUIDE_STEPS*100:q?state.taskProgress/q.count*100:100)+'%';$('guide-actions').hidden=!g;if(g){let waiting=g.type==='harvest'&&g.idx>=0&&!F.ready(state.plots[g.idx]);$('guide-action').disabled=waiting&&state.plots.some(p=>p?.crop==='wheat');$('guide-action').textContent=waiting&&state.plots.some(p=>p?.crop==='wheat')?'Growing…':g.type==='field'?'Buy field · '+F.FIELD_COST+' ✦':g.type==='structure'?'Build now':g.type==='plant'?'Choose wheat':g.type==='water'?'Water wheat':g.type==='harvest'?'Harvest wheat':g.type==='animal'?'Buy chick · 8 ✦':'Open market'}
 renderPlots();guideTargets(g);FarmScene.setState(state);
}
function activePlot(i){return F.ownsPlot(state,i)&&F.plotRegion(i)===state.region}
function renderPlots(){let now=Date.now(),guide=F.tutorial(state);
state.plots.forEach((p,i)=>{let el=plotButtons[i],visible=activePlot(i),built=F.isPlotOpen(state,i),isReady=F.ready(p,now);el.hidden=!visible;bedImages[i].hidden=!visible||!built;el.classList.toggle('ready',isReady);el.classList.toggle('empty',!p);el.classList.toggle('unbuilt',!built);el.classList.toggle('guided',guide?.idx===i);el.classList.toggle('selected',selected===i||swapFrom===i);el.querySelector('.plot-label span').textContent=!built?'＋ '+F.FIELD_COST+' ✦':!p?'＋ Plant':isReady?'Harvest':F.formatTime(F.remaining(p,now));el.setAttribute('aria-label','Field '+(i+1)+': '+(!built?'Build':!p?'Empty, plant':F.CROPS[p.crop].en+', '+(isReady?'ready to harvest':F.formatTime(F.remaining(p,now)))));let im=cropImages[i];if(!visible||!p){im.hidden=true;im.removeAttribute('src')}else{const src='assets/'+p.crop+'.webp';if(im.getAttribute('src')!==src)im.src=src;im.hidden=false}});
for(let key in structureImages){structureImages[key].hidden=state.region!=='spring'||!(key==='pen'?state.structures.barn:state.structures[key]);if(structureButtons[key]){structureButtons[key].hidden=state.region!=='spring'||state.structures[key];structureButtons[key].classList.toggle('guided',guide?.type==='structure'&&guide.key===key);structureButtons[key].textContent='＋ '+F.STRUCTURES[key].en}}
F.MINE_NODES.forEach((node,i)=>{let b=mineButtons[i],remaining=Math.max(0,state.mineReady[i]-now);b.hidden=state.region!=='winter'||!state.land.winter;b.disabled=remaining>0;b.textContent=F.RESOURCES[node.item].en+' · '+(remaining?F.formatTime(remaining):'Collect');b.setAttribute('aria-label',F.RESOURCES[node.item].en+' deposit, '+(remaining?F.formatTime(remaining):'collect'))});
F.ANIMAL_SLOTS.forEach((_,i)=>{let a=state.animals[i],b=animalButtons[i],im=animalImages[i],info=F.animalInfo(a,now);b.hidden=im.hidden=state.region!=='spring'||!state.structures.barn||!info;if(!info)return;let src='assets/animal_'+info.kind+'.webp';if(im.getAttribute('src')!==src)im.src=src;im.alt=F.ANIMALS[info.kind].en;b.textContent=info.ready?F.ITEMS[info.product].en+' · Collect':F.ANIMALS[info.kind].en+' · '+F.formatTime(info.remaining);b.classList.toggle('ready',info.ready);b.classList.toggle('coach-target',info.ready&&!seen[info.product]);b.setAttribute('aria-label',b.textContent)})
}
function positionImage(im,point,size,project,cam){let p=project(point);im.style.left=p[0]+'px';im.style.top=p[1]+'px';im.style.width=(cam.side*size/cam.size)+'px';im.style.height=(cam.side*size/cam.size)+'px';return p}
window.farmPosition=(plots,project,active,cam,region)=>{let now=Date.now();plots.forEach((p,i)=>{if(!activePlot(i))return;let q=project([p[0],p[1],p[2]+.02]),el=plotButtons[i];el.style.left=q[0]+'px';el.style.top=q[1]+'px';el.style.width=Math.max(35,cam.side*2.5/cam.size)+'px';el.style.height=Math.max(27,cam.side*1.65/cam.size)+'px';el.style.zIndex=String(Math.round(100+q[2]*3));el.style.visibility=q[0]<-20||q[0]>cam.w+20||q[1]<-20||q[1]>cam.h+20?'hidden':'visible';if(F.isPlotOpen(state,i)&&!active){let im=bedImages[i];positionImage(im,[p[0],p[1],p[2]-.05],3.75,project,cam);im.style.zIndex=String(Math.round(100+q[2]*3))}
let crop=state.plots[i];if(crop&&!active){let g=F.progress(crop,now),h=.15+.85*Math.pow(g,.65),im=cropImages[i];positionImage(im,[p[0],p[1],p[2]+.14+.45*h],3,project,cam);im.style.transform='translate(-50%,-50%) scale('+(0.65+.35*g)+','+(0.35+.65*h)+')';im.style.zIndex=String(Math.round(100+q[2]*3))}});
if(region==='spring'){for(let key in structureImages){let im=structureImages[key];positionImage(im,FarmScene.meta.target,FarmScene.meta.renderScale,project,cam);if(structureButtons[key]){let pos=F.STRUCTURES[key].pos,q=project([pos[0],pos[1],.12]);structureButtons[key].style.left=q[0]+'px';structureButtons[key].style.top=q[1]+'px'}}F.ANIMAL_SLOTS.forEach((pos,i)=>{let info=F.animalInfo(state.animals[i],now);if(!info)return;let im=animalImages[i],b=animalButtons[i],ground=FarmScene.ground(...pos);positionImage(im,[pos[0],pos[1],ground+.48],2.3,project,cam);let q=project([pos[0],pos[1],ground+.15]);b.style.left=q[0]+'px';b.style.top=q[1]+'px';im.style.zIndex=String(Math.round(100+q[2]*3))})}
if(region==='winter')F.MINE_NODES.forEach((n,i)=>{let p=project([n.x,n.y,.30]),b=mineButtons[i];b.style.left=p[0]+'px';b.style.top=p[1]+'px';b.style.visibility=p[0]<-30||p[0]>cam.w+30||p[1]<-30||p[1]>cam.h+30?'hidden':'visible'});
 queueGuideHand();
};
function speak(t){if(!state.settings.sound||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)}catch{}}
let audio=null;function chime(){if(!state.settings.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});let now=audio.currentTime;[523.25,659.25,783.99].forEach((f,i)=>{let o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,now+i*.06);g.gain.exponentialRampToValueAtTime(.065,now+i*.06+.018);g.gain.exponentialRampToValueAtTime(.001,now+i*.06+.19);o.connect(g).connect(audio.destination);o.start(now+i*.06);o.stop(now+i*.06+.20)})}catch{}}
const music=$('farm-music');music.volume=.16;let musicStarted=false;function syncMusic(){if(!state.settings.music||document.hidden){music.pause();return}if(musicStarted)music.play().catch(()=>{})}document.addEventListener('pointerdown',()=>{musicStarted=true;syncMusic()},{passive:true});document.addEventListener('visibilitychange',syncMusic);
function modeChange(next){mode=next;selected=-1;swapFrom=-1;document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});setText('scene-tip',mode==='plant'?'Tap a field to plant or build.':mode==='water'?'Tap a growing crop to water.':mode==='harvest'?'Tap a ripe crop to harvest.':'Select two fields to move their crops.');renderPlots();queueGuideHand(true)}
const coachCopy={plant:'Plant · Ekim: boş tarlaya dokun ve tohum seç.',water:'Water · Sulama: büyüyen bitkiye dokun; daha hızlı büyür.',harvest:'Harvest · Hasat: hazır bitkiye dokun ve ürünlerini topla.',swap:'Move · Taşı: iki tarlayı sırayla seç.',inventory:'Storage · Depo: topladığın ürünler burada birikir.',market:'Market · Pazar: ürünlerini çiftlik altınına ve XP’ye çevir.',animals:'Animals · Hayvanlar: ahır kur, hayvan al ve ürünlerini topla.',map:'Map · Harita: yeni bölgeleri keşfet; seyahat ücretsiz.',settings:'Settings · Ses, müzik ve İngilizce seslendirmeyi ayarla.',hint:'Türkçe ipucu: görev çevirisini açıp kapatır.',listen:'Listen · İngilizce görevi dinle.', 'rotate-left':'Rotate · Kamerayı sola çevir.', 'rotate-right':'Rotate · Kamerayı sağa çevir.', zoom:'Zoom in · Yakınlaştır.', 'zoom-out':'Zoom out · Uzaklaştır.', 'camera-reset':'Center · Kamerayı çiftliğe döndür.',build:'Field · Her yeni tarla '+F.FIELD_COST+' çiftlik altınıdır.',seed:'Tohum seç, bedeli altınından düşer.',egg:'Egg · Tavuğun yumurtası hazır olduğunda topla.',milk:'Milk · İnekten süt al.',sell:'Satış miktarını seç; alacağın altın ve XP’yi önceden gör.'};
function coach(key){if(seen[key]||!coachCopy[key])return;seen[key]=true;try{localStorage.setItem(seenKey,JSON.stringify(seen))}catch{}let e=$('coach-tip');e.textContent=coachCopy[key];e.hidden=false;clearTimeout(coachTimer);coachTimer=setTimeout(()=>e.hidden=true,5200)}
// One non-interactive tap instructor, following the actual visible control.
const guideHand=elem('div','farm-guide-hand');guideHand.hidden=true;guideHand.setAttribute('aria-hidden','true');
guideHand.innerHTML='<span class="farm-guide-ring"></span><svg viewBox="0 0 64 64" focusable="false"><path d="M25 43V14c0-7 9-7 9 0v17-4c0-6 8-6 8 0v6-3c0-6 8-6 8 0v8-3c0-5 8-5 8 1v10c0 9-6 15-15 15h-8c-5 0-9-3-12-7L12 39c-4-6 3-11 7-6l6 7z" fill="#fffdf4" stroke="#704731" stroke-width="2.8" stroke-linejoin="round"/><path d="M29 15v13" stroke="#f0d5b5" stroke-width="2.5" stroke-linecap="round"/></svg>';
document.body.append(guideHand);
let guideFrame=0,guideLast=0;
function usableGuideTarget(el){
 if(!el||!el.isConnected||el.disabled||el.closest('[hidden]'))return null;
 const r=el.getBoundingClientRect(),style=getComputedStyle(el);
 if(!r.width||!r.height||style.visibility==='hidden'||style.display==='none')return null;
 const x=r.left+r.width/2,y=r.top+r.height/2;
 if(x<8||x>innerWidth-8||y<8||y>innerHeight-8)return null;
 const hit=document.elementFromPoint(x,y);
 return hit&&(el===hit||el.contains(hit))?{el,x,y}:null;
}
function chooseGuideTarget(g){
 if(!g||busy||document.hidden)return null;
 const modal=$('modal'),shortcut=$('guide-action');
 if(!modal.hidden){
  if(sheetType==='intro')return usableGuideTarget(modal.querySelector('[data-farm-intro-start]'));
  return [...modal.querySelectorAll('button.coach-target,button.guided')].map(usableGuideTarget).find(Boolean)||usableGuideTarget($('close-sheet'));
 }
 if(!FarmScene.meta)return null;
 if($('walk-marker')&&!$('walk-marker').hidden)return null;
 if(state.region!=='spring')return usableGuideTarget(shortcut);
 if(g.type==='harvest'&&g.idx>=0&&!F.ready(state.plots[g.idx]))return null;
 if(g.type==='structure')return usableGuideTarget(structureButtons[g.key])||usableGuideTarget(shortcut);
 if(g.type==='field'||g.type==='plant'||g.type==='water'||g.type==='harvest'){
  const desired=g.type==='field'?'plant':g.type;
  if(mode!==desired)return usableGuideTarget(document.querySelector('[data-mode="'+desired+'"]'))||usableGuideTarget(shortcut);
  return usableGuideTarget(plotButtons[g.idx])||usableGuideTarget(shortcut);
 }
 if(g.type==='sell'||g.type==='animal')return usableGuideTarget(document.querySelector('[data-panel="'+(g.type==='sell'?'market':'animals')+'"]'))||usableGuideTarget(shortcut);
 return usableGuideTarget(shortcut);
}
function drawGuideHand(){
 guideFrame=0;guideLast=performance.now();
 const target=chooseGuideTarget(F.tutorial(state));
 if(!target){guideHand.hidden=true;return;}
 guideHand.style.left=target.x+'px';guideHand.style.top=target.y+'px';guideHand.hidden=false;
}
function queueGuideHand(force=false){
 if(!F.tutorial(state)){guideHand.hidden=true;return;}
 if(guideFrame||(!force&&performance.now()-guideLast<65))return;
 guideFrame=requestAnimationFrame(drawGuideHand);
}
function guideTargets(g){let k=g&&{plant:'plant',water:'water',harvest:'harvest',sell:'market',animal:'animals'}[g.type];document.querySelectorAll('[data-mode],[data-panel]').forEach(e=>e.classList.toggle('coach-target',!!k&&(e.dataset.mode===k||e.dataset.panel===k)));$('guide-action').classList.toggle('coach-target',!!g&&!$('guide-action').disabled);queueGuideHand(true)}
window.addEventListener('resize',()=>queueGuideHand(true));document.addEventListener('scroll',()=>queueGuideHand(true),true);
document.addEventListener('visibilitychange',()=>queueGuideHand(true));

function reward(delta,xp,items,source){const target=$('coins'),layer=$('reward-layer'),from=source?.getBoundingClientRect(),to=target.getBoundingClientRect();let origin=[from?from.left+from.width/2:innerWidth/2,from?from.top+from.height/2:innerHeight*.55],end=[to.left+to.width/2,to.top+to.height/2];function fly(label,cls,dest){let el=elem('div','reward-fly '+cls,label);el.style.left=origin[0]+'px';el.style.top=origin[1]+'px';layer.append(el);el.style.setProperty('--dx',(dest[0]-origin[0])+'px');el.style.setProperty('--dy',(dest[1]-origin[1])+'px');setTimeout(()=>el.remove(),1150)}if(delta){fly((delta>0?'+':'−')+Math.abs(delta)+' ✦','coin-reward',end);target.closest('.wallet-pill').animate([{transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:650})}if(xp>0){let r=$('xp-text').getBoundingClientRect();fly('+'+xp+' Farm XP','xp-reward',[r.left+r.width/2,r.top])}if(items.length){let r=document.querySelector('[data-panel="inventory"]').getBoundingClientRect();fly(items.join(' · '),'item-reward',[r.left+r.width/2,r.top])}
 cancelAnimationFrame(walletAnimation);const start=displayCoins,finish=state.coins,startXp=displayXp,finishXp=state.xp,t=performance.now();function tick(ms){let f=Math.min(1,(ms-t)/700);displayCoins=start+(finish-start)*(1-Math.pow(1-f,3));setText('coins',Math.round(displayCoins));displayXp=startXp+(finishXp-startXp)*(1-Math.pow(1-f,3));renderXP();if(f<1)walletAnimation=requestAnimationFrame(tick)}walletAnimation=requestAnimationFrame(tick);
}
async function doAction(op,i,crop,qty=1){if(busy||exiting)return false;busy=true;guideHand.hidden=true;let before=state,source=op==='collectAnimal'?animalButtons[i]:['plant','water','harvest','build'].includes(op)?plotButtons[i]:document.activeElement;try{const payload={op:'action',action:op,index:i,key:crop??null,qty,revision,id:crypto.randomUUID()};const result=await request(payload).catch(()=>request(payload));if(result.state){accept(result);if(result.ok){const delta=state.coins-before.coins,xp=state.xp-before.xp,items=Object.keys(F.ITEMS).filter(k=>state.inventory[k]>before.inventory[k]).map(k=>'+'+(state.inventory[k]-before.inventory[k])+' '+F.ITEMS[k].icon+' '+F.ITEMS[k].en);sessionXp+=Math.max(0,xp);sessionCoins+=Math.max(0,delta);if(['water','harvest','collectAnimal','plant'].includes(op))FarmScene.performTool(op,i,before.plots[i]?.crop||F.animalInfo(before.animals[i])?.product||crop);reward(delta,xp,items,source)}else{cancelAnimationFrame(walletAnimation);displayCoins=state.coins;displayXp=state.xp}render()}else if(!result.ok){const latest=await request({op:'load'});if(latest.ok){accept(latest);cancelAnimationFrame(walletAnimation);displayCoins=state.coins;displayXp=state.xp;render()}}notify(result.message||'Progress saved.',!result.ok);if(result.ok){chime();if(result.taskDone)setTimeout(()=>speak(F.tutorial(state)?.text||F.TASKS[state.task]?.text||'Great job, farmer!'),300)}return !!result.ok}catch(e){notify('Connection interrupted. Reopen the farm to sync progress.',true);return false}finally{busy=false;queueGuideHand(true)}}
function fieldSheet(i){coach('build');let w=elem('div');w.append(elem('p','muted','Buy field '+(i+1)+' for '+F.FIELD_COST+' farm coins. You have '+state.coins+'.'));let b=actionButton('Buy field · '+F.FIELD_COST+' ✦',async()=>{if(await doAction('build',i)){closeSheet();setText('scene-tip','Field built. Tap to plant.')}});b.disabled=state.coins<F.FIELD_COST;if(F.tutorial(state)?.type==='field')b.classList.add('coach-target');w.append(b);openSheet('FARM LAND','Buy a field',w,'field')}
function buildStructure(key){if(state.region!=='spring')return;let p=F.STRUCTURES[key].pos;FarmScene.focusWorld([p[0],p[1],.3]);FarmScene.walkTo(p,()=>{if(state.region==='spring')doAction('buildStructure',0,key)})}
function selectPlot(i){if(!activePlot(i))return;selected=i;renderPlots();let pos=FarmScene.meta?.plots[i],chosenMode=mode;if(pos){setText('scene-tip','Papi is walking…');FarmScene.walkTo([pos[0],pos[1]],()=>{if(selected===i&&mode===chosenMode)applyPlot(i)})}else applyPlot(i)}
async function applyPlot(i){if(!F.isPlotOpen(state,i)){fieldSheet(i);return}let p=state.plots[i];selected=i;setText('scene-tip','Tap a field to continue.');if(mode==='swap'){if(swapFrom<0){swapFrom=i;setText('scene-tip','Choose the second field.');renderPlots();return}let from=swapFrom;swapFrom=-1;if(from!==i)doAction('swap',from,i);return}
if(mode==='water'&&p&&!p.watered&&(!F.ready(p)||p.training)){await doAction('water',i);return}if(mode==='harvest'&&p&&F.ready(p)){doAction('harvest',i);return}if(!p)seedSheet(i);else detailSheet(i)}
function collectAnimal(i){let a=state.animals[i],info=F.animalInfo(a);if(!info)return;if(!info.ready){coach('animals');notify(info.kind==='chick'?'Your chick is growing.':'The next product is ready in '+F.formatTime(info.remaining)+'.');return}coach(info.product);let pos=F.ANIMAL_SLOTS[i];FarmScene.focusWorld([pos[0],pos[1],.2]);FarmScene.walkTo(pos,()=>{if(state.region==='spring')doAction('collectAnimal',i)})}
function openSheet(kicker,title,body,type){sheetType=type;lastFocus=document.activeElement;setText('sheet-kicker',kicker);setText('sheet-title',title);$('sheet-body').replaceChildren(body);$('modal').hidden=false;$('close-sheet').focus();queueGuideHand(true)}
function closeSheet(){if($('modal').hidden)return;if(sheetType==='intro'){seen.farmIntro=true;try{localStorage.setItem(seenKey,JSON.stringify(seen))}catch{}}$('modal').hidden=true;sheetType='';lastFocus?.focus?.({preventScroll:true});queueGuideHand(true)}
function art(key,cls){let im=elem('img',cls);im.src='assets/'+(F.RESOURCES[key]?'ore_':F.ANIMAL_PRODUCTS[key]?'item_':'')+key+'.webp';im.alt=F.ITEMS[key].en;return im}
function seedSheet(i){coach('seed');let grid=elem('div','seed-grid');for(let [key,c] of Object.entries(F.CROPS)){let b=elem('button','seed'),price=F.seedCost(state,key);b.disabled=F.level(state)<c.level||state.coins<price;b.setAttribute('aria-label',c.en+', '+c.minutes+' minutes, '+price+' coins');b.append(art(key,'seed-art'),elem('strong','',hint(c.en,c.name)),elem('small','',!state.guide.done&&key==='wheat'&&!state.guide.harvested?'Training crop · 20 sec':F.formatTime(c.minutes*60000)),elem('span','price',F.level(state)<c.level?'Level '+c.level:price===0?'Free seed':price+' ✦'));if(F.tutorial(state)?.type==='plant'&&key==='wheat')b.classList.add('guided');b.onclick=async()=>{if(await doAction('plant',i,key)){closeSheet();speak(c.en)}};grid.append(b)}openSheet('FIELD '+(i+1),'Choose a seed',grid,'seed')}
function detailSheet(i){let p=state.plots[i];if(!p)return seedSheet(i);let c=F.CROPS[p.crop],wrap=elem('div'),d=elem('div','detail');d.append(art(p.crop),elem('b','',hint(c.en,c.name)),elem('div','',F.ready(p)?'Ready for harvest!':F.formatTime(F.remaining(p))+' until harvest.'),elem('div','',p.watered?'Watered.':'Watering reduces growth time by 25%.'));wrap.append(d);let b=actionButton(F.ready(p)?'Harvest':p.watered?'Growing…':'Water',async()=>{if(F.ready(p)){if(await doAction('harvest',i))closeSheet()}else if(await doAction('water',i)){closeSheet()}});b.disabled=!F.ready(p)&&p.watered;wrap.append(b);openSheet('FIELD '+(i+1),c.en,wrap,'detail')}
function sellSheet(key){coach('sell');let c=F.ITEMS[key],qty=state.inventory[key];if(!qty)return inventorySheet(true);let wrap=elem('div'),summary=elem('div','sale-summary');summary.append(art(key),elem('strong','',hint(c.en,c.name)),elem('div','muted',qty+' in storage · '+c.value+' ✦ / item'));wrap.append(summary);let count=1,stepper=elem('div','sale-stepper'),minus=actionButton('−',()=>{count=Math.max(1,count-1);refresh()},''),amount=elem('strong','','1'),plus=actionButton('＋',()=>{count=Math.min(qty,count+1);refresh()},''),total=elem('div','sale-total');minus.setAttribute('aria-label','Decrease quantity');plus.setAttribute('aria-label','Increase quantity');let refresh=()=>{amount.textContent=count;minus.disabled=count<=1;plus.disabled=count>=qty;total.textContent='You receive '+count*c.value+' coins + '+count+' XP'};stepper.append(minus,amount,plus);let all=actionButton('Select all',()=>{count=qty;refresh()},'small-choice'),sell=actionButton('Sell selected items',async()=>{if(await doAction('sell',0,key,count))inventorySheet(true)});if(F.tutorial(state)?.type==='sell'&&key==='wheat')sell.classList.add('coach-target');wrap.append(stepper,all,total,sell);refresh();openSheet('FARM MARKET','Choose quantity',wrap,'sell')}
function inventorySheet(market=false){let wrap=elem('div'),value=0,has=false;for(let [key,c] of Object.entries(F.ITEMS)){let qty=state.inventory[key];if(qty>0)has=true;value+=qty*c.value;let row=elem('div','list-row');row.append(art(key));let txt=elem('div');txt.append(elem('strong','',hint(c.en,c.name)),elem('small','',qty+' items'+(market?' · '+c.value+' ✦ / item · 1 XP':'')));row.append(txt);if(market){let b=actionButton('Sell',()=>sellSheet(key),'');if(F.tutorial(state)?.type==='sell'&&key==='wheat')b.classList.add('coach-target');b.disabled=qty<=0;b.setAttribute('aria-label','Sell '+c.en);row.append(b)}wrap.append(row)}if(!has)wrap.prepend(elem('p','muted','Storage is empty. Harvest crops or collect animal products.'));if(market)wrap.prepend(elem('div','market-value','Storage value: '+value+' coins · Each sold item earns 1 XP.'));else wrap.append(actionButton('Go to market',()=>inventorySheet(true)));openSheet(market?'FARM MARKET':'FARM STORAGE',market?'Sell items':'Storage',wrap,market?'market':'inventory')}
async function travel(key,point){if(!await doAction('travel',0,key))return;selected=swapFrom=-1;closeSheet();render();if(point)FarmScene.focusWorld(point);else FarmScene.resetCamera()}
function mapSheet(){let wrap=elem('div'),summary=elem('div','map-summary');summary.append(elem('strong','',state.built.filter(Boolean).length+' / '+F.PLOT_INFO.length+' fields built'),elem('span','',state.coins+' ✦'));wrap.append(summary);let grid=elem('div','map-grid');for(let [key,reg] of Object.entries(F.REGIONS)){let open=maps.includes(key),card=elem('article','region-card');card.style.setProperty('--season-color',reg.color);let im=elem('img','region-art');im.src='assets/map-'+key+'.webp';im.alt=reg.name;card.append(im);let copy=elem('div','region-copy');copy.append(elem('span','season-tag',reg.season),elem('strong','',hint(reg.name,reg.tr)),elem('small','',reg.desc));let b=actionButton(open?(state.region===key?'You are here':'Visit'):reg.cost+' ✦ · Buy land',async()=>{if(open)travel(key);else if(await doAction('expand',0,key))travel(key)},'region-action');if(!open){b.textContent=key==='summer'?'Pro ile açılır':'Premium Pro ile açılır';b.disabled=true}else b.disabled=open?state.region===key:state.coins<reg.cost;copy.append(b);card.append(copy);grid.append(card)}wrap.append(grid);let ex=elem('article','expansion-card'),land=F.LANDS.extension,copy=elem('div');copy.append(elem('strong','',hint('Across the River','Nehir Ötesi')+' · 3 fields'),elem('small','','Build new fields across the bridge.'));let buy=actionButton(state.land.extension?'Visit fields':land.cost+' ✦ · Buy land',async()=>{if(state.land.extension||await doAction('expand',0,'extension'))travel('spring',[13.25,-2,.55])},'region-action');buy.disabled=!state.land.extension&&state.coins<land.cost;ex.append(copy,buy);wrap.append(ex,elem('p','muted','Travel is free. Your crops and animals keep growing while you explore.'));openSheet('PAPI WORLD','Explore the map',wrap,'map')}
function animalsSheet(){let w=elem('div');w.append(elem('div','map-summary',state.animals.length+' / '+F.ANIMAL_SLOTS.length+' animals · '+state.coins+' coins'));if(!state.structures.barn){w.append(elem('p','muted','Build an animal barn first.'),actionButton('Build barn',()=>{closeSheet();if(state.region!=='spring')travel('spring').then(()=>buildStructure('barn'));else buildStructure('barn')}));openSheet('FARM ANIMALS','Animal barn',w,'animals');return}
let grid=elem('div','seed-grid');for(let [key,a] of Object.entries(F.ANIMALS)){let card=elem('article','seed animal-card'),im=elem('img','seed-art');im.src='assets/animal_'+key+'.webp';im.alt=a.en;card.append(im,elem('strong','',hint(a.en,a.tr)),elem('small','',key==='chick'?'Grows into a hen in 3 min':F.ITEMS[a.product].en+' every '+a.minutes+' min'));let b=actionButton(F.level(state)<a.level?'Level '+a.level:'Buy · '+a.cost+' ✦',async()=>{if(await doAction('buyAnimal',0,key)){if(state.region==='spring'){closeSheet();FarmScene.focusWorld([3.5,-9.2,.2])}else travel('spring',[3.5,-9.2,.2])}},'region-action');b.disabled=F.level(state)<a.level||state.coins<a.cost||state.animals.length>=F.ANIMAL_SLOTS.length;if(F.tutorial(state)?.type==='animal'&&key==='chick')b.classList.add('coach-target');card.append(b);grid.append(card)}w.append(grid,actionButton('Visit animal pen',()=>travel('spring',[3.5,-9.2,.2])));openSheet('FARM ANIMALS','Buy animals',w,'animals')}
function welcomeFarm(){
 if(!F.tutorial(state)||seen.farmIntro)return;
 const body=elem('div','farm-intro');
 const hero=elem('div','farm-intro-hero');hero.append(elem('span','','🌱'),elem('strong','','Papi ile kendi çiftliğini kur!'));body.append(hero);
 body.append(elem('p','farm-intro-copy','İngilizce görevleri yerine getir, ürün yetiştir ve çiftliğini adım adım geliştir.'));
 const rows=[['🏡','Çiftliğini kur','Ev, tarla ve ahır inşa et.'],['🌾','Üret ve hasat et','Tohum ek, sula; olgunlaşan ürünleri ve hayvanlardan yumurta veya sütü topla.'],['🪙','Kazan ve geliştir','Ürünlerini pazarda sat; çiftlik altını ve satılan her ürün için +1 Farm XP kazan.'],['⭐','Yeni seviyeler aç','Çiftlik XP’siyle seviyeni yükselt, yeni ürünlere ve alanlara eriş.']];
 for(const [icon,title,copy] of rows){const row=elem('div','farm-intro-row'),text=elem('div');text.append(elem('strong','',title),elem('small','',copy));row.append(elem('span','',icon),text);body.append(row);}
 body.append(elem('p','farm-intro-note','Kazandığın her 1 Farm XP, profilindeki toplam XP’ye de eklenir. Çiftlik altını çiftliğinde kullanılır. İlerlemen hesabında kaydedilir. Rehberdeki parmağı takip edebilirsin.'));
 const start=actionButton('Rehberliğe başla →',closeSheet);start.dataset.farmIntroStart='1';start.classList.add('farm-intro-start');body.append(start);
 openSheet('PAPI FARM','Çiftlik macerasına hoş geldin!',body,'intro');
}
function farmOrder(){
 const entries=[
  ['wheat',3,'egg',2],['carrot',3,'milk',2],['tomato',3,'egg',2]
 ];
 let orderIndex=0,clock;
 function start(){
  const [crop,cropGoal,animal,animalGoal]=entries[orderIndex];
  const target={[crop]:cropGoal,[animal]:animalGoal};
  const picked={[crop]:0,[animal]:0};
  const deadline=performance.now()+90000;
  const wrap=elem('div'),meter=elem('div','dm-round-hud dm-farm-order-meter');
  const turn=elem('span','','Tur '+(orderIndex+1));
  const timer=elem('strong','dm-round-time','90 sn');
  timer.setAttribute('role','timer');meter.append(turn,timer);
  const progress=elem('p','',''),choices=elem('div','seed-grid');
  const deliver=actionButton('Siparişi teslim et',()=>{
   if(!tick()||deliver.disabled)return;
   clearInterval(clock);
   orderIndex++;
   if(orderIndex===entries.length){
    choices.replaceChildren();
    deliver.remove();
    progress.textContent='3 sipariş tamamlandı!';
    openSheet('SİPARİŞ TURU','Siparişler tamamlandı',wrap,'order');
   }else start();
  });
  const update=()=>{
   progress.textContent=Object.keys(target).map(key=>F.ITEMS[key].name+' '+picked[key]+'/'+target[key]).join(' · ');
   deliver.disabled=Object.keys(target).some(key=>picked[key]<target[key]);
  };
  const tick=()=>{
   if(sheetType!=='order'||$('modal').hidden){clearInterval(clock);return false;}
   const left=Math.max(0,Math.ceil((deadline-performance.now())/1000));
   if(timer.textContent!==left+' sn'){timer.textContent=left+' sn';meter.toggleAttribute('data-urgent',left<=10);}
   if(left)return true;
   clearInterval(clock);
   const missing=Object.keys(target).filter(key=>picked[key]<target[key]).map(key=>(target[key]-picked[key])+' '+F.ITEMS[key].name);
   progress.textContent=missing.length?'Eksik hedef: '+missing.join(', '):'Siparişi teslim etme süresi doldu.';
   choices.replaceChildren(actionButton('Tekrar dene',start));
   deliver.remove();
   return false;
  };
  const products=[crop,animal,'corn','strawberry'];
  for(let i=products.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [products[i],products[j]]=[products[j],products[i]];
  }
  for(const key of products){
   const button=actionButton(F.ITEMS[key].en,()=>{
    if(!tick())return;
    if(!(key in target)){notify('Bu ürün siparişte yok.',true);return;}
    picked[key]=Math.min(target[key],picked[key]+1);
    update();
   },'seed');
   button.prepend(art(key,'seed-art'));
   choices.append(button);
  }
  wrap.append(meter,progress,choices,deliver);
  update();
  openSheet('SİPARİŞ TURU','Tur '+(orderIndex+1)+' · Ürünleri kasaya koy',wrap,'order');
  clock=setInterval(tick,150);
 }
 const intro=elem('div');
 intro.append(elem('p','','90 saniyede siparişteki İngilizce ürünleri seç, kasayı doldur ve teslim et.'),actionButton('Başla', start));
 openSheet('SİPARİŞ TURU','Çiftlik siparişleri',intro,'order');
}
$('farm-order').onclick=farmOrder;
function settings(){let w=elem('div');for(let [key,label] of [['sound','Sound & English voice'],['music','Farm music']]){let row=elem('label','setting-row',label),check=document.createElement('input');check.type='checkbox';check.checked=state.settings[key];check.onchange=()=>{state.settings[key]=check.checked;if(key==='sound'&&!check.checked&&'speechSynthesis'in window)speechSynthesis.cancel();if(key==='music')syncMusic();save()};row.append(check);w.append(row)}w.append(elem('p','muted','Your farm is saved to your Diji-Medu account. Crops and animals keep growing when you are away.'),elem('p','muted','Farm XP is also added to your personal learning XP. Farm coins remain separate from profile gold.'));openSheet('FARM SETTINGS','Settings',w,'settings')}
async function guideAction(){if(busy||!FarmScene.meta)return;let g=F.tutorial(state);if(!g)return;if(state.region!=='spring'){await travel('spring');if(state.region!=='spring')return}if(g.type==='structure')buildStructure(g.key);else if(g.type==='field'){modeChange('plant');FarmScene.focusWorld(FarmScene.meta?.plots[g.idx]);selectPlot(g.idx)}else if(g.type==='plant'){let i=g.idx;if(i>=0){modeChange('plant');FarmScene.focusWorld(FarmScene.meta?.plots[i]);selectPlot(i)}else notify('Harvest a crop or build another field to make room.')}else if(g.type==='water'||g.type==='harvest'){let i=g.idx;if(i>=0&&(g.type!=='harvest'||F.ready(state.plots[i]))){modeChange(g.type);FarmScene.focusWorld(FarmScene.meta?.plots[i]);selectPlot(i)}else{modeChange('plant');let j=state.plots.findIndex((p,i)=>i<6&&!p&&F.isPlotOpen(state,i));if(j>=0)selectPlot(j)}}else if(g.type==='sell'){if(state.inventory.wheat>0)sellSheet('wheat');else inventorySheet(true)}else if(g.type==='animal')animalsSheet()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{coach(b.dataset.mode);modeChange(b.dataset.mode)});document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{coach(b.dataset.panel);return b.dataset.panel==='map'?mapSheet():b.dataset.panel==='animals'?animalsSheet():inventorySheet(b.dataset.panel==='market')});
$('settings').onclick=settings;$('listen').onclick=()=>speak(F.tutorial(state)?.text||F.TASKS[state.task]?.text||'Great job, farmer!');$('hint').onclick=()=>{state.settings.help=!state.settings.help;save();render()};$('guide-action').onclick=guideAction;$('guide-skip').onclick=()=>doAction('skipGuide',0);$('close-sheet').onclick=closeSheet;$('modal').onclick=e=>{if(e.target===$('modal'))closeSheet()};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();if(e.key==='Tab'&&!$('modal').hidden){let buttons=[...$('modal').querySelectorAll('button:not(:disabled),input:not(:disabled)')];if(buttons.length){if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus()}}}});
$('rotate-left').onclick=()=>FarmScene.rotate(-1);$('rotate-right').onclick=()=>FarmScene.rotate(1);$('zoom').onclick=()=>FarmScene.zoom(1);$('zoom-out').onclick=()=>FarmScene.zoom(-1);$('camera-reset').onclick=()=>FarmScene.resetCamera();
for(const id of ['settings','listen','hint','rotate-left','rotate-right','zoom','zoom-out','camera-reset'])$(id).addEventListener('click',()=>coach(id));
 const layout=()=>{const app=document.querySelector('.app'),top=document.querySelector('.top'),head=document.querySelector('.game-head'),mission=document.querySelector('.mission');app.style.setProperty('--head-y',(top.offsetTop+top.offsetHeight+8)+'px');app.style.setProperty('--mission-y',(head.offsetTop+head.offsetHeight+7)+'px');app.style.setProperty('--controls-y',(mission.offsetTop+mission.offsetHeight+8)+'px')};
 const ro=new ResizeObserver(layout);for(const el of document.querySelectorAll('.app,.top,.game-head,.mission'))ro.observe(el);layout();
save();modeChange('plant');render();FarmScene.init();welcomeFarm();queueGuideHand(true);let previous=state.plots.map(p=>F.ready(p));setInterval(()=>{let now=state.plots.map(p=>F.ready(p)),changed=now.some((v,i)=>v!==previous[i]);previous=now;renderPlots();if(F.tutorial(state)){let g=F.tutorial(state);if(g?.type==='harvest')render()}FarmScene.setState(state,changed);queueGuideHand(true)},1000);
})();
