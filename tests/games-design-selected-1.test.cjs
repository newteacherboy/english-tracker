'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const js=fs.readFileSync('ingilizce/activity-ui.js','utf8');
const css=fs.readFileSync('ingilizce/activity-ui.css','utf8');
test('two-player Online tab is retired',()=>{assert(!js.includes('ggOnlineTab"'));assert(!js.includes('data-gg-party="duo"'));});
test('approved game design 1 keeps four functioning original tab IDs (two-player tab retired) and category actions',()=>{
 for(const id of ['ggSoloTab','ggFreeTab','ggKonuTab','ggBreakTab']){
  assert.match(js,new RegExp('id="'+id+'"'));
 }
 assert.match(js,/role="tab"/);
 assert.match(js,/aria-selected/);
 assert.match(js,/data-gg-party/);
 for(const s of ['solo','free','konu','break'])assert(js.includes("data-gg-party=\""+s+"\""));
});
test('all four games categories use distinct handmade 48x48 icon markup',()=>{
 for(const id of ['ggSoloTab','ggFreeTab','ggKonuTab','ggBreakTab']){
  const tag=js.match(new RegExp('id="'+id+'"[\\s\\S]*?<svg[^>]*viewBox="0 0 48 48"'));
  assert(tag,'missing illustrated '+id);
 }
});
test('games-only design uses five-column compact tabs and a short Papi card',()=>{
 assert.match(css,/Approved Games landing design 1/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(css,/min-height:104px!important/);
 assert.match(css,/gg-banner\{/);
 assert.match(css,/min-height:84px!important/);
 assert.match(css,/transform:none!important/);
 assert(!css.includes('.gg-page .gg-banner img{width:42%'));
});

test('classroom cards have twelve unique optimized covers while siege keeps its original',()=>{
 const vm=require('node:vm');
 const source=js.match(/const classroomGameCovers=\{[\s\S]*?\n \};/)[0];
 const mapping=vm.runInNewContext(source+'\nclassroomGameCovers');
 const expected=["papiGolClassroom","papiKartopuClassroom","papiDortnalaClassroom","papiBalonActivity","castleWarsActivity","tugOfWarActivity","papiCardsActivity","wordWheelActivity","sentenceRaceActivity","kelimeGoluDuo","dinle-ve-sec","papi-balikci-sinif"]; 
 assert.deepEqual(Object.keys(mapping),expected);
 assert.equal(new Set(Object.values(mapping)).size,12);
 for(const path of Object.values(mapping)){
  assert.match(path,/^games-assets\/classroom-covers-v1\/[a-z-]+\.webp$/);
  const image=fs.readFileSync('ingilizce/'+path);
  assert.equal(image.toString('ascii',0,4),'RIFF');
  assert.equal(image.toString('ascii',8,12),'WEBP');
  assert(image.length<35000,'cover should remain lightweight');
 }
 assert.match(js,/window\.dmTeacherPortalMode&&classroomGameCovers\[card\.id\]/);
 assert.match(js,/papiSiegeClassroom:'papi-kusatma\/cover\.webp'/);
 assert.match(js,/card\.prepend\(classroomCoverArt\('dinle-ve-sec'\)\)/);
 assert.match(js,/card\.prepend\(classroomCoverArt\('papi-balikci-sinif'\)\)/);
});
