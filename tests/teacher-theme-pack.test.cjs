const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const core=require('../ingilizce/teacher-theme-pack.js'),data=require('../ingilizce/theme-pack/catalog-v1.json');
const {jsPDF}=require('../ingilizce/vendor/jspdf-2.5.1.min.js');
const {PDFDocument}=require('../ingilizce/vendor/pdf-lib-1.17.1.min.js');
const fonts=['Regular','Bold'].map(x=>[x,fs.readFileSync('ingilizce/worksheet-fonts/NotoSans-'+x+'.ttf').toString('base64')]);
const factory=()=>{const p=new jsPDF({unit:'mm',format:'a4',compress:true});for(const [name,bytes] of fonts){p.addFileToVFS(name+'.ttf',bytes);p.addFont(name+'.ttf','WorksheetNoto',name==='Bold'?'bold':'normal');}return p;};
const catalog=core.themeCatalog(data),all=new Set(core.SECTIONS.map(x=>x[0]));
test('2026–2027 primary and middle school catalogue: 58 themes, no grade 1 or future grade 7 units',()=>{
 assert.equal(catalog.length,58);assert.deepEqual([2,3,4,5,6,7,8].map(g=>catalog.filter(t=>t.grade===g).length),[6,6,10,8,8,10,10]);
 assert.equal(catalog.find(t=>t.grade===7&&t.unit===1).title,'Appearance and Personality');
 assert.equal(catalog.find(t=>t.grade===7&&t.unit===10).title,'Planets');
 for(const t of catalog){assert(t.words.length>=24,t.title);assert(t.examples.length>=4,t.title);assert(t.grammar&&t.task&&t.goal);assert(t.words.every(w=>w.en&&w.tr));}
});
test('all 58 bank layouts export a PDF with all available sections and A4 bounds',async()=>{
 for(const t of catalog){
  const d=core.selection(t,50),result=core.compose({theme:t,selected:all,data:d,questionCount:16},factory);
  for(const [key] of core.SECTIONS)assert(result.pageSections.some(s=>s.section===key),t.title+' missing '+key);
  assert(result.pages.length>=9,t.title);
  for(const p of result.pages)for(const i of p){assert(i.x>=-.01&&i.y>=-.01,t.title+' '+i.value);assert(i.x+(i.width||0)<=210.01,t.title+' '+i.value);assert(i.y+(i.height||0)<=297.01,t.title+' '+i.value);}
  const pdf=await PDFDocument.load(await result.blob().arrayBuffer());
  assert.equal(pdf.getPageCount(),result.pages.length,t.title);
  assert(pdf.getPages().every(page=>Math.abs(page.getWidth()-595.28)<.1&&Math.abs(page.getHeight()-841.89)<.1),t.title);
 }
});
test('user selection does not include unrelated sections or answer keys; mono PDF remains legible',async()=>{
 const t=catalog.find(t=>t.grade===4&&t.unit===3),d=core.selection(t,25),selected=new Set(['words','grammar','key']);
 const result=core.compose({theme:t,selected,data:d,paper:'mono'},factory);
 assert(result.pageSections.every(s=>['words','grammar'].includes(s.section)));const pdf=await PDFDocument.load(await result.blob().arrayBuffer());assert.equal(pdf.getPageCount(),result.pages.length);
});
test('approved family publication has all 14 original pages; selections preserve ordering',async()=>{
 const t=catalog.find(t=>t.grade===5&&t.unit===4);assert(core.isReference(t));assert.deepEqual(core.referencePages(new Set(['grammar','cover','practice'])),[1,6,7,8,9,11,12]);
 const pdf=await PDFDocument.load(fs.readFileSync('ingilizce/theme-pack/family-life/book.pdf'));assert.equal(pdf.getPageCount(),14);
 for(let p=1;p<=14;p++)assert(fs.existsSync('ingilizce/theme-pack/family-life/page-'+String(p).padStart(2,'0')+'.jpg'));
});
test('workspace retains first two content producers and registers third',()=>{
 const source=fs.readFileSync('ingilizce/teacher-workspace.js','utf8');
 assert.match(source,/card\('Çalışma Kâğıdı'/);assert.match(source,/card\('Ders Anlatım Föyü'/);assert.match(source,/card\('Görselli Tema Föyü'/);
});
test('Classroom Rules pilot has a selectable reading passage, listening script and unit test',async()=>{
 const theme=catalog.find(t=>t.grade===4&&t.unit===1);
 const edition=require('../ingilizce/theme-pack/editions/4-01-v1.json');
 const data=core.selection(theme,25,edition);
 assert.equal(data.words.length,25);
 assert.equal(data.words[0].en,'board');
 assert.equal(data.words.findIndex(w=>w.en==='window'),19);
 const labels=core.EDITORIAL_SECTIONS.map(([id])=>id);
 const render=ids=>core.compose({theme,edition,selected:new Set(ids),data},factory);
 const full=render(labels);
 assert.deepEqual([...new Set(full.pageSections.map(p=>p.section))],labels);
 assert(full.pages.length>=14&&full.pages.length<=20);
 const pdf=await PDFDocument.load(await full.blob().arrayBuffer());
 assert.equal(pdf.getPageCount(),full.pages.length);
 for(const page of full.pages)for(const item of page){
  assert(item.x>=0&&item.y>=0);
  assert(item.x+(item.width||0)<=210.01);
  assert(item.y+(item.height||0)<=297.01);
 }
 const content=r=>r.pages.flatMap(p=>p.map(i=>i.value)).filter(Boolean).join(' ');
 const student=render(['reading','listening','assessment']);
 assert.match(content(student),/Today is poster day/);
 assert.doesNotMatch(content(student),/Teacher: Open your book at page forty/);
 const teacher=render(['listening','key']);
 assert.match(content(teacher),/Teacher: Open your book at page forty/);
 assert.doesNotMatch(content(teacher),/The class poster|Unit check/);
 assert.deepEqual([...new Set(teacher.pageSections.map(p=>p.section))],['listening','key']);
});
