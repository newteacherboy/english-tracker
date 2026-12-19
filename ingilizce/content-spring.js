/* Opt-in, bounded presentation motion. No document observer, no layout scan. */
(function(){
 'use strict';
 let last='';
 function podium(root,scope=''){
  if(!root||document.hidden||document.documentElement.classList.contains('dm-game-playing')||
     document.documentElement.classList.contains('dm-low-end')||
     window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const places=Array.from(root.querySelectorAll('.dm-open-place:not(.dm-open-empty),.dm-lig-place')).slice(0,3);
  if(!places.length)return;
  const key=scope+'|'+places.map(p=>p.dataset.ligPerson||'').join('|');
  if(last===key)return;
  last=key;
  for(const place of places){
   const step=place.querySelector(':scope > .dm-open-step,:scope > .dm-lig-step');
   if(!step||typeof step.animate!=='function')continue;
   try{step.animate([{scale:'1 .18',transformOrigin:'center bottom'},{scale:'1 1.04',transformOrigin:'center bottom',offset:.7},{scale:'1',transformOrigin:'center bottom'}],{duration:300,easing:'ease-out'});}catch{}
  }
 }
 window.dmContentSpring={podium,reset:()=>{last='';}};
 document.addEventListener('dm:logout',window.dmContentSpring.reset);
})();
