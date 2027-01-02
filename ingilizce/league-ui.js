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
const rankingPreviewSize=8;
let mode='alltime',selected=null,limit=30,epoch=0,owner=who();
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
   states[scope].visualRows=scope==='weekly'&&Array.isArray(cached.visualRows)?rankWeeklyDisplay(cached.visualRows):[];
   states[scope].loaded=true;
   states[scope].at=0; // Keep at=0 so background revalidation runs immediately
  }
 }
}
function reset(){if(owner===who())return;owner=who();epoch++;showRankingAll=false;mode='alltime';selected=null;limit=30;states={weekly:empty(),alltime:empty()};hydrateFromSwr(owner);}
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
const avatarAttrs=(name,tier)=>window.dmMemberAvatar?.attrs(name,tier)||'';
const memberLabel=(player)=>window.dmMemberAvatar?.label(player.name,player.is_virtual?virtualTier(player):player.membership_tier)||'';
// Cosmetic tiers for virtual rivals only: stable across weeks, no entitlements or XP changes.
function virtualTier(bot){const id=Number(bot?.bot_id||String(bot?.id||'').replace('virtual-',''));return Number.isInteger(id)&&id>=1&&id<=10?(id%2?'pro':'premium_pro'):'free';}
function virtualMemberAvatar(bot,size=44,kind='modal'){
 const tier=virtualTier(bot),cls=kind==='friends'?'fr-avatar fr-papi-leader':kind==='league'?'dm-lig-avatar dm-lig-papi':'dm-virtual-member-avatar';
 return '<span class="'+cls+'" '+avatarAttrs('',tier)+' style="--size:'+size+'px;--avatar-size:'+size+'px;--virtual-member-size:'+size+'px">'+virtualAvatar(bot,size)+'</span>';
}
function avatar(name,size=38,virtual=false,tier,papi){if(virtual)return virtualMemberAvatar(typeof virtual==='object'?virtual:{name,id:'virtual-1'},size,'league');let html='';try{html=(norm(name)===norm(who()) ? '' : window.dmPapiProfile?.markup(papi,size))||window.karakterSvg?.(name,size)||'';}catch{}
 if(!html)html=(window.dmStarterAvatar?.(name,size)||'<img class="dm-papi-avatar" src="avatar-assets/papi/free-1.webp" alt="">');
 return '<span class="dm-lig-avatar" '+avatarAttrs(name,tier)+' style="--size:'+size+'px">'+html+'</span>';
}
function row(p){return '<button type="button" class="dm-lig-row'+(p.is_virtual?' dm-lig-virtual':'')+'" data-lig-person="'+esc(p.name)+'" data-r66-rank="'+fmt(p.displayRank??p.rank)+'" data-r66-xp="'+fmt(p.xp)+'"'+(p.is_virtual?' data-virtual-rival="true"':'')+'><span class="dm-lig-rank">'+fmt(p.displayRank??p.rank)+'</span>'+avatar(p.name,38,p.is_virtual?p:false,p.membership_tier,p.papi)+'<span class="dm-lig-person"><b>'+esc(p.name)+'</b>'+memberLabel(p)+(p.is_virtual?'<small class="dm-lig-virtual-label">Sanal Rakip</small>':'')+'</span><strong>'+fmt(p.xp)+' XP</strong>'+'</button>';}
function podium(rows,large){const top=rows.slice(0,3);return '<div class="dm-lig-podium '+(large?'dm-lig-podium-large':'dm-lig-podium-cards')+'">'+(large?[1,0,2]:[0,1,2]).map(i=>{
 const p=top[i];if(!p)return '<div class="dm-lig-podium-empty" aria-hidden="true"></div>';
 return '<button type="button" class="dm-lig-place dm-lig-place-'+(i+1)+(p.is_virtual?' dm-lig-virtual':'')+'" data-lig-person="'+esc(p.name)+'"'+(p.is_virtual?' data-virtual-rival="true"':'')+' aria-label="'+(i+1)+'. '+esc(p.name)+', '+fmt(p.xp)+' XP">'+(!large?'<span class="dm-lig-medal">'+['👑','🥈','🥉'][i]+'</span>':'')+avatar(p.name,large?128:60,p.is_virtual?p:false,p.membership_tier,p.papi)+(large?'<span class="dm-lig-step"><b>'+ (i+1)+'</b></span>':'')+'<span class="dm-lig-winner"><b>'+esc(p.name)+'</b>'+memberLabel(p)+'<strong>'+fmt(p.xp)+' XP</strong>'+(p.is_virtual?'<small class="dm-lig-virtual-label">Sanal Rakip</small>':'')+'</span></button>';
}).join('')+'</div>';}
const leagueRules = '<details class="dm-lig-rules"><summary>Lig kuralları ve haftalık ödüller</summary><p>Yerel Lig 5. seviyede açılır. Süper Lig için 10. seviye ve haftalık 750 yarışma XP’si; Şampiyonlar Ligi için 15. seviye ve haftalık 1800 yarışma XP’si gerekir. Joker ve günlük çarpanlar yarışma XP’sine eklenmez. Katılım her hafta yeniden değerlendirilir.</p><p>Şampiyonlar Ligi birincisine mevcut altın ödülüne ek olarak pazartesi 00.01’den salı 00.01’e kadar Premium Pro hediye edilir. İlk 10 altın ödülleri: 500, 350, 250, 180, 140, 110, 90, 75, 60, 50. Süper Lig ilk iki: 30 ve 20 altın. Yerel Lig: katılım rozeti. Sonuçlar her hafta pazartesi 00.01’de yenilenir; ödül ilk girişte bir kez eklenir.</p></details>';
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
  return '<button type="button" class="'+rankClass+'" data-lig-person="'+esc(player.name)+'" data-r66-rank="'+fmt(player.displayRank??player.rank)+'" data-r66-xp="'+fmt(player.xp)+'"'
   +(player.is_virtual?' data-virtual-rival="true"':'')
   +' aria-label="'+(i+1)+'. '+esc(player.name)+', '+fmt(player.xp)+' XP">'
   +(i===0?rankingIcon('sampiyon','dm-open-crown'):'')
   +avatar(player.name,i===0?87:69,player.is_virtual?player:false,player.membership_tier,player.papi)
   +'<span class="dm-open-name">'+esc(player.name)+'</span>'+memberLabel(player)+'<strong class="dm-open-xp">'+fmt(player.xp)+' XP</strong>'+step+'</button>';
 });
 return '<div class="dm-lig-podium dm-open-podium">'+names.join('')+'</div>';
}

function openRankingFilters(period, code, level) {
 const weekly=period==='weekly';
 const periods='<nav class="dm-open-period" aria-label="Sıralama dönemi">'
  +'<button type="button" data-lig-mode="alltime" aria-pressed="'+!weekly+'">'+rankingIcon('calendar')+'<span>Tüm Zamanlar</span></button>'
  +'<button type="button" data-lig-mode="weekly" aria-pressed="'+weekly+'">'+rankingIcon('calendar')+'<span>Haftalık</span></button></nav>';
 if(!weekly)return periods;
 const leaguesHtml=Object.entries(leagues).reverse().map(([key, league]) =>
  '<button type="button" data-lig-code="'+key+'" data-dm-league-level="'+league.level+'" aria-disabled="'+(level<league.level)+'" aria-pressed="'+(key===code)+'" aria-label="'+league.name+(level<league.level?' · '+league.level+'. seviyede açılır':'')+'">'+rankingIcon(key)+'<span>'+league.short+'</span>'+(level<league.level?'<small aria-hidden="true">🔒</small>':'')+'</button>').join('');
 return periods+'<nav class="dm-open-filters" aria-label="Haftalık ligler">'+leaguesHtml+'</nav>';
}

// Ranking presentation only: the existing server rows, eligibility and award handlers remain authoritative.
const rankPapi='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGNsYXNzPSJwaS1zdmciIHZpZXdCb3g9IjAgMCA0MDAgNDQwIiBhcmlhLWhpZGRlbj0idHJ1ZSI+PGRlZnM+PHJhZGlhbEdyYWRpZW50IGlkPSJwaWIiIGN4PSIzOCUiIGN5PSIyOCUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNUZFM0Q1Ii8+PHN0b3Agb2Zmc2V0PSIuNTUiIHN0b3AtY29sb3I9IiMyMkJGQjIiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMxMjhFOEYiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0icGl3IiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMURBRkE2Ii8+PHN0b3Agb2Zmc2V0PSIuNyIgc3RvcC1jb2xvcj0iIzE2ODhBMyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzZBNDdFOCIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJwaWMiIHgxPSIwIiB5MT0iMSIgeDI9IjAiIHkyPSIwIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM1QjMzRDYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNBNDdDRkYiLz48L2xpbmVhckdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0icGlrIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjRkZDMTREIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRkY4QTFDIi8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InBpZyIgY3g9IjUwJSIgY3k9IjMwJSIgcj0iNzUlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNENEZGRjYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM4RkU4REEiLz48L3JhZGlhbEdyYWRpZW50PjxjbGlwUGF0aCBpZD0icGlMIj48ZWxsaXBzZSBjeD0iMTY4IiBjeT0iMTg2IiByeD0iMjUiIHJ5PSIyOCIvPjwvY2xpcFBhdGg+PGNsaXBQYXRoIGlkPSJwaVIiPjxlbGxpcHNlIGN4PSIyMzIiIGN5PSIxODYiIHJ4PSIyNSIgcnk9IjI4Ii8+PC9jbGlwUGF0aD48L2RlZnM+PGVsbGlwc2UgY2xhc3M9InAtc2hhZG93IiBjeD0iMjAwIiBjeT0iMzcyIiByeD0iNzgiIHJ5PSIxMSIgZmlsbD0iIzFCMUYzQiIgb3BhY2l0eT0iLjEyIi8+PGcgY2xhc3M9InAtcm9vdCI+PGcgY2xhc3M9InAtdGlsdCI+PGcgc3Ryb2tlPSIjRkY5RjFDIiBzdHJva2Utd2lkdGg9IjgiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSI+PHBhdGggZD0iTTE3NiAzNDUgbC0xMCAxOSBNMTc2IDM0NSBsMCAyMSBNMTc2IDM0NSBsMTAgMTkiLz48cGF0aCBkPSJNMjI0IDM0NSBsLTEwIDE5IE0yMjQgMzQ1IGwwIDIxIE0yMjQgMzQ1IGwxMCAxOSIvPjwvZz48cGF0aCBkPSJNMjMyIDMxOCBDIDI2MiAzMzAsIDI4MiAzNTIsIDI4NiAzNzIgQyAyNjYgMzY4LCAyNDYgMzUyLCAyMjggMzM0IFoiIGZpbGw9IiM2QTQ3RTgiLz48cGF0aCBkPSJNMjIyIDMyNCBDIDI0NiAzNDIsIDI1OCAzNjQsIDI1OCAzODQgQyAyNDAgMzc0LCAyMjYgMzU2LCAyMTQgMzM2IFoiIGZpbGw9IiMxNjg4QTMiLz48ZyBjbGFzcz0icC1ib2R5Ij48ZyBjbGFzcz0icC1jcmVzdCI+PGcgY2xhc3M9InAtY3Jlc3RJbiI+PHBhdGggZD0iTTE4NiAxMjQgQyAxNjggMTA0LCAxNTYgODQsIDE1NCA2NCBDIDE3MiA3MiwgMTkwIDk0LCAxOTggMTIwIFoiIGZpbGw9IiM2MjM2RDkiLz48cGF0aCBkPSJNMjE0IDEyMCBDIDIyNiA5OCwgMjQwIDg0LCAyNTQgNzYgQyAyNTAgOTYsIDIzNiAxMTQsIDIyMCAxMjYgWiIgZmlsbD0iIzYyMzZEOSIvPjxwYXRoIGQ9Ik0xOTAgMTI0IEMgMTgyIDkyLCAxOTAgNTgsIDIwNiAzOCBDIDIxNiA2NCwgMjE2IDk4LCAyMTAgMTI0IFoiIGZpbGw9InVybCgjcGljKSIvPjxwYXRoIGQ9Ik0yMDMgNTIgQyAxOTggNzIsIDE5OCA5MiwgMjAxIDExMCIgc3Ryb2tlPSIjQzlCM0ZGIiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iLjciLz48L2c+PC9nPjxwYXRoIGQ9Ik0yMDAgMTEwIEMgMjY0IDExMCwgMjk0IDE1MCwgMjk0IDIxMCBMIDI5MiAyNzIgQyAyOTAgMzIyLCAyNTQgMzQ4LCAyMDAgMzQ4IEMgMTQ2IDM0OCwgMTEwIDMyMiwgMTA4IDI3MiBMIDEwNiAyMTAgQyAxMDYgMTUwLCAxMzYgMTEwLCAyMDAgMTEwIFoiIGZpbGw9InVybCgjcGliKSIvPjxwYXRoIGQ9Ik0yMDAgMjM2IEMgMjQyIDIzNiwgMjY0IDI2OCwgMjYwIDMwMiBDIDI1NiAzMzIsIDIzMiAzNDQsIDIwMCAzNDQgQyAxNjggMzQ0LCAxNDQgMzMyLCAxNDAgMzAyIEMgMTM2IDI2OCwgMTU4IDIzNiwgMjAwIDIzNiBaIiBmaWxsPSJ1cmwoI3BpZykiLz48cGF0aCBkPSJNMTcyIDI3NiBxMTAgOCAyMCAwIE0yMDggMjc2IHExMCA4IDIwIDAgTTE4OCAzMDAgcTEyIDkgMjQgMCBNMTY0IDMwNCBxOCA3IDE2IDAgTTIyMCAzMDQgcTggNyAxNiAwIiBzdHJva2U9IiM1RkNGQzAiIHN0cm9rZS13aWR0aD0iMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBvcGFjaXR5PSIuNyIvPjxlbGxpcHNlIGN4PSIyMDAiIGN5PSIxOTAiIHJ4PSI4MiIgcnk9IjUwIiBmaWxsPSIjQzlGRkY0IiBvcGFjaXR5PSIuNTUiLz48cGF0aCBkPSJNMTQ2IDE0MCBDIDE2MCAxMjYsIDE3OCAxMjAsIDE5NCAxMjAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiIG9wYWNpdHk9Ii40NSIvPjxnIGNsYXNzPSJwLWV5ZU9wZW4iPjxlbGxpcHNlIGN4PSIxNjgiIGN5PSIxODYiIHJ4PSIyNSIgcnk9IjI4IiBmaWxsPSIjZmZmIi8+PGcgY2xhc3M9InAtcHVwaWwiPjxjaXJjbGUgY3g9IjE3MSIgY3k9IjE5MCIgcj0iMTMiIGZpbGw9IiMxQjFGM0IiLz48Y2lyY2xlIGN4PSIxNzYiIGN5PSIxODQiIHI9IjQuOCIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjE2NiIgY3k9IjE5NiIgcj0iMiIgZmlsbD0iI2ZmZiIvPjwvZz48ZyBjbGlwLXBhdGg9InVybCgjcGlMKSI+PHJlY3QgY2xhc3M9InAtbGlkIiB4PSIxNDAiIHk9IjEwMCIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU4IiBmaWxsPSIjMUZCM0E2Ii8+PC9nPjwvZz48ZyBjbGFzcz0icC1leWVPcGVuIj48ZWxsaXBzZSBjeD0iMjMyIiBjeT0iMTg2IiByeD0iMjUiIHJ5PSIyOCIgZmlsbD0iI2ZmZiIvPjxnIGNsYXNzPSJwLXB1cGlsIj48Y2lyY2xlIGN4PSIyMzUiIGN5PSIxOTAiIHI9IjEzIiBmaWxsPSIjMUIxRjNCIi8+PGNpcmNsZSBjeD0iMjQwIiBjeT0iMTg0IiByPSI0LjgiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIyMzAiIGN5PSIxOTYiIHI9IjIiIGZpbGw9IiNmZmYiLz48L2c+PGcgY2xpcC1wYXRoPSJ1cmwoI3BpUikiPjxyZWN0IGNsYXNzPSJwLWxpZCIgeD0iMjA0IiB5PSIxMDAiIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgZmlsbD0iIzFGQjNBNiIvPjwvZz48L2c+PGcgY2xhc3M9InAtZXllSGFwcHkiIHN0cm9rZT0iIzFCMUYzQiIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik0xNDggMTk2IFExNjggMTcwIDE4OCAxOTYiLz48cGF0aCBkPSJNMjEyIDE5NiBRMjMyIDE3MCAyNTIgMTk2Ii8+PC9nPjxnIGNsYXNzPSJwLWV5ZUNsb3NlZCIgc3Ryb2tlPSIjMUIxRjNCIiBzdHJva2Utd2lkdGg9IjYiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSI+PHBhdGggZD0iTTE0OCAxOTAgUTE2OCAyMDQgMTg4IDE5MCIvPjxwYXRoIGQ9Ik0yMTIgMTkwIFEyMzIgMjA0IDI1MiAxOTAiLz48L2c+PHBhdGggY2xhc3M9InAtYnJvdyBwLWJyb3dMIiBkPSJNMTQ2IDE1MiBRMTY2IDE0MSAxODYgMTQ5IiBzdHJva2U9IiM2MjM2RDkiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBmaWxsPSJub25lIi8+PHBhdGggY2xhc3M9InAtYnJvdyBwLWJyb3dSIiBkPSJNMjE0IDE0OSBRMjM0IDE0MSAyNTQgMTUyIiBzdHJva2U9IiM2MjM2RDkiIHN0cm9rZS13aWR0aD0iOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBmaWxsPSJub25lIi8+PGVsbGlwc2UgY2xhc3M9InAtY2hlZWsiIGN4PSIxMzgiIGN5PSIyMjQiIHJ4PSIxMyIgcnk9IjgiIGZpbGw9IiNGRjdBQTgiIG9wYWNpdHk9Ii40NSIvPjxlbGxpcHNlIGNsYXNzPSJwLWNoZWVrIiBjeD0iMjYyIiBjeT0iMjI0IiByeD0iMTMiIHJ5PSI4IiBmaWxsPSIjRkY3QUE4IiBvcGFjaXR5PSIuNDUiLz48ZWxsaXBzZSBjbGFzcz0icC1tb3V0aCIgY3g9IjIwMCIgY3k9IjIzNCIgcng9IjEzIiByeT0iOSIgZmlsbD0iIzdBMjM0MCIvPjxwYXRoIGNsYXNzPSJwLWphdyIgZD0iTTE4NSAyMjYgQyAxOTAgMjQ4LCAyMTAgMjQ4LCAyMTUgMjI2IEMgMjA4IDIzMiwgMTkyIDIzMiwgMTg1IDIyNiBaIiBmaWxsPSIjRTA3MzBBIi8+PHBhdGggZD0iTTE4MSAyMDcgQyAxODggMTk3LCAyMTIgMTk3LCAyMTkgMjA3IEMgMjI3IDIyMCwgMjIwIDI0MCwgMjA0IDI1MCBDIDE5OSAyNTMsIDE5NSAyNDksIDE5NyAyNDMgQyAxOTIgMjMyLCAxODMgMjIxLCAxODEgMjA3IFoiIGZpbGw9InVybCgjcGlrKSIvPjxwYXRoIGQ9Ik0xOTAgMjA2IEMgMTk2IDIwMiwgMjA2IDIwMiwgMjEwIDIwNiIgc3Ryb2tlPSIjRkZFMkE4IiBzdHJva2Utd2lkdGg9IjQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIvPjxnIGNsYXNzPSJwLWdsYXNzZXMiPjxyZWN0IHg9IjEyOCIgeT0iMTY4IiB3aWR0aD0iMTQ0IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTExIi8+PHBhdGggZD0iTTEzOCAxNzggaDU2IHYxOCBoLTggdjggaC00MCB2LTggaC04IFoiIGZpbGw9IiMxMTEiLz48cGF0aCBkPSJNMjA2IDE3OCBoNTYgdjE4IGgtOCB2OCBoLTQwIHYtOCBoLTggWiIgZmlsbD0iIzExMSIvPjxnIGZpbGw9IiNmZmYiPjxyZWN0IHg9IjE0OCIgeT0iMTgyIiB3aWR0aD0iOCIgaGVpZ2h0PSI4Ii8+PHJlY3QgeD0iMTU2IiB5PSIxOTAiIHdpZHRoPSI4IiBoZWlnaHQ9IjgiLz48cmVjdCB4PSIyMTYiIHk9IjE4MiIgd2lkdGg9IjgiIGhlaWdodD0iOCIvPjxyZWN0IHg9IjIyNCIgeT0iMTkwIiB3aWR0aD0iOCIgaGVpZ2h0PSI4Ii8+PC9nPjwvZz48L2c+PGcgY2xhc3M9InAtd2luZ0wiPjxwYXRoIGQ9Ik0xMjIgMjEwIEMgOTAgMjE0LCA3NiAyNTIsIDgyIDI4OCBDIDg2IDMwNiwgMTA2IDMwNiwgMTE0IDI5MiBDIDEyMiAyNzIsIDEyOCAyNDAsIDEyMiAyMTAgWiIgZmlsbD0idXJsKCNwaXcpIi8+PHBhdGggZD0iTTEwMCAyNTAgcTggMTAgMTggOCBNOTQgMjcyIHE4IDkgMTggNiIgc3Ryb2tlPSIjMEY3QTg2IiBzdHJva2Utd2lkdGg9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iLjYiLz48L2c+PGcgY2xhc3M9InAtd2luZ1IiPjxwYXRoIGQ9Ik0yNzggMjEwIEMgMzEwIDIxNCwgMzI0IDI1MiwgMzE4IDI4OCBDIDMxNCAzMDYsIDI5NCAzMDYsIDI4NiAyOTIgQyAyNzggMjcyLCAyNzIgMjQwLCAyNzggMjEwIFoiIGZpbGw9InVybCgjcGl3KSIvPjxwYXRoIGQ9Ik0zMDAgMjUwIHEtOCAxMCAtMTggOCBNMzA2IDI3MiBxLTggOSAtMTggNiIgc3Ryb2tlPSIjMEY3QTg2IiBzdHJva2Utd2lkdGg9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgb3BhY2l0eT0iLjYiLz48L2c+PC9nPjwvZz48ZyBjbGFzcz0icC1meCBwLXNwYXJrbGVzIiBmaWxsPSIjRkZDOTNDIj48cGF0aCBkPSJNNzAgMTIwIGw2IDE0IDE0IDYgLTE0IDYgLTYgMTQgLTYgLTE0IC0xNCAtNiAxNCAtNiBaIi8+PHBhdGggc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouMjVzIiBkPSJNMzMwIDEwMCBsNSAxMiAxMiA1IC0xMiA1IC01IDEyIC01IC0xMiAtMTIgLTUgMTIgLTUgWiIvPjxwYXRoIHN0eWxlPSJhbmltYXRpb24tZGVsYXk6LjVzIiBmaWxsPSIjQTQ3Q0ZGIiBkPSJNMzQ2IDI1MCBsNCA5IDkgNCAtOSA0IC00IDkgLTQgLTkgLTkgLTQgOSAtNCBaIi8+PHBhdGggc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouNHMiIGZpbGw9IiNBNDdDRkYiIGQ9Ik01NCAyNjAgbDQgOSA5IDQgLTkgNCAtNCA5IC00IC05IC05IC00IDkgLTQgWiIvPjwvZz48ZyBjbGFzcz0icC1meCBwLWV4Y2xhaW0iPjx0ZXh0IHg9IjMwMCIgeT0iMTEwIiBmb250LWZhbWlseT0iTnVuaXRvLHN5c3RlbS11aSxzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU4IiBmaWxsPSIjRkY2QjRBIj4hPC90ZXh0PjwvZz48cGF0aCBjbGFzcz0icC1meCBwLXRlYXIiIGQ9Ik0xNTAgMjE0IEMgMTUwIDIxNCwgMTQwIDIyOCwgMTQwIDIzNCBhMTAgMTAgMCAwIDAgMjAgMCBDIDE2MCAyMjgsIDE1MCAyMTQsIDE1MCAyMTQgWiIgZmlsbD0iIzdGRDNGRiIvPjxwYXRoIGNsYXNzPSJwLWZ4IHAtaGVhcnQiIGQ9Ik0zMzAgMTcwIGMtOCAtMTIgLTI2IC02IC0yNCA4IGMyIDEwIDE0IDE4IDI0IDI2IGMxMCAtOCAyMiAtMTYgMjQgLTI2IGMyIC0xNCAtMTYgLTIwIC0yNCAtOCBaIiBmaWxsPSIjRkY1QzhBIi8+PGcgY2xhc3M9InAtZnggcC1xdWVzdGlvbiIgZm9udC1mYW1pbHk9Ik51bml0byxzeXN0ZW0tdWksc2Fucy1zZXJpZiIgZm9udC13ZWlnaHQ9IjkwMCIgZmlsbD0iIzdDNERGRiI+PHRleHQgeD0iMjkyIiB5PSIxMTAiIGZvbnQtc2l6ZT0iNDYiPj88L3RleHQ+PHRleHQgeD0iMzIyIiB5PSI3OCIgZm9udC1zaXplPSIzMCI+PzwvdGV4dD48L2c+PGcgY2xhc3M9InAtZnggcC16enoiIGZvbnQtZmFtaWx5PSJOdW5pdG8sc3lzdGVtLXVpLHNhbnMtc2VyaWYiIGZvbnQtd2VpZ2h0PSI5MDAiIGZpbGw9IiM1QTMxQ0MiPjx0ZXh0IHg9IjI3MCIgeT0iMTIwIiBmb250LXNpemU9IjMwIj5aPC90ZXh0Pjx0ZXh0IHg9IjI3MCIgeT0iMTIwIiBmb250LXNpemU9IjI0Ij56PC90ZXh0Pjx0ZXh0IHg9IjI3MCIgeT0iMTIwIiBmb250LXNpemU9IjIwIj56PC90ZXh0PjwvZz48ZyBjbGFzcz0icC1meCBwLWNvbmZldHRpIj48cmVjdCB4PSI4MCIgeT0iNDAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNiIgcng9IjIiIGZpbGw9IiNGRkM5M0MiLz48cmVjdCB4PSIxNDAiIHk9IjIwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIyIiBmaWxsPSIjN0M0REZGIiBzdHlsZT0iYW5pbWF0aW9uLWRlbGF5Oi4zcyIvPjxyZWN0IHg9IjI1MCIgeT0iMzAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNiIgcng9IjIiIGZpbGw9IiNGRjVDOEEiIHN0eWxlPSJhbmltYXRpb24tZGVsYXk6LjZzIi8+PHJlY3QgeD0iMzIwIiB5PSI1MCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE2IiByeD0iMiIgZmlsbD0iIzJFQzRCNiIgc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouMTVzIi8+PHJlY3QgeD0iMjAwIiB5PSIxMCIgd2lkdGg9IjEwIiBoZWlnaHQ9IjE2IiByeD0iMiIgZmlsbD0iI0ZGOUYxQyIgc3R5bGU9ImFuaW1hdGlvbi1kZWxheTouOXMiLz48cmVjdCB4PSI0MCIgeT0iOTAiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxNiIgcng9IjIiIGZpbGw9IiMyRUM0QjYiIHN0eWxlPSJhbmltYXRpb24tZGVsYXk6MS4xcyIvPjxyZWN0IHg9IjM1MCIgeT0iMTEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIyIiBmaWxsPSIjRkZDOTNDIiBzdHlsZT0iYW5pbWF0aW9uLWRlbGF5Oi40NXMiLz48L2c+PHN0eWxlPi5waS1zdmcgKnt0cmFuc2Zvcm0tYm94OmZpbGwtYm94fQoucGktc3ZnIC5wLXJvb3QsLnBpLXN2ZyAucC1ib2R5LC5waS1zdmcgLnAtY3Jlc3QsLnBpLXN2ZyAucC1jcmVzdElue3RyYW5zZm9ybS1vcmlnaW46NTAlIDEwMCV9Ci5waS1zdmcgLnAtd2luZ0x7dHJhbnNmb3JtLW9yaWdpbjoxMDAlIDAlfS5waS1zdmcgLnAtd2luZ1J7dHJhbnNmb3JtLW9yaWdpbjowJSAwJX0KLnBpLXN2ZyAucC1zaGFkb3csLnBpLXN2ZyAucC1wdXBpbHt0cmFuc2Zvcm0tb3JpZ2luOjUwJSA1MCV9Ci5waS1zdmcgLnAtbW91dGh7dHJhbnNmb3JtLW9yaWdpbjo1MCUgMCU7dHJhbnNmb3JtOnNjYWxlWSgwKX0KLnBpLXN2ZyAucC1leWVDbG9zZWQsLnBpLXN2ZyAucC1nbGFzc2VzLC5waS1zdmcgLnAtZnh7b3BhY2l0eTowfQoucGktc3ZnIC5wLWV5ZUhhcHB5e29wYWNpdHk6MH0KLnBpLXN2ZyAqe2FuaW1hdGlvbi1maWxsLW1vZGU6Ym90aDthbmltYXRpb24tdGltaW5nLWZ1bmN0aW9uOmVhc2UtaW4tb3V0fQoucGktc3ZnIC5wLXJvb3R7YW5pbWF0aW9uOnBpUG9wIDMuNHMgYm90aH0KLnBpLXN2ZyAucC1zaGFkb3d7YW5pbWF0aW9uOnBpU2hhZG93IDMuNHMgYm90aH0KLnBpLXN2ZyAucC1jcmVzdElue2FuaW1hdGlvbjpwaUNyZXN0IDMuNHMgYm90aH0KLnBpLXN2ZyAucC1jcmVzdHthbmltYXRpb246cGlTd2F5IDNzIGVhc2UtaW4tb3V0IDMuNHMgaW5maW5pdGV9Ci5waS1zdmcgLnAtYm9keXthbmltYXRpb246cGlCcmVhdGhlIDMuMnMgZWFzZS1pbi1vdXQgMy40cyBpbmZpbml0ZX0KLnBpLXN2ZyAucC1wdXBpbHthbmltYXRpb246cGlMb29rIDMuNHMgYm90aH0KLnBpLXN2ZyAucC1leWVPcGVue2FuaW1hdGlvbjpwaUV5ZU9wZW4gMy40cyBib3RofQoucGktc3ZnIC5wLWV5ZUhhcHB5e2FuaW1hdGlvbjpwaUV5ZUhhcHB5IDMuNHMgYm90aH0KLnBpLXN2ZyAucC1saWR7YW5pbWF0aW9uOnBpQmxpbmsgMy40cyBib3RofQoucGktc3ZnIC5wLXdpbmdMe2FuaW1hdGlvbjpwaVdpbmdMIDMuNHMgYm90aH0KLnBpLXN2ZyAucC13aW5nUnthbmltYXRpb246cGlXaW5nUiAzLjRzIGJvdGh9Ci5waS1zdmcgLnAtamF3e2FuaW1hdGlvbjpwaUphdyAzLjRzIGJvdGh9Ci5waS1zdmcgLnAtbW91dGh7YW5pbWF0aW9uOnBpTW91dGggMy40cyBib3RofQoucGktc3ZnIC5wLWNoZWVre2FuaW1hdGlvbjpwaUNoZWVrIDMuNHMgYm90aH0KLnBpLXN2ZyAucC1zcGFya2xlc3thbmltYXRpb246cGlTcGFyayAzLjRzIGJvdGh9Ci5waS1zdmcgLnAtc3BhcmtsZXMgcGF0aHthbmltYXRpb246cGlTcGFya1BvcCAuOHMgZWFzZS1vdXQgMi4ycyAzIGJvdGh9CkBrZXlmcmFtZXMgcGlQb3B7MCV7dHJhbnNmb3JtOnNjYWxlKDApIHJvdGF0ZSgtMjVkZWcpfTE0JXt0cmFuc2Zvcm06c2NhbGUoMS4xNCwxLjA4KSByb3RhdGUoNmRlZyl9MjAle3RyYW5zZm9ybTpzY2FsZSguOTYpIHJvdGF0ZSgtMmRlZyl9MjUle3RyYW5zZm9ybTpzY2FsZSgxKSByb3RhdGUoMCl9NjQle3RyYW5zZm9ybTp0cmFuc2xhdGVZKDApfTcwJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgtMzRweCkgc2NhbGUoLjk2LDEuMDUpfTc2JXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgwKSBzY2FsZSgxLjA2LC45NCl9ODEle3RyYW5zZm9ybTp0cmFuc2xhdGVZKC0xNHB4KX04NiUsMTAwJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgwKSBzY2FsZSgxKX19CkBrZXlmcmFtZXMgcGlTaGFkb3d7MCV7dHJhbnNmb3JtOnNjYWxlKDApO29wYWNpdHk6MH0xNCUsNjQle3RyYW5zZm9ybTpzY2FsZSgxKTtvcGFjaXR5Oi4yNX03MCV7dHJhbnNmb3JtOnNjYWxlKC43KX03NiV7dHJhbnNmb3JtOnNjYWxlKDEuMDUpfTgxJXt0cmFuc2Zvcm06c2NhbGUoLjg1KX04NiUsMTAwJXt0cmFuc2Zvcm06c2NhbGUoMSk7b3BhY2l0eTouMjV9fQpAa2V5ZnJhbWVzIHBpQ3Jlc3R7MCUsMTQle3RyYW5zZm9ybTpzY2FsZSgxLC42KX0yMSV7dHJhbnNmb3JtOnNjYWxlKDEsMS4zNSl9Mjcle3RyYW5zZm9ybTpzY2FsZSgxLC45KX0zMiUsNjQle3RyYW5zZm9ybTpzY2FsZSgxLDEpfTcwJXt0cmFuc2Zvcm06c2NhbGUoMS4xMiwxLjMpfTg2JSwxMDAle3RyYW5zZm9ybTpzY2FsZSgxLjA1LDEuMSl9fQpAa2V5ZnJhbWVzIHBpU3dheXswJSwxMDAle3RyYW5zZm9ybTpyb3RhdGUoLTNkZWcpfTUwJXt0cmFuc2Zvcm06cm90YXRlKDNkZWcpfX0KQGtleWZyYW1lcyBwaUJyZWF0aGV7MCUsMTAwJXt0cmFuc2Zvcm06c2NhbGUoMSl9NTAle3RyYW5zZm9ybTpzY2FsZSgxLjAxNSwxLjAzKX19CkBrZXlmcmFtZXMgcGlMb29rezAlLDM0JXt0cmFuc2Zvcm06dHJhbnNsYXRlKDAsMCl9MzglLDQ1JXt0cmFuc2Zvcm06dHJhbnNsYXRlKC03cHgsMnB4KX00OSUsNTYle3RyYW5zZm9ybTp0cmFuc2xhdGUoN3B4LDJweCl9NjAlLDEwMCV7dHJhbnNmb3JtOnRyYW5zbGF0ZSgwLDApfX0KQGtleWZyYW1lcyBwaUV5ZU9wZW57MCUsNjQle29wYWNpdHk6MX02NiUsMTAwJXtvcGFjaXR5OjB9fQpAa2V5ZnJhbWVzIHBpRXllSGFwcHl7MCUsNjQle29wYWNpdHk6MH02NiUsMTAwJXtvcGFjaXR5OjF9fQpAa2V5ZnJhbWVzIHBpQmxpbmt7MCUsMjkle3RyYW5zZm9ybTp0cmFuc2xhdGVZKDApfTMxJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSg1OHB4KX0zMyUsMTAwJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgwKX19CkBrZXlmcmFtZXMgcGlXaW5nTHswJSw2NCV7dHJhbnNmb3JtOnJvdGF0ZSgwKX03MCV7dHJhbnNmb3JtOnJvdGF0ZSg1NWRlZyl9NzYle3RyYW5zZm9ybTpyb3RhdGUoMTVkZWcpfTgxJXt0cmFuc2Zvcm06cm90YXRlKDQ1ZGVnKX04OCUsMTAwJXt0cmFuc2Zvcm06cm90YXRlKDIwZGVnKX19CkBrZXlmcmFtZXMgcGlXaW5nUnswJSw2NCV7dHJhbnNmb3JtOnJvdGF0ZSgwKX03MCV7dHJhbnNmb3JtOnJvdGF0ZSgtNTVkZWcpfTc2JXt0cmFuc2Zvcm06cm90YXRlKC0xNWRlZyl9ODEle3RyYW5zZm9ybTpyb3RhdGUoLTQ1ZGVnKX04OCUsMTAwJXt0cmFuc2Zvcm06cm90YXRlKC0yMGRlZyl9fQpAa2V5ZnJhbWVzIHBpSmF3ezAlLDkle3RyYW5zZm9ybTp0cmFuc2xhdGVZKDApfTExJXt0cmFuc2Zvcm06dHJhbnNsYXRlWSg4cHgpfTE0JXt0cmFuc2Zvcm06dHJhbnNsYXRlWSgycHgpfTE3JXt0cmFuc2Zvcm06dHJhbnNsYXRlWSg5cHgpfTIyJSw2NCV7dHJhbnNmb3JtOnRyYW5zbGF0ZVkoMCl9NzAlLDEwMCV7dHJhbnNmb3JtOnRyYW5zbGF0ZVkoOHB4KX19CkBrZXlmcmFtZXMgcGlNb3V0aHswJSw5JXt0cmFuc2Zvcm06c2NhbGVZKDApfTExJXt0cmFuc2Zvcm06c2NhbGVZKDEpfTE0JXt0cmFuc2Zvcm06c2NhbGVZKC4yKX0xNyV7dHJhbnNmb3JtOnNjYWxlWSgxLjIpfTIyJSw2NCV7dHJhbnNmb3JtOnNjYWxlWSgwKX03MCUsMTAwJXt0cmFuc2Zvcm06c2NhbGVZKDEuMSl9fQpAa2V5ZnJhbWVzIHBpQ2hlZWt7MCUsNjQle29wYWNpdHk6LjQ1fTcwJSwxMDAle29wYWNpdHk6Ljh9fQpAa2V5ZnJhbWVzIHBpU3Bhcmt7MCUsNjUle29wYWNpdHk6MH02OCUsMTAwJXtvcGFjaXR5OjF9fQpAa2V5ZnJhbWVzIHBpU3BhcmtQb3B7MCV7dHJhbnNmb3JtOnNjYWxlKDApIHJvdGF0ZSgwKX01MCV7dHJhbnNmb3JtOnNjYWxlKDEuMikgcm90YXRlKDQ1ZGVnKX0xMDAle3RyYW5zZm9ybTpzY2FsZSgwKSByb3RhdGUoOTBkZWcpfX0gQG1lZGlhKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246cmVkdWNlKXsucGktc3ZnICp7YW5pbWF0aW9uOm5vbmUhaW1wb3J0YW50fX08L3N0eWxlPjwvc3ZnPg==';
const rankImg=()=>'<img class="r66-papi" src="'+rankPapi+'" alt="Papi" decoding="async">';
const rankCamp=(title,body,weekly=false)=>'<section class="r66-camp"><div class="r66-copy"><small>'+(weekly?'HAFTALIK YARIŞ':'TÜM ZAMANLAR')+'</small><h2>'+esc(title)+'</h2>'+body+'<button type="button" class="r66-link" data-r66-rules>Lig kuralları ›</button></div>'+rankImg()+'</section>';
function rankClock(){const now=new Date(Date.now()+10800000),end=new Date(now);end.setUTCHours(0,1,0,0);end.setUTCDate(end.getUTCDate()+((8-end.getUTCDay())%7||7));let n=Math.max(0,Math.floor((end-now)/1000));return [Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map((v,i)=>'<span><b>'+String(v).padStart(2,'0')+'</b>'+['g','s','d','sn'][i]+'</span>').join('');}
function rankPlayers(rows,weekly){const arr=[...(weekly?rows.filter(p=>Number(p.xp)>0):rows)].sort((a,b)=>Number(b.xp)-Number(a.xp)||Number(!!a.is_virtual)-Number(!!b.is_virtual)||String(a.name).localeCompare(String(b.name),'tr'));arr.forEach((p,i)=>p.displayRank=i+1);return arr;}
let rankSheet=null,rankSheetOrigin=null,rankSheetRows=[],rankSheetTitle='',rankCurrentRows=[],rankCurrentIdle=[];
function closeRankSheet(){if(!rankSheet)return;const el=rankSheet;rankSheet=null;window.dmUserCard?.close?.(false);window.dmViewHistory?.leave?.(el);el.remove();rankSheetOrigin?.focus?.({preventScroll:true});rankSheetOrigin=null;}
function showRankSheet(title,html,kind='info',origin=document.activeElement){closeRankSheet();const el=document.createElement('section');el.className='r66-layer';el.setAttribute('role','dialog');el.setAttribute('aria-label',title);el.innerHTML='<div class="r66-sheet"><header><h2>'+esc(title)+'</h2><button type="button" data-r66-close aria-label="Kapat">×</button></header><div class="r66-body">'+html+'</div></div>';document.body.append(el);rankSheet=el;rankSheetOrigin=origin;window.dmViewHistory?.track?.(el,{close:closeRankSheet});el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-r66-close]'))return closeRankSheet();const p=e.target.closest('[data-lig-person]');if(p){if(p.hasAttribute('data-virtual-rival')){closeRankSheet();return openPapiArena();}return window.dmUserCard?.open?.(p.dataset.ligPerson,p);}if(e.target.closest('[data-r66-prizes]'))return rankPrizes();if(e.target.closest('[data-r66-rules]'))return rankRules();if(e.target.closest('[data-lig-parkur]')){closeRankSheet();return window.dunyaAc?.();}});el.addEventListener('input',e=>{if(e.target.matches('[data-r66-search]')){const q=norm(e.target.value);el.querySelector('.r66-full-list').innerHTML=rankSheetRows.filter(p=>norm(p.name).includes(q)).map(row).join('')||'<p class="r66-empty">Oyuncu bulunamadı.</p>';}});el.querySelector('[data-r66-close]').focus({preventScroll:true});}
function rankRules(){showRankSheet('Lig kuralları',rankCamp('Zirveye adım adım!','<p>Öğrenerek yarışma XP’si kazan, liglerde ilerle.</p>')+Object.entries(leagues).reverse().map(([k,l])=>'<div class="r66-rule">'+rankingIcon(k)+'<div><b>'+esc(l.name)+'</b><p>'+l.level+'. seviye'+(k==='super'?' · Haftalık 750 yarışma XP’si':k==='sampiyon'?' · Haftalık 1.800 yarışma XP’si':'')+'</p></div></div>').join('')+'<div class="r66-rule">'+rankingIcon('trophy')+'<div><b>Efsaneler Ligi</b><p>15. seviye · Tüm zamanların toplam XP’si</p></div></div><p class="r66-hint">Joker ve günlük çarpanlar yarışma XP’sine eklenmez. Haftalık sonuçlar pazartesi 00.01’de yenilenir.</p><button class="r66-gold" type="button" data-r66-prizes>Haftalık ödülleri gör</button>');}
function rankPrizes(){showRankSheet('Haftalık ödüller',rankCamp('Şampiyonların ödülleri','<p>Şampiyonlar Ligi birincisine 1 günlük Premium Pro.</p>')+'<h3>Şampiyonlar Ligi</h3><div class="r66-rewards">'+[500,350,250,180,140,110,90,75,60,50].map((v,i)=>'<div><span>'+(i+1)+'. sıra</span><b>'+(i===0?'Premium Pro + ':'')+v+' altın</b></div>').join('')+'</div><div class="r66-rule">'+rankingIcon('super')+'<div><b>Süper Lig</b><p>1. sıra 30 altın · 2. sıra 20 altın</p></div></div><div class="r66-rule">'+rankingIcon('yerel')+'<div><b>Yerel Lig</b><p>Katılım rozeti</p></div></div><p class="r66-hint">Ödül haftalık sonuçtan sonraki ilk girişte bir kez eklenir. Premium Pro pazartesi 00.01–salı 00.01 arası geçerlidir.</p>');}
function rankFull(rows, title, idle=[]){rankSheetRows=rows;showRankSheet('Tüm sıralama','<p class="r66-hint">'+esc(title)+' · '+rows.length+' sıralanmış oyuncu</p><input class="r66-search" type="search" data-r66-search placeholder="Oyuncu ara" aria-label="Oyuncu ara"><div class="r66-full-list">'+rows.map(row).join('')+'</div>'+(idle.length?'<p class="r66-hint">'+idle.length+' oyuncu henüz XP kazanmadı.</p><div class="r66-full-list r66-idle" aria-hidden="true" inert>'+idle.map(row).join('')+'</div>':''),'list');}
function openRankingContent(rows, state, title) {
 const weekly = mode==='weekly';
 const royalBanner = weekly && window.dmRoyalSeason?.banner ? window.dmRoyalSeason.banner('league') : '';
 const players=rankPlayers(rows,weekly),idle=weekly?rows.filter(p=>!(Number(p.xp)>0)):[];
 rankCurrentRows=players;rankCurrentIdle=idle;rankSheetTitle=title;
 const visible=showRankingAll?players:players.slice(0,rankingPreviewSize);
 let list=rankCamp(title,weekly?'<p>Hafta bitimine kalan</p><div class="r66-clock">'+rankClock()+'</div>':'<p>Her adımın, zirveye bir adım daha.</p>',weekly);
 if(weekly)list+='<button type="button" class="r66-prize" data-r66-prizes>'+rankingIcon('trophy')+'<span><b>'+(title==='Şampiyonlar Ligi'?'Haftanın şampiyonuna Premium Pro!':'Haftalık lig ödülleri')+'</b><small>Altın ödülleri ve tüm detaylar</small></span><i>›</i></button>'+royalBanner;
 if(!state.loaded&&!state.error)return list+'<div class="r66-loading" role="status" aria-label="Sıralama yükleniyor"><div></div><div></div><div></div><div></div></div>';
 if(!state.loaded&&state.error)return list+'<div class="r66-empty">'+rankImg()+'<h3>Sıralama yüklenemedi</h3><p>Bağlantını kontrol et ve yeniden dene.</p><button class="r66-secondary" type="button" data-lig-retry>Yeniden dene</button></div>';
 if(!visible.length)return list+'<div class="r66-empty">'+rankImg()+'<h3>'+(weekly?'Bu hafta henüz XP kazanan yok':'Henüz sıralanmış öğrenci yok')+'</h3><p>Parkurda öğrenerek ilk adımı at!</p><button class="r66-green" type="button" data-lig-parkur>Parkura devam et</button></div>';
 list+=openPodium(visible);
 const me=players.find(p=>!p.is_virtual&&norm(p.name)===norm(who()));
 if(me)list+='<button type="button" class="r66-self" data-lig-person="'+esc(me.name)+'" data-r66-rank="'+fmt(me.displayRank)+'" data-r66-xp="'+fmt(me.xp)+'">'+avatar(me.name,43,false,me.membership_tier,me.papi)+'<span><b>Sen · '+fmt(me.displayRank)+'. sıra</b><small>'+(weekly?'Bu haftaki XP':'Toplam XP')+'</small></span><strong>'+fmt(me.xp)+' XP</strong></button>';
 list+='<div class="r66-section-head"><h3>Sıralama</h3><button type="button" data-lig-more>Tümünü Gör ›</button></div>';
 if(visible.length>3)list+='<div class="dm-lig-list">'+visible.slice(3).map(p=>row(p)).join('')+'</div>';
 if(showRankingAll&&idle.length)list+='<div class="dm-lig-idle"><div class="dm-lig-list dm-lig-blurred" aria-hidden="true" inert>'+idle.map(row).join('')+'</div></div>';
 if(weekly)list+='<button class="r66-link r66-rules-bottom" type="button" data-r66-rules>Lig kuralları ve haftalık ödüller</button>';
 return list;
}
setInterval(()=>{if(!document.hidden&&onScreen()){const el=root.querySelector('.r66-clock');if(el)el.innerHTML=rankClock();}},1000);

function journey(rows,me){
 const ownRows=me?rows.filter(p=>p.league===me.league).sort((a,b)=>a.rank-b.rank):[];
 const higher=me?ownRows.filter(p=>p.rank<me.rank).at(-1):null;
 const gap=higher?Math.max(1,Math.trunc(higher.xp)-Math.trunc(me.xp)+1):null;
 const label=higher?'Bir üst sıra için':me?.rank===1?'Zirvedesin!':'İlk adımını at!';
 const value=gap!==null?fmt(gap)+' XP':me?.rank===1?'Harika gidiyorsun':'XP kazanmaya başla';
 return '<section class="dm-lig-journey"><h3>Senin zirve yolculuğun</h3><p>'+(me?'Daha yukarısı seninle mümkün!':'Öğren, puan topla, sıralamaya katıl!')+'</p><div class="dm-lig-gap"><span aria-hidden="true">▂▅▇ ↑</span><span><small>'+label+'</small><b>'+value+'</b></span></div>'+ (me?avatar(me.name,100,false,me.membership_tier):'')+'</section>';
}
function rankWeeklyDisplay(rows){
 const result=[];
 for(const league of Object.keys(leagues)){
  const ranked=rows.filter(p=>p.league===league).sort((a,b)=>Number(b.xp)-Number(a.xp)||Number(!!a.is_virtual)-Number(!!b.is_virtual)||String(a.name).localeCompare(String(b.name),'tr'));
  ranked.forEach((p,i)=>{p.displayRank=i+1;result.push(p);});
 }
 const rest=rows.filter(p=>!leagues[p.league]);
 return [...result,...rest];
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
   const active=real.filter(x=>x.league===code&&Number(x.xp)>0).sort((a,b)=>Number(b.xp)-Number(a.xp));
   const qualified=active.filter(x=>Number(x.xp)>200);
   if(!qualified.length&&active.length<8)continue;
   const podiumFloor=Number((active.length>=8?active[7]:qualified[Math.min(2,qualified.length-1)]).xp);
   for(const bot of bots.filter(x=>x.league===code))bot.xp=Math.min(bot.xp,Math.max(0,podiumFloor-1));
  }
  return rankWeeklyDisplay([...real.map(x=>({...x})),...bots]);
 }catch(e){console.warn('[Lig sanal rakip]',e?.message||e);return [];}
}

const duelGames=[
 {key:'kelime',title:'Kelime Laboratuvarı',gate:'oyun_kelime',min:3,icon:'🔤'},
 {key:'hafiza',title:'Hafıza Sandığı',gate:'oyun_hafiza',min:6,icon:'🧠'},
 {key:'bosluk',title:'Eksik Harf',gate:'oyun_bosluk',min:11,icon:'🔡'},
 {key:'asmaca',title:'Harf Avı',gate:'oyun_asmaca',min:14,icon:'🔍'},
 {key:'yagmur',title:'Hız Fırtınası',gate:'oyun_yagmur',min:28,icon:'🌪️'}
];
const papiImg='<img src="papi-variants-v1/duel.svg" alt="DijiMedu maskotu Papi" class="dm-lig-duel-papi">';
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
  if(status.energyMode){const f=m.querySelector('.dm-lig-duel-free');if(f)f.textContent='⚡ Papi düellosu 5 enerji · Galibiyet 200 XP';duelMessage(status.allowed?'Enerjinle düello oynayabilirsin.':'Düello için 5 enerji gerekli.');return;}
  duelMessage(status.freeRemaining>0?'Ücretsiz düello hakkın: '+status.freeRemaining+'/2':status.allowed?'Ücretsiz hakların tamamlandı. Mevcut planınla devam edebilirsin.':'Ücretsiz hakların tamamlandı. Yeni düellolar için paketleri inceleyebilirsin.');
 }catch(e){duelMessage(e.message||'Haklar kontrol edilemedi.');}
}
function openVirtualGames(bot){
 if(!duelContext||duelContext.owner!==who())return;
 if(duelContext.status&&!duelContext.status.allowed){if(duelContext.status.energyMode){closeDuelModal();return window.DMSatis?.enerji?.('papi-duel');}return showDuelPlans();}
 const available=duelGames.filter(g=>(!duelContext.status?.energyMode||g.key!=='asmaca')&&accessLevel()>=g.min&&window.dmProgression?.allowed?.(g.gate)!==false);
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
function openPapiArena(){
 if(document.getElementById('dm-papi-arena'))return;
 closeDuelModal();
 const sheet=document.createElement('dialog');
 sheet.id='dm-papi-arena';
 sheet.setAttribute('aria-label','Premium Pro · Bir tur daha?');
 sheet.setAttribute('aria-modal','true');
 sheet.innerHTML=`<style>
 #dm-papi-arena{position:fixed;inset:0;margin:auto;padding:0;border:0;background:#1c104b;color:white;overflow:hidden;width:min(100vw,540px,80vh);width:min(calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right)),540px,calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * .8));height:auto;max-height:none;max-width:none;aspect-ratio:1122/1402;border-radius:18px;box-shadow:0 12px 60px #07012080}
 #dm-papi-arena::backdrop{background:#090521dc;backdrop-filter:blur(5px)}
 #dm-papi-arena img{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}
 #dm-papi-arena button{position:absolute;appearance:none;background:transparent;color:transparent;border:none;box-shadow:none;padding:0;margin:0;min-height:0;cursor:pointer;border-radius:100px;touch-action:manipulation}
 #dm-papi-arena button:focus-visible{outline:3px solid white;outline-offset:-4px}
 #dm-papi-arena button:active{background:#ffffff30}
 #dm-papi-arena .dismiss{top:0;right:0;width:max(12%,44px);height:max(10%,44px)}
 #dm-papi-arena .discover{left:4%;width:92%;top:78%;height:12.5%}
 #dm-papi-arena .skip{left:20%;width:60%;bottom:0;height:9.5%}
 #dm-papi-arena .backup{position:absolute;inset:15% 5% 25%;display:grid;align-content:center;text-align:center;font:800 clamp(13px,4vw,20px)/1.4 Nunito,sans-serif}
 #dm-papi-arena.loading button{color:white;font:bold 15px Nunito,sans-serif}
 #dm-papi-arena.loading .discover{background:#ffe825;color:#1b1343}
 </style>
 <div class="backup"><strong>Premium Pro · Bir tur daha?</strong><p>Papiler Premium Pro’nun tadını çıkarıyor. Sen de katıl!</p>Sınırsız oyun · Sınırsız düello · Sınırsız enerji</div>
 <button type="button" class="dismiss" aria-label="Kapat">×</button>
 <button type="button" class="discover">Premium Pro’yu keşfet</button>
 <button type="button" class="skip">Şimdilik geç</button>`;
 sheet.className='loading';
 const art=new Image();
 art.alt='Papiler Premium Pro’nun tadını çıkarıyor. Sen de katıl! Sınırsız oyun, sınırsız düello, sınırsız enerji.';
 art.onload=()=>{
  sheet.querySelector('.backup').replaceWith(art);
  sheet.classList.remove('loading');
 };
 art.src='papi-arena.webp?v=1';
 const dismiss=()=>{sheet.close();sheet.remove()};
 sheet.onclose=()=>sheet.remove();
 sheet.querySelector('.dismiss').onclick=sheet.querySelector('.skip').onclick=dismiss;
 sheet.querySelector('.discover').onclick=()=>{
  dismiss();
  if(typeof window.DMSatis?.planlar==='function')return window.DMSatis.planlar('sanal-duello','premium_pro');
  if(window.dmAndroidBilling?.available)return window.dmAndroidBilling.open('sanal-duello');
  window.yoToast?.('Paketler şu anda açılamıyor.');
 };
 document.body.append(sheet);
 sheet.showModal();
}
async function openVirtualDirect(bot){
 if(bot?.is_virtual)openPapiArena();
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
 const m=duelModal('<div class="dm-lig-duel-hero"><img src="papi-variants-v1/duel.svg" class="dm-lig-duel-papi" alt="Papi"><h2>Düello</h2><p>Çevrimiçi biriyle canlı kapış ya da Papi rakipleriyle pratik yap.</p></div>'+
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
  nativeDuel={owner:who(),bot:activeBot,runId:d.runId,energyMode:d.energyMode===true,game:actualGame,difficulty:d.difficulty,config:actualConfig,playAt:Date.now(),started:false,finished:false};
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
function lockedRankingCard(){
 const current=Math.max(1,Math.min(14,Math.floor(level())||1)),remaining=15-current,percent=(current/15*100).toFixed(2);
 return `<section class="dm-lig-unlock" aria-labelledby="dmLigUnlockTitle">
  <div class="dm-lig-unlock-art" aria-hidden="true">
   <span class="dm-lig-unlock-orbit"></span><span class="dm-lig-unlock-spark one">✦</span><span class="dm-lig-unlock-spark two">✧</span><span class="dm-lig-unlock-spark three">✦</span>
   <div class="dm-lig-unlock-trophy"><span>🏆</span><b>15</b></div>
   <img src="papi-variants-v1/league.svg" alt="" width="112" height="112" decoding="async">
   <span class="dm-lig-unlock-lock">🔒</span>
  </div>
  <div class="dm-lig-unlock-copy">
   <h2 id="dmLigUnlockTitle">Efsaneler Ligi seni bekliyor!</h2>
   <p>15. seviyeye ulaş ve tüm zamanların en iyi oyuncuları arasına katıl.</p>
  </div>
  <div class="dm-lig-unlock-progress">
   <div class="dm-lig-unlock-label"><span>Seviye <strong>${current}</strong></span><span>Hedef <strong>15</strong></span></div>
   <div class="dm-lig-unlock-track" role="progressbar" aria-label="15. seviyeye ilerleme" aria-valuemin="0" aria-valuemax="15" aria-valuenow="${current}"><span style="width:${percent}%"></span></div>
   <p><strong>${remaining} seviye</strong> kaldı! Parkurda XP kazanmaya devam et.</p>
  </div>
  <div class="dm-lig-unlock-actions">
   <button type="button" class="dm-lig-unlock-primary" data-lig-parkur>Parkura devam et <span aria-hidden="true">›</span></button>
   <button type="button" class="dm-lig-unlock-secondary" data-lig-mode="weekly">Haftalık sıralamayı gör</button>
  </div>
 </section>`;
}
function render(open=false){reset();
 const state=states[mode],me=(mode==='weekly'&&state.visualRows.length?state.visualRows:state.rows).find(p=>norm(p.name)===norm(who()));
 let code=selected||me?.league||'yerel';if(!leagues[code]||accessLevel()<leagues[code].level)code='yerel';
 const rows=mode==='alltime'?state.rows:[...(state.visualRows.length?state.visualRows:state.rows)].filter(p=>p.league===code).sort((a,b)=>(a.displayRank??a.rank)-(b.displayRank??b.rank));
 const title=mode==='alltime'?'Efsaneler Ligi':leagues[code].name;
 const locked=mode==='alltime'&&accessLevel()<15;
 const lockedMessage=locked?(open?rankCamp('Efsaneler Ligi seni bekliyor!','<p>15. seviyede açılır. Bu lige katılmak için öğrenmeye devam et.</p><div class="r66-progress"><i style="width:'+Math.max(0,Math.min(100,level()/15*100))+'%"></i></div><p>'+fmt(level())+' / 15 seviye</p>')+'<button class="r66-green" type="button" data-lig-parkur>Parkura devam et</button><button class="r66-secondary" type="button" data-lig-mode="weekly">Haftalık sıralamayı gör</button>':lockedRankingCard()):'';
 if (open) {
  return '<section class="dm-lig dm-open-ranking dm-r66" aria-label="'+title+'">'
   +openRankingFilters(mode,code,accessLevel())+(locked?lockedMessage:openRankingContent(rows,state,title))
   +(state.error&&state.loaded?'<p class="dm-lig-message" role="status">Son sıralama gösteriliyor. <button type="button" data-lig-retry>Yenile</button></p>':'')+'</section>';
 }
 const tabs='<nav class="dm-lig-period" aria-label="Sıralama dönemi"><button type="button" data-lig-mode="alltime" aria-pressed="'+(mode==='alltime')+'">Tüm Zamanlar</button><button type="button" data-lig-mode="weekly" aria-pressed="'+(mode==='weekly')+'">Haftalık</button></nav>';
 const choices=mode==='weekly'?'<nav class="dm-lig-choices" aria-label="Haftalık ligler">'+Object.entries(leagues).reverse().map(([k,l])=>'<button type="button" data-lig-code="'+k+'" data-dm-league-level="'+l.level+'" aria-disabled="'+(accessLevel()<l.level)+'" aria-pressed="'+(k===code)+'">'+l.icon+' '+l.short+(accessLevel()<l.level?'<small>🔒 '+l.level+'. seviye</small>':'')+'</button>').join('')+'</nav>':'';
 let content='';
 if(locked)content=lockedMessage;
 else if(!state.loaded&&state.busy)content='<p class="dm-lig-message" role="status">Sıralama yükleniyor…</p>';
 else if(state.error&&!state.loaded)content='<p class="dm-lig-message" role="alert">Sıralama yüklenemedi. <button type="button" data-lig-retry>Yeniden dene</button></p>';
 else if(mode==='weekly'){
  // [18 Kas 2026] Haftalık ligde XP kazanan herkes açıkça listelenir ("Diğerlerini göster" yok);
  // bu hafta henüz XP kazanmamış olanlar bulanık görünür.
  const royalBanner = window.dmRoyalSeason?.banner ? window.dmRoyalSeason.banner('league') : '';
  const earned=rows.filter(p=>Number(p.xp)>0),idle=rows.filter(p=>!(Number(p.xp)>0));
  content=royalBanner+journey(state.rows,me)+(rows.length?(earned.length?podium(earned,false)+'<div class="dm-lig-list">'+earned.slice(3).map(p=>row(p)).join('')+'</div>':'<p class="dm-lig-message">Bu hafta henüz XP kazanan yok. İlk sen ol!</p>')
   +(idle.length?'<div class="dm-lig-idle"><div class="dm-lig-list dm-lig-blurred" aria-hidden="true" inert>'+idle.map(p=>row(p)).join('')+'</div></div>':'')
   :'<p class="dm-lig-message">Bu ligde henüz öğrenci yok.</p>');
 }
 else content=(rows.length?podium(rows,true)+'<div class="dm-lig-list">'+rows.slice(3,limit).map(p=>row(p)).join('')+'</div>'+(rows.length>limit?'<button type="button" class="dm-lig-more" data-lig-more>Diğer öğrencileri göster</button>':''):'<p class="dm-lig-message">15. seviyeye ulaşan öğrenciler burada sıralanacak.</p>');
 return '<section class="dm-lig dm-lig-'+mode+'" aria-label="'+title+'"><header class="dm-lig-header"><button type="button" data-lig-back aria-label="Arkadaşlara dön">‹</button><h2>'+title+'</h2><img src="papi-variants-v1/league.svg" alt="" width="54" height="54"></header><div class="dm-lig-caption"><span>'+(mode==='alltime'?'Toplam XP · Her zaman güncel':'Haftalık yarışma XP’si')+'</span><small>'+(mode==='alltime'?'ⓘ Haftalık sıfırlanmaz':'ⓘ Her pazartesi yeni hafta')+'</small></div>'+tabs+choices+content+(state.error&&state.loaded?'<p role="status" class="dm-lig-message">Güncelleme alınamadı. Son sıralama gösteriliyor. <button type="button" data-lig-retry>Yenile</button></p>':'')+(mode==='weekly'?leagueRules:'<p class="dm-lig-footnote">15. seviyeden itibaren · Güncel toplam XP · Haftalık sıfırlanmaz</p>')+'</section>';
}
const weekStamp=()=>{const d=new Date(Date.now()+10800000);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);};
function draw(){
 if(!onScreen())return;
 const old=root.querySelector('.dm-lig');
 if(old){
  const active=document.activeElement;
  const control=active?.closest('.dm-open-ranking :is([data-lig-mode],[data-lig-code])');
  const selector=control?.dataset.ligMode?'[data-lig-mode="'+control.dataset.ligMode+'"]'
   :control?.dataset.ligCode?'[data-lig-code="'+control.dataset.ligCode+'"]':'';
  old.outerHTML=render(Boolean(old.classList?.contains('dm-open-ranking')));
  if(states[mode].loaded)window.dmContentSpring?.podium(root.querySelector('.dm-lig'),who()+'|'+mode+'|'+(selected||''));
  if(selector)root.querySelector('.dm-open-ranking '+selector)?.focus({preventScroll:true});
 }
}
async function load(force=false,scope=mode){reset();const state=states[scope];if(state.busy||!force&&Date.now()-state.at<60000)return;
 if(!who()||scope==='alltime'&&accessLevel()<15)return;
 const ticket=epoch,account=who(),controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),15000);
 state.busy=true;state.error='';
 try{draw();const result=await fetch(apiURL,{method:'POST',signal:controller.signal,body:JSON.stringify({islem:'seviyeLigListesi',kapsam:scope,ogrenci:account,t:localStorage.getItem('ing_token')||'',...(force?{_:Date.now()}:{})})});const d=await result.json();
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
  }
 }catch(e){if(account===who()&&ticket===epoch)state.error=String(e.message||'Güncellenemedi');}
 finally{clearTimeout(timer);if(account===who()&&ticket===epoch){state.busy=false;draw();if(scope==='weekly')root.dispatchEvent(new Event('dm:weekly-league'));}}
}
window.maLigHtml=function(open=false){reset();if(!states[mode].busy&&Date.now()-states[mode].at>=60000)queueMicrotask(()=>{if(onScreen())load();});return render(open===true);};
root.addEventListener('click',e=>{
 const r66=e.target.closest('[data-r66-rules],[data-r66-prizes]');if(r66?.hasAttribute('data-r66-rules')||r66?.hasAttribute('data-r66-prizes')){if(r66.hasAttribute('data-r66-rules'))rankRules();else rankPrizes();return;}
 const b=e.target.closest('[data-lig-parkur],[data-lig-mode],[data-lig-code],[data-lig-person],[data-lig-back],[data-lig-more],[data-lig-retry]');if(!b)return;
 if(b.hasAttribute('data-lig-parkur'))return window.dunyaAc?.();
 if(b.hasAttribute('data-lig-back'))return window.maSekmeSec?.('hub');
 if(b.hasAttribute('data-lig-person')){if(b.hasAttribute('data-virtual-rival')){openPapiArena();return;}return b.closest('.dm-r66')&&window.dmUserCard?.open?window.dmUserCard.open(b.dataset.ligPerson,b):window.maAkisKisiAc?.(b.dataset.ligPerson);}
 if(b.hasAttribute('data-lig-mode')){showRankingAll=false;mode=b.dataset.ligMode;limit=30;draw();void load();return;}
 if(b.hasAttribute('data-lig-code')){const k=b.dataset.ligCode;if(!leagues[k])return;if(accessLevel()<leagues[k].level){if(b.closest('.dm-r66'))showRankSheet(leagues[k].name,rankCamp(leagues[k].name+' seni bekliyor!','<p>'+leagues[k].level+'. seviyeye ulaş ve ligde yarış.</p><div class="r66-progress"><i style="width:'+Math.min(100,level()/leagues[k].level*100)+'%"></i></div><p>'+fmt(level())+' / '+leagues[k].level+' seviye</p>',true)+'<button type="button" class="r66-green" data-lig-parkur>Parkura devam et</button>');return;}showRankingAll=false;const reload=mode!=='weekly';mode='weekly';selected=k;limit=30;draw();if(reload)void load();return;}
 if(b.hasAttribute('data-lig-more')){
  if(b.closest('.dm-open-ranking')){
   if(typeof document.createElement==='function'&&b.closest('.dm-r66'))rankFull(rankCurrentRows,rankSheetTitle,rankCurrentIdle);else{showRankingAll=true;draw();}
  }else{limit+=30;draw();}
  return;
 }
 if(b.hasAttribute('data-lig-retry'))void load(true);
});
document.addEventListener('dm:login',()=>{closeRankSheet();owner='';reset();});
document.addEventListener('dm:logout',()=>{closeRankSheet();swrPurge();owner='';states={weekly:empty(),alltime:empty()};});
hydrateFromSwr(owner);
new MutationObserver(()=>{if(!root.classList.contains('active')||!root.classList.contains('fr-ranking-view'))closeRankSheet();}).observe(root,{attributes:true,attributeFilter:['class']});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&rankSheet&&!document.querySelector('#dmUserCard,.ld-layer'))closeRankSheet();});
document.addEventListener('dm:progression-status',()=>{
 if(!onScreen())return;
 draw();
 const state=states[mode];
 if(!state.loaded&&!state.error)void load();
});
document.addEventListener('dm:state',()=>{for(const state of Object.values(states))state.at=0;if(onScreen())void load();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&onScreen())void load();});
setInterval(()=>{if(!document.hidden&&onScreen())void load();},180000); // [Kota] 1 dk -> 3 dk
async function activeStudents(max=30){
 reset();
 if(!states.weekly.loaded||Date.now()-states.weekly.at>=120000)await load(false,'weekly');
 const real=(states.weekly.rows||[]).filter(p=>!p.is_virtual&&p.name&&Number(p.xp)>0);
 return real.slice(0,max).map(p=>({name:p.name,xp:Number(p.xp)||0,league:leagues[p.league]?.short||leagues.yerel.short,tier:p.membership_tier||'free'}));
}
async function openVirtualById(id){if(/^(?:(?:bot|virtual)[-_:])?(?:[1-9]|10)$/.test(String(id)))openPapiArena();}
window.dmLeagueUI={nativeEnergyDuelId:game=>nativeDuel?.energyMode&&nativeDuel.owner===who()&&!nativeDuel.finished&&nativeDuel.config.score===game?nativeDuel.runId:null,closeRankingSheet:closeRankSheet,rankingIcon,embedded:()=>window.maLigHtml(true),setPeriod:period=>{reset();mode=period;selected=null;showRankingAll=false;limit=30;},activeStudents,openVirtualById,refresh:()=>load(true),render,weeklyPreview,openVirtualDirect,openVirtualSelection,openDuelChooser,virtualAvatar,virtualTier,virtualMemberAvatar,refreshWeekly:()=>load(false,'weekly'),openWeekly:()=>{mode='weekly';selected=null;limit=30;window.maSekmeSec?.('lig');}};
})();
