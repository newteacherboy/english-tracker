import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRichPdf,buildCustomWrittenPdf,encodeJpegPdf} from '../ingilizce/exam-rich-pdf.mjs';
const codes=['ENG.5.1.R1','ENG.5.1.R2','ENG.5.1.R3','ENG.5.1.R4','ENG.5.1.R5'];
const distribution=Object.fromEntries(codes.map(c=>[c,1]));
const bank={term:1,exam:2,scenarios:{5:{1:distribution}},groups:codes.flatMap((code,i)=>['A','B'].map(version=>({id:i+version,grade:5,code,version,level:'Orta',points:20,title:'Fixture title',kind:'read',source:{type:'text',text:'Türkçe ğüşıöç İ'},items:Array.from({length:4},()=>({prompt:'Fixture question',answer:'KEY_SECRET',points:5}))})))};
const selected={grade:5,exam:2,scenario:1,version:'A',level:'Orta',distribution};
function mockCanvas(records){
 return (width,height)=>({width,height,toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q==',getContext:()=>({measureText:s=>({width:s.length*6}),fillText:s=>records.push(s),scale(){},fillRect(){},strokeRect(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){}})});
}
test('PDF builds valid container and separates student/key content before drawing',async()=>{
 const a=[],b=[];
 const x=await buildRichPdf(bank,selected,{},false,{createCanvas:mockCanvas(a)}),y=await buildRichPdf(bank,selected,{},true,{createCanvas:mockCanvas(b)});
 assert.equal(x.type,'application/pdf');const text=await x.text();assert.ok(text.startsWith('%PDF-1.4'));assert.ok(text.includes('/MediaBox [0 0 595.28 841.89]'));assert.ok(text.endsWith('%%EOF\n'));
 assert.equal(y.type,'application/pdf');assert.ok(a.some(x=>x.includes('Türkçe')));assert.ok(!a.some(x=>x.includes('KEY_SECRET')));assert.ok(b.some(x=>x.includes('KEY_SECRET')));assert.ok(!b.some(x=>x.includes('Fixture question')));
});
test('invalid selection and invalid PDF images fail closed',async()=>{await assert.rejects(buildRichPdf(bank,{...selected,grade:8},{},false,{createCanvas:mockCanvas([])}));assert.throws(()=>encodeJpegPdf([{width:10,height:10,bytes:new Uint8Array([0,0])}]));});
test('PDF xref points to the correct object offsets',async()=>{
 const pdf=encodeJpegPdf([{width:10,height:10,bytes:new Uint8Array([255,216,255,217])},{width:10,height:10,bytes:new Uint8Array([255,216,255,217])}]);
 const bytes=new Uint8Array(await pdf.arrayBuffer()),s=new TextDecoder('latin1').decode(bytes);
 const rows=s.slice(s.indexOf('xref\n')).split('\n');for(let i=1;i<9;i++){const at=Number(rows[i+2].slice(0,10));assert.equal(s.slice(at,at+7),i+' 0 obj');}
});

test('A4 PDF has footer brand on each page and no header brand',async()=>{
 const a=[];await buildRichPdf(bank,selected,{},false,{createCanvas:mockCanvas(a),loadImage:async()=>({})});
 assert(a.includes('dijimedu.com - AppStore/Playstore'));assert(!a.some(x=>/DIJIMEDU|DijiMedu/.test(x)));
});
test('Custom written PDF renders rich student sheet and answer key separately',async()=>{
 const studentDraw=[],keyDraw=[];
 const base={grade:'5',exam:'2',scenario:'1',version:'A',purpose:'Yazılı provası',customCounts:false,school:'Atatürk Ortaokulu',author:'Mert Öğretmen',rows:[{code:'ENG.5.1.R1',theme:'School Life',points:50,prompt:'Day | Club\nMonday | Art\nWhere does the club meet?',answer:'SECRET_ANSWER',criteria:'Doğru bilgi;Tam cümle',lines:3},{code:'ENG.5.1.W1',theme:'Classroom Life',points:50,prompt:'Write two rules.',answer:'RULE_SECRET',criteria:'İçerik;Dil bilgisi',lines:7}]};
 const sPdf=await buildCustomWrittenPdf({...base,key:false},{createCanvas:mockCanvas(studentDraw),loadImage:async()=>({})});
 const kPdf=await buildCustomWrittenPdf({...base,key:true},{createCanvas:mockCanvas(keyDraw),loadImage:async()=>({})});
 assert.equal(sPdf.type,'application/pdf');assert.equal(kPdf.type,'application/pdf');
 assert.ok(studentDraw.some(t=>t.includes('Toplam: ___ / 100')));
 assert.ok(studentDraw.some(t=>t.includes('School Life')));
 assert.ok(!studentDraw.some(t=>t.includes('SECRET_ANSWER')));
 assert.ok(keyDraw.some(t=>t.includes('SECRET_ANSWER')));
 assert.ok(keyDraw.some(t=>t.includes('Değerlendirme ölçütü')));
 assert.ok(studentDraw.includes('dijimedu.com - AppStore/Playstore'));
});


test('English and Turkish scoring language stays teacher-only in PDF and Word',async()=>{
 const {buildRichDocx}=await import('../ingilizce/exam-rich-word.mjs');
 for(const lang of ['tr','en']){
  const opts={...selected,keyLanguage:lang},a=[],b=[];
  await buildRichPdf(bank,opts,{},false,{createCanvas:mockCanvas(a)});await buildRichPdf(bank,opts,{},true,{createCanvas:mockCanvas(b)});
  const phrase=lang==='en'?'Full credit':'tam puan';
  assert(b.some(t=>t.includes(phrase)));assert(!a.some(t=>t.includes(phrase)));
  const teacher=await buildRichDocx(bank,opts,{},true).text(),student=await buildRichDocx(bank,opts,{},false).text();
  assert(teacher.includes(phrase));assert(!student.includes(phrase));assert(!student.includes('KEY_SECRET'));
 }
});

