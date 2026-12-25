// A4 PDF generation entirely in the authorized browser. No CDN, uploads or print dialog.
// Canvas text keeps Turkish glyphs and atlas artwork intact; PDF contains only rendered pages.
import {selectBooklet,studentProjection,bookletScopeLabel} from './exam-rich-core.mjs?v=18';
import {validateAtlas} from './exam-rich-ui.mjs?v=18';
const W=595.28,H=841.89,M=37,BOTTOM=H-42,CW=W-2*M, SCALE=3;
const INK='#202f38',LINE='#9daeb0',TINT='#eef3f3',BRAND='#37555c';
const enc=new TextEncoder(),ascii=s=>enc.encode(s);
const font=(size,bold)=>`${bold?'bold ':' '}${size}px Arial, sans-serif`;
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
 const compact=bank.scenarioSpecificGrades?.includes(selection.grade);
 let atlas=null;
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
  const lines=wrap(text,width-pad*2,size,bold),lh=size*(compact?1.23:1.36),h=lines.length*lh+pad*2+gap;
  // Split unusually long text into independent line blocks; no unbounded page overflow.
  if(h>BOTTOM-M-44)return lines.map((line,i)=>block(lh+(i===lines.length-1?gap:0),top=>textLine(line,x+pad,top,size,bold)));
  return [block(h,top=>{if(fill)rect(x,top,width,h-gap,fill);lines.forEach((t,i)=>textLine(t,x+pad,top+pad+i*lh,size,bold));})];
 }
 function tableRow(values,{header=false,min=0}={}){
  const col=CW/values.length,size=values.length>8?9:10,lh=size*1.32,pad=5,lines=values.map(v=>wrap(v,col-2*pad,size,header)),h=Math.max(min,Math.max(...lines.map(l=>l.length))*lh+2*pad);
  if(h>BOTTOM-M-44)throw Error('Tablo satırı bir sayfaya sığmıyor.');
  return block(h,top=>{for(let i=0;i<values.length;i++){rect(M+i*col,top,col,h,header?TINT:null);lines[i].forEach((t,j)=>textLine(t,M+i*col+pad,top+pad+j*lh,size,header));}});
 }
 function blank(n=1){return Array.from({length:n},()=>block(compact?14:18,top=>rule(M+3,top+(compact?11:14),W-M-3,top+(compact?11:14))));}
 function source(s){
  if(s.type==='text')return para(s.text,{pad:compact?4:7,fill:'#f7f9f9'});
  if(s.type==='table')return [tableRow(s.head,{header:true}),...s.rows.map(r=>tableRow(r)),block(6,()=>{})];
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
  rule(M,H-30,W-M,H-30);
  textLine('DijiMedu · Öğretmen incelemesi gerekli.',M,H-23,8,false,BRAND);
  textLine(String(number),W-M-14,H-23,8,true,BRAND);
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
  if(!first){textLine('DijiMedu · '+selection.grade+'. sınıf · '+selection.version+(key?' · Cevap anahtarı':''),M,y,9,true,BRAND);y+=16;rule(M,y,W-M,y,BRAND);y+=9;}
 }
 function place(b){
  if(y+b.h>BOTTOM)start();
  if(y+b.h>BOTTOM)throw Error('Belge bölümü sayfaya sığmıyor.');
  b.draw(y);y+=b.h;
 }
 function placeAll(bs){bs.forEach(place);}
 start(true);
 if(!compact)placeAll(para('DIJIMEDU  /  ÖĞRETMEN PREMIUM PRO',{size:9,bold:true,gap:4}));
 placeAll(para(selection.grade+'. SINIF İNGİLİZCE DERSİ'+(selection.program==='cyd'?' · ÇYD':'')+(key?' — CEVAP ANAHTARI':''),{size:compact?13:15,bold:true,gap:4}));
 placeAll(para('2026–2027 · 1. Dönem 2. Yazılı · '+bookletScopeLabel(bank,selection)+' · Kitapçık '+selection.version,{size:10,gap:6}));
 placeAll(para(identity.school||'Okul: ...................................................................',{size:10,gap:4}));
 if(identity.author)placeAll(para('Öğretmen: '+identity.author,{size:10,gap:4}));
 if(key)placeAll(para('Eşdeğer doğru cevaplar kabul edilir. Alt madde puanları belirtilmiştir.',{size:10,gap:8}));
 else{
  placeAll(para('Adı Soyadı: ..............................................  Sınıf / Şube: .............  No: .............',{size:10,gap:7}));
  const sz=rows.length<=8?rows.length:Math.ceil(rows.length/Math.ceil(rows.length/7));
  for(let i=0;i<rows.length;i+=sz){const h=rows.slice(i,i+sz).map((r,j)=>'S'+(i+j+1)+' / '+r.points);if(i+sz>=rows.length)h.push('TOPLAM /100');place(tableRow(h,{header:true}));place(tableRow(h.map(()=>''),{min:22}));}
 }
 place(block(9,()=>{}));rule(M,y,W-M,y,BRAND);y+=8;
 const groups=[];
 for(const [i,g] of rows.entries()){
  const head=para((i+1)+'. '+g.title+' ('+g.points+' puan'+(compact?' · '+g.code:'')+')',{bold:true,size:compact?11:11.5,gap:compact?3:6});
  let body;
  if(key)body=[...para(g.code,{size:9}),...(g.teacherScript?para('Öğretmen okuma metni (öğrenciye verilmez): '+g.teacherScript):[]),...g.items.flatMap((a,j)=>para((j+1)+') '+a.answer+' ['+a.points+']')), ...(g.model?para('Örnek yanıt: '+g.model,{pad:5,fill:TINT}):[])];
  else{
   body=source(g.source);
   if(g.kind==='write')body.push(...para(g.items.map(a=>a.prompt+' ['+a.points+']').join(' • ')),...blank(g.responseLines||5));
   else if(g.kind==='tablefill')body.push(tableRow(['Lesson time','Subject'],{header:true}),...g.items.map(a=>tableRow([a.prompt+' ['+a.points+']',''],{min:23})));
   else for(const [j,a] of g.items.entries()){body.push(...para((j+1)+') '+a.prompt+' ['+a.points+']',{gap:2}));if(!a.prompt.includes('_____'))body.push(...blank());}
  }
  const group=[...head,...body,block(compact?7:12,()=>{})],total=group.reduce((n,b)=>n+b.h,0),fresh=BOTTOM-M-25;
  groups.push({group,total,fresh,first:head.reduce((n,b)=>n+b.h,0)+(body[0]?.h||0)});
 }
 // Balance two-page compact papers, without splitting a question or reducing text size.
 let split=-1;
 if(compact&&!key){
  const sum=groups.reduce((n,g)=>n+g.total,0),firstCapacity=BOTTOM-y,secondCapacity=BOTTOM-M-25;
  if(sum>firstCapacity){let used=0,best=Infinity;for(let i=1;i<groups.length;i++){used+=groups[i-1].total;const rest=sum-used;if(used<=firstCapacity&&rest<=secondCapacity){const delta=Math.abs(used/firstCapacity-rest/secondCapacity);if(delta<best){best=delta;split=i;}}}}
 }
 for(const [i,{group,total,fresh,first}] of groups.entries()){
  if(i===split)start();
  if(total<=fresh&&y+total>BOTTOM)start();
  else if(y+first>BOTTOM)start();
  placeAll(group);
 }
 finish();return encodeJpegPdf(pages);
}
