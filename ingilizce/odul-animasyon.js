/* Shared counter and combo feedback. Resource popups are disabled. */
(()=>{'use strict';
if(window.dmRewardFx)return;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
function pulse(target){
 if(!target)return;target.classList.remove('dm-reward-pulse');void target.offsetWidth;target.classList.add('dm-reward-pulse');
 setTimeout(()=>target.classList.remove('dm-reward-pulse'),700);
}
// Count the first text node so labels like "24 / 30" keep their small suffix.
function countUp(el,from,to,{duration=600,format=n=>String(n)}={}){
 if(!el)return Promise.resolve();
 const node=[...el.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim())||el.firstChild;
 const write=v=>{if(node&&node.nodeType===3)node.nodeValue=format(v);else el.textContent=format(v);};
 from=Math.floor(Number(from));to=Math.floor(Number(to));
 if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from||reduced()){write(to);return Promise.resolve();}
 el.dataset.dmCounting='1';write(from);
 return new Promise(done=>{
  const start=performance.now(),span=to-from;
  const step=now=>{const t=Math.min(1,(now-start)/duration),eased=1-Math.pow(1-t,3);write(Math.round(from+span*eased));
   if(t<1&&el.isConnected)requestAnimationFrame(step);else{write(to);delete el.dataset.dmCounting;done();}};
  requestAnimationFrame(step);
 });
}

/* Kombo B: üst çubuğun altında ince şerit + ilerleme çizgisinde tek parıltı. */
function combo(root,{streak=3,gain=0,text}={}){
 const host=root&&root.isConnected?root:document.body;
 host.querySelector(':scope>.dm-combo-strip')?.remove();
 const el=document.createElement('div');el.className='dm-combo-strip';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
 const label=text||(streak+' doğru üst üste!');
 el.setAttribute('aria-label',label+(gain>0?' '+gain+' enerji kazandın.':''));
 el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-7 1-10z"/></svg><span class="dm-combo-text"></span>'+(gain>0?'<b>+'+gain+' ⚡</b>':'');
 el.querySelector('.dm-combo-text').textContent=label;
 // Place the strip right under the visible top bar of the current screen.
 const bar=[...(host.querySelectorAll?host.querySelectorAll('.dm-school-lesson-head,.ml-shell,.gg-top'):[])].find(visible);
 const top=bar?Math.max(8,(bar.matches('.ml-shell')?bar.querySelector('.ml-progress')||bar:bar).getBoundingClientRect().bottom+8):Math.max(12,(window.visualViewport?.offsetTop||0)+70);
 el.style.top=top+'px';
 host.append(el);setTimeout(()=>el.remove(),reduced()?2200:1900);
 host.classList.remove('dm-combo-glow');void host.offsetWidth;host.classList.add('dm-combo-glow');setTimeout(()=>host.classList.remove('dm-combo-glow'),1200);
 return el;
}


function fly(){return Promise.resolve();}
function capture(){}
function sync(){}
function result(){}
window.dmRewardFx={fly,countUp,combo,pulse,capture,sync,result};
})();
