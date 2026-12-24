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
