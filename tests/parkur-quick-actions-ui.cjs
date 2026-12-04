const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const dir=fs.existsSync('ingilizce/parkur-live-papi.js')?'ingilizce':'.';
const js=fs.readFileSync(path.join(dir,'parkur-live-papi.js'),'utf8'),css=fs.readFileSync(path.join(dir,'parkur-v4.css'),'utf8'),campaign=fs.readFileSync(path.join(dir,'zirve-kampanya.js'),'utf8');
const surfaces=fs.readFileSync(path.join(dir,'student-panels.css'),'utf8');
const badge=campaign.slice(campaign.indexOf('let parkurBusy = false;'),campaign.indexOf('function bannerHtml(s)'));
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.DIJI_CHROMIUM?{executablePath:process.env.DIJI_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
 for(const width of [320,375,430,768]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.setContent('<html data-dm-theme="day"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="tab-dunya" class="active"><div class="rt-medal-route"><div class="rt-medal-header"><div class="rt-medal-unit">Okul Yolum</div><details class="rt-agenda"><summary><svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14"/></svg>Ajandam</summary><div class="rt-medal-tools rt-agenda-actions"><button type="button" data-rt="plan"><svg></svg><span>Plan</span></button><button type="button" data-rt="missions"><svg></svg><span>Görevler</span></button></div></details></div><div class="rt-medal-scroll"><div class="rt-medal-world">Family Life &amp; Home</div></div></div></div></body></html>');
  await page.addStyleTag({content:'body{margin:0}.rt-medal-route{display:flex;flex-direction:column;align-items:center;height:700px}.rt-medal-header,.rt-medal-scroll{width:min(100%,620px)}.rt-medal-header{flex:none}.rt-medal-unit{height:72px}.rt-medal-scroll{flex:1;overflow:auto}.rt-medal-world{min-height:600px}'+css+surfaces});
  await page.addScriptTag({content:js});await page.locator('.rt-quick-actions .rt-agenda').waitFor();
  await page.addScriptTag({content:"window.D=document;let layerRole='';window.phase='live';const studentToken=()=> 'test-classroom-token';const status=async()=>({role:'student',guest:false,campaign:{phase:window.phase}});const isOn=()=>true;const openStudentHub=()=>window.contestClicked=true;"+badge+";window.mountParkurBadge=mountParkurBadge;"});
  await page.evaluate(()=>window.mountParkurBadge());
  assert.equal(await page.locator('.rt-quick-actions > *').count(),2);
  assert.equal(await page.locator('.dm-papi-chat-shortcut').count(),0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await page.locator('.zk-parkur .rt-quick-spark').first().evaluate(e=>getComputedStyle(e).animationName),'dm-parkur-cup-glint');
  const agenda=page.locator('.rt-agenda summary');
  const map=page.locator('.rt-medal-scroll');
  const before=await map.boundingBox();
  await agenda.click();
  const menu=await page.locator('.rt-agenda-actions').boundingBox(),anchor=await agenda.boundingBox(),after=await map.boundingBox();
  assert(menu&&anchor&&before&&after&&menu.y>=anchor.y+anchor.height-1&&after.y>menu.y+menu.height-1&&after.y>before.y);
  const pointer=await page.locator('.rt-agenda-actions').evaluate(e=>parseFloat(getComputedStyle(e,'::before').left)+5);
  assert(Math.abs(menu.x+pointer-anchor.x-anchor.width/2)<2);
  assert.equal(await map.evaluate(el=>getComputedStyle(el).maskImage),'none');
  await agenda.click();
  const quickRow=await page.locator('.rt-quick-actions').boundingBox();
  const left=await agenda.boundingBox(),right=await page.locator('.zk-parkur').boundingBox();
  assert(left.x-quickRow.x<4&&quickRow.x+quickRow.width-right.x-right.width<4);
  await page.locator('.zk-parkur').click();assert(await page.evaluate(()=>window.contestClicked));
  await page.evaluate(()=>{window.phase='ended';document.querySelector('.zk-parkur').zkCheckedAt=0;return window.mountParkurBadge();});
  assert.equal(await page.locator('.zk-parkur').count(),0);
  await page.close();console.log('Quick actions OK:',width);
 }
 const page=await browser.newPage({viewport:{width:320,height:820}});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.setContent('<html data-dm-theme="day"><body><section id="tab-dunya" class="dc-fullscreen-overlay active"><header class="rt-medal-header"><h1>Parkur</h1></header></section><nav id="bottomNavMobile" class="bottom-nav-mobile"><button class="bn-item active" data-ekran="tab-dunya" aria-label="Parkur"><span class="bn-icon"></span><span class="bn-label">Parkur</span></button></nav></body></html>');
 await page.addStyleTag({content:'@layer glArcade,dmNoticeSurface,bilgiIslands;.bn-item,.bn-icon{position:relative;display:block;width:48px;height:48px}'+['bilgi-islands.css','bottom-nav.css','day-night-theme.css','daily-gift.css','notification-center.css','papi-wallet.css','bottom-nav-v2.css'].map(file=>fs.readFileSync(path.join(dir,file),'utf8')).join('\n')});
 await page.evaluate(()=>document.body.style.setProperty('--bi-safe-bottom','34px'));
 await page.addScriptTag({content:"window.aktifOgrenciAdi='student';window.genelEnerjiKalan=10;window.genelEnerjiMax=40;window.yo={altin:345};window.DijiDailyGift={open(){},onParkurVisible(){},decorateButton(b){if(!b.children.length)b.innerHTML='<span class=dm-dg-box><svg></svg></span><b data-daily-count>✓</b>';}};window.dmNotificationCenter={detach(){},mount(h){if(!h.querySelector('.dm-center-bell'))h.insertAdjacentHTML('beforeend','<button class=dm-center-bell aria-label=Bildirimler><svg></svg><span class=dm-center-count>9</span></button>');}};"});
 for(const file of ['papi-wallet.js','bottom-nav-v2.js'])await page.addScriptTag({content:fs.readFileSync(path.join(dir,file),'utf8')});
 const battery=page.locator('.dm-parkur-wallet .dm-pw-battery-fill');
 assert.equal(await battery.evaluate(el=>el.closest('.dm-parkur-wallet').style.getPropertyValue('--dm-battery-charge')),'25%');
 assert(await page.locator('.dm-parkur-wallet [data-pw="xp"]').isHidden());
 for(const width of [320,375,430]){
  await page.setViewportSize({width,height:820});
  const sizes=await page.locator('.dm-parkur-wallet').evaluate(h=>{
   const bounds=e=>e.getBoundingClientRect();
   const keys=['.dm-pw-energy','.dm-pw-gold','.dm-dg-box','.dm-center-bell svg'];
   const [battery,gold,gift,bell]=keys.map(key=>bounds(h.querySelector(key)).width);
   const visible=[...h.querySelectorAll('button:not([hidden])')].map(bounds);
   return {battery,gold,gift,bell,overlap:visible.some((box,i)=>i>0&&visible[i-1].right>box.left+1)};
  });
  assert(sizes.battery>=45&&sizes.gold>=32&&sizes.gift>=32&&sizes.bell>=28&&!sizes.overlap,JSON.stringify({width,sizes}));
 }
 const dock=await page.locator('#bottomNavMobile').evaluate(el=>({
  height:el.getBoundingClientRect().height,padding:parseFloat(getComputedStyle(el).paddingBottom),
  bottom:parseFloat(getComputedStyle(el).bottom)
 }));
 assert(dock.height<=89&&dock.padding===34&&dock.bottom===0,JSON.stringify(dock));
 assert.equal(await page.locator('.dm-center-bell svg').evaluate(e=>getComputedStyle(e).animationName),'dm-parkur-bell-swing');
 assert.equal(await page.locator('.dm-dg-box svg').evaluate(e=>getComputedStyle(e).animationName),'dm-parkur-gift-lift');

 await page.evaluate(()=>{window.genelEnerjiKalan=45;window.DijiMeduPapiWallet.refresh();});
 assert.equal(await battery.evaluate(el=>el.closest('.dm-parkur-wallet').style.getPropertyValue('--dm-battery-charge')),'100%');
 await page.evaluate(()=>{window.genelEnerjiKalan=0;window.DijiMeduPapiWallet.refresh();});
 assert.equal(await battery.evaluate(el=>el.closest('.dm-parkur-wallet').style.getPropertyValue('--dm-battery-charge')),'0%');
 assert(await page.locator('.bn-label').isHidden());
 const route=page.getByRole('button',{name:'Parkur',exact:true});
 await route.click();
 assert.equal(await route.locator('.dm-nv2-art').evaluate(el=>el.getAnimations().length),1,'the selected icon animates even on a repeated tap');
 await page.emulateMedia({reducedMotion:'reduce'});
 await route.locator('.dm-nv2-art').evaluate(el=>el.getAnimations().forEach(animation=>animation.cancel()));
 await route.click();
 assert.equal(await route.locator('.dm-nv2-art').evaluate(el=>el.getAnimations().length),0);
 await page.evaluate(()=>{document.querySelector('#tab-dunya').classList.remove('active');window.DijiMeduPapiWallet.refresh();});
 assert.equal(await page.locator('.dm-unified-wallet').count(),0,'status indicators exist only in Parkur');
 await page.evaluate(()=>{
  document.querySelector('#tab-dunya').classList.add('active');
  document.querySelector('#bottomNavMobile').insertAdjacentHTML('beforeend','<button type=button class=bn-item data-ekran=tab-profile-menu><span class=bn-icon></span></button>');
  window.dmPapiChat={open(){window.papiClicked=true;}};
 });
 await page.addScriptTag({content:fs.readFileSync(path.join(dir,'bottom-nav.js'),'utf8')});
 await page.locator('#bottomNavMobile [data-ekran="tab-profile-menu"]').click();
 const shortcuts=page.getByRole('dialog',{name:'Kısayollar'});
 assert.deepEqual(await shortcuts.locator('[data-shortcut] span').allTextContents(),['Mağaza','Kelime Tekrarı','Papi ile Görüntülü Konuş','Benim Merkezim']);
 await shortcuts.getByRole('button',{name:'Papi ile Görüntülü Konuş'}).click();
 assert.equal(await page.evaluate(()=>window.papiClicked),true);
 assert.equal(await shortcuts.count(),0);
 await page.locator('#bottomNavMobile [data-ekran="tab-profile-menu"]').click();
 await shortcuts.getByRole('button',{name:'Benim Merkezim'}).click();
 const centre=page.getByRole('dialog',{name:'Benim Merkezim'});
 assert.deepEqual(await centre.locator('.pa-grid button').allTextContents(),['İlerlemem','Başarılarım','Karnelerim','Ödevlerim']);
 assert.equal(await centre.locator('[data-profile="shop"],[data-profile="repeat"],[data-profile="route"]').count(),0);
 assert.equal(await centre.locator('[data-profile="teacherPanel"],[data-profile="parentSwitch"],[data-profile="teacherSwitch"],[data-centre="account"]').count(),4);
 await page.setContent('<div id="tab-dunya"><div class="rt-medal-scroll"><div style="height:800px;padding-top:265px"><button class="rt-medal-stop" data-b="1" data-d="2"><span class="rt-medal-disc" style="display:block;width:56px;height:56px"><span class="rt-medal-stop-number">3</span></span></button></div></div></div><nav id="bottomNavMobile"></nav><div id="dmStoryLesson" class="ml-entry"><section class="ml-entry-card"><small class="ml-entry-badge">343. Durak</small><button class="ml-entry-start">Başla</button></section></div>');
 await page.addStyleTag({content:'#dmStoryLesson{position:fixed;inset:0}#bottomNavMobile{position:fixed;bottom:0;height:56px} .rt-medal-scroll{position:absolute;top:190px;height:480px;overflow-y:auto}'+fs.readFileSync(path.join(dir,'durak-baslat.css'),'utf8')});
 await page.addScriptTag({content:fs.readFileSync(path.join(dir,'durak-baslat.js'),'utf8')});
 await page.evaluate(()=>window.dmDurakBaslat.place(document.querySelector('#dmStoryLesson'),{b:1,d:2}));
 assert.equal(await page.locator('.ml-entry-badge').textContent(),'3. Durak');
 const disc=await page.locator('.rt-medal-disc').boundingBox(),start=await page.locator('.ml-entry-card').boundingBox();
 assert(Math.abs(start.y-disc.y-disc.height-14)<=1,JSON.stringify({disc,start}));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.setContent('<section id="dmDuelHome" class="dm-duel-page dm-duel-layout-b"><div class="dm-duel-page-inner"><div class="dm-duel-hero-stage"></div><div class="dm-duel-live-actions">'+['battle','race','sapan','sentence-race'].map(key=>'<button class="dm-duel-quick dm-duel-b-'+key+'">Düello</button>').join('')+'</div></div></section><section id="tab-meduakis" class="active fr-team-view"><div id="maEkran"><div class="dm-arena-home"><div class="dm-team-summary dm-team-summary-v2"><div class="dm-team-member-actions"><button type="button">Üyeleri Gör</button></div></div><div class="dm-team-buttons"><button type="button" data-team-action="premium">Premium Oyna</button><button type="button" data-team-action="duel">Düello Başlat</button></div></div></div></section>');
 await page.addStyleTag({content:['duel-arena.css','team-competition.css','student-panels.css'].map(file=>fs.readFileSync(path.join(dir,file),'utf8')).join('\n')});
 const tiles=await page.locator('.dm-duel-quick').evaluateAll(es=>es.map(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,edge:parseFloat(getComputedStyle(e).borderBottomWidth),shine:getComputedStyle(e,'::before').animationName})));
 assert(tiles.every(tile=>Math.abs(tile.width-tiles[0].width)<1&&tile.height===tiles[0].height&&tile.edge>=6&&tile.shine==='student-action-sweep'),JSON.stringify(tiles));
 assert(await page.locator('.dm-team-buttons>button').evaluateAll(es=>es.every(e=>parseFloat(getComputedStyle(e).borderBottomWidth)>=5&&getComputedStyle(e,'::before').animationName==='student-action-sweep')));
 await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
