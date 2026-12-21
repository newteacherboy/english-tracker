/* Full-screen subscription scenes. Preserve the existing per-account schedule. */
(() => {
'use strict';
if (window.dmProPromoSheet) return;

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const BROWSE_DELAY_MS = 120000;
const PREVIEW_DELAY_MS = 4000;
const PREVIEW_ACCOUNT = 'teachermert';
const STORAGE_PREFIX = 'dm.proPromo.v1:';
const BILLING_URL = 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';
const PLAN_RECHECK_MS = 60_000;
const canPromote = plan => plan === 'free' || plan === 'pro';
let planCheck = null;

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

const data=[
['Portal','PREMIUM PRO','Enerjin sonsuz olsun!','Sınırsız enerjiyle bir sonraki durağa ne zaman geçeceğine sen karar ver.','Sınırsız enerjiyi keşfet'],
['Sörf','PRO & PREMIUM PRO','Bir dalga daha!','Dalga Sörfü’nde yeni kelimeleri yakala. Pro ile her gün daha fazla tur oyna.','Oyun haklarını karşılaştır'],
['Atari','PREMIUM PRO','Rövanşa var mısın?','Sınırsız düello hakkıyla arkadaşlarınla dilediğin kadar İngilizce pratiği yap.','Düello avantajını gör'],
['Mektup','PAPİ’DEN SANA','Bugün nereye uçalım?','Biraz parkur, biraz oyun… Pro ile İngilizceye reklamsız devam et.','Pro’yu keşfet'],
['Sahne','PREMIUM PRO','Sahne senin!','Sınırsız enerji, sınırsız düello ve reklamsız öğrenme tek pakette.','Tüm avantajları gör']]

const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const bird=(x,y,w,cl)=>'<g transform="translate('+x+' '+y+')"><g class="'+cl+'">'+papi().replace('<svg ','<svg width="'+w+'" height="'+w*.92+'" ')+'</g></g>'
const bolt='<path fill="#ec7a13" stroke="#ffd140" stroke-width="6" stroke-linejoin="round" d="M10-50L-34 8H-4L-12 51L36-12H6Z"/><path fill="#fff89d" d="M10-50L-34 2H2L-12 45L36-18H3Z"/>'
const star='<path d="M0-22Q3-3 20 0Q3 3 0 22Q-3 3-20 0Q-3-3 0-22" fill="#fff9ae"/>'
const rays='<g class="turn">'+repeat(24,i=>'<path transform="rotate('+i*15+' 320 190)" d="M320 190L230-700H410Z" fill="#ffffff0d"/>')+'</g>'
const scenes=[
()=>rays+'<circle cx="320" cy="187" r="162" fill="#311288" stroke="#a491ff" stroke-width="14"/><g class="spin"><circle cx="320" cy="187" r="160" stroke="#90fffa" stroke-dasharray="92 15 12 15" stroke-width="9" fill="none"/><circle cx="320" cy="187" r="139" stroke="#d28aff" stroke-dasharray="32 8" stroke-width="3" fill="none"/></g>'+bird(130,6,380,'zoom')+'<g transform="translate(320 299)"><g class="pop"><path d="M0 0C-125-162-125 162 0 0S125 162 0 0" fill="none" stroke="#d76518" stroke-width="32"/><path d="M0-7C-125-169-125 155 0-7S125 155 0-7" stroke="#ffe85c" stroke-width="25" fill="none"/></g></g>'+[110,526].map((x,i)=>'<g transform="translate('+x+' '+(i?115:228)+') rotate('+(i?17:-18)+')"><g class="bob">'+bolt+'</g></g>').join(''),
()=>'<circle cx="414" cy="134" r="110" fill="#fff5a1"/><g fill="white"><path d="M-50 143Q-45 105 13 114Q54 17 123 106Q168 84 195 143Z"/><path d="M478 173Q490 130 530 142Q563 69 620 143Q680 129 699 173Z"/></g><path fill="#118bde" stroke="white" stroke-width="12" d="M-85 328Q55 376 125 231Q176 122 291 151Q171 187 239 257Q290 315 467 272Q602 228 747 340Q400 406-85 328"/><path fill="#28ebdd" d="M-33 340Q126 323 138 245Q202 378 574 297Q455 392-33 340"/><g class="slide"><g class="surf"><ellipse cx="316" cy="287" rx="188" ry="31" transform="rotate(-10 316 287)" fill="#ff5b52" stroke="#ffde49" stroke-width="11"/>'+bird(145,-2,314,'bob')+'</g></g>',
()=>'<g class="drop"><rect x="92" y="5" width="456" height="337" rx="42" fill="#6636cc" stroke="#100e2a" stroke-width="12"/><rect x="114" y="27" width="412" height="269" rx="28" fill="#160f37" stroke="#fc79db" stroke-width="7"/>'+repeat(9,i=>'<path d="M120 '+(60+i*26)+'h399" stroke="#493075"/>')+'<text x="150" y="75" fill="#baff46" font-size="25">P1</text><text x="450" y="75" fill="#ff79cc" font-size="25">P2</text>'+bird(180,25,280,'pop')+'<path d="M110 285H530L596 344V366H44V344Z" fill="#955cff" stroke="#321863" stroke-width="9"/><path d="M144 319V264" stroke="#dadcff" stroke-width="16"/><circle cx="144" cy="250" r="31" fill="#ff326c"/><circle cx="135" cy="240" r="10" fill="#ffbbdd"/>'+repeat(3,i=>'<ellipse cx="'+(380+i*60)+'" cy="318" rx="24" ry="15" fill="'+['#4df5e4','#ff5dc8','#baff46'][i]+'" stroke="#39165a" stroke-width="5"/>')+'</g>',
()=>'<g class="slide"><path d="M85 152L320 0L555 152V363H85Z" fill="#b53946" stroke="#fff4bc" stroke-width="12" stroke-linejoin="round"/>'+bird(141,-27,358,'drop')+'<path d="M85 152L320 301L555 152V363H85Z" fill="#fff0bb"/><path d="M85 363L320 225L555 363Z" fill="#ffdb85"/><circle cx="320" cy="272" r="61" fill="#fd6655" stroke="#bd3744" stroke-width="6"/><g transform="translate(320 275) scale(.75)">'+bolt+'</g></g>',
()=>'<path d="M50-100L100-100L545 320H206Z M590-100L540-100L95 320H434Z" fill="#ffdf942b"/><ellipse cx="320" cy="330" rx="245" ry="46" fill="#ffb547"/><ellipse cx="320" cy="318" rx="245" ry="40" fill="#fff2ac"/>'+bird(155,28,330,'pop')+'<g class="drop"><path d="M267 63L251 6L291 35L320-8L349 35L389 6L373 63Z" fill="#ffbd36" stroke="#fff3a2" stroke-width="7"/><circle cx="320" cy="37" r="10" fill="#ed3b44"/></g>'+[0,1].map(i=>'<g transform="translate('+640*i+' 0) scale('+(1-i*2)+' 1)"><g class="curtain" style="transform-origin:left center"><path d="M-600-500H240Q186 117 26 153L105 390H-600Z" fill="#9e1437" stroke="#ffbf52" stroke-width="9"/>'+repeat(6,j=>'<path d="M'+(155-j*55)+'-200Q100 68 '+(10-j*60)+' 153L'+(82-j*60)+' 390" stroke="#6a0a31" stroke-width="24" fill="none"/>')+'</g></g>').join('')
]

const CARDS=data.map(([name,plan,title,lead,cta],i)=>({id:['portal','surf','arcade','letter','stage'][i],title,lead,cta,want:p=>p==='free'&&[1,3].includes(i)?'pro':'premium_pro'}));
const skin="@keyframes wave{from{transform:rotate(-32deg)}to{transform:rotate(19deg)}}@keyframes talk{50%{transform:scaleY(.35)}}@keyframes blink{0%,42%,46%,89%,93%,100%{transform:scaleY(1)}44%,91%{transform:scaleY(.05)}}@keyframes nod{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}@keyframes fly{0%,100%{transform:translateY(-6px)}50%{transform:translateY(10px)}}@keyframes shine{0%,100%{opacity:.25;scale:.5}50%{opacity:1;scale:1.2}}@keyframes shoot{0%,65%{opacity:0;transform:rotate(-25deg)}70%{opacity:1}90%,100%{opacity:0;transform:translate(-60vw,30vw) rotate(-25deg)}}\n*{box-sizing:border-box}dialog{margin:0;font:700 17px Nunito,system-ui,sans-serif;background:#160c33;color:white;text-align:center}button{border:0;font:inherit;color:inherit;background:none;cursor:pointer;padding:10px 16px;border-radius:40px}button:hover{filter:brightness(1.1);background:#ffffff19}button:active{scale:.96}header{position:relative;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:16px 4%;background:#130e29;color:white;gap:8px}strong{font-size:26px;letter-spacing:-1px}strong span{color:#ff726f}nav{display:flex;gap:4px}nav button{color:#c5bfdc;font-size:15px}nav button.on{background:#fff;color:#291855}#replay,#close{font:28px/1 system-ui;padding:6px;width:44px;height:44px;background:#ffffff19}\nmain{isolation:isolate;position:relative;overflow:hidden;min-height:calc(100svh - 76px);display:flex;align-items:center;justify-content:center;flex-direction:column;padding:20px 18px 24px;--accent:#ffe769;--ink:#30145c;background:radial-gradient(ellipse at 50% 31%,#973af7,#431c9d 38%,#180d4a 77%)}\n.s1{background:linear-gradient(#53cef9 0%,#a0f3fe 38%,#fff3c7 70%);color:#063e63;--accent:#ff6656;--ink:white}\n.s2{background:radial-gradient(ellipse at top,#443379,#10142c 70%);--accent:#b9ff57;--ink:#161937}\n.s3{background:radial-gradient(ellipse at top,#ffb291,#ff644f 62%);--accent:#273672;--ink:white}\n.s4{background:radial-gradient(ellipse at 50% 20%,#af3f51,#4a0e28 50%,#210c23);--ink:#53132b}\n.art{width:min(94vw,72svh,690px);aspect-ratio:640/375;position:relative;flex:none}\n.art>svg,.bg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.bg{z-index:-2}\n.bird{width:100%;filter:drop-shadow(0 10px 0 #13092d21)}.fly{animation:fly 2.3s infinite}.eye{animation:blink 3.9s infinite;transform-origin:0 -4px}.head{animation:nod 3.1s infinite}.left,.right{animation:wave .6s infinite alternate ease-in-out;transform-origin:-75px 0}.right{animation-delay:-.38s}\n.copy{position:relative;animation:rise .55s .45s both}small{display:inline-block;letter-spacing:2.8px;color:var(--accent);font-size:14px}.s1 small{color:#a83424}.s3 small{color:#912735}h1{font-size:clamp(36px,6.4svh,80px);margin:8px 0;line-height:1.04;letter-spacing:-.045em;-webkit-text-stroke:.018em}p{font-size:clamp(16px,2.4svh,22px);max-width:520px;line-height:1.38;margin:12px auto 23px;text-wrap:balance}.cta,#back{background:var(--accent);color:var(--ink);box-shadow:0 6px #0003,inset 0 -4px #0002;padding:17px 32px 19px;font-size:20px;border-radius:20px;min-width:min(80vw,310px);position:relative;overflow:hidden}.cta:after{content:'';position:absolute;background:#fff7;width:32px;inset:-15px auto -15px -80px;transform:skewX(-22deg);animation:glint 4s 1s infinite}.later{display:block;margin:12px auto 0;font-size:16px}.s3 .copy{background:#fffaeb;color:#352654;padding:25px 30px 10px;rotate:-2deg;border-radius:16px;box-shadow:0 8px #7f263744;max-width:94vw}.s3 h1{font-size:clamp(30px,5vh,58px)}.s3 .art{width:min(78vw,56svh,490px)}.s2 h1{color:var(--accent);text-transform:uppercase;text-shadow:0 5px #7134b6}.s4 h1{font:italic bold clamp(40px,7vh,78px)/1 Georgia;color:#ffe7a6}.s4 .cta{border-radius:60px}\ndialog{border:0;border-radius:28px;padding:32px 24px 24px;color:#261749;width:min(92vw,430px)}dialog::backdrop{background:#0e0526aa;backdrop-filter:blur(7px)}dialog small{color:#7343bd}article{background:#f4f0ff;padding:17px;border-radius:16px;text-align:left;margin-top:10px}article b{font-size:21px;color:#6730c2}dialog p{font-size:16px;margin:10px 0}#close{position:absolute;right:8px;top:8px}#back{background:#421a90;color:white;min-width:80%}\n.spin,.pop,.star,.bob,.turn,.zoom,.slide,.drop,.surf,.curtain{transform-box:fill-box;transform-origin:center}.spin{animation:spin 16s linear infinite}.turn{animation:spin 24s linear infinite reverse}.pop{animation:pop .85s cubic-bezier(.2,1.55,.45,1) both}.zoom{animation:zoom 1.15s both}.star{animation:shine 1.8s infinite ease-in-out}.bob{animation:bob 3s infinite ease-in-out}.slide{animation:slide .84s both}.drop{animation:drop .85s both}.surf{animation:surf 3.5s infinite ease-in-out}.curtain{animation:curtain 1s ease-out both}.particle{position:absolute;z-index:-1;animation:drift 6s linear infinite;pointer-events:none}\n@keyframes drift{from{translate:0 25vh;opacity:0}40%{opacity:.7}to{translate:40px -30vh;opacity:0}}@keyframes rise{from{translate:0 30px;opacity:0}}@keyframes glint{30%,100%{left:135%}}@keyframes spin{to{rotate:360deg}}@keyframes pop{from{scale:.05;opacity:0}}@keyframes zoom{from{scale:0;rotate:-140deg}65%{scale:1.21;rotate:9deg}}@keyframes bob{50%{translate:0 -12px;rotate:3deg}}@keyframes slide{from{translate:-125vw 70px;rotate:-25deg}}@keyframes drop{from{translate:0 -80vh}70%{translate:0 15px}}@keyframes surf{50%{translate:40px -18px;rotate:-9deg}}@keyframes curtain{from{scale:3 1}}\n@media(max-width:770px){header{flex-wrap:wrap;padding:7px 12px 10px;gap:4px}nav{order:3;width:100%;justify-content:space-evenly}nav button{padding:9px 6px;font-size:clamp(12px,3.5vw,16px)}strong{font-size:22px}main{min-height:calc(100svh - 103px)}h1{font-size:clamp(33px,9.3vw,52px)}.art{width:min(105vw,64svh)}.s3 .copy{padding:17px 13px 6px}p{font-size:17px}small{font-size:12px}}\n@media(prefers-reduced-motion:reduce){*,*:after{animation:none!important}}\n\n#stage .copy p{margin:12px auto 23px;font-size:clamp(16px,2.4svh,22px)}#stage .copy{max-width:100%}#stage .cta{min-width:min(100%,310px);max-width:100%}@media(max-height:700px){#stage .art{width:min(84vw,48svh)}#stage .s3 .art{width:min(70vw,40svh)}#stage .cta{padding:14px;font-size:17px}#stage .s3 .copy{padding:16px 16px 6px}}dialog#stage{position:fixed;inset:0;border:none;padding:0;height:100%;width:100%;max-height:none;max-width:none;overflow:auto;overscroll-behavior:contain;z-index:2147483647;border-radius:0;color:white;background:#160c33}\n#stage::backdrop{background:#160c33}\n#stage main{min-height:100%;padding:calc(48px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom))}\n.exit{position:fixed;right:max(14px,env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));font:28px/1 system-ui;color:white;background:#190f3b77;width:44px;height:44px;padding:0;z-index:2}\n.exit:hover{background:#190f3baa}\n#stage .next{display:block;margin:auto;background:#21144499;color:white}\n@media(max-height:680px){#stage .art{width:min(93vw,55svh)}#stage p{margin:8px auto 14px}#stage h1{font-size:30px}#stage .later{margin-top:5px}}\n@media(orientation:landscape) and (max-height:520px){#stage main{flex-direction:row}#stage .art{width:41vw}#stage .copy{width:50vw}#stage .cta{min-width:0}}\n";
function paint(main,current,member){
 const [,plan,title,lead,action]=data[current];
 main.className='s'+current;
  main.innerHTML=repeat(32,i=>'<i aria-hidden="true" class="particle" style="left:'+i*37%100+'%;top:'+i*53%100+'%;animation-delay:-'+i*.73+'s;color:'+(current===2?'#ceff62':'white')+'">'+['✦','○','▪','♥','✧'][current]+'</i>')+'<div class="art" aria-hidden="true"><svg viewBox="0 0 640 375">'+scenes[current]()+repeat(8,i=>'<g transform="translate('+(i%2?548+i*9:90-i*12)+' '+(50+i*79%273)+')"><g class="star" style="animation-delay:-'+i*.39+'s">'+star+'</g></g>')+'</svg></div><section class="copy"><small>'+plan+'</small><h1>'+title+'</h1><p>'+lead+'</p><button class="cta">'+action+'</button><button class="later">Şimdilik geç</button></section>'
 if(member==='pro'&&[1,3].includes(current)){
  main.querySelector('small').textContent='PREMIUM PRO';
  main.querySelector('p').textContent=current===1?'Premium Pro ile Dalga Sörfü’nde istediğin kadar tur oyna.':'Pro’nun reklamsız deneyimine sınırsız enerji ve düello hakkı ekle.';
  main.querySelector('.cta').textContent='Premium Pro’yu keşfet';
 }
}
const who = () => (typeof aktifOgrenciAdi !== 'undefined' ? String(aktifOgrenciAdi || '').trim() : '');
const token = () => localStorage.getItem('ing_token') || '';
const isPreviewAccount = () => who().toLowerCase() === PREVIEW_ACCOUNT;

function verifiedPlan(ownerToken) {
  if (planCheck?.token === ownerToken && (planCheck.pending || (!canPromote(planCheck.plan) && Date.now() < planCheck.expires))) {
    return planCheck.pending || Promise.resolve(planCheck.plan);
  }

  const check = { token: ownerToken, plan: '', pending: null, expires: 0 };
  planCheck = check;
  check.pending = Promise.resolve().then(async () => {
    const response = await fetch(BILLING_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'x-diji-token': ownerToken },
      body: JSON.stringify({ action: 'status' }),
      signal: AbortSignal.timeout?.(12_000)
    });
    if (!response.ok) return '';
    const status = await response.json();
    if (status.ok !== true || status.role !== 'student') return '';
    if (status.plan === 'premium_pro' || status.limits?.unlimitedEnergy === true) return 'premium_pro';
    return canPromote(status.plan) ? status.plan : '';
  }).catch(() => '').then(plan => {
    check.pending = null;
    check.plan = plan;
    check.expires = Date.now() + PLAN_RECHECK_MS;
    return planCheck === check && token() === ownerToken ? plan : '';
  });
  return check.pending;
}

function isTeacherView() {
  if (window.dmTeacherPortalMode === true) return true;
  const name = who().toLowerCase();
  if (!name || name === 'teacher') return true;
  if (sessionStorage.getItem('ing_ogr_token') && !token()) return true;
  return false;
}

function readState(owner) {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_PREFIX + owner.toLowerCase()) || '{}');
    return {
      lastShownAt: Number(raw.lastShownAt) || 0,
      nextIndex: Number.isInteger(raw.nextIndex) ? ((raw.nextIndex % CARDS.length) + CARDS.length) % CARDS.length : 0
    };
  } catch {
    return { lastShownAt: 0, nextIndex: 0 };
  }
}

function saveState(owner, state) {
  try {
    localStorage.setItem(STORAGE_PREFIX + owner.toLowerCase(), JSON.stringify(state));
  } catch {}
}

function busyOnScreen() {
  if (document.hidden || isTeacherView() || window.dmGuestMode || window.dmPapiJourney?.active?.() || document.getElementById("dmLevelUp") || document.documentElement.classList.contains("dm-game-playing")) return true;
  if (window.dmPapiNotices?.blocked?.() || window.dmPapiNotices?.inActivity?.()) return true;
  if (window.dmNoticeSurface?.busy?.()) return true;
  const cls = document.body.classList;
  if (cls.contains('dm-play-session') || cls.contains('dm-game-viewport') || cls.contains('fg-game-locked') || cls.contains('kg-active')) return true;
  if (document.getElementById('dmProPromoSheet')) return true;
  const dialogs = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],.rubric-modal,.game-overlay,.dm-perde,.dmb-veil,.dmu-veil,#genelSonucOverlay.acik')];
  return dialogs.some(el => el.isConnected && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none');
}

function openPlans(source, want) {
  if (window.DMSatis?.planlar) {
    window.DMSatis.planlar(source, want);
  } else if (typeof window.dmAndroidOpenPlans === 'function') {
    window.dmAndroidOpenPlans(source);
  } else {
    window.yoToast?.('Paket detaylarını Mağaza bölümünden inceleyebilirsin.');
  }
}

let activeOwner = '';
let sessionStartedAt = Date.now();
let previewDoneThisSession = false;

async function showCard(index, { preview = false } = {}) {
  const owner = who();
  const ownerToken = token();
  if (!owner || !ownerToken || isTeacherView() || window.dmGuestMode) return null;
  const plan = await verifiedPlan(ownerToken);
  if (!canPromote(plan)) return null;
  if (planCheck?.token !== ownerToken || planCheck.plan !== plan) return null;
  if (owner !== who() || ownerToken !== token() || busyOnScreen()) return null;

  const safeIndex = ((index % CARDS.length) + CARDS.length) % CARDS.length;
  const card = CARDS[safeIndex];

  const el=document.createElement('div');
  el.id='dmProPromoSheet';
  el.dataset.promoCard=card.id;
  const root=el.attachShadow({mode:'open'});
  root.innerHTML='<style>'+skin+'</style><dialog id="stage" aria-label="DijiMedu üyelik paketleri"><main tabindex="-1" autofocus></main><button class="exit" aria-label="Kapat">×</button></dialog>';
  const modal=root.querySelector('dialog'),main=root.querySelector('main');
  paint(main,safeIndex,plan);
  function close(){
    if(preview)previewDoneThisSession=true;
    modal.close?.();el.remove();
  }
  root.querySelector('.exit').onclick=main.querySelector('.later').onclick=close;
  modal.oncancel=e=>{e.preventDefault();close()};
  main.querySelector('.cta').onclick=()=>{
    close();
    if(owner===who()&&ownerToken===token()&&!isTeacherView()&&!window.dmGuestMode)openPlans('pro-promo:'+card.id,card.want(plan));
  };
  if(preview&&safeIndex+1<CARDS.length){
    const next=document.createElement('button');
    next.className='next';next.textContent='Sonraki tasarım ('+(safeIndex+2)+'/5)';
    next.onclick=()=>{close();void showCard(safeIndex+1,{preview:true})};
    main.querySelector('.copy').append(next);
  }
  document.body.append(el);
  if(modal.showModal)modal.showModal();else modal.setAttribute('open','');
  main.focus({preventScroll:true});
  if(!preview)saveState(owner,{lastShownAt:Date.now(),nextIndex:(safeIndex+1)%CARDS.length});
  return el;
}
function tick() {
  const owner = who();
  if (!owner || !token()) {
    activeOwner = '';
    return;
  }
  if (owner.toLowerCase() !== activeOwner) {
    activeOwner = owner.toLowerCase();
    sessionStartedAt = Date.now();
    previewDoneThisSession = false;
  }
  if (busyOnScreen()) return;

  if (isPreviewAccount()) {
    if (previewDoneThisSession) return;
    if (Date.now() - sessionStartedAt < PREVIEW_DELAY_MS) return;
    void showCard(0, { preview: true });
    return;
  }

  if (Date.now() - sessionStartedAt < BROWSE_DELAY_MS) return;

  const state = readState(owner);
  if (state.lastShownAt && Date.now() - state.lastShownAt < THREE_DAYS_MS) return;

  void showCard(state.nextIndex);
}

document.addEventListener('dm:login', () => {
  planCheck = null;
  activeOwner = '';
  sessionStartedAt = Date.now();
  previewDoneThisSession = false;
  document.getElementById('dmProPromoSheet')?.remove();
});

window.addEventListener('dm:plan', event => {
  planCheck = null;
  if (event.detail?.plan === 'premium_pro' || event.detail?.limits?.unlimitedEnergy === true) {
    document.getElementById('dmProPromoSheet')?.remove();
  }
});

setInterval(tick, 5000);
setTimeout(tick, 4500);

window.dmProPromoSheet = {
  verifiedStudentPlan: () => {
    const ownerToken = token();
    return ownerToken && !isTeacherView() && !window.dmGuestMode ? verifiedPlan(ownerToken) : Promise.resolve('');
  },
  cards: CARDS,
  preview: (index = 0) => showCard(index, { preview: true })
};
})();
