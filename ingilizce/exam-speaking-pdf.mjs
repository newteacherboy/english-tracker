import {speakingIcon} from './exam-speaking-art.mjs?v=2';
import {rubric,quickScores} from './exam-speaking-data.mjs';
import {encodeJpegPdf} from './exam-rich-pdf.mjs?v=25';
import {docHeader,noticeBox,sectionBanner,cardBox,styledTable,para as wPara,packStyledDocx} from './exam-docx-styled.mjs?v=1';
import {buildZipArchive,buildGradeMergeCsv} from './exam-listening-pdf.mjs?v=3';
import {EXAM_FOOTER_TEXT} from './exam-rich-brand.mjs?v=24';
const W=595.28,H=841.89,M=36,CW=W-M*2;
const ink='#172d46', muted='#476273', accent='#17665d',line='#b2c2ca',pale='#edf4f3',white='#ffffff';
const modeName=m=>m==='prepared'?'Hazırlıklı konuşma':'Hazırlıksız konuşma';
const timeLabel=n=>n%60===0?n/60+' dk':Math.floor(n/60)+' dk '+n%60+' sn';
export const documents=['tasks','brief','teacher'];
export function speakingPages(exam,identity={},kind='tasks',scale=2.5){
 if(!documents.includes(kind))throw Error('Belge türü geçersiz.');
 const output=[];let c,ctx,y;
 const prepared=exam.mode==='prepared',quick=!prepared&&exam.scale==='quick';
 function font(size,bold=false){return (bold?'700 ':'400 ')+size+'px Arial, sans-serif'}
 function text(s,x,top,size=12,bold=false,color=ink){ctx.font=font(size,bold);ctx.fillStyle=color;ctx.textBaseline='top';ctx.fillText(String(s),x,top)}
 function wrap(s,width,size=12,bold=false){
  ctx.font=font(size,bold);
  return String(s??'').split('\n').flatMap(part=>{
   const lines=[];let current='';
   for(const word of part.split(/\s+/)){
    const next=current?current+' '+word:word;
    if(current&&ctx.measureText(next).width>width){lines.push(current);current='';}
    if(ctx.measureText(word).width>width){for(const ch of word){if(current&&ctx.measureText(current+ch).width>width){lines.push(current);current='';}current+=ch;}}
    else current=current?current+' '+word:word;
   }
   lines.push(current);return lines;
  });
 }
 function para(s,x,top,width,size=12,bold=false,color=ink){const lines=wrap(s,width,size,bold);lines.forEach((v,i)=>text(v,x,top+i*(size+4),size,bold,color));return lines.length*(size+4)}
 function rect(x,t,w,h,fill=white,stroke=line){ctx.fillStyle=fill;ctx.fillRect(x,t,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.75;ctx.strokeRect(x,t,w,h)}}
 function rule(x1,t,x2,color=line){ctx.strokeStyle=color;ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(x1,t);ctx.lineTo(x2,t);ctx.stroke()}
 function start(label,title,subtitle=''){
  c=document.createElement('canvas');c.width=Math.round(W*scale);c.height=Math.round(H*scale);
  ctx=c.getContext('2d');ctx.scale(c.width/W,c.height/H);ctx.fillStyle=white;ctx.fillRect(0,0,W,H);
  rect(M,28,34,34,accent,null);text('DM',M+5,38,14,true,white);
  text('DijiMedu  /  ENGLISH',M+44,32,12,true,accent);
  text('2026–2027  •  '+exam.grade+'. Sınıf  •  '+exam.term+'. Dönem  •  '+modeName(exam.mode),M+44,50,10,false,muted);
  rule(M,72,W-M,accent);
  text(label.toLocaleUpperCase('tr'),M,86,10,true,accent);
  y=106+para(title,M,106,CW,23,true);
  if(subtitle)y+=para(subtitle,M,y+3,CW,11,false,muted)+6;
  if(identity.school)y+=para(String(identity.school).slice(0,65),M,y+3,CW,11,true)+3;
  if(identity.author)y+=para('Öğretmen: '+String(identity.author).slice(0,48),M,y+2,CW,10,false,muted)+3;
  y+=8;
 }
 function finish(label){
  if(y>H-67)throw Error('Belge içeriği sayfaya sığmıyor: '+label);
  rule(M,H-47,W-M);
  text(EXAM_FOOTER_TEXT,M,H-35,9,false,muted);
  const s=label+'  •  '+(output.length+1);ctx.font=font(9);text(s,W-M-ctx.measureText(s).width,H-35,9,false,muted);
  c.setAttribute('role','img');c.setAttribute('aria-label',label);output.push(c);
 }
 function heading(s){text(s,M,y,13,true,accent);y+=21}
 function p(s,size=12,bold=false,color=ink){y+=para(s,M,y,CW,size,bold,color)+8}
 function field(label){text(label,M,y,11,true);rule(M+110,y+15,W-M);y+=26}
 function notes(label,rows=2){heading(label);for(let i=0;i<rows;i++){rule(M,y+15,W-M);y+=23;}y+=4}
 function info(left,right){
  const h=44,w=(CW-10)/2;
  [left,right].forEach(([label,value],i)=>{const x=M+i*(w+10);rect(x,y,w,h,pale,null);text(label,x+10,y+7,9,true,muted);text(value,x+10,y+20,13,true)});
  y+=h+15;
 }
 function taskPage(task,i){
  const letter=String.fromCharCode(65+i);
  start('Speaking task • Card '+letter,task.title,exam.theme+'  /  '+exam.programme);
  p('Name: _____________________   Class: ______   No: ______',11,false);
  info(['PLANNING',prepared?'Before the exam':'1 minute'],['SPEAKING TIME',(exam.seconds/60)+' min']);
  p(task.context,14,true);
  if(exam.visual){
   heading('Look at the pictures');
   const n=task.visual.length,w=(CW-(n-1)*9)/n;
   const cells=task.visual.map(v=>{const j=v.indexOf(': ');return j<0?[v,'']:[v.slice(0,j),v.slice(j+1).trim()]});
   const maxH=Math.max(...cells.map(([a,b])=>wrap(a,w-22,14,true).length*18+wrap(b,w-22,11).length*15));
   const numeric=cells.every(([,v])=>/^\d+$/.test(v));
   const maxValue=numeric?Math.max(...cells.map(([,v])=>Number(v)),1):1;
   const h=Math.max(numeric?180:160,maxH+106+(numeric?16:0));
   cells.forEach(([a,b],j)=>{const x=M+(w+9)*j;rect(x,y,w,h,pale);speakingIcon(ctx,task.visual[j],x+10,y+8,w-20,85);
    const height=para(a,x+11,y+100,w-22,14,true);para(b,x+11,y+100+height,w-22,11);if(numeric){rect(x+11,y+h-16,w-22,6,white,null);rect(x+11,y+h-16,(w-22)*Number(b)/maxValue,6,accent,null);}});
   y+=h+20;
  }else{heading('Use these details');for(const cell of task.visual)p('• '+cell,11)}
  heading('Let’s talk!');
  task.prompts.forEach((prompt,j)=>{
   rect(M,y,21,21,accent,null);text(String(j+1),M+7,y+4,12,true,white);
   y+=Math.max(25,para(prompt,M+32,y+1,CW-32,16))+17;
  });
  rule(M,y,W-M);y+=13;
  p(prepared?'Plan with key words, not a full script. Speak in your own words and answer a follow-up question.':'Think for one minute. Speak in your own words and answer your teacher’s follow-up question.',11,false,muted);
  p('Take your time. It’s OK to pause and think. Do your best!',12,true,accent);
  p('One card per student  •  Total speaking performance: 100 points',10,true,muted);
  finish('Speaking card '+letter);
  c.setAttribute('aria-label',task.title+' — '+task.context+' '+task.visual.join('. ')+'. '+task.prompts.join('. '));
 }
 function briefing(){
  start('Öğrenciye önceden verilir','Speaking exam guidelines',exam.programme);
  info(['KONU',prepared?'Önceden paylaşılır':'Sınav anında açıklanır'],['KONUŞMA',timeLabel(exam.seconds)]);
  heading('Sınav nasıl uygulanacak?');
  const list=prepared?[
   'Öğretmenin belirlediği görev kartını, tarih ve süreyi önceden öğren.',
   'Ders notlarını ve benzer bir örneği incele. Gerekiyorsa bilgini kısa bir araştırmayla doğrula.',
   'Konuşmanı giriş, gelişme ve sonuç olarak anahtar kelimelerle planla. Tam metni ezberleme veya okuma.',
   'Kendi ifadelerinle konuş; süreyi kullan ve öğretmenin takip sorusunu yanıtla.'
  ]:[
   'Ölçütleri, sınav tarihini ve süreyi önceden incele. Asıl görev kartı sınav anında verilir.',
   'Kartı aldığında düşüncelerini sırala; 1 dakika hazırlan.',
   'Kendi ifadelerinle yaklaşık '+timeLabel(exam.seconds)+' konuş. Temaya uygun örnek ver.',
   'Öğretmenin takip sorusunu yanıtla. Sınavdan sonra geri bildirim al.'
  ];
  list.forEach((s,i)=>p((i+1)+'. '+s,12));
  heading(prepared?'Konuşma planım (yalnızca anahtar kelimeler)':'Sınav öncesi hazırlık');
  if(prepared){
   for(const s of ['Introduction — konu ve ana fikir','Development — 2–3 ayrıntı / örnek','Conclusion — son düşünce','Useful words / expressions','Possible follow-up question']){text(s,M,y,11,true);y+=17;rule(M,y+14,W-M);y+=27}
  }else{
   p('Konuşma alıştırmalarında düşüncelerini sıraya koymayı, temaya uygun kelimeleri kullanmayı ve takip sorularına yanıt vermeyi dene. Sınavın asıl konusu önceden açıklanmaz.',12);
   notes('Sınav tarihi / öğretmen duyurusu',2);
  }
  finish('Öğrenci yönergesi');
 }
 function scoringRubric(){
  start('100 puan • Değerlendirme','Konuşma değerlendirme ölçeği',quick?'Hızlı dereceleme ölçeği (hazırlıksız)':'Analitik dereceli puanlama anahtarı');
  p(quick?'Her ölçüt için performansa uygun tek puan seçilir. Beş seçenek giderek artan başarı düzeyini gösterir.':'Her ölçüt ayrı değerlendirilir; gözlenen performansı en iyi yansıtan tek düzeyin puanı kaydedilir.',11);
  if(quick){
   const widths=[128,220,CW-348],headers=['Ölçüt','Beklenen performans','Puan seçenekleri'];
   let x=M;headers.forEach((a,i)=>{rect(x,y,widths[i],29,accent,null);text(a,x+6,y+8,10,true,white);x+=widths[i]});y+=29;
   rubric.forEach((r,i)=>{
    const vals=[r[0]+' / '+r[1],r[5],quickScores[i].join(' / ')];
    const h=Math.max(55,...vals.map((v,j)=>wrap(v,widths[j]-12,11,j===0).length*15+12));
    let x=M;vals.forEach((v,j)=>{rect(x,y,widths[j],h,i%2?pale:white);para(v,x+6,y+7,widths[j]-12,11,j===0);x+=widths[j]});y+=h;
   });
  }else{
   const widths=[106,(CW-106)/3,(CW-106)/3,(CW-106)/3],headers=['Ölçüt','3 • Yetkin','2 • Gelişiyor','1 • Başlangıç'];
   let x=M;headers.forEach((a,i)=>{rect(x,y,widths[i],29,accent,null);text(a,x+6,y+8,10,true,white);x+=widths[i]});y+=29;
   rubric.forEach((r,i)=>{
    const vals=[r[0]+'\n'+r[1]+'\n/'+r[2],...r.slice(5).map((v,j)=>r[j+2]+' puan\n'+v)];
    const h=Math.max(70,...vals.map((v,j)=>wrap(v,widths[j]-12,10,j===0).length*14+12));
    let x=M;vals.forEach((v,j)=>{rect(x,y,widths[j],h,i%2?pale:white);para(v,x+6,y+7,widths[j]-12,10,j===0);x+=widths[j]});y+=h;
   });
  }
  y+=12;p('Toplam en yüksek puan: 100  •  Anlaşılır konuşma esastır; ana dili aksanı beklenmez.',11,true);
  p('Kaynak: MEB ÖDSGM, Guide to the Administration of Speaking Examinations, 24.12.2026 duyurusu; Tablo 3 / 7. Açıklamalar DijiMedu tarafından Türkçeye uyarlanmıştır.',9,false,muted);
  finish('Değerlendirme ölçeği');
 }
 function teacherPlan(){
  start('Öğretmen için','Uygulama planı',exam.theme+' / '+exam.programme);
  heading('Sınavı planla');
  p('Dönem boyunca sınıf mevcuduna göre uygun bir takvim oluşturun. Tarih, süre, uygulama biçimi, değerlendirme ölçütleri ve geri bildirim sürecini öğrencilere önceden açıklayın.',11);
  p(prepared?'Görevi ve öğrenci konuşma planını önceden paylaşın, anahtar kelimelerle hazırlanmasını ve kendi sözleriyle sunmasını destekleyin.':'Yönerge ve ölçeği önceden paylaşın; görev kartı sınav günü verilir. Her öğrenciye bir dakika düşünme ve aynı konuşma süresini tanıyın.',11);
  heading('Görev hedefleri');
  p('Aşağıdaki gözlenebilir görev hedefleri, seçilen temaya göre hazırlanmıştır. Zümre planında işlenen alt temaları ve ilgili konuşma kazanımlarını sınavdan önce kontrol edin.',10,false,muted);
  exam.tasks.forEach((t,i)=>{
   p('Kart '+String.fromCharCode(65+i)+' — '+t.title,12,true,accent);
   for(const target of t.prompts)p('• '+target,11);
  });
  heading('Uygulama süreci');
  p('1. Görevi ve süreyi açıkla.  2. Konuşma ve takip sorusunu dinle.  3. Altı ölçütü ayrı puanla.  4. Güçlü yönü ve geliştirme hedefini belirle.  5. Kısa destek etkinliğinden sonra aynı ölçütle ilerlemeyi kontrol et.',11);
  notes('Takvim / kazanım bağlantısı / zümre notu',2);
  finish('Uygulama planı');
 }
 function scoreForm(){
  start('Öğretmen için','Bireysel puan kayıt formu',exam.theme+'  /  '+modeName(exam.mode));
  field('Öğrenci adı');field('Sınıf / No');field('Tarih / Kart');
  const widths=[(CW-187),123,64],head=['Ölçüt','Seçilebilecek puan','Puan'];
  let x=M;head.forEach((v,j)=>{rect(x,y,widths[j],28,accent,null);text(v,x+7,y+8,10,true,white);x+=widths[j]});y+=28;
  rubric.forEach((r,i)=>{
   const vals=[r[0]+'  / '+r[2],(quick?quickScores[i]:r.slice(2,5)).join('  /  '),''];
   let x=M;vals.forEach((v,j)=>{rect(x,y,widths[j],35,i%2?pale:white);text(v,x+7,y+11,11,j===0);x+=widths[j]});y+=35;
  });
  rect(M,y,CW-64,32,pale);rect(W-M-64,y,64,32,white);text('TOPLAM PUAN / 100',M+7,y+10,12,true);y+=46;
  heading('Kartlara göre takip sorusu');
  exam.tasks.forEach((task,i)=>p('Kart '+String.fromCharCode(65+i)+': '+task.follow,11,true));
  p('Takip sorusunu aynı ölçütlerle bütüncül değerlendir. Tek bir ezber yanıt arama.',10,false,muted);
  notes('Performans hakkında kısa gözlem',2);
  finish('Puan kayıt formu');
 }
 function checklist(){
  start('Öğretmen için','Gözlem ve geri bildirim',exam.theme);
  p('Adı / No: ________________________   Tarih: __________  Kart: ____',10);
  const items=[
   'Görev ve tema ile ilgili konuştu.', 'Ön bilgisinden yararlandı.',
   'Doğru ve ilgili ayrıntılar verdi.','Bir örnek veya gerekçe sundu.',
   'Temaya uygun sözcükleri kullandı.','Uygun dil yapılarını kullandı.',
   'Düşüncelerini mantıklı sıraya koydu.','Mesajını anlaşılır ifade etti.',
   'Gerektiğinde destekleyici materyal/beden dili kullandı.','Uygun hız ve akıcılıkla konuştu.',
   'Anlaşılır sesletim, vurgu ve tonlama kullandı.','Kendi sözleriyle konuştu.',
   'Ayrılan süreyi etkili kullandı.','Takip sorusuna ilgili yanıt verdi.'
  ];
  const widths=[CW-124,62,62];let x=M;
  ['Gözlenecek davranış','Gözlendi','Gözlenmedi'].forEach((v,i)=>{rect(x,y,widths[i],25,accent,null);text(v,x+4,y+8,9,true,white);x+=widths[i]});y+=25;
  items.forEach((v,i)=>{
   const h=Math.max(19,wrap(v,widths[0]-10,10).length*14+5);rect(M,y,widths[0],h,i%2?pale:white);para(v,M+5,y+3,widths[0]-10,10);
   for(let j=0;j<2;j++){const x=M+widths[0]+62*j;rect(x,y,62,h,white);rect(x+26,y+5,9,9,white,muted)}y+=h;
  });
  y+=13;notes('Güçlü yön',1);notes('Geliştirilecek ölçüt ve somut öneri',1);notes('Destek etkinliği / yeniden değerlendirme tarihi',1);
  p('Gelişimi aynı ölçütle yeniden kontrol edin. Gözlem formu tek başına notlandırma aracı değildir.',10,false,muted);
  finish('Gözlem / geri bildirim');
 }
 if(kind==='tasks'){exam.tasks.forEach(taskPage);}
 if(kind==='brief'){briefing();scoringRubric();}
 if(kind==='teacher'){teacherPlan();scoringRubric();scoreForm();checklist();}
 return output;
}
export function speakingPdf(canvases){
 return encodeJpegPdf(canvases.map(c=>({width:c.width,height:c.height,bytes:Uint8Array.from(atob(c.toDataURL('image/jpeg',.91).split(',')[1]),x=>x.charCodeAt(0))})));
}

export function buildSpeakingDocx(exam,identity={},kind='tasks'){
 const titleMap={
  tasks:'KONUŞMA SINAVI — GÖREV KARTLARI',
  brief:'KONUŞMA SINAVI — ÖĞRENCİ YÖNERGESİ VE ÖLÇEK',
  teacher:'KONUŞMA SINAVI — ÖĞRETMEN DEĞERLENDİRME PAKETİ'
 };
 let body=docHeader({
  title:`${exam.grade}. SINIF İNGİLİZCE DERSİ · ${titleMap[kind]||titleMap.tasks}`,
  subtitle:`2026–2027 · ${exam.term}. Dönem · Tema ${exam.themeId}: ${exam.theme} · ${modeName(exam.mode)} (${timeLabel(exam.seconds)})`,
  school:identity.school,
  author:identity.author,
  accent:'17665D'
 });
 if(kind==='tasks'){
  exam.tasks.forEach((task,i)=>{
   body+=sectionBanner(`KART ${String.fromCharCode(65+i)} — ${task.title}`,timeLabel(exam.seconds),{tint:'EDF4F3',accent:'17665D'});
   const inner=[
    wPara(task.context,{size:20,bold:true,color:'172D46',after:70}),
    ...task.visual.map(v=>wPara(`• ${v}`,{size:19,color:'202F38',after:45})),
    wPara('Konuşma Hedefleri:',{size:19,bold:true,color:'17665D',before:60,after:50}),
    ...task.prompts.map((q,j)=>wPara(`${j+1}. ${q}`,{size:20,color:'172D46',after:45}))
   ].join('');
   body+=cardBox(inner,{fill:'F7FAFA',border:'B2C2CA'});
  });
 }else if(kind==='brief'){
  body+=noticeBox(
   exam.mode==='prepared'
    ?`Hazırlıklı Konuşma · Konu ve değerlendirme ölçütleri sınav öncesi paylaşılır. Ezber yerine anahtar sözcüklerle doğal konuşma esastır. Süre: ${timeLabel(exam.seconds)}.`
    :`Hazırlıksız Konuşma · Sınav anında görev kartı verilir; yaklaşık 1 dakika düşünme süresi sonrası konuşma başlar. Süre: ${timeLabel(exam.seconds)}.`,
   {accent:'17665D',tint:'EDF4F3'}
  );
  body+=sectionBanner('MEB KONUŞMA DEĞERLENDİRME ÖLÇÜTLERİ','100 puan',{tint:'EDF4F3',accent:'17665D'});
  body+=styledTable(
   ['Ölçüt','Beklenen Performans','Tam','Kısmi','Geliştirilmeli'],
   [...rubric.map(r=>[{text:r[0],bold:true},r[1],{text:`${r[2]} pt`,align:'center',bold:true,color:'17665D'},{text:`${r[3]} pt`,align:'center'},{text:`${r[4]} pt`,align:'center'}]),
    [{text:'TOPLAM',bold:true},{text:'MEB Konuşma Sınavı Toplam Puanı (Dönem Ağırlığı: %25)',bold:true},{text:'100 pt',align:'center',bold:true,color:'17665D'},{text:'',align:'center'},{text:'',align:'center'}]],
   [2100,4700,1000,1000,1200],
   {headerFill:'17665D'}
  );
 }else if(kind==='teacher'){
  body+=noticeBox('MEB Uygulamalı Sınavlar Yönergesi · Dönem Notu Ağırlığı: Yazılı %50 · Dinleme %25 · Konuşma %25. Takip soruları yalnızca öğretmen içindir.',{accent:'17665D',tint:'EDF4F3'});
  body+=sectionBanner('1. ANALİTİK DEĞERLENDİRME ÖLÇEĞİ (100 PUAN)','',{tint:'EDF4F3',accent:'17665D'});
  body+=styledTable(
   ['Ölçüt','Açıklama','Tam','Kısmi','Geliş.','Puan'],
   rubric.map(r=>[{text:r[0],bold:true},r[1],{text:String(r[2]),align:'center'},{text:String(r[3]),align:'center'},{text:String(r[4]),align:'center'},{text:'___',align:'center',bold:true}]),
   [1900,4400,850,850,900,1100],
   {headerFill:'17665D'}
  );
  body+=sectionBanner('2. KARTLARA GÖRE TAKİP SORULARI (YALNIZCA ÖĞRETMEN)','',{tint:'EDF4F3',accent:'17665D'});
  body+=cardBox(exam.tasks.map((task,i)=>wPara(`Kart ${String.fromCharCode(65+i)} (${task.title}): ${task.follow}`,{size:19,bold:true,color:'172D46',after:55})).join(''),{fill:'F7FAFA',border:'B2C2CA'});
  body+=sectionBanner('3. ÖĞRENCİ GÖZLEM VE PUAN KAYIT FORMU','___ / 100',{tint:'EDF4F3',accent:'17665D'});
  body+=styledTable(
   ['No','Öğrenci Adı Soyadı','Kart','Puan (100)','Güçlü Yön / Geri Bildirim'],
   Array.from({length:12},(_,i)=>[{text:String(i+1),align:'center'},'','','','']),
   [700,3200,900,1300,3900],
   {headerFill:'17665D'}
  );
 }
 return packStyledDocx(body);
}

export async function buildSpeakingZipBundle(exam,identity={},{scale=2.2}={}){
 const files={};
 const docs=[
  ['tasks','01-Gorev-Kartlari'],
  ['brief','02-Ogrenci-Yonergesi-ve-Olcek'],
  ['teacher','03-Ogretmen-Degerlendirme-Paketi']
 ];
 for(const [doc,base] of docs){
  const pages=speakingPages(exam,identity,doc,scale);
  const pdfBlob=speakingPdf(pages);
  files[`${base}.pdf`]=new Uint8Array(await pdfBlob.arrayBuffer());
  const docxBlob=buildSpeakingDocx(exam,identity,doc);
  files[`${base}.docx`]=new Uint8Array(await docxBlob.arrayBuffer());
 }
 const csvBlob=buildGradeMergeCsv({grade:exam.grade,term:exam.term,examNo:1},identity);
 files['04-Not-Birlestirme-Cizelgesi-50-25-25.csv']=new Uint8Array(await csvBlob.arrayBuffer());
 return buildZipArchive(files);
}
