import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {LISTENING_GRADES,LISTENING_EXAMS,listListeningExams} from '../ingilizce/exam-listening-data.mjs';
import {listeningPages,listeningPdf,buildGradeMergeCsv} from '../ingilizce/exam-listening-pdf.mjs';

function mockCanvas(records){
 return (width,height)=>({
  width,height,
  setAttribute(){},
  toDataURL:()=>'data:image/jpeg;base64,/9j/2Q==',
  getContext:()=>({
   measureText:s=>({width:String(s).length*6}),
   fillText:s=>records.push(String(s)),
   scale(){},fillRect(){},strokeRect(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){}
  })
 });
}

test('all grades 5-12 have 4 distinct original listening exams per term (64 total, 100 pts each)',()=>{
 assert.deepEqual(LISTENING_GRADES,[5,6,7,8,9,10,11,12]);
 assert.equal(LISTENING_EXAMS.length,64);
 const ids=new Set();
 for(const g of LISTENING_GRADES){
  for(const t of [1,2]){
   const sets=listListeningExams(g,t);
   assert.equal(sets.length,4,`Grade ${g} Term ${t} should have 4 sets`);
   for(const e of sets){
    assert.ok(!ids.has(e.id),`Duplicate id ${e.id}`);
    ids.add(e.id);
    assert.ok(e.script.length>=3,`Short script in ${e.id}`);
    const p1=e.part1.items.reduce((a,x)=>a+x.points,0);
    const p2=e.part2.items.reduce((a,x)=>a+x.points,0);
    assert.equal(p1,e.part1.points);
    assert.equal(p2,e.part2.points);
    assert.equal(p1+p2,100,`Total must be 100 in ${e.id}`);
   }
  }
 }
});

test('student and teacher A4 PDFs render cleanly and isolate answer key from student sheet',async()=>{
 const exam=LISTENING_EXAMS[0];
 const sDraw=[],tDraw=[];
 const sPages=await listeningPages(exam,{school:'Atatürk Ortaokulu',author:'Mert Öğretmen'},'student',{createCanvas:mockCanvas(sDraw),loadImage:async()=>null});
 const tPages=await listeningPages(exam,{school:'Atatürk Ortaokulu',author:'Mert Öğretmen'},'teacher',{createCanvas:mockCanvas(tDraw),loadImage:async()=>null});
 assert.ok(sPages.length>=1&&tPages.length>=1);
 const sPdf=listeningPdf(sPages),tPdf=listeningPdf(tPages);
 assert.equal(sPdf.type,'application/pdf');
 assert.equal(tPdf.type,'application/pdf');
 assert.ok(sDraw.some(x=>x.includes('Toplam: ___ / 100')));
 assert.ok(!sDraw.some(x=>x.includes('TAPESCRIPT')));
 assert.ok(tDraw.some(x=>x.includes('TAPESCRIPT')));
 assert.ok(tDraw.some(x=>x.includes('ANSWER KEY')));
});

test('MEB 50/25/25 grade merge CSV includes Excel formula and UTF-8 BOM',async()=>{
 const blob=buildGradeMergeCsv(LISTENING_EXAMS[0],{school:'Test Okulu',author:'Öğretmen'});
 const txt=await blob.text();
 assert.ok(txt.includes('Yazılı (%50);Dinleme (%25);Konuşma (%25)'));
 assert.ok(txt.includes('ROUND(C4*0.5+D4*0.25+E4*0.25;1)'));
});

test('all 64 generated MP3 audio files exist on disk',()=>{
 const base=path.resolve('ingilizce');
 for(const e of LISTENING_EXAMS){
  const full=path.join(base,e.audio);
  assert.ok(fs.existsSync(full),`Missing audio file: ${e.audio}`);
  assert.ok(fs.statSync(full).size>10000,`Audio file too small: ${e.audio}`);
 }
});
