// Run with: node scripts/papi-zirve/invite-check.cjs. No real session or external network.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const root=path.resolve(__dirname,'../..'),launch=require('./browser.cjs')
;(async()=>{
 const {b,p}=await launch(390,844),errors=[],events=[]
 const url='https://test.invalid/ingilizce/'
 const start=Date.parse('2026-12-18T10:00:00+03:00'),opening=Date.parse('2026-12-25T01:13:00+03:00')
 const end=Date.parse('2026-12-25T07:25:00+03:00')
 let name='test_free',plan='free',clock=start,delay=false,refuse=false
 const html=()=>`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <link rel="stylesheet" href="portal-base-extracted.css">
 <link rel="stylesheet" href="exact-redesign.css">
 <link rel="stylesheet" href="activity-ui.css">
 <link rel="stylesheet" href="zirve-launch.css">
 <body><div id="tab-dunya" class="dc-fullscreen-overlay active" style="display:block;min-height:500px">Parkur</div>
 <script>
 window.dmMeduPro={api:async ()=>({list:[]})};window.aktifOgrenciAdi=${JSON.stringify(name)};window.dmFeatureEnabled=()=>false;
 window.dmAndroidBilling={available:true,status:{role:'student',plan:'free',canBuy:false},async refresh(){return this.status}};
 localStorage.setItem("ing_token","local-fixture-never-sent-to-network");window.dmPapiSplash={isActive:()=>true};
 </script><script src="papi-flow.js"></script><script src="navigation-history.js"></script>
 <script src="dm-satis.js"></script><script src="zirve-launch.js"></script><script src="zirve-invite.js"></script></body></html>`
 p.on('pageerror',e=>errors.push(e.message))
 const snapshot=async label=>{
  await p.evaluate(async()=>{await document.fonts.ready;for(const a of document.getAnimations())if(a.animationName==='zi-enter')a.finish()})
  const size=await p.evaluate(()=>{const d=document.querySelector('#dmZirveInvite'),g=d.querySelector('.zi-go'),x=d.querySelector('.zi-close');return [d.scrollWidth,d.scrollHeight,innerWidth,innerHeight,g.getBoundingClientRect().bottom,x.getBoundingClientRect().right]})
  console.log(label,size)
  assert(size[0]<=size[2]+1&&size[4]<=size[3]+1&&size[5]<=size[2]+1)
  if(process.env.SHOTS)await p.screenshot({path:label+'.png'})
 }
 const paused=ms=>p.clock.fastForward(ms),invite=p.locator('#dmZirveInvite')
 const fresh=async(ms=start)=>{
  clock=ms
  await p.clock.setFixedTime(ms)
  await p.goto(url)
  await p.clock.setFixedTime(ms+13000)
 }
 const show=async()=>{await paused(11000);await invite.waitFor({state:'visible',timeout:4000});await p.waitForTimeout(130)}
 const closed=async()=>assert.equal(await invite.count(),0)
 try{
  await p.route('**/*',async route=>{
   const req=route.request(),pathname=new URL(req.url()).pathname
   const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
   if(pathname.endsWith('/papi-zirve-invite')||pathname.endsWith('/papi-zirve')){
    const data=req.postDataJSON(),{op}=data
    events.push(op)
    assert(!data.plan&&!data.student_id)
    if(delay&&op==='reserve')await p.evaluate(()=>document.body.classList.add('dm-play-session'))
    const resp={ok:true,plan,day:new Date(clock+10800000).toISOString().slice(0,10),launchAt:new Date(opening).toISOString(),
     endAt:new Date(end).toISOString(),serverNow:new Date(clock+13000).toISOString(),show:!refuse,done:plan==='premium_pro'}
    if(op==='status'&&plan!=='premium_pro'&&clock<opening)Object.assign(resp,{ok:false,code:'early'})
    else if(op==='status')Object.assign(resp,{selected:1,remaining:null,bests:{},earnedGold:0,earnedXp:0})
    return route.fulfill({json:resp,headers})
   }
   if(pathname==='/ingilizce/')return route.fulfill({body:html(),contentType:'text/html'})
   const file=path.join(root,pathname)
   if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file})
   return route.fulfill({body:'',status:204})
  })
  await p.clock.install({time:start})
  await p.emulateMedia({reducedMotion:'reduce'})
  await fresh()
  await p.evaluate(()=>document.querySelector('#tab-dunya').insertAdjacentHTML('afterend','<section class="dg-layer" role="dialog">Günlük hediye</section>'))
  await paused(11500);await closed();assert.equal(events.length,0)
  await p.evaluate(()=>document.querySelector('.dg-layer').remove())
  await show()
  assert.deepEqual(events.slice(0,2),['reserve','shown'])
  assert.equal(await p.locator('.zi-go').innerText(),'Erken erişim')
  assert.equal(await p.locator('video').first().getAttribute('src'),null)
  await snapshot('Papi-Davet-Free-Pro')
  for(const [width,height] of [[320,568],[375,667],[430,932],[768,1024],[844,390],[1280,720]]){
   await p.setViewportSize({width,height});await snapshot('invite-'+width)
  }
  await p.setViewportSize({width:390,height:844})
  await p.locator('.zi-go').evaluate(el=>el.click())
  await p.waitForSelector('.zz-packages',{timeout:3500})
  await p.locator('.zz-packages').evaluate(el=>el.click())
  await p.waitForSelector('[data-source=papi-zirve-erken-erisim] [data-pick=premium_pro][aria-checked=true]',{timeout:3500})
  assert(!events.includes('start'));console.log('offer OK')
  await fresh();await paused(13500);await closed()
  assert.equal(events.filter(x=>x==='reserve').length,1)
  plan='pro';await fresh(start+86400000);await show()
  await p.evaluate(()=>window.dmViewHistory.back());await closed()
  plan='premium_pro';name='test_premium';await fresh();await show()
  assert.equal(await p.locator('.zi-go').innerText(),'Hemen oyna')
  await snapshot('Papi-Davet-Premium-Pro')
  await p.locator('.zi-go').evaluate(el=>el.click())
  await p.waitForSelector('.zz-ski iframe',{state:'attached',timeout:4000})
  assert(!events.includes('start'))
  await fresh(start+86400000);await paused(14000);await closed()
  name='teacher';await fresh();await paused(13000);await closed()
  name='new_login';plan='free';delay=true;await fresh()
  await paused(13000);await p.waitForTimeout(240);await closed()
  delay=false;await p.evaluate(()=>document.body.classList.remove('dm-play-session'))
  await show();await p.keyboard.press('Escape');await closed()
  name='another_device';refuse=true;await fresh();await paused(12000);await p.waitForTimeout(170);await closed()
  refuse=false;name='open';await fresh(opening+2000);await show()
  assert.equal(await p.locator('.zi-go').innerText(),'Hemen oyna')
  await p.evaluate(()=>document.dispatchEvent(new Event('dm:logout')));await closed()
  name='deadline';await fresh(end-23000);await show()
  await paused(26000);await closed()
  const count=events.length
  name='late';await fresh(end+1000);await paused(13000);await closed()
  assert.equal(events.length,count)
  assert.deepEqual(errors,[])
  console.log('PASS: timing, account switch, limits, app history, launch, expiry',events)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
