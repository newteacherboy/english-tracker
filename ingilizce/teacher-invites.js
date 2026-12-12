/* Only student invitation links, never teacher sign-in codes. */
(()=>{'use strict';
 const D=document,APP='https://app.dijimedu.com/ingilizce/';
 const clean=v=>String(v||'').trim().toUpperCase(),valid=v=>/^[A-Z0-9]{1,10}$/.test(v);
 const link=code=>{code=clean(code);if(!valid(code))throw Error('Geçerli bir öğrenci davet kodu gerekli.');const u=new URL(APP);u.searchParams.set('kod',code);u.searchParams.set('sinifaKatil','1');return u.href;};
 function parse(v){const x=String(v||'').trim();if(valid(clean(x)))return clean(x);try{const u=new URL(x);if(u.origin!==new URL(APP).origin||!['/ingilizce','/ingilizce/'].includes(u.pathname)||!['sinifaKatil','zirveOgretmen'].some(k=>u.searchParams.get(k)==='1'))return '';const c=clean(u.searchParams.get('kod'));return valid(c)?c:'';}catch{return '';}}
 async function copy(v){try{await navigator.clipboard.writeText(v);return true;}catch{const a=D.createElement('textarea');a.value=v;a.style.cssText='position:fixed;opacity:0';(D.getElementById("dmTeacherInviteShare")||D.body).append(a);a.select();let ok=false;try{ok=D.execCommand('copy');}catch{}a.remove();return ok;}}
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
   <p>Bu bağlantıyla yeni öğrenci hesabı açanlar otomatik olarak size bağlanır.</p>
   <input type="text" readonly aria-label="Davet bağlantısı">
   <div class="dm-invite-share-actions">
    <button type="button" data-share>Bağlantıyı paylaş</button>
    <button type="button" data-copy>Bağlantıyı kopyala</button>
    <p role="status"></p>
   </div>`;
  const status=panel.querySelector('[role="status"]');
  const field=panel.querySelector('input');
  field.value=url;
  field.onclick=()=>field.select();
  const close=panel.querySelector('[data-close]');
  close.onclick=()=>panel.close();
  panel.addEventListener('click',event=>{
   if(event.target!==panel)return;
   const bounds=panel.getBoundingClientRect();
   if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)panel.close();
  });
  panel.addEventListener('close',()=>{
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
 }
 window.dmTeacherInvites={open,link,parse};
})();
