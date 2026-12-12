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
function compose({topics,level,category,selected,bilingual,compact,brandImage},factory){
 const measure=factory(),pt=72/25.4,left=13,right=197,gap=8,cw=(right-left-gap)/2,pages=[],pageSections=[];
 const title=level+' · '+categories[category]+' Ders Anlatım Föyü',size=compact?3.9:4.25;
 const themes={
  contents:{name:'İçindekiler',tag:'DERS KİTABI',ink:'#225e65',tint:'#edf7f6'},
  lesson:{name:'Konu Anlatımı',tag:'01  /  ÖĞREN',ink:'#a8323e',tint:'#fff0ed'},
  examples:{name:'Örnek Cümleler',tag:'02  /  İNCELE',ink:'#12695e',tint:'#eaf7f3'},
  test:{name:'Konu Sonu Testi',tag:'03  /  PEKİŞTİR',ink:'#50419c',tint:'#f2effb'},
  key:{name:'Cevap Anahtarı',tag:'04  /  KONTROL ET',ink:'#285c86',tint:'#eef5fa'}
 };
 let page,y,top,col,x,edge,mode='wide',section,topic='',continued=false;
 const bottom=250;
 function text(value,x,y,em=size,style='normal',color='#233044'){page.push({type:'text',value:String(value),x,y,size:em,style,color});}
 function line(x,y,x2,y2=y,color='#dce2e6'){page.push({type:'line',x,y,x2,y2,color});}
 function rect(x,y,width,height,fill,stroke){page.push({type:'rect',x,y,width,height,fill,stroke});}
 function wrap(v,width,em,style='normal'){measure.setFont('WorksheetNoto',style).setFontSize(em*pt);return measure.splitTextToSize(String(v),width);}
 function column(i){col=i;x=left+(mode==='columns'?i*(cw+gap):0);edge=mode==='columns'?x+cw:right;y=top;}
 function newPage(){
  const theme=themes[section];page=[];pages.push(page);pageSections.push({section,topic,continued});
  text('Diji-Medu',left,11,4.3,'bold','#c4313b');
  text(level+'  ·  '+categories[category],left+42,11,3.6,'bold','#4e5c69');
  line(left,16,right,16,'#e1e4e8');
  const topicLines=wrap(topic||title,right-left-14,6,'bold');
  const panelH=26+topicLines.length*7.3;
  rect(left,20,right-left,panelH,theme.tint);rect(left,20,2.5,panelH,theme.ink);
  text(theme.tag,left+7,27.5,3.5,'bold',theme.ink);
  text(theme.name+(continued?' · Devam':''),left+7,37,7,'bold',theme.ink);
  for(const [i,row] of topicLines.entries())text(row,left+7,45+i*7.3,6,'bold','#233044');
  top=20+panelH+8;column(0);
  if(mode==='columns')line(left+cw+gap/2,top-4,left+cw+gap/2,bottom,'#e1e4e8');
 }
 function begin(kind,name,columns=false){section=kind;topic=name;mode=columns?'columns':'wide';continued=false;newPage();continued=true;}
 function advance(){if(mode==='columns'&&col===0)column(1);else newPage();}
 function ensure(h){if(h>bottom-top)throw Error('Bir içerik bloğu sayfaya sığmadı.');if(y+h>bottom)advance();}
 function para(v,em=size,style='normal',color='#233044',after=2){
  for(const row of wrap(v,edge-x,em,style)){ensure(em+1.6);text(row,x,y+em,em,style,color);y+=em+1.6;}y+=after;
 }
 function heading(v){
  const em=size+1.6,rows=wrap(v,edge-x-10,em,'bold'),h=rows.length*(em+1.1)+7;
  ensure(h+size+2);rect(x,y,3,h-2,themes[section].ink);
  rows.forEach((row,i)=>text(row,x+7,y+em+1+i*(em+1.1),em,'bold',themes[section].ink));y+=h;
 }
 function example(e,i){
  const en=wrap(e.en,edge-x-22,size+.45,'bold'),tr=bilingual&&e.tr?wrap(e.tr,edge-x-22,size,'normal'):[];
  const h=8+en.length*(size+2)+tr.length*(size+1.7);
  if(h>bottom-top){para((i+1)+'. '+e.en,size+.45,'bold');if(tr.length)para(e.tr);return;}
  ensure(h+4);rect(x,y,edge-x,h,i%2===0?themes.examples.tint:'#f7f9fa');
  rect(x+3,y+3,11,9,'#12695e');text(String(i+1).padStart(2,'0'),x+4.5,y+9,3.7,'bold','#ffffff');
  let yy=y+3+size+.45;for(const row of en){text(row,x+18,yy,size+.45,'bold','#1d514d');yy+=size+2;}
  for(const row of tr){text(row,x+18,yy,size,'normal','#4e5c69');yy+=size+1.7;}y+=h+4;
 }
 function questionCard(q,i){
  const theme=themes.test,em=compact?3.65:3.95,w=edge-x-8;
  const prompt=wrap(q.prompt,w,em+.45,'bold'),hint=bilingual&&q.hint?wrap(q.hint,w,em-.25):[];
  const body=q.tokens?wrap(q.tokens.join('  /  '),w,em):q.choices.flatMap((v,j)=>wrap('ABCDEF'[j]+') '+v,w,em));
  const h=13+prompt.length*(em+1.7)+hint.length*(em+1.4)+body.length*(em+1.4)+(q.tokens?13:0);
  ensure(h+4);
  rect(x,y,edge-x,h,'#ffffff','#d9dce9');rect(x,y,edge-x,10,theme.tint);
  text('SORU '+String(i+1).padStart(2,'0'),x+4,y+6.7,3.5,'bold',theme.ink);
  let yy=y+12;
  for(const row of prompt){text(row,x+4,yy+em+.45,em+.45,'bold');yy+=em+1.7;}
  for(const row of hint){text(row,x+4,yy+em-.25,em-.25,'normal','#546270');yy+=em+1.4;}
  for(const row of body){text(row,x+4,yy+em,em);yy+=em+1.4;}
  if(q.tokens){line(x+4,yy+9,edge-4,yy+9,'#9da9b7');}
  y+=h+4;
 }
 function table(rows){
  for(const [i,row] of rows.entries()){
   if(!row.length)continue;
   const cell=(edge-x)/row.length;
   const content=row.map(v=>wrap(v,Math.max(2,cell-5),size-.25,i===0?'bold':'normal'));
   const h=Math.max(...content.map(c=>c.length))*(size+1.25)+5;
   if(h>bottom-top){para(row.join(' | '));continue;}
   ensure(h);rect(x,y,edge-x,h,i===0?themes.lesson.ink:i%2?themes.lesson.tint:'#f8f9fa');
   for(let j=0;j<content.length;j++){
    if(j)line(x+j*cell,y,x+j*cell,y+h,i===0?'#ffffff':'#e2e5e8');
    for(let k=0;k<content[j].length;k++)text(content[j][k],x+j*cell+2.5,y+size+1.5+k*(size+1.25),size-.25,i===0?'bold':'normal',i===0?'#ffffff':'#233044');
   }
   y+=h;
  }y+=4;
 }
 if(topics.length>1){
  begin('contents','Ders Kitabı');
  para(topics.length+' konu · '+level+' seviyesi',5,'bold','#225e65',7);
  topics.forEach((t,i)=>{heading(String(i+1).padStart(2,'0')+'  '+t.konuAdi);});
 }
 for(const [index,t] of topics.entries()){
  const name=(index+1)+'. '+t.konuAdi;
  if(selected.has('lesson')||selected.has('rules')){
   begin('lesson',name);
   for(const b of t.blocks){
    if(b.kind==='table'){if(selected.has('rules'))table(b.rows);}
    else if(selected.has('lesson')){if(b.kind==='heading')heading(b.text);else para(b.text);}
   }
  }
  if(selected.has('examples')&&t.examples.length){
   begin('examples',name);
   para('Cümleleri oku, anlamlarını incele ve kendi örneğini kur.',size,'normal','#4e5c69',4);
   t.examples.forEach(example);
  }
  if(selected.has('test')&&t.questions.length){begin('test',name,compact);t.questions.forEach(questionCard);}
 }
 if(selected.has('key')){
  begin('key','Öğretmen ve öğrenci kontrol sayfası',compact);
  for(const t of topics){heading(t.konuAdi);t.questions.forEach((q,i)=>{para((i+1)+'. '+q.answer,size,'bold',themes.key.ink,1);if(bilingual&&q.explanation)para(q.explanation,size-.4,'normal','#4e5c69',3);});}
 }
 if(!pages.length)throw Error('Seçilen bölümlerde yazdırılabilir içerik yok.');
 const last=pages.at(-1);page=last;
 line(left,257,right,257,'#c4313b');text('Diji-Medu',left,265,5.4,'bold','#c4313b');text('Oyunlarla İngilizce Öğren',left,271,3.6,'normal','#224e57');text('dijimedu.com',left,279,4.3,'bold','#224e57');text('app.dijimedu.com',67,279,3.4,'normal','#224e57');
 if(brandImage){const scale=Math.min(34/brandImage.width,30/brandImage.height),width=brandImage.width*scale,height=brandImage.height*scale;last.push({type:'image',value:brandImage.value,x:right-width,y:255+(30-height)/2,width,height});}
 pages.forEach((p,i)=>p.push({type:'text',value:(i+1)+' / '+pages.length,x:181,y:290,size:3.2,style:'normal'}));
 function blob(){
  const doc=factory();doc.setProperties({title,author:'Diji-Medu'});
  pages.forEach((p,i)=>{if(i)doc.addPage();for(const a of p){
   if(a.type==='image')doc.addImage(a.value,'JPEG',a.x,a.y,a.width,a.height,undefined,'FAST');
   else if(a.type==='rect'){doc.setFillColor(a.fill);if(a.stroke)doc.setDrawColor(a.stroke).setLineWidth(.22);doc.rect(a.x,a.y,a.width,a.height,a.stroke?'FD':'F');}
   else if(a.type==='line')doc.setDrawColor(a.color||'#848484').setLineWidth(.18).line(a.x,a.y,a.x2,a.y2);
   else doc.setTextColor(a.color||'#233044').setFont('WorksheetNoto',a.style).setFontSize(a.size*pt).text(a.value,a.x,a.y);
  }});
  return doc.output('blob');
 }
 return {title,pages,pageSections,blob};
}

function mount(root,{isOwner,onBack,assignmentApi,classes,readLesson}){
 let disposed=false,loading=false,level='A1',category='grammar',catalog=[],chosen=new Set(),selected=new Set(parts.map(x=>x[0])),bilingual=true,compact=true,layout=null,page=0,view='setup',notice='',op=null,prepared=null;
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
    const batch=await Promise.all(topics.slice(i,i+3).map(async t=>{const data=await readLesson('dersKonuDetayGetir',{seviye:t.seviye,kategori:t.kategori,konu:t.konuAdi},request.signal);if(!data||typeof data!=='object'||Array.isArray(data))throw Error(t.konuAdi+' içeriği alınamadı.');return normalize(t,data,selected);}));
    request.signal.throwIfAborted();items.push(...batch);if(!valid())return;
    const status=root.querySelector('[data-lesson-status]');if(status)status.textContent=items.length+'/'+topics.length+' konu hazırlandı';
   }
   if((selected.has('test')||selected.has('key'))&&items.some(t=>!t.questions.length))throw Error('Bazı seçili konuların testi yok. Test seçimini kaldır veya konuları değiştir.');
   layout=compose({topics:items,level,category,selected,bilingual,compact,brandImage},factory);prepared=topics;view='preview';page=0;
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
   try{const result=await assignmentApi('teacherPortalAssignment',{kind:'lessonBook',classId:select.value,level,category,topics:prepared.map(t=>t.konuAdi),dueDate:due.value,note:note.value});if(valid()&&d.open){status.textContent=result.count+' konu · '+result.studentCount+' öğrenciye gönderildi.';send.textContent='Gönderildi';document.dispatchEvent(new Event('dm:teacher-classroom-changed'));}}catch(e){if(d.open){status.textContent=e.message||'Gönderilemedi.';send.disabled=false;select.disabled=false;}}
  },'dm-ws-primary');send.disabled=true;d.append(form,send);root.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
  try{const list=await classes();if(!valid()||!d.open)return;for(const c of list.filter(c=>c.students?.length)){const o=node('option','',c.classNo+'-'+c.branch+' · '+c.students.length+' öğrenci');o.value=c.id;select.append(o);}send.disabled=!select.options.length;status.textContent=send.disabled?'Öğrenci bulunan bağlı sınıf yok.':'';}catch(e){status.textContent=e.message;}
 }
 function picker(label,items,values,apply,searchable){
  const field=node('div','dm-ws-field');field.append(node('span','',label));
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
  const section=node('section','dm-worksheet');section.dataset.view=view==='preview'?'preview':'setup';
  const header=node('header','dm-ws-head'),back=button('‹',()=>{if(loading)return;if(view==='preview'){view='setup';render();}else{dispose();onBack();}},'dm-ws-back');back.setAttribute('aria-label','Geri');header.append(back,node('h1','','Ders Anlatım Föyü'));
  const content=node('div','dm-ws-content'),footer=node('footer','dm-ws-footer'),status=node('p','dm-ws-status',notice||(loading?'Hazırlanıyor…':''));status.dataset.lessonStatus='';status.setAttribute('role','status');
  if(view==='preview'){
   const viewer=node('div','dm-ws-viewer'),paper=node('div','dm-ws-viewport'),pager=node('div','dm-ws-pager');
   paper.append(window.DMTeacherWorksheetPDF.pageElement(layout.pages[page],layout.title+' · '+(page+1)));
   const prev=button('‹',()=>{page--;render();}),next=button('›',()=>{page++;render();});prev.disabled=page===0;next.disabled=page===layout.pages.length-1;pager.append(prev,node('span','',(page+1)+' / '+layout.pages.length),next);viewer.append(paper,pager);
   content.append(node('p','',layout.title+' · '+({contents:'İçindekiler',lesson:'Konu anlatımı',examples:'Örnek cümleler',test:'Test',key:'Cevap anahtarı'}[layout.pageSections[page]?.section]||'')),viewer,status);footer.append(button('PDF’yi İndir',()=>void download(),'dm-ws-primary'),button('Ödev Olarak Gönder',()=>void assign(),'dm-ws-secondary'));if(loading)for(const b of footer.children)b.disabled=true;
  }else{
   content.append(node('h2','','Ders kitabını hazırla'),node('p','','İngilizce seviyesi'),controls(levels.map(v=>[v,v]),level,v=>{level=v;chosen.clear();reset();}),node('p','','Kategori'),controls(Object.entries(categories),category,v=>{category=v;chosen.clear();reset();}));
   content.append(picker('Konular',current().map(t=>[t.konuAdi,t.konuAdi]),chosen,set=>{chosen=set;},true),picker('PDF içeriği',parts,selected,set=>{selected=set;},false));
   content.append(node('p','','Örnek ve test çevirileri'),controls([['both','İngilizce + Türkçe'],['en','Çevirisiz']],bilingual?'both':'en',v=>{bilingual=v==='both';reset();}),node('p','dm-ws-summary','Konu anlatımı kaynak dilinde korunur.'),node('p','','Sayfa düzeni'),controls([['compact','Kompakt test (2 sütun)'],['book','Geniş test (1 sütun)']],compact?'compact':'book',v=>{compact=v==='compact';reset();}),status);
   if(!catalog.length&&!loading)content.append(button('Tekrar dene',()=>void load()));
   const gen=button('Önizleme Oluştur',()=>void generate(),'dm-ws-primary');gen.disabled=loading||!chosen.size||!selected.size;footer.append(gen);
  }
  section.append(header,content,footer);const scroll=root.querySelector('.dm-ws-content')?.scrollTop||0;root.replaceChildren(section);if(view==='setup')content.scrollTop=scroll;
 }
 function dispose(){disposed=true;op?.abort();root.replaceChildren();}
 void load();return dispose;
}
window.DMTeacherLessonBook={mount,compose,normalize,question};
})();
