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
 const measure=factory(),pt=72/25.4,left=12,right=198,gap=7,cw=(right-left-gap)/2,pages=[];
 const title=level+' · '+categories[category]+' Ders Anlatım Föyü',size=compact?3.65:4.05;
 let page,y,top,col,x,edge,mode='wide';
 function text(value,x,y,size=3.65,style='normal',color='#20222b'){page.push({type:'text',value:String(value),x,y,size,style,color});}
 function line(x,y,x2,y2=y,color='#c9cbd0'){page.push({type:'line',x,y,x2,y2,color});}
 function wrap(v,width,em,style='normal'){measure.setFont('WorksheetNoto',style).setFontSize(em*pt);return measure.splitTextToSize(String(v),width);}
 function newPage(nextMode=mode){
  mode=nextMode;page=[];pages.push(page);text('Diji-Medu',left,10,3.5,'bold','#c4313b');text(title,left,18,4.7,'bold','#224e57');line(left,23,right);top=30;column(0);
 }
 function column(i){col=i;x=left+(mode==='columns'?i*(cw+gap):0);edge=mode==='columns'?x+cw:right;y=top;}
 function advance(){if(mode==='columns'&&col===0)column(1);else newPage(mode);}
 function ensure(h){while(y+h>252)advance();}
 function para(v,em=size,style='normal',color='#20222b',after=1){
  const rows=wrap(v,edge-x,em,style);
  for(const r of rows){ensure(em+1);text(r,x,y,em,style,color);y+=em+1;}
  y+=after;
 }
 function heading(v){ensure(size*3+5);para(v,size+1,'bold','#224e57',2);}
 function switchMode(next){if(mode===next)return;if(next==='columns'){mode=next;top=y+2;column(0);if(top>225)newPage(next);}else newPage(next);}
 function testQuestion(q,i){
  const em=size-.15,w=edge-x,rows=[...wrap((i+1)+'. '+q.prompt,w,size,'bold')];
  const lines=(bilingual&&q.hint?wrap(q.hint,w,em):[]);
  const body=q.tokens?wrap(q.tokens.join(' / '),w,em):q.choices.flatMap((v,j)=>wrap('ABCDEF'[j]+') '+v,w,em));
  const height=rows.length*(size+1)+lines.length*(em+1)+body.length*(em+1)+(q.tokens?10:0)+5;
  if(height>222)throw Error('Bir test sorusu çok uzun: '+q.prompt.slice(0,70));
  ensure(height);
  for(const r of rows){text(r,x,y,size,'bold');y+=size+1;}
  for(const r of lines){text(r,x,y,em,'normal','#586875');y+=em+1;}
  for(const r of body){text(r,x,y,em);y+=em+1;}
  if(q.tokens){y+=6;line(x,y,edge);y+=4;}
  line(x,y,edge);y+=5;
 }
 function table(rows){
  for(const [i,row] of rows.entries()){
   const cell=(edge-x)/row.length;
   const content=row.map(v=>wrap(v,cell-3,size-.25,i===0?'bold':'normal'));
   const h=Math.max(...content.map(c=>c.length))*(size+.75)+3;
   if(h>220){para(row.join(' | '));continue;}
   ensure(h);
   for(let j=0;j<content.length;j++)for(let k=0;k<content[j].length;k++)text(content[j][k],x+j*cell+1,y+k*(size+.75),size-.25,i===0?'bold':'normal');
   y+=h;line(x,y-2,edge, y-2,'#a9c5c4');
  }
 }
 newPage('wide');
 if(topics.length>1){heading('Ders Kitabı');para(level+' · '+categories[category],5,'bold','#224e57');para(topics.length+' konu',4.5,'normal','#586875');heading('İçindekiler');topics.forEach((t,i)=>para((i+1)+'. '+t.konuAdi));newPage('wide');}
 for(const [index,t] of topics.entries()){
  if(mode==='columns')switchMode('wide');
  else if(index&&!compact)newPage('wide');
  heading((index+1)+'. '+t.konuAdi);
  for(const b of t.blocks){
   if(b.kind==='table'){if(selected.has('rules'))table(b.rows);}
   else if(selected.has('lesson')){if(b.kind==='heading')heading(b.text);else para(b.text);}
  }
  if(selected.has('examples')&&t.examples.length){
   heading('Örnek cümleler');for(const [i,e] of t.examples.entries()){para((i+1)+'. '+e.en,size,'bold','#224e57',0);if(bilingual&&e.tr)para(e.tr,size-.25,'normal','#586875');}
  }
  if(selected.has('test')&&t.questions.length){heading('Konu sonu testi');if(compact)switchMode('columns');t.questions.forEach(testQuestion);}
 }
 if(selected.has('key')){
  newPage(compact?'columns':'wide');heading('Cevap anahtarı');
  for(const t of topics){heading(t.konuAdi);t.questions.forEach((q,i)=>{para((i+1)+'. '+q.answer,size,'bold');if(bilingual&&q.explanation)para(q.explanation,size-.35);});}
 }
 const last=pages.at(-1);page=last;
 line(left,257,right,257,'#c4313b');text('Diji-Medu',left,265,5.4,'bold','#c4313b');text('Oyunlarla İngilizce Öğren',left,271,3.6,'normal','#224e57');text('dijimedu.com',left,279,4.3,'bold','#224e57');text('app.dijimedu.com',67,279,3.4,'normal','#224e57');
 if(brandImage){const scale=Math.min(34/brandImage.width,30/brandImage.height),width=brandImage.width*scale,height=brandImage.height*scale;last.push({type:'image',value:brandImage.value,x:right-width,y:255+(30-height)/2,width,height});}
 pages.forEach((p,i)=>p.push({type:'text',value:(i+1)+' / '+pages.length,x:181,y:290,size:3.2,style:'normal'}));
 function blob(){
  const doc=factory();doc.setProperties({title,author:'Diji-Medu'});
  pages.forEach((p,i)=>{if(i)doc.addPage();for(const a of p){if(a.type==='image')doc.addImage(a.value,'JPEG',a.x,a.y,a.width,a.height,undefined,'FAST');else if(a.type==='line')doc.setDrawColor(a.color||'#848484').setLineWidth(.18).line(a.x,a.y,a.x2,a.y2);else doc.setTextColor(a.color||'#20222b').setFont('WorksheetNoto',a.style).setFontSize(a.size*pt).text(a.value,a.x,a.y);}});
  return doc.output('blob');
 }
 return {title,pages,blob};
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
 function render(){
  if(!valid())return;
  const section=node('section','dm-worksheet');section.dataset.view=view==='preview'?'preview':'setup';
  const header=node('header','dm-ws-head'),back=button('‹',()=>{if(loading)return;if(view==='preview'){view='setup';render();}else{dispose();onBack();}},'dm-ws-back');back.setAttribute('aria-label','Geri');header.append(back,node('h1','','Ders Anlatım Föyü'));
  const content=node('div','dm-ws-content'),footer=node('footer','dm-ws-footer'),status=node('p','dm-ws-status',notice||(loading?'Hazırlanıyor…':''));status.dataset.lessonStatus='';status.setAttribute('role','status');
  if(view==='preview'){
   const viewer=node('div','dm-ws-viewer'),paper=node('div','dm-ws-viewport'),pager=node('div','dm-ws-pager');
   paper.append(window.DMTeacherWorksheetPDF.pageElement(layout.pages[page],layout.title+' · '+(page+1)));
   const prev=button('‹',()=>{page--;render();}),next=button('›',()=>{page++;render();});prev.disabled=page===0;next.disabled=page===layout.pages.length-1;pager.append(prev,node('span','',(page+1)+' / '+layout.pages.length),next);viewer.append(paper,pager);
   content.append(node('p','',layout.title),viewer,status);footer.append(button('PDF’yi İndir',()=>void download(),'dm-ws-primary'),button('Ödev Olarak Gönder',()=>void assign(),'dm-ws-secondary'));if(loading)for(const b of footer.children)b.disabled=true;
  }else{
   content.append(node('h2','','Ders kitabını hazırla'),node('p','','İngilizce seviyesi'),controls(levels.map(v=>[v,v]),level,v=>{level=v;chosen.clear();reset();}),node('p','','Kategori'),controls(Object.entries(categories),category,v=>{category=v;chosen.clear();reset();}));
   const list=node('fieldset','dm-ws-unit-list');list.append(node('legend','','Konular · '+chosen.size+' seçili'));
   const selectAll=button(chosen.size===current().length?'Seçimi temizle':'Tüm konuları seç',()=>{chosen=chosen.size===current().length?new Set():new Set(current().map(t=>t.konuAdi));reset();render();});selectAll.disabled=loading||!current().length;list.append(selectAll);
   for(const t of current()){const label=node('label','',t.konuAdi),check=node('input');check.type='checkbox';check.checked=chosen.has(t.konuAdi);check.disabled=loading;check.onchange=()=>{check.checked?chosen.add(t.konuAdi):chosen.delete(t.konuAdi);reset();render();};label.append(check);list.append(label);}
   if(!current().length&&!loading)list.append(node('p','','Bu kategoride konu bulunamadı.'));content.append(list);
   const opts=node('fieldset','dm-ws-unit-list');opts.append(node('legend','','PDF içeriği'));
   for(const [id,title] of parts){const label=node('label','',title),check=node('input');check.type='checkbox';check.checked=selected.has(id);check.disabled=loading;check.onchange=()=>{check.checked?selected.add(id):selected.delete(id);reset();render();};label.append(check);opts.append(label);}
   content.append(opts,node('p','','Örnek ve test çevirileri'),controls([['both','İngilizce + Türkçe'],['en','Çevirisiz']],bilingual?'both':'en',v=>{bilingual=v==='both';reset();}),node('p','dm-ws-summary','Konu anlatımı kaynak dilinde korunur.'),node('p','','Sayfa düzeni'),controls([['compact','Kompakt'],['book','Ders kitabı']],compact?'compact':'book',v=>{compact=v==='compact';reset();}),status);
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
