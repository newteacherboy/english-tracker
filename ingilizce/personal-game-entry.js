// Personal-game entry admission. Only the server can debit energy.
(() => {
 'use strict';
 const token=()=>sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token')||'';
 const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/papi-rewards';
 const games=new Set(['farm','kafa','vinc','hazine','balikci','asmaca']);
 const attempts=new Map();
 window.dmPersonalGameEnergyState=(reply,owner)=>{
  if(owner!==token()||window.dmTeacherPortalMode||!Number.isFinite(reply?.energy))return;
  window.genelEnerjiKalan=reply.energy;
  window.headerEnerjiGoster?.(reply.energy,reply.energyMax||window.genelEnerjiMax||25);
  window.dmGamesUI?.refresh?.();
 };
 window.dmPersonalGameEntry=async (game,expectedOwner=token())=>{
  const owner=token();
  if(owner!==expectedOwner)return false;
  if(!games.has(game)||!owner||window.dmTeacherPortalMode||window.dmGuestMode)return false;
  const key=owner+':'+game;
  let attempt=attempts.get(key);
  if(attempt?.pending)return false;
  if(!attempt){attempt={id:crypto.randomUUID(),pending:false};attempts.set(key,attempt);}
  attempt.pending=true;
  try{
   const result=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-diji-token':owner},body:JSON.stringify({action:'game_entry',game,entryId:attempt.id}),signal:AbortSignal.timeout(10000)});
   const reply=await result.json();
   if(owner!==token()||window.dmTeacherPortalMode)return false;
   window.dmPersonalGameEnergyState(reply,owner);
   if(reply.ok&&result.ok){attempts.delete(key);return true;}
   if(reply.code==='energy'){
    attempts.delete(key);
    window.genelEnerjiBittiGoster?.();
    window.yoToast?.(reply.message||'Oyuna başlamak için 5 enerji gerekli.');
   }else{
    if(result.status<500)attempts.delete(key);
    window.yoToast?.(reply.message||reply.mesaj||'Oyun girişi doğrulanamadı. Tekrar dene.');
   }
   return false;
  }catch{
   // Retain the same id if the network dropped after the debit.
   if(owner===token())window.yoToast?.('Oyun girişi doğrulanamadı. Tekrar dene.');
   return false;
  }finally{attempt.pending=false;}
 };
 document.addEventListener('dm:logout',()=>attempts.clear());
})();
