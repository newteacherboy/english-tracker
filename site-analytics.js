/* DijiMedu public website statistics — opt-in, first-party, no cookies or account information. */
(()=>{
 'use strict';
 if(window.dmSiteAnalytics)return;
 const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/site-analytics';
 const pref='dm_site_metrics_preference_v1',visitKey='dm_site_metrics_visit_v1';
 const path=location.pathname.replace(/\/index\.html$/,'/').replace(/\/+$/,'/')||'/';
 const allowed=location.hostname==='app.dijimedu.com'?path==='/':/^\/(?:blog|etkinlikler|rehber|yillik-planlar|konu-calismalari|meb-ingilizce|yardim|hakkimizda|iletisim|gizlilik|cerez-politikasi|yayin-ilkeleri|en)(?:\/|$)/.test(path);
 if(!allowed||!/^\/[a-z0-9/_-]*$/.test(path)||path.length>210)return;
 let option='',visit=null,today='',timer=null,recorded=false,banner=null;
 try{option=localStorage.getItem(pref)||'';}catch{}
 const privacy=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
 const permitted=()=>option==='yes'&&!privacy();
 const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function getVisit(){
  const d=day();if(visit&&today===d)return visit;
  try{const data=JSON.parse(sessionStorage.getItem(visitKey)||'null');visit=data?.day===d&&data.id?data.id:crypto.randomUUID();sessionStorage.setItem(visitKey,JSON.stringify({day:d,id:visit}));}catch{visit=crypto.randomUUID();}
  today=d;recorded=false;return visit;
 }
 function send(kind){
  if(!permitted()||document.visibilityState==='hidden'&&kind!=='download')return;
  try{const id=getVisit();if(kind==='heartbeat'&&!recorded)kind='view';if(kind==='view')recorded=true;
   fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({op:'record',kind,visit:id,path})}).then(r=>{if(!r.ok&&kind==='view')recorded=false;}).catch(()=>{if(kind==='view')recorded=false;});
  }catch{}
 }
 function stop(){clearInterval(timer);timer=null;recorded=false;visit=null;today='';}
 function start(){if(!permitted()||timer)return;send('view');timer=setInterval(()=>{if(document.visibilityState==='visible')send('heartbeat');},120000);}
 function choose(value){
  option=value;try{localStorage.setItem(pref,value);if(value!=='yes')sessionStorage.removeItem(visitKey);}catch{}
  banner?.remove();banner=null;if(value==='yes')start();else stop();
 }
 function preferences(){
  if(banner||privacy())return;
  banner=document.createElement('aside');banner.setAttribute('aria-label','İstatistik tercihi');banner.style.cssText='position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:12px;right:12px;max-width:480px;z-index:2147483000;margin:auto;padding:15px;background:#fff;color:#202a3c;border:1px solid #d9dfea;border-radius:16px;box-shadow:0 8px 30px #17255426;font:14px/1.45 system-ui,sans-serif;box-sizing:border-box;text-align:left';
  banner.innerHTML='<strong style="display:block;font-size:15px;margin-bottom:4px">Site istatistikleri</strong><p style="margin:0 0 10px;color:#46556a">Sayfa ve indirme istatistiklerini anonim oturum sayacıyla ölçmemize izin verir misin? Reklam veya hesap takibi yapılmaz. <a href="https://dijimedu.com/cerez-politikasi/" style="color:#5142ac">Ayrıntılar</a></p><div style="display:flex;gap:8px"><button type="button" data-no style="flex:1;padding:9px;border:1px solid #c7cae2;border-radius:10px;background:#fff;color:#38375a;font:600 14px system-ui;cursor:pointer">Reddet</button><button type="button" data-yes style="flex:1;padding:9px;border:1px solid #5142ac;border-radius:10px;background:#5142ac;color:#fff;font:600 14px system-ui;cursor:pointer">İzin ver</button></div>';
  banner.querySelector('[data-no]').onclick=()=>choose('no');banner.querySelector('[data-yes]').onclick=()=>choose('yes');document.body.append(banner);
 }
 window.dmSiteAnalytics={download:()=>send('download'),preferences};
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;if(/\.(?:pdf|docx?|zip)(?:$|[?#])/i.test(a.getAttribute('href')||'')||/\.(?:pdf|docx?|zip)$/i.test(a.download||''))send('download');},true);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&permitted())send(recorded?'heartbeat':'view');});
 window.addEventListener('pageshow',e=>{if(e.persisted&&permitted())send('heartbeat');});
 window.addEventListener('storage',e=>{if(e.key===pref){option=e.newValue||'';if(permitted())start();else stop();banner?.remove();banner=null;}});
 function ready(){document.querySelectorAll('[data-dm-analytics-preferences]').forEach(b=>b.addEventListener('click',preferences));if(permitted())start();else if(!option&&!privacy())preferences();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();