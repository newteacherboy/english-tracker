/* [11 Kas 2026] Durak başlatma · tasarım A ("mavi baloncuk").
   Parkurdaki bir durağa basınca başlatma kartı tam ekran açılmaz; basılan durağın hemen altında,
   ona okla bağlı mavi bir baloncuk olarak çıkar. Parkur arkada görünmeye devam eder.
   Başlatma işlemi hangi duraktan geldiyse o durağın kimliği haritada yeniden bulunur. */
(()=>{
 'use strict';
 function stopFor({b,d,chapter}={}){
  const stops=document.querySelectorAll('#tab-dunya .rt-medal-stop,#tab-dunya .dm-adventure-node');
  return [...stops].find(s=>s.getClientRects().length&&(
   chapter!=null?s.dataset.chapter===String(chapter):b!=null&&s.dataset.b===String(b)&&s.dataset.d===String(d)
  ));
 }

 function scroller(el){
  for(let n=el.parentElement;n&&n!==document.body;n=n.parentElement){
   const o=getComputedStyle(n).overflowY;
   if((o==='auto'||o==='scroll')&&n.scrollHeight>n.clientHeight+2)return n;
  }
  return document.scrollingElement||document.documentElement;
 }

 function reserveDockSpace(modal){
  const dock=document.getElementById('bottomNavMobile');
  const bounds=dock?.getBoundingClientRect();
  const badge=dock?.querySelector('.dm-nv2-oyna-disc')?.getBoundingClientRect();
  const top=bounds?.height?Math.min(bounds.top,badge?.height?badge.top:bounds.top):innerHeight;
  modal.style.setProperty('--dm-stop-dock-space',Math.ceil(Math.max(0,innerHeight-top))+'px');
  return top-12;
 }

 function position(modal){
  const card=modal.querySelector('.ml-entry-card');if(!card)return;
  const a=stopFor(modal._popStop);
  const disc=a?(a.querySelector('.rt-medal-disc')||a):null;
  modal.classList.remove('ml-pop-anchored','ml-pop-left');card.style.removeProperty('top');card.style.removeProperty('--pop-caret');
  const gap=18,limit=reserveDockSpace(modal);
  if(!disc)return;
  modal.classList.add('ml-pop-anchored');
  const ch=card.offsetHeight;
  const box=()=>{const d=disc.getBoundingClientRect(),w=(a.querySelector('.rt-medal-start-label')||a).getBoundingClientRect();return {top:d.top,left:d.left,width:d.width,height:Math.max(d.bottom,w.bottom)-d.top,bottom:Math.max(d.bottom,w.bottom)};};
  let r=box();
  if(r.bottom+gap+ch>limit||r.top<64){
   const sc=scroller(disc),target=Math.max(64,limit-ch-gap-r.height);
   const want=Math.min(target,Math.max(64,innerHeight*.18));
   try{sc.scrollTo({top:sc.scrollTop+(r.top-want),behavior:'instant'});}catch{sc.scrollTop+=r.top-want;}
   r=box();
  }
  const frame=modal.getBoundingClientRect();
  if(r.bottom+gap+ch>limit+1||r.bottom<frame.top){modal.classList.remove('ml-pop-anchored');return;}
  card.style.top=Math.round(r.bottom+gap-frame.top)+'px';
  const x=Math.max(28,Math.min(card.offsetWidth-28,r.left+r.width/2-(frame.left+(frame.width-card.offsetWidth)/2)));
  card.style.setProperty('--pop-caret',Math.round(x)+'px');
  modal.classList.toggle('ml-pop-left',x>card.offsetWidth*.6);
 }

 function place(modal,stop){
  if(!modal||!modal.classList.contains('ml-entry'))return;
  if(stop)modal._popStop=stop;
  modal.classList.add('ml-pop');
  // Oturum geri oku (play-navigation) bu karta ait değil: kapatmak için kart dışına dokunmak yeter.
  modal.querySelectorAll('.ml-entry-card [data-back],.ml-entry-card .dm-session-back').forEach(b=>b.style.setProperty('display','none','important'));
  if(!modal.dataset.popBound){
   modal.dataset.popBound='1';
   modal.addEventListener('click',e=>{
    if(modal.classList.contains('ml-entry')&&!e.target.closest('.ml-entry-card'))modal.querySelector('.ml-entry-card [data-back]')?.click();
   });
  }
  window.dmPlayNavigation?.sync();
  position(modal);
  requestAnimationFrame(()=>{if(modal.isConnected&&modal.classList.contains('ml-entry'))position(modal);});
 }

 let t=0;
 addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{
  const m=document.querySelector('#dmStoryLesson.ml-entry.ml-pop');if(m)position(m);
 },120);});

 window.dmDurakBaslat={place};
})();
