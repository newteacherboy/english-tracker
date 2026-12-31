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
const memberArt='holiday-splashes/papi-panel.svg';
const memberPrefix='https://app.dijimedu.com/ingilizce/papi-loading.webp#dm-member=';
const memberThemes=['Altın Taç','Galaksi','Papi Partisi'];
function memberParse(link){
 if(typeof link!=='string'||!link.startsWith(memberPrefix))return null;
 const m=/^(pro|premium_pro):([012]):(student|teacher)$/.exec(link.slice(memberPrefix.length));
 if(!m)return null;
 try{return {area:'member',plan:m[1],theme:+m[2],role:m[3],name:''}}catch{return null}
}
function memberInfo(d){
 const plus=d.plan==='premium_pro';
 return {label:plus?'Premium Pro':'Pro',perks:d.role==='teacher'?(plus?['Akıllı Sınav Üretici','Yıllık plan otomasyonu','Akıllı otomatik ödev']:['Öğretmen Pro ayrıcalıkları','Kişisel parkurda Pro']):plus?['Sınırsız enerji','Premium oyunları ek ücret ödemeden sınırsız oyna','Sınırsız canlı ve Papi düellosu','Her gün 75 altın']:['Günde 40 enerji','Premium oyunlarda günlük 5 hak','Günde 3 canlı ve 5 Papi düellosu','Her gün 30 altın']};
}
function memberSound(){
 try{
 const C=window.AudioContext||window.webkitAudioContext,c=new C();
 const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);
 o.frequency.setValueAtTime(410,c.currentTime);o.frequency.exponentialRampToValueAtTime(1460,c.currentTime+.24);
 g.gain.setValueAtTime(.045,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.5);
 o.onended=()=>c.close();o.start();o.stop(c.currentTime+.52);
 }catch{}
}
async function memberPortrait(box,d,preview){
 if(d.role!=='student'||!window.supabaseClient?.rpc)return;
 const token=preview?teacherToken():localStorage.getItem('ing_token');
 if(!token||(!preview&&!d.noticeId))return;
 try{
  const {data,error}=await window.supabaseClient.rpc('dm_member_celebration_portrait',{p_token:token,p_notice:preview?null:d.noticeId,p_name:preview?d.name:null});
  if(error||!data||!box.open||!box.isConnected||token!==(preview?teacherToken():localStorage.getItem('ing_token')))return;
  const level=Number(data.milestone)||0;
  const html=(level&&window.legendFace?.(level,'100%'))||(data.karakter&&window.karakterSvg?.(d.name,192,{karakter:data.karakter}))||(!['Bir öğrencimiz','Bir öğretmenimiz'].includes(d.name)&&window.dmStarterAvatar?.(d.name,192))||'';
  if(!html)return;
  const portrait=document.createElement('span');portrait.className='mc-portrait';portrait.innerHTML=html;
  if(!portrait.firstElementChild)return;
  box.querySelector('.mc-art img')?.replaceWith(portrait);
 }catch{}
}
function memberShow(d,onClose,preview=false){
 if(!preview&&(window.dmTeacherPortalMode||window.dmSmartboardMode||document.querySelector('#tpTeacherHome.is-visible,#tpDashboard.is-visible')))return null;
 const {label,perks}=memberInfo(d);
 const box=document.createElement('dialog');box.className='mc-show';box.dataset.teacherAdminAnnouncement='true';
 box.setAttribute('aria-label','Üyelik kutlaması');
 box.dataset.theme=d.theme;box.dataset.plan=d.plan;
 box.innerHTML=`<style>
 .mc-show,.mc-edit{box-sizing:border-box!important;border:0!important;font:16px/1.35 system-ui,sans-serif!important;letter-spacing:normal;text-align:center}
 .mc-show{--t:#ffdb77;--ink:#fff;--deep:#101329;--halo:#845231;--fill:#ffffff10;--edge:#ffffff30;inset:0!important;position:fixed!important;margin:auto!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;overflow:auto!important;padding:0!important;background:radial-gradient(ellipse at 50% 27%,var(--halo),transparent 48%),var(--deep)!important;color:var(--ink)!important}
 .mc-show::backdrop{background:#0f142b}
 .mc-show[data-plan=pro]{--t:#80f6ff;--halo:#185b91}
 .mc-show[data-theme="1"]{--halo:#783bd0;--deep:#100b36;--t:#95fbff}
 .mc-show[data-theme="2"]{--halo:#fff;--deep:#c9f6eb;--ink:#133451;--t:#107269;--fill:#ffffffbc;--edge:white}
 .mc-show *{box-sizing:border-box}
 .mc-show button,.mc-edit button{cursor:pointer;font:inherit;border:0}
 .mc-show .mc-stage{position:relative;min-height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:calc(54px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom));isolation:isolate;overflow:hidden}
 .mc-show .mc-x{position:absolute;top:calc(12px + env(safe-area-inset-top));right:15px;width:42px;height:42px;border:1px solid var(--edge);border-radius:50%;background:var(--fill);color:inherit;font-size:26px;z-index:3}
 .mc-show .mc-tag{font-size:12px;font-weight:900;letter-spacing:2.5px;color:var(--t)}
 .mc-art{position:relative;width:clamp(124px,21vh,215px);aspect-ratio:1;margin:32px 0 6px;border-radius:50%;background:radial-gradient(circle at 45% 35%,#fff8,transparent 65%);border:2px solid var(--t);box-shadow:0 0 45px -12px var(--t),inset 0 0 22px -9px var(--t);animation:mc-pop .65s both}
 .mc-portrait{width:94%;height:94%;display:inline-grid;place-items:center;border-radius:50%;vertical-align:middle;overflow:hidden;animation:mc-float 3s ease-in-out infinite}
 .mc-portrait>svg{width:100%;height:100%;display:block}
 .mc-portrait>.lp-face{width:100%;height:100%}
 .mc-art img{width:94%;height:94%;object-fit:contain;animation:mc-float 3s ease-in-out infinite;filter:drop-shadow(0 9px 7px #0003)}
 .mc-art b{position:absolute;font-size:clamp(34px,6vh,60px);top:-15%;right:9%;transform:rotate(15deg);animation:mc-drop .7s .32s both}
 .mc-art:before,.mc-art:after{content:"";position:absolute;inset:-7%;border-radius:50%;border:1px dashed var(--t);animation:mc-spin 32s linear infinite;opacity:.6;z-index:-1}
 .mc-art:after{inset:-14%;border:1px solid var(--edge)}
 .mc-show[data-theme="1"] .mc-art:before,.mc-show[data-theme="1"] .mc-art:after{inset:31% -38%;border:2px solid var(--t);box-shadow:0 0 14px #96eaff;transform:rotate(-24deg);animation:mc-orbit 6s ease-in-out infinite alternate}
 .mc-show[data-theme="1"] .mc-art:after{rotate:60deg}
 .mc-show[data-theme="2"] .mc-art{border:6px solid white;background:#ffdb79;box-shadow:0 10px 0 #15ad9944}
 .mc-show .mc-name{margin:12px 0 0;font-size:clamp(21px,4vh,34px);font-weight:850;overflow-wrap:anywhere;max-width:min(100%,510px);animation:mc-pop .55s .16s both}
 .mc-show .mc-title{font-size:clamp(33px,min(10vw,6vh),58px);font-weight:950;letter-spacing:-1.5px;line-height:1.08;color:var(--t);animation:mc-pop .55s .28s both}
 .mc-show .mc-perks{width:min(100%,368px);display:grid;gap:7px;margin:20px auto}
 .mc-perks div{display:flex;gap:12px;align-items:center;text-align:left;background:var(--fill);border:1px solid var(--edge);border-radius:16px;padding:8px 14px;font-size:15px;font-weight:650;animation:mc-pop .45s both}
 .mc-perks span{font-size:21px}
 .mc-show .mc-cta{background:var(--t);color:var(--deep);padding:15px;width:min(100%,368px);border-radius:18px;font-weight:850;box-shadow:0 5px 0 #0003;position:relative;overflow:hidden}
 .mc-cta:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 37%,#fff7,transparent 63%);animation:mc-shine 3s infinite}
 .mc-show .mc-skip{margin-top:10px;padding:9px;background:none;color:inherit;font-size:14px}
 .mc-show .mc-dust{position:absolute;inset:0;z-index:-1;pointer-events:none}
 .mc-dust i{position:absolute;top:-5%;animation:mc-rain 5s linear infinite}
 @keyframes mc-shine{0%{transform:translateX(-100%)}65%,100%{transform:translateX(100%)}}
 @keyframes mc-rain{to{transform:translate(35px,115vh) rotate(520deg)}}
 @keyframes mc-float{50%{transform:translateY(-6px) rotate(-3deg)}}
 @keyframes mc-spin{to{transform:rotate(360deg)}}
 @keyframes mc-orbit{to{transform:rotate(-53deg) scale(.96)}}
 @keyframes mc-drop{from{transform:translateY(-190px) rotate(-40deg);opacity:0}}
 @keyframes mc-pop{0%{transform:translateY(16px) scale(.82);opacity:0}75%{transform:scale(1.035)}100%{transform:none;opacity:1}}
 @media(prefers-reduced-motion:reduce){.mc-show *,.mc-show *:after,.mc-show *:before{animation:none!important}}
 </style><div class="mc-stage"><button class="mc-x" aria-label="Kapat" autofocus>×</button><div class="mc-dust" aria-hidden="true"></div>
 <div class="mc-tag">${['YENİ BİR YILDIZ','GALAKSİYE HOŞ GELDİN','PAPİ İLE KUTLA'][d.theme]}</div>
 <div class="mc-art"><img alt="Papi"><b>${[d.plan==='pro'?'💎':'👑','🚀','🎉'][d.theme]}</b></div>
 <div class="mc-name"></div><div class="mc-title">${label} üyesi!</div>
 <div class="mc-perks">${perks.map((p,i)=>'<div style="animation-delay:'+(350+i*90)+'ms"><span>'+(d.role==='teacher'?['📋','📅','📚']:['⚡','🎮','⚔️','🪙'])[i]+'</span>'+p+'</div>').join('')}</div>
 <button class="mc-cta">Sen de ayrıcalıkları keşfet →</button><button class="mc-skip">Devam et</button></div>`;
 const q=s=>box.querySelector(s);q('.mc-art img').src=memberArt;q('.mc-name').textContent=d.name;
 for(let i=0;i<50;i++){
 const el=document.createElement('i');el.textContent=d.theme===2?'▰':'✦';
 el.style.cssText='left:'+Math.random()*99+'%;font-size:'+(6+Math.random()*14)+'px;color:'+(d.theme===2?['#ed5e85','#ffb122','#179dcd','#a164eb'][i%4]:'var(--t)')+';opacity:'+(Math.random()*.7+.22)+';animation-duration:'+(3+Math.random()*8)+'s;animation-delay:-'+Math.random()*10+'s';
 q('.mc-dust').append(el);
 }
 q('.mc-x').onclick=q('.mc-skip').onclick=()=>box.close();
 const action=q('.mc-cta');
 if(preview||!window.DMSatis?.planlar||window.dmTeacherPortalMode){
 action.onclick=()=>{const other=memberInfo({...d,plan:d.plan==='pro'?'premium_pro':'pro'});const list=q('.mc-perks');if(list.dataset.open){list.innerHTML=list.dataset.open;delete list.dataset.open;action.textContent='Paketleri incele →'}else{list.dataset.open=list.innerHTML;list.innerHTML=[{label,perks},other].map(p=>'<div><strong>'+p.label+'</strong>'+p.perks.join(' · ')+'</div>').join('');action.textContent='Kutlamaya dön'}};
 if(d.role==='teacher')action.hidden=true;
 }else action.onclick=()=>{box.close();window.DMSatis.planlar('membership-notice',d.plan)};
 box.addEventListener('close',()=>{box.remove();window.dmViewHistory?.leave?.(box);onClose?.()},{once:true});
 document.body.append(box);box.showModal();window.dmViewHistory?.track?.(box,{close:()=>box.close()});
 void memberPortrait(box,d,preview);
 if(preview)memberSound();
 return box;
}
function memberEditor(token,demo=false,parent){
 if(!demo&&(!canPublish(token)||document.querySelector('.mc-edit[open]')))return;
 const ed=document.createElement('dialog');ed.className='mc-edit';ed.setAttribute('aria-label','Üyelik kutlaması');
 ed.innerHTML=`<style>
 .mc-edit{width:min(94vw,470px);max-height:94dvh;overflow:auto;padding:24px!important;background:white!important;color:#182644!important;border-radius:25px;box-shadow:0 20px 80px #13224533}
 .mc-edit::backdrop{background:#0c183c99}
 .mc-edit *{box-sizing:border-box}
 .mc-edit h2{font-size:24px;margin:7px 0;letter-spacing:-.8px}
 .mc-edit small{color:#596985;font-size:13px}
 .mc-edit label{display:block;text-align:left;font-size:14px;font-weight:650;margin:14px 0 0}
 .mc-edit input:not([type=checkbox]),.mc-edit select{background:#f5f7fc;color:#172348;border:1px solid #dae1ee;padding:12px;border-radius:12px;font:16px system-ui;width:100%;margin-top:6px}
 .mc-edit button{color:#283359;font-size:14px;font-weight:750;border-radius:13px;padding:13px;background:#edf1fc}
 .mc-edit .mc-send{background:#493bcc;color:white}
 .mc-edit button:disabled{opacity:.5}
 .mc-edit .mc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:10px 0}
 .mc-edit .mc-grid button{padding:12px 0;color:white;font-size:12px;border:2px solid white}
 .mc-edit .mc-grid button[aria-pressed=true]{outline:3px solid #6253ef}
 .mc-edit .mc-grid b{display:block;font-size:31px;margin-bottom:5px}
 .mc-edit .mc-row{display:flex;gap:9px;margin-top:15px}
 .mc-edit .mc-row>*{flex:1;min-width:0;margin:0}
 .mc-edit [role=status]{font-size:14px;color:#483bb0;margin:10px 0 0}
 .mc-edit .mc-check{font-weight:500;line-height:1.5}
 </style>
 <button style="float:right;padding:7px 13px" aria-label="Kapat">×</button><small>DIJI MEDU · ${demo?'DENEME MODU':'YÖNETİCİ'}</small>
 <h2>Üyelik kutlaması</h2><small>${demo?'Örnek hesaplarla dene. Kimseye gönderilmez.':'Tüm kişisel parkurlarda bir kez gösterilir. Öğretmen panellerinde açılmaz.'}</small>
 <form><label>Kullanıcı adı<input name="person" required maxlength="65" placeholder="Kullanıcı adını yaz" autocomplete="off"></label>
 <div class="mc-row"><label>Hesap<select name="kind"><option value="student">Öğrenci</option><option value="teacher">Öğretmen</option></select></label>
 <label>Üyelik<select name="plan"><option value="premium_pro">Premium Pro</option><option value="pro">Pro</option></select></label></div>
 <label>Kutlama teması</label><div class="mc-grid">${memberThemes.map((t,i)=>'<button type="button" aria-pressed="'+(i===0)+'" style="background:'+['linear-gradient(135deg,#17152b,#795630)','linear-gradient(135deg,#281063,#834ae6)','linear-gradient(135deg,#06787c,#0e9581)'][i]+'"><b>'+['👑','🚀','🎉'][i]+'</b>'+t+'</button>').join('')}</div>
 <label class="mc-check"><input type="checkbox" name="allowed"> Kullanıcı adı, profil avatarı ve üyelik bilgisinin paylaşılması için izin aldım.</label>
 <div class="mc-row"><button type="button" class="mc-preview">▶ Önizle</button><button class="mc-send">${demo?'Gönderimi dene':'Kişisel hesaplara duyur'}</button></div>
 <div role="status" aria-live="polite"></div></form>`;
 const f=ed.querySelector('form'),e=f.elements,msg=f.querySelector('[role=status]'),send=f.querySelector('.mc-send'),start=send.textContent;
 let theme=0,armed=false,busy=false;
 const draft=()=>({name:e.person.value.trim(),plan:e.plan.value,theme,role:e.kind.value});
 function clear(){armed=false;send.textContent=start;msg.textContent=''}
 f.oninput=clear;
 const themes=[...ed.querySelectorAll('.mc-grid button')];
 themes.forEach((b,i)=>b.onclick=()=>{theme=i;themes.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));clear()});
 if(demo)e.person.value='Deniz';
 ed.querySelector('button').onclick=()=>ed.close();
 f.querySelector('.mc-preview').onclick=()=>{if(f.reportValidity()&&draft().name)memberShow(draft(),null,true)};
 f.onsubmit=async ev=>{
 ev.preventDefault();if(busy)return;
 const d=draft(),{label,perks}=memberInfo(d);
 if(!d.name||/[<>\r\n]/.test(d.name)){msg.textContent='Geçerli kullanıcı adı gir.';return}
 if(!e.allowed.checked){msg.textContent='Paylaşım iznini onayla.';return}
 if(!armed){armed=true;send.textContent='Onayla ve gönder';msg.textContent=d.name+' · '+label+' kutlaması kişisel hesaplara bir kez gösterilsin mi? Üyelik değişmez.';return}
 busy=true;send.disabled=true;
 try{
 if(!demo){
 if(!canPublish(token))throw Error('Yönetici oturumu gerekli.');
 await publisherRequest(token,'duyuruEkle',{baslik:d.name+' · '+label,mesaj:perks.join(' • '),gorselLink:memberPrefix+d.plan+':'+d.theme+':'+d.role,hedefTipi:'students_only',gosterimSinir:1,tema:'mor'});
 }
 clear();e.allowed.checked=false;msg.textContent=demo?'Deneme tamamlandı. Gerçek gönderim yapılmadı.':'Kutlama yayınlandı. Geçmiş bölümünden yönetebilirsin.';
 }catch{clear();msg.textContent='Yayınlanamadı. Hesabı, aktif paketi, profil görünürlüğünü ve duyuru geçmişini kontrol et.'}
 finally{busy=false;send.disabled=false}
 };
 parent?.addEventListener('close',()=>ed.close(),{once:true});
 const verify=()=>{if(!demo&&!canPublish(token))ed.close()};
 window.addEventListener('dm:teacher-admin-role-verified',verify);
 ed.onclose=()=>{window.removeEventListener('dm:teacher-admin-role-verified',verify);ed.remove();if(demo)document.querySelector('#again').hidden=false};
 document.body.append(ed);ed.showModal();
}

function parse(value){
 const member=memberParse(value);if(member)return member;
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
  let art=new URL(game.art||'holiday-splashes/papi-panel.svg',location.href);
  if(art.origin!==location.origin)art=new URL('holiday-splashes/papi-panel.svg',location.href);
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
 const membership=document.createElement('button');
 membership.type='button';membership.textContent='✦ Üyelik kutlaması';
 membership.style.cssText='display:block;padding:12px 18px;background:#493bcc;color:white;border:none;border-radius:12px;font-weight:bold;margin:10px auto;cursor:pointer';
 membership.onclick=()=>{if(canPublish(token))memberEditor(token,false,dialog)};
 dialog.querySelector('nav').after(membership);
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
    details.textContent=[game?(game.area==='member'?'Üyelik':game.area==='duel'?'Düello':'Oyun'):'Genel',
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
 if(game.area==='member')return memberShow({...game,noticeId:notice.id,name:notice.baslik.split(' · ')[0]},onClose,preview);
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
window.dmGameNotices={parse,canPublish,openPublisher,openMembership:()=>memberEditor(teacherToken(),false),show,inviteArtwork};
})();
