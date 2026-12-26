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
function teacherToken(){
 return window.dmTeacherPortalSession?.teacherToken||sessionStorage.getItem('ing_ogr_token')||'';
}
function canPublish(token=teacherToken()){
 return !!token&&teacherToken()===token&&!window.dmSmartboardMode&&
  window.dmTeacherVerifiedAdmin===true&&window.dmTeacherVerifiedAdminToken===token&&
  window.dmTeacherAnnouncementOwner===true;
}
async function publisherRequest(token,islem,data={}){
 if(!canPublish(token))throw Error('Duyuru yönetimi için teacher hesabına gir.');
 const request=new Request(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({islem,t:token,...data})});
 const response=await fetch(request);
 const result=await response.json();
 if(!response.ok||result.status==='error')throw Error(result.message||result.mesaj||'Duyuru işlemi yapılamadı.');
 return result;
}
function gameOptions(menu,kind){
 menu.replaceChildren(new Option(kind==='duel'?'Düello seç':'Oyun seç',''));
 const [group,games]=catalog()[kind==='duel'?1:0];
 for(const game of games){
  if(!validId(game.id))continue;
  let art=new URL(game.art||'papi-loading.webp',location.href);
  if(art.origin!==location.origin)art=new URL('papi-loading.webp',location.href);
  const crop=parseCrop(game.crop);
  art.hash='dm-game-notice='+kind+':'+game.id+(crop?':'+crop.join(','):'');
  menu.add(new Option(group==='Oyunlar'&&game.id==='papi-kartopu'?'Papi Kartopu':game.label,art.href));
  if(kind==='solo'&&game.id==='papi-kelime-avi'){
   art.searchParams.set('noticePoster','night');
   menu.add(new Option('Gece Seferi',art.href));
  }
 }
}
const targetLabels={herkes:'Herkes',all:'Herkes',students_only:'Yalnızca öğrenciler',teachers_only:'Yalnızca öğretmenler',
 secili:'Seçili öğrenciler',sinif:'Sınıf',sube:'Şube',ogretmen:'Bağlı öğrenciler'};
function openPublisher(initial='general'){
 const token=teacherToken();
 if(!canPublish(token)||document.getElementById('dmGamePublisher'))return;
 const dialog=document.createElement('dialog');
 dialog.id='dmGamePublisher';
 dialog.setAttribute('aria-labelledby','dmGamePublisherTitle');
 dialog.innerHTML=`
  <header><h2 id="dmGamePublisherTitle">Duyuru Yönetimi</h2><button type="button" data-close aria-label="Kapat">×</button></header>
  <nav aria-label="Duyuru bölümleri">
   <button type="button" data-mode="general">Genel</button><button type="button" data-mode="solo">Oyunlar</button>
   <button type="button" data-mode="duel">Düellolar</button><button type="button" data-mode="history">Geçmiş</button>
  </nav>
  <form>
   <label data-game hidden>Oyun<select name="game"></select></label>
   <label>Alıcılar<select name="audience" required>
    <option value="">Alıcı grubunu seç</option><option value="all">Herkes</option>
    <option value="students_only">Yalnızca öğrenciler</option><option value="teachers_only">Yalnızca öğretmenler</option>
    <option value="sinif">Seçili sınıflar</option><option value="sube">Seçili şubeler</option>
    <option value="secili">Seçili öğrenciler</option>
   </select></label>
   <label data-students hidden><span></span><select name="students" multiple size="4"></select></label>
   <label>Başlık<input name="title" required maxlength="120"></label>
   <label>Mesaj<textarea name="message" required maxlength="2000" rows="3"></textarea></label>
   <div data-general>
    <label>Görsel bağlantısı (isteğe bağlı)<input name="image" type="url" maxlength="2048" placeholder="https://"></label>
    <label>Renk teması<select name="theme"><option value="mavi">Mavi</option><option value="yesil">Yeşil</option>
     <option value="mor">Mor</option><option value="turuncu">Turuncu</option><option value="kirmizi">Kırmızı</option></select></label>
   </div>
   <div class="dm-publisher-actions"><button type="button" data-preview hidden>Önizle</button><button type="submit">Duyuruyu yayınla</button></div>
  </form>
  <section data-history hidden aria-label="Duyuru geçmişi"></section>
  <p role="status"></p>`;
 const form=dialog.querySelector('form'),history=dialog.querySelector('[data-history]'),status=dialog.querySelector('[role="status"]');
 const {game:menu,title,message,audience,students,image,theme}=form.elements;
 const buttons=[...dialog.querySelectorAll('[data-mode]')];
 const submit=form.querySelector('[type="submit"]'),preview=form.querySelector('[data-preview]');
 const gameLabel=dialog.querySelector('[data-game]');
 const gameName=gameLabel.firstChild;
 const studentLabel=dialog.querySelector('[data-students]');
 const general=dialog.querySelector('[data-general]');
 const draft=()=>({baslik:title.value.trim(),mesaj:message.value.trim()});
 const close=()=>dialog.close();
 let suggestedTitle='',mode='',busy=false,historyRequest=0;
 const roster=typeof globalDataCache!=='undefined'&&Array.isArray(globalDataCache)?globalDataCache:[];
 const names=[...new Set(roster.map(row=>String(row.ogrenci||'').trim()).filter(name=>name&&name.toLowerCase()!=='teacher'))];
 const classes=[...new Set(roster.map(row=>String(row.Sinif||row.sinif||'').trim()).filter(Boolean))].sort((a,b)=>Number(a)-Number(b));
 const branches=[...new Set(roster.flatMap(row=>{
  const grade=String(row.Sinif||row.sinif||'').trim();
  const branch=String(row.Sube||row.sube||row.SinifSube||'').trim();
  return grade&&branch?[grade+'|'+branch]:[];
 }))].sort((a,b)=>a.localeCompare(b,'tr',{numeric:true}));
 const selections={
  secili:{label:'Öğrenciler',options:names.sort((a,b)=>a.localeCompare(b,'tr')).map(value=>[value,value])},
  sinif:{label:'Sınıflar',options:classes.map(value=>[value,value+'. sınıf'])},
  sube:{label:'Şubeler',options:branches.map(value=>[value,value.replace('|','-')])}
 };
 for(const [target,group] of Object.entries(selections)){
  audience.querySelector('option[value="'+target+'"]').disabled=!group.options.length;
 }
 function syncAudience(){
  const group=selections[audience.value];
  studentLabel.hidden=!group;
  students.required=!!group;
  students.disabled=!group;
  studentLabel.querySelector('span').textContent=group?.label||'';
  students.replaceChildren(...(group?.options||[]).map(([value,label])=>new Option(label,value)));
 }
 audience.onchange=syncAudience;
 function syncAudienceLabel(){
  const chosen=audience.selectedOptions[0]?.textContent;
  submit.textContent=audience.value?chosen+' için yayınla':'Duyuruyu yayınla';
 }
 audience.addEventListener('change',syncAudienceLabel);
 async function loadHistory(){
  const request=++historyRequest;
  history.textContent='Yükleniyor…';
  try{
   const items=await publisherRequest(token,'duyuruListesiGetir');
   if(request!==historyRequest||mode!=='history'||!dialog.open)return;
   history.replaceChildren();
   if(!items.length){history.textContent='Henüz duyuru yok.';return;}
   for(const item of items){
    const card=document.createElement('article'),heading=document.createElement('strong'),details=document.createElement('small');
    const game=parse(item.gorselLink);
    const active=item.aktif==='evet';
    heading.textContent=item.baslik;
    details.textContent=[game?(game.area==='duel'?'Düello':'Oyun'):'Genel',
     targetLabels[item.hedefTipi]||item.hedefTipi,active?'Yayında':'Durduruldu',
     new Date(item.tarih).toLocaleDateString('tr-TR')].join(' · ');
    card.append(heading,details);
    for(const [label,action] of [[active?'Durdur':'Yayına al','duyuruAktifPasif'],['Sil','duyuruSil']]){
     const button=document.createElement('button');
     button.type='button';button.textContent=label;
     button.onclick=async()=>{
      if(busy||action==='duyuruSil'&&!window.confirm('Bu duyuru silinsin mi?'))return;
      setBusy(true);
      try{
       await publisherRequest(token,action,{duyuruId:item.id,durum:!active});
       await loadHistory();
      }catch(error){status.textContent=error.message;}
      finally{setBusy(false);}
     };
     card.append(button);
    }
    history.append(card);
   }
  }catch(error){if(request===historyRequest&&mode==='history')history.textContent=error.message;}
 }
 function setBusy(state){
  busy=state;
  submit.disabled=state;
  buttons.forEach(button=>{button.disabled=state;});
 }
 function selectMode(next){
  if(busy||next===mode)return;
  mode=next;
  const isGame=mode==='solo'||mode==='duel';
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  form.hidden=mode==='history';
  history.hidden=mode!=='history';
  status.textContent='';
  if(mode==='history'){void loadHistory();return;}
  gameName.textContent=mode==='duel'?'Düello':'Oyun';
  gameLabel.hidden=!isGame;
  menu.required=isGame;
  menu.disabled=!isGame;
  general.hidden=isGame;
  image.disabled=isGame;
  theme.disabled=isGame;
  preview.hidden=!isGame;
  if(isGame&&menu.dataset.kind!==mode){gameOptions(menu,mode);menu.dataset.kind=mode;}
 }
 buttons.forEach(button=>{button.onclick=()=>selectMode(button.dataset.mode);});
 menu.onchange=()=>{
  const nextTitle=menu.value?menu.selectedOptions[0]?.textContent||'':'';
  if(!title.value.trim()||title.value===suggestedTitle)title.value=nextTitle;
  suggestedTitle=nextTitle;
 };
 preview.onclick=()=>{
  const game=parse(menu.value);
  if(!game){menu.reportValidity();return;}
  show(draft(),game,null,true);
 };
 dialog.querySelector('[data-close]').onclick=close;
 form.onsubmit=async event=>{
  event.preventDefault();
  if(busy||!canPublish(token)||!form.reportValidity())return;
  const data=draft();
  if(!data.baslik||!data.mesaj){status.textContent='Başlık ve mesaj gerekli.';return;}
  const isGame=mode==='solo'||mode==='duel';
  if(isGame&&!parse(menu.value))return;
  const target=audience.value;
  const selected=selections[target]?[...students.selectedOptions].map(option=>option.value):[];
  setBusy(true);status.textContent='Yayınlanıyor…';
  try{
   await publisherRequest(token,'duyuruEkle',{
    ...data,gorselLink:isGame?menu.value:image.value.trim(),hedefTipi:target,
    hedefListesi:selected,gosterimSinir:1,tema:isGame?'mavi':theme.value
   });
   form.reset();syncAudience();syncAudienceLabel();suggestedTitle='';
   status.textContent=(targetLabels[target]||'Seçili alıcılar')+' için duyuru yayınlandı.';
  }catch(error){status.textContent=error.message;}
  finally{setBusy(false);}
 };
 const verify=()=>{if(!canPublish(token))close();};
 window.addEventListener('dm:teacher-admin-role-verified',verify);
 dialog.addEventListener('close',()=>{
  window.removeEventListener('dm:teacher-admin-role-verified',verify);
  dialog.remove();window.dmViewHistory?.leave?.(dialog);
 },{once:true});
 document.body.append(dialog);dialog.showModal();
 syncAudience();selectMode(['solo','duel','history'].includes(initial)?initial:'general');
 window.dmViewHistory?.track?.(dialog,{close});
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
  action.hidden=!!window.dmTeacherPortalMode&&dialog.dataset.preview!=='true';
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
 action.hidden=preview?!illustrationArt:!!window.dmTeacherPortalMode;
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
function inviteArtwork(id){
 // Use only the illustration above the baked-in title and controls.
 const poster=id==='kelimeGoluSolo'?posters.goal:id==='papi-kelime-avi'?posters.fish:null;
 if(poster)return {art:posterAsset,crop:[poster.x+3,84,poster.width-6,436,1672,941].join(',')};
 const scene=illustration({area:'solo',id});
 return scene&&{art:scene.art,crop:scene.crop.join(',')};
}
window.dmGameNotices={parse,canPublish,openPublisher,show,inviteArtwork};
})();
