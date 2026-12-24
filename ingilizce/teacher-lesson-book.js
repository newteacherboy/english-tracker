/* Local, printable lesson books from existing Ders Çalış content. */
(()=>{
'use strict';
const levels=['A1','A2','B1','B2'],categories={grammar:'Dil Bilgisi',vocab:'Kelime Bilgisi',comm:'İletişim',pron:'Telaffuz'};
const parts=[['lesson','Konu anlatımı'],['rules','Kurallar ve tablolar'],['examples','Örnek cümleler'],['test','Konu sonu testleri'],['key','Cevap anahtarı']];
const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
function array(v){if(typeof v==='string')v=JSON.parse(v||'[]');if(!Array.isArray(v))throw Error('Ders içeriği okunamadı.');return v;}
function explanation(markup){
 const doc=new DOMParser().parseFromString(String(markup||''),'text/html');
 for(const n of doc.querySelectorAll('script,style,iframe,object,embed,svg,video,audio,template,link,meta'))n.remove();
 const blocks=[];
 function walk(n){
  if(n.nodeType===3){const text=clean(n.nodeValue);if(text)blocks.push({kind:'paragraph',text});return;}
  if(n.nodeType!==1)return;
  const tag=n.tagName;
  if(tag==='TABLE'){const rows=Array.from(n.querySelectorAll('tr')).map(r=>Array.from(r.cells).map(c=>clean(c.textContent))).filter(r=>r.length);if(rows.length)blocks.push({kind:'table',rows});return;}
  if(/^H[1-6]$/.test(tag)){const text=clean(n.textContent);if(text)blocks.push({kind:'heading',text});return;}
  if(['P','LI','BLOCKQUOTE','PRE'].includes(tag)){const text=clean(n.textContent);if(text)blocks.push({kind:'paragraph',text:(tag==='LI'?'• ':'')+text});return;}
  for(const child of n.childNodes)walk(child);
 }
 for(const child of doc.body.childNodes)walk(child);
 return blocks;
}
function question(q,i){
 const kind=q.tip||'secim',prompt=clean(q.soru),hint=clean(q.tr);
 if(kind==='siralama'){
  const tokens=array(q.parcalar).map(clean).filter(Boolean),answer=clean(q.cevap)||tokens.join(' ');
  if(tokens.length<2||!answer)throw Error((i+1)+'. sıralama sorusu eksik.');
  const shuffled=[...tokens];for(let j=shuffled.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[shuffled[j],shuffled[k]]=[shuffled[k],shuffled[j]];}
  if(shuffled.every((v,j)=>v===tokens[j]))shuffled.push(shuffled.shift());
  return {kind,prompt:prompt||'Kelimeleri sırala.',hint,tokens:shuffled,answer,explanation:clean(q.aciklama)};
 }
 const choices=kind==='dogruyanlis'?['Doğru','Yanlış']:array(q.secenekler).map(clean);
 const correct=kind==='dogruyanlis'?(q.dogru===false||q.dogru==='false'?1:0):Number(q.dogru);
 if(!prompt||choices.length<2||choices.length>6||choices.some(x=>!x)||!Number.isInteger(correct)||correct<0||correct>=choices.length)throw Error((i+1)+'. test sorusu eksik.');
 return {kind,prompt,hint,choices,correct,answer:'ABCDEF'[correct]+') '+choices[correct],explanation:clean(q.aciklama)};
}
function normalize(topic,data,selected){
 return {...topic,blocks:selected.has('lesson')||selected.has('rules')?explanation(data.anlatimHTML):[],examples:selected.has('examples')?array(data.ornekler).map(e=>({en:clean(e.en),tr:clean(e.tr)})).filter(e=>e.en):[],questions:selected.has('test')||selected.has('key')?array(data.testJSON??data.test).map(question):[]};
}
const guides={
 grammar:['Kuralı keşfet','Örnek cümleler','Önce özneyi bul. Sonra cümlede kullanılan fiili ve varsa yardımcı fiili işaretle.'],
 vocab:['Sözcükleri tanı','Cümle içinde kullan','Türkçe anlamları kapat. Sözcükleri sesli oku ve her biriyle yeni bir cümle kur.'],
 comm:['İfadeleri öğren','Bir arkadaşınla canlandır','Önce konuşmayı sesli okuyun. Ardından rolleri değiştirip kendi yanıtlarınızı verin.'],
 pron:['Sesleri keşfet','Sesli oku ve karşılaştır','Örnekleri yavaşça söyle. Vurgulu heceleri işaretle ve sonra doğal hızında tekrar et.']
};
function wordRows(rows){
 if(!rows?.length)return [];
 const header=rows[0],en=header.findIndex(v=>/^(english|ingilizce|word|kelime|sözcük)$/i.test(v.toLocaleLowerCase('tr'))||/^english$/i.test(v));
 const tr=header.findIndex(v=>/^türkçe|^anlam/.test(v.toLocaleLowerCase('tr')));
 return en<0||tr<0?[]:rows.slice(1).filter(r=>r[en]&&r[tr]&&r[en].length<30&&r[tr].length<42).map(r=>[r[en],r[tr]]);
}
async function illustrate(t,signal){
 const resolver=window.DMWordImagePool;
 if(!resolver?.resolve)return;
 const words=t.blocks.flatMap(b=>wordRows(b.rows)).slice(0,12);
 const {openImage,printableImage}=window.DMTeacherWorksheet;
 t.cards=[];
 for(let i=0;i<words.length&&t.cards.length<6;i+=3){
  const results=await Promise.all(words.slice(i,i+3).map(async ([en,tr])=>{
   try{
    const src=await resolver.resolve(en,tr,256);
    if(src)return {en,tr,src,media:printableImage(await openImage(src,signal))};
   }catch{signal.throwIfAborted();}
  }));
  for(const item of results)if(item&&t.cards.length<6&&!t.cards.some(c=>c.src===item.src))t.cards.push(item);
 }
}
function compose({topics,level,category,selected,bilingual,compact,brandImage,materialIdentity},factory){
 const measure=factory(),pt=72/25.4,left=13,right=197,gap=8,cw=(right-left-gap)/2,pages=[],pageSections=[];
 const title=level+' · '+categories[category]+' Ders Anlatım Föyü';
 let size=compact?3.85:4.1;
 const themes={
  contents:{name:'İçindekiler',tag:'DERS KİTABI',ink:'#225e65',tint:'#edf7f6'},
  lesson:{name:'Konu Anlatımı',tag:'01  /  ÖĞREN',ink:'#a8323e',tint:'#fff0ed'},
  examples:{name:'Örnek Cümleler',tag:'02  /  İNCELE',ink:'#12695e',tint:'#eaf7f3'},
  test:{name:'Konu Sonu Testi',tag:'03  /  PEKİŞTİR',ink:'#50419c',tint:'#f2effb'},
  key:{name:'Cevap Anahtarı',tag:'04  /  KONTROL ET',ink:'#285c86',tint:'#eef5fa'}
 };
 let page,y,top,col,x,edge,mode='wide',section,topic='',continued=false;
 const bottom=273;
 function text(value,x,y,em=size,style='normal',color='#233044'){page.push({type:'text',value:String(value),x,y,size:em,style,color});}
 function line(x,y,x2,y2=y,color='#dce2e6'){page.push({type:'line',x,y,x2,y2,color});}
 function rect(x,y,width,height,fill,stroke){page.push({type:'rect',x,y,width,height,fill,stroke});}
 function wrap(v,width,em,style='normal'){measure.setFont('WorksheetNoto',style).setFontSize(em*pt);return measure.splitTextToSize(String(v),width);}
 function column(i){col=i;x=left+(mode==='columns'?i*(cw+gap):0);edge=mode==='columns'?x+cw:right;y=top;}
 function newPage(){
  page=[];pages.push(page);pageSections.push({section,topic,continued});
  text('DİJİ-MEDU     /     ENGLISH',left,12,3.5,'bold','#963a2c');
  const label=level+'    •    '+categories[category].toLocaleUpperCase('tr');
  wrap(label,184,3.5,'bold');text(label,right-measure.getTextWidth(label),12,3.5,'bold','#495d70');
  const name=topic+(section==='key'?' · Cevap Anahtarı':section==='contents'?' · İçindekiler':' · Ders Anlatım Föyü');
  const em=name.length>66?5.2:name.length>44?6:7;
  const rows=wrap(name,right-left,em,'bold');
  rows.forEach((row,i)=>text(row,left,24+i*(em+1.1),em,'bold','#202c42'));
  top=31+(rows.length-1)*(em+1.1);column(0);
  if(mode==='columns')line(left+cw+gap/2,top-4,left+cw+gap/2,bottom,'#e1e4e8');
 }
 function begin(kind,name,columns=false){section=kind;topic=name;mode=columns?'columns':'wide';continued=false;newPage();continued=true;}
 function advance(){if(mode==='columns'&&col===0)column(1);else newPage();}
 function ensure(h){if(h>bottom-top)throw Error('Bir içerik bloğu sayfaya sığmadı.');if(y+h>bottom)advance();}
 function para(v,em=size,style='normal',color='#233044',after=1.2){
  for(const row of wrap(v,edge-x,em,style)){ensure(em+.95);text(row,x,y+em,em,style,color);y+=em+.95;}y+=after;
 }
 let letter=0;
 function heading(v,reserve=12){
  const em=4.05,rows=wrap(v,edge-x-17,em,'bold'),h=rows.length*5+5;
  ensure(h+reserve+3);rect(x,y,edge-x,h,'#f2f5f8');
  text(letter<26?'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[letter]:String(letter+1),x+4,y+6.7,4.1,'bold','#963a2c');letter++;
  rows.forEach((row,i)=>text(row,x+13,y+6.7+i*5,em,'bold','#202c42'));y+=h+3;
 }
 function artwork(media,center,yy,limit){
  const k=Math.min(limit/media.width,limit/media.height),width=media.width*k,height=media.height*k;
  page.push({type:'image',value:media.value,x:center-width/2,y:yy+(limit-height)/2,width,height});
 }
 function showWords(cards){
  for(let i=0;i<cards.length;i+=3){
   const group=cards.slice(i,i+3),w=(edge-x)/group.length;
   const lines=group.map(c=>[wrap(c.en,w-4,4.5,'bold'),wrap(c.tr,w-4,3.7)]);
   const h=32+Math.max(...lines.map(([a,b])=>a.length*5.5+b.length*4.7));
   ensure(h);
   group.forEach((card,j)=>{
    const mid=x+w*(j+.5);artwork(card.media,mid,y,24);
    let yy=y+29;
    lines[j].forEach((part,k)=>{const em=k?3.7:4.5,style=k?'normal':'bold';wrap(' ',w,em,style);
     for(const row of part){text(row,mid-measure.getTextWidth(row)/2,yy,em,style,k?'#495d70':'#202c42');yy+=em+1;}
    });
   });
   y+=h;line(x,y-2,edge);
  }
 }
 function tip(){
  const lines=wrap(guides[category][2],edge-x-26,3.85),h=Math.max(22,11+lines.length*5);
  ensure(h);if(brandImage)artwork(brandImage,x+9,y,18);
  text('Papi’den ipucu',x+23,y+5,4,'bold','#066b6b');
  lines.forEach((v,i)=>text(v,x+23,y+11+i*5,3.85));y+=h;
 }
 function conversation(e){
  const split=v=>v.replace(/^—\s*/,'').split(/\s+—\s+/);
  const en=split(e.en),tr=split(e.tr);
  en.forEach((v,i)=>{
   const rightSide=i%2===1,xx=x+(rightSide?30:0),w=edge-x-30;
   const a=wrap(v,w-9,size+.2,'bold'),b=bilingual&&e.tr?(tr.length===en.length?wrap(tr[i],w-9,size-.15):i===0?wrap(e.tr,w-9,size-.15):[]):[];
   const h=5+a.length*(size+1.5)+b.length*(size+1);
   if(h>bottom-top){para(v);b.forEach(t=>para(t));return;}
   ensure(h+2);rect(xx,y,w,h,rightSide?'#f2f5f8':'#eaf6f5');let yy=y+2;
   for(const row of a){text(row,xx+4,yy+size+.2,size+.2,'bold');yy+=size+1.5;}
   for(const row of b){text(row,xx+4,yy+size,size-.15,'normal','#495d70');yy+=size+1;}
   y+=h+2;
  });
 }
 function example(e,i){
  const en=wrap(e.en,edge-x-15,size+.25,'bold'),tr=bilingual&&e.tr?wrap(e.tr,edge-x-15,size-.15,'normal'):[];
  const h=4+en.length*(size+1)+tr.length*(size+.75);
  if(h+2>bottom-top){para((i+1)+'. '+e.en,size+.25,'bold');if(tr.length)para(e.tr);return;}
  ensure(h+2);rect(x,y,edge-x,h,i%2===0?themes.examples.tint:'#f7f9fa');
  text(String(i+1).padStart(2,'0'),x+2,y+size+1.2,size-.15,'bold','#12695e');
  let yy=y+size+1.3;for(const row of en){text(row,x+12,yy,size+.25,'bold','#1d514d');yy+=size+1;}
  for(const row of tr){text(row,x+12,yy,size-.15,'normal','#4e5c69');yy+=size+.75;}y+=h+2;
 }
 function questionCard(q,i,measureOnly=false){
  const theme=themes.test,em=size-.1,w=edge-x-5;
  const prompt=wrap((i+1)+'. '+q.prompt,w,em+.3,'bold'),hint=bilingual&&q.hint?wrap(q.hint,w,em-.3):[];
  const opts=q.choices?.map((v,j)=>'ABCDEF'[j]+') '+v)||[];
  const columns=q.tokens?1:[4,3,2].find(n=>n<=opts.length&&opts.every(v=>wrap(v,w/n-3,em).length===1))||1;
  const body=q.tokens?wrap(q.tokens.join(' / '),w,em):columns>1?
   Array.from({length:Math.ceil(opts.length/columns)},(_,j)=>opts.slice(j*columns,(j+1)*columns)):
   opts.flatMap(v=>wrap(v,w,em));
  const h=4+prompt.length*(em+1.2)+hint.length*(em+.8)+body.length*(em+1)+(q.tokens?7:0);
  if(measureOnly)return h+2;
  if(h+2>bottom-top){
   para((i+1)+'. '+q.prompt,em+.3,'bold',theme.ink);
   if(bilingual&&q.hint)para(q.hint,em-.3);
   if(q.tokens){para(q.tokens.join(' / '),em);ensure(7);line(x,y+5,edge,y+5);y+=7;}
   else opts.forEach(v=>para(v,em,'normal','#233044',.4));
   return;
  }
  ensure(h+2);
  rect(x,y,edge-x,h,'#ffffff','#e1ddeb');
  let yy=y+2;
  for(const row of prompt){text(row,x+2.5,yy+em+.3,em+.3,'bold',theme.ink);yy+=em+1.2;}
  for(const row of hint){text(row,x+2.5,yy+em-.3,em-.3,'normal','#546270');yy+=em+.8;}
  for(const row of body){
   if(Array.isArray(row))row.forEach((v,j)=>text(v,x+2.5+j*w/columns,yy+em,em));
   else text(row,x+2.5,yy+em,em);
   yy+=em+1;
  }
  if(q.tokens)line(x+2.5,yy+4,edge-2.5,yy+4,'#9da9b7');
  y+=h+2;
 }
 function table(rows){
  for(const [i,row] of rows.entries()){
   if(!row.length)continue;
   const cell=(edge-x)/row.length;
   const content=row.map(v=>wrap(v,Math.max(2,cell-5),size-.25,i===0?'bold':'normal'));
   const h=Math.max(...content.map(c=>c.length))*(size+.8)+2.5;
   if(h>bottom-top){para(row.join(' | '));continue;}
   ensure(h);rect(x,y,edge-x,h,i===0?themes.lesson.ink:i%2?themes.lesson.tint:'#f8f9fa');
   for(let j=0;j<content.length;j++){
    if(j)line(x+j*cell,y,x+j*cell,y+h,i===0?'#ffffff':'#e2e5e8');
    for(let k=0;k<content[j].length;k++)text(content[j][k],x+j*cell+2.5,y+size+.4+k*(size+.8),size-.25,i===0?'bold':'normal',i===0?'#ffffff':'#233044');
   }
   y+=h;
  }y+=2;
 }
 // Try a readable font and both column modes before allowing a continuation page.
 // No question, translation, table row, or explanation is truncated.
 function fitSection(kind,name,preferredColumns,draw){
  const initial=pages.length;let best=null;
  const sizes=compact?[3.85,3.6,3.35,3.15]:[4.1,3.85,3.6,3.35,3.15];
  const modes=[preferredColumns,!preferredColumns];
  for(const em of sizes){
   for(const columns of modes){
    pages.length=initial;pageSections.length=initial;size=em;
    try{
     begin(kind,name,columns);draw();
     const result={pages:pages.slice(initial),sections:pageSections.slice(initial),em};
     if(!best||result.pages.length<best.pages.length)best=result;
     if(result.pages.length===1){best=result;break;}
    }catch(e){if(!/sığmadı/.test(e.message))throw e;}
   }
   if(best?.pages.length===1)break;
  }
  if(!best)throw Error('Bu bölüm okunabilir biçimde yerleştirilemedi: '+name);
  pages.length=initial;pageSections.length=initial;pages.push(...best.pages);pageSections.push(...best.sections);
 }
 if(topics.length>1){
  fitSection('contents','Ders Kitabı',false,()=>{
   para(topics.length+' konu · '+level+' seviyesi',size+.5,'bold','#225e65',3);
   topics.forEach((t,i)=>para(String(i+1).padStart(2,'0')+'  '+t.konuAdi,size,'bold','#225e65'));
  });
 }
 for(const t of topics){
  const blocks=t.blocks.filter(b=>selected.has(b.kind==='table'?'rules':'lesson'));
  if(!blocks.some(b=>b.kind!=='heading')&&!t.examples.length&&!selected.has('test'))continue;
  letter=0;size=compact?3.85:4.35;
  begin('lesson',t.konuAdi);
  if(blocks.some(b=>b.kind!=='heading')){
   if(t.cards?.length){heading('Görsellere bak ve sözcükleri oku.',50);showWords(t.cards);}
   if(blocks[0].kind!=='heading')heading(guides[category][0]);
   for(const [i,b] of blocks.entries()){
    if(b.kind==='table')table(b.rows);
    else if(b.kind==='heading'){
     if(blocks[i+1]&&blocks[i+1].kind!=='heading')heading(b.text,blocks[i+1].kind==='table'?24:12);
    }else para(b.text,size,'normal','#202c42',3);
   }
   tip();
  }
  if(t.examples.length){
   heading(guides[category][1],24);
   if(category==='comm')t.examples.forEach(conversation);
   else if(category==='pron'){
    table([['Sesli oku',bilingual?'Anlam ve okuma notları':'Vurguyu işaretle'],...t.examples.map(e=>[e.en,bilingual?e.tr:'________________'])]);
   }else t.examples.forEach(example);
  }
  if(selected.has('test')&&t.questions.length){
   const heights=t.questions.map((q,i)=>questionCard(q,i,true));
   const room=bottom-top-13,total=heights.reduce((a,b)=>a+b,0);
   if(total<=room&&total>bottom-y-13&&bottom-y<Math.min(72,room))advance();
   heading('Şimdi sen dene',Math.min(room,heights[0]));
   for(const [i,q] of t.questions.entries()){
    const remaining=heights.slice(i).reduce((a,b)=>a+b,0);
    if(i&&remaining<=room&&remaining>bottom-y&&remaining-heights[i]<50&&y>top+40)advance();
    questionCard(q,i);
   }
  }
  if(page.length>0&&bottom-y>38&&blocks.length){
   const prompts={grammar:'Kendi örnek cümleni yaz.',vocab:'Yeni öğrendiğin iki sözcükle bir cümle yaz.',comm:'Bir arkadaşına ne söylerdin? Yanıtını yaz.',pron:'Sesli okuduğun iki sözcüğü yaz ve vurguyu işaretle.'};
   heading(prompts[category],15);line(x,y+10,edge);if(y+23<bottom)line(x,y+23,edge);
  }
 }
 if(selected.has('key')){
  // A single topic's answer key is one page whenever the source can fit legibly.
  for(const [index,t] of topics.entries()){
   if(!t.questions.length)continue;
   fitSection('key',t.konuAdi,false,()=>{
    t.questions.forEach((q,i)=>{
     para((i+1)+'. '+q.answer,size,'bold',themes.key.ink,.6);
     if(bilingual&&q.explanation)para(q.explanation,size-.35,'normal','#4e5c69',1.2);
    });
   });
  }
 }
 if(!pages.length)throw Error('Seçilen bölümlerde yazdırılabilir içerik yok.');
 for(const [i,p] of pages.entries()){window.DMTeacherWorksheetPDF.compactFooter(p,i,pages.length,brandImage);if(materialIdentity)window.DMMaterialIdentity?.footer(p,materialIdentity,measure);}
 function blob(){
  const doc=factory();doc.setProperties({title,author:'Diji-Medu'});
  pages.forEach((p,i)=>{if(i)doc.addPage();for(const a of p){
   if(a.type==='image')doc.addImage(a.value,'JPEG',a.x,a.y,a.width,a.height,undefined,'FAST');
   else if(a.type==='rect'){doc.setFillColor(a.fill);if(a.stroke)doc.setDrawColor(a.stroke).setLineWidth(.22);doc.roundedRect(a.x,a.y,a.width,a.height,Math.min(2,a.width/2),Math.min(2,a.height/2),a.stroke?'FD':'F');}
   else if(a.type==='line')doc.setDrawColor(a.color||'#848484').setLineWidth(.18).line(a.x,a.y,a.x2,a.y2);
   else doc.setTextColor(a.color||'#233044').setFont('WorksheetNoto',a.style).setFontSize(a.size*pt).text(a.value,a.x,a.y);
  }});
  return doc.output('blob');
 }
 return {title,pages,pageSections,blob};
}

function mount(root,{isOwner,onBack,assignmentApi,classes,readLesson,archive,saved,materialIdentity}){
 let disposed=false,loading=false,level='A1',category='grammar',catalog=[],chosen=new Set(),selected=new Set(parts.map(x=>x[0])),bilingual=true,compact=true,layout=null,page=0,view='setup',notice='',op=null,prepared=null;
 if(saved){level=saved.level;category=saved.category;chosen=new Set(saved.chosen);selected=new Set(saved.selected);bilingual=saved.bilingual;compact=saved.compact;}
 const valid=()=>!disposed&&isOwner();
 const node=(tag,cls,value)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value!=null)el.textContent=value;return el;};
 const button=(label,fn,cls='')=>{const b=node('button',cls,label);b.type='button';b.onclick=()=>{if(valid())fn();};return b;};
 const current=()=>catalog.filter(t=>t.seviye===level&&t.kategori===category);
 const reset=()=>{layout=null;prepared=null;notice='';};
 function controls(items,value,onChange){const box=node('div','dm-ws-choices');for(const [id,title] of items){const b=button(title,()=>{onChange(id);render();});b.setAttribute('aria-pressed',String(id===value));b.disabled=loading;box.append(b);}return box;}
 async function load(){loading=true;render();try{const data=await readLesson('dersKonulariGetir',{});if(!Array.isArray(data))throw Error('Konu listesi yüklenemedi.');catalog=data.filter(t=>levels.includes(t.seviye)&&categories[t.kategori]&&typeof t.konuAdi==='string').sort((a,b)=>Number(a.siraNo)-Number(b.siraNo));notice='';}catch(e){notice=e.message||'Konu listesi yüklenemedi.';}finally{loading=false;if(valid())render();}}
 async function generate(){
  if(loading||!chosen.size||!selected.size)return;
  const topics=current().filter(t=>chosen.has(t.konuAdi));const request=new AbortController();op=request;loading=true;notice='';render();
  try{
   const factory=await window.DMTeacherWorksheetPDF.engine(),brandImage=await window.DMTeacherWorksheet.officialPapi(request.signal),items=[];
   for(let i=0;i<topics.length;i+=3){
    const batch=await Promise.all(topics.slice(i,i+3).map(async t=>{const data=await readLesson('dersKonuDetayGetir',{seviye:t.seviye,kategori:t.kategori,konu:t.konuAdi},request.signal);if(!data||typeof data!=='object'||Array.isArray(data))throw Error(t.konuAdi+' içeriği alınamadı.');const item=normalize(t,data,selected);if(category==='vocab'&&selected.has('rules'))await illustrate(item,request.signal);return item;}));
    request.signal.throwIfAborted();items.push(...batch);if(!valid())return;
    const status=root.querySelector('[data-lesson-status]');if(status)status.textContent=items.length+'/'+topics.length+' konu hazırlandı';
   }
   if((selected.has('test')||selected.has('key'))&&items.some(t=>!t.questions.length))throw Error('Bazı seçili konuların testi yok. Test seçimini kaldır veya konuları değiştir.');
   layout=compose({topics:items,level,category,selected,bilingual,compact,brandImage,materialIdentity},factory);prepared=topics;view='preview';page=0;if(archive){try{await archive(level+' · '+category+' · Ders Anlatım Föyü',{level,category,chosen:[...chosen],selected:[...selected],bilingual,compact},true);}catch(e){notice='Arşive kaydedilemedi: '+e.message;}}
  }catch(e){if(!request.signal.aborted)notice=e.message||'Föy oluşturulamadı.';}finally{if(op===request){op=null;loading=false;if(valid())render();}}
 }
 async function download(){
  if(loading||!layout)return;loading=true;render();
  try{await window.DMTeacherWorksheet.exportBlob(layout.blob(),'Diji-Medu-'+level+'-'+category+'-Ders-Foyu.pdf',valid);notice='PDF dışa aktarıldı.';}catch(e){notice=e.message||'PDF kaydedilemedi.';}finally{loading=false;if(valid())render();}
 }
 async function assign(){
  if(loading||!prepared?.length)return;
  const d=node('dialog','dm-ws-sheet');const head=node('header');head.append(node('h2','','Dersleri Ödev Gönder'),button('Kapat',()=>d.close()));d.append(head);
  const form=node('div','dm-ws-assignment-form'),label=node('label','dm-ws-field','Bağlı sınıf / şube'),select=node('select');label.append(select);
  const due=node('input');due.type='date';const dl=node('label','dm-ws-field','Son teslim tarihi (isteğe bağlı)');dl.append(due);
  const note=node('input');note.maxLength=300;const nl=node('label','dm-ws-field','Öğretmen notu');nl.append(note);
  const status=node('p','dm-ws-status','Sınıflar yükleniyor…');form.append(node('p','',prepared.length+' konu ayrı ödev olarak gönderilecek. Öğrenciler uygulamadaki tam konu anlatımı ve testleri kullanır.'),label,dl,nl,status);
  const send=button('Dersleri Gönder',async()=>{
   if(send.disabled||!d.open)return;send.disabled=true;select.disabled=true;
   try{const result=await assignmentApi('teacherPortalAssignment',{kind:'lessonBook',classId:select.value,level,category,topics:prepared.map(t=>t.konuAdi),dueDate:due.value,note:note.value});if(valid()&&d.open){status.textContent=result.count+' konu · '+result.studentCount+' öğrenciye gönderildi. Takip: Ödev Ver/Verilenler → Verilen ödevler.';send.textContent='Gönderildi';document.dispatchEvent(new Event('dm:teacher-classroom-changed'));}}catch(e){if(d.open){status.textContent=e.message||'Gönderilemedi.';send.disabled=false;select.disabled=false;}}
  },'dm-ws-primary');send.disabled=true;d.append(form,send);root.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
  try{const list=await classes();if(!valid()||!d.open)return;for(const c of list.filter(c=>c.students?.length)){const o=node('option','',c.classNo+'-'+c.branch+' · '+c.students.length+' öğrenci');o.value=c.id;select.append(o);}send.disabled=!select.options.length;status.textContent=send.disabled?'Öğrenci bulunan bağlı sınıf yok.':'';}catch(e){status.textContent=e.message;}
 }
 function picker(label,items,values,apply,searchable){
  const field=node('div','dm-ws-field'+(searchable?' dm-page-mobile-picker':''));field.append(node('span','',label));
  const trigger=button(values.size?values.size+' / '+items.length+' seçili':label+' seç',()=>{
   const pending=new Set(values),dialog=node('dialog','dm-ws-sheet dm-lesson-picker');
   dialog.setAttribute('aria-label',label+' seçimi');
   const head=node('header');head.append(node('h2','',label+' seçimi'),button('Kapat',()=>dialog.close()));dialog.append(head);
   const body=node('div','dm-lesson-picker-body'),tools=node('div','dm-lesson-picker-tools'),list=node('fieldset','dm-ws-unit-list'),summary=node('p','dm-ws-summary');
   const search=node('input');search.type='search';search.placeholder='Konu ara…';search.setAttribute('aria-label','Konu ara');
   const selectAll=button('Tümünü seç',()=>{for(const [id] of items)pending.add(id);draw();});
   const clear=button('Temizle',()=>{pending.clear();draw();});
   tools.append(selectAll,clear);
   if(searchable){body.append(search);search.oninput=()=>draw();}
   body.append(tools,summary,list);
   const confirm=button('Seçimi Kaydet',()=>{apply(new Set(pending));dialog.close();reset();render();},'dm-ws-primary');
   function draw(){
    const query=searchable?search.value.trim().toLocaleLowerCase('tr'):'';
    list.replaceChildren();summary.textContent=pending.size+' / '+items.length+' seçili';confirm.textContent=pending.size+' seçimi kaydet';
    selectAll.disabled=pending.size===items.length;clear.disabled=!pending.size;
    for(const [id,name] of items){if(query&&!name.toLocaleLowerCase('tr').includes(query))continue;
     const row=node('label','',name),check=node('input');check.type='checkbox';check.checked=pending.has(id);
     check.onchange=()=>{check.checked?pending.add(id):pending.delete(id);summary.textContent=pending.size+' / '+items.length+' seçili';confirm.textContent=pending.size+' seçimi kaydet';selectAll.disabled=pending.size===items.length;clear.disabled=!pending.size;};
     row.append(check);list.append(row);
    }
    if(!list.children.length)list.append(node('p','','Eşleşen seçenek bulunamadı.'));
   }
   dialog.append(body,confirm);root.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});draw();dialog.showModal();
  },'dm-ws-unit-trigger dm-lesson-trigger');
  trigger.setAttribute('aria-haspopup','dialog');trigger.disabled=loading||!items.length;field.append(trigger);
  if(values.size){const names=items.filter(([id])=>values.has(id)).map(([,name])=>name);field.append(node('p','dm-ws-summary dm-lesson-selection',names.slice(0,2).join(' · ')+(names.length>2?' + '+(names.length-2)+' daha':'')));}
  else if(!items.length&&!loading)field.append(node('p','dm-ws-summary','Bu kategoride seçenek yok.'));
  return field;
 }
 function render(){
  if(!valid())return;
  const section=node('section','dm-worksheet dm-page-lesson-book');section.dataset.view=view==='preview'?'preview':'setup';
  const header=node('header','dm-ws-head'),back=button('‹',()=>{if(loading)return;if(view==='preview'){view='setup';render();}else{dispose();onBack();}},'dm-ws-back');back.setAttribute('aria-label','Geri');const titles=node('div','dm-page-heading');titles.append(node('h1','','Ders Anlatım Föyü'));if(view!=='preview')titles.append(node('p','','Seçtiğin konulardan yazdırılabilir bir PDF hazırla.'));header.append(back,titles);
  const content=node('div','dm-ws-content'),footer=node('footer','dm-ws-footer'),status=node('p','dm-ws-status',notice||(loading?'Hazırlanıyor…':''));status.dataset.lessonStatus='';status.setAttribute('role','status');
  if(view==='preview'){
   const viewer=node('div','dm-ws-viewer'),paper=node('div','dm-ws-viewport'),pager=node('div','dm-ws-pager');
   paper.append(window.DMTeacherWorksheetPDF.pageElement(layout.pages[page],layout.title+' · '+(page+1)));
   const prev=button('‹',()=>{page--;render();}),next=button('›',()=>{page++;render();});prev.disabled=page===0;next.disabled=page===layout.pages.length-1;pager.append(prev,node('span','',(page+1)+' / '+layout.pages.length),next);viewer.append(paper,pager);
   window.DMTeacherWorksheet.addFullScreen(pager,layout,page,k=>{page=k;render();});
   content.append(node('p','',layout.title+' · '+({contents:'İçindekiler',lesson:'Konu anlatımı',examples:'Örnek cümleler',test:'Test',key:'Cevap anahtarı'}[layout.pageSections[page]?.section]||'')),viewer,status);footer.append(button('PDF’yi İndir',()=>void download(),'dm-ws-primary'),button('Ödev Olarak Gönder',()=>void assign(),'dm-ws-secondary'));if(loading)for(const b of footer.children)b.disabled=true;
  }else{
   const pack=button('Hazır A1 seti · 4 föy indir',async()=>{
    if(loading)return;loading=true;render();
    try{
     const res=await fetch('Diji-Medu-A1-Foyleri.pdf?v=1');
     if(!res.ok||!res.headers.get('content-type')?.includes('pdf'))throw Error('Föy seti yüklenemedi.');
     const blob=await res.blob();
     if(valid())await window.DMTeacherWorksheet.exportBlob(blob,'Diji-Medu-A1-Foyleri.pdf',valid);
    }catch(e){notice=e.message;}finally{loading=false;if(valid())render();}
   },'dm-ws-secondary');pack.disabled=loading;
   pack.classList.add('dm-page-download');header.append(pack);
   const grid=node('div','dm-page-columns'),topics=node('section','dm-page-card'),pdf=node('section','dm-page-card');
   topics.append(node('h2','','Konu seçimi'),node('p','dm-page-label','İngilizce seviyesi'),controls(levels.map(v=>[v,v]),level,v=>{level=v;chosen.clear();reset();}),node('p','dm-page-label','Kategori'),controls(Object.entries(categories),category,v=>{category=v;chosen.clear();reset();}));
   const allTopics=current().map(t=>[t.konuAdi,t.konuAdi]);
   function shortcuts(items,values,group){
    const list=node('div','dm-page-options '+group);
    for(const [index,[id,title]] of items.entries()){
     const row=node('label','dm-page-choice'),input=node('input');input.type='checkbox';input.checked=values.has(id);input.disabled=loading;
     input.id='dm-book-'+group+'-'+index;
     input.onchange=()=>{
      if(input.checked)values.add(id);else values.delete(id);
      reset();render();root.querySelector('#'+input.id)?.focus({preventScroll:true});
     };
     row.append(input,node('span','',title));list.append(row);
    }
    return list;
   }
   const topicHeading=node('div','dm-page-unit-heading dm-page-desktop-only');
   const selectAll=button('Tümünü seç',()=>{for(const [id] of allTopics)chosen.add(id);reset();render();},'dm-page-text-button');
   selectAll.disabled=loading||chosen.size===allTopics.length;
   topicHeading.append(node('span','','Konular'),selectAll);
   topics.append(topicHeading,picker('Konular',allTopics,chosen,set=>{chosen=set;},true),shortcuts(allTopics,chosen,'topics'));
   pdf.append(node('h2','','PDF ayarları'),picker('PDF içeriği',parts,selected,set=>{selected=set;},false),shortcuts(parts,selected,'parts'));
   pdf.append(node('p','dm-page-label','Örnek ve test çevirileri'),controls([['both','İngilizce + Türkçe'],['en','Çevirisiz']],bilingual?'both':'en',v=>{bilingual=v==='both';reset();}),node('p','dm-ws-summary','Konu anlatımı kaynak dilinde korunur. Şablon seçilen kategoriye göre değişir.'),node('p','dm-page-label','Sayfa düzeni'),controls([['compact','Kompakt'],['book','Daha büyük yazı']],compact?'compact':'book',v=>{compact=v==='compact';reset();}));
   grid.append(topics,pdf);content.append(grid,status);
   if(!catalog.length&&!loading)content.append(button('Tekrar dene',()=>void load()));
   const gen=button('Önizleme Oluştur',()=>void generate(),'dm-ws-primary');gen.disabled=loading||!chosen.size||!selected.size;footer.append(node('p','dm-page-summary',level+' · '+chosen.size+' konu · '+selected.size+' PDF bölümü'),gen);
  }
  section.append(header,content,footer);const scroll=root.querySelector('.dm-ws-content')?.scrollTop||0;root.replaceChildren(section);if(view==='setup')content.scrollTop=scroll;
 }
 function dispose(){disposed=true;op?.abort();root.replaceChildren();}
 void load();return dispose;
}
window.DMTeacherLessonBook={mount,compose,normalize,question,illustrate};
})();

