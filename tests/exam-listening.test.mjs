import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {LISTENING_GRADES,LISTENING_EXAMS,listListeningThemes,listListeningExams,buildListeningBooklet} from '../ingilizce/exam-listening-data.mjs';
import {listeningPages,listeningPdf,buildListeningDocx,buildGradeMergeCsv,buildListeningZipBundle} from '../ingilizce/exam-listening-pdf.mjs';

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

test('all grades 5-12 have 1st and 2nd listening exams with A/B sets per term (64 total, 100 pts each)',()=>{
 assert.deepEqual(LISTENING_GRADES,[5,6,7,8,9,10,11,12]);
 assert.equal(LISTENING_EXAMS.length,64);
 const ids=new Set();
 for(const g of LISTENING_GRADES){
  for(const t of [1,2]){
   assert.equal(listListeningExams(g,t).length,4);
   for(const ex of [1,2]){
    const sets=listListeningExams(g,t,ex);
    assert.equal(sets.length,2,`Grade ${g} Term ${t} Exam ${ex} should have A/B sets`);
    assert.deepEqual(sets.map(s=>s.variant),['A','B']);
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
 }
});

test('all four PDF and Word (.docx) documents render cleanly and isolate student sheet from answers',async()=>{
 const exam=LISTENING_EXAMS[0];
 const identity={school:'Atatürk Ortaokulu',author:'Mert Öğretmen'};
 const sDraw=[],kDraw=[],tDraw=[],rDraw=[];
 for(const [doc,rec] of [['student',sDraw],['key',kDraw],['transcript',tDraw],['rubric',rDraw]]){
  const pages=await listeningPages(exam,identity,doc,{createCanvas:mockCanvas(rec),loadImage:async()=>null});
  assert.ok(pages.length>=1);
  assert.equal(listeningPdf(pages).type,'application/pdf');
  const docx=buildListeningDocx(exam,identity,doc);
  assert.equal(docx.type,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  const bytes=new Uint8Array(await docx.arrayBuffer());
  assert.equal(bytes[0],0x50);assert.equal(bytes[1],0x4b);
 }
 assert.ok(sDraw.some(x=>x.includes('Toplam: ___ / 100')));
 assert.ok(!sDraw.some(x=>x.includes('TAPESCRIPT')));
 assert.ok(kDraw.some(x=>x.includes('ANSWER KEY')));
 assert.ok(tDraw.some(x=>x.includes('TAPESCRIPT')));
 assert.ok(rDraw.some(x=>x.includes('ANALİTİK DEĞERLENDİRME ÖLÇÜTLERİ')));
});

test('all-in-one ZIP bundle includes PDFs, Word docs, rubric, CSV, and MP3',async()=>{
 const exam=LISTENING_EXAMS[0];
 const mp3=new Uint8Array(fs.readFileSync(path.resolve('ingilizce',exam.audio)));
 const zipBlob=await buildListeningZipBundle(exam,{school:'Test Okulu',author:'Öğretmen'},{
  fetchAudio:async()=>mp3,
  createCanvas:mockCanvas([]),
  loadImage:async()=>null,
  scale:1
 });
 assert.equal(zipBlob.type,'application/zip');
 const bytes=new Uint8Array(await zipBlob.arrayBuffer());
 assert.equal(bytes[0],0x50);assert.equal(bytes[1],0x4b);
 const latin=new TextDecoder('latin1').decode(bytes);
 for(const name of [
  '01-Ogrenci-Dinleme-Sinavi.pdf','01-Ogrenci-Dinleme-Sinavi.docx',
  '02-Cevap-Anahtari.pdf','02-Cevap-Anahtari.docx',
  '03-Tapescript-Dinleme-Metni.pdf','03-Tapescript-Dinleme-Metni.docx',
  '04-Degerlendirme-Olcegi.pdf','04-Degerlendirme-Olcegi.docx',
  '05-Not-Birlestirme-Cizelgesi-50-25-25.csv','06-Dinleme-Ses-Kaydi.mp3'
 ]){
  assert.ok(latin.includes(name),`ZIP missing ${name}`);
 }
});

test('MEB 50/25/25 grade merge CSV includes Excel formula and UTF-8 BOM',async()=>{
 const blob=buildGradeMergeCsv(LISTENING_EXAMS[0],{school:'Test Okulu',author:'Öğretmen'});
 const txt=await blob.text();
 assert.ok(txt.includes('Yazılı (%50);Dinleme (%25);Konuşma (%25)'));
 assert.ok(txt.includes('ROUND(C4*0.5+D4*0.25+E4*0.25;1)'));
});

test('teachers can pick any of the 8 grade themes and generate real shuffled A/B booklets with styled Word XML',async()=>{
 for(const g of LISTENING_GRADES)assert.equal(listListeningThemes(g).length,8,`Grade ${g} should have 8 themes`);
 const base=listListeningThemes(5)[1]; // circle options exam
 const a=buildListeningBooklet(base,{term:1,examNo:2,variant:'A'});
 const b=buildListeningBooklet(base,{term:1,examNo:2,variant:'B'});
 assert.equal(a.term,1);assert.equal(a.examNo,2);assert.equal(a.variant,'A');assert.equal(b.variant,'B');
 assert.notEqual(a.part1.items[0].answer,b.part1.items[0].answer);
 assert.notEqual(a.part2.items[0].prompt,b.part2.items[0].prompt);
 const docx=buildListeningDocx(b,{school:'Test Okulu',author:'Öğretmen'},'student');
 const txt=new TextDecoder('latin1').decode(new Uint8Array(await docx.arrayBuffer()));
 assert.ok(txt.includes('<w:tblBorders>')&&txt.includes('EAF4F3'),'Styled Word DOCX should include bordered shaded tables');
});

test('all 64 generated MP3 audio files exist on disk',()=>{
 const base=path.resolve('ingilizce');
 for(const e of LISTENING_EXAMS){
  const full=path.join(base,e.audio);
  assert.ok(fs.existsSync(full),`Missing audio file: ${e.audio}`);
  assert.ok(fs.statSync(full).size>10000,`Audio file too small: ${e.audio}`);
 }
});
