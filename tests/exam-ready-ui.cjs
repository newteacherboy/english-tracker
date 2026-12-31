const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:850},acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const markup=fs.readFileSync('ingilizce/teacher-exam.html','utf8').split('<script')[0];
  await page.setContent(markup);
  for(const file of ['exam-dashboard.css','exam-ready.css'])await page.addStyleTag({content:fs.readFileSync('ingilizce/'+file,'utf8')});
  for(const file of ['teacher-files.js','exam-dashboard.js','exam-ready.js'])await page.addScriptTag({content:fs.readFileSync('ingilizce/'+file,'utf8')});
  await page.evaluate(()=>{
   window.allowed=false;window.readyAllowed=false;window.calls=[];window.mode='empty';window.readyMount=null;
   const request=async(op,payload)=>{calls.push({op,payload});if(mode==='error')throw Error('fixture');
    if(op==='file')return {ok:true,filename:'DijiMedu-Test.pdf',content:btoa('%PDF-1.7 fixture')};
    return {ok:true,items:mode==='empty'?[]:[{id:'five',grade:5,term:1,exam:2,title:'Grade 5',scenario:'Senaryo 1',year:'2026–2027',files:['student_pdf','key_pdf']},{id:'bep5',grade:5,term:1,exam:2,title:'5. Sınıf BEP İngilizce',files:['student_pdf']},{id:'cyd5',grade:5,term:1,exam:2,title:'5. Sınıf ÇYD İngilizce',files:['student_pdf']},{id:'elective5',grade:5,term:1,exam:2,title:'5. Sınıf Seçmeli İngilizce',files:['student_pdf']},{id:'nine',grade:9,term:2,exam:1,title:'Grade 9',scenario:'Senaryo 2',year:'2026–2027',files:['student_pdf']}]};
   };
   window.dash=DMExamDashboard.mount(document.querySelector('main'),{canUse:()=>allowed,canRich:()=>allowed,canReady:()=>readyAllowed,onLegacy:()=>true,onReady:()=>{readyMount=DMReadyExams.mount(document.querySelector('#examReady'),{authorized:()=>allowed&&readyAllowed,request});return true;},onLeave:r=>{if(r==='ready')readyMount.clear();}});
  });
  const ready=page.locator('[data-exam-route=ready]');assert(await ready.isDisabled());
  await page.evaluate(()=>{allowed=true;readyAllowed=true;dash.update();});await page.locator('[data-exam-route=rich]').click();await page.locator('#examReadyShortcut').click();
  await page.getByText('Henüz hazır yazılı eklenmedi').waitFor();assert(await page.locator('#examLegacy').isHidden());
  await page.evaluate(()=>{mode='filled';});await page.locator('[data-reload]').click();await page.getByText('Grade 5',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-grade] option').count(),12);
  await page.locator('[data-grade]').selectOption('9');assert.equal(await page.locator('.ready-item').count(),1);
  await page.locator('[data-term]').selectOption('1');await page.getByText('Bu seçimde yazılı bulunamadı').waitFor();
  await page.locator('[data-grade]').selectOption('5');await page.locator('[data-exam]').selectOption('2');assert.equal(await page.locator('.ready-item').count(),4);for(const program of ['bep','cyd','elective','standard']){await page.locator('[data-program]').selectOption(program);assert.equal(await page.locator('.ready-item').count(),1);}
  await page.locator('[data-scenario]').selectOption('2');await page.getByText('Bu seçimde yazılı bulunamadı').waitFor();
  await page.locator('[data-scenario]').selectOption('1');assert.equal(await page.locator('.ready-item').count(),1);
  await page.locator('[data-scenario]').selectOption('none');await page.getByText('Bu seçimde yazılı bulunamadı').waitFor();
  await page.locator('[data-scenario]').selectOption('1');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Yazılı PDF indir',exact:true}).click();
  assert.equal((await download).suggestedFilename(),'DijiMedu-Test.pdf');
  assert.equal(await page.evaluate(()=>calls.find(c=>c.op==='file').payload.kind),'student_pdf');
  assert(await page.getByRole('button',{name:'Cevap anahtarı PDF indir'}).isVisible());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>{mode='error';});await page.locator('[data-reload]').click();await page.getByText('Yazılı arşivi açılamadı.',{exact:false}).waitFor();
  await page.evaluate(()=>{allowed=false;readyAllowed=false;dash.update();});assert(await page.locator('#examReady').isHidden());assert.equal(await page.locator('#examReady').textContent(),'');
  assert.deepEqual(errors,[]);await page.close();console.log('PASS ready written library '+width+'px');
 }
 await require('./teacher-files-ui.cjs')(browser);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
