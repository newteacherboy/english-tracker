const {strict:assert}=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
module.exports=async browser=>{
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:390,height:844}});
 page.setDefaultTimeout(16000);
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const base=path.resolve('ingilizce');
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.host!=='studio.test')return route.abort();
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><body><dialog open><iframe src="/exam-test" style="width:360px;height:720px"></iframe></dialog></body>'});
  if(url.pathname==='/exam-test')return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset=utf-8><body>
   <div id="listening"></div><div id="speaking"></div><div id="annual"></div>
   <script src="teacher-files.js"></script><script src="teacher-worksheet-pdf.js"></script><script src="teacher-annual-plans-export.js"></script><script src="teacher-annual-plans.js"></script>
   <script type="module">
    import {mountListening} from './exam-listening-ui.mjs';
    import {mountSpeaking} from './exam-speaking-ui.mjs';
    const opts={isAuthorized:()=>true,identity:()=>({school:'Işık',author:'Zeynep'})};
    mountListening(document.querySelector('#listening'),opts);
    mountSpeaking(document.querySelector('#speaking'),opts);
    await DMAnnualPlansStudio(document.querySelector('#annual'),{free:true,isOwner:()=>true,onBack:()=>{}});
   </script>`});
  const file=path.resolve(base,'.'+url.pathname);
  if(!file.startsWith(base+path.sep)||!fs.existsSync(file)){console.log('missing',url.pathname);return route.fulfill({status:404,body:''})}
  return route.fulfill({path:file,...(/\.m?js$/.test(file)?{contentType:'text/javascript; charset=utf-8'}:{})});
 });
 await page.goto('https://studio.test/');
 const frame=page.frameLocator('iframe');
 async function download(selector,ext,count){
  const [file]=await Promise.all([page.waitForEvent('download'),frame.locator(selector).first().click()]);
  assert(file.suggestedFilename().endsWith('.'+ext));
  const local=await file.path(),b=fs.readFileSync(local);
  assert(b.length>100);
  if(ext==='pdf')assert.equal(b.subarray(0,5).toString(),'%PDF-');
  if(ext==='docx'||ext==='zip'){
   execFileSync('unzip',['-t',local]);
   const entries=execFileSync('unzip',['-Z1',local],{encoding:'utf8'}).trim().split('\n');
   if(ext==='docx')assert(entries.includes('word/document.xml'));
   else{
    assert.equal(entries.length,count);
    for(const [suffix,n] of [['pdf',4],['docx',4],['csv',1],['mp3',count===10?1:0]])assert.equal(entries.filter(f=>f.endsWith('.'+suffix)).length,n);
    for(const entry of entries){
     const item=execFileSync('unzip',['-p',local,entry],{maxBuffer:32000000});
     assert(item.length>100);
     if(entry.endsWith('.pdf'))assert.equal(item.subarray(0,5).toString(),'%PDF-');
     if(entry.endsWith('.docx'))assert.equal(item.subarray(0,2).toString(),'PK');
    }
   }
  }
  console.log('PASS one click',file.suggestedFilename(),b.length);
 }
 try{
  await frame.locator('#download').click();
  await download('#annual .dm-ap-card .dm-ap-btn-row button:nth-child(1)','docx');
  await download('#annual .dm-ap-card .dm-ap-btn-row button:nth-child(2)','pdf');
  for(const [k,ext] of [['zipAll','zip'],['mp3','mp3'],['docWord','docx'],['docPdf','pdf'],['csv','csv']])await download('[data-ls="'+k+'"]',ext,10);
  await frame.locator('[data-sp=generate]').click();
  for(const [k,ext] of [['zip','zip'],['word','docx'],['pdf','pdf'],['all','pdf']])await download('[data-sp="'+k+'"]',ext,9);
  await page.evaluate(()=>{
   const save=async({filename,data})=>{window.picked={filename,len:data.length};return {saved:true}};
   window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:()=>true,PluginHeaders:[{name:'DmPdfExport',methods:[{name:'saveDocument'}]}],Plugins:{DmPdfExport:{save,saveDocument:save}}};
  });
  for(const [selector,ext] of [['[data-ls=zipAll]','zip'],['[data-sp=zip]','zip'],['#annual .dm-ap-card .dm-ap-btn-row button:nth-child(1)','docx'],['#annual .dm-ap-card .dm-ap-btn-row button:nth-child(2)','pdf']]){
   await page.evaluate(()=>{window.picked=null});
   await frame.locator(selector).first().click();
   await page.waitForFunction(ext=>window.picked?.len>100&&window.picked.filename.endsWith('.'+ext),ext);
   console.log('PASS picker',selector);
  }
  assert.deepEqual(errors,[]);
 }catch(e){console.log((await frame.locator('body').innerText()).slice(-1400));throw e}
 finally{await page.close()}
};
