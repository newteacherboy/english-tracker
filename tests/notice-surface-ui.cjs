/* Real Chromium verifies shared bottom sheet layouts and layout under concurrent delivery. */
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve('ingilizce');
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{res.setHeader('Content-Type',file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':'text/plain');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(base+'/');await page.setContent('<!doctype html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#dff5ef"><main id="panel-alani" style="display:block;height:100vh;background:linear-gradient(#b5e7f3,#e9f8d5)"><h1 style="padding:20px;font:900 26px system-ui;color:#13726c">Diji-Medu</h1></main></body></html>');await page.addStyleTag({content:'@layer dmNoticeSurface,bilgiIslands;'});for(const name of ['notice-sharing.css','papi-feedback.css','experience-ui.css','duel-arena.css'])await page.addStyleTag({url:base+'/'+name});await page.addStyleTag({url:base+'/notice-surface.css'});
await page.evaluate(()=>{localStorage.setItem('ing_token','owner');window.inActivity=false;window.dmPapiNotices={inActivity:()=>inActivity};window.soundEvents=[];window.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={};}createOscillator(){return {frequency:{setValueAtTime(){}},connect(){},start(){soundEvents.push('tone')},stop(){},disconnect(){}}}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}};});await page.addScriptTag({url:base+'/holiday-splashes/papi-intro.js'});await page.addScriptTag({url:base+'/baby-papi-webgl.js'});
await page.evaluate(()=>{
 const mount=DMBabyPapi3D.mount;
 window.mascotMoods=[];
 window.mascotStops=0;
 DMBabyPapi3D.mount=canvas=>{
  const renderer=mount(canvas);
  return renderer&&{
   setMood(mood){mascotMoods.push(mood);renderer.setMood(mood);},
   destroy(){mascotStops++;renderer.destroy();}
  };
 };
});
await page.addScriptTag({url:base+'/notice-surface.js'});
await page.mouse.click(350,600);
async function bottom(text){await page.evaluate(t=>{const el=document.createElement('div');el.id='duyuruOverlay';el.style.display='flex';el.innerHTML='<section class="duy3-card"><button class="duy3-close">×</button><span class="duy3-tag">ÖĞRETMEN DUYURUSU</span><h3>Birlikte tekrar yapalım!</h3><div class="duy3-msg"></div><button class="duy3-btn">Tamam</button></section>';el.querySelector('.duy3-msg').textContent=t;el.querySelectorAll('button').forEach(b=>b.onclick=()=>{window.ack=(window.ack||0)+1;el.remove();});document.body.append(el);},text);await page.waitForSelector('#duyuruOverlay.dm-notice-visible');await page.locator('#duyuruOverlay .dm-notice-panel').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));}
await bottom('Yarın derste öğrendiğimiz kelimeleri tekrar edeceğiz.');
const mascot=page.locator('#duyuruOverlay .dm-notice-hero');
assert.equal(await mascot.locator('canvas').count(),1);
assert.equal(await page.evaluate(()=>mascotMoods.at(-1)),'notice-greet');
assert.equal(await mascot.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
const firstFrame=await mascot.screenshot();
await page.waitForTimeout(340);
assert(!firstFrame.equals(await mascot.screenshot()),'3D Papi changes frames');
assert.equal(await page.evaluate(()=>soundEvents.length),2);
await page.evaluate(()=>dmNoticeSurface.notify('Arkadaşından yeni bir mesaj var',{title:'Öğretmeninden mesaj var',duration:0}));assert.equal(await page.locator('.dm-notice-visible').count(),1);assert.equal(await page.locator('.dm-notice-waiting').count(),1);
fs.mkdirSync('/tmp/papi-notice-ui',{recursive:true});await page.screenshot({path:'/tmp/papi-notice-ui/bottom-phone.png'});
await page.locator('#duyuruOverlay .duy3-btn').click();await page.waitForSelector('[data-notice-size=compact].dm-notice-visible');await page.locator('[data-notice-size=compact] .dm-notice-panel').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));assert.equal(await page.evaluate(()=>ack),1);assert.equal(await page.evaluate(()=>mascotStops),1);assert.equal(await page.locator('.dm-notice-visible').count(),1);assert.equal(await page.evaluate(()=>soundEvents.length),6);
await page.screenshot({path:'/tmp/papi-notice-ui/top-phone.png'});
await page.locator('.dm-notice-visible .dm-notice-close').click();await page.waitForFunction(()=>!document.querySelector('.dm-notice-visible'));assert.equal(await page.evaluate(()=>soundEvents.length),8);
for(const [message,mood] of [['Tebrikler, bir ödül kazandın!','notice-celebrate'],['Dikkat, bağlantı kurulamadı.','notice-concerned']]){
 await bottom(message);
 assert.equal(await page.evaluate(()=>mascotMoods.at(-1)),mood);
 await page.locator('.duy3-btn').click();
 await page.waitForFunction(()=>!document.querySelector('.dm-notice-visible'));
}
for(const [width,height]of [[320,568],[390,844],[768,1024],[844,390]]){
 await page.setViewportSize({width,height});await bottom(('Çok uzun bir duyuru metni. Kelimeleri birlikte tekrar ediyoruz. ').repeat(65));
 const fit=await page.locator('.dm-notice-panel').evaluate(panel=>{const r=panel.getBoundingClientRect(),hero=panel.querySelector('.dm-notice-hero').getBoundingClientRect(),copy=panel.querySelector('.dm-notice-copy'),cr=copy.getBoundingClientRect(),close=panel.querySelector('.dm-notice-close').getBoundingClientRect();return {r:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},inViewport:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,scrolls:copy.scrollHeight>copy.clientHeight,copyBelowHero:cr.top>=hero.bottom-1,closeInBounds:close.right<=r.right&&close.top>=r.top,overflow:panel.scrollWidth>panel.clientWidth+1};});
 assert(fit.inViewport,JSON.stringify({width,height,fit}));assert(fit.scrolls,JSON.stringify(fit));assert(fit.copyBelowHero);assert(fit.closeInBounds);assert(!fit.overflow);await page.locator('.duy3-btn').scrollIntoViewIfNeeded();assert(await page.locator('.duy3-btn').isVisible());assert(await page.locator('.duy3-btn').evaluate(b=>b.closest('.dm-notice-actions')&&getComputedStyle(b,'::after').animationName==='dmNoticeShine'));await page.screenshot({path:`/tmp/papi-notice-ui/long-${width}.png`});await page.locator('.duy3-btn').click();await page.waitForFunction(()=>!document.querySelector('.dm-notice-visible'));
}
await page.evaluate(()=>{
 const lock=document.createElement('div');lock.id='dmLevelAccess';
 lock.innerHTML='<section class="dm-level-access"><button aria-label="Kapat">×</button><h2>Bu özellik 20. seviyede açılır</h2><button data-early-plan>Premium Pro ile Aç</button><button>Seviye kazanarak devam et</button></section>';
 lock.querySelector('[aria-label="Kapat"]').onclick=()=>lock.remove();
 lock.querySelector('[data-early-plan]').onclick=()=>{window.planClicked=true;lock.remove();};
 document.body.append(lock);
});
const lock=page.locator('#dmLevelAccess[data-notice-size=balanced][data-notice-mood=curious].dm-notice-visible');
await lock.waitFor();
assert.equal(await page.evaluate(()=>mascotMoods.at(-1)),'notice-curious');
await page.emulateMedia({reducedMotion:'reduce'});
await lock.locator('.dm-notice-hero img').waitFor();
await page.waitForFunction(()=>document.querySelector('#dmLevelAccess .dm-notice-hero img')?.naturalWidth>0);
assert.equal(await lock.locator('canvas').count(),0);
await page.emulateMedia({reducedMotion:'no-preference'});
await lock.locator('canvas').waitFor();
assert.equal(await lock.locator('.dm-notice-actions button').count(),2);
await lock.locator('[data-early-plan]').click();
assert.equal(await page.evaluate(()=>planClicked),true);
await page.evaluate(()=>{
 const invite=document.createElement('aside');invite.className='ld-invite dm-compact-invite dm-race-invite ld-in';
 invite.innerHTML='<img class="dm-invite-art" src="kelime-yarisi/starting-grid.svg" alt=""><div class="ld-invite-copy"><b>Canlı yarış daveti</b><span>Örnek oyuncu seni çağırıyor.</span></div><div class="ld-invite-actions"><button class="ld-invite-yes">Katıl</button><button class="ld-invite-no">Geç</button></div><div class="ld-invite-bar"><i></i></div>';
 invite.querySelector('.ld-invite-yes').onclick=()=>{window.inviteAccepted=true;invite.remove();};
 invite.querySelector('.ld-invite-no').onclick=()=>invite.remove();
 document.body.append(invite);
});
const invite=page.locator('.dm-race-invite[data-notice-mood=excited].dm-notice-visible');
await invite.waitFor();
assert.equal(await invite.locator('.dm-invite-art').count(),0);
assert.equal(await page.evaluate(()=>mascotMoods.at(-1)),'notice-excited');
assert.equal(await invite.locator('.dm-notice-actions button').count(),2);
await invite.getByRole('button',{name:'Katıl'}).click();
assert.equal(await page.evaluate(()=>inviteAccepted),true);
await page.evaluate(()=>{inActivity=true;dmNoticeSurface.notify('Ders bitince göster',{duration:700});});await page.waitForTimeout(1100);assert.equal(await page.locator('.dm-notice-visible').count(),0);await page.evaluate(()=>inActivity=false);await page.waitForSelector('.dm-notice-visible');await page.waitForFunction(()=>!document.querySelector('[data-notice-message="Ders bitince göster"]'));
await page.evaluate(()=>{inActivity=true;dmNoticeSurface.notify('Eski hesabın bildirimi');localStorage.setItem('ing_token','next-owner');});await page.waitForFunction(()=>!document.querySelector('.dm-notice-managed'));
console.log('Bottom sheet queue, actions, sound, account isolation and four viewport layouts passed.');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
