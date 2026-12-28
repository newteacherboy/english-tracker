import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {grades,themes,programme,makeSpeakingExam,rubric,quickScores} from '../ingilizce/exam-speaking-data.mjs';
import {speakingPages,speakingPdf,buildSpeakingDocx,buildSpeakingZipBundle} from '../ingilizce/exam-speaking-pdf.mjs';

test('68 themes use independently authored prepared and unprepared banks with outcome mappings',()=>{
 assert.deepEqual(grades,[5,6,7,8,9,10,11,12]);
 assert.equal(Object.values(themes).flat().length,68);
 assert.equal(themes[7][1].title,'Classroom Life & Learning');
 assert.equal(themes[8][0].title,'Friendship');
 assert.equal(themes[12][0].title,'Music');
 assert.match(programme(11),/Maarif/);assert.match(programme(8),/Mevcut/);
 const ids=new Set();
 for(const g of grades)for(const theme of themes[g]){
  assert.equal(theme.tasks.length,2);assert.equal(theme.preparedTasks.length,2);
  const tasks=[...theme.tasks,...theme.preparedTasks];assert.equal(new Set(tasks.map(t=>t.title)).size,4);assert.equal(new Set(tasks.map(t=>t.prompts.join('|'))).size,4);
  for(const task of tasks){assert(!ids.has(task.id));ids.add(task.id);assert.equal(task.prompts.length,3);assert(task.prompts.every(q=>q.length<=100));assert(task.follow&&task.context&&task.visual.length>=2);
   assert.equal(task.mapping.promptCodes.length,3);assert(task.mapping.followCode);assert.match(task.mapping.source,/^https:\/\/(tymm|mufredat)\.meb\.gov\.tr/);
   assert.equal(task.mapping.book.chapter,theme.title);
   if([7,11].includes(g)){assert.equal(task.mapping.book.status,'edition-pending');assert.equal(task.mapping.book.range,null);}
   else{assert.equal(task.mapping.book.status,'chapter-index');assert.match(task.mapping.book.range,/^\d+–\d+$/);}
  }
 }
 assert.equal(ids.size,272);
});
test('modes have separate planning and speaking time; task counts and variants are validated',()=>{
 const e=makeSpeakingExam({grade:7,theme:2,mode:'unprepared',term:2});assert.equal(e.seconds,120);assert.equal(e.planning,60);assert.equal(e.term,2);
 const prepared=makeSpeakingExam({grade:9,theme:1,mode:'prepared',count:1,seconds:150});assert.equal(prepared.planning,null);assert.equal(prepared.seconds,150);
 const alternate=makeSpeakingExam({grade:9,theme:1,mode:'prepared',count:1,variant:1});assert.notEqual(prepared.tasks[0].id,alternate.tasks[0].id);assert.equal(prepared.tasks[0].mode,'prepared');const same=makeSpeakingExam({grade:9,theme:1,mode:'unprepared'});assert(same.tasks.every(t=>t.id!==prepared.tasks[0].id));
 for(const selection of [{grade:1},{theme:99},{count:3},{term:3},{seconds:125},{mode:'other'},{language:'other'}])assert.throws(()=>makeSpeakingExam({grade:7,theme:2,mode:'prepared',...selection}));
});
test('both MEB scoring models total 100 and use authentic score steps',()=>{
 assert.deepEqual(rubric.map(r=>r.slice(2,5)),[[20,13,7],[20,13,7],[20,13,7],[15,10,5],[15,10,5],[10,7,3]]);
 assert.equal(rubric.reduce((sum,r)=>sum+r[2],0),100);
 assert.deepEqual(quickScores[0],[4,8,12,16,20]);assert.deepEqual(quickScores[3],[3,6,9,12,15]);assert.deepEqual(quickScores[5],[2,4,6,8,10]);
 assert.equal(quickScores.reduce((sum,r)=>sum+r.at(-1),0),100);
});
test('unprepared advance briefing excludes task prompt and teacher-only follow-up',async()=>{
 const canvases=[];
 const old=globalThis.document;
 globalThis.document={createElement(){const calls=[];const ctx={font:'12px Arial',scale(){},fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(s){calls.push(s)},measureText(s){return {width:String(s).length*(Number(this.font.match(/(\d+)px/)?.[1]||12)*.48)}}};const canvas={getContext:()=>ctx,setAttribute(){},toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q==',calls};canvases.push(canvas);return canvas}};
 try{
  const exam=makeSpeakingExam({grade:7,theme:2,mode:'unprepared'});const brief=speakingPages(exam,{},'brief',1);
  assert.equal(brief.length,2);const printed=brief.flatMap(c=>c.calls).join(' ');
  for(const t of exam.tasks){assert(!printed.includes(t.title));assert(!printed.includes(t.follow));assert(!printed.includes(t.context));}
  const student=speakingPages(exam,{},'tasks',1);assert.equal(student.length,2);assert(!student.flatMap(c=>c.calls).join(' ').includes(exam.tasks[0].follow));
  const teacher=speakingPages(exam,{},'teacher',1);assert.equal(teacher.length,6);assert(teacher.flatMap(c=>c.calls).join(' ').includes(exam.tasks[0].follow));
  const scores=speakingPages({...exam,language:'en'}, {},'scores',1);assert.equal(scores.length,3);
  const translated=scores.flatMap(c=>c.calls).join(' ');assert(translated.includes('Speaking assessment rubric'));assert(translated.includes('Interaction'));assert(translated.includes('TOTAL SCORE / 100'));assert(!translated.includes('Ölçüt'));
  const mapped=teacher.flatMap(c=>c.calls).join(' ');assert(mapped.includes('ENG.7.2.S4'));assert(mapped.includes('ENG.7.2.S5'));assert(mapped.includes('Güncel kitap baskısı'));
  const pdf=speakingPdf(student);assert.equal(pdf.type,'application/pdf');assert((await pdf.text()).startsWith('%PDF-1.4'));
  for(const doc of ['tasks','brief','teacher','scores']){
   const docx=buildSpeakingDocx(exam,{school:'Test Okulu',author:'Öğretmen'},doc);
   assert.equal(docx.type,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
   const b=new Uint8Array(await docx.arrayBuffer());assert.equal(b[0],0x50);assert.equal(b[1],0x4b);
  }
  const zip=await buildSpeakingZipBundle(exam,{school:'Test Okulu',author:'Öğretmen'},{scale:1});
  assert.equal(zip.type,'application/zip');
  const zText=new TextDecoder('latin1').decode(new Uint8Array(await zip.arrayBuffer()));
  for(const fn of ['01-Gorev-Kartlari.pdf','01-Gorev-Kartlari.docx','02-Ogrenci-Yonergesi-ve-Olcek.pdf','02-Ogrenci-Yonergesi-ve-Olcek.docx','03-Ogretmen-Degerlendirme-Paketi.pdf','03-Ogretmen-Degerlendirme-Paketi.docx','04-Not-Birlestirme-Cizelgesi-50-25-25.csv','05-Puanlama-Formlari.pdf','05-Puanlama-Formlari.docx']){
   assert.ok(zText.includes(fn),'ZIP missing '+fn);
  }
 }finally{globalThis.document=old}
});
test('dashboard isolates speaking route and retains authorization',()=>{
 const code=fs.readFileSync(new URL('../ingilizce/exam-dashboard.js',import.meta.url),'utf8');
 const ctx={};vm.createContext(ctx);vm.runInContext(code,ctx);
 const ids=Object.fromEntries(['examHome','examLegacy','examSpeaking','examRich','examToolbar','examRouteTitle','examAccess','examBack'].map(id=>[id,{hidden:false,textContent:''}]));
 const buttons=['rich','written','speak'].map(route=>({dataset:{examRoute:route},disabled:false}));
 let allowed=false,opens=0,leaves=0;
 const dash=ctx.DMExamDashboard.mount({querySelector:s=>ids[s.slice(1)],querySelectorAll:()=>buttons},{canUse:()=>allowed,onSpeak:()=>{opens++},onLegacy:()=>{throw Error('Legacy route invoked')},onLeave:()=>{leaves++}});
 assert(!dash.navigate('speak'));assert(ids.examSpeaking.hidden);allowed=true;dash.update();assert(dash.navigate('speak'));
 assert.equal(opens,1);assert(!ids.examSpeaking.hidden&&ids.examLegacy.hidden&&ids.examRich.hidden);
 allowed=false;dash.update();assert.equal(leaves,1);assert(ids.examSpeaking.hidden);assert.equal(dash.route,'home');
});


test('all theme, mode, language and visual combinations fit A4 document boundaries',()=>{
 const old=globalThis.document;
 globalThis.document={createElement(){const ctx={font:'12px Arial',scale(){},fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},measureText(s){return {width:String(s).length*(Number(this.font.match(/(\d+)px/)?.[1]||12)*.52)}}};return {getContext:()=>ctx,setAttribute(){}}}};
 try{
  for(const grade of grades)for(const {id:theme} of themes[grade])for(const mode of ['prepared','unprepared'])for(const language of ['tr','en'])for(const visual of [true,false]){
   const exam=makeSpeakingExam({grade,theme,mode,language,visual});
   for(const scale of mode==='unprepared'?['analytic','quick']:['analytic']){
    exam.scale=scale;
    for(const doc of ['tasks','brief','teacher','scores'])assert.doesNotThrow(()=>speakingPages(exam,{school:'Cumhuriyet Ortaokulu ve Anadolu Lisesi İngilizce Zümresi',author:'İngilizce Öğretmeni'},doc,.5),[grade,theme,mode,language,visual,scale,doc].join('/'));
   }
  }
 }finally{globalThis.document=old}
});
