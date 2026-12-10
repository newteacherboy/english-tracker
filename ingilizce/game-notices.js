(()=>{'use strict';
const select=()=>document.getElementById('dmGameNoticeSelect');
const admin=()=>window.dmTeacherVerifiedAdmin===true||sessionStorage.getItem('ing_ogr_yonetici')==='1';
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
function selection(){
 if(!admin())return '';
 return select()?.value||'';
}
function fill(){
 const field=document.getElementById('dmGameNoticeFields'), menu=select();
 if(!field||!menu)return;
 field.hidden=!admin();
 if(field.hidden)return;
 const old=menu.value;
 menu.replaceChildren(new Option('Standart duyuru',''));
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
 if([...menu.options].some(item=>item.value===old))menu.value=old;
 const preview=document.getElementById('dmGameNoticePreview');
 const update=()=>{preview.hidden=!selection();};
 menu.onfocus=()=>{if(menu.options.length<=1)fill();};
 menu.onchange=()=>{
  update();
  const title=document.getElementById('duyuruBaslikInput');
  if(selection()&&!title.value.trim())title.value=menu.selectedOptions[0].textContent;
 };
 update();
 preview.onclick=()=>{
  const game=parse(selection());
  if(game)show({baslik:document.getElementById('duyuruBaslikInput').value||menu.selectedOptions[0].textContent,
   mesaj:document.getElementById('duyuruMesajInput').value},game,null,true);
 };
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
window.dmGameNotices={parse,fill,selection,show};
})();
