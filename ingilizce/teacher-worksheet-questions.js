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
 const api={makePool,takeBalanced,printable,labels,levels,levelThemes,levelWords};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else window.DMTeacherWorksheetQuestions=api;
})();
