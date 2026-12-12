const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={};vm.runInNewContext(fs.readFileSync('ingilizce/teacher-lesson-book.js','utf8'),{window});
const B=window.DMTeacherLessonBook,fixture=require('./fixtures/ders-konu-ornek.json');
test('lesson booklet preserves example and all four test types',()=>{
 const lesson=B.normalize({konuAdi:'Alphabet and spelling'},fixture,new Set(['examples','test','key']));
 assert.equal(lesson.examples.length,10);assert.equal(lesson.questions.length,10);
 assert.equal(lesson.questions.filter(q=>q.kind==='siralama').length,2);
 assert.equal(lesson.questions.filter(q=>q.kind==='dogruyanlis').length,1);
 assert.equal(lesson.questions[0].answer,'B) 26');
});
