'use strict';
const { test }=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const { JSDOM }=require('jsdom');

const boot=fs.readFileSync('ingilizce/teacher-portal-boot.js','utf8');
const sw=fs.readFileSync('ingilizce/sw.js','utf8');
const index=fs.readFileSync('ingilizce/index.html','utf8');

test('iOS teacher panel repairs admin icons even when cached index and teacher-portal.js are old',async()=>{
 const start=boot.indexOf(' // Self-healing teacher visuals.');
 const end=boot.indexOf(' const ss=window.sessionStorage',start);
 assert.ok(start>=0&&end>start,'Guard is part of the always-network-first teacher boot script');
 const source=boot.slice(start,end);
 const dom=new JSDOM(`<!doctype html><html><head></head><body>
 <main id="tpDashboard" class="tp-approved"><section class="tp-approved-welcome"><div class="tp-approved-intro">
 <div><h2>Merhaba <span>Yönetici</span>!</h2></div></div></section>
 <div class="tp-real-tools">
  <button><strong>Başka bir araç</strong></button>
  <button><span>⚙️</span><strong>Reklam Ayarları</strong></button>
  <button><span class="tp-approved-art tp-art-chart"></span><strong>Sınıf Raporları</strong></button>
 </div><div data-teacher-identity><div id="cogOgretmenKart"><div><button>Öğretmenler</button></div></div></div></main>
 </body></html>`,{url:'https://app.dijimedu.com/ingilizce/?ogretmen=1',runScripts:'outside-only'});
 const w=dom.window;
 w.eval('(()=>{'+source+'})()');
 w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
 const buttons=w.document.querySelectorAll('.tp-real-tools>button');
 assert.equal(buttons[1].querySelector('span').textContent,'📺');
 assert.ok(buttons[1].querySelector('span').classList.contains('tp-tool-fallback-icon'));
 assert.ok(!buttons[2].querySelector('span').classList.contains('tp-tool-fallback-icon'),'3D original artwork must stay intact');
 const css=w.document.getElementById('dmTeacherVisualGuard')?.textContent||'';
 assert.match(css,/tp-approved-welcome \.tp-approved-intro h2/);
 assert.match(css,/-webkit-text-fill-color:#073249!important/);
 assert.match(css,/#cogOgretmenKart>div>button/);
 const later=w.document.createElement('button');
 later.innerHTML='<span>⚙️</span><strong>Candy Papiş</strong>';
 w.document.querySelector('.tp-real-tools').append(later);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(later.querySelector('span').textContent,'🍬','Asynchronously inserted admin cards must be repaired');
 w.close();
});

test('teacher entry and teacher assets use network-first cache behavior',()=>{
 assert.match(sw,/const SURUM = 'diji-v\d+-[^']+'/);
 assert.match(sw,/teacher-portal\.css/);
 assert.match(sw,/teacher-assets\/approved-teacher-2\.webp/);
 assert.match(sw,/url\.searchParams\.get\('ogretmen'\) === '1'/);
 assert.match(index,/teacher-portal-boot\.js\?v=[\w-]+/);
 assert.match(index,/teacher-portal\.css\?v=[\w-]+/);
 assert.match(index,/#dmBootSplash,[\s\S]*#oturumYuklemeOverlay \{ display: none !important; \}/);
 assert.ok(index.indexOf("'tp-home-starting'")<index.indexOf('id="dmBootSplash"'));
});

test('member contact list opens above the active teacher dashboard and closes in place',async t=>{
 const portalCss=fs.readFileSync('ingilizce/teacher-portal.css','utf8');
 const management=fs.readFileSync('ingilizce/student-management.js','utf8');
 const dom=new JSDOM(`<!doctype html><html class="dm-teacher-portal">
 <head><style>${portalCss}</style></head>
 <body class="tp-dash-active"><main id="tpDashboard" class="is-visible">
 <button type="button">Üye İletişim Listesi</button></main>
 <nav id="tpTeacherDock"></nav></body></html>`,{url:'https://example.test/ingilizce/?ogretmen=1',runScripts:'outside-only'});
 const w=dom.window;
 t.after(()=>w.close());
 w.sessionStorage.setItem('ing_ogr_token','test-teacher-token');
 w.fetch=async()=>({json:async()=>({ok:true,liste:[],toplam:0,emailSayisi:0,izinliSayisi:0,telefonSayisi:0})});
 w.eval(management);
 const dashboard=w.document.getElementById('tpDashboard');
 const button=dashboard.querySelector('button');
 let loaded;
 button.onclick=()=>{loaded=w.dmStudentManagement.openContacts();};
 button.click();
 const dialog=w.document.querySelector('.sm-overlay[role="dialog"]');
 assert.ok(dialog);
 assert.ok(Number(w.getComputedStyle(dialog).zIndex)>Number(w.getComputedStyle(dashboard).zIndex));
 await loaded;
 assert.match(dialog.querySelector('#scTable').textContent,/Öğrenci bulunamadı/);
 dialog.querySelector('.sm-close').click();
 assert.equal(w.document.querySelector('.sm-overlay'),null);
 assert.ok(dashboard.classList.contains('is-visible'));
});

test('teacher connection panel shows counts, pages the selected roster and returns to teachers',async t=>{
 const portal=fs.readFileSync('ingilizce/teacher-portal.js','utf8');
 const end=portal.indexOf(' if(document.body.dataset.teacherReset');
 const dom=new JSDOM('<!doctype html><body></body>',{url:'https://example.test/ingilizce/?ogretmen=1',runScripts:'outside-only'});
 const w=dom.window;
 t.after(()=>w.close());
 w.dmTeacherPortalMode=true;
 w.requestAnimationFrame=()=>0;
 w.sessionStorage.setItem('dm_tp_session',JSON.stringify({teacherToken:'test-teacher'}));
 const requests=[];
 const teacher={id:'00000000-0000-4000-8000-000000000001',username:'teacher_one',full_name:'Öğretmen A',il:'İstanbul',ilce:'Kadıköy',school:'Örnek Okul',ogrenciSayisi:26};
 w.fetch=async(_url,options)=>{
  const body=JSON.parse(options.body);
  requests.push(body);
  const liste=body.ogretmenId?[{username:body.sayfa?'ogrenci26':'ogrenci01',class_no:5,branch:'A',status:'approved'}]:[teacher];
  return {ok:true,json:async()=>({ok:true,liste,toplam:body.ogretmenId?26:1,boyut:25,
   iller:[{value:'istanbul',label:'İstanbul'}],ilceler:body.il?[{value:'kadıköy',label:'Kadıköy'}]:[]})};
 };
 w.eval(portal.slice(0,end)+'})();');
 await w.dmTeacherPortal.runHomeAction('teacherConnections');
 assert.equal(requests.length,0);
 w.dmTeacherVerifiedAdmin=true;
 w.dmTeacherVerifiedAdminToken='test-teacher';
 await w.dmTeacherPortal.runHomeAction('teacherConnections');
 const dialog=w.document.querySelector('.tp-shade');
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 await tick();
 const {city,district,sort}=dialog.querySelector('form').elements;
 assert.equal(requests.at(-1).siralama,'azalan');
 assert.equal(district.disabled,true);
 city.value='istanbul';
 city.dispatchEvent(new w.Event('change'));
 await tick();
 assert.equal(requests.at(-1).il,'istanbul');
 assert.equal(district.disabled,false);
 district.value='kadıköy';
 district.dispatchEvent(new w.Event('change'));
 sort.value='artan';
 sort.dispatchEvent(new w.Event('change'));
 await tick();
 assert.equal(requests.at(-1).ilce,'kadıköy');
 assert.equal(requests.at(-1).siralama,'artan');
 assert.equal(requests.at(-1).sayfa,0);
 assert.match(dialog.querySelector('[data-rows]').textContent,/İstanbul \/ Kadıköy/);
 const teacherButton=dialog.querySelector('[data-rows] button');
 assert.match(teacherButton.textContent,/Öğretmen A.*26 öğrenci/);
 teacherButton.click();
 await tick();
 assert.equal(requests.at(-1).ogretmenId,teacher.id);
 assert.match(dialog.querySelector('[data-rows]').textContent,/ogrenci01.*5\/A/);
 dialog.querySelector('[data-next]').click();
 await tick();
 assert.equal(requests.at(-1).sayfa,1);
 assert.match(dialog.querySelector('[data-rows]').textContent,/ogrenci26/);
 dialog.querySelector('[data-back]').click();
 await tick();
 assert.equal(requests.at(-1).ogretmenId,undefined);
 assert.match(dialog.querySelector('[data-rows]').textContent,/26 öğrenci/);
});

test('teacher connection API limits reads to the owner and scopes student pages by teacher ID',async()=>{
 const {adminStudentsAPI}=await import('../supabase/functions/diji-api/admin-students-api.ts');
 const calls=[];
 const teacherId='00000000-0000-4000-8000-000000000001';
 const teachersData=[
  {id:teacherId,username:'teacher_one',school:'İSTANBUL · Kadıköy · Örnek Okul',members:[{count:26}]},
  {id:'2',username:'empty',school:'Eski Okul Adı',members:[{count:0}]},
  ...Array.from({length:498},(_,index)=>({id:String(3+index),username:'other_'+index,school:'Ankara · Çankaya · Okul',members:[{count:1}]})),
  {id:'501',username:'teacher_last',full_name:'Öğretmen Son',school:'İstanbul · Üsküdar · Son Okul',members:[{count:42}]}
 ];
 const db={from(table){
  calls.push(['from',table]);
  const query={};
  for(const fn of ['select','eq','neq','or','order','ilike']){
   query[fn]=(...args)=>{calls.push([fn,...args]);return query;};
  }
  query.range=(from,to)=>{
   calls.push(['range',from,to]);
   return table==='teachers'
    ? {data:teachersData.slice(from,to+1)}
    : {data:[{username:'ogrenci26',class_no:5,branch:'A',status:'approved'}],count:26};
  };
  return query;
 }};
 const {handle}=adminStudentsAPI(db,(body,status=200)=>({body,status}),null);
 const owner={role:'teacher',ogretmenKullanici:'teacher',yonetici:true};
 const read=(actor,body={},method='POST')=>handle('yoneticiOgretmenBaglantilari',body,new URLSearchParams(),actor,method);
 for(const actor of [null,{role:'student'},{...owner,yonetici:false},{...owner,ogretmenKullanici:'other'}]){
  assert.equal((await read(actor)).status,403);
 }
 assert.equal((await read(owner,{},'GET')).status,405);
 assert.equal((await read(owner,{ogretmenId:'invalid'})).status,400);
 assert.deepEqual(calls,[]);
 const teachers=await read(owner);
 assert.equal(teachers.body.toplam,501);
 assert.deepEqual(teachers.body.liste.slice(0,2).map(row=>row.ogrenciSayisi),[42,26]);
 assert.equal(teachers.body.liste.length,25);
 assert.equal(teachers.body.iller.length,2);
 const filtered=await read(owner,{il:'İstanbul',siralama:'artan'});
 assert.deepEqual(filtered.body.liste.map(row=>row.ogrenciSayisi),[26,42]);
 assert.deepEqual(filtered.body.ilceler.map(item=>item.label),['Kadıköy','Üsküdar']);
 assert.equal(filtered.body.liste[0].school,'Örnek Okul');
 const searched=await read(owner,{il:'istanbul',ilce:'Üsküdar',arama:'Öğretmen Son'});
 assert.deepEqual(searched.body.liste.map(row=>row.username),['teacher_last']);
 const legacy=await read(owner,{arama:'empty'});
 assert.equal(legacy.body.liste[0].il,'');
 assert.equal(legacy.body.liste[0].school,'Eski Okul Adı');
 assert.ok(calls.some(([fn,key])=>fn==='eq'&&key==='members.role'));
 assert.ok(calls.some(([fn,_filters,options])=>fn==='or'&&options.referencedTable==='members'));
 calls.length=0;
 const students=await read(owner,{ogretmenId:teacherId,sayfa:1});
 assert.deepEqual(students.body,{ok:true,liste:[{username:'ogrenci26',class_no:5,branch:'A',status:'approved'}],toplam:26,boyut:25});
 assert.ok(calls.some(([fn,key,value])=>fn==='eq'&&key==='teacher_id'&&value===teacherId));
 assert.ok(calls.some(([fn,from,to])=>fn==='range'&&from===25&&to===49));
 assert.ok(calls.some(([fn,fields])=>fn==='select'&&fields==='username,class_no,branch,status'));
});
