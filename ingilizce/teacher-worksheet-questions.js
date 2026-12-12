/* Printable question sets use the same curriculum records as the activity studio. */
(() => {
 'use strict';
 const labels='ABCD';
 const key=(value,locale='en')=>value.normalize('NFC').trim().toLocaleLowerCase(locale).replace(/[.!?]+$/u,'');
 function shuffle(items,random=Math.random){
  const values=[...items];
  for(let index=values.length-1;index>0;index--){
   const other=Math.floor(random()*(index+1));
   [values[index],values[other]]=[values[other],values[index]];
  }
  return values;
 }

 function makePool(words,{illustrated=false,blanks=[],random=Math.random}={}){
  const englishCounts=new Map(), imageCounts=new Map(), blanksByTarget=new Map();
  for(const word of words){
   const target=key(word.en);
   englishCounts.set(target,(englishCounts.get(target)||0)+1);
   if(word.src)imageCounts.set(word.src,(imageCounts.get(word.src)||0)+1);
  }
  for(const item of blanks){
   const q=item.question;
   if(q?.prompt.includes(' ___')&&q.hint&&q.choices.includes(q.answer)
      &&new Set(q.choices.map(choice=>key(choice))).size===q.choices.length)
    blanksByTarget.set(key(item.targets[0]),q);
  }
  const candidates=words.filter(word=>englishCounts.get(key(word.en))===1);
  const unique=shuffle(candidates,random);
  const result=[];
  for(const word of unique){
   if(illustrated&&(!word.src||imageCounts.get(word.src)!==1||/[.!?]$/u.test(word.en)))continue;
   const blank=!illustrated&&blanksByTarget.get(key(word.en));
   const field=illustrated?'en':'tr', locale=field==='tr'?'tr':'en';
   const answer=blank?blank.answer:word[field];
   const seen=new Set([key(answer,locale)]);
   const choices=[answer];
   if(blank)choices.push(...blank.choices.filter(choice=>choice!==answer));
   else {
    const peers=shuffle(unique.filter(other=>other.unit===word.unit),random);
    for(const other of [...peers,...unique]){
     if(choices.length===4)break;
     if(key(other.tr,'tr')===key(word.tr,'tr')||seen.has(key(other[field],locale)))continue;
     if(illustrated&&(/[.!?]$/u.test(other.en)||Math.abs(other.en.split(' ').length-word.en.split(' ').length)>1))continue;
     seen.add(key(other[field],locale));
     choices.push(other[field]);
    }
   }
   if(choices.length<3)continue;
   result.push({...word, kind:illustrated?'picture':blank?'blank':'quiz',
    prompt:illustrated?'Görsele uygun İngilizce karşılığı seç.':blank?blank.prompt:word.en,
    hint:blank?.hint||'', answer, choices:shuffle(choices,random)});
  }
  return result;
 }

 function takeBalanced(pool,units,count){
  const buckets=units.map(unit=>pool.filter(question=>question.unit===unit));
  const selected=[];
  while(selected.length<count&&buckets.some(bucket=>bucket.length)){
   for(const bucket of buckets){
    if(selected.length===count)break;
    if(bucket.length)selected.push(bucket.shift());
   }
  }
  return selected;
 }

 // Three same-unit images share one choice bank. Each image keeps its own question number.
 function printable(questions){
  if(questions.some(q=>q.type))return typedPrintable(questions);
  const matchable=new Map(), matches=new Map();
  for(const [index,question] of questions.entries()){
   if(question.kind!=='picture'||question.en.length>35)continue;
   if(!matchable.has(question.unit))matchable.set(question.unit,[]);
   matchable.get(question.unit).push(index);
  }
  for(const indices of matchable.values()){
   if(indices.length<4)continue;
   const [first,second,third]=indices.slice(-3);
   if(second!==first+1||third!==second+1)continue;
   const group=[first,second,third].map(index=>questions[index]);
   const choices=[group[1].en,group[2].en,group[0].en];
   matches.set(first,{kind:'match',questions:group.map((question,index)=>({
    ...question,number:first+index+1,letter:labels[choices.indexOf(question.en)]
   })),choices});
  }
  const blocks=[],answers=[];
  for(let index=0;index<questions.length;index++){
   const match=matches.get(index);
   if(match){
    blocks.push(match);
    for(const question of match.questions)answers.push(question);
    index+=2;
   }else{
    const question=questions[index];
    const entry={...question,number:index+1,letter:labels[question.choices.indexOf(question.answer)]};
    blocks.push(entry);
    answers.push(entry);
   }
  }
  return {blocks,answers};
 }

 const levels=['A1','A2','B1','B2'];
 function levelThemes(data,level){
  if(!levels.includes(level)||!Array.isArray(data?.themes))return [];
  return data.themes.filter(t=>t.cefr===level&&Number.isInteger(t.id)&&typeof t.title==='string').map(t=>({id:t.id,title:t.title}));
 }
 function levelWords(data,level,units){
  const selected=new Set(levelThemes(data,level).filter(t=>units.includes(t.id)).map(t=>t.id));
  const seen=new Set(),words=[];
  for(const chapter of data?.chapters||[]){
   if(chapter.cefr!==level||!selected.has(chapter.themeId))continue;
   for(const entry of [...(chapter.cards||[]),...(chapter.examples||[]),...(chapter.reference||[])]){
    const en=typeof entry.en==='string'?entry.en.normalize('NFC').trim():'',tr=typeof entry.tr==='string'?entry.tr.normalize('NFC').trim():'';
    if(!en||!tr||en.length>180||tr.length>180)continue;
    const id=JSON.stringify([key(en),key(tr,'tr')]);
    if(seen.has(id))continue;
    seen.add(id);words.push({id,en,tr,unit:chapter.themeId,level});
   }
  }
  return words;
 }
 const types=[
  {id:'enTr',label:'İngilizceden Türkçeye',description:'İngilizce kelimeyi oku, Türkçe karşılığını seç.'},
  {id:'trEn',label:'Türkçeden İngilizceye',description:'Türkçe anlamdan doğru İngilizce kelimeyi bul.'},
  {id:'picture',label:'Görseli tanı',description:'Resme uygun İngilizce sözcüğü seç.',visual:true},
  {id:'matchText',label:'Kelime – anlam eşleştirme',description:'Karşılıklı iki listede doğru anlamları eşleştir.',matching:true},
  {id:'matchImage',label:'Görsel – kelime eşleştirme',description:'Resimlerle karşılarındaki sözcükleri eşleştir.',visual:true,matching:true},
  {id:'missing',label:'Eksik harfleri tamamla',description:'Eksik harfi doğru seçenekle tamamla.'},
  {id:'scramble',label:'Kelimeyi kur',description:'Karışık harflerin doğru sıralanmış biçimini seç.'},
  {id:'sentence',label:'Cümle çevirisi',description:'Kaynak cümleyi oku ve Türkçe karşılığını seç.'},
  {id:'blank',label:'Cümlede boşluk doldurma',description:'Hazır ve doğrulanmış cümle kalıplarını tamamla.'}
 ];
 const typeMap=new Map(types.map(t=>[t.id,t]));
 const sentenceWord=w=>/[.!?]$/u.test(w.en)||w.en.split(/\s+/u).length>=5;
 const wordOnly=w=>/^[a-z]{3,18}$/i.test(w.en);
 const matching=t=>!!typeMap.get(t)?.matching;
 function makeTypedPool(words,{grade,selectedTypes,blanks=[],random=Math.random}={}){
  const enabled=new Set(selectedTypes||types.map(t=>t.id)),enCounts=new Map(),trCounts=new Map(),imageCounts=new Map();
  for(const word of words){
   const en=key(word.en),tr=key(word.tr,'tr');
   enCounts.set(en,(enCounts.get(en)||0)+1);trCounts.set(tr,(trCounts.get(tr)||0)+1);
   if(word.src)imageCounts.set(word.src,(imageCounts.get(word.src)||0)+1);
  }
  const unique=shuffle(words.filter(w=>enCounts.get(key(w.en))===1),random);
  const lexical=unique.filter(w=>!sentenceWord(w));
  const sentences=unique.filter(sentenceWord);
  const blankMap=new Map();
  for(const item of blanks){
   const b=item.question;
   if(b&&typeof b.prompt==='string'&&b.prompt.includes('___')&&b.hint&&b.choices?.includes(b.answer)&&b.choices.length>=3&&b.choices.length<=4&&new Set(b.choices.map(c=>key(c,'tr'))).size===b.choices.length&&typeof item.targets?.[0]==='string')blankMap.set(key(item.targets[0]),b);
  }
  const out=[];
  function emit(w,type,kind,prompt,instruction,answer,choices,hint='',src=''){
   if(!enabled.has(type)||choices.length<3||choices.length>4||new Set(choices.map(c=>key(c,'tr'))).size!==choices.length||!choices.includes(answer))return;
   if(grade>=1&&grade<=4&&choices.length>3)choices=[answer,...shuffle(choices.filter(v=>v!==answer),random).slice(0,2)];
   out.push({...w,matchOrder:matching(type)?random():0,id:w.id+'|'+type,targetId:w.id,type,kind,prompt,instruction,answer,choices:shuffle(choices,random),hint,src});
  }
  function choicesFor(w,field,bank){
   const answer=w[field],seen=new Set([key(answer,'tr')]),choices=[answer];
   const local=shuffle(bank.filter(o=>o.unit===w.unit),random),rest=shuffle(bank,random);
   for(const o of [...local,...rest]){
    if(choices.length===4)break;
    const value=o[field],k=key(value,'tr');
    if(key(o.en)===key(w.en)||key(o.tr,'tr')===key(w.tr,'tr')||seen.has(k))continue;
    seen.add(k);choices.push(value);
   }
   return choices;
  }
  for(const word of unique){
   const {en,tr}=word;
   if(!sentenceWord(word)){
    const tc=choicesFor(word,'tr',lexical),ec=choicesFor(word,'en',lexical);
    emit(word,'enTr','quiz',en,'Türkçe karşılığını seç.',tr,tc);
    if(trCounts.get(key(tr,'tr'))===1){
     emit(word,'trEn','quiz','___ = '+tr,'',en,ec);
     if(en.length<=75&&tr.length<=75)emit(word,'matchText','quiz',en,'Türkçe anlamıyla eşleştir.',tr,tc);
    }
    if(word.src&&imageCounts.get(word.src)===1&&en.length<=75){
     emit(word,'picture','picture','Görsele uygun İngilizce sözcüğü seç.','',en,ec,'',word.src);
     emit(word,'matchImage','picture','Görseli sözcükle eşleştir.','',en,ec,'',word.src);
    }
    if(wordOnly(word)){
     const chars=[...en],index=1+Math.floor(random()*(chars.length-2)),letter=chars[index],lower=letter.toLowerCase();
     const alternatives=shuffle([...('aeiou'.includes(lower)?'aeiou':'bcdfghjklmnpqrstvwxyz')].filter(c=>c!==lower),random).slice(0,3);
     const adapt=c=>letter===letter.toUpperCase()?c.toUpperCase():c;
     const masked=en.slice(0,index)+'_'+en.slice(index+1);
     emit(word,'missing','blank',masked,'Eksik harfi seç.',letter,[letter,...alternatives.map(adapt)]);
     if(new Set(chars.map(c=>c.toLowerCase())).size>=3){
      const variations=new Set([en]);
      for(let k=0;k<32&&variations.size<5;k++)variations.add(shuffle(chars,random).join(''));
      const wrong=[...variations].filter(s=>key(s,'tr')!==key(en,'tr'));
      if(wrong.length>=3){
       const prompt=wrong[0].split('').join('  ');
       emit(word,'scramble','quiz',prompt,'Harfleri doğru sırala.',en,[en,...wrong.slice(1,4)]);
      }
     }
    }
   }else emit(word,'sentence','quiz',en,'Cümlenin Türkçe karşılığını seç.',tr,choicesFor(word,'tr',sentences));
   const blank=blankMap.get(key(en));
   if(blank)emit(word,'blank','blank',blank.prompt,'Boşluğu tamamla.',blank.answer,blank.choices,blank.hint);
  }
  return out;
 }
 // Select distinct targets, balancing types and units; matching needs at least two prompts.
 function takeTyped(pool,units,count,selectedTypes,orderTypes=types){
  const wanted=orderTypes.filter(t=>selectedTypes.includes(t.id)),used=new Set(),selected=[],counts=new Map(),unitCounts=new Map();
  const candidates=type=>pool.filter(q=>q.type===type&&units.includes(q.unit)&&!used.has(q.targetId));
  function best(type,exclude=[]){
   const taken=selected.filter(q=>q.type===type);
   const options=candidates(type).filter(q=>!exclude.some(o=>o.targetId===q.targetId)&&(!matching(type)||![...taken,...exclude].some(o=>key(o.answer,'tr')===key(q.answer,'tr'))));
   options.sort((a,b)=>(unitCounts.get(a.unit)||0)-(unitCounts.get(b.unit)||0));
   return options[0];
  }
  function add(q){selected.push(q);used.add(q.targetId);counts.set(q.type,(counts.get(q.type)||0)+1);unitCounts.set(q.unit,(unitCounts.get(q.unit)||0)+1);}
  while(selected.length<count){
   const order=[...wanted].sort((a,b)=>(counts.get(a.id)||0)-(counts.get(b.id)||0));
   let progress=false;
   for(const t of order){
    const first=best(t.id);if(!first)continue;
    if(t.matching&&!counts.get(t.id)){
     if(count-selected.length<2)continue;
     const second=best(t.id,[first]);if(!second)continue;
     add(first);add(second);
    }else add(first);
    progress=true;break;
   }
   if(!progress)break;
  }
  // Keep all matching prompts adjacent for printable groups; unit ordering stays within each type.
  return selected.sort((a,b)=>types.findIndex(t=>t.id===a.type)-types.findIndex(t=>t.id===b.type)||a.unit-b.unit);
 }
 function typedPrintable(questions){
  const blocks=[],answers=[];
  for(let i=0;i<questions.length;){
   const first=questions[i];
   if(matching(first.type)){
    let end=i+1;while(end<questions.length&&questions[end].type===first.type)end++;
    const remaining=end-i;
    if(remaining<2)throw Error('Eşleştirme için en az iki soru gerekir.');
    const amount=remaining===5?3:remaining>4?4:remaining;
    const group=questions.slice(i,i+amount),values=group.map(q=>q.answer);
    if(new Set(values.map(v=>key(v,'tr'))).size!==values.length)throw Error('Eşleştirme seçenekleri tekrarlanıyor.');
     const choices=[...group].sort((a,b)=>a.matchOrder-b.matchOrder).map(q=>q.answer);
    if(amount>2&&choices.every((v,index)=>v===values[index]))choices.push(choices.shift());
    const entries=group.map((q,j)=>({...q,number:i+j+1,letter:labels[choices.indexOf(q.answer)]}));
    blocks.push({kind:'match',type:first.type,questions:entries,choices});answers.push(...entries);i+=amount;
   }else{
    const entry={...first,number:i+1,letter:labels[first.choices.indexOf(first.answer)]};
    blocks.push(entry);answers.push(entry);i++;
   }
  }
  return {blocks,answers};
 }
 function assignmentDeck(questions){
  const {blocks}=printable(questions);
  return blocks.flatMap(q=>q.kind==='match'?q.questions.map(m=>({
   kind:q.type==='matchText'?'matchText':'match',
   prompt:q.type==='matchText'?'Türkçe anlamıyla eşleştir: '+m.en:'Görseli doğru sözcükle eşleştir.',
   hint:'',image:q.type==='matchText'?'':m.src,choices:q.choices,correct:q.choices.indexOf(m.answer)
  })):[{kind:q.kind,prompt:q.instruction?q.instruction+' '+q.prompt:q.kind==='quiz'&&!q.type?'Türkçe karşılığını seç: '+q.prompt:q.prompt,hint:q.hint||'',image:q.src||'',choices:q.choices,correct:q.choices.indexOf(q.answer)}]);
 }
 // Rank recent targets last within each unit. The chosen order is kept for grading and reprinting.
 function freshSets(pool,units,count,selectedTypes,history){
  const recent=new Map(),pairs=new Map();
  for(const [index,previous] of history.entries()){
   for(const [id,type] of previous){
    recent.set(id,index+1);
    pairs.set(id+'|'+type,index+1);
   }
  }
  const rank=q=>(recent.get(q.targetId)||0)*5+(pairs.get(q.id)||0);
  const variants=[];
  for(let attempt=0;attempt<4;attempt++){
   const ordered=shuffle(pool).sort((a,b)=>rank(a)-rank(b));
   const set=takeTyped(ordered,units,count,selectedTypes,shuffle(types));
   if(set.length!==count)continue;
   const score=set.reduce((total,q)=>total+rank(q),0);
   variants.push({set,score});
  }
  return variants.sort((a,b)=>a.score-b.score);
 }
 const api={freshSets,makePool,takeBalanced,printable,labels,levels,levelThemes,levelWords,types,makeTypedPool,takeTyped,assignmentDeck};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else window.DMTeacherWorksheetQuestions=api;
})();
