// Daily energy v2: verify the actual sheet above the navigation dock.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const root=path.resolve('ingilizce'),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const [width,height] of [[320,568],[390,844],[430,932],[844,390]])for(const unlimited of [false,true]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://gift.test/**',r=>{const pathname=new URL(r.request().url()).pathname;if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="papi-tuy.css"><style>#bottomNavMobile{position:fixed;bottom:0;left:0;right:0;height:110px;background:white;z-index:2147483550}</style><button id="gift">Hediye</button><nav id="bottomNavMobile">Alt menü</nav>'});const f=path.resolve(root,'.'+pathname);return f.startsWith(root+path.sep)&&fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404,body:''});});
  await page.goto('https://gift.test/');
  await page.evaluate(unlimited=>{
   window.aktifOgrenciAdi='Ada';window.apiURL='https://x.test/functions/v1/diji-api';localStorage.setItem('ing_token','fixture');
   window.genelEnerjiKalan=unlimited?60:25;
   const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   window.calls=[];window.state={ok:true,day,cycleDay:1,amount:2,nextAmount:4,claimed:false,added:0,enerjiKalan:genelEnerjiKalan,enerjiMax:unlimited?60:25,unlimited};
   window.fetch=async(u,o)=>{const action=JSON.parse(o.body).action;calls.push(action);if(action==='daily_claim'&&!state.claimed){state.claimed=true;state.added=unlimited?0:2;state.enerjiKalan+=state.added;}return {ok:true,json:async()=>({...state})};};
  },unlimited);
  await page.addScriptTag({url:'/papi-tuy.js'});await page.evaluate(()=>{document.getElementById('gift').onclick=()=>DijiDailyGift.open()});
  await page.locator('#gift').click();await page.locator('.dm-dg-claim.is-ready').waitFor();
  assert(await page.locator('#bottomNavMobile').isHidden());assert.equal(await page.evaluate(()=>calls.filter(x=>x==='daily_claim').length),0);
  const b=await page.locator('.dm-dg-claim').boundingBox();assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify({width,height,b}));
  assert(await page.locator('.dm-dg-claim').evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
  await page.locator('.dm-dg-claim').click();await page.waitForFunction(()=>DijiDailyGift.state()?.claimed);
  assert.equal(await page.evaluate(()=>genelEnerjiKalan),unlimited?60:27);assert.equal(await page.evaluate(()=>calls.filter(x=>x==='daily_claim').length),1);
  await page.locator('.dm-dg-claim').click();assert.equal(await page.locator('.dm-dg-layer').count(),0);assert(await page.locator('#bottomNavMobile').isVisible());
  assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
