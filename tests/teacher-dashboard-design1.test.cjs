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
function mount(){
 const dom=new JSDOM('<!doctype html><html><head></head><body><main id="tpTeacherHome"><div class="tp-home-inner"><section id="mount"></section></div></main></body></html>',{url:'https://app.dijimedu.com/ingilizce/',runScripts:'outside-only'});
 const w=dom.window,calls=[];w.__calls=calls;
 w.dmTeacherPortal={runHomeAction:action=>calls.push('account:'+action)};
 w.dmTeacherPortalParkur=()=>calls.push('parkur');
 w.dmTeacherClassesOpen=()=>calls.push('classes');
 w.dmTeacherLeagueOpen=()=>calls.push('classroom');
 const start=source.indexOf('function dmMidnightHome('),end=source.indexOf('\nfunction dmHome(){',start);
 assert.ok(start>=0&&end>start,'mount function preserved');
 w.eval('(()=>{const token=()=>\'teacher-test-token\';let dmAdminRoleToken=\'\',dmAdminRoleVerified=false,dmTeacherInviteCode=\'\';'+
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
 assert.match(source,/teacher-dashboard-selected\.css\?v=20261130-coral-home/);
 assert.ok(index.includes('teacher-workspace.js?v=20261203-student-requests'));
 assert.match(css,/\.dm-midnight-actions\s*\{\s*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
 assert.match(portal,/\['league','trophy','Sınıfım'\]/);
 assert.ok(portal.includes('teacher-dashboard-assets/${icon}.svg'));
});
test('design 1 preserves 4 quick-access cards, 7 two-column actions, Papi, stats and personal Parkur',()=>{
 const f=mount();
 try{
  const b=f.board;
  assert.ok(b.classList.contains('dm-approved-home'));
  assert.ok(b.querySelector('.dm-approved-welcome>img[src="papi-help-v2.png"]'));
  assert.equal(b.querySelectorAll('.dm-midnight-stats button').length,2);
  assert.equal(b.querySelectorAll('.dm-midnight-shortcuts>button').length,4);
  assert.equal(b.querySelectorAll('.dm-midnight-actions>button').length,7);
  assert.deepEqual([...b.querySelectorAll('.dm-midnight-shortcuts>button strong')].map(x=>x.textContent),['Sözlü Yap','Sınıf Oluştur','Artı-Eksi Ver','Öğrenci Talepleri']);
  assert.deepEqual([...b.querySelectorAll('.dm-midnight-actions>button strong')].map(x=>x.textContent),['Öğrenci Ekle','Davet Et','Ödev Ver / Ödevler','Sınıfına Duyuru Yap','Öğrenci Sohbetleri','Öğrenci Şifresi Sıfırla','Yarışma Yaptır']);
  for(const im of b.querySelectorAll('img[src$=".svg"]')){
   const local=path.join('ingilizce',im.getAttribute('src'));
   assert.ok(fs.existsSync(local),local);
   assert.equal(im.getAttribute('alt'),'');
  }
  assert.equal(b.querySelector('.dm-midnight-tools'),null,'regular teachers have no administrator-only tools');
  b.querySelector('[data-teacher-parkur-switch]').click();
  b.querySelector('[data-home-students]').click();
  b.querySelector('[data-home-classes]').click();
  assert.deepEqual(f.calls,['parkur','students','classes']);
 }finally{f.close()}
});
test('approved cards call the same working teacher handlers, never placeholder links',()=>{
 const f=mount();
 try{
  [...f.board.querySelectorAll('.dm-midnight-shortcuts>button')].forEach(x=>x.click());
  [...f.board.querySelectorAll('.dm-midnight-actions>button')].forEach(x=>x.click());
  assert.deepEqual(f.calls,[
   'oral','route:classroom','owned:performance','requests',
   'account:students','account:invite','owned:legacyHomework','owned:legacyAnnouncement',
   'tool:öğrenci sohbetleri','account:studentDetails','route:game'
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
