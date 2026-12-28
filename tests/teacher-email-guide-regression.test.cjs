const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const portal=fs.readFileSync('ingilizce/teacher-portal.js','utf8');
const guide=fs.readFileSync('ingilizce/email-guide.js','utf8');
const surface=fs.readFileSync('ingilizce/notice-surface.js','utf8');
const helper=portal.slice(portal.indexOf(' let teacherEmailGuideLoading='),portal.indexOf(' let teacherEmailReminderChecked='));
function fixture(preloaded){
 const calls=[],window={},document={createElement(){return {remove(){}}},head:{append(s){calls.push('load');window.dmEmailGuide={open:src=>calls.push(src)};queueMicrotask(()=>s.onload());}}};
 if(preloaded)window.dmEmailGuide={open:src=>calls.push(src)};
 const run=new Function('window','document',helper+';return openTeacherEmailGuide;')(window,document);
 return {calls,run};
}
test('explicit teacher button opens the guide without a network request if already loaded',async()=>{const f=fixture(true);await f.run('teacher');assert.deepEqual(f.calls,['teacher']);});
test('missing guide loads on demand before opening the in-app dialog',async()=>{const f=fixture(false);await f.run('teacher');assert.deepEqual(f.calls,['load','teacher']);});
test('manual email guide opts out of automatic notice queue, signup remains eligible',()=>{assert.match(guide,/if\(source!=='signup'\)screen\.dataset\.emailGuideManual='1'/);assert.match(surface,/#dmEmailGuide:not\(\[data-email-guide-manual\]\)/);assert.match(guide,/data-eg-check[^>]*>/);assert.match(guide,/\[data-eg-check\].*addEventListener\('click',check\)/);});
