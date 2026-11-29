/* Efsaneler: lifetime podium. Weekly leagues: summit journey and compact top three. */
(()=>{'use strict';
if(window.dmLeagueUI)return;
const root=document.getElementById('tab-meduakis');if(!root)return;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.max(0,Math.trunc(Number(n)||0)).toLocaleString('tr-TR');
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
const norm=x=>String(x||'').trim().toLocaleLowerCase('tr-TR');
const level=()=>Number(window.dmProgression?.level?.()||1);
const leagues={sampiyon:{name:'Şampiyonlar Ligi',short:'Şampiyonlar',icon:'🏆',level:15},super:{name:'Süper Lig',short:'Süper',icon:'⭐',level:10},yerel:{name:'Yerel Lig',short:'Yerel',icon:'🌱',level:5}};
let mode='weekly',selected=null,limit=30,epoch=0,owner=who();
const empty=()=>({rows:[],visualRows:[],loaded:false,busy:false,error:'',at:0});
let states={weekly:empty(),alltime:empty()};
const swrPrefix='dm.swr.league.v1:';
const swrTtlMs=600000;
function swrCanStore(){try{return typeof localStorage==='object'&&localStorage!==null&&typeof localStorage.getItem==='function'&&typeof localStorage.setItem==='function';}catch{return false;}}
function swrKey(account,scope){const a=norm(account);if(!a)return '';return swrPrefix+encodeURIComponent(a)+':'+scope+':'+(scope==='weekly'?weekStamp():'all');}
function swrRead(account,scope){
 if(!swrCanStore())return null;
 const key=swrKey(account,scope);if(!key)return null;
 try{
  const raw=localStorage.getItem(key);if(!raw)return null;
  const data=JSON.parse(raw);
  if(!data||data.v!==1||!Array.isArray(data.rows)||!data.rows.length||Date.now()-Number(data.at||0)>swrTtlMs)return null;
  return data;
 }catch{return null;}
}
function swrWrite(account,scope,rows,visualRows){
 if(!swrCanStore()||!Array.isArray(rows)||!rows.length)return;
 const key=swrKey(account,scope);if(!key)return;
 try{localStorage.setItem(key,JSON.stringify({v:1,at:Date.now(),rows,visualRows:Array.isArray(visualRows)?visualRows:[]}));}catch{}
}
function swrPurge(){
 if(!swrCanStore()||typeof localStorage.removeItem!=='function')return;
 try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith(swrPrefix))localStorage.removeItem(k);}}catch{}
}
function hydrateFromSwr(account){
 for(const scope of ['weekly','alltime']){
  const cached=swrRead(account,scope);
  if(cached){
   states[scope].rows=cached.rows;
   states[scope].visualRows=cached.visualRows||[];
   states[scope].loaded=true;
   states[scope].at=0; // Keep at=0 so background revalidation runs immediately
  }
 }
}
function reset(){if(owner===who())return;clearRise();pendingRise=null;lastRise=null;owner=who();epoch++;showRankingAll=false;mode='weekly';selected=null;limit=30;states={weekly:empty(),alltime:empty()};hydrateFromSwr(owner);}
function onScreen(){return typeof maSekme!=='undefined'&&(maSekme==='lig'||!!root.querySelector('[data-embedded-league]'))&&!(typeof maProfilId!=='undefined'&&maProfilId)&&root.classList.contains('active');}
/* One individual Papi character per bot, cropped from the same parkur badge artwork. */
const virtualAvatarAssets={
 1:{src:'parkur-badges/v2/school-03.webp',col:4,row:0,cols:5,rows:4}, // Şimşek
 2:{src:'parkur-badges/v2/papi-01.webp',col:1,row:1,cols:4,rows:2}, // Roket
 3:{src:'parkur-badges/v2/school-03.webp',col:0,row:1,cols:5,rows:4}, // Ninja
 4:{src:'parkur-badges/v2/school-02.webp',col:2,row:1,cols:4,rows:3}, // Kaptan
 5:{src:'parkur-badges/v2/papi-01.webp',col:2,row:1,cols:4,rows:2}, // Yıldız
 6:{src:'parkur-badges/v2/school-02.webp',col:1,row:2,cols:4,rows:3}, // Turbo
 7:{src:'parkur-badges/v2/papi-01.webp',col:0,row:0,cols:4,rows:2}, // Gezgin
 8:{src:'parkur-badges/v2/papi-01.webp',col:1,row:0,cols:4,rows:2}, // Bilge
 9:{src:'parkur-badges/v2/papi-01.webp',col:3,row:0,cols:4,rows:2}, // Neşeli
 10:{src:'parkur-badges/v2/school-03.webp',col:3,row:3,cols:5,rows:4} // Fırtına
};
function virtualAvatar(bot,size=44){
 const id=Number(bot?.bot_id||String(bot?.id||'').replace('virtual-',''))||1;
 const art=virtualAvatarAssets[id]||virtualAvatarAssets[1];
 const x=art.col/(art.cols-1)*100,y=art.row/(art.rows-1)*100;
 return '<span role="img" aria-label="'+esc(bot?.name||'Papi')+'" class="dm-virtual-papi-img" style="--papi-size:'+size+'px;background-image:url('+art.src+');background-size:'+art.cols*100+'% '+art.rows*100+'%;background-position:'+x+'% '+y+'%"></span>';
}
const memberClass=t=>t==='pro'?' dm-member-pro':t==='premium_pro'?' dm-member-premium':'';
const memberBadge=t=>memberClass(t)?'<span class="dm-member-badge" aria-label="'+(t==='pro'?'Pro Üye':'Premium Pro Üye')+'">'+(t==='pro'?'PRO':'PRO+')+'</span>':'';
// Cosmetic tiers for virtual rivals only: stable across weeks, no entitlements or XP changes.
function virtualTier(bot){const id=Number(bot?.bot_id||String(bot?.id||'').replace('virtual-',''));return Number.isInteger(id)&&id>=1&&id<=10?(id%2?'pro':'premium_pro'):'free';}
function virtualMemberAvatar(bot,size=44,kind='modal'){
 const tier=virtualTier(bot),cls=kind==='friends'?'fr-avatar fr-papi-leader':kind==='league'?'dm-lig-avatar dm-lig-papi':'dm-virtual-member-avatar';
 return '<span class="'+cls+memberClass(tier)+'" style="--size:'+size+'px;--avatar-size:'+size+'px;--virtual-member-size:'+size+'px">'+virtualAvatar(bot,size)+memberBadge(tier)+'</span>';
}
function avatar(name,size=38,virtual=false,tier='free'){if(virtual)return virtualMemberAvatar(typeof virtual==='object'?virtual:{name,id:'virtual-1'},size,'league');let html='';try{html=window.karakterSvg?.(name,size)||'';}catch{}
 if(!html){const icon=window.ogrenciMaskotSec?.(name)||'🦜';html='<span aria-hidden="true">'+esc(icon)+'</span>';}
 return '<span class="dm-lig-avatar'+memberClass(tier)+'" style="--size:'+size+'px">'+html+memberBadge(tier)+'</span>';
}
function row(p,own=false){return '<button type="button" class="dm-lig-row'+(own?' dm-lig-self':'')+(p.is_virtual?' dm-lig-virtual':'')+'" data-lig-person="'+esc(p.name)+'"'+(p.is_virtual?' data-virtual-rival="true"':'')+'><span class="dm-lig-rank">'+fmt(p.displayRank??p.rank)+'</span>'+avatar(p.name,38,p.is_virtual?p:false,p.membership_tier)+'<span class="dm-lig-person"><b>'+esc(p.name)+'</b>'+(p.is_virtual?'<small class="dm-lig-virtual-label">Sanal Rakip</small>':'')+(own?'<small>Senin sıralaman'+(mode==='weekly'?' · '+esc(leagues[p.league]?.short||''):'')+'</small>':'')+'</span><strong>'+fmt(p.xp)+' XP</strong>'+(own?'<span aria-hidden="true">›</span>':'')+'</button>';}
function podium(rows,large){const top=rows.slice(0,3);return '<div class="dm-lig-podium '+(large?'dm-lig-podium-large':'dm-lig-podium-cards')+'">'+(large?[1,0,2]:[0,1,2]).map(i=>{
 const p=top[i];if(!p)return '<div class="dm-lig-podium-empty" aria-hidden="true"></div>';
 return '<button type="button" class="dm-lig-place dm-lig-place-'+(i+1)+(p.is_virtual?' dm-lig-virtual':'')+'" data-lig-person="'+esc(p.name)+'"'+(p.is_virtual?' data-virtual-rival="true"':'')+' aria-label="'+(i+1)+'. '+esc(p.name)+', '+fmt(p.xp)+' XP">'+(!large?'<span class="dm-lig-medal">'+['👑','🥈','🥉'][i]+'</span>':'')+avatar(p.name,large?128:60,p.is_virtual?p:false,p.membership_tier)+(large?'<span class="dm-lig-step"><b>'+ (i+1)+'</b></span>':'')+'<span class="dm-lig-winner"><b>'+esc(p.name)+'</b><strong>'+fmt(p.xp)+' XP</strong>'+(p.is_virtual?'<small class="dm-lig-virtual-label">Sanal Rakip</small>':'')+'</span></button>';
}).join('')+'</div>';}
const leagueRules = '<details class="dm-lig-rules"><summary>Lig kuralları ve haftalık ödüller</summary><p>Yerel Lig 5. seviyede açılır. Süper Lig için 10. seviye ve haftalık 750 yarışma XP’si; Şampiyonlar Ligi için 15. seviye ve haftalık 1800 yarışma XP’si gerekir. Joker ve günlük çarpanlar yarışma XP’sine eklenmez. Katılım her hafta yeniden değerlendirilir.</p><p>Şampiyonlar Ligi birincisine pazartesi 08.00’den salı 08.00’e kadar 24 saat Premium Pro erişimi verilir. İlk 10 altın ödülleri: 500, 350, 250, 180, 140, 110, 90, 75, 60, 50. Süper Lig ilk iki: 30 ve 20 altın. Yerel Lig: katılım rozeti. Sonuçlar pazartesi 00.05’te kesinleşir; ödül ilk girişte bir kez eklenir.</p></details>';
let showRankingAll = false;

// Inline artwork keeps the entire emblem visible in WebKit on its first paint.
const rankingArt={
 yerel:'<path d="M12 2 21 6v7c0 4-3 7-9 10-6-3-9-6-9-10V6Z" fill="#e4953d" stroke="#b75219"/><path d="m12 5 7 3v5c0 3-2 5-7 8" fill="none" stroke="#ffbd60"/><path d="m12 7 1.6 3.3 3.7.5-2.7 2.6.7 3.6-3.3-1.7-3.3 1.7.7-3.6-2.7-2.6 3.7-.5Z" fill="#fff0a9"/>',
 super:'<path d="M12 2 21 6v7c0 4-3 7-9 10-6-3-9-6-9-10V6Z" fill="#a6b5ce" stroke="#7484a3"/><path d="m12 5 7 3v5c0 3-2 5-7 8" fill="none" stroke="#e2ecff"/><path d="m12 7 1.6 3.3 3.7.5-2.7 2.6.7 3.6-3.3-1.7-3.3 1.7.7-3.6-2.7-2.6 3.7-.5Z" fill="#fff"/>',
 sampiyon:'<path d="m2 7 6 4 4-8 4 8 6-4-3 13H5Z" fill="#efba27" stroke="#e0a122" stroke-linejoin="round"/><path d="M6 17h12" stroke="#fff3a3"/><path d="m12 12 2 2-2 2-2-2Z" fill="#9353db"/><g fill="#ffd747"><circle cx="2" cy="7" r="1.6"/><circle cx="12" cy="3" r="1.6"/><circle cx="22" cy="7" r="1.6"/></g>',
 trophy:'<path d="M7 5H2v3q0 6 6 6m9-9h5v3q0 6-6 6" fill="none" stroke="#ed9b15" stroke-width="2"/><path d="M6 3h12v8a6 6 0 0 1-5 6v3h4v2H7v-2h4v-3a6 6 0 0 1-5-6Z" fill="#efba27"/><path d="m12 7 1.6 3.3 3.7.5-2.7 2.6.7 3.6-3.3-1.7-3.3 1.7.7-3.6-2.7-2.6 3.7-.5Z" fill="#fff0a1" transform="translate(3.6 1.4) scale(.7)"/>',
 target:'<circle cx="11" cy="13" r="9" fill="#803de8"/><circle cx="11" cy="13" r="6" fill="#fff"/><circle cx="11" cy="13" r="3.5" fill="#ab71ff"/><path d="m11 13 8-8" stroke="#bc6431" stroke-width="2.2" stroke-linecap="round"/><path d="m16 5 4-4v3h3l-4 4h-3Z" fill="#ffbd21"/>',
 medal:'<path d="M4 1h5l7 11-4 3Z" fill="#397add"/><path d="M15 1h5l-7 14-4-3Z" fill="#f75658"/><circle cx="12" cy="16.5" r="6.5" fill="#e4953d" stroke="#b96724"/><path d="m12 7 1.6 3.3 3.7.5-2.7 2.6.7 3.6-3.3-1.7-3.3 1.7.7-3.6-2.7-2.6 3.7-.5Z" fill="#fff0af" transform="translate(3.6 8.2) scale(.7)"/>',
 laurel:'<path d="M22 22C12 22 6 15 5 3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M6 8C2 7 2 3 3 1c3 1 4 4 3 7Zm2 6c-4 0-6-3-6-6 3 0 6 2 6 6Zm4 5c-4 1-7-2-8-5 4-1 7 1 8 5Zm7 3c-3 2-7 1-9-1 3-2 7-3 9 1ZM8 12c-1-4 0-6 2-8 2 3 1 7-2 8Zm5 6c-3-3-2-6 0-8 3 3 2 6 0 8Zm6 3c-3-2-4-5-2-8 3 2 4 5 2 8Z" fill="currentColor"/>',
 calendar:'<rect x="4" y="5" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 3v4m8-4v4M4 10h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
const rankingIcon=(name,cls='dm-open-icon')=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+rankingArt[name]+'</svg>';
const openStep=rank=>'<span class="dm-open-step" aria-hidden="true">'+rankingIcon('laurel','dm-open-laurel')+'<b>'+rank+'</b>'+rankingIcon('laurel','dm-open-laurel')+'</span>';

function openPodium(rows) {
 const names = [1,0,2].map(i => {
  const player = rows[i];
  const step = openStep(i+1);
  const rankClass = 'dm-open-place dm-open-place-'+(i+1);
  if (!player) return '<div class="'+rankClass+' dm-open-empty" aria-hidden="true">'+step+'</div>';
  return '<button type="button" class="'+rankClass+'" data-lig-person="'+esc(player.name)+'"'
   +(player.is_virtual?' data-virtual-rival="true"':'')
   +' aria-label="'+(i+1)+'. '+esc(player.name)+', '+fmt(player.xp)+' XP">'
   +(i===0?rankingIcon('sampiyon','dm-open-crown'):'')
   +avatar(player.name,i===0?72:57,player.is_virtual?player:false,player.membership_tier)
   +'<span class="dm-open-name">'+esc(player.name)+'</span><strong class="dm-open-xp">'+fmt(player.xp)+' XP</strong>'+step+'</button>';
 });
 return '<div class="dm-lig-podium dm-open-podium">'+names.join('')+'</div>';
}

function openRankingFilters(period, code, level) {
 const weekly=period==='weekly';
 const periods='<nav class="dm-open-period" aria-label="Sıralama dönemi">'
  +'<button type="button" data-lig-mode="weekly" aria-pressed="'+weekly+'">'+rankingIcon('calendar')+'<span>Haftalık</span></button>'
  +'<button type="button" data-lig-mode="alltime" aria-pressed="'+!weekly+'" data-dm-league-level="15" aria-disabled="'+(level<15)+'">'
  +rankingIcon('calendar')+'<span>Tüm Zamanlar</span>'+(level<15?'<small aria-label="15. seviyede açılır">🔒</small>':'')+'</button></nav>';
 if(!weekly)return periods;
 const leaguesHtml=Object.entries(leagues).reverse().map(([key, league]) =>
  '<button type="button" data-lig-code="'+key+'" data-dm-league-level="'+league.level+'" aria-disabled="'+(level<league.level)+'" aria-pressed="'+(key===code)+'" aria-label="'+league.name+(level<league.level?' · '+league.level+'. seviyede açılır':'')+'">'+rankingIcon(key)+'<span>'+league.short+'</span>'+(level<league.level?'<small aria-hidden="true">🔒</small>':'')+'</button>').join('');
 return '<nav class="dm-open-filters" aria-label="Haftalık ligler">'+leaguesHtml+'</nav>'+periods;
}

function openMyPlace(me, players, weekly) {
 const higher=players.filter(p=>p.rank<me.rank&&(!weekly||p.league===me.league)).sort((a,b)=>b.rank-a.rank)[0];
 const gap=higher?fmt(Math.max(1,Math.trunc(higher.xp)-Math.trunc(me.xp)+1))+' XP':'';
 return '<aside class="dm-lig-my-place dm-open-my-place" aria-label="Senin sıralaman"><button type="button" class="dm-lig-row dm-lig-self" data-lig-person="'+esc(me.name)+'">'
  +avatar(me.name,42,false,me.membership_tier)+rankingIcon('medal','dm-open-own-medal')
  +'<span class="dm-lig-person"><b><span class="dm-lig-rank">'+fmt(me.rank)+'</span>. sıradasın</b><small>'
  +(gap?'Bir üst sıra için <strong>'+gap+'</strong>':me.rank===1?'Zirvedesin!':fmt(me.xp)+' XP')
  +'</small></span>'+rankingIcon('laurel','dm-open-own-laurel')+'</button></aside>';
}

function openRankingContent(rows, state, me) {
 const weekly = mode==='weekly';
 const players = weekly?rows.filter(p=>Number(p.xp)>0):rows;
 const idle = weekly?rows.filter(p=>!(Number(p.xp)>0)):[];
 const visible = showRankingAll?players:players.slice(0,8);
 const more = !showRankingAll&&(players.length>8||idle.length>0);
 let list = openPodium(visible);
 if (visible.length>3) list+='<div class="dm-lig-list">'+visible.slice(3).map(p=>row(p)).join('')+'</div>';
 if (!visible.length&&!state.error) list+='<p class="dm-lig-message">'+(!state.loaded?'Sıralama yükleniyor…':weekly?'Bu hafta henüz XP kazanan yok.':'Henüz sıralanmış öğrenci yok.')+'</p>';
 if (!state.loaded&&state.error) list+='<p class="dm-lig-message" role="alert">Sıralama yüklenemedi. <button type="button" data-lig-retry>Yeniden dene</button></p>';
 if (showRankingAll&&idle.length) list+='<div class="dm-lig-idle"><div class="dm-lig-list dm-lig-blurred" aria-hidden="true" inert>'+idle.map(p=>row(p)).join('')+'</div></div>';
 if (me) list+=openMyPlace(me,state.rows,weekly);
 if (more) list+='<button type="button" class="dm-lig-more dm-open-more" data-lig-more>Tümünü Gör <span aria-hidden="true">›</span></button>';
 if (weekly&&(showRankingAll||!more)) list+=leagueRules;
 return list;
}

function journey(rows,me){
 const ownRows=me?rows.filter(p=>p.league===me.league).sort((a,b)=>a.rank-b.rank):[];
 const higher=me?ownRows.filter(p=>p.rank<me.rank).at(-1):null;
 const gap=higher?Math.max(1,Math.trunc(higher.xp)-Math.trunc(me.xp)+1):null;
 const label=higher?'Bir üst sıra için':me?.rank===1?'Zirvedesin!':'İlk adımını at!';
 const value=gap!==null?fmt(gap)+' XP':me?.rank===1?'Harika gidiyorsun':'XP kazanmaya başla';
 return '<section class="dm-lig-journey"><h3>Senin zirve yolculuğun</h3><p>'+(me?'Daha yukarısı seninle mümkün!':'Öğren, puan topla, sıralamaya katıl!')+'</p><div class="dm-lig-gap"><span aria-hidden="true">▂▅▇ ↑</span><span><small>'+label+'</small><b>'+value+'</b></span></div>'+ (me?avatar(me.name,100,false,me.membership_tier):'')+'</section>';
}
async function dmVirtualLeagueRows(real){
 const uri='https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_virtual_league_entries';
 try{
  const response=await fetch(uri,{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF'},body:'{}',signal:globalThis.AbortSignal?.timeout?.(5000)});
  if(!response.ok)throw Error('virtual league unavailable');
  const data=await response.json();
  const bots=Array.isArray(data)?data.filter(x=>x?.is_virtual===true&&Number.isInteger(x.bot_id)&&x.bot_id>0&&x.bot_id<=10&&leagues[x.league]&&typeof x.name==='string'&&x.name.length<=60&&Number.isFinite(Number(x.xp))).map(x=>({id:'virtual-'+x.bot_id,name:x.name,league:x.league,xp:Math.max(0,Math.trunc(Number(x.xp))),rank:0,is_virtual:true})):[];
  // Qualified real players always stand above practice bots. Bots cannot block the podium.
  for(const code of Object.keys(leagues)){
   const qualified=real.filter(x=>x.league===code&&Number(x.xp)>200).sort((a,b)=>Number(b.xp)-Number(a.xp));
   if(!qualified.length)continue;
   const podiumFloor=Number(qualified[Math.min(2,qualified.length-1)].xp);
   for(const bot of bots.filter(x=>x.league===code))bot.xp=Math.min(bot.xp,Math.max(0,podiumFloor-1));
  }
  const combined=[...real.map(x=>({...x})),...bots];
  for(const league of Object.keys(leagues)){
   combined.filter(x=>x.league===league).sort((a,b)=>Number(b.xp)-Number(a.xp)||Number(!!a.is_virtual)-Number(!!b.is_virtual)||String(a.name).localeCompare(String(b.name),'tr')).forEach((p,i)=>p.displayRank=i+1);
  }
  return combined;
 }catch(e){console.warn('[Lig sanal rakip]',e?.message||e);return [];}
}

const duelGames=[
 {key:'kelime',title:'Kelime Laboratuvarı',gate:'oyun_kelime',min:3,icon:'🔤'},
 {key:'hafiza',title:'Hafıza Sandığı',gate:'oyun_hafiza',min:6,icon:'🧠'},
 {key:'bosluk',title:'Eksik Harf',gate:'oyun_bosluk',min:11,icon:'🔡'},
 {key:'asmaca',title:'Harf Avı',gate:'oyun_asmaca',min:14,icon:'🔍'},
 {key:'yagmur',title:'Hız Fırtınası',gate:'oyun_yagmur',min:28,icon:'🌪️'}
];
const papiImg='<img src="friends-assets/papi-fencer.webp" alt="Diji Medu maskotu Papi" class="dm-lig-duel-papi">';
const duelApi='https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/';
const duelKey='sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF';
let duelContext=null,duelSheet=null,duelBusy=false;
async function duelRequest(op,args={}){
 const token=localStorage.getItem('ing_token')||'';
 if(!token)throw Error('Düello için öğrenci hesabına giriş yapmalısın.');
 const response=await fetch(duelApi+op,{method:'POST',headers:{'Content-Type':'application/json',apikey:duelKey},body:JSON.stringify({p_token:token,...args})});
 const data=await response.json();
 if(!response.ok)throw Error('Düello sunucusuna bağlanılamadı.');
 return data;
}
function duelModal(content){
 if(!duelSheet){duelSheet=document.createElement('div');duelSheet.className='dm-lig-duel-overlay';duelSheet.id='dmVirtualDuel';document.body.appendChild(duelSheet);}
 duelSheet.innerHTML='<section class="dm-lig-duel-dialog" role="dialog" aria-modal="true" aria-label="Papi Sanal Düello"><button type="button" class="dm-lig-duel-close" aria-label="Kapat">×</button>'+content+'</section>';
 duelSheet.querySelector('.dm-lig-duel-close').onclick=closeDuelModal;
 duelSheet.onclick=e=>{if(e.target===duelSheet)closeDuelModal();};
 return duelSheet;
}
function closeDuelModal(){duelSheet?.remove();duelSheet=null;duelBusy=false;duelContext=null;}
function duelButton(name,variant='primary'){return '<button type="button" class="dm-lig-duel-action dm-lig-duel-'+variant+'">'+name+'</button>';}
function duelMessage(message){const el=duelSheet?.querySelector('.dm-lig-duel-message');if(el)el.textContent=String(message||'');}
const accessLevel=()=>window.dmProgression?.earlyAccess?.()?40:level();
// [18 Kas 2026] Eski arkadaş düellosu kaldırıldı; bu düğme canlı düelloyu başlatır.
function openRealDuel(){
 closeDuelModal();window.dmLiveDuel?.startLive?.();
}
function showDuelPlans(message='İki ücretsiz düellonu tamamladın.'){
 const m=duelModal('<div class="dm-lig-duel-hero">'+papiImg+'<h2>Papi ile maceraya devam!</h2><p>'+esc(message)+'</p></div><p>Yeni sanal düellolar için Pro veya Premium planlarını inceleyebilirsin. Satın almak zorunda değilsin; diğer oyunlar açık kalır.</p>'+
 duelButton('Pro ve Premium Paketleri','primary')+duelButton('Canlı Düello','secondary')+'<p class="dm-lig-duel-message"></p>');
 m.querySelector('.dm-lig-duel-primary').onclick=()=>{
  if(typeof window.DMSatis?.planlar==='function'){closeDuelModal();window.DMSatis.planlar('sanal-duello');}
  else if(window.dmAndroidBilling?.available&&typeof window.dmAndroidBilling.open==='function'){closeDuelModal();window.dmAndroidBilling.open('sanal-duello');}
  else duelMessage('Satın alma seçenekleri bu platformda henüz kullanılamıyor. Diğer ücretsiz oyunlarla devam edebilirsin.');
 };
 m.querySelector('.dm-lig-duel-secondary').onclick=openRealDuel;
}
async function openVirtualInfo(bot){
 duelContext={bot,run:null,owner:who(),status:null};
 const m=duelModal('<div class="dm-lig-duel-hero">'+papiImg+'<h2>'+esc(bot.name)+'</h2><span class="dm-lig-duel-tag">Sanal Rakip</span></div>'+
 '<p><b>Merhaba! Ben Papi takımından bir antrenman rakibiyim.</b> Gerçek öğrenci değilim. Buradaki XP puanım gerçek lig dereceni, haftalık ödüllerini veya yükselmeni etkilemez.</p>'+
 '<p>İlk denemende kolay, ikinci denemende daha güçlü bir Papi ile yarışacaksın. Sonucu senin cevapların belirler; kimsenin kazanması önceden ayarlanmaz.</p>'+
 '<p class="dm-lig-duel-free">🎁 Papi ile günlük düello hakkın paketine göre yenilenir. Kazanırsan en fazla 120 XP ve 50 altın!</p>'+
 duelButton('Sanal Rakiple Düello','primary')+duelButton('Canlı Düello','secondary')+'<p class="dm-lig-duel-message" aria-live="polite">Hakların kontrol ediliyor…</p>');
 m.querySelector('.dm-lig-duel-primary').onclick=()=>openVirtualGames(bot);
 m.querySelector('.dm-lig-duel-secondary').onclick=openRealDuel;
 try{
  const status=await duelRequest('dm_virtual_duel_status');
  if(!duelContext||duelContext.bot.id!==bot.id||duelContext.owner!==who())return;
  if(!status.ok)throw Error(status.message||'Düello bilgileri alınamadı.');
  duelContext.status=status;
  duelMessage(status.freeRemaining>0?'Ücretsiz düello hakkın: '+status.freeRemaining+'/2':status.allowed?'Ücretsiz hakların tamamlandı. Mevcut planınla devam edebilirsin.':'Ücretsiz hakların tamamlandı. Yeni düellolar için paketleri inceleyebilirsin.');
 }catch(e){duelMessage(e.message||'Haklar kontrol edilemedi.');}
}
function openVirtualGames(bot){
 if(!duelContext||duelContext.owner!==who())return;
 if(duelContext.status&&!duelContext.status.allowed)return showDuelPlans();
 const available=duelGames.filter(g=>accessLevel()>=g.min&&window.dmProgression?.allowed?.(g.gate)!==false);
 const content='<div class="dm-lig-duel-hero">'+papiImg+'<h2>Oyununu Seç!</h2><p>'+esc(bot.name)+' seni bekliyor.</p></div>'+
 '<p>Açık tek kişilik oyunlarının kısa düello sürümlerinden birini seç. İki yarışmacının ilerlemesini aynı anda göreceksin.</p>'+
 '<div class="dm-lig-duel-games">'+available.map(g=>'<button type="button" data-virtual-game="'+g.key+'"><b>'+g.icon+' '+esc(g.title)+'</b><small>Düello sürümü</small></button>').join('')+'</div>'+
 '<p class="dm-lig-duel-message" aria-live="polite"></p>';
 const m=duelModal(content);
 m.querySelectorAll('[data-virtual-game]').forEach(b=>b.onclick=()=>void beginVirtualDuel(bot,b.dataset.virtualGame));
}
async function beginVirtualDuel(bot,key){return beginNativeVirtualDuel(bot,key);}
async function beginLegacyVirtualDuel(bot,key){
 if(duelBusy)return;duelBusy=true;
 try{
  duelMessage('Düello başlatılıyor…');
  const resuming=!!duelContext?.status?.activeRun;
  const d=resuming?await duelRequest('dm_virtual_duel_resume'):await duelRequest('dm_virtual_duel_start',{p_bot:Number(bot.id.replace('virtual-','')),p_game:key});
  if(d.paywall){duelBusy=false;return showDuelPlans(d.message);}
  if(!d.ok)throw Error(d.message||'Düello başlatılamadı.');
  if(!duelContext||duelContext.owner!==who())return;
  duelContext.run=d.runId;duelContext.game=duelGames.find(g=>g.key===(d.game||key));
  if(resuming){const original=states.weekly.visualRows.find(p=>p.id==='virtual-'+d.botId);if(original)duelContext.bot=original;}
  duelContext.difficulty=d.difficulty;
  displayDuelQuestion(d);
 }catch(e){duelMessage(e.message||'Oyun başlatılamadı.');}
 finally{duelBusy=false;}
}
function duelScores(d){
 return '<div class="dm-lig-duel-scores"><div><b>👤 Sen</b><strong>'+fmt(d.yourScore||0)+' / 6</strong><span class="dm-lig-duel-track"><i style="width:'+Math.min(100,Number(d.yourScore||0)/6*100)+'%"></i></span></div>'+
 '<span class="dm-lig-duel-versus">VS</span><div>'+papiImg+'<b>Papi</b><strong>'+fmt(d.botScore||0)+' / 6</strong><span class="dm-lig-duel-track"><i style="width:'+Math.min(100,Number(d.botScore||0)/6*100)+'%"></i></span></div></div>';
}
function displayDuelQuestion(d){
 if(!duelContext||!duelContext.run)return;
 const q=d.question;if(!q||!Array.isArray(q.options))return;
 const modeText=duelContext.difficulty==='easy'?'Kolay rakip':'Güçlü rakip';
 const m=duelModal('<div class="dm-lig-duel-head"><h2>'+esc(duelContext.game?.title||'Sanal Düello')+'</h2><span>'+modeText+'</span></div>'+
 duelScores(d)+'<p class="dm-lig-duel-step">Soru '+(Number(d.step)+1)+' / 6</p>'+
 '<h3 class="dm-lig-duel-word">'+esc(q.english)+'</h3><p>Doğru Türkçe anlamı seç!</p>'+
 '<div class="dm-lig-duel-options">'+q.options.map((a,i)=>'<button type="button" data-virtual-answer="'+i+'">'+esc(a)+'</button>').join('')+'</div>'+
 '<p class="dm-lig-duel-message" aria-live="polite"></p>');
 m.querySelectorAll('[data-virtual-answer]').forEach(b=>b.onclick=()=>void answerVirtualDuel(Number(b.dataset.virtualAnswer)));
}
async function answerVirtualDuel(choice){
 if(duelBusy||!duelContext?.run)return;duelBusy=true;
 const m=duelSheet;m?.querySelectorAll('[data-virtual-answer]').forEach(b=>b.disabled=true);
 try{
  const d=await duelRequest('dm_virtual_duel_answer',{p_run:duelContext.run,p_choice:choice});
  if(!d.ok)throw Error(d.message||'Cevap kaydedilemedi.');
  duelMessage(d.correct?'Harika, doğru cevap!':'Doğru cevap: '+(d.rightAnswer||''));
  if(d.finished){
   duelContext.run=null;
   setTimeout(()=>{if(duelSheet===m){showDuelResult(d);document.dispatchEvent(new Event('dm:state'));}},600);
  }else{
   setTimeout(()=>{if(duelSheet===m)displayDuelQuestion(d);},600);
  }
 }catch(e){duelMessage(e.message||'Cevap gönderilemedi.');m?.querySelectorAll('[data-virtual-answer]').forEach(b=>b.disabled=false);}
 finally{duelBusy=false;}
}
function showDuelResult(d){
 const bot=duelContext?.bot;
 const m=duelModal('<div class="dm-lig-duel-hero">'+papiImg+'<h2>'+(d.won?'Düelloyu kazandın!':'Güzel mücadele!')+'</h2><p>'+(d.won?'Tebrikler! Papi ile pratik yapmak harika gidiyor.':'Papi bu tur güçlüydü. İstersen yine pratik yapabilirsin.')+'</p></div>'+
 duelScores({...d,step:6})+'<div class="dm-lig-duel-rewards"><b>+'+fmt(d.xp||0)+' XP</b><b>+'+fmt(d.gold||0)+' altın</b></div>'+
 '<p>Sonuç, verdiğin gerçek cevaplarla hesaplandı. Sanal Papi haftalık lig ödüllerini etkilemez.</p>'+duelButton('Tamam','primary'));
 m.querySelector('.dm-lig-duel-primary').onclick=()=>{closeDuelModal();};
}


/* Native Papi match: the real selected solo game's own screen and verified reward result. */
const nativeGameConfig={
 kelime:{opener:'kelimeYarismasiAc',root:'kelimeYarismaOverlay',score:'ky'},
 hafiza:{opener:'hafizaOyunAc',root:'hafizaOyunOverlay',score:'hafiza'},
 bosluk:{opener:'boslukOyunAc',root:'boslukOyunOverlay',score:'bosluk'},
 asmaca:{opener:'asmacaOyunAc',root:'asmacaOyunOverlay',score:'asmaca'},
 jeopardy:{opener:'jpOyunAc',root:'jpOyunOverlay',score:'jp'},
 yagmur:{opener:'yagmurOyunAc',root:'yagmurOyunOverlay',score:'yagmur'}
};
let nativeDuel=null,nativeTicker=null;
function stopNativeHud(){if(nativeTicker)clearInterval(nativeTicker);nativeTicker=null;document.getElementById('dmVirtualNativeHud')?.remove();}
function nativeHudTick(){
 const d=nativeDuel;
 if(!d||d.owner!==who()){stopNativeHud();nativeDuel=null;return;}
 const overlay=document.getElementById(d.config.root);
 if(!overlay||overlay.style.display==='none'||getComputedStyle(overlay).display==='none'){const h=document.getElementById('dmVirtualNativeHud');if(h)h.hidden=true;return;}
 let hud=document.getElementById('dmVirtualNativeHud');
 if(!hud){
  hud=document.createElement('div');hud.id='dmVirtualNativeHud';hud.className='dm-native-duel-hud';
  hud.innerHTML='<div class="dm-native-side"><strong>Sen</strong><b data-player-value>Oyun devam ediyor</b><span class="dm-native-track"><i data-player-bar></i></span></div>'+
   '<b class="dm-native-versus">VS</b><div class="dm-native-side dm-native-duel-bot">'+virtualMemberAvatar(d.bot,28)+'<strong>'+esc(d.bot.name)+'</strong><b data-bot-value>0 XP</b><span class="dm-native-track"><i data-bot-bar></i></span></div>'+
   '<small class="dm-native-note">Papi sanal rakiptir · gerçek lig ödüllerini etkilemez</small>';
  overlay.appendChild(hud);
 }
 hud.hidden=false;
 const active=window.OC?.aktif;
 if(active?.oyun===d.config.score&&!active.bitti){
  d.started=true;
  const good=Number(active.dogru||0),bad=Number(active.yanlis||0),total=good+bad;
  hud.querySelector('[data-player-value]').textContent=total>0?good+' doğru':'Oyun devam ediyor';
  hud.querySelector('[data-player-bar]').style.width=Math.min(100,good/Math.max(6,total)*100)+'%';
 }
 if(d.started&&!d.finished&&!active?.pauseAt){
  const elapsed=Math.max(0,(Date.now()-d.playAt)/1000);
  const target=d.difficulty==='easy'?25:70;
  const value=Math.round(target*Math.min(1,elapsed/(d.difficulty==='easy'?85:65)));
  hud.querySelector('[data-bot-value]').textContent=value+' XP';
  hud.querySelector('[data-bot-bar]').style.width=Math.min(100,value/120*100)+'%';
 }
}
async function openVirtualDirect(bot){
 if(!bot?.is_virtual)return;
 duelContext={bot,owner:who(),status:null,run:null};
 const m=duelModal('<div class="dm-lig-duel-hero">'+virtualMemberAvatar(bot,80)+'<h2>'+esc(bot.name)+'</h2><span class="dm-lig-duel-tag">Sanal Rakip</span></div>'+
 '<p>Bu Papi gerçek bir öğrenci değildir. Lig ödüllerini ve yükselmeni etkilemez. Kendi oyununda Papi ile karşılaş!</p>'+
 '<p class="dm-lig-duel-free">İlk düellon kolay, ikincisi zorlu · 2 ücretsiz hak · Kazanırsan en fazla 120 XP ve 50 altın</p>'+
 '<p class="dm-lig-duel-message" aria-live="polite">Oyunlar hazırlanıyor…</p>');
 try{
  const status=await duelRequest('dm_virtual_duel_status');
  if(!duelContext||duelContext.owner!==who()||duelContext.bot.id!==bot.id||duelSheet!==m)return;
  if(!status.ok)throw Error(status.message||'Düello bilgileri yüklenemedi.');
  duelContext.status=status;
  if(!status.allowed)return showDuelPlans();
  openVirtualGames(bot);
 }catch(e){duelMessage(e.message||'Düello açılamadı.');}
}
async function openVirtualSelection(){
 let bots=states.weekly.visualRows.filter(p=>p.is_virtual);
 if(!bots.length){
  try{const res=await fetch(duelApi+'dm_virtual_league_entries',{method:'POST',headers:{'Content-Type':'application/json',apikey:duelKey},body:'{}'});
   if(!res.ok)throw Error('Rakip listesi yüklenemedi.');
   const rows=await res.json();
   bots=rows.filter(p=>p.is_virtual===true&&p.bot_id>=1&&p.bot_id<=10).map(p=>({id:'virtual-'+p.bot_id,name:p.name,is_virtual:true,league:p.league,xp:p.xp}));
  }catch(e){window.yoToast?.(e.message);return;}
 }
 const m=duelModal('<h2>Papi Rakibini Seç</h2><p>10 sanal rakipten birini seç. Hepsi gerçek lig sıralamandan bağımsızdır.</p>'+
 '<div class="dm-lig-duel-games dm-virtual-rivals">'+bots.sort((a,b)=>Number(a.id.slice(8))-Number(b.id.slice(8))).map(p=>
 '<button type="button" data-bot-select="'+esc(p.id)+'">'+virtualMemberAvatar(p,56)+'<b>'+esc(p.name)+'</b><small>Sanal rakip</small></button>').join('')+'</div>');
 m.querySelectorAll('[data-bot-select]').forEach(b=>b.onclick=()=>{const p=bots.find(x=>x.id===b.dataset.botSelect);if(p)void openVirtualDirect(p);});
}
function openDuelChooser(){
 const m=duelModal('<div class="dm-lig-duel-hero"><img src="friends-assets/papi-fencer.webp" class="dm-lig-duel-papi" alt="Papi"><h2>Düello</h2><p>Çevrimiçi biriyle canlı kapış ya da Papi rakipleriyle pratik yap.</p></div>'+
 duelButton('Canlı Düello','secondary')+duelButton('Papi Sanal Rakipleriyle Oyna','primary')+
 '<p class="dm-lig-duel-message" aria-live="polite">Papi ile ilk 2 düello ücretsiz.</p>');
 m.querySelector('.dm-lig-duel-secondary').onclick=openRealDuel;
 m.querySelector('.dm-lig-duel-primary').onclick=()=>void openVirtualSelection();
}
async function beginNativeVirtualDuel(bot,key){
 if(duelBusy)return;
 const config=nativeGameConfig[key];if(!config)return duelMessage('Bu oyun henüz düelloya uygun değil.');
 duelBusy=true;
 try{
  duelMessage('Gerçek oyun açılıyor…');
  const d=await duelRequest('dm_virtual_duel_native_start',{p_bot:Number(bot.id.replace('virtual-','')),p_game:key});
  if(d.paywall)return showDuelPlans(d.message);
  if(!d.ok)throw Error(d.message||'Düello başlatılamadı.');
  const activeBot=states.weekly.visualRows.find(p=>p.id==='virtual-'+d.botId)||bot;
  const actualGame=d.game||key,actualConfig=nativeGameConfig[actualGame];
  if(!actualConfig)throw Error('Yarım kalan düellonun oyunu bulunamadı.');
  nativeDuel={owner:who(),bot:activeBot,runId:d.runId,game:actualGame,difficulty:d.difficulty,config:actualConfig,playAt:Date.now(),started:false,finished:false};
  closeDuelModal();stopNativeHud();
  const opener=window[nativeDuel.config.opener];
  if(typeof opener!=='function')throw Error('Bu oyun henüz yüklenemedi.');
  await Promise.resolve(opener());
  nativeDuel.playAt=Date.now();
  nativeTicker=setInterval(nativeHudTick,500);
  nativeHudTick();
 }catch(e){
  stopNativeHud();nativeDuel=null;
  window.yoToast?.(e.message||'Oyun açılamadı.');duelMessage(e.message);
 }finally{duelBusy=false;}
}
document.addEventListener('dm:reward-result',async event=>{
 const d=nativeDuel,proof=event.detail;
 if(!d||d.finished||!proof?.ok||proof.game!==d.config.score||!proof.runId||d.owner!==who()||!d.started)return;
 d.finished=true;stopNativeHud();
 try{
  const result=await duelRequest('dm_virtual_duel_native_complete',{p_duel:d.runId,p_native_run:String(proof.runId)});
  if(!result.ok){d.finished=false;window.yoToast?.(result.message||'Düello sonucu doğrulanamadı.');return;}
  nativeDuel=null;
  if(result.yo){document.dispatchEvent(new Event('dm:state'));window.dmProgression?.refresh?.(true);}
  const m=duelModal('<div class="dm-lig-duel-hero">'+virtualMemberAvatar(d.bot,80)+'<h2>'+(result.won?'Papi\'yi yendin!':'Papi bu kez kazandı!')+'</h2>'+
  '<p>Gerçek oyundaki doğrulanmış performansına göre sonuçlandı.</p></div>'+
  '<div class="dm-lig-duel-rewards"><b>+'+fmt(result.xp||0)+' XP</b><b>+'+fmt(result.gold||0)+' altın</b></div>'+
  '<p>Sanal rakipler gerçek lig sıralamanı etkilemez.</p>'+duelButton('Tamam','primary'));
  m.querySelector('.dm-lig-duel-primary').onclick=closeDuelModal;
 }catch(e){d.finished=false;window.yoToast?.(e.message||'Düello sonucu alınamadı.');}
});

function weeklyPreview(){
 reset();
 const state=states.weekly,me=(state.visualRows.length?state.visualRows:state.rows).find(p=>norm(p.name)===norm(who()));
 const code=me?.league||'yerel';
 const rows=(state.visualRows.length?state.visualRows:state.rows).filter(p=>p.league===code).sort((a,b)=>(a.displayRank??a.rank)-(b.displayRank??b.rank));
 return {title:leagues[code]?.name||leagues.yerel.name,me,top:rows.slice(0,3),rows,
  loaded:state.loaded,error:state.error};
}
function render(open=false){reset();if(mode==='alltime'&&accessLevel()<15)mode='weekly';
 const state=states[mode],me=(mode==='weekly'&&state.visualRows.length?state.visualRows:state.rows).find(p=>norm(p.name)===norm(who()));
 let code=selected||me?.league||'yerel';if(!leagues[code]||accessLevel()<leagues[code].level)code='yerel';
 const rows=mode==='alltime'?state.rows:[...(state.visualRows.length?state.visualRows:state.rows)].filter(p=>p.league===code).sort((a,b)=>(a.displayRank??a.rank)-(b.displayRank??b.rank));
 const title=mode==='alltime'?'Efsaneler Ligi':leagues[code].name;
 if (open) {
  return '<section class="dm-lig dm-open-ranking" aria-label="'+title+'">'
   +openRankingFilters(mode,code,accessLevel())+openRankingContent(rows,state,me)
   +(state.error&&state.loaded?'<p class="dm-lig-message" role="status">Son sıralama gösteriliyor. <button type="button" data-lig-retry>Yenile</button></p>':'')+'</section>';
 }
 const tabs='<nav class="dm-lig-period" aria-label="Sıralama dönemi"><button type="button" data-lig-mode="weekly" aria-pressed="'+(mode==='weekly')+'">Haftalık</button><button type="button" data-lig-mode="alltime" aria-pressed="'+(mode==='alltime')+'" aria-disabled="'+(accessLevel()<15)+'" data-dm-league-level="15">'+(accessLevel()<15?'🔒 ':'')+'Tüm Zamanlar'+(accessLevel()<15?'<small>15. seviye</small>':'')+'</button></nav>';
 const choices=mode==='weekly'?'<nav class="dm-lig-choices" aria-label="Haftalık ligler">'+Object.entries(leagues).reverse().map(([k,l])=>'<button type="button" data-lig-code="'+k+'" data-dm-league-level="'+l.level+'" aria-disabled="'+(accessLevel()<l.level)+'" aria-pressed="'+(k===code)+'">'+l.icon+' '+l.short+(accessLevel()<l.level?'<small>🔒 '+l.level+'. seviye</small>':'')+'</button>').join('')+'</nav>':'';
 let content='';
 if(!state.loaded&&state.busy)content='<p class="dm-lig-message" role="status">Sıralama yükleniyor…</p>';
 else if(state.error&&!state.loaded)content='<p class="dm-lig-message" role="alert">Sıralama yüklenemedi. <button type="button" data-lig-retry>Yeniden dene</button></p>';
 else if(mode==='weekly'){
  // [18 Kas 2026] Haftalık ligde XP kazanan herkes açıkça listelenir ("Diğerlerini göster" yok);
  // bu hafta henüz XP kazanmamış olanlar bulanık görünür.
  const earned=rows.filter(p=>Number(p.xp)>0),idle=rows.filter(p=>!(Number(p.xp)>0));
  content=journey(state.rows,me)+(rows.length?(earned.length?podium(earned,false)+'<div class="dm-lig-list">'+earned.slice(3).map(p=>row(p)).join('')+'</div>':'<p class="dm-lig-message">Bu hafta henüz XP kazanan yok. İlk sen ol!</p>')
   +(idle.length?'<div class="dm-lig-idle"><div class="dm-lig-list dm-lig-blurred" aria-hidden="true" inert>'+idle.map(p=>row(p)).join('')+'</div></div>':'')
   :'<p class="dm-lig-message">Bu ligde henüz öğrenci yok.</p>');
 }
 else content=(rows.length?podium(rows,true)+'<div class="dm-lig-list">'+rows.slice(3,limit).map(p=>row(p)).join('')+'</div>'+(rows.length>limit?'<button type="button" class="dm-lig-more" data-lig-more>Diğer öğrencileri göster</button>':''):'<p class="dm-lig-message">15. seviyeye ulaşan öğrenciler burada sıralanacak.</p>');
 return '<section class="dm-lig dm-lig-'+mode+'" aria-label="'+title+'"><header class="dm-lig-header"><button type="button" data-lig-back aria-label="Arkadaşlara dön">‹</button><h2>'+title+'</h2><img src="friends-assets/papi-league.png" alt="" width="54" height="54"></header><div class="dm-lig-caption"><span>'+(mode==='alltime'?'Toplam XP · Her zaman güncel':'Haftalık yarışma XP’si')+'</span><small>'+(mode==='alltime'?'ⓘ Haftalık sıfırlanmaz':'ⓘ Her pazartesi yeni hafta')+'</small></div>'+tabs+choices+content+(state.error&&state.loaded?'<p role="status" class="dm-lig-message">Güncelleme alınamadı. Son sıralama gösteriliyor. <button type="button" data-lig-retry>Yenile</button></p>':'')+(me?'<aside class="dm-lig-my-place" aria-label="Senin sıralaman">'+row(me,true)+'</aside>':'')+(mode==='weekly'?leagueRules:'<p class="dm-lig-footnote">15. seviyeden itibaren · Güncel toplam XP · Haftalık sıfırlanmaz</p>')+'</section>';
}
/* Rank rise: a local, week/account-scoped presentation only. No league or XP writes. */
const rankRiseKey='dm.league.rank-rise.v1:';
let pendingRise=null,lastRise=null,riseTimer=null,riseRankTimer=null;
const riseMotionMs=4600,riseNoticeMs=6000;
const weekStamp=()=>{const d=new Date(Date.now()+10800000);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);};
const riseStoreKey=(account,league)=>rankRiseKey+encodeURIComponent(norm(account))+':'+league+':'+weekStamp();
function captureRankRise(account){
 const view=states.weekly.visualRows.length?states.weekly.visualRows:states.weekly.rows;
 const me=view.find(p=>!p.is_virtual&&norm(p.name)===norm(account));
 if(!me||!leagues[me.league])return;
 const rank=Number(me.displayRank??me.rank);
 if(!Number.isInteger(rank)||rank<1)return;
 const key=riseStoreKey(account,me.league);
 let previous=null;
 try{previous=JSON.parse(localStorage.getItem(key)||'null');}catch{}
 if(previous&&Number.isInteger(previous.rank)&&previous.rank>rank){
  pendingRise={from:previous.rank,to:rank,league:me.league,account:norm(account),week:weekStamp()};
 }
 try{localStorage.setItem(key,JSON.stringify({rank,at:Date.now()}));}catch{}
}
function clearRise(){
 if(!window.document)return;
 if(riseTimer){clearTimeout(riseTimer);riseTimer=null;}
 if(riseRankTimer){clearTimeout(riseRankTimer);riseRankTimer=null;}
 document.getElementById('dmLeagueRiseFloat')?.remove();
 document.getElementById('dmLeagueRiseBadge')?.remove();
 root.querySelectorAll('.dm-league-rise-highlight').forEach(el=>el.classList.remove('dm-league-rise-highlight'));
}
function showRankRise(change){
 if(!onScreen()||mode!=='weekly'||document.hidden||norm(who())!==change.account||weekStamp()!==change.week||!states.weekly.loaded||selected&&selected!==change.league)return false;
 const me=(states.weekly.visualRows.length?states.weekly.visualRows:states.weekly.rows).find(p=>!p.is_virtual&&norm(p.name)===change.account);
 if(!me||me.league!==change.league||Number(me.displayRank??me.rank)!==change.to)return false;
 const source=root.querySelector('.dm-lig-my-place .dm-lig-self');
 if(!source)return false;
 clearRise();
 const rect=source.getBoundingClientRect();
 if(rect.width<20||rect.height<20)return false;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const match=[...root.querySelectorAll('.dm-lig-list .dm-lig-row, .dm-lig-podium :is(.dm-lig-place,.dm-open-place)')]
  .find(el=>norm(el.dataset.ligPerson)===change.account);
 const destination=match?.getBoundingClientRect();
 // Keep the row visible above mobile navigation, even when the real self row is below the fold.
 const startTop=Math.max(140,Math.min(rect.top,innerHeight-rect.height-160));
 const fallback=Math.max(120,startTop-Math.min(220,innerHeight*.28));
 const target=destination&&destination.height&&destination.top>=120&&destination.bottom<=innerHeight-160&&destination.top<startTop-40?destination.top:fallback;
 const badge=document.createElement('div');
 badge.id='dmLeagueRiseBadge';badge.className='dm-league-rise-badge';
 badge.setAttribute('role','status');badge.textContent='↗ Yükseldin! '+change.from+'. sıradan '+change.to+'. sıraya';
 document.body.append(badge);
 if(!reduced&&typeof source.animate==='function'){
  const ghost=source.cloneNode(true);ghost.id='dmLeagueRiseFloat';ghost.classList.add('dm-league-rise-float');
  ghost.removeAttribute('data-lig-person');ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
  Object.assign(ghost.style,{left:rect.left+'px',top:startTop+'px',width:rect.width+'px',height:rect.height+'px',pointerEvents:'none'});
  const rank=ghost.querySelector('.dm-lig-rank');
  const detail=ghost.querySelector('.dm-lig-person small');
  if(rank)rank.textContent=String(change.from);
  if(detail){detail.classList.add('dm-league-rise-detail');detail.textContent=change.from+'. sıra → '+change.to+'. sıra · ↑ '+(change.from-change.to)+' basamak';}
  document.body.append(ghost);
  // Read the old position, follow the climb, then hold the new position before fading.
  try{ghost.animate([
   {offset:0,transform:'translateY(0) scale(1)',opacity:1},
   {offset:.18,transform:'translateY(0) scale(1.03)',opacity:1},
   {offset:.72,transform:'translateY('+(target-startTop)+'px) scale(1.03)',opacity:1},
   {offset:.92,transform:'translateY('+(target-startTop)+'px) scale(1.03)',opacity:1},
   {offset:1,transform:'translateY('+(target-startTop)+'px) scale(1.03)',opacity:0}
  ],{duration:riseMotionMs,easing:'ease-in-out',fill:'forwards'});
   riseRankTimer=setTimeout(()=>{if(rank&&ghost.isConnected)rank.textContent=String(change.to);riseRankTimer=null;},riseMotionMs*.72);
  }catch{ghost.remove();}
 }
 source.classList.add('dm-league-rise-highlight');
 riseTimer=setTimeout(()=>{clearRise();source.classList.remove('dm-league-rise-highlight');},riseNoticeMs);
 lastRise=change;return true;
}
function animatePendingRise(){if(pendingRise&&showRankRise(pendingRise))pendingRise=null;}
function draw(){
 if(!onScreen()){clearRise();return;}
 const old=root.querySelector('.dm-lig');
 if(old){
  const active=document.activeElement;
  const control=active?.closest('.dm-open-ranking :is([data-lig-mode],[data-lig-code])');
  const selector=active?.closest('.dm-open-my-place .dm-lig-self')?'.dm-open-my-place .dm-lig-self'
   :control?.dataset.ligMode?'[data-lig-mode="'+control.dataset.ligMode+'"]'
   :control?.dataset.ligCode?'[data-lig-code="'+control.dataset.ligCode+'"]':'';
  old.outerHTML=render(Boolean(old.classList?.contains('dm-open-ranking')));
  if(selector)root.querySelector('.dm-open-ranking '+selector)?.focus({preventScroll:true});
 }
 if(pendingRise)requestAnimationFrame(animatePendingRise);
}
async function load(force=false,scope=mode){reset();const state=states[scope];if(state.busy||!force&&Date.now()-state.at<60000)return;
 if(scope==='alltime'&&accessLevel()<15)return;const ticket=epoch,account=who();state.busy=true;state.error='';draw();
 try{const result=await fetch(apiURL,{method:'POST',body:JSON.stringify({islem:'seviyeLigListesi',kapsam:scope,ogrenci:account,t:localStorage.getItem('ing_token')||'',...(force?{_:Date.now()}:{})})});const d=await result.json();
  if(!result.ok||d.ok===false||!Array.isArray(d.liste)||scope==='alltime'&&d.kapsam!=='alltime')throw Error('Lig verisi alınamadı.');
  if(account!==who()||ticket!==epoch)return;
  state.rows=d.liste;state.visualRows=[];state.loaded=true;state.at=Date.now();
  swrWrite(account,scope,d.liste,[]);
  // Publish the ranking as soon as it arrives. Practice rivals enrich it afterwards.
  draw();
  if(scope==='weekly'){
   root.dispatchEvent(new Event('dm:weekly-league'));
   const visualRows=await dmVirtualLeagueRows(d.liste);
   if(account!==who()||ticket!==epoch)return;
   state.visualRows=visualRows;
   swrWrite(account,scope,d.liste,visualRows);
   captureRankRise(account);
  }
 }catch(e){if(account===who()&&ticket===epoch)state.error=String(e.message||'Güncellenemedi');}
 finally{if(account===who()&&ticket===epoch){state.busy=false;draw();if(scope==='weekly')root.dispatchEvent(new Event('dm:weekly-league'));}}
}
window.maLigHtml=function(open=false){reset();if(!states[mode].busy&&Date.now()-states[mode].at>=60000)queueMicrotask(()=>{if(onScreen())load();});if(pendingRise)requestAnimationFrame(animatePendingRise);return render(open===true);};
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-lig-mode],[data-lig-code],[data-lig-person],[data-lig-back],[data-lig-more],[data-lig-retry],[data-lig-find]');if(!b)return;
 if(b.hasAttribute('data-lig-find')){
  const place=root.querySelector('.dm-open-my-place .dm-lig-self');
  if(!place){window.yoToast?.('Sıralaman henüz görünmüyor.');return;}
  place.scrollIntoView({block:'nearest'});place.focus({preventScroll:true});return;
 }
 if(b.hasAttribute('data-lig-back'))return window.maSekmeSec?.('hub');
 if(b.hasAttribute('data-lig-person')){if(b.closest('.dm-lig-my-place')&&lastRise&&lastRise.account===norm(who())&&lastRise.week===weekStamp()){if(showRankRise(lastRise))return;}if(b.hasAttribute('data-virtual-rival')){const bot=states.weekly.visualRows.find(p=>p.is_virtual&&p.name===b.dataset.ligPerson);if(bot)void openVirtualDirect(bot);return;}return window.maAkisKisiAc?.(b.dataset.ligPerson);}
 if(b.hasAttribute('data-lig-mode')){if(b.dataset.ligMode==='alltime'&&accessLevel()<15){window.yoToast?.('🔒 Efsaneler Ligi 15. seviyede açılır.');return;}clearRise();showRankingAll=false;mode=b.dataset.ligMode;limit=30;draw();void load();return;}
 if(b.hasAttribute('data-lig-code')){const k=b.dataset.ligCode;if(accessLevel()<leagues[k].level)return;clearRise();showRankingAll=false;const reload=mode!=='weekly';mode='weekly';selected=k;limit=30;draw();if(reload)void load();return;}
 if(b.hasAttribute('data-lig-more')){
  if(b.closest('.dm-open-ranking')){
   showRankingAll=true;draw();
   root.querySelector('.dm-open-ranking .dm-lig-list .dm-lig-row:nth-child(5)')?.focus({preventScroll:true});
  }else{limit+=30;draw();}
  return;
 }
 if(b.hasAttribute('data-lig-retry'))void load(true);
});
document.addEventListener('dm:login',()=>{clearRise();pendingRise=null;lastRise=null;owner='';reset();});
document.addEventListener('dm:logout',()=>{swrPurge();clearRise();pendingRise=null;lastRise=null;owner='';states={weekly:empty(),alltime:empty()};});
hydrateFromSwr(owner);
document.addEventListener('dm:progression-status',()=>{if(onScreen())draw();});
document.addEventListener('dm:state',()=>{for(const state of Object.values(states))state.at=0;if(onScreen())void load();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearRise();else if(onScreen()){animatePendingRise();void load();}});
if(typeof MutationObserver==='function')new MutationObserver(()=>{if(!onScreen())clearRise();}).observe(root,{attributes:true,attributeFilter:['class'],childList:true});
setInterval(()=>{if(!document.hidden&&onScreen())void load();},180000); // [Kota] 1 dk -> 3 dk
async function activeStudents(max=30){
 reset();
 if(!states.weekly.loaded||Date.now()-states.weekly.at>=120000)await load(false,'weekly');
 const real=(states.weekly.rows||[]).filter(p=>!p.is_virtual&&p.name&&Number(p.xp)>0);
 return real.slice(0,max).map(p=>({name:p.name,xp:Number(p.xp)||0,league:leagues[p.league]?.short||leagues.yerel.short,tier:p.membership_tier||'free'}));
}
async function openVirtualById(id){const find=()=>states.weekly.visualRows.find(p=>p.is_virtual&&String(p.bot_id??p.id).replace(/^(?:bot|virtual)[-_:]/,'')===String(id));let bot=find();if(!bot){await load(true,'weekly');bot=find();}if(bot)return openVirtualDirect(bot);return openDuelChooser();}
window.dmLeagueUI={rankingIcon,embedded:()=>window.maLigHtml(true),setPeriod:period=>{reset();mode=period;selected=null;showRankingAll=false;limit=30;},activeStudents,openVirtualById,refresh:()=>load(true),render,weeklyPreview,openVirtualDirect,openVirtualSelection,openDuelChooser,virtualAvatar,virtualTier,virtualMemberAvatar,refreshWeekly:()=>load(false,'weekly'),openWeekly:()=>{mode='weekly';selected=null;limit=30;window.maSekmeSec?.('lig');}};
})();
