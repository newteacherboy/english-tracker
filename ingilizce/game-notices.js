(()=>{'use strict';
const catalog=()=>[
 ['Oyunlar',window.dmGameAnnouncementCatalog?.()||[]],
 ['Düello',window.dmDuelShelf?.catalog?.()||[]]
];
const validId=id=>/^[a-z0-9_-]{1,100}$/i.test(id);
function parse(value){
 if(!value)return null;
 try{
  const url=new URL(value,location.href);
  const match=url.hash.match(/^#dm-game-notice=(solo|duel):([a-z0-9_-]{1,100})$/i);
  if(!match||url.origin!==location.origin)return null;
  url.hash='';
  return {area:match[1],id:match[2],art:url.href};
 }catch{return null;}
}
function openPublisher(){
 const token=window.dmTeacherPortalSession?.teacherToken;
 const authorized=()=>token&&window.dmTeacherPortalSession?.teacherToken===token&&
  window.dmTeacherVerifiedAdmin===true&&window.dmTeacherVerifiedAdminToken===token;
 if(!authorized()||document.getElementById('dmGamePublisher'))return;
 const dialog=document.createElement('dialog');
 dialog.id='dmGamePublisher';
 dialog.setAttribute('aria-labelledby','dmGamePublisherTitle');
 dialog.innerHTML='<form><h2 id="dmGamePublisherTitle">Oyun Duyuruları</h2><p>Tüm kişisel hesaplarda bir kez gösterilir.</p><label>Oyun<select name="game" required></select></label><label>Başlık<input name="title" required maxlength="120"></label><label>Mesaj<textarea name="message" required maxlength="2000" rows="3"></textarea></label><div><button type="button" data-preview>Önizle</button><button type="submit">Herkese yayınla</button><button type="button" data-close>Kapat</button></div><p role="status"></p></form>';
 const form=dialog.querySelector('form'),{game:menu,title,message}=form.elements,status=form.querySelector('[role="status"]');
 const submit=form.querySelector('[type="submit"]');
 menu.add(new Option('Oyun seç',''));
 for(const [group,games] of catalog()){
  const options=document.createElement('optgroup');
  options.label=group;
  for(const game of games){
   if(!validId(game.id))continue;
   let art=new URL(game.art||'papi-loading.webp',location.href);
   if(art.origin!==location.origin)art=new URL('papi-loading.webp',location.href);
   art.hash='dm-game-notice='+(group==='Düello'?'duel':'solo')+':'+game.id;
   options.append(new Option(game.label,art.href));
  }
  if(options.children.length)menu.append(options);
 }
 const draft=()=>({baslik:title.value.trim(),mesaj:message.value.trim()});
 menu.onchange=()=>{if(!title.value.trim())title.value=menu.selectedOptions[0]?.value?menu.selectedOptions[0].textContent:'';};
 form.querySelector('[data-preview]').onclick=()=>{
  const game=parse(menu.value);
  if(game&&form.reportValidity())show(draft(),game,null,true);
 };
 form.querySelector('[data-close]').onclick=()=>dialog.close();
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!authorized()||submit.disabled||!parse(menu.value))return;
  const data=draft();
  if(!data.baslik||!data.mesaj){status.textContent='Başlık ve mesaj gerekli.';return;}
  submit.disabled=true;status.textContent='Yayınlanıyor…';
  try{
   // Use a separate request so the class announcement form cannot supply its target.
   const request=new Request(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    islem:'duyuruEkle',t:token,...data,gorselLink:menu.value,hedefTipi:'all',hedefListesi:[],gosterimSinir:1,tema:'mavi'
   })});
   const response=await fetch(request);
   const result=await response.json();
   if(!response.ok||result.status!=='success')throw Error(result.message||result.mesaj||'Duyuru yayınlanamadı.');
   form.reset();status.textContent='Duyuru tüm kişisel hesaplar için yayınlandı.';
  }catch(error){status.textContent=error.message;}
  finally{submit.disabled=false;}
 };
 dialog.addEventListener('close',()=>{dialog.remove();window.dmViewHistory?.leave?.(dialog);},{once:true});
 document.body.append(dialog);dialog.showModal();
 window.dmViewHistory?.track?.(dialog,{close:()=>dialog.close()});
}
function show(notice,game,onClose,preview=false){
 const dialog=document.createElement('dialog');
 dialog.className='dm-game-notice';
 dialog.setAttribute('aria-label',notice.baslik||'Oyun duyurusu');
 dialog.innerHTML='<img class="dm-game-notice-art" alt=""><header>Dijimedu<button type="button" aria-label="Kapat" autofocus>×</button></header><section><small></small><h2></h2><p></p><button type="button" data-games></button></section>';
 const art=dialog.querySelector('img');
 art.src=game.art;
 art.addEventListener('error',()=>art.hidden=true,{once:true});
 const hue=[...game.id].reduce((n,c)=>(n*31+c.charCodeAt(0))%360,0);
 dialog.style.setProperty('--notice-hue',game.id==='papi-kelime-avi'?169:hue);
 dialog.querySelector('small').textContent=game.id==='papi-kelime-avi'?'Gece Seferi':game.area==='duel'?'Düello':'Oyunlar';
 dialog.querySelector('h2').textContent=notice.baslik;
 dialog.querySelector('p').textContent=notice.mesaj;
 const action=dialog.querySelector('[data-games]');
 action.hidden=preview;
 action.textContent=game.area==='duel'?'Düelloya git':'Oyunlara git';
 action.onclick=()=>{dialog.close();if(game.area==='duel')window.dmDuelHomeAc?.();else document.querySelector('#bottomNavMobile [data-ekran="tab-aktiviteler"]')?.click();};
 dialog.querySelector('header button').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{dialog.remove();window.dmViewHistory?.leave?.(dialog);onClose?.();},{once:true});
 document.body.append(dialog);
 dialog.showModal();
 window.dmViewHistory?.track?.(dialog,{close:()=>dialog.close()});
 return dialog;
}
window.dmGameNotices={parse,openPublisher,show};
})();
