// DijiMedu Listening Exam Studio UI (Grades 5-12, Free Theme Picker, Term 1/2, Exam 1/2, True A/B Booklet Shuffling, PDF + Styled Word + Rubric + CSV + All-in-One ZIP + Classroom MP3 Player).
import {LISTENING_GRADES,listListeningThemes,findListeningExam,buildListeningBooklet,MEB_GUIDE_URL} from './exam-listening-data.mjs?v=3';
import {listeningPages,listeningPdf,buildListeningDocx,buildGradeMergeCsv,buildListeningZipBundle} from './exam-listening-pdf.mjs?v=30';
import {deliverRichFile,pdfDownloadMethod} from './exam-rich-ui.mjs?v=30';

const DOC_LABELS={
 student:'Öğrenci kâğıdı',
 key:'Cevap anahtarı',
 transcript:'Tapescript (Metin)',
 rubric:'Değerlendirme ölçeği'
};

export function mountListening(root,{isAuthorized,identity},initialGrade=5){
 root.innerHTML=`
  <div class="ls-hero">
   <h2>Dinleme sınavı stüdyosu</h2>
   <p>5–12. sınıflar için 1. ve 2. dinleme sınavları, A/B kitapçıkları, ses kaydı, PDF &amp; Word belgeleri, değerlendirme ölçeği ve tek tıkla toplu ZIP paketi.</p>
  </div>
  <div class="ls-layout">
   <div class="ls-panel">
    <h3>Sınav seçimi</h3>
    <div class="ls-grid">
     <label>Sınıf<select data-ls="grade"></select></label>
     <label>Tema / Ünite<select data-ls="theme"></select></label>
     <label>Dönem<select data-ls="term"><option value="1">1. dönem</option><option value="2">2. dönem</option></select></label>
     <label>Sınav<select data-ls="examNo"><option value="1">1. dinleme sınavı</option><option value="2">2. dinleme sınavı</option></select></label>
     <label>Kitapçık<select data-ls="variant"><option value="A">A kitapçığı (Standart)</option><option value="B">B kitapçığı (Karışık sıra)</option></select></label>
    </div>
    <div class="ls-meta" data-ls="meta"></div>
    <div class="ls-actions">
     <button type="button" class="primary" data-ls="zipAll">📦 Tüm Paketi İndir (.zip)</button>
     <button type="button" data-ls="csv">Not Birleştirme Çizelgesi (.csv)</button>
    </div>
    <p class="ls-zip-note">ZIP paketi: Öğrenci kâğıdı (PDF + Word), Cevap anahtarı (PDF + Word), Tapescript (PDF + Word), Değerlendirme ölçeği (PDF + Word), %50/%25/%25 Not çizelgesi ve MP3 ses dosyası.</p>
    <p class="ls-status" role="status" data-ls="status"></p>
   </div>
   <div class="ls-panel">
    <h3>Sınıf ses oynatıcısı</h3>
    <div class="ls-player">
     <div class="ls-player-head">
      <strong data-ls="trackTitle">Dinleme kaydı</strong>
      <span class="ls-player-badge" data-ls="playBadge">Hazır</span>
     </div>
     <audio controls preload="metadata" data-ls="audio"></audio>
     <div class="ls-player-controls">
      <button type="button" data-ls="auto2x">MEB 2 Kez Otomatik Çal</button>
      <button type="button" data-ls="speed">Hız: 1.0x</button>
      <button type="button" data-ls="mp3">MP3 indir</button>
     </div>
     <p class="ls-player-status" role="status" data-ls="playerStatus">Ses kaydını doğrudan sınıfta çalabilir veya MP3 olarak indirebilirsiniz.</p>
    </div>
    <p class="ls-meb"><b>MEB Uygulama Esası:</b> Dinleme sınavı tek ders saatinde toplu uygulanır; kayıt 2 kez dinletilir. Dönem notu: <b>%50 Yazılı + %25 Dinleme + %25 Konuşma</b>. <a href="${MEB_GUIDE_URL}" target="_blank" rel="noopener noreferrer">MEB ÖDSGM</a></p>
   </div>
  </div>
  <div class="ls-preview">
   <div class="ls-preview-head">
    <div class="ls-tabs" role="group" aria-label="Belge görünümü">
     ${Object.entries(DOC_LABELS).map(([k,lbl],i)=>`<button type="button" data-ls-doc="${k}" aria-pressed="${i===0?'true':'false'}">${lbl}</button>`).join('')}
    </div>
    <div class="ls-doc-downloads">
     <button type="button" class="primary" data-ls="docPdf">Seçili belge PDF</button>
     <button type="button" data-ls="docWord">Seçili belge Word (.docx)</button>
    </div>
   </div>
   <div class="ls-docs" data-ls="docs"></div>
  </div>
 `;

 const $=k=>root.querySelector(`[data-ls="${k}"]`);
 const gradeSel=$('grade'),themeSel=$('theme'),termSel=$('term'),examNoSel=$('examNo'),variantSel=$('variant'),audio=$('audio');
 const docTabs=[...root.querySelectorAll('[data-ls-doc]')];
 let currentExam=null,activeDoc='student',slowMode=false,autoTimer=null,autoStep=0,renderSeq=0;
 const cache=new Map();

 gradeSel.replaceChildren(...LISTENING_GRADES.map(g=>new Option(`${g}. sınıf`,String(g))));
 gradeSel.value=LISTENING_GRADES.includes(Number(initialGrade))?String(initialGrade):'5';

 function stopAuto(){
  clearInterval(autoTimer);autoTimer=null;autoStep=0;
  $('auto2x').classList.remove('ls-auto-on');
  $('auto2x').textContent='MEB 2 Kez Otomatik Çal';
  $('playBadge').textContent='Hazır';
 }

 function triggerDownload(blob,filename){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }

 function fillThemes(){
  const list=listListeningThemes(gradeSel.value);
  themeSel.replaceChildren(...list.map((e,idx)=>new Option(`${idx+1}. ${e.theme} — ${e.title}`,e.id)));
  rebuildBooklet();
 }

 function rebuildBooklet(){
  stopAuto();
  audio.pause();
  cache.clear();
  const base=findListeningExam(themeSel.value);
  if(!base)return;
  currentExam=buildListeningBooklet(base,{term:termSel.value,examNo:examNoSel.value,variant:variantSel.value});
  $('meta').innerHTML=`<strong>${currentExam.grade}. Sınıf · ${currentExam.term}. Dönem ${currentExam.examNo}. Dinleme Sınavı · Kitapçık ${currentExam.variant}</strong>Tema: ${currentExam.theme} · ${currentExam.title}<br>Kazanım: ${currentExam.outcome} · Part 1 (${currentExam.part1.points} pt) + Part 2 (${currentExam.part2.points} pt) = 100 puan`+(currentExam.variant==='B'?' · B kitapçığında soru sırası karıştırılmıştır (aynı ses kaydı kullanılır).':'');
  $('trackTitle').textContent=`${currentExam.grade}. Sınıf · ${currentExam.theme} (${currentExam.title})`;
  audio.src=currentExam.audio+'?v=1';
  audio.playbackRate=slowMode?0.85:1.0;
  $('playerStatus').textContent='Ses kaydını doğrudan sınıfta çalabilir veya MP3 olarak indirebilirsiniz.';
  void renderDoc(activeDoc);
 }

 async function getEntry(doc){
  if(!isAuthorized())throw Error('Yetkili öğretmen oturumu gerekli.');
  if(!currentExam)throw Error('Önce bir sınav seçin.');
  if(!cache.has(doc)){
   const pages=await listeningPages(currentExam,identity(),doc,{scale:2.4});
   cache.set(doc,{pages,blob:listeningPdf(pages)});
  }
  return cache.get(doc);
 }

 async function renderDoc(doc){
  activeDoc=doc;
  docTabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lsDoc===doc)));
  const seq=++renderSeq;
  $('status').textContent='Önizleme hazırlanıyor…';
  try{
   const {pages}=await getEntry(doc);
   if(seq!==renderSeq)return;
   $('docs').replaceChildren(...pages);
   $('status').textContent=`${DOC_LABELS[doc]} · ${pages.length} A4 sayfa hazır.`;
  }catch(e){
   if(seq===renderSeq)$('status').textContent=e?.message||'Belge önizlemesi hazırlanamadı.';
  }
 }

 async function countPaper(paper){
  await window.dmExamUse?.('listening',paper);
  if(currentExam!==paper||!isAuthorized())throw Error('Sınav değişti. Tekrar dene.');
 }
 const fileSlug=()=>`DijiMedu-Dinleme-${currentExam.grade}-Sinif-D${currentExam.term}-S${currentExam.examNo}-${currentExam.variant}`;

 $('docPdf').onclick=async e=>{
  if(!isAuthorized()||!currentExam){$('status').textContent='Yetkili öğretmen oturumu gerekli.';return;}
  const btn=e.currentTarget,old=btn.textContent;btn.disabled=true;btn.textContent='PDF hazırlanıyor…';
  try{
   const paper=currentExam; const {blob}=await getEntry(activeDoc);await countPaper(paper);
   const name=`${fileSlug()}-${activeDoc}.pdf`;
   const host=window.parent!==window?window.parent:window;
   await deliverRichFile(host,blob,name,pdfDownloadMethod(host,blob,name));
   $('status').textContent=`${DOC_LABELS[activeDoc]} PDF indirildi.`;
  }catch(err){
   $('status').textContent=err?.message||'PDF indirilemedi.';
  }finally{btn.textContent=old;btn.disabled=false;}
 };

 $('docWord').onclick=async()=>{
  if(!isAuthorized()||!currentExam){$('status').textContent='Yetkili öğretmen oturumu gerekli.';return;}
  try{
   const blob=buildListeningDocx(currentExam,identity(),activeDoc);
   await countPaper(currentExam);triggerDownload(blob,`${fileSlug()}-${activeDoc}.docx`);
   $('status').textContent=`${DOC_LABELS[activeDoc]} Word (.docx) indirildi.`;
  }catch(err){
   $('status').textContent=err?.message||'Word belgesi hazırlanamadı.';
  }
 };

 $('zipAll').onclick=async e=>{
  if(!isAuthorized()||!currentExam){$('status').textContent='Yetkili öğretmen oturumu gerekli.';return;}
  const btn=e.currentTarget,old=btn.textContent;btn.disabled=true;btn.textContent='ZIP paketi hazırlanıyor…';
  $('status').textContent='PDF, Word, Tapescript, Değerlendirme Ölçeği, Not Çizelgesi ve MP3 birleştiriliyor…';
  try{
   const paper=currentExam;const zipBlob=await buildListeningZipBundle(paper,identity());await countPaper(paper);
   triggerDownload(zipBlob,`${fileSlug()}-TUM-PAKET.zip`);
   $('status').textContent='Tüm dinleme sınavı paketi (.zip) başarıyla indirildi!';
  }catch(err){
   $('status').textContent=err?.message||'ZIP paketi oluşturulamadı.';
  }finally{btn.textContent=old;btn.disabled=false;}
 };

 $('csv').onclick=async()=>{
  if(!currentExam)return;try{await countPaper(currentExam)}catch(e){$('status').textContent=e.message;return}
  triggerDownload(buildGradeMergeCsv(currentExam,identity()),`${fileSlug()}-Not-Birlestirme.csv`);
  $('status').textContent='MEB %50/%25/%25 Not Birleştirme Çizelgesi indirildi.';
 };

 $('mp3').onclick=async()=>{
  if(!currentExam)return;try{await countPaper(currentExam)}catch(e){$('status').textContent=e.message;return}
  const a=document.createElement('a');
  a.href=currentExam.audio+'?v=1';
  a.download=`${fileSlug()}-Ses.mp3`;
  a.click();
  $('playerStatus').textContent='MP3 ses dosyası indiriliyor…';
 };

 $('speed').onclick=()=>{
  slowMode=!slowMode;
  audio.playbackRate=slowMode?0.85:1.0;
  $('speed').textContent=slowMode?'Hız: 0.85x (Yavaş)':'Hız: 1.0x';
 };

 $('auto2x').onclick=()=>{
  if(autoStep>0){audio.pause();stopAuto();$('playerStatus').textContent='Otomatik dinletme durduruldu.';return;}
  autoStep=1;
  $('auto2x').classList.add('ls-auto-on');
  $('auto2x').textContent='Otomatik Çalmayı Durdur';
  $('playBadge').textContent='1. Dinleme';
  $('playerStatus').textContent='1. Dinleme çalınıyor… Bitince 15 sn bekleme sonrası 2. dinleme otomatik başlayacak.';
  audio.currentTime=0;
  audio.playbackRate=slowMode?0.85:1.0;
  audio.play().catch(()=>{$('playerStatus').textContent='Ses çalınamadı. Tarayıcı ses iznini kontrol edin.';stopAuto();});
 };

 audio.onended=()=>{
  if(autoStep===1){
   autoStep=2;
   let left=15;
   $('playBadge').textContent=`Bekleme (${left} sn)`;
   $('playerStatus').textContent=`1. Dinleme bitti. 2. Dinleme ${left} saniye sonra otomatik başlayacak…`;
   autoTimer=setInterval(()=>{
    left--;
    if(left>0){
     $('playBadge').textContent=`Bekleme (${left} sn)`;
     $('playerStatus').textContent=`1. Dinleme bitti. 2. Dinleme ${left} saniye sonra otomatik başlayacak…`;
    }else{
     clearInterval(autoTimer);autoTimer=null;
     $('playBadge').textContent='2. Dinleme';
     $('playerStatus').textContent='2. Dinleme çalınıyor…';
     audio.currentTime=0;
     audio.play().catch(()=>stopAuto());
    }
   },1000);
  }else if(autoStep===2){
   stopAuto();
   $('playBadge').textContent='Tamamlandı';
   $('playerStatus').textContent='2. Dinleme tamamlandı. Sınav kâğıtlarını toplayabilirsiniz.';
  }
 };

 gradeSel.onchange=fillThemes;
 themeSel.onchange=rebuildBooklet;
 termSel.onchange=rebuildBooklet;
 examNoSel.onchange=rebuildBooklet;
 variantSel.onchange=rebuildBooklet;
 docTabs.forEach(b=>b.onclick=()=>renderDoc(b.dataset.lsDoc));
 fillThemes();

 return {
  clear(){stopAuto();audio.pause();},
  refresh(){cache.clear();void renderDoc(activeDoc);}
 };
}
