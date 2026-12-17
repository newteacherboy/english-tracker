const launch=require('./browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const {b,p}=await launch(880,660)
 const {verifyRun}=await import('../../supabase/functions/papi-zirve/engine.js')
 const stamp={launchAt:new Date(Date.now()+604800000).toISOString(),serverNow:new Date().toISOString(),day:new Date(Date.now()+10800000).toISOString().slice(0,10)}
 let plan='free',early=true,requests=[],errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 try{
 const html=`<!doctype html><meta charset=utf-8><style>body{margin:12px;background:#fff;font-family:sans-serif}*{box-sizing:border-box}</style><link rel=stylesheet href=activity-ui.css><link rel=stylesheet href=zirve-launch.css><div id=tab-aktiviteler class=active><div class=dc-focus-card><div class=az-grid2x2></div></div></div><script>
 window.dmMeduPro={api:async ()=>({list:[]})};window.aktifOgrenciAdi="test";window.dmFeatureEnabled=()=>false;window.yoToast=m=>console.log(m);window.dmAndroidBilling={available:true,status:{role:'student',plan:'free',canBuy:false},async refresh(){return this.status}};window.dmApplyRewardState=(v,user)=>window.credited=[v,user];localStorage.setItem("ing_token","local-fixture");</script><script src=dm-satis.js></script><script src=zirve-launch.js></script><script src=activity-ui.js></script>`
 await p.route('**/*',async route=>{
  let req=route.request(),url=new URL(req.url()),path=url.pathname
  if(path.endsWith('/papi-zirve')&&req.method()==='POST'){
   const body=JSON.parse(req.postData());requests.push(body.op)
   const resp={...stamp,ok:true,plan,remaining:plan==='free'?1:null,selected:1,bests:{},earnedGold:0,earnedXp:0}
   if(!early)resp.launchAt=new Date(Date.now()-5000).toISOString()
   if(body.op!=='clock'&&plan!=='premium_pro'&&early)Object.assign(resp,{ok:false,code:'early'})
   if(body.op==='start')Object.assign(resp,{seed:124689,run:body.run})
   if(body.op==='finish'){
    const check=verifyRun(body.stage,body.seed,body.controls)
    console.log('VERIFIED',check)
    if(!check){errors.push('invalid replay');return route.fulfill({json:{ok:false,code:'verification'}})}
    const leaders=['Kuzey','Zirve','PisttePapi','Deniz','Ayışığı'].map((name,i)=>({name,stars:i<4?3:2,seconds:28+i/3,me:i===2}))
    let stars=check.won?1+(check.hits===0)+(check.coins>=8):0
    Object.assign(resp,{yo:{totalXp:stars*100},earnedXp:stars*100,earnedGold:[0,25,50,100][stars],leaders,receipt:{run:body.run,won:check.won,stars,xp:100*stars,gold:[0,25,50,100][stars]}})
   }
   return route.fulfill({json:resp,headers:{'Access-Control-Allow-Origin':'*'}})
  }
  if(path==='/ingilizce/')return route.fulfill({body:html,contentType:'text/html'})
  let file='../..'+path.replace('/papi-zirve/index.html','/papi-zirve/qa.html')
  if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file})
  return route.fulfill({body:'',status:204})
 })
 await p.goto('https://test.invalid/ingilizce/')
 await p.waitForTimeout(300)
 const card=p.locator('.zz-launch button').first()
 console.log('card',await card.count(),errors)
 if(!await card.count())throw Error('no card')
 {
  await p.setViewportSize({width:390,height:844})
  await p.waitForTimeout(250)
  await card.tap()
  await p.waitForSelector('.zz-packages')
  assert((await p.locator('#zzTitle').innerText()).includes('Şimdi oynamak için Premium Pro ol'))
  await p.locator('.zz-packages').tap()
  await p.waitForSelector('[data-source=papi-zirve-erken-erisim] [data-pick=premium_pro][aria-checked=true]',{timeout:6000})
  await p.evaluate(()=>window.DMSatis.kapat())
  await p.waitForTimeout(200)
  await p.evaluate(()=>document.querySelector('[data-gg-student=launches]').click())
  assert.equal(await card.count(),1)
  console.log('offers OK')
 }
 plan='premium_pro'
 await card.evaluate(el=>el.click())
 await p.waitForSelector('iframe[data-ready]',{timeout:35000})
 const q=p.frames().find(f=>f.url().includes('papi-zirve/'))
 await q.evaluate(()=>{qa.hold(true)})
 await q.evaluate(()=>qa.draw(.05))
 assert.equal(await q.locator('#exitGame').count(),1)
 await q.evaluate(async()=>{await qa.start(1);qa.advance(3.2);qa.draw(.07)})
 await q.evaluate(()=>{
  for(let i=0;i<1300&&['run','quiz'].includes(qa.mode());i++){
   let s=qa.state()
   if(s.quest)qa.answer(s.quest.answer)
   else{
    let next=s.l.items.find(o=>o.d>s.d-.4&&!o.used&&!['coin','check','end','slush','slick','heart','boost','guard','double'].includes(o.type))
    s.target=s.l.items.find(q=>q.type==='coin'&&q.d>s.d+.85&&!q.used)?.x||0
    if(next&&next.d-s.d<16){
     if(['bonus','ramp'].includes(next.type))s.target=next.x
     if(next.type==='roller'&&next.d-s.d<7&&!s.air)qa.jump()
     if(['log','tree','rock','bar'].includes(next.type))s.target=Math.abs(next.x)>2.4?0:next.x>0?-3:3
    }
    if(s.fox?.state==='racing'&&s.fox.clock>=2)qa.push()
    qa.setPressed(s.air)
   }
   qa.advance(.05)
  }
  qa.draw(.1)
 })
 await q.locator('.lbrow').first().waitFor({timeout:5500});await p.waitForTimeout(1200)
 console.log('state',await q.evaluate(()=>[qa.mode(),qa.wallet().league]),await p.evaluate(()=>window.credited))
 for(const [w,h] of [[390,844],[320,568],[1024,768]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(100);await q.evaluate(()=>qa.draw(.07))
  assert(await q.evaluate(()=>document.getElementById('resultBar').scrollHeight<=document.getElementById('resultBar').clientHeight+1))
  console.log('layout',w,await q.evaluate(()=>[document.getElementById('resultBar').scrollHeight,document.getElementById('resultBar').clientHeight]))
 }
 assert.equal(await q.locator('.lbrow').count(),5)
 assert.equal(await q.locator('.lbrow.myrun').count(),1)
 assert.deepEqual(await p.evaluate(()=>window.credited),[{totalXp:300},'test'])
 assert.equal(requests.filter(op=>op==='start').length,1)
 assert.equal(requests.filter(op=>op==='finish').length,1)
 await q.evaluate(()=>{document.getElementById('homeOut').click();document.getElementById('exitGame').click()})
 await p.locator('dialog.zz-ski').waitFor({state:'detached'})
 plan='pro';await card.evaluate(b=>b.click())
 await p.waitForSelector('.zz-packages')
 await p.locator('.zz-cancel').click()
 await p.locator('.zz-offer').waitFor({state:'detached'})
 console.log('requests',requests,'errors',errors)
 assert.equal(errors.length,0)
 }finally{await b.close()}
})()
