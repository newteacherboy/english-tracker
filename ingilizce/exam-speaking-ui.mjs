import {grades,themes,programme,makeSpeakingExam,rubric,guideURL,planURL} from './exam-speaking-data.mjs?v=4';
import {speakingPages,speakingPdf,buildSpeakingDocx,buildSpeakingZipBundle} from './exam-speaking-pdf.mjs?v=30';
import {deliverRichFile,pdfDownloadMethod} from './exam-rich-ui.mjs?v=30';
const names={tasks:'Görev kartları',brief:'Öğrenci yönergesi ve ölçek',teacher:'Öğretmen değerlendirme paketi',scores:'Yazdırılabilir puanlama formları'};
export function mountSpeaking(root,{isAuthorized,identity},initialGrade=5){
 root.innerHTML=`<div class="sp-hero"><h2>Konuşma sınavı stüdyosu</h2><p>Sınıfa ve işlenen temaya uygun görev kartlarını, öğrenci yönergesini ve 100 puanlık değerlendirme paketini hazırlayın.</p></div>
 <div class="sp-layout"><div class="sp-panel">
 <h3>Sınav ayarları</h3>
 <div class="sp-grid"><label>Sınıf<select data-sp="grade"></select></label><label>Tema / ünite<select data-sp="theme"></select></label></div>
 <p class="sp-program" data-sp="program"></p><p class="sp-source" data-sp="bookStatus"></p>
 <div class="sp-grid"><label>Dönem<select data-sp="term"><option value="1">1. dönem</option><option value="2">2. dönem</option></select></label><label>Konuşma türü<select data-sp="mode"><option value="unprepared">Hazırlıksız konuşma</option><option value="prepared">Hazırlıklı konuşma</option></select></label></div>
 <div class="sp-grid"><label>Konuşma süresi<select data-sp="seconds"></select></label><label>Görev kartı sayısı<select data-sp="count"><option value="2">İki farklı kart (A / B)</option><option value="1">Tek görev kartı</option></select></label></div>
 <label>Değerlendirme belgesi dili<select data-sp="language"><option value="tr">Türkçe</option><option value="en">English</option></select></label>
 <label data-sp="scaleRow">Puanlama aracı<select data-sp="scale"><option value="analytic">Analitik ölçek · 3 düzey</option><option value="quick">Hızlı dereceleme · 5 düzey</option></select></label>
 <label class="sp-check"><input type="checkbox" checked data-sp="visual"> Görsel bilgi kartları kullan</label>
 <div class="sp-summary"><strong data-sp="timing"></strong><p data-sp="modeHelp"></p><p>Her öğrenci bir kartla değerlendirilir. Yıllık zümre planınızda işlenen temayı seçin; önizlemede görevi kontrol edin.</p></div>
 <button class="sp-primary sp-generate" type="button" data-sp="generate">Oluştur ve önizle</button><p class="sp-message" role="status" data-sp="settingsMessage"></p>
 </div><div class="sp-panel"><h3>Değerlendirme ölçütleri</h3><ul class="sp-rubric"></ul><div class="sp-total"><span>Toplam</span><span>100 puan</span></div>
 <p class="sp-source">MEB ÖDSGM 24.12.2026 kılavuzu temel alınmıştır. Öğretmen gözlemi, geri bildirim ve yeniden değerlendirme formları pakete dahildir.</p>
 <p class="sp-source"><a href="${guideURL}" target="_blank" rel="noopener noreferrer">MEB uygulamalı sınav materyalleri</a> · <a data-sp="planLink" target="_blank" rel="noopener noreferrer">Öğretim programı / yıllık planlar</a></p></div></div>
 <div class="sp-preview" data-sp="preview" hidden><h3>Belge önizlemesi</h3><div class="sp-nav" role="group" aria-label="Belge türü">${Object.entries(names).map(([key,value])=>'<button type="button" data-sp-doc="'+key+'" aria-pressed="false">'+value+'</button>').join('')}</div>
 <div class="sp-actions"><button type="button" class="sp-primary" data-sp="pdf" disabled>Seçili belge PDF</button><button type="button" data-sp="word" disabled>Seçili belge Word (.docx)</button><button type="button" data-sp="all" disabled>Tüm belgeler PDF</button><button type="button" class="sp-primary" data-sp="zip" disabled>📦 Tüm Paketi İndir (.zip)</button><button type="button" data-sp="new" hidden>Diğer kartı seç</button></div>
 <p class="sp-message" role="status" data-sp="message"></p><p data-sp="notice"></p><details class="sp-edit" data-sp="edit"><summary>Görev kartlarını düzenle (isteğe bağlı)</summary><div data-sp="editFields"></div><button type="button" data-sp="apply" class="sp-primary">Değişiklikleri uygula</button><p data-sp="editMessage" role="status"></p></details><div class="sp-docs" data-sp="docs"></div></div>`;
 const $=id=>root.querySelector('[data-sp="'+id+'"]'),grade=$('grade'),theme=$('theme'),mode=$('mode'),preview=$('preview');
 const tabs=[...root.querySelectorAll('[data-sp-doc]')], cache=new Map();
 let exam=null,kind='tasks',variant=0;
 const auth=()=>!!isAuthorized();
 function appendOptions(sel,values){sel.replaceChildren(...values.map(([v,label])=>new Option(label,v)))}
 appendOptions(grade,grades.map(g=>[g,g+'. sınıf']));
 grade.value=grades.includes(Number(initialGrade))?String(initialGrade):'5';
 for(const r of rubric){const li=document.createElement('li'),label=document.createElement('span'),value=document.createElement('b');label.textContent=r[0];value.textContent=r[2]+' puan';li.append(label,value);root.querySelector('.sp-rubric').append(li)}
 function setThemes(){
  appendOptions(theme,themes[grade.value].map(t=>[t.id,t.id+'. '+t.title]));
  $('program').textContent=programme(grade.value)+' · 2026–2027';
  $('planLink').href=planURL(grade.value);
  updateBookStatus();
 }
 function updateBookStatus(){
  const source=themes[grade.value]?.find(t=>String(t.id)===theme.value)?.source;if(!source)return;
  const book=source.book;
  $('bookStatus').textContent=book.status==='chapter-index'?book.title+' · s. '+book.range+' (tema dizini; soru-sayfa doğrulaması değil)':'Güncel ders kitabı sayfaları henüz doğrulanmadı; resmî konuşma kazanımı eşleştirildi.';
  $('planLink').href=source.source;
 }
 function setMode(){
  const p=mode.value==='prepared';
  $('scaleRow').hidden=p;if(p)$('scale').value='analytic';
  $('timing').textContent=p?'Konuyu ve ölçütleri önceden paylaşın.':'Sınav anında konu + 1 dakika düşünme süresi';
  $('modeHelp').textContent=p?'Kılavuz örneği: yaklaşık 3 dakika konuşma. Ayrı sunum görevleri ve hazırlık planı verilir.':'Kılavuz örneği: yaklaşık 2 dakika konuşma. Ölçütler önceden paylaşılır; görev kartı gizli tutulur.';
  $('seconds').value=p?'180':'120';
 }
 function clear(message=''){
  exam=null;cache.clear();preview.hidden=true;$('editFields').replaceChildren();$('edit').open=false;$('docs').replaceChildren();$('pdf').disabled=true;$('word').disabled=true;$('all').disabled=true;$('zip').disabled=true;$('settingsMessage').textContent=message;
 }
 function changed(){const had=!!exam;variant=0;clear(had?'Ayarları güncellediniz. Yeniden oluşturun.':'')}
 async function generate(scroll=true){
  if(!auth()){clear('Yetkili öğretmen oturumu gerekli.');return}
  try{
   const candidate=makeSpeakingExam({grade:grade.value,theme:theme.value,term:Number($('term').value),mode:mode.value,count:Number($('count').value),variant,visual:$('visual').checked,seconds:Number($('seconds').value),language:$('language').value});
   candidate.scale=$('scale').value;
   speakingPages(candidate,identity(),'tasks',.5);
   $('generate').disabled=true;
   await window.dmExamUse?.('speaking',candidate);
   if(!auth())return;
   exam=candidate;cache.clear();
   $('settingsMessage').textContent='';preview.hidden=false;$('new').hidden=exam.tasks.length!==1;
   buildEditor();show('tasks');if(scroll)preview.scrollIntoView({block:'start',behavior:'smooth'});
  }catch(e){clear(e.message||'Sınav hazırlanamadı.')}finally{$('generate').disabled=false}
 }
 function buildEditor(){
  $('edit').open=false;$('editMessage').textContent='';
  $('editFields').replaceChildren(...exam.tasks.map((task,i)=>{
   const box=document.createElement('div');box.className='sp-edit-card';
   const heading=document.createElement('h4');heading.textContent='Kart '+String.fromCharCode(65+i);box.append(heading);
   const inputs=[['title','Görev başlığı',task.title,70],['context','Durum / yönerge',task.context,160],['visual','Bilgi kartları (her satıra bir kart)',task.visual.join('\n'),260],['prompts','Üç konuşma hedefi (her satıra bir hedef)',task.prompts.join('\n'),270],['follow','Takip sorusu (yalnızca öğretmen)',task.follow,120]];
   for(const [key,label,value,max] of inputs){
    const wrap=document.createElement('label'),input=document.createElement(key==='title'?'input':'textarea');wrap.append(document.createTextNode(label));input.value=value;input.maxLength=max;input.dataset.spField=key;wrap.append(input);box.append(wrap);
   }
   return box;
  }));
 }
 function applyEditor(){
  if(!auth()||!exam)return;
  const old=exam;
  try{
   const tasks=[...$('editFields').querySelectorAll('.sp-edit-card')].map((box,i)=>{
    const f=key=>box.querySelector('[data-sp-field="'+key+'"]').value.trim();
    const lines=key=>f(key).split('\n').map(s=>s.trim()).filter(Boolean);
    const task={...exam.tasks[i],title:f('title'),context:f('context'),visual:lines('visual'),prompts:lines('prompts'),follow:f('follow')};
    if(!task.title||!task.context||!task.follow||task.visual.length<2||task.visual.length>4||task.prompts.length!==3||task.visual.some(v=>v.length>90)||task.prompts.some(v=>v.length>100))throw Error('Başlık, yönerge, 2–4 bilgi kartı, 3 hedef ve takip sorusu girin.');
    const original=exam.tasks[i];
    task.edited=original.edited||['title','context','follow','visual','prompts'].some(key=>JSON.stringify(task[key])!==JSON.stringify(original[key]));
    return task;
   });
   const revised={...exam,tasks};
   // The exact edited tasks must fit all document types before replacing the current set.
   for(const doc of ['tasks','brief','teacher','scores'])speakingPages(revised,identity(),doc,.5);
   exam=revised;cache.clear();$('edit').open=false;show('tasks');$('editMessage').textContent='Değişiklikler PDF belgelerine uygulandı.';
  }catch(e){exam=old;$('editMessage').textContent=e.message||'Görevler güncellenemedi.';}
 }
 function entry(doc){
  if(!exam||!auth())throw Error('Yetkili oturumda yeniden oluşturun.');
  if(!cache.has(doc)){
   const pages=speakingPages(exam,identity(),doc,2.5);
   cache.set(doc,{pages,blob:speakingPdf(pages)});
  }
  return cache.get(doc);
 }
 function show(doc){
  if(!exam||!auth()){clear('Yetkili oturumda yeniden oluşturun.');return}
  kind=doc;tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spDoc===doc)));
  $('notice').textContent=doc==='tasks'?(exam.mode==='unprepared'?'Görev kartlarını sınav gününe kadar öğrencilerle paylaşmayın.':'Öğrencinin kartını ve değerlendirme ölçütlerini sınavdan önce paylaşın.'):doc==='brief'?'Bu belgeyi sınav öncesi paylaşabilirsiniz; görev kartı içermez.':'Her öğrenci için bireysel puan kayıt ve gözlem sayfalarını çoğaltabilirsiniz.';
  try{
   const {pages}=entry(doc);
   $('docs').replaceChildren(...pages);$('message').textContent=pages.length+' A4 sayfa hazır.';
   $('pdf').disabled=false;$('word').disabled=false;$('all').disabled=false;$('zip').disabled=false;
   // Precompute all documents and combined PDF before the user click for reliable mobile download.
   if(!cache.has('all')){
    const allPages=['tasks','brief','teacher'].flatMap(d=>entry(d).pages);
    // The rubric is included in both shareable and teacher packets intentionally.
    cache.set('all',{pages:allPages,blob:speakingPdf(allPages)});
   }
  }catch(e){$('message').textContent=e.message||'PDF önizlemesi hazırlanamadı.';$('pdf').disabled=true;$('word').disabled=true;$('all').disabled=true;$('zip').disabled=true;}
 }
 function download(doc){
  if(!auth()||!exam){clear('Yetkili oturumda yeniden oluşturun.');return}
  try{
   const record=cache.get(doc);if(!record)throw Error('PDF henüz hazır değil.');
   const name='DijiMedu-Konusma-'+exam.grade+'-D'+exam.term+'-Tema'+exam.themeId+'-'+exam.mode+'-'+doc+'-'+exam.language+'.pdf';
   const host=window.parent!==window?window.parent:window;
   const method=pdfDownloadMethod(host,record.blob,name);
   const result=deliverRichFile(host,record.blob,name,method);
   $('message').textContent=method==='share'?'PDF hazır. Cihaz menüsünden kaydedin.':'PDF indirme başlatıldı.';
   result?.catch?.(e=>{$('message').textContent=e?.name==='AbortError'?'Paylaşım iptal edildi. PDF hazır.':'Paylaşım açılamadı.'});
  }catch(e){$('message').textContent=e.message||'PDF indirilemedi.';}
 }
 appendOptions($('seconds'),Array.from({length:9},(_,i)=>{const n=60+30*i;return [n,n%60?(n/60).toLocaleString('tr')+' dk':n/60+' dk']}));
 setThemes();setMode();
 grade.onchange=()=>{setThemes();changed()};theme.onchange=()=>{updateBookStatus();changed()};mode.onchange=()=>{setMode();changed()};
 for(const id of ['term','seconds','count','visual','scale','language'])$(id).onchange=changed;
 $('generate').onclick=()=>{generate()};tabs.forEach(b=>b.onclick=()=>show(b.dataset.spDoc));
 $('pdf').onclick=()=>download(kind);$('all').onclick=()=>download('all');
 $('word').onclick=()=>{
  if(!auth()||!exam){clear('Yetkili oturumda yeniden oluşturun.');return}
  try{
   const blob=buildSpeakingDocx(exam,identity(),kind);
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);
   a.download='DijiMedu-Konusma-'+exam.grade+'-D'+exam.term+'-Tema'+exam.themeId+'-'+exam.mode+'-'+kind+'-'+exam.language+'.docx';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   $('message').textContent='Word (.docx) belgesi indirildi.';
  }catch(e){$('message').textContent=e.message||'Word belgesi hazırlanamadı.';}
 };
 $('zip').onclick=async e=>{
  if(!auth()||!exam){clear('Yetkili oturumda yeniden oluşturun.');return}
  const btn=e.currentTarget,old=btn.textContent;btn.disabled=true;btn.textContent='ZIP paketi hazırlanıyor…';
  try{
   const zipBlob=await buildSpeakingZipBundle(exam,identity());
   const a=document.createElement('a');
   a.href=URL.createObjectURL(zipBlob);
   a.download='DijiMedu-Konusma-'+exam.grade+'-D'+exam.term+'-Tema'+exam.themeId+'-'+exam.language+'-TUM-PAKET.zip';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   $('message').textContent='Tüm konuşma sınavı paketi (.zip) indirildi (PDF + Word + Not çizelgesi).';
  }catch(err){$('message').textContent=err?.message||'ZIP paketi oluşturulamadı.';}
  finally{btn.textContent=old;btn.disabled=false;}
 };
 $('new').onclick=()=>{if(confirm('Mevcut kartın yerine diğer örnek kart oluşturulsun mu?')){variant=1-variant;generate(false)}};
 $('apply').onclick=applyEditor;
 return {clear,refresh:()=>{if(exam)changed()}};
}

