const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {jsPDF}=require('../ingilizce/vendor/jspdf-2.5.1.min.js');
const source=fs.readFileSync('ingilizce/teacher-material-identity.js','utf8');
const ctx={window:{},Blob,TextEncoder,Uint8Array,setTimeout};
vm.createContext(ctx);vm.runInContext(source,ctx);
const mod=ctx.window.DMMaterialIdentity;
const factory=()=>{
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 for(const [n,style] of [['Regular','normal'],['Bold','bold']]){
  const file='NotoSans-'+n+'.ttf';doc.addFileToVFS(file,fs.readFileSync(path.join('ingilizce','worksheet-fonts',file)).toString('base64'));doc.addFont(file,'WorksheetNoto',style);
 }
 return doc;
};
const profile={school:'Kabalı Ortaokulu',teacher:'Mert AKKAYAOĞLU',showSchool:true,showTeacher:true};
const settings={date:'28.12.2026',group:'5-A'};
test('all four approved vector certificates make landscape A4 PDFs',async()=>{
 for(const type of ['achievement','participation','progress','vocabulary']){
  const result=mod.certificate(factory,profile,['Deniz Yılmaz'],{...settings,type});
  assert.equal(result.type,'application/pdf');
  const bytes=Buffer.from(await result.arrayBuffer()),pdf=bytes.toString('latin1');
  assert.match(pdf,/^%PDF-/);
  const match=pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);assert(match);
  assert(Math.abs(Number(match[1])-841.89)<.2);assert(Math.abs(Number(match[2])-595.28)<.2);assert(bytes.length>20000);
 }
});
test('custom names, language and metadata have no roster or account dependencies',()=>{
 const d=mod.certificateData(profile,'  Ece Öztürk  ',{...settings,type:'vocabulary',language:'en',school:'Özel okul',teacher:'Yeni Öğretmen',group:'',mono:true});
 assert.equal(d.name,'Ece Öztürk');assert.equal(d.school,'Özel okul');assert.equal(d.teacher,'Yeni Öğretmen');assert.equal(d.group,'');assert.equal(d.en,true);assert.equal(d.mono,true);assert.match(d.message,/vocabulary/);
 assert.match(source,/recipientMode==='manual'\?\[\]:roster/);assert.match(source,/DijiMedu üyeliği gerekmez/);
 assert.throws(()=>mod.certificate(factory,profile,[],settings),/1–100/);
 assert.throws(()=>mod.certificate(factory,profile,Array(101).fill('Ada'),settings),/1–100/);
});
test('multiple pages, ZIP and the existing teacher permission guard remain supported',async()=>{
 const b=mod.certificate(factory,profile,['Ada','Ege','İpek'],{...settings,mono:true});
 const pdf=Buffer.from(await b.arrayBuffer()).toString('latin1');assert.match(pdf,/\/Count 3/);
 const zip=Buffer.from(await (await mod.zipCertificates(factory,profile,['Ada','Ege'],settings,null,()=>true)).arrayBuffer());assert.equal(zip.readUInt32LE(0),0x04034b50);assert(zip.includes(Buffer.from('DijiMedu-001.pdf')));assert(zip.includes(Buffer.from('DijiMedu-002.pdf')));
 await assert.rejects(mod.zipCertificates(factory,profile,['Ada'],settings,null,()=>false),/Oturum değişti/);
 assert.match(source,/await request\('get'\);if\(!valid\(\)\)return/);
});
