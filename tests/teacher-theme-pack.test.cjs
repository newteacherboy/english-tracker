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
test('Classroom Rules balances dictionary cards, flows compatible sections and exports a separate answer key',async()=>{
 const theme=catalog.find(t=>t.grade===4&&t.unit===1);
 const edition=require('../ingilizce/theme-pack/editions/4-01-v1.json');
 const data=core.selection(theme,25,edition);
 assert.equal(data.words.length,25);
 assert.equal(data.words[0].en,'board');
 assert.equal(data.words.findIndex(w=>w.en==='window'),19);
 const labels=core.EDITORIAL_SECTIONS.map(([id])=>id).filter(id=>id!=='key');
 const render=(ids,answerOnly=false)=>core.compose({theme,edition,selected:new Set(ids),data,answerOnly},factory);
 const full=render(labels);
 assert.deepEqual([...new Set(full.pageSections.flatMap(p=>p.sections))],labels);
 assert(full.pageSections.some(p=>p.sections.join(',')==='examples,dialogues'));
 assert.equal(full.pageSections.filter(p=>p.section==='assessment').length,1);
 const words=full.pages.filter((_,i)=>full.pageSections[i].section==='words');
 assert.deepEqual(words.map(page=>page.filter(item=>item.size===2.8&&/^\d+$/.test(item.value)).length),[13,12]);
 const pdf=await PDFDocument.load(await full.blob().arrayBuffer());
 assert.equal(pdf.getPageCount(),full.pages.length);
 for(const page of full.pages){
  assert(page.some(item=>item.value==='DijiMedu'));
  assert(!page.some(item=>item.value==='ENGLISH'));
  assert(page.some(item=>item.value==='DijiMedu - App Store/Play Store'));
  assert(page.some(item=>/^dijimedu\.com - \d{4}-\d{4}$/.test(item.value)));
  for(const item of page){
   assert(item.x>=0&&item.y>=0);
   assert(item.x+(item.width||0)<=210.01);
   assert(item.y+(item.height||0)<=297.01);
  }
 }
 const content=r=>r.pages.flatMap(p=>p.map(i=>i.value)).filter(Boolean).join(' ');
 assert.match(content(full),/Today is poster day/);
 assert.doesNotMatch(content(full),/Answer key|Dinleme metni|Listen, Speak/);
 const paper=render(['assessment']);
 const choices=paper.pages[0].filter(item=>item.type==='text'&&/^[ABC]\)/.test(item.value));
 assert.equal(choices.length,18);
 assert(choices[0].y<choices[1].y&&choices[1].y<choices[2].y);
 const key=render(['assessment'],true);
 assert.deepEqual([...new Set(key.pageSections.map(p=>p.section))],['key']);
 assert.match(content(key),/Answer key/);
 assert.doesNotMatch(content(key),/The class poster|Vocabulary & language practice/);
});
