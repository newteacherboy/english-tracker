const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const viewport of [{width:1920,height:880},{width:1366,height:768},{width:1024,height:600},{width:768,height:480},{width:390,height:844}]){
   const page=await browser.newPage({viewport});
   await page.setContent('<!doctype html><html class="dm-teacher-portal"><body><dialog id="dmWorksheetDialog"><div class="dm-teacher-page-brand" hidden style="display:none!important"></div><div class="dm-worksheet-root"><section class="dm-worksheet dm-exam-embedded"><header class="dm-ws-head"><button class="dm-ws-back">‹</button><h1>Akıllı Sınav Üretici</h1></header><div class="dm-ws-content"><iframe class="dm-exam-frame" title="Akıllı Sınav Üretici"></iframe></div><footer></footer></section></div><nav data-dynamic-dock data-studio-dock><button data-studio-target="exams" class="active">Dersler</button></nav></dialog></body></html>');
   for(const file of ['teacher-pages.css','teacher-dynamic.css','teacher-portal.css','teacher-workspace.css','teacher-dashboard-selected.css','studio-v1/panel.css','teacher-worksheet.css'])await page.addStyleTag({content:fs.readFileSync('ingilizce/'+file,'utf8')});
   await page.evaluate(()=>{document.querySelector('dialog').showModal();document.querySelector('iframe').srcdoc='<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0"><main style="height:1600px">Sınav soruları</main><button id="last">İndir</button>';});
   const frame=page.frameLocator('iframe');
   await frame.locator('#last').waitFor({state:'attached'});
   const bounds=await page.evaluate(()=>{
    const rect=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,overflow:getComputedStyle(e).overflowY,scroll:e.scrollHeight-e.clientHeight};};
    return {dialog:rect('dialog'),root:rect('.dm-worksheet-root'),header:rect('.dm-ws-head'),content:rect('.dm-ws-content'),frame:rect('iframe'),dock:rect('nav')};
   });
   assert(Math.abs(bounds.frame.top-bounds.header.bottom)<=2,JSON.stringify(bounds));
   assert(Math.abs(bounds.frame.bottom-bounds.dock.top)<=2,JSON.stringify(bounds));
   assert(bounds.frame.height>viewport.height*.65,JSON.stringify(bounds));
   for(const name of ['root','content']){assert.equal(bounds[name].overflow,'hidden',JSON.stringify(bounds));assert(bounds[name].scroll<=1,JSON.stringify(bounds));}
   await frame.locator('#last').scrollIntoViewIfNeeded();
   await frame.locator('#last').click();
   assert(await frame.locator('#last').evaluate(e=>e.ownerDocument.scrollingElement.scrollTop>0));
   // Non-iframe content uses the shared root and the worksheet's own scroller.
   await page.evaluate(()=>{document.querySelector('.dm-worksheet-root').innerHTML='<section class="dm-worksheet"><header class="dm-ws-head"><h1>Çalışma Kâğıdı</h1></header><div class="dm-ws-content"><div style="height:1600px"></div><button id="finish">Tamamla</button></div><footer></footer></section>';});
   const last=page.locator('#finish');await last.scrollIntoViewIfNeeded();await last.click();
   assert(await page.locator('.dm-ws-content').evaluate(e=>e.scrollTop>0&&e.getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top+1));
   console.log('PASS teacher single scroll '+viewport.width+'x'+viewport.height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
