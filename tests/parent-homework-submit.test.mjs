import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parentHomework } from '../supabase/functions/diji-api/parent-homework.mjs';

function fixture(assignment) {
  const writes=[];
  const lesson={content:{anlatimHTML:'<p>Study alphabet sounds.</p>',testJSON:[
    {soru:'Choose B.',secenekler:['B','D'],dogru:0},
    {tip:'siralama',soru:'Make a sentence.',parcalar:['I','can','spell.'],cevap:'I can spell.'},
    {tip:'dogruyanlis',soru:'A is a vowel.',dogru:true},
  ]}};
  const records={assignments:assignment,lesson_topics:lesson};
  const db={from(table) {
    const filters={};
    const query={select:()=>query,eq:(key,value)=>{filters[key]=value;return query;},
      maybeSingle:async()=>({data:table==='assignments'&&(!assignment.active||filters.id!==assignment.id)?null:records[table]}),
      upsert:async(value,options)=>{assert.equal(table,'assignment_status');writes.push({value,options});return {error:null};},
    };
    return query;
  }};
  const student={id:'student-8a',class_no:8,branch:'A',teacher_id:'teacher'};
  const request=(operation,body,who=student)=>parentHomework({db,student:who,getAdminIds:async()=>new Set(),operation,
    body:{assignmentId:42,...body},hash:async value=>createHash('sha256').update(value).digest('hex'),json:(data,status=200)=>({data,status})});
  return {request,writes,student};
}

test('a passed lesson saves the assigned student result and retry cannot overwrite the original delivery',async()=>{
  const {request,writes}=fixture({id:42,active:true,class_no:8,branch:'A',teacher_id:'teacher',kind:'ders',title:'Alphabet',payload:{seviye:'A1',kategori:'vocab',konu:'Alphabet'}});
  const {data:{homework}}=await request('parentHomeworkOpen',{});
  assert.deepEqual(homework.questions.map(q=>q.type),['choice','order','choice']);
  assert.equal(homework.questions[0].answer,undefined);
  assert.equal((await request('parentHomeworkSubmit',{version:homework.version,answers:['B']})).status,400);
  assert.equal((await request('parentHomeworkSubmit',{version:'outdated',answers:['B','I can spell.','Doğru']})).status,409);
  const low=await request('parentHomeworkSubmit',{version:homework.version,answers:['D','spell can I','Yanlış']});
  assert.equal(low.data.saved,false);assert.equal(writes.length,0);
  const answers=['B','I can spell.','Doğru'];
  for(let attempt=0;attempt<2;attempt++)assert.equal((await request('parentHomeworkSubmit',{version:homework.version,answers})).data.saved,true);
  assert.deepEqual(writes[0].value,{assignment_id:42,student_id:'student-8a',score:100});
  assert(writes.every(row=>row.options.ignoreDuplicates===true&&row.options.onConflict==='assignment_id,student_id'));
});

test('dialogue completion accepts all verified answers and never allows a different branch to submit', async()=>{
  const {request,writes,student}=fixture({id:42,active:true,class_no:8,branch:'A',teacher_id:'teacher',kind:'ders',title:'Kafede Bir Gün',payload:{contentType:'diyalog',storyId:'cafe'}});
  const {data:{homework}}=await request('parentHomeworkOpen',{});
  assert.equal(homework.kind,'diyalog');
  assert.equal(homework.questions[1].skill,'listening');
  const result={version:homework.version,answers:['Su','Peynirli','Please!']};
  assert.equal((await request('parentHomeworkSubmit',result,{...student,branch:'B'})).status,404);
  assert.equal(writes.length,0);
  assert.deepEqual((await request('parentHomeworkSubmit',result)).data,{ok:true,saved:true,correct:3,total:3});
  assert.equal(writes.length,1);
});
