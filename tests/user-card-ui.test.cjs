const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const source=fs.readFileSync('ingilizce/user-card.js','utf8');
const flush=async()=>{for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));};
function fixture(handler){
 const dom=new JSDOM('<body><section id="tab-meduakis" class="active"><button id="friend" data-person="Ece">Ece</button><p id="keep">Liste burada kalır</p></section></body>',{url:'https://app.dijimedu.com/ingilizce/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,calls=[],actions=[];
 w.aktifOgrenciAdi='Self';w.apiURL='/api';w.localStorage.setItem('ing_token','self-token');w.maTakip=new Set();w.dolapTamBoySVG=()=>'<svg viewBox="0 0 200 390" aria-label="Tam boy karakter"></svg>';
 for(const [fn,key] of [['dmMessageAc','message'],['dmGiftAc','gift'],['dmDuelAc','duel']])w[fn]=id=>actions.push([key,id]);
 w.dmLiveDuel={invite:id=>actions.push(['duel',id])};
 w.dmSocialSafety={report:(kind,id)=>actions.push(['report',kind,id])};w.maCiz=()=>actions.push(['redraw']);w.maToast=()=>{};
 w.maTakipDegistir=async(id)=>{w.maTakip.has(id)?w.maTakip.delete(id):w.maTakip.add(id)};
 w.dmMeduPro={api:async(op,body)=>actions.push([op,body.alici])};
 w.fetch=async(url,options)=>{const b=JSON.parse(options.body);calls.push(b);if(handler)return handler(b,options);return {ok:true,json:async()=>({ok:true,name:b.kullanici,level:18,streak:12,league:'super',character:{cins:'k',s:{}}})}};
 w.document.getElementById('friend').getBoundingClientRect=()=>({left:24,right:60,top:500,width:36,height:36});
 w.eval(source);const open=async(id='Ece')=>{await w.dmUserCard.open(id,w.document.getElementById('friend'));await flush();};
 return {w,calls,actions,open,close:()=>w.close()};
}
test('anchored card keeps current page and has four actions, real stats and full body; reopening uses cache',async()=>{const f=fixture();try{await f.open();const d=f.w.document;assert.equal(d.querySelectorAll('#dmUserCard').length,1);assert.equal(d.querySelectorAll('[data-user-action]').length,4);assert.match(d.querySelector('.uc-stats').textContent,/Süper Lig.*12 gün seri.*18. seviye/);assert(d.querySelector('.uc-character svg'));assert.equal(d.getElementById('keep').textContent,'Liste burada kalır');assert.equal(f.calls.length,1);assert.equal(f.calls[0].islem,'kullaniciBilgiKarti');assert(!f.calls.some(x=>x.islem==='sosyalOgrencilerGetir'));f.w.dmUserCard.close();await f.open();assert.equal(f.calls.length,1);d.dispatchEvent(new f.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert(!d.getElementById('dmUserCard'));}finally{f.close()}});
test('retired message and gift are absent; duel and real report open existing actions for the selected peer',async()=>{const f=fixture();try{await f.open();assert.equal(f.w.document.querySelector('[data-user-action="message"]'),null);assert.equal(f.w.document.querySelector('[data-user-action="gift"]'),null);f.w.dmUserCard.close();for(const action of ['duel','report']){await f.open();f.w.document.querySelector('[data-user-action="'+action+'"]').click();await flush();assert(!f.w.document.getElementById('dmUserCard'));}assert.deepEqual(f.actions,[['duel','Ece'],['report','user','Ece']]);}finally{f.close()}});
test('following retains button icon and block removes follow, preserves card and allows unblock',async()=>{const f=fixture();try{await f.open();const d=f.w.document,b=d.querySelector('[data-user-action="follow"]');b.click();await flush();assert(f.w.maTakip.has('Ece'));assert(b.querySelector('svg'));assert.match(b.textContent,/Takip Ediliyor/);d.querySelector('[data-user-action="block"]').click();await flush();assert(!f.w.maTakip.has('Ece'));assert(d.getElementById('dmUserCard'));assert.match(d.querySelector('[data-user-action="block"]').textContent,/Engeli Kaldır/);assert.equal(d.querySelector('[data-user-action="duel"]').getAttribute('aria-disabled'),'true');d.querySelector('[data-user-action="block"]').click();await flush();assert(!d.getElementById('dmUserCard'));assert.deepEqual(f.actions,[['ogrenciEngelle','Ece'],['redraw'],['ogrenciEngelKaldir','Ece']]);}finally{f.close()}});
test('late response cannot recreate a closed card or show another account data',async()=>{let resolve;const f=fixture(()=>new Promise(r=>resolve=r));try{const pending=f.w.dmUserCard.open('Ece');f.w.aktifOgrenciAdi='Other';f.w.document.dispatchEvent(new f.w.Event('dm:login'));resolve({ok:true,json:async()=>({ok:true,name:'Ece',level:18})});await pending;assert(!f.w.document.getElementById('dmUserCard'));}finally{f.close()}});
test('self actions disabled and background click / leaving Friends dismisses',async()=>{const f=fixture();try{await f.open('Self');assert([...f.w.document.querySelectorAll('[data-user-action]')].every(b=>b.getAttribute('aria-disabled')==='true'));for(const b of f.w.document.querySelectorAll('[data-user-action]')){assert.equal(b.disabled,false);b.click();await flush();assert.match(f.w.document.querySelector('.uc-notice').textContent,/Kendi|Kendin/);}assert.equal(f.actions.length,0);f.w.document.getElementById('keep').click();assert(!f.w.document.getElementById('dmUserCard'));await f.open();f.w.document.getElementById('tab-meduakis').classList.remove('active');await flush();assert(!f.w.document.getElementById('dmUserCard'));}finally{f.close()}});
test('failed response leaves all actions disabled and shows error',async()=>{const f=fixture(async()=>({ok:false,json:async()=>({ok:false,mesaj:'Profil gizli'})}));try{await f.open();assert.match(f.w.document.querySelector('.uc-stats').textContent,/Profil gizli/);assert([...f.w.document.querySelectorAll('[data-user-action]')].every(b=>b.getAttribute('aria-disabled')==='true'));}finally{f.close()}});

test('locked actions keep the card open while report and block remain available',async()=>{const f=fixture();try{await f.open();f.w.dmProgression={require:()=>false};f.w.document.querySelector('[data-user-action="duel"]').click();await flush();assert(f.w.document.getElementById('dmUserCard'));assert.equal(f.actions.length,0);f.w.document.querySelector('[data-user-action="report"]').click();await flush();assert.deepEqual(f.actions,[['report','user','Ece']]);}finally{f.close()}});

test('level-locked buttons explain the required and current level without taking an action',async()=>{const f=fixture();try{f.w.dmProgression={allowed:()=>false,require:()=>false,level:()=>24};f.w.DijiProgressionCatalog={gates:{duello:25}};await f.open();const b=f.w.document.querySelector('[data-user-action="duel"]');assert.equal(b.disabled,false);assert.equal(b.getAttribute('aria-disabled'),'true');b.click();await flush();assert.match(f.w.document.querySelector('.uc-notice').textContent,/25.*24/);assert.equal(f.actions.length,0);assert(f.w.document.getElementById('dmUserCard'));}finally{f.close()}});

test('hidden profile can be unblocked only when server confirms own block',async()=>{const f=fixture(async()=>({ok:false,json:async()=>({ok:false,mesaj:'Profil gizli'})}));try{f.w.dmMeduPro.api=async(op,body)=>{f.actions.push([op,body.alici]);return {ok:true,blocked:true,mine:true};};await f.open();const d=f.w.document;assert.match(d.querySelector('[data-user-action="block"]').textContent,/Engeli Kaldır/);assert.equal(d.querySelector('[data-user-action="duel"]').getAttribute('aria-disabled'),'true');d.querySelector('[data-user-action="block"]').click();await flush();assert.deepEqual(f.actions,[['sosyalDurum','Ece'],['ogrenciEngelKaldir','Ece']]);}finally{f.close()}});

test('Pro and Premium Pro show the full-body character and their membership label',async()=>{
 for(const tier of ['pro','premium_pro']){
  const f=fixture(async()=>({ok:true,json:async()=>({
   ok:true,name:'Ece',membership_tier:tier,character:{cins:'k',s:{}}
  })}));
  try{
   f.w.karakterSvg=()=>'<svg aria-label="Küçük profil avatarı"></svg>';
   f.w.dmMemberAvatar={
    label:()=>'<span class="dm-avatar-label">'+tier+'</span>',
    bind:el=>{el.dataset.dmAvatarTier=tier;}
   };
   await f.open();
   assert(f.w.document.querySelector('.uc-character svg[aria-label="Tam boy karakter"]'));
   assert.equal(f.w.document.querySelector('.uc-character').dataset.dmAvatarTier,undefined);
   assert.equal(f.w.document.querySelector('.uc-details .dm-avatar-label').textContent,tier);
  }finally{f.close();}
 }
});
