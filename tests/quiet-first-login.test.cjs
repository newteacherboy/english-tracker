const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');

function fixture(character=false){
 const dom=new JSDOM('<body><div id="tab-dunya"></div><div id="dmSapanFirtinasiOverlay" hidden></div></body>',{url:'https://app.test/',runScripts:'outside-only',pretendToBeVisual:true});
 const {window:w}=dom;
 const clock=[];
 w.setInterval=fn=>clock.push(fn);
 w.requestAnimationFrame=fn=>{queueMicrotask(()=>{if(w.document)fn();});return 1;};
 w.HTMLElement.prototype.getClientRects=function(){return this.isConnected&&!this.hidden&&this.style.display!=='none'?[{}]:[];};
 w.aktifOgrenciAdi='Student';
 w.yo=character?{karakter:{cins:'k'}}:{};
 w.localStorage.setItem('ing_token','test-session');
 const load=name=>w.eval(fs.readFileSync('ingilizce/'+name+'.js','utf8'));
 load('papi-flow');load('notice-surface');
 const flush=async()=>{await new Promise(setImmediate);for(const tick of clock)await tick();await new Promise(setImmediate);};
 function notice(id='dmPlacementInvite'){
  const el=w.document.createElement('div');
  el.id=id;
  el.innerHTML='<section class="dm-member-sheet"><h2>İngilizce seviyeni keşfet</h2><p>Başlangıç seviyeni ölç.</p><button>Seviye sınavını aç</button></section>';
  w.document.body.append(el);
  return el;
 }
 return {dom,w,load,notice,flush};
}

test('first login drops passive sheets before and after character selection and does not consume the teacher announcement',async()=>{
 const f=fixture();
 try{
  const announcement=f.notice('duyuruOverlay');announcement.style.display='flex';
  const placement=f.notice();
  await f.flush();
  assert.equal(announcement.style.display,'none');
  assert.equal(placement.isConnected,false);
  assert.equal(f.w.dmPapiNotices.defer('welcome',()=>assert.fail('welcome must not run')),true);
  f.w.yo.karakter={cins:'k'};
  f.w.yo.dmPapiIlkTanitim=Date.now();
  assert.equal(f.w.dmPapiNotices.firstLogin(),true);
  const after=f.notice();
  await f.flush();
  assert.equal(after.isConnected,false);
  f.w.document.dispatchEvent(new f.w.Event('dm:logout'));
  f.w.document.dispatchEvent(new f.w.Event('dm:login'));
  assert.equal(f.w.dmPapiNotices.firstLogin(),false);
 }finally{f.dom.window.close();}
});

test('Parkur and Sapan Fırtınası hold a passive notice with one shared mascot until a safe screen',async()=>{
 const f=fixture(true);
 try{
  const route=f.w.document.querySelector('#tab-dunya');
  const game=f.w.document.querySelector('#dmSapanFirtinasiOverlay');
  route.classList.add('active');
  const el=f.notice();
  await f.flush();
  assert.equal(f.w.dmNoticeSurface.isVisible(el),false);
  route.classList.remove('active');game.hidden=false;
  await f.flush();
  assert.equal(f.w.dmNoticeSurface.isVisible(el),false);
  game.hidden=true;
  await f.flush();
  assert.equal(f.w.dmNoticeSurface.isVisible(el),true);
  assert.equal(el.querySelectorAll('.dm-notice-hero img').length,1);
  assert.equal(el.querySelectorAll('.dm-notice-copy img').length,0);
 }finally{f.dom.window.close();}
});

test('the first character selection starts one three-step tour covering all six current tabs',async()=>{
 const f=fixture();
 try{
  f.load('papi-tanitim');
  f.w.yo.karakter={cins:'k'};
  f.w.document.dispatchEvent(new f.w.Event('dm:first-character-chosen'));
  await new Promise(resolve=>setTimeout(resolve,20));
  const doc=f.w.document,titles=[];
  for(let step=1;step<=3;step++){
   const tour=doc.getElementById('dmPapiTour');
   assert.ok(tour);
   assert.match(tour.querySelector('small').textContent,new RegExp(step+' / 3'));
   titles.push(...Array.from(tour.querySelectorAll('h3'),h=>h.textContent));
   assert.equal(tour.querySelectorAll('li').length,4);
   tour.querySelector('[data-intro-next]').click();
  }
  assert.deepEqual(titles,['Parkur','Oyunlar','Düello','Takımım','Sıralamam','Profil']);
  assert.equal(doc.getElementById('dmPapiTour'),null);
 }finally{f.dom.window.close();}
});
