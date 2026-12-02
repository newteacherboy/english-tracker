const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']}),page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const base=path.resolve(__dirname,'../ingilizce');
await page.route('https://games.test/**',r=>{const name=new URL(r.request().url()).pathname.slice(1);if(name){const asset=path.join(base,name);return /\.(svg|webp|png|woff2)$/.test(name)&&!fs.existsSync(asset)?r.fulfill({status:404,body:''}):r.fulfill({path:asset});}return r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="approved-centre.css"><link rel="stylesheet" href="activity-ui.css"><style>body{margin:0}.az-gcard{display:grid!important}.dc-focus-card{width:100%}</style></head><body><section id="tab-aktiviteler" class="dc-fullscreen-overlay active"><div class="dc-focus-card"><div class="az-grid2x2"><button class="az-gcard" onclick="kelimeYarismasiAc()"><div class="az-gcard-title">Kelime Laboratuvarı</div></button><button class="az-gcard" onclick="hafizaOyunAc()"><div class="az-gcard-title">Hafıza Sandığı</div></button><button class="az-gcard" onclick="boslukOyunAc()"><div class="az-gcard-title">Eksik Harf</div></button><button class="az-gcard" onclick="asmacaOyunAc()"><div class="az-gcard-title">Harf Avı</div></button><button class="az-gcard" onclick="dikteAc()"><div class="az-gcard-title">Kulak Dedektifi</div></button><button class="az-gcard" id="dmUcusteKart"><div class="az-gcard-title">Kelime Uçuşu</div></button></div></div></section><nav style="position:fixed;bottom:0;height:80px;background:white;width:100%">Mevcut alt menü</nav><script>window.apiURL='https://games.test/diji-api';window.aktifOgrenciAdi='Mert';localStorage.setItem('ing_token','fixture');window.yo={altin:97};window.genelEnerjiKalan=30;window.genelEnerjiMax=30;window.lvl=12;window.calls=[];window.DijiProgressionCatalog={gates:{oyun_kelime:3,oyun_hafiza:6,oyun_bosluk:11,oyun_asmaca:14,oyun_dikte:24},functions:{}};window.dmProgression={level:()=>lvl,allowed:c=>lvl>=(DijiProgressionCatalog.gates[c]||1),require:()=>calls.push('locked')};for(const n of ['kelimeYarismasiAc','hafizaOyunAc','boslukOyunAc','asmacaOyunAc','dikteAc'])window[n]=()=>calls.push(n);window.papizzleAc=()=>calls.push('papizzle');window.dmArenaAc=()=>calls.push('matches');window.meduAkisAc=()=>calls.push('friends');window.dmMeduPro={api:async(op)=>({liste:[{ad:'Ayşe',online:true,seenAt:new Date().toISOString()}],serverNow:new Date().toISOString()}),sheet:()=>({body:document.createElement('div'),p:{},close(){}}),games:{ucus:['Kelime Uçuşu']}};</script><script src="activity-ui.js"></script></body></html>`});});
await page.route('**/premium-games',r=>r.fulfill({json:{ok:true,plan:'free',remaining:1}}));
const visibleCards=()=>page.locator('.gg-overview [data-gg-source]:visible');
const classroom=['castleWarsActivity','tugOfWarActivity','papiCardsActivity','wordWheelActivity','sentenceRaceActivity','kelimeGoluDuo'];
const classroomNames=['Kale Savaşları 3D','Halat Çekme Stadyumu','Papi Kartları','Papi’nin Kelime Çarkı','Cümle Yarışı','Kelime Golü'];
const ids=()=>visibleCards().evaluateAll(cards=>cards.map(card=>card.dataset.ggSource));
for(const [width,height] of [[320,640],[390,844],[768,844],[1180,844]]){
 await page.setViewportSize({width,height});
 await page.goto('https://games.test/');
 await page.evaluate(()=>{
  window.premiumKelimeEslestirmeAc=()=>calls.push('personal-game');
  document.querySelector('.az-grid2x2').insertAdjacentHTML('beforeend','<button id="premiumWordMatchActivity" class="az-gcard" onclick="premiumKelimeEslestirmeAc()">Candy Papiş</button>');
  dmGamesUI.enter();
 });
 assert.equal(await page.locator('[data-gg-main]:visible').count(),0);
 assert.equal(await page.locator('.gg-tabs button:visible').count(),0);
 assert.equal(await page.locator('.gg-game:visible').count(),0);
 const student=await ids();
 assert(student.includes('papi-farm'));
 assert(!student.includes('dmUcusteKart'));
 await page.evaluate((entries)=>{
  for(const [id,title] of entries){
   if(document.getElementById(id))continue;
   const button=document.createElement('button');
   button.type='button';button.id=id;button.className='az-gcard';
   button.innerHTML='<span class="az-gcard-title">'+title+'</span>';
   button.onclick=()=>calls.push(id);document.querySelector('.az-grid2x2').append(button);
  }
  window.dmTeacherPortalMode=true;
  document.documentElement.classList.add('dm-teacher-portal');
  dmGamesUI.enter();
 },classroom.map((id,i)=>[id,classroomNames[i]]));
 assert.deepEqual(await page.locator('[data-gg-main]:visible').allTextContents(),['Oyunlar','Sınıf Oyunları','Konu Oyunları']);
 assert.equal(await page.locator('[data-gg-main][aria-pressed=true]').textContent(),'Sınıf Oyunları');
 assert.deepEqual(await ids(),classroom);
 assert.deepEqual(await visibleCards().locator('strong').allTextContents(),classroomNames);
 await page.locator('[data-gg-source=papiCardsActivity]').click();
 assert(await page.evaluate(()=>calls.includes('papiCardsActivity')));
 await page.locator('[data-gg-main=all]').click();
 const notice=page.getByRole('dialog',{name:'Öğrenci hesabı gerekiyor'});
 await notice.waitFor();
 assert.match(await notice.innerText(),/kendi adlarına üye olup öğrenci hesaplarıyla giriş yapmalı/);
 await notice.getByRole('button',{name:'Tamam'}).click();
 assert.deepEqual(await ids(),student);
 const personalGame=page.locator('.gg-overview [data-gg-source=premiumWordMatchActivity]');
 const callsBefore=await page.evaluate(()=>calls.length);
 await personalGame.click();
 await notice.waitFor();
 assert.equal(await page.evaluate(()=>calls.length),callsBefore,'teacher personal game should show the notice without launching');
 await page.keyboard.press('Escape');
 await notice.waitFor({state:'detached'});
 await page.evaluate(()=>dmGamesUI.enter());
 assert.deepEqual(await ids(),classroom);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS '+width+'×'+height+' teacher categories, classroom actions and student catalog parity');
}
assert.deepEqual(errors,[]);
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
