const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const src=file=>fs.readFileSync('ingilizce/'+file,'utf8');
const id='52f5318f-2000-4000-8000-000000000004';

(async()=>{
 const executablePath=process.env.CHROMIUM_PATH;
 for(const width of [390,1100]){
  const browser=await chromium.launch(executablePath?{executablePath,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{});
  try{
   const page=await browser.newPage({viewport:{width,height:780}});
   const seen=new Set(),reads=new Set(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://homework.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8">
     <style>${src('notice-surface.css')}\n${src('notification-center.css')}</style>
     <div id="hud"></div><div id="playing" role="dialog">Oyun</div>
     <script>
     var aktifOgrenciAdi='Ada',SUPABASE_URL=location.origin,SUPABASE_ANON_KEY='test';
     localStorage.setItem('ing_token','ada');
     window.dmPapiNotices={firstLogin:()=>true,quietAnnouncements:()=>true,inActivity:()=>Boolean(document.getElementById('playing'))};
     window.sanaOzelTamEkranAc=()=>{document.body.dataset.opened='yes';};
     window.dmOdevYenile=()=>{document.body.dataset.refreshed='yes';};
     </script>
     <script>${src('notice-surface.js')}</script><script>${src('notification-center.js')}</script>
     <script>dmNotificationCenter.mount(document.getElementById('hud'));</script>`});
    if(!path.startsWith('/rest/v1/rpc/'))return route.fulfill({status:204,body:''});
    const data=route.request().postDataJSON();
    if(path.endsWith('dm_homework_notice_seen')){
     assert.deepEqual(data.p_ids,[id]);seen.add(data.p_token);
     return route.fulfill({json:{ok:true}});
    }
    if(data.p_action==='read')reads.add(data.p_token);
    const items=data.p_token==='ada'?[{
     sat:id,tur:'odev',title:'Öğretmeninden yeni ödev',metin:'Hikâye · A Rainy Day',
     homeworkPopup:!seen.has('ada'),okundu:reads.has('ada'),assignmentId:3,routeTab:'gorev'
    }]:[];
    return route.fulfill({json:{ok:true,items,unread:items.filter(n=>!n.okundu).length}});
   });
   await page.goto('https://homework.test/');
   const notice=page.locator('#dmHomeworkNotice');
   await notice.waitFor({state:'attached'});
   assert.equal(await notice.isVisible(),false);
   assert.equal(seen.size,0,'Do not mark a queued notice as seen');
   await page.locator('#playing').evaluate(el=>el.remove());
   await notice.waitFor({state:'visible'});
   assert.match(await notice.textContent(),/Yeni ödevin var!.*A Rainy Day.*Profil › Ödevlerim/);
   const bounds=await notice.locator('.dm-notice-panel').boundingBox();
   assert(bounds&&bounds.width<=width&&bounds.y>=0&&bounds.height<780);
   await notice.getByRole('button',{name:'Ödevlerime Git'}).click();
   await page.waitForFunction(()=>document.body.dataset.refreshed==='yes');
   assert.equal(await page.locator('body').getAttribute('data-opened'),'yes');
   assert.equal(seen.has('ada'),true);
   assert.equal(await page.evaluate(()=>dmNotificationCenter.getUnread()),1,'Seeing popup leaves the bell item unread');

   await page.reload();await page.locator('#playing').evaluate(el=>el.remove());
   await page.waitForFunction(()=>dmNotificationCenter.getUnread()===1);
   assert.equal(await notice.count(),0);
   await page.getByRole('button',{name:/Bildirimler, 1 okunmamış/}).click();
   await page.locator('.dm-center-row').filter({hasText:'A Rainy Day'}).click();
   await page.locator('.dm-center-detail').getByRole('button',{name:'Ödevlerime Git'}).click();
   assert.equal(await page.evaluate(()=>dmNotificationCenter.getUnread()),0);
   await page.evaluate(async()=>{
    aktifOgrenciAdi='Bora';localStorage.setItem('ing_token','bora');
    document.dispatchEvent(new Event('dm:login'));await dmNotificationCenter.refresh(true);
   });
   assert.equal(await notice.count(),0);
   assert.equal(await page.evaluate(()=>dmNotificationCenter.getUnread()),0);
   assert.deepEqual(errors,[]);
   console.log('PASS homework notice, mobile layout, receipts, inbox routing and account switching at '+width+' px');
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exit(1);});
