/* Shared PDF engines, called from an isolated headless page. No service keys here. */
window.DMMaterialRenderer={async render(job,lessonData){
 const {kind,snapshot:s}=job,signal=AbortSignal.timeout(120000),ws=window.DMTeacherWorksheet,pdf=window.DMTeacherWorksheetPDF;
 const brand=await ws.officialPapi(signal,{transparent:kind==='theme-pack'});
 const factory=await pdf.engine();
 if(kind==='worksheet'){
  const q=window.DMTeacherWorksheetQuestions;
  if(!Array.isArray(s.pool)||!Array.isArray(s.units)||!Array.isArray(s.questions)||!Array.isArray(s.selectedTypes)||!Number.isInteger(s.count)||s.count<1||s.count>50)throw Error('Geçersiz çalışma şablonu.');
  const pool=[...new Map([...s.pool,...s.questions].map(x=>[x.type+':'+x.targetId,x])).values()];
  const variants=q.freshSets(pool,s.units,s.count,s.selectedTypes,[s.questions.map(x=>[x.targetId,x.type])]);
  if(!variants.length)throw Error('Bu şablonda yeterli farklı soru yok.');
  const selected=variants[0].set, images=new Map();
  for(const x of selected)if(x.src&&!images.has(x.src))images.set(x.src,ws.printableImage(await ws.openImage(x.src,signal)));
  const layout=pdf.compose({grade:s.grade,selectedUnits:s.units,unitTitle:n=>n+'. Ünite',questions:selected,images,materialIdentity:job.identity,brandImage:brand},factory);
  if(!layout.student.pages.length)throw Error('Çalışma boş.');
  return [layout.blob(layout.student),layout.blob(layout.key)];
 }
 if(kind==='lesson-book'){
  const module=window.DMTeacherLessonBook,selected=new Set(s.selected);
  if(!Array.isArray(lessonData)||!lessonData.length||lessonData.length!==s.chosen.length)throw Error('Ders içerikleri eksik.');
  const topics=lessonData.map(({topic,data})=>module.normalize(topic,data,selected));
  if(s.category==='vocab'&&selected.has('rules'))for(const topic of topics)await module.illustrate(topic,signal);
  if((selected.has('test')||selected.has('key'))&&topics.some(t=>!t.questions.length))throw Error('Ders testleri eksik.');
  const layout=module.compose({topics,level:s.level,category:s.category,selected,bilingual:s.bilingual,compact:s.compact,materialIdentity:job.identity,brandImage:brand},factory);
  return [layout.blob()];
 }
 if(kind==='theme-pack')return window.DMTeacherThemePack.renderAutomation(s,brand,signal,job.identity);
 throw Error('Bilinmeyen şablon türü.');
}};
