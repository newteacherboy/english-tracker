(()=>{'use strict';
const catalog=()=>[
 ['Oyunlar',window.dmGameAnnouncementCatalog?.()||[]],
 ['Düello',window.dmDuelShelf?.catalog?.()||[]]
];
const validId=id=>/^[a-z0-9_-]{1,100}$/i.test(id);
function parseCrop(value){
 const parts=value?.split(',').map(Number);
 if(parts?.length!==6||!parts.every(n=>Number.isFinite(n)&&n>=0&&n<=4096))return null;
 const [x,y,w,h,width,height]=parts;
 return w&&h&&x+w<=width&&y+h<=height?parts:null;
}
function parse(value){
 if(!value)return null;
 try{
  const url=new URL(value,location.href);
  const match=url.hash.match(/^#dm-game-notice=(solo|duel):([a-z0-9_-]{1,100})(?::([0-9.,]{1,72}))?$/i);
  if(!match||url.origin!==location.origin)return null;
  url.hash='';
  return {area:match[1],id:match[2],art:url.href,crop:parseCrop(match[3])};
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
   const crop=parseCrop(game.crop);
   art.hash='dm-game-notice='+(group==='Düello'?'duel':'solo')+':'+game.id+(crop?':'+crop.join(','):'');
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
function appearance(game){
 const duel=game.area==='duel';
 const entry=duel?window.dmDuelShelf?.catalog?.()?.find(item=>item.id===game.id):null;
 const key=game.id.toLowerCase();
 const layout=duel?'duel':/balik|surf|farm/.test(key)?'coast':/gol|kafa|ralli|race|dortnala/.test(key)?'stadium':'cinema';
 const hue=entry?.hue??(key==='papi-kelime-avi'?169:[...key].reduce((n,c)=>(n*31+c.charCodeAt(0))%360,0));
 return {layout,hue,label:entry?.label||'',duel};
}
function show(notice,game,onClose,preview=false){
 const dialog=document.createElement('dialog');
 const {layout,hue,label,duel}=appearance(game);
 dialog.className='dm-game-notice';
 dialog.dataset.layout=layout;
 dialog.setAttribute('aria-label',notice.baslik?.trim()||label||(duel?'Düello':'Oyun duyurusu'));
 dialog.innerHTML='<div class="dm-game-notice-scene" aria-hidden="true"><img class="dm-game-notice-atmosphere" alt=""><img class="dm-game-notice-art" alt=""></div><header><span>Dijimedu</span><button type="button" aria-label="Kapat" autofocus>×</button></header><section><small></small><h2></h2><p></p><button type="button" data-games></button></section>';
 const scene=dialog.querySelector('.dm-game-notice-scene');
 for(const placeholder of scene.querySelectorAll('img')){
  if(!game.crop){
   placeholder.addEventListener('error',()=>{scene.hidden=true;},{once:true});
   placeholder.src=game.art;
   continue;
  }
  const ns='http://www.w3.org/2000/svg';
  const sprite=document.createElementNS(ns,'svg');
  const image=document.createElementNS(ns,'image');
  const [x,y,w,h,width,height]=game.crop;
  sprite.setAttribute('class',placeholder.className);
  sprite.setAttribute('viewBox',[x,y,w,h].join(' '));
  sprite.setAttribute('preserveAspectRatio','xMidYMid meet');
  image.setAttribute('width',width);
  image.setAttribute('height',height);
  image.setAttribute('href',game.art);
  sprite.append(image);
  placeholder.replaceWith(sprite);
 }
 dialog.style.setProperty('--notice-hue',hue);
 const title=notice.baslik?.trim()||label||(duel?'Düello':'Oyun duyurusu');
 const subtitle=dialog.querySelector('small');
 subtitle.textContent=duel?'Düello':label;
 subtitle.hidden=!subtitle.textContent||subtitle.textContent===title;
 dialog.querySelector('h2').textContent=title;
 const message=dialog.querySelector('p');
 message.textContent=notice.mesaj||'';
 message.hidden=!message.textContent;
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
