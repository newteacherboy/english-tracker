const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const workspace=fs.readFileSync('ingilizce/teacher-workspace.js','utf8');
const tools=fs.readFileSync('ingilizce/teacher-owned-tools.js','utf8');
const portal=fs.readFileSync('ingilizce/teacher-portal.js','utf8');
const server=fs.readFileSync('supabase/functions/diji-api/teacher-portal.mjs','utf8');
test('all teacher workspaces launch own-class scoped tools',()=>{
 for(const key of ['performance','reports','legacyHomework'])assert(workspace.includes("openOwnedTool('"+key+"')"),key);
 assert(workspace.includes("openOwnedTool('legacyAnnouncement')"));
 assert(workspace.includes("add(shortcuts,'Raporlar'"));
 // Sınıfım (sınıf ligi) öğretmen alt menüsünde, Konu Anlat'ın yanında bir sekmedir.
 assert(portal.includes('data-route="study"')&&portal.indexOf('data-route="league"')>portal.indexOf('data-route="study"'));
 assert(portal.includes('window.dmTeacherLeagueOpen'));
 assert(portal.includes("data-dash=\"reports\""));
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
 assert(server.includes("kind:type,title,payload"));
 assert(server.includes("'teacherPortalAssignment'"));
});

test('Artı-Eksi, Ödev and Duyuru use exact owned 5/A roster and class ID',async()=>{
 const {JSDOM}=require('jsdom');
 const dom=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url:'https://example.test',runScripts:'outside-only'});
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
 await w.dmTeacherOwnedTools.homework();
 assert.equal(w.document.querySelectorAll('[data-owned-class] option').length,1);
 w.document.querySelector('[data-owned-form]').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(requests.find(x=>x.req.islem==='teacherPortalAssignment')?.req.classId,classId);
 assert(requests.some(x=>String(x.url).includes('/teacher-classes')&&x.headers['x-diji-token']===teacherToken));
 dom.window.close();
});

test('Sınıflarım and Sınıf Raporları live in Quick Actions, not All Tools',()=>{
 const a=workspace.indexOf("const actions=board.querySelector('.dm-midnight-actions')"),b=workspace.indexOf("board.dmSyncAdminTools=verified=>",a);
 assert(a>=0&&b>a);
 const quick=workspace.slice(a,b);
 assert.match(quick,/add\(actions,'Sınıflarım'/);
 assert.match(quick,/add\(actions,'Sınıf Raporları'/);
 const allTools=workspace.slice(b,workspace.indexOf("if(sessionStorage.getItem('ing_ogr_yonetici')",b));
 assert.doesNotMatch(allTools,/add\(extra,'Sınıflarım'/);
 assert.doesNotMatch(allTools,/add\(extra,'Sınıf Raporları'/);
 assert.match(quick,/dmTeacherReportsOpen/);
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
 assert.match(tools,/window\.odevEkraniAc\(\{ownedClasses:true\}\)/);
 assert.match(tools,/document\.getElementById\('odSinif'\)/);
 assert.match(tools,/document\.getElementById\('odSube'\)/);
 assert.match(tools,/document\.querySelectorAll\('#odKonular input\[data-k\]:checked'\)/);
 assert.match(tools,/document\.querySelectorAll\('#odOyunlar input\[data-o\]:checked'\)/);
 assert.match(tools,/event\.stopImmediatePropagation\(\)/);
});
test('classic homework game choices remain accepted by secured assignment endpoint',()=>{
 for(const code of ['ky','jp','bosluk','hafiza','yagmur','asmaca','kelimebul','eslestirme','tren','dikte','cumle'])
  assert.ok(server.includes("'"+code+"'"),code);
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
