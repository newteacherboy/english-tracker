import test from 'node:test';
import assert from 'node:assert/strict';
import {selectBooklet,studentProjection,readingWritingSheet,writtenVisualSource,writtenResponseMode,writtenAnswerLines,authoringTemplates} from '../ingilizce/exam-rich-core.mjs';
import {renderRichDocument} from '../ingilizce/exam-rich-ui.mjs';
import {buildRichPdf} from '../ingilizce/exam-rich-pdf.mjs';
import {buildRichDocx} from '../ingilizce/exam-rich-word.mjs';
const codes={7:['E7.1.R1','E7.2.R1','E7.3.R1','E7.3.W1','E7.4.R1'],8:['E8.1.R1','E8.2.R1','E8.3.W1','E8.4.R1','E8.4.W1']};
function group(grade,code,version){
 const write=code.includes('.W'),scan=code==='E7.3.R1'||code==='E8.4.R1';
 let source={type:'cards',cards:[['PROFILE','Original fixture A'],['NOTES','Original fixture B']]};
 if(code==='E7.3.W1')source={type:'table',head:['Year','Event'],rows:[['2010','Born'],['2018','Started school'],['2020','Moved'],['2024','Won a prize']]};
 if(code==='E8.3.W1')source={type:'cards',cards:[['INGREDIENTS','Apple and milk'],['STEPS','1. wash the apple','2. cut it','3. mix it','4. serve']]};
 const title=scan?'Complete the message slip.':'Read and write.';
 return {id:code+version,grade,code,version,level:'Orta',points:20,title,kind:write?'write':scan?'scan':'read',source,items:Array.from({length:4},(_,j)=>({prompt:scan?'Field '+j+':':'Prompt '+j,answer:'TEACHER_SECRET_'+j,points:5})),...(write?{model:'MODEL_SECRET'}:{})};
}
function fixture(grade){const distribution=Object.fromEntries(codes[grade].map(c=>[c,1])),bank={term:1,exam:2,scenarios:{[grade]:{1:distribution}},groups:codes[grade].flatMap(c=>['A','B'].map(v=>group(grade,c,v)))};
 return {bank,s:{grade,exam:2,scenario:1,version:'A',level:'Orta',distribution}};}
function canvas(records){return (width,height)=>({width,height,toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q==',getContext:()=>({measureText:t=>({width:t.length*5}),fillText:t=>records.push(t),scale(){},fillRect(){},strokeRect(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){}})});}
for(const grade of [7,8])test('grade '+grade+' reading-writing preview, PDF and Word preserve A/B scores and answers',async()=>{
 const {bank,s}=fixture(grade);
 for(const version of ['A','B']){
  const sel={...s,version},rows=selectBooklet(bank,sel),other=selectBooklet(bank,{...sel,version:version==='A'?'B':'A'});
  assert.equal(rows.reduce((n,g)=>n+g.points,0),100);
  assert.deepEqual(rows.map(g=>[g.code,g.points]),other.map(g=>[g.code,g.points]));
  const h=renderRichDocument(bank,sel),key=renderRichDocument(bank,sel,{},true),draw=[];
  assert(h.includes('READING &amp; WRITING'));assert(h.includes('Name / Surname'));assert(h.includes('4 × 5 = 20 pts'));assert(h.includes('Your answer'));assert(!h.includes('TEACHER_SECRET'));assert(key.includes('TEACHER_SECRET'));assert(!key.includes('READING &amp; WRITING'));
  await buildRichPdf(bank,sel,{},false,{createCanvas:canvas(draw)});
  assert(draw.some(t=>t.includes('READING & WRITING')));assert(draw.includes('Your answer'));assert(!draw.some(t=>t.includes('TEACHER_SECRET')));
  const word=await buildRichDocx(bank,sel).text(),teacher=await buildRichDocx(bank,sel,{},true).text();
  assert(word.includes('READING &amp; WRITING'));assert(word.includes('w:val="dotted"'));assert(word.includes('4 × 5 = 20 pts'));assert(!word.includes('TEACHER_SECRET'));assert(teacher.includes('TEACHER_SECRET'));
 }
});
test('visual timeline and recipe flow only reorganise source facts, no answers',()=>{
 for(const [grade,code] of [[7,'E7.3.W1'],[8,'E8.3.W1']]){
  const g=group(grade,code,'A'),projected=studentProjection(g),visual=writtenVisualSource(projected);
  assert.equal(visual.type,'cards');assert(!JSON.stringify(visual).includes('TEACHER_SECRET'));assert.equal(g.points,20);
  for(const entry of grade===7?g.source.rows.flat():g.source.cards[1].slice(1).map(t=>t.replace(/^\d+\. /,'')))assert(visual.cards.flat().includes(entry));
  assert(authoringTemplates(g).length>5);
 }
 assert.equal(writtenAnswerLines(group(8,'E8.4.W1','A')),7);
 assert.equal(writtenResponseMode(group(7,'E7.3.R1','A')),'form');
 assert.equal(readingWritingSheet({program:'cyd'},{grade:7}),false);
 assert.equal(readingWritingSheet({},{grade:5}),false);
 assert.equal(readingWritingSheet({},{grade:8},true),false);
});
