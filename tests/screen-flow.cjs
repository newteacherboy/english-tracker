// Run with Node and Playwright. All account and network data are fixtures.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:360,height:740}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://example.test/',r=>r.fulfill({contentType:'text/html',body:'<div id="panel-alani">Parkur</div><div id="bottomNavMobile"><button data-ekran="tab-magaza">Mağaza</button><button data-ekran="tab-derscalis">Ders</button></div>'}));
 await p.goto('https://example.test/');
 await p.evaluate(()=>{
  window.aktifOgrenciAdi='A';window.now=1000000000;Date.now=()=>now;
  window.apiURL='/test';localStorage.ing_token='fixture';
  window.requests=[];window.cfg=null;
  window.fetch=async(url,opts)=>{
   const data=JSON.parse(opts?.body||'{}');requests.push(data);
   if(data.screens)cfg=data.screens;
   return {ok:true,json:async()=>({ok:true,screens:cfg,awards:[{id:42,level:'10',route:'unified',snapshot:{stops:10,name:'A',title:'İlk Adım'}}]})};
  };
  window.setInterval=(fn,ms)=>{if(ms===400)window.pump=fn;return 1};
  window.events=[];window.tick=(ms=3000)=>{now+=ms;pump()};
  window.add=k=>dmScreens.offer(k,k,()=>{
   events.push(k);const el=document.createElement('div');el.className='test';document.body.append(el);return el;
  },()=>events.push('archive-'+k));
  window.closeTest=()=>{document.querySelector('.test')?.remove();tick();tick()};
 });
 const load=file=>p.addScriptTag({path:path.join(__dirname,'../ingilizce/'+file+'.js')});
 await load('screen-flow');
 const events=()=>p.evaluate(()=>events);
 await p.evaluate(()=>{
  dmScreens.begin();['promo','reward','achievement','avatar','level','level'].forEach(add);
  document.documentElement.classList.add('dm-game-playing');tick();
  document.documentElement.classList.remove('dm-game-playing');
  const result=document.createElement('div');result.id='genelSonucOverlay';result.className='acik';document.body.append(result);tick();result.remove();
 });
 assert.deepEqual(await events(),[]);
 await p.evaluate(()=>{tick();tick();closeTest();closeTest()});
 assert.deepEqual(await events(),['level','avatar','archive-achievement','archive-reward']);
 await p.evaluate(()=>tick(91000));assert.equal((await events()).at(-1),'promo');
 await p.evaluate(()=>{closeTest();dmScreens.begin();dmScreens.route(3);dmScreens.completed();tick(91000)});
 assert.equal(await p.locator('dialog').count(),0);
 await p.evaluate(()=>{document.querySelector('button').click();dmScreens.begin();dmScreens.completed();dmScreens.route(4);tick()});
 assert.equal(await p.locator('dialog h2').textContent({timeout:1500}),'Ders Çalış');
 await p.evaluate(()=>{document.querySelector('dialog').remove();tick();dmScreens.begin();dmScreens.completed();dmScreens.route(5);tick(91000)});
 assert.equal(await p.locator('dialog').count(),0);
 await p.evaluate(()=>{add('admin');aktifOgrenciAdi='B';tick();tick()});
 assert.equal((await events()).includes('admin'),false);
 await p.evaluate(()=>dmScreens.admin('fixture'));
 assert.equal(await p.locator('form section').count(),9);
 assert.ok(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
 await p.evaluate(()=>{const form=document.querySelector('form');form.querySelectorAll('section')[1].querySelector('button').click();form.requestSubmit()});
 await p.waitForFunction(()=>cfg?.rules[0].id==='avatar');
 await p.evaluate(()=>{document.querySelector('dialog').remove();dmScreens.begin();add('level');add('avatar');tick()});
 assert.equal((await events()).at(-1),'avatar');
 await p.evaluate(()=>{closeTest();closeTest();dmScreens.begin();window.dmRozetKatalogu=[{key:'parkur',n:10,ad:'Yolculuk Başladı'}]});
 await load('route-graduation');
 await p.evaluate(()=>dmGraduations.check(true));await p.waitForTimeout(700);await p.evaluate(()=>tick());
 assert.equal(await p.locator('.dg-overlay').count(),1);
 assert.match(await p.locator('.dg-overlay').innerText(),/Yolculuk Başladı kupası/);
 assert.equal(await p.evaluate(()=>requests.filter(r=>r.action==='seen').length),1);
 assert.deepEqual(errors,[]);console.log('PASS screen flow, mobile settings, merged award');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
