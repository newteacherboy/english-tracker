/* Decorative only. All dates are Turkey time. */
(()=>{
'use strict';
const phases=[
 ['2026-12-27T00:00:00+03:00','snow'],
 ['2026-12-31T17:00:00+03:00','night'],
 ['2027-01-01T00:00:00+03:00','party'],
 ['2027-01-01T07:00:00+03:00','morning'],
 ['2027-01-01T19:00:00+03:00','']
].map(([date,name])=>[Date.parse(date),name]);
const tab=document.getElementById('tab-dunya');
if(!tab)return;
const css=document.createElement('link');
css.rel='stylesheet';css.href=new URL('season.css?v=1',document.currentScript.src);
const layer=document.createElement('div');
layer.className='winter27';
layer.setAttribute('aria-hidden','true');
layer.innerHTML='<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="w27lights"><stop stop-color="#fb357b"/><stop offset=".22" stop-color="#ffc416"/><stop offset=".4" stop-color="#02ccde"/><stop offset=".6" stop-color="#ff4faf"/><stop offset=".8" stop-color="#944dff"/><stop offset="1" stop-color="#ffc01b"/></linearGradient></defs></svg><i></i><b>2027</b><span></span><span></span>';
let route,unit,clock,watching=false;
const size=()=>{
 if(!route||!unit)return;
 const top=unit.getBoundingClientRect().bottom-route.getBoundingClientRect().top;
 layer.style.top=Math.max(0,top)+'px';
 layer.style.setProperty('--min-landscape',Math.round(layer.clientHeight*.75)+'px');
};
const resize=new ResizeObserver(size);
function mount(){
 const next=tab.querySelector(".rt-medal-route > .dmw-view")?.parentElement || null;
 const card=next?.querySelector('.rt-medal-unit');
 if(next===route&&card===unit&&layer.parentElement===next)return;
 resize.disconnect();layer.remove();route=next;unit=card;
 if(!unit)return;
 route.prepend(layer);
 resize.observe(route);resize.observe(unit);resize.observe(unit.parentElement);
 size();
}
const observer=new MutationObserver(records=>{
 if(records.some(r=>!r.target.closest('.rt-medal-world,.dmw-caption')))mount();
});
function refresh(){
 clearTimeout(clock);
 const now=Date.now();
 const next=phases.findIndex(([at])=>at>now);
 if(next<=0){
  observer.disconnect();resize.disconnect();layer.remove();css.remove();
  delete tab.dataset.winter27;
  document.removeEventListener('visibilitychange',refresh);
  window.removeEventListener('pageshow',refresh);
  return;
 }
 tab.dataset.winter27=phases[next-1][1];
 if(!watching){
  watching=true;document.head.append(css);
  observer.observe(tab,{childList:true,subtree:true});
 }
 mount();size();
 clock=setTimeout(refresh,Math.min(60000,phases[next][0]-now));
}
document.addEventListener('visibilitychange',refresh);
window.addEventListener('pageshow',refresh);
refresh();
})();
