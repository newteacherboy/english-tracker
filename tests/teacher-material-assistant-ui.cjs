const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const root=path.resolve(__dirname,'..','ingilizce');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const viewport of [{width:390,height:730},{width:1280,height:800}]){
   const page=await browser.newPage({viewport});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<!doctype html><html class="dm-teacher-portal"><meta name="viewport" content="width=device-width,initial-scale=1"><dialog id="dmWorksheetDialog"><div id="root"></div></dialog></html>');
   for(const name of ['teacher-worksheet.css','teacher-pages.css','teacher-dynamic.css','studio-v1/panel.css','teacher-material-assistant.css'])await page.addStyleTag({path:path.join(root,name)});
   await page.addScriptTag({path:path.join(root,'teacher-material-automation.js')});
   await page.evaluate(()=>{
    window.calls=[];window.state={premium:true,schedules:[],jobs:[],annual:[]};
    window.fetch=async()=>({json:async()=>({themes:[{grade:7,unit:1,title:'Sports'},{grade:8,unit:2,title:'Teen Life'}]})});
    window.opened=[];
    window.mount=()=>{window.dispose=window.DMMaterialAutomation.mount(document.querySelector('#root'),{
      isOwner:()=>true,onBack:()=>{},archive:async()=>({items:[{id:'template',kind:'worksheet',title:'Kelime çalışması'}]}),
      openGenerator:async kind=>{window.opened.push(kind);document.querySelector('#root').textContent='Üretici';},openArchive:()=>{},renderJob:async id=>{window.state.jobs.find(j=>j.id===id).state='ready'},
      request:async(op,payload)=>{window.calls.push({op,payload});if(op==='create')window.state.schedules.push({id:'s1',title:payload.title,kind:'theme-pack',count:1,enabled:true,nextAt:payload.startAt});if(op==='run')window.state.jobs.push({id:'j1',title:'Sports',state:'queued',due_at:new Date().toISOString()});return structuredClone(window.state)}
    })};
    document.querySelector('dialog').showModal();window.mount();
   });
   const ready=page.getByRole('button',{name:/Hemen materyal hazırla/});await ready.waitFor();
   if(process.env.PREVIEW_PATH&&viewport.width===1280)await page.screenshot({path:process.env.PREVIEW_PATH});
   await ready.click();await page.getByRole('button',{name:/Çalışma kâğıdı/}).click();
   await page.waitForFunction(()=>window.opened.length===1);assert.deepEqual(await page.evaluate(()=>window.opened),['worksheet']);
   await page.evaluate(()=>window.mount());
   await page.getByRole('button',{name:/Haftalık plan/}).click();
   await page.getByRole('button',{name:/Yeni plan oluştur/}).click();
   await page.getByLabel('Materyal türü').selectOption('theme-pack');
   await page.getByLabel('Sınıf',{exact:true}).selectOption('7');
   await page.getByLabel('Ünite',{exact:true}).selectOption('7-1');
   assert(await page.getByLabel('Plan adı').inputValue());
   await page.getByText('Gelişmiş ayarlar',{exact:true}).click();
   await page.getByLabel('PDF’lere materyal kimliğimi ekle').check();
   const fit=await page.evaluate(()=>{const f=document.querySelector('.dm-ma-footer').getBoundingClientRect(),b=document.querySelector('.dm-ws-content');return f.bottom<=innerHeight+1&&f.top>=0&&b.scrollWidth<=b.clientWidth+1});
   assert(fit,'footer must remain in viewport, no horizontal overflow');
   await page.getByRole('button',{name:'Planı kaydet'}).click();
   await page.getByRole('button',{name:'Şimdi PDF oluştur'}).waitFor();
   const payload=await page.evaluate(()=>window.calls.find(c=>c.op==='create').payload);
   assert.deepEqual(payload.theme,{grade:7,unit:1});assert.equal(payload.identity,true);
   await page.getByRole('button',{name:'Şimdi PDF oluştur'}).click();
   await page.getByRole('button',{name:'PDF indir'}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('Material assistant desktop/mobile: direct generation navigation, theme plan, identity, sticky footer, manual PDF flow passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
