// Review-only UI. Host must supply its existing authenticated request adapter.
// No credentials stored, no files sent before explicit file-specific confirmation.
const MAX=8_000_000;
export async function verifySelectedFile(file,manifest,{digest=globalThis.crypto?.subtle}={}){
 if(!file||!Number.isInteger(file.size)||file.size<1||file.size>MAX||!digest)throw Error('Dosya boyutu veya güvenli doğrulama geçersiz.');
 const bytes=await file.arrayBuffer();
 const hash=Array.from(new Uint8Array(await digest.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==manifest.sha256)throw Error('Dosya onaylı paketle eşleşmiyor.');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
 if(raw.charCodeAt(0)===0xfeff)throw Error('Dosya kodlaması geçersiz.');
 const bank=JSON.parse(raw);
 if((bank.program??'standard')!==manifest.program||bank.revision!==manifest.revision||bank.groups?.length!==manifest.count)throw Error('Program, sürüm veya soru adedi uyuşmuyor.');
 return raw;
}
export async function mountExamImportReview(root,{request,isOwner}){
 let disposed=false;
 const active=()=>!disposed&&isOwner();
 const node=(tag,label)=>{const el=document.createElement(tag);if(label)el.textContent=label;return el;};
 root.replaceChildren();
 const title=node('h2','Özel soru bankası · inceleme'),info=node('p','Yalnız onaylı dosyalar alınır. Dosya aktarımı sınavları otomatik yayımlamaz.');
 const status=node('p','Yetki kontrol ediliyor…');status.setAttribute('role','status');
 root.append(title,info,status);
 const dispose=()=>{disposed=true;root.replaceChildren();};
 try {
  if(!active())throw Error();
  const data=await request('status',null,null);
  if(!active())return dispose;
  if(!data?.ok||!Array.isArray(data.programs))throw Error();
  status.textContent=data.programs.length?'Onaylı programlar':'Aktarım penceresi kapalı.';
  for(const m of data.programs){
   if(!['standard','cyd'].includes(m.program)||!/^([0-9a-f]{64})$/.test(m.sha256)||!Number.isInteger(m.count))continue;
   const section=node('section'),heading=node('h3',m.program==='standard'?'Standart İngilizce':'Çoklu Yabancı Dil');
   section.append(heading,node('p',m.revision+' · '+m.count+' soru grubu'));
   const input=node('input');input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label',heading.textContent+' özel JSON');
   const action=node('button',m.received?'İnceleme için alındı':'Dosyayı doğrula');action.type='button';action.disabled=true;
   input.disabled=Boolean(m.received);
   const feedback=node('p',m.received?'Yayın onayı bekleniyor.':'');
   feedback.setAttribute('role','status');
   let verifiedFile=null,verifiedRaw=null,generation=0;
   input.onchange=()=>{generation++;verifiedRaw=null;verifiedFile=null;action.textContent='Dosyayı doğrula';action.disabled=!active()||!input.files?.length;feedback.textContent='';};
   action.onclick=async()=>{
    if(!active()||action.disabled)return;
    const chosen=input.files?.[0],ticket=generation;
    action.disabled=true;input.disabled=true;
    try{
     if(!verifiedRaw||verifiedFile!==chosen){
      const raw=await verifySelectedFile(chosen,m);
      if(!active()||ticket!==generation)return;
      verifiedRaw=raw;verifiedFile=chosen;action.textContent='Özel incelemeye gönder';feedback.textContent='SHA-256, program, sürüm ve grup adedi eşleşti.';
     }else{
      const raw=verifiedRaw;verifiedRaw=null;verifiedFile=null;
      const result=await request('stage',m.program,raw);
      if(!active()||ticket!==generation)return;
      if(!result?.ok||!result.staged)throw Error('Sunucu dosyayı kabul etmedi. Aktarım durduruldu.');
      input.value='';action.textContent='İnceleme için alındı';feedback.textContent='Dosya alındı. Canlı banka değişmedi.';return;
     }
    }catch(e){if(active()&&ticket===generation){verifiedRaw=null;verifiedFile=null;action.textContent='Dosyayı doğrula';feedback.textContent='Doğrulama veya aktarım başarısız. Dosya ve erişim durumunu kontrol edin.';}}
    finally{if(active()&&ticket===generation&&action.textContent!=='İnceleme için alındı'){input.disabled=false;action.disabled=!input.files?.length;}}
   };
   section.append(input,action,feedback);root.append(section);
  }
 }catch{if(active())status.textContent='Yetki veya inceleme bağlantısı kullanılamıyor.';}
 return dispose;
}
