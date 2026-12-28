// Keep the file local. A native save is complete only after the picker confirms it.
(()=>{
 'use strict';
 const types={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',zip:'application/zip',mp3:'audio/mpeg',csv:'text/csv'};
 const host=()=>{try{if(parent.document)return parent}catch{}return window};
 const base64=blob=>new Promise((resolve,reject)=>{
  const r=new FileReader();
  r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('Dosya okunamadı.'));
  r.readAsDataURL(blob);
 });
 function browserDownload(h,blob,name){
  const url=h.URL.createObjectURL(blob),a=h.document.createElement('a');
  a.href=url;a.download=name;a.hidden=true;
  try{(h.document.querySelector('dialog[open]')||h.document.body).append(a);a.click()}
  finally{a.remove();h.setTimeout(()=>h.URL.revokeObjectURL(url),300000)}
  return 'İndirme başlatıldı. İndirilenler klasörünü kontrol edebilirsin.';
 }
 async function save(blob,name,{share=false,valid=()=>true}={}){
  const h=host(),nav=h.navigator,cap=h.Capacitor,ext=name.split('.').pop().toLowerCase();
  if(!Object.hasOwn(types,ext)||!blob?.size||!valid())throw Error('Dosya hazırlanamadı veya oturum değişti.');
  const filename=(name.slice(0,-ext.length-1).replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9-]+/g,'-').slice(0,100)||'DijiMedu')+'.'+ext;
  const native=!!cap?.isNativePlatform?.();
  const mobile=native||/iPhone|iPad|iPod|Android/i.test(nav.userAgent)||(nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
  const plugin=native&&cap.isPluginAvailable?.('DmPdfExport')&&(cap.Plugins?.DmPdfExport||cap.registerPlugin?.('DmPdfExport'));
  const extended=cap?.PluginHeaders?.some(p=>p.name==='DmPdfExport'&&p.methods?.some(m=>m.name==='saveDocument'));
  if(plugin&&(ext==='pdf'||extended)&&!share){
   if(blob.size>24000000)throw Error('Dosya mobil kayıt sınırından büyük. Belgeleri ayrı ayrı indir.');
   const data=await base64(blob);
   if(!valid())throw Error('Oturum değişti.');
   const result=await plugin[ext==='pdf'?'save':'saveDocument']({filename,data});
   if(result?.cancelled)return 'Kaydetme iptal edildi.';
   if(!result?.saved)throw Error('Dosya kaydedilemedi.');
   return filename+' kaydedildi.';
  }
  if((mobile||share)&&typeof nav.share==='function'&&typeof nav.canShare==='function'){
   const file=new h.File([blob],filename,{type:types[ext]});
   // A text-only Capacitor shim returns true for even an empty share.
   if(!nav.canShare({})&&nav.canShare({files:[file]})){
    try{
     await nav.share({files:[file],title:filename});
     return 'Dosya paylaşım menüsüne iletildi.';
    }catch(e){
     if(e.name==='AbortError')return 'Paylaşım iptal edildi.';
     if(native||share)throw Error('Dosya paylaşımı açılamadı. Tarayıcıdan indirmeyi dene.');
    }
   }
  }
  if(native)throw Error('Bu uygulama sürümü '+ext.toUpperCase()+' kaydını desteklemiyor. Öğretmen panelini Safari veya Chrome’da açıp indir.');
  if(share)throw Error('Paylaşım desteklenmiyor. İndir düğmesini kullan.');
  return browserDownload(h,blob,filename);
 }
 window.DMTeacherFiles={save};
})();
