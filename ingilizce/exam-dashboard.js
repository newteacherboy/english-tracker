// Navigation is deliberately independent of the bank. The caller owns authorization.
(function(global){
 function mount(root,{onLegacy,onSpeak,onListen,onLeave=()=>{},canUse=()=>false,canRich=()=>false}){
  const $=id=>root.querySelector('#'+id),home=$('examHome'),legacy=$('examLegacy'),speaking=$('examSpeaking'),listening=$('examListening'),rich=$('examRich'),bar=$('examToolbar'),title=$('examRouteTitle'),yearScope=$('examYearScope'),status=$('examAccess');
  const buttons=[...root.querySelectorAll('[data-exam-route]')];let route='home',remoteAvailable=false;
  const titles={rich:'Senaryolu yazılı',written:'Düzenlenebilir yazılı',speak:'Konuşma sınavı',listen:'Dinleme sınavı'};
  function show(next){home.hidden=next!=='home';bar.hidden=next==='home';legacy.hidden=next!=='written'&&(next!=='speak'||!!speaking);if(speaking)speaking.hidden=next!=='speak';if(listening)listening.hidden=next!=='listen';rich.hidden=next!=='rich';title.textContent=titles[next]||'';if(yearScope)yearScope.textContent=next==='speak'?'İngilizce · Konuşma':next==='listen'?'İngilizce · Dinleme':'1. Dönem · İngilizce';route=next;}
  function update({remote=remoteAvailable}={}){
   remoteAvailable=remote;
   const allowed=canUse(),advanced=allowed&&canRich();
   for(const button of buttons)button.disabled=!allowed||(button.dataset.examRoute==='rich'&&!advanced);
   status.textContent=!allowed?'Sınav hazırlamak için yetkili öğretmen panelinden açın.':advanced?(remote?'Standart ve ÇYD seçenekleri sunucu erişiminize göre açılır.':'Senaryolu yazılı, yönetici pilotunda; özel paket yüklenebilir.'):'Mevcut yazılı, dinleme ve konuşma araçları kullanıma açık. Senaryolu soru havuzu henüz erişiminizde değil.';
   if(!allowed||(route==='rich'&&!advanced)){if(route!=='home')onLeave(route);show('home');}
  }
  function navigate(next){if(!canUse()||!Object.hasOwn(titles,next)||(next==='rich'&&!canRich()))return false;if(route===next)return true;
   if(next==='speak'&&speaking){if(onSpeak?.()===false)return false;}else if(next==='listen'&&listening){if(onListen?.()===false)return false;}else if(next!=='rich'&&onLegacy(next)===false)return false; if(route!=='home')onLeave(route);show(next);return true;}
  for(const button of buttons)button.onclick=()=>navigate(button.dataset.examRoute);
  $('examBack').onclick=()=>{if(route!=='home')onLeave(route);show('home');update();};
  show('home');update();return {update,navigate,home:()=>show('home'),get route(){return route}};
 }
 global.DMExamDashboard={mount};
})(globalThis);

