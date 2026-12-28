const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const annual=read('ingilizce/teacher-annual-plans.js'),window={};
vm.runInNewContext(annual,{window});
const fmt=window.DMAnnualNotebookText;
test('Maarif notebook uses only selected outcome codes',()=>{
 const plan={type:'maarif'},week={outcomes:['ENG.5.3.W2. Students can analyse text.','ENG.5.3.W3. Students can write.']};
 assert.equal(fmt(plan,week),'Learning outcome numbers "ENG.5.3.W2, ENG.5.3.W3" have been covered.');
 assert.equal(fmt(plan,week,[week.outcomes[1]]),'Learning outcome numbers "ENG.5.3.W3" have been covered.');
 assert.equal(fmt(plan,week,[]),'');
});
test('normal plan uses ordered weekly language functions, not general outcomes',()=>{
 const plan={type:'normal'};
 const week={subThemes:'Asking for clarification',outcomes:['E8.5.SI1. Students will be able to talk about their Internet habits.']};
 assert.equal(fmt(plan,week),'Students will be able to "Asking for clarification".');
 assert.equal(fmt(plan,{subThemes:'Accepting and refusing / Making excuses · Asking for clarification'}),'Students will be able to "Accepting and refusing / Making excuses · Asking for clarification".');
 assert.equal(fmt(plan,week,[]),'');
 assert.equal(fmt({type:'bep'},week),'Students will be able to "Asking for clarification".');
 assert.equal(fmt(plan,{...week,isHoliday:true}),'');
});
test('teacher classroom card is hidden only on teacher free category',()=>{
 const css=read('ingilizce/activity-ui.css');
 assert.match(css,/html\.dm-teacher-portal[^\n]+\[data-gg-party="free"\][^\n]+\[data-gg-source="kelimeGoluDuo"\]/);
 assert(!css.includes('[data-gg-source="kelimeGoluSolo"]'));
});