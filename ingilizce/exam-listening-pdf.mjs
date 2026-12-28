// A4 PDF, Rich-Styled Word (.docx), MEB rubric, 50/25/25 grade-merge CSV, and all-in-one ZIP packager for Listening Exams.
import {encodeJpegPdf} from './exam-rich-pdf.mjs?v=30';
import {docHeader,studentMetaBar,noticeBox,sectionBanner,cardBox,styledTable,para as wPara,packStyledDocx} from './exam-docx-styled.mjs?v=1';
import {EXAM_FOOTER_TEXT,EXAM_PAPI_DATA,EXAM_PAPI_WIDTH,EXAM_PAPI_HEIGHT} from './exam-rich-brand.mjs?v=24';

const W=595.28,H=841.89,M=37,BOTTOM=H-55,CW=W-2*M;
const INK='#202f38',LINE='#9daeb0',TINT='#eaf4f3',SOFT='#f7fafa',BRAND='#1b6a6c';
const font=(size,bold)=>`${bold?'bold ':''}${size}px Arial, sans-serif`;
const base64Bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const enc=new TextEncoder();

export const LISTENING_RUBRIC=[
 ['Ana fikri ve bağlamı kavrama','Dinleme metninin genel konusunu, konuşmacıların amacını ve bağlamını doğru belirler.',20],
 ['Ayrıntılı bilgi yakalama (Part 1)','Kayıtta geçen anahtar sözcükleri, tarih/saat ve spesifik bilgileri eksiksiz tamamlar.',30],
 ['Doğru / Yanlış ve çıkarım (Part 2)','Metindeki açık ve örtük ifadeleri ayırt ederek doğru yargıya ulaşır.',30],
 ['Doğru işaretleme ve anlaşılır yazım','Boşlukları okunaklı, yazım kurallarına uygun ve anlaşılır biçimde doldurur.',20]
];

function examScope(exam){
 return `2026–2027 · ${exam.term}. Dönem ${exam.examNo}. Dinleme Sınavı · Kitapçık ${exam.variant} · ${exam.theme} — ${exam.title} (${exam.outcome})`;
}

function browserCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
let mascotImg=null;
function loadMascot(){
 if(mascotImg)return Promise.resolve(mascotImg);
 if(typeof Image==='undefined')return Promise.resolve(null);
 return new Promise(resolve=>{
  const img=new Image();
  img.onload=()=>{mascotImg=img;resolve(img);};
  img.onerror=()=>resolve(null);
  img.src=EXAM_PAPI_DATA;
 });
}

export async function listeningPages(exam,identity={},doc='student',{createCanvas=browserCanvas,scale=2.5,loadImage=loadMascot}={}){
 const mascot=await loadImage().catch(()=>null);
 const output=[];
 let canvas,ctx,y,pageNo=0;
 const measure=createCanvas(1,1).getContext('2d');

 function wrap(text,width,size=10.8,bold=false){
  measure.font=font(size,bold);const out=[];
  for(const paragraph of String(text??'').replaceAll('\r','').split('\n')){
   let line='';
   for(const word of paragraph.split(/\s+/).filter(Boolean)){
    if(line&&measure.measureText(line+' '+word).width<=width){line+=' '+word;continue;}
    if(line){out.push(line);line='';}
    if(measure.measureText(word).width<=width){line=word;continue;}
    for(const ch of word){if(line&&measure.measureText(line+ch).width>width){out.push(line);line='';}line+=ch;}
   }
   out.push(line);
  }
  return out.length?out:[''];
 }
 function textLine(t,x,top,size=10.8,bold=false,color=INK){ctx.font=font(size,bold);ctx.fillStyle=color;ctx.textBaseline='top';ctx.fillText(String(t),x,top);}
 function rule(x1,y1,x2,y2,color=LINE){ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
 function rect(x,top,w,h,fill,stroke=LINE){if(fill){ctx.fillStyle=fill;ctx.fillRect(x,top,w,h);}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.strokeRect(x,top,w,h);}}
 function block(h,draw){return {h,draw};}
 function para(text,{size=10.6,bold=false,pad=0,fill=null,gap=5,x=M,width=CW,color=INK}={}){
  const lines=wrap(text,width-pad*2,size,bold),lh=size*1.36,h=lines.length*lh+pad*2+gap;
  if(h>BOTTOM-M-44)return lines.map((line,i)=>block(lh+(i===lines.length-1?gap:0),top=>textLine(line,x+pad,top,size,bold,color)));
  return [block(h,top=>{if(fill)rect(x,top,width,h-gap,fill);lines.forEach((t,i)=>textLine(t,x+pad,top+pad+i*lh,size,bold,color));})];
 }
 function tableRow(values,widths,{header=false,min=22}={}){
  const size=9.6,lh=size*1.32,pad=5;
  const lines=values.map((v,i)=>wrap(v,widths[i]-2*pad,size,header));
  const h=Math.max(min,Math.max(...lines.map(l=>l.length))*lh+2*pad);
  return block(h,top=>{
   let x=M;
   for(let i=0;i<values.length;i++){
    rect(x,top,widths[i],h,header?TINT:null);
    lines[i].forEach((t,j)=>textLine(t,x+pad,top+pad+j*lh,size,header,INK));
    x+=widths[i];
   }
  });
 }

 const docTitles={
  student:'DİNLEME SINAVI',
  key:'DİNLEME SINAVI — CEVAP ANAHTARI',
  transcript:'DİNLEME METNİ (TAPESCRIPT)',
  rubric:'DİNLEME DEĞERLENDİRME ÖLÇEĞİ',
  teacher:'DİNLEME SINAVI — ÖĞRETMEN PAKETİ'
 };
 const docLabel=docTitles[doc]||docTitles.student;

 function finish(){
  if(!canvas)return;
  rule(M,H-44,W-M,H-44);
  const iconH=30,iconW=iconH*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT;
  if(mascot)ctx.drawImage(mascot,M,H-39,iconW,iconH);
  textLine(EXAM_FOOTER_TEXT,M+(mascot?iconW+7:0),H-27,9,false,BRAND);
  textLine(String(pageNo),W-M-14,H-27,8.5,true,BRAND);
  canvas.setAttribute?.('role','img');
  canvas.setAttribute?.('aria-label',`${exam.grade}. sınıf ${doc} sayfa ${pageNo}`);
  output.push(canvas);
  canvas=null;ctx=null;
 }
 function start(first=false){
  finish();pageNo++;
  canvas=createCanvas(Math.round(W*scale),Math.round(H*scale));
  ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/W,canvas.height/H);
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
  y=M;
  if(!first){
   textLine(`${exam.grade}. Sınıf İngilizce · ${exam.term}. Dönem ${exam.examNo}. Dinleme Sınavı (${exam.variant})`,M,y,9,true,BRAND);
   y+=16;rule(M,y,W-M,y,BRAND);y+=10;
  }
 }
 function place(b){if(y+b.h>BOTTOM)start();b.draw(y);y+=b.h;}
 function placeAll(bs){bs.forEach(place);}

 start(true);
 placeAll(para(`${exam.grade}. SINIF İNGİLİZCE DERSİ · ${docLabel}`,{size:14,bold:true,gap:4}));
 placeAll(para(examScope(exam),{size:9.8,gap:6,color:BRAND}));
 placeAll(para(identity.school||'Okul: ...................................................................',{size:10,gap:4}));
 if(identity.author)placeAll(para('Öğretmen: '+identity.author,{size:10,gap:4}));

 if(doc==='student'){
  placeAll(para('Adı Soyadı: ..............................................  Sınıf / Şube: .............  No: .............',{size:10,gap:7}));
  place(block(24,top=>{
   rect(M,top,CW-130,20,SOFT);
   textLine('Ses kaydı iki kez dinletilecektir. Her bölümü dikkatle yanıtlayınız.',M+7,top+5.5,9.3,false,BRAND);
   rect(W-M-122,top,122,20,TINT);
   textLine('Toplam: ___ / 100',W-M-113,top+5,10,true,INK);
  }));
 }else{
  placeAll(para('MEB Uygulamalı Sınavlar Yönergesi: Dinleme sınavı tek ders saatinde toplu uygulanır ve ses kaydı sınıfta 2 kez dinletilir. Dönem notu ağırlığı: Yazılı %50 · Dinleme %25 · Konuşma %25.',{size:9.4,pad:6,fill:TINT,gap:7,color:BRAND}));
 }
 place(block(8,()=>{}));rule(M,y,W-M,y,BRAND);y+=10;

 if(doc==='student'){
  const p1=exam.part1;
  place(block(26,top=>{
   rect(M,top,CW,22,TINT);
   textLine(`PART 1 · ${p1.instruction}`,M+7,top+5.5,10,true,INK);
   textLine(`___ / ${p1.points} pt`,W-M-68,top+5.5,9.8,true,BRAND);
  }));
  place(block(6,()=>{}));
  for(const item of p1.items){
   const lines=wrap(item.prompt,CW-66,10.8,false),lh=15.4,h=Math.max(24,lines.length*lh+10)+(exam.outcome?13:0);
   place(block(h,top=>{
    rect(M,top,CW,h-4,SOFT,'#dbe5e6');
    lines.forEach((ln,j)=>textLine(ln,M+8,top+5+j*lh,10.8,false,INK));
    if(exam.outcome)textLine('Dinleme kazanımı · '+exam.outcome,M+8,top+h-16,8.4,false,BRAND);
    textLine(`(${item.points} pt)`,W-M-46,top+5,9.2,true,BRAND);
   }));
  }
  place(block(14,()=>{}));
  const p2=exam.part2;
  place(block(26,top=>{
   rect(M,top,CW,22,TINT);
   textLine(`PART 2 · ${p2.instruction}`,M+7,top+5.5,10,true,INK);
   textLine(`___ / ${p2.points} pt`,W-M-68,top+5.5,9.8,true,BRAND);
  }));
  place(block(6,()=>{}));
  for(const item of p2.items){
   const lines=wrap(item.prompt,CW-112,10.8,false),lh=15.4,h=Math.max(26,lines.length*lh+10)+(exam.outcome?13:0);
   place(block(h,top=>{
    rect(M,top,CW,h-4,SOFT,'#dbe5e6');
    lines.forEach((ln,j)=>textLine(ln,M+8,top+5+j*lh,10.8,false,INK));
    if(exam.outcome)textLine('Dinleme kazanımı · '+exam.outcome,M+8,top+h-16,8.4,false,BRAND);
    rect(W-M-84,top+4,26,16,'#ffffff',BRAND);textLine('T',W-M-74.5,top+7,9.8,true,BRAND);
    rect(W-M-50,top+4,26,16,'#ffffff',BRAND);textLine('F',W-M-40.5,top+7,9.8,true,BRAND);
   }));
  }
 }

 if(doc==='transcript'||doc==='teacher'){
  place(block(24,top=>{rect(M,top,CW,20,TINT);textLine('TAPESCRIPT (DİNLEME METNİ)',M+7,top+5,10.2,true,BRAND);}));
  place(block(6,()=>{}));
  for(const turn of exam.script){
   placeAll(para(`${turn.speaker}: ${turn.text}`,{size:10.3,pad:6,fill:SOFT,gap:4}));
  }
  place(block(10,()=>{}));
 }

 if(doc==='key'||doc==='teacher'){
  place(block(24,top=>{rect(M,top,CW,20,TINT);textLine(`ANSWER KEY — PART 1 (${exam.part1.points} pt)`,M+7,top+5,10.2,true,BRAND);}));
  place(block(5,()=>{}));
  for(const [i,item] of exam.part1.items.entries()){
   placeAll(para(`${i+1}. ${item.answer}   [${item.points} pt]`,{size:10.5,bold:true,gap:3}));
  }
  place(block(10,()=>{}));
  place(block(24,top=>{rect(M,top,CW,20,TINT);textLine(`ANSWER KEY — PART 2 (${exam.part2.points} pt)`,M+7,top+5,10.2,true,BRAND);}));
  place(block(5,()=>{}));
  for(const [i,item] of exam.part2.items.entries()){
   placeAll(para(`${i+1}. ${item.answer==='T'?'True (T)':'False (F)'}   [${item.points} pt]`,{size:10.5,bold:true,gap:3}));
  }
 }

 if(doc==='rubric'){
  place(block(24,top=>{rect(M,top,CW,20,TINT);textLine('1. ANALİTİK DEĞERLENDİRME ÖLÇÜTLERİ (100 PUAN)',M+7,top+5,10.2,true,BRAND);}));
  place(block(5,()=>{}));
  const w1=[155,CW-215,60];
  place(tableRow(['Ölçüt','Beklenen Performans Göstergesi','Puan'],w1,{header:true}));
  for(const [name,desc,pts] of LISTENING_RUBRIC){
   place(tableRow([name,desc,`${pts} pt`],w1,{min:28}));
  }
  place(tableRow(['TOPLAM','MEB Dinleme Sınavı Toplam Puanı (Dönem Ağırlığı: %25)','100 pt'],w1,{header:true}));
  place(block(14,()=>{}));
  place(block(24,top=>{rect(M,top,CW,20,TINT);textLine('2. SINIF DİNLEME PUAN KAYIT ÇİZELGESİ',M+7,top+5,10.2,true,BRAND);}));
  place(block(5,()=>{}));
  const w2=[34,195,70,70,72,CW-441];
  place(tableRow(['No','Öğrenci Adı Soyadı','Part 1 (50)','Part 2 (50)','Toplam','Notlar'],w2,{header:true}));
  for(let i=1;i<=12;i++){
   place(tableRow([String(i),'','','','',''],w2,{min:20}));
  }
 }

 finish();
 return output;
}

export function listeningPdf(canvases){
 const pages=canvases.map(c=>{
  const url=c.toDataURL('image/jpeg',.92);
  if(!url.startsWith('data:image/jpeg;base64,'))throw Error('PDF sayfası oluşturulamadı.');
  return {bytes:base64Bytes(url.split(',')[1]),width:c.width,height:c.height};
 });
 return encodeJpegPdf(pages);
}

export function buildListeningDocx(exam,identity={},doc='student'){
 const titleMap={
  student:'DİNLEME SINAVI',
  key:'DİNLEME SINAVI — CEVAP ANAHTARI',
  transcript:'DİNLEME METNİ (TAPESCRIPT)',
  rubric:'DİNLEME DEĞERLENDİRME ÖLÇEĞİ'
 };
 let body=docHeader({
  title:`${exam.grade}. SINIF İNGİLİZCE DERSİ · ${titleMap[doc]||titleMap.student}`,
  subtitle:examScope(exam),
  school:identity.school,
  author:identity.author
 });
 if(doc==='student'){
  body+=studentMetaBar('Ses kaydı iki kez dinletilecektir. Her bölümü dikkatle yanıtlayınız.');
  body+=sectionBanner(`PART 1 · ${exam.part1.instruction}`,`___ / ${exam.part1.points} pt`);
  body+=styledTable(
   ['Soru','Puan'],
   exam.part1.items.map(it=>[it.prompt+(exam.outcome?'\nDinleme kazanımı · '+exam.outcome:''),{text:`(${it.points} pt)`,align:'center',bold:true,color:'1B6A6C'}]),
   [8600,1400],
   {headerFill:'EAF4F3',headerColor:'172D46'}
  );
  body+=sectionBanner(`PART 2 · ${exam.part2.instruction}`,`___ / ${exam.part2.points} pt`);
  body+=styledTable(
   ['İfade','T','F'],
   exam.part2.items.map(it=>[it.prompt+(exam.outcome?'\nDinleme kazanımı · '+exam.outcome:''),{text:'[   ]',align:'center',bold:true,color:'1B6A6C'},{text:'[   ]',align:'center',bold:true,color:'1B6A6C'}]),
   [8200,900,900],
   {headerFill:'EAF4F3',headerColor:'172D46'}
  );
 }else if(doc==='key'){
  body+=noticeBox('MEB Uygulamalı Sınavlar Yönergesi: Dinleme sınavı tek ders saatinde toplu uygulanır ve ses kaydı 2 kez dinletilir. Dönem notu: Yazılı %50 · Dinleme %25 · Konuşma %25.');
  body+=sectionBanner(`ANSWER KEY — PART 1 (${exam.part1.points} pt)`);
  body+=styledTable(
   ['Soru','Doğru Cevap','Puan'],
   exam.part1.items.map((it,i)=>[{text:String(i+1),align:'center',bold:true},{text:it.answer,bold:true},{text:`${it.points} pt`,align:'center',color:'1B6A6C'}]),
   [1100,7400,1500]
  );
  body+=sectionBanner(`ANSWER KEY — PART 2 (${exam.part2.points} pt)`);
  body+=styledTable(
   ['Soru','Doğru Cevap','Puan'],
   exam.part2.items.map((it,i)=>[{text:String(i+1),align:'center',bold:true},{text:it.answer==='T'?'True (T)':'False (F)',bold:true},{text:`${it.points} pt`,align:'center',color:'1B6A6C'}]),
   [1100,7400,1500]
  );
 }else if(doc==='transcript'){
  body+=noticeBox('MEB Uygulama Notu: Dinleme metni sınıfta iki kez dinletilir; öğrencilerle sınav öncesinde paylaşılmaz.');
  body+=sectionBanner('TAPESCRIPT (DİNLEME METNİ)');
  body+=exam.script.map(t=>cardBox(wPara(`${t.speaker}: ${t.text}`,{size:20,after:0}))).join('');
 }else if(doc==='rubric'){
  body+=noticeBox('MEB ÖDSGM İngilizce Dinleme Sınavı Analitik Değerlendirme Ölçeği ve Sınıf Puan Kayıt Çizelgesi (100 Puan).');
  body+=sectionBanner('1. ANALİTİK DEĞERLENDİRME ÖLÇÜTLERİ (100 PUAN)');
  body+=styledTable(
   ['Ölçüt','Beklenen Performans Göstergesi','Puan'],
   [...LISTENING_RUBRIC.map(([name,desc,pts])=>[{text:name,bold:true},desc,{text:`${pts} pt`,align:'center',bold:true,color:'1B6A6C'}]),[{text:'TOPLAM',bold:true},{text:'MEB Dinleme Sınavı Toplam Puanı (Dönem Ağırlığı: %25)',bold:true},{text:'100 pt',align:'center',bold:true,color:'1B6A6C'}]],
   [2800,5900,1300]
  );
  body+=sectionBanner('2. SINIF DİNLEME PUAN KAYIT ÇİZELGESİ');
  body+=styledTable(
   ['No','Öğrenci Adı Soyadı','Part 1 (50)','Part 2 (50)','Toplam','Notlar'],
   Array.from({length:15},(_,i)=>[{text:String(i+1),align:'center'},'','','','','']),
   [700,3500,1300,1300,1200,2000]
  );
 }
 return packStyledDocx(body);
}

export function buildGradeMergeCsv(exam,identity={}){
 const header=[
  `DijiMedu ${exam.grade}. Sınıf İngilizce ${exam.term}. Dönem ${exam.examNo}. Sınav MEB Not Birleştirme Çizelgesi`,
  `Okul: ${identity.school||''} ; Öğretmen: ${identity.author||''} ; Ağırlıklar: Yazılı %50 | Dinleme %25 | Konuşma %25`,
  'Sıra;Öğrenci Adı Soyadı;Yazılı (%50);Dinleme (%25);Konuşma (%25);Birleştirilmiş Sınav Puanı'
 ];
 const rows=Array.from({length:35},(_,i)=>{
  const r=i+4;
  return `${i+1};;;;=IF(COUNT(C${r}:E${r})=3;ROUND(C${r}*0.5+D${r}*0.25+E${r}*0.25;1);"")`;
 });
 return new Blob(['\uFEFF'+[...header,...rows].join('\r\n')],{type:'text/csv;charset=utf-8'});
}

// Standard STORE ZIP builder with UTF-8 filename flag (0x0800) and IEEE CRC-32.
export function buildZipArchive(files){
 const chunks=[],dir=[];
 const u16=n=>[n&255,(n>>>8)&255];
 const u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
 let offset=0;
 for(const [name,value] of Object.entries(files)){
  const data=typeof value==='string'?enc.encode(value):value instanceof Uint8Array?value:new Uint8Array(value);
  const path=enc.encode(name);
  let crc=-1;
  for(let i=0;i<data.length;i++){
   crc^=data[i];
   for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  const crcVal=(~crc)>>>0;
  const common=[...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(33),...u32(crcVal),...u32(data.length),...u32(data.length),...u16(path.length),...u16(0)];
  const local=new Uint8Array([...u32(0x04034b50),...common,...path]);
  dir.push(new Uint8Array([...u32(0x02014b50),...u16(20),...common,...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...path]));
  chunks.push(local,data);
  offset+=local.length+data.length;
 }
 const dirSize=dir.reduce((a,b)=>a+b.length,0);
 const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(dir.length),...u16(dir.length),...u32(dirSize),...u32(offset),...u16(0)]);
 return new Blob([...chunks,...dir,end],{type:'application/zip'});
}

export async function buildListeningZipBundle(exam,identity={},{fetchAudio=null,createCanvas=browserCanvas,loadImage=loadMascot,scale=2.2}={}){
 const files={};
 const docs=[
  ['student','01-Ogrenci-Dinleme-Sinavi'],
  ['key','02-Cevap-Anahtari'],
  ['transcript','03-Tapescript-Dinleme-Metni'],
  ['rubric','04-Degerlendirme-Olcegi']
 ];
 for(const [doc,base] of docs){
  const pages=await listeningPages(exam,identity,doc,{createCanvas,loadImage,scale});
  const pdfBlob=listeningPdf(pages);
  files[`${base}.pdf`]=new Uint8Array(await pdfBlob.arrayBuffer());
  const docxBlob=buildListeningDocx(exam,identity,doc);
  files[`${base}.docx`]=new Uint8Array(await docxBlob.arrayBuffer());
 }
 const csvBlob=buildGradeMergeCsv(exam,identity);
 files['05-Not-Birlestirme-Cizelgesi-50-25-25.csv']=new Uint8Array(await csvBlob.arrayBuffer());
 if(fetchAudio){
  const mp3Bytes=await fetchAudio(exam);
  if(mp3Bytes&&mp3Bytes.length)files['06-Dinleme-Ses-Kaydi.mp3']=mp3Bytes;
 }else if(typeof fetch==='function'){
  try{
   const r=await fetch(exam.audio+'?v=1');
   if(r.ok)files['06-Dinleme-Ses-Kaydi.mp3']=new Uint8Array(await r.arrayBuffer());
  }catch{/* Continue with document bundle if offline. */}
 }
 return buildZipArchive(files);
}
