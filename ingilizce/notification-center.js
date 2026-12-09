/* Personal inbox. Uses the existing portal session and server-side social policy. */
(()=>{'use strict';
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'').trim();
const token=()=>localStorage.getItem('ing_token')||'';
const eligible=()=>!!who()&&!['teacher','dijimedu_demo'].includes(who().toLowerCase())&&!window.dmGuestMode&&!window.dmTeacherPortalMode&&!window.siniftaOynananOgrenci;
const bell=document.createElement('button');bell.type='button';bell.className='dm-center-bell';bell.setAttribute('aria-label','Bildirimler');bell.setAttribute('aria-haspopup','dialog');bell.setAttribute('aria-expanded','false');bell.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8.5-3 9.5h18c0-1-3-2.5-3-9.5Z"/><path d="M10 21h4"/></svg><span class="dm-center-count" hidden></span>';
let owner='',session='',items=[],unread=0,layer=null,trigger=null,secondary=null,history=false,last=0,pending=null,serial=0,failed=false;
let homeworkNotice=null,homeworkShown=false,homeworkReceipts=[],savingReceipt=false;
function clearHomeworkNotice(){
 homeworkNotice?.remove();homeworkNotice=null;homeworkShown=false;homeworkReceipts=[];savingReceipt=false;
}
function reset(){const next=eligible()?who():'',t=next?token():'';if(next===owner&&t===session)return;serial++;close();clearHomeworkNotice();owner=next;session=t;items=[];unread=0;last=0;pending=null;failed=false;paintBadge();}
function paintBadge(){
 for(const button of [bell,secondary].filter(Boolean)){
  const badge=button.querySelector('span');
  badge.hidden=!unread;badge.textContent=unread>9?'+9':unread?String(unread):'';
  button.setAttribute('aria-label','Bildirimler'+(unread?', '+unread+' okunmamış bildirim':''));
 }
 document.dispatchEvent(new CustomEvent('dm:notifications-updated',{detail:{unread}}));
}
async function request(name,data){
 if(!session)throw Error('Öğrenci oturumu gerekli.');
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),9000);
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:session,...data}),signal:ctrl.signal});
  const d=await r.json();if(!r.ok||!d.ok)throw Error(d.message||'Bildirimler yüklenemedi.');return d;
 }finally{clearTimeout(timer);}
}
const rpc=(action='list',id=null)=>request('dm_notification_center',{p_action:action,p_id:id});
function apply(d){
 items=Array.isArray(d.items)?d.items:[];unread=Math.max(0,Number(d.unread)||0);
 last=Date.now();failed=false;paintBadge();render();
 showHomeworkNotice();
}
async function refresh(force=false){reset();if(!owner||!session||document.hidden||(!force&&!bell.isConnected&&!secondary?.getClientRects().length))return;if(pending)return pending;if(!force&&Date.now()-last<120000)return;const at=serial;const task=(async()=>{try{const d=await rpc();if(at===serial)apply(d);}catch(e){if(at===serial){failed=!items.length;last=Date.now();render();}}})();pending=task;try{await task;}finally{if(pending===task)pending=null;}}
const styles={canliDuelloDavet:['⚔️','Canlı düello daveti'],sureSandik:['🎁','Öğrenme sandığı'],ogretmen:['👨‍🏫','Öğretmen bildirimi'],canliDuelloSonuc:['⚔️','Düello sonucu'],sanalDuelloSonuc:['⚔️','Düello sonucu'],duello:['⚔️','Düello daveti'],duelloSonuc:['⚔️','Düello sonucu'],duelloYanit:['⚔️','Düello yanıtı'],oyunDavet:['🎮','Oyun daveti'],rozet:['🏅','Yeni rozet'],odul:['🎁','Ödül'],tuy:['🪶','Kuş tüyü'],mesaj:['💬','Yeni mesaj'],takip:['👥','Yeni takipçi'],hediye:['🎁','Hediye'],enerji:['⚡','Enerji hediyesi'],duyuru:['📢','Duyuru'],lig:['🏆','Lig'],gorev:['📋','Görev'],odev:['📚','Ödev'],uyelik:['👑','Üyelik']};
function itemTime(n){return n?.created_at||n?.olusturma_tarihi||n?.tarih||'';}
function date(x){if(!x)return '';try{const d=new Date(x);if(Number.isNaN(d.getTime()))return '';return new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(d);}catch{return '';}}
const resultTypes=new Set(['canliDuelloSonuc','sanalDuelloSonuc','duelloSonuc']);

function duelResult(n){
 const text=String(n.title||'')+' '+String(n.metin||'');
 if(/berabere/i.test(text))return {label:'Berabere',className:'draw'};
 if(/kazandın|kazandin/i.test(String(n.title||'')))return {label:'Galibiyet',className:'win'};
 if(/kaybettin|rövanşa ne dersin/i.test(text))return {label:'Mağlubiyet',className:'loss'};
 return {label:'Tamamlandı',className:'neutral'};
}
function score(n){
 const match=String(n.metin||'').match(/(?:skor(?:u)?\s*[:：]?\s*)(\d+)\s*[–—-]\s*(\d+)/i);
 return match?[match[1],match[2]]:null;
}
function summary(n){
 const points=resultTypes.has(n.tur)&&score(n);
 if(points)return 'Sen '+points[0]+' · '+String(n.opponent||n.gonderen||'Rakip')+' '+points[1];
 return String(n.metin||'').replace(/\s+/g,' ').trim();
}
function headline(n){
 const sender=String(n.gonderen||'').trim();
 const opponent=String(n.opponent||sender).trim();
 const title=String(n.title||''),body=String(n.metin||'');
 if(resultTypes.has(n.tur)&&opponent){
  if(/berabere/i.test(title))return opponent+' ile berabere kaldın';
  if(/kazandın/i.test(title))return 'Rakip: '+opponent+' · Kazandın';
  if(/kaybettin/i.test(title)||/rövanşa ne dersin/i.test(body))return opponent+' seni düelloda yendi';
  return 'Düello rakibin: '+opponent;
 }
 if((n.tur==='canliDuelloDavet'||n.tur==='duello')&&opponent)return opponent+' sana düello daveti gönderdi';
 if(n.tur==='mesaj'&&sender)return sender+' sana mesaj gönderdi';
 if(n.tur==='takip'&&sender)return sender+' seni takip etmeye başladı';
 if(n.tur==='oyunDavet'&&sender)return sender+' seni oyuna davet etti';
 if(n.tur==='hediye'&&sender)return sender+' sana hediye gönderdi';
 if(n.tur==='enerji'&&sender)return sender+' sana '+(body.match(/\d+\s+enerji/i)?.[0]||'enerji')+' gönderdi';
 return title||styles[n.tur]?.[1]||'Bildirim';
}
function notificationIcon(type){
 const kind=resultTypes.has(type)||/Duello|duello/.test(type)?'swords':type==='enerji'?'bolt':type==='takip'?'people':type==='lig'?'trophy':'';
 if(kind)return '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="friends-assets/icons.svg#'+kind+'"></use></svg>';
 const path=type==='odev'
  ?'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6m-6 4h6m-6 4h4"/>'
  :type==='mesaj'
  ?'<path d="M4 5h16v12H9l-5 4z"/>'
  :type==='hediye'||type==='odul'||type==='sureSandik'
  ?'<path d="M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8C1 8 7-3 12 8c5-11 11 0 0 0Z"/>'
  :'<path d="m4 9 14-5v16L4 15zM4 9H2v6h2m3 1 2 5h3"/>';
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
}
function close(restoreFocus=true){
 if(!layer)return;
 layer.remove();layer=null;
 trigger?.setAttribute('aria-expanded','false');
 if(restoreFocus&&trigger?.isConnected)trigger.focus({preventScroll:true});
 trigger=null;
}
function locate(){
 if(!layer||!trigger?.isConnected)return;
 const r=trigger.getBoundingClientRect(),panel=layer.firstElementChild,vp=window.visualViewport;
 const width=vp?.width||innerWidth,height=vp?.height||innerHeight,left=vp?.offsetLeft||0,top0=vp?.offsetTop||0;
 const w=Math.min(history?350:420,width-24);
 const top=history?top0+Math.max(12,(height-Math.min(260,height*.5))/2):Math.max(top0+10,r.bottom+10);
 const right=history?innerWidth-left-(width+w)/2:Math.max(innerWidth-left-width+8,Math.min(innerWidth-r.right,innerWidth-left-w-8));
 panel.style.width=w+'px';panel.style.top=top+'px';panel.style.right=right+'px';
 panel.style.maxHeight=Math.max(80,Math.min(history?290:464,height*.68,top0+height-top-24))+'px';
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;}
function button(txt,fn){const b=el('button','',txt);b.type='button';b.onclick=fn;return b;}
function openHomework(){
 if(typeof window.sanaOzelTamEkranAc!=='function')return false;
 window.sanaOzelTamEkranAc();
 void window.dmOdevYenile?.();
 return true;
}
async function saveHomeworkReceipts(){
 if(!homeworkReceipts.length||savingReceipt)return;
 const at=serial,ids=homeworkReceipts;
 savingReceipt=true;
 try{
  await request('dm_homework_notice_seen',{p_ids:ids});
  if(at===serial)homeworkReceipts=[];
 }catch{/* Retry on the next successful refresh. */}
 finally{if(at===serial)savingReceipt=false;}
}
function showHomeworkNotice(){
 void saveHomeworkReceipts();
 const surface=window.dmNoticeSurface;
 if(homeworkShown||homeworkNotice?.isConnected||!surface||document.hidden)return;
 const assigned=items.filter(item=>item.tur==='odev'&&item.homeworkPopup===true&&item.sat);
 if(!assigned.length)return;
 const at=serial,previous=document.activeElement,notice=el('aside','');
 notice.id='dmHomeworkNotice';
 notice.dataset.papiNotice='';notice.dataset.noticeKind='homework';notice.dataset.noticeSize='balanced';
 notice.dataset.noticeMood='happy';
 const heading=el('h2','',assigned.length===1?'Yeni ödevin var!':assigned.length+' yeni ödevin var!');
 const preview=el('ul','dm-homework-notice-list');
 assigned.slice(0,3).forEach(item=>preview.append(el('li','',summary(item))));
 if(assigned.length>3)preview.append(el('li','', '+'+(assigned.length-3)+' ödev daha'));
 const path=el('p','dm-homework-notice-path','Profil › Ödevlerim');
 const remember=()=>{
  if(at!==serial||homeworkShown)return;
  homeworkShown=true;homeworkReceipts=assigned.map(item=>item.sat);
  void saveHomeworkReceipts();
 };
 const dismiss=()=>{
  remember();notice.remove();
  if(homeworkNotice===notice)homeworkNotice=null;
  if(previous?.isConnected)previous.focus({preventScroll:true});
 };
 const go=button('Ödevlerime Git',()=>{dismiss();openHomework();});
 go.dataset.noticePrimary='';
 const later=button('Daha Sonra',dismiss);later.dataset.noticeKeepClose='';later.dataset.noticeClose='';
 notice.append(heading,preview,path,go,later);
 homeworkNotice=notice;document.body.append(notice);surface.adopt(notice);
 surface.later(notice,remember,150);
}
function render(){
 if(!layer)return;
 const panel=layer.firstElementChild,previous=panel.querySelector('.dm-center-list')?.scrollTop||0;
 panel.replaceChildren();
 const top=el('header','dm-center-top'),x=button('',()=>close());
 x.className='dm-center-close dm-center-back';x.setAttribute('aria-label','Geri dön');
 x.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
 top.append(x,el('h2','',history?'Geçmiş Düellolar':'Bildirimler'));
 if(history)top.append(el('small','dm-center-period','Son 30 gün'));
 else if(unread)top.append(el('small','dm-center-unread',unread+' yeni'));
 panel.append(top);
 panel.classList.toggle('is-history',history);
 const list=el('div','dm-center-list');panel.append(list);
 const rows=history?items.filter(n=>resultTypes.has(n.tur)):items;
 if(failed){list.append(el('p','dm-center-empty','Bağlantı kurulamadı.'),button('Tekrar dene',()=>refresh(true)));}
 else if(!rows.length)list.append(el('p','dm-center-empty',last?(history?'Son 30 günde gösterilecek düello sonucu yok.':'Henüz bildirimin yok.'):'Yükleniyor…'));
 else for(const n of rows){
  const style=styles[n.tur]||['🔔','Bildirim'],row=el('div','dm-center-item'+(n.okundu?'':' is-new'));
  const b=el('button','dm-center-row'),icon=el('span','dm-center-icon',style[0]),copy=el('span','dm-center-copy');
  b.type='button';icon.setAttribute('aria-hidden','true');icon.innerHTML=notificationIcon(n.tur);icon.dataset.kind=n.tur;
  const label=headline(n);b.title=label;
  if(history){
   const opponent=String(n.opponent||n.gonderen||'Papi');
   const portrait=window.karakterSvg?.(opponent,27);
   if(portrait)icon.innerHTML=portrait;
   if(opponent.toLocaleLowerCase('tr')==='papi')icon.innerHTML='<img src="friends-assets/papi-fencer.webp" alt="" width="27" height="27">';
   if(opponent.toLocaleLowerCase('tr')!=='papi')window.dmMemberAvatar?.bind(icon,opponent);
   copy.append(el('b','',String(n.opponent||n.gonderen||'Papi')));
   const timestamp=el('time','dm-center-date',date(itemTime(n)));
   copy.append(timestamp);
   const outcome=duelResult(n),points=score(n),result=el('span','dm-center-result '+outcome.className);
   if(points)result.append(el('b','',points.join(' – ')));
   result.append(el('small','',outcome.label));
   b.append(icon,copy,result,el('span','dm-center-chevron','›'));
  }else{
   copy.append(el('b','',label));
   const preview=summary(n);if(preview&&preview!==label)copy.append(el('span','dm-center-preview',preview));
   b.append(icon,copy,el('time','dm-center-date',date(itemTime(n))));
   if(!n.okundu)b.append(el('i','dm-center-dot'));
  }
  b.onclick=()=>choose(n);row.append(b);list.append(row);
 }
 if(!history&&unread){
  const footer=el('footer','dm-center-footer'),markAll=button('Tümünü okundu işaretle',()=>mark('read_all'));
  footer.append(markAll);panel.append(footer);
 }
 list.scrollTop=previous;locate();
}
async function mark(action,id=null){const at=serial;try{if(pending)await pending;if(at!==serial)return;const d=await rpc(action,id);if(at===serial)apply(d);}catch{if(at===serial){failed=true;render();}}}
function detail(n,onAction=null){
 const title=String(n.title||'DijiMedu bildirimi'),description=String(n.metin||'Bildirimini görüntüledin.');
 const host=el('div','dm-center-detail-layer'),box=el('section','dm-center-detail');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',title);
 box.append(el('h3','',title),el('p','',description),el('time','dm-center-date',date(itemTime(n))));
 if(onAction){
  const status=el('p','dm-center-date');status.setAttribute('role','status');status.hidden=true;
  const go=button(n.tur==='odev'?'Ödevlerime Git':n.tur==='canliDuelloSonuc'?'Sonucu aç':'İlgili ekranı aç',async()=>{
   go.disabled=true;status.hidden=true;
   try{if(await onAction()){host.remove();return;}}catch{}
   if(!host.isConnected)return;
   status.textContent='İlgili ekran şu anda açılamadı. Tekrar deneyebilirsin.';
   status.hidden=false;go.disabled=false;go.focus();
  });
  box.append(go,status);
 }
 box.append(button('Kapat',()=>host.remove()));host.append(box);host.onclick=e=>{if(e.target===host)host.remove();};document.body.append(host);box.querySelector('button').focus();return host;
}
async function call(host,method,...args){
 if(typeof host?.[method]!=='function')return false;
 return (await host[method](...args))!==false;
}
const tabIds={parkur:'tab-dunya',oyunlar:'tab-aktiviteler',derscalis:'tab-derscalis',magaza:'tab-magaza',arkadaslar:'tab-meduakis',takim:'tab-meduakis',profil:'tab-profile-menu',duello:'tab-duel-home',siralama:'tab-rankings',gorev:'tab-sanaozel'};
async function navigateTab(tab){
 if(tab==='campaign'||tab==='zirve')return call(window.dmZirve,'openStudentHub');
 const id=Object.hasOwn(tabIds,tab)?tabIds[tab]:tab;
 if(!Object.values(tabIds).includes(id))return false;
 if(id==='tab-meduakis'&&await call(window.dmFriends,'showArena','team'))return true;
 if(id==='tab-rankings'&&await call(window.dmFriends,'showArena','ranking'))return true;
 const control=document.querySelector('#bottomNavMobile [data-ekran="'+id+'"]');
 if(control&&!control.disabled){control.click();return true;}
 return call(window,{'tab-dunya':'dunyaAc','tab-aktiviteler':'aktivitelerTamEkranAc','tab-derscalis':'dersCalisTamEkranAc','tab-magaza':'magazaAc','tab-meduakis':'meduAkisAc','tab-profile-menu':'dmProfileMenuAc','tab-duel-home':'dmDuelHomeAc','tab-sanaozel':'sanaOzelTamEkranAc'}[id]);
}
const requestKind=item=>{
 const title=String(item.title||'').toLocaleLowerCase('tr');
 if(title.includes('katılma isteği'))return 'join';
 if(title.includes('takım daveti'))return 'invite';
 if(item.routeTab==='team-requests'||title.includes('kaptanlık teklifi'))return 'transfer';
 return null;
};
const isCampaign=item=>/öğretmenimle zirveye|24 kasım|premium pro hediyeni|ücretsiz yarışma/i.test((item.title||'')+' '+(item.metin||''));
function hasDestination(item){
 return !!item.routeTab||!!requestKind(item)||styles[item.tur]&&!['mesaj','ogretmen','duyuru'].includes(item.tur)
  ||['tebrik','duelloOyun'].includes(item.tur)||item.tur==='duyuru'&&isCampaign(item);
}
async function choose(n){
 const at=serial,item={...n},opened=layer;
 if(!item.okundu)await mark('read',item.sat);
 if(at!==serial||layer!==opened)return;
 close();
 const action=hasDestination(item)?()=>navigate(item):null;
 return detail({...item,title:headline(item)},action);
}
async function navigate(item){
 if(item.tur==='odev')return openHomework();
 const kind=requestKind(item);
 if(kind){
  if(await call(window.dmTeam,'navigateRequests',kind))return true;
  return navigateTab('takim');
 }
 if(item.routeTab&&await navigateTab(item.routeTab))return true;
 switch(item.tur){
 case 'canliDuelloDavet':
 case 'canliDuelloSonuc':
  if(item.duelId&&await call(window.dmLiveDuel,item.tur==='canliDuelloDavet'?'openInvite':'openResult',item.duelId))return true;
  return navigateTab('duello');
 case 'sanalDuelloSonuc':
  if(item.virtualBot&&await call(window.dmLeagueUI,'openVirtualById',item.virtualBot))return true;
  return navigateTab('duello');
 case 'duello':case 'duelloSonuc':case 'duelloYanit':case 'duelloOyun':
  return navigateTab('duello');
 case 'oyunDavet':
  if(item.matchId&&await call(window,'dmMatchAc',item.matchId))return true;
  return await call(window,'dmArenaAc')||navigateTab('oyunlar');
 case 'sureSandik':
  if(window.dmActiveTime?.unclaimed?.().includes(Number(item.chestIndex))&&await call(window.dmActiveTime,'openChest',Number(item.chestIndex)))return true;
  return await call(window.dmProgression,'chests')||navigateTab('parkur');
 case 'takip':case 'tebrik':case 'hediye':case 'enerji':
  if(item.gonderen&&await call(window,'maProfilAc',item.gonderen))return true;
  return navigateTab('profil');
 case 'tuy':return await call(window.DijiDailyGift,'open')||navigateTab('parkur');
 case 'rozet':return await call(window,'dmBasarilarimAc')||navigateTab('profil');
 case 'odul':return await call(window,'dmIlerlememAc')||navigateTab('profil');
 case 'lig':return navigateTab('siralama');
 case 'duyuru':return isCampaign(item)&&navigateTab('campaign');
 case 'gorev':return navigateTab('gorev');
 case 'uyelik':return navigateTab('magaza');
 default:return false;
 }}
function open(anchor=bell,duelHistory=false){
 reset();if(!owner)return;
 if(layer&&trigger===anchor){close();return;}
 if(layer)close(false);
 trigger=anchor;history=duelHistory;
 layer=el('div','dm-center-layer');const panel=el('section','dm-center-panel');
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',history?'Geçmiş Düellolar':'Bildirimler');
 layer.append(panel);layer.addEventListener('pointerdown',e=>{if(e.target===layer)close();});
 document.body.append(layer);anchor.setAttribute('aria-expanded','true');render();panel.querySelector('.dm-center-close')?.focus({preventScroll:true});
 if(Date.now()-last>15000)void refresh(true);
}
bell.onclick=()=>open();
function mountSecondary(host){
 if(!host)return;
 reset();if(!owner){host.replaceChildren();return;}
 if(!secondary){
  secondary=bell.cloneNode(true);secondary.classList.add('dm-center-bell-secondary');
  secondary.setAttribute('aria-expanded','false');secondary.onclick=()=>open(secondary);
 }
 if(secondary.parentElement!==host)host.append(secondary);
 paintBadge();void refresh();
}
function closeSecondary(){if(trigger===secondary||history)close(false);}
document.addEventListener('pointerdown',e=>{if(layer&&!layer.contains(e.target)&&!trigger?.contains(e.target)&&!bell.contains(e.target)&&!secondary?.contains(e.target))close(false);},true);
document.addEventListener('keydown',e=>{
 const dialog=document.querySelector('.dm-center-detail-layer')||layer;
 if(!dialog)return;
 if(e.key==='Escape'){if(dialog!==layer)dialog.remove();else close();}
 if(e.key==='Tab'){
  const controls=[...dialog.querySelectorAll('button:not([disabled])')];
  const first=controls[0],last=controls.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }
});
window.addEventListener('resize',locate);
window.visualViewport?.addEventListener('resize',locate);
window.visualViewport?.addEventListener('scroll',locate);
function mount(hud){reset();if(!eligible())return;if(bell.parentElement!==hud){hud.append(bell);void refresh();}if(layer)requestAnimationFrame(locate);}
function detach(){if(trigger===bell)close(false);bell.remove();}
document.addEventListener('dm:login',()=>{reset();void refresh(true);});document.addEventListener('dm:logout',()=>{serial++;close();clearHomeworkNotice();owner='';session='';items=[];unread=0;pending=null;last=0;paintBadge();bell.remove();secondary?.remove();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});setInterval(()=>{if(bell.isConnected||secondary?.getClientRects().length)void refresh();},120000);
window.dmNotificationCenter={mount,mountSecondary,detach,refresh,close,closeSecondary,open:()=>open(),openDuelHistory:anchor=>open(anchor,true),getUnread:()=>unread,unread:()=>unread};
})();