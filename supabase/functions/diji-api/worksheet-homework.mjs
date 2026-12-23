// Worksheet questions are immutable snapshots of the teacher's PDF.
const imageRoot='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/word-images/';
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max?v.trim():null;
// Canonicalize only known curriculum asset paths, never a caller-supplied remote host.
export function assignmentImagePath(value){
 if(typeof value!=='string'||value.length>500)return null;
 if(value.startsWith(imageRoot)&&/^(256|512)\/\d{4}\.webp$/.test(value.slice(imageRoot.length)))return value;
 const asset=value.match(/(?:^|\/)(assets\/word-images\/(?:stylized-v1\/(?:256|512)\/\d{4}\.webp|dec2026-p\d+\/(?:256|512)\/[a-z0-9-]+\.webp|learning-v1\/[a-z0-9-]+\.webp|review-[a-z]{3}\d{1,2}\/\d{4}\.webp|pilot\/[a-z0-9-]+\.png))$/);
 return asset?'https://app.dijimedu.com/ingilizce/'+asset[1]:null;
}
export function worksheetAssignment(b,onInvalid=()=>{}){
 const invalid=message=>{onInvalid(message);return null;};
 const grade=Number(b.grade),deck=b.questions,level=b.level==null?'':b.level;
 if(level!==''&&!['A1','A2','B1','B2'].includes(level))return invalid('Çalışma kâğıdının seviyesi geçersiz.');
 if(!Number.isInteger(grade)||grade<1||grade>8||!Array.isArray(deck)||deck.length<1||deck.length>50)return invalid('Çalışma kâğıdının sınıfı veya soru sayısı geçersiz.');
 const questions=[];
 for(const [index,q] of deck.entries()){
  const questionError=message=>invalid((index+1)+'. soru: '+message);
  if(!q||!['quiz','blank','picture','match','matchText'].includes(q.kind))return questionError('Soru türü desteklenmiyor.');
  const prompt=clean(q.prompt,250),hint=q.hint?clean(q.hint,250):'';
  if(!prompt||hint===null||!Array.isArray(q.choices)||q.choices.length<(['match','matchText'].includes(q.kind)?2:3)||q.choices.length>4)return questionError('Soru metni veya seçenek sayısı geçersiz.');
  const choices=q.choices.map(c=>clean(c,250));
  if(choices.some(c=>!c)||new Set(choices.map(c=>c.normalize('NFC').toLocaleLowerCase('tr'))).size!==choices.length||!Number.isInteger(q.correct)||q.correct<0||q.correct>=choices.length)return questionError('Seçenekler veya doğru cevap geçersiz.');
  let image='';
  if(q.kind==='picture'||q.kind==='match'){
   image=assignmentImagePath(q.image);
   if(!image)return questionError('Görsel adresi desteklenmiyor.');
  }
  questions.push({kind:q.kind,prompt,hint,choices,image,correct:q.correct});
 }
 return {kind:'ders',title:(level?level+' Seviyesi':grade+'. Sınıf')+' · İngilizce Çalışma Kâğıdı',payload:{contentType:'worksheet',grade,...(level?{level}:{}),questions}};
}
export function worksheetPublic(payload){
 return {grade:payload.grade,...(payload.level?{level:payload.level}:{}),questions:payload.questions.map(({correct,...q})=>q)};
}
export function gradeWorksheet(payload,answers){
 const qs=payload?.questions;
 if(!Array.isArray(qs)||!qs.length||!Array.isArray(answers)||answers.length!==qs.length||answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=qs[i].choices.length))return null;
 const review=qs.map((q,i)=>({number:i+1,selected:answers[i],correct:q.correct,ok:answers[i]===q.correct}));
 const correct=review.filter(x=>x.ok).length;
 return {correct,wrong:qs.length-correct,total:qs.length,score:Math.round(100*correct/qs.length),review};
}

// A stale roster must never turn a private selection into a whole-class assignment.
export function worksheetRecipients(ids, roster){
 if(!Array.isArray(ids)||!ids.length||ids.length>roster.length)return null;
 const allowed=new Set(roster.map(s=>String(s.id)));
 if(ids.some(id=>typeof id!=='string'||!allowed.has(id)))return null;
 return [...new Set(ids)];
}
