// DijiMedu student games, layout B. The existing game launchers own all
// account, quota, progression and server-clock checks.
(() => {
 'use strict';
 const tab=document.getElementById('tab-aktiviteler');
 if(!tab||tab.querySelector('dm-game-shelf'))return;
 const mount=document.createElement('dm-game-shelf');
 const root=mount.attachShadow({mode:'open'});
 const $=s=>root.querySelector(s);
 const categories=['Tümü','Ücretsizler','Günlük Oyunlar','Premium Oyunlar','Lansmanlar','Erken Erişim'];
 const premium=new Set(['papi-hazine-avi','papi-kafa-kupasi','papi-vinc-operatoru']);
 const daily=new Set(['papi-zirve','papi-sapan','papi-kelime-avi','papi-kusatma','papi-rush','papi-maden','papi-okcu','papi-kristal','papiDalgaSorfuPremium','kelimeGoluSolo','premiumWordMatchActivity','papizzleActivity']);
 const covers={
  papizzleActivity:'premium-assets/papizzle-cover.webp',
  premiumWordMatchActivity:'premium-assets/kelime-eslestirme/card-cover.webp',
  papiDalgaSorfuPremium:'premium-assets/dalga-sorfu/cover.webp'
 };
 const align={'papi-hazine-avi':'26%', 'papi-okcu':'27%', 'papi-kusatma':'67%', 'papi-sapan':'27%', 'papi-vinc-operatoru':'76%', 'papi-kartopu':'25%',papiDalgaSorfuPremium:'50% 76%'};
 const names={premiumWordMatchActivity:'Eşleştirme',papizzleActivity:'Papizzle',kelimeGoluSolo:'Kelime Golü 3D','papi-farm':'Papi Farm'};
 const icons={
  random:'M2 6h3c6 0 8 12 14 12h3m-4-4 4 4-4 4M2 18h3q2 0 4-3m6-8q1-1 4-1h3m-4-4 4 4-4 4',
  heart:'M12 21 3.8 13C-3 6 6-2 12 6c6-8 15 0 8.2 7Z',
  search:'M16 16l6 6M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  tools:'M4 5h16M4 12h16M4 19h16M8 3v4m8 3v4M8 17v4',
  close:'M6 6l12 12M18 6 6 18',
  clock:'M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  crown:'M2 6l5 5 5-8 5 8 5-5-2 12H4zM5 21h14'
 };
 const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
 root.innerHTML=`<style>
 :host{font-family:Nunito,system-ui,sans-serif;--accent:#f53954;--ink:#171930;--card:#fff;--sky:#fff0f1;--base:#f4f5fa;--edge:#e3e4ed;--teal:#006d60;--muted:#62687d;color:var(--ink);background:linear-gradient(160deg,var(--sky),var(--base) 36%);container-type:size}
 :host(.night){--ink:#faf9ff;--card:#29283e;--sky:#392439;--base:#151525;--edge:#121221;--muted:#d7d8ef}
 *{box-sizing:border-box}button,input{color:inherit;font:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation}button:active{transform:scale(.97)}button:focus-visible{outline:3px solid #44affe}
 [hidden]{display:none!important}svg{width:1.4em;height:1.4em;stroke:currentColor;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:2}
 main{height:100%;max-width:720px;margin:auto;display:flex;flex-direction:column;padding:0 clamp(9px,3.3vw,22px);font-size:clamp(11px,3.2vw,15px);font-weight:800}
 header{display:flex;align-items:center;gap:clamp(4px,1.5vw,10px);height:clamp(45px,8.7cqh,74px);flex:none}
 h1{font-size:clamp(21px,7vw,33px);letter-spacing:-.06em;line-height:1.12;margin:0 auto 0 0;font-weight:900}
 header button,.close{background:var(--card);border-radius:50%;width:clamp(26px,8vw,40px);aspect-ratio:1;display:grid;place-items:center;color:var(--accent);flex:none}
 @container(max-width:405px){:host(.noNav) .meter{display:none}}
 header button[aria-pressed=true]{background:var(--accent);color:white}
 .meter{display:flex;align-items:center;gap:3px;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
 .meter:before{content:'';width:1.04em;height:1.04em;border-radius:50%;background:#ffb216;border:2px solid #ffdc3c;box-shadow:inset 0 0 0 1px #e38c00}
 .energy:before{background:#ffb018;clip-path:polygon(54% 0,100% 0,64% 40%,100% 40%,15% 100%,41% 55%,5% 55%);border:0;border-radius:0;height:1.48em}
 input{flex:1;min-width:0;border-radius:13px;padding:9px 12px;background:var(--card);font-size:16px}
 .filters,.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
 .filters{gap:clamp(4px,1.3vw,8px);margin-bottom:clamp(6px,1.6cqh,14px)}
 .filters button{border-radius:30px;background:var(--card);font-size:clamp(10px,2.85vw,14px);height:clamp(25px,4.5cqh,40px);letter-spacing:-.035em}
 .filters button[aria-pressed=true],.cta{background:var(--accent);color:white}
 .filters button:nth-child(n+5):before{content:'';display:inline-block;border-radius:50%;height:.63em;width:.63em;margin-right:.48em;background:#8c50ef}
 .filters button:last-child:before{background:#008675}.filters button[aria-pressed=true]:before{background:white}
 .cards{--space:clamp(6px,1.36cqh,13px);gap:var(--space) clamp(6px,2.05vw,14px);min-height:0;flex:1;grid-auto-rows:max(54px,calc((100% - 5 * var(--space))/6));overflow:auto;overscroll-behavior:contain;scrollbar-width:none;padding:1px 1px 6px}
 .game{background:var(--card);box-shadow:0 2px 0 var(--edge),0 3px 8px #2424440d;border-radius:clamp(11px,4vw,19px);padding:clamp(2px,1vw,5px);display:flex;flex-direction:column;min-width:0}
 .art{position:relative;overflow:hidden;width:100%;flex:1;min-height:0;border-radius:clamp(9px,3vw,15px);background:linear-gradient(150deg,#f9848d,#854ce2)}
 img{object-fit:cover;position:absolute;inset:0;width:100%;height:100%}
 .title{height:clamp(16px,3.2cqh,26px);width:100%;display:grid;align-items:center;line-height:1.03;font-size:clamp(10px,2.94vw,14px);letter-spacing:-.04em;padding-top:2px}
 .play,.play:before,.tag,.star,.early{position:absolute;display:flex;align-items:center;justify-content:center}
 .play{right:4px;bottom:4px;background:var(--accent);width:1.7em;height:1.7em;border-radius:50%;box-shadow:0 1px 4px #1114}
 .play:before{content:'';border:.38em solid transparent;border-left:.58em solid white;transform:translateX(.29em)}
 .tag,.early,.star{font-size:clamp(9px,2.48vw,12px);color:white;gap:4px;font-weight:800}
 .tag{bottom:0;width:100%;height:clamp(13px,2.45cqh,21px);background:#4b25beed}
 .tag svg{height:1.1em;width:1.1em}
 .premium{color:#ffdb78;background:#35205d}.can{background:var(--teal)}
 .early,.daily{top:0;left:0;bottom:auto;border-bottom-right-radius:9px;background:#005950ee;padding:1px 7px;width:auto;height:auto}
 .star{right:2px;top:2px;border-radius:50%;background:#2a214eaa;padding:2px}
 .star svg{fill:white;width:1em;height:1em}
 .empty{grid-column:1/-1;text-align:center;align-self:center}
 dialog{padding:15px;border:none;border-radius:24px;background:var(--card);color:var(--ink);width:min(94vw,400px);max-height:88dvh;text-align:center;font-family:inherit;box-shadow:0 8px 42px #140f3833}
 dialog::backdrop{background:#130b35a8;backdrop-filter:blur(4px)}
 dialog .art{height:min(25dvh,190px);margin-bottom:15px}dialog .close{position:absolute;right:23px;top:23px}
 h2{margin:10px 0 6px;font-size:23px}.desc{font-size:14px;margin:6px 0 15px;color:var(--muted)}
 .pill{border-radius:30px;background:#efe9ff;color:#5222a5;font-size:13px;font-weight:bold;padding:6px 12px;display:inline-block}
 .cta,.like{width:100%;border-radius:15px;font-size:15px;padding:13px;font-weight:800}.like{padding-bottom:3px}
 @container (max-height:570px){.cards{--space:6px}.game{padding:2px}.title{height:17px}.tag,.early{font-size:9px}.filters{margin-bottom:6px}}
 @container (max-height:430px){main{overflow:auto}.cards{flex:none;grid-auto-rows:105px;overflow:visible}}
 @media(min-width:850px){.cards{grid-auto-rows:max(90px,calc((100% - 5 * var(--space))/6))}}
 #options{text-align:left;padding:21px;font-weight:800}
 #options h2{margin:4px 36px 18px 0;font-size:20px}
 #options .close{top:16px;right:16px;background:var(--sky)}
 #options label,#study h3{display:block;font-size:14px;margin:14px 0 6px}
 #options select,#study button{width:100%;font:inherit;color:var(--ink);background:var(--base);border:0;border-radius:13px;padding:12px;font-size:15px}
 #options option{background:var(--card)}
 #apply{width:100%;background:var(--accent);color:white;border-radius:14px;padding:13px;margin-top:18px;font-weight:900}
 #study{border-top:1px solid var(--edge);margin-top:18px}
 #study button{text-align:left;margin-top:5px;font-size:14px}
 #study button:after{content:'›';float:right;color:var(--accent)}
 </style>
 <main><header><button id="exit" aria-label="Oyunlardan çık" hidden>${svg('close')}</button><h1>Oyunlar</h1><span class="meter energy"></span><span class="meter gold"></span>
 <input type="search" aria-label="Oyun ara" placeholder="Oyun ara" hidden>
 ${['random','search','heart','tools'].map((id,i)=>'<button type="button" id="'+id+'" aria-label="'+['Rastgele oyna','Oyun ara','Favoriler','Filtrele ve sırala'][i]+'">'+svg(id)+'</button>').join('')}
 </header><div class="filters" role="group" aria-label="Oyun kategorileri">${categories.map(label=>'<button type="button">'+label+'</button>').join('')}</div>
 <div class="cards"></div></main>
 <dialog aria-labelledby="gameTitle"><div class="art"></div><button class="close" aria-label="Kapat">${svg('close')}</button>
 <span class="pill"></span><h2 id="gameTitle"></h2><p class="desc"></p>
 <button class="cta"></button><button class="like"></button></dialog>
 <dialog id="options" aria-labelledby="optionsTitle">
 <button class="close" aria-label="Kapat">${svg('close')}</button>
 <h2 id="optionsTitle">Filtrele ve sırala</h2>
 <label for="category">Kategori</label>
 <select id="category">${categories.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>
 <label for="sort">Sıralama</label>
 <select id="sort"><option value="0">Önerilen</option><option value="1">Ada göre (A–Z)</option><option value="-1">Ada göre (Z–A)</option></select>
 <button id="apply">Uygula</button><section id="study"></section>
 </dialog>`;
 const css=document.createElement('style');
 css.textContent=`
 #tab-aktiviteler>dm-game-shelf{display:none!important}
 #tab-aktiviteler.active[data-shelf-b]>dm-game-shelf{position:absolute!important;display:block!important;inset:var(--shelf-top) 0 var(--shelf-bottom)!important;z-index:1}
 #tab-aktiviteler.active[data-shelf-b]>.dc-focus-card,#tab-aktiviteler.active[data-shelf-b]>.dc-exit-btn{display:none!important}
 html body #tab-aktiviteler#tab-aktiviteler#tab-aktiviteler.active[data-shelf-b]{padding:0!important;overflow:hidden!important;background:#f5f5fb!important}
 `;
 document.head.append(css);
 tab.append(mount);
 const cards=$('.cards'),dialog=$('dialog'),input=$('input');
 const options=$('#options');
 let sortOrder=0;
 const user=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
 let owner,filter=0,onlyFav=false,favorites=new Set(),collection=[],selection='',last='',active=false;
 const key=()=> 'dm-game-stars:'+owner;
 const plan=()=>window.dmGamePreview?.active?.()||window.dmAndroidPlan?.plan==='premium_pro'||window.DMSatis?.plan?.()==='premium_pro';
 const clean=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const eligible=()=>tab.classList.contains('active')&&!window.dmTeacherPortalMode&&!document.documentElement.classList.contains('dm-teacher-portal');
 function read(row){
  const id=row.dataset.ggSource;
  const timer=row.querySelector('.launch-countdown:not([hidden])');
  const values=timer?[...timer.querySelectorAll('[data-launch-unit]')].map(n=>n.textContent):[];
  const pending=values.some(Number);
  const early=pending&&!!row.querySelector('button.launch-premium-pro:not(:disabled):not([hidden])');
  const target=row.matches('button')?row:row.querySelector(early?'.launch-premium-pro:not(:disabled):not([hidden])':'.farm-launch-play:not([hidden])')||row.querySelector('button:not([hidden])');
  const title=names[id]||(row.querySelector('strong')?.textContent||row.getAttribute('aria-label')||'Oyun').replace(/^Papi /,'');
  const art=covers[id]||row.querySelector('img')?.getAttribute('src');
  const category=pending?4:premium.has(id)?3:daily.has(id)?2:1;
  const left=values.length?(Number(values[0])?Number(values[0])+'g '+values.slice(1,3).join(':'):values.slice(1).join(':')):'';
  const lock=row.getAttribute('aria-disabled')==='true'||(!pending&&row.dataset.playable==='false');
  return {row,id,target,title,art,category,early,left,lock,full:timer?.getAttribute('aria-label')};
 }
 function photo(item){
  const img=document.createElement('img');img.alt='';
  if(item.art)img.src=item.art;
  img.style.objectPosition=align[item.id]||'center';
  return img;
 }
 function visible(){const items=collection.filter(o=>(!filter||(filter===5?o.early:o.category===filter))&&(!onlyFav||favorites.has(o.id))&&clean('Papi '+o.title).includes(clean(input.value.trim())));
  return sortOrder?items.sort((a,b)=>sortOrder*a.title.localeCompare(b.title,'tr')):items;
 }
 function draw(){
  const access=plan();
  const fragment=document.createDocumentFragment();
  const focused=root.activeElement?.dataset.game;
  for(const item of visible()){
   const {id,title,early,category,left,lock}=item;
   const card=document.createElement('button');card.type='button';card.className='game';card.dataset.game=id;
   let badge='<i class="play"></i>';
   if(category===4)badge=(early?'<span class="early">Erken Erişim</span>':'')+(early&&access?'<span class="tag can">▶ Erkenden oyna</span>':'<span class="tag">'+svg('clock')+left+'</span>');
   else if(lock)badge='<span class="tag">Kilitli</span>';
   else if(category===3)badge='<span class="tag premium">'+svg('crown')+(access?'Üyeliğinde':'Premium Pro')+'</span>';
   else if(category===2&&!access)badge+='<span class="tag daily">Günlük</span>';
   card.innerHTML='<span class="art">'+badge+(favorites.has(id)?'<i class="star">'+svg('heart')+'</i>':'')+'</span><span class="title"></span>';
   card.firstChild.prepend(photo(item));card.lastChild.textContent=title;
   card.onclick=()=>open(id);fragment.append(card);
  }
  if(!fragment.childElementCount){
   const msg=document.createElement('p');msg.className='empty';
   msg.textContent=onlyFav&&!favorites.size?'Bir oyuna dokunup favorilerine ekle.':'Bu seçimde oyun bulunamadı.';fragment.append(msg);
  }
  cards.replaceChildren(fragment);
  if(focused)[...cards.children].find(n=>n.dataset.game===focused)?.focus({preventScroll:true});
  [...$('.filters').children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===filter)));
  $('#heart').setAttribute('aria-pressed',String(onlyFav));
 }
 function detail(item){
  const {category,early,full,target,lock,row}=item;
  const waiting=category===4, paid=plan();
  $('.pill').textContent=waiting?'Lansmana '+full:lock?'Kilitli':category===3?'Premium Pro':categories[category];
  $('.desc').textContent=waiting?(early?(paid?'Erken erişimin açık.':'Premium Pro ile lansmandan önce oynayabilirsin.'):'Genel açılış için geri sayım sürüyor.'):
   lock?row.querySelector('small')?.textContent||'Seviye koşulunu kontrol et.':
   category===3?(paid?'Üyeliğine dahil.':'Bu oyun Premium Pro üyelerine özel.'):
   category===2?'Günlük oyun hakların girişte kontrol edilir.':'Oynamaya hazır mısın?';
  if(!waiting&&!lock) $('.desc').textContent+=' · Yeni oyun girişi: 5 enerji';
  const action=$('.cta');
  action.disabled=!target||target.disabled||(waiting&&!early);
  action.textContent=waiting?(early?(paid?'Erkenden oyna':'Erken erişimi incele'):'Yakında'):lock?'Koşulları gör':category===3&&!paid?'Premium Pro’yu incele':'Oyna';
  $('.like').textContent=favorites.has(item.id)?'Favorilerden çıkar':'Favorilere ekle';
 }
 function open(id){
  const item=collection.find(x=>x.id===id);
  if(!item||!eligible()||owner!==user())return;
  selection=id;$('#gameTitle').textContent=item.title;
  $('dialog .art').replaceChildren(photo(item));detail(item);
  if(!dialog.open)dialog.showModal();
  mount.setAttribute('role','dialog');mount.setAttribute('aria-modal','true');
 }
 dialog.onclose=options.onclose=()=>{if(!dialog.open&&!options.open){mount.removeAttribute('role');mount.removeAttribute('aria-modal')}};
 $('#exit').onclick=()=>tab.querySelector('.dc-exit-btn')?.click();
 $('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog&&e.target.getBoundingClientRect().top>e.clientY)dialog.close()};
 $('.cta').onclick=()=>{
  const item=collection.find(x=>x.id===selection);
  if(!item?.row.isConnected||!eligible()||owner!==user()){dialog.close();return}
  const fresh=read(item.row);
  if(fresh.category===4&&!fresh.early||!fresh.target||fresh.target.disabled)return;
  dialog.close();
  fresh.target.click();
 };
 $('.like').onclick=()=>{
  if(owner!==user())return dialog.close();
  if(favorites.has(selection))favorites.delete(selection);else favorites.add(selection);
  try{localStorage.setItem(key(),JSON.stringify([...favorites]))}catch{}
  dialog.close();draw();
 };
 function search(on){
  input.hidden=!on;input.value='';
  root.querySelectorAll('h1,.meter,#random').forEach(n=>n.hidden=on);
  $('#search').innerHTML=svg(on?'close':'search');if(on)input.focus();
 }
 $('#search').onclick=()=>{search(input.hidden);draw()};
 input.oninput=draw;
 $('#tools').onclick=()=>{
  if(!eligible()||owner!==user())return;
  $('#category').value=String(filter);
  $('#sort').value=String(sortOrder);
  const study=$('#study');
  study.replaceChildren();
  for(const source of tab.querySelectorAll('.gg-tools .az-gcard')){
   if(!study.childElementCount){
    const title=document.createElement('h3');title.textContent='Çalışma Araçları';study.append(title);
   }
   const button=document.createElement('button');
   button.textContent=source.querySelector('.az-gcard-title')?.textContent||source.getAttribute('aria-label');
   if(source.getAttribute('aria-disabled')==='true')button.textContent+=' · '+source.querySelector('.gg-play')?.textContent;
   button.onclick=()=>{
    options.close();
    if(eligible()&&owner===user()&&source.isConnected)source.click();
   };
   study.append(button);
  }
  study.hidden=!study.childElementCount;
  options.showModal();
  mount.setAttribute('role','dialog');mount.setAttribute('aria-modal','true');
 };
 $('#options .close').onclick=()=>options.close();
 options.onclick=e=>{
  if(e.target!==options)return;
  const r=options.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)options.close();
 };
 $('#apply').onclick=()=>{
  filter=Number($('#category').value);sortOrder=Number($('#sort').value);
  $('#tools').setAttribute('aria-pressed',String(!!sortOrder));
  options.close();cards.scrollTop=0;draw();
 };
 $('#heart').onclick=()=>{onlyFav=!onlyFav;filter=0;draw()};
 $('#random').onclick=()=>{
  const pool=visible().filter(o=>!o.lock&&o.target&&!o.target.disabled&&(o.category<3||plan()&&(o.category===3||o.early)));
  if(pool.length)open(pool[Math.floor(Math.random()*pool.length)].id);
  else window.yoToast?.('Bu seçimde oynanabilir oyun bulunamadı.');
 };
 [...$('.filters').children].forEach((b,i)=>b.onclick=()=>{filter=i;cards.scrollTop=0;draw()});
 function fit(){
  const nav=document.getElementById('bottomNavMobile')?.getBoundingClientRect();
  const rect=tab.getBoundingClientRect();
  const bottom=nav?.height&&nav.top>rect.top+rect.height*.5?Math.max(0,rect.bottom-nav.top+3):0;
  $('#exit').hidden=bottom>0;
  mount.classList.toggle('noNav',!bottom);
  tab.style.setProperty('--shelf-bottom','max('+bottom+'px,env(safe-area-inset-bottom,0px))');
  tab.style.setProperty('--shelf-top','max(var(--bi-safe-top,0px),env(safe-area-inset-top,0px))');
 }
 function hide(){
  if(options.open)options.close();
  if(dialog.open)dialog.close();
  if(active){delete tab.dataset.shelfB;active=false;last='';collection=[]}
 }
 function refresh(){
  if(!eligible())return hide();
  const host=tab.querySelector('.gg-page');
  if(!host||host.dataset.ggParty!=='all')return hide();
  const list=host.querySelector('.gg-overview');
  const rows=list?[...list.children].filter(el=>el.dataset.ggSource):[];
  if(!rows.length)return hide();
  if(owner!==user()||!active){
   if(options.open)options.close();
  if(dialog.open)dialog.close();
   sortOrder=0;$('#tools').removeAttribute('aria-pressed');
   owner=user();filter=0;onlyFav=false;search(false);last='';
   try{favorites=new Set(JSON.parse(localStorage.getItem(key())||'[]'))}catch{favorites=new Set()}
  }
  mount.classList.toggle('night',document.documentElement.dataset.dmTheme==='night');
  $('.energy').textContent=host.querySelector('[data-gg-energy]')?.textContent.split('/')[0]||'–';
  const balance=Number(host.querySelector('[data-gg-gold]')?.textContent);
  $('.gold').textContent=balance>=10000?(balance/1000).toFixed(1)+'B':String(balance||0);
  const order=[4,1,2,3];
  collection=rows.map(read).sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category));
  const signature=JSON.stringify([plan(),...collection.map(x=>[x.id,x.left,x.category,x.early,x.lock,x.title])]);
  if(last!==signature){draw();last=signature}
  if(dialog.open){const item=collection.find(x=>x.id===selection);if(item)detail(item);else dialog.close()}
  if(!active){tab.dataset.shelfB='';active=true;tab.scrollTop=0;cards.scrollTop=0}
  fit();
 }
 let queued=false;
 function schedule(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{queued=false;try{refresh()}catch(e){hide();console.error('Oyun görünümü yüklenemedi',e)}});
 }
 new MutationObserver(schedule).observe(tab,{subtree:true,attributes:true,attributeFilter:['class','data-gg-party','data-playable'],childList:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('dm:plan',schedule);
 document.addEventListener('dm:logout',hide);
 document.addEventListener('visibilitychange',schedule);
 schedule();
})();
