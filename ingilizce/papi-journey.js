/* Papi first session. No lesson, points or entitlement state is written here. */
(()=>{
'use strict';
if(window.dmPapiJourney)return;
const $=id=>document.getElementById(id), visible=el=>!!el?.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const who=()=>typeof aktifOgrenciAdi!=='undefined'?String(aktifOgrenciAdi||''):'';
function context(){
 try{
  if(window.dmSmartboardMode||window.dmGuestMode||window.dmAccountSwitchPending)return null;
  if(window.dmParentWorkspace)return window===window.top&&{channel:'parent',credential:localStorage.getItem('dm_parent_session_v1')};
  if(window.dmTeacherPortalMode||who().toLowerCase()==='teacher'){
   const credential=window.dmTeacherPortalMode?window.dmTeacherPortalSession?.teacherToken||sessionStorage.getItem('ing_ogr_token'):sessionStorage.getItem('ing_ogr_token');
   return {channel:'teacher',credential};
  }
  if(!who()||typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)return null;
  return {channel:'student',credential:localStorage.getItem('ing_token'),name:who()};
 }catch{return null}
}
function same(a,b=context()){return !!a?.credential&&a.channel===b?.channel&&a.credential===b.credential&&a.name===b.name}
let active=null,loading=null,checked=null,account=null,role=0,admin=false,step=0,count=0,ctx,root,main,host,closeTimer,guide,guideTimer,guard;

const isActive=()=>!!host?.isConnected;
const prior=window.dmPapiTour?.active;
if(window.dmPapiTour)window.dmPapiTour.active=()=>isActive()||!!prior?.();
function ready(a){
 if(!same(a)||document.hidden||isActive()||document.querySelector('dialog[open]'))return false;
 if([...document.querySelectorAll('#dmCharacterBuilder,.ka-perde,#dmBootSplash,#dmDiscovery,#dmStartPlacement,#dmStartingChoice,#dmPlacementExam,#dmStoryLesson,#genelSonucOverlay.acik,#dmEmailVerification,#dmRouteChoice,.game-modal-overlay.active')].some(visible))return false;
 if(a.channel==='parent')return !!document.querySelector('#parentApp .pc-nav,#parentApp [data-action="add"],#parentApp .pc-empty');
 if(a.channel==='teacher')return window.dmTeacherPortalMode?visible($('tpTeacherHome')):visible($('panel-alani'));
 return visible($('panel-alani'))&&typeof yo!=='undefined'&&!!yo?.karakter?.cins;
}
async function claim(a,milestone=''){
 const url=typeof SUPABASE_URL==='string'?SUPABASE_URL:'https://nxfqlutulxqzqgwewssd.supabase.co';
 const key=typeof SUPABASE_ANON_KEY==='string'?SUPABASE_ANON_KEY:'sb_publishable_K9h4CnyaL8xb8B98o8aaFw_s9cMikuF';
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),7000);
 try{
 const response=await fetch(url+'/rest/v1/rpc/dm_papi_welcome_v2_claim',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({channel:a.channel,credential:a.credential,milestone}),signal:abort.signal});
 if(!response.ok)throw Error('intro unavailable');
 return await response.json();
 }finally{clearTimeout(timer)}
}
async function check(){
 const a=context();if(!a?.credential||same(checked,a)||loading||!ready(a))return;
 loading=a;
 try{
  const kind=await claim(a);
  if(!same(a))return;
  if(kind==='invalid')return;
  checked=a;
  if(kind==='seen'||kind==='old')return;
  if(/^resume[012]$/.test(kind)){account=a;count=Number(kind.slice(-1));return}
  if(!['admin','student','parent','educator','teacher'].includes(kind))return;
  while(same(a)&&!ready(a))await wait(600);
  if(!same(a))return;
  account=a;count=0;admin=kind==='admin';
  role=kind==='parent'?2:['teacher','admin','educator'].includes(kind)?1:typeof yo!=='undefined'&&yo?.dmLearningPurpose==='independent'?3:0;
  if(a.channel==='student')try{localStorage.setItem('dm_papi_tanitim_v1:'+a.name.toLowerCase(),'1');localStorage.removeItem('dm_papi_tanitim_bekliyor:'+a.name.toLowerCase())}catch{}
  mount(a);home();
 }catch{if(isActive())dismiss()}finally{loading=null}
}
let wake=0;
if(window.dmParentWorkspace&&$('parentApp'))new MutationObserver(()=>{if(!same(checked))schedule()}).observe($('parentApp'),{childList:true});
function schedule(){clearTimeout(wake);let n=0;function tick(){const a=context();if(same(checked,a))return;void check();if(++n<45)wake=setTimeout(tick,n<10?750:2400)}wake=setTimeout(tick,550)}
function reset(){clearTimeout(wake);dismiss();clearGuide();checked=account=null;admin=false;count=0}
for(const key of ['dm:login','dm:teacher-home-visible','dm:first-character-chosen','dm:first-character-skipped','dm:member-status','dm:boot-ready','dm:parent-home-ready'])document.addEventListener(key,schedule);
document.addEventListener('dm:logout',reset);
window.addEventListener('online',schedule);
window.addEventListener('dm:teacher-admin-role-verified',schedule);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
function dismiss(){
 clearInterval(guard);clearTimeout(closeTimer);
 if(!host)return;
 const was=active;host.remove();host=root=main=active=null;
 window.dmPapiNotices?.resume?.();
 if(same(was))document.dispatchEvent(new CustomEvent('dm:papi-intro-done'));
}
function mount(a){
 if(!same(a)||isActive())return;
 active=a;host=document.createElement('dialog');host.id='dmPapiJourneyV2';host.setAttribute('aria-label','Papi ile DijiMedu');
 host.style.cssText='all:initial;display:block;position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;background:white;overflow:auto;overscroll-behavior:contain;z-index:2147483646';

 const wrap=document.createElement('div');host.append(wrap);root=wrap.attachShadow({mode:'open'});
 root.innerHTML='<style>'+styles+'</style><div class="story"><header><b id="logo">DijiMedu</b><button class="skip" data-act="close">Geç</button></header><main aria-live="polite"></main></div>';
 main=root.querySelector('main');
 host.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 host.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')dismiss()});
 root.addEventListener('click',e=>{e.stopPropagation();const k=e.target.closest('button')?.dataset.act;if(!k)return;if(!same(active))return dismiss();actions[k]?.()});
 document.body.append(host);if(typeof host.showModal==='function')host.showModal();
 window.dmPapiNotices?.suspend?.();
 guard=setInterval(()=>{if(!same(active)||!isActive())dismiss()},450)
}
const btn=(t,k,c='primary')=>'<button type="button" class="'+c+'" data-act="'+k+'">'+t+'</button>',link=(t,k)=>btn(t,k,'link');
async function go(){
 const a=active;dismiss();
 if(!same(a)||a.channel!=='student')return;
 try{
 await window.dunyaAc?.();
 for(let i=0;i<80&&same(a);i++){
  if(isActive()||!$('tab-dunya')?.classList.contains('active')||visible($('dmStoryLesson')))return;
  if(document.querySelector('#dmParkurScroll [data-route-map] .rt-medal-stop,#dmParkurScroll .dm-adventure-node')){
   await window.dmLearningRoute?.continue?.();return;
  }
  await wait(120)
 }
 }catch{window.yoToast?.('Parkurdan açık durağını seçebilirsin.')}
}
function clearGuide(){clearTimeout(guideTimer);guide?.remove();guide=null}
function coach(modal,kind,question){
 clearGuide();
 if(!same(account)||count!==0||account.channel!=='student'||isActive()||!modal)return;
 const text=kind==='teach'?'Kartı dinle. Yeniden duymak için kelimeye dokun.':question===1?'Yönergeyi oku ve ilk cevabını seç.':question===2?'İkinci soruda sıra sende. Acele etme.':'';
 if(!text||modal.dataset.papiTip===text)return;
 modal.dataset.papiTip=text;
 const b=document.createElement('button');guide=b;b.type='button';b.textContent='Papi · '+text+'  ×';
 b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 8px);background:#4735ab;color:white;border:2px solid white;border-radius:18px;padding:10px 16px;font:bold 15px/1.3 system-ui;width:min(90%,420px);z-index:2147483500;box-shadow:0 4px 12px #25175030';
 b.onclick=clearGuide;modal.append(b);guideTimer=setTimeout(clearGuide,3400)
}
let result=null;
async function completed(id,el,exit,valid=()=>true){
 clearGuide();const a=account;
 if(!same(a)||a.channel!=='student'||count>=3||isActive()||!el)return;
 const marker={id,el,exit,a,valid};result=marker;
 try{
 const [r]=await Promise.all([claim(a,id),wait(1250)]);
 if(!same(a)||!/^stop[123]$/.test(r))return;
 count=Number(r.slice(-1));
 const n=count;
 window.dmScreens.offer('achievement','firstSteps',()=>{
  if(!same(a)||isActive())return;
  mount(a);celebrate(n);return host;
 },null,()=>same(a)&&result===marker);
 }catch{if(isActive()&&same(a))dismiss()}
}
function celebrate(n){
 if(!admin){
  tone(523,659,784,1046);burst(64);
  story(medal(['🏅','🏆','🚀'][n-1],['İlk adım','İkinci durak','Üçte üç'][n-1]),['İlk durağın tamam!','İkinci durağı da geçtin!','Üç durak tamam!'][n-1],'Her durakta biraz daha ilerliyorsun.','Devam et','close','',3);
  return;
 }
 count=n;tone(523,659,784,1046);burst(64);
 story(medal(['🏅','🏆','🚀'][n-1],['İlk adım','İkinci durak','Üçte üç'][n-1]),['İlk durağın tamam!','İkinci durağı da geçtin!','Üç durak tamam!'][n-1],['Şimdi öğrendiklerini bir oyunda denemeye ne dersin?','Kelimeleri öğrendin. Bir de konuşarak deneyelim mi?','Yolculuğunda ne kadar ilerlediğine birlikte bakalım.'][n-1],'Devam et','invite',link(admin?'Panele dön':'Sonucuma dön','close'),3)
}
function invite(){
 tone(660,880);const i=count-1;
 story([()=>medal('⛄','Kar Topu'),()=>papi()+'<div class="bubble">Let’s talk!</div>',podium][i](),['Kar Topu oynamaya hazır mısın?','Papi ile konuş','İlerlemem'][i],['İngilizce kelimenin karşılığını bul ve kartopunu fırlat!','Bir konu seçip benimle İngilizce pratik yapabilirsin.','Seviyeni ve sıradaki hedefini gör.'][i],admin?(i<2?'Sonraki örnek':'Panele dön'):['Kar Topu oyna','Konuşmayı aç','İlerlememi gör'][i],'feature',admin?'':link('Sonucuma dön','close'),[4,2,1][i]);if(i===0)burst(28,'❄')
}
function feature(){
 if(admin){if(count<3)celebrate(count+1);else dismiss();return}
 const r=result,n=count;dismiss();if(!r||!r.valid()||!same(r.a)||!visible(r.el))return;
 r.exit();if(!same(r.a))return;
 if(n===1)window.dmKartopu?.openSolo(false);
 if(n===2)window.dmPapiChat?.open();
 if(n===3)window.dmProgressPanel?.open()
}
const actions={close:dismiss,'tour(0)':()=>tour(0),'tour(step+1)':()=>tour(step+1),'tour(step-1)':()=>tour(step-1),'home()':()=>home(),'start(0)':()=>admin?celebrate(1):go(),invite,feature};
window.dmPapiJourney={coach,completed,active:isActive};
schedule();


const styles="*{box-sizing:border-box}.story{margin:0;font:700 18px \"Nunito\",system-ui,sans-serif;color:#183358;background:linear-gradient(#b3e6ff,#e0f7ff 48%,#f6fffb 84%) fixed;text-align:center}button{font:inherit;color:inherit;cursor:pointer;border:none;background:white;border-radius:20px;transition:.18s;box-shadow:0 4px 0 #73adc539}button:hover{translate:0 -3px}button:active{translate:0 3px}button:focus-visible{outline:4px solid #5740d4}svg{vertical-align:middle}\n#world{position:fixed;inset:0;overflow:hidden;z-index:-1}#land{position:absolute;bottom:0;left:0;width:100%;height:31%}\nheader{display:flex;align-items:center;gap:12px;padding:22px 4%;position:absolute;top:0;width:100%;z-index:4}header button{border-radius:50%;width:46px;height:46px;display:grid;place-items:center;color:#28547d}\n#logo{margin-right:auto;background:none;box-shadow:none;width:auto;display:flex;align-items:center;font-size:32px;letter-spacing:-1.6px;color:#203e70;-webkit-text-stroke:1.5px;padding:0}#logo img{width:42px;margin-right:8px}em{color:#fa505b;font-style:normal}\nmain{min-height:100svh;display:flex;align-items:center;justify-content:center;padding:78px 16px 34px}\nsection{width:min(100%,820px);animation:pop .45s ease-out}\n@keyframes pop{from{opacity:0;transform:translateY(15px) scale(.96)}}\n@keyframes bob{50%{transform:translateY(-9px) rotate(1.4deg)}}\n.hero{display:block;margin:0 auto;max-width:100%;height:clamp(210px,37svh,420px);object-fit:contain;animation:bob 4s ease-in-out infinite}\nh1{margin:7px auto 6px;font-size:clamp(33px,4.3vw,62px);line-height:1.12;letter-spacing:-.045em;-webkit-text-stroke:.035em}\np{margin:8px auto 24px;color:#406080;font-size:clamp(17px,1.65vw,22px);max-width:610px;line-height:1.4}\n.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:15px;margin:auto;max-width:760px}\n.role{position:relative;border:3px solid white;padding:12px 4px;font-size:18px;line-height:1.22;box-shadow:0 5px 0 #cedeeb,0 9px 20px #4384a114;-webkit-text-stroke:.35px}\n.role svg{display:block;width:62px;height:58px;margin:0 auto 6px}.role[aria-pressed=true]{border-color:#ff5661;box-shadow:0 5px #f9a4a8;background:#fff8f7}.role[aria-pressed=true]:after{content:'✓';position:absolute;top:7px;right:8px;background:#ff5661;color:white;width:22px;line-height:22px;border-radius:50%;font-size:15px}\n.primary{display:block;margin:28px auto 7px;width:min(100%,355px);padding:15px 10px;color:white;background:linear-gradient(#ff6970,#ff4b59);box-shadow:0 6px #dc3449,0 11px 18px #ef526333;font-size:22px;-webkit-text-stroke:.45px}\n.link{background:none;box-shadow:none;font-size:16px;color:#305275;padding:10px 16px;margin-top:9px}\n.row{display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}\n.tab{padding:12px 15px;font-size:16px}.tab.on{background:#3652b7;color:white;box-shadow:0 4px #243b90}.tab span{display:block;font-size:28px}\n.small{height:clamp(150px,27svh,284px)}.tag{color:#5340a4;font-size:16px;background:#f7f2ff;display:inline-block;border-radius:30px;padding:6px 18px;margin:8px 0}\n.panel{max-width:590px;margin:16px auto;background:white;border-radius:32px;padding:24px;box-shadow:0 6px #c8dfef,0 16px 40px #5186b520}\n.hint{display:flex;align-items:center;text-align:left;gap:12px;max-width:520px;margin:16px auto}.hint img{width:66px}.hint div{background:white;border-radius:22px 22px 22px 4px;padding:12px 18px}\n.choice{padding:16px 20px;border:2px solid #dbeaf6;min-width:120px;flex:1;font-size:20px}.bad{background:#ffedf0;border-color:#ff5263}.good{background:#dbffeb;border-color:#2fc891}\nmeter{display:block;width:100%;height:22px}progress{height:13px;accent-color:#12b89a;width:min(65%,380px)}\n.word{font-size:42px;padding:10px 18px;box-shadow:none}.picture{font-size:80px;display:block;line-height:1.3}#msg{margin:20px auto 0;font-size:18px;min-height:28px}.reward{font-size:23px;color:#6045c1}\n.conf{position:fixed;top:-30px;pointer-events:none;width:11px;height:19px;border-radius:4px;animation:rain 3s linear forwards;z-index:6}@keyframes rain{to{transform:translate(var(--x),110vh) rotate(780deg)}}\n@media(max-width:680px){header{padding:14px 16px;gap:8px}header button{width:40px;height:40px}#logo{font-size:25px}#logo img{width:32px;margin-right:5px}main{padding:68px 15px 27px}.hero{height:min(32svh,65vw)}.small{height:23svh}.grid{grid-template-columns:1fr 1fr;gap:12px;max-width:420px}.role{font-size:16px;padding:9px 1px}.role svg{height:42px;width:52px;margin-bottom:3px}.role[aria-pressed=true]:after{top:4px;right:5px}.primary{font-size:20px;padding:13px;margin-top:22px}p{margin-bottom:16px}.tab{font-size:13px;padding:9px 6px}.tab span{font-size:22px}.row{gap:6px}.panel{padding:15px}.choice{min-width:85px;padding:13px 6px;font-size:17px}.word{font-size:32px}#land{height:19%}h1{font-size:clamp(30px,8vw,40px)}}\n@media(max-height:730px){.hero{height:26svh}.small{height:21svh}.role svg{height:37px}.role{padding:6px 2px}h1{font-size:32px}p{font-size:16px;margin:6px auto 13px}.primary{padding:11px}main{padding-top:65px}header{padding-top:10px}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.conf{display:none}}.story{background:#fff;color:#202749}header{padding:18px 4%;gap:10px}#logo{font-size:29px;letter-spacing:-1px}#demo{width:auto;border-radius:28px;padding:0 18px;font-size:15px}header button{background:#f3f4fc;box-shadow:none;color:#484767}.story header button{background:#ffffff25;color:white}.story #logo{color:white;background:none}\nmain{min-height:100dvh}.story main{padding:0;display:block}.story section{width:100%;animation:none;display:flex;flex-direction:column;min-height:100dvh;overflow:hidden}\n.stage{position:relative;background:linear-gradient(165deg,var(--a,#3822ac),var(--b,#7950ed) 50%,var(--c,#ffb7c7) 96%);display:grid;place-items:center;isolation:isolate;flex:auto;min-height:340px;padding-top:54px}\n.sky,.stars{position:absolute;inset:0;overflow:hidden;z-index:-1}.stars i{position:absolute;color:white;animation:shine 3s infinite;font-style:normal}.stars i:nth-child(5n+1){color:#ffe895;font-size:28px}\n.hills,.grove{position:absolute;bottom:0;left:0;width:100%;height:57%}.grove{width:39%;height:auto;max-height:61%}.g1{left:auto;right:0;transform:scaleX(-1) scaleY(.84);transform-origin:bottom}\n.comet{position:absolute;top:16%;left:83%;height:4px;width:150px;border-radius:90%;background:linear-gradient(90deg,white,transparent);animation:shoot 5s infinite}\n.moon{position:absolute;top:18%;right:16%;width:clamp(33px,5vw,70px);aspect-ratio:1;border-radius:50%;box-shadow:-15px 12px #fff4b3;transform:rotate(-20deg)}\n.scene{height:clamp(255px,46dvh,540px);max-width:96vw;aspect-ratio:1.25;position:relative;display:flex;align-items:center;justify-content:center;animation:arrive .72s cubic-bezier(.22,1.48,.46,1) both}\n.bird{width:76%;height:86%;filter:drop-shadow(0 14px 0 #26179425);overflow:visible;position:absolute;bottom:1%}\n.fly{animation:fly 2.3s ease-in-out infinite}.head{animation:nod 3s ease-in-out infinite}.eye{animation:blink 4s infinite;transform-origin:0 -4px}.crest{animation:nod 1.6s infinite;transform-origin:0 -90px}.mouth{animation:talk .22s 6;transform-origin:0 20px}\n.left,.right{transform-origin:-75px 0;animation:wave .85s ease-in-out infinite alternate}.right{animation-delay:-.42s}.feet{animation:nod 1s infinite alternate}\n.bubble{position:absolute;top:0;right:6%;border-radius:26px 26px 26px 5px;transform:rotate(7deg);background:white;color:#36278a;padding:9px 24px;font-size:clamp(21px,3.5dvh,36px);box-shadow:0 6px #35207f44;-webkit-text-stroke:1px;animation:arrive .46s .55s both}\n.copy{position:relative;padding:18px 18px max(23px,env(safe-area-inset-bottom));background:#fff}.copy:before{content:'';position:absolute;bottom:calc(100% - 1px);left:-5%;width:110%;height:clamp(28px,5vh,65px);background:white;border-radius:50% 50% 0 0/100% 100% 0 0}\n.copy h1{font-size:clamp(30px,5dvh,52px);margin:10px auto;animation:up .4s .17s both;letter-spacing:-.03em}.copy p{font-size:clamp(17px,2.45dvh,22px);color:#616580;animation:up .38s .29s both;max-width:540px;margin:10px auto 20px;text-wrap:balance}\n.primary{width:min(425px,100%);background:#ff5364;box-shadow:0 6px #d93151;font-size:20px;letter-spacing:.2px;margin:18px auto 10px;border-radius:18px}.copy .primary{animation:up .4s .4s both}.link{color:#696d8a;margin-top:4px}.dots{display:flex;justify-content:center;gap:7px}.dots i{width:9px;height:9px;background:#e1e2f0;border-radius:10px}.dots .on{width:26px;background:#7757ef}\n.art{position:relative;width:100%;height:90%;overflow:visible}.tiny{position:absolute;right:0;top:0;width:45%;height:52%;transform:rotate(13deg)}.tiny .bird{width:100%;height:100%}\n.medal{font-size:clamp(100px,22dvh,240px);animation:win 1.3s cubic-bezier(.2,1.5,.5,1) both;filter:drop-shadow(0 12px #27115530)}.label{position:absolute;bottom:10%;background:#ffcc41;color:#532774;box-shadow:0 6px #f59926;padding:7px 26px;border-radius:14px;transform:rotate(-5deg);font-size:clamp(20px,3.2vh,34px);-webkit-text-stroke:.7px;animation:arrive .55s .52s both}\n.path{stroke-dasharray:530;animation:draw 1.2s both}.node{transform-box:fill-box;transform-origin:center;animation:arrive .5s both}.grow{transform-origin:bottom;transform-box:fill-box;animation:grow 1.2s both}.battle{animation:duel 2s infinite}.rival{animation:duel 2s infinite;animation-direction:reverse}\ndialog{width:min(400px,95vw);border:0;border-radius:26px;padding:22px;color:inherit}dialog::backdrop{background:#16104999;backdrop-filter:blur(6px)}dialog button{background:#eeeaff;color:#463795;padding:11px 13px;margin:4px;font-size:16px}dialog p{font-size:16px;margin:20px 0 5px}\n.lesson main{background:linear-gradient(white,#f6f5ff)}.lesson .hint div{border:2px solid #dfdeed}.lesson .panel{box-shadow:0 5px #e0dff2;border:2px solid #e0dff2}.lesson progress{accent-color:#7457ff}.lesson .choice{overflow-wrap:anywhere}.lesson .good{animation:arrive .35s}.lesson .bad{animation:shake .32s}.lesson .picture{animation:fly 2.2s infinite}.lesson .small{margin:12px auto}\n@keyframes shake{25%,75%{transform:translateX(-5px)}50%{transform:translateX(5px)}}@keyframes grow{from{transform:scaleY(.05)}}@keyframes draw{from{stroke-dashoffset:530}to{stroke-dashoffset:0}}@keyframes win{from{transform:scale(0) rotate(-90deg)}}\n@keyframes up{from{opacity:0;translate:0 16px}}@keyframes arrive{from{opacity:0;scale:.35;translate:0 36px}70%{scale:1.06}}\n@keyframes wave{from{transform:rotate(-32deg)}to{transform:rotate(19deg)}}@keyframes talk{50%{transform:scaleY(.35)}}@keyframes blink{0%,42%,46%,89%,93%,100%{transform:scaleY(1)}44%,91%{transform:scaleY(.05)}}@keyframes nod{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}@keyframes fly{0%,100%{transform:translateY(-6px)}50%{transform:translateY(10px)}}@keyframes shine{0%,100%{opacity:.25;scale:.5}50%{opacity:1;scale:1.2}}@keyframes shoot{0%,65%{opacity:0;transform:rotate(-25deg)}70%{opacity:1}90%,100%{opacity:0;transform:translate(-60vw,30vw) rotate(-25deg)}}\n@keyframes duel{0%,100%{translate:-50px 0}40%,60%{translate:0 0}}\n@media(max-width:650px){header{gap:6px;padding:12px}#demo{font-size:13px;padding:0 10px}#logo{font-size:23px}.grove{width:63%}.scene{height:min(43dvh,88vw)}.moon{right:9%;top:15%}.bubble{top:1%;right:3%;padding:7px 16px}.copy{padding-top:7px}.stage{min-height:295px}.copy h1{font-size:clamp(27px,7.6vw,36px)}.copy p{font-size:17px}.lesson .choice{flex:1 1 100%}.lesson .word{font-size:24px}.lesson .picture{font-size:52px}.lesson .panel{padding:10px;margin:8px auto}.lesson .hint{font-size:16px;margin:8px auto}.lesson #msg{margin:7px 0}.lesson .choice{padding:8px}.lesson .primary{margin-top:6px}}\n@media(max-height:650px){.copy{padding:5px 12px 14px}.stage{min-height:240px}.scene{height:205px}.copy p{margin:6px auto}.copy h1{font-size:26px}.primary{margin-top:12px}.medal{font-size:95px}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important}}\n.conf{color:white}.tiny .bird{left:0}.grove{overflow:visible}.story #demo{background:#20145c55}.story .copy .link{padding-block:7px}.story .medal{width:48%}.medal svg{width:100%;display:block}\n\n.story{text-align:center;min-height:100dvh;position:relative}\n.story header{padding-top:max(12px,env(safe-area-inset-top));pointer-events:none}\n.story .skip{pointer-events:auto;width:auto;border-radius:28px;padding:0 18px;background:#29147478}\n.story main{width:100%;min-height:100dvh}\n.story .copy{padding-bottom:max(20px,env(safe-area-inset-bottom))}\n.story .primary{cursor:pointer}.story .tiny{pointer-events:none}\n";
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
function sky(){
return `<div class="sky" aria-hidden="true"><div class="stars">${Array.from({length:63},(_,i)=>'<i style="left:'+((i*43.71)%100)+'%;top:'+((i*17.37)%77)+'%;animation-delay:-'+i*.44+'s">'+(i%5?'•':'✦')+'</i>').join('')}</div><div class="comet"></div><div class="moon"></div>
<svg class="hills" preserveAspectRatio="none" viewBox="0 0 1400 300"><path fill="#ad8df2" d="M0 48Q190 29 345 189T750 180T1080 151T1400 69V300H0"/><path fill="#8064dd" d="M0 127Q137 63 360 218Q580 324 980 215Q1300 47 1400 127V300H0"/></svg>
${[0,1].map(j=>`<svg class="grove g${j}" viewBox="0 0 500 300"><path d="M0 90Q130 92 500 300H0" fill="#4938ac"/>${[15,53,109,147,215,275,340,410].map((x,i)=>`<g transform="translate(${x} ${102+x*.44}) scale(${[.73,.7,1,.5,.9,.58,.4,.34][i]})"><path fill="#4b39ae" d="M-40 0Q-54 0-46-18L-10-130Q0-155 10-130L46-18Q54 0 40 0Z"/><path d="M0 5V-95M0-45L18-64M0-27L-21-50" stroke="#382892" stroke-width="8" stroke-linecap="round"/></g>`).join('')}<path fill="#332489" d="M0 135Q220 150 420 300H0"/></svg>`).join('')}</div>`}

function badge(){return '<svg viewBox="0 0 200 220"><path d="M47 108L14 209L54 192L79 219L106 132L128 217L151 189L191 204L152 105Z" fill="#ee3961"/><circle cx="100" cy="94" r="90" fill="#f68b20"/><circle cx="100" cy="88" r="86" fill="#ffdc46" stroke="#ffed83" stroke-width="5"/><circle cx="100" cy="88" r="66" fill="#ffad18" stroke="#f5940e" stroke-width="6"/><path d="M100 31L118 66L159 74L129 103L136 142L100 123L64 142L71 103L41 74L82 66Z" fill="#fff7a1" stroke="#fffad2" stroke-width="4" stroke-linejoin="round"/></svg>'}

function tone(...notes){if(window.dmSoundEnabled===false||window.dmSesAcik===false||!window.AudioContext)return;ctx??=new AudioContext();ctx.resume().catch(()=>{});notes.forEach((n,i)=>{let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+.12*i;o.frequency.value=n;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.001,t+.36);o.start(t);o.stop(t+.4)})}
const park=['🗺️','Parkur','İlk durağın seni bekliyor!','Her durakta 10 kısa soru var. Önce dinle, sonra kelimeleri bul.'],duel=['⚔️','Düello','Bir rakip, bir soru!','Bir arkadaşına meydan oku. Aynı kelimeleri çözün, doğru cevaplarla puan toplayın.'],league=['🏆','Sıralama','Liginde yüksel!','Durakları tamamladıkça XP kazanırsın. Haftalık ligdeki yerini burada görebilirsin.'],team=['🛡️','Takımım','Birlikte daha eğlenceli!','Takımına katıl. Takımın İçin Oyna bölümündeki oyunlarla takımına puan kazandır.'],profile=['⭐','Profil','Başarıların burada!','İlerlemene bak, rozetlerini incele ve avatarını seç.']
const tours=[[duel,park,league,team,profile],[
['🏠','Ana sayfa','Derse hazır mısınız?','Akıllı tahtaya bağlanın, kitabınızı seçin ve sunumu açın.'],
['🎒','Sınıfım','Sınıfınızı bir araya getirin','Sınıf kodunu öğrencilerinizle paylaşın. Katılan öğrencilerin çalışmalarını buradan izleyin.'],
['🎮','Sınıfta Oyna','Sınıfı takımlara ayırın','Sınıf ve ünite seçerek tahtada bir kelime yarışı başlatın.'],
['✏️','İçerik Oluştur','Bugün ne çalışalım?','Bir tema seçin. Çalışma kâğıdını PDF olarak alın veya ödev olarak gönderin.'],
['📚','Ödevler','Sonuçları inceleyin','Verilen Ödevler’den bir çalışmayı açın. Kimlerin tamamladığını ve hangi sorularda zorlandıklarını görün. ']
],[
['🏡','Ana sayfa','Birlikte takip edin','Çocuğunuzun profilini seçerek günlük çalışmasını görebilirsiniz.'],
['📈','Gelişim','Küçük adımları fark edin','Tamamlanan duraklara ve tekrar edilmesi gereken kelimelere göz atın.'],
['📚','Ödevler','Sırada hangi ödev var?','Teslim tarihlerini ve tamamlanan çalışmaları buradan izleyin.'],
['🎧','Evde Pratik','Birlikte tekrar edin','Çocuğunuzla evde bir çalışma seçip kelimeleri tekrar edin.'],['🌟','Ailem','Hesaplarınız bir arada','Bağlı öğrenci hesaplarını buradan yönetebilirsiniz.']
], [duel,[park[0],park[1],'Kendi hızında ilerle','Öğrenme Yolum’da seviyene uygun duraklarla yeni kelimeler keşfet.'],league,team,profile]]
function burst(n,flake=''){for(let i=0;i<n;i++){let x=document.createElement('i');x.className='conf';x.textContent=flake;x.style.cssText='left:'+Math.random()*100+'%;background:'+(flake?'transparent':['#fcc332','#fd5872','#3cbcec','#51d9a1','#9959f9'][i%5])+';animation-delay:'+Math.random()*.9+'s;--x:'+(Math.random()*250-125)+'px';root.append(x);setTimeout(()=>x.remove(),4200)}}
const palettes=[[],['#1357ca','#10bcd7','#a8f6cd'],['#4322ac','#9a38e4','#ff8ba2'],['#b43e78','#ff8253','#ffe883'],['#164289','#4973e3','#74dff7'],['#3932bb','#8256ef','#ffa3bd']]
function story(art,title,desc,action,fn,extras='',palette=0,dot=-1){
if(!main)return;
let colors=palettes[palette],dots=dot<0?'':'<div class="dots">'+[0,...tours[role]].map((_,i)=>'<i class="'+(dot===i?'on':'')+'"></i>').join('')+'</div>'
main.innerHTML='<section><div class="stage" style="'+colors.map((c,i)=>'--'+'abc'[i]+':'+c).join(';')+'">'+sky()+'<div class="scene">'+art+'</div></div><div class="copy">'+dots+'<h1>'+title+'</h1><p>'+desc+'</p>'+btn(action,fn)+extras+'</div></section>';host.scrollTop=0;main.querySelector(".primary")?.focus({preventScroll:true})}
function home(){story(papi()+'<div class="bubble">Hello!</div>',['Merhaba, ben <em>Papi!</em>','Hoş geldiniz öğretmenim!','DijiMedu’ya hoş geldiniz!','Merhaba, ben <em>Papi!</em>'][role],['İngilizce yolculuğunda yanındayım. İlk kelimeni birlikte öğrenelim mi?','Ben Papi. İlk dersinizi birlikte hazırlayalım mı?','Ben Papi. Çocuğunuzun ilk adımlarını birlikte takip edelim.','Günde birkaç dakikanı bana ayır. İngilizceyi birlikte konuşalım!'][role],'Uygulamayı keşfet','tour(0)',active.channel==='student'?link('Doğrudan ilk durağa geç','start(0)'):'',0,0)}
function svg(x){return '<svg class="art" viewBox="0 0 460 340">'+x+'</svg>'}
const miniature='<div class="tiny">'+papi()+'</div>'
function medal(x,label){return '<div class="medal">'+(x==='🏅'?badge():x)+'</div>'+miniature+'<div class="label">'+label+'</div>'}
function pathArt(){return svg('<path class="path" d="M72 253C261 286 78 109 218 135S408 242 384 77" stroke="white" stroke-width="15" fill="none" stroke-linecap="round"/>'+[[72,253],[218,135],[384,77]].map(([x,y],i)=>'<g class="node" style="animation-delay:'+i*.4+'s"><ellipse cx="'+x+'" cy="'+(y+12)+'" rx="52" ry="40" fill="#ce4454"/><ellipse cx="'+x+'" cy="'+y+'" rx="52" ry="40" fill="#ff6170" stroke="#fff" stroke-width="6"/><text x="'+x+'" y="'+(y+14)+'" fill="white" font-size="41" text-anchor="middle">'+(i===2?'⚑':i+1)+'</text></g>').join(''))+'<div class="tiny" style="right:62%;top:17%">'+papi()+'</div>'}
function podium(){return svg([2,1,3].map((n,i)=>'<g class="grow" style="animation-delay:'+i*.16+'s"><rect x="'+(58+116*i)+'" y="'+(50+n*48)+'" width="110" height="'+(260-n*48)+'" rx="20" fill="'+['#d4e8ff','#ffdb4c','#ffa567'][i]+'"/><text text-anchor="middle" x="'+(113+116*i)+'" y="'+(121+n*48)+'" font-size="55" fill="#593598">'+n+'</text></g>').join(''))+'<div class="tiny" style="right:27%;top:-10%">'+papi()+'</div>'}
function pair(vs){return '<div class="tiny battle" style="right:54%;top:21%">'+papi()+'</div><div class="tiny" style="right:0;top:21%;filter:hue-rotate(123deg);transform:scaleX(-1)">'+papi()+'</div><div class="label">'+(vs?'Sen  ⚡  Rakip':'Birlikte +20 XP')+'</div>'}
const student=[
['Parkur','Yeni kelimeleri dinle, eşleştir ve sıradaki durağı aç.'],
['Düello','Aynı kelimeyi rakibinden önce bulabilir misin? Bir arkadaşınla karşılıklı oyna.'],
['Sıralama','Durakları tamamlayıp XP kazan. Haftalık ligde adım adım yüksel.'],
['Takımım','Takımına katıl. Burada oynadığın oyunlarda kazandığın puanlarla takımını da yükselt.'],
['Profil','Profil’den rozetlerine ve ilerlemene bakabilirsin.']]
function tour(i){step=i;tone(460+i*50,620+i*50);let t=tours[role][i],personal=role===0||role===3,last=i===tours[role].length-1
let art=personal?[pathArt,()=>pair(true),podium,()=>pair(false),()=>medal('🏅','İlk adım')][i]():medal(t[0],t[1])
story(art,personal?student[i][0]:t[2],personal?(role===3&&i===0?'Öğrenme Yolum’da seviyene göre ilerle. İlk durakta selamlaşmayı deneyelim.':student[i][1]):t[3],last?(admin?'Durak sonu örneklerini gör':active.channel==='student'?'Haydi başlayalım':'Panelime geç'):'Devam et',last?'start(0)':'tour(step+1)',link('Geri',i?'tour(step-1)':'home()')+(last?'':link('Turu atla','close')),i+1,i+1)}
})();
