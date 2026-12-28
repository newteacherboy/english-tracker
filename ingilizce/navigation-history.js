/* View return paths keep live DOM and native cleanup; never clone a running game. */
(()=>{'use strict';
const primary=new Set(['tab-dunya','tab-aktiviteler','tab-derscalis','tab-meduakis','tab-magaza']);
const frames=[];let clearing=false,direct=false,profileDockReturn=false,revision=0;
const identity=()=>String(typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi||'')+'|'+(localStorage.getItem('ing_token')||'');
const visible=el=>!!el?.isConnected&&!el.hidden&&!el.hasAttribute('data-dm-nav-suspended')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
const style=document.createElement('style');style.textContent='[data-dm-nav-suspended]{display:none!important}';document.head.append(style);
function snapshot(el){if(!el)return null;const nodes=[el,...el.querySelectorAll('*')].filter(n=>n===el||n.scrollTop||n.scrollLeft);return {el,active:el.classList.contains('active'),display:el.style.display,hidden:el.hidden,aria:el.getAttribute('aria-hidden'),inert:el.inert,scroll:nodes.map(n=>[n,n.scrollTop,n.scrollLeft]),focus:document.activeElement};}
function capture(){const top=[...frames].reverse().find(f=>visible(f.el));if(top)return snapshot(top.el);const overlays=[...document.querySelectorAll('.dm-member-overlay,.rt-overlay,#rtProfileBackdrop,.dm-teacher-chat-overlay')].filter(visible);if(overlays.length)return snapshot(overlays.at(-1));return snapshot([...document.querySelectorAll('.dc-fullscreen-overlay.active')].filter(visible).at(-1));}
function restore(s){if(!s?.el?.isConnected)return;const el=s.el;el.removeAttribute('data-dm-nav-suspended');el.hidden=s.hidden;if(s.aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',s.aria);el.inert=s.inert;if(s.active){document.querySelectorAll('.dc-fullscreen-overlay.active').forEach(n=>{if(n!==el)n.classList.remove('active');});el.classList.add('active');}el.style.display=s.display;const paint=()=>{s.scroll.forEach(([n,y,x])=>{if(n.isConnected){n.scrollTop=y;n.scrollLeft=x;}});if(s.focus?.isConnected&&el.contains(s.focus))s.focus.focus?.({preventScroll:true});};paint();requestAnimationFrame(paint);window.dcBottomNavSenkronize?.();}
function track(el,options={}){if(!el||clearing||direct||frames.some(f=>f.el===el))return;const parent=options.parent===undefined?capture():options.parent;if(parent?.el===el)return;const frame={el,parent,close:options.close,back:options.back,owner:identity(),revision};frames.push(frame);watchTop();if(parent?.el?.isConnected&&!parent.el.classList.contains('dc-fullscreen-overlay')&&parent.el.id!=='rtProfileBackdrop'){parent.el.setAttribute('data-dm-nav-suspended','');parent.el.setAttribute('aria-hidden','true');parent.el.inert=true;}return frame;}
function leave(el){const i=frames.findIndex(f=>f.el===el);if(i<0)return false;const frame=frames[i];frames.splice(i,1);watchTop();if(clearing||frame.owner!==identity()||frame.revision!==revision)return false;if(i<frames.length)return false;restore(frame.parent);return !!frame.parent?.el?.isConnected;}
function clear(){revision++;clearing=true;const old=frames.splice(0).reverse();watchTop();for(const f of old){f.el.removeAttribute('data-dm-nav-suspended');try{f.close?.();}catch(e){console.warn('[Ekran kapatma]',e);}}clearing=false;}
function hasReturn(){const f=frames.at(-1);return !!f?.parent?.el?.isConnected&&!primary.has(f.parent.el.id)||[...document.querySelectorAll('[role=dialog],.rubric-modal,.game-modal-overlay')].some(el=>el.id!=='rtProfileBackdrop'&&visible(el));}
// Observe only registered views. Native exits still stop clocks, audio and requests first.
let queued=false;function sync(){queued=false;if(clearing)return;const top=frames.at(-1);if(top)watchTop();if(top&&!visible(top.el)&&!top.el.hasAttribute('data-dm-nav-suspended'))leave(top.el);}
// Changes inside a game (scores, positions) do not close its container.
const viewObserver=new MutationObserver(records=>{
 const el=frames.at(-1)?.el;
 if(!el||records.every(r=>r.type==='childList' && !Array.from(r.removedNodes).some(n=>n===el||n.contains(el))))return;
 if(!queued){queued=true;queueMicrotask(sync);}
});
function watchTop(){
 viewObserver.disconnect();
 for(let node=frames.at(-1)?.el;node;node=node.parentElement){
  viewObserver.observe(node,{childList:true,attributes:true,attributeFilter:['class','style','hidden']});
 }
}
document.addEventListener('click',event=>{
 const item=event.target.closest('#bottomNavMobile [data-ekran]');
 if(!item)return;
 profileDockReturn=item.dataset.ekran==='tab-profile-menu' && Boolean(window.dmProfileReturnPending);
 direct=true;
 window.dmProfileReturnPending=false;
 clear();
 requestAnimationFrame(()=>{direct=false;profileDockReturn=false;});
},true);
document.addEventListener('dm:login',()=>{clear();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const f=frames.at(-1);if(!f||!visible(f.el)||!f.close)return;e.preventDefault();e.stopImmediatePropagation();(f.back||f.close)();},true);
function nativeBack(){const frame=[...frames].reverse().find(f=>visible(f.el));if(!frame||!(frame.back||frame.close))return false;(frame.back||frame.close)();return true;}
window.dmViewHistory={back:nativeBack,capture,track,leave,clear,hasReturn,hasOpenPanel:()=>frames.some(({el})=>!primary.has(el.id)&&visible(el)),parent:el=>frames.find(f=>f.el===el)?.parent||capture(),isDirect:()=>direct||clearing,profileDockReturn:()=>profileDockReturn,ticket:()=>({owner:identity(),revision}),valid:t=>!t||t.owner===identity()&&t.revision===revision};
// Full-screen destinations and legacy games share the same origin capture.
const bindings=[['sifreDegistirAc','sifreIslemModal','sifreIslemKapat'],['dmIlerlememAc','tab-ilerlemem'],['dmBasarilarimAc','tab-basarilarim'],['dmDolabimAc','tab-dolabim'],['dersCalisTamEkranAc','tab-derscalis','dersCalisTamEkranKapat'],['sanaOzelTamEkranAc','tab-sanaozel','sanaOzelTamEkranKapat'],['aktivitelerTamEkranAc','tab-aktiviteler','aktivitelerTamEkranKapat'],['hafizaOyunAc','hafizaOyunOverlay','hafizaOyunKapat'],['yagmurOyunAc','yagmurOyunOverlay','yagmurOyunKapat'],['asmacaOyunAc','asmacaOyunOverlay','asmacaOyunKapat'],['kelimebulOyunAc','kelimebulOyunOverlay','kelimebulOyunKapat'],['boslukOyunAc','boslukOyunOverlay','boslukOyunKapat'],['jpOyunAc','jpOyunOverlay','jpOyunKapat'],['kelimeYarismasiAc','kelimeYarismaOverlay','kelimeYarismasiKapat'],['esOyunAc','esOyunOverlay','esOyunKapat'],['trenOyunAc','trenOyunOverlay','trenOyunKapat']];
function install(){for(const [fn,id,close] of bindings){const original=window[fn];if(typeof original!=='function'||original.dmViewHistoryWrapped)continue;const wrapped=function(...args){const parent=capture(),skip=direct||visible(document.getElementById(id)),owner=identity(),turn=revision;const result=original.apply(this,args);const attach=()=>{const el=document.getElementById(id);if(!skip&&visible(el)&&owner===identity()&&turn===revision)track(el,{parent,close:close?()=>window[close]?.():()=>el.classList.remove('active'),back:()=>{const button=el.querySelector('.dm-profile-back,.dc-exit-btn,.game-close-btn');if(button)button.click();else if(close)window[close]?.();else el.classList.remove('active');}});};attach();if(result?.then)result.then(attach,()=>{});return result;};Object.assign(wrapped,original);wrapped.dmViewHistoryWrapped=true;window[fn]=wrapped;}}
document.addEventListener('DOMContentLoaded',install,{once:true});document.addEventListener('load',e=>{if(e.target.tagName==='SCRIPT')install();},true);install();
})();
