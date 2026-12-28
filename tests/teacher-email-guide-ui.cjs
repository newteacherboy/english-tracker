const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve('ingilizce');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.DIJI_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const role of ['teacher','personal']){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
   await page.setContent('<!doctype html><html><body><button id="background">Arka plan</button></body></html>');
   await page.addStyleTag({content:fs.readFileSync(path.join(root,'teacher-email-gate.css'),'utf8')});
   await page.addScriptTag({content:fs.readFileSync(path.join(root,'teacher-email-gate.js'),'utf8')});
   await page.evaluate(role=>{
    window.fixture={role,verified:false,current:true,reads:0,resends:0,done:0,background:0};
    document.querySelector('#background').onclick=()=>fixture.background++;
    window.startTest=key=>window.dmTeacherEmailGate.start({key,isCurrent:()=>fixture.current,
     read:async()=>{fixture.reads++;return {emailVerified:fixture.verified,email:'teacher@example.test'};},
     resend:async()=>{fixture.resends++;return {verified:fixture.verified,mesaj:'Bağlantı yeniden gönderildi.'};},
     onVerified:()=>fixture.done++});
    startTest(role);
   },role);
   const gate=page.locator('#dmTeacherEmailGate');
   await gate.waitFor({state:'visible'});
   assert.equal(await gate.locator('h1').textContent(),'E-postanı doğrula!');
   assert.equal(await gate.locator('button').count(),2);
   await page.keyboard.press('Escape');assert(await gate.isVisible());
   await page.mouse.click(12,20);assert(await gate.isVisible());
   assert.equal(await page.evaluate(()=>fixture.background),0);
   await gate.locator('[data-teg-resend]').click();
   await page.waitForFunction(()=>document.querySelector('[data-teg-status]')?.textContent.includes('yeniden gönderildi'));
   await gate.locator('[data-teg-check]').click();
   await page.waitForFunction(()=>document.querySelector('[data-teg-status]')?.textContent.includes('Henüz doğrulanmadı'));
   await page.evaluate(()=>{fixture.verified=true;window.dispatchEvent(new Event('focus'));});
   await gate.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>fixture.done),1);
   assert.equal(await page.evaluate(()=>fixture.resends),1);
   await page.evaluate(role=>startTest(role),role);
   assert.equal(await gate.count(),0);
   await page.evaluate(()=>startTest('already-verified'));
   await page.waitForFunction(()=>fixture.done===2);assert.equal(await gate.count(),0);
   await page.evaluate(()=>{fixture.verified=false;startTest('new-account');});
   await gate.waitFor({state:'visible'});
   await page.evaluate(()=>{fixture.current=false;window.dispatchEvent(new Event('focus'));});
   await gate.waitFor({state:'detached'});
   await page.close();
  }
  console.log('Teacher and personal verification: required modal, resend, manual check, automatic focus confirmation, account isolation passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});