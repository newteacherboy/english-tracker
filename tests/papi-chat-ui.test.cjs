'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),fixture=require('./papi-dialogue-fixture.cjs');
const flush=()=>new Promise(r=>setImmediate(r));
function create(premium=true){const dom=new JSDOM(fixture.html(),{url:'https://app.dijimedu.com/ingilizce/',runScripts:'dangerously',pretendToBeVisual:true});dom.window.qaPremium=premium;return {w:dom.window,close:()=>dom.window.close()};}
test('Premium Pro opens the 36-stop journey directly without the removed AI topic screen',async()=>{const f=create(),w=f.w;await w.dmPapiChat.open();assert(w.document.querySelector('#tab-sohbet').classList.contains('active'));assert.equal(w.document.querySelectorAll('.ys-dugum').length,36);assert.equal(w.document.querySelectorAll('.ys-bant').length,4);assert.equal(w.document.querySelector('#dmPapiChat'),null);assert(!w.document.body.textContent.includes('Bugün ne konuşalım'));assert(!w.document.querySelector('.ys-aciklama').textContent.includes('enerji'));assert.equal(w.qaEnergyCalls,0);f.close();});
test('exhausted free and Pro access is refused and the package button selects Premium Pro',async()=>{const f=create(false),w=f.w;w.qaTrialRemaining=0;await w.dmPapiChat.open();assert.equal(w.document.querySelectorAll('.ys-dugum').length,0);assert(w.document.querySelector('[data-pc-plans]'));w.document.querySelector('[data-pc-plans]').click();assert.deepEqual(Array.from(w.qaPlan),['papi-sohbet','premium_pro']);f.close();});
test('simple stop intro has only stop information and Start; completing uses server 40 XP / 50 gold and 3D Papi',async()=>{const f=create(),w=f.w;await w.dmPapiChat.open();w.sohbetBasla(0);const card=w.document.querySelector('.ys-start-card');assert.match(card.textContent,/Tanışma/);assert(!/enerji|XP|altın|kombo/.test(card.textContent));assert.equal(card.querySelectorAll('[data-ys-start]').length,1);card.querySelector('[data-ys-start]').click();await flush();for(const q of w.DMPapiDialogueCatalog[0].satirlar){w.eval('sh.kilit=false');await w.sohbetGonder(q.ornek);w.eval('sh.i++');}await w.sohbetBitir();assert(w.document.querySelector('#genelSonucOverlay').classList.contains('acik'));assert.equal(w.document.querySelector('.ys-final'),null);assert.equal(w.document.querySelector('#genelSonucOverlay').dataset.source,'papi');assert(w.document.querySelector('.gso-maskot svg'));assert.equal(w.document.querySelector('.sa-stars').dataset.n,'3');assert.equal(w.document.querySelector('#dmRewardStatus').textContent,'Ödülün hesabına kaydedildi.');assert.equal(w.yo.totalXp,40);assert.equal(w.yo.altin,50);assert.equal(w.qaEnergyCalls,0);assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_finish').length,1);f.close();});
test('account changes close private dialogue and remove verified access',async()=>{const f=create(),w=f.w;await w.dmPapiChat.open();w.aktifOgrenciAdi='Other';w.document.dispatchEvent(new w.Event('dm:login'));assert(!w.dmPapiChat.access());assert(!w.document.querySelector('#tab-sohbet').classList.contains('active'));f.close();});
test('older earned stops remain open after new scenes are inserted',async()=>{const f=create(),w=f.w;w.yo.sohbet.aile=3;const i=w.DMPapiDialogueCatalog.findIndex(d=>d.id==='kafe');assert.equal(w.ysAcikMi(i),true);assert.equal(w.ysAcikMi(4),true);f.close();});
test('a different market answer gets a relevant spoken reply followed by the same prompt in the transcript',async()=>{
 const f=create(),w=f.w,spoken=[];
 try{
  w.qaServerCatalog=w.DMPapiDialogueCatalog.map(scene=>scene.id==='a2_market'?{...scene,satirlar:scene.satirlar.map((turn,i)=>i?turn:{...turn,p:'Welcome! What are you shopping for?'})}:scene);
  w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  w.speechSynthesis={cancel(){},speak(utterance){spoken.push(utterance.text);utterance.onend?.();}};
  w.yo.sohbet.rutin=1;
  await w.dmPapiChat.open();
  w.sohbetBasla(w.DMPapiDialogueCatalog.findIndex(scene=>scene.id==='a2_market'));
  w.document.querySelector('[data-ys-start]').click();
  const until=async condition=>{for(let i=0;i<100&&!condition();i++)await new Promise(r=>setTimeout(r,15));assert(condition());};
  const question=()=>w.document.getElementById('ysCurrentQuestion')?.textContent;
  await until(()=>question()==='Welcome! What are you shopping for?');
  await w.sohbetGonder('Could you tell me where the pasta is?');
  await until(()=>question()?.includes('Sure, I can help you find it.'));
  assert.equal(spoken.at(-1),question());
  assert.match(w.document.getElementById('yoSAkis').textContent,/Sure, I can help you find it/);
  assert.doesNotMatch(question(),/rice/i);
  w.ysPapiReplay();
  assert.equal(spoken.at(-1),question());
 }finally{f.close();}
});
