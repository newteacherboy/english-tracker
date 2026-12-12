(()=>{'use strict';
const catalog=()=>[
 ['Oyunlar',window.dmGameAnnouncementCatalog?.()||[]],
 ['Düello',window.dmDuelShelf?.catalog?.()||[]]
];
const posterAsset='games-assets/approved-launch-posters.webp';
const posters={
 night:{title:'Gece Seferi',x:0,width:550,action:[16,87,68,9]},
 goal:{title:'Kelime Golü',x:563,width:545,action:[14,86.5,72,10]},
 fish:{title:'Papi Balıkçı',x:1125,width:547,action:[13,87,75,10]}
};
// Each sprite cell is an original illustration, shared only across aliases of the same game.
const noticeSheets=[[1199,1312],[1086,1448],[1086,1448],[1086,1449],[1774,887]];
const illustratedGames={
 'solo:papi-kafa-kupasi':[1,0,277],
 'solo:papi-vinc-operatoru':[1,1,39],
 'solo:papi-hazine-avi':[1,2,175],
 'solo:papi-dortnala':[1,3,27],
 'solo:papi-sapan':[2,0,119],
 'solo:papi-farm':[2,1,40],
 'solo:papi-kartopu':[2,2,199],
 'solo:papidalgasorfupremium':[2,3,185],
 'solo:papizzleactivity':[3,0,295],
 'solo:premiumwordmatchactivity':[3,1,161],
 'duel:live':[3,2,271],
 'duel:race':[3,3,197],
 'duel:sapan':[4,0,43],
 'duel:sentence-race':[4,1,96],
 'duel:snow':[4,2,191],
 'duel:fish':[4,3,325],
 'duel:gallop':[5,0,20],
 'duel:kafa':[5,1,174]
};
const artAliases={
 papidortnalapremium:'papi-dortnala',
 papisapanfirtinasipremium:'papi-sapan',
 'papi-dalga-sorfu':'papidalgasorfupremium'
};
function illustration(game){
 const key=game.id.toLowerCase();
 const record=illustratedGames[game.area+':'+(artAliases[key]||key)];
 if(!record)return null;
 const [sheet,cell,hue]=record;
 const [width,height]=noticeSheets[sheet-1];
 const w=width/2,h=height/(sheet===5?1:2);
 return {art:new URL('games-assets/notice-scenes-'+sheet+'.webp',location.href).href,
  crop:[cell%2*w+1,Math.floor(cell/2)*h+1,w-2,h-2,width,height],hue};
}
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
  return {area:match[1],id:match[2],art:url.href,crop:parseCrop(match[3]),poster:url.searchParams.get('noticePoster')};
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
   options.append(new Option(group==='Oyunlar'&&game.id==='papi-kartopu'?'Papi Kartopu':game.label,art.href));
   if(group==='Oyunlar'&&game.id==='papi-kelime-avi'){
    art.searchParams.set('noticePoster','night');
    options.append(new Option('Gece Seferi',art.href));
   }
  }
  if(options.children.length)menu.append(options);
 }
 const draft=()=>({baslik:title.value.trim(),mesaj:message.value.trim()});
 let suggestedTitle='';
 menu.onchange=()=>{
  const nextTitle=menu.value?menu.selectedOptions[0]?.textContent||'':'';
  if(!title.value.trim()||title.value===suggestedTitle)title.value=nextTitle;
  suggestedTitle=nextTitle;
 };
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
function useApprovedPoster(dialog,game,title,message){
 if(game.area!=='solo')return;
 const key=game.id.toLowerCase();
 const theme=key==='kelimegolusolo'?'goal':
  key==='papi-kelime-avi'?(game.poster==='night'||/gece seferi/i.test(title)?'night':'fish'):null;
 if(!theme)return;
 const poster=posters[theme];
 const scene=dialog.querySelector('.dm-game-notice-scene');
 const header=dialog.querySelector('header');
 const section=dialog.querySelector('section');
 const close=header.querySelector('button');
 const action=section.querySelector('[data-games]');
 const frame=document.createElement('div');
 frame.className='dm-notice-poster';
 frame.style.setProperty('--poster-width',poster.width);
 ['x','y','width','height'].forEach((key,i)=>frame.style.setProperty('--poster-action-'+key,poster.action[i]+'%'));
 frame.innerHTML='<svg aria-hidden="true" viewBox="'+poster.x+' 0 '+poster.width+' 941"><image href="'+posterAsset+'" width="1672" height="941"/></svg>';
 const art=frame.querySelector('image');
 art.addEventListener('load',()=>{
  dialog.dataset.approvedPoster=theme;
  close.className='dm-poster-close';
  action.className='dm-poster-play';
  action.hidden=false;
  action.disabled=dialog.dataset.preview==='true';
  frame.append(close,action);
  scene.hidden=true;
  header.hidden=true;
  section.hidden=true;
  if(message||title!==poster.title){
   const details=document.createElement('details');
   const summary=document.createElement('summary');
   summary.textContent='Duyuru metni';
   const content=document.createElement('div');
   const heading=document.createElement('strong');
   heading.textContent=title;
   const text=document.createElement('p');
   text.textContent=message;
   content.append(heading,text);
   details.append(summary,content);
   frame.append(details);
  }
  frame.hidden=false;
  close.focus({preventScroll:true});
 },{once:true});
 frame.hidden=true;
 dialog.append(frame);
}
function show(notice,game,onClose,preview=false){
 const dialog=document.createElement('dialog');
 const {layout,hue,label,duel}=appearance(game);
 const illustrationArt=illustration(game);
 const artwork=illustrationArt||game;
 dialog.className='dm-game-notice';
 dialog.dataset.layout=layout;
 if(illustrationArt){
  dialog.dataset.illustrated='';
  dialog.style.setProperty('--notice-art-ratio',illustrationArt.crop[2]/illustrationArt.crop[3]);
 }
 dialog.dataset.preview=String(preview);
 dialog.setAttribute('aria-label',notice.baslik?.trim()||label||(duel?'Düello':'Oyun duyurusu'));
 dialog.innerHTML='<div class="dm-game-notice-scene" aria-hidden="true"><img class="dm-game-notice-atmosphere" alt=""><img class="dm-game-notice-art" alt=""></div><header><span>Dijimedu</span><button type="button" aria-label="Kapat" autofocus>×</button></header><section><small></small><h2></h2><p></p><button type="button" data-games></button></section>';
 const scene=dialog.querySelector('.dm-game-notice-scene');
 for(const placeholder of scene.querySelectorAll('img')){
  if(!artwork.crop){
   placeholder.addEventListener('error',()=>{scene.hidden=true;},{once:true});
   placeholder.src=artwork.art;
   continue;
  }
  const ns='http://www.w3.org/2000/svg';
  const sprite=document.createElementNS(ns,'svg');
  const image=document.createElementNS(ns,'image');
  const [x,y,w,h,width,height]=artwork.crop;
  sprite.setAttribute('class',placeholder.className);
  sprite.setAttribute('viewBox',[x,y,w,h].join(' '));
  sprite.setAttribute('preserveAspectRatio',illustrationArt?'xMidYMid slice':'xMidYMid meet');
  image.setAttribute('width',width);
  image.setAttribute('height',height);
  image.setAttribute('href',artwork.art);
  if(illustrationArt)image.addEventListener('error',()=>{scene.hidden=true;},{once:true});
  sprite.append(image);
  placeholder.replaceWith(sprite);
 }
 dialog.style.setProperty('--notice-hue',illustrationArt?.hue??hue);
 const title=notice.baslik?.trim()||label||(duel?'Düello':'Oyun duyurusu');
 const subtitle=dialog.querySelector('small');
 subtitle.textContent=duel?'Düello':label;
 subtitle.hidden=!subtitle.textContent||subtitle.textContent===title;
 dialog.querySelector('h2').textContent=title;
 const message=dialog.querySelector('p');
 message.textContent=notice.mesaj||'';
 message.hidden=!message.textContent;
 const action=dialog.querySelector('[data-games]');
 action.hidden=preview&&!illustrationArt;
 action.disabled=preview;
 action.textContent=game.area==='duel'?'Düelloya git':'Oyunlara git';
 action.onclick=()=>{if(preview)return;dialog.close();if(game.area==='duel')window.dmDuelHomeAc?.();else document.querySelector('#bottomNavMobile [data-ekran="tab-aktiviteler"]')?.click();};
 dialog.querySelector('header button').onclick=()=>dialog.close();
 useApprovedPoster(dialog,game,title,message.textContent);
 dialog.addEventListener('close',()=>{dialog.remove();window.dmViewHistory?.leave?.(dialog);onClose?.();},{once:true});
 document.body.append(dialog);
 dialog.showModal();
 window.dmViewHistory?.track?.(dialog,{close:()=>dialog.close()});
 return dialog;
}
window.dmGameNotices={parse,openPublisher,show};
})();
