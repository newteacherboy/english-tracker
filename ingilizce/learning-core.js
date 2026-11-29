/* One deterministic task compiler shared by the browser and authoritative API. */
(function(root,factory){const core=factory();root.DMLearningCore=core;if(typeof module==='object')module.exports=core;})(globalThis,()=>{
 'use strict';
 const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('en').replace(/[’‘]/g,"'").replace(/[.!?,;:]/g,'').replace(/\s+/g,' ').trim();
 const shuffled=(items,seed)=>{const a=[...items];let state=seed>>>0;for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
 const seedFor=(text,number)=>{let s=(number+1)>>>0;for(const ch of text)s=(Math.imul(s,31)+ch.charCodeAt(0))>>>0;return s;};
 const letterPuzzle=(word,number)=>{const positions=[...word].map((ch,i)=>/[a-z]/i.test(ch)?i:-1).filter(i=>i>=0);const count=Math.min(positions.length,positions.length>=13?4:positions.length>=5?3:Math.max(1,positions.length-1));const seed=seedFor(word,number);const missing=shuffled(positions,seed).slice(0,count).sort((a,b)=>a-b);const answer=missing.map(i=>word[i]);const extras=[...'aeiostrn'].filter(ch=>!answer.some(a=>a.toLowerCase()===ch)).slice(0,2);let tokens=shuffled([...answer,...extras],seed^0x9e3779b9);if(tokens.slice(0,answer.length).every((ch,i)=>ch===answer[i]))tokens=[...tokens.slice(answer.length),...tokens.slice(0,answer.length)];return {missing,tokens};};
 // Presentation order is fresh per lesson attempt, independent of chapter/slot numbers.
 // Keep canonical task indices: grades, saved answers and server decks do not change.
 function presentation(random=()=>{try{if(globalThis.crypto?.getRandomValues){const n=new Uint32Array(1);globalThis.crypto.getRandomValues(n);return n[0]/4294967296;}}catch{}return Math.random();}){
  const layouts=new Map();
  return (key,values)=>{
   const signature=JSON.stringify(values),saved=layouts.get(key);
   if(saved?.signature===signature)return saved.indices.slice();
   const indices=Array.from(values,(_,i)=>i);
   for(let i=indices.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]];}
   if(layouts.size>=256)layouts.delete(layouts.keys().next().value);
   layouts.set(key,{signature,indices});return indices.slice();
  };
 }
 const rotate=(a,n)=>a.map((_,i)=>a[(i+n)%a.length]);
 function deck(chapter,previous,deckVersion=7,distinctTargets=false){
  const cards=chapter.cards,a=cards[0],b=cards[1],c=cards[2],u=chapter.examples;
  const choose=(label,prompt,answer,options,extra={})=>({kind:'choice',label,prompt,answer,options:rotate([...new Set(options)],chapter.number%options.length),...extra});
  const imageCards=cards.filter(x=>x.image),visual=imageCards.length>=2;
  const different=(w,...others)=>others.every(x=>norm(x?.en)!==norm(w.en));
  const hear=visual?(distinctTargets?imageCards.find(w=>different(w,a))||b:imageCards[chapter.number%imageCards.length]):b;
  const picture=visual?(distinctTargets?imageCards.find(w=>different(w,hear)):imageCards[0]):null;
  const translated=distinctTargets&&!picture?cards.find(w=>different(w,hear)&&w===c)||cards.find(w=>different(w,hear))||c:c;
  const usage=(distinctTargets&&[u[1],...u].find(w=>different(w,u[0],u[2])))||u[1],parts=usage.en.split(/\s+/),last=parts.at(-1),word=last.replace(/[.!?]$/,''),stem=parts.slice(0,-1).join(' ')+' ____'+(/[.!?]$/.test(last)?last.slice(-1):'');
  const blanks=[...new Set([word,...u.map(x=>x.en.split(/\s+/).at(-1).replace(/[.!?]$/,''))])];
  const review=chapter.themeFinal?{cards:[...(previous?.cards||[a,b,c]).slice(0,2),a]}:previous||chapter;
  const preferredReview=review.cards[chapter.number%review.cards.length];
  const r=distinctTargets&&!different(preferredReview,u[2])?review.cards.find(w=>different(w,u[2]))||preferredReview:preferredReview;
  const tasks=[
   {kind:'teach',label:'Önce öğren',cards,objective:chapter.objective},
   choose('Anlamı keşfet',a.en,a.tr,cards.map(x=>x.tr),{audio:a.en,language:'en',explanation:a.en+' = '+a.tr}),
   choose(visual?'Dinle ve görseli seç':'Dinle ve bul','Dinle, duyduğun ifadeyi seç.',hear.en,(visual?imageCards:cards).map(x=>x.en),{audio:hear.en,images:visual?imageCards:null,explanation:hear.en+' = '+hear.tr}),
   picture?choose('Görselden hatırla','Görselin İngilizcesi hangisi?',picture.en,cards.map(x=>x.en),{picture,explanation:picture.en+' = '+picture.tr}):choose('İngilizcesini bul',translated.tr,translated.en,cards.map(x=>x.en),{promptAudio:translated.tr,explanation:translated.en+' = '+translated.tr}),
   {kind:'match',label:'Eşleştir',prompt:'Önce kelimeye, sonra karşılığına dokun.',pairs:cards,explanation:'Üç ifadeyi de eşleştirdin.'},
   choose('Günlük hayatta kullan','“'+u[0].tr+'” demek için hangisini seçersin?',u[0].en,u.map(x=>x.en),{promptAudio:u[0].tr,explanation:u[0].en+' — '+u[0].tr}),
   blanks.length>=2?choose('Cümleyi tamamla',stem,word,blanks,{support:usage.tr,promptAudio:usage.tr,explanation:usage.en+' — '+usage.tr}):choose('Duruma uygun söyle',usage.tr,usage.en,u.map(x=>x.en),{promptAudio:usage.tr,explanation:usage.en+' — '+usage.tr}),
   {kind:'order',label:'Cümleyi kur',prompt:u[2].tr,tokens:u[2].en.split(/\s+/),answer:u[2].en,promptAudio:u[2].tr,explanation:u[2].en+' — '+u[2].tr},
   choose(chapter.themeFinal?'Tema tekrarı':'Bir önceki dersten hatırla',r.en,r.tr,review.cards.map(x=>x.tr),{audio:r.en,language:'en',explanation:r.en+' = '+r.tr}),
   choose('Son kontrol','Hangi eşleştirme doğru?',b.en+' → '+b.tr,[b.en+' → '+b.tr,b.en+' → '+a.tr,c.en+' → '+b.tr],{explanation:b.en+' = '+b.tr})
  ];
  if(chapter.themeFinal&&chapter.themeReview?.length===6){
   const r=chapter.themeReview,opts=(i,field)=>[r[i][field],...r.filter((_,j)=>j!==i).slice(0,2).map(c=>c[field])];
   tasks[4]={kind:'match',label:'Eşleştir',prompt:'Bu durakta öğrendiğin ifadeleri eşleştir.',pairs:cards,explanation:'Bu durağın ifadelerini eşleştirdin.'};
   tasks[5]=choose('Temadan hatırla',r[1].en,r[1].tr,opts(1,'tr'),{audio:r[1].en,language:'en',explanation:r[1].en+' = '+r[1].tr});
   tasks[6]=choose('Temada İngilizcesini bul',r[3].tr,r[3].en,opts(3,'en'),{promptAudio:r[3].tr,explanation:r[3].en+' = '+r[3].tr});
   const lastReview=distinctTargets&&!different(r[5],u[2])?r.findIndex(w=>different(w,u[2])):5;
   const target=r[lastReview<0?5:lastReview];
   tasks[8]=choose('Tema finali · Son konuyu hatırla',target.en,target.tr,opts(lastReview<0?5:lastReview,'tr'),{audio:target.en,language:'en',explanation:target.en+' = '+target.tr});
  }
  if(deckVersion>=7){
   const eligible=[...cards,...u].filter(x=>(x.en.match(/[a-z]/gi)||[]).length>=6);
   const targets=distinctTargets?eligible.filter(w=>norm(w.en)!==norm(tasks[8].audio)):eligible;
   const pool=targets.length?targets:eligible,target=pool[chapter.number%pool.length];
   if(!target)throw Error('Harf sorusu için yeterince uzun ifade bulunamadı.');
   const {missing,tokens}=letterPuzzle(target.en,chapter.number);
   tasks.push({kind:'letters',label:'Harfleri tamamla',prompt:'Eksik harfleri tamamla.',support:target.tr,en:target.en,tr:target.tr,missing,tokens,answer:target.en,explanation:target.en+' — '+target.tr});
  }
  const reviewCards=cards.filter((x,i)=>cards.findIndex(y=>norm(y.en)===norm(x.en))===i);
  if(deckVersion>=6)tasks.push({kind:'review',label:'Son tekrar',prompt:'Bu bölümde öğrendiklerin',cards:reviewCards.map((x,i)=>{
   const other=cards.find(y=>norm(y.tr)!==norm(x.tr));
   return {en:x.en,tr:x.tr,options:rotate([x.tr,other.tr],(chapter.number+i)%2)};
  }),explanation:'Bölümün tüm kelimelerini tekrar ettin.'});
  // Sixth graded question; teaching cards do not count as a question.
  const matchIndex=tasks.findIndex(t=>t.kind==='match');
  if(matchIndex>=0){const [match]=tasks.splice(matchIndex,1);tasks.splice(6,0,match);}
  return tasks;
 }
 function grade(task,answer){
  if(task.kind==='teach')return {valid:answer===true,correct:answer===true};
  if(task.kind==='review'){
   const valid=Array.isArray(answer)&&answer.length===task.cards.length&&task.cards.every((c,i)=>typeof answer[i]==='string'&&c.options.includes(answer[i]));
   return {valid,correct:valid,allCorrect:valid&&task.cards.every((c,i)=>answer[i]===c.tr)}; // Review advances after either choice; no per-card rewards.
  }
  if(task.kind==='match'&&task.visualMatch&&Array.isArray(answer)&&answer.length===1){
   const pair=answer[0],valid=!!pair&&typeof pair.en==='string'&&typeof pair.tr==='string';
   const correct=valid&&task.pairs.some(p=>norm(p.en)===norm(pair.en)&&norm(p.tr)===norm(pair.tr));
   return {valid,correct,complete:correct};
  }
  if(task.kind==='match'){
   if(!Array.isArray(answer)||answer.length!==task.pairs.length)return {valid:false,correct:false};
   const valid=answer.every(x=>x&&typeof x.en==='string'&&typeof x.tr==='string');
   return {valid,correct:valid&&new Set(answer.map(x=>norm(x.en))).size===task.pairs.length&&task.pairs.every(p=>answer.some(x=>norm(x.en)===norm(p.en)&&norm(x.tr)===norm(p.tr)))};
  }
  if(typeof answer!=='string'||answer.length>1000||!answer.trim())return {valid:false,correct:false};
  if(task.kind==='choice'&&!task.options.includes(answer))return {valid:false,correct:false};
  return {valid:true,correct:norm(answer)===norm(task.answer)};
 }
 return Object.freeze({deck,grade,norm,presentation});
});
