/* Diji-Medu school theme publications. On-demand printable compositions; no AI requests or student data. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DMTeacherThemePack=api;})(globalThis,root=>{
'use strict';
const BASE='theme-pack/', YEAR='2026–2027';
const SECTIONS=[['cover','Kapak'],['words','Görselli kelime sözlüğü'],['glossary','Ek kelime ve ifadeler'],['phrases','Günlük konuşma kalıpları'],['grammar','Dil bilgisi ve örnekler'],['reading','Okuma-anlama'],['practice','Pekiştirme soruları'],['skills','Dinleme, konuşma ve yazma'],['key','Cevap anahtarı']];
const REFERENCE={cover:[1],words:[2,3],glossary:[4],phrases:[5],grammar:[6,7,8,9],reading:[10],practice:[11,12],skills:[13],key:[14]};
const COLORS=['#eee5ff','#e5f7ec','#fde7ac','#e0f1ff','#ffe4da'],INKS=['#6541b8','#087a71','#9b5a00','#207bb8','#bd4b31'];
const PURPLE='#6541b8',INK='#202747',MUTED='#52627b',CREAM='#fffcf3',WHITE='#ffffff',GREEN='#087a71';
const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
const identity=v=>clean(v).normalize('NFKC').toLocaleLowerCase('en');
const complete=v=>v&&!/\.{2,}|…|___/.test(v);
const uniq=(list,key)=>{const set=new Set();return list.filter(row=>{const k=key(row);if(!k||set.has(k))return false;set.add(k);return true;});};
function isReference(t){return t?.grade===5&&t?.unit===4&&t?.edition==='illustrated-reference';}
function themeCatalog(data){
 if(data?.version!==1||!Array.isArray(data.themes))throw Error('Tema kataloğu okunamadı.');
 const seen=new Set();
 return data.themes.filter(t=>{
  const id=t.grade+':'+t.unit;
  if(!Number.isInteger(t.grade)||t.grade<2||t.grade>8||!Number.isInteger(t.unit)||t.unit<1||t.unit>10||!t.title||!Array.isArray(t.words)||!Array.isArray(t.examples)||seen.has(id))return false;
  seen.add(id);return true;
 }).sort((a,b)=>a.grade-b.grade||a.unit-b.unit);
}
function selection(theme,limit=50){
 const valid=uniq(theme.words.map(w=>({...w,en:clean(w.en),tr:clean(w.tr)})).filter(w=>complete(w.en)&&complete(w.tr)),w=>identity(w.en)+'|'+identity(w.tr));
 const words=valid.filter(w=>w.type==='word'&&!/[.!?]$/.test(w.en));
 const phrases=uniq([...theme.examples,...valid.filter(w=>w.type!=='word'||/[.!?]$/.test(w.en))].filter(w=>complete(w.en)&&complete(w.tr)),w=>identity(w.en)+'|'+identity(w.tr));
 const byEn=new Map();for(const w of words){const k=identity(w.en);if(!byEn.has(k))byEn.set(k,new Set());byEn.get(k).add(identity(w.tr));}
 const unique=words.filter(w=>byEn.get(identity(w.en)).size===1);
 return {words:words.slice(0,limit===0?words.length:limit),wordTotal:words.length,glossary:valid.filter(w=>w.type==='word'&&!/[.!?]$/.test(w.en)),phrases,practice:unique};
}
function questions(theme,data,count){
 let q=[],pool=data.practice;
 // Stable alternation of translations; no ambiguous distractors or generated wrong answers.
 for(let i=0;i<Math.min(count,pool.length);i++){
  const w=pool[i],reverse=i%2===1;q.push({prompt:(reverse?w.tr:w.en)+(reverse?'  →  İngilizcesi':'  →  Türkçesi'),answer:reverse?w.en:w.tr});
 }
 // Include theme-specific sentence comprehension as a separate skills section.
 return q;
}
function referencePages(selected){return SECTIONS.filter(([id])=>selected.has(id)&&id!=='key').flatMap(([id])=>REFERENCE[id]);}
function keyEnabled(s){return ['reading','practice','skills'].some(id=>s.has(id));}
function documentName(t){return 'Diji-Medu-'+t.grade+'-Sinif-'+String(t.unit).padStart(2,'0')+'-'+t.title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/-$/,'')+'.pdf';}
function compose({theme,selected,data,images=new Map(),paper='color',questionCount=16,customKey=null},factory){
 const measure=factory(),pages=[],sections=[],pt=72/25.4,W=210,H=297,L=10,R=200,span=R-L,base=theme.grade<=4?3.65:3.4;
 let p,y,part;
 const color=paper==='mono'?['#f5f5f5','#f7f7f7','#efefef','#f4f4f4','#f0f0f0']:COLORS;
 const hues=paper==='mono'?Array(5).fill('#343434'):INKS;
 const accent=paper==='mono'?'#333333':PURPLE;
 const wrap=(s,w,size=base,style='normal')=>{measure.setFont('WorksheetNoto',style).setFontSize(size*pt);return measure.splitTextToSize(clean(s),w);};
 function text(value,x,y,size=base,style='normal',col=INK){p.push({type:'text',value:String(value),x,y,size,style,color:paper==='mono'?'#222222':col});}
 // White title text is kept white in both versions.
 function white(value,x,y,size=base,style='bold'){p.push({type:'text',value:String(value),x,y,size,style,color:WHITE});}
 function box(x,y,width,height,fill,stroke){p.push({type:'rect',x,y,width,height,fill,stroke});}
 function line(x,y,x2,y2=y,col='#b8c1ce'){p.push({type:'line',x,y,x2,y2,color:paper==='mono'?'#888888':col});}
 function centered(s,x,y,w,size=base,style='normal',col=INK){measure.setFont('WorksheetNoto',style).setFontSize(size*pt);text(s,x+(w-measure.getTextWidth(s))/2,y,size,style,col);}
 function newPage(id,title,sub){
  part=id;p=[];pages.push(p);sections.push(id);
  box(0,0,W,H,paper==='mono'?WHITE:CREAM);box(0,0,W,20,accent);
  white('diji-medu',L,12,7.1);white('ENGLISH',55,12,3.7);
  white(theme.grade+'. SINIF  •  '+(theme.source==='2018'?'ÜNİTE ':'TEMA ')+theme.unit,R-55,12,3.6);
  text(SECTIONS.find(([k])=>k===id)?.[1]?.toLocaleUpperCase('tr')||'DİJİ-MEDU ENGLISH',L,28,3.3,'bold',GREEN);
  const titleLines=wrap(title,span,6.1,'bold');titleLines.forEach((v,i)=>text(v,L,39+i*7,6.1,'bold'));
  y=43+(titleLines.length-1)*7;
  if(sub){for(const v of wrap(sub,span,3.55,'bold')){text(v,L,y+4,3.55,'bold',MUTED);y+=5;} }
  y+=4;
 }
 function ensure(h,title,sub){if(y+h>280){newPage(part,title,sub||'Devam');}}
 function para(s,x,yy,w,size=base,style='normal',col=INK,lead=size+1.6){
  for(const row of wrap(s,w,size,style)){text(row,x,yy,size,style,col);yy+=lead;}return yy;
 }
 function img(media,x,yy,w,h){if(!media)return;const scale=Math.min(w/media.width,h/media.height),iw=media.width*scale,ih=media.height*scale;p.push({type:'image',value:media.value,x:x+(w-iw)/2,y:yy+(h-ih)/2,width:iw,height:ih});}
 function band(s,hue=accent){box(L,y,span,9,hue);white(s,L+3,y+6,3.6,'bold');y+=12;}
 function card(en,tr,i,title,sub){
  const a=wrap(en,span-16,4.2,'bold'),b=wrap(tr,span-16,3.7),h=9+a.length*5.5+b.length*4.9;
  ensure(h+3,title,sub);box(L,y,span,h,color[i%5]);text(String(i+1).padStart(2,'0'),L+3,y+6,3.4,'bold',hues[i%5]);
  let yy=y+6;a.forEach(v=>{text(v,L+13,yy,4.2,'bold');yy+=5.5;});b.forEach(v=>{text(v,L+13,yy,3.7,'normal',MUTED);yy+=4.9;});y+=h+3;
 }
 const phrasePairs=uniq(data.phrases,w=>identity(w.en)+'|'+identity(w.tr));
 const readPairs=theme.examples.slice(0,5),qs=questions(theme,data,questionCount);
 if(selected.has('cover')){
  newPage('cover',theme.title.toLocaleUpperCase('en'),YEAR+'  •  '+theme.grade+'. sınıf · '+theme.unit+'. '+(theme.source==='2018'?'ünite':'tema'));
  box(L,y,span,29,color[1]);para(theme.goal,L+5,y+8,span-10,4.5,'bold');y+=35;
  const hero=[...images.values()].slice(0,6);
  if(hero.length){
   const cols=3,cell=(span-6)/3;for(let i=0;i<hero.length;i++){const col=i%cols,row=Math.floor(i/cols),x=L+col*(cell+3),yy=y+row*53;box(x,yy,cell,50,color[(i+2)%5]);box(x+3,yy+3,cell-6,44,WHITE);img(hero[i],x+4,yy+4,cell-8,42);}
   y+=Math.ceil(hero.length/3)*53+5;
  }
  band('Bu temada öğreneceklerimiz');para(theme.grammar,L+3,y+5,span-6,4.05,'bold');y+=35;
  box(L,y,span,25,color[0]);para('Kelimeleri keşfet  •  Kalıpları kullan  •  Anla, konuş ve yaz',L+4,y+9,span-8,4.2,'bold');y+=30;
  text(theme.source==='2018'?'2018 öğretim programı':'Türkiye Yüzyılı Maarif Modeli',L,y+3,3.4,'bold',MUTED);
 }
 if(selected.has('words')){
  newPage('words','Picture Dictionary','İngilizce–Türkçe  •  '+data.words.length+' kelime ve ifade');
  const cols=theme.grade<=4?4:5,gap=2.5,w=(span-gap*(cols-1))/cols;
  for(let start=0;start<data.words.length;start+=cols){
   const group=data.words.slice(start,start+cols),measurements=group.map(word=>[wrap(word.en,w-4,3.25,'bold'),wrap(word.tr,w-4,3,'normal')]);
   const h=28+Math.max(...measurements.map(([a,b])=>a.length*4.25+b.length*4))+3;
   ensure(h+gap,'Picture Dictionary','Devam');
   group.forEach((word,j)=>{
    const x=L+j*(w+gap),idx=start+j,tint=color[idx%5],media=images.get(identity(word.en)+'|'+identity(word.tr));
    box(x,y,w,h,tint);box(x+2,y+2,w-4,23,WHITE);img(media,x+3,y+3,w-6,21);
    if(!media){centered('ABC',x,y+15,w,5.3,'bold',hues[idx%5]);}
    box(x+2,y+2,8,5,hues[idx%5]);white(String(idx+1),x+3,y+5.5,2.8);
    let yy=y+29;for(const row of measurements[j][0]){centered(row,x,yy,w,3.25,'bold');yy+=4.25;}
    for(const row of measurements[j][1]){centered(row,x,yy,w,3,'normal',MUTED);yy+=4;}
   });y+=h+gap;
  }
  if(images.size<data.words.length){ensure(10,'Picture Dictionary','Devam');para('ABC: bu ifade için doğrulanmış görsel bulunmadığından yazılı kart kullanıldı.',L,y+5,span,3.1,'normal',MUTED);}
 }
 if(selected.has('glossary')){
  newPage('glossary','Word Bank','Temaya ait kelime havuzu  •  '+data.glossary.length+' madde');
  const rows=data.glossary;for(let i=0;i<rows.length;i++){
   const word=rows[i],a=wrap(word.en,span*.48-7,3.65,'bold'),b=wrap(word.tr,span*.48-7,3.6),h=4+Math.max(a.length,b.length)*5;
   ensure(h,'Word Bank','Devam');box(L,y,span,h,color[i%5]);
   a.forEach((v,j)=>text(v,L+3,y+5+j*5,3.65,'bold'));b.forEach((v,j)=>text(v,L+span/2+3,y+5+j*5,3.6));y+=h+1;
  }
 }
 if(selected.has('phrases')){
  newPage('phrases','Useful Phrases','Gündelik iletişimde kullanabileceğin İngilizce–Türkçe örnekler');
  phrasePairs.forEach((w,i)=>card(w.en,w.tr,i,'Useful Phrases'));
 }
 if(selected.has('grammar')){
  newPage('grammar','Grammar Lab','Temanın hedef yapıları ve örnek kullanımları');
  for(const rule of theme.grammar.split(/\.\s+(?=[A-ZİŞÇÖĞ])/).filter(Boolean)){
   const a=wrap(rule,span-10,4.25,'bold'),h=8+a.length*6;
   ensure(h+3,'Grammar Lab');box(L,y,span,h,color[0]);a.forEach((v,i)=>text(v,L+5,y+7+i*6,4.25,'bold'));y+=h+4;
  }
  band('Örnekler  /  Study the examples',hues[1]);theme.examples.forEach((e,i)=>card(e.en,e.tr,i,'Grammar Lab'));
  ensure(25,'Grammar Lab');box(L,y,span,23,color[2]);para('Kelimeleri değiştirerek yeni bir örnek oluştur. Özne, yardımcı fiil ve fiil biçimini kontrol et.',L+4,y+7,span-8,4,'bold');y+=27;
 }
 if(selected.has('reading')){
  newPage('reading','Read & Understand','Kısa tema ifadelerini oku ve anlamlarını eşleştir.');
  band('A. Read the sentences',hues[0]);readPairs.forEach((e,i)=>{
   const a=wrap((i+1)+'. '+e.en,span-8,4.1,'bold'),h=6+a.length*6;ensure(h+2,'Read & Understand');box(L,y,span,h,color[i%5]);a.forEach((v,j)=>text(v,L+4,y+6+j*6,4.1,'bold'));y+=h+3;
  });
  ensure(22,'Read & Understand');band('B. Match each meaning to a sentence',hues[1]);
  const rotated=[...readPairs.slice(1),...readPairs.slice(0,1)];rotated.forEach((e,i)=>{
   const a=wrap(String.fromCharCode(65+i)+') '+e.tr,span-25,3.9,'bold'),h=6+a.length*5.5;ensure(h,'Read & Understand');a.forEach((v,j)=>text(v,L+2,y+5+j*5.5,3.9,'bold'));line(R-17,y+h-3,R-1);y+=h+2;
  });
 }
 if(selected.has('practice')){
  newPage('practice','Theme Challenge','Kelimelerin karşılıklarını yaz  •  '+qs.length+' soru');
  qs.forEach((q,i)=>{
   const a=wrap((i+1)+'. '+q.prompt,span-8,4,'bold'),h=13+a.length*5.4;ensure(h+2,'Theme Challenge');box(L,y,span,h,color[i%5]);a.forEach((v,j)=>text(v,L+4,y+6+j*5.4,4,'bold'));line(L+4,y+h-4,R-4);y+=h+2;
  });
 }
 if(selected.has('skills')){
  newPage('skills','Listen, Speak & Write','Dinleme • Sözlü iletişim • Yazılı anlatım');
  band('A. Listen & write',hues[3]);para('Öğretmen okur. Duyduğun dört İngilizce kelimeyi veya ifadeyi yaz.',L,y+4,span,3.9,'bold');y+=12;
  for(let i=1;i<=4;i++){text(i+'.',L,y+5,4,'bold');line(L+8,y+7,R);y+=12;}
  ensure(25,'Listen, Speak & Write');band('B. Speak with a partner',hues[1]);y=para(theme.task,L,y+5,span,4.1,'bold')+5;
  for(const e of theme.examples.slice(0,2)){const a=wrap(e.en,span-8,4.1,'bold'),h=8+a.length*5.5;ensure(h,'Listen, Speak & Write');box(L,y,span,h,color[1]);a.forEach((v,j)=>text(v,L+4,y+6+j*5.5,4.1,'bold'));y+=h+3;}
  ensure(60,'Listen, Speak & Write');band('C. Write your own sentences',hues[0]);y=para(theme.task+'  Öğrendiklerinden '+(theme.grade<=3?'iki':'dört')+' cümle yaz.',L,y+4,span,3.9,'bold')+6;
  for(let i=0;i<(theme.grade<=3?3:5);i++){line(L,y+7,R);y+=10;}
 }
 if(customKey){
  newPage('key','Answer Key','Öğretmen nüshası • yalnızca seçilen etkinliklerin cevapları');
  customKey.forEach((a,i)=>{const rows=wrap(a,span-10,3.9,'bold'),h=8+rows.length*5.5;ensure(h+3,'Answer Key');box(L,y,span,h,color[i%5]);rows.forEach((v,j)=>text(v,L+5,y+6+j*5.5,3.9,'bold'));y+=h+4;});
 }else if(selected.has('key')&&keyEnabled(selected)){
  newPage('key','Answer Key','Öğretmen nüshası  •  yalnızca seçilen etkinliklerin cevapları');
  if(selected.has('reading')){band('Read & Understand',hues[1]);const answers=readPairs.map((_,i)=>(i+1)+'-'+String.fromCharCode(65+(i-1+readPairs.length)%readPairs.length));y=para(answers.join('    '),L,y+6,span,4.15,'bold')+10;}
  if(selected.has('practice')){ensure(20,'Answer Key');band('Theme Challenge',hues[0]);qs.forEach((q,i)=>{const a=wrap((i+1)+'. '+q.answer,span-4,3.9,'bold'),h=5+a.length*5.5;ensure(h,'Answer Key');a.forEach((v,j)=>text(v,L+2,y+5+j*5.5,3.9,'bold'));y+=h;});}
  if(selected.has('skills')){
   ensure(35,'Answer Key');band('Dinleme metni (öğretmen okur)',hues[3]);
   for(const w of data.practice.slice(0,4)){ensure(12,'Answer Key');y=para(w.en,L+3,y+5,span-6,4.1,'bold')+2;}
   ensure(35,'Answer Key');band('Konuşma ve yazma değerlendirmesi',hues[1]);y=para('Anlamlı iletişim, temaya uygun kelimeler ve anlaşılır dil kullanımı. Her ölçüt 0–2 puan. Farklı doğru öğrenci cevapları kabul edilir.',L,y+5,span,3.7)+4;
  }
 }
 // Sources and provenance on each page; no unverified claim of complete official book coverage.
 pages.forEach((items,i)=>{
  p=items;line(L,284,R,284);const source=theme.source==='2018'?'2018 İngilizce Programı':'TYMM İngilizce Programı';
  text('DIJI-MEDU ENGLISH  •  '+source+'  •  '+YEAR,L,290,2.8,'bold',MUTED);text(String(i+1).padStart(2,'0'),R-6,290,3.4,'bold',accent);
 });
 return {title:theme.grade+'. Sınıf · '+theme.title,pages,pageSections:sections.map(section=>({section})),blob:()=>toBlob(pages,factory)};
}
function toBlob(pages,factory){
 if(!pages.length)throw Error('İçerik seçilmedi.');
 const pdf=factory(),pt=72/25.4;
 pages.forEach((items,i)=>{
  if(i)pdf.addPage();
  for(const item of items){
   if(item.type==='rect'){pdf.setFillColor(item.fill||WHITE);if(item.stroke){pdf.setDrawColor(item.stroke);pdf.roundedRect(item.x,item.y,item.width,item.height,1.5,1.5,'FD');}else pdf.roundedRect(item.x,item.y,item.width,item.height,1.5,1.5,'F');}
   else if(item.type==='line')pdf.setDrawColor(item.color||'#999999').setLineWidth(.2).line(item.x,item.y,item.x2,item.y2);
   else if(item.type==='image')pdf.addImage(item.value,'JPEG',item.x,item.y,item.width,item.height);
   else pdf.setTextColor(item.color||INK).setFont('WorksheetNoto',item.style||'normal').setFontSize(item.size*pt).text(item.value,item.x,item.y);
  }
 });
 return pdf.output('blob');
}
function refKey(selected,factory,theme){
 const fake={...theme,examples:[]};
 const answers=[];
 if(selected.has('reading'))answers.push('READ & ANSWER: 1. At home. 2. A salad. 3. Grandpa. 4. Grandpa’s. 5. Yes, Deniz is.');
 if(selected.has('practice'))answers.push('PRACTICE 01: A: 1-c, 2-a, 3-e, 4-b, 5-d. B: 1. is riding, 2. am taking, 3. are having, 4. isn’t cooking, 5. Is / playing, 6. are organising. C: 1. go, 2. is playing, 3. cooks, 4. are camping, 5. isn’t washing, 6. read.','PRACTICE 02: D: 1. isn’t he, 2. are they, 3. aren’t you, 4. is she, 5. aren’t we. E: 1. my, 2. hers, 3. their, 4. ours, 5. your. F: 1. It is mine. 2. They are hers. 3. It is ours. 4. They are yours.');
 if(selected.has('skills'))answers.push('LISTENING SCRIPT: Hi, I’m Ece. I usually play basketball on Saturdays, but today I am visiting a museum with my family. My brother is taking photographs of the beautiful paintings. My father is looking at an old bicycle, and my mother is reading about the museum. We are having a great time!','Listening: 1. T, 2. T, 3. T, 4. F. Konuşma ve yazma: açık uçlu, anlamlı öğrenci cevaplarını kabul edin.');
 return compose({theme:fake,selected:new Set(),data:{words:[],glossary:[],phrases:[],practice:[]},customKey:answers},factory).pages;
}
let catalogPromise,libPromise;
function loadCatalog(){return catalogPromise??=fetch(BASE+'catalog-v1.json',{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error('Tema kataloğu yüklenemedi.');return r.json();}).then(themeCatalog).catch(e=>{catalogPromise=null;throw e;});}
async function pdfLib(){
 if(root.PDFLib)return root.PDFLib;
 libPromise??=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/pdf-lib-1.17.1.min.js';s.onload=()=>root.PDFLib?ok(root.PDFLib):fail(Error('PDF sayfa aracı yüklenemedi.'));s.onerror=()=>{s.remove();fail(Error('PDF sayfa aracı yüklenemedi.'));};document.head.append(s);}).catch(e=>{libPromise=null;throw e;});
 return libPromise;
}
async function referenceLayout(theme,selected,factory){
 const ids=referencePages(selected),key=selected.has('key')&&keyEnabled(selected),all=SECTIONS.every(([id])=>selected.has(id));
 const fullKey=key&&['reading','practice','skills'].every(id=>selected.has(id));
 if(fullKey)ids.push(14);
 const pages=ids.map(n=>[{type:'image',value:BASE+'family-life/page-'+String(n).padStart(2,'0')+'.jpg',x:0,y:0,width:210,height:297}]);
 const pageSections=ids.map(n=>({section:SECTIONS.find(([k])=>REFERENCE[k].includes(n))?.[0]}));
 const extra=key&&!fullKey?refKey(selected,factory,theme):[];
 pages.push(...extra);pageSections.push(...extra.map(()=>({section:'key'})));
 return {title:theme.grade+'. Sınıf · '+theme.title,pages,pageSections,async blob(){
  const res=await fetch(BASE+'family-life/book.pdf',{signal:AbortSignal.timeout(25000)});if(!res.ok)throw Error('Yayın PDF’si yüklenemedi.');
  if(all)return res.blob();
  const {PDFDocument}=await pdfLib(),source=await PDFDocument.load(await res.arrayBuffer()),target=await PDFDocument.create();
  for(const page of await target.copyPages(source,ids.map(n=>n-1)))target.addPage(page);
  if(extra.length){const additional=await PDFDocument.load(await toBlob(extra,factory).arrayBuffer());for(const page of await target.copyPages(additional,additional.getPageIndices()))target.addPage(page);}
  return new Blob([await target.save()],{type:'application/pdf'});
 }};
}
async function findImages(words,signal,onProgress,max=150){
 const result=new Map(),resolver=root.DMWordImagePool;
 if(!resolver?.resolve)return result;
 const used=new Set(),eligible=words.slice(0,max);
 for(let i=0;i<eligible.length;i+=6){
  signal.throwIfAborted();
  const batch=await Promise.all(eligible.slice(i,i+6).map(async word=>{
   try{const src=await resolver.resolve(word.en,word.tr,256);if(!src)return null;
    const image=await root.DMTeacherWorksheet.openImage(src,signal);return {key:identity(word.en)+'|'+identity(word.tr),src,media:root.DMTeacherWorksheet.printableImage(image)};
   }catch{signal.throwIfAborted();return null;}
  }));
  for(const w of batch)if(w&&!used.has(w.src)){result.set(w.key,w.media);used.add(w.src);}
  onProgress?.(Math.min(i+6,eligible.length),eligible.length,result.size);
 }
 return result;
}
function mount(rootEl,{isOwner,onBack}){
 let disposed=false,catalog=[],grade=5,unit=4,selected=new Set(SECTIONS.map(([id])=>id)),limit=50,questionCount=16,paper='color',loading=true,notice='',view='setup',layout=null,page=0,op=null,request=null;
 const valid=()=>!disposed&&isOwner();
 const current=()=>catalog.find(t=>t.grade===grade&&t.unit===unit);
 const el=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!=null)n.textContent=label;return n;};
 const button=(label,action,cls='')=>{const b=el('button',cls,label);b.type='button';b.onclick=()=>{if(valid())action();};return b;};
 function options(list,value,fn){const box=el('div','dm-ws-choices dm-theme-choices');for(const [id,title] of list){const b=button(title,()=>{fn(id);render();});b.setAttribute('aria-pressed',String(id===value));b.disabled=loading;box.append(b);}return box;}
 function syncSelected(id,on){on?selected.add(id):selected.delete(id);if(!keyEnabled(selected))selected.delete('key');}
 function setGrade(n){grade=n;unit=catalog.find(t=>t.grade===n)?.unit||1;notice='';}
 async function init(){loading=true;render();try{catalog=await loadCatalog();if(!current())setGrade(catalog[0]?.grade||5);}catch(e){notice=e.message;}finally{loading=false;if(valid())render();}}
 async function generate(){
  const theme=current();if(!theme||loading||!selected.size)return;
  const chosen=new Set(selected);if(!keyEnabled(chosen))chosen.delete('key');if(!chosen.size)return;
  request=new AbortController();const my=request;loading=true;notice='';render();
  try{
   const factory=await root.DMTeacherWorksheetPDF.engine();my.signal.throwIfAborted();
   if(isReference(theme)&&paper==='color')layout=await referenceLayout(theme,chosen,factory);
   else{
    const data=selection(theme,limit);let images=new Map();
    if(chosen.has('words')||chosen.has('cover')){
     images=await findImages(chosen.has('words')?data.words:data.words.slice(0,6),my.signal,(n,total,found)=>{const s=rootEl.querySelector('[data-theme-status]');if(s)s.textContent='Görseller eşleştiriliyor: '+n+'/'+total+' · '+found+' doğrulandı';});
    }
    my.signal.throwIfAborted();layout=compose({theme,selected:chosen,data,images,paper,questionCount},factory);
   }
   if(!layout.pages.length)throw Error('Seçilen içerik için sayfa bulunamadı.');
   if(valid()&&!my.signal.aborted){view='preview';page=0;notice='';}
  }catch(e){if(!my.signal.aborted)notice=e.message||'Föy hazırlanamadı.';}
  finally{if(request===my){request=null;loading=false;if(valid())render();}}
 }
 async function download(){
  if(!layout||loading)return;loading=true;notice='PDF hazırlanıyor…';render();
  try{const file=await layout.blob();if(valid())await root.DMTeacherWorksheet.exportBlob(file,documentName(current()),valid);notice='PDF hazır.';}catch(e){notice=e.message||'PDF kaydedilemedi.';}finally{loading=false;if(valid())render();}
 }
 function render(){
  if(!valid())return;
  const section=el('section','dm-worksheet dm-theme-pack');section.dataset.view=view;
  const head=el('header','dm-ws-head'),back=button('‹',()=>{if(loading&&view==='setup'){request?.abort();dispose();onBack();return;}if(view==='preview'){view='setup';notice='';render();}else{dispose();onBack();}},'dm-ws-back');back.setAttribute('aria-label','Geri');
  const title=el('div','dm-page-heading');title.append(el('h1','','Görselli Tema Föyü'),el('p','','Diji-Medu English • '+YEAR+' • 2–8. sınıf'));head.append(back,title);
  const content=el('div','dm-ws-content'),footer=el('footer','dm-ws-footer'),status=el('p','dm-ws-status',notice||(loading?'Hazırlanıyor…':''));status.dataset.themeStatus='';status.setAttribute('role','status');
  if(view==='preview'){
   const viewer=el('div','dm-ws-viewer'),viewport=el('div','dm-ws-viewport'),pager=el('div','dm-ws-pager');
   viewport.append(root.DMTeacherWorksheetPDF.pageElement(layout.pages[page],layout.title+' · '+(page+1)));
   const prev=button('‹',()=>{page--;render();}),next=button('›',()=>{page++;render();});prev.disabled=page===0;next.disabled=page===layout.pages.length-1;prev.setAttribute('aria-label','Önceki sayfa');next.setAttribute('aria-label','Sonraki sayfa');pager.append(prev,el('span','',(page+1)+' / '+layout.pages.length),next);viewer.append(viewport,pager);
   root.DMTeacherWorksheet.addFullScreen(pager,layout,page,k=>{page=k;render();});
   content.append(el('p','dm-theme-preview-title',layout.title+' · '+(SECTIONS.find(([id])=>id===layout.pageSections[page]?.section)?.[1]||'')),viewer,status);
   const save=button('PDF’yi İndir',()=>void download(),'dm-ws-primary');save.disabled=loading;footer.append(save,button('İçeriği Düzenle',()=>{view='setup';notice='';render();},'dm-ws-secondary'));
  }else{
   const grid=el('div','dm-theme-grid'),left=el('section','dm-page-card dm-theme-card'),right=el('section','dm-page-card dm-theme-card');
   left.append(el('h2','','1. Sınıf ve tema'),options([2,3,4,5,6,7,8].map(g=>[g,g+'. sınıf']),grade,setGrade));
   const list=catalog.filter(t=>t.grade===grade),heading=el('p','dm-page-label',grade===4||grade===7||grade===8?'Ünite seç':'Tema seç');left.append(heading);
   const select=el('select','dm-theme-mobile');select.setAttribute('aria-label','Tema veya ünite');for(const t of list){const o=el('option','',t.unit+'. '+t.title);o.value=t.unit;o.selected=t.unit===unit;select.append(o);}select.disabled=loading;select.onchange=()=>{unit=Number(select.value);notice='';render();};left.append(select);
   const units=el('div','dm-theme-units');for(const t of list){const b=button(t.unit+'. '+t.title,()=>{unit=t.unit;notice='';render();});b.setAttribute('aria-pressed',String(t.unit===unit));b.disabled=loading;units.append(b);}left.append(units);
   const theme=current();if(theme){const summary=el('div','dm-theme-source');summary.append(el('strong','',isReference(theme)?'Özgün illüstrasyonlu hazır yayın':'Tema içerik bankası'),el('p','',theme.goal),el('small','',theme.source==='2018'?'2018 programı · '+YEAR:'Türkiye Yüzyılı Maarif Modeli · '+YEAR));left.append(summary);}
   right.append(el('h2','','2. PDF içeriğini seç'));
   const toggle=el('div','dm-theme-presets');toggle.append(button('Tümünü seç',()=>{selected=new Set(SECTIONS.map(([id])=>id));render();}),button('Temel özet',()=>{selected=new Set(['cover','words','phrases','grammar']);render();}));right.append(toggle);
   const checks=el('div','dm-theme-sections');for(const [id,name] of SECTIONS){const label=el('label','dm-page-choice'),input=el('input');input.type='checkbox';input.checked=selected.has(id);input.disabled=loading||(id==='key'&&!keyEnabled(selected));input.id='dm-theme-'+id;input.onchange=()=>{syncSelected(id,input.checked);render();rootEl.querySelector('#dm-theme-'+id)?.focus({preventScroll:true});};label.append(input,el('span','',name));checks.append(label);}right.append(checks);
   if(theme&&isReference(theme)&&paper==='color')right.append(el('p','dm-theme-hint','14 sayfalık onaylı illüstrasyonlu Family Life yayını. Seçtiğin bölümler orijinal PDF kalitesiyle birleştirilir.'));
   else{right.append(el('p','dm-page-label','Görsel sözlük boyutu'),options([[25,'25 kelime'],[50,'50 kelime'],[0,'Tüm kelimeler']],limit,v=>limit=v),el('p','dm-page-label','Pekiştirme sorusu'),options([[8,'8'],[16,'16'],[24,'24']],questionCount,v=>questionCount=v),el('p','dm-theme-hint','Temaya özel içerik bankası ve eşleşen görseller kullanılır. Bu sürüm banka temelli föydür; özel yayın tasarımı ayrıca hazırlanır. Görseli olmayan ifadeler yazılı kart olarak kalır.'));}
   right.append(el('p','dm-page-label','Baskı düzeni'),options([['color','Renkli'],['mono','Az mürekkep']],paper,v=>paper=v));
   grid.append(left,right);content.append(grid,status);if(!catalog.length&&!loading)content.append(button('Kataloğu yeniden yükle',()=>void init()));
   const gen=button('Föyü Oluştur',()=>void generate(),'dm-ws-primary');gen.disabled=loading||!theme||!selected.size||(selected.size===1&&selected.has('key'));footer.append(el('p','dm-page-summary',theme?theme.title+' · '+selected.size+' bölüm':'Sınıf ve tema seç'),gen);
  }
  section.append(head,content,footer);const previous=rootEl.querySelector('.dm-ws-content')?.scrollTop||0;rootEl.replaceChildren(section);if(view==='setup')content.scrollTop=previous;
 }
 function dispose(){disposed=true;request?.abort();rootEl.replaceChildren();}
 void init();return dispose;
}
return {mount,themeCatalog,selection,compose,referencePages,keyEnabled,documentName,questions,isReference,SECTIONS,referenceLayout};
});
