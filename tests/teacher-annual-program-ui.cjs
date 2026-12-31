const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const viewport of [{width:1920,height:880},{width:1366,height:768},{width:390,height:844}]){
   const page=await browser.newPage({viewport});
   const plans=[{id:'5-maarif',grade:5,typeLabel:'Maarif',title:'5. Sınıf Maarif',weeks:[{weekNo:1,slot:'w1',start:'2026-09-01',end:'2027-06-30',dateLabel:'1. hafta',hours:4,theme:'Family Life',subThemes:'Family',outcomes:['ENG.5.3.W4 Students can practise writing'],notebookSummary:'Family Life'}]}];
   await page.route('https://annual.test/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html class="dm-teacher-portal"><body><dialog id="dmWorksheetDialog"><div class="dm-teacher-page-brand" hidden style="display:none!important"></div><div class="dm-worksheet-root" id="fixture"></div><nav data-dynamic-dock data-studio-dock><button data-studio-target="home">Ana</button></nav></dialog></body></html>'}));
   await page.route('**/data/annual-plans-2026-2027.json*',r=>r.fulfill({json:{academicYear:'2026-2027',plans,holidays:[]}}));
   await page.goto('https://annual.test/');
   for(const file of ['teacher-pages.css','teacher-dynamic.css','teacher-portal.css','teacher-workspace.css','teacher-dashboard-selected.css','studio-v1/panel.css','teacher-worksheet.css','teacher-annual-plans.css'])await page.addStyleTag({content:fs.readFileSync('ingilizce/'+file,'utf8')});
   await page.addScriptTag({content:fs.readFileSync('ingilizce/teacher-annual-plans.js','utf8')});
   await page.evaluate(async()=>{
    window.savedPrefs={popup_enabled:false,push_enabled:false,notify_time:'08:00',schedule:[]};window.saves=[];
    document.querySelector('dialog').showModal();
    await window.DMAnnualPlansStudio(document.querySelector('#fixture'),{account:'test-teacher',isOwner:()=>true,onBack:()=>{},request:async(op,payload)=>{if(op==='save'){window.savedPrefs=JSON.parse(JSON.stringify(payload));window.saves.push(window.savedPrefs)}return {ok:true,prefs:JSON.parse(JSON.stringify(window.savedPrefs))}}});
   });
   await page.evaluate(()=>{
    const nav=document.querySelector('nav[data-dynamic-dock]');
    for(const label of ['classes','students','lessons','exams','annual-plans','menu']){
      const b=document.createElement('button');b.dataset.studioTarget=label;b.textContent=label==='annual-plans'?'Yıllık Planlar':label;nav.append(b);
    }
   });
   const dock=page.locator('nav[data-dynamic-dock]');
   const checkDock=async()=>{
    assert(await dock.isVisible());
    assert(await dock.evaluate(nav=>[...nav.children].every(b=>{
     const r=b.getBoundingClientRect();
     return r.width>0&&r.height>0&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    })));
    const box=await dock.boundingBox();
    assert(Math.abs(box.y+box.height-viewport.height)<2);
    assert((await page.locator('#nav').boundingBox()).y<box.y);
   };
   await checkDock();
   assert.equal(await page.locator('#nav button').count(),3);
   assert.equal(await page.getByRole('button',{name:'Planlarım',exact:true}).count(),0);
   await page.locator('#nav [data-tab="calendar"]').click();
   await checkDock();
   await page.locator('#nav [data-tab="goals"]').click();
   await page.getByRole('button',{name:'5. sınıf',exact:true}).click();
   await page.locator('#options button').first().click();
   await checkDock();
   const bell=page.getByRole('button',{name:'Bildirim Tercihleri',exact:true});await bell.waitFor();
   assert(await page.locator('#notifyPrefs').evaluate(e=>e.nextElementSibling?.id==='allcopy'));
   await bell.click();
   await page.getByRole('heading',{name:'Bildirim Tercihleri',exact:true}).waitFor();
   assert.equal(await page.locator('#nav button[data-tab="program"]').getAttribute('aria-current'),'page');
   await page.getByRole('button',{name:'+ Dersi programa ekle',exact:true}).click();
   await page.getByText('En az bir ders günü seçin.').waitFor();
   await page.getByRole('textbox',{name:'Şube veya ders adı'}).fill('5/A');
   await page.getByRole('button',{name:'Pazartesi',exact:true}).click();
   await page.getByRole('button',{name:'Çarşamba',exact:true}).click();
   await page.getByRole('button',{name:'+ Dersi programa ekle',exact:true}).click();
   await page.getByText('Haftalık programım · 1 ders').waitFor();
   await page.getByRole('checkbox',{name:'Uygulamayı açınca göster'}).check();
   await page.getByRole('checkbox',{name:'Cihaz bildirimi gönder'}).check();
   await page.getByRole('combobox',{name:'Bildirim saati (Türkiye)'}).selectOption('07:45');
   await page.getByRole('button',{name:'Açılış kartını önizle'}).click();
   await page.getByRole('button',{name:'Önizlemeyi kapat'}).click();
   assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('dm_annual_daily_seen_'))),false);
   await page.getByRole('button',{name:'Kaydet',exact:true}).click();
   await page.getByText('Kaydedildi ✓ Program ve bildirim tercihleriniz güncellendi.').waitFor();
   const payload=await page.evaluate(()=>window.saves[0]);
   assert.equal(payload.popup_enabled,true);assert.equal(payload.push_enabled,true);assert.equal(payload.notify_time,'07:45');assert.equal(payload.schedule[0].label,'5/A');assert.deepEqual(payload.schedule[0].days,[1,3]);
   await checkDock();
   await page.locator('#nav button[data-tab="goals"]').click();
   await bell.click();
   assert.equal(await page.getByRole('combobox',{name:'Bildirim saati (Türkiye)'}).inputValue(),'07:45');
   assert(await page.getByRole('checkbox',{name:'Cihaz bildirimi gönder'}).isChecked());
   assert(await page.locator('#fixture').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   console.log('PASS annual plan navigation and reminder preferences '+viewport.width+'x'+viewport.height);
   await page.close();
  }
  await require('./teacher-daily-ui.cjs')(browser);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
