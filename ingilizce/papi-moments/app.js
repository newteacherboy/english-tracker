;(()=>{

'use strict';
const STORY_MS=8000;
const cats=['Parkur','İngilizce','Günlük seri','Efsaneler','Lig','Düello','Oyunlar','Kariyer','Koleksiyon','Takım ve rozetler'];
const icons=['🗺️','📚','🔥','👑','🏆','⚔️','🎮','⚽','🎁','🛡️'];
const words=['Başardım!','Zirvedeyim!','Adım adım!','Yola devam!'],reactions=['❤️','👏','🔥','👑'];
const root=document.createElement('dialog');root.id='pm-dialog';root.setAttribute('aria-label','Papi hikâyeleri');document.body.append(root);
const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)],token=()=>localStorage.getItem('ing_token')||'';
const clean=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'');
let session='',rail,posts=[],railState='loading',offset=0,last=0,epoch=0,frame=0,seq=0,category=-1,search='',selected,theme,phrase,shared,details,seen=new Set();
const valid=()=>token()&&!window.dmGuestMode&&!window.dmTeacherPortalMode&&!window.dmSmartboardMode&&!window.dmParentWorkspace&&!window.dmAccountSwitchPending;
const cat=id=>Math.floor((id-1)/10);
const bg=i=>`background-image:url(papi-moments/${Math.floor(i/2)}.webp);background-position:${i%2?100:0}% 50%`;
const face=i=>`<i class="pm-face" style="${bg(i)}"></i>`;
const btn=(key,label,cls='')=>`<button type="button" class="${cls}" data-pm="${key}">${label}</button>`;
async function api(action,arg={}){
 const t=session;
 if(!valid()||t!==token())throw Error('Oturum değişti.');
 const {data,error}=await window.supabaseClient.rpc('dm_moments_v1',{p_token:t,p_action:action,p_arg:arg});
 if(t!==token()||t!==session)throw Error('Oturum değişti.');
 if(error)throw Error(['Başarı değişti','Zaten paylaşıldı','Günlük sınır','Çevre izni gerekli'].includes(error.message)?error.message:'İşlem tamamlanamadı. Yeniden dene.');
 if(data?.error)throw Error(data.error);
 return data;
}
async function viewsApi(action,id){
 const t=session;
 if(!valid()||t!==token())throw Error('Oturum değişti.');
 const {data,error}=await window.supabaseClient.rpc('dm_story_views_v1',{p_token:t,p_action:action,p_post:id});
 if(t!==session||t!==token())throw Error('Oturum değişti.');
 if(error)throw Error('Görüntülemeler alınamadı. Tekrar dene.');
 return data;
}
function toast(text){
 $('.pm-msg')?.remove();const n=document.createElement('div');n.className='pm-msg';n.setAttribute('role','status');n.textContent=text;root.append(n);setTimeout(()=>n.remove(),2700);
}
function on(key,fn){
 const el=$(`[data-pm="${key}"]`);if(!el)return;
 el.onclick=async()=>{const g=epoch;el.disabled=true;try{await fn()}catch(err){if(root.open&&g===epoch)toast(err.message)}finally{el.disabled=false}};
}
function stop(){epoch++;cancelAnimationFrame(frame);root.onkeydown=null;root.classList.remove('pm-full');root.innerHTML=''}
function close(){stop();root.close();renderRail()}
function fitPanel(){
 const vp=window.visualViewport;
 root.style.setProperty('--pm-vh',(vp?.height||innerHeight)+'px');
 root.style.setProperty('--pm-offset',(vp?.offsetTop||0)+'px');
}
window.visualViewport?.addEventListener('resize',fitPanel);
window.visualViewport?.addEventListener('scroll',fitPanel);
window.addEventListener('resize',fitPanel);
root.oncancel=e=>{e.preventDefault();close()};
function show(html,full=false){
 stop();fitPanel();root.classList.toggle('pm-full',full);root.innerHTML=html;if(!root.open)root.showModal();root.scrollTop=0;on('close',close);
}
function panel(title,content,back){
 show(`<section class="pm-panel"><header>${back?btn('back','‹'):''}<strong>${title}</strong>${btn('close','×')}</header>${content}</section>`);
 on('back',back);
}
function groups(){
 const map=new Map();
 for(const s of posts)if(!s.mine&&Date.parse(s.time)+86400000>Date.now()){
 if(!map.has(s.name))map.set(s.name,[]);map.get(s.name).push(s)}
 return [...map.values()].sort((a,b)=>Number(b[0].following)-Number(a[0].following));
}
const activeMine=()=>posts.filter(s=>s.mine&&Date.parse(s.time)+86400000>Date.now()).slice().reverse();
function renderRail(){
 if(!rail?.isConnected)return;
 const mine=activeMine(),g=groups();
 const active=mine.length+g.length>0;
 rail.innerHTML=btn('add','<span><img src="avatar-assets/papi/free-1.webp" alt="">'+(mine.length?'':'<b>+</b>')+'</span><small>Hikâyeler</small>',active?'pm-active':'');
 rail.querySelector('[data-pm=add]').setAttribute('aria-label','Hikâyeler'+(mine.length?' · '+mine.length+' kendi hikâyen':'')+(g.length?' · '+g.length+' takip edilen kişi':''));
 rail.querySelector('[data-pm=add]').onclick=openStories;
 const newest=(a,b)=>Date.parse(b.time)-Date.parse(a.time);
 const previews=g.map(stories=>stories.sort(newest)).sort((a,b)=>newest(a[0],b[0])).slice(0,2);
 previews.forEach((stories,i)=>{
  const first=stories[0],watched=stories.every(s=>seen.has(s.id));
  rail.insertAdjacentHTML('beforeend',btn('peer'+i,'<span>'+face(first.theme)+'</span><small>'+clean(first.name)+'</small>',watched?'pm-peer pm-seen':'pm-peer'));
  const peer=rail.lastElementChild;
  peer.setAttribute('aria-label',first.name+' · '+(watched?'İzlendi':'Yeni hikâye'));
  peer.onclick=()=>{
   if(!valid()||session!==token())return mount();
   play(stories,0);
  };
 });
}
async function openStories(){
 category=-1;search='';selected=null;sampleTheme=null;
 panel('Hikâyeler','<p class="pm-note">Hikâyeler yükleniyor…</p>');
 const g=epoch;
 try{await refresh();if(g!==epoch)return;
 const mine=activeMine();
 if(mine.length)play(mine,0,loadCards);else loadCards();
 }catch(e){if(g===epoch){panel('Hikâyeler','<p class="pm-note">'+clean(e.message)+'</p>'+btn('retry','Tekrar dene','pm-go')+btn('create','Yeni hikâye oluştur'));on('retry',openStories);on('create',loadCards)}}
}
async function refresh(){
 const code=++seq;last=Date.now();const res=await api('list');
 if(code!==seq)return;posts=res.posts;railState='ready';renderRail();
}
function mount(){
 const map=document.querySelector('#tab-dunya.active #dmParkurScroll .dmw-view');
 const header=map?.closest('.rt-medal-route')?.querySelector('.rt-medal-header');
 const view=header?.querySelector(':scope>.rt-quick-actions')||null;
 if(!session&&!valid())return;
 if(!valid()||session!==token()){
 if(root.open)close();rail?.remove();rail=null;session='';posts=[];railState='loading';offset=last=0;seen.clear();seq++;
 }
 if(!view||!valid())return;
 session=token();
 if(rail?.parentNode!==view){
 rail?.remove();rail=document.createElement('div');rail.className='pm-strip';
 view.append(rail);renderRail();
 }
 if(window.supabaseClient?.rpc&&Date.now()-last>15000&&!document.hidden&&!root.open)refresh().catch(()=>{posts=[];railState='error';renderRail();last=Date.now()});
}
const examples=[
 {theme:4,title:'Lig şampiyonu oldum!',phrase:1,label:'Lig'},
 {theme:2,title:'7 günlük seri!',phrase:3,label:'Seri'},
 {theme:0,title:'100. durak tamam!',phrase:0,label:'Parkur'}
];
function samples(){
 return '<section class="pm-samples"><strong>Örnek hikâyeler</strong><div>'+examples.map((x,i)=>btn('demo'+i,face(x.theme)+'<span>'+x.title+'</span>')).join('')+'</div></section>';
}
function bindSamples(){
 examples.forEach((x,i)=>on('demo'+i,()=>{
 panel('Örnek hikâye','<div class="pm-preview">'+scene(x)+'</div><small>Bu bir örnek. Kendi kazandığın bir başarıyla bu temayı kullanabilirsin.</small>'+btn('try','Bu temayı seç','pm-go'),listing);
 on('try',()=>{sampleTheme=x.theme;listing()});
 }));
}
let sampleTheme=null;
window.dmJourneyCards=title=>{if(valid()){selected=null;category=-1;search='';void loadCards(title)}};
async function loadCards(preferred){
 panel('Başarını seç','<div class="pm-note">Başarıların hazırlanıyor…</div>');
 const g=epoch;
 try{const res=await api('cards');if(g!==epoch)return;details=res;
 if(typeof preferred==='string'&&preferred.trim()){
  const match=res.cards.find(c=>norm(c.title)===norm(preferred));
  if(match){selected=match;theme=cat(match.id);phrase=0;shared=false;design();return}
 }
 listing()}
 catch(e){if(g===epoch){panel('Başarını seç',`<p>${clean(e.message)}</p>${btn('again','Tekrar dene','pm-go')}`);on('again',loadCards)}}
}
function listing(){
 const mine=activeMine();
 panel('Başarını seç',`<div class="dm-cardIntro">${window.dmStudentIntroPapi?.('cosku')||''}<b>Başarını hikâyene taşı</b></div><div class="pm-line">${mine.length?btn('my','Hikâyem · '+mine.length):''}${btn('circle','Takip ettiklerim'+(groups().length?' · '+groups().length+' aktif hikâye sahibi':''))}</div>
 ${samples()}
 <input type="search" placeholder="Başarı, oyun veya ödül ara…" aria-label="Başarı ara">
 <div class="pm-tabs">${['✨ Sana özel',...cats.map((c,i)=>icons[i]+' '+c)].map((c,i)=>btn('tab'+i,c)).join('')}</div>
 <div class="pm-list"></div>${btn('go','Devam et  →','pm-go')}`);
 bindSamples();
 on('my',()=>play(mine,0,loadCards));on('circle',circle);
 $('input').value=search;
 function update(){
 $('.pm-samples').hidden=!!search.trim()||category>=0;
 const data=details.cards.filter(x=>(category<0||cat(x.id)===category)&&norm(x.title+' '+cats[cat(x.id)]).includes(norm(search.trim())));
 all('.pm-tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===category+1));
 $('.pm-list').innerHTML=data.map(x=>btn('card'+x.id,`<em>${icons[cat(x.id)]}</em><span>${clean(x.title)}<small>${cats[cat(x.id)]}${x.used?' · Son 24 saatte paylaşıldı':''}</small></span><b>✓</b>`)).join('')||'<p class="pm-note">Bu seçime uygun kazanılmış başarı yok.</p>';
 const choose=x=>{selected=x;all('.pm-list button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pm==='card'+x?.id));$('[data-pm=go]').disabled=!x};
 data.forEach(x=>on('card'+x.id,()=>choose(x)));
 choose(data.find(x=>x.id===selected?.id)||data[0]);$('.pm-list').scrollTop=0;
 }
 $('input').oninput=e=>{search=e.target.value;update()};
 all('.pm-tabs button').forEach((b,i)=>b.onclick=()=>{category=i-1;update();b.scrollIntoView({inline:'center',block:'nearest'})});
 update();$('.pm-tabs [aria-pressed=true]').scrollIntoView({inline:'center',block:'nearest'});
 on('go',()=>{theme=sampleTheme??cat(selected.id);phrase=0;shared=true;design()});
}

async function circle(){
 panel('Takip ettiklerim',`<p class="pm-note">Takip ettiğin kişilerin son 24 saatte takipçileriyle paylaştığı hikâyeleri burada izleyebilirsin.</p>
 <div class="pm-list pm-peer-list"><p class="pm-note">Hikâyeler yükleniyor…</p></div>
 ${details?.ok?btn('friends','Arkadaşlar bölümüne git','pm-go'):'<p class="pm-note">Sosyal özellikler kapalıysa hikâyeler görünmez.</p>'+btn('parent','Veli kontrolü')}`,loadCards);
 on('parent',()=>{close();window.dmSocialSafety?.parent()});
 on('friends',()=>{close();window.meduAkisAc?.()});
 const g=epoch;
 try{
 const [peers]=await Promise.all([api('circle'),refresh()]);if(g!==epoch)return;
 const active=groups(),byName=new Map(active.map(a=>[a[0].name,a]));
 const rows=peers.slice().sort((a,b)=>Number(byName.has(b.name))-Number(byName.has(a.name)));
 $('.pm-list').innerHTML=rows.length?rows.map((p,i)=>{
 const stories=byName.get(p.name);
 const label=stories?stories.length+' hikâye'+(stories.every(s=>seen.has(s.id))?' · İzledin':' · Yeni'):'Aktif hikâye yok';
 return '<div class="pm-peer-row">'+(stories?btn('watch'+i,'<span class="pm-peer-ring'+(stories.every(s=>seen.has(s.id))?' pm-seen':'')+'">'+face(stories[0].theme)+'</span><span>'+clean(p.name)+'<small>'+label+'</small></span><span class="pm-peer-arrow">›</span>'):'<div class="pm-peer-inactive"><span class="pm-peer-ring pm-seen">'+face(0)+'</span><span>'+clean(p.name)+'<small>'+label+'</small></span></div>')+btn('manage'+i,'⋯','pm-peer-more')+'</div>';
 }).join(''):'<p class="pm-note">Henüz takip ettiğin kimse yok.</p>';
 rows.forEach((p,i)=>{
 const stories=byName.get(p.name);
 if(stories)on('watch'+i,()=>{const list=active.flatMap(a=>a.slice().reverse()),start=list.findIndex(s=>s.id===stories.at(-1).id);play(list,start,circle)});
 on('manage'+i,()=>{panel('Takip ayarları','<p>'+clean(p.name)+' adlı kullanıcıyı takipten çıkarmak ister misin?</p>'+btn('unfollow','Takibi bırak','pm-go')+btn('cancel','Vazgeç'),circle);on('cancel',circle);on('unfollow',async()=>{await api('unlink',{key:p.key});circle()})});
 });
 }catch(e){if(g===epoch){$('.pm-list').innerHTML='<p class="pm-note">'+clean(e.message)+'</p>'+btn('retry','Tekrar dene');on('retry',circle)}}
}
function scene(x){
 return `<div class="pm-art" style="${bg(x.theme)}"><div class="pm-title">${clean(x.title)}</div><span>${words[x.phrase]}</span></div>`;
}
function design(){
 const options=[sampleTheme??cat(selected.id),cat(selected.id),4,0,3,8].filter((x,i,a)=>a.indexOf(x)===i).slice(0,3);
 panel('Hikâyeni tasarla',`<div class="pm-preview"></div><strong>Tema</strong><div class="pm-line">${options.map(i=>btn('theme'+i,face(i)+cats[i])).join('')}</div><strong>Hazır ifadeler</strong><div class="pm-line">${words.map((w,i)=>btn('phrase'+i,w)).join('')}</div>${btn('preview','Ön izle','pm-go')}`,listing);
 function draw(){
 $('.pm-preview').innerHTML=scene({...selected,theme,phrase});
 all('.pm-line button').forEach(b=>b.setAttribute('aria-pressed',['theme'+theme,'phrase'+phrase].includes(b.dataset.pm)));
 }
 draw();options.forEach(i=>on('theme'+i,()=>{theme=i;draw()}));words.forEach((w,i)=>on('phrase'+i,()=>{phrase=i;draw()}));on('preview',preview);
}
function preview(){
 const eligible=!!details.ok;
 panel('Ön izleme',`<div class="pm-preview">${scene({...selected,theme,phrase})}</div>
 <div class="pm-audience"><b>👥 Takipçilerim</b><small>24 saat görünür. Seni takip edenlerin Hikâyeler panelinde görünür.</small></div>
 ${eligible?`<label><input type="checkbox"> Paylaşım kurallarını kabul ediyorum. Yalnızca kendi başarılarımı paylaşacağım, başkalarını rahatsız etmeyeceğim.</label>${btn('publish','Hikâyemi paylaş','pm-go')}`:`<small>Paylaşım şu anda veli veya yönetici ayarlarıyla kapalı.</small>${btn('access','Veli kontrolü','pm-go')}`}`,design);
 on('access',()=>{close();window.dmSocialSafety?.parent()});
 const g=epoch;
 on('publish',async()=>{if(!eligible||!$('input[type=checkbox]')?.checked)return toast('Önce paylaşım kurallarını onayla.');
 const x=await api('publish',{title:selected.title,card:selected.id,theme,phrase,shared:true});
 await refresh();if(g!==epoch)return;const own=posts.filter(s=>s.id===x.id);if(own.length){play(own,0);toast('Hikâyen takipçilerinle paylaşıldı!')}else close()});
}
function play(list,i,returnTo=close){
 const s=list[i];if(!s)return returnTo();
 if(Date.parse(s.time)+86400000<=Date.now())return play(list,i+1,returnTo);
 seen.add(s.id);
 show(`<section class="pm-stage">${scene(s)}
 <div class="pm-track">${list.map((_,j)=>`<i><b style="transform:scaleX(${j<i?1:0})"></b></i>`).join('')}</div>
 <div class="pm-by">${face(s.theme)}${clean(s.name)} ${s.mine?(s.shared?'· Takipçilerim':'· Önceki özel hikâye'):''}${btn('close','×')}</div>
 <div class="pm-hit" aria-label="Sol taraf önceki, sağ taraf sonraki. Basılı tutarak duraklat."></div>
 <div class="pm-dock"></div></section>`,true);
 on('close',returnTo);
 const g=epoch,hit=$('.pm-hit'),bar=all('.pm-track b')[i],dock=$('.pm-dock');
 let prev=performance.now(),time=0,down=null,menu=false,busy=false,ready=false,receipt=false,insights=null;
 setTimeout(()=>{ready=true},2500);const img=new Image();img.onload=img.onerror=()=>{ready=true};img.src=`papi-moments/${Math.floor(s.theme/2)}.webp`;
 function tick(now){
 if(g!==epoch)return;
 if(s.time&&Date.parse(s.time)+86400000<=Date.now())return play(list,i+1,returnTo);
 if(!document.hidden&&ready&&down===null&&!menu&&!busy)time+=Math.min(now-prev,100);
 if(!s.mine&&!receipt&&time>=250){
 receipt=true;viewsApi('view',s.id).catch(()=>{});
 }
 prev=now;bar.style.transform=`scaleX(${Math.min(1,time/STORY_MS)})`;
 if(time>=STORY_MS)return play(list,i+1,returnTo);
 frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 hit.oncontextmenu=e=>e.preventDefault();
 hit.onpointerdown=e=>{if(!e.isPrimary||menu)return;down=performance.now();hit.setPointerCapture(e.pointerId);hit.classList.add('holding')};
 hit.onpointercancel=()=>{down=null;hit.classList.remove('holding')};
 hit.onpointerup=e=>{
 if(!e.isPrimary||down===null)return;
 const tap=performance.now()-down<235;hit.onpointercancel();
 if(tap){const r=hit.getBoundingClientRect();play(list,e.clientX<r.left+r.width*.4?Math.max(0,i-1):i+1,returnTo)}
 };
 root.onkeydown=e=>{if(!menu&&['ArrowLeft','ArrowRight'].includes(e.key))play(list,e.key==='ArrowLeft'?Math.max(0,i-1):i+1,returnTo)};
 async function act(action,arg={}){
 if(busy)return;busy=true;
 try{
 await api(action,{id:s.id,...arg});
 if(action==='react'){s.reaction=arg.emoji;if(!receipt){receipt=true;viewsApi('view',s.id).catch(()=>{})}}
 else if(action==='follow')posts.filter(p=>p.name===s.name).forEach(p=>p.following=arg.on);
 else{posts=posts.filter(p=>action==='block'?p.name!==s.name:p.id!==s.id);if(g===epoch)close();refresh().catch(()=>{});return}
 if(g!==epoch)return;
 if(arg.emoji){const heart=document.createElement('span');heart.className='pm-pop';heart.textContent=reactions[arg.emoji-1];$('.pm-stage').append(heart);setTimeout(()=>heart.remove(),950)}
 controls();
 }finally{busy=false}
 }
 function sheet(html){
 menu=true;dock.classList.add('sheet');dock.innerHTML=html+btn('cancel','Vazgeç');on('cancel',controls);
 }
 function unfollowSheet(){
 sheet('<strong>Takibi bırak?</strong><small>Artık bu kişinin hikâyeleri Takip ettiklerim bölümünde görünmeyecek.</small>'+btn('unfollow','Takibi bırak'));
 on('unfollow',async()=>{
 const peers=await api('circle');if(g!==epoch)return;
 const matches=peers.filter(p=>p.name===s.name);
 if(matches.length!==1)throw Error('Takip bağlantısı belirlenemedi. Takip ettiklerim menüsünden yönetebilirsin.');
 await api('unlink',{key:matches[0].key});
 if(g!==epoch)return;posts=posts.filter(p=>p.name!==s.name);close();refresh().catch(()=>{});
 });
 }
 function controls(){
 menu=false;dock.classList.remove('sheet');
 if(s.mine){
 dock.innerHTML=(!s.shared?'<span class="pm-legacy">Bu eski hikâye özel olarak kaydedilmiş. Takipçilerinle paylaşmak için silip Başarını seç ekranından yeniden paylaş.</span>':'')+btn('views','👁 '+(insights?.views??'…')+' görüntüleme','pm-views-btn')+
 reactions.map((r,j)=>`<span>${r} ${(insights?.counts||s.counts)?.[j+1]||0}</span>`).join('')+btn('remove','Sil')+btn('openpanel','Hikâyeler','pm-own-panel');
 on('openpanel',loadCards);
 on('views',async()=>{
  sheet('<strong>👁 Görüntülemeler ve tepkiler</strong><p>Yükleniyor…</p>');
  try{
   const data=await viewsApi('insights',s.id);
   if(g!==epoch||!menu)return;insights=data;
   sheet('<strong>'+data.views+' görüntüleme</strong><small>Her kullanıcı bir kez sayılır. Yalnızca izinli çevrendeki kullanıcılar listelenir.</small><div class="pm-stats">'+reactions.map((r,j)=>'<span>'+r+' '+(data.counts?.[j+1]||0)+'</span>').join('')+'</div><div class="pm-viewers">'+(data.viewers?.length?data.viewers.map(v=>'<div class="pm-viewer">'+face(0)+'<b>'+clean(v.name)+'</b><span>'+(reactions[(v.reaction||0)-1]||'👁')+'</span></div>').join(''):'<p>Henüz listelenecek izleyici yok.</p>')+'</div>');
  }catch(e){if(g===epoch&&menu)sheet('<p>'+clean(e.message)+'</p>'+btn('retry','Tekrar dene'));on('retry',()=>{controls();$('[data-pm=views]').click()})}
 });
 on('remove',()=>{sheet(btn('yes','Hikâyeyi sil'));on('yes',()=>act('remove'))});return;
 }
 dock.innerHTML=reactions.map((r,j)=>btn('r'+j,r,s.reaction===j+1?'active':'')).join('')+btn('follow','✓ Takiptesin')+btn('more','•••');
 reactions.forEach((_,j)=>on('r'+j,()=>act('react',{emoji:s.reaction===j+1?0:j+1})));
 on('follow',unfollowSheet);
 on('more',()=>{
 sheet(`<strong>${clean(s.name)}</strong>`+btn('profile','Profili gör')+btn('switch','Takibi bırak')+btn('report','Hikâyeyi bildir')+btn('block','Kullanıcıyı engelle'));
 on('profile',()=>sheet(face(s.theme)+`<strong>${clean(s.name)}</strong><span>Takip ediliyor · ${posts.filter(p=>p.name===s.name).length} hikâye</span>`));
 on('switch',unfollowSheet);
 for(const a of ['report','block'])on(a,()=>{sheet(btn('yes',a==='report'?'Bildir ve gizle':'Engellemeyi onayla'));on('yes',()=>act(a))});
 });
 }
 controls();
 if(s.mine)viewsApi('insights',s.id).then(data=>{
 if(g!==epoch)return;insights=data;if(!menu)controls();
 }).catch(()=>{if(g===epoch&&!menu){const b=$('[data-pm=views]');if(b)b.textContent='👁 Görüntülemeler'}});
}
const tab=document.getElementById('tab-dunya');
if(tab)new MutationObserver(changes=>{
 if(changes.some(c=>c.type==='attributes'&&c.target===tab||[...c.addedNodes].some(n=>n.nodeType===1&&(n.matches('.dmw-view,.rt-quick-actions')||n.querySelector('.dmw-view,.rt-quick-actions')))))mount();
}).observe(tab,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
mount();setInterval(mount,3000);document.addEventListener('visibilitychange',mount);
})();
