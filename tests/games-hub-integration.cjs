require('./_index-source.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
(async()=>{
const base=path.resolve(__dirname,'../ingilizce'),source=fs.readFileSync(process.env.GAMES_REAL_INDEX||path.join(base,'index.html'),'utf8');
const styles=[...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join('\n');
const start=source.indexOf('<div id="tab-aktiviteler"'),end=source.indexOf('<div id="tab-konusmapratigi"',start);
const markup=source.slice(start,end).replace('class="dc-fullscreen-overlay"','class="dc-fullscreen-overlay active"');
const legacyStart=source.indexOf('  const KART = ['),legacyEnd=source.indexOf('  /* Oyun pencerelerinin başlıkları */',legacyStart);
assert(legacyStart>0&&legacyEnd>legacyStart);
const legacy=source.slice(legacyStart,legacyEnd);
const shelfIds=()=>page.locator(".gg-shelf-card:visible").evaluateAll(cards=>cards.map(card=>card.dataset.ggSource));
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']}),page=await browser.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.route('https://games.test/**',r=>{const file=new URL(r.request().url()).pathname.slice(1);if(file){const asset=path.join(base,file);return /\.(svg|webp|png|woff2)$/.test(file)&&!fs.existsSync(asset)?r.fulfill({status:404,body:''}):r.fulfill({path:asset});}return r.fulfill({contentType:'text/html',body:'<!doctype html><html data-dm-theme="night"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles+'</style><link rel="stylesheet" href="approved-centre.css"><link rel="stylesheet" href="activity-ui.css"><link rel="stylesheet" href="papi-wallet.css"><link rel="stylesheet" href="day-night-theme.css"><style>body{margin:0!important}#tab-aktiviteler{display:block!important;position:static!important;inset:auto!important;height:auto!important;min-height:100vh}#tab-aktiviteler .dc-focus-card{width:100%;margin:0 auto!important}</style></head><body>'+markup+'<div class="yb-fw gor">Yardım</div><script>window.dmTeacherPortalMode=location.search==="?teacher";window.aktifOgrenciAdi="Mert";localStorage.setItem("ing_token","fixture");window.yo={altin:129};window.genelEnerjiKalan=14;window.genelEnerjiMax=30;window.dmProgression={level:()=>11,allowed:()=>true};window.dmMeduPro={api:async()=>({liste:[],serverNow:new Date().toISOString()})};</script><link rel="stylesheet" href="mola-vakti.css"><link rel="stylesheet" href="kelime-golu.css"><script src="activity-ui.js"></script><script src="mola-chapters.js"></script><script src="mola-core.js"></script><script src="mola-vakti.js"></script><script src="kelime-golu.js"></script><script src="papi-wallet.js"></script><script>(function(){'+legacy+'})();</script></body></html>'});});
const fishing='papi-balikci-sinif';
const catalog=()=>page.locator('.gg-overview>[data-gg-source]:visible').evaluateAll(x=>x.map(e=>e.dataset.ggSource));
const launches=()=>page.locator('.gg-overview>.papi-farm-launch:visible').evaluateAll(x=>x.map(e=>[e.dataset.ggSource,e.className,e.querySelector('img')?.getAttribute('src')]));
for(const width of [320,390,768,1180]){
 await page.setViewportSize({width,height:844});
 await page.goto('https://games.test/');
 await page.waitForSelector('.gg-overview .gg-featured-goal');
 assert.equal(await page.locator('.az-grid2x2>.ak-acik:visible,.az-grid2x2>.ak-etiket:visible').count(),0,'Legacy descriptions stay out of the catalog');
 assert.equal(await page.locator('[data-gg-main]:visible').count(),0);
 assert.equal(await page.locator('#ggOnlineTab').count(),0);
 assert.equal(await page.locator('.yb-fw:visible').count(),0);
 const learnerCards=await catalog(),learnerLaunches=await launches();
 assert(learnerCards.includes('papi-sapan'));
 assert(learnerCards.includes('kelimeGoluSolo'));
 assert.equal(new Set(learnerCards).size,learnerCards.length);
 await page.goto('https://games.test/?teacher');
 assert.equal(await page.locator('[data-gg-main][aria-pressed=true]').textContent(),'Sınıf Oyunları');
 await page.locator('[data-gg-main=all]').click();
 await page.getByRole('dialog',{name:'Öğrenci hesabı gerekiyor'}).getByRole('button',{name:'Tamam'}).click();
 await page.waitForSelector('.gg-overview .gg-featured-goal');
 assert.deepEqual(await page.locator('[data-gg-main]:visible').allTextContents(),['Oyunlar','Sınıf Oyunları','Konu Oyunları']);
 assert.equal(await page.locator('.gg-tabs button:visible').count(),0);
 assert.deepEqual(await catalog(),[...learnerCards.filter(id=>id!=='papi-kelime-avi'),fishing]);
 assert.deepEqual(await launches(),learnerLaunches.filter(([id])=>id!=='papi-kelime-avi'));
 await page.evaluate(()=>{
  for(const [id,title] of [['papiCardsActivity','Papi Kartları'],['wordWheelActivity','Papi’nin Kelime Çarkı']]){
   const b=document.createElement('button');b.className='az-gcard';b.id=id;b.innerHTML='<div class="az-gcard-title">'+title+'</div>';document.querySelector('.az-grid2x2').append(b);
  }
 });
 await page.locator('[data-gg-main=free]').click();
 assert.deepEqual(await shelfIds(),['papiDortnalaClassroom','papiBalonActivity','castleWarsActivity','tugOfWarActivity','papiCardsActivity','wordWheelActivity','sentenceRaceActivity','kelimeGoluDuo',fishing]);
 assert.equal(await page.locator('[data-gg-source=sentenceRaceActivity] .gg-cover img').getAttribute('src'),'games-assets/cumle-yarisi-cover.svg');
 await page.locator('[data-gg-main=all]').click();
 await page.getByRole('dialog',{name:'Öğrenci hesabı gerekiyor'}).getByRole('button',{name:'Tamam'}).click();
 assert.deepEqual(await catalog(),[...learnerCards.filter(id=>id!=='papi-kelime-avi'),fishing]);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');
 console.log('PASS integrated Games catalog and class games at '+width+'px');
}
assert.deepEqual(errors,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
