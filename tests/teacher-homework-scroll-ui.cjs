const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for (const viewport of [{width:360,height:640},{width:390,height:844},{width:768,height:480},{width:1366,height:768}]){
   const p=await browser.newPage({viewport});
   await p.route('https://homework.test/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html class="dm-teacher-portal"><body><dialog id="dmWorksheetDialog"><div class="dm-teacher-page-brand">DijiMedu · Öğretmen paneli</div><div id="fixture"></div></dialog></body></html>'}));
   await p.goto('https://homework.test/');
   for(const file of ['teacher-worksheet.css','teacher-pages.css'])await p.addStyleTag({content:fs.readFileSync('ingilizce/'+file,'utf8')});
   await p.evaluate(()=>document.querySelector('dialog').showModal());
   await p.addScriptTag({content:fs.readFileSync('ingilizce/teacher-homework-studio.js','utf8')});
   await p.evaluate(()=>{
    window.calls=[];
    window.fixtureState={today:'2026-12-27',classes:[{grade:5,branch:'A'}],catalog:Array.from({length:24},(_,i)=>({id:'topic-'+i,level:'A1',category:'vocab',topic_name:'Family '+i})),annual:[],plans:[],runs:[]};
    window.DMHomeworkStudio(document.getElementById('fixture'),{isOwner:()=>true,onBack:()=>{},request:async(op,data)=>{calls.push({op,data});return fixtureState}});
   });
   await p.getByRole('heading',{name:'Kimlere gönderilsin?'}).waitFor();
   assert.equal(await p.locator('.hw-choice').count(),2);
   assert.equal(await p.locator('[data-mode=weak]').count(),0);
   await p.locator('[data-mode=annual]').click();
   assert.equal(await p.locator('[data-mode=annual]').getAttribute('aria-pressed'),'true');
   await p.locator('[data-mode=rotate]').click();
   assert.equal(await p.locator('[data-mode=rotate]').getAttribute('aria-pressed'),'true');
   await p.getByRole('button',{name:/Family 0$/}).click();
   await p.getByText('Diğer ayarlar',{exact:true}).click();
   await p.getByRole('checkbox',{name:/Ödev hatırlatması/}).check();
   await p.getByRole('textbox',{name:'Plan adı (isteğe bağlı)'}).fill('Test planı');
   const info=await p.evaluate(()=>{const r=document.querySelector('#fixture');return {scroll:r.scrollTop,height:r.clientHeight,scrollHeight:r.scrollHeight,overflow:getComputedStyle(r).overflowY,width:r.clientWidth,scrollWidth:r.scrollWidth}});
   assert(info.scrollHeight>info.height&&info.scroll>0,JSON.stringify(info));
   assert(info.scrollWidth<=info.width+1,JSON.stringify(info));
   await p.getByRole('button',{name:'Ödev planını başlat'}).click();
   await p.waitForFunction(()=>calls.some(x=>x.op==='create'));
   const payload=await p.evaluate(()=>calls.find(x=>x.op==='create').data);
   assert.equal(payload.mode,'rotate');assert.equal(payload.label,'Test planı');assert.equal(payload.remind,true);assert.equal(payload.approval,true);assert.deepEqual(payload.topics,['topic-0']);
   console.log('PASS homework scroll, advanced settings and save '+viewport.width+'x'+viewport.height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
