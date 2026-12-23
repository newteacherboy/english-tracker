import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {worksheetAssignment,worksheetPublic,gradeWorksheet,assignmentImagePath} from '../supabase/functions/diji-api/worksheet-homework.mjs';
import {assignmentBelongs} from '../supabase/functions/diji-api/assignment-completion.mjs';
const q={kind:'quiz',prompt:'Choose: book',choices:['kitap','elma','kalem'],correct:0};
test('worksheet validation and key stripping',()=>{
 const a=worksheetAssignment({grade:3,questions:[q]});assert(a);assert.equal(a.payload.contentType,'worksheet');
 assert(!('correct' in worksheetPublic(a.payload).questions[0]));
 assert.equal(worksheetAssignment({grade:3,questions:[{...q,correct:3}]}),null);
 assert.equal(worksheetAssignment({grade:3,questions:[{...q,kind:'picture',image:'https://example.org/p.png'}]}),null);
 assert.equal(worksheetAssignment({grade:3,questions:Array(51).fill(q)}),null);
 const picture=worksheetAssignment({grade:3,questions:[{...q,kind:'picture',image:'https://localhost/assets/word-images/dec2026-p86/256/habitat-destruction-b387cefef970.webp'}]});
 assert.equal(picture.payload.questions[0].image,'https://app.dijimedu.com/ingilizce/assets/word-images/dec2026-p86/256/habitat-destruction-b387cefef970.webp');
});
test('grading ignores client score and validates every choice',()=>{
 const a=worksheetAssignment({grade:3,questions:[q,q]});
 assert.equal(gradeWorksheet(a.payload,[0,1]).score,50);
 assert.equal(gradeWorksheet(a.payload,[1,1]).score,0);
 assert.equal(gradeWorksheet(a.payload,[0]),null);
 assert.equal(gradeWorksheet(a.payload,[0,8]),null);
});
test('administrator worksheet cannot cross teacher boundary',()=>{
 const o={class_no:3,branch:'A',teacher_id:'owner',payload:{contentType:'worksheet'}};
 const s={class_no:3,branch:'A',teacher_id:'other'};
 assert(!assignmentBelongs(o,s,new Set(['owner'])));
 assert(assignmentBelongs(o,{...s,teacher_id:'owner'},new Set(['owner'])));
 assert(!assignmentBelongs(o,{...s,teacher_id:'owner',branch:'B'},new Set(['owner'])));
});

test('selected worksheets restrict classmates and keep the roster private',async()=>{
 const {worksheetRecipients}=await import('../supabase/functions/diji-api/worksheet-homework.mjs');
 const roster=[{id:'a'},{id:'b'}];
 for(const ids of [[],null,['a','outside'],['outside']])assert.equal(worksheetRecipients(ids,roster),null);
 const a=worksheetAssignment({grade:3,questions:[q]});
 a.payload.recipientIds=worksheetRecipients(['a'],roster);
 a.teacher_id='t';a.class_no=3;a.branch='A';
 const s={id:'a',class_no:3,branch:'a',teacher_id:'t'};
 assert(assignmentBelongs(a,s,new Set()));
 assert(!assignmentBelongs(a,{...s,id:'b'},new Set(['t'])));
 assert(!assignmentBelongs(a,{...s,teacher_id:'other'},new Set(['t'])));
 assert(!('recipientIds' in worksheetPublic(a.payload)));
});

test('lesson booklet tracks only students belonging to the sending teacher and class',()=>{
 const o={class_no:3,branch:'A',teacher_id:'owner',payload:{lessonBook:true}};
 const s={class_no:3,branch:'a',teacher_id:'owner'};
 assert(assignmentBelongs(o,s,new Set(['owner'])));
 assert(!assignmentBelongs(o,{...s,teacher_id:'other'},new Set(['owner'])));
 assert(!assignmentBelongs(o,{...s,branch:'B'},new Set(['owner'])));
});

test('updated curriculum illustrations work for both picture and matching assignments',()=>{
 const root='https://app.dijimedu.com/ingilizce/';
 const localPaths=['assets/word-images/review-dec23/0857.webp','assets/word-images/pilot/a-mouse-is-small-19a0f2dd0f.png'];
 for(const path of localPaths){
  for(const kind of ['picture','match']){
   const a=worksheetAssignment({grade:3,questions:[{...q,kind,image:root+path}]});
   assert(a);assert.equal(a.payload.questions[0].image,root+path);
   assert.equal(gradeWorksheet(a.payload,[0]).score,100);
  }
 }
 // Every literal local curriculum image location currently used by the resolver is supported.
 const source=readFileSync(new URL('../ingilizce/route-questions.js',import.meta.url),'utf8');
 const paths=[...source.matchAll(/assets\/word-images\/[^"'\x60\s,]+?\.(?:webp|png)/g)].map(m=>m[0]);
 assert(paths.length>1000);
 for(const path of paths)assert.equal(assignmentImagePath(path),root+path,path);
 let error='';
 assert.equal(worksheetAssignment({grade:3,questions:[q,{...q,kind:'picture',image:'https://example.com/photo.png'}]},msg=>error=msg),null);
 assert.match(error,/^2\. soru: Görsel/);
 assert.equal(assignmentImagePath('https://example.org/whatever.webp'),null);
 assert.equal(assignmentImagePath('assets/word-images/review-dec23/../secret.webp'),null);
});
