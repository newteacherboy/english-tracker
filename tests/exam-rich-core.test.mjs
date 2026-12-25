import test from 'node:test';
import assert from 'node:assert/strict';
import {validateGroup,selectBooklet,studentProjection} from '../ingilizce/exam-rich-core.mjs';
const sample={id:'synthetic-1',grade:5,code:'ENG.5.1.R2',version:'A',level:'Orta',points:100,title:'Synthetic test',kind:'read',source:{type:'text',text:'Fixture only'},items:[{prompt:'fixture prompt',answer:'fixture solution',points:100}]};
const bank={term:1,exam:2,scenario:1,groups:[sample]};
const selection={grade:5,exam:2,scenario:1,version:'A',level:'Orta',distribution:{'ENG.5.1.R2':1}};
test('booklet follows selected blueprint and student projection removes answers',()=>{
 assert.equal(selectBooklet(bank,selection).length,1);
 const student=studentProjection(sample);assert.equal(student.items[0].points,100);assert.ok(!('answer' in student.items[0]));assert.ok(!('model' in student));
});
test('scope, distribution, total and source validation fail closed',()=>{
 assert.throws(()=>selectBooklet(bank,{...selection,scenario:2}));
 assert.throws(()=>selectBooklet(bank,{...selection,distribution:{'ENG.5.1.R2':2}}));
 assert.throws(()=>validateGroup({...sample,points:99}));
 assert.throws(()=>validateGroup({...sample,source:{type:'html',text:'not supported'}}));
});

test('multi-scenario booklet uses verified distribution and opaque image IDs',()=>{
 const distribution=Object.fromEntries(Array.from({length:6},(_,i)=>['ENG.5.1.R'+(i+1),1]));
 const groups=Object.keys(distribution).map((code,i)=>({...sample,id:'fixture-'+i,code,points:20,
   kind:i===0?'write':'read',model:i===0?'Fixture model':null,
   source:i===1?{type:'images',ids:['img-001'],context:'Fixture picture',answer:'hidden'}:{type:'text',text:'Fixture'},
   items:Array.from({length:4},()=>({prompt:'Fixture prompt',answer:'Fixture solution',points:5}))}));
 const multi={term:1,exam:2,scenarios:{5:{2:distribution}},groups,imageSheet:{assets:{'img-001':{}}}};
 const opts={...selection,scenario:2,distribution};
 const rows=selectBooklet(multi,opts);
 assert.deepEqual(rows.map(g=>g.points),[20,16,16,16,16,16]);
 assert.equal(rows.reduce((n,g)=>n+g.points,0),100);
 assert.equal(studentProjection(rows[1]).source.answer,undefined);
 assert.throws(()=>selectBooklet({...multi,imageSheet:{assets:{}}},opts));
 assert.throws(()=>validateGroup({...groups[1],source:{type:'images',ids:['answer-name'],context:'Fixture'}}));
});
test('all five to eight group schedules distribute exactly 100 points',()=>{
 for(const count of [5,6,7,8]){
  const distribution=Object.fromEntries(Array.from({length:count},(_,i)=>['ENG.5.1.R'+(i+1),1]));
  const groups=Object.keys(distribution).map((code,i)=>({...sample,id:'fixture-'+i,code,points:20,kind:i===count-1?'write':'read',model:i===count-1?'model':null,
    items:Array.from({length:4},()=>({prompt:'Fixture',answer:i===count-1?'5: full; 3: partial; 0: none':'solution',points:5}))}));
  const multi={term:1,exam:2,scenarios:{5:{5:distribution}},groups};
  const rows=selectBooklet(multi,{...selection,scenario:5,distribution});
  assert.equal(rows.reduce((n,g)=>n+g.points,0),100);
  assert.ok(rows.every(g=>g.items.reduce((n,i)=>n+i.points,0)===g.points));
  assert.ok(rows.at(-1).items[0].answer.startsWith(rows.at(-1).items[0].points+':'));
 }
});