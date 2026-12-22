(() => {
  let frame, actor, inFlight=null, play=0;
  const current=()=>localStorage.getItem('ing_token');
  let resumeAt=0;
  window.dmLegendBusy=()=>!!frame||performance.now()<resumeAt;
  const close=()=>{
    if(frame)resumeAt=performance.now()+350;
    frame?.remove();frame=null;actor=null;play=0;
  };
  window.dmLegendsOpen=(n=0)=>{
    if(frame||document.getElementById('bdRozetKutlama')||window.dmGraduationBusy?.()||document.getElementById('dmLevelUp'))return false;
    if(n==='welcome'&&(window.dmLevelBusy?.()||window.dmLegendBusy()))return false;
    actor=current(); play=n;
    frame=document.createElement('iframe');
    frame.id='dmLegendFrame';frame.allow='web-share';frame.title='Efsaneler Yolculuğu';
    frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#100a2e;z-index:2147483647';
    frame.src='legends.html?app&v=1222c';
    document.body.append(frame);return true;
  };
  document.addEventListener('dm:login',close);document.addEventListener('dm:logout',close);
  window.addEventListener('message',async e=>{
    if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
    if(actor!==current()||e.data?.legends==='close')return close();
    if(e.data?.legends==='seen'&&play==='welcome'){
      const key=actor;play=0;
      try{const {error}=await window.supabaseClient.rpc('dm_legend_welcome',{p_token:key,p_seen:true});
       if(!error&&current()===key)document.dispatchEvent(new Event('dm:legend-welcomed'))}catch{}
      return
    }
    if(inFlight===e.source||!['claim','ready','equip'].includes(e.data?.legends))return;
    inFlight=e.source;
    try{
      const action=e.data.legends;
      let choice;
      if(action!=='claim'){
        const result=await window.supabaseClient.rpc('dm_legend_select',{p_token:actor,p_level:action==='equip'?e.data.n:null});
        if(result.error)throw result.error;
        if(!frame||frame.contentWindow!==e.source||actor!==current())return;
        choice=result.data;
        if(action==='equip'){
          window.dmLegendChosen?.(choice);
          e.source.postMessage({equipped:choice},e.origin);return;
        }
      }
      const {data,error}=await window.supabaseClient.rpc('dm_legend_journey',{p_token:actor,p_levels:e.data.legends==='claim'?e.data.a:[]});
      if(error||!data)throw error;
      if(!frame||e.source!==frame.contentWindow||actor!==current())return;
      if(data.wallet&&typeof yo!=='undefined'&&yo&&Number(yo.guncelleme||0)<=Number(data.wallet.guncelleme)){
        Object.assign(yo,data.wallet);
        document.dispatchEvent(new Event('dm:state'));
      }
      e.source.postMessage({...data,play,choice},e.origin);if(play!=='welcome')play=0;
    }catch{e.source.postMessage({error:true},e.origin)}
    finally{if(inFlight===e.source)inFlight=null}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&frame)close()});
})();
window.dmLegendDecorate=function(l,xp){
 const el=document.querySelector('#profilAlan .user-header-bar');
 document.body.classList.toggle('dmLegendEntrance',l>=80);
 if(!el)return;
 el.classList.toggle('dmLegendName',l>=75);
 el.classList.toggle('dmLegendCard',l>=95);
 el.classList.toggle('dmLegendDiamond',l>=60);
 let link=el.querySelector('#dmLegendLink');
 if(!link){
   let target=el.querySelector('.user-details');
   if(!target)return;
   link=document.createElement('button');link.type='button';link.id='dmLegendLink';
   link.onclick=()=>window.dmLegendsOpen();target.append(link);
 }
 const pr=Math.max(0,Math.floor((xp-2738950)/250000));
 const text='✦ '+(l>=41?window.DijiProgressionCatalog.levels[l-1].name+' · ':'')+'Sv. '+l+(pr?' · Prestij '+pr:'')+' ›';
 if(link.textContent!==text)link.textContent=text;
};
(() => {
 let owner='',done=false,checking=false,next=0;
 const token=()=>localStorage.getItem('ing_token');
 const visible=el=>el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
 function available(){
   if(window.dmLevelBusy?.()||window.dmLegendBusy()||document.hidden||window.dmGuestMode||window.dmTeacherPortalMode||
     typeof aktifOgrenciAdi==='undefined'||!aktifOgrenciAdi||aktifOgrenciAdi.toLowerCase()==='teacher'||
     (typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)||
     !visible(document.getElementById('panel-alani'))||!window.supabaseClient?.rpc||
     !(window.dmProgression?.level?.()>=5)||window.dmPapiJourney?.active?.()||window.dmPapiNotices?.blocked?.()||
     document.documentElement.classList.contains('dm-game-playing'))return false;
   return !Array.from(document.querySelectorAll('dialog[open],#dmLegendFrame,#dmLevelUp,#dmBootSplash,#oturumYuklemeOverlay,#rtProfileBackdrop,#dmWeeklyPanel,#dmGoalAnnouncement,#genelSonucOverlay,#dmStartPlacement,#dmRouteChoice,.game-modal-overlay,.duy3-overlay,#dmEmailGuide,[role=dialog][aria-modal=true]')).some(visible)
 }
 async function check(){
   const key=token();
   if(owner!==key){owner=key;done=false;next=Date.now()+4000}
   if(!key||done||checking||Date.now()<next||!available())return;
   checking=true;next=Date.now()+20000;
   try{
    const {data,error}=await window.supabaseClient.rpc('dm_legend_welcome',{p_token:key,p_seen:false});
    if(error||key!==token())return;
    if(data===false){done=true;return}
    if(data===true&&available())window.dmScreens.offer('avatar','legendWelcome',()=>{
     if(available()&&window.dmLegendsOpen('welcome')){next=Date.now()+90000;return document.getElementById('dmLegendFrame')}
    },()=>{done=true},()=>!done&&key===token());
   }catch{}finally{checking=false}
 }
 document.addEventListener('dm:legend-welcomed',()=>{done=true});
 setInterval(check,2500);
})();
