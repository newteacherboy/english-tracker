const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const CORE=require('../ingilizce/learning-core.js'),SCHOOL=require('../ingilizce/school-curriculum.js');
const words=[{en:'book',tr:'kitap'},{en:'good morning',tr:'günaydın'},{en:'classroom',tr:'derslik'},{en:'Friday',tr:'Cuma'}],tasks=SCHOOL.build(words,words,220151),source=fs.readFileSync('ingilizce/thematic-learning.js','utf8');
const settle=async()=>{for(let i=0;i<6;i++)await new Promise(r=>setTimeout(r,2));};
function random(){let n=271828;return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};}
async function fixture(slot,rng=random(),recovery=false,deck=tasks,stopWords=words,grade=2){
 const dom=new JSDOM('<button>Parkur</button>',{url:'https://route.test/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,calls=[];let cursor=slot,version=0;
 w.requestAnimationFrame=()=>1;w.cancelAnimationFrame=()=>{};w.matchMedia=()=>({matches:false});w.aktifOgrenciAdi='Ada';w.localStorage.setItem('ing_token','fixture');w.DMLearningCore={...CORE,presentation:()=>CORE.presentation(rng)};w.apiURL='/api';w.speechSynthesis={cancel(){},speak(){}};const timeout=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>timeout(fn,ms===650?0:ms,...args);
 const view=extra=>({ok:true,cursor,version,deckVersion:9,finished:cursor>=12,wallet:{energy:25,energyMax:25,gold:0,combo:0},...(recovery?{needsRecovery:true,recovery:{step:0,prompt:'kitap',options:['book','classroom','Friday']}}:{}),...extra});
 const bridge={chapter:{id:220151,number:220151,routeNumber:1,cefr:grade+'. Sınıf',theme:'1. Ünite',cards:stopWords,examples:[],schoolTasks:deck},session:view(),entryMeta:{title:'Okul Yolum'},async request(action,payload){if(action==='advance'){calls.push(payload.answer);const g=SCHOOL.grade(deck[cursor],payload.answer);assert(g.valid);if(g.correct){cursor++;version++;}return view({accepted:g.correct,correct:g.correct});}return view();},finish(){}};
 try{
 if(grade>=9){
  w.eval(fs.readFileSync('ingilizce/route-questions.js','utf8'));
  const manifest=require('../ingilizce/parkur-word-pool-v1.json');
  w.fetch=async()=>({ok:true,json:async()=>manifest});
  // Simulate successful browser decoding; the catalog and teaching resolver are real.
  const src=Object.getOwnPropertyDescriptor(w.HTMLImageElement.prototype,'src');
  Object.defineProperty(w.HTMLImageElement.prototype,'src',{...src,set(value){src.set.call(this,value);w.queueMicrotask(()=>this.dispatchEvent(new w.Event('load')));}});
  // A shared pool can return an absolute URL when the script is loaded from the CDN.
  w.DMWordImagePool.localArt=(en,tr)=>en&&tr?'https://route.test/ingilizce/assets/word-images/fixture.webp':null;
  w.dmRoutePracticeFlight={prepare(){},cancel(){},play(){throw Error('Unexpected illustrated transition');}};
 }
 w.eval(source);await w.dmThematicLearning.openSchool(bridge);if(grade>=9)assert.equal(w.document.querySelector('.ml-entry img'),null);w.document.querySelector('.ml-entry-start').click();await settle();return {w,calls,close:()=>w.close()};
 }catch(error){w.close();throw error;}
}
test('real choice buttons vary across attempts and still submit canonical answer values',async()=>{const rng=random(),orders=new Set();for(let i=0;i<12;i++){const f=await fixture(2,rng);try{const buttons=[...f.w.document.querySelectorAll('[data-answer]')];assert.equal(buttons.length,tasks[2].options.length);orders.add(buttons.map(b=>b.textContent).join('|'));f.w.document.querySelector('[data-answer="'+tasks[2].options.indexOf(tasks[2].answer)+'"]').click();f.w.document.querySelector('.ml-actions button').click();await settle();assert.equal(f.calls[0],tasks[2].answer);}finally{f.close();}}assert(orders.size>=3);});
test('fallback order tiles stay stable when redrawn and preserve canonical indices',async()=>{const onlyTarget=words.filter(w=>w.en===tasks[8].answer);const f=await fixture(8,random(),false,tasks,onlyTarget);try{const read=()=>[...f.w.document.querySelectorAll('[data-token]')].map(b=>b.dataset.token);const before=read();f.w.document.querySelector('[data-clear]').click();assert.deepEqual(read(),before);tasks[8].tokens.forEach((_,i)=>f.w.document.querySelector('[data-token="'+i+'"]').click());f.w.document.querySelector('[data-check]').click();await settle();assert.equal(f.calls[0],tasks[8].answer);}finally{f.close();}});
test('spelling choices contain two similar spellings and require confirmation',async()=>{
 const f=await fixture(10);try{
  const d=f.w.document,t=tasks[10],buttons=[...d.querySelectorAll('[data-spelling-choice]')];
  assert.equal(buttons.length,2);assert.equal(d.querySelector('.ml-eyebrow').textContent,'Doğru Yazımı Bul');
  assert(d.querySelector('.ml-speech').textContent.includes(t.tr));assert.equal(d.querySelector('[data-letter-token]'),null);
  assert(d.querySelector('[data-spelling-check]').disabled);
  buttons.find(b=>b.textContent===t.answer).click();assert.equal(f.calls.length,0);
  d.querySelector('[data-spelling-check]').click();await settle();
  assert.equal(f.calls[0],t.answer);assert(SCHOOL.grade(t,f.calls[0]).correct);
 }finally{f.close();}
});
test('fallback review choices vary without changing the answer array sent to the server',async()=>{const rng=random(),patterns=new Set(),deck=tasks.map(t=>t.kind==='review'?{...t,textOnly:true}:t);for(let attempt=0;attempt<12;attempt++){const f=await fixture(11,rng,false,deck);try{const positions=[];for(const card of tasks[11].cards){const buttons=[...f.w.document.querySelectorAll('[data-review-choice]')],right=buttons.find(b=>b.textContent===card.tr);positions.push(buttons.indexOf(right));right.click();await settle();}patterns.add(positions.join(''));assert.deepEqual(Array.from(f.calls[0]),tasks[11].cards.map(c=>c.tr));}finally{f.close();}}assert(patterns.size>=5);});
test('recovery choices use shuffled canonical indices too',async()=>{const rng=random(),orders=new Set();for(let i=0;i<10;i++){const f=await fixture(11,rng,true);try{const buttons=[...f.w.document.querySelectorAll('[data-recovery-choice]')];assert.equal(buttons.length,3);orders.add(buttons.map(b=>b.textContent).join('|'));for(const b of buttons)assert.equal(b.textContent,['book','classroom','Friday'][+b.dataset.recoveryChoice]);}finally{f.close();}}assert(orders.size>=3);});

test("Papi's mistake uses one illustrated clue, both vote types and canonical scoring",async()=>{
 const deck=SCHOOL.build(words,words,220151,true),slot=deck.findIndex(t=>t.visualMatch),task=deck[slot],f=await fixture(slot,random(),false,deck);
 try{
  const d=f.w.document;assert.equal(d.querySelector('.ml-eyebrow').textContent,"Papi'nin Hatası");assert.equal(d.querySelector('.ml-visual-match'),null);
  const truths=new Set();
  for(let i=0;i<1;i++){
   assert.equal(d.querySelectorAll('[data-papi-picture]').length,1);
   const target=task.pairs.find(p=>p.tr===d.querySelector('[data-papi-picture]').getAttribute('aria-label'));
   const guess=d.querySelector('[data-papi-guess]').textContent,truth=guess===target.en;
   truths.add(truth);
   const wrong=d.querySelector('[data-papi-vote="'+!truth+'"]');if(i===0){wrong.click();assert(wrong.disabled);assert(d.querySelector('.ml-actions button').disabled);}
   d.querySelector('[data-papi-vote="'+truth+'"]').click();
   if(!truth){
    const buttons=[...d.querySelectorAll('[data-papi-correct]')];assert.equal(buttons.length,4);
    assert(d.querySelector('.ml-actions button').disabled);
    buttons.find(b=>b.textContent===target.en).click();
   }
   const next=d.querySelector('.ml-actions button');assert(!next.disabled);next.click();await settle();
  }
  assert.equal(d.querySelector('.ml-review-count')?.textContent?.includes('4'),undefined);assert.equal(f.calls[0].length,1);assert.equal(f.calls.length,1);assert(SCHOOL.grade(task,f.calls[0]).correct);
 }finally{f.close();}
});

test("Papi's mistake draws its clue and corrections from each stop's vocabulary",async()=>{
 const otherWords=[{en:'pencil',tr:'kalem'},{en:'door',tr:'kapı'}];
 const guesses=[];
 for(const stopWords of [words.slice(0,2),otherWords]){
  const related=[{en:'water',tr:'su'},...stopWords];
  const deck=SCHOOL.build(stopWords,related,220151,true),slot=deck.findIndex(t=>t.visualMatch);
  deck[slot].pairs=related;
  const f=await fixture(slot,()=>0,false,deck,stopWords);
  try{
   const d=f.w.document;
   const clue=stopWords.find(w=>w.tr===d.querySelector('[data-papi-picture]').getAttribute('aria-label'));
   assert(clue);
   const guess=d.querySelector('[data-papi-guess]').textContent;
   assert(stopWords.some(w=>w.en===guess));
   assert.notEqual(guess,clue.en);
   guesses.push(guess);
   d.querySelector('[data-papi-vote="false"]').click();
   const options=[...d.querySelectorAll('[data-papi-correct]')];
   assert.deepEqual(options.map(button=>button.textContent).sort(),stopWords.map(w=>w.en).sort());
   options.find(button=>button.textContent===clue.en).click();
   d.querySelector('.ml-actions button').click();await settle();
   assert(SCHOOL.grade(deck[slot],f.calls[0]).correct);
  }finally{f.close();}
 }
 assert.notEqual(guesses[0],guesses[1]);
});

test("high school restores Papi's illustrated clue without changing the graded vote",async()=>{
 const stopWords=[...words,{en:'door',tr:'kapı'}];
 const deck=SCHOOL.build(stopWords,stopWords,290151,true),f=await fixture(5,random(),false,deck,stopWords,9);
 try{
  const d=f.w.document;
  const picture=d.querySelector('[data-papi-picture]');assert(picture);
  assert.equal(picture.querySelector('img').src,'https://route.test/ingilizce/assets/word-images/fixture.webp');
  const target=stopWords.find(w=>w.tr===picture.getAttribute('aria-label'));
  assert(target);
  const truth=d.querySelector('[data-papi-guess]').textContent===target.en;
  d.querySelector('[data-papi-vote="'+truth+'"]').click();
  if(!truth)[...d.querySelectorAll('[data-papi-correct]')].find(b=>b.textContent===target.en).click();
  d.querySelector('.ml-actions button').click();await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls)),[[target]]);
  assert(SCHOOL.grade(deck[5],f.calls[0]).correct);
 }finally{f.close();}
});

test('high school final review matches all five phrases before opening the microphone',async()=>{
 const stopWords=[...words,{en:'door',tr:'kapı'}];
 const deck=SCHOOL.build(stopWords,stopWords,300151),f=await fixture(11,random(),false,deck,stopWords,10);
 try{
  const d=f.w.document;
  const cards=[...d.querySelectorAll('[data-drag-card]')],targets=[...d.querySelectorAll('[data-drop-target]')];
  assert.equal(cards.length,5);
  assert.equal(targets.length,5);
  for(const card of cards){
   card.click();
   targets.find(target=>target.dataset.dropTarget===card.dataset.dragCard).click();
  }
  d.querySelector('.ml-actions button').click();await settle();
  assert.deepEqual(Array.from(f.calls[0]),stopWords.map(w=>w.tr));
  assert(d.querySelector('[data-speaking-mic]'));
 }finally{f.close();}
});

test('high school uses illustrated drag cards at question seven with the same answer',async()=>{
 const stopWords=[...words,{en:'door',tr:'kapı'}];
 const deck=SCHOOL.build(stopWords,stopWords,300151),f=await fixture(8,random(),false,deck,stopWords,10);
 try{
  const d=f.w.document,task=deck[8];
  const cards=[...d.querySelectorAll('[data-drag-card]')],target=d.querySelector('[data-drop-target]');
  assert.equal(cards.length,3);
  assert(cards.every(card=>card.querySelector('img')));
  assert.equal(target.querySelector('b').textContent,task.answer);
  cards.find(card=>card.getAttribute('aria-label')===task.prompt).click();
  target.click();
  d.querySelector('.ml-actions button').click();await settle();
  assert.equal(f.calls[0],task.answer);
 }finally{f.close();}
});

test('high school screens render with vocabulary artwork where appropriate',async()=>{
 const stopWords=[...words,{en:'door',tr:'kapı'}];
 for(const [grade,stop] of [[9,290151],[10,300151]]){
  const deck=SCHOOL.build(stopWords,stopWords,stop,true);
  for(let slot=0;slot<=deck.length;slot++){
   const f=await fixture(slot,random(),false,deck,stopWords,grade);
   try{
    const d=f.w.document;
    assert(d.querySelector('.ml-task')?.textContent.trim(),grade+' / '+slot);
    if(slot===0)assert(d.querySelector('.rq-teach-card img'),grade+' teaching picture');
    if(slot===5)assert(d.querySelector('[data-papi-picture] img'),grade+' Papi clue');
    if(slot===8)assert(d.querySelector('[data-drag-card] img'),grade+' drag picture');
    if(slot===12)assert(d.querySelector('[data-speaking-picture] img'),grade+' speaking picture');
    if(slot===0){
     assert.equal(d.querySelector('.rq-teach-progress').textContent,'1 / 5');
     for(let i=0;i<4;i++)d.querySelector('[data-teach-next]').click();
     d.querySelector('.rq-teach-start').click();await settle();
     assert.deepEqual(f.calls,[true,true]);
     assert.equal(d.querySelector('.ml-task [data-answer] img'),null);
     assert(d.querySelector('.ml-task [data-answer]'));
    }
   }finally{f.close();}
  }
 }
});
