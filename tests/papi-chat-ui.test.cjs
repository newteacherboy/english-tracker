'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),fixture=require('./papi-dialogue-fixture.cjs');
const flush=()=>new Promise(r=>setImmediate(r));
function create(premium=true){const dom=new JSDOM(fixture.html(),{url:'https://app.dijimedu.com/ingilizce/',runScripts:'dangerously',pretendToBeVisual:true});dom.window.qaPremium=premium;return {w:dom.window,close:()=>dom.window.close()};}
test('Premium Pro opens the 32-stop journey directly without the removed AI topic screen',async()=>{const f=create(),w=f.w;await w.dmPapiChat.open();assert(w.document.querySelector('#tab-sohbet').classList.contains('active'));assert.equal(w.document.querySelectorAll('.ys-video-lesson').length,8);assert.equal(w.document.querySelectorAll('.ys-video-levels button').length,4);assert.equal(w.document.querySelector('#dmPapiChat'),null);assert(!w.document.body.textContent.includes('Bugün ne konuşalım'));assert(!w.document.querySelector('.ys-video-map').textContent.includes('enerji'));assert.equal(w.qaEnergyCalls,0);f.close();});
test('exhausted free and Pro access is refused and the package button selects Premium Pro',async()=>{const f=create(false),w=f.w;w.qaTrialRemaining=0;await w.dmPapiChat.open();assert.equal(w.document.querySelectorAll('.ys-video-lesson').length,0);assert(w.document.querySelector('[data-pc-plans]'));w.document.querySelector('[data-pc-plans]').click();assert.deepEqual(Array.from(w.qaPlan),['papi-sohbet','premium_pro']);f.close();});
test('incoming call has no reward copy and completing its five turns; completing uses server 40 XP / 50 gold and 3D Papi',async()=>{const f=create(),w=f.w;await w.dmPapiChat.open();w.sohbetBasla(0);const card=w.document.querySelector('.ys-start-card');assert.match(card.textContent,/Tanışalım/);assert(!/enerji|XP|altın|kombo/.test(card.textContent));assert.equal(card.querySelectorAll('[data-ys-start]').length,1);card.querySelector('[data-ys-start]').click();await flush();for(const q of w.DMPapiVideoCatalog[0].satirlar){w.eval('sh.kilit=false');await w.sohbetGonder(q.ornek);w.eval('sh.i++');}await w.sohbetBitir();assert(w.document.querySelector('#genelSonucOverlay').classList.contains('acik'));assert.equal(w.document.querySelector('.ys-final'),null);assert.equal(w.document.querySelector('#genelSonucOverlay').dataset.source,'papi');assert(w.document.querySelector('.gso-maskot svg'));assert.equal(w.document.querySelector('.sa-stars').dataset.n,'3');assert.equal(w.document.querySelector('#dmRewardStatus').textContent,'Ödülün hesabına kaydedildi.');assert.equal(w.yo.totalXp,40);assert.equal(w.yo.altin,50);assert.equal(w.qaEnergyCalls,0);assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_finish').length,1);f.close();});
test('account changes close private dialogue and remove verified access',async()=>{const f=create(),w=f.w;await w.dmPapiChat.open();w.aktifOgrenciAdi='Other';w.document.dispatchEvent(new w.Event('dm:login'));assert(!w.dmPapiChat.access());assert(!w.document.querySelector('#tab-sohbet').classList.contains('active'));f.close();});
test('older earned stops remain open after new scenes are inserted',async()=>{const f=create(),w=f.w;w.yo.sohbet.aile=3;w.yo.sohbet.rutin=3;const i=w.DMPapiVideoCatalog.findIndex(d=>d.id==='kafe');assert.equal(w.ysAcikMi(i),true);assert.equal(w.ysAcikMi(5),true);f.close();});
test('cafe answers play the matching server clip followed by the next prompt',async()=>{
 const f=create(),w=f.w;
 try{
  w.yo.sohbet.tanisma=1;
  await w.dmPapiChat.open();
  w.sohbetBasla(w.DMPapiVideoCatalog.findIndex(scene=>scene.id==='a1_kantin'));
  w.document.querySelector('[data-ys-start]').click();
  const until=async check=>{for(let i=0;i<100&&!check();i++)await new Promise(r=>setTimeout(r,15));assert(check());};
  const question=()=>w.document.getElementById('ysCurrentQuestion')?.textContent;
  await until(()=>question()==='Water or juice?');
  await w.sohbetGonder('Juice');
  await until(()=>question()?.startsWith('One orange juice, coming up.'));
  assert.equal(w.qaSpoken.at(-1).parts.join(' '),question());
  assert.match(w.document.getElementById('yoSAkis').textContent,/One orange juice, coming up/);
  assert.equal(w.qaSpoken.at(-1).rate,0.78);
 }finally{f.close();}
});
