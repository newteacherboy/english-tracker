import test from 'node:test';
import assert from 'node:assert/strict';
import {contentAssignment,assignmentKind,gradeListenPick,publicAssignmentPayload} from '../supabase/functions/diji-api/homework-content.mjs';
const root='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/';
const card=(i,other)=>({en:'word'+i,tr:'kelime'+i,unit:1,topic:'Theme',src:root+'word-images/512/000'+i+'.webp',url:root+'ses/v1/English/en-'+i+'.mp3',answer:i%2,other});
const cards=[card(1,1),card(2,0)];
test('Listen and choose assignment preserves fixed deck and scores all answers',()=>{
 const a=contentAssignment({kind:'listenPick',grade:2,cards});
 assert.equal(assignmentKind(a),'listenPick');
 assert.deepEqual(a.payload.cards,cards);
 assert.equal(gradeListenPick(a.payload,[1,0]).score,100);
 assert.equal(gradeListenPick(a.payload,[1,1]).score,50);
 assert.equal(gradeListenPick(a.payload,[0,1]).score,0);
 assert.equal(gradeListenPick(a.payload,[1]),null);
 assert.equal(publicAssignmentPayload({...a.payload,assignedStudentIds:['a']}).assignedStudentIds,undefined);
});
test('Listen and choose rejects unsafe media and invalid options',()=>{
 for(const bad of [{...cards[0],src:'https://example.org/x.webp'},{...cards[0],other:0},{...cards[0],answer:2},{...cards[0],url:'javascript:alert(1)'}]){
  assert.equal(contentAssignment({kind:'listenPick',grade:2,cards:[bad,cards[1]]}),null);
 }
});
