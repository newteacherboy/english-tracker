'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),fixture=require('./papi-dialogue-fixture.cjs');
const flush=()=>new Promise(r=>setImmediate(r));
async function setup(){const dom=new JSDOM(fixture.html(),{url:'https://app.dijimedu.com/ingilizce/',runScripts:'dangerously',pretendToBeVisual:true}),w=dom.window;w.qaPremium=false;await w.dmPapiChat.open();w.sohbetBasla(0);w.document.querySelector('[data-ys-start]').click();await flush();w.eval('sh.kilit=false');return {w,close:()=>dom.window.close()};}
test('two trials open the journey; opening and cancelling consume nothing, only Start consumes one',async()=>{const dom=new JSDOM(fixture.html(),{url:'https://app.dijimedu.com/ingilizce/',runScripts:'dangerously'}),w=dom.window;w.qaPremium=false;await w.dmPapiChat.open();assert.equal(w.dmPapiChat.trial().remaining,2);w.sohbetBasla(0);w.document.querySelector('.ys-start-close').click();assert.equal(w.qaTrialRemaining,2);w.sohbetBasla(0);w.document.querySelector('[data-ys-start]').click();await flush();assert.equal(w.qaTrialRemaining,1);assert.equal(w.dmPapiChat.trial().remaining,1);assert(w.document.querySelector('.ys-call'));dom.window.close();});
test('left transcript control shows the full dialogue without clearing it, original intro mascot changes emotion and speaks',async()=>{const f=await setup(),w=f.w,doc=w.document,spoken=[];w.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};w.speechSynthesis={cancel(){},speak(u){spoken.push(u.text);u.onstart?.();}};await new Promise(resolve=>setTimeout(resolve,120));spoken.length=0;const mascot=doc.querySelector('.ys-call-character');assert(mascot.querySelector('.dm-papi-character-svg .p-eyeHappy'));mascot.click();const first=mascot.dataset.emotion;mascot.click();assert.notEqual(mascot.dataset.emotion,first);assert.equal(spoken.length,2);w.sohbetBalon('p','Hello!');w.sohbetBalon('ben','My name is Ali.');doc.getElementById('ysTranscriptButton').click();assert.equal(doc.getElementById('ysTranscript').hidden,false);assert.match(doc.getElementById('yoSAkis').textContent,/Hello!.*My name is Ali/);w.ysTranscript(false);w.ysTranscript(true);assert.match(doc.getElementById('yoSAkis').textContent,/My name is Ali/);w.sohbetDurdur();assert.equal(w.eval('ysSpeech'),null);f.close();});
test('unsupported and denied microphone leave text fallback available, late callbacks cannot submit after leaving',async()=>{const f=await setup(),w=f.w,doc=w.document;w.sohbetMik();assert.match(w.qaToast,/desteklenmiyor/);assert.equal(doc.activeElement.id,'yoSInput');let r;w.SpeechRecognition=class{constructor(){r=this}start(){this.onstart?.()}abort(){this.aborted=true}};w.sohbetMik();assert.equal(doc.querySelector('.ys-call').dataset.voice,'listening');r.onerror({error:'not-allowed'});assert.match(w.qaToast,/izni verilmedi/);assert.equal(doc.activeElement.id,'yoSInput');w.sohbetMik();const late=r.onresult;w.sohbetListeCiz();const calls=w.qaCalls.length;late({results:[[{transcript:'hello'}]]});assert.equal(w.qaCalls.length,calls);assert(r.aborted);f.close();});
test('Papi displays partial words immediately but submits only the final full answer',async()=>{const f=await setup(),w=f.w,doc=w.document;let r;w.SpeechRecognition=class{constructor(){r=this}start(){this.onstart?.()}abort(){this.aborted=true}};w.sohbetMik();assert.equal(r.interimResults,true);const partial=[{transcript:'Hello my'}];partial.isFinal=false;r.onresult({results:[partial]});assert.equal(doc.getElementById('ysVoiceStatus').textContent,'Hello my');assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_answer').length,0);const final=[{transcript:w.DMPapiDialogueCatalog[0].satirlar[0].ornek}];final.isFinal=true;r.onresult({results:[final]});await flush();assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_answer').length,1);assert(r.aborted);f.close();});
test('speech recognition sends a recognised answer once and Stop cancels listening',async()=>{const f=await setup(),w=f.w;let r;w.SpeechRecognition=class{constructor(){r=this}start(){this.onstart?.()}abort(){this.aborted=true}};w.sohbetMik();r.onresult({results:[[{transcript:w.DMPapiDialogueCatalog[0].satirlar[0].ornek}]]});await flush();assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_answer').length,1);assert(r.aborted);w.eval('sh.kilit=false');w.sohbetMik();w.sohbetDurdur();assert(r.aborted);assert.equal(w.document.getElementById('yoSMik').getAttribute('aria-pressed'),'false');f.close();});
test('retired floating meter has no DOM, renderer or polling; the shared HUD still opens the energy shop',()=>{const fs=require('node:fs'),index=fs.readFileSync('ingilizce/index.html','utf8'),code=fs.readFileSync('ingilizce/app-js/i05-hedefyuzu.js','utf8');assert(!index.includes('id="ybEnerji"'));assert(!/enerjiGuncelle|enerjiHtml|ybEnerji/.test(code));const dom=new JSDOM('<div id="ybOyun"><div id="ybOyunIc"></div><div class="yb-nokta"></div></div><div id="ybArac"><div id="ybAracIc"></div><div class="yb-nokta"></div></div><div id="ybPerde"><div id="ybPerdeIc"></div></div>',{runScripts:'dangerously',url:'https://app.test/'}),w=dom.window;w.setInterval=()=>1;let source;w.DMSatis={enerji:s=>source=s};w.eval(code);w.dijiEnerjiPaneliAc();assert.equal(source,'enerji-gostergesi');assert.equal(w.document.querySelector('#ybEnerji'),null);dom.window.close();});
test('closing the journey during the shared practice flight cannot reopen a stale call',async()=>{const dom=new JSDOM(fixture.html(),{url:'https://app.dijimedu.com/ingilizce/',runScripts:'dangerously',pretendToBeVisual:true}),w=dom.window;await w.dmPapiChat.open();let resolve;w.dmRoutePracticeFlight={prepare(){},cancel(){},play(options){w.qaTransition=options;return new Promise(r=>resolve=r)}};w.sohbetBasla(0);w.document.querySelector('[data-ys-start]').click();await flush();assert(w.qaTransition.isCurrent());w.sohbetEkraniKapat();resolve(true);await flush();assert.equal(w.document.querySelector('.ys-call'),null);assert(!w.document.getElementById('tab-sohbet').classList.contains('active'));dom.window.close();});
test('saved dialogue result uses the same parkur presentation without entering game reward wrappers, including zero stars',()=>{const dom=new JSDOM(fixture.html(),{url:'https://app.dijimedu.com/ingilizce/',runScripts:'dangerously',pretendToBeVisual:true}),w=dom.window;w.genelSonucEkraniGoster=()=>{throw Error('legacy game reward route must not run')};let back=0;w.dmSonucA.showSaved({oyunAdi:'Papi ile sohbet',dogru:1,yanlis:3,parkurGecti:false,parkurYildiz:0,siralamaYok:true,savedReward:{xp:0,gold:0},devamFn:()=>back++});assert.equal(w.document.getElementById('genelSonucOverlay').dataset.source,'papi');assert.equal(w.document.querySelector('.sa-stars').dataset.n,'0');assert.equal(w.qaCalls.length,0);w.genelSonucKapat('devam');assert.equal(back,1);dom.window.close();});

test('dialogue still speaks when an underlying game blocks voice and the recording is denied',async()=>{
 const f=await setup(),w=f.w,utterances=[];
 try{
  await new Promise(resolve=>setTimeout(resolve,120));
  w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){utterances.push(u);u.onstart?.();}};
  w.dmSharedVoice={urlFor:()=>'/dialogue.mp3',cancel(){},play(u){u.onerror({error:'not-allowed'});return true;}};
  w.eval(require('node:fs').readFileSync('ingilizce/game-feedback.js','utf8'));
  w.dmGameVoiceBlocked=()=>true;
  w.speechSynthesis.speak(new w.SpeechSynthesisUtterance('Game speech'));
  assert.equal(utterances.length,0);
  w.ysPapiReplay();
  assert.equal(utterances.length,1);
  const prompt=w.document.getElementById('ysCurrentQuestion').textContent;
  const sentences=prompt.split(/(?<=[.!?])\s+/);
  for(const [i,sentence] of sentences.entries()){
   assert.equal(utterances[i].text,sentence);
   assert.equal(w.document.querySelector('.ys-call').dataset.voice,'speaking');
   utterances[i].onend();
   if(i<sentences.length-1)await new Promise(resolve=>w.setTimeout(resolve,0));
  }
  assert.equal(utterances.map(u=>u.text).join(' '),prompt);
  assert.equal(w.document.getElementById('ysVoiceStatus').textContent,'Sıra sende');
 }finally{f.close();}
});

test('the dialogue waits for its final line to finish before saving the stop',async()=>{
 const f=await setup(),w=f.w;
 try{
  await new Promise(resolve=>setTimeout(resolve,120));
  const spoken=[];
  w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  w.speechSynthesis={cancel(){},speak(u){spoken.push(u);u.onstart?.();}};
  w.eval('sh.i=sh.s.satirlar.length-1;sh.kilit=true;');
  const advance=w.sohbetIleri(0,'Well done!');
  await new Promise(resolve=>setTimeout(resolve,20));
  assert.match(spoken[0].text,/Thanks for practising with me/);
  assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_finish').length,0);
  spoken[0].onend();
  await advance;
  await flush();
  assert.equal(w.qaCalls.filter(x=>x.action==='dialogue_finish').length,1);
 }finally{f.close();}
});
