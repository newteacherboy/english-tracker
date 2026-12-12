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
function mount(owner=false){
 const dom=new JSDOM('<!doctype html><html><head></head><body><main id="tpTeacherHome"><div class="tp-home-inner"><section id="mount"></section></div></main></body></html>',{url:'https://app.dijimedu.com/ingilizce/',runScripts:'outside-only'});
 const w=dom.window,calls=[];w.__calls=calls;
 w.dmTeacherPortal={
  runHomeAction:action=>calls.push('account:'+action),
  openSmartboardHub:()=>calls.push('board'),
  addStudents:classroom=>calls.push('studentsFor:'+(classroom?.id||''))
 };
 w.dmTeacherPortalParkur=()=>calls.push('parkur');
 w.dmAdminGiftOpen=()=>calls.push('gift');
 w.dmAdminPushOpen=()=>calls.push('push');
 w.dmTeacherClassesOpen=options=>calls.push(options?.create?'newClass':'classes');
 w.dmTeacherLeagueOpen=()=>calls.push('classroom');
 const start=source.indexOf('function dmMidnightHome('),end=source.indexOf('\nfunction dmHome(){',start);
 assert.ok(start>=0&&end>start,'mount function preserved');
 w.eval('(()=>{const token=()=>\'teacher-test-token\';let dmAdminRoleToken=\'teacher-test-token\',dmAdminRoleVerified='+owner+',dmHomeOwner='+owner+',dmTeacherInviteCode=\'\';'+
  'const dmWorksheetOwner=()=>dmHomeOwner,dmOpenWorksheet=()=>window.__calls.push(\'content\');'+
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
test('teacher console keeps dock tabs out of the left management list',()=>{
 const normal=mount(),owner=mount(true);
 try{
  const b=normal.board;
  const common=['Artı / Eksi','Duyuru Yap','Davet Et','Öğrenci Talepleri','Öğrenci Şifresi'];
  const admin=['Öğrenciler','Öğretmenler','Öğretmen–Öğrenci Bağlantıları','Üye İletişim Listesi'];
  assert.ok(b.classList.contains('dm-teacher-console'));
  assert.deepEqual(labels(b,'[data-console-classes]>button'),['Sınıf Oluştur','Öğrenci Ekle']);
  for(const fixture of [normal,owner]){
   assert.deepEqual(labels(fixture.board,'[data-console-lesson]>button'),['Sözlü Yap','Ödev Ver','Ders Anlat','Oyun Oynat']);
   assert.deepEqual(labels(fixture.board,'[data-console-tools]>button'),fixture===owner
    ? [...common.slice(0,2),'Oyun Duyuruları',...common.slice(2)] : common);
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

test('teacher console defaults to the first class without a header selector and opens the existing destinations',()=>{
 const f=mount(true);
 const classrooms=[{id:'first',classNo:5,branch:'A',students:[{}]},{id:'second',classNo:6,branch:'B',students:[{},{}]}];
 try{
  assert.equal(f.board.querySelector('.dm-console-class'),null);
  assert.equal(f.board.querySelector('[data-console-content] button').textContent,'PDF Oluştur');
  f.board.querySelector('[data-console-content] button').click();
  f.board.dmSyncClassrooms(classrooms,3);
  f.board.querySelector('[data-teacher-smartboard-open]').click();
  f.board.querySelectorAll('[data-console-classes]>button,[data-console-lesson]>button,.dm-console-side button:not([hidden])').forEach(button=>button.click());
  assert.deepEqual(f.calls,[
   'content','board','owned:performance','owned:legacyAnnouncement','account:gameNotices','account:invite','requests','account:studentDetails',
   'students','account:teacherApprovals','account:teacherConnections','account:contacts',
   'newClass','studentsFor:first','oral','owned:legacyHomework:first','account:library','account:games'
  ]);
 }finally{f.close()}
});

test('account settings and teacher code use the home actions',()=>{
 const f=mount();
 try{
  const account=f.board.querySelector('.dm-home-account');
  account.open=true;
  account.querySelector('[data-account-action="code"]').click();
  assert.equal(account.open,false);
  f.board.querySelector('.dm-home-teacher-code button').click();
  assert.deepEqual(f.calls,['account:code','account:copyCode']);
  assert.doesNotMatch(portal,/\['panel','cap','Öğretmen Paneli'\]/);
 }finally{f.close()}
});
