const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {chromium}=require('playwright');
const read=p=>fs.readFileSync(path.join(__dirname,'../ingilizce',p),'utf8');

test('spring is explicit, not a global observer; active games and reduced motion stay quiet',async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.setContent('<main id="rank"><button class="dm-open-place" data-lig-person="Papi"><span class="dm-open-step" style="height:80px;display:block">1</span></button></main>');
  await page.evaluate(()=>{window.calls=[];const original=Element.prototype.animate;Element.prototype.animate=function(frames,opts){window.calls.push({className:this.className,frames,opts});return original.call(this,frames,opts);};});
  await page.addScriptTag({path:path.join(__dirname,'../ingilizce/content-spring.js')});
  await page.evaluate(()=>{document.body.insertAdjacentHTML('beforeend','<button class="dm-dv3-card">Düello</button>');});
  await page.waitForTimeout(80);
  assert.equal(await page.evaluate(()=>window.calls.length),0);
  await page.evaluate(()=>window.dmContentSpring.podium(document.querySelector('#rank'),'weekly'));
  assert.equal(await page.evaluate(()=>window.calls.length),1);
  assert.equal(await page.evaluate(()=>window.calls[0].frames[0].scale),'1 .18');
  await page.evaluate(()=>window.dmContentSpring.podium(document.querySelector('#rank'),'weekly'));
  assert.equal(await page.evaluate(()=>window.calls.length),1);
  await page.evaluate(()=>{document.documentElement.classList.add('dm-game-playing');window.dmContentSpring.podium(document.querySelector('#rank'),'alltime');});
  assert.equal(await page.evaluate(()=>window.calls.length),1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{document.documentElement.classList.remove('dm-game-playing');window.dmContentSpring.podium(document.querySelector('#rank'),'alltime');});
  assert.equal(await page.evaluate(()=>window.calls.length),1);
 }finally{await browser.close()}
});
test('legacy route only opens shell for the new parkur, and preserves old route read',async()=>{
 const s=read('app-js/i08-rgb.js'),start=s.indexOf('  window.dunyaAc = async function () {'),end=s.indexOf('  window.dunyaKapat',start);
 let reads=0,draws=0,modern=true;
 const context={window:{},$:()=>({classList:{add(){},contains:c=>c==='bz-yeni'&&modern}}),dcTumTamEkranlariKapat(){},dcBottomNavSenkronize(){},dunyaCiz(){draws++},async ilerlemeGetir(){reads++}};
 vm.runInNewContext(s.slice(start,end),context);
 await context.window.dunyaAc(); assert.equal(reads,0);assert.equal(draws,0);
 modern=false;await context.window.dunyaAc();assert.equal(reads,1);assert.equal(draws,2);
});
test('word bank coalesces cold requests and reuses an available in-memory catalog',async()=>{
 const s=read('app-js/i01-raporlarimac.js'),start=s.indexOf('let dijiWordBankPending = null;'),end=s.indexOf('async function dijiKelimeHavuzunuYukleTek()',start);
 let requests=0,resolve;
 const ctx={window:{},dijiKelimeHavuzunuYukleTek:()=>{requests++;return new Promise(r=>{resolve=r})}};
 vm.runInNewContext(s.slice(start,end)+';window.loadBank=dijiKelimeHavuzunuYukle;',ctx);
 const a=ctx.window.loadBank(),b=ctx.window.loadBank();assert.equal(a,b);assert.equal(requests,1);
 const catalog=[{en:'hello',tr:'merhaba'}];ctx.window.masterKelimeHavuzu=catalog;resolve(catalog);await a;
 assert.equal(await ctx.window.loadBank(),catalog);assert.equal(requests,1);
});
test('unified refresh preserves an owned/token-scoped render and checks authoritative frontier',()=>{
 const s=read('oyna-v2.js'),school=read('app-js/i24-oku.js');
 assert.match(s,/routeMap\.owner===who\(\)&&routeMap\.token===routeToken\(\)/);
 assert.match(s,/info\.routeFrontier>info\.routeOrder\.length/);
 assert.match(s,/if\(root\.querySelector\('\.rt-medal-stop'\)\)return/);
 assert.match(school,/schoolProgressToken===token/);
 assert.match(school,/window\.dijiKelimeHavuzunuYukle\|\|window\.kelimeHavuzuYukle/);
 assert.doesNotMatch(read('content-spring.js'),/new MutationObserver/);
});
