/* Shared reward flights and combo feedback. */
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


const symbols={xp:'💎',gold:'🪙',energy:'⚡'};
const account=()=>typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi;
const pending=new Map(),seen=new Set(),flying=new Set();
const targetFor=kind=>document.querySelector('.dm-papi-wallet [data-pw="'+kind+'"]:not([hidden])');
const blocked=()=>document.hidden||window.dmPapiNotices?.blocked?.()||window.dmNoticeSurface?.busy?.()||
 document.body.matches('.dm-solo-fullstage,.dm-play-session,.dm-game-viewport,.fg-game-locked');
let timer=0,anonymous=0;
async function fly(target,kind,value){
 if(!visible(target))return false;
 if(!reduced()){
  const box=target.getBoundingClientRect(),x=innerWidth/2,y=innerHeight*.54;
  const icon=document.createElement('span');icon.className='dm-reward-flight dm-reward-flight-'+kind;
  icon.textContent=symbols[kind]+' +'+value.toLocaleString('tr-TR')+(kind==='xp'?' XP':'');
  icon.setAttribute('role','status');
  document.body.append(icon);
  try{
   await icon.animate?.([
    {transform:'translate(-50%,-50%) scale(.65)',opacity:0},
    {transform:'translate(-50%,-55%) scale(1.1)',opacity:1,offset:.24},
    {transform:'translate(calc(-50% + '+(box.left+box.width/2-x)+'px), calc(-50% + '+(box.top+box.height/2-y)+'px)) scale(.2)',opacity:.7}
   ],{duration:740,easing:'ease-in-out',fill:'forwards'}).finished;
  }catch{}finally{icon.remove();}
 }
 return visible(target)&&!blocked();
}
function held(kind){
 const owner=account();
 let total=0;
 for(const reward of pending.values())if(reward.owner===owner)total+=reward[kind]||0;
 for(const flight of flying)if(flight.owner===owner&&flight.kind===kind)total+=flight.value;
 return total;
}
async function deliver(flight,delay){
 const {owner,kind,value}=flight;
 if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
 if(!flying.has(flight)||owner!==account())return;
 const target=targetFor(kind);
 const landed=!blocked()&&await fly(target,kind,value);
 if(!flying.delete(flight)||owner!==account())return;
 if(!landed){result({[kind]:value});return;}
 window.DijiMeduPapiWallet?.refresh?.();
 pulse(target);
 window.dmNoticeSurface?.rewardSound?.();
}
function check(){
 timer=0;
 if(!pending.size)return;
 if(blocked()){schedule();return;}
 const amounts={};
 for(const [id,reward] of pending){
  if(reward.owner!==account()){pending.delete(id);continue;}
  for(const kind of Object.keys(symbols)){
   if(!reward[kind]||!visible(targetFor(kind)))continue;
   amounts[kind]=(amounts[kind]||0)+reward[kind];delete reward[kind];
  }
  if(!Object.keys(symbols).some(kind=>reward[kind]))pending.delete(id);
 }
 Object.entries(amounts).forEach(([kind,value],i)=>{
  const flight={kind,value,owner:account()};
  flying.add(flight);void deliver(flight,i*145);
 });
 schedule();
}
function schedule(){if(pending.size&&!timer)timer=setTimeout(check,180);}
function result(reward,key){
 const owner=account();
 if(!owner||!reward)return;
 const id=owner+'|'+(key||'notice:'+ ++anonymous);
 if(seen.has(id))return;
 const amounts=Object.fromEntries(Object.keys(symbols).map(kind=>[kind,Math.max(0,Math.floor(Number(reward[kind])||0))]));
 if(!Object.values(amounts).some(Boolean))return;
 seen.add(id);
 if(seen.size>256)seen.delete(seen.values().next().value);
 pending.set(id,{...amounts,owner});schedule();
}
for(const event of ['dm:login','dm:logout'])document.addEventListener(event,()=>{pending.clear();seen.clear();flying.clear();});
function capture(){}
function sync(){}
window.dmRewardFx={fly,countUp,combo,pulse,capture,sync,result,held};
})();
