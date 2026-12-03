const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const workspace=fs.readFileSync('ingilizce/teacher-workspace.js','utf8');
const tools=fs.readFileSync('ingilizce/teacher-owned-tools.js','utf8');
const portal=fs.readFileSync('ingilizce/teacher-portal.js','utf8');
const server=fs.readFileSync('supabase/functions/diji-api/teacher-portal.mjs','utf8');
test('all teacher workspaces launch own-class scoped tools',()=>{
 for(const key of ['performance','legacyHomework'])assert(workspace.includes("openOwnedTool('"+key+"')"),key);
 assert(workspace.includes("openOwnedTool('legacyAnnouncement')"));
 assert(workspace.includes("add(actions,'Sınıfım'"));
 // Sınıfım (sınıf ligi) öğretmen alt menüsünde, Konu Anlat'ın yanında bir sekmedir.
 assert(portal.includes("['study','book','Konu Anlat']")&&portal.includes("['league','trophy','Sınıfım']"));
 assert(portal.includes('window.dmTeacherLeagueOpen'));
 assert(!portal.includes('data-dash="reports"'));
});
test('teacher tool class sources are authenticated teacher-classes only',()=>{
 assert(tools.includes("action:'list'"));
 assert(tools.includes("'x-diji-token':t"));
 assert(tools.includes('d.classes'));
 for(const op of ['teacherPortalPerformance','teacherPortalAssignment','teacherPortalAnnouncement','teacherPortalClassAnalytics'])
  assert(tools.includes(op),op);
});
test('server verifies active class ownership, strict branch and student scope',()=>{
 assert(server.includes("eq('teacher_id',r.teacher_id).is('archived_at',null)"));
 assert(server.includes("if(!c.data)return fail('Bu sınıf sana ait değil"));
 assert(server.includes("if(studentId&&!recipients.some(x=>x.id===studentId))"));
 assert(server.includes("target_type:pupil?'secili':'sube'"));
 assert(server.includes("...assignment,due_date"));
 assert(server.includes("'teacherPortalAssignment'"));
});

test('Artı-Eksi, Ödev and Duyuru use exact owned 5/A roster and class ID',async t=>{
 const {JSDOM}=require('jsdom');
 const dom=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url:'https://example.test',runScripts:'outside-only'});
 t.after(()=>dom.window.close());
 const w=dom.window,requests=[];
 const teacherToken='teacher-session-at-least-16-characters';
 w.sessionStorage.setItem('ing_ogr_token',teacherToken);
 w.eval("var apiURL = 'https://example.test/diji-api';");
 const classId='11111111-1111-4111-8111-111111111111';
 const students=[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',username:'new_student_a',fullName:'Öğrenci A'},{id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',username:'new_student_b',fullName:'Öğrenci B'}];
 w.fetch=async(url,options)=>{
  const req=JSON.parse(options.body);requests.push({url:String(url),headers:options.headers,req});
  if(String(url).includes('/teacher-classes'))return{ok:true,json:async()=>({ok:true,classes:[{id:classId,classNo:5,branch:'A',name:'5A',students}]})};
  return{ok:true,json:async()=>({ok:true,points:13,studentCount:2,classNo:5,branch:'A'})};
 };
 w.eval(tools);
 await w.dmTeacherOwnedTools.performance();
 let buttons=[...w.document.querySelectorAll('[data-owned-score]')];
 assert.equal(buttons.length,4);
 buttons[0].click();
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(requests.find(x=>x.req.islem==='teacherPortalPerformance')?.req.studentId,students[0].id);
 await w.dmTeacherOwnedTools.announcements();
 assert.equal(w.document.querySelectorAll('[name=studentId] option').length,3);
 w.document.querySelector('[name=title]').value='Ödev hatırlatması';
 w.document.querySelector('[name=message]').value='Yarın sınıfta görüşürüz.';
 w.document.querySelector('[data-owned-form]').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(requests.find(x=>x.req.islem==='teacherPortalAnnouncement')?.req.classId,classId);
 const html=fs.readFileSync('ingilizce/index.html','utf8');
 const modal=html.slice(html.indexOf('<div class="rubric-modal" id="odModal"'),html.indexOf('<script src="app-js/i25-1-papi-tanitimi-yeni-hesapla.js'));
 w.document.body.insertAdjacentHTML('beforeend','<div id="ogretmenMenuModal"></div>'+modal);
 const api=w.fetch;
 w.fetch=async(url,options)=>String(url).includes('dersKonulariGetir')
  ? {ok:true,json:async()=>[{seviye:'A1',kategori:'grammar',konuAdi:'Present Simple'}]} : api(url,options);
 w.confirm=()=>true;
 w.eval(fs.readFileSync('ingilizce/learning-dialogues.js','utf8'));
 w.eval(fs.readFileSync('ingilizce/app-js/i25-1-papi-tanitimi-yeni-hesapla.js','utf8'));
 await w.dmTeacherOwnedTools.homework();
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(w.document.querySelector('#odSinif').value,'5');
 assert.equal(w.document.querySelector('#odSube').value,'A');
 const choose=()=>w.document.querySelector('#odKonular input').click();
 const kind=w.document.querySelector('#odIcerik');
 assert.deepEqual([...kind.options].map(o=>o.value),['ders','hikaye','diyalog']);
 choose();
 for(const type of ['hikaye','diyalog']){
  kind.value=type;kind.dispatchEvent(new w.Event('change'));choose();
 }
 assert.equal(w.document.querySelectorAll('#odSecilenler button').length,3);
 w.document.querySelector('#odVer').click();
 await new Promise(resolve=>setTimeout(resolve,0));
 const assignments=requests.filter(x=>x.req.islem==='teacherPortalAssignment').map(x=>x.req);
 assert.deepEqual(assignments.map(x=>x.kind),['ders','hikaye','diyalog']);
 assert(assignments.every(x=>x.classId===classId));
 assert.equal(assignments[0].topic,'Present Simple');
 assert.equal(assignments[2].storyId,'cafe');
 assert.equal(w.document.querySelectorAll('#odSecilenler button').length,0);
 await w.dmTeacherOwnedTools.homework({content:{kind:'diyalog',level:'A1',storyId:'cafe',label:'Kafede Bir Gün'}});
 assert.equal(kind.value,'diyalog');
 assert(w.document.querySelector('#odKonular input').checked);
 assert(requests.some(x=>String(x.url).includes('/teacher-classes')&&x.headers['x-diji-token']===teacherToken));
});

test('Sınıfım replaces the separate class and report actions',()=>{
 const a=workspace.indexOf("const actions=board.querySelector('.dm-midnight-actions')"),b=workspace.indexOf("board.dmSyncAdminTools=verified=>",a);
 assert(a>=0&&b>a);
 const quick=workspace.slice(a,b);
 assert.match(quick,/add\(actions,'Sınıfım'/);
 assert.doesNotMatch(quick,/add\(actions,'(?:Sınıflarım|Sınıf Raporları|Raporlar)'/);
 assert.match(quick,/dmTeacherLeagueOpen/);
});
test('phone layout keeps teacher home and new actions visible without main scrolling',()=>{
 const css=fs.readFileSync('ingilizce/teacher-workspace.css','utf8');
 assert.match(css,/@media \(max-width:640px\)/);
 assert.match(css,/\.dm-midnight-actions\{\s*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/\.dm-midnight-shortcuts\{\s*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/overflow:hidden!important/);
 assert.match(workspace,/teacher-workspace\.css\?v=[\w-]+/);
});

test('teacher home and teacher panel retain the classic Ödev and Duyuru layouts',()=>{
 assert.match(workspace,/openOwnedTool\('legacyHomework'\)/);
 assert.match(workspace,/openOwnedTool\('legacyAnnouncement'\)/);
 assert.match(portal,/function teacherAnnouncement\(\)\{/);
 assert.match(tools,/document\.getElementById\('duyuruYonetimModal'\)/);
 assert.match(tools,/duyuruEkleGonder/);
 assert.match(tools,/classId:chosen.id/);
 assert.match(tools,/studentId:stu.value/);
 assert.match(tools,/window\.odevEkraniAc\(\{ownedClasses:true,content:options.content\}\)/);
 assert.match(tools,/document\.getElementById\('odSinif'\)/);
 assert.match(tools,/document\.getElementById\('odSube'\)/);
 assert.match(tools,/window\.dmHomeworkSelection/);
 assert.match(tools,/event\.stopImmediatePropagation\(\)/);
});

test('all Sözlü Yap shortcuts use the server-enforced 20 XP interface, not legacy 100 XP flow',()=>{
 assert.match(workspace,/function dmOpenCanonicalOral\(\)/);
 assert.match(workspace,/window\.dmTeacherOral\?\.open/);
 assert.doesNotMatch(workspace,/add\(shortcuts,'Sözlü Yap'[^\n]*openOriginal/);
 assert.doesNotMatch(workspace,/add\(quick,'Sözlü Yap'[^\n]*openOriginal/);
 const oral=fs.readFileSync('ingilizce/teacher-oral.js','utf8');
 assert.match(oral,/<strong>\+20 XP<\/strong>/);
 assert.match(oral,/<strong>−20 XP<\/strong>/);
 const core=fs.readFileSync('supabase/functions/teacher-oral/core.ts','utf8');
 assert.match(core,/db\.rpc\('dm_oral_grade'/);
});
test('the original announcement management retains image theme and display count',()=>{
 assert.match(tools,/dmOwnAnnouncementStyle/);
 assert.match(tools,/duyuruGorselInput/);
 assert.match(tools,/duyuruTemaSelect/);
 assert.match(tools,/duyuruGosterimSelect/);
 assert.match(tools,/stopImmediatePropagation/);
 assert.match(server,/image_link:imageLink\|\|null,theme,display_limit:limit/);
});

test('the first homework or announcement click shows feedback while owned classes load',async()=>{
 const {JSDOM}=require('jsdom');
 const dom=new JSDOM('<!doctype html><body><div id="odModal" style="display:none"></div><div id="duyuruYonetimModal" style="display:none"></div></body>',{url:'https://example.test',runScripts:'outside-only'});
 const w=dom.window;
 try{
  w.sessionStorage.setItem('ing_ogr_token','teacher-token');
  let respond,reads=0;
  w.fetch=()=>{reads++;return new Promise(resolve=>{respond=classes=>resolve({ok:true,json:async()=>({ok:true,classes})});});};
  w.odevEkraniAc=()=>assert.fail('Closing the loading panel must cancel the pending tool');
  w.eval(tools);
  for(const tool of ['legacyHomework','legacyAnnouncement']){
   const opening=w.dmTeacherOwnedTools[tool]();
   assert.match(w.document.querySelector('.dm-owned-veil').textContent,/Sınıflar yükleniyor/);
   w.document.querySelector('.dm-owned-close').click();
   respond([{id:'owned-a',classNo:5,branch:'A'}]);
   await opening;
   assert.equal(w.document.querySelector('.dm-owned-veil'),null);
  }
  const empty=w.dmTeacherOwnedTools.legacyHomework();
  respond([]);
  await empty;
  assert.equal(reads,3,'the empty state uses the class response already received');
  assert.match(w.document.querySelector('.dm-owned-veil').textContent,/henüz sınıfın yok/);
 }finally{w.close();}
});

test('a student opens the assigned text and can retry a failed delivery',async t=>{
 const {JSDOM}=require('jsdom'),html=fs.readFileSync('ingilizce/index.html','utf8');
 const composer=html.slice(html.indexOf('<div class="rubric-modal" id="odModal"'),html.indexOf('<script src="app-js/i25-1-papi-tanitimi-yeni-hesapla.js'));
 const dom=new JSDOM('<!doctype html><div id="soPanel"></div>'+composer,{url:'https://example.test',runScripts:'outside-only',pretendToBeVisual:true});
 t.after(()=>dom.window.close());
 const w=dom.window,$=selector=>w.document.querySelector(selector);
 w.eval("var aktifOgrenciAdi='Ada',apiURL='https://example.test/diji-api'; localStorage.setItem('ing_token','student-token');");
 w.dmMemberUI={sheet(title,html,id){
  const el=w.document.createElement('section');el.id=id;el.innerHTML='<h2></h2><div></div>';el.firstChild.textContent=title;
  const body=el.lastChild;body.innerHTML=html;w.document.body.append(el);
  return {el,body,close:()=>el.remove()};
 }};
 w.sanaOzelTamEkranAc=()=>{$('#soPanel').dataset.returned='yes';};
 w.eval(fs.readFileSync('ingilizce/learning-dialogues.js','utf8'));
 const entry=w.DMLearningDialogues.find(s=>s.type==='story');
 let cursor=0,deliveries=0;
 w.fetch=async(url,options)=>{
  let result={ok:true};
  if(!options&&String(url).includes('odevlerim'))result.liste=[{id:4,tur:'hikaye',baslik:entry.title,veri:{storyId:entry.id}}];
  if(options){
   const body=JSON.parse(options.body);
   if(body.islem==='companionDialogueOpen'){
    assert.equal(body.story,entry.id);result={...result,cursor,answers:{},version:'v0'};
   }
   if(body.islem==='companionDialogueAnswer'){
    const question=entry.questions[cursor];
    result={...result,cursor:++cursor,version:'v'+cursor,correct:true,answer:question.answer,explanation:question.explanation};
   }
   if(body.islem==='odevTamamla'){
    assert.equal(body.id,4);assert.equal(body.ogrenci,'Ada');assert.equal(cursor,entry.questions.length);
    result.ok=++deliveries>1;
   }
   if(body.islem==='companionSummary')result.day='2026-12-03';
  }
  return {ok:result.ok,json:async()=>result};
 };
 const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
 w.eval(fs.readFileSync('ingilizce/learning-companion.js','utf8'));
 w.eval(fs.readFileSync('ingilizce/app-js/i25-1-papi-tanitimi-yeni-hesapla.js','utf8'));
 await w.dmOdevKartCiz();
 $('[data-od="4"]').click();await flush();
 assert.equal($('#lcStory h2').textContent,entry.title);
 for(const question of entry.questions){
  $('[data-lc="read-instead"]')?.click();
  if(question.options)$('[data-option]').click();
  else{
   $('.lc-writing input').value=question.answer;
   $('.lc-writing').dispatchEvent(new w.Event('submit',{cancelable:true}));
  }
  await flush();
  assert.equal(deliveries,cursor===entry.questions.length?1:0);
  const next=[...w.document.querySelectorAll('#lcStory button')].find(button=>/Sonraki adım|Çalışmayı tamamla/.test(button.textContent));
  assert(next,$('.lc-answer-note')?.textContent);next.click();
 }
 assert.match($('[data-homework-status]').textContent,/kaydedilemedi/);
 $('[data-lc="retry-homework"]').click();await flush();
 assert.match($('[data-homework-status]').textContent,/teslim edildi/);
 assert.equal($('[data-od="4"]').textContent,'Tekrar');
 $('[data-lc="back-homework"]').click();assert.equal($('#lcStory'),null);assert.equal($('#soPanel').dataset.returned,'yes');
});
