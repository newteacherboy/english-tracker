const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{PDFDocument}=require('../ingilizce/vendor/pdf-lib-1.17.1.min.js');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.RALLY_CHROMIUM?{executablePath:process.env.RALLY_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const base=path.resolve('ingilizce'),errors=[];
 for(const viewport of [{width:1280,height:800},{width:1024,height:600},{width:390,height:844}]){
  const p=await browser.newPage({viewport,acceptDownloads:true});p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://theme.test/**',async r=>{
   const url=new URL(r.request().url());
   if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:`<!doctype html><html class="dm-teacher-portal"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="teacher-pages.css"><nav id="tpTeacherDock"><button data-route="games">Oyunlar</button></nav><script>sessionStorage.setItem('ing_ogr_token','fixture-teacher');window.dmTeacherPortalMode=true;window.apiURL='/fixture-api';window.DMWordImagePool={resolve:async(en)=>en==='can'?null:'theme-pack/family-life/page-01.jpg'};</script><script src="holiday-splashes/papi-intro.js"></script><script src="teacher-workspace.js"></script></html>`});
   if(url.pathname==='/fixture-api')return r.fulfill({json:{ok:true}});
   const f=path.resolve(base,'.'+url.pathname);if(!f.startsWith(base+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});
  });
  await p.goto('https://theme.test/');await p.getByRole('button',{name:'İçerik Oluştur'}).click();await p.getByRole('button',{name:/Görselli Tema Föyü/}).click();await p.getByRole('button',{name:'Föyü Oluştur'}).waitFor();await p.waitForFunction(()=>!document.querySelector('.dm-theme-pack .dm-ws-primary').disabled);
  await p.screenshot({path:'/tmp/theme-pack-setup-'+viewport.width+'.png'});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.getByRole('button',{name:'Föyü Oluştur'}).click();await p.getByText('1 / 12',{exact:true}).waitFor();
  await p.screenshot({path:'/tmp/theme-pack-preview-'+viewport.width+'.png'});
  const artwork=await p.evaluate(async()=>{
   const expected=await window.DMTeacherWorksheet.officialPapi(new AbortController().signal,{transparent:true});
   const images=[...document.querySelectorAll('.dm-ws-paper image')];
   const mascot=images.filter(image=>image.getAttribute('href')===expected.value);
   return {count:mascot.length,header:document.querySelector('.dm-ws-paper text')?.textContent,png:expected.value};
  });
  assert.equal(artwork.count,2);
  assert.equal(artwork.header,'DijiMedu');
  if(viewport.width===1280)fs.writeFileSync('/tmp/dijimedu-theme-intro-papi.png',Buffer.from(artwork.png.split(',')[1],'base64'));
  if(viewport.width===1280){
   let dl=p.waitForEvent('download');await p.getByRole('button',{name:'PDF’yi İndir'}).click();let d=await dl;const full=await PDFDocument.load(fs.readFileSync(await d.path()));assert.equal(full.getPageCount(),12);
   await p.getByRole('button',{name:'İçeriği Düzenle'}).click();await p.getByRole('button',{name:'Temel özet'}).click();await p.locator('#dm-theme-reading').check();await p.getByRole('button',{name:'Föyü Oluştur'}).click();await p.getByRole('button',{name:'PDF’yi İndir'}).waitFor();
   dl=p.waitForEvent('download');await p.getByRole('button',{name:'PDF’yi İndir'}).click();d=await dl;const part=await PDFDocument.load(fs.readFileSync(await d.path()));assert.equal(part.getPageCount(),9);
   dl=p.waitForEvent('download');await p.getByRole('button',{name:'Cevap Anahtarını İndir'}).click();d=await dl;
   assert.match(d.suggestedFilename(),/-Cevap-Anahtari\.pdf$/);
   const key=await PDFDocument.load(fs.readFileSync(await d.path()));assert.equal(key.getPageCount(),1);
  }
  await p.getByRole('button',{name:'İçeriği Düzenle'}).click();await p.getByRole('button',{name:'4. sınıf',exact:true}).click();
  await p.getByRole('button',{name:'Tam kapsamlı kitapçık'}).click();
  await p.getByRole('button',{name:'25 kelime'}).click();
  await p.getByRole('button',{name:'Föyü Oluştur'}).click();
  await p.getByRole('button',{name:'PDF’yi İndir'}).waitFor();
  await p.getByRole('button',{name:'Tam ekran'}).click();
  const fullScreen=p.locator('.dm-ws-full');
  await fullScreen.getByRole('button',{name:'Yakınlaştır'}).click();
  await fullScreen.getByRole('button',{name:'Sonraki sayfa'}).click();
  await fullScreen.getByRole('button',{name:'Kapat ×'}).click();
  await p.waitForFunction(()=>document.querySelector('.dm-theme-pack .dm-ws-pager span')?.textContent.startsWith('2 / '));
  const paper=p.locator('.dm-ws-viewport .dm-ws-paper');
  await paper.getByText('DijiMedu',{exact:true}).waitFor();
  assert.equal(await paper.locator('image[href^="data:image/png"]').count(),2);
  assert.equal(await paper.getByText('ENGLISH',{exact:true}).count(),0);
  const pilotDownload=p.waitForEvent('download');
  await p.getByRole('button',{name:'PDF’yi İndir'}).click();
  const pilotFile=await (await pilotDownload).path();
  const pilotPdf=await PDFDocument.load(fs.readFileSync(pilotFile));
  assert.equal(pilotPdf.getPageCount(),12);
  const keyDownload=p.waitForEvent('download');
  await p.getByRole('button',{name:'Cevap Anahtarını İndir'}).click();
  const keyFile=await keyDownload;
  assert.match(keyFile.suggestedFilename(),/-Cevap-Anahtari\.pdf$/);
  assert.equal((await PDFDocument.load(fs.readFileSync(await keyFile.path()))).getPageCount(),1);
  fs.copyFileSync(pilotFile,'/tmp/theme-pack-classroom-'+viewport.width+'.pdf');
  await p.getByRole('button',{name:'İçeriği Düzenle'}).click();
  if(viewport.width>760)await p.getByRole('button',{name:'3. Cartoon Characters'}).click();else await p.locator('.dm-theme-mobile').selectOption('3');
  await p.getByRole('button',{name:'Temel özet'}).click();await p.getByRole('button',{name:'25 kelime'}).click();await p.getByRole('button',{name:'Föyü Oluştur'}).click();await p.getByRole('button',{name:'PDF’yi İndir'}).waitFor();
  const dl=p.waitForEvent('download');await p.getByRole('button',{name:'PDF’yi İndir'}).click();const d=await dl;const pdf=await PDFDocument.load(fs.readFileSync(await d.path()));assert(pdf.getPageCount()>=4);
  console.log('PASS setup, configurable reference PDF and dynamic PDF '+viewport.width+'px');
  await p.close();
 }
 assert.deepEqual(errors,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
