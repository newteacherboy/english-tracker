const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=name=>fs.readFileSync(name,'utf8');
test('worksheet and lesson booklet inline choices include every unit/topic',()=>{
 const sheet=read('ingilizce/teacher-worksheet.js'),book=read('ingilizce/teacher-lesson-book.js'),styles=read('ingilizce/teacher-pages.css');
 assert.match(sheet,/inlineChoices\(availableUnits\.map/);
 assert.match(book,/shortcuts\(allTopics,chosen,'topics'\)/);
 assert.match(styles,/@media\(min-width:768px\)[\s\S]*?\.dm-page-mobile-picker\{display:none!important\}/);
 assert.match(styles,/@media\(max-width:767px\)[\s\S]*?\.dm-page-options:is\(\.unit,\.topics\)\{display:none!important\}/);
});
test('five-column teacher game catalog does not replace the topic hub or student UI',()=>{
 const styles=read('ingilizce/teacher-pages.css'),activity=read('ingilizce/activity-ui.js');
 assert.match(styles,/html\.dm-teacher-portal[^\n]*:not\(\[data-gg-party="konu"\]\) \.gg-overview:not\(\[hidden\]\)\{\s*display:grid!important;grid-template-columns:repeat\(5,/);
 assert.match(styles,/border-radius:50%!important/);
 assert.match(activity,/if\(!window\.dmTeacherPortalMode\)return source/);
 assert.match(activity,/if\(party==='konu'\)window\.dmTopicGames\?\.mount/);
});
test('PDF homework list uses teacher credentials, server scope, and shows both types and scores',()=>{
 const ui=read('ingilizce/app-js/i25-1-papi-tanitimi-yeni-hesapla.js'),server=read('supabase/functions/diji-api/index.ts');
 assert.match(ui,/islem:'odevListesiOgretmen',t:teacherToken/);
 assert.match(ui,/Çalışma Kâğıdı \(PDF\)/);assert.match(ui,/Ders Anlatım Föyü \(PDF\)/);
 assert.match(ui,/scores\.get\(name\)/);
 assert.match(server,/a\.teacher_portal_access_id \? query\.eq\("teacher_id", a\.teacher_id\)/);
 assert.match(server,/const hedef = ogr\.filter\(\(s: any\) => assignmentBelongs\(o,s,Yo\.ids\)\)/);
});
