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
 w.dmTeacherPortal={runHomeAction:action=>calls.push('account:'+action)};
 w.dmTeacherPortalParkur=()=>calls.push('parkur');
 w.dmAdminGiftOpen=()=>calls.push('gift');
 w.dmAdminPushOpen=()=>calls.push('push');
 w.dmTeacherClassesOpen=()=>calls.push('classes');
 w.dmTeacherLeagueOpen=()=>calls.push('classroom');
 const start=source.indexOf('function dmMidnightHome('),end=source.indexOf('\nfunction dmHome(){',start);
 assert.ok(start>=0&&end>start,'mount function preserved');
 w.eval('(()=>{const token=()=>\'teacher-test-token\';let dmAdminRoleToken=\'teacher-test-token\',dmAdminRoleVerified='+owner+',dmHomeOwner='+owner+',dmTeacherInviteCode=\'\';'+
  'const dmTeacherChangeInbox=()=>window.__calls.push(\'requests\'),'+
  'dmStudentList=()=>window.__calls.push(\'students\'),'+
  'dmOpenCanonicalOral=()=>window.__calls.push(\'oral\'),'+
  'dmReportDialog=()=>window.__calls.push(\'reports\'),'+
  'openOwnedTool=key=>window.__calls.push(\'owned:\'+key),'+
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
 assert.match(source,/teacher-dashboard-selected\.css\?v=20261206-teacher-activities-v2/);
 assert.match(index,/teacher-workspace\.js\?v=[\w-]+/);
 assert.match(css,/\.dm-midnight-actions\s*\{\s*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
 assert.match(portal,/\['league','trophy','Sınıfım'\]/);
 assert.ok(portal.includes('teacher-dashboard-assets/${icon}.svg'));
});
const labels=(board,selector)=>[...board.querySelectorAll(selector+':not([hidden])')].map(b=>(b.querySelector('strong')||b).textContent.trim());
test('design A renders the common actions and the requested role-specific tools',()=>{
 const normal=mount(),owner=mount(true);
 try{
  const b=normal.board;
  assert.ok(b.classList.contains('dm-teacher-home-a'));
  assert.ok(b.querySelector('.dm-approved-welcome>img[src="teacher-dashboard-assets/papi-home-a.webp"]'));
  assert.equal(b.querySelectorAll('.dm-home-stat').length,2);
  assert.equal(b.querySelector('aside.dm-home-free').getAttribute('aria-label'),'Öğretmenlerimize tamamen ücretsiz');
  assert.deepEqual(labels(b,'.dm-midnight-actions>button'),['Öğrenci Ekle','Sınıf Oluştur','Davet Et']);
  const common=['Sözlü Yap','Artı-Eksi Ver','Ödev Ver / Ödevler','Sınıfa Duyuru Yap'];
  const requests=['Öğrenci Talepleri','Öğrenci Şifresi Değiştir'];
  assert.deepEqual(labels(b,'.dm-midnight-shortcuts>button'),[...common,'Sınıfını Yarıştır','Ders Anlat / Test Çözdür',...requests]);
  assert.deepEqual(labels(owner.board,'.dm-midnight-shortcuts>button'),[...common,...requests,'Öğrenciler','Öğretmenler','Öğretmen–Öğrenci Bağlantıları','Üye İletişim Listesi']);
  assert.deepEqual(labels(b,'.dm-home-account-menu>button'),['Hesap Değiştir','Giriş Kodunu Değiştir','Ayarlar','Çıkış Yap']);
  assert.deepEqual(labels(owner.board,'.dm-home-account-menu>button'),['Hediye Üyelik','Bildirim Gönder','Hesap Değiştir','Ayarlar','Çıkış Yap']);
  for(const im of b.querySelectorAll('img[src$=".svg"]')){
   assert.ok(fs.existsSync(path.join('ingilizce',im.getAttribute('src'))));
   assert.equal(im.getAttribute('alt'),'');
  }
  b.querySelector('[data-teacher-parkur-switch]').click();
  assert.deepEqual(normal.calls,['parkur']);
 }finally{normal.close();owner.close()}
});
test('design A buttons launch the existing destinations for both roles',()=>{
 const normal=mount(),owner=mount(true);
 try{
  for(const fixture of [normal,owner]){
   fixture.board.querySelectorAll('.dm-midnight-shortcuts>button:not([hidden]),.dm-midnight-actions>button').forEach(button=>button.click());
  }
  assert.deepEqual(normal.calls,[
   'account:students','route:classroom','account:invite',
   'oral','owned:performance','owned:legacyHomework','owned:legacyAnnouncement',
   'account:games','account:library','requests','account:studentDetails'
  ]);
  assert.deepEqual(owner.calls,[
   'account:students','route:classroom','account:invite',
   'oral','owned:performance','owned:legacyHomework','owned:legacyAnnouncement',
   'requests','account:studentDetails','students','account:teacherApprovals','account:teacherConnections','account:contacts'
  ]);
 }finally{normal.close();owner.close()}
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
