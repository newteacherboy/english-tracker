/* Curriculum adapters. Groups and hotspots come from curated definitions. */
(function(root,factory){
 const content=factory(typeof module==='object'&&module.exports?require('./teacher-activity-vocabulary'):root.DMTeacherActivityVocabulary);
 if(typeof module==='object'&&module.exports)module.exports=content;
 else root.DMTeacherActivityContent=content;
})(globalThis,vocabulary=>{
 'use strict';
 const categories={
  Fruit:['apple','pear','banana','orange','plum','peach','lemon','melon','strawberry','grapes'],
  Animals:['cat','dog','cow','sheep','horse','duck','lion','elephant','rabbit','fox'],
  'School Objects':['pencil','pen','eraser','ruler','notebook','backpack','schoolbag','desk','board'],
  Clothes:['coat','shirt','skirt','socks','jacket','dress','trousers','hat','gloves'],
  Transport:['bus','train','car','bike','bicycle','plane','boat','tram','helicopter'],
  Vegetables:['carrot','potato','onion','cucumber','cabbage','lettuce','aubergine']
 };
 const categoryByWord=new Map(Object.entries(categories).flatMap(([category,words])=>words.map(word=>[word,category])));
 const splitWords=value=>value.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?|[^\s]/gu)||[];
 const chunk=(values,size)=>Array.from({length:Math.floor(values.length/size)},(_,index)=>values.slice(index*size,(index+1)*size));
 const wordKey=word=>word.en.toLocaleLowerCase('en');
 const uniqueWords=words=>{
  const counts=new Map();
  for(const word of words)counts.set(wordKey(word),(counts.get(wordKey(word))||0)+1);
  return words.filter(word=>counts.get(wordKey(word))===1);
 };
 const card=({id,en,tr,src})=>({id,en,tr,src});
 const row=(type,words,question,images=[])=>({
  type,grade:words[0].grade,unit:words[0].unit,targets:words.map(word=>word.en),question,images
 });
 const bySource=words=>{
  const used=new Set();
  return words.filter(word=>{
   if(!word.src||used.has(word.src))return false;
   used.add(word.src);
   return true;
  });
 };
 function categoryGroups(words) {
  const groups=new Map();
  for(const word of words){
   const category=categoryByWord.get(wordKey(word));
   if(!category)continue;
   if(!groups.has(category))groups.set(category,[]);
   groups.get(category).push(word);
  }
  return [...groups];
 }
 function textChoices(word,words,field){
  const meaning=word.tr.toLocaleLowerCase('tr');
  const answer=word[field];
  const used=new Set([answer.toLocaleLowerCase(field==='tr'?'tr':'en')]);
  const choices=[answer];
  for(const candidate of words){
   const value=candidate[field];
   const id=value.toLocaleLowerCase(field==='tr'?'tr':'en');
   if(candidate.tr.toLocaleLowerCase('tr')===meaning||used.has(id))continue;
   choices.push(value);used.add(id);
   if(choices.length===4)break;
  }
  return choices.length>=2?choices:null;
 }
 function spellingGroups(words){
  const short=[],long=[];
  for(const word of words){
   if(!/^[a-z]+$/i.test(word.en))continue;
   (word.en.length<=5?short:long).push(word);
  }
  return [['En fazla 5 harf',short],['6 veya daha fazla harf',long]];
 }
 function alphabetGroups(words){
  const sorted=words.filter(word=>/^[a-z]/i.test(word.en)).sort((a,b)=>wordKey(a).localeCompare(wordKey(b),'en'));
  if(sorted.length<4)return [];
  const middle=Math.ceil(sorted.length/2);
  const index=sorted.findIndex((word,i)=>i>=middle&&i<=sorted.length-2&&wordKey(word)[0]!==wordKey(sorted[i-1]||word)[0]);
  if(index<2){
   const boundary=sorted[middle].en;
   return [[boundary+' kelimesinden önce',sorted.slice(0,middle)],[boundary+' kelimesi ve sonrası',sorted.slice(middle)]];
  }
  const boundary=wordKey(sorted[index])[0].toUpperCase();
  return [[boundary+' harfinden önce',sorted.slice(0,index)],[boundary+' harfi ve sonrası',sorted.slice(index)]];
 }
 function unitGroups(words){
  const groups=new Map();
  for(const word of words){
   const label=word.unit+'. Ünite';
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push(word);
  }
  return [...groups];
 }
 function classification(type,buckets,{rule,showText},result,seen){
  for(const [leftIndex,[label,left]] of buckets.entries()){
   const size=type==='groups'?2:3;
   const variants=left.length-size+1;
   for(let offset=0;offset<variants;offset++){
    const first=left.slice(offset,offset+size);
    for(const [rightIndex,[otherLabel,right]] of buckets.entries()){
     const take=type==='groups'?2:1;
     if(rightIndex===leftIndex||right.length<take)continue;
     const start=offset%(right.length-take+1);
     const group=[...first,...right.slice(start,start+take)];
     const signature=JSON.stringify(group.map(wordKey).sort());
     if(seen.has(signature))continue;
     seen.add(signature);
     const images=showText?[]:group.map(word=>word.src);
     const question=type==='groups'?{
      rule,showText,groups:[label,otherLabel],
      cards:group.map((word,index)=>({...card(word),group:index<size?label:otherLabel}))
     }:{rule,showText,category:label,answerId:group.at(-1).id,options:group.map(card)};
     result.push(row(type,group,question,images));
    }
   }
  }
 }
 function sentences(words) {
  return words.filter(word=>/[.!?]$/.test(word.en)&&word.en.split(/\s+/u).length>=4&&word.en.length<=140);
 }
 function sentenceWords(value) {
  return value.split(/\s+/u);
 }
 function blankQuestion(word,words) {
  const parts=sentenceWords(word.en);
  // Use the last content token and alternatives from the same word class only.
  const index=parts.length-1,answer=parts[index].replace(/[.?!]+$/u,'');
  const category=categoryByWord.get(answer.toLocaleLowerCase('en'));
  if(!category)return null;
  const distractors=words.filter(other=>categoryByWord.get(wordKey(other))===category&&wordKey(other)!==answer.toLocaleLowerCase('en'));
  if(distractors.length<2)return null;
  const choices=[answer,...distractors.slice(0,2).map(other=>other.en)];
  const suffix=parts[index].slice(answer.length);
  return row('blank',[word],{prompt:parts.slice(0,index).join(' ')+' ___'+suffix,hint:word.tr,choices,answer});
 }

 async function pool({type,scenes=[],resolveAudio,verifyAudio,...options}) {
  const textOnly=type==='sentence'||type==='blank'||type==='quiz';
  const words=uniqueWords(await vocabulary.loadWords(textOnly?{...options,resolveImage:null}:options));
  const illustrated=bySource(words);
  if(type==='picture')return vocabulary.pictureQuestions(words);
  if(type==='listen'){
   const questions=vocabulary.pictureQuestions(words);
   if(typeof resolveAudio!=='function'||typeof verifyAudio!=='function')return [];
   const result=[];
   for(let i=0;i<questions.length;i+=8){
    const batch=await Promise.all(questions.slice(i,i+8).map(async item=>{
     try{
      const src=await resolveAudio(item.question.prompt);
      return src&&await verifyAudio(src)?{...item,type:'listen',audio:[src],question:{...item.question,audio:src}}:null;
     }catch{return null;}
    }));
    result.push(...batch.filter(Boolean));
   }
   return result;
  }
  if(type==='letters')return illustrated.filter(word=>/^[a-z]{3,16}$/i.test(word.en)&&new Set(word.en.toLowerCase()).size>1)
   .map(word=>row(type,[word],{word:card(word),letters:[...word.en.toLowerCase()],answer:word.en.toLowerCase()},[word.src]));
  if(type==='sentence')return sentences(words).map(word=>row(type,[word],{parts:sentenceWords(word.en),hint:word.tr,answer:word.en}));
  if(type==='blank'||type==='quiz')return words.flatMap((word,index)=>{
   const alternatives=[...words.slice(index+1),...words.slice(0,index)];
   if(type==='blank'){
    const sentence=sentences([word]).length&&blankQuestion(word,alternatives);
    if(sentence)return [sentence];
   }
   const sameMeaning=words.filter(item=>item.tr.toLocaleLowerCase('tr')===word.tr.toLocaleLowerCase('tr')).length>1;
   const quiz=type==='quiz';
   if(!quiz&&sameMeaning)return [];
   const field=quiz?'tr':'en';
   const choices=textChoices(word,alternatives,field);
   if(!choices)return [];
   return [row(type,[word],quiz?{prompt:word.en,hint:'Türkçe karşılığını seç.',choices,answer:word.tr}:
    {prompt:'___ = '+word.tr,hint:'İngilizce karşılığını seç.',choices,answer:word.en})];
  });
  if(type==='pairs'||type==='bingo')return chunk(illustrated,type==='pairs'?4:9)
   .map(group=>row(type,group,{cards:group.map(card)},group.map(word=>word.src)));
  if(type==='groups'||type==='odd'){
   const text=uniqueWords(await vocabulary.loadWords({...options,resolveImage:null}));
   const result=[],seen=new Set();
   classification(type,categoryGroups(illustrated),{rule:'Anlamına göre',showText:false},result,seen);
   classification(type,categoryGroups(text),{rule:'Anlamına göre',showText:true},result,seen);
   classification(type,unitGroups(text),{rule:'Ünitesine göre',showText:true},result,seen);
   classification(type,spellingGroups(text),{rule:'Harf sayısına göre',showText:true},result,seen);
   classification(type,alphabetGroups(text),{rule:'Alfabetik sıraya göre',showText:true},result,seen);
   return result;
  }
  if(type==='scene'){
   const result=[];
   for(const scene of scenes){
    if(!Array.isArray(scene.hotspots)||scene.hotspots.length<2||!scene.src)continue;
    const matched=scene.hotspots.map(spot=>illustrated.find(word=>wordKey(word)===spot.word));
    const valid=matched.every(Boolean)&&scene.hotspots.every(spot=>Number.isFinite(spot.x)&&spot.x>=0&&spot.x<=100&&Number.isFinite(spot.y)&&spot.y>=0&&spot.y<=100);
    if(!valid||!await options.verifyImage(scene.src))continue;
    result.push(row(type,matched,{src:scene.src,hotspots:scene.hotspots.map((spot,index)=>({...spot,answer:matched[index].en}))},[scene.src]));
   }
   return result;
  }
  return [];
 }
 function verifyBrowserAudio(src) {
  return new Promise(resolve=>{
   const audio=new Audio();
   const finish=ok=>{clearTimeout(timer);audio.onloadeddata=null;audio.onerror=null;audio.removeAttribute('src');audio.load();resolve(ok);};
   const timer=setTimeout(()=>finish(false),6000);
   audio.onloadeddata=()=>finish(Number.isFinite(audio.duration)&&audio.duration>0);
   audio.onerror=()=>finish(false);
   audio.preload='auto';
   audio.src=src;
   audio.load();
  });
 }
 return Object.freeze({pool,verifyBrowserAudio,splitWords});
});
