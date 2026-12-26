const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('ingilizce/premium-play-offer.js','utf8');
function setup({result={completed:true,claimed:true,energy:7},claimed=true,native=true}={}){
 const dom=new JSDOM('<button id="origin">Başla</button>',{url:'https://app.dijimedu.com/ingilizce/',runScripts:'outside-only'}),w=dom.window,calls=[];
 w.localStorage.setItem('ing_token','verified-student-session-token');
 w.AbortSignal.timeout=()=>undefined;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.dmAndroidPlacements={rewardEnabled:()=>true,rewardAllowed:()=>true};
 if(native)w.dmAndroidAds={show:async kind=>{calls.push({ad:kind});return result;}};
 w.fetch=async(_url,options)=>{const b=JSON.parse(options.body);calls.push(b);return {ok:true,json:async()=>b.op==='ad-prepare'?{ok:true,offerId:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'}:{ok:true,claimed,remaining:claimed?1:0}};};
 w.eval(source);w.document.getElementById('origin').focus();return {w,calls,dom};
}
const tick=()=>new Promise(r=>setTimeout(r,15));
test('verified video redeems selected game and resumes once',async()=>{const {w,calls,dom}=setup();let ready=0;w.dmPremiumPlayOffer.open({game:'kartopu',onReady:()=>ready++});w.document.querySelector('[data-video]').click();await tick();assert.equal(ready,1);assert.deepEqual(calls.map(x=>x.op||x.ad),['ad-prepare','energy','ad-redeem']);assert.ok(calls.filter(x=>x.op).every(x=>x.game==='kartopu'));assert.equal(w.document.querySelector('.dmpo-veil'),null);dom.window.close();});
for(const [label,result] of [['dismissed',{completed:false}],['test',{completed:true,test:true}]])test(label+' video never redeems a real play',async()=>{const {w,calls,dom}=setup({result});let ready=0;w.dmPremiumPlayOffer.open({game:'word-goal',onReady:()=>ready++});w.document.querySelector('[data-video]').click();await tick();assert.equal(ready,0);assert.equal(calls.filter(x=>x.op==='ad-redeem').length,0);assert.ok(w.document.querySelector('.dmpo-status').textContent);dom.window.close();});
test('late proof rechecks without showing a second video',async()=>{const {w,calls,dom}=setup({claimed:false});w.dmPremiumPlayOffer.open({game:'rally'});const b=w.document.querySelector('[data-video]');b.click();await tick();assert.match(b.textContent,/kontrol et/);b.click();await tick();assert.equal(calls.filter(x=>x.ad).length,1);assert.equal(calls.filter(x=>x.op==='ad-redeem').length,2);dom.window.close();});
test('double tap does not start two ads',async()=>{const {w,calls,dom}=setup();w.dmPremiumPlayOffer.open({game:'dortnala'});const b=w.document.querySelector('[data-video]');b.click();b.click();await tick();assert.equal(calls.filter(x=>x.ad).length,1);dom.window.close();});
test('missing native bridge disables only the ad option',()=>{const {w,dom}=setup({native:false});w.dmPremiumPlayOffer.open({game:'cloud-flight'});assert.equal(w.document.querySelector('[data-video]').disabled,true);assert.equal(w.document.querySelector('[data-pro]').disabled,false);dom.window.close();});
test('Premium Pro button selects premium_pro and closes game first',()=>{const {w,dom}=setup();const calls=[];w.DMSatis={planlar:(...a)=>calls.push(a)};w.dmPremiumPlayOffer.open({game:'cloud-flight',onPlans:()=>calls.push('closed-game')});w.document.querySelector('[data-pro]').click();assert.equal(calls[0],'closed-game');assert.equal(calls[1][1],'premium_pro');assert.equal(w.document.querySelector('.dmpo-veil'),null);dom.window.close();});
test('account switch during video never redeems for another account',async()=>{const {w,calls,dom}=setup();let resolve;w.dmAndroidAds.show=()=>new Promise(r=>resolve=r);w.dmPremiumPlayOffer.open({game:'word-goal'});w.document.querySelector('[data-video]').click();await tick();w.localStorage.setItem('ing_token','different-account');w.document.dispatchEvent(new w.Event('dm:login'));resolve({completed:true,claimed:true});await tick();assert.equal(calls.filter(x=>x.op==='ad-redeem').length,0);assert.equal(w.document.querySelector('.dmpo-veil'),null);dom.window.close();});

test('all added personal games display the ad before Premium Pro',()=>{for(const game of ['kartopu','dortnala','zirve','maden','kristal','okcu','kusatma','football']){const {w,dom}=setup();w.dmPremiumPlayOffer.open({game});const b=[...w.document.querySelectorAll('.dmpo-veil button')];assert.ok(b.findIndex(x=>x.hasAttribute('data-video'))<b.findIndex(x=>x.hasAttribute('data-pro')));assert.match(w.document.querySelector('[data-video]').textContent,/1 Hak Daha Oyna/);dom.window.close();}});
test('teacher portal cannot open personal ad',()=>{const {w,dom}=setup();w.dmTeacherPortalMode=true;w.dmPremiumPlayOffer.open({game:'kartopu'});assert.equal(w.document.querySelector('.dmpo-veil'),null);dom.window.close()});

test('ski reward is an independent, wrapping button above the Premium card',()=>{
 const {w,dom}=setup(),frame=w.document.createElement('iframe');
 w.document.body.append(frame);
 const doc=frame.contentDocument;
 doc.body.innerHTML='<div id="promoBody"><p>Hakların bitti</p><div class="upgrade"><strong>Premium Pro ol!</strong><button id="packages" class="primary">Paketleri gör</button></div><button id="later">Sonuca dön</button></div>';
 const target=doc.getElementById('packages');target.getClientRects=()=>[{width:200,height:44}];
 let state={plan:'free',remaining:0};
 const refresh=w.dmPremiumPlayOffer.bindFrame(frame,{game:'zirve',valid:()=>true,status:()=>state,match:b=>b.id==='packages'});
 refresh();refresh();
 const ad=doc.querySelector('[data-dm-extra-play]');
 assert.equal(doc.querySelectorAll('[data-dm-extra-play]').length,1);
 assert.equal(ad.nextElementSibling,doc.querySelector('.upgrade'));
 assert.equal(ad.parentElement.id,'promoBody');
 assert.equal(ad.className,'');
 assert.equal(ad.style.whiteSpace,'normal');
 assert.equal(ad.style.boxSizing,'border-box');
 assert.equal(ad.style.width,'94%');
 assert.equal(ad.getAttribute('aria-label'),'Reklam İzle · 1 Hak Daha Oyna');
 ad.click();assert.ok(w.document.querySelector('.dmpo-veil'));
 w.dmPremiumPlayOffer.close();state={plan:'pro',remaining:0};refresh();
 assert.equal(doc.querySelector('[data-dm-extra-play]'),null);
 state={plan:'free',remaining:1};refresh();assert.equal(doc.querySelector('[data-dm-extra-play]'),null);
 dom.window.close();
});
test('other framed games retain their purchase button without inheriting its styling',()=>{
 for(const game of ['maden','kristal','okcu']){
  const {w,dom}=setup(),frame=w.document.createElement('iframe');w.document.body.append(frame);
  const doc=frame.contentDocument;doc.body.innerHTML='<button class="primary" id="packages">Premium Pro ol</button>';
  const target=doc.getElementById('packages');target.getClientRects=()=>[{width:200,height:44}];
  const refresh=w.dmPremiumPlayOffer.bindFrame(frame,{game,valid:()=>true,status:()=>({plan:'free',remaining:0}),match:b=>b.id==='packages'});
  refresh();refresh();const ad=doc.querySelector('[data-dm-extra-play]');
  assert.equal(ad.nextElementSibling,target);assert.equal(ad.className,'');assert.equal(ad.style.whiteSpace,'normal');assert.equal(target.className,'primary');dom.window.close();
 }
});
