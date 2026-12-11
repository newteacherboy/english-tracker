// Worksheet questions are immutable snapshots of the teacher's PDF.
const imageRoot='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/word-images/';
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max?v.trim():null;
export function worksheetAssignment(b){
 const grade=Number(b.grade),deck=b.questions;
 if(!Number.isInteger(grade)||grade<1||grade>8||!Array.isArray(deck)||deck.length<1||deck.length>50)return null;
 const questions=[];
 for(const q of deck){
  if(!q||!['quiz','blank','picture','match'].includes(q.kind))return null;
  const prompt=clean(q.prompt,250),hint=q.hint?clean(q.hint,250):'';
  if(!prompt||hint===null||!Array.isArray(q.choices)||q.choices.length<3||q.choices.length>4)return null;
  const choices=q.choices.map(c=>clean(c,250));
  if(choices.some(c=>!c)||new Set(choices.map(c=>c.normalize('NFC').toLocaleLowerCase('tr'))).size!==choices.length||!Number.isInteger(q.correct)||q.correct<0||q.correct>=choices.length)return null;
  let image='';
  if(q.kind==='picture'||q.kind==='match'){
   if(typeof q.image!=='string'||!q.image.startsWith(imageRoot)||!/^(256|512)\/\d{4}\.webp$/.test(q.image.slice(imageRoot.length)))return null;
   image=q.image;
  }
  questions.push({kind:q.kind,prompt,hint,choices,image,correct:q.correct});
 }
 return {kind:'ders',title:grade+'. Sınıf · İngilizce Çalışma Kâğıdı',payload:{contentType:'worksheet',grade,questions}};
}
export function worksheetPublic(payload){
 return {grade:payload.grade,questions:payload.questions.map(({correct,...q})=>q)};
}
export function gradeWorksheet(payload,answers){
 const qs=payload?.questions;
 if(!Array.isArray(qs)||!qs.length||!Array.isArray(answers)||answers.length!==qs.length||answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=qs[i].choices.length))return null;
 const review=qs.map((q,i)=>({number:i+1,selected:answers[i],correct:q.correct,ok:answers[i]===q.correct}));
 const correct=review.filter(x=>x.ok).length;
 return {correct,wrong:qs.length-correct,total:qs.length,score:Math.round(100*correct/qs.length),review};
}
