/* Student invitation codes only; never teacher sign-in codes. QR generation and image decoding stay on device. */
(()=>{'use strict';
 const D=document,APP='https://app.dijimedu.com/ingilizce/',SRC=new URL('vendor/dm-qr-bundle.js?v=1',D.currentScript?.src||location.href).href;
 const clean=v=>String(v||'').trim().toUpperCase(),valid=v=>/^[A-Z0-9]{1,10}$/.test(v);
 const link=code=>{code=clean(code);if(!valid(code))throw Error('Geçerli bir öğrenci davet kodu gerekli.');const u=new URL(APP);u.searchParams.set('kod',code);u.searchParams.set('sinifaKatil','1');return u.href;};
 function parse(v){const x=String(v||'').trim();if(valid(clean(x)))return clean(x);try{const u=new URL(x);if(u.origin!==new URL(APP).origin||!['/ingilizce','/ingilizce/'].includes(u.pathname)||!['sinifaKatil','zirveOgretmen'].some(k=>u.searchParams.get(k)==='1'))return '';const c=clean(u.searchParams.get('kod'));return valid(c)?c:'';}catch{return '';}}
 let loading;function load(){if(window.dmLocalQRCode&&window.dmLocalQRDecode)return Promise.resolve();if(!loading)loading=new Promise((ok,no)=>{const s=D.createElement('script');s.src=SRC;s.onload=()=>window.dmLocalQRCode&&window.dmLocalQRDecode?ok():no(Error('QR aracı hazır değil.'));s.onerror=()=>no(Error('QR aracı yüklenemedi.'));D.head.append(s);}).catch(e=>{loading=null;throw e;});return loading;}
 async function copy(v){try{await navigator.clipboard.writeText(v);return true;}catch{const a=D.createElement('textarea');a.value=v;a.style.cssText='position:fixed;opacity:0';D.body.append(a);a.select();let ok=false;try{ok=D.execCommand('copy');}catch{}a.remove();return ok;}}
 const filename='DijiMedu-sinif-daveti.png';
 async function saveImage(file, image, status){
  const data={files:[file]};
  try{
   if(navigator.share&&navigator.canShare?.(data)){
    await navigator.share(data);
    return;
   }
  }catch(error){
   if(error.name==='AbortError')return;
  }
  const download=D.createElement('a');
  download.href=image.src;
  download.download=file.name;
  D.body.append(download);
  download.click();
  download.remove();
  status.textContent='İndirme görünmüyorsa QR görseline uzun basıp kaydet.';
 }

 async function open(code){
  let url;
  try{url=link(code);}catch(error){return alert(error.message);}
  const previous=D.getElementById('dmTeacherInviteShare');
  if(previous){previous.close();previous.remove();}
  const origin=D.activeElement;
  const panel=D.createElement('dialog');
  panel.id='dmTeacherInviteShare';
  panel.setAttribute('aria-labelledby','dmTeacherInviteTitle');
  panel.innerHTML=`
   <header class="dm-invite-share-heading">
    <h2 id="dmTeacherInviteTitle">Öğrenci davet et</h2>
    <button type="button" data-close aria-label="Kapat">×</button>
   </header>
   <div class="dm-invite-share-qr">
    <p>Davet kodu <strong data-code></strong></p>
    <div class="dm-invite-share-image" hidden><img alt="Sınıf daveti QR kodu" width="480" height="480" draggable="false" hidden></div>
   </div>
   <div class="dm-invite-share-actions">
    <button type="button" data-download disabled>QR görselini indir</button>
    <button type="button" data-share>Bağlantıyı paylaş</button>
    <button type="button" data-copy>Bağlantıyı kopyala</button>
    <p role="status"></p>
   </div>`;
  const status=panel.querySelector('[role="status"]');
  const image=panel.querySelector('img');
  const download=panel.querySelector('[data-download]');
  const close=panel.querySelector('[data-close]');
  panel.querySelector('[data-code]').textContent=clean(code);
  close.onclick=()=>panel.close();
  panel.addEventListener('click',event=>{
   if(event.target!==panel)return;
   const bounds=panel.getBoundingClientRect();
   if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)panel.close();
  });
  let imageUrl='';
  panel.addEventListener('close',()=>{
   if(imageUrl)URL.revokeObjectURL(imageUrl);
   panel.remove();
   if(!D.getElementById(panel.id))origin?.focus?.();
  },{once:true});
  panel.querySelector('[data-copy]').onclick=async()=>{
   status.textContent=await copy(url)?'Davet bağlantısı kopyalandı.':'Bağlantı kopyalanamadı.';
  };
  panel.querySelector('[data-share]').onclick=async()=>{
   try{if(navigator.share){await navigator.share({title:'DijiMedu sınıf daveti',url});return;}}
   catch(error){if(error.name==='AbortError')return;}
   status.textContent=await copy(url)?'Bağlantı kopyalandı.':'Bağlantı kopyalanamadı.';
  };
  D.body.append(panel);
  panel.showModal();
  close.focus();
  const imageBox=panel.querySelector('.dm-invite-share-image');
  try{
   await load();
   const canvas=D.createElement('canvas');
   await window.dmLocalQRCode.toCanvas(canvas,url,{width:480,margin:4,errorCorrectionLevel:'M'});
   const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!panel.open)return;
   if(!png)throw Error('QR görseli hazırlanamadı. Paneli yeniden aç.');
   const file=new File([png],filename,{type:'image/png'});
   imageUrl=URL.createObjectURL(file);
   image.src=imageUrl;
   image.hidden=false;
   if(imageBox)imageBox.hidden=false;
   download.disabled=false;
   download.onclick=async()=>{
    if(download.disabled)return;
    download.disabled=true;
    try{await saveImage(file,image,status);}
    finally{download.disabled=false;}
   };
  }catch(error){if(imageBox)imageBox.hidden=true;if(panel.open)status.textContent=error.message;}
 }
 async function decode(file){if(!file||!file.type.startsWith('image/')||file.size>15*1024*1024)throw Error('15 MB altında bir QR kod görseli seç.');await load();const url=URL.createObjectURL(file);try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});const canvas=D.createElement('canvas'),scale=Math.min(1,1200/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);const data=ctx.getImageData(0,0,canvas.width,canvas.height),result=window.dmLocalQRDecode(data.data,data.width,data.height);const code=parse(result?.data);if(!code)throw Error('Geçerli bir DijiMedu daveti bulunamadı.');return code;}finally{URL.revokeObjectURL(url);}}
 window.dmTeacherInvites={open,link,parse,decode};
})();