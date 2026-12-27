// A4 PDF renderer and MEB 50/25/25 grade-merge CSV generator for DijiMedu Listening Exams.
import {encodeJpegPdf} from './exam-rich-pdf.mjs?v=25';
import {EXAM_FOOTER_TEXT,EXAM_PAPI_DATA,EXAM_PAPI_WIDTH,EXAM_PAPI_HEIGHT} from './exam-rich-brand.mjs?v=24';

const W=595.28,H=841.89,M=37,BOTTOM=H-55,CW=W-2*M;
const INK='#202f38',LINE='#9daeb0',TINT='#eaf4f3',SOFT='#f7fafa',BRAND='#1b6a6c';
const font=(size,bold)=>`${bold?'bold ':''}${size}px Arial, sans-serif`;
const base64Bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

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
 const key=doc==='teacher';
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

 function finish(){
  if(!canvas)return;
  rule(M,H-44,W-M,H-44);
  const iconH=30,iconW=iconH*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT;
  if(mascot)ctx.drawImage(mascot,M,H-39,iconW,iconH);
  textLine(EXAM_FOOTER_TEXT,M+(mascot?iconW+7:0),H-27,9,false,BRAND);
  textLine(String(pageNo),W-M-14,H-27,8.5,true,BRAND);
  canvas.setAttribute?.('role','img');
  canvas.setAttribute?.('aria-label',`${exam.grade}. sınıf dinleme ${key?'öğretmen':'öğrenci'} sayfa ${pageNo}`);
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
   textLine(`${exam.grade}. Sınıf İngilizce · ${exam.term}. Dönem Dinleme Sınavı (Set ${exam.setNo})${key?' · Öğretmen Paketi':''}`,M,y,9,true,BRAND);
   y+=16;rule(M,y,W-M,y,BRAND);y+=10;
  }
 }
 function place(b){if(y+b.h>BOTTOM)start();b.draw(y);y+=b.h;}
 function placeAll(bs){bs.forEach(place);}

 start(true);
 // Header block
 placeAll(para(`${exam.grade}. SINIF İNGİLİZCE DERSİ · DİNLEME SINAVI${key?' (ÖĞRETMEN PAKETİ)':''}`,{size:14.5,bold:true,gap:4}));
 placeAll(para(`2026–2027 · ${exam.term}. Dönem · Set ${exam.setNo} · ${exam.theme} — ${exam.title} (${exam.outcome})`,{size:10,gap:6,color:BRAND}));
 placeAll(para(identity.school||'Okul: ...................................................................',{size:10,gap:4}));
 if(identity.author)placeAll(para('Öğretmen: '+identity.author,{size:10,gap:4}));
 if(key){
  placeAll(para('MEB Uygulamalı Sınavlar Yönergesi: Dinleme sınavı tek ders saatinde uygulanır ve ses kaydı sınıfta 2 kez dinletilir. Dönem notu ağırlığı: Yazılı %50 · Dinleme %25 · Konuşma %25.',{size:9.5,pad:6,fill:TINT,gap:7,color:BRAND}));
 }else{
  placeAll(para('Adı Soyadı: ..............................................  Sınıf / Şube: .............  No: .............',{size:10,gap:7}));
  place(block(24,top=>{
   rect(M,top,CW-130,20,SOFT);
   textLine('Ses kaydı iki kez dinletilecektir. Her bölümü dikkatle yanıtlayınız.',M+7,top+5.5,9.3,false,BRAND);
   rect(W-M-122,top,122,20,TINT);
   textLine('Toplam: ___ / 100',W-M-113,top+5,10,true,INK);
  }));
 }
 place(block(8,()=>{}));rule(M,y,W-M,y,BRAND);y+=10;

 if(!key){
  // PART 1 (Student)
  const p1=exam.part1;
  place(block(26,top=>{
   rect(M,top,CW,22,TINT);
   textLine(`PART 1 · ${p1.instruction}`,M+7,top+5.5,10,true,INK);
   textLine(`___ / ${p1.points} pt`,W-M-68,top+5.5,9.8,true,BRAND);
  }));
  place(block(6,()=>{}));
  for(const item of p1.items){
   const lines=wrap(item.prompt,CW-66,10.8,false),lh=15.4,h=Math.max(24,lines.length*lh+10);
   place(block(h,top=>{
    rect(M,top,CW,h-4,SOFT,'#dbe5e6');
    lines.forEach((ln,j)=>textLine(ln,M+8,top+5+j*lh,10.8,false,INK));
    textLine(`(${item.points} pt)`,W-M-46,top+5,9.2,true,BRAND);
   }));
  }

  place(block(14,()=>{}));

  // PART 2 (Student — True / False)
  const p2=exam.part2;
  place(block(26,top=>{
   rect(M,top,CW,22,TINT);
   textLine(`PART 2 · ${p2.instruction}`,M+7,top+5.5,10,true,INK);
   textLine(`___ / ${p2.points} pt`,W-M-68,top+5.5,9.8,true,BRAND);
  }));
  place(block(6,()=>{}));
  for(const item of p2.items){
   const lines=wrap(item.prompt,CW-112,10.8,false),lh=15.4,h=Math.max(26,lines.length*lh+10);
   place(block(h,top=>{
    rect(M,top,CW,h-4,SOFT,'#dbe5e6');
    lines.forEach((ln,j)=>textLine(ln,M+8,top+5+j*lh,10.8,false,INK));
    rect(W-M-84,top+4,26,16,'#ffffff',BRAND);textLine('T',W-M-74.5,top+7,9.8,true,BRAND);
    rect(W-M-50,top+4,26,16,'#ffffff',BRAND);textLine('F',W-M-40.5,top+7,9.8,true,BRAND);
   }));
  }
 }else{
  // TEACHER PACKET: TAPESCRIPT + ANSWER KEY
  place(block(24,top=>{rect(M,top,CW,20,TINT);textLine('TAPESCRIPT (DİNLEME METNİ)',M+7,top+5,10.2,true,BRAND);}));
  place(block(6,()=>{}));
  for(const turn of exam.script){
   placeAll(para(`${turn.speaker}: ${turn.text}`,{size:10.3,pad:5,fill:SOFT,gap:4}));
  }
  place(block(12,()=>{}));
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

export function buildGradeMergeCsv(exam,identity={}){
 const header=[
  `DijiMedu ${exam.grade}. Sınıf İngilizce ${exam.term}. Dönem MEB Not Birleştirme Çizelgesi`,
  `Okul: ${identity.school||''} ; Öğretmen: ${identity.author||''} ; Ağırlıklar: Yazılı %50 | Dinleme %25 | Konuşma %25`,
  'Sıra;Öğrenci Adı Soyadı;Yazılı (%50);Dinleme (%25);Konuşma (%25);Birleştirilmiş Sınav Puanı'
 ];
 const rows=Array.from({length:35},(_,i)=>{
  const r=i+4;
  return `${i+1};;;; ;=IF(COUNT(C${r}:E${r})=3;ROUND(C${r}*0.5+D${r}*0.25+E${r}*0.25;1);"")`.replace(' ;',';');
 });
 return new Blob(['\uFEFF'+[...header,...rows].join('\r\n')],{type:'text/csv;charset=utf-8'});
}
