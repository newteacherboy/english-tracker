import {writtenTag,customTag} from './exam-outcomes.mjs';
// A4 PDF generation entirely in the authorized browser. No CDN, uploads or print dialog.
// Canvas text keeps Turkish glyphs and atlas artwork intact; PDF contains only rendered pages.
import {selectBooklet,studentProjection,bookletScopeLabel,bookletSetLabel,scoringLines,scoringIntro,readingWritingSheet,writtenScoreLabel,writtenResponseMode,writtenAnswerLines,writtenFormRows,writtenVisualSource,writtenRuleRows} from './exam-rich-core.mjs?v=31';
import {validateAtlas} from './exam-rich-ui.mjs?v=32';
import {EXAM_FOOTER_TEXT,EXAM_PAPI_DATA,EXAM_PAPI_WIDTH,EXAM_PAPI_HEIGHT} from './exam-rich-brand.mjs?v=24';
const W=595.28,H=841.89,M=37,BOTTOM=H-55,CW=W-2*M, SCALE=3;
const INK='#202f38',LINE='#9daeb0',TINT='#eef3f3',BRAND='#37555c';
const enc=new TextEncoder(),ascii=s=>enc.encode(s);
const font=(size,bold)=>`${bold?'bold ':''}${size}px Arial, sans-serif`;
const base64Bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

export function encodeJpegPdf(pages){
 if(!pages.length||pages.length>100)throw Error('PDF sayfa sayısı geçersiz.');
 const chunks=[ascii('%PDF-1.4\n%'),Uint8Array.from([0xe2,0xe3,0xcf,0xd3,10])],offsets=[0];
 let pos=chunks.reduce((n,s)=>n+s.length,0);
 const add=x=>{const b=typeof x==='string'?ascii(x):x;chunks.push(b);pos+=b.length;};
 function object(id,parts){offsets[id]=pos;add(id+' 0 obj\n');for(const p of parts)add(p);add('\nendobj\n');}
 object(1,['<< /Type /Catalog /Pages 2 0 R >>']);
 object(2,[`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')}] >>`]);
 pages.forEach(({bytes,width,height},i)=>{
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||bytes[0]!==255||bytes[1]!==216)throw Error('PDF sayfa görüntüsü geçersiz.');
  const p=3+3*i,img=p+1,content=p+2, stream=ascii(`q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q\n`);
  object(p,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>`]);
  object(img,[`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`,bytes,'\nendstream']);
  object(content,[`<< /Length ${stream.length} >>\nstream\n`,stream,'endstream']);
 });
 const xref=pos;
 add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
 for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
 return new Blob(chunks,{type:'application/pdf'});
}
function browserCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
async function browserImage(url){const image=new Image();image.src=url;await image.decode();return image;}
export async function buildRichPdf(bank,selection,identity={},key=false,{createCanvas=browserCanvas,loadImage=browserImage,scale=SCALE}={}){
 const selected=selectBooklet(bank,selection),rows=key?selected:selected.map(studentProjection);
 const compact=bank.scenarioSpecificGrades?.includes(selection.grade), reading=readingWritingSheet(bank,selection,key);
 let atlas=null,mascot=null;
 try{mascot=await loadImage(EXAM_PAPI_DATA);}catch{/* Text footer still remains if image decoding is unavailable. */}
 if(!key&&rows.some(r=>r.source.type==='images')){validateAtlas(bank);atlas=await loadImage(bank.imageData);}
 let canvas,ctx,y,number=0,pages=[];
 const measure=createCanvas(1,1).getContext('2d');
 function wrap(text,width,size=11,bold=false){
  measure.font=font(size,bold);const out=[];
  for(const paragraph of String(text??'').replaceAll('\r','').split('\n')){
   let line='';
   for(const word of paragraph.split(/\s+/).filter(Boolean)){
    if(line&&measure.measureText(line+' '+word).width<=width){line+=' '+word;continue;}
    if(line){out.push(line);line='';}
    if(measure.measureText(word).width<=width){line=word;continue;}
    for(const char of word){if(line&&measure.measureText(line+char).width>width){out.push(line);line='';}line+=char;}
   }
   out.push(line);
  }
  return out.length?out:[''];
 }
 function textLine(t,x,top,size=11,bold=false,color=INK){ctx.font=font(size,bold);ctx.fillStyle=color;ctx.textBaseline='top';ctx.fillText(t,x,top);}
 function rule(x1,y1,x2,y2,color=LINE){ctx.strokeStyle=color;ctx.lineWidth=.65;ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
 function rect(x,top,w,h,fill){if(fill){ctx.fillStyle=fill;ctx.fillRect(x,top,w,h);}ctx.strokeStyle=LINE;ctx.lineWidth=.65;ctx.strokeRect(x,top,w,h);}
 function block(h,draw){return {h,draw};}
 function para(text,{size=11,bold=false,pad=0,fill=null,gap=5,x=M,width=CW}={}){
  const lines=wrap(text,width-pad*2,size,bold),lh=size*1.34,h=lines.length*lh+pad*2+gap;
  // Split unusually long text into independent line blocks; no unbounded page overflow.
  if(h>BOTTOM-M-44)return lines.map((line,i)=>block(lh+(i===lines.length-1?gap:0),top=>textLine(line,x+pad,top,size,bold)));
  return [block(h,top=>{if(fill)rect(x,top,width,h-gap,fill);lines.forEach((t,i)=>textLine(t,x+pad,top+pad+i*lh,size,bold));})];
 }
 function tableRow(values,{header=false,min=0,widths=null}={}){
  const cols=widths?widths.map(w=>w*CW):values.map(()=>CW/values.length),size=values.length>8?9:10,lh=size*1.32,pad=5,lines=values.map((v,i)=>wrap(v,cols[i]-2*pad,size,header)),h=Math.max(min,Math.max(...lines.map(l=>l.length))*lh+2*pad);
  if(h>BOTTOM-M-44)throw Error('Tablo satırı bir sayfaya sığmıyor.');
  return block(h,top=>{let x=M;for(let i=0;i<values.length;i++){rect(x,top,cols[i],h,header?TINT:null);lines[i].forEach((t,j)=>textLine(t,x+pad,top+pad+j*lh,size,header));x+=cols[i];}});
 }
 function blank(n=1){return Array.from({length:n},()=>block(18,top=>{if(!reading){rule(M+3,top+14,W-M-3,top+14);return;}ctx.strokeStyle='#73838a';ctx.lineWidth=.65;ctx.setLineDash([1.4,2.3]);ctx.beginPath();ctx.moveTo(M+5,top+14);ctx.lineTo(W-M-5,top+14);ctx.stroke();ctx.setLineDash([]);}));}
 function cardRow(cards){
  const gap=9,col=(CW-gap*(cards.length-1))/cards.length,pad=8,lh=13.4;
  const data=cards.map(([title,...rest])=>({title:wrap(title,col-2*pad,10.5,true),lines:rest.flatMap(t=>wrap(t,col-2*pad,10.5))}));
  const h=Math.max(...data.map(d=>d.title.length*lh+d.lines.length*lh+pad*3+4));
  if(h>BOTTOM-M-48)return cards.flatMap(([title,...rest])=>[...para(title,{bold:true,pad:5,fill:TINT}),...para(rest.join('\n'),{pad:6,fill:'#f7f9f9'})]);
  return [block(h+7,top=>data.forEach((d,i)=>{const x=M+i*(col+gap),th=d.title.length*lh+pad*2;rect(x,top,col,h,'#f9fafb');ctx.fillStyle='#e9eff2';ctx.fillRect(x+.5,top+.5,col-1,th);d.title.forEach((t,j)=>textLine(t,x+pad,top+pad+j*lh,10.5,true));d.lines.forEach((t,j)=>textLine(t,x+pad,top+th+pad+j*lh,10.5));}))];
 }
 function source(s){
  if(s.type==='text')return para(s.text,{pad:6,fill:'#f7f9f9'});
  if(s.type==='table')return [tableRow(s.head,{header:true}),...s.rows.map(r=>tableRow(r)),block(6,()=>{})];
  if(s.type==='cards'&&reading){const out=[],strip=s.layout==='timeline'||s.layout==='step-strip';let start=0;if(s.layout==='step-strip'){out.push(...cardRow(s.cards.slice(0,1)));start=1;}const cols=strip?4:2;for(let i=start;i<s.cards.length;i+=cols)out.push(...cardRow(s.cards.slice(i,i+cols)));return out;}
  if(s.type==='cards')return s.cards.flatMap(([title,...rest])=>[...para(title,{size:10.5,bold:true,pad:5,fill:TINT,gap:2}),...para(rest.join('\n'),{size:10.5,pad:5,fill:'#f7f9f9',gap:5})]);
  const bs=para(s.context,{bold:true});
  const assets=s.ids.map(id=>{const r=bank.imageSheet.assets[id]?.rect;if(!r)throw Error('Görsel eksik.');return r;});
  for(let i=0;i<assets.length;i+=4){
   const list=assets.slice(i,i+4),col=CW/list.length,maxw=assets.length===1?Math.min(250,col-12):Math.min(112,col-12),maxh=assets.length===1?165:105;
   const dims=list.map(([x,y,w,h])=>{const k=Math.min(maxw/w,maxh/h);return {x,y,w,h,dw:w*k,dh:h*k};});
   const hh=Math.max(...dims.map(d=>d.dh))+21;
   bs.push(block(hh,top=>{dims.forEach((d,j)=>{const x=M+j*col+(col-d.dw)/2;ctx.drawImage(atlas,d.x,d.y,d.w,d.h,x,top,d.dw,d.dh);textLine(String.fromCharCode(65+i+j),M+j*col+col/2-3,top+hh-17,10,true);});}));
  }
  return bs;
 }
 function finish(){
  if(!canvas)return;
  rule(M,H-44,W-M,H-44);
  const iconH=30,iconW=iconH*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT;
  if(mascot)ctx.drawImage(mascot,M,H-39,iconW,iconH);
  textLine(EXAM_FOOTER_TEXT,M+(mascot?iconW+7:0),H-27,9,false,BRAND);
  textLine(reading?'GRADE '+selection.grade+'  |  '+number:String(number),W-M-(reading?78:14),H-27,8,true,BRAND);
  const url=canvas.toDataURL('image/jpeg',.93);
  if(!url.startsWith('data:image/jpeg;base64,'))throw Error('PDF sayfası oluşturulamadı.');
  pages.push({bytes:base64Bytes(url.split(',')[1]),width:canvas.width,height:canvas.height});
  canvas=null;ctx=null;
 }
 function start(first=false){
  finish();if(++number>100)throw Error('Çok uzun PDF.');
  canvas=createCanvas(Math.round(W*scale),Math.round(H*scale));ctx=canvas.getContext('2d');
  if(!ctx)throw Error('PDF çizim alanı açılamadı.');
  ctx.scale(canvas.width/W,canvas.height/H);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);y=M;
  if(!first){textLine((reading?'GRADE '+selection.grade+' · BOOKLET ':selection.grade+'. sınıf · ')+selection.version+bookletSetLabel(selection)+(key?(selection.keyLanguage==='en'?' · Answer key':' · Cevap anahtarı'):''),M,y,9,true,BRAND);y+=16;rule(M,y,W-M,y,BRAND);y+=9;}
 }
 function place(b){
  if(y+b.h>BOTTOM)start();
  if(y+b.h>BOTTOM)throw Error('Belge bölümü sayfaya sığmıyor.');
  b.draw(y);y+=b.h;
 }
 function placeAll(bs){bs.forEach(place);}
 start(true);
 if(reading){
  placeAll(para('2026–2027 ACADEMIC YEAR',{size:10.5,bold:true,gap:3}));
  placeAll(para(identity.school||'........................................................................... SECONDARY SCHOOL',{size:10,gap:6}));
  placeAll(para('GRADE '+selection.grade+'  /  TERM 1 – EXAM 2  /  READING & WRITING',{size:14,bold:true,gap:5}));
  placeAll(para(bookletScopeLabel(bank,selection)+'  ·  BOOKLET '+selection.version+bookletSetLabel(selection),{size:10,gap:7}));
  placeAll(para('Name / Surname: ................................................   Class: ...........   Number: ...........',{size:10,gap:5}));
  if(identity.author)placeAll(para('Teacher: '+identity.author,{size:10,gap:4}));
  place(block(23,top=>{rect(W-M-120,top,120,20,TINT);textLine('TOTAL: ___ / 100',W-M-112,top+5,10,true);}));
 }else{
 placeAll(para(selection.grade+'. SINIF İNGİLİZCE DERSİ'+(selection.program==='cyd'?' · ÇYD':'')+(key?(selection.keyLanguage==='en'?' — ANSWER KEY':' — CEVAP ANAHTARI'):''),{size:compact?13:15,bold:true,gap:4}));
 placeAll(para('2026–2027 · 1. Dönem 2. Yazılı · '+bookletScopeLabel(bank,selection)+' · Kitapçık '+selection.version+bookletSetLabel(selection),{size:10,gap:6}));
 placeAll(para(identity.school||'Okul: ...................................................................',{size:10,gap:4}));
 if(identity.author)placeAll(para('Öğretmen: '+identity.author,{size:10,gap:4}));
 if(key)placeAll(para(scoringIntro(selection.keyLanguage),{size:10,gap:8}));
 else{
  placeAll(para('Adı Soyadı: ..............................................  Sınıf / Şube: .............  No: .............',{size:10,gap:7}));
  place(block(22,top=>{rect(W-M-120,top,120,20,TINT);textLine('Toplam: ___ / 100',W-M-112,top+5,10,true);}));
 }
 }
 place(block(9,()=>{}));rule(M,y,W-M,y,BRAND);y+=8;
 const groups=[];
 for(const [i,g] of rows.entries()){
  const score=reading?writtenScoreLabel(g):(key?'':'___ / ')+g.points+' pt';
  const reserve=reading?130:86,lines=wrap((i+1)+'. '+g.title,CW-reserve,11.5,true),hh=lines.length*15.4+12;
  const head=[block(hh,top=>{if(!reading)rect(M,top,CW,hh-4,TINT);else rule(M,top+hh-4,W-M,top+hh-4);lines.forEach((line,j)=>textLine(line,M+6,top+4+j*15.4,11.5,true));textLine(score,W-M-(reading?125:69),top+5,10,true);})];
  let body;
  if(key)body=[...para(g.code,{size:9}),...(g.teacherScript?para((selection.keyLanguage==='en'?'Teacher script (do not distribute): ':'Öğretmen okuma metni (öğrenciye verilmez): ')+g.teacherScript):[]),...scoringLines(g,selection.keyLanguage).flatMap(t=>para(t)), ...(g.model?para((selection.keyLanguage==='en'?'Sample response: ':'Örnek yanıt: ')+g.model,{pad:5,fill:TINT}):[])];
  else{
   const rules=writtenRuleRows(g);
   body=rules?[tableRow(rules.head,{header:true,widths:[.34,.19,.47]}),...rules.rows.map(r=>tableRow(r,{min:34,widths:[.34,.19,.47]})),block(6,()=>{})]:source(reading?writtenVisualSource(g):g.source);
   if(rules){}
   else if(g.kind==='write'){
    const labels=g.items.map(a=>'• '+a.prompt+' ['+a.points+' pt]');
    if(compact&&labels.length>=4&&labels.every(x=>wrap(x,CW/2-12,10).length===1)){
     for(let j=0;j<labels.length;j+=2){const pair=labels.slice(j,j+2);body.push(block(16,top=>pair.forEach((t,k)=>textLine(t,M+k*CW/2,top,10))));}
    }else body.push(...labels.flatMap(t=>para(t,{size:10,gap:2})));
    body.push(...blank(reading?writtenAnswerLines(g):g.responseLines||5));
   }
   else if(reading&&writtenResponseMode(g)==='form')body.push(tableRow(['Information','Your answer'],{header:true}),...writtenFormRows(g).map(a=>tableRow(a,{min:29})));
   else if(g.kind==='tablefill')body.push(tableRow(['Lesson time','Subject'],{header:true}),...g.items.map(a=>tableRow([a.prompt+' ['+a.points+']',''],{min:23})));
   else for(const [j,a] of g.items.entries()){body.push(...para((g.items.length>1?String.fromCharCode(97+j)+') ':'')+a.prompt.replace(/_{5,}/g,'_______________')+' ['+a.points+' pt]',{gap:4}));if(!a.prompt.includes('_____'))body.push(...blank());}
  }
  body.push(...para(writtenTag(bank,selection,g,i),{size:8.5,pad:3,fill:'#edf6f5',gap:1}));
  const group=[...head,...body,block(13,()=>{})],total=group.reduce((n,b)=>n+b.h,0),fresh=BOTTOM-M-25;
  groups.push({group,total,fresh,first:head.reduce((n,b)=>n+b.h,0)+(body[0]?.h||0)});
 }
 for(const [i,{group,total,fresh,first}] of groups.entries()){
  if(total<=fresh&&y+total>BOTTOM)start();
  else if(y+first>BOTTOM)start();
  placeAll(group);
 }
 finish();return encodeJpegPdf(pages);
}

export async function buildCustomWrittenPdf(spec,{createCanvas=browserCanvas,loadImage=browserImage,scale=SCALE}={}){
 const key=!!spec.key,rows=Array.isArray(spec.rows)?spec.rows:[];
 if(!rows.length)throw Error('Yazdırılacak soru bulunamadı.');
 let mascot=null;
 try{mascot=await loadImage(EXAM_PAPI_DATA);}catch{/* Keep text footer if mascot fails to decode. */}
 let canvas,ctx,y,number=0,pages=[];
 const measure=createCanvas(1,1).getContext('2d');
 function wrap(text,width,size=11,bold=false){
  measure.font=font(size,bold);const out=[];
  for(const paragraph of String(text??'').replaceAll('\r','').split('\n')){
   let line='';
   for(const word of paragraph.split(/\s+/).filter(Boolean)){
    if(line&&measure.measureText(line+' '+word).width<=width){line+=' '+word;continue;}
    if(line){out.push(line);line='';}
    if(measure.measureText(word).width<=width){line=word;continue;}
    for(const char of word){if(line&&measure.measureText(line+char).width>width){out.push(line);line='';}line+=char;}
   }
   out.push(line);
  }
  return out.length?out:[''];
 }
 function textLine(t,x,top,size=11,bold=false,color=INK){ctx.font=font(size,bold);ctx.fillStyle=color;ctx.textBaseline='top';ctx.fillText(t,x,top);}
 function rule(x1,y1,x2,y2,color=LINE){ctx.strokeStyle=color;ctx.lineWidth=.65;ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
 function rect(x,top,w,h,fill){if(fill){ctx.fillStyle=fill;ctx.fillRect(x,top,w,h);}ctx.strokeStyle=LINE;ctx.lineWidth=.65;ctx.strokeRect(x,top,w,h);}
 function block(h,draw){return {h,draw};}
 function para(text,{size=10.8,bold=false,pad=0,fill=null,gap=5,x=M,width=CW,color=INK}={}){
  const lines=wrap(text,width-pad*2,size,bold),lh=size*1.36,h=lines.length*lh+pad*2+gap;
  if(h>BOTTOM-M-44)return lines.map((line,i)=>block(lh+(i===lines.length-1?gap:0),top=>textLine(line,x+pad,top,size,bold,color)));
  return [block(h,top=>{if(fill)rect(x,top,width,h-gap,fill);lines.forEach((t,i)=>textLine(t,x+pad,top+pad+i*lh,size,bold,color));})];
 }
 function tableRow(values,{header=false,min=0}={}){
  const col=CW/values.length,size=values.length>6?9:10,lh=size*1.32,pad=5,lines=values.map(v=>wrap(v,col-2*pad,size,header)),h=Math.max(min,Math.max(...lines.map(l=>l.length))*lh+2*pad);
  if(h>BOTTOM-M-44)throw Error('Tablo satırı bir sayfaya sığmıyor.');
  return block(h,top=>{for(let i=0;i<values.length;i++){rect(M+i*col,top,col,h,header?TINT:null);lines[i].forEach((t,j)=>textLine(t,M+i*col+pad,top+pad+j*lh,size,header));}});
 }
 function blank(n=1){return Array.from({length:n},()=>block(19,top=>rule(M+4,top+15,W-M-4,top+15)));}
 function promptBlocks(promptText){
  const text=String(promptText??'').trim(),lines=text.split('\n');
  const tableLines=lines.filter(x=>x.includes(' | '));
  const out=[];
  if(text.startsWith('Survey of 20 students')){
   const bars=[['Pop',9],['Rock',7],['Jazz',4]];
   out.push(block(74,top=>{
    rect(M,top,CW,68,'#f7f9f9');
    textLine('Class Music Survey (20 students)',M+8,top+6,9.5,true,BRAND);
    bars.forEach(([label,n],idx)=>{
     const ry=top+22+idx*15;
     textLine(label,M+10,ry,9.5,true,INK);
     ctx.fillStyle='#37555c';ctx.fillRect(M+54,ry+2,n*18,9);
     textLine(String(n),M+58+n*18,ry,9.5,true,BRAND);
    });
   }));
  }
  if(tableLines.length){
   const parsed=tableLines.map(x=>x.split(' | ').map(y=>y.trim()));
   const colCount=Math.max(...parsed.map(r=>r.length));
   const normalized=parsed.map(r=>Array.from({length:colCount},(_,i)=>r[i]||''));
   out.push(tableRow(normalized[0],{header:true}));
   for(const r of normalized.slice(1))out.push(tableRow(r));
   out.push(block(6,()=>{}));
   const rest=lines.filter(x=>!tableLines.includes(x)).join('\n').trim();
   if(rest)out.push(...para(rest,{size:10.8,gap:6}));
  }else{
   out.push(...para(text,{size:10.8,pad:7,fill:'#f7f9f9',gap:6}));
  }
  return out;
 }
 function finish(){
  if(!canvas)return;
  rule(M,H-44,W-M,H-44);
  const iconH=30,iconW=iconH*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT;
  if(mascot)ctx.drawImage(mascot,M,H-39,iconW,iconH);
  textLine(EXAM_FOOTER_TEXT,M+(mascot?iconW+7:0),H-27,9,false,BRAND);
  textLine(String(number),W-M-14,H-27,8,true,BRAND);
  const url=canvas.toDataURL('image/jpeg',.93);
  if(!url.startsWith('data:image/jpeg;base64,'))throw Error('PDF sayfası oluşturulamadı.');
  pages.push({bytes:base64Bytes(url.split(',')[1]),width:canvas.width,height:canvas.height});
  canvas=null;ctx=null;
 }
 function start(first=false){
  finish();if(++number>100)throw Error('Çok uzun PDF.');
  canvas=createCanvas(Math.round(W*scale),Math.round(H*scale));ctx=canvas.getContext('2d');
  if(!ctx)throw Error('PDF çizim alanı açılamadı.');
  ctx.scale(canvas.width/W,canvas.height/H);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);y=M;
  if(!first){textLine(spec.grade+'. sınıf · Kitapçık '+spec.version+(key?' · Cevap anahtarı':''),M,y,9,true,BRAND);y+=16;rule(M,y,W-M,y,BRAND);y+=9;}
 }
 function place(b){
  if(y+b.h>BOTTOM)start();
  if(y+b.h>BOTTOM)throw Error('Belge bölümü sayfaya sığmıyor.');
  b.draw(y);y+=b.h;
 }
 function placeAll(bs){bs.forEach(place);}
 start(true);
 const scopeLabel=spec.customCounts?'Zümre Dağılımı':'Senaryo '+spec.scenario;
 const purposeLabel=spec.purpose&&spec.purpose!=='Yazılı provası'?' · '+spec.purpose:'';
 placeAll(para(spec.grade+'. SINIF İNGİLİZCE DERSİ'+(key?' — CEVAP ANAHTARI':''),{size:15,bold:true,gap:4}));
 placeAll(para('2026–2027 · 1. Dönem '+spec.exam+'. Yazılı · '+scopeLabel+purposeLabel+' · Kitapçık '+spec.version,{size:10,gap:6,color:BRAND}));
 placeAll(para(spec.school||'Okul: ...................................................................',{size:10,gap:4}));
 if(spec.author)placeAll(para('Öğretmen: '+spec.author,{size:10,gap:4}));
 if(key)placeAll(para('Öğretmen cevap anahtarı · Eşdeğer doğru cevaplar kabul edilir. Ölçüt başına tam puan, kısmi karşılıkta yarım puan verilir.',{size:9.8,gap:8,color:BRAND}));
 else{
  placeAll(para('Adı Soyadı: ..............................................  Sınıf / Şube: .............  No: .............',{size:10,gap:7}));
  place(block(22,top=>{rect(W-M-120,top,120,20,TINT);textLine('Toplam: ___ / 100',W-M-112,top+5,10,true);}));
 }
 place(block(8,()=>{}));rule(M,y,W-M,y,BRAND);y+=9;

 const groups=[];
 for(const [i,r] of rows.entries()){
  const headLabel=(i+1)+'. '+(r.theme?r.theme:'Soru '+(i+1))+(key&&r.code?' · '+r.code:'');
  const hLines=wrap(headLabel,CW-88,11.2,true),hh=hLines.length*15.2+12;
  const head=[block(hh,top=>{
   rect(M,top,CW,hh-4,TINT);
   hLines.forEach((line,j)=>textLine(line,M+7,top+4+j*15.2,11.2,true));
   textLine((key?'':'___ / ')+r.points+' pt',W-M-72,top+5,10,true);
  })];
  let body;
  if(key){
   const [c1='',c2='']=String(r.criteria||'').split(';').map(s=>s.trim());
   body=[
    ...para('Örnek yanıt: '+r.answer,{size:10.5,pad:6,fill:'#f7f9f9',gap:5}),
    tableRow(['Değerlendirme ölçütü','Puan'],{header:true}),
    tableRow([c1||'İçerik ve doğruluk',Math.ceil(r.points/2)+' pt']),
    tableRow([c2||'Dil kullanımı ve ifade',Math.floor(r.points/2)+' pt'])
   ];
  }else{
   body=[...promptBlocks(r.prompt),...blank(r.lines||3)];
  }
  if(r.code)body.push(...para(customTag(spec,r),{size:8.5,pad:3,fill:'#edf6f5',gap:1}));
  const group=[...head,...body,block(12,()=>{})],total=group.reduce((n,b)=>n+b.h,0),fresh=BOTTOM-M-25;
  groups.push({group,total,fresh,first:head.reduce((n,b)=>n+b.h,0)+(body[0]?.h||0)});
 }
 for(const {group,total,fresh,first} of groups){
  if(total<=fresh&&y+total>BOTTOM)start();
  else if(y+first>BOTTOM)start();
  placeAll(group);
 }
 finish();return encodeJpegPdf(pages);
}


