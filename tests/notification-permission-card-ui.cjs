const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const root=path.resolve(__dirname,'../ingilizce');
(async()=>{const browser=await chromium.launch({executablePath:process.env.DIJI_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});try{
 for(const width of [320,390,768])for(const theme of ['day','night']){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://notify.test/**',r=>{const file=path.join(root,new URL(r.request().url()).pathname);return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404,body:''});});
  const fixture=`<!doctype html><html lang="tr" data-dm-theme="${theme}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@layer bilgiIslands;body{margin:0}.rt-medal-route{height:700px!important}</style><link rel="stylesheet" href="/bilgi-islands.css"><link rel="stylesheet" href="/parkur-v4.css"><link rel="stylesheet" href="/notification-permission-card.css"><body><div id="tab-dunya" class="active"><section class="rt-medal-route rt-medal-school"><header class="rt-medal-header"><div class="rt-medal-unit"><h1>Okul Yolum</h1><button>Rota değiştir</button></div><div class="rt-medal-tools"><button>Plan</button><button>Görevler</button></div></header><div class="rt-medal-scroll"><div style="height:900px">Parkur</div></div></section></div><script>
  window.permission='prompt';window.answer='denied';window.asks=0;window.syncs=0;window.resume=null;window.native=true;window.available=true;window.failCheck=false;
  const notes={async checkPermissions(){if(failCheck)throw Error('bridge');return {receive:permission}},async requestPermissions(){asks++;await new Promise(r=>setTimeout(r,50));permission=answer;return {receive:permission}}};
  window.Capacitor={isNativePlatform:()=>native,getPlatform:()=> 'ios',isPluginAvailable:n=>available&&n==='PushNotifications',Plugins:{PushNotifications:notes,App:{addListener(n,f){resume=f;return Promise.resolve({remove(){}})}}}};
  window.dmAndroidPush={async sync(){syncs++}};
  </script><script src="/notification-permission-card.js"></script></body></html>`;
  await page.route('https://notify.test/',r=>r.fulfill({contentType:'text/html',body:fixture}));await page.goto('https://notify.test/');await page.locator('.dm-notification-card').waitFor();
  assert.equal(await page.evaluate(()=>asks),0,'no unsolicited OS prompt');
  const bounds=await page.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();return {unit:box('.rt-medal-unit').bottom,card:box('.dm-notification-card').toJSON(),tools:box('.rt-medal-tools').top,scroll:box('.rt-medal-scroll').top,button:box('.dm-npc-allow').toJSON()}});
  assert(bounds.card.top>=bounds.unit);assert(bounds.tools>=bounds.card.bottom);assert(bounds.scroll>=bounds.card.bottom);assert(bounds.card.right<=width);assert(bounds.button.height>=44);assert(bounds.button.right<=bounds.card.right);
  await page.locator('.dm-npc-allow').click();await page.locator('.dm-npc-help:not([hidden])').waitFor();assert.equal(await page.evaluate(()=>asks),1);assert.equal(await page.locator('.dm-notification-card').count(),1);assert.match(await page.locator('.dm-npc-help').textContent(),/iPhone Ayarlar/);
  await page.locator('.dm-npc-allow').click();assert.equal(await page.evaluate(()=>asks),1,'denied asks are not repeated');
  await page.evaluate(()=>{document.querySelector('.rt-medal-header').outerHTML='<header class="rt-medal-header"><div class="rt-medal-unit"><h1>Öğrenme Yolum</h1></div><div class="rt-medal-tools"><button>Plan</button></div></header>'});await page.locator('.dm-notification-card').waitFor();assert.equal(await page.locator('.dm-notification-card').count(),1,'remount restores persistent card');
  await page.evaluate(()=>{failCheck=true;resume({isActive:true})});assert.equal(await page.locator('.dm-notification-card').count(),1,'bridge errors do not dismiss');
  await page.evaluate(()=>{failCheck=false;permission='granted';resume({isActive:true})});await page.waitForFunction(()=>!document.querySelector('.dm-notification-card'));await page.waitForFunction(()=>syncs===1);
  // External revocation restores the card, explicit allow requests permission and syncs.
  await page.evaluate(()=>{permission='prompt';answer='granted';resume({isActive:true})});await page.locator('.dm-notification-card').waitFor();await page.locator('.dm-npc-allow').click();await page.waitForFunction(()=>!document.querySelector('.dm-notification-card'));assert.equal(await page.evaluate(()=>asks),2);assert.equal(await page.evaluate(()=>syncs),2);
  await page.evaluate(()=>{permission='denied';resume({isActive:true})});await page.locator('.dm-notification-card').waitFor();
  fs.mkdirSync('/tmp/notification-card-qa',{recursive:true});await page.screenshot({path:`/tmp/notification-card-qa/${width}-${theme}.png`});assert.deepEqual(errors,[]);await page.close();console.log('PASS permission and layout',width,theme);
 }
 // Old iOS local-notification shell uses display permissions and its real reminder scheduler.
 const page=await browser.newPage();await page.setContent('<div id="tab-dunya" class="active"><header class="rt-medal-header"><div class="rt-medal-unit"></div></header></div>');
 await page.evaluate(()=>{window.reminders=0;window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'ios',isPluginAvailable:n=>n==='LocalNotifications',Plugins:{LocalNotifications:{checkPermissions:async()=>({display:'prompt'}),requestPermissions:async()=>({display:'granted'})}},registerPlugin:()=>({addListener:async()=>({})})};window.dmIosEnableReminders=()=>reminders++});await page.addScriptTag({path:root+'/notification-permission-card.js'});await page.locator('.dm-notification-card').waitFor();await page.locator('button').click();await page.waitForFunction(()=>!document.querySelector('.dm-notification-card'));assert.equal(await page.evaluate(()=>reminders),1);await page.close();
 for(const mode of ['web','unsupported','granted']){const p=await browser.newPage();await p.setContent('<div id="tab-dunya"><header class="rt-medal-header"></header></div>');await p.evaluate(mode=>{window.Capacitor={isNativePlatform:()=>mode!=='web',getPlatform:()=> 'ios',isPluginAvailable:()=>mode==='granted',Plugins:{PushNotifications:{checkPermissions:async()=>({receive:'granted'})}},registerPlugin:()=>({addListener:async()=>({})})}},mode);await p.addScriptTag({path:root+'/notification-permission-card.js'});await p.waitForTimeout(100);assert.equal(await p.locator('.dm-notification-card').count(),0,mode);await p.close();}
 console.log('PASS old iOS local reminders, unsupported and already-granted');
 // An old one-time sheet marker must not suppress the new invite, and the schedule belongs to the account on this device.
 const invite = await browser.newPage({viewport:{width:390,height:740}});
 const errors = [];
 invite.on('pageerror', error=>errors.push(error.message));
 await invite.route('https://invite.test/**', route=>route.fulfill({path:path.join(root,new URL(route.request().url()).pathname)}));
 await invite.route('https://invite.test/',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <link rel="stylesheet" href="/notification-permission-card.css">
 <div id="tab-dunya"><header class="rt-medal-header"></header></div>
 <script>
 let aktifOgrenciAdi = 'existing';
 const apiURL = 'https://invite.test/api';
 const hour = 3600000, start = Date.parse('2026-12-02T15:00:00Z');
 let now = start, permission = 'denied', registrationReads = 0, permissionReads = 0, asks = 0, resume;
 Date.now = () => now;
 const realTimeout = setTimeout;
 window.setTimeout = (callback, delay, ...args) => realTimeout(callback, delay === 1400 ? 50 : delay, ...args);
 localStorage.setItem('ing_token', 'session-existing');
 localStorage.setItem('dm_notification_sheet_seen_v1', '1');
 window.fetch = async url => {
   registrationReads++;
   const name = new URL(url).searchParams.get('ogrenci');
   const age = name === 'existing' ? 720 : 47;
   return new Response(JSON.stringify({kayitTarihi:new Date(start - age * hour).toISOString()}));
 };
 const notes = {
   async checkPermissions(){permissionReads++;return {receive:permission}},
   async requestPermissions(){asks++;permission='granted';return {receive:permission}}
 };
 window.Capacitor = {isNativePlatform:()=>true,getPlatform:()=> 'android',isPluginAvailable:n=>n==='PushNotifications',
   Plugins:{PushNotifications:notes,App:{addListener(_,handler){resume=handler}}}};
 </script><script src="/holiday-splashes/papi-intro.js"></script><script src="/notification-permission-card.js"></script>`}));
 await invite.goto('https://invite.test/');
 const dialog = invite.getByRole('dialog', {name:'Yeni bir düello mu var?'});
 await dialog.waitFor();
 const bounds = await dialog.boundingBox();
 assert.deepEqual(bounds,{x:0,y:0,width:390,height:740});
 assert.equal(await dialog.locator('.dm-npc-papi .p-root').evaluate(el=>getComputedStyle(el).animationName),'dm-npc-hop');
 assert.equal(await invite.evaluate(()=>asks),0);
 await dialog.getByRole('button',{name:'Ayarları göster'}).click();
 await dialog.getByRole('status').filter({hasText:'Telefon Ayarları'}).waitFor();
 await dialog.getByRole('button',{name:'Şimdi değil'}).click();
 await dialog.waitFor({state:'detached'});
 await invite.evaluate(()=>{now=start+5*24*hour-1;resume({isActive:true})});
 await invite.waitForTimeout(80);
 assert.equal(await dialog.count(),0,'no repeat before five full days');
 await invite.evaluate(()=>{now++;document.body.classList.add('dm-play-session');resume({isActive:true})});
 await invite.waitForTimeout(110);
 assert.equal(await dialog.count(),0,'do not interrupt an active game');
 await invite.evaluate(()=>document.body.classList.remove('dm-play-session'));
 await dialog.waitFor();
 await invite.evaluate(()=>{permission='granted';resume({isActive:true})});
 await dialog.waitFor({state:'detached'});
 assert.equal(await invite.locator('.dm-notification-card').count(),0);
 await invite.evaluate(()=>{now+=10*24*hour;resume({isActive:true})});
 await invite.waitForTimeout(80);
 assert.equal(await dialog.count(),0,'granted devices remain excluded after cooldown');
 await invite.evaluate(()=>{
   now=start;permission='prompt';
   document.dispatchEvent(new Event('dm:logout'));
   aktifOgrenciAdi='new';localStorage.setItem('ing_token','session-new');
   document.dispatchEvent(new Event('dm:login'));
 });
 await invite.waitForFunction(()=>registrationReads===2);
 await invite.locator('.dm-notification-card').waitFor();
 await invite.evaluate(()=>{now=start+hour-1;resume({isActive:true})});
 await invite.waitForTimeout(80);
 assert.equal(await dialog.count(),0,'new accounts wait a full 48 hours, while Parkur remains available');
 await invite.evaluate(()=>{now++;resume({isActive:true})});
 await dialog.waitFor();
 await dialog.getByRole('button',{name:'Şimdi değil'}).click();
 await invite.evaluate(()=>{now=start+hour+5*24*hour;resume({isActive:true})});
 await dialog.waitFor();
 await dialog.getByRole('button',{name:'Bildirimlere izin ver'}).click();
 await dialog.waitFor({state:'detached'});
 assert.equal(await invite.evaluate(()=>asks),1);
 assert.equal(await invite.locator('.dm-notification-card').count(),0);
 assert.deepEqual(errors,[]);
 await invite.close();
 console.log('PASS fullscreen Papi, existing and new account timing, settings and Parkur permission');

 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
