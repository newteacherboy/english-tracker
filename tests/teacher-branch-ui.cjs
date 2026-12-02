const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.RALLY_CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900]]){
   const page=await browser.newPage({viewport:{width,height}});
   let branch='pending',state='approved',err=false,statusCalls=0,offline=false,entryDenied=false;
   const parkurCss=fs.readFileSync('ingilizce/portal-world-extracted.css','utf8');
   await page.route('https://branch.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>*{margin:0;padding:0;box-sizing:border-box}'+parkurCss+'</style><body><div id="tab-dunya"><div class="rt-medal-route"><div class="rt-medal-unit">Parkur</div></div></div></body>'}));
   await page.route('https://*.supabase.co/**',async r=>{
    const b=r.request().postDataJSON();let data={ok:true};let status=200;
    if(b.islem==='teacherPortalStatus'){statusCalls++;if(offline)return r.abort();data=b.t==='normal-student-token'?{ok:true,teacherAccount:false,state:'none'}:{ok:true,teacherAccount:branch!=='other',branchStatus:branch,state,codeReady:true};}
    if(b.islem==='teacherPortalBranchDeclare'){if(err){status=503;data={ok:false,mesaj:'Bağlantı kesildi'};}else{branch=b.choice;data={ok:true,teacherAccount:branch!=='other',branchStatus:branch,state};}}
    if(b.islem==='teacherPortalEnter'){
     if(entryDenied){status=403;data={ok:false,mesaj:'Önce e-posta hesabını doğrula.'};}
     else data={ok:true,token:'synthetic-teacher-token',name:'teacher-test'};
    }
    if(b.islem==='teacherPortalParticipant')data={ok:true,token:'synthetic-participant-token',name:'teacher-test'};
    if(b.islem==='memberStatus')data={ok:true,emailVerified:true};
    await r.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
   });
   await page.goto('https://branch.test/');
   await page.evaluate(()=>localStorage.setItem('ing_token','synthetic-personal-token'));
   await page.addScriptTag({content:fs.readFileSync('ingilizce/teacher-portal-boot.js','utf8')});
   await page.addScriptTag({content:fs.readFileSync('ingilizce/teacher-portal.js','utf8')});
   const dialog=page.locator('#dmTeacherBranchDialog');
   await dialog.waitFor({state:'visible',timeout:8000});
   const assertCentered=async()=>{
    const box=await dialog.boundingBox();
    assert(box && Math.abs(box.x+box.width/2-width/2)<=1,'horizontal centering despite global margin reset');
    assert(Math.abs(box.y+box.height/2-height/2)<=1,'vertical centering despite global margin reset');
    assert(box.x>=12&&box.y>=16&&box.y+box.height<=height-15,'dialog fits inside viewport');
    const heading=await dialog.locator('h2').boundingBox();
    assert(heading&&heading.y>=box.y&&heading.y+heading.height<=box.y+box.height,'heading inside dialog');
   };
   await assertCentered();
   assert.equal(await page.locator('#dmTeacherParkurSwitch').count(),1);
   await page.keyboard.press('Escape');assert.equal(await dialog.isVisible(),true);
   await dialog.getByRole('button',{name:'Daha sonra'}).click();assert.equal(await dialog.count(),0);
   assert.equal(statusCalls,1);
   // A temporarily deferred warning must reappear whenever the app returns to foreground.
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   await dialog.waitFor({state:'visible'});await assertCentered();
   await dialog.getByRole('button',{name:'Daha sonra'}).click();assert.equal(await dialog.count(),0);
   assert.equal(statusCalls,2);
   await page.locator('#dmTeacherParkurSwitch').click();await dialog.waitFor();
   await dialog.getByRole('button',{name:'Farklı bir branştayım'}).click();
   await assertCentered();
   await dialog.getByRole('button',{name:'Geri dön'}).click();
   await assertCentered();
   await dialog.getByRole('button',{name:'Farklı bir branştayım'}).click();
   err=true;await dialog.getByRole('button',{name:'Kişisel hesabımla devam et'}).click();
   await dialog.getByText('Bağlantı kesildi').waitFor();assert.equal(branch,'pending');
   err=false;await dialog.getByRole('button',{name:'Kişisel hesabımla devam et'}).click();
   await dialog.waitFor({state:'detached'});assert.equal(branch,'other');
   assert.equal(await page.locator('#dmTeacherParkurSwitch').count(),0);
   assert.equal(await page.evaluate(()=>window.dmTeacherSwitch.available()),false);
   assert.equal(await page.evaluate(()=>localStorage.getItem('ing_token')),'synthetic-personal-token');
   assert.equal(statusCalls,2);
   // Another device loads the persisted server declaration, not localStorage.
   await page.reload();await page.evaluate(()=>localStorage.setItem('ing_token','synthetic-personal-token'));
   await page.addScriptTag({content:fs.readFileSync('ingilizce/teacher-portal-boot.js','utf8')});await page.addScriptTag({content:fs.readFileSync('ingilizce/teacher-portal.js','utf8')});
   await page.waitForTimeout(3000);assert.equal(await dialog.count(),0);assert.equal(await page.evaluate(()=>window.dmTeacherSwitch.available()),false);
   // Independent student does not inherit a previous teacher's status.
   await page.evaluate(()=>{localStorage.setItem('ing_token','normal-student-token');document.dispatchEvent(new Event('dm:login'));});
   await page.waitForTimeout(3000);assert.equal(await dialog.count(),0);assert.equal(await page.evaluate(()=>window.dmTeacherSwitch.available()),false);
   // An unconfirmed English teacher keeps both shortcuts after declaring.
   branch='pending';state='pending';await page.evaluate(()=>{localStorage.setItem('ing_token','another-synthetic-teacher-token');document.dispatchEvent(new Event('dm:login'));});
   await dialog.waitFor();await dialog.getByRole('button',{name:'İngilizce öğretmeniyim'}).click();
   await dialog.waitFor({state:'detached'});assert.equal(branch,'english');assert.equal(await page.evaluate(()=>window.dmTeacherSwitch.available()),true);assert.equal(await page.locator('#dmTeacherParkurSwitch').count(),1);
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   await page.waitForTimeout(2600);assert.equal(await dialog.count(),0);
   await page.locator('#tab-dunya').evaluate(el=>el.classList.add('dc-fullscreen-overlay','active'));
   const switchButton=page.getByRole('button',{name:'Öğretmen Paneline Geç'});
   const preview=page.locator('#dmTeacherPreview');
   await switchButton.getByText('Geç').click();
   await preview.getByText('Öğretmen başvurun alındı.',{exact:false}).waitFor();
   // The pending state must receive clicks above the full-screen Parkur layer.
   await preview.getByRole('button',{name:'← Parkur’a Dön'}).click({timeout:3000});
   await preview.waitFor({state:'detached'});
   offline=true;await switchButton.getByText('Geç').click();
   await preview.getByText('Sunucuya bağlanılamadı.',{exact:false}).waitFor();
   offline=false;state='approved';entryDenied=true;
   await preview.getByRole('button',{name:'Erişimimi Kontrol Et'}).click();
   await preview.getByText('Önce e-posta hesabını doğrula.').waitFor();
   entryDenied=false;
   await preview.getByRole('button',{name:'Erişimimi Kontrol Et'}).click();
   await page.waitForURL('**/?ogretmen=1');
   assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('dm_tp_session')).teacherToken),'synthetic-teacher-token');
   await page.close();console.log('PASS branch dialog, lossless personal switch, offline and profile availability',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
