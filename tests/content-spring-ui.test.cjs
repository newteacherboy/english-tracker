const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
test('late cards spring, podium rises, cached copies are quiet, games and reduced motion are skipped',async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.setContent('<style>.tab-content:not(.active){display:none} .dm-open-place,.dm-dv3-card,.tp-home-card{display:block;margin:10px;width:160px;min-height:45px}.dm-open-step{display:block;height:80px}.dm-lig-avatar{display:block;height:34px}</style><main id="tab-meduakis" class="tab-content active"></main><section id="dmDuelHome" hidden></section><section id="tpTeacherHome" hidden></section>');
  await page.evaluate(()=>{
   window.calls=[];
   const original=Element.prototype.animate;
   Element.prototype.animate=function(frames,opts){window.calls.push({className:this.className,frames,opts});return original.call(this,frames,opts);};
  });
  await page.addScriptTag({path:path.join(__dirname,'../ingilizce/content-spring.js')});
  await page.evaluate(()=>{document.querySelector('#tab-meduakis').innerHTML='<button class="dm-open-place" data-lig-person="Papi"><span class="dm-lig-avatar">Papi</span><span class="dm-open-step">1</span></button>'});
  await page.waitForFunction(()=>window.calls.length===2);
  let calls=await page.evaluate(()=>window.calls);
  assert.equal(calls.find(c=>c.className==='dm-open-step').frames[0].scale,'1 .08');
  assert.equal(calls.find(c=>c.className==='dm-lig-avatar').frames[0].translate,'0 80px');
  await page.evaluate(()=>{const e=document.querySelector('#tab-meduakis');e.innerHTML=e.innerHTML});
  await page.waitForTimeout(140);
  assert.equal(await page.evaluate(()=>window.calls.length),2);
  await page.evaluate(()=>{const e=document.querySelector('#dmDuelHome');e.innerHTML='<button class="dm-dv3-card">Kelime Golü</button>';e.hidden=false});
  await page.waitForFunction(()=>window.calls.length===3);
  calls=await page.evaluate(()=>window.calls);
  assert.equal(calls[2].opts.duration,420);
  await page.evaluate(()=>{const e=document.querySelector('#tpTeacherHome');e.hidden=false;e.innerHTML='<div class="tp-home-card">Sınıflarım</div>'});
  await page.waitForFunction(()=>window.calls.length===4);
  assert.equal(await page.evaluate(()=>window.calls[3].opts.duration),240);
  await page.evaluate(()=>{document.documentElement.classList.add('dm-game-playing');document.querySelector('#dmDuelHome').insertAdjacentHTML('beforeend','<button class="dm-dv3-card">Oyun içinde</button>')});
  await page.waitForTimeout(140);
  assert.equal(await page.evaluate(()=>window.calls.length),4);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{document.documentElement.classList.remove('dm-game-playing');document.querySelector('#dmDuelHome').insertAdjacentHTML('beforeend','<button class="dm-dv3-card">Hareket azalt</button>')});
  await page.waitForTimeout(140);
  assert.equal(await page.evaluate(()=>window.calls.length),4);
 }finally{await browser.close()}
});
