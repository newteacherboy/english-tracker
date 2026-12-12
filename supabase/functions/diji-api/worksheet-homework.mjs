// Worksheet questions are immutable snapshots of the teacher's PDF.
const imageRoot='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/word-images/';
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max?v.trim():null;
export function worksheetAssignment(b){
 const grade=Number(b.grade),deck=b.questions,level=b.level==null?'':b.level;
 if(level!==''&&!['A1','A2','B1','B2'].includes(level))return null;
 if(!Number.isInteger(grade)||grade<1||grade>8||!Array.isArray(deck)||deck.length<1||deck.length>50)return null;
 const questions=[];
 for(const q of deck){
  if(!q||!['quiz','blank','picture','match','matchText'].includes(q.kind))return null;
  const prompt=clean(q.prompt,250),hint=q.hint?clean(q.hint,250):'';
  if(!prompt||hint===null||!Array.isArray(q.choices)||q.choices.length<(['match','matchText'].includes(q.kind)?2:3)||q.choices.length>4)return null;
  const choices=q.choices.map(c=>clean(c,250));
  if(choices.some(c=>!c)||new Set(choices.map(c=>c.normalize('NFC').toLocaleLowerCase('tr'))).size!==choices.length||!Number.isInteger(q.correct)||q.correct<0||q.correct>=choices.length)return null;
  let image='';
  if(q.kind==='picture'||q.kind==='match'){
   if(typeof q.image!=='string'||q.image.length>500)return null;
   if(q.image.startsWith(imageRoot)&&/^(256|512)\/\d{4}\.webp$/.test(q.image.slice(imageRoot.length)))image=q.image;
   else{
    const asset=q.image.match(/(?:^|\/)(assets\/word-images\/(?:stylized-v1\/(?:256|512)\/\d{4}|dec2026-p\d+\/(?:256|512)\/[a-z0-9-]+|learning-v1\/[a-z0-9-]+)\.webp)$/);
    if(!asset)return null;
    image='https://app.dijimedu.com/ingilizce/'+asset[1];
   }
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
