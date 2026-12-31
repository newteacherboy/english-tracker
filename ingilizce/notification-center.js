/* Personal inbox. Uses the existing portal session and server-side social policy. */
(()=>{'use strict';
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'').trim();
const token=()=>localStorage.getItem('ing_token')||'';
const eligible=()=>!!who()&&!['teacher','dijimedu_demo'].includes(who().toLowerCase())&&!window.dmGuestMode&&!window.dmTeacherPortalMode&&!window.siniftaOynananOgrenci;
const bell=document.createElement('button');bell.type='button';bell.className='dm-center-bell';bell.setAttribute('aria-label','Bildirimler');bell.setAttribute('aria-haspopup','dialog');bell.setAttribute('aria-expanded','false');bell.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8.5-3 9.5h18c0-1-3-2.5-3-9.5Z"/><path d="M10 21h4"/></svg><span class="dm-center-count" hidden></span>';
let owner='',session='',items=[],unread=0,layer=null,trigger=null,secondary=null,history=false,last=0,pending=null,serial=0,failed=false;
let duelFilter='all',parkurInbox=false,prefsOpen=false;
let homeworkNotice=null,homeworkShown=false,homeworkReceipts=[],savingReceipt=false;
function clearHomeworkNotice(){
 homeworkNotice?.remove();homeworkNotice=null;homeworkShown=false;homeworkReceipts=[];savingReceipt=false;
}
function reset(){const next=eligible()?who():'',t=next?token():'';if(next===owner&&t===session)return;document.querySelector('#dmDuelHome .dm-recent26')?.remove();serial++;queued=false;clearTimeout(allTimer);close();clearHomeworkNotice();owner=next;session=t;items=[];unread=0;last=0;pending=null;failed=false;paintBadge();}
function paintBadge(){
 for(const button of [bell,secondary].filter(Boolean)){
  const badge=button.querySelector('.dm-center-count');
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
 last=Date.now();failed=false;paintBadge();render();paintRecentDuelResults();
 showHomeworkNotice();
}
async function refresh(force=false){reset();if(!owner||!session||document.hidden||(!force&&!bell.isConnected&&!secondary?.getClientRects().length&&!duelHomeVisible()))return;if(pending)return pending;if(!force&&Date.now()-last<120000)return;const at=serial;const task=(async()=>{try{const d=await rpc();if(at===serial)apply(d);}catch(e){if(at===serial){failed=!items.length;last=Date.now();render();paintRecentDuelResults();}}})();pending=task;try{await task;}finally{if(pending===task)pending=null;}}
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
 if(queued){if(owner===who()&&session===token())commitAll();else{queued=false;clearTimeout(allTimer)}}
 layer.remove();layer=null;
 trigger?.setAttribute('aria-expanded','false');
 if(restoreFocus&&trigger?.isConnected)trigger.focus({preventScroll:true});
 trigger=null;
}
function locate(){
 if(!history)return;
 if(!layer)return;
 const panel=layer.firstElementChild;
 if(!panel)return;
 panel.classList.add('dm-d6-history');
 panel.style.removeProperty('top');panel.style.removeProperty('left');panel.style.removeProperty('right');panel.style.removeProperty('bottom');panel.style.removeProperty('width');panel.style.removeProperty('max-height');panel.style.removeProperty('padding-top');
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;}
function button(txt,fn){const b=el('button','',txt);b.type='button';b.onclick=fn;return b;}
function openHomework(assignmentId){
 if(typeof window.dmOdevAc==='function')return window.dmOdevAc(assignmentId);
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
 const go=button('Ödevlerime Git',()=>{dismiss();void openHomework(assigned.length===1?assigned[0].assignmentId:undefined);});
 go.dataset.noticePrimary='';
 const later=button('Daha Sonra',dismiss);later.dataset.noticeKeepClose='';later.dataset.noticeClose='';
 notice.append(heading,preview,path,go,later);
 homeworkNotice=notice;document.body.append(notice);surface.adopt(notice);
 surface.later(notice,remember,150);
}
const svg=s=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+s+'</svg>',line=d=>svg('<path d="'+d+'" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>')
const shapes={
medal:['#fff2ce','#ad5800','<path fill="#ff5962" d="M18 33 9 59l14-4 7 8 7-28 5 28 7-8 12 4-15-29Z"/><circle cx="32" cy="25" r="23" fill="#f39a00"/><circle cx="32" cy="23" r="22" fill="#ffcc29"/><circle cx="32" cy="23" r="16" stroke="#fff696" stroke-width="3" fill="#ffaa09"/><path fill="#fffbd4" d="m32 10 4 8 10 2-7 7 1 9-8-5-9 5 2-10-7-6 10-2Z"/>'],
task:['#e2f2ff','#1966b9','<rect x="10" y="7" width="44" height="54" rx="9" fill="#3788ec"/><rect x="15" y="13" width="34" height="42" rx="5" fill="white"/><rect x="21" y="3" width="22" height="13" rx="5" fill="#65cffc"/><path d="M22 27h19M22 35h12" stroke="#9dcaf6" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="46" r="15" fill="#0ecda4"/><path d="m39 46 5 5 9-10" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>'],
duel:['#f0e6ff','#7641cd','<path d="m6 3 12 3 35 41-7 7L8 16Z" fill="#ac80ff"/><path d="m58 3-12 3-36 41 8 7 39-38Z" fill="#7251da"/><path stroke="#33217f" d="m10 55 9-10m35 10-9-10" stroke-width="9" stroke-linecap="round"/><path d="m9 36 18 17m28-17L37 53" stroke="#ffba24" stroke-width="8" stroke-linecap="round"/>'],
energy:['#ffebdc','#b64a0b','<path d="M37 4 10 36h18l-5 24 31-36H36Z" fill="#ffbf24" stroke="#ff8423" stroke-linejoin="round" stroke-width="6"/><path d="M34 14 19 32h11" fill="#fff79e"/>'],
team:['#dbfaf4','#057b69','<circle cx="46" cy="20" r="11" fill="#7276eb"/><rect x="29" y="34" width="33" height="21" rx="10" fill="#7276eb"/><circle cx="23" cy="18" r="14" fill="#06bfa9"/><path fill="#0dd3af" d="M2 49q0-15 21-15t21 15q0 9-21 9T2 49"/>'],
cup:['#ffefd0','#ac5504','<path d="M19 14H6q0 21 15 21M45 14h13q0 21-15 21M32 40v13" stroke="#f48c16" stroke-width="6" fill="none"/><path d="M13 7h38q0 36-19 36T13 7" fill="#ffc22d"/><path fill="#fffbbb" d="m32 11 3 7 8 1-6 6 1 7-6-4-7 4 2-7-6-6 8-1Z"/><rect x="16" y="51" width="32" height="9" rx="4" fill="#ed8029"/>'],
mail:['#ffe0e6','#cb3759','<rect x="2" y="11" width="60" height="44" rx="9" fill="#ec446b"/><path d="M4 50 31 28l29 22q0 5-9 5H12q-8 0-8-5" fill="#ff7492"/><path d="M3 16 28 37q4 3 8 0l25-21q-1-6-10-6H13q-8 0-10 6" fill="#ff98aa"/><path d="m6 17 26 20 26-20" stroke="white" stroke-width="4" fill="none"/>']}
const tile=k=>'<span class="tile" style="--bg:'+shapes[k][0]+'">'+svg(shapes[k][2])+'</span>'
const wing='<path fill="#029aae" d="M-66 14C-100 44-148 6-160-21Q-168-42-148-34L-97-13Z"/><path fill="#16d4c5" d="M-63 21C-115 36-158-23-163-50Q-167-72-144-58Q-112-35-83-41Z"/><path fill="#5df2da" d="M-162-47Q-166-72-144-58Q-112-35-83-41L-91-27Q-134-32-162-47"/>'
function papi(mood=''){return `<svg class="bird ${mood}" viewBox="-185 -170 370 340" overflow="visible">
<defs><linearGradient id="body" x2="0" y2="1"><stop stop-color="#40e6cd"/><stop offset=".6" stop-color="#04c6be"/><stop offset="1" stop-color="#0096ab"/></linearGradient><linearGradient id="bill" x2="0" y2="1"><stop stop-color="#ffe458"/><stop offset="1" stop-color="#ff9822"/></linearGradient></defs>
<g class="fly"><g class="left">${wing}</g><g transform="scale(-1 1)"><g class="right">${wing}</g></g>
<g class="feet" fill="#ffad24" stroke="#e98420" stroke-width="4"><rect x="-59" y="94" width="43" height="36" rx="18" transform="rotate(-14 -40 110)"/><rect x="16" y="94" width="43" height="36" rx="18" transform="rotate(14 40 110)"/></g>
<path d="M-86 9Q-87-59 0-59T86 9L80 61C75 147-75 147-80 61Z" fill="url(#body)"/>
<ellipse cy="65" rx="57" ry="46" fill="#82f5d8"/><path fill="#ffa723" d="M-62 30Q0 87 62 30L60 43Q0 102-60 43Z"/><circle cy="72" r="23" fill="#ffb021" stroke="#ffe964" stroke-width="6"/><path fill="white" d="M-3 56L-13 75H-2L-6 89L14 67H3L8 56Z"/>
<g class="head"><g class="crest"><path d="M-20-82Q-78-154-22-124L-10-115Q-10-179 13-150Q25-141 12-115Q60-153 43-119L16-79Z" fill="#5126ba"/><path d="M-8-134Q2-170 13-145L7-114Z" fill="#b898ff"/></g>
<path fill="url(#body)" d="M-103 1C-103-75-54-101 0-101S103-75 103 1C103 88-103 88-103 1"/>
<path d="M-72-54Q-55-78-22-82" stroke="#87ffe3" fill="none" stroke-width="9" stroke-linecap="round"/>
<path fill="#66f2d7" d="M0-33C-86-102-126 46-33 46H33C126 46 86-102 0-33"/>
${[1,-1].map(s=>`<g transform="scale(${s} 1)"><ellipse cx="-70" cy="22" rx="13" ry="7" fill="#ff9698"/><path d="M-61-51Q-46-63-30-56" fill="none" stroke="#253054" stroke-width="8" stroke-linecap="round"/><g class="eye"><ellipse cx="-36" cy="-4" rx="32" ry="36" fill="white"/><ellipse cx="-30" cy="-2" rx="21" ry="26" fill="#192349"/><circle cx="-36" cy="-13" r="8" fill="white"/><circle cx="-23" cy="6" r="4" fill="#b5eaff"/></g></g>`).join('')}
<g class="mouth"><path d="M-25 20Q0 88 25 20Z" fill="#fc8126"/><path d="M-19 22Q0 74 19 22" fill="#591d49"/><path d="M-11 41Q0 30 11 41Q0 55-11 41" fill="#ff6975"/></g><path d="M-28 19C-28-3 28-3 28 19Q0 30-28 19" fill="url(#bill)"/><path stroke="#fff6a4" stroke-width="5" stroke-linecap="round" d="M-13 12L-7 10"/></g></g></svg>`}

const radarStyle=`
.bar h1{display:flex;align-items:center;gap:6px}
.inbox-radar{width:28px;height:28px;flex:none;position:relative;border-radius:50%;border:2px solid #7fbfff;background:radial-gradient(circle,#214c7c,#152647 76%);box-shadow:0 0 5px #7fafff}
.inbox-radar:before,.inbox-radar:after{content:"";position:absolute;inset:7%;border-radius:50%;background:conic-gradient(transparent 250deg,#56f5e440 280deg,#7cf9ee 359deg)}
.inbox-radar:after{inset:22%;border:1px dashed #9de9e6;background:radial-gradient(circle at 80% 28%,#e1ffbd 10%,transparent 15%)}
@keyframes inboxScan{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:no-preference){.inbox-radar:before{animation:inboxScan 3.8s linear infinite}}
@media(max-width:360px){.bar h1{font-size:18px;gap:4px;margin-left:5px}.inbox-radar{width:23px;height:23px}.bar .mark svg{width:17px}}
`;
const inboxStyle="*{box-sizing:border-box}:host{margin:0;font:700 16px Nunito,system-ui,sans-serif;background:#fff;color:#231c4c}button{cursor:pointer;font:inherit;color:inherit;padding:0;background:none;border:0;-webkit-tap-highlight-color:transparent}button:active{transform:scale(.97)}button:focus-visible{outline:3px solid #a77bff;outline-offset:2px}svg{display:block;width:100%}main{width:min(100%,820px);margin:auto;min-height:100dvh;padding:0 clamp(15px,4.4vw,32px) calc(32px + env(safe-area-inset-bottom))}.bar,.tools,.line,.tabs,.group,.nav,.row,.msg,.mark,.tile,.actions{display:flex;align-items:center}.bar,.group,.line,.nav{justify-content:space-between}.bar{padding:calc(13px + env(safe-area-inset-top)) 0 12px;background:#fff;position:sticky;top:0;z-index:5}.bar h1{font-size:clamp(21px,5.9vw,28px);letter-spacing:-.6px;line-height:1.15;margin:0 auto 0 11px;-webkit-text-stroke:.55px}.icon{width:42px;height:42px;display:grid;place-items:center;border-radius:15px;border:1.5px solid #e8e5f2;box-shadow:0 3px #f1eef7;color:#42336c;background:white;flex:none}.icon svg{width:23px}.icon:hover{background:#f5f0ff}.mark{font-size:14px;color:#7041d1;gap:5px;min-height:42px}.mark svg{width:21px}.mark:disabled{color:#8c879e}\n.banner{position:relative;isolation:isolate;display:flex;align-items:center;background:linear-gradient(115deg,#f4edff,#e5dbff 71%,#e1ceff);border-radius:25px;overflow:hidden;min-height:136px;padding:20px clamp(15px,4vw,26px);color:#35255e}.banner:before,.banner:after{content:\"\";position:absolute;border:1.5px solid #ffffff75;width:290px;height:290px;right:-78px;top:-36px;transform:rotate(28deg);border-radius:40%;z-index:-1}.banner:after{width:260px;height:260px;top:-19px;right:-62px;background:#d6c0ff85}.intro{max-width:61%;z-index:1}.intro b{display:block;font-size:clamp(20px,5vw,28px);letter-spacing:-.6px;line-height:1.15;-webkit-text-stroke:.45px}.intro p{font-size:15px;line-height:1.35;color:#63538c;margin:7px 0 0}.mascot{position:absolute;width:min(43%,175px);right:1%;bottom:-11px;animation:float 4s ease-in-out infinite}.bird{overflow:visible}.eye{transform-origin:0 -4px;animation:blink 4s infinite}.left{animation:wave 1.1s alternate infinite;transform-origin:-75px 0}.envelope{position:absolute;bottom:7%;width:45%;right:23%;transform:rotate(-11deg);filter:drop-shadow(0 4px 2px #67144f33)}.spark{position:absolute;color:#fff;font-size:25px;right:39%;top:15%;animation:shine 1.5s alternate infinite}.s2{right:6%;color:#ffc02e;top:25%;font-size:20px;animation-delay:-.9s}.s3{top:73%;right:37%;font-size:16px}\n.tabs{gap:8px;overflow:auto;scrollbar-width:none;padding:17px 1px 12px}.tabs button{flex:none;padding:10px 16px;font-size:15px;border-radius:22px;background:#f4f3f9;color:#645e7f;line-height:20px}.tabs .active{background:#7242db;color:#fff;box-shadow:0 3px #5026b2}.tabs span{margin-left:6px;padding:1px 6px;border-radius:12px;background:white;color:#6732ce;font-size:13px}.group{margin:12px 2px 4px}.group h2{font-size:18px;margin:0;-webkit-text-stroke:.35px}.group small{font-size:13px;color:#807895}.row{position:relative;width:100%;text-align:left;gap:14px;padding:17px 8px 17px 2px;border-bottom:1px solid #eeebf5;animation:show .3s both}.row:hover{background:#faf8ff}.tile{width:58px;aspect-ratio:1;flex:none;justify-content:center;border-radius:20px;background:var(--bg);position:relative}.tile svg{width:78%;filter:drop-shadow(0 3px 0 #12053a13)}.msg{flex-direction:column;align-items:stretch;gap:5px;flex:auto;min-width:0}.line{gap:6px}.line strong{font-size:17px;letter-spacing:-.25px;line-height:1.22;-webkit-text-stroke:.35px}.line time{white-space:nowrap;font-size:13px;color:#7b7390;align-self:start}.row.new time{color:#7343cc}.new .tile:after{content:\"\";width:11px;height:11px;border:3px solid white;position:absolute;top:-3px;right:-3px;background:#8950ec;border-radius:50%}.:host{font-size:15px;color:#716b89;line-height:1.4;text-wrap:pretty}.new .:host{color:#5f5879}.tag{font-size:13px;color:var(--accent);display:inline-block;align-self:start}.row:not(.new) .line strong{-webkit-text-stroke:0;color:#575171}.row:not(.new) .tile{opacity:.8}.empty{text-align:center;color:#675a88;padding:32px 6px}.empty .tile{margin:auto}.empty h2{font-size:21px}\ndialog{border:0;background:white;color:inherit;border-radius:30px;width:min(92%,420px);padding:32px 23px 24px;text-align:center;animation:show .25s both}dialog::backdrop{background:#23114c88;backdrop-filter:blur(4px)}dialog .icon{position:absolute;right:15px;top:15px}dialog .tile{width:83px;border-radius:28px;margin:5px auto 16px}dialog h2{line-height:1.18;letter-spacing:-.6px;margin:8px auto}dialog p{color:#625b7e;line-height:1.5;margin:12px 0 22px}.primary{display:block;min-height:48px;background:#7042da;box-shadow:0 4px #4d28ab;border-radius:17px;color:#fff;width:100%;padding:12px 15px}.secondary{font-size:15px;padding:12px 10px;color:#633abc;margin-top:6px}.actions{justify-content:center;gap:8px}.nav{margin:22px auto}.nav b{font-size:27px;letter-spacing:-1px}.nav span{color:#fa555b}.nav .icon{position:relative}.nav .icon i{font:700 13px Nunito;position:absolute;background:#ef414e;color:white;min-width:20px;border-radius:16px;top:-7px;right:-6px}.landing{text-align:center;margin:7vh auto;max-width:400px}.landing>.bird{width:155px;margin:auto}.landing h2{margin:12px 0}.landing p{color:#79718e;line-height:1.5}.landing .tabs{justify-content:center}.landing .primary{margin-top:12px}#toast{position:fixed;z-index:10;bottom:calc(14px + env(safe-area-inset-bottom));left:50%;translate:-50%;background:#251d43;color:white;padding:15px 20px;border-radius:19px;width:max-content;max-width:94vw;font-size:14px;box-shadow:0 5px 16px #23184628}#toast button{color:#f6df91;margin-left:14px}\n@keyframes float{50%{translate:0 -4px}}@keyframes wave{from{rotate:-12deg}to{rotate:24deg}}@keyframes blink{0%,45%,50%,100%{scale:1}47%{scale:1 .05}}@keyframes shine{to{scale:.6;opacity:.4}}@keyframes show{from{opacity:0;translate:0 8px}}\n@media(min-width:640px){.banner{min-height:150px}.mascot{right:6%;width:190px}.spark{right:34%}.s2{right:7%}.s3{right:38%}.intro p{font-size:17px}.tabs{gap:12px}.tabs button{padding:11px 21px}.row{gap:19px}.:host{font-size:16px}.line strong{font-size:18px}.bar{padding-block:23px}.group{margin-top:18px}}@media(max-width:450px){.mark{font-size:13px;gap:3px}.row{padding-right:0;gap:11px}.line strong{font-size:16px}.tile{width:49px;border-radius:17px}.intro p,.:host{font-size:14px}.tabs button{padding:9px 12px;font-size:14px}.banner{min-height:126px}.mark span{display:none}.intro{max-width:58%}.bar h1{margin-left:9px}.mascot{bottom:-3px}}@media(max-width:360px){.mark{font-size:12px}.mark svg{width:18px}.intro b{font-size:18px}.tile{width:44px}.line time{font-size:12px}.row{gap:8px}.line strong{font-size:15px}.intro p{font-size:13px}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}\n\n:host{display:block;height:100%;overflow:auto;overscroll-behavior:contain;isolation:isolate}\n.bar{padding-top:max(12px,env(safe-area-inset-top),var(--dm-top,0px))}\n.body{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.msg,dialog{overflow-wrap:anywhere}dialog{max-height:88dvh;overflow:auto}dialog p{white-space:pre-line}\n";

let filter='Tümü',allTimer,queued=false;
const escapeText=v=>el('span','',v).innerHTML;
function inboxRow(item,id){
 const t=(item.tur+' '+headline(item)).toLocaleLowerCase('tr');
 const [k,cat]=/odev|ödev|gorev|görev|plan/.test(t)?['task','Ödevler ve görevler']:
 /duello|düello|oyundavet/.test(t)?['duel','Sosyal']:
 /takip|takım|mesaj|arkadaş/.test(t)?['team','Sosyal']:
 /enerji/.test(t)?['energy','Ödüller']:
 /lig|sıralama/.test(t)?['cup','Ligler']:
 /rozet|ödül|odul|hediye|sandık|tuy/.test(t)?['medal','Ödüller']:['mail','Duyurular'];
 const d=new Date(itemTime(item)),now=new Date(),yesterday=new Date();
 yesterday.setDate(now.getDate()-1);
 const day=isNaN(d)?'Diğer':d.toDateString()===now.toDateString()?'Bugün':d.toDateString()===yesterday.toDateString()?'Dün':d.toLocaleDateString('tr',{day:'numeric',month:'long',year:'numeric'});
 const label=headline(item),preview=summary(item);
 return {id,k,cat,day,time:isNaN(d)?'':d.toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'}),title:escapeText(label),msg:label===preview?'':escapeText(preview),read:item.okundu||queued,item};
}
function commitAll(){
 clearTimeout(allTimer);
 if(queued){queued=false;void mark('read_all')}
}
function inbox(){
 const host=layer.firstElementChild;
 if(!host.shadowRoot){
  host.attachShadow({mode:'open'}).innerHTML='<style>'+inboxStyle+radarStyle+preferenceStyle+'</style><main></main><dialog></dialog><div role="status" id="toast" hidden></div>';
  host.shadowRoot.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   const {a,f,i}=b.dataset;
   if(a==='home')close();
   if(a==='prefs'){prefsOpen=true;host.scrollTop=0;render();host.shadowRoot.querySelector('[data-a="prefs-back"]')?.focus({preventScroll:true})}
   if(a==='prefs-back'){prefsOpen=false;filter='Tümü';host.scrollTop=0;render();host.shadowRoot.querySelector('[data-a="prefs"]')?.focus({preventScroll:true})}
   if(a==='pref'){const key=b.dataset.key;if(!preferenceGroups.some(g=>g[0]===key))return;const p=readPreferences();p[key]=p[key]===false;try{localStorage.setItem(preferenceKey(),JSON.stringify(p))}catch{return}b.setAttribute('aria-checked',String(p[key]!==false));b.querySelector('.pref-state').textContent=p[key]!==false?'Açık':'Kapalı';}
   if(a==='filter'){filter=f;host.scrollTop=0;render();host.shadowRoot.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'})}
   if(a==='retry')refresh(true);
   if(a==='all'){
    queued=true;render();const toast=host.shadowRoot.querySelector('#toast');
    toast.innerHTML='Tümü okundu işaretlendi <button data-a="undo">Geri al</button>';toast.hidden=false;
    allTimer=setTimeout(()=>{toast.hidden=true;commitAll()},4500);
   }
   if(a==='undo'){queued=false;clearTimeout(allTimer);host.shadowRoot.querySelector('#toast').hidden=true;render()}
   if(a==='item')openMessage(host,inboxRow(items[i],i));
  });
 }
 const app=host.shadowRoot.querySelector('main'),top=host.scrollTop,role=false;
 if(prefsOpen){renderPreferences(host,app);return}
 app.classList.remove('prefs-view');
 const prefs=readPreferences(),rows=()=>items.map(inboxRow).filter(n=>visibleNotice(n.item,prefs)),count=()=>queued?0:rows().filter(n=>!n.read).length;
 const unreadCount=count(),tabs=['Tümü','Okunmamış',...new Set(rows().map(n=>n.cat))],left=app.querySelector('.tabs')?.scrollLeft||0
 const list=rows().filter(n=>filter==='Tümü'||filter==='Okunmamış'&&!n.read||filter===n.cat)
 let body='',lastDay=''
 for(let n of list){
 if(n.day!==lastDay){lastDay=n.day;body+='<div class="group"><h2>'+lastDay+'</h2><small>'+list.filter(x=>x.day===lastDay).length+' bildirim</small></div>'}
 body+='<button class="row '+(n.read?'':'new')+'" data-a="item" data-i="'+n.id+'" style="--accent:'+shapes[n.k][1]+'">'+tile(n.k)+'<span class="msg"><span class="line"><strong>'+n.title+'</strong><time>'+n.time+'</time></span><span class="body">'+n.msg+'</span><span class="tag">'+n.cat+'</span></span></button>'
 }
 app.innerHTML='<header class="bar"><button class="icon" data-a="home" aria-label="Geri">'+line('M39 13 20 32l19 19')+'</button><h1><span class="inbox-radar" aria-hidden="true"></span>Bildirimler</h1><button class="mark" aria-label="Tümünü okundu işaretle" data-a="all" '+(!unreadCount?'disabled':'')+'>'+line('M3 32 15 44 40 17M25 39l7 7 28-29')+(unreadCount?'Tümünü oku':'Okundu')+'</button></header><section class="banner"><div class="intro"><b>'+(unreadCount?unreadCount+' yeni bildirimin var!':'Hepsini okudun!')+'</b><p>'+(unreadCount?(role?'Sınıfından ve ödevlerinden haberler var.':'Papi senin için haberleri topladı.'):'Yeni haberler gelince burada göreceksin.')+'</p></div><i class="spark">✦</i><i class="spark s2">✦</i><i class="spark s3">✦</i><div class="mascot"><img class="inbox-login-papi" src="papi-loading.webp" alt="">'+''+'<div class="envelope">'+svg(shapes.mail[2])+'</div></div></section><nav class="tabs" aria-label="Bildirim filtreleri">'+tabs.map(t=>'<button data-a="filter" data-f="'+t+'" aria-pressed="'+(filter===t)+'" class="'+(filter===t?'active':'')+'">'+t+(t==='Okunmamış'&&unreadCount?'<span>'+unreadCount+'</span>':'')+'</button>').join('')+'</nav>'+(body||'<div class="empty">'+tile('mail')+'<h2>'+(filter==='Tümü'?'Henüz bildirimin yok.':'Bu filtrede bildirim yok.')+'</h2><button class="secondary" data-a="filter" data-f="Tümü">Tüm bildirimleri gör</button></div>')
 app.querySelector('.banner')?.insertAdjacentHTML('afterend','<button class="pref-entry" data-a="prefs"><span class="pref-symbol">⚙</span><span>Bildirim tercihleri</span><span class="pref-chevron">›</span></button>');
 app.querySelector('.tabs').scrollLeft=left;
 host.scrollTop=top;
 if(failed||!last){
 const msg=failed?'Bildirimler yüklenemedi.':'Bildirimlerin yükleniyor…';
 app.querySelector('.intro').textContent=msg;
 const empty=app.querySelector('.empty');if(empty)empty.replaceChildren();
 if(failed)app.querySelector('.tabs').insertAdjacentHTML('afterend','<button class="primary" data-a="retry">Tekrar dene</button>');
 }
}

function openMessage(host,n){
 const box=host.shadowRoot.querySelector('dialog'),item=n.item,at=serial;
 if(box.open)return;
 box.innerHTML='<button class="icon" aria-label="Kapat">'+line('M16 16 48 48M48 16 16 48')+'</button>'+tile(n.k)+'<span class="tag" style="color:'+shapes[n.k][1]+'">'+n.cat+' · '+n.day+' '+n.time+'</span><h2>'+n.title+'</h2>';
 box.append(el('p','',item.metin||''));
 let read=!n.read;
 box.querySelector('button').onclick=()=>box.close();
 box.onclose=()=>{if(read&&at===serial&&host.isConnected)void mark('read',item.sat)};
 const action=hasDestination(item);
 const go=button(action?(item.tur==='odev'?'Ödeve git':'İlgili ekranı aç'):'Tamam',async()=>{
  if(!action){box.close();return}
  go.disabled=true;read=false;
  if(!n.read)await mark('read',item.sat);
  if(at!==serial||!host.isConnected||!box.open)return;
  box.close();close();
  try{if(await navigate(item))return}catch{}
  if(at===serial)detail({...item,title:headline(item)},()=>navigate(item));
 });
 go.className='primary';box.append(go);
 if(!n.read){const keep=button('Okunmadı olarak bırak',()=>{read=false;box.close()});keep.className='secondary';box.append(keep)}
 box.showModal();
}

const preferenceGroups=[
 ['gift','Günlük hediye',['hediye','tuy']],['energy','Enerji',['enerji']],['chest','Sandıklar',['sureSandik']],['achievement','Başarılar ve ödüller',['rozet','odul']],['tasks','Günlük ve haftalık görevler',['gorev']],['reminders','Çalışma hatırlatıcıları',['hatirlatma','calismaHatirlatma']],['stories','Hikâyeler',['hikaye','story']],['social','Arkadaşlar ve takipçiler',['takip','tebrik']],['message','Mesajlar',['mesaj']],['duel','Düello davetleri ve sonuçları',['canliDuelloDavet','canliDuelloSonuc','sanalDuelloSonuc','duello','duelloSonuc','duelloYanit']],['games','Oyun davetleri',['oyunDavet']],['team','Takım etkinlikleri',['takim','takimDavet']],['league','Lig ve sıralama',['lig']],['homework','Ödevler',['odev']],['teacher','Öğretmen bildirimleri',['ogretmen']],['membership','Üyelik ve kampanyalar',['uyelik']],['news','Duyurular',['duyuru']]];
const preferenceKey=()=> 'dm_inbox_display_v1:'+owner.toLocaleLowerCase('tr');
function readPreferences(){try{return JSON.parse(localStorage.getItem(preferenceKey())||'{}')||{}}catch{return {}}}
function visibleNotice(n,p){const group=preferenceGroups.find(g=>g[2].includes(n.tur));return !group||p[group[0]]!==false;}
const preferenceStyle=`
.inbox-login-papi{display:block;width:100%;height:auto;object-fit:contain}.pref-entry{display:flex;align-items:center;text-align:left;gap:10px;width:100%;padding:10px 12px;margin:12px 0 0;border:1px solid #e4def0;background:#faf8ff;color:#5431ac;border-radius:15px;min-height:48px}.pref-symbol{display:grid;place-items:center;border-radius:12px;background:#eee7fc;color:#6536bc;width:34px;height:34px;flex:none;font-size:20px}.pref-chevron{margin-left:auto;font-size:23px}.prefs-view{min-height:100%;padding:0 14px max(18px,env(safe-area-inset-bottom));background:#faf8fe}.pref-head{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:42px minmax(0,1fr) 42px;align-items:center;gap:7px;padding:calc(max(env(safe-area-inset-top,0px),var(--dm-top,0px)) + 10px) 0 12px;background:#faf8fe;border-bottom:1px solid #eee8f5}.pref-head h1{font-size:clamp(17px,5vw,23px);text-align:center;margin:0;line-height:1.2}.pref-head .icon{background:#efe9fa;border:0;box-shadow:none;font-size:24px}.pref-intro{margin:14px 0;font-size:14px;font-weight:650;line-height:1.45;color:#655a7d}.pref-section{font-size:13px;color:#725ca0;margin:17px 3px 9px;font-weight:850}.pref-option{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:white;border:1px solid #e8e2f2;border-radius:17px;padding:11px;min-height:58px;margin-bottom:9px;box-shadow:0 2px #eee9f5}.pref-option b{flex:1;min-width:0;font-size:15px;line-height:1.28;overflow-wrap:normal}.pref-option .pref-state{flex:none;font-size:12px;color:#74648d;background:#eee9f8;border-radius:18px;padding:7px 9px}.pref-option[aria-checked=true] .pref-state{color:#087e67;background:#d6f8eb}.pref-toggle{width:35px;height:21px;border-radius:20px;background:#d8d1e6;position:relative;flex:none}.pref-toggle:after{content:'';position:absolute;width:15px;height:15px;background:white;top:3px;left:3px;border-radius:50%;box-shadow:0 1px 3px #34146135}.pref-option[aria-checked=true] .pref-toggle{background:#1fba91}.pref-option[aria-checked=true] .pref-toggle:after{left:17px}.pref-note{font-size:13px;line-height:1.45;padding:13px;background:#eee9fa;color:#5b4e78;border-radius:14px;margin:14px 0 0}.prefs-view .pref-symbol{font-size:19px}@media(max-width:350px){.pref-option{gap:7px;padding:9px}.pref-option b{font-size:14px}.pref-state{display:none}}
`;
function renderPreferences(host,app){
 const p=readPreferences(),scroll=host.scrollTop;
 app.classList.add('prefs-view');
 app.innerHTML='<header class="pref-head"><button class="icon" data-a="prefs-back" aria-label="Geri">‹</button><h1>Bildirim tercihleri</h1><button class="icon" data-a="home" aria-label="Kapat">×</button></header><p class="pref-intro">Hangi bildirimleri görmek istediğini seç.</p>';
 const symbols=['🎁','⚡','🧰','🏅','✓','⏰','📖','👥','✉','⚔','🎮','🛡','🏆','📚','🏫','★','🔔'];
 preferenceGroups.forEach(([key,title],i)=>{
  if([0,5,6,10,13,15].includes(i))app.append(el('h2','pref-section',({0:'Ödüller ve ilerleme',5:'Hatırlatmalar',6:'Sosyal',10:'Oyunlar ve takımlar',13:'Eğitim',15:'Üyelik ve duyurular'})[i]));
  const b=el('button','pref-option');b.type='button';b.dataset.a='pref';b.dataset.key=key;b.setAttribute('role','switch');b.setAttribute('aria-checked',String(p[key]!==false));b.append(el('span','pref-symbol',symbols[i]),el('b','',title),el('span','pref-state',p[key]!==false?'Açık':'Kapalı'),el('span','pref-toggle'));app.append(b);
 });
 app.append(el('p','pref-note','Bu tercihler cihazdaki uygulama içi bildirim listesini filtreler. Telefonun anlık bildirim izinlerini değiştirmez.'));host.scrollTop=scroll;
}
function render(){
 if(layer&&!history)return inbox();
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
 const allRows=items.filter(n=>resultTypes.has(n.tur));
 if(history){
  x.innerHTML='×';x.setAttribute('aria-label','Kapat');top.querySelector('.dm-center-period')?.remove();
  const period=el('div','dm-d6-period');period.append(el('b','','Son 30 gün'),el('small','',allRows.length+' maç'));panel.append(period);
  const tabs=el('nav','dm-results-tabs');tabs.setAttribute('aria-label','Düello sonuçları');
  for(const [k,t] of [['all','Tümü'],['win','Galibiyet'],['loss','Mağlubiyet'],['draw','Berabere']]){
   const tab=button(t,()=>{duelFilter=k;render();layer?.querySelector('[data-result-filter="'+k+'"]')?.focus();});
   tab.dataset.resultFilter=k;tab.setAttribute('aria-pressed',String(duelFilter===k));tabs.append(tab);
  }panel.append(tabs);
 }
 const list=el('div','dm-center-list');panel.append(list);
 const rows=history?allRows.filter(n=>duelFilter==='all'||duelResult(n).className===duelFilter):items;
 if(failed){list.append(el('p','dm-center-empty','Bağlantı kurulamadı.'),button('Tekrar dene',()=>refresh(true)));}
 else if(!rows.length)list.append(el('p','dm-center-empty',last?(history?(duelFilter==='all'?'Son 30 günde gösterilecek düello sonucu yok.':'Bu kategoride maç yok.'):'Henüz bildirimin yok.'):'Yükleniyor…'));
 else for(const n of rows){
  const style=styles[n.tur]||['🔔','Bildirim'],row=el('div','dm-center-item'+(n.okundu?'':' is-new'));
  const b=el('button','dm-center-row'),icon=el('span','dm-center-icon',style[0]),copy=el('span','dm-center-copy');
  b.type='button';icon.setAttribute('aria-hidden','true');icon.innerHTML=notificationIcon(n.tur);icon.dataset.kind=n.tur;
  const label=headline(n);b.title=label;
  if(history){
   const opponent=String(n.opponent||n.gonderen||'Rakip'),game=duelGame(n);
   if(game.pos!==null){icon.classList.add('dm-d6-game-icon');icon.style.setProperty('--pos',game.pos+'%');icon.replaceChildren();}
   copy.append(el('b','',game.label+' · '+opponent));
   const timestamp=el('time','dm-center-date',date(itemTime(n)));
   copy.append(timestamp);
   const outcome=duelResult(n),points=score(n),result=el('span','dm-center-result '+outcome.className);
   if(points)result.append(el('b','',points.join(' – ')));
   result.setAttribute('aria-label',outcome.label);if(!points)result.append(el('small','',outcome.label));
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
 if(resultTypes.has(n.tur)){
  host.classList.add('dm-d6-result-layer');box.classList.add('dm-d6-result-detail');
  const outcome=n.duelOutcome||duelResult(n),game=duelGame(n),points=score(n);
  const top=el('header','dm-d6-result-head'),x=button('×',()=>host.remove());x.setAttribute('aria-label','Kapat');top.append(el('h3','','Maç detayı'),x);
  const hero=el('div','dm-d6-rays dm-d6-result-hero '+outcome.className);
  const icon=el('div','dm-d6-result-icon',game.pos===null?'⚔':'');if(game.pos!==null){icon.classList.add('dm-d6-game-icon');icon.style.setProperty('--pos',game.pos+'%');}
  hero.append(icon,el('small','',game.label),el('strong','',outcome.label),el('b','',points?points.join(' – '):title));
  const teams=el('div','dm-d6-result-teams');teams.append(el('span','','Sen'),el('span','',String(n.opponent||n.gonderen||'Rakip')));
  box.append(top,hero,teams,el('p','',description),el('time','dm-center-date',date(itemTime(n))));
 }else box.append(el('h3','',title),el('p','',description),el('time','dm-center-date',date(itemTime(n))));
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
 return detail({...item,title:headline(item),duelOutcome:duelResult(item)},action);
}
async function navigate(item){
 if(item.tur==='odev')return openHomework(item.assignmentId);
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
 if(layer&&trigger===anchor){if(history||duelHistory)close();return;}
 if(layer)close(false);
 trigger=anchor;history=duelHistory;parkurInbox=false;prefsOpen=false;
 layer=el('div','dm-center-layer');const panel=el('section','dm-center-panel');
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',history?'Geçmiş Düellolar':'Bildirimler');
 filter='Tümü';duelFilter='all';
 if(history)layer.classList.add('dm-d6-history-layer');
 if(parkurInbox)layer.classList.add('dm-route-inbox-layer');
 if(!history&&!parkurInbox){
 panel.className='dm-inbox-v2';panel.style.cssText='display:block;width:100%;height:100%;margin:0;padding:0;background:white;overflow:auto;overscroll-behavior:contain';
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)||window.webkit?.messageHandlers||window.Capacitor?.isNativePlatform?.())panel.style.setProperty('--dm-top','54px');
 }
 layer.append(panel);layer.addEventListener('pointerdown',e=>{if(e.target===layer)close();});
 document.body.append(layer);anchor.setAttribute('aria-expanded','true');render();(panel.shadowRoot?.querySelector('.icon')||panel.querySelector('.dm-center-close'))?.focus({preventScroll:true});
 if(Date.now()-last>15000)void refresh(true);
}
bell.onclick=()=>open();
function mountSecondary(host){
 if(!host)return;
 reset();if(!owner){host.replaceChildren();return;}
 if(!secondary){
  secondary=bell.cloneNode(true);secondary.querySelector('.dm-lab-art')?.remove();secondary.classList.add('dm-center-bell-secondary');
  secondary.setAttribute('aria-expanded','false');secondary.onclick=()=>open(secondary);
 }
 if(secondary.parentElement!==host)host.append(secondary);
 paintBadge();paintRecentDuelResults();void refresh();
}
function closeSecondary(){if(trigger===secondary||history)close(false);}
document.addEventListener('pointerdown',e=>{if(layer&&!layer.contains(e.target)&&!trigger?.contains(e.target)&&!bell.contains(e.target)&&!secondary?.contains(e.target))close(false);},true);
document.addEventListener('keydown',e=>{
 const dialog=document.querySelector('.dm-center-detail-layer')||layer;
 if(!dialog)return;
 const shadow=dialog.firstElementChild?.shadowRoot;
 if(shadow?.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){if(dialog!==layer)dialog.remove();else close();}
 if(e.key==='Tab'){
  const controls=[...(shadow||dialog).querySelectorAll('button:not([disabled])')].filter(b=>b.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(e.shiftKey&&(shadow||document).activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&(shadow||document).activeElement===last){e.preventDefault();first?.focus();}
 }
});
window.addEventListener('resize',locate);
window.visualViewport?.addEventListener('resize',locate);
window.visualViewport?.addEventListener('scroll',locate);
function mount(hud){reset();if(!eligible())return;if(bell.parentElement!==hud){hud.append(bell);void refresh();}if(layer)requestAnimationFrame(locate);}
function detach(){if(trigger===bell)close(false);bell.remove();}
document.addEventListener('dm:login',()=>{reset();void refresh(true);});document.addEventListener('dm:logout',()=>{document.querySelector('#dmDuelHome .dm-recent26')?.remove();serial++;queued=false;clearTimeout(allTimer);close();clearHomeworkNotice();owner='';session='';items=[];unread=0;pending=null;last=0;paintBadge();bell.remove();secondary?.remove();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});setInterval(()=>{if(bell.isConnected||secondary?.getClientRects().length)void refresh();},120000);
function duelHomeVisible(){const home=document.querySelector('#dmDuelHome');return !!home&&!home.hidden&&!!home.getClientRects().length;}
function refreshDuelPreview(){reset();paintRecentDuelResults();void refresh();}
function duelGame(n){
 const text=[n.mode,n.game,n.oyun,n.title,n.metin].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
 const options=[[/kartopu|\bsnow\b/,'Kartopu',57.142857],[/balık|\bfish\b/,'Balık',71.428571],[/dörtnala|\bgallop\b/,'Dörtnala',85.714286],[/kafa kupası|\bkafa\b/,'Kafa Kupası',100],[/sapan/,'Sapan',28.571429],[/ralli|cümle yarışı|sentence-race/,'Ralli Yap',42.857143],[/canlı yarış|word.race/,'Canlı Yarış',14.285714],[/canlı quiz|\bclassic\b|\bquiz\b/,'Canlı Quiz',0]];
 const game=options.find(([r])=>r.test(text));return game?{label:game[1],pos:game[2]}:{label:'Düello',pos:null};
}
function paintRecentDuelResults(){
 const home=document.querySelector('#dmDuelHome'),ranking=home?.querySelector('.dm-dv3-ranking');
 home?.querySelector('.dm-recent26')?.remove();
 if(!ranking||home.hidden||!eligible()||!session||owner!==who()||session!==token())return;
 const card=el('section','dm-recent26 dm-d6-recent'),header=el('header','dm-recent26-header');
 header.append(el('h3','','Son 5 maç'),el('small','','Detay için sonuca dokun'));card.append(header);
 const rows=items.filter(n=>resultTypes.has(n.tur)).slice(0,5),digits=el('div','dm-d6-digits');
 if(!rows.length)card.append(el('p','dm-recent26-empty',failed?'Sonuçlar yüklenemedi.':last?'Henüz maç yok.':'Yükleniyor…'));
 for(const n of rows){
  const outcome=duelResult(n),points=score(n),b=button(({win:'G',loss:'M',draw:'B'})[outcome.className]||'–',()=>{
   if(!eligible()||owner!==who()||session!==token()||!items.includes(n)||home.hidden||!card.isConnected)return;
   detail({...n,title:headline(n),duelOutcome:duelResult(n)},hasDestination(n)?()=>navigate(n):null);
  });
  b.className='dm-d6-digit '+outcome.className;
  b.setAttribute('aria-label',String(n.opponent||n.gonderen||'Rakip')+' · '+outcome.label+(points?' · '+points.join(' – '):''));
  digits.append(b);
 }
 if(rows.length)card.append(digits);
 ranking.after(card);
}
window.dmNotificationCenter={refreshDuelPreview,mount,mountSecondary,detach,refresh,close,closeSecondary,open:()=>open(),openDuelHistory:anchor=>open(anchor,true),getUnread:()=>unread,unread:()=>unread};
window.DijiMeduPapiWallet?.refresh();
})();