/* Uses the exact English–Turkish pair when looking up curriculum artwork. */
(function (root,factory) {
 const vocabulary=factory();
 if(typeof module==='object'&&module.exports)module.exports=vocabulary;
 else root.DMTeacherActivityVocabulary=vocabulary;
})(globalThis,()=>{
 'use strict';
 const clean=value=>typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/gu,' '):'';
 const normalize=value=>clean(value).toLocaleLowerCase('en');
 const pair=(en,tr)=>JSON.stringify([normalize(en),clean(tr).toLocaleLowerCase('tr')]);

 function catalog(rows) {
  const grades=new Map();
  for(const row of rows) {
   const grade=Number(row.sinif),unit=Number(row.unite);
   if(!Number.isInteger(grade)||grade<1||grade>12||!Number.isInteger(unit)||unit<1||unit>50||
      !clean(row.ingilizce)||!clean(row.turkce))continue;
   if(!grades.has(grade))grades.set(grade,new Set());
   grades.get(grade).add(unit);
  }
  return [...grades].sort(([a],[b])=>a-b).map(([grade,units])=>({grade,units:[...units].sort((a,b)=>a-b)}));
 }

 async function loadWords({rows,grade,units,resolveImage,verifyImage}) {
  const selected=new Set(units), inputs=new Map();
  for(const row of rows) {
   const unit=Number(row.unite);
   const en=clean(row.ingilizce),tr=clean(row.turkce);
   if(Number(row.sinif)!==grade||!selected.has(unit)||!en||!tr)continue;
   const id=pair(en,tr);
   if(!inputs.has(id))inputs.set(id,{id,en,tr,unit,grade});
  }
  if(!resolveImage)return [...inputs.values()];
  const imageChecks=new Map(), words=[];
  const verify=src=>{
   if(!imageChecks.has(src))imageChecks.set(src,Promise.resolve().then(()=>verifyImage(src)).then(Boolean,()=>false));
   return imageChecks.get(src);
  };
  const candidates=[...inputs.values()];
  for(let offset=0;offset<candidates.length;offset+=8) {
   const checked=await Promise.all(candidates.slice(offset,offset+8).map(async word=>{
    try {
     const src=await resolveImage(word.en,word.tr,512);
     return src&&await verify(src)?{...word,src}:null;
    }catch{return null;}
   }));
   words.push(...checked.filter(Boolean));
  }
  return words;
 }

 async function picturePool(options) {
  return pictureQuestions(await loadWords(options));
 }

 function pictureQuestions(words) {
  // A single English prompt must map to a single answer in the selected units.
  const byEnglish=new Map(), imageOwners=new Map();
  for(const word of words) {
   const en=normalize(word.en);
   byEnglish.set(en,(byEnglish.get(en)||0)+1);
   imageOwners.set(word.src,(imageOwners.get(word.src)||0)+1);
  }
  const unique=words.filter(word=>byEnglish.get(normalize(word.en))===1&&imageOwners.get(word.src)===1);
  const questions=[];
  for(const [start,word] of unique.entries()) {
   const options=[word], meanings=new Set([clean(word.tr).toLocaleLowerCase('tr')]);
   // Cycle through the pool so each prompt gets a different set of alternatives.
   for(let step=1;step<unique.length&&options.length<4;step++) {
    const other=unique[(start+step)%unique.length];
    const meaning=clean(other.tr).toLocaleLowerCase('tr');
    if(meanings.has(meaning))continue;
    meanings.add(meaning);
    options.push(other);
   }
   if(options.length!==4)continue;
   questions.push({
    type:'picture',grade:word.grade,unit:word.unit,targets:[word.en],
    images:options.map(option=>option.src),
    question:{prompt:word.en,answerId:word.id,options:options.map(({id,en,tr,src})=>({id,en,tr,src}))}
   });
  }
  return questions;
 }

 async function verifyBrowserImage(src) {
  const image=new Image();
  const timer=setTimeout(()=>image.removeAttribute('src'),5000);
  try {
   image.src=src;
   await image.decode();
   return image.naturalWidth>0&&image.naturalHeight>0;
  }catch{return false;}
  finally{clearTimeout(timer);}
 }

 return Object.freeze({catalog,loadWords,picturePool,pictureQuestions,verifyBrowserImage});
});
