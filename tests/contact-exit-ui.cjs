'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const options={headless:true};if(process.env.DIJI_CHROMIUM){options.executablePath=process.env.DIJI_CHROMIUM;if(process.env.DIJI_CHROMIUM_PACKAGE){const {default:binary}=await import(process.env.DIJI_CHROMIUM_PACKAGE);options.args=binary.args;}}
 const browser=await chromium.launch(options),page=await browser.newPage();
 try{
 for(const [width,height] of [[360,640],[390,844],[768,1024]])for(const fail of [false,true]){
  await page.setViewportSize({width,height});await page.unrouteAll();
  await page.route('**/*',async route=>{
   if(route.request().url().includes('supabase.co')){const body=JSON.parse(route.request().postData()||'{}');return route.fulfill({json:body.islem==='kisiselBilgilerim'?(fail?{ok:false,mesaj:'Bağlantı kurulamadı.'}:{ok:true,kullaniciAdi:'Ada',email:'',telefon:'',sinif:5,learnerProfile:{purpose:'school',educationStage:'middle',ageBand:'teen',goal:'school'}}):{ok:true}});}
   return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><button id="outside">Parkur</button>'});
  });
  await page.goto('https://contact.test/ingilizce/');
  await page.evaluate(()=>{localStorage.setItem('ing_token','ada-token');localStorage.setItem('ing_aktifOgrenci','Ada');});
  for(const file of ['kisisel-bilgiler.js','contact-policy.js'])await page.addScriptTag({path:'ingilizce/'+file});
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('dm:contact-block',{detail:{ok:true,eksik:true,donuk:true}})));
  assert.equal(await page.locator('#cpBlock,.kb-perde').count(),0);
  await page.evaluate(()=>void window.kisiselBilgilerAc({zorunlu:true}));
  const close=page.locator('.kb-x');await close.waitFor({state:'visible'});
  await page.locator(fail?'.kb-yukleniyor':'.kb-actions').waitFor();
  const box=await close.boundingBox();assert(box&&box.width>=44&&box.height>=44);
  await close.click();assert.equal(await page.locator('.kb-perde').count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ing_token')),'ada-token');
  console.log('PASS optional profile close',width,height,fail?'load failure':'loaded');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
