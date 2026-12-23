(()=>{
const levels=[5,10,20,30,40,41,51,61,71,81,91,100];
const hues=['#ffc655','#56cafa','#8ade57','#448fff','#ff5858','#27eab1','#91eaff','#cb72ff','#ff7834','#23baff','#dc76ff','#ffca53'];
const crops=[[8,0,375,440],[389,0,380,440],[777,0,375,440],[1157,0,379,440],[0,450,497,545],[506,442,480,556],[995,449,541,548]];
function face(n,size='100%'){
 const i=levels.indexOf(+n);
 if(i<0)return '';
 let [x,y,w,h]=i<5?[i%3*512,Math.floor(i/3)*512,512,512]:crops[i-5];
 const sw=i<5?512:w*.82,sh=sw;
 x+=(w-sw)/2;y+=i<5?0:h*.01;
 return '<span role="img" aria-label="Seviye '+n+' Papi" class="lp-face" style="--hue:'+hues[i]+';--diam:'+size+';--sheet:var(--'+(i<5?'junior':'senior')+');--sx:'+153600/sw+'%;--sy:'+102400/sh+'%;--x:'+x*100/(1536-sw)+'%;--y:'+y*100/(1024-sh)+'%"><i></i><em></em></span>';
}
window.legendFace=face;
if(document.getElementById('hero'))return;
const selector='[data-dm-avatar],#userAvatarLetter';
let viewer='',epoch=0,timer=0,waiting=false;
let activeBatch=new Set();
const cache=new Map(),pending=new Set();
const who=()=>typeof aktifOgrenciAdi==='string'?aktifOgrenciAdi:'';
const nameOf=node=>node.id==='userAvatarLetter'?who():node.dataset.dmAvatar;
const watch=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('lp-sleep',!e.isIntersecting)));
function sync(){
 let t=localStorage.getItem('ing_token')||'';
 if(t!==viewer){viewer=t;epoch++;cache.clear();pending.clear()}
}
function updateCharacter(node,name,entry){
 if(!name||!entry||!entry.character||!['k','e'].includes(entry.character.cins))return;
 const old=node.querySelector(':scope > .dm-starter-avatar, :scope > .dm-synced-character, :scope > svg[aria-label="Karakter"]');
 if(!old)return;
 const character=entry.character,key=JSON.stringify(character);
 if(old.dataset.dmPortraitKey===key)return;
 const size=Math.max(1,Math.min(512,Number(old.getAttribute('width'))||Math.round(node.getBoundingClientRect().width)||48));
 const html=window.karakterSvg?.(name,size,{karakter:character});
 if(!html||!html.startsWith('<svg ' )||html.includes('dm-starter-avatar'))return;
 const tmp=document.createElement('span');tmp.innerHTML=html;
 const portrait=tmp.firstElementChild;if(!portrait)return;
 portrait.classList.add('dm-synced-character');portrait.dataset.dmPortraitKey=key;
 old.replaceWith(portrait);
}
function update(node){
 const name=nameOf(node),entry=cache.get(name),n=entry?.n||0;
 updateCharacter(node,name,entry);
 const old=node.querySelector(':scope > .lp-face');
 if(!n||!old||node.dataset.papiLevel!==String(n)){
  if(old){watch.unobserve(old);old.remove()}
  node.classList.toggle('lp-owner',!!n);node.dataset.papiLevel=String(n);
  if(n){node.insertAdjacentHTML('beforeend',face(n));watch.observe(node.lastElementChild)}
 }
 if(viewer&&name&&!activeBatch.has(name)&&(!entry||Date.now()>entry.expiry)){pending.add(name);if(!timer&&!waiting)timer=setTimeout(fetchBatch,55)}
}
window.dmResetLegend=async()=>{
 const t=localStorage.getItem('ing_token');if(!t)return;
 const {error}=await window.supabaseClient.rpc('dm_legend_select',{p_token:t,p_level:0});
 if(error)throw Error('Avatar değiştirilemedi. Tekrar dene.');
 if(t===localStorage.getItem('ing_token'))window.dmLegendChosen(0)
};
function refresh(){sync();document.querySelectorAll(selector).forEach(update)}
async function fetchBatch(){
 timer=0;sync();if(!viewer||!pending.size||!window.supabaseClient?.rpc)return;
 const batch=[...pending].slice(0,100),version=epoch;
 batch.forEach(n=>pending.delete(n));waiting=true;activeBatch=new Set(batch);
 try{
  const {data,error}=await window.supabaseClient.rpc('dm_profile_portraits',{p_token:viewer,p_names:batch});
  sync();if(error||version!==epoch)return;
  const choices=new Map((data||[]).map(a=>[a.name,a]));
  for(const name of batch){const row=choices.get(name);const n=levels.includes(Number(row?.milestone))?Number(row.milestone):0;cache.set(name,{n,character:row?.karakter||null,expiry:Date.now()+90000});}
  document.querySelectorAll(selector).forEach(node=>{if(batch.includes(nameOf(node)))update(node)});
 }catch{}finally{waiting=false;activeBatch.clear();if(pending.size&&!timer)timer=setTimeout(fetchBatch,55)}
}
window.dmLegendChosen=n=>{
 sync();epoch++;const character=typeof yo!=='undefined'?yo?.karakter:null;cache.set(who(),{n,character,expiry:Date.now()+90000});refresh()
};
new MutationObserver(rs=>{
 sync();
 for(const r of rs){
  if(r.target.matches?.(selector)&&!r.target.querySelector(':scope > .lp-face'))update(r.target);
  if(r.type==='attributes')update(r.target);
  for(const el of r.addedNodes)if(el.nodeType===1&&!el.matches('.lp-face')){if(el.matches(selector))update(el);el.querySelectorAll(selector).forEach(update)}
 }
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-dm-avatar']});
for(const e of ['dm:login','dm:logout','visibilitychange'])document.addEventListener(e,refresh);
refresh()
})();
