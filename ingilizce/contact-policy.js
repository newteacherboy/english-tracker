(function(){
  'use strict';
  const API='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api';
  function studentToken(){try{return sessionStorage.getItem('ing_ogr_token')?'':localStorage.getItem('ing_token')||'';}catch{return '';}}
  // Retire the contact deadline UI. Email reminders live in member-experience.js.
  function clear(){
    window.dmContactFrozen=false;
    for(const id of ['cpBanner','cpBlock'])document.getElementById(id)?.remove();
    document.querySelectorAll('[data-cp-inert]').forEach(el=>{el.inert=false;el.removeAttribute('data-cp-inert');});
  }
  function logout(expectedToken=studentToken()){
    // A blocked account must be able to leave even when profile requests are offline.
    const current=studentToken();if(!current||current!==expectedToken)return false;
    try{window.dmSavedSessions?.forget(current);}catch{}
    for(const key of ['ing_token','ing_oturumAcik','ing_aktifOgrenci','ing_toplamSaniye'])localStorage.removeItem(key);
    sessionStorage.removeItem('dm_session_handoff_v1');
document.dispatchEvent(new Event('dm:contact-exit'));clear();
    try{void fetch(API,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'cikis',t:current})}).catch(()=>{});}catch{}
    // No pending save or revoke request may keep the learner trapped on this screen.
    window.location.replace('./?baslangic=1');return true;
  }
  window.dmContactPolicy={logout};
  document.addEventListener('dm:contact-block',clear);
  document.addEventListener('dm:login',clear);
  clear();
})();
