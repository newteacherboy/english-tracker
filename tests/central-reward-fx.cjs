const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.DIJI_CHROMIUM,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:320,height:640}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://rewards.test/**',r=>r.fulfill({body:'<!doctype html><body><button id="answer">Yanıtla</button></body>',contentType:'text/html'}));
 await page.goto('https://rewards.test/');
 await page.evaluate(()=>{
   window.aktifOgrenciAdi='Fixture';window.yo={altin:13,totalXp:100};window.genelEnerjiKalan=20;
   window.notes=[];window.resumes=0;window.AudioContext=class{
     constructor(){this.state='suspended';this.currentTime=0;this.destination={};}
     resume(){window.resumes++;this.state='running';return Promise.resolve();}
     createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
     createOscillator(){return{frequency:{set value(n){window.notes.push(n)}},connect(g){return g},start(){},stop(){},disconnect(){}};}
   };
 });
 for(const file of ['member-polish.js','odul-animasyon.js'])await page.addScriptTag({path:path.resolve('ingilizce',file)});
 await page.addStyleTag({path:path.resolve('ingilizce/odul-animasyon.css')});
 await page.addStyleTag({path:path.resolve('ingilizce/portal-base-extracted.css')});
 await page.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<div id="pbToastOverlay" class="pb-toast-overlay">Bildirim</div>');
 });
 await page.locator('#answer').click();
 assert(await page.evaluate(()=>resumes>0),'touch/click unlock');
 assert.equal(await page.locator('.dm-reward-center').count(),0,'initial balances do not celebrate');
 await page.evaluate(()=>{yo.totalXp+=5;yo.altin+=3;dmRewardFx.capture();});
 await page.waitForTimeout(450);
 assert.equal(await page.locator('.dm-reward-center').count(),0,'individual answer gains stay silent');
 await page.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<div id="underlay" class="parkur-overlay">Parkur</div><div id="result" role="dialog">Sonuç</div>');
  dmRewardFx.result({xp:5,gold:3},'game:finished-run');
 });
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.dm-reward-center').count(),0,'result panel blocks the reward');
 await page.locator('#result').evaluate(el=>el.remove());
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.dm-reward-center').count(),0,'underlying panel still blocks the reward');
 await page.locator('#underlay').evaluate(el=>el.hidden=true);
 await page.waitForFunction(()=>document.querySelector('[data-gain=xp]')?.textContent==='+5');
 assert.equal(await page.locator('[data-gain=gold]').textContent(),'+3');
 const box=await page.locator('.dm-reward-center-panel').boundingBox();
 assert(box.x>=0&&box.x+box.width<=320&&box.y>=0&&box.y+box.height<=640);
 assert.equal(await page.locator('.dm-reward-center').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
 const cueCount=await page.evaluate(()=>notes.length);assert(cueCount>0);
 await page.evaluate(()=>dmRewardFx.capture());assert.equal(await page.evaluate(()=>notes.length),cueCount);
 await page.waitForFunction(()=>!document.querySelector('.dm-reward-center'));
 await page.evaluate(()=>dmRewardFx.result({xp:5,gold:3},'game:finished-run'));
 assert.equal(await page.locator('.dm-reward-center').count(),0,'repeated result does not celebrate twice');
 for(const game of ['parkur','duel','surf']){
  await page.evaluate(game=>{document.body.dataset.game=game;yo.totalXp+=5;genelEnerjiKalan++;document.dispatchEvent(new Event('dm:state'));},game);
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.dm-reward-center').count(),0,game+' stays silent during play');
 }

 await page.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<dialog id="gift">Hediye</dialog>');
  document.getElementById('gift').showModal();
  genelEnerjiKalan+=24;dmRewardFx.capture({daily:true,amount:24});
 });
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.dm-reward-center').count(),0,'daily gift waits for its dialog to close');
 await page.locator('#gift').evaluate(el=>el.close());
 await page.waitForFunction(()=>document.querySelector('[data-gain=energy]')?.textContent==='+24');
 assert.match(await page.locator('.dm-reward-center-title').textContent(),/GÜNLÜK/);
 await page.evaluate(()=>dmRewardFx.capture());
 assert.equal(await page.locator('[data-gain=energy]').textContent(),'+24');
 await page.waitForFunction(()=>!document.querySelector('.dm-reward-center'));
 await page.evaluate(()=>{genelEnerjiKalan-=10;dmRewardFx.capture()});assert.equal(await page.locator('.dm-reward-center').count(),0);
 await page.evaluate(()=>{
  document.getElementById('underlay').hidden=false;
  dmRewardFx.result({xp:99},'game:old-account');
  aktifOgrenciAdi='Second';yo={altin:900,totalXp:5000};dmRewardFx.capture();
  document.getElementById('underlay').remove();
 });
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.dm-reward-center').count(),0,'account switch never rewards old balance');
 await page.evaluate(()=>{yo.totalXp=6000;yo.altin=950;dmRewardFx.sync('xp','gold');dmRewardFx.capture();});
 assert.equal(await page.locator('.dm-reward-center').count(),0,'profile hydration never rewards existing balances');
 await page.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<div id="dmDalgaSorfuOverlay">Sörf sonucu</div>');
  dmRewardFx.result({xp:8},'surf:waiting-for-close');
 });
 await page.waitForTimeout(300);
 assert.equal(await page.locator('.dm-reward-center').count(),0,'Surf result waits until the overlay closes');
 await page.locator('#dmDalgaSorfuOverlay').evaluate(el=>el.hidden=true);
 await page.waitForFunction(()=>document.querySelector('[data-gain=xp]')?.textContent==='+8');
 await page.waitForFunction(()=>!document.querySelector('.dm-reward-center'));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>{localStorage.setItem('dm_sound_muted','1');window.beforeMute=notes.length;yo.totalXp+=12;dmRewardFx.capture();dmRewardFx.result({xp:12},'surf:finished-run');dmAnswerFeedback(true);dmAnswerAudio.cue('duelAccept');dmAnswerAudio.cue('duelStart');});
 await page.waitForFunction(()=>document.querySelector('[data-gain=xp]')?.textContent==='+12');
 assert.equal(await page.evaluate(()=>notes.length),await page.evaluate(()=>beforeMute),'mute applies to all sounds');
 await page.evaluate(()=>{localStorage.removeItem('dm_sound_muted');notes.length=0;dmAnswerFeedback(true);dmAnswerFeedback(false);dmAnswerAudio.cue('duelAccept');dmAnswerAudio.cue('duelStart');});
 assert.deepEqual(await page.evaluate(()=>notes.slice(0,5)),[523,659,784,220,155]);
 assert.equal(await page.evaluate(()=>notes.length),13);
 assert.deepEqual(errors,[]);console.log('PASS center reward, accurate deltas, daily claim, mobile bounds, account changes, reduced motion, answer and duel cues, mute');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
