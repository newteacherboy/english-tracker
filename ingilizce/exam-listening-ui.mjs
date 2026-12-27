// DijiMedu Listening Exam Studio UI (Grades 5-12, 64 original sets, MEB 2x classroom player, A4 PDF & grade-merge CSV).
import {LISTENING_GRADES,listListeningExams,findListeningExam,MEB_GUIDE_URL} from './exam-listening-data.mjs?v=1';
import {listeningPages,listeningPdf,buildGradeMergeCsv} from './exam-listening-pdf.mjs?v=1';
import {deliverRichFile,pdfDownloadMethod} from './exam-rich-ui.mjs?v=25';

export function mountListening(root,{isAuthorized,identity},initialGrade=5){
 root.innerHTML=`
  <div class="ls-hero">
   <h2>Dinleme sınavı stüdyosu</h2>
   <p>5–12. sınıflar için her döneme 4’er özgün dinleme sınavı, yapay zekâ destekli İngilizce ses kaydı, öğrenci kâğıdı, tapescript/cevap anahtarı ve MEB %50/%25/%25 not birleştirme çizelgesi.</p>
  </div>
  <div class="ls-layout">
   <div class="ls-panel">
    <h3>Sınav seçimi</h3>
    <div class="ls-grid">
     <label>Sınıf<select data-ls="grade"></select></label>
     <label>Dönem<select data-ls="term"><option value="1">1. dönem</option><option value="2">2. dönem</option></select></label>
     <label>Özgün set<select data-ls="set"></select></label>
    </div>
    <div class="ls-meta" data-ls="meta"></div>
    <div class="ls-actions">
     <button type="button" class="primary" data-ls="studentPdf">Öğrenci PDF indir</button>
     <button type="button" data-ls="teacherPdf">Öğretmen Paketi PDF (Metin + Anahtar)</button>
     <button type="button" data-ls="csv">Not Birleştirme Çizelgesi (.csv)</button>
    </div>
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
    <p class="ls-meb"><b>MEB Uygulama Esası:</b> Dinleme sınavı tek ders saatinde toplu uygulanır; kayıt genellikle 2 kez dinletilir. Dönem notu: <b>%50 Yazılı + %25 Dinleme + %25 Konuşma</b>. <a href="${MEB_GUIDE_URL}" target="_blank" rel="noopener noreferrer">MEB ÖDSGM</a></p>
   </div>
  </div>
  <div class="ls-preview">
   <div class="ls-preview-head">
    <h3 style="margin:0;font-size:17px">A4 Belge önizlemesi</h3>
    <div class="ls-tabs" role="group" aria-label="Belge görünümü">
     <button type="button" data-ls-doc="student" aria-pressed="true">Öğrenci kâğıdı</button>
     <button type="button" data-ls-doc="teacher" aria-pressed="false">Tapescript & Cevap anahtarı</button>
    </div>
   </div>
   <div class="ls-docs" data-ls="docs"></div>
  </div>
 `;

 const $=k=>root.querySelector(`[data-ls="${k}"]`);
 const gradeSel=$('grade'),termSel=$('term'),setSel=$('set'),audio=$('audio');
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

 function fillSets(){
  const list=listListeningExams(gradeSel.value,termSel.value);
  setSel.replaceChildren(...list.map(e=>new Option(`Set ${e.setNo} · ${e.theme} — ${e.title}`,e.id)));
  selectExam(list[0]?.id);
 }

 function selectExam(id){
  stopAuto();
  audio.pause();
  cache.clear();
  currentExam=findListeningExam(id);
  if(!currentExam)return;
  $('meta').innerHTML=`<strong>${currentExam.grade}. Sınıf · ${currentExam.term}. Dönem · Set ${currentExam.setNo}</strong>Tema: ${currentExam.theme} · ${currentExam.title}<br>Kazanım: ${currentExam.outcome} · Part 1 (${currentExam.part1.points} pt) + Part 2 (${currentExam.part2.points} pt) = 100 puan`;
  $('trackTitle').textContent=`${currentExam.grade}. Sınıf · Set ${currentExam.setNo} (${currentExam.title})`;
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
   $('status').textContent=`${pages.length} A4 sayfa hazır.`;
  }catch(e){
   if(seq===renderSeq)$('status').textContent=e?.message||'Belge önizlemesi hazırlanamadı.';
  }
 }

 async function downloadDoc(doc,btn){
  if(!isAuthorized()||!currentExam){$('status').textContent='Yetkili öğretmen oturumu gerekli.';return;}
  const old=btn.textContent;btn.disabled=true;btn.textContent='PDF hazırlanıyor…';
  try{
   const {blob}=await getEntry(doc);
   const name=`DijiMedu-Dinleme-${currentExam.grade}-D${currentExam.term}-Set${currentExam.setNo}-${doc==='teacher'?'Ogretmen':'Ogrenci'}.pdf`;
   const host=window.parent!==window?window.parent:window;
   const method=pdfDownloadMethod(host,blob,name);
   await deliverRichFile(host,blob,name,method);
   $('status').textContent='PDF indirme başlatıldı.';
  }catch(e){
   $('status').textContent=e?.message||'PDF indirilemedi.';
  }finally{
   btn.textContent=old;btn.disabled=false;
  }
 }

 $('studentPdf').onclick=e=>downloadDoc('student',e.currentTarget);
 $('teacherPdf').onclick=e=>downloadDoc('teacher',e.currentTarget);
 $('csv').onclick=()=>{
  if(!currentExam)return;
  const blob=buildGradeMergeCsv(currentExam,identity());
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`DijiMedu-Not-Birlestirme-${currentExam.grade}-Sinif-D${currentExam.term}.csv`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  $('status').textContent='MEB %50/%25/%25 Not Birleştirme Çizelgesi indirildi.';
 };

 $('mp3').onclick=()=>{
  if(!currentExam)return;
  const a=document.createElement('a');
  a.href=currentExam.audio+'?v=1';
  a.download=`DijiMedu-Dinleme-${currentExam.grade}-D${currentExam.term}-Set${currentExam.setNo}.mp3`;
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

 gradeSel.onchange=fillSets;
 termSel.onchange=fillSets;
 setSel.onchange=()=>selectExam(setSel.value);
 docTabs.forEach(b=>b.onclick=()=>renderDoc(b.dataset.lsDoc));
 fillSets();

 return {
  clear(){stopAuto();audio.pause();},
  refresh(){cache.clear();void renderDoc(activeDoc);}
 };
}
