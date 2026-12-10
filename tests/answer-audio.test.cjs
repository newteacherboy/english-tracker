const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
test('gesture unlocks shared answer audio; correct, wrong and letter feedback sound and respect mute',async()=>{const dom=new JSDOM('<body></body>',{url:'https://test.invalid',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,notes=[];let contexts=0,resumes=0;w.AudioContext=class{constructor(){contexts++;this.state='suspended';this.currentTime=0;this.destination={};}resume(){resumes++;this.state='running';return Promise.resolve()}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}createOscillator(){return {frequency:{set value(n){notes.push(n)}},connect(g){return g},start(){},stop(){},disconnect(){}}}};w.fetch=async()=>({});w.OC={dogru(){},yanlis(){},aktif:{oyun:'test'}};w.eval(fs.readFileSync('ingilizce/member-polish.js','utf8'));w.document.dispatchEvent(new w.Event('pointerdown'));assert.equal(contexts,1);assert.equal(resumes,1);w.dmAnswerFeedback(true,'answer');assert.deepEqual(notes.splice(0),[523,659,784]);w.dmAnswerFeedback(false,'letter');assert.deepEqual(notes.splice(0),[220,155]);w.dmAnswerFeedback(true,'letter');assert.deepEqual(notes.splice(0),[880]);w.localStorage.setItem('dm_sound_muted','1');w.dmAnswerFeedback(true,'answer');assert.deepEqual(notes,[]);assert.equal(contexts,1);await Promise.resolve();await new Promise(setImmediate);w.close();});

test('rapid opposite answers each make a sound while repeated same-event signals are deduplicated',async()=>{
 const dom=new JSDOM('<body></body>',{url:'https://test.invalid',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,notes=[];
 w.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={};}resume(){return Promise.resolve()}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}createOscillator(){return {frequency:{set value(n){notes.push(n)}},connect(g){return g},start(){},stop(){},disconnect(){}}}};
 w.fetch=async()=>({});w.eval(fs.readFileSync('ingilizce/member-polish.js','utf8'));
 w.dmAnswerFeedback(true);w.dmAnswerFeedback(false);assert.deepEqual(notes,[523,659,784,220,155]);
 w.dmAnswerFeedback(false);assert.equal(notes.length,5);
 w.localStorage.setItem('dm_sound_muted','1');w.dmAnswerFeedback(true);assert.equal(notes.length,5);
 await new Promise(setImmediate);w.close();
});

function audioFixture(){const dom=new JSDOM('<body></body>',{url:'https://audio.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,notes=[];w.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={};}createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}createOscillator(){return{frequency:{set value(n){notes.push(n)}},connect(g){return g},start(){},stop(){},disconnect(){}}}};w.matchReply={ok:true,index:0,answered:true,question:{choices:['elma','kitap']},feedback:'elma'};w.fetch=async()=>({ok:w.matchHttp!==false,clone:()=>({json:async()=>w.matchReply})});w.OC={dogru(){w.dmAnswerAudio.play(true)},yanlis(){w.dmAnswerAudio.play(false)},aktif:{oyun:'test'}};w.eval(fs.readFileSync('ingilizce/member-polish.js','utf8'));return{w,notes,async close(){await new Promise(setImmediate);w.close()}};}
test('legacy and OC share one sound; distinct consecutive answers and explicit IDs remain audible',async()=>{const f=audioFixture();try{f.w.OC.dogru();assert.equal(f.notes.length,3);await Promise.resolve();f.w.OC.dogru();assert.equal(f.notes.length,6);f.w.dmAnswerAudio.play(false,undefined,{eventId:'a'});f.w.dmAnswerAudio.play(false,undefined,{eventId:'a'});f.w.dmAnswerAudio.play(false,undefined,{eventId:'b'});assert.equal(f.notes.length,10);f.w.dmSoundEnabled=false;f.w.dmAnswerAudio.play(true,undefined,{eventId:'muted'});assert.equal(f.notes.length,10);f.w.dmSoundEnabled=true;f.w.dmAnswerAudio.play(true,undefined,{eventId:'muted'});assert.equal(f.notes.length,13);}finally{await f.close()}});
test('native game ownership prevents fallback duplicates without changing grading',async()=>{const f=audioFixture();try{let graded=0;f.w.OC.dogru=()=>++graded;f.w.dmNativeAnswerScopes=[()=>true];await new Promise(r=>f.w.setTimeout(r,1550));assert.equal(f.w.OC.dogru(),1);assert.equal(graded,1);assert.equal(f.notes.length,0);f.w.dmNativeAnswerScopes=[];f.w.OC.dogru();assert.equal(f.notes.length,3);}finally{await f.close()}});
test('authoritative match response sounds once even if the same request is retried',async()=>{const f=audioFixture();try{const opt={body:JSON.stringify({islem:'oyunEslesmeCevap',id:'run1',index:0,choice:0})};await f.w.fetch('/api',opt);await new Promise(setImmediate);assert.equal(f.notes.length,3);await f.w.fetch('/api',opt);await new Promise(setImmediate);assert.equal(f.notes.length,3);}finally{await f.close()}});

test('match uses confirmed server answer for wrong choices and ignores failures or stale questions',async()=>{const f=audioFixture();try{const send=async(index=0)=>{await f.w.fetch('/api',{body:JSON.stringify({islem:'oyunEslesmeCevap',id:'run2',index,choice:1})});await new Promise(setImmediate)};f.w.matchHttp=false;await send();assert.equal(f.notes.length,0);f.w.matchHttp=true;f.w.matchReply.ok=false;await send();assert.equal(f.notes.length,0);f.w.matchReply.ok=true;await send(1);assert.equal(f.notes.length,0);await send();assert.deepEqual(f.notes,[220,155]);}finally{await f.close()}});

test('interrupted answer audio plays once after a later gesture restores the context',async()=>{
 const dom=new JSDOM('<body></body>',{url:'https://audio.test',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window, notes=[];
 let context;
 class Audio extends w.EventTarget {
  constructor(){super(); context=this; this.state='interrupted';this.currentTime=0;this.destination={};}
  resume(){return Promise.resolve();}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  createOscillator(){return {frequency:{set value(value){notes.push(value);}},connect(gain){return gain;},start(){},stop(){},disconnect(){}};}
 }
 try {
  w.AudioContext=Audio;
  w.fetch=async()=>({});
  w.eval(fs.readFileSync('ingilizce/member-polish.js','utf8'));
  w.dmAnswerAudio.play(true,'answer',{eventId:'interrupted-round'});
  w.dmAnswerAudio.play(true,'answer',{eventId:'interrupted-round'});
  assert.deepEqual(notes,[]);
  await Promise.resolve();
  context.state='running';
  context.dispatchEvent(new w.Event('statechange'));
  assert.deepEqual(notes,[523,659,784]);
  w.dmAnswerAudio.play(true,'answer',{eventId:'interrupted-round'});
  assert.deepEqual(notes,[523,659,784]);
 } finally {dom.window.close();}
});
