const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve('ingilizce');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.DIJI_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true});
  const requests=[];let verified=false;
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname==='/api'){
    const body=JSON.parse(route.request().postData()||'{}');requests.push(body);
    return route.fulfill({json:body.islem==='teacherPortalEmailStatus'?{ok:true,emailVerified:verified}:{ok:true,mesaj:'Bağlantı yeniden gönderildi.'}});
   }
   const file=path.join(root,u.pathname.slice(1));
   if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file,contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':undefined});
   return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body><main>Öğretmen paneli</main></body></html>'});
  });
  await page.goto('https://guide.test/');
  await page.evaluate(()=>{
   window.dmTeacherPortalMode=true;window.apiURL='/api';
   localStorage.setItem('ing_aktifOgrenci','Teacher');
   localStorage.setItem('ing_token','personal-session');
   localStorage.setItem('ing_oturumAcik','true');
   sessionStorage.setItem('dm_tp_session',JSON.stringify({teacherToken:'teacher-session',name:'Teacher'}));
  });
  await page.addStyleTag({url:'/notice-surface.css'});
  await page.addScriptTag({url:'/notice-surface.js'});
  const source=fs.readFileSync(path.join(root,'teacher-portal.js'),'utf8');
  const helper=source.slice(source.indexOf(' let teacherEmailGuideLoading='),source.indexOf(' let teacherEmailReminderChecked='));
  const gate=source.slice(source.indexOf('  const teacherTodayStamp='),source.indexOf("  document.addEventListener('dm:teacher-email-verified'"));
  await page.addScriptTag({content:`(()=>{const state=()=>JSON.parse(sessionStorage.getItem('dm_tp_session')),adminEsc=s=>s,api=async(islem,data,t)=>await (await fetch('/api',{method:'POST',body:JSON.stringify({islem,...data,t})})).json();${helper}${gate} document.addEventListener('dm:teacher-email-verified',()=>closeTeacherEmailGate(false));showTeacherEmailGate('teacher@example.test');})();`});
  // The button must work even if the guide wasn't preloaded.
  await page.locator('[data-teg-guide]').click();
  await page.locator('#dmEmailGuide').waitFor({state:'visible',timeout:5000});
  assert.equal(await page.locator('#dmEmailGuide').getAttribute('data-email-guide-manual'),'1');
  assert.equal(await page.locator('#dmEmailGuide.dm-notice-managed').count(),0,'manual guide is not queued behind the reminder');
  await page.locator('#dmEmailGuide [data-eg-provider=gmail]').click();
  assert.equal(await page.locator('#dmEmailGuide .deg-count').textContent(),'1');
  await page.locator('#dmEmailGuide [data-eg-back]').click();
  await page.locator('#dmEmailGuide [data-eg-resend]').click();
  await page.waitForFunction(()=>document.querySelector('[data-eg-status]')?.textContent.includes('yeniden gönderildi'));
  verified=true;
  await page.locator('#dmEmailGuide [data-eg-check]').click();
  await page.locator('#dmTeacherEmailGate').waitFor({state:'detached'});
  await page.locator('#dmEmailGuide').waitFor({state:'detached'});
  assert(requests.some(x=>x.islem==='teacherPortalEmailResend'&&x.t==='teacher-session'));
  assert(requests.some(x=>x.islem==='teacherPortalEmailStatus'&&x.t==='teacher-session'));
  console.log('Teacher email guide opens inside app, bypasses announcement queue, resends and checks with teacher session.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
