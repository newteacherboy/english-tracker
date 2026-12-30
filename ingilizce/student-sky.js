/* Student-only decoration. Navigation and page state remain owned by the app. */
(()=>{'use strict';
const destinations=['tab-duel-home','tab-dunya','tab-aktiviteler'];
const names=['Düello','Yolum','Oyunlar'];
function mascot(mood){
 const live=window.DMPapi?.html?.(mood,'Papi');
 const intro=window.dmPapiSplash?.characterMarkup?.();
 return intro?.replace('class="dm-papi-character-svg"','class="dm-papi-character-svg dmp m-'+mood+'"')||live||'';
}
const skies=[
 ['#231254','#7138cf','#ff8b8b','havali'],
 ['#0955ad','#24bcdc','#ffdfad','merhaba'],
 ['#331569','#984ce4','#ff97ba','sevinc'],
]
function skyArt(i){
 const stars=Array.from({length:36},(_,j)=>{let x=(j*137+37*i)%420,y=(j*j*13+j*7+41)%488;return j%4?'<circle cx="'+x+'" cy="'+y+'" r="'+(j%3+.6)+'"/>':'<path transform="translate('+x+' '+y+')" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9"/>'}).join('')
 return `<svg class="skyArt" viewBox="0 0 420 780" preserveAspectRatio="none" aria-hidden="true"><defs>
 <linearGradient id="cloudPaint" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#dbdbff"/></linearGradient>
 <linearGradient id="arcPaint"><stop stop-color="white" stop-opacity="0"/><stop offset=".72" stop-color="#fff9bd"/><stop offset="1" stop-color="white"/></linearGradient></defs>
 <g fill="white" class="skyStars">${stars}</g>
 <g fill="#fff" opacity=".12"><path d="M0 44Q83 45 166 0H0Z M420 119Q300 85 251 0H420Z"/><path d="M0 502L60 417L96 472L130 452L219 561L324 439L346 447L400 384L420 416V780H0Z"/></g>
 <g fill="white" opacity=".28"><path d="M-10 612V388Q36 379 49 424Q103 410 118 466Q195 458 214 544Q238 475 310 490Q311 427 376 432Q382 382 432 368V780H-10Z"/></g>
 <path class="skyTrail" d="M-25 490C-13 348 426 356 384 205Q367 163 308 174" fill="none" stroke="url(#arcPaint)" stroke-width="4" stroke-linecap="round" pathLength="1"/>
 <path fill="#fff" opacity=".38" d="M0 502Q60 475 84 545Q145 528 165 587Q235 561 277 596Q288 514 351 536Q371 473 420 482V780H0Z"/>
 <path fill="url(#cloudPaint)" d="M0 547Q42 539 58 596Q110 583 128 626Q186 612 210 652Q234 627 272 632Q290 582 338 599Q359 535 420 546V780H0Z"/>
 <path fill="white" d="M0 651Q55 611 96 674Q131 664 166 693Q208 661 260 692Q283 645 340 658Q374 608 420 637V780H0Z"/></svg>`
}

const skyCss=`.flight{position:absolute;inset:0;z-index:3;overflow:hidden;isolation:isolate;container-type:size;background:radial-gradient(ellipse 70% 45% at 50% 40%,#ffffff3d,transparent),linear-gradient(var(--night),var(--mid) 44%,var(--dawn) 77%);color:white;text-align:center;animation:flyCurtain var(--duration) both}
.skyArt{position:absolute;width:100%;height:100%;inset:0;overflow:visible}.skyStars{animation:sparkleSky .65s infinite alternate ease-in-out}.skyTrail{stroke-dasharray:1;animation:paintTrail .58s ease-out both;filter:drop-shadow(0 0 4px #fffaa7)}
.skyBrand{position:absolute;top:calc(7% + env(safe-area-inset-top,0px));width:100%;font-size:22px;font-weight:900;letter-spacing:-1px;text-shadow:0 2px 5px #1e175b4d}.skyBrand span{color:#92ffe9}
.flyingPapi{width:min(56cqw,35cqh);position:absolute;top:39%;left:50%;translate:-50% -50%;animation:flyIn .48s cubic-bezier(.21,.85,.32,1.19) both}.flight .live{width:100%;filter:drop-shadow(0 14px 11px #23104745);animation:papiGlide 1.3s .4s ease-in-out infinite;pointer-events:none}.halo{position:absolute;inset:-25%;background:radial-gradient(closest-side,#fff9cbcf,#ffedac4d 62%,transparent);border-radius:50%}
.flightBadge{position:absolute;bottom:9%;right:-5%;width:33%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#fff,#f2edff);border:3px solid #fff;box-shadow:0 5px 0 #fff8,0 9px 19px #38146442;animation:badgeIn .32s .2s cubic-bezier(.22,.67,.37,1.43) both}.flightBadge .gem{width:85%;height:85%}.flyingPapi>span{position:absolute;left:-8%;top:35%;font-size:32px;color:#fff8b3;filter:drop-shadow(0 0 9px #fff29e);animation:sparkleSky .43s infinite alternate}.flyingPapi>span:last-child{top:11%;left:94%;font-size:23px;animation-delay:-.35s}
.arrival{position:absolute;top:61%;width:100%;animation:arriving .29s .16s ease-out both}.arrival h1{font-size:min(10.2cqw,6.5cqh);font-weight:900;color:white;text-shadow:0 3px 0 #29215b44,0 3px 14px #2614469e;-webkit-text-stroke:.035em}.sparkline{display:flex;justify-content:center;gap:11px;align-items:center;margin-top:4px;font-size:21px;color:#fffad4;text-shadow:0 1px 8px #d0811c}.sparkline i{height:2px;width:14%;background:linear-gradient(90deg,transparent,#fff)}.sparkline i:last-child{rotate:180deg}
@keyframes flyCurtain{0%{clip-path:circle(1% at var(--dest) 100%)}16%,78%{transform:translateY(0);clip-path:circle(150% at var(--dest) 100%);opacity:1}100%{opacity:0;transform:translateY(-24px)}}
@keyframes flyIn{0%{transform:translate(var(--from),70px) scale(.6) rotate(-13deg);opacity:0}100%{transform:none}}
@keyframes papiGlide{50%{transform:translateY(-10px) rotate(3deg)}}
@keyframes badgeIn{0%{transform:scale(.2) rotate(-24deg);opacity:0}100%{transform:scale(1)}}
@keyframes paintTrail{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sparkleSky{from{opacity:.38}to{opacity:1}}
@keyframes arriving{from{opacity:0;transform:translateY(12px)}}
@keyframes tabGlow{from{box-shadow:inset 0 0 15px #dbc7ff}}

.flight{font:900 16px Nunito,system-ui,sans-serif}
.live{aspect-ratio:400/440;position:relative}
.gem{display:block;background-repeat:no-repeat;background-size:600% auto}
.arrival h1{margin:0;letter-spacing:-.03em}
`;
let active=null,timer=0;
function dismiss(){clearTimeout(timer);active?.remove();active=null}
function start(button,i){
 const nav=button.closest('#bottomNavMobile');
 const rect=nav.getBoundingClientRect();
 if(rect.top<190||rect.top>=innerHeight||rect.width<250)return;
 const [a,b,c,m]=skies[i],duration=1080;
 const frame=document.createElement('div');
 const host=document.createElement('div');
 host.setAttribute('aria-hidden','true');
 host.id='dmStudentSky';
 host.style.cssText='pointer-events:none;position:fixed;inset:0 0 auto;height:'+rect.top+'px;z-index:2147482990;overflow:hidden';
 const root=host.attachShadow({mode:'open'});
 const style=document.createElement('style');
 const markup=mascot(m);
 if(!markup)return;
 style.textContent=skyCss+(document.getElementById('dmPapiCss')?.textContent||'');
 const live=()=>'<div class="live">'+markup+'</div>';
 const navIcon=()=>'<i class="gem"></i>';
 const r=button.getBoundingClientRect(),x=r.left+r.width/2;
 frame.className='flight';
 frame.style.cssText='--night:'+a+';--mid:'+b+';--dawn:'+c+';--dest:'+x+'px;--from:'+(i===0?'-80px':'75px')+';--duration:'+duration+'ms';
 frame.innerHTML=skyArt(i)+'<div class="skyBrand">Diji<span>Medu</span></div><div class="flyingPapi"><div class="halo"></div>'+live(m)+'<div class="flightBadge">'+navIcon(i)+'</div><span>✦</span><span>✦</span></div><div class="arrival"><h1>'+names[i]+'</h1><div class="sparkline"><i></i>✦<i></i></div></div>';
 const gem=frame.querySelector('.gem'),icon=button.querySelector('.dm-nv2');
 const img=icon&&getComputedStyle(icon,'::before').backgroundImage;
 if(img&&img!=='none'){gem.style.backgroundImage=img;gem.style.backgroundPosition=i*20+'% center'}
 else gem.textContent=['⚔️','🚩','🎮'][i];
 root.append(style,frame);active=host;document.body.append(host);
 timer=setTimeout(dismiss,duration);
}
document.addEventListener('click',e=>{
 const button=e.target.closest?.('#bottomNavMobile .bn-item[data-ekran]');
 if(!button)return;
 dismiss();
 const i=destinations.indexOf(button.dataset.ekran);
 if(i<0||button.disabled||button.hasAttribute('data-menu-selected')||button.getAttribute('aria-disabled')==='true'||window.dmTeacherPortalMode||document.documentElement.classList.contains('dm-teacher-portal')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 start(button,i);
},true);
document.addEventListener('dm:logout',dismiss);
window.addEventListener('pagehide',dismiss);
window.addEventListener('popstate',dismiss);
})();
