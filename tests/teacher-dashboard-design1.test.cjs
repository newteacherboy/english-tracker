'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('ingilizce/teacher-workspace.js','utf8');
const portal=fs.readFileSync('ingilizce/teacher-portal.js','utf8');
const css=fs.readFileSync('ingilizce/teacher-dashboard-selected.css','utf8');
const index=fs.readFileSync('ingilizce/index.html','utf8');
const assets='ingilizce/teacher-dashboard-assets';
function mount(owner=false,{boardAccess=true}={}){
 const dom=new JSDOM('<!doctype html><html><head></head><body><main id="tpTeacherHome"><div class="tp-home-inner"><section id="mount"></section></div></main></body></html>',{url:'https://app.dijimedu.com/ingilizce/',runScripts:'outside-only'});
 const w=dom.window,calls=[];w.__calls=calls;
 w.dmTeacherPortal={
  runHomeAction:action=>calls.push('account:'+action),
  openSmartboardHub:()=>calls.push('board'),
  canOpenBoard:()=>boardAccess,
  addStudents:classroom=>calls.push('studentsFor:'+(classroom?.id||''))
 };
 w.dmTeacherPortalParkur=()=>calls.push('parkur');
 w.dmAdminGiftOpen=()=>calls.push('gift');
 w.dmAdminPushOpen=()=>calls.push('push');
 w.dmAdminSiteStatsOpen=()=>calls.push('siteStats');
 w.dmTeacherClassesOpen=options=>calls.push(options?.create?'newClass':'classes');
 w.dmTeacherLeagueOpen=()=>calls.push('classroom');
 const start=source.indexOf('function dmStudioHome('),end=source.indexOf('\nfunction dmHome(){',start);
 assert.ok(start>=0&&end>start,'mount function preserved');
 w.eval('(()=>{const token=()=>\'teacher-test-token\';let dmAdminRoleToken=\'teacher-test-token\',dmAdminRoleVerified='+owner+',dmHomeOwner='+owner+',dmTeacherInviteCode=\'\';'+
  'const dmCanCreateContent=()=>true,dmOpenWorksheet=()=>window.__calls.push(\'content\');'+
  'const dmTeacherChangeInbox=()=>window.__calls.push(\'requests\'),'+
  'dmStudentList=()=>window.__calls.push(\'students\'),'+
  'dmOpenCanonicalOral=()=>window.__calls.push(\'oral\'),'+
  'dmReportDialog=()=>window.__calls.push(\'reports\'),'+
  'openOwnedTool=(key,c)=>window.__calls.push(\'owned:\'+key+(c?.id?\':\'+c.id:\'\')),'+
  'dmUseTool=key=>window.__calls.push(\'tool:\'+key);'+
  source.slice(start,end)+';window.renderApprovedHome=dmMidnightHome;})()');
 const board=w.document.querySelector('#mount');
 w.renderApprovedHome(board,key=>calls.push('route:'+key));
 return {dom,w,board,calls,close:()=>w.close()};
}
test('approved visual uses 21 separate safe, valid SVG assets, all referenced artwork exists',()=>{
 const names=['cap','people','people-add','school','mic','chart','clipboard','megaphone','chat','games','books','home','book','bolt','leaf','plus-minus','trophy','report','sparkle','arrow-right','laurel'];
 for(const name of names){
  const svg=fs.readFileSync(path.join(assets,name+'.svg'),'utf8');
  assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,name);
  assert.match(svg,/<\/svg>\s*$/,name);
  assert.doesNotMatch(svg,/<script|onload=|onerror=|<foreignObject|javascript:/i,name);
  const manifest=JSON.parse(fs.readFileSync('docs/media-rights-manifest.json','utf8'));
  const record=manifest.assets.find(r=>r.path==='ingilizce/teacher-dashboard-assets/'+name+'.svg');
  assert.ok(record,name+' needs a provenance record');
  assert.equal(record.status,'original-vector');
  assert.equal(record.bytes,Buffer.byteLength(svg));
  assert.equal(record.sha256,createHash('sha256').update(svg).digest('hex'));

 }
 assert.match(source,/teacher-dashboard-selected\.css\?v=[\w-]+/);
 assert.match(index,/teacher-workspace\.js\?v=[\w-]+/);
 assert.match(css,/\.dm-console-tiles\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(portal,/\['league','trophy','Sınıfım'\]/);
 assert.ok(portal.includes('teacher-dashboard-assets/${icon}.svg'));
});
test('worksheet panel loads its versioned CSS as a stylesheet',()=>{
 assert.match(source,/load\('teacher-worksheet\.css\?v=[\w-]+',\s*true\)/);
});
const labels=(board,selector)=>[...board.querySelectorAll(selector+':not([hidden])')].map(b=>(b.querySelector('strong')||b).textContent.trim());
test('teacher console groups tools by access level',()=>{
 const normal=mount(),owner=mount(true);
 try{
  const b=normal.board;
  const common=['Öğrenci Şifresi'];
  const admin=['Öğrenciler','Öğretmenler','Öğretmen–Öğrenci Bağlantıları','Üye İletişim Listesi','Site İstatistikleri'];
  assert.ok(b.classList.contains('dc-home'));
  assert.deepEqual(labels(b,'[data-console-classes]>button'),['Sınıf Oluştur','Öğrenci Ekle','Öğrenci Talepleri']);
  for(const fixture of [normal,owner]){
   const board=fixture.board;
   assert.equal(board.querySelector('[data-slides]').hidden,false);
   for(const btn of board.querySelectorAll('.dc-group:not([hidden])>button')){
    btn.click();
    assert.equal(board.querySelectorAll('.dc-group>button[aria-expanded=true]').length,1);
    assert.equal(btn.nextElementSibling.hidden,false);
   }
   assert.deepEqual(labels(fixture.board,'[data-console-tools]>button'),fixture===owner
    ? ['Duyuru Yap',...common] : common);
  }
  assert.equal(b.querySelector('[data-console-admin]').hidden,true);
  assert.deepEqual(labels(owner.board,'[data-console-admin]>button'),admin);
  assert.deepEqual(labels(b,'.dm-home-account-menu>button'),['Hesap Değiştir','Giriş Kodunu Değiştir','Ayarlar','Çıkış Yap']);
  assert.deepEqual(labels(owner.board,'.dm-home-account-menu>button'),['Hediye Üyelik','Bildirim Gönder','Hesap Değiştir','Ayarlar','Çıkış Yap']);
  for(const im of b.querySelectorAll('img')){
   assert.ok(fs.existsSync(path.join('ingilizce',im.getAttribute('src'))));
   assert.equal(im.getAttribute('alt'),'');
  }
  b.querySelector('[data-teacher-parkur-switch]').click();
  assert.deepEqual(normal.calls,['parkur']);
 }finally{normal.close();owner.close()}
});

test('teacher console hides the presentation shortcut when the current session does not open presentations',()=>{
 const fixture=mount(false,{boardAccess:false});
 try{assert.equal(fixture.board.querySelector('[data-slides]').hidden,true);}
 finally{fixture.close();}
});

test('teacher console defaults to the first class with a header selector and opens the existing destinations',()=>{
 const f=mount(true);
 const classrooms=[{id:'first',classNo:5,branch:'A',students:[{}]},{id:'second',classNo:6,branch:'B',students:[{},{}]}];
 try{
  assert.equal(f.board.querySelector('select').hidden,true);
  assert.equal(f.board.querySelector('[data-console-content]').textContent,'İçerikOluştur');
  f.board.querySelector('[data-console-content]').click();
  f.board.dmSyncClassrooms(classrooms,3);
  f.board.querySelector('[data-teacher-smartboard-open]').click();
  f.board.querySelectorAll('[data-invite-teacher],[data-play],[data-study],[data-oral],[data-performance],[data-homework],.dc-group>div>button:not([hidden])').forEach(button=>button.click());
  assert.deepEqual(f.calls,[
   'content','board','account:invite','account:games','account:library','oral','owned:performance','owned:legacyHomework:first',
   'newClass','studentsFor:first','requests','account:announcements',
   'account:studentDetails','students','account:teacherApprovals','account:teacherConnections','account:contacts'
  ]);
  f.board.querySelector('select').selectedIndex=1;
  f.board.querySelector('[data-homework]').click();
  assert.equal(f.calls.at(-1),'owned:legacyHomework:second');
 }finally{f.close()}
});

test('account settings and teacher code use the home actions',()=>{
 const f=mount();
 try{
  const account=f.board.querySelector('.dm-home-account');
  account.open=true;
  account.querySelector('[data-account-action="code"]').click();
  assert.equal(account.open,false);
  f.board.querySelector('.dc-code button').click();
  assert.deepEqual(f.calls,['account:code','account:copyCode']);
  assert.doesNotMatch(portal,/\['panel','cap','Öğretmen Paneli'\]/);
 }finally{f.close()}
});

test('Studio uses the chosen class across students, invitations, homework and reports',()=>{
 const f=mount();
 try{
  const {board:b,w,calls}=f;
  b.activateStudio();
  const click=title=>{
   const control=Array.from(b.querySelectorAll('.ds-root button')).find(el=>!el.closest('[hidden]')&&el.textContent.includes(title));
   assert.ok(control,title);control.click();
  };
  const group={classNo:6,branch:'B',id:'second',code:'selected'};
  b.dmSyncClassrooms([{classNo:5,branch:'A',id:'first'},group]);
  b.querySelector('select').value='second';
  w.dmTeacherInvites={open:code=>calls.push(code)};
  w.dmTeacherClassroom={open:opts=>calls.push(opts.tab+':'+opts.classId+':'+opts.roster)};
  w.dmTeacherPortal.addStudents=(c,_,bulk)=>calls.push(c.id+':'+bulk);
  click('Kod Gir');click('Ödevler');click('Sınıflar');
  assert.equal(b.querySelector('.ds-page:not([hidden])').textContent.includes('Öğrenci ekle'),false);
  click('Sınıf oluştur');click('Öğrenciler');click('Öğrenci ekle');click('Toplu üyelik aç');
  click('Sınıf davet bağlantısı');click('Sınıftan çıkar');click('Öğrenci talepleri');
  click('Ana Sayfa');click('Raporlar');click('Sınıf raporları');
  assert.deepEqual(calls,['board','owned:legacyHomework:second','newClass','second:false','second:true','selected','students:second:true','requests','learning:second:false']);
 }finally{f.close()}
});
test('Studio keeps owner-only actions private and preserves account and portal actions',()=>{
 for(const isOwner of [false,true]){
  const f=mount(isOwner);
  try{
   const b=f.board;b.activateStudio();b.dmSyncAdminTools(isOwner);
   assert.equal(b.querySelector('.ds-pro').hidden,!isOwner);
   assert.equal(b.querySelector('.ds-group:last-child [data-owner-only]').hidden,!isOwner);
   assert.equal(Array.from(b.querySelectorAll('.ds-row')).find(el=>el.textContent.includes('hesabı sil')).hidden,!isOwner);
   b.querySelector('[data-teacher-parkur-switch]').click();
   b.querySelector('.dc-code button').click();
   b.querySelector('[data-invite-teacher]').click();
   assert.deepEqual(f.calls,['parkur','account:copyCode','account:invite']);
  }finally{f.close()}
 }
});
test('Studio retries a failed stylesheet load and upgrades an already mounted home',async()=>{
 const f=mount();
 try{
  const {board:b,w}=f;
  const start=source.indexOf('let dmStudioCSS,dmStudioRetryAt');
  const end=source.indexOf('function dmMidnightHome(',start);
  let attempts=0;
  w.fakeLoad=()=>Promise.resolve(++attempts>1);
  w.eval('(()=>{const loadStyle=window.fakeLoad;'+source.slice(start,end)+';window.ensureStudio=dmEnsureStudio;window.retryStudio=()=>{dmStudioRetryAt=0;};})()');
  w.ensureStudio(b);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(b.classList.contains('dc-home'),true);
  w.retryStudio();w.ensureStudio(b);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(b.classList.contains('dm-studio'),true);
  assert.equal(attempts,2);
 }finally{f.close()}
});

test('Studio header keeps the existing personal parkur action immediately before class selection',()=>{
 const f=mount();
 try{
  const b=f.board;
  b.activateStudio();
  b.dmSyncClassrooms([{classNo:5,branch:'A',id:'first'}]);
  const picker=b.querySelector('.ds-header select');
  assert.ok(picker);
  assert.equal(picker.previousElementSibling.matches('[data-teacher-parkur-switch]'),true);
  picker.previousElementSibling.click();
  assert.deepEqual(f.calls,['parkur']);
 }finally{f.close()}
});

test('Studio dock replaces legacy visuals but preserves canonical routing and dialog navigation',()=>{
 const f=mount();
 try{
  const {w,board:b,calls}=f;
  b.id='dmTeacherDesignV2';
  w.dmTeacherPortalMode=true;
  const dock=w.document.createElement('nav');dock.id='tpTeacherDock';dock.dataset.dynamicDock='1';
  dock.innerHTML='<button data-route="home">Home</button><button data-route="games" class="active">Games</button><button data-route="study">Study</button>';
  w.document.body.append(dock);
  dock.querySelector('[data-route=home]').onclick=()=>calls.push('home');
  const start=source.indexOf('function dmStudioDockSync('),end=source.indexOf('function dmInstallDock(',start);
  const mirrorStart=source.indexOf('function mountTeacherPageDock('),mirrorEnd=source.indexOf('function teacherPageBrand(',mirrorStart);
  w.eval('const $=id=>document.getElementById(id);'+source.slice(start,end)+source.slice(mirrorStart,mirrorEnd)+';window.syncStudioDock=dmStudioDockSync;window.mirrorStudioDock=mountTeacherPageDock;');
  w.syncStudioDock();w.syncStudioDock();
  assert.equal(dock.querySelectorAll('[data-studio-target]').length,5);
  assert.equal(dock.querySelectorAll('[data-route][hidden]').length,3);
  assert.equal(dock.querySelector('[data-studio-target].active').dataset.studioTarget,'lessons');
  dock.querySelector('[data-studio-target=students]').click();
  b.activateStudio();
  assert.match(b.querySelector('.ds-page:not([hidden])').textContent,/Öğrenci yönetimi/);
  const dialog=w.document.createElement('dialog');w.document.body.append(dialog);
  w.mirrorStudioDock(dialog,'presentations',()=>calls.push('close'));
  assert.equal(dialog.querySelectorAll('[data-studio-target]').length,5);
  dialog.querySelector('[data-studio-target=classes]').click();
  assert.match(b.querySelector('.ds-page:not([hidden])').textContent,/Sınıf yönetimi/);
  assert.deepEqual(calls,['home','close','home']);
 }finally{f.close()}
});

test('Site İstatistikleri is reachable from Studio menu only for verified owner',()=>{
 for(const isOwner of [false,true]){
  const f=mount(isOwner);
  try{
   const {w,board:b,calls}=f;
   w.dmTeacherPortalMode=true;
   b.activateStudio();
   b.dmSyncAdminTools(isOwner);
   b.dmStudioNavigate('menu');
   const button=[...b.querySelectorAll('.ds-root [data-owner-only]')].find(el=>el.textContent==='Site İstatistikleri');
   assert.ok(button,'statistics link is attached to the current Studio menu');
   assert.equal(!!button.closest('[hidden]'),!isOwner);
   button.click();
   assert.deepEqual(calls,isOwner?['siteStats']:[]);
  }finally{f.close()}
 }
});
