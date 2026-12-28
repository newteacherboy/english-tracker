import test from 'node:test';
import assert from 'node:assert/strict';
import {validateGroup,selectBooklet,studentProjection,bookletMixCapacity,nextBookletMix} from '../ingilizce/exam-rich-core.mjs';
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
test('all four to eight group schedules distribute exactly 100 points',()=>{
 for(const count of [4,5,6,7,8]){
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

test('repeated official outcome selects two distinct groups and rejects missing second group',()=>{
 const distribution={'E8.3.R2':2,'E8.4.R1':2,'E8.3.W1':1};
 const codes=['E8.3.R2','E8.3.R2','E8.4.R1','E8.4.R1','E8.3.W1'];
 const groups=codes.map((code,i)=>({...sample,id:'fixture-repeated-'+i,grade:8,code,points:20,kind:i===4?'write':'read',model:i===4?'Synthetic model':null,
   items:Array.from({length:4},()=>({prompt:'Fixture',answer:i===4?'5: full; 3: partial; 0: none':'solution',points:5}))}));
 const bank={term:1,exam:2,scenarios:{8:{5:distribution}},groups};
 const opts={grade:8,exam:2,scenario:5,version:'A',level:'Orta',distribution};
 const rows=selectBooklet(bank,opts);
 assert.deepEqual(rows.map(x=>x.id),groups.map(x=>x.id));
 assert.equal(rows.reduce((n,g)=>n+g.points,0),100);
 assert.throws(()=>selectBooklet({...bank,groups:groups.slice(1)},opts));
 assert.throws(()=>selectBooklet({...bank,groups:[...groups,{...groups[0]}]},opts));
});

test('lise four-group booklet scores exactly 100 and long writing lines stay student-visible',()=>{
 const distribution={'E11.1.R1':1,'E11.2.R1':1,'E11.3.R1':1,'E11.4.W1':1};
 const groups=Object.keys(distribution).map((code,i)=>({...sample,grade:11,code,id:'fixture-lise-'+i,points:20,kind:i===3?'write':'read',model:i===3?'Synthetic':null,...(i===3?{responseLines:10}:{}),items:Array.from({length:4},()=>({prompt:'Fixture',answer:i===3?'5: full; 3: partial; 0: none':'solution',points:5}))}));
 const opts={grade:11,exam:2,scenario:1,version:'A',level:'Orta',distribution};
 const bank={term:1,exam:2,scenarios:{11:{1:distribution}},groups};
 const rows=selectBooklet(bank,opts);
 assert.deepEqual(rows.map(g=>g.points),[24,24,24,28]);
 assert.equal(studentProjection(rows[3]).responseLines,10);
 assert.equal(studentProjection(rows[3]).model,undefined);
 assert.throws(()=>validateGroup({...groups[3],responseLines:50}));
});
test('ÇYD is isolated by program and exact provincial profile',()=>{
 const distribution={'ENG.5.3.R3':4};
 const groups=Array.from({length:4},(_,i)=>({...sample,id:'cyd-fixture-'+i,program:'cyd',code:'ENG.5.3.R3',points:20,items:Array.from({length:4},()=>({prompt:'Fixture',answer:'Fixture solution',points:5}))}));
 const cyd={program:'cyd',province:'Fixture',profileId:'fixture-profile',term:1,exam:2,scenarios:{5:{1:distribution}},groups};
 const opts={...selection,program:'cyd',profileId:'fixture-profile',distribution};
 assert.equal(selectBooklet(cyd,opts).reduce((n,g)=>n+g.points,0),100);
 assert.throws(()=>selectBooklet(cyd,{...opts,program:'standard'}),/Program mismatch/);
 assert.throws(()=>selectBooklet(cyd,{...opts,profileId:'other'}),/profile mismatch/);
 assert.throws(()=>selectBooklet({...cyd,groups:[...groups,sample]},opts),/Mixed program/);
});
test('ÇYD supports twelve question groups while standard retains eight-group cap',()=>{
 const distribution={'ENG.6.1.V1':12};
 const groups=Array.from({length:12},(_,i)=>({...sample,id:'cyd12-'+i,program:'cyd',grade:6,code:'ENG.6.1.V1',points:20,items:Array.from({length:4},()=>({prompt:'Fixture',answer:'Fixture solution',points:5}))}));
 const cyd={program:'cyd',province:'Fixture',profileId:'fixture',profileType:'official',term:1,exam:2,scenarios:{6:{1:distribution}},groups};
 const opts={...selection,grade:6,program:'cyd',profileId:'fixture',distribution};
 assert.equal(selectBooklet(cyd,opts).length,12);
 assert.equal(selectBooklet(cyd,opts).reduce((n,g)=>n+g.points,0),100);
 assert.throws(()=>selectBooklet({...cyd,program:'standard',groups:groups.map(x=>({...x,program:'standard'}))},{...opts,program:'standard'}),/Incomplete/);
});
test('listening script is mandatory and does not leak into student projection',()=>{
 const g={...sample,kind:'listen',teacherScript:'SECRET_FIXTURE_SCRIPT'};
 assert.equal(validateGroup(g).teacherScript,'SECRET_FIXTURE_SCRIPT');
 assert.ok(!JSON.stringify(studentProjection(g)).includes('SECRET_FIXTURE_SCRIPT'));
 assert.throws(()=>validateGroup({...g,teacherScript:undefined}));
});
test('national bank works without province; custom capacity is symmetric; official profile is exact',()=>{
 const codes=['ENG.5.1.R3','ENG.5.1.G1','ENG.5.2.V1','ENG.5.2.W4','ENG.5.3.R3'];
 const groups=codes.flatMap((code,i)=>['A','B'].map(version=>({...sample,id:'national-'+i+version,program:'cyd',code,version,points:20,items:Array.from({length:4},()=>({prompt:'Fixture',answer:'Fixture solution',points:5}))})));
 const distribution=Object.fromEntries(codes.slice(0,4).map(c=>[c,1]));
 const official=Object.fromEntries(codes.slice(1).map(c=>[c,1]));
 const bank={program:'cyd',profileType:'national',profileId:'national-fixture',term:1,exam:2,scenarios:{5:{1:distribution}},provincialProfiles:{p:{province:'Fixture',sourceUrl:'https://example.test/table.pdf',scenarios:{5:{2:official}}}},groups};
 const opts={grade:5,exam:2,scenario:1,version:'A',level:'Orta',program:'cyd',profileId:'national-fixture',distribution};
 assert.equal(selectBooklet(bank,opts).reduce((n,g)=>n+g.points,0),100);
 assert.equal(selectBooklet(bank,{...opts,mode:'custom',scenario:'custom',distribution:official}).length,4);
 assert.throws(()=>selectBooklet(bank,{...opts,mode:'custom',scenario:'custom',distribution:{...distribution,[codes[0]]:2}}),/Insufficient/);
 assert.throws(()=>selectBooklet({...bank,groups:groups.filter(g=>!(g.version==='B'&&g.code===codes[0]))},opts),/Insufficient/);
 assert.equal(selectBooklet(bank,{...opts,mode:'official',provinceProfileId:'p',scenario:2,distribution:official}).length,4);
 assert.throws(()=>selectBooklet(bank,{...opts,mode:'official',provinceProfileId:'unknown'}),/Unknown official/);
 assert.throws(()=>selectBooklet(bank,{...opts,mode:'official',provinceProfileId:'p',scenario:2}),/No matching/);
 assert.throws(()=>selectBooklet(bank,{...opts,mode:'other'}),/Invalid ÇYD/);
 assert.throws(()=>selectBooklet(bank,{...opts,mode:'custom',scenario:1}),/Invalid scenario|Invalid custom/);
});
test('custom one-point writing criteria never give full credit for partial answers',()=>{
 const code='ENG.5.2.W4', distribution={[code]:20};
 const groups=['A','B'].flatMap(version=>Array.from({length:20},(_,i)=>({...sample,id:'many-'+version+i,program:'cyd',code,version,kind:'write',model:'Fixture',points:20,items:Array.from({length:4},()=>({prompt:'Fixture',answer:'5: full; 3: partial; 0: none',points:5}))})));
 const bank={program:'cyd',profileType:'national',profileId:'fixture',term:1,exam:2,scenarios:{5:{1:distribution}},groups};
 const rows=selectBooklet(bank,{...selection,program:'cyd',profileId:'fixture',mode:'custom',scenario:'custom',distribution});
 assert.equal(rows.reduce((n,g)=>n+g.points,0),100);
 const item=rows.find(g=>g.points===4).items[0];assert.equal(item.answer,'1: full; 0: partial; 0: none');
});

test('explicit scenario packages preserve variable item weights and fail closed on mismatches',()=>{
 const codes=['ENG.5.1.R2','ENG.5.1.G1','ENG.5.2.R3','ENG.5.3.W3'];
 const distribution=Object.fromEntries(codes.map(c=>[c,1]));
 const weights=[[10],[5,5,5],[5,5,5,5,5],[10,10,10,10,10]];
 const groups=[1,2].flatMap(s=>['A','B'].flatMap(v=>codes.map((code,i)=>({...sample,
   id:'synthetic-'+s+'-'+v+'-'+i,code,scenario:s,version:v,points:weights[i].reduce((a,b)=>a+b,0),
   items:weights[i].map(points=>({prompt:'synthetic prompt',answer:'synthetic answer',points}))
 }))));
 const bank={term:1,exam:2,scenarioSpecificGrades:[5],scenarios:{5:{1:distribution,2:distribution}},groups};
 const opts={...selection,scenario:2,distribution};
 assert.deepEqual(selectBooklet(bank,opts).map(g=>g.items.length),[1,3,5,5]);
 assert.deepEqual(selectBooklet(bank,opts).map(g=>g.points),[10,15,25,50]);
 assert(selectBooklet(bank,opts).every(g=>g.scenario===2));
 assert.throws(()=>selectBooklet({...bank,groups:groups.filter(g=>g.id!=='synthetic-2-B-0')},opts));
 const altered=structuredClone(bank);const bad=altered.groups.find(g=>g.id==='synthetic-2-B-1');bad.items[0].points=4;bad.items[1].points=6;
 assert.throws(()=>selectBooklet(altered,opts));
 assert.throws(()=>selectBooklet(bank,{...opts,level:'Zor'}));
});

test('mixed sets rotate real source groups, keep A/B complementary, preserve all weights and stable projection',()=>{
 const codes=Array.from({length:5},(_,i)=>'ENG.5.1.R'+(i+1)),distribution=Object.fromEntries(codes.map(c=>[c,1]));
 const groups=['A','B'].flatMap(version=>codes.map((code,i)=>({...sample,id:version+i,code,scenario:1,version,points:20,source:{type:'text',text:'Distinct stimulus '+version+i},items:[{prompt:'Q '+version+i,answer:'Key '+version+i,points:20}]})));
 const bank={term:1,exam:2,scenarios:{5:{1:distribution}},scenarioSpecificGrades:[5],groups},base={...selection,distribution};
 const capacity=bookletMixCapacity(bank,base);assert.equal(capacity,32);
 let state,seen=new Set();
 for(let i=0;i<capacity;i++){
  state=nextBookletMix(capacity,state,()=>.31);
  const sel={...base,mix:state.cursor},a=selectBooklet(bank,sel),b=selectBooklet(bank,{...sel,version:'B'});
  assert.equal(a.reduce((n,g)=>n+g.points,0),100);assert.deepEqual(a.map(g=>g.code),b.map(g=>g.code));
  assert(a.every(g=>g.version==='A'));assert(b.every(g=>g.version==='B'));assert(!a.some(g=>b.some(x=>x.id===g.id)));
  assert.deepEqual(selectBooklet(bank,sel),a);seen.add(a.map(g=>g.source.text).join('|'));
 }
 assert.equal(seen.size,capacity);assert.throws(()=>selectBooklet(bank,{...base,mix:capacity}));
});


test('slot selection supports independent difficulty, complementary replacement, edits and scoring language',async()=>{
 const {slotOptions,scoringLines}=await import('../ingilizce/exam-rich-core.mjs');
 const codes=['ENG.5.1.R1','ENG.5.1.R2','ENG.5.1.R3','ENG.5.1.R4','ENG.5.1.R5'],distribution=Object.fromEntries(codes.map(c=>[c,1]));
 const groups=codes.flatMap((code,i)=>['Kolay','Orta','Zor'].flatMap(level=>['A','B'].map(version=>({...sample,code,id:i+'-'+level+'-'+version,version,level,points:20,source:{type:'text',text:level+' '+version},items:Array.from({length:4},(_,j)=>({prompt:'Question '+j,answer:'Answer '+j,points:5}))}))));
 const bank={term:1,exam:2,scenarios:{5:{1:distribution}},groups};
 const base={...selection,distribution,mix:0};
 const original=selectBooklet(bank,base),opts=slotOptions(bank,base,1),hard=opts.find(o=>o.level==='Zor');
 assert(hard);const chosen={...base,slotChoices:{1:hard.id}};
 const a=selectBooklet(bank,chosen),b=selectBooklet(bank,{...chosen,version:'B'});
 assert.equal(a[1].level,'Zor');assert.equal(b[1].level,'Zor');assert.deepEqual(a.filter((_,i)=>i!==1),original.filter((_,i)=>i!==1));assert.equal(a.reduce((n,g)=>n+g.points,0),100);assert.equal(new Set([...a,...b].map(g=>g.id)).size,10);
 const g=a[1],edit={id:g.id,title:'Teacher wording',text:g.source.text,items:g.items.map((x,i)=>({prompt:'New '+i,answer:'Teacher answer '+i}))};
 const edited={...chosen,slotEdits:{'A:1':edit}};
 assert.equal(selectBooklet(bank,edited)[1].items[0].answer,'Teacher answer 0');assert.equal(selectBooklet(bank,{...edited,version:'B'})[1].id,b[1].id);
 assert(!JSON.stringify(studentProjection(selectBooklet(bank,edited)[1])).includes('Teacher answer'));
 assert(scoringLines(g,'en')[0].includes('Full credit'));assert(scoringLines(g,'tr')[0].includes('tam puan'));assert.throws(()=>selectBooklet(bank,{...chosen,slotChoices:{1:'invalid'}}));
 assert.throws(()=>selectBooklet(bank,{...edited,slotEdits:{'A:1':{...edit,id:'wrong'}}}));
});

test('original authoring scaffolds are distinct and explicitly require teacher input',async()=>{
 const {authoringTemplates}=await import('../ingilizce/exam-rich-core.mjs');
 const stems=authoringTemplates(sample);
 assert.equal(stems.length,5);assert.equal(new Set(stems.map(t=>t.stem)).size,5);
 assert(stems.every(t=>t.stem.includes('[')));
});



test('school rules table preserves prompts and points and never includes answers',async()=>{
 const {writtenRuleRows}=await import('../ingilizce/exam-rich-core.mjs');
 const group={kind:'grammar',title:'Write complete school rules with "must" or "must not".',
  source:{type:'table',head:['Class rules','Status'],rows:[['listen','Required'],['run','Not allowed']]},
  items:[{prompt:'listen',points:5,answer:'You must listen.'},{prompt:'run',points:5,answer:'You must not run.'}]};
 const form=writtenRuleRows(group);
 assert.deepEqual(form.head,['Class rules',"Do / Don't",'Write a sentence']);
 assert.deepEqual(writtenRuleRows({...group,source:{type:'table',head:['Class rules',"Do / Don't"],rows:[['listen','Do'],['run',"Don't"]]}}),form);
 assert.deepEqual(form.rows,[['a) listen [5 pt]','Do',''],['b) run [5 pt]',"Don't",'']]);
 assert.equal(writtenRuleRows({...group,items:[{...group.items[0],prompt:'read'},group.items[1]]}),null);
 assert.equal(writtenRuleRows({...group,kind:'read'}),null);
});
