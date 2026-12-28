const speakingTag=(task,j)=>task.edited?'Düzenlendi · Kazanımı kontrol edin':task.mapping?.promptCodes?.[j]?'Konuşma kazanımı · '+task.mapping.promptCodes[j]:'';
import {speakingScene} from './exam-speaking-art.mjs?v=3';
import {rubric,quickScores} from './exam-speaking-data.mjs?v=4';
import {encodeJpegPdf} from './exam-rich-pdf.mjs?v=30';
import {docHeader,noticeBox,sectionBanner,cardBox,styledTable,para as wPara,packStyledDocx} from './exam-docx-styled.mjs?v=1';
import {buildZipArchive,buildGradeMergeCsv} from './exam-listening-pdf.mjs?v=30';
import {EXAM_FOOTER_TEXT} from './exam-rich-brand.mjs?v=24';
const W=595.28,H=841.89,M=36,CW=W-M*2;
const ink='#172d46', muted='#476273', accent='#17665d',line='#b2c2ca',pale='#edf4f3',white='#ffffff';
const modeName=m=>m==='prepared'?'Hazırlıklı konuşma':'Hazırlıksız konuşma';
const timeLabel=n=>n%60===0?n/60+' dk':Math.floor(n/60)+' dk '+n%60+' sn';
const englishDescriptors=[
  ['Sustains an exchange independently with relevant responses.','Usually responds appropriately; occasional support is needed.','Responses are brief; frequent support is needed.'],
  ['Speaks at an appropriate pace without disrupting meaning.','Pauses occur but the basic message remains understandable.','Frequent pauses noticeably interrupt communication.'],
  ['Ideas are clear, logically ordered and connected.','Basic sequence is clear; some links are weak.','Connections between ideas are difficult to follow.'],
  ['Intelligible sounds, stress and intonation support meaning.','Mostly intelligible; occasional listener effort is needed.','Frequent sound problems make understanding difficult.'],
  ['Uses varied, relevant thematic vocabulary.','Basic vocabulary is sufficient; some repetition or minor errors.','Limited vocabulary makes expression difficult.'],
  ['Uses appropriate structures to communicate meaning clearly.','Simple structures communicate meaning; recurring errors may occur.','Errors in structures sometimes obscure meaning.']
 ];
export const documents=['tasks','brief','teacher','scores'];
export function speakingPages(exam,identity={},kind='tasks',scale=2.5){
 if(!documents.includes(kind))throw Error('Belge türü geçersiz.');
 const output=[];let c,ctx,y;
 const prepared=exam.mode==='prepared',quick=!prepared&&exam.scale==='quick',en=exam.language==='en';
 const L=(tr,eng)=>en?eng:tr;
 const modeLabel=L(modeName(exam.mode),prepared?'Prepared speaking':'Unprepared speaking');
 const programmeLabel=L(exam.programme,[8,12].includes(exam.grade)?'2018 English curriculum':'Türkiye Century Education Model');
 const duration=L(timeLabel(exam.seconds),Math.floor(exam.seconds/60)+' min'+(exam.seconds%60?' '+exam.seconds%60+' sec':''));
 const descriptor=(r,i)=>en?englishDescriptors[i]:r.slice(5);
 const criterion=r=>en?r[1]:r[0];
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
 function start(label,title,subtitle='',student=false){
  c=document.createElement('canvas');c.width=Math.round(W*scale);c.height=Math.round(H*scale);
  ctx=c.getContext('2d');ctx.scale(c.width/W,c.height/H);ctx.fillStyle=white;ctx.fillRect(0,0,W,H);
  rect(M,28,34,34,accent,null);text('DM',M+5,38,14,true,white);
  text('DijiMedu  /  ENGLISH',M+44,32,12,true,accent);
  text('2026–2027  •  '+((student||en)?'Grade '+exam.grade+'  •  Term '+exam.term+'  •  '+(prepared?'Prepared speaking':'Unprepared speaking'):exam.grade+'. Sınıf  •  '+exam.term+'. Dönem  •  '+modeLabel),M+44,50,10,false,muted);
  rule(M,72,W-M,accent);
  text(label.toLocaleUpperCase(student||en?'en':'tr'),M,86,10,true,accent);
  y=106+para(title,M,106,CW,23,true);
  if(subtitle)y+=para(subtitle,M,y+3,CW,11,false,muted)+6;
  if(identity.school)y+=para(String(identity.school).slice(0,65),M,y+3,CW,11,true)+3;
  if(identity.author)y+=para(((student||en)?'Teacher: ':'Öğretmen: ')+String(identity.author).slice(0,48),M,y+2,CW,10,false,muted)+3;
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
  start('Speaking task • Card '+letter,task.title,exam.theme+'  /  '+(exam.grade<=8?'Lower secondary':'Upper secondary'),true);
  p('Name: _____________________   Class: ______   No: ______',11,false);
  info(['PLANNING',prepared?'Before the exam':'1 minute'],['SPEAKING TIME',(exam.seconds/60)+' min']);
  p(task.context,14,true);
  if(exam.visual){
   heading('Use the visual clues');
   const n=task.visual.length,w=(CW-(n-1)*9)/n;
   const cells=task.visual.map(v=>{const j=v.indexOf(': ');return j<0?[v,'']:[v.slice(0,j),v.slice(j+1).trim()]});
   const numeric=cells.every(([,v])=>/^\d+(?: votes)?$/.test(v));
   const sequenced=cells.every(([a])=>/^(?:day [123]|\d{2}:\d{2}|morning|noon|afternoon|evening|before|during|after)$/i.test(a));
   if(numeric){
    const max=Math.max(...cells.map(([,v])=>parseInt(v,10)),1),heights=cells.map(([a])=>Math.max(35,wrap(a,120,11,true).length*15+7)),h=heights.reduce((a,b)=>a+b,0)+27;rect(M,y,CW,h,pale);
    let yy=y+12;cells.forEach(([a,b],j)=>{const num=parseInt(b,10);para(a,M+12,yy+2,120,11,true);rect(M+145,yy,CW-195,21,white,null);rect(M+145,yy,(CW-195)*num/max,21,accent,null);text(String(num),W-M-35,yy+4,12,true);yy+=heights[j]});
    y+=h+17;
   }else{
    const picH=exam.grade<=8?96:76,head=sequenced?21:0;
    const maxH=Math.max(...cells.map(([a,b])=>wrap(a,w-20,13,true).length*17+wrap(b,w-20,11).length*15));
    const h=Math.max(picH+55,maxH+picH+head+17);
    cells.forEach(([a,b],j)=>{const x=M+(w+9)*j;rect(x,y,w,h,white);if(sequenced){rect(x,y,w,19,accent,null);text('STEP '+(j+1),x+8,y+4,10,true,white);}
     speakingScene(ctx,task.visual[j],x+5,y+head+5,w-10,picH,exam.grade);
     const height=para(a,x+10,y+head+picH+10,w-20,13,true);para(b,x+10,y+head+picH+10+height,w-20,11);
    });y+=h+17;
   }
  }else{heading('Use these details');for(const cell of task.visual)p('• '+cell,11)}
  heading(prepared?'Plan your talk':'Let’s talk!');
  task.prompts.forEach((prompt,j)=>{
   if(prepared){rect(M,y,82,21,accent,null);text(['START','DEVELOP','FINISH'][j],M+7,y+5,10,true,white);y+=Math.max(25,para(prompt,M+94,y+1,CW-94,exam.grade<=6?14:13))+12;}
   else{rect(M,y,21,21,accent,null);text(String(j+1),M+7,y+4,12,true,white);y+=Math.max(25,para(prompt,M+32,y+1,CW-32,exam.grade<=6?16:14))+13;}
   text(speakingTag(task,j),M+(prepared?94:32),y-14,8.5,false,accent);
  });
  rule(M,y,W-M);y+=13;
  p(prepared?'Plan with key words, not a full script. Speak in your own words and answer a follow-up question.':'Think for one minute. Speak in your own words and answer your teacher’s follow-up question.',11,false,muted);
  p('Take your time. It’s OK to pause and think. Do your best!',12,true,accent);
  p('One card per student  •  Total speaking performance: 100 points',10,true,muted);
  finish('Speaking card '+letter);
  c.setAttribute('aria-label',task.title+' — '+task.context+' '+task.visual.join('. ')+'. '+task.prompts.join('. '));
 }
 function briefing(){
  start(L('Öğrenciye önceden verilir','Share with students in advance'),L('Konuşma sınavı yönergesi','Speaking exam guidelines'),programmeLabel);
  info([L('KONU','TOPIC'),prepared?L('Önceden paylaşılır','Shared in advance'):L('Sınav anında açıklanır','Given during the exam')],[L('KONUŞMA','SPEAKING'),duration]);
  heading(L('Sınav nasıl uygulanacak?',"How will the exam work?"));
  const list=prepared?[
   L('Öğretmenin belirlediği görev kartını, tarih ve süreyi önceden öğren.',"Learn your assigned task, date and speaking time in advance."),
   L('Ders notlarını ve benzer bir örneği incele. Gerekiyorsa bilgini kısa bir araştırmayla doğrula.',"Review your class notes and a model. If needed, check facts through brief research."),
   L('Konuşmanı giriş, gelişme ve sonuç olarak anahtar kelimelerle planla. Tam metni ezberleme veya okuma.',"Plan an introduction, development and conclusion with key words. Do not memorise or read a script."),
   L('Kendi ifadelerinle konuş; süreyi kullan ve öğretmenin takip sorusunu yanıtla.',"Speak in your own words, use the time and answer the teacher’s follow-up.")
  ]:[
   L('Ölçütleri, sınav tarihini ve süreyi önceden incele. Asıl görev kartı sınav anında verilir.',"Review the criteria, date and duration in advance. The actual task is given during the exam."),
   L('Kartı aldığında düşüncelerini sırala; 1 dakika hazırlan.',"When you receive the card, take one minute to organise your thoughts."),
   L('Kendi ifadelerinle yaklaşık '+duration+' konuş. Temaya uygun örnek ver.','Speak in your own words for about '+duration+'. Give a relevant example.'),
   L('Öğretmenin takip sorusunu yanıtla. Sınavdan sonra geri bildirim al.',"Answer the teacher’s follow-up. Receive feedback after the exam.")
  ];
  list.forEach((s,i)=>p((i+1)+'. '+s,12));
  heading(prepared?L('Konuşma planım (yalnızca anahtar kelimeler)',"My speaking plan (key words only)"):L('Sınav öncesi hazırlık',"Before the exam"));
  if(prepared){
   for(const s of [L('Introduction — konu ve ana fikir',"Introduction — topic and main idea"),L('Development — 2–3 ayrıntı / örnek',"Development — 2–3 details / examples"),L('Conclusion — son düşünce',"Conclusion — final thought"),'Useful words / expressions','Possible follow-up question']){text(s,M,y,11,true);y+=17;rule(M,y+14,W-M);y+=27}
  }else{
   p(L('Konuşma alıştırmalarında düşüncelerini sıraya koymayı, temaya uygun kelimeleri kullanmayı ve takip sorularına yanıt vermeyi dene. Sınavın asıl konusu önceden açıklanmaz.',"Practise organising your ideas, using relevant vocabulary and responding to questions. The actual topic is not announced in advance."),12);
   notes(L('Sınav tarihi / öğretmen duyurusu',"Exam date / teacher announcement"),2);
  }
  finish(L('Öğrenci yönergesi',"Student guidelines"));
 }
 function scoringRubric(){
  start(L('100 puan • Değerlendirme',"100 points • Assessment"),L('Konuşma değerlendirme ölçeği',"Speaking assessment rubric"),quick?L('Hızlı dereceleme ölçeği (hazırlıksız)',"Quick rating scale (unprepared)"):L('Analitik dereceli puanlama anahtarı',"Analytic scoring rubric"));
  p(quick?L('Her ölçüt için performansa uygun tek puan seçilir. Beş seçenek giderek artan başarı düzeyini gösterir.',"Select one score per criterion. The five choices represent increasing levels of performance."):L('Her ölçüt ayrı değerlendirilir; gözlenen performansı en iyi yansıtan tek düzeyin puanı kaydedilir.',"Assess each criterion separately and record the score that best matches the observed performance."),11);
  if(quick){
   const widths=[128,220,CW-348],headers=[L('Ölçüt',"Criterion"),L('Beklenen performans',"Expected performance"),L('Puan seçenekleri',"Score options")];
   let x=M;headers.forEach((a,i)=>{rect(x,y,widths[i],29,accent,null);text(a,x+6,y+8,10,true,white);x+=widths[i]});y+=29;
   rubric.forEach((r,i)=>{
    const vals=[criterion(r),descriptor(r,i)[0],quickScores[i].join(' / ')];
    const h=Math.max(55,...vals.map((v,j)=>wrap(v,widths[j]-12,11,j===0).length*15+12));
    let x=M;vals.forEach((v,j)=>{rect(x,y,widths[j],h,i%2?pale:white);para(v,x+6,y+7,widths[j]-12,11,j===0);x+=widths[j]});y+=h;
   });
  }else{
   const widths=[106,(CW-106)/3,(CW-106)/3,(CW-106)/3],headers=[L('Ölçüt',"Criterion"),L('3 • Yetkin',"3 • Proficient"),L('2 • Gelişiyor',"2 • Developing"),L('1 • Başlangıç',"1 • Beginning")];
   let x=M;headers.forEach((a,i)=>{rect(x,y,widths[i],29,accent,null);text(a,x+6,y+8,10,true,white);x+=widths[i]});y+=29;
   rubric.forEach((r,i)=>{
    const vals=[criterion(r)+'\n/'+r[2],...descriptor(r,i).map((v,j)=>r[j+2]+L(' puan',' points')+'\n'+v)];
    const h=Math.max(65,...vals.map((v,j)=>wrap(v,widths[j]-12,10,j===0).length*14+10));
    let x=M;vals.forEach((v,j)=>{rect(x,y,widths[j],h,i%2?pale:white);para(v,x+6,y+7,widths[j]-12,10,j===0);x+=widths[j]});y+=h;
   });
  }
  y+=12;p(L('Toplam en yüksek puan: 100  •  Anlaşılır konuşma esastır; ana dili aksanı beklenmez.',"Maximum total score: 100. Intelligibility matters; a native-speaker accent is not expected."),11,true);
  p(L('Kaynak: MEB ÖDSGM, Guide to the Administration of Speaking Examinations, 24.12.2026 duyurusu; Tablo 3 / 7. Açıklamalar DijiMedu tarafından Türkçeye uyarlanmıştır.',"Source: MEB ÖDSGM, Guide to the Administration of Speaking Examinations, 24 December 2026, Tables 3 / 7. DijiMedu adapted the descriptions."),9,false,muted);
  finish(L('Değerlendirme ölçeği',"Assessment rubric"));
 }
 function teacherPlan(){
  start(L('Öğretmen için',"Teacher copy"),L('Uygulama planı',"Administration plan"),exam.theme+' / '+programmeLabel);
  heading(L('Sınavı planla',"Plan the exam"));
  p(L('Dönem boyunca sınıf mevcuduna göre uygun bir takvim oluşturun. Tarih, süre, uygulama biçimi, değerlendirme ölçütleri ve geri bildirim sürecini öğrencilere önceden açıklayın.',"Schedule the exam according to class size. Announce the date, duration, procedure, criteria and feedback in advance."),11);
  p(prepared?L('Görevi ve öğrenci konuşma planını önceden paylaşın, anahtar kelimelerle hazırlanmasını ve kendi sözleriyle sunmasını destekleyin.',"Share the task and planning sheet before the exam; support preparation with key words and speaking in the student’s own words."):L('Yönerge ve ölçeği önceden paylaşın; görev kartı sınav günü verilir. Her öğrenciye bir dakika düşünme ve aynı konuşma süresini tanıyın.',"Share the guidelines and rubric in advance; give the card on exam day. Allow one minute of planning and equal speaking time."),11);
  heading(L('Görev hedefleri',"Task objectives"));
  p(L('Aşağıdaki gözlenebilir görev hedefleri, seçilen temaya göre hazırlanmıştır. Zümre planında işlenen alt temaları ve ilgili konuşma kazanımlarını sınavdan önce kontrol edin.',"The following objectives are based on the selected theme. Check the subthemes taught and speaking outcomes in your department plan."),10,false,muted);
  exam.tasks.forEach((t,i)=>p('Card '+String.fromCharCode(65+i)+' — '+t.title+' ('+t.id+')',12,true,accent));
  p(L('Sonraki sayfalarda her soru için kazanım ve kitap kapsamı bulunur.','The following pages map each prompt to curriculum outcomes and textbook scope.'),11,false,muted);
  heading(L('Uygulama süreci',"Procedure"));
  p(L('1. Görevi ve süreyi açıkla.  2. Konuşma ve takip sorusunu dinle.  3. Altı ölçütü ayrı puanla.  4. Güçlü yönü ve geliştirme hedefini belirle.  5. Kısa destek etkinliğinden sonra aynı ölçütle ilerlemeyi kontrol et.',"1. Explain the task and time.  2. Listen to the talk and follow-up.  3. Score the six criteria.  4. Identify a strength and an improvement goal.  5. Review progress after a support activity."),11);
  notes(L('Takvim / kazanım bağlantısı / zümre notu',"Schedule / outcomes / department notes"),2);
  finish(L('Uygulama planı',"Administration plan"));
 }
 function mappingPage(task,i){
  const mapping=task.mapping,book=mapping.book;
  start(L('Yalnızca öğretmen','Teacher only'),L('Kazanım ve kitap eşleştirmesi','Curriculum and textbook mapping'),'Card '+String.fromCharCode(65+i)+' — '+task.title+' ('+task.id+')');
  if(task.edited)p(L('Öğretmen tarafından düzenlendi. Aşağıdaki kaynaklar başlangıç kartına aittir; yeni soruların eşleşmesini doğrulayın.','Teacher-edited. The sources relate to the original card; verify the revised questions.'),11,true,accent);
  heading(L('Alt tema / resmî program','Subtheme / official curriculum'));p(mapping.subtheme,11);
  if(mapping.planningCode)p(mapping.planningCode+' — '+L('Hazırlık ve içeriği düzenleme (süreç bağlantısı; ayrı puan değildir).','Planning and organising content (process link, not a separate score).'),10,true);
  task.prompts.forEach((v,j)=>{p((j+1)+'. '+v,11,true);p(mapping.promptCodes[j]+' — '+L('Konuşma hedefi','Speaking outcome'),10,false,accent)});
  p(L('Takip sorusu: ','Follow-up: ')+task.follow,11,true);
  p(mapping.followCode+' — '+L('Sözlü iletişim','Spoken communication'),10,false,accent);p(mapping.source,8,false,muted);
  heading(L('Ders kitabı','Textbook'));p(book.title+' — '+book.chapter+(book.range?' • '+L('s. ','pp. ')+book.range:''),11,true);
  if(book.alternative)p(book.alternative.title+' • '+L('s. ','pp. ')+book.alternative.range,10);
  p(book.status==='chapter-index'?L('Tema / ünite dizini eşleşti. Tek tek soru–sayfa içeriği ve baskı doğrulaması yapılmış sayılmaz; okutulan baskıyı kontrol edin.','Chapter index matched. Individual question-to-page content and edition verification are not claimed; check the edition in use.'):L('Güncel kitap baskısı ve sayfa dizini doğrulanmadı. Eski ünite kitapları yeni temaya eşleştirilmedi.','Current edition and page index not verified. Older unit books are not mapped to the new theme.'),10,false,muted);
  if(book.source)p(book.source,8,false,muted);
  p(L('DijiMedu özgün görev kartı; resmî MEB soru örneği değildir.','Original DijiMedu task; not a released MEB exam question.'),9,false,muted);
  finish(L('Kazanım eşleştirmesi','Outcome mapping'));
 }
 function scoreForm(){
  start(L('Öğretmen için',"Teacher copy"),L('Bireysel puan kayıt formu',"Individual score record"),exam.theme+'  /  '+modeLabel);
  field(L('Öğrenci adı',"Student name"));field(L('Sınıf / No',"Class / ID"));field(L('Tarih / Kart',"Date / Card"));
  const widths=[(CW-187),123,64],head=[L('Ölçüt',"Criterion"),L('Seçilebilecek puan',"Score options"),L('Puan',"Score")];
  let x=M;head.forEach((v,j)=>{rect(x,y,widths[j],28,accent,null);text(v,x+7,y+8,10,true,white);x+=widths[j]});y+=28;
  rubric.forEach((r,i)=>{
   const vals=[criterion(r)+'  / '+r[2],(quick?quickScores[i]:r.slice(2,5)).join('  /  '),''];
   let x=M;vals.forEach((v,j)=>{rect(x,y,widths[j],35,i%2?pale:white);text(v,x+7,y+11,11,j===0);x+=widths[j]});y+=35;
  });
  rect(M,y,CW-64,32,pale);rect(W-M-64,y,64,32,white);text(L('TOPLAM PUAN / 100',"TOTAL SCORE / 100"),M+7,y+10,12,true);y+=46;
  heading(L('Kartlara göre takip sorusu',"Follow-up questions by card"));
  exam.tasks.forEach((task,i)=>p(L('Kart ',"Card ")+String.fromCharCode(65+i)+': '+task.follow,11,true));
  p(L('Takip sorusunu aynı ölçütlerle bütüncül değerlendir. Tek bir ezber yanıt arama.',"Assess the follow-up using the same criteria. Do not expect one memorised answer."),10,false,muted);
  notes(L('Performans hakkında kısa gözlem',"Brief performance notes"),2);
  finish(L('Puan kayıt formu',"Score record"));
 }
 function checklist(){
  start(L('Öğretmen için',"Teacher copy"),L('Gözlem ve geri bildirim',"Observation and feedback"),exam.theme);
  p(L('Adı / No: ________________________   Tarih: __________  Kart: ____',"Name / ID: ________________________   Date: __________  Card: ____"),10);
  const items=[
   L('Görev ve tema ile ilgili konuştu.',"Spoke about the task and theme."), L('Ön bilgisinden yararlandı.',"Drew on prior knowledge."),
   L('Doğru ve ilgili ayrıntılar verdi.',"Gave accurate and relevant details."),L('Bir örnek veya gerekçe sundu.',"Gave an example or reason."),
   L('Temaya uygun sözcükleri kullandı.',"Used relevant vocabulary."),L('Uygun dil yapılarını kullandı.',"Used appropriate language structures."),
   L('Düşüncelerini mantıklı sıraya koydu.',"Organised ideas logically."),L('Mesajını anlaşılır ifade etti.',"Expressed the message clearly."),
   L('Gerektiğinde destekleyici materyal/beden dili kullandı.',"Used materials or body language where appropriate."),L('Uygun hız ve akıcılıkla konuştu.',"Spoke at an appropriate pace and with fluency."),
   L('Anlaşılır sesletim, vurgu ve tonlama kullandı.',"Used intelligible pronunciation, stress and intonation."),L('Kendi sözleriyle konuştu.',"Spoke in their own words."),
   L('Ayrılan süreyi etkili kullandı.',"Used the allocated time effectively."),L('Takip sorusuna ilgili yanıt verdi.',"Responded relevantly to the follow-up.")
  ];
  const widths=[CW-124,62,62];let x=M;
  [L('Gözlenecek davranış',"Observable behaviour"),L('Gözlendi',"Observed"),L('Gözlenmedi',"Not observed")].forEach((v,i)=>{rect(x,y,widths[i],25,accent,null);text(v,x+4,y+8,9,true,white);x+=widths[i]});y+=25;
  items.forEach((v,i)=>{
   const h=Math.max(19,wrap(v,widths[0]-10,10).length*14+5);rect(M,y,widths[0],h,i%2?pale:white);para(v,M+5,y+3,widths[0]-10,10);
   for(let j=0;j<2;j++){const x=M+widths[0]+62*j;rect(x,y,62,h,white);rect(x+26,y+5,9,9,white,muted)}y+=h;
  });
  y+=13;notes(L('Güçlü yön',"Strength"),1);notes(L('Geliştirilecek ölçüt ve somut öneri',"Criterion to improve and specific suggestion"),1);notes(L('Destek etkinliği / yeniden değerlendirme tarihi',"Support activity / reassessment date"),1);
  p(L('Gelişimi aynı ölçütle yeniden kontrol edin. Gözlem formu tek başına notlandırma aracı değildir.',"Review progress using the same criteria. This form is not a standalone scoring instrument."),10,false,muted);
  finish(L('Gözlem / geri bildirim',"Observation / feedback"));
 }
 if(kind==='tasks'){exam.tasks.forEach(taskPage);}
 if(kind==='brief'){briefing();scoringRubric();}
 if(kind==='teacher'){teacherPlan();exam.tasks.forEach(mappingPage);scoringRubric();scoreForm();checklist();}
 if(kind==='scores'){scoringRubric();scoreForm();checklist();}
 return output;
}
export function speakingPdf(canvases){
 return encodeJpegPdf(canvases.map(c=>({width:c.width,height:c.height,bytes:Uint8Array.from(atob(c.toDataURL('image/jpeg',.91).split(',')[1]),x=>x.charCodeAt(0))})));
}

export function buildSpeakingDocx(exam,identity={},kind='tasks'){
 if(!documents.includes(kind))throw Error('Belge türü geçersiz.');
 const en=exam.language==='en',prepared=exam.mode==='prepared',quick=!prepared&&exam.scale==='quick',L=(tr,eng)=>en?eng:tr;
 const mode=L(modeName(exam.mode),prepared?'Prepared speaking':'Unprepared speaking');
 const duration=L(timeLabel(exam.seconds),Math.floor(exam.seconds/60)+' min'+(exam.seconds%60?' '+exam.seconds%60+' sec':''));
 const titles={tasks:'SPEAKING TASK CARDS',brief:L('ÖĞRENCİ YÖNERGESİ VE ÖLÇEK','STUDENT GUIDELINES AND RUBRIC'),teacher:L('ÖĞRETMEN DEĞERLENDİRME PAKETİ','TEACHER ASSESSMENT PACK'),scores:L('PUANLAMA FORMLARI','SCORING FORMS')};
 const englishHeader=kind==='tasks'||en;
 const title=(englishHeader?'GRADE '+exam.grade:exam.grade+'. SINIF')+' · '+titles[kind];
 const subtitle='2026–2027 · '+(englishHeader?'Term ':'Dönem ')+exam.term+' · '+exam.theme+' · '+(kind==='tasks'?(prepared?'Prepared speaking':'Unprepared speaking'):mode)+' ('+(kind==='tasks'?Math.floor(exam.seconds/60)+' min'+(exam.seconds%60?' '+exam.seconds%60+' sec':''):duration)+')';
 let body=englishHeader?[wPara(title,{size:28,bold:true,color:'172D46',after:40}),wPara(subtitle,{size:20,bold:true,color:'17665D',after:70}),wPara(identity.school||'School: ...................................................................',{size:20,after:40}),...(identity.author?[wPara('Teacher: '+identity.author,{size:19,after:50})]:[])].join(''):docHeader({title,subtitle,school:identity.school,author:identity.author,accent:'17665D'});
 const opts={tint:'EDF4F3',accent:'17665D'};
 const banner=(title,tag='')=>{body+=sectionBanner(title,tag,opts)};
 const paragraph=(v,bold=false)=>{body+=wPara(v,{size:20,bold,color:'172D46',after:65})};
 function rubricDoc(){
  banner(L('KONUŞMA DEĞERLENDİRME ÖLÇEĞİ','SPEAKING RUBRIC'),L('100 puan','100 points'));
  if(quick){
   body+=styledTable([L('Ölçüt','Criterion'),L('Beklenen performans','Expected performance'),L('Puan seçenekleri','Score options')],rubric.map((r,i)=>[{text:en?r[1]:r[0],bold:true},(en?englishDescriptors[i]:r.slice(5))[0],quickScores[i].join(' / ')]),[2100,5200,2700],{headerFill:'17665D'});
  }else body+=styledTable([L('Ölçüt','Criterion'),L('3 Yetkin','3 Proficient'),L('2 Gelişiyor','2 Developing'),L('1 Başlangıç','1 Beginning')],rubric.map((r,i)=>[{text:en?r[1]:r[0],bold:true},...(en?englishDescriptors[i]:r.slice(5)).map((v,j)=>r[j+2]+L(' puan: ',' points: ')+v)]),[1900,2700,2700,2700],{headerFill:'17665D'});
  paragraph(L('Toplam: 100. Kaynak: MEB ÖDSGM 24.12.2026, Tablo 3 / 7. Açıklamalar DijiMedu uyarlamasıdır.','Total: 100. Source: MEB ÖDSGM 24 December 2026, Tables 3 / 7. DijiMedu adapted the descriptors.'),true);
 }
 function scoreDoc(){
  banner(L('BİREYSEL PUAN KAYIT FORMU','INDIVIDUAL SCORE RECORD'),'___ / 100');
  paragraph(L('Öğrenci / Sınıf / No / Tarih / Kart: _________________________','Student / class / ID / date / card: _________________________'));
  body+=styledTable([L('Ölçüt','Criterion'),L('Puan seçenekleri','Score options'),L('Puan','Score')],rubric.map((r,i)=>[{text:en?r[1]:r[0],bold:true},(quick?quickScores[i]:r.slice(2,5)).join(' / '),'_____']),[4200,3600,2200],{headerFill:'17665D'});
  paragraph(L('Takip soruları — yalnızca öğretmen','Follow-up questions — teacher only'),true);
  exam.tasks.forEach((t,i)=>paragraph('Card '+String.fromCharCode(65+i)+': '+t.follow));
  paragraph(L('Güçlü yön: __________________________','Strength: __________________________'));
  paragraph(L('Geliştirme hedefi ve öneri: __________________________','Improvement goal and suggestion: __________________________'));
  paragraph(L('Destek etkinliği / yeniden değerlendirme: __________________','Support activity / reassessment: __________________'));
  banner(L('SINIF PUAN KAYIT FORMU','CLASS SCORE RECORD'));
  body+=styledTable([L('No','ID'),L('Öğrenci Adı Soyadı','Student name'),L('Kart','Card'),L('Puan (100)','Score (100)'),L('Geri bildirim','Feedback')],Array.from({length:12},(_,i)=>[{text:String(i+1),align:'center'},'','','','']),[700,3200,900,1300,3900],{headerFill:'17665D'});
 }
 if(kind==='tasks'){
  exam.tasks.forEach((task,i)=>{
   banner('CARD '+String.fromCharCode(65+i)+' — '+task.title,prepared?'Prepare before the exam':'1 minute planning');
   const inner=[wPara(task.context,{size:20,bold:true,color:'172D46',after:70}),...task.visual.map(v=>wPara('• '+v,{size:19,color:'202F38',after:45})),wPara(prepared?'Plan your talk:':'Let’s talk!',{size:19,bold:true,color:'17665D',before:60,after:50}),...task.prompts.map((q,j)=>wPara((prepared?['START','DEVELOP','FINISH'][j]:j+1)+'. '+q+'\n'+speakingTag(task,j),{size:20,color:'172D46',after:45}))].join('');
   body+=cardBox(inner,{fill:'F7FAFA',border:'B2C2CA'});
  });
 }else if(kind==='brief'){
  body+=noticeBox(prepared?L('Konu ve ölçütler önceden paylaşılır. Anahtar sözcüklerle hazırlan; kendi sözlerinle konuş.','The task and rubric are shared ahead of time. Prepare with key words; speak in your own words.'):L('Görev kartı sınav anında verilir. Bir dakika düşün; kendi sözlerinle konuş.','The task is given during the exam. Think for one minute and speak in your own words.'),opts);
  rubricDoc();
 }else{
  if(kind==='teacher'){
   body+=noticeBox(L('Takip soruları yalnızca öğretmen içindir. Yazılı %50 · Dinleme %25 · Konuşma %25.','Follow-up questions are teacher-only. Written 50% · Listening 25% · Speaking 25%.'),opts);
   exam.tasks.forEach((t,i)=>{
    banner(L('KAZANIM VE KİTAP EŞLEŞTİRMESİ','OUTCOME AND TEXTBOOK MAPPING'),'Card '+String.fromCharCode(65+i));
    const m=t.mapping,b=m.book;
    paragraph(t.title+' · '+t.id,true);paragraph(m.subtheme);if(t.edited)paragraph(L('Düzenlenmiş kart: kaynaklar eski göreve aittir; yeni eşleşme doğrulanmalıdır.','Edited card: the sources relate to the original task; verify the new mapping.'),true);
    if(m.planningCode)paragraph(m.planningCode+' — '+L('Hazırlık ve düzenleme (süreç bağlantısı)','Planning and organisation (process link)'));
    t.prompts.forEach((q,j)=>paragraph(q+' — '+m.promptCodes[j]));paragraph(t.follow+' — '+m.followCode);paragraph(m.source);
    paragraph(b.title+' — '+b.chapter+(b.range?' · '+b.range:''),true);
    if(b.alternative)paragraph(b.alternative.title+' · '+b.alternative.range);
    paragraph(b.status==='chapter-index'?L('Tema dizini eşleşti; tek tek soru-sayfa ve baskı kontrolü bekliyor.','Chapter index matched; individual question-page and edition checks pending.'):L('Güncel kitap sayfaları doğrulanamadı.','Current book pages are not verified.'));
    if(b.source)paragraph(b.source);
   });
  }
  rubricDoc();scoreDoc();
 }
 return packStyledDocx(body);
}

export async function buildSpeakingZipBundle(exam,identity={},{scale=2.2}={}){
 const files={};
 const docs=[
  ['tasks','01-Gorev-Kartlari'],
  ['brief','02-Ogrenci-Yonergesi-ve-Olcek'],
  ['teacher','03-Ogretmen-Degerlendirme-Paketi'],
  ['scores','05-Puanlama-Formlari']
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

