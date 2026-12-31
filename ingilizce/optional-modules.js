/* On-demand entry points. Keep account, classroom and team context across a slow first download. */
(() => {
 'use strict';
 const jobs=new Map();
 const base=new URL('.',document.currentScript.src);
 function script(file){
   if(jobs.has(file))return jobs.get(file);
   const job=new Promise((resolve,reject)=>{
     const node=document.createElement('script');
     node.src=new URL(file,base).href;
     node.onload=resolve;
     node.onerror=()=>{node.remove();reject(Error('Dosya yüklenemedi. Tekrar dene.'));};
     document.head.append(node);
   }).catch(err=>{jobs.delete(file);throw err;});
   jobs.set(file,job);
   return job;
 }
 const arenaFiles={snow:'papi-kartopu/arena.js?v=2-duel',fish:'papi-kelime-avi/duel-arena.js?v=1',gallop:'papi-dortnala/duel-arena.js?v=1'};
 window.dmLoadMatchArena=mode=>Object.prototype.hasOwnProperty.call(arenaFiles,mode)?script(arenaFiles[mode]):Promise.resolve();
 const current=()=>[typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi,localStorage.getItem('ing_token'),
   sessionStorage.getItem('ing_ogr_token'),!!window.dmTeacherPortalMode,location.pathname,location.hash].join('|');
 let epoch=0;
 const cancel=()=>{epoch++;};
 for(const name of ['dm:logout','dm:login','dm:teacher-classroom-changed']) document.addEventListener(name,cancel);
 window.addEventListener('pagehide',cancel);
 function action(files,read){
   const launch=async (...args)=>{
     const id=++epoch,owner=current();
     try {
       window.dmLateCss?.();
       await Promise.all(files.map(script));
       if(id!==epoch||owner!==current())return;
       const fn=read();
       if(!fn||fn===launch)throw Error('Oyun açılamadı. Tekrar dene.');
       return await fn(...args);
     }catch(err){if(id===epoch)window.yoToast?.(err.message);}
   };
   return launch;
 }
 const snow=[arenaFiles.snow,'papi-kartopu/game.js?v=20261213-classroom-rank'];
 const surf='papi-dalga-sorfu.js?v=20261209-hud';
 const goal='premium-skill-games.js?v=20261219-teamfix1';
 // Do not replace the real game until its renderer is ready.
 const snowOpen=method=>action([snow[0]],()=>async (...args)=>{
   const id=epoch,owner=current();
   try{await script(snow[1]);}catch(err){window.yoToast?.(err.message);return;}
   if(id===epoch&&owner===current()&&window.dmKartopu!==snowProxy)return window.dmKartopu[method](...args);
 });
 const snowProxy={launchAt:Date.parse('2026-12-13T16:00:00+03:00'),now:()=>Date.now(),
   openSolo:snowOpen('openSolo'),openClassroom:snowOpen('openClassroom'),close:cancel};
 window.dmKartopu??=snowProxy;
 window.dmPremiumSkillGames??={open:action([goal],()=>window.dmPremiumSkillGames.open),close:cancel};
 window.papiDalgaSorfuAc??=action([surf],()=>window.papiDalgaSorfuAc);
 // The game shelf uses the surf module's own remaining-play calculation.
 const tab=document.getElementById('tab-aktiviteler');
 function shelf(){
   if(!tab?.classList.contains('active')||window.dmTeacherPortalMode||window.dmDalgaSorfu||jobs.has(surf))return;
   script(surf).then(()=>window.dmGamesUI?.refresh?.()).catch(()=>{});
 }
 if(tab)new MutationObserver(shelf).observe(tab,{attributes:true,attributeFilter:['class']});
 shelf();
 const tools=['admin-gift.js?v=20261115-role-1','admin-ads.js?v=20261115-role-1','admin-push.js?v=20261115-role-1','admin-online.js?v=20261118-1','admin-site-stats.js?v=20261228-analytics1','admin-instagram-dm.js?v=20261231-v1'];
 // The dashboard can render its shortcuts before the role event arrives.
 for (const [i,name] of ['dmAdminGiftOpen','dmAdminAdsOpen','dmAdminPushOpen','dmAdminOnlineOpen','dmAdminSiteStatsOpen','dmAdminInstagramDmOpen'].entries()){
   window[name]??=action([tools[i]],()=>window[name]);
 }
 function admin(){
   if(!(window.dmTeacherVerifiedAdmin===true||sessionStorage.getItem('ing_ogr_yonetici')==='1'))return;
   for(const file of tools)void script(file).catch(()=>{});
 }
 window.addEventListener('dm:teacher-admin-role-verified',admin);
 document.addEventListener('dm:login',admin);
 window.addEventListener('online',admin);
 admin();
})();
