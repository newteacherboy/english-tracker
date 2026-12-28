const {chromium}=require('playwright');
const {createServer}=require('http');
const {readFile}=require('fs/promises');
const assert=require('assert/strict');
const path=require('path');
const root=path.resolve(__dirname,'..');
const html=`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/ingilizce/exam-dashboard.css"><main id="richPilot"></main><script type="module">
import {mountRichPilot} from '/ingilizce/exam-rich-ui.mjs';
const codes=Array.from({length:5},(_,i)=>'ENG.5.1.R'+(i+1)),distribution=Object.fromEntries(codes.map(c=>[c,1]));
const bank={term:1,exam:2,status:'editorial-draft',scenarios:{5:{1:distribution}},groups:codes.flatMap((code,i)=>['Kolay','Orta','Zor'].flatMap(level=>['A','B'].map(version=>({id:i+version+level,grade:5,code,version,level,points:20,title:'Synthetic '+i,kind:'read',source:{type:'text',text:'Fixture '+i+' '+version+' '+level},items:Array.from({length:4},(_,j)=>({prompt:'Question '+i+' '+j,answer:'Answer secret '+i+' '+j,points:5}))}))))};
const catalog={5:Object.fromEntries(codes.map(c=>[c,['',[0,0,0,0,0,1]]]))};
mountRichPilot(document.querySelector('#richPilot'),{initialBank:bank,catalog,identity:()=>({}),isAuthorized:()=>true});
</script>`;
(async()=>{
 const server=createServer(async(req,res)=>{try{
  if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;}
  const name=new URL(req.url,'http://localhost').pathname;
  if(!/^\/ingilizce\/exam-(?:rich-[a-z]+\.mjs|outcomes\.mjs|dashboard\.css)$/.test(name))throw Error('invalid fixture path');
  res.setHeader('Content-Type',name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8');res.end(await readFile(path.join(root,name)));
 }catch{res.statusCode=404;res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:1024,height:768}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.locator('.show-preview').click();
  assert(await page.locator('.rich-question-stage').isVisible());assert(await page.locator('.rich-preview-box').isHidden());
  const q=page.locator('[data-slot="1"]');
  await q.locator('[data-action="level"]').selectOption('Zor');
  assert((await q.locator('.rich-slot-preview').first().innerText()).includes('Zor'));
  assert(!(await page.locator('[data-slot="0"] .rich-slot-preview').first().innerText()).includes('Zor'));
  const before=await q.locator('.rich-slot-preview').first().innerText();
  await q.locator('[data-action="regenerate"]').click();
  assert.notEqual(await q.locator('.rich-slot-preview').first().innerText(),before);
  await q.locator('summary').first().click();
  await q.locator('[data-prompt="0"]').fill('Teacher updated prompt');
  await q.locator('[data-answer="0"]').fill('Teacher updated secret');
  await q.locator('[data-action="save"]').click();
  await page.locator('.continue-preview').click();
  assert(await page.locator('.rich-preview-box').isVisible());
  const student=await page.locator('.preview').getAttribute('srcdoc');
  assert(student.includes('Teacher updated prompt'));assert(!student.includes('Teacher updated secret'));
  async function download(selector){
   const button=page.locator(selector);await button.waitFor({state:'visible'});
   const [file]=await Promise.all([page.waitForEvent('download',{timeout:30000}),button.click({timeout:30000})]);
   return readFile(await file.path());
  }
  const pdf=await download('.pdf');assert(pdf.subarray(0,8).toString().startsWith('%PDF-1.4'));assert(pdf.length>10000);
  const docx=await download('.word');assert.equal(docx.subarray(0,2).toString(),'PK');assert(docx.includes(Buffer.from('Teacher updated prompt')));assert(!docx.includes(Buffer.from('Teacher updated secret')));
  await page.locator('[data-doc="key"]').click();await page.locator('.key-language').selectOption('en');
  const teacher=await page.locator('.preview').getAttribute('srcdoc');assert(teacher.includes('Teacher updated secret'));assert(teacher.includes('Full credit'));
  const keyPdf=await download('.pdf'),keyWord=await download('.word');assert(keyPdf.length>10000);assert(keyWord.includes(Buffer.from('Teacher updated secret')));assert(keyWord.includes(Buffer.from('Full credit')));
  assert.deepEqual(errors,[]);
  console.log('PASS: browser editing, individual difficulty, pair regeneration, student/teacher PDF and DOCX downloads');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
