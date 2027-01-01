/* Student navigation motion. Presentation only, no network or layout reads. */
(function(){
 'use strict';
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const running=new Set();
 let frame=0,waiting=0,screen='',seen=new WeakSet(),rankStart=null;
 function skip(){
  return reduced?.matches||document.hidden||document.documentElement.matches('.dm-low-end,.dm-game-playing');
 }
 function reset(){
  cancelAnimationFrame(frame);clearTimeout(waiting);
  for(const animation of running)animation.cancel();
  running.clear();screen='';rankStart=null;seen=new WeakSet();
 }
 function play(el,frames,delay,duration){
  if(!el?.animate||delay<=-duration)return;
  try{
   const a=el.animate(frames,{id:'dm-flow75',duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'});
   running.add(a);
   a.onfinish=a.oncancel=()=>running.delete(a);
  }catch{}
 }
 function pop(el,delay){
  play(el,[{opacity:0,translate:'0 14px',scale:'.87'},{opacity:1,translate:'0 -2px',scale:'1.025',offset:.77},{opacity:1,translate:'none',scale:'1'}],delay,215);
 }
 function reveal(el,delay){
  play(el,[{clipPath:'inset(100% -6px -6px round 13px)',translate:'0 12px'},{clipPath:'inset(-6px round 13px)',translate:'none'}],delay,245);
 }
 function podium(root){
  if(!root||screen!=='tab-rankings'||skip()||seen.has(root))return;
  const places=root.querySelectorAll('.dm-open-place:not(.dm-open-empty),.dm-lig-place');
  if(!places.length)return;
  seen.add(root);
  const now=performance.now();
  if(rankStart===null)rankStart=now;
  const elapsed=now-rankStart;
  if(elapsed>970)return;
  reveal(root.querySelector('.r66-camp'),-elapsed);
  for(const place of places){
   const n=Number(place.className.match(/place-([123])\b/)?.[1]);
   if(!n)continue;
   const start=120+(3-n)*98-elapsed;
   const step=place.querySelector('.dm-open-step,.dm-lig-step');
   if(!step){pop(place,start);continue;}
   play(step,[{clipPath:'inset(100% 0 0 round 12px)',translate:'0 -22px'},{clipPath:'inset(0 0 -5px round 12px)',translate:'0 -15px',offset:.55},{clipPath:'inset(0 0 -5px round 12px)',translate:'none'}],start,335);
   for(const child of place.children)if(child!==step)pop(child,start+(child.matches('.dm-open-crown')?426:282));
  }
  pop(root.querySelector('.r66-self'),655-elapsed);
  reveal(root.querySelector('.r66-section-head'),690-elapsed);
  const rows=root.querySelector('.dm-lig-list')?.children;
  for(let i=0;i<Math.min(4,rows?.length||0);i++)pop(rows[i],720+i*32-elapsed);
 }
 const groups={
  'tab-duel-home':['#dmDuelHome','.dm-dv3-arena-hero','.dm-dv3-shelf-game','.dm-dv3-cta-wrap','.dm-dv3-card'],
  'tab-dunya':['#tab-dunya','.rt-medal-unit','.rt-medal-header > *','.rt-quick-actions > *'],
  'tab-aktiviteler':['#tab-aktiviteler','.gg-game-categories','#ggGameCatalog > .papi-farm-launch:not([hidden])','.gg-shortcuts'],
  'tab-meduakis':['#tab-meduakis .dm-t64','.t64-camp','.t64-person','.t64-actions > button','.t64-section'],
  'tab-profile-menu':['.dm-student-shortcuts','.p68-banner','[data-shortcut]'],
  'tab-rankings':['#tab-meduakis .dm-lig'],
  'store':['#tab-magaza.ds-home-mode','.ds-room','.ds-pack','.s72-wallet,.ds-chests'],
  'plans':['.studio72','.s72-hero','.s72-perks > div','.s72-options button']
 };
 function enter(id){
  reset();
  if(skip()||!Object.prototype.hasOwnProperty.call(groups,id))return;
  screen=id;
  const [selector,...parts]=groups[id];
  let tries=0;
  function draw(){
   if(screen!==id||skip())return;
   const root=document.querySelector(selector);
   if(!root||(!parts.length?!root.querySelector('.dm-lig-podium'):!root.querySelector(parts[0]))){
    if(++tries<7)waiting=setTimeout(()=>{frame=requestAnimationFrame(draw)},Math.min(600,45*2**tries));
    return;
   }
   if(!parts.length){podium(root);return;}
   parts.forEach((part,index)=>{
    const nodes=root.querySelectorAll(part);
    for(let i=0;i<Math.min(nodes.length,8);i++){
     if(index===0)reveal(nodes[i],0);
     else pop(nodes[i],Math.min(360,90+(index-1)*65+i*54));
    }
   });
  }
  frame=requestAnimationFrame(draw);
 }
 document.addEventListener('click',event=>{
  const target=event.target;
  const tab=target.closest?.('#bottomNavMobile [data-ekran]');
  if(tab){enter(tab.dataset.ekran);return;}
  if(target.closest?.('.dm-lig [data-lig-mode],.dm-lig [data-lig-code]'))enter('tab-rankings');
  const item=target.closest?.('.dm-student-shortcuts [data-shortcut]');
  if(item){
   const label=item.textContent.trim();
   if(label.includes('Mağaza'))enter('store');
   else if(label.includes('Premium Paketler'))enter('plans');
   else reset();
  }
 },true);
 window.dmContentSpring={podium,reset};
 document.addEventListener('dm:logout',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 reduced?.addEventListener?.('change',()=>{if(reduced.matches)reset()});
})();
