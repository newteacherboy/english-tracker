const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require(process.env.JSDOM_MODULE||'jsdom');
test('teacher topic category replaces the game list and student quota still controls premium entry',async()=>{
 const fixture=fs.readFileSync('tests/games-hub-ui.cjs','utf8').match(/body:`([\s\S]*?)`\}\);/)[1];
 const dom=new JSDOM(fixture,{url:'https://games.test/',runScripts:'dangerously',pretendToBeVisual:true});
 const w=dom.window;let remaining=0,opened=0,offers=[];
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.fetch=async()=>({ok:true,json:async()=>({ok:true,plan:'free',remaining})});
 w.alert=message=>{throw Error(message);};w.premiumKelimeEslestirmeAc=()=>opened++;
 w.DMSatis={planlar:(...args)=>offers.push(args)};w.DijiTopicGamesA1=[];
 w.eval(fs.readFileSync('ingilizce/konu-oyunlari.js','utf8'));
 w.eval(fs.readFileSync('ingilizce/activity-ui.js','utf8'));w.dmGamesUI.enter();
 const d=w.document,click=s=>d.querySelector(s).click(),tick=()=>new Promise(r=>setTimeout(r,10));
 d.querySelector('.az-grid2x2').insertAdjacentHTML('beforeend','<button id="premiumWordMatchActivity" class="az-gcard" onclick="premiumKelimeEslestirmeAc()">Candy Papiş</button>');
 w.dmTeacherPortalMode=true;w.dmGamesUI.enter();
 assert.deepEqual([...d.querySelectorAll('[data-gg-main]')].map(b=>b.textContent),['Oyunlar','Sınıf Oyunları','Konu Oyunları']);
 assert.equal(d.querySelector('.gg-tabs').hidden,true);
 assert.equal(d.querySelector('[data-gg-main][aria-pressed=true]').dataset.ggMain,'free');
 for(const category of ['all','free']){
  click('[data-gg-main='+category+']');
  if(category==='all'){
   const notice=d.querySelector('#ggStudentGamesNotice[open]');
   assert.ok(notice);
   notice.close();
   click('[data-gg-source=premiumWordMatchActivity]');
   assert.ok(d.querySelector('#ggStudentGamesNotice[open]'));
   assert.equal(opened,0);
   d.querySelector('#ggStudentGamesNotice').close();
  }
  click('[data-gg-main=konu]');
  const hub=d.querySelector('.kg-hub'),list=d.querySelector('.gg-overview');
  assert.equal(list.style.display,'none');assert.equal(hub.hidden,false);
  assert(hub.compareDocumentPosition(list)&w.Node.DOCUMENT_POSITION_FOLLOWING);
  click('[data-gg-main='+category+']');assert.equal(hub.hidden,true);assert.equal(hub.style.display,'none');
  d.querySelector('#ggStudentGamesNotice')?.close();
 }
 w.dmTeacherPortalMode=false;w.dmGamesUI.enter();
 click('[data-gg-source=premiumWordMatchActivity]');await tick();
 assert.equal(opened,0);assert.deepEqual(offers,[]);
 assert.match(d.querySelector('#ggExhausted').textContent,/Bugünlük ücretsiz hakkın bitti/);
 d.querySelector('#ggExhausted [data-dismiss]').click();assert.equal(d.querySelector('#ggExhausted'),null);assert.equal(offers.length,0);
 click('[data-gg-source=premiumWordMatchActivity]');await tick();
 d.querySelector('#ggExhausted [data-plans]').click();assert.deepEqual(offers,[['premium-oyunlar','premium_pro']]);
 assert.equal(d.querySelector('#ggExhausted'),null);
 remaining=1;click('[data-gg-source=premiumWordMatchActivity]');await tick();assert.equal(opened,1);
 dom.window.close();
});
